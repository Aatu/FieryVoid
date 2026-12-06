<?php
/**
 * CPU opponent - the GROME TARGETING ARRAY, in the Fire phase (W6 - TACTICAL_AI_PLAN.md 10.10, "W6 as built").
 *
 * A Targeting Array (GromeTargetingArray) is fired like a gun - an ordinary order at an enemy unit, range 15 (45 on a base), no fire
 * control against a fighter, always hits (its own calculateHitBase: 100) and does no damage. What it does is the server's
 * TargetingArrayHandler::getHitBonus, asked in Weapon::calculateHitBase of every other shot this turn: a shot gets the output of each array
 * fired at ITS target - an array of the shooter's own ship, or an ESCORT array (escortArray) of a ship of its team within 5 hexes of it -
 * the best array its full output, the next one point less, and so on (sortByOutput), in d20 points: an array of output 2 is +10%. A
 * fighter's shot gets nothing. The page shows none of it (its hit chances never count an array).
 *
 * THE USER'S RULING (2026-12-06, asked): "Fire at main target" - after the guns are planned, each array fires at the enemy where the guns
 * it helps are planned to do the most; the bonus is priced into nothing else (the guns' targets and floors are chosen without it). Until
 * W6 an array went into the greedy pick as a gun of 1 damage at 100%, wherever it fell (FireDecider leaves it out of the pick now).
 *
 * So each (array, target) is priced by what the array ADDS there: for every planned shot at that target whose shooter it helps (its own
 * ship; an escort array's, any ship of the bot's within 5 hexes - not a flight, not a ram), the shot's planned damage x the chance it
 * gains / the chance it had (the gain: 5% a point the array adds to those already there, never past 100). Greedy over the arrays: the best
 * (array, target) left, booked, the rest priced again - so a second array of the ship goes where the first one's diminished share still
 * pays most, often the same target. An array nothing would gain from is not fired. The same at every level.
 *
 * NOT YET (the ruling): choosing the guns' targets with the bonus in view (gathering the fleet's fire on an array's target), a slow gun
 * fired below its floor because an array would lift it, and the Haphazard Targeting malfunction (d6 / d8 - left to chance).
 */
class TargetingArrayDecider
{
    //What the last plan did, for tac_ai_log.
    public static $last = array('arrays' => 0, 'fired' => 0, 'targets' => 0, 'gain' => 0.0);

    /* The arrays' rows, in FireDecider::plan's shape - array('unit', 'weapon', 'fighter' => null, 'target', 'mode', 'chance', 'orders',
       'shots', 'damageclass', 'damage' (the planned damage it should add), 'score', 'targeting' => array('points' => the d20 points it adds
       to its own ship's shots there)). $plan: the guns' plan (FireDecider::plan, before the arrays). */
    public static function plan(AIView $view, array $plan)
    {
        self::$last = array('arrays' => 0, 'fired' => 0, 'targets' => 0, 'gain' => 0.0);
        if ($view->ballistics) return array();

        $arrays = array();
        foreach ($view->myUnits() as $unit) {
            if ($unit instanceof FighterFlight) continue;
            foreach ($view->weapons($unit) as $mount) { //(weaponBlock: loaded, on, whole, not ordered already)
                if ($mount['fighter'] === null && $mount['weapon'] instanceof GromeTargetingArray) $arrays[] = array('unit' => $unit, 'weapon' => $mount['weapon']);
            }
        }
        self::$last['arrays'] = count($arrays);
        if (count($arrays) == 0) return array();

        //the planned shots an array can help, by target: array('shooter', 'chance', 'damage')
        $helped = array();
        foreach ($plan as $row) {
            if (isset($row['hex']) || $row['target'] === null || $row['weapon']->isRammingAttack || $row['weapon'] instanceof GromeTargetingArray) continue;
            if ($row['unit'] instanceof FighterFlight || $row['damage'] <= 0 || $row['chance'] <= 0) continue;
            $helped[(int)$row['target']->id][] = array('shooter' => $row['unit'], 'chance' => (float)$row['chance'], 'damage' => (float)$row['damage']);
        }
        if (count($helped) == 0) return array();

        //each array's legal targets among them (AIView::shot: arc, range, line of sight, no fighter)
        $options = array();
        foreach ($arrays as $index => $array) {
            foreach (array_keys($helped) as $targetId) {
                $target = $view->gamedata->getShipById($targetId);
                $shot = $view->shot($array['unit'], $array['weapon'], $target, 1);
                if ($shot !== null) $options[$index][$targetId] = $shot;
            }
        }

        $placed = array(); //target id => the arrays fired there: array('unit', 'weapon', 'output')
        $rows = array();
        while (count($options) > 0) {
            $best = null;
            foreach ($options as $index => $targets) {
                foreach ($targets as $targetId => $shot) {
                    $gain = self::gain($view, $arrays[$index], $helped[$targetId], isset($placed[$targetId]) ? $placed[$targetId] : array());
                    if ($gain > 0 && ($best === null || $gain > $best['gain'])) $best = array('index' => $index, 'target' => $targetId, 'gain' => $gain);
                }
            }
            if ($best === null) break; //nothing left gains from an array: the rest are not fired

            $array = $arrays[$best['index']];
            $shot = $options[$best['index']][$best['target']];
            $before = self::points(self::outputsFor($view, $array['unit'], isset($placed[$best['target']]) ? $placed[$best['target']] : array()));
            $placed[$best['target']][] = array('unit' => $array['unit'], 'weapon' => $array['weapon'], 'output' => self::output($array['weapon']));
            $after = self::points(self::outputsFor($view, $array['unit'], $placed[$best['target']]));
            $rows[] = array(
                'unit' => $array['unit'], 'weapon' => $array['weapon'], 'fighter' => null, 'target' => $view->gamedata->getShipById($best['target']),
                'mode' => (int)$shot['mode'], 'chance' => $shot['chance'], 'orders' => $shot['orders'], 'shots' => $shot['shots'],
                'damageclass' => $shot['damageclass'], 'damage' => $best['gain'], 'score' => $best['gain'],
                'targeting' => array('points' => $after - $before)
            );
            self::$last['gain'] += $best['gain'];
            unset($options[$best['index']]);
        }
        self::$last['fired'] = count($rows);
        self::$last['targets'] = count($placed);
        return $rows;
    }

