<?php
/**
 * Server snapshot tests: replays every recorded game (games/<name>/) step by step, each step in its own process, with
 * no database, and compares each step's reply and database writes with the stored snapshot.
 *
 *   php tests/server/snapshot/run.php              all games
 *   php tests/server/snapshot/run.php <name> ...   these games
 *   php tests/server/snapshot/run.php --update ... re-record the snapshots (expected/) from the current code
 *   -jN                                            run N steps at once (default 8)
 *
 * Exit 0 when every step matches.
 */
$args = array_slice($argv, 1);
$update = in_array('--update', $args, true);
$names = array_values(array_filter($args, function ($a) { return $a !== '--update' && !preg_match('/^-j\d+$/', $a); }));
if (count($names) === 0) {
    foreach (glob(__DIR__ . '/games/*/steps.json') as $f) $names[] = basename(dirname($f));
}

/* Every step replays its own tape, so the steps are independent: run them $jobs at a time. */
$jobs = 8;
foreach ($args as $a) if (preg_match('/^-j(\d+)$/', $a, $m)) $jobs = max(1, (int)$m[1]);

$queue = [];
$stepsOf = [];
foreach ($names as $name) {
    $stepsOf[$name] = json_decode(file_get_contents(__DIR__ . "/games/$name/steps.json"), true);
    for ($i = 0; $i < count($stepsOf[$name]); $i++) $queue[] = [$name, $i];
}
$results = []; // "name:i" => [code, output]
$running = [];
$t0 = microtime(true);
while ($queue || $running) {
    while ($queue && count($running) < $jobs) {
        [$name, $i] = array_shift($queue);
        $cmd = sprintf('exec php -d apc.enable_cli=1 %s %s %d %s 2>&1', escapeshellarg(__DIR__ . '/step.php'), escapeshellarg($name), $i, $update ? 'update' : 'replay');
        $proc = proc_open($cmd, [1 => ['pipe', 'w']], $pipes);
        stream_set_blocking($pipes[1], false);
        $running[] = ['proc' => $proc, 'out' => $pipes[1], 'key' => "$name:$i", 'buf' => ''];
    }
    foreach ($running as $k => &$r) {
        $r['buf'] .= stream_get_contents($r['out']);
        $status = proc_get_status($r['proc']);
        if (!$status['running']) {
            $r['buf'] .= stream_get_contents($r['out']);
            fclose($r['out']);
            $code = proc_close($r['proc']);
            if ($status['exitcode'] !== -1) $code = $status['exitcode'];
            $results[$r['key']] = [$code, rtrim($r['buf'])];
            unset($running[$k]);
        }
    }
    unset($r);
    if ($running) usleep(5000);
}

$failed = 0;
foreach ($names as $name) {
    $steps = $stepsOf[$name];
    $bad = 0;
    for ($i = 0; $i < count($steps); $i++) {
        [$code, $out] = $results["$name:$i"];
        if ($code !== 0) {
            $bad++;
            printf("FAIL %s step %03d (%s by %s): %s\n", $name, $i, $steps[$i]['do'], $steps[$i]['userid'], str_replace("\n", "\n     ", $out));
        }
    }
    printf("%s %s: %d steps%s\n", $bad ? 'FAIL' : 'ok  ', $name, count($steps), $bad ? ", $bad different" : '');
    $failed += $bad;
}
printf("%.1f s\n", microtime(true) - $t0);
exit($failed ? 1 : 0);
