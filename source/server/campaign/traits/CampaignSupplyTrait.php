<?php

trait CampaignSupplyTrait
{
    /** @return array{level:int, maxLevel:int, capacity:int, lossBufferPct:int, nextUpgradeCost:?int} */
    public static function computeSupplyBaseStats(int $level, ?array $econRules = null): array
    {
        $maxLvl = (int)self::SUPPLY_REPAIR_RULES['maxBaseLevel'];
        $lvl = max(1, min($maxLvl, $level));
        $bufs = self::SUPPLY_REPAIR_RULES['lossBufferByLevel'];
        $costs = self::SUPPLY_REPAIR_RULES['upgradeCosts'];
        $baseCap = (int)(($econRules['supplyBaseCapacity'] ?? null) ?? self::ECONOMY_RULES['supplyBaseCapacity']);
        $lvlBonus = (int)(($econRules['supplyBaseLevelBonus'] ?? null) ?? self::ECONOMY_RULES['supplyBaseLevelBonus']);
        $capacity = $baseCap + ($lvl - 1) * $lvlBonus;
        return [
            'level'           => $lvl,
            'maxLevel'        => $maxLvl,
            'capacity'        => $capacity,
            'lossBufferPct'   => (int)($bufs[$lvl - 1] ?? 0),
            'nextUpgradeCost' => $lvl < $maxLvl ? (int)($costs[$lvl] ?? 500) : null,
        ];
    }

    /**
     * Compute a single ship's turn supply demand in supply points (fighters + missiles/ordnance + standard repairs).
     */
    public static function computeShipSupplyDemand(int $pointCost, int $hullPercent, array $state): int
    {
        $demand = 0;
        // 1. Standard hull repair (+25% hull/turn)
        if ($hullPercent < 100) {
            $missing = max(0, 100 - $hullPercent);
            $repairStep = min($missing, (int)self::SUPPLY_REPAIR_RULES['hullRepairPerTurn']);
            $demand += (int)ceil($pointCost * ($repairStep / 100.0) * (float)self::SUPPLY_REPAIR_RULES['hullRepairCostFactor']);
        }
        // 2. Fighter replacement
        $lostFtr = $state['lostFighters'] ?? 0;
        if (is_array($lostFtr)) {
            $demand += count($lostFtr) * (int)self::SUPPLY_REPAIR_RULES['fighterSupplyCost'];
        } elseif ((int)$lostFtr > 0) {
            $demand += (int)$lostFtr * (int)self::SUPPLY_REPAIR_RULES['fighterSupplyCost'];
        }
        // 3. Missile / ordnance resupply
        $ordExp = $state['ordnanceExpended'] ?? [];
        if (is_array($ordExp) && count($ordExp) > 0) {
            $volleys = 0;
            foreach ($ordExp as $v) {
                $volleys += is_numeric($v) ? max(1, (int)$v) : 1;
            }
            $demand += $volleys * (int)self::SUPPLY_REPAIR_RULES['ordnanceVolleyCost'];
        } elseif (!empty($state['ordnanceNeedsResupply'])) {
            $demand += 45;
        }
        // 4. Damaged intact systems
        $dmgSys = $state['damagedSystems'] ?? [];
        if (is_array($dmgSys) && count($dmgSys) > 0) {
            $demand += count($dmgSys) * (int)self::SUPPLY_REPAIR_RULES['damagedSystemCost'];
        }
        return $demand;
    }

