<?php
/**
 * ENDPOINT SUITE: drives the REAL entry points (source/public/*.php) over HTTP, as the TS client calls them, against the
 * LAB site (inside fvlab-php-1: http://nginx). The snapshot suites call Manager directly with arrays; this one sends what
 * the pages get ($_GET strings, JSON bodies, null turns, activeship -1 / "-1"), so a native type that the pages violate
 * shows up as a 500, a TypeError reply or a TypeError in the PHP error log.
 *
 *   sh tests/server/endpoints/run.sh            (host; runs this in fvlab-php-1)
 *
 * Checks per request: HTTP status < 500; no "Fatal error" / "Uncaught" / TypeError text in the body; the JSON endpoints
 * parse. After the run: no TypeError / fatal / Uncaught line in the PHP error log written during the run. Game-rule error
 * replies ({"error": ...} without a PHP error) are listed but pass. Creates games and a saved fleet in the lab DB.
 * FV_EP_BASE: the site (default http://nginx). FV_EP_LOG: the PHP error log (default /usr/local/var/log/php-errors.log).
 */
error_reporting(E_ALL);

$BASE = getenv('FV_EP_BASE') ?: 'http://nginx';
$LOG = getenv('FV_EP_LOG') ?: '/usr/local/var/log/php-errors.log';
$TMP = sys_get_temp_dir() . '/fv-endpoints-' . getmypid();
@mkdir($TMP);
$started = microtime(true);
$logStart = is_file($LOG) ? filesize($LOG) : 0;

$fails = [];
$notes = [];
$count = 0;
const PHP_ERR = '/(Fatal error|Uncaught |TypeError|ArgumentCountError|must be of type|Parse error)/';

final class Client
{
    public string $jar;
    public int $userid = 0;
    public function __construct(public string $name, string $tmp) { $this->jar = "$tmp/$name.jar"; }

    /** @return array{0:int,1:string,2:string} code, body, Location */
    public function req(string $method, string $path, $body = null, bool $json = false): array
    {
        global $BASE;
        $ch = curl_init("$BASE/$path");
        $headers = [];
        curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_COOKIEJAR => $this->jar, CURLOPT_COOKIEFILE => $this->jar,
            CURLOPT_FOLLOWLOCATION => false, CURLOPT_TIMEOUT => 120, CURLOPT_HEADER => true, CURLOPT_ENCODING => '']);
        if ($method === 'POST') {
            curl_setopt($ch, CURLOPT_POST, true);
            if ($json) {
                curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body, JSON_UNESCAPED_SLASHES));
                $headers[] = 'Content-Type: application/json; charset=utf-8';
            } else {
                curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($body));
            }
        }
        $headers[] = 'X-Requested-With: XMLHttpRequest';
        curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
        $raw = curl_exec($ch);
        $code = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $hsize = (int)curl_getinfo($ch, CURLINFO_HEADER_SIZE);
        if ($raw === false) return [0, curl_error($ch), ''];
        $head = substr($raw, 0, $hsize);
        $loc = preg_match('/^Location:\s*(\S+)/mi', $head, $m) ? $m[1] : '';
        return [$code, (string)substr($raw, $hsize), $loc];
    }
}

/** One request and its checks. $kind: json (must parse), html, any. Returns the decoded JSON (or the body). */
function call(Client $c, string $label, string $method, string $path, $body = null, string $kind = 'json', bool $jsonBody = true, bool $quiet = false)
{
    global $fails, $notes, $count, $lastLocation;
    $count++;
    [$code, $text, $loc] = $c->req($method, $path, $body, $jsonBody && $method === 'POST');
    $lastLocation = $loc;
    $tag = "[{$c->name}] $label ($method $path)";
    if ($code === 0 || $code >= 500) { $fails[] = "$tag: HTTP $code " . substr(trim(strip_tags($text)), 0, 300); return null; }
    if (preg_match(PHP_ERR, $kind === 'html' ? strip_tags($text) : $text, $m) && ($kind !== 'html' || preg_match('/(Fatal error|Uncaught |Parse error)/', $text))) {
        $fails[] = "$tag: PHP error in the reply: " . substr($text, max(0, strpos($text, $m[1]) - 100), 400); return null;
    }
    if ($kind !== 'json') return $text;
    $t = trim($text);
    $d = json_decode($t, true);
    if ($t === '' || ($d === null && $t !== 'null')) { $fails[] = "$tag: not JSON: " . substr($t, 0, 300); return null; }
    if (is_array($d) && isset($d['error']) && !$quiet) $notes[] = "$tag: error reply: " . substr(json_encode($d['error']), 0, 200);
    return $d;
}

