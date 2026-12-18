<?php
// global.php handles output buffering and compression via fv_compress_output()
require_once 'global.php';

header('Content-Type: application/json; charset=utf-8');


if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
$playerid = $_SESSION['user'] ?? null;
session_write_close(); // ✅ release lock

// Handle JSON POST
if ($_SERVER['REQUEST_METHOD'] === 'POST' &&
    isset($_SERVER["CONTENT_TYPE"]) &&
    strpos($_SERVER["CONTENT_TYPE"], "application/json") !== false) {

    $input = json_decode(file_get_contents('php://input'), true);
    if (is_array($input)) {
        $_POST = $input;
    }
}

// Discord turn notifications: stamp "this player is actively watching this game"
// so DiscordNotifier::seenRecently() can suppress pings to players who are
// polling right now. MUST sit ABOVE the fast-poll exit below — on cache hits
// that path exits before Manager ever runs (see arch_gamedata_polling_cache).
// Key is deliberately NOT deploy-versioned: presence info survives deploys.
if (function_exists('apcu_store') && $playerid && isset($_GET['gameid'])) {
    apcu_store("{$database_name}_seen_" . (int)$_GET['gameid'] . '_' . (int)$playerid, time(), 900);
}

// APCu Fast Poll: Check if we can exit early without touching DB.
// Must use the SAME prefix Manager writes last_update under (Manager::getCachePrefix(),
// which includes the deploy-version suffix) — otherwise after a deploy this reads a
// stale/absent key and the optimization silently stops working.
if (function_exists('apcu_fetch') && isset($_GET['gameid']) && isset($_GET['last_time'])) {
    $prefix = Manager::getCachePrefix();
    $gameid = (int)$_GET['gameid'];
    $serverTime = apcu_fetch("{$prefix}game_{$gameid}_last_update");
    // Treat "no newer data" with the same 1ms tolerance Manager uses when it
    // compares timestamps (Manager::getTacGamedataJSON: abs(ts - timestamp) < 0.001).
    // A bare <= here while Manager uses a tolerance window means a change landing
    // within the same millisecond could be classified differently by the two paths.
    // CPU opponent (TACTICAL_AI_PLAN.md section 4): a bot run that ran out of time resumes on a
    // waiting human's poll, so such a poll must not take the exit below. One array test while the
    // feature is off; one more APCu read per poll while it is on.
    $aiPending = Features::reachable('cpuOpponent') && AIDriver::isPending($gameid);

    if (!$aiPending && $serverTime && $serverTime <= (float)$_GET['last_time'] + 0.001) {
         Manager::apcuLog("FAST-POLL EXEMPT game=$gameid serverTime=$serverTime last_time={$_GET['last_time']}");

         /*
          * Piggyback the chat watermarks onto this otherwise-empty reply.
          *
          * A game.php tab polls this file every 4-8s while the game is live, and this
          * exempt branch is the overwhelmingly common answer. Two extra apcu_fetch calls
          * — no DB, no session, nothing — let that reply also say "and neither chat has
          * anything new", which is the entire question chatdata.php exists to answer. The
          * chat poller (window.fvChatPoll.observe) uses it to defer its own request, so a
          * tab watching an active game stops polling for chat altogether while still
          * learning about a new message within one gamedata interval.
          *
          * ONLY this branch is touched. The full-gamedata reply below is left exactly as
          * it was — it is the response the whole game screen is built from, and it is not
          * worth any risk for a saving that this branch already captures.
          *
          * Chat keys are NOT deploy-versioned (a message id means the same thing after a
          * patch), so they use the bare db-name prefix, not Manager::getCachePrefix().
          * A chat with no cached watermark is simply omitted; the client treats an absent
          * entry as "no information" and falls back to polling for itself.
          */
         $chatParts = [];
         $chatSeen = [];
         foreach ([0, (int)$gameid] as $chatId) {
             if (isset($chatSeen[$chatId])) continue;   // gameid 0 would duplicate the key
             $chatSeen[$chatId] = true;
             $cachedChat = apcu_fetch("{$database_name}_chat_last_id_{$chatId}");
             if ($cachedChat !== false) $chatParts[] = "\"$chatId\":" . (int)$cachedChat;
         }
         echo $chatParts ? '{"chatIds":{' . implode(',', $chatParts) . '}}' : "{}";
         exit;
    }
    Manager::apcuLog("FAST-POLL MISS game=$gameid serverTime=" . var_export($serverTime, true) . " last_time={$_GET['last_time']} → full request");
}

/* Everything past this point is the expensive path: Manager, a database connection, the
   ship tree, stripForJson() and json_encode(). The fast-poll branch above exits before any
   of it, so THIS is the population a concurrency cap should be sized against — see
   CHAT_DB_RESILIENCE_PLAN item 6 and PollInstrument's header.

   Deliberately OUTSIDE the fast-poll if-block: a POST, or a first load with no last_time,
   never enters that block at all and is every bit as expensive. No-op if the instrument was
   not started (wrong script, APCu off, kill switch present).

   The `false` second argument matters: it stops class_exists() from invoking the autoloader.
   PollInstrument is require_once'd by server_load_guard.php and is deliberately NOT in the
   generated classmap, so with the kill switch on this would otherwise be a pointless
   autoload miss on the app's hottest endpoint. */
