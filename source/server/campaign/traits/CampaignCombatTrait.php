<?php

trait CampaignCombatTrait
{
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

        // Check if an attacker declared a specific system hex / building target in COMBAT_DECLARE
        $chosenAttackTarget = null;
        $declStmt = $this->conn->prepare(
            "SELECT playerid, payload_json FROM campaign_order
             WHERE campaign_id = ? AND turn = ? AND order_type = 'COMBAT_DECLARE'
             ORDER BY id ASC"
        );
        if ($declStmt) {
            $declStmt->bind_param('ii', $campaignId, $turn);
            $declStmt->execute();
            $declRes = $declStmt->get_result();
            while ($dr = $declRes->fetch_assoc()) {
                $dpl = json_decode((string)($dr['payload_json'] ?? '{}'), true);
                if (!is_array($dpl) || (int)($dpl['systemId'] ?? 0) !== $systemId) continue;
                if (strtoupper((string)($dpl['choice'] ?? '')) !== 'ATTACK') continue;
                if (!empty($dpl['attackTarget']) && is_array($dpl['attackTarget'])) {
                    $at = $dpl['attackTarget'];
                    $dPid = (int)$dr['playerid'];
                    // Prefer non-owner attacker's target if both sides declared ATTACK
                    if ($chosenAttackTarget === null || ($sysOwnerPid !== null && $dPid !== $sysOwnerPid)) {
                        $chosenAttackTarget = [
                            'attackerPlayerId' => $dPid,
                            'hexCol'           => isset($at['hexCol']) ? (int)$at['hexCol'] : null,
                            'hexRow'           => isset($at['hexRow']) ? (int)$at['hexRow'] : null,
                            'buildingId'       => !empty($at['buildingId']) ? (int)$at['buildingId'] : null,
                            'targetName'       => isset($at['targetName']) ? (string)$at['targetName'] : null,
                            'targetType'       => isset($at['targetType']) ? (string)$at['targetType'] : null,
                        ];
                    }
                }
            }
            $declStmt->close();
        }

        // Determine battle location hex in the system hex map (28x24, star at 14,12):
        // 1. Attacker's chosen target hex/building (determines terrain & raid target)
        // 2. Fallback: defender's fleet hex (owned system) or random hex (neutral system)
        $battleHexCol = null;
        $battleHexRow = null;
        $starCenterCol = 14;
        $starCenterRow = 12;
        $locationNote = '';

