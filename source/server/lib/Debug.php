<?php

class Debug
{
    /**
     * Per-request memo of exceptions already logged, mapping the exception object to
     * the log id it was given.
     *
     * WHY THIS EXISTS
     * ---------------
     * The *Manager classes latch a failed database connect and rethrow the identical
     * exception object for every later call in the same request (see
     * Manager::initDBManager). chatdata.php calls into ChatManager once per requested
     * chat -- up to 8 -- so without this, one dead-database poll writes up to eight
     * copies of the same trace, each with the full REQUEST and SESSION context, to
     * fieryvoid.log. That is disk I/O amplification at exactly the moment the server
     * is already in trouble.
     *
     * Deduping here rather than at the ~25 individual catch sites keeps the change in
     * one place, and every caller still gets a usable log id back -- the same one, so
     * the several error responses a client receives all point at the single logged
     * frame instead of at seven redundant ones.
     *
     * Keyed on object identity, so two genuinely separate failures that happen to
     * carry the same message are still logged separately. A PHP static, so it dies
     * with the request, like the latch it serves.
     */
    private static $loggedExceptions = null;

    public static function log(string $msg): string
    {
        return self::doLog($msg);
    }

    /**
     * Log an exception or error
     * @param Throwable|Exception $e
     */
    public static function error(Throwable $e): string
    {
        if (!$e instanceof Throwable && !$e instanceof Exception) {
            return self::log("Debug::error called with non-exception: " . var_export($e, true));
        }

        if (self::$loggedExceptions === null) {
            self::$loggedExceptions = new SplObjectStorage();
        }

        // offsetExists/offsetGet rather than contains()/[] — contains() is deprecated as
        // of PHP 8.5, and the array syntax on an object key trips static analysers.
        if (self::$loggedExceptions->offsetExists($e)) {
            return self::$loggedExceptions->offsetGet($e);
        }

        $msg = "\nEXCEPTION: " . get_class($e);
        $msg .= "\nMESSAGE: " .$e->getMessage();
        $msg .= "\nCODE: " . $e->getCode();
        $msg .= "\nFILE: " . $e->getFile() . " (" . $e->getLine() . ")";
        $msg .= "\nTRACE: " . $e->getTraceAsString();

        // Walk the cause chain. Without this, wrapping an exception to give it a stable
        // code — as ChatManager/Manager/HelpManager do to restore DBManager's code 300
        // "database unreachable" marker — would replace the only record of what actually
        // went wrong with a generic label. The wrapper carries the code; the chain
        // carries the diagnosis, e.g. the real "(HY000/1040): Too many connections".
        // Bounded, because a cyclic or absurdly deep chain must not be able to fill a log.
        $previous = $e->getPrevious();
        for ($depth = 1; $previous !== null && $depth <= 5; $depth++) {
            $msg .= "\nCAUSED BY [$depth]: " . get_class($previous) . ": " . $previous->getMessage()
                 .  " @ " . $previous->getFile() . " (" . $previous->getLine() . ")";
            $previous = $previous->getPrevious();
        }

        $logid = self::doLog($msg);
        self::$loggedExceptions->attach($e, $logid);

        return $logid;
    }

    /**
     * The error text to send a BROWSER for an exception: getMessage(), unless the exception
     * came out of the database layer or out of PHP itself - then a fixed message carrying the log id.
     *
     * ⛔ USE THIS, NOT getMessage(), AT EVERY CATCH SITE WHOSE TEXT REACHES A CLIENT.
     *
     * WHY (2026-11-30): a reported SQL injection in DBManager::submitEW showed that raw
     * MariaDB error text is an attack channel, not just untidy. With extractvalue() or
     * updatexml() an attacker makes MariaDB copy the result of ANY SELECT into its error
     * message, and every catch site that echoed getMessage() handed that straight back.
     * Nothing is lost for debugging: the full message, the SQL and the cause chain still go
     * to fieryvoid.log through self::error(), and the log id in the text finds the entry.
     *
     * What counts as a database error here:
     *  - mysqli_sql_exception (mysqli in STRICT report mode);
     *  - the usual in-request form: an ErrorException made from a mysqli WARNING by a
     *    set_error_handler (global.php, Manager.php, ChatManager.php, HelpManager.php).
     *    DBManager.php runs mysqli_report(MYSQLI_REPORT_ERROR), so the handler throws from
     *    INSIDE the mysqli call, and PHP prefixes the text with the function name -
     *    "mysqli_query(): ...", "mysqli::prepare(): ...", "mysqli_stmt::execute(): ...";
     *  - DBManager's own exceptions, which all start "DBManager:" (the no-handler path - CLI,
     *    or a masked warning - where DBManager appends the SQL itself).
     *
     * ⚠️ Only the TOP exception is tested, on purpose. The code-300 "Database unavailable"
     * wrappers (Manager::asUnavailable and its ChatManager/HelpManager twins) carry a fixed,
     * safe message with the raw driver error as their PREVIOUS; walking the chain would
     * replace that marker. The code is never touched - callers send getCode() themselves.
     *
     * 2026-12-03 (ERROR_DISCLOSURE_PLAN.md Task 4): PHP-INTERNAL errors are masked too - see
     * isInternalError(). Their text is PHP talking about the server ("include(/home/...):
     * Failed to open stream", "Cannot assign string to property BaseShip::$id"), never a game
     * rule. A game rule is a plain `throw new Exception('...')`, and that text still reaches
     * the player verbatim.
     */
    public static function clientMessage(Exception $e): string
    {
        // Both branches memoise in error(): this is the id the catch site already logged under, if it did.
        if (self::isDatabaseError($e)) {
            $logid = self::error($e);
            return "A database error occurred on the server (log id $logid).";
        }

        if (self::isInternalError($e)) {
            return self::serverErrorText(self::error($e));
        }

        return $e->getMessage();
    }

