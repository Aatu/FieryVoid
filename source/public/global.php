<?php
/* ⛔ SECURITY (2026-12-03, ERROR_DISCLOSURE_PLAN.md Task 2) - ERRORS NEVER REACH THE BROWSER, WHATEVER THE HOST SAYS.
   Set in code, first thing, because PHP's built-in default for display_errors is ON: a host without a production
   php.ini (or a page that runs before one is read) would print every warning and fatal - file paths included - into
   the response. Everything still goes to the log. Errors that slip past the handlers below (a fatal, an out-of-memory)
   now produce an empty 500 instead of "Fatal error: ... in /home/.../file.php on line N". */
ini_set('display_errors', '0');
ini_set('display_startup_errors', '0');
ini_set('log_errors', '1');

// Universal Compression Hook
include_once __DIR__ . '/compression_helper.php';
if (PHP_SAPI !== 'cli' && !headers_sent()) {
    ob_start();
    register_shutdown_function('fv_compress_output');
}

error_reporting(E_ALL);
require_once dirname(__DIR__) . '/autoload.php';
require_once dirname(__DIR__) . '/server/lib/AssetLoader.php';

/* An exception nobody caught: log it, answer 500 with the log id only - never the message or the trace (which name
   server paths). The old version printed both whenever ini_get('display_errors') was truthy, and ini_get returns the
   raw string, so "stderr", or "Off" set through php_value, counted as ON. AJAX callers get JSON in the shape the
   endpoints' own catch blocks use, so the client's error dialog can still show the log id (confirm.js). */
set_exception_handler(function ($e) {
    $logid = Debug::error($e);
    $text = Debug::serverErrorText($logid);
    $ajax = (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') === 'XMLHttpRequest')
        || stripos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false;
    if (!headers_sent()) {
        http_response_code(500);
        if ($ajax) header('Content-Type: application/json; charset=utf-8');
    }
    echo $ajax ? json_encode(array('error' => $text, 'logid' => $logid)) : $text;
});

set_error_handler(function ($errno, $errstr, $file, $line) {
    if (!(error_reporting() & $errno)) {
        return;
    }
    throw new ErrorException($errstr, $errno, 0, $file, $line);
});



// Prevent PHP from sending legacy 1981 headers if a session starts
session_cache_limiter(''); 
session_start();

require_once dirname(__DIR__) . '/server/server_load_guard.php'; // <--- add this line
require_once dirname(__DIR__) . '/server/varconfig.php';
?>
