<?php declare(strict_types=1);

require_once dirname(__DIR__) . '/varconfig.php'; 

set_error_handler(
    function ($errno, $errstr, $file, $line)
    {
        throw new ErrorException($errstr, $errno, 1, $file, $line);
    }
);

class Manager{

    /**
     * @var DBManager null
     */
    private static $dbManager = null;

    /**
     * Latched connect failure for THIS request.
     *
     * WHY THIS EXISTS
     * ---------------
     * initDBManager() used to assign $dbManager only on success, so a failed connect
     * left the static null. Every entry point catches the exception and returns an
     * error string rather than rethrowing, so the caller carries on and calls in
     * again -- and each call re-entered mysqli_connect. During the 2026-09-01
     * "Too many connections" bursts that meant the app hammered an already-exhausted
     * connection pool once per call instead of once per request: the one behaviour
     * here that actively deepened the outage rather than merely suffering it.
     *
     * With the latch, the first failure is remembered and every later call in the
     * same request rethrows it immediately without touching the network.
     *
     * WARNING: this must stay a PHP static and must NEVER be cached in APCu. Its
     * correct lifetime is exactly one request. A shared latch would let a single
     * unlucky request lock every other process out of a database that had already
     * recovered -- turning a blip into a self-inflicted outage.
     *
     * The identical exception OBJECT is rethrown, not a copy, so its trace still
     * points at the real connect failure; Debug::error dedupes on object identity so
     * this still produces one log frame per request, not one per call.
     */
    private static $dbUnavailable = null;

    private static function initDBManager(): void {
        global $database_host;
    	global $database_name;
    	global $database_user;
    	global $database_password;
        if (self::$dbUnavailable !== null)
            throw self::$dbUnavailable;

        if (self::$dbManager == null) {
            try {
                self::$dbManager = new DBManager($database_host ?? "mariadb", 3306, $database_name, $database_user, $database_password);
            } catch (Throwable $e) {
                self::$dbUnavailable = self::asUnavailable($e);
                throw self::$dbUnavailable;
            }
        }
    }

    /**
     * Give a failed connect the stable, machine-readable code 300 the client can act on.
     *
     * WHY THIS IS NEEDED
     * ------------------
     * DBManager deliberately throws code 300 for "cannot reach the database" -- but that
     * line never ran. DBManager.php opens with mysqli_report(MYSQLI_REPORT_ERROR), and
     * this file registers a global set_error_handler that turns warnings into
     * ErrorException, so the failure is thrown from INSIDE mysqli_connect() before
     * DBManager can test its own return value. What reached the client was code 2
     * (E_WARNING), indistinguishable from any other error -- so the chat client had no
     * way to tell "database at capacity, this will pass" from a real fault, and showed a
     * modal dialog for every one. See CHAT_DB_RESILIENCE_PLAN.md item 7.
     *
     * Narrowing that set_error_handler was the alternative and was rejected: it is
     * registered at include time and converts every PHP warning in the whole request, in
     * any file, so changing it reaches far beyond this problem.
     *
     * The message is replaced with a fixed string rather than passed through. The catch
     * sites in this class interpolate getMessage() straight into a hand-built JSON
     * string, so a driver message containing a quote would produce a malformed body --
     * and the client would get a parse error instead of the marker this exists to send.
     * A fixed string is also one less piece of database detail on the wire. The original
     * is kept as the previous exception, and Debug::error logs the whole chain.
     */
    private static function asUnavailable(Throwable $e): Exception|Throwable
    {
        if ($e instanceof Exception && $e->getCode() === 300) {
            return $e;
        }

        return new Exception('Database unavailable', 300, $e);
    }

    // Lightweight APCu debug logger, gated on FV_APCU_DEBUG (defined local-only in
    // varconfig.php). No-op on live. Prefixes a tag so the lines are greppable.
    public static function apcuLog(string $msg): void {
        if (defined('FV_APCU_DEBUG') && FV_APCU_DEBUG) {
            error_log('[APCu] ' . $msg);
        }
    }

    // Public so other entry points (e.g. gamedata.php's APCu fast-poll) can build
    // APCu keys with the exact same prefix — including the deploy-version suffix —
    // rather than hardcoding "<db>_" and silently reading the wrong keys after a deploy.
    public static function getCachePrefix(): string {
        global $database_name;
        // Use a safe fallback if for some reason db name is missing, though strictly it should be there.
        // Include the deploy version so a code patch automatically orphans all
        // APCu entries produced by the previous code. Without this, the per-game
        // JSON cache (validated only against the game's last_update timestamp) can
        // survive a deploy and keep serving old-shape gamedata — e.g. system ids
        // not matching the new system count — until the game is next touched.
        // AssetLoader is loaded by global.php on every live request; guard anyway
        // so any non-web context that lacks it degrades to the old prefix instead
        // of fataling (it just won't get deploy-scoped invalidation).
        $deployVersion = class_exists('AssetLoader') ? AssetLoader::getDeployVersion() : 'v0';
        return ($database_name ?? 'default') . '_' . $deployVersion . '_';
    }

    public static function setDBManager(DBManager $dbManager): void {
        self::$dbManager = $dbManager;
    }

    //The request's one database connection, opened on first use. For code that lives outside this
    //class but must share its connection and transactions (the CPU opponent - source/server/ai/).
    public static function getDBManager(): DBManager {
        self::initDBManager();
        return self::$dbManager;
    }

    private static function deleteOldGames(): void
    {
        try {
            self::initDBManager();
            self::$dbManager->startTransaction();
            $ids = self::$dbManager->getGamesToBeDeleted();
            self::$dbManager->deleteGames($ids);
                
            self::$dbManager->endTransaction(false);
        }catch(\Throwable $e) {
            if (self::$dbManager !== null) self::$dbManager->endTransaction(true);
            throw $e;
        }
    }
    
    public static function leaveLobbySlot(int $user, int $gameid, ?int $slotid = null): void{
        try {
            self::initDBManager();
            self::$dbManager->leaveSlot($user, $gameid, $slotid);
            //CPU opponent: bots do not outstay the creator, or the last human (else the game below is never "empty")
            if (Features::reachable('cpuOpponent')) AISeats::releaseAbandoned($gameid);
            self::$dbManager->deleteEmptyGames();
            self::touchGame($gameid);

            // Drop the leaver's cached games list (getTacGames, 2s TTL): leaving redirects
            // straight to games.php, and a list cached a moment earlier still holds this game.
            // Locally that is every quick leave — /favicon.ico falls through nginx to index.php,
            // which redirects to games.php and primes the cache ~1s after each page load.
            if (function_exists('apcu_delete')) {
                apcu_delete(self::getCachePrefix() . "gameslist_" . $user);
            }
        }
        catch(exception $e) {
            throw $e;
        }
    
    }
    
    public static function getGameLobbyData(int $userid, int|bool|null $targetGameId = false): string|TacGamedata|null{
        try {
            self::initDBManager();
            
            if ($targetGameId && is_numeric($targetGameId) && $targetGameId > 0) {
                return self::getTacGamedata($targetGameId, $userid, 0, 0, -1);
            }
        } catch(Exception $e) {
            Debug::error($e);
        }
    
        return null; // Always return *something*
    }
    
    /* The lobby's scenario, as array('scenario' => ..., 'inServiceDate' => ...):
       - scenario: the Scenario Description, tac_game.scenario as its stored JSON TEXT, or null for a
         game created before it existed (the lobby then parses `description` as it always did). Kept
         as text - the page hands it to scenarioCard.normalise - so the JSON_NUMERIC_CHECK on every
         gamedata payload can never rewrite the player's free text inside it (plan §12.1 trap 1).
       - inServiceDate: the In-Service Date cutoff (tac_game.in_service_date), an int year, or null
         for none - which the lobby's ISD ship filter is locked to (plan §4.4).
       Read on their own, not through TacGamedata: neither changes after creation, so the lobby needs
       them once per page load rather than on every poll, and game.php never needs them. */
    public static function getGameScenario(?int $gameid): ?array{
        $none = array('scenario' => null, 'inServiceDate' => null);
        try {
            self::initDBManager();
            $row = self::$dbManager->getGameScenario((int)$gameid);
            $scenario = $row['scenario'];
            $inServiceDate = ($row['inServiceDate'] === null) ? 0 : (int)$row['inServiceDate'];
            return array(
                'scenario' => (is_string($scenario) && trim($scenario) !== '') ? $scenario : null,
                'inServiceDate' => ($inServiceDate > 0) ? $inServiceDate : null
            );
        } catch(Exception $e) {
            Debug::error($e);
            return $none; //the lobby falls back to the description, as for an old game, and no cutoff
        }
    return null; }

    public static function getGameLobbyDataJSON(int $userid, int $gameid){
        try {
            $timestamp = 0;
            $prefix = self::getCachePrefix();
            $cacheKey = "{$prefix}gamelobby_{$gameid}_user_{$userid}_json";

            if (function_exists('apcu_fetch')) {
                $timestamp = apcu_fetch($prefix . 'game_' . $gameid . '_last_update');
                if (!$timestamp) {
                    // Heal cold cache: If no timestamp exists, create one so we can start caching this lobby
                    $timestamp = microtime(true);
                    if (function_exists('apcu_store')) {
                        apcu_store($prefix . 'game_' . $gameid . '_last_update', $timestamp, 3600);
                    }
                }

                $cached = apcu_fetch($cacheKey);
                if ($timestamp > 0 && $cached && isset($cached['ts']) && abs($cached['ts'] - $timestamp) < 0.001) {
                     //error_log("Manager: LOBBY JSON Cache HIT for Game $gameid User $userid");
                     return $cached['json'];
                }
            }

            // Lock to prevent stampede (User F5 spam)
            $lockKey = "{$prefix}gamelobby_lock_{$gameid}_{$userid}";
            if (function_exists('apcu_add') && !apcu_add($lockKey, 1, 10)) {
                // Lock held by another request (same user/game)
                 return '{"status": "GENERATING"}';
            }

            try {
                $lobbymodel = self::getGameLobbyData($userid, $gameid);
                
                if (!$lobbymodel) {
                    return "{}";
                }

                // getGameLobbyData (via getTacGamedata) returns a JSON error string if an exception occurs
                if (is_string($lobbymodel)) {
                    return $lobbymodel;
                }

                $data = $lobbymodel->stripForJson();
                unset($lobbymodel);
                self::addCpuSlots($data, $gameid);

                if ($timestamp > 0) {
                    $data->last_update = $timestamp;
                }

                $json = json_encode($data, JSON_NUMERIC_CHECK | JSON_PARTIAL_OUTPUT_ON_ERROR);
                unset($data);

                if ($timestamp > 0 && function_exists('apcu_store') && $json) {
                    //error_log("Manager: LOBBY JSON Cache STORE/MISS for Game $gameid User $userid");
                    apcu_store($cacheKey, ['ts' => $timestamp, 'json' => $json], 3600);
                }
            } finally {
                if (function_exists('apcu_delete')) {
                    apcu_delete($lockKey);
                }
            }

            return $json;

        } catch(Exception $e) {
            $logid = Debug::error($e);
            return json_encode([
                "error" => Debug::clientMessage($e),
                "code" => $e->getCode(),
                "logid" => $logid //no file/line: they name server paths (ERROR_DISCLOSURE_PLAN.md) - the log has both
            ]);
        }
    return null; }

    public static function getTacGames(int $userid){
        
        if (!is_numeric($userid))
			return null;
        
        try {
            // Caching for Games List (Short TTL to prevent stampede)
            $prefix = self::getCachePrefix();
            $cacheKey = "{$prefix}gameslist_" . $userid;
            if (function_exists('apcu_fetch')) {
                 $cached = apcu_fetch($cacheKey);
                 if ($cached) return $cached;
                 
                 // Generation Lock
                 $lockKey = "{$prefix}gameslist_lock_{$userid}";
                 if (function_exists('apcu_add') && !apcu_add($lockKey, 1, 10)) {
                     // Return array with status object, game.php will need to handle this structure
                     return [['status' => "GENERATING"]]; 
                 }
            }

            self::initDBManager();
        
            $games = array_merge(
                self::$dbManager->getPlayerGames($userid),
                self::$dbManager->getLobbyGames($userid)
            );
            /* CPU opponent (TACTICAL_AI_PLAN.md stage T8, open decision A2's default: CPU games are listed, marked as such): a game
               with a CPU player says so on its card. One APCu read a game (AISeats::gameHasCpu); nothing at all with the feature off. */
            if (Features::reachable('cpuOpponent')) {
                foreach ($games as $index => $game) {
                    if (isset($game['id']) && AISeats::gameHasCpu($game['id'])) $games[$index]['cpu'] = true;
                }
            }

            // Cache result
            if (function_exists('apcu_store')) {
                apcu_store($cacheKey, $games, 2); // 2 seconds cache
                apcu_delete("{$prefix}gameslist_lock_{$userid}");
            }
            
            return $games;
      
        }
        catch(exception $e) {
            throw $e;
        }
        
        return $games;
    }
	
	
	public static function getPlayerName($userid){
		if (!is_numeric($userid)) return 'NONNUMERIC';
		$playerName = '';
        try {
            self::initDBManager();        
            $playerName = self::$dbManager->getPlayerName($userid);
        }
        catch(exception $e) {
            $playerName = 'EXCEPTION';
        }        
        return $playerName;		
	}


    public static function getFirePhaseGames(int $userid){
        try {
            self::initDBManager();
            
            $games = self::$dbManager->getFirePhaseGames($userid);

            if ($games == null){
                return null;
            }            
        }
        catch(exception $e) {
            throw $e;
        }
        

        return $games;


    }

    /**
     * Recent Games window (games.php). Site-wide list of games with activity in the last
     * $days days; $userid only flags which rows are the caller's. Not cached — it is
     * fetched on demand when the player opens the window, not on every page load.
     */
    public static function getRecentGames(int $userid, int $days = 7){
        if (!is_numeric($userid))
            return array();

        try {
            self::initDBManager();
            return self::$dbManager->getRecentGames((int)$userid, $days);
        }
        catch(exception $e) {
            throw $e;
        }
    return null; }
    
    
    public static function createGame(int $userid, string $data): ?int{
        $data = json_decode($data, true);

        //var_export($data);
        
        $gamename = $data["gamename"];
        $background = $data["background"];
        $gamespace = $data["gamespace"];
        $description = $data["description"];
        $scenario = self::cleanScenario($data["scenario"] ?? null);
        $inServiceDate = self::cleanInServiceDate($data["inServiceDate"] ?? null);
        $passwordHash = self::hashGamePassword($data["password"] ?? null);
        $slots = array();
        $pointsA = $data["slots"][0]["points"];
        $poinstB = $data["slots"][1]["points"];
        $rules = new GameRules(isset($data["rules"]) ? $data["rules"] : []) ;
        $rules->finaliseDustZone($gamespace); //the Dust Zone's hexes are settled here, once - the lobby shows them

        foreach ($data["slots"] as $slot){
            $slots[] = new PlayerSlotFromJSON($slot);
        }
        
        try {
            self::initDBManager();
            self::$dbManager->startTransaction();
            $gameid = self::$dbManager->createGame($gamename, $background, $slots, $userid, $gamespace, $description, json_encode($rules), $scenario, $inServiceDate, $passwordHash);
            //SystemData::initSystemData(0, $gameid);
            //No password asked: a private game's password is checked in slot.php, not in takeSlot,
            //and the creator needs none for their own game. A brand-new game's slot 1 is always free,
            //so a refusal means something is badly wrong - roll the game back rather than leave it empty.
            if (!self::takeSlot($userid, $gameid, 1))
                throw new Exception("Manager::createGame: could not seat the creator in slot 1 of game $gameid");

            //CPU opponent (TACTICAL_AI_PLAN.md section 8.1): the slots the creator marked "CPU".
            //Feature off = the mark is never read, whatever the POST says.
            if (Features::reachable('cpuOpponent') && empty($data["rules"]["fleetTest"]))
                AISeats::seatMarkedSlots($userid, $gameid, $data["slots"]);

            self::$dbManager->endTransaction(false);
            return $gameid;
        }
        catch(\Throwable $e) {
            if (self::$dbManager !== null) self::$dbManager->endTransaction(true);
            throw $e;
        }
    
    return null; }
    
    /* The submitted Scenario Description -> the JSON text stored in tac_game.scenario, or null
       when there is none (the Fleet Builder sends none). CREATE_GAME_GAMELOBBY_REDESIGN_PLAN.md
       §3.3 / §12.

       Known keys only - the list is scenarioCard.FIELDS in client/UI/scenarioCard.js, which is
       the storage contract; keep the two in step. Every value is stored as a trimmed string and
       capped, and it is rendered escaped, so option values are NOT checked against the dropdown
       lists: an unknown one costs nothing, and a new option needs no server change.

       json_encode's DEFAULT flags on purpose: they escape every non-ASCII character as \uXXXX,
       and the connection charset is 3-byte utf8, which cannot store an emoji.
       INVALID_UTF8_SUBSTITUTE keeps one bad byte from dropping the whole scenario. */
    private static $scenarioKeys = array(
        'tier', 'tierCustom', 'fleetRequirements', 'fleetRequirementsCustom', 'customFactions',
        'forbiddenFactions', 'enhancements', 'enhancementsPoints', 'mapBorders',
        'victoryConditions', 'victoryCustom', 'additionalInfo'
    );

    public static function cleanScenario($raw): string|bool|null{
        if (!is_array($raw)) return null;

        $clean = array('v' => 1);
        foreach (self::$scenarioKeys as $key) {
            if (!isset($raw[$key]) || !is_scalar($raw[$key])) continue;

            $value = trim((string)$raw[$key]);
            if ($key === 'enhancementsPoints') {
                $value = substr(preg_replace('/[^0-9]/', '', $value), 0, 6);
            } else {
                $value = mb_substr($value, 0, ($key === 'additionalInfo') ? 4000 : 200);
            }
            if ($value !== '') $clean[$key] = $value;
        }
        if (count($clean) === 1) return null; //only the version

        $json = json_encode($clean, JSON_INVALID_UTF8_SUBSTITUTE);
        return ($json === false) ? null : $json;
    }

    /* The submitted In-Service Date -> tac_game.in_service_date: a year of one to four digits, or
       null for no cutoff (blank, 0, anything else - and the Fleet Builder, which sends none). The
       lobby locks its ISD ship filter to it. CREATE_GAME_GAMELOBBY_REDESIGN_PLAN.md §3.2 / §4.4. */
    public static function cleanInServiceDate($raw): ?int{
        if (!is_scalar($raw) || is_bool($raw) || !preg_match('/^\s*(\d{1,4})\s*$/', (string)$raw, $match)) return null;
        $year = (int)$match[1];
        return ($year > 0) ? $year : null;
    }

