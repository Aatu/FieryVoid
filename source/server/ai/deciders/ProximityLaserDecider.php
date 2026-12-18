<?php declare(strict_types=1);
/**
 * CPU opponent - the PROXIMITY LASER (Kor-Lyan, Hyach), in Initial Orders (W7 - TACTICAL_AI_PLAN.md 10.10, "W7 as built").
 *
 * ProximityLaserNew - the one system that replaced the old launcher pair (the user, 2026-11-28: the two-system ProximityLaser +
 * ProximityLaserLauncher is commented out of every hull). A player fires it with TWO orders, both in Initial Orders (AIView::laserHex,
 * AIView::laserShot): first a HEX within 30 of the ship, in the laser's arc and in clear sight of it - the 'Targeter', the point the
 * laser will fire FROM - then an enemy SHIP (none for fighters: its fire control is null there), the laser shot itself. In the Fire
 * phase it fires from the hex at wherever the ship has ended (ProximityLaserNew::getFiringHex): its range penalty 1/2 a hex counted
 * from the hex, no OEW, a sure miss when the line from the hex is blocked - and when the target has ended more than 30 hexes from
 * where the shooter launched (Weapon::isInDistanceRange). Uninterceptable; ten shots of ammunition, three turns to load.
 *
 * THE GUESS is the one Initial Orders makes everywhere (AoEDecider, EWDecider): the target flies straight on (AIView::straightOn). The
 * hex is the legal one within AIConfig::PROXIMITY_HEX_RINGS of that end where the laser's shot there is worth most (AIView::laserShot
 * priced at the guessed end - the engine's own formula), the nearest to the guess among equals: on it when it can be, since every hex
 * of range costs the shot 1/2 a point.
 *
 * THE DECISION is a launch's (BallisticDecider's): a shot at the guessed end at the launch floor (BallisticDecider::floor) or better,
 * valued as FireDecider values a shot (FireDecider::score - worth, focus, threat), greedy over the lasers - the best (laser, ship) left,
 * its damage booked against the ship, then the next. Ammunition is spent freely until it is gone (the user's E2 ruling).
 *
 * LEGALITY IS THE PAGE'S: tests/ai/fireOracle.js clicks every hex the harness asks of laserHex through weaponManager.targetHex, and the
 * ship after it through targetShip, and the plan's two orders through both (replayLasers).
 */
class ProximityLaserDecider
{
    //What the last plan did, for tac_ai_log.
    public static $last = array('lasers' => 0, 'targets' => 0);

    /* The plan: a list of array('unit', 'weapon', 'target', 'hex' (the Targeter's), 'targeter' (AIView::laserHex's answer), 'shot'
       (AIView::laserShot's at the guessed end), 'score'). $view: Initial Orders. */
    public static function plan(AIView $view): array
    {
        self::$last = array('lasers' => 0, 'targets' => 0);
        if (!$view->ballistics) return array();

        $lasers = array();
        foreach ($view->myUnits() as $unit) {
            if ($unit instanceof FighterFlight || $view->unitBlock($unit) !== null) continue;
            foreach ($view->mounts($unit) as $mount) {
                if ($mount['fighter'] === null && $mount['weapon'] instanceof ProximityLaserNew) $lasers[] = array('unit' => $unit, 'weapon' => $mount['weapon']);
            }
        }
        if (count($lasers) == 0) return array();

        $enemies = array();
        $state = array();
        $maxThreat = 0;
        foreach ($view->enemies() as $enemy) {
            if ($enemy instanceof FighterFlight || !empty($enemy->mine) || $enemy->isTerrain()) continue;
            $row = AIView::straightOn($enemy, $view->turn);
            $enemies[(int)$enemy->id] = array('unit' => $enemy, 'at' => ($row !== null) ? $row->position : $enemy->getHexPos());
            $state[(int)$enemy->id] = array('health' => $view->healthLeft($enemy), 'value' => $view->value($enemy), 'threat' => $view->threat($enemy), 'booked' => 0);
            $maxThreat = max($maxThreat, $state[(int)$enemy->id]['threat']);
        }
        if (count($enemies) == 0) return array();

        //each laser's best hex at each ship: laser index => enemy id => array('hex', 'targeter', 'shot')
        $options = array();
        foreach ($lasers as $index => $laser) {
            foreach ($enemies as $id => $enemy) {
                $best = self::bestHex($view, $laser['unit'], $laser['weapon'], $enemy['unit'], $enemy['at']);
                if ($best !== null && $best['shot']['chance'] >= BallisticDecider::floor($view, $enemy['unit'])) $options[$index][$id] = $best;
            }
        }

        $plan = array();
        while (count($options) > 0) {
            $pick = null;
            foreach ($options as $index => $byTarget) {
                foreach ($byTarget as $id => $option) {
                    $score = FireDecider::score(array('damage' => $option['shot']['damage']), $state[$id], $maxThreat, FireDecider::isHeavy($lasers[$index]['weapon']));
                    if ($score > 0 && ($pick === null || $score > $pick['score'])) $pick = array('index' => $index, 'id' => $id, 'score' => $score);
                }
            }
            if ($pick === null) break;
            $option = $options[$pick['index']][$pick['id']];
            $state[$pick['id']]['booked'] += $option['shot']['damage'];
            $plan[] = array('unit' => $lasers[$pick['index']]['unit'], 'weapon' => $lasers[$pick['index']]['weapon'], 'target' => $enemies[$pick['id']]['unit'],
                'hex' => $option['hex'], 'targeter' => $option['targeter'], 'shot' => $option['shot'], 'score' => $pick['score']);
            unset($options[$pick['index']]);
        }

        $targets = array();
        foreach ($plan as $row) $targets[(int)$row['target']->id] = true;
        self::$last = array('lasers' => count($plan), 'targets' => count($targets));
        return $plan;
    }

