<?php
/**
 * Units without a C&C (a few satellites have none) can be shot at, boarded and shaken by the psychic weapons, whose effects are kept as
 * criticals on a C&C: where there is none the effect has nowhere to go, and nothing breaks. No database. Run in the PHP container:
 *
 *     docker compose exec -w /usr/src/current php php tests/server/noCommandSystem.php
 *
 *   1. every unit of the game that has no C&C is found, not listed here: a new one is tested from the day it is added;
 *   2. each is fired at through the server's own Fire phase, by guns, missiles, boarders and psychic weapons;
 *   3. a unit with a C&C still gets every effect.
 *
 * Prints each check and exits 1 on a failure.
 */
$root = dirname(__DIR__, 2);
ini_set('memory_limit', '1024M');
require_once $root . '/source/autoload.php';
require_once __DIR__ . '/support/aiBoard.php';
set_error_handler(function ($no, $message, $file, $line) { throw new ErrorException($message, 0, $no, $file, $line); });

$failed = 0;
function check($what, $ok, $detail = '') {
    global $failed;
    echo ($ok ? 'ok   ' : 'FAIL ') . $what . (!$ok && $detail !== '' ? " - $detail" : '') . "\n";
    if (!$ok) $failed++;
}
//Runs $act: '' when it goes through, else what it threw
function trouble(callable $act) {
    try {
        $act();
        return '';
    } catch (Throwable $e) {
        return get_class($e) . ': ' . $e->getMessage() . ' at ' . basename($e->getFile()) . ':' . $e->getLine();
    }
}

//Every ship class of the game that can stand on a board
function units($root) {
    preg_match_all("~=> '(/server/model/ships/[^/']+/[^']+)'~", file_get_contents($root . '/source/autoload.php'), $files);
    $out = array();
    foreach (array_unique($files[1]) as $file) {
        ob_start(); //some files have blank lines round their code
        preg_match_all('/^\s*class\s+(\w+)/mi', file_get_contents($root . '/source' . $file), $names);
        foreach ($names[1] as $class) {
            if (!is_subclass_of($class, 'BaseShip') || (new ReflectionClass($class))->isAbstract()) continue;
            $out[$class] = new $class(1, 1, 'test', 1);
        }
        ob_end_clean();
    }
    return $out;
}

//The mounts of $unit whose weapon is a $class
function mounted($unit, $class) {
    $out = array();
    foreach ($unit->systems as $system) {
        foreach (($system instanceof Fighter) ? $system->systems : array($system) as $weapon) if ($weapon instanceof $class) $out[] = $weapon;
    }
    return $out;
}

function shoot($weapon, $shooter, $target, $mode = 1) {
    $order = new FireOrder(-1, $weapon->ballistic ? 'ballistic' : 'normal', $shooter->id, $target->id, $weapon->id, -1, AiBoard::TURN, $mode, 0, 0, max(1, (int)$weapon->defaultShots),
        0, 0, null, null);
    $weapon->fireOrders[] = $order;
    return $order;
}

//criticals on $unit, by class
function criticals($unit) {
    $out = array();
    foreach ($unit->systems as $system) foreach ($system->criticals as $critical) $out[$critical->phpclass] = ($out[$critical->phpclass] ?? 0) + 1;
    return $out;
}

//the effect of a hit of $weapon on $system of $target, as Weapon::fire applies it
function hit($gamedata, $weapon, $shooter, $target, $system, $mode) {
    if ($mode > 1) $weapon->changeFiringMode($mode);
    $order = shoot($weapon, $shooter, $target, $mode);
    $order->chosenLocation = 0;
    (new ReflectionMethod($weapon, 'onDamagedSystem'))->invoke($weapon, $target, $system, 10, 0, $gamedata, $order);
}

class AmmoToNothing extends DBManager {
    public function submitAmmo($shipid, $systemid, $gameid, $firingMode, $ammoAmount, $turn): void {}
    public function __destruct() {}
}

