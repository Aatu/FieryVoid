<?php
// Ship editor: saves a ship class's model, scale, height and material colours in img/3d/ships.json
// (ShipEditorSaving). A logged-in player, on
// a local server with the shipEditorSave flag on; anywhere else it refuses.
require_once 'global.php';
require_once dirname(__DIR__) . '/server/lib/ShipEditorSaving.php';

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
if (!ShipEditorSaving::canSave()) $reply(403, array('error' => 'Saving works on a local server only (shipEditorSave flag, localhost).'));
if ($_SERVER['REQUEST_METHOD'] !== 'POST') $reply(405, array('error' => 'POST the colours.'));

$input = json_decode((string)file_get_contents('php://input'), true);
// { phpclass, model, scale, height, materials }: a class's entry in img/3d/ships.json;
// { faction, palette }: a faction's palette (the showcase)
$dir = ShipEditorSaving::publicDir(__DIR__);
list($status, $body) = is_array($input) && array_key_exists('faction', $input)
    ? ShipEditorSaving::saveFaction($dir, $input)
    : ShipEditorSaving::saveShip($dir, $input);
$reply($status, $body);
