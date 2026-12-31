<?php
/**
 * POST /api/quote.php  JSON {id_no, pick:{A..H}, pet_name, pet_dob, vacc, vacc_date, ill, pre, full_name, email, agree, price}
 * Applications the insurer would refuse are stopped here, before payment, so nobody pays and needs a refund:
 * pets ill or on treatment now, and pets whose vaccinations aren't up to date (last vaccination within 13 months).
 * Starts a paid insurance application: the short form at checkout. Creates the request (status pending_payment)
 * and an online order for its price; the browser then pays it through /api/create-order.
 * The price is worked out again here from assets/ins-rates.json; the browser's price is never trusted.
 * After payment (lib/razorpay.php → ins_mark_paid) the owner gets a questionnaire link by email and in the account.
 */
declare(strict_types=1);
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/insurance.php';
require_installed_api();
require_ajax_post();
if (rate_limited('quote', 20, 3600)) fail('Too many requests. Please try again later.', 429);

$d = isset($_POST['data']) ? json_decode((string)$_POST['data'], true) : body_json();
if (!is_array($d)) fail('Missing form data.');
$pet = pet_for_request(str_field($d, 'id_no', 32));
if (!$pet) fail('We could not find this ID on this device. Please log in to your account.', 404, ['code' => 'pet_access']);
if (!pet_active($pet)) fail('This ID has expired. Renew it in your account first.', 402, ['code' => 'expired']);
$ownerId = (int)$pet['owner_id'];

$errors = [];
$isDate = fn(string $d) => (bool)preg_match('/^\d{4}-\d{2}-\d{2}$/', $d) && strtotime($d) !== false && strtotime($d) <= time();
$petName = str_field($d, 'pet_name', 60);
if (mb_strlen($petName) < 2) $errors['pet_name'] = 'Enter your pet\'s name.';
$petDob = str_field($d, 'pet_dob', 10);
if (!$isDate($petDob) || strtotime($petDob) < strtotime('-20 years')) $errors['pet_dob'] = 'Enter the date of birth (an estimate is fine).';
$vacc = yn($d, 'vacc', ['Yes', 'No']); if (!$vacc) $errors['vacc'] = 'Please answer this question.';
$vaccDate = str_field($d, 'vacc_date', 10);
if ($vacc === 'Yes' && !$isDate($vaccDate)) $errors['vacc_date'] = 'Enter the date of the last vaccination.';
$ill = yn($d, 'ill', ['No', 'Yes']);   if (!$ill) $errors['ill'] = 'Please answer this question.';
$pre = yn($d, 'pre', ['No', 'Yes']);   if (!$pre) $errors['pre'] = 'Please answer this question.';
$fullName = str_field($d, 'full_name', 120);
if (mb_strlen($fullName) < 3) $errors['full_name'] = 'Enter your full name as on your PAN or Aadhaar.';
$email = strtolower(str_field($d, 'email', 190));
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Enter a valid email. We send the policy here.';
if (empty($d['agree'])) $errors['agree'] = 'Please confirm the declaration.';
if ($errors) fail('Please check the highlighted answers.', 422, ['fields' => $errors]);
// Stop applications the insurer won't accept, before any money is taken
if ($ill === 'Yes') fail('The insurer can\'t cover a pet who is ill or on treatment right now. Please apply once the treatment is over and your vet says ' . $petName . ' is well.', 422, ['code' => 'not_eligible', 'fields' => ['ill' => 'Apply once the treatment is over.']]);
if ($vacc === 'No' || strtotime($vaccDate) < strtotime('-13 months')) fail('The insurer needs ' . $petName . '\'s vaccinations to be up to date (within the last 12 months). Please vaccinate first, then apply.', 422, ['code' => 'not_eligible', 'fields' => ['vacc' => 'Vaccinate first, then apply.']]);

if (!in_array((string)$pet['species'], ['dog', 'cat'], true)) fail('Insurance is for dogs and cats for now.', 422, ['code' => 'not_for_species']);
$pick = is_array($d['pick'] ?? null) ? array_slice($d['pick'], 0, 8, true) : [];
$pd = json_decode((string)$pet['data'], true) ?: [];
$age = ins_age(['dobMode' => 'dob', 'dob' => $petDob]);   // price by the date of birth given here
$qt = ins_quote((string)$pet['species'], (string)$pet['breed'], $age, $pick);
if (!$qt) fail('Please choose at least one cover that is available for your pet\'s age.', 422);
// The price shown came from the age on the ID; if the date of birth puts the pet in another age band, show the new price first
if (isset($d['price']) && (int)$d['price'] !== (int)$qt['price']) fail('The price for ' . $petName . '\'s exact age is ₹' . number_format($qt['price']) . ' a year. Check it and tap Pay again.', 409, ['code' => 'price_changed', 'price' => $qt['price'], 'missing' => $qt['missing']]);
$plan = ins_plan_id($qt['covers']);
$si = (int)($qt['covers']['A'] ?? 0);

