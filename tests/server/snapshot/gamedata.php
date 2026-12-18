<?php
/**
 * Gamedata snapshot test: every ship and flight class under source/server/model/ships/ goes through the path that
 * turns ships into the gamedata a client is sent, and the result is compared with gamedata/<faction dir>.json.gz.
 *
 *   php tests/server/snapshot/gamedata.php                 compare every class
 *   php tests/server/snapshot/gamedata.php --update        rewrite the snapshots (only for the faction dirs named)
 *   php tests/server/snapshot/gamedata.php EA Narn         only these faction directories
 *   php tests/server/snapshot/gamedata.php -v              every differing class (default: the first 5 per dir)
 *   php tests/server/snapshot/gamedata.php -j8             faction dirs in 8 parallel processes (default 8; -j1 inline)
 *
 * No database. Per class two in-memory games (the class, ship 1 of player 1, against an EA Omega, ship 2 of player 2),
 * each built twice, as two requests would build it:
 *   1. the note request: ships by class, slots, teams, initiative, start/deploy movement, the empty enhancement row,
 *      then DBManager's own loaders (getCriticalsForShips, getDamageForShips, getSystemDataForShips) answered by a
 *      tape, TacGamedata::onConstructed, and for each phase that writes notes (Deployment -1, Initial Orders 1,
 *      Movement 2, Pre-Firing 5, Firing 4, in that order) every ship's generateIndividualNotes and then
 *      saveIndividualNotes, as the phases' process/advance do. The note INSERTs are kept.
 *   2. the poll: the same game built again, the tape now answering tac_individual_notes with the saved notes (as
 *      MySQL gives them back: ints for the int columns, strings for the text ones), so getSystemDataForShips feeds
 *      them through addIndividualNote / onIndividualNotesLoaded; then onConstructed, prepareForPlayer and
 *      TacGamedata::stripForJson as Manager::getTacGamedataJSON calls them, and json_encode.
 * The two games: 'fresh' (no damage, seen by its owner, player 1) and 'damaged' (seen by the opponent, player 2;
 * damage rows: every third system half its health, every fifth (structure and reactor aside) destroyed, and each
 * half-damaged one the first critical its table lists).
 *
 * Snapshotted per class and game: the subject ship's stripped JSON (encoded without JSON_NUMERIC_CHECK, decoded with
 * JSON_BIGINT_AS_STRING: int, float and numeric string stay apart, so a type change shows), the notes it saved and
 * any other database write. Packed per faction as classes.php packs (pack.php). A throwing class is stored as its
 * error. Exit 0 when everything matches.
 */
require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/pack.php';
ini_set('memory_limit', '-1');

const GAMEDATA_TARGET = 'Omega';
const GAMEDATA_NOTE_PHASES = [-1, 1, 2, 5, 4];

$args = array_slice($argv, 1);
$update = in_array('--update', $args, true);
$jobs = 8;
foreach ($args as $a) if (preg_match('/^-j(\d+)$/', $a, $m)) $jobs = max(1, (int)$m[1]);
$worker = in_array('--worker', $args, true); //internal: one process, prints the result as JSON
$verbose = in_array('-v', $args, true);
$only = array_values(array_filter($args, fn($a) => $a[0] !== '-'));

$shipRoot = SNAPSHOT_ROOT . '/source/server/model/ships';
$fixtureDir = __DIR__ . '/gamedata';

/* The database: SELECTs whose SQL names a table in $answers get those rows, others none; every write is kept. */
class GamedataTape extends Tape
{
    private $nextId = 1000000;
    public $answers = [];
    public function __construct(array $answers = []) { parent::__construct('replay'); $this->answers = $answers; }
    public function next($kind, $sql, array $params, callable $live)
    {
        $sql = self::normaliseSql($sql);
        $params = self::paramsAsStrings($params);
        if ($kind === 'tx' || self::isWrite($sql)) $this->writes[] = ['sql' => $sql, 'params' => $params];
        $insert = preg_match('/^\s*INSERT/i', $sql) ? $this->nextId++ : 0;
        $rows = [];
        if (preg_match('/^\s*SELECT/i', $sql)) {
            foreach ($this->answers as $table => $r) {
                if (preg_match('/\bFROM\s+' . preg_quote($table, '/') . '\b/i', $sql)) { $rows = $r; break; }
            }
        }
        return ['ok' => true, 'insert_id' => $insert, 'affected_rows' => 0, 'rows' => $rows];
    }
}

