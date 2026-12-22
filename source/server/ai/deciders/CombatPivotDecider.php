<?php declare(strict_types=1);
/**
 * CPU opponent - a fighter flight's COMBAT PIVOTS in the Firing phase (TACTICAL_AI_PLAN.md 10.10, G4a; the user, 2026-12-06: "Saving
 * 6 thrust allows a flight to react in the firing phase with a combat pivot(s) and pivot to face the attacking enemy flight from any
 * direction so they can shoot back").
 *
 * A flight may turn a hex side at a time in the Fire phase, before it declares its direct fire (weaponManager.canCombatTurn), for its
 * combat pivot cost a step (movement.js getCombatPivotCost: 1.5 x its pivot cost, rounded up - 2 for most fighters, 3 for shuttles;
 * an Expert Coordinator halves it). Every flight is agile: each pivot changes its facing at once. Its fire that turn is at -1 (5%) for
 * any number of them (Weapon::calculateHitBase - waived by an Expert Coordinator short of a full 180). Thrust left after Movement is
 * worth nothing once the turn ends, so the -5% is the only price.
 *
 * Each flight with the thrust for a pivot, and an enemy in reach of one of its guns but outside that gun's arc (otherwise no facing can
 * add a shot), is priced at every facing its thrust can turn it to - fewest pivots first, one way and the other - by the fleet's whole
 * fire plan (FireDecider::plan, then planWorth: what the guns would do, interception, focus and overkill counted, the -1 included since
 * the pivot rows stand on the flight while it is priced). It turns only where the plan is worth COMBAT_PIVOT_MARGIN more than without;
 * one flight at a time, each later one priced with the earlier ones' pivots kept.
 *
 * The rows are the page's own (movement.js doPivot in gamephase 3): pivotleft / pivotright, value 'combatpivot', on the hex, heading
 * and speed of the flight's last row, the new facing, the cost required and paid in full. The server keeps them for a flight (Movement::
 * validateMovement, phase 3) and checks no flight's thrust - the page is the judge, so legality is mirrored here (canPivot) and proved by
 * the fire pair. Not done: a Redline Pilot's pivot without the thrust for it (-15% - never worth it for a facing), and the facing's own
 * defence (the forward / side profile shown to the enemy's guns) - only the flight's fire is priced.
 *
 * G4b - the same pivots on the ENEMY's side (enemyPivots, danger; the skill 'enemyPivots', Normal and Hard): a moved enemy flight's
 * thrust left is public, so the danger FlightDecider::judge and ShipDecider::incoming price from it is the best for it of its facing
 * and every facing its pivots reach - its arcs turned, its fire at the -1. Easy judges it by its arcs as it stands.
 *
 * The decision is made on the bot's own MASKED view of the game (principle P2).
 */
class CombatPivotDecider
{
    //What the last plan() did, for tac_ai_log: flights that could have gained by a pivot, flights turned, pivots made, facings priced.
    public static $last = array('flights' => 0, 'turned' => 0, 'pivots' => 0, 'priced' => 0);

    //A turn needs at most this many pivots: three either way reach the facing opposite, and every other facing in fewer.
    const MOST = 3;

