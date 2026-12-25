<?php
require_once 'global.php';

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

if (empty($_SESSION["user"])) {
    header('Location: index.php');
    exit;
}

$campaignId = isset($_GET['id']) ? (int)$_GET['id'] : 0;
if ($campaignId <= 0) {
    header('Location: campaigns.php');
    exit;
}

header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

$userid = (int)$_SESSION["user"];
$playerName = ucfirst(Manager::getPlayerName($userid));
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Fiery Void - Campaign Map</title>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8">
  <link href="<?php echo AssetLoader::getAssetUrl('styles/tokens.css'); ?>" rel="stylesheet" type="text/css">
  <link href="<?php echo AssetLoader::getAssetUrl('styles/base.css'); ?>" rel="stylesheet" type="text/css">
  <link href="<?php echo AssetLoader::getAssetUrl('styles/gamesNew.css'); ?>" rel="stylesheet" type="text/css">
  <link href="<?php echo AssetLoader::getAssetUrl('styles/campaignPlay.css'); ?>" rel="stylesheet" type="text/css">
  <script src="<?php echo AssetLoader::getAssetUrl('client/lib/jquery-4.0.0.min.js'); ?>"></script>
  <script defer src="<?php echo AssetLoader::getAssetUrl('client/campaignPlay/utils.js'); ?>"></script>
  <script defer src="<?php echo AssetLoader::getAssetUrl('client/campaignPlay/icons.js'); ?>"></script>
  <script defer src="<?php echo AssetLoader::getAssetUrl('client/campaignPlay/celestial.js'); ?>"></script>
  <script defer src="<?php echo AssetLoader::getAssetUrl('client/campaignPlay.js'); ?>"></script>
