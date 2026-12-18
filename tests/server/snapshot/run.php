<?php
/**
 * Server snapshot tests: replays every recorded game (games/<name>/) step by step, each step in its own process, with
 * no database, and compares each step's reply and database writes with the stored snapshot.
 *
 *   php tests/server/snapshot/run.php              all games
 *   php tests/server/snapshot/run.php <name> ...   these games
 *   php tests/server/snapshot/run.php --update ... re-record the snapshots (expected/) from the current code
 *
 * Exit 0 when every step matches.
 */
$args = array_slice($argv, 1);
$update = in_array('--update', $args, true);
$names = array_values(array_filter($args, function ($a) { return $a !== '--update'; }));
if (count($names) === 0) {
    foreach (glob(__DIR__ . '/games/*/steps.json') as $f) $names[] = basename(dirname($f));
}

$failed = 0;
$t0 = microtime(true);
foreach ($names as $name) {
    $steps = json_decode(file_get_contents(__DIR__ . "/games/$name/steps.json"), true);
    $bad = 0;
    for ($i = 0; $i < count($steps); $i++) {
        $out = [];
        exec(sprintf('php -d apc.enable_cli=1 %s %s %d %s 2>&1', escapeshellarg(__DIR__ . '/step.php'), escapeshellarg($name), $i, $update ? 'update' : 'replay'), $out, $code);
        if ($code !== 0) {
            $bad++;
            printf("FAIL %s step %03d (%s by %s): %s\n", $name, $i, $steps[$i]['do'], $steps[$i]['userid'], implode("\n     ", $out));
        }
    }
    printf("%s %s: %d steps%s\n", $bad ? 'FAIL' : 'ok  ', $name, count($steps), $bad ? ", $bad different" : '');
    $failed += $bad;
}
printf("%.1f s\n", microtime(true) - $t0);
exit($failed ? 1 : 0);
