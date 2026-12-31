<?php
/** Owner portal: log in, see your dogs and cats, change what the QR profile shows, track orders and quotes. */
declare(strict_types=1);
require dirname(__DIR__) . '/api/lib/bootstrap.php';
send_csp();
header('X-Robots-Tag: noindex, nofollow');
if (!installed()) { http_response_code(503); exit('Coming soon'); }
start_session();

function q(string $sql, array $args = []): PDOStatement { $st = db()->prepare($sql); $st->execute($args); return $st; }
$me = current_user();
$msg = $_SESSION['flash'] ?? null; unset($_SESSION['flash']);
$err = '';

if (isset($_GET['logout'])) { logout_user(); header('Location: /account/'); exit; }

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
    if (!check_csrf()) { $err = 'Your session expired. Please try again.'; }
    elseif (!$me && ($_POST['a'] ?? '') === 'forgot') {
        if (rate_limited('forgot', 5, 3600)) $err = 'Too many requests. Please try again in an hour.';
        else {
            $u = find_user_by_login((string)($_POST['login'] ?? ''));
            if ($u && $u['status'] === 'active' && !empty($u['password_hash'])) start_password_reset($u);
            $_SESSION['flash'] = 'If that account has an email address, we have sent it a link to set a new password. It expires in 1 hour.';
            header('Location: /account/?forgot=sent'); exit;
        }
    } elseif (!$me && ($_POST['a'] ?? '') === 'reset') {
        $ru = user_by_reset_token((string)($_POST['token'] ?? ''));
        $np = (string)($_POST['new'] ?? '');
        if (!$ru) $err = 'This reset link has expired or was already used. Ask for a new one.';
        elseif (!valid_password($np)) $err = 'Your new password needs at least ' . MIN_PASSWORD . ' characters.';
        elseif ($np !== (string)($_POST['new2'] ?? '')) $err = 'The two passwords don\'t match.';
        else {
            q('UPDATE users SET password_hash = ?, reset_hash = NULL, reset_expires = NULL WHERE id = ?', [password_hash($np, PASSWORD_DEFAULT), $ru['id']]);
            log_activity((int)$ru['id'], 'password_reset_done');
            login_user($ru); $_SESSION['flash'] = 'Your new password is saved and you are logged in.';
            header('Location: /account/'); exit;
        }
    } elseif (!$me) {
        $lg = strtolower(trim((string)($_POST['login'] ?? '')));
        if (rate_limited('login', 8, 900) || rate_limited('loginid:' . $lg, 10, 900, false)) $err = 'Too many attempts. Please wait 15 minutes.';
        else {
            $u = find_user_by_login((string)($_POST['login'] ?? ''));
            if ($u && $u['status'] === 'active' && $u['password_hash'] && password_verify((string)($_POST['password'] ?? ''), $u['password_hash'])) {
                login_user($u); log_activity((int)$u['id'], 'login', 'account');
                header('Location: ' . (in_array($u['role'], STAFF_ROLES, true) ? '/admin/' : '/account/')); exit;
            }
            $err = 'That mobile/email and password don\'t match.';
        }
    } else {
        $a = $_POST['a'] ?? '';
        if ($a === 'privacy') {
            $pid = (int)($_POST['pet'] ?? 0);
            $own = q('SELECT id, data FROM pets WHERE id = ? AND owner_id = ?', [$pid, $me['id']])->fetch();
            if ($own) {
                $pp = isset($_POST['pub_phone']) ? 1 : 0; $pa = in_array($_POST['pub_addr'] ?? '', ['exact', 'hidden'], true) ? $_POST['pub_addr'] : 'locality'; $pv = isset($_POST['pub_vet']) ? 1 : 0; $pal = isset($_POST['pub_allergy']) ? 1 : 0;
                $d = json_decode($own['data'], true) ?: [];
                $d['pubPhone'] = (bool)$pp; $d['pubAddr'] = $pa; $d['pubVet'] = (bool)$pv; $d['pubAllergy'] = (bool)$pal;
                q('UPDATE pets SET pub_phone = ?, pub_addr = ?, pub_vet = ?, pub_allergy = ?, data = ?, updated_at = ? WHERE id = ?', [$pp, $pa, $pv, $pal, json_encode($d, JSON_UNESCAPED_UNICODE), now(), $pid]);
                log_activity((int)$me['id'], 'privacy_update', 'pet ' . $pid);
                $_SESSION['flash'] = 'Saved. The QR profile is updated.';
            }
        } elseif ($a === 'prefs') {
            q('UPDATE users SET marketing = ? WHERE id = ?', [isset($_POST['marketing']) ? 1 : 0, $me['id']]);
            log_activity((int)$me['id'], 'prefs_update', isset($_POST['marketing']) ? 'marketing on' : 'marketing off');
            $_SESSION['flash'] = 'Your message preferences are saved.';
        } elseif ($a === 'password') {
            if (!password_verify((string)($_POST['current'] ?? ''), (string)$me['password_hash'])) $err = 'Current password is wrong.';
            elseif (!valid_password((string)($_POST['new'] ?? ''))) $err = 'New password must be at least ' . MIN_PASSWORD . ' characters.';
            else { q('UPDATE users SET password_hash = ?, reset_hash = NULL, reset_expires = NULL WHERE id = ?', [password_hash((string)$_POST['new'], PASSWORD_DEFAULT), $me['id']]); log_activity((int)$me['id'], 'password_change'); $_SESSION['flash'] = 'Password changed.'; }
        }
        if (!$err) { header('Location: /account/'); exit; }
    }
}
?><!doctype html>
<html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex">
<title><?= $me ? 'My account' : (isset($_GET['reset']) ? 'Set a new password' : (isset($_GET['forgot']) ? 'Forgot password' : 'Log in')) ?> · IndiaPetInsurance.com</title>
<?php if (isset($_GET['reset'])): ?><meta name="referrer" content="no-referrer"><?php endif; ?>
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/pjs-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/style.css?v=24">
</head>
<?php
$paw = '<svg width="22" height="22" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><ellipse cx="12" cy="16" rx="5" ry="4.2"/><circle cx="5.5" cy="10" r="2.2"/><circle cx="9.5" cy="6" r="2.2"/><circle cx="14.5" cy="6" r="2.2"/><circle cx="18.5" cy="10" r="2.2"/></svg>';
$legal = '<footer class="acct-foot"><div class="wrap"><div class="legalbar"><span>© 2026 Scram Technologies Pvt. Ltd.</span><nav aria-label="Legal"><a href="/privacy-policy/">Privacy Policy</a><a href="/terms/">Terms of Use</a><a href="/refund-policy/">Returns &amp; Refunds</a><a href="mailto:support@indiapetinsurance.com">support@indiapetinsurance.com</a></nav></div></div></footer>';
// Result of a Razorpay payment made on Razorpay's own page (redirect mode)
$payBanner = '';
$pay = (string)($_GET['pay'] ?? '');
if ($pay === 'success') {
    // Analytics: purchase event for payments that returned from Razorpay's payment page (the browser skips duplicates)
    if ($me && !empty($_GET['order'])) {
        $to = q("SELECT order_no, product, amount_paise FROM orders WHERE order_no = ? AND owner_id = ? AND payment_status = 'paid'", [(string)$_GET['order'], $me['id']])->fetch();
        if ($to) {
            $pr = (string)$to['product']; $val = (int)$to['amount_paise'] / 100;
            [$iid, $inm, $cat] = $pr === PLAN_PRODUCT ? ['plan_12m', '12-month plan', 'Plan'] : (strpos($pr, INS_PRODUCT_PREFIX) === 0 ? ['insurance', 'Insurance', 'Insurance'] : [(kit_info($pr)['key'] ?? 'kit'), (kit_info($pr)['name'] ?? 'Safety kit'), 'Safety kit']);
            $trk = '<div hidden data-trk-event="purchase" data-trk-params="' . e(json_encode(['transaction_id' => $to['order_no'], 'value' => $val, 'currency' => 'INR', 'payment_type' => 'online', 'items' => [['item_id' => $iid, 'item_name' => $inm, 'item_category' => $cat, 'price' => $val, 'quantity' => 1]]])) . '"></div>';
        if (($to['product'] ?? '') === PLAN_PRODUCT) $trk .= '<div hidden data-trk-event="membership_renewed" data-trk-params="' . e(json_encode(['value' => $val, 'currency' => 'INR', 'once' => $to['order_no']])) . '"></div>';
        }
    }
    $isRen = strpos((string)($_GET['order'] ?? ''), 'REN-') === 0; $isIns = strpos((string)($_GET['order'] ?? ''), 'INS-') === 0;
    $payBanner = ($trk ?? '') . '<div class="done-msg" role="status" style="margin-bottom:16px">✓ Payment received' . (!empty($_GET['order']) ? ' for ' . e($_GET['order']) : '') . '. ' . (!empty($_GET['pid']) ? 'Payment ID ' . e(mb_substr((string)$_GET['pid'], 0, 40)) . '. ' : '') . ($isRen ? 'Your ID is renewed for 12 months.' : ($isIns ? 'Next, fill in the short insurance questionnaire under Insurance below. We\'ve also emailed you the link.' : 'We\'ll confirm dispatch on WhatsApp.')) . '</div>';
} elseif ($pay === 'failed') {
    $payBanner = '<div class="note err-note" role="alert" style="margin-bottom:16px">Payment not completed' . (!empty($_GET['order']) ? ' for ' . e(mb_substr((string)$_GET['order'], 0, 20)) : '') . ': ' . e(mb_substr((string)($_GET['msg'] ?? ''), 0, 160)) . ' Nothing extra was charged. You can try again below.</div>';
}
if (!$me):
  $resetTok = (string)($_GET['reset'] ?? ''); $resetUser = $resetTok !== '' ? user_by_reset_token($resetTok) : null;
  $view = $resetTok !== '' ? 'reset' : (isset($_GET['forgot']) ? 'forgot' : 'login');
