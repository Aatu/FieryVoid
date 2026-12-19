<?php declare(strict_types=1);
/**
 * CPU opponent - the GROME TARGETING ARRAY and the AEGIS SENSOR POD, in the Fire phase (W6 - TACTICAL_AI_PLAN.md 10.10, "W6 as built").
 *
 * A Targeting Array (GromeTargetingArray) is fired like a gun - an ordinary order at an enemy unit, range 15 (45 on a base), no fire
 * control against a fighter, always hits (its own calculateHitBase: 100) and does no damage. What it does is the server's
 * TargetingArrayHandler::getHitBonus, asked in Weapon::calculateHitBase of every other shot this turn: a shot gets the output of each array
 * fired at ITS target - an array of the shooter's own ship, or an ESCORT array (escortArray) of a ship of its team within 5 hexes of it -
 * the best array its full output, the next one point less, and so on (sortByOutput), in d20 points: an array of output 2 is +10%. A
 * fighter's shot gets nothing. Since 2026-12-07 the page counts an array already ordered this turn in its hit chances
 * (weaponManager.getTargetingArrayBonus) - this decider does not depend on that.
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
 * The AEGIS SENSOR POD (the user, 2026-12-06: "still good to have the AI use it like a Targeting Array") - the EA Hyperion Aegis's two (the
 * Nexus Brixadii escorts carry them too): an order at an enemy FLIGHT, priced and aimed under the same ruling - see pods().
 *
 * NOT YET (the ruling): choosing the guns' targets with the bonus in view (gathering the fleet's fire on an array's target), a slow gun
 * fired below its floor because an array would lift it, and the Haphazard Targeting malfunction (d6 / d8 - left to chance). For the pods:
 * a gun the plan left out at a flight because its chance was too low without the pod, the ship's own missiles already launched at the
 * flight (they take the ship's OEW too), and EW chosen in Initial Orders with the pods in view (EWDecider still locks a flight a pod covers).
 */
class TargetingArrayDecider
{
    //What the last plan did, for tac_ai_log.
    public static $last = array('arrays' => 0, 'fired' => 0, 'targets' => 0, 'gain' => 0.0, 'pods' => 0, 'podsFired' => 0, 'flights' => 0, 'podGain' => 0.0);

    /* The arrays' and the pods' rows, in FireDecider::plan's shape - array('unit', 'weapon', 'fighter' => null, 'target', 'mode', 'chance',
       'orders', 'shots', 'damageclass', 'damage' (the planned damage it should add), 'score', 'targeting' => array('points' => the d20 points
       an array adds to its own ship's shots there) or array('oew' => a pod's output)). $plan: the guns' plan (FireDecider::plan, before
       them). */
    public static function plan(AIView $view, array $plan): array
    {
        self::$last = array('arrays' => 0, 'fired' => 0, 'targets' => 0, 'gain' => 0.0, 'pods' => 0, 'podsFired' => 0, 'flights' => 0, 'podGain' => 0.0);
        if ($view->ballistics) return array();

        $arrays = array();
        $pods = array();
        foreach ($view->myUnits() as $unit) {
            if ($unit instanceof FighterFlight) continue;
            foreach ($view->weapons($unit) as $mount) { //(weaponBlock: loaded, on, whole, not ordered already)
                if ($mount['fighter'] !== null) continue;
                if ($mount['weapon'] instanceof GromeTargetingArray) $arrays[] = array('unit' => $unit, 'weapon' => $mount['weapon']);
                else if ($mount['weapon'] instanceof AegisSensorPod) $pods[] = array('unit' => $unit, 'weapon' => $mount['weapon']);
            }
        }
        self::$last['arrays'] = count($arrays);
        self::$last['pods'] = count($pods);
        return array_merge(self::arrays($view, $plan, $arrays), self::pods($view, $plan, $pods));
    }

    // ------------------------------------------------------------------ the Grome Targeting Arrays

