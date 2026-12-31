<?php
/**
 * Create a dog/cat ID. multipart/form-data:
 *   data      JSON with all wizard fields
 *   photo     front photo (required; the browser checks it shows a dog/cat, data.photoCheck says how it went)
 *   docs[]    vaccination cards / reports (optional)
 * Account: a new mobile creates an account with data.password (min 8 characters) and logs the owner in.
 * A mobile that already has an account must give that account's password (or be logged in).
 * The browser also gets a private owner key for this ID (see pet_for_request).
 * Every new ID is free for FREE_MONTHS months.
 */
declare(strict_types=1);
require __DIR__ . '/lib/bootstrap.php';
require_installed_api();
require_ajax_post();
start_session();

if (rate_limited('pet_create', 15, 3600)) fail('Too many IDs created from this connection. Please try again in an hour.', 429);

$d = json_decode((string)($_POST['data'] ?? ''), true);
if (!is_array($d)) fail('Missing form data.');

$errors = [];
$species = in_array($d['species'] ?? '', ['dog', 'cat', 'other'], true) ? $d['species'] : '';
$name = str_field($d, 'name', 40);
$breed = str_field($d, 'breed', 80);
$gender = yn($d, 'gender', $species === 'other' ? ['m', 'f', 'u'] : ['m', 'f']);
// Other pets: 'Other' plus a typed kind becomes the kind itself (e.g. Tortoise)
if ($species === 'other' && $breed === 'Other' && str_field($d, 'otherKind', 40) !== '') $breed = str_field($d, 'otherKind', 40);
$oName = str_field($d, 'oName', 120);
$oMobile = clean_mobile($d['oMobile'] ?? '');
$oEmail = strtolower(str_field($d, 'oEmail', 190));
$oPin = preg_replace('/\D/', '', (string)($d['oPin'] ?? ''));
$state = str_field($d, 'oState', 80);
if (!$species) $errors['species'] = 'Choose dog, cat or other pet.';
if ($name === '') $errors['name'] = 'Add a name.';
if ($breed === '') $errors['breed'] = $species === 'other' ? 'Choose what kind of pet.' : 'Choose a breed.';
if (!$gender) $errors['gender'] = 'Choose male or female.';
if ($oName === '') $errors['oName'] = 'Add your name.';
if (!valid_mobile($oMobile)) $errors['oMobile'] = 'Enter a valid 10-digit mobile.';
if ($oEmail !== '' && !filter_var($oEmail, FILTER_VALIDATE_EMAIL)) $errors['oEmail'] = 'Check the email.';
if ($oPin !== '' && !preg_match('/^\d{6}$/', $oPin)) $errors['oPin'] = 'PIN codes are 6 digits.';
$pw = (string)($d['password'] ?? '');
$me = current_user();
if ($me && $me['role'] !== 'owner') $me = null;   // staff testing the form: treat as a visitor
$existing = $me ? null : find_user_by_login($oMobile);
$hasAccount = $existing && !empty($existing['password_hash']);
if (!$me && !$hasAccount && !valid_password($pw)) $errors['password'] = 'Create a password of at least ' . MIN_PASSWORD . ' characters.';
if (!$me && $hasAccount && $pw === '') $errors['password'] = 'This mobile already has an account. Enter its password.';
if (!files_list('photo')) $errors['photo'] = 'Add a photo of your ' . ($species ?: 'pet') . '.';
if (empty($d['cTerms'])) $errors['cTerms'] = 'Please accept the terms.';
foreach (['doctorPh', 'cOwnerPh', 'clinicPh', 'eMobile'] as $k) { $v = clean_mobile($d[$k] ?? ''); if ($v !== '' && !valid_mobile($v)) $errors[$k] = 'Enter a valid 10-digit mobile.'; }
if ($errors) fail('Please fix the highlighted fields.', 422, ['fields' => $errors]);