function fail(string $msg): void { global $fails; $fails[] = $msg; }

/** Player text as the server stores it: no emoji (4-byte UTF-8), as DBManager::fitUtf8mb3 strips them, utf8mb3 columns. */
function stored(string $text): string
{
    $fit = preg_replace('/ ?[\x{10000}-\x{10FFFF}]+/u', '', $text);
    return $fit === $text ? $text : trim($fit);
}

function login(string $user, string $tmp): Client
{
    $c = new Client($user, $tmp);
    call($c, 'login', 'POST', 'index.php', ['user' => $user, 'pass' => 'password'], 'any', false);
    global $lastLocation;
    if (strpos($lastLocation, 'games.php') === false) fail("[$user] login did not redirect to games.php");
    $c->userid = (int)getenv('FV_EP_UID_' . $user);
    return $c;
}

/** The client's full-data poll (gamedata.ts: turn -1, phase -3, last_time 0); $activeship as the query string sends it. */
function poll(Client $c, int $gameid, string $label = 'poll', $activeship = -1, $turn = -1, $phase = -3)
{
    $q = http_build_query(['gameid' => $gameid, 'turn' => $turn, 'phase' => $phase, 'activeship' => $activeship,
        'playerid' => $c->userid, 'last_time' => 0, 'time' => (int)(microtime(true) * 1000)]);
    return call($c, $label, 'GET', "gamedata.php?$q");
}

/** gamedata.php POST as ajaxInterface.submitGamedata sends it (JSON body, ships as JSON text). */
function submit(Client $c, int $gameid, array $gd, string $ships, int $slotid, string $label, array $extra = [])
{
    $post = ['turn' => $gd['turn'], 'phase' => $gd['phase'], 'activeship' => $gd['activeship'], 'gameid' => $gameid,
        'playerid' => $c->userid, 'slotid' => $slotid, 'status' => $gd['status'] ?? '', 'ships' => $ships] + $extra;
    return call($c, $label, 'POST', 'gamedata.php', $post);
}

function createGame(Client $c, string $name, bool $cpuSecond): int
{
    //points and the zone sizes as strings: the create-game page sends an edited field as the input's text.
    global $lastLocation;
    $slot = fn($id, $team, $x, $extra = []) => ['id' => $id, 'team' => $team, 'name' => "Team $team", 'points' => '3500', 'depx' => $x, 'depy' => 0,
        'deptype' => 'box', 'depwidth' => '10', 'depheight' => '30', 'depavailable' => '1'] + $extra;
    $data = ['gamename' => $name, 'background' => 'maps/01.jpg', 'gamespace' => '42x30', 'flight' => '',
        'slots' => [$slot(1, 1, -21), $slot(2, 2, 21, $cpuSecond ? ['cpu' => true, 'cpuLevel' => 'normal'] : [])],
        'rules' => new stdClass(), 'description' => 'endpoint suite', 'scenario' => '', 'inServiceDate' => null, 'password' => ''];
    call($c, "create game ($name)", 'POST', 'creategame.php', ['docreate' => 'true', 'data' => json_encode($data)], 'html', false);
    if (!preg_match('/gameid=(\d+)/', $lastLocation, $m)) { fail("[$c->name] creategame.php did not redirect to the lobby (Location '$lastLocation')"); return 0; }
    return (int)$m[1];
}

function hyperion(Client $c, int $slot, int $team, int $n = 1): string
{
    $rows = [];
    //ids as the lobby makes them for a bought unit (gamelobby.ts: Date.now() + 5 random letters), text
    for ($i = 1; $i <= $n; $i++) $rows[] = ['id' => (int)(microtime(true) * 1000) . substr(str_shuffle('abcdefghijklmnopqrstuvwxyz0123456789'), 0, 5), 'phpclass' => 'Hyperion', 'userid' => $c->userid, 'name' => "Hyperion 🚀 -$i", 'slot' => $slot,
        'team' => $team, 'pointCostEnh' => 0, 'pointCostEnh2' => 0, 'movement' => [], 'EW' => [], 'enhancementOptions' => [], 'systems' => []];
    return json_encode($rows);
}

