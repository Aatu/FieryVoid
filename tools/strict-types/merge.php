<?php
/* Sums the recorder's per-process dumps into one types database:  php merge.php <dump dir> <types.json>
 * {"functions": {"Class::method": {"calls": n, "params": [{"int": n, "numstr": n, ...}, ...], "return": {...}}},
 *  "properties": {"Class::$prop": {"int": n, ...}},
 *  "propElems": {"Class::$prop": {"int": 1, "ShipSystem": 1, ...}} (element kinds of array values, sampled: the first 16
 *  elements, objects lifted to their root class; likewise "paramElems" [i => kinds] and "returnElems" per function),
 *  "writes": {"source/server/<file>:<line>": {"DeclaringClass::$prop": {"int": n, ...}}}}  (write-site evidence; its
 *  kinds also join "properties"),
 *  "callerArgs": {"Class::method": {"<caller file>": [i => {"int": 1, ...}]}}  (scalar argument kinds by the file the
 *  call was made from, '-' for a call from a built-in; for the strict_types decision, strict.php)
 * Type names: int, float, string (not numeric), numstr (numeric string), bool, null, array, other, or a class name. */
[$self, $dir, $outFile] = $argv + [null, null, null];
$f = []; $p = []; $w = []; $pe = []; $ca = [];
foreach (glob("$dir/*.json") as $file) {
    $d = json_decode(file_get_contents($file), true);
    foreach ($d['f'] as $k => $e) {
        $t = &$f[$k];
        $t ??= ['calls' => 0, 'params' => [], 'return' => []];
        $t['calls'] += $e['c'];
        foreach ($e['p'] as $i => $types) foreach ($types as $ty => $n) $t['params'][$i][$ty] = ($t['params'][$i][$ty] ?? 0) + $n;
        foreach ($e['r'] as $ty => $n) $t['return'][$ty] = ($t['return'][$ty] ?? 0) + $n;
        foreach ($e['pe'] ?? [] as $i => $types) foreach ($types as $ty => $_) $t['paramElems'][$i][$ty] = 1;
        foreach ($e['re'] ?? [] as $ty => $_) $t['returnElems'][$ty] = 1;
        foreach ($e['cf'] ?? [] as $cf => $ps) foreach ($ps as $i => $types) foreach ($types as $ty => $_) $ca[$k][$cf][$i][$ty] = 1;
        unset($t);
    }
    foreach ($d['p'] as $k => $types) foreach ($types as $ty => $n) $p[$k][$ty] = ($p[$k][$ty] ?? 0) + $n;
    foreach ($d['pe'] ?? [] as $k => $types) foreach ($types as $ty => $_) $pe[$k][$ty] = 1;
    foreach ($d['w'] ?? [] as $site => $props) {
        $w[$site] ??= [];
        foreach ($props as $k => $types) foreach ($types as $ty => $n) {
            $w[$site][$k][$ty] = ($w[$site][$k][$ty] ?? 0) + $n;
            $p[$k][$ty] = ($p[$k][$ty] ?? 0) + $n; // a value written is a value the property held
        }
    }
}
ksort($f); ksort($p); ksort($w); ksort($pe); ksort($ca);
file_put_contents($outFile, json_encode(['functions' => $f, 'properties' => $p, 'writes' => $w, 'propElems' => $pe, 'callerArgs' => $ca], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
echo count($f) . " functions and " . count($p) . " properties observed, " . count($w) . " property write sites ran\n";
