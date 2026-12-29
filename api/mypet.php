<?php
/** Full details of an ID the visitor holds (logged-in owner, or X-Pet-Key). GET ?id=IPI-.. */
declare(strict_types=1);
require __DIR__ . '/lib/bootstrap.php';
require_installed_api();
$p = pet_for_request(str_field($_GET, 'id', 32));
if (!$p) fail('ID not found.', 404);
if (!pet_active($p)) fail('This ID has expired. Renew it for ₹' . PLAN_PRICE . ' to open it again.', 402, ['code' => 'expired', 'id_no' => $p['id_no'], 'name' => $p['name'], 'until' => substr(pet_until($p), 0, 10)]);
$d = json_decode($p['data'], true) ?: [];
$d['pubPhone'] = (bool)$p['pub_phone']; $d['pubAddr'] = $p['pub_addr']; $d['pubVet'] = (bool)$p['pub_vet']; $d['pubAllergy'] = (bool)$p['pub_allergy'];
unset($d['kycNo']);
$ph = db()->prepare("SELECT id FROM documents WHERE pet_id = ? AND kind = 'photo' ORDER BY id DESC LIMIT 1");
$ph->execute([$p['id']]);
$photoId = $ph->fetchColumn();
json_out(['ok' => true, 'id_no' => $p['id_no'], 'created_at' => $p['created_at'], 'until' => substr(pet_until($p), 0, 10), 'data' => $d, 'photo' => $photoId ? '/account/file.php?id=' . (int)$photoId : '']);
