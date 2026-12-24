<?php
require_once 'global.php';

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

if (empty($_SESSION["user"])) {
    header('Location: index.php');
    exit;
}

header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

$userid = (int)$_SESSION["user"];
$playerName = Manager::getPlayerName($userid);
$displayName = ucfirst($playerName);
$defaultCampaignName = $displayName . "'s Campaign";
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Fiery Void - Campaign Hub</title>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8">
  <!-- Shared fv design tokens: MUST load before every other stylesheet. -->
  <link href="<?php echo AssetLoader::getAssetUrl('styles/tokens.css'); ?>" rel="stylesheet" type="text/css">
  <link href="<?php echo AssetLoader::getAssetUrl('styles/base.css'); ?>" rel="stylesheet" type="text/css">
  <link href="<?php echo AssetLoader::getAssetUrl('styles/lobby.css'); ?>" rel="stylesheet" type="text/css">
  <link href="<?php echo AssetLoader::getAssetUrl('styles/gamesNew.css'); ?>" rel="stylesheet" type="text/css">
  <link href="<?php echo AssetLoader::getAssetUrl('styles/campaigns.css'); ?>" rel="stylesheet" type="text/css">
  <script src="<?php echo AssetLoader::getAssetUrl('client/lib/jquery-4.0.0.min.js'); ?>"></script>
  <script defer src="<?php echo AssetLoader::getAssetUrl('client/zipCsv.js'); ?>"></script>
  <script defer src="<?php echo AssetLoader::getAssetUrl('client/campaigns/mapGenerator.js'); ?>"></script>
  <script defer src="<?php echo AssetLoader::getAssetUrl('client/campaigns/economyModeler.js'); ?>"></script>
  <script defer src="<?php echo AssetLoader::getAssetUrl('client/campaigns.js'); ?>"></script>
</head>

<body style="background: url('./img/maps/14.PlanetsNear.jpg') no-repeat center center fixed; background-size: cover;"
      data-userid="<?php echo $userid; ?>"
      data-username="<?php echo htmlspecialchars($displayName, ENT_QUOTES, 'UTF-8'); ?>"
      data-default-campaign-name="<?php echo htmlspecialchars($defaultCampaignName, ENT_QUOTES, 'UTF-8'); ?>">
<header class="pageheader">
  <img src="img/logo.png" alt="Fiery Void Logo" class="logo">
  <div class="top-right-row">
    <a href="games.php">Back to Game Lobby</a>
    <a href="logout.php" class="btn btn-primary">Logout</a>
  </div>
</header>

<main class="container cmp-stack">
  <section class="cmp-panel cmp-hero">
    <div class="cmp-panel-head">
      <span>CAMPAIGN COMMAND</span>
      <span class="cmp-panel-meta">Commander: <?php echo htmlspecialchars($displayName, ENT_QUOTES, 'UTF-8'); ?></span>
    </div>

    <h1 class="cmp-hero-title">Campaign Hub</h1>
    <p class="cmp-lead">
      Strategic campaign launcher for Fiery Void. Start a new campaign, continue an active campaign as a player,
      or manage sectors, factions, and tactical battle generation as a Campaign Master (CM).
    </p>

    <div class="cmp-layers-grid" aria-label="Planned Campaign Layers">
      <div class="cmp-layer-card">
        <div class="cmp-layer-head">
          <span class="cmp-layer-name">Map Layer</span>
          <span class="cmp-badge">Planned</span>
        </div>
        <p class="cmp-layer-desc">Sector hex/node map, star systems, fleet movement, and territory control.</p>
      </div>
      <div class="cmp-layer-card">
        <div class="cmp-layer-head">
          <span class="cmp-layer-name">Economics Layer</span>
          <span class="cmp-badge">Planned</span>
        </div>
        <p class="cmp-layer-desc">Resource income, shipyard production, fleet upkeep, and logistics.</p>
      </div>
      <div class="cmp-layer-card">
        <div class="cmp-layer-head">
          <span class="cmp-layer-name">Diplomacy Layer</span>
          <span class="cmp-badge">Planned</span>
        </div>
        <p class="cmp-layer-desc">Treaties, alliances, trade pacts, and declarations of war.</p>
      </div>
      <div class="cmp-layer-card">
        <div class="cmp-layer-head">
          <span class="cmp-layer-name">Tactical Layer</span>
          <span class="cmp-badge">Planned</span>
        </div>
        <p class="cmp-layer-desc">Generate, initiate, and resolve battles directly in Fiery Void.</p>
      </div>
    </div>
  </section>

  <section class="cmp-panel">
    <div class="cmp-panel-head">
      <span>CAMPAIGN OPERATIONS</span>
      <span class="cmp-panel-meta">Launch Point</span>
    </div>

    <div class="cmp-hub-grid">
      <section class="cmp-col" aria-labelledby="yourCampaignsHead">
        <div class="cmp-col-head" id="yourCampaignsHead">
          <span>Your Campaigns</span>
          <span id="cmpYourCountBadge" class="cmp-count-badge">0 Active</span>
        </div>
        <div class="cmp-well">
          <div id="cmpYourList" class="cmp-list">
            <div class="cmp-empty">
              <strong>No Active Campaigns</strong>
              <span>Campaigns you are playing in or managing as CM will appear here with a turn-ready indicator and a left-side Open button.</span>
            </div>
          </div>
        </div>
      </section>

      <section class="cmp-col" aria-labelledby="joinCampaignsHead">
        <div class="cmp-col-head" id="joinCampaignsHead">
          <span>Join Campaigns</span>
          <span id="cmpJoinCountBadge" class="cmp-count-badge">0 Open</span>
        </div>
        <div class="cmp-well">
          <div id="cmpJoinList" class="cmp-list">
            <div class="cmp-empty">
              <strong>No Open Campaigns</strong>
              <span>Campaigns with open slots or invitations sent to you will appear here so you can join.</span>
            </div>
          </div>
        </div>
      </section>

      <section class="cmp-col" aria-labelledby="recentCampaignsHead">
        <div class="cmp-col-head" id="recentCampaignsHead">
          <span>Recent Campaign Activity</span>
          <span class="cmp-count-badge">Activity</span>
        </div>
        <div class="cmp-well">
          <div id="cmpRecentList" class="cmp-list">
            <div class="cmp-empty">
              <strong>No Recent Activity</strong>
              <span>Campaigns with recent phase changes will appear here so any player can look in and see public campaign info.</span>
            </div>
          </div>
          <button class="cmp-btn" type="button" disabled title="Campaign browser will be implemented in a future step">
            Browse All Campaigns (Coming Soon)
          </button>
        </div>
      </section>

      <div class="cmp-col cmp-actions">
        <div class="cmp-col-head"><span>Actions</span></div>
        <button id="btnNewCampaign" class="cmp-btn cmp-btn--create" type="button">
          New Campaign
        </button>
      </div>
    </div>
  </section>
</main>