    /* ── Private games (CREATE_GAME_GAMELOBBY_REDESIGN_PLAN.md §3.2, Stage 8) ─────────────────────
       A private game has a password (tac_game.password_hash, password_hash(PASSWORD_DEFAULT) - the
       player accounts' scheme). Until a player enters it, gamelobby.php shows them a password form
       instead of the lobby and slot.php refuses them a slot. A player who holds a slot in the game
       (its creator, from the start) never needs it; one who has entered it keeps the game unlocked
       for the rest of their session ($_SESSION['unlockedGames']).
       The hash is read by getGameAccess alone and never leaves this class: not into TacGamedata,
       the games list (only a "private" flag) or any payload (plan §12.1 trap 5).
       It guards the lobby PAGE and the slot, not the data: chatdata.php and gamedata.php serve any
       game to any logged-in player, as they always have (spectating). */
    const GAME_PASSWORD_MAX_LENGTH = 64;
    const GAME_PASSWORD_TRIES = 10;          //wrong passwords per player and game...
    const GAME_PASSWORD_TRIES_WINDOW = 900;  //...in this many seconds (APCu; none without it)

    /* The password as it is compared: trimmed - it is passed on by hand, and a space picked up in
       a copy and paste must not lock anybody out - and cut to 64 characters, and to bcrypt's 72
       bytes. Creation and entry both come through here, so a longer paste still matches. '' = none. */
    public static function normaliseGamePassword($raw): string{
        if (!is_string($raw)) return '';
        $password = mb_substr(trim($raw), 0, self::GAME_PASSWORD_MAX_LENGTH);
        while (strlen($password) > 72) $password = mb_substr($password, 0, -1);
        return $password;
    }

    //The submitted password -> the hash stored for a private game, or null for a public one.
    public static function hashGamePassword($raw): ?string{
        $password = self::normaliseGamePassword($raw);
        return ($password === '') ? null : password_hash($password, PASSWORD_DEFAULT);
    }

    /* The game as far as its lobby's door is concerned, or null when there is no such game:
       array('name', 'status', 'private', 'member', 'locked') - `locked` = private, and this player
       neither holds a slot in it nor has entered its password this session. */
    public static function getGameAccess(int $userid, int $gameid): ?array{
        if (!is_numeric($userid) || !is_numeric($gameid)) return null;
        self::initDBManager();
        $row = self::$dbManager->getGameAccess((int)$gameid, (int)$userid);
        if (!$row) return null;

        $private = ($row['passwordHash'] !== null);
        return array(
            'name' => $row['name'],
            'status' => $row['status'],
            'private' => $private,
            'member' => $row['member'],
            'locked' => $private && !$row['member'] && !self::isGameUnlocked($gameid)
        );
    }

    public static function isGameLocked(int $userid, int $gameid): bool{
        $access = self::getGameAccess($userid, $gameid);
        return $access !== null && $access['locked'];
    }

    public static function isGameUnlocked(int $gameid): bool{
        return !empty($_SESSION['unlockedGames'][(int)$gameid]);
    }

    /* Remember that this player entered the game's password. ⚠️ Writes $_SESSION: the caller must
       not have closed the session yet (gamelobby.php closes it early on purpose). */
    public static function markGameUnlocked(string $gameid): void{
        if (!isset($_SESSION['unlockedGames']) || !is_array($_SESSION['unlockedGames'])) {
            $_SESSION['unlockedGames'] = array();
        }
        $_SESSION['unlockedGames'][(int)$gameid] = true;
    }

    /* A password typed into gamelobby.php's form: 'ok' (right, or the game is not private),
       'wrong', or 'throttled' - too many wrong ones lately, and this one was not even checked. */
    public static function checkGamePassword(int $userid, string $gameid, string $raw): string{
        if (!is_numeric($userid) || !is_numeric($gameid)) return 'wrong';
        self::initDBManager();
        $row = self::$dbManager->getGameAccess((int)$gameid, (int)$userid);
        if (!$row) return 'wrong';
        if ($row['passwordHash'] === null) return 'ok';

        $key = self::getCachePrefix() . 'gamepassword_fail_' . (int)$gameid . '_' . (int)$userid;
        $useApcu = function_exists('apcu_fetch');
        if ($useApcu && (int)apcu_fetch($key) >= self::GAME_PASSWORD_TRIES) return 'throttled';

        $password = self::normaliseGamePassword($raw);
        if ($password !== '' && password_verify($password, $row['passwordHash'])) {
            if ($useApcu) apcu_delete($key);
            return 'ok';
        }

        if ($useApcu) {
            apcu_add($key, 0, self::GAME_PASSWORD_TRIES_WINDOW); //the window starts at the first miss
            apcu_inc($key);
        }
        return 'wrong';
    }

    //True, or false when the slot cannot be taken (DBManager::takeSlot: no such slot, the game has
    //left its lobby, or another player holds it).
    public static function takeSlot(int $userid, int $gameid, int $slot): ?bool{

        try {
            self::initDBManager();
            //self::$dbManager->startTransaction();
            $ret = self::$dbManager->takeSlot($userid, $gameid, $slot);
            if ($ret) self::touchGame($gameid);
            return $ret;
            //self::$dbManager->endTransaction();
            
        }
        catch(exception $e) {
            throw $e;
        }
        
    return null; }
    
    public static function getMapBackgrounds(): array{
        $handle = opendir("img/maps/");
        $list = array();
        while (false !== ($entry = readdir($handle))) {
        
            if (preg_match("/.*\.(bmp|jpeg|gif|png|jpg)$/i", $entry))
                $list[] = $entry;
        }
        
	sort($list);//alphabetical sort
        return $list;
    }
    
    public static function getAllFactions(): array{
    	return ShipLoader::getAllFactions();
    }
    
    public static function canCreateGame(int $userid): bool{
        return true;
    }
    //Usernames are rendered into HTML by the legacy lobby and chat code, which
    //builds markup by string concatenation (e.g. gamelobby.js .playername, chat.php).
    //Keeping HTML metacharacters out of the name at the door is what makes those
    //call sites safe - do not relax this without escaping them first.
    const USERNAME_MIN_LENGTH = 3;
    const USERNAME_MAX_LENGTH = 45; //player.username is varchar(45)
    const USERNAME_PATTERN = '[\p{L}\p{N} ._\-]+'; //shared with the pattern= attribute in reg.php

    //Returns null when the name is acceptable, otherwise a message for the player.
    //reg.php prints the message as raw HTML, so it is pre-encoded here.
    public static function validateUsername(string $username): ?string {
        if ($username !== trim($username))
            return "Username cannot start or end with a space.";

        $length = mb_strlen($username);
        if ($length < self::USERNAME_MIN_LENGTH || $length > self::USERNAME_MAX_LENGTH)
            return "Username must be between " . self::USERNAME_MIN_LENGTH . " and "
                 . self::USERNAME_MAX_LENGTH . " characters long.";

        if (!preg_match('/^' . self::USERNAME_PATTERN . '$/u', $username))
            return "Usernames may only contain letters, numbers, spaces and . _ - "
                 . "&mdash; these characters are not allowed: &amp; &#039; &quot; &lt; &gt; \\";

        return null;
    }

    public static function registerPlayer(string $username, string $password) {
        try {
            //Enforced here rather than in reg.php so no future caller can bypass it.
            $invalid = self::validateUsername($username);
            if ($invalid !== null)
                return $invalid;

            self::initDBManager();
            $ret =  self::$dbManager->registerPlayer($username, $password);

            return $ret;
        }
        catch(exception $e) {
            Debug::error($e);
            return null;
        }
    return null; }
    
    public static function changePassword(string $username, string $passwordold, string $passwordnew) {
        try {
            self::initDBManager();
            $ret =  self::$dbManager->changePassword($username, $passwordold, $passwordnew);
                      
            return $ret;
        }
        catch(exception $e) {
            Debug::error($e);
            return null;
        }
        
    return null; }
    
    
    public static function authenticatePlayer(string $username, string $password) {
        try {
            self::initDBManager();
            $ret =  self::$dbManager->authenticatePlayer($username, $password);

            return $ret;
        }
        catch(exception $e) {
            Debug::error($e);
            return false;
        }

    return null; }

    // --- Discord turn notifications: profile.php backend ---

    private static $discordVerifyMaxAttempts = 5;

    // Page-safe row: never expose the pending verification CODE to the client.
    public static function getPlayerDiscordRow(int $playerid) {
        try {
            self::initDBManager();
            $row = self::$dbManager->getPlayerDiscordRow($playerid);
            if ($row) unset($row->discord_verify_code);
            return $row;
        }
        catch(exception $e) {
            Debug::error($e);
            return null;
        }
    return null; }

    // Begin ownership verification: DM a one-time code to the entered Discord ID.
    // Binding only happens once that code is returned (verifyDiscordCode), so a
    // player can never claim a Discord ID they don't control.
    // Returns 'sent' | 'invalid' | 'cooldown' | 'dm_failed' | false.
    public static function startDiscordVerification(int $playerid, string $discordId): string|bool|null {
        try {
            if (!class_exists('DiscordNotifier')) return false;
            $discordId = trim($discordId);
            if (!preg_match('/^\d{17,20}$/', $discordId)) return 'invalid';
            self::initDBManager();

            // Per-account cooldown so the code sender can't be looped to DM-bomb a
            // target ID. Best-effort (APCu); absent APCu just means no cooldown.
            if (function_exists('apcu_enabled') && apcu_enabled()) {
                global $database_name;
                $cdKey = ($database_name ?? 'default') . '_dverify_cd_' . (int)$playerid;
                if (!apcu_add($cdKey, 1, 30)) return 'cooldown';
                apcu_delete(($database_name ?? 'default') . '_dverify_att_' . (int)$playerid); // fresh code, reset attempts
            }

            $code = str_pad((string)random_int(0, 999999), 6, '0', STR_PAD_LEFT);
            $expires = time() + 600;   // 10 minutes
            self::$dbManager->setPlayerDiscordVerification($playerid, $discordId, $code, $expires);

            if (!DiscordNotifier::sendVerificationCode($discordId, $code)) {
                return 'dm_failed';
            }
            return 'sent';
        }
        catch(exception $e) {
            Debug::error($e);
            return false;
        }
    return null; }

    // Complete verification. Returns 'verified' | 'expired' | 'mismatch' | 'none' | false.
    public static function verifyDiscordCode(int $playerid, string $code): string|bool|null {
        try {
            self::initDBManager();
            $code = trim($code);
            $row = self::$dbManager->getPlayerDiscordRow($playerid);
            if (!$row || empty($row->discord_verify_id) || empty($row->discord_verify_code)) return 'none';

            if ($row->discord_verify_expires === null || (int)$row->discord_verify_expires < time()) {
                self::$dbManager->clearPlayerDiscordVerification($playerid);
                return 'expired';
            }

            if (!hash_equals((string)$row->discord_verify_code, (string)$code)) {
                // Bound-attempt limiter: a wrong guess can't be repeated forever
                // against one code (brute-force defence). Clear the challenge after
                // a few failures; no APCu -> clear immediately.
                $tooMany = true;
                if (function_exists('apcu_enabled') && apcu_enabled()) {
                    global $database_name;
                    $attKey = ($database_name ?? 'default') . '_dverify_att_' . (int)$playerid;
                    $ok = false;
                    $n = apcu_inc($attKey, 1, $ok, 900);
                    $tooMany = ($n >= self::$discordVerifyMaxAttempts);
                }
                if ($tooMany) self::$dbManager->clearPlayerDiscordVerification($playerid);
                return 'mismatch';
            }

            // Proven ownership — bind (transfers off any other account) + clear challenge.
            self::$dbManager->bindVerifiedDiscordId($playerid, $row->discord_verify_id);
            if (function_exists('apcu_enabled') && apcu_enabled()) {
                global $database_name;
                apcu_delete(($database_name ?? 'default') . '_dverify_att_' . (int)$playerid);
            }
            return 'verified';
        }
        catch(exception $e) {
            Debug::error($e);
            return false;
        }
    return null; }

    // Cancel a pending challenge (keeps any existing verified binding).
    public static function cancelDiscordVerification(int $playerid): ?bool {
        try {
            self::initDBManager();
            self::$dbManager->clearPlayerDiscordVerification($playerid);
            return true;
        }
        catch(exception $e) {
            Debug::error($e);
            return false;
        }
    return null; }

    // Full opt-out: unlink the Discord account entirely.
    public static function unlinkDiscord(int $playerid): ?bool {
        try {
            self::initDBManager();
            self::$dbManager->clearPlayerDiscord($playerid);
            return true;
        }
        catch(exception $e) {
            Debug::error($e);
            return false;
        }
    return null; }

    // Post-verification connectivity test. Returns 'dm', 'channel', or false.
    public static function sendDiscordTestPing(int $playerid): string|bool|null {
        try {
            if (!class_exists('DiscordNotifier')) return false;   // autoload map not regenerated yet
            self::initDBManager();
            $row = self::$dbManager->getPlayerDiscordRow($playerid);
            if (!$row || empty($row->discord_id)) return false;
            return DiscordNotifier::sendTestPing(self::$dbManager, $playerid, $row);
        }
        catch(exception $e) {
            Debug::error($e);
            return false;
        }
    return null; }
    
    public static function getTacGamedata(?int $gameid, ?int $userid, ?int $turn, int $phase, int|array|string $activeship): string|TacGamedata|null{
    
	    if (!is_numeric($gameid) || (!is_numeric($userid) &&  $userid !== null) || ($turn !== null && !is_numeric($turn)) || !is_numeric($phase) )
            return null;
        
        $gamedata = null;

        try {
            self::initDBManager();
            self::$dbManager->startTransaction();

            if ($turn === null)
                self::deleteOldGames ();

            //Todo: this should propably happen after submit game data...
            self::advanceGameState($userid, $gameid);

            if (self::$dbManager->isNewGamedata($gameid, $turn, $phase, $activeship)){
                //Debug::log("GAME: $gameid Player: $userid requesting gamedata, new found.");
                $gamedata = self::$dbManager->getTacGamedata($userid, $gameid);
                if ($gamedata == null)
                    return null;

                self::healStuckMovementActivation($gamedata);

                //print(var_dump($gamedata));
                $gamedata->prepareForPlayer();
                //Line below skips deployment Phase on Turn 1 for late-deploying slots - DK                
                if($gamedata->turn == 1 && $gamedata->phase == -1) Manager::updateLateDeployments($gamedata);  

            }else{              
                return null;
            }
            self::$dbManager->endTransaction(false);          
            return $gamedata;
        }catch(\Throwable $e) {
            if (self::$dbManager !== null) self::$dbManager->endTransaction(true);
            $logid = Debug::error($e);
            return json_encode([
                "error" => Debug::clientMessage($e),
                "code" => $e->getCode(),
                "logid" => $logid //no file/line: they name server paths (ERROR_DISCLOSURE_PLAN.md) - the log has both
            ]);
        }
    return null; }
    
    public static function updateAmmoInfo(?int $shipid, ?int $systemid, ?int $gameid, int|string|null $firingmode, int|float $ammoAmount, int|float|null $turn): void{		
		//as there is no separate ammo tracks - assume always first mode is used for ammo tracking purposes
        //self::$dbManager->submitAmmo($shipid, $systemid, $gameid, $firingmode, $ammoAmount, $turn);
		self::$dbManager->submitAmmo($shipid, $systemid, $gameid, 1, $ammoAmount, $turn);
    }
    
    public static function touchGame(?int $gameid): void {
        $prefix = self::getCachePrefix();
        if (function_exists('apcu_store')) {
            $ts = microtime(true);
            apcu_store($prefix . 'game_' . $gameid . '_last_update', $ts);
            self::apcuLog("TOUCH game=$gameid → last_update=$ts (invalidates cache) prefix=$prefix");
        }
    }

    public static function getTacGamedataJSON(int $gameid, ?int $userid, ?int $turn, int $phase, array|int|string $activeship, bool $force = false): ?string{
        
        try{
            // APCu Optimization: Inject Timestamp & Check JSON Cache
            $prefix = self::getCachePrefix();
            $timestamp = 0;
            $cacheKey = "{$prefix}game_{$gameid}_user_{$userid}_json";
            
            if (function_exists('apcu_fetch')) {
                 $timestamp = apcu_fetch($prefix . 'game_' . $gameid . '_last_update');
                 if (!$timestamp) {
                     $timestamp = microtime(true);
                     self::touchGame($gameid);
                 }
                 
                 // Check if we have a valid cached JSON for this user
                 // We only use cache if we are NOT forcing a refresh
                 if (!$force) {
                     $cached = apcu_fetch($cacheKey);
                     if ($cached && isset($cached['ts']) && abs($cached['ts'] - $timestamp) < 0.001) {
                         self::apcuLog("JSON HIT game=$gameid user=$userid ts=$timestamp");
                         return $cached['json'];
                     }
                     self::apcuLog("JSON MISS game=$gameid user=$userid ts=$timestamp" . ($cached ? " (stale cached ts=" . ($cached['ts'] ?? 'n/a') . ")" : " (no entry)"));
                 }
            
                // Lock to prevent stampede (User F5 spam)
                // Only lock if we are about to do the heavy lifting (Not hitting cache)
                $lockKey = "{$prefix}game_lock_{$gameid}_{$userid}";
                if (function_exists('apcu_add') && !apcu_add($lockKey, 1, 10)) {
                     return '{"status": "GENERATING"}';
                }
            }
    
            try {
                $t_start_getTacGamedata = microtime(true);
                $gdS = self::getTacGamedata($gameid, $userid, $turn, $phase, $activeship);
                $GLOBALS['dbg_getTacGamedata'] = microtime(true) - $t_start_getTacGamedata;
    
                if (!$gdS)
                    return "{}";
    
                //getTacGameData trying to return error string
                if (gettype($gdS) == "string") {
                    return $gdS;
                }
    
                if (!$force && $gdS->waiting && !$gdS->changed && $gdS->status != "LOBBY") {
                    if ($timestamp > 0) {
                        self::apcuLog("NO-CHANGE game=$gameid user=$userid → {last_update:$timestamp}");
                        return json_encode(["last_update" => $timestamp]);
                    }
                    return "{}";
                }
                
                //NEW VERSION FOR PHP 8 - Aug 2025
                $t_start_strip = microtime(true);
                $data = $gdS->stripForJson();
                $GLOBALS['dbg_stripForJson'] = microtime(true) - $t_start_strip;
                self::addCpuSlots($data, $gameid);

                if ($timestamp > 0) {
                     $data->last_update = $timestamp;
                }
    
                unset($gdS); // Free the massive logic object memory BEFORE encoding
                
                $t_start_encode = microtime(true);
                $json = json_encode($data, JSON_NUMERIC_CHECK | JSON_PARTIAL_OUTPUT_ON_ERROR);
                $GLOBALS['dbg_json_encode'] = microtime(true) - $t_start_encode;
                
                // Store in Cache
                if ($timestamp > 0 && function_exists('apcu_store') && $json) {
                    self::apcuLog("JSON STORE game=$gameid user=$userid ts=$timestamp bytes=" . strlen($json));
                    apcu_store($cacheKey, ['ts' => $timestamp, 'json' => $json], 3600);
                }
                
                unset($data); // free memory early
                return $json;
            } finally {
                if (function_exists('apcu_delete')) {
                    apcu_delete($lockKey);
                }
            }

        }
        catch(Exception $e) {
            $logid = Debug::error($e);
            return json_encode([
                "error" => Debug::clientMessage($e),
                "code" => $e->getCode(),
                "logid" => $logid //no file/line: they name server paths (ERROR_DISCLOSURE_PLAN.md) - the log has both
            ]);
        }
    
    return null; }

