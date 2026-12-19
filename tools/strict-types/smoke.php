<?php
/**
 * Strict-types SMOKE TEST: plays AI-vs-AI games on the local MySQL through the server's own code and catches every PHP
 * error and exception (crash-hunting; nothing is recorded or compared). Creates NEW games named "smoke-<run>-<n> ...";
 * they are left in the database.
 *
 *   php tools/strict-types/smoke.php game <n> <outdir> [run]   play game number <n>, write <outdir>/<n>.json
 *   php tools/strict-types/smoke.php report <outdir>           group the errors of every game in <outdir>
 *   sh tools/strict-types/smoke.sh <first> <count> [jobs] [outdir]   many games in parallel, then the report
 *
 * Per game <n> (deterministic for n): two factions rotated through every static/json catalogue (FleetComposer's fleet,
 * else a random pick of the catalogue's combat units), points, map rules (nebula, asteroids, EM storm, moons, gravity
 * well, dust, terrain drift, simultaneous movement, desperate), deciders' level, officers / enhancements on some units,
 * and every 3rd game a real CPU seat in slot 2 (autoComposeCpuSlot, played by AIDriver::run as gamedata.php does).
 * Players 3 and 4 (local test accounts). The lobby buy, deployment, then turns until Initial Orders of turn 1+T (T 4-6)
 * or the game ends.
 *
 * Caught: every Throwable out of a Manager call or a decider, every {"error": ...} reply, and every Debug::error log
 * line (FV_DEBUG on error_log, with the trace) - warnings are ErrorExceptions (Manager's error handler).
 * FV_SNAPSHOT_ROOT=tools/strict-types/base runs the same game on the pre-typing tree (to classify a failure).
 */
require_once __DIR__ . '/../../tests/server/snapshot/bootstrap.php';
ini_set('memory_limit', '-1');
//the checkout's source/server/varconfig.php is not the container's (docker/php/varconfig.php): turn the CPU opponent on as there
$GLOBALS['feature_flags'] = ['cpuOpponent' => true, 'autoDeploy' => true];

$mode = $argv[1] ?? '';
if ($mode === 'report') { smokeReport($argv[2]); exit(0); }
if ($mode !== 'game' || !isset($argv[3])) { fwrite(STDERR, "usage: smoke.php game <n> <outdir> [run] | report <outdir>\n"); exit(2); }
$n = (int)$argv[2];
$smokeT0 = microtime(true);
$outdir = $argv[3];
$run = $argv[4] ?? date('md');
if (!is_dir($outdir)) { try { mkdir($outdir, 0777, true); } catch (Throwable $e) {} }
$errlog = "$outdir/$n.log";
if (is_file($errlog)) unlink($errlog);
ini_set('log_errors', '1');
ini_set('error_log', $errlog);

$P1 = 3; $P2 = 4;
$rng = new \Random\Randomizer(new \Random\Engine\Mt19937($n * 7919 + 13));
$pick = fn(array $a) => $a[$rng->getInt(0, count($a) - 1)];

$factions = smokeFactions();
$fa = $factions[($n * 2) % count($factions)];
$fb = $factions[($n * 2 + 1 + intdiv($n, count($factions))) % count($factions)];
$points = $pick([1000, 1500, 2000, 2500, 3000]);
$level = AIConfig::LEVELS[$n % 3];
$turns = 4 + $n % 3;
$cpuSeat = ($n % 3 == 2) && in_array($fb, AIConfig::READY_FACTIONS, true) && !in_array($fb, AIConfig::NEVER_COMPOSED_FACTIONS, true);
$enh = ($n % 2 == 1);
$rules = smokeRules($n, $rng);

$result = ['n' => $n, 'factions' => [$fa, $fb], 'points' => $points, 'level' => $level, 'cpuSeat' => $cpuSeat, 'enh' => $enh,
    'rules' => $rules, 'root' => SNAPSHOT_ROOT, 'errors' => [], 'turnReached' => null, 'status' => null, 'units' => []];