<!-- ── Campaign Setup Modal ─────────────────────────────────────────────────── -->
<div id="campaignSetupModal" class="cmp-modal" role="dialog" aria-modal="true" aria-labelledby="campaignSetupTitle" hidden>
  <div class="cmp-modal-backdrop" data-close-modal="campaignSetupModal"></div>
  <div class="cmp-modal-panel cmp-modal-panel--wide">
    <div class="cmp-modal-head">
      <div>
        <span class="cmp-modal-kicker">Campaign Setup</span>
        <h2 id="campaignSetupTitle" class="cmp-modal-title">New Campaign Configuration</h2>
      </div>
      <button type="button" class="cmp-modal-close" data-close-modal="campaignSetupModal" aria-label="Close Campaign Setup">&times;</button>
    </div>

    <div class="cmp-modal-body">
      <div id="cmpSetupStatus" class="cmp-status-banner" hidden></div>

      <div class="cmp-setup-grid">
        <!-- Left Column: Core Settings + Player Slots -->
        <div class="cmp-setup-col">
          <div class="cmp-field-row">
            <div class="cmp-field cmp-field--grow">
              <label for="cmpNameInput" class="cmp-label">Campaign Name</label>
              <input id="cmpNameInput" type="text" class="cmp-input" maxlength="80" placeholder="Enter campaign name">
            </div>
            <div class="cmp-field cmp-field--players">
              <label for="cmpPlayerCountInput" class="cmp-label">Players</label>
              <input id="cmpPlayerCountInput" type="number" class="cmp-input" min="2" max="16" value="4">
            </div>
          </div>

          <div class="cmp-field">
            <label for="cmpRuleSet" class="cmp-label">Rule Set</label>
            <select id="cmpRuleSet" class="cmp-input">
              <option value="fv_test_campaign" selected>FV Test Campaign</option>
            </select>
          </div>

          <div class="cmp-section-block">
            <div class="cmp-section-head">
              <span>Player Slots &amp; FV Invites</span>
              <span id="cmpSlotsSummary" class="cmp-section-meta">1 / 4 Assigned</span>
            </div>
            <p class="cmp-help-text">
              You are automatically assigned as the <strong>Campaign Master (CM)</strong> in Slot 1. Invite Fiery Void players to reserve slots, or leave slots open.
            </p>
            <div id="cmpSlotsList" class="cmp-slots-list"></div>
          </div>

          <div class="cmp-section-block">
            <div class="cmp-section-head">
              <span>Campaign Economy &amp; Fleet Caps</span>
              <button id="btnOpenEconomySetup" type="button" class="cmp-mini-btn cmp-mini-btn--accent">Configure Economy &amp; Model</button>
            </div>
            <div id="cmpSetupEconomySummary" class="cmp-econ-summary-box"></div>
          </div>
        </div>

        <!-- Right Column: Accepted Races + Map Preview -->
        <div class="cmp-setup-col">
          <div class="cmp-section-block">
            <div class="cmp-section-head">
              <span>Accepted Races / Factions</span>
              <span id="cmpRacesSummary" class="cmp-section-meta">Loading&hellip;</span>
            </div>
            <div class="cmp-races-filters">
              <label class="cmp-filter-check cmp-filter-check--custom">
                <input id="cmpShowCustomRaces" type="checkbox">
                <span>Show Custom Races</span>
              </label>
              <div class="cmp-tier-checks" aria-label="Filter by Race Tier">
                <label class="cmp-filter-check"><input type="checkbox" class="cmp-tier-checkbox" data-tier="1" checked><span>Tier 1</span></label>
                <label class="cmp-filter-check"><input type="checkbox" class="cmp-tier-checkbox" data-tier="2" checked><span>Tier 2</span></label>
                <label class="cmp-filter-check"><input type="checkbox" class="cmp-tier-checkbox" data-tier="3" checked><span>Tier 3</span></label>
                <label class="cmp-filter-check"><input type="checkbox" class="cmp-tier-checkbox" data-tier="ancient"><span>Ancient</span></label>
                <label class="cmp-filter-check"><input type="checkbox" class="cmp-tier-checkbox" data-tier="other"><span>Other</span></label>
              </div>
            </div>
            <div class="cmp-races-toolbar">
              <input id="cmpRaceSearch" type="text" class="cmp-input cmp-input--sm" placeholder="Filter races...">
              <button id="btnRacesAll" type="button" class="cmp-mini-btn">All</button>
              <button id="btnRacesNone" type="button" class="cmp-mini-btn">None</button>
            </div>
            <div id="cmpRacesList" class="cmp-races-list">
              <div class="cmp-races-loading">Loading Fiery Void factions&hellip;</div>
            </div>
          </div>

          <div class="cmp-section-block">
            <div class="cmp-section-head">
              <span>Campaign Map Preview</span>
              <button id="btnOpenMapSetup" type="button" class="cmp-mini-btn cmp-mini-btn--accent">Setup Campaign Map</button>
            </div>
            <div class="cmp-preview-box">
              <div id="cmpSetupMapPreviewWrap" class="cmp-preview-canvas-wrap" title="Drag bottom-right corner to resize map preview">
                <canvas id="cmpSetupMapPreview" width="820" height="420"></canvas>
              </div>
              <div id="cmpSetupMapSummary" class="cmp-preview-meta"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="cmp-modal-foot">
      <div style="display:flex;gap:6px;margin-right:auto;">
        <button id="btnExportCampaignSettings" type="button" class="cmp-mini-btn" title="Export all campaign setup, map, and economy/supply settings to JSON">Export Settings</button>
        <button id="btnImportCampaignSettings" type="button" class="cmp-mini-btn" title="Import campaign settings from a previously exported JSON file">Import Settings</button>
        <input id="cmpImportSettingsFile" type="file" accept=".json,application/json" hidden>
      </div>
      <button type="button" class="cmp-btn cmp-btn--inline" data-close-modal="campaignSetupModal">Cancel</button>
      <button id="btnCreateCampaignSubmit" type="button" class="cmp-btn cmp-btn--create cmp-btn--inline">Generate Campaign</button>
    </div>
  </div>
</div>

