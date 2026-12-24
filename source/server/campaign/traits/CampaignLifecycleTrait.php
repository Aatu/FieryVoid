<?php

trait CampaignLifecycleTrait
{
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
                "SELECT id, playerid, name, local_system_id, status, stance, reinforce_target_fleet_id, hex_col, hex_row FROM campaign_fleet WHERE campaign_id = ? ORDER BY id ASC"
            );
        } catch (Throwable $e) {
            $fStmt = false;
        }
        if (!$fStmt) {
            try {
                $fStmt = $this->conn->prepare(
                    "SELECT id, playerid, name, local_system_id, status, stance, hex_col, hex_row FROM campaign_fleet WHERE campaign_id = ? ORDER BY id ASC"
                );
            } catch (Throwable $e) {
                $fStmt = false;
            }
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
                $reinfTarget = (isset($f['reinforce_target_fleet_id']) && $f['reinforce_target_fleet_id'] !== null)
                    ? (int)$f['reinforce_target_fleet_id']
                    : null;
                $fleetObj = [
                    'id' => $fid,
                    'playerId' => (int)$f['playerid'],
                    'name' => $f['name'],
                    'systemId' => (int)$f['local_system_id'],
                    'status' => $f['status'],
                    'stance' => $rawStance,
                    'reinforceTargetFleetId' => $reinfTarget,
                    'commander' => null,
                    'hexCol' => $f['hex_col'] !== null ? (int)$f['hex_col'] : null,
                    'hexRow' => $f['hex_row'] !== null ? (int)$f['hex_row'] : null,
                    'ships' => [],
                ];
                $fleetMap[$fid] = count($fleets);
                $fleets[] = $fleetObj;
            }
            $fStmt->close();
        }

        // Load Commanders (Admirals & Raid Commanders)
        $myCommanders = [];
        if ($camp['status'] === 'ACTIVE' && $mySlot !== null) {
            $this->ensureStarterCommanders($campaignId, $userid, (string)($mySlot['faction'] ?? ''));
        }
        try {
            $cmdStmt = $this->conn->prepare(
                "SELECT id, playerid, rank, name, portrait, fleet_id FROM campaign_commander WHERE campaign_id = ? ORDER BY CASE WHEN rank = 'ADMIRAL' THEN 0 ELSE 1 END, id ASC"
            );
            if ($cmdStmt) {
                $cmdStmt->bind_param('i', $campaignId);
                $cmdStmt->execute();
                $cmdRes = $cmdStmt->get_result();
                while ($cr = $cmdRes->fetch_assoc()) {
                    $cmdObj = [
                        'id' => (int)$cr['id'],
                        'playerId' => (int)$cr['playerid'],
                        'rank' => strtoupper((string)$cr['rank']) === 'RAID_COMMANDER' ? 'RAID_COMMANDER' : 'ADMIRAL',
                        'name' => (string)$cr['name'],
                        'portrait' => (string)($cr['portrait'] ?: 'img/campaign/portraits/generic.jpg'),
                        'fleetId' => $cr['fleet_id'] !== null ? (int)$cr['fleet_id'] : null,
                    ];
                    if ($cmdObj['fleetId'] !== null && isset($fleetMap[$cmdObj['fleetId']])) {
                        $fleets[$fleetMap[$cmdObj['fleetId']]]['commander'] = $cmdObj;
                    }
                    if ($cmdObj['playerId'] === $userid) {
                        $myCommanders[] = $cmdObj;
                    }
                }
                $cmdStmt->close();
            }
        } catch (Throwable $e) {
            // Table not migrated yet — degrade gracefully
        }

        $unassignedShips = [];
        $shStmt = false;
        try {
            $shStmt = $this->conn->prepare(
                "SELECT id, playerid, fleet_id, reinforce_target_fleet_id, local_system_id, phpclass, ship_class, name, point_cost,
                        status, hull_percent, turns_remaining, in_supply, state_json
                 FROM campaign_ship WHERE campaign_id = ? ORDER BY id ASC"
            );
        } catch (Throwable $e) {
            $shStmt = false;
        }
        if (!$shStmt) {
            $shStmt = $this->conn->prepare(
                "SELECT id, playerid, fleet_id, local_system_id, phpclass, ship_class, name, point_cost,
                        status, hull_percent, turns_remaining, in_supply, state_json
                 FROM campaign_ship WHERE campaign_id = ? ORDER BY id ASC"
            );
        }
        if ($shStmt) {
            $shStmt->bind_param('i', $campaignId);
            $shStmt->execute();
            $shRes = $shStmt->get_result();
            while ($sh = $shRes->fetch_assoc()) {
                $shipObj = [
                    'id' => (int)$sh['id'],
                    'playerId' => (int)$sh['playerid'],
                    'fleetId' => $sh['fleet_id'] !== null ? (int)$sh['fleet_id'] : null,
                    'reinforceTargetFleetId' => (isset($sh['reinforce_target_fleet_id']) && $sh['reinforce_target_fleet_id'] !== null)
                        ? (int)$sh['reinforce_target_fleet_id']
                        : null,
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
            $bureau = $this->getPlayerBureaucracySummary($campaignId, $userid, $econRules);
            $shipUpkeep = self::computeShipUpkeep($fleetPts, $econRules);
            $hqUpkeep = (int)$hqStats['fleetHqUpkeep'];
            $govUpkeep = (int)$bureau['govCapitalUpkeep'];
            $overextPenalty = (int)round($grossColonyIncome * ($bureau['overextensionPenaltyPct'] / 100.0));
            $myEconomy = [
                'homeworldCount'          => $hwCount,
                'colonyCount'             => $colCount,
                'outpostCount'            => $outCount,
                'grossColonyIncome'       => $grossColonyIncome,
                'outpostUpkeep'           => $outpostUpkeep,
                'fleetPoints'             => $fleetPts,
                'fleetHqLevel'            => $hqStats['fleetHqLevel'],
                'fleetHqMaxLevel'         => $hqStats['maxLevel'],
                'fleetHqNextCost'         => $hqStats['nextUpgradeCost'],
                'maxFleets'               => $hqStats['maxFleets'],
                'maxAdmirals'             => $hqStats['maxAdmirals'],
                'maxRaidCommanders'       => $hqStats['maxRaidCommanders'],
                'maxFleetPoints'          => $hqStats['maxFleetPoints'],
                'raidFleetPoints'         => $hqStats['raidFleetPoints'],
                'fleetHqUpkeepPct'        => $hqStats['fleetHqUpkeepPct'],
                'fleetHqUpkeep'           => $hqUpkeep,
                'govCapitalLevel'         => $bureau['govCapitalLevel'],
                'govCapitalMaxLevel'      => $bureau['maxLevel'],
                'govCapitalNextCost'      => $bureau['govCapitalNextCost'],
                'govCapitalUpkeep'        => $govUpkeep,
                'bpUsed'                  => $bureau['bpUsed'],
                'bpCap'                   => $bureau['bpCap'],
                'bpRemaining'             => $bureau['bpRemaining'],
                'bpExcess'                => $bureau['bpExcess'],
                'bureaucracyCount'        => $bureau['bureaucracyCount'],
                'bureaucracyReduction'    => $bureau['bureaucracyReduction'],
                'overextensionPenaltyPct' => $bureau['overextensionPenaltyPct'],
                'overextensionPenalty'    => $overextPenalty,
                'shipUpkeep'              => $shipUpkeep,
                'netIncome'               => $grossColonyIncome - $overextPenalty - $outpostUpkeep - $hqUpkeep - $govUpkeep - $shipUpkeep,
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
            'mySupply' => ($camp['status'] === 'ACTIVE' && $mySlot !== null)
                ? ($this->computeSupplyNetwork($campaignId, $userid)[$userid] ?? null)
                : null,
            'myCommanders' => $myCommanders,
            'commanderPortraits' => self::COMMANDER_PORTRAITS,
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
