<?php
/* Shedify CRM: shared server code. Every file in /api includes this.
   Data is stored as small JSON files OUTSIDE the website folder (see data_dir()),
   each wrapped in a PHP "exit" line so it can never be read over the web. */

declare(strict_types=1);
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === '_lib.php') { http_response_code(404); exit; }

$CONFIG = [
  // Websites allowed to send quote requests here.
  'origins' => ['https://shedifykits.com', 'https://www.shedifykits.com'],
  // Where data is kept. Blank = a "shedify-data" folder next to the CRM folder (outside the web).
  'data_dir' => '',
  // Where new quote requests are emailed until an address is saved in CRM Settings.
  'notify_default' => 'jake@shedifykits.com',
  // Email address alerts are sent from.
  'mail_from' => 'no-reply@shedifykits.com',
];
if (is_file(__DIR__ . '/config.local.php')) { $CONFIG = array_merge($CONFIG, (array) require __DIR__ . '/config.local.php'); }
if (getenv('SHEDIFY_DEV')) { $CONFIG['origins'][] = '*dev*'; }

require __DIR__ . '/_places.php';

const GUARD = "<?php http_response_code(404); exit; ?>\n";

function data_dir(): string {
  global $CONFIG;
  static $dir = null; if ($dir) return $dir;
  $cands = array_filter([$CONFIG['data_dir'], getenv('SHEDIFY_DATA') ?: '', dirname(__DIR__, 2) . '/shedify-data', dirname(__DIR__) . '/data']);
  foreach ($cands as $d) {
    if (!is_dir($d)) @mkdir($d, 0700, true);
    if (is_dir($d) && is_writable($d)) {
      if (!is_file("$d/.htaccess")) @file_put_contents("$d/.htaccess", "Require all denied\nDeny from all\n");
      if (!is_file("$d/index.html")) @file_put_contents("$d/index.html", '');
      return $dir = $d;
    }
  }
  fail('The CRM cannot save data: no writable data folder.', 500);
}

function fail(string $msg, int $code = 400): void { http_response_code($code); echo json_encode(['ok' => false, 'error' => $msg]); exit; }
function out(array $a): void { echo json_encode(['ok' => true] + $a, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }

/* Read / write a JSON data file with a lock. $fn gets the current value and returns the new one. */
function db_read(string $name, $default = null) {
  $f = data_dir() . "/$name.php";
  if (!is_file($f)) return $default;
  $raw = (string) file_get_contents($f);
  $raw = substr($raw, strlen(GUARD));
  $v = json_decode($raw, true);
  return $v === null ? $default : $v;
}
function db_update(string $name, callable $fn, $default = null) {
  $f = data_dir() . "/$name.php";
  $h = fopen($f, 'c+'); if (!$h) fail('Could not open data file.', 500);
  flock($h, LOCK_EX);
  $raw = stream_get_contents($h);
  $cur = $raw ? json_decode(substr($raw, strlen(GUARD)), true) : null;
  if ($cur === null) $cur = $default;
  $new = $fn($cur);
  if ($new !== null) {
    $json = json_encode($new, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false) { flock($h, LOCK_UN); fclose($h); fail('Could not save.', 500); }
    ftruncate($h, 0); rewind($h); fwrite($h, GUARD . $json); fflush($h);
  }
  flock($h, LOCK_UN); fclose($h);
  return $new ?? $cur;
}

function json_body(int $max = 200000): array {
  $raw = file_get_contents('php://input', false, null, 0, $max + 1);
  if ($raw === false || strlen($raw) > $max) fail('Request too large.', 413);
  $j = json_decode($raw, true);
  if (!is_array($j)) fail('Bad request.');
  return $j;
}
function client_ip(): string { return $_SERVER['REMOTE_ADDR'] ?? '0'; }

/* Simple per-IP limit: at most $max events per $window seconds for $bucket. */
function rate_limit(string $bucket, int $max, int $window): void {
  $key = hash('sha256', $bucket . '|' . client_ip());
  $now = time(); $blocked = false;
  db_update('ratelimit', function ($r) use ($key, $now, $max, $window, &$blocked) {
    $r = is_array($r) ? $r : [];
    foreach ($r as $k => $ts) { $r[$k] = array_values(array_filter($ts, fn($t) => $t > $now - 86400)); if (!$r[$k]) unset($r[$k]); }
    $hits = array_filter($r[$key] ?? [], fn($t) => $t > $now - $window);
    if (count($hits) >= $max) { $blocked = true; return $r; }
    $r[$key][] = $now; return $r;
  }, []);
  if ($blocked) fail('Too many tries. Please wait a few minutes and try again.', 429);
}

/* Did our own website send this request? */
function origin_ok(): bool {
  global $CONFIG;
  $o = $_SERVER['HTTP_ORIGIN'] ?? '';
  $dev = in_array('*dev*', $CONFIG['origins'], true) && preg_match('#^http://(localhost|127\.0\.0\.1)(:\d+)?$#', $o);
  return $o && (in_array($o, $CONFIG['origins'], true) || $dev);
}
function cors_public(): void {
  $o = $_SERVER['HTTP_ORIGIN'] ?? '';
  if (origin_ok()) { header('Access-Control-Allow-Origin: ' . $o); header('Vary: Origin'); }
  header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
  header('Access-Control-Allow-Headers: Content-Type');
  if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }
}

