<?php
/**
 * Scripted in-memory scenarios: small game states built by hand (real ship classes, positions, the fire orders and
 * the criticals a game would have loaded), resolved by the server's own end-of-turn code and compared with the stored
 * snapshot (scenarios/<group>.json.gz). They reach rules the CPU smoke games and the other suites never do
 * (tools/coverage/COVERAGE.md): marines missions, boarding, the Grappling Claw, the Limpet Bore.
 *
 *   php tests/server/snapshot/scenarios.php                 compare every scenario
 *   php tests/server/snapshot/scenarios.php --update        rewrite the snapshots from the current code
 *   php tests/server/snapshot/scenarios.php <name> ...      only scenarios whose name contains one of these
 *   php tests/server/snapshot/scenarios.php -v              every difference, not only the first per scenario
 *
 * No database: as firing.php, the game is built as DBManager::getTacShips builds one (ships by class, slots, teams,
 * initiative, start/deploy movement, criticals put in through ShipSystem::setCritical with an array param as
 * getCriticalsForShips decodes it, attachments as the "Attached" notes give them, TacGamedata::onConstructed), and
 * then the Firing phase's resolution runs as FireGamePhase::advance runs it: Firing::prepareFiring,
 * Firing::automateIntercept, Firing::fireWeapons, Criticals::setCriticals (whose second pass calls each system's
 * criticalPhaseEffects: the marines missions, Limpet Bore, Grappling Claw marine exchange). Manager's DBManager is a
 * null connection (SELECTs empty, writes kept in the snapshot: updateAmmoInfo ...).
 *
 * Each scenario runs with several seeds (SCENARIO_SEEDS), so the mission tables' branches are reached by the dice
 * rather than by forcing a roll. The snapshot per seed: every fire order (the missions write theirs on the target's
 * RammingAttack), new damage, new or changed criticals (with param, turn, turnend), the state of every system that
 * has damage or criticals, each ship's attachments, marine counts and Marines / GrapplingClaw ammunition, the system
 * notes made, and the database writes.
 */
require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/scenarios/lib.php';
ini_set('memory_limit', '-1');

$args = array_slice($argv, 1);
$update = in_array('--update', $args, true);
$verbose = in_array('-v', $args, true);
$filters = array_values(array_filter($args, fn($a) => $a[0] !== '-'));
$fixtureDir = __DIR__ . '/scenarios';

$groups = [];
foreach (glob(__DIR__ . '/scenarios/[!_]*.php') as $file) {
    if (basename($file) === 'lib.php') continue;
    $groups[basename($file, '.php')] = require $file; // name => callable(int $seed): array
}
ksort($groups, SORT_STRING);

$t0 = microtime(true);
$bad = 0; $ran = 0; $errors = [];
foreach ($groups as $group => $scenarios) {
    $file = "$fixtureDir/$group.json.gz";
    $expected = is_file($file) ? snapshotReadJson($file) : [];
    $actual = [];
    foreach ($scenarios as $name => $build) {
        if ($filters && !array_filter($filters, fn($f) => stripos("$group/$name", $f) !== false)) continue;
        foreach (SCENARIO_SEEDS as $seed) {
            $r = scenarioRun($build, "$group/$name/$seed");
            $actual[$name][$seed] = $r;
            if (!empty($r['error'])) $errors[] = "$group/$name seed $seed: " . $r['error'];
            $ran++;
            gc_collect_cycles();
        }
    }
    if (!$actual) continue;
    $actual = json_decode(json_encode($actual, JSON_PRESERVE_ZERO_FRACTION | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PARTIAL_OUTPUT_ON_ERROR), true, 4096, JSON_BIGINT_AS_STRING);
    if ($update) {
        $merged = $filters ? array_merge($expected, $actual) : $actual;
        ksort($merged, SORT_STRING);
        snapshotWriteJson($file, $merged, false);
        continue;
    }
    foreach ($actual as $name => $bySeed) {
        foreach ($bySeed as $seed => $entry) {
            if (!isset($expected[$name][$seed])) { $bad++; echo "FAIL $group/$name seed $seed: no snapshot (run with --update)\n"; continue; }
            $d = scenarioDiff($expected[$name][$seed], $entry);
            if ($d !== null) { $bad++; echo "FAIL $group/$name seed $seed $d\n"; if (!$verbose) break; }
        }
    }
}
$bytes = 0;
foreach (glob("$fixtureDir/*.json.gz") as $f) $bytes += filesize($f);
printf("%d scenario runs, %d with an error, %s, fixtures %.0f KB, %.1f s\n", $ran, count($errors),
    $update ? 'snapshots written' : ($bad ? "$bad differ" : 'all match'), $bytes / 1024, microtime(true) - $t0);
foreach ($errors as $e) echo "  error $e\n";
exit($bad ? 1 : 0);
