<?php
/**
 * Generated firing test: makes every weapon class some ship or flight class mounts fire, through the server's own
 * Firing phase resolution, and compares the outcome with the stored snapshot (firing/<weapon file>.json.gz).
 *
 *   php tests/server/snapshot/firing.php                 compare every weapon class
 *   php tests/server/snapshot/firing.php --update        rewrite the snapshots from the current code
 *   php tests/server/snapshot/firing.php <name> ...      only weapon classes whose name contains one of these
 *                                                        (case-insensitive); with --update only those entries change
 *   php tests/server/snapshot/firing.php --list          the weapon -> carrier table and the "not yet" list, no firing
 *
 * No database, client or web server: for each weapon class and each of its firing modes a two-ship game is built in
 * memory, as DBManager::getTacShips builds one (ships by class, slots and teams, start/deploy movement, OEW, fire
 * orders attached to the weapon, TacGamedata::onConstructed), and then the Firing phase's own steps run on it:
 * Firing::prepareFiring, Firing::fireWeapons, Criticals::setCriticals (FireGamePhase::advance minus the database
 * reads and writes around them). A Manager DBManager over a null connection (every SELECT empty, every write logged)
 * stands by for code that reaches for it.
 *
 * The carrier of a weapon is the class with the fewest systems (from the class snapshots, classes/*.json.gz but _shuttles) that
 * mounts it (a ship or flight rather than a mine when there is one); the target is an Omega (EA) at 2 hexes (1 when
 * the range is under 2), with the shooter turned so the target is in the weapon's arc and the highest initiative.
 * A ballistic mode is a 'ballistic' order; a hex-targeted mode fires at the target's hex, with a second Omega on the
 * next hex (the edge of an area). Dice are seeded per weapon, mode and attempt: a mode that does no damage is tried
 * with up to FIRING_ATTEMPTS seeds and the first that damages (or the last) is kept, with its attempt number.
 * Per mode the snapshot holds every fire order after resolution (to-hit, rolls, shots, notes), the damage entries,
 * the criticals, the state of each damaged system and any database writes. Two more passes follow (README): the same
 * weapons at a fighter flight (firing/vsFlight/) and combined fire of several guns (firing/combined/).
 */
require_once __DIR__ . '/bootstrap.php';
ini_set('memory_limit', '-1');

const FIRING_TARGET_SHIP = 'Omega';
const FIRING_ATTEMPTS = 4;
//weapons that need a particular kind of target: MassDriver hits only a speed 0 Enormous unit (MassDriver::calculateHitBase)
const FIRING_TARGET_OVERRIDES = ['MassDriver' => 'Explorer'];
const FIRING_TARGET_FLIGHT = 'AuroraStarfury'; //the second target, a common fighter flight (firing/vsFlight/)

$args = array_slice($argv, 1);
$update = in_array('--update', $args, true);
$listOnly = in_array('--list', $args, true);
$filters = array_values(array_filter($args, fn($a) => $a[0] !== '-'));
$fixtureDir = __DIR__ . '/firing';

/* Null database: what code that reaches Manager's DBManager during firing sees. SELECTs answer nothing, writes are
   kept (and become part of the snapshot, so a write that appears or goes shows). */
class FiringNullTape extends Tape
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

/* weapon class => [carrier class, number of systems], the smallest carrier, from the class snapshots */
function firingCarriers()
{
    $best = [];
    foreach (glob(__DIR__ . '/classes/[!_]*.json.gz') as $file) {
        foreach (snapshotReadJson($file)['classes'] ?? [] as $name => $entry) {
            if (!isset($entry['derived']['systems'])) continue;
            $systems = $entry['derived']['systems'];
            $n = count($systems);
            foreach ($systems as $s) {
                $cls = $s['class'] ?? null;
                if (!isset($s['modes'])) continue; //weapons only
                $best[$cls][$name] = $n;
            }
        }
    }
    ksort($best, SORT_STRING);
    foreach ($best as &$list) {
        uksort($list, fn($a, $b) => [$list[$a], $a] <=> [$list[$b], $b]);
    }
    unset($list);
    return $best; // weapon class => [carrier class => number of systems], smallest first
}

