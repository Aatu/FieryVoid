<?php
$fv_start_timer = microtime(true);
require_once 'global.php'; // ✅ Critical dependency
session_write_close(); // Prevent Session Locking (Spam Refresh Protection)

// Never let the browser cache this HTML document. It carries a player-specific,
// point-in-time gamedata snapshot inlined into the page (gamedata.parseServerData
// below). global.php calls session_cache_limiter('') which strips PHP's default
// no-cache headers, so without this the browser is free to disk-cache the page
// and replay a STALE copy on session restore (reopening tabs after a browser or
// computer restart) — with no server round-trip and no pageshow.persisted signal
// to trigger a client re-fetch. no-store forces a fresh fetch every time.
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

	$gameid = 1;
	$thisplayer = -1;

	if (isset($_GET["gameid"])){
		$gameid = $_GET["gameid"];
	}else{
		//header('Location: games.php');
	}
	
	if (isset($_SESSION["user"])){
		$thisplayer = $_SESSION["user"];
	}

	// Legacy or TypeScript client (.claude/skills/ts-port/SKILL.md). Decided before any output: it may set a cookie.
	require_once dirname(__DIR__) . '/server/lib/ClientSelector.php';
	$useTsClient = ClientSelector::useTsClient($thisplayer);

	$t1 = microtime(true);
	$serverdataJSON = Manager::getTacGamedataJSON($gameid, $thisplayer, null, 0, -1, true);
    $time_getTacGamedataJSON = microtime(true) - $t1;
    $error = 'null';
    $serverdata = null;

    // Check if result is valid JSON or Error
    $decoded = json_decode($serverdataJSON);
    
    if (isset($decoded->error)) {
        $error = $serverdataJSON; // It's an error object in JSON format
        $serverdataJSON = '{}';
    } elseif (isset($decoded->status) && $decoded->status == 'GENERATING') {
        // STAMPEDE PROTECTION
        echo '<html><head><meta http-equiv="refresh" content="1"></head>
        <body style="background:#000; color:red; display:flex; justify-content:center; align-items:center; height:100vh; font-family:sans-serif; font-size:24px;">
        Loading game data...
        </body></html>';
        exit;
    } else {
        $serverdata = $decoded; // Valid game data
    }

    /* Save Orders (SAVE_ORDERS_PLAN.md §1.6): the player's parked draft for THIS turn and phase,
       inlined below as window.fvSavedOrders and applied once by client/savedOrders.js after the
       phase strategy activates. Only for a logged-in player who still has orders to give in a
       phase that can be saved - anyone else gets null without a query.
       getSavedOrdersJSON never throws (trap T6): a missing table or a corrupt row costs the
       player their draft, never this page. */
    $savedOrdersJSON = 'null';
    if ($serverdata !== null && $thisplayer > 0 && isset($serverdata->id, $serverdata->turn, $serverdata->phase)
        && empty($serverdata->waiting) && ($serverdata->status ?? '') === 'ACTIVE'
        && in_array((int)$serverdata->phase, array(-1, 1, 2, 5, 3), true)) {
        $savedOrdersJSON = Manager::getSavedOrdersJSON($serverdata->id, $thisplayer, $serverdata->turn, $serverdata->phase);
    }

    /* Live sweeping (MINE_DETECTION_PLAN.md §1.4.6): the hexes this player's units have already
       swept this turn, and the plotted rows that reach them - inlined as window.fvMineSweep and put
       back, locked, by client/mineSweep.js when Movement activates, so a reload mid-move cannot
       take a swept step back. Same gate as the draft above, Movement only. Never throws. */
    $mineSweepJSON = 'null';
    if ($serverdata !== null && $thisplayer > 0 && isset($serverdata->id, $serverdata->turn, $serverdata->phase)
        && empty($serverdata->waiting) && ($serverdata->status ?? '') === 'ACTIVE' && (int)$serverdata->phase === 2) {
        $mineSweepJSON = Manager::getMineSweepJSON($serverdata->id, $thisplayer, $serverdata->turn, $serverdata->phase);
    }

    /* Movement locks (MoveLock, OFFICERS_PLAN.md Stage 31): this player's units' moves this turn up to an order they can no longer
       take back (an Expert Graviton Controller's rotation) - inlined as window.fvMoveLocks and put back, locked, by
       client/moveLock.js when Movement activates. Same gate as the sweep above. Never throws. */
    $moveLocksJSON = 'null';
    if ($serverdata !== null && $thisplayer > 0 && isset($serverdata->id, $serverdata->turn, $serverdata->phase)
        && empty($serverdata->waiting) && ($serverdata->status ?? '') === 'ACTIVE' && (int)$serverdata->phase === 2) {
        $moveLocksJSON = Manager::getMoveLocksJSON($serverdata->id, $thisplayer, $serverdata->turn, $serverdata->phase);
    }
?>


<!DOCTYPE HTML>
<html>
<head>
    <title>Fiery Void</title>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8">
    <meta name='viewport' content='width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=0, minimal-ui' />

    <!-- Preload critical bundles to parallelize their download with the large inline JSON payloads below -->
    <!-- jQuery stays a synchronous <script> (the inline bootstrap needs $ at parse time);
         preload it here so the browser fetches it in parallel rather than discovering it mid-head. -->
    <link rel="preload" href="<?php echo AssetLoader::getAssetUrl('client/lib/jquery-4.0.0.min.js'); ?>" as="script">
    <?php if (!$useTsClient): // the TS client builds the React UI into its own entry (.claude/skills/ts-port/SKILL.md, Phase 4) ?>
    <link rel="preload" href="<?php echo AssetLoader::getAssetUrl('client/UI/reactJs/UI.bundle.js'); ?>" as="script">
    <?php endif; ?>
    <?php $debug = (isset($_GET['debug']) || isset($_GET['DEBUG'])); ?>
    <?php if (!$debug): ?>
    <link rel="preload" href="<?php echo AssetLoader::getAssetUrl(ClientSelector::legacyBundle('game', $useTsClient)); ?>" as="script">
    <?php endif; ?>
    
    <!-- ?v=mtime: .htaccess serves CSS with "access plus 1 month", so without a
         cache-buster a stylesheet edit can take up to a month to reach returning
         players. -->
    <!-- Shared fv design tokens (roadmap item 6): MUST load before every other stylesheet. -->
    <link href="<?php echo AssetLoader::getAssetUrl('styles/tokens.css'); ?>" rel="stylesheet" type="text/css">
    <link href="<?php echo AssetLoader::getAssetUrl('styles/tactical.css'); ?>" rel="stylesheet" type="text/css">
    <!-- The bottom log panel and its six tabs (LOG_PANEL_REDESIGN_PLAN.md). Its own file
         for the same reasons gamesPanel.css is: one surface, page-scoped, reviewable as a
         unit - and it takes ~450 lines out of a 2,600-line tactical.css. AFTER tactical.css
         because it replaces rules that used to live there; no rule is in both files. -->
    <link href="<?php echo AssetLoader::getAssetUrl('styles/logPanel.css'); ?>" rel="stylesheet" type="text/css">
	<link href="<?php echo AssetLoader::getAssetUrl('styles/confirm.css'); ?>" rel="stylesheet" type="text/css">
    <link href="<?php echo AssetLoader::getAssetUrl('styles/replay.css'); ?>" rel="stylesheet" type="text/css">
    <link href="<?php echo AssetLoader::getAssetUrl('styles/shipTooltip.css'); ?>" rel="stylesheet" type="text/css">
    <!-- The hex stack picker (client/UI/SelectFromShips.js). Its own namespace and its own
         file so it no longer shares .shipNameContainer with the hover tooltip above. -->
    <link href="<?php echo AssetLoader::getAssetUrl('styles/hexPicker.css'); ?>" rel="stylesheet" type="text/css">
    <!-- The DATA ARCHIVE window (client/UI/docViewer.js, bundled below): FLEET INFO's USEFUL LINKS
         open the FAQ, Ship Options and Factions documents over the battle instead of a new tab. -->
    <link href="<?php echo AssetLoader::getAssetUrl('styles/docViewer.css'); ?>" rel="stylesheet" type="text/css">