$pdo = db();
$user = $me;
$newAccount = false; $loginAfter = false; $accountNote = $me ? 'logged_in' : '';
if (!$user && $hasAccount) {
    // This mobile already has an account: the right password logs the owner in and adds the ID to it.
    if (rate_limited('pwfail:' . $oMobile, 10, 900, false) || rate_limited('login', 20, 900)) fail('Too many attempts. Please wait 15 minutes and try again.', 429);
    if (!password_verify($pw, (string)$existing['password_hash'])) fail('That password is wrong for this mobile number.', 401, ['code' => 'login_required', 'fields' => ['password' => 'Wrong password. Try again or use "Forgot password".']]);
    if ($existing['status'] !== 'active') fail('This account is disabled. Contact support.', 403);
    $user = $existing; $loginAfter = true; $accountNote = 'existing';
} elseif (!$user && $existing) {
    // Owner made IDs before accounts existed. Set the password only if this browser holds the private key of every one
    // of those IDs, so nobody can take over someone else's records by typing their mobile number.
    $have = [];
    foreach (array_slice(is_array($d['keys'] ?? null) ? $d['keys'] : [], 0, 30) as $k) { if (is_string($k) && $k !== '') $have[hash('sha256', $k)] = true; }
    $st = $pdo->prepare('SELECT owner_key_hash FROM pets WHERE owner_id = ?'); $st->execute([$existing['id']]);
    $all = true; foreach ($st->fetchAll(PDO::FETCH_COLUMN) as $h) { if (!$h || empty($have[$h])) { $all = false; break; } }
    $user = $existing;
    if ($all) {
        $em = $oEmail !== '' && empty($existing['email']) && !find_user_by_login($oEmail) ? $oEmail : ($existing['email'] ?: null);
        $pdo->prepare('UPDATE users SET password_hash = ?, email = ? WHERE id = ?')->execute([password_hash($pw, PASSWORD_DEFAULT), $em, $existing['id']]);
        $loginAfter = true; $accountNote = 'created';
    } else { $accountNote = 'claim_failed'; }
} elseif (!$user) {
    $email = $oEmail !== '' && !find_user_by_login($oEmail) ? $oEmail : null;
    $pdo->prepare('INSERT INTO users (role, name, email, mobile, password_hash, status, mobile_verified, created_at) VALUES (?,?,?,?,?,?,?,?)')
        ->execute(['owner', $oName, $email, $oMobile, password_hash($pw, PASSWORD_DEFAULT), 'active', 0, now()]);
    $user = ['id' => (int)$pdo->lastInsertId(), 'name' => $oName, 'role' => 'owner', 'status' => 'active'];
    $newAccount = true; $loginAfter = true; $accountNote = 'created';
}
$ownerKey = bin2hex(random_bytes(24));

// Keep a clean copy of every wizard field.
$allowed = ['species','name','breed','gender','neutered','dobMode','dob','ageY','ageM','weight','colour','marks','lic','licNo','licAuth','kci','kciNo','chip','chipNo',
  'records','rabies','core','deworm','conditions','meds','clinicNone','clinic','clinicArea','doctor','doctorPh','cOwner','cOwnerPh','clinicPh',
  'oName','oMobile','oEmail','oHouse','oLocality','oCity','oState','oPin','eName','eMobile','pubPhone','pubAddr','pubVet','pubAllergy','cTerms','cWa','cMkt','src','entry','photoCheck','otherKind'];
$clean = [];
foreach ($allowed as $k) { if (array_key_exists($k, $d)) $clean[$k] = is_bool($d[$k]) ? $d[$k] : mb_substr(trim((string)$d[$k]), 0, 200); }
$clean['oMobile'] = $oMobile;
$clean['oEmail'] = $oEmail;
if ($attr = attribution()) $clean['utm'] = $attr;
$docCount = 0;

