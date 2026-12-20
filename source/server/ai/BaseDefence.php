<?php declare(strict_types=1);
/**
 * CPU opponent - THE BASE DEFENCE (TACTICAL_AI_PLAN.md section 10.10, "G3 - bases and OSATs", design 6 - approved 2026-12-11).
 *
 * The user: "Easy CPU players can just move towards enemy. Normal and Hard should probably split their fleets so that long-range ships
 * stay near base, and others forms attack groups that try to intercept the enemy some distance from the base. A good engagement range
 * might be 15-25 hexes." - built as LEASHES on the existing movement score (approach A, chosen by the user). Live while the level has the
 * skill 'baseDefence' (Normal and Hard), the bot has a live base on the board and an enemy ship is seen. OSATs without a base change
 * nothing (ruled).
 *
 * ROLES - decided once a game per ship and kept in tac_ai_state ('roles': TacticalAI::play loads and saves $roles; a role that flipped
 * turn to turn would pull a ship both ways). The fleet ships (ShipDecider::fleetTable) by their FIGHTING RANGE (ShipDecider::approach,
 * plan 10.16): the long-ranged (BASE_GUARD_MIN_RANGE or more), longest first, are the GUARD while they hold no more than
 * BASE_GUARD_MAX_SHARE of the fleet's value; every other ship and every flight is the ATTACK GROUP. A ship arriving later takes its role
 * by the same test; nothing is re-decided when a guard is lost. A ship not in the fleet table (crippled, leaving, ramming) attacks,
 * with no role kept. The roles are dropped with the last base.
 *
 * LEASHES - leash() / over(): each hex the end of a plan lies beyond its role's radius (BASE_GUARD_RADIUS, BASE_ATTACK_RADIUS) from the
 * nearest live base; ShipDecider::judgeNow and FlightDecider price it. The fleet line is counted over the unit's own role
 * (ShipDecider::fleetLine) - a guard has none.
 */
class BaseDefence
{
    //Unit id => 'guard' | 'attack': the fleet ships' roles, kept in tac_ai_state by TacticalAI::play (the harnesses set it directly).
    public static $roles = array();

    private static $active = null;     //WeakMap: AIView => is the defence on (active())
    private static $assigning = false; //assign() asks ShipDecider::approach, which asks fleetLine, which asks role(): no role meanwhile

    //Clears the per-view caches - never $roles.
    public static function reset(): void
    {
        self::$active = null;
    }

    //The bot's live bases on the board.
    public static function bases(AIView $view): array
    {
        $out = array();
        foreach ($view->myUnits() as $unit) {
            if (ShipMover::staticKind($unit) === 'base' && !$unit->isDestroyed() && $view->onBoard($unit)) $out[] = $unit;
        }
        return $out;
    }

    /* Is the defence on for this view: the level's skill, a live base of the bot on the board, an enemy ship seen (ShipDecider::enemyShips).
       With the skill and no base left the roles are dropped (the defence ended with the last base). Asked once a view. */
    public static function active(AIView $view): bool
    {
        if (self::$active === null) self::$active = new WeakMap();
        if (isset(self::$active[$view])) return self::$active[$view];
        $on = false;
        if ($view->skill('baseDefence')) {
            if (count(self::bases($view)) == 0) self::$roles = array();
            else $on = count(ShipDecider::enemyShips($view)) > 0;
        }
        return self::$active[$view] = $on;
    }

    /* $unit's role: null while the defence is off, and for a base or an OSAT; 'attack' for a flight and for a ship that is no part of the
       fleet table; else its kept role - a fleet ship without one has it decided now, with every other fleet ship that has none (assign()). */
    public static function role(AIView $view, BaseShip $unit): ?string
    {
        if (self::$assigning || ShipMover::staticKind($unit) !== null || !self::active($view)) return null;
        if (NonCombatant::of($view, $unit)) return null; //plan 10.17: a non-combatant shelters by its own rule - no guard or attack leash
        if ($unit instanceof FighterFlight) return 'attack';
        $id = (int)$unit->id;
        if (!isset(self::$roles[$id])) {
            $table = ShipDecider::fleetTable($view);
            if (!isset($table[$id])) return 'attack';
            self::assign($view, $table);
        }
        return isset(self::$roles[$id]) ? self::$roles[$id] : 'attack';
    }

    /* The roles of the fleet ships that have none: the long-ranged (fighting range BASE_GUARD_MIN_RANGE or more - none: 0), longest first
       (the lower id among equals), guard while the guard's value with this one stays within BASE_GUARD_MAX_SHARE of the fleet's - the first
       that does not fit closes the guard; every other ship attacks. The guard already kept counts towards the share. */
    private static function assign(AIView $view, array $table): void
    {
        $total = 0.0;
        $guarded = 0.0;
        foreach ($table as $id => $entry) {
            $total += $entry['value'];
            if (isset(self::$roles[$id]) && self::$roles[$id] === 'guard') $guarded += $entry['value'];
        }

        $ranges = array();
        self::$assigning = true;
        try {
            foreach ($table as $id => $entry) {
                if (isset(self::$roles[$id])) continue;
                $approach = ShipDecider::approach($view, $entry['unit'], new ShipMover($entry['unit'], $view->gamedata->turn, 0, ShipMover::riders($entry['unit'], $view->gamedata)));
                $ranges[$id] = ($approach === null) ? 0 : (int)$approach['range'];
            }
        } finally {
            self::$assigning = false;
        }

        $ids = array_keys($ranges);
        usort($ids, function ($a, $b) use ($ranges) { return ($ranges[$b] <=> $ranges[$a]) ?: ($a <=> $b); });
        $open = true;
        foreach ($ids as $id) {
            $long = $ranges[$id] >= AIConfig::BASE_GUARD_MIN_RANGE;
            if ($open && $long && $guarded + $table[$id]['value'] <= AIConfig::BASE_GUARD_MAX_SHARE * $total + 1e-9) {
                self::$roles[$id] = 'guard';
                $guarded += $table[$id]['value'];
                continue;
            }
            if ($long) $open = false;
            self::$roles[$id] = 'attack';
        }
    }

    //$unit's leash: array('role', 'radius', 'bases' => the live bases' hexes) - null while it has no role (role()).
    public static function leash(AIView $view, BaseShip $unit): ?array
    {
        $role = self::role($view, $unit);
        if ($role === null) return null;
        $bases = array();
        foreach (self::bases($view) as $base) $bases[] = $base->getHexPos();
        return array('role' => $role, 'radius' => ($role === 'guard') ? AIConfig::BASE_GUARD_RADIUS : AIConfig::BASE_ATTACK_RADIUS, 'bases' => $bases);
    }

    //Hexes from $hex to the nearest of the leash's bases.
    public static function distance(array $leash, OffsetCoordinate $hex): int
    {
        $nearest = PHP_INT_MAX;
        foreach ($leash['bases'] as $base) $nearest = min($nearest, (int)$hex->distanceTo($base));
        return ($nearest === PHP_INT_MAX) ? 0 : $nearest;
    }

    //Hexes $hex lies beyond the leash's radius from the nearest base (0 within it).
    public static function over(array $leash, OffsetCoordinate $hex): int
    {
        return max(0, self::distance($leash, $hex) - (int)$leash['radius']);
    }
}