/* The class that mounts the most of a weapon class (a ship, not a flight), for combined fire: [class, count]. */
function firingMostMounted($weaponClass)
{
    static $counts = null;
    if ($counts === null) {
        $counts = [];
        foreach (glob(__DIR__ . '/classes/[!_]*.json.gz') as $file) {
            foreach (snapshotReadJson($file)['classes'] ?? [] as $name => $entry) {
                foreach ($entry['derived']['systems'] ?? [] as $s) {
                    if (isset($s['modes'])) $counts[$s['class'] ?? ''][$name] = ($counts[$s['class'] ?? ''][$name] ?? 0) + 1;
                }
            }
        }
    }
    $list = $counts[$weaponClass] ?? [];
    uksort($list, fn($a, $b) => [-$list[$a], $a] <=> [-$list[$b], $b]);
    foreach ($list as $c => $n) return [$c, $n];
    return null;
}

/* The family file of a weapon class: the weapons/ file autoload.php maps it to (lasers, particle ...). */
function firingFamilies()
{
    $out = [];
    $autoload = file_get_contents(SNAPSHOT_ROOT . '/source/autoload.php');
    preg_match_all("/'([a-z0-9_]+)' => '\\/server\\/model\\/(?:weapons|systems)\\/([A-Za-z0-9_]+)\\.php'/", $autoload, $m, PREG_SET_ORDER);
    foreach ($m as $x) $out[$x[1]] = $x[2];
    return $out;
}

/* Every weapon in a ship, a flight's craft weapons included, as [system, craft or null]. */
function firingWeaponsOf($ship)
{
    $out = [];
    foreach ($ship->systems as $sys) {
        if ($sys instanceof Fighter) {
            foreach ($sys->systems as $sub) if ($sub instanceof Weapon) $out[] = [$sub, $sys];
        } elseif ($sys instanceof Weapon) {
            $out[] = [$sys, null];
        }
    }
    return $out;
}

/* Why a weapon is left out of this test (for now), or null. Read from the built weapon. */
function firingNotYet(Weapon $w)
{
    if ($w instanceof ProximityLaserNew) return 'two orders (a Targeter hex order, then the laser shot from that hex)';
    if ($w instanceof Ammo || $w instanceof AmmoMagazine) return 'ammunition helper';
    return null;
}

function firingMove($id, $type, $x, $y, $facing, $turn)
{
    $m = new MovementOrder($id, $type, new OffsetCoordinate($x, $y), 0, 0, 0, $facing, $facing, 0, $turn, 0, 0);
    $m->setReqThrustJSON('[0,0,0,0,0]');
    $m->setAssThrustJSON('[]');
    return $m;
}

