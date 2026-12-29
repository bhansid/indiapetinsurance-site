<?php
/** Owner portal: open or download one of your own uploaded files. */
declare(strict_types=1);
require dirname(__DIR__) . '/api/lib/bootstrap.php';
header('X-Robots-Tag: noindex');
if (!installed()) { http_response_code(404); exit; }
$u = current_user();
if (!$u) { header('Location: /account/'); exit; }
$st = db()->prepare('SELECT d.*, p.created_at, p.active_until, p.status FROM documents d JOIN pets p ON p.id = d.pet_id WHERE d.id = ? AND p.owner_id = ?');
$st->execute([(int)($_GET['id'] ?? 0), $u['id']]);
$doc = $st->fetch();
if (!$doc) { http_response_code(404); exit('Not found'); }
// Records open only while the ID is active (photo stays visible so owners recognise their pet on the account page)
if ($doc['kind'] !== 'photo' && !pet_active($doc)) { http_response_code(402); exit('This ID has expired. Renew it on your account page to open its records.'); }
send_file($doc['path'], $doc['mime'], $doc['original_name'] ?: 'file', !isset($_GET['dl']));
