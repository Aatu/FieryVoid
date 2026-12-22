<?php

require_once __DIR__ . '/phases/CampaignPhaseHandler.php';
require_once __DIR__ . '/phases/SetupPhase.php';
require_once __DIR__ . '/phases/InitialPhase.php';
require_once __DIR__ . '/phases/SupplyRepairPhase.php';
require_once __DIR__ . '/phases/DeployPhase.php';
require_once __DIR__ . '/phases/OrdersPhase.php';
require_once __DIR__ . '/phases/ProcessOrdersPhase.php';
require_once __DIR__ . '/phases/CombatPhase.php';
require_once __DIR__ . '/phases/PostCombatRepairPhase.php';
require_once __DIR__ . '/phases/LogisticsPhase.php';

/**
 * Central registry for Fiery Void Campaign Phases and Gameplay Loop order.
 *
 * Pre-loop:
 *   campaign_setup   -> Lobby, race choice, ready check
 *   campaign_initial -> 3000 pt initial fleet build from race FV ship list + Homeworld Starship Yard
 *
 * Repeating Turn Loop (1-7):
 *   1. campaign_supply_repair      -> Ships & buildings in supply repair or increment build orders
 *   2. campaign_deploy             -> Players deploy built ships at shipyards
 *   3. campaign_orders             -> Player turns: build, move, scout
 *   4. campaign_process_orders     -> Process & animate orders (intel-filtered, starts at 0)
 *   5. campaign_combat             -> Combat setup & resolution in Fiery Void
 *   6. campaign_post_combat_repair -> Repair & replacements from combat
 *   7. campaign_logistics          -> Supply lines, upkeep, next turn's resources -> Turn++ -> Step 1
 */
class CampaignPhases
{
    const SETUP              = 'campaign_setup';
    const INITIAL            = 'campaign_initial';
    const SUPPLY_REPAIR      = 'campaign_supply_repair';
    const DEPLOY             = 'campaign_deploy';
    const ORDERS             = 'campaign_orders';
    const PROCESS_ORDERS     = 'campaign_process_orders';
    const COMBAT             = 'campaign_combat';
    const POST_COMBAT_REPAIR = 'campaign_post_combat_repair';
    const LOGISTICS          = 'campaign_logistics';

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
            self::SUPPLY_REPAIR => [
                'label' => '1. Supply & Build Progress',
                'step' => 1,
                'auto' => true,
                'actionLabel' => '',
                'description' => 'Ships and buildings in supply repair or increment build orders.',
            ],
            self::DEPLOY => [
                'label' => '2. Deploy Ships',
                'step' => 2,
                'auto' => false,
                'actionLabel' => 'End Deploy Phase',
                'description' => 'Deploy newly built ships at shipyards.',
            ],
            self::ORDERS => [
                'label' => '3. Player Turns',
                'step' => 3,
                'auto' => false,
                'actionLabel' => 'End Turn',
                'description' => 'Place turn orders: Build, Move, and Scout.',
            ],
            self::PROCESS_ORDERS => [
                'label' => '4. Process Orders',
                'step' => 4,
                'auto' => true,
                'actionLabel' => '',
                'description' => 'Execute and animate orders (visibility filtered by race intel level, starting at 0).',
            ],
            self::COMBAT => [
                'label' => '5. Tactical Combat',
                'step' => 5,
                'auto' => false,
                'actionLabel' => 'End Combat Phase',
                'description' => 'Generate and resolve tactical battles in Fiery Void.',
            ],
            self::POST_COMBAT_REPAIR => [
                'label' => '6. Post-Combat Repair',
                'step' => 6,
                'auto' => true,
                'actionLabel' => '',
                'description' => 'Apply combat repairs and replacements.',
            ],
            self::LOGISTICS => [
                'label' => '7. Logistics & Income',
                'step' => 7,
                'auto' => true,
                'actionLabel' => '',
                'description' => 'Calculate supply lines, upkeep, and next turn resources.',
            ],
        ];
    }

    public static function nextPhase(string $phase): string
    {
        $map = [
            self::SETUP              => self::INITIAL,
            self::INITIAL            => self::SUPPLY_REPAIR,
            self::SUPPLY_REPAIR      => self::DEPLOY,
            self::DEPLOY             => self::ORDERS,
            self::ORDERS             => self::PROCESS_ORDERS,
            self::PROCESS_ORDERS     => self::COMBAT,
            self::COMBAT             => self::POST_COMBAT_REPAIR,
            self::POST_COMBAT_REPAIR => self::LOGISTICS,
            self::LOGISTICS          => self::SUPPLY_REPAIR,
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
            case self::POST_COMBAT_REPAIR: return new PostCombatRepairPhase();
            case self::LOGISTICS:          return new LogisticsPhase();
            default:                       return new OrdersPhase();
        }
    }
}