/* One weapon, one mode, fired once. Returns the snapshot entry. */
function firingRun($carrierClass, $weaponClass, $weaponIndex, $mode, $targetClass, $seedKey, $combine = false)
{
    $turn = 1;
    $gd = new TacGamedata(1, $turn, 3, -1, 1, 'firing test', 'ACTIVE', 0, '', 1, '', '-1x-1', '{}');
    $gd->slots = [
        1 => new PlayerSlot(1, 1, 1, 1, 3, 'shooter', 0, 0, 0, 'box', 0, 0, 0, 'shooter', 0, null),
        2 => new PlayerSlot(2, 2, 2, 1, 3, 'target', 0, 0, 0, 'box', 0, 0, 0, 'target', 0, null),
    ];
    $shooter = new $carrierClass(1, 1, 'shooter', 1);
    $target = new $targetClass(2, 2, 'target', 2);
    $shooter->team = 1;
    $target->team = 2;
    $ships = [$shooter, $target];
    //a hex-targeted mode fires at the target's hex; a second enemy stands next to it, at the edge of the area
    $probe = firingWeaponsOf($shooter)[$weaponIndex][0];
    $probe->changeFiringMode($mode);
    $hex = !empty($probe->hextarget);
    if ($hex) {
        $edge = new $targetClass(3, 2, 'edge', 2);
        $edge->team = 2;
        $ships[] = $edge;
    }
    foreach ($ships as $i => $ship) $ship->iniative = $ship->unmodifiedIniative = 10 * (count($ships) - $i); //as tac_iniative gives them: the shooter has the highest
    $gd->setShips($ships);
    foreach ($ships as $ship) {
        $ship->enhancementOptions[] = array('NONE', '-', 0, 0, 0, 0);
        Enhancements::addEnhancementSystems($ship);
    }

    [$weapon, $craft] = firingWeaponsOf($shooter)[$weaponIndex];
    $weapon->changeFiringMode($mode);
    $range = (float)$weapon->range;
    $distance = ($range > 0 && $range < 2) ? 1 : 2;

    //the shooter faces so the target (east of it) is in the weapon's arc: try each facing, keep the first that fits
    //(combining: the one that puts the most of the ship's guns of this class in arc, the weapon's own among them)
    $siblings = [];
    foreach (firingWeaponsOf($shooter) as $i => [$w2, $c2]) {
        if ($i !== $weaponIndex && $c2 === null && get_class($w2) === $weaponClass) $siblings[] = $w2;
    }
    $facing = null; $bestInArc = [];
    for ($f = 0; $f < 6 && ($facing === null || $combine); $f++) {
        $shooter->movement = [];
        $target->movement = [];
        $shooter->setMovement(firingMove(1, 'start', 0, 0, $f, 1));
        $shooter->setMovement(firingMove(2, 'deploy', 0, 0, $f, 1));
        $target->setMovement(firingMove(3, 'start', $distance, 0, 3, 1));
        $target->setMovement(firingMove(4, 'deploy', $distance, 0, 3, 1));
        if ($hex) {
            $edge->movement = [];
            $edge->setMovement(firingMove(5, 'start', $distance + 1, 0, 3, 1));
            $edge->setMovement(firingMove(6, 'deploy', $distance + 1, 0, 3, 1));
        }
        $bearing = $shooter->getBearingOnUnit($target);
        if (!mathlib::isInArc($bearing, $weapon->startArc, $weapon->endArc)) continue;
        $inArc = array_values(array_filter($siblings, fn($w2) => mathlib::isInArc($bearing, $w2->startArc, $w2->endArc)));
        if ($facing === null || count($inArc) > count($bestInArc)) { $facing = $f; $bestInArc = $inArc; }
    }
    if ($facing === null) return ['error' => 'no facing puts the target in arc'];
    if ($combine) { //the movement of the chosen facing (the loop may have gone past it)
        $shooter->movement = [];
        $shooter->setMovement(firingMove(1, 'start', 0, 0, $facing, 1));
        $shooter->setMovement(firingMove(2, 'deploy', 0, 0, $facing, 1));
    }

    if (!($shooter instanceof FighterFlight)) {
        $shooter->setEW(new EWentry(1, $shooter->id, $turn, 'OEW', 2, $target->id));
    }
    //as the client declares it: a ballistic is a 'ballistic' order (resolved in Firing like any other), a hex
    //target names the hex (offset coordinates) and no unit
    $type = !empty($weapon->ballistic) ? 'ballistic' : 'normal';
    $fire = new FireOrder(-1, $type, $shooter->id, $hex ? -1 : $target->id, $weapon->id, -1, $turn, $mode, 0, 0,
        $weapon->defaultShots, 0, 0, $hex ? $distance : 0, 0, null, -1);
    $fire->addToDB = true;
    $weapon->setFireOrder($fire);
    //a fighter launcher's load is picked when the fleet is bought and read back from tac_ammo
    //(DBManager: $system->setAmmo($mode, $amount)): a full rack of the fired mode's missile
    if ($weapon instanceof FighterMissileRack) $weapon->setAmmo($mode, max(1, (int)$weapon->maxAmount));
    //combined fire (PhotonicPrismBeam, NeutronBlaster, Vorlon Lightning): every other gun of the class with the target
    //in arc gets the same order (same target, mode, called id), as the client declares a combined shot; all are
    //held loaded long enough (turnsloaded, which tac loading rows give; NeutronBlaster::readyToCombine checks it)
    if ($combine) {
        $weapon->turnsloaded = max((int)$weapon->turnsloaded, 10);
        foreach ($bestInArc as $w2) {
            $w2->changeFiringMode($mode);
            $w2->turnsloaded = max((int)$w2->turnsloaded, 10);
            $o2 = new FireOrder(-1, $type, $shooter->id, $target->id, $w2->id, -1, $turn, $mode, 0, 0,
                $w2->defaultShots, 0, 0, 0, 0, null, -1);
            $o2->addToDB = true;
            $w2->setFireOrder($o2);
        }
    }
    $gd->onConstructed();

    $tape = new FiringNullTape();
    Manager::setDBManager(snapshotDBManager(new TapeConnection($tape)));
    snapshotSeed(crc32($seedKey));
    $error = null;
    try {
        ob_start();
        Firing::prepareFiring($gd);
        Firing::fireWeapons($gd);
        Criticals::setCriticals($gd);
    } catch (Throwable $e) {
        $error = get_class($e) . ': ' . $e->getMessage();
    } finally {
        ob_end_clean();
    }

    $nameOf = function ($shipid, $systemid) use ($gd) {
        $ship = $gd->getShipById((int)$shipid);
        $sys = $ship ? $ship->getSystemById((int)$systemid) : null;
        return ([1 => 'shooter', 2 => 'target', 3 => 'edge'][(int)$shipid] ?? "ship$shipid") . ':' . ($sys ? get_class($sys) : '?') . '#' . $systemid;
    };
    $orders = [];
    foreach ($gd->ships as $ship) {
        foreach ($ship->getAllFireOrders() as $o) {
            $orders[] = [
                'shooter' => $o->shooterid, 'weapon' => $nameOf($o->shooterid, $o->weaponid), 'target' => $o->targetid,
                'type' => $o->type, 'mode' => $o->firingMode, 'needed' => $o->needed, 'rolled' => $o->rolled,
                'shots' => $o->shots, 'shotshit' => $o->shotshit, 'intercepted' => $o->intercepted,
                'notes' => $o->notes, 'pubnotes' => $o->pubnotes, 'damageclass' => $o->damageclass,
            ];
        }
    }
    $damages = [];
    foreach ($gd->getNewDamages() as $d) {
        $damages[] = [
            'system' => $nameOf($d->shipid, $d->systemid), 'damage' => $d->damage, 'armour' => $d->armour,
            'shields' => $d->shields, 'destroyed' => $d->destroyed, 'undestroyed' => $d->undestroyed,
            'pubnotes' => $d->pubnotes, 'damageclass' => $d->damageclass,
        ];
    }
    $crits = [];
    foreach ($gd->getUpdatedCriticals() as $c) {
        $crits[] = ['system' => $nameOf($c->shipid, $c->systemid), 'crit' => get_class($c), 'turnend' => $c->turnend, 'param' => $c->param];
    }
    //every system of either ship that took damage or a critical: its state afterwards
    $state = [];
    foreach ($gd->ships as $ship) {
        $all = [];
        foreach ($ship->systems as $s) {
            $all[] = $s;
            if ($s instanceof Fighter) foreach ($s->systems as $sub) $all[] = $sub;
        }
        foreach ($all as $s) {
            if (count($s->damage) === 0 && count($s->criticals) === 0) continue;
            $state[$nameOf($ship->id, $s->id)] = [
                'remainingHealth' => $s->getRemainingHealth(),
                'destroyed' => $s->isDestroyed(),
                'criticals' => array_map(fn($c) => get_class($c), array_values($s->criticals)),
            ];
        }
    }
    ksort($state, SORT_STRING);
    return snapshotNormalise([
        'facing' => $facing, 'distance' => $distance, 'type' => $type, 'hex' => $hex, 'error' => $error,
        'orders' => $orders, 'damages' => $damages, 'criticals' => $crits, 'state' => $state,
        'writes' => $tape->takeWrites(),
    ]);
}

