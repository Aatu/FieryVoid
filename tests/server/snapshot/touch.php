<?php
/**
 * Touch test: calls once each server method that no other suite (and no CPU decider) reaches, with made-up but
 * plausible arguments, and compares what happened with the stored snapshot (touch/<source dir>.json.gz).
 *
 *   php tests/server/snapshot/touch.php                 compare every target
 *   php tests/server/snapshot/touch.php --update        rewrite the snapshots (only the filtered targets, if filtered)
 *   php tests/server/snapshot/touch.php <text> ...      only targets whose "file Class::method" contains one of these
 *                                                       (case-insensitive), e.g. baseSystems.php or Weapon::
 *   php tests/server/snapshot/touch.php -v              every difference (default: the first 20)
 *   php tests/server/snapshot/touch.php -jN             N worker processes (default 8)
 *   php tests/server/snapshot/touch.php --strict        a target that threw before and now throws another error fails too
 *
 * The targets and their argument recipes are in touch/targets.json.gz, made by touch-targets.php from a tools/strict-types
 * collect (README). No database. Per target a fresh in-memory game, as firing.php builds one: ship 1 (the receiver's
 * class for a ship method; for a system or weapon the smallest class mounting it, or an Omega carrying it when none
 * does; else an Omega) against an EA Omega 2 hexes east, start/deploy movement, OEW, a fire order of ship 1's
 * weapon at ship 2, enhancement systems, TacGamedata::onConstructed; Manager's DBManager is a null connection.
 * Then the method is called inside try/catch(Throwable), Dice seeded per target, output discarded.
 * Snapshot per target: the returned value (objects as "@Class#id", int / float / numeric string kept apart), the
 * exception class and message (paths made relative) if it threw, the receiver's scalar properties that the call
 * changed, or the fatal error if the worker process died (a timeout or memory: the next target then runs in a new
 * process).
 * Record against the original code (FV_SNAPSHOT_ROOT=tools/strict-types/base, README) so a difference on the typed tree
 * where the base did not throw is a typing regression. Made-up arguments are NOT type evidence: --update also writes
 * touch/touched.json.gz (method => the argument kinds passed and the return kind, for the calls that did not throw)
 * for checking written types against, never for creating them.
 */
require_once __DIR__ . '/bootstrap.php';
ini_set('memory_limit', '1G');

const TOUCH_TARGET_SHIP = 'Omega';
const TOUCH_TIME_LIMIT = 10; // seconds of CPU per target before the worker dies (stored as fatal)

$args = array_slice($argv, 1);
$update = in_array('--update', $args, true);
$verbose = in_array('-v', $args, true);
$jobs = 8;
foreach ($args as $a) if (preg_match('/^-j(\d+)$/', $a, $m)) $jobs = max(1, (int)$m[1]);
$workerIdx = array_search('--worker', $args, true);
$filters = array_values(array_filter($args, fn($a) => $a[0] !== '-'));
$fixtureDir = __DIR__ . '/touch';
$all = snapshotReadJson("$fixtureDir/targets.json.gz")['targets'];

class TouchNullTape extends Tape
{
    private $nextId = 1000000;
    public function __construct() { parent::__construct('replay'); }
    public function next($kind, $sql, array $params, callable $live)
    {
        $sql = self::normaliseSql($sql);
        $params = self::paramsAsStrings($params);
        if ($kind === 'tx' || self::isWrite($sql)) $this->writes[] = ['sql' => $sql, 'params' => $params];
        $insert = preg_match('/^\s*INSERT/i', $sql) ? $this->nextId++ : 0;
        return ['ok' => true, 'insert_id' => $insert, 'affected_rows' => 0, 'rows' => []];
    }
}

/* ------------------------------------------------------------------ worker */

/* system class => the class with the fewest systems that mounts it (from the class snapshots) */
function touchCarriers(): array
{
    $best = [];
    foreach (glob(__DIR__ . '/classes/[!_]*.json.gz') as $file) {
        foreach (snapshotReadJson($file)['classes'] ?? [] as $name => $entry) {
            $systems = $entry['derived']['systems'] ?? null;
            if (!$systems) continue;
            $n = count($systems);
            foreach ($systems as $s) {
                $c = $s['class'] ?? null;
                if ($c !== null && (!isset($best[$c]) || [$n, $name] < $best[$c])) $best[$c] = [$n, $name];
            }
        }
    }
    return array_map(fn($x) => $x[1], $best);
}

