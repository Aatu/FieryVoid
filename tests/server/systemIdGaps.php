<?php
/**
 * System ids with gaps (SHIP_VARIANTS_PLAN.md step 2): a ship whose ids skip numbers - as one will
 * once a system is taken out of a ship, or a variant adds its own at 500+ - must work everywhere a
 * ship's systems are looked up, sent or read back. Run in the PHP container:
 *
 *     docker compose exec php php /usr/src/current/tests/server/systemIdGaps.php
 *
 * Prints each check and exits 1 on a failure.
 */
$root = dirname(__DIR__, 2);
require_once $root . '/source/autoload.php';
TacGamedata::$currentTurn = 1; //as in a game: stripForJson asks for the turn

$failed = 0;
function check($what, $ok) {
    global $failed;
    echo ($ok ? 'ok   ' : 'FAIL ') . $what . "\n";
    if (!$ok) $failed++;
}
function throws($fn) {
    try { $fn(); return false; } catch (InvalidArgumentException $e) { return $e->getMessage(); }
}

/** A cruiser with gaps: no id 4 (a removed scanner), none between 9 and 20, a Structure at 30. */
class GapTestShip extends HeavyCombatVessel {
    function __construct($id, $userid, $name, $slot) {
        parent::__construct($id, $userid, $name, $slot);
        $this->pointCost = 400;
        $this->faction = 'Custom Ships';
        $this->phpclass = 'GapTestShip';
        $this->shipClass = 'Gap Test Ship';
        $this->forwardDefense = 13;
        $this->sideDefense = 15;
        $this->addPrimarySystem(0, new Reactor(5, 15, 0, 0));
        $this->addPrimarySystem(1, new CnC(5, 12, 0, 0));
        $this->addPrimarySystem(2, new Scanner(5, 12, 4, 6));
        $this->addPrimarySystem(3, new Engine(5, 15, 0, 10, 2));
        //4: taken out
        $this->addFrontSystem(5, new Thruster(3, 10, 0, 4, 1));
        $this->addFrontSystem(6, new LightPulse(2, 4, 2, 270, 90));
        $this->addAftSystem(7, new Thruster(3, 10, 0, 5, 2));
        $this->addAftSystem(8, new Thruster(3, 10, 0, 5, 2));
        $this->addFrontSystem(9, new Structure(4, 40));
        //10..19: taken out
        $this->addAftSystem(20, new Structure(4, 40));
        $this->addPrimarySystem(30, new Structure(5, 30)); //brings the automatic Ramming Attack, id 29
        $this->hitChart = array(
            0 => array(8 => 'Structure', 11 => 'Scanner', 14 => 'Engine', 17 => 'C&C', 20 => 'Reactor'),
            1 => array(5 => 'Thruster', 9 => 'Light Pulse Cannon', 18 => 'Structure', 20 => 'Primary'),
            2 => array(8 => 'Thruster', 18 => 'Structure', 20 => 'Primary'),
        );
    }
}

class BadOrderShip extends HeavyCombatVessel {
    function __construct($id, $userid, $name, $slot) {
        parent::__construct($id, $userid, $name, $slot);
        $this->addPrimarySystem(3, new Reactor(5, 15, 0, 0));
        $this->addPrimarySystem(2, new CnC(5, 12, 0, 0));
    }
}
class DuplicateIdShip extends HeavyCombatVessel {
    function __construct($id, $userid, $name, $slot) {
        parent::__construct($id, $userid, $name, $slot);
        $this->addPrimarySystem(3, new Reactor(5, 15, 0, 0));
        $this->addPrimarySystem(3, new CnC(5, 12, 0, 0));
    }
}
class VariantRangeShip extends HeavyCombatVessel {
    function __construct($id, $userid, $name, $slot) {
        parent::__construct($id, $userid, $name, $slot);
        $this->addPrimarySystem(500, new Reactor(5, 15, 0, 0));
    }
}

