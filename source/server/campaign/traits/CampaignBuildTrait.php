<?php

trait CampaignBuildTrait
{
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
                // No fleet count cap — mobile movement & player tactical control are gated by Admirals & Raid Commanders.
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
            $this->unassignCommanderFromFleet($fleetId);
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
        int $pointCost,
        ?int $reinforceTargetFleetId = null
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
            $cleanTargetFleetId = $this->validateReinforceTargetFleet($campaignId, $userid, $reinforceTargetFleetId);
            $ins = false;
            try {
                $ins = $this->conn->prepare(
                    "INSERT INTO campaign_ship
                        (campaign_id, playerid, fleet_id, reinforce_target_fleet_id, local_system_id, phpclass, ship_class, name, point_cost, status, hull_percent, turns_remaining, in_supply, created_at)
                     VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, 'IN_BUILD', 100, ?, 1, ?)"
                );
            } catch (Throwable $e) {
                $ins = false;
            }
            if ($ins) {
                $ins->bind_param('iiiisssiii', $campaignId, $userid, $cleanTargetFleetId, $localSystemId, $cleanPhp, $cleanClass, $cleanName, $cost, $turns, $now);
                $ins->execute();
                $shipId = (int)$this->conn->insert_id;
                $ins->close();
            } else {
                $ins = $this->conn->prepare(
                    "INSERT INTO campaign_ship
                        (campaign_id, playerid, fleet_id, local_system_id, phpclass, ship_class, name, point_cost, status, hull_percent, turns_remaining, in_supply, created_at)
                     VALUES (?, ?, NULL, ?, ?, ?, ?, ?, 'IN_BUILD', 100, ?, 1, ?)"
                );
                $ins->bind_param('iiisssiii', $campaignId, $userid, $localSystemId, $cleanPhp, $cleanClass, $cleanName, $cost, $turns, $now);
                $ins->execute();
                $shipId = (int)$this->conn->insert_id;
                $ins->close();
            }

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
    public function queueShipBuildsBatch(
        int $campaignId,
        int $userid,
        int $systemId,
        array $ships,
        ?int $reinforceTargetFleetId = null
    ): array {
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
            $cleanTargetFleetId = $this->validateReinforceTargetFleet($campaignId, $userid, $reinforceTargetFleetId);
            $shipIds = [];
            $ins = false;
            try {
                $ins = $this->conn->prepare(
                    "INSERT INTO campaign_ship
                        (campaign_id, playerid, fleet_id, reinforce_target_fleet_id, local_system_id, phpclass, ship_class, name, point_cost, status, hull_percent, turns_remaining, in_supply, state_json, created_at)
                     VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, 'IN_BUILD', 100, ?, 1, ?, ?)"
                );
            } catch (Throwable $e) {
                $ins = false;
            }
            if ($ins) {
                foreach ($cleanShips as $cs) {
                    $ins->bind_param(
                        'iiiisssiisi',
                        $campaignId,
                        $userid,
                        $cleanTargetFleetId,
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
            } else {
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
            }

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
        if ($typeKey === 'fleet_hq') {
            throw new Exception('Fleet HQ is upgraded from your Homeworld panel (not built as a separate orbital station).');
        }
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
}
