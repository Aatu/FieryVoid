<?php

require_once dirname(__DIR__) . '/campaign/CampaignPhases.php';
require_once dirname(__DIR__) . '/campaign/traits/CampaignEconomyTrait.php';
require_once dirname(__DIR__) . '/campaign/traits/CampaignCommandersTrait.php';
require_once dirname(__DIR__) . '/campaign/traits/CampaignSupplyTrait.php';
require_once dirname(__DIR__) . '/campaign/traits/CampaignBuildTrait.php';
require_once dirname(__DIR__) . '/campaign/traits/CampaignOrdersTrait.php';
require_once dirname(__DIR__) . '/campaign/traits/CampaignCombatTrait.php';
require_once dirname(__DIR__) . '/campaign/traits/CampaignLifecycleTrait.php';

class CampaignDB
{
    use CampaignEconomyTrait;
    use CampaignCommandersTrait;
    use CampaignSupplyTrait;
    use CampaignBuildTrait;
    use CampaignOrdersTrait;
    use CampaignCombatTrait;
    use CampaignLifecycleTrait;

    /** @var mysqli */
    private $conn;

    public const COLONY_LEVELS = ['NONE', 'OUTPOST', 'COLONY', 'HOMEWORLD'];

    public const PLANET_QUALITIES = [
        'poor'     => ['label' => 'Poor',     'multiplier' => 0.6],
        'marginal' => ['label' => 'Marginal', 'multiplier' => 0.8],
        'standard' => ['label' => 'Standard', 'multiplier' => 1.0],
        'rich'     => ['label' => 'Rich',     'multiplier' => 1.2],
        'pristine' => ['label' => 'Pristine', 'multiplier' => 1.4],
    ];

    public const DIPLOMACY_STANDINGS = [
        'ALLIED'         => ['label' => 'Allied',              'color' => '#4cff8f'],
        'NON_AGGRESSION' => ['label' => 'Non-Aggression Pact', 'color' => '#6ad4ff'],
        'NEUTRAL'        => ['label' => 'Neutral',             'color' => '#c7d8e8'],
        'HOSTILE'        => ['label' => 'Hostile',             'color' => '#ffb84d'],
        'WAR'            => ['label' => 'At War',              'color' => '#ff5c5c'],
    ];

    public const SUPPLY_REPAIR_RULES = [
        'requiresSupplyForOrdnance'           => true,
        'requiresSupplyForFighters'           => true,
        'requiresSupplyForSectionDamage'      => true,
        'requiresShipyardForDestroyedSection' => true,
        'hullRepairPerTurn'                   => 25,
        'baseCapacityByLevel'                 => [300, 500, 700, 900],
        'lossBufferByLevel'                   => [0, 2, 4, 6],
        'upgradeCosts'                        => [0, 350, 550, 800],
        'maxBaseLevel'                        => 4,
        'nonGateLossPctPerUnit'               => 10.0,
        'gateHopLossPct'                      => 0.0,
        'raidSiphonPct'                       => 15.0,
        'raidMinCredits'                      => 25,
        'raidMaxGrossIncomePct'               => 30.0,
        'fighterSupplyCost'                   => 30,
        'ordnanceVolleyCost'                  => 15,
        'damagedSystemCost'                   => 25,
        'hullRepairCostFactor'                => 0.5,
    ];

