<?php
/**
 * Insurance questionnaire, after payment. Opened from the emailed link (?q=Q-…&t=token)
 * or from the owner's account (logged in). Collects the details and photos the insurer needs.
 */
declare(strict_types=1);
require dirname(__DIR__) . '/api/lib/bootstrap.php';
require dirname(__DIR__) . '/api/lib/insurance.php';
send_csp();
header('X-Robots-Tag: noindex, nofollow');
header('Referrer-Policy: no-referrer');
if (!installed()) { http_response_code(503); exit('Coming soon'); }
start_session();

$qno = preg_replace('/[^A-Z0-9-]/', '', strtoupper((string)($_GET['q'] ?? $_POST['q'] ?? '')));
$tok = preg_replace('/[^a-f0-9]/', '', (string)($_GET['t'] ?? $_POST['t'] ?? ''));
$me = current_user();
$st = db()->prepare('SELECT q.*, p.name AS pet, p.species, p.breed, p.gender, p.data AS pdata, u.name AS owner FROM quotes q JOIN pets p ON p.id = q.pet_id JOIN users u ON u.id = q.owner_id WHERE q.quote_no = ?');
$st->execute([$qno]);
$q = $st->fetch();
if ($q && !empty($q['pet_name'])) $q['pet'] = $q['pet_name'];   // name as given on the application
$ok = $q && (($me && (int)$me['id'] === (int)$q['owner_id'])
    || ($tok !== '' && !empty($q['q_token_hash']) && hash_equals((string)$q['q_token_hash'], hash('sha256', $tok)) && strtotime((string)$q['paid_at']) > time() - 90 * 86400));
if ($q && !$ok && $tok !== '') { usleep(300000); }
$editable = $q && in_array($q['status'], ['paid', 'details_received'], true);
$covers = $q ? (json_decode((string)$q['covers'], true) ?: []) : [];
$needValue = isset($covers['C']) || isset($covers['H']);
$pd = $q ? (json_decode((string)$q['pdata'], true) ?: []) : [];
$prev = $q ? (json_decode((string)($q['q_answers'] ?? ''), true) ?: []) : [];
$v = function (string $k, string $fallback = '') use (&$prev) { return (string)($prev[$k] ?? $fallback); };
$err = ''; $errs = []; $done = isset($_GET['saved']);
$ANG = ['Front' => 'Front', 'Back' => 'Back', 'Left' => 'Left side', 'Right' => 'Right side', 'Face' => 'Face close-up'];
$havePhotos = [];
if ($q) { $hp = db()->prepare("SELECT label FROM documents WHERE pet_id = ? AND kind = 'angle' AND label LIKE ?"); $hp->execute([$q['pet_id'], '%(' . $q['quote_no'] . ')']); foreach ($hp->fetchAll(PDO::FETCH_COLUMN) as $l) $havePhotos[strtok((string)$l, ' ')] = true; }

