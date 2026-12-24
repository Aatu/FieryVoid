<?php

trait CampaignCommandersTrait
{
    public static function resolveDefaultCommanderPortrait(string $faction): string
    {
        $f = strtolower(trim($faction));
        $map = [
            'earth'    => 'img/campaign/portraits/earth_alliance.jpg',
            'minbari'  => 'img/campaign/portraits/minbari.jpg',
            'centauri' => 'img/campaign/portraits/centauri.jpg',
            'narn'     => 'img/campaign/portraits/narn.jpg',
            'drazi'    => 'img/campaign/portraits/drazi.jpg',
            'brakiri'  => 'img/campaign/portraits/brakiri.jpg',
            'abbai'    => 'img/campaign/portraits/abbai.jpg',
            'dilgar'   => 'img/campaign/portraits/dilgar.jpg',
            'vree'     => 'img/campaign/portraits/vree.jpg',
            'raider'   => 'img/campaign/portraits/raiders.jpg',
            'privateer'=> 'img/campaign/portraits/raiders.jpg',
            'belt'     => 'img/campaign/portraits/raiders.jpg',
            'orieni'   => 'img/campaign/portraits/orieni.jpg',
        ];
        foreach ($map as $needle => $path) {
            if ($f !== '' && strpos($f, $needle) !== false) {
                return $path;
            }
        }
        return 'img/campaign/portraits/generic.jpg';
    }

    private function ensureStarterCommanders(int $campaignId, int $userid, string $faction = ''): void
    {
        try {
            $chk = $this->conn->prepare(
                "SELECT COUNT(*) AS cnt FROM campaign_commander WHERE campaign_id = ? AND playerid = ?"
            );
            if (!$chk) return;
            $chk->bind_param('ii', $campaignId, $userid);
            $chk->execute();
            $cnt = (int)($chk->get_result()->fetch_assoc()['cnt'] ?? 0);
            $chk->close();
            if ($cnt > 0) return;

            $portrait = self::resolveDefaultCommanderPortrait($faction);
            $now = time();

            // Attach starter Admiral to player's first active non-convoy, non-SDF fleet if one exists
            $starterFleetId = null;
            $fStmt = $this->conn->prepare(
                "SELECT id FROM campaign_fleet
                 WHERE campaign_id = ? AND playerid = ? AND status = 'ACTIVE'
                   AND (stance IS NULL OR stance != 'SYSTEM_DEFENSE')
                 ORDER BY id ASC LIMIT 1"
            );
            if ($fStmt) {
                $fStmt->bind_param('ii', $campaignId, $userid);
                $fStmt->execute();
                $fRow = $fStmt->get_result()->fetch_assoc();
                $fStmt->close();
                if ($fRow) {
                    $starterFleetId = (int)$fRow['id'];
                }
            }

            $admName = 'Fleet Admiral';
            $raidName = 'Raid Commander';
            $ins = $this->conn->prepare(
                "INSERT INTO campaign_commander (campaign_id, playerid, rank, name, portrait, fleet_id, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?)"
            );
            if ($ins) {
                $r1 = 'ADMIRAL';
                $ins->bind_param('iisssii', $campaignId, $userid, $r1, $admName, $portrait, $starterFleetId, $now);
                $ins->execute();
                $r2 = 'RAID_COMMANDER';
                $nullFleet = null;
                $ins->bind_param('iisssii', $campaignId, $userid, $r2, $raidName, $portrait, $nullFleet, $now);
                $ins->execute();
                $ins->close();
            }
        } catch (Throwable $e) {
            // Table not migrated yet
        }
    }

    private function assertCommanderManagePhase(int $campaignId): void
    {
        $cStmt = $this->conn->prepare("SELECT status, phase FROM campaign WHERE id = ?");
        $cStmt->bind_param('i', $campaignId);
        $cStmt->execute();
        $camp = $cStmt->get_result()->fetch_assoc();
        $cStmt->close();
        if (!$camp || $camp['status'] !== 'ACTIVE') {
            throw new Exception('Campaign is not active.');
        }
        $allowed = [CampaignPhases::INITIAL, CampaignPhases::DEPLOY, CampaignPhases::ORDERS];
        if (!in_array((string)$camp['phase'], $allowed, true)) {
            throw new Exception('Commanders can only be created, assigned, or dismissed during Initial, Deploy, or Orders phases.');
        }
    }