    public const ECONOMY_RULES = [
        'initialFleetPoints'         => CampaignPhases::INITIAL_FLEET_POINTS,
        'baseFleetPoints'            => 3000,
        'maxFleetPoints'             => 4500, // Lv 4 max: baseFleetPoints + (fleetHqMaxLevel - 1) * fleetHqSizeBonus
        'raidFleetPoints'            => 1200, // Max fleet size controlled by a Raid Commander
        'fleetHqSizeBonus'           => 500,  // +500 pts max Admiral fleet size per HQ level above Lv 1
        'fleetHqMaxLevel'            => 4,    // Max Fleet HQ level (1..4)
        'fleetHqUpgradeCosts'        => [0, 600, 900, 1200],
        'fleetHqUpkeepBasePct'       => 2.0,  // Option 2: Lv 1 = 0%, Lv 2 = 2%, Lv 3 = 5% (+3%), Lv 4 = 9% (+4%) of maxFleetPoints
        'govCapitalMaxLevel'         => 4,
        'govCapitalBpByLevel'        => [8, 14, 22, 32],
        'govCapitalUpgradeCosts'     => [0, 400, 750, 1200],
        'govCapitalUpkeepByLevel'    => [0, 40, 100, 180],
        'outpostAdminBurden'         => 1,
        'colonyAdminBurden'          => 3,
        'bureaucracyReduction'       => 1,
        'overextensionPenaltyPctPerBp' => 15,
        'overextensionMaxPenaltyPct' => 75,
        'cpuDefenseLevel'            => 'normal', // 'normal' or 'hard' for uncommanded CPU defenders
        'supplyBaseCapacity'         => 300,      // Lv 1 Supply Base capacity (fighters, missiles, std repairs)
        'supplyBaseLevelBonus'       => 200,      // +200 supply pts per Supply Base upgrade level (300/500/700/900)
        'supplyNonGateLossPct'       => 10.0,     // 10% loss per 1.0u non-gate transit
        'supplyGateLossPct'          => 0.0,      // 0% loss per jump-gate-to-jump-gate connection
        'shipUpkeepRate'             => 0.10,
        'systemDefenseCap'           => 800,
        'outpostUpkeep'              => 50,
        'colonyBaseIncome'           => 150,
        'homeworldIncome'            => 400,
        'foundOutpostCost'           => 200,
        'upgradeOutpostToColonyCost' => 600,
    ];

    public const COMMANDER_PORTRAITS = [
        ['key' => 'earth_alliance', 'label' => 'Earth Alliance', 'path' => 'img/campaign/portraits/earth_alliance.jpg'],
        ['key' => 'minbari',        'label' => 'Minbari',        'path' => 'img/campaign/portraits/minbari.jpg'],
        ['key' => 'centauri',       'label' => 'Centauri',       'path' => 'img/campaign/portraits/centauri.jpg'],
        ['key' => 'narn',           'label' => 'Narn',           'path' => 'img/campaign/portraits/narn.jpg'],
        ['key' => 'drazi',          'label' => 'Drazi',          'path' => 'img/campaign/portraits/drazi.jpg'],
        ['key' => 'brakiri',        'label' => 'Brakiri',        'path' => 'img/campaign/portraits/brakiri.jpg'],
        ['key' => 'abbai',          'label' => 'Abbai',          'path' => 'img/campaign/portraits/abbai.jpg'],
        ['key' => 'dilgar',         'label' => 'Dilgar',         'path' => 'img/campaign/portraits/dilgar.jpg'],
        ['key' => 'vree',           'label' => 'Vree',           'path' => 'img/campaign/portraits/vree.jpg'],
        ['key' => 'raiders',        'label' => 'Raiders',        'path' => 'img/campaign/portraits/raiders.jpg'],
        ['key' => 'orieni',         'label' => 'Orieni',         'path' => 'img/campaign/portraits/orieni.jpg'],
        ['key' => 'generic',        'label' => 'Fleet Officer',  'path' => 'img/campaign/portraits/generic.jpg'],
    ];

    public const DEFAULT_COLORS = [
        '#4da6ff',
        '#ff5c5c',
        '#4cff8f',
        '#ffd84d',
        '#c57bff',
        '#ff9442',
        '#3ce8e0',
        '#ff6eb4',
        '#a8e84c',
        '#7c8cff',
        '#f5a67e',
        '#d8e2ee',
    ];

    public function __construct($host, $user, $password, $dbName = 'FVCampaign')
    {
        $this->conn = @new mysqli($host, $user, $password, $dbName);
        if ($this->conn->connect_error) {
            throw new Exception('Campaign database connection failed (' . $dbName . '): ' . $this->conn->connect_error);
        }
        $this->conn->set_charset('utf8mb4');
    }

    private const FLEET_STANCES = ['COMBAT_READY', 'EXPLORATION', 'FAST_MOVE', 'SYSTEM_DEFENSE'];

