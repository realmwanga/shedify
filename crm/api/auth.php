<?php
/* CRM sign-in: first-time setup, sign in / out, change password, manage users. */
require __DIR__ . '/_lib.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
require_crm_header();
start_session();

$b = ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' ? json_body(20000) : [];
$act = $b['action'] ?? ($_GET['action'] ?? 'status');
$users = db_read('users', []);
$pub = fn($u) => ['username' => $u['username'], 'name' => $u['name'] ?? $u['username'], 'role' => $u['role'] ?? 'owner'];
$valid_pw = function ($p) { if (!is_string($p) || mb_strlen($p) < 8) fail('Use a password with at least 8 characters.'); };
$valid_un = function ($u) { $u = strtolower(clean_str($u, 60)); if (!preg_match('/^[a-z0-9._@+-]{3,60}$/', $u)) fail('Use a username or email with letters and numbers only.'); return $u; };

switch ($act) {
  case 'status':
    $u = current_user();
    out(['setup' => !$users, 'user' => $u ? $pub($u) : null]);

  case 'setup': // only works while no user exists
    $un = $valid_un($b['username'] ?? ''); $valid_pw($b['password'] ?? '');
    $made = false;
    db_update('users', function ($cur) use ($b, $un, &$made) {
      if ($cur) return null;
      $made = true;
      return [['username' => $un, 'name' => clean_str($b['name'] ?? '', 60) ?: $un, 'role' => 'owner', 'hash' => password_hash($b['password'], PASSWORD_DEFAULT), 'v' => 1]];
    }, []);
    if (!$made) fail('The CRM is already set up. Please sign in.', 409);
    session_regenerate_id(true); $_SESSION['user'] = $un; $_SESSION['v'] = 1;
    out(['user' => $pub(current_user())]);

  case 'login':
    rate_limit('login', 10, 900);
    $un = strtolower(clean_str($b['username'] ?? '', 60));
    foreach ($users as $u) {
      if ($u['username'] === $un && password_verify((string) ($b['password'] ?? ''), $u['hash'])) {
        session_regenerate_id(true); $_SESSION['user'] = $un; $_SESSION['v'] = $u['v'] ?? 0;
        out(['user' => $pub($u)]);
      }
    }
    usleep(400000);
    fail('That username and password don\'t match.', 401);

  case 'logout':
    $_SESSION = []; session_destroy(); out([]);

  case 'password':
    $me = require_login();
    if (!password_verify((string) ($b['current'] ?? ''), $me['hash'])) fail('Your current password is not right.');
    $valid_pw($b['password'] ?? '');
    db_update('users', function ($cur) use ($me, $b) { foreach ($cur as &$u) if ($u['username'] === $me['username']) { $u['hash'] = password_hash($b['password'], PASSWORD_DEFAULT); $u['v'] = ($u['v'] ?? 0) + 1; $_SESSION['v'] = $u['v']; } return $cur; }, []);
    out([]);

  case 'users':
    require_login(); out(['users' => array_map($pub, $users)]);

  case 'add-user':
    require_login();
    $un = $valid_un($b['username'] ?? ''); $valid_pw($b['password'] ?? '');
    db_update('users', function ($cur) use ($un, $b) {
      foreach ($cur as $u) if ($u['username'] === $un) fail('That username is taken.');
      $cur[] = ['username' => $un, 'name' => clean_str($b['name'] ?? '', 60) ?: $un, 'role' => 'staff', 'hash' => password_hash($b['password'], PASSWORD_DEFAULT), 'v' => 1];
      return $cur;
    }, []);
    out([]);

  case 'remove-user':
    $me = require_login();
    $un = strtolower(clean_str($b['username'] ?? '', 60));
    if ($un === $me['username']) fail('You can\'t remove yourself.');
    db_update('users', fn($cur) => array_values(array_filter($cur, fn($u) => $u['username'] !== $un)), []);
    out([]);
}
fail('Unknown action.');