<!-- ── Campaign Economy Setup & Modeler Modal ───────────────────────────────── -->
<div id="campaignEconomyModal" class="cmp-modal cmp-modal--top" role="dialog" aria-modal="true" aria-labelledby="campaignEconomyTitle" hidden>
  <div class="cmp-modal-backdrop" data-close-modal="campaignEconomyModal"></div>
  <div class="cmp-modal-panel cmp-modal-panel--wide cmp-modal-panel--economy">
    <div class="cmp-modal-head">
      <div>
        <span class="cmp-modal-kicker">Economics Layer Studio</span>
        <h2 id="campaignEconomyTitle" class="cmp-modal-title">Campaign Economy &amp; Fleet Modeler</h2>
      </div>
      <div class="cmp-modal-head-actions">
        <button id="btnResetEconomyDefaults" type="button" class="cmp-mini-btn">Reset Defaults</button>
        <button type="button" class="cmp-modal-close" data-close-modal="campaignEconomyModal" aria-label="Close Economy Setup">&times;</button>
      </div>
    </div>

    <div class="cmp-modal-body">
      <div class="cmp-econ-grid">
        <!-- Left Column: Editable Economic Parameters -->
        <div class="cmp-econ-col">
          <div class="cmp-section-block">
            <div class="cmp-section-head">
              <span>Fleet &amp; Upkeep Rules</span>
              <span class="cmp-section-meta">Calculated in Clean Up Phase</span>
            </div>
            <div class="cmp-econ-form-grid">
              <div class="cmp-field">
                <label for="cmpEconInitialFleet" class="cmp-label">Starting Credits / Fleet (pts)</label>
                <input id="cmpEconInitialFleet" type="number" class="cmp-input cmp-input--sm" min="500" max="20000" step="100" value="3000">
              </div>
              <div class="cmp-field">
                <label for="cmpEconBaseFleet" class="cmp-label">Base Fleet Limit — HQ Lv 1 (pts)</label>
                <input id="cmpEconBaseFleet" type="number" class="cmp-input cmp-input--sm" min="500" max="20000" step="100" value="3000">
              </div>
              <div class="cmp-field">
                <label for="cmpEconHqSizeBonus" class="cmp-label">Fleet HQ Size Bonus (/lvl)</label>
                <input id="cmpEconHqSizeBonus" type="number" class="cmp-input cmp-input--sm" min="0" max="5000" step="100" value="500">
              </div>
              <div class="cmp-field">
                <label for="cmpEconHqMaxLevel" class="cmp-label">Fleet HQ Max Level</label>
                <input id="cmpEconHqMaxLevel" type="number" class="cmp-input cmp-input--sm" min="1" max="8" step="1" value="4">
              </div>
              <div class="cmp-field">
                <label for="cmpEconUpkeepPct" class="cmp-label">Base Ship Upkeep (%)</label>
                <input id="cmpEconUpkeepPct" type="number" class="cmp-input cmp-input--sm" min="0" max="50" step="1" value="10">
              </div>
              <div class="cmp-field">
                <label for="cmpEconHqUpkeepBasePct" class="cmp-label">Fleet HQ Upkeep Base (% at Lv 2)</label>
                <input id="cmpEconHqUpkeepBasePct" type="number" class="cmp-input cmp-input--sm" min="0" max="20" step="0.5" value="2">
              </div>
              <div class="cmp-field">
                <label for="cmpEconSdfSize" class="cmp-label">System Defense Fleet (pts)</label>
                <input id="cmpEconSdfSize" type="number" class="cmp-input cmp-input--sm" min="0" max="5000" step="50" value="800">
              </div>
              <div class="cmp-field">
                <label for="cmpEconRaidFleetSize" class="cmp-label">Raid Commander Cap (pts)</label>
                <input id="cmpEconRaidFleetSize" type="number" class="cmp-input cmp-input--sm" min="200" max="10000" step="100" value="1200">
              </div>
              <div class="cmp-field">
                <label for="cmpEconCpuDefenseLevel" class="cmp-label">CPU Defense Difficulty</label>
                <select id="cmpEconCpuDefenseLevel" class="cmp-input cmp-input--sm">
                  <option value="normal" selected>Normal</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
            </div>
          </div>

          <div class="cmp-section-block">
            <div class="cmp-section-head">
              <span>Colony Tiers &amp; Expansion</span>
              <span class="cmp-section-meta">3 Levels: Outpost &rarr; Colony &rarr; Homeworld</span>
            </div>
            <div class="cmp-econ-form-grid">
              <div class="cmp-field">
                <label for="cmpEconHwIncome" class="cmp-label">Homeworld Income (/turn)</label>
                <input id="cmpEconHwIncome" type="number" class="cmp-input cmp-input--sm" min="0" max="5000" step="25" value="400">
              </div>
              <div class="cmp-field">
                <label for="cmpEconColonyIncome" class="cmp-label">Colony Base Income (/turn)</label>
                <input id="cmpEconColonyIncome" type="number" class="cmp-input cmp-input--sm" min="0" max="2000" step="10" value="150">
              </div>
              <div class="cmp-field">
                <label for="cmpEconOutpostUpkeep" class="cmp-label">Outpost Upkeep (/turn)</label>
                <input id="cmpEconOutpostUpkeep" type="number" class="cmp-input cmp-input--sm" min="0" max="500" step="10" value="50">
              </div>
              <div class="cmp-field">
                <label for="cmpEconFoundOutpost" class="cmp-label">Found Outpost Cost (pts)</label>
                <input id="cmpEconFoundOutpost" type="number" class="cmp-input cmp-input--sm" min="0" max="2000" step="25" value="200">
              </div>
              <div class="cmp-field">
                <label for="cmpEconUpgradeColony" class="cmp-label">Outpost &rarr; Colony Cost (pts)</label>
                <input id="cmpEconUpgradeColony" type="number" class="cmp-input cmp-input--sm" min="0" max="5000" step="25" value="600">
              </div>
            </div>
          </div>

          <div class="cmp-section-block">
            <div class="cmp-section-head">
              <span>Supply Network &amp; Logistics</span>
              <span class="cmp-section-meta">Fighters, missiles &amp; std repairs &middot; Buffer: 0/2/4/6%</span>
            </div>
            <div class="cmp-econ-form-grid">
              <div class="cmp-field">
                <label for="cmpEconSupplyBase" class="cmp-label">Supply Base Lv 1 (pts)</label>
                <input id="cmpEconSupplyBase" type="number" class="cmp-input cmp-input--sm" min="50" max="5000" step="25" value="300">
              </div>
              <div class="cmp-field">
                <label for="cmpEconSupplyLevelBonus" class="cmp-label">Supply Bonus / Level (pts)</label>
                <input id="cmpEconSupplyLevelBonus" type="number" class="cmp-input cmp-input--sm" min="0" max="2000" step="25" value="200">
              </div>
              <div class="cmp-field">
                <label for="cmpEconSupplyNonGateLoss" class="cmp-label">Non-Gate Loss (%/1u)</label>
                <input id="cmpEconSupplyNonGateLoss" type="number" class="cmp-input cmp-input--sm" min="0" max="50" step="1" value="10">
              </div>
              <div class="cmp-field">
                <label for="cmpEconSupplyGateLoss" class="cmp-label">Jump Gate Loss (%/hop)</label>
                <input id="cmpEconSupplyGateLoss" type="number" class="cmp-input cmp-input--sm" min="0" max="25" step="1" value="0">
              </div>
            </div>
          </div>

          <div class="cmp-section-block">
            <div class="cmp-section-head">
              <span>Planet Quality Multipliers</span>
              <span class="cmp-section-meta">Applies to Colonies (HW fixed 1.0&times;)</span>
            </div>
            <div class="cmp-econ-quality-grid">
              <div class="cmp-field">
                <label for="cmpEconQPoor" class="cmp-label">Poor</label>
                <input id="cmpEconQPoor" type="number" class="cmp-input cmp-input--sm" min="0.1" max="3.0" step="0.1" value="0.6">
                <span id="cmpEconQPoorVal" class="cmp-econ-q-val">90/t</span>
              </div>
              <div class="cmp-field">
                <label for="cmpEconQMarginal" class="cmp-label">Marginal</label>
                <input id="cmpEconQMarginal" type="number" class="cmp-input cmp-input--sm" min="0.1" max="3.0" step="0.1" value="0.8">
                <span id="cmpEconQMarginalVal" class="cmp-econ-q-val">120/t</span>
              </div>
              <div class="cmp-field">
                <label for="cmpEconQStandard" class="cmp-label">Standard</label>
                <input id="cmpEconQStandard" type="number" class="cmp-input cmp-input--sm" min="0.1" max="3.0" step="0.1" value="1.0">
                <span id="cmpEconQStandardVal" class="cmp-econ-q-val">150/t</span>
              </div>
              <div class="cmp-field">
                <label for="cmpEconQRich" class="cmp-label">Rich</label>
                <input id="cmpEconQRich" type="number" class="cmp-input cmp-input--sm" min="0.1" max="3.0" step="0.1" value="1.2">
                <span id="cmpEconQRichVal" class="cmp-econ-q-val">180/t</span>
              </div>
              <div class="cmp-field">
                <label for="cmpEconQPristine" class="cmp-label">Pristine</label>
                <input id="cmpEconQPristine" type="number" class="cmp-input cmp-input--sm" min="0.1" max="3.0" step="0.1" value="1.4">
                <span id="cmpEconQPristineVal" class="cmp-econ-q-val">210/t</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Right Column: Live Economy & Fleet Modeler -->
        <div class="cmp-econ-col">
          <div class="cmp-section-block cmp-econ-model-panel">
            <div class="cmp-section-head">
              <span>Live Economy Modeler (Equal Planets / Player)</span>
              <div class="cmp-econ-sdf-select-wrap">
                <label for="cmpEconModelSdfMode" class="cmp-label" style="margin:0;">Defense Garrisons:</label>
                <select id="cmpEconModelSdfMode" class="cmp-input cmp-input--sm">
                  <option value="border" selected>Border Worlds (up to 6)</option>
                  <option value="none">None (0 SDFs)</option>
                  <option value="half">Half of Planets</option>
                  <option value="all">All Planets</option>
                </select>
              </div>
            </div>

            <div id="cmpEconModelMapMeta" class="cmp-econ-map-meta"></div>
            <div id="cmpEconModelKpis" class="cmp-econ-kpi-grid"></div>

            <div class="cmp-econ-bar-wrap">
              <div class="cmp-econ-bar-head">
                <span>Equal-Share Gross Allocation (War Economy)</span>
                <span id="cmpEconBarCaption" class="cmp-section-meta"></span>
              </div>
              <div id="cmpEconAllocBar" class="cmp-econ-bar"></div>
              <div id="cmpEconAllocLegend" class="cmp-econ-bar-legend"></div>
            </div>

            <div class="cmp-econ-table-wrap">
              <div class="cmp-section-head" style="margin-bottom:6px;">
                <span>Fleet HQ Progression &amp; Expectations</span>
                <span id="cmpEconTableSub" class="cmp-section-meta"></span>
              </div>
              <table class="cmp-econ-table">
                <thead>
                  <tr>
                    <th>Fleet HQ Tier</th>
                    <th>Upkeep</th>
                    <th>Planets (Break-Even)</th>
                    <th>Planets (10t Rebuild)</th>
                    <th>Equal Share Fit</th>
                  </tr>
                </thead>
                <tbody id="cmpEconFleetTableBody"></tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="cmp-modal-foot">
      <button type="button" class="cmp-btn cmp-btn--inline" data-close-modal="campaignEconomyModal">Cancel</button>
      <button id="btnSaveEconomySetup" type="button" class="cmp-btn cmp-btn--create cmp-btn--inline">Save Economy Settings</button>
    </div>
  </div>
</div>