function pages(Client $c, int $gameid, string $what): void
{
    call($c, "game.php $what", 'GET', "game.php?gameid=$gameid", null, 'html');
    call($c, "game.php $what, turn/activeship", 'GET', "game.php?gameid=$gameid&turn=1&activeship=-1", null, 'html');
    call($c, "gamelobby.php $what", 'GET', "gamelobby.php?gameid=$gameid", null, 'html');
}

/* ---------------------------------------------------------------------------------------------------------------- */

$uids = ['player1' => 3, 'player2' => 4];
foreach ($uids as $u => $id) putenv("FV_EP_UID_$u=$id");
$p1 = login('player1', $TMP);
$p2 = login('player2', $TMP);

// lists
foreach ([$p1, $p2] as $c) {
    call($c, 'games page', 'GET', 'games.php', null, 'html');
    call($c, 'game list', 'GET', 'allgames.php');
    call($c, 'recent games', 'GET', 'recentgameslist.php');
    call($c, 'fire-phase games', 'GET', 'firePhaseGames.php');
}
call($p1, 'creategame page', 'GET', 'creategame.php', null, 'html');
call($p1, 'factions', 'GET', 'getFactions.php', null, 'any');

/* Game A: two humans in the lobby - take / leave / retake, random fleet, the pages and the poll in a LOBBY game. */
$ga = createGame($p1, 'EP lobby ' . date('His'), false);
if ($ga) {
    poll($p1, $ga, 'lobby poll');
    call($p2, 'take slot 2', 'POST', 'slot.php', ['action' => 'takeslot', 'gameid' => $ga, 'slotid' => 2], 'json', false);
    call($p2, 'leave slot 2', 'POST', 'slot.php', ['action' => 'leaveslot', 'gameid' => $ga, 'slotid' => 2], 'json', false);
    call($p2, 'retake slot 2', 'POST', 'slot.php', ['action' => 'takeslot', 'gameid' => $ga, 'slotid' => 2], 'json', false);
    call($p2, 'retake slot 2 (JSON body)', 'POST', 'slot.php', ['action' => 'takeslot', 'gameid' => $ga, 'slotid' => 2], 'json', true, true);
    pages($p1, $ga, '(lobby)');
    pages($p2, $ga, '(lobby, player2)');
    poll($p2, $ga, 'lobby poll, string activeship', '-1');
    poll($p2, $ga, 'lobby poll, no turn', -1, '');
    call($p1, 'random fleet', 'POST', 'randomFleet.php', ['gameid' => $ga, 'slotid' => 1, 'faction' => 'Earth Alliance', 'isd' => null, 'left' => 1500, 'bought' => []]);
    call($p1, 'faction blueprints', 'POST', 'gamelobbyloader.php', ['faction' => 'Earth Alliance'], 'any');
    call($p2, 'fast poll (last_time now)', 'GET', 'gamedata.php?' . http_build_query(['gameid' => $ga, 'turn' => 0, 'phase' => -2,
        'activeship' => -1, 'playerid' => $p2->userid, 'last_time' => microtime(true) + 5, 'time' => 0]));
    call($p1, 'lobby leave by GET', 'GET', "gamelobby.php?gameid=$ga&leave=1", null, 'any');
}

/* Chat (the game chat and the global one, single and batched polls). */
if ($ga) {
    call($p1, 'chat post', 'POST', 'chatdata.php', ['gameid' => $ga, 'message' => 'endpoint 🚀 suite'], 'json', false);
    $chat = call($p2, 'chat poll', 'GET', "chatdata.php?gameid=$ga&lastid=0");
    // chatdata.php keeps an emoji as an HTML entity, so chat needs no stripping (DBManager::fitUtf8mb3)
    if (strpos((string)json_encode($chat, JSON_UNESCAPED_UNICODE), 'endpoint &#128640; suite') === false) fail('chat: the message with an emoji is not in the poll as an entity: ' . substr((string)json_encode($chat, JSON_UNESCAPED_UNICODE), 0, 300));
    call($p2, 'chat batched poll', 'GET', "chatdata.php?chats=0:0,$ga:0");
    call($p2, 'chat seen (POST)', 'POST', 'playerChatInfo.php', ['gameid' => $ga], 'json', false);
    call($p2, 'chat seen (GET)', 'GET', "playerChatInfo.php?gameid=$ga");
}

/* Saved fleets. */
$saved = call($p1, 'save fleet', 'POST', 'saveFleet.php', ['name' => 'EP fleet', 'userid' => $p1->userid, 'points' => 1000, 'isPublic' => false,
    'ships' => hyperion($p1, 1, 1, 2)]);
