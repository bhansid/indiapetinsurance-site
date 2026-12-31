<?php
/**
 * IndiaPetInsurance.com backend bootstrap.
 * Loads config (kept OUTSIDE public_html), opens the database, starts the session
 * and provides small helpers used by the API, admin panel and owner portal.
 */
declare(strict_types=1);

define('IPI_PUBLIC', dirname(__DIR__, 2));          // .../public_html
define('IPI_HOME', dirname(IPI_PUBLIC));            // one level above public_html

date_default_timezone_set('Asia/Kolkata');
ini_set('display_errors', '0');
error_reporting(E_ALL);

function ipi_config_path(): ?string {
    $env = getenv('IPI_CONFIG');
    $paths = array_filter([$env ?: null, IPI_HOME . '/ipi-config.php', IPI_PUBLIC . '/api/config.php']);
    foreach ($paths as $p) { if (is_file($p)) return $p; }
    return null;
}

$GLOBALS['IPI_CFG'] = null;
$__cfgPath = ipi_config_path();
if ($__cfgPath) { $GLOBALS['IPI_CFG'] = require $__cfgPath; }

function cfg(string $k, $default = null) { return $GLOBALS['IPI_CFG'][$k] ?? $default; }

/**
 * Secrets (payment keys) come from environment variables or a .env file.
 * Looked up in order: real environment, ../.env (one folder above public_html, recommended), ./.env (blocked by .htaccess).
 */
function load_env(): void {
    foreach (array_unique([IPI_HOME . '/.env', IPI_PUBLIC . '/.env']) as $file) {
        if (!is_file($file) || !is_readable($file)) continue;
        foreach (file($file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [] as $line) {
            $line = trim($line);
            if ($line === '' || $line[0] === '#' || strpos($line, '=') === false) continue;
            [$k, $v] = array_map('trim', explode('=', $line, 2));
            $v = trim($v, "\"'");
            if ($k !== '' && getenv($k) === false) { putenv("$k=$v"); $_ENV[$k] = $v; }
        }
    }
}
load_env();
function env(string $k, ?string $default = null): ?string { $v = getenv($k); return ($v === false || $v === '') ? $default : $v; }
function installed(): bool { return is_array($GLOBALS['IPI_CFG']) && !empty($GLOBALS['IPI_CFG']['installed']); }

function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $opts = [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES => false];
    if (cfg('db_driver') === 'sqlite') {
        $pdo = new PDO('sqlite:' . cfg('db_path'), null, null, $opts);
        $pdo->exec('PRAGMA foreign_keys = ON');
    } else {
        $dsn = 'mysql:host=' . cfg('db_host', 'localhost') . ';dbname=' . cfg('db_name') . ';charset=utf8mb4';
        $pdo = new PDO($dsn, cfg('db_user'), cfg('db_pass'), $opts);
        $pdo->exec("SET time_zone = '+05:30'");
    }
    // One-time upgrades after a deploy (marker file lives next to the uploads, outside the web root)
    $marker = upload_dir() . '/.schema-v10';
    if (!is_file($marker)) {
        require_once __DIR__ . '/schema.php';
        run_migrations($pdo);
        if (!is_dir(upload_dir())) @mkdir(upload_dir(), 0750, true);
        @file_put_contents($marker, date('c'));
    }
    return $pdo;
}

