<?php

require_once dirname(__DIR__) . '/campaign/CampaignPhases.php';

class CampaignDB
{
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
    ];

    public const ECONOMY_RULES = [
        'initialFleetPoints'         => CampaignPhases::INITIAL_FLEET_POINTS,
        'baseFleetPoints'            => 3000,
        'maxFleetPoints'             => 4500, // Lv 4 max: baseFleetPoints + (fleetHqMaxLevel - 1) * fleetHqSizeBonus
        'fleetHqSizeBonus'           => 500,  // +500 pts max fleet size per HQ level above Lv 1
        'fleetHqMaxLevel'            => 4,    // Max Fleet HQ level (1..4)
        'fleetHqUpkeepBasePct'       => 2.0,  // Option 2: Lv 1 = 0%, Lv 2 = 2%, Lv 3 = 5% (+3%), Lv 4 = 9% (+4%) of maxFleetPoints
        'shipUpkeepRate'             => 0.10,
        'systemDefenseCap'           => 800,
        'outpostUpkeep'              => 50,
        'colonyBaseIncome'           => 150,
        'homeworldIncome'            => 400,
        'foundOutpostCost'           => 200,
        'upgradeOutpostToColonyCost' => 600,
    ];

    /**
     * Normalize & clamp custom per-campaign economy rules and planet quality multipliers.
     *
     * @return array{rules:array<string,int|float>, qualities:array<string,array{label:string,multiplier:float}>}
     */
    public static function normalizeEconomyConfig(?array $rawRules = null, ?array $rawQualities = null): array
    {
        $rules = self::ECONOMY_RULES;
        if (is_array($rawRules)) {
            if (isset($rawRules['initialFleetPoints'])) {
                $rules['initialFleetPoints'] = max(500, min(20000, (int)$rawRules['initialFleetPoints']));
            }
            if (isset($rawRules['baseFleetPoints'])) {
                $rules['baseFleetPoints'] = max(500, min(20000, (int)$rawRules['baseFleetPoints']));
            }
            if (isset($rawRules['fleetHqSizeBonus'])) {
                $rules['fleetHqSizeBonus'] = max(0, min(5000, (int)$rawRules['fleetHqSizeBonus']));
            }
            if (isset($rawRules['fleetHqMaxLevel'])) {
                $rules['fleetHqMaxLevel'] = max(1, min(8, (int)$rawRules['fleetHqMaxLevel']));
            }
            if (isset($rawRules['fleetHqUpkeepBasePct'])) {
                $rules['fleetHqUpkeepBasePct'] = round(max(0.0, min(20.0, (float)$rawRules['fleetHqUpkeepBasePct'])), 2);
            }
            if (isset($rawRules['maxFleetPoints'])) {
                $rules['maxFleetPoints'] = max(500, min(30000, (int)$rawRules['maxFleetPoints']));
            } else {
                $rules['maxFleetPoints'] = (int)$rules['baseFleetPoints'] + ((int)$rules['fleetHqMaxLevel'] - 1) * (int)$rules['fleetHqSizeBonus'];
            }
            if (isset($rawRules['shipUpkeepRate'])) {
                $rate = (float)$rawRules['shipUpkeepRate'];
                if ($rate > 1.0) {
                    $rate = $rate / 100.0;
                }
                $rules['shipUpkeepRate'] = round(max(0.0, min(0.50, $rate)), 4);
            }
            if (isset($rawRules['systemDefenseCap'])) {
                $rules['systemDefenseCap'] = max(0, min(5000, (int)$rawRules['systemDefenseCap']));
            }
            if (isset($rawRules['outpostUpkeep'])) {
                $rules['outpostUpkeep'] = max(0, min(500, (int)$rawRules['outpostUpkeep']));
            }
            if (isset($rawRules['colonyBaseIncome'])) {
                $rules['colonyBaseIncome'] = max(0, min(2000, (int)$rawRules['colonyBaseIncome']));
            }
            if (isset($rawRules['homeworldIncome'])) {
                $rules['homeworldIncome'] = max(0, min(5000, (int)$rawRules['homeworldIncome']));
            }
            if (isset($rawRules['foundOutpostCost'])) {
                $rules['foundOutpostCost'] = max(0, min(2000, (int)$rawRules['foundOutpostCost']));
            }
            if (isset($rawRules['upgradeOutpostToColonyCost'])) {
                $rules['upgradeOutpostToColonyCost'] = max(0, min(5000, (int)$rawRules['upgradeOutpostToColonyCost']));
            }
        }

        $qualities = self::PLANET_QUALITIES;
        if (is_array($rawQualities)) {
            foreach ($qualities as $key => $def) {
                if (isset($rawQualities[$key])) {
                    $entry = $rawQualities[$key];
                    $mult = is_array($entry) ? ($entry['multiplier'] ?? $def['multiplier']) : $entry;
                    $qualities[$key]['multiplier'] = round(max(0.1, min(3.0, (float)$mult)), 2);
                }
            }
        }

        return ['rules' => $rules, 'qualities' => $qualities];
    }

    /**
     * Compute a player's Fleet HQ level (1..fleetHqMaxLevel), max mobile fleets, max fleet size,
     * and fixed escalating Fleet HQ upkeep (Option 2: 0% / 2% / 5% / 9% / 14%... of maxFleetPoints).
     * Baseline is Level 1 (1 mobile fleet, baseFleetPoints, 0 HQ upkeep).
     *
     * @return array{fleetHqLevel:int, maxFleets:int, maxFleetPoints:int, fleetHqUpkeepPct:float, fleetHqUpkeep:int}
     */
    public static function computeFleetHqStats(int $activeFleetHqCount, ?array $rules = null): array
    {
        $r = $rules ?: self::ECONOMY_RULES;
        $maxLvl = max(1, (int)($r['fleetHqMaxLevel'] ?? self::ECONOMY_RULES['fleetHqMaxLevel']));
        $level = max(1, min($maxLvl, 1 + max(0, $activeFleetHqCount)));
        $basePts = (int)($r['baseFleetPoints'] ?? self::ECONOMY_RULES['baseFleetPoints']);
        $sizeBonus = (int)($r['fleetHqSizeBonus'] ?? self::ECONOMY_RULES['fleetHqSizeBonus']);
        $maxCapPts = (int)($r['maxFleetPoints'] ?? ($basePts + ($maxLvl - 1) * $sizeBonus));
        $basePct = (float)($r['fleetHqUpkeepBasePct'] ?? self::ECONOMY_RULES['fleetHqUpkeepBasePct']);

        $hqPct = 0.0;
        if ($level > 1 && $basePct > 0.0) {
            for ($i = 0; $i < ($level - 1); $i++) {
                $hqPct += ($basePct + $i);
            }
        }
        $hqPct = round($hqPct, 2);
        $hqUpkeep = (int)round($maxCapPts * ($hqPct / 100.0));

        return [
            'fleetHqLevel'     => $level,
            'maxFleets'        => $level,
            'maxFleetPoints'   => $basePts + ($level - 1) * $sizeBonus,
            'fleetHqUpkeepPct' => $hqPct,
            'fleetHqUpkeep'    => $hqUpkeep,
        ];
    }

    /** @return array{fleetHqLevel:int, maxFleets:int, maxFleetPoints:int, effectiveUpkeepRate:float} */
    private function getPlayerFleetHqStats(int $campaignId, int $userid, array $econRules): array
    {
        $cnt = 0;
        $stmt = $this->conn->prepare(
            "SELECT COUNT(*) AS cnt FROM campaign_building
             WHERE campaign_id = ? AND playerid = ? AND building_type = 'fleet_hq' AND status = 'ACTIVE'"
        );
        if ($stmt) {
            $stmt->bind_param('ii', $campaignId, $userid);
            $stmt->execute();
            $cnt = (int)($stmt->get_result()->fetch_assoc()['cnt'] ?? 0);
            $stmt->close();
        }
        return self::computeFleetHqStats($cnt, $econRules);
    }

    /** @return array{rules:array<string,int|float>, qualities:array<string,array{label:string,multiplier:float}>} */
    private function getCampaignEconomyConfig(int $campaignId): array
    {
        $stmt = $this->conn->prepare("SELECT fallback_config FROM campaign WHERE id = ?");
        if (!$stmt) {
            return self::normalizeEconomyConfig();
        }
        $stmt->bind_param('i', $campaignId);
        $stmt->execute();
        $row = $stmt->get_result()->fetch_assoc();
        $stmt->close();

        $fb = json_decode((string)($row['fallback_config'] ?? '{}'), true);
        if (!is_array($fb)) {
            return self::normalizeEconomyConfig();
        }
        return self::normalizeEconomyConfig(
            is_array($fb['economyRules'] ?? null) ? $fb['economyRules'] : null,
            is_array($fb['planetQualities'] ?? null) ? $fb['planetQualities'] : null
        );
    }

    public static function normalizeColonyLevel(?string $raw, bool $isHomeworld = false, ?int $ownerPlayerId = null): string
    {
        if ($isHomeworld) {
            return 'HOMEWORLD';
        }
        $lvl = strtoupper(trim((string)$raw));
        if ($lvl !== '' && $lvl !== 'NONE' && in_array($lvl, self::COLONY_LEVELS, true)) {
            return $lvl;
        }
        if ($ownerPlayerId !== null) {
            return 'COLONY';
        }
        return 'NONE';
    }

    public static function normalizePlanetQuality(?string $raw, int $resources = 5): string
    {
        $q = strtolower(trim((string)$raw));
        if ($q !== '' && isset(self::PLANET_QUALITIES[$q])) {
            return $q;
        }
        if ($resources <= 2) {
            return 'poor';
        }
        if ($resources <= 4) {
            return 'marginal';
        }
        if ($resources <= 6) {
            return 'standard';
        }
        if ($resources <= 8) {
            return 'rich';
        }
        return 'pristine';
    }

    public static function computeSystemIncome(
        string $colonyLevel,
        string $planetQuality = 'standard',
        ?array $rules = null,
        ?array $qualities = null
    ): int {
        $r = $rules ?: self::ECONOMY_RULES;
        $qMap = $qualities ?: self::PLANET_QUALITIES;
        $lvl = strtoupper(trim($colonyLevel));
        if ($lvl === 'HOMEWORLD') {
            return (int)($r['homeworldIncome'] ?? self::ECONOMY_RULES['homeworldIncome']);
        }
        if ($lvl === 'COLONY') {
            $q = self::normalizePlanetQuality($planetQuality);
            $mult = (float)($qMap[$q]['multiplier'] ?? self::PLANET_QUALITIES[$q]['multiplier']);
            $base = (int)($r['colonyBaseIncome'] ?? self::ECONOMY_RULES['colonyBaseIncome']);
            return (int)round($base * $mult);
        }
        if ($lvl === 'OUTPOST') {
            return -(int)($r['outpostUpkeep'] ?? self::ECONOMY_RULES['outpostUpkeep']);
        }
        return 0;
    }

    public static function computeShipUpkeep(int $totalShipPoints, ?array $rules = null, ?float $rateOverride = null): int
    {
        if ($totalShipPoints <= 0) {
            return 0;
        }
        $rate = $rateOverride !== null
            ? $rateOverride
            : (float)(($rules['shipUpkeepRate'] ?? null) ?? self::ECONOMY_RULES['shipUpkeepRate']);
        return (int)round($totalShipPoints * $rate);
    }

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

    private function normalizeHexColor(string $color): string
    {
        $c = strtolower(trim($color));
        if (preg_match('/^#[0-9a-f]{6}$/', $c)) {
            return $c;
        }
        return '';
    }

    private function pickAvailableColor(int $campaignId, int $excludeUserId = 0): string
    {
        $used = [];
        $stmt = $this->conn->prepare(
            "SELECT color FROM campaign_player WHERE campaign_id = ? AND color IS NOT NULL AND color != '' AND (playerid IS NULL OR playerid != ?)"
        );
        if ($stmt) {
            $stmt->bind_param('ii', $campaignId, $excludeUserId);
            $stmt->execute();
            $res = $stmt->get_result();
            while ($row = $res->fetch_assoc()) {
                $used[strtolower($row['color'])] = true;
            }
            $stmt->close();
        }
        foreach (self::DEFAULT_COLORS as $c) {
            if (!isset($used[strtolower($c)])) {
                return $c;
            }
        }
        return self::DEFAULT_COLORS[0];
    }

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
            'description' => 'Imperial administrative hub built in orbit around a Colony.',
        ],
        'fleet_hq' => [
            'type' => 'fleet_hq',
            'label' => 'Fleet HQ',
            'fvPhpclass' => 'smallBase',
            'cost' => 600,
            'turns' => 1,
            'category' => 'orbital',
            'requires' => 'colony',
            'description' => 'Fleet command headquarters built in orbit around a Colony.',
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

    /**
     * Returns the canonical list of buildable orbital locations (planets and asteroid belts)
     * in a star system row, matching the frontend system hex view generation.
     *
     * @return array<int, array{name:string, kind:string, habitable:bool}>
     */
    private function getSystemLocations(array $sysRow): array
    {
        $sysName = (string)($sysRow['name'] ?? 'System');
        $bodies = json_decode($sysRow['bodies_json'] ?? '[]', true);
        $locations = [];

        if (is_array($bodies) && count($bodies) > 0) {
            foreach (array_slice($bodies, 0, 12) as $idx => $b) {
                if (!is_array($b)) continue;
                $cat = strtolower((string)($b['category'] ?? 'planet'));
                if ($cat === 'jump_gate' || $cat === 'station') continue;
                if ($cat === 'asteroid_belt') {
                    $locations[] = [
                        'name' => trim((string)($b['name'] ?? ($sysName . ' Asteroid Belt'))),
                        'kind' => 'asteroid_belt',
                        'habitable' => false,
                    ];
                } else {
                    $locations[] = [
                        'name' => trim((string)($b['name'] ?? ($sysName . ' ' . ($idx + 1)))),
                        'kind' => 'planet',
                        'habitable' => !empty($b['habitable']),
                    ];
                }
            }
        } else {
            $romans = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
            $pCount = min(7, max(0, (int)($sysRow['planets'] ?? 0)));
            $habCount = max(0, (int)($sysRow['habitable_planets'] ?? 0));
            for ($i = 0; $i < $pCount; $i++) {
                $suffix = $romans[$i] ?? (string)($i + 1);
                $locations[] = [
                    'name' => $sysName . ' ' . $suffix,
                    'kind' => 'planet',
                    'habitable' => $i < $habCount,
                ];
            }
            $beltCount = max(0, (int)($sysRow['asteroid_belts'] ?? 0));
            for ($b = 0; $b < $beltCount; $b++) {
                $locations[] = [
                    'name' => $b === 0 ? ($sysName . ' Asteroid Belt') : ($sysName . ' Asteroid Belt ' . ($b + 1)),
                    'kind' => 'asteroid_belt',
                    'habitable' => false,
                ];
            }
        }
        return $locations;
    }

    /**
     * Computes distance-based detection chance (25%-75%) for 2u HSB moves (1.0u < dist <= 2.0u).
     */
    public static function computeHsb2DetectionChance(float $distUnits): int
    {
        $frac = min(1.0, max(0.0, $distUnits - 1.0));
        return (int)round(25.0 + $frac * 50.0);
    }

    private function isShipElint(array $ship): bool
    {
        $st = is_array($ship['state'] ?? null) ? $ship['state'] : [];
        if (!empty($st['isElint']) || !empty($st['elint'])) {
            return true;
        }
        $hay = strtolower(trim((string)($ship['shipClass'] ?? '') . ' ' . (string)($ship['phpclass'] ?? '')));
        if ($hay !== '' && preg_match('/\b(elint|scout|oracle|ew|recon|pathfinder|seer|tracker)\b|elint|scout/i', $hay)) {
            return true;
        }
        return false;
    }

    private function isShipJumpCapable(array $ship): bool
    {
        $st = is_array($ship['state'] ?? null) ? $ship['state'] : [];
        if (array_key_exists('hasJumpEngine', $st)) {
            return !empty($st['hasJumpEngine']);
        }
        if (array_key_exists('jumpEngine', $st)) {
            return !empty($st['jumpEngine']);
        }
        if (array_key_exists('hasJumpDrive', $st)) {
            return !empty($st['hasJumpDrive']);
        }
        $hay = strtolower(trim(
            (string)($ship['shipClass'] ?? '') . ' ' .
            (string)($ship['phpclass'] ?? '') . ' ' .
            (string)($st['category'] ?? '')
        ));
        if ($hay === '') {
            return false;
        }
        // Small craft, escorts, freighters, OSATs, and bases without explicit jumpEngine are not jump-capable
        if (preg_match('/\b(freighter|cargo|transport|hauler|corvette|frigate|patrol|gunboat|fighter|osat|base|mine|cutter|skirmisher|raider)\b/i', $hay)) {
            return false;
        }
        // Capital warships, cruisers, destroyers, carriers, scouts/explorers are jump-capable by default
        if (preg_match('/\b(dreadnought|battleship|battlecruiser|carrier|cruiser|destroyer|command|warlock|omega|primus|sharlin|bintak|bin\'tak|explorer|scout|capital|heavy)\b/i', $hay)) {
            return true;
        }
        return ((int)($ship['pointCost'] ?? 0)) >= 500;
    }

    private function computeFleetSensorRange(array $fleet): float
    {
        $stance = strtoupper(trim((string)($fleet['stance'] ?? 'COMBAT_READY')));
        if ($stance === 'FAST_MOVE') {
            return 0.0;
        }
        $hasElint = !empty($fleet['hasElint']);
        $base = $hasElint ? self::SENSOR_RULES['fleetElintRange'] : self::SENSOR_RULES['fleetBaseRange'];
        if ($stance === 'EXPLORATION') {
            $base += self::SENSOR_RULES['explorationBonus'];
        }
        return (float)$base;
    }

    public function normalizeFleetStance(string $stance): string
    {
        $key = strtoupper(trim($stance));
        if (!in_array($key, self::FLEET_STANCES, true)) {
            throw new Exception('Invalid fleet stance.');
        }
        return $key;
    }

    public function createCampaign(int $dmPlayerId, array $payload): int
    {
        $name = trim((string)($payload['name'] ?? ''));
        if ($name === '') {
            throw new Exception('Campaign name is required.');
        }

        $ruleSet = trim((string)($payload['ruleSet'] ?? 'fv_test_campaign'));
        $maxPlayers = max(2, min(16, (int)($payload['playerCount'] ?? 4)));
        $acceptedRaces = $payload['acceptedRaces'] ?? [];
        if (!is_array($acceptedRaces) || count($acceptedRaces) === 0) {
            throw new Exception('At least one accepted race is required.');
        }

        $map = $payload['mapConfig'] ?? [];
        $mapWidth = max(6, min(100, (int)($map['width'] ?? 12)));
        $mapHeight = max(4, min(100, (int)($map['height'] ?? 8)));
        $mapSeed = (int)($map['seed'] ?? 104729);
        $resourceAbundance = (string)($map['resourceAbundance'] ?? 'standard');
        $habitableRate = max(0, min(100, (int)($map['habitableRate'] ?? 40)));
        $econNormalized = self::normalizeEconomyConfig(
            is_array($payload['economyRules'] ?? null) ? $payload['economyRules'] : null,
            is_array($payload['planetQualities'] ?? null) ? $payload['planetQualities'] : null
        );
        $fallbackConfig = json_encode([
            'fallbackTemplate' => $map['fallbackTemplate'] ?? null,
            'customFallbacks' => $map['customFallbacks'] ?? [],
            'startZones' => $map['startZones'] ?? [],
            'raceTemplates' => $map['raceTemplates'] ?? [],
            'jumpGateCorridors' => max(1, min(4, (int)($map['jumpGateCorridors'] ?? 1))),
            'economyRules' => $econNormalized['rules'],
            'planetQualities' => $econNormalized['qualities'],
        ], JSON_UNESCAPED_UNICODE);

        $acceptedJson = json_encode(array_values($acceptedRaces), JSON_UNESCAPED_UNICODE);
        $now = time();

        $this->conn->begin_transaction();
        try {
            $stmt = $this->conn->prepare(
                "INSERT INTO campaign
                 (name, rule_set, dm_playerid, status, phase, current_turn, turn_ready, max_players, accepted_races,
                  map_width, map_height, map_seed, resource_abundance, habitable_rate, fallback_config, created_at, updated_at)
                 VALUES (?, ?, ?, 'SETUP', 'campaign_setup', 0, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
            );
            $stmt->bind_param(
                'ssiisiiisisii',
                $name,
                $ruleSet,
                $dmPlayerId,
                $maxPlayers,
                $acceptedJson,
                $mapWidth,
                $mapHeight,
                $mapSeed,
                $resourceAbundance,
                $habitableRate,
                $fallbackConfig,
                $now,
                $now
            );
            $stmt->execute();
            $campaignId = (int)$this->conn->insert_id;
            $stmt->close();

            // Slot 1: Creator is always Campaign Master (CM) & Joined
            $slotStmt = $this->conn->prepare(
                "INSERT INTO campaign_player (campaign_id, slot_number, playerid, role, invite_status, faction, color, is_ready)
                 VALUES (?, ?, ?, ?, ?, NULL, ?, ?)"
            );

            $slot1 = 1;
            $roleCm = 'CM';
            $statusJoined = 'JOINED';
            $cmColor = self::DEFAULT_COLORS[0];
            $ready0 = 0;
            $slotStmt->bind_param('iiisssi', $campaignId, $slot1, $dmPlayerId, $roleCm, $statusJoined, $cmColor, $ready0);
            $slotStmt->execute();

            $reservedSlots = is_array($payload['reservedSlots'] ?? null) ? $payload['reservedSlots'] : [];
            $rolePlayer = 'PLAYER';
            $nullColor = null;

            for ($i = 0; $i < $maxPlayers - 1; $i++) {
                $slotNum = $i + 2;
                $res = $reservedSlots[$i] ?? null;
                if (is_array($res) && !empty($res['id'])) {
                    $pid = (int)$res['id'];
                    $invStatus = 'INVITED';
                    $slotStmt->bind_param('iiisssi', $campaignId, $slotNum, $pid, $rolePlayer, $invStatus, $nullColor, $ready0);
                } else {
                    $pid = null;
                    $invStatus = 'OPEN';
                    $slotStmt->bind_param('iiisssi', $campaignId, $slotNum, $pid, $rolePlayer, $invStatus, $nullColor, $ready0);
                }
                $slotStmt->execute();
            }
            $slotStmt->close();

            // Systems
            $systems = is_array($map['systems'] ?? null) ? $map['systems'] : [];
            if (count($systems) > 0) {
                $sysStmt = $this->conn->prepare(
                    "INSERT INTO campaign_system
                     (campaign_id, local_system_id, name, x, y, owner_race, owner_playerid, is_homeworld,
                      colony_level, planet_quality,
                      planets, habitable_planets, resources, asteroid_belts, nebulae, moons, bodies_json)
                     VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
                );
                foreach ($systems as $s) {
                    $localId = (int)($s['id'] ?? 0);
                    $sName = (string)($s['name'] ?? ('System ' . $localId));
                    $sx = (float)($s['x'] ?? 0);
                    $sy = (float)($s['y'] ?? 0);
                    $ownerRace = isset($s['ownerRace']) && $s['ownerRace'] !== '' ? (string)$s['ownerRace'] : null;
                    $isHw = !empty($s['isHomeworld']) ? 1 : 0;
                    $planets = (int)($s['planets'] ?? 0);
                    $hab = (int)($s['habitablePlanets'] ?? 0);
                    $res = (int)($s['resources'] ?? 0);
                    $belts = (int)($s['asteroidBelts'] ?? 0);
                    $neb = (int)($s['nebulae'] ?? 0);
                    $moons = (int)($s['moons'] ?? 0);
                    $colLevel = self::normalizeColonyLevel((string)($s['colonyLevel'] ?? ''), $isHw === 1, null);
                    $pQuality = $isHw === 1
                        ? 'standard'
                        : self::normalizePlanetQuality((string)($s['planetQuality'] ?? ''), $res);
                    $bodiesJson = isset($s['planetBodies']) ? json_encode($s['planetBodies'], JSON_UNESCAPED_UNICODE) : null;

                    $sysStmt->bind_param(
                        'iisddsissiiiiiis',
                        $campaignId,
                        $localId,
                        $sName,
                        $sx,
                        $sy,
                        $ownerRace,
                        $isHw,
                        $colLevel,
                        $pQuality,
                        $planets,
                        $hab,
                        $res,
                        $belts,
                        $neb,
                        $moons,
                        $bodiesJson
                    );
                    $sysStmt->execute();
                }
                $sysStmt->close();
            }

            // Jump Gates
            $gates = is_array($map['jumpGates'] ?? null) ? $map['jumpGates'] : [];
            if (count($gates) > 0) {
                $gateStmt = $this->conn->prepare(
                    "INSERT INTO campaign_jump_gate (campaign_id, from_system_id, to_system_id) VALUES (?, ?, ?)"
                );
                foreach ($gates as $g) {
                    $fromId = (int)($g['from'] ?? 0);
                    $toId = (int)($g['to'] ?? 0);
                    if ($fromId > 0 && $toId > 0) {
                        $gateStmt->bind_param('iii', $campaignId, $fromId, $toId);
                        $gateStmt->execute();
                    }
                }
                $gateStmt->close();
            }

            // Terrain Features
            $terrain = is_array($map['terrainFeatures'] ?? null) ? $map['terrainFeatures'] : [];
            if (count($terrain) > 0) {
                $terStmt = $this->conn->prepare(
                    "INSERT INTO campaign_terrain (campaign_id, terrain_type, name, x, y, radius) VALUES (?, ?, ?, ?, ?, ?)"
                );
                foreach ($terrain as $tf) {
                    $tType = (string)($tf['type'] ?? 'nebula');
                    $tName = (string)($tf['name'] ?? 'Terrain');
                    $tx = (float)($tf['x'] ?? 0);
                    $ty = (float)($tf['y'] ?? 0);
                    $tr = (float)($tf['radius'] ?? 2.5);
                    $terStmt->bind_param('issddd', $campaignId, $tType, $tName, $tx, $ty, $tr);
                    $terStmt->execute();
                }
                $terStmt->close();
            }

            $dmName = Manager::getPlayerName($dmPlayerId);
            $this->logActivity($campaignId, $dmPlayerId, 'CREATED', ucfirst($dmName) . ' created campaign "' . $name . '".');

            $this->conn->commit();
            return $campaignId;
        } catch (Throwable $e) {
            $this->conn->rollback();
            throw $e;
        }
    }

    public function getCampaignLists(int $userid): array
    {
        $yourCampaigns = [];
        $joinCampaigns = [];
        $recentActivity = [];

        $sql = "SELECT c.id, c.name, c.rule_set, c.dm_playerid, c.status, c.current_turn, c.turn_ready,
                       c.max_players, c.map_width, c.map_height, c.created_at,
                       (SELECT COUNT(*) FROM campaign_player cp2 WHERE cp2.campaign_id = c.id AND cp2.invite_status = 'JOINED') AS joined_count,
                       (SELECT COUNT(*) FROM campaign_player cp3 WHERE cp3.campaign_id = c.id AND cp3.invite_status = 'OPEN') AS open_count,
                       mycp.role AS my_role, mycp.invite_status AS my_invite_status, mycp.faction AS my_faction, mycp.is_ready AS my_ready
                FROM campaign c
                LEFT JOIN campaign_player mycp ON mycp.campaign_id = c.id AND mycp.playerid = ?
                ORDER BY c.updated_at DESC, c.id DESC";

        $stmt = $this->conn->prepare($sql);
        $stmt->bind_param('i', $userid);
        $stmt->execute();
        $res = $stmt->get_result();

        while ($row = $res->fetch_assoc()) {
            $dmName = ucfirst(Manager::getPlayerName((int)$row['dm_playerid']));
            $item = [
                'id' => (int)$row['id'],
                'name' => $row['name'],
                'ruleSet' => $row['rule_set'],
                'dmPlayerId' => (int)$row['dm_playerid'],
                'dmName' => $dmName,
                'status' => $row['status'],
                'currentTurn' => (int)$row['current_turn'],
                'turnReady' => (int)$row['turn_ready'] === 1,
                'maxPlayers' => (int)$row['max_players'],
                'joinedCount' => (int)$row['joined_count'],
                'openCount' => (int)$row['open_count'],
                'mapWidth' => (int)$row['map_width'],
                'mapHeight' => (int)$row['map_height'],
                'myRole' => $row['my_role'],
                'myInviteStatus' => $row['my_invite_status'],
                'myFaction' => $row['my_faction'],
                'myReady' => (int)$row['my_ready'] === 1,
            ];

            if ($row['my_invite_status'] === 'JOINED' || (int)$row['dm_playerid'] === $userid) {
                $yourCampaigns[] = $item;
            } elseif ($row['status'] === 'SETUP' && ($row['my_invite_status'] === 'INVITED' || (int)$row['open_count'] > 0)) {
                $joinCampaigns[] = $item;
            }
        }
        $stmt->close();

        $phaseDefs = CampaignPhases::definitions();
        $actSql = "SELECT a.id, a.campaign_id, c.name AS campaign_name, c.status, c.current_turn, c.phase,
                          c.max_players, c.map_width, c.map_height, c.dm_playerid,
                          (SELECT COUNT(*) FROM campaign_player cp2 WHERE cp2.campaign_id = c.id AND cp2.invite_status = 'JOINED') AS joined_count,
                          a.event_type, a.message, a.created_at
                   FROM campaign_activity a
                   JOIN campaign c ON c.id = a.campaign_id
                   WHERE a.id = (
                       SELECT MAX(a2.id)
                       FROM campaign_activity a2
                       WHERE a2.campaign_id = a.campaign_id
                         AND a2.event_type IN ('STARTED', 'PHASE')
                   )
                   ORDER BY a.created_at DESC, a.id DESC
                   LIMIT 20";
        $actRes = $this->conn->query($actSql);
        if ($actRes) {
            while ($arow = $actRes->fetch_assoc()) {
                $phaseKey = (string)($arow['phase'] ?? CampaignPhases::SETUP);
                $phaseLabel = isset($phaseDefs[$phaseKey]) ? $phaseDefs[$phaseKey]['label'] : $phaseKey;
                $recentActivity[] = [
                    'id' => (int)$arow['id'],
                    'campaignId' => (int)$arow['campaign_id'],
                    'campaignName' => $arow['campaign_name'],
                    'status' => $arow['status'],
                    'currentTurn' => (int)$arow['current_turn'],
                    'currentPhase' => $phaseKey,
                    'phaseLabel' => $phaseLabel,
                    'dmName' => ucfirst(Manager::getPlayerName((int)$arow['dm_playerid'])),
                    'joinedCount' => (int)$arow['joined_count'],
                    'maxPlayers' => (int)$arow['max_players'],
                    'mapWidth' => (int)$arow['map_width'],
                    'mapHeight' => (int)$arow['map_height'],
                    'eventType' => $arow['event_type'],
                    'message' => $arow['message'],
                    'createdAt' => (int)$arow['created_at'],
                ];
            }
        }

        return [
            'yourCampaigns' => $yourCampaigns,
            'joinCampaigns' => $joinCampaigns,
            'recentActivity' => $recentActivity,
        ];
    }

    /**
     * Private campaign action history â€” only accessible to joined players or the campaign's CM.
     */
    public function getCampaignHistory(int $campaignId, int $userid): array
    {
        $stmt = $this->conn->prepare("SELECT id, name, dm_playerid, status, current_turn, phase FROM campaign WHERE id = ?");
        $stmt->bind_param('i', $campaignId);
        $stmt->execute();
        $camp = $stmt->get_result()->fetch_assoc();
        $stmt->close();

        if (!$camp) {
            throw new RuntimeException('Campaign not found.');
        }

        $isMember = ((int)$camp['dm_playerid'] === $userid);
        if (!$isMember) {
            $mStmt = $this->conn->prepare(
                "SELECT id FROM campaign_player WHERE campaign_id = ? AND playerid = ? AND invite_status = 'JOINED' LIMIT 1"
            );
            $mStmt->bind_param('ii', $campaignId, $userid);
            $mStmt->execute();
            $isMember = (bool)$mStmt->get_result()->fetch_assoc();
            $mStmt->close();
        }

        if (!$isMember) {
            throw new RuntimeException('Only players in this campaign can view its history.');
        }

        $history = [];
        $hStmt = $this->conn->prepare(
            "SELECT id, event_type, message, created_at
             FROM campaign_activity
             WHERE campaign_id = ?
             ORDER BY created_at DESC, id DESC
             LIMIT 100"
        );
        $hStmt->bind_param('i', $campaignId);
        $hStmt->execute();
        $hRes = $hStmt->get_result();
        while ($row = $hRes->fetch_assoc()) {
            $history[] = [
                'id' => (int)$row['id'],
                'eventType' => $row['event_type'],
                'message' => $row['message'],
                'createdAt' => (int)$row['created_at'],
            ];
        }
        $hStmt->close();

        $phaseDefs = CampaignPhases::definitions();
        $phaseKey = (string)($camp['phase'] ?? CampaignPhases::SETUP);
        $phaseLabel = isset($phaseDefs[$phaseKey]) ? $phaseDefs[$phaseKey]['label'] : $phaseKey;

        return [
            'campaignId' => (int)$camp['id'],
            'campaignName' => $camp['name'],
            'status' => $camp['status'],
            'currentTurn' => (int)$camp['current_turn'],
            'currentPhase' => $phaseKey,
            'phaseLabel' => $phaseLabel,
            'history' => $history,
            'battleHistory' => $this->getBattleHistory($campaignId),
        ];
    }

    /**
     * Public campaign overview â€” viewable by any logged-in player from Recent Campaign Activity.
     * Exposes only public campaign info (metadata, participating factions, and phase changes).
     */
    public function getPublicCampaignInfo(int $campaignId): array
    {
        $stmt = $this->conn->prepare(
            "SELECT id, name, rule_set, dm_playerid, status, current_turn, phase,
                    max_players, map_width, map_height, created_at, updated_at
             FROM campaign WHERE id = ?"
        );
        $stmt->bind_param('i', $campaignId);
        $stmt->execute();
        $camp = $stmt->get_result()->fetch_assoc();
        $stmt->close();

        if (!$camp) {
            throw new RuntimeException('Campaign not found.');
        }

        $players = [];
        $joinedCount = 0;
        $pStmt = $this->conn->prepare(
            "SELECT slot_number, playerid, role, faction, color, invite_status
             FROM campaign_player
             WHERE campaign_id = ?
             ORDER BY slot_number ASC"
        );
        $pStmt->bind_param('i', $campaignId);
        $pStmt->execute();
        $pRes = $pStmt->get_result();
        while ($s = $pRes->fetch_assoc()) {
            $slotNum = (int)$s['slot_number'];
            $col = $this->normalizeHexColor((string)($s['color'] ?? ''));
            if ($col === '' && $s['invite_status'] === 'JOINED') {
                $col = self::DEFAULT_COLORS[($slotNum - 1) % count(self::DEFAULT_COLORS)];
            }
            if ($s['invite_status'] === 'JOINED') {
                $joinedCount++;
            }
            $players[] = [
                'slotNumber' => $slotNum,
                'username' => ($s['invite_status'] === 'JOINED' && !empty($s['playerid']))
                    ? ucfirst(Manager::getPlayerName((int)$s['playerid']))
                    : null,
                'role' => $s['role'],
                'faction' => $s['faction'] ?: null,
                'color' => $col ?: null,
                'inviteStatus' => $s['invite_status'],
            ];
        }
        $pStmt->close();

        $sysCount = 0;
        $sStmt = $this->conn->prepare("SELECT COUNT(*) AS cnt FROM campaign_system WHERE campaign_id = ?");
        $sStmt->bind_param('i', $campaignId);
        $sStmt->execute();
        $sRow = $sStmt->get_result()->fetch_assoc();
        if ($sRow) $sysCount = (int)$sRow['cnt'];
        $sStmt->close();

        $gateCount = 0;
        $gStmt = $this->conn->prepare("SELECT COUNT(*) AS cnt FROM campaign_jump_gate WHERE campaign_id = ?");
        $gStmt->bind_param('i', $campaignId);
        $gStmt->execute();
        $gRow = $gStmt->get_result()->fetch_assoc();
        if ($gRow) $gateCount = (int)$gRow['cnt'];
        $gStmt->close();

        $phaseEvents = [];
        $eStmt = $this->conn->prepare(
            "SELECT id, event_type, message, created_at
             FROM campaign_activity
             WHERE campaign_id = ? AND event_type IN ('STARTED', 'PHASE')
             ORDER BY created_at DESC, id DESC
             LIMIT 25"
        );
        $eStmt->bind_param('i', $campaignId);
        $eStmt->execute();
        $eRes = $eStmt->get_result();
        while ($erow = $eRes->fetch_assoc()) {
            $phaseEvents[] = [
                'id' => (int)$erow['id'],
                'eventType' => $erow['event_type'],
                'message' => $erow['message'],
                'createdAt' => (int)$erow['created_at'],
            ];
        }
        $eStmt->close();

        $phaseDefs = CampaignPhases::definitions();
        $phaseKey = (string)($camp['phase'] ?? CampaignPhases::SETUP);
        $phaseDef = $phaseDefs[$phaseKey] ?? null;

        return [
            'id' => (int)$camp['id'],
            'name' => $camp['name'],
            'ruleSet' => $camp['rule_set'],
            'dmName' => ucfirst(Manager::getPlayerName((int)$camp['dm_playerid'])),
            'status' => $camp['status'],
            'currentTurn' => (int)$camp['current_turn'],
            'currentPhase' => $phaseKey,
            'phaseLabel' => $phaseDef ? $phaseDef['label'] : $phaseKey,
            'phaseDescription' => $phaseDef ? $phaseDef['description'] : '',
            'maxPlayers' => (int)$camp['max_players'],
            'joinedCount' => $joinedCount,
            'mapWidth' => (int)$camp['map_width'],
            'mapHeight' => (int)$camp['map_height'],
            'systemCount' => $sysCount,
            'jumpGateCount' => $gateCount,
            'players' => $players,
            'phaseEvents' => $phaseEvents,
        ];
    }

    public function getCampaignDetails(int $campaignId, int $userid): array
    {
        // If all players are already ready in SETUP, transition cleanly into campaign_initial
        $this->tryStartCampaignIfAllReady($campaignId);

        $stmt = $this->conn->prepare("SELECT * FROM campaign WHERE id = ?");
        $stmt->bind_param('i', $campaignId);
        $stmt->execute();
        $camp = $stmt->get_result()->fetch_assoc();
        $stmt->close();

        if (!$camp) {
            throw new Exception('Campaign not found.');
        }

        $slots = [];
        $slotStmt = $this->conn->prepare(
            "SELECT id, slot_number, playerid, role, invite_status, faction, color, is_ready, treasury
             FROM campaign_player WHERE campaign_id = ? ORDER BY slot_number ASC"
        );
        $slotStmt->bind_param('i', $campaignId);
        $slotStmt->execute();
        $sRes = $slotStmt->get_result();
        while ($s = $sRes->fetch_assoc()) {
            $pid = $s['playerid'] !== null ? (int)$s['playerid'] : null;
            $slotNum = (int)$s['slot_number'];
            $col = $this->normalizeHexColor((string)($s['color'] ?? ''));
            if ($col === '' && $s['invite_status'] === 'JOINED') {
                $col = self::DEFAULT_COLORS[($slotNum - 1) % count(self::DEFAULT_COLORS)];
            }
            $slots[] = [
                'slotNumber' => $slotNum,
                'playerId' => $pid,
                'username' => $pid ? ucfirst(Manager::getPlayerName($pid)) : null,
                'role' => $s['role'],
                'inviteStatus' => $s['invite_status'],
                'faction' => $s['faction'],
                'color' => $col ?: null,
                'isReady' => (int)$s['is_ready'] === 1,
                'treasury' => (int)$s['treasury'],
            ];
        }
        $slotStmt->close();

        $fallbackCfg = json_decode($camp['fallback_config'] ?? '{}', true);
        if (!is_array($fallbackCfg)) $fallbackCfg = [];
        $econCfg = self::normalizeEconomyConfig(
            is_array($fallbackCfg['economyRules'] ?? null) ? $fallbackCfg['economyRules'] : null,
            is_array($fallbackCfg['planetQualities'] ?? null) ? $fallbackCfg['planetQualities'] : null
        );
        $econRules = $econCfg['rules'];
        $econQualities = $econCfg['qualities'];

        $systems = [];
        $sysStmt = $this->conn->prepare("SELECT * FROM campaign_system WHERE campaign_id = ? ORDER BY local_system_id ASC");
        $sysStmt->bind_param('i', $campaignId);
        $sysStmt->execute();
        $sysRes = $sysStmt->get_result();
        while ($sy = $sysRes->fetch_assoc()) {
            $bodies = json_decode($sy['bodies_json'] ?? '[]', true);
            $ownerPid = $sy['owner_playerid'] !== null ? (int)$sy['owner_playerid'] : null;
            $isHw = (int)$sy['is_homeworld'] === 1;
            $resVal = (int)$sy['resources'];
            $colLevel = self::normalizeColonyLevel($sy['colony_level'] ?? null, $isHw, $ownerPid);
            $pQuality = $isHw
                ? 'standard'
                : self::normalizePlanetQuality($sy['planet_quality'] ?? null, $resVal);
            $qMeta = $econQualities[$pQuality] ?? self::PLANET_QUALITIES[$pQuality];
            $netInc = self::computeSystemIncome($colLevel, $pQuality, $econRules, $econQualities);
            $systems[] = [
                'id' => (int)$sy['local_system_id'],
                'name' => $sy['name'],
                'x' => (float)$sy['x'],
                'y' => (float)$sy['y'],
                'ownerRace' => $sy['owner_race'] ?? '',
                'ownerPlayerId' => $ownerPid,
                'isHomeworld' => $isHw,
                'colonyLevel' => $colLevel,
                'planetQuality' => $pQuality,
                'planetQualityLabel' => $qMeta['label'],
                'planetQualityMultiplier' => $qMeta['multiplier'],
                'netIncome' => $netInc,
                'planets' => (int)$sy['planets'],
                'habitablePlanets' => (int)$sy['habitable_planets'],
                'resources' => $resVal,
                'asteroidBelts' => (int)$sy['asteroid_belts'],
                'nebulae' => (int)$sy['nebulae'],
                'moons' => (int)$sy['moons'],
                'planetBodies' => is_array($bodies) ? $bodies : [],
            ];
        }
        $sysStmt->close();

        $gates = [];
        $gStmt = $this->conn->prepare("SELECT from_system_id, to_system_id FROM campaign_jump_gate WHERE campaign_id = ?");
        $gStmt->bind_param('i', $campaignId);
        $gStmt->execute();
        $gRes = $gStmt->get_result();
        while ($g = $gRes->fetch_assoc()) {
            $gates[] = [
                'from' => (int)$g['from_system_id'],
                'to' => (int)$g['to_system_id'],
            ];
        }
        $gStmt->close();

        $terrain = [];
        $tStmt = $this->conn->prepare("SELECT id, terrain_type, name, x, y, radius FROM campaign_terrain WHERE campaign_id = ?");
        $tStmt->bind_param('i', $campaignId);
        $tStmt->execute();
        $tRes = $tStmt->get_result();
        while ($tf = $tRes->fetch_assoc()) {
            $terrain[] = [
                'id' => (int)$tf['id'],
                'type' => $tf['terrain_type'],
                'name' => $tf['name'],
                'x' => (float)$tf['x'],
                'y' => (float)$tf['y'],
                'radius' => (float)$tf['radius'],
            ];
        }
        $tStmt->close();

        $acceptedRaces = json_decode($camp['accepted_races'] ?? '[]', true);
        if (!is_array($acceptedRaces)) $acceptedRaces = [];

        $fallbackCfg = json_decode($camp['fallback_config'] ?? '{}', true);
        if (!is_array($fallbackCfg)) $fallbackCfg = [];

        $mySlot = null;
        foreach ($slots as $sl) {
            if ($sl['playerId'] === $userid) {
                $mySlot = $sl;
                break;
            }
        }

        // Load Buildings (Shipyards, Star Bases, Mining Facilities, Mine Fields, etc.)
        $buildings = [];
        $bStmt = $this->conn->prepare(
            "SELECT id, playerid, local_system_id, building_type, fv_phpclass, name, hull_percent, in_supply, status, hex_col, hex_row, state_json
             FROM campaign_building WHERE campaign_id = ? ORDER BY id ASC"
        );
        if ($bStmt) {
            $bStmt->bind_param('i', $campaignId);
            $bStmt->execute();
            $bRes = $bStmt->get_result();
            while ($b = $bRes->fetch_assoc()) {
                $bState = json_decode($b['state_json'] ?? '{}', true);
                if (!is_array($bState)) $bState = [];
                $buildings[] = [
                    'id' => (int)$b['id'],
                    'playerId' => (int)$b['playerid'],
                    'systemId' => (int)$b['local_system_id'],
                    'buildingType' => $b['building_type'],
                    'fvPhpclass' => $b['fv_phpclass'],
                    'name' => $b['name'],
                    'hullPercent' => (int)$b['hull_percent'],
                    'inSupply' => (int)$b['in_supply'] === 1,
                    'status' => $b['status'],
                    'turnsRemaining' => (int)($bState['turnsRemaining'] ?? 0),
                    'hexCol' => $b['hex_col'] !== null ? (int)$b['hex_col'] : null,
                    'hexRow' => $b['hex_row'] !== null ? (int)$b['hex_row'] : null,
                    'state' => $bState,
                ];
            }
            $bStmt->close();
        }

        // Load Fleets & Individual Ships
        $fleets = [];
        $fleetMap = [];
        $fStmt = false;
        try {
            $fStmt = $this->conn->prepare(
                "SELECT id, playerid, name, local_system_id, status, stance, hex_col, hex_row FROM campaign_fleet WHERE campaign_id = ? ORDER BY id ASC"
            );
        } catch (Throwable $e) {
            $fStmt = false;
        }
        if (!$fStmt) {
            // Backward compatibility if DB migration has not been applied yet
            $fStmt = $this->conn->prepare(
                "SELECT id, playerid, name, local_system_id, status, hex_col, hex_row FROM campaign_fleet WHERE campaign_id = ? ORDER BY id ASC"
            );
        }
        if ($fStmt) {
            $fStmt->bind_param('i', $campaignId);
            $fStmt->execute();
            $fRes = $fStmt->get_result();
            while ($f = $fRes->fetch_assoc()) {
                $fid = (int)$f['id'];
                $rawStance = strtoupper(trim((string)($f['stance'] ?? 'COMBAT_READY')));
                if (!in_array($rawStance, self::FLEET_STANCES, true)) {
                    $rawStance = 'COMBAT_READY';
                }
                $fleetObj = [
                    'id' => $fid,
                    'playerId' => (int)$f['playerid'],
                    'name' => $f['name'],
                    'systemId' => (int)$f['local_system_id'],
                    'status' => $f['status'],
                    'stance' => $rawStance,
                    'hexCol' => $f['hex_col'] !== null ? (int)$f['hex_col'] : null,
                    'hexRow' => $f['hex_row'] !== null ? (int)$f['hex_row'] : null,
                    'ships' => [],
                ];
                $fleetMap[$fid] = count($fleets);
                $fleets[] = $fleetObj;
            }
            $fStmt->close();
        }

        $unassignedShips = [];
        $shStmt = $this->conn->prepare(
            "SELECT id, playerid, fleet_id, local_system_id, phpclass, ship_class, name, point_cost,
                    status, hull_percent, turns_remaining, in_supply, state_json
             FROM campaign_ship WHERE campaign_id = ? ORDER BY id ASC"
        );
        if ($shStmt) {
            $shStmt->bind_param('i', $campaignId);
            $shStmt->execute();
            $shRes = $shStmt->get_result();
            while ($sh = $shRes->fetch_assoc()) {
                $shipObj = [
                    'id' => (int)$sh['id'],
                    'playerId' => (int)$sh['playerid'],
                    'fleetId' => $sh['fleet_id'] !== null ? (int)$sh['fleet_id'] : null,
                    'systemId' => $sh['local_system_id'] !== null ? (int)$sh['local_system_id'] : null,
                    'phpclass' => $sh['phpclass'],
                    'shipClass' => $sh['ship_class'],
                    'name' => $sh['name'],
                    'pointCost' => (int)$sh['point_cost'],
                    'status' => $sh['status'],
                    'hullPercent' => (int)$sh['hull_percent'],
                    'turnsRemaining' => (int)$sh['turns_remaining'],
                    'inSupply' => (int)$sh['in_supply'] === 1,
                    'state' => json_decode($sh['state_json'] ?? '{}', true) ?: [],
                ];
                if ($shipObj['fleetId'] !== null && isset($fleetMap[$shipObj['fleetId']])) {
                    $fleets[$fleetMap[$shipObj['fleetId']]]['ships'][] = $shipObj;
                } else {
                    $unassignedShips[] = $shipObj;
                }
            }
            $shStmt->close();
        }

        // Load Intel Levels for viewer (starts at 0)
        $intel = [];
        $iStmt = $this->conn->prepare(
            "SELECT target_playerid, intel_level FROM campaign_intel WHERE campaign_id = ? AND observer_playerid = ?"
        );
        if ($iStmt) {
            $iStmt->bind_param('ii', $campaignId, $userid);
            $iStmt->execute();
            $iRes = $iStmt->get_result();
            while ($ir = $iRes->fetch_assoc()) {
                $intel[(int)$ir['target_playerid']] = (int)$ir['intel_level'];
            }
            $iStmt->close();
        }

        $phase = !empty($camp['phase']) ? $camp['phase'] : ($camp['status'] === 'ACTIVE' ? CampaignPhases::INITIAL : CampaignPhases::SETUP);

        // Load viewer's pending MOVE_FLEET orders
        $pendingMovesByFleet = [];
        $moStmt = $this->conn->prepare(
            "SELECT id, payload_json FROM campaign_order
             WHERE campaign_id = ? AND playerid = ? AND order_type = 'MOVE_FLEET' AND status = 'PENDING'
             ORDER BY id ASC"
        );
        if ($moStmt) {
            $moStmt->bind_param('ii', $campaignId, $userid);
            $moStmt->execute();
            $moRes = $moStmt->get_result();
            while ($mr = $moRes->fetch_assoc()) {
                $pl = json_decode($mr['payload_json'] ?? '{}', true);
                if (is_array($pl) && !empty($pl['fleetId'])) {
                    $waypoints = is_array($pl['waypoints'] ?? null) ? $pl['waypoints'] : [];
                    $etaTurns = isset($pl['etaTurns']) ? (int)$pl['etaTurns'] : max(1, count($waypoints));
                    $detChance = isset($pl['detectionChance']) ? (int)$pl['detectionChance'] : ((string)($pl['routeType'] ?? '') === 'GATE' ? 100 : 0);
                    $overallDet = isset($pl['overallDetectionChance']) ? (int)$pl['overallDetectionChance'] : $detChance;
                    $pendingMovesByFleet[(int)$pl['fleetId']] = [
                        'orderId' => (int)$mr['id'],
                        'fleetId' => (int)$pl['fleetId'],
                        'fromSystemId' => (int)($pl['fromSystemId'] ?? 0),
                        'toSystemId' => (int)($pl['toSystemId'] ?? 0),
                        'nextSystemId' => (int)($pl['nextSystemId'] ?? ($pl['toSystemId'] ?? 0)),
                        'pathMode' => strtoupper((string)($pl['pathMode'] ?? 'FASTEST')),
                        'routeType' => (string)($pl['routeType'] ?? 'GATE'),
                        'distanceUnits' => (float)($pl['distanceUnits'] ?? 0),
                        'totalDistanceUnits' => (float)($pl['totalDistanceUnits'] ?? ($pl['distanceUnits'] ?? 0)),
                        'detectionChance' => $detChance,
                        'overallDetectionChance' => $overallDet,
                        'etaTurns' => $etaTurns,
                        'waypoints' => $waypoints,
                        'locked' => !empty($pl['locked']),
                        'reason' => isset($pl['reason']) ? (string)$pl['reason'] : null,
                    ];
                }
            }
            $moStmt->close();
        }

        // Annotate fleets with ELINT flag, jump drive capability, sensor range, travel speed, and pending move
        foreach ($fleets as &$flRef) {
            $hasElint = false;
            $hasJumpDrive = false;
            foreach ($flRef['ships'] as $shItem) {
                if (strtoupper((string)($shItem['status'] ?? '')) === 'DESTROYED') continue;
                if ($this->isShipElint($shItem)) {
                    $hasElint = true;
                }
                if ($this->isShipJumpCapable($shItem)) {
                    $hasJumpDrive = true;
                }
            }
            $flRef['hasElint'] = $hasElint;
            $flRef['hasJumpDrive'] = $hasJumpDrive;
            $flRef['sensorRange'] = $this->computeFleetSensorRange($flRef);
            $flRef['travelSpeed'] = ($flRef['stance'] === 'FAST_MOVE')
                ? self::SENSOR_RULES['flankSpeed']
                : self::SENSOR_RULES['normalSpeed'];
            $flRef['intelTier'] = 3;
            if ($flRef['playerId'] === $userid && isset($pendingMovesByFleet[$flRef['id']])) {
                $flRef['pendingMove'] = $pendingMovesByFleet[$flRef['id']];
            } else {
                $flRef['pendingMove'] = null;
            }
        }
        unset($flRef);

        // Per-player Map LOS / Sensor Fog-of-War calculation (active campaigns for joined players)
        $mapW = (int)$camp['map_width'];
        $mapH = (int)$camp['map_height'];
        $gridStep = $mapW > 50 ? 10.0 : ($mapW > 25 ? 5.0 : 1.0);
        $sysById = [];
        foreach ($systems as $sRow) {
            $sysById[$sRow['id']] = $sRow;
        }

        $sensorSources = [];
        $systemVisibility = [];
        $losActive = ($camp['status'] === 'ACTIVE' && $mySlot !== null);

        if ($losActive) {
            // Identify viewer's active Long Range Sensor Stations and Outposts
            $sensorStationSysIds = [];
            $outpostSysIds = [];
            foreach ($buildings as $bRow) {
                if ($bRow['playerId'] === $userid && ($bRow['status'] ?? 'ACTIVE') === 'ACTIVE') {
                    if ($bRow['buildingType'] === 'sensor_station') {
                        $sensorStationSysIds[$bRow['systemId']] = true;
                    } elseif ($bRow['buildingType'] === 'outpost') {
                        $outpostSysIds[$bRow['systemId']] = true;
                    }
                }
            }

            // Sensor sources from viewer's owned systems (Sensor Station = 3u, Outpost = 2u, Base System = 1u)
            $coveredSensorSysIds = [];
            foreach ($systems as $sRow) {
                $isViewerSys = ($sRow['ownerPlayerId'] === $userid)
                    || (!empty($mySlot['faction']) && $sRow['ownerRace'] === $mySlot['faction']);
                if ($isViewerSys) {
                    $hasStation = isset($sensorStationSysIds[$sRow['id']]);
                    $hasOutpost = isset($outpostSysIds[$sRow['id']]);
                    $range = $hasStation
                        ? self::SENSOR_RULES['sensorStationRange']
                        : ($hasOutpost ? self::SENSOR_RULES['outpostRange'] : self::SENSOR_RULES['systemBaseRange']);
                    $kind = $hasStation ? 'sensor_station' : ($hasOutpost ? 'outpost' : 'system');
                    $coveredSensorSysIds[$sRow['id']] = true;
                    $sensorSources[] = [
                        'systemId' => $sRow['id'],
                        'x' => (float)$sRow['x'],
                        'y' => (float)$sRow['y'],
                        'range' => $range,
                        'kind' => $kind,
                        'label' => $sRow['name'],
                    ];
                }
            }

            // Sensor sources from any viewer Outposts in systems not already covered above
            foreach ($outpostSysIds as $opSysId => $_) {
                if (isset($coveredSensorSysIds[$opSysId]) || !isset($sysById[$opSysId])) continue;
                $os = $sysById[$opSysId];
                $sensorSources[] = [
                    'systemId' => $opSysId,
                    'x' => (float)$os['x'],
                    'y' => (float)$os['y'],
                    'range' => self::SENSOR_RULES['outpostRange'],
                    'kind' => 'outpost',
                    'label' => $os['name'] . ' Outpost',
                ];
            }

            // Sensor sources from viewer's active fleets
            $viewerFleetSysIds = [];
            foreach ($fleets as $fRow) {
                if ($fRow['playerId'] === $userid && !empty($fRow['ships']) && isset($sysById[$fRow['systemId']])) {
                    $viewerFleetSysIds[$fRow['systemId']] = true;
                    $fRange = (float)$fRow['sensorRange'];
                    if ($fRange > 0) {
                        $fs = $sysById[$fRow['systemId']];
                        $sensorSources[] = [
                            'systemId' => $fRow['systemId'],
                            'fleetId' => $fRow['id'],
                            'x' => (float)$fs['x'],
                            'y' => (float)$fs['y'],
                            'range' => $fRange,
                            'kind' => !empty($fRow['hasElint']) ? 'elint_fleet' : 'fleet',
                            'label' => $fRow['name'],
                        ];
                    }
                }
            }

            // Evaluate graduated visibility tier (0=Fog, 1=Long Range, 2=Close Scan, 3=Full Tactical) per system
            foreach ($systems as &$sRef) {
                $sid = $sRef['id'];
                $isViewerSys = ($sRef['ownerPlayerId'] === $userid)
                    || (!empty($mySlot['faction']) && $sRef['ownerRace'] === $mySlot['faction']);
                if ($isViewerSys || isset($viewerFleetSysIds[$sid])) {
                    $tier = 3;
                    $minDist = 0.0;
                } else {
                    $tier = 0;
                    $minDist = null;
                    foreach ($sensorSources as $src) {
                        $dist = hypot((float)$sRef['x'] - $src['x'], (float)$sRef['y'] - $src['y']) / $gridStep;
                        if ($minDist === null || $dist < $minDist) {
                            $minDist = $dist;
                        }
                        if ($dist <= $src['range']) {
                            if ($dist <= 0.5) {
                                $t = 3;
                            } elseif ($dist <= $src['range'] * 0.55) {
                                $t = 2;
                            } else {
                                $t = 1;
                            }
                            if ($t > $tier) {
                                $tier = $t;
                            }
                        }
                    }
                }
                $sRef['visibilityTier'] = $tier;
                $sRef['sensorDist'] = $minDist !== null ? round($minDist, 2) : null;
                $systemVisibility[$sid] = [
                    'tier' => $tier,
                    'minDist' => $sRef['sensorDist'],
                ];
            }
            unset($sRef);

            // Filter/redact buildings outside close-scan range (own buildings always visible)
            $filteredBuildings = [];
            foreach ($buildings as $bRow) {
                if ($bRow['playerId'] === $userid) {
                    $filteredBuildings[] = $bRow;
                    continue;
                }
                $bTier = $systemVisibility[$bRow['systemId']]['tier'] ?? 0;
                if ($bTier >= 2) {
                    $filteredBuildings[] = $bRow;
                }
            }
            $buildings = $filteredBuildings;

            // Filter/redact enemy fleets by visibility tier
            $filteredFleets = [];
            foreach ($fleets as $fRow) {
                if ($fRow['playerId'] === $userid) {
                    $filteredFleets[] = $fRow;
                    continue;
                }
                $fTier = $systemVisibility[$fRow['systemId']]['tier'] ?? 0;
                if ($fTier <= 0) {
                    continue;
                }
                $fRow['intelTier'] = $fTier;
                if ($fTier === 1) {
                    // Long-range sensor contact: unidentified blip, no fleet name or ship details
                    $fRow['name'] = 'Sensor Contact';
                    $fRow['stance'] = null;
                    $fRow['isContact'] = true;
                    $fRow['contactCount'] = count($fRow['ships']);
                    $fRow['ships'] = array_map(function ($sh) {
                        return [
                            'id' => $sh['id'],
                            'playerId' => $sh['playerId'],
                            'fleetId' => $sh['fleetId'],
                            'systemId' => $sh['systemId'],
                            'phpclass' => '',
                            'shipClass' => 'Unknown Contact',
                            'name' => 'Unknown Contact',
                            'pointCost' => 0,
                            'status' => 'UNKNOWN',
                            'hullPercent' => 100,
                            'turnsRemaining' => 0,
                            'inSupply' => true,
                            'state' => [],
                        ];
                    }, $fRow['ships']);
                } elseif ($fTier === 2) {
                    // Close scan: fleet name, owner, ship count & approx points visible; hull/stance redacted
                    $fRow['stance'] = null;
                    $fRow['ships'] = array_map(function ($sh) {
                        return [
                            'id' => $sh['id'],
                            'playerId' => $sh['playerId'],
                            'fleetId' => $sh['fleetId'],
                            'systemId' => $sh['systemId'],
                            'phpclass' => $sh['phpclass'],
                            'shipClass' => $sh['shipClass'],
                            'name' => $sh['shipClass'],
                            'pointCost' => $sh['pointCost'],
                            'status' => 'DEPLOYED',
                            'hullPercent' => 100,
                            'turnsRemaining' => 0,
                            'inSupply' => true,
                            'state' => [],
                        ];
                    }, $fRow['ships']);
                }
                $filteredFleets[] = $fRow;
            }
            $fleets = $filteredFleets;

            // Only expose viewer's own unassigned/in-build ships
            $unassignedShips = array_values(array_filter($unassignedShips, fn($sh) => $sh['playerId'] === $userid));
        } else {
            foreach ($systems as &$sRef) {
                $sRef['visibilityTier'] = 3;
                $sRef['sensorDist'] = 0.0;
                $systemVisibility[$sRef['id']] = ['tier' => 3, 'minDist' => 0.0];
            }
            unset($sRef);
        }

        $gatedSysIds = [];
        foreach ($gates as $jg) {
            $gatedSysIds[(int)$jg['from']] = true;
            $gatedSysIds[(int)$jg['to']] = true;
        }
        foreach ($systems as &$sGateRef) {
            $sGateRef['hasJumpGate'] = isset($gatedSysIds[$sGateRef['id']]) || !empty($sGateRef['isHomeworld']);
            $sGateRef['hasHyperspaceBeacon'] = true;
        }
        unset($sGateRef);

        // Compute viewer's economy summary (gross colony income, outpost upkeep, 10% ship upkeep, net income)
        $myEconomy = null;
        if ($mySlot !== null) {
            $hwCount = 0;
            $colCount = 0;
            $outCount = 0;
            $grossColonyIncome = 0;
            $outpostUpkeep = 0;
            foreach ($systems as $sEcon) {
                if ($sEcon['ownerPlayerId'] !== $userid) {
                    continue;
                }
                $lvl = $sEcon['colonyLevel'];
                $inc = (int)$sEcon['netIncome'];
                if ($lvl === 'HOMEWORLD') {
                    $hwCount++;
                    $grossColonyIncome += $inc;
                } elseif ($lvl === 'COLONY') {
                    $colCount++;
                    $grossColonyIncome += $inc;
                } elseif ($lvl === 'OUTPOST') {
                    $outCount++;
                    $outpostUpkeep += abs($inc);
                }
            }
            $fleetPts = 0;
            foreach ($fleets as $flEcon) {
                if ($flEcon['playerId'] !== $userid) {
                    continue;
                }
                foreach ($flEcon['ships'] as $shEcon) {
                    $st = strtoupper((string)($shEcon['status'] ?? ''));
                    if ($st !== 'DESTROYED' && $st !== 'IN_BUILD') {
                        $fleetPts += (int)$shEcon['pointCost'];
                    }
                }
            }
            foreach ($unassignedShips as $shEcon) {
                if ($shEcon['playerId'] !== $userid) {
                    continue;
                }
                $st = strtoupper((string)($shEcon['status'] ?? ''));
                if ($st !== 'DESTROYED' && $st !== 'IN_BUILD') {
                    $fleetPts += (int)$shEcon['pointCost'];
                }
            }
            $hqStats = $this->getPlayerFleetHqStats($campaignId, $userid, $econRules);
            $shipUpkeep = self::computeShipUpkeep($fleetPts, $econRules);
            $hqUpkeep = (int)$hqStats['fleetHqUpkeep'];
            $myEconomy = [
                'homeworldCount'    => $hwCount,
                'colonyCount'       => $colCount,
                'outpostCount'      => $outCount,
                'grossColonyIncome' => $grossColonyIncome,
                'outpostUpkeep'     => $outpostUpkeep,
                'fleetPoints'       => $fleetPts,
                'fleetHqLevel'      => $hqStats['fleetHqLevel'],
                'maxFleets'         => $hqStats['maxFleets'],
                'maxFleetPoints'    => $hqStats['maxFleetPoints'],
                'fleetHqUpkeepPct'  => $hqStats['fleetHqUpkeepPct'],
                'fleetHqUpkeep'     => $hqUpkeep,
                'shipUpkeep'        => $shipUpkeep,
                'netIncome'         => $grossColonyIncome - $outpostUpkeep - $hqUpkeep - $shipUpkeep,
            ];
        }

        return [
            'id' => (int)$camp['id'],
            'name' => $camp['name'],
            'ruleSet' => $camp['rule_set'],
            'dmPlayerId' => (int)$camp['dm_playerid'],
            'dmName' => ucfirst(Manager::getPlayerName((int)$camp['dm_playerid'])),
            'status' => $camp['status'],
            'phase' => $phase,
            'phases' => CampaignPhases::definitions(),
            'currentTurn' => (int)$camp['current_turn'],
            'maxPlayers' => (int)$camp['max_players'],
            'acceptedRaces' => $acceptedRaces,
            'slots' => $slots,
            'mySlot' => $mySlot,
            'myEconomy' => $myEconomy,
            'economyRules' => $econRules,
            'planetQualities' => $econQualities,
            'supplyRepairRules' => self::SUPPLY_REPAIR_RULES,
            'diplomacyStandings' => self::DIPLOMACY_STANDINGS,
            'diplomacy' => is_array($fallbackCfg['diplomacyStandings'] ?? null) ? $fallbackCfg['diplomacyStandings'] : [],
            'contestedSystems' => ($camp['status'] === 'ACTIVE')
                ? $this->getContestedSystems($campaignId, $userid, (int)$camp['current_turn'], $phase)
                : [],
            'battleHistory' => ($camp['status'] === 'ACTIVE')
                ? $this->getBattleHistory($campaignId)
                : [],
            'buildings' => $buildings,
            'facilityCatalog' => array_values(self::FACILITY_CATALOG),
            'sensorRules' => self::SENSOR_RULES,
            'distanceUnitStep' => $gridStep,
            'sensorSources' => $sensorSources,
            'systemVisibility' => $systemVisibility,
            'fleets' => $fleets,
            'unassignedShips' => $unassignedShips,
            'intel' => $intel,
            'mapConfig' => [
                'width' => (int)$camp['map_width'],
                'height' => (int)$camp['map_height'],
                'seed' => (int)$camp['map_seed'],
                'resourceAbundance' => $camp['resource_abundance'],
                'habitableRate' => (int)$camp['habitable_rate'],
                'jumpGateCorridors' => (int)($fallbackCfg['jumpGateCorridors'] ?? 1),
                'systems' => $systems,
                'jumpGates' => $gates,
                'terrainFeatures' => $terrain,
                'fallbackTemplate' => $fallbackCfg['fallbackTemplate'] ?? null,
                'customFallbacks' => $fallbackCfg['customFallbacks'] ?? [],
                'startZones' => $fallbackCfg['startZones'] ?? [],
                'raceTemplates' => $fallbackCfg['raceTemplates'] ?? [],
            ],
        ];
    }

    public function joinCampaign(int $campaignId, int $userid, string $faction, string $color = ''): void
    {
        $faction = trim($faction);
        if ($faction === '') {
            throw new Exception('Please choose a race before joining.');
        }

        $normColor = $this->normalizeHexColor($color);
        if ($normColor === '') {
            $normColor = $this->pickAvailableColor($campaignId, $userid);
        }

        $this->conn->begin_transaction();
        try {
            // Check if already joined
            $chk = $this->conn->prepare("SELECT id, invite_status FROM campaign_player WHERE campaign_id = ? AND playerid = ?");
            $chk->bind_param('ii', $campaignId, $userid);
            $chk->execute();
            $existing = $chk->get_result()->fetch_assoc();
            $chk->close();

            if ($existing) {
                if ($existing['invite_status'] === 'JOINED') {
                    $upd = $this->conn->prepare("UPDATE campaign_player SET faction = ?, color = ? WHERE id = ?");
                    $upd->bind_param('ssi', $faction, $normColor, $existing['id']);
                    $upd->execute();
                    $upd->close();
                } else {
                    $upd = $this->conn->prepare("UPDATE campaign_player SET invite_status = 'JOINED', faction = ?, color = ?, is_ready = 0 WHERE id = ?");
                    $upd->bind_param('ssi', $faction, $normColor, $existing['id']);
                    $upd->execute();
                    $upd->close();
                }
            } else {
                // Take first OPEN slot
                $openStmt = $this->conn->prepare(
                    "SELECT id FROM campaign_player WHERE campaign_id = ? AND invite_status = 'OPEN' ORDER BY slot_number ASC LIMIT 1 FOR UPDATE"
                );
                $openStmt->bind_param('i', $campaignId);
                $openStmt->execute();
                $openRow = $openStmt->get_result()->fetch_assoc();
                $openStmt->close();

                if (!$openRow) {
                    throw new Exception('No open player slots remaining in this campaign.');
                }

                $upd = $this->conn->prepare("UPDATE campaign_player SET playerid = ?, invite_status = 'JOINED', faction = ?, color = ?, is_ready = 0 WHERE id = ?");
                $upd->bind_param('issi', $userid, $faction, $normColor, $openRow['id']);
                $upd->execute();
                $upd->close();
            }

            $this->populatePlayerHomeCluster($campaignId, $userid, $faction);

            $playerName = ucfirst(Manager::getPlayerName($userid));
            $this->logActivity($campaignId, $userid, 'JOINED', $playerName . ' joined as ' . $faction . '.');
            $this->touchCampaign($campaignId);

            $this->conn->commit();
        } catch (Throwable $e) {
            $this->conn->rollback();
            throw $e;
        }
    }

    public function setPlayerColor(int $campaignId, int $userid, string $color): string
    {
        $normColor = $this->normalizeHexColor($color);
        if ($normColor === '') {
            throw new Exception('Please choose a valid hex color.');
        }

        $stmt = $this->conn->prepare(
            "UPDATE campaign_player SET color = ? WHERE campaign_id = ? AND playerid = ? AND invite_status = 'JOINED'"
        );
        $stmt->bind_param('sii', $normColor, $campaignId, $userid);
        $stmt->execute();
        $stmt->close();

        $this->touchCampaign($campaignId);
        return $normColor;
    }

    public function setPlayerFaction(int $campaignId, int $userid, string $faction): void
    {
        $faction = trim($faction);
        $stmt = $this->conn->prepare(
            "UPDATE campaign_player SET faction = ? WHERE campaign_id = ? AND playerid = ? AND invite_status = 'JOINED'"
        );
        $stmt->bind_param('sii', $faction, $campaignId, $userid);
        $stmt->execute();
        $stmt->close();

        $this->populatePlayerHomeCluster($campaignId, $userid, $faction);
        $this->touchCampaign($campaignId);
    }

    /**
     * Auto-populates the player's allocated Start Zone with their chosen race's 3-star home system cluster.
     */
    private function populatePlayerHomeCluster(int $campaignId, int $userid, string $faction): void
    {
        if ($faction === '') return;

        $slotStmt = $this->conn->prepare(
            "SELECT slot_number FROM campaign_player WHERE campaign_id = ? AND playerid = ? AND invite_status = 'JOINED'"
        );
        $slotStmt->bind_param('ii', $campaignId, $userid);
        $slotStmt->execute();
        $slotRow = $slotStmt->get_result()->fetch_assoc();
        $slotStmt->close();
        if (!$slotRow) return;

        $slotNum = (int)$slotRow['slot_number'];

        $campStmt = $this->conn->prepare("SELECT map_width, map_height, fallback_config FROM campaign WHERE id = ?");
        $campStmt->bind_param('i', $campaignId);
        $campStmt->execute();
        $camp = $campStmt->get_result()->fetch_assoc();
        $campStmt->close();
        if (!$camp) return;

        $fb = json_decode($camp['fallback_config'] ?? '{}', true);
        if (!is_array($fb)) $fb = [];

        $startZones = is_array($fb['startZones'] ?? null) ? $fb['startZones'] : [];
        $zone = null;
        foreach ($startZones as $z) {
            if ((int)($z['slotNumber'] ?? 0) === $slotNum) {
                $zone = $z;
                break;
            }
        }
        if (!$zone) return;

        $anchorX = (float)($zone['x'] ?? ((float)$camp['map_width'] / 2));
        $anchorY = (float)($zone['y'] ?? ((float)$camp['map_height'] / 2));
        $mapW = (float)$camp['map_width'];
        $mapH = (float)$camp['map_height'];

        $raceTemplates = is_array($fb['raceTemplates'] ?? null) ? $fb['raceTemplates'] : [];
        $tpl = $raceTemplates[$faction] ?? null;

        if (!is_array($tpl) || empty($tpl['systems'])) {
            $tpl = [
                'systems' => [
                    ['name' => $faction . ' Prime', 'dx' => 0, 'dy' => 0, 'isHomeworld' => true, 'planets' => 5, 'habitablePlanets' => 1, 'resources' => 9, 'asteroidBelts' => 1, 'nebulae' => 0, 'moons' => 4],
                    ['name' => $faction . ' Colony I', 'dx' => -1.3, 'dy' => 0.9, 'isHomeworld' => false, 'planets' => 4, 'habitablePlanets' => 1, 'resources' => 6, 'asteroidBelts' => 1, 'nebulae' => 0, 'moons' => 3],
                    ['name' => $faction . ' Colony II', 'dx' => 1.3, 'dy' => -0.8, 'isHomeworld' => false, 'planets' => 3, 'habitablePlanets' => 1, 'resources' => 5, 'asteroidBelts' => 1, 'nebulae' => 0, 'moons' => 3],
                ],
                'gates' => [[0, 1], [0, 2]]
            ];
        }

        // Remove any previously populated systems for this player slot
        $oldIds = [];
        $oldStmt = $this->conn->prepare("SELECT local_system_id FROM campaign_system WHERE campaign_id = ? AND owner_playerid = ?");
        $oldStmt->bind_param('ii', $campaignId, $userid);
        $oldStmt->execute();
        $oldRes = $oldStmt->get_result();
        while ($r = $oldRes->fetch_assoc()) {
            $oldIds[] = (int)$r['local_system_id'];
        }
        $oldStmt->close();

        if (count($oldIds) > 0) {
            $delSys = $this->conn->prepare("DELETE FROM campaign_system WHERE campaign_id = ? AND owner_playerid = ?");
            $delSys->bind_param('ii', $campaignId, $userid);
            $delSys->execute();
            $delSys->close();

            $idList = implode(',', array_map('intval', $oldIds));
            $this->conn->query("DELETE FROM campaign_jump_gate WHERE campaign_id = " . (int)$campaignId . " AND (from_system_id IN ($idList) OR to_system_id IN ($idList))");
        }

        $maxStmt = $this->conn->prepare("SELECT COALESCE(MAX(local_system_id), 0) AS max_id FROM campaign_system WHERE campaign_id = ?");
        $maxStmt->bind_param('i', $campaignId);
        $maxStmt->execute();
        $maxRow = $maxStmt->get_result()->fetch_assoc();
        $maxStmt->close();
        $nextId = (int)($maxRow['max_id'] ?? 0) + 1;

        // Load all existing system coordinates so no home cluster star lands within 0.5u of another star
        $occupiedCoords = [];
        $occStmt = $this->conn->prepare("SELECT x, y FROM campaign_system WHERE campaign_id = ?");
        $occStmt->bind_param('i', $campaignId);
        $occStmt->execute();
        $occRes = $occStmt->get_result();
        while ($or = $occRes->fetch_assoc()) {
            $occupiedCoords[] = ['x' => (float)$or['x'], 'y' => (float)$or['y']];
        }
        $occStmt->close();

        $gridStep = $mapW > 50 ? 10.0 : ($mapW > 25 ? 5.0 : 1.0);
        $minDist = 0.5 * $gridStep;

        $insertedStars = [];
        $sysStmt = $this->conn->prepare(
            "INSERT INTO campaign_system
             (campaign_id, local_system_id, name, x, y, owner_race, owner_playerid, is_homeworld,
              colony_level, planet_quality,
              planets, habitable_planets, resources, asteroid_belts, nebulae, moons, bodies_json)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)"
        );

        foreach ($tpl['systems'] as $s) {
            $localId = $nextId++;
            $sName = (string)($s['name'] ?? ($faction . ' Star'));
            $rawX = max(0.3, min($mapW - 0.3, round($anchorX + (float)($s['dx'] ?? 0), 1)));
            $rawY = max(0.3, min($mapH - 0.3, round($anchorY + (float)($s['dy'] ?? 0), 1)));
            [$sx, $sy] = $this->findClearStarPosition($rawX, $rawY, $occupiedCoords, $minDist, $mapW, $mapH);
            $occupiedCoords[] = ['x' => $sx, 'y' => $sy];
            $insertedStars[] = ['id' => $localId, 'x' => $sx, 'y' => $sy];
            $isHw = !empty($s['isHomeworld']) ? 1 : 0;
            $colLevel = $isHw === 1 ? 'HOMEWORLD' : 'COLONY';
            $pQuality = 'standard';
            $planets = (int)($s['planets'] ?? 3);
            $hab = (int)($s['habitablePlanets'] ?? 1);
            $res = (int)($s['resources'] ?? 5);
            $belts = (int)($s['asteroidBelts'] ?? 1);
            $neb = (int)($s['nebulae'] ?? 0);
            $moons = (int)($s['moons'] ?? 3);

            $sysStmt->bind_param(
                'iisddsiissiiiiii',
                $campaignId,
                $localId,
                $sName,
                $sx,
                $sy,
                $faction,
                $userid,
                $isHw,
                $colLevel,
                $pQuality,
                $planets,
                $hab,
                $res,
                $belts,
                $neb,
                $moons
            );
            $sysStmt->execute();
        }
        $sysStmt->close();

        // Only the homeworld gets a Jump Gate (colonies use Hyperspace Beacons); connect homeworld to the corridor gateway star
        $gateStmt = $this->conn->prepare(
            "INSERT INTO campaign_jump_gate (campaign_id, from_system_id, to_system_id) VALUES (?, ?, ?)"
        );

        // Auto-connect the CM-configured gateway star (or closest neutral galaxy star) to the homeworld Jump Gate
        $gatewayId = isset($zone['gatewaySystemId']) ? (int)$zone['gatewaySystemId'] : 0;
        $gwStar = null;

        if ($gatewayId > 0) {
            $gwStmt = $this->conn->prepare(
                "SELECT local_system_id, x, y FROM campaign_system WHERE campaign_id = ? AND local_system_id = ? LIMIT 1"
            );
            $gwStmt->bind_param('ii', $campaignId, $gatewayId);
            $gwStmt->execute();
            $gwStar = $gwStmt->get_result()->fetch_assoc();
            $gwStmt->close();
        }

        if (!$gwStar) {
            // Fallback: find closest neutral/other galaxy star to the start zone anchor
            $allStmt = $this->conn->prepare(
                "SELECT local_system_id, x, y FROM campaign_system WHERE campaign_id = ? AND (owner_playerid IS NULL OR owner_playerid != ?)"
            );
            $allStmt->bind_param('ii', $campaignId, $userid);
            $allStmt->execute();
            $allRes = $allStmt->get_result();
            $bestD = INF;
            while ($row = $allRes->fetch_assoc()) {
                $d = hypot((float)$row['x'] - $anchorX, (float)$row['y'] - $anchorY);
                if ($d < $bestD) {
                    $bestD = $d;
                    $gwStar = $row;
                }
            }
            $allStmt->close();
        }

        if ($gwStar && count($insertedStars) > 0) {
            $gwLocalId = (int)$gwStar['local_system_id'];
            // Homeworld is always index 0 in the cluster template
            $homeClusterStar = $insertedStars[0];
            $fromId = $homeClusterStar['id'];
            $gateStmt->bind_param('iii', $campaignId, $fromId, $gwLocalId);
            $gateStmt->execute();
        }
        $gateStmt->close();
    }

    /**
     * Adjusts a candidate star position so it is at least $minDist away from every coordinate
     * in $occupiedCoords (0.5u minimum spacing for auto-placed home cluster systems).
     *
     * @param array<int, array{x:float, y:float}> $occupiedCoords
     * @return array{0:float, 1:float}
     */
    private function findClearStarPosition(
        float $targetX,
        float $targetY,
        array $occupiedCoords,
        float $minDist,
        float $mapW,
        float $mapH
    ): array {
        $minDistCheck = function (float $cx, float $cy) use ($occupiedCoords): float {
            $nearest = INF;
            foreach ($occupiedCoords as $pt) {
                $d = hypot($cx - $pt['x'], $cy - $pt['y']);
                if ($d < $nearest) $nearest = $d;
            }
            return $nearest;
        };

        $eps = 1e-6;
        if ($minDistCheck($targetX, $targetY) >= $minDist - $eps) {
            return [$targetX, $targetY];
        }

        $bestX = $targetX;
        $bestY = $targetY;
        $bestNearest = $minDistCheck($targetX, $targetY);

        $step = max(0.1, round($minDist * 0.25, 2));
        $maxRadius = max($minDist * 6.0, 3.0);
        for ($r = $step; $r <= $maxRadius + $eps; $r += $step) {
            $angles = 24;
            for ($a = 0; $a < $angles; $a++) {
                $theta = (2.0 * M_PI * $a) / $angles;
                $cx = max(0.3, min($mapW - 0.3, round($targetX + cos($theta) * $r, 1)));
                $cy = max(0.3, min($mapH - 0.3, round($targetY + sin($theta) * $r, 1)));
                $nearest = $minDistCheck($cx, $cy);
                if ($nearest >= $minDist - $eps) {
                    return [$cx, $cy];
                }
                if ($nearest > $bestNearest) {
                    $bestNearest = $nearest;
                    $bestX = $cx;
                    $bestY = $cy;
                }
            }
        }

        return [$bestX, $bestY];
    }

    public function setPlayerReady(int $campaignId, int $userid, bool $ready, string $faction = ''): bool
    {
        $faction = trim($faction);
        if ($ready && $faction !== '') {
            $chkF = $this->conn->prepare(
                "SELECT faction FROM campaign_player WHERE campaign_id = ? AND playerid = ? AND invite_status = 'JOINED'"
            );
            $chkF->bind_param('ii', $campaignId, $userid);
            $chkF->execute();
            $fRow = $chkF->get_result()->fetch_assoc();
            $chkF->close();
            if ($fRow && empty($fRow['faction'])) {
                $this->setPlayerFaction($campaignId, $userid, $faction);
            }
        }

        $r = $ready ? 1 : 0;
        $stmt = $this->conn->prepare(
            "UPDATE campaign_player SET is_ready = ? WHERE campaign_id = ? AND playerid = ? AND invite_status = 'JOINED'"
        );
        $stmt->bind_param('iii', $r, $campaignId, $userid);
        $stmt->execute();
        $stmt->close();

        $playerName = ucfirst(Manager::getPlayerName($userid));
        $this->logActivity($campaignId, $userid, 'READY', $playerName . ($ready ? ' is ready to start.' : ' is no longer ready.'));

        $started = $ready ? $this->tryStartCampaignIfAllReady($campaignId) : false;

        $this->touchCampaign($campaignId);
        return $started;
    }

    public function tryStartCampaignIfAllReady(int $campaignId): bool
    {
        $campStmt = $this->conn->prepare("SELECT status, max_players, accepted_races FROM campaign WHERE id = ?");
        $campStmt->bind_param('i', $campaignId);
        $campStmt->execute();
        $camp = $campStmt->get_result()->fetch_assoc();
        $campStmt->close();

        if (!$camp || $camp['status'] !== 'SETUP') {
            return false;
        }

        $cntStmt = $this->conn->prepare(
            "SELECT COUNT(*) AS ready_count FROM campaign_player WHERE campaign_id = ? AND invite_status = 'JOINED' AND is_ready = 1"
        );
        $cntStmt->bind_param('i', $campaignId);
        $cntStmt->execute();
        $cntRow = $cntStmt->get_result()->fetch_assoc();
        $cntStmt->close();

        if (!$cntRow || (int)$cntRow['ready_count'] < (int)$camp['max_players']) {
            return false;
        }

        // Ensure every joined player has a faction and populated homeworld before spawning Shipyards
        $accepted = json_decode($camp['accepted_races'] ?? '[]', true);
        $fallbackRace = (is_array($accepted) && count($accepted) > 0) ? (string)$accepted[0] : 'Earth Alliance';
        $pStmt = $this->conn->prepare(
            "SELECT playerid, faction FROM campaign_player WHERE campaign_id = ? AND invite_status = 'JOINED' AND playerid IS NOT NULL"
        );
        $pStmt->bind_param('i', $campaignId);
        $pStmt->execute();
        $pRes = $pStmt->get_result();
        $missing = [];
        while ($pr = $pRes->fetch_assoc()) {
            if (empty($pr['faction'])) {
                $missing[] = (int)$pr['playerid'];
            }
        }
        $pStmt->close();
        foreach ($missing as $pid) {
            $this->setPlayerFaction($campaignId, $pid, $fallbackRace);
        }

        $now = time();
        $initPhase = CampaignPhases::INITIAL;
        $startStmt = $this->conn->prepare(
            "UPDATE campaign SET status = 'ACTIVE', phase = ?, current_turn = 1, turn_ready = 1, updated_at = ? WHERE id = ?"
        );
        $startStmt->bind_param('sii', $initPhase, $now, $campaignId);
        $startStmt->execute();
        $startStmt->close();

        CampaignPhases::getHandler(CampaignPhases::INITIAL)->onEnter($this, $campaignId);
        $this->logActivity($campaignId, null, 'STARTED', 'All players ready â€” entering Initial Fleet Build (3000 pts).');
        return true;
    }

    public function cancelCampaign(int $campaignId, int $userid): void
    {
        $stmt = $this->conn->prepare("SELECT dm_playerid FROM campaign WHERE id = ?");
        $stmt->bind_param('i', $campaignId);
        $stmt->execute();
        $row = $stmt->get_result()->fetch_assoc();
        $stmt->close();

        if (!$row) {
            throw new Exception('Campaign not found.');
        }
        if ((int)$row['dm_playerid'] !== $userid) {
            throw new Exception('Only the Campaign Master (CM) can close or cancel this campaign.');
        }

        $this->conn->begin_transaction();
        try {
            $tables = [
                'campaign_activity',
                'campaign_intel',
                'campaign_order',
                'campaign_ship',
                'campaign_fleet',
                'campaign_building',
                'campaign_terrain',
                'campaign_jump_gate',
                'campaign_system',
                'campaign_player',
            ];
            foreach ($tables as $tbl) {
                $del = $this->conn->prepare("DELETE FROM `$tbl` WHERE campaign_id = ?");
                $del->bind_param('i', $campaignId);
                $del->execute();
                $del->close();
            }

            $delCamp = $this->conn->prepare("DELETE FROM campaign WHERE id = ?");
            $delCamp->bind_param('i', $campaignId);
            $delCamp->execute();
            $delCamp->close();

            $this->conn->commit();
        } catch (Throwable $e) {
            $this->conn->rollback();
            throw $e;
        }
    }

    /**
     * Called when transitioning from campaign_setup -> campaign_initial.
     * - Sets every player's treasury to 3000 pts and resets is_ready for initial fleet building.
     * - Spawns a Homeworld Starship Yard (FV Civilians `smallBase`) at each player's homeworld.
     * - Creates each player's starting Home Fleet at their homeworld.
     * - Initializes pairwise intel levels at 0.
     */
    public function initializeCampaignInitialPhase(int $campaignId): void
    {
        $econCfg = $this->getCampaignEconomyConfig($campaignId);
        $pts = (int)$econCfg['rules']['initialFleetPoints'];
        $upd = $this->conn->prepare(
            "UPDATE campaign_player SET treasury = ?, is_ready = 0, turn_submitted = 0 WHERE campaign_id = ? AND invite_status = 'JOINED'"
        );
        $upd->bind_param('ii', $pts, $campaignId);
        $upd->execute();
        $upd->close();

        $pStmt = $this->conn->prepare(
            "SELECT playerid, faction FROM campaign_player WHERE campaign_id = ? AND invite_status = 'JOINED' AND playerid IS NOT NULL"
        );
        $pStmt->bind_param('i', $campaignId);
        $pStmt->execute();
        $pRes = $pStmt->get_result();
        $players = [];
        while ($row = $pRes->fetch_assoc()) {
            $players[] = [
                'playerid' => (int)$row['playerid'],
                'faction' => (string)($row['faction'] ?? ''),
            ];
        }
        $pStmt->close();

        $now = time();
        $yardClass = CampaignPhases::HOMEWORLD_SHIPYARD_CLASS;

        foreach ($players as $pl) {
            $pid = $pl['playerid'];
            $faction = $pl['faction'];

            // Spawn explicit Colony building on the first habitable planet of every owned starting system
            $ownedSysStmt = $this->conn->prepare(
                "SELECT local_system_id, name, is_homeworld, planets, habitable_planets, asteroid_belts, bodies_json
                 FROM campaign_system
                 WHERE campaign_id = ? AND (owner_playerid = ? OR owner_race = ?)
                 ORDER BY is_homeworld DESC, local_system_id ASC"
            );
            $ownedSysStmt->bind_param('iis', $campaignId, $pid, $faction);
            $ownedSysStmt->execute();
            $ownedSysRes = $ownedSysStmt->get_result();
            $ownedSysRows = [];
            while ($osr = $ownedSysRes->fetch_assoc()) {
                $ownedSysRows[] = $osr;
            }
            $ownedSysStmt->close();

            $hw = $ownedSysRows[0] ?? null;
            $hwPlanetName = null;

            foreach ($ownedSysRows as $osRow) {
                $oSysId = (int)$osRow['local_system_id'];
                $oSysName = (string)$osRow['name'];
                $locs = $this->getSystemLocations($osRow);
                $habLoc = null;
                foreach ($locs as $loc) {
                    if ($loc['kind'] === 'planet' && !empty($loc['habitable'])) {
                        $habLoc = $loc;
                        break;
                    }
                }
                if ($habLoc === null) {
                    foreach ($locs as $loc) {
                        if ($loc['kind'] === 'planet') {
                            $habLoc = $loc;
                            break;
                        }
                    }
                }
                $colPlanetName = $habLoc ? $habLoc['name'] : ($oSysName . ' I');
                if ($hw && $oSysId === (int)$hw['local_system_id']) {
                    $hwPlanetName = $colPlanetName;
                }

                $chkCol = $this->conn->prepare(
                    "SELECT id FROM campaign_building WHERE campaign_id = ? AND playerid = ? AND local_system_id = ? AND building_type = 'colony' LIMIT 1"
                );
                $chkCol->bind_param('iii', $campaignId, $pid, $oSysId);
                $chkCol->execute();
                $hasCol = $chkCol->get_result()->fetch_assoc();
                $chkCol->close();

                if (!$hasCol) {
                    $colName = $colPlanetName . ' Colony';
                    $colJson = json_encode(['role' => 'Colony', 'planet' => $colPlanetName], JSON_UNESCAPED_UNICODE);
                    $insCol = $this->conn->prepare(
                        "INSERT INTO campaign_building
                         (campaign_id, playerid, local_system_id, building_type, fv_phpclass, name, hull_percent, in_supply, status, state_json, created_at)
                         VALUES (?, ?, ?, 'colony', ?, ?, 100, 1, 'ACTIVE', ?, ?)"
                    );
                    $insCol->bind_param('iiisssi', $campaignId, $pid, $oSysId, $yardClass, $colName, $colJson, $now);
                    $insCol->execute();
                    $insCol->close();
                }
            }

            if ($hw) {
                $sysId = (int)$hw['local_system_id'];
                $hwName = $hw['name'];

                // Spawn Starship Yard (FV Civilian smallBase) if not already present
                $chkB = $this->conn->prepare(
                    "SELECT id FROM campaign_building WHERE campaign_id = ? AND playerid = ? AND local_system_id = ? AND building_type = 'shipyard' LIMIT 1"
                );
                $chkB->bind_param('iii', $campaignId, $pid, $sysId);
                $chkB->execute();
                $hasYard = $chkB->get_result()->fetch_assoc();
                $chkB->close();

                if (!$hasYard) {
                    $yardName = $hwName . ' Starship Yard';
                    $stateJson = json_encode(['role' => 'Starship Yard', 'fvClass' => $yardClass, 'baseType' => 'Civilian Small Base', 'planet' => $hwPlanetName ?: ($hwName . ' I')], JSON_UNESCAPED_UNICODE);
                    $insB = $this->conn->prepare(
                        "INSERT INTO campaign_building
                         (campaign_id, playerid, local_system_id, building_type, fv_phpclass, name, hull_percent, in_supply, status, state_json, created_at)
                         VALUES (?, ?, ?, 'shipyard', ?, ?, 100, 1, 'ACTIVE', ?, ?)"
                    );
                    $insB->bind_param('iiisssi', $campaignId, $pid, $sysId, $yardClass, $yardName, $stateJson, $now);
                    $insB->execute();
                    $insB->close();
                }

                // Spawn Long Range Sensor Station at each player's homeworld if not already present
                $chkS = $this->conn->prepare(
                    "SELECT id FROM campaign_building WHERE campaign_id = ? AND playerid = ? AND local_system_id = ? AND building_type = 'sensor_station' LIMIT 1"
                );
                $chkS->bind_param('iii', $campaignId, $pid, $sysId);
                $chkS->execute();
                $hasSensor = $chkS->get_result()->fetch_assoc();
                $chkS->close();

                if (!$hasSensor) {
                    $sensorName = $hwName . ' Long Range Sensor Station';
                    $sensorJson = json_encode(['role' => 'Long Range Sensor Station', 'sensorRange' => self::SENSOR_RULES['sensorStationRange'], 'planet' => $hwPlanetName ?: ($hwName . ' I')], JSON_UNESCAPED_UNICODE);
                    $insS = $this->conn->prepare(
                        "INSERT INTO campaign_building
                         (campaign_id, playerid, local_system_id, building_type, fv_phpclass, name, hull_percent, in_supply, status, state_json, created_at)
                         VALUES (?, ?, ?, 'sensor_station', ?, ?, 100, 1, 'ACTIVE', ?, ?)"
                    );
                    $insS->bind_param('iiisssi', $campaignId, $pid, $sysId, $yardClass, $sensorName, $sensorJson, $now);
                    $insS->execute();
                    $insS->close();
                }

                // Spawn Supply Base at each player's homeworld if not already present
                $chkSup = $this->conn->prepare(
                    "SELECT id FROM campaign_building WHERE campaign_id = ? AND playerid = ? AND local_system_id = ? AND building_type = 'supply_base' LIMIT 1"
                );
                $chkSup->bind_param('iii', $campaignId, $pid, $sysId);
                $chkSup->execute();
                $hasSup = $chkSup->get_result()->fetch_assoc();
                $chkSup->close();

                if (!$hasSup) {
                    $supName = $hwName . ' Supply Base';
                    $supJson = json_encode(['role' => 'Supply Base', 'providesSupply' => true, 'planet' => $hwPlanetName ?: ($hwName . ' I')], JSON_UNESCAPED_UNICODE);
                    $insSup = $this->conn->prepare(
                        "INSERT INTO campaign_building
                         (campaign_id, playerid, local_system_id, building_type, fv_phpclass, name, hull_percent, in_supply, status, state_json, created_at)
                         VALUES (?, ?, ?, 'supply_base', ?, ?, 100, 1, 'ACTIVE', ?, ?)"
                    );
                    $insSup->bind_param('iiisssi', $campaignId, $pid, $sysId, $yardClass, $supName, $supJson, $now);
                    $insSup->execute();
                    $insSup->close();
                }

                // Create starting Home Fleet if not already present
                $chkF = $this->conn->prepare(
                    "SELECT id FROM campaign_fleet WHERE campaign_id = ? AND playerid = ? LIMIT 1"
                );
                $chkF->bind_param('ii', $campaignId, $pid);
                $chkF->execute();
                $hasFleet = $chkF->get_result()->fetch_assoc();
                $chkF->close();

                if (!$hasFleet) {
                    $fleetName = ($faction !== '' ? $faction : 'Home') . ' 1st Fleet';
                    $insF = $this->conn->prepare(
                        "INSERT INTO campaign_fleet (campaign_id, playerid, name, local_system_id, status, created_at)
                         VALUES (?, ?, ?, ?, 'ACTIVE', ?)"
                    );
                    $insF->bind_param('iisii', $campaignId, $pid, $fleetName, $sysId, $now);
                    $insF->execute();
                    $insF->close();
                }
            }
        }

        // Initialize pairwise intel levels to 0
        $insI = $this->conn->prepare(
            "INSERT IGNORE INTO campaign_intel (campaign_id, observer_playerid, target_playerid, intel_level) VALUES (?, ?, ?, 0)"
        );
        foreach ($players as $obs) {
            foreach ($players as $tgt) {
                if ($obs['playerid'] === $tgt['playerid']) continue;
                $insI->bind_param('iii', $campaignId, $obs['playerid'], $tgt['playerid']);
                $insI->execute();
            }
        }
        $insI->close();
    }

    public function saveInitialFleet(int $campaignId, int $userid, array $ships): array
    {
        $campStmt = $this->conn->prepare("SELECT phase FROM campaign WHERE id = ?");
        $campStmt->bind_param('i', $campaignId);
        $campStmt->execute();
        $camp = $campStmt->get_result()->fetch_assoc();
        $campStmt->close();

        if (!$camp || $camp['phase'] !== CampaignPhases::INITIAL) {
            throw new Exception('Initial fleet can only be saved during the Initial Fleet Build phase.');
        }

        $econCfg = $this->getCampaignEconomyConfig($campaignId);
        $maxPts = (int)$econCfg['rules']['initialFleetPoints'];
        $totalCost = 0;
        foreach ($ships as $s) {
            $cost = (int)($s['pointCost'] ?? 0);
            if ($cost < 0) $cost = 0;
            $totalCost += $cost;
        }
        if ($totalCost > $maxPts) {
            throw new Exception("Fleet exceeds the {$maxPts} pt initial limit ({$totalCost} pts).");
        }

        $this->conn->begin_transaction();
        try {
            $pStmt = $this->conn->prepare(
                "SELECT id, faction FROM campaign_player WHERE campaign_id = ? AND playerid = ? AND invite_status = 'JOINED' FOR UPDATE"
            );
            $pStmt->bind_param('ii', $campaignId, $userid);
            $pStmt->execute();
            $pRow = $pStmt->get_result()->fetch_assoc();
            $pStmt->close();

            if (!$pRow) {
                throw new Exception('You are not a joined player in this campaign.');
            }
            $fac = (string)($pRow['faction'] ?? '');

            // Ensure player's starting Home Fleet exists
            $fStmt = $this->conn->prepare(
                "SELECT id, local_system_id FROM campaign_fleet WHERE campaign_id = ? AND playerid = ? ORDER BY id ASC LIMIT 1"
            );
            $fStmt->bind_param('ii', $campaignId, $userid);
            $fStmt->execute();
            $fRow = $fStmt->get_result()->fetch_assoc();
            $fStmt->close();

            if (!$fRow) {
                $hwStmt = $this->conn->prepare(
                    "SELECT local_system_id FROM campaign_system WHERE campaign_id = ? AND (owner_playerid = ? OR owner_race = ?) ORDER BY is_homeworld DESC LIMIT 1"
                );
                $hwStmt->bind_param('iis', $campaignId, $userid, $fac);
                $hwStmt->execute();
                $hwRow = $hwStmt->get_result()->fetch_assoc();
                $hwStmt->close();
                $sysId = $hwRow ? (int)$hwRow['local_system_id'] : 1;

                $now = time();
                $fname = ($fac !== '' ? $fac : 'Home') . ' 1st Fleet';
                $insF = $this->conn->prepare(
                    "INSERT INTO campaign_fleet (campaign_id, playerid, name, local_system_id, status, created_at) VALUES (?, ?, ?, ?, 'ACTIVE', ?)"
                );
                $insF->bind_param('iisii', $campaignId, $userid, $fname, $sysId, $now);
                $insF->execute();
                $fleetId = (int)$this->conn->insert_id;
                $insF->close();
            } else {
                $fleetId = (int)$fRow['id'];
                $sysId = (int)$fRow['local_system_id'];
            }

            // Replace player's initial ships in this campaign
            $delS = $this->conn->prepare("DELETE FROM campaign_ship WHERE campaign_id = ? AND playerid = ?");
            $delS->bind_param('ii', $campaignId, $userid);
            $delS->execute();
            $delS->close();

            $now = time();
            $insS = $this->conn->prepare(
                "INSERT INTO campaign_ship
                 (campaign_id, playerid, fleet_id, local_system_id, phpclass, ship_class, name, point_cost,
                  status, hull_percent, turns_remaining, in_supply, state_json, created_at)
                 VALUES (?, ?, NULL, NULL, ?, ?, ?, ?, 'BUILT', 100, 0, 1, ?, ?)"
            );

            foreach ($ships as $s) {
                $phpclass = trim((string)($s['phpclass'] ?? ''));
                if ($phpclass === '') continue;
                $shipClass = trim((string)($s['shipClass'] ?? $phpclass));
                $name = trim((string)($s['name'] ?? $shipClass));
                $cost = max(0, (int)($s['pointCost'] ?? 0));
                $stateJson = json_encode([
                    'imagePath' => (string)($s['imagePath'] ?? ''),
                    'isd' => $s['isd'] ?? null,
                    'flightSize' => isset($s['flightSize']) ? (int)$s['flightSize'] : null,
                    'enhancements' => $s['enhancements'] ?? [],
                    'customization' => is_array($s['customization'] ?? null) ? $s['customization'] : null,
                    'damage' => [],
                    'criticals' => [],
                ], JSON_UNESCAPED_UNICODE);

                $insS->bind_param('iisssisi', $campaignId, $userid, $phpclass, $shipClass, $name, $cost, $stateJson, $now);
                $insS->execute();
            }
            $insS->close();

            $remaining = $maxPts - $totalCost;
            $updP = $this->conn->prepare("UPDATE campaign_player SET treasury = ?, is_ready = 0 WHERE id = ?");
            $updP->bind_param('ii', $remaining, $pRow['id']);
            $updP->execute();
            $updP->close();

            $playerName = ucfirst(Manager::getPlayerName($userid));
            $this->logActivity($campaignId, $userid, 'FLEET', $playerName . ' saved their initial fleet (' . count($ships) . ' units, ' . $totalCost . ' pts).');
            $this->touchCampaign($campaignId);

            $this->conn->commit();
            return ['shipCount' => count($ships), 'totalCost' => $totalCost, 'treasury' => $remaining];
        } catch (Throwable $e) {
            $this->conn->rollback();
            throw $e;
        }
    }

    public function addInitialShip(int $campaignId, int $userid, array $shipData): array
    {
        $campStmt = $this->conn->prepare("SELECT phase FROM campaign WHERE id = ?");
        $campStmt->bind_param('i', $campaignId);
        $campStmt->execute();
        $camp = $campStmt->get_result()->fetch_assoc();
        $campStmt->close();

        if (!$camp || $camp['phase'] !== CampaignPhases::INITIAL) {
            throw new Exception('Initial fleet purchases are only allowed during the Initial Fleet Build phase.');
        }

        $phpclass = trim((string)($shipData['phpclass'] ?? ''));
        $shipClass = trim((string)($shipData['shipClass'] ?? $phpclass));
        $name = trim((string)($shipData['name'] ?? $shipClass));
        $pointCost = (int)($shipData['pointCost'] ?? 0);

        if ($phpclass === '' || $pointCost <= 0) {
            throw new Exception('Invalid ship or point cost.');
        }

        $this->conn->begin_transaction();
        try {
            $pStmt = $this->conn->prepare(
                "SELECT id, treasury, faction FROM campaign_player WHERE campaign_id = ? AND playerid = ? AND invite_status = 'JOINED' FOR UPDATE"
            );
            $pStmt->bind_param('ii', $campaignId, $userid);
            $pStmt->execute();
            $pRow = $pStmt->get_result()->fetch_assoc();
            $pStmt->close();

            if (!$pRow) {
                throw new Exception('You are not a joined player in this campaign.');
            }
            $treasury = (int)$pRow['treasury'];
            if ($treasury < $pointCost) {
                throw new Exception("Insufficient points ($treasury pts remaining, ship costs $pointCost pts).");
            }

            // Find player's Home Fleet (or create it if missing)
            $fStmt = $this->conn->prepare(
                "SELECT id, local_system_id FROM campaign_fleet WHERE campaign_id = ? AND playerid = ? ORDER BY id ASC LIMIT 1"
            );
            $fStmt->bind_param('ii', $campaignId, $userid);
            $fStmt->execute();
            $fRow = $fStmt->get_result()->fetch_assoc();
            $fStmt->close();

            if (!$fRow) {
                $hwStmt = $this->conn->prepare(
                    "SELECT local_system_id FROM campaign_system WHERE campaign_id = ? AND (owner_playerid = ? OR owner_race = ?) ORDER BY is_homeworld DESC LIMIT 1"
                );
                $fac = (string)($pRow['faction'] ?? '');
                $hwStmt->bind_param('iis', $campaignId, $userid, $fac);
                $hwStmt->execute();
                $hwRow = $hwStmt->get_result()->fetch_assoc();
                $hwStmt->close();
                $sysId = $hwRow ? (int)$hwRow['local_system_id'] : 1;

                $now = time();
                $fname = ($fac !== '' ? $fac : 'Home') . ' 1st Fleet';
                $insF = $this->conn->prepare(
                    "INSERT INTO campaign_fleet (campaign_id, playerid, name, local_system_id, status, created_at) VALUES (?, ?, ?, ?, 'ACTIVE', ?)"
                );
                $insF->bind_param('iisii', $campaignId, $userid, $fname, $sysId, $now);
                $insF->execute();
                $fleetId = (int)$this->conn->insert_id;
                $insF->close();
            } else {
                $fleetId = (int)$fRow['id'];
                $sysId = (int)$fRow['local_system_id'];
            }

            $newTreasury = $treasury - $pointCost;
            $updP = $this->conn->prepare("UPDATE campaign_player SET treasury = ?, is_ready = 0 WHERE id = ?");
            $updP->bind_param('ii', $newTreasury, $pRow['id']);
            $updP->execute();
            $updP->close();

            $stateJson = json_encode([
                'imagePath' => (string)($shipData['imagePath'] ?? ''),
                'isd' => $shipData['isd'] ?? null,
                'category' => (string)($shipData['category'] ?? ''),
                'damage' => [],
                'criticals' => [],
            ], JSON_UNESCAPED_UNICODE);
            $now = time();

            $insS = $this->conn->prepare(
                "INSERT INTO campaign_ship
                 (campaign_id, playerid, fleet_id, local_system_id, phpclass, ship_class, name, point_cost,
                  status, hull_percent, turns_remaining, in_supply, state_json, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'DEPLOYED', 100, 0, 1, ?, ?)"
            );
            $insS->bind_param('iiiisssisi', $campaignId, $userid, $fleetId, $sysId, $phpclass, $shipClass, $name, $pointCost, $stateJson, $now);
            $insS->execute();
            $shipId = (int)$this->conn->insert_id;
            $insS->close();

            $this->touchCampaign($campaignId);
            $this->conn->commit();

            return ['shipId' => $shipId, 'treasury' => $newTreasury];
        } catch (Throwable $e) {
            $this->conn->rollback();
            throw $e;
        }
    }

    public function removeInitialShip(int $campaignId, int $userid, int $shipId): array
    {
        $campStmt = $this->conn->prepare("SELECT phase FROM campaign WHERE id = ?");
        $campStmt->bind_param('i', $campaignId);
        $campStmt->execute();
        $camp = $campStmt->get_result()->fetch_assoc();
        $campStmt->close();

        if (!$camp || $camp['phase'] !== CampaignPhases::INITIAL) {
            throw new Exception('Ships can only be refunded during the Initial Fleet Build phase.');
        }

        $this->conn->begin_transaction();
        try {
            $sStmt = $this->conn->prepare(
                "SELECT id, point_cost FROM campaign_ship WHERE id = ? AND campaign_id = ? AND playerid = ? FOR UPDATE"
            );
            $sStmt->bind_param('iii', $shipId, $campaignId, $userid);
            $sStmt->execute();
            $sRow = $sStmt->get_result()->fetch_assoc();
            $sStmt->close();

            if (!$sRow) {
                throw new Exception('Ship not found.');
            }
            $refund = (int)$sRow['point_cost'];

            $del = $this->conn->prepare("DELETE FROM campaign_ship WHERE id = ?");
            $del->bind_param('i', $shipId);
            $del->execute();
            $del->close();

            $upd = $this->conn->prepare(
                "UPDATE campaign_player SET treasury = treasury + ?, is_ready = 0 WHERE campaign_id = ? AND playerid = ?"
            );
            $upd->bind_param('iii', $refund, $campaignId, $userid);
            $upd->execute();
            $upd->close();

            $this->touchCampaign($campaignId);
            $this->conn->commit();
            return ['refunded' => $refund];
        } catch (Throwable $e) {
            $this->conn->rollback();
            throw $e;
        }
    }

    /**
     * Deploy a BUILT (undeployed) ship to an owned system during campaign_deploy.
     * Ships must be deployed into an existing fleet in that system OR create a new fleet.
     * - Turn 1: players may deploy among any of their owned home cluster systems, combining ships into any number of fleets.
     * - Turn 2+: players deploy at owned systems that have an active Starship Yard.
     */
    public function deployShip(
        int $campaignId,
        int $userid,
        int $shipId,
        int $systemId,
        ?int $fleetId = null,
        string $newFleetName = '',
        ?int $hexCol = null,
        ?int $hexRow = null
    ): array {
        $campStmt = $this->conn->prepare("SELECT phase, current_turn FROM campaign WHERE id = ?");
        $campStmt->bind_param('i', $campaignId);
        $campStmt->execute();
        $camp = $campStmt->get_result()->fetch_assoc();
        $campStmt->close();

        if (!$camp || $camp['phase'] !== CampaignPhases::DEPLOY) {
            throw new Exception('Ships can only be deployed during the Deploy Ships phase.');
        }

        $turn = (int)$camp['current_turn'];

        $pStmt = $this->conn->prepare("SELECT faction FROM campaign_player WHERE campaign_id = ? AND playerid = ? AND invite_status = 'JOINED'");
        $pStmt->bind_param('ii', $campaignId, $userid);
        $pStmt->execute();
        $pRow = $pStmt->get_result()->fetch_assoc();
        $pStmt->close();
        if (!$pRow) throw new Exception('You are not a joined player in this campaign.');
        $faction = (string)($pRow['faction'] ?? '');

        // Verify ownership of target system
        $sysStmt = $this->conn->prepare(
            "SELECT local_system_id, name FROM campaign_system
             WHERE campaign_id = ? AND local_system_id = ? AND (owner_playerid = ? OR owner_race = ?)"
        );
        $sysStmt->bind_param('iiis', $campaignId, $systemId, $userid, $faction);
        $sysStmt->execute();
        $sysRow = $sysStmt->get_result()->fetch_assoc();
        $sysStmt->close();
        if (!$sysRow) {
            throw new Exception('You can only deploy ships to systems you own.');
        }

        // Turn 2+ requires a Starship Yard at the target system
        if ($turn > 1) {
            $yStmt = $this->conn->prepare(
                "SELECT id FROM campaign_building WHERE campaign_id = ? AND playerid = ? AND local_system_id = ? AND building_type = 'shipyard' AND status = 'ACTIVE' LIMIT 1"
            );
            $yStmt->bind_param('iii', $campaignId, $userid, $systemId);
            $yStmt->execute();
            $hasYard = $yStmt->get_result()->fetch_assoc();
            $yStmt->close();
            if (!$hasYard) {
                throw new Exception('After Turn 1, newly built ships must be deployed at a system with a Starship Yard.');
            }
        }

        $econCfg = $this->getCampaignEconomyConfig($campaignId);
        $hqStats = $this->getPlayerFleetHqStats($campaignId, $userid, $econCfg['rules']);
        $maxFleetPts = (int)$hqStats['maxFleetPoints'];
        $maxFleets = (int)$hqStats['maxFleets'];
        $hqLevel = (int)$hqStats['fleetHqLevel'];

        $this->conn->begin_transaction();
        try {
            $sStmt = $this->conn->prepare(
                "SELECT id, status, fleet_id, point_cost FROM campaign_ship WHERE id = ? AND campaign_id = ? AND playerid = ? FOR UPDATE"
            );
            $sStmt->bind_param('iii', $shipId, $campaignId, $userid);
            $sStmt->execute();
            $sRow = $sStmt->get_result()->fetch_assoc();
            $sStmt->close();

            if (!$sRow) throw new Exception('Ship not found.');
            if ($sRow['status'] !== 'BUILT' && !($turn <= 1 && $sRow['status'] === 'DEPLOYED')) {
                throw new Exception('This ship is not ready for deployment.');
            }
            $oldFleetId = $sRow['fleet_id'] !== null ? (int)$sRow['fleet_id'] : null;
            $shipPointCost = (int)($sRow['point_cost'] ?? 0);

            $targetFleetId = 0;
            if ($fleetId !== null && $fleetId > 0) {
                // Deploy into an existing fleet currently in this system
                $fStmt = $this->conn->prepare(
                    "SELECT id, stance FROM campaign_fleet WHERE id = ? AND campaign_id = ? AND playerid = ? AND local_system_id = ? LIMIT 1"
                );
                $fStmt->bind_param('iiii', $fleetId, $campaignId, $userid, $systemId);
                $fStmt->execute();
                $fRow = $fStmt->get_result()->fetch_assoc();
                $fStmt->close();
                if (!$fRow) {
                    throw new Exception('Selected fleet is not in the target system.');
                }
                $targetFleetId = (int)$fRow['id'];
                $isSdfFleet = strtoupper((string)($fRow['stance'] ?? '')) === 'SYSTEM_DEFENSE';
                $effectiveCap = $isSdfFleet ? (int)$econCfg['rules']['systemDefenseCap'] : $maxFleetPts;

                if ($effectiveCap > 0 && $oldFleetId !== $targetFleetId) {
                    $fpStmt = $this->conn->prepare(
                        "SELECT COALESCE(SUM(point_cost), 0) AS total_pts
                         FROM campaign_ship
                         WHERE campaign_id = ? AND fleet_id = ? AND status != 'DESTROYED'"
                    );
                    $fpStmt->bind_param('ii', $campaignId, $targetFleetId);
                    $fpStmt->execute();
                    $curFleetPts = (int)($fpStmt->get_result()->fetch_assoc()['total_pts'] ?? 0);
                    $fpStmt->close();
                    if ($curFleetPts + $shipPointCost > $effectiveCap) {
                        $label = $isSdfFleet ? 'System Defense Fleet' : 'maximum fleet size';
                        throw new Exception("Fleet exceeds {$label} ({$effectiveCap} pts; fleet has {$curFleetPts} pts + ship {$shipPointCost} pts).");
                    }
                }
            } else {
                // Enforce Fleet HQ max mobile fleet count (System Defense Fleets do not consume fleet slots)
                $fcStmt = $this->conn->prepare(
                    "SELECT COUNT(*) AS cnt FROM campaign_fleet
                     WHERE campaign_id = ? AND playerid = ? AND status = 'ACTIVE'
                       AND (stance IS NULL OR stance != 'SYSTEM_DEFENSE')"
                );
                $fcStmt->bind_param('ii', $campaignId, $userid);
                $fcStmt->execute();
                $activeFleetCount = (int)($fcStmt->get_result()->fetch_assoc()['cnt'] ?? 0);
                $fcStmt->close();
                if ($activeFleetCount >= $maxFleets) {
                    throw new Exception("Fleet limit reached (Fleet HQ Lv {$hqLevel} allows up to {$maxFleets} fleet(s)). Build another Fleet HQ to increase your fleet limit.");
                }
                if ($maxFleetPts > 0 && $shipPointCost > $maxFleetPts) {
                    throw new Exception("Fleet exceeds maximum fleet size ({$maxFleetPts} pts at Fleet HQ Lv {$hqLevel}).");
                }

                // Create a brand new fleet at the target system
                $now = time();
                $cleanName = trim($newFleetName);
                if ($cleanName === '') {
                    $cntStmt = $this->conn->prepare(
                        "SELECT COUNT(*) AS cnt FROM campaign_fleet WHERE campaign_id = ? AND playerid = ?"
                    );
                    $cntStmt->bind_param('ii', $campaignId, $userid);
                    $cntStmt->execute();
                    $cntRow = $cntStmt->get_result()->fetch_assoc();
                    $cntStmt->close();
                    $num = ((int)($cntRow['cnt'] ?? 0)) + 1;
                    $cleanName = ($faction !== '' ? $faction : $sysRow['name']) . ' Fleet #' . $num;
                }
                $hc = ($hexCol !== null && $hexCol >= 1 && $hexCol <= 28) ? $hexCol : 14;
                $hr = ($hexRow !== null && $hexRow >= 1 && $hexRow <= 24) ? $hexRow : 14;

                $insF = $this->conn->prepare(
                    "INSERT INTO campaign_fleet (campaign_id, playerid, name, local_system_id, status, hex_col, hex_row, created_at)
                     VALUES (?, ?, ?, ?, 'ACTIVE', ?, ?, ?)"
                );
                $insF->bind_param('iisiiii', $campaignId, $userid, $cleanName, $systemId, $hc, $hr, $now);
                $insF->execute();
                $targetFleetId = (int)$this->conn->insert_id;
                $insF->close();
            }

            $upd = $this->conn->prepare(
                "UPDATE campaign_ship SET fleet_id = ?, local_system_id = ?, status = 'DEPLOYED' WHERE id = ?"
            );
            $upd->bind_param('iii', $targetFleetId, $systemId, $shipId);
            $upd->execute();
            $upd->close();

            // Clean up old fleet if it now has 0 ships
            if ($oldFleetId !== null && $oldFleetId !== $targetFleetId) {
                $this->deleteFleetIfEmpty($oldFleetId);
            }

            // Reset ready if player adjusts deployment
            $uP = $this->conn->prepare("UPDATE campaign_player SET is_ready = 0 WHERE campaign_id = ? AND playerid = ?");
            $uP->bind_param('ii', $campaignId, $userid);
            $uP->execute();
            $uP->close();

            $this->touchCampaign($campaignId);
            $this->conn->commit();
            return ['fleetId' => $targetFleetId, 'systemId' => $systemId];
        } catch (Throwable $e) {
            $this->conn->rollback();
            throw $e;
        }
    }

    /**
     * Undo a ship's deployment back to un-deployed reserve (BUILT, no fleet)
     * during campaign_deploy, as long as the player has not clicked End Deploy Phase.
     */
    public function undeployShip(int $campaignId, int $userid, int $shipId): array
    {
        $campStmt = $this->conn->prepare("SELECT phase FROM campaign WHERE id = ?");
        $campStmt->bind_param('i', $campaignId);
        $campStmt->execute();
        $camp = $campStmt->get_result()->fetch_assoc();
        $campStmt->close();

        if (!$camp || $camp['phase'] !== CampaignPhases::DEPLOY) {
            throw new Exception('Deployment can only be undone during the Deploy Ships phase.');
        }

        $pStmt = $this->conn->prepare(
            "SELECT is_ready FROM campaign_player WHERE campaign_id = ? AND playerid = ? AND invite_status = 'JOINED'"
        );
        $pStmt->bind_param('ii', $campaignId, $userid);
        $pStmt->execute();
        $pRow = $pStmt->get_result()->fetch_assoc();
        $pStmt->close();

        if (!$pRow) {
            throw new Exception('You are not a joined player in this campaign.');
        }
        if ((int)$pRow['is_ready'] === 1) {
            throw new Exception('Cannot undo deployment after clicking End Deploy Phase. Un-ready first to make changes.');
        }

        $this->conn->begin_transaction();
        try {
            $sStmt = $this->conn->prepare(
                "SELECT id, status, fleet_id FROM campaign_ship WHERE id = ? AND campaign_id = ? AND playerid = ? FOR UPDATE"
            );
            $sStmt->bind_param('iii', $shipId, $campaignId, $userid);
            $sStmt->execute();
            $sRow = $sStmt->get_result()->fetch_assoc();
            $sStmt->close();

            if (!$sRow) throw new Exception('Ship not found.');
            if ($sRow['status'] !== 'DEPLOYED') {
                throw new Exception('This ship is already un-deployed.');
            }

            $oldFleetId = $sRow['fleet_id'] !== null ? (int)$sRow['fleet_id'] : null;

            $upd = $this->conn->prepare(
                "UPDATE campaign_ship SET fleet_id = NULL, local_system_id = NULL, status = 'BUILT' WHERE id = ?"
            );
            $upd->bind_param('i', $shipId);
            $upd->execute();
            $upd->close();

            if ($oldFleetId !== null) {
                $this->deleteFleetIfEmpty($oldFleetId);
            }

            $this->touchCampaign($campaignId);
            $this->conn->commit();
            return ['shipId' => $shipId, 'status' => 'BUILT'];
        } catch (Throwable $e) {
            $this->conn->rollback();
            throw $e;
        }
    }

    private function deleteFleetIfEmpty(int $fleetId): void
    {
        $chk = $this->conn->prepare("SELECT COUNT(*) AS cnt FROM campaign_ship WHERE fleet_id = ?");
        $chk->bind_param('i', $fleetId);
        $chk->execute();
        $r = $chk->get_result()->fetch_assoc();
        $chk->close();
        if ($r && (int)$r['cnt'] === 0) {
            $del = $this->conn->prepare("DELETE FROM campaign_fleet WHERE id = ?");
            $del->bind_param('i', $fleetId);
            $del->execute();
            $del->close();
        }
    }

    /**
     * Group/merge deployed ships that are in the SAME system and SAME hex into a single fleet
     * (either an existing fleet in that hex or a newly created fleet).
     */
    public function groupShipsIntoFleet(
        int $campaignId,
        int $userid,
        array $shipIds,
        ?int $targetFleetId = null,
        string $newFleetName = ''
    ): array {
        $ids = array_values(array_unique(array_filter(array_map('intval', $shipIds), function ($v) {
            return $v > 0;
        })));
        if (count($ids) === 0) {
            throw new Exception('Select at least one deployed ship to group.');
        }

        $econCfg = $this->getCampaignEconomyConfig($campaignId);
        $hqStats = $this->getPlayerFleetHqStats($campaignId, $userid, $econCfg['rules']);
        $maxFleetPts = (int)$hqStats['maxFleetPoints'];
        $maxFleets = (int)$hqStats['maxFleets'];
        $hqLevel = (int)$hqStats['fleetHqLevel'];

        $this->conn->begin_transaction();
        try {
            $placeholders = implode(',', array_fill(0, count($ids), '?'));
            $types = 'ii' . str_repeat('i', count($ids));
            $params = array_merge([$campaignId, $userid], $ids);

            $sql = "SELECT s.id, s.fleet_id, s.local_system_id, s.status, s.point_cost, f.hex_col, f.hex_row
                    FROM campaign_ship s
                    JOIN campaign_fleet f ON f.id = s.fleet_id
                    WHERE s.campaign_id = ? AND s.playerid = ? AND s.id IN ($placeholders)";
            $stmt = $this->conn->prepare($sql);
            $stmt->bind_param($types, ...$params);
            $stmt->execute();
            $res = $stmt->get_result();
            $rows = [];
            while ($r = $res->fetch_assoc()) {
                $rows[] = $r;
            }
            $stmt->close();

            if (count($rows) !== count($ids)) {
                throw new Exception('All selected ships must be deployed ships you own.');
            }

            $sysId = (int)$rows[0]['local_system_id'];
            $hexCol = $rows[0]['hex_col'] !== null ? (int)$rows[0]['hex_col'] : 8;
            $hexRow = $rows[0]['hex_row'] !== null ? (int)$rows[0]['hex_row'] : 6;
            $oldFleetIds = [];
            $selectedPts = 0;

            foreach ($rows as $r) {
                $rSys = (int)$r['local_system_id'];
                $rCol = $r['hex_col'] !== null ? (int)$r['hex_col'] : 8;
                $rRow = $r['hex_row'] !== null ? (int)$r['hex_row'] : 6;
                if ($rSys !== $sysId || $rCol !== $hexCol || $rRow !== $hexRow) {
                    throw new Exception('Only ships in the same system and hex can be grouped into a fleet.');
                }
                if ($r['fleet_id'] !== null) {
                    $oldFleetIds[(int)$r['fleet_id']] = true;
                }
                if (strtoupper((string)($r['status'] ?? '')) !== 'DESTROYED') {
                    $selectedPts += (int)($r['point_cost'] ?? 0);
                }
            }

            $destFleetId = 0;
            if ($targetFleetId !== null && $targetFleetId > 0) {
                $fStmt = $this->conn->prepare(
                    "SELECT id, local_system_id, hex_col, hex_row FROM campaign_fleet
                     WHERE id = ? AND campaign_id = ? AND playerid = ? LIMIT 1"
                );
                $fStmt->bind_param('iii', $targetFleetId, $campaignId, $userid);
                $fStmt->execute();
                $fRow = $fStmt->get_result()->fetch_assoc();
                $fStmt->close();
                if (!$fRow) {
                    throw new Exception('Target fleet not found.');
                }
                $fCol = $fRow['hex_col'] !== null ? (int)$fRow['hex_col'] : 8;
                $fRowHex = $fRow['hex_row'] !== null ? (int)$fRow['hex_row'] : 6;
                if ((int)$fRow['local_system_id'] !== $sysId || $fCol !== $hexCol || $fRowHex !== $hexRow) {
                    throw new Exception('Target fleet must be in the same system and hex.');
                }
                $destFleetId = (int)$fRow['id'];

                if ($maxFleetPts > 0) {
                    $exStmt = $this->conn->prepare(
                        "SELECT id, point_cost FROM campaign_ship
                         WHERE campaign_id = ? AND fleet_id = ? AND status != 'DESTROYED'"
                    );
                    $exStmt->bind_param('ii', $campaignId, $destFleetId);
                    $exStmt->execute();
                    $exRes = $exStmt->get_result();
                    $existingOtherPts = 0;
                    $idSet = array_flip($ids);
                    while ($exRow = $exRes->fetch_assoc()) {
                        if (!isset($idSet[(int)$exRow['id']])) {
                            $existingOtherPts += (int)$exRow['point_cost'];
                        }
                    }
                    $exStmt->close();
                    if ($existingOtherPts + $selectedPts > $maxFleetPts) {
                        throw new Exception("Fleet exceeds maximum fleet size ({$maxFleetPts} pts; resulting fleet would be " . ($existingOtherPts + $selectedPts) . " pts).");
                    }
                }
            } else {
                if ($maxFleetPts > 0 && $selectedPts > $maxFleetPts) {
                    throw new Exception("Fleet exceeds maximum fleet size ({$maxFleetPts} pts at Fleet HQ Lv {$hqLevel}; selected ships total {$selectedPts} pts).");
                }
                // Check if creating a new mobile fleet exceeds Fleet HQ maxFleets (System Defense Fleets excluded)
                $fcStmt = $this->conn->prepare(
                    "SELECT COUNT(*) AS cnt FROM campaign_fleet
                     WHERE campaign_id = ? AND playerid = ? AND status = 'ACTIVE'
                       AND (stance IS NULL OR stance != 'SYSTEM_DEFENSE')"
                );
                $fcStmt->bind_param('ii', $campaignId, $userid);
                $fcStmt->execute();
                $activeFleetCount = (int)($fcStmt->get_result()->fetch_assoc()['cnt'] ?? 0);
                $fcStmt->close();

                $emptiedCount = 0;
                $idSet = array_flip($ids);
                foreach (array_keys($oldFleetIds) as $ofid) {
                    $remStmt = $this->conn->prepare(
                        "SELECT id FROM campaign_ship WHERE campaign_id = ? AND fleet_id = ?"
                    );
                    $remStmt->bind_param('ii', $campaignId, $ofid);
                    $remStmt->execute();
                    $remRes = $remStmt->get_result();
                    $hasRemaining = false;
                    while ($remRow = $remRes->fetch_assoc()) {
                        if (!isset($idSet[(int)$remRow['id']])) {
                            $hasRemaining = true;
                            break;
                        }
                    }
                    $remStmt->close();
                    if (!$hasRemaining) {
                        $emptiedCount++;
                    }
                }
                if (($activeFleetCount - $emptiedCount + 1) > $maxFleets) {
                    throw new Exception("Fleet limit reached (Fleet HQ Lv {$hqLevel} allows up to {$maxFleets} fleet(s)). Build another Fleet HQ to increase your fleet limit.");
                }
                $cleanName = trim($newFleetName);
                if ($cleanName === '') {
                    $cntStmt = $this->conn->prepare("SELECT COUNT(*) AS cnt FROM campaign_fleet WHERE campaign_id = ? AND playerid = ?");
                    $cntStmt->bind_param('ii', $campaignId, $userid);
                    $cntStmt->execute();
                    $cntRow = $cntStmt->get_result()->fetch_assoc();
                    $cntStmt->close();
                    $cleanName = 'Task Force #' . (((int)($cntRow['cnt'] ?? 0)) + 1);
                }
                $now = time();
                $ins = $this->conn->prepare(
                    "INSERT INTO campaign_fleet (campaign_id, playerid, name, local_system_id, status, hex_col, hex_row, created_at)
                     VALUES (?, ?, ?, ?, 'ACTIVE', ?, ?, ?)"
                );
                $ins->bind_param('iisiiii', $campaignId, $userid, $cleanName, $sysId, $hexCol, $hexRow, $now);
                $ins->execute();
                $destFleetId = (int)$this->conn->insert_id;
                $ins->close();
            }

            $uStmt = $this->conn->prepare("UPDATE campaign_ship SET fleet_id = ? WHERE id = ?");
            foreach ($ids as $sid) {
                $uStmt->bind_param('ii', $destFleetId, $sid);
                $uStmt->execute();
            }
            $uStmt->close();

            foreach (array_keys($oldFleetIds) as $oldId) {
                if ($oldId !== $destFleetId) {
                    $this->deleteFleetIfEmpty($oldId);
                }
            }

            $this->touchCampaign($campaignId);
            $this->conn->commit();
            return ['fleetId' => $destFleetId, 'shipCount' => count($ids)];
        } catch (Throwable $e) {
            $this->conn->rollback();
            throw $e;
        }
    }

    public function renameFleet(int $campaignId, int $userid, int $fleetId, string $newName): string
    {
        $clean = trim($newName);
        if ($clean === '') {
            throw new Exception('Fleet name cannot be empty.');
        }
        $clean = mb_substr($clean, 0, 100);
        $stmt = $this->conn->prepare(
            "UPDATE campaign_fleet SET name = ? WHERE id = ? AND campaign_id = ? AND playerid = ?"
        );
        $stmt->bind_param('siii', $clean, $fleetId, $campaignId, $userid);
        $stmt->execute();
        $stmt->close();
        $this->touchCampaign($campaignId);
        return $clean;
    }

    public function setFleetStance(int $campaignId, int $userid, int $fleetId, string $stance): string
    {
        $campStmt = $this->conn->prepare("SELECT phase FROM campaign WHERE id = ?");
        $campStmt->bind_param('i', $campaignId);
        $campStmt->execute();
        $camp = $campStmt->get_result()->fetch_assoc();
        $campStmt->close();

        if (!$camp || $camp['phase'] !== CampaignPhases::ORDERS) {
            throw new Exception('Fleet stance can only be changed during the Orders phase.');
        }

        $cleanStance = $this->normalizeFleetStance($stance);

        $chk = $this->conn->prepare(
            "SELECT id, stance FROM campaign_fleet WHERE id = ? AND campaign_id = ? AND playerid = ? LIMIT 1"
        );
        $chk->bind_param('iii', $fleetId, $campaignId, $userid);
        $chk->execute();
        $exists = $chk->get_result()->fetch_assoc();
        $chk->close();

        if (!$exists) {
            throw new Exception('Fleet not found or not owned by you.');
        }

        $oldStance = strtoupper(trim((string)($exists['stance'] ?? 'COMBAT_READY')));
        $econCfg = $this->getCampaignEconomyConfig($campaignId);

        if ($cleanStance === 'SYSTEM_DEFENSE' && $oldStance !== 'SYSTEM_DEFENSE') {
            $sdfCap = (int)$econCfg['rules']['systemDefenseCap'];
            if ($sdfCap > 0) {
                $fpStmt = $this->conn->prepare(
                    "SELECT COALESCE(SUM(point_cost), 0) AS total_pts
                     FROM campaign_ship
                     WHERE campaign_id = ? AND fleet_id = ? AND status != 'DESTROYED'"
                );
                $fpStmt->bind_param('ii', $campaignId, $fleetId);
                $fpStmt->execute();
                $curPts = (int)($fpStmt->get_result()->fetch_assoc()['total_pts'] ?? 0);
                $fpStmt->close();
                if ($curPts > $sdfCap) {
                    throw new Exception("Fleet exceeds System Defense Fleet cap ({$sdfCap} pts; currently {$curPts} pts).");
                }
            }
        } elseif ($oldStance === 'SYSTEM_DEFENSE' && $cleanStance !== 'SYSTEM_DEFENSE') {
            $hqStats = $this->getPlayerFleetHqStats($campaignId, $userid, $econCfg['rules']);
            $fcStmt = $this->conn->prepare(
                "SELECT COUNT(*) AS cnt FROM campaign_fleet
                 WHERE campaign_id = ? AND playerid = ? AND status = 'ACTIVE'
                   AND (stance IS NULL OR stance != 'SYSTEM_DEFENSE')"
            );
            $fcStmt->bind_param('ii', $campaignId, $userid);
            $fcStmt->execute();
            $mobileCount = (int)($fcStmt->get_result()->fetch_assoc()['cnt'] ?? 0);
            $fcStmt->close();
            if ($mobileCount >= (int)$hqStats['maxFleets']) {
                throw new Exception("Fleet limit reached (Fleet HQ Lv {$hqStats['fleetHqLevel']} allows up to {$hqStats['maxFleets']} mobile fleet(s)).");
            }
        }

        try {
            $stmt = $this->conn->prepare(
                "UPDATE campaign_fleet SET stance = ? WHERE id = ? AND campaign_id = ? AND playerid = ?"
            );
            $stmt->bind_param('siii', $cleanStance, $fleetId, $campaignId, $userid);
            $stmt->execute();
            $stmt->close();
        } catch (Throwable $e) {
            if (stripos($e->getMessage(), "Unknown column 'stance'") !== false) {
                throw new Exception("Database column 'stance' is missing on campaign_fleet. Please run db/campaigns_add_fleet_stance.sql in MySQL Workbench.");
            }
            throw $e;
        }
        $this->touchCampaign($campaignId);
        return $cleanStance;
    }

    /**
     * Queue construction of a starship at an owned Starship Yard during the Orders phase.
     */
    public function queueShipBuild(
        int $campaignId,
        int $userid,
        int $systemId,
        string $phpclass,
        string $shipClass,
        string $name,
        int $pointCost
    ): array {
        $campStmt = $this->conn->prepare("SELECT phase FROM campaign WHERE id = ?");
        $campStmt->bind_param('i', $campaignId);
        $campStmt->execute();
        $camp = $campStmt->get_result()->fetch_assoc();
        $campStmt->close();

        if (!$camp || $camp['phase'] !== CampaignPhases::ORDERS) {
            throw new Exception('Ships can only be queued for construction during the Orders phase.');
        }

        $cleanPhp = trim($phpclass);
        $cleanClass = trim($shipClass) !== '' ? trim($shipClass) : $cleanPhp;
        $cleanName = trim($name) !== '' ? trim($name) : $cleanClass;
        if (strlen($cleanName) > 120) $cleanName = substr($cleanName, 0, 120);
        if ($cleanPhp === '') {
            throw new Exception('Invalid ship class.');
        }
        $cost = max(0, $pointCost);

        // Verify system ownership (match local_system_id first, with PK fallback)
        $sysStmt = $this->conn->prepare(
            "SELECT local_system_id FROM campaign_system WHERE campaign_id = ? AND owner_playerid = ? AND (local_system_id = ? OR id = ?) ORDER BY (local_system_id = ?) DESC LIMIT 1"
        );
        $sysStmt->bind_param('iiiii', $campaignId, $userid, $systemId, $systemId, $systemId);
        $sysStmt->execute();
        $sysRow = $sysStmt->get_result()->fetch_assoc();
        $sysStmt->close();
        if (!$sysRow) {
            throw new Exception('You do not own this star system.');
        }
        $localSystemId = (int)$sysRow['local_system_id'];

        // Verify active shipyard in this system
        $yStmt = $this->conn->prepare(
            "SELECT id FROM campaign_building
             WHERE campaign_id = ? AND playerid = ? AND local_system_id = ? AND building_type = 'shipyard' AND status = 'ACTIVE'
             LIMIT 1"
        );
        $yStmt->bind_param('iii', $campaignId, $userid, $localSystemId);
        $yStmt->execute();
        $yRow = $yStmt->get_result()->fetch_assoc();
        $yStmt->close();
        if (!$yRow) {
            throw new Exception('This system needs an active Starship Yard to build ships.');
        }

        // Currently all builds are 1 turn and ready the next turn; turns_remaining is still tracked for future multi-turn builds.
        $turns = 1;

        $this->conn->begin_transaction();
        try {
            $pStmt = $this->conn->prepare(
                "SELECT treasury FROM campaign_player WHERE campaign_id = ? AND playerid = ? AND invite_status = 'JOINED' FOR UPDATE"
            );
            $pStmt->bind_param('ii', $campaignId, $userid);
            $pStmt->execute();
            $pRow = $pStmt->get_result()->fetch_assoc();
            $pStmt->close();
            if (!$pRow) {
                throw new Exception('You are not a joined player in this campaign.');
            }
            $treasury = (int)$pRow['treasury'];
            if ($treasury < $cost) {
                throw new Exception("Insufficient treasury ({$treasury} pts available, {$cost} pts required).");
            }

            $newTreasury = $treasury - $cost;
            $uStmt = $this->conn->prepare(
                "UPDATE campaign_player SET treasury = ? WHERE campaign_id = ? AND playerid = ?"
            );
            $uStmt->bind_param('iii', $newTreasury, $campaignId, $userid);
            $uStmt->execute();
            $uStmt->close();

            $now = time();
            $ins = $this->conn->prepare(
                "INSERT INTO campaign_ship
                    (campaign_id, playerid, fleet_id, local_system_id, phpclass, ship_class, name, point_cost, status, hull_percent, turns_remaining, in_supply, created_at)
                 VALUES (?, ?, NULL, ?, ?, ?, ?, ?, 'IN_BUILD', 100, ?, 1, ?)"
            );
            $ins->bind_param('iiisssiii', $campaignId, $userid, $localSystemId, $cleanPhp, $cleanClass, $cleanName, $cost, $turns, $now);
            $ins->execute();
            $shipId = (int)$this->conn->insert_id;
            $ins->close();

            $this->touchCampaign($campaignId);
            $this->conn->commit();
            return ['shipId' => $shipId, 'turnsRemaining' => $turns, 'treasury' => $newTreasury];
        } catch (Throwable $e) {
            $this->conn->rollback();
            throw $e;
        }
    }

    /**
     * Queue multiple starships (selected in the FV Fleet Builder) into a Shipyard's build queue
     * during the Orders phase in a single atomic transaction.
     */
    public function queueShipBuildsBatch(int $campaignId, int $userid, int $systemId, array $ships): array
    {
        $campStmt = $this->conn->prepare("SELECT phase FROM campaign WHERE id = ?");
        $campStmt->bind_param('i', $campaignId);
        $campStmt->execute();
        $camp = $campStmt->get_result()->fetch_assoc();
        $campStmt->close();

        if (!$camp || $camp['phase'] !== CampaignPhases::ORDERS) {
            throw new Exception('Ships can only be queued for construction during the Orders phase.');
        }

        if (count($ships) === 0) {
            throw new Exception('Please select at least one ship to queue for construction.');
        }

        // Verify system ownership (match local_system_id first, with PK fallback)
        $sysStmt = $this->conn->prepare(
            "SELECT local_system_id FROM campaign_system WHERE campaign_id = ? AND owner_playerid = ? AND (local_system_id = ? OR id = ?) ORDER BY (local_system_id = ?) DESC LIMIT 1"
        );
        $sysStmt->bind_param('iiiii', $campaignId, $userid, $systemId, $systemId, $systemId);
        $sysStmt->execute();
        $sysRow = $sysStmt->get_result()->fetch_assoc();
        $sysStmt->close();
        if (!$sysRow) {
            throw new Exception('You do not own this star system.');
        }
        $localSystemId = (int)$sysRow['local_system_id'];

        // Verify active shipyard in this system
        $yStmt = $this->conn->prepare(
            "SELECT id FROM campaign_building
             WHERE campaign_id = ? AND playerid = ? AND local_system_id = ? AND building_type = 'shipyard' AND status = 'ACTIVE'
             LIMIT 1"
        );
        $yStmt->bind_param('iii', $campaignId, $userid, $localSystemId);
        $yStmt->execute();
        $yRow = $yStmt->get_result()->fetch_assoc();
        $yStmt->close();
        if (!$yRow) {
            throw new Exception('This system needs an active Starship Yard to build ships.');
        }

        $cleanShips = [];
        $totalCost = 0;
        foreach ($ships as $s) {
            if (!is_array($s)) continue;
            $phpclass = trim((string)($s['phpclass'] ?? ''));
            if ($phpclass === '') continue;
            $shipClass = trim((string)($s['shipClass'] ?? $phpclass));
            $name = trim((string)($s['name'] ?? $shipClass));
            if (strlen($name) > 120) $name = substr($name, 0, 120);
            $cost = max(0, (int)($s['pointCost'] ?? 0));
            $totalCost += $cost;

            $stateData = [];
            foreach (['flightSize', 'enhancements', 'customization', 'imagePath', 'isd', 'category', 'hasJumpEngine', 'isElint'] as $k) {
                if (array_key_exists($k, $s) && $s[$k] !== null && $s[$k] !== '') {
                    $stateData[$k] = $s[$k];
                }
            }
            $cleanShips[] = [
                'phpclass' => $phpclass,
                'shipClass' => $shipClass,
                'name' => $name,
                'pointCost' => $cost,
                'stateJson' => !empty($stateData) ? json_encode($stateData, JSON_UNESCAPED_UNICODE) : null,
            ];
        }

        if (count($cleanShips) === 0) {
            throw new Exception('No valid ships were provided.');
        }

        // Currently all builds are 1 turn and ready the next turn; turns_remaining is tracked for future multi-turn builds.
        $turns = 1;

        $this->conn->begin_transaction();
        try {
            $pStmt = $this->conn->prepare(
                "SELECT treasury FROM campaign_player WHERE campaign_id = ? AND playerid = ? AND invite_status = 'JOINED' FOR UPDATE"
            );
            $pStmt->bind_param('ii', $campaignId, $userid);
            $pStmt->execute();
            $pRow = $pStmt->get_result()->fetch_assoc();
            $pStmt->close();
            if (!$pRow) {
                throw new Exception('You are not a joined player in this campaign.');
            }
            $treasury = (int)$pRow['treasury'];
            if ($treasury < $totalCost) {
                throw new Exception("Insufficient treasury ({$treasury} pts available, {$totalCost} pts required).");
            }

            $newTreasury = $treasury - $totalCost;
            $uStmt = $this->conn->prepare(
                "UPDATE campaign_player SET treasury = ? WHERE campaign_id = ? AND playerid = ?"
            );
            $uStmt->bind_param('iii', $newTreasury, $campaignId, $userid);
            $uStmt->execute();
            $uStmt->close();

            $now = time();
            $shipIds = [];
            $ins = $this->conn->prepare(
                "INSERT INTO campaign_ship
                    (campaign_id, playerid, fleet_id, local_system_id, phpclass, ship_class, name, point_cost, status, hull_percent, turns_remaining, in_supply, state_json, created_at)
                 VALUES (?, ?, NULL, ?, ?, ?, ?, ?, 'IN_BUILD', 100, ?, 1, ?, ?)"
            );
            foreach ($cleanShips as $cs) {
                $ins->bind_param(
                    'iiisssiisi',
                    $campaignId,
                    $userid,
                    $localSystemId,
                    $cs['phpclass'],
                    $cs['shipClass'],
                    $cs['name'],
                    $cs['pointCost'],
                    $turns,
                    $cs['stateJson'],
                    $now
                );
                $ins->execute();
                $shipIds[] = (int)$this->conn->insert_id;
            }
            $ins->close();

            $this->touchCampaign($campaignId);
            $this->conn->commit();
            return [
                'shipIds' => $shipIds,
                'shipCount' => count($shipIds),
                'totalCost' => $totalCost,
                'turnsRemaining' => $turns,
                'treasury' => $newTreasury,
            ];
        } catch (Throwable $e) {
            $this->conn->rollback();
            throw $e;
        }
    }

    /**
     * Cancel an IN_BUILD ship order and refund its point cost during the Orders phase.
     */
    public function cancelShipBuild(int $campaignId, int $userid, int $shipId): array
    {
        $campStmt = $this->conn->prepare("SELECT phase FROM campaign WHERE id = ?");
        $campStmt->bind_param('i', $campaignId);
        $campStmt->execute();
        $camp = $campStmt->get_result()->fetch_assoc();
        $campStmt->close();

        if (!$camp || $camp['phase'] !== CampaignPhases::ORDERS) {
            throw new Exception('Build orders can only be cancelled during the Orders phase.');
        }

        $this->conn->begin_transaction();
        try {
            $sStmt = $this->conn->prepare(
                "SELECT id, point_cost, status FROM campaign_ship WHERE id = ? AND campaign_id = ? AND playerid = ? FOR UPDATE"
            );
            $sStmt->bind_param('iii', $shipId, $campaignId, $userid);
            $sStmt->execute();
            $sRow = $sStmt->get_result()->fetch_assoc();
            $sStmt->close();
            if (!$sRow || $sRow['status'] !== 'IN_BUILD') {
                throw new Exception('Build order not found or already completed.');
            }
            $refund = (int)$sRow['point_cost'];

            $del = $this->conn->prepare("DELETE FROM campaign_ship WHERE id = ?");
            $del->bind_param('i', $shipId);
            $del->execute();
            $del->close();

            $uStmt = $this->conn->prepare(
                "UPDATE campaign_player SET treasury = treasury + ? WHERE campaign_id = ? AND playerid = ?"
            );
            $uStmt->bind_param('iii', $refund, $campaignId, $userid);
            $uStmt->execute();
            $uStmt->close();

            $pStmt = $this->conn->prepare("SELECT treasury FROM campaign_player WHERE campaign_id = ? AND playerid = ?");
            $pStmt->bind_param('ii', $campaignId, $userid);
            $pStmt->execute();
            $newTreasury = (int)($pStmt->get_result()->fetch_assoc()['treasury'] ?? 0);
            $pStmt->close();

            $this->touchCampaign($campaignId);
            $this->conn->commit();
            return ['refunded' => $refund, 'treasury' => $newTreasury];
        } catch (Throwable $e) {
            $this->conn->rollback();
            throw $e;
        }
    }


    /**
     * Queue construction of a facility/structure in an owned system during the Orders phase.
     */
    public function queueFacilityBuild(
        int $campaignId,
        int $userid,
        int $systemId,
        string $buildingType,
        string $name = '',
        ?string $planetLabel = null
    ): array {
        $campStmt = $this->conn->prepare("SELECT phase FROM campaign WHERE id = ?");
        $campStmt->bind_param('i', $campaignId);
        $campStmt->execute();
        $camp = $campStmt->get_result()->fetch_assoc();
        $campStmt->close();

        if (!$camp || $camp['phase'] !== CampaignPhases::ORDERS) {
            throw new Exception('Facilities can only be queued for construction during the Orders phase.');
        }

        $typeKey = strtolower(trim($buildingType));
        if (!isset(self::FACILITY_CATALOG[$typeKey])) {
            throw new Exception('Unknown facility type.');
        }
        $def = self::FACILITY_CATALOG[$typeKey];

        // Verify system ownership (match local_system_id first, with PK fallback)
        $sysStmt = $this->conn->prepare(
            "SELECT local_system_id, name, planets, habitable_planets, asteroid_belts, bodies_json
             FROM campaign_system
             WHERE campaign_id = ? AND owner_playerid = ? AND (local_system_id = ? OR id = ?)
             ORDER BY (local_system_id = ?) DESC LIMIT 1"
        );
        $sysStmt->bind_param('iiiii', $campaignId, $userid, $systemId, $systemId, $systemId);
        $sysStmt->execute();
        $sysRow = $sysStmt->get_result()->fetch_assoc();
        $sysStmt->close();
        if (!$sysRow) {
            throw new Exception('You do not own this star system.');
        }
        $localSystemId = (int)$sysRow['local_system_id'];

        // Validate orbital placement location (planet or asteroid belt) against Colony / Outpost rules
        $locations = $this->getSystemLocations($sysRow);
        $locByLower = [];
        foreach ($locations as $loc) {
            $locByLower[strtolower($loc['name'])] = $loc;
        }

        $requestedPlanet = $planetLabel !== null ? trim($planetLabel) : '';
        if ($requestedPlanet === '') {
            throw new Exception('Please select a planet or asteroid belt location for this structure.');
        }
        $reqKey = strtolower($requestedPlanet);
        if (!isset($locByLower[$reqKey])) {
            throw new Exception('Selected location "' . $requestedPlanet . '" was not found in ' . $sysRow['name'] . '.');
        }
        $targetLoc = $locByLower[$reqKey];
        $canonicalPlanet = $targetLoc['name'];

        // Inspect existing buildings at this system for Colony / Outpost eligibility
        $activeColonyLocs = [];
        $anyColonyLocs = [];
        $activeOutpostLocs = [];
        $anyOutpostLocs = [];
        $ebStmt = $this->conn->prepare(
            "SELECT building_type, status, state_json FROM campaign_building
             WHERE campaign_id = ? AND playerid = ? AND local_system_id = ? AND status IN ('ACTIVE', 'IN_BUILD')"
        );
        $ebStmt->bind_param('iii', $campaignId, $userid, $localSystemId);
        $ebStmt->execute();
        $ebRes = $ebStmt->get_result();
        while ($eb = $ebRes->fetch_assoc()) {
            $ebType = strtolower((string)$eb['building_type']);
            $ebSt = json_decode($eb['state_json'] ?? '{}', true);
            $ebPlanet = is_array($ebSt) ? strtolower(trim((string)($ebSt['planet'] ?? ''))) : '';
            if ($ebPlanet === '') continue;
            $isActive = strtoupper((string)$eb['status']) === 'ACTIVE';
            if ($ebType === 'colony') {
                $anyColonyLocs[$ebPlanet] = true;
                if ($isActive) $activeColonyLocs[$ebPlanet] = true;
            } elseif ($ebType === 'outpost') {
                $anyOutpostLocs[$ebPlanet] = true;
                if ($isActive) $activeOutpostLocs[$ebPlanet] = true;
            }
        }
        $ebStmt->close();

        $requires = (string)($def['requires'] ?? 'colony');
        if ($requires === 'any_body') {
            // Outpost: any planet or asteroid belt in an owned system
            if ($targetLoc['kind'] !== 'planet' && $targetLoc['kind'] !== 'asteroid_belt') {
                throw new Exception('Outposts can only be built around planets or asteroid belts.');
            }
            if (isset($anyOutpostLocs[$reqKey])) {
                throw new Exception('An Outpost already exists or is under construction at ' . $canonicalPlanet . '.');
            }
        } elseif ($requires === 'habitable_planet') {
            // Colony: habitable planet in an owned system
            if ($targetLoc['kind'] !== 'planet' || empty($targetLoc['habitable'])) {
                throw new Exception('Colonies can only be established on habitable planets.');
            }
            if (isset($anyColonyLocs[$reqKey])) {
                throw new Exception('A Colony already exists or is under construction on ' . $canonicalPlanet . '.');
            }
        } elseif ($requires === 'colony_or_outpost') {
            // Mining Station: allowed at any active Colony or active Outpost
            if (!isset($activeColonyLocs[$reqKey]) && !isset($activeOutpostLocs[$reqKey])) {
                throw new Exception('Mining Stations can only be built in orbit around an active Colony or Outpost.');
            }
        } else {
            // Colony orbital structures: require an active Colony on that planet
            if ($targetLoc['kind'] !== 'planet' || !isset($activeColonyLocs[$reqKey])) {
                throw new Exception($def['label'] . ' can only be built in orbit around a planet with an active Colony.');
            }
        }

        $cleanName = trim($name);
        if ($cleanName === '') {
            $cleanName = $canonicalPlanet . ' ' . $def['label'];
        }
        if (strlen($cleanName) > 100) $cleanName = substr($cleanName, 0, 100);

        $cost = (int)$def['cost'];
        $turns = max(1, (int)$def['turns']);
        $fvPhpclass = (string)$def['fvPhpclass'];

        $stateArr = [
            'turnsRemaining' => $turns,
            'cost' => $cost,
            'planet' => $canonicalPlanet,
            'locationKind' => $targetLoc['kind'],
        ];
        if ($typeKey === 'outpost') {
            $stateArr['sensorRange'] = self::SENSOR_RULES['outpostRange'];
        } elseif ($typeKey === 'sensor_station') {
            $stateArr['sensorRange'] = self::SENSOR_RULES['sensorStationRange'];
        }
        $stateJson = json_encode($stateArr, JSON_UNESCAPED_UNICODE);

        $this->conn->begin_transaction();
        try {
            $pStmt = $this->conn->prepare(
                "SELECT treasury FROM campaign_player WHERE campaign_id = ? AND playerid = ? AND invite_status = 'JOINED' FOR UPDATE"
            );
            $pStmt->bind_param('ii', $campaignId, $userid);
            $pStmt->execute();
            $pRow = $pStmt->get_result()->fetch_assoc();
            $pStmt->close();
            if (!$pRow) {
                throw new Exception('You are not a joined player in this campaign.');
            }
            $treasury = (int)$pRow['treasury'];
            if ($treasury < $cost) {
                throw new Exception("Insufficient treasury ({$treasury} pts available, {$cost} pts required).");
            }

            $newTreasury = $treasury - $cost;
            $uStmt = $this->conn->prepare(
                "UPDATE campaign_player SET treasury = ? WHERE campaign_id = ? AND playerid = ?"
            );
            $uStmt->bind_param('iii', $newTreasury, $campaignId, $userid);
            $uStmt->execute();
            $uStmt->close();

            $now = time();
            $ins = $this->conn->prepare(
                "INSERT INTO campaign_building
                    (campaign_id, playerid, local_system_id, building_type, fv_phpclass, name, hull_percent, in_supply, status, hex_col, hex_row, state_json, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, 100, 1, 'IN_BUILD', NULL, NULL, ?, ?)"
            );
            $ins->bind_param('iiissssi', $campaignId, $userid, $localSystemId, $typeKey, $fvPhpclass, $cleanName, $stateJson, $now);
            $ins->execute();
            $buildingId = (int)$this->conn->insert_id;
            $ins->close();

            $this->touchCampaign($campaignId);
            $this->conn->commit();
            return ['buildingId' => $buildingId, 'turnsRemaining' => $turns, 'treasury' => $newTreasury];
        } catch (Throwable $e) {
            $this->conn->rollback();
            throw $e;
        }
    }

    /**
     * Cancel an IN_BUILD facility order and refund its cost during the Orders phase.
     */
    public function cancelFacilityBuild(int $campaignId, int $userid, int $buildingId): array
    {
        $campStmt = $this->conn->prepare("SELECT phase FROM campaign WHERE id = ?");
        $campStmt->bind_param('i', $campaignId);
        $campStmt->execute();
        $camp = $campStmt->get_result()->fetch_assoc();
        $campStmt->close();

        if (!$camp || $camp['phase'] !== CampaignPhases::ORDERS) {
            throw new Exception('Facility build orders can only be cancelled during the Orders phase.');
        }

        $this->conn->begin_transaction();
        try {
            $bStmt = $this->conn->prepare(
                "SELECT id, building_type, status, state_json FROM campaign_building WHERE id = ? AND campaign_id = ? AND playerid = ? FOR UPDATE"
            );
            $bStmt->bind_param('iii', $buildingId, $campaignId, $userid);
            $bStmt->execute();
            $bRow = $bStmt->get_result()->fetch_assoc();
            $bStmt->close();
            if (!$bRow || $bRow['status'] !== 'IN_BUILD') {
                throw new Exception('Facility build order not found or already active.');
            }
            $st = json_decode($bRow['state_json'] ?? '{}', true);
            $fallbackCost = self::FACILITY_CATALOG[$bRow['building_type']]['cost'] ?? 0;
            $refund = (int)(is_array($st) && isset($st['cost']) ? $st['cost'] : $fallbackCost);

            $del = $this->conn->prepare("DELETE FROM campaign_building WHERE id = ?");
            $del->bind_param('i', $buildingId);
            $del->execute();
            $del->close();

            $uStmt = $this->conn->prepare(
                "UPDATE campaign_player SET treasury = treasury + ? WHERE campaign_id = ? AND playerid = ?"
            );
            $uStmt->bind_param('iii', $refund, $campaignId, $userid);
            $uStmt->execute();
            $uStmt->close();

            $pStmt = $this->conn->prepare("SELECT treasury FROM campaign_player WHERE campaign_id = ? AND playerid = ?");
            $pStmt->bind_param('ii', $campaignId, $userid);
            $pStmt->execute();
            $newTreasury = (int)($pStmt->get_result()->fetch_assoc()['treasury'] ?? 0);
            $pStmt->close();

            $this->touchCampaign($campaignId);
            $this->conn->commit();
            return ['refunded' => $refund, 'treasury' => $newTreasury];
        } catch (Throwable $e) {
            $this->conn->rollback();
            throw $e;
        }
    }

    /**
     * Computes cumulative detection probability (0-100%) across a sequence of route legs.
     *
     * @param array<int, array<string, mixed>> $waypoints
     */
    public static function computeCumulativeDetectionChance(array $waypoints): int
    {
        $undetectedProb = 1.0;
        foreach ($waypoints as $leg) {
            $c = max(0, min(100, (int)($leg['detectionChance'] ?? 0)));
            $undetectedProb *= (1.0 - ($c / 100.0));
        }
        return (int)round((1.0 - $undetectedProb) * 100.0);
    }

    /**
     * Evaluates a single direct 1-turn movement hop between two systems.
     *
     * @return array{routeType:string, distanceUnits:float, detectionChance:int}|null
     */
    private function evaluateSingleMoveHop(
        array $fromSys,
        array $toSys,
        bool $hasJumpDrive,
        bool $fromHasGate,
        bool $toHasGate,
        float $gridStep,
        string $mode = 'FASTEST'
    ): ?array {
        $du = hypot($toSys['x'] - $fromSys['x'], $toSys['y'] - $fromSys['y']) / $gridStep;
        $toHasBeacon = true;
        if ($hasJumpDrive && $toHasBeacon && $du <= 1.0 + 1e-6) {
            return ['routeType' => 'HSB_1', 'distanceUnits' => round($du, 2), 'detectionChance' => 0, 'turns' => 1];
        }
        if ($hasJumpDrive && $toHasBeacon && $du <= 2.0 + 1e-6) {
            if ($mode === 'STEALTH') {
                // Run Silent: max speed is 1u/turn, so a 1u-2u jump takes 2 turns at 0% detection
                return [
                    'routeType' => 'HSB_SILENT_2',
                    'distanceUnits' => round($du, 2),
                    'detectionChance' => 0,
                    'turns' => 2,
                ];
            }
            return [
                'routeType' => 'HSB_2',
                'distanceUnits' => round($du, 2),
                'detectionChance' => self::computeHsb2DetectionChance($du),
                'turns' => 1,
            ];
        }
        if ($fromHasGate && $toHasGate && $du <= 3.0 + 1e-6) {
            return ['routeType' => 'GATE', 'distanceUnits' => round($du, 2), 'detectionChance' => 100, 'turns' => 1];
        }
        return null;
    }

    /**
     * Multi-turn Dijkstra pathfinder across star systems.
     * - pathMode = 'STEALTH' (Run Silent): maximizes 1u HSB stealth hops (0% detection), avoiding 2u HSB and Jump Gates unless required.
     * - pathMode = 'FASTEST' (Flank Speed): minimizes total turns (ETA) using Jump Gates (up to 3u/turn), 2u HSB, and 1u HSB.
     *
     * @return array{pathMode:string, fromSystemId:int, toSystemId:int, etaTurns:int, totalDistanceUnits:float, overallDetectionChance:int, waypoints:array<int, array<string, mixed>>}
     */
    private function computeFleetRoute(
        array $sysInfo,
        array $gatedSysIds,
        int $fromSystemId,
        int $toSystemId,
        bool $hasJumpDrive,
        float $gridStep,
        string $pathMode
    ): array {
        $mode = strtoupper(trim($pathMode));
        if ($mode !== 'STEALTH' && $mode !== 'FASTEST') {
            $mode = 'FASTEST';
        }

        if (!isset($sysInfo[$fromSystemId]) || !isset($sysInfo[$toSystemId])) {
            throw new Exception('Destination star system not found.');
        }

        // Build adjacency list of valid movement hops
        $sysIds = array_keys($sysInfo);
        $adj = [];
        foreach ($sysIds as $aId) {
            $aSys = $sysInfo[$aId];
            $aGate = isset($gatedSysIds[$aId]);
            foreach ($sysIds as $bId) {
                if ($aId === $bId) continue;
                $bSys = $sysInfo[$bId];
                $bGate = isset($gatedSysIds[$bId]);
                $hop = $this->evaluateSingleMoveHop($aSys, $bSys, $hasJumpDrive, $aGate, $bGate, $gridStep, $mode);
                if ($hop !== null) {
                    $adj[$aId][] = [
                        'to' => $bId,
                        'routeType' => $hop['routeType'],
                        'distanceUnits' => $hop['distanceUnits'],
                        'detectionChance' => $hop['detectionChance'],
                        'turns' => (int)($hop['turns'] ?? 1),
                    ];
                }
            }
        }

        // Dijkstra with mode-specific cost function
        $bestCost = [$fromSystemId => 0.0];
        $prev = [];
        $visited = [];
        $queue = [['id' => $fromSystemId, 'cost' => 0.0]];

        while (!empty($queue)) {
            usort($queue, fn($x, $y) => $x['cost'] <=> $y['cost']);
            $cur = array_shift($queue);
            $u = $cur['id'];
            if (isset($visited[$u])) continue;
            $visited[$u] = true;
            if ($u === $toSystemId) break;

            foreach ($adj[$u] ?? [] as $edge) {
                $v = $edge['to'];
                if (isset($visited[$v])) continue;
                $legTurns = max(1, (int)($edge['turns'] ?? 1));
                if ($mode === 'STEALTH') {
                    // Minimize exact cumulative detection probability: sum of -ln(1 - p), then total turns (1u/turn max), then distance
                    $det = (int)$edge['detectionChance'];
                    if ($edge['routeType'] === 'HSB_1') {
                        $w = (float)$legTurns + $edge['distanceUnits'] * 0.01;
                    } elseif ($edge['routeType'] === 'HSB_SILENT_2' || $det <= 0) {
                        $w = (float)$legTurns + 0.05 + $edge['distanceUnits'] * 0.01;
                    } elseif ($det >= 100) {
                        $w = 100000.0 + (float)$legTurns + $edge['distanceUnits'] * 0.01;
                    } else {
                        $w = (-log(1.0 - ($det / 100.0)) * 1000.0) + (float)$legTurns + $edge['distanceUnits'] * 0.01;
                    }
                } else {
                    // FASTEST (Flank Speed): quickest route (fewest turns, then shortest distance) regardless of exposure
                    $w = 1000.0 * (float)$legTurns + $edge['distanceUnits'] * 0.01;
                }
                $nc = $cur['cost'] + $w;
                if (!isset($bestCost[$v]) || $nc < $bestCost[$v]) {
                    $bestCost[$v] = $nc;
                    $prev[$v] = ['from' => $u, 'edge' => $edge];
                    $queue[] = ['id' => $v, 'cost' => $nc];
                }
            }
        }

        if (!isset($prev[$toSystemId])) {
            if (!$hasJumpDrive) {
                throw new Exception('This fleet has no jump-capable ship and no Jump Gate path (<= 3u per hop) reaches that system.');
            }
            throw new Exception('No valid path exists to that star system (all hops require <= 2u HSB or <= 3u Jump Gate).');
        }

        // Reconstruct waypoints in order
        $legs = [];
        $node = $toSystemId;
        while ($node !== $fromSystemId && isset($prev[$node])) {
            $step = $prev[$node];
            $fromId = $step['from'];
            $edge = $step['edge'];
            $legTurns = max(1, (int)($edge['turns'] ?? 1));
            $legs[] = [
                'fromSystemId' => $fromId,
                'toSystemId' => $node,
                'fromName' => $sysInfo[$fromId]['name'],
                'toName' => $sysInfo[$node]['name'],
                'routeType' => $edge['routeType'],
                'distanceUnits' => $edge['distanceUnits'],
                'detectionChance' => $edge['detectionChance'],
                'turns' => $legTurns,
                'turnsRemaining' => $legTurns,
            ];
            $node = $fromId;
        }
        $legs = array_reverse($legs);

        $totalDist = 0.0;
        $cumTurns = 0;
        foreach ($legs as &$leg) {
            $cumTurns += max(1, (int)($leg['turns'] ?? 1));
            $leg['turn'] = $cumTurns;
            $totalDist += (float)$leg['distanceUnits'];
        }
        unset($leg);

        return [
            'pathMode' => $mode,
            'fromSystemId' => $fromSystemId,
            'toSystemId' => $toSystemId,
            'etaTurns' => $cumTurns,
            'totalDistanceUnits' => round($totalDist, 2),
            'overallDetectionChance' => self::computeCumulativeDetectionChance($legs),
            'waypoints' => $legs,
        ];
    }

    /**
     * Queue a fleet movement order during the Orders phase (single-hop or multi-turn pathfinding).
     * - pathMode 'STEALTH' (Run Silent): prefers as many 1u stealth HSB jumps as possible.
     * - pathMode 'FASTEST' (Flank Speed): minimizes total turns using Jump Gates (3u), 2u HSB, and 1u HSB.
     * - Fleets without a jump-capable ship can only traverse Jump Gate hops (<= 3u).
     */
    public function orderFleetMove(int $campaignId, int $userid, int $fleetId, int $toSystemId, string $pathMode = ''): array
    {
        $campStmt = $this->conn->prepare("SELECT phase, current_turn, map_width FROM campaign WHERE id = ?");
        $campStmt->bind_param('i', $campaignId);
        $campStmt->execute();
        $camp = $campStmt->get_result()->fetch_assoc();
        $campStmt->close();

        if (!$camp || $camp['phase'] !== CampaignPhases::ORDERS) {
            throw new Exception('Fleet movement orders can only be issued during the Orders phase.');
        }

        $turn = max(1, (int)$camp['current_turn']);
        $mapW = (int)($camp['map_width'] ?? 12);
        $gridStep = $mapW > 50 ? 10.0 : ($mapW > 25 ? 5.0 : 1.0);

        $fStmt = $this->conn->prepare(
            "SELECT id, local_system_id, stance FROM campaign_fleet WHERE id = ? AND campaign_id = ? AND playerid = ? LIMIT 1"
        );
        $fStmt->bind_param('iii', $fleetId, $campaignId, $userid);
        $fStmt->execute();
        $fRow = $fStmt->get_result()->fetch_assoc();
        $fStmt->close();
        if (!$fRow) {
            throw new Exception('Fleet not found or not owned by you.');
        }

        // Default routing mode from fleet stance when not explicitly overridden:
        // EXPLORATION (Flank Speed) -> FASTEST (quickest route regardless of exposure)
        // FAST_MOVE (Run Quiet)     -> STEALTH (prefer 1u stealth jumps)
        if (trim($pathMode) === '') {
            $fleetStance = strtoupper(trim((string)($fRow['stance'] ?? 'COMBAT_READY')));
            $pathMode = ($fleetStance === 'FAST_MOVE') ? 'STEALTH' : 'FASTEST';
        }

        $fleetStanceNow = strtoupper(trim((string)($fRow['stance'] ?? 'COMBAT_READY')));
        if ($fleetStanceNow === 'SYSTEM_DEFENSE') {
            throw new Exception('System Defense Fleets cannot leave their assigned star system.');
        }

        $fromSystemId = (int)$fRow['local_system_id'];
        if ($toSystemId <= 0 || $toSystemId === $fromSystemId) {
            throw new Exception('Please choose a different destination star system.');
        }

        // Load ships in this fleet to check jump capability
        $shStmt = $this->conn->prepare(
            "SELECT phpclass, ship_class, point_cost, status, state_json FROM campaign_ship WHERE campaign_id = ? AND fleet_id = ?"
        );
        $shStmt->bind_param('ii', $campaignId, $fleetId);
        $shStmt->execute();
        $shRes = $shStmt->get_result();
        $shipCount = 0;
        $hasJumpDrive = false;
        while ($sr = $shRes->fetch_assoc()) {
            if (strtoupper((string)$sr['status']) === 'DESTROYED') continue;
            $shipCount++;
            $shipArr = [
                'phpclass' => $sr['phpclass'],
                'shipClass' => $sr['ship_class'],
                'pointCost' => (int)$sr['point_cost'],
                'state' => json_decode($sr['state_json'] ?? '{}', true) ?: [],
            ];
            if ($this->isShipJumpCapable($shipArr)) {
                $hasJumpDrive = true;
            }
        }
        $shStmt->close();
        if ($shipCount === 0) {
            throw new Exception('Cannot move an empty fleet.');
        }

        // Load systems & jump gates
        $sysInfo = [];
        $gatedSysIds = [];
        $sStmt = $this->conn->prepare("SELECT local_system_id, name, x, y, is_homeworld FROM campaign_system WHERE campaign_id = ?");
        $sStmt->bind_param('i', $campaignId);
        $sStmt->execute();
        $sRes = $sStmt->get_result();
        while ($row = $sRes->fetch_assoc()) {
            $sid = (int)$row['local_system_id'];
            $sysInfo[$sid] = [
                'id' => $sid,
                'name' => (string)$row['name'],
                'x' => (float)$row['x'],
                'y' => (float)$row['y'],
            ];
            if ((int)$row['is_homeworld'] === 1) {
                $gatedSysIds[$sid] = true;
            }
        }
        $sStmt->close();

        $gStmt = $this->conn->prepare("SELECT from_system_id, to_system_id FROM campaign_jump_gate WHERE campaign_id = ?");
        $gStmt->bind_param('i', $campaignId);
        $gStmt->execute();
        $gRes = $gStmt->get_result();
        while ($g = $gRes->fetch_assoc()) {
            $gatedSysIds[(int)$g['from_system_id']] = true;
            $gatedSysIds[(int)$g['to_system_id']] = true;
        }
        $gStmt->close();

        $route = $this->computeFleetRoute($sysInfo, $gatedSysIds, $fromSystemId, $toSystemId, $hasJumpDrive, $gridStep, $pathMode);
        $firstLeg = $route['waypoints'][0];

        $payloadArr = [
            'fleetId' => $fleetId,
            'fromSystemId' => $fromSystemId,
            'toSystemId' => $toSystemId,
            'nextSystemId' => (int)$firstLeg['toSystemId'],
            'pathMode' => $route['pathMode'],
            'routeType' => $firstLeg['routeType'],
            'distanceUnits' => $firstLeg['distanceUnits'],
            'totalDistanceUnits' => $route['totalDistanceUnits'],
            'detectionChance' => $firstLeg['detectionChance'],
            'overallDetectionChance' => $route['overallDetectionChance'],
            'etaTurns' => $route['etaTurns'],
            'waypoints' => $route['waypoints'],
        ];
        $payload = json_encode($payloadArr, JSON_UNESCAPED_UNICODE);
        $now = time();

        $this->conn->begin_transaction();
        try {
            // Replace any existing pending MOVE_FLEET order for this fleet
            $oldStmt = $this->conn->prepare(
                "SELECT id, payload_json FROM campaign_order
                 WHERE campaign_id = ? AND playerid = ? AND order_type = 'MOVE_FLEET' AND status = 'PENDING'"
            );
            $oldStmt->bind_param('ii', $campaignId, $userid);
            $oldStmt->execute();
            $oldRes = $oldStmt->get_result();
            $toDel = [];
            while ($or = $oldRes->fetch_assoc()) {
                $op = json_decode($or['payload_json'] ?? '{}', true);
                if (is_array($op) && (int)($op['fleetId'] ?? 0) === $fleetId) {
                    if (!empty($op['locked'])) {
                        $oldStmt->close();
                        throw new Exception('This fleet is locked into a Retreat movement order for this turn.');
                    }
                    $toDel[] = (int)$or['id'];
                }
            }
            $oldStmt->close();
            foreach ($toDel as $oid) {
                $dStmt = $this->conn->prepare("DELETE FROM campaign_order WHERE id = ?");
                $dStmt->bind_param('i', $oid);
                $dStmt->execute();
                $dStmt->close();
            }

            $ins = $this->conn->prepare(
                "INSERT INTO campaign_order (campaign_id, playerid, turn, order_type, payload_json, status, created_at)
                 VALUES (?, ?, ?, 'MOVE_FLEET', ?, 'PENDING', ?)"
            );
            $ins->bind_param('iiisi', $campaignId, $userid, $turn, $payload, $now);
            $ins->execute();
            $orderId = (int)$this->conn->insert_id;
            $ins->close();

            $this->touchCampaign($campaignId);
            $this->conn->commit();
            return array_merge(['orderId' => $orderId], $payloadArr);
        } catch (Throwable $e) {
            $this->conn->rollback();
            throw $e;
        }
    }

    /**
     * Cancel a pending MOVE_FLEET order during the Orders phase.
     */
    public function cancelFleetMove(int $campaignId, int $userid, int $fleetId): bool
    {
        $campStmt = $this->conn->prepare("SELECT phase FROM campaign WHERE id = ?");
        $campStmt->bind_param('i', $campaignId);
        $campStmt->execute();
        $camp = $campStmt->get_result()->fetch_assoc();
        $campStmt->close();

        if (!$camp || $camp['phase'] !== CampaignPhases::ORDERS) {
            throw new Exception('Fleet movement orders can only be cancelled during the Orders phase.');
        }

        $stmt = $this->conn->prepare(
            "SELECT id, payload_json FROM campaign_order
             WHERE campaign_id = ? AND playerid = ? AND order_type = 'MOVE_FLEET' AND status = 'PENDING'"
        );
        $stmt->bind_param('ii', $campaignId, $userid);
        $stmt->execute();
        $res = $stmt->get_result();
        $deleted = false;
        $ids = [];
        while ($r = $res->fetch_assoc()) {
            $p = json_decode($r['payload_json'] ?? '{}', true);
            if (is_array($p) && (int)($p['fleetId'] ?? 0) === $fleetId) {
                if (!empty($p['locked'])) {
                    $stmt->close();
                    throw new Exception('Cannot cancel a locked Retreat movement order.');
                }
                $ids[] = (int)$r['id'];
            }
        }
        $stmt->close();

        foreach ($ids as $oid) {
            $del = $this->conn->prepare("DELETE FROM campaign_order WHERE id = ?");
            $del->bind_param('i', $oid);
            $del->execute();
            $del->close();
            $deleted = true;
        }
        if ($deleted) {
            $this->touchCampaign($campaignId);
        }
        return $deleted;
    }

    /**
     * Execute all PENDING MOVE_FLEET orders during ProcessOrdersPhase.
     */
    public function processPendingOrders(int $campaignId): int
    {
        $stmt = $this->conn->prepare(
            "SELECT id, playerid, payload_json FROM campaign_order
             WHERE campaign_id = ? AND order_type = 'MOVE_FLEET' AND status = 'PENDING'
             ORDER BY id ASC"
        );
        if (!$stmt) return 0;
        $stmt->bind_param('i', $campaignId);
        $stmt->execute();
        $res = $stmt->get_result();
        $orders = [];
        while ($row = $res->fetch_assoc()) {
            $orders[] = $row;
        }
        $stmt->close();

        if (empty($orders)) return 0;

        // Preload system names, fleet names, and player factions for movement alert messages
        $sysNames = [];
        $snStmt = $this->conn->prepare("SELECT local_system_id, name FROM campaign_system WHERE campaign_id = ?");
        if ($snStmt) {
            $snStmt->bind_param('i', $campaignId);
            $snStmt->execute();
            $snRes = $snStmt->get_result();
            while ($sr = $snRes->fetch_assoc()) {
                $sysNames[(int)$sr['local_system_id']] = (string)$sr['name'];
            }
            $snStmt->close();
        }

        $fleetNames = [];
        $fnStmt = $this->conn->prepare("SELECT id, name FROM campaign_fleet WHERE campaign_id = ?");
        if ($fnStmt) {
            $fnStmt->bind_param('i', $campaignId);
            $fnStmt->execute();
            $fnRes = $fnStmt->get_result();
            while ($fr = $fnRes->fetch_assoc()) {
                $fleetNames[(int)$fr['id']] = (string)$fr['name'];
            }
            $fnStmt->close();
        }

        $factionsByPlayer = [];
        $fpStmt = $this->conn->prepare("SELECT playerid, faction FROM campaign_player WHERE campaign_id = ? AND playerid IS NOT NULL");
        if ($fpStmt) {
            $fpStmt->bind_param('i', $campaignId);
            $fpStmt->execute();
            $fpRes = $fpStmt->get_result();
            while ($pr = $fpRes->fetch_assoc()) {
                $factionsByPlayer[(int)$pr['playerid']] = (string)($pr['faction'] ?: 'Unknown');
            }
            $fpStmt->close();
        }

        $executed = 0;
        foreach ($orders as $ord) {
            $oid = (int)$ord['id'];
            $pid = (int)$ord['playerid'];
            $pl = json_decode($ord['payload_json'] ?? '{}', true);
            if (!is_array($pl)) $pl = [];
            $fid = (int)($pl['fleetId'] ?? 0);

            $waypoints = is_array($pl['waypoints'] ?? null) ? $pl['waypoints'] : [];
            $activeLeg = count($waypoints) > 0 ? $waypoints[0] : null;

            $fromSys = $activeLeg ? (int)($activeLeg['fromSystemId'] ?? 0) : (int)($pl['fromSystemId'] ?? 0);
            $stepToSys = $activeLeg ? (int)($activeLeg['toSystemId'] ?? 0) : (int)($pl['toSystemId'] ?? 0);
            $routeType = strtoupper((string)($activeLeg ? ($activeLeg['routeType'] ?? '') : ($pl['routeType'] ?? '')));
            $distU = (float)($activeLeg ? ($activeLeg['distanceUnits'] ?? 0.0) : ($pl['distanceUnits'] ?? 0.0));
            $legChance = $activeLeg && isset($activeLeg['detectionChance'])
                ? (int)$activeLeg['detectionChance']
                : (isset($pl['detectionChance']) ? (int)$pl['detectionChance'] : null);

            $detected = false;
            $detectionRoll = null;
            $legTurnsLeft = $activeLeg
                ? max(1, (int)($activeLeg['turnsRemaining'] ?? ($activeLeg['turns'] ?? 1)))
                : 1;

            if ($fid > 0 && $stepToSys > 0) {
                if ($legTurnsLeft > 1) {
                    // Multi-turn silent jump (e.g. 1u-2u jump at 1u/turn): advance 1 turn in transit, arrive next turn
                    $waypoints[0]['turnsRemaining'] = $legTurnsLeft - 1;
                    $cum = 0;
                    foreach ($waypoints as &$wLeg) {
                        $tRem = max(1, (int)($wLeg['turnsRemaining'] ?? ($wLeg['turns'] ?? 1)));
                        $cum += $tRem;
                        $wLeg['turn'] = $cum;
                    }
                    unset($wLeg);
                    $pl['etaTurns'] = $cum;
                    $pl['waypoints'] = $waypoints;
                    $pl['inTransit'] = true;
                    $updatedPayload = json_encode($pl, JSON_UNESCAPED_UNICODE);
                    $uO = $this->conn->prepare("UPDATE campaign_order SET status = 'PENDING', payload_json = ? WHERE id = ?");
                    $uO->bind_param('si', $updatedPayload, $oid);
                    $uO->execute();
                    $uO->close();
                    $executed++;
                    continue;
                }

                $uF = $this->conn->prepare(
                    "UPDATE campaign_fleet SET local_system_id = ? WHERE id = ? AND campaign_id = ? AND playerid = ?"
                );
                $uF->bind_param('iiii', $stepToSys, $fid, $campaignId, $pid);
                $uF->execute();
                $uF->close();

                $uS = $this->conn->prepare(
                    "UPDATE campaign_ship SET local_system_id = ? WHERE fleet_id = ? AND campaign_id = ? AND playerid = ?"
                );
                $uS->bind_param('iiii', $stepToSys, $fid, $campaignId, $pid);
                $uS->execute();
                $uS->close();
                $executed++;

                $faction = $factionsByPlayer[$pid] ?? 'Unknown';
                $fName = $fleetNames[$fid] ?? ('Fleet #' . $fid);
                $fromName = $sysNames[$fromSys] ?? ('System #' . $fromSys);
                $toName = $sysNames[$stepToSys] ?? ('System #' . $stepToSys);
                $distFmt = number_format($distU, 2);

                if ($routeType === 'GATE') {
                    // Jump Gate transit always alerts all players
                    $detected = true;
                    $this->logActivity(
                        $campaignId,
                        null,
                        'MOVEMENT_ALERT',
                        "Jump Gate Alert: {$faction} fleet ({$fName}) transited the Jump Gate from {$fromName} to {$toName} ({$distFmt}u)."
                    );
                } elseif ($routeType === 'HSB_2' || ($routeType === 'HSB' && $distU > 1.0 + 1e-6)) {
                    // 2u Hyperspace Beacon jump has a distance-based chance of detection (25%-75%)
                    $chance = $legChance !== null ? $legChance : self::computeHsb2DetectionChance($distU);
                    $chance = max(0, min(100, $chance));
                    $detectionRoll = random_int(1, 100);
                    $detected = ($detectionRoll <= $chance);
                    if ($detected) {
                        $this->logActivity(
                            $campaignId,
                            null,
                            'MOVEMENT_ALERT',
                            "Hyperspace Detection: Long-range jump signature detected from a {$faction} fleet moving {$distFmt}u toward {$toName} ({$chance}% detection risk)."
                        );
                    }
                }
            }

            $pl['lastStepDetected'] = $detected;
            $pl['detected'] = $detected;
            $pl['inTransit'] = false;
            if ($detectionRoll !== null) {
                $pl['detectionRoll'] = $detectionRoll;
            }

            // If multi-turn route has remaining waypoints, advance to next leg and keep order PENDING
            if (count($waypoints) > 1) {
                $remaining = array_slice($waypoints, 1);
                $remDist = 0.0;
                $remTurns = 0;
                foreach ($remaining as &$rLeg) {
                    $tRem = max(1, (int)($rLeg['turnsRemaining'] ?? ($rLeg['turns'] ?? 1)));
                    $remTurns += $tRem;
                    $rLeg['turn'] = $remTurns;
                    $remDist += (float)($rLeg['distanceUnits'] ?? 0.0);
                }
                unset($rLeg);
                $nextLeg = $remaining[0];
                $pl['fromSystemId'] = $stepToSys;
                $pl['nextSystemId'] = (int)$nextLeg['toSystemId'];
                $pl['routeType'] = (string)$nextLeg['routeType'];
                $pl['distanceUnits'] = (float)$nextLeg['distanceUnits'];
                $pl['detectionChance'] = (int)$nextLeg['detectionChance'];
                $pl['totalDistanceUnits'] = round($remDist, 2);
                $pl['overallDetectionChance'] = self::computeCumulativeDetectionChance($remaining);
                $pl['etaTurns'] = $remTurns;
                $pl['waypoints'] = $remaining;
                $nextStatus = 'PENDING';
            } else {
                $pl['etaTurns'] = 0;
                $pl['waypoints'] = [];
                $nextStatus = 'EXECUTED';
            }

            $updatedPayload = json_encode($pl, JSON_UNESCAPED_UNICODE);
            $uO = $this->conn->prepare("UPDATE campaign_order SET status = ?, payload_json = ? WHERE id = ?");
            $uO->bind_param('ssi', $nextStatus, $updatedPayload, $oid);
            $uO->execute();
            $uO->close();
        }
        return $executed;
    }

    public function completeInitialFleet(int $campaignId, int $userid, bool $ready): array
    {
        return $this->submitPhaseReady($campaignId, $userid, $ready);
    }

    /**
     * Marks a player as having clicked End Phase / End Turn for the current interactive phase.
     * Interactive phases NEVER progress until ALL joined players in the campaign are ready.
     * Once all players are ready, automatically runs any subsequent server-side (auto) phases
     * until the next interactive phase is reached.
     */
    public function submitPhaseReady(int $campaignId, int $userid, bool $ready): array
    {
        $campStmt = $this->conn->prepare("SELECT status, phase, current_turn FROM campaign WHERE id = ?");
        $campStmt->bind_param('i', $campaignId);
        $campStmt->execute();
        $camp = $campStmt->get_result()->fetch_assoc();
        $campStmt->close();

        if (!$camp || $camp['status'] !== 'ACTIVE') {
            throw new Exception('Campaign is not active.');
        }

        $currentPhase = (string)$camp['phase'];
        $currentTurn = (int)$camp['current_turn'];

        // In Combat Declaration, require involved players to declare Attack/Retreat on every contested system before locking in
        if ($ready && $currentPhase === CampaignPhases::COMBAT) {
            $contested = $this->getContestedSystems($campaignId, $userid, $currentTurn, $currentPhase);
            foreach ($contested as $cs) {
                if (!empty($cs['myInvolved']) && empty($cs['myChoice'])) {
                    throw new Exception("Please declare Attack or Retreat at {$cs['systemName']} before ending Combat Declaration.");
                }
            }
        }

        // In Combat Resolution, block ending the phase while any active combats remain unresolved
        if ($ready && $currentPhase === CampaignPhases::COMBAT_RESOLUTION) {
            $contested = $this->getContestedSystems($campaignId, $userid, $currentTurn, $currentPhase);
            $activeNames = [];
            foreach ($contested as $cs) {
                if (empty($cs['hasAttack'])) continue;
                $bStatus = !empty($cs['battle']['status']) ? (string)$cs['battle']['status'] : 'PENDING';
                if ($bStatus !== 'RESOLVED') {
                    $activeNames[] = (string)$cs['systemName'];
                }
            }
            if (!empty($activeNames)) {
                throw new Exception('You still have active combats (' . implode(', ', $activeNames) . '). Finish the battle(s) and declare them finished before ending Combat Resolution.');
            }
        }

        $r = $ready ? 1 : 0;
        $submitted = ($currentPhase === CampaignPhases::ORDERS && $ready) ? 1 : 0;

        $upd = $this->conn->prepare(
            "UPDATE campaign_player SET is_ready = ?, turn_submitted = ? WHERE campaign_id = ? AND playerid = ? AND invite_status = 'JOINED'"
        );
        $upd->bind_param('iiii', $r, $submitted, $campaignId, $userid);
        $upd->execute();
        $upd->close();

        $advanced = false;
        $newPhase = $currentPhase;

        if ($ready) {
            $cntStmt = $this->conn->prepare(
                "SELECT COUNT(*) AS total_joined, SUM(CASE WHEN is_ready = 1 THEN 1 ELSE 0 END) AS ready_count
                 FROM campaign_player WHERE campaign_id = ? AND invite_status = 'JOINED'"
            );
            $cntStmt->bind_param('i', $campaignId);
            $cntStmt->execute();
            $row = $cntStmt->get_result()->fetch_assoc();
            $cntStmt->close();

            if ($row && (int)$row['total_joined'] > 0 && (int)$row['ready_count'] >= (int)$row['total_joined']) {
                if ($currentPhase === CampaignPhases::COMBAT) {
                    $this->resolveCombatDeclarations($campaignId, $currentTurn);
                }
                $newPhase = $this->advanceUntilNextInteractivePhase($campaignId, $currentPhase);
                $advanced = true;
            }
        }

        $this->touchCampaign($campaignId);
        return ['advanced' => $advanced, 'phase' => $newPhase];
    }

    /**
     * Resolve a campaign ship's phpclass to a valid autoloadable Fiery Void ship class name.
     * Handles exact matches, stripped alphanumeric variants, and known legacy aliases.
     */
    private static function resolveFvShipPhpClass(string $rawPhpClass, string $shipClass = ''): ?string
    {
        $clean = trim($rawPhpClass);
        if ($clean !== '' && class_exists($clean)) {
            return $clean;
        }
        static $aliases = [
            'nova'           => 'novaalpha',
            'miningfacility' => 'CustomMiningBase',
            'minefield'      => 'proxMineDefender',
        ];
        $key = strtolower(preg_replace('/[^a-z0-9]/i', '', $clean));
        if ($key !== '' && isset($aliases[$key]) && class_exists($aliases[$key])) {
            return $aliases[$key];
        }
        if ($key !== '' && class_exists($key)) {
            return $key;
        }
        $fromLabel = strtolower(preg_replace('/[^a-z0-9]/i', '', trim($shipClass)));
        if ($fromLabel !== '' && class_exists($fromLabel)) {
            return $fromLabel;
        }
        return null;
    }

    /**
     * Create a Fiery Void tactical battle (tac_game) for a contested system in 5. Combat Resolution.
     * - Always enables Simultaneous Movement with 12 initiative categories.
     * - Presets map & terrain from the star system (asteroids, moons, nebula) or randomized terrain.
     * - Seats all 2+ involved players and transfers their fleets as-is (ships, upgrades/enhancements,
     *   existing damage, criticals, and ammo).
     *
     * @return array<string, mixed>
     */
    public function createTacticalBattle(int $campaignId, int $userid, int $systemId, string $terrainMode = 'system'): array
    {
        $mode = strtolower(trim($terrainMode)) === 'random' ? 'random' : 'system';

        $cStmt = $this->conn->prepare("SELECT name, status, phase, current_turn FROM campaign WHERE id = ?");
        $cStmt->bind_param('i', $campaignId);
        $cStmt->execute();
        $camp = $cStmt->get_result()->fetch_assoc();
        $cStmt->close();

        if (!$camp || $camp['status'] !== 'ACTIVE') {
            throw new Exception('Campaign is not active.');
        }
        if ($camp['phase'] !== CampaignPhases::COMBAT_RESOLUTION) {
            throw new Exception('Tactical battles can only be generated during 5. Combat Resolution.');
        }

        $turn = (int)$camp['current_turn'];
        $contested = $this->getContestedSystems($campaignId, null, $turn, CampaignPhases::COMBAT_RESOLUTION);
        $targetSys = null;
        foreach ($contested as $cs) {
            if ((int)$cs['systemId'] === $systemId && !empty($cs['hasAttack'])) {
                $targetSys = $cs;
                break;
            }
        }
        if (!$targetSys) {
            throw new Exception('No active battle is declared for that star system.');
        }
        if (empty($targetSys['allSubmitted'])) {
            throw new Exception('All involved players must lock in their Combat Declarations before creating a tactical battle.');
        }

        // Verify declarations for this turn are locked in (none still PENDING)
        $pendStmt = $this->conn->prepare(
            "SELECT COUNT(*) AS cnt FROM campaign_order
             WHERE campaign_id = ? AND turn = ? AND order_type = 'COMBAT_DECLARE' AND status = 'PENDING'"
        );
        if ($pendStmt) {
            $pendStmt->bind_param('ii', $campaignId, $turn);
            $pendStmt->execute();
            $pendCnt = (int)($pendStmt->get_result()->fetch_assoc()['cnt'] ?? 0);
            $pendStmt->close();
            if ($pendCnt > 0) {
                throw new Exception('All players must lock in their Combat Declarations (End Combat Declaration) before creating a tactical battle.');
            }
        }

        // Return existing battle if already generated for this turn & system
        if (!empty($targetSys['battle']) && !empty($targetSys['battle']['tacGameId'])) {
            return $targetSys['battle'];
        }

        // Load full system terrain properties & ownership
        $sStmt = $this->conn->prepare(
            "SELECT name, owner_playerid, planets, asteroid_belts, nebulae, moons, bodies_json
             FROM campaign_system WHERE campaign_id = ? AND local_system_id = ?"
        );
        $sStmt->bind_param('ii', $campaignId, $systemId);
        $sStmt->execute();
        $sysRow = $sStmt->get_result()->fetch_assoc();
        $sStmt->close();
        if (!$sysRow) {
            throw new Exception('Contested star system not found.');
        }

        $sysOwnerPid = $sysRow['owner_playerid'] !== null ? (int)$sysRow['owner_playerid'] : null;
        $belts = (int)($sysRow['asteroid_belts'] ?? 0);
        $moons = (int)($sysRow['moons'] ?? 0);
        $nebulae = (int)($sysRow['nebulae'] ?? 0);
        $planets = (int)($sysRow['planets'] ?? 0);

        // Determine battle location hex in the 15x9 system hex map:
        // - Owned system: uses the defending owner's fleet hex coordinates in this system
        // - Neutral system: picks a random hex location within the system
        $battleHexCol = null;
        $battleHexRow = null;
        $locationNote = '';

        if ($sysOwnerPid !== null) {
            $dfStmt = $this->conn->prepare(
                "SELECT hex_col, hex_row FROM campaign_fleet
                 WHERE campaign_id = ? AND playerid = ? AND local_system_id = ? AND status = 'ACTIVE'
                 ORDER BY id ASC LIMIT 1"
            );
            $dfStmt->bind_param('iii', $campaignId, $sysOwnerPid, $systemId);
            $dfStmt->execute();
            $dfRow = $dfStmt->get_result()->fetch_assoc();
            $dfStmt->close();
            if ($dfRow && $dfRow['hex_col'] !== null && $dfRow['hex_row'] !== null) {
                $battleHexCol = (int)$dfRow['hex_col'];
                $battleHexRow = (int)$dfRow['hex_row'];
            } else {
                $battleHexCol = 8;
                $battleHexRow = 5;
            }
            $hexCode = sprintf('%02d%02d', $battleHexCol, $battleHexRow);
            $locationNote = "Defender Hex {$hexCode}";
        } else {
            $battleHexCol = random_int(2, 14);
            $battleHexRow = random_int(2, 8);
            $hexCode = sprintf('%02d%02d', $battleHexCol, $battleHexRow);
            $locationNote = "Neutral Random Hex {$hexCode}";
        }

        // Build FV GameRules: Simultaneous Movement (12 categories) + Terrain derived from system hex location
        $rulesArr = [
            'initiativeCategories' => 12,
        ];
        $terrainParts = [$locationNote, '12-Cat Sim Move'];

        // Distance from system center star (8, 5) determines orbital zone (inner planets / asteroid belt / outer moons)
        $distFromStar = hypot($battleHexCol - 8, $battleHexRow - 5);
        $bodies = json_decode((string)($sysRow['bodies_json'] ?? '[]'), true);
        if (!is_array($bodies)) $bodies = [];

        if ($mode === 'random') {
            $astCnt = random_int(0, 3) * 8;
            if ($astCnt > 0) {
                $rulesArr['asteroids'] = $astCnt;
                $terrainParts[] = "{$astCnt} Asteroids";
            }
            $sm = random_int(0, 2);
            $md = random_int(0, 1);
            if ($sm > 0 || $md > 0) {
                $rulesArr['moons'] = ['small' => $sm, 'medium' => $md, 'large' => 0];
                $terrainParts[] = ($sm + $md) . ' Moon(s)';
            }
            if (random_int(1, 5) === 1) {
                $rulesArr['nebula'] = 1;
                $terrainParts[] = 'Nebula';
            }
        } else {
            // Map the exact system hex location to FV terrain features:
            // - Nebula fills the system if present
            if ($nebulae > 0) {
                $rulesArr['nebula'] = 1;
                $terrainParts[] = 'Nebula';
            }
            // - Asteroid belt zone (mid-outer rings, dist 3..6 from star, or system-wide belts)
            if ($belts > 0 && ($distFromStar >= 2.5 || $sysOwnerPid === null)) {
                $astCnt = ($distFromStar >= 3.0 && $distFromStar <= 6.5)
                    ? min(48, max(12, $belts * 12))
                    : min(24, max(6, $belts * 6));
                $rulesArr['asteroids'] = $astCnt;
                $terrainParts[] = "{$astCnt} Asteroids";
            }
            // - Planetary / Moon proximity (inner/mid rings where planets & moons orbit)
            if ($moons > 0 && ($distFromStar <= 5.5 || $planets > 0)) {
                $smallM = min(5, max(1, (int)ceil($moons / 2)));
                $medM = min(4, intdiv($moons, 3));
                $largeM = ($distFromStar <= 3.0 && $moons >= 4) ? 1 : 0;
                $rulesArr['moons'] = ['small' => $smallM, 'medium' => $medM, 'large' => $largeM];
                $terrainParts[] = ($smallM + $medM + $largeM) . ' Moon(s)';
            }
            if (count($terrainParts) === 2) {
                $terrainParts[] = 'Open Space';
            }
        }
        $terrainSummary = implode(' · ', $terrainParts);

        // Load all active ships per involved player in this contested system
        $involvedPids = $targetSys['involvedPlayerIds'];
        $shipsByPlayer = [];
        $pointsByPlayer = [];
        foreach ($involvedPids as $pid) {
            $shipsByPlayer[$pid] = [];
            $pointsByPlayer[$pid] = 0;
        }

        $shStmt = $this->conn->prepare(
            "SELECT s.id, s.playerid, s.fleet_id, s.phpclass, s.ship_class, s.name, s.point_cost,
                    s.hull_percent, s.status, s.state_json
             FROM campaign_ship s
             JOIN campaign_fleet f ON f.id = s.fleet_id AND f.campaign_id = s.campaign_id
             WHERE s.campaign_id = ? AND f.local_system_id = ? AND f.status = 'ACTIVE'
               AND s.status NOT IN ('DESTROYED', 'IN_BUILD')
             ORDER BY s.playerid ASC, s.id ASC"
        );
        $shStmt->bind_param('ii', $campaignId, $systemId);
        $shStmt->execute();
        $shRes = $shStmt->get_result();
        while ($sr = $shRes->fetch_assoc()) {
            $pid = (int)$sr['playerid'];
            if (!isset($shipsByPlayer[$pid])) continue;
            $shipsByPlayer[$pid][] = $sr;
            $pointsByPlayer[$pid] += (int)$sr['point_cost'];
        }
        $shStmt->close();

        // Build FV slot definitions for 2+ players with opposing deployment boxes
        $playerCount = count($involvedPids);
        $gamespace = $playerCount > 2 ? '60x40' : '42x30';
        $deployBoxes = $playerCount > 2
            ? [
                [-24,  0, 8, 24],
                [ 24,  0, 8, 24],
                [  0, 14, 24, 6],
                [  0,-14, 24, 6],
            ]
            : [
                [-16, 0, 8, 20],
                [ 16, 0, 8, 20],
            ];

        $slotsJson = [];
        foreach ($involvedPids as $idx => $pid) {
            $slotNum = $idx + 1;
            $box = $deployBoxes[$idx % count($deployBoxes)];
            $pName = ucfirst(Manager::getPlayerName($pid));
            $slotsJson[] = [
                'id'           => $slotNum,
                'team'         => $slotNum,
                'name'         => $pName . ' Fleet',
                'points'       => max(500, $pointsByPlayer[$pid]),
                'depx'         => $box[0],
                'depy'         => $box[1],
                'deptype'      => 'box',
                'depwidth'     => $box[2],
                'depheight'    => $box[3],
                'depavailable' => 0,
            ];
        }

        $gamename = "[Campaign] {$camp['name']} — {$sysRow['name']} (T{$turn})";
        $description = "Campaign Tactical Battle at {$sysRow['name']} (Campaign #{$campaignId}, Turn {$turn}). {$terrainSummary}.";
        $createPayload = [
            'gamename'    => $gamename,
            'background'  => '14.PlanetsNear.jpg',
            'gamespace'   => $gamespace,
            'description' => $description,
            'rules'       => $rulesArr,
            'slots'       => $slotsJson,
        ];

        $creatorPid = (int)$involvedPids[0];
        $tacGameId = (int)Manager::createGame($creatorPid, json_encode($createPayload, JSON_UNESCAPED_UNICODE));
        if ($tacGameId <= 0) {
            throw new Exception('Failed to create Fiery Void tactical game.');
        }

        // Seat every remaining involved player in their slot
        foreach ($involvedPids as $idx => $pid) {
            if ($idx === 0) continue; // Creator already seated in slot 1 by Manager::createGame
            Manager::takeSlot($pid, $tacGameId, $idx + 1);
        }

        // Transfer every ship as-is (enhancements/upgrades, existing damage, criticals, ammo)
        global $database_host, $database_name, $database_user, $database_password;
        $fvDb = new DBManager($database_host ?? 'mariadb', 3306, $database_name, $database_user, $database_password);
        $shipMap = []; // tacShipId => campaignShipId
        foreach ($involvedPids as $idx => $pid) {
            $slotNum = $idx + 1;
            foreach ($shipsByPlayer[$pid] as $cShip) {
                $rawPhp = trim((string)$cShip['phpclass']);
                $phpclass = self::resolveFvShipPhpClass($rawPhp, (string)($cShip['ship_class'] ?? ''));
                if ($phpclass === null) {
                    if (class_exists('Debug')) {
                        Debug::log("CampaignDB::createTacticalBattle: skipping unknown FV ship phpclass '{$rawPhp}' (ship_class='" . ($cShip['ship_class'] ?? '') . "')");
                    }
                    continue;
                }
                $shipName = (string)$cShip['name'];
                $state = json_decode((string)($cShip['state_json'] ?? '{}'), true);
                if (!is_array($state)) $state = [];

                $fvShip = new $phpclass(0, $pid, $shipName, $slotNum);
                $fvShip->slot = $slotNum;
                $tacShipId = 0;
                try {
                    $tacShipId = (int)$fvDb->submitShip($tacGameId, $fvShip, $pid);
                } catch (Throwable $shipErr) {
                    if (stripos($shipErr->getMessage(), "Unknown column 'reinforcement'") !== false) {
                        // Backward-compatible insert when db/reinforcements.sql has not been applied to B5CGM.tac_ship yet
                        $enhTotal = (int)($fvShip->pointCostEnh + $fvShip->pointCostEnh2 + $fvShip->pointCostSysEnh);
                        $safeName = $shipName !== '' ? $shipName : 'NAMELESS UNIT';
                        $legacyStmt = $this->conn->prepare(
                            "INSERT INTO `B5CGM`.`tac_ship`
                             (playerid, tacgameid, name, phpclass, rolling, rolled, campaignX, campaignY, campaigngameid, slot, enhvalue)
                             VALUES (?, ?, ?, ?, 0, 0, 0, 0, 0, ?, ?)"
                        );
                        if (!$legacyStmt) {
                            throw $shipErr;
                        }
                        $legacyStmt->bind_param('iissii', $pid, $tacGameId, $safeName, $phpclass, $slotNum, $enhTotal);
                        $legacyStmt->execute();
                        $tacShipId = (int)$this->conn->insert_id;
                        $legacyStmt->close();
                    } else {
                        throw $shipErr;
                    }
                }
                if ($tacShipId <= 0) continue;

                $shipMap[(string)$tacShipId] = (int)$cShip['id'];

                // Copy saved upgrades / enhancements
                if (!empty($state['enhancements']) && is_array($state['enhancements'])) {
                    foreach ($state['enhancements'] as $enh) {
                        if (!is_array($enh)) continue;
                        $enhId = (string)($enh['enhid'] ?? $enh[0] ?? '');
                        $numTaken = (int)($enh['numbertaken'] ?? $enh[1] ?? 0);
                        $enhName = (string)($enh['enhname'] ?? $enh[2] ?? '');
                        if ($enhId !== '' && $numTaken > 0) {
                            $fvDb->submitEnhancement($tacGameId, $tacShipId, $enhId, $numTaken, $enhName);
                        }
                    }
                }
                if (!empty($state['customization']) && is_string($state['customization'])) {
                    $fvDb->submitShipCustomization($tacGameId, $tacShipId, $state['customization']);
                }

                // Copy saved raw damage entries (or proportional structure damage if hull_percent < 100)
                if (!empty($state['tacDamage']) && is_array($state['tacDamage'])) {
                    $dmgObjs = [];
                    foreach ($state['tacDamage'] as $dRow) {
                        if (!is_array($dRow)) continue;
                        $dmgObjs[] = new DamageEntry(
                            -1,
                            $tacShipId,
                            $tacGameId,
                            0,
                            (int)($dRow['systemid'] ?? 0),
                            (int)($dRow['damage'] ?? 0),
                            (int)($dRow['armour'] ?? 0),
                            (int)($dRow['shields'] ?? 0),
                            -1,
                            !empty($dRow['destroyed']),
                            false,
                            (string)($dRow['damageclass'] ?? 'CampaignCarryover')
                        );
                    }
                    if (!empty($dmgObjs)) {
                        $fvDb->insertDamage($tacGameId, $dmgObjs);
                    }
                } elseif ((int)$cShip['hull_percent'] < 100) {
                    $structSys = $fvShip->getStructureSystem(0);
                    if ($structSys && isset($structSys->maxhealth) && $structSys->maxhealth > 0) {
                        $missingPct = max(0, min(95, 100 - (int)$cShip['hull_percent']));
                        $dmgAmt = max(1, (int)round($structSys->maxhealth * ($missingPct / 100.0)));
                        $fvDb->insertDamage($tacGameId, [
                            new DamageEntry(-1, $tacShipId, $tacGameId, 0, (int)$structSys->id, $dmgAmt, 0, 0, -1, false, false, 'CampaignCarryover'),
                        ]);
                    }
                }

                // Copy saved criticals
                if (!empty($state['tacCriticals']) && is_array($state['tacCriticals'])) {
                    $critObjs = [];
                    foreach ($state['tacCriticals'] as $cr) {
                        if (!is_array($cr) || empty($cr['phpclass'])) continue;
                        $cCls = (string)$cr['phpclass'];
                        if (!class_exists($cCls)) continue;
                        $critObjs[] = new $cCls(-1, $tacShipId, (int)($cr['systemid'] ?? 0), $cCls, 0, (int)($cr['turnend'] ?? 0), $cr['param'] ?? null);
                    }
                    if (!empty($critObjs)) {
                        $fvDb->submitCriticals($tacGameId, $critObjs, 0);
                    }
                }
            }
        }

        // Advance FV game straight past Buying (LOBBY) into Turn 1 Deployment (ACTIVE)
        // so preloaded campaign fleets + system terrain are immediately on the tactical map!
        $fvGameData = $fvDb->getTacGamedata($creatorPid, $tacGameId);
        if ($fvGameData) {
            SystemData::initSystemData((int)$fvGameData->turn, $tacGameId);
            $buyingPhase = new BuyingGamePhase();
            // Spawns terrain units (asteroids/moons/etc.) for slot 1 without re-inserting ships
            $buyingPhase->process($fvGameData, $fvDb, []);
            foreach ($involvedPids as $idx => $pid) {
                if ($idx === 0) continue;
                $fvDb->updatePlayerStatus($tacGameId, $pid, -2, 0, [$idx + 1]);
            }
            // Places all preloaded ships & terrain onto starting hexes and writes initial movement + systemdata
            $buyingPhase->advance($fvGameData, $fvDb);
            $fvGameData->turn = 1;
            $fvGameData->phase = -1; // Deployment phase
            $fvGameData->status = 'ACTIVE';
            $fvDb->updateGamedata($fvGameData);
        }

        $gameUrl = "game.php?gameid={$tacGameId}";
        $battlePayload = [
            'systemId'          => $systemId,
            'systemName'        => (string)$sysRow['name'],
            'tacGameId'         => $tacGameId,
            'gameUrl'           => $gameUrl,
            'terrainMode'       => $mode,
            'terrainSummary'    => $terrainSummary,
            'involvedPlayerIds' => $involvedPids,
            'shipMap'           => $shipMap,
            'resultSummary'     => null,
        ];
        $now = time();
        $jsonPayload = json_encode($battlePayload, JSON_UNESCAPED_UNICODE);
        $ins = $this->conn->prepare(
            "INSERT INTO campaign_order (campaign_id, playerid, turn, order_type, payload_json, status, created_at)
             VALUES (?, ?, ?, 'TACTICAL_BATTLE', ?, 'PENDING', ?)"
        );
        $ins->bind_param('iiisi', $campaignId, $userid, $turn, $jsonPayload, $now);
        $ins->execute();
        $orderId = (int)$this->conn->insert_id;
        $ins->close();

        $this->logActivity(
            $campaignId,
            $userid,
            'TACTICAL_BATTLE_CREATED',
            "Created Fiery Void Battle #{$tacGameId} at {$sysRow['name']} ({$terrainSummary})."
        );
        $this->touchCampaign($campaignId);

        return [
            'orderId'        => $orderId,
            'status'         => 'PENDING',
            'tacGameId'      => $tacGameId,
            'gameUrl'        => $gameUrl,
            'shipCount'      => count($shipMap),
            'terrainMode'    => $mode,
            'terrainSummary' => $terrainSummary,
            'resultSummary'  => null,
        ];
    }

    /**
     * Automatically generate FV tactical battles for all locked-in battles upon entering 5. Combat Resolution.
     * Errors are logged rather than blocking the phase transition (players can also retry manually).
     */
    public function createTacticalBattlesForTurn(int $campaignId): void
    {
        $cStmt = $this->conn->prepare("SELECT dm_playerid, current_turn, phase FROM campaign WHERE id = ?");
        if (!$cStmt) return;
        $cStmt->bind_param('i', $campaignId);
        $cStmt->execute();
        $camp = $cStmt->get_result()->fetch_assoc();
        $cStmt->close();
        if (!$camp || $camp['phase'] !== CampaignPhases::COMBAT_RESOLUTION) {
            return;
        }

        $dmId = (int)$camp['dm_playerid'];
        $turn = (int)$camp['current_turn'];
        $contested = $this->getContestedSystems($campaignId, null, $turn, CampaignPhases::COMBAT_RESOLUTION);
        foreach ($contested as $cs) {
            if (empty($cs['hasAttack'])) continue;
            if (!empty($cs['battle']) && !empty($cs['battle']['tacGameId'])) continue;
            try {
                $this->createTacticalBattle($campaignId, $dmId, (int)$cs['systemId'], 'system');
            } catch (Throwable $e) {
                if (class_exists('Debug')) {
                    Debug::error($e);
                }
            }
        }
    }

    /**
     * Sync a completed Fiery Void tactical battle back into the campaign:
     * - Updates every campaign ship with surviving hull %, destroyed sections, raw damage/criticals/enhancements,
     *   or marks destroyed ships as DESTROYED.
     * - Forces losing fleet(s) to immediately retreat via Jump Gate or Jump Engine toward their closest owned
     *   enemy-free system; if unable to retreat, the losing fleet is DESTROYED.
     *
     * @return array<string, mixed>
     */
    public function syncTacticalBattleResult(int $campaignId, int $userid, int $systemId): array
    {
        $cStmt = $this->conn->prepare("SELECT status, phase, current_turn FROM campaign WHERE id = ?");
        $cStmt->bind_param('i', $campaignId);
        $cStmt->execute();
        $camp = $cStmt->get_result()->fetch_assoc();
        $cStmt->close();

        if (!$camp || $camp['status'] !== 'ACTIVE') {
            throw new Exception('Campaign is not active.');
        }

        $turn = (int)$camp['current_turn'];
        $bStmt = $this->conn->prepare(
            "SELECT id, status, payload_json FROM campaign_order
             WHERE campaign_id = ? AND turn = ? AND order_type = 'TACTICAL_BATTLE'
             ORDER BY id DESC"
        );
        $bStmt->bind_param('ii', $campaignId, $turn);
        $bStmt->execute();
        $bRes = $bStmt->get_result();
        $battleRow = null;
        $battlePayload = null;
        while ($br = $bRes->fetch_assoc()) {
            $pl = json_decode((string)($br['payload_json'] ?? '{}'), true);
            if (is_array($pl) && (int)($pl['systemId'] ?? 0) === $systemId) {
                $battleRow = $br;
                $battlePayload = $pl;
                break;
            }
        }
        $bStmt->close();

        if (!$battleRow || !$battlePayload) {
            throw new Exception('No Fiery Void tactical battle found for this system.');
        }
        if ($battleRow['status'] === 'RESOLVED' && !empty($battlePayload['resultSummary'])) {
            return $battlePayload['resultSummary'];
        }

        $tacGameId = (int)($battlePayload['tacGameId'] ?? 0);
        if ($tacGameId <= 0) {
            throw new Exception('Invalid Fiery Void game ID linked to this battle.');
        }

        $involvedPids = is_array($battlePayload['involvedPlayerIds'] ?? null) ? array_map('intval', $battlePayload['involvedPlayerIds']) : [];
        if (!empty($involvedPids) && !in_array($userid, $involvedPids, true)) {
            throw new Exception('Only players participating in this combat can declare it finished.');
        }

        global $database_host, $database_name, $database_user, $database_password;
        $fvDb = new DBManager($database_host ?? 'mariadb', 3306, $database_name, $database_user, $database_password);
        $fvGame = $fvDb->getTacGamedata($userid, $tacGameId);
        if (!$fvGame) {
            throw new Exception("Fiery Void game #{$tacGameId} could not be loaded.");
        }
        if (!$fvGame->isGameOver()) {
            throw new Exception("Fiery Void game #{$tacGameId} is still in progress (status: {$fvGame->status}). Finish or surrender the game before declaring combat finished.");
        }

        $shipMap = is_array($battlePayload['shipMap'] ?? null) ? $battlePayload['shipMap'] : [];

        // Identify surrendered players from FV slots
        $surrenderedPids = [];
        foreach ($fvGame->slots as $slot) {
            if (!empty($slot->surrendered) && !empty($slot->playerid)) {
                $surrenderedPids[(int)$slot->playerid] = true;
            }
        }

        $fvShipsById = [];
        foreach ($fvGame->ships as $fvSh) {
            if ($fvSh->isTerrain()) continue;
            $fvShipsById[(int)$fvSh->id] = $fvSh;
        }

        $destroyedCount = 0;
        $damagedCount = 0;
        $survivingCombatPids = [];
        $shipOutcomes = [];

        foreach ($shipMap as $tacShipIdStr => $campShipId) {
            $tacShipId = (int)$tacShipIdStr;
            $campShipId = (int)$campShipId;
            $fvSh = $fvShipsById[$tacShipId] ?? null;
            if (!$fvSh) continue;

            $pid = (int)$fvSh->userid;
            $shipClassLabel = (string)($fvSh->shipClass ?? get_class($fvSh));
            if ($fvSh->isDestroyed()) {
                $destroyedCount++;
                $shipOutcomes[] = [
                    'campaignShipId'    => $campShipId,
                    'playerId'          => $pid,
                    'name'              => (string)$fvSh->name,
                    'shipClass'         => $shipClassLabel,
                    'status'            => 'DESTROYED',
                    'hullPercent'       => 0,
                    'destroyedSections' => [],
                ];
                $uD = $this->conn->prepare("UPDATE campaign_ship SET status = 'DESTROYED', hull_percent = 0 WHERE id = ?");
                $uD->bind_param('i', $campShipId);
                $uD->execute();
                $uD->close();
                continue;
            }

            if (!$fvSh->isPowerless() && !isset($surrenderedPids[$pid])) {
                $survivingCombatPids[$pid] = true;
            }

            // Compute remaining hull % and capture destroyed sections, damaged systems, raw damage, criticals & enhancements
            $totalMaxHp = 0;
            $totalRemHp = 0;
            $destroyedSections = [];
            $damagedSystems = [];
            $rawDamage = [];
            $rawCriticals = [];
            $rawEnhancements = [];

            foreach ($fvSh->systems as $sys) {
                $sysId = (int)$sys->id;
                if ($sys instanceof Structure) {
                    $maxH = max(1, (int)$sys->maxhealth);
                    $remH = max(0, (int)$sys->getRemainingHealth());
                    $totalMaxHp += $maxH;
                    $totalRemHp += $remH;
                    if ($sys->isDestroyed()) {
                        $destroyedSections[] = (int)$sys->location;
                    }
                } elseif ($sys->isDestroyed() || $sys->getRemainingHealth() < $sys->maxhealth) {
                    $damagedSystems[] = $sysId;
                }

                if (!empty($sys->damage) && is_array($sys->damage)) {
                    foreach ($sys->damage as $de) {
                        $rawDamage[] = [
                            'systemid'    => $sysId,
                            'damage'      => (int)($de->damage ?? 0),
                            'armour'      => (int)($de->armour ?? 0),
                            'shields'     => (int)($de->shields ?? 0),
                            'destroyed'   => !empty($de->destroyed),
                            'damageclass' => (string)($de->damageclass ?? 'BattleDamage'),
                        ];
                    }
                }
                if (!empty($sys->criticals) && is_array($sys->criticals)) {
                    foreach ($sys->criticals as $cr) {
                        $rawCriticals[] = [
                            'systemid' => $sysId,
                            'phpclass' => get_class($cr),
                            'turnend'  => (int)($cr->turnend ?? 0),
                            'param'    => $cr->param ?? null,
                        ];
                    }
                }
            }

            if (!empty($fvSh->enhancementOptions) && is_array($fvSh->enhancementOptions)) {
                foreach ($fvSh->enhancementOptions as $eo) {
                    if (is_array($eo) && isset($eo[2]) && (int)$eo[2] > 0) {
                        $rawEnhancements[] = [
                            'enhid'       => (string)($eo[0] ?? ''),
                            'enhname'     => (string)($eo[1] ?? ''),
                            'numbertaken' => (int)$eo[2],
                        ];
                    }
                }
            }

            $hullPct = $totalMaxHp > 0 ? max(1, min(100, (int)round(($totalRemHp / $totalMaxHp) * 100))) : 100;
            $nextStatus = ($hullPct < 100 || !empty($destroyedSections)) ? 'DAMAGED' : 'DEPLOYED';
            if ($nextStatus === 'DAMAGED') {
                $damagedCount++;
            }

            // Merge into existing campaign_ship.state_json
            $stStmt = $this->conn->prepare("SELECT state_json FROM campaign_ship WHERE id = ?");
            $stStmt->bind_param('i', $campShipId);
            $stStmt->execute();
            $curJson = (string)($stStmt->get_result()->fetch_assoc()['state_json'] ?? '{}');
            $stStmt->close();
            $stArr = json_decode($curJson, true);
            if (!is_array($stArr)) $stArr = [];

            $stArr['destroyedSections'] = array_values(array_unique($destroyedSections));
            $stArr['damagedSystems'] = array_values(array_unique($damagedSystems));
            $stArr['tacDamage'] = $rawDamage;
            $stArr['tacCriticals'] = $rawCriticals;
            if (!empty($rawEnhancements)) {
                $stArr['enhancements'] = $rawEnhancements;
            }
            $newJson = json_encode($stArr, JSON_UNESCAPED_UNICODE);

            $uS = $this->conn->prepare("UPDATE campaign_ship SET hull_percent = ?, status = ?, state_json = ? WHERE id = ?");
            $uS->bind_param('issi', $hullPct, $nextStatus, $newJson, $campShipId);
            $uS->execute();
            $uS->close();

            $shipOutcomes[] = [
                'campaignShipId'    => $campShipId,
                'playerId'          => $pid,
                'name'              => (string)$fvSh->name,
                'shipClass'         => $shipClassLabel,
                'status'            => $nextStatus,
                'hullPercent'       => $hullPct,
                'destroyedSections' => array_values(array_unique($destroyedSections)),
            ];
        }

        // Determine winners vs. losers; losing fleets must retreat via Jump Gate or Jump Engine toward closest owned system or be DESTROYED
        $winnerPids = array_keys($survivingCombatPids);
        $loserPids = [];
        foreach ($involvedPids as $pid) {
            if (!isset($survivingCombatPids[(int)$pid])) {
                $loserPids[] = (int)$pid;
            }
        }

        $retreatedFleets = [];
        $trappedDestroyedFleets = [];

        foreach ($loserPids as $lPid) {
            $flStmt = $this->conn->prepare(
                "SELECT id, name FROM campaign_fleet
                 WHERE campaign_id = ? AND playerid = ? AND local_system_id = ? AND status = 'ACTIVE'"
            );
            $flStmt->bind_param('iii', $campaignId, $lPid, $systemId);
            $flStmt->execute();
            $flRes = $flStmt->get_result();
            $loserFleets = [];
            while ($fr = $flRes->fetch_assoc()) {
                $loserFleets[] = $fr;
            }
            $flStmt->close();

            foreach ($loserFleets as $lf) {
                $lfId = (int)$lf['id'];
                // Check if fleet still has any surviving ships
                $cntStmt = $this->conn->prepare(
                    "SELECT COUNT(*) AS cnt FROM campaign_ship WHERE campaign_id = ? AND fleet_id = ? AND status != 'DESTROYED'"
                );
                $cntStmt->bind_param('ii', $campaignId, $lfId);
                $cntStmt->execute();
                $survCnt = (int)($cntStmt->get_result()->fetch_assoc()['cnt'] ?? 0);
                $cntStmt->close();
                if ($survCnt === 0) {
                    $uF = $this->conn->prepare("UPDATE campaign_fleet SET status = 'DESTROYED' WHERE id = ?");
                    $uF->bind_param('i', $lfId);
                    $uF->execute();
                    $uF->close();
                    continue;
                }

                $retreatLeg = $this->computeRetreatLegForFleet($campaignId, $lPid, $lfId, $systemId);
                if ($retreatLeg && !empty($retreatLeg['toSystemId'])) {
                    $destSysId = (int)$retreatLeg['toSystemId'];
                    $uFl = $this->conn->prepare("UPDATE campaign_fleet SET local_system_id = ? WHERE id = ?");
                    $uFl->bind_param('ii', $destSysId, $lfId);
                    $uFl->execute();
                    $uFl->close();

                    $uSh = $this->conn->prepare("UPDATE campaign_ship SET local_system_id = ? WHERE campaign_id = ? AND fleet_id = ? AND status != 'DESTROYED'");
                    $uSh->bind_param('iii', $destSysId, $campaignId, $lfId);
                    $uSh->execute();
                    $uSh->close();

                    $retreatedFleets[] = [
                        'fleetId'      => $lfId,
                        'fleetName'    => $lf['name'],
                        'playerId'     => $lPid,
                        'toSystemId'   => $destSysId,
                        'toSystemName' => $retreatLeg['toSystemName'],
                        'routeType'    => $retreatLeg['routeType'],
                    ];
                } else {
                    // Unable to retreat via Jump Gate or Jump Engine -> Fleet is DESTROYED!
                    $uSh = $this->conn->prepare("UPDATE campaign_ship SET status = 'DESTROYED', hull_percent = 0 WHERE campaign_id = ? AND fleet_id = ?");
                    $uSh->bind_param('ii', $campaignId, $lfId);
                    $uSh->execute();
                    $uSh->close();

                    $uFl = $this->conn->prepare("UPDATE campaign_fleet SET status = 'DESTROYED' WHERE id = ?");
                    $uFl->bind_param('i', $lfId);
                    $uFl->execute();
                    $uFl->close();

                    $trappedDestroyedFleets[] = [
                        'fleetId'   => $lfId,
                        'fleetName' => $lf['name'],
                        'playerId'  => $lPid,
                    ];
                }
            }
        }

        $resultSummary = [
            'tacGameId'              => $tacGameId,
            'winnerPlayerIds'        => $winnerPids,
            'loserPlayerIds'         => $loserPids,
            'destroyedShipCount'     => $destroyedCount,
            'damagedShipCount'       => $damagedCount,
            'shipOutcomes'           => $shipOutcomes,
            'retreatedFleets'        => $retreatedFleets,
            'trappedDestroyedFleets' => $trappedDestroyedFleets,
            'syncedAt'               => time(),
        ];

        $battlePayload['resultSummary'] = $resultSummary;
        $updatedJson = json_encode($battlePayload, JSON_UNESCAPED_UNICODE);
        $uOrd = $this->conn->prepare("UPDATE campaign_order SET status = 'RESOLVED', payload_json = ? WHERE id = ?");
        $uOrd->bind_param('si', $updatedJson, $battleRow['id']);
        $uOrd->execute();
        $uOrd->close();

        $this->logActivity(
            $campaignId,
            $userid,
            'TACTICAL_BATTLE_SYNCED',
            "Synced FV Battle #{$tacGameId} results at {$battlePayload['systemName']} ({$destroyedCount} ships destroyed, " . count($retreatedFleets) . " retreated, " . count($trappedDestroyedFleets) . " trapped & destroyed)."
        );
        $this->touchCampaign($campaignId);

        return $resultSummary;
    }

    /**
     * Fetch live turn, phase, and status of a Fiery Void tactical game from B5CGM.tac_game.
     * Safe fallback (returns null) in unit tests where B5CGM does not exist.
     *
     * @return array{turn:int, phase:int, status:string}|null
     */
    private function fetchLiveFvGameStatus(int $tacGameId): ?array
    {
        if ($tacGameId <= 0) return null;
        try {
            $stmt = $this->conn->prepare("SELECT turn, phase, status FROM `B5CGM`.`tac_game` WHERE id = ? LIMIT 1");
            if (!$stmt) return null;
            $stmt->bind_param('i', $tacGameId);
            $stmt->execute();
            $row = $stmt->get_result()->fetch_assoc();
            $stmt->close();
            if (!$row) return null;
            return [
                'turn'   => (int)$row['turn'],
                'phase'  => (int)$row['phase'],
                'status' => (string)$row['status'],
            ];
        } catch (Throwable $e) {
            return null;
        }
    }

    /**
     * Load all tactical battles across all turns of a campaign (with live FV turn/status for active battles
     * and full ship-by-ship outcome records for resolved battles).
     *
     * @return array<int, array<string, mixed>>
     */
    public function getBattleHistory(int $campaignId): array
    {
        $stmt = $this->conn->prepare(
            "SELECT id, turn, status, payload_json, created_at
             FROM campaign_order
             WHERE campaign_id = ? AND order_type = 'TACTICAL_BATTLE'
             ORDER BY turn DESC, id DESC"
        );
        if (!$stmt) return [];
        $stmt->bind_param('i', $campaignId);
        $stmt->execute();
        $res = $stmt->get_result();
        $rows = [];
        while ($r = $res->fetch_assoc()) {
            $pl = json_decode((string)($r['payload_json'] ?? '{}'), true);
            if (!is_array($pl)) continue;
            $tacGid = (int)($pl['tacGameId'] ?? 0);
            $liveFv = ($tacGid > 0) ? $this->fetchLiveFvGameStatus($tacGid) : null;
            $rows[] = [
                'orderId'           => (int)$r['id'],
                'turn'              => (int)$r['turn'],
                'status'            => (string)$r['status'],
                'systemId'          => (int)($pl['systemId'] ?? 0),
                'systemName'        => (string)($pl['systemName'] ?? 'Unknown System'),
                'tacGameId'         => $tacGid,
                'gameUrl'           => (string)($pl['gameUrl'] ?? "game.php?gameid={$tacGid}"),
                'terrainSummary'    => (string)($pl['terrainSummary'] ?? ''),
                'involvedPlayerIds' => is_array($pl['involvedPlayerIds'] ?? null) ? array_map('intval', $pl['involvedPlayerIds']) : [],
                'fvTurn'            => $liveFv ? $liveFv['turn'] : null,
                'fvPhase'           => $liveFv ? $liveFv['phase'] : null,
                'fvStatus'          => $liveFv ? $liveFv['status'] : null,
                'resultSummary'     => $pl['resultSummary'] ?? null,
                'createdAt'         => (int)$r['created_at'],
            ];
        }
        $stmt->close();
        return $rows;
    }

    /**
     * Set the viewer's declared diplomatic standing toward another joined player in the campaign.
     * Persisted in campaign.fallback_config['diplomacyStandings'].
     *
     * @return array{targetPlayerId:int, standing:string, label:string}
     */
    public function setDiplomacyStanding(int $campaignId, int $userid, int $targetPlayerId, string $standing): array
    {
        if ($targetPlayerId <= 0 || $targetPlayerId === $userid) {
            throw new Exception('Select another player to set diplomatic standing.');
        }

        $cleanStanding = strtoupper(trim($standing));
        if (!isset(self::DIPLOMACY_STANDINGS[$cleanStanding])) {
            throw new Exception('Invalid diplomatic standing.');
        }

        $cStmt = $this->conn->prepare("SELECT fallback_config FROM campaign WHERE id = ?");
        $cStmt->bind_param('i', $campaignId);
        $cStmt->execute();
        $camp = $cStmt->get_result()->fetch_assoc();
        $cStmt->close();
        if (!$camp) {
            throw new Exception('Campaign not found.');
        }

        // Verify both players are joined in this campaign
        $pStmt = $this->conn->prepare(
            "SELECT playerid FROM campaign_player WHERE campaign_id = ? AND playerid IN (?, ?) AND invite_status = 'JOINED'"
        );
        $pStmt->bind_param('iii', $campaignId, $userid, $targetPlayerId);
        $pStmt->execute();
        $pRes = $pStmt->get_result();
        $found = [];
        while ($pr = $pRes->fetch_assoc()) {
            $found[(int)$pr['playerid']] = true;
        }
        $pStmt->close();
        if (!isset($found[$userid]) || !isset($found[$targetPlayerId])) {
            throw new Exception('Both players must be joined in this campaign.');
        }

        $fb = json_decode((string)($camp['fallback_config'] ?? '{}'), true);
        if (!is_array($fb)) {
            $fb = [];
        }
        if (!isset($fb['diplomacyStandings']) || !is_array($fb['diplomacyStandings'])) {
            $fb['diplomacyStandings'] = [];
        }
        $fromKey = (string)$userid;
        $toKey = (string)$targetPlayerId;
        if (!isset($fb['diplomacyStandings'][$fromKey]) || !is_array($fb['diplomacyStandings'][$fromKey])) {
            $fb['diplomacyStandings'][$fromKey] = [];
        }
        $fb['diplomacyStandings'][$fromKey][$toKey] = $cleanStanding;

        $encoded = json_encode($fb, JSON_UNESCAPED_UNICODE);
        $now = time();
        $uStmt = $this->conn->prepare("UPDATE campaign SET fallback_config = ?, updated_at = ? WHERE id = ?");
        $uStmt->bind_param('sii', $encoded, $now, $campaignId);
        $uStmt->execute();
        $uStmt->close();

        $label = self::DIPLOMACY_STANDINGS[$cleanStanding]['label'];
        $this->logActivity(
            $campaignId,
            $userid,
            'DIPLOMACY',
            ucfirst(Manager::getPlayerName($userid)) . ' declared ' . $label . ' toward ' . ucfirst(Manager::getPlayerName($targetPlayerId)) . '.'
        );

        return [
            'targetPlayerId' => $targetPlayerId,
            'standing'       => $cleanStanding,
            'label'          => $label,
        ];
    }

    /**
     * Identify all contested star systems (systems containing active non-empty fleets from 2+ distinct players)
     * along with current-turn Combat Declaration status.
     *
     * @return array<int, array<string, mixed>>
     */
    public function getContestedSystems(int $campaignId, ?int $viewerUserId = null, ?int $turnOverride = null, ?string $phaseOverride = null): array
    {
        $turn = $turnOverride;
        $phase = $phaseOverride;
        if ($turn === null || $phase === null) {
            $cStmt = $this->conn->prepare("SELECT current_turn, phase FROM campaign WHERE id = ?");
            $cStmt->bind_param('i', $campaignId);
            $cStmt->execute();
            $cRow = $cStmt->get_result()->fetch_assoc();
            $cStmt->close();
            if (!$cRow) return [];
            $turn = (int)$cRow['current_turn'];
            $phase = (string)$cRow['phase'];
        }

        $fleetsBySys = [];
        $fStmt = $this->conn->prepare(
            "SELECT f.id, f.playerid, f.name, f.local_system_id, f.stance,
                    COUNT(s.id) AS ship_cnt, COALESCE(SUM(s.point_cost), 0) AS total_pts
             FROM campaign_fleet f
             JOIN campaign_ship s ON s.fleet_id = f.id AND s.campaign_id = f.campaign_id
             WHERE f.campaign_id = ? AND f.status = 'ACTIVE' AND s.status NOT IN ('DESTROYED', 'IN_BUILD')
             GROUP BY f.id, f.playerid, f.name, f.local_system_id, f.stance
             HAVING COUNT(s.id) > 0"
        );
        if (!$fStmt) return [];
        $fStmt->bind_param('i', $campaignId);
        $fStmt->execute();
        $fRes = $fStmt->get_result();
        while ($fr = $fRes->fetch_assoc()) {
            $sid = (int)$fr['local_system_id'];
            $fleetsBySys[$sid][] = [
                'fleetId'   => (int)$fr['id'],
                'playerId'  => (int)$fr['playerid'],
                'name'      => (string)$fr['name'],
                'stance'    => (string)($fr['stance'] ?? 'COMBAT_READY'),
                'shipCount' => (int)$fr['ship_cnt'],
                'pointCost' => (int)$fr['total_pts'],
            ];
        }
        $fStmt->close();

        $contestedSysIds = [];
        foreach ($fleetsBySys as $sid => $fList) {
            $pids = [];
            foreach ($fList as $fl) {
                $pids[$fl['playerId']] = true;
            }
            if (count($pids) >= 2) {
                $contestedSysIds[$sid] = array_keys($pids);
            }
        }
        if (empty($contestedSysIds)) {
            return [];
        }

        $sysMeta = [];
        $sStmt = $this->conn->prepare("SELECT local_system_id, name, x, y, owner_playerid FROM campaign_system WHERE campaign_id = ?");
        $sStmt->bind_param('i', $campaignId);
        $sStmt->execute();
        $sRes = $sStmt->get_result();
        while ($sr = $sRes->fetch_assoc()) {
            $sysMeta[(int)$sr['local_system_id']] = [
                'name'          => (string)$sr['name'],
                'x'             => (float)$sr['x'],
                'y'             => (float)$sr['y'],
                'ownerPlayerId' => $sr['owner_playerid'] !== null ? (int)$sr['owner_playerid'] : null,
            ];
        }
        $sStmt->close();

        $declBySys = [];
        $dStmt = $this->conn->prepare(
            "SELECT playerid, payload_json FROM campaign_order
             WHERE campaign_id = ? AND turn = ? AND order_type = 'COMBAT_DECLARE' AND status IN ('PENDING', 'RESOLVED')"
        );
        if ($dStmt) {
            $dStmt->bind_param('ii', $campaignId, $turn);
            $dStmt->execute();
            $dRes = $dStmt->get_result();
            while ($dr = $dRes->fetch_assoc()) {
                $pl = json_decode((string)($dr['payload_json'] ?? '{}'), true);
                if (!is_array($pl)) continue;
                $sid = (int)($pl['systemId'] ?? 0);
                $choice = strtoupper(trim((string)($pl['choice'] ?? '')));
                if ($sid > 0 && ($choice === 'ATTACK' || $choice === 'RETREAT')) {
                    $declBySys[$sid][(int)$dr['playerid']] = $choice;
                }
            }
            $dStmt->close();
        }

        // Load current-turn TACTICAL_BATTLE links (created FV games for Combat Resolution)
        $battleBySys = [];
        $bStmt = $this->conn->prepare(
            "SELECT id, status, payload_json FROM campaign_order
             WHERE campaign_id = ? AND turn = ? AND order_type = 'TACTICAL_BATTLE'
             ORDER BY id DESC"
        );
        if ($bStmt) {
            $bStmt->bind_param('ii', $campaignId, $turn);
            $bStmt->execute();
            $bRes = $bStmt->get_result();
            while ($br = $bRes->fetch_assoc()) {
                $bpl = json_decode((string)($br['payload_json'] ?? '{}'), true);
                if (!is_array($bpl)) continue;
                $bsid = (int)($bpl['systemId'] ?? 0);
                if ($bsid > 0 && !isset($battleBySys[$bsid])) {
                    $tacGid = (int)($bpl['tacGameId'] ?? 0);
                    $liveFv = $tacGid > 0 ? $this->fetchLiveFvGameStatus($tacGid) : null;
                    $battleBySys[$bsid] = [
                        'orderId'        => (int)$br['id'],
                        'status'         => (string)$br['status'],
                        'tacGameId'      => $tacGid,
                        'gameUrl'        => (string)($bpl['gameUrl'] ?? ''),
                        'terrainMode'    => (string)($bpl['terrainMode'] ?? 'system'),
                        'terrainSummary' => (string)($bpl['terrainSummary'] ?? ''),
                        'fvTurn'         => $liveFv ? $liveFv['turn'] : null,
                        'fvPhase'        => $liveFv ? $liveFv['phase'] : null,
                        'fvStatus'       => $liveFv ? $liveFv['status'] : null,
                        'resultSummary'  => $bpl['resultSummary'] ?? null,
                    ];
                }
            }
            $bStmt->close();
        }

        $revealAll = ($phase === CampaignPhases::COMBAT_RESOLUTION);
        $out = [];
        foreach ($contestedSysIds as $sid => $pids) {
            sort($pids);
            $decls = $declBySys[$sid] ?? [];
            $allSubmitted = true;
            $hasAttack = false;
            foreach ($pids as $pid) {
                if (!isset($decls[$pid])) {
                    $allSubmitted = false;
                } elseif ($decls[$pid] === 'ATTACK') {
                    $hasAttack = true;
                }
            }
            $outcome = 'PENDING';
            if ($allSubmitted) {
                $outcome = $hasAttack ? 'BATTLE' : 'MUTUAL_RETREAT';
            }

            $visibleDecls = [];
            if ($revealAll) {
                $visibleDecls = $decls;
            } elseif ($viewerUserId !== null && isset($decls[$viewerUserId])) {
                $visibleDecls[$viewerUserId] = $decls[$viewerUserId];
            }

            $exposeOutcome = $revealAll || ($viewerUserId === null);

            $meta = $sysMeta[$sid] ?? ['name' => "System #{$sid}", 'x' => 0.0, 'y' => 0.0];
            $myInvolved = ($viewerUserId !== null && in_array($viewerUserId, $pids, true));
            $myRetreatPreview = null;
            if ($myInvolved && $phase === CampaignPhases::COMBAT) {
                $firstMyMobileFleetId = 0;
                foreach ($fleetsBySys[$sid] as $flItem) {
                    if ($flItem['playerId'] === $viewerUserId && strtoupper((string)($flItem['stance'] ?? '')) !== 'SYSTEM_DEFENSE') {
                        $firstMyMobileFleetId = (int)$flItem['fleetId'];
                        break;
                    }
                }
                if ($firstMyMobileFleetId > 0) {
                    $myRetreatPreview = $this->computeRetreatLegForFleet($campaignId, $viewerUserId, $firstMyMobileFleetId, $sid);
                }
            }
            $out[] = [
                'systemId'          => $sid,
                'systemName'        => $meta['name'],
                'ownerPlayerId'     => $meta['ownerPlayerId'] ?? null,
                'x'                 => $meta['x'],
                'y'                 => $meta['y'],
                'involvedPlayerIds' => $pids,
                'fleets'            => $fleetsBySys[$sid],
                'myInvolved'        => $myInvolved,
                'myChoice'          => ($viewerUserId !== null && isset($decls[$viewerUserId])) ? $decls[$viewerUserId] : null,
                'myRetreatPreview'  => $myRetreatPreview,
                'allSubmitted'      => $allSubmitted,
                'hasAttack'         => $exposeOutcome ? $hasAttack : false,
                'outcome'           => $exposeOutcome ? $outcome : 'PENDING',
                'declarations'      => $visibleDecls,
                'battle'            => $battleBySys[$sid] ?? null,
            ];
        }

        return $out;
    }

    /**
     * Submit or undo an ATTACK / RETREAT declaration for a contested star system during Combat Declaration.
     * Declarations remain editable / undoable until players lock in via End Combat Declaration (submitPhaseReady).
     *
     * @return array{systemId:int, choice:?string, advanced:bool, phase:string, outcome:string}
     */
    public function submitCombatDeclaration(int $campaignId, int $userid, int $systemId, string $choice): array
    {
        $cleanChoice = strtoupper(trim($choice));
        $isUndo = ($cleanChoice === 'UNDO' || $cleanChoice === 'CLEAR' || $cleanChoice === '');
        if (!$isUndo && $cleanChoice !== 'ATTACK' && $cleanChoice !== 'RETREAT') {
            throw new Exception('Combat declaration must be ATTACK, RETREAT, or UNDO.');
        }

        $cStmt = $this->conn->prepare("SELECT status, phase, current_turn FROM campaign WHERE id = ?");
        $cStmt->bind_param('i', $campaignId);
        $cStmt->execute();
        $camp = $cStmt->get_result()->fetch_assoc();
        $cStmt->close();

        if (!$camp || $camp['status'] !== 'ACTIVE') {
            throw new Exception('Campaign is not active.');
        }
        if ($camp['phase'] !== CampaignPhases::COMBAT) {
            throw new Exception('Combat declarations can only be modified during the Combat Declaration phase.');
        }

        $turn = (int)$camp['current_turn'];
        $contested = $this->getContestedSystems($campaignId, $userid, $turn, CampaignPhases::COMBAT);
        $targetSys = null;
        foreach ($contested as $cs) {
            if ((int)$cs['systemId'] === $systemId) {
                $targetSys = $cs;
                break;
            }
        }
        if (!$targetSys) {
            throw new Exception('That star system is not currently contested.');
        }
        if (!in_array($userid, $targetSys['involvedPlayerIds'], true)) {
            throw new Exception('You do not have an active fleet in that contested system.');
        }
        if ($cleanChoice === 'RETREAT' && empty($targetSys['myRetreatPreview']['available'])) {
            throw new Exception('Retreat is not possible — no enemy-free system is reachable toward your nearest owned system. Combat must occur.');
        }

        $exStmt = $this->conn->prepare(
            "SELECT id, payload_json FROM campaign_order
             WHERE campaign_id = ? AND playerid = ? AND turn = ? AND order_type = 'COMBAT_DECLARE' AND status = 'PENDING'"
        );
        $exStmt->bind_param('iii', $campaignId, $userid, $turn);
        $exStmt->execute();
        $exRes = $exStmt->get_result();
        $existingId = 0;
        while ($er = $exRes->fetch_assoc()) {
            $ep = json_decode((string)($er['payload_json'] ?? '{}'), true);
            if (is_array($ep) && (int)($ep['systemId'] ?? 0) === $systemId) {
                $existingId = (int)$er['id'];
                break;
            }
        }
        $exStmt->close();

        if ($isUndo) {
            if ($existingId > 0) {
                $dStmt = $this->conn->prepare("DELETE FROM campaign_order WHERE id = ?");
                $dStmt->bind_param('i', $existingId);
                $dStmt->execute();
                $dStmt->close();
            }
        } else {
            $now = time();
            $payload = json_encode(['systemId' => $systemId, 'choice' => $cleanChoice], JSON_UNESCAPED_UNICODE);
            if ($existingId > 0) {
                $uStmt = $this->conn->prepare("UPDATE campaign_order SET payload_json = ?, created_at = ? WHERE id = ?");
                $uStmt->bind_param('sii', $payload, $now, $existingId);
                $uStmt->execute();
                $uStmt->close();
            } else {
                $iStmt = $this->conn->prepare(
                    "INSERT INTO campaign_order (campaign_id, playerid, turn, order_type, payload_json, status, created_at)
                     VALUES (?, ?, ?, 'COMBAT_DECLARE', ?, 'PENDING', ?)"
                );
                $iStmt->bind_param('iiisi', $campaignId, $userid, $turn, $payload, $now);
                $iStmt->execute();
                $iStmt->close();
            }
        }

        // Changing or undoing a declaration unlocks the player's End Combat Declaration ready state
        $unReady = $this->conn->prepare("UPDATE campaign_player SET is_ready = 0 WHERE campaign_id = ? AND playerid = ?");
        $unReady->bind_param('ii', $campaignId, $userid);
        $unReady->execute();
        $unReady->close();

        $this->touchCampaign($campaignId);

        return [
            'systemId' => $systemId,
            'choice'   => $isUndo ? null : $cleanChoice,
            'advanced' => false,
            'phase'    => CampaignPhases::COMBAT,
            'outcome'  => 'PENDING',
        ];
    }

    /**
     * Resolve all Combat Declarations for the current turn:
     * - Marks COMBAT_DECLARE orders as RESOLVED.
     * - For every contested system ending in MUTUAL_RETREAT, queues a locked fastest-route
     *   MOVE_FLEET order (Jump Gate 3u -> 2u HSB -> 1u HSB toward closest owned system)
     *   for each retreating player's mobile fleet(s) to execute on the next Orders phase.
     */
    private function resolveCombatDeclarations(int $campaignId, int $turn): void
    {
        $contested = $this->getContestedSystems($campaignId, null, $turn, CampaignPhases::COMBAT);
        foreach ($contested as $cs) {
            if ($cs['outcome'] === 'MUTUAL_RETREAT') {
                $sid = (int)$cs['systemId'];
                foreach ($cs['fleets'] as $fl) {
                    if (strtoupper((string)($fl['stance'] ?? '')) === 'SYSTEM_DEFENSE') {
                        continue;
                    }
                    $this->queueLockedRetreatMove($campaignId, (int)$fl['playerId'], (int)$fl['fleetId'], $sid, $turn);
                }
                $this->logActivity(
                    $campaignId,
                    null,
                    'COMBAT_RETREAT',
                    "Mutual retreat at {$cs['systemName']} — retreating fleets locked into fastest withdrawal route for next Orders phase."
                );
            } elseif ($cs['outcome'] === 'BATTLE') {
                $this->logActivity(
                    $campaignId,
                    null,
                    'COMBAT_DECLARED',
                    "Combat declared at {$cs['systemName']} — advancing to Combat Resolution."
                );
            }
        }

        $uDecl = $this->conn->prepare(
            "UPDATE campaign_order SET status = 'RESOLVED'
             WHERE campaign_id = ? AND turn = ? AND order_type = 'COMBAT_DECLARE' AND status = 'PENDING'"
        );
        if ($uDecl) {
            $uDecl->bind_param('ii', $campaignId, $turn);
            $uDecl->execute();
            $uDecl->close();
        }
    }

    /**
     * Compute the fastest 1-leg Retreat destination toward the player's closest owned system.
     * Priority: Jump Gate (<= 3u) first, then 2u HSB (<= 2u), then 1u HSB (<= 1u).
     *
     * @return array<string, mixed>|null
     */
    private function computeRetreatLegForFleet(int $campaignId, int $userid, int $fleetId, int $fromSystemId): ?array
    {
        $cStmt = $this->conn->prepare("SELECT map_width FROM campaign WHERE id = ?");
        $cStmt->bind_param('i', $campaignId);
        $cStmt->execute();
        $mapW = (int)($cStmt->get_result()->fetch_assoc()['map_width'] ?? 12);
        $cStmt->close();
        $gridStep = $mapW > 50 ? 10.0 : ($mapW > 25 ? 5.0 : 1.0);

        $hasJumpDrive = false;
        $shStmt = $this->conn->prepare(
            "SELECT phpclass, ship_class, point_cost, status, state_json FROM campaign_ship WHERE campaign_id = ? AND fleet_id = ?"
        );
        $shStmt->bind_param('ii', $campaignId, $fleetId);
        $shStmt->execute();
        $shRes = $shStmt->get_result();
        while ($sr = $shRes->fetch_assoc()) {
            if (strtoupper((string)$sr['status']) === 'DESTROYED') continue;
            $shipArr = [
                'phpclass'  => $sr['phpclass'],
                'shipClass' => $sr['ship_class'],
                'pointCost' => (int)$sr['point_cost'],
                'state'     => json_decode($sr['state_json'] ?? '{}', true) ?: [],
            ];
            if ($this->isShipJumpCapable($shipArr)) {
                $hasJumpDrive = true;
                break;
            }
        }
        $shStmt->close();

        $sysInfo = [];
        $gatedSysIds = [];
        $sStmt = $this->conn->prepare("SELECT local_system_id, name, x, y, owner_playerid, is_homeworld FROM campaign_system WHERE campaign_id = ?");
        $sStmt->bind_param('i', $campaignId);
        $sStmt->execute();
        $sRes = $sStmt->get_result();
        while ($sr = $sRes->fetch_assoc()) {
            $sid = (int)$sr['local_system_id'];
            $sysInfo[$sid] = [
                'id'            => $sid,
                'name'          => (string)$sr['name'],
                'x'             => (float)$sr['x'],
                'y'             => (float)$sr['y'],
                'ownerPlayerId' => $sr['owner_playerid'] !== null ? (int)$sr['owner_playerid'] : null,
            ];
            if ((int)$sr['is_homeworld'] === 1) {
                $gatedSysIds[$sid] = true;
            }
        }
        $sStmt->close();

        $gStmt = $this->conn->prepare("SELECT from_system_id, to_system_id FROM campaign_jump_gate WHERE campaign_id = ?");
        $gStmt->bind_param('i', $campaignId);
        $gStmt->execute();
        $gRes = $gStmt->get_result();
        while ($gr = $gRes->fetch_assoc()) {
            $gatedSysIds[(int)$gr['from_system_id']] = true;
            $gatedSysIds[(int)$gr['to_system_id']] = true;
        }
        $gStmt->close();

        if (!isset($sysInfo[$fromSystemId])) return null;
        $fromSys = $sysInfo[$fromSystemId];

        $closestOwned = null;
        $closestOwnedDist = INF;
        foreach ($sysInfo as $sid => $info) {
            if ($sid === $fromSystemId) continue;
            if ($info['ownerPlayerId'] === $userid) {
                $d = hypot($info['x'] - $fromSys['x'], $info['y'] - $fromSys['y']) / $gridStep;
                if ($d < $closestOwnedDist) {
                    $closestOwnedDist = $d;
                    $closestOwned = $info;
                }
            }
        }
        if (!$closestOwned) return null;

        // Identify systems containing enemy forces (enemy active fleets or enemy-owned systems)
        $enemyOccupiedSysIds = [];
        foreach ($sysInfo as $sid => $info) {
            if ($info['ownerPlayerId'] !== null && $info['ownerPlayerId'] !== $userid) {
                $enemyOccupiedSysIds[$sid] = true;
            }
        }
        $efStmt = $this->conn->prepare(
            "SELECT DISTINCT f.local_system_id
             FROM campaign_fleet f
             JOIN campaign_ship s ON s.fleet_id = f.id AND s.campaign_id = f.campaign_id
             WHERE f.campaign_id = ? AND f.playerid != ? AND f.status = 'ACTIVE'
               AND s.status NOT IN ('DESTROYED', 'IN_BUILD')"
        );
        if ($efStmt) {
            $efStmt->bind_param('ii', $campaignId, $userid);
            $efStmt->execute();
            $efRes = $efStmt->get_result();
            while ($efr = $efRes->fetch_assoc()) {
                $enemyOccupiedSysIds[(int)$efr['local_system_id']] = true;
            }
            $efStmt->close();
        }

        $fromHasGate = isset($gatedSysIds[$fromSystemId]);
        $bestCand = null;
        foreach ($sysInfo as $sid => $cand) {
            if ($sid === $fromSystemId) continue;
            // Retreat destination must be empty of enemies (can be neutral or friendly, does not have to be owned)
            if (isset($enemyOccupiedSysIds[$sid])) continue;
            $legDist = hypot($cand['x'] - $fromSys['x'], $cand['y'] - $fromSys['y']) / $gridStep;
            $distToOwned = hypot($cand['x'] - $closestOwned['x'], $cand['y'] - $closestOwned['y']) / $gridStep;

            $routeType = null;
            $priority = 99;
            $detChance = 0;

            if ($fromHasGate && isset($gatedSysIds[$sid]) && $legDist <= 3.0001) {
                $routeType = 'GATE';
                $priority = 1;
                $detChance = 100;
            } elseif ($hasJumpDrive && $legDist > 1.0001 && $legDist <= 2.0001) {
                $routeType = 'HSB_2';
                $priority = 2;
                $detChance = (int)round(min(1.0, max(0.0, $legDist - 1.0)) * 50);
            } elseif ($hasJumpDrive && $legDist <= 1.0001) {
                $routeType = 'HSB_1';
                $priority = 3;
                $detChance = 0;
            }

            if ($routeType === null) continue;

            $reachesOwned = ($sid === $closestOwned['id']) ? 0 : 1;
            $makesProgress = ($distToOwned < $closestOwnedDist - 0.001) ? 0 : 1;
            $score = [$reachesOwned, $makesProgress, $priority, $distToOwned, $legDist];
            if ($bestCand === null || $score < $bestCand['score']) {
                $bestCand = [
                    'sys'       => $cand,
                    'routeType' => $routeType,
                    'legDist'   => round($legDist, 2),
                    'detChance' => $detChance,
                    'score'     => $score,
                ];
            }
        }

        if (!$bestCand) return null;

        $dest = $bestCand['sys'];
        return [
            'available'        => true,
            'fromSystemId'     => $fromSystemId,
            'fromSystemName'   => $fromSys['name'],
            'toSystemId'       => $dest['id'],
            'toSystemName'     => $dest['name'],
            'routeType'        => $bestCand['routeType'],
            'distanceUnits'    => $bestCand['legDist'],
            'detectionChance'  => $bestCand['detChance'],
            'closestOwnedId'   => $closestOwned['id'],
            'closestOwnedName' => $closestOwned['name'],
        ];
    }

    /**
     * Queue a locked 1-leg fastest-route Retreat MOVE_FLEET order toward the player's closest owned system.
     * Priority: Jump Gate (<= 3u) first, then 2u HSB (<= 2u), then 1u HSB (<= 1u).
     */
    private function queueLockedRetreatMove(int $campaignId, int $userid, int $fleetId, int $fromSystemId, int $turn): void
    {
        $retreatLeg = $this->computeRetreatLegForFleet($campaignId, $userid, $fleetId, $fromSystemId);
        if (!$retreatLeg) return;

        $leg = [
            'fromSystemId'    => $fromSystemId,
            'toSystemId'      => $retreatLeg['toSystemId'],
            'fromName'        => $retreatLeg['fromSystemName'],
            'toName'          => $retreatLeg['toSystemName'],
            'routeType'       => $retreatLeg['routeType'],
            'distanceUnits'   => $retreatLeg['distanceUnits'],
            'detectionChance' => $retreatLeg['detectionChance'],
            'turn'            => 1,
        ];
        $payloadArr = [
            'fleetId'                => $fleetId,
            'fromSystemId'           => $fromSystemId,
            'toSystemId'             => $retreatLeg['toSystemId'],
            'nextSystemId'           => $retreatLeg['toSystemId'],
            'pathMode'               => 'FASTEST',
            'routeType'              => $retreatLeg['routeType'],
            'distanceUnits'          => $retreatLeg['distanceUnits'],
            'totalDistanceUnits'     => $retreatLeg['distanceUnits'],
            'detectionChance'        => $retreatLeg['detectionChance'],
            'overallDetectionChance' => $retreatLeg['detectionChance'],
            'etaTurns'               => 1,
            'waypoints'              => [$leg],
            'locked'                 => true,
            'reason'                 => 'RETREAT',
            'retreatTargetSystemId'  => $retreatLeg['closestOwnedId'],
            'retreatTargetName'      => $retreatLeg['closestOwnedName'],
        ];
        $payload = json_encode($payloadArr, JSON_UNESCAPED_UNICODE);
        $now = time();

        $oldStmt = $this->conn->prepare(
            "SELECT id, payload_json FROM campaign_order
             WHERE campaign_id = ? AND playerid = ? AND order_type = 'MOVE_FLEET' AND status = 'PENDING'"
        );
        $oldStmt->bind_param('ii', $campaignId, $userid);
        $oldStmt->execute();
        $oldRes = $oldStmt->get_result();
        $toDel = [];
        while ($or = $oldRes->fetch_assoc()) {
            $op = json_decode((string)($or['payload_json'] ?? '{}'), true);
            if (is_array($op) && (int)($op['fleetId'] ?? 0) === $fleetId) {
                $toDel[] = (int)$or['id'];
            }
        }
        $oldStmt->close();
        foreach ($toDel as $oid) {
            $dStmt = $this->conn->prepare("DELETE FROM campaign_order WHERE id = ?");
            $dStmt->bind_param('i', $oid);
            $dStmt->execute();
            $dStmt->close();
        }

        $ins = $this->conn->prepare(
            "INSERT INTO campaign_order (campaign_id, playerid, turn, order_type, payload_json, status, created_at)
             VALUES (?, ?, ?, 'MOVE_FLEET', ?, 'PENDING', ?)"
        );
        $ins->bind_param('iiisi', $campaignId, $userid, $turn, $payload, $now);
        $ins->execute();
        $ins->close();
    }

    /**
     * Auto-skip Combat Declaration when 0 contested systems exist,
     * and auto-skip Combat Resolution when 0 systems have an ATTACK battle.
     */
    private function shouldAutoSkipPhase(int $campaignId, string $phase): bool
    {
        if ($phase === CampaignPhases::COMBAT) {
            return count($this->getContestedSystems($campaignId, null, null, $phase)) === 0;
        }
        if ($phase === CampaignPhases::COMBAT_RESOLUTION) {
            $contested = $this->getContestedSystems($campaignId, null, null, $phase);
            foreach ($contested as $cs) {
                if (!empty($cs['hasAttack'])) {
                    return false;
                }
            }
            return true;
        }
        return false;
    }

    /**
     * Advances from $fromPhase through any automated or empty-combat phases until landing on the next interactive phase.
     */
    private function advanceUntilNextInteractivePhase(int $campaignId, string $fromPhase): string
    {
        $defs = CampaignPhases::definitions();
        $phase = $fromPhase;
        $guard = 0;

        do {
            $phase = CampaignPhases::nextPhase($phase);
            $this->setCampaignPhase($campaignId, $phase);
            $handler = CampaignPhases::getHandler($phase);
            $handler->onEnter($this, $campaignId);
            $handler->process($this, $campaignId);
            $guard++;
        } while ((!empty($defs[$phase]['auto']) || $this->shouldAutoSkipPhase($campaignId, $phase)) && $guard < 12);

        $this->resetAllPlayersReady($campaignId);
        $label = $defs[$phase]['label'] ?? $phase;
        $this->logActivity($campaignId, null, 'PHASE', 'All players ready — moved to ' . $label . '.');
        return $phase;
    }

    public function advancePhase(int $campaignId, int $userid): string
    {
        $stmt = $this->conn->prepare("SELECT dm_playerid, phase FROM campaign WHERE id = ?");
        $stmt->bind_param('i', $campaignId);
        $stmt->execute();
        $camp = $stmt->get_result()->fetch_assoc();
        $stmt->close();

        if (!$camp) throw new Exception('Campaign not found.');
        if ((int)$camp['dm_playerid'] !== $userid) {
            throw new Exception('Only the Campaign Master (CM) can advance automated phases.');
        }

        $currentPhase = (string)$camp['phase'];
        $defs = CampaignPhases::definitions();

        // Enforce: interactive phases NEVER progress until all players have clicked End Phase / End Turn
        if (empty($defs[$currentPhase]['auto'])) {
            $cntStmt = $this->conn->prepare(
                "SELECT COUNT(*) AS total_joined, SUM(CASE WHEN is_ready = 1 THEN 1 ELSE 0 END) AS ready_count
                 FROM campaign_player WHERE campaign_id = ? AND invite_status = 'JOINED'"
            );
            $cntStmt->bind_param('i', $campaignId);
            $cntStmt->execute();
            $row = $cntStmt->get_result()->fetch_assoc();
            $cntStmt->close();

            if (!$row || (int)$row['ready_count'] < (int)$row['total_joined']) {
                throw new Exception('All players must click End Turn / End Phase before this phase can progress.');
            }
        }

        $next = $this->advanceUntilNextInteractivePhase($campaignId, $currentPhase);
        $this->touchCampaign($campaignId);
        return $next;
    }

    /**
     * Checks supply lines for all deployed/damaged ships and buildings in the campaign.
     * A unit is in supply if its system is owned by its player and connected via jump gates
     * through owned systems to that player's homeworld.
     */
    public function checkSupplyLines(int $campaignId): void
    {
        $ownedByPlayer = [];
        $homesByPlayer = [];
        $ownedCoords = [];

        $wStmt = $this->conn->prepare("SELECT map_width FROM campaign WHERE id = ?");
        $wStmt->bind_param('i', $campaignId);
        $wStmt->execute();
        $mwRow = $wStmt->get_result()->fetch_assoc();
        $wStmt->close();
        $mw = (int)($mwRow['map_width'] ?? 12);
        $gridStep = $mw > 50 ? 10.0 : ($mw > 25 ? 5.0 : 1.0);

        $sStmt = $this->conn->prepare(
            "SELECT id, local_system_id, x, y, owner_playerid, is_homeworld FROM campaign_system WHERE campaign_id = ? AND owner_playerid IS NOT NULL"
        );
        $sStmt->bind_param('i', $campaignId);
        $sStmt->execute();
        $sRes = $sStmt->get_result();
        while ($row = $sRes->fetch_assoc()) {
            $sid = (int)$row['id'];
            $pid = (int)$row['owner_playerid'];
            $ownedByPlayer[$pid][$sid] = true;
            $ownedCoords[$pid][] = ['id' => $sid, 'x' => (float)$row['x'], 'y' => (float)$row['y']];
            if ((int)$row['is_homeworld'] === 1) {
                $homesByPlayer[$pid][] = $sid;
            }
        }
        $sStmt->close();

        $adj = [];
        $gStmt = $this->conn->prepare(
            "SELECT from_system_id, to_system_id FROM campaign_jump_gate WHERE campaign_id = ?"
        );
        $gStmt->bind_param('i', $campaignId);
        $gStmt->execute();
        $gRes = $gStmt->get_result();
        while ($g = $gRes->fetch_assoc()) {
            $a = (int)$g['from_system_id'];
            $b = (int)$g['to_system_id'];
            $adj[$a][] = $b;
            $adj[$b][] = $a;
        }
        $gStmt->close();

        // Hyperspace Beacon (HSB) supply links within 2.0 distance units between owned systems
        foreach ($ownedCoords as $pid => $coords) {
            $cnt = count($coords);
            for ($i = 0; $i < $cnt; $i++) {
                for ($j = $i + 1; $j < $cnt; $j++) {
                    $du = hypot($coords[$i]['x'] - $coords[$j]['x'], $coords[$i]['y'] - $coords[$j]['y']) / $gridStep;
                    if ($du <= 2.0 + 1e-6) {
                        $a = $coords[$i]['id'];
                        $b = $coords[$j]['id'];
                        $adj[$a][] = $b;
                        $adj[$b][] = $a;
                    }
                }
            }
        }

        // Seed supply BFS from active Supply Bases (with homeworld fallback for legacy campaigns)
        $supplyBaseSeeds = [];
        $sbStmt = $this->conn->prepare(
            "SELECT playerid, local_system_id FROM campaign_building
             WHERE campaign_id = ? AND building_type = 'supply_base' AND status = 'ACTIVE'"
        );
        if ($sbStmt) {
            $sbStmt->bind_param('i', $campaignId);
            $sbStmt->execute();
            $sbRes = $sbStmt->get_result();
            while ($sb = $sbRes->fetch_assoc()) {
                $supplyBaseSeeds[(int)$sb['playerid']][] = (int)$sb['local_system_id'];
            }
            $sbStmt->close();
        }

        // BFS from each player's Supply Bases / homeworld(s) across Jump Gate corridors & owned HSB clusters
        $suppliedByPlayer = [];
        foreach ($ownedByPlayer as $pid => $ownedSet) {
            $seeds = array_unique(array_merge(
                $supplyBaseSeeds[$pid] ?? [],
                $homesByPlayer[$pid] ?? []
            ));
            if (empty($seeds)) {
                $seeds = array_keys($ownedSet);
            }
            $visited = [];
            $queue = [];
            foreach ($seeds as $seed) {
                if (!isset($visited[$seed])) {
                    $visited[$seed] = true;
                    $queue[] = $seed;
                }
            }
            while (!empty($queue)) {
                $curr = array_shift($queue);
                foreach ($adj[$curr] ?? [] as $nbr) {
                    if (isset($ownedSet[$nbr]) && !isset($visited[$nbr])) {
                        $visited[$nbr] = true;
                        $queue[] = $nbr;
                    }
                }
            }
            $suppliedByPlayer[$pid] = $visited;
        }

        // Update ships with a local system position
        $shipStmt = $this->conn->prepare(
            "SELECT id, playerid, local_system_id, in_supply
             FROM campaign_ship
             WHERE campaign_id = ? AND status IN ('DEPLOYED', 'DAMAGED') AND local_system_id IS NOT NULL"
        );
        $shipStmt->bind_param('i', $campaignId);
        $shipStmt->execute();
        $shipRes = $shipStmt->get_result();
        $shipUpdates = [];
        while ($sh = $shipRes->fetch_assoc()) {
            $pid = (int)$sh['playerid'];
            $sid = (int)$sh['local_system_id'];
            $nextSupply = isset($suppliedByPlayer[$pid][$sid]) ? 1 : 0;
            if ((int)$sh['in_supply'] !== $nextSupply) {
                $shipUpdates[] = [(int)$sh['id'], $nextSupply];
            }
        }
        $shipStmt->close();

        foreach ($shipUpdates as [$shipId, $val]) {
            $u = $this->conn->prepare("UPDATE campaign_ship SET in_supply = ? WHERE id = ?");
            $u->bind_param('ii', $val, $shipId);
            $u->execute();
            $u->close();
        }

        // Update buildings with a system position
        $bStmt = $this->conn->prepare(
            "SELECT id, playerid, local_system_id, in_supply
             FROM campaign_building
             WHERE campaign_id = ? AND local_system_id IS NOT NULL"
        );
        $bStmt->bind_param('i', $campaignId);
        $bStmt->execute();
        $bRes = $bStmt->get_result();
        $bUpdates = [];
        while ($b = $bRes->fetch_assoc()) {
            $pid = (int)$b['playerid'];
            $sid = (int)$b['local_system_id'];
            $nextSupply = isset($suppliedByPlayer[$pid][$sid]) ? 1 : 0;
            if ((int)$b['in_supply'] !== $nextSupply) {
                $bUpdates[] = [(int)$b['id'], $nextSupply];
            }
        }
        $bStmt->close();

        foreach ($bUpdates as [$bId, $val]) {
            $u = $this->conn->prepare("UPDATE campaign_building SET in_supply = ? WHERE id = ?");
            $u->bind_param('ii', $val, $bId);
            $u->execute();
            $u->close();
        }
    }

    public function runSupplyRepairAndBuildTick(int $campaignId): void
    {
        // Build active shipyard lookup per player & system (required to replace destroyed ship sections)
        $shipyardsByPlayer = [];
        $yStmt = $this->conn->prepare(
            "SELECT playerid, local_system_id FROM campaign_building
             WHERE campaign_id = ? AND building_type = 'shipyard' AND status = 'ACTIVE'"
        );
        if ($yStmt) {
            $yStmt->bind_param('i', $campaignId);
            $yStmt->execute();
            $yRes = $yStmt->get_result();
            while ($yr = $yRes->fetch_assoc()) {
                $shipyardsByPlayer[(int)$yr['playerid']][(int)$yr['local_system_id']] = true;
            }
            $yStmt->close();
        }

        // Process ships in supply:
        // - In supply: resupply ordnance, replace lost fighters, repair intact section/system damage (+25% hull/turn)
        // - Destroyed sections: MUST be at an owned system with an active Shipyard to replace an entire destroyed section
        // - Out of supply (in_supply = 0): no ordnance resupply, no fighter replacement, no repairs
        $shStmt = $this->conn->prepare(
            "SELECT id, playerid, local_system_id, status, hull_percent, state_json
             FROM campaign_ship
             WHERE campaign_id = ? AND in_supply = 1 AND status IN ('DEPLOYED', 'DAMAGED')"
        );
        if ($shStmt) {
            $shStmt->bind_param('i', $campaignId);
            $shStmt->execute();
            $shRes = $shStmt->get_result();
            $shipRows = [];
            while ($sr = $shRes->fetch_assoc()) {
                $shipRows[] = $sr;
            }
            $shStmt->close();

            $repairStep = (int)self::SUPPLY_REPAIR_RULES['hullRepairPerTurn'];
            foreach ($shipRows as $sr) {
                $shipId = (int)$sr['id'];
                $pid = (int)$sr['playerid'];
                $sysId = $sr['local_system_id'] !== null ? (int)$sr['local_system_id'] : 0;
                $curHull = (int)$sr['hull_percent'];
                $curStatus = (string)$sr['status'];
                $st = json_decode((string)($sr['state_json'] ?? '{}'), true);
                if (!is_array($st)) {
                    $st = [];
                }

                $stateChanged = false;
                $atShipyard = $sysId > 0 && isset($shipyardsByPlayer[$pid][$sysId]);

                // 1. Replacement ordnance (requires in_supply)
                if (!empty($st['ordnanceExpended'])) {
                    $st['ordnanceExpended'] = [];
                    $stateChanged = true;
                }
                if (!empty($st['ordnanceNeedsResupply'])) {
                    $st['ordnanceNeedsResupply'] = false;
                    $stateChanged = true;
                }

                // 2. Replace lost fighters (requires in_supply)
                if (!empty($st['lostFighters'])) {
                    $st['lostFighters'] = is_array($st['lostFighters']) ? [] : 0;
                    $stateChanged = true;
                }

                // 3. Repair damage to intact sections & systems (requires in_supply)
                if (!empty($st['damagedSystems'])) {
                    $st['damagedSystems'] = [];
                    $stateChanged = true;
                }
                if (!empty($st['damagedSections'])) {
                    $st['damagedSections'] = [];
                    $stateChanged = true;
                }

                // 4. Destroyed sections require an active Shipyard in the ship's system
                $destroyedSections = (isset($st['destroyedSections']) && is_array($st['destroyedSections']))
                    ? $st['destroyedSections']
                    : [];
                $hasDestroyedSections = count($destroyedSections) > 0;

                if ($hasDestroyedSections && $atShipyard) {
                    $st['destroyedSections'] = [];
                    $st['needsShipyardForSections'] = false;
                    $hasDestroyedSections = false;
                    $stateChanged = true;
                } elseif ($hasDestroyedSections) {
                    if (empty($st['needsShipyardForSections'])) {
                        $st['needsShipyardForSections'] = true;
                        $stateChanged = true;
                    }
                }

                // 5. Hull repair (+25%/turn; capped below 100% if a destroyed section still awaits a Shipyard)
                $nextHull = $curHull;
                if ($curHull < 100) {
                    $repaired = min(100, $curHull + $repairStep);
                    $nextHull = $hasDestroyedSections ? min(max($curHull, 75), $repaired) : $repaired;
                }

                $nextStatus = $curStatus;
                if ($curStatus === 'DAMAGED' && $nextHull >= 100 && !$hasDestroyedSections) {
                    $nextStatus = 'DEPLOYED';
                } elseif ($hasDestroyedSections && $curStatus === 'DEPLOYED') {
                    $nextStatus = 'DAMAGED';
                }

                if ($nextHull !== $curHull || $nextStatus !== $curStatus || $stateChanged) {
                    $newJson = json_encode($st, JSON_UNESCAPED_UNICODE);
                    $uSh = $this->conn->prepare(
                        "UPDATE campaign_ship SET hull_percent = ?, status = ?, state_json = ? WHERE id = ?"
                    );
                    $uSh->bind_param('issi', $nextHull, $nextStatus, $newJson, $shipId);
                    $uSh->execute();
                    $uSh->close();
                }
            }
        }

        // Repair buildings in supply
        $this->conn->query(
            "UPDATE campaign_building
             SET hull_percent = LEAST(100, hull_percent + 25)
             WHERE campaign_id = " . (int)$campaignId . " AND in_supply = 1 AND hull_percent < 100"
        );

        // Increment build orders (decrement turns_remaining)
        $this->conn->query(
            "UPDATE campaign_ship
             SET turns_remaining = GREATEST(0, turns_remaining - 1),
                 status = CASE WHEN turns_remaining <= 1 THEN 'BUILT' ELSE 'IN_BUILD' END
             WHERE campaign_id = " . (int)$campaignId . " AND status = 'IN_BUILD'"
        );

        // Increment facility build orders stored in campaign_building.state_json
        $bBuildStmt = $this->conn->prepare(
            "SELECT id, state_json FROM campaign_building WHERE campaign_id = ? AND status = 'IN_BUILD'"
        );
        if ($bBuildStmt) {
            $bBuildStmt->bind_param('i', $campaignId);
            $bBuildStmt->execute();
            $bBuildRes = $bBuildStmt->get_result();
            $bBuildRows = [];
            while ($br = $bBuildRes->fetch_assoc()) {
                $bBuildRows[] = $br;
            }
            $bBuildStmt->close();

            foreach ($bBuildRows as $br) {
                $st = json_decode($br['state_json'] ?? '{}', true);
                if (!is_array($st)) $st = [];
                $rem = max(0, (int)($st['turnsRemaining'] ?? 1) - 1);
                $st['turnsRemaining'] = $rem;
                $nextStatus = $rem <= 0 ? 'ACTIVE' : 'IN_BUILD';
                $nextJson = json_encode($st, JSON_UNESCAPED_UNICODE);
                $uB = $this->conn->prepare("UPDATE campaign_building SET status = ?, state_json = ? WHERE id = ?");
                $bid = (int)$br['id'];
                $uB->bind_param('ssi', $nextStatus, $nextJson, $bid);
                $uB->execute();
                $uB->close();
            }
        }
    }

    /**
     * Found an Outpost on an unclaimed system during the Orders phase (lump-sum cost).
     * Outposts cost upkeep (-50 pts/turn) until upgraded to a Colony.
     *
     * @return array{systemId:int, colonyLevel:string, cost:int, treasury:int, netIncome:int}
     */
    public function foundOutpost(int $campaignId, int $userid, int $systemId): array
    {
        if ($systemId <= 0) {
            throw new Exception('Invalid system ID.');
        }

        $cStmt = $this->conn->prepare("SELECT status, phase FROM campaign WHERE id = ?");
        $cStmt->bind_param('i', $campaignId);
        $cStmt->execute();
        $camp = $cStmt->get_result()->fetch_assoc();
        $cStmt->close();

        if (!$camp || $camp['status'] !== 'ACTIVE') {
            throw new Exception('Campaign is not active.');
        }
        if ($camp['phase'] !== CampaignPhases::ORDERS) {
            throw new Exception('Outposts can only be founded during the Orders phase.');
        }

        $econCfg = $this->getCampaignEconomyConfig($campaignId);
        $econRules = $econCfg['rules'];
        $cost = (int)$econRules['foundOutpostCost'];

        $this->conn->begin_transaction();
        try {
            $pStmt = $this->conn->prepare(
                "SELECT id, treasury, faction FROM campaign_player WHERE campaign_id = ? AND playerid = ? AND invite_status = 'JOINED'"
            );
            $pStmt->bind_param('ii', $campaignId, $userid);
            $pStmt->execute();
            $pRow = $pStmt->get_result()->fetch_assoc();
            $pStmt->close();
            if (!$pRow) {
                throw new Exception('You are not a joined player in this campaign.');
            }

            $treasury = (int)$pRow['treasury'];
            if ($treasury < $cost) {
                throw new Exception("Insufficient treasury ({$treasury} pts available, {$cost} pts required to found an Outpost).");
            }

            $sStmt = $this->conn->prepare(
                "SELECT id, name, owner_playerid, is_homeworld, colony_level, planet_quality, resources
                 FROM campaign_system WHERE campaign_id = ? AND local_system_id = ?"
            );
            $sStmt->bind_param('ii', $campaignId, $systemId);
            $sStmt->execute();
            $sRow = $sStmt->get_result()->fetch_assoc();
            $sStmt->close();
            if (!$sRow) {
                throw new Exception('Star system not found.');
            }
            if ($sRow['owner_playerid'] !== null) {
                throw new Exception('That star system is already claimed.');
            }

            $newTreasury = $treasury - $cost;
            $uPlayer = $this->conn->prepare("UPDATE campaign_player SET treasury = ? WHERE id = ?");
            $uPlayer->bind_param('ii', $newTreasury, $pRow['id']);
            $uPlayer->execute();
            $uPlayer->close();

            $faction = (string)($pRow['faction'] ?? '');
            $colLevel = 'OUTPOST';
            $uSys = $this->conn->prepare(
                "UPDATE campaign_system SET owner_playerid = ?, owner_race = ?, colony_level = ? WHERE id = ?"
            );
            $uSys->bind_param('issi', $userid, $faction, $colLevel, $sRow['id']);
            $uSys->execute();
            $uSys->close();

            $this->logActivity(
                $campaignId,
                $userid,
                'FOUND_OUTPOST',
                ucfirst(Manager::getPlayerName($userid)) . " founded an Outpost at {$sRow['name']} ({$cost} pts)."
            );

            $this->conn->commit();
            return [
                'systemId'    => $systemId,
                'colonyLevel' => 'OUTPOST',
                'cost'        => $cost,
                'treasury'    => $newTreasury,
                'netIncome'   => self::computeSystemIncome('OUTPOST', 'standard', $econRules),
            ];
        } catch (Throwable $e) {
            $this->conn->rollback();
            throw $e;
        }
    }

    /**
     * Upgrade an owned Outpost to a full Colony during the Orders phase (lump-sum cost).
     *
     * @return array{systemId:int, colonyLevel:string, cost:int, treasury:int, netIncome:int}
     */
    public function upgradeOutpostToColony(int $campaignId, int $userid, int $systemId): array
    {
        if ($systemId <= 0) {
            throw new Exception('Invalid system ID.');
        }

        $cStmt = $this->conn->prepare("SELECT status, phase FROM campaign WHERE id = ?");
        $cStmt->bind_param('i', $campaignId);
        $cStmt->execute();
        $camp = $cStmt->get_result()->fetch_assoc();
        $cStmt->close();

        if (!$camp || $camp['status'] !== 'ACTIVE') {
            throw new Exception('Campaign is not active.');
        }
        if ($camp['phase'] !== CampaignPhases::ORDERS) {
            throw new Exception('Outposts can only be upgraded to Colonies during the Orders phase.');
        }

        $econCfg = $this->getCampaignEconomyConfig($campaignId);
        $econRules = $econCfg['rules'];
        $econQualities = $econCfg['qualities'];
        $cost = (int)$econRules['upgradeOutpostToColonyCost'];

        $this->conn->begin_transaction();
        try {
            $pStmt = $this->conn->prepare(
                "SELECT id, treasury FROM campaign_player WHERE campaign_id = ? AND playerid = ? AND invite_status = 'JOINED'"
            );
            $pStmt->bind_param('ii', $campaignId, $userid);
            $pStmt->execute();
            $pRow = $pStmt->get_result()->fetch_assoc();
            $pStmt->close();
            if (!$pRow) {
                throw new Exception('You are not a joined player in this campaign.');
            }

            $treasury = (int)$pRow['treasury'];
            if ($treasury < $cost) {
                throw new Exception("Insufficient treasury ({$treasury} pts available, {$cost} pts required to upgrade to Colony).");
            }

            $sStmt = $this->conn->prepare(
                "SELECT id, name, owner_playerid, is_homeworld, colony_level, planet_quality, resources
                 FROM campaign_system WHERE campaign_id = ? AND local_system_id = ?"
            );
            $sStmt->bind_param('ii', $campaignId, $systemId);
            $sStmt->execute();
            $sRow = $sStmt->get_result()->fetch_assoc();
            $sStmt->close();
            if (!$sRow) {
                throw new Exception('Star system not found.');
            }
            if ((int)($sRow['owner_playerid'] ?? 0) !== $userid) {
                throw new Exception('You do not own this star system.');
            }

            $curLevel = self::normalizeColonyLevel($sRow['colony_level'] ?? null, (int)$sRow['is_homeworld'] === 1, (int)$sRow['owner_playerid']);
            if ($curLevel !== 'OUTPOST') {
                throw new Exception('Only an Outpost can be upgraded to a Colony.');
            }

            $pQuality = self::normalizePlanetQuality($sRow['planet_quality'] ?? null, (int)$sRow['resources']);
            $newTreasury = $treasury - $cost;

            $uPlayer = $this->conn->prepare("UPDATE campaign_player SET treasury = ? WHERE id = ?");
            $uPlayer->bind_param('ii', $newTreasury, $pRow['id']);
            $uPlayer->execute();
            $uPlayer->close();

            $newLevel = 'COLONY';
            $uSys = $this->conn->prepare("UPDATE campaign_system SET colony_level = ? WHERE id = ?");
            $uSys->bind_param('si', $newLevel, $sRow['id']);
            $uSys->execute();
            $uSys->close();

            $netInc = self::computeSystemIncome('COLONY', $pQuality, $econRules, $econQualities);
            $this->logActivity(
                $campaignId,
                $userid,
                'UPGRADE_COLONY',
                ucfirst(Manager::getPlayerName($userid)) . " upgraded {$sRow['name']} from Outpost to Colony ({$cost} pts; +{$netInc}/turn)."
            );

            $this->conn->commit();
            return [
                'systemId'    => $systemId,
                'colonyLevel' => 'COLONY',
                'cost'        => $cost,
                'treasury'    => $newTreasury,
                'netIncome'   => $netInc,
            ];
        } catch (Throwable $e) {
            $this->conn->rollback();
            throw $e;
        }
    }

    /**
     * Calculate and apply turn income & upkeep during the Clean Up phase (campaign_post_combat_repair).
     * Homeworld (+400), Colonies (+150 * planet quality), Outposts (-50), minus 10% active ship upkeep.
     */
    public function runEconomyTick(int $campaignId): void
    {
        $econCfg = $this->getCampaignEconomyConfig($campaignId);
        $econRules = $econCfg['rules'];
        $econQualities = $econCfg['qualities'];

        // 1. Collect per-player system net income (Homeworld, Colonies * quality, Outposts)
        $sysIncomeByPlayer = [];
        $sysStmt = $this->conn->prepare(
            "SELECT owner_playerid, is_homeworld, colony_level, planet_quality, resources
             FROM campaign_system
             WHERE campaign_id = ? AND owner_playerid IS NOT NULL"
        );
        $sysStmt->bind_param('i', $campaignId);
        $sysStmt->execute();
        $sysRes = $sysStmt->get_result();
        while ($row = $sysRes->fetch_assoc()) {
            $pid = (int)$row['owner_playerid'];
            $isHw = (int)$row['is_homeworld'] === 1;
            $colLevel = self::normalizeColonyLevel($row['colony_level'] ?? null, $isHw, $pid);
            $pQuality = $isHw
                ? 'standard'
                : self::normalizePlanetQuality($row['planet_quality'] ?? null, (int)$row['resources']);
            $sysIncomeByPlayer[$pid] = ($sysIncomeByPlayer[$pid] ?? 0) + self::computeSystemIncome($colLevel, $pQuality, $econRules, $econQualities);
        }
        $sysStmt->close();

        // 2. Collect per-player active ship points (upkeep on all non-destroyed, non-in-build ships)
        $shipPtsByPlayer = [];
        $shStmt = $this->conn->prepare(
            "SELECT playerid, COALESCE(SUM(point_cost), 0) AS total_pts
             FROM campaign_ship
             WHERE campaign_id = ? AND status NOT IN ('DESTROYED', 'IN_BUILD')
             GROUP BY playerid"
        );
        if ($shStmt) {
            $shStmt->bind_param('i', $campaignId);
            $shStmt->execute();
            $shRes = $shStmt->get_result();
            while ($shRow = $shRes->fetch_assoc()) {
                $shipPtsByPlayer[(int)$shRow['playerid']] = (int)$shRow['total_pts'];
            }
            $shStmt->close();
        }

        // 2b. Collect per-player active Fleet HQ counts for effective upkeep rate
        $hqCountByPlayer = [];
        $hqStmt = $this->conn->prepare(
            "SELECT playerid, COUNT(*) AS cnt
             FROM campaign_building
             WHERE campaign_id = ? AND building_type = 'fleet_hq' AND status = 'ACTIVE'
             GROUP BY playerid"
        );
        if ($hqStmt) {
            $hqStmt->bind_param('i', $campaignId);
            $hqStmt->execute();
            $hqRes = $hqStmt->get_result();
            while ($hqRow = $hqRes->fetch_assoc()) {
                $hqCountByPlayer[(int)$hqRow['playerid']] = (int)$hqRow['cnt'];
            }
            $hqStmt->close();
        }

        // 3. Apply net economy delta to each joined player's treasury (clamped at >= 0)
        $pStmt = $this->conn->prepare(
            "SELECT id, playerid, treasury FROM campaign_player
             WHERE campaign_id = ? AND playerid IS NOT NULL AND invite_status = 'JOINED'"
        );
        $pStmt->bind_param('i', $campaignId);
        $pStmt->execute();
        $pRes = $pStmt->get_result();
        $players = [];
        while ($pRow = $pRes->fetch_assoc()) {
            $players[] = $pRow;
        }
        $pStmt->close();

        foreach ($players as $pRow) {
            $pid = (int)$pRow['playerid'];
            $curTreasury = (int)$pRow['treasury'];
            $sysNet = $sysIncomeByPlayer[$pid] ?? 0;
            $hqStats = self::computeFleetHqStats($hqCountByPlayer[$pid] ?? 0, $econRules);
            $hqUpkeep = (int)$hqStats['fleetHqUpkeep'];
            $shipUpkeep = self::computeShipUpkeep($shipPtsByPlayer[$pid] ?? 0, $econRules);
            $netDelta = $sysNet - $hqUpkeep - $shipUpkeep;
            $newTreasury = max(0, $curTreasury + $netDelta);

            $u = $this->conn->prepare("UPDATE campaign_player SET treasury = ? WHERE id = ?");
            $u->bind_param('ii', $newTreasury, $pRow['id']);
            $u->execute();
            $u->close();
        }
    }

    public function runLogisticsTick(int $campaignId): void
    {
        // Income & upkeep are applied during Clean Up (PostCombatRepairPhase::onEnter).
        // Logistics increments the turn counter as the campaign rolls into the next turn.
        $this->conn->query("UPDATE campaign SET current_turn = current_turn + 1 WHERE id = " . (int)$campaignId);
    }

    private function setCampaignPhase(int $campaignId, string $phase): void
    {
        $now = time();
        $stmt = $this->conn->prepare("UPDATE campaign SET phase = ?, updated_at = ? WHERE id = ?");
        $stmt->bind_param('sii', $phase, $now, $campaignId);
        $stmt->execute();
        $stmt->close();
    }

    private function resetAllPlayersReady(int $campaignId): void
    {
        $stmt = $this->conn->prepare("UPDATE campaign_player SET is_ready = 0, turn_submitted = 0 WHERE campaign_id = ?");
        $stmt->bind_param('i', $campaignId);
        $stmt->execute();
        $stmt->close();
    }

    private function touchCampaign(int $campaignId): void
    {
        $now = time();
        $stmt = $this->conn->prepare("UPDATE campaign SET updated_at = ? WHERE id = ?");
        $stmt->bind_param('ii', $now, $campaignId);
        $stmt->execute();
        $stmt->close();
    }

    private function logActivity(int $campaignId, ?int $userid, string $eventType, string $message): void
    {
        $now = time();
        $stmt = $this->conn->prepare(
            "INSERT INTO campaign_activity (campaign_id, playerid, event_type, message, created_at) VALUES (?, ?, ?, ?, ?)"
        );
        $stmt->bind_param('iissi', $campaignId, $userid, $eventType, $message, $now);
        $stmt->execute();
        $stmt->close();
    }
}