    /* The bot's flights turned in the Fire phase: unit id => the rows posted for it (AIOrderBuilder::move's shape, as doPivot builds them).
       The pivots are LEFT on each flight in $view's gamedata, so the fire plan made after this one aims from the new facing, at the -1. */
    public static function plan(AIView $view): array
    {
        self::$last = array('flights' => 0, 'turned' => 0, 'pivots' => 0, 'priced' => 0);
        if (!$view->skill('combatPivots') || (int)$view->gamedata->phase !== 3) return array();

        $flights = array();
        foreach ($view->myUnits() as $unit) {
            if (!($unit instanceof FighterFlight)) continue;
            $most = self::affordable($view, $unit);
            if ($most > 0 && self::outOfArc($view, $unit)) $flights[] = array($unit, $most);
        }
        self::$last['flights'] = count($flights);
        if (count($flights) == 0) return array();

        $summary = FireDecider::$lastSummary; //plan() writes its own line each time it is asked; the final plan's is the one kept
        $out = array();
        InterceptModel::keepValues(); //the plans below differ by one flight's pivots only: a volley's value is worked out once
        try {
            $worth = FireDecider::planWorth($view, FireDecider::plan($view));
            foreach ($flights as $pair) {
                list($flight, $most) = $pair;
                $best = null;
                $bestWorth = $worth;
                foreach (self::turns($most) as $turn) {
                    $added = self::pivot($view, $flight, $turn[0], $turn[1]);
                    try {
                        $priced = FireDecider::planWorth($view, FireDecider::plan($view));
                    } finally {
                        array_splice($flight->movement, -$added);
                    }
                    self::$last['priced']++;
                    if ($priced > $bestWorth && $priced > $worth * (1 + AIConfig::COMBAT_PIVOT_MARGIN)) {
                        $best = $turn;
                        $bestWorth = $priced;
                    }
                }
                if ($best === null) continue;
                $added = self::pivot($view, $flight, $best[0], $best[1]); //kept: the next flight is priced with it, and so is the final plan
                $out[(int)$flight->id] = self::posted($view, array_slice($flight->movement, -$added));
                $worth = $bestWorth;
                self::$last['turned']++;
                self::$last['pivots'] += $best[1];
            }
        } finally {
            InterceptModel::dropValues();
            FireDecider::$lastSummary = $summary;
        }
        return $out;
    }

    //One line about the last plan(), for FireDecider's summary ('' when no flight could have gained by a pivot).
    public static function describe(): string
    {
        $l = self::$last;
        if ($l['flights'] == 0) return '';
        return $l['turned'] . ' of ' . $l['flights'] . ' flights combat pivoting (' . $l['pivots'] . ' pivots, ' . $l['priced'] . ' facings priced)';
    }

    /* The turns $most pivots allow, fewest first: array(right?, pivots). Three either way end on the same facing - one of them. */
    public static function turns(int $most): array
    {
        $turns = array();
        for ($n = 1; $n <= min(self::MOST, $most); $n++) {
            $turns[] = array(true, $n);
            if ($n < self::MOST) $turns[] = array(false, $n);
        }
        return $turns;
    }

    /* movement.js getCombatPivotCost: 1.5 x the flight's pivot cost, rounded up - half that, rounded up, under a serving Expert Coordinator
       (officers.combatPivotCost - CLIENT ONLY: the server recomputes no thrust, so the row carries the cost). */
    public static function cost(BaseShip $flight, ?int $turn): int
    {
        $cost = (int)ceil((int)$flight->pivotcost * 1.5);
        if (TacGamedata::$officersPresent && Officers::isActive($flight, 'OFF_COOR', $turn)) $cost = (int)ceil($cost / 2);
        return $cost;
    }

    /* movement.js getRemainingEngineThrust for a flight: its free thrust (as published - getEffectiveFreeThrust, the nebula and an EDF drain
       taken off) less what this turn's rows paid (Engine Shorted's preturn push aside). A Redline Pilot's afterburners and an Expert
       Electrician's shunt, which add to it on the page, are left out: the bot never counts on them. */
    public static function thrustLeft(BaseShip $flight, ?int $turn): int
    {
        $left = (int)$flight->getEffectiveFreeThrust($turn);
        foreach ($flight->movement as $move) {
            if ((int)$move->turn !== (int)$turn) continue;
            if ($move->preturn && $move->type === 'speedchange') continue;
            if (is_array($move->assignedThrust)) foreach ($move->assignedThrust as $amount) $left -= (int)$amount;
        }
        return $left;
    }

    //How many pivots the flight may make now (0 when it may make none): its thrust left over the cost, never more than MOST.
    public static function affordable(AIView $view, BaseShip $flight): int
    {
        return self::canPivot($view, $flight) ? self::buys($flight, $view->turn) : 0;
    }