if ($ok && $editable && ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    if (!check_csrf()) $err = 'Your session expired. Please submit again.';
    elseif (rate_limited('ins_form', 20, 3600)) $err = 'Too many attempts. Please try again later.';
    else {
        $P = fn(string $k, int $max = 200) => mb_substr(trim((string)($_POST[$k] ?? '')), 0, $max);
        $a = [
            'full_name' => $P('full_name', 120), 'dob' => $P('dob', 10), 'pan' => strtoupper(str_replace(' ', '', $P('pan', 12))),
            'address' => $P('address', 300), 'city' => $P('city', 80), 'state' => $P('state', 80), 'pin' => $P('pin', 6),
            'pet_dob' => $P('pet_dob', 10), 'neutered' => in_array($_POST['neutered'] ?? '', ['Yes', 'No'], true) ? $_POST['neutered'] : '',
            'colour' => $P('colour', 120), 'chip' => $P('chip', 40), 'value' => preg_replace('/\D/', '', $P('value', 9)),
            'vacc_date' => $P('vacc_date', 10), 'vet' => $P('vet', 150), 'history' => $P('history', 2000),
            'insured_before' => in_array($_POST['insured_before'] ?? '', ['No', 'Yes'], true) ? $_POST['insured_before'] : '', 'insured_details' => $P('insured_details', 500),
        ];
        $isDate = fn($d) => (bool)preg_match('/^\d{4}-\d{2}-\d{2}$/', $d) && strtotime($d) <= time();
        if (mb_strlen($a['full_name']) < 3) $errs['full_name'] = 'Enter your full name as on your PAN.';
        if (!$isDate($a['dob']) || strtotime($a['dob']) > strtotime('-18 years')) $errs['dob'] = 'Enter your date of birth. You must be 18 or older.';
        if (!preg_match('/^[A-Z]{5}[0-9]{4}[A-Z]$/', $a['pan'])) $errs['pan'] = 'Enter a valid 10-character PAN, like ABCDE1234F.';
        if (mb_strlen($a['address']) < 8) $errs['address'] = 'Enter your house and street.';
        if ($a['city'] === '') $errs['city'] = 'Enter your city.';
        if (!preg_match('/^[1-9][0-9]{5}$/', $a['pin'])) $errs['pin'] = 'Enter a 6-digit PIN code.';
        if (!$isDate($a['pet_dob'])) $errs['pet_dob'] = 'Enter ' . $q['pet'] . "'s date of birth (an estimate is fine).";
        if ($a['neutered'] === '') $errs['neutered'] = 'Please choose one.';
        if (mb_strlen($a['colour']) < 2) $errs['colour'] = 'Describe the colour and any markings.';
        if ($needValue && (int)$a['value'] < 500) $errs['value'] = 'Enter the value in rupees. It is needed for the covers you chose.';
        if ($a['vacc_date'] !== '' && !$isDate($a['vacc_date'])) $errs['vacc_date'] = 'Check this date.';
        if (($q['ill_12m'] === 'Yes' || $q['ongoing'] === 'Yes') && mb_strlen($a['history']) < 5) $errs['history'] = 'You said ' . $q['pet'] . ' was unwell. Please tell us what happened and when.';
        if ($a['insured_before'] === '') $errs['insured_before'] = 'Please choose one.';
        if (empty($_POST['agree'])) $errs['agree'] = 'Please confirm the declaration.';
        foreach ($ANG as $k => $lbl) { $f = $_FILES['ph_' . $k] ?? null; if (empty($havePhotos[$k]) && (!$f || ($f['error'] ?? 4) === UPLOAD_ERR_NO_FILE)) $errs['ph_' . $k] = 'Add this photo.'; }
        if (!$errs) {
            try {
                foreach ($ANG as $k => $lbl) { $f = $_FILES['ph_' . $k] ?? null; if ($f && save_upload($f, (int)$q['pet_id'], 'angle', $k . ' photo (' . $q['quote_no'] . ')')) $havePhotos[$k] = true; }
                foreach (files_list('vacc_file') as $f) save_upload($f, (int)$q['pet_id'], 'record', 'Vaccination record (' . $q['quote_no'] . ')');
                db()->prepare("UPDATE quotes SET q_answers = ?, q_done_at = ?, full_name = ?, status = 'details_received', updated_at = ? WHERE id = ?")
                    ->execute([json_encode($a, JSON_UNESCAPED_UNICODE), now(), $a['full_name'], now(), $q['id']]);
                notify('ins_details', 'Insurance details received: ' . $q['pet'] . ' (' . $q['quote_no'] . ')', 'Ready to apply on the insurer portal.', 'quotes', (int)$q['id']);
                log_activity((int)$q['owner_id'], 'ins_details', $q['quote_no']);
                header('Location: /account/insurance.php?q=' . rawurlencode($q['quote_no']) . ($tok ? '&t=' . $tok : '') . '&saved=1'); exit;
            } catch (Throwable $ex) { $err = $ex instanceof RuntimeException ? $ex->getMessage() : 'Something went wrong. Please try again.'; error_log('ins form: ' . $ex->getMessage()); }
        } else { $err = 'Please check the highlighted answers.'; $prev = $a; }
    }
}
$paw = '<svg width="20" height="20" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><ellipse cx="12" cy="16" rx="5" ry="4.2"/><circle cx="5.5" cy="10" r="2.2"/><circle cx="9.5" cy="6" r="2.2"/><circle cx="14.5" cy="6" r="2.2"/><circle cx="18.5" cy="10" r="2.2"/></svg>';
$fe = function (string $k) use (&$errs) { return isset($errs[$k]) ? '<span class="errm" id="e_' . $k . '">' . e($errs[$k]) . '</span>' : ''; };
$ia = function (string $k) use (&$errs) { return isset($errs[$k]) ? ' aria-invalid="true" aria-describedby="e_' . $k . '"' : ''; };
$addr = trim(implode(', ', array_filter([(string)($pd['oHouse'] ?? ''), (string)($pd['oLocality'] ?? '')])));
?><!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer">
<title>Insurance details<?= $q && $ok ? ' for ' . e($q['pet']) : '' ?> · IndiaPetInsurance.com</title>
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700&display=swap">
<link rel="stylesheet" href="/assets/style.css?v=20">
</head>
<body style="padding-bottom:0" data-page="insform">
<a class="skip" href="#main">Skip to content</a>
<nav class="top" aria-label="Main"><div class="wrap"><a class="logo" href="/"><span class="mk"><?= $paw ?></span><span>IndiaPetInsurance<small>.com</small></span></a>
  <div class="navlinks"><a href="/">Home</a><a href="/insurance/">Insurance</a><a href="/#faq">Help</a></div>
  <div class="navright"><a class="navlogin" href="/account/" style="display:inline">My account</a></div></div></nav>