$list = call($p1, 'saved fleets', 'GET', 'getSavedFleets.php');
$fid = null;
if (is_array($list)) foreach ((isset($list['fleets']) ? $list['fleets'] : $list) as $f) if (is_array($f) && ($f['name'] ?? '') === 'EP fleet') $fid = (int)$f['id'];
if ($fid) {
    call($p1, 'load fleet', 'POST', 'loadSavedFleet.php', ['listid' => $fid, 'includeDamage' => true, 'includeCriticals' => false]);
    call($p1, 'fleet public', 'POST', 'changeAvailabilityFleet.php', ['id' => $fid]);
    call($p1, 'delete fleet', 'POST', 'deleteSavedFleet.php', ['id' => $fid]);
} else fail('[player1] the saved fleet "EP fleet" is not in getSavedFleets.php');
require __DIR__ . '/savedfleets.php'; // saved fleets built from the real blueprints, saved, listed, loaded, compared

/* The submit's active-ship check (OrderGuard::activeShipMismatch, Manager::submitForPlayer), in-process (activeship.php):
   a ship id, -1 or a list on either side, never a TypeError (until 2026-12-19 a mixed or a single-id pair threw one). */
$count++;
$as = json_decode((string)shell_exec('php ' . escapeshellarg(__DIR__ . '/activeship.php') . ' 2>&1'), true);
if (!is_array($as)) fail('activeship.php gave no JSON');
else foreach ($as as $problem) fail($problem);

/* The CPU's OSAT turn posted as the TS client posts it (osatturn.php): requiredThrust [] and assignedThrust []. */
$count++;
$ot = json_decode((string)shell_exec('php ' . escapeshellarg(__DIR__ . '/osatturn.php') . ' 2>&1'), true);
if (!is_array($ot)) fail('osatturn.php gave no JSON');
else foreach ($ot as $problem) fail($problem);

/* A cloaked ship's Trek shield projection: doProtect answers in the shape the damage code reads (cloakedshield.php). */
$count++;
$cs = json_decode((string)shell_exec('php ' . escapeshellarg(__DIR__ . '/cloakedshield.php') . ' 2>&1'), true);
if (!is_array($cs)) fail('cloakedshield.php gave no JSON');
else foreach ($cs as $problem) fail($problem);

/* The CPU never begins an extended turn it could not complete next turn (extendedturn.php). */
$count++;
$et = json_decode((string)shell_exec('php ' . escapeshellarg(__DIR__ . '/extendedturn.php') . ' 2>&1'), true);
if (!is_array($et)) fail('extendedturn.php gave no JSON');
else foreach ($et as $problem) fail($problem);

/* GAME CREATION VARIANTS: creategame.php with the payloads the create-game page (client/UI/createGame.js, setData) can
   build. The page starts every slot from integer literals, but an edited slot field keeps the input's TEXT ("3500"),
   a cleared number input sends "", the rules come from checkboxes / selects (parseInt'd), a map template adds
   rules.terrainLayout, and the scenario / In-Service Date / password ride beside the rules. Each variant must redirect
   to its lobby, show the lobby page, read its slots back as numbers, and (where marked) START against CPU slots, so
   the rule set-up at game start (terrain placement, gravity well, nebula, storm...) runs on the same data too. */
function pageSlot(int $id, int $team, $x, array $over = []): array
{
    return $over + ['id' => $id, 'team' => $team, 'name' => "Team $team", 'points' => 3500, 'depx' => $x, 'depy' => 0, 'deptype' => 'box',
        'depwidth' => 10, 'depheight' => 30, 'depavailable' => 1];
}

function pageGame(string $name, array $slots, array $over = []): array
{
    return $over + ['gamename' => $name, 'background' => 'maps/01.jpg', 'slots' => $slots, 'gamespace' => '42x30', 'flight' => '',
        'rules' => new stdClass(), 'description' => "TIER: Any\nendpoint suite", 'scenario' => ['v' => 1], 'inServiceDate' => null, 'password' => null];
}