// ---------------------------------------------------------------- 1. the units

$without = array();
$all = units($root);
foreach ($all as $class => $unit) {
    if (!($unit instanceof FighterFlight) && !$unit->getSystemByName('CnC')) $without[] = $class;
}
check(count($all) . ' units built, ' . count($without) . ' without a C&C: ' . implode(', ', $without), count($all) > 2000 && count($without) > 0);
unset($all);

// ---------------------------------------------------------------- 2. fired at in a whole Fire phase

//guns, missiles, fighters
const GUNS = array('Omega', 'Hyperion', 'OlympusAM', 'AuroraStarfury', 'Primus');
foreach ($without as $class) {
    $shots = 0;
    $hits = 0;
    $said = '';
    foreach (array(2, 5) as $distance) {
        $gamedata = AiBoard::make(GUNS, array($class), $distance, 2);
        $target = $gamedata->ships[count(GUNS)];
        $said = $said ?: trouble(function () use ($gamedata, $target, &$shots, &$hits) {
            foreach ($gamedata->ships as $shooter) {
                if ($shooter === $target) continue;
                foreach (mounted($shooter, 'Weapon') as $weapon) {
                    if ($weapon->hextarget || $weapon instanceof RammingAttack || $weapon->ballistic) continue;
                    if (!mathlib::isInArc($shooter->getBearingOnUnit($target), $weapon->startArc, $weapon->endArc)) continue;
                    shoot($weapon, $shooter, $target);
                    $shots++;
                }
            }
            Firing::prepareFiring($gamedata);
            Firing::automateIntercept($gamedata);
            Firing::fireWeapons($gamedata);
            Criticals::setCriticals($gamedata);
            foreach ($target->systems as $system) $hits += count($system->damage);
        });
    }
    check("$class: shot at through a whole Fire phase ($shots guns, $hits hits)", $said === '' && $shots > 10 && $hits > 0, $said);

    //the CPU opponent plans its fire at it
    $said = trouble(function () use ($class) {
        FireDecider::orders(AiBoard::make(GUNS, array($class), 5, 2), 1, array('playerid' => 1, 'cpu' => array('level' => 'hard', 'seed' => 1)));
    });
    check("$class: the CPU opponent aims at it", $said === '' && strpos(FireDecider::$lastSummary, 'at 1 of 1 enemies') !== false, $said ?: FireDecider::$lastSummary);
}

// ---------------------------------------------------------------- 3. the weapons whose effect is kept on the C&C, against each and against a satellite with one

/* weapon => array(unit carrying it, its modes to try). The Combat Transporter is on no unit now: one is mounted for the test. */
const EFFECTS = array(
    'Marines' => array('breachingPodEA', array(1, 2, 3)),
    'GrapplingClaw' => array('MakarNollon', array(1, 2, 3)),
    'CombatTransporter' => array('Omega', array(1, 2, 3)),
    'PsionicTorpedo' => array('ThirdspaceTorpedoAttackCraft', array(1)),
    'PsychicField' => array('ThirdspaceBattleship', array(1)),
);
const SATELLITE = 'hectorAM'; //an ordinary satellite, with its C&C
//what lands on a C&C: a boarding party's mission, or the initiative and to-hit loss
const ON_THE_CNC = array('CaptureShip', 'CaptureShipElite', 'Sabotage', 'SabotageElite', 'RescueMission', 'RescueMissionElite', 'tmpinidown', 'PenaltyToHitOneTurn');

//what a turn remembers of the units already boarded or struck, forgotten between tries
$onceATurn = array(new ReflectionProperty('PsionicTorpedo', 'alreadyAffected'));
foreach ((new ReflectionClass('Marines'))->getProperties(ReflectionProperty::IS_STATIC) as $list) if (is_array($list->getValue())) $onceATurn[] = $list;

//boarders thrown back return to their pod, which is written to the database: here, to nothing
$database = (new ReflectionClass('AmmoToNothing'))->newInstanceWithoutConstructor();
(new ReflectionProperty('Manager', 'dbManager'))->setValue(null, $database);

