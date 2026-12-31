<?php
/* CRM: totals for the "Website visitors" page, worked out from the daily visit files. */
require __DIR__ . '/_lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
require_login();
session_write_close();

const KEPT = ['picture', 'wa_self', 'save', 'link'];
const SENT = ['quote', 'wa_us'];
const TAPS = ['call', 'email', 'wa_chat'];

$tz = visits_tz();
$range = $_GET['range'] ?? '30d';
$today = new DateTimeImmutable('today', $tz);
switch ($range) {
  case 'today': $start = $today; $prev = $today->modify('-1 day'); $unit = 'hour'; break;
  case '7d': $start = $today->modify('-6 days'); $prev = $start->modify('-7 days'); $unit = 'day'; break;
  case '12w': $start = $today->modify('-83 days'); $prev = $start->modify('-84 days'); $unit = 'week'; break;
  case '12m': $start = $today->modify('first day of this month')->modify('-11 months'); $prev = $start->modify('-12 months'); $unit = 'month'; break;
  default: $range = '30d'; $start = $today->modify('-29 days'); $prev = $start->modify('-30 days'); $unit = 'day';
}

function events(DateTimeImmutable $from, DateTimeImmutable $to): Generator {
  for ($d = $from; $d <= $to; $d = $d->modify('+1 day')) {
    $f = visits_dir() . '/' . $d->format('Y-m-d') . '.php';
    if (!is_file($f) || !($h = fopen($f, 'r'))) continue;
    fgets($h); // guard line
    while (($line = fgets($h)) !== false) { $e = json_decode($line, true); if (is_array($e) && isset($e['n'], $e['v'], $e['s'], $e['t'])) yield $e; }
    fclose($h);
  }
}
/* Which steps one event shows a visitor has taken. A later step includes the ones before it. */
function steps(array $e): array {
  $n = $e['n']; $tool = ($e['p'] ?? '') === 'design.html'; $has = isset($e['d']);
  $o = [];
  if ($tool) $o[] = 'opened';
  if ($n === 'start') $o[] = 'started';
  if ($has && in_array($n, KEPT, true)) { $o[] = 'kept'; if ($tool) array_push($o, 'started', 'finished'); }
  if (in_array($n, SENT, true)) { $o[] = 'sent'; if ($has) { $o[] = 'sentDesign'; if ($tool) array_push($o, 'started', 'finished', 'toolSent'); } }
  if (in_array($n, TAPS, true)) $o[] = 'tapped';
  return $o;
}
const STEPS = ['visitors', 'opened', 'started', 'finished', 'toolSent', 'kept', 'sentDesign', 'sent', 'tapped'];
function totals(array $people): array {
  $t = array_fill_keys(STEPS, 0); $t['visitors'] = count($people);
  foreach ($people as $p) foreach ($p['did'] as $k => $_) $t[$k]++;
  return $t;
}

$files = array_map(fn($f) => basename($f, '.php'), glob(visits_dir() . '/*.php') ?: []);
sort($files);
$since = $files[0] ?? null;

