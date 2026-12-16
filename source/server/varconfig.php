<?php
// On a server: the instance's own config, kept next to the instance's folder and never deployed -
// /www/varconfig.testInstance.php for /www/testInstance (later /www/varconfig.game.php for /www/game).
// When it exists it replaces everything below. Plain require, not _once: a file that loads this one
// inside a function needs the variables set again in its own scope. (Docker does not use this file:
// its image links source/server/varconfig.php to docker/php/varconfig.php.)
$fvInstanceConfig = dirname(__DIR__, 3) . '/varconfig.' . basename(dirname(__DIR__, 2)) . '.php';
if (@is_file($fvInstanceConfig)) {
    require $fvInstanceConfig;
    return;
}

// No instance file (a local checkout, the CI build): the defaults below.
//original configuration
$database_name='B5CGM';
$database_user='aatu';
$database_password='Kiiski';
$database_host = 'localhost';
$secret_phrase='molecular pulsar';

// Discord turn notifications (see TURN_NOTIFICATIONS_PLAN.md / DiscordNotifier.php).
// Both empty = feature disabled entirely — the local Docker, replay harness and
// testInstance stay inert by default. Set the real bot token ONLY in the live
// varconfig: it is a full bot credential — treat like the DB password, never
// commit it to the public repo (Reset Token in the Discord dev portal if it leaks).
$discord_bot_token = '';                          // primary transport: bot DMs
$discord_webhook_url = '';                        // optional fallback: #turn-pings mention when a DM fails
$game_base_url = 'https://fieryvoid.eu/game/';    // used to build game links in pings
$discord_notify_idle_secs = 300;                  // don't ping players seen polling within this window

// Maintenance-tool key (MaintenanceGate.php). Guards the web-runnable generators and the
// image optimiser, which are plain URLs that anyone could otherwise trigger. EMPTY here on
// purpose — like $discord_bot_token above, the real value is set only in the varconfig that
// lives on each server and is never committed to the public repo. Empty means the tools
// refuse to run over HTTP (CLI is always allowed, so fvbuild.ps1 and docker exec are
// unaffected); the refusal page tells you what to add. Use a long random string and append
// it as ?key=... when you open the tool.
$maintenance_key = '';

// Feature flags (Features.php). A part-built feature is reachable only where its flag is true;
// ABSENT OR FALSE = OFF, so the live server stays dark unless a flag is set in ITS varconfig.
//   cpuOpponent - CPU-controlled slots (TACTICAL_AI_PLAN.md section 2).
//   autoDeploy  - the Auto-Deploy button of the Deployment phase (TACTICAL_AI_PLAN.md section 5.2).
// $feature_beta_testers lists player ids who get a feature while its flag is otherwise off.
$feature_flags = array(
    //'cpuOpponent' => true,
    'autoDeploy' => true,
);
$feature_beta_testers = array(
    //'cpuOpponent' => array(1, 2),
);

// APCu debug logging toggle. When true, the gamedata cache paths error_log()
// their hits/misses/fast-poll exits/touches so you can watch APCu working
// (see Manager::apcuLog()). Leave FALSE normally — at true it logs on EVERY poll
// for EVERY active player and bloats the error log fast. Flip to true on the
// local Docker or test server only while actively investigating, then back.
// Validated working 2026-06-13 on the live test server (see arch_gamedata_polling_cache memory).
//if (!defined('FV_APCU_DEBUG')) define('FV_APCU_DEBUG', false);

//Marcin - new public server (fieryvoid.eu/game/) configuration
/*
$database_name='u253336_b5cgm';
$database_user='u253336_admin';
$database_password='Kiiski!php8';
$database_host ='sql-005.webh.cloud';
$secret_phrase='molecular pulsar'; 
*/

//Marcin - new test server (fieryvoid.eu/testInstance/) configuration
/*
$database_name='u253336_b5cgm_test';
$database_user='u253336_admin';
$database_password='Kiiski!php8';
$database_host ='sql-005.webh.cloud';
$secret_phrase='molecular pulsar'; 
*/
?>