<main class="wrap insq" id="main">
<?php if (!$q || !$ok): ?>
  <div class="acct-card"><h1>We can't open this form</h1><p class="lede" style="font-size:1rem">The link may be incomplete or too old. Log in to your account to open it, or write to <a href="mailto:support@indiapetinsurance.com">support@indiapetinsurance.com</a>.</p><a class="btn btn-blue" href="/account/">Log in</a></div>
<?php elseif ($q['status'] === 'pending_payment'): ?>
  <div class="acct-card"><h1>Payment not completed</h1><p class="lede" style="font-size:1rem">Request <?= e($q['quote_no']) ?> for <?= e($q['pet']) ?> hasn't been paid yet, so there's nothing to fill in. Start again from the insurance page.</p><a class="btn btn-blue" href="/insurance/">Back to insurance</a></div>
<?php elseif (!$editable || $done): ?>
  <div class="acct-card">
    <span class="eyebrow">Insurance · <?= e($q['quote_no']) ?></span>
    <?php if ($done): ?><div hidden data-trk-event="ins_details_submitted" data-trk-params="{}"></div><?php endif; ?>
    <h1><?= $done ? 'Thank you. We have everything we need.' : 'Details received' ?></h1>
    <p class="lede" style="font-size:1rem">We're applying for <?= e($q['pet']) ?>'s policy with our insurance partner. You'll get the policy by email<?= !empty($q['email']) ? ' at ' . e($q['email']) : '' ?>, usually within 2–3 working days. If the insurer needs anything else, we'll contact you.</p>
    <?php if ($editable): ?><p><a href="/account/insurance.php?q=<?= e(rawurlencode($q['quote_no'])) ?><?= $tok ? '&amp;t=' . e($tok) : '' ?>">Change my answers</a></p><?php endif; ?>
    <a class="btn btn-blue" href="/account/">Go to my account</a>
  </div>
