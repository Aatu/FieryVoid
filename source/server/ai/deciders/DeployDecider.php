<?php declare(strict_types=1);
/**
 * CPU opponent - Deployment (TACTICAL_AI_PLAN.md section 5.2, "Caller 1").
 *
 * The bot deploys with the same service the player's Auto-Deploy button uses (FleetDeployer):
 * battlegroups in formation, facing the enemy. Its bases and OSATs go down first, behind and in front
 * of the line's centre (FleetDeployer::staticPlan, G3), and the formation keeps off their hexes. What
 * neither places - mines, a unit with no room - keeps the fallback's hex (AIFallback::deployment).
 *
 * How many battlegroups is a matter of personality:
 *   cautious                 1
 *   balanced                 1 per 2 capital ships
 *   aggressive, skirmisher   1 per capital ship
 * (Only `balanced` exists before stage T8; the others are read so a seat set later needs no change.)
 */
class DeployDecider
{
    //The bot's Deployment entries, one per unit it owns. $seat is its DBManager::getCpuSeats row.
    public static function orders(TacGamedata $gamedata, int $botId, array $seat): array
    {
        $personality = isset($seat['cpu']['personality']) ? $seat['cpu']['personality'] : AIConfig::DEFAULT_PERSONALITY;
        $seed = isset($seat['cpu']['seed']) ? (int)$seat['cpu']['seed'] : 0;
        $view = new AIView($gamedata, $botId, AIConfig::seatLevel($seat), $seed);

        /* Stage T9, M2: flights that must start in a hangar (the Orieni Hunter-Killers) go into the carriers, spread over them
           (HangarDecider) - not into the formation. One with no room anywhere is placed with the rest. */
        $docked = HangarDecider::dockPlan($gamedata, $botId);

        $planned = array();
        foreach ($gamedata->getSlotsByPlayerId($botId) as $slot) {
            /* G3 (plan 10.10 "G3 - bases and OSATs"): the slot's bases and OSATs first - a base's spin with them (the deploy row's
               value) - then the line round them, their hexes taken. */
            $statics = array();
            foreach ($gamedata->ships as $unit) {
                if ((int)$unit->userid === (int)$botId && (int)$unit->slot === (int)$slot->slot && ShipMover::staticKind($unit) !== null) $statics[] = $unit;
            }
            $occupied = array();
            foreach ((count($statics) > 0) ? FleetDeployer::staticPlan($gamedata, $botId, $slot->slot, $statics, $seed) : array() as $place) {
                $planned[$place['shipid']] = $place;
                $occupied[] = array('q' => $place['x'], 'r' => $place['y'], 'flight' => false);
            }

            $unitIds = array();
            $rear = array(); //plan 10.17: the slot's non-combatants stand behind the line (the skill 'nonCombat')
            foreach (FleetDeployer::eligibleUnits($gamedata, $botId, $slot->slot) as $unit) {
                if (isset($docked[(int)$unit->id])) continue;
                $unitIds[] = (int)$unit->id;
                if ($view->skill('nonCombat') && NonCombatant::is($unit)) $rear[] = (int)$unit->id;
            }
            $anchors = FleetDeployer::maxGroups($gamedata, $botId, $slot->slot, $unitIds);

            if ($personality === 'cautious') $groups = 1;
            else if ($personality === 'aggressive' || $personality === 'skirmisher') $groups = $anchors;
            else $groups = (int)ceil($anchors / 2);

            $options = array('groups' => $groups, 'seed' => $seed, 'unitIds' => $unitIds);
            if (count($occupied) > 0) $options['occupied'] = $occupied;
            if (count($rear) > 0) $options['rear'] = $rear;
            //stage T9: spread out against an enemy carrying an area-effect weapon (the skill 'aoeSpread' - Normal and Hard)
            if ($view->skill('aoeSpread') && self::aoeThreat($gamedata, $slot->team)) $options['spread'] = AIConfig::AOE_SPACING;
            $plan = (count($unitIds) > 0) ? FleetDeployer::plan($gamedata, $botId, $slot->slot, $options) : array();
            foreach ($plan as $place) $planned[$place['shipid']] = $place;
        }

        return HangarDecider::dock(AIFallback::deployment($gamedata, $botId, $planned), $docked);
    }

    /* Stage T9 (the user, 2026-11-23: "Normal and Hard CPU should recognise when energy mines (in a way that can be extended later to
       cover other AoE weapons) are present and deploy in a more spread out way"): does a unit of another team carry a weapon of
       AIConfig::AOE_WEAPONS - a ship's, or a fighter's? A fleet's make-up is on every player's screen (its ships and their systems), so
       no mask is broken by asking. */
    public static function aoeThreat(TacGamedata $gamedata, ?int $team): bool
    {
        foreach ($gamedata->ships as $unit) {
            if ($unit->team == $team || $unit->isDestroyed() || $unit->isTerrain()) continue;
            $systems = array();
            foreach ($unit->systems as $system) {
                if ($system instanceof Fighter) foreach ($system->systems as $sub) $systems[] = $sub;
                else $systems[] = $system;
            }
            foreach ($systems as $system) {
                if (!($system instanceof Weapon) || $system->isDestroyed()) continue;
                foreach (AIConfig::AOE_WEAPONS as $class) {
                    if ($system instanceof $class) return true;
                }
            }
        }
        return false;
    }
}