function createVariant(Client $c, string $label, array $data): int
{
    global $lastLocation;
    call($c, "create game: $label", 'POST', 'creategame.php', ['docreate' => 'true', 'data' => json_encode($data)], 'html', false);
    if (!preg_match('/gameid=(\d+)/', $lastLocation, $m)) { fail("[$c->name] create game: $label did not redirect to the lobby (Location '$lastLocation')"); return 0; }
    $gid = (int)$m[1];
    call($c, "lobby page: $label", 'GET', "gamelobby.php?gameid=$gid", null, 'html');
    $gd = poll($c, $gid, "lobby poll: $label");
    if (!is_array($gd)) return $gid;
    if ((string)($gd['name'] ?? '') !== stored($data['gamename'])) fail("create game: $label: game name " . json_encode($gd['name'] ?? null) . ', sent ' . json_encode($data['gamename']));
    // every slot back as the numbers that were meant, whatever type the page sent them as
    foreach ($data['slots'] as $sent) {
        $got = null;
        foreach (($gd['slots'] ?? []) as $slot) if ((int)($slot['slot'] ?? 0) === (int)$sent['id']) $got = $slot;
        if ($got === null) { fail("create game: $label: slot {$sent['id']} is missing from the poll"); continue; }
        foreach (['points', 'depwidth', 'depheight', 'depavailable', 'team'] as $f) {
            $want = (int)$sent[$f];
            if (!is_int($got[$f] ?? null) || $got[$f] !== $want) fail("create game: $label: slot {$sent['id']} $f is " . json_encode($got[$f] ?? null) . ", sent " . json_encode($sent[$f]));
        }
        foreach (['depx', 'depy'] as $f) if ((int)($got[$f] ?? 'x') !== (int)$sent[$f]) fail("create game: $label: slot {$sent['id']} $f is " . json_encode($got[$f] ?? null) . ", sent " . json_encode($sent[$f]));
        if ((string)($got['name'] ?? '') !== stored((string)$sent['name'])) fail("create game: $label: slot {$sent['id']} name is " . json_encode($got['name'] ?? null));
    }
    return $gid;
}

/** Buys player1's slot 1, lets the CPU compose every other slot, and polls until the game is ACTIVE (turn 1 begun). */
function startAgainstCpu(Client $c, int $gid, array $data, string $label): void
{
    $gd = poll($c, $gid, "start: $label");
    if (!is_array($gd)) return;
    $head = ['turn' => $gd['turn'], 'phase' => $gd['phase'], 'activeship' => $gd['activeship'], 'status' => $gd['status']];
    submit($c, $gid, $head, hyperion($c, 1, (int)$data['slots'][0]['team'], 1), 1, "buy fleet (Ready): $label");
    foreach ($data['slots'] as $slot) if ((int)$slot['id'] !== 1) {
        if (!empty($slot['buyByHand'])) // the creator buys the CPU slot's fleet in the lobby (the cpuSlot submit)
            submit($c, $gid, $head, hyperion($c, (int)$slot['id'], (int)$slot['team'], 2), (int)$slot['id'], "buy CPU slot {$slot['id']} fleet: $label", ['cpuSlot' => 1]);
        else
            submit($c, $gid, $head, '[]', (int)$slot['id'], "auto-compose CPU slot {$slot['id']}: $label", ['autoCompose' => 1]);
    }
    for ($i = 0; $i < 30; $i++) {
        $gd = poll($c, $gid, "start poll: $label");
        if (!is_array($gd)) return;
        if (($gd['status'] ?? '') === 'ACTIVE') {
            call($c, "game.php: $label", 'GET', "game.php?gameid=$gid", null, 'html');
            // the bought units' names ("Hyperion 🚀 -1") are stored without the emoji
            foreach (($gd['ships'] ?? []) as $ship) if ((int)($ship['slot'] ?? 0) === 1 && ($ship['phpclass'] ?? '') === 'Hyperion'
                && !preg_match('/^Hyperion -\d+$/', (string)($ship['name'] ?? ''))) fail("create game: $label: a bought Hyperion is named " . json_encode($ship['name'] ?? null));
            return;
        }
        usleep(300000);
    }
    fail("create game: $label never started (status " . json_encode($gd['status'] ?? null) . ')');
}

$cpu = ['cpu' => true, 'cpuLevel' => 'normal'];
$stamp = date('His');

// every slot field edited on the page: the input's text, a cleared number input ("" = 0), a late arrival, a renamed slot
$v = pageGame("EP edited 🚀 slots $stamp", [
    pageSlot(1, 1, '-15', ['name' => 'Héros 🚀 "1" <b>', 'points' => '4000', 'depy' => '3', 'depwidth' => '8', 'depheight' => '20']),
    pageSlot(2, 2, '21', $cpu + ['points' => '4000', 'depy' => '', 'depavailable' => '2', 'buyByHand' => true]),
]);
if ($g = createVariant($p1, 'edited slots (text)', $v)) startAgainstCpu($p1, $g, $v, 'edited slots (text)');