function touchAllSystems($ship): array
{
    $out = [];
    foreach ($ship->systems as $s) {
        $out[] = $s;
        if ($s instanceof Fighter) foreach ($s->systems as $sub) $out[] = $sub;
    }
    return $out;
}

function touchMove($id, $type, $x, $y, $facing)
{
    $m = new MovementOrder($id, $type, new OffsetCoordinate($x, $y), 0, 0, 0, $facing, $facing, 0, 1, 0, 0);
    $m->setReqThrustJSON('[0,0,0,0,0]');
    $m->setAssThrustJSON('[]');
    return $m;
}

function touchQuiet(callable $f)
{
    ob_start();
    try { return $f(); } finally { ob_end_clean(); }
}

/* The in-memory game of a target: ['gd', 'ship1', 'ship2', 'fire', 'weapon', 'recv' (system receiver)]. */
function touchGame(?string $subject, array $carriers, ?array $ctor): array
{
    $gd = new TacGamedata(1, 1, 3, -1, 1, 'touch test', 'ACTIVE', 0, '', 1, '', '-1x-1', '{}');
    $gd->slots = [
        1 => new PlayerSlot(1, 1, 1, 1, 3, 'one', 0, 0, 0, 'box', 0, 0, 0, 'one', 0, null),
        2 => new PlayerSlot(2, 2, 2, 1, 3, 'two', 0, 0, 0, 'box', 0, 0, 0, 'two', 0, null),
    ];
    $shipClass = TOUCH_TARGET_SHIP; $loose = null;
    if ($subject !== null && is_subclass_of($subject, 'BaseShip')) $shipClass = $subject;
    elseif ($subject !== null && is_a($subject, 'ShipSystem', true)) {
        if (isset($carriers[$subject])) $shipClass = $carriers[$subject];
        else $loose = true;
    }
    $ship1 = new $shipClass(1, 1, 'one', 1);
    $ship2 = new (TOUCH_TARGET_SHIP)(2, 2, 'two', 2);
    $ship1->team = 1;
    $ship2->team = 2;
    $recv = null;
    if ($loose) { // a system no class mounts: built from its constructor recipe and mounted on the Omega
        $recv = (new ReflectionClass($subject))->newInstanceArgs(touchArgs($ctor ?? [], null));
        (new ReflectionMethod($ship1, 'addPrimarySystem'))->invoke($ship1, $recv); // protected: a class adds its own
    }
    $ship1->iniative = $ship1->unmodifiedIniative = 20;
    $ship2->iniative = $ship2->unmodifiedIniative = 10;
    $gd->setShips([$ship1, $ship2]);
    foreach ([$ship1, $ship2] as $ship) {
        $ship->enhancementOptions[] = array('NONE', '-', 0, 0, 0, 0);
        Enhancements::addEnhancementSystems($ship);
    }
    $ship1->setMovement(touchMove(1, 'start', 0, 0, 0));
    $ship1->setMovement(touchMove(2, 'deploy', 0, 0, 0));
    $ship2->setMovement(touchMove(3, 'start', 2, 0, 3));
    $ship2->setMovement(touchMove(4, 'deploy', 2, 0, 3));
    if ($recv === null && $subject !== null && is_a($subject, 'ShipSystem', true)) {
        foreach (touchAllSystems($ship1) as $s) if (get_class($s) === $subject) { $recv = $s; break; }
    }
    $weapon = $recv instanceof Weapon ? $recv : null;
    if ($weapon === null) foreach (touchAllSystems($ship1) as $s) if ($s instanceof Weapon) { $weapon = $s; break; }
    if (!($ship1 instanceof FighterFlight)) $ship1->setEW(new EWentry(1, 1, 1, 'OEW', 2, 2));
    $fire = null;
    if ($weapon !== null) {
        $fire = new FireOrder(-1, 'normal', 1, 2, $weapon->id, -1, 1, 1, 0, 0, $weapon->defaultShots ?? 1, 0, 0, 0, 0, null, -1);
        $fire->addToDB = true;
        $weapon->setFireOrder($fire);
    } else {
        $fire = new FireOrder(-1, 'normal', 1, 2, 1, -1, 1, 1, 0, 0, 1, 0, 0, 0, 0, null, -1);
    }
    $gd->onConstructed();
    return ['gd' => $gd, 'ship1' => $ship1, 'ship2' => $ship2, 'fire' => $fire, 'weapon' => $weapon, 'recv' => $recv];
}

