<?php
/**
 * Runs ONE step of a recorded game in its own process (as each browser request is its own process on the server):
 *
 *   php step.php <game> <index> record|replay|update
 *
 *   record  against the local MySQL: writes tape/<index>.json.gz (every statement and its answer) and expected/<index>.json.gz
 *   replay  no database: answers from the tape, compares with expected/<index>.json.gz; exit 0 same, 1 different, 2 error
 *   update  as replay, but writes expected/<index>.json.gz instead of comparing
 *
 * The step is steps.json[index]: {"do":"submit", userid, turn, phase, activeship, status, ships (the JSON text a client posts)}
 * or {"do":"poll", userid} (gamedata.php's GET, which also advances the game when the phase is ready).
 */
require_once __DIR__ . '/bootstrap.php';

[$self, $name, $index, $mode] = $argv + [null, null, null, null];
$index = (int)$index;
$dir = snapshotGameDir($name);
$scenario = snapshotReadJson("$dir/scenario.json");
$steps = snapshotReadJson("$dir/steps.json");
$step = $steps[$index];
$tapeFile = sprintf('%s/tape/%03d.json.gz', $dir, $index);
$expectedFile = sprintf('%s/expected/%03d.json.gz', $dir, $index);

if ($mode === 'record') {
    $tape = new Tape('record', snapshotRealConnection());
} else {
    $tape = new Tape('replay', null, snapshotReadJson($tapeFile));
}
Manager::setDBManager(snapshotDBManager(new TapeConnection($tape)));
snapshotSeed($scenario['seed'] * 1000 + $index);

$gameid = (int)$scenario['gameid'];
$error = null;
try {
    if ($step['do'] === 'submit') {
        $reply = Manager::submitTacGamedata($gameid, (int)$step['userid'], (int)$step['turn'], (int)$step['phase'],
            $step['activeship'], $step['ships'], $step['status'] ?? '', 0);
    } else {
        $reply = Manager::getTacGamedataJSON($gameid, (int)$step['userid'], 0, 0, [], true);
    }
    if ($tape->mode === 'replay' && $tape->mismatch === null && $tape->pos !== count($tape->events)) {
        throw new TapeMismatch('Only ' . $tape->pos . ' of the ' . count($tape->events) . ' statements on the tape were made');
    }
} catch (Throwable $e) {
    $error = get_class($e) . ': ' . $e->getMessage();
    $reply = null;
}
if ($tape->mismatch !== null) {
    //the first statement that left the tape is the news, whatever the server made of it afterwards
    echo "DIFFERENT " . $tape->mismatch->getMessage() . "\n";
    if ($error !== null) echo "  then: $error\n";
    else if (is_string($reply) && strpos($reply, '"error"') !== false) echo "  reply: " . substr($reply, 0, 300) . "\n";
    exit(1);
}

$decoded = $reply === null ? null : json_decode($reply, true, 4096, JSON_BIGINT_AS_STRING);
$actual = [
    'step' => $step['do'] . ' by ' . $step['userid'],
    'error' => $error,
    'reply' => snapshotNormalise($decoded ?? $reply),
    'writes' => $tape->takeWrites(),
];
//a server error reply carries a log id that changes each run
if (is_array($actual['reply']) && isset($actual['reply']['logid'])) $actual['reply']['logid'] = '(logid)';

if ($mode === 'record') {
    snapshotWriteJson($tapeFile, $tape->events, false);
    snapshotWriteJson($expectedFile, $actual);
    echo $error === null ? "recorded\n" : "recorded WITH ERROR $error\n";
    exit($error === null ? 0 : 2);
}
if ($mode === 'update') {
    snapshotWriteJson($expectedFile, $actual);
    echo $error === null ? "updated\n" : "updated WITH ERROR $error\n";
    exit($error === null ? 0 : 2);
}

$expected = snapshotReadJson($expectedFile);
//compare through JSON so the comparison sees exactly what the file holds
$actualRound = json_decode(json_encode($actual, JSON_PRESERVE_ZERO_FRACTION | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), true, 4096, JSON_BIGINT_AS_STRING);
if ($actualRound === $expected) {
    echo "ok\n";
    exit(0);
}

/* The first difference, as a path. */
function firstDiff($a, $b, $path = '')
{
    if (is_array($a) && is_array($b)) {
        foreach (array_unique(array_merge(array_keys($a), array_keys($b))) as $k) {
            if (!array_key_exists($k, $a)) return "$path/$k: missing now, expected " . substr(json_encode($b[$k]), 0, 300);
            if (!array_key_exists($k, $b)) return "$path/$k: new, now " . substr(json_encode($a[$k]), 0, 300);
            $d = firstDiff($a[$k], $b[$k], "$path/$k");
            if ($d !== null) return $d;
        }
        return null;
    }
    if ($a === $b) return null;
    return "$path: expected " . substr(json_encode($b), 0, 300) . ', now ' . substr(json_encode($a), 0, 300);
}
echo "DIFFERENT " . firstDiff($actualRound, $expected) . "\n";
if ($error !== null) echo "  error: $error\n";
exit(1);