    /* The array's output as TargetingArrayHandler reads it: GromeTargetingArray::getOutput, its rating as built - that override skips
       ShipSystem's outputMod, so an OutputReduced critical lowers no array's bonus on the server, nor here. Never below 0. */
    public static function output(GromeTargetingArray $weapon)
    {
        return max(0, (int)$weapon->getOutput());
    }

    //Does $array (on $unit) help a shot by $shooter (TargetingArrayHandler::getHitBonus): its own ship's, or an escort array's ship of its team within 5 hexes?
    public static function helps(AIView $view, $unit, GromeTargetingArray $array, $shooter)
    {
        if ($shooter instanceof FighterFlight) return false;
        if ((int)$shooter->id === (int)$unit->id) return true;
        return (bool)$array->escortArray && $shooter->team == $unit->team && $unit->getHexPos()->distanceTo($shooter->getHexPos()) <= 5;
    }

    //The outputs of the arrays $placed at a target that help a shot by $shooter.
    private static function outputsFor(AIView $view, $shooter, array $placed)
    {
        $outputs = array();
        foreach ($placed as $one) {
            if (self::helps($view, $one['unit'], $one['weapon'], $shooter)) $outputs[] = $one['output'];
        }
        return $outputs;
    }

    //TargetingArrayHandler::sortByOutput: best first, each one point less than the one before (never below 0), summed - in d20 points.
    public static function points(array $outputs)
    {
        rsort($outputs);
        $sum = 0;
        foreach (array_values($outputs) as $rank => $output) $sum += max(0, (int)$output - $rank);
        return $sum;
    }

    /* What $array adds at a target: over the planned shots there ($shots) by the shooters it helps, each shot's damage x the chance it
       gains / its chance - the gain the d20 points it adds to those of the arrays already there ($placed) that help the same shooter,
       5% each, never past 100. */
    private static function gain(AIView $view, array $array, array $shots, array $placed)
    {
        $gain = 0.0;
        $output = self::output($array['weapon']);
        if ($output <= 0) return 0.0;
        foreach ($shots as $shot) {
            if (!self::helps($view, $array['unit'], $array['weapon'], $shot['shooter'])) continue;
            $outputs = self::outputsFor($view, $shot['shooter'], $placed);
            $room = max(0.0, 100.0 - $shot['chance']);
            $was = min($room, 5.0 * self::points($outputs));
            $outputs[] = $output;
            $now = min($room, 5.0 * self::points($outputs));
            if ($now > $was) $gain += $shot['damage'] * ($now - $was) / $shot['chance'];
        }
        return $gain;
    }

    //For tac_ai_log.
    public static function describe()
    {
        $l = self::$last;
        if ($l['arrays'] == 0) return '';
        return 'Targeting Arrays: ' . $l['fired'] . ' of ' . $l['arrays'] . ' fired at ' . $l['targets'] . ' targets (+' . round($l['gain'], 1) . ' planned damage)';
    }
}
