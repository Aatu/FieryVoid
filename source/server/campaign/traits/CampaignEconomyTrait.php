<?php

trait CampaignEconomyTrait
{
    /**
     * Normalize & clamp custom per-campaign economy rules and planet quality multipliers.
     *
     * @return array{rules:array<string,mixed>, qualities:array<string,array{label:string,multiplier:float}>}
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
            if (isset($rawRules['raidFleetPoints'])) {
                $rules['raidFleetPoints'] = max(200, min(10000, (int)$rawRules['raidFleetPoints']));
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
            if (isset($rawRules['outpostAdminBurden'])) {
                $rules['outpostAdminBurden'] = max(0, min(10, (int)$rawRules['outpostAdminBurden']));
            }
            if (isset($rawRules['colonyAdminBurden'])) {
                $rules['colonyAdminBurden'] = max(0, min(20, (int)$rawRules['colonyAdminBurden']));
            }
            if (isset($rawRules['bureaucracyReduction'])) {
                $rules['bureaucracyReduction'] = max(0, min(10, (int)$rawRules['bureaucracyReduction']));
            }
            if (isset($rawRules['cpuDefenseLevel'])) {
                $lvl = strtolower(trim((string)$rawRules['cpuDefenseLevel']));
                if (in_array($lvl, ['easy', 'normal', 'hard'], true)) {
                    $rules['cpuDefenseLevel'] = $lvl;
                }
            }
            if (isset($rawRules['supplyBaseCapacity'])) {
                $rules['supplyBaseCapacity'] = max(50, min(5000, (int)$rawRules['supplyBaseCapacity']));
            }
            if (isset($rawRules['supplyBaseLevelBonus'])) {
                $rules['supplyBaseLevelBonus'] = max(0, min(2000, (int)$rawRules['supplyBaseLevelBonus']));
            }
            if (isset($rawRules['supplyNonGateLossPct'])) {
                $rules['supplyNonGateLossPct'] = round(max(0.0, min(50.0, (float)$rawRules['supplyNonGateLossPct'])), 2);
            }
            if (isset($rawRules['supplyGateLossPct'])) {
                $rules['supplyGateLossPct'] = round(max(0.0, min(25.0, (float)$rawRules['supplyGateLossPct'])), 2);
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
     * Compute a player's Fleet HQ level (1..fleetHqMaxLevel), Admiral & Raid Commander caps,
     * max fleet sizes, and fixed escalating Fleet HQ upkeep (0% / 2% / 5% / 9%... of maxFleetPoints).
     * Parameter $upgradesAboveBase is (fleetHqLevel - 1), keeping backward compatibility with legacy count callers.
     *
     * @return array{fleetHqLevel:int, maxLevel:int, maxFleets:int, maxAdmirals:int, maxRaidCommanders:int, maxFleetPoints:int, raidFleetPoints:int, fleetHqUpkeepPct:float, fleetHqUpkeep:int, nextUpgradeCost:?int}
     */
    public static function computeFleetHqStats(int $upgradesAboveBase, ?array $rules = null): array
    {
        $r = $rules ?: self::ECONOMY_RULES;
        $maxLvl = max(1, (int)($r['fleetHqMaxLevel'] ?? self::ECONOMY_RULES['fleetHqMaxLevel']));
        $level = max(1, min($maxLvl, 1 + max(0, $upgradesAboveBase)));
        $basePts = (int)($r['baseFleetPoints'] ?? self::ECONOMY_RULES['baseFleetPoints']);
        $sizeBonus = (int)($r['fleetHqSizeBonus'] ?? self::ECONOMY_RULES['fleetHqSizeBonus']);
        $maxCapPts = (int)($r['maxFleetPoints'] ?? ($basePts + ($maxLvl - 1) * $sizeBonus));
        $raidPts = (int)($r['raidFleetPoints'] ?? self::ECONOMY_RULES['raidFleetPoints']);
        $basePct = (float)($r['fleetHqUpkeepBasePct'] ?? self::ECONOMY_RULES['fleetHqUpkeepBasePct']);
        $costs = is_array($r['fleetHqUpgradeCosts'] ?? null)
            ? $r['fleetHqUpgradeCosts']
            : self::ECONOMY_RULES['fleetHqUpgradeCosts'];

        $hqPct = 0.0;
        if ($level > 1 && $basePct > 0.0) {
            for ($i = 0; $i < ($level - 1); $i++) {
                $hqPct += ($basePct + $i);
            }
        }
        $hqPct = round($hqPct, 2);
        $hqUpkeep = (int)round($maxCapPts * ($hqPct / 100.0));
        $nextCost = ($level < $maxLvl)
            ? (int)($costs[$level] ?? (600 + ($level - 1) * 300))
            : null;

        return [
            'fleetHqLevel'      => $level,
            'maxLevel'          => $maxLvl,
            'maxFleets'         => $level,
            'maxAdmirals'       => $level,
            'maxRaidCommanders' => $level,
            'maxFleetPoints'    => $basePts + ($level - 1) * $sizeBonus,
            'raidFleetPoints'   => $raidPts,
            'fleetHqUpkeepPct'  => $hqPct,
            'fleetHqUpkeep'     => $hqUpkeep,
            'nextUpgradeCost'   => $nextCost,
        ];
    }

