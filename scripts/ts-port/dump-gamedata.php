<?php
/*
 * Types track (TYPESCRIPT_CLIENT_PLAN.md, Phase 2, step 2): prints the client game data JSON of every local game,
 * one JSON document per line, exactly as game.php hands it to the client (Manager::getTacGamedataJSON, so private
 * information is hidden per viewer): once per player in the game and once as a spectator. Read-only: the DBManager
 * runs in test mode (nothing can be committed). Run inside the php container (APCu must be on in the CLI: the server takes an APCu lock, and without it every
 * game answers {"status": "GENERATING"}) and pipe into survey.mjs:
 *
 *   docker compose exec -T php php -d apc.enable_cli=1 /usr/src/current/scripts/ts-port/dump-gamedata.php [maxGames] \
 *     | node scripts/ts-port/survey.mjs --out survey.json
 *
 * Each line: {"gameid":..,"viewer":..,"data":<the gamedata object>} or {"gameid":..,"viewer":..,"error":".."};
 * after each game's viewers, {"gameid":..,"viewer":"static","data":{"blueprints":[...]}}: window.staticShips for the
 * game's classes (BlueprintCache, as game.php inlines it), flattened. The client merges the two halves (model/ship.ts).
 */
$root = '/usr/src/current/source';
chdir($root . '/public');
require_once $root . '/autoload.php';
require_once $root . '/server/lib/BlueprintCache.php';
require_once $root . '/server/lib/ShipCompactor.php';

set_error_handler(function ($errno, $errstr, $file, $line) {
    if (!(error_reporting() & $errno)) return false;
    throw new ErrorException($errstr, $errno, 0, $file, $line);
});

$host = getenv('FV_DB_HOST') ?: 'mariadb';
$port = (int)(getenv('FV_DB_PORT') ?: 3306);
$name = getenv('FV_DB_NAME') ?: 'B5CGM';
$user = getenv('FV_DB_USER') ?: 'root';
$pass = getenv('FV_DB_PASS') ?: 'fieryvoid';

$db = new DBManager($host, $port, $name, $user, $pass, true);
Manager::setDBManager($db);
$raw = mysqli_connect($host, $user, $pass, $name, $port);

// argument: nothing (all games), a count (the first N), or a comma-separated list of game ids
$arg = isset($argv[1]) ? $argv[1] : '';
$games = array();
if (strpos($arg, ',') !== false || (ctype_digit($arg) && (int)$arg > 1000)) {
    foreach (explode(',', $arg) as $id) if (ctype_digit(trim($id))) $games[] = (int)trim($id);
} else {
    $res = mysqli_query($raw, "SELECT id FROM tac_game WHERE status <> 'LOBBY' ORDER BY id");
    while ($row = mysqli_fetch_assoc($res)) $games[] = (int)$row['id'];
    if ((int)$arg > 0) $games = array_slice($games, 0, (int)$arg);
}

foreach ($games as $gameid) {
    $viewers = array();
    $pres = mysqli_query($raw, "SELECT DISTINCT playerid FROM tac_playeringame WHERE gameid = $gameid AND playerid > 0 ORDER BY playerid");
    while ($p = mysqli_fetch_assoc($pres)) $viewers[] = (int)$p['playerid'];
    $viewers[] = -1;
    $shipClasses = array();
    foreach ($viewers as $viewer) {
        try {
            // turn -1, as slot.php: turn null (game.php) first runs Manager::deleteOldGames(), which inside this
            // never-committed transaction deletes the older games before they are read (rolled back at exit).
            $json = Manager::getTacGamedataJSON($gameid, $viewer, -1, 0, -1, true);
            echo '{"gameid":' . $gameid . ',"viewer":' . $viewer . ',"data":' . $json . "}\n";
            $decoded = json_decode($json);
            if ($decoded && isset($decoded->ships)) foreach ($decoded->ships as $ship) $shipClasses[] = $ship->phpclass;
        } catch (Throwable $e) {
            echo json_encode(array('gameid' => $gameid, 'viewer' => $viewer, 'error' => get_class($e) . ': ' . $e->getMessage())) . "\n";
        }
    }
    // The blueprint half of every ship (window.staticShips, as game.php builds it), flattened to a list:
    // {"gameid":..,"viewer":"static","data":{"blueprints":[...]}}.
    if ($shipClasses) {
        try {
            $static = json_decode(BlueprintCache::getStaticShipsJson(array_values(array_unique($shipClasses))));
            $flat = array();
            foreach ($static as $faction => $classes) foreach ($classes as $phpclass => $bp) $flat[] = $bp;
            echo json_encode(array('gameid' => $gameid, 'viewer' => 'static', 'data' => array('blueprints' => $flat))) . "\n";
        } catch (Throwable $e) {
            echo json_encode(array('gameid' => $gameid, 'viewer' => 'static', 'error' => get_class($e) . ': ' . $e->getMessage())) . "\n";
        }
    }
}
