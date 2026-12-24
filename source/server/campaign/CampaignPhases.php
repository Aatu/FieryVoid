<?php

require_once __DIR__ . '/phases/CampaignPhaseHandler.php';
require_once __DIR__ . '/phases/SetupPhase.php';
require_once __DIR__ . '/phases/InitialPhase.php';
require_once __DIR__ . '/phases/SupplyRepairPhase.php';
require_once __DIR__ . '/phases/DeployPhase.php';
require_once __DIR__ . '/phases/OrdersPhase.php';
require_once __DIR__ . '/phases/ProcessOrdersPhase.php';
require_once __DIR__ . '/phases/CombatPhase.php';
require_once __DIR__ . '/phases/CombatResolutionPhase.php';
require_once __DIR__ . '/phases/PostCombatRepairPhase.php';
require_once __DIR__ . '/phases/LogisticsPhase.php';

/**
 * Central registry for Fiery Void Campaign Phases and Gameplay Loop order.
 *
 * Pre-loop:
 *   campaign_setup   -> Lobby, race choice, ready check
 *   campaign_initial -> 3000 pt initial fleet build from race FV ship list + Homeworld Starship Yard
 *
 * Repeating Turn Loop (1-6, with automatic pre-deploy Supply & Build check):
 *   (auto) campaign_logistics     -> Check supply lines, resupply ordnance/fighters, repair in-supply damage (shipyard required for destroyed sections), increment build orders & turn
 *   1. campaign_deploy             -> Players deploy built ships at shipyards
 *   2. campaign_orders             -> Player turns: build, move, scout
 *   3. campaign_process_orders     -> Process & animate orders (intel-filtered, starts at 0)
 *   4. campaign_combat             -> Combat Declaration: Attack or Retreat in contested systems (auto-skipped if none)
 *   5. campaign_combat_resolution  -> Combat Resolution: resolve tactical battles in Fiery Void (auto-skipped if all retreated)
 *   6. campaign_post_combat_repair -> Clean Up: calculate turn income & upkeep, assign repair orders -> (auto Supply check) -> Step 1
 */
class CampaignPhases
{
    const SETUP              = 'campaign_setup';
    const INITIAL            = 'campaign_initial';
    /** @deprecated Merged into LOGISTICS (kept for backward compatibility with legacy records). */
    const SUPPLY_REPAIR      = 'campaign_supply_repair';
    const LOGISTICS          = 'campaign_logistics';
    const DEPLOY             = 'campaign_deploy';
    const ORDERS             = 'campaign_orders';
    const PROCESS_ORDERS     = 'campaign_process_orders';
    const COMBAT             = 'campaign_combat';
    const COMBAT_RESOLUTION  = 'campaign_combat_resolution';
    const POST_COMBAT_REPAIR = 'campaign_post_combat_repair';

    const INITIAL_FLEET_POINTS = 3000;
    const HOMEWORLD_SHIPYARD_CLASS = 'smallBase';

    /** @return array<string, array{label:string, step:int, auto:bool, actionLabel:string, description:string}> */
    public static function definitions(): array
    {
        return [
            self::SETUP => [
                'label' => 'Setup & Lobby',
                'step' => 0,
                'auto' => false,
                'actionLabel' => 'Ready to Start',
                'description' => 'Players join, choose races, and ready up.',
            ],
            self::INITIAL => [
                'label' => 'Initial Fleet Build',
                'step' => 0,
                'auto' => false,
                'actionLabel' => 'End Initial Build',
                'description' => 'Build initial fleets (3000 pts) from your race FV ship list at your Homeworld Starship Yard.',
            ],
            self::LOGISTICS => [
                'label' => 'Pre-Deploy Supply Check',
                'step' => 0,
                'auto' => true,
                'actionLabel' => '',
                'description' => 'Automatically checks supply lines before Deploy: resupplies ordnance & fighters, repairs in-supply damage (shipyard required to replace destroyed sections), and advances build queues.',
            ],
            self::DEPLOY => [
                'label' => '1. Deploy Ships',
                'step' => 1,
                'auto' => false,
                'actionLabel' => 'End Deploy Phase',
                'description' => 'Deploy newly built ships at shipyards.',
            ],
            self::ORDERS => [
                'label' => '2. Player Turns',
                'step' => 2,
                'auto' => false,
                'actionLabel' => 'End Turn',
                'description' => 'Place turn orders: Build, Move, and Scout.',
            ],
            self::PROCESS_ORDERS => [
                'label' => '3. Process Orders',
                'step' => 3,
                'auto' => true,
                'actionLabel' => '',
                'description' => 'Execute and animate orders (visibility filtered by race intel level, starting at 0).',
            ],
            self::COMBAT => [
                'label' => '4. Combat Declaration',
                'step' => 4,
                'auto' => false,
                'actionLabel' => 'End Combat Declaration',
                'description' => 'Choose Attack or Retreat in every contested star system. If either player chooses Attack, combat ensues in Combat Resolution.',
            ],
            self::COMBAT_RESOLUTION => [
                'label' => '5. Combat Resolution',
                'step' => 5,
                'auto' => false,
                'actionLabel' => 'End Combat Resolution',
                'description' => 'Generate and resolve tactical battles in Fiery Void for every contested system where Attack was declared.',
            ],
            self::POST_COMBAT_REPAIR => [
                'label' => '6. Clean Up',
                'step' => 6,
                'auto' => false,
                'actionLabel' => 'End Clean Up',
                'description' => 'Calculate turn income & upkeep, assign repair orders, and complete post-combat clean up.',
            ],
        ];
    }

    public static function nextPhase(string $phase): string
    {
        $map = [
            self::SETUP              => self::INITIAL,
            self::INITIAL            => self::DEPLOY,
            self::SUPPLY_REPAIR      => self::DEPLOY,
            self::DEPLOY             => self::ORDERS,
            self::ORDERS             => self::PROCESS_ORDERS,
            self::PROCESS_ORDERS     => self::COMBAT,
            self::COMBAT             => self::COMBAT_RESOLUTION,
            self::COMBAT_RESOLUTION  => self::POST_COMBAT_REPAIR,
            self::POST_COMBAT_REPAIR => self::LOGISTICS,
            self::LOGISTICS          => self::DEPLOY,
        ];
        return $map[$phase] ?? self::ORDERS;
    }

    public static function getHandler(string $phase): CampaignPhaseHandler
    {
        switch ($phase) {
            case self::SETUP:              return new SetupPhase();
            case self::INITIAL:            return new InitialPhase();
            case self::SUPPLY_REPAIR:      return new SupplyRepairPhase();
            case self::DEPLOY:             return new DeployPhase();
            case self::ORDERS:             return new OrdersPhase();
            case self::PROCESS_ORDERS:     return new ProcessOrdersPhase();
            case self::COMBAT:             return new CombatPhase();
            case self::COMBAT_RESOLUTION:  return new CombatResolutionPhase();
            case self::POST_COMBAT_REPAIR: return new PostCombatRepairPhase();
            case self::LOGISTICS:          return new LogisticsPhase();
            default:                       return new OrdersPhase();
        }
    }
}
