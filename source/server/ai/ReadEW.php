<?php
/**
 * CPU opponent - READING THE ENEMY'S EW IN MOVEMENT (TACTICAL_AI_PLAN.md section 10.19, plans/READ_EW_DESIGN.md - approved 2026-12-18; the
 * skill 'readEW', Normal and Hard).
 *
 * The user, 2026-12-18: "In real game against players when the Movement phase starts you have all the EW information from the enemies.
 * Ships which have low DEW and you have at least soft-locked will be prioritised for approaching and lining up weapons. Fighters will try
 * and avoid ships with a lot of CCEW, but close in on ships that have fewer or no CCEW. If an enemy ship has hard-locked you then you would
 * generally want to try to move further away, present an undamaged side ..."
 *
 * Every place was already priced with the engine's own hit formula on this turn's EW (AIView::estimate - OEW, the no-lock penalty, DEW,
 * CCEW within 10 hexes). What the bot could not read was WHERE the enemy's fire goes: a ship counted every enemy gun as aimed at it alone.
 *
 * THE LOCK WEIGHT (design 2): w(e, u) = AIConfig::EW_LOCK_WEIGHT when the enemy e holds a lock on the bot's unit u this turn - the engine's
 * own measure, e->getOEW(u) >= 1 (its CCEW for a flight within 10 hexes, the Aegis pod's bonus too) - else 1. It weighs u's share of each
 * of e's guns (FlightWing::share - design 3, option C, the user's choice): a fake lock moves the share, never the damage a shot does.
 */
class ReadEW
{
    //Is the seat's level reading the enemy's EW (the skill 'readEW')?
    public static function on(AIView $view)
    {
        return (bool)$view->skill('readEW');
    }

    /* The lock weight (design 2) of the enemy $enemy's fire at the bot's unit $unit, where both stand now: EW_LOCK_WEIGHT when $enemy holds
       a lock on it this turn, else 1 - and 1 with the skill off. An enemy flight carries no OEW: its fire is never read as aimed. */
    public static function weight(AIView $view, $enemy, $unit)
    {
        if (!self::on($view)) return 1.0;
        return ((float)$enemy->getOEW($unit, $view->turn) >= 1) ? (float)AIConfig::EW_LOCK_WEIGHT : 1.0;
    }

    /* weight() for each enemy of a decider's enemy list ($enemies: index => array('unit' => ...)) at $unit: index => weight. Empty with the
       skill off (every weight 1 - FlightWing::danger reads a missing one as 1). */
    public static function weights(AIView $view, array $enemies, $unit)
    {
        if (!self::on($view)) return array();
        $out = array();
        foreach ($enemies as $e => $enemy) $out[$e] = self::weight($view, $enemy['unit'], $unit);
        return $out;
    }

    /* THE COVER over an enemy unit $target (design 7; the user: "Fighters will try and avoid ships with a lot of CCEW, but close in on ships
       that have fewer or no CCEW"): EW_CCEW_HEXES x the CCEW this turn of every enemy ship within 10 hexes of the hex $flight would attack
       $target from (attackHex - $range hexes from it, on the line to the flight) - a ship's CCEW counts against a flight within 10 hexes of
       THAT SHIP (ShipClasses::getOEW), not of the target - $target itself included when it reaches, all where they stand now; no flight's
       (a flight has none), no mine's. In hexes: a flight closing counts it as that many hexes more to go (FlightDecider::judge 'shortEW').
       $range: the flight's reach in judge()'s closing term - its longest gun's range, 0 with no gun; with the skill 'flightSetup' that
       target's fighting range (FlightDecider::context()'s 'fightRange' - plan 10.23 follow-up, 2026-12-20: fighter guns have no hard range,
       so the longest gun's range put the attack hex on the target's own). (2026-12-18, the user: the deferred
       minor remedied - as first built it counted the ships within 10 hexes of the target, so a CCEW ship beyond the target counted and
       one between it and the flight, further than 10 from the target, did not.) */
    public static function cover(AIView $view, $target, $flight, $range)
    {
        $from = self::attackHex($target->getHexPos(), $flight->getHexPos(), $range);
        $ccew = 0;
        foreach ($view->enemies() as $enemy) {
            if ($enemy instanceof FighterFlight || !empty($enemy->mine)) continue;
            if ($enemy->getHexPos()->distanceTo($from) > 10) continue;
            foreach ($enemy->EW as $entry) {
                if ($entry->type === 'CCEW' && (int)$entry->turn === (int)$view->turn) $ccew += (float)$entry->amount;
            }
        }
        return AIConfig::EW_CCEW_HEXES * $ccew;
    }