/** Content-Security-Policy for public pages (same value as in .htaccess for the static .html pages). */
const IPI_CSP = "default-src 'self'; script-src 'self' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net https://checkout.razorpay.com https://*.razorpay.com https://www.googletagmanager.com https://*.googletagmanager.com https://*.google-analytics.com https://connect.facebook.net https://*.doubleclick.net https://www.googleadservices.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' https://*.razorpay.com https://cdn.jsdelivr.net https://storage.googleapis.com https://tfhub.dev https://www.kaggle.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://www.google.com https://*.doubleclick.net https://www.facebook.com https://connect.facebook.net; frame-src https://*.razorpay.com https://www.googletagmanager.com https://td.doubleclick.net https://www.facebook.com; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self' https://*.razorpay.com; frame-ancestors 'self'; upgrade-insecure-requests";
function send_csp(bool $inlineScripts = false): void {
    if (headers_sent()) return;
    header('Content-Security-Policy: ' . ($inlineScripts ? str_replace("script-src 'self'", "script-src 'self' 'unsafe-inline'", IPI_CSP) : IPI_CSP));
}
function now(): string { return date('Y-m-d H:i:s'); }
function is_https(): bool { return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'); }
function client_ip(): string { return substr((string)($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'), 0, 45); }
function e($s): string { return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }

function start_session(): void {
    if (session_status() === PHP_SESSION_ACTIVE) return;
    session_name('ipi_sess');
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => is_https(), 'httponly' => true, 'samesite' => 'Lax']);
    session_start();
}

/* ---------- JSON API helpers ---------- */
function json_out(array $data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function fail(string $msg, int $code = 400, array $extra = []): void { json_out(['ok' => false, 'error' => $msg] + $extra, $code); }
function require_installed_api(): void { if (!installed()) fail('The site backend is not set up yet.', 503, ['code' => 'not_installed']); }
/** Cross-site requests cannot set this header without a CORS preflight, so it blocks CSRF on the JSON API. */
function require_ajax_post(): void {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') fail('Method not allowed', 405);
    if (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'XMLHttpRequest') fail('Bad request', 400);
}
function body_json(): array { $d = json_decode((string)file_get_contents('php://input'), true); return is_array($d) ? $d : []; }

/* ---------- HTML form CSRF (admin + owner portal) ---------- */
function csrf_token(): string { start_session(); if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32)); return $_SESSION['csrf']; }
function csrf_field(): string { return '<input type="hidden" name="csrf" value="' . e(csrf_token()) . '">'; }
function check_csrf(): bool { start_session(); return isset($_POST['csrf'], $_SESSION['csrf']) && hash_equals($_SESSION['csrf'], (string)$_POST['csrf']); }

/* ---------- Users & roles ---------- */
const STAFF_ROLES = ['superadmin', 'admin', 'staff'];
function current_user(): ?array {
    static $u = false;
    if ($u !== false) return $u;
    start_session();
    $u = null;
    if (!empty($_SESSION['uid'])) {
        $st = db()->prepare('SELECT * FROM users WHERE id = ? AND status = ?');
        $st->execute([(int)$_SESSION['uid'], 'active']);
        $u = $st->fetch() ?: null;
        if (!$u) unset($_SESSION['uid']);
    }
    return $u;
}
function login_user(array $u): void {
    start_session();
    session_regenerate_id(true);
    $_SESSION['uid'] = (int)$u['id'];
    db()->prepare('UPDATE users SET last_login_at = ? WHERE id = ?')->execute([now(), $u['id']]);
}
function logout_user(): void {
    start_session();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) { $p = session_get_cookie_params(); setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'] ?? '', $p['secure'], $p['httponly']); }
    session_destroy();
}
function find_user_by_login(string $login): ?array {
    $login = trim($login);
    if (preg_match('/^\+?(91)?\s*([6-9]\d{9})$/', preg_replace('/[\s-]/', '', $login), $m)) {
        $st = db()->prepare('SELECT * FROM users WHERE mobile = ?'); $st->execute([$m[2]]);
    } else {
        $st = db()->prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)'); $st->execute([$login]);
    }
    return $st->fetch() ?: null;
}
/**
 * The ID (pet row) this request may act on: the logged-in owner's own ID, or any ID whose private
 * owner key is sent in the X-Pet-Key header (given to the browser when the ID was created; no password needed).
 */
