<?php
/**
 * Insurance price, worked out the same way as assets/ins.js from the same file (assets/ins-rates.json):
 * each cover's Bajaj General premium for the pet's type, size and age, scaled to the chosen cover amount,
 * plus 18% GST and our 35% service fee, rounded up to the next ₹x99.
 */
declare(strict_types=1);

const INS_PLANS = [
    'essential' => ['name' => 'Essential', 'pick' => ['A' => 50000, 'B' => '10000/500']],
    'popular'   => ['name' => 'Popular', 'pick' => ['A' => 100000, 'B' => '20000/1000', 'G' => 100000, 'H' => 10000]],
    'complete'  => ['name' => 'Complete', 'pick' => ['A' => 100000, 'B' => '20000/1000', 'F' => 'cp0', 'G' => 100000, 'H' => 10000]],
];
const INS_COVER_NAMES = ['A' => 'Surgery', 'B' => 'Hospital stay', 'C' => 'Death cover', 'D' => 'Serious illness', 'E' => 'Long-term care', 'F' => 'Vet visits (OPD)', 'G' => 'Third-party liability', 'H' => 'Lost or stolen'];

/** Indian digit grouping: 100000 -> 1,00,000 */
function ins_inr(int $n): string { $s = (string)abs($n); if (strlen($s) > 3) { $h = substr($s, 0, -3); $s = preg_replace('/\B(?=(\d{2})+$)/', ',', $h) . ',' . substr($s, -3); } return ($n < 0 ? '-' : '') . $s; }
function ins_rates(): array {
    static $r = null;
    if ($r === null) $r = json_decode((string)@file_get_contents(IPI_PUBLIC . '/assets/ins-rates.json'), true) ?: [];
    return $r;
}
function ins_size(string $species, string $breed): string {
    $r = ins_rates();
    if ($species === 'cat') return preg_match('/' . $r['sizes']['indianCat'] . '/i', $breed) ? 'i' : 'e';
    if (preg_match('/' . $r['sizes']['giant'] . '/i', $breed)) return 'g';
    if (preg_match('/^(' . $r['sizes']['small'] . ')/i', $breed)) return 's';
    if (preg_match('/^(' . $r['sizes']['medium'] . ')/i', $breed)) return 'm';
    return 'l';
}
/** Age in whole years (0.5 for under 1) from the ID's saved fields. */
function ins_age(array $d): float {
    $age = 2.0;
    if (($d['dobMode'] ?? '') === 'dob' && !empty($d['dob']) && strtotime((string)$d['dob'])) $age = (time() - strtotime((string)$d['dob'])) / 31557600;
    elseif (isset($d['ageY']) && $d['ageY'] !== '') $age = (float)$d['ageY'] + (float)($d['ageM'] ?? 0) / 12;
    return $age < 1 ? 0.5 : min(15.0, floor($age));
}
function ins_row(string $species, string $breed, float $age): ?array {
    $g = ins_rates()['groups'][($species === 'cat' ? 'cat-' : 'dog-') . ins_size($species, $breed)] ?? null;
    if (!$g) return null;
    $row = null;
    foreach ($g as [$a, $r]) { if ($a <= max(0.5, $age) + 1e-9) $row = $r; }
    return $row;
}
/** @return array{price:int, premium:int, covers:array, missing:array, est:bool}|null  est: price for this pet type/age is still an estimate */
function ins_quote(string $species, string $breed, float $age, array $pick): ?array {
    $R = ins_rates();
    if (!$R || $age > (float)$R['maxAge']) return null;
    $row = ins_row($species, $breed, $age);
    if (!$row) return null;
    $net = 0.0; $covers = []; $missing = [];
    foreach ($pick as $k => $v) {
        if (!$v || !isset(INS_COVER_NAMES[$k])) continue;
        $cur = $R['curves'][$k] ?? []; $mid = $cur[(string)$R['mid'][$k]] ?? null; $c = $cur[(string)$v] ?? null;
        if ($row[$k] === null || !$mid || !$c) { $missing[] = $k; continue; }
        $net += $row[$k] * $c / $mid;
        $covers[$k] = (string)$v;
    }
    if (!$covers) return null;
    $g = ($species === 'cat' ? 'cat-' : 'dog-') . ins_size($species, $breed);
    $est = !empty($row['_e']) || max(0.5, $age) >= (float)($R['measuredTo'][$g] ?? 99) + 1;
    $raw = $net * (1 + $R['gst']) * (1 + $R['markup']);
    return ['price' => max(99, (int)(ceil($raw / 100) * 100 - 1)), 'premium' => (int)round($net * (1 + $R['gst'])), 'covers' => $covers, 'missing' => $missing, 'est' => $est];
}
function ins_plan_id(array $covers): string {
    foreach (INS_PLANS as $id => $p) {
        $a = array_map('strval', $p['pick']);
        if ($a == $covers) return $id;
    }
    return 'custom';
}
function ins_covers_text(array $covers): string {
    $out = [];
    foreach ($covers as $k => $v) {
        $v = (string)$v;
        if ($k === 'B') { [$a, $d] = explode('/', $v . '/'); $t = '₹' . ins_inr((int)$a) . ' (₹' . ins_inr((int)$d) . '/day)'; }
        elseif ($k === 'F') $t = $v === 'cp0' ? '₹30,000, no co-pay' : '₹30,000, 20% co-pay';
        else $t = '₹' . ins_inr((int)$v);
        $out[] = INS_COVER_NAMES[$k] . ' ' . $t;
    }
    return implode(' · ', $out);
}