<?php else: ?>
  <header class="insq-head">
    <span class="eyebrow">Insurance · <?= e($q['quote_no']) ?> · paid ₹<?= number_format((int)$q['price']) ?></span>
    <h1>A few details for <?= e($q['pet']) ?>'s policy</h1>
    <p class="lede">The insurer needs these to issue the policy. It takes about 5 minutes. Have 5 photos of <?= e($q['pet']) ?> ready: front, back, both sides and face.</p>
  </header>
  <?php if ($err): ?><div class="note err-note" role="alert"><?= e($err) ?></div><?php endif; ?>
  <form method="post" enctype="multipart/form-data" class="insq-form" novalidate>
    <?= csrf_field() ?><input type="hidden" name="q" value="<?= e($q['quote_no']) ?>"><input type="hidden" name="t" value="<?= e($tok) ?>">
    <fieldset><legend>About you</legend>
      <div class="fld"><label for="f1">Full name as on PAN</label><input class="inp" id="f1" name="full_name" autocomplete="name" required value="<?= e($v('full_name', (string)($q['full_name'] ?: $q['owner']))) ?>"<?= $ia('full_name') ?>><?= $fe('full_name') ?></div>
      <div class="g2">
        <div class="fld"><label for="f2">Your date of birth</label><input class="inp" id="f2" type="date" name="dob" autocomplete="bday" required value="<?= e($v('dob')) ?>"<?= $ia('dob') ?>><?= $fe('dob') ?></div>
        <div class="fld"><label for="f3">PAN number</label><input class="inp mono" id="f3" name="pan" maxlength="10" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABCDE1234F" required value="<?= e($v('pan')) ?>"<?= $ia('pan') ?>><?= $fe('pan') ?: '<span class="hint">Needed for the insurer\'s KYC. Stored securely and shared only with the insurer.</span>' ?></div>
      </div>
      <div class="fld"><label for="f4">House and street</label><input class="inp" id="f4" name="address" autocomplete="street-address" required value="<?= e($v('address', $addr)) ?>"<?= $ia('address') ?>><?= $fe('address') ?></div>
      <div class="g3">
        <div class="fld"><label for="f5">City</label><input class="inp" id="f5" name="city" autocomplete="address-level2" required value="<?= e($v('city', (string)($pd['oCity'] ?? ''))) ?>"<?= $ia('city') ?>><?= $fe('city') ?></div>
        <div class="fld"><label for="f6">State</label><input class="inp" id="f6" name="state" autocomplete="address-level1" value="<?= e($v('state', (string)($pd['oState'] ?? ''))) ?>"></div>
        <div class="fld"><label for="f7">PIN code</label><input class="inp" id="f7" name="pin" inputmode="numeric" maxlength="6" autocomplete="postal-code" required value="<?= e($v('pin', (string)($pd['oPin'] ?? ''))) ?>"<?= $ia('pin') ?>><?= $fe('pin') ?></div>
      </div>
    </fieldset>
    <fieldset><legend>About <?= e($q['pet']) ?> (<?= e($q['breed']) ?>)</legend>
      <div class="g2">
        <div class="fld"><label for="p1">Date of birth</label><input class="inp" id="p1" type="date" name="pet_dob" required value="<?= e($v('pet_dob', (string)($q['pet_dob'] ?: ($pd['dob'] ?? '')))) ?>"<?= $ia('pet_dob') ?>><?= $fe('pet_dob') ?: '<span class="hint">An estimate is fine for adopted pets.</span>' ?></div>
        <div class="fld"><span class="lb" id="p2l">Neutered or spayed?</span><div class="pills" role="radiogroup" aria-labelledby="p2l"><?php foreach (['No', 'Yes'] as $o): ?><label class="pill"><input type="radio" name="neutered" value="<?= $o ?>" <?= $v('neutered') === $o ? 'checked' : '' ?>> <?= $o ?></label><?php endforeach; ?></div><?= $fe('neutered') ?></div>
      </div>
      <div class="g2">
        <div class="fld"><label for="p3">Colour and markings</label><input class="inp" id="p3" name="colour" required placeholder="e.g. golden, white patch on chest" value="<?= e($v('colour', (string)($pd['colour'] ?? ''))) ?>"<?= $ia('colour') ?>><?= $fe('colour') ?></div>
        <div class="fld"><label for="p4">Microchip number <span class="muted">(if any)</span></label><input class="inp mono" id="p4" name="chip" value="<?= e($v('chip')) ?>"></div>
      </div>
      <?php if ($needValue): ?><div class="fld"><label for="p5">Value of <?= e($q['pet']) ?> in ₹</label><input class="inp" id="p5" name="value" inputmode="numeric" required placeholder="What you paid, or would pay for a similar pet" value="<?= e($v('value')) ?>"<?= $ia('value') ?>><?= $fe('value') ?: '<span class="hint">Needed for the death or theft covers you chose.</span>' ?></div><?php endif; ?>
    </fieldset>
    <fieldset><legend>Health</legend>
      <div class="g2">
        <div class="fld"><label for="h1">Last vaccination date <span class="muted">(if you know it)</span></label><input class="inp" id="h1" type="date" name="vacc_date" value="<?= e($v('vacc_date', (string)($q['vacc_date'] ?? ''))) ?>"<?= $ia('vacc_date') ?>><?= $fe('vacc_date') ?></div>
        <div class="fld"><label for="h2">Vaccination record <span class="muted">(photo or PDF, optional)</span></label><input class="inp" id="h2" type="file" name="vacc_file[]" accept="image/*,application/pdf"></div>
      </div>
      <div class="fld"><label for="h3">Your vet or clinic <span class="muted">(optional)</span></label><input class="inp" id="h3" name="vet" value="<?= e($v('vet', (string)($pd['clinic'] ?? ''))) ?>"></div>
      <div class="fld"><label for="h4">Past illness, injury or surgery<?= ($q['ill_12m'] === 'Yes' || $q['ongoing'] === 'Yes') ? '' : ' <span class="muted">(if any)</span>' ?></label><textarea class="inp" id="h4" name="history" rows="3" placeholder="What happened, when, and the treatment"<?= $ia('history') ?>><?= e($v('history')) ?></textarea><?= $fe('history') ?></div>
      <div class="fld"><span class="lb" id="h5l">Has <?= e($q['pet']) ?> been insured before?</span><div class="pills" role="radiogroup" aria-labelledby="h5l"><?php foreach (['No', 'Yes'] as $o): ?><label class="pill"><input type="radio" name="insured_before" value="<?= $o ?>" <?= $v('insured_before') === $o ? 'checked' : '' ?>> <?= $o ?></label><?php endforeach; ?></div><?= $fe('insured_before') ?></div>
      <div class="fld"><label for="h6">If yes: insurer and any claims <span class="muted">(optional)</span></label><input class="inp" id="h6" name="insured_details" value="<?= e($v('insured_details')) ?>"></div>
    </fieldset>
    <fieldset><legend>Photos of <?= e($q['pet']) ?></legend>
      <p class="hint">Clear, recent photos in good light, the whole pet in view. The insurer uses them to identify <?= e($q['pet']) ?>.</p>
      <div class="insq-photos">
        <?php foreach ($ANG as $k => $lbl): ?><div class="fld insq-ph<?= !empty($havePhotos[$k]) ? ' have' : '' ?>"><label for="ph<?= $k ?>"><?= e($lbl) ?><?= !empty($havePhotos[$k]) ? ' <span class="ok-tag">✓ received</span>' : '' ?></label><input class="inp" id="ph<?= $k ?>" type="file" name="ph_<?= $k ?>" accept="image/*" capture="environment"<?= $ia('ph_' . $k) ?>><?= $fe('ph_' . $k) ?></div><?php endforeach; ?>
      </div>
    </fieldset>
    <label class="chk insq-agree"><input type="checkbox" name="agree" value="1"> <span>The details are true and complete. I understand that the insurer decides whether to accept the application and that conditions from before the policy start aren't covered.</span></label><?= $fe('agree') ?>
    <button class="btn btn-blue insq-send">Send details</button>
  </form>
<?php endif; ?>
</main>
<script src="/assets/track.js?v=2" defer></script><script src="/assets/nav.js?v=3" defer></script>
</body></html>