    public static function getReplayGameData(?int $userid, int $gameid, int $turn): string|bool|null {
        try{
            self::initDBManager();
            $game = self::$dbManager->getTacGame($gameid, 0);
            if (!$game) {
                return null;
            }

            $actualTurn = $game->turn;
            $gamedata = self::$dbManager->getTacGamedata($userid, $gameid, $turn);

            if ($gamedata == null)
                return null;

            $gamedata->prepareForPlayer($actualTurn > $turn);
            $gamedata->setTurn($turn);
            //OFFICERS_PLAN.md Stage 10: the load above judged officers by the CURRENT turn - put back the Piercing mode a Gunner fired on $turn
            Officers::restoreFiredModes($gamedata, $turn);

            $json = json_encode($gamedata->stripForJson(), JSON_NUMERIC_CHECK);
            return $json;

        }
        catch(Exception $e) {
            $logid = Debug::error($e);
            return json_encode([
                "error" => Debug::clientMessage($e),
                "code" => $e->getCode(),
                "logid" => $logid //no file/line: they name server paths (ERROR_DISCLOSURE_PLAN.md) - the log has both
            ]);
        }
    return null; }
       
    public static function submitSavedFleet(string $name, int $userid, ?int $points, int|string $isPublic, string $ships): string|bool|null {
        try {
            self::initDBManager();  
            $starttime = time();

            // ✅ Decode ships first, before DB work
            $ships = self::getSavedShipsFromJSON($ships, $userid);
            if (sizeof($ships) == 0) {
                throw new Exception("Ship data missing");
            }

            // ✅ Only start the DB transaction once we know we have valid data
            self::$dbManager->startTransaction();

            // Save fleet
            $listId = self::$dbManager->submitSavedList($name, $userid, $points, $isPublic);

            /* Battle damage & criticals are collected across the WHOLE fleet and written
               in two statements after the loop (PREBATTLE_DAMAGE_PLAN.md §4.6). A fleet
               saved out of a bloody 20-ship battle is several hundred damaged systems,
               and a row-at-a-time writer was a prepare/execute round trip for each of
               them inside one request. */
            $damageRows = array();
            $critRows   = array();
            //Per-system enhancements, batched the same way and for the same reason
            //(WEAPON_ENHANCEMENTS_PLAN.md §4.7).
            $sysEnhRows = array();

            // ✅ Now you can associate ships, enhancements, ammo with $listId
            foreach ($ships as $ship) {
                /* Re-sanitise BEFORE submitSavedShip, not after: that writer reads
                   $ship->pointCostSysEnh into tac_saved_ship.enhvalue, so the authoritative
                   total has to be on the ship by the time it runs. Re-derived rather than
                   trusted (D4) - and re-derived AGAIN on load (§4.7.1), because a saved fleet
                   outlives the blueprint it was priced against. */
                $cleanSysEnh = Enhancements::sanitiseSystemEnhancements(
                    $ship, $ship->systemEnhancements ?? array(),
                    PreBattleDamage::sanitise($ship, $ship->preBattleDamage ?? array()));
                $ship->pointCostSysEnh = $cleanSysEnh['total'];

                $shipId = self::$dbManager->submitSavedShip($listId, $userid, $ship);
                //its look (lobbyAppearance.ts): what ships.json lets a player set, else dropped
                $customization = ShipCustomization::forStoring($ship);
                if ($customization !== null) self::$dbManager->submitSavedCustomization($listId, $shipId, $customization);

                foreach ($cleanSysEnh['rows'] as $row) {
                    //[shipid, systemid, sysname, enhid, count, enhname, enhvalue]
                    $sysEnhRows[] = array($shipId, $row[6], $row[7], $row[0], $row[2], $row[1], $row[4]);
                }

                foreach($ship->enhancementOptions as $enhancementEntry){ //ID,readableName,numberTaken,limit,price,priceStep
                    $enhID = $enhancementEntry[0];
                    $enhName = Enhancements::getStoredEnhancementName($ship, $enhancementEntry); //choice-valued options store the PICK here, not the label
                    $enhNo = $enhancementEntry[2];
                    if ($enhNo > 0){ //actually taken
                        /* An officer row keeps what he cost (OFFICERS_PLAN.md §9.9): his price can change
                           under a saved fleet, and enhvalue, one lump, cannot say how much of it was his.
                           NULL for every other row. */
                        $enhValue = Officers::isOfficerId($enhID) ? Officers::rowPrice($ship, $enhID, $enhNo) : null;
                        self::$dbManager->submitSavedEnhancement($listId, $shipId, $enhID, $enhNo, $enhName, $enhValue);
                    }
                }

                /* Battle damage & criticals carried by this fleet (PREBATTLE_DAMAGE_PLAN.md
                   §4.6). getSavedShipsFromJSON has already applied flightSize + populate(),
                   so fighter ordinals validate here too. Rows are accumulated, not written:
                   the two batch writers run once, after the loop. */
                $cleanDamage = PreBattleDamage::sanitise($ship, $ship->preBattleDamage ?? array());
                foreach (PreBattleDamage::BUCKETS as $bucket => $kind) {
                    foreach (($cleanDamage[$bucket] ?? array()) as $ref => $damageEntry) {
                        if (!empty($damageEntry['d']) || !empty($damageEntry['k'])) {
                            $damageRows[] = array(
                                $shipId, $kind, $ref,
                                $damageEntry['d'] ?? 0, $damageEntry['k'] ?? 0
                            );
                        }
                        foreach (($damageEntry['c'] ?? array()) as $critType => $critCount) {
                            //param is set only for the param-carrying classes and sanitise
                            //has already bounded it to an integer; null for everything else.
                            $critRows[] = array(
                                $shipId, $kind, $ref,
                                $critType, $critCount, $damageEntry['p'][$critType] ?? null
                            );
                        }
                    }
                }

                if($ship instanceof FighterFlight){
                        $firstFighter = $ship->systems[1];
                        $ammo = false;

                        foreach ($firstFighter->systems as $weapon){
                            if(isset($weapon->missileArray)){
                                $ammo = $weapon->missileArray[1]->amount;
                                break;
                            }
                        }

                        if ($ammo){
                            foreach($ship->systems as $fighter){
                                foreach ($fighter->systems as $weapon){
                                    if(isset($weapon->missileArray)){
                                        $weapon->missileArray[1]->amount = $ammo;
                                         self::$dbManager->submitSavedAmmo($listId, $shipId, $weapon->id, $weapon->firingMode, $ammo);
                                    }
                                }
                            }
                        }
                        else{//Marcin Sawicki: generalized version of gun ammo initialization for fighters (not for missile launchers!)
                            foreach($ship->systems as $fighter){
                                foreach($fighter->systems as $weapon){
                                    if(isset($weapon->ammunition) && (!isset($weapon->missileArray)) && ($weapon->ammunition > 0) ){
                                         self::$dbManager->submitSavedAmmo($listId, $shipId, $weapon->id, $weapon->firingMode, $weapon->ammunition);
                                    }
                                }
                            }
                        }
                    }else{
                        foreach($ship->systems as $systemIndex=>$system){
                            if(isset($system->missileArray)){
                                // this system has a missileArray. It uses ammo
                                foreach($system->missileArray as $firingMode=>$ammo){
                                     self::$dbManager->submitSavedAmmo($listId, $shipId, $system->id, $firingMode, $ammo->amount);
                                }
                            }
                            else if($system instanceof Weapon) { //count ammo for other weapons as well!
                                if(isset($system->ammunition) && ($system->ammunition > 0)){
                                     self::$dbManager->submitSavedAmmo($listId, $shipId, $system->id, $system->firingMode, $system->ammunition);
                                }
                            }
                        }
                    }
                }

                //Two statements for the whole fleet, however many wounds it carries.
                if ($damageRows) self::$dbManager->submitSavedDamageRows($listId, $damageRows);
                if ($critRows)   self::$dbManager->submitSavedCritRows($listId, $critRows);
                if ($sysEnhRows) self::$dbManager->submitSavedSystemEnhancementRows($listId, $sysEnhRows);

                self::$dbManager->endTransaction(false);

                $endtime = time();
                return json_encode([
                    'listId' => $listId,
                    'success' => true
                ]);

            } catch (\Throwable $e) {
                if (self::$dbManager !== null) self::$dbManager->endTransaction(true);
                $logid = Debug::error($e);
                return json_encode([
                    "error" => Debug::clientMessage($e),
                    "code" => $e->getCode(),
                    "logid" => $logid //no file/line: they name server paths (ERROR_DISCLOSURE_PLAN.md) - the log has both
                ]);
            }
    return null; }


    public static function getSavedFleets(?int $userid) {
        try {
            self::initDBManager(); 
            self::$dbManager->startTransaction();

            $fleets = self::$dbManager->getSavedFleets($userid);

            self::$dbManager->endTransaction(false);
            return $fleets;

        } catch (\Throwable $e) {
            if (self::$dbManager !== null) self::$dbManager->endTransaction(true);
            $logid = Debug::error($e);
            return [];
        }
    return null; }   


    /**
     * $includeDamage / $includeCriticals (D3): the two INDEPENDENT load toggles. All four
     * combinations are valid - a fleet saved from a bloody battle can be reloaded pristine,
     * damage-only, crits-only, or fully. Both default true, so an old caller that passes
     * neither gets the whole fleet.
     */
    public static function loadSavedFleet(int $listid, bool $includeDamage = true, bool $includeCriticals = true): array
    {

        $fleet = [];
        $enhancementsByShip = [];
        $ammoByShip = [];
        $damageByShip = [];
        $critsByShip = [];
        $critDesc = [];
        $critTransient = [];   //{critClass => true} for the one-turn ones, for the lobby's label
        //Per-system refits that were dropped, clamped or re-priced on the way in (§4.7).
        $sysEnhNotices = [];
        //$fleetPoints = 0;

        try {
            self::initDBManager();
            self::$dbManager->startTransaction();

            $list = self::$dbManager->getSavedFleet($listid);
            // Load all ships for this fleet
            $ships = self::$dbManager->getSavedShips($listid);

            //Battle damage & criticals: ONE query each for the whole fleet, keyed by
            //listid, rather than two more per ship on top of the two below. Both tables
            //carry listid with an index on it (db/prebattleDamage.sql).
            $damageByShip = self::$dbManager->getSavedDamageForList($listid);
            $critsByShip  = self::$dbManager->getSavedCritsForList($listid);

            //Per-system enhancements: ONE query for the whole fleet, like the damage above.
            $sysEnhByShip = self::$dbManager->getSavedSystemEnhancementsForList($listid);

            // Load enhancements and ammo for all ships
            foreach ($ships as $ship) {
                $enhancementsByShip[$ship->id] = self::$dbManager->getSavedEnhancementsForShip($ship->id);
                $ammoByShip[$ship->id] = self::$dbManager->getSavedAmmoForShip($ship->id);
            }

            self::$dbManager->endTransaction(false);

            foreach ($ships as $ship) {
                //$shipCost = $ship->pointCost + $ship->pointCostEnh + $ship->pointCostEnh2;
                //if($ship instanceof FighterFlight) $shipCost = $shipCost/$ship->flightSize;
                //$fleetPoints += $shipCost;

                // Add enhancements
                Enhancements::setEnhancementOptions($ship);
                $shipEnh = $enhancementsByShip[$ship->id] ?? [];
                /* OFFICERS_PLAN.md Stage 25: what one officer row costs can depend on the OTHERS - the expert an Expert Political
                   Officer brings is free (Officers::freeExpertId) - so every saved officer count goes onto the unit before any row
                   is re-priced below, which writes the same counts again. */
                foreach ($shipEnh as $enhEntry) {
                    if ((int)$enhEntry[1] < 1 || !Officers::isOfficerId($enhEntry[0])) continue;
                    foreach ($ship->enhancementOptions as &$option) {
                        if ($option[0] === $enhEntry[0]) $option[2] = $enhEntry[1];
                    }
                    unset($option);
                }
                foreach ($shipEnh as $enhEntry) {
                    $enhID       = $enhEntry[0];
                    $numberTaken = $enhEntry[1];
                    /* OFFICERS_PLAN.md §4.9 / §9.9 - an officer row is RE-PRICED: enhvalue is one lump the
                       lobby trusts, so what he cost when saved is taken out of it and today's price put in.
                       What he cost is the row's own enhvalue, or for a row saved before rows kept one, the
                       Stage 4 price (Officers::legacyPrice - the fighter officers were re-priced 2026-10-15).
                       One this unit is no longer offered drops out like any unmatched row and is refunded
                       instead, or the fleet would keep paying for him (arch_retiring_ship_enhancement). */
                    if ((int)$numberTaken > 0 && Officers::isOfficerId($enhID)) {
                        $paid = isset($enhEntry[3]) ? (float)$enhEntry[3] : (float)Officers::legacyPrice($ship, $enhID);
                        $offered = false;
                        foreach ($ship->enhancementOptions as $option) if ($option[0] === $enhID) $offered = true;
                        //OFFICERS_PLAN.md Stage 38: an officer another one grants (the Expert Gambler's free expert) only while that one frees him
                        if ($offered && !Officers::grantStands($ship, $enhID)) $offered = false;
                        if (!$offered) {
                            $ship->pointCostEnh = max(0, (float)$ship->pointCostEnh - $paid);
                            $sysEnhNotices[] = $ship->shipClass . ': ' . Officers::labelFor($ship, $enhID) . ' is no longer offered on this unit'
                                . ' - removed, and its ' . $paid . ' points refunded.';
                            continue;
                        }
                        $now = (float)Officers::rowPrice($ship, $enhID, $numberTaken); //the counts are written back below
                        /* OFFICERS_PLAN.md Stage 33: an Expert Evangelist costs "5% of the cost of the fleet" - the slot's or the fleet's,
                           which no saved fleet knows. He keeps what he cost, on his row too, and the lobby re-prices him to the slot the
                           fleet is loaded into (officers.repriceFleet, which moves the points by the difference from that row). */
                        if (Officers::isFleetPriced($enhID)) {
                            $now = $paid;
                            foreach ($ship->enhancementOptions as &$option) if ($option[0] === $enhID) $option[4] = $paid;
                            unset($option);
                        }
                        if ($now != $paid) {
                            $ship->pointCostEnh = max(0, (float)$ship->pointCostEnh - $paid + $now);
                            $sysEnhNotices[] = $ship->shipClass . ': ' . Officers::labelFor($ship, $enhID) . ' now costs ' . $now
                                . ' points (was ' . $paid . ').';
                        }
                    }
                    foreach ($ship->enhancementOptions as &$option) {
                        if ($option[0] === $enhID) {
                            $option[2] = $numberTaken;
                            //Choice-valued options (index 7 = the list of things that can be picked)
                            //store the PICK in enhname and only an INDEX into that list in numbertaken.
                            //The list is rebuilt from disk on every load, so a ship added to or retired
                            //from the faction silently renumbers it - re-derive the index from the name,
                            //which is stable. An unresolvable name falls back to index 0 = "None".
                            if (!empty($option[7]) && isset($enhEntry[2]) && $enhEntry[2] !== '') {
                                $option[2] = 0;
                                foreach ($option[7] as $choiceIndex => $choice) {
                                    if ($choice[0] === $enhEntry[2]) {
                                        $option[2] = $choiceIndex;
                                        break;
                                    }
                                }
                            }
                        }
                    }
                    unset($option);
                }

                /* Per-system enhancements (WEAPON_ENHANCEMENTS_PLAN.md §4.7.1). AFTER
                   setEnhancementOptions above, which is what builds the offer list the
                   re-validation prices against.

                   ⭐ Re-validated and RE-PRICED, never trusted. A saved fleet has no expiry and
                   the blueprint it was priced against is PHP source that changes under it - a
                   contributor revising a hull is the ROUTINE case, not an edge case. Resolution
                   order, per row: no such systemid -> drop; name mismatch -> drop (D13); no
                   longer eligible -> drop; over the current limit -> clamp; then re-price.
                   Dropping is always the safe direction - the player loses points they get
                   straight back and can re-buy in two clicks, whereas silently relocating a
                   refit to whatever now sits at id 14 is not recoverable, because nobody
                   notices. Stored rows arrive as
                   [systemid, sysname, enhid, numbertaken, enhname, enhvalue]. */
                $storedSysEnh = array();
                $storedSysEnhTotal = 0;
                foreach (($sysEnhByShip[$ship->id] ?? array()) as $entry) {
                    $storedSysEnh[] = array(
                        $entry[2], $entry[4], (int)$entry[3], 0, (float)$entry[5], 0, (int)$entry[0], $entry[1]
                    );
                    $storedSysEnhTotal += (float)$entry[5];
                }
                /* Repeater Gunsights moved from the ship-level GUNSIGHT to one SYS_RGSGT per
                   Particle Repeater (2026-09-27). A fleet saved before carries the old row, which
                   no ship-level option matches any more - so it would drop, with its points still
                   inside pointCostEnh. Carried across instead, at the same 12 a repeater: counted
                   into $storedSysEnhTotal, so the split below takes them out of pointCostEnh. */
                foreach ($shipEnh as $enhEntry) {
                    if ($enhEntry[0] !== 'GUNSIGHT' || (int)$enhEntry[1] < 1) continue;
                    $legacyRows = Enhancements::legacyRepeaterGunsightRows($ship);
                    foreach ($legacyRows as $legacyRow) {
                        $storedSysEnh[] = $legacyRow;
                        $storedSysEnhTotal += (float)$legacyRow[4];
                    }
                    if ($legacyRows) {
                        $sysEnhNotices[] = $ship->shipClass . ': Repeater Gunsights are now bought per Particle Repeater - moved onto each of its repeaters.';
                    }
                }
                if ($storedSysEnh) {
                    $cleanSysEnh = Enhancements::sanitiseSystemEnhancements($ship, $storedSysEnh);
                    $ship->systemEnhancements = $cleanSysEnh['rows'];
                    $ship->pointCostSysEnh    = $cleanSysEnh['total'];
                    /* ⚠️ SPLIT THE BUCKETS APART AGAIN. tac_saved_ship.enhvalue stores all THREE
                       added together (submitSavedShip), and getSavedShips hands the lot back as
                       pointCostEnh - so leaving it would double-count every refit the moment
                       doLoadFleet adds pointCostSysEnh on as well. Subtract what the refits
                       contributed WHEN SAVED, then let the freshly re-derived total stand beside
                       it: the difference between the two is exactly the re-pricing, and it lands
                       in the right bucket. */
                    $ship->pointCostEnh = max(0, (float)$ship->pointCostEnh - $storedSysEnhTotal);
                    //Report every drop / clamp / re-price ONCE, fleet-wide. Silent point changes
                    //on a loaded fleet are the kind of thing that gets noticed three battles later.
                    foreach ($cleanSysEnh['notices'] as $notice) {
                        $sysEnhNotices[] = $ship->shipClass . ': ' . $notice;
                    }
                }

                // Add Ammo
                $shipAmmo = $ammoByShip[$ship->id] ?? [];
                foreach ($shipAmmo as $ammoEntry) {
                    list($systemid, $firingmode, $amount) = $ammoEntry;
                    $system = $ship->getSystemById($systemid);
                    if ($system) {
                        $system->setAmmo($firingmode, $amount);
                    }
                }

                /* Battle damage & criticals this fleet carries (PREBATTLE_DAMAGE_PLAN.md §4.7).
                   ⚠️ The toggle must prune the PAYLOAD, not just the preview:
                   $ship->preBattleDamage is what the client carries and re-POSTs at buy time,
                   so a declined kind left in it would be written to tac_damage/tac_critical
                   anyway and the toggle would be a lie. Hence filter() runs BEFORE the payload
                   is handed over, and applyToShip simply renders whatever survived.
                   Ordinals validate against $ship->flightSize - getSavedShips deliberately
                   leaves a flight at one fighter (§1.1), and the server populates from the
                   stored size at buy time. */
                $fullDamage = PreBattleDamage::sanitiseSavedRows(
                    $ship,
                    $damageByShip[$ship->id] ?? [],
                    $critsByShip[$ship->id] ?? []
                );
                $available = PreBattleDamage::contents($fullDamage);   //what the fleet HAS - messaging only
                $effective = PreBattleDamage::filter($fullDamage, $includeDamage, $includeCriticals);

                $ship->preBattleDamage    = $effective;   //the EFFECTIVE payload - this is what gets re-POSTed
                $ship->preBattleAvailable = $available;   //display-only, never submitted
                PreBattleDamage::applyToShip($ship, $effective);
                $critDesc      += PreBattleDamage::describeCriticals($effective);
                $critTransient += PreBattleDamage::transientCriticals($effective);

				foreach ($ship->systems as $system){
					$system->beforeTurn($ship, 0, 0);
				}

                $fleet[] = $ship; // store ship directly, no extra 'ship' key
            }

            /* ORDER_VALIDATION_PLAN.md Stage 8 follow-up (the user, 2026-12-04: "things change and may change again") - THE FLEET AT
               TODAY'S PRICES. A saved row's enhvalue is what its enhancements cost the day the list was saved, and the list's points
               what the lobby totalled then; Buying prices every row afresh (FleetPrice), so a stale list looked affordable and was
               refused at Ready. Each unit's enhancements are re-priced here (doLoadFleet adds pointCostEnh back onto the hull) and the
               list's points become today's total, which both lobby load paths compare with the points the slot has left. The
               officers and refits settled above stay as settled. A pricing failure leaves the stored figures: Ready still judges. */
            try {
                $today = FleetPrice::saved($fleet);
                foreach ($fleet as $k => $ship) {
                    $now = $today['units'][$k]['enh'] + $today['units'][$k]['enh2'];
                    $was = (float)$ship->pointCostEnh + (float)$ship->pointCostEnh2;
                    //the class, never the unit's name: these notices are written into the page as markup (confirm.fleetNotice)
                    if (abs($now - $was) > 0.005) {
                        $sysEnhNotices[] = $ship->shipClass . ': its enhancements now cost ' . $now . ' points (were ' . $was . ').';
                    }
                    $ship->pointCostEnh = $now;
                    $ship->pointCostEnh2 = 0;
                }
                if (is_array($list)) $list['points'] = $today['total'];
            } catch (Throwable $e) {
                Debug::error($e);
            }

        } catch (\Throwable $e) {
            if (self::$dbManager !== null) self::$dbManager->endTransaction(true);
            Debug::error($e);
            return []; // safe fallback
        }

        // Return top-level array with points and ships
        // critDesc: {critClass => description} for the criticals actually applied, so the
        // lobby's SystemInfo popup can name a carried critical rather than showing its raw
        // class name. Per-ship preBattleDamage / preBattleAvailable ride on the ship objects.
        return [
            'list' => $list,
            'ships'  => $fleet,
            'critDesc' => $critDesc,
            //which of those classes are one-turn effects, so the lobby's editable critical
            //list can say so rather than showing them as permanent
            'critTransient' => $critTransient,
            //One string per per-system refit that was dropped, clamped or re-priced against the
            //CURRENT blueprint (§4.7.1). Empty on the ordinary case; the lobby says it once.
            'systemEnhancementNotice' => $sysEnhNotices
        ];
    }


