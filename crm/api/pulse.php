<?php
/* Public: the website reports visits and design tool use here, for the CRM's "Website visitors" page.
   Nothing here says who someone is: no names, phone numbers, full postal codes or IP addresses are stored.
   One small text file per day (Winnipeg time) in shedify-data/visits, kept for 400 days. */
require __DIR__ . '/_lib.php';
header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex');
header('Cache-Control: no-store');
cors_public();
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') fail('Use POST.', 405);
if (!origin_ok()) fail('Forbidden.', 403);

const MAX_DAY_BYTES = 12000000; // about 40,000 events: stops a flood from filling the disk
$ua = (string) ($_SERVER['HTTP_USER_AGENT'] ?? '');
if ($ua === '' || preg_match('/bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|monitor|curl|wget|python/i', $ua)) out([]);

$b = json_body(4000);
$name = $b['n'] ?? '';
if (!is_string($name) || !in_array($name, VISIT_EVENTS, true)) fail('Bad request.');
foreach (['v', 's'] as $k) if (!is_string($b[$k] ?? null) || !preg_match('/^[a-z0-9]{8,24}$/', $b[$k])) fail('Bad request.');

$e = ['t' => time(), 'n' => $name, 'v' => $b['v'], 's' => $b['s']];
$page = clean_str($b['p'] ?? '', 40);
$e['p'] = preg_match('/^[a-z0-9-]+\.html$/', $page) ? $page : 'other';
foreach (['src' => 60, 'cmp' => 80, 'ad' => 80, 'kit' => 60] as $k => $max) { $x = clean_str($b[$k] ?? '', $max); if ($x !== '') $e[$k] = $x; }
if (in_array($b['dev'] ?? '', ['phone', 'tablet', 'computer'], true)) $e['dev'] = $b['dev'];
if (!empty($b['new'])) $e['new'] = 1;
if ($name === 'time') $e['sec'] = max(0, min(1800, is_numeric($b['sec'] ?? null) ? (int) $b['sec'] : 0));
// of a typed town or postal code, only the postal area (first three characters) or a known town is kept
$area = typed_area(clean_str($b['postal'] ?? '', 20), clean_str($b['town'] ?? '', 120));
if ($area !== '') $e['area'] = $area;
// where Google says the ad was tapped (a Google location ID in the ad link)
if (is_string($b['loc'] ?? null) && preg_match('/^\d{1,12}$/', $b['loc'])) $e['loc'] = $b['loc'];
$d = clean_design($b['d'] ?? null);
if ($d) { unset($d['town']); $e['d'] = array_filter($d, fn($x) => $x !== false); }
// rough place, added by Cloudflare from the internet connection (Managed Transforms > Add visitor location headers)
foreach (['cc' => 'CF_IPCOUNTRY', 'city' => 'CF_IPCITY', 'reg' => 'CF_REGION_CODE'] as $k => $h) { $x = clean_str($_SERVER["HTTP_$h"] ?? '', 60); if ($x !== '') $e[$k] = $x; }

$f = visits_dir() . '/' . (new DateTime('now', visits_tz()))->format('Y-m-d') . '.php';
$h = fopen($f, 'a'); if (!$h) fail('Could not save.', 500);
flock($h, LOCK_EX);
$size = (int) (fstat($h)['size'] ?? 0);
if ($size === 0) fwrite($h, GUARD);
if ($size < MAX_DAY_BYTES) fwrite($h, json_encode($e, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n");
flock($h, LOCK_UN); fclose($h);
if ($size === 0) { // first event of a new day: tidy up old days
  $old = (new DateTime('-400 days', visits_tz()))->format('Y-m-d');
  foreach (glob(visits_dir() . '/*.php') ?: [] as $x) if (basename($x, '.php') < $old) @unlink($x);
}
out([]);
