<?php
/* Public: contact details the website shows (Pete edits them in CRM Settings). No prices, ever. */
require __DIR__ . '/_lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=300');
cors_public();
$st = db_read('state', null);
$s = $st['state']['settings'] ?? [];
// Sample details from before launch are never shown; the website then uses its own (assets/js/config.js).
$samples = ['(204) 555-0100', '12045550100', 'hello@shedifykits.com', 'Southern Manitoba'];
foreach (['whatsapp', 'phone', 'email', 'base'] as $k) if (in_array(trim((string) ($s[$k] ?? '')), $samples, true)) $s[$k] = '';
out(['contact' => [
  'whatsapp' => preg_replace('/\D/', '', (string) ($s['whatsapp'] ?? '')),
  'phone' => (string) ($s['phone'] ?? ''),
  'email' => (string) ($s['email'] ?? ''),
  'area' => (string) ($s['base'] ?? ''),
]]);
