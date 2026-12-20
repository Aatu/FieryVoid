<?php
/**
 * Records a game for the snapshot tests by PLAYING it on the local MySQL - this changes the game in the database:
 *
 *   php record.php <name> <gameid> [turns=1] [seed=1] [keep]
 *
 * Every player is played by the CPU opponent's deciders (the orders a client would post, made on the server): each
 * owing player submits, then every player polls. Each submission and each poll is one step, run by step.php in
 * record mode in its own process; the steps land in games/<name>/steps.json, their tapes and their expected
 * replies beside it. Stops when the game reaches Initial Orders of the turn <turns> after the one it started in.
 * FV_CPU_LEVEL: the deciders' level (default normal; hard also boosts power and interceptors).
 * <keep>: carry on a recording that stopped early, keeping its first <keep> steps (the game must be where they left it).
 * FV_LOBBY_FLEETS: a JSON file {userid: [lobby entries, as the lobby posts them]}; a game still in its LOBBY is then bought
 * first: each player's fleet is one submit step (the lobby's Ready, BuyingGamePhase::process), then every player polls.
 */
require_once __DIR__ . '/bootstrap.php';

[$self, $name, $gameid, $turns, $seed, $keep] = $argv + [null, null, null, 1, 1, null];
if (!$name || !$gameid) { fwrite(STDERR, "usage: php record.php <name> <gameid> [turns] [seed]\n"); exit(2); }
$gameid = (int)$gameid;
$dir = snapshotGameDir($name);
if ($keep === null && is_dir("$dir/tape")) { fwrite(STDERR, "$dir already holds a recording\n"); exit(2); }

$real = snapshotRealConnection();
$plain = snapshotDBManager($real);
Manager::setDBManager($plain);

$players = [];
foreach ($plain->getSlotsInGame($gameid) as $slot) $players[(int)$slot->playerid] = true;
$players = array_keys($players);
sort($players);

$steps = [];
if ($keep !== null) {
    $scenario = snapshotReadJson("$dir/scenario.json");
    $stopTurn = $scenario['from']['turn'] + (int)$turns;
    $steps = array_slice(snapshotReadJson("$dir/steps.json"), 0, (int)$keep);
} else {
$start = $plain->getTacGamedata($players[0], $gameid);
$stopTurn = (int)$start->turn + (int)$turns;
snapshotWriteJson("$dir/scenario.json", ['gameid' => $gameid, 'seed' => (int)$seed, 'players' => $players,
    'from' => ['turn' => (int)$start->turn, 'phase' => (int)$start->phase], 'level' => getenv('FV_CPU_LEVEL') ?: 'normal', 'recorded' => date('Y-m-d')]);
unset($start);
}
function runStep(array $step)
{
    global $steps, $name;
    $steps[] = $step;
    snapshotWriteJson(snapshotGameDir($name) . '/steps.json', $steps);
    $i = count($steps) - 1;
    $out = shell_exec(sprintf('php -d apc.enable_cli=1 %s %s %d record 2>&1', escapeshellarg(__DIR__ . '/step.php'), escapeshellarg($name), $i));
    printf("%03d %-6s %-4s %s", $i, $step['do'], $step['userid'], $out);
}

function decide(TacGamedata $gd, $p)
{
    $seat = ['playerid' => $p, 'cpu' => ['level' => getenv('FV_CPU_LEVEL') ?: 'normal', 'seed' => 1]];
    Posture::$mustShoot = [];
    BaseDefence::$roles = [];
    BaseDefence::reset();
    $phase = (int)$gd->phase;
    $entries = null;
    try {
        if ($phase == -1) $entries = DeployDecider::orders($gd, $p, $seat);
        else if ($phase == 1) $entries = TacticalAI::initialOrders($gd, $p, $seat);
        else if ($phase == 2) $entries = MoveDecider::orders($gd, $p, $seat, [], null);
        else if ($phase == 5) $entries = TacticalAI::preFiring($gd, $p, $seat);
        else if ($phase == 3) $entries = FireDecider::orders($gd, $p, $seat);
    } catch (Throwable $e) {
        echo "    decider threw, fallback: " . $e->getMessage() . "\n";
    }
    if ($entries === null) $entries = AIFallback::orders($gd, $p);
    return $entries;
}

for ($guard = 0; $guard < 300; $guard++) {
    $game = $plain->getGameRowLight($gameid);
    if ($game['status'] === 'LOBBY' && getenv('FV_LOBBY_FLEETS')) {
        $fleets = json_decode(file_get_contents(getenv('FV_LOBBY_FLEETS')), true);
        $bought = false;
        foreach ($players as $p) {
            $gd = $plain->getTacGamedata($p, $gameid);
            if ($gd->status !== 'LOBBY' || $gd->hasAlreadySubmitted($p) || empty($fleets[$p])) continue;
            runStep(['do' => 'submit', 'userid' => $p, 'turn' => (int)$gd->turn, 'phase' => (int)$gd->phase, 'activeship' => $gd->activeship,
                'status' => '', 'ships' => json_encode($fleets[$p], JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION)]);
            foreach ($players as $q) runStep(['do' => 'poll', 'userid' => $q]);
            $bought = true;
            unset($gd);
        }
        if (!$bought) { echo "lobby: nobody left to buy and the game did not start\n"; break; }
        continue;
    }
    if ($game['status'] !== 'ACTIVE') break;
    if ((int)$game['turn'] >= $stopTurn && (int)$game['phase'] == 1) break;

    $owing = null;
    foreach ($players as $p) {
        $gd = $plain->getTacGamedata($p, $gameid);
        if (TacticalAI::owes($gd, $p)) { $owing = $p; break; }
        unset($gd);
    }

    if ($owing !== null) {
        $turn = (int)$gd->turn; $phase = (int)$gd->phase; $activeship = $gd->activeship;
        $entries = decide($gd, $owing);
        unset($gd);
        runStep(['do' => 'submit', 'userid' => $owing, 'turn' => $turn, 'phase' => $phase, 'activeship' => $activeship,
            'status' => '', 'ships' => json_encode($entries, JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION)]);
    }
    $before = $plain->getGameRowLight($gameid);
    foreach ($players as $p) runStep(['do' => 'poll', 'userid' => $p]);
    $after = $plain->getGameRowLight($gameid);
    if ($owing === null && $before == $after) { echo "stuck: nobody owes and the polls did not move the game\n"; break; }
}
echo count($steps) . " steps\n";
