<?php
/**
 * Ship variants (SHIP_VARIANTS_PLAN.md step 3): ShipVariant::build() and the addSystem hook. Run in the
 * PHP container:
 *
 *     docker compose exec php php /usr/src/current/tests/server/shipVariants.php [--all]
 *
 * Each operation on a real ship (the Narn G'Karith), every rule that refuses a variant, the lock checks
 * on test classes. --all also builds every ship class with an empty variant and compares it, whole,
 * with the plain PHP ship (about a minute). Prints each check and exits 1 on a failure.
 */
$root = dirname(__DIR__, 2);
require_once $root . '/source/autoload.php';
TacGamedata::$currentTurn = 1; //as in a game: stripForJson asks for the turn
require_once $root . '/scripts/shipids/shipState.php';
require_once $root . '/scripts/shipids/shipClassList.php';

$failed = 0;
function check($what, $ok, $detail = '') {
    global $failed;
    echo ($ok ? 'ok   ' : 'FAIL ') . $what . ($ok || $detail === '' ? '' : "  [$detail]") . "\n";
    if (!$ok) $failed++;
}
/** check() that ShipVariant::check($def) reports an error containing $needle. */
function refuses($what, $def, $needle) {
    $errors = ShipVariant::check($def);
    $hit = false;
    foreach ($errors as $e) if (stripos($e, $needle) !== false) $hit = true;
    check("refused: $what", $hit, $errors ? implode('; ', $errors) : 'no errors');
}
/** ShipVariant::build(), a FAIL (and the end of the run) when it throws. */
function build(...$args) {
    try { return ShipVariant::build(...$args); }
    catch (\Throwable $e) { check('build ' . json_encode($args[0]), false, $e->getMessage()); echo "\nstopped\n"; exit(1); }
}
function same($a, $b) { return json_encode(shipState($a), JSON_PARTIAL_OUTPUT_ON_ERROR) === json_encode(shipState($b), JSON_PARTIAL_OUTPUT_ON_ERROR); }