    /**
     * Per-system critical CATALOGUE + cascade traits for ONE ship class, for the
     * gamelobby's pre-battle damage editor (PREBATTLE_DAMAGE_PLAN.md §11.2).
     *
     * Two things the lobby cannot get any other way:
     *
     *  1. `crits` — what a system's hit chart can produce. $possibleCriticals is
     *     PROTECTED, so it is in neither the static ship JSON (the generators json_encode
     *     the object) nor stripForJson. Only the derived, storable-filtered list is
     *     exposed, through ShipSystem::getPossibleCriticalTypes().
     *  2. `ssd` — survivesStructureDestruction, likewise protected. It reaches the static
     *     blueprint through ShipCompactor::annotateSystems, but only after a static
     *     REGEN; serving it here as well means the lobby's structure cascade is right on
     *     a tree whose bundle has not been rebuilt yet (a shield projection was going
     *     dark with its section - user report 2026-08-08).
     *
     * ⚠️ ONE ship class per request, and never getAllShipsStatic(null), which is the
     * documented cause of the deploy 503 on the live LiteSpeed workers.
     * ⚠️ The class name comes STRAIGHT OFF THE WIRE, and ShipLoader::getShipsByClass does
     * `new $name(...)` on whatever it is handed - so it is checked to be a BaseShip
     * subclass first, not merely a syntactically valid identifier. Same rule, and the same
     * reason, as the is_subclass_of($type, 'Critical') guard on the critical classes read
     * out of tac_critical: never construct an arbitrary class from client or DB input.
     */
    public static function getSystemCriticals($phpclass, $flightSize = 1)
    {
        if (!is_string($phpclass) || !preg_match('/^[A-Za-z_][A-Za-z0-9_]*$/', $phpclass)
            || !is_subclass_of($phpclass, 'BaseShip')) {
            return ['error' => 'Unknown ship class'];
        }

        $flightSize = max(1, min(24, (int)$flightSize));

        $prefix = self::getCachePrefix();
        $cacheKey = "{$prefix}syscrits_{$phpclass}_{$flightSize}";
        if (function_exists('apcu_fetch')) {
            $cached = apcu_fetch($cacheKey);
            if ($cached) return $cached;
        }

        $byFaction = ShipLoader::getShipsByClass([$phpclass]);
        $ship = null;
        foreach ($byFaction as $ships) {
            if (isset($ships[$phpclass])) { $ship = $ships[$phpclass]; break; }
        }
        if (!$ship) return ['error' => 'Unknown ship class'];

        $types = [];
        $out = [
            'phpclass'   => $phpclass,
            'flightSize' => $flightSize,
            'systems'    => new stdClass(),
            'fighters'   => new stdClass(),
        ];

        if ($ship instanceof FighterFlight) {
            //Ordinals, matching the `ftr` bucket: in the lobby a flight is one sample
            //fighter plus a number, so every ordinal offers the same list. populate()
            //first so fighterByOrdinal has something to walk.
            $ship->flightSize = $flightSize;
            $ship->populate();

            $fighters = [];
            for ($ordinal = 1; $ordinal <= $flightSize; $ordinal++) {
                $fighter = PreBattleDamage::fighterByOrdinal($ship, $ordinal);
                if (!$fighter) continue;
                $crits = PreBattleDamage::offerableCriticalTypes($fighter);
                $types = array_merge($types, $crits);
                $fighters[(string)$ordinal] = $crits;
            }
            //(object) so the wire shape is always a MAP: system ids run from 0, so a PHP
            //array keyed 0,1,2… json_encodes as a JSON ARRAY and the client's
            //catalogue.systems[String(id)] lookup would be reading positions, not ids.
            if ($fighters) $out['fighters'] = (object)$fighters;
        } else {
            $systems = [];
            foreach ($ship->systems as $system) {
                $entry = [];
                $crits = PreBattleDamage::offerableCriticalTypes($system);
                if ($crits) {
                    $types = array_merge($types, $crits);
                    $entry['crits'] = $crits;
                }
                //written only when TRUE, like ShipCompactor::annotateSystems
                if (method_exists($system, 'getSurvivesStructureDestruction')
                    && $system->getSurvivesStructureDestruction()) {
                    $entry['ssd'] = true;
                }
                if ($entry) $systems[(string)$system->id] = $entry;
            }
            if ($systems) $out['systems'] = (object)$systems;   //map, not array - see above
        }

        //`all` is the editor's "every effect" expander - the narrow per-system list is
        //what B5W would actually roll, but a scenario author reproducing a specific
        //battle needs the crits that bespoke code applies (AmmoExplosion, LimpetBore …)
        //and which appear in no possibleCriticals table.
        $out['all'] = PreBattleDamage::allCriticalTypes();
        $out['meta'] = PreBattleDamage::criticalCatalogueMeta(array_merge($types, $out['all']));

        if (function_exists('apcu_store')) {
            apcu_store($cacheKey, $out, 3600);
        }

        return $out;
    }

    /* Delete one of $userid's own saved fleets. Returns JSON: {listId, success: true}, or an error
       object when the id is not one of that player's fleets (nothing is deleted then). */
    public static function deleteSavedFleet(int $id, int $userid): string|bool|null {
        try {
            if (!is_numeric($id) || !is_numeric($userid) || (int)$userid <= 0)
                throw new Exception("Fleet ID missing");

            self::initDBManager();
            self::$dbManager->startTransaction();

            $deleted = self::$dbManager->deleteSavedFleet((int)$id, (int)$userid);

            self::$dbManager->endTransaction(false);

            if ($deleted < 1)
                throw new Exception("That fleet is not one of your saved fleets.");

            return json_encode([
                'listId' => (int)$id,
                'success' => true
            ]);

        } catch (Throwable $e) {
            if (self::$dbManager !== null) self::$dbManager->endTransaction(true);
            $logid = Debug::error($e);
            return json_encode([
                'error' => Debug::clientMessage($e),
                'code' => $e->getCode(),
                'logid' => $logid
            ]);
        }
    return null; }

    /* Toggle one of $userid's own saved fleets between shared and private. */
    public static function changeAvailabilityFleet(int $id, int $userid): array {
        try {
            if (!is_numeric($id) || !is_numeric($userid) || (int)$userid <= 0)
                throw new Exception("Fleet ID missing");

            self::initDBManager();
            self::$dbManager->startTransaction();

            $newStatus = self::$dbManager->changeAvailabilityFleet((int)$id, (int)$userid);

            self::$dbManager->endTransaction(false);

            if ($newStatus === null)
                throw new Exception("That fleet is not one of your saved fleets.");

            return [
                'id'        => (int)$id,
                'success'   => true,
                'newStatus' => $newStatus
            ];
        } catch (Throwable $e) {
            if (self::$dbManager !== null) self::$dbManager->endTransaction(true);
            $logid = Debug::error($e);
            return [
                'id'      => $id,
                'success' => false,
                'error'   => Debug::clientMessage($e)
            ];
        }
    }


    private static function getSavedShipsFromJSON($json, int $userid): array {

        $ships = array();
        $array = json_decode($json, true);
        if (!is_array($array)) return $ships;
    
        foreach ($array as $value) {
           
            $className = $value["phpclass"] ?? null;
            if (!$className) continue; // skip if class not defined
            if (!ShipPayload::isShipClass($className)) throw new Exception("Unknown unit class."); //⛔ client input - see ShipPayload::isShipClass

            /* A ship variant keeps its version in the saved fleet (SHIP_VARIANTS_PLAN.md step 4): any version that
               exists and is of this class. Whether it may be BOUGHT is checked when the fleet is bought. */
            $version = null;
            if (!empty($value["variantVersionId"])) {
                $vid = (int)$value["variantVersionId"];
                $version = self::$dbManager->getShipVariantVersions(array($vid))[$vid] ?? null;
                if ($version === null || ($version['definition']['base'] ?? null) !== $className)
                    throw new Exception("Ship variant version $vid does not exist for $className.");
            }

            /** @var BaseShip $ship */
            //cast as ShipPayload::buildShip does: a bought unit's id is text ("1797792882247hg3x1")
            $ship = ShipVariant::construct(
                $className,
                $version,
                (int)($value["id"] ?? -1),
                $userid ?? -1,
                (string)($value["name"] ?? "Unnamed"),
                (int)($value["slot"] ?? 0)
            );
    
            $ship->pointCostEnh = ($value["pointCostEnh"] ?? 0) + ($value["pointCostEnh2"] ?? 0);
    
            if ($ship instanceof FighterFlight) {
                $ship->flightSize = $value["flightSize"] ?? 1;
                $ship->populate();
            }

            //Pre-battle damage (PREBATTLE_DAMAGE_PLAN.md §4.6). Raw here, validated by
            //PreBattleDamage::sanitise in submitSavedFleet. Must stay AFTER populate():
            //flight ordinals resolve by position in $ship->systems.
            $ship->preBattleDamage = $value["preBattleDamage"] ?? array();

            $ship->enhancementOptions = $value["enhancementOptions"] ?? [];

            //Per-system enhancements (§4.7). Raw here, re-validated and RE-PRICED by
            //submitSavedFleet - a saved fleet outlives the blueprint it was priced against.
            $ship->systemEnhancements = $value["systemEnhancements"] ?? array();

            // Map Mine deployment properties from frontend payload
            $ship->bulkBuy = $value["bulkBuy"] ?? 1;

            /* REINFORCEMENTS_PLAN.md §0 - a saved fleet REMEMBERS which units were bought as
               reinforcements (user request 2026-08-28). constructSavedShips emits the key only
               when true, so an ordinary fleet's payload is unchanged and an older client that
               sends nothing simply saves everything front-line.

               ⚠️ THE REAL PROPERTY, not $reinforcementClaim, and that is safe HERE and only
               here. The claim exists because a POST-side ship built by getShipsFromJSON is put
               into a live TacGamedata, where a bare $reinforcement makes getTurnDeployed and
               getTurnPlaced answer 999 in every phase (plan §4 trap 14). These ships never see
               a TacGamedata at all: they are built, sanitised, written to tac_saved_ship and
               thrown away, and both turn accessors require a $gamedata argument nothing on this
               path can supply. */
            $ship->reinforcement = !empty($value["reinforcement"]);
            //the player's customization of its look, as sent: checked when stored (ShipCustomization::forStoring)
            $ship->customization = isset($value["customization"]) && is_array($value["customization"]) ? $value["customization"] : null;
    
            $systems = $value["systems"] ?? [];
            foreach ($systems as $i => $system) {
                $sys = $ship->getSystemById($i);
                
                if (isset($system["systems"]) && is_array($system["systems"])) {
                    foreach ($system["systems"] as $fightersys) {
                        $fig = $sys ? $sys->getSystemById($fightersys["id"] ?? -1) : null;
                        if (!$fig) continue;
                        
                            // ammo transfer
                            if (isset($fightersys["ammo"])) {
                                foreach ($fightersys["ammo"] as $i => $ammo) {
                                    if (isset($ammo)) {
                                        $fig->setAmmo($i, $ammo);
                                    }
                                }
                            }
    
                        
                    }
                } 
            }
    
            /* Keyed by the id AS SENT, as ShipPayload::buildShips does (TACTICAL AI Stage 0 fixed it there): a lobby id is
               Date.now() + 5 letters, and (int) of it is only the millisecond, so units given ids in the same millisecond -
               a just-loaded fleet's, minted in one loop by gamedata.doLoadFleet - overwrote each other and the save kept one. */
            $ships[isset($value["id"]) ? (string)$value["id"] : uniqid('ship_')] = $ship;
        }
    
        return $ships;
    }


    /* ======================================================================================
       SAVE ORDERS (SAVE_ORDERS_PLAN.md §2, Stage 1) - park a half-finished phase and finish
       it later, on any device.

       A draft is an opaque client snapshot. Nothing on the server interprets it: saveOrders
       validates WHO may store one and WHEN, getSavedOrdersJSON hands it back to its author
       only, and the client applies it only to that author's own ships. The commit path is
       untouched and still validates every order, so a forged draft can do nothing a forged
       commit POST could not already attempt.

       A draft is valid for exactly one (game, player, turn, phase). Within that window
       nothing on the server can change the player's own ships - the phase cannot advance
       without their commit - and outside it the row is ignored (plan §0.6), so a stale row
       left behind by a failed cleanup is harmless. Movement commits one ACTIVATION at a
       time, so a Movement draft also names the activation it belongs to, and the client
       ignores it in any other (Stage 7).
       ====================================================================================== */

    /** Phases a draft can be saved in: Initial Orders, Pre-Firing and Firing (ruling D2),
        Deployment / Pre-Turn Orders (Stages 5-6) and Movement (Stage 7). */
    private static $savedOrdersPhases = array(-1, 1, 2, 5, 3);

    /** The largest draft accepted, in bytes of JSON text. */
    private static $savedOrdersMaxBytes = 1048576;

    /* Store the player's draft for the current phase, overwriting any earlier one (D4).
       $orders is the draft as JSON TEXT, exactly as the client wrote it. Returns JSON:
       {"savedAt": <unix time>} or an error object. No touchGame - nobody else needs to know. */
    public static function saveOrders(int $gameid, int $userid, ?int $turn, ?int $phase, ?string $orders): string|bool|null {
        try {
            //1. getTacGame interpolates the id straight into its SQL.
            if (!is_numeric($gameid) || !is_numeric($userid))
                throw new Exception("Omitting required data");
            $gameid = (int)$gameid;
            $userid = (int)$userid;
            if ($gameid <= 0 || $userid <= 0)
                throw new Exception("Omitting required data");

            self::initDBManager();

            //2. The game exists and is being played.
            $game = self::$dbManager->getTacGame($gameid, $userid);
            if (!$game || $game->status !== "ACTIVE")
                throw new Exception("This game is not in progress.");

            //3. The player holds a slot. Slots only, no ship load - hasAlreadySubmitted below
            //   reads nothing else.
            $game->slots = self::$dbManager->getSlotsInGame($gameid);
            if (count($game->getSlotsByPlayerId($userid)) == 0)
                throw new Exception("You are not playing in this game.");

            //4. The orders belong to the phase the game is in, and it is one that can be saved.
            if (!is_numeric($turn) || !is_numeric($phase)
                || (int)$turn !== (int)$game->turn || (int)$phase !== (int)$game->phase)
                throw new Exception("The game has moved on since these orders were given, so they cannot be saved.");
            if (!in_array((int)$game->phase, self::$savedOrdersPhases, true))
                throw new Exception("Orders cannot be saved in this phase.");

            //5. Nothing left to save once the phase is committed.
            if ($game->hasAlreadySubmitted($userid))
                throw new Exception("Your orders for this phase are already committed.");

            /* 5b. Movement: hasAlreadySubmitted never fires there (a slot's lastphase stays at
               Initial Orders until the phase ends), so ask instead whether this player holds the
               activation. Movement clears `waiting` for exactly the players whose units are
               active (setNextActiveShip, SimultaneousMovementRule::setActiveShipPlayersNotWaiting)
               and sets it again when they commit - the same flag game.php reads before inlining a
               draft, and already loaded with the slots above. */
            if ((int)$game->phase === 2 && !self::holdsMovementActivation($game, $userid))
                throw new Exception("You can save your movement only while it is your turn to move.");

            //6. A JSON object of a sane size. Decoded as OBJECTS, not as an associative array:
            //   that keeps every empty {} an object on the way back out, where an array decode
            //   would re-encode it as [] (arch_php_empty_array_json).
            if (!is_string($orders) || $orders === '' || strlen($orders) > self::$savedOrdersMaxBytes)
                throw new Exception("The saved orders are missing or too large.");
            $draft = json_decode($orders);
            if (!is_object($draft))
                throw new Exception("The saved orders could not be read.");

            /* Re-encoded with json_encode's DEFAULT flags, which keep the stored text pure ASCII
               (\uXXXX escapes): the connection charset is 3-byte utf8 (db/createGameRedesign.sql).
               Never JSON_UNESCAPED_UNICODE, and never JSON_NUMERIC_CHECK, which would rewrite
               any numeric-looking string inside the draft. */
            $json = json_encode($draft);
            if ($json === false)
                throw new Exception("The saved orders could not be read.");

            $savedAt = time();
            self::$dbManager->saveOrders($gameid, $userid, (int)$game->turn, (int)$game->phase, $savedAt, $json);

            return json_encode(array("savedAt" => $savedAt));
        } catch (Throwable $e) {
            $logid = Debug::error($e);
            return json_encode(array("error" => Debug::clientMessage($e), "code" => $e->getCode(), "logid" => $logid));
        }
    return null; }