function gamedataMove($id, $type, $x, $y, $facing)
{
    $m = new MovementOrder($id, $type, new OffsetCoordinate($x, $y), 0, 0, 0, $facing, $facing, 0, 1, 0, 0);
    $m->setReqThrustJSON('[0,0,0,0,0]');
    $m->setAssThrustJSON('[]');
    return $m;
}

/* Every system of a unit, a flight's craft systems after their craft. */
function gamedataAllSystems($ship)
{
    $out = [];
    foreach ($ship->systems as $s) {
        $out[] = $s;
        if ($s instanceof Fighter) foreach ($s->systems as $sub) $out[] = $sub;
    }
    return $out;
}

/* The damage and critical rows of the 'damaged' game, as tac_damage / tac_critical give them back. */
function gamedataDamageRows($class)
{
    $ship = new $class(1, 1, 'subject', 1);
    $damage = []; $crits = []; $id = 1;
    $readCrits = Closure::bind(fn($s) => $s->possibleCriticals, null, ShipSystem::class);
    foreach (gamedataAllSystems($ship) as $i => $sys) {
        $max = (int)$sys->maxhealth;
        if ($max <= 0) continue;
        $destroy = ($i % 5 === 3) && !($sys instanceof Structure) && !($sys instanceof Reactor);
        $half = ($i % 3 === 1);
        if (!$destroy && !$half) continue;
        $amount = $destroy ? $max : max(1, intdiv($max, 2));
        //id, shipid, gameid, turn, systemid, damage, armour, shields, fireorderid, destroyed, undestroyed, pubnotes, damageclass
        $damage[] = [$id++, 1, 1, 1, (int)$sys->id, $amount, 0, 0, -1, $destroy ? 1 : 0, 0, '', null];
        if ($half && !$destroy) {
            $possible = $readCrits($sys);
            $first = is_array($possible) && $possible ? reset($possible) : null;
            if (is_array($first)) $first = reset($first);
            if (is_string($first) && class_exists($first) && is_subclass_of($first, 'Critical')) {
                //id, shipid, systemid, type, turn, turnend, param
                $crits[] = [$id++, 1, (int)$sys->id, $first, 1, 0, null];
            }
        }
    }
    return [$damage, $crits];
}

/* One request's game: ships built and loaded as DBManager::getTacGamedata loads them, the tape answering. */
function gamedataBuild($class, $forPlayer, $turn, $phase, array $answers, &$tape)
{
    $gd = new TacGamedata(1, $turn, $phase, -1, $forPlayer, 'gamedata test', 'ACTIVE', 0, '', 1, '', '-1x-1', '{}');
    $gd->slots = [
        1 => new PlayerSlot(1, 1, 1, 1, 3, 'subject', 0, 0, 0, 'box', 0, 0, 0, 'subject', 0, null),
        2 => new PlayerSlot(2, 2, 2, 1, 3, 'target', 0, 0, 0, 'box', 0, 0, 0, 'target', 0, null),
    ];
    $subject = new $class(1, 1, 'subject', 1);
    $target = new $GLOBALS['gamedataTargetClass'](2, 2, 'target', 2);
    $subject->team = 1;
    $target->team = 2;
    $ships = [$subject, $target];
    $subject->iniative = $subject->unmodifiedIniative = 20;
    $target->iniative = $target->unmodifiedIniative = 10;
    $gd->setShips($ships);
    foreach ($ships as $ship) {
        $ship->enhancementOptions[] = array('NONE', '-', 0, 0, 0, 0);
        Enhancements::addEnhancementSystems($ship);
    }
    $subject->setMovement(gamedataMove(1, 'start', 0, 0, 0));
    $subject->setMovement(gamedataMove(2, 'deploy', 0, 0, 0));
    $target->setMovement(gamedataMove(3, 'start', 3, 0, 3));
    $target->setMovement(gamedataMove(4, 'deploy', 3, 0, 3));

    $tape = new GamedataTape($answers);
    $db = snapshotDBManager(new TapeConnection($tape));
    Manager::setDBManager($db);
    //getTacShips' loaders, in its order, on the tape's rows
    foreach (['getCriticalsForShips', 'getDamageForShips', 'getSystemDataForShips'] as $loader) {
        (new ReflectionMethod('DBManager', $loader))->invoke($db, $gd, $turn);
    }
    $gd->onConstructed();
    return [$gd, $db];
}

