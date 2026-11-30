<?php
ob_start();

header('Content-Type: application/json; charset=utf-8');

require_once 'global.php';

// --- Start session and immediately release lock for concurrent requests ---
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
$playerid = $_SESSION['user'] ?? null;
session_write_close();

$gameid = isset($_GET['gameid']) ? (int)$_GET['gameid'] : 0;
$turn   = isset($_GET['turn'])   ? (int)$_GET['turn']   : 0;

if ($gameid <= 0 || $turn < 0) {
    http_response_code(400);
    if(ob_get_length()) ob_clean();
    echo json_encode(['error' => 'Missing or invalid gameid/turn.'], JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    $ret = Manager::getReplayGameData($playerid, $gameid, $turn);

    // getReplayGameData often returns a JSON string already
    if (!is_string($ret)) {
        $ret = json_encode($ret, JSON_NUMERIC_CHECK | JSON_UNESCAPED_UNICODE | JSON_PARTIAL_OUTPUT_ON_ERROR);
    }
    
    if(ob_get_length()) ob_clean();
    echo $ret;

} catch (Throwable $e) {
    $logid = Debug::error($e);
    
    if(ob_get_length()) ob_clean();
    http_response_code(500);
    echo json_encode([
        'error' => Debug::clientMessage($e),
        'logid' => $logid
    ]);
}

exit;