// Unlimited points (every slot -1), an unlimited map, the flight-size box
$v = pageGame("EP unlimited $stamp", [pageSlot(1, 1, -21, ['points' => -1]), pageSlot(2, 2, 21, $cpu + ['points' => -1])],
    ['gamespace' => '-1x-1', 'flight' => 1]);
if ($g = createVariant($p1, 'unlimited points and map', $v)) startAgainstCpu($p1, $g, $v, 'unlimited points and map');

// a custom map size with every terrain and option rule the page offers (Nebula and Mines exclude each other: next one)
$v = pageGame("EP all terrain $stamp", [pageSlot(1, 1, -25), pageSlot(2, 2, 25, $cpu)], ['gamespace' => '60x40', 'rules' => [
    'asteroids' => 6, 'moons' => ['small' => 1, 'medium' => 1, 'large' => 1], 'dustAndMeteors' => ['meteors' => 3], 'dustZone' => ['coverage' => 20],
    'emStorm' => 1, 'gravityWell' => 2, 'terrainDrift' => ['asteroids' => 1, 'meteors' => 1], 'initiativeCategories' => 3, 'desperate' => 2,
    'allowReinforcements' => 1, 'friendlyFire' => 1]]);
if ($g = createVariant($p1, 'all terrain and options', $v)) startAgainstCpu($p1, $g, $v, 'all terrain and options');

$v = pageGame("EP nebula $stamp", [pageSlot(1, 1, -21), pageSlot(2, 2, 21, $cpu)], ['rules' => ['nebula' => 1, 'gravityWell' => 3]]);
if ($g = createVariant($p1, 'nebula', $v)) startAgainstCpu($p1, $g, $v, 'nebula');
$v = pageGame("EP mines $stamp", [pageSlot(1, 1, -21), pageSlot(2, 2, 21, $cpu)], ['rules' => ['allowMines' => 1, 'gravityWell' => 1]]);
if ($g = createVariant($p1, 'mines allowed', $v)) startAgainstCpu($p1, $g, $v, 'mines allowed');

// a map template with pre-placed terrain (createGame.js MAP_CONFIGS "closeQuarters", a few of its units)
$v = pageGame("EP template $stamp", [pageSlot(1, 1, -15, ['depwidth' => 5, 'depheight' => 20]), pageSlot(2, 2, 15, $cpu + ['depwidth' => 5, 'depheight' => 20])],
    ['gamespace' => '36x24', 'rules' => ['terrainLayout' => ['name' => 'Close Quarters', 'units' => [
        ['type' => 'asteroidL', 'q' => -4, 'r' => 2], ['type' => 'asteroid2', 'q' => -3, 'r' => 8, 'h' => 0], ['type' => 'dust', 'q' => -2, 'r' => 1],
        ['type' => 'meteors', 'q' => 0, 'r' => 3], ['type' => 'asteroidL', 'q' => 3, 'r' => 2], ['type' => 'asteroid2', 'q' => 2, 'r' => 8, 'h' => 3],
        ['type' => 'dust', 'q' => 2, 'r' => 1], ['type' => 'asteroidS', 'q' => 1, 'r' => 10]]]]]);
if ($g = createVariant($p1, 'map template terrain', $v)) startAgainstCpu($p1, $g, $v, 'map template terrain');

// three teams, two slots each, every other slot a CPU at another level, numbers as text
$v = pageGame("EP three teams $stamp", [
    pageSlot(1, 1, '-21', ['points' => '2000']), pageSlot(2, 1, '-21', $cpu + ['points' => '2000', 'depy' => '-10', 'cpuLevel' => 'easy']),
    pageSlot(3, 2, '21', $cpu + ['points' => '2000', 'cpuLevel' => 'hard']), pageSlot(4, 2, '21', $cpu + ['points' => '2000', 'depy' => '10']),
    pageSlot(5, 3, '0', $cpu + ['points' => '2000', 'depy' => '14', 'depheight' => '5', 'depwidth' => '30']),
    pageSlot(6, 3, '0', $cpu + ['points' => '2000', 'depy' => '-14', 'depheight' => '5', 'depwidth' => '30', 'depavailable' => '3'])]);
