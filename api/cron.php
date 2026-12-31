<?php
/**
 * Daily jobs. Run once a day, e.g. Hostinger hPanel → Advanced → Cron Jobs:
 *   PHP command: /usr/bin/php /home/<user>/domains/indiapetinsurance.com/public_html/api/cron.php
 * or over the web (for cron services): https://indiapetinsurance.com/api/cron.php?key=<cron_key in config.php>
 */
declare(strict_types=1);
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/reminders.php';

$cli = PHP_SAPI === 'cli';
if (!$cli) {
    $key = (string)cfg('cron_key', '');
    if ($key === '' || !hash_equals($key, (string)($_GET['key'] ?? ''))) { http_response_code(403); exit('Forbidden'); }
    header('Content-Type: text/plain; charset=utf-8');
}
if (!installed()) { echo "Not installed\n"; exit; }
$r = run_reminders();
if ($r['made']) notify('reminders', 'Reminders: ' . $r['made'] . ' due today', $r['emailed'] . ' emailed. Open Admin → Reminders to send the WhatsApp ones.');
echo 'Reminders made: ' . $r['made'] . ', emailed: ' . $r['emailed'] . "\n";