    /**
     * Checks supply lines for all deployed/damaged ships and buildings in the campaign.
     * A unit is in supply if its system is owned by its player and connected via jump gates
     * through owned systems to that player's homeworld.
     */
    /**
     * Upgrade an active Supply Base (Lv 1 -> 4) during the Orders phase to increase
     * supply capacity and absorb transit loss over more jumps.
     */
    public function upgradeSupplyBase(int $campaignId, int $userid, int $buildingId): array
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
            throw new Exception('Supply Bases can only be upgraded during the Orders phase.');
        }

        $this->conn->begin_transaction();
        try {
            $bStmt = $this->conn->prepare(
                "SELECT id, name, local_system_id, status, state_json FROM campaign_building
                 WHERE id = ? AND campaign_id = ? AND playerid = ? AND building_type = 'supply_base' FOR UPDATE"
            );
            $bStmt->bind_param('iii', $buildingId, $campaignId, $userid);
            $bStmt->execute();
            $bRow = $bStmt->get_result()->fetch_assoc();
            $bStmt->close();
            if (!$bRow || $bRow['status'] !== 'ACTIVE') {
                throw new Exception('Active Supply Base not found.');
            }

            $st = json_decode((string)($bRow['state_json'] ?? '{}'), true);
            if (!is_array($st)) $st = [];
            $econCfg = $this->getCampaignEconomyConfig($campaignId);
            $curLvl = max(1, (int)($st['level'] ?? 1));
            $curStats = self::computeSupplyBaseStats($curLvl, $econCfg['rules']);
            if ($curStats['nextUpgradeCost'] === null) {
                throw new Exception("Supply Base is already at maximum level (Lv {$curStats['maxLevel']}).");
            }
            $cost = (int)$curStats['nextUpgradeCost'];

            $pStmt = $this->conn->prepare(
                "SELECT id, treasury FROM campaign_player WHERE campaign_id = ? AND playerid = ? AND invite_status = 'JOINED' FOR UPDATE"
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
                throw new Exception("Insufficient treasury ({$treasury} pts available, {$cost} pts required to upgrade Supply Base to Lv " . ($curLvl + 1) . ").");
            }

            $nextLvl = $curLvl + 1;
            $st['level'] = $nextLvl;
            $newJson = json_encode($st, JSON_UNESCAPED_UNICODE);
            $newTreasury = $treasury - $cost;

            $uP = $this->conn->prepare("UPDATE campaign_player SET treasury = ? WHERE id = ?");
            $uP->bind_param('ii', $newTreasury, $pRow['id']);
            $uP->execute();
            $uP->close();

            $uB = $this->conn->prepare("UPDATE campaign_building SET state_json = ? WHERE id = ?");
            $uB->bind_param('si', $newJson, $buildingId);
            $uB->execute();
            $uB->close();

            $nextStats = self::computeSupplyBaseStats($nextLvl, $econCfg['rules']);
            $this->logActivity(
                $campaignId,
                $userid,
                'UPGRADE_SUPPLY_BASE',
                ucfirst(Manager::getPlayerName($userid)) . " upgraded {$bRow['name']} to Lv {$nextLvl} ({$nextStats['capacity']} supply pts, -{$nextStats['lossBufferPct']}% transit loss buffer, {$cost} pts)."
            );

            $this->touchCampaign($campaignId);
            $this->conn->commit();
            return [
                'buildingId' => $buildingId,
                'level' => $nextLvl,
                'capacity' => $nextStats['capacity'],
                'lossBufferPct' => $nextStats['lossBufferPct'],
                'cost' => $cost,
                'treasury' => $newTreasury,
            ];
        } catch (Throwable $e) {
            $this->conn->rollback();
            throw $e;
        }
    }

    /**
     * Compute the full shortest-loss uninterrupted supply network for all joined players (or one player).
     * - 5% loss per Jump Gate -> Jump Gate hop
     * - 10% loss per 1.0u non-gate hop (within 2.0u)
     * - Supply Base levels (1..4) absorb 0% / 10% / 20% / 30% transit loss & scale capacity (1000/1500/2200/3200)
     * - Blocked by enemy-owned systems or enemy Admiral fleets; raided (siphoned) by enemy Raid Commander fleets.
     *
     * @return array<int, array<string, mixed>>
     */
    public function computeSupplyNetwork(int $campaignId, ?int $filterPlayerId = null): array
    {
        $wStmt = $this->conn->prepare("SELECT map_width FROM campaign WHERE id = ?");
        $wStmt->bind_param('i', $campaignId);
        $wStmt->execute();
        $mwRow = $wStmt->get_result()->fetch_assoc();
        $wStmt->close();
        $mw = (int)($mwRow['map_width'] ?? 12);
        $gridStep = $mw > 50 ? 10.0 : ($mw > 25 ? 5.0 : 1.0);

        $systems = [];
        $homesByPlayer = [];
        $sStmt = $this->conn->prepare(
            "SELECT local_system_id, name, x, y, owner_playerid, is_homeworld FROM campaign_system WHERE campaign_id = ?"
        );
        $sStmt->bind_param('i', $campaignId);
        $sStmt->execute();
        $sRes = $sStmt->get_result();
        while ($sr = $sRes->fetch_assoc()) {
            $sid = (int)$sr['local_system_id'];
            $owner = $sr['owner_playerid'] !== null ? (int)$sr['owner_playerid'] : null;
            $systems[$sid] = [
                'id' => $sid,
                'name' => (string)$sr['name'],
                'x' => (float)$sr['x'],
                'y' => (float)$sr['y'],
                'ownerPlayerId' => $owner,
                'isHomeworld' => (int)$sr['is_homeworld'] === 1,
            ];
            if ($owner !== null && (int)$sr['is_homeworld'] === 1) {
                $homesByPlayer[$owner][] = $sid;
            }
        }
        $sStmt->close();

        // Build directed/undirected supply graph edges using per-campaign economy rules:
        // Gate hops = supplyGateLossPct (default 0%), Non-gate HSB hops (<= 2.0u) = supplyNonGateLossPct * dist_u (default 10%/u)
        $econCfg = $this->getCampaignEconomyConfig($campaignId);
        $econRules = $econCfg['rules'];
        $gateLoss = (float)($econRules['supplyGateLossPct'] ?? self::SUPPLY_REPAIR_RULES['gateHopLossPct']);
        $hsbLossPerU = (float)($econRules['supplyNonGateLossPct'] ?? self::SUPPLY_REPAIR_RULES['nonGateLossPctPerUnit']);
        $adj = [];
        $gatePairs = [];
        $gStmt = $this->conn->prepare("SELECT from_system_id, to_system_id FROM campaign_jump_gate WHERE campaign_id = ?");
        $gStmt->bind_param('i', $campaignId);
        $gStmt->execute();
        $gRes = $gStmt->get_result();
        while ($g = $gRes->fetch_assoc()) {
            $a = (int)$g['from_system_id'];
            $b = (int)$g['to_system_id'];
            if (!isset($systems[$a]) || !isset($systems[$b])) continue;
            $du = round(hypot($systems[$a]['x'] - $systems[$b]['x'], $systems[$a]['y'] - $systems[$b]['y']) / $gridStep, 2);
            $adj[$a][] = ['to' => $b, 'loss' => $gateLoss, 'kind' => 'GATE', 'dist' => $du];
            $adj[$b][] = ['to' => $a, 'loss' => $gateLoss, 'kind' => 'GATE', 'dist' => $du];
            $gatePairs["{$a}:{$b}"] = true;
            $gatePairs["{$b}:{$a}"] = true;
        }
        $gStmt->close();

        $sysIds = array_keys($systems);
        $cnt = count($sysIds);
        for ($i = 0; $i < $cnt; $i++) {
            $a = $sysIds[$i];
            for ($j = $i + 1; $j < $cnt; $j++) {
                $b = $sysIds[$j];
                if (isset($gatePairs["{$a}:{$b}"])) continue;
                $du = hypot($systems[$a]['x'] - $systems[$b]['x'], $systems[$a]['y'] - $systems[$b]['y']) / $gridStep;
                if ($du <= 2.0 + 1e-6) {
                    $loss = round($du * $hsbLossPerU, 1);
                    $adj[$a][] = ['to' => $b, 'loss' => $loss, 'kind' => 'HSB', 'dist' => round($du, 2)];
                    $adj[$b][] = ['to' => $a, 'loss' => $loss, 'kind' => 'HSB', 'dist' => round($du, 2)];
                }
            }
        }

        // Load active Supply Bases
        $basesByPlayer = [];
        $sbStmt = $this->conn->prepare(
            "SELECT id, playerid, local_system_id, name, state_json FROM campaign_building
             WHERE campaign_id = ? AND building_type = 'supply_base' AND status = 'ACTIVE'"
        );
        if ($sbStmt) {
            $sbStmt->bind_param('i', $campaignId);
            $sbStmt->execute();
            $sbRes = $sbStmt->get_result();
            while ($sb = $sbRes->fetch_assoc()) {
                $pid = (int)$sb['playerid'];
                $st = json_decode((string)($sb['state_json'] ?? '{}'), true);
                if (!is_array($st)) $st = [];
                $lvl = max(1, (int)($st['level'] ?? 1));
                $stats = self::computeSupplyBaseStats($lvl, $econRules);
                $basesByPlayer[$pid][] = [
                    'buildingId' => (int)$sb['id'],
                    'systemId' => (int)$sb['local_system_id'],
                    'systemName' => $systems[(int)$sb['local_system_id']]['name'] ?? ('System #' . (int)$sb['local_system_id']),
                    'name' => (string)$sb['name'],
                    'level' => $stats['level'],
                    'maxLevel' => $stats['maxLevel'],
                    'capacity' => $stats['capacity'],
                    'lossBufferPct' => $stats['lossBufferPct'],
                    'nextUpgradeCost' => $stats['nextUpgradeCost'],
                    'used' => 0,
                    'lost' => 0,
                ];
            }
            $sbStmt->close();
        }

        // Load fleets, their commanders (to distinguish Admiral blockades vs Raid Commander siphoning), and ships
        $fleetsById = [];
        $fleetsByPlayer = [];
        $admiralSysByPlayer = []; // [sysId][pid] = true
        $raiderSysByPlayer = [];  // [sysId][pid] = fleetName
        $cmdByFleet = [];
        try {
            $cStmt = $this->conn->prepare(
                "SELECT fleet_id, rank, name FROM campaign_commander WHERE campaign_id = ? AND fleet_id IS NOT NULL"
            );
            if ($cStmt) {
                $cStmt->bind_param('i', $campaignId);
                $cStmt->execute();
                $cRes = $cStmt->get_result();
                while ($cr = $cRes->fetch_assoc()) {
                    $cmdByFleet[(int)$cr['fleet_id']] = [
                        'rank' => strtoupper((string)$cr['rank']) === 'RAID_COMMANDER' ? 'RAID_COMMANDER' : 'ADMIRAL',
                        'name' => (string)$cr['name'],
                    ];
                }
                $cStmt->close();
            }
        } catch (Throwable $e) {
            // table not migrated yet
        }

        $fStmt = $this->conn->prepare(
            "SELECT id, playerid, name, local_system_id FROM campaign_fleet WHERE campaign_id = ? AND status = 'ACTIVE'"
        );
        if ($fStmt) {
            $fStmt->bind_param('i', $campaignId);
            $fStmt->execute();
            $fRes = $fStmt->get_result();
            while ($fr = $fRes->fetch_assoc()) {
                $fid = (int)$fr['id'];
                $pid = (int)$fr['playerid'];
                $sid = (int)$fr['local_system_id'];
                $cmd = $cmdByFleet[$fid] ?? null;
                $fleetsById[$fid] = [
                    'id' => $fid,
                    'playerId' => $pid,
                    'name' => (string)$fr['name'],
                    'systemId' => $sid,
                    'systemName' => $systems[$sid]['name'] ?? ("System #{$sid}"),
                    'demand' => 0,
                    'shipPoints' => 0,
                    'shipCount' => 0,
                ];
                $fleetsByPlayer[$pid][] = $fid;
                if ($cmd && $cmd['rank'] === 'RAID_COMMANDER') {
                    $raiderSysByPlayer[$sid][$pid] = (string)$fr['name'];
                } elseif ($cmd && $cmd['rank'] === 'ADMIRAL') {
                    $admiralSysByPlayer[$sid][$pid] = true;
                }
            }
            $fStmt->close();
        }

        // Accumulate per-fleet supply demand (fighters + missiles/ordnance + standard repairs)
        $shStmt = $this->conn->prepare(
            "SELECT fleet_id, point_cost, hull_percent, state_json FROM campaign_ship
             WHERE campaign_id = ? AND fleet_id IS NOT NULL AND status IN ('DEPLOYED', 'DAMAGED')"
        );
        if ($shStmt) {
            $shStmt->bind_param('i', $campaignId);
            $shStmt->execute();
            $shRes = $shStmt->get_result();
            while ($sr = $shRes->fetch_assoc()) {
                $fid = (int)$sr['fleet_id'];
                if (!isset($fleetsById[$fid])) continue;
                $st = json_decode((string)($sr['state_json'] ?? '{}'), true);
                if (!is_array($st)) $st = [];
                $pts = (int)$sr['point_cost'];
                $hp = (int)$sr['hull_percent'];
                $fleetsById[$fid]['shipPoints'] += $pts;
                $fleetsById[$fid]['shipCount']++;
                $fleetsById[$fid]['demand'] += self::computeShipSupplyDemand($pts, $hp, $st);
            }
            $shStmt->close();
        }

        // Determine players to compute
        $playerIds = [];
        if ($filterPlayerId !== null && $filterPlayerId > 0) {
            $playerIds = [$filterPlayerId];
        } else {
            $pStmt = $this->conn->prepare(
                "SELECT playerid FROM campaign_player WHERE campaign_id = ? AND playerid IS NOT NULL AND invite_status = 'JOINED'"
            );
            if ($pStmt) {
                $pStmt->bind_param('i', $campaignId);
                $pStmt->execute();
                $pRes = $pStmt->get_result();
                while ($pr = $pRes->fetch_assoc()) {
                    $playerIds[] = (int)$pr['playerid'];
                }
                $pStmt->close();
            }
        }

        $raidSiphonPct = (float)self::SUPPLY_REPAIR_RULES['raidSiphonPct'];
        $raidMinCredits = (int)self::SUPPLY_REPAIR_RULES['raidMinCredits'];
        $results = [];

        foreach ($playerIds as $pid) {
            $bases = $basesByPlayer[$pid] ?? [];
            // Fallback to Homeworld virtual Lv 1 supply base if none exists
            if (empty($bases) && !empty($homesByPlayer[$pid])) {
                $hwSid = (int)$homesByPlayer[$pid][0];
                $st1 = self::computeSupplyBaseStats(1, $econRules);
                $bases[] = [
                    'buildingId' => 0,
                    'systemId' => $hwSid,
                    'systemName' => $systems[$hwSid]['name'] ?? ("System #{$hwSid}"),
                    'name' => 'Homeworld Supply Depot',
                    'level' => 1,
                    'maxLevel' => $st1['maxLevel'],
                    'capacity' => $st1['capacity'],
                    'lossBufferPct' => 0,
                    'nextUpgradeCost' => null,
                    'used' => 0,
                    'lost' => 0,
                ];
            }

            // Dijkstra from each base across uninterrupted systems (enemy-owned systems & enemy Admiral fleets block transit)
            $isBlocked = function (int $sid, int $destSid) use ($systems, $admiralSysByPlayer, $pid): bool {
                if ($sid === $destSid) return false;
                $owner = $systems[$sid]['ownerPlayerId'] ?? null;
                if ($owner !== null && $owner !== $pid) return true;
                if (!empty($admiralSysByPlayer[$sid])) {
                    foreach ($admiralSysByPlayer[$sid] as $otherPid => $_) {
                        if ((int)$otherPid !== $pid) return true;
                    }
                }
                return false;
            };

            $runDijkstra = function (int $startSid) use ($adj, $systems, $isBlocked): array {
                $dist = [$startSid => 0.0];
                $prev = [];
                $visited = [];
                while (true) {
                    $u = null;
                    $best = INF;
                    foreach ($dist as $node => $d) {
                        if (!isset($visited[$node]) && $d < $best) {
                            $best = $d;
                            $u = $node;
                        }
                    }
                    if ($u === null) break;
                    $visited[$u] = true;
                    if ($u !== $startSid && $isBlocked($u, -1)) {
                        continue;
                    }
                    foreach ($adj[$u] ?? [] as $edge) {
                        $v = (int)$edge['to'];
                        $alt = $best + (float)$edge['loss'];
                        if ($alt < ($dist[$v] ?? INF)) {
                            $dist[$v] = $alt;
                            $prev[$v] = ['from' => $u, 'kind' => $edge['kind'], 'loss' => $edge['loss'], 'dist' => $edge['dist']];
                        }
                    }
                }
                return ['dist' => $dist, 'prev' => $prev];
            };

            $basePaths = [];
            foreach ($bases as $bIdx => $base) {
                $basePaths[$bIdx] = $runDijkstra((int)$base['systemId']);
            }

            // Evaluate best supply base & route for every active fleet of this player
            $fleetRoutes = [];
            $fids = $fleetsByPlayer[$pid] ?? [];
            foreach ($fids as $fid) {
                $fl = $fleetsById[$fid];
                if ($fl['shipCount'] <= 0) continue;
                $destSid = (int)$fl['systemId'];

                $candidates = [];
                foreach ($bases as $bIdx => $base) {
                    $dMap = $basePaths[$bIdx]['dist'];
                    if (!isset($dMap[$destSid])) continue;
                    $rawLoss = round((float)$dMap[$destSid], 1);

                    // Reconstruct path & detect enemy Raid Commander fleets along transit systems
                    $pathNodes = [$destSid];
                    $cur = $destSid;
                    $pMap = $basePaths[$bIdx]['prev'];
                    $guard = 0;
                    while ($cur !== (int)$base['systemId'] && isset($pMap[$cur]) && $guard < 64) {
                        $cur = (int)$pMap[$cur]['from'];
                        array_unshift($pathNodes, $cur);
                        $guard++;
                    }

                    $raidersOnPath = [];
                    foreach ($pathNodes as $pSid) {
                        if (!empty($raiderSysByPlayer[$pSid])) {
                            foreach ($raiderSysByPlayer[$pSid] as $rPid => $rFleetName) {
                                if ((int)$rPid !== $pid) {
                                    $raidersOnPath[] = [
                                        'systemId' => $pSid,
                                        'systemName' => $systems[$pSid]['name'] ?? ("System #{$pSid}"),
                                        'raiderPlayerId' => (int)$rPid,
                                        'raiderFleetName' => $rFleetName,
                                    ];
                                }
                            }
                        }
                    }

                    $raidPenalty = count($raidersOnPath) * $raidSiphonPct;
                    $effLoss = min(95.0, round(max(0.0, $rawLoss - (float)$base['lossBufferPct']) + $raidPenalty, 1));
                    $candidates[] = [
                        'baseIdx' => $bIdx,
                        'baseBuildingId' => $base['buildingId'],
                        'baseSystemId' => $base['systemId'],
                        'baseName' => $base['name'],
                        'baseLevel' => $base['level'],
                        'path' => $pathNodes,
                        'hops' => max(0, count($pathNodes) - 1),
                        'rawLossPct' => $rawLoss,
                        'lossPct' => $effLoss,
                        'raidedBy' => $raidersOnPath,
                    ];
                }
                usort($candidates, fn($a, $b) => $a['lossPct'] <=> $b['lossPct']);
                $primary = $candidates[0] ?? null;

                $fleetRoutes[] = [
                    'fleetId' => $fid,
                    'fleetName' => $fl['name'],
                    'systemId' => $destSid,
                    'systemName' => $fl['systemName'],
                    'shipCount' => $fl['shipCount'],
                    'shipPoints' => $fl['shipPoints'],
                    'demand' => $fl['demand'],
                    'baseIdx' => $primary ? $primary['baseIdx'] : null,
                    'baseBuildingId' => $primary ? $primary['baseBuildingId'] : null,
                    'baseSystemId' => $primary ? $primary['baseSystemId'] : null,
                    'baseName' => $primary ? $primary['baseName'] : null,
                    'baseLevel' => $primary ? $primary['baseLevel'] : null,
                    'path' => $primary ? $primary['path'] : [],
                    'hops' => $primary ? $primary['hops'] : 0,
                    'rawLossPct' => $primary ? $primary['rawLossPct'] : 100.0,
                    'lossPct' => $primary ? $primary['lossPct'] : 100.0,
                    'raidedBy' => $primary ? $primary['raidedBy'] : [],
                    'candidates' => $candidates,
                    'contributions' => [],
                    'usedSupply' => 0,
                    'lostSupply' => 0,
                    'supplied' => false,
                    'status' => $primary === null ? 'CUT_OFF' : 'SUPPLIED',
                ];
            }

            // Allocate base capacity to fleets (lowest primary loss % first), allowing multiple bases to converge
            usort($fleetRoutes, fn($a, $b) => $a['lossPct'] <=> $b['lossPct']);
            $raidedVolumeByRaiderSys = []; // [raiderPid][systemId] => total supply pts passing through
            foreach ($fleetRoutes as &$fr) {
                $cands = $fr['candidates'];
                unset($fr['candidates']);
                if (empty($cands)) {
                    $fr['supplied'] = false;
                    $fr['status'] = 'CUT_OFF';
                    continue;
                }

                $demand = (int)$fr['demand'];
                if ($demand <= 0) {
                    // Fleet has 0 repair/fighter/missile demand this turn; primary corridor is intact
                    $c0 = $cands[0];
                    $fr['contributions'][] = [
                        'baseBuildingId' => $c0['baseBuildingId'],
                        'baseSystemId' => $c0['baseSystemId'],
                        'baseName' => $c0['baseName'],
                        'baseLevel' => $c0['baseLevel'],
                        'path' => $c0['path'],
                        'lossPct' => $c0['lossPct'],
                        'usedSupply' => 0,
                        'lostSupply' => 0,
                        'raidedBy' => $c0['raidedBy'],
                    ];
                    $fr['supplied'] = true;
                    $fr['status'] = !empty($c0['raidedBy']) ? 'RAIDED' : 'SUPPLIED';
                    if (!empty($c0['raidedBy'])) {
                        foreach ($c0['raidedBy'] as $rb) {
                            $rPid = (int)$rb['raiderPlayerId'];
                            $rSid = (int)$rb['systemId'];
                            $raidedVolumeByRaiderSys[$rPid][$rSid] = ($raidedVolumeByRaiderSys[$rPid][$rSid] ?? 0);
                        }
                    }
                    continue;
                }

                // Converge across reachable Supply Bases in order of lowest loss % until demand is satisfied
                $remainingDemand = $demand;
                $totalUsed = 0;
                $totalLost = 0;
                $allRaiders = [];

                foreach ($cands as $cand) {
                    if ($remainingDemand <= 0) break;
                    $bIdx = $cand['baseIdx'];
                    $avail = max(0, $bases[$bIdx]['capacity'] - $bases[$bIdx]['used'] - $bases[$bIdx]['lost']);
                    if ($avail <= 0) continue;

                    $effFactor = max(0.05, 1.0 - ($cand['lossPct'] / 100.0));
                    $rawDraw = (int)ceil($remainingDemand / $effFactor);
                    if ($avail >= $rawDraw) {
                        $used = $remainingDemand;
                        $lost = max(0, $rawDraw - $used);
                    } else {
                        $used = (int)floor($avail * $effFactor);
                        $lost = max(0, $avail - $used);
                    }
                    if ($used <= 0 && $lost <= 0) continue;

                    $bases[$bIdx]['used'] += $used;
                    $bases[$bIdx]['lost'] += $lost;
                    $totalUsed += $used;
                    $totalLost += $lost;
                    $remainingDemand = max(0, $remainingDemand - $used);

                    $fr['contributions'][] = [
                        'baseBuildingId' => $cand['baseBuildingId'],
                        'baseSystemId' => $cand['baseSystemId'],
                        'baseName' => $cand['baseName'],
                        'baseLevel' => $cand['baseLevel'],
                        'path' => $cand['path'],
                        'lossPct' => $cand['lossPct'],
                        'usedSupply' => $used,
                        'lostSupply' => $lost,
                        'raidedBy' => $cand['raidedBy'],
                    ];

                    if (!empty($cand['raidedBy'])) {
                        $corridorVal = $used + $lost;
                        foreach ($cand['raidedBy'] as $rb) {
                            $allRaiders[] = $rb;
                            $rPid = (int)$rb['raiderPlayerId'];
                            $rSid = (int)$rb['systemId'];
                            $raidedVolumeByRaiderSys[$rPid][$rSid] = ($raidedVolumeByRaiderSys[$rPid][$rSid] ?? 0) + $corridorVal;
                        }
                    }
                }

                $fr['usedSupply'] = $totalUsed;
                $fr['lostSupply'] = $totalLost;
                $fr['raidedBy'] = $allRaiders;
                if (($totalUsed + $totalLost) > 0) {
                    $fr['lossPct'] = round(($totalLost / ($totalUsed + $totalLost)) * 100.0, 1);
                }
                if (count($fr['contributions']) > 1) {
                    $fr['baseName'] = implode(' + ', array_map(fn($c) => $c['baseName'] . ' (Lv ' . $c['baseLevel'] . ')', $fr['contributions']));
                    $fr['baseLevel'] = null;
                } elseif (count($fr['contributions']) === 1) {
                    $fr['baseName'] = $fr['contributions'][0]['baseName'];
                    $fr['baseLevel'] = $fr['contributions'][0]['baseLevel'];
                    $fr['path'] = $fr['contributions'][0]['path'];
                }

                if ($remainingDemand <= 0) {
                    $fr['supplied'] = true;
                    $fr['status'] = !empty($allRaiders) ? 'RAIDED' : 'SUPPLIED';
                } elseif ($totalUsed > 0) {
                    $fr['supplied'] = true;
                    $fr['status'] = 'SHORT';
                } else {
                    $fr['supplied'] = false;
                    $fr['status'] = 'SHORT';
                }
            }
            unset($fr);

            // Deduplicate baseline raid siphon per unique (raider, raided system)
            $siphonsByRaider = [];
            foreach ($raidedVolumeByRaiderSys as $rPid => $sysVolMap) {
                foreach ($sysVolMap as $rSid => $vol) {
                    $siphonPts = max($raidMinCredits, (int)round($vol * ($raidSiphonPct / 100.0)));
                    $siphonsByRaider[(int)$rPid] = ($siphonsByRaider[(int)$rPid] ?? 0) + $siphonPts;
                }
            }

            // Compute total deliverable supply points present at each fleet's system across all reachable bases
            foreach ($fleetRoutes as &$frP) {
                $presentPts = 0;
                $presentLost = 0;
                $reachCount = 0;
                $destSid = (int)$frP['systemId'];
                foreach ($bases as $bIdx => $base) {
                    $dMap = $basePaths[$bIdx]['dist'];
                    if (!isset($dMap[$destSid])) continue;
                    $rawLoss = round((float)$dMap[$destSid], 1);
                    $pathNodes = [$destSid];
                    $cur = $destSid;
                    $pMap = $basePaths[$bIdx]['prev'];
                    $guard = 0;
                    while ($cur !== (int)$base['systemId'] && isset($pMap[$cur]) && $guard < 64) {
                        $cur = (int)$pMap[$cur]['from'];
                        array_unshift($pathNodes, $cur);
                        $guard++;
                    }
                    $rCnt = 0;
                    foreach ($pathNodes as $pSid) {
                        if (!empty($raiderSysByPlayer[$pSid])) {
                            foreach ($raiderSysByPlayer[$pSid] as $rPid => $_) {
                                if ((int)$rPid !== $pid) $rCnt++;
                            }
                        }
                    }
                    $effLoss = min(95.0, round(max(0.0, $rawLoss - (float)$base['lossBufferPct']) + ($rCnt * $raidSiphonPct), 1));
                    $effFactor = max(0.05, 1.0 - ($effLoss / 100.0));
                    $bCap = (int)$base['capacity'];
                    $deliv = (int)floor($bCap * $effFactor);
                    $presentPts += $deliv;
                    $presentLost += max(0, $bCap - $deliv);
                    $reachCount++;
                }
                $frP['presentSupply'] = $presentPts;
                $frP['presentLostSupply'] = $presentLost;
                $frP['reachableBaseCount'] = $reachCount;
            }
            unset($frP);

            $totalCap = 0;
            $totalUsed = 0;
            $totalLost = 0;
            foreach ($bases as &$bRef) {
                $bRef['available'] = max(0, $bRef['capacity'] - $bRef['used'] - $bRef['lost']);
                $totalCap += $bRef['capacity'];
                $totalUsed += $bRef['used'];
                $totalLost += $bRef['lost'];
            }
            unset($bRef);

            // Build supplied system set for buildings & unassigned ships
            $suppliedSystems = [];
            foreach ($basePaths as $bp) {
                foreach ($bp['dist'] as $sid => $loss) {
                    if ($loss < 95.0) {
                        $suppliedSystems[(int)$sid] = true;
                    }
                }
            }

            $results[$pid] = [
                'totalCapacity' => $totalCap,
                'usedSupply' => $totalUsed,
                'lostSupply' => $totalLost,
                'availableSupply' => max(0, $totalCap - $totalUsed - $totalLost),
                'bases' => $bases,
                'fleetRoutes' => $fleetRoutes,
                'suppliedSystems' => array_keys($suppliedSystems),
                'siphonsByRaider' => $siphonsByRaider,
                'totalRaidedCredits' => array_sum($siphonsByRaider),
            ];
        }

        return $results;
    }

    public function checkSupplyLines(int $campaignId): void
    {
        $network = $this->computeSupplyNetwork($campaignId);

        $suppliedFleetIds = [];
        $suppliedSystemsByPlayer = [];
        foreach ($network as $pid => $pNet) {
            foreach ($pNet['suppliedSystems'] as $sid) {
                $suppliedSystemsByPlayer[$pid][(int)$sid] = true;
            }
            foreach ($pNet['fleetRoutes'] as $fr) {
                if (!empty($fr['supplied'])) {
                    $suppliedFleetIds[(int)$fr['fleetId']] = true;
                }
            }
        }

        // Update ships based on their fleet's supply allocation (or system reach if unassigned)
        $shipStmt = $this->conn->prepare(
            "SELECT id, playerid, fleet_id, local_system_id, in_supply
             FROM campaign_ship
             WHERE campaign_id = ? AND status IN ('DEPLOYED', 'DAMAGED') AND local_system_id IS NOT NULL"
        );
        $shipStmt->bind_param('i', $campaignId);
        $shipStmt->execute();
        $shipRes = $shipStmt->get_result();
        $shipUpdates = [];
        while ($sh = $shipRes->fetch_assoc()) {
            $pid = (int)$sh['playerid'];
            $fid = $sh['fleet_id'] !== null ? (int)$sh['fleet_id'] : 0;
            $sid = (int)$sh['local_system_id'];
            $nextSupply = $fid > 0
                ? (isset($suppliedFleetIds[$fid]) ? 1 : 0)
                : (isset($suppliedSystemsByPlayer[$pid][$sid]) ? 1 : 0);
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

        // Update buildings based on reachable uninterrupted supply corridor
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
            $nextSupply = isset($suppliedSystemsByPlayer[$pid][$sid]) ? 1 : 0;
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

        // Repair buildings in supply (restore DAMAGED/inoperative buildings to ACTIVE once hull reaches 100%)
        $this->conn->query(
            "UPDATE campaign_building
             SET hull_percent = LEAST(100, hull_percent + 25),
                 status = CASE WHEN status = 'DAMAGED' AND hull_percent + 25 >= 100 THEN 'ACTIVE' ELSE status END
             WHERE campaign_id = " . (int)$campaignId . " AND in_supply = 1 AND hull_percent < 100"
        );

        // Increment build orders (decrement turns_remaining)
        $this->conn->query(
            "UPDATE campaign_ship
             SET turns_remaining = GREATEST(0, turns_remaining - 1),
                 status = CASE WHEN turns_remaining <= 1 THEN 'BUILT' ELSE 'IN_BUILD' END
             WHERE campaign_id = " . (int)$campaignId . " AND status = 'IN_BUILD'"
        );

        // Auto-form flank-speed Reinforcement Convoys for newly BUILT ships designated to reinforce a fleet
        try {
            $rfStmt = $this->conn->prepare(
                "SELECT id, playerid, local_system_id, reinforce_target_fleet_id
                 FROM campaign_ship
                 WHERE campaign_id = ? AND status = 'BUILT' AND fleet_id IS NULL AND reinforce_target_fleet_id IS NOT NULL
                 ORDER BY id ASC"
            );
            if ($rfStmt) {
                $rfStmt->bind_param('i', $campaignId);
                $rfStmt->execute();
                $rfRes = $rfStmt->get_result();
                $groups = [];
                while ($r = $rfRes->fetch_assoc()) {
                    $key = (int)$r['playerid'] . ':' . (int)$r['local_system_id'] . ':' . (int)$r['reinforce_target_fleet_id'];
                    if (!isset($groups[$key])) {
                        $groups[$key] = [
                            'playerid' => (int)$r['playerid'],
                            'systemId' => (int)$r['local_system_id'],
                            'targetFleetId' => (int)$r['reinforce_target_fleet_id'],
                            'shipIds' => [],
                        ];
                    }
                    $groups[$key]['shipIds'][] = (int)$r['id'];
                }
                $rfStmt->close();

                if (!empty($groups)) {
                    $econCfg = $this->getCampaignEconomyConfig($campaignId);
                    $now = time();
                    foreach ($groups as $grp) {
                        $pid = $grp['playerid'];
                        $sysId = $grp['systemId'];
                        $targetId = $grp['targetFleetId'];

                        $tStmt = $this->conn->prepare(
                            "SELECT id, name, local_system_id FROM campaign_fleet
                             WHERE id = ? AND campaign_id = ? AND playerid = ? AND status = 'ACTIVE' LIMIT 1"
                        );
                        $tStmt->bind_param('iii', $targetId, $campaignId, $pid);
                        $tStmt->execute();
                        $tRow = $tStmt->get_result()->fetch_assoc();
                        $tStmt->close();

                        if (!$tRow) {
                            // Target fleet no longer exists; leave ships as normal BUILT ships
                            $clr = $this->conn->prepare("UPDATE campaign_ship SET reinforce_target_fleet_id = NULL WHERE id = ?");
                            foreach ($grp['shipIds'] as $sid) {
                                $clr->bind_param('i', $sid);
                                $clr->execute();
                            }
                            $clr->close();
                            continue;
                        }

                        $convoyName = mb_substr('Reinforcements → ' . $tRow['name'], 0, 100);
                        $insF = $this->conn->prepare(
                            "INSERT INTO campaign_fleet (campaign_id, playerid, name, local_system_id, status, stance, reinforce_target_fleet_id, hex_col, hex_row, created_at)
                             VALUES (?, ?, ?, ?, 'ACTIVE', 'FAST_MOVE', ?, 14, 14, ?)"
                        );
                        $insF->bind_param('iisiii', $campaignId, $pid, $convoyName, $sysId, $targetId, $now);
                        $insF->execute();
                        $convoyId = (int)$this->conn->insert_id;
                        $insF->close();

                        $uSh = $this->conn->prepare(
                            "UPDATE campaign_ship SET fleet_id = ?, status = 'DEPLOYED', reinforce_target_fleet_id = NULL WHERE id = ?"
                        );
                        foreach ($grp['shipIds'] as $sid) {
                            $uSh->bind_param('ii', $convoyId, $sid);
                            $uSh->execute();
                        }
                        $uSh->close();

                        if ((int)$tRow['local_system_id'] === $sysId) {
                            $this->mergeConvoyIntoTargetFleet($campaignId, $pid, $convoyId, $targetId, (string)$tRow['name'], $econCfg['rules']);
                        } else {
                            $cnt = count($grp['shipIds']);
                            $this->logActivity(
                                $campaignId,
                                $pid,
                                'REINFORCEMENT_LAUNCHED',
                                "Launched {$cnt} reinforcement ship(s) at flank speed toward {$tRow['name']}."
                            );
                        }
                    }
                }
            }
        } catch (Throwable $e) {
            // Column not migrated yet — skip convoy bundling
        }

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

    public function runLogisticsTick(int $campaignId): void
    {
        // Income & upkeep are applied during Clean Up (PostCombatRepairPhase::onEnter).
        // Logistics increments the turn counter as the campaign rolls into the next turn.
        $this->conn->query("UPDATE campaign SET current_turn = current_turn + 1 WHERE id = " . (int)$campaignId);
    }
}