// ------------------------------------------------------------------ test classes for the lock checks
class VariantTestShip extends HeavyCombatVessel {
    public $wired = null;
    function __construct($id, $userid, $name, $slot) {
        parent::__construct($id, $userid, $name, $slot);
        $this->phpclass = 'VariantTestShip';
        $this->addPrimarySystem(0, new Reactor(5, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $scanner = new Scanner(5, 12, 4, 6);
        $this->addPrimarySystem(2, $scanner);
        $this->wired = $scanner;                        //the ship keeps a link: locked
        $this->addPrimarySystem(3, new Engine(5, 15, 0, 10, 2));
        $thruster = new Thruster(3, 10, 0, 4, 1);
        $this->addFrontSystem(4, $thruster);
        $thruster->output = 5;                          //changed after adding: locked
        $this->addFrontSystem(5, new Thruster(3, 10, 0, 4, 1));
        $this->addAftSystem(6, new Thruster(3, 10, 0, 4, 2));
        $set = new Thruster(3, 10, 0, 4, 2);
        $set->output = 6;                               //set BEFORE adding, beyond its arguments: locked
        $this->addAftSystem(7, $set);
        $named = new Thruster(3, 10, 0, 4, 2);
        $named->displayName = 'Thruster X';             //only its label: a change keeps it
        $this->addAftSystem(8, $named);
        $this->addFrontSystem(9, new Structure(4, 40));
        $this->addAftSystem(10, new Structure(4, 40));
        $this->addPrimarySystem(12, new Structure(5, 30));
        $this->hitChart = array(
            0 => array(10 => 'Structure', 14 => 'Scanner', 17 => 'Engine', 19 => 'C&C', 20 => 'Reactor'),
            1 => array(8 => 'Thruster', 18 => 'Structure', 20 => 'Primary'),
            2 => array(8 => 'Thruster', 18 => 'Structure', 20 => 'Primary'),
        );
    }
}

// ------------------------------------------------------------------ an empty variant
$plain = new Gkarith(3, 4, 'Plain', 1);
$empty = build(array('base' => 'Gkarith'), 3, 4, 'Plain', 1);
check('an empty variant builds exactly the PHP ship (whole state)', same($plain, $empty));
check('it gets the constructor arguments (id 3, name)', $empty->id === 3 && $empty->name === 'Plain');
check('ShipVariant::$building is cleared after a build', ShipVariant::$building === null);
check('a plain ship built after a variant has no changes', same(new Gkarith(3, 4, 'Plain', 1), $plain));

// ------------------------------------------------------------------ each operation
$ship = build(array(
    'base' => 'Gkarith',
    'ship' => array('forwardDefense' => 14, 'pointCost' => 520, 'shipClass' => "G'Karith Refit", 'turncost' => 0.5),
    'remove' => array(12),
    'change' => array(9 => array('args' => array(4, 12, 0, 5, 1))),
    'replace' => array(14 => array('class' => 'MediumPulse', 'args' => array(3, 6, 3, 90, 270))),
    'add' => array(array('id' => 500, 'class' => 'LightPulse', 'args' => array(2, 4, 2, 270, 90), 'location' => 1),
                   array('id' => 503, 'class' => 'Thruster', 'args' => array(4, 8, 0, 3, 2), 'location' => 2)),
), 3, 4, 'Refit', 1);
check('remove 12: no system 12', !isset($ship->systems[12]) && !$ship->getSystemById(12));
check('change 9: same class, new arguments', $ship->systems[9] instanceof Thruster && $ship->systems[9]->maxhealth === 12 && $ship->systems[9]->output === 5);
check('change 9: keeps its id and location', $ship->systems[9]->id === 9 && $ship->systems[9]->location === 1);
check('replace 14: another class under the same id, location kept', $ship->systems[14] instanceof MediumPulse && $ship->systems[14]->id === 14 && $ship->systems[14]->location === 2);
check('add 500, 503: after the class systems, at their locations', array_slice(array_keys($ship->systems), -2) === array(500, 503)
    && $ship->systems[500] instanceof LightPulse && $ship->systems[500]->location === 1 && $ship->systems[503]->location === 2);
check('add 500: arcs as given, unit set', $ship->systems[500]->startArc == 270 && $ship->systems[500]->getUnit() === $ship);
check('ship values set', $ship->forwardDefense === 14 && $ship->pointCost === 520 && $ship->shipClass === "G'Karith Refit" && $ship->turncost === 0.5);
$untouched = true;
foreach ($plain->systems as $id => $s) {
    if (in_array($id, array(9, 12, 14), true)) continue;
    if (json_encode(describeSystem($s)) !== json_encode(describeSystem($ship->systems[$id]))) $untouched = false;
}
check('every other system is exactly as in the PHP ship', $untouched);
check('the whole-state comparison sees the changes (a variant ship is not the PHP ship)', !same($plain, $ship));
$structured = build(array('base' => 'Gkarith', 'change' => array(23 => array('args' => array(6, 60)), 28 => array('args' => array(7, 44)))));
check('change of a Structure: new armour and boxes, same id and section', $structured->systems[23] instanceof Structure && $structured->systems[23]->armour === 6
    && $structured->systems[23]->maxhealth === 60 && $structured->systems[23]->location === 1 && $structured->getStructureSystem(1) === $structured->systems[23]);
check('change of the primary Structure: still one Ramming Attack, under its id', $structured->systems[28]->maxhealth === 44 && $structured->getStructureSystem(0) === $structured->systems[28]
    && count(array_filter($structured->systems, function ($s) { return $s instanceof RammingAttack; })) === 1 && $structured->systems[27] instanceof RammingAttack);
check('a valid variant: check() finds nothing', ShipVariant::check(array('base' => 'Gkarith', 'remove' => array(12))) === array());
check('remove of an id the class no longer has is fine (already gone)', ShipVariant::check(array('base' => 'Gkarith', 'remove' => array(200))) === array());
$moved = build(array('base' => 'Gkarith', 'replace' => array(7 => array('class' => 'LightPulse', 'args' => array(2, 4, 2, 0, 120), 'location' => 4))));
check('replace with a location: moved', $moved->systems[7]->location === 4);
$sw = build(array('base' => 'Gkarith', 'add' => array(array('id' => 510, 'class' => 'Thruster', 'args' => array(4, 8, 0, 3, 2), 'location' => 2))));
check('the json round trip of a variant ship works (gaps: object keyed by id)', isset(json_decode(json_encode($sw->stripForJson(), JSON_PARTIAL_OUTPUT_ON_ERROR))->systems->{'510'}));
//what the hull offers comes from the variant, not its base class (ShipVariant::fresh: FleetPrice, Officers)
$offerPrices = function ($ship) {
    $ship->enhancementOptions = array(array('IMPR_REA', '', 1, 0, 1, 0, false)); //the row as posted, its price a lie
    $unit = FleetPrice::unit($ship);
    return array($unit['enh'], $unit['problems']);
};
$reactor = null;
foreach ((new Gkarith(1, 1, 'x', 1))->systems as $s) if ($s instanceof Reactor) $reactor = $s;
$bigger = array('id' => 7, 'definition' => array('base' => 'Gkarith', 'change' => array($reactor->id => array('args' => array($reactor->armour, $reactor->maxhealth * 3, 0, -5)))));
$variantShip = ShipVariant::construct('Gkarith', $bigger, 1, 1, 'x', 1);
check('fresh(): a variant ship again as its version, a plain one as its class', ShipVariant::fresh($variantShip)->systems[$reactor->id]->maxhealth === $reactor->maxhealth * 3
    && ShipVariant::fresh($variantShip)->variantVersionId === 7 && ShipVariant::fresh(new Gkarith(1, 1, 'x', 1))->systems[$reactor->id]->maxhealth === $reactor->maxhealth);
list($plainPrice, $plainProblems) = $offerPrices(new Gkarith(1, 1, 'x', 1));
list($variantPrice, $variantProblems) = $offerPrices($variantShip);
check('an Improved Reactor is priced off the variant\'s own reactor (short of power: twice the price)', !$plainProblems && !$variantProblems && $plainPrice === 30.0 && $variantPrice === 60.0,
    "plain $plainPrice, variant $variantPrice; " . implode('; ', array_merge($plainProblems, $variantProblems)));
$enh = build(array('base' => 'Gkarith', 'add' => array(array('id' => 500, 'class' => 'Thruster', 'args' => array(4, 8, 0, 3, 2), 'location' => 2))));
$enh->addEnhancementSystem(new Thruster(3, 10, 0, 2, 3), 0);
check('an enhancement system after a variant one takes the next id (501)', isset($enh->systems[501]));

// ------------------------------------------------------------------ refused
refuses('unknown key', array('base' => 'Gkarith', 'drop' => array(1)), 'unknown key');
refuses('base not a ship class', array('base' => 'LightPulse'), 'not a ship class');
refuses('base missing class', array('base' => 'NoSuchShip'), 'not a ship class');
refuses('base not a name', array('base' => 'Gkarith; rm'), 'not a ship class');
refuses('base a flight', array('base' => 'Gorith'), 'flight');
refuses('base the flight base class', array('base' => 'FighterFlight'), 'flight');
refuses('ship value not on the list', array('base' => 'Gkarith', 'ship' => array('faction' => 'Mine')), 'cannot be set');
refuses('ship value of the wrong type', array('base' => 'Gkarith', 'ship' => array('forwardDefense' => '14')), 'must be a int');
refuses('ship value out of range', array('base' => 'Gkarith', 'ship' => array('pointCost' => -5)), 'out of range');
refuses('hit chart not ending at 20', array('base' => 'Gkarith', 'ship' => array('hitChart' => array(0 => array(10 => 'Structure')))), 'hit chart');
refuses('hit chart TAG: entry no system carries', array('base' => 'Gkarith', 'ship' => array('hitChart' => array(0 => array(10 => 'Structure', 20 => 'TAG:Warp Core')))), 'location 0 "TAG:Warp Core" names no system');
check('hit chart TAG: entry by a system name, and loc:name into another section', ShipVariant::check(array('base' => 'Gkarith',
    'ship' => array('hitChart' => array(0 => array(10 => 'Structure', 20 => 'TAG:Thruster'), 1 => array(10 => '0:Reactor', 18 => 'Structure', 20 => 'Primary'))))) === array());
refuses('hit chart loc:name naming nothing in that section', array('base' => 'Gkarith', 'ship' => array('hitChart' => array(1 => array(10 => '2:Reactor', 20 => 'Structure')))), 'names no system');
$targets = ShipVariant::describe('Gkarith')['chartTargets'];
check('chartTargets: every hull location, its systems by name', array_keys((array)$targets['sections']) == array(0, 1, 4, 2, 3)
    && in_array('Reactor', ((array)$targets['sections'])[0], true) && in_array('Thruster', ((array)$targets['sections'])[1], true) && !in_array('Reactor', ((array)$targets['sections'])[1], true));
$xurr = ShipVariant::describe('Xurr')['chartTargets'];
check('chartTargets: a tagged hull lists its tags', in_array('OUTER STRUCTURE', $xurr['tags'], true));
check("chartTargets: a variant's added system is a name there", in_array('Light Pulse Cannon', ((array)ShipVariant::chartTargets(ShipVariant::build(array('base' => 'Gkarith',
    'add' => array(array('id' => 500, 'class' => 'LightPulse', 'args' => array(2, 4, 2, 0, 120), 'location' => 2))), 0, 0, '', 0))['sections'])[2], true));
refuses('hit chart naming a missing system', array('base' => 'Gkarith', 'ship' => array('hitChart' => array(0 => array(10 => 'Structure', 20 => 'Warp Core')))), 'names no system');
refuses('hit chart on a missing location', array('base' => 'Gkarith', 'ship' => array('hitChart' => array(7 => array(20 => 'Structure')))), 'no location 7');
refuses('removing a system the hit chart names (the Jump Engine)', array('base' => 'Gkarith', 'remove' => array(4)), '"Jump Engine" names no system');
$fixedChart = $plain->hitChart;
$fixedChart[0] = array(8 => 'Structure', 13 => 'Scanner', 15 => 'Engine', 17 => 'Hangar', 19 => 'Reactor', 20 => 'C&C');
check('... accepted with the hit chart fixed', ShipVariant::check(array('base' => 'Gkarith', 'remove' => array(4), 'ship' => array('hitChart' => $fixedChart))) === array());
refuses('two operations on one id', array('base' => 'Gkarith', 'remove' => array(9), 'change' => array(9 => array('args' => array(4, 12, 0, 5, 1)))), 'already has');
refuses('an id outside the class range', array('base' => 'Gkarith', 'remove' => array(500)), 'not a ship class system id');
refuses('an id not an int', array('base' => 'Gkarith', 'remove' => array('9')), 'not a ship class system id');
refuses('change of a missing id', array('base' => 'Gkarith', 'change' => array(99 => array('args' => array(4, 12, 0, 5, 1)))), 'has no system 99');
refuses('replace of a missing id', array('base' => 'Gkarith', 'replace' => array(99 => array('class' => 'LightPulse', 'args' => array(2, 4, 2, 0, 90)))), 'has no system 99');
refuses('remove of a Structure (change only)', array('base' => 'Gkarith', 'remove' => array(23)), 'Structure may only be changed');
refuses('replace of a Structure (change only)', array('base' => 'Gkarith', 'replace' => array(23 => array('class' => 'LightPulse', 'args' => array(2, 4, 2, 0, 120)))), 'Structure may only be changed');
refuses('replace of a system by a Structure', array('base' => 'Gkarith', 'replace' => array(7 => array('class' => 'Structure', 'args' => array(4, 40)))), 'Structure is locked');
refuses('change of the Ramming Attack (locked)', array('base' => 'Gkarith', 'change' => array(27 => array('args' => array(0, 0, 360, 0, 0)))), 'locked');
refuses('add of a locked class', array('base' => 'Gkarith', 'add' => array(array('id' => 500, 'class' => 'Structure', 'args' => array(4, 40), 'location' => 1))), 'locked');
refuses('add id in the class range', array('base' => 'Gkarith', 'add' => array(array('id' => 499, 'class' => 'LightPulse', 'args' => array(2, 4, 2, 0, 90), 'location' => 1))), 'is not in 500..999');
refuses('add id in the sub-weapon range', array('base' => 'Gkarith', 'add' => array(array('id' => 1000, 'class' => 'LightPulse', 'args' => array(2, 4, 2, 0, 90), 'location' => 1))), 'is not in 500..999');
refuses('add ids not rising', array('base' => 'Gkarith', 'add' => array(
    array('id' => 505, 'class' => 'LightPulse', 'args' => array(2, 4, 2, 0, 90), 'location' => 1),
    array('id' => 501, 'class' => 'LightPulse', 'args' => array(2, 4, 2, 0, 90), 'location' => 1))), 'must rise');
refuses('add at a location the hull lacks', array('base' => 'Gkarith', 'add' => array(array('id' => 500, 'class' => 'LightPulse', 'args' => array(2, 4, 2, 0, 90), 'location' => 6))), 'no location 6');
refuses('replace to a location the hull lacks', array('base' => 'Gkarith', 'replace' => array(7 => array('class' => 'LightPulse', 'args' => array(2, 4, 2, 0, 90), 'location' => 6))), 'no location 6');
refuses('a class that is no system', array('base' => 'Gkarith', 'add' => array(array('id' => 500, 'class' => 'Gkarith', 'args' => array(), 'location' => 1))), 'not a ship system class');
refuses('a missing class', array('base' => 'Gkarith', 'replace' => array(7 => array('class' => 'Phaser9000', 'args' => array(1)))), 'not a ship system class');
refuses('too few arguments', array('base' => 'Gkarith', 'change' => array(9 => array('args' => array(4, 12)))), 'arguments, not 2');
refuses('too many arguments', array('base' => 'Gkarith', 'change' => array(9 => array('args' => array(4, 12, 0, 5, 1, 1, 1, 1, 1, 1, 1, 1)))), 'arguments, not 12');
refuses('an argument that is no plain value', array('base' => 'Gkarith', 'change' => array(9 => array('args' => array(4, 12, 0, 5, array(array(array(1))))))), 'argument 4');
refuses('args not a list', array('base' => 'Gkarith', 'change' => array(9 => array('args' => array('a' => 4)))), 'args must be a list');
refuses('change with a class (only replace takes one)', array('base' => 'Gkarith', 'change' => array(9 => array('class' => 'Thruster', 'args' => array(4, 12, 0, 5, 1)))), 'only args');
$caught = null;
try { ShipVariant::build(array('base' => 'Gkarith', 'remove' => array(23, 24))); } catch (ShipVariantException $e) { $caught = $e; }
check('build() throws every problem at once', $caught && count($caught->errors) === 2, $caught ? implode('; ', $caught->errors) : 'nothing thrown');
check('... and clears ShipVariant::$building', ShipVariant::$building === null);

// ------------------------------------------------------------------ locks found from what the class code does
refuses('remove of a system the ship links to', array('base' => 'VariantTestShip', 'remove' => array(2)), 'links it from the ship');
refuses('change of a system the class changes after adding it', array('base' => 'VariantTestShip', 'change' => array(4 => array('args' => array(3, 10, 0, 4, 1)))), 'changes this system after adding it');
check('a plain system of the same ship can change', ShipVariant::check(array('base' => 'VariantTestShip', 'change' => array(5 => array('args' => array(3, 12, 0, 4, 1))))) === array());
refuses('change of a system the class set values on before adding it', array('base' => 'VariantTestShip', 'change' => array(7 => array('args' => array(3, 12, 0, 4, 2)))), 'beyond its arguments - locked');
refuses('... replace of it too', array('base' => 'VariantTestShip', 'replace' => array(7 => array('class' => 'Thruster', 'args' => array(3, 12, 0, 4, 2)))), 'beyond its arguments - locked');
check('... remove of it is fine (nothing is rebuilt)', ShipVariant::check(array('base' => 'VariantTestShip', 'remove' => array(7))) === array());
$renamed = build(array('base' => 'VariantTestShip', 'change' => array(8 => array('args' => array(3, 12, 0, 4, 2)))));
check('a change keeps a label the class gave the system', $renamed && $renamed->systems[8]->displayName === 'Thruster X' && $renamed->systems[8]->maxhealth === 12);

// ------------------------------------------------------------------ describe(): the editor's view of a class
$d = ShipVariant::describe('Gkarith');
$byId = array(); foreach ($d['systems'] as $s) $byId[$s['id']] = $s;
check('describe: every system, by id', array_keys($byId) === array_keys($plain->systems));
check('describe: the arguments a system was made with (thruster 9)', $byId[9]['class'] === 'Thruster' && $byId[9]['args'] === array(4, 10, 0, 4, 1) && $byId[9]['location'] === 1);
check('describe: constructor parameter names and defaults', array_column($byId[9]['params'], 'name') === array('armour', 'maxhealth', 'powerReq', 'output', 'direction', 'thrustused')
    && $byId[9]['params'][5]['default'] === 0 && !array_key_exists('default', $byId[9]['params'][0]));
check('describe: a Structure may only be changed, a weapon is free', $byId[23]['locked'] === null && $byId[23]['changeOnly'] === true
    && $byId[7]['locked'] === null && $byId[7]['changeOnly'] === false && $byId[27]['locked'] !== null && $byId[27]['changeOnly'] === false);
$outer = array_values(array_filter(ShipVariant::describe('HyachUtaraTor')['systems'], function ($s) { return $s['class'] === 'Structure' && $s['location'] !== 0; }));
check('describe: an outer Structure (arcs and tag set after construction) stays locked', count($outer) > 0
    && count(array_filter($outer, function ($s) { return $s['locked'] === null || $s['changeOnly']; })) === 0, json_encode(array_column($outer, 'locked')));
check('describe: ship values and hull locations', $d['ship']['forwardDefense'] === 15 && $d['ship']['pointCost'] === 500 && $d['locations'] == array(0, 1, 4, 2, 3) && $d['faction'] === $plain->faction);
$t = array(); foreach (ShipVariant::describe('VariantTestShip')['systems'] as $s) $t[$s['id']] = $s['locked'];
check('describe: the class-code locks (linked, changed after, set before) and the free ones',
    strpos($t[2], 'links it from the ship') !== false && strpos($t[4], 'changes it after adding') !== false
    && strpos($t[7], 'beyond its arguments') !== false && $t[5] === null && $t[8] === null, json_encode($t));
check('describe leaves no variant being built', ShipVariant::$building === null);
check('every unlocked system describe() lists can be changed to its own arguments', (function () {
    foreach (array('Gkarith', 'VariantTestShip') as $class) {
        $change = array();
        foreach (ShipVariant::describe($class)['systems'] as $s) if ($s['locked'] === null) $change[$s['id']] = array('args' => $s['args']);
        if (ShipVariant::check(array('base' => $class, 'change' => $change)) !== array()) return false;
    }
    return true;
})());
$classes = ShipVariant::systemClasses();
check('systemClasses: addable classes with parameters, no locked or abstract ones', isset($classes['LightPulse']) && $classes['LightPulse'][0]['name'] === 'armour'
    && !isset($classes['Structure']) && !isset($classes['Weapon']) && !isset($classes['ShipSystem']));

// ------------------------------------------------------------------ every class
if (in_array('--all', $argv, true)) {
    $total = 0; $differ = array(); $unstable = 0; $failedBuild = 0;
    foreach (shipClassList() as $class => $file) {
        if (is_a($class, 'FighterFlight', true)) continue;
        ob_start();
        try { $a = new $class(1, 2, 'x', 1); $b = new $class(1, 2, 'x', 1); } catch (\Throwable $e) { ob_end_clean(); $failedBuild++; continue; }
        ob_end_clean();
        $total++;
        if (!same($a, $b)) { $unstable++; continue; } //not the same twice (randomness): nothing to compare against
        try { $v = ShipVariant::build(array('base' => $class), 1, 2, 'x', 1); } catch (\Throwable $e) { $differ[] = "$class: " . $e->getMessage(); continue; }
        if (!same($a, $v)) $differ[] = $class;
    }
    check("every ship class ($total; $unstable not the same twice, $failedBuild do not build): an empty variant is the PHP ship",
        !$differ && $total > 2000, implode(', ', array_slice($differ, 0, 10)));

    // every Structure describe() offers to change takes its own arguments back (an outer one must show as locked)
    $structures = 0; $lockedStructures = 0; $bad = array();
    foreach (shipClassList() as $class => $file) {
        if (is_a($class, 'FighterFlight', true)) continue;
        try { $described = ShipVariant::describe($class); } catch (\Throwable $e) { continue; }
        $change = array();
        foreach ($described['systems'] as $s) {
            if ($s['class'] !== 'Structure') continue;
            if ($s['changeOnly']) { $structures++; $change[$s['id']] = array('args' => $s['args']); } else $lockedStructures++;
        }
        if ($change && ($errors = ShipVariant::check(array('base' => $class, 'change' => $change))) !== array()) $bad[] = "$class: " . $errors[0];
    }
    check("every changeable Structure ($structures; $lockedStructures locked) changes to its own arguments", !$bad && $structures > 5000, implode('; ', array_slice($bad, 0, 5)));
}

echo $failed ? "\n$failed check(s) FAILED\n" : "\nall checks passed\n";
exit($failed ? 1 : 0);
