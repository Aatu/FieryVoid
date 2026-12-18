<?php
/**
 * Wire contract corpus: the server's JSON exactly as a client receives it (Manager's json_encode flags, incl.
 * JSON_NUMERIC_CHECK), written raw (never decoded and re-encoded) to tests/wire/corpus/ for tests/wire/check.mjs.
 * No database, no browser. Regenerated on demand (the corpus is gitignored): it is ~100 MB raw and always follows
 * the current server code.
 *
 *   php tests/wire/corpus.php                 everything
 *   php tests/wire/corpus.php games           every step of the recorded games (tests/server/snapshot/games)
 *   php tests/wire/corpus.php classes         every ship class through the gamedata.php suite's two games
 *   php tests/wire/corpus.php blueprints      the lobby's static/json/<faction>.json files, as generateStaticShipFile.php makes them
 *   -jN                                       parallel processes (default 8)
 *
 * Output:
 *   corpus/games/<game>/<NNN>.json        the step's raw reply (polls: Manager::getTacGamedataJSON; submits: submitTacGamedata)
 *   corpus/classes/<faction dir>.json     {class: {fresh: <raw gamedata>, damaged: <raw gamedata>}} (each value a JSON TEXT)
 *   corpus/blueprints/<faction>.json      the file gamelobbyloader.php serves
 */
$args = array_slice($argv, 1);
$jobs = 8;
foreach ($args as $a) if (preg_match('/^-j(\d+)$/', $a, $m)) $jobs = max(1, (int)$m[1]);
$kinds = array_values(array_filter($args, fn($a) => $a[0] !== '-'));
if (!$kinds) $kinds = ['games', 'classes', 'blueprints'];
$out = __DIR__ . '/corpus';
$snap = dirname(__DIR__) . '/server/snapshot';

/* Runs [cmd, outfile] jobs $jobs at a time; a job's stdout is its output file. */
function wireRunJobs(array $queue, int $jobs): int
{
    $running = [];
    $failed = 0;
    while ($queue || $running) {
        while ($queue && count($running) < $jobs) {
            [$cmd, $file] = array_shift($queue);
            if (!is_dir(dirname($file))) mkdir(dirname($file), 0777, true);
            $proc = proc_open($cmd, [1 => ['file', $file, 'w'], 2 => ['pipe', 'w']], $pipes);
            stream_set_blocking($pipes[2], false);
            $running[] = ['proc' => $proc, 'err' => $pipes[2], 'file' => $file, 'buf' => ''];
        }
        foreach ($running as $k => &$r) {
            $r['buf'] .= stream_get_contents($r['err']);
            $st = proc_get_status($r['proc']);
            if (!$st['running']) {
                $r['buf'] .= stream_get_contents($r['err']);
                fclose($r['err']);
                proc_close($r['proc']);
                if ($st['exitcode'] !== 0) { $failed++; fwrite(STDERR, "FAILED {$r['file']}: " . trim($r['buf']) . "\n"); }
                unset($running[$k]);
            }
        }
        unset($r);
        if ($running) usleep(5000);
    }
    return $failed;
}

$t0 = microtime(true);
$failed = 0;
foreach ($kinds as $kind) {
    $queue = [];
    if ($kind === 'games') {
        foreach (glob("$snap/games/*/steps.json") as $f) {
            $name = basename(dirname($f));
            $n = count(json_decode(file_get_contents($f), true));
            for ($i = 0; $i < $n; $i++) {
                $queue[] = [sprintf('exec php -d apc.enable_cli=1 %s %s %d', escapeshellarg(__DIR__ . '/step-raw.php'), escapeshellarg($name), $i),
                    sprintf('%s/games/%s/%03d.json', $out, $name, $i)];
            }
        }
    } else if ($kind === 'classes') {
        $root = dirname(__DIR__, 2) . '/source/server/model/ships';
        foreach (scandir($root) as $d) {
            if ($d[0] === '.' || !is_dir("$root/$d")) continue;
            $queue[] = [sprintf('exec php -d memory_limit=-1 %s %s', escapeshellarg(__DIR__ . '/classes-raw.php'), escapeshellarg($d)), "$out/classes/$d.json"];
        }
    } else if ($kind === 'blueprints') {
        $queue[] = [sprintf('exec php -d memory_limit=-1 %s %s', escapeshellarg(__DIR__ . '/blueprints-raw.php'), escapeshellarg("$out/blueprints")), "$out/blueprints.log"];
    } else {
        fwrite(STDERR, "unknown kind $kind\n");
        exit(2);
    }
    $failed += wireRunJobs($queue, $jobs);
    printf("%s: %d jobs\n", $kind, count($queue));
}
printf("%.1f s%s\n", microtime(true) - $t0, $failed ? ", $failed FAILED" : '');
exit($failed ? 1 : 0);