function pet_for_request(string $idNo): ?array {
    if ($idNo === '') return null;
    $st = db()->prepare('SELECT * FROM pets WHERE id_no = ?');
    $st->execute([$idNo]);
    $p = $st->fetch();
    if (!$p) return null;
    $u = current_user();
    if ($u && (int)$p['owner_id'] === (int)$u['id']) return $p;
    $key = (string)($_SERVER['HTTP_X_PET_KEY'] ?? '');
    if ($key !== '' && !empty($p['owner_key_hash']) && hash_equals((string)$p['owner_key_hash'], hash('sha256', $key))) return $p;
    return null;
}
/* ---------- Membership: every ID is free for 3 months, then ₹299 for 12 months (the safety kit includes 12 months) ---------- */
const FREE_MONTHS = 3;
const PLAN_PRICE = 299;            // ₹ for 12 months
const PLAN_PRODUCT = 'plan:12m';   // orders.product for a renewal
/* Kits. orders.product = '<prefix>:<collar size>'. Both include 12 months of the account. */
const KITS = [
    // All orders are paid online; cash on delivery is switched off ('cod' => false). Old COD orders still show in admin.
    'kit' => ['name' => 'Safety kit',          'price' => 1000, 'cod' => false],
    'gps' => ['name' => 'Safety kit + 4G GPS', 'price' => 4500, 'cod' => false], // includes the 4G SIM for 1 year
];
/** ['key','name','price','cod','size'] for a kit product string, or null. */
function kit_info(string $product): ?array {
    $p = strpos($product, ':') === false ? [$product, ''] : explode(':', $product, 2);
    if (!isset(KITS[$p[0]]) || $p[1] === '') return null;
    return ['key' => $p[0], 'size' => $p[1]] + KITS[$p[0]];
}
function kit_label(string $product, bool $price = false): string {
    $k = kit_info($product);
    return $k ? $k['name'] . ' · collar ' . $k['size'] . ($price ? ' · ₹' . number_format($k['price']) : '') : $product;
}
const MIN_PASSWORD = 8;
/** Date (Y-m-d H:i:s) until which this ID's QR profile and records work. */
function pet_until(array $p): string {
    if (!empty($p['active_until'])) return (string)$p['active_until'];
    return date('Y-m-d H:i:s', strtotime((string)$p['created_at'] . ' +' . FREE_MONTHS . ' months'));
}
function pet_active(array $p): bool { return ($p['status'] ?? 'active') === 'active' && strtotime(pet_until($p)) >= time(); }
/** Adds months to an ID, counted from today or from its current end date, whichever is later. Returns the new end date. */
function extend_pet(int $petId, int $months, string $why): string {
    $st = db()->prepare('SELECT * FROM pets WHERE id = ?'); $st->execute([$petId]);
    $p = $st->fetch();
    if (!$p) throw new RuntimeException('ID not found');
    $from = max(time(), strtotime(pet_until($p)));
    $until = date('Y-m-d 23:59:59', strtotime('+' . $months . ' months', $from));
    db()->prepare('UPDATE pets SET active_until = ?, updated_at = ? WHERE id = ?')->execute([$until, now(), $petId]);
    log_activity((int)$p['owner_id'], 'plan_extended', $p['id_no'] . ' +' . $months . 'm → ' . $until . ' (' . $why . ')');
    return $until;
}
/** The safety kit includes 12 months. Given once per order (when paid online, or when a COD order is delivered). */
function grant_kit_plan(int $orderId): void {
    $st = db()->prepare("UPDATE orders SET plan_granted = 1 WHERE id = ? AND plan_granted = 0 AND (product LIKE 'kit:%' OR product LIKE 'gps:%')");
    $st->execute([$orderId]);
    if ($st->rowCount() !== 1) return;
    $o = db()->prepare('SELECT pet_id, order_no FROM orders WHERE id = ?'); $o->execute([$orderId]); $o = $o->fetch();
    if ($o) extend_pet((int)$o['pet_id'], 12, 'safety kit ' . $o['order_no']);
}
/** Plain-text email through the host's mail server (Hostinger). From: mail_from in config, else no-reply@<site>. */
/** Ad attribution saved by assets/track.js in the ipi_attr cookie (first and last UTM touch, click ids). Never personal data. */
function attribution(): ?string {
    $v = (string)($_COOKIE['ipi_attr'] ?? '');
    if ($v === '') return null;
    $v = preg_replace('/[^\x20-\x7E]/', '', rawurldecode($v));
    return $v === '' ? null : substr($v, 0, 500);
}
function save_order_attribution(string $orderNo): void {
    if ($a = attribution()) db()->prepare('UPDATE orders SET utm = ? WHERE order_no = ? AND utm IS NULL')->execute([$a, $orderNo]);
}
function send_mail(string $to, string $subject, string $text): bool {
    if (!filter_var($to, FILTER_VALIDATE_EMAIL)) return false;
    $host = parse_url(site_url(), PHP_URL_HOST) ?: 'indiapetinsurance.com';
    $from = (string)cfg('mail_from', 'no-reply@' . preg_replace('/^www\./', '', $host));
    $headers = "From: IndiaPetInsurance.com <$from>\r\nReply-To: support@indiapetinsurance.com\r\nContent-Type: text/plain; charset=UTF-8\r\nX-Mailer: IPI";
    $subject = '=?UTF-8?B?' . base64_encode(str_replace(["\r", "\n"], '', $subject)) . '?=';
    if (cfg('mail_log')) { @file_put_contents((string)cfg('mail_log'), date('c') . " To: $to\nSubject: $subject\n$text\n\n", FILE_APPEND); return true; }
    return @mail($to, $subject, $text, $headers, '-f' . $from);
}
/** Starts a password reset: emails a one-hour link. Returns false if the account has no email. */
function start_password_reset(array $u): bool {
    if (empty($u['email'])) return false;
    $token = bin2hex(random_bytes(32));
    db()->prepare('UPDATE users SET reset_hash = ?, reset_expires = ? WHERE id = ?')->execute([hash('sha256', $token), date('Y-m-d H:i:s', time() + 3600), $u['id']]);
    $link = site_url('account/?reset=' . $token);
    log_activity((int)$u['id'], 'password_reset_requested');
    return send_mail((string)$u['email'], 'Reset your IndiaPetInsurance.com password',
        "Hi " . explode(' ', (string)$u['name'])[0] . ",\n\nTap this link to set a new password. It works once and expires in 1 hour:\n$link\n\nIf you didn't ask for this, ignore this email. Your password stays the same.\n\nIndiaPetInsurance.com");
}
function user_by_reset_token(string $token): ?array {
    if (!preg_match('/^[a-f0-9]{64}$/', $token)) return null;
    $st = db()->prepare('SELECT * FROM users WHERE reset_hash = ? AND reset_expires >= ? AND status = ?');
    $st->execute([hash('sha256', $token), now(), 'active']);
    return $st->fetch() ?: null;
}
/* ---------- Paid insurance ---------- */
const INS_PRODUCT_PREFIX = 'ins:';   // orders.product = 'ins:' . quote_no
/** Questionnaire link for a paid insurance request. A new token replaces any earlier one. */
function ins_questionnaire_link(array $q): string {
    $t = bin2hex(random_bytes(24));
    db()->prepare('UPDATE quotes SET q_token_hash = ? WHERE id = ?')->execute([hash('sha256', $t), $q['id']]);
    return site_url('account/insurance.php?q=' . rawurlencode((string)$q['quote_no']) . '&t=' . $t);
}
/** After payment: mark the request paid, email the questionnaire link, tell the team. */
function ins_mark_paid(array $o, string $paymentId): void {
    $no = substr((string)$o['product'], strlen(INS_PRODUCT_PREFIX));
    $st = db()->prepare('SELECT q.*, p.name AS pet, u.name AS owner, u.email AS uemail FROM quotes q JOIN pets p ON p.id = q.pet_id JOIN users u ON u.id = q.owner_id WHERE q.quote_no = ?');
    $st->execute([$no]); $q = $st->fetch();
    if (!$q) return;
    db()->prepare("UPDATE quotes SET status = 'paid', paid_at = ?, updated_at = ? WHERE id = ? AND status = 'pending_payment'")->execute([now(), now(), $q['id']]);
    $link = ins_questionnaire_link($q);
    $to = (string)($q['email'] ?: $q['uemail']);
    if ($to !== '') send_mail($to, 'Next step for ' . $q['pet'] . "'s insurance: a few more details",
        "Hi " . explode(' ', (string)($q['full_name'] ?: $q['owner']))[0] . ",\n\nThank you. We've received ₹" . number_format((int)$q['price']) . " for " . $q['pet'] . "'s insurance (request " . $q['quote_no'] . ").\n\n" .
        "Next, please fill in a short questionnaire with " . $q['pet'] . "'s details and photos from 5 sides. The insurer needs these before issuing the policy:\n$link\n\n" .
        "You can also open it any time from your account: " . site_url('account/') . "\n\nPlease complete it within 7 days. If the insurer declines the application, we refund everything you paid.\n\nIndiaPetInsurance.com");
    notify('ins_paid', 'Insurance PAID ₹' . number_format((int)$q['price']) . ': ' . $q['pet'] . ' (' . $q['quote_no'] . ')', 'Payment ' . $paymentId . '. Waiting for the questionnaire.', 'quotes', (int)$q['id']);
}