?>
<body style="padding-bottom:0" data-page="login">
<a class="skip" href="#main">Skip to content</a>
<nav class="top" aria-label="Main"><div class="wrap"><a class="logo" href="/"><span class="mk"><?= $paw ?></span><span>IndiaPetInsurance<small>.com</small></span></a>
  <div class="navlinks"><a href="/">Home</a><a href="/insurance/">Insurance</a><a href="/#kit">Safety kit</a><a href="/#faq">Help</a></div>
  <div class="navright"><a class="btn btn-blue btn-sm" href="/?start=dog">Make an ID</a></div></div></nav>
<main class="wrap acct-login" id="main">
  <div class="acct-card">
    <?= $payBanner ?>
    <?php if ($msg): ?><div class="done-msg" role="status"><?= e($msg) ?></div><?php endif; ?>
    <?php if ($err): ?><div class="note err-note" role="alert"><?= e($err) ?></div><?php endif; ?>
  <?php if ($view === 'reset'): ?>
    <span class="eyebrow">Owner account</span><h1>Set a new password</h1>
    <?php if (!$resetUser): ?><p class="lede" style="font-size:1rem">This link has expired or was already used.</p><a class="btn btn-blue" href="/account/?forgot">Send a new link</a>
    <?php else: ?>
    <form method="post" class="acct-form" novalidate><?= csrf_field() ?><input type="hidden" name="a" value="reset"><input type="hidden" name="token" value="<?= e($resetTok) ?>">
      <div class="fld"><label for="rp1">New password</label><div class="pwbox"><input class="inp" id="rp1" type="password" name="new" required minlength="<?= MIN_PASSWORD ?>" autocomplete="new-password" aria-describedby="rp1h"><button class="pwshow" type="button" aria-label="Show password" aria-controls="rp1">Show</button></div><span class="hint" id="rp1h">At least <?= MIN_PASSWORD ?> characters.</span></div>
      <div class="fld"><label for="rp2">Type it again</label><input class="inp" id="rp2" type="password" name="new2" required minlength="<?= MIN_PASSWORD ?>" autocomplete="new-password"></div>
      <button class="btn btn-blue">Save new password</button>
    </form>
    <?php endif; ?>
  <?php elseif ($view === 'forgot'): ?>
    <span class="eyebrow">Owner account</span><h1>Forgot your password?</h1>
    <p class="lede" style="font-size:1rem">Enter your mobile number or email. If your account has an email address, we'll send it a link to set a new password.</p>
    <form method="post" class="acct-form"><?= csrf_field() ?><input type="hidden" name="a" value="forgot">
      <div class="fld"><label for="fg1">Mobile number or email</label><input class="inp" id="fg1" name="login" required autocomplete="username" inputmode="email"></div>
      <button class="btn btn-blue">Send reset link</button>
    </form>
    <p class="hint">No email on your account? Write to <a href="mailto:support@indiapetinsurance.com?subject=Reset%20my%20password">support@indiapetinsurance.com</a> from your registered mobile's WhatsApp or email and we'll reset it.</p>
    <p style="font-size:.92rem"><a href="/account/">← Back to log in</a></p>
  <?php else: ?>
    <span class="eyebrow">Owner account</span>
    <h1>Log in</h1>
    <p class="lede" style="font-size:1rem">See your dog or cat's ID card, records and reminders anytime, order the safety kit, and manage insurance.</p>
    <form method="post" class="acct-form"><?= csrf_field() ?>
      <div class="fld"><label for="lg1">Mobile number or email</label><input class="inp" id="lg1" name="login" required autocomplete="username" placeholder="98xxxxxxxx" value="<?= e((string)($_POST['login'] ?? '')) ?>"></div>
      <div class="fld"><div class="lbrow"><label for="lg2">Password</label><a href="/account/?forgot">Forgot password?</a></div><div class="pwbox"><input class="inp" id="lg2" type="password" name="password" required autocomplete="current-password"><button class="pwshow" type="button" aria-label="Show password" aria-controls="lg2">Show</button></div></div>
      <button class="btn btn-blue">Log in</button>
    </form>
    <div class="claim" id="claim" hidden>
      <h2>Made an ID on this phone before?</h2>
      <p class="hint">Set a password to turn it into an account. You'll log in with your mobile number.</p>
      <form id="claimForm" class="acct-form" novalidate>
        <div class="fld"><label for="cl1">Mobile number used for the ID</label><div class="pfx"><span>+91</span><input class="inp" id="cl1" inputmode="numeric" maxlength="10" autocomplete="tel-national" required></div></div>
        <div class="fld"><label for="cl2">Create a password</label><div class="pwbox"><input class="inp" id="cl2" type="password" minlength="<?= MIN_PASSWORD ?>" autocomplete="new-password" required><button class="pwshow" type="button" aria-label="Show password" aria-controls="cl2">Show</button></div><span class="hint">At least <?= MIN_PASSWORD ?> characters.</span></div>
        <span class="errm" id="clErr" role="alert"></span>
        <button class="btn btn-dark">Set password and log in</button>
      </form>
    </div>
    <p class="acct-new">New here? <a href="/?start=dog">Make an ID for your dog or cat</a>. Your account is created in the same step, free for <?= FREE_MONTHS ?> months, then ₹<?= PLAN_PRICE ?> for 12 months.</p>
  <?php endif; ?>
  </div>