    public function createCommander(
        int $campaignId,
        int $userid,
        string $rank,
        string $name = '',
        string $portrait = ''
    ): array {
        $this->assertCommanderManagePhase($campaignId);
        $cleanRank = strtoupper(trim($rank)) === 'RAID_COMMANDER' ? 'RAID_COMMANDER' : 'ADMIRAL';
        $econCfg = $this->getCampaignEconomyConfig($campaignId);
        $hqStats = $this->getPlayerFleetHqStats($campaignId, $userid, $econCfg['rules']);
        $cap = $cleanRank === 'ADMIRAL' ? (int)$hqStats['maxAdmirals'] : (int)$hqStats['maxRaidCommanders'];

        $pStmt = $this->conn->prepare(
            "SELECT faction FROM campaign_player WHERE campaign_id = ? AND playerid = ? AND invite_status = 'JOINED' LIMIT 1"
        );
        $pStmt->bind_param('ii', $campaignId, $userid);
        $pStmt->execute();
        $pRow = $pStmt->get_result()->fetch_assoc();
        $pStmt->close();
        if (!$pRow) {
            throw new Exception('You are not a joined player in this campaign.');
        }

        $cntStmt = $this->conn->prepare(
            "SELECT COUNT(*) AS cnt FROM campaign_commander WHERE campaign_id = ? AND playerid = ? AND rank = ?"
        );
        if (!$cntStmt) {
            throw new Exception('Commanders table is missing. Please run db/campaigns_add_bureaucracy_commanders.sql.');
        }
        $cntStmt->bind_param('iis', $campaignId, $userid, $cleanRank);
        $cntStmt->execute();
        $curCnt = (int)($cntStmt->get_result()->fetch_assoc()['cnt'] ?? 0);
        $cntStmt->close();

        if ($curCnt >= $cap) {
            $label = $cleanRank === 'ADMIRAL' ? 'Admiral' : 'Raid Commander';
            throw new Exception("{$label} limit reached (Fleet HQ Lv {$hqStats['fleetHqLevel']} allows up to {$cap}). Upgrade Fleet HQ to add more.");
        }

        $cleanName = trim($name);
        if ($cleanName === '') {
            $cleanName = ($cleanRank === 'ADMIRAL' ? 'Admiral #' : 'Raid Cmdr #') . ($curCnt + 1);
        }
        $cleanName = mb_substr($cleanName, 0, 80);

        $validPaths = array_column(self::COMMANDER_PORTRAITS, 'path');
        $cleanPortrait = in_array(trim($portrait), $validPaths, true)
            ? trim($portrait)
            : self::resolveDefaultCommanderPortrait((string)($pRow['faction'] ?? ''));

        $now = time();
        $ins = $this->conn->prepare(
            "INSERT INTO campaign_commander (campaign_id, playerid, rank, name, portrait, fleet_id, created_at)
             VALUES (?, ?, ?, ?, ?, NULL, ?)"
        );
        $ins->bind_param('iisssi', $campaignId, $userid, $cleanRank, $cleanName, $cleanPortrait, $now);
        $ins->execute();
        $id = (int)$this->conn->insert_id;
        $ins->close();

        $this->touchCampaign($campaignId);
        return [
            'id' => $id,
            'playerId' => $userid,
            'rank' => $cleanRank,
            'name' => $cleanName,
            'portrait' => $cleanPortrait,
            'fleetId' => null,
        ];
    }

    public function updateCommander(
        int $campaignId,
        int $userid,
        int $commanderId,
        string $name,
        string $portrait = ''
    ): array {
        $cleanName = mb_substr(trim($name), 0, 80);
        if ($cleanName === '') {
            throw new Exception('Commander name cannot be empty.');
        }
        $chk = $this->conn->prepare(
            "SELECT id, rank, portrait, fleet_id FROM campaign_commander WHERE id = ? AND campaign_id = ? AND playerid = ? LIMIT 1"
        );
        $chk->bind_param('iii', $commanderId, $campaignId, $userid);
        $chk->execute();
        $row = $chk->get_result()->fetch_assoc();
        $chk->close();
        if (!$row) {
            throw new Exception('Commander not found.');
        }

        $validPaths = array_column(self::COMMANDER_PORTRAITS, 'path');
        $cleanPortrait = in_array(trim($portrait), $validPaths, true)
            ? trim($portrait)
            : (string)($row['portrait'] ?: 'img/campaign/portraits/generic.jpg');

        $u = $this->conn->prepare("UPDATE campaign_commander SET name = ?, portrait = ? WHERE id = ?");
        $u->bind_param('ssi', $cleanName, $cleanPortrait, $commanderId);
        $u->execute();
        $u->close();

        $this->touchCampaign($campaignId);
        return [
            'id' => $commanderId,
            'rank' => (string)$row['rank'],
            'name' => $cleanName,
            'portrait' => $cleanPortrait,
            'fleetId' => $row['fleet_id'] !== null ? (int)$row['fleet_id'] : null,
        ];
    }