function valid_password(string $pw): bool { return strlen($pw) >= MIN_PASSWORD && strlen($pw) <= 200; }

function clean_mobile($m): string { $m = preg_replace('/\D/', '', (string)$m); if (strlen($m) === 12 && substr($m, 0, 2) === '91') $m = substr($m, 2); return $m; }
function valid_mobile(string $m): bool { return (bool)preg_match('/^[6-9]\d{9}$/', $m); }

/* ---------- Rate limiting (per IP + key) ---------- */
function rate_limited(string $key, int $max, int $windowSec, bool $perIp = true): bool {
    $k = $perIp ? $key . ':' . client_ip() : substr($key, 0, 120);
    $since = date('Y-m-d H:i:s', time() - $windowSec);
    $pdo = db();
    $pdo->prepare('DELETE FROM rate_limits WHERE created_at < ?')->execute([date('Y-m-d H:i:s', time() - 86400)]);
    $st = $pdo->prepare('SELECT COUNT(*) FROM rate_limits WHERE k = ? AND created_at >= ?');
    $st->execute([$k, $since]);
    if ((int)$st->fetchColumn() >= $max) return true;
    $pdo->prepare('INSERT INTO rate_limits (k, created_at) VALUES (?, ?)')->execute([$k, now()]);
    return false;
}

