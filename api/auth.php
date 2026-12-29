<?php
/** Owner/staff session API used by the website. GET ?action=me · POST {action: login|logout} */
declare(strict_types=1);
require __DIR__ . '/lib/bootstrap.php';
require_installed_api();
start_session();

$action = $_GET['action'] ?? '';
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET' && $action === 'me') {
    $u = current_user();
    if (!$u) json_out(['ok' => true, 'user' => null]);
    $st = db()->prepare('SELECT id_no, name, species, breed, status, active_until, created_at FROM pets WHERE owner_id = ? ORDER BY id DESC');
    $st->execute([$u['id']]);
    $pets = array_map(fn($p) => ['id_no' => $p['id_no'], 'name' => $p['name'], 'species' => $p['species'], 'breed' => $p['breed'], 'until' => substr(pet_until($p), 0, 10), 'active' => pet_active($p)], $st->fetchAll());
    // Address etc. from the latest ID, so a second ID doesn't need retyping
    $profile = [];
    $lp = db()->prepare('SELECT data FROM pets WHERE owner_id = ? ORDER BY id DESC LIMIT 1');
    $lp->execute([$u['id']]);
    if ($row = $lp->fetch()) { $dd = json_decode($row['data'], true) ?: []; foreach (['oName','oMobile','oEmail','oHouse','oLocality','oCity','oState','oPin','eName','eMobile'] as $k) { if (isset($dd[$k])) $profile[$k] = $dd[$k]; } }
    json_out(['ok' => true, 'user' => ['name' => $u['name'], 'role' => $u['role'], 'mobile' => $u['mobile']], 'pets' => $pets, 'profile' => $profile]);
}

require_ajax_post();
$d = body_json();
$action = (string)($d['action'] ?? $action);

if ($action === 'login') {
    if (rate_limited('login', 8, 900) || rate_limited('loginid:' . strtolower(trim((string)($d['login'] ?? ''))), 10, 900, false)) fail('Too many attempts. Please wait 15 minutes and try again.', 429);
    $u = find_user_by_login((string)($d['login'] ?? ''));
    if (!$u || !$u['password_hash'] || !password_verify((string)($d['password'] ?? ''), $u['password_hash'])) fail('That mobile/email and password don\'t match.', 401);
    if ($u['status'] !== 'active') fail('This account is disabled. Contact support.', 403);
    login_user($u);
    log_activity((int)$u['id'], 'login', 'website');
    json_out(['ok' => true, 'user' => ['name' => $u['name'], 'role' => $u['role']]]);
}
if ($action === 'logout') { logout_user(); json_out(['ok' => true]); }

/* Forgot password: always the same answer, so nobody can find out which numbers have accounts. */
if ($action === 'forgot') {
    if (rate_limited('forgot', 5, 3600)) fail('Too many requests. Please try again in an hour.', 429);
    $u = find_user_by_login((string)($d['login'] ?? ''));
    if ($u && $u['status'] === 'active' && !empty($u['password_hash'])) start_password_reset($u);
    json_out(['ok' => true]);
}

/* Owners who made IDs before accounts existed: set a password, proved by the private keys this browser holds for every one of their IDs. */
if ($action === 'claim') {
    if (rate_limited('claim', 10, 3600)) fail('Too many attempts. Please try again later.', 429);
    $u = find_user_by_login(clean_mobile($d['mobile'] ?? ''));
    $pw = (string)($d['password'] ?? '');
    if (!valid_password($pw)) fail('Create a password of at least ' . MIN_PASSWORD . ' characters.', 422, ['fields' => ['password' => 'At least ' . MIN_PASSWORD . ' characters.']]);
    if (!$u || $u['role'] !== 'owner' || $u['status'] !== 'active') fail('We could not set up an account for this number from this device.', 403);
    if (!empty($u['password_hash'])) fail('This number already has an account. Log in, or use "Forgot password".', 409, ['code' => 'has_account']);
    $have = [];
    foreach (array_slice(is_array($d['keys'] ?? null) ? $d['keys'] : [], 0, 30) as $k) { if (is_string($k) && $k !== '') $have[hash('sha256', $k)] = true; }
    $st = db()->prepare('SELECT owner_key_hash FROM pets WHERE owner_id = ?'); $st->execute([$u['id']]);
    $hs = $st->fetchAll(PDO::FETCH_COLUMN);
    foreach ($hs as $h) { if (!$h || empty($have[$h])) fail('Some IDs on this number were made on another phone. WhatsApp or email us and we will set up your account.', 403, ['code' => 'other_device']); }
    if (!$hs) fail('We could not set up an account for this number from this device.', 403);
    db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([password_hash($pw, PASSWORD_DEFAULT), $u['id']]);
    login_user($u); log_activity((int)$u['id'], 'account_claimed');
    json_out(['ok' => true]);
}
fail('Unknown action');
