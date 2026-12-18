<?php
/**
 * One step of a recorded game (tests/server/snapshot/step.php's replay), printing the server's raw reply text.
 *   php -d apc.enable_cli=1 tests/wire/step-raw.php <game> <index>
 * Set WIRE_MUTATE=1 to send every ship id as a string (the corpus mutation check, see tests/wire/README.md).
 */
require_once dirname(__DIR__) . '/server/snapshot/bootstrap.php';

[$self, $name, $index] = $argv + [null, null, null];
$index = (int)$index;
$dir = snapshotGameDir($name);
$scenario = snapshotReadJson("$dir/scenario.json");
$step = snapshotReadJson("$dir/steps.json")[$index];
$tape = new Tape('replay', null, snapshotReadJson(sprintf('%s/tape/%03d.json.gz', $dir, $index)));
Manager::setDBManager(snapshotDBManager(new TapeConnection($tape)));
snapshotSeed($scenario['seed'] * 1000 + $index);

$gameid = (int)$scenario['gameid'];
if ($step['do'] === 'submit') {
    $reply = Manager::submitTacGamedata($gameid, (int)$step['userid'], (int)$step['turn'], (int)$step['phase'],
        $step['activeship'], $step['ships'], $step['status'] ?? '', 0);
} else {
    $reply = Manager::getTacGamedataJSON($gameid, (int)$step['userid'], 0, 0, [], true);
}
if ($tape->mismatch !== null) {
    fwrite(STDERR, 'tape mismatch: ' . $tape->mismatch->getMessage() . "\n");
    exit(1);
}
if (getenv('WIRE_MUTATE') && is_string($reply)) {
    $d = json_decode($reply);
    if (is_object($d) && isset($d->ships)) {
        foreach ($d->ships as $s) $s->id = 'S' . $s->id;
        $reply = json_encode($d);
    }
}
echo $reply;
