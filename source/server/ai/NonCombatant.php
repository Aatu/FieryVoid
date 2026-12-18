<?php declare(strict_types=1);
/**
 * CPU opponent - NON-COMBATANTS (TACTICAL_AI_PLAN.md section 10.17; plans/NONCOMBATANTS_DESIGN.md, approved 2026-12-15).
 *
 * The user: "Different posturing rules for nonCombatant ships like Civilian faction e.g. try and maximise distance from enemy, or
 * remain close to friendly combat ships. They will not move towards the enemy and attack unless they absolutely have to ...
 * Non-combatant ships are already marked with $isCombatUnit = false in FV ... please gate accordingly." Ruled (asked): a non-combatant
 * stops avoiding the fight only when CORNERED AND ALONE - its team has no warship left and it cannot stay out of the enemy's reach this
 * turn - and then moves like a warship ("Option A").
 *
 * A NON-COMBATANT is a SHIP of the bot (never a flight - the shuttles keep FlightDecider's play) whose isCombatUnit is false, any faction.
 * Its ESCORTS are the combat SHIPS of the bot's TEAM - its own and its teammates', human or CPU - on the board: bases and OSATs count
 * (sheltering by a base is natural), flights do not. With none it is ALONE. Live while the level has the skill 'nonCombat' (every level
 * the user may pick; off at 'legacy') and the bot has a non-combatant on the board.
 *
 * Read by ShipDecider (the shelter / flee score, the cornered test, the fleet line), BaseDefence (no role), Posture (no last-resort ram,
 * the convoy holds), JumpDecider (no jump-out for want of guns), EWDecider (turtles while escorted) and DeployDecider (the rear rank).
 */
class NonCombatant
{
    private static $active = null;  //WeakMap: AIView => is the posture live (active())
    private static $escorts = null; //WeakMap: AIView => the escorts (escorts())

    //Clears the per-view caches.
    public static function reset(): void
    {
        self::$active = null;
        self::$escorts = null;
    }

    //Is $unit (a ship, or a blueprint) a non-combatant: no flight, isCombatUnit false?
    public static function is(BaseShip $unit): bool
    {
        if ($unit instanceof FighterFlight || !empty($unit->flight)) return false;
        return isset($unit->isCombatUnit) && !$unit->isCombatUnit;
    }

    //Is the posture live for this view: the level's skill, and a non-combatant of the bot on the board. Asked once a view.
    public static function active(AIView $view)
    {
        if (self::$active === null) self::$active = new WeakMap();
        if (isset(self::$active[$view])) return self::$active[$view];
        $on = false;
        if ($view->skill('nonCombat')) {
            foreach ($view->myUnits() as $unit) {
                if (self::is($unit)) {
                    $on = true;
                    break;
                }
            }
        }
        return self::$active[$view] = $on;
    }

    //The one test the deciders ask: is $unit a non-combatant the posture applies to?
    public static function of(AIView $view, BaseShip $unit): bool
    {
        return self::is($unit) && self::active($view);
    }

    //The combat ships of the bot's team on the board - its own first, then its teammates'. Worked out once a view.
    public static function escorts(AIView $view)
    {
        if (self::$escorts === null) self::$escorts = new WeakMap();
        if (isset(self::$escorts[$view])) return self::$escorts[$view];
        $own = array();
        $mates = array();
        foreach ($view->gamedata->ships as $unit) {
            if ($view->team === null || $unit->team != $view->team) continue;
            if ($unit instanceof FighterFlight || !empty($unit->mine) || empty($unit->isCombatUnit)) continue;
            if (!$view->onBoard($unit)) continue; //destroyed, terrain, not deployed yet, docked
            if ((int)$unit->userid === $view->botId) $own[] = $unit;
            else $mates[] = $unit;
        }
        return self::$escorts[$view] = array_merge($own, $mates);
    }

    //Has the bot's team no escort on the board?
    public static function alone(AIView $view): bool
    {
        return count(self::escorts($view)) == 0;
    }

    /* Where $escort should stand at this turn's Fire phase, as $unit (the non-combatant deciding) sees it: where it ended, once it has
       moved (or was decided earlier in this activation - MoveDecider stands it there); else a turn straight on (AIView::straightOn - as
       atFireTime stands the bot's own units; a teammate's too here), or where it stands for one that will not move. */
    public static function escortHex(AIView $view, $escort, BaseShip $unit)
    {
        if ($view->hasMoved($escort, $unit)) return $escort->getHexPos();
        $row = AIView::straightOn($escort, $view->turn);
        return ($row === null) ? $escort->getHexPos() : new OffsetCoordinate($row->position);
    }
}
