<?php
/** Insurance request. multipart: data (JSON {id_no, pick:{A..H}, ill, pre}) + angle_Front/Back/Left/Right/Top photos.
 *  The price is worked out again here from assets/ins-rates.json; the browser's price is never trusted. */
declare(strict_types=1);
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/insurance.php';
require_installed_api();
require_ajax_post();
if (rate_limited('quote', 20, 3600)) fail('Too many requests. Please try again later.', 429);

$d = json_decode((string)($_POST['data'] ?? ''), true);
if (!is_array($d)) fail('Missing form data.');
$pet = pet_for_request(str_field($d, 'id_no', 32));
if (!$pet) fail('We could not find this ID on this device. Please create it again.', 404, ['code' => 'pet_access']);
$u = ['id' => (int)$pet['owner_id']];

$ill = yn($d, 'ill', ['No', 'Yes']);
$pre = yn($d, 'pre', ['No', 'Yes']);
if (!$ill || !$pre) fail('Please answer both health questions.', 422);
$pick = is_array($d['pick'] ?? null) ? array_slice($d['pick'], 0, 8, true) : [];
$pd = json_decode((string)$pet['data'], true) ?: [];
$age = ins_age($pd);
$qt = ins_quote((string)$pet['species'], (string)$pet['breed'], $age, $pick);
if (!$qt) fail('Please choose at least one cover that is available for your pet\'s age.', 422);
$plan = ins_plan_id($qt['covers']);
$si = (int)($qt['covers']['A'] ?? 0);
$coversJson = json_encode($qt['covers']);

$pdo = db();
$photos = 0;
try {
    $pdo->beginTransaction();
    $no = unique_code('quotes', 'quote_no', fn() => 'Q-' . date('ymd') . '-' . random_int(1000, 9999));
    $pdo->prepare('INSERT INTO quotes (quote_no, pet_id, owner_id, plan, sum_insured, ill_12m, ongoing, status, covers, price, premium, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
        ->execute([$no, $pet['id'], $u['id'], $plan, $si, $ill, $pre, 'new', $coversJson, $qt['price'], $qt['premium'], now(), now()]);
    $qid = (int)$pdo->lastInsertId();
    foreach (['Front', 'Back', 'Left', 'Right', 'Top'] as $a) { foreach (files_list('angle_' . $a) as $f) { if (save_upload($f, (int)$pet['id'], 'angle', $a . ' (quote ' . $no . ')')) $photos++; } }
    $pdo->commit();
} catch (Throwable $ex) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    error_log('quote: ' . $ex->getMessage());
    fail($ex instanceof RuntimeException ? $ex->getMessage() : 'Something went wrong. Please try again.', 500);
}
notify('quote_new', 'Insurance request ' . $no . ': ' . ucfirst($plan) . ' for ' . $pet['name'] . ' · ₹' . number_format($qt['price']) . '/yr', $pet['breed'] . ' · ' . ($age < 1 ? 'under 1' : (int)$age) . ' yrs · ' . ins_covers_text($qt['covers']) . ' · Bajaj premium about ₹' . number_format($qt['premium']) . ($qt['est'] ? ' (ESTIMATE: confirm the price on the portal before sending the link)' : '') . ' · ill 12m: ' . $ill . ' · ongoing: ' . $pre . " · $photos photo(s)", 'quotes', $qid);
log_activity((int)$u['id'], 'quote_new', $no);
json_out(['ok' => true, 'quote_no' => $no, 'photos' => $photos, 'price' => $qt['price'], 'plan' => $plan]);