function gamedataRun($class, $variant)
{
    $damaged = $variant === 'damaged';
    [$damageRows, $critRows] = $damaged ? gamedataDamageRows($class) : [[], []];
    $answers = ['tac_damage' => $damageRows, 'tac_critical' => $critRows];
    snapshotSeed(crc32("$class:$variant"));

    //the note request: every phase that writes notes, generate for all ships, then save for all
    [$gd, $db] = gamedataBuild($class, 1, 1, -1, $answers, $tape);
    $noteRows = []; $otherWrites = [];
    foreach (GAMEDATA_NOTE_PHASES as $phase) {
        $gd->setPhase($phase);
        foreach ($gd->ships as $ship) $ship->generateIndividualNotes($gd, $db);
        foreach ($gd->ships as $ship) $ship->saveIndividualNotes($db);
    }
    foreach ($tape->takeWrites() as $w) {
        if (preg_match('/^\s*INSERT INTO tac_individual_notes/i', $w['sql'])) {
            $p = $w['params']; //gameid, turn, phase, shipid, systemid, notekey, notekey_human, notevalue
            $noteRows[] = [2000 + count($noteRows), (int)$p[0], (int)$p[1], (int)$p[2], (int)$p[3], (int)$p[4], $p[5], $p[6], $p[7]];
        } else {
            $otherWrites[] = $w;
        }
    }

    //the poll, a turn later: the notes come back through getSystemDataForShips
    $viewer = $damaged ? 2 : 1;
    [$gd2] = gamedataBuild($class, $viewer, 2, 1, $answers + ['tac_individual_notes' => $noteRows], $tape2);
    $gd2->prepareForPlayer();
    $data = $gd2->stripForJson();
    $json = json_encode($data, JSON_PARTIAL_OUTPUT_ON_ERROR | JSON_PRESERVE_ZERO_FRACTION | JSON_THROW_ON_ERROR);
    $decoded = json_decode($json, true, 4096, JSON_BIGINT_AS_STRING | JSON_THROW_ON_ERROR);
    $pollWrites = $tape2->takeWrites();
    return [
        'ship' => array_values(array_filter($decoded['ships'], fn($s) => ($s['id'] ?? null) === 1))[0] ?? null, //sorted by initiative: found by id
        'notes' => array_map(fn($r) => array_slice($r, 3), $noteRows), //phase, shipid, systemid, key, human, value
        'writes' => array_merge($otherWrites, $pollWrites),
    ];
}

function gamedataClass($name)
{
    if (!class_exists($name)) return ['error' => 'no class ' . $name];
    $out = [];
    ob_start(); //stray output of class files and of the rules' debug prints
    try {
        foreach (['fresh', 'damaged'] as $variant) {
            try {
                $out[$variant] = gamedataRun($name, $variant);
            } catch (Throwable $e) {
                $out[$variant] = ['error' => get_class($e) . ': ' . $e->getMessage()];
                if (getenv('FV_SNAPSHOT_TRACE')) fwrite(STDERR, "$name $variant: $e\n"); //where it threw (not stored)
            }
        }
    } finally {
        ob_end_clean();
    }
    return snapshotNormalise($out);
}

/* The fixture form: classes.php's (systems packed against per-faction defaults), with the two games side by side
   under one 'json' key so pack.php's walkers find their 'systems' maps. */
function gamedataDir($shipRoot, $dir)
{
    $files = glob("$shipRoot/$dir/*.php");
    sort($files, SORT_STRING);
    $actual = [];
    foreach ($files as $f) {
        $name = basename($f, '.php');
        $r = gamedataClass($name);
        $actual[$name] = isset($r['error']) ? $r : ['json' => $r];
        gc_collect_cycles();
    }
    ksort($actual, SORT_STRING);
    return $actual;
}

$gamedataTargetClass = GAMEDATA_TARGET;

if ($worker) {
    $res = [];
    foreach ($only as $dir) $res[$dir] = gamedataDir($shipRoot, $dir);
    echo json_encode($res, JSON_PRESERVE_ZERO_FRACTION | JSON_PARTIAL_OUTPUT_ON_ERROR | JSON_UNESCAPED_SLASHES);
    exit(0);
}