// ------------------------------------------------------------------ construction
$ship = new GapTestShip(11, 22, 'Gappy', 1);
check('systems are keyed by id', array_keys($ship->systems) === array(0, 1, 2, 3, 5, 6, 7, 8, 9, 20, 29, 30));
$okIds = true;
foreach ($ship->systems as $key => $system) if ($system->id !== $key) $okIds = false;
check('every system carries its own id', $okIds);
check('getSystemById(5) is the front thruster', $ship->getSystemById(5) instanceof Thruster && $ship->getSystemById(5)->location === 1);
check('getSystemById(4), a removed id, is nothing', !$ship->getSystemById(4));
check('getSystemById(15), inside a gap, is nothing', !$ship->getSystemById(15));
check('the automatic Ramming Attack takes the primary Structure id - 1 (29)', $ship->getSystemById(29) instanceof RammingAttack);
check('structures map: front 9, aft 20, primary 30', $ship->structures == array(1 => 9, 2 => 20, 0 => 30));
check('getStructureSystem(2) is the aft Structure (20)', $ship->getStructureSystem(2)->id === 20);

// ------------------------------------------------------------------ id rules
$m = throws(function () { new BadOrderShip(1, 1, 'x', 1); });
check('ids out of order are refused' . ($m ? " ($m)" : ''), $m !== false);
check('a repeated id is refused', throws(function () { new DuplicateIdShip(1, 1, 'x', 1); }) !== false);
check('an id in the variant range (500+) is refused in class code', throws(function () { new VariantRangeShip(1, 1, 'x', 1); }) !== false);
$appended = new GapTestShip(1, 1, 'x', 1);
$appended->addEnhancementSystem(new Thruster(3, 10, 0, 2, 3), 0);
check('a system appended after construction (enhancement) takes one past the highest id (31)', $appended->getSystemById(31) instanceof Thruster);

// ------------------------------------------------------------------ to the client
$stripped = $ship->stripForJson();
$json = json_encode($stripped, JSON_PARTIAL_OUTPUT_ON_ERROR);
$decoded = json_decode($json, false);
check('gamedata: systems with gaps arrive as an object keyed by id', is_object($decoded->systems));
$okWire = true;
foreach ($decoded->systems as $key => $s) if ((int)$key !== (int)$s->id) $okWire = false;
check('gamedata: every key is its system\'s id', $okWire);
check('gamedata: 12 systems, none lost', count((array)$decoded->systems) === 12);
$compact = ShipCompactor::compactShipObject($ship);
check('lobby blueprint (compacted): keyed by id', array_keys($compact['systems']) === array(0, 1, 2, 3, 5, 6, 7, 8, 9, 20, 29, 30));
$compactJson = json_decode(json_encode($compact), false);
check('lobby blueprint JSON: an object keyed by id', is_object($compactJson->systems) && isset($compactJson->systems->{'20'}));

// ------------------------------------------------------------------ back from the client
// The client keeps systems in an Array keyed by id and posts it with JSON.stringify, which writes the
// holes as null: [{..id 0}, ..., {..id 3}, null, {..id 5}, ...].
$posted = array();
foreach (array_keys($ship->systems) as $id) $posted[$id] = array('id' => $id, 'power' => array(), 'fireOrders' => array());
$posted[20]['power'] = array(array('id' => -1, 'shipid' => 11, 'systemid' => 20, 'type' => 1, 'turn' => 1, 'amount' => 0));
$list = array();
for ($i = 0; $i <= 30; $i++) $list[] = $posted[$i] ?? null;
$payload = json_decode(json_encode(array('id' => 11, 'userid' => 22, 'name' => 'Gappy', 'slot' => 1,
    'phpclass' => 'GapTestShip', 'movement' => array(), 'EW' => array(), 'systems' => $list)), true);
check('posted systems: holes arrive as null', $payload['systems'][4] === null && $payload['systems'][15] === null);
$built = ShipPayload::buildShip($payload);
check('posted ship builds', $built instanceof GapTestShip);
$aft = $built ? $built->getSystemById(20) : null;
check('posted power reaches system 20 (the aft Structure), past the gaps', $aft && count($aft->power) === 1 && $aft->power[0]->systemid === 20);
$others = 0;
if ($built) foreach ($built->systems as $s) if ($s->id !== 20) $others += count($s->power);
check('and no other system', $others === 0);

echo $failed ? "\n$failed check(s) FAILED\n" : "\nall checks passed\n";
exit($failed ? 1 : 0);