/* ---------- Logging & notifications ---------- */
function log_activity(?int $uid, string $action, string $details = ''): void {
    db()->prepare('INSERT INTO activity_log (user_id, action, details, ip, created_at) VALUES (?,?,?,?,?)')
        ->execute([$uid, $action, mb_substr($details, 0, 1000), client_ip(), now()]);
}
/**
 * Every event lands in the admin panel now (channel "admin").
 * Later: add rows with channel email / whatsapp / sms and a worker that sends them.
 */
function notify(string $type, string $title, string $body = '', ?string $refTable = null, ?int $refId = null, string $channel = 'admin', ?string $recipient = null): void {
    db()->prepare('INSERT INTO notifications (type, channel, recipient, title, body, ref_table, ref_id, status, created_at) VALUES (?,?,?,?,?,?,?,?,?)')
        ->execute([$type, $channel, $recipient, mb_substr($title, 0, 190), $body, $refTable, $refId, 'unread', now()]);
}

/* ---------- Codes ---------- */
const STATE_CODES = ['Jammu and Kashmir'=>'JK','Delhi'=>'DL','Maharashtra'=>'MH','Karnataka'=>'KA','Tamil Nadu'=>'TN','Telangana'=>'TS','Punjab'=>'PB','Haryana'=>'HR','Uttar Pradesh'=>'UP','West Bengal'=>'WB','Gujarat'=>'GJ','Rajasthan'=>'RJ','Kerala'=>'KL','Himachal Pradesh'=>'HP','Ladakh'=>'LA','Chandigarh'=>'CH','Andhra Pradesh'=>'AP','Assam'=>'AS','Bihar'=>'BR','Goa'=>'GA','Madhya Pradesh'=>'MP','Odisha'=>'OD','Uttarakhand'=>'UK','Jharkhand'=>'JH','Chhattisgarh'=>'CG'];
function unique_code(string $table, string $col, callable $make): string {
    for ($i = 0; $i < 20; $i++) {
        $c = $make();
        $st = db()->prepare("SELECT 1 FROM $table WHERE $col = ?"); $st->execute([$c]);
        if (!$st->fetchColumn()) return $c;
    }
    throw new RuntimeException('Could not generate a unique code');
}
function new_pet_id(string $state): string {
    $sc = STATE_CODES[$state] ?? 'IN';
    return unique_code('pets', 'id_no', function () use ($sc) { return 'IPI-' . $sc . '-' . date('y') . '-' . random_int(100000, 999999); });
}