/* ---------- login sessions (CRM only) ---------- */
function start_session(): void {
  if (session_status() === PHP_SESSION_ACTIVE) return;
  $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
  session_name('shedify_crm');
  session_set_cookie_params(['lifetime' => 60 * 60 * 24 * 30, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
  $sd = data_dir() . '/sessions'; if (!is_dir($sd)) @mkdir($sd, 0700); if (is_dir($sd) && is_writable($sd)) session_save_path($sd);
  ini_set('session.gc_maxlifetime', (string) (60 * 60 * 24 * 30));
  session_start();
}
/* Same-site JSON calls must carry this header, which other websites cannot add. */
function require_crm_header(): void { if (($_SERVER['HTTP_X_SHEDIFY'] ?? '') !== '1') fail('Forbidden.', 403); }
function current_user(): ?array {
  start_session();
  $u = $_SESSION['user'] ?? null; if (!$u) return null;
  $users = db_read('users', []);
  foreach ($users as $x) if ($x['username'] === $u && ($x['v'] ?? 0) === ($_SESSION['v'] ?? 0)) return $x;
  return null;
}
function require_login(): array { require_crm_header(); $u = current_user(); if (!$u) fail('Please sign in.', 401); return $u; }

/* ---------- cleaning data that comes from the public website ---------- */
function clean_str($v, int $max = 200): string {
  $s = is_scalar($v) ? (string) $v : '';
  $s = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $s) ?? '';
  return mb_substr(trim($s), 0, $max);
}
function clean_design($d): ?array {
  if (!is_array($d)) return null;
  $str = ['style' => '/^[a-z]{3,12}$/', 'wall' => '/^[a-z0-9]{2,16}$/', 'trim' => '/^[a-z0-9]{2,16}$/', 'roof' => '/^[a-z0-9]{2,16}$/', 'door' => '/^[a-z]{3,12}$/', 'tier' => '/^[a-z]{3,12}$/'];
  $o = [];
  foreach ($str as $k => $re) if (isset($d[$k]) && is_string($d[$k]) && preg_match($re, $d[$k])) $o[$k] = $d[$k];
  foreach (['width' => [4, 24], 'depth' => [4, 40], 'sideWindows' => [0, 8]] as $k => [$a, $b]) if (isset($d[$k]) && is_numeric($d[$k])) $o[$k] = max($a, min($b, (int) $d[$k]));
  foreach (['doorWindow', 'frontWindows', 'shutters', 'ramp', 'loft', 'shelving', 'workbench', 'floorUpgrade', 'factoryPaint'] as $k) $o[$k] = !empty($d[$k]);
  if (isset($d['town'])) $o['town'] = clean_str($d['town'], 120);
  if (isset($d['model'])) $o['model'] = clean_str($d['model'], 80);
  if (empty($o['style']) || empty($o['width']) || empty($o['depth'])) return null;
  return $o;
}

/* "R3C 1A5" from whatever was typed; blank if it isn't a Canadian postal code. */
function clean_postal($v): string {
  $s = strtoupper(preg_replace('/[^a-z0-9]/i', '', clean_str($v, 20)) ?? '');
  if (!preg_match('/^([ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z])(\d[ABCEGHJ-NPRSTV-Z]\d)?$/', $s, $m)) return '';
  return trim($m[1] . ' ' . ($m[2] ?? ''));
}

/* ---------- website visits (pulse.php writes them, metrics.php adds them up) ---------- */
/* view = a page opened, time = seconds spent, kit = looked at a ready-made kit, start = began designing,
   picture / wa_self / save / link = kept a design, quote / wa_us = sent to Shedify,
   call / email / wa_chat = tapped a contact link, news = newsletter sign-up */
const VISIT_EVENTS = ['view', 'time', 'kit', 'start', 'picture', 'wa_self', 'save', 'link', 'quote', 'wa_us', 'call', 'email', 'wa_chat', 'news'];
function visits_tz(): DateTimeZone { return new DateTimeZone('America/Winnipeg'); }
function visits_dir(): string { $d = data_dir() . '/visits'; if (!is_dir($d)) @mkdir($d, 0700); return $d; }

/* ---------- email alert to Pete ---------- */
function notify(string $subject, string $body): void {
  global $CONFIG;
  $state = db_read('state', null);
  $to = trim((string) ($state['state']['settings']['notifyEmail'] ?? ''));
  if (!$to && empty($state['state']['v13'])) $to = $CONFIG['notify_default']; // not opened since v1.3: Settings still holds the old blank
  if (!$to || !filter_var($to, FILTER_VALIDATE_EMAIL)) return;
  $from = $CONFIG['mail_from'];
  $headers = "From: Shedify CRM <$from>\r\nContent-Type: text/plain; charset=UTF-8";
  @mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, $headers);
}