$ctx = ['turn' => 0, 'phase' => 'create'];
$errors = [];
function smokeErr($where, $e, $extra = [])
{
    global $errors, $ctx;
    if ($e instanceof Throwable) {
        $errors[] = ['where' => $where, 'turn' => $ctx['turn'], 'phase' => $ctx['phase'], 'class' => get_class($e), 'message' => $e->getMessage(),
            'at' => smokeRel($e->getFile()) . ':' . $e->getLine(), 'trace' => smokeRel($e->getTraceAsString())] + $extra;
    } else {
        $errors[] = ['where' => $where, 'turn' => $ctx['turn'], 'phase' => $ctx['phase'], 'class' => 'reply', 'message' => (string)$e, 'at' => '', 'trace' => ''] + $extra;
    }
}
function smokeRel($s) { return str_replace([SNAPSHOT_ROOT . '/', '/usr/src/current/'], '', $s); }
function smokeReply($where, $reply)
{
    if (!is_string($reply)) return;
    if (strlen($reply) < 4000 && strpos($reply, '"error"') !== false) {
        $d = json_decode($reply, true);
        smokeErr($where, 'error reply: ' . (is_array($d) && isset($d['error']) ? (is_string($d['error']) ? $d['error'] : json_encode($d['error'])) : substr($reply, 0, 300)));
    }
}

$real = snapshotRealConnection();
$db = snapshotDBManager($real);
Manager::setDBManager($db);

try {
    $fleetA = smokeFleet($fa, $points, $n * 2 + 1, $P1, 1, 1, $enh, $rng);
    $fleetB = $cpuSeat ? null : smokeFleet($fb, $points, $n * 2 + 2, $P2, 2, 2, $enh, $rng);
    $result['units'] = [array_column($fleetA, 'phpclass'), $fleetB ? array_column($fleetB, 'phpclass') : 'cpu-composed'];

    $slot = fn($id, $x) => ['id' => $id, 'team' => $id, 'name' => "Team $id", 'points' => $points, 'depx' => $x, 'depy' => 0,
        'depwidth' => 5, 'depheight' => 10, 'depavailable' => 1];
    $slots = [$slot(1, -12), $slot(2, 12)];
    // batch 33: the human slots' limit covers the random catalogue picks (the first pick is taken at any price; the
    // largest refused fleet was 45,750): 'Fleet too expensive' kept 8-12 of 48 games in the lobby. The fleets are still
    // built for $points; the CPU slot keeps $points (autoComposeCpuSlot composes to the slot's limit).
    foreach ($slots as &$sl) $sl['points'] = 50000; unset($sl);
    if ($cpuSeat) { $slots[1]['cpu'] = true; $slots[1]['cpuLevel'] = $level; $slots[1]['points'] = $points; }
    $name = substr("smoke-$run-$n $fa vs $fb", 0, 100);
    $data = ['gamename' => $name, 'background' => 'bg1.jpg', 'gamespace' => '42x30', 'description' => 'strict-types smoke test',
        'slots' => $slots, 'rules' => $rules];
    $gameid = Manager::createGame($P1, json_encode($data));
    $result['gameid'] = (int)$gameid;
    if (!$cpuSeat) Manager::takeSlot($P2, $gameid, 2);
    $players = $cpuSeat ? [$P1] : [$P1, $P2];

    //the lobby buy
    $ctx['phase'] = 'buy';
    if ($cpuSeat) {
        $r = Manager::autoComposeCpuSlot($gameid, $P1, 0, -2, -1, 2, $fb);
        smokeReply('autoComposeCpuSlot', $r);
    }
    foreach ([[$P1, $fleetA], [$P2, $fleetB]] as [$p, $fleet]) {
        if ($fleet === null) continue;
        $gd = $db->getTacGamedata($p, $gameid);
        $r = Manager::submitTacGamedata((int)$gameid, $p, (int)$gd->turn, (int)$gd->phase, $gd->activeship,
            json_encode($fleet, JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION), '', 0);
        if (strpos($r, 'Fleet refused') !== false) { //the composer's or the picker's fleet broke a lobby rule: buy it plain, the first unit only if need be
            $result['refused'][] = $r;
            foreach ($fleet as &$u) { $u['enhancementOptions'] = []; $u['pointCostEnh'] = 0; } unset($u);
            $r = Manager::submitTacGamedata((int)$gameid, $p, (int)$gd->turn, (int)$gd->phase, $gd->activeship, json_encode($fleet, JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION), '', 0);
            if (strpos($r, 'Fleet refused') !== false) { $result['refused'][] = $r;
                $r = Manager::submitTacGamedata((int)$gameid, $p, (int)$gd->turn, (int)$gd->phase, $gd->activeship, json_encode([$fleet[0]], JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION), '', 0); }
        }
        if (strpos($r, 'Fleet refused') !== false) $result['refused'][] = $r; else smokeReply("buy p$p", $r);
        unset($gd);
    }
    smokePoll($gameid, $players, $cpuSeat);

    $sameState = 0;
    for ($guard = 0; $guard < 400; $guard++) {
        $game = $db->getGameRowLight($gameid);
        $ctx['turn'] = (int)$game['turn']; $ctx['phase'] = (int)$game['phase'];
        $result['turnReached'] = (int)$game['turn']; $result['status'] = $game['status'];
        if ($game['status'] !== 'ACTIVE') break;
        if ((int)$game['turn'] > $turns && (int)$game['phase'] == 1) break;

        $owing = null; $gd = null;
        foreach ($players as $p) {
            $gd = $db->getTacGamedata($p, $gameid);
            if (TacticalAI::owes($gd, $p)) { $owing = $p; break; }
            $gd = null;
        }
        if ($owing !== null) {
            $turn = (int)$gd->turn; $phase = (int)$gd->phase; $activeship = $gd->activeship;
            $entries = smokeDecide($gd, $owing, $level, $n);
            unset($gd);
            try {
                $r = Manager::submitTacGamedata((int)$gameid, $owing, $turn, $phase, $activeship,
                    json_encode($entries, JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION), '', 0);
                smokeReply("submit p$owing", $r);
            } catch (Throwable $e) { smokeErr("submit p$owing", $e); }
        }
        $before = $db->getGameRowLight($gameid);
        smokePoll($gameid, $players, $cpuSeat);
        $after = $db->getGameRowLight($gameid);
        if ($owing === null && $before == $after) { smokeErr('loop', 'stuck: nobody owes and the polls did not move the game'); break; }
        if ($before == $after && count($errors) > 0 && ++$sameState >= 4) { smokeErr('loop', 'stuck: the game did not move in 4 rounds (errors above)'); break; }
        if ($before != $after) $sameState = 0;
    }
} catch (Throwable $e) {
    smokeErr('top', $e);
}

