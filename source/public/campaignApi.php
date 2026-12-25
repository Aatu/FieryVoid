<?php
ob_start();

header('Content-Type: application/json; charset=utf-8');

require_once 'global.php';
require_once dirname(__DIR__) . '/server/controller/CampaignDB.php';

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
$userid = isset($_SESSION['user']) ? (int)$_SESSION['user'] : 0;
session_write_close();

if (!$userid) {
    http_response_code(401);
    if (ob_get_length()) ob_clean();
    echo json_encode(['error' => 'Unauthorized'], JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    global $database_host, $database_user, $database_password;
    $db = new CampaignDB($database_host, $database_user, $database_password, 'FVCampaign');

    $action = $_REQUEST['action'] ?? '';

    if ($action === 'list') {
        $data = $db->getCampaignLists($userid);
        if (ob_get_length()) ob_clean();
        echo json_encode($data, JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'details') {
        $id = (int)($_GET['id'] ?? 0);
        $data = $db->getCampaignDetails($id, $userid);
        if (ob_get_length()) ob_clean();
        echo json_encode($data, JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'history') {
        $id = (int)($_GET['id'] ?? 0);
        $data = $db->getCampaignHistory($id, $userid);
        if (ob_get_length()) ob_clean();
        echo json_encode($data, JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'public_info') {
        $id = (int)($_GET['id'] ?? 0);
        $data = $db->getPublicCampaignInfo($id);
        if (ob_get_length()) ob_clean();
        echo json_encode($data, JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        http_response_code(405);
        if (ob_get_length()) ob_clean();
        echo json_encode(['error' => 'Method not allowed'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $raw = file_get_contents('php://input');
    $body = json_decode($raw, true);
    if (!is_array($body)) {
        $body = $_POST;
    }

    $action = $body['action'] ?? $action;

    if ($action === 'create') {
        $campaignId = $db->createCampaign($userid, $body);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true, 'campaignId' => $campaignId], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'join') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $faction = (string)($body['faction'] ?? '');
        $color = (string)($body['color'] ?? '');
        $db->joinCampaign($campaignId, $userid, $faction, $color);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'set_color') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $color = (string)($body['color'] ?? '');
        $savedColor = $db->setPlayerColor($campaignId, $userid, $color);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true, 'color' => $savedColor], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'set_faction') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $faction = (string)($body['faction'] ?? '');
        $db->setPlayerFaction($campaignId, $userid, $faction);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'toggle_ready') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $ready = !empty($body['ready']);
        $faction = (string)($body['faction'] ?? '');
        $started = $db->setPlayerReady($campaignId, $userid, $ready, $faction);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true, 'started' => $started], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'cancel') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $db->cancelCampaign($campaignId, $userid);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'save_initial_fleet') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $ships = is_array($body['ships'] ?? null) ? $body['ships'] : [];
        $res = $db->saveInitialFleet($campaignId, $userid, $ships);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true, 'shipCount' => $res['shipCount'], 'totalCost' => $res['totalCost'], 'treasury' => $res['treasury']], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'add_initial_ship') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $shipData = is_array($body['ship'] ?? null) ? $body['ship'] : [];
        $res = $db->addInitialShip($campaignId, $userid, $shipData);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true, 'shipId' => $res['shipId'], 'treasury' => $res['treasury']], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'remove_initial_ship') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $shipId = (int)($body['shipId'] ?? 0);
        $res = $db->removeInitialShip($campaignId, $userid, $shipId);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true, 'refunded' => $res['refunded']], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'deploy_ship') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $shipId = (int)($body['shipId'] ?? 0);
        $systemId = (int)($body['systemId'] ?? 0);
        $fleetId = isset($body['fleetId']) && (int)$body['fleetId'] > 0 ? (int)$body['fleetId'] : null;
        $newFleetName = (string)($body['newFleetName'] ?? '');
        $hexCol = isset($body['hexCol']) && $body['hexCol'] !== null && $body['hexCol'] !== '' ? (int)$body['hexCol'] : null;
        $hexRow = isset($body['hexRow']) && $body['hexRow'] !== null && $body['hexRow'] !== '' ? (int)$body['hexRow'] : null;
        $res = $db->deployShip($campaignId, $userid, $shipId, $systemId, $fleetId, $newFleetName, $hexCol, $hexRow);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true, 'fleetId' => $res['fleetId'], 'systemId' => $res['systemId']], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'undeploy_ship') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $shipId = (int)($body['shipId'] ?? 0);
        $res = $db->undeployShip($campaignId, $userid, $shipId);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true, 'shipId' => $res['shipId'], 'status' => $res['status']], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'group_fleet') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $shipIds = is_array($body['shipIds'] ?? null) ? $body['shipIds'] : [];
        $targetFleetId = isset($body['targetFleetId']) && (int)$body['targetFleetId'] > 0 ? (int)$body['targetFleetId'] : null;
        $newFleetName = (string)($body['newFleetName'] ?? '');
        $res = $db->groupShipsIntoFleet($campaignId, $userid, $shipIds, $targetFleetId, $newFleetName);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true, 'fleetId' => $res['fleetId'], 'shipCount' => $res['shipCount']], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'rename_fleet') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $fleetId = (int)($body['fleetId'] ?? 0);
        $name = (string)($body['name'] ?? '');
        $saved = $db->renameFleet($campaignId, $userid, $fleetId, $name);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true, 'name' => $saved], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'set_fleet_stance') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $fleetId = (int)($body['fleetId'] ?? 0);
        $stance = (string)($body['stance'] ?? '');
        $saved = $db->setFleetStance($campaignId, $userid, $fleetId, $stance);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true, 'stance' => $saved], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'queue_ship_build') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $systemId = (int)($body['systemId'] ?? 0);
        $phpclass = (string)($body['phpclass'] ?? '');
        $shipClass = (string)($body['shipClass'] ?? '');
        $name = (string)($body['name'] ?? '');
        $pointCost = (int)($body['pointCost'] ?? 0);
        $reinforceTargetFleetId = isset($body['reinforceTargetFleetId']) && (int)$body['reinforceTargetFleetId'] > 0
            ? (int)$body['reinforceTargetFleetId']
            : null;
        $res = $db->queueShipBuild($campaignId, $userid, $systemId, $phpclass, $shipClass, $name, $pointCost, $reinforceTargetFleetId);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true, 'shipId' => $res['shipId'], 'turnsRemaining' => $res['turnsRemaining'], 'treasury' => $res['treasury']], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'queue_ship_builds') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $systemId = (int)($body['systemId'] ?? 0);
        $ships = is_array($body['ships'] ?? null) ? $body['ships'] : [];
        $reinforceTargetFleetId = isset($body['reinforceTargetFleetId']) && (int)$body['reinforceTargetFleetId'] > 0
            ? (int)$body['reinforceTargetFleetId']
            : null;
        $res = $db->queueShipBuildsBatch($campaignId, $userid, $systemId, $ships, $reinforceTargetFleetId);
        if (ob_get_length()) ob_clean();
        echo json_encode(array_merge(['ok' => true], $res), JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'cancel_ship_build') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $shipId = (int)($body['shipId'] ?? 0);
        $res = $db->cancelShipBuild($campaignId, $userid, $shipId);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true, 'refunded' => $res['refunded'], 'treasury' => $res['treasury']], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'queue_facility_build') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $systemId = (int)($body['systemId'] ?? 0);
        $buildingType = (string)($body['buildingType'] ?? '');
        $name = (string)($body['name'] ?? '');
        $planetLabel = isset($body['planet']) && $body['planet'] !== null ? (string)$body['planet'] : null;
        $res = $db->queueFacilityBuild($campaignId, $userid, $systemId, $buildingType, $name, $planetLabel);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true, 'buildingId' => $res['buildingId'], 'turnsRemaining' => $res['turnsRemaining'], 'treasury' => $res['treasury']], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'cancel_facility_build') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $buildingId = (int)($body['buildingId'] ?? 0);
        $res = $db->cancelFacilityBuild($campaignId, $userid, $buildingId);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true, 'refunded' => $res['refunded'], 'treasury' => $res['treasury']], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'found_outpost') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $systemId = (int)($body['systemId'] ?? 0);
        $res = $db->foundOutpost($campaignId, $userid, $systemId);
        if (ob_get_length()) ob_clean();
        echo json_encode(array_merge(['ok' => true], $res), JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'upgrade_colony') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $systemId = (int)($body['systemId'] ?? 0);
        $res = $db->upgradeOutpostToColony($campaignId, $userid, $systemId);
        if (ob_get_length()) ob_clean();
        echo json_encode(array_merge(['ok' => true], $res), JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'upgrade_gov_capital') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $res = $db->upgradeGovCapital($campaignId, $userid);
        if (ob_get_length()) ob_clean();
        echo json_encode(array_merge(['ok' => true], $res), JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'upgrade_fleet_hq') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $res = $db->upgradeFleetHq($campaignId, $userid);
        if (ob_get_length()) ob_clean();
        echo json_encode(array_merge(['ok' => true], $res), JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'upgrade_supply_base') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $buildingId = (int)($body['buildingId'] ?? 0);
        $res = $db->upgradeSupplyBase($campaignId, $userid, $buildingId);
        if (ob_get_length()) ob_clean();
        echo json_encode(array_merge(['ok' => true], $res), JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'create_commander') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $rank = (string)($body['rank'] ?? 'ADMIRAL');
        $name = (string)($body['name'] ?? '');
        $portrait = (string)($body['portrait'] ?? '');
        $res = $db->createCommander($campaignId, $userid, $rank, $name, $portrait);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true, 'commander' => $res], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'update_commander') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $commanderId = (int)($body['commanderId'] ?? 0);
        $name = (string)($body['name'] ?? '');
        $portrait = (string)($body['portrait'] ?? '');
        $res = $db->updateCommander($campaignId, $userid, $commanderId, $name, $portrait);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true, 'commander' => $res], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'assign_commander') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $commanderId = (int)($body['commanderId'] ?? 0);
        $fleetId = isset($body['fleetId']) && (int)$body['fleetId'] > 0 ? (int)$body['fleetId'] : null;
        $res = $db->assignCommander($campaignId, $userid, $commanderId, $fleetId);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true, 'commander' => $res], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'dismiss_commander') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $commanderId = (int)($body['commanderId'] ?? 0);
        $ok = $db->dismissCommander($campaignId, $userid, $commanderId);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => $ok], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'order_fleet_move') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $fleetId = (int)($body['fleetId'] ?? 0);
        $toSystemId = (int)($body['toSystemId'] ?? 0);
        $pathMode = (string)($body['pathMode'] ?? 'FASTEST');
        $res = $db->orderFleetMove($campaignId, $userid, $fleetId, $toSystemId, $pathMode);
        if (ob_get_length()) ob_clean();
        echo json_encode(array_merge(['ok' => true], $res), JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'cancel_fleet_move') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $fleetId = (int)($body['fleetId'] ?? 0);
        $cancelled = $db->cancelFleetMove($campaignId, $userid, $fleetId);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true, 'cancelled' => $cancelled], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'submit_combat_declaration') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $systemId = (int)($body['systemId'] ?? 0);
        $choice = (string)($body['choice'] ?? '');
        $attackTarget = is_array($body['attackTarget'] ?? null) ? $body['attackTarget'] : null;
        $res = $db->submitCombatDeclaration($campaignId, $userid, $systemId, $choice, $attackTarget);
        if (ob_get_length()) ob_clean();
        echo json_encode(array_merge(['ok' => true], $res), JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'set_diplomacy_standing') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $targetPlayerId = (int)($body['targetPlayerId'] ?? 0);
        $standing = (string)($body['standing'] ?? 'NEUTRAL');
        $res = $db->setDiplomacyStanding($campaignId, $userid, $targetPlayerId, $standing);
        if (ob_get_length()) ob_clean();
        echo json_encode(array_merge(['ok' => true], $res), JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'create_tactical_battle') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $systemId = (int)($body['systemId'] ?? 0);
        $terrainMode = (string)($body['terrainMode'] ?? 'system');
        $res = $db->createTacticalBattle($campaignId, $userid, $systemId, $terrainMode);
        if (ob_get_length()) ob_clean();
        echo json_encode(array_merge(['ok' => true], $res), JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'sync_tactical_battle') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $systemId = (int)($body['systemId'] ?? 0);
        $res = $db->syncTacticalBattleResult($campaignId, $userid, $systemId);
        if (ob_get_length()) ob_clean();
        echo json_encode(array_merge(['ok' => true], $res), JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'complete_initial_fleet' || $action === 'submit_phase_ready') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $ready = !empty($body['ready']);
        $res = $db->submitPhaseReady($campaignId, $userid, $ready);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true, 'advanced' => $res['advanced'], 'phase' => $res['phase']], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($action === 'advance_phase') {
        $campaignId = (int)($body['campaignId'] ?? 0);
        $nextPhase = $db->advancePhase($campaignId, $userid);
        if (ob_get_length()) ob_clean();
        echo json_encode(['ok' => true, 'phase' => $nextPhase], JSON_UNESCAPED_UNICODE);
        exit;
    }

    http_response_code(400);
    if (ob_get_length()) ob_clean();
    echo json_encode(['error' => 'Unknown action'], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    $logid = Debug::error($e);
    http_response_code(500);
    if (ob_get_length()) ob_clean();
    echo json_encode([
        'error' => $e->getMessage(),
        'logid' => $logid,
    ], JSON_UNESCAPED_UNICODE);
}
exit;