    private static function arrays(AIView $view, array $plan, array $arrays): array
    {
        if (count($arrays) == 0) return array();

        //the planned shots an array can help, by target: array('shooter', 'chance', 'damage')
        $helped = array();
        foreach ($plan as $row) {
            if (isset($row['hex']) || $row['target'] === null || $row['weapon']->isRammingAttack || self::isTargeter($row['weapon'])) continue;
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
    public static function output(GromeTargetingArray $weapon): int
    {
        return max(0, (int)$weapon->getOutput());
    }

    //Does $array (on $unit) help a shot by $shooter (TargetingArrayHandler::getHitBonus): its own ship's, or an escort array's ship of its team within 5 hexes?
    public static function helps(AIView $view, BaseShip $unit, GromeTargetingArray $array, BaseShip $shooter): bool
    {
        if ($shooter instanceof FighterFlight) return false;
        if ((int)$shooter->id === (int)$unit->id) return true;
        return (bool)$array->escortArray && $shooter->team == $unit->team && $unit->getHexPos()->distanceTo($shooter->getHexPos()) <= 5;
    }

    //The outputs of the arrays $placed at a target that help a shot by $shooter.
    private static function outputsFor(AIView $view, BaseShip $shooter, array $placed): array
    {
        $outputs = array();
        foreach ($placed as $one) {
            if (self::helps($view, $one['unit'], $one['weapon'], $shooter)) $outputs[] = $one['output'];
        }
        return $outputs;
    }

    //TargetingArrayHandler::sortByOutput: best first, each one point less than the one before (never below 0), summed - in d20 points.
    public static function points(array $outputs): int
    {
        rsort($outputs);
        $sum = 0;
        foreach (array_values($outputs) as $rank => $output) $sum += max(0, (int)$output - $rank);
        return $sum;
    }

    /* What $array adds at a target: over the planned shots there ($shots) by the shooters it helps, each shot's damage x the chance it
       gains / its chance - the gain the d20 points it adds to those of the arrays already there ($placed) that help the same shooter,
       5% each, never past 100. */
    private static function gain(AIView $view, array $array, array $shots, array $placed): int|float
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

    // ------------------------------------------------------------------ the Aegis Sensor Pods

    /* THE AEGIS SENSOR POD (specialWeapons.php): an ordinary order at an enemy unit - fire control 0 / - / -, so a FLIGHT alone - range 10,
       always hits (its calculateHitBase: 100), no damage. What it does is in the SHOOTER's getOEW (BaseShip - the 'BonusOEW' ability): a
       shot of the pod's OWN ship at the flight a pod of that ship has fired at this turn (the pod's first 'normal' order) takes as its OEW
       the larger of the pod's output (3) and the OEW + CCEW the ship holds there (CCEW within 10 hexes) - never both; several pods at one
       flight, the best one. No other ship's shot gains, nor a flight's. (The page previews it since 2026-12-07 - weaponManager.getAegisPodOEW.) Until 2026-12-06 a pod went into the
       greedy pick as a 1-damage token at 100% (AIView::damagePerHit counts an effect weapon so) - both pods, at any flight in reach,
       whether or not the ship's guns fired there or it held 3 OEW already (FireDecider leaves it out of the pick now).
       OEW is worth more than a d20 point a point: below 1 a shot has no lock (its range penalty doubled - Weapon::calculateHitBase,
       noLockPenalty), and SOEW needs a lock. So a pod is priced EXACTLY: its order put on the board for the moment, each planned shot of its
       ship at that flight priced again (AIView::reprice - the engine's own formula), and the order taken off again (worth). Under the
       arrays' ruling ("Fire at main target"): after the guns, each pod fires at the flight where its ship's planned shots gain the most -
       the sum of each shot's planned damage x the share of its expected damage the pod adds. Greedy, the best (pod, flight) first, booked,
       the rest priced again: a second pod adds nothing where the first already is (the server takes the best pod) and goes to another
       flight, or holds. A pod nothing gains from is not fired - its ship holds 3 or more there already, or its shots there hit anyway. The
       same at every level.
       Its OutputReduced3 critical ("so this works to make it cease to function") switches it off: getOEW reads getOutput() (it read the
       raw $output until the user's fix of 2026-12-06), and so does podOutput - a pod at 0 is never fired. */
    private static function pods(AIView $view, array $plan, array $pods): array
    {
        if (count($pods) == 0) return array();

        //the planned shots of each pod's ship at an enemy flight: unit id => flight id => rows
        $helped = array();
        foreach ($plan as $row) {
            if (isset($row['hex']) || !($row['target'] instanceof FighterFlight) || $row['unit'] instanceof FighterFlight) continue;
            if ($row['weapon']->isRammingAttack || self::isTargeter($row['weapon']) || $row['damage'] <= 0 || $row['chance'] <= 0) continue;
            $helped[(int)$row['unit']->id][(int)$row['target']->id][] = $row;
        }
        if (count($helped) == 0) return array();

        //each pod's legal flights among those its ship fires at (AIView::shot: range, line of sight, fire control)
        $options = array();
        foreach ($pods as $index => $pod) {
            $unitId = (int)$pod['unit']->id;
            if (!isset($helped[$unitId]) || self::podOutput($pod['weapon']) <= 0) continue;
            foreach (array_keys($helped[$unitId]) as $flightId) {
                $shot = $view->shot($pod['unit'], $pod['weapon'], $view->gamedata->getShipById($flightId), 1);
                if ($shot !== null) $options[$index][$flightId] = $shot;
            }
        }

        $base = array();   //"unit:flight" => each helped shot's expected damage with no pod there (worth)
        $placed = array(); //"unit:flight" => the pods fired there
        $flights = array();
        $rows = array();
        while (count($options) > 0) {
            $best = null;
            foreach ($options as $index => $targets) {
                $unit = $pods[$index]['unit'];
                foreach (array_keys($targets) as $flightId) {
                    $key = $unit->id . ':' . $flightId;
                    $flight = $view->gamedata->getShipById($flightId);
                    $shots = $helped[(int)$unit->id][$flightId];
                    if (!isset($base[$key])) $base[$key] = self::worth($view, $unit, $flight, $shots, array());
                    $there = isset($placed[$key]) ? $placed[$key] : array();
                    $was = (count($there) > 0) ? self::worth($view, $unit, $flight, $shots, $there) : $base[$key];
                    $now = self::worth($view, $unit, $flight, $shots, array_merge($there, array($pods[$index]['weapon'])));
                    $gain = 0.0;
                    foreach ($shots as $i => $shot) {
                        if ($base[$key][$i] > 0 && $now[$i] > $was[$i]) $gain += $shot['damage'] * ($now[$i] - $was[$i]) / $base[$key][$i];
                    }
                    if ($gain > 0 && ($best === null || $gain > $best['gain'])) $best = array('index' => $index, 'target' => $flightId, 'gain' => $gain);
                }
            }
            if ($best === null) break; //nothing left gains from a pod: the rest are not fired

            $pod = $pods[$best['index']];
            $shot = $options[$best['index']][$best['target']];
            $placed[$pod['unit']->id . ':' . $best['target']][] = $pod['weapon'];
            $flights[$best['target']] = true;
            $rows[] = array(
                'unit' => $pod['unit'], 'weapon' => $pod['weapon'], 'fighter' => null, 'target' => $view->gamedata->getShipById($best['target']),
                'mode' => (int)$shot['mode'], 'chance' => $shot['chance'], 'orders' => $shot['orders'], 'shots' => $shot['shots'],
                'damageclass' => $shot['damageclass'], 'damage' => $best['gain'], 'score' => $best['gain'],
                'targeting' => array('oew' => self::podOutput($pod['weapon']))
            );
            self::$last['podGain'] += $best['gain'];
            unset($options[$best['index']]);
        }
        self::$last['podsFired'] = count($rows);
        self::$last['flights'] = count($flights);
        return $rows;
    }

    //The pod's output as BaseShip::getOEW reads it: getOutput() - an OutputReduced3 critical switches the pod off (0). Never below 0.
    public static function podOutput(AegisSensorPod $pod)
    {
        return max(0, (int)$pod->getOutput());
    }

    /* The expected damage of each of $shots (planned rows of $unit at $flight; their keys kept) priced again with an order of each pod of
       $pods at $flight on the board for the moment - as the commit would store it (BaseShip::getOEW reads the pod's first 'normal' order of
       the turn; weaponBlock leaves only pods with no order yet) - and taken off again whatever happens. $pods empty: as planned. */
    private static function worth(AIView $view, $unit, $flight, array $shots, array $pods)
    {
        $orders = array();
        foreach ($pods as $pod) {
            $order = new FireOrder(-1, 'normal', $unit->id, $flight->id, $pod->id, -1, $view->turn, 1, 0, 0, 1, 0, 0, 0, 0, null, -1);
            $pod->fireOrders[] = $order;
            $orders[] = array($pod, $order);
        }
        try {
            $worth = array();
            foreach ($shots as $i => $shot) {
                $priced = $view->reprice($unit, $shot['weapon'], $flight, $shot['mode']);
                $worth[$i] = ($priced !== null) ? (float)$priced['damage'] : 0.0;
            }
            return $worth;
        } finally {
            foreach ($orders as $placed) {
                list($pod, $order) = $placed;
                $pod->fireOrders = array_values(array_filter($pod->fireOrders, function ($one) use ($order) { return $one !== $order; }));
            }
        }
    return null; }

    //A weapon this decider aims (no gun of the plan, and nothing it helps): a Targeting Array, an Aegis Sensor Pod.
    public static function isTargeter(ShipSystem $weapon): bool
    {
        return $weapon instanceof GromeTargetingArray || $weapon instanceof AegisSensorPod;
    }

    //For tac_ai_log ('' when the bot has neither).
    public static function describe(): string
    {
        $l = self::$last;
        $parts = array();
        if ($l['arrays'] > 0) $parts[] = 'Targeting Arrays: ' . $l['fired'] . ' of ' . $l['arrays'] . ' fired at ' . $l['targets'] . ' targets (+' . round($l['gain'], 1) . ' planned damage)';
        if ($l['pods'] > 0) $parts[] = 'Aegis Sensor Pods: ' . $l['podsFired'] . ' of ' . $l['pods'] . ' fired at ' . $l['flights'] . ' flights (+' . round($l['podGain'], 1) . ' planned damage)';
        return implode('; ', $parts);
    }
}