/* ---------- Uploads (stored outside the web root) ---------- */
const UPLOAD_TYPES = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/heic' => 'heic', 'application/pdf' => 'pdf'];
const UPLOAD_MAX = 8 * 1024 * 1024;
function upload_dir(): string { $d = (string)cfg('upload_dir', IPI_HOME . '/ipi-uploads'); return rtrim($d, '/'); }
/** @return array|null saved document row, null when the slot was empty */
function save_upload(array $f, int $petId, string $kind, string $label = ''): ?array {
    if (($f['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) return null;
    if ($f['error'] !== UPLOAD_ERR_OK) throw new RuntimeException('Upload failed for ' . ($f['name'] ?? 'file'));
    if ($f['size'] > UPLOAD_MAX) throw new RuntimeException(($f['name'] ?? 'File') . ' is larger than 8 MB.');
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']) ?: '';
    if (!isset(UPLOAD_TYPES[$mime])) throw new RuntimeException(($f['name'] ?? 'File') . ' must be a JPG, PNG, WEBP, HEIC or PDF.');
    $sub = date('Y/m');
    $dir = upload_dir() . '/' . $sub;
    if (!is_dir($dir) && !mkdir($dir, 0750, true)) throw new RuntimeException('Upload folder is not writable.');
    $name = bin2hex(random_bytes(16)) . '.' . UPLOAD_TYPES[$mime];
    $dest = $dir . '/' . $name;
    $ok = is_uploaded_file($f['tmp_name']) ? move_uploaded_file($f['tmp_name'], $dest) : rename($f['tmp_name'], $dest);
    if (!$ok) throw new RuntimeException('Could not store ' . ($f['name'] ?? 'file'));
    $orig = mb_substr(preg_replace('/[^\w.\- ()]+/u', '_', (string)($f['name'] ?? 'file')), 0, 150);
    db()->prepare('INSERT INTO documents (pet_id, kind, label, original_name, path, mime, size, created_at) VALUES (?,?,?,?,?,?,?,?)')
        ->execute([$petId, $kind, mb_substr($label, 0, 60), $orig, $sub . '/' . $name, $mime, (int)$f['size'], now()]);
    return ['id' => (int)db()->lastInsertId(), 'name' => $orig];
}
/** Normalise $_FILES['x'] (single or multiple) into a list. */
function files_list(string $field): array {
    if (empty($_FILES[$field])) return [];
    $f = $_FILES[$field];
    if (!is_array($f['name'])) return [$f];
    $out = [];
    foreach ($f['name'] as $i => $n) $out[] = ['name' => $n, 'type' => $f['type'][$i], 'tmp_name' => $f['tmp_name'][$i], 'error' => $f['error'][$i], 'size' => $f['size'][$i]];
    return $out;
}
function send_file(string $relPath, string $mime, string $downloadName, bool $inline = true): void {
    $full = realpath(upload_dir() . '/' . $relPath);
    $base = realpath(upload_dir());
    if (!$full || !$base || strpos($full, $base) !== 0 || !is_file($full)) { http_response_code(404); exit('Not found'); }
    header('Content-Type: ' . $mime);
    header('Content-Length: ' . filesize($full));
    header('X-Content-Type-Options: nosniff');
    header("Content-Security-Policy: sandbox; default-src 'none'; img-src 'self'; style-src 'unsafe-inline'");   // uploaded files never run scripts
    header('Cache-Control: private, max-age=3600');
    header('Content-Disposition: ' . ($inline ? 'inline' : 'attachment') . '; filename="' . str_replace('"', '', $downloadName) . '"');
    readfile($full);
    exit;
}

/* ---------- Small utils ---------- */
function str_field(array $d, string $k, int $max = 120): string { return mb_substr(trim((string)($d[$k] ?? '')), 0, $max); }
function date_field(array $d, string $k): ?string { $v = (string)($d[$k] ?? ''); return preg_match('/^\d{4}-\d{2}-\d{2}$/', $v) ? $v : null; }
function yn(array $d, string $k, array $allowed): string { $v = (string)($d[$k] ?? ''); return in_array($v, $allowed, true) ? $v : ''; }
function site_url(string $path = ''): string {
    $base = rtrim((string)cfg('app_url', ''), '/');
    if (!$base) $base = (is_https() ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'localhost');
    return $base . '/' . ltrim($path, '/');
}