    public function assignCommander(int $campaignId, int $userid, int $commanderId, ?int $fleetId): array
    {
        $this->assertCommanderManagePhase($campaignId);
        $chk = $this->conn->prepare(
            "SELECT id, rank, name, portrait, fleet_id FROM campaign_commander WHERE id = ? AND campaign_id = ? AND playerid = ? LIMIT 1"
        );
        if (!$chk) {
            throw new Exception('Commanders table is missing. Please run db/campaigns_add_bureaucracy_commanders.sql.');
        }
        $chk->bind_param('iii', $commanderId, $campaignId, $userid);
        $chk->execute();
        $cmd = $chk->get_result()->fetch_assoc();
        $chk->close();
        if (!$cmd) {
            throw new Exception('Commander not found.');
        }

        $rank = strtoupper((string)$cmd['rank']) === 'RAID_COMMANDER' ? 'RAID_COMMANDER' : 'ADMIRAL';

        $this->conn->begin_transaction();
        try {
            if ($fleetId !== null && $fleetId > 0) {
                $fStmt = $this->conn->prepare(
                    "SELECT id, name, stance, reinforce_target_fleet_id FROM campaign_fleet
                     WHERE id = ? AND campaign_id = ? AND playerid = ? AND status = 'ACTIVE' LIMIT 1"
                );
                $fStmt->bind_param('iii', $fleetId, $campaignId, $userid);
                $fStmt->execute();
                $fRow = $fStmt->get_result()->fetch_assoc();
                $fStmt->close();
                if (!$fRow) {
                    throw new Exception('Target fleet not found.');
                }
                if ($fRow['reinforce_target_fleet_id'] !== null) {
                    throw new Exception('Cannot assign a commander to an automated Reinforcement Convoy.');
                }

                // Validate fleet size against commander rank cap
                $econCfg = $this->getCampaignEconomyConfig($campaignId);
                $hqStats = $this->getPlayerFleetHqStats($campaignId, $userid, $econCfg['rules']);
                $cap = $rank === 'RAID_COMMANDER' ? (int)$hqStats['raidFleetPoints'] : (int)$hqStats['maxFleetPoints'];

                $ptsStmt = $this->conn->prepare(
                    "SELECT COALESCE(SUM(point_cost), 0) AS pts FROM campaign_ship
                     WHERE campaign_id = ? AND fleet_id = ? AND status != 'DESTROYED'"
                );
                $ptsStmt->bind_param('ii', $campaignId, $fleetId);
                $ptsStmt->execute();
                $fleetPts = (int)($ptsStmt->get_result()->fetch_assoc()['pts'] ?? 0);
                $ptsStmt->close();

                if ($cap > 0 && $fleetPts > $cap) {
                    $label = $rank === 'RAID_COMMANDER' ? 'Raid Commander' : 'Admiral';
                    throw new Exception("Fleet '{$fRow['name']}' ({$fleetPts} pts) exceeds {$label} command cap ({$cap} pts).");
                }

                // Unassign any other commander currently on that fleet
                $clr = $this->conn->prepare(
                    "UPDATE campaign_commander SET fleet_id = NULL WHERE campaign_id = ? AND fleet_id = ? AND id != ?"
                );
                $clr->bind_param('iii', $campaignId, $fleetId, $commanderId);
                $clr->execute();
                $clr->close();

                $u = $this->conn->prepare("UPDATE campaign_commander SET fleet_id = ? WHERE id = ?");
                $u->bind_param('ii', $fleetId, $commanderId);
                $u->execute();
                $u->close();
            } else {
                $u = $this->conn->prepare("UPDATE campaign_commander SET fleet_id = NULL WHERE id = ?");
                $u->bind_param('i', $commanderId);
                $u->execute();
                $u->close();
                $fleetId = null;
            }

            $this->touchCampaign($campaignId);
            $this->conn->commit();
            return [
                'id' => $commanderId,
                'rank' => $rank,
                'name' => (string)$cmd['name'],
                'portrait' => (string)$cmd['portrait'],
                'fleetId' => $fleetId,
            ];
        } catch (Throwable $e) {
            $this->conn->rollback();
            throw $e;
        }
    }

    public function dismissCommander(int $campaignId, int $userid, int $commanderId): bool
    {
        $this->assertCommanderManagePhase($campaignId);
        $del = $this->conn->prepare(
            "DELETE FROM campaign_commander WHERE id = ? AND campaign_id = ? AND playerid = ?"
        );
        if (!$del) return false;
        $del->bind_param('iii', $commanderId, $campaignId, $userid);
        $del->execute();
        $ok = $del->affected_rows > 0;
        $del->close();
        if ($ok) {
            $this->touchCampaign($campaignId);
        }
        return $ok;
    }

    private function unassignCommanderFromFleet(int $fleetId): void
    {
        try {
            $clr = $this->conn->prepare("UPDATE campaign_commander SET fleet_id = NULL WHERE fleet_id = ?");
            if ($clr) {
                $clr->bind_param('i', $fleetId);
                $clr->execute();
                $clr->close();
            }
        } catch (Throwable $e) {
            // ignore if table not migrated yet
        }
    }
}