foreach (EFFECTS as $name => list($carrier, $modes)) {
    foreach (array_merge($without, array(SATELLITE)) as $class) {
        $said = '';
        $landed = 0;
        $elsewhere = 0;
        $tries = 0;
        foreach ($modes as $mode) {
            foreach (array('Structure', 'Reactor') as $struck) {
                for ($try = 0; $try < 8; $try++) { //boarders have to roll their way in
                    $gamedata = AiBoard::make(array($carrier), array($class), 1, 2);
                    list($shooter, $target) = $gamedata->ships;
                    $weapon = ($name === 'CombatTransporter') ? new CombatTransporter(3, 4, 1, 0, 360, 5, false) : (mounted($shooter, $name)[0] ?? null);
                    if ($weapon === null) {
                        $said = "no $name on $carrier";
                        break 3;
                    }
                    if ($name === 'CombatTransporter') (new ReflectionMethod($shooter, 'addFrontSystem'))->invoke($shooter, $weapon);
                    foreach ($onceATurn as $list) $list->setValue(null, array());
                    $system = $target->getSystemByName($struck);
                    $said = $said ?: trouble(function () use ($gamedata, $weapon, $shooter, $target, $system, $mode) { hit($gamedata, $weapon, $shooter, $target, $system, $mode); });
                    $tries++;
                    foreach (criticals($target) as $critical => $count) {
                        if (in_array($critical, ON_THE_CNC, true)) $landed += $count;
                        else $elsewhere += $count;
                    }
                }
            }
        }
        if ($class === SATELLITE) check("$name at a satellite with a C&C: the effect lands on it ($landed in $tries hits)", $said === '' && $landed > 0, $said);
        else check("$name at a $class: nothing breaks, nothing lands on a C&C it has not got", $said === '' && $tries > 0 && $landed === 0, $said ?: "$landed landed");
        if ($name === 'PsionicTorpedo') check("$name at a $class: its scanner and reactor still suffer", $elsewhere > 0);
    }
}

// ---------------------------------------------------------------- 4. the C&C's own criticals still count in the to-hit figures

function chance($gamedata, $weapon, $shooter, $target) {
    $weapon->fireOrders = array();
    $order = shoot($weapon, $shooter, $target);
    $weapon->calculateHitBase($gamedata, $order);
    return $order->needed;
}
$gamedata = AiBoard::make(array('Omega'), array('Hyperion'), 5, 2);
list($shooter, $target) = $gamedata->ships;
$gun = mounted($shooter, 'StdParticleBeam')[0];
$plain = chance($gamedata, $gun, $shooter, $target);
$cnc = $target->getSystemByName('CnC');
$cnc->criticals[] = new ProfileIncreased(-1, $target->id, $cnc->id, 'ProfileIncreased', AiBoard::TURN - 1);
check('ProfileIncreased on the target: 5% easier to hit', chance($gamedata, $gun, $shooter, $target) == $plain + 5);
$cnc->criticals = array();
$cnc = $shooter->getSystemByName('CnC');
$cnc->criticals[] = new PenaltyToHit(-1, $shooter->id, $cnc->id, 'PenaltyToHit', AiBoard::TURN - 2);
check('PenaltyToHit on the shooter: 5% harder', chance($gamedata, $gun, $shooter, $target) == $plain - 5);
$cnc->criticals = array();

//a shooter that is no satellite and has no C&C: none exists now, so one has it taken out
$shooter->systems = array_filter($shooter->systems, function ($system) { return !($system instanceof CnC); });
$got = null;
$said = trouble(function () use (&$got, $gamedata, $gun, $shooter, $target) { $got = chance($gamedata, $gun, $shooter, $target); });
check('a shooter without a C&C: fires with no penalty', $said === '' && $got == $plain, $said ?: "$got for $plain");

echo $failed ? "$failed failed\n" : "all passed\n";
exit($failed ? 1 : 0);
