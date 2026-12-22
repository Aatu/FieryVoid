<?php
require_once 'global.php';
require_once dirname(__DIR__) . '/server/controller/CampaignDB.php';

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
if (empty($_SESSION["user"])) {
    session_write_close();
    header('Location: index.php');
    exit;
}

$userid = (int)$_SESSION["user"];
session_write_close();

header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

$campaignId = isset($_GET['campaignId']) ? (int)$_GET['campaignId'] : 0;
$fleetId = isset($_GET['fleetId']) ? (int)$_GET['fleetId'] : 0;

if ($campaignId <= 0 || $fleetId <= 0) {
    header('Location: campaigns.php');
    exit;
}

global $database_host, $database_user, $database_password;
$campDb = new CampaignDB($database_host, $database_user, $database_password, 'FVCampaign');
$camp = $campDb->getCampaignDetails($campaignId, $userid);

$targetFleet = null;
foreach ($camp['fleets'] ?? [] as $fl) {
    if ((int)$fl['id'] === $fleetId) {
        $targetFleet = $fl;
        break;
    }
}

if (!$targetFleet) {
    echo '<!DOCTYPE html><html><body style="background:#040c14;color:#f3c4c4;font-family:Arial,sans-serif;padding:24px;">'
        . '<h2>Fleet not found</h2><p>This fleet no longer exists or is empty.</p>'
        . '<button onclick="window.close()">Close Window</button></body></html>';
    exit;
}

// Find fleet owner slot & system metadata
$ownerSlot = null;
foreach ($camp['slots'] ?? [] as $sl) {
    if ($sl['playerId'] === (int)$targetFleet['playerId']) {
        $ownerSlot = $sl;
        break;
    }
}
$sysObj = null;
foreach ($camp['mapConfig']['systems'] ?? [] as $sy) {
    if ((int)$sy['id'] === (int)$targetFleet['systemId']) {
        $sysObj = $sy;
        break;
    }
}

$ownerName = $ownerSlot && !empty($ownerSlot['username']) ? $ownerSlot['username'] : ucfirst(Manager::getPlayerName((int)$targetFleet['playerId']));
$ownerRace = $ownerSlot && !empty($ownerSlot['faction']) ? $ownerSlot['faction'] : 'Unknown';
$ownerColor = ($ownerSlot && !empty($ownerSlot['color'])) ? $ownerSlot['color'] : '#4da6ff';
$sysName = $sysObj ? $sysObj['name'] : ('System #' . $targetFleet['systemId']);
$hexCol = $targetFleet['hexCol'] !== null ? (int)$targetFleet['hexCol'] : 8;
$hexRow = $targetFleet['hexRow'] !== null ? (int)$targetFleet['hexRow'] : 6;
$hexCode = str_pad((string)$hexCol, 2, '0', STR_PAD_LEFT) . str_pad((string)$hexRow, 2, '0', STR_PAD_LEFT);

// Load Fiery Void 3D ship model catalog (img/3d/ships.json) so ships with 3D models show them in the roster
$modelCatalog = [];
$catalogFile = __DIR__ . '/img/3d/ships.json';
if (is_file($catalogFile)) {
    $decoded = json_decode((string)file_get_contents($catalogFile), true);
    if (is_array($decoded)) {
        $modelCatalog = $decoded;
    }
}

// Build real Fiery Void Ship objects for every ship in this fleet, applying stored damage & criticals
$realShips = [];
$rosterMeta = [];
$totalPoints = 0;

foreach ($targetFleet['ships'] ?? [] as $sh) {
    $shipId = (int)$sh['id'];
    $phpclass = (string)$sh['phpclass'];
    $shipName = (string)$sh['name'];
    $shipClass = (string)$sh['shipClass'];
    $pointCost = (int)$sh['pointCost'];
    $hullPercent = (int)$sh['hullPercent'];
    $status = (string)$sh['status'];
    $inSupply = !empty($sh['inSupply']);
    $state = is_array($sh['state'] ?? null) ? $sh['state'] : [];
    $totalPoints += $pointCost;

    $fvShip = null;
    $critCount = 0;
    $critSummary = [];
    $damageTotal = 0;

    if ($phpclass !== '' && class_exists($phpclass)) {
        try {
            $fvShip = new $phpclass($shipId, (int)$targetFleet['playerId'], $shipName, 1);
            $fvShip->id = $shipId;
            $fvShip->userid = (int)$targetFleet['playerId'];
            $fvShip->name = $shipName;
            $fvShip->slot = 1;
            $fvShip->team = 1;

            if ($fvShip instanceof FighterFlight && !empty($state['flightSize'])) {
                $fvShip->flightSize = max(1, (int)$state['flightSize']);
            }
            if (method_exists($fvShip, 'populate')) {
                $fvShip->populate();
            }

            // 1. Apply detailed Fiery Void PreBattleDamage (system damage boxes + critical hits) if present
            $rawPbd = $state['preBattleDamage'] ?? null;
            if (is_array($rawPbd) && !empty($rawPbd)) {
                $cleanPbd = PreBattleDamage::sanitise($fvShip, $rawPbd);
                if (!PreBattleDamage::isEmpty($cleanPbd)) {
                    PreBattleDamage::applyToShip($fvShip, $cleanPbd);
                    $fvShip->preBattleDamage = $cleanPbd;
                    $critDescMap = PreBattleDamage::describeCriticals($cleanPbd);
                    foreach ($cleanPbd['sys'] ?? [] as $sysEntry) {
                        $damageTotal += (int)($sysEntry['d'] ?? 0);
                        foreach ($sysEntry['c'] ?? [] as $cType => $cCnt) {
                            $critCount += (int)$cCnt;
                            $critSummary[] = ($critDescMap[$cType] ?? $cType) . ($cCnt > 1 ? " ×{$cCnt}" : "");
                        }
                    }
                }
            } elseif ($hullPercent < 100 && $hullPercent >= 0) {
                // 2. Fallback: reflect campaign hull_percent directly onto Primary Structure so SCS visibly shows damage
                $primaryStruct = null;
                foreach ($fvShip->systems ?? [] as $sys) {
                    if ($sys instanceof Structure && (int)$sys->location === 0) {
                        $primaryStruct = $sys;
                        break;
                    }
                }
                if (!$primaryStruct) {
                    foreach ($fvShip->systems ?? [] as $sys) {
                        if ($sys instanceof Structure) {
                            $primaryStruct = $sys;
                            break;
                        }
                    }
                }
                if ($primaryStruct && $primaryStruct->maxhealth > 0) {
                    $dmgPts = (int)round($primaryStruct->maxhealth * (100 - $hullPercent) / 100);
                    if ($dmgPts > 0) {
                        $dmgPts = min($dmgPts, $hullPercent <= 0 ? $primaryStruct->maxhealth : max(1, $primaryStruct->maxhealth - 1));
                        $destroyed = ($hullPercent <= 0) ? 1 : 0;
                        $primaryStruct->setDamage(new DamageEntry(
                            -1,
                            $shipId,
                            0,
                            0,
                            $primaryStruct->id,
                            $dmgPts,
                            0,
                            0,
                            0,
                            $destroyed,
                            0,
                            'Campaign hull damage',
                            'PreGame'
                        ));
                        $damageTotal += $dmgPts;
                    }
                }
            }
        } catch (Throwable $e) {
            Debug::error($e);
            $fvShip = null;
        }
    }

    $imagePath = '';
    if ($fvShip !== null && !empty($fvShip->imagePath)) {
        $imagePath = (string)$fvShip->imagePath;
    } elseif (!empty($state['imagePath'])) {
        $imagePath = (string)$state['imagePath'];
    }

    // Look up 3D model path & appearance settings in img/3d/ships.json (faction defaults + per-ship overrides)
    $model3dPath = '';
    $modelMaterials = [];
    $shipFaction = ($fvShip !== null && !empty($fvShip->faction)) ? (string)$fvShip->faction : $ownerRace;
    if ($shipFaction !== '' && isset($modelCatalog['_factions'][$shipFaction]['materials']) && is_array($modelCatalog['_factions'][$shipFaction]['materials'])) {
        foreach ($modelCatalog['_factions'][$shipFaction]['materials'] as $mName => $mHex) {
            if (is_string($mHex) && preg_match('/^#[0-9a-fA-F]{6}$/', $mHex)) {
                $modelMaterials[(string)$mName] = $mHex;
            }
        }
    }

    if ($phpclass !== '') {
        $entry = $modelCatalog[$phpclass] ?? null;
        if ($entry === null) {
            foreach ($modelCatalog as $k => $v) {
                if (strcasecmp($k, $phpclass) === 0 && is_array($v)) {
                    $entry = $v;
                    break;
                }
            }
        }
        if (is_array($entry)) {
            if (!empty($entry['model'])) {
                // Load the exact model file specified in ships.json (do not swap .gltf for an older .glb)
                $candidate = (string)$entry['model'];
                if (is_file(__DIR__ . '/' . ltrim($candidate, '/'))) {
                    $model3dPath = $candidate;
                } else {
                    $glbCandidate = preg_replace('/\.gltf$/i', '.glb', $candidate);
                    if ($glbCandidate && is_file(__DIR__ . '/' . ltrim($glbCandidate, '/'))) {
                        $model3dPath = $glbCandidate;
                    }
                }
            }
            if (!empty($entry['materials']) && is_array($entry['materials'])) {
                foreach ($entry['materials'] as $mName => $mHex) {
                    if (is_string($mHex) && preg_match('/^#[0-9a-fA-F]{6}$/', $mHex)) {
                        $modelMaterials[(string)$mName] = $mHex;
                    }
                }
            }
        }
    }

    // Apply any player-saved Appearance customization materials (from FV Fleet Builder) on top
    if (!empty($state['customization']['materials']) && is_array($state['customization']['materials'])) {
        foreach ($state['customization']['materials'] as $mName => $mHex) {
            if (is_string($mHex) && preg_match('/^#[0-9a-fA-F]{6}$/', $mHex)) {
                $modelMaterials[(string)$mName] = $mHex;
            }
        }
    }

    if ($fvShip !== null) {
        $realShips[] = $fvShip;
    }

    $rosterMeta[] = [
        'id' => $shipId,
        'name' => $shipName,
        'shipClass' => $shipClass,
        'phpclass' => $phpclass,
        'pointCost' => $pointCost,
        'hullPercent' => $hullPercent,
        'status' => $status,
        'inSupply' => $inSupply,
        'critCount' => $critCount,
        'critSummary' => $critSummary,
        'damageTotal' => $damageTotal,
        'imagePath' => $imagePath,
        'model3dPath' => $model3dPath,
        'modelMaterials' => $modelMaterials,
        'hasScs' => $fvShip !== null,
    ];
}

$playerName = ucfirst(Manager::getPlayerName($userid));
$lobbyStubData = (object)[
    'id' => $campaignId,
    'turn' => 0,
    'phase' => -2,
    'activeship' => -1,
    'name' => $camp['name'] . ' — ' . $targetFleet['name'],
    'status' => 'LOBBY',
    'gamespace' => '42x30',
    'background' => '14.PlanetsNear.jpg',
    'description' => '',
    'points' => max(3000, $totalPoints),
    'forPlayer' => $userid,
    'creator' => $userid,
    'rules' => (object)['fleetTest' => 1, 'campaignId' => $campaignId],
    'players' => [
        (object)['id' => $userid, 'name' => $playerName],
    ],
    'slots' => [
        1 => (object)[
            'slot' => 1,
            'team' => 1,
            'name' => $ownerRace,
            'points' => max(3000, $totalPoints),
            'playerid' => (int)$targetFleet['playerId'],
            'playername' => $ownerName,
            'lastphase' => -3,
            'waiting' => false,
            'selected' => true,
            'depx' => -19,
            'depy' => 0,
            'deptype' => 'box',
            'depwidth' => 5,
            'depheight' => 30,
            'depavailable' => 1,
        ],
    ],
    'ships' => $realShips,
    'thisplayer' => $userid,
];

$lobbyStubJSON = json_encode($lobbyStubData, JSON_UNESCAPED_UNICODE);
$rosterJSON = json_encode($rosterMeta, JSON_UNESCAPED_UNICODE);
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Fleet Details: <?php echo htmlspecialchars($targetFleet['name'], ENT_QUOTES, 'UTF-8'); ?> — Fiery Void</title>
  <?php echo AssetLoader::modulePreloadTags('lobby.js'); ?>
  <link href="<?php echo AssetLoader::getAssetUrl('styles/tokens.css'); ?>" rel="stylesheet" type="text/css">
  <link href="<?php echo AssetLoader::getAssetUrl('styles/base.css'); ?>" rel="stylesheet" type="text/css">
  <link href="<?php echo AssetLoader::getAssetUrl('styles/lobby.css'); ?>" rel="stylesheet" type="text/css">
  <link href="<?php echo AssetLoader::getAssetUrl('styles/gamesNew.css'); ?>" rel="stylesheet" type="text/css">
  <link href="<?php echo AssetLoader::getAssetUrl('styles/gameLobby.css'); ?>" rel="stylesheet" type="text/css">
  <script src="<?php echo AssetLoader::getAssetUrl('client/lib/jquery-4.0.0.min.js'); ?>"></script>
  <script>window.assetVersion = "<?php echo AssetLoader::getDeployVersion(); ?>";</script>
  <script defer src="<?php echo AssetLoader::getAssetUrl('client/assetManager.js'); ?>"></script>
  <script src="<?php echo AssetLoader::getAssetUrl('client/lib/jquery-ui-1.14.2.min.js'); ?>"></script>
  <script type="module" src="https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js"></script>
  <script type="module" src="<?php echo AssetLoader::getAssetUrl('client-ts/dist/lobby.js'); ?>"></script>
  <script src="<?php echo AssetLoader::getAssetUrl('client/lobbyStubs.js'); ?>"></script>
  <style>
    html, body.cfi-body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: radial-gradient(circle at 55% 40%, #0a1f30 0%, #02080e 100%);
      color: var(--fv-text);
      font-family: Arial, sans-serif;
    }
    .cfi-layout {
      display: grid;
      grid-template-columns: 330px 1fr;
      grid-template-rows: auto 1fr;
      width: 100vw;
      height: 100vh;
    }
    .cfi-topbar {
      grid-column: 1 / -1;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px 16px;
      padding: 10px 16px;
      background: rgba(11, 22, 32, 0.96);
      border-bottom: 1px solid #2a6b8f;
      z-index: 20;
    }
    .cfi-kicker {
      display: block;
      font-family: var(--fv-display);
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 1.4px;
      text-transform: uppercase;
      color: var(--fv-accent);
    }
    .cfi-title {
      margin: 1px 0 0;
      font-family: var(--fv-hero);
      font-size: 20px;
      font-weight: 400;
      color: var(--fv-text-bright);
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .cfi-dot {
      display: inline-block;
      width: 12px;
      height: 12px;
      border-radius: 3px;
      border: 1px solid rgba(255, 255, 255, 0.5);
    }
    .cfi-pills {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }
    .cfi-pill {
      font-family: var(--fv-mono);
      font-size: 11px;
      padding: 4px 9px;
      border-radius: 3px;
      background: var(--fv-well);
      border: 1px solid var(--fv-line);
      color: var(--fv-text);
    }
    .cfi-btn {
      padding: 6px 12px;
      font-family: var(--fv-display);
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.9px;
      text-transform: uppercase;
      color: var(--fv-text);
      background: rgba(73, 103, 145, 0.3);
      border: 1px solid var(--fv-line-scs);
      border-radius: 3px;
      cursor: pointer;
    }
    .cfi-btn:hover {
      background: rgba(198, 226, 255, 0.18);
      border-color: var(--fv-accent);
      color: #fff;
    }
    .cfi-sidebar {
      display: flex;
      flex-direction: column;
      min-height: 0;
      background: rgba(9, 19, 28, 0.95);
      border-right: 1px solid #2a6b8f;
      z-index: 15;
    }
    .cfi-side-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 12px;
      border-bottom: 1px solid var(--fv-line-soft);
      font-family: var(--fv-display);
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: var(--fv-text-accent);
    }
    .cfi-side-opt {
      padding: 7px 12px;
      border-bottom: 1px solid var(--fv-line-soft);
      font-size: 11px;
      color: var(--fv-text-dim);
      display: flex;
      align-items: center;
      gap: 7px;
    }
    .cfi-roster {
      flex: 1 1 auto;
      overflow-y: auto;
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .cfi-ship-card {
      width: 100%;
      text-align: left;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 10px;
      background: var(--fv-card);
      border: 1px solid var(--fv-line-soft);
      border-radius: 4px;
      color: var(--fv-text);
      cursor: pointer;
      transition: background-color 120ms ease, border-color 120ms ease;
    }
    .cfi-ship-info {
      flex: 1 1 auto;
      min-width: 0;
    }
    .cfi-ship-thumb {
      flex: 0 0 96px;
      width: 96px;
      height: 68px;
      border-radius: 4px;
      border: 1px solid var(--fv-line-soft);
      background: radial-gradient(circle at 50% 50%, #0d2538 0%, #030a11 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      position: relative;
    }
    .cfi-ship-thumb img {
      max-width: 92%;
      max-height: 92%;
      object-fit: contain;
      display: block;
    }
    .cfi-ship-thumb model-viewer {
      width: 100%;
      height: 100%;
      --poster-color: transparent;
      background: transparent;
      pointer-events: none;
    }
    .cfi-3d-tag {
      position: absolute;
      bottom: 2px;
      right: 3px;
      font-family: var(--fv-mono);
      font-size: 8px;
      font-weight: 700;
      padding: 0 3px;
      border-radius: 2px;
      background: rgba(0, 96, 130, 0.85);
      color: #c6f3ff;
      pointer-events: none;
    }
    .cfi-compact-hide {
      display: none !important;
    }
    /* Hide all text inside the SCS body at all sizes while keeping the top ship name header, system icons, health bars & ship art intact */
    #shipWindowsReact [data-ship-window] > :not(:first-child),
    #shipWindowsReact [data-ship-window] > :not(:first-child) * {
      color: transparent !important;
      text-shadow: none !important;
    }
    .cfi-ship-card:hover {
      background: var(--fv-card-hover);
      border-color: var(--fv-line);
    }
    .cfi-ship-card.is-active {
      border-color: var(--fv-accent);
      background: rgba(0, 88, 120, 0.42);
      box-shadow: 0 0 12px rgba(106, 212, 255, 0.2);
    }
    .cfi-ship-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }
    .cfi-ship-name {
      font-size: 13px;
      font-weight: 700;
      color: #ffffff;
    }
    .cfi-ship-pts {
      font-family: var(--fv-mono);
      font-size: 10px;
      color: #ffe89e;
    }
    .cfi-ship-class {
      font-size: 11px;
      color: var(--fv-text-dim);
      margin-top: 2px;
    }
    .cfi-ship-badges {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      margin-top: 6px;
    }
    .cfi-badge {
      font-family: var(--fv-mono);
      font-size: 9.5px;
      padding: 2px 6px;
      border-radius: 2px;
      border: 1px solid var(--fv-line);
      background: rgba(4, 22, 28, 0.85);
      color: #bcebc0;
    }
    .cfi-badge--dmg {
      border-color: #d68a38;
      background: rgba(153, 86, 24, 0.35);
      color: #ffd89e;
    }
    .cfi-badge--crit {
      border-color: #d65454;
      background: rgba(140, 32, 32, 0.45);
      color: #ffcccc;
      font-weight: 700;
    }
    .cfi-stage {
      position: relative;
      display: flex;
      flex-direction: column;
      min-height: 0;
      overflow: hidden;
    }
    .cfi-stage-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 14px;
      background: rgba(9, 20, 30, 0.96);
      border-bottom: 1px solid var(--fv-line-soft);
      flex: 0 0 auto;
      z-index: 10;
    }
    .cfi-mode-group {
      display: inline-flex;
      gap: 4px;
    }
    .cfi-btn.is-active {
      background: rgba(0, 108, 145, 0.92);
      border-color: #8bcaf2;
      color: #ffffff;
    }
    .cfi-scale-widget {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-family: var(--fv-mono);
      font-size: 11px;
      color: var(--fv-text);
    }
    .cfi-scale-range {
      width: 130px;
      accent-color: #6ad4ff;
      cursor: pointer;
    }
    .cfi-stage-viewport {
      position: relative;
      flex: 1 1 auto;
      min-height: 0;
      overflow: auto;
      padding: 14px;
    }
    .cfi-scs-mount {
      position: relative;
      width: 100%;
      min-height: 100%;
      pointer-events: none;
    }
    .cfi-scs-mount > * {
      pointer-events: auto;
    }
    .cfi-stage-hint {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: var(--fv-mono);
      font-size: 12px;
      color: var(--fv-text-dim);
      text-align: center;
      pointer-events: none;
    }
  </style>
</head>
<body class="cfi-body">
  <div class="cfi-layout">
    <header class="cfi-topbar">
      <div>
        <span class="cfi-kicker">Fleet Details &mdash; <?php echo htmlspecialchars($camp['name'], ENT_QUOTES, 'UTF-8'); ?></span>
        <h1 class="cfi-title">
          <span class="cfi-dot" style="background:<?php echo htmlspecialchars($ownerColor, ENT_QUOTES, 'UTF-8'); ?>;"></span>
          <?php echo htmlspecialchars($targetFleet['name'], ENT_QUOTES, 'UTF-8'); ?>
        </h1>
      </div>
      <div class="cfi-pills">
        <span class="cfi-pill"><?php echo htmlspecialchars($ownerName . ' · ' . $ownerRace, ENT_QUOTES, 'UTF-8'); ?></span>
        <span class="cfi-pill"><?php echo htmlspecialchars($sysName . ' · Hex ' . $hexCode, ENT_QUOTES, 'UTF-8'); ?></span>
        <span class="cfi-pill"><?php echo count($rosterMeta); ?> Ship(s) &middot; <?php echo $totalPoints; ?> pts</span>
        <span class="cfi-pill">Status: <?php echo htmlspecialchars($targetFleet['status'] ?? 'ACTIVE', ENT_QUOTES, 'UTF-8'); ?></span>
        <?php if (empty($_GET['embedded'])): ?>
        <button type="button" class="cfi-btn" onclick="window.close()">Close</button>
        <?php endif; ?>
      </div>
    </header>

    <aside class="cfi-sidebar">
      <div class="cfi-side-head">
        <span>Fleet Roster</span>
        <span><?php echo count($rosterMeta); ?> Units</span>
      </div>
      <div id="cfiRoster" class="cfi-roster"></div>
    </aside>

    <main class="cfi-stage">
      <div class="cfi-stage-toolbar">
        <div class="cfi-mode-group" role="group" aria-label="SCS View Mode">
          <button id="btnModeTile" type="button" class="cfi-btn is-active">Tile Mode (All Ships)</button>
          <button id="btnModeSingle" type="button" class="cfi-btn">Single View</button>
        </div>
        <div class="cfi-scale-widget" aria-label="SCS Size Control">
          <span>SCS Size</span>
          <button id="btnScaleDown" type="button" class="cfi-btn" style="padding:3px 8px;" title="Smaller">&minus;</button>
          <input id="cfiScaleRange" type="range" class="cfi-scale-range" min="20" max="150" step="5" value="100">
          <button id="btnScaleUp" type="button" class="cfi-btn" style="padding:3px 8px;" title="Larger">+</button>
          <span id="cfiScaleVal" style="min-width:36px;text-align:right;color:#8bcaf2;">100%</span>
          <button id="btnScaleFit" type="button" class="cfi-btn" style="padding:4px 9px;" title="Auto-fit all visible SCS windows">Fit</button>
        </div>
      </div>

      <div id="cfiViewport" class="cfi-stage-viewport">
        <div id="cfiStageHint" class="cfi-stage-hint">
          Select any ship from the Fleet Roster on the left to inspect its Fiery Void Ship Control Sheet (SCS), damage, and critical hits.
        </div>
        <!-- Real Fiery Void React SCS Mount inside scrollable viewport -->
        <div id="shipWindowsReact" class="cfi-scs-mount"></div>
      </div>
    </main>
  </div>

  <!-- Real Fiery Void System Tooltip Mount (always above everything) -->
  <div id="systemInfoReact" style="position:fixed; inset:0; pointer-events:none; z-index:20000;"></div>

  <script>
    jQuery(function ($) {
      var stubData = <?php echo $lobbyStubJSON; ?>;
      var roster = <?php echo $rosterJSON; ?>;

      if (window.gamedata && typeof window.gamedata.parseServerData === "function") {
        window.gamedata.parseServerData(stubData);
      }

      var shipsById = new Map();
      var viewMode = "tile"; // "tile" | "single"
      var scsScale = 1.0;
      var activeShipId = null;

      function hydrateFleetShips() {
        shipsById.clear();
        (stubData.ships || []).forEach(function (s) {
          if (!s || s.id == null) return;
          var hydrated = (typeof window.Ship === "function") ? new window.Ship(s) : s;
          shipsById.set(Number(s.id), hydrated);
        });
      }

      function getRenderedScsWindows() {
        return $("#shipWindowsReact [data-ship-window]");
      }

      function applyScsBox(el, leftPx, topPx, scaleVal) {
        el.style.setProperty("position", "absolute", "important");
        el.style.setProperty("left", Math.round(leftPx) + "px", "important");
        el.style.setProperty("top", Math.round(topPx) + "px", "important");
        el.style.setProperty("right", "auto", "important");
        el.style.setProperty("bottom", "auto", "important");
        el.style.setProperty("margin", "0", "important");
        el.style.setProperty("transform-origin", "top left", "important");
        el.style.setProperty("transform", "scale(" + scaleVal + ")", "important");
      }

      function syncCompactScsMode() {
        var $wins = getRenderedScsWindows();
        $wins.each(function () {
          var winEl = this;
          var headerEl = winEl.firstElementChild;

          // Always hide side info/chrome boxes (ctrl: Hit Chart / Ship Art / Ship Stats; ew: Hangar Capacity / Notes)
          // at all sizes, leaving ONLY the ship name header and the ship sections/systems grid
          var allEls = winEl.querySelectorAll("div");
          for (var i = 0; i < allEls.length; i++) {
            var el = allEls[i];
            if (headerEl && (el === headerEl || headerEl.contains(el))) continue;
            var ga = window.getComputedStyle(el).gridArea || "";
            var isChromeArea = ga.indexOf("ctrl") === 0 || ga.indexOf("ew") === 0;
            if (!isChromeArea && el.parentElement && el.parentElement.parentElement === winEl) {
              var txtUpper = (el.textContent || "").toUpperCase();
              if ((txtUpper.indexOf("NOTES") !== -1 || txtUpper.indexOf("HANGAR CAPACITY") !== -1) && el.querySelectorAll("img").length === 0) {
                isChromeArea = true;
              }
            }
            if (isChromeArea) {
              el.classList.add("cfi-compact-hide");
            }
          }
        });
      }

      function setScale(pct) {
        var clamped = Math.max(20, Math.min(150, Math.round(pct)));
        scsScale = clamped / 100;
        $("#cfiScaleRange").val(clamped);
        $("#cfiScaleVal").text(clamped + "%");
        syncCompactScsMode();
        layoutScsWindows();
      }

      function layoutScsWindows() {
        var $wins = getRenderedScsWindows();
        var vp = document.getElementById("cfiViewport");
        var mount = document.getElementById("shipWindowsReact");
        if (!vp || !mount) return;

        if ($wins.length === 0) {
          $("#cfiStageHint").show();
          mount.style.minHeight = "100%";
          return;
        }
        $("#cfiStageHint").hide();

        var availW = Math.max(320, vp.clientWidth - 28);
        var availH = Math.max(240, vp.clientHeight - 28);
        var gap = 14;

        if (viewMode === "single") {
          var $w = $wins.last();
          var rawW = $w[0].offsetWidth || 520;
          var rawH = $w[0].offsetHeight || 440;
          var scaledW = rawW * scsScale;
          var scaledH = rawH * scsScale;
          var left = Math.max(0, (availW - scaledW) / 2);
          var top = Math.max(0, (availH - scaledH) / 2);

          applyScsBox($w[0], left, top, scsScale);
          mount.style.minWidth = Math.ceil(left + scaledW + 14) + "px";
          mount.style.minHeight = Math.ceil(top + scaledH + 14) + "px";
          return;
        }

        // Tile Mode: pack all open SCS windows cleanly side-by-side in rows
        var curX = 0;
        var curY = 0;
        var rowH = 0;
        var maxRight = 0;

        $wins.each(function () {
          var el = this;
          var rawW = el.offsetWidth || 520;
          var rawH = el.offsetHeight || 440;
          var sw = rawW * scsScale;
          var sh = rawH * scsScale;

          if (curX > 0 && curX + sw > availW) {
            curX = 0;
            curY += rowH + gap;
            rowH = 0;
          }

          applyScsBox(el, curX, curY, scsScale);

          curX += sw + gap;
          if (curX > maxRight) maxRight = curX;
          if (sh > rowH) rowH = sh;
        });

        mount.style.minWidth = Math.ceil(Math.max(availW, maxRight)) + "px";
        mount.style.minHeight = Math.ceil(curY + rowH + 20) + "px";
      }

      function autoFitScale() {
        var $wins = getRenderedScsWindows();
        var vp = document.getElementById("cfiViewport");
        if (!vp || $wins.length === 0) return;

        var availW = Math.max(320, vp.clientWidth - 28);
        var availH = Math.max(240, vp.clientHeight - 28);
        var sampleW = $wins[0].offsetWidth || 520;
        var sampleH = $wins[0].offsetHeight || 440;

        if (viewMode === "single") {
          var s = Math.min(availW / sampleW, availH / sampleH, 1.35);
          setScale(Math.floor((s * 100) / 5) * 5);
          return;
        }

        // Find the largest scale (in 5% steps from 120% down to 20%) where all tiled ships fit in viewport
        var count = $wins.length;
        var gap = 14;
        var bestPct = 20;
        for (var pct = 120; pct >= 20; pct -= 5) {
          var sc = pct / 100;
          var cols = Math.max(1, Math.floor((availW + gap) / (sampleW * sc + gap)));
          var rows = Math.ceil(count / cols);
          var totalH = rows * (sampleH * sc) + (rows - 1) * gap;
          if (totalH <= availH) {
            bestPct = pct;
            break;
          }
        }
        setScale(bestPct);
      }

      function openShipScs(shipId) {
        var ship = shipsById.get(Number(shipId));
        if (!ship || !window.shipWindowManagerReact) return;

        if (viewMode === "single") {
          window.shipWindowManagerReact.ships = [ship];
          window.shipWindowManagerReact.update();
        } else {
          if (!Array.isArray(window.shipWindowManagerReact.ships)) {
            window.shipWindowManagerReact.ships = [];
          }
          if (window.shipWindowManagerReact.ships.indexOf(ship) === -1) {
            window.shipWindowManagerReact.ships = window.shipWindowManagerReact.ships.concat([ship]);
            window.shipWindowManagerReact.update();
          }
        }

        activeShipId = Number(shipId);
        $(".cfi-ship-card").removeClass("is-active");
        $('.cfi-ship-card[data-ship-id="' + activeShipId + '"]').addClass("is-active");

        setTimeout(function () {
          syncCompactScsMode();
          layoutScsWindows();
        }, 60);
      }

      function switchViewMode(mode) {
        viewMode = mode === "tile" ? "tile" : "single";
        $("#btnModeSingle").toggleClass("is-active", viewMode === "single");
        $("#btnModeTile").toggleClass("is-active", viewMode === "tile");

        if (!window.shipWindowManagerReact) return;

        if (viewMode === "tile") {
          // Put ALL ships in the fleet into shipWindowManagerReact.ships and render them all at once
          var allShips = [];
          roster.forEach(function (item) {
            var sh = shipsById.get(Number(item.id));
            if (sh) allShips.push(sh);
          });
          window.shipWindowManagerReact.ships = allShips;
          window.shipWindowManagerReact.update();
          $(".cfi-ship-card").addClass("is-active");
          setTimeout(function () {
            autoFitScale();
          }, 90);
        } else {
          // Return to single view showing the active (or first) ship at 100%
          var targetId = activeShipId || (roster[0] ? roster[0].id : null);
          if (targetId) {
            scsScale = 1.0;
            $("#cfiScaleRange").val(100);
            $("#cfiScaleVal").text("100%");
            openShipScs(targetId);
          }
        }
      }

      $("#btnModeSingle").on("click", function () { switchViewMode("single"); });
      $("#btnModeTile").on("click", function () { switchViewMode("tile"); });
      $("#cfiScaleRange").on("input change", function () { setScale(parseInt($(this).val(), 10) || 100); });
      $("#btnScaleDown").on("click", function () { setScale(Math.round(scsScale * 100) - 10); });
      $("#btnScaleUp").on("click", function () { setScale(Math.round(scsScale * 100) + 10); });
      $("#btnScaleFit").on("click", autoFitScale);
      window.addEventListener("resize", function () { layoutScsWindows(); });

      function hexToLinearRgba(hex) {
        var m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || "");
        if (!m) return null;
        function srgbToLin(c) {
          var v = parseInt(c, 16) / 255;
          return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        }
        return [srgbToLin(m[1]), srgbToLin(m[2]), srgbToLin(m[3]), 1];
      }

      var $roster = $("#cfiRoster").empty();
      roster.forEach(function (item) {
        var hullCls = item.hullPercent < 100 ? "cfi-badge cfi-badge--dmg" : "cfi-badge";
        var badges = '<span class="' + hullCls + '">Hull ' + item.hullPercent + '%</span>';
        if (item.critCount > 0) {
          badges += '<span class="cfi-badge cfi-badge--crit" title="' + (item.critSummary || []).join(", ") + '">' + item.critCount + ' Crit' + (item.critCount === 1 ? '' : 's') + '</span>';
        }
        badges += '<span class="cfi-badge">' + (item.inSupply ? 'In Supply' : 'No Supply') + '</span>';

        var $card = $('<button type="button" class="cfi-ship-card"></button>')
          .attr("data-ship-id", item.id)
          .on("click", function () { openShipScs(item.id); });

        var $info = $('<div class="cfi-ship-info"></div>').append(
          $('<div class="cfi-ship-top"></div>').append(
            $('<span class="cfi-ship-name"></span>').text(item.name),
            $('<span class="cfi-ship-pts"></span>').text(item.pointCost + " pts")
          ),
          $('<div class="cfi-ship-class"></div>').text(item.shipClass),
          $('<div class="cfi-ship-badges"></div>').html(badges)
        );

        var $thumb = $('<div class="cfi-ship-thumb"></div>');
        if (item.model3dPath) {
          var mv = document.createElement("model-viewer");
          mv.setAttribute("src", item.model3dPath);
          if (item.imagePath) mv.setAttribute("poster", item.imagePath);
          mv.setAttribute("camera-orbit", "-138deg 58deg 105%");
          mv.setAttribute("orientation", "-25deg -95deg 10deg");
          mv.setAttribute("field-of-view", "25deg");
          mv.setAttribute("environment-image", "neutral");
          mv.setAttribute("tone-mapping", "neutral");
          mv.setAttribute("interaction-prompt", "none");
          mv.setAttribute("exposure", "1.9");
          mv.setAttribute("shadow-intensity", "0");
          mv.setAttribute("alt", item.shipClass || item.name);
          if (item.modelMaterials && Object.keys(item.modelMaterials).length > 0) {
            (function (mvEl, matMap) {
              mvEl.addEventListener("load", function () {
                if (!mvEl.model || !mvEl.model.materials) return;
                mvEl.model.materials.forEach(function (mat) {
                  var hex = matMap[mat.name];
                  if (!hex) return;
                  var rgba = hexToLinearRgba(hex);
                  if (rgba && mat.pbrMetallicRoughness) {
                    if (typeof mat.pbrMetallicRoughness.baseColorTexture !== "undefined" && mat.pbrMetallicRoughness.baseColorTexture) {
                      mat.pbrMetallicRoughness.baseColorTexture.setTexture(null);
                    }
                    mat.pbrMetallicRoughness.setBaseColorFactor(rgba);
                  }
                });
              });
            })(mv, item.modelMaterials);
          }
          $thumb.append(mv, '<span class="cfi-3d-tag">3D</span>');
        } else if (item.imagePath) {
          $thumb.append($("<img>").attr("src", item.imagePath).attr("alt", item.shipClass || item.name));
        }

        $card.append($info, $thumb);
        $roster.append($card);
      });

      // Wait briefly for the lobby.js React SCS manager & Ship class bootstrap, then hydrate and open Tile Mode by default
      var attempts = 0;
      var bootTimer = setInterval(function () {
        attempts++;
        if (window.shipWindowManagerReact && typeof window.Ship === "function") {
          clearInterval(bootTimer);
          hydrateFleetShips();
          if (roster.length > 0) {
            switchViewMode("tile");
          }
        } else if (attempts > 50) {
          clearInterval(bootTimer);
        }
      }, 100);
    });
  </script>
</body>
</html>