<!-- ── Campaign Map Setup Modal (Separate Window) ───────────────────────────── -->
<div id="campaignMapModal" class="cmp-modal cmp-modal--top" role="dialog" aria-modal="true" aria-labelledby="campaignMapTitle" hidden>
  <div class="cmp-modal-backdrop" data-close-modal="campaignMapModal"></div>
  <div class="cmp-modal-panel cmp-modal-panel--map-editor">
    <div class="cmp-modal-head">
      <div>
        <span class="cmp-modal-kicker">Map Layer Studio</span>
        <h2 id="campaignMapTitle" class="cmp-modal-title">Campaign Map Setup</h2>
      </div>
      <div class="cmp-tool-group">
        <button id="btnToggleMapPanels" type="button" class="cmp-mini-btn" hidden title="Show or hide floating tool panels">Hide Panels</button>
        <button id="btnToggleMapFullscreen" type="button" class="cmp-mini-btn cmp-mini-btn--accent" title="Open Map Studio on a full-screen map with floating anchored tools">Expand Map</button>
        <button type="button" class="cmp-modal-close" data-close-modal="campaignMapModal" aria-label="Close Map Setup">&times;</button>
      </div>
    </div>

    <div class="cmp-modal-body">
      <div id="cmpMapStatus" class="cmp-status-banner" hidden></div>

      <div class="cmp-map-editor-grid">
        <!-- Left Sidebar: Top-Level Tabs -->
        <div class="cmp-map-sidebar">
          <div class="cmp-tabs cmp-tabs--two" role="tablist">
            <button type="button" class="cmp-tab is-active" data-map-tab="generator">Generator</button>
            <button type="button" class="cmp-tab" data-map-tab="universe">Customize Map</button>
          </div>

          <!-- Tab 1: Global Generator -->
          <div class="cmp-tab-pane is-active" data-map-pane="generator">
            <div class="cmp-section-head">
              <span>Map Dimensions</span>
              <div class="cmp-preset-group">
                <button type="button" class="cmp-mini-btn" data-map-preset="small">Small</button>
                <button type="button" class="cmp-mini-btn" data-map-preset="medium">Medium</button>
                <button type="button" class="cmp-mini-btn" data-map-preset="large">Large</button>
              </div>
            </div>

            <div class="cmp-field-row">
              <div class="cmp-field cmp-field--grow">
                <label for="cmpMapWidth" class="cmp-label">Width (Sectors)</label>
                <input id="cmpMapWidth" type="number" class="cmp-input cmp-input--sm" min="6" max="100" value="12">
              </div>
              <div class="cmp-field cmp-field--grow">
                <label for="cmpMapHeight" class="cmp-label">Height (Sectors)</label>
                <input id="cmpMapHeight" type="number" class="cmp-input cmp-input--sm" min="4" max="100" value="8">
              </div>
            </div>

            <div class="cmp-field">
              <div class="cmp-label-row">
                <label for="cmpStarSystems" class="cmp-label">Star Systems</label>
                <span id="cmpStarSystemsVal" class="cmp-val-readout">18</span>
              </div>
              <input id="cmpStarSystems" type="range" class="cmp-range" min="4" max="400" value="18">
            </div>

            <div class="cmp-field">
              <div class="cmp-label-row">
                <label for="cmpHabitableRate" class="cmp-label">Habitable Planet Rate</label>
                <span id="cmpHabitableRateVal" class="cmp-val-readout">40%</span>
              </div>
              <input id="cmpHabitableRate" type="range" class="cmp-range" min="0" max="100" step="5" value="40">
            </div>

            <div class="cmp-field">
              <label for="cmpResourceAbundance" class="cmp-label">Resource Abundance</label>
              <select id="cmpResourceAbundance" class="cmp-input cmp-input--sm">
                <option value="scarce">Scarce (Low Yields)</option>
                <option value="low">Low</option>
                <option value="standard" selected>Standard</option>
                <option value="rich">Rich</option>
                <option value="abundant">Abundant (High Yields)</option>
              </select>
            </div>

            <div class="cmp-section-head" style="margin-top:6px;">
              <span>Galactic Topology &amp; Chokepoints</span>
            </div>

            <div class="cmp-field">
              <label for="cmpGalaxyLayout" class="cmp-label">Galaxy Layout</label>
              <select id="cmpGalaxyLayout" class="cmp-input cmp-input--sm">
                <option value="clusters" selected>Regional Clusters &amp; Chokepoints</option>
                <option value="spiral">Spiral Arms</option>
                <option value="ring">Ring Galaxy (Hollow Core)</option>
                <option value="corridor">Twin Galaxies &amp; Corridor</option>
                <option value="scatter">Standard Scatter</option>
              </select>
            </div>

            <div class="cmp-field">
              <div class="cmp-label-row">
                <label for="cmpRegionCount" class="cmp-label">Regions / Clusters</label>
                <span id="cmpRegionCountVal" class="cmp-val-readout">4</span>
              </div>
              <input id="cmpRegionCount" type="range" class="cmp-range" min="2" max="8" step="1" value="4">
            </div>

            <div class="cmp-field">
              <div class="cmp-label-row">
                <label for="cmpMinStarSpacing" class="cmp-label">Min Star Spacing (Units)</label>
                <span id="cmpMinStarSpacingVal" class="cmp-val-readout">0.8u</span>
              </div>
              <input id="cmpMinStarSpacing" type="range" class="cmp-range" min="0.3" max="2.0" step="0.1" value="0.8">
            </div>

            <div class="cmp-field">
              <div class="cmp-label-row">
                <label for="cmpStartZoneDiameter" class="cmp-label">Player Start Area Diameter (Units)</label>
                <span id="cmpStartZoneDiameterVal" class="cmp-val-readout">2.5u</span>
              </div>
              <input id="cmpStartZoneDiameter" type="range" class="cmp-range" min="1.5" max="5.0" step="0.1" value="2.5">
            </div>

            <div class="cmp-field">
              <div class="cmp-label-row">
                <label for="cmpJumpGateCorridors" class="cmp-label">Jump Gate Corridors (Between Players)</label>
                <span id="cmpJumpGateCorridorsVal" class="cmp-val-readout">1</span>
              </div>
              <input id="cmpJumpGateCorridors" type="range" class="cmp-range" min="1" max="4" step="1" value="1">
            </div>

            <div class="cmp-field">
              <div class="cmp-label-row">
                <label for="cmpGateDensity" class="cmp-label">Avg Gate Connections / Region</label>
                <span id="cmpGateDensityVal" class="cmp-val-readout">2.5</span>
              </div>
              <input id="cmpGateDensity" type="range" class="cmp-range" min="1.5" max="4.5" step="0.1" value="2.5">
            </div>

            <div class="cmp-field">
              <label for="cmpBottleneckLevel" class="cmp-label">Inter-Region Chokepoints</label>
              <select id="cmpBottleneckLevel" class="cmp-input cmp-input--sm">
                <option value="strict">Strict Bottlenecks (1 bridge)</option>
                <option value="moderate" selected>Moderate Chokepoints (2 bridges)</option>
                <option value="open">Open Hyperlanes (3+ bridges)</option>
              </select>
            </div>

            <button id="btnRegenerateMapSeed" type="button" class="cmp-btn cmp-btn--create">Generate / Regenerate Galaxy</button>
          </div>

          <!-- Tab 2: Universe Map (Subtabs: All, Neutral Systems, Homesystems, Space Terrain) -->
          <div class="cmp-tab-pane" data-map-pane="universe" hidden>
            <div class="cmp-subtabs" role="tablist" aria-label="Universe Map Categories">
              <button type="button" class="cmp-subtab is-active" data-universe-subtab="all">All</button>
              <button type="button" class="cmp-subtab" data-universe-subtab="neutral">Neutral Systems</button>
              <button type="button" class="cmp-subtab" data-universe-subtab="homesystems">Homesystems</button>
              <button type="button" class="cmp-subtab" data-universe-subtab="terrain">Space Terrain</button>
            </div>

            <!-- Subtab: All Universe Features -->
            <div class="cmp-subtab-pane is-active" data-universe-pane="all">
              <details class="cmp-collapsible" open>
                <summary class="cmp-section-head cmp-collapse-head">
                  <span class="cmp-collapse-title"><i class="cmp-chev"></i>Universe Features</span>
                  <span id="cmpUniverseAllCount" class="cmp-section-meta">0</span>
                </summary>
                <div class="cmp-collapse-body">
                  <div class="cmp-tool-group" style="justify-content:space-between;">
                    <div class="cmp-tool-group">
                      <button id="btnUniverseSelectAll" type="button" class="cmp-mini-btn">Select All</button>
                      <button id="btnUniverseSelectNone" type="button" class="cmp-mini-btn">Clear</button>
                    </div>
                    <button id="btnUniverseDeleteSelected" type="button" class="cmp-mini-btn cmp-mini-btn--danger" disabled>Delete Selected</button>
                  </div>
                  <div id="cmpUniverseAllList" class="cmp-universe-list"></div>
                </div>
              </details>
            </div>

            <!-- Subtab: Neutral Systems + System Inspector -->
            <div class="cmp-subtab-pane" data-universe-pane="neutral" hidden>
              <details class="cmp-collapsible" open>
                <summary class="cmp-section-head cmp-collapse-head">
                  <span class="cmp-collapse-title"><i class="cmp-chev"></i>Neutral / Single Systems</span>
                  <span id="cmpNeutralCountBadge" class="cmp-section-meta">0</span>
                </summary>
                <div class="cmp-collapse-body">
                  <div class="cmp-tool-group" style="justify-content:space-between;">
                    <div class="cmp-tool-group">
                      <button id="btnNeutralSelectAll" type="button" class="cmp-mini-btn">Select All</button>
                      <button id="btnNeutralSelectNone" type="button" class="cmp-mini-btn">Clear</button>
                    </div>
                    <button id="btnNeutralDeleteSelected" type="button" class="cmp-mini-btn cmp-mini-btn--danger" disabled>Delete Selected</button>
                  </div>
                  <div id="cmpNeutralList" class="cmp-neutral-list"></div>
                </div>
              </details>
            </div>

            <!-- Subtab: Homesystems & Clusters -->
            <div class="cmp-subtab-pane" data-universe-pane="homesystems" hidden>
              <div class="cmp-field">
                <label for="cmpHwRaceSelect" class="cmp-label">Target Race (Accepted Races)</label>
                <select id="cmpHwRaceSelect" class="cmp-input cmp-input--sm"></select>
              </div>

              <div class="cmp-field-row">
                <div class="cmp-field cmp-field--grow">
                  <label for="cmpHwSurroundingCount" class="cmp-label">Surrounding Systems</label>
                  <input id="cmpHwSurroundingCount" type="number" class="cmp-input cmp-input--sm" min="0" max="10" value="3">
                </div>
                <div class="cmp-field cmp-field--grow">
                  <label for="cmpHwRadius" class="cmp-label">Max Distance (Sectors)</label>
                  <input id="cmpHwRadius" type="number" class="cmp-input cmp-input--sm" min="1" max="8" step="0.5" value="2.2">
                </div>
              </div>

              <label class="cmp-filter-check">
                <input id="cmpHwConnectGates" type="checkbox" checked>
                <span>Connect home system &amp; surrounding via Jump Gates</span>
              </label>

              <div class="cmp-hw-actions">
                <button id="btnAddHomeworldOnly" type="button" class="cmp-btn cmp-btn--create">+ Add Homeworld</button>
                <button id="btnGenerateRaceCluster" type="button" class="cmp-btn">Generate Home + Cluster</button>
                <button id="btnBatchGenerateClusters" type="button" class="cmp-btn cmp-btn--accent">Batch Generate All Races</button>
                <button id="btnAssignSelectedHome" type="button" class="cmp-btn">Set Selected Star as Homeworld</button>
              </div>

              <details class="cmp-collapsible">
                <summary class="cmp-section-head cmp-collapse-head" style="margin-top:6px;">
                  <span class="cmp-collapse-title"><i class="cmp-chev"></i>Default Fallback Cluster</span>
                  <span class="cmp-section-meta">Unpicked Races</span>
                </summary>
                <div class="cmp-collapse-body">
                  <p class="cmp-help-text" style="margin-bottom:4px;">
                    If a race is not picked at campaign start, its homeworld cluster reverts to this generic layout (or a per-race custom fallback).
                  </p>
                  <div class="cmp-field-row">
                    <div class="cmp-field cmp-field--grow">
                      <label for="cmpFbName" class="cmp-label">Template Name</label>
                      <input id="cmpFbName" type="text" class="cmp-input cmp-input--sm" value="Frontier Sector" maxlength="40">
                    </div>
                    <div class="cmp-field" style="flex:0 0 80px;">
                      <label for="cmpFbCount" class="cmp-label">Systems</label>
                      <input id="cmpFbCount" type="number" class="cmp-input cmp-input--sm" min="1" max="10" value="3">
                    </div>
                  </div>
                  <div class="cmp-inspector-grid">
                    <div class="cmp-field">
                      <label for="cmpFbPlanets" class="cmp-label">Planets/Sys</label>
                      <input id="cmpFbPlanets" type="number" class="cmp-input cmp-input--sm" min="1" max="8" value="3">
                    </div>
                    <div class="cmp-field">
                      <label for="cmpFbHabRate" class="cmp-label">Habitable %</label>
                      <input id="cmpFbHabRate" type="number" class="cmp-input cmp-input--sm" min="0" max="100" step="10" value="25">
                    </div>
                    <div class="cmp-field">
                      <label for="cmpFbRes" class="cmp-label">Resources</label>
                      <input id="cmpFbRes" type="number" class="cmp-input cmp-input--sm" min="0" max="10" value="4">
                    </div>
                  </div>
                </div>
              </details>

              <details class="cmp-collapsible" open>
                <summary class="cmp-section-head cmp-collapse-head" style="margin-top:6px;">
                  <span class="cmp-collapse-title"><i class="cmp-chev"></i>Player Start Connections</span>
                  <span class="cmp-section-meta">Gateway Gate</span>
                </summary>
                <div class="cmp-collapse-body">
                  <p class="cmp-help-text" style="margin-bottom:4px;">
                    Each player start zone connects via Jump Gate to a galaxy star (defaults to closest star). When a player picks a race, it auto-links to their closest home cluster star.
                  </p>
                  <div id="cmpStartConnectionsList" class="cmp-bodies-list" style="max-height:170px;"></div>
                </div>
              </details>

              <details class="cmp-collapsible" open>
                <summary class="cmp-section-head cmp-collapse-head" style="margin-top:6px;">
                  <span class="cmp-collapse-title"><i class="cmp-chev"></i>Race 3-Star Blueprint</span>
                  <span id="cmpBlueprintTotals" class="cmp-section-meta">12P · 3H · 20R</span>
                </summary>
                <div class="cmp-collapse-body">
                  <p class="cmp-help-text" style="margin-bottom:4px;">
                    Auto-populates the player's Start Zone when they pick this race (1 resource-rich homeworld + 2 colony stars with 1 habitable planet each).
                  </p>
                  <div id="cmpRaceBlueprintList" class="cmp-bodies-list" style="max-height:220px;"></div>
                </div>
              </details>

              <details class="cmp-collapsible" open>
                <summary class="cmp-section-head cmp-collapse-head" style="margin-top:6px;">
                  <span class="cmp-collapse-title"><i class="cmp-chev"></i>Home System Clusters</span>
                  <span id="cmpHwCountBadge" class="cmp-section-meta">0</span>
                </summary>
                <div class="cmp-collapse-body">
                  <div id="cmpHwList" class="cmp-hw-list"></div>
                </div>
              </details>
            </div>

            <!-- Subtab: Space Terrain -->
            <div class="cmp-subtab-pane" data-universe-pane="terrain" hidden>
              <details class="cmp-collapsible" open>
                <summary class="cmp-section-head cmp-collapse-head">
                  <span class="cmp-collapse-title"><i class="cmp-chev"></i>Space Terrain Generator</span>
                </summary>
                <div class="cmp-collapse-body">
                  <div class="cmp-field-row">
                    <div class="cmp-field cmp-field--grow">
                      <label for="cmpTerrainType" class="cmp-label">Feature Type</label>
                      <select id="cmpTerrainType" class="cmp-input cmp-input--sm">
                        <option value="nebula">Nebula Cloud</option>
                        <option value="black_hole">Black Hole</option>
                        <option value="pulsar">Pulsar</option>
                        <option value="asteroid_field">Asteroid Field</option>
                        <option value="ion_storm">Ion Storm</option>
                        <option value="void_rift">Void Rift / Dark Matter</option>
                      </select>
                    </div>
                    <div class="cmp-field" style="flex:0 0 84px;">
                      <label for="cmpTerrainRadius" class="cmp-label">Radius</label>
                      <input id="cmpTerrainRadius" type="number" class="cmp-input cmp-input--sm" min="0.5" max="15" step="0.5" value="2.5">
                    </div>
                  </div>

                  <div class="cmp-hw-actions">
                    <button id="btnAddTerrainFeature" type="button" class="cmp-btn cmp-btn--create">+ Place Terrain Feature</button>
                    <div class="cmp-field-row">
                      <button id="btnGenerateTerrainSet" type="button" class="cmp-btn" style="flex:1;">Generate Mixed Terrain</button>
                      <button id="btnClearTerrain" type="button" class="cmp-mini-btn cmp-mini-btn--danger">Clear All</button>
                    </div>
                  </div>
                </div>
              </details>

              <details class="cmp-collapsible" open>
                <summary class="cmp-section-head cmp-collapse-head" style="margin-top:6px;">
                  <span class="cmp-collapse-title"><i class="cmp-chev"></i>Map Terrain Features</span>
                  <span id="cmpTerrainCountBadge" class="cmp-section-meta">0</span>
                </summary>
                <div class="cmp-collapse-body">
                  <div id="cmpTerrainList" class="cmp-terrain-list"></div>
                </div>
              </details>
            </div>

            <!-- Shared Selected System Inspector & Group Transform (shown inside Universe Map when a system/group is selected) -->
            <div id="cmpGroupTransform" class="cmp-group-box" hidden>
              <div class="cmp-section-head">
                <span id="cmpGroupCount">0 Systems Selected</span>
                <button id="btnClearGroupSelect" type="button" class="cmp-mini-btn">Clear</button>
              </div>
              <p class="cmp-help-text" style="margin-bottom:6px;">
                Drag any selected star on the map to move the whole group, or scale their distances from the group center:
              </p>
              <div class="cmp-field">
                <div class="cmp-label-row">
                  <label for="cmpGroupScaleRange" class="cmp-label">Distance Scale</label>
                  <span id="cmpGroupScaleVal" class="cmp-val-readout">1.00&times;</span>
                </div>
                <input id="cmpGroupScaleRange" type="range" class="cmp-range" min="0.25" max="2.5" step="0.05" value="1">
              </div>
              <div class="cmp-tool-group">
                <button type="button" class="cmp-mini-btn" data-group-scale="0.8">0.8&times; Closer</button>
                <button type="button" class="cmp-mini-btn" data-group-scale="1.25">1.25&times; Apart</button>
                <button id="btnGroupScaleCommit" type="button" class="cmp-mini-btn cmp-mini-btn--accent">Lock Scale</button>
                <button id="btnGroupDeleteSelected" type="button" class="cmp-mini-btn cmp-mini-btn--danger">Delete</button>
              </div>
            </div>

            <div id="cmpInspectorEmpty" class="cmp-empty-note" hidden>
              Click any star system or feature to inspect and edit it.
            </div>
            <div id="cmpInspectorForm" class="cmp-inspector-form" hidden>
              <details class="cmp-collapsible" open>
                <summary class="cmp-section-head cmp-collapse-head" style="margin-top:4px;">
                  <span class="cmp-collapse-title"><i class="cmp-chev"></i>Selected System Editor</span>
                </summary>
                <div class="cmp-collapse-body">
                  <div class="cmp-field">
                    <label for="cmpSysName" class="cmp-label">System Name</label>
                    <input id="cmpSysName" type="text" class="cmp-input cmp-input--sm" maxlength="50">
                  </div>
                  <div class="cmp-field-row">
                    <div class="cmp-field cmp-field--grow">
                      <label for="cmpSysX" class="cmp-label">X</label>
                      <input id="cmpSysX" type="number" class="cmp-input cmp-input--sm" step="0.1" min="0">
                    </div>
                    <div class="cmp-field cmp-field--grow">
                      <label for="cmpSysY" class="cmp-label">Y</label>
                      <input id="cmpSysY" type="number" class="cmp-input cmp-input--sm" step="0.1" min="0">
                    </div>
                  </div>
                  <div class="cmp-inspector-grid">
                    <div class="cmp-field">
                      <label for="cmpSysPlanets" class="cmp-label">Planets</label>
                      <input id="cmpSysPlanets" type="number" class="cmp-input cmp-input--sm" min="0" max="12">
                    </div>
                    <div class="cmp-field">
                      <label for="cmpSysHabitable" class="cmp-label">Habitable</label>
                      <input id="cmpSysHabitable" type="number" class="cmp-input cmp-input--sm" min="0" max="12">
                    </div>
                    <div class="cmp-field">
                      <label for="cmpSysResources" class="cmp-label">Resources</label>
                      <input id="cmpSysResources" type="number" class="cmp-input cmp-input--sm" min="0" max="10">
                    </div>
                    <div class="cmp-field">
                      <label for="cmpSysMoons" class="cmp-label">Moons</label>
                      <input id="cmpSysMoons" type="number" class="cmp-input cmp-input--sm" min="0" max="20">
                    </div>
                    <div class="cmp-field">
                      <label for="cmpSysBelts" class="cmp-label">Asteroid Belts</label>
                      <input id="cmpSysBelts" type="number" class="cmp-input cmp-input--sm" min="0" max="5">
                    </div>
                    <div class="cmp-field">
                      <label for="cmpSysNebulae" class="cmp-label">Nebulae</label>
                      <input id="cmpSysNebulae" type="number" class="cmp-input cmp-input--sm" min="0" max="3">
                    </div>
                  </div>
                  <div class="cmp-field">
                    <label for="cmpSysOwnerRace" class="cmp-label">Assigned Race / Homeworld</label>
                    <select id="cmpSysOwnerRace" class="cmp-input cmp-input--sm">
                      <option value="">Unclaimed / Neutral</option>
                    </select>
                  </div>
                  <label class="cmp-filter-check">
                    <input id="cmpSysIsHomeworld" type="checkbox">
                    <span>Mark as Race Homeworld</span>
                  </label>
                </div>
              </details>

              <details class="cmp-collapsible" open>
                <summary class="cmp-section-head cmp-collapse-head" style="margin-top:4px;">
                  <span class="cmp-collapse-title"><i class="cmp-chev"></i>System Bodies &amp; Gates</span>
                  <button id="btnAddPlanetBody" type="button" class="cmp-mini-btn cmp-mini-btn--accent">+ Add</button>
                </summary>
                <div class="cmp-collapse-body">
                  <div id="cmpSysBodiesList" class="cmp-bodies-list"></div>
                </div>
              </details>

              <details class="cmp-collapsible" open>
                <summary class="cmp-section-head cmp-collapse-head" style="margin-top:4px;">
                  <span class="cmp-collapse-title"><i class="cmp-chev"></i>Jump Gate Links</span>
                </summary>
                <div class="cmp-collapse-body">
                  <div id="cmpSysGatesList" class="cmp-gates-list"></div>
                </div>
              </details>
            </div>
          </div>
        </div>

        <!-- Right Main Area: Interactive Canvas -->
        <div class="cmp-map-preview-pane">
          <div class="cmp-view-tabs" role="tablist" aria-label="Map View Mode">
            <button type="button" class="cmp-view-tab is-active" data-center-view="galaxy">Galaxy</button>
            <button type="button" class="cmp-view-tab" data-center-view="system">System</button>
            <button type="button" class="cmp-view-tab" data-center-view="planet">Planet</button>
            <button type="button" class="cmp-view-tab" data-center-view="stacked">Top to Bottom</button>
          </div>

          <div class="cmp-view-pane" data-view-pane="galaxy">
          <div class="cmp-section-head">
            <span id="cmpToolHint">Click a star to inspect, or drag to move it.</span>
            <div class="cmp-tool-group">
              <select id="cmpMapPreviewMode" class="cmp-mini-input cmp-preview-select" title="Preview how unpicked races revert to fallback clusters">
                <option value="racial">Preview: Racial Clusters</option>
                <option value="fallback">Preview: All Fallback</option>
                <option value="simulate">Preview: Simulate Picks</option>
              </select>
              <div class="cmp-tool-group" aria-label="Galaxy Map Zoom">
                <button type="button" class="cmp-mini-btn" data-zoom-view="galaxy" data-zoom-delta="-0.25" title="Zoom Out">-</button>
                <button type="button" class="cmp-mini-btn" data-zoom-reset="galaxy" id="cmpZoomReadoutGalaxy" title="Reset Zoom">100%</button>
                <button type="button" class="cmp-mini-btn" data-zoom-view="galaxy" data-zoom-delta="0.25" title="Zoom In">+</button>
                <button id="btnToggleMapBeacons" type="button" class="cmp-mini-btn" title="Toggle all Hyperspace Beacon connections (Green <= 1u, Red <= 2u)">Beacons</button>
              </div>
              <span id="cmpMapCounts" class="cmp-section-meta">0 Systems · 0 Gates</span>
            </div>
          </div>
          <div id="cmpSimPicksBar" class="cmp-sim-bar" hidden></div>
          <div class="cmp-preview-box cmp-preview-box--large">
            <canvas id="cmpMapSetupPreview" width="760" height="460"></canvas>
            <div id="cmpMapSetupSummary" class="cmp-preview-meta"></div>
          </div>
          <div class="cmp-legend">
            <span><i class="cmp-dot cmp-dot--hab"></i> Habitable</span>
            <span><i class="cmp-dot cmp-dot--barren"></i> Non-Habitable</span>
            <span><i class="cmp-dot cmp-dot--rich"></i> High Resources</span>
            <span><i class="cmp-dot cmp-dot--nebula"></i> Nebula</span>
            <span><i class="cmp-dot cmp-dot--gate"></i> Jump Gate</span>
            <span><i class="cmp-dot cmp-dot--home"></i> Homeworld</span>
            <span><i class="cmp-line-swatch cmp-line-swatch--hsb1"></i> Beacon &le;1u</span>
            <span><i class="cmp-line-swatch cmp-line-swatch--hsb2"></i> Beacon &le;2u</span>
          </div>
          </div>

          <!-- Inline Star System View (directly under the galaxy map) -->
          <details id="cmpInlineSystemView" class="cmp-collapsible cmp-inline-system-view" data-view-pane="system" open hidden>
            <summary class="cmp-section-head cmp-collapse-head">
              <span class="cmp-collapse-title"><i class="cmp-chev"></i><span id="systemEditorTitle">Star System View</span></span>
              <span id="cmpSysViewSummary" class="cmp-section-meta">Select a star</span>
            </summary>
            <div class="cmp-collapse-body">
              <div class="cmp-tool-group" style="justify-content:space-between;">
                <div class="cmp-tool-group">
                  <button type="button" class="cmp-mini-btn cmp-sys-tool-btn is-active" data-sys-tool="select">Select / Move</button>
                  <button type="button" class="cmp-mini-btn cmp-sys-tool-btn" data-sys-tool="planet">+ Planet</button>
                  <button type="button" class="cmp-mini-btn cmp-sys-tool-btn" data-sys-tool="asteroid_belt">+ Belt</button>
                  <button type="button" class="cmp-mini-btn cmp-sys-tool-btn" data-sys-tool="comet">+ Comet</button>
                  <button type="button" class="cmp-mini-btn cmp-sys-tool-btn" data-sys-tool="jump_gate">+ Jump Gate</button>
                  <button type="button" class="cmp-mini-btn cmp-sys-tool-btn cmp-mini-btn--danger" data-sys-tool="delete">Delete</button>
                </div>
                <div class="cmp-tool-group">
                  <button type="button" class="cmp-mini-btn" data-zoom-view="system" data-zoom-delta="-0.25" title="Zoom Out">-</button>
                  <button type="button" class="cmp-mini-btn" data-zoom-reset="system" id="cmpZoomReadoutSystem" title="Reset Zoom">100%</button>
                  <button type="button" class="cmp-mini-btn" data-zoom-view="system" data-zoom-delta="0.25" title="Zoom In">+</button>
                  <button id="btnAutoArrangeSystem" type="button" class="cmp-mini-btn">Auto-Arrange</button>
                </div>
              </div>

              <div class="cmp-preview-box">
                <canvas id="cmpSystemCanvas" width="760" height="320"></canvas>
                <div id="cmpSysToolHint" class="cmp-preview-meta">Select a star on the galaxy map to view and edit its system objects.</div>
              </div>

              <div id="cmpSysObjInspector" class="cmp-sys-obj-bar" hidden>
                <div class="cmp-field-row" style="flex-wrap:wrap; gap:8px;">
                  <div class="cmp-field" style="flex:1 1 130px;">
                    <label for="cmpObjName" class="cmp-label">Object Name</label>
                    <input id="cmpObjName" type="text" class="cmp-input cmp-input--sm" maxlength="40">
                  </div>
                  <div class="cmp-field" style="flex:0 0 110px;">
                    <label for="cmpObjCategory" class="cmp-label">Category</label>
                    <select id="cmpObjCategory" class="cmp-input cmp-input--sm">
                      <option value="planet">Planet</option>
                      <option value="asteroid_belt">Asteroid Belt</option>
                      <option value="comet">Comet</option>
                      <option value="jump_gate">Jump Gate</option>
                      <option value="station">Space Station</option>
                    </select>
                  </div>
                  <div class="cmp-field" style="flex:0 0 100px;">
                    <label for="cmpObjSubtype" class="cmp-label">Type</label>
                    <select id="cmpObjSubtype" class="cmp-input cmp-input--sm">
                      <option value="Terran">Terran</option>
                      <option value="Barren">Barren</option>
                      <option value="Gas Giant">Gas Giant</option>
                      <option value="Ice World">Ice World</option>
                      <option value="Volcanic">Volcanic</option>
                      <option value="Mining">Mining</option>
                    </select>
                  </div>
                  <div class="cmp-field" style="flex:0 0 64px;">
                    <label for="cmpObjX" class="cmp-label">X</label>
                    <input id="cmpObjX" type="number" class="cmp-input cmp-input--sm" step="0.2" min="-10" max="10">
                  </div>
                  <div class="cmp-field" style="flex:0 0 64px;">
                    <label for="cmpObjY" class="cmp-label">Y</label>
                    <input id="cmpObjY" type="number" class="cmp-input cmp-input--sm" step="0.2" min="-10" max="10">
                  </div>
                  <div class="cmp-field" style="flex:0 0 58px;">
                    <label for="cmpObjRes" class="cmp-label">Res</label>
                    <input id="cmpObjRes" type="number" class="cmp-input cmp-input--sm" min="0" max="10">
                  </div>
                  <div class="cmp-field" style="flex:0 0 58px;">
                    <label for="cmpObjMoons" class="cmp-label">Moons</label>
                    <input id="cmpObjMoons" type="number" class="cmp-input cmp-input--sm" min="0" max="10">
                  </div>
                </div>
                <div class="cmp-field-row" style="justify-content:space-between; align-items:center; margin-top:6px;">
                  <div class="cmp-tool-group">
                    <label class="cmp-filter-check">
                      <input id="cmpObjHabitable" type="checkbox">
                      <span>Habitable</span>
                    </label>
                    <div id="cmpObjGateWrap" class="cmp-tool-group" hidden>
                      <label for="cmpObjGateTarget" class="cmp-label" style="margin:0;">Destination:</label>
                      <select id="cmpObjGateTarget" class="cmp-input cmp-input--sm" style="width:160px;">
                        <option value="">Unlinked / Local Gate</option>
                      </select>
                    </div>
                  </div>
                  <button id="btnSysObjDelete" type="button" class="cmp-mini-btn cmp-mini-btn--danger">Delete Object</button>
                </div>
              </div>
            </div>
          </details>

          <!-- Inline Planet Local Area View (directly under Star System View) -->
          <details id="cmpInlinePlanetView" class="cmp-collapsible cmp-inline-system-view" data-view-pane="planet" open hidden>
            <summary class="cmp-section-head cmp-collapse-head">
              <span class="cmp-collapse-title"><i class="cmp-chev"></i><span id="planetPreviewTitle">Planet Local Area</span></span>
              <span id="cmpPlanetMoonCount" class="cmp-section-meta">Select a planet</span>
            </summary>
            <div class="cmp-collapse-body">
              <div id="cmpPlanetLocalEmpty" class="cmp-empty-note">
                Click any planet in the Star System View above to inspect its local area and manage its orbiting moons.
              </div>
              <div id="cmpPlanetLocalBody" class="cmp-planet-grid" hidden>
                <div class="cmp-map-sidebar">
                  <div class="cmp-section-head">
                    <span>Moons Orbiting Planet</span>
                    <button id="btnAddMoonToPlanet" type="button" class="cmp-mini-btn cmp-mini-btn--accent">+ Add Moon</button>
                  </div>
                  <div id="cmpPlanetMoonsList" class="cmp-bodies-list" style="max-height:240px;"></div>
                </div>

                <div class="cmp-map-preview-pane">
                  <div class="cmp-section-head">
                    <span id="cmpPlanetLocalMeta">Local Orbital Space</span>
                    <div class="cmp-tool-group" aria-label="Planet Local Area Zoom">
                      <button type="button" class="cmp-mini-btn" data-zoom-view="planet" data-zoom-delta="-0.25" title="Zoom Out">-</button>
                      <button type="button" class="cmp-mini-btn" data-zoom-reset="planet" id="cmpZoomReadoutPlanet" title="Reset Zoom">100%</button>
                      <button type="button" class="cmp-mini-btn" data-zoom-view="planet" data-zoom-delta="0.25" title="Zoom In">+</button>
                    </div>
                  </div>
                  <div class="cmp-preview-box">
                    <canvas id="cmpPlanetCanvas" width="500" height="280"></canvas>
                    <div class="cmp-preview-meta">Drag any moon to adjust its orbit around the planet.</div>
                  </div>
                </div>
              </div>
            </div>
          </details>

          <!-- Inline Planet Local Area View (directly under Star System View) -->
          <details id="cmpInlinePlanetView" class="cmp-collapsible cmp-inline-system-view" data-view-pane="planet" open hidden>
            <summary class="cmp-section-head cmp-collapse-head">
              <span class="cmp-collapse-title"><i class="cmp-chev"></i><span id="planetPreviewTitle">Planet Local Area</span></span>
              <span id="cmpPlanetMoonCount" class="cmp-section-meta">Select a planet</span>
            </summary>
            <div class="cmp-collapse-body">
              <div id="cmpPlanetLocalEmpty" class="cmp-empty-note">
                Click any planet in the Star System View above to inspect its local area and manage its orbiting moons.
              </div>
              <div id="cmpPlanetLocalBody" class="cmp-planet-grid" hidden>
                <div class="cmp-map-sidebar">
                  <div class="cmp-section-head">
                    <span>Moons Orbiting Planet</span>
                    <button id="btnAddMoonToPlanet" type="button" class="cmp-mini-btn cmp-mini-btn--accent">+ Add Moon</button>
                  </div>
                  <div id="cmpPlanetMoonsList" class="cmp-bodies-list" style="max-height:240px;"></div>
                </div>

                <div class="cmp-map-preview-pane">
                  <div class="cmp-section-head">
                    <span id="cmpPlanetLocalMeta">Local Orbital Space</span>
                    <div class="cmp-tool-group" aria-label="Planet Local Area Zoom">
                      <button type="button" class="cmp-mini-btn" data-zoom-view="planet" data-zoom-delta="-0.25" title="Zoom Out">-</button>
                      <button type="button" class="cmp-mini-btn" data-zoom-reset="planet" id="cmpZoomReadoutPlanet" title="Reset Zoom">100%</button>
                      <button type="button" class="cmp-mini-btn" data-zoom-view="planet" data-zoom-delta="0.25" title="Zoom In">+</button>
                    </div>
                  </div>
                  <div class="cmp-preview-box">
                    <canvas id="cmpPlanetCanvas" width="500" height="280"></canvas>
                    <div class="cmp-preview-meta">Drag any moon to adjust its orbit around the planet.</div>
                  </div>
                </div>
              </div>
            </div>
          </details>
        </div>

        <!-- Right Actions Bar -->
        <aside class="cmp-map-actions" aria-label="Map Actions">
          <div class="cmp-section-head"><span>Actions</span></div>
          <div class="cmp-actions-stack" role="group" aria-label="Map Editor Tools">
            <button type="button" class="cmp-btn cmp-tool-btn is-active" data-map-tool="select">Select / Move</button>
            <button type="button" class="cmp-btn cmp-tool-btn" data-map-tool="box">Box Select</button>
            <button type="button" class="cmp-btn cmp-tool-btn" data-map-tool="add">Add Star</button>
            <button type="button" class="cmp-btn cmp-tool-btn" data-map-tool="gate">Jump Gate</button>
            <button type="button" class="cmp-btn cmp-tool-btn cmp-btn--danger" data-map-tool="delete">Delete Star</button>
          </div>
          <div class="cmp-actions-divider"></div>
          <div class="cmp-actions-stack">
            <button id="btnAutoConnectGates" type="button" class="cmp-btn">Auto-Connect Gates</button>
            <button id="btnImportMapZip" type="button" class="cmp-btn">Import ZIP</button>
            <button id="btnExportMapZip" type="button" class="cmp-btn cmp-btn--accent">Export ZIP</button>
            <input id="cmpImportZipInput" type="file" accept=".zip" hidden>
          </div>
        </aside>
      </div>
    </div>

    <div class="cmp-modal-foot">
      <button type="button" class="cmp-btn cmp-btn--inline" data-close-modal="campaignMapModal">Cancel</button>
      <button id="btnApplyMapSetup" type="button" class="cmp-btn cmp-btn--create cmp-btn--inline">Apply Map Settings</button>
    </div>
  </div>