if ($g = createVariant($p1, 'three teams, CPU slots', $v)) startAgainstCpu($p1, $g, $v, 'three teams, CPU slots');

// the scenario card (with "Other" and "Up to X points" custom values), an In-Service Date and a password: private game
$v = pageGame("EP private $stamp", [pageSlot(1, 1, -21), pageSlot(2, 2, 21)], [
    'scenario' => ['tier' => 'Other', 'tierCustom' => 'Tier 1.5', 'fleetRequirements' => 'None', 'customFactions' => 'Allowed',
        'forbiddenFactions' => '', 'enhancements' => 'Up to X points', 'enhancementsPoints' => '150', 'mapBorders' => 'Floating',
        'victoryConditions' => 'Other', 'victoryCustom' => 'Hold the centre', 'additionalInfo' => "line 1\nline 2 \u{1F680}"],
    'inServiceDate' => 2250, 'password' => 'sekrit']);
if ($g = createVariant($p1, 'private, scenario, ISD', $v)) {
    call($p2, 'private lobby page (no password)', 'GET', "gamelobby.php?gameid=$g", null, 'html');
    $r = call($p2, 'take slot in a private game (no password)', 'POST', 'slot.php', ['action' => 'takeslot', 'gameid' => $g, 'slotid' => 2], 'json', false, true);
    if (!is_array($r) || !isset($r['error'])) fail('[player2] took a slot in a private game without its password: ' . json_encode($r));
}

// Ladder (two slots, no CPU) and Fleet Test (a CPU mark is ignored there)
$v = pageGame("EP ladder $stamp", [pageSlot(1, 1, -21), pageSlot(2, 2, 21)], ['rules' => ['ladder' => 1]]);
createVariant($p1, 'ladder', $v);
$v = pageGame("EP fleet test $stamp", [pageSlot(1, 1, -21, ['points' => '5000']), pageSlot(2, 2, 21, $cpu)], ['rules' => ['fleetTest' => 1]]);
createVariant($p1, 'fleet test', $v);
call($p1, 'games list after the variants', 'GET', 'allgames.php');

