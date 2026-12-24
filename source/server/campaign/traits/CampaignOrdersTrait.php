<?php

trait CampaignOrdersTrait
{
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

        $fStmt = false;
        try {
            $fStmt = $this->conn->prepare(
                "SELECT id, local_system_id, stance, reinforce_target_fleet_id FROM campaign_fleet WHERE id = ? AND campaign_id = ? AND playerid = ? LIMIT 1"
            );
        } catch (Throwable $e) {
            $fStmt = false;
        }
        if (!$fStmt) {
            $fStmt = $this->conn->prepare(
                "SELECT id, local_system_id, stance FROM campaign_fleet WHERE id = ? AND campaign_id = ? AND playerid = ? LIMIT 1"
            );
        }
        $fStmt->bind_param('iii', $fleetId, $campaignId, $userid);
        $fStmt->execute();
        $fRow = $fStmt->get_result()->fetch_assoc();
        $fStmt->close();
        if (!$fRow) {
            throw new Exception('Fleet not found or not owned by you.');
        }

        if (isset($fRow['reinforce_target_fleet_id']) && $fRow['reinforce_target_fleet_id'] !== null) {
            throw new Exception('Reinforcement Convoys automatically plot their own flank-speed course and cannot be manually redirected.');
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

        // Require an assigned Admiral or Raid Commander to move a fleet
        $assignedRank = null;
        try {
            $cmdStmt = $this->conn->prepare(
                "SELECT rank FROM campaign_commander WHERE campaign_id = ? AND playerid = ? AND fleet_id = ? LIMIT 1"
            );
            if ($cmdStmt) {
                $cmdStmt->bind_param('iii', $campaignId, $userid, $fleetId);
                $cmdStmt->execute();
                $cmdRow = $cmdStmt->get_result()->fetch_assoc();
                $cmdStmt->close();
                if ($cmdRow) {
                    $assignedRank = strtoupper((string)$cmdRow['rank']) === 'RAID_COMMANDER' ? 'RAID_COMMANDER' : 'ADMIRAL';
                }
            }
        } catch (Throwable $e) {
            // Table not migrated yet — allow movement for legacy DB
            $assignedRank = 'ADMIRAL';
        }
        if ($assignedRank === null) {
            throw new Exception('Fleets must have an assigned Admiral or Raid Commander in the Fleet Manager before they can move.');
        }

        $fromSystemId = (int)$fRow['local_system_id'];
        if ($toSystemId <= 0 || $toSystemId === $fromSystemId) {
            throw new Exception('Please choose a different destination star system.');
        }

        // Load ships in this fleet to check jump capability and commander point cap
        $shStmt = $this->conn->prepare(
            "SELECT phpclass, ship_class, point_cost, status, state_json FROM campaign_ship WHERE campaign_id = ? AND fleet_id = ?"
        );
        $shStmt->bind_param('ii', $campaignId, $fleetId);
        $shStmt->execute();
        $shRes = $shStmt->get_result();
        $shipCount = 0;
        $fleetTotalPts = 0;
        $hasJumpDrive = false;
        while ($sr = $shRes->fetch_assoc()) {
            if (strtoupper((string)$sr['status']) === 'DESTROYED') continue;
            $shipCount++;
            $fleetTotalPts += (int)$sr['point_cost'];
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

        $econCfg = $this->getCampaignEconomyConfig($campaignId);
        $hqStats = $this->getPlayerFleetHqStats($campaignId, $userid, $econCfg['rules']);
        $cmdCap = $assignedRank === 'RAID_COMMANDER' ? (int)$hqStats['raidFleetPoints'] : (int)$hqStats['maxFleetPoints'];
        if ($cmdCap > 0 && $fleetTotalPts > $cmdCap) {
            $rankLabel = $assignedRank === 'RAID_COMMANDER' ? 'Raid Commander' : 'Admiral';
            throw new Exception("This fleet ({$fleetTotalPts} pts) exceeds its {$rankLabel}'s command cap ({$cmdCap} pts). Split ships or assign an Admiral.");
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

        if (empty($orders)) {
            return $this->processReinforcementConvoys($campaignId);
        }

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
        $executed += $this->processReinforcementConvoys($campaignId);
        return $executed;
    }

    private function validateReinforceTargetFleet(int $campaignId, int $userid, ?int $targetFleetId): ?int
    {
        if ($targetFleetId === null || $targetFleetId <= 0) {
            return null;
        }
        $stmt = false;
        try {
            $stmt = $this->conn->prepare(
                "SELECT f.id, f.reinforce_target_fleet_id, c.id AS cmd_id
                 FROM campaign_fleet f
                 LEFT JOIN campaign_commander c ON c.fleet_id = f.id AND c.campaign_id = f.campaign_id
                 WHERE f.id = ? AND f.campaign_id = ? AND f.playerid = ? AND f.status = 'ACTIVE'
                 LIMIT 1"
            );
        } catch (Throwable $e) {
            return null;
        }
        if (!$stmt) return null;
        $stmt->bind_param('iii', $targetFleetId, $campaignId, $userid);
        $stmt->execute();
        $row = $stmt->get_result()->fetch_assoc();
        $stmt->close();
        if (!$row) {
            throw new Exception('Selected reinforcement target fleet was not found.');
        }
        if ($row['reinforce_target_fleet_id'] !== null) {
            throw new Exception('Cannot designate another Reinforcement Convoy as a reinforcement target.');
        }
        if (empty($row['cmd_id'])) {
            throw new Exception('Reinforcements can only be directed to a fleet led by an Admiral or Raid Commander.');
        }
        return (int)$row['id'];
    }

    /**
     * Move all active Reinforcement Convoys at flank speed (re-pathing each turn toward their
     * target fleet's current system) and auto-merge them upon arrival.
     */
    private function processReinforcementConvoys(int $campaignId): int
    {
        $convoys = [];
        try {
            $cStmt = $this->conn->prepare(
                "SELECT id, playerid, name, local_system_id, reinforce_target_fleet_id
                 FROM campaign_fleet
                 WHERE campaign_id = ? AND status = 'ACTIVE' AND reinforce_target_fleet_id IS NOT NULL
                 ORDER BY id ASC"
            );
            if (!$cStmt) return 0;
            $cStmt->bind_param('i', $campaignId);
            $cStmt->execute();
            $cRes = $cStmt->get_result();
            while ($r = $cRes->fetch_assoc()) {
                $convoys[] = $r;
            }
            $cStmt->close();
        } catch (Throwable $e) {
            return 0;
        }

        if (empty($convoys)) return 0;

        $campRow = null;
        $cm = $this->conn->prepare("SELECT map_width FROM campaign WHERE id = ?");
        if ($cm) {
            $cm->bind_param('i', $campaignId);
            $cm->execute();
            $campRow = $cm->get_result()->fetch_assoc();
            $cm->close();
        }
        $mapW = (int)($campRow['map_width'] ?? 12);
        $gridStep = $mapW > 50 ? 10.0 : ($mapW > 25 ? 5.0 : 1.0);

        $sysInfo = [];
        $gatedSysIds = [];
        $sStmt = $this->conn->prepare("SELECT local_system_id, name, x, y, is_homeworld FROM campaign_system WHERE campaign_id = ?");
        $sStmt->bind_param('i', $campaignId);
        $sStmt->execute();
        $sRes = $sStmt->get_result();
        while ($sr = $sRes->fetch_assoc()) {
            $sid = (int)$sr['local_system_id'];
            $sysInfo[$sid] = ['id' => $sid, 'name' => (string)$sr['name'], 'x' => (float)$sr['x'], 'y' => (float)$sr['y']];
            if ((int)$sr['is_homeworld'] === 1) {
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

        $econCfg = $this->getCampaignEconomyConfig($campaignId);
        $moved = 0;

        foreach ($convoys as $cv) {
            $convoyId = (int)$cv['id'];
            $pid = (int)$cv['playerid'];
            $curSys = (int)$cv['local_system_id'];
            $targetId = (int)$cv['reinforce_target_fleet_id'];

            // Verify target fleet still exists & is active
            $tStmt = $this->conn->prepare(
                "SELECT id, name, local_system_id FROM campaign_fleet
                 WHERE id = ? AND campaign_id = ? AND playerid = ? AND status = 'ACTIVE' LIMIT 1"
            );
            $tStmt->bind_param('iii', $targetId, $campaignId, $pid);
            $tStmt->execute();
            $tRow = $tStmt->get_result()->fetch_assoc();
            $tStmt->close();

            if (!$tRow) {
                $clr = $this->conn->prepare("UPDATE campaign_fleet SET reinforce_target_fleet_id = NULL, stance = 'COMBAT_READY' WHERE id = ?");
                $clr->bind_param('i', $convoyId);
                $clr->execute();
                $clr->close();
                continue;
            }

            $targetSys = (int)$tRow['local_system_id'];
            if ($curSys === $targetSys) {
                $this->mergeConvoyIntoTargetFleet($campaignId, $pid, $convoyId, $targetId, (string)$tRow['name'], $econCfg['rules']);
                continue;
            }

            // Check if convoy has a jump-capable ship
            $hasJump = false;
            $shStmt = $this->conn->prepare(
                "SELECT phpclass, ship_class, point_cost, status, state_json FROM campaign_ship WHERE campaign_id = ? AND fleet_id = ?"
            );
            $shStmt->bind_param('ii', $campaignId, $convoyId);
            $shStmt->execute();
            $shRes = $shStmt->get_result();
            $shipCnt = 0;
            while ($sr = $shRes->fetch_assoc()) {
                if (strtoupper((string)$sr['status']) === 'DESTROYED') continue;
                $shipCnt++;
                if ($this->isShipJumpCapable([
                    'phpclass' => $sr['phpclass'],
                    'shipClass' => $sr['ship_class'],
                    'pointCost' => (int)$sr['point_cost'],
                    'state' => json_decode($sr['state_json'] ?? '{}', true) ?: [],
                ])) {
                    $hasJump = true;
                }
            }
            $shStmt->close();
            if ($shipCnt === 0) {
                $this->deleteFleetIfEmpty($convoyId);
                continue;
            }

            // Re-compute fastest route each turn to target fleet's current system
            try {
                $route = $this->computeFleetRoute($sysInfo, $gatedSysIds, $curSys, $targetSys, $hasJump, $gridStep, 'FASTEST');
            } catch (Throwable $e) {
                continue;
            }
            $waypoints = $route['waypoints'] ?? [];
            if (empty($waypoints)) continue;

            // Flank speed: advance along waypoints up to flankSpeed (3.0u) per turn, stopping if entering a hostile system
            $budget = (float)self::SENSOR_RULES['flankSpeed'];
            $spent = 0.0;
            $nextSys = $curSys;
            foreach ($waypoints as $wp) {
                $legDist = max(0.5, (float)($wp['distanceUnits'] ?? 1.0));
                if ($spent > 0.0 && ($spent + $legDist) > $budget + 1e-6) {
                    break;
                }
                $nextSys = (int)$wp['toSystemId'];
                $spent += $legDist;
                if ($nextSys === $targetSys) {
                    break;
                }
                // Stop if an enemy fleet is present in $nextSys (interception)
                $enStmt = $this->conn->prepare(
                    "SELECT id FROM campaign_fleet WHERE campaign_id = ? AND local_system_id = ? AND status = 'ACTIVE' AND playerid != ? LIMIT 1"
                );
                $enStmt->bind_param('iii', $campaignId, $nextSys, $pid);
                $enStmt->execute();
                $hasEnemy = (bool)$enStmt->get_result()->fetch_assoc();
                $enStmt->close();
                if ($hasEnemy) {
                    break;
                }
            }

            if ($nextSys !== $curSys) {
                $uF = $this->conn->prepare("UPDATE campaign_fleet SET local_system_id = ?, stance = 'FAST_MOVE' WHERE id = ?");
                $uF->bind_param('ii', $nextSys, $convoyId);
                $uF->execute();
                $uF->close();

                $uS = $this->conn->prepare("UPDATE campaign_ship SET local_system_id = ? WHERE fleet_id = ?");
                $uS->bind_param('ii', $nextSys, $convoyId);
                $uS->execute();
                $uS->close();
                $moved++;

                // If arrived at target system and no enemy interception, merge immediately
                if ($nextSys === $targetSys) {
                    $enStmt = $this->conn->prepare(
                        "SELECT id FROM campaign_fleet WHERE campaign_id = ? AND local_system_id = ? AND status = 'ACTIVE' AND playerid != ? LIMIT 1"
                    );
                    $enStmt->bind_param('iii', $campaignId, $nextSys, $pid);
                    $enStmt->execute();
                    $hasEnemy = (bool)$enStmt->get_result()->fetch_assoc();
                    $enStmt->close();
                    if (!$hasEnemy) {
                        $this->mergeConvoyIntoTargetFleet($campaignId, $pid, $convoyId, $targetId, (string)$tRow['name'], $econCfg['rules']);
                    }
                }
            }
        }
        return $moved;
    }

    private function mergeConvoyIntoTargetFleet(
        int $campaignId,
        int $userid,
        int $convoyId,
        int $targetFleetId,
        string $targetFleetName,
        array $econRules
    ): void {
        $hqStats = $this->getPlayerFleetHqStats($campaignId, $userid, $econRules);
        $maxCap = (int)$hqStats['maxFleetPoints'];

        // Check if target fleet is led by a Raid Commander (lower cap)
        try {
            $cStmt = $this->conn->prepare(
                "SELECT rank FROM campaign_commander WHERE campaign_id = ? AND fleet_id = ? LIMIT 1"
            );
            if ($cStmt) {
                $cStmt->bind_param('ii', $campaignId, $targetFleetId);
                $cStmt->execute();
                $cr = $cStmt->get_result()->fetch_assoc();
                $cStmt->close();
                if ($cr && strtoupper((string)$cr['rank']) === 'RAID_COMMANDER') {
                    $maxCap = (int)$hqStats['raidFleetPoints'];
                }
            }
        } catch (Throwable $e) {
            // ignore
        }

        $pStmt = $this->conn->prepare(
            "SELECT COALESCE(SUM(point_cost), 0) AS pts FROM campaign_ship WHERE campaign_id = ? AND fleet_id = ? AND status != 'DESTROYED'"
        );
        $pStmt->bind_param('ii', $campaignId, $targetFleetId);
        $pStmt->execute();
        $curPts = (int)($pStmt->get_result()->fetch_assoc()['pts'] ?? 0);
        $pStmt->close();

        $sStmt = $this->conn->prepare(
            "SELECT id, point_cost FROM campaign_ship WHERE campaign_id = ? AND fleet_id = ? AND status != 'DESTROYED' ORDER BY point_cost ASC, id ASC"
        );
        $sStmt->bind_param('ii', $campaignId, $convoyId);
        $sStmt->execute();
        $sRes = $sStmt->get_result();
        $ships = [];
        while ($sr = $sRes->fetch_assoc()) {
            $ships[] = $sr;
        }
        $sStmt->close();

        $mergedCount = 0;
        $uShip = $this->conn->prepare("UPDATE campaign_ship SET fleet_id = ?, reinforce_target_fleet_id = NULL WHERE id = ?");
        foreach ($ships as $sh) {
            $pts = (int)$sh['point_cost'];
            if ($maxCap <= 0 || ($curPts + $pts) <= $maxCap) {
                $sid = (int)$sh['id'];
                $uShip->bind_param('ii', $targetFleetId, $sid);
                $uShip->execute();
                $curPts += $pts;
                $mergedCount++;
            }
        }
        $uShip->close();

        if ($mergedCount > 0) {
            $this->logActivity(
                $campaignId,
                $userid,
                'REINFORCEMENTS_ARRIVED',
                "{$mergedCount} reinforcement ship(s) joined {$targetFleetName}."
            );
        }

        // Delete convoy if empty; otherwise halt overflow ships as a stationary uncommanded fleet
        $this->deleteFleetIfEmpty($convoyId);
        $clr = $this->conn->prepare("UPDATE campaign_fleet SET reinforce_target_fleet_id = NULL, stance = 'COMBAT_READY' WHERE id = ?");
        $clr->bind_param('i', $convoyId);
        $clr->execute();
        $clr->close();
    }
}