    /**
     * Compute a player's Homeworld Government Capital stats (Lv 1..govCapitalMaxLevel).
     *
     * @return array{govCapitalLevel:int, maxLevel:int, bpCap:int, govCapitalUpkeep:int, nextUpgradeCost:?int}
     */
    public static function computeGovCapitalStats(int $govCapitalLevel, ?array $rules = null): array
    {
        $r = $rules ?: self::ECONOMY_RULES;
        $maxLvl = max(1, (int)($r['govCapitalMaxLevel'] ?? self::ECONOMY_RULES['govCapitalMaxLevel']));
        $level = max(1, min($maxLvl, $govCapitalLevel));
        $bpTable = is_array($r['govCapitalBpByLevel'] ?? null)
            ? $r['govCapitalBpByLevel']
            : self::ECONOMY_RULES['govCapitalBpByLevel'];
        $costTable = is_array($r['govCapitalUpgradeCosts'] ?? null)
            ? $r['govCapitalUpgradeCosts']
            : self::ECONOMY_RULES['govCapitalUpgradeCosts'];
        $upkeepTable = is_array($r['govCapitalUpkeepByLevel'] ?? null)
            ? $r['govCapitalUpkeepByLevel']
            : self::ECONOMY_RULES['govCapitalUpkeepByLevel'];

        $idx = $level - 1;
        $bpCap = (int)($bpTable[$idx] ?? (8 + $idx * 8));
        $upkeep = (int)($upkeepTable[$idx] ?? ($idx * 60));
        $nextCost = ($level < $maxLvl)
            ? (int)($costTable[$level] ?? (400 + ($level - 1) * 400))
            : null;

        return [
            'govCapitalLevel'  => $level,
            'maxLevel'         => $maxLvl,
            'bpCap'            => $bpCap,
            'govCapitalUpkeep' => $upkeep,
            'nextUpgradeCost'  => $nextCost,
        ];
    }