    //How many pivots the flight's thrust left buys, never more than MOST.
    private static function buys(BaseShip $flight, ?int $turn): int
    {
        $cost = self::cost($flight, $turn);
        if ($cost <= 0) return self::MOST;
        return min(self::MOST, intdiv(max(0, self::thrustLeft($flight, $turn)), $cost));
    }

    /* G4b (the user, 2026-12-06: "Yes, at Normal and Hard"): how many combat pivots a MOVED ENEMY flight could make in the coming Fire
       phase - its thrust left (its tooltip's "Thrust x/y") over its combat pivot cost, and its officers (an Expert Coordinator's half, a
       Redline Pilot's cooling): nothing a player cannot see. None for a flight leaving by jump or attached to another unit. Fire it has
       declared would forbid a pivot, but is hidden until the Fire phase resolves - not asked. */
    public static function enemyPivots(AIView $view, BaseShip $flight): int
    {
        if (!($flight instanceof FighterFlight) || !empty($flight->attached)) return 0;
        $turn = $view->turn;
        foreach ($flight->movement as $move) {
            if ((int)$move->turn === $turn && $move->type === 'jumpout') return 0;
        }
        if (TacGamedata::$officersPresent && Officers::isCoolingDown($flight, $turn)) return 0;
        return self::buys($flight, $turn);
    }

    /* G4b: what an enemy flight's guns ($kinds: array('weapon', 'count'), the caller's - their lines of fire and loading already asked) should
       do to $target this turn with $pivots combat pivots in hand: the best FOR IT of its facing now and each facing they reach (turns()), each
       priced by the engine with the pivot rows standing on it - the arcs turned, and the -1 a pivot costs its fire. The best, not the sum: one
       facing serves all its guns. Pivots are priced only where a gun in range has $target off its arc now. A gun's arc-free answer is asked
       once per number of pivots (estimate() with the arc is exactly onArc ? that : 0; the number matters to an Expert Coordinator's -1), and
       each facing then asks only its arcs. */
    public static function danger(AIView $view, BaseShip $enemy, array $kinds, BaseShip $target, int $pivots): int|float
    {
        $now = 0.0;
        $turnable = false;
        $distance = $enemy->getHexPos()->distanceTo($target->getHexPos());
        foreach ($kinds as $kind) {
            $now += $view->estimate($enemy, $kind['weapon'], $target, true) * $kind['count'];
            if (!$turnable && ($kind['weapon']->range == 0 || $distance <= $kind['weapon']->range) && !$view->onArc($enemy, $kind['weapon'], $target)) $turnable = true;
        }
        if (!$turnable || $pivots <= 0) return $now;

        $best = $now;
        $free = array();
        foreach (self::turns($pivots) as $turn) {
            list($right, $count) = $turn;
            $added = self::pivot($view, $enemy, $right, $count, 0);
            try {
                $sum = 0.0;
                foreach ($kinds as $k => $kind) {
                    if (!$view->onArc($enemy, $kind['weapon'], $target)) continue;
                    if (!isset($free[$k][$count])) $free[$k][$count] = (float)$view->estimate($enemy, $kind['weapon'], $target, false);
                    $sum += $free[$k][$count] * $kind['count'];
                }
            } finally {
                array_splice($enemy->movement, -$added);
            }
            if ($sum > $best) $best = $sum;
        }
        return $best;
    }

    /* movement.js canPivot for a flight in gamephase 3, the thrust aside (affordable): not jumped out, not cooling after a Redline Pilot's
       afterburners, not attached to another unit, no direct fire declared yet this turn and no skin dance (weaponManager.canCombatTurn), and
       a flight the bot may give orders at all (AIView::unitBlock - which refuses a skin dancer too). A flight that has combat pivoted this
       turn already is left as it is. */
    public static function canPivot(AIView $view, BaseShip $flight): bool
    {
        if (!($flight instanceof FighterFlight) || $view->unitBlock($flight) !== null) return false;
        $turn = $view->turn;
        foreach ($flight->movement as $move) {
            if ((int)$move->turn !== $turn) continue;
            if ($move->type === 'jumpout' || $move->value === 'combatpivot') return false;
        }
        if (TacGamedata::$officersPresent && Officers::isCoolingDown($flight, $turn)) return false;
        if (!empty($flight->attached)) return false;
        foreach ($view->mounts($flight) as $mount) {
            foreach ($mount['weapon']->fireOrders as $fire) {
                if ((int)$fire->turn !== $turn || !empty($fire->rolled) || $mount['weapon']->ballistic || $fire->notes === 'PersistentEffect') continue;
                if ($fire->damageclass === 'abduction' || $fire->damageclass === 'jumpexit') continue;
                return false;
            }
        }
        return true;
    }

