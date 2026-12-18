<?php
/* Loads the server code as a request would (global.php without the session and the output handlers) and builds
   DBManagers over a given connection. Shared by step.php and record.php. */
error_reporting(E_ALL);
ini_set('display_errors', 'stderr');

/* The server code under test: this checkout, or (FV_SNAPSHOT_ROOT) another tree with the same source/ layout, e.g. the
   pre-typing copy tools/strict-types/base.sh extracts, to record or cross-check snapshots against the original code.
   The fixtures stay in this checkout's tests/. */
define('SNAPSHOT_ROOT', getenv('FV_SNAPSHOT_ROOT') ?: dirname(__DIR__, 3));
require_once SNAPSHOT_ROOT . '/source/autoload.php';
require_once SNAPSHOT_ROOT . '/source/server/lib/AssetLoader.php';
require_once SNAPSHOT_ROOT . '/source/server/varconfig.php';
require_once __DIR__ . '/Tape.php';

class_exists('Manager'); //loads Manager.php now: it requires varconfig.php and sets the error handler that turns warnings into exceptions

//never a Discord message from a test, whatever varconfig.php holds
$GLOBALS['discord_bot_token'] = '';
$GLOBALS['discord_webhook_url'] = '';

/* A DBManager over $connection (a mysqli or a TapeConnection), without its constructor (which connects). */
function snapshotDBManager($connection)
{
    $ref = new ReflectionClass('DBManager');
    $db = $ref->newInstanceWithoutConstructor();
    $prop = $ref->getProperty('connection');
    $prop->setValue($db, $connection);
    return $db;
}

/* Record mode only: the local Docker MySQL, by this checkout's Docker config (source/server/varconfig.php is a checkout's default;
   a FV_SNAPSHOT_ROOT tree such as tools/strict-types/base holds only source/). */
function snapshotRealConnection()
{
    require dirname(__DIR__, 3) . '/docker/php/varconfig.php';
    $real = new mysqli($database_host ?? 'mariadb', $database_user, $database_password, $database_name, 3306);
    $real->set_charset('utf8');
    return $real;
}

/* All the dice of one step come from the seeded Mersenne Twister (see Dice::$seeded). */
function snapshotSeed($seed)
{
    mt_srand((int)$seed);
    Dice::$seeded = true;
}

function snapshotGameDir($name)
{
    return __DIR__ . '/games/' . $name;
}

function snapshotReadJson($file)
{
    $text = file_get_contents($file);
    if (substr($file, -3) === '.gz') $text = gzdecode($text);
    return json_decode($text, true, 4096, JSON_THROW_ON_ERROR | JSON_BIGINT_AS_STRING);
}

function snapshotWriteJson($file, $data, $pretty = true)
{
    $flags = JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRESERVE_ZERO_FRACTION | JSON_THROW_ON_ERROR;
    if ($pretty) $flags |= JSON_PRETTY_PRINT;
    $text = json_encode($data, $flags) . "\n";
    if (substr($file, -3) === '.gz') $text = gzencode($text, 9);
    if (!is_dir(dirname($file))) mkdir(dirname($file), 0777, true);
    file_put_contents($file, $text);
}

/* Stable form of a reply: decoded, object keys sorted, the poll timestamp dropped. */
function snapshotNormalise($value)
{
    if (is_array($value)) {
        $isList = array_is_list($value);
        $out = [];
        foreach ($value as $k => $v) {
            if ($k === 'last_update') continue;
            $out[$k] = snapshotNormalise($v);
        }
        if (!$isList) ksort($out, SORT_STRING);
        return $out;
    }
    return $value;
}