    /**
     * Compute Bureaucracy Point usage, capacity, and soft overextension penalty.
     *
     * @return array{govCapitalLevel:int, maxLevel:int, bpCap:int, bpUsed:int, bpRemaining:int, bpExcess:int, colonyBurden:int, outpostBurden:int, bureaucracyReduction:int, bureaucracyCount:int, govCapitalUpkeep:int, govCapitalNextCost:?int, overextensionPenaltyPct:int}
     */
    public static function computeBureaucracySummary(
        int $govCapitalLevel,
        int $colonyCount,
        int $outpostCount,
        int $bureaucracyBuildingCount,
        ?array $rules = null
    ): array {
        $r = $rules ?: self::ECONOMY_RULES;
        $gov = self::computeGovCapitalStats($govCapitalLevel, $r);
        $colBurden = (int)($r['colonyAdminBurden'] ?? self::ECONOMY_RULES['colonyAdminBurden']);
        $outBurden = (int)($r['outpostAdminBurden'] ?? self::ECONOMY_RULES['outpostAdminBurden']);
        $bRed = (int)($r['bureaucracyReduction'] ?? self::ECONOMY_RULES['bureaucracyReduction']);
        $penPerBp = (int)($r['overextensionPenaltyPctPerBp'] ?? self::ECONOMY_RULES['overextensionPenaltyPctPerBp']);
        $maxPen = (int)($r['overextensionMaxPenaltyPct'] ?? self::ECONOMY_RULES['overextensionMaxPenaltyPct']);

        $effectiveBCount = min(max(0, $colonyCount), max(0, $bureaucracyBuildingCount));
        $rawBurden = max(0, $colonyCount) * $colBurden + max(0, $outpostCount) * $outBurden;
        // Each colony keeps at least 1 BP burden even if reduced
        $maxRedPerColony = max(0, $colBurden - 1);
        $actualReduction = $effectiveBCount * min($bRed, $maxRedPerColony);
        $bpUsed = max(0, $rawBurden - $actualReduction);
        $bpCap = $gov['bpCap'];
        $bpExcess = max(0, $bpUsed - $bpCap);
        $penaltyPct = min($maxPen, $bpExcess * $penPerBp);

        return [
            'govCapitalLevel'         => $gov['govCapitalLevel'],
            'maxLevel'                => $gov['maxLevel'],
            'bpCap'                   => $bpCap,
            'bpUsed'                  => $bpUsed,
            'bpRemaining'             => max(0, $bpCap - $bpUsed),
            'bpExcess'                => $bpExcess,
            'colonyBurden'            => $colBurden,
            'outpostBurden'           => $outBurden,
            'bureaucracyReduction'    => $actualReduction,
            'bureaucracyCount'        => $effectiveBCount,
            'govCapitalUpkeep'        => $gov['govCapitalUpkeep'],
            'govCapitalNextCost'      => $gov['nextUpgradeCost'],
            'overextensionPenaltyPct' => $penaltyPct,
        ];
    }

    /** @return array{govCapitalLevel:int, fleetHqLevel:int} */
    private function getPlayerUpgradeLevels(int $campaignId, int $userid): array
    {
        $govLvl = 1;
        $hqLvl = null;
        try {
            $stmt = $this->conn->prepare(
                "SELECT gov_capital_level, fleet_hq_level FROM campaign_player
                 WHERE campaign_id = ? AND playerid = ? AND invite_status = 'JOINED' LIMIT 1"
            );
            if ($stmt) {
                $stmt->bind_param('ii', $campaignId, $userid);
                $stmt->execute();
                $row = $stmt->get_result()->fetch_assoc();
                $stmt->close();
                if ($row) {
                    $govLvl = max(1, (int)($row['gov_capital_level'] ?? 1));
                    $hqLvl = max(1, (int)($row['fleet_hq_level'] ?? 1));
                }
            }
        } catch (Throwable $e) {
            // Fallback when DB migration has not been applied yet
            $hqLvl = null;
        }

        if ($hqLvl === null) {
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
            $hqLvl = 1 + $cnt;
        }

        return ['govCapitalLevel' => $govLvl, 'fleetHqLevel' => $hqLvl];
    }

    /** @return array{fleetHqLevel:int, maxLevel:int, maxFleets:int, maxAdmirals:int, maxRaidCommanders:int, maxFleetPoints:int, raidFleetPoints:int, fleetHqUpkeepPct:float, fleetHqUpkeep:int, nextUpgradeCost:?int} */
    private function getPlayerFleetHqStats(int $campaignId, int $userid, array $econRules): array
    {
        $lvls = $this->getPlayerUpgradeLevels($campaignId, $userid);
        return self::computeFleetHqStats(max(0, $lvls['fleetHqLevel'] - 1), $econRules);
    }