/* All firing modes of the weapon (the keys of firingModes), or [1]. */
function firingModes(Weapon $w)
{
    return is_array($w->firingModes) && count($w->firingModes) ? array_keys($w->firingModes) : [1];
}

$carriers = firingCarriers();
$families = firingFamilies();

$t0 = microtime(true);
$results = [];   // family => weapon => entry
$notYet = [];    // reason => [weapon ...]
$fired = 0; $errors = []; $flightJobs = []; $combineJobs = [];
foreach ($carriers as $weaponClass => $candidates) {
    if ($filters && !array_filter($filters, fn($f) => stripos($weaponClass, $f) !== false)) continue;
    $family = $families[strtolower($weaponClass)] ?? 'other';
    //the smallest carrier, but a ship or flight rather than a mine when there is one (a mine fires on its own rules)
    $carrierClass = null;
    foreach ($candidates as $c => $n) {
        ob_start();
        try {
            $probe = new $c(1, 1, 'probe', 1);
        } finally {
            ob_end_clean();
        }
        $carrierClass = $c;
        if (!($probe instanceof Mine)) break;
    }
    $n = $candidates[$carrierClass];
    $index = null;
    foreach (firingWeaponsOf($probe) as $i => [$w, $craft]) {
        if (get_class($w) === $weaponClass) { $index = $i; break; }
    }
    if ($index === null) { $notYet['not found on its carrier (mounted by an enhancement or inside another system)'][] = $weaponClass; continue; }
    $w = firingWeaponsOf($probe)[$index][0];
    $why = firingNotYet($w);
    if ($why !== null) { $notYet[$why][] = $weaponClass; continue; }
    if ($listOnly) { echo "$weaponClass <- $carrierClass ($n systems) [$family]\n"; continue; }

    $targetClass = FIRING_TARGET_OVERRIDES[$weaponClass] ?? FIRING_TARGET_SHIP;
    $entry = ['carrier' => $carrierClass, 'target' => $targetClass, 'modes' => []];
    foreach (firingModes($w) as $mode) {
        //a miss tests the hit chance but no damage: up to FIRING_ATTEMPTS seeds, keeping the first that hits something
        for ($attempt = 0; $attempt < FIRING_ATTEMPTS; $attempt++) {
            $r = firingRun($carrierClass, $weaponClass, $index, $mode, $targetClass, "$weaponClass:$mode:$attempt");
            if (!empty($r['error']) || count($r['damages'] ?? []) > 0) break;
        }
        $r['attempt'] = $attempt;
        $entry['modes'][$mode] = $r;
        if (!empty($r['error'])) $errors[] = "$weaponClass mode $mode: " . $r['error'];
    }
    $results[$family][$weaponClass] = $entry;

    $flightJobs[] = [$family, $weaponClass, $carrierClass, $index, $w];
    //a mode that combines several guns of the class and was refused alone ("not enough PPBs combined", "weapon
    //mis-declared"): fired again from the class that mounts the most of them, every gun in arc ordered together
    foreach ($entry['modes'] as $mode => $r) {
        $refused = array_filter($r['orders'] ?? [], fn($o) => preg_match('/not enough .* combined|mis-declared/', (string)$o['notes']));
        if ($refused) $combineJobs[] = [$family, $weaponClass, $mode];
    }
    $fired++;
    gc_collect_cycles();
}