<!--	styles/helper.css was deleted (roadmap item 6, Stage 5) - it was dead, see helper.php -->
    <!-- jQuery + jQuery-UI self-hosted (same-origin HTTP/2 + cache-control, no 3rd-party TLS).
         Both kept SYNCHRONOUS: jQuery for the inline $(window).on("load") bootstrap below, and
         jQuery-UI alongside it so $.fn.draggable is guaranteed present for any drag path without
         relying on defer/ready ordering (kept consistent with gamelobby.php). assetManager.js
         has no jQuery dep, so it defers. The big win here is self-hosting, not the defer. -->
    <script src="<?php echo AssetLoader::getAssetUrl('client/lib/jquery-4.0.0.min.js'); ?>"></script>
    <!-- Deploy-version cache-buster for images (see AssetManager.appendVersion). Plain
         inline <script> runs at parse time, before the deferred assetManager.js, so the
         global is guaranteed set first. Changes each deploy -> stale same-name art refetched. -->
    <script>window.assetVersion = "<?php echo AssetLoader::getDeployVersion(); ?>";</script>
    <script defer src="<?php echo AssetLoader::getAssetUrl('client/assetManager.js'); ?>"></script>
    <script src="<?php echo AssetLoader::getAssetUrl('client/lib/jquery-ui-1.14.2.min.js'); ?>"></script>
    <!-- Tree-shaken THREE r160 global shim (perf #5): replaces the 670KB vendored
         three.min.js UMD with a ~500KB build of only the symbols FV uses, installed on
         window.THREE so the legacy code is unchanged. Versioned (?v=mtime)
         because it regenerates per build, like the legacy bundle. Must stay before
         the legacy bundle (it reads window.THREE); document order + defer
         preserve that. -->
    <?php if (!$useTsClient): // the TS client imports the latest three itself (client-ts/threeGlobal.ts) ?>
    <script defer src="<?php echo AssetLoader::getAssetUrl('client/lib/three.shim.bundle.js'); ?>"></script>
    <?php endif; ?>
    <?php if (!$useTsClient): // the TS client builds the React UI into its own entry (.claude/skills/ts-port/SKILL.md, Phase 4) ?>
    <script defer src="<?php echo AssetLoader::getAssetUrl('client/UI/reactJs/UI.bundle.js'); ?>"></script>
    <?php endif; ?>
	<!-- replaced by php include below
    <script src="static/ships.js"></script>
	-->
    <?php
        //include 'static/ships.php'; //Changed how staticships are loaded to help with HTTP Protocol errors - DK Dec 2025
        $shipClasses = [];
        if(isset($serverdata) && isset($serverdata->ships)){
            foreach($serverdata->ships as $ship){
                $shipClasses[] = $ship->phpclass;
            }
        }

        /* window.staticShips — the blueprint half of every ship on the board; the client merges
           it with the live gamedata in SystemFactory.createSystemFromJson.

           This used to be ~75 lines inline here: getShipsByClass() (which INSTANTIATES every
           class — 220ms for a 60-class game), then a walk of the resulting objects to discover
           dynamically spawnable classes, then a raw json_encode of the lot (3.7MB inlined into
           this page, on every single load, for every player).

           None of it depends on the game, so all of it now lives in BlueprintCache, keyed per
           ship class in APCu under the same deploy-versioned prefix the gamedata cache uses. A
           warm request is ~60 apcu_fetch()es and a string concat. It also runs each blueprint
           through ShipCompactor — which this page never did, so the game screen was shipping
           uncompacted blueprints while the lobby got compacted ones from the generator.

           The spawnable-discovery walk moved WITH it (BlueprintCache::build records what each
           blueprint contributes at fill time, because a cache hit has no object to walk). If you
           need to change that logic, it is in BlueprintCache::build and getStaticShipsJson, not
           here — and the two must stay in step or a mid-game spawn shows a raw phpclass.

           Explicit require_once: source/autoload.php is a generated classmap and will not know
           about a new file until the generator next runs. Same pattern as ShipCompactor. */
        require_once __DIR__ . '/../server/lib/BlueprintCache.php';
        require_once __DIR__ . '/../server/lib/ShipCompactor.php';

        $t2 = microtime(true);
        $staticShipsJson = BlueprintCache::getStaticShipsJson($shipClasses);
        $time_getShipsByClass = microtime(true) - $t2;

        echo '<script>window.staticShips = ' . $staticShipsJson . ';</script>';

        //Save Orders (see the prologue): {savedAt, draft} or null. Already script-safe.
        echo '<script>window.fvSavedOrders = ' . $savedOrdersJSON . ';</script>';

        //Live sweeping (see the prologue): {turn, ships} or null. Already script-safe. And whether
        //live sweeping is on at all - the switch is MineSweep::$liveSweeping, server side only.
        echo '<script>window.fvMineSweep = ' . $mineSweepJSON . ';</script>';
        echo '<script>window.fvLiveMineSweeping = ' . (MineSweep::$liveSweeping ? 'true' : 'false') . ';</script>';

        //Movement locks (see the prologue): {turn, ships} or null. Already script-safe.
        echo '<script>window.fvMoveLocks = ' . $moveLocksJSON . ';</script>';
    ?>
    <script>
        window.Config = {
            HEX_SIZE: 50,
            MAX_CONCURRENT_IMAGES: 40 // Limit concurrent image loads to prevent HTTP/2 errors
        };
    </script>

    <?php include_once 'shaders.php'; ?>
    <script>
        $(window).on("load", function(){
            // Yield execution to allow the browser to paint whatever HTML is currently visible
            setTimeout(function() {
                // ----- Client-side load timing instrumentation -----
                // Logs a breakdown of the synchronous work between JSON-received and first
                // render, so the post-JSON pause can be measured. Entirely gated on ?perf in
                // the URL — with no ?perf, _mark is a no-op and nothing is timed or logged.
                var FV_PERF = (window.location.search.toLowerCase().indexOf('perf') !== -1);
                var _t = (window.performance && performance.now) ? function(){ return performance.now(); } : function(){ return Date.now(); };
                var _marks = [];
                var _last = FV_PERF ? _t() : 0;
                var _mark = FV_PERF
                    ? function(label){ var now = _t(); _marks.push([label, now - _last]); _last = now; }
                    : function(){};
                var _loadStart = _last;

<?php if (Features::enabledFor('autoDeploy', $thisplayer)): //Auto-Deploy (TACTICAL_AI_PLAN.md 5.2): nothing is printed while the flag is off ?>
                window.fvFeatures = { autoDeploy: true };
<?php endif; ?>
                var serverError = <?php print($error); ?>;
                if (serverError) {
                    var errorMsg = serverError.error || JSON.stringify(serverError);
                    alert("Server Error: " + errorMsg + (serverError.logid ? " [LogID: " + serverError.logid + "]" : ""));
                }

                gamedata.parseServerData(<?php print($serverdataJSON); ?>);
                _mark('parseServerData');

                if (gamedata.thisplayer == -1){
                    $(".notlogged").show();
                    $(".waiting").hide();
                    gamedata.waiting = false;
                }

                // webglScene.init drives the heavy work: hex grid, then phaseDirector ->
                // phaseStrategy.activate -> consumeGamedata, which builds every ship icon
                // (and, currently, every ship's status window).
                webglScene.init(
                    '#webgl',
                    jQuery('#pagecontainer'),
                    new window.webglHexGridRenderer(graphics),
                    new window.phaseDirector(graphics),
                    gamedata,
                    window.coordinateConverter
                );
                _mark('webglScene.init (icons + windows)');

                window.UIManagerInstance = new window.UIManager($("body")[0]);
                window.UIManagerInstance.PlayerSettings(window.Settings);
                window.UIManagerInstance.BackToLobby();                
                window.UIManagerInstance.FullScreen();
                window.UIManagerInstance.Surrender();
                window.UIManagerInstance.EwButtons();
                _mark('UIManager (React mounts)');

                $("#pagecontainer").show();
                _mark('pagecontainer.show');

                // Report (only with ?perf). Total is the blocking JS time after JSON parse;
                // images then stream in asynchronously via the throttled texture queue.
                if (FV_PERF) {
                    var _total = _t() - _loadStart;
                    var _shipCount = (gamedata.ships && gamedata.ships.length) || 0;
                    console.log('[FV load] total post-JSON blocking: ' + _total.toFixed(1) + ' ms for ' + _shipCount + ' ships');
                    _marks.forEach(function(m){ console.log('[FV load]   ' + m[0] + ': ' + m[1].toFixed(1) + ' ms'); });
                    if (window.performance && performance.timing) {
                        var nav = performance.timing;
                        console.log('[FV load]   (navigationStart -> load event: ' + (nav.loadEventStart - nav.navigationStart) + ' ms)');
                    }
                }
            }, 50);
        });


    </script>
<!--	<script src="client/helper.js"></script>-->
    <?php if ($useTsClient): ?>
    <!-- TypeScript client (.claude/skills/ts-port/SKILL.md). A module script runs in document order with
         the deferred scripts, so it runs before the legacy code below. It also carries the React UI
         (UIManager), which UI.bundle.js provides on the legacy page. -->
    <script type="module" src="<?php echo AssetLoader::getAssetUrl('client-ts/dist/game.js'); ?>"></script>
    <?php endif; ?>
    <?php if ($debug): ?>
    <?php if ($useTsClient) ob_start(); // ported files are dropped from this list below (ClientSelector::filterDebugScripts) ?>
    <script defer src="client/lib/graphics.js"></script>
    <script defer src="client/lib/HexagonMath.js"></script>
    <script defer src="client/lib/AbstractCanvas.js"></script>
    <script defer src="client/Settings.js"></script>
    <!-- Before every renderer file on purpose: ShipIcon asks gameOptions whether to draw the
         initiative badge, and icons are built inside webglScene.init. -->
    <script defer src="client/gameOptions.js"></script>
    <script defer src="client/uiEventRelay.js"></script>
    <script defer src="client/renderer/webglHexGridRenderer.js"></script>
    <script defer src="client/renderer/canvasHexGridRenderer.js"></script>
    <script defer src="client/renderer/webglScene.js"></script>
    <script defer src="client/renderer/webglScrolling.js"></script>
    <script defer src="client/renderer/webglZooming.js"></script>
    <script defer src="client/renderer/PhaseDirector.js"></script>
    <script defer src="client/renderer/Animation.js"></script>

    <script defer src="client/renderer/shipWindowManager.js"></script>

    <script defer src="client/renderer/sprite/webglSprite.js"></script>
    <script defer src="client/renderer/sprite/HexagonSprite.js"></script>
    <script defer src="client/renderer/sprite/ShipEWSprite.js"></script>
    <script defer src="client/renderer/sprite/ShipSelectedSprite.js"></script>
    <script defer src="client/renderer/sprite/ShipIniOrderSprite.js"></script>
    <script defer src="client/renderer/sprite/BoxSprite.js"></script>
    <script defer src="client/renderer/sprite/PlainSprite.js"></script>
    <script defer src="client/renderer/sprite/LineSprite.js"></script>
    <script defer src="client/renderer/sprite/BallisticSprite.js"></script>
    <script defer src="client/renderer/sprite/BallisticLineSprite.js"></script>
    <script defer src="client/renderer/sprite/TextSprite.js"></script>
    <script defer src="client/renderer/sprite/HexNumberSprite.js"></script>    
    
    <!-- Shared grid-overlay geometry: used by ShipIcon's arcs/EW blankets and by
         BallisticIconContainer's terrain footprints and splash areas. -->
    <script defer src="client/renderer/HexRegion.js"></script>

    <script defer src="client/renderer/icon/ShipIcon.js"></script>
    <script defer src="client/renderer/icon/FlightIcon.js"></script>
    <script defer src="client/renderer/icon/DeploymentIcon.js"></script>

    <script defer src="client/lib/coordinateConverter.js"></script>
    <script defer src="client/renderer/icon/ShipIconContainer.js"></script>
    <script defer src="client/renderer/icon/EWIconContainer.js"></script>
    <script defer src="client/renderer/icon/BallisticIconContainer.js"></script>

    <script defer src="client/renderer/animationStrategy/AnimationStrategy.js"></script>
    <script defer src="client/renderer/animationStrategy/IdleAnimationStrategy.js"></script>
    <script defer src="client/renderer/animationStrategy/ReplayAnimationStrategy.js"></script>
    <script defer src="client/renderer/animationStrategy/animation/Animation.js"></script>
    <script defer src="client/renderer/animationStrategy/animation/ShipMovementAnimation.js"></script>
    <script defer src="client/renderer/animationStrategy/animation/LogAnimation.js"></script>
    <script defer src="client/renderer/animationStrategy/animation/CameraPositionAnimation.js"></script>
    <script defer src="client/renderer/animationStrategy/animation/ShipDestroyedAnimation.js"></script>  
    <script defer src="client/renderer/animationStrategy/animation/ShipJumpAnimation.js"></script>

    <script defer src="client/renderer/animationStrategy/animation/FireAnimationHelper.js"></script>
    <script defer src="client/renderer/animationStrategy/animation/AllWeaponFireAgainstShipAnimation.js"></script>
    <script defer src="client/renderer/animationStrategy/animation/HexTargetedWeaponFireAnimation.js"></script>
    <script defer src="client/renderer/animationStrategy/animation/ParticleEmitterContainer.js"></script>
    <script defer src="client/renderer/animationStrategy/animation/BaseParticle.js"></script>
    <script defer src="client/renderer/animationStrategy/animation/StarParticle.js"></script>
    <script defer src="client/renderer/animationStrategy/animation/ParticleEmitter.js"></script>
    <script defer src="client/renderer/animationStrategy/animation/StarParticleEmitter.js"></script>
    <script defer src="client/renderer/animationStrategy/animation/ParticleAnimation.js"></script>
    <script defer src="client/renderer/animationStrategy/animation/ParticleEmitter.js"></script>
    <script defer src="client/renderer/animationStrategy/animation/effects/Explosion.js"></script>
    <script defer src="client/renderer/animationStrategy/animation/effects/LaserEffect.js"></script>
    <script defer src="client/renderer/animationStrategy/animation/effects/BoltEffect.js"></script>
    <script defer src="client/renderer/animationStrategy/animation/effects/MissileEffect.js"></script>    
    <script defer src="client/renderer/animationStrategy/animation/effects/TorpedoEffect.js"></script>
    <script defer src="client/renderer/animationStrategy/animation/effects/BlinkEffect.js"></script>    
    <script defer src="client/renderer/animationStrategy/animation/effects/ShipExplosion.js"></script>
    <script defer src="client/renderer/animationStrategy/animation/effects/SystemDestroyedEffect.js"></script>
    <script defer src="client/renderer/animationStrategy/animation/effects/ShipJumpPoint.js"></script>
    <script defer src="client/renderer/animationStrategy/animation/effects/ImpactSparksEffect.js"></script>

    <script defer src="client/hangarShared.js"></script>
    <script defer src="client/renderer/phaseStrategy/PhaseStrategy.js"></script>
    <script defer src="client/renderer/phaseStrategy/DeploymentPhaseStrategy.js"></script>
    <script defer src="client/renderer/phaseStrategy/MineDeployment.js"></script>
    <script defer src="client/renderer/phaseStrategy/AutoDeploy.js"></script>
    <!-- REINFORCEMENTS_PLAN.md Stage 4 - the "Call Reinforcements" flow. A sibling of
         MineDeployment.js: a bespoke map click mode driven from an #iniGui button, because the
         opener has no hex and so cannot go through weaponManager.targetHex (plan section 3.4).
         It CALLS UI.vortexFacing but does not touch window.UI itself, so it has no ordering
         constraint against shipMovement.js the way vortexFacing.js and gateSignal.js do - every
         call site is guarded, and all of these are `defer`, so the whole set is in place before
         anything runs. -->
    <script defer src="client/renderer/phaseStrategy/ReinforcementEntry.js"></script>
    <script defer src="client/renderer/phaseStrategy/DeploymentDock.js"></script>
    <script defer src="client/renderer/phaseStrategy/WaitingPhaseStrategy.js"></script>
    <script defer src="client/renderer/phaseStrategy/InitialPhaseStrategy.js"></script>
    <script defer src="client/renderer/phaseStrategy/MovementPhaseStrategy.js"></script>
    <script defer src="client/renderer/phaseStrategy/PreFiringPhaseStrategy.js"></script>    
    <script defer src="client/renderer/phaseStrategy/FirePhaseStrategy.js"></script>
    <script defer src="client/renderer/phaseStrategy/ReplayPhaseStrategy.js"></script>
    <script defer src="client/renderer/terrain/StarField.js"></script>


    <script defer src="client/renderer/texture/HexagonTexture.js"></script>


    <script defer src="client/UI/ShipTooltip.js"></script>
    <script defer src="client/UI/SelectFromShips.js"></script>
    <script defer src="client/UI/shipTooltipMenu.js"></script>
    <script defer src="client/UI/shipTooltipInitialOrdersMenu.js"></script>
    <script defer src="client/UI/fighterMissionPicker.js"></script>
    <script defer src="client/UI/analystPicker.js"></script>
    <script defer src="client/UI/electricianPicker.js"></script>
    <script defer src="client/UI/luckyPicker.js"></script>
    <script defer src="client/UI/warLeaderPicker.js"></script>
    <script defer src="client/UI/shipTooltipFireMenu.js"></script>
    <!-- MUST stay after shipTooltipMenu.js - it extends it at definition time (JUMP_POINTS_PLAN.md Stage 4). -->
    <script defer src="client/UI/shipTooltipMovementMenu.js"></script>
    <script defer src="client/UI/ShipTooltipBallisticsMenu.js"></script>
	<script defer src="client/UI/moveTooltip.js"></script>


    <script defer src="client/ShipMovementCallbacks.js"></script>


    <script defer src="client/model/hexagon/Cube.js"></script>
    <script defer src="client/model/hexagon/Offset.js"></script>
    <script defer src="client/gameRules/SimultaneousMovementRule.js"></script>

    <script defer src="client/UI/botPanel.js"></script>
    <script defer src="client/UI/replayUI.js"></script>
    <script defer src="client/gamedata.js"></script>
    <script defer src="client/windowevents.js"></script>
    <script defer src="client/mathlib.js"></script>
    <!-- Walkers of Sigma-957 Stage 7: the client mirror of the Energy Draining Net linking rules,
         for the movement-phase preview. AFTER mathlib.js, which it calls at runtime. Not loaded by
         gamelobby.php - there is no map to preview a formation on there. -->
    <script defer src="client/model/EdfNetLinks.js"></script>
    <script defer src="client/lib/seedRandom.js"></script>
    <script defer src="client/ajaxInterface.js"></script>
    <!-- NEBULA_PLAN.md - window.nebula: the nebula rules the client applies itself (to-hit terms, jink price,
         EW lock-out, EM weapons). Runtime-only calls, so its place in the list is free. -->
    <script defer src="client/nebula.js"></script>
    <!-- EM_STORM_PLAN.md - window.emStorm: the EM storm's client rules (fighter OB term, Storm Defence). Runtime-only calls too. -->
    <script defer src="client/emStorm.js"></script>
    <script defer src="client/ew.js"></script>
    <script defer src="client/weaponManager.js"></script>
    <script defer src="client/damage.js"></script>
    <script defer src="client/combatLog.js"></script>
    <!-- For scenarioCard.ruleChips only: the DECLARATIONS briefing shows the lobby's Game Rules chips.
         Its fact grid and styles/scenarioCard.css are not used here. -->
    <script defer src="client/UI/scenarioCard.js"></script>
    <script defer src="client/declarations.js"></script>
	<script defer src="client/player.js"></script>
    <script defer src="client/ships.js"></script>
    <script defer src="client/movement.js"></script>
    <script defer src="client/criticals.js"></script>
    <script defer src="client/systems.js"></script>
    <script defer src="client/battleDamage.js"></script>
    <script defer src="client/systemEnhancements.js"></script>
    <!-- OFFICERS_PLAN.md - window.officers: the insignia, the tooltip lines and the ship-level list -->
    <script defer src="client/officers.js"></script>
    <script defer src="client/fighterMissions.js"></script>
    <script defer src="client/savedFleets.js"></script>
    <!-- SAVE_ORDERS_PLAN.md - the floppy beside the commit tick, and the OPTIONS tab's Saved
         Orders block. Everything it calls is runtime-only, so its place in the list is free. -->
    <script defer src="client/savedOrders.js"></script>
    <!-- MINE_DETECTION_PLAN.md §1.4 - live sweeping: asks the server what a unit finds as it enters
         each hex, locks the swept steps, draws a find and interrupts the move there. Runtime-only
         calls into savedOrders.js and movement.js, so its place in the list is free. -->
    <script defer src="client/mineSweep.js"></script>
    <!-- OFFICERS_PLAN.md Stage 31 - movement locks: a unit's moves up to an order it can no longer take back (an Expert Graviton
         Controller's rotation, which the server rolls), kept from Cancel and put back on a reload. Runtime-only calls, so its place is free. -->
    <script defer src="client/moveLock.js"></script>
	<script defer src="client/power.js"></script>
    <script defer src="client/UI/shipMovement.js"></script>
    <!-- MUST stay after shipMovement.js: that file ASSIGNS window.UI, so loading this one first
         would have its module wiped (JUMP_POINTS_PLAN.md Stage 2b). -->
    <script defer src="client/UI/vortexFacing.js"></script>
    <!-- Same rule, same reason (JUMP_GATES_PLAN.md Stage 3): shipMovement.js ASSIGNS window.UI, so
         this module must load after it. Its sibling vortexFacing.js sets a vortex FACING; this one
         sets a fixed gate's programmed open DURATION, which is the only thing a gate lets a player
         choose - a gate's facing is set when it is placed and can never be aimed. -->
    <script defer src="client/UI/gateSignal.js"></script>
    <script defer src="client/UI/infowindow.js"></script>
    <script defer src="client/UI/fleetList.js"></script>
	<script defer src="client/UI/gameInfo.js"></script>
    <script defer src="client/UI/docViewer.js"></script>
	<script defer src="client/UI/confirm.js"></script>
	<script defer src="client/model/ship.js"></script>
    <script defer src="client/model/shipSystem.js"></script>
    <script defer src="client/model/systemFactory.js"></script>
    <script defer src="client/model/system/baseSystems.js"></script>
    <script defer src="client/model/system/defensive.js"></script>
    <script defer src="client/model/weapon/ammo.js"></script>
    <script defer src="client/model/weapon/ammoWeapons.js"></script>    
    <script defer src="client/model/weapon/laser.js"></script>
    <script defer src="client/model/weapon/particle.js"></script>
    <script defer src="client/model/weapon/matter.js"></script>
    <script defer src="client/model/weapon/plasma.js"></script>
    <script defer src="client/model/weapon/special.js"></script>
    <script defer src="client/model/weapon/supportWeapons.js"></script>    
    <script defer src="client/model/weapon/torpedo.js"></script>
    <script defer src="client/model/weapon/pulse.js"></script>
    <script defer src="client/model/weapon/electromagnetic.js"></script>
    <script defer src="client/model/weapon/aoe.js"></script>
    <script defer src="client/model/weapon/molecular.js"></script>
    <script defer src="client/model/weapon/antimatter.js"></script>
    <!--<script defer src="client/model/weapon/dualWeapon.js"></script>-->
    <!--<script defer src="client/model/weapon/duoWeapon.js"></script>-->
    <script defer src="client/model/weapon/gravitic.js"></script>
    <script defer src="client/model/weapon/missile.js"></script>
    <script defer src="client/model/weapon/ion.js"></script>
    <script defer src="client/model/weapon/customs.js"></script>
    <script defer src="client/model/weapon/customSW.js"></script>
    <script defer src="client/model/weapon/customNexus.js"></script>
	<script defer src="client/model/weapon/customEscalation.js"></script>
    <script defer src="client/model/weapon/customDevelopment.js"></script>
	<script defer src="client/model/weapon/customBSG.js"></script>
	<script defer src="client/model/weapon/customTrek.js"></script>
    <script defer src="client/model/weapon/customCW.js"></script>
    <?php if ($useTsClient) echo ClientSelector::filterDebugScripts(ob_get_clean(), 'game'); ?>
    <?php else: ?>
    <!-- With the TS client on: the ts-mode bundle, which leaves out the files client-ts/ported.json lists. -->
    <script defer src="<?php echo AssetLoader::getAssetUrl(ClientSelector::legacyBundle('game', $useTsClient)); ?>"></script>
    <?php endif; ?>
</head>


<body>


<div id="topcontainer">
    <div id="phaseheader" class="roundedright">
        <span class="turn value"></span><span class="phase value"></span><span class="activeship value"></span><span class="waiting value"></span><span class="finished value">GAME OVER</span><span class="notlogged value">NOT LOGGED IN</span>
        <table class="uitable">
            <tr>
            <!-- Save Orders (SAVE_ORDERS_PLAN.md §1.5): shown and hidden with the tick by
                 gamedata.showCommitButton / hideCommitButton (and, in Deployment and Movement, by
                 savedOrders.syncButton, so it shows before the tick does). -->
            <td class="saveturn" style="display:none"><div class="save" title="Save orders"></div></td>
            <td class="committurn" style="display:none"><div class="ok" ></div></td>
            <td class="cancelturn" style="display:none"><div class="cancel" ></div></td>
            </tr>
        </table>
    </div>
</div>

<div id="backDiv" style="">
</div>

<div id="iniGui" style="">
</div>

<div id="infowindow">
<h2></h2>
<div class="container"></div>
</div>

<!-- Save Orders' passive notice ("Saved orders from 14:32 restored.") - a SIBLING of the phase
     banner, not a line inside it: #infowindow is reused by informFire during replays. Fades on
     its own and takes no clicks (client/savedOrders.js showNotice). -->
<div id="savedOrdersNotice" aria-live="polite"></div>

<div id="systemtemplatecontainer" style="display:none;">
    
	<div class="structure system">
        <div class="name"><span class="namevalue">STRUCTURE</span></div>
        <div class="systemcontainer">

            <div class="health systembarcontainer">
                <div class="healthbar bar" style="width:100%;"></div>
                <div class="valuecontainer"><span class="healthvalue value"></span></div>
            </div>
        </div>
    </div>
	
	<div class="fightersystem">
		<div class="icon">
			<span class="efficiency value"></span>
			<div class="iconmask"></div>
        </div>
	</div>

    <div class="system regular">
        <div class="systemcontainer">
            <div class="icon">
                <div class="efficiency value"></div>
                    <div class="iconmask"></div>
                <div class="UI">
                    <div class="button stopoverload"></div>
                    <div class="button overload"></div>
                    <div class="button plus"></div>
                    <div class="button minus"></div>
                    <div class="button off"></div>
                    <div class="button on"></div>
                    <div class="button holdfire"></div>
                    <div class="button mode"></div>
                </div>
            </div>
            <div class="health systembarcontainer">
                <div class="healthbar bar" style="width:100%;"></div>
            </div>
            <div class="critical systembarcontainer">
                <div class="valuecontainer"><span class="criticalvalue value">CRITICAL<span></div>
            </div>
            
        </div>
    </div>
    
    
    <div class="iconduo">
        <span class="efficiency value"></span>
            <div class="duoIconmask"></div>
<!--        <div class="iconUI">
            <div class="button holdfire"></div>
        </div>-->
    </div>
    
    <div class="fighter">
		<div class="destroyedtext"><span>DESTROYED</span></div>
		<div class="disengagedtext"><span>DISENGAGED</span></div>
		<div class="dockedtext"><span>DOCKED</span></div>
        <div class="systemcontainer">
            <div class="icon">
				<table class="fightersystemcontainer 1"><tr></tr></table>
				<div style="height:60px;"></div>
				<table class="fightersystemcontainer 2"><tr></tr></table>
            </div>
			
            <div class="health systembarcontainer">
                <div class="healthbar bar" style="width:90px;"></div>
                <div class="valuecontainer"><span class="healthvalue value"></span></div>
            </div>
            <!--
            <div class="systembarcontainer">
                <div class="efficiencybar bar" style="width:30px;"></div>
                <div class="valuecontainer"><span class="efficiencyvalue value">5/3<span></div>
            </div>
            -->
            
            
        </div>
    </div>

        <div class="heavyfighter">
            <div class="systemcontainer">
                <div class="icon">
                    <table class="fightersystemcontainer 1"><tr></tr></table>
                    <div style="height:60px;"></div>
                    <table class="fightersystemcontainer 2"><tr></tr></table>
                </div>

                <div class="health systembarcontainer">
                    <div class="healthbar bar" style="width:90px;"></div>
                    <div class="valuecontainer"><span class="healthvalue value"></span></div>
                </div>
            </div>
        </div>
    
</div>

<div id="shipWindowsReact"></div>
<div id="systemInfoReact"></div>
<div id="weaponList"></div>
<div id="showEwButtons"></div>
<!-- The top-right HUD row, in screen order left to right. The order matters only for the
     drop shadows: they fall down-right, and a later mount paints over an earlier one's, so
     each button has to come after its left-hand neighbour or that neighbour's shadow lands
     on it - visible on phones, where the gap is only a few pixels. -->
<div id="backToLobby"></div>
<div id="fullScreen"></div>
<div id="surrender"></div>
<div id="playerSettings"></div>
<div id="shipThrust"></div>
<div id="pagecontainer" oncontextmenu="return false;">
    <div id="background" <?php if ($serverdata && !empty($serverdata->background)) echo 'style="background-image:url(img/maps/' . $serverdata->background . ')"'; ?>></div>
    <div id="webgl" class="tacticalcanvas"></div>


    <div id="shipNameContainer">
        <div class="namecontainer" style="border-bottom:1px solid white;margin-bottom:3px;"></div>

		<div class="fire" style=";margin:3px 0px 3px 0px; padding:2px 0px 0px 0px;border-top:1px solid white;color:#b34119;"><span>TARGETING</span></div>
		<div class="fire targeting"></div>
    </div>
	
    <div id="weaponTargetingContainer">
        <div class="infolist">
        
        </div>
    </div>
    
<!--        <div id="globalhelp" class="ingamehelppanel">
        <?php
        	$messagelocation='hex.php';
        	$ingame=true;
        	include('helper.php');
        ?>
        </div>-->
    
    
    
    <div id="shipMovementUI">
        <div id="move" class="movement-icon" data-movement-type="Move">
            <div class="centercontainer">
                <span class="speedvalue value centercontent">00</span>
            </div>
            <canvas id="movecanvas" width="50" height="50"></canvas>
        </div>
        
        <div id="turnright" class="movement-icon" data-movement-type="Turn Right">
            <canvas id="turnrightcanvas" width="40" height="40"></canvas>
        </div>
        
        <div id="turnleft" class="movement-icon" data-movement-type="Turn Left">
            <canvas id="turnleftcanvas" width="40" height="40"></canvas>
        </div>

        <!-- EXTENDED_TURNS_PLAN.md §5.1 - drawn in the turn arrows' places, with the turn arrows'
             art painted in UI.shipMovement.extendedTurnColour (shipMovement.js). Four elements rather
             than relabelled turn arrows: moveTooltip.js reads data-movement-type through jQuery
             .data(), which caches it. -->
        <div id="extendTurnRight" class="movement-icon" data-movement-type="Begin Extended Turn">
            <canvas id="extendTurnRightCanvas" width="40" height="40"></canvas>
        </div>

        <div id="extendTurnLeft" class="movement-icon" data-movement-type="Begin Extended Turn">
            <canvas id="extendTurnLeftCanvas" width="40" height="40"></canvas>
        </div>

        <div id="completeExtendTurnRight" class="movement-icon" data-movement-type="Complete Extended Turn">
            <canvas id="completeExtendTurnRightCanvas" width="40" height="40"></canvas>
        </div>

        <div id="completeExtendTurnLeft" class="movement-icon" data-movement-type="Complete Extended Turn">
            <canvas id="completeExtendTurnLeftCanvas" width="40" height="40"></canvas>
        </div>

        <div id="turnIntoPivotLeft" class="movement-icon" data-movement-type="Turn Into Pivot">
            <canvas id="turnIntoPivotLeftCanvas" width="40" height="40"></canvas>
        </div>
        
        <div id="turnIntoPivotRight" class="movement-icon" data-movement-type="Turn Into Pivot">
            <canvas id="turnIntoPivotRightCanvas" width="40" height="40"></canvas>
        </div>

        <div id="graviticTurnRight" class="movement-icon" data-movement-type="Gravitic Turn Right">
            <canvas id="graviticTurnRightCanvas" width="40" height="40"></canvas>
        </div>
        
        <div id="graviticTurnLeft" class="movement-icon" data-movement-type="Gravitic Turn Left">
            <canvas id="graviticTurnLeftCanvas" width="40" height="40"></canvas>
        </div>        

        <div id="slipright" class="movement-icon" data-movement-type="Slip Right">
            <canvas id="sliprightcanvas" width="30" height="30"></canvas>
        </div>
        
        <div id="slipleft" class="movement-icon" data-movement-type="Slip Left">
            <canvas id="slipleftcanvas" width="30" height="30"></canvas>
        </div>
        
        <div id="pivotright" class="movement-icon" data-movement-type="Pivot Right">
            <canvas id="pivotrightcanvas" width="40" height="40"></canvas>
        </div>


		<div id="pivotRightActive" class="movement-icon" data-movement-type="Stop Pivoting">
		    <canvas id="pivotRightActiveCanvas" width="40" height="40"></canvas>
		</div>
        
        <div id="pivotleft" class="movement-icon" data-movement-type="Pivot Left">
            <canvas id="pivotleftcanvas" width="40" height="40"></canvas>
        </div>

		<div id="pivotLeftActive" class="movement-icon" data-movement-type="Stop Pivoting">
		    <canvas id="pivotLeftActiveCanvas" width="40" height="40"></canvas>
		</div>

        <div id="rotateleft" class="movement-icon" data-movement-type="Port Rotation">
            <canvas id="rotateleftcanvas" width="40" height="40"></canvas>
        </div>

        <div id="rotateright" class="movement-icon" data-movement-type="Starboard Rotation">
            <canvas id="rotaterightcanvas" width="40" height="40"></canvas>
        </div>
        
        
        <!-- 40px bitmaps, not 16: on a coarse pointer drawShipMovementUI centres the
             16px glyph inside a 34px transparent hit box, so the backing store has to
             cover the box, not just the glyph. The parent div is overflow:hidden and
             sized to the box, so the surplus is clipped and mouse layout is unchanged. -->
        <div id="accelerate" class="movement-icon" data-movement-type="Accelerate">
            <canvas id="acceleratecanvas" width="40" height="40"></canvas>
        </div>

        <div id="deaccelerate" class="movement-icon" data-movement-type="Decelerate">
            <canvas id="deacceleratecanvas" width="40" height="40"></canvas>
        </div>
        
        <div id="morejink" class="movement-icon" data-movement-type="Increase Jinking">
            <canvas id="morejinkcanvas" width="16" height="16"></canvas>
        </div>
        
        <div id="lessjink" class="movement-icon" data-movement-type="Decrease Jinking">
            <canvas id="lessjinkcanvas" width="16" height="16"></canvas>
        </div>
        
		<div id="roll" class="movement-icon" data-movement-type="Roll">
            <canvas id="rollcanvas" width="40" height="40"></canvas>
        </div>

		<div id="rollActive" class="movement-icon" data-movement-type="Roll">
            <canvas id="rollActivecanvas" width="40" height="40"></canvas>
        </div>

		<div id="emergencyroll" class="movement-icon" data-movement-type="Emergency Roll">
		    <canvas id="emergencyrollcanvas" width="40" height="40"></canvas>
		</div>        	
		
        <div id="halfphase" class="movement-icon" data-movement-type="Half-Phase">
            <canvas id="halfphasecanvas" width="50" height="50"></canvas>
        </div>

        <!-- An Expert Warrior's Charge (OFFICERS_PLAN.md Stage 28): in the Half-Phase / Contraction spot, which no Drazi ship uses.
             Label set by UI/shipMovement.js. -->
        <div id="charge" class="movement-icon" data-movement-type="Charge">
            <canvas id="chargecanvas" width="40" height="40"></canvas>
        </div>

        <!-- An Expert War Leader's Wrath / Center of Glory (OFFICERS_PLAN.md Stage 34): the Charge's spot - in the Firing phase, where it never shows.
             Label set by UI/shipMovement.js. -->
        <div id="warLeader" class="movement-icon" data-movement-type="War Leader">
            <canvas id="warLeadercanvas" width="40" height="40"></canvas>
        </div>

        <!-- An Expert Graviton Controller's gravitic drive rotation (OFFICERS_PLAN.md Stage 31): the Charge's spot - no hull carries both.
             Label set by UI/shipMovement.js. -->
        <div id="gravRotate" class="movement-icon" data-movement-type="Rotate Gravitic Drive">
            <canvas id="gravRotatecanvas" width="40" height="40"></canvas>
        </div>

        <!-- A Redline Pilot's afterburners (OFFICERS_PLAN.md Stage 32): the Charge's spot again - only flights carry him, and no flight the other two.
             Label set by UI/shipMovement.js. -->
        <div id="redline" class="movement-icon" data-movement-type="Afterburners">
            <canvas id="redlinecanvas" width="40" height="40"></canvas>
        </div>
        
        <div id="jink" class="movement-icon" data-movement-type="Jinking">
			<div class="centercontainer">
                <span class="jinkvalue value centercontent">0</span>
            </div>
            <canvas id="jinkcanvas" width="40" height="40"></canvas>
        </div>

        <!-- An Expert Evader's Evade (OFFICERS_PLAN.md): Firing phase, the jink art without its value or +/- (UI/shipMovement.js) -->
        <div id="evade" class="movement-icon" data-movement-type="Evade">
            <canvas id="evadecanvas" width="40" height="40"></canvas>
        </div>

        <div id="contraction" class="movement-icon" data-movement-type="Contraction">
			<div class="centercontainer">
                <span class="contractionvalue value centercontent">0</span>
            </div>
            <canvas id="contractioncanvas" width="40" height="40"></canvas>
        </div>        

        <div id="morecontraction" class="movement-icon" data-movement-type="Increase Contraction">
            <canvas id="morecontractioncanvas" width="16" height="16"></canvas>
        </div>
        
        <div id="lesscontraction" class="movement-icon" data-movement-type="Decrease Contraction">
            <canvas id="lesscontractioncanvas" width="16" height="16"></canvas>
        </div>
        
        <div id="cancel" class="movement-icon" data-movement-type="Cancel Last Move">
            <canvas id="cancelcanvas" width="30" height="30"></canvas>
        </div>

        <!-- MINE_DETECTION_PLAN.md Q7 - Minesweeping Mode: shown for a unit that can detect mines; while on,
             the unit sweeps each hex as it enters it (client/mineSweep.js). Label set by UI/shipMovement.js. -->
        <div id="minesweep" class="movement-icon" data-movement-type="Start Minesweeping Mode">
            <canvas id="minesweepcanvas" width="40" height="40"></canvas>
        </div>
        
        <div id="detach" class="movement-icon" data-movement-type="Detach" style="filter: hue-rotate(200deg) scaleX(-1);">
            <canvas id="detachcanvas" width="50" height="50"></canvas>
        </div>

    </div>

    <!-- JUMP_POINTS_PLAN.md Stage 2b - the vortex facing control (UI.vortexFacing).
         Same shape as #shipMovementUI above and a sibling of it, not a part of it: that one is
         anchored to a ship and rotated to its heading, this one is anchored to the hex a jump
         point is being declared on and stays upright. Reuses the movement UI's art and its
         generic drawUIElement. -->
    <div id="vortexFacingUI">
        <div id="vortexTurnLeft" class="movement-icon" data-movement-type="Turn Vortex Left">
            <canvas id="vortexTurnLeftCanvas" width="40" height="40"></canvas>
        </div>

        <!-- Confirm is a DRAWN glyph like the two turn arrows either side of it (a yellow disc with
             a dark tick, UI.vortexFacing.drawConfirmIcon), not the word "Ok" it replaced and not an
             image: crisp at any size, no asset, and one colour token for the whole control. -->
        <div id="vortexConfirm" class="movement-icon" data-movement-type="Open Jump Point">
            <canvas id="vortexConfirmCanvas" width="40" height="40"></canvas>
        </div>

        <div id="vortexTurnRight" class="movement-icon" data-movement-type="Turn Vortex Right">
            <canvas id="vortexTurnRightCanvas" width="40" height="40"></canvas>
        </div>
    </div>

    <!-- JUMP_GATES_PLAN.md Stage 3 - the fixed jump gate signal panel (UI.gateSignal).

         Plain anchored HTML, not a canvas ring: a gate's vortex facing is fixed when the gate is
         placed and can never be chosen, so the ONLY thing to set is the programmed open duration -
         and a number needs no glyph that swings with it. The container is anchored to the gate's
         hex centre; the panel inside is lifted clear of the hex by CSS.

         ⭐ IT IS THE REACT POWER SETTINGS MENU'S BOOST ROW, IN PLAIN HTML (user request
         2026-08-23). Structure and palette both: Label / Controls / Value, the same gold chrome,
         and the Signal button in that menu's own "warning" yellow. reactJs/system/
         SystemPowerSettings.js is the source of truth for every value - see tactical.css.

         Two earlier revisions are worth not repeating. It was a bespoke box (fine but foreign), and
         then it wore the ship TOOLTIP's menu markup, which read far worse: a 40x40 icon row needs
         more width than this panel has, so it wrapped into a column. The X is gone throughout:
         clicking anywhere off the panel discards it (a one-shot on PhaseStrategy.onClickCallbacks,
         registered when the panel opens), which is how every other floating control here is
         dismissed.

         ⭐ THE DURATION IS A REAL <input>, NOT A READOUT - which is the ONE place this goes further
         than the Boost row, whose Value is display-only. It takes typing, the mousewheel and the
         two ticker buttons beside it; all three feed the one clamp in UI.gateSignal.setHold, and
         `max` is rewritten per gate on open because a damaged gate cannot hold the door open as
         long. type=number for the mobile keypad and the free min/max semantics; its native spinner
         is suppressed in CSS because the buttons here are ours (the UA draws its own in white -
         same reasoning as confirm.css's .stepper-input). -->
    <div id="gateSignalUI">
        <div id="gateSignalPanel">
            <div class="gateSignalRow">
                <span class="gateSignalLabel">Open for</span>
                <span class="gateSignalControls">
                    <span class="gateSignalButton" id="gateSignalDown">&#8722;</span>
                    <input type="number" id="gateSignalValue" min="1" step="1" value="1" inputmode="numeric" autocomplete="off">
                    <span class="gateSignalButton" id="gateSignalUp">+</span>
                </span>
                <!-- "turn" / "turns" is rewritten by UI.gateSignal.draw(); the word here is a
                     placeholder and is never read. -->
                <span class="gateSignalLabel gateSignalUnit">turn</span>
            </div>
            <div class="gateSignalRow">
                <button type="button" id="gateSignalConfirm" class="gateSignalButton">Signal Jump Gate</button>
            </div>
        </div>
    </div>
</div>
<!--
<div class="scrollelement left" style="left:0px;top:0px;"></div>
<div class="scrollelement side" style="right:0px;top:0px;"></div>
<div class="scrollelement side" style="left:0px;top:0px;"></div>
<div class="scrollelement side" style="left:0px;bottom:0px;"></div>
-->

<div id="templatecontainer">

    <div class="hexship">
        
        <canvas id="shipcanvas" width="0" height="0" class="hexshipcanvas"></canvas>
      
    
    </div>
    
    <div class="ewentry deletable"><span class="valueheader"></span><span class="value"></span><div class="button1"></div><div class="button2" ></div></div>

</div>
<!-- ══ THE LOG PANEL ═════════════════════════════════════════════════════════════
     LOG_PANEL_REDESIGN_PLAN.md. Styles live in styles/logPanel.css, NOT tactical.css.

     A FLEX COLUMN OF TWO ROWS: the tab strip, then #logBody, which every tab's panel
     fills. The strip is a FLOW SIBLING, not an overlay (plan Stage 1). It used to be
     position:absolute / top:-26px against a panel whose tabs render ~27px tall, so it
     settled 1-2px INSIDE the panel and clipped whatever sat at the top of it; and every
     tab needed a hand-tuned "left" restated in both mobile media queries, so a seventh
     tab was a three-place edit. In the flex column the strip is pulled down with
     margin-bottom:-1px instead - the selected tab merges with the body, and nothing
     depends on the tab's rendered height or on its ordinal position.

     DOM ORDER IS NOW VISUAL ORDER, so the tabs are listed here in the order the old
     "left" rules painted them: LOG, INFO, GAME CHAT, CHAT, DECLARATIONS, SAVE FLEET.

     The panel FILL and BORDERS live on #logBody rather than on #logcontainer, so the
     gaps between the tabs stay transparent to the map exactly as they were. -->
<div id="logcontainer">
    <div id="logUI">
        <div id="logTab" data-select="#log" class="logUiEntry selected">
            <span>COMBAT LOG</span>
        </div>
        <div id="infoTab" data-select="#gameinfo" class="logUiEntry">
            <span>FLEET INFO</span>
        </div>
        <div id="chatTab" data-select="#chat" class="logUiEntry">
            <span>GAME CHAT</span>
        </div>
        <div id="globalChatTab" data-select="#globalchat" class="logUiEntry">
            <span>CHAT</span>
        </div>
        <div id="declarationsTab" data-select="#declarations" class="logUiEntry"> <!-- fire and EW declarations review -->
            <span>DECLARATIONS</span>
        </div>
        <div id="optionsTab" data-select="#gameoptions" class="logUiEntry"> <!-- display options + save this game's fleet for reuse -->
            <span>OPTIONS</span>
        </div>
        <!-- Was the literal string "Click!". A chevron plus a real title / aria-expanded
             pair says the same thing without needing a word for it; botPanel.js flips
             both when the panel opens. -->
        <div id="expandBotPanel" role="button" tabindex="0" aria-expanded="false" title="Expand log panel">
            <span class="chevron" aria-hidden="true">&#9650;</span>
        </div>
<!--        <div id="settingsTab" data-select="#settings" class="logUiEntry">
            <span>SETTINGS</span>
        </div>-->
    </div>

    <div id="logBody">
        <!-- Drag the panel's top edge to resize; double-click toggles compact/tall.
             botPanel.js persists the height to localStorage. The log panel is NOT a
             scaled window, so unlike the ship window's grip nothing here divides by a
             scale factor (arch_scaled_window_coordinate_spaces). -->
        <div id="logResizeGrip" role="separator" aria-orientation="horizontal" tabindex="-1"
             title="Drag to resize the log panel &#183; double-click to toggle height"></div>

    <div id="log" class="logPanelEntry">
    <?php include("combatLog.php"); ?>
    </div>

    <div id="gameinfo" class="logPanelEntry" style="display:none;">
        <!-- ONE ROW, same budget as the combat log's bar (plan Stage 3). The three
             reference links keep their old job but now read as chips in the same
             family as the filters, right-aligned after the flex spacer. -->
        <div class="fv-log-bar" id="fleetListControls">
            <span class="fv-log-field" id="fleetTeamFilterWrap">
                <select id="fleetTeamFilter" class="fv-log-select" title="Show one team only"></select>
            </span>
            <button type="button" id="fleetOnMapOnly" class="fv-log-chip fv-log-chip--toggle" aria-pressed="false"
                    title="Hide destroyed, jumped, docked and hyperspace units">On map only</button>
            <span class="fv-log-bar-spacer"></span>
            <!--<span class="fv-log-bar-meta" data-log-meta="info"></span>-->
            <span id="gameInfoButtons">
                <!-- The three reference documents are NAVIGATION, not controls: they open the
                     DATA ARCHIVE window over the battle (client/UI/docViewer.js reads
                     data-fvdoc) rather than change what the tab shows. The label says so
                     before you click, and .fv-log-chip--link paints them in the accent so they
                     do not read as three more filters sitting beside "On map only". -->
                <span class="fv-log-bar-meta">USEFUL LINKS:</span>
                <button type="button" class="fv-log-chip fv-log-chip--link" title="Fiery Void FAQ"
                        data-fvdoc="faq">FAQ</button>
                <button type="button" class="fv-log-chip fv-log-chip--link" title="Ship Options: ammo, enhancements and officers"
                        data-fvdoc="ammo">Ship Options</button>
                <button type="button" class="fv-log-chip fv-log-chip--link" title="Factions &amp; Tiers Info"
                        data-fvdoc="factions">Factions</button>
            </span>
        </div>
        <!-- fleetList.js appends one .fleetlistentry per slot here. It used to append
             straight to #gameinfo, which put the fleets in the same box as the chrome
             above; a dedicated body is what lets that chrome stay put while they scroll. -->
        <div id="fleetListBody"></div>
    </div>
    <div id="declarations" class="logPanelEntry" style="display:none;"> <!-- fire and EW declarations review -->
	<?php
	    include("declarations.php");
	?>
    </div>

    <!-- OPTIONS: the player's own display preferences, with Save Current Fleet
         (PREBATTLE_DAMAGE_PLAN.md §7.3) underneath them. Colours come from
         styles/tokens.css only - no new :root block.

         The checkbox rows are NOT written here: client/gameOptions.js renders one per entry
         in its own OPTIONS list, so adding another is one entry there and no markup at all.

         ⚠️ THE TAB IS ALWAYS AVAILABLE NOW. It used to be SAVE FLEET, and savedFleets.js hid
         the whole tab from a viewer with no units of their own - which would now take the
         display options away with it. It hides #fleetSavePanel instead. -->
    <div id="gameoptions" class="logPanelEntry" style="display:none;">
        <div id="gameOptionsPanel">
            <!-- gameOptions.js appends one .fv-opt-row per registered option here. -->
            <div id="gameOptionsList"></div>

            <!-- Saved Orders (SAVE_ORDERS_PLAN.md §1.8). Hidden until client/savedOrders.js
                 refreshPanel finds a player who can save right now (any phase but Movement, not
                 waiting, not in replay). Discard deletes the saved copy, then reloads. -->
            <div id="savedOrdersPanel" style="display:none;">
                <h4 class="fv-opt-heading">Saved Orders</h4>
                <p>
                    Keeps the orders you have given this phase so you can finish them
                    later. Committing clears them.
                </p>
                <div class="fv-opt-action">
                    <input type="button" id="savedOrdersDiscard" class="fv-log-chip fv-log-chip--link" value="Discard Saved Orders" disabled>
                    <p id="savedOrdersStatus"></p>
                </div>
            </div>

            <div id="fleetSavePanel">
                <h4 class="fv-opt-heading">Save Fleet</h4>
                <p>
                    Saves your current ships, enhancements, ammo, and battle
                    damage. Load it from the game lobby.
                </p>
                <div class="fv-opt-action">
                    <input type="button" id="fleetSaveButton" class="fv-log-chip fv-log-chip--link" value="Save Current Fleet">
                    <p id="fleetSaveSummary"></p>
                </div>
            </div>
        </div>
    </div>

    <?php
    // No $chattitle on either of these: the chat already sits behind a labelled tab
    // (GAME CHAT / CHAT), so chat.php's head bar would only repeat it and cost a line
    // of the log panel. $chatcompact trims the composer for the same reason — see
    // .fv-chat-compact in styles/chat.css.
    ?>
    <div id="chat" class="logPanelEntry" style="display:none;">
        <?php
            $chatgameid = $gameid;
            $chatelement = "#chat";
            $chatcompact = true;
            include("chat.php")
        ?>
    </div>

    <div id="globalchat" class="logPanelEntry" style="display:none;">
        <?php
            $chatgameid = 0;
            $chatelement = "#globalchat";
            $chatcompact = true;
            include("chat.php")
        ?>
    </div>

<!--    <div id="settings" class="logPanelEntry" style="display:none;">
        <div id="helphide" class="helphide">
        <span title="Show or Hide Vir to help you">
        <img id="helphideimg" src="img/greyvir.jpg" height="30" width="30">
        HELP
        </span>
        </div>
        <span title="Disable or Enable the extra Commit check to end a turn">
        <div id="autocommit" class="autocommit">
        <img id="autocommitimg" src="img/ok.png" height="30" width="30">
        <span id="autocommittext" class="autocommittext">COMMIT</span>
        </span>
        </div>
    </div>-->
    </div><!-- /#logBody -->

    <!-- fleetList.js clones .fleetlistentry (and the .fleetlistline inside it) as its row
         templates, so the originals have to stay in the document. They are parked in a
         hidden wrapper rather than carrying display:none themselves - clone(true) copies
         the style attribute, so a hidden template would clone into hidden rows. -->
    <div id="logtemplates" style="display:none;">
        <div class="fleetlistentry">
            <div class="fleetheader"></div>
            <div class="fleetlist">
                <div class="fleetlistline"></div>
            </div>
        </div>
    </div>
</div>

<div id="global-blocking-overlay" class="blocking-overlay" style="display:none;">
    <span>
        TRANSMITTING ORDERS...<br>
        <span class="blocking-warning">Do not close window</span>
    </span>
</div>
<!--
<div id="global-loading-overlay" class="blocking-overlay" style="display:none;">
    <span>
        LOADING...
    </span>
</div>-->

</body>

</html>
<!-- 
PHP Execution Diagnostics:
Total Time: <?php echo isset($fv_start_timer) ? round((microtime(true) - $fv_start_timer)*1000, 2) : 0; ?> ms
Manager::getTacGamedataJSON Time: <?php echo isset($time_getTacGamedataJSON) ? round($time_getTacGamedataJSON*1000, 2) : 0; ?> ms
  |- getTacGamedata (DB Wrapper): <?php echo isset($GLOBALS['dbg_getTacGamedata']) ? round($GLOBALS['dbg_getTacGamedata']*1000, 2) : 0; ?> ms
       |- getTacGame: <?php echo isset($GLOBALS['dbg_getTacGame']) ? round($GLOBALS['dbg_getTacGame']*1000, 2) : 0; ?> ms
       |- getSlotsInGame: <?php echo isset($GLOBALS['dbg_getSlotsInGame']) ? round($GLOBALS['dbg_getSlotsInGame']*1000, 2) : 0; ?> ms
       |- getTacShips: <?php echo isset($GLOBALS['dbg_getTacShips']) ? round($GLOBALS['dbg_getTacShips']*1000, 2) : 0; ?> ms
       |- onConstructed: <?php echo isset($GLOBALS['dbg_onConstructed']) ? round($GLOBALS['dbg_onConstructed']*1000, 2) : 0; ?> ms
  |- stripForJson: <?php echo isset($GLOBALS['dbg_stripForJson']) ? round($GLOBALS['dbg_stripForJson']*1000, 2) : 0; ?> ms
  |- json_encode: <?php echo isset($GLOBALS['dbg_json_encode']) ? round($GLOBALS['dbg_json_encode']*1000, 2) : 0; ?> ms
BlueprintCache::getStaticShipsJson Time: <?php echo isset($time_getShipsByClass) ? round($time_getShipsByClass*1000, 2) : 0; ?> ms (<?php echo isset($staticShipsJson) ? round(strlen($staticShipsJson)/1024) : 0; ?> KB inlined)
     A warm APCu cache reads ~1ms here; a figure in the tens or hundreds of ms means the cache
     was cold (first load after a deploy) or is unavailable — see source/server/lib/BlueprintCache.php.
-->