    /* The hex the laser should fire at $target from, guessed to end at $at: the legal hex within PROXIMITY_HEX_RINGS of it whose shot
       is worth most there, the nearest to $at among equals, then the first in ring order. array('hex', 'targeter', 'shot'), or null
       when no hex near it gives a shot at all. */
    public static function bestHex(AIView $view, BaseShip $unit, Weapon $laser, BaseShip $target, OffsetCoordinate $at): ?array
    {
        $best = null;
        foreach (self::rings($at, AIConfig::PROXIMITY_HEX_RINGS) as $hex) {
            $targeter = $view->laserHex($unit, $laser, $hex);
            if ($targeter === null) continue;
            $shot = $view->laserShot($unit, $laser, $hex, $target, $at);
            if ($shot === null || $shot['damage'] <= 0) continue;
            if ($best !== null && $shot['damage'] <= $best['shot']['damage']) continue;
            $best = array('hex' => $hex, 'targeter' => $targeter, 'shot' => $shot);
        }
        return $best;
    }

    //Every hex within $radius of $centre, ring by ring - the centre first, then each ring in its walk.
    private static function rings(OffsetCoordinate $centre, int $radius): array
    {
        $hexes = array($centre->q . ',' . $centre->r => $centre);
        $frontier = array($centre);
        for ($ring = 1; $ring <= $radius; $ring++) {
            $next = array();
            foreach ($frontier as $hex) {
                for ($direction = 0; $direction < 6; $direction++) {
                    $step = $hex->moveToDirection($direction);
                    $key = $step->q . ',' . $step->r;
                    if (isset($hexes[$key])) continue;
                    $hexes[$key] = $step;
                    $next[] = $step;
                }
            }
            $frontier = $next;
        }
        return array_values($hexes);
    }

    /* The plan as the entries' systems: unit id => weapon id => array('id', 'fireOrders') - the page's two orders in the order its clicks
       make them: the Targeter (ballistic, no unit, the hex in x / y, the note 'split' - doMultipleHexFireOrders), then the laser shot at
       the ship (one shot, damage class 'Laser', the note 'Split' - doMultipleFireOrders). The server reads the first as the hex to fire
       from (ProximityLaserNew::calculateHitBase: "First fire order is always hex target"). */
    public static function systems(array $plan, int|float|null $turn): array
    {
        $out = array();
        foreach ($plan as $p) {
            $first = AIOrderBuilder::fire($p['unit']->id, -1, $p['weapon']->id, $turn, $p['targeter']['mode'], $p['targeter']['shots'], 'Targeter', 'ballistic', 'split');
            $first['x'] = (int)$p['hex']->q;
            $first['y'] = (int)$p['hex']->r;
            $second = AIOrderBuilder::fire($p['unit']->id, $p['target']->id, $p['weapon']->id, $turn, $p['shot']['mode'], 1, 'Laser', 'ballistic', 'Split');
            $out[(int)$p['unit']->id][(int)$p['weapon']->id] = array('id' => (int)$p['weapon']->id, 'fireOrders' => array($first, $second));
        }
        return $out;
    }
}