    /** See clientMessage(). PHP talking, not the game: an ErrorException (a warning or notice that the
        set_error_handler in global.php / Manager.php / ChatManager.php / HelpManager.php turned into an
        exception - nothing else in the codebase makes one) or an Error (TypeError, ArgumentCountError,
        DivisionByZeroError, ...). Asked AFTER isDatabaseError, so a mysqli warning keeps its own wording. */
    public static function isInternalError(Exception $e): bool
    {
        return $e instanceof ErrorException || $e instanceof Error;
    }

    /** The ONE wording a player sees for a server error that is not a game rule (ERROR_DISCLOSURE_PLAN.md):
        global.php's exception handler and clientMessage() both use it. */
    public static function serverErrorText(string $logid): string
    {
        return "A server error occurred (log id $logid).";
    }

    /** The request as the log may keep it (ERROR_DISCLOSURE_PLAN.md Task 5): every key containing "pass", any case,
        at any depth - pass, passold, passnew, passnew2, password, gamePassword - becomes '[redacted]'. A login or
        password change that throws used to write the password to fieryvoid.log in clear. */
    public static function redactRequest(array $request): array
    {
        $out = array();
        foreach ($request as $key => $value) {
            if (is_string($key) && stripos($key, 'pass') !== false) {
                $out[$key] = '[redacted]';
            } else {
                $out[$key] = is_array($value) ? self::redactRequest($value) : $value;
            }
        }
        return $out;
    }

    /** See clientMessage(). */
    public static function isDatabaseError(Exception $e): bool
    {
        if ($e instanceof mysqli_sql_exception) {
            return true;
        }

        $msg = (string)$e->getMessage();

        return stripos($msg, 'mysqli') === 0 || strpos($msg, 'DBManager:') === 0;
    }

    private static function doLog(string $msg): ?string
    {
        try {
            $date = date('Y-m-d H:i:s');
            $UID = uniqid();
            
            // Gather context
            $method = $_SERVER['REQUEST_METHOD'] ?? 'CLI';
            $uri = $_SERVER['REQUEST_URI'] ?? 'N/A';
            $ip = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';
            
            $context = "\n--- CONTEXT ---";
            $context .= "\nMETHOD: $method";
            $context .= "\nURI: $uri";
            $context .= "\nIP: $ip";
            
            if (!empty($_REQUEST)) {
                $context .= "\nREQUEST: " . json_encode(self::redactRequest($_REQUEST), JSON_PARTIAL_OUTPUT_ON_ERROR);
            }
            
            if (isset($_SESSION) && !empty($_SESSION)) {
                $context .= "\nSESSION: " . json_encode($_SESSION, JSON_PARTIAL_OUTPUT_ON_ERROR);
            }
            $context .= "\n------------\n";

            $fullMsg = "[$UID][$date] $msg$context\n";
            
            // 1. Output to System Log (Docker captures this)
            // We use a more concise format for the console to keep it readable
            $consoleMsg = "FV_DEBUG: [$UID] " . str_replace(array("\n", "\r"), " ", $msg);
            @error_log($consoleMsg);

            // 2. Output to Project Log File (Full context)
            $logDir = dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'logs';
            if (!is_dir($logDir)) {
                @mkdir($logDir, 0777, true);
            }
            
            $logFile = $logDir . DIRECTORY_SEPARATOR . 'fieryvoid.log';
            
            if (is_writable($logDir) || (!file_exists($logFile) && is_writable($logDir)) || (file_exists($logFile) && is_writable($logFile))) {
                @file_put_contents($logFile, $fullMsg, FILE_APPEND);
            }
            
            return $UID;
        } catch (Throwable $t) {
            @error_log("Debug::doLog fatal failure: " . $t->getMessage());
            return "LOG_ERROR";
        }
    return null; }
}