<?php
ob_start();

header('Content-Type: application/json; charset=utf-8');

require_once 'global.php';

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
$playerid = $_SESSION['user'] ?? null;
session_write_close();

if (!$playerid) {
    http_response_code(401);
    if (ob_get_length()) ob_clean();
    echo json_encode(['error' => 'Unauthorized'], JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    $q = isset($_GET['q']) ? (string)$_GET['q'] : '';
    $players = Manager::searchHumanPlayers($q, (int)$playerid, 15);

    if (ob_get_length()) ob_clean();
    echo json_encode(['players' => $players], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    $logid = Debug::error($e);
    http_response_code(500);
    if (ob_get_length()) ob_clean();
    echo json_encode([
        'error' => Debug::clientMessage($e),
        'logid' => $logid,
    ], JSON_UNESCAPED_UNICODE);
}
exit;
