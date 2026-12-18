<?php
/* Sums the recorder's per-process dumps into one types database:  php merge.php <dump dir> <types.json>
 * {"functions": {"Class::method": {"calls": n, "params": [{"int": n, "numstr": n, ...}, ...], "return": {...}}},
 *  "properties": {"Class::$prop": {"int": n, ...}}}
 * Type names: int, float, string (not numeric), numstr (numeric string), bool, null, array, other, or a class name. */
[$self, $dir, $outFile] = $argv + [null, null, null];
$f = []; $p = [];
foreach (glob("$dir/*.json") as $file) {
    $d = json_decode(file_get_contents($file), true);
    foreach ($d['f'] as $k => $e) {
        $t = &$f[$k];
        $t ??= ['calls' => 0, 'params' => [], 'return' => []];
        $t['calls'] += $e['c'];
        foreach ($e['p'] as $i => $types) foreach ($types as $ty => $n) $t['params'][$i][$ty] = ($t['params'][$i][$ty] ?? 0) + $n;
        foreach ($e['r'] as $ty => $n) $t['return'][$ty] = ($t['return'][$ty] ?? 0) + $n;
        unset($t);
    }
    foreach ($d['p'] as $k => $types) foreach ($types as $ty => $n) $p[$k][$ty] = ($p[$k][$ty] ?? 0) + $n;
}
ksort($f); ksort($p);
file_put_contents($outFile, json_encode(['functions' => $f, 'properties' => $p], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
echo count($f) . " functions and " . count($p) . " properties observed\n";
