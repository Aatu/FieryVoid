<?php
// Saves a player's customization of one of their ships' look (ShipCustomization.php): POST { shipid, customization }
// as JSON; customization null clears it. Only the ship's owner; only what img/3d/ships.json marks player-editable.
// A ship in the lobby has no id yet: its customization goes with the fleet when it is readied (BuyingGamePhase).
require_once 'global.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$playerid = $_SESSION['user'] ?? null;
session_write_close();

$reply = function ($status, $body) {
    http_response_code($status);
    echo json_encode($body);
    exit;
};

if (!$playerid) $reply(401, array('error' => 'Not logged in.'));
if ($_SERVER['REQUEST_METHOD'] !== 'POST') $reply(405, array('error' => 'POST { shipid, customization }.'));

$input = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($input) || !isset($input['shipid']) || !is_int($input['shipid'])) $reply(400, array('error' => 'A ship id is needed.'));
if (!array_key_exists('customization', $input)) $reply(400, array('error' => 'A customization (or null) is needed.'));

try {
    $ship = Manager::getShipOwnership($input['shipid']);
    if (!$ship || $ship['playerid'] !== (int)$playerid) $reply(404, array('error' => 'No such ship of yours.'));
    list($error, $clean) = ShipCustomization::validate($ship['phpclass'], ShipCustomization::factionOf($ship['phpclass']), $input['customization']);
    if ($error) $reply(400, array('error' => $error));
    $json = $clean ? json_encode($clean) : null;
    if ($json !== null && strlen($json) > ShipCustomization::MAX_JSON) $reply(400, array('error' => 'The customization is too long.'));
    Manager::submitShipCustomization($ship['gameid'], $input['shipid'], $json);
    $reply(200, array('shipid' => $input['shipid'], 'customization' => $clean ? $clean : null));
} catch (Exception $e) {
    $reply(500, array('error' => 'Could not save the customization.'));
}