    /* Movement (Stage 7): does this player hold the activation - is one of their slots NOT
       waiting? Reads only the slots saveOrders has already loaded. A NULL `waiting` (the
       column defaults to TRUE and nothing writes NULL) is treated as waiting, so a slot this
       cannot read refuses the save rather than allowing it. */
    private static function holdsMovementActivation($game, $userid): bool {
        foreach ($game->getSlotsByPlayerId($userid) as $slot) {
            if ($slot->waiting !== null && !$slot->waiting) return true;
        }
        return false;
    }

    /* Delete the player's draft - the OPTIONS tab's "Discard Saved Orders" (plan §1.8).
       Allowed whatever the phase, so a stray row can always be removed. */
    public static function clearSavedOrders(int $gameid, int $userid): string|bool|null {
        try {
            if (!is_numeric($gameid) || !is_numeric($userid) || (int)$gameid <= 0 || (int)$userid <= 0)
                throw new Exception("Omitting required data");

            self::initDBManager();
            self::$dbManager->deleteSavedOrders((int)$gameid, (int)$userid);

            return json_encode(array("cleared" => true));
        } catch (Throwable $e) {
            $logid = Debug::error($e);
            return json_encode(array("error" => Debug::clientMessage($e), "code" => $e->getCode(), "logid" => $logid));
        }
    return null; }

    /* game.php's inline `window.fvSavedOrders` (plan §1.6): {"savedAt": <unix time>, "draft": {...}}
       when the player has a draft for exactly this turn and phase, otherwise the literal 'null'.
       Returns text that is safe to print inside a <script> element.

       ⚠️ NEVER THROWS (plan trap T6). A missing table - the live DB before db/savedOrders.sql
       is applied - or a corrupt row must cost the player their draft, never the game screen. */
    public static function getSavedOrdersJSON(int $gameid, int $userid, int $turn, int $phase): string|bool|null {
        try {
            if (!is_numeric($gameid) || !is_numeric($userid) || !is_numeric($turn) || !is_numeric($phase))
                return 'null';
            if ((int)$gameid <= 0 || (int)$userid <= 0 || !in_array((int)$phase, self::$savedOrdersPhases, true))
                return 'null';

            self::initDBManager();
            $row = self::$dbManager->getSavedOrders((int)$gameid, (int)$userid);
            if (!$row || $row['turn'] !== (int)$turn || $row['phase'] !== (int)$phase)
                return 'null';

            //Objects, not an associative array, for the same {} -> [] reason as saveOrders.
            $draft = json_decode($row['orders']);
            if (!is_object($draft))
                return 'null';

            //The JSON_HEX_* flags keep "</script>" and quotes inside the draft from ending the
            //inline <script> early.
            $json = json_encode(array("savedAt" => $row['savedat'], "draft" => $draft),
                JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);

            return ($json === false) ? 'null' : $json;
        } catch (Throwable $e) {
            Debug::error($e);
            return 'null';
        }
    return null; }

    /* Housekeeping after a commit or a surrender: the player's draft is obsolete. Swallows any
       failure on purpose - it runs after the commit's transaction has closed, and a row left
       behind can never be applied (see the block comment above saveOrders). */
    private static function deleteSavedOrdersQuietly(int $gameid, int $userid): void {
        try {
            self::$dbManager->deleteSavedOrders((int)$gameid, (int)$userid);
        } catch (Throwable $e) {
            Debug::error($e);
        }
    }


    /* ======================================================================================
       LIVE SWEEPING (MINE_DETECTION_PLAN.md §1.4.3, Stage 2) - mineSweep.php.

       A unit with a Detect Mines rating has just entered one or more hexes. The client posts this
       turn's plotted rows up to the last of them; the server walks every hex not yet final against
       every enemy mine the unit's team has not found, stops after the first hex with a find, and
       records it. Every hex walked becomes FINAL, found or not (T20): the commit must pass through
       them, in order (MovementGamePhase::process). The rules of the walk are in MineSweep.

       Reply: {"final": n, "found": [{id, q, r, f}]} - n = how many of the unit's hexes this turn
       are now final, and only the mines just found (T15). {"final": n, "noRating": true} when the
       unit cannot detect anything. {"error": ...} otherwise, with "stale" (stop asking for this
       unit), "busy" (try again) or "reload" (this page is out of step with the server).
       ====================================================================================== */

    /** The largest plotted movement accepted, in bytes of JSON text and in rows. */
    private static $mineSweepMaxBytes = 262144;
    private static $mineSweepMaxRows = 400;

    public static function sweepMines(int $gameid, int $userid, ?int $turn, int $shipid, ?int $known, ?string $moves): string|bool|null {
        //The switch (MineSweep::$liveSweeping): a page opened before it was turned off learns it here.
        if (!MineSweep::$liveSweeping)
            return json_encode(array("error" => "Live mine sweeping is switched off.", "disabled" => true));

        $locked = false;
        try {
            if (!is_numeric($gameid) || !is_numeric($userid) || !is_numeric($turn) || !is_numeric($shipid))
                throw new Exception("Omitting required data");
            $gameid = (int)$gameid;
            $userid = (int)$userid;
            $turn = (int)$turn;
            $shipid = (int)$shipid;
            $known = is_numeric($known) ? (int)$known : 0;
            if ($gameid <= 0 || $userid <= 0 || $shipid <= 0)
                throw new Exception("Omitting required data");

            /* The rows travel as a JSON STRING inside the body (T12) - the body is decoded as an
               array, which would turn every {} into [] - and are decoded here as OBJECTS, so what is
               stored for a reload re-encodes exactly as the client wrote it. */
            if (!is_string($moves) || $moves === '' || strlen($moves) > self::$mineSweepMaxBytes)
                return json_encode(array("error" => "The plotted movement is missing or too large."));
            $rows = json_decode($moves);
            if (!is_array($rows) || count($rows) > self::$mineSweepMaxRows)
                return json_encode(array("error" => "The plotted movement could not be read."));

            self::initDBManager();

            //1. The game is in this turn's Movement phase. Small indexed reads only until the unit
            //   is known to be one that may ask - a refused question never costs a gamedata load.
            $game = self::$dbManager->getTacGame($gameid, $userid);
            if (!$game || $game->status !== "ACTIVE" || (int)$game->turn !== $turn || (int)$game->phase !== 2)
                return json_encode(array("error" => "The game has moved on since this move was plotted.", "stale" => true));

            //2. The unit is moving now. T11: activeship is one id in sequential movement and a list
            //   under simultaneous movement.
            $active = is_array($game->activeship) ? $game->activeship : array($game->activeship);
            if (!in_array($shipid, array_map('intval', $active), true))
                return json_encode(array("error" => "This unit is not moving now.", "stale" => true));

            //3. It is this player's...
            if (self::$dbManager->getShipOwner($gameid, $shipid) !== $userid)
                return json_encode(array("error" => "This unit is not yours.", "stale" => true));

            //4. ...and has not committed. A question arriving after the commit is refused (T17); the
            //   commit's own walk has recorded anything it would have found.
            if (self::$dbManager->isMovementAlreadySubmitted($gameid, $shipid, $turn))
                return json_encode(array("error" => "This unit has already moved.", "stale" => true));

            //5. The lock a commit takes, so a sweep and a commit by the same player never interleave.
            if (!self::$dbManager->getPlayerSubmitLock($gameid, $userid))
                return json_encode(array("error" => "The server is busy with your orders.", "busy" => true));
            $locked = true;

            self::$dbManager->startTransaction();
            $reply = self::sweepPath($gameid, $userid, $turn, $shipid, $known, $rows);
            self::$dbManager->endTransaction(false);

            self::$dbManager->releasePlayerSubmitLock($gameid, $userid);
            $locked = false;

            //Waiting players refresh and see the mine's new state; nothing changed for anyone otherwise.
            if (!empty($reply['found'])) self::touchGame($gameid);

            return json_encode($reply);
        } catch (Throwable $e) {
            if (self::$dbManager !== null) self::$dbManager->endTransaction(true);
            if ($locked && self::$dbManager !== null) self::$dbManager->releasePlayerSubmitLock($gameid, $userid);
            $logid = Debug::error($e);
            //A fixed message, never $e->getMessage(): nothing that touched the turn context may reach the player (T15).
            return json_encode(array("error" => "The mine sweep failed.", "code" => $e->getCode(), "logid" => $logid));
        }
    return null; }

    /* The sweep proper, inside the transaction and the player's lock. Returns the reply as an array. */
    private static function sweepPath($gameid, $userid, $turn, $shipid, $known, $rows): array {
        $context = MineSweep::getContext(self::$dbManager, $gameid, $turn, $userid);
        if ($context === null)
            return array("error" => "The game has moved on since this move was plotted.", "stale" => true);

        $stored = self::$dbManager->getMineSweep($gameid, $turn, $shipid);
        $final = $stored ? $stored['hexes'] : array();
        $finalCount = count($final);

        /* No rating, nothing to bind (§1.4.3): an answer that can never be "found" teaches nothing,
           so no hex becomes final and the client stops asking for this unit - typically a ship
           whose scanner is down. A rating that cannot beat any signature left is NOT answered this
           way: saying so would tell the player what kinds of mine are out there. */
        $unit = $context['units'][$shipid] ?? null;
        if (!$unit || $unit['rating'] <= 0)
            return array("final" => $finalCount, "noRating" => true);

        $path = Movement::readSweepPath(new OffsetCoordinate($unit['q'], $unit['r']), $rows, $turn);
        if ($path === null)
            return array("error" => "The plotted movement does not make a path from where the unit started.");

        /* A generous bound, not legality (T22): no more hexes than the unit's speed at the start of
           the turn plus one for each speed change in the rows. The commit judges the rest. */
        $speedChanges = 0;
        foreach ($rows as $row) {
            if (Movement::rowField($row, 'type') === 'speedchange' && Movement::rowField($row, 'turn') == $turn) $speedChanges++;
        }
        if (count($path) > max(0, $unit['speed']) + $speedChanges)
            return array("error" => "The plotted movement is longer than this unit can fly.");

        //The path must begin with the hexes already final - otherwise this page is out of step with
        //the server (a second tab, say), and a reload puts the final rows back (§1.4.6).
        for ($i = 0; $i < $finalCount; $i++) {
            if (!isset($path[$i]) || $path[$i]['hex']->q !== (int)$final[$i][0] || $path[$i]['hex']->r !== (int)$final[$i][1])
                return array("error" => "This page is out of step with the server. Reload the game.", "reload" => true);
        }

        /* The client never saw the reply that brought the last find - its count of final hexes is
           behind ours. Say it again and walk nothing further: everything after the find was plotted
           before the player could see it, and is taken back unsent (T21). */
        if ($known < $finalCount && !empty($stored['found']))
            return array("final" => $finalCount, "found" => MineSweep::describeFound($context, $stored['found']));

        $new = array_slice($path, $finalCount);
        if (empty($new))
            return array("final" => $finalCount, "found" => array());

        $hexes = array();
        foreach ($new as $step) $hexes[] = $step['hex'];
        $foundIds = self::$dbManager->getMinesFoundByTeam($gameid, $unit['team']);
        list($stop, $found) = MineSweep::walk($context, $unit, $hexes, $foundIds);

        //Every hex walked becomes final, found or not (T20) - up to and including the find hex.
        $walked = ($stop === null) ? count($new) : $stop + 1;
        $finalPath = array_slice($path, 0, $finalCount + $walked);
        $lastStep = end($finalPath);

        $finalHexes = array();
        foreach ($finalPath as $step) $finalHexes[] = array($step['hex']->q, $step['hex']->r);
        $foundHere = array();
        foreach ($found as $mine) $foundHere[] = $mine['id'];

        //Default flags (no JSON_NUMERIC_CHECK, no unescaped unicode): the text is stored and given back as is.
        $kept = array_slice(array_values($rows), 0, $lastStep['row'] + 1);
        self::$dbManager->saveMineSweep($gameid, $turn, $shipid, json_encode($finalHexes), json_encode($kept), json_encode($foundHere));

        //Straight to the database (T1): queued notes would be lost to onIndividualNotesLoaded.
        foreach ($found as $mine) {
            self::$dbManager->insertIndividualNote(new IndividualNote(-1, $gameid, $turn, 2, $mine['id'], $mine['sys'], 'detected', 'Mine detected', $unit['team']));
        }

        return array("final" => count($finalHexes), "found" => MineSweep::describeFound($context, $foundHere));
    }

    /* ======================================================================================
       AN EXPERT GRAVITON CONTROLLER'S ROTATION (OFFICERS_PLAN.md Stage 31) - gravRotate.php.

       The player clicked the Rotate icon of a unit moving now. The client posts this turn's plotted
       rows; the server checks what sweepMines checks (the game, the phase, the unit, its owner, no
       commit yet, the player's commit lock), then loads the game and lets Officers::rotateGravitic
       roll the d6 - "completely uncontrollable", so never the client's - and LOCK the rows up to the
       new `rotate` row (MoveLock). Asked again on the same turn, the stored lock is the answer.

       Reply: {"rows": [...], "die": n} - this turn's rows up to and including the rotation, which the
       client puts in place of its own - or {"error": ...}, with "stale" when the client should stop.
       ====================================================================================== */
    public static function rotateGraviticDrive(int $gameid, int $userid, ?int $turn, int $shipid, ?string $moves): string|bool|null {
        $locked = false;
        try {
            if (!is_numeric($gameid) || !is_numeric($userid) || !is_numeric($turn) || !is_numeric($shipid))
                throw new Exception("Omitting required data");
            $gameid = (int)$gameid;
            $userid = (int)$userid;
            $turn = (int)$turn;
            $shipid = (int)$shipid;
            if ($gameid <= 0 || $userid <= 0 || $shipid <= 0)
                throw new Exception("Omitting required data");

            //The rows travel as a JSON STRING inside the body (sweepMines' T12) and are decoded as OBJECTS, so what is locked re-encodes as written.
            if (!is_string($moves) || $moves === '' || strlen($moves) > MoveLock::MAX_BYTES)
                return json_encode(array("error" => "The plotted movement is missing or too large."));
            $rows = json_decode($moves);
            if (!is_array($rows) || count($rows) > MoveLock::MAX_ROWS)
                return json_encode(array("error" => "The plotted movement could not be read."));

            self::initDBManager();

            $game = self::$dbManager->getTacGame($gameid, $userid);
            if (!$game || $game->status !== "ACTIVE" || (int)$game->turn !== $turn || (int)$game->phase !== 2)
                return json_encode(array("error" => "The game has moved on since this move was plotted.", "stale" => true));
            $active = is_array($game->activeship) ? $game->activeship : array($game->activeship);
            if (!in_array($shipid, array_map('intval', $active), true))
                return json_encode(array("error" => "This unit is not moving now.", "stale" => true));
            if (self::$dbManager->getShipOwner($gameid, $shipid) !== $userid)
                return json_encode(array("error" => "This unit is not yours.", "stale" => true));
            if (self::$dbManager->isMovementAlreadySubmitted($gameid, $shipid, $turn))
                return json_encode(array("error" => "This unit has already moved.", "stale" => true));

            if (!self::$dbManager->getPlayerSubmitLock($gameid, $userid))
                return json_encode(array("error" => "The server is busy with your orders. Try again."));
            $locked = true;

            self::$dbManager->startTransaction();
            $gamedata = self::$dbManager->getTacGamedata($userid, $gameid);
            $ship = $gamedata ? $gamedata->getShipById($shipid) : null;
            $result = $ship ? Officers::rotateGravitic($ship, $gamedata, $rows, self::$dbManager) : "This unit is not in the game.";
            self::$dbManager->endTransaction(false);

            self::$dbManager->releasePlayerSubmitLock($gameid, $userid);
            $locked = false;

            if (is_string($result)) return json_encode(array("error" => $result));
            return json_encode(array("rows" => $result['rows'], "die" => $result['die']));
        } catch (Throwable $e) {
            if (self::$dbManager !== null) self::$dbManager->endTransaction(true);
            if ($locked && self::$dbManager !== null) self::$dbManager->releasePlayerSubmitLock($gameid, $userid);
            $logid = Debug::error($e);
            return json_encode(array("error" => "The rotation failed.", "code" => $e->getCode(), "logid" => $logid));
        }
    return null; }

    /* game.php's inline `window.fvMoveLocks` (MoveLock, OFFICERS_PLAN.md Stage 31): this player's locked units this turn, so a reload
       mid-move puts their locked rows back - {"turn": T, "ships": {"<id>": [rows...]}} - or the literal 'null'. Movement only.
       Script-safe text. ⚠️ NEVER THROWS, like getMineSweepJSON: a bad row costs the player the restore, never the game screen. */
    public static function getMoveLocksJSON(int $gameid, int $userid, int $turn, int $phase): string|bool|null {
        try {
            if (!is_numeric($gameid) || !is_numeric($userid) || !is_numeric($turn) || !is_numeric($phase)) return 'null';
            if ((int)$gameid <= 0 || (int)$userid <= 0 || (int)$phase !== 2) return 'null';

            self::initDBManager();
            $ships = MoveLock::forTurn(self::$dbManager, (int)$gameid, (int)$turn, (int)$userid);
            if (empty($ships)) return 'null';

            $out = array();
            foreach ($ships as $shipid => $rows) $out[(string)$shipid] = $rows;
            $json = json_encode(array("turn" => (int)$turn, "ships" => (object)$out), JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);

            return ($json === false) ? 'null' : $json;
        } catch (Throwable $e) {
            Debug::error($e);
            return 'null';
        }
    return null; }