    /* The hex a flight at $flightAt attacks the target at $targetAt from, for cover(): $range hexes from the target on the straight line to
       the flight (ShipDecider::rayHexes - plan 10.16's line); the target's own hex at range 0; the flight's own hex when it is no further
       off than $range already. */
    public static function attackHex(OffsetCoordinate $targetAt, OffsetCoordinate $flightAt, $range)
    {
        $range = (int)floor($range);
        $d = (int)$targetAt->distanceTo($flightAt);
        if ($range <= 0) return $targetAt;
        if ($range >= $d) return $flightAt;
        $ray = ShipDecider::rayHexes($targetAt, $flightAt, $range);
        return isset($ray[$range]) ? $ray[$range] : $targetAt;
    }

    /* ShipDecider::context()'s enemy list with only this turn's guns: each 'arced' / 'any' list kept to the kinds loaded now ('now'),
       re-indexed - FlightDecider::incoming prices every kind it is given, ShipDecider::incoming only those. Every other key as it was. */
    public static function nowOnly(array $enemies)
    {
        $out = array();
        foreach ($enemies as $e => $enemy) {
            foreach (array('arced', 'any') as $list) {
                $kept = array();
                foreach ($enemy[$list] as $kind) {
                    if ($kind['now']) $kept[] = $kind;
                }
                $enemy[$list] = $kept;
            }
            $out[$e] = $enemy;
        }
        return $out;
    }

    /* THE SHIP'S SIDE (design 4) for ShipDecider::context(): null with the skill off. Else array('enemies' => nowOnly($enemies), 'absorb' =>
       e => k => what the side absorbs of each enemy gun kind's fire this turn (FlightWing::absorbed: one gun's expected damage x worth x the
       enemy's lock weight, summed over the side's units where the Fire phase finds them), 'units' => how many of them some enemy gun reaches,
       'locks' => e => the enemy's lock weight on $ship, 'side' => the side's units - absorbedAt asks them again). The side (FlightWing::side:
       the bot's units and its teammates', never its flights still to move) is asked first, OUTSIDE atFireTime - inside it every unit it
       stood reads as moved. Only this turn's danger is shared: next turn's (ShipDecider::nextTerms) is a guess about guns that have not
       fired yet. */
    public static function prepareShip(AIView $view, $ship, array $enemies)
    {
        if (!self::on($view)) return null;
        $units = FlightWing::side($view, $ship);
        $now = self::nowOnly($enemies);
        $fixed = $view->atFireTime(function () use ($view, $units, $now) {
            return FlightWing::absorbed($view, $units, $now);
        }, array((int)$ship->id));
        return array('enemies' => $now, 'absorb' => $fixed['absorb'], 'units' => $fixed['units'], 'locks' => self::weights($view, $enemies, $ship),
            'side' => $units);
    }

    /* What the side absorbs of enemy $e's fire (its index in $share['enemies']) with $e stood where it is NOW: k => as prepareShip's 'absorb'
       for $e alone - empty when no unit of the side is in its reach. For Hard's one-ply reply (ShipDecider::fireTerms, the skill 'bestReply'):
       the enemy is put on its reply hex first, the side's units where the Fire phase finds them (inside judgeAll's atFireTime) - who else it
       reaches, and its CCEW lock on the side's flights, change as it closes. (2026-12-18, the user: the deferred minor remedied - as first
       built the reply was shared out by the absorption at the enemy's straight-on place.) */
    public static function absorbedAt(AIView $view, array $share, $e)
    {
        $fixed = FlightWing::absorbed($view, $share['side'], array($e => $share['enemies'][$e]));
        return isset($fixed['absorb'][$e]) ? $fixed['absorb'][$e] : array();
    }

    /* The deciding ship's danger from enemy $e (its index in $share['enemies']), the ship stood where it is judged: array('shared' => each gun
       kind's share of its fire (FlightWing::share - the ship's one x $worth x the enemy's lock weight on it, against the side's absorption)
       x one x guns, summed; 'alone' => the same with every share 1 - ShipDecider::incoming's sum, in the same order). $share: prepareShip's;
       $clear: the enemy's line to the ship; $worth: the ship's worth per point. */
    public static function shipDanger(AIView $view, $ship, array $share, $e, $clear, $worth)
    {
        $lock = isset($share['locks'][$e]) ? $share['locks'][$e] : 1.0;
        $shared = 0;
        $alone = 0;
        foreach (FlightDecider::incoming($view, $ship, array($e => $share['enemies'][$e]), array($e => $clear)) as $in) {
            $absorbed = isset($share['absorb'][$e][$in['k']]) ? $share['absorb'][$e][$in['k']] : 0;
            $shared += FlightWing::share($in['one'] * $worth * $lock, $absorbed) * $in['one'] * $in['count'];
            $alone += $in['one'] * $in['count'];
        }
        return array('shared' => $shared, 'alone' => $alone);
    }
}
