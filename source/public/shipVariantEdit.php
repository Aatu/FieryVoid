<?php
// Ship editor: a player's ship variants (SHIP_VARIANTS_PLAN.md step 5). POST JSON {action, ...};
// the actions and their replies are ShipVariantStore::editorRequest's. Logged-in players with the
// right to make variants only.
require_once 'global.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$playerid = $_SESSION['user'] ?? null;
session_write_close();

$reply = function ($status, $body) {
    http_response_code($status);
    echo json_encode($body, JSON_PARTIAL_OUTPUT_ON_ERROR | JSON_UNESCAPED_UNICODE);
    exit;
};

if (!$playerid) $reply(401, array('error' => 'Not logged in.'));
if ($_SERVER['REQUEST_METHOD'] !== 'POST') $reply(405, array('error' => 'POST a request.'));

try {
    list($status, $body) = Manager::shipVariantEditorRequest((int)$playerid, json_decode((string)file_get_contents('php://input'), true));
} catch (Throwable $e) {
    Debug::error($e);
    $reply(500, array('error' => 'The server failed.'));
}
$reply($status, $body);