/* Game B: player1 against a CPU slot - buy, auto-compose the CPU fleet, then whole turns through gamedata.php. */
$gb = createGame($p1, 'EP cpu ' . date('His'), true);
$turnsWanted = (int)(getenv('FV_EP_TURNS') ?: 2);
if ($gb) {
    call($p1, 'lobby page (cpu game)', 'GET', "gamelobby.php?gameid=$gb", null, 'html');
    $gd = poll($p1, $gb, 'lobby poll (cpu game)');
    if (is_array($gd)) {
        submit($p1, $gb, ['turn' => $gd['turn'], 'phase' => $gd['phase'], 'activeship' => $gd['activeship'], 'status' => $gd['status']],
            hyperion($p1, 1, 1, 2), 1, 'buy fleet (Ready)');
        submit($p1, $gb, ['turn' => $gd['turn'], 'phase' => $gd['phase'], 'activeship' => $gd['activeship'], 'status' => $gd['status']],
            '[]', 2, 'auto-compose the CPU fleet', ['autoCompose' => 1]);
    }
    $startTurn = null; $done = false; $phasesSeen = [];
    for ($i = 0; $i < 40 && !$done; $i++) {
        $gd = poll($p1, $gb, 'turn poll', -1);
        if (!is_array($gd)) break;
        if (($gd['status'] ?? '') !== 'ACTIVE') { usleep(300000); continue; }
        if ($startTurn === null) {
            $startTurn = (int)$gd['turn'];
            pages($p1, $gb, '(active)');
            poll($p1, $gb, 'poll, string activeship', (string)json_encode($gd['activeship']));
            poll($p1, $gb, 'poll, activeship -1 string', '-1');
            call($p1, 'auto deploy plan', 'POST', 'autoDeploy.php', ['gameid' => $gb]);
        }
        $phasesSeen[(int)$gd['turn'] . ':' . (int)$gd['phase']] = true;
        if ((int)$gd['turn'] >= $startTurn + $turnsWanted && (int)$gd['phase'] == 1) { $done = true; break; }
        $o = json_decode((string)shell_exec('php -d apc.enable_cli=1 ' . escapeshellarg(__DIR__ . '/orders.php') . " $gb {$p1->userid} 2>&1"), true);
        if (!is_array($o)) { fail('orders.php gave no JSON'); break; }
        if (isset($o['deciderError'])) $notes[] = "decider fell back: {$o['deciderError']}";
        if ($o['owes']) {
            $ph = (int)$o['phase'];
            if ($ph == 1 && empty($savedDone)) { // the saved-orders draft and the clear, in Initial Orders
                call($p1, 'saveOrders save', 'POST', 'saveOrders.php', ['action' => 'save', 'gameid' => $gb, 'turn' => $o['turn'], 'phase' => $ph,
                    'orders' => json_encode(['v' => 1, 'turn' => $o['turn'], 'phase' => $ph, 'ships' => new stdClass()])]);
                call($p1, 'game.php with saved orders', 'GET', "game.php?gameid=$gb", null, 'html');
                call($p1, 'saveOrders clear', 'POST', 'saveOrders.php', ['action' => 'clear', 'gameid' => $gb]);
                $savedDone = true;
            }
            if ($ph == 2 && empty($moveDone)) { // movement: the mine sweep and the gravitic rotate asks for the moving unit
                $ships = json_decode($o['ships'], true);
                $sid = is_array($ships) && $ships ? (int)($ships[0]['id'] ?? 0) : 0;
                $moves = json_encode(is_array($ships) && $ships ? ($ships[0]['movement'] ?? []) : []);
                call($p1, 'mineSweep', 'POST', 'mineSweep.php', ['gameid' => $gb, 'turn' => $o['turn'], 'shipid' => $sid, 'known' => 0, 'moves' => $moves]);
                call($p1, 'gravRotate', 'POST', 'gravRotate.php', ['gameid' => $gb, 'turn' => $o['turn'], 'shipid' => $sid, 'moves' => $moves]);
                $moveDone = true;
            }
            $r = submit($p1, $gb, $o, $o['ships'], 1, "submit turn {$o['turn']} phase $ph");
            if (is_array($r) && isset($r['error'])) { fail("[player1] submit turn {$o['turn']} phase $ph refused: " . json_encode($r['error'])); break; }
        } else usleep(200000);
    }
    if (!$done) fail('the CPU game did not reach Initial Orders of turn ' . (($startTurn ?? 0) + $turnsWanted) . ' (phases seen: ' . implode(' ', array_keys($phasesSeen)) . ')');
    else $notes[] = 'CPU game ' . $gb . ' played through: ' . implode(' ', array_keys($phasesSeen));
    call($p1, 'replay', 'GET', "replay.php?gameid=$gb&turn=" . max(1, (int)($startTurn ?? 1)));
    call($p2, 'replay (not in the game)', 'GET', "replay.php?gameid=$gb&turn=1");
    poll($p2, $gb, 'spectator poll');
    call($p2, 'game.php spectator', 'GET', "game.php?gameid=$gb", null, 'html');
    // a visitor who is not logged in may watch too (also a player whose session has run out)
    $guest = new Client('guest', $TMP);
    call($guest, 'game.php, not logged in', 'GET', "game.php?gameid=$gb", null, 'html');
    $gd = poll($guest, $gb, 'poll, not logged in');
    if (is_array($gd) && empty($gd['ships'])) fail('[guest] the poll of a visitor who is not logged in has no ships: ' . substr((string)json_encode($gd), 0, 200));
}
call($p1, 'logout', 'GET', 'logout.php', null, 'any');

/* The PHP error log written during the run. */
clearstatcache();
$logLines = [];
if (is_file($LOG) && filesize($LOG) > $logStart) {
    $fh = fopen($LOG, 'r');
    fseek($fh, $logStart);
    while (($line = fgets($fh)) !== false) if (preg_match(PHP_ERR, $line)) $logLines[] = rtrim(substr($line, 0, 600));
    fclose($fh);
}
foreach (array_slice($logLines, 0, 20) as $l) fail("error log: $l");
if (count($logLines) > 20) fail('error log: ' . (count($logLines) - 20) . ' more lines');

array_map('unlink', glob("$TMP/*") ?: []);
@rmdir($TMP);

printf("endpoint suite: %d requests, games %s / %s, %.1f s\n", $count, $ga ?: '-', $gb ?: '-', microtime(true) - $started);
foreach ($notes as $n) echo "  note: $n\n";
foreach ($fails as $f) echo "  FAIL: $f\n";
echo $fails ? "FAILED (" . count($fails) . ")\n" : "ok\n";
exit($fails ? 1 : 0);