    /* game.php's inline `window.fvMineSweep` (§1.4.6): this player's swept units this turn, so a
       reload mid-move puts their final rows back - {"turn": T, "ships": {"<id>": {"hexes": n,
       "moves": [...]}}} - or the literal 'null'. Movement only. Script-safe text.
       ⚠️ NEVER THROWS, like getSavedOrdersJSON: a missing table (db/mineSweep.sql not applied) or a
       corrupt row costs the player the restore, never the game screen. */
    public static function getMineSweepJSON(int $gameid, int $userid, int $turn, int $phase) {
        try {
            if (!is_numeric($gameid) || !is_numeric($userid) || !is_numeric($turn) || !is_numeric($phase))
                return 'null';
            if ((int)$gameid <= 0 || (int)$userid <= 0 || (int)$phase !== 2 || !MineSweep::$liveSweeping)
                return 'null';

            self::initDBManager();
            $ships = array();
            foreach (self::$dbManager->getMineSweepsForPlayer((int)$gameid, (int)$turn, (int)$userid) as $row) {
                $moves = json_decode($row['moves']); //objects, so every {} stays one
                if (!is_array($moves) || count($row['hexes']) === 0) continue;
                $ships[(string)$row['shipid']] = array("hexes" => count($row['hexes']), "moves" => $moves);
            }
            if (empty($ships)) return 'null';

            $json = json_encode(array("turn" => (int)$turn, "ships" => (object)$ships),
                JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);

            return ($json === false) ? 'null' : $json;
        } catch (Throwable $e) {
            Debug::error($e);
            return 'null';
        }
    return null; }

    //A browser's POST: $ships is the posted JSON text (or its decoded array).
    public static function submitTacGamedata(int $gameid, int $userid, int $turn, int $phase, int|array $activeship, string $ships, string $status, int $slotid = 0): string{
        return self::submitForPlayer($gameid, $userid, $turn, $phase, $activeship, $ships, $status, $slotid, false);
    }

    /* The same submission for a caller that has no JSON to post - the CPU opponent
       (TACTICAL_AI_PLAN.md section 3.2 step 6), and a server-made fleet. $ships is the ship array
       ShipPayload::buildShips returns. Everything after the decode is one body, shared with the
       human path line for line: lock, transaction, surrender, the checks, process(), cache touch,
       notifications. Returns the same JSON text - '{}' or '{"error": ...}'. */
    public static function submitShipsForPlayer(int $gameid, int $userid, int|float|null $turn, ?int $phase, int|array|null $activeship, array $ships, string $status = '', int $slotid = 0): string{
        return self::submitForPlayer($gameid, $userid, $turn, $phase, $activeship, $ships, $status, $slotid, true);
    }

    /* The creator buys a CPU player's fleet (TACTICAL_AI_PLAN.md section 8.1). $ships is the lobby's
       ordinary POST; only the units bought into slot $slotid are kept, stamped with the bot's id
       and committed AS the bot, through the same body as every other submission.
       Refused unless: the feature is on for this player, the game is in its lobby, the requester
       created it, and the slot is a CPU seat. No other player's slot can be bought for this way. */
    public static function submitFleetForCpuSlot(int $gameid, int $creatorId, int $turn, int $phase, $activeship, string $ships, int $slotid): string|bool{
        try {
            if (!Features::reachable(AIConfig::FLAG) || !AISeats::allowedFor($creatorId))
                throw new Exception("CPU opponents are not available.");

            $gameid = (int)$gameid;
            $slotid = (int)$slotid;
            self::initDBManager();

            $game = self::$dbManager->getGameRowLight($gameid);
            if (!$game || $game['status'] !== 'LOBBY')
                throw new Exception("A CPU player's fleet can only be bought while the game is in its lobby.");
            if ($game['creator'] !== (int)$creatorId)
                throw new Exception("Only the game's creator can buy a CPU player's fleet.");

            $seats = self::$dbManager->getCpuSeats($gameid);
            if (!isset($seats[$slotid]))
                throw new Exception("That slot is not a CPU player's.");
            $botId = $seats[$slotid]['playerid'];

            $fleet = array();
            $unusable = array(); //stage T7: units a CPU player cannot field (AIConfig::cpuUnitBlock), named in the refusal
            foreach (self::getShipsFromJSON($ships, $gameid, $creatorId) as $key => $ship) { //the creator buys: the creator's variants
                if ((int)$ship->slot !== $slotid) continue;
                $block = AIConfig::cpuUnitBlock($ship);
                if ($block !== null) $unusable[] = $ship->name . ' (' . $block . ')';
                $ship->userid = $botId;
                $fleet[$key] = $ship;
            }
            if (count($fleet) == 0)
                throw new Exception("Buy at least one unit for the CPU player first.");
            if (count($unusable) > 0)
                throw new Exception("The CPU player cannot use " . implode(', ', $unusable) . ". Remove "
                    . (count($unusable) == 1 ? "it" : "them") . " from its fleet first.");
        } catch (Exception $e) {
            return json_encode(array("error" => Debug::clientMessage($e)));
        }

        return self::submitShipsForPlayer($gameid, $botId, $turn, $phase, $activeship, $fleet, '', $slotid);
    }

    /* AUTO-COMPOSE (TACTICAL_AI_PLAN.md section 8.2, stage T8): a fleet for a CPU slot the creator left EMPTY, committed as the bot the
       way submitFleetForCpuSlot commits a bought one (same guards). FleetComposer builds it for the slot's points
       (FleetComposer::UNLIMITED_POINTS when they are unlimited - the user, 2026-12-12) and the game's In-Service Date, of $faction when that is a ready
       faction (the one the creator has open in the Store), else of one drawn from the game and slot - and when that one cannot make
       a clean fleet, of the other ready factions in turn. Refused, naming why, when none can: a game too small or too early for a
       Fleet Checker clean fleet (the creator then buys one by hand). Plain units only: no enhancements, refits or officers. */
    public static function autoComposeCpuSlot(int $gameid, int $creatorId, int $turn, int $phase, int $activeship, int $slotid, ?string $faction = null): string{
        try {
            if (!Features::reachable(AIConfig::FLAG) || !AISeats::allowedFor($creatorId))
                throw new Exception("CPU opponents are not available.");

            $gameid = (int)$gameid;
            $slotid = (int)$slotid;
            self::initDBManager();

            $game = self::$dbManager->getGameRowLight($gameid);
            if (!$game || $game['status'] !== 'LOBBY')
                throw new Exception("A CPU player's fleet can only be composed while the game is in its lobby.");
            if ($game['creator'] !== (int)$creatorId)
                throw new Exception("Only the game's creator can compose a CPU player's fleet.");

            $seats = self::$dbManager->getCpuSeats($gameid);
            if (!isset($seats[$slotid]))
                throw new Exception("That slot is not a CPU player's.");
            $botId = $seats[$slotid]['playerid'];
            $slots = self::$dbManager->getSlotsInGame($gameid);
            if (!isset($slots[$slotid]))
                throw new Exception("That slot is not in this game.");
            $slot = $slots[$slotid];

            /* An Unlimited Points slot (-1) is composed to FleetComposer::UNLIMITED_POINTS, 3,500 (the user, 2026-12-12 - it replaces
               the 2026-11-24 ruling, which refused it). ⚠️ MIRROR of gamedata.cpuComposeBlock (gamelobby.ts). */
            $points = ((int)$slot->points > 0) ? (int)$slot->points : FleetComposer::UNLIMITED_POINTS;
            $scenario = self::$dbManager->getGameScenario($gameid);
            $isd = isset($scenario['inServiceDate']) ? (int)$scenario['inServiceDate'] : null;
            $seed = $gameid * 31 + $slotid;
            /* Plan 10.17: a faction FleetComposer never composes (Civilians) is refused when asked for, and never a fallback.
               ⚠️ MIRROR of gamedata.cpuComposeBlock (gamelobby.ts). */
            if (in_array($faction, AIConfig::NEVER_COMPOSED_FACTIONS, true))
                throw new Exception($faction . ' fleets are never auto-composed - buy this fleet by hand.');
            $factions = array_values(array_diff(AIConfig::READY_FACTIONS, AIConfig::NEVER_COMPOSED_FACTIONS));
            $first = in_array($faction, $factions, true) ? $faction : FleetComposer::factionFor($seed);
            $order = array_merge(array($first), array_values(array_diff($factions, array($first))));

            $composed = null;
            $refusals = array();
            foreach ($order as $candidate) {
                $fleet = FleetComposer::compose($candidate, $points, $isd, $seed);
                if (count($fleet['problems']) == 0) { $composed = $fleet; break; }
                $refusals[] = $candidate . ' (' . $fleet['problems'][0] . ')';
            }
            if ($composed === null)
                throw new Exception("No Fleet Checker clean fleet can be composed for " . $points . " points"
                    . ($isd ? " by " . $isd : "") . " - " . implode(', ', $refusals) . ". Buy this CPU player's fleet by hand.");

            $entries = array();
            foreach ($composed['units'] as $index => $unit) {
                $entry = array('id' => -($index + 1), 'phpclass' => $unit['phpclass'], 'userid' => $botId, 'name' => $unit['name'],
                    'slot' => $slotid, 'team' => $slot->team, 'pointCostEnh' => 0, 'pointCostEnh2' => 0,
                    'movement' => array(), 'EW' => array(), 'enhancementOptions' => array(), 'systems' => array());
                if ($unit['flightSize'] !== null) $entry['flightSize'] = $unit['flightSize'];
                $entry = array_merge($entry, FleetComposer::entryExtras($unit)); //stage T9, M12: a flight's half load of missiles, as the lobby posts it
                $entries[] = $entry;
            }
            $ships = ShipPayload::buildShips($entries);
            foreach ($ships as $ship) {
                $block = AIConfig::cpuUnitBlock($ship); //by construction never - FleetComposer asks the same
                if ($block !== null) throw new Exception("The composed fleet holds " . $ship->name . " (" . $block . ").");
            }
        } catch (Exception $e) {
            return json_encode(array("error" => Debug::clientMessage($e)));
        }

        return self::submitShipsForPlayer($gameid, $botId, $turn, $phase, $activeship, $ships, '', $slotid);
    }

    /* PICK RANDOM FLEET (plans/RANDOM_FLEET_DESIGN.md, the user 2026-12-12): the lobby's button. FleetComposer tops up the slot's
       fleet with units of $input['faction'] by the AI's own method and rules, working around what is already bought (its 'fixed'
       units), for the points left - 3,500 where the slot has no limit. NOTHING IS WRITTEN: the page buys each unit itself, as if
       by hand, and the player edits and readies as ever (Ready judges the fleet as it judges any).
       $input, from the page (randomFleet.php):
         slotid    the slot bought for - the viewer's own, or a CPU player's for the game's creator
         faction   the faction open in the Store
         isd       the Store's ISD box (the game's own In-Service Date wins when it has one), or null
         left      the points left to spend (the lobby's cap less its fleet cost); below 0 = no limit
         bought    the slot's units as FleetComposer::fixedUnits takes them
       Returns JSON: {"units": [...FleetComposer::compose's, a magazine's server row dropped], "points", "problems"} or {"error"}.
       Not behind cpuOpponent: it is a player's tool; a CPU slot's picks keep the AI's unit filter. */
    public static function composeRandomFleet(int $gameid, int $userid, array $input): string|bool|null{
        try {
            if (!is_numeric($gameid) || !is_numeric($userid)) throw new Exception("Pick Random Fleet is not available.");
            $gameid = (int)$gameid;
            $userid = (int)$userid;
            $slotid = (int)($input['slotid'] ?? 0);
            self::initDBManager();

            $game = self::$dbManager->getGameRowLight($gameid);
            if (!$game || $game['status'] !== 'LOBBY')
                throw new Exception("A random fleet can only be picked while the game is in its lobby.");
            $slots = self::$dbManager->getSlotsInGame($gameid);
            if (!isset($slots[$slotid])) throw new Exception("That slot is not in this game.");
            $slot = $slots[$slotid];
            $cpuSeats = self::$dbManager->getCpuSeats($gameid);
            $cpu = isset($cpuSeats[$slotid]);
            if ((int)$slot->playerid !== $userid && !($cpu && $game['creator'] === $userid))
                throw new Exception("You cannot buy for that slot.");
            if ((int)$slot->lastphase >= -2) throw new Exception("That slot has already readied its fleet.");

            //the faction names a file in static/json - never a path
            $faction = (string)($input['faction'] ?? '');
            if ($faction === '' || strpbrk($faction, "/\\\0") !== false || strpos($faction, '..') !== false
                || !is_file(__DIR__ . '/../../public/static/json/' . $faction . '.json'))
                throw new Exception("That faction has no ships to pick from.");

            $bought = (isset($input['bought']) && is_array($input['bought'])) ? $input['bought'] : array();
            if (count($bought) > 300) throw new Exception("That fleet is too large to pick a random fleet for.");
            $fixed = FleetComposer::fixedUnits($bought);
            $fixedSpent = 0;
            foreach ($fixed as $unit) $fixedSpent += $unit['paid'];

            $left = is_numeric($input['left'] ?? null) ? (float)$input['left'] : 0;
            if ($left >= 0 && $left < 1) throw new Exception("No points left to spend.");
            $points = FleetComposer::budget($left, $fixedSpent);

            $scenario = self::$dbManager->getGameScenario($gameid);
            $isd = (isset($scenario['inServiceDate']) && (int)$scenario['inServiceDate'] > 0) ? (int)$scenario['inServiceDate']
                : (is_numeric($input['isd'] ?? null) ? (int)$input['isd'] : null);

            $composed = FleetComposer::compose($faction, $points, $isd, random_int(1, 1000000), array('fixed' => $fixed, 'cpu' => $cpu));
            if (count($composed['units']) == 0)
                throw new Exception("No " . $faction . " unit fits the " . (int)floor($points - $fixedSpent) . " points left"
                    . ($isd ? " by " . $isd : "") . ".");

            $units = array();
            foreach ($composed['units'] as $unit) {
                if (is_array($unit['ordnance'])) unset($unit['ordnance']['row']); //the page takes the row from its own blueprint
                $units[] = $unit;
            }
            return json_encode(array('units' => $units, 'points' => $composed['points'], 'problems' => $composed['problems']));
        } catch (Exception $e) {
            return json_encode(array("error" => Debug::clientMessage($e)));
        }
    return null; }

    /* The player's Auto-Deploy button (TACTICAL_AI_PLAN.md section 5.2, "Caller 2"): where
       FleetDeployer would stand this player's fleet. NOTHING IS WRITTEN - the page places the
       units itself, as if by hand, and the player commits when ready.
       $options, all from the page and all optional:
         groups    battlegroups wanted (FleetDeployer clamps it per slot)
         seed      0 = the standard layout; anything else a variant of it (the panel's Shuffle)
         ships     ship ids to place (the page leaves out what the player placed and is keeping)
         occupied  [{q, r, flight}] - those kept placements, which are not in the database yet
       Returns JSON: {"placements": [{shipid, x, y, facing, speed, group}, ...]} or {"error": ...}. */
    public static function getAutoDeployPlan(int $gameid, int $userid, array $options = array()): string|bool|null{
        try {
            if (!is_numeric($gameid) || !is_numeric($userid) || !Features::enabledFor('autoDeploy', $userid))
                throw new Exception("Auto-Deploy is not available.");

            self::initDBManager();
            $gamedata = self::$dbManager->getTacGamedata((int)$userid, (int)$gameid);
            if (!$gamedata || $gamedata->status !== 'ACTIVE' || $gamedata->phase != -1)
                throw new Exception("Auto-Deploy only works in the Deployment phase.");

            $slots = $gamedata->getSlotsByPlayerId($userid);
            if (count($slots) == 0) throw new Exception("You have no fleet in this game.");
            if ($gamedata->hasAlreadySubmitted($userid)) throw new Exception("You have already committed this phase.");

            $deployerOptions = array('groups' => isset($options['groups']) && is_numeric($options['groups']) ? (int)$options['groups'] : 1);
            if (isset($options['seed']) && is_numeric($options['seed']))
                $deployerOptions['seed'] = max(0, min(1000000, (int)$options['seed'])); //the panel's Shuffle
            if (isset($options['ships']) && is_array($options['ships']))
                $deployerOptions['unitIds'] = array_slice(array_filter($options['ships'], 'is_numeric'), 0, 1000);
            if (isset($options['occupied']) && is_array($options['occupied']))
                $deployerOptions['occupied'] = array_slice($options['occupied'], 0, 1000);

            $placements = array();
            foreach ($slots as $slot) {
                if ($slot->surrendered !== null) continue;
                $placements = array_merge($placements, FleetDeployer::plan($gamedata, (int)$userid, $slot->slot, $deployerOptions));
            }

            return json_encode(array('placements' => $placements));
        } catch (Exception $e) {
            return json_encode(array("error" => Debug::clientMessage($e)));
        }
    return null; }

    /* The lobby's `cpuSlots` key: {slot: {level}} for the game's CPU seats, so the page can tell
       them from humans and let the creator select one. Added to the payload only while the
       feature is on, the game is in its lobby and it has a CPU seat - every other payload is
       left exactly as it was (plan principle P6). Level only: personality and seed stay here.
       With it, `cpuFactions` (stage T7): the readiness list, AIConfig::READY_FACTIONS - the only
       factions the page offers while a CPU slot is selected.
       ⚠️ gamelobby.js parseServerData copies both BY NAME. */
    public static function addCpuSlots(stdClass $data, int $gameid): void{
        if (!Features::reachable('cpuOpponent')) return;
        if (!is_object($data) || !isset($data->status) || $data->status !== 'LOBBY') return;
        if (!AISeats::gameHasCpu($gameid)) return;

        $list = array();
        foreach (self::getDBManager()->getCpuSeats((int)$gameid) as $slot => $seat) {
            $list[$slot] = array('level' => isset($seat['cpu']['level']) ? $seat['cpu']['level'] : AIConfig::DEFAULT_LEVEL);
        }
        if (count($list) > 0) {
            $data->cpuSlots = (object)$list;
            $data->cpuFactions = array_values(AIConfig::READY_FACTIONS);
        }
    }

