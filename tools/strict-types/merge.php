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
[$self, $dir, $outFile, $baseFile] = $argv + [null, null, null, null];
// Optional 4th argument (batch 37): an earlier types.json folded in (e.g. the evidence of smoke games not replayed this
// time). Its "properties" already hold its writes' kinds, so its writes join "writes" only. The source lines must not
// have moved since it was collected (write sites are keyed by file:line).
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
if ($baseFile !== null) {
    $b = json_decode(file_get_contents($baseFile), true);
    foreach ($b['functions'] as $k => $e) {
        $t = &$f[$k];
        $t ??= ['calls' => 0, 'params' => [], 'return' => []];
        $t['calls'] += $e['calls'];
        foreach ($e['params'] as $i => $types) foreach ($types as $ty => $n) $t['params'][$i][$ty] = ($t['params'][$i][$ty] ?? 0) + $n;
        foreach ($e['return'] as $ty => $n) $t['return'][$ty] = ($t['return'][$ty] ?? 0) + $n;
        foreach ($e['paramElems'] ?? [] as $i => $types) foreach ($types as $ty => $_) $t['paramElems'][$i][$ty] = 1;
        foreach ($e['returnElems'] ?? [] as $ty => $_) $t['returnElems'][$ty] = 1;
        unset($t);
    }
    foreach ($b['callerArgs'] ?? [] as $k => $cfs) foreach ($cfs as $cf => $ps) foreach ($ps as $i => $types) foreach ($types as $ty => $_) $ca[$k][$cf][$i][$ty] = 1;
    foreach ($b['properties'] as $k => $types) foreach ($types as $ty => $n) $p[$k][$ty] = ($p[$k][$ty] ?? 0) + $n;
    foreach ($b['propElems'] ?? [] as $k => $types) foreach ($types as $ty => $_) $pe[$k][$ty] = 1;
    foreach ($b['writes'] ?? [] as $site => $props) {
        $w[$site] ??= [];
        foreach ($props as $k => $types) foreach ($types as $ty => $n) $w[$site][$k][$ty] = ($w[$site][$k][$ty] ?? 0) + $n;
    }
    echo "folded in $baseFile\n";
}
ksort($f); ksort($p); ksort($w); ksort($pe); ksort($ca);
if (!is_dir(dirname($outFile))) mkdir(dirname($outFile), 0777, true);  // batch 42: a new output folder wrote nothing
file_put_contents($outFile, json_encode(['functions' => $f, 'properties' => $p, 'writes' => $w, 'propElems' => $pe, 'callerArgs' => $ca], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
echo count($f) . " functions and " . count($p) . " properties observed, " . count($w) . " property write sites ran\n";
