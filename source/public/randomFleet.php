<?php
// Pick Random Fleet (plans/RANDOM_FLEET_DESIGN.md): the units FleetComposer would add to a lobby slot's fleet, for the points
// left. Read-only - the lobby page buys each unit itself and the player readies by hand (Manager::composeRandomFleet).
require_once 'global.php';

header('Content-Type: application/json; charset=utf-8');

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
$playerid = $_SESSION['user'] ?? null;
session_write_close();

$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) $input = array();

try {
    if (!$playerid) {
        $ret = '{"error":"Not logged in."}';
    } else if (!isset($input['gameid'])) {
        $ret = '{"error":"Omitting required data"}';
    } else {
        $ret = Manager::composeRandomFleet($input['gameid'], $playerid, $input);
    }
} catch (Throwable $e) {
    $logid = Debug::error($e);
    $ret = json_encode(array('error' => 'Pick Random Fleet failed.', 'logid' => $logid));
}

//(some ship class files print stray whitespace when they load - it must not reach the JSON)
if (ob_get_length()) ob_clean();

echo $ret;
exit;