    private static function submitForPlayer(int $gameid, int $userid, int|float|null $turn, ?int $phase, int|array|null $activeship, string|array $ships, string $status, int $slotid, bool $shipsAreBuilt): ?string{
        try {

            //    file_put_contents('/tmp/fierylog', "Gameid: $gameid submitTacGamedata ships:". var_export($ships, true) ."\n\n", FILE_APPEND);
            self::initDBManager();
            $starttime = time();

            if (!$shipsAreBuilt) $ships = self::getShipsFromJSON($ships, $gameid, $userid);

            if (sizeof($ships)==0)
				throw new Exception("Gamedata missing");
            //print(var_dump($ships));
            //$gamedata = new TacGamedata($gameid, $turn, $phase, $activeship, $userid, "", "", 0, "", 0);
            //$gamedata->ships = $ships;
            
            if (!self::$dbManager->getPlayerSubmitLock($gameid, $userid))
                throw new Exception("Failed to get player lock");
            
            //Debug("GAME: $gameid Player: $userid starting submit of phase $phase");
            
            self::$dbManager->startTransaction();
            

            /** @var TacGamedata $gdS */
            $gdS = self::$dbManager->getTacGamedata($userid, $gameid);

            SystemData::initSystemData($gdS->turn, $gdS->id);

            /* //OLD APPROACH
            if ($status == "SURRENDERED" && $gdS->status !== "SURRENDERED"){
                self::$dbManager->updateGameStatus($gameid, $status);
            } else if ($gdS->status === "SURRENDERED") {
                return "{}";
            }
            */

            //New slot-based appraoch to surrendering - DK - Aug 2025
            $isSurrender = ($status == "SURRENDERED");
            $gameEndedNow = false; //set below if this surrender left one team or fewer standing

            if ($isSurrender) {
                // Step 1: Update this player's slot surrendered value with game turn when they surrender
                self::$dbManager->updateSlotSurrendered($gameid, $userid, $gdS->turn);
            }

            if ($gdS->status !== "SURRENDERED") {
                // Step 2: Track alive teams
                $aliveTeams = [];
                $slots = self::$dbManager->getSlotsInGame($gameid);

                foreach ($slots as $slot) {

                    if ($slot->team === null) {
                        continue; // skip unassigned (shouldn't happen)
                    }

                    if (!isset($aliveTeams[$slot->team])) {
                        $aliveTeams[$slot->team] = false; // assume dead until proven alive
                    }

                    if ($slot->surrendered === null) { //Null is default, indicates they've never surrendered.
                        $aliveTeams[$slot->team] = true; // team still alive
                    }
                }

                // Step 3: Count alive teams
                $aliveCount = 0;
                foreach ($aliveTeams as $isAlive) {
                    if ($isAlive) {
                        $aliveCount++;
                    }
                }

                // Step 4: End game if one or zero teams remain
                if ($aliveCount <= 1) {
                    $gameEndedNow = true;
                    self::$dbManager->updateGameStatus($gameid, "SURRENDERED");
                    // In-memory $gdS->status still holds the old value — flag the
                    // game explicitly so DiscordNotifier never pings a dead game.
                    if (class_exists('DiscordNotifier')) DiscordNotifier::suppressGame($gameid);

                    // --- LADDER LOGIC START ---
                    // Only process ladder results if it's NOT Turn 1 (prevents recording early surrenders/setup errors)
                    if ($gdS->turn > 1) {
                        $rules = $gdS->rules;
                        if ($rules->hasRule('ladder') && $rules->callRule('ladder', array())) {
                            // Game is a ladder game and has just finished via surrender.
                            // Winners: Teams that are still "alive" (or if everyone surrendered, the last one standing implicitly).
                            // Losers: Teams that have surrendered.
                            
                            // Re-evaluate slots to be sure we have latest state
                            $finalSlots = self::$dbManager->getSlotsInGame($gameid);
                            $winningTeam = null;

                            // Identify the winning team (the one not surrendered)
                            // If aliveCount is 1, find that team.
                            // If aliveCount is 0, arguably everyone lost, or the last one to surrender "won"? 
                            // Let's assume standard flow: one team remains.
                            foreach ($finalSlots as $slot) {
                                if ($slot->surrendered === null) {
                                    $winningTeam = $slot->team;
                                    break;
                                }
                            }
                            
                            if ($winningTeam !== null) {
                                foreach ($finalSlots as $slot) {
                                    if ($slot->team == $winningTeam) {
                                        self::$dbManager->registerLadderResult($gameid, $slot->playerid, 'WIN');
                                    } else {
                                        self::$dbManager->registerLadderResult($gameid, $slot->playerid, 'LOSS');
                                    }
                                }
                            }
                        }
                    }
                    // --- LADDER LOGIC END ---
                }
            } else {
                //Game is already over. Nothing left to record - but the transaction and the
                //player submit lock taken above are still ours, and a bare return leaked both
                //(the lock then sat until its 15-minute expiry).
                self::$dbManager->endTransaction(false);
                self::$dbManager->releasePlayerSubmitLock($gameid, $userid);
                return "{}";
            }

            /* Surrender is a phase-independent ACTION, not a set of orders, and since the button
               moved out of the Initial Orders header into the top-right HUD it can arrive from
               any phase. So it deliberately bypasses the submit gauntlet below:
                 - "Turn already submitted" would reject a player who surrenders while waiting on
                   opponents, which is now a perfectly normal thing to do;
                 - the turn/phase/active-ship match tests only make sense for orders, and would
                   reject a click made a moment after the phase rolled over;
                 - running $phase->process() would commit whatever half-finished orders the client
                   happened to be holding, and in the Movement phase would hand the activation on
                   even when it belongs to somebody else.
               completeSurrender() does the one thing that is actually required: stop the player
               who just left from blocking the phase they left in. */
            if ($isSurrender) {
                self::completeSurrender($gdS, $userid, $gameEndedNow);

                self::$dbManager->endTransaction(false);
                self::$dbManager->releasePlayerSubmitLock($gameid, $userid);
                self::deleteSavedOrdersQuietly($gameid, $userid); //Save Orders: nothing left to finish
                self::touchGame($gameid);

                if (class_exists('DiscordNotifier')) DiscordNotifier::flush(self::$dbManager, $gdS, $userid);

                return '{}';
            }

            if ($gameid != $gdS->id || $turn != $gdS->turn || $phase != $gdS->phase)
                throw new Exception("Unexpected orders");

            $phase = $gdS->getPhase();

            //ORDER_VALIDATION_PLAN.md Stage 1: each posted unit takes its REAL owner before any phase's
            //`userid != forPlayer` guard reads it. Buying and Movement check ownership their own way.
            if (!($phase instanceof BuyingGamePhase) && !($phase instanceof MovementGamePhase))
                $ships = OrderGuard::bindOwners($gdS, $ships, (int)$userid);

            if ($gdS->hasAlreadySubmitted($userid))
                throw new Exception("Turn already submitted or wrong user");
                
            if ($gdS->status == "FINISHED")
                throw new Exception("Game is finished");

            if (OrderGuard::activeShipMismatch($gdS->activeship, $activeship)){
                throw new Exception("Active ship does not match");
            }
            //print(var_dump($ships));

            if ($phase instanceof BuyingGamePhase){
                $phase->process($gdS, self::$dbManager, $ships, $slotid); // slotid passed here
            } else if ($phase instanceof DeploymentGamePhase){
                $phase->process($gdS, self::$dbManager, $ships);
            } else if ($phase instanceof InitialOrdersGamePhase){
                $phase->process($gdS, self::$dbManager, $ships);
            }else if ($phase instanceof MovementGamePhase){
                $phase->process($gdS, self::$dbManager, $ships, $activeship);
            }else if ($phase instanceof PreFiringGamePhase){
                $phase->process($gdS, self::$dbManager, $ships);                
            }else if ($phase instanceof FireGamePhase){
                $phase->process($gdS, self::$dbManager, $ships);
            }
                        
            self::$dbManager->endTransaction(false);

            self::$dbManager->releasePlayerSubmitLock($gameid, $userid);

            //Save Orders (SAVE_ORDERS_PLAN.md §2): the committed orders supersede the player's
            //draft. After the transaction on purpose - housekeeping must never fail a commit.
            self::deleteSavedOrdersQuietly($gameid, $userid);

            //Live sweeping (MINE_DETECTION_PLAN.md T19): the units just stored may include an
            //Enormous one, which moves the line-of-sight blockers - see MineSweep. After the
            //transaction, so a sweep can never cache a context loaded before it was visible.
            if ($phase instanceof MovementGamePhase) MineSweep::onMovementCommitted($gameid, $gdS->turn);

            //Debug("GAME: $gameid Player: $userid SUBMIT OK");
            
            self::touchGame($gameid);

            // Discord turn notifications — strictly after commit + cache touch.
            // Catches movement hand-offs too (setNextActiveShip ran inside process()).
            if (class_exists('DiscordNotifier')) DiscordNotifier::flush(self::$dbManager, $gdS, $userid);

            $endtime = time();
            //Debug::log("SUBMITTING GAMEDATA - GAME: $gameid Time: " . ($endtime - $starttime) . " seconds.");
            return '{}';

        }catch(\Throwable $e) {
            if (self::$dbManager !== null) self::$dbManager->endTransaction(true);
            if (self::$dbManager !== null) self::$dbManager->releasePlayerSubmitLock($gameid, $userid);
            if (class_exists('DiscordNotifier')) DiscordNotifier::clear();   // rolled-back state must not ping
            $logid = Debug::error($e);
            return '{"error": "' .Debug::clientMessage($e) . '", "code":"'.$e->getCode().'", "logid":"'.$logid.'"}';
        }


    return null; }

    /* Stop a player who has just surrendered from blocking the phase they surrendered in.
       Records NO orders of any kind.

       Every phase EXCEPT Movement is slot-gated - DBManager::checkIfPhaseReady counts the slots
       whose lastturn/lastphase have caught up with the game - so marking the slot done is all it
       takes; the next poll's advanceGameState picks it up. Movement is gated on the ACTIVE SHIP
       instead (checkIfPhaseReady skips phase 2 outright), hence the hand-off below.

       The slot IS still marked when the surrender ended the game ($gameEnded), even though that
       looks pointless: if the opponents had already committed this phase, marking it is what lets
       the turn roll on to the Fire Phase and Manager::changeTurn, which is what converts the
       game's SURRENDERED status into FINISHED. Skipping it froze the game mid-phase instead - the
       pre-2026-08 code got this for free, because a phase-1 surrender fell through into
       InitialOrdersGamePhase::process() and that ends with exactly this updatePlayerStatus call.
       Only the movement hand-off is suppressed on a game-ending surrender: nothing should be
       activated on a dead board, and every client is already in replay mode.

       Only the phase the player was actually sitting in needs covering: the surrendered slot is
       auto-completed for every later phase by the advance() of the phase before it - see
       DeploymentGamePhase, MovementGamePhase and PreFiringGamePhase, which all skip a slot whose
       `surrendered` is set. */
    private static function completeSurrender(TacGamedata $gdS, int $userid, bool $gameEnded): void
    {
        /* Whether the activation is sitting on this player's ships has to be answered BEFORE the
           in-memory mirror below, which is precisely what makes their fleet invisible to
           getActiveships(). Movement is the only phase where this matters. */
        $activeBefore = ($gdS->phase == 2) ? $gdS->getActiveships() : array();
        $handOverMovement = (!$gameEnded && $gdS->phase == 2 && count($gdS->getMyActiveShips()) > 0);

        /* $gdS was loaded before updateSlotSurrendered() wrote the row, so mirror that write in
           memory. Not cosmetic: BaseShip::getTurnDeployed() returns 999 for a slot with
           `surrendered` set, and that single rule is what lifts the fleet out of every activation
           list, initiative sweep and end-of-phase loop for the remainder of this request. */
        foreach ($gdS->slots as $slot) {
            if ($slot->playerid == $userid) {
                $slot->surrendered = $gdS->turn;
            }
        }

        //May already be marked done - surrendering while waiting on opponents is now normal, and
        //a slot the previous advance() skipped forward must not be rolled backwards.
        if (!$gdS->hasAlreadySubmitted($userid)) {
            self::$dbManager->updatePlayerStatus($gdS->id, $userid, $gdS->phase, $gdS->turn);
        }

        self::$dbManager->setPlayerWaitingStatus($userid, $gdS->id, true);

        if ($handOverMovement) {
            self::handOverMovementActivation($gdS, $activeBefore);
        }
    }

    /* Self-heal for a Movement-phase activation stuck on ship(s) that getActiveships() no
       longer resolves - normally because their slot surrendered, but the hand-off above never
       ran. That hand-off is reachable ONLY from completeSurrender(), i.e. only when a surrender
       goes through submitTacGamedata(); a slot marked `surrendered` any other way (a direct DB
       edit fixing an unreachable player, a future admin "kick" action, anything that doesn't
       call completeSurrender()) leaves `activeship` pointing at ships that can never submit
       again, and the game hangs on Movement forever with no automatic recovery. Game 6132,
       2026-09-22: exactly this, fixed by hand with a one-off script - this is that fix made
       permanent.

       Called from getTacGamedata() on every ordinary gamedata reload, so a stuck game repairs
       itself the next time ANYONE loads it - no one-off script needed next time. Cheap and
       idempotent: one count() against ships already in memory, and a no-op whenever the
       activation still resolves to at least one real ship (the overwhelming majority of
       Movement-phase polls). Gated on status "ACTIVE" so a game that ended mid-phase (surrender
       that finished the game deliberately skips the hand-off - see $gameEnded above) is never
       woken back up. */
    private static function healStuckMovementActivation(TacGamedata $gamedata): void
    {
        if ($gamedata->status !== "ACTIVE") return;
        if (!($gamedata->getPhase() instanceof MovementGamePhase)) return;
        if ($gamedata->activeship === -1 || $gamedata->activeship === null) return;
        if (count($gamedata->getActiveships()) > 0) return;

        $staleIds = is_array($gamedata->activeship) ? $gamedata->activeship : [$gamedata->activeship];
        $staleShips = array_values(array_filter(array_map(
            fn($id) => $gamedata->getShipById($id),
            $staleIds
        )));

        if (empty($staleShips)) return; // ids resolve to no ship at all - nothing to hand off from

        self::handOverMovementActivation($gamedata, $staleShips);
    }

    /* Pass the Movement Phase activation on from a fleet that has just surrendered mid-phase.
       $activeBefore is the active ship list as it stood before that fleet was flagged.

       One hand-off is enough in both movement modes: the surrendered fleet now reads as
       undeployed, so neither path can hand the activation straight back to it. */
    private static function handOverMovementActivation(TacGamedata $gdS, array $activeBefore): void
    {
        $movementPhase = new MovementGamePhase();

        if (!$gdS->rules->hasRule("getNewActiveShip")) {
            //Classic movement: one ship at a time, in ship order. setNextActiveShip() skips
            //anything not deployed by this turn and advance()s the whole phase if nothing is left.
            $movementPhase->setNextActiveShip($gdS, self::$dbManager);
            return;
        }

        /* Simultaneous movement activates a whole initiative CATEGORY at a time. Anybody else in
           the current category simply carries on; only when the surrendered fleet WAS the whole
           category do we step down to the next one.

           $activeBefore is passed to getNewActiveShip rather than $gdS->getActiveships(), which is
           empty in exactly that case - and SimultaneousMovementRule::getNewActiveShip needs a
           non-empty list to know which category it is stepping down FROM (it throws otherwise).
           This is also why SimultaneousMovementRule::processMovement is not reused here. */
        $stillActive = array();
        foreach ($gdS->getActiveships() as $ship) {
            $stillActive[] = $ship->id;
        }

        if (count($stillActive) === 0) {
            $stillActive = $gdS->rules->callRule("getNewActiveShip", array($gdS, $activeBefore));
        }

        if (count($stillActive) > 0) {
            $gdS->setActiveship($stillActive);
            self::$dbManager->updateGamedata($gdS);
            self::$dbManager->setPlayersWaitingStatusInGame($gdS->id, true);
            $gdS->rules->callRule("setActiveShipPlayersNotWaiting", array($gdS, self::$dbManager));
        } else {
            $movementPhase->advance($gdS, self::$dbManager);
        }
    }

    /* //Old method that didn't skip if no deployed ships - DK 2/6/25
    public static function advanceGameState($playerid, $gameid){
        try{
            if (!self::$dbManager->checkIfPhaseReady($gameid))
                return;
		
            if (!self::$dbManager->getGameSubmitLock($gameid))
            {
                //Debug::log("Advance gamestate, Did not get lock. playerid: $playerid");
                return;
            }



            
            $starttime = time();
            
            //Debug("GAME: $gameid Starting to advance gamedata. playerid: $playerid");
            
            self::$dbManager->startTransaction();
		
            $gamedata = self::$dbManager->getTacGamedata($playerid, $gameid);

            SystemData::initSystemData($gamedata->turn, $gamedata->id);

            $phase = $gamedata->getPhase();

            if ($phase instanceof BuyingGamePhase){
                $phase->advance($gamedata, self::$dbManager);
                self::changeTurn($gamedata);
            } else if ($phase instanceof DeploymentGamePhase){
                $phase->advance($gamedata, self::$dbManager);
            } else if ($phase instanceof InitialOrdersGamePhase){
                $phase->advance($gamedata, self::$dbManager);
            }else if ($phase instanceof MovementGamePhase){
                $phase->advance($gamedata, self::$dbManager);
            }else if ($phase instanceof FireGamePhase){
                $phase->advance($gamedata, self::$dbManager);
                self::changeTurn($gamedata);
            }
            
            if (TacGamedata::$currentPhase > 0){
                foreach ($gamedata->ships as $ship){
                    foreach ($ship->systems as $system){
                        $system->onAdvancingGamedata($ship, $gamedata);
                    }
                }
                
                self::$dbManager->updateSystemData(SystemData::getAndPurgeAllSystemData());
            }
            self::$dbManager->endTransaction(false);
            self::$dbManager->releaseGameSubmitLock($gameid);
        }
        catch(\Throwable $e)
        {
            if (self::$dbManager !== null) self::$dbManager->endTransaction(true);
            self::$dbManager->releaseGameSubmitLock($gameid);
            throw $e;
        }
    }
*/