</head>
<body class="cp-body"
      data-campaign-id="<?php echo $campaignId; ?>"
      data-userid="<?php echo $userid; ?>"
      data-username="<?php echo htmlspecialchars($playerName, ENT_QUOTES, 'UTF-8'); ?>">

  <!-- Full-Viewport Galaxy Map Canvas -->
  <canvas id="cpMapCanvas" class="cp-canvas"></canvas>

  <!-- Top-Left Floating HUD Bar -->
  <header class="cp-hud-top">
    <div class="cp-hud-brand">
      <span class="cp-kicker">Fiery Void Campaign</span>
      <h1 id="cpCampaignTitle" class="cp-title">Loading Campaign&hellip;</h1>
    </div>
    <div class="cp-hud-pills">
      <span id="cpTurnBadge" class="cp-pill cp-pill--accent">Turn 1</span>
      <span id="cpPhaseBadge" class="cp-pill cp-pill--phase">Phase</span>
      <span id="cpPhaseReadyBadge" class="cp-pill">0 / 0 Ready</span>
      <span id="cpTreasuryBadge" class="cp-pill cp-pill--gold cp-pill--clickable" title="Click to open Economy Ledger">3000 pts</span>
      <span id="cpFactionBadge" class="cp-pill">Commander: <?php echo htmlspecialchars($playerName, ENT_QUOTES, 'UTF-8'); ?></span>
      <div id="cpCommandMenuWrap" class="cp-dropdown-wrap">
        <button id="btnCommandMenu" type="button" class="cp-mini-btn cp-mini-btn--accent" aria-expanded="false" aria-controls="cpCommandMenu">Command &#9662;</button>
        <div id="cpCommandMenu" class="cp-dropdown-menu" hidden>
          <button id="btnOpenEconomyLedger" type="button" class="cp-dropdown-item">Economy Ledger</button>
          <button id="btnOpenDiplomacy" type="button" class="cp-dropdown-item">Diplomacy &amp; Standings</button>
          <button id="btnOpenFleetManager" type="button" class="cp-dropdown-item">Fleet Manager</button>
          <button id="btnOpenHistory" type="button" class="cp-dropdown-item">Campaign &amp; Battle History</button>
        </div>
      </div>
      <a id="btnOpenFvFleetBuilder" href="gamelobby.php?campaignId=<?php echo $campaignId; ?>" class="cp-btn-link cp-btn-link--accent" hidden>FV Fleet Builder</a>
      <button id="btnEndPhaseTurn" type="button" class="cp-btn-primary" hidden>End Phase</button>
      <div id="cpCmMenuWrap" class="cp-dropdown-wrap" hidden>
        <button id="btnCmFunctions" type="button" class="cp-mini-btn cp-mini-btn--cm" aria-expanded="false" aria-controls="cpCmMenu">CM Functions &#9662;</button>
        <div id="cpCmMenu" class="cp-dropdown-menu" hidden>
          <button id="btnCloseCampaign" type="button" class="cp-dropdown-item cp-dropdown-item--danger">Close Campaign</button>
        </div>
      </div>
      <a href="campaigns.php" class="cp-btn-link">Campaign Hub</a>
    </div>
  </header>

  <!-- Top-Left Phase Flow Indicator Widget -->
  <nav id="cpPhaseFlow" class="cp-phase-flow" aria-label="Campaign Phase Flow"></nav>

  <!-- Phase Special Action Bar (directly under the phases section) -->
  <div id="cpPhaseActionBar" class="cp-phase-action-bar" aria-label="Phase Actions" hidden>
    <button id="btnPhaseActionToggle" type="button" class="cp-phase-action-btn"></button>
  </div>

  <!-- Compact Initial Fleet Banner (shown during campaign_initial phase) -->
  <section id="cpInitialBanner" class="cp-initial-banner" aria-label="Initial Fleet Setup" hidden>
    <div class="cp-initial-banner-text">
      <strong>Initial Fleet Build (3000 pts)</strong>
      <span id="cpInitialBannerMeta">Build your starting fleet in the Fiery Void Fleet Builder, then click End Initial Build when ready.</span>
    </div>
    <div class="cp-initial-banner-actions">
      <a href="gamelobby.php?campaignId=<?php echo $campaignId; ?>" class="cp-btn-primary" style="text-decoration:none;">Open FV Fleet Builder</a>
      <button id="btnCloseInitialBanner" type="button" class="cp-mini-btn" title="Close">&times;</button>
    </div>
  </section>

  <!-- Deploy Ships Panel (shown during campaign_deploy phase, draggable & resizable) -->
  <section id="cpDeployPanel" class="cp-deploy-panel" aria-label="Deploy Ships" hidden>
    <div class="cp-resize-handle cp-resize-e" data-deploy-resize="e" title="Drag to resize width"></div>
    <div class="cp-resize-handle cp-resize-s" data-deploy-resize="s" title="Drag to resize height"></div>
    <div class="cp-resize-handle cp-resize-se" data-deploy-resize="se" title="Drag corner to resize"></div>
    <div class="cp-initial-head">
      <div>
        <span class="cp-kicker">1. Deploy Ships</span>
        <h2 id="cpDeployTitle" class="cp-initial-title">Designate Ship Deployment</h2>
      </div>
      <div class="cp-initial-head-right">
        <span id="cpDeployCountBadge" class="cp-pill cp-pill--gold">0 Un-deployed</span>
        <button id="btnToggleDeployPanel" type="button" class="cp-mini-btn" title="Minimize">&minus;</button>
        <button id="btnCloseDeployPanel" type="button" class="cp-mini-btn" title="Close">&times;</button>
      </div>
    </div>
    <div id="cpDeployStatus" class="cp-status-msg" hidden></div>
    <div id="cpDeployBody" class="cp-deploy-body">
      <p id="cpDeployHelp" class="cp-outliner-meta" style="margin:0 0 8px;">
        Choose which of your owned systems each ship deploys to, then click End Deploy Phase when finished.
      </p>
      <div id="cpDeployList" class="cp-ship-catalog cp-deploy-list"></div>
    </div>
  </section>

  <!-- Combat Resolution Panel (shown during 5. Combat Resolution via Phase Action button) -->
  <section id="cpCombatListPanel" class="cp-deploy-panel cp-combat-list-panel" aria-label="Active Combats" hidden>
    <div class="cp-initial-head">
      <div>
        <span class="cp-kicker">5. Combat Resolution</span>
        <h2 class="cp-initial-title">Current Turn Combats</h2>
      </div>
      <div class="cp-initial-head-right">
        <button id="btnRefreshCombats" type="button" class="cp-mini-btn" title="Refresh live FV battle turn &amp; status">&#8635; Refresh</button>
        <button id="btnCloseCombatListPanel" type="button" class="cp-mini-btn" title="Close">&times;</button>
      </div>
    </div>
    <div id="cpCombatListBody" class="cp-deploy-body"></div>
  </section>

  <!-- Left-Side Object / Hex Details Window -->
  <aside id="cpDetailsPanel" class="cp-details-panel" aria-label="Object Details" hidden>
    <div class="cp-details-head">
      <div class="cp-details-head-left">
        <span id="cpDetailsIcon" class="cp-details-icon"></span>
        <div>
          <span id="cpDetailsKicker" class="cp-kicker">Details</span>
          <div id="cpDetailsTitle" class="cp-details-title">Selection</div>
        </div>
      </div>
      <button id="btnCloseDetails" type="button" class="cp-mini-btn" title="Close Details">&times;</button>
    </div>
    <div id="cpDetailsBody" class="cp-details-body"></div>
  </aside>

  <!-- Right-Side Outliner (Empire Overview) -->
  <aside id="cpOutliner" class="cp-outliner" aria-label="Player Outliner">
    <div class="cp-outliner-head">
      <div>
        <span class="cp-kicker">Outliner</span>
        <div class="cp-outliner-title">Empire Overview</div>
      </div>
      <div class="cp-outliner-head-right">
        <button id="btnToggleOutliner" type="button" class="cp-mini-btn" title="Collapse/Expand Outliner">&minus;</button>
      </div>
    </div>

    <div id="cpOutlinerBody" class="cp-outliner-body">
      <div class="cp-outliner-section">
        <div class="cp-outliner-sec-head">
          <span>Your Systems</span>
          <span id="cpOutlinerCount" class="cp-count">0</span>
        </div>
        <div id="cpOutlinerList" class="cp-outliner-list">
          <div class="cp-empty">Loading owned systems&hellip;</div>
        </div>
      </div>

      <div class="cp-outliner-section">
        <div class="cp-outliner-sec-head">
          <span>Your Fleets &amp; Ships</span>
          <span id="cpFleetShipCount" class="cp-count">0</span>
        </div>
        <div id="cpOutlinerFleets" class="cp-outliner-list">
          <div class="cp-empty">No fleets yet.</div>
        </div>
      </div>
    </div>
  </aside>

  <!-- Large Star System Hex Map Window (opens under the Outliner, resizable) -->
  <section id="cpSystemHexWindow" class="cp-hex-window" aria-label="Star System Hex Map" hidden>
    <div class="cp-resize-handle cp-resize-w" data-resize-dir="w" title="Drag to resize width"></div>
    <div class="cp-resize-handle cp-resize-n" data-resize-dir="n" title="Drag to resize height"></div>
    <div class="cp-resize-handle cp-resize-nw" data-resize-dir="nw" title="Drag corner to resize"></div>
    <div class="cp-hex-window-head">
      <div class="cp-hex-window-title-wrap">
        <span class="cp-kicker">Star System Tactical Hex Map</span>
        <div class="cp-hex-window-title-row">
          <h2 id="cpHexSysName" class="cp-hex-sys-name">System</h2>
          <span id="cpHexOwnerBadge" class="cp-info-tag">Neutral</span>
          <span id="cpHexSysMeta" class="cp-outliner-meta" style="margin:0;"></span>
        </div>
      </div>
      <div class="cp-hex-window-actions">
        <span class="cp-hex-hint" style="margin:0;">Click any numbered hex or icon to inspect details on the left</span>
        <button id="btnHexManageSystem" type="button" class="cp-mini-btn cp-mini-btn--accent" title="Manage shipyard, facilities, and planetary builds in this system" hidden>Manage System</button>
        <button id="btnCloseSystemHex" type="button" class="cp-mini-btn" title="Close System Hex Map">&times;</button>
      </div>
    </div>
    <div id="cpAttackTargetBanner" class="cp-status-msg" style="margin:0;border-radius:0;border-left:none;border-right:none;border-color:rgba(255,110,110,0.55);background:rgba(140,24,28,0.28);color:#ffd2d2;display:flex;align-items:center;justify-content:space-between;gap:10px;" hidden>
      <span id="cpAttackTargetText"></span>
      <button id="btnCancelAttackTarget" type="button" class="cp-mini-btn">Cancel Target Pick</button>
    </div>
    <div class="cp-hex-window-body">
      <div class="cp-hex-main-row">
        <div class="cp-hex-canvas-wrap">
          <canvas id="cpHexCanvas" class="cp-hex-canvas" width="1180" height="660"></canvas>
        </div>

        <!-- Inline Planet View inside the System Window (shown when clicking a planet hex) -->
        <aside id="cpSysPlanetPanel" class="cp-sys-planet-panel" aria-label="Planet Details" hidden>
          <div class="cp-sys-planet-head">
            <div>
              <span class="cp-kicker">Planet View</span>
              <div id="cpSysPlanetName" class="cp-details-title">Planet</div>
            </div>
            <button id="btnCloseSysPlanet" type="button" class="cp-mini-btn" title="Close Planet View">&times;</button>
          </div>
          <div class="cp-sys-planet-canvas-wrap">
            <canvas id="cpSysPlanetCanvas" class="cp-sys-planet-canvas" width="290" height="210"></canvas>
          </div>
          <div id="cpSysPlanetDetails" class="cp-sys-planet-details"></div>
        </aside>
      </div>
      <div id="cpHexLegend" class="cp-hex-legend"></div>
    </div>
  </section>

  <!-- Bottom-Left Zoom Controls -->
  <div class="cp-zoom-bar" aria-label="Map Zoom Controls">
    <button type="button" class="cp-mini-btn" data-cp-zoom="-0.25" title="Zoom Out">&minus;</button>
    <button type="button" class="cp-mini-btn" id="cpZoomReset" title="Reset View">100%</button>
    <button type="button" class="cp-mini-btn" data-cp-zoom="0.25" title="Zoom In">+</button>
    <button type="button" class="cp-mini-btn" id="btnToggleSensors" title="Toggle All Sensor Range Rings">Sensors</button>
    <button type="button" class="cp-mini-btn" id="btnToggleSupply" title="Toggle Supply Line Overlay (Loss % &amp; Pts)">Supply</button>
  </div>

  <!-- Bottom-Center Selected System Quick Info -->
  <div id="cpSystemInfoBar" class="cp-info-bar" hidden>
    <div class="cp-info-main">
      <strong id="cpInfoName">System</strong>
      <span id="cpInfoOwner" class="cp-info-tag">Neutral</span>
    </div>
    <div id="cpInfoStats" class="cp-info-stats"></div>
  </div>

  <!-- System Management Modal (Shipyard ship construction, planetary/orbital facilities, build queue) -->
  <div id="cpSystemManageModal" class="cp-modal" role="dialog" aria-modal="true" aria-labelledby="cpSmTitle" hidden>
    <div class="cp-modal-backdrop" id="cpSmBackdrop"></div>
    <div class="cp-modal-panel cp-sm-panel">
      <div class="cp-initial-head">
        <div>
          <span class="cp-kicker">System Management</span>
          <h2 id="cpSmTitle" class="cp-initial-title">System</h2>
        </div>
        <div class="cp-initial-head-right">
          <span id="cpSmTreasuryBadge" class="cp-pill cp-pill--gold">0 pts</span>
          <button id="btnSmOpenHexView" type="button" class="cp-mini-btn" title="Open System View">System View</button>
          <button id="btnCloseSystemManage" type="button" class="cp-mini-btn" title="Close System Management">&times;</button>
        </div>
      </div>
      <div id="cpSmTabs" class="cp-sm-tabs" role="tablist">
        <button type="button" class="cp-sm-tab is-active" data-sm-tab="overview" role="tab">Overview &amp; Queue</button>
        <button type="button" class="cp-sm-tab" data-sm-tab="shipyard" role="tab">Shipyard (Build Ships)</button>
        <button type="button" class="cp-sm-tab" data-sm-tab="facilities" role="tab">Facilities &amp; Planets</button>
      </div>
      <div id="cpSmStatus" class="cp-status-msg" hidden></div>
      <div id="cpSmBody" class="cp-fm-body"></div>
    </div>
  </div>

  <!-- Economy Ledger Modal (income, expenses, repairs, ship/facility builds, multi-turn projection) -->
  <div id="cpEconomyLedgerModal" class="cp-modal" role="dialog" aria-modal="true" aria-labelledby="cpLedgerTitle" hidden>
    <div class="cp-modal-backdrop" id="cpLedgerBackdrop"></div>
    <div class="cp-modal-panel cp-ledger-panel">
      <div class="cp-initial-head">
        <div>
          <span class="cp-kicker">Imperial Treasury</span>
          <h2 id="cpLedgerTitle" class="cp-initial-title">Economy Ledger</h2>
        </div>
        <div class="cp-initial-head-right">
          <span id="cpLedgerTreasuryBadge" class="cp-pill cp-pill--gold">0 pts</span>
          <button id="btnCloseEconomyLedger" type="button" class="cp-mini-btn" title="Close Economy Ledger">&times;</button>
        </div>
      </div>
      <div id="cpLedgerTabs" class="cp-sm-tabs" role="tablist">
        <button type="button" class="cp-sm-tab is-active" data-ledger-tab="overview" role="tab">Overview &amp; Projection</button>
        <button type="button" class="cp-sm-tab" data-ledger-tab="systems" role="tab">Systems &amp; Income</button>
        <button type="button" class="cp-sm-tab" data-ledger-tab="fleets" role="tab">Fleets &amp; Repairs</button>
        <button type="button" class="cp-sm-tab" data-ledger-tab="supply" role="tab">Supply Network</button>
        <button type="button" class="cp-sm-tab" data-ledger-tab="builds" role="tab">Construction Queue</button>
      </div>
      <div id="cpLedgerBody" class="cp-fm-body"></div>
    </div>
  </div>

  <!-- Campaign & Battle History Modal (accessible anytime from Command -> History) -->
  <div id="cpHistoryModal" class="cp-modal" role="dialog" aria-modal="true" aria-labelledby="cpHistoryTitle" hidden>
    <div class="cp-modal-backdrop" id="cpHistoryBackdrop"></div>
    <div class="cp-modal-panel cp-ledger-panel">
      <div class="cp-initial-head">
        <div>
          <span class="cp-kicker">Imperial Archives</span>
          <h2 id="cpHistoryTitle" class="cp-initial-title">Campaign &amp; Battle History</h2>
        </div>
        <div class="cp-initial-head-right">
          <button id="btnRefreshHistory" type="button" class="cp-mini-btn" title="Refresh History">&#8635; Refresh</button>
          <button id="btnCloseHistory" type="button" class="cp-mini-btn" title="Close History">&times;</button>
        </div>
      </div>
      <div id="cpHistoryTabs" class="cp-sm-tabs" role="tablist">
        <button type="button" class="cp-sm-tab is-active" data-history-tab="battles" role="tab">Battle History</button>
        <button type="button" class="cp-sm-tab" data-history-tab="log" role="tab">Campaign Activity Log</button>
      </div>
      <div id="cpHistoryBody" class="cp-fm-body"></div>
    </div>
  </div>

  <!-- Diplomacy Modal (Players, Races, and Declared Diplomatic Standings) -->
  <div id="cpDiplomacyModal" class="cp-modal" role="dialog" aria-modal="true" aria-labelledby="cpDiplomacyTitle" hidden>
    <div class="cp-modal-backdrop" id="cpDiplomacyBackdrop"></div>
    <div class="cp-modal-panel cp-diplomacy-panel">
      <div class="cp-initial-head">
        <div>
          <span class="cp-kicker">Diplomatic Corps</span>
          <h2 id="cpDiplomacyTitle" class="cp-initial-title">Diplomacy &amp; Standings</h2>
        </div>
        <div class="cp-initial-head-right">
          <button id="btnCloseDiplomacy" type="button" class="cp-mini-btn" title="Close Diplomacy">&times;</button>
        </div>
      </div>
      <div id="cpDiplomacyStatus" class="cp-status-msg" hidden></div>
      <div id="cpDiplomacyBody" class="cp-fm-body"></div>
    </div>
  </div>

  <!-- Combat Declaration / Resolution Modal (Attack or Retreat on contested systems) -->
  <div id="cpCombatDeclareModal" class="cp-modal" role="dialog" aria-modal="true" aria-labelledby="cpCombatTitle" hidden>
    <div class="cp-modal-backdrop" id="cpCombatBackdrop"></div>
    <div class="cp-modal-panel cp-combat-panel">
      <div class="cp-initial-head">
        <div>
          <span id="cpCombatKicker" class="cp-kicker">4. Combat Declaration</span>
          <h2 id="cpCombatTitle" class="cp-initial-title">Contested Star System</h2>
        </div>
        <div class="cp-initial-head-right">
          <button id="btnCloseCombatModal" type="button" class="cp-mini-btn" title="Close">&times;</button>
        </div>
      </div>
      <div id="cpCombatStatus" class="cp-status-msg" hidden></div>
      <div id="cpCombatBody" class="cp-fm-body"></div>
    </div>
  </div>

  <!-- Fleet Manager Modal (group/merge fleets in same hex, inspect fleet & ship status) -->
  <div id="cpFleetManagerModal" class="cp-modal" role="dialog" aria-modal="true" aria-labelledby="cpFmTitle" hidden>
    <div class="cp-modal-backdrop" id="cpFmBackdrop"></div>
    <div class="cp-modal-panel">
      <div class="cp-initial-head">
        <div>
          <span class="cp-kicker">Fleet Command</span>
          <h2 id="cpFmTitle" class="cp-initial-title">Fleet Manager</h2>
        </div>
        <div class="cp-initial-head-right">
          <button id="btnCloseFleetManager" type="button" class="cp-mini-btn" title="Close Fleet Manager">&times;</button>
        </div>
      </div>
      <div id="cpFmStatus" class="cp-status-msg" hidden></div>
      <div id="cpFmBody" class="cp-fm-body"></div>
    </div>
  </div>

  <!-- In-Page Floating Fleet Details Window (draggable & resizable) -->
  <section id="cpFleetInspectWindow" class="cp-inspect-window" aria-label="Fleet Details" hidden>
    <div class="cp-resize-handle cp-resize-e" data-inspect-resize="e" title="Drag to resize width"></div>
    <div class="cp-resize-handle cp-resize-s" data-inspect-resize="s" title="Drag to resize height"></div>
    <div class="cp-resize-handle cp-resize-se" data-inspect-resize="se" title="Drag corner to resize"></div>
    <div class="cp-inspect-head">
      <div>
        <span class="cp-kicker">Fleet Details</span>
        <div id="cpFleetInspectTitle" class="cp-details-title">Fleet Details</div>
      </div>
      <div class="cp-initial-head-right">
        <button id="btnCloseFleetInspect" type="button" class="cp-mini-btn" title="Close Fleet Details">&times;</button>
      </div>
    </div>
    <iframe id="cpFleetInspectFrame" class="cp-inspect-iframe" src="about:blank" title="Fleet Details"></iframe>
  </section>

  <!-- Floating Context Menu when clicking a map object directly -->
  <div id="cpContextMenu" class="cp-context-menu" role="menu" aria-label="Map Object Actions" hidden></div>

</body>
</html>