try {
    $pdo->beginTransaction();
    $idNo = new_pet_id($state);
    $until = date('Y-m-d 23:59:59', strtotime('+' . FREE_MONTHS . ' months'));
    $pdo->prepare('INSERT INTO pets (id_no, owner_id, species, name, breed, gender, city, state, clinic, doctor_mobile, pub_phone, pub_addr, pub_vet, pub_allergy, status, data, owner_key_hash, active_until, created_at, updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')->execute([
        $idNo, $user['id'], $species, $name, $breed, $gender, str_field($d, 'oCity', 80), $state, str_field($d, 'clinic', 160), clean_mobile($d['doctorPh'] ?? '') ?: null,
        !empty($d['pubPhone']) ? 1 : 0, in_array($d['pubAddr'] ?? '', ['exact', 'hidden'], true) ? $d['pubAddr'] : 'locality', !empty($d['pubVet']) ? 1 : 0, !empty($d['pubAllergy']) ? 1 : 0,
        'active', json_encode($clean, JSON_UNESCAPED_UNICODE), hash('sha256', $ownerKey), $until, now(), now()]);
    $petId = (int)$pdo->lastInsertId();
    foreach (files_list('photo') as $f) { if (save_upload($f, $petId, 'photo', 'Profile photo')) $docCount++; break; }
    foreach (array_slice(files_list('docs'), 0, 15) as $f) { if (save_upload($f, $petId, 'record', 'Health record')) $docCount++; }
    $pdo->commit();
} catch (Throwable $ex) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    if ($newAccount) { $pdo->prepare('DELETE FROM users WHERE id = ?')->execute([$user['id']]); }
    error_log('pet create: ' . $ex->getMessage());
    fail($ex instanceof RuntimeException ? $ex->getMessage() : 'Something went wrong while saving. Please try again.', 500);
}

$photoNote = ['ok' => 'checked ✓', 'manual' => 'NEEDS REVIEW (' . ($species === 'other' ? 'other pet, photo not checked by AI' : 'AI found no ' . $species) . ')'][(string)($clean['photoCheck'] ?? '')] ?? 'not checked';
if (!empty($d['cWa']) || !empty($d['cMkt'])) log_activity($user['id'], 'whatsapp_consent', '+91 ' . $oMobile . ' · updates: ' . (!empty($d['cWa']) ? 'yes' : 'no') . ' · offers: ' . (!empty($d['cMkt']) ? 'yes' : 'no') . ' · ' . $idNo);
if (!empty($d['cMkt'])) { $pdo->prepare('UPDATE users SET marketing = 1 WHERE id = ?')->execute([$user['id']]); }
if ($newAccount) { notify('owner_signup', 'New owner: ' . $oName, '+91 ' . $oMobile . ($oEmail ? ' · ' . $oEmail : ''), 'users', $user['id']); }
notify('pet_created', (($d['entry'] ?? '') === 'insurance' ? 'New ID via insurance quote: ' : 'New ID: ') . $name . ' (' . $breed . ')', $idNo . ' · ' . $oName . ' · +91 ' . $oMobile . ' · ' . str_field($d, 'oCity', 80) . ($docCount ? " · $docCount file(s)" : '') . ' · photo ' . $photoNote . (!empty($d['src']) ? ' · ' . str_field($d, 'src', 160) : ''), 'pets', $petId);
log_activity($user['id'], 'pet_created', $idNo);
if ($loginAfter) { login_user($user + ['id' => $user['id']]); log_activity((int)$user['id'], 'login', 'id form'); }

json_out(['ok' => true, 'id_no' => $idNo, 'profile_url' => site_url('p/' . $idNo), 'files' => $docCount, 'new_account' => $newAccount, 'pet_key' => $ownerKey,
    'account' => $accountNote, 'logged_in' => $loginAfter || (bool)$me, 'active_until' => substr($until, 0, 10), 'free_months' => FREE_MONTHS, 'plan_price' => PLAN_PRICE]);