$dirs = [];
foreach (scandir($shipRoot) as $d) {
    if ($d[0] === '.' || !is_dir("$shipRoot/$d")) continue;
    if ($only && !in_array($d, $only, true)) continue;
    $dirs[] = $d;
}

$t0 = microtime(true);
/* faction dirs over $jobs worker processes (round robin over the dirs sorted by size, biggest first) */
$results = [];
if ($jobs <= 1) {
    foreach ($dirs as $d) $results[$d] = gamedataDir($shipRoot, $d);
} else {
    $bySize = $dirs;
    usort($bySize, fn($a, $b) => count(glob("$shipRoot/$b/*.php")) <=> count(glob("$shipRoot/$a/*.php")));
    $buckets = array_fill(0, min($jobs, max(1, count($bySize))), []);
    foreach ($bySize as $i => $d) $buckets[$i % count($buckets)][] = $d;
    $procs = [];
    foreach ($buckets as $bucket) {
        if (!$bucket) continue;
        $cmd = array_merge([PHP_BINARY, '-d', 'memory_limit=-1', __FILE__, '--worker'], $bucket);
        $pipes = [];
        $p = proc_open($cmd, [1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes, null, null);
        $procs[] = [$p, $pipes, $bucket];
    }
    foreach ($procs as [$p, $pipes, $bucket]) {
        $out = stream_get_contents($pipes[1]);
        $err = stream_get_contents($pipes[2]);
        proc_close($p);
        $part = json_decode($out, true, 4096, JSON_BIGINT_AS_STRING);
        if (!is_array($part)) { echo "FAIL worker for " . implode(' ', $bucket) . ": " . substr($err . $out, 0, 2000) . "\n"; exit(1); }
        $results += $part;
    }
}
ksort($results, SORT_STRING);

$classes = 0; $errors = []; $bad = 0; $bytes = 0;
foreach ($results as $dir => $actual) {
    foreach ($actual as $name => $c) {
        $classes++;
        if (isset($c['error'])) { $errors[] = "$dir/$name: " . $c['error']; continue; }
        foreach ($c['json'] as $variant => $v) if (isset($v['error'])) $errors[] = "$dir/$name $variant: " . $v['error'];
    }
    $file = "$fixtureDir/" . preg_replace('/[^A-Za-z0-9_.-]/', '_', $dir) . '.json.gz';
    if ($update) {
        $packed = classSnapshotPack($actual);
        if (classSnapshotDiff(classSnapshotUnpack(json_decode(json_encode($packed, JSON_PRESERVE_ZERO_FRACTION), true, 4096, JSON_BIGINT_AS_STRING)), $actual) !== null) {
            echo "FAIL $dir: the packed snapshot does not unpack to the classes\n";
            $bad++;
        }
        snapshotWriteJson($file, $packed, false);
    } elseif (!is_file($file)) {
        $bad++;
        echo "FAIL $dir: no snapshot $file (run with --update)\n";
    } else {
        $expected = classSnapshotUnpack(snapshotReadJson($file));
        $diffs = 0;
        foreach (array_unique(array_merge(array_keys($expected), array_keys($actual))) as $name) {
            $d = classSnapshotDiff($expected[$name] ?? ['missing' => true], $actual[$name] ?? ['missing' => true]);
            if ($d !== null) {
                $diffs++;
                if ($diffs <= 5 || $verbose) echo "FAIL $dir/$name $d\n";
            }
        }
        if ($diffs) { $bad += $diffs; echo "FAIL $dir: $diffs classes differ\n"; }
    }
    if (is_file($file)) $bytes += filesize($file);
}

$noClass = count(array_filter($errors, fn($e) => strpos($e, 'no class') !== false));
printf("%d classes in %d faction directories, %d not loadable, %d games throwing (stored as errors), %s, fixtures %.1f MB, %.1f s\n",
    $classes, count($results), $noClass, count($errors) - $noClass, $update ? 'snapshots written' : ($bad ? "$bad classes differ" : 'all match'),
    $bytes / 1048576, microtime(true) - $t0);
foreach ($errors as $e) if (strpos($e, 'no class') === false) echo "  error $e\n";
exit($bad ? 1 : 0);