/* The arguments from their recipes (touch-targets.php). */
function touchArgs(array $recipes, ?array $g): array
{
    $out = [];
    foreach ($recipes as [$kind, $value]) {
        switch ($kind) {
            case 'v': $out[] = $value; break;
            case 'fn': $out[] = fn(...$a) => null; break;
            case 'gd': case 'ship1': case 'ship2': case 'fire': $out[] = $g[$kind] ?? null; break;
            case 'weapon': $out[] = $g['weapon'] ?? null; break;
            case 'system': $out[] = $g ? ($g['ship2']->systems[array_key_first($g['ship2']->systems)] ?? null) : null; break;
            case 'damage':
                $sys = $g ? $g['ship2']->systems[array_key_first($g['ship2']->systems)] : null;
                $out[] = new DamageEntry(-1, 2, 1, 1, $sys ? $sys->id : 1, 5, 2, 0, -1, false, false, '', 'Standard', 1, $g['weapon']->id ?? 1);
                break;
            case 'move': $out[] = $g ? $g['ship1']->getLastMovement() : null; break;
            case 'coord': $out[] = new OffsetCoordinate(2, 0); break;
            case 'new':
                try { $out[] = touchQuiet(fn() => new $value()); } catch (Throwable $e) { $out[] = null; }
                break;
            default: $out[] = null;
        }
    }
    return $out;
}

function touchKind($v): string
{
    if (is_object($v)) return get_class($v);
    if (is_string($v)) return is_numeric($v) ? 'numstr' : 'string';
    return ['integer' => 'int', 'double' => 'float', 'boolean' => 'bool', 'NULL' => 'null', 'array' => 'array'][gettype($v)] ?? gettype($v);
}

function touchPath(string $s): string
{
    return preg_replace('#/\S*?/source/(server|public)/#', 'source/$1/', $s);
}

/* Stable, compact form of a value: scalars as they are (floats that JSON cannot hold as strings), objects by class
   and id, arrays to a depth and a size. */
function touchValue($v, int $depth = 0)
{
    if (is_float($v) && !is_finite($v)) return 'float:' . (is_nan($v) ? 'NAN' : ($v > 0 ? 'INF' : '-INF'));
    if (is_string($v)) return strlen($v) > 200 ? 'string:' . strlen($v) . ':' . md5($v) : $v;
    if (is_object($v)) {
        if ($v instanceof Closure) return '@Closure';
        $id = (isset($v->id) && is_scalar($v->id)) ? '#' . $v->id : '';
        return '@' . get_class($v) . $id;
    }
    if (is_array($v)) {
        if ($depth >= 3) return 'array:' . count($v);
        $out = []; $i = 0;
        foreach ($v as $k => $x) {
            if (++$i > 40) { $out['...'] = count($v); break; }
            $out[$k] = touchValue($x, $depth + 1);
        }
        return $out;
    }
    return $v;
}

function touchScalars($obj): array
{
    $out = [];
    if (!is_object($obj)) return $out;
    foreach ((array)$obj as $k => $v) {
        $k = preg_replace('/^\0.*\0/', '', (string)$k);
        if (is_scalar($v) || $v === null) $out[$k] = $v;
        elseif (is_array($v)) $out[$k] = 'array:' . count($v) . ':' . md5(serialize(touchValue($v)));
    }
    return $out;
}

/* One target: the snapshot entry and the kinds for touched.json. */
function touchRun(array $t, array $carriers): array
{
    [$class, $method] = explode('::', $t['m'], 2);
    $static = !empty($t['static']);
    $subject = $static ? ($class !== '' ? $class : null) : $t['recv'];
    snapshotSeed(crc32($t['m']));
    $tape = new TouchNullTape();
    Manager::setDBManager(snapshotDBManager(new TapeConnection($tape)));
    try {
        $g = touchQuiet(fn() => touchGame($subject, $carriers, $t['ctor'] ?? null));
    } catch (Throwable $e) {
        return [['game' => get_class($e) . ': ' . touchPath($e->getMessage())], null];
    }
    $recv = null;
    try {
        if (!$static) {
            if (is_subclass_of($subject, 'BaseShip') || get_class($g['ship1']) === $subject) $recv = $g['ship1'];
            elseif ($g['recv'] !== null) $recv = $g['recv'];
            else {
                $ref = new ReflectionClass($subject);
                try { $recv = touchQuiet(fn() => $ref->newInstanceArgs(touchArgs($t['ctor'] ?? [], $g))); }
                catch (Throwable $e) { $recv = $ref->newInstanceWithoutConstructor(); }
            }
        }
    } catch (Throwable $e) {
        return [['receiver' => get_class($e) . ': ' . touchPath($e->getMessage())], null];
    }
    $callArgs = touchArgs($t['args'], $g);
    $kinds = array_map('touchKind', $callArgs);
    $before = touchScalars($recv);
    $refs = [];
    foreach ($callArgs as $i => &$a) $refs[$i] = &$a;
    unset($a);
    $entry = [];
    snapshotSeed(crc32($t['m']));
    set_time_limit(TOUCH_TIME_LIMIT);
    ob_start();
    try {
        if ($class === '') $r = (new ReflectionFunction($method))->invokeArgs($refs);
        else {
            $rm = new ReflectionMethod($class, $method);
            $r = $rm->invokeArgs($static ? null : $recv, $refs);
        }
        $entry['r'] = touchValue($r);
    } catch (Throwable $e) {
        $entry['e'] = get_class($e) . ': ' . touchPath($e->getMessage());
    } finally {
        ob_end_clean();
        set_time_limit(0);
    }
    $after = touchScalars($recv);
    $changed = [];
    foreach ($after as $k => $v) if (!array_key_exists($k, $before) || $before[$k] !== $v) $changed[$k] = touchValue($v);
    if ($changed) { ksort($changed, SORT_STRING); $entry['p'] = $changed; }
    $w = $tape->takeWrites();
    if ($w) $entry['w'] = count($w);
    $touched = isset($entry['e']) ? null : ['args' => $kinds, 'return' => touchKind($r ?? null)];
    return [$entry, $touched];
}

