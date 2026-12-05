<?php
// Ship editor: saves a model's material colours next to the model, or a ship class's model, scale and
// height in img/3d/ships.json (ShipEditorSaving). A logged-in player, on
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
$publicDir = ShipEditorSaving::publicDir(__DIR__);
// { phpclass, model, scale, height }: a class's entry in img/3d/ships.json; { modelPath, materials }: a model's colours
list($status, $body) = is_array($input) && isset($input['phpclass'])
    ? ShipEditorSaving::saveShip($publicDir, $input)
    : ShipEditorSaving::save($publicDir, $input);
$reply($status, $body);