/* Second pass (after every ship shot, so its order cannot change theirs): the same weapons at a fighter flight. */
foreach ($flightJobs as [$family, $weaponClass, $carrierClass, $index, $w]) {
    //the same weapon at a fighter flight, in every mode whose fire control allows fighters (fireControl[0] not
    //null: the client declares no shot at a size class whose fire control is null) and that names a unit; a separate snapshot group
    $flightEntry = ['carrier' => $carrierClass, 'target' => FIRING_TARGET_FLIGHT, 'modes' => []];
    foreach (firingModes($w) as $mode) {
        $w->changeFiringMode($mode);
        if (!empty($w->hextarget) || !is_array($w->fireControl) || ($w->fireControl[0] ?? null) === null) continue;
        for ($attempt = 0; $attempt < FIRING_ATTEMPTS; $attempt++) {
            $r = firingRun($carrierClass, $weaponClass, $index, $mode, FIRING_TARGET_FLIGHT, "$weaponClass:$mode:$attempt:flight");
            if (!empty($r['error']) || count($r['damages'] ?? []) > 0) break;
        }
        $r['attempt'] = $attempt;
        $flightEntry['modes'][$mode] = $r;
        if (!empty($r['error'])) $errors[] = "$weaponClass mode $mode at the flight: " . $r['error'];
    }
    if ($flightEntry['modes']) $results["vsFlight/$family"][$weaponClass] = $flightEntry;
    gc_collect_cycles();
}

