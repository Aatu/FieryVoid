<?php
/**
 * A board for the CPU opponent's tests, built in memory: no database, no game. Two fleets face each other in the Fire phase of turn 3,
 * everybody moved. The bot is player 1 (west, heading east); the enemy is player 2. The same seed gives the same board.
 * The units are built by AIBenchmark's own unit().
 */
class AiBoard
{
    const TURN = 3;

    /* $ew: each ship's OEW at one enemy ship (drawn from the seed), the rest of its scanner points on DEW. */
    public static function make(array $bot, array $enemy, $distance, $seed = 1, $ew = 4)
    {
        TacGamedata::$nebulaPresent = false;
        mt_srand($seed);
        $build = new ReflectionMethod('AIBenchmark', 'unit');
        $units = array();
        $id = 1;
        foreach (array(array(1, $bot), array(2, $enemy)) as list($side, $classes)) {
            $west = ($side === 1);
            $row = -intdiv(count($classes), 2);
            foreach ($classes as $i => $class) {
                $q = ($west ? -1 : 1) * ((int)ceil($distance / 2) + $i % 3);
                $units[] = $build->invoke(null, $class, $id++, $side, $side, new OffsetCoordinate($q, $row + $i + mt_rand(-1, 1)), $west ? 0 : 3,
                    is_subclass_of($class, 'FighterFlight') ? 8 : 5, true);
            }
        }
        foreach ($units as $unit) {
            if ($unit instanceof FighterFlight) continue;
            $points = EW::getScannerOutput($unit, self::TURN);
            $foes = array_values(array_filter($units, function ($o) use ($unit) { return $o->team != $unit->team && !($o instanceof FighterFlight); }));
            $oew = count($foes) ? min($ew, $points) : 0;
            if ($oew > 0) $unit->EW[] = new EWentry(-1, $unit->id, self::TURN, 'OEW', $oew, $foes[mt_rand(0, count($foes) - 1)]->id);
            if ($points > $oew) $unit->EW[] = new EWentry(-1, $unit->id, self::TURN, 'DEW', $points - $oew, -1);
        }
        $gamedata = new TacGamedata(1, self::TURN, 3, -1, 1, 'AI test', 'ACTIVE', 1000, '', 1, '', '42x30', array());
        $gamedata->slots = array(
            new PlayerSlot(1, 1, 1, self::TURN, 2, 'Team 1', 10000, 0, 0, 'box', 10, 10, 1, 'Bot', false, null),
            new PlayerSlot(2, 2, 2, self::TURN, 2, 'Team 2', 10000, 0, 0, 'box', 10, 10, 1, 'Enemy', false, null));
        $gamedata->setShips($units);
        $gamedata->onConstructed();
        return $gamedata;
    }

    //The bot's masked view of a fresh board.
    public static function view(array $bot, array $enemy, $distance, $seed = 1, $level = 'hard')
    {
        $gamedata = self::make($bot, $enemy, $distance, $seed);
        $gamedata->prepareForPlayer();
        return new AIView($gamedata, 1, $level, 1);
    }

    //Every shot the bot's weapons have at $target, one a weapon (its first mode with one), as InterceptModel takes them.
    public static function volley(AIView $view, $target)
    {
        $entries = array();
        foreach ($view->myUnits() as $unit) {
            foreach ($view->weapons($unit) as $mount) {
                foreach ($view->modes($mount['weapon']) as $mode) {
                    $shot = $view->shot($unit, $mount['weapon'], $target, (int)$mode);
                    if ($shot === null) continue;
                    $entries[] = array('unit' => $unit, 'weapon' => $mount['weapon'], 'shot' => $shot, 'ballistic' => false);
                    break;
                }
            }
        }
        return $entries;
    }

    //Every fire order standing on the board, by unit and weapon: what a prediction must leave as it found it.
    public static function orders(TacGamedata $gamedata)
    {
        $out = array();
        foreach ($gamedata->ships as $unit) {
            foreach ($unit->systems as $system) {
                foreach (($system instanceof Fighter) ? $system->systems : array($system) as $weapon) {
                    if (!($weapon instanceof Weapon)) continue;
                    foreach ($weapon->fireOrders as $fire) $out[] = array($unit->id, $system->id, $weapon->id, spl_object_id($fire));
                }
            }
        }
        return $out;
    }
}
