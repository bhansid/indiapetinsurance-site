<?php
/**
 * Safety kit order for an ID the visitor holds (logged in, or the ID's private key in X-Pet-Key). JSON body.
 *   New order:      {id_no, product:'kit'|'gps', size, name, mobile, address, city, state, pin, payment:'online'}
 *   Cash on delivery is switched off (KITS[..]['cod'] = false), so a COD request is refused.
 * Online orders start as 'pending_payment' and become 'new' when Razorpay confirms payment.
 */
declare(strict_types=1);
require __DIR__ . '/lib/bootstrap.php';
require_installed_api();
require_ajax_post();
if (rate_limited('order', 20, 3600)) fail('Too many orders. Please try again later.', 429);

// Products (see KITS in bootstrap): 'kit' = 2 QR tags, reflective collar, PVC card, water bottle (₹1,000 incl. delivery);
// 'gps' = everything in the kit + a 4G GPS tracker (₹4,500, online payment only)
$d = body_json();
$payment = ($d['payment'] ?? 'cod') === 'online' ? 'online' : 'cod';

/* ---- Switch an unpaid online order to cash on delivery ---- */
if (!empty($d['order_no'])) {
    $st = db()->prepare("SELECT o.*, p.name AS pet, p.id_no FROM orders o JOIN pets p ON p.id = o.pet_id WHERE o.order_no = ?");
    $st->execute([str_field($d, 'order_no', 20)]);
    $o = $st->fetch();
    if (!$o || !pet_for_request((string)$o['id_no'])) fail('Order not found.', 404);
    if ($o['payment_status'] === 'paid') json_out(['ok' => true, 'order_no' => $o['order_no'], 'payment' => 'paid']);
    if ($payment !== 'cod') fail('Unsupported change.', 400);
    $k = kit_info((string)$o['product']);
    if (!$k) fail('Unsupported change.', 400);
    if (!$k['cod']) fail('All orders are paid online. We do not offer cash on delivery.', 400, ['code' => 'online_only']);
    db()->prepare("UPDATE orders SET payment_method = 'cod', payment_status = 'cod', status = CASE WHEN status = 'pending_payment' THEN 'new' ELSE status END, updated_at = ? WHERE id = ?")->execute([now(), $o['id']]);
    notify('order_new', 'New order ' . $o['order_no'] . ' for ' . $o['pet'] . ' · ' . $k['name'] . ' · ₹' . number_format($k['price']) . ' COD', 'Switched from online payment · Collar ' . $k['size'] . ' · ' . $o['ship_name'] . ' · +91 ' . $o['ship_mobile'] . ' · ' . $o['ship_address'] . ', ' . $o['ship_city'] . ' ' . $o['ship_pin'], 'orders', (int)$o['id']);
    log_activity((int)$o['owner_id'], 'order_cod', $o['order_no']);
    json_out(['ok' => true, 'order_no' => $o['order_no'], 'payment' => 'cod', 'amount' => $k['price']]);
}

$pet = pet_for_request(str_field($d, 'id_no', 32));
if (!$pet) fail('We could not find this ID on this device. Please create it again.', 404, ['code' => 'pet_access']);
$u = ['id' => (int)$pet['owner_id']];

$size = in_array($d['size'] ?? '', ['S', 'M', 'L', 'XL'], true) ? $d['size'] : '';
$key = in_array($d['product'] ?? '', array_keys(KITS), true) ? $d['product'] : '';
$product = $key && $size ? $key . ':' . $size : '';
$kit = $product ? kit_info($product) : null;
if ($kit && $payment === 'cod' && !$kit['cod']) fail('All orders are paid online. We do not offer cash on delivery.', 422, ['code' => 'online_only']);
if (!in_array($pet['species'], ['dog', 'cat'], true)) fail('The kit is for dogs and cats for now.', 422, ['code' => 'not_for_species']);
$mobile = clean_mobile($d['mobile'] ?? '');
$pin = preg_replace('/\D/', '', (string)($d['pin'] ?? ''));
$fields = [];
if (!$product) $fields['size'] = 'Choose a collar size.';
if (str_field($d, 'name') === '') $fields['name'] = 'Add a name.';
if (!valid_mobile($mobile)) $fields['mobile'] = 'Enter a valid 10-digit mobile.';
if (str_field($d, 'address', 255) === '') $fields['address'] = 'Add a delivery address.';
if (!preg_match('/^\d{6}$/', $pin)) $fields['pin'] = 'PIN codes are 6 digits.';
if ($fields) fail('Please fix the highlighted fields.', 422, ['fields' => $fields]);

$no = unique_code('orders', 'order_no', fn() => 'ORD-' . date('ymd') . '-' . random_int(1000, 9999));
$status = $payment === 'online' ? 'pending_payment' : 'new';
$payStatus = $payment === 'online' ? 'pending' : 'cod';
db()->prepare('INSERT INTO orders (order_no, pet_id, owner_id, product, ship_name, ship_mobile, ship_address, ship_city, ship_state, ship_pin, status, payment_method, payment_status, amount_paise, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
  ->execute([$no, $pet['id'], $u['id'], $product, str_field($d, 'name'), $mobile, str_field($d, 'address', 255), str_field($d, 'city', 80), str_field($d, 'state', 80), $pin, $status, $payment, $payStatus, $kit['price'] * 100, now(), now()]);
$oid = (int)db()->lastInsertId();
save_order_attribution($no);
// Online orders are announced to the admin panel once they are paid (see lib/razorpay.php)
if ($payment === 'cod') {
    notify('order_new', 'New order ' . $no . ' for ' . $pet['name'] . ' · ' . $kit['name'] . ' · ₹' . number_format($kit['price']) . ' COD', 'Collar ' . $size . ' · ' . str_field($d, 'name') . ' · +91 ' . $mobile . ' · ' . str_field($d, 'address', 255) . ', ' . str_field($d, 'city', 80) . ' ' . $pin, 'orders', $oid);
}
log_activity((int)$u['id'], 'order_new', $no . ' ' . $payment);
json_out(['ok' => true, 'order_no' => $no, 'amount' => $kit['price'], 'product' => $key, 'payment' => $payment]);