$owner = db()->prepare('SELECT name, mobile, email FROM users WHERE id = ?'); $owner->execute([$ownerId]); $owner = $owner->fetch() ?: [];
$pdo = db();
try {
    $pdo->beginTransaction();
    // A retry with the same covers reuses the unpaid request instead of making a new one
    $st = $pdo->prepare("SELECT quote_no, order_no FROM quotes WHERE pet_id = ? AND status = 'pending_payment' AND covers = ? AND price = ? ORDER BY id DESC LIMIT 1");
    $st->execute([$pet['id'], json_encode($qt['covers']), $qt['price']]);
    $old = $st->fetch();
    if ($old) {
        $no = $old['quote_no']; $orderNo = $old['order_no'];
        $pdo->prepare('UPDATE quotes SET ill_12m = ?, ongoing = ?, vacc = ?, vacc_date = ?, pet_name = ?, pet_dob = ?, full_name = ?, email = ?, updated_at = ? WHERE quote_no = ?')->execute([$pre, $ill, $vacc, $vaccDate ?: null, $petName, $petDob, $fullName, $email, now(), $no]);
    } else {
        $no = unique_code('quotes', 'quote_no', fn() => 'Q-' . date('ymd') . '-' . random_int(1000, 9999));
        $orderNo = unique_code('orders', 'order_no', fn() => 'INS-' . date('ymd') . '-' . random_int(1000, 9999));
        $pdo->prepare('INSERT INTO quotes (quote_no, pet_id, owner_id, plan, sum_insured, ill_12m, ongoing, vacc, vacc_date, pet_name, pet_dob, full_name, email, status, covers, price, premium, order_no, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
            ->execute([$no, $pet['id'], $ownerId, $plan, $si, $pre, $ill, $vacc, $vaccDate ?: null, $petName, $petDob, $fullName, $email, 'pending_payment', json_encode($qt['covers']), $qt['price'], $qt['premium'], $orderNo, now(), now()]);
        $pdo->prepare('INSERT INTO orders (order_no, pet_id, owner_id, product, ship_name, ship_mobile, ship_address, ship_city, ship_state, ship_pin, status, payment_method, payment_status, amount_paise, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
            ->execute([$orderNo, $pet['id'], $ownerId, INS_PRODUCT_PREFIX . $no, $fullName, (string)($owner['mobile'] ?? ''), '-', '-', '-', '000000', 'pending_payment', 'online', 'pending', $qt['price'] * 100, now(), now()]);
    }
    if (!empty($orderNo)) save_order_attribution($orderNo);
    if ($email && empty($owner['email']) && !find_user_by_login($email)) $pdo->prepare('UPDATE users SET email = ? WHERE id = ?')->execute([$email, $ownerId]);
    $pdo->commit();
} catch (Throwable $ex) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    error_log('quote: ' . $ex->getMessage());
    fail('Something went wrong. Please try again.', 500);
}
notify('quote_new', 'Insurance checkout started ' . $no . ': ' . ucfirst($plan) . ' for ' . $pet['name'] . ' · ₹' . number_format($qt['price']) . '/yr',
    $pet['breed'] . ' · ' . ($age < 1 ? 'under 1' : (int)$age) . ' yrs · ' . ins_covers_text($qt['covers']) . ' · Bajaj premium about ₹' . number_format($qt['premium']) . ($qt['est'] ? ' (ESTIMATE: confirm the price on the portal)' : '') . ' · Name on policy: ' . $petName . ' · Born ' . $petDob . ' · Last vaccination ' . $vaccDate . ' · Ill now: ' . $ill . ' · Ill/surgery in 12 months: ' . $pre, 'quotes', 0);
log_activity($ownerId, 'quote_new', $no);
json_out(['ok' => true, 'quote_no' => $no, 'order_no' => $orderNo, 'price' => $qt['price'], 'plan' => $plan, 'est' => $qt['est']]);
