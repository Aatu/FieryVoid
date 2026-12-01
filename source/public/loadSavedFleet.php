<?php
ob_start();
header('Content-Type: application/json; charset=utf-8');
require_once 'global.php';

if (session_status() === PHP_SESSION_NONE) session_start();
$playerid = $_SESSION['user'] ?? null;
session_write_close(); // release lock immediately

try {
    // Read input safely
    $input = json_decode(file_get_contents('php://input'), true) ?? [];
    $listid = $input['listid'] ?? null;

    if ($listid === null) {
        throw new Exception("Fleet ID missing");
    }

    // Pre-battle damage (D3): the two INDEPENDENT load toggles. Absent = include, so an
    // older client that sends neither keeps loading the whole fleet.
    $includeDamage    = !isset($input['includeDamage'])    || (bool)$input['includeDamage'];
    $includeCriticals = !isset($input['includeCriticals']) || (bool)$input['includeCriticals'];

    // Load ships from Manager
    $fleetData = Manager::loadSavedFleet($listid, $includeDamage, $includeCriticals);

    if(ob_get_length()) ob_clean();
    echo json_encode([
        'success' => true,
        'list' => $fleetData['list'],
        'ships'   => $fleetData['ships'],
        'critDesc' => $fleetData['critDesc'] ?? [],
        //{critClass => true} for the one-turn effects, so the lobby's critical list can
        //label them "turn 1 only". Manager has always returned it; the response was
        //dropping it on the floor, so gamedata.doLoadFleet's third argument was always
        //empty and no carried one-turn effect was ever tagged.
        'critTransient' => (object)($fleetData['critTransient'] ?? []),
    ], JSON_NUMERIC_CHECK);

} catch (Exception $e) {
    $logid = Debug::error($e);
    if(ob_get_length()) ob_clean();
    echo json_encode([
        'success' => false,
        'error'   => Debug::clientMessage($e),
        'code'    => $e->getCode(),
        'logid'   => $logid
    ]);
}

exit;