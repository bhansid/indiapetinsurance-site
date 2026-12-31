<?php
/**
 * POST /api/renew.php  {id_no}
 * Starts a 12-month renewal (₹PLAN_PRICE) for an ID the visitor holds (logged in, or X-Pet-Key).
 * Returns an order number; the browser then pays it through /api/create-order like any online order.
 * The ID is extended only when Razorpay confirms the payment (lib/razorpay.php mark_order_paid).
 */
declare(strict_types=1);
require __DIR__ . '/lib/bootstrap.php';
require_installed_api();
require_ajax_post();
if (rate_limited('renew', 20, 3600)) fail('Too many attempts. Please try again later.', 429);

$d = body_json();
$pet = pet_for_request(str_field($d, 'id_no', 32));
if (!$pet) fail('ID not found. Please log in to your account.', 404, ['code' => 'pet_access']);
if ($pet['status'] !== 'active') fail('This ID is on hold. Please contact support.', 403);
$owner = db()->prepare('SELECT name, mobile FROM users WHERE id = ?'); $owner->execute([$pet['owner_id']]); $owner = $owner->fetch() ?: ['name' => '', 'mobile' => ''];

// Reuse an unpaid renewal for this ID (a retry after closing the payment window)
$st = db()->prepare("SELECT order_no FROM orders WHERE pet_id = ? AND product = ? AND payment_status <> 'paid' AND status = 'pending_payment' ORDER BY id DESC LIMIT 1");
$st->execute([$pet['id'], PLAN_PRODUCT]);
$no = $st->fetchColumn();
if (!$no) {
    $no = unique_code('orders', 'order_no', fn() => 'REN-' . date('ymd') . '-' . random_int(1000, 9999));
    db()->prepare('INSERT INTO orders (order_no, pet_id, owner_id, product, ship_name, ship_mobile, ship_address, ship_city, ship_state, ship_pin, status, payment_method, payment_status, amount_paise, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        ->execute([$no, $pet['id'], $pet['owner_id'], PLAN_PRODUCT, (string)$owner['name'], (string)$owner['mobile'], '-', '-', '-', '000000', 'pending_payment', 'online', 'pending', PLAN_PRICE * 100, now(), now()]);
    save_order_attribution($no);
    log_activity((int)$pet['owner_id'], 'renewal_started', $no . ' ' . $pet['id_no']);
}
json_out(['ok' => true, 'order_no' => $no, 'amount' => PLAN_PRICE, 'until' => substr(pet_until($pet), 0, 10), 'active' => pet_active($pet)]);