    public static function advanceGameState(?int $playerid, ?int $gameid): void{
        try{
           if (!self::$dbManager->checkIfPhaseReady($gameid))
                return;
            
            if (!self::$dbManager->getGameSubmitLock($gameid))
            {
                //Debug::log("Advance gamestate, Did not get lock. playerid: $playerid");
                return;
            }
           
            $starttime = time();
            
            //Debug("GAME: $gameid Starting to advance gamedata. playerid: $playerid");
            
            self::$dbManager->startTransaction();
		
            $gamedata = self::$dbManager->getTacGamedata($playerid, $gameid);

            SystemData::initSystemData($gamedata->turn, $gamedata->id);

            $phase = $gamedata->getPhase();
            if (!$gamedata->areDeployedShips()) {               
                while (!$gamedata->areDeployedShips() && $gamedata->status != "FINISHED") {
                    $phase = $gamedata->getPhase();

                    if ($phase instanceof BuyingGamePhase){
                        $phase->advance($gamedata, self::$dbManager);
                        self::changeTurn($gamedata);                                            
                    } else if ($phase instanceof DeploymentGamePhase){
                        $phase->advance($gamedata, self::$dbManager);
                    } else if ($phase instanceof InitialOrdersGamePhase){
                        $phase->advance($gamedata, self::$dbManager);
                    } else if ($phase instanceof MovementGamePhase){
                        $phase->advance($gamedata, self::$dbManager);
                    } else if ($phase instanceof PreFiringGamePhase){
                        $phase->advance($gamedata, self::$dbManager);                        
                    } else if ($phase instanceof FireGamePhase){
                        $phase->advance($gamedata, self::$dbManager);
                        self::changeTurn($gamedata);
                    }

                    $phase = $gamedata->getPhase();

                    if ($gamedata->turn > 200) break; //Safety break just in case.
                }
            } else {
                if ($phase instanceof BuyingGamePhase){
                    $phase->advance($gamedata, self::$dbManager);
                    self::changeTurn($gamedata);
                } else if ($phase instanceof DeploymentGamePhase){
                    $phase->advance($gamedata, self::$dbManager);
                } else if ($phase instanceof InitialOrdersGamePhase){
                    $phase->advance($gamedata, self::$dbManager);
                } else if ($phase instanceof MovementGamePhase){
                    $phase->advance($gamedata, self::$dbManager);
                } else if ($phase instanceof PreFiringGamePhase){
                    $phase->advance($gamedata, self::$dbManager);                     
                } else if ($phase instanceof FireGamePhase){
                    $phase->advance($gamedata, self::$dbManager);
                    self::changeTurn($gamedata);
                }
            }  
            //if (TacGamedata::$currentPhase > 0){
            //Keep original logic here for Turn 1, but then adjust to accommodate Deployment phases AFTER Turn 1
            if ($gamedata->turn == 1 && TacGamedata::$currentPhase > 0 || $gamedata->turn > 1 && TacGamedata::$currentPhase >= -1){            
                foreach ($gamedata->ships as $ship){
                    foreach ($ship->systems as $system){
                        $system->onAdvancingGamedata($ship, $gamedata);
                    }
                }
                
                self::$dbManager->updateSystemData(SystemData::getAndPurgeAllSystemData());
            }
            self::$dbManager->endTransaction(false);
            self::$dbManager->releaseGameSubmitLock($gameid);

            self::touchGame($gameid); // Ensure APCu knows about the advance

            // Discord turn notifications — strictly after commit. Catches all
            // phase/turn boundaries incl. the multi-phase while-loop above (the
            // ops replay collapses it to one ping per player with the final state).
            // $playerid is the poller whose request performed the advance — online
            // by definition, and excluded as the triggering user.
            if (class_exists('DiscordNotifier')) DiscordNotifier::flush(self::$dbManager, $gamedata, $playerid);
        }
        catch(\Throwable $e)
        {
            if (self::$dbManager !== null) self::$dbManager->endTransaction(true);
            if (self::$dbManager !== null) self::$dbManager->releaseGameSubmitLock($gameid);
            if (class_exists('DiscordNotifier')) DiscordNotifier::clear();   // rolled-back state must not ping
            throw $e;
        }
    }
  

    //New function called in Manager::getTacGamedata() to search for slots that skip Deployment on Turn 1 - DK July 2025
    public static function updateLateDeployments(?TacGamedata $gamedata): void{
        foreach($gamedata->slots as $slot){
            if($slot->depavailable > 1){
                //PLACEMENT turn, not arrival turn: reinforcements pick their entry hexes a turn
                //early (BaseShip::getTurnPlaced). So a slot arriving on turn 2 places during
                //Turn 1's Deployment phase alongside the main fleets and must NOT be skipped
                //here; only turn-3-and-later arrivals still sit Turn 1 out.
                $placeTurn = $gamedata->getMinTurnPlacedSlot($slot->slot, $slot->depavailable);
                if($placeTurn > 1){ //Bases and Terrain will need to deploy on Turn 1 still
                    //Set lastphase, and lastTurn for slot to intial phase on next turn.
                    self::$dbManager->updatePlayerSlotPhase($gamedata->id, $slot->playerid, $slot->slot, -1, 1);
                }
            }
        }
    }


    private static function changeTurn(TacGamedata $gamedata): void{

        $gamedata->setTurn( $gamedata->turn+1 );

        /* //Old method which only create Deployment Phases on Turn 1.
        if ($gamedata->turn === 1)
        {
            $gamedata->setPhase(-1);
        }else{
            $gamedata->setPhase(1);
        }
        */
        //Now we always try and make a Deployment Phase, but slots will be set to skip it in FireGamePhase if they are not are scheduled to deploy.
        $gamedata->setPhase(-1);

        $gamedata->setActiveship(-1);

        if (($gamedata->turn > 1 && $gamedata->isFinished()) || ($gamedata->status === "SURRENDERED")){
            $gamedata->status = "FINISHED";
        }
        else{
            $gamedata->status = "ACTIVE";
        }

        self::$dbManager->updateGamedata($gamedata);

       // if ($gamedata->turn > 1){
         //   self::checkRegen($gamedata);
        //}

        //Reload AFTER updateGamedata so the freshly-bumped turn/phase are
        //visible, and AFTER FireGamePhase has finished (which is the caller).
        //FireGamePhase advance operates on its own local $servergamedata, so
        //any ship spawned mid-phase (mines via missile.php, launched fighter
        //flights via Hangar::criticalPhaseEffects, etc.) is absent from the
        //outer $gamedata->ships. Reloading here ensures those spawned ships
        //get an iniative entry written for the new turn — otherwise they
        //load with the default "N/A" iniative next turn and the
        //SimultaneousMovementRule can't match them to any category, leaving
        //them visible in OOB but unselectable in the Movement Phase.
        $servergamedata = self::$dbManager->getTacGamedata($gamedata->forPlayer, $gamedata->id);

        /* DRIFTING ASTEROIDS AND METEOR SWARMS (TerrainDriftRule) - "at the start of each turn", so first of all: the
           turn's Deployment phase and Initial Orders see every field where it has drifted to, and the wave below walks
           out of its doorway after it moved. One rule lookup in every game without it. */
        TerrainDrift::resolve($servergamedata, self::$dbManager);

        /* HYPERSPACE_IMPROVEMENTS_PLAN.md STAGE H6c - THE WAVE WALKS OUT OF ITS DOORWAY HERE, with no
           DEPLOYMENT: REINFORCEMENTS phase to do it in. HERE rather than at the end of FireGamePhase::
           advance (where the plan first put it) because this load is the one the retired phase used to
           act on: turn N+1, phase -1, arrivals stamped - so the deploy rows, the hangar docks and their
           notes come out exactly as the phase wrote them, and every "is it placing this turn" gate the
           dock path asks answers yes without a special case. BEFORE generateIniative, so a wave that
           chose a speed rolls on it (the old -50 for speed 0 no longer applies to it). */
        JumpEngine::placeArrivingReinforcements($servergamedata, self::$dbManager);

        self::generateIniative($servergamedata);

        foreach ($servergamedata->ships as $key=>$ship){
            $movement = Movement::setPreturnMovementStatusForShip($ship, $servergamedata->turn, $servergamedata);
            self::$dbManager->submitMovement($servergamedata->id, $ship->id, $servergamedata->turn, $movement, true);
        }
    }

    private static function generateIniative(TacGamedata $gamedata): void{
        if ($gamedata->rules->hasRule("generateIniative")) {
            $gamedata->rules->callRule("generateIniative", $gamedata);
        } else {
            foreach ($gamedata->ships as $key=>$ship){
                $mod =  $ship->getCommonIniModifiers( $gamedata );
                $iniBonus =  $ship->getInitiativebonus($gamedata);
                $ship->iniative = Officers::initiativeRoll($ship) + $iniBonus + $mod; //the d100 - twice for an Expert Anticipator's ship
            }
	    /*Initiative ties are displayed wrongly in the interface due to changes intended for simultaneous movement.
	    	to prevent this from happening, forcefully break ties here - sort ships appropriately and make their Ini different by adding appropriate value
	    	side effect would be that displayed Ini rolled would be wrong (possibly even out of bounds), but then absolute Ini has little meaning in game - and relative one will be correct 
	    */
	    $gamedata->doSortShips(); //make sure they're in proper order
            $addIni = 0;
	    $prevIni = null;
	    foreach ($gamedata->ships as $key=>$ship){
		    if(($prevIni !== null) && ($ship->iniative > $prevIni)){ //ship initiative is greater than previous even without modifier - modifier no longer needed, reset
			$addIni = 0;    
		    }
		    $ship->iniative += $addIni;
		    if ($ship->iniative == $prevIni){ //actual tie! increase Ini of tied unit (and all further ones) by 1
			$ship->iniative++;	
			$addIni++;
		    }
		    $prevIni = $ship->iniative;
            }
		
        }
	    
        self::$dbManager->submitIniative($gamedata->id, $gamedata->turn, $gamedata->ships);
    }
    
    /* $gameid: the ships posted are that game's, so its variant ships are rebuilt as the version stored
       for them (SHIP_VARIANTS_PLAN.md step 4), whatever the post says. While the game is in its lobby a
       posted ship may also NAME a variant version (variantVersionId): a purchase, built as that version
       only if $buyerId may buy it (buyableVariantVersion), else the whole post is refused. */
    private static function getShipsFromJSON(string $json, ?int $gameid = null, ?int $buyerId = null): array {

        // Defensive: if input is already an array, skip json_decode
        if (is_array($json)) {
            $array = $json;
        } else {
            $array = json_decode($json, true);
        }

        //The per-ship body lives in ShipPayload, so a browser POST, the CPU opponent and any
        //server-made fleet all build their ships with the same code (TACTICAL_AI_PLAN.md 3.2).
        $variants = ($gameid !== null) ? self::$dbManager->getShipVariantVersionsByShip($gameid) : array();
        if ($gameid !== null && $buyerId !== null && is_array($array)) {
            $game = null;
            foreach ($array as $value) {
                if (!is_array($value) || empty($value['variantVersionId']) || isset($variants[(string)($value['id'] ?? '')])) continue;
                $game = $game ?? self::$dbManager->getGameRowLight($gameid);
                if (!$game || $game['status'] !== 'LOBBY') continue; //a claim outside the lobby is no purchase: ignored
                $variants[(string)($value['id'] ?? '')] = self::buyableVariantVersion($game, (int)$buyerId, $value['variantVersionId'], $value['phpclass'] ?? null);
            }
        }
        return ShipPayload::buildShips($array, $variants);
    }

    /* The ship variant data a game's page needs (shipVariants.php), as blueprint files the client merges
       (gamedata.mergeStaticShips), keyed ShipVariantStore::blueprintKey:
         buyable: { POOL: {...} }  - what $playerId may buy in this game (their own and the creator's latest
                                     versions, not deleted or broken); only while the game is in its lobby
         inGame:  { faction: {...} } - every version the game's ships were bought as, filed under the base
                                     class's faction, so the game's ships find their data */
    /** The database manager, for command-line scripts (scripts/shipvariants/checkShipVariants.php). */
    public static function getDbManagerForScripts()
    {
        self::initDBManager();
        return self::$dbManager;
    }

    /** Whether a player may make ship variants (the ship editor shows its Ship variant panel). */
    public static function canMakeVariants($playerId)
    {
        self::initDBManager();
        return (new ShipVariantStore(self::$dbManager))->canMakeVariants((int)$playerId);
    }

    /** The ship editor's ship variant requests (shipVariantEdit.php): ShipVariantStore::editorRequest. */
    public static function shipVariantEditorRequest($playerId, $input)
    {
        self::initDBManager();
        return (new ShipVariantStore(self::$dbManager))->editorRequest($playerId, $input);
    }

    public static function getShipVariantBlueprints($gameid, $playerId)
    {
        self::initDBManager();
        $db = self::$dbManager;
        $game = $db->getGameRowLight($gameid);
        if (!$game) throw new Exception("No such game.");
        $out = array('pool' => ShipVariantStore::POOL, 'buyable' => array(ShipVariantStore::POOL => array()), 'inGame' => array());

        $names = function ($ids) use ($db) { return $db->getPlayerNames($ids); };
        if ($game['status'] === 'LOBBY') {
            $variants = $db->getShipVariantsOwnedBy((int)$playerId);
            if ((int)$game['creator'] !== (int)$playerId) $variants = array_merge($variants, $db->getShipVariantsOwnedBy((int)$game['creator']));
            $variants = array_filter($variants, function ($v) { return $v['latest_version_id'] !== null && $v['broken'] === null; });
            $versions = $db->getShipVariantVersions(array_map(function ($v) { return $v['latest_version_id']; }, $variants));
            $owners = $names(array_map(function ($v) { return $v['owner_id']; }, $variants));
            foreach ($variants as $v) {
                $version = $versions[$v['latest_version_id']] ?? null;
                if ($version === null) continue;
                try {
                    $out['buyable'][ShipVariantStore::POOL][ShipVariantStore::blueprintKey($v['base_class'], $version['id'])]
                        = ShipVariantStore::blueprint($version, $v, $owners[$v['owner_id']] ?? '', ShipVariantStore::POOL);
                } catch (ShipVariantException $e) {
                    continue; //no longer builds (its base class changed): not offered
                }
            }
        }

        $versions = $db->getShipVariantVersionsForGame($gameid);
        $owners = $names(array_map(function ($v) { return $v['owner_id']; }, $versions));
        foreach ($versions as $version) {
            $variant = $db->getShipVariant($version['variant_id']);
            $faction = (new $variant['base_class'](0, 0, '', 0))->faction;
            $out['inGame'][$faction][ShipVariantStore::blueprintKey($variant['base_class'], $version['id'])]
                = ShipVariantStore::blueprint($version, $variant, $owners[$version['owner_id']] ?? '', $faction);
        }
        return $out;
    }

    /* SHIP_VARIANTS_PLAN.md step 4: in a game, a player may buy the LATEST version of a variant they own
       or the game's creator owns, if it is not deleted or broken. Returns the version, or throws the
       player's message. (A saved fleet holding an older version lands here too, and is refused here.) */
    public static function buyableVariantVersion(array $game, $buyerId, $versionId, $phpclass)
    {
        $versionId = (int)$versionId;
        $version = self::$dbManager->getShipVariantVersions(array($versionId))[$versionId] ?? null;
        $variant = $version ? self::$dbManager->getShipVariant($version['variant_id']) : null;
        if (!$variant || $variant['deleted'] || !in_array($variant['owner_id'], array((int)$buyerId, (int)$game['creator']), true))
            throw new Exception("Ship variant version $versionId is not available in this game.");
        if ($variant['latest_version_id'] !== $versionId)
            throw new Exception("\"{$variant['name']}\" has been changed since this version: buy it again from the Ship Variants list.");
        if ($variant['broken'] !== null)
            throw new Exception("\"{$variant['name']}\" cannot be bought: {$variant['broken']}");
        if ($variant['base_class'] !== $phpclass)
            throw new Exception("Ship variant version $versionId is not a variant of " . (string)$phpclass . ".");
        return $version;
    }
  
    public static function insertIndividualNote(IndividualNote $note): void{                
		self::$dbManager->insertIndividualNote($note);
    }  
    
    public static function insertSystemData(array $data): void {
        self::$dbManager->insertSystemData($data);
    }
    
    public static function insertSingleMovement(?int $gameid, ?int $shipid, MovementOrder $movement): void{                
		self::$dbManager->insertMovement($gameid, $shipid, $movement);
    }        

    public static function replacePrefireMovement(?int $gameid, ?int $shipid, int|float|null $turn, string $oldValue, MovementOrder $movement): void{
		self::$dbManager->replacePrefireMovement($gameid, $shipid, $turn, $oldValue, $movement);
    }
    
    public static function insertSingleFiringOrder(TacGamedata $gamedata, FireOrder $fireOrder): int
    {
		return self::$dbManager->submitSingleFireorder($gamedata->id, $fireOrder);

    }
    
    /* saveShipCustomization.php: a ship's owner, game and class (null: no such ship), and its customization stored. */
    public static function getShipOwnership(int $shipid){
        self::initDBManager();
        return self::$dbManager->getShipOwnership($shipid);
    }

    public static function submitShipCustomization(int $gameid, int $shipid, string|false|null $json): void{
        self::initDBManager();
        self::$dbManager->submitShipCustomization($gameid, $shipid, $json);
        self::touchGame($gameid); //the game's cached JSON is stale now
    }

    public static function insertSingleShip(TacGamedata $gamedata, ?BaseShip $ship, ?int $userid): int{
		//submitShip returns LAST_INSERT_ID() via mysqli_fetch_object, which yields a
		//STRING. TacGamedata::getShipById compares $ship->id === $id with STRICT ===,
		//so a string id on a freshly-spawned ship fails that lookup for the rest of the
		//same advance (e.g. a Fighter Bomb flight spawned in fireWeapons is then unfindable
		//in setCriticals, so syncIntegratedStructureCoupling mistakes it for a combat loss
		//and shaves carrier structure). Cast to int so the in-memory id matches.
		$id = (int)self::$dbManager->submitShip($gamedata->id, $ship, $userid);
		$ship->id = $id;
		$gamedata->ships[$id] = $ship;
		return $id;
    }
    
    public static function insertSingleEnhancement(TacGamedata $gameData, $id, $enhID, int $enhNo, string $enhName): void{
		self::$dbManager->submitEnhancement($gameData->id, $id, $enhID, $enhNo, $enhName);
    }

    public static function insertSingleFlightSize(?int $gameid, int $shipid, $flightSize): void{
		self::$dbManager->submitFlightSize($gameid, $shipid, $flightSize);
    }

    //Hangar Ops Stage 21.5: persist a reduced enhancement cost on an existing
    //ship row (partial-launch remnant gives up its launched share). Mutate
    //$ship->pointCostEnh in memory alongside this so the current request agrees.
    public static function insertSingleEnhValue($shipid, $enhValue): void{
		self::$dbManager->submitEnhValue($shipid, (int)$enhValue);
    }
                 

    //Used by Pakmara Plasma Web to retrieve fire orders in workflow and get most recent id etc
    public static function retrieveFiringOrdersForWeapon(TacGamedata $gamedata, $shooterid, ?int $weaponid)
    {	
		$fireOrders = self::$dbManager->getFireOrdersForWeapon($gamedata->id, $shooterid, $weaponid, $gamedata->turn);	
		return $fireOrders;
    }    

    //Used by systems that boost outside of Initial Orders to prevent duplication of power entries. Not used by anything at the moment since Torvalus Shading Field got changed to Notes
    public static function removePowerEntriesForTurn($gameid, $shipid, $systemid, $turn): void{              
		self::$dbManager->removePowerEntriesForTurn($gameid, $shipid, $systemid, $turn);	
    }

    public static function getLadderStandings()
    {
        self::initDBManager();
        return self::$dbManager->getLadderStandings();
    }

    public static function registerLadderPlayer(int $playerid)
    {
        self::initDBManager();
        return self::$dbManager->registerLadderPlayer($playerid);
    }

    public static function removeLadderPlayer(int $playerid)
    {
        self::initDBManager();
        return self::$dbManager->removeLadderPlayer($playerid);
    }

    public static function isLadderPlayer(int $playerid)
    {
        self::initDBManager();
        return self::$dbManager->isLadderPlayer($playerid);
    }


    public static function getLadderHistory(int $playerid)
    {
        self::initDBManager();
        return self::$dbManager->getLadderHistory($playerid);
    }

}