</main>
<?= $legal ?>
<script src="/assets/track.js?v=3" defer></script><script src="/assets/nav.js?v=6" defer></script>
<script src="/assets/account.js?v=3" defer></script>
</body>
<?php else:
  $pets = q('SELECT * FROM pets WHERE owner_id = ? ORDER BY id DESC', [$me['id']])->fetchAll();
  $orders = q("SELECT o.*, p.name AS pet FROM orders o JOIN pets p ON p.id = o.pet_id WHERE o.owner_id = ? AND NOT ((o.product = ? OR o.product LIKE 'ins:%') AND o.payment_status <> 'paid') ORDER BY o.id DESC", [$me['id'], PLAN_PRODUCT])->fetchAll();
  $quotes = q("SELECT x.*, p.name AS pet FROM quotes x JOIN pets p ON p.id = x.pet_id WHERE x.owner_id = ? AND x.status <> 'pending_payment' ORDER BY x.id DESC", [$me['id']])->fetchAll();
  $docsFor = function (int $pid): array { return q('SELECT id, kind, label, original_name, mime FROM documents WHERE pet_id = ? ORDER BY id', [$pid])->fetchAll(); };
  $prodLabel = function (string $p): string { if (strpos($p, INS_PRODUCT_PREFIX) === 0) return 'Insurance ' . substr($p, strlen(INS_PRODUCT_PREFIX)); return $p === PLAN_PRODUCT ? '12-month renewal' : (kit_info($p) ? kit_label($p) : (['card' => 'PVC card', 'tag' => 'Steel tag', 'combo' => 'Card + tag'][$p] ?? $p)); };
  $statusText = ['pending_payment' => 'Awaiting payment', 'new' => 'Order received', 'confirmed' => 'Confirmed · sent for printing', 'printed' => 'Printed', 'shipped' => 'Shipped', 'delivered' => 'Delivered', 'cancelled' => 'Cancelled', 'contacted' => 'Advisor in touch', 'quoted' => 'Quote sent', 'converted' => 'Policy issued', 'closed' => 'Closed', 'paid' => 'Paid · questionnaire needed', 'details_received' => 'Details received · applying'];
  $kindText = ['photo' => 'Photo', 'record' => 'Health record', 'kyc' => 'ID proof', 'angle' => 'Insurance photo'];
  $first = explode(' ', $me['name'])[0];