        if ($chosenAttackTarget && $chosenAttackTarget['hexCol'] !== null && $chosenAttackTarget['hexRow'] !== null) {
            $battleHexCol = max(1, min(28, (int)$chosenAttackTarget['hexCol']));
            $battleHexRow = max(1, min(24, (int)$chosenAttackTarget['hexRow']));
            $hexCode = sprintf('%02d%02d', $battleHexCol, $battleHexRow);
            $tLbl = !empty($chosenAttackTarget['targetName']) ? ($chosenAttackTarget['targetName'] . ' · ') : '';
            $locationNote = "Target: {$tLbl}Hex {$hexCode}";
        } elseif ($sysOwnerPid !== null) {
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
                $battleHexCol = 14;
                $battleHexRow = 10;
            }
            $hexCode = sprintf('%02d%02d', $battleHexCol, $battleHexRow);
            $locationNote = "Defender Hex {$hexCode}";
        } else {
            $battleHexCol = random_int(4, 24);
            $battleHexRow = random_int(4, 20);
            $hexCode = sprintf('%02d%02d', $battleHexCol, $battleHexRow);
            $locationNote = "Neutral Random Hex {$hexCode}";
        }

        // Build FV GameRules: Simultaneous Movement (12 categories) + Terrain derived from chosen target hex location
        $rulesArr = [
            'initiativeCategories' => 12,
        ];
        $terrainParts = [$locationNote, '12-Cat Sim Move'];

        // Distance from system center star (14, 12) determines orbital zone (inner planets / asteroid belt / outer moons)
        $distFromStar = hypot($battleHexCol - $starCenterCol, $battleHexRow - $starCenterRow);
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

        // Determine which involved players have a Commander (Admiral or Raid Commander) in this system.
        // Players with NO commander present are controlled by the FV CPU opponent (if available).
        $econCfg = $this->getCampaignEconomyConfig($campaignId);
        $cpuLevel = (string)($econCfg['rules']['cpuDefenseLevel'] ?? 'normal');
        $commandedPids = [];
        try {
            $cmdStmt = $this->conn->prepare(
                "SELECT DISTINCT c.playerid
                 FROM campaign_commander c
                 JOIN campaign_fleet f ON f.id = c.fleet_id AND f.campaign_id = c.campaign_id
                 WHERE c.campaign_id = ? AND f.local_system_id = ? AND f.status = 'ACTIVE'"
            );
            if ($cmdStmt) {
                $cmdStmt->bind_param('ii', $campaignId, $systemId);
                $cmdStmt->execute();
                $cmdRes = $cmdStmt->get_result();
                while ($cr = $cmdRes->fetch_assoc()) {
                    $commandedPids[(int)$cr['playerid']] = true;
                }
                $cmdStmt->close();
            }
        } catch (Throwable $e) {
            // Table not migrated yet — treat all players as human-commanded
            foreach ($involvedPids as $p) {
                $commandedPids[(int)$p] = true;
            }
        }

        // Ensure a human-commanded player is always Slot 1 ($creatorPid) because AISeats requires CPU seats to be slot > 1
        usort($involvedPids, function ($a, $b) use ($commandedPids) {
            $aHuman = isset($commandedPids[(int)$a]) ? 0 : 1;
            $bHuman = isset($commandedPids[(int)$b]) ? 0 : 1;
            if ($aHuman !== $bHuman) return $aHuman <=> $bHuman;
            return (int)$a <=> (int)$b;
        });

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
            $isCpuSlot = ($idx > 0) && !isset($commandedPids[(int)$pid]);
            $slotsJson[] = [
                'id'           => $slotNum,
                'team'         => $slotNum,
                'name'         => $pName . ($isCpuSlot ? ' (CPU Defense)' : ' Fleet'),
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

        // Seat remaining players: human if commander present, otherwise FV CPU opponent via AISeats
        $seatPlayerIdByCampaignPid = [$creatorPid => $creatorPid];
        $cpuControlledPlayerIds = [];
        foreach ($involvedPids as $idx => $pid) {
            if ($idx === 0) continue; // Creator already seated in slot 1 by Manager::createGame
            $slotNum = $idx + 1;
            $wantsCpu = !isset($commandedPids[(int)$pid]);
            $seatedCpu = false;
            if ($wantsCpu && class_exists('AISeats') && class_exists('AIConfig')) {
                try {
                    $botPid = (int)AISeats::seat($tacGameId, $slotNum, $cpuLevel, AIConfig::DEFAULT_PERSONALITY);
                    if ($botPid > 0) {
                        $seatPlayerIdByCampaignPid[(int)$pid] = $botPid;
                        $cpuControlledPlayerIds[] = (int)$pid;
                        $seatedCpu = true;
                    }
                } catch (Throwable $cpuErr) {
                    if (class_exists('Debug')) {
                        Debug::log("CampaignDB::createTacticalBattle: CPU seat fallback to human for player {$pid}: " . $cpuErr->getMessage());
                    }
                }
            }
            if (!$seatedCpu) {
                Manager::takeSlot($pid, $tacGameId, $slotNum);
                $seatPlayerIdByCampaignPid[(int)$pid] = (int)$pid;
            }
        }

        // Transfer every ship as-is (enhancements/upgrades, existing damage, criticals, ammo)
        global $database_host, $database_name, $database_user, $database_password;
        $fvDb = new DBManager($database_host ?? 'mariadb', 3306, $database_name, $database_user, $database_password);
        $shipMap = []; // tacShipId => campaignShipId
        foreach ($involvedPids as $idx => $pid) {
            $slotNum = $idx + 1;
            $seatPid = (int)($seatPlayerIdByCampaignPid[(int)$pid] ?? $pid);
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

                $fvShip = new $phpclass(0, $seatPid, $shipName, $slotNum);
                $fvShip->slot = $slotNum;
                $tacShipId = 0;
                try {
                    $tacShipId = (int)$fvDb->submitShip($tacGameId, $fvShip, $seatPid);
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
                        $legacyStmt->bind_param('iissii', $seatPid, $tacGameId, $safeName, $phpclass, $slotNum, $enhTotal);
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
                $seatPid = (int)($seatPlayerIdByCampaignPid[(int)$pid] ?? $pid);
                $fvDb->updatePlayerStatus($tacGameId, $seatPid, -2, 0, [$idx + 1]);
            }
            // Places all preloaded ships & terrain onto starting hexes and writes initial movement + systemdata
            $buyingPhase->advance($fvGameData, $fvDb);
            $fvGameData->turn = 1;
            $fvGameData->phase = -1; // Deployment phase
            $fvGameData->status = 'ACTIVE';
            $fvDb->updateGamedata($fvGameData);
            if (!empty($cpuControlledPlayerIds) && class_exists('AISeats')) {
                AISeats::forget($tacGameId);
            }
        }

        $seatToCampaignPlayer = [];
        foreach ($seatPlayerIdByCampaignPid as $campPid => $sPid) {
            $seatToCampaignPlayer[(string)$sPid] = (int)$campPid;
        }
        $gameUrl = "game.php?gameid={$tacGameId}";
        $battlePayload = [
            'systemId'               => $systemId,
            'systemName'             => (string)$sysRow['name'],
            'tacGameId'              => $tacGameId,
            'gameUrl'                => $gameUrl,
            'terrainMode'            => $mode,
            'terrainSummary'         => $terrainSummary,
            'attackTarget'           => $chosenAttackTarget,
            'involvedPlayerIds'      => $involvedPids,
            'cpuControlledPlayerIds' => $cpuControlledPlayerIds,
            'seatToCampaignPlayer'   => $seatToCampaignPlayer,
            'cpuDefenseLevel'        => $cpuLevel,
            'shipMap'                => $shipMap,
            'resultSummary'          => null,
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
        $seatToCamp = [];
        if (is_array($battlePayload['seatToCampaignPlayer'] ?? null)) {
            foreach ($battlePayload['seatToCampaignPlayer'] as $sPidStr => $cPidVal) {
                $seatToCamp[(int)$sPidStr] = (int)$cPidVal;
            }
        }
        $resolveCampPid = function (int $tacPid) use ($seatToCamp): int {
            return $seatToCamp[$tacPid] ?? $tacPid;
        };

        // Identify surrendered players from FV slots (mapped back to campaign player IDs for CPU seats)
        $surrenderedPids = [];
        foreach ($fvGame->slots as $slot) {
            if (!empty($slot->surrendered) && !empty($slot->playerid)) {
                $surrenderedPids[$resolveCampPid((int)$slot->playerid)] = true;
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

            $pid = $resolveCampPid((int)$fvSh->userid);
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
                    $this->unassignCommanderFromFleet($lfId);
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
                    $this->unassignCommanderFromFleet($lfId);

                    $trappedDestroyedFleets[] = [
                        'fleetId'   => $lfId,
                        'fleetName' => $lf['name'],
                        'playerId'  => $lPid,
                    ];
                }
            }
        }

        // If the attacker targeted a specific building/facility and WON the battle, damage it (25% hull, DAMAGED/inoperative, requires repair)
        $damagedTargetBuilding = null;
        $attackTarget = is_array($battlePayload['attackTarget'] ?? null) ? $battlePayload['attackTarget'] : null;
        if ($attackTarget && !empty($attackTarget['buildingId']) && !empty($attackTarget['attackerPlayerId'])) {
            $atkPid = (int)$attackTarget['attackerPlayerId'];
            $targetBid = (int)$attackTarget['buildingId'];
            if (in_array($atkPid, $winnerPids, true) && $targetBid > 0) {
                $tbStmt = $this->conn->prepare(
                    "SELECT id, name, building_type, playerid FROM campaign_building WHERE id = ? AND campaign_id = ? LIMIT 1"
                );
                if ($tbStmt) {
                    $tbStmt->bind_param('ii', $targetBid, $campaignId);
                    $tbStmt->execute();
                    $tbRow = $tbStmt->get_result()->fetch_assoc();
                    $tbStmt->close();
                    if ($tbRow && (int)$tbRow['playerid'] !== $atkPid) {
                        $uB = $this->conn->prepare(
                            "UPDATE campaign_building SET status = 'DAMAGED', hull_percent = 25 WHERE id = ?"
                        );
                        $uB->bind_param('i', $targetBid);
                        $uB->execute();
                        $uB->close();
                        $damagedTargetBuilding = [
                            'buildingId'   => $targetBid,
                            'name'         => (string)$tbRow['name'],
                            'buildingType' => (string)$tbRow['building_type'],
                            'hullPercent'  => 25,
                            'status'       => 'DAMAGED',
                        ];
                        $this->logActivity(
                            $campaignId,
                            $atkPid,
                            'FACILITY_DAMAGED',
                            "Attacker victory at {$battlePayload['systemName']}: {$tbRow['name']} was heavily damaged (25% hull, inoperative) and requires repair."
                        );
                    }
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
            'damagedTargetBuilding'  => $damagedTargetBuilding,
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
        $targetBySys = [];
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
                    $dpid = (int)$dr['playerid'];
                    $declBySys[$sid][$dpid] = $choice;
                    if ($choice === 'ATTACK' && !empty($pl['attackTarget']) && is_array($pl['attackTarget'])) {
                        $targetBySys[$sid][$dpid] = $pl['attackTarget'];
                    }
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
                'myAttackTarget'    => ($viewerUserId !== null && isset($targetBySys[$sid][$viewerUserId])) ? $targetBySys[$sid][$viewerUserId] : null,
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
    public function submitCombatDeclaration(int $campaignId, int $userid, int $systemId, string $choice, ?array $attackTarget = null): array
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
            $payloadArr = ['systemId' => $systemId, 'choice' => $cleanChoice];
            if ($cleanChoice === 'ATTACK' && is_array($attackTarget)) {
                $cleanTarget = [];
                if (isset($attackTarget['hexCol']) && isset($attackTarget['hexRow'])) {
                    $cleanTarget['hexCol'] = max(1, min(28, (int)$attackTarget['hexCol']));
                    $cleanTarget['hexRow'] = max(1, min(24, (int)$attackTarget['hexRow']));
                }
                if (!empty($attackTarget['buildingId'])) {
                    $bid = (int)$attackTarget['buildingId'];
                    $bChk = $this->conn->prepare(
                        "SELECT id, name, building_type, playerid, hex_col, hex_row FROM campaign_building
                         WHERE id = ? AND campaign_id = ? AND local_system_id = ? LIMIT 1"
                    );
                    if ($bChk) {
                        $bChk->bind_param('iii', $bid, $campaignId, $systemId);
                        $bChk->execute();
                        $bRow = $bChk->get_result()->fetch_assoc();
                        $bChk->close();
                        if ($bRow && (int)$bRow['playerid'] !== $userid) {
                            $cleanTarget['buildingId'] = (int)$bRow['id'];
                            $cleanTarget['targetName'] = (string)$bRow['name'];
                            $cleanTarget['targetType'] = (string)$bRow['building_type'];
                            if (!isset($cleanTarget['hexCol']) && $bRow['hex_col'] !== null) {
                                $cleanTarget['hexCol'] = (int)$bRow['hex_col'];
                                $cleanTarget['hexRow'] = (int)$bRow['hex_row'];
                            }
                        }
                    }
                } elseif (!empty($attackTarget['targetName'])) {
                    $cleanTarget['targetName'] = mb_substr(trim((string)$attackTarget['targetName']), 0, 80);
                    $cleanTarget['targetType'] = mb_substr(trim((string)($attackTarget['targetType'] ?? 'hex')), 0, 32);
                }
                if (!empty($cleanTarget)) {
                    $payloadArr['attackTarget'] = $cleanTarget;
                }
            }
            $payload = json_encode($payloadArr, JSON_UNESCAPED_UNICODE);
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
}