/* ---------- this period ---------- */
$people = []; $visits = []; $views = 0; $sec = 0; $acts = []; $pages = []; $kits = []; $designs = []; $bk = [];
$bucket = function (int $t) use ($unit, $start, $tz) {
  $d = (new DateTimeImmutable('@' . $t))->setTimezone($tz);
  if ($unit === 'hour') return $d->format('Y-m-d H:00');
  if ($unit === 'month') return $d->format('Y-m-01');
  if ($unit === 'week') return $start->modify('+' . (intdiv((int) $start->diff($d)->days, 7) * 7) . ' days')->format('Y-m-d');
  return $d->format('Y-m-d');
};
foreach (events($start, $today) as $e) {
  $v = $e['v']; $n = $e['n'];
  if (!isset($people[$v])) $people[$v] = ['did' => [], 'new' => false, 'src' => '', 'cmp' => '', 'ad' => '', 'dev' => '', 'cc' => '', 'reg' => '', 'city' => '', 'area' => '', 'loc' => ''];
  $p = &$people[$v];
  foreach (['src', 'cmp', 'ad', 'dev', 'cc', 'reg', 'city', 'area', 'loc'] as $k) if (!empty($e[$k])) $p[$k] = $e[$k];
  if (!empty($e['new'])) $p['new'] = true;
  $visits[$e['s']] = 1;
  $st = steps($e);
  foreach ($st as $k) $p['did'][$k] = 1;
  unset($p);
  $b = $bucket((int) $e['t']);
  $bk[$b]['v'][$v] = 1;
  if (in_array('started', $st, true)) $bk[$b]['d'][$v] = 1;
  if ($n === 'view') { $views++; $pages[$e['p']]['n'] = ($pages[$e['p']]['n'] ?? 0) + 1; $pages[$e['p']]['v'][$v] = 1; }
  elseif ($n === 'time') $sec += (int) ($e['sec'] ?? 0);
  else $acts[$n][$v] = 1;
  if ($n === 'kit' && !empty($e['kit'])) $kits[$e['kit']][$v] = 1;
  if (isset($e['d']) && (in_array($n, KEPT, true) || in_array($n, SENT, true))) { // one design per visit: the last one
    $x = $designs[$e['s']] ?? ['acts' => []];
    $x['acts'][$n] = 1; $x['t'] = $e['t']; $x['d'] = $e['d']; $x['src'] = $e['src'] ?? ''; $x['area'] = $e['area'] ?? ($x['area'] ?? '');
    $designs[$e['s']] = $x;
  }
}

$group = function (callable $key) use ($people) {
  $g = [];
  foreach ($people as $p) {
    $k = $key($p); if ($k === null) continue; $id = json_encode($k);
    if (!isset($g[$id])) $g[$id] = $k + ['visitors' => 0, 'started' => 0, 'kept' => 0, 'sent' => 0];
    $g[$id]['visitors']++;
    foreach (['started', 'kept', 'sent'] as $s) if (isset($p['did'][$s])) $g[$id][$s]++;
  }
  usort($g, fn($a, $b) => [$b['sent'], $b['visitors']] <=> [$a['sent'], $a['visitors']]);
  return array_slice($g, 0, 25);
};
/* ---------- by area ----------
   Best answer first: what they typed, then where Google says the ad was tapped, then a guess from their internet connection. */
$where = function (array $p): array {
  if ($p['area'] !== '') return [$p['area'], 'typed'];
  $ad = ad_area($p['loc']);
  if ($ad !== '' && $ad !== 'Other' && !in_array($ad, PLACE_VAGUE, true)) return [$ad, 'ad'];
  if ($p['cc'] !== '' && !in_array($p['cc'], ['CA', 'XX', 'T1'], true)) return ['Outside Canada', 'net'];
  if ($p['city'] !== '') return [$p['city'] . ($p['reg'] !== '' && $p['reg'] !== 'MB' ? ", {$p['reg']}" : ''), 'net'];
  return $ad !== '' ? [$ad, 'ad'] : ['Not known', ''];
};
$areas = [];
$area = function (string $n, string $how) use (&$areas) { $areas[$n] = $areas[$n] ?? ['area' => $n, 'how' => [], 'visitors' => 0, 'started' => 0, 'kept' => 0, 'sent' => 0, 'won' => 0]; if ($how !== '') $areas[$n]['how'][$how] = ($areas[$n]['how'][$how] ?? 0) + 1; };
foreach ($people as $p) { [$n, $how] = $where($p); $area($n, $how); $areas[$n]['visitors']++; foreach (['started', 'kept', 'sent'] as $s) if (isset($p['did'][$s])) $areas[$n][$s]++; }
// kits won: leads from this period that Pete marked as won
foreach ((db_read('state', [])['state']['leads'] ?? []) as $l) {
  if (($l['status'] ?? '') !== 'won' || strtotime((string) ($l['created'] ?? '')) < $start->getTimestamp()) continue;
  $n = typed_area((string) ($l['postal'] ?? ''), (string) ($l['town'] ?? '')) ?: ad_area($l['loc'] ?? '') ?: 'Not known';
  $area($n, ''); $areas[$n]['won']++;
}
$areas = array_values($areas);
usort($areas, fn($a, $b) => [$a['area'] === 'Not known', $b['won'], $b['sent'], $b['started'], $b['visitors']] <=> [$b['area'] === 'Not known', $a['won'], $a['sent'], $a['started'], $a['visitors']]);

