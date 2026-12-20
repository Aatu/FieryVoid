<?php
/* Evidence reach: how many functions/methods in the given files or directories have recorded calls.
 *   php reach.php <repo root> <types.json> <file or dir> ...   (prints per file and the total) */
require __DIR__ . '/lib.php';
$args = array_slice($argv, 1);
$repo = realpath(array_shift($args));
$db = json_decode(file_get_contents(array_shift($args)), true)['functions'];
$targets = array_map('realpath', $args);
$tot = [0, 0];
foreach (stServerFiles($repo) as $file) {
    $hit = false;
    foreach ($targets as $t) if ($file === $t || str_starts_with($file, $t . '/')) $hit = true;
    if (!$hit) continue;
    try { $ast = stParser()->parse(file_get_contents($file)); } catch (Throwable $e) { continue; }
    $n = 0; $r = 0;
    stEachFunction($ast, function ($class, $fn) use (&$n, &$r, $db) {
        $k = stKey($class, $fn);
        if ($k === null) return;
        $n++;
        if (isset($db[$k])) $r++;
    });
    $tot[0] += $r; $tot[1] += $n;
    printf("%5d / %5d  %s\n", $r, $n, substr($file, strlen($repo) + 1));
}
printf("%5d / %5d  total (%d%%)\n", $tot[0], $tot[1], $tot[1] ? round(100 * $tot[0] / $tot[1]) : 0);
