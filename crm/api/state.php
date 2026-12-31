<?php
/* CRM data: load and save everything Pete manages (leads, customers, materials, settings…).
   On load, new requests waiting in the inbox are filed into Leads and Newsletter. */
require __DIR__ . '/_lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
$me = require_login();
session_write_close();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

function next_id(array $list, string $prefix): string {
  $n = 1000; foreach ($list as $x) { $p = explode('-', (string) ($x['id'] ?? '')); if (($p[0] ?? '') === $prefix && is_numeric($p[1] ?? '')) $n = max($n, (int) $p[1]); }
  return $prefix . '-' . ($n + 1);
}
function file_inbox(array &$s, array $items): int {
  $new = 0;
  foreach (['leads', 'subscribers', 'activity'] as $k) if (!isset($s[$k]) || !is_array($s[$k])) $s[$k] = [];
  foreach ($items as $it) {
    if (($it['type'] ?? '') === 'subscribe' || (($it['type'] ?? '') === 'lead' && !empty($it['news']) && !empty($it['email']))) {
      $email = strtolower($it['email']); $have = false;
      foreach ($s['subscribers'] as $x) if (strtolower($x['email'] ?? '') === $email) $have = true;
      if (!$have) { array_unshift($s['subscribers'], ['email' => $it['email'], 'name' => $it['name'] ?? '', 'source' => $it['type'] === 'lead' ? 'Quote form' : ($it['source'] ?? 'Website'), 'joined' => $it['at'], 'status' => 'active']);
        array_unshift($s['activity'], ['at' => $it['at'], 'text' => "New newsletter subscriber: {$it['email']}"]); }
    }
    if (($it['type'] ?? '') !== 'lead') continue;
    $found = null;
    foreach ($s['leads'] as $i => $l) if (($l['ref'] ?? '') === $it['ref']) $found = $i;
    if ($found !== null) {
      $l = &$s['leads'][$found];
      if (!empty($it['note']) && !in_array($it['note'], array_column($l['notes'] ?? [], 'text'), true)) $l['notes'][] = ['at' => $it['at'], 'text' => $it['note']];
      if (empty($l['whatsapp']) && !empty($it['whatsapp'])) $l['whatsapp'] = $it['whatsapp'];
      unset($l); continue;
    }
    $lead = ['id' => next_id($s['leads'], 'L'), 'ref' => $it['ref'], 'name' => $it['name'], 'email' => $it['email'], 'phone' => $it['phone'] ?: $it['whatsapp'],
      'whatsapp' => $it['whatsapp'], 'town' => $it['town'], 'km' => 0, 'source' => $it['source'], 'status' => 'new',
      'interest' => $it['interest'] ?: 'General enquiry', 'created' => $it['at'], 'notes' => $it['note'] ? [['at' => $it['at'], 'text' => $it['note']]] : []];
    if (!empty($it['postal'])) $lead['postal'] = $it['postal'];
    if (!empty($it['loc'])) $lead['loc'] = $it['loc'];
    if (!empty($it['design'])) $lead['design'] = $it['design'];
    array_unshift($s['leads'], $lead); $new++;
    array_unshift($s['activity'], ['at' => $it['at'], 'text' => "New lead from {$lead['source']}: {$lead['name']} ({$lead['interest']})"]);
  }
  $s['activity'] = array_slice($s['activity'], 0, 300);
  return $new;
}
function backup(): void {
  $dir = data_dir() . '/backups'; if (!is_dir($dir)) @mkdir($dir, 0700);
  $f = "$dir/state-" . gmdate('Y-m-d') . '.php';
  if (!is_file($f) && is_file(data_dir() . '/state.php')) @copy(data_dir() . '/state.php', $f);
  $all = glob("$dir/state-*.php") ?: []; sort($all);
  foreach (array_slice($all, 0, max(0, count($all) - 30)) as $old) @unlink($old);
}

if ($method === 'GET' && isset($_GET['check'])) {
  $st = db_read('state', null);
  out(['rev' => $st['rev'] ?? 0, 'inbox' => count(db_read('inbox', []))]);
}

if ($method === 'GET') {
  $inbox = db_read('inbox', []);
  $taken = 0; $new = 0;
  $st = db_update('state', function ($cur) use ($inbox, &$taken, &$new) {
    if (!$cur || !isset($cur['state'])) return null;            // not set up yet: leave the inbox waiting
    if (!$inbox) return null;
    $new = file_inbox($cur['state'], $inbox); $taken = count($inbox);
    $cur['rev']++; $cur['updated'] = gmdate('c'); $cur['by'] = 'website';
    return $cur;
  }, null);
  if ($taken) db_update('inbox', fn($q) => array_slice(is_array($q) ? $q : [], $taken), []);
  out(['rev' => $st['rev'] ?? 0, 'state' => $st['state'] ?? null, 'newLeads' => $new, 'user' => $me['username']]);
}

if ($method === 'PUT' || $method === 'POST') {
  $b = json_body(8000000);
  if (!isset($b['state']) || !is_array($b['state'])) fail('Bad request.');
  $conflict = null; $rev = (int) ($b['rev'] ?? -1);
  backup();
  $st = db_update('state', function ($cur) use ($b, $rev, $me, &$conflict) {
    $curRev = $cur['rev'] ?? 0;
    if ($rev !== $curRev) { $conflict = $cur; return null; }
    return ['rev' => $curRev + 1, 'updated' => gmdate('c'), 'by' => $me['username'], 'state' => $b['state']];
  }, null);
  if ($conflict !== null) { http_response_code(409); echo json_encode(['ok' => false, 'error' => 'changed', 'rev' => $conflict['rev'] ?? 0, 'state' => $conflict['state'] ?? null], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
  out(['rev' => $st['rev']]);
}
fail('Unknown request.', 405);