$count = function (array $sets) { $o = []; foreach ($sets as $k => $s) $o[] = ['name' => (string) $k, 'n' => count($s)]; usort($o, fn($a, $b) => $b['n'] <=> $a['n']); return $o; };

/* every slot on the chart, also the quiet ones, but none from before counting began */
$series = []; $now = time();
$step = ['hour' => '+1 hour', 'day' => '+1 day', 'week' => '+7 days', 'month' => '+1 month'][$unit];
for ($d = $start; $d->getTimestamp() <= $now; $d = $d->modify($step)) {
  if ($since && $d->modify($step)->format('Y-m-d H:i') <= $since . ' 00:00') continue;
  $k = $d->format($unit === 'hour' ? 'Y-m-d H:00' : 'Y-m-d');
  $series[] = ['at' => $k, 'visitors' => count($bk[$k]['v'] ?? []), 'designers' => count($bk[$k]['d'] ?? [])];
}

$choices = [];
foreach ($designs as $x) {
  $d = $x['d'];
  foreach (['style', 'depth', 'wall', 'trim', 'roof', 'door', 'tier'] as $k) if (isset($d[$k])) $choices[$k][$d[$k]] = ($choices[$k][$d[$k]] ?? 0) + 1;
  foreach (['sideWindows', 'doorWindow', 'shutters', 'ramp', 'loft', 'shelving', 'workbench', 'floorUpgrade', 'factoryPaint'] as $k) if (!empty($d[$k])) $choices['extras'][$k] = ($choices['extras'][$k] ?? 0) + 1;
}
foreach ($choices as &$c) { arsort($c); $c = array_map(fn($k, $n) => ['name' => (string) $k, 'n' => $n], array_keys($c), $c); } unset($c);

usort($designs, fn($a, $b) => $b['t'] <=> $a['t']);
$recent = array_map(function ($x) { $x['acts'] = array_keys($x['acts']); $x['at'] = gmdate('c', (int) $x['t']); unset($x['t']); return $x; }, array_slice($designs, 0, 12));

/* ---------- the period before, only when it was fully counted ---------- */
$before = null;
if ($since && $since <= $prev->format('Y-m-d')) {
  // today is not over yet, so compare with the same number of hours
  $cut = $now - ($start->getTimestamp() - $prev->getTimestamp());
  $pp = [];
  foreach (events($prev, $start->modify('-1 day')) as $e) { if ($e['t'] > $cut) continue; $pp[$e['v']] = $pp[$e['v']] ?? ['did' => []]; foreach (steps($e) as $k) $pp[$e['v']]['did'][$k] = 1; }
  $before = totals($pp);
}

$nv = count($visits);
out([
  'range' => $range, 'unit' => $unit, 'since' => $since, 'totals' => totals($people), 'before' => $before,
  'visits' => $nv, 'views' => $views, 'perVisit' => $nv ? round($views / $nv, 1) : 0, 'secPerVisit' => $nv ? (int) round($sec / $nv) : 0,
  'newVisitors' => count(array_filter($people, fn($p) => $p['new'])),
  'series' => $series, 'actions' => array_map('count', $acts),
  'sources' => $group(fn($p) => ['src' => $p['src'] ?: 'Direct']),
  'campaigns' => $group(fn($p) => $p['cmp'] !== '' ? ['src' => $p['src'], 'cmp' => $p['cmp'], 'ad' => $p['ad']] : null),
  'devices' => $group(fn($p) => $p['dev'] !== '' ? ['dev' => $p['dev']] : null),
  'areas' => array_slice($areas, 0, 60), 'cityOn' => count(array_filter($people, fn($p) => $p['city'] !== '')) > 0,
  'kits' => array_slice($count($kits), 0, 10),
  'pages' => array_map(fn($k, $x) => ['name' => $k, 'views' => $x['n'], 'n' => count($x['v'])], array_keys($pages), $pages),
  'designs' => count($designs), 'choices' => (object) $choices, 'recent' => $recent,
]);