if (class_exists('PollInstrument', false)) PollInstrument::markHeavy();

try {
    if (isset($_POST["gameid"])) {
        if (!$playerid) {
            throw new Exception("Not logged in.");
        }

        /* ⛔ SECURITY (2026-12-03): ints at the door. gameid reached DBManager::getTacGame raw (an SQL
           injection); turn/phase/slotid are only ever compared or used as numbers downstream. activeship
           (an id or a list) and status (a word) keep their shapes. */
        $gameid     = (int)$_POST["gameid"];
        $turn       = (int)($_POST["turn"] ?? 0);
        $phase      = (int)($_POST["phase"] ?? 0);
        $activeship = $_POST["activeship"] ?? [];
        $status     = $_POST["status"] ?? '';
        $slotid     = (int)($_POST["slotid"] ?? 0);

        // ✅ Always pass ships as JSON string to Manager
        $ships = $_POST["ships"] ?? '[]';
        if (is_array($ships)) {
            $ships = json_encode($ships);
        }

        if (!empty($_POST["autoCompose"]) && Features::reachable('cpuOpponent')) {
            // CPU opponent, stage T8: the creator readies a CPU slot left empty - its fleet is auto-composed (plan section 8.2).
            $ret = Manager::autoComposeCpuSlot($gameid, $playerid, $turn, $phase, $activeship, $slotid,
                isset($_POST["faction"]) ? (string)$_POST["faction"] : null);
        } elseif (!empty($_POST["cpuSlot"]) && Features::reachable('cpuOpponent')) {
            // CPU opponent: the creator commits the fleet bought for a CPU slot (plan section 8.1).
            $ret = Manager::submitFleetForCpuSlot($gameid, $playerid, $turn, $phase, $activeship, $ships, $slotid);
        } else {
            $ret = Manager::submitTacGamedata(
                $gameid,
                $playerid,
                $turn,
                $phase,
                $activeship,
                $ships,  // ✅ Manager expects string
                $status,
                $slotid
            );
        }

        // CPU opponent: the human has just submitted, so any bot that now owes the game a
        // submission answers at once (TACTICAL_AI_PLAN.md section 4). With the feature off this
        // is one array test and no AI class is loaded; run() itself never throws.
        if (Features::reachable('cpuOpponent')) AIDriver::run($gameid);

    } elseif (isset($_GET["gameid"])) {
        $gameid     = (int)$_GET["gameid"];
        $turn       = (int)($_GET["turn"] ?? 0);
        $phase      = (int)($_GET["phase"] ?? 0);
        $activeship = $_GET["activeship"] ?? [];
        $force      = isset($_GET["force"]);

        // CPU opponent: a player's poll is also what a bot's turn runs on - BEFORE the gamedata
        // is built, so this reply already shows what the bot did.
        if ($playerid && Features::reachable('cpuOpponent')) AIDriver::run($gameid);

        $ret = Manager::getTacGamedataJSON(
            $gameid,
            $playerid,
            $turn,
            $phase,
            $activeship,
            $force
        );

    } else {
        $ret = '{"error":"Omitting required data"}';
    }

} catch (Exception $e) {
    $logid = Debug::error($e);
    $ret = json_encode([
        "error" => Debug::clientMessage($e),
        "code"  => $e->getCode(),
        "logid" => $logid //no file/line: they name server paths (ERROR_DISCLOSURE_PLAN.md) - the log has both
    ]);
}

// Clean any stray text/whitespace that was output by included files
// Note: global.php's universal handler will capture $ret for compression.
if(ob_get_length()) ob_clean();

echo $ret;
exit;


/* //Old version
	ob_start("ob_gzhandler"); 
    include_once 'global.php';


	if (isset($_POST["gameid"])){
		if (!isset($_SESSION["user"]) || $_SESSION["user"] == false){
		     print('{"error":"Not logged in."}');
		}

		$playerid = $_SESSION["user"];
		$gameid = $_POST["gameid"];
		$turn = $_POST["turn"];
		$phase = $_POST["phase"];
		$activeship = $_POST["activeship"];
		$ships = $_POST["ships"];
		$status = $_POST["status"];
		$slotid = $_POST["slotid"];

		//file_put_contents('/tmp/fierylog', "Gameid: $gameid gamedata.php ships:". var_export($_POST["ships"], true) ."\n\n", FILE_APPEND);

		$ret = Manager::submitTacGamedata($gameid, $playerid, $turn, $phase, $activeship, $ships, $status, $slotid);

	}else if (isset($_GET["gameid"])){
		$playerid = isset($_SESSION["user"]) ? $_SESSION["user"] : null;
		$gameid = $_GET["gameid"];
		$turn = $_GET["turn"];
		$phase = $_GET["phase"];
		$activeship = $_GET["activeship"];
        $force = isset($_GET["force"]) ? true : false;

		$ret = Manager::getTacGamedataJSON($gameid, $playerid, $turn, $phase, $activeship, $force);

	}else{
		$ret = '{"error":"Omitting required data"}';
	}

	print($ret);

*/