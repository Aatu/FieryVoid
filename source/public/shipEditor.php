<?php
// Ship editor: pick a faction and a ship, and see its 3D model as the game's 3D view draws it
// (client-ts/editor/shipEditor.ts), to check a new model. Ships load as in the lobby
// (getFactions.php, gamelobbyloader.php), so only a logged-in player can open it.
require_once 'global.php';

if (!isset($_SESSION["user"]) || $_SESSION["user"] == false) {
    session_write_close();
    header('Location: index.php');
    exit;
}
session_write_close();

header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

// the map pictures, for the background picker (the rim light takes its colour from the picture)
$maps = array_map('basename', glob(__DIR__ . '/img/maps/*.jpg') ?: []);
natsort($maps);
$maps = array_values($maps);

// the models a ship class can be given (img/3d, any depth), for the model panel
$models = array();
$modelDir = __DIR__ . '/img/3d';
if (is_dir($modelDir)) {
    foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($modelDir, FilesystemIterator::SKIP_DOTS)) as $file) {
        // .gltf only, its .bin and pictures beside it: models of a faction share their textures (one narn.png)
        // instead of each .glb carrying its own copy. A class already on a .glb keeps it (modelOptions lists it).
        if (strtolower($file->getExtension()) === 'gltf') {
            $models[] = 'img/3d/' . str_replace('\\', '/', substr($file->getPathname(), strlen($modelDir) + 1));
        }
    }
}
sort($models);

// saving writes into the public folder: a local server only (shipEditorSave.php)
require_once dirname(__DIR__) . '/server/lib/ShipEditorSaving.php';
$canSave = ShipEditorSaving::canSave();
// ship variants (SHIP_VARIANTS_PLAN.md step 5b): the Ship variant panel, for players allowed to make them
$canMakeVariants = false;
try {
    $canMakeVariants = Manager::canMakeVariants((int)$_SESSION['user']);
} catch (Throwable $e) {
    Debug::error($e);
}

// ?showcase=<faction>: the faction's 3D ships in formation (client-ts/editor/showcase.ts), nothing to edit
$showcase = isset($_GET['showcase']) && is_string($_GET['showcase']) && $_GET['showcase'] !== '' ? $_GET['showcase'] : null;

// ?appearance=<phpclass>&faction=<faction>: a player's Appearance window for one ship (client-ts/editor/appearance.ts),
// opened by the lobby in an iframe: only what ships.json lets a player set; Done hands it back to the lobby
$appearance = isset($_GET['appearance'], $_GET['faction']) && is_string($_GET['appearance']) && is_string($_GET['faction'])
    && preg_match('/^[A-Za-z0-9_]+$/', $_GET['appearance']) && $_GET['faction'] !== ''
    ? array('phpclass' => $_GET['appearance'], 'faction' => $_GET['faction']) : null;
?>
<!DOCTYPE HTML>
<html lang="en">
<head>
    <title>Fiery Void - Ship editor</title>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <link href="<?php echo AssetLoader::getAssetUrl('styles/tokens.css'); ?>" rel="stylesheet" type="text/css">
    <link href="<?php echo AssetLoader::getAssetUrl('styles/base.css'); ?>" rel="stylesheet" type="text/css">
    <link href="<?php echo AssetLoader::getAssetUrl('styles/gameLobby.css'); ?>" rel="stylesheet" type="text/css">
    <link href="<?php echo AssetLoader::getAssetUrl('styles/shipEditor.css'); ?>" rel="stylesheet" type="text/css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css">
    <!-- The lobby's client, for the ship window (the Store's "details" window): the same scripts in the
         same order as gamelobby.php with the TS client - jQuery and jQuery UI synchronous, the lobby's
         stand-ins (lobbyStubs.js), then the TS lobby entry, whose DOM-ready bootstrap makes
         window.shipWindowManagerReact. No lobby game is loaded: the editor gives gamedata its ships. -->
<?php if ($appearance === null): ?>
    <script src="<?php echo AssetLoader::getAssetUrl('client/lib/jquery-4.0.0.min.js'); ?>"></script>
    <script>window.assetVersion = "<?php echo AssetLoader::getDeployVersion(); ?>";</script>
    <script defer src="<?php echo AssetLoader::getAssetUrl('client/assetManager.js'); ?>"></script>
    <script src="<?php echo AssetLoader::getAssetUrl('client/lib/jquery-ui-1.14.2.min.js'); ?>"></script>
    <script type="module" src="<?php echo AssetLoader::getAssetUrl('client-ts/dist/lobby.js'); ?>"></script>
    <script src="<?php echo AssetLoader::getAssetUrl('client/lobbyStubs.js'); ?>"></script>
<?php endif; ?>
    <script>window.editorAppearance = <?php echo json_encode($appearance, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT); ?>;</script>
    <script>window.editorMaps = <?php echo json_encode($maps, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT); ?>;</script>
    <script>window.editorCanSave = <?php echo $canSave ? 'true' : 'false'; ?>;</script>
    <script>window.editorCanMakeVariants = <?php echo $canMakeVariants ? 'true' : 'false'; ?>;</script>
    <script>window.editorShowcase = <?php echo json_encode($showcase, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT); ?>;</script>
    <script>window.editorModels = <?php echo json_encode($models, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_SLASHES); ?>;</script>
</head>
<body class="se-page<?php echo $appearance !== null ? ' se-appearance-page' : ''; ?>">
    <div id="background" style="background-image:url(img/maps/<?php echo htmlspecialchars($maps[0] ?? '1.Default.jpg'); ?>)"></div>
    <div id="seView" class="se-view"></div>

<?php if ($appearance !== null): ?>
    <!-- A player's Appearance window (editor/appearance.ts): the ship's player-editable colours -->
    <aside class="se-materials se-appearance">
        <div class="se-system-head">
            <span class="se-system-label">Appearance</span>
            <strong id="seAppearanceShip"></strong>
        </div>
        <p class="se-help">Your colours for this ship. Others in the game see them too.</p>
        <div id="seAppearanceList" class="se-material-list"></div>
        <div id="seAppearanceStatus" class="se-save-status"></div>
        <div class="se-appearance-buttons">
            <button type="button" id="seAppearanceCancel" class="se-small">Cancel</button>
            <button type="button" id="seAppearanceDone" class="se-save">Done</button>
        </div>
        <p class="se-help">Drag: pan &middot; right-drag: turn and tilt &middot; wheel: zoom</p>
    </aside>
<?php elseif ($showcase !== null): ?>
    <aside class="se-panel">
        <header class="se-head">
            <a href="shipEditor.php" class="se-back">&larr; Ship editor</a>
            <h1>Showcase</h1>
        </header>
        <div class="se-step">
            <div id="seShowcaseFaction" class="se-crumb se-showcase-faction"></div>
            <div id="seShowcaseList" class="lb-picker-list se-list se-showcase-list"></div>
        </div>
        <footer class="se-foot">
            <label class="se-field">Background
                <select id="seBackground"></select>
            </label>
            <p class="se-help">Left-drag: pan &middot; right-drag or arrows: turn and tilt &middot; wheel: zoom</p>
        </footer>
    </aside>

    <!-- The faction's palette (editor/factionPalette.ts, img/3d/ships.json "_factions"): each material's default
         colour for the faction's ships; a ship's own colour (the editor's material list) still wins. -->
    <aside id="sePalette" class="se-materials" hidden>
        <div class="se-system-head">
            <span class="se-system-label">Faction colours</span>
        </div>
        <p class="se-help">Each material's colour on every ship of the faction that has no colour of its own for it.</p>
        <div id="sePaletteList" class="se-material-list"></div>
        <button type="button" id="sePaletteSave" class="se-save">Save</button>
        <div id="sePaletteStatus" class="se-save-status"></div>
<?php if (!$canSave): ?>
        <p class="se-help">Saving works on a local server only.</p>
<?php endif; ?>
    </aside>
<?php else: ?>
    <aside class="se-panel">
        <header class="se-head">
            <a href="games.php" class="se-back">&larr; Games</a>
            <h1>Ship editor</h1>
        </header>

        <div id="seFactionStep" class="se-step">
            <div class="lb-picker-search">
                <input id="seFactionSearch" class="lb-input" type="search" placeholder="Search factions" autocomplete="off">
            </div>
            <div id="seFactionList" class="lb-picker-list se-list"></div>
        </div>

        <div id="seShipStep" class="se-step" hidden>
            <div class="se-crumb-row">
                <button type="button" id="seFactionBack" class="se-crumb">&larr; <span id="seFactionName"></span></button>
                <button type="button" id="seShowcase" class="se-small se-showcase" disabled>Showcase</button>
            </div>
            <label class="se-check"><input type="checkbox" id="seModelOnly"> Only ships with a 3D model</label>
            <div id="seShipList" class="lb-picker-list se-list"></div>
        </div>

        <footer class="se-foot">
            <div id="seShipInfo" class="se-info">Pick a faction, then a ship.</div>
<?php if ($canMakeVariants): ?>
            <button type="button" id="seVariantMine" class="se-small se-manage">My ship variants</button>
<?php endif; ?>
            <label class="se-field">Background
                <select id="seBackground"></select>
            </label>
            <p class="se-help">Left-drag: pan &middot; right-drag or arrows: turn and tilt &middot; wheel: zoom</p>
        </footer>
    </aside>

    <!-- System locations (editor/systemPositions.ts), opened by "Manage system locations" with the ship
         window: the selected system's position on the model. On the right, clear of the ship window,
         which docks left for a store ship as in the lobby; X closes both. -->
    <aside id="seSystem" class="se-system" hidden>
        <button type="button" id="seSystemClose" class="se-close" title="Close" aria-label="Close">&times;</button>
        <div class="se-system-head">
            <span class="se-system-label">System location</span>
            <strong id="seSystemName"></strong>
        </div>
        <div id="seSystemFields">
            <div class="se-xyz">
                <label>X <input id="seSystemX" type="number" step="0.1"></label>
                <label>Y <input id="seSystemY" type="number" step="0.1"></label>
                <label>Z <input id="seSystemZ" type="number" step="0.1"></label>
            </div>
            <button type="button" id="seSystemCentre" class="se-small">To model centre</button>
        </div>
        <button type="button" id="seSystemShowAll" class="se-small">Show all system locations</button>
        <p class="se-help">Model coordinates, as in Blender (Z up). The faint sphere shows through the hull, for systems inside the ship.</p>
    </aside>

    <!-- The ship class's model, scale, height and spin (img/3d/ships.json, editor/shipModelPanel.ts) and the
         model's material colours (editor/materialColours.ts), bottom right; Save writes them where the
         game reads them. -->
    <aside id="seModel" class="se-materials" hidden>
        <div class="se-system-head">
            <span class="se-system-label">3D model</span>
        </div>
        <label class="se-field">Model
            <select id="seModelPath"></select>
        </label>
        <div class="se-xyz se-model-size">
            <label>Scale <input id="seModelScale" type="number" step="0.05" min="0.05"></label>
            <label>Height <input id="seModelHeight" type="number" step="1"></label>
        </div>
        <!-- A part that turns on its own (img/3d/ships.json "spin"): the object, its own axis as in
             Blender, turns a minute (negative: the other way). -->
        <div class="se-xyz se-model-spin">
            <label>Spin <select id="seSpinNode"></select></label>
            <label>Axis <select id="seSpinAxis"><option value="x">X</option><option value="y">Y</option><option value="z">Z</option></select></label>
            <label>RPM <input id="seSpinRpm" type="number" step="0.5"></label>
        </div>
        <div id="seMaterials" hidden>
            <div class="se-system-head se-materials-head">
                <span class="se-system-label">Material colours</span>
            </div>
            <div id="seMaterialList" class="se-material-list"></div>
        </div>
        <button type="button" id="seManageSystems" class="se-small se-manage">Manage system locations</button>
        <button type="button" id="seHangarOpen" class="se-small se-manage">Hangar operations</button>
<?php if ($canMakeVariants): ?>
        <button type="button" id="seVariantOpen" class="se-small se-manage">Ship variant</button>
<?php endif; ?>
        <button type="button" id="seSave" class="se-save">Save</button>
        <div id="seSaveStatus" class="se-save-status"></div>
<?php if (!$canSave): ?>
        <p class="se-help">Saving works on a local server only.</p>
<?php endif; ?>
    </aside>

    <!-- Hangar operations (editor/launchPanel.ts, one per tab): how the shown carrier's fighters fly out of its
         hangar in the replay (img/3d/ships.json "launch") or back into it (the launch backwards, "dock": settings of
         its own), each with a test of one of the faction's fighters. The tabs pick which. -->
    <!-- Asteroids (editor/asteroidPanel.ts): the shown asteroid class's procedural look, its own over the default
         (img/3d/ships.json: its entry's "asteroids", "_default"'s); shown with an asteroid class. -->
    <aside id="seAsteroids" class="se-system se-launch" hidden>
        <div class="se-system-head">
            <span class="se-system-label">Procedural asteroids</span>
            <span class="se-help">Highlighted: this class's own; the rest its default.</span>
        </div>
        <div id="seAsteroidFields" class="se-asteroid-fields"></div>
        <button type="button" id="seAsteroidReseed" class="se-small">New rocks</button>
        <button type="button" id="seAsteroidReset" class="se-small">Use default</button>
        <button type="button" id="seAsteroidSave" class="se-save">Save</button>
        <button type="button" id="seAsteroidSaveDefault" class="se-save">Save default</button>
        <div id="seAsteroidStatus" class="se-save-status"></div>
    </aside>

<?php if ($canMakeVariants): ?>
    <!-- Ship variant (editor/variantPanel.ts): the shown class's systems and values, to make a variant of it -->
    <aside id="seVariant" class="se-system se-variant" hidden>
        <button type="button" id="seVariantClose" class="se-close" title="Close" aria-label="Close">&times;</button>
        <div class="se-system-head">
            <span class="se-system-label">Ship variant</span>
        </div>
        <p class="se-help">Changes to this ship's systems and values, saved as your own variant. Locked systems are built by the ship's own code and cannot be changed.</p>
    </aside>
<?php endif; ?>
    <aside id="seHangar" class="se-system se-launch" hidden>
        <button type="button" id="seHangarClose" class="se-close" title="Close" aria-label="Close">&times;</button>
        <div class="se-system-head">
            <span class="se-system-label">Hangar operations</span>
        </div>
        <div class="se-tabs">
            <button type="button" id="seHangarLaunchTab" class="se-tab is-active">Launch</button>
            <button type="button" id="seHangarDockTab" class="se-tab">Docking</button>
        </div>
        <div id="seLaunch">
            <label class="se-field">Hangar <select id="seLaunchHangar"></select></label>
            <div class="se-launch-grid">
                <label>Fighters <input id="seLaunchCount" type="number" min="1" max="12" step="1"></label>
                <label id="seLaunchDirectionRow">Direction <select id="seLaunchDirection"></select></label>
            </div>
            <button type="button" id="seLaunchTest" class="se-save">Test animation</button>
            <div class="se-launch-grid">
                <label>Run <input id="seLaunch_run" type="text" inputmode="decimal"></label>
                <label>Approach <input id="seLaunch_approach" type="text" inputmode="decimal"></label>
                <label>Curve <input id="seLaunch_curve" type="text" inputmode="decimal"></label>
                <label>Lift <input id="seLaunch_lift" type="text" inputmode="decimal"></label>
                <label>Ease <input id="seLaunch_ease" type="text" inputmode="decimal"></label>
                <label>Flight ms <input id="seLaunch_flightMs" type="text" inputmode="decimal"></label>
                <label>Gap ms <input id="seLaunch_gapMs" type="text" inputmode="decimal"></label>
                <label>Start size <input id="seLaunch_startSize" type="text" inputmode="decimal"></label>
                <label>Settle <input id="seLaunch_settle" type="text" inputmode="decimal"></label>
            </div>
            <button type="button" id="seLaunchReset" class="se-small">Use defaults</button>
            <button type="button" id="seLaunchSaveDefaults" class="se-small">Save defaults</button>
            <div id="seLaunchStatus" class="se-save-status"></div>
            <p class="se-help">Run: straight out of the hangar &middot; Approach: lined up before its place &middot; Curve: how wide it swings out after the run (0 tight, 1 wide) &middot; Lift: the curve after the run raised (negative: lowered) - game units, a hex is 86.6. Ease: 1 even speed, higher slows more into place. Start size: the fighter's size at the hangar (0.5: half), full size halfway through its flight. Settle: share of the flight. Highlighted: this ship's own. This ship's settings save with the 3D model panel's Save, back when this closes. Save defaults: the values shown become every ship's defaults.</p>
        </div>
        <div id="seDock" hidden>
            <label class="se-field">Hangar <select id="seDockHangar"></select></label>
            <div class="se-launch-grid">
                <label>Fighters <input id="seDockCount" type="number" min="1" max="12" step="1"></label>
                <label id="seDockDirectionRow">Direction <select id="seDockDirection"></select></label>
            </div>
            <button type="button" id="seDockTest" class="se-save">Test animation</button>
            <div class="se-launch-grid">
                <label>Run <input id="seDock_run" type="text" inputmode="decimal"></label>
                <label>Approach <input id="seDock_approach" type="text" inputmode="decimal"></label>
                <label>Curve <input id="seDock_curve" type="text" inputmode="decimal"></label>
                <label>Lift <input id="seDock_lift" type="text" inputmode="decimal"></label>
                <label>Ease <input id="seDock_ease" type="text" inputmode="decimal"></label>
                <label>Flight ms <input id="seDock_flightMs" type="text" inputmode="decimal"></label>
                <label>Gap ms <input id="seDock_gapMs" type="text" inputmode="decimal"></label>
                <label>Start size <input id="seDock_startSize" type="text" inputmode="decimal"></label>
                <label>Settle <input id="seDock_settle" type="text" inputmode="decimal"></label>
            </div>
            <button type="button" id="seDockReset" class="se-small">Use defaults</button>
            <button type="button" id="seDockSaveDefaults" class="se-small">Save defaults</button>
            <div id="seDockStatus" class="se-save-status"></div>
            <p class="se-help">Docking flies the launch's path backwards, each fighter's nose the way it moves after a turn at the start (Settle: it has turned by 1 - Settle of the flight). Run: straight out of the hangar &middot; Approach: lined up before its place &middot; Curve: how wide it swings out after the run (0 tight, 1 wide) &middot; Lift: the curve after the run raised (negative: lowered) - game units, a hex is 86.6. Ease: 1 even speed, higher slows more into place. Start size: the fighter's size at the hangar (0.5: half), full size halfway through its flight. Settle: share of the flight. Highlighted: this ship's own. This ship's settings save with the 3D model panel's Save, back when this closes. Save defaults: the values shown become every ship's defaults.</p>
        </div>
    </aside>

<?php endif; ?>

    <!-- A material's window (editor/materialWindow.ts), opened by clicking a material in the model panel's colour list
         or the showcase's faction colours: its camo, a texture laid differently on each ship (img/3d/ships.json "camo",
         renderer/modelCamo.ts). In the editor the ship's own settings, else its faction's; in the showcase the faction's. -->
    <aside id="seMaterialWindow" class="se-system se-material-window" hidden>
        <button type="button" id="seMaterialWindowClose" class="se-close" title="Close" aria-label="Close">&times;</button>
        <div class="se-system-head">
            <span class="se-system-label">Material</span>
            <strong id="seMaterialWindowName"></strong>
        </div>
        <!-- its base colour (materialWindow.ts): this level's own, else the level under it's -->
        <div class="se-mw-colour-row">
            <label class="se-check se-mw-colour"><input type="color" id="seMaterialColour"> Base colour</label>
        </div>
        <p id="seMaterialWindowNoTexture" class="se-help" hidden>This material has no texture: no pattern or symbol.</p>
        <div id="seMaterialWindowFields">
            <!-- each field: this level's own value, else the one under it (the editor: the faction's; the showcase: the
                 default); a field set here has a use-default button (materialWindow.ts adds them) -->
            <!-- each section folds (materialWindow.ts: one open at a time) -->
            <details class="se-mw-section" data-section="pattern"><summary>Pattern</summary>
            <label class="se-check"><input type="checkbox" id="seCamoRandom"> Random offset</label>
            <label class="se-check"><input type="checkbox" id="seCamoTurn"> Random quarter turn</label>
            <label class="se-check"><input type="checkbox" id="seCamoMirror"> Random mirror</label>
            <div class="se-xyz">
                <label>Scale <input id="seCamoScale" type="number" step="0.05" min="0.05" max="20"></label>
            </div>
            <button type="button" id="seCamoReroll" class="se-small">Another ship</button>
            </details>
            <!-- A sheet of symbols (renderer/modelDecal.ts): the material's UVs on its top left symbol; shows the one asked for -->
            <details class="se-mw-section" data-section="symbol"><summary>Symbol</summary>
            <label class="se-check"><input type="checkbox" id="seDecalOn"> A sheet of symbols: show one</label>
            <div class="se-xyz">
                <label>Grid <input id="seDecalGrid" type="number" min="1" max="32" step="1"></label>
                <label>Symbol <input id="seDecalSymbol" type="number" min="0" step="1"></label>
            </div>
            <label class="se-check"><input type="checkbox" id="seDecalColourOn"> Symbol colour <input type="color" id="seDecalColour"></label>
            <label class="se-check"><input type="checkbox" id="seDecalClear"> Transparent background</label>
            <label>Opacity <input id="seDecalOpacity" type="number" min="0" max="1" step="0.05"></label>
            <p class="se-help">Symbols count from 0 at the top left, along the rows. The background is the material's colour in the colour list, unless transparent. A symbol replaces the pattern on this material.</p>
            </details>
        </div>
        <!-- Text (renderer/modelText.ts): the ship's name or a short free text drawn on the material (no texture needed) -->
        <div id="seTextFields">
            <details class="se-mw-section" data-section="text"><summary>Text</summary>
            <label class="se-check">Shows <select id="seTextSource"><option value="none">No text</option><option value="name">The ship's name</option><option value="free">Free text</option></select></label>
            <label class="se-check">Text <input id="seTextText" type="text" maxlength="5" size="6"></label>
            <label class="se-check">Font <select id="seTextFont"></select></label>
            <label class="se-check"><input type="checkbox" id="seTextBold"> Bold</label>
            <label class="se-check"><input type="checkbox" id="seTextItalic"> Italic</label>
            <label class="se-check">Colour <input type="color" id="seTextColour"></label>
            <label class="se-check"><input type="checkbox" id="seTextStrokeOn"> Stroke <input type="color" id="seTextStroke"></label>
            <div class="se-xyz">
                <label>Stroke width <input id="seTextStrokeWidth" type="number" min="0" max="0.5" step="0.01"></label>
                <label>Spacing <input id="seTextSpacing" type="number" min="-0.2" max="1" step="0.02"></label>
                <label>Margin <input id="seTextMargin" type="number" min="0" max="0.45" step="0.01"></label>
                <label>Opacity <input id="seTextOpacity" type="number" min="0" max="1" step="0.05"></label>
            </div>
            <label class="se-check">Align <select id="seTextAlign"><option value="left">Left</option><option value="center">Centre</option><option value="right">Right</option></select></label>
            <label class="se-check"><input type="checkbox" id="seTextMirror"> Mirror</label>
            <label class="se-check"><input type="checkbox" id="seTextFlip"> Upside down</label>
            <p class="se-help">Free text: at most 5 characters; players may write their own where allowed (👤). Stroke width, spacing: of the letters' height; margin: of the stencil's. Opacity: 1 solid, 0 gone. Mirror or turn the text if the stencil's UVs run the other way.</p>
            </details>
        </div>
        <!-- Pearl skin (renderer/modelPearl.ts): the ship class's own; its fields made by editor/pearlFields.ts -->
        <div id="sePearlFields">
            <details class="se-mw-section" data-section="pearl"><summary>Pearl skin</summary>
            <div id="sePearlBody"></div>
            </details>
        </div>
        <p id="seMaterialWindowHelp" class="se-help"></p>
    </aside>
    <div id="shipWindowsReact" style="position:fixed; inset:0; pointer-events:none; z-index:10001;"></div>
    <div id="systemInfoReact" style="position:fixed; inset:0; pointer-events:none; z-index:20000;"></div>

    <script type="module" src="<?php echo AssetLoader::getAssetUrl('client-ts/dist/shipEditor.js'); ?>"></script>
</body>
</html>