if ($workerIdx !== false) {
    // internal: --worker <file> <start> [filters...]; one line per target: "S <i>" before it, "R <json>" after
    $file = $args[$workerIdx + 1];
    $start = (int)$args[$workerIdx + 2];
    $carriers = touchCarriers();
    foreach ($all[$file] as $i => $t) {
        if ($i < $start || !touchSelected($file, $t)) continue;
        fwrite(STDOUT, "S $i\n");
        [$entry, $touched] = touchRun($t, $carriers);
        fwrite(STDOUT, 'R ' . json_encode(['i' => $i, 'entry' => $entry, 'touched' => $touched],
            JSON_PRESERVE_ZERO_FRACTION | JSON_UNESCAPED_SLASHES | JSON_PARTIAL_OUTPUT_ON_ERROR | JSON_INVALID_UTF8_SUBSTITUTE) . "\n");
        unset($entry, $touched);
        gc_collect_cycles();
    }
    exit(0);
}

function touchSelected(string $file, array $t): bool
{
    global $filters;
    if (!$filters) return true;
    foreach ($filters as $f) if (stripos("$file {$t['m']}", $f) !== false) return true;
    return false;
}

/* ------------------------------------------------------------------ parent */

$t0 = microtime(true);
$queue = [];
foreach ($all as $file => $list) {
    if (array_filter($list, fn($t) => touchSelected($file, $t))) $queue[] = [$file, 0];
}
usort($queue, fn($a, $b) => count($all[$b[0]]) <=> count($all[$a[0]])); // biggest first
$results = []; $touched = []; $running = [];
while ($queue || $running) {
    while ($queue && count($running) < $jobs) {
        [$file, $start] = array_shift($queue);
        $cmd = array_merge([PHP_BINARY, '-d', 'memory_limit=1G', __FILE__, '--worker', $file, (string)$start], $filters);
        $p = proc_open($cmd, [1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes, null, null);
        stream_set_blocking($pipes[2], false);
        $running[] = ['p' => $p, 'out' => $pipes[1], 'err' => $pipes[2], 'file' => $file, 'cur' => null, 'errText' => ''];
    }
    $read = array_map(fn($r) => $r['out'], $running);
    $w = $e = null;
    if (stream_select($read, $w, $e, 1) === false) break;
    foreach ($running as $k => &$r) {
        $r['errText'] .= (string)stream_get_contents($r['err']);
        if (!in_array($r['out'], $read, true)) continue;
        $line = fgets($r['out']);
        if ($line === false) {
            if (!feof($r['out'])) continue;
            $r['errText'] .= (string)stream_get_contents($r['err']);
            $code = proc_close($r['p']);
            if ($r['cur'] === null && $code !== 0) echo "worker {$r['file']} exited $code: " . substr($r['errText'], 0, 1000) . "\n";
            if ($r['cur'] !== null) { // the process died inside a target: store it, go on after it in a new process
                $t = $all[$r['file']][$r['cur']];
                $msg = trim(preg_replace('/^PHP /m', '', $r['errText']));
                preg_match('/(Fatal error|Maximum execution time|Allowed memory)[^\n]*/', $msg, $mm);
                $results[$r['file']][$t['m']] = ['fatal' => touchPath($mm[0] ?? ($msg !== '' ? substr($msg, -300) : 'process died'))];
                $queue[] = [$r['file'], $r['cur'] + 1];
            }
            unset($running[$k]);
            continue;
        }
        if (str_starts_with($line, 'S ')) { $r['cur'] = (int)substr($line, 2); $r['errText'] = ''; continue; }
        if (str_starts_with($line, 'R ')) {
            $res = json_decode(substr($line, 2), true, 4096, JSON_BIGINT_AS_STRING);
            $t = $all[$r['file']][$res['i']];
            $results[$r['file']][$t['m']] = $res['entry'];
            if ($res['touched'] !== null) $touched[$t['m']] = $res['touched'];
            $r['cur'] = null;
        }
    }
    unset($r);
    $running = array_values($running);
}

/* per source directory one fixture: "<file> <Class::method>" => entry */
$groups = [];
foreach ($results as $file => $list) {
    foreach ($list as $m => $entry) $groups[dirname($file)]["$file $m"] = $entry;
}
/* Differences on the typed tree that come from the made-up arguments, not from the code (a type the real callers
   satisfy rejects the made-up value): "<file> <Class::method>" => ['entry' => what the typed tree gives, 'why' => ...]. */
$accepted = is_file("$fixtureDir/accepted.json") ? json_decode(file_get_contents("$fixtureDir/accepted.json"), true, 512, JSON_BIGINT_AS_STRING) : [];
$strict = in_array('--strict', $args, true);
$bad = 0; $shown = 0; $changedErrors = 0; $count = 0; $threw = 0; $fatal = 0; $bytes = 0;
ksort($groups, SORT_STRING);
foreach ($groups as $dir => $actual) {
    ksort($actual, SORT_STRING);
    $fx = "$fixtureDir/" . str_replace('/', '_', $dir === '.' ? '_root' : $dir) . '.json.gz';
    $expected = is_file($fx) ? snapshotReadJson($fx) : [];
    foreach ($actual as $k => $entry) {
        $count++;
        if (isset($entry['e']) || isset($entry['game']) || isset($entry['receiver'])) $threw++;
        if (isset($entry['fatal'])) $fatal++;
        if ($update) continue;
        $exp = $expected[$k] ?? null;
        if ($exp === null) { $bad++; if ($shown++ < 20 || $verbose) echo "FAIL $k: no snapshot (run with --update)\n"; continue; }
        if ($exp !== $entry && isset($accepted[$k]) && $accepted[$k]['entry'] === $entry) continue;
        if ($exp !== $entry) {
            $threwBefore = isset($exp['e']) || isset($exp['fatal']) || isset($exp['game']) || isset($exp['receiver']);
            $threwNow = isset($entry['e']) || isset($entry['fatal']) || isset($entry['game']) || isset($entry['receiver']);
            // both threw (a made-up argument rejected, now with another message, e.g. a TypeError at a typed parameter): counted, not a failure
            if ($threwBefore && $threwNow && !$strict && !isset($entry['p']) && !isset($exp['p'])) { $changedErrors++; continue; }
            $bad++;
            $regression = !$threwBefore && $threwNow;
            if ($shown++ < 20 || $verbose) {
                echo ($regression ? 'REGRESSION ' : 'FAIL ') . "$k\n    expected " . json_encode($exp, JSON_PRESERVE_ZERO_FRACTION | JSON_UNESCAPED_SLASHES)
                    . "\n    actual   " . json_encode($entry, JSON_PRESERVE_ZERO_FRACTION | JSON_UNESCAPED_SLASHES) . "\n";
            }
        }
    }
    if ($update) {
        $merged = $filters ? array_merge($expected, $actual) : $actual;
        ksort($merged, SORT_STRING);
        snapshotWriteJson($fx, $merged, false);
    }
}
if ($update) {
    $tf = "$fixtureDir/touched.json.gz";
    $old = ($filters && is_file($tf)) ? snapshotReadJson($tf) : [];
    $merged = array_merge($old, $touched);
    ksort($merged, SORT_STRING);
    snapshotWriteJson($tf, $merged, false);
}
foreach (glob("$fixtureDir/*.json.gz") as $f) $bytes += filesize($f);
printf("%d targets touched (%d threw, %d fatal), %d with another error than recorded, %s, fixtures %.0f KB, %.1f s\n", $count, $threw, $fatal, $changedErrors,
    $update ? 'snapshots written' : ($bad ? "$bad differ" : 'all match'), $bytes / 1024, microtime(true) - $t0);
exit($bad ? 1 : 0);