    /** @return array<string,mixed> */
    private function getPlayerBureaucracySummary(int $campaignId, int $userid, array $econRules): array
    {
        $lvls = $this->getPlayerUpgradeLevels($campaignId, $userid);
        $colCount = 0;
        $outCount = 0;
        $sStmt = $this->conn->prepare(
            "SELECT is_homeworld, colony_level FROM campaign_system
             WHERE campaign_id = ? AND owner_playerid = ?"
        );
        if ($sStmt) {
            $sStmt->bind_param('ii', $campaignId, $userid);
            $sStmt->execute();
            $sRes = $sStmt->get_result();
            while ($sr = $sRes->fetch_assoc()) {
                $cl = self::normalizeColonyLevel($sr['colony_level'] ?? null, (int)$sr['is_homeworld'] === 1, $userid);
                if ($cl === 'COLONY') {
                    $colCount++;
                } elseif ($cl === 'OUTPOST') {
                    $outCount++;
                }
            }
            $sStmt->close();
        }

        // Count distinct colonies with an active Bureaucracy building
        $bCount = 0;
        $bStmt = $this->conn->prepare(
            "SELECT COUNT(DISTINCT b.local_system_id) AS cnt
             FROM campaign_building b
             JOIN campaign_system s ON s.campaign_id = b.campaign_id AND s.local_system_id = b.local_system_id
             WHERE b.campaign_id = ? AND b.playerid = ? AND b.building_type = 'bureaucracy' AND b.status = 'ACTIVE'
               AND s.owner_playerid = ? AND s.is_homeworld = 0"
        );
        if ($bStmt) {
            $bStmt->bind_param('iii', $campaignId, $userid, $userid);
            $bStmt->execute();
            $bCount = (int)($bStmt->get_result()->fetch_assoc()['cnt'] ?? 0);
            $bStmt->close();
        }

        return self::computeBureaucracySummary($lvls['govCapitalLevel'], $colCount, $outCount, $bCount, $econRules);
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

    /**
     * Upgrade the player's Homeworld Government Capital (Lv 1 -> 4) during Orders phase.
     */
    public function upgradeGovCapital(int $campaignId, int $userid): array
    {
        $cStmt = $this->conn->prepare("SELECT status, phase FROM campaign WHERE id = ?");
        $cStmt->bind_param('i', $campaignId);
        $cStmt->execute();
        $camp = $cStmt->get_result()->fetch_assoc();
        $cStmt->close();
        if (!$camp || $camp['status'] !== 'ACTIVE') {
            throw new Exception('Campaign is not active.');
        }
        if ($camp['phase'] !== CampaignPhases::ORDERS) {
            throw new Exception('Government Capital can only be upgraded during the Orders phase.');
        }

        $econCfg = $this->getCampaignEconomyConfig($campaignId);
        $econRules = $econCfg['rules'];

        $this->conn->begin_transaction();
        try {
            $pStmt = $this->conn->prepare(
                "SELECT id, treasury, gov_capital_level FROM campaign_player
                 WHERE campaign_id = ? AND playerid = ? AND invite_status = 'JOINED' FOR UPDATE"
            );
            if (!$pStmt) {
                throw new Exception("Database column 'gov_capital_level' is missing. Please run db/campaigns_add_bureaucracy_commanders.sql.");
            }
            $pStmt->bind_param('ii', $campaignId, $userid);
            $pStmt->execute();
            $pRow = $pStmt->get_result()->fetch_assoc();
            $pStmt->close();
            if (!$pRow) {
                throw new Exception('You are not a joined player in this campaign.');
            }

            $curLvl = max(1, (int)($pRow['gov_capital_level'] ?? 1));
            $curStats = self::computeGovCapitalStats($curLvl, $econRules);
            if ($curStats['nextUpgradeCost'] === null) {
                throw new Exception("Government Capital is already at maximum level (Lv {$curStats['maxLevel']}).");
            }
            $cost = (int)$curStats['nextUpgradeCost'];
            $treasury = (int)$pRow['treasury'];
            if ($treasury < $cost) {
                throw new Exception("Insufficient treasury ({$treasury} pts available, {$cost} pts required to upgrade Government Capital to Lv " . ($curLvl + 1) . ").");
            }

            $nextLvl = $curLvl + 1;
            $newTreasury = $treasury - $cost;
            $u = $this->conn->prepare("UPDATE campaign_player SET treasury = ?, gov_capital_level = ? WHERE id = ?");
            $u->bind_param('iii', $newTreasury, $nextLvl, $pRow['id']);
            $u->execute();
            $u->close();

            $nextStats = self::computeGovCapitalStats($nextLvl, $econRules);
            $this->logActivity(
                $campaignId,
                $userid,
                'UPGRADE_GOV_CAPITAL',
                ucfirst(Manager::getPlayerName($userid)) . " upgraded Homeworld Government Capital to Lv {$nextLvl} ({$nextStats['bpCap']} BP cap, {$cost} pts)."
            );

            $this->touchCampaign($campaignId);
            $this->conn->commit();
            return [
                'govCapitalLevel' => $nextLvl,
                'bpCap' => $nextStats['bpCap'],
                'cost' => $cost,
                'treasury' => $newTreasury,
            ];
        } catch (Throwable $e) {
            $this->conn->rollback();
            throw $e;
        }
    }

    /**
     * Upgrade the player's Homeworld Fleet HQ (Lv 1 -> 4) during Orders phase.
     */
    public function upgradeFleetHq(int $campaignId, int $userid): array
    {
        $cStmt = $this->conn->prepare("SELECT status, phase FROM campaign WHERE id = ?");
        $cStmt->bind_param('i', $campaignId);
        $cStmt->execute();
        $camp = $cStmt->get_result()->fetch_assoc();
        $cStmt->close();
        if (!$camp || $camp['status'] !== 'ACTIVE') {
            throw new Exception('Campaign is not active.');
        }
        if ($camp['phase'] !== CampaignPhases::ORDERS) {
            throw new Exception('Fleet HQ can only be upgraded during the Orders phase.');
        }

        $econCfg = $this->getCampaignEconomyConfig($campaignId);
        $econRules = $econCfg['rules'];

        $this->conn->begin_transaction();
        try {
            $pStmt = $this->conn->prepare(
                "SELECT id, treasury, fleet_hq_level FROM campaign_player
                 WHERE campaign_id = ? AND playerid = ? AND invite_status = 'JOINED' FOR UPDATE"
            );
            if (!$pStmt) {
                throw new Exception("Database column 'fleet_hq_level' is missing. Please run db/campaigns_add_bureaucracy_commanders.sql.");
            }
            $pStmt->bind_param('ii', $campaignId, $userid);
            $pStmt->execute();
            $pRow = $pStmt->get_result()->fetch_assoc();
            $pStmt->close();
            if (!$pRow) {
                throw new Exception('You are not a joined player in this campaign.');
            }

            $curLvl = max(1, (int)($pRow['fleet_hq_level'] ?? 1));
            $curStats = self::computeFleetHqStats($curLvl - 1, $econRules);
            if ($curStats['nextUpgradeCost'] === null) {
                throw new Exception("Fleet HQ is already at maximum level (Lv {$curStats['maxLevel']}).");
            }
            $cost = (int)$curStats['nextUpgradeCost'];
            $treasury = (int)$pRow['treasury'];
            if ($treasury < $cost) {
                throw new Exception("Insufficient treasury ({$treasury} pts available, {$cost} pts required to upgrade Fleet HQ to Lv " . ($curLvl + 1) . ").");
            }

            $nextLvl = $curLvl + 1;
            $newTreasury = $treasury - $cost;
            $u = $this->conn->prepare("UPDATE campaign_player SET treasury = ?, fleet_hq_level = ? WHERE id = ?");
            $u->bind_param('iii', $newTreasury, $nextLvl, $pRow['id']);
            $u->execute();
            $u->close();

            $nextStats = self::computeFleetHqStats($nextLvl - 1, $econRules);
            $this->logActivity(
                $campaignId,
                $userid,
                'UPGRADE_FLEET_HQ',
                ucfirst(Manager::getPlayerName($userid)) . " upgraded Homeworld Fleet HQ to Lv {$nextLvl} ({$nextStats['maxAdmirals']} Admirals, {$nextStats['maxRaidCommanders']} Raid Cmdrs, {$nextStats['maxFleetPoints']} pts cap, {$cost} pts)."
            );

            $this->touchCampaign($campaignId);
            $this->conn->commit();
            return [
                'fleetHqLevel' => $nextLvl,
                'maxAdmirals' => $nextStats['maxAdmirals'],
                'maxRaidCommanders' => $nextStats['maxRaidCommanders'],
                'maxFleetPoints' => $nextStats['maxFleetPoints'],
                'cost' => $cost,
                'treasury' => $newTreasury,
            ];
        } catch (Throwable $e) {
            $this->conn->rollback();
            throw $e;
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

            // Enforce Bureaucracy Point (BP) hard cap for voluntary expansion
            $bureau = $this->getPlayerBureaucracySummary($campaignId, $userid, $econRules);
            $outpostBp = (int)$bureau['outpostBurden'];
            if ($bureau['bpUsed'] + $outpostBp > $bureau['bpCap']) {
                throw new Exception("Bureaucracy cap reached ({$bureau['bpUsed']}/{$bureau['bpCap']} BP; founding an Outpost requires +{$outpostBp} BP). Upgrade your Homeworld Government Capital or build a Bureaucracy hub on a Colony.");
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

            // Enforce Bureaucracy Point (BP) hard cap for upgrading Outpost -> Colony
            $bureau = $this->getPlayerBureaucracySummary($campaignId, $userid, $econRules);
            $deltaBp = max(0, (int)$bureau['colonyBurden'] - (int)$bureau['outpostBurden']);
            if ($bureau['bpUsed'] + $deltaBp > $bureau['bpCap']) {
                throw new Exception("Bureaucracy cap reached ({$bureau['bpUsed']}/{$bureau['bpCap']} BP; upgrading to Colony requires +{$deltaBp} net BP). Upgrade your Homeworld Government Capital or build a Bureaucracy hub on a Colony.");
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

        // 1. Collect per-player system gross colony income & outpost upkeep
        $grossColonyIncomeByPlayer = [];
        $outpostUpkeepByPlayer = [];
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
            $inc = self::computeSystemIncome($colLevel, $pQuality, $econRules, $econQualities);
            if ($colLevel === 'OUTPOST') {
                $outpostUpkeepByPlayer[$pid] = ($outpostUpkeepByPlayer[$pid] ?? 0) + abs($inc);
            } else {
                $grossColonyIncomeByPlayer[$pid] = ($grossColonyIncomeByPlayer[$pid] ?? 0) + $inc;
            }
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

        // Compute enemy Raid Fleet supply siphoning transfers (victim treasury -> raider treasury)
        $supplyNet = $this->computeSupplyNetwork($campaignId);
        $siphonLossByVictim = [];
        $siphonGainByRaider = [];
        $maxRaidPct = (float)self::SUPPLY_REPAIR_RULES['raidMaxGrossIncomePct'] / 100.0;
        foreach ($supplyNet as $victimPid => $vNet) {
            $siphons = $vNet['siphonsByRaider'] ?? [];
            if (empty($siphons)) continue;
            $grossCap = max(25, (int)round(($grossColonyIncomeByPlayer[$victimPid] ?? 0) * $maxRaidPct));
            $remainingCap = $grossCap;
            foreach ($siphons as $raiderPid => $amt) {
                $take = min($remainingCap, (int)$amt);
                if ($take <= 0) continue;
                $remainingCap -= $take;
                $siphonLossByVictim[$victimPid] = ($siphonLossByVictim[$victimPid] ?? 0) + $take;
                $siphonGainByRaider[$raiderPid] = ($siphonGainByRaider[$raiderPid] ?? 0) + $take;
                $this->logActivity(
                    $campaignId,
                    null,
                    'SUPPLY_RAIDED',
                    ucfirst(Manager::getPlayerName((int)$raiderPid)) . "'s Raid Fleet siphoned {$take} pts from " . ucfirst(Manager::getPlayerName((int)$victimPid)) . "'s supply lines."
                );
            }
        }

        foreach ($players as $pRow) {
            $pid = (int)$pRow['playerid'];
            $curTreasury = (int)$pRow['treasury'];
            $grossIncome = $grossColonyIncomeByPlayer[$pid] ?? 0;
            $outpostUpkeep = $outpostUpkeepByPlayer[$pid] ?? 0;
            $hqStats = $this->getPlayerFleetHqStats($campaignId, $pid, $econRules);
            $bureau = $this->getPlayerBureaucracySummary($campaignId, $pid, $econRules);
            $hqUpkeep = (int)$hqStats['fleetHqUpkeep'];
            $govUpkeep = (int)$bureau['govCapitalUpkeep'];
            $overextPenalty = (int)round($grossIncome * ($bureau['overextensionPenaltyPct'] / 100.0));
            $shipUpkeep = self::computeShipUpkeep($shipPtsByPlayer[$pid] ?? 0, $econRules);
            $raidedOut = $siphonLossByVictim[$pid] ?? 0;
            $raidedIn = $siphonGainByRaider[$pid] ?? 0;
            $netDelta = $grossIncome + $raidedIn - $overextPenalty - $outpostUpkeep - $hqUpkeep - $govUpkeep - $shipUpkeep - $raidedOut;
            $newTreasury = max(0, $curTreasury + $netDelta);

            $u = $this->conn->prepare("UPDATE campaign_player SET treasury = ? WHERE id = ?");
            $u->bind_param('ii', $newTreasury, $pRow['id']);
            $u->execute();
            $u->close();
        }
    }
}
