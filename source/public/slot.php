<?php
// global.php handles output buffering and compression
require_once 'global.php';
/*
header('Content-Type: application/json; charset=utf-8');

require_once 'global.php';

// ✅ Start session safely and release early to avoid blocking concurrent AJAX
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
$playerid = $_SESSION['user'] ?? null;
session_write_close(); // ✅ allows concurrent AJAX requests

// ✅ Defensive default response
$ret = [
    'error' => 'AJAX request is omitting required data'
];

// ✅ Validate login
if (!$playerid) {
    http_response_code(401);
    echo json_encode(['error' => 'Not logged in.'], JSON_UNESCAPED_UNICODE);
    exit;
}

// ✅ Collect and sanitize POST input
$action = $_POST['action'] ?? '';
$gameid = isset($_POST['gameid']) ? (int)$_POST['gameid'] : 0;
$slotid = isset($_POST['slotid']) ? (int)$_POST['slotid'] : 0;

if (!$action || !$gameid) {
    http_response_code(400);
    echo json_encode(['error' => 'Missing required parameters.'], JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    switch ($action) {
        case 'takeslot':
            if ($slotid <= 0) {
                throw new Exception("Invalid slot ID.");
            }
            Manager::takeSlot($playerid, $gameid, $slotid);

            // ✅ Use numeric check & partial output to avoid fatal on bad UTF8
            $gd = Manager::getTacGamedataJSON($gameid, $playerid, -1, 0, -1);
            $ret = $gd ?: '{}';
            break;

        case 'leaveslot':
            if ($slotid <= 0) {
                throw new Exception("Invalid slot ID.");
            }
            Manager::leaveLobbySlot($playerid, $gameid, $slotid);

            $gd = Manager::getTacGamedataJSON($gameid, $playerid, -1, 0, -1);
            $ret = $gd ?: '{}';
            break;

        default:
            http_response_code(400);
            $ret = ['error' => 'Unknown action'];
            break;
    }
} catch (Throwable $e) {
    // ✅ Log error and return JSON safely
    $logid = Debug::error($e);
    http_response_code(500);
    $ret = [
        'error' => Debug::clientMessage($e),
        'code'  => $e->getCode(),
        'logid' => $logid
    ];
}

// ✅ Output JSON
if (!is_string($ret)) {
    $ret = json_encode($ret, JSON_NUMERIC_CHECK | JSON_PARTIAL_OUTPUT_ON_ERROR | JSON_UNESCAPED_UNICODE);
}

echo $ret;
exit;
*/




//ob_start("ob_gzhandler"); 
    include_once 'global.php';

    $ret = '{"error":"AJAX request is omitting required data"}';    
// Accept JSON POST body if present
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (strpos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== false || empty($_POST)) {
        $jsonInput = file_get_contents('php://input');
        if ($jsonInput) {
            $decoded = json_decode($jsonInput, true);
            if (is_array($decoded)) {
                $_POST = array_merge($_POST, $decoded);
            }
        }
    }
}

    if (!isset($_SESSION["user"]) || $_SESSION["user"] == false){
		header('Location: games.php');
//      print('{"error":"Not logged in."}');
    }else if (isset($_POST["action"])){
    
        $action = $_POST["action"];
        //⛔ SECURITY (2026-12-03): ints at the door - leaveslot used to hand these raw to an SQL DELETE (DBManager::leaveSlot).
        $gameid = isset($_POST["gameid"]) ? (int)$_POST["gameid"] : 0;
        $slotid = isset($_POST["slotid"]) ? (int)$_POST["slotid"] : 0;

        if ( $action == 'takeslot' && isset($_POST["gameid"]) && isset($_POST["slotid"])){
            // A private game (CREATE_GAME_GAMELOBBY_REDESIGN_PLAN.md Stage 8): no slot until the
            // player has entered its password on gamelobby.php (or already holds a slot there).
            if (Manager::isGameLocked($_SESSION["user"], $gameid)) {
                $ret = json_encode(array('error' => 'This game is private. Open it again from the Games page and enter its password to take a slot.'));
            } else if (!Manager::takeSlot($_SESSION["user"], $gameid, $slotid)) {
                // Taken by another player (perhaps a moment ago), or the game has started.
                $ret = json_encode(array('error' => 'That slot cannot be taken: another player has it, or the game has already started.'));
            } else {
                $ret = Manager::getTacGamedataJSON($gameid, $_SESSION["user"], -1, 0, -1, true);
            }
        }

		if ($action == 'leaveslot' && isset($_POST["slotid"]) && isset($_POST["gameid"])){
            Manager::leaveLobbySlot($_SESSION["user"], $gameid, $slotid);
            $ret = Manager::getTacGamedataJSON($gameid, $_SESSION["user"], -1, 0, -1, true);
        }
		
		
	}
    if(ob_get_length()) ob_clean();
    header('Content-Type: application/json; charset=utf-8');
    print($ret);
?>