</div>

<!-- ── Campaign Lobby / Join & Ready Overview Modal ─────────────────────────── -->
<div id="campaignLobbyModal" class="cmp-modal" role="dialog" aria-modal="true" aria-labelledby="campaignLobbyTitle" hidden>
  <div class="cmp-modal-backdrop" data-close-modal="campaignLobbyModal"></div>
  <div class="cmp-modal-panel cmp-modal-panel--wide">
    <div class="cmp-modal-head">
      <div>
        <span class="cmp-modal-kicker">Campaign Lobby &amp; Overview</span>
        <h2 id="campaignLobbyTitle" class="cmp-modal-title">Campaign</h2>
      </div>
      <button type="button" class="cmp-modal-close" data-close-modal="campaignLobbyModal" aria-label="Close Campaign Lobby">&times;</button>
    </div>

    <div class="cmp-modal-body">
      <div id="cmpLobbyStatus" class="cmp-status-banner" hidden></div>

      <div class="cmp-setup-grid">
        <!-- Left: Settings Overview, Race Choice & Players/Ready -->
        <div class="cmp-setup-col">
          <div class="cmp-section-block">
            <div class="cmp-section-head">
              <span>Campaign Settings Overview</span>
              <span id="cmpLobbyStatusBadge" class="cmp-section-meta">SETUP</span>
            </div>
            <div id="cmpLobbyOverviewGrid" class="cmp-lobby-overview"></div>
          </div>

          <div class="cmp-section-block">
            <div class="cmp-section-head">
              <span>Choose Race, Color &amp; Starting Location</span>
            </div>
            <div class="cmp-field">
              <label for="cmpLobbyRaceSelect" class="cmp-label">Your Race / Faction</label>
              <select id="cmpLobbyRaceSelect" class="cmp-input"></select>
            </div>
            <div class="cmp-field" style="margin-top:8px;">
              <div class="cmp-label-row">
                <span class="cmp-label">Your Empire Color</span>
                <span id="cmpLobbyColorReadout" class="cmp-val-readout">#4da6ff</span>
              </div>
              <div class="cmp-color-picker-row">
                <div id="cmpLobbyColorPalette" class="cmp-color-palette" role="radiogroup" aria-label="Empire Color Palette"></div>
                <label class="cmp-color-custom-wrap" title="Pick a custom empire color">
                  <input id="cmpLobbyColorCustom" type="color" class="cmp-color-custom" value="#4da6ff">
                  <span>Custom</span>
                </label>
              </div>
            </div>
            <div id="cmpLobbyStartBox" class="cmp-start-callout"></div>
          </div>

          <div class="cmp-section-block">
            <div class="cmp-section-head">
              <span>Players &amp; Ready Status</span>
              <span id="cmpLobbyReadyCount" class="cmp-section-meta">0 / 0 Ready</span>
            </div>
            <div id="cmpLobbySlotsList" class="cmp-slots-list"></div>
          </div>
        </div>

        <!-- Right: Map Preview with Demarcated Starting Location -->
        <div class="cmp-setup-col">
          <div class="cmp-section-block">
            <div class="cmp-section-head">
              <span>Galaxy Map &amp; Starting Position</span>
              <span id="cmpLobbyMapMeta" class="cmp-section-meta"></span>
            </div>
            <div class="cmp-preview-box">
              <canvas id="cmpLobbyMapPreview" width="520" height="340"></canvas>
              <div id="cmpLobbyMapSummary" class="cmp-preview-meta"></div>
            </div>
            <div class="cmp-legend">
              <span><i class="cmp-dot cmp-dot--start"></i> Your Starting Location</span>
              <span><i class="cmp-dot cmp-dot--home"></i> Other Homeworld</span>
              <span><i class="cmp-dot cmp-dot--hab"></i> Habitable</span>
              <span><i class="cmp-dot cmp-dot--gate"></i> Jump Gate</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="cmp-modal-foot">
      <button id="btnLobbyCancelCampaign" type="button" class="cmp-btn cmp-btn--danger cmp-btn--inline" style="margin-right:auto;" hidden>Cancel Campaign</button>
      <button type="button" class="cmp-btn cmp-btn--inline" data-close-modal="campaignLobbyModal">Close</button>
      <button id="btnLobbyJoin" type="button" class="cmp-btn cmp-btn--create cmp-btn--inline" hidden>Join Campaign</button>
      <button id="btnLobbyReady" type="button" class="cmp-btn cmp-btn--accent cmp-btn--inline" hidden>Ready to Start</button>
    </div>
  </div>