?>
<body data-page="account" data-auth="1" style="padding-bottom:0">
<a class="skip" href="#main">Skip to content</a>
<nav class="top" aria-label="Main"><div class="wrap">
  <a class="logo" href="/"><span class="mk"><?= $paw ?></span><span>IndiaPetInsurance<small>.com</small></span></a>
  <div class="navlinks"><a href="/">Home</a><a href="/insurance/">Insurance</a><a href="/#kit">Safety kit</a><a href="/#faq">Help</a><?php if (in_array($me['role'], STAFF_ROLES, true)): ?><a href="/admin/">Admin panel</a><?php endif; ?></div>
  <div class="navright"><a class="navlogin" href="/account/?logout=1" style="display:inline">Log out</a></div>
</div></nav>
<main class="wrap acct" id="main">
  <?php if ($msg): ?><div class="done-msg" style="margin-bottom:16px">✓ <?= e($msg) ?></div><?php endif; ?>
  <?= $payBanner ?>
  <?php if ($err): ?><div class="note" style="background:var(--red-soft);color:#8F1D23;margin-bottom:16px"><?= e($err) ?></div><?php endif; ?>
  <div class="acct-head">
    <div><span class="eyebrow">My account</span><h1>Hi <?= e($first) ?></h1><p class="lede">Your family's IDs, records, orders and insurance quotes, all in one place.</p></div>
    <div class="acct-actions"><button class="btn btn-blue" type="button" data-start="dog" data-new="1">+ Add a dog or cat</button><a class="btn btn-ghost" href="/account/download.php">⬇ Download all my data</a></div>
  </div>

  <div class="acct-pets">
  <?php foreach ($pets as $p): $docs = $docsFor((int)$p['id']); $photo = null; foreach ($docs as $dd) { if ($dd['kind'] === 'photo') $photo = $dd['id']; }
    $until = pet_until($p); $act = pet_active($p); $left = (int)floor((strtotime($until) - time()) / 86400); $held = $p['status'] !== 'active'; ?>
    <article class="acct-pet">
      <div class="ap-top">
        <div class="ap-ph"><?php if ($photo): ?><img src="/account/file.php?id=<?= (int)$photo ?>" alt="Photo of <?= e($p['name']) ?>"><?php else: ?><?= ['cat' => '🐱', 'dog' => '🐶'][$p['species']] ?? '🐾' ?><?php endif; ?></div>
        <div style="min-width:0"><h2><?= e($p['name']) ?></h2><div class="ap-sub"><?= e($p['breed']) ?></div><div class="ap-id"><?= e($p['id_no']) ?></div></div>
      </div>
      <?php $dogCat = in_array($p['species'], ['dog', 'cat'], true); ?>
      <div class="ap-plan <?= $held ? 'exp' : ($act ? ($left <= 30 ? 'warn' : 'ok') : 'exp') ?>">
        <div><?php if ($held): ?><b>On hold</b><span>Our team paused this ID. Write to support@indiapetinsurance.com.</span>
          <?php elseif ($act): ?><b>Active until <?= date('j M Y', strtotime($until)) ?></b><span><?= $left <= 30 ? $left . ' day' . ($left === 1 ? '' : 's') . ' left. Renew so the QR tag keeps working.' : 'QR profile, records and reminders are on.' ?></span>
          <?php else: ?><b>Expired on <?= date('j M Y', strtotime($until)) ?></b><span>Finders still see the photo, name and your call button. Records and reminders are off until you renew.</span><?php endif; ?></div>
        <?php if (!$held && (!$act || $left <= 30)): ?><button class="btn btn-saffron btn-sm" type="button" data-renew="<?= e($p['id_no']) ?>">Renew 12 months · ₹<?= PLAN_PRICE ?></button><?php elseif (!$held): ?><button class="linkbtn" type="button" data-renew="<?= e($p['id_no']) ?>">Add 12 months · ₹<?= PLAN_PRICE ?></button><?php endif; ?>
        <span class="rn-msg" id="rn-<?= e($p['id_no']) ?>" role="status"></span>
      </div>
      <?php if ($act): ?>
      <div class="ap-acts">
        <button class="btn btn-blue btn-sm" type="button" data-pet="<?= e($p['id_no']) ?>" data-act="card">View &amp; download ID card</button>
        <?php if ($dogCat): ?><button class="btn btn-saffron btn-sm" type="button" data-pet="<?= e($p['id_no']) ?>" data-act="kit">Order <?= e($p['name']) ?>'s safety kit · from ₹1,000</button>
        <button class="btn btn-ghost btn-sm" type="button" data-pet="<?= e($p['id_no']) ?>" data-act="quote">Protect <?= e($p['name']) ?> now</button><?php endif; ?>
        <a class="btn btn-ghost btn-sm" href="/p/<?= e($p['id_no']) ?>" target="_blank" rel="noopener">QR profile ↗</a>
      </div>
      <?php elseif ($dogCat): ?>
      <div class="ap-acts"><button class="btn btn-ghost btn-sm" type="button" data-pet="<?= e($p['id_no']) ?>" data-act="kit">Or order a safety kit · from ₹1,000 (includes 12 months)</button></div>
      <?php endif; ?>
      <p class="hint" style="margin:0"><?= (int)$p['scan_count'] ?> QR scans<?= $p['last_scan_at'] ? ' · last on ' . date('j M Y', strtotime($p['last_scan_at'])) : '' ?> · made on <?= date('j M Y', strtotime($p['created_at'])) ?></p>
      <?php if ($act && $docs): ?><details class="ap-more"><summary>Files (<?= count($docs) ?>)</summary><ul class="ap-files"><?php foreach ($docs as $dd): ?><li><span><?= e($kindText[$dd['kind']] ?? $dd['kind']) ?> · <?= e($dd['original_name']) ?></span><span><a href="/account/file.php?id=<?= (int)$dd['id'] ?>" target="_blank" rel="noopener">Open</a> · <a href="/account/file.php?id=<?= (int)$dd['id'] ?>&amp;dl=1">Download</a></span></li><?php endforeach; ?></ul></details><?php endif; ?>
      <?php if ($act): ?><details class="ap-more"><summary>What strangers see when they scan the tag</summary>
        <form method="post"><?= csrf_field() ?><input type="hidden" name="a" value="privacy"><input type="hidden" name="pet" value="<?= (int)$p['id'] ?>">
          <label class="sw"><span><b>My phone number</b></span><input type="checkbox" name="pub_phone" <?= $p['pub_phone'] ? 'checked' : '' ?>></label>
          <label class="sw"><span><b>My address</b></span><select class="inp" name="pub_addr" style="width:auto"><option value="locality" <?= $p['pub_addr'] === 'locality' ? 'selected' : '' ?>>Locality only</option><option value="exact" <?= $p['pub_addr'] === 'exact' ? 'selected' : '' ?>>Exact address</option><option value="hidden" <?= $p['pub_addr'] === 'hidden' ? 'selected' : '' ?>>Hidden</option></select></label>
          <label class="sw"><span><b>Vet and clinic</b></span><input type="checkbox" name="pub_vet" <?= $p['pub_vet'] ? 'checked' : '' ?>></label>
          <label class="sw"><span><b>Allergies and notes</b></span><input type="checkbox" name="pub_allergy" <?= $p['pub_allergy'] ? 'checked' : '' ?>></label>
          <button class="btn btn-dark btn-sm" style="margin-top:12px">Save</button>
        </form>
      </details><?php endif; ?>
    </article>
  <?php endforeach; ?>
  <?php if (!$pets): ?><div class="blk"><h3>No IDs yet</h3><p class="lede">Make your first one in 3 minutes. Free for <?= FREE_MONTHS ?> months.</p><button class="btn btn-blue" type="button" data-start="dog" data-new="1" style="justify-self:start">Make my dog's ID</button></div><?php endif; ?>
  </div>

  <div class="acct-two">
    <section class="blk"><h3>Orders and payments</h3>
      <?php if (!$orders): ?><p class="hint">No orders yet. Order a safety kit from any ID above.</p><?php endif; ?>
      <?php foreach ($orders as $o): ?><div class="acct-row"><div><b class="mono"><?= e($o['order_no']) ?></b><span><?= e($prodLabel($o['product'])) ?> for <?= e($o['pet']) ?> · <?= date('j M Y', strtotime($o['created_at'])) ?></span></div><span style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end"><?php if (($o['payment_status'] ?? '') === 'paid'): ?><span class="chip" style="background:var(--green-soft);color:var(--green)">Paid online</span><?php elseif (($o['payment_status'] ?? '') === 'cod'): ?><span class="chip">Cash on delivery</span><?php endif; ?><span class="chip"><?= e($statusText[$o['status']] ?? $o['status']) ?></span></span></div><?php endforeach; ?>
    </section>
    <section class="blk"><h3>Insurance</h3>
      <?php if (!$quotes): ?><p class="hint">No insurance yet. <a href="/insurance/">See plans from ₹1,999 a year</a>.</p><?php endif; ?>
      <?php foreach ($quotes as $x): $qs = (string)$x['status']; ?><div class="acct-row"><div><b class="mono"><?= e($x['quote_no']) ?></b><span><?= e(ucfirst($x['plan'])) ?> plan for <?= e($x['pet']) ?><?= !empty($x['price']) ? ' · ₹' . number_format((int)$x['price']) . '/year' : '' ?> · <?= date('j M Y', strtotime($x['created_at'])) ?></span>
        <?php if ($qs === 'paid'): ?><a class="btn btn-saffron btn-sm" href="/account/insurance.php?q=<?= e(rawurlencode($x['quote_no'])) ?>">Fill in the questionnaire</a><?php elseif ($qs === 'details_received'): ?><a class="linkbtn" href="/account/insurance.php?q=<?= e(rawurlencode($x['quote_no'])) ?>">View or change my answers</a><?php endif; ?></div>
        <span class="chip"><?= e($statusText[$qs] ?? $qs) ?></span></div><?php endforeach; ?>
    </section>
  </div>

  <div class="acct-two">
    <section class="blk"><h3>Messages from us</h3>
      <form method="post" style="display:grid;gap:12px"><?= csrf_field() ?><input type="hidden" name="a" value="prefs">
        <label class="check"><input type="checkbox" checked disabled><span>Reminders and order updates on WhatsApp <span class="hint">(needed for the service)</span></span></label>
        <label class="check"><input type="checkbox" name="marketing" <?= !empty($me['marketing']) ? 'checked' : '' ?>><span>Offers, care tips and news by WhatsApp, SMS or email</span></label>
        <button class="btn btn-dark btn-sm" style="justify-self:start">Save preferences</button>
      </form>
    </section>
    <section class="blk"><h3>Password</h3>
      <form method="post" style="display:grid;gap:12px"><?= csrf_field() ?><input type="hidden" name="a" value="password">
        <div class="fld"><label for="pw1">Current password</label><input class="inp" id="pw1" type="password" name="current" required autocomplete="current-password"></div>
        <div class="fld"><label for="pw2">New password (<?= MIN_PASSWORD ?>+ characters)</label><div class="pwbox"><input class="inp" id="pw2" type="password" name="new" required minlength="<?= MIN_PASSWORD ?>" autocomplete="new-password"><button class="pwshow" type="button" aria-label="Show password" aria-controls="pw2">Show</button></div></div>
        <button class="btn btn-dark btn-sm" style="justify-self:start">Change password</button>
      </form>
      <p class="hint" style="margin-top:14px">Want your account and data deleted? Email <a href="mailto:support@indiapetinsurance.com?subject=Delete%20my%20account">support@indiapetinsurance.com</a> from your registered details.</p>
    </section>
  </div>
</main>
<?= $legal ?>
<?php
  // Same ID builder as the home page, used here to add another dog or cat and to open existing IDs
  $home = (string)@file_get_contents(dirname(__DIR__) . '/index.html');
  $a = strpos($home, '<!-- WIZARD -->'); $b = strpos($home, '<script src="https://cdnjs');
  if ($a !== false && $b !== false) echo substr($home, $a, $b - $a);
?>
<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js" defer></script>
<script src="/assets/track.js?v=3" defer></script><script src="/assets/app.js?v=29" defer></script><script src="/assets/ins.js?v=6" defer></script><script src="/assets/nav.js?v=6" defer></script><script src="/assets/account.js?v=3" defer></script>
</body>
<?php endif; ?>
</html>
