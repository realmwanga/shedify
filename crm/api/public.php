<?php
/* Public: contact details the website shows (Pete edits them in CRM Settings). No prices, ever. */
require __DIR__ . '/_lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=300');
cors_public();
$st = db_read('state', null);
$s = $st['state']['settings'] ?? [];
out(['contact' => [
  'whatsapp' => preg_replace('/\D/', '', (string) ($s['whatsapp'] ?? '')),
  'phone' => (string) ($s['phone'] ?? ''),
  'email' => (string) ($s['email'] ?? ''),
  'area' => (string) ($s['base'] ?? ''),
]]);
