<?php
// The ship variant data a game's page needs (SHIP_VARIANTS_PLAN.md step 4): GET ?gameid=N ->
// { pool, buyable: { pool: { "Class#version": blueprint } }, inGame: { faction: { "Class#version": blueprint } } }
// (Manager::getShipVariantBlueprints). Logged-in players only; what may be bought is checked again when it is bought.
require_once 'global.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$playerid = $_SESSION['user'] ?? null;
session_write_close();

if (!$playerid) { http_response_code(401); echo json_encode(array('error' => 'Not logged in.')); exit; }
$gameid = filter_var($_GET['gameid'] ?? null, FILTER_VALIDATE_INT);
if (!$gameid) { http_response_code(400); echo json_encode(array('error' => 'A game id is needed.')); exit; }

try {
    echo json_encode(Manager::getShipVariantBlueprints($gameid, (int)$playerid), JSON_NUMERIC_CHECK | JSON_PARTIAL_OUTPUT_ON_ERROR | JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    $logid = Debug::error($e);
    http_response_code(500);
    echo json_encode(array('error' => Debug::clientMessage($e), 'logid' => $logid));
}