//coverage runs (tools/coverage): the fleets as the game holds them, per player: ship class, faction and its system classes
if (getenv('FV_COV_DIR') && isset($gameid)) {
    foreach ([$P1, $P2] as $p) {
        try {
            $gd = $db->getTacGamedata($p, $gameid);
            foreach ($gd->ships as $ship) {
                $sys = [];
                foreach ($ship->systems as $s) {
                    $sys[] = get_class($s);
                    if (!empty($s->systems)) foreach ($s->systems as $sub) $sys[] = get_class($sub);
                }
                $result['fleet'][] = ['player' => (int)$ship->userid, 'faction' => $ship->faction, 'phpclass' => $ship->phpclass, 'systems' => $sys];
            }
            break; //one player's view holds both fleets
        } catch (Throwable $e) { smokeErr('fleet', $e); }
    }
}
$result['seconds'] = round(microtime(true) - $smokeT0, 1);

//Debug::error lines (FV_DEBUG ... EXCEPTION ... TRACE ...)
if (is_file($errlog)) {
    foreach (file($errlog) as $line) {
        if (strpos($line, 'OrderAudit[') !== false) continue; //the order audit's own notes, not errors
        if (strpos($line, 'FV_DEBUG') === false) { if (trim($line) !== '') $errors[] = ['where' => 'error_log', 'turn' => null, 'phase' => null, 'class' => 'log', 'message' => smokeRel(trim($line)), 'at' => '', 'trace' => '']; continue; }
        if (strpos($line, 'Fleet refused') !== false) continue; //a refused smoke fleet (kept in 'refused'), retried plain
        if (!preg_match('/EXCEPTION: (\S+)\s+MESSAGE: (.*?)\s+CODE: .*?FILE: (\S+) \((\d+)\)\s+TRACE: (.*)$/', $line, $m)) {
            $errors[] = ['where' => 'Debug', 'turn' => null, 'phase' => null, 'class' => 'log', 'message' => smokeRel(trim($line)), 'at' => '', 'trace' => ''];
            continue;
        }
        $errors[] = ['where' => 'Debug::error', 'turn' => null, 'phase' => null, 'class' => $m[1], 'message' => $m[2],
            'at' => smokeRel($m[3]) . ':' . $m[4], 'trace' => smokeRel(trim($m[5]))];
    }
}
$result['errors'] = $errors;
file_put_contents("$outdir/$n.json", json_encode($result, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE));
printf("game %d (%s) %s vs %s: turn %s %s, %d errors\n", $n, $result['gameid'] ?? '-', $fa, $fb, $result['turnReached'] ?? '-', $result['status'] ?? '-', count($errors));

function smokePoll($gameid, array $players, bool $cpuSeat)
{
    foreach ($players as $p) {
        try {
            $r = Manager::getTacGamedataJSON((int)$gameid, $p, 0, 0, [], true);
            smokeReply("poll p$p", $r);
        } catch (Throwable $e) { smokeErr("poll p$p", $e); }
        if ($cpuSeat) {
            try { AIDriver::run((int)$gameid, 60); } catch (Throwable $e) { smokeErr('AIDriver::run', $e); }
        }
    }
}

function smokeDecide(TacGamedata $gd, $p, $level, $n)
{
    $seat = ['playerid' => $p, 'cpu' => ['level' => $level, 'seed' => $n]];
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
        smokeErr("decider p$p", $e);
    }
    if ($entries === null) {
        try { $entries = AIFallback::orders($gd, $p); } catch (Throwable $e) { smokeErr("fallback p$p", $e); $entries = []; }
    }
    return $entries;
}

/* Every faction with a catalogue, Ready (CPU) factions first so they come round most. */
function smokeFactions()
{
    $all = [];
    foreach (glob(dirname(__DIR__, 2) . '/source/public/static/json/*.json') as $f) {
        $name = basename($f, '.json');
        if (in_array($name, ['Terrain', 'Civilians', 'Custom Ships', 'Earth Alliance (defenses)'], true)) continue;
        $all[] = $name;
    }
    sort($all);
    return $all;
}

function smokeRules($n, $rng)
{
    $r = [];
    switch ($n % 8) {
        case 0: break;
        case 1: $r['nebula'] = 1; $r['gravityWell'] = 1 + $n % 3; break;
        case 2: $r['asteroids'] = 3 + $n % 4; $r['emStorm'] = 1; break;
        case 3: $r['moons'] = ['small' => 1, 'medium' => 1, 'large' => $n % 2]; break;
        case 4: $r['dustAndMeteors'] = ['dust' => 2, 'meteors' => 2]; $r['terrainDrift'] = ['asteroids' => 1, 'meteors' => 1]; $r['asteroids'] = 3; break;
        case 5: $r['initiativeCategories'] = 3; $r['desperate'] = -1; break;
        case 6: $r['dustZone'] = ['coverage' => 25]; $r['gravityWell'] = 2; $r['friendlyFire'] = 1; break;
        case 7: $r['emStorm'] = 1; $r['nebula'] = 1; $r['moons'] = ['small' => 2]; break;
    }
    return $r;
}

/* Lobby entries for $faction within $points: FleetComposer's (as for a human slot), else random combat units of the catalogue.
   With $enh, an officer and an enhancement on some ships (numberTaken set in the catalogue's own enhancementOptions). */
