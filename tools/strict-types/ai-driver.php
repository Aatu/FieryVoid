<?php
/* Collect-only driver for the CPU opponent's deciders (source/server/ai): evidence for the type recorder, not a test.
 * The replay suites never run the deciders (a recorded game replays the orders they made), so this runs them again
 * over the recorded games: for every submit step it loads the game as that player (DBManager::getTacGamedata over
 * the step's own tape, answered by lookup: each statement gets the next tape answer with the same SQL and values,
 * an unknown SELECT nothing, a write is dropped) and plays the phase's decider as record.php did, Dice seeded.
 * No database, no snapshot, no comparison: a decider that throws is reported and the run goes on.
 *
 *   php tools/strict-types/ai-driver.php [game ...]        every submit step (each in its own process)
 *   php tools/strict-types/ai-driver.php --step <game> <i> one step
 *
 * Run from the repository root (collect.sh runs it in the instrumented copy).
 */
$root = getcwd();
$snap = "$root/tests/server/snapshot";
$args = array_slice($argv, 1);

if (($args[0] ?? null) !== '--step') {
    $names = $args ?: array_map(fn($f) => basename(dirname($f)), glob("$snap/games/*/steps.json"));
    $n = 0; $bad = 0;
    foreach ($names as $name) {
        $steps = json_decode(file_get_contents("$snap/games/$name/steps.json"), true);
        foreach ($steps as $i => $step) {
            if ($step['do'] !== 'submit') continue;
            $out = shell_exec(sprintf('php -d memory_limit=-1 -d apc.enable_cli=1 %s --step %s %d 2>&1',
                escapeshellarg(__FILE__), escapeshellarg($name), $i));
            $n++;
            if (trim((string)$out) !== 'ok') { $bad++; echo "$name:$i " . trim((string)$out) . "\n"; }
        }
    }
    echo "ai-driver: $n decisions, $bad not ok\n";
    exit(0);
}

[, $name, $index] = $args;
$index = (int)$index;
require_once "$snap/bootstrap.php";

/* Lookup tape: answers by SQL and values, in recorded order per statement, not by position. */
class LookupTape extends Tape
{
    private $byKey = [];
    public function __construct(array $events)
    {
        parent::__construct('replay');
        foreach ($events as $e) $this->byKey[$e['kind'] . "\0" . $e['sql'] . "\0" . json_encode($e['params'])][] = $e;
    }
    public function next($kind, $sql, array $params, callable $live)
    {
        $sql = self::normaliseSql($sql);
        $params = self::paramsAsStrings($params);
        $key = "$kind\0$sql\0" . json_encode($params);
        if (!empty($this->byKey[$key])) {
            $e = count($this->byKey[$key]) > 1 ? array_shift($this->byKey[$key]) : $this->byKey[$key][0];
            return $e;
        }
        return ['ok' => true, 'insert_id' => 0, 'affected_rows' => 0, 'rows' => []];
    }
}

$dir = snapshotGameDir($name);
$scenario = snapshotReadJson("$dir/scenario.json");
$step = snapshotReadJson("$dir/steps.json")[$index];
$tape = new LookupTape(snapshotReadJson(sprintf('%s/tape/%03d.json.gz', $dir, $index)));
Manager::setDBManager(snapshotDBManager(new TapeConnection($tape)));
snapshotSeed($scenario['seed'] * 1000 + $index);

$p = (int)$step['userid'];
try {
    $gd = Manager::getDBManager()->getTacGamedata($p, (int)$scenario['gameid']);
    if (!$gd) { echo "no gamedata\n"; exit(0); }
    $seat = ['playerid' => $p, 'cpu' => ['level' => $scenario['level'] ?? 'normal', 'seed' => 1]];
    Posture::$mustShoot = [];
    BaseDefence::$roles = [];
    BaseDefence::reset();
    TacticalAI::owes($gd, $p);
    $phase = (int)$gd->phase;
    if ($phase == -1) $entries = DeployDecider::orders($gd, $p, $seat);
    else if ($phase == 1) $entries = TacticalAI::initialOrders($gd, $p, $seat);
    else if ($phase == 2) $entries = MoveDecider::orders($gd, $p, $seat, [], null);
    else if ($phase == 5) $entries = TacticalAI::preFiring($gd, $p, $seat);
    else if ($phase == 3) $entries = FireDecider::orders($gd, $p, $seat);
    else $entries = null;
    $fallback = AIFallback::orders($gd, $p);
    if ($entries !== null) AIOrderBuilder::build($entries);
    AIOrderBuilder::build($fallback);
    /* Initial Orders of a game recorded below Hard: once more at Hard, over a fresh load (the deciders change the ships), so the
       Hard-only power plans run too - PowerDecider's weapon boosts (BoostDecider::weaponOptions / refresh: the Brakiri game's
       Gravitic Bolts and Pulsars) */
    if ($phase == 1 && ($scenario['level'] ?? 'normal') !== 'hard') {
        snapshotSeed($scenario['seed'] * 1000 + $index);
        $tape = new LookupTape(snapshotReadJson(sprintf('%s/tape/%03d.json.gz', $dir, $index)));
        Manager::setDBManager(snapshotDBManager(new TapeConnection($tape)));
        $gd = Manager::getDBManager()->getTacGamedata($p, (int)$scenario['gameid']);
        $seat = ['playerid' => $p, 'cpu' => ['level' => 'hard', 'seed' => 1]];
        Posture::$mustShoot = [];
        BaseDefence::$roles = [];
        BaseDefence::reset();
        TacticalAI::owes($gd, $p);
        AIOrderBuilder::build(TacticalAI::initialOrders($gd, $p, $seat));
    }
    echo "ok\n";
} catch (Throwable $e) {
    echo "threw " . get_class($e) . ': ' . $e->getMessage() . ' (' . basename($e->getFile()) . ':' . $e->getLine() . ")\n";
}