/* Third pass: combined fire. */
foreach ($combineJobs as [$family, $weaponClass, $mode]) {
    [$cc, $count] = firingMostMounted($weaponClass);
    ob_start();
    try { $probe = new $cc(1, 1, 'probe', 1); } finally { ob_end_clean(); }
    $ci = null;
    foreach (firingWeaponsOf($probe) as $i => [$w2, $c2]) if (get_class($w2) === $weaponClass) { $ci = $i; break; }
    for ($attempt = 0; $attempt < FIRING_ATTEMPTS; $attempt++) {
        $r = firingRun($cc, $weaponClass, $ci, $mode, FIRING_TARGET_SHIP, "$weaponClass:$mode:$attempt:combined", true);
        if (!empty($r['error']) || count($r['damages'] ?? []) > 0) break;
    }
    $r['attempt'] = $attempt;
    $results["combined/$family"][$weaponClass]['carrier'] = $cc;
    $results["combined/$family"][$weaponClass]['mounted'] = $count;
    $results["combined/$family"][$weaponClass]['modes'][$mode] = $r;
    if (!empty($r['error'])) $errors[] = "$weaponClass mode $mode combined: " . $r['error'];
    gc_collect_cycles();
}

if ($listOnly) {
    foreach ($notYet as $why => $list) echo "\nnot yet, $why (" . count($list) . "):\n" . wordwrap(implode(' ', $list), 118) . "\n";
    exit(0);
}

$bad = 0; $bytes = 0;
ksort($results, SORT_STRING);
foreach ($results as $family => $entries) {
    $file = "$fixtureDir/$family.json.gz";
    $expected = is_file($file) ? snapshotReadJson($file) : [];
    ksort($entries, SORT_STRING);
    $actual = json_decode(json_encode($entries, JSON_PRESERVE_ZERO_FRACTION | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PARTIAL_OUTPUT_ON_ERROR), true, 4096, JSON_BIGINT_AS_STRING);
    if ($update) {
        $merged = $filters ? array_merge($expected, $actual) : $actual;
        ksort($merged, SORT_STRING);
        snapshotWriteJson($file, $merged, false);
    } else {
        foreach ($actual as $weaponClass => $entry) {
            if (!isset($expected[$weaponClass])) { $bad++; echo "FAIL $family/$weaponClass: no snapshot (run with --update)\n"; continue; }
            $d = firingDiff($expected[$weaponClass], $entry);
            if ($d !== null) { $bad++; echo "FAIL $family/$weaponClass $d\n"; }
        }
    }
}
foreach (array_merge(glob("$fixtureDir/*.json.gz"), glob("$fixtureDir/*/*.json.gz")) as $f) $bytes += filesize($f);

function firingDiff($a, $b, $path = '')
{
    if (is_array($a) && is_array($b)) {
        foreach (array_unique(array_merge(array_keys($a), array_keys($b))) as $k) {
            if (!array_key_exists($k, $b)) return "$path/$k: only in expected";
            if (!array_key_exists($k, $a)) return "$path/$k: only in actual " . substr(json_encode($b[$k]), 0, 200);
            $d = firingDiff($a[$k], $b[$k], "$path/$k");
            if ($d !== null) return $d;
        }
        return null;
    }
    if ($a === $b) return null;
    return "$path: expected " . substr(json_encode($a, JSON_PRESERVE_ZERO_FRACTION), 0, 200) . ', actual ' . substr(json_encode($b, JSON_PRESERVE_ZERO_FRACTION), 0, 200);
}

$skipped = array_sum(array_map('count', $notYet));
printf("%d weapon classes fired (%d not yet), %d with an error, %s, fixtures %.0f KB, %.1f s\n",
    $fired, $skipped, count($errors), $update ? 'snapshots written' : ($bad ? "$bad differ" : 'all match'),
    $bytes / 1024, microtime(true) - $t0);
foreach ($errors as $e) echo "  error $e\n";
foreach ($notYet as $why => $list) echo "  not yet, $why: " . count($list) . "\n";
exit($bad ? 1 : 0);