    public const SENSOR_RULES = [
        'systemBaseRange' => 1.0,
        'outpostRange' => 2.0,
        'sensorStationRange' => 3.0,
        'fleetBaseRange' => 1.0,
        'fleetElintRange' => 2.0,
        'explorationBonus' => 1.0,
        'normalSpeed' => 1.0,
        'flankSpeed' => 3.0,
    ];

    // Currently all builds are 1 turn and ready the next turn; turns are still tracked
    // so multi-turn build times can be adjusted later without schema changes.
    public const FACILITY_CATALOG = [
        'mining_facility' => [
            'type' => 'mining_facility',
            'label' => 'Mining Station',
            'fvPhpclass' => 'CustomMiningBase',
            'cost' => 300,
            'turns' => 1,
            'category' => 'orbital',
            'requires' => 'colony_or_outpost',
            'description' => 'Extracts planetary and asteroid resources for your empire. Can be built at Colonies or Outposts.',
        ],
        'bureaucracy' => [
            'type' => 'bureaucracy',
            'label' => 'Bureaucracy',
            'fvPhpclass' => 'smallBase',
            'cost' => 350,
            'turns' => 1,
            'category' => 'orbital',
            'requires' => 'colony',
            'description' => 'Imperial administrative hub built in orbit around a Colony. Reduces this Colony\'s Admin Burden by 1 BP (3 → 2 BP).',
        ],
        'fleet_hq' => [
            'type' => 'fleet_hq',
            'label' => 'Fleet HQ',
            'fvPhpclass' => 'smallBase',
            'cost' => 600,
            'turns' => 1,
            'category' => 'orbital',
            'requires' => 'colony',
            'upgradeOnly' => true,
            'description' => 'Upgraded from your Homeworld panel (Lv 1–4) to increase Admiral & Raid Commander caps and max fleet size.',
        ],
        'sensor_station' => [
            'type' => 'sensor_station',
            'label' => 'Long Range Sensor Station',
            'fvPhpclass' => 'smallBase',
            'cost' => 400,
            'turns' => 1,
            'category' => 'orbital',
            'requires' => 'colony',
            'description' => 'Extends system sensor coverage to 3 units. Built in orbit around a Colony.',
        ],
        'star_base' => [
            'type' => 'star_base',
            'label' => 'Star Base',
            'fvPhpclass' => 'smallBase',
            'cost' => 750,
            'turns' => 1,
            'category' => 'orbital',
            'requires' => 'colony',
            'description' => 'Fortified orbital defense station guarding a Colony.',
        ],
        'shipyard' => [
            'type' => 'shipyard',
            'label' => 'Starship Yard',
            'fvPhpclass' => 'smallBase',
            'cost' => 500,
            'turns' => 1,
            'category' => 'orbital',
            'requires' => 'colony',
            'description' => 'Constructs and repairs starships in orbit around a Colony.',
        ],
        'supply_base' => [
            'type' => 'supply_base',
            'label' => 'Supply Base',
            'fvPhpclass' => 'smallBase',
            'cost' => 450,
            'turns' => 1,
            'category' => 'orbital',
            'requires' => 'colony',
            'description' => 'Provides supply through the Jump Gate corridor network for fleets and structures.',
        ],
        'mine_field' => [
            'type' => 'mine_field',
            'label' => 'Mine Field',
            'fvPhpclass' => 'proxMineDefender',
            'cost' => 200,
            'turns' => 1,
            'category' => 'orbital',
            'requires' => 'colony',
            'description' => 'Defensive orbital minefield protecting Colony approaches.',
        ],
        'outpost' => [
            'type' => 'outpost',
            'label' => 'Outpost',
            'fvPhpclass' => 'smallBase',
            'cost' => 250,
            'turns' => 1,
            'category' => 'outpost',
            'requires' => 'any_body',
            'description' => 'Frontier outpost around any planet or asteroid belt in an owned system. Sensor range 2; can build Mining Stations.',
        ],
        'colony' => [
            'type' => 'colony',
            'label' => 'Colony',
            'fvPhpclass' => 'smallBase',
            'cost' => 400,
            'turns' => 1,
            'category' => 'colony',
            'requires' => 'habitable_planet',
            'description' => 'Establishes a planetary Colony on a habitable world, unlocking orbital structures.',
        ],
    ];

}