function smokeFleet($faction, $points, $seed, $userid, $slot, $team, $enh, $rng)
{
    $units = [];
    try {
        $c = FleetComposer::compose($faction, $enh ? (int)($points * 0.8) : $points, null, $seed, ['cpu' => false]);
        if (count($c['units']) > 0) $units = $c['units'];
    } catch (Throwable $e) { /* no composable fleet: pick by hand */ }
    $cat = json_decode(file_get_contents(dirname(__DIR__, 2) . '/source/public/static/json/' . $faction . '.json'), true)[$faction] ?? [];
    if (!$units) {
        $cands = [];
        foreach ($cat as $s) {
            if (empty($s['phpclass']) || !class_exists($s['phpclass']) || empty($s['isCombatUnit']) || !empty($s['mine']) || !empty($s['osat'])) continue;
            if ((int)($s['pointCost'] ?? 0) <= 0) continue;
            $cands[] = $s;
        }
        $left = $enh ? (int)($points * 0.8) : $points;
        for ($i = 0; $i < 30 && $cands && $left > 0; $i++) {
            $s = $cands[$rng->getInt(0, count($cands) - 1)];
            $flight = !empty($s['flight']);
            $max = (int)($s['maxFlightSize'] ?? 0) ?: (((int)($s['jinkinglimit'] ?? 0) > 9) ? 12 : 9);
            $size = $flight ? min(6, $max) : null;
            $cost = (int)$s['pointCost'] * ($flight ? $size : 1);
            if ($cost > $left && $units) continue;
            $units[] = ['phpclass' => $s['phpclass'], 'name' => $s['name'] ?? $s['phpclass'], 'flightSize' => $size, 'ordnance' => null];
            $left -= $cost;
        }
    }
    $entries = [];
    foreach ($units as $i => $u) {
        $e = ['id' => -($i + 1), 'phpclass' => $u['phpclass'], 'userid' => $userid, 'name' => $u['name'] . ' ' . ($i + 1),
            'slot' => $slot, 'team' => $team, 'pointCostEnh' => 0, 'pointCostEnh2' => 0,
            'movement' => [], 'EW' => [], 'enhancementOptions' => [], 'systems' => []];
        if ($u['flightSize'] !== null) $e['flightSize'] = $u['flightSize'];
        if (isset($u['ordnance']) && $u['ordnance'] !== null) $e = array_merge($e, FleetComposer::entryExtras($u));
        if ($enh && empty($e['enhancementOptions']) && $i % 2 == 0) {
            foreach ($cat as $s) {
                if (($s['phpclass'] ?? '') !== $u['phpclass'] || empty($s['enhancementOptions'])) continue;
                $opts = $s['enhancementOptions'];
                $offs = []; $plain = [];
                foreach ($opts as $k => $o) {
                    if (count($o) > 7 || !empty($o[6]) || stripos($o[1], 'Ram') !== false) continue; //choice lists, drawbacks and ramming prows left alone
                    if (strpos($o[0], 'OFF_') === 0) $offs[] = $k; else if (strpos($o[0], 'AMMO') === false) $plain[] = $k;
                }
                $cost = 0;
                foreach (array_filter([$offs ? $offs[$rng->getInt(0, count($offs) - 1)] : null, $plain ? $plain[$rng->getInt(0, count($plain) - 1)] : null], fn($x) => $x !== null) as $k) {
                    $opts[$k][2] = 1;
                    $cost += (int)$opts[$k][4];
                }
                $e['enhancementOptions'] = $opts;
                $e['pointCostEnh'] = $cost;
                break;
            }
        }
        $entries[] = $e;
    }
    return $entries;
}

function smokeReport($outdir)
{
    $groups = []; $games = 0; $factions = []; $turns = []; $statuses = [];
    foreach (glob("$outdir/*.json") as $f) {
        $r = json_decode(file_get_contents($f), true);
        if (!$r) continue;
        $games++;
        foreach ($r['factions'] as $fa) $factions[$fa] = true;
        $turns[] = (int)$r['turnReached'];
        $statuses[$r['status'] ?? '-'] = ($statuses[$r['status'] ?? '-'] ?? 0) + 1;
        foreach ($r['errors'] as $e) {
            $msg = preg_replace('/\d{3,}/', 'N', $e['message']);
            $key = $e['class'] . ' | ' . $e['at'] . ' | ' . substr($msg, 0, 200);
            if (!isset($groups[$key])) $groups[$key] = ['count' => 0, 'games' => [], 'first' => $e + ['n' => $r['n'], 'gameid' => $r['gameid'] ?? null]];
            $groups[$key]['count']++;
            $groups[$key]['games'][$r['n']] = $r['gameid'] ?? null;
        }
    }
    printf("%d games, %d factions, turns reached: avg %.1f, max %d; status %s\n", $games, count($factions),
        $turns ? array_sum($turns) / count($turns) : 0, $turns ? max($turns) : 0, json_encode($statuses));
    uasort($groups, fn($a, $b) => $b['count'] <=> $a['count']);
    foreach ($groups as $key => $g) {
        printf("\n[%dx in %d games: %s] %s\n", $g['count'], count($g['games']), implode(',', array_slice(array_keys($g['games']), 0, 12)), $key);
        printf("  first: game %s (id %s) turn %s phase %s where %s\n", $g['first']['n'], $g['first']['gameid'], $g['first']['turn'] ?? '-', $g['first']['phase'] ?? '-', $g['first']['where']);
        if ($g['first']['trace']) echo '  ' . substr(str_replace("\n", "\n  ", $g['first']['trace']), 0, 1500) . "\n";
    }
}