</div>

<!-- ── Private Campaign History Modal (only for campaigns you are in) ──────── -->
<div id="cmpHistoryModal" class="cmp-modal" role="dialog" aria-modal="true" aria-labelledby="cmpHistoryTitle" hidden>
  <div class="cmp-modal-backdrop" data-close-modal="cmpHistoryModal"></div>
  <div class="cmp-modal-panel cmp-modal-panel--narrow">
    <div class="cmp-modal-head">
      <div>
        <span class="cmp-modal-kicker">Your Campaign Log</span>
        <h2 id="cmpHistoryTitle" class="cmp-modal-title">Campaign History</h2>
      </div>
      <button type="button" class="cmp-modal-close" data-close-modal="cmpHistoryModal" aria-label="Close">&times;</button>
    </div>
    <div class="cmp-modal-body">
      <div id="cmpHistoryMeta" class="cmp-item-meta" style="margin-bottom:10px;"></div>
      <div id="cmpHistoryList" class="cmp-history-list"></div>
    </div>
    <div class="cmp-modal-foot">
      <button type="button" class="cmp-btn cmp-btn--inline" data-close-modal="cmpHistoryModal">Close</button>
    </div>
  </div>
</div>

<!-- ── Public Campaign Info Modal (viewable by any player) ─────────────────── -->
<div id="cmpPublicInfoModal" class="cmp-modal" role="dialog" aria-modal="true" aria-labelledby="cmpPublicInfoTitle" hidden>
  <div class="cmp-modal-backdrop" data-close-modal="cmpPublicInfoModal"></div>
  <div class="cmp-modal-panel cmp-modal-panel--narrow">
    <div class="cmp-modal-head">
      <div>
        <span class="cmp-modal-kicker">Public Campaign Info</span>
        <h2 id="cmpPublicInfoTitle" class="cmp-modal-title">Campaign Overview</h2>
      </div>
      <button type="button" class="cmp-modal-close" data-close-modal="cmpPublicInfoModal" aria-label="Close">&times;</button>
    </div>
    <div class="cmp-modal-body">
      <div id="cmpPublicInfoOverview" class="cmp-lobby-overview" style="margin-bottom:14px;"></div>

      <div class="cmp-section-block" style="margin-bottom:14px;">
        <div class="cmp-section-head">
          <span>Participating Factions</span>
          <span id="cmpPublicPlayersCount" class="cmp-section-meta">0 / 0</span>
        </div>
        <div id="cmpPublicPlayersList" class="cmp-public-players"></div>
      </div>

      <div class="cmp-section-block">
        <div class="cmp-section-head">
          <span>Recent Phase Changes</span>
          <span class="cmp-section-meta">Public Log</span>
        </div>
        <div id="cmpPublicPhaseList" class="cmp-history-list"></div>
      </div>
    </div>
    <div class="cmp-modal-foot">
      <button type="button" class="cmp-btn cmp-btn--inline" data-close-modal="cmpPublicInfoModal">Close</button>
    </div>
  </div>
</div>

<footer class="site-disclaimer">
  <p>
DISCLAIMER — Fiery Void is an unofficial, fan-created work based on concepts from Agents of Gaming’s Babylon 5 Wars.
It is not affiliated with, endorsed by, or sponsored by any official rights holders.
All trademarks and copyrights remain the property of their respective owners.
  </p>
</footer>

</body>
</html>