    /* Could a facing add a shot? An enemy within the range of one of the flight's guns that may fire (AIView::weapons), on a clear line
       (or the gun ignores it), with fire control for its size - but outside that gun's arc as the flight faces now. */
    public static function outOfArc(AIView $view, BaseShip $flight): bool
    {
        $mounts = $view->weapons($flight);
        if (count($mounts) == 0) return false;
        $from = $flight->getHexPos();
        foreach ($view->enemies() as $enemy) {
            if (!empty($enemy->mine)) continue;
            $distance = $from->distanceTo($enemy->getHexPos());
            $clear = null;
            $fc = ($enemy instanceof FighterFlight) ? 0 : (($enemy->shipSizeClass < 2) ? 1 : 2);
            foreach ($mounts as $mount) {
                $weapon = $mount['weapon'];
                if ($weapon->ballistic || !isset($weapon->fireControl[$fc])) continue;
                if ($weapon->range != 0 && $distance > $weapon->range) continue;
                if ($view->onArc($flight, $weapon, $enemy)) continue;
                if (!$weapon->ignoresLoS) {
                    if ($clear === null) $clear = $view->clearLine($flight, $enemy);
                    if (!$clear) continue;
                }
                return true;
            }
        }
        return false;
    }

    /* Put $pivots combat pivots on the flight, all one way ($right), as doPivot does in gamephase 3: a row a pivot on the hex, heading and
       speed of the flight's last row, its facing a hex side on, the cost required and paid. Returns how many rows were added. $atInitiative:
       the stamp, when the rows are only priced (danger) - the engine reads none of it; by default the page's (posted rows). */
    public static function pivot(AIView $view, BaseShip $flight, bool $right, int $pivots, ?int $atInitiative = null): int
    {
        $last = $flight->getLastMovement();
        $cost = self::cost($flight, $view->turn);
        if ($atInitiative === null) $atInitiative = AIOrderBuilder::initiativeOrder($flight, $view->gamedata);
        $facing = (int)$last->facing;
        for ($i = 0; $i < $pivots; $i++) {
            $facing = Mathlib::addToHexFacing($facing, $right ? 1 : -1);
            $move = new MovementOrder(-1, $right ? 'pivotright' : 'pivotleft', new OffsetCoordinate($last->position), (int)$last->xOffset, (int)$last->yOffset,
                (int)$last->speed, (int)$last->heading, $facing, false, $view->turn, 'combatpivot', $atInitiative);
            $move->requiredThrust = array($cost);
            $move->assignedThrust = array($cost);
            $flight->movement[] = $move;
        }
        return $pivots;
    }

    //The rows as a browser posts them (AIOrderBuilder::move), the thrust as doPivot puts it on a flight's row: [cost] required, [cost] paid.
    private static function posted(AIView $view, array $moves): array
    {
        $rows = array();
        foreach ($moves as $move) {
            $row = AIOrderBuilder::move($move->type, new OffsetCoordinate($move->position), $move->speed, $move->heading, $move->facing, $view->turn,
                $move->at_initiative, 'combatpivot');
            $row['xOffset'] = (int)$move->xOffset;
            $row['yOffset'] = (int)$move->yOffset;
            $row['requiredThrust'] = array_values($move->requiredThrust);
            $row['assignedThrust'] = array_values($move->assignedThrust);
            $rows[] = $row;
        }
        return $rows;
    }
}
