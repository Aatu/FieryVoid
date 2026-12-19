<?php
/* Shows that re-recorded snapshots differ from the committed ones only by removed keys (Dead code deletion 1).
   Usage (container, repo root; the container has no git):
       git diff --name-only HEAD -- tests/server/snapshot > /tmp/x/files; mkdir -p <old>
       for f in $(cat /tmp/x/files); do mkdir -p <old>/$(dirname $f); git show HEAD:$f > <old>/$f; done   (host)
       php tools/dead-code/snapdiff.php <old> key1,key2,... files...
   For each file, loads the copy under <old> and the working copy (classes/ and gamedata/ unpacked with pack.php), drops the named keys from both at any
   depth, and prints every remaining difference. Prints per file what was dropped. Exit 1 when anything else differs. */
require __DIR__ . '/../../tests/server/snapshot/pack.php';

$rev = $argv[1] ?? exit("usage: snapdiff.php <old dir> key1,key2 files...\n");
$drop = array_flip(explode(',', $argv[2] ?? ''));
$files = array_slice($argv, 3);
$bad = 0; $dropped = [];
function load(string $raw, string $f) {
    $j = json_decode(str_ends_with($f, '.gz') ? gzdecode($raw) : $raw, true);
    if (preg_match('~snapshot/(classes|gamedata)/~', $f)) $j = classSnapshotUnpack($j);
    return $j;
}
function strip($v, array $drop, array &$count) {
    if (!is_array($v)) return $v;
    $o = [];
    foreach ($v as $k => $x) {
        if (is_string($k) && isset($drop[$k])) { $count[$k] = ($count[$k] ?? 0) + 1; continue; }
        $o[$k] = strip($x, $drop, $count);
    }
    return $o;
}
function diff($a, $b, string $p, array &$out) {
    if (is_array($a) && is_array($b)) {
        foreach ($a + $b as $k => $_) {
            if (!array_key_exists($k, $b)) { $out[] = "$p/$k only in old"; continue; }
            if (!array_key_exists($k, $a)) { $out[] = "$p/$k only in new"; continue; }
            diff($a[$k], $b[$k], "$p/$k", $out);
        }
    } elseif ($a !== $b) $out[] = "$p: " . substr(json_encode($a), 0, 120) . ' -> ' . substr(json_encode($b), 0, 120);
}
foreach ($files as $f) {
    $old = @file_get_contents("$rev/$f");
    if ($old === false) { echo "NEW $f\n"; continue; }
    if (!is_file($f)) { echo "DELETED $f\n"; continue; }
    $co = []; $cn = [];
    $a = strip(load($old, $f), $drop, $co); $b = strip(load(file_get_contents($f), $f), $drop, $cn);
    $out = []; diff($a, $b, '', $out);
    $d = []; foreach ($co as $k => $n) $d[] = "$k " . ($n - ($cn[$k] ?? 0));
    echo ($out ? 'DIFF ' : 'ok   ') . "$f  dropped: " . (implode(', ', $d) ?: '-') . "\n";
    foreach (array_slice($out, 0, (int)(getenv("SNAPDIFF_N") ?: 8)) as $l) echo "    $l\n";
    if (count($out) > 8) echo '    ... ' . count($out) . " differences\n";
    if ($out) $bad++;
    foreach ($co as $k => $n) $dropped[$k] = ($dropped[$k] ?? 0) + $n - ($cn[$k] ?? 0);
}
arsort($dropped);
echo "\nremoved keys over all files: " . json_encode($dropped) . "\nfiles with other differences: $bad\n";
exit($bad ? 1 : 0);
