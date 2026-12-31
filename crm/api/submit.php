<?php
/* Public: the website sends quote requests, WhatsApp leads and newsletter sign-ups here.
   They wait in an "inbox" until Pete opens the CRM, which files them under Leads. */
require __DIR__ . '/_lib.php';
header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex');
cors_public();
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') fail('Use POST.', 405);

$b = json_body(60000);
if (!empty($b['hp'])) out(['queued' => true]);           // spam trap field filled in: pretend it worked
rate_limit('submit', 30, 3600);

$kind = $b['kind'] ?? '';
$now = gmdate('c');
if ($kind === 'subscribe') {
  $email = clean_str($b['email'] ?? '', 160);
  if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Please enter a valid email.');
  $item = ['type' => 'subscribe', 'email' => $email, 'source' => clean_str($b['source'] ?? 'Website', 40), 'at' => $now];
} elseif ($kind === 'lead') {
  $ref = clean_str($b['ref'] ?? '', 40);
  if (!preg_match('/^[a-z0-9]{6,40}$/i', $ref)) fail('Bad request.');
  $name = clean_str($b['name'] ?? '', 100);
  if ($name === '') fail('Please enter your name.');
  if (strlen(preg_replace('/\D/', '', (string)($b['phone'] ?? '') . (string)($b['whatsapp'] ?? ''))) < 7) fail('Please enter a phone number.');
  $email = clean_str($b['email'] ?? '', 160);
  if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) fail('Please enter a valid email.');
  $item = ['type' => 'lead', 'ref' => $ref, 'at' => $now, 'name' => $name, 'email' => $email,
    'phone' => clean_str($b['phone'] ?? '', 40), 'whatsapp' => preg_replace('/\D/', '', clean_str($b['whatsapp'] ?? '', 20)),
    'town' => clean_str($b['town'] ?? '', 120), 'postal' => clean_postal($b['postal'] ?? ''), 'source' => clean_str($b['source'] ?? 'Website', 40),
    'loc' => preg_match('/^\d{1,12}$/', (string) ($b['loc'] ?? '')) ? (string) $b['loc'] : '',
    'interest' => clean_str($b['interest'] ?? '', 120), 'design' => clean_design($b['design'] ?? null),
    'note' => clean_str($b['note'] ?? '', 2000), 'news' => !empty($b['news'])];
} else fail('Bad request.');

$count = 0;
db_update('inbox', function ($q) use ($item, &$count) {
  $q = is_array($q) ? $q : [];
  if (count($q) >= 2000) fail('We are getting a lot of requests right now. Please try again later or WhatsApp us.', 503);
  $q[] = $item; $count = count($q); return $q;
}, []);

if ($item['type'] === 'lead' && $item['interest'] !== '') {
  // one alert per request (a WhatsApp follow-up for the same request has no "interest")
  $lines = ["New quote request on shedifykits.com", '', "Name: {$item['name']}", "Shed: {$item['interest']}",
    'Phone: ' . ($item['phone'] ?: '-'), 'WhatsApp: ' . ($item['whatsapp'] ?: '-'), 'Email: ' . ($item['email'] ?: '-'),
    'Town: ' . ($item['town'] ?: '-'), 'Postal code: ' . ($item['postal'] ?: '-'), "How: {$item['source']}", '', $item['note'], '',
    'Open the CRM to see the design and your price: https://' . ($_SERVER['HTTP_HOST'] ?? 'crm.shedifykits.com') . '/#leads'];
  notify("New quote request: {$item['name']} ({$item['interest']})", implode("\n", $lines));
}
out(['queued' => true]);
