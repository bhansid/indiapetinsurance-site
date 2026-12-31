<?php
/**
 * Reminders: plan ending, anti-rabies, core vaccine and deworming.
 * run_reminders() is called once a day by api/cron.php (Hostinger: hPanel → Advanced → Cron Jobs).
 * Owners with an email get an email. Owners who said yes to WhatsApp updates appear in
 * Admin → Reminders with a one-tap WhatsApp message, until a WhatsApp API is connected.
 */
declare(strict_types=1);

const REMIND_DAYS_BEFORE = 7;
const REMINDER_KINDS = [
    'plan7'  => 'Plan ends in 7 days',
    'plan0'  => 'Plan ended',
    'rabies' => 'Anti-rabies booster due',
    'core'   => 'Core vaccine booster due',
    'deworm' => 'Deworming due',
];

/** Due dates for one pet: [kind => 'Y-m-d']. */
function reminder_dates(array $p): array {
    $d = json_decode((string)($p['data'] ?? ''), true) ?: [];
    $out = [];
    $until = date('Y-m-d', strtotime(pet_until($p)));
    $out['plan7'] = $until;   // sent 7 days before this date
    $out['plan0'] = $until;   // sent on this date
    $add = function (string $k, int $months) use ($d): ?string {
        $v = (string)($d[$k] ?? '');
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $v)) return null;
        $t = strtotime($v . " +$months months");
        return $t ? date('Y-m-d', $t) : null;
    };
    if ($x = $add('rabies', 12)) $out['rabies'] = $x;
    if (in_array($p['species'] ?? '', ['dog', 'cat'], true) && ($x = $add('core', 12))) $out['core'] = $x;
    if ($x = $add('deworm', 3)) $out['deworm'] = $x;
    return $out;
}

/** The text an owner receives (email or WhatsApp). */
function reminder_text(string $kind, array $p, string $due, string $first): string {
    $name = (string)$p['name'];
    $when = date('j M Y', strtotime($due));
    $acc = site_url('account/');
    switch ($kind) {
        case 'plan7': return "Hi $first, $name's IndiaPetInsurance.com plan ends on $when. Renew for ₹" . PLAN_PRICE . " for 12 months to keep $name's QR profile, records and reminders working: $acc";
        case 'plan0': return "Hi $first, $name's plan ended on $when. A finder who scans the tag still sees $name's photo and your call button, but records and reminders are paused. Renew for ₹" . PLAN_PRICE . ": $acc";
        case 'rabies': return "Hi $first, $name's anti-rabies booster is due around $when, a year after the last one. Please book it with your vet, then add the new date to $name's ID: $acc";
        case 'core': return "Hi $first, $name's yearly core vaccine is due around $when. Please book it with your vet, then add the new date to $name's ID: $acc";
        case 'deworm': return "Hi $first, $name is due for deworming around $when, 3 months after the last dose. Please check the dose with your vet, then update $name's ID: $acc";
    }
    return '';
}

/**
 * Creates today's reminders and emails owners. Safe to run several times a day:
 * each (pet, kind, due date) is stored once. Returns counts for the log.
 */
function run_reminders(?string $today = null): array {
    $today = $today ?: date('Y-m-d');
    $horizon = date('Y-m-d', strtotime($today . ' +' . REMIND_DAYS_BEFORE . ' days'));
    $made = 0; $emailed = 0;
    $rows = db()->query("SELECT p.*, u.name AS owner_name, u.email AS owner_email FROM pets p JOIN users u ON u.id = p.owner_id WHERE p.status = 'active'")->fetchAll();
    $ins = db()->prepare('INSERT INTO reminders (pet_id, kind, due_date, status, created_at) VALUES (?,?,?,?,?)');
    $mark = db()->prepare("UPDATE reminders SET emailed_at = ? WHERE id = ?");
    foreach ($rows as $p) {
        $active = pet_active($p);
        foreach (reminder_dates($p) as $kind => $due) {
            if ($kind === 'plan7') { if (date('Y-m-d', strtotime($due . ' -7 days')) !== $today) continue; }
            elseif ($kind === 'plan0') { if ($due !== $today) continue; }  // on the day it ends
            else {
                if (!$active) continue;                                     // health reminders are part of the plan
                if ($due < $today || $due > $horizon) continue;
            }
            try { $ins->execute([$p['id'], $kind, $due, 'due', now()]); } catch (PDOException $e) { continue; } // already made
            $rid = (int)db()->lastInsertId();
            $made++;
            $d = json_decode((string)$p['data'], true) ?: [];
            $email = (string)($p['owner_email'] ?: ($d['oEmail'] ?? ''));
            $first = explode(' ', trim((string)$p['owner_name']))[0] ?: 'there';
            if ($email && send_mail($email, REMINDER_KINDS[$kind] . ': ' . $p['name'], reminder_text($kind, $p, $due, $first) . "\n\nIndiaPetInsurance.com · Scram Technologies Pvt. Ltd., Jammu\nReplies go to support@indiapetinsurance.com")) {
                $mark->execute([now(), $rid]); $emailed++;
            }
        }
    }
    return ['made' => $made, 'emailed' => $emailed];
}
