(function ($) {
  "use strict";

  const DEFAULT_COLORS = [
    "#4da6ff", "#ff5c5c", "#4cff8f", "#ffd84d", "#c57bff", "#ff9442",
    "#3ce8e0", "#ff6eb4", "#a8e84c", "#7c8cff", "#f5a67e", "#d8e2ee"
  ];

  const ICON_META = {
    fleet: { label: "Fleet", short: "Fleet" },
    jump_gate: { label: "Jump Gate", short: "Jump Gate" },
    hyperspace_beacon: { label: "Hyperspace Beacon", short: "HSB" },
    colony: { label: "Colony", short: "Colony" },
    outpost: { label: "Outpost", short: "Outpost" },
    bureaucracy: { label: "Bureaucracy", short: "Bureaucracy" },
    fleet_hq: { label: "Fleet HQ", short: "Fleet HQ" },
    star_base: { label: "Star Base", short: "Star Base" },
    shipyard: { label: "Ship Yard", short: "Ship Yard" },
    sensor_station: { label: "Long Range Sensor Station", short: "Sensor Station" },
    supply_base: { label: "Supply Base", short: "Supply Base" },
    mining_facility: { label: "Mining Station", short: "Mining Station" },
    freighter: { label: "Freighter", short: "Freighter" },
    mine_field: { label: "Mine Field", short: "Mine Field" }
  };

  const FLEET_STANCES = {
    COMBAT_READY: {
      key: "COMBAT_READY",
      label: "Normal",
      short: "Normal",
      tone: "combat",
      description: "All systems normal (weapons, sensors, and engines online)."
    },
    FAST_MOVE: {
      key: "FAST_MOVE",
      label: "Run Silent",
      short: "Run Silent",
      tone: "fast",
      description: "Low emissions; pathfinding routes the quietest path (maximizing 1u stealth jumps and minimizing detection risk)."
    },
    EXPLORATION: {
      key: "EXPLORATION",
      label: "Flank Speed",
      short: "Flank Speed",
      tone: "explore",
      description: "Maximum drive output; pathfinding plots the quickest route (Jump Gates / 2u-3u) regardless of exposure."
    }
  };
  const FLEET_STANCE_ORDER = ["COMBAT_READY", "FAST_MOVE", "EXPLORATION"];

  function getFleetStanceMeta(stance) {
    const k = String(stance || "COMBAT_READY").toUpperCase();
    return FLEET_STANCES[k] || FLEET_STANCES.COMBAT_READY;
  }

  function makeStanceBadgeHtml(stance) {
    const m = getFleetStanceMeta(stance);
    return `<span class="cp-stance-badge cp-stance-badge--${m.tone}" title="${escapeHtml(m.label + ": " + m.description)}">${escapeHtml(m.short)}</span>`;
  }

  function canChangeFleetStance() {
    return !!(state.campaign && state.campaign.phase === "campaign_orders");
  }

  function setFleetStance(fleetId, stance, refreshDetailsEnt) {
    if (!state.campaign || !fleetId) return;
    if (!canChangeFleetStance()) {
      const msg = "Fleet stance can only be changed during the Orders phase.";
      if (!$("#cpFleetManagerModal").is("[hidden]")) {
        showFmStatus(msg);
      } else {
        window.alert(msg);
      }
      return;
    }
    const meta = getFleetStanceMeta(stance);
    $.ajax({
      url: "campaignApi.php",
      method: "POST",
      contentType: "application/json",
      data: JSON.stringify({
        action: "set_fleet_stance",
        campaignId: state.campaignId,
        fleetId,
        stance: meta.key
      })
    })
      .done(res => {
        const saved = (res && res.stance) ? res.stance : meta.key;
        const fl = (state.campaign.fleets || []).find(f => f.id === fleetId);
        if (fl) fl.stance = saved;
        if (state.movingFleetId === fleetId) {
          if (saved === "EXPLORATION") state.movePathMode = "FASTEST";
          else if (saved === "FAST_MOVE") state.movePathMode = "STEALTH";
          if (fl) {
            state.moveTargets = computeValidMoveTargets(fl);
            renderMap();
          }
        }
        // If this fleet already has a queued move, automatically re-plot it for Run Silent (STEALTH) or Flank Speed (FASTEST)
        if (fl && fl.pendingMove && fl.pendingMove.toSystemId && (saved === "FAST_MOVE" || saved === "EXPLORATION")) {
          const desiredMode = saved === "FAST_MOVE" ? "STEALTH" : "FASTEST";
          if (fl.pendingMove.pathMode !== desiredMode) {
            state.movePathMode = desiredMode;
            submitFleetMoveOrder(fleetId, fl.pendingMove.toSystemId);
            return;
          }
        }
        if (refreshDetailsEnt && refreshDetailsEnt.data) {
          refreshDetailsEnt.data.stance = saved;
          openObjectDetails(refreshDetailsEnt);
        }
        renderOutliner();
        if (!$("#cpFleetManagerModal").is("[hidden]")) {
          showFmStatus(`Fleet stance set to ${getFleetStanceMeta(saved).label}.`);
          renderFleetManager();
        }
        loadCampaign();
      })
      .fail(xhr => {
        const msg = (xhr.responseJSON && xhr.responseJSON.error) ? xhr.responseJSON.error : "Could not update fleet stance.";
        if (!$("#cpFleetManagerModal").is("[hidden]")) {
          showFmStatus(msg);
        } else {
          window.alert(msg);
        }
      });
  }

  const state = {
    campaignId: 0,
    userId: 0,
    username: "",
    campaign: null,
    selectedSystemId: null,
    hoveredSystemId: null,
    showSensorRings: false,
    showSupplyOverlay: false,
    selectedIconKey: null,
    hoveredMapIconKey: null,
    selectedHex: null,
    hoveredHex: null,
    rightTab: "outliner",
    phaseActionClosed: false,
    lastPhaseKey: null,
    expandedOutlinerSystems: new Set(),
    expandedOutlinerFleets: new Set(),
    sysMgmtSystemId: null,
    sysMgmtTab: "overview",
    ledgerTab: "overview",
    historyTab: "battles",
    historyLogRows: [],
    expandedBattleKey: null,
    sysMgmtPlanetName: "",
    sysMgmtShipSearch: "",
    sysMgmtShipCat: "",
    movingFleetId: null,
    movePathMode: "FASTEST",
    moveTargets: new Map(),
    activeDetailsFleetId: null,
    orderLegsExpanded: false,
    mapIconHits: [],
    combatIconHits: [],
    hoveredCombatSysId: null,
    combatModalSysId: null,
    hexCells: [],
    hexObjectHits: [],
    hexObjectsByKey: new Map(),
    zoom: 1,
    panX: 0,
    panY: 0,
    dragging: false,
    dragMoved: false,
    dragStartMouse: null,
    dragStartPan: null,
    factionShips: [],
    factionShipsLoadedFor: null
  };

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getSlotByPlayerId(playerId) {
    if (!state.campaign || !playerId) return null;
    return (state.campaign.slots || []).find(s => s.playerId === playerId) || null;
  }

  function getSlotByFaction(faction) {
    if (!state.campaign || !faction) return null;
    return (state.campaign.slots || []).find(s => s.faction === faction) || null;
  }

  function getPlayerColor(playerId, fallbackColor) {
    const sl = getSlotByPlayerId(playerId);
    if (sl && sl.color) return sl.color;
    if (sl && sl.slotNumber) return DEFAULT_COLORS[(sl.slotNumber - 1) % DEFAULT_COLORS.length];
    return fallbackColor || "#6ad4ff";
  }

  function getRaceColor(faction) {
    const sl = getSlotByFaction(faction);
    if (sl && sl.color) return sl.color;
    if (sl && sl.slotNumber) return DEFAULT_COLORS[(sl.slotNumber - 1) % DEFAULT_COLORS.length];
    return "#8ca5c0";
  }

  function normalizeBuildingIconType(bType) {
    const t = String(bType || "").toLowerCase();
    if (t === "colony") return "colony";
    if (t === "outpost") return "outpost";
    if (t === "bureaucracy") return "bureaucracy";
    if (t === "fleet_hq" || t === "fleethq") return "fleet_hq";
    if (t === "shipyard" || t === "ship_yard") return "shipyard";
    if (t === "sensor_station" || t === "sensorstation" || t === "sensor") return "sensor_station";
    if (t === "supply_base" || t === "supplybase" || t === "supply") return "supply_base";
    if (t === "star_base" || t === "starbase") return "star_base";
    if (t === "mining_facility" || t === "mining" || t === "mining_station") return "mining_facility";
    if (t === "mine_field" || t === "minefield") return "mine_field";
    return "star_base";
  }

  function getSystemDistanceUnits(sysA, sysB) {
    if (!sysA || !sysB) return 0;
    const cfg = (state.campaign && state.campaign.mapConfig) || {};
    const step = (state.campaign && state.campaign.distanceUnitStep)
      || (cfg.width > 50 ? 10 : (cfg.width > 25 ? 5 : 1));
    return Math.hypot((sysA.x || 0) - (sysB.x || 0), (sysA.y || 0) - (sysB.y || 0)) / Math.max(0.001, step);
  }

  function classifyFleetIconType(fleet) {
    const ships = (fleet && fleet.ships) || [];
    if (ships.length > 0 && ships.every(s => /freighter|cargo|transport|hauler/i.test(`${s.shipClass || ""} ${s.name || ""} ${(s.state && s.state.category) || ""}`))) {
      return "freighter";
    }
    if (/freighter|convoy|cargo/i.test(fleet.name || "")) return "freighter";
    return "fleet";
  }

  function getCanvasDpr() {
    return Math.min(3, Math.max(window.devicePixelRatio || 1, 2));
  }

  const shipSpriteCache = {};

  function hexToRgba(hex, alpha) {
    const clean = String(hex || "#6ad4ff").replace("#", "");
    if (clean.length !== 6) return `rgba(106, 212, 255, ${alpha})`;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
      return `rgba(106, 212, 255, ${alpha})`;
    }
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function getShipSprite(imagePath) {
    if (!imagePath || typeof Image === "undefined") return null;
    const norm = String(imagePath).replace(/^\/+/, "");
    if (!norm) return null;
    if (!shipSpriteCache[norm]) {
      const img = new Image();
      img.onload = () => {
        if (state.campaign) {
          renderMap();
          if (state.selectedSystemId) {
            renderSystemHexMap();
          }
        }
      };
      img.src = norm;
      shipSpriteCache[norm] = img;
    }
    const cached = shipSpriteCache[norm];
    return (cached && cached.complete && cached.naturalWidth > 0) ? cached : null;
  }

  /**
   * Returns a ship's full undamaged/repaired raw point cost (including upgrades/enhancements,
   * never reduced by hull damage). Used to select a fleet's flagship sprite.
   */
  function getShipRawPointCost(sh) {
    if (!sh) return 0;
    const st = sh.state || {};
    const candidates = [
      Number(sh.pointCost),
      Number(st.rawPointCost),
      Number(st.fullPointCost),
      Number(st.pointCost)
    ].filter(v => Number.isFinite(v) && v > 0);
    return candidates.length > 0 ? Math.max(...candidates) : 0;
  }

  function getFleetLeadImagePath(entity) {
    const ships = (entity && entity.data && Array.isArray(entity.data.ships)) ? entity.data.ships : [];
    let bestImg = null;
    let bestCost = -1;
    for (const sh of ships) {
      if (!sh || String(sh.status || "").toUpperCase() === "DESTROYED") continue;
      const imgPath = (sh.state && sh.state.imagePath) || sh.imagePath || "";
      if (!imgPath) continue;
      // Always rank by full repaired raw point cost (upgrades included, damage ignored)
      const cost = getShipRawPointCost(sh);
      if (cost > bestCost) {
        bestCost = cost;
        bestImg = imgPath;
      }
    }
    return bestImg;
  }

  // ── High-Resolution Hybrid Icons (FV Lead-Ship Fleets + Shaded Metallic Structures) ──
  function drawCampaignIcon(ctx, type, x, y, r, color, isSelected, entity) {
    const col = color || "#6ad4ff";
    ctx.save();
    ctx.translate(x, y);

    if (isSelected) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 5.5, 0, Math.PI * 2);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    const hullGrad = ctx.createLinearGradient(-r, -r, r, r);
    hullGrad.addColorStop(0, "#e6f0fa");
    hullGrad.addColorStop(0.55, "#7489a0");
    hullGrad.addColorStop(1, "#253444");

    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    if (type === "fleet") {
      // Unidentified long-range sensor contact blip (Tier 1 intel)
      if (entity && entity.data && entity.data.isContact) {
        const ringR = r + 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(18, 22, 28, 0.88)";
        ctx.fill();
        ctx.save();
        ctx.setLineDash([Math.max(2.5, r * 0.3), Math.max(2, r * 0.22)]);
        ctx.strokeStyle = "#f0b24a";
        ctx.lineWidth = Math.max(1.3, r * 0.14);
        ctx.stroke();
        ctx.restore();

        // Radar diamond blip
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.65);
        ctx.lineTo(r * 0.65, 0);
        ctx.lineTo(0, r * 0.65);
        ctx.lineTo(-r * 0.65, 0);
        ctx.closePath();
        ctx.fillStyle = "rgba(240, 178, 74, 0.35)";
        ctx.fill();
        ctx.strokeStyle = "#ffd98a";
        ctx.lineWidth = 1.1;
        ctx.stroke();

        ctx.fillStyle = "#fff4d2";
        ctx.font = `bold ${Math.max(8, Math.round(r * 0.85))}px Consolas, monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("?", 0, 0.5);
        ctx.restore();
        return;
      }

      // Option 4 Hybrid Fleet: Player-colored tactical glow & ring + actual FV lead-ship sprite
      const ringR = r + 2.5;
      const halo = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, ringR + 2);
      halo.addColorStop(0, hexToRgba(col, 0.42));
      halo.addColorStop(0.75, hexToRgba(col, 0.14));
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, ringR + 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(4, 15, 25, 0.86)";
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.5, r * 0.14);
      ctx.stroke();

      const leadPath = getFleetLeadImagePath(entity);
      const leadImg = leadPath ? getShipSprite(leadPath) : null;
      if (leadImg) {
        const maxDim = ringR * 1.72;
        const aspect = (leadImg.naturalWidth || 1) / Math.max(1, leadImg.naturalHeight || 1);
        const dw = aspect >= 1 ? maxDim : maxDim * aspect;
        const dh = aspect >= 1 ? maxDim / aspect : maxDim;
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, ringR - 0.8, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(leadImg, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
      } else {
        // Fallback: Shaded metallic 3-ship delta cruiser formation with player-colored livery
        ctx.fillStyle = hullGrad;
        ctx.strokeStyle = "#cfe0f2";
        ctx.lineWidth = 0.7;
        // Lead cruiser
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.88);
        ctx.lineTo(r * 0.24, -r * 0.22);
        ctx.lineTo(r * 0.34, r * 0.52);
        ctx.lineTo(0, r * 0.36);
        ctx.lineTo(-r * 0.34, r * 0.52);
        ctx.lineTo(-r * 0.24, -r * 0.22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Livery stripe
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.65);
        ctx.lineTo(r * 0.12, -r * 0.1);
        ctx.lineTo(0, r * 0.24);
        ctx.lineTo(-r * 0.12, -r * 0.1);
        ctx.closePath();
        ctx.fill();
        // Flanking escorts
        [-1, 1].forEach(side => {
          ctx.fillStyle = hullGrad;
          ctx.beginPath();
          ctx.moveTo(side * r * 0.56, -r * 0.08);
          ctx.lineTo(side * r * 0.74, r * 0.56);
          ctx.lineTo(side * r * 0.42, r * 0.46);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(side * r * 0.56, r * 0.28, Math.max(1.1, r * 0.1), 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Crisp player-color ownership pip on bottom-right rim
      const pipR = Math.max(2.2, r * 0.24);
      ctx.beginPath();
      ctx.arc(ringR * 0.68, ringR * 0.68, pipR, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.9;
      ctx.stroke();
    } else if (type === "jump_gate") {
      // Shaded Metallic Babylon 5 Jump Gate with player-colored hyperspace vortex & emitter tips
      const vortexR = r * 0.88;
      const vortex = ctx.createRadialGradient(0, 0, r * 0.06, 0, 0, vortexR);
      vortex.addColorStop(0, "#ffffff");
      vortex.addColorStop(0.38, col);
      vortex.addColorStop(0.76, hexToRgba(col, 0.32));
      vortex.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = vortex;
      ctx.beginPath();
      ctx.arc(0, 0, vortexR, 0, Math.PI * 2);
      ctx.fill();

      // Inner dashed energy ring
      ctx.save();
      ctx.setLineDash([Math.max(2, r * 0.22), Math.max(1.5, r * 0.16)]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.82)";
      ctx.lineWidth = Math.max(0.8, r * 0.08);
      ctx.stroke();
      ctx.restore();

      // 4 beveled metallic struts pointing inward
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 2);
        ctx.fillStyle = hullGrad;
        ctx.strokeStyle = "#cfe0f2";
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(-r * 0.16, -r * 1.12);
        ctx.lineTo(r * 0.16, -r * 1.12);
        ctx.lineTo(r * 0.10, -r * 0.44);
        ctx.lineTo(-r * 0.10, -r * 0.44);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Player-colored emitter tip
        ctx.beginPath();
        ctx.arc(0, -r * 0.46, Math.max(1.4, r * 0.14), 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 0.7;
        ctx.stroke();
        ctx.restore();
      }
    } else if (type === "star_base") {
      // Shaded Metallic Starbase: tactical field, 6 metallic spokes, outer armored ring, dashed player trim & core
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.06, 0, Math.PI * 2);
      ctx.fillStyle = hexToRgba(col, 0.16);
      ctx.fill();
      ctx.save();
      ctx.setLineDash([Math.max(2, r * 0.22), Math.max(1.5, r * 0.16)]);
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.0, r * 0.09);
      ctx.stroke();
      ctx.restore();

      // 6 metallic radial spokes
      ctx.strokeStyle = hullGrad;
      ctx.lineWidth = Math.max(1.8, r * 0.22);
      for (let i = 0; i < 3; i++) {
        const a = (Math.PI / 3) * i;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * -r * 0.92, Math.sin(a) * -r * 0.92);
        ctx.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
        ctx.stroke();
      }

      // Outer armored ring
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.strokeStyle = hullGrad;
      ctx.lineWidth = Math.max(2.0, r * 0.22);
      ctx.stroke();

      // Player-colored ring trim
      ctx.save();
      ctx.setLineDash([Math.max(2.5, r * 0.30), Math.max(2, r * 0.22)]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.0, r * 0.10);
      ctx.stroke();
      ctx.restore();

      // Central beveled hexagonal command hub
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        const px = Math.cos(a) * r * 0.50;
        const py = Math.sin(a) * r * 0.50;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = hullGrad;
      ctx.fill();
      ctx.strokeStyle = "#dbe8f6";
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // Glowing player-color core
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.27, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.11, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
    } else if (type === "shipyard") {
      // Shaded Metallic Drydock Gantry with player-colored stripes, clamps, keel under construction & welding sparks
      ctx.beginPath();
      ctx.arc(0, 0, r + 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(3, 12, 20, 0.84)";
      ctx.fill();
      ctx.strokeStyle = hexToRgba(col, 0.45);
      ctx.lineWidth = 0.9;
      ctx.stroke();

      const armW = r * 0.30;
      const armH = r * 1.48;
      // Left & right metallic gantry arms + base bridge
      ctx.fillStyle = hullGrad;
      ctx.strokeStyle = "#c8d8ea";
      ctx.lineWidth = 0.7;
      ctx.fillRect(-r * 0.86, -r * 0.78, armW, armH);
      ctx.strokeRect(-r * 0.86, -r * 0.78, armW, armH);
      ctx.fillRect(r * 0.56, -r * 0.78, armW, armH);
      ctx.strokeRect(r * 0.56, -r * 0.78, armW, armH);
      ctx.fillRect(-r * 0.86, r * 0.42, r * 1.72, r * 0.34);
      ctx.strokeRect(-r * 0.86, r * 0.42, r * 1.72, r * 0.34);

      // Player-colored gantry stripes & docking clamps
      ctx.fillStyle = col;
      ctx.fillRect(-r * 0.79, -r * 0.56, armW * 0.55, r * 0.36);
      ctx.fillRect(r * 0.63, -r * 0.56, armW * 0.55, r * 0.36);
      ctx.fillRect(-r * 0.56, -r * 0.34, r * 0.28, r * 0.11);
      ctx.fillRect(r * 0.28, -r * 0.34, r * 0.28, r * 0.11);
      ctx.fillRect(-r * 0.56, r * 0.10, r * 0.28, r * 0.11);
      ctx.fillRect(r * 0.28, r * 0.10, r * 0.28, r * 0.11);

      // Cruiser hull under construction inside bay
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.70);
      ctx.lineTo(r * 0.24, -r * 0.12);
      ctx.lineTo(r * 0.18, r * 0.34);
      ctx.lineTo(0, r * 0.24);
      ctx.lineTo(-r * 0.18, r * 0.34);
      ctx.lineTo(-r * 0.24, -r * 0.12);
      ctx.closePath();
      ctx.fillStyle = "#3c5268";
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.0;
      ctx.stroke();

      // Welding sparks
      ctx.fillStyle = "#fff7b2";
      ctx.beginPath();
      ctx.arc(-r * 0.26, -r * 0.28, Math.max(1.1, r * 0.09), 0, Math.PI * 2);
      ctx.arc(r * 0.26, r * 0.15, Math.max(1.1, r * 0.09), 0, Math.PI * 2);
      ctx.fill();
    } else if (type === "sensor_station") {
      // Shaded Metallic Long Range Sensor Station: orbital dish array + player-colored sensor wave arcs
      const aura = ctx.createRadialGradient(0, 0, r * 0.12, 0, 0, r * 1.15);
      aura.addColorStop(0, hexToRgba(col, 0.32));
      aura.addColorStop(0.7, hexToRgba(col, 0.10));
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Concentric radar wave arcs toward upper-right
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.1, r * 0.11);
      ctx.beginPath();
      ctx.arc(r * 0.08, -r * 0.08, r * 0.58, -Math.PI * 0.45, Math.PI * 0.02);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.08, -r * 0.08, r * 0.92, -Math.PI * 0.48, Math.PI * 0.06);
      ctx.stroke();

      // Metallic orbital base pylon (lower-left)
      ctx.fillStyle = hullGrad;
      ctx.strokeStyle = "#d8e7f6";
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(-r * 0.78, r * 0.78);
      ctx.lineTo(-r * 0.38, r * 0.22);
      ctx.lineTo(-r * 0.14, r * 0.46);
      ctx.lineTo(-r * 0.50, r * 0.86);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Shaded metallic parabolic dish angled toward upper-right
      ctx.beginPath();
      ctx.arc(-r * 0.06, r * 0.06, r * 0.58, Math.PI * 0.35, Math.PI * 1.15);
      ctx.closePath();
      ctx.fillStyle = hullGrad;
      ctx.fill();
      ctx.strokeStyle = "#e6f2ff";
      ctx.lineWidth = Math.max(1.0, r * 0.10);
      ctx.stroke();

      // Player-colored focal boom & emitter node
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.3, r * 0.13);
      ctx.beginPath();
      ctx.moveTo(-r * 0.24, r * 0.24);
      ctx.lineTo(r * 0.16, -r * 0.16);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(r * 0.18, -r * 0.18, Math.max(1.6, r * 0.18), 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.8;
      ctx.stroke();
    } else if (type === "hyperspace_beacon") {
      // Shaded Metallic Hyperspace Beacon (HSB): navigational spire buoy + pulsing hyperspace diamond
      const aura = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.1);
      aura.addColorStop(0, hexToRgba(col, 0.42));
      aura.addColorStop(0.65, hexToRgba(col, 0.12));
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2);
      ctx.fill();

      // Subtle dashed beacon broadcast ring
      ctx.save();
      ctx.setLineDash([Math.max(2, r * 0.26), Math.max(2, r * 0.24)]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
      ctx.strokeStyle = hexToRgba(col, 0.72);
      ctx.lineWidth = Math.max(0.9, r * 0.09);
      ctx.stroke();
      ctx.restore();

      // Metallic vertical navigational spire
      ctx.fillStyle = hullGrad;
      ctx.strokeStyle = "#dce8f5";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.96);
      ctx.lineTo(r * 0.24, -r * 0.22);
      ctx.lineTo(r * 0.24, r * 0.22);
      ctx.lineTo(0, r * 0.96);
      ctx.lineTo(-r * 0.24, r * 0.22);
      ctx.lineTo(-r * 0.24, -r * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Horizontal stabilizer fins
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, 0);
      ctx.lineTo(-r * 0.24, -r * 0.14);
      ctx.lineTo(-r * 0.24, r * 0.14);
      ctx.closePath();
      ctx.moveTo(r * 0.72, 0);
      ctx.lineTo(r * 0.24, -r * 0.14);
      ctx.lineTo(r * 0.24, r * 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing player-colored beacon core diamond
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.34);
      ctx.lineTo(r * 0.34, 0);
      ctx.lineTo(0, r * 0.34);
      ctx.lineTo(-r * 0.34, 0);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.85;
      ctx.stroke();
    } else if (type === "supply_base") {
      // Shaded Metallic Supply Base: orbital logistics depot with 4 cargo pods & player-colored docking hub
      const aura = ctx.createRadialGradient(0, 0, r * 0.12, 0, 0, r * 1.12);
      aura.addColorStop(0, hexToRgba(col, 0.30));
      aura.addColorStop(0.7, hexToRgba(col, 0.08));
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.12, 0, Math.PI * 2);
      ctx.fill();

      // Cross docking arms
      ctx.strokeStyle = hullGrad;
      ctx.lineWidth = Math.max(2.0, r * 0.24);
      ctx.beginPath();
      ctx.moveTo(-r * 0.84, 0);
      ctx.lineTo(r * 0.84, 0);
      ctx.moveTo(0, -r * 0.84);
      ctx.lineTo(0, r * 0.84);
      ctx.stroke();

      // 4 armored cargo bay pods in the quadrants
      const bays = [
        [-r * 0.72, -r * 0.72],
        [r * 0.26, -r * 0.72],
        [-r * 0.72, r * 0.26],
        [r * 0.26, r * 0.26]
      ];
      const bw = r * 0.46;
      bays.forEach(([bx, by]) => {
        ctx.fillStyle = hullGrad;
        ctx.fillRect(bx, by, bw, bw);
        ctx.strokeStyle = "#d8e7f6";
        ctx.lineWidth = 0.7;
        ctx.strokeRect(bx, by, bw, bw);
        // Player-colored cargo stripe
        ctx.fillStyle = col;
        ctx.fillRect(bx + bw * 0.18, by + bw * 0.38, bw * 0.64, bw * 0.24);
      });

      // Central octagonal logistics hub
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = "#18293a";
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.4, r * 0.14);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
    } else if (type === "mining_facility") {
      // Crisp dark circular backing badge + metallic mining deck
      ctx.beginPath();
      ctx.arc(0, 0, r + 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(3, 12, 20, 0.88)";
      ctx.fill();
      ctx.strokeStyle = "rgba(198, 226, 255, 0.22)";
      ctx.lineWidth = 0.85;
      ctx.stroke();

      ctx.fillStyle = col;
      ctx.fillRect(-r * 0.78, r * 0.08, r * 1.56, r * 0.64);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.8;
      ctx.strokeRect(-r * 0.78, r * 0.08, r * 1.56, r * 0.64);

      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.5, r * 0.16);
      ctx.beginPath();
      ctx.moveTo(-r * 0.56, r * 0.08);
      ctx.lineTo(-r * 0.34, -r * 0.84);
      ctx.lineTo(-r * 0.12, r * 0.08);
      ctx.moveTo(r * 0.12, r * 0.08);
      ctx.lineTo(r * 0.34, -r * 0.84);
      ctx.lineTo(r * 0.56, r * 0.08);
      ctx.stroke();

      ctx.fillStyle = "#fff3b0";
      ctx.fillRect(-r * 0.42, r * 0.28, r * 0.26, r * 0.22);
      ctx.fillRect(r * 0.16, r * 0.28, r * 0.26, r * 0.22);
    } else if (type === "freighter") {
      ctx.beginPath();
      ctx.arc(0, 0, r + 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(3, 12, 20, 0.88)";
      ctx.fill();
      ctx.strokeStyle = "rgba(198, 226, 255, 0.22)";
      ctx.lineWidth = 0.85;
      ctx.stroke();

      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.9);
      ctx.lineTo(r * 0.36, -r * 0.45);
      ctx.lineTo(-r * 0.36, -r * 0.45);
      ctx.closePath();
      ctx.fill();

      const pods = [
        [-r * 0.72, -r * 0.36, r * 0.52, r * 0.44],
        [r * 0.20, -r * 0.36, r * 0.52, r * 0.44],
        [-r * 0.72, r * 0.18, r * 0.52, r * 0.46],
        [r * 0.20, r * 0.18, r * 0.52, r * 0.46]
      ];
      pods.forEach(([px, py, pw, ph]) => {
        ctx.fillStyle = col;
        ctx.fillRect(px, py, pw, ph);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
        ctx.lineWidth = 0.8;
        ctx.strokeRect(px, py, pw, ph);
      });

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.45);
      ctx.lineTo(0, r * 0.76);
      ctx.stroke();
    } else if (type === "colony") {
      // Planetary Colony dome & spire icon
      ctx.beginPath();
      ctx.arc(0, 0, r + 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(3, 12, 20, 0.88)";
      ctx.fill();
      ctx.strokeStyle = "rgba(198, 226, 255, 0.22)";
      ctx.lineWidth = 0.85;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, r * 0.25, r * 0.68, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.fillStyle = "#d8e6f4";
      ctx.fillRect(-r * 0.72, r * 0.25, r * 1.44, r * 0.34);
    } else if (type === "outpost") {
      // Frontier Outpost diamond & sensor mast icon
      ctx.beginPath();
      ctx.arc(0, 0, r + 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(3, 12, 20, 0.88)";
      ctx.fill();
      ctx.strokeStyle = "rgba(198, 226, 255, 0.22)";
      ctx.lineWidth = 0.85;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -r * 0.82);
      ctx.lineTo(r * 0.65, 0);
      ctx.lineTo(0, r * 0.82);
      ctx.lineTo(-r * 0.65, 0);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
    } else if (type === "bureaucracy") {
      // Imperial Bureaucracy pillars & pediment icon
      ctx.beginPath();
      ctx.arc(0, 0, r + 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(3, 12, 20, 0.88)";
      ctx.fill();
      ctx.strokeStyle = "rgba(198, 226, 255, 0.22)";
      ctx.lineWidth = 0.85;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -r * 0.82);
      ctx.lineTo(r * 0.74, -r * 0.28);
      ctx.lineTo(-r * 0.74, -r * 0.28);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.fillStyle = "#dce8f5";
      ctx.fillRect(-r * 0.56, -r * 0.22, r * 0.22, r * 0.68);
      ctx.fillRect(-r * 0.11, -r * 0.22, r * 0.22, r * 0.68);
      ctx.fillRect(r * 0.34, -r * 0.22, r * 0.22, r * 0.68);
      ctx.fillStyle = col;
      ctx.fillRect(-r * 0.72, r * 0.48, r * 1.44, r * 0.22);
    } else if (type === "fleet_hq") {
      // Fleet HQ command chevron & star icon
      ctx.beginPath();
      ctx.arc(0, 0, r + 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(3, 12, 20, 0.88)";
      ctx.fill();
      ctx.strokeStyle = "rgba(198, 226, 255, 0.22)";
      ctx.lineWidth = 0.85;
      ctx.stroke();

      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1.8, r * 0.22);
      ctx.beginPath();
      ctx.moveTo(-r * 0.62, r * 0.18);
      ctx.lineTo(0, -r * 0.52);
      ctx.lineTo(r * 0.62, r * 0.18);
      ctx.moveTo(-r * 0.52, r * 0.62);
      ctx.lineTo(0, 0);
      ctx.lineTo(r * 0.52, r * 0.62);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -r * 0.72, r * 0.18, 0, Math.PI * 2);
      ctx.fillStyle = "#fff3b0";
      ctx.fill();
    } else if (type === "mine_field") {
      ctx.beginPath();
      ctx.arc(0, 0, r + 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(3, 12, 20, 0.88)";
      ctx.fill();
      ctx.strokeStyle = "rgba(198, 226, 255, 0.22)";
      ctx.lineWidth = 0.85;
      ctx.stroke();

      const pts = [
        { ox: -r * 0.44, oy: -r * 0.32, mr: r * 0.26 },
        { ox: r * 0.44, oy: -r * 0.16, mr: r * 0.26 },
        { ox: 0, oy: r * 0.44, mr: r * 0.28 }
      ];
      pts.forEach(p => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.2;
        for (let k = 0; k < 8; k++) {
          const a = (Math.PI / 4) * k;
          ctx.beginPath();
          ctx.moveTo(p.ox + Math.cos(a) * p.mr * 0.7, p.oy + Math.sin(a) * p.mr * 0.7);
          ctx.lineTo(p.ox + Math.cos(a) * (p.mr + r * 0.24), p.oy + Math.sin(a) * (p.mr + r * 0.24));
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(p.ox, p.oy, p.mr, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.ox, p.oy, p.mr * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
      });
    }

    ctx.restore();
  }

  function getIconSvg(type, color, size) {
    const s = size || 20;
    const c = escapeHtml(color || "#6ad4ff");
    let inner = "";
    if (type === "fleet") {
      inner = `<circle cx="12" cy="12" r="10.2" fill="rgba(4,15,25,0.85)" stroke="${c}" stroke-width="1.4"/><polygon points="12,3.5 14.8,9.8 15.8,17.2 12,15.2 8.2,17.2 9.2,9.8" fill="#a8bed6" stroke="#e6f0fa" stroke-width="0.7" stroke-linejoin="round"/><polygon points="12,5.5 13.4,10.5 12,14 10.6,10.5" fill="${c}"/><circle cx="18.6" cy="18.6" r="2.2" fill="${c}" stroke="#ffffff" stroke-width="0.8"/>`;
    } else if (type === "jump_gate") {
      inner = `<circle cx="12" cy="12" r="7.5" fill="${c}" fill-opacity="0.32"/><circle cx="12" cy="12" r="4.8" fill="none" stroke="#ffffff" stroke-width="0.9" stroke-dasharray="2.6 1.8"/><polygon points="10.8,1.5 13.2,1.5 12.7,7.5 11.3,7.5" fill="#b4c8de" stroke="#e4eef8" stroke-width="0.5"/><polygon points="10.8,22.5 13.2,22.5 12.7,16.5 11.3,16.5" fill="#b4c8de" stroke="#e4eef8" stroke-width="0.5"/><polygon points="1.5,10.8 1.5,13.2 7.5,12.7 7.5,11.3" fill="#b4c8de" stroke="#e4eef8" stroke-width="0.5"/><polygon points="22.5,10.8 22.5,13.2 16.5,12.7 16.5,11.3" fill="#b4c8de" stroke="#e4eef8" stroke-width="0.5"/><circle cx="12" cy="7.3" r="1.2" fill="${c}" stroke="#fff" stroke-width="0.5"/><circle cx="12" cy="16.7" r="1.2" fill="${c}" stroke="#fff" stroke-width="0.5"/><circle cx="7.3" cy="12" r="1.2" fill="${c}" stroke="#fff" stroke-width="0.5"/><circle cx="16.7" cy="12" r="1.2" fill="${c}" stroke="#fff" stroke-width="0.5"/><circle cx="12" cy="12" r="2.1" fill="#ffffff"/>`;
    } else if (type === "star_base") {
      inner = `<circle cx="12" cy="12" r="9.8" fill="${c}" fill-opacity="0.14" stroke="${c}" stroke-width="0.9" stroke-dasharray="2.4 1.8"/><path d="M12,3 L12,21 M4.2,7.5 L19.8,16.5 M19.8,7.5 L4.2,16.5" stroke="#8da4bc" stroke-width="1.7"/><circle cx="12" cy="12" r="7.4" fill="none" stroke="#9eb4cb" stroke-width="1.8"/><circle cx="12" cy="12" r="7.4" fill="none" stroke="${c}" stroke-width="0.9" stroke-dasharray="3 2.2"/><polygon points="12,7 16.3,9.5 16.3,14.5 12,17 7.7,14.5 7.7,9.5" fill="#9fb5cc" stroke="#e2edf8" stroke-width="0.7"/><circle cx="12" cy="12" r="2.6" fill="${c}" stroke="#ffffff" stroke-width="0.7"/><circle cx="12" cy="12" r="1" fill="#ffffff"/>`;
    } else if (type === "shipyard") {
      inner = `<rect x="3.5" y="3.5" width="3" height="17" rx="0.6" fill="#9fb5cc" stroke="#dce7f2" stroke-width="0.6"/><rect x="17.5" y="3.5" width="3" height="17" rx="0.6" fill="#9fb5cc" stroke="#dce7f2" stroke-width="0.6"/><rect x="3.5" y="17" width="17" height="3.5" rx="0.6" fill="#9fb5cc" stroke="#dce7f2" stroke-width="0.6"/><rect x="4.2" y="5.5" width="1.6" height="3.8" fill="${c}"/><rect x="18.2" y="5.5" width="1.6" height="3.8" fill="${c}"/><path d="M6.5,8.5 L9.2,8.5 M14.8,8.5 L17.5,8.5 M6.5,13.5 L9.2,13.5 M14.8,13.5 L17.5,13.5" stroke="${c}" stroke-width="1.2"/><polygon points="12,4.5 14.3,10.5 13.8,15.5 12,14.2 10.2,15.5 9.7,10.5" fill="#465c73" stroke="${c}" stroke-width="0.9"/><circle cx="9.2" cy="8.5" r="0.9" fill="#fff7b2"/><circle cx="14.8" cy="13.5" r="0.9" fill="#fff7b2"/>`;
    } else if (type === "sensor_station") {
      inner = `<circle cx="12" cy="12" r="9.5" fill="${c}" fill-opacity="0.14"/><path d="M13,5.5 A7,7 0 0 1 18.5,11" fill="none" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/><path d="M13,2.5 A10,10 0 0 1 21.5,11" fill="none" stroke="${c}" stroke-width="1.2" stroke-linecap="round" opacity="0.8"/><polygon points="3.5,19.5 8.5,13.8 11,16.2 6.5,20.8" fill="#8da4bc" stroke="#dce7f2" stroke-width="0.6"/><path d="M14.2,17.2 A6.8,6.8 0 0 1 6.8,9.8 Z" fill="#a8bed6" stroke="#e6f2ff" stroke-width="0.9"/><line x1="9.6" y1="14.4" x2="14" y2="10" stroke="${c}" stroke-width="1.5"/><circle cx="14.2" cy="9.8" r="2.1" fill="${c}" stroke="#ffffff" stroke-width="0.8"/>`;
    } else if (type === "hyperspace_beacon") {
      inner = `<circle cx="12" cy="12" r="9.2" fill="${c}" fill-opacity="0.14" stroke="${c}" stroke-width="0.9" stroke-dasharray="2.4 2"/><polygon points="12,2 14.4,9.6 14.4,14.4 12,22 9.6,14.4 9.6,9.6" fill="#a8bed6" stroke="#e2edf8" stroke-width="0.7"/><polygon points="4.5,12 9.6,10.5 9.6,13.5" fill="#9eb4cb" stroke="#dce7f2" stroke-width="0.6"/><polygon points="19.5,12 14.4,10.5 14.4,13.5" fill="#9eb4cb" stroke="#dce7f2" stroke-width="0.6"/><polygon points="12,8.4 15.6,12 12,15.6 8.4,12" fill="${c}" stroke="#ffffff" stroke-width="0.85"/>`;
    } else if (type === "supply_base") {
      inner = `<path d="M12,3 L12,21 M3,12 L21,12" stroke="#8da4bc" stroke-width="2.1"/><rect x="4" y="4" width="5.2" height="5.2" rx="0.6" fill="#9fb5cc" stroke="#e2edf8" stroke-width="0.6"/><rect x="14.8" y="4" width="5.2" height="5.2" rx="0.6" fill="#9fb5cc" stroke="#e2edf8" stroke-width="0.6"/><rect x="4" y="14.8" width="5.2" height="5.2" rx="0.6" fill="#9fb5cc" stroke="#e2edf8" stroke-width="0.6"/><rect x="14.8" y="14.8" width="5.2" height="5.2" rx="0.6" fill="#9fb5cc" stroke="#e2edf8" stroke-width="0.6"/><rect x="5" y="5.9" width="3.2" height="1.4" fill="${c}"/><rect x="15.8" y="5.9" width="3.2" height="1.4" fill="${c}"/><rect x="5" y="16.7" width="3.2" height="1.4" fill="${c}"/><rect x="15.8" y="16.7" width="3.2" height="1.4" fill="${c}"/><circle cx="12" cy="12" r="4.2" fill="#18293a" stroke="${c}" stroke-width="1.5"/><circle cx="12" cy="12" r="1.6" fill="#ffffff"/>`;
    } else if (type === "mining_facility") {
      inner = `<rect x="4" y="13" width="16" height="6.8" fill="${c}" stroke="#ffffff" stroke-width="0.8"/><polyline points="6.2,13 8.5,3.5 10.8,13" fill="none" stroke="${c}" stroke-width="1.9"/><polyline points="13.2,13 15.5,3.5 17.8,13" fill="none" stroke="${c}" stroke-width="1.9"/><rect x="7.5" y="15" width="3" height="2.4" fill="#fff3b0"/><rect x="13.5" y="15" width="3" height="2.4" fill="#fff3b0"/>`;
    } else if (type === "freighter") {
      inner = `<polygon points="12,3 15.8,8 8.2,8" fill="${c}"/><rect x="4.5" y="8.6" width="5.4" height="4.6" fill="${c}" stroke="rgba(255,255,255,0.7)" stroke-width="0.8"/><rect x="14.1" y="8.6" width="5.4" height="4.6" fill="${c}" stroke="rgba(255,255,255,0.7)" stroke-width="0.8"/><rect x="4.5" y="14.2" width="5.4" height="4.8" fill="${c}" stroke="rgba(255,255,255,0.7)" stroke-width="0.8"/><rect x="14.1" y="14.2" width="5.4" height="4.8" fill="${c}" stroke="rgba(255,255,255,0.7)" stroke-width="0.8"/><line x1="12" y1="8" x2="12" y2="20" stroke="#ffffff" stroke-width="1.5"/>`;
    } else if (type === "colony") {
      inner = `<path d="M4,15 A8,8 0 0 1 20,15 Z" fill="${c}" stroke="#ffffff" stroke-width="0.9"/><rect x="3.5" y="15" width="17" height="3.8" rx="0.8" fill="#c7daee" stroke="#ffffff" stroke-width="0.6"/><circle cx="12" cy="11.5" r="2" fill="#fff3b0"/>`;
    } else if (type === "outpost") {
      inner = `<polygon points="12,3 19.5,12 12,21 4.5,12" fill="${c}" stroke="#ffffff" stroke-width="0.95"/><circle cx="12" cy="12" r="2.8" fill="#ffffff"/><circle cx="12" cy="12" r="9.8" fill="none" stroke="${c}" stroke-width="0.9" stroke-dasharray="2.4 2"/>`;
    } else if (type === "bureaucracy") {
      inner = `<polygon points="12,3.2 20,8.8 4,8.8" fill="${c}" stroke="#ffffff" stroke-width="0.7"/><rect x="5.5" y="9.6" width="2.6" height="7.6" fill="#dce8f5"/><rect x="10.7" y="9.6" width="2.6" height="7.6" fill="#dce8f5"/><rect x="15.9" y="9.6" width="2.6" height="7.6" fill="#dce8f5"/><rect x="4" y="17.8" width="16" height="2.6" rx="0.5" fill="${c}"/>`;
    } else if (type === "fleet_hq") {
      inner = `<polyline points="5,13.5 12,6.5 19,13.5" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><polyline points="6.5,18.5 12,13 17.5,18.5" fill="none" stroke="#dce8f5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="4.2" r="1.8" fill="#fff3b0"/>`;
    } else if (type === "mine_field") {
      inner = `<path d="M7.5,4 L7.5,13 M3,8.5 L12,8.5 M4.5,5.5 L10.5,11.5 M10.5,5.5 L4.5,11.5 M16.5,5.5 L16.5,14.5 M12,10 L21,10 M13.5,7 L19.5,13 M19.5,7 L13.5,13 M12,12 L12,21 M7.5,16.5 L16.5,16.5 M9,13.5 L15,19.5 M15,13.5 L9,19.5" stroke="${c}" stroke-width="1.2"/><circle cx="7.5" cy="8.5" r="2.7" fill="${c}"/><circle cx="16.5" cy="10" r="2.7" fill="${c}"/><circle cx="12" cy="16.5" r="2.9" fill="${c}"/><circle cx="7.5" cy="8.5" r="1.1" fill="#ffffff"/><circle cx="16.5" cy="10" r="1.1" fill="#ffffff"/><circle cx="12" cy="16.5" r="1.2" fill="#ffffff"/>`;
    } else {
      inner = `<circle cx="12" cy="12" r="6" fill="${c}"/>`;
    }
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getGeometry(canvas, cfg) {
    const padX = 70;
    const padY = 70;
    const viewW = canvas.clientWidth || window.innerWidth;
    const viewH = canvas.clientHeight || window.innerHeight;
    const availW = Math.max(200, viewW - padX * 2);
    const availH = Math.max(200, viewH - padY * 2);
    const aspect = cfg.width / cfg.height;

    let baseW = availW;
    let baseH = baseW / aspect;
    if (baseH > availH) {
      baseH = availH;
      baseW = baseH * aspect;
    }

    const drawW = baseW * state.zoom;
    const drawH = baseH * state.zoom;
    const originX = viewW / 2 - drawW / 2 + state.panX;
    const originY = viewH / 2 - drawH / 2 + state.panY;

    return {
      originX,
      originY,
      drawW,
      drawH,
      scaleX: drawW / cfg.width,
      scaleY: drawH / cfg.height
    };
  }

  function resizeCanvas() {
    const canvas = document.getElementById("cpMapCanvas");
    if (!canvas) return;
    const dpr = getCanvasDpr();
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    renderMap();
  }

  function renderMap() {
    const canvas = document.getElementById("cpMapCanvas");
    if (!canvas || !canvas.getContext || !state.campaign) return;

    const cfg = state.campaign.mapConfig;
    const ctx = canvas.getContext("2d");
    const dpr = getCanvasDpr();
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const geom = getGeometry(canvas, cfg);

    ctx.clearRect(0, 0, w, h);

    // Deep space background
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
    bg.addColorStop(0, "#081f2e");
    bg.addColorStop(1, "#02070c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Background stars
    const rng = mulberry32(cfg.seed || 104729);
    ctx.fillStyle = "rgba(198, 226, 255, 0.28)";
    for (let i = 0; i < 140; i++) {
      ctx.fillRect(rng() * w, rng() * h, 1.3, 1.3);
    }

    // Sector Grid
    const stepX = cfg.width > 50 ? 10 : (cfg.width > 25 ? 5 : 1);
    const stepY = cfg.height > 50 ? 10 : (cfg.height > 25 ? 5 : 1);
    ctx.strokeStyle = "rgba(33, 90, 122, 0.32)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= cfg.width; x += stepX) {
      const px = Math.round(geom.originX + x * geom.scaleX) + 0.5;
      ctx.beginPath();
      ctx.moveTo(px, geom.originY);
      ctx.lineTo(px, geom.originY + geom.drawH);
      ctx.stroke();
    }
    if (cfg.width % stepX !== 0) {
      const px = Math.round(geom.originX + cfg.width * geom.scaleX) + 0.5;
      ctx.beginPath();
      ctx.moveTo(px, geom.originY);
      ctx.lineTo(px, geom.originY + geom.drawH);
      ctx.stroke();
    }
    for (let y = 0; y <= cfg.height; y += stepY) {
      const py = Math.round(geom.originY + y * geom.scaleY) + 0.5;
      ctx.beginPath();
      ctx.moveTo(geom.originX, py);
      ctx.lineTo(geom.originX + geom.drawW, py);
      ctx.stroke();
    }
    if (cfg.height % stepY !== 0) {
      const py = Math.round(geom.originY + cfg.height * geom.scaleY) + 0.5;
      ctx.beginPath();
      ctx.moveTo(geom.originX, py);
      ctx.lineTo(geom.originX + geom.drawW, py);
      ctx.stroke();
    }

    // Space Terrain
    const avgScale = (geom.scaleX + geom.scaleY) * 0.5;
    for (const tf of cfg.terrainFeatures || []) {
      const tx = geom.originX + tf.x * geom.scaleX;
      const ty = geom.originY + tf.y * geom.scaleY;
      const radPx = Math.max(10, tf.radius * avgScale);
      ctx.save();
      const grad = ctx.createRadialGradient(tx, ty, 2, tx, ty, radPx);
      if (tf.type === "black_hole") {
        grad.addColorStop(0, "rgba(255, 140, 40, 0.45)");
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      } else if (tf.type === "pulsar" || tf.type === "ion_storm") {
        grad.addColorStop(0, "rgba(106, 212, 255, 0.4)");
        grad.addColorStop(1, "rgba(106, 212, 255, 0)");
      } else {
        grad.addColorStop(0, "rgba(186, 104, 200, 0.35)");
        grad.addColorStop(1, "rgba(186, 104, 200, 0)");
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(tx, ty, radPx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const systems = cfg.systems || [];
    const sysById = new Map(systems.map(s => [s.id, s]));
    const myFaction = state.campaign.mySlot ? state.campaign.mySlot.faction : null;
    state.mapIconHits = [];
    state.combatIconHits = [];

    // Jump Gates: draw links between ALL Jump Gate systems within 3u (plus any explicit gate edges)
    ctx.strokeStyle = "rgba(106, 212, 255, 0.55)";
    ctx.lineWidth = 1.5;
    const drawnGatePairs = new Set();
    const drawGateLink = (a, b) => {
      if (!a || !b || a.id === b.id) return;
      const key = a.id < b.id ? `${a.id}:${b.id}` : `${b.id}:${a.id}`;
      if (drawnGatePairs.has(key)) return;
      drawnGatePairs.add(key);
      ctx.beginPath();
      ctx.moveTo(geom.originX + a.x * geom.scaleX, geom.originY + a.y * geom.scaleY);
      ctx.lineTo(geom.originX + b.x * geom.scaleX, geom.originY + b.y * geom.scaleY);
      ctx.stroke();
    };
    const gatedSystems = systems.filter(s => systemHasJumpGate(s));
    for (let i = 0; i < gatedSystems.length; i++) {
      for (let j = i + 1; j < gatedSystems.length; j++) {
        if (getSystemDistanceUnits(gatedSystems[i], gatedSystems[j]) <= 3.0 + 1e-6) {
          drawGateLink(gatedSystems[i], gatedSystems[j]);
        }
      }
    }
    for (const g of cfg.jumpGates || []) {
      drawGateLink(sysById.get(g.from), sysById.get(g.to));
    }

    // Per-player Fog-of-War & Sensor Range Rings (active campaigns)
    const sensorSources = Array.isArray(state.campaign.sensorSources) ? state.campaign.sensorSources : [];
    const unitStep = state.campaign.distanceUnitStep || stepX;
    const unitPx = unitStep * ((geom.scaleX + geom.scaleY) * 0.5);
    const myColorForSensors = getPlayerColor(state.userId, "#6ad4ff");
    if (state.campaign.status === "ACTIVE" && sensorSources.length > 0 && typeof document !== "undefined") {
      try {
        if (!state._fogCanvas) {
          state._fogCanvas = document.createElement("canvas");
        }
        const fogCanvas = state._fogCanvas;
        const fw = Math.max(1, Math.round(w));
        const fh = Math.max(1, Math.round(h));
        if (fogCanvas.width !== fw || fogCanvas.height !== fh) {
          fogCanvas.width = fw;
          fogCanvas.height = fh;
        }
        const fctx = fogCanvas.getContext && fogCanvas.getContext("2d");
        if (fctx) {
          fctx.globalCompositeOperation = "source-over";
          fctx.clearRect(0, 0, fw, fh);
          fctx.fillStyle = "rgba(1, 5, 11, 0.56)";
          fctx.fillRect(0, 0, fw, fh);
          fctx.globalCompositeOperation = "destination-out";
          sensorSources.forEach(src => {
            const sx = geom.originX + src.x * geom.scaleX;
            const sy = geom.originY + src.y * geom.scaleY;
            const rad = Math.max(12, src.range * unitPx);
            const g = fctx.createRadialGradient(sx, sy, rad * 0.72, sx, sy, rad * 1.04);
            g.addColorStop(0, "rgba(0, 0, 0, 1)");
            g.addColorStop(1, "rgba(0, 0, 0, 0)");
            fctx.fillStyle = g;
            fctx.beginPath();
            fctx.arc(sx, sy, rad * 1.04, 0, Math.PI * 2);
            fctx.fill();
          });
          ctx.drawImage(fogCanvas, 0, 0, fw, fh);
        }
      } catch (_e) {
        // Ignore offscreen canvas errors in headless test environments
      }

      // Show all sensor range rings when toggled ON, or automatically on hover over a system / ELINT fleet / sensor station
      let ringsToDraw = [];
      if (state.showSensorRings) {
        ringsToDraw = sensorSources;
      } else if (state.hoveredSystemId) {
        ringsToDraw = sensorSources.filter(src => src.systemId === state.hoveredSystemId && (src.kind === "system" || src.kind === "outpost" || src.kind === "sensor_station"));
      } else if (state.hoveredMapIconKey) {
        const hk = state.hoveredMapIconKey;
        if (hk.startsWith("fleet:")) {
          const fid = parseInt(hk.slice(6), 10);
          ringsToDraw = sensorSources.filter(src => src.fleetId === fid && src.kind === "elint_fleet");
          if (ringsToDraw.length === 0) {
            // Also show if hovering a fleet with Exploration stance boosted sensors
            ringsToDraw = sensorSources.filter(src => src.fleetId === fid && src.range >= 2);
          }
        } else if (hk.startsWith("building:")) {
          const bid = parseInt(hk.slice(9), 10);
          const bObj = (state.campaign.buildings || []).find(b => b.id === bid && (b.buildingType === "sensor_station" || b.buildingType === "outpost"));
          if (bObj) {
            ringsToDraw = sensorSources.filter(src => src.systemId === bObj.systemId && (src.kind === "sensor_station" || src.kind === "outpost"));
          }
        }
      }

      if (ringsToDraw.length > 0) {
        ctx.save();
        ringsToDraw.forEach(src => {
          const sx = geom.originX + src.x * geom.scaleX;
          const sy = geom.originY + src.y * geom.scaleY;
          const rad = Math.max(12, src.range * unitPx);
          ctx.beginPath();
          ctx.arc(sx, sy, rad, 0, Math.PI * 2);
          ctx.setLineDash(src.kind === "sensor_station" ? [6, 4] : [3, 4]);
          ctx.strokeStyle = src.kind === "sensor_station" || src.kind === "elint_fleet"
            ? hexToRgba(myColorForSensors, 0.55)
            : hexToRgba(myColorForSensors, 0.36);
          ctx.lineWidth = (src.kind === "sensor_station" || src.kind === "elint_fleet") ? 1.5 : 1.1;
          ctx.stroke();

          if (!state.showSensorRings) {
            ctx.setLineDash([]);
            ctx.font = "bold 10px Consolas, monospace";
            ctx.textAlign = "center";
            const tag = src.kind === "elint_fleet"
              ? `ELINT Sensor ${src.range}u`
              : `Sensor ${src.range}u`;
            ctx.lineWidth = 3;
            ctx.strokeStyle = "rgba(2, 8, 14, 0.92)";
            ctx.strokeText(tag, sx, sy - rad - 6);
            ctx.fillStyle = "#bfeaff";
            ctx.fillText(tag, sx, sy - rad - 6);
          }
        });
        ctx.restore();
      }
      // Supply Line Overlay: draw shortest-loss corridor lines now; defer text labels until after icons so they adaptively avoid overlaps
      var deferredSupplyLabels = [];
      var occupiedBoxes = [];
      if (state.showSupplyOverlay && state.campaign && state.campaign.mySupply) {
        const sup = state.campaign.mySupply;
        const routes = sup.fleetRoutes || [];
        ctx.save();
        routes.forEach(fr => {
          const destSys = sysById.get(fr.systemId);
          if (!destSys) return;
          const dx = geom.originX + destSys.x * geom.scaleX;
          const dy = geom.originY + destSys.y * geom.scaleY;

          if (!fr.path || fr.path.length === 0 || fr.status === "CUT_OFF") {
            deferredSupplyLabels.push({
              x: dx,
              y: dy,
              text: "SUPPLY CUT OFF",
              color: "#ff5c5c",
              prefer: "top"
            });
            return;
          }

          const corridors = (fr.contributions && fr.contributions.length > 0) ? fr.contributions : [fr];
          const raidedSeen = new Set();
          corridors.forEach(corr => {
            const isRaided = (corr.raidedBy && corr.raidedBy.length > 0);
            const loss = Number(corr.lossPct) || 0;
            const color = isRaided || loss > 35
              ? "rgba(255, 92, 92, 0.92)"
              : (loss > 15 ? "rgba(255, 184, 77, 0.90)" : "rgba(76, 255, 160, 0.88)");

            if (corr.path && corr.path.length >= 2) {
              ctx.beginPath();
              corr.path.forEach((sid, idx) => {
                const sNode = sysById.get(sid);
                if (!sNode) return;
                const nx = geom.originX + sNode.x * geom.scaleX;
                const ny = geom.originY + sNode.y * geom.scaleY;
                if (idx === 0) ctx.moveTo(nx, ny);
                else ctx.lineTo(nx, ny);
              });
              ctx.setLineDash(isRaided ? [6, 4] : [8, 3]);
              ctx.strokeStyle = color;
              ctx.lineWidth = 2.4;
              ctx.stroke();
              ctx.setLineDash([]);
            }

            if (isRaided) {
              corr.raidedBy.forEach(rb => {
                if (raidedSeen.has(rb.systemId)) return;
                raidedSeen.add(rb.systemId);
                const rSys = sysById.get(rb.systemId);
                if (!rSys) return;
                const rx = geom.originX + rSys.x * geom.scaleX;
                const ry = geom.originY + rSys.y * geom.scaleY;
                ctx.beginPath();
                ctx.arc(rx, ry, 16, 0, Math.PI * 2);
                ctx.strokeStyle = "rgba(255, 92, 92, 0.95)";
                ctx.lineWidth = 2;
                ctx.stroke();
                deferredSupplyLabels.push({
                  x: rx,
                  y: ry,
                  text: "RAIDED",
                  color: "#ff6b6b",
                  prefer: "bottom"
                });
              });
            }
          });

          // Defer total supply points present + lost %/pts label so it adaptively avoids fleets, combat badges, and system text
          const anyRaided = (fr.raidedBy && fr.raidedBy.length > 0);
          const totLoss = Number(fr.lossPct) || 0;
          const lblColor = anyRaided || totLoss > 35
            ? "rgba(255, 92, 92, 0.98)"
            : (totLoss > 15 ? "rgba(255, 184, 77, 0.98)" : "rgba(76, 255, 160, 0.98)");
          const presentPts = typeof fr.presentSupply === "number" ? fr.presentSupply : (sup.availableSupply || 0);
          const lostPts = typeof fr.presentLostSupply === "number" && (fr.lostSupply || 0) === 0
            ? fr.presentLostSupply
            : (fr.lostSupply || 0);
          const baseCnt = Math.max(corridors.length, Number(fr.reachableBaseCount) || 0);
          const convTag = baseCnt > 1 ? ` [${baseCnt} bases]` : "";
          const lossPart = totLoss > 0 || lostPts > 0 ? ` (-${totLoss}% / -${lostPts})` : " (-0%)";
          deferredSupplyLabels.push({
            x: dx,
            y: dy,
            text: `Supply: ${presentPts.toLocaleString()} pts${lossPart}${convTag}`,
            color: lblColor,
            prefer: "top"
          });
        });
        ctx.restore();
      }
    }

    // Hyperspace Beacon (HSB) hover range lines: green dashed <= 1u, amber dashed <= 2u (suppressed while assessing fleet move targets)
    if (state.hoveredSystemId && !state.movingFleetId) {
      const hoveredSys = sysById.get(state.hoveredSystemId);
      if (hoveredSys) {
        const hx = geom.originX + hoveredSys.x * geom.scaleX;
        const hy = geom.originY + hoveredSys.y * geom.scaleY;
        ctx.save();
        ctx.setLineDash([5, 4]);
        for (const other of systems) {
          if (other.id === hoveredSys.id) continue;
          const du = getSystemDistanceUnits(hoveredSys, other);
          if (du <= 2.0 + 1e-6) {
            const ox = geom.originX + other.x * geom.scaleX;
            const oy = geom.originY + other.y * geom.scaleY;
            ctx.beginPath();
            ctx.moveTo(hx, hy);
            ctx.lineTo(ox, oy);
            if (du <= 1.0 + 1e-6) {
              ctx.strokeStyle = "rgba(76, 255, 143, 0.88)";
              ctx.lineWidth = 1.7;
            } else {
              ctx.strokeStyle = "rgba(255, 159, 67, 0.82)";
              ctx.lineWidth = 1.4;
            }
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    // Helper: draw intermediate turn demarcation ticks & badges along any leg requiring > 1 turn
    function drawMultiTurnDemarcations(x1, y1, x2, y2, legTurns, endTurn, legCol, prefix) {
      if (!legTurns || legTurns <= 1) return;
      const startTurn = Math.max(0, endTurn - legTurns);
      const ang = Math.atan2(y2 - y1, x2 - x1);
      const perpX = -Math.sin(ang);
      const perpY = Math.cos(ang);
      ctx.save();
      ctx.setLineDash([]);
      for (let k = 1; k < legTurns; k++) {
        const frac = k / legTurns;
        const mx = x1 + (x2 - x1) * frac;
        const my = y1 + (y2 - y1) * frac;
        const tickLen = 7;

        // Perpendicular turn demarcation bar across the route line
        ctx.beginPath();
        ctx.moveTo(mx - perpX * tickLen, my - perpY * tickLen);
        ctx.lineTo(mx + perpX * tickLen, my + perpY * tickLen);
        ctx.strokeStyle = legCol;
        ctx.lineWidth = 2.0;
        ctx.stroke();

        // Turn demarcation badge offset slightly off the line
        const bx = mx + perpX * 13;
        const by = my + perpY * 13;
        ctx.beginPath();
        ctx.arc(bx, by, 8, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(4, 14, 24, 0.95)";
        ctx.fill();
        ctx.strokeStyle = legCol;
        ctx.lineWidth = 1.25;
        ctx.stroke();

        ctx.font = "bold 8.5px Consolas, monospace";
        ctx.fillStyle = legCol;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`${prefix}${startTurn + k}`, bx, by + 0.5);
      }
      ctx.restore();
    }

    // Pending Fleet Movement Order Paths (multi-waypoint legs, numbered waypoints, ETA badge)
    const myMoveFleets = (state.campaign.fleets || []).filter(f => f.playerId === state.userId && f.pendingMove && f.pendingMove.toSystemId);
    if (myMoveFleets.length > 0) {
      ctx.save();
      myMoveFleets.forEach(fl => {
        const pm = fl.pendingMove;
        const playerCol = getPlayerColor(fl.playerId, "#5cd0ff");
        const legs = (Array.isArray(pm.waypoints) && pm.waypoints.length > 0)
          ? pm.waypoints
          : [{ fromSystemId: fl.systemId, toSystemId: pm.toSystemId, routeType: pm.routeType || "GATE", distanceUnits: pm.distanceUnits || 0, turn: 1 }];

        legs.forEach((leg, idx) => {
          const fromSys = sysById.get(leg.fromSystemId);
          const toSys = sysById.get(leg.toSystemId);
          if (!fromSys || !toSys) return;
          const x1 = geom.originX + fromSys.x * geom.scaleX;
          const y1 = geom.originY + fromSys.y * geom.scaleY;
          const x2 = geom.originX + toSys.x * geom.scaleX;
          const y2 = geom.originY + toSys.y * geom.scaleY;
          const legCol = (leg.routeType === "HSB_1" || leg.routeType === "HSB_SILENT_2")
            ? "#4cff8f"
            : (leg.routeType === "HSB_2" ? "#ff9f43" : "#5cd0ff");

          ctx.beginPath();
          ctx.setLineDash(leg.routeType === "HSB_1" ? [] : [7, 4]);
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.strokeStyle = legCol;
          ctx.lineWidth = 2.3;
          ctx.stroke();

          const legTurns = leg.turnsRemaining || leg.turns || (leg.routeType === "HSB_SILENT_2" ? 2 : 1);
          const stepNum = leg.turn || (idx + 1);
          if (legTurns > 1) {
            drawMultiTurnDemarcations(x1, y1, x2, y2, legTurns, stepNum, legCol, "T");
          }

          // Arrowhead near waypoint destination
          const ang = Math.atan2(y2 - y1, x2 - x1);
          const ax = x2 - Math.cos(ang) * 18;
          const ay = y2 - Math.sin(ang) * 18;
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(ax - Math.cos(ang - 0.45) * 8, ay - Math.sin(ang - 0.45) * 8);
          ctx.lineTo(ax - Math.cos(ang + 0.45) * 8, ay - Math.sin(ang + 0.45) * 8);
          ctx.closePath();
          ctx.fillStyle = legCol;
          ctx.fill();

          // Numbered waypoint pip for each turn stop
          ctx.beginPath();
          ctx.arc(x2 + 13, y2 - 13, 7.5, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(4, 14, 24, 0.94)";
          ctx.fill();
          ctx.strokeStyle = legCol;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.font = "bold 9px Consolas, monospace";
          ctx.fillStyle = legCol;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(`T${stepNum}`, x2 + 13, y2 - 12.5);
        });

        // Final destination ring & ETA pill
        const finalSys = sysById.get(pm.toSystemId);
        if (finalSys) {
          const fx = geom.originX + finalSys.x * geom.scaleX;
          const fy = geom.originY + finalSys.y * geom.scaleY;
          ctx.beginPath();
          ctx.setLineDash([4, 3]);
          ctx.arc(fx, fy, 18.5, 0, Math.PI * 2);
          ctx.strokeStyle = playerCol;
          ctx.lineWidth = 2.0;
          ctx.stroke();

          const eta = pm.etaTurns || legs.length || 1;
          ctx.setLineDash([]);
          ctx.font = "bold 9.5px Consolas, monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "alphabetic";
          ctx.lineWidth = 3;
          ctx.strokeStyle = "rgba(2, 8, 14, 0.95)";
          const etaTxt = `ETA ${eta}t`;
          ctx.strokeText(etaTxt, fx, fy + 31);
          ctx.fillStyle = "#8ee0ff";
          ctx.fillText(etaTxt, fx, fy + 31);
        }
      });
      ctx.restore();
    }

    // Move Target Mode rings & live multi-hop hover route preview
    let moveHoverOverlay = null;
    if (state.movingFleetId) {
      const movingFleet = (state.campaign.fleets || []).find(f => f.id === state.movingFleetId);
      const fromSys = movingFleet ? sysById.get(movingFleet.systemId) : null;

      if (state.moveTargets && state.moveTargets.size > 0) {
        ctx.save();
        state.moveTargets.forEach((info, targetSysId) => {
          // Highlight 1-turn direct targets with distinct rings so immediate range stays crystal clear
          if (info.etaTurns > 1) return;
          const ts = sysById.get(targetSysId);
          if (!ts) return;
          const tx = geom.originX + ts.x * geom.scaleX;
          const ty = geom.originY + ts.y * geom.scaleY;

          if (info.routeType === "HSB_1") {
            ctx.beginPath();
            ctx.arc(tx, ty, 20, 0, Math.PI * 2);
            ctx.setLineDash([]);
            ctx.strokeStyle = "#4cff8f";
            ctx.lineWidth = 2.4;
            ctx.stroke();
          } else if (info.routeType === "HSB_2") {
            ctx.beginPath();
            ctx.arc(tx, ty, 21, 0, Math.PI * 2);
            ctx.setLineDash([5, 3]);
            ctx.strokeStyle = "#ff9f43";
            ctx.lineWidth = 2.3;
            ctx.stroke();
          } else if (info.routeType === "GATE") {
            ctx.beginPath();
            ctx.arc(tx, ty, 19, 0, Math.PI * 2);
            ctx.setLineDash([4, 3]);
            ctx.strokeStyle = "#5cd0ff";
            ctx.lineWidth = 2.2;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(tx, ty, 23.5, 0, Math.PI * 2);
            ctx.setLineDash([2, 3]);
            ctx.strokeStyle = "rgba(92, 208, 255, 0.72)";
            ctx.lineWidth = 1.3;
            ctx.stroke();
          }
        });
        ctx.restore();
      }

      if (movingFleet && fromSys && state.hoveredSystemId && state.hoveredSystemId !== fromSys.id) {
        const hoveredSys = sysById.get(state.hoveredSystemId);
        if (hoveredSys) {
          const pathRes = findFleetPath(movingFleet, hoveredSys, state.movePathMode);
          const tx = geom.originX + hoveredSys.x * geom.scaleX;
          const ty = geom.originY + hoveredSys.y * geom.scaleY;

          if (pathRes.valid && pathRes.waypoints.length > 0) {
            ctx.save();
            pathRes.waypoints.forEach((leg, idx) => {
              const ls = sysById.get(leg.fromSystemId);
              const le = sysById.get(leg.toSystemId);
              if (!ls || !le) return;
              const x1 = geom.originX + ls.x * geom.scaleX;
              const y1 = geom.originY + ls.y * geom.scaleY;
              const x2 = geom.originX + le.x * geom.scaleX;
              const y2 = geom.originY + le.y * geom.scaleY;
              const legCol = (leg.routeType === "HSB_1" || leg.routeType === "HSB_SILENT_2")
                ? "#4cff8f"
                : (leg.routeType === "HSB_2" ? "#ff9f43" : "#5cd0ff");

              ctx.beginPath();
              ctx.setLineDash(leg.routeType === "HSB_1" ? [] : [6, 4]);
              ctx.moveTo(x1, y1);
              ctx.lineTo(x2, y2);
              ctx.strokeStyle = legCol;
              ctx.lineWidth = 2.5;
              ctx.stroke();

              const legTurns = leg.turnsRemaining || leg.turns || (leg.routeType === "HSB_SILENT_2" ? 2 : 1);
              const endTurn = leg.turn || (idx + 1);
              if (legTurns > 1) {
                drawMultiTurnDemarcations(x1, y1, x2, y2, legTurns, endTurn, legCol, "T");
              }

              // Turn waypoint badge on each stop
              ctx.setLineDash([]);
              ctx.beginPath();
              ctx.arc(x2, y2, 11, 0, Math.PI * 2);
              ctx.strokeStyle = legCol;
              ctx.lineWidth = 1.6;
              ctx.stroke();

              ctx.beginPath();
              ctx.arc(x2 + 13, y2 - 13, 8, 0, Math.PI * 2);
              ctx.fillStyle = "rgba(4, 14, 24, 0.95)";
              ctx.fill();
              ctx.strokeStyle = legCol;
              ctx.lineWidth = 1.2;
              ctx.stroke();
              ctx.font = "bold 9px Consolas, monospace";
              ctx.fillStyle = legCol;
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText(`T${leg.turn || (idx + 1)}`, x2 + 13, y2 - 12.5);
            });
            ctx.restore();

            const modeLabel = pathRes.pathMode === "STEALTH" ? "Run Silent" : "Flank Speed";
            const detLabel = pathRes.overallDetectionChance === 0
              ? "0% Stealth"
              : (pathRes.overallDetectionChance >= 100 ? "100% Alert" : `${pathRes.overallDetectionChance}% Detection`);
            const pillCol = pathRes.overallDetectionChance === 0
              ? "#4cff8f"
              : (pathRes.overallDetectionChance >= 100 ? "#5cd0ff" : "#ff9f43");
            moveHoverOverlay = {
              x: tx,
              y: ty,
              text: `ETA ${pathRes.etaTurns}t · ${pathRes.totalDistanceUnits.toFixed(2)}u · ${detLabel} (${modeLabel})`,
              color: pillCol
            };
          } else {
            const fx = geom.originX + fromSys.x * geom.scaleX;
            const fy = geom.originY + fromSys.y * geom.scaleY;
            ctx.save();
            ctx.beginPath();
            ctx.setLineDash([5, 4]);
            ctx.moveTo(fx, fy);
            ctx.lineTo(tx, ty);
            ctx.strokeStyle = "#ff5c5c";
            ctx.lineWidth = 1.8;
            ctx.stroke();
            ctx.beginPath();
            ctx.setLineDash([3, 3]);
            ctx.arc(tx, ty, 21, 0, Math.PI * 2);
            ctx.strokeStyle = "rgba(255, 92, 92, 0.9)";
            ctx.lineWidth = 2.0;
            ctx.stroke();
            ctx.restore();
            moveHoverOverlay = {
              x: tx,
              y: ty,
              text: `Unreachable · ${pathRes.reason || "No valid route"}`,
              color: "#ff5c5c"
            };
          }
        }
      }
    }

    // Systems + Color-Coded Orbiting Map Icons
    let hoveredIconOverlay = null;
    for (const s of systems) {
      const px = geom.originX + s.x * geom.scaleX;
      const py = geom.originY + s.y * geom.scaleY;
      const visTier = typeof s.visibilityTier === "number" ? s.visibilityTier : 3;
      const isMine = myFaction && s.ownerRace === myFaction;
      const ownerColor = (visTier >= 1 && s.ownerRace) ? getRaceColor(s.ownerRace) : null;

      const isHoveredSys = state.hoveredSystemId === s.id;
      if (isHoveredSys) {
        const haloCol = ownerColor || "#6ad4ff";
        const hoverR = s.isHomeworld ? 28 : 24;
        ctx.save();
        const halo = ctx.createRadialGradient(px, py, 3, px, py, hoverR);
        halo.addColorStop(0, hexToRgba(haloCol, 0.48));
        halo.addColorStop(0.55, hexToRgba(haloCol, 0.22));
        halo.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(px, py, hoverR, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(px, py, s.isHomeworld ? 19 : 15, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(220, 245, 255, 0.9)";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }

      if (visTier >= 2 && s.resources >= 7) {
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255, 216, 77, 0.85)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      if (ownerColor) {
        ctx.beginPath();
        ctx.arc(px, py, s.isHomeworld ? 14 : 10, 0, Math.PI * 2);
        ctx.strokeStyle = visTier === 1 ? hexToRgba(ownerColor, 0.55) : ownerColor;
        ctx.lineWidth = s.isHomeworld ? 2.4 : 1.7;
        ctx.stroke();
      } else if (visTier >= 2 && s.isHomeworld) {
        ctx.beginPath();
        ctx.arc(px, py, 12, 0, Math.PI * 2);
        ctx.strokeStyle = "#ff9b42";
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      if (state.selectedSystemId === s.id) {
        ctx.beginPath();
        ctx.arc(px, py, 17, 0, Math.PI * 2);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      const starMeta = getStarMeta(s);
      const starSprite = getPlanetSprite(starMeta.spriteKey);
      ctx.save();
      if (visTier === 0) ctx.globalAlpha = 0.45;
      if (starSprite) {
        const starDrawR = (s.isHomeworld ? 10.5 : 8.5) * starMeta.scale;
        ctx.drawImage(starSprite, px - starDrawR, py - starDrawR, starDrawR * 2, starDrawR * 2);
      } else {
        ctx.beginPath();
        ctx.arc(px, py, s.habitablePlanets > 0 ? 5 : 3.8, 0, Math.PI * 2);
        ctx.fillStyle = starMeta.color || (s.habitablePlanets > 0 ? "#67d68c" : "#8ca5c0");
        ctx.fill();
      }
      ctx.restore();

      ctx.save();
      ctx.font = "bold 11.5px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(2, 8, 14, 0.92)";
      ctx.strokeText(s.name, px, py + 23);
      ctx.fillStyle = isHoveredSys ? "#ffe99e" : (visTier === 0 ? "rgba(165, 190, 212, 0.58)" : "#ffffff");
      ctx.fillText(s.name, px, py + 23);
      if (typeof occupiedBoxes !== "undefined") {
        const nameW = ctx.measureText(s.name).width;
        occupiedBoxes.push({ x1: px - 14, y1: py - 14, x2: px + 14, y2: py + 14 });
        occupiedBoxes.push({ x1: px - nameW / 2 - 4, y1: py + 12, x2: px + nameW / 2 + 4, y2: py + 27 });
      }
      ctx.restore();

      // Split entities: Fleet icons stay prominent around the star with adaptive non-overlapping spacing; all other icons sit in a compact bar under the system name
      const entities = buildGalaxyEntitiesForSystem(s);
      const fleetEnts = entities.filter(e => e.iconType === "fleet");
      const barEnts = entities.filter(e => e.iconType !== "fleet");

      if (fleetEnts.length > 0) {
        const fleetR = 8;
        const minGap = 24; // guarantees >= 24px center-to-center so adjacent fleet badges never overlap
        const orbitR = fleetEnts.length > 3
          ? Math.max(24, Math.ceil((fleetEnts.length * minGap) / (Math.PI * 1.15)))
          : 23;
        const angStep = minGap / orbitR;
        const startAng = -Math.PI / 2 - ((fleetEnts.length - 1) * angStep) / 2;
        fleetEnts.forEach((ent, idx) => {
          const angle = startAng + idx * angStep;
          const ix = px + Math.cos(angle) * orbitR;
          const iy = py + Math.sin(angle) * orbitR;
          const isSel = state.selectedIconKey === ent.key;
          if (state.hoveredMapIconKey === ent.key) {
            hoveredIconOverlay = { ent, x: ix, y: iy, isSel, hoverR: 22 };
          } else {
            drawCampaignIcon(ctx, ent.iconType, ix, iy, fleetR, ent.color, isSel, ent);
          }
          if (typeof occupiedBoxes !== "undefined") {
            occupiedBoxes.push({ x1: ix - 13, y1: iy - 13, x2: ix + 13, y2: iy + 13 });
          }
          state.mapIconHits.push({
            x: ix,
            y: iy,
            r: fleetR + 5,
            entity: ent
          });
        });
      }

      if (barEnts.length > 0) {
        const smallR = 5.5;
        const spacing = 16;
        const barY = py + 35;
        const startX = px - ((barEnts.length - 1) * spacing) / 2;
        if (typeof occupiedBoxes !== "undefined") {
          const barHalfW = ((barEnts.length - 1) * spacing) / 2 + 10;
          occupiedBoxes.push({ x1: px - barHalfW, y1: barY - 9, x2: px + barHalfW, y2: barY + 9 });
        }
        barEnts.forEach((ent, idx) => {
          const ix = startX + idx * spacing;
          const iy = barY;
          const isSel = state.selectedIconKey === ent.key;
          if (state.hoveredMapIconKey === ent.key) {
            hoveredIconOverlay = { ent, x: ix, y: iy, isSel, hoverR: 16 };
          } else {
            drawCampaignIcon(ctx, ent.iconType, ix, iy, smallR, ent.color, isSel, ent);
          }
          state.mapIconHits.push({
            x: ix,
            y: iy,
            r: smallR + 4,
            entity: ent
          });
        });
      }
    }

    // Draw clickable Combat Icon above every contested system (compact by default like other map icons, grows on hover)
    const contestedList = (state.campaign && Array.isArray(state.campaign.contestedSystems))
      ? state.campaign.contestedSystems
      : [];
    const curPhase = state.campaign ? state.campaign.phase : "";
    if (contestedList.length > 0 && (curPhase === "campaign_combat" || curPhase === "campaign_combat_resolution")) {
      // Draw Retreat Preview vector lines on the galaxy map for any system where viewer declared RETREAT
      if (curPhase === "campaign_combat") {
        contestedList.forEach(cs => {
          if (cs.myChoice !== "RETREAT" || !cs.myRetreatPreview || !cs.myRetreatPreview.toSystemId) return;
          const fromSys = systems.find(s => s.id === cs.systemId);
          const toSys = systems.find(s => s.id === cs.myRetreatPreview.toSystemId);
          if (!fromSys || !toSys) return;
          const x1 = geom.originX + fromSys.x * geom.scaleX;
          const y1 = geom.originY + fromSys.y * geom.scaleY;
          const x2 = geom.originX + toSys.x * geom.scaleX;
          const y2 = geom.originY + toSys.y * geom.scaleY;
          const ang = Math.atan2(y2 - y1, x2 - x1);
          const endX = x2 - Math.cos(ang) * 16;
          const endY = y2 - Math.sin(ang) * 16;

          ctx.save();
          ctx.beginPath();
          ctx.setLineDash([7, 5]);
          ctx.moveTo(x1, y1);
          ctx.lineTo(endX, endY);
          ctx.lineWidth = 2.6;
          ctx.strokeStyle = "#5cd0ff";
          ctx.stroke();
          ctx.setLineDash([]);

          // Arrowhead pointing to retreat destination
          const headLen = 10;
          ctx.beginPath();
          ctx.moveTo(endX, endY);
          ctx.lineTo(endX - headLen * Math.cos(ang - Math.PI / 6), endY - headLen * Math.sin(ang - Math.PI / 6));
          ctx.lineTo(endX - headLen * Math.cos(ang + Math.PI / 6), endY - headLen * Math.sin(ang + Math.PI / 6));
          ctx.closePath();
          ctx.fillStyle = "#5cd0ff";
          ctx.fill();

          // Midpoint label
          const mx = (x1 + endX) / 2;
          const my = (y1 + endY) / 2 - 8;
          const rtMap = { GATE: "Jump Gate", HSB_2: "2u HSB", HSB_1: "1u HSB" };
          const rtLabel = rtMap[cs.myRetreatPreview.routeType] || cs.myRetreatPreview.routeType;
          const txt = `↩ RETREAT (${rtLabel} · ${cs.myRetreatPreview.distanceUnits}u)`;
          ctx.font = "bold 10px Consolas, monospace";
          ctx.textAlign = "center";
          ctx.lineWidth = 3;
          ctx.strokeStyle = "rgba(2, 9, 16, 0.94)";
          ctx.strokeText(txt, mx, my);
          ctx.fillStyle = "#8ee0ff";
          ctx.fillText(txt, mx, my);
          ctx.restore();
        });
      }

      contestedList.forEach(cs => {
        if (curPhase === "campaign_combat_resolution" && !cs.hasAttack) return;
        const sysObj = systems.find(s => s.id === cs.systemId);
        if (!sysObj) return;
        const px = geom.originX + sysObj.x * geom.scaleX;
        const py = geom.originY + sysObj.y * geom.scaleY;
        const cy = py - 46;
        const isHov = state.hoveredCombatSysId === cs.systemId;
        const btnR = isHov ? 18 : 9;

        const isBattle = curPhase === "campaign_combat_resolution" || cs.outcome === "BATTLE";
        const myChoice = cs.myChoice;
        const isUndeclared = !isBattle && !myChoice;
        const fillCol = isBattle
          ? "rgba(175, 28, 34, 0.94)"
          : (isUndeclared
            ? "rgba(58, 70, 84, 0.92)"
            : (myChoice === "RETREAT" ? "rgba(24, 78, 118, 0.94)" : "rgba(150, 32, 24, 0.94)"));
        const ringCol = isBattle
          ? "#ff5c5c"
          : (isUndeclared
            ? "#9aa8b8"
            : (myChoice === "RETREAT" ? "#6ad4ff" : "#ff6e6e"));
        const glowCol = isBattle
          ? "rgba(255, 72, 72, 0.28)"
          : (isUndeclared
            ? "rgba(154, 168, 184, 0.22)"
            : (myChoice === "RETREAT" ? "rgba(106, 212, 255, 0.24)" : "rgba(255, 110, 110, 0.26)"));

        ctx.save();
        // Subtle glow ring (expands on hover)
        ctx.beginPath();
        ctx.arc(px, cy, btnR + (isHov ? 4.5 : 2.5), 0, Math.PI * 2);
        ctx.fillStyle = glowCol;
        ctx.fill();

        // Main circular combat badge
        ctx.beginPath();
        ctx.arc(px, cy, btnR, 0, Math.PI * 2);
        ctx.fillStyle = fillCol;
        ctx.fill();
        ctx.lineWidth = isHov ? 2.4 : 1.5;
        ctx.strokeStyle = ringCol;
        ctx.stroke();

        // Crossed swords vector icon inside badge
        const s = btnR * 0.48;
        ctx.strokeStyle = isUndeclared ? "#d4dee8" : "#ffffff";
        ctx.lineWidth = isHov ? 2.2 : 1.4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(px - s, cy - s);
        ctx.lineTo(px + s, cy + s);
        ctx.moveTo(px + s, cy - s);
        ctx.lineTo(px - s, cy + s);
        // Crossguards
        ctx.moveTo(px - s * 0.95, cy + s * 0.35);
        ctx.lineTo(px - s * 0.35, cy + s * 0.95);
        ctx.moveTo(px + s * 0.95, cy + s * 0.35);
        ctx.lineTo(px + s * 0.35, cy + s * 0.95);
        ctx.stroke();

        // Show label when hovered (keeps map uncluttered at rest)
        if (isHov) {
          const isOwnerMine = cs.ownerPlayerId && cs.ownerPlayerId === state.userId;
          const attackWord = isOwnerMine ? "DEFEND" : "ATTACK";
          const pillText = isBattle
            ? "BATTLE"
            : (myChoice === "ATTACK" ? `✓ ${attackWord}` : (myChoice === "RETREAT" ? "✓ RETREAT" : "DECLARE"));
          ctx.font = "bold 10px Consolas, monospace";
          ctx.textAlign = "center";
          ctx.lineWidth = 3;
          ctx.strokeStyle = "rgba(4, 10, 18, 0.95)";
          ctx.strokeText(pillText, px, cy - btnR - 6);
          ctx.fillStyle = ringCol;
          ctx.fillText(pillText, px, cy - btnR - 6);
        }
        ctx.restore();

        if (typeof occupiedBoxes !== "undefined") {
          occupiedBoxes.push({ x1: px - btnR - 4, y1: cy - btnR - 4, x2: px + btnR + 4, y2: cy + btnR + 4 });
        }
        state.combatIconHits.push({
          x: px,
          y: cy,
          r: isHov ? btnR + 6 : 14,
          systemId: cs.systemId,
          contested: cs
        });
      });
    }

    // Draw deferred Supply Overlay text labels adaptively in the first non-overlapping spot around each system
    if (typeof deferredSupplyLabels !== "undefined" && deferredSupplyLabels.length > 0) {
      const boxesOverlap = (a, b) => !(a.x2 < b.x1 || a.x1 > b.x2 || a.y2 < b.y1 || a.y1 > b.y2);
      ctx.save();
      ctx.font = "bold 10px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      deferredSupplyLabels.forEach(item => {
        const padX = 6;
        const pillH = 16;
        const pillW = Math.ceil(ctx.measureText(item.text).width) + padX * 2;
        const halfW = pillW / 2;
        const halfH = pillH / 2;

        const candidates = item.prefer === "bottom"
          ? [
              { x: item.x, y: item.y + 52 },
              { x: item.x, y: item.y + 70 },
              { x: item.x + halfW + 24, y: item.y },
              { x: item.x - halfW - 24, y: item.y },
              { x: item.x, y: item.y - 44 },
              { x: item.x, y: item.y - 64 },
              { x: item.x + halfW + 28, y: item.y - 26 },
              { x: item.x - halfW - 28, y: item.y - 26 }
            ]
          : [
              { x: item.x, y: item.y - 44 },
              { x: item.x, y: item.y - 64 },
              { x: item.x + halfW + 24, y: item.y - 10 },
              { x: item.x - halfW - 24, y: item.y - 10 },
              { x: item.x, y: item.y + 52 },
              { x: item.x, y: item.y + 70 },
              { x: item.x + halfW + 24, y: item.y + 28 },
              { x: item.x - halfW - 24, y: item.y + 28 },
              { x: item.x, y: item.y - 84 }
            ];

        let chosen = candidates[0];
        for (const cand of candidates) {
          const box = { x1: cand.x - halfW - 2, y1: cand.y - halfH - 2, x2: cand.x + halfW + 2, y2: cand.y + halfH + 2 };
          if (!occupiedBoxes.some(ob => boxesOverlap(box, ob))) {
            chosen = cand;
            break;
          }
        }
        occupiedBoxes.push({ x1: chosen.x - halfW - 2, y1: chosen.y - halfH - 2, x2: chosen.x + halfW + 2, y2: chosen.y + halfH + 2 });

        // Crisp dark pill backdrop so text is always readable over lines/grid
        const rx = chosen.x - halfW;
        const ry = chosen.y - halfH;
        ctx.fillStyle = "rgba(4, 12, 22, 0.88)";
        ctx.strokeStyle = item.color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") {
          ctx.roundRect(rx, ry, pillW, pillH, 4);
        } else {
          ctx.rect(rx, ry, pillW, pillH);
        }
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = item.color;
        ctx.fillText(item.text, chosen.x, chosen.y + 0.5);
      });
      ctx.restore();
    }

    // Draw hovered map icon (fleet or system bar icon) enlarged on top of all other map elements
    if (hoveredIconOverlay) {
      const { ent, x: hx, y: hy, isSel, hoverR } = hoveredIconOverlay;
      const backdropR = hoverR + 5.5;
      ctx.save();
      ctx.beginPath();
      ctx.arc(hx, hy, backdropR, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(2, 7, 13, 0.95)";
      ctx.fill();
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = hexToRgba(ent.color || "#6ad4ff", 0.55);
      ctx.stroke();
      ctx.restore();

      drawCampaignIcon(ctx, ent.iconType, hx, hy, hoverR, ent.color, isSel, ent);
      ctx.save();
      ctx.font = "bold 10.5px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(2, 8, 14, 0.94)";
      ctx.strokeText(ent.name, hx, hy + backdropR + 12);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(ent.name, hx, hy + backdropR + 12);
      ctx.restore();
    }

    // Draw live fleet move assessment pill above hovered system during move mode
    if (moveHoverOverlay) {
      ctx.save();
      ctx.font = "bold 11px Consolas, monospace";
      const padX = 8;
      const pillH = 22;
      const textW = ctx.measureText(moveHoverOverlay.text).width;
      const pillW = textW + padX * 2;
      const px = Math.max(8, Math.min(w - pillW - 8, moveHoverOverlay.x - pillW / 2));
      const py = Math.max(54, moveHoverOverlay.y - 44);

      ctx.fillStyle = "rgba(4, 14, 24, 0.94)";
      ctx.strokeStyle = moveHoverOverlay.color;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.rect(px, py, pillW, pillH);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = moveHoverOverlay.color;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(moveHoverOverlay.text, px + pillW / 2, py + pillH / 2 + 0.5);
      ctx.restore();
    }
  }

  function buildGalaxyEntitiesForSystem(sys) {
    if (!state.campaign || !sys) return [];
    const entities = [];
    const cfg = state.campaign.mapConfig || {};
    const sysById = new Map((cfg.systems || []).map(s => [s.id, s]));

    // 1. Buildings (Ship Yard, Star Base, Mining Facility, Mine Field)
    (state.campaign.buildings || []).forEach(b => {
      if (b.systemId !== sys.id) return;
      const iconType = normalizeBuildingIconType(b.buildingType);
      const col = getPlayerColor(b.playerId);
      const slot = getSlotByPlayerId(b.playerId);
      entities.push({
        key: `building:${b.id}`,
        iconType,
        name: b.name || (ICON_META[iconType] ? ICON_META[iconType].label : "Structure"),
        color: col,
        systemId: sys.id,
        systemName: sys.name,
        playerId: b.playerId,
        ownerName: slot ? (slot.username || "Commander") : "Unknown",
        ownerRace: slot ? (slot.faction || "") : "",
        hexCol: b.hexCol,
        hexRow: b.hexRow,
        data: b
      });
    });

    // 2. Fleets & Freighters
    (state.campaign.fleets || []).forEach(f => {
      if (f.systemId !== sys.id || !(f.ships && f.ships.length > 0)) return;
      const iconType = classifyFleetIconType(f);
      const col = getPlayerColor(f.playerId);
      const slot = getSlotByPlayerId(f.playerId);
      entities.push({
        key: `fleet:${f.id}`,
        iconType,
        name: f.name,
        color: col,
        systemId: sys.id,
        systemName: sys.name,
        playerId: f.playerId,
        ownerName: slot ? (slot.username || "Commander") : "Unknown",
        ownerRace: slot ? (slot.faction || "") : "",
        hexCol: f.hexCol,
        hexRow: f.hexRow,
        data: f
      });
    });

    // 3. Single Jump Gate icon per connected system
    const connected = [];
    const seenDestIds = new Set();
    (cfg.jumpGates || []).forEach(g => {
      if (g.from === sys.id && sysById.has(g.to) && !seenDestIds.has(g.to)) {
        seenDestIds.add(g.to);
        connected.push(sysById.get(g.to));
      } else if (g.to === sys.id && sysById.has(g.from) && !seenDestIds.has(g.from)) {
        seenDestIds.add(g.from);
        connected.push(sysById.get(g.from));
      }
    });
    if (connected.length > 0 || sys.hasJumpGate || sys.isHomeworld) {
      const gateColor = sys.ownerRace ? getRaceColor(sys.ownerRace) : "#6ad4ff";
      const ownerSlot = sys.ownerRace ? getSlotByFaction(sys.ownerRace) : null;
      entities.push({
        key: `gate:${sys.id}`,
        iconType: "jump_gate",
        name: `${sys.name} Jump Gate`,
        color: gateColor,
        systemId: sys.id,
        systemName: sys.name,
        playerId: ownerSlot ? ownerSlot.playerId : null,
        ownerName: ownerSlot ? (ownerSlot.username || "Controlled") : "Neutral Network",
        ownerRace: sys.ownerRace || "Neutral",
        data: { destinations: connected, allDestinations: connected }
      });
    }

    return entities;
  }

  // ── Large System Hex Map Window (under Outliner) ───────────────────────────
  const HEX_COLS = 28;
  const HEX_ROWS = 24;
  const STAR_COL = 14;
  const STAR_ROW = 12;

  function formatHexCode(col, row) {
    return String(col).padStart(2, "0") + String(row).padStart(2, "0");
  }

  function openSystemHexWindow() {
    if (!state.selectedSystemId) return;
    // Collapse Outliner body so the System Hex Window opens cleanly right under the Outliner header
    $("#cpOutlinerBody").attr("hidden", true);
    $("#btnToggleOutliner").text("+");
    $("#cpSystemHexWindow").removeAttr("hidden");
    requestAnimationFrame(() => renderSystemHexMap());
  }

  function closeSystemHexWindow() {
    closeSysPlanetView();
    $("#cpSystemHexWindow").attr("hidden", true);
    $("#cpOutlinerBody").removeAttr("hidden");
    $("#btnToggleOutliner").html("&minus;");
  }

  // ── Inline Planet View inside System Window ────────────────────────────────
  function closeSysPlanetView() {
    $("#cpSysPlanetPanel").attr("hidden", true);
    requestAnimationFrame(() => renderSystemHexMap());
  }

  function getPlanetMoonsForView(sys, planetObj) {
    const b = (planetObj && planetObj.data) || {};
    if (Array.isArray(b.moonList) && b.moonList.length > 0) {
      return b.moonList;
    }
    let count = parseInt(b.moons, 10) || 0;
    if (count === 0 && sys && (sys.moons || 0) > 0 && (sys.planets || 0) > 0) {
      // Distribute system moons deterministically across planets if bodies_json wasn't stored
      const idx = parseInt(String(planetObj.key || "0").split(":").pop(), 10) || 0;
      const base = Math.floor(sys.moons / sys.planets);
      const rem = sys.moons % sys.planets;
      count = base + (idx < rem ? 1 : 0);
    }
    const moons = [];
    const rng = mulberry32((sys ? sys.id : 1) * 4129 + (planetObj.hexCol || 1) * 97 + (planetObj.hexRow || 1) * 17);
    const moonTypes = ["Barren", "Ice World", "Rocky", "Mining", "Volcanic"];
    for (let i = 0; i < Math.min(count, 8); i++) {
      const ang = (i / Math.max(1, count)) * Math.PI * 2 + rng() * 0.6;
      const dist = 3.2 + i * 1.15;
      moons.push({
        name: `${planetObj.name} ${String.fromCharCode(97 + i)}`,
        type: moonTypes[Math.floor(rng() * moonTypes.length)],
        habitable: false,
        resources: Math.floor(rng() * 3),
        x: Math.cos(ang) * dist,
        y: Math.sin(ang) * dist
      });
    }
    return moons;
  }

  function renderSysPlanetCanvas(sys, planetObj, moons) {
    const canvas = document.getElementById("cpSysPlanetCanvas");
    if (!canvas || !canvas.getContext) return;
    const dpr = getCanvasDpr();
    const wrap = canvas.parentElement;
    const viewW = (wrap && wrap.clientWidth > 50) ? wrap.clientWidth : 290;
    const viewH = (wrap && wrap.clientHeight > 50) ? wrap.clientHeight : 210;
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);

    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, viewW, viewH);

    const cx = viewW / 2;
    const cy = viewH / 2;

    // Deep space radial backdrop
    const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, Math.max(viewW, viewH) * 0.7);
    bg.addColorStop(0, "#0d2a40");
    bg.addColorStop(1, "#02070c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, viewW, viewH);

    // Subtle stars
    const rng = mulberry32((sys.id || 1) * 1337 + (planetObj.hexCol || 1) * 53);
    ctx.fillStyle = "rgba(210, 236, 255, 0.38)";
    for (let i = 0; i < 45; i++) {
      ctx.fillRect(rng() * viewW, rng() * viewH, 1.2, 1.2);
    }

    const pal = planetObj.palette || getPlanetPalette(planetObj.data, 0);
    const pRad = pal.ring ? 30 : 34;

    // Moon orbits
    const maxOrbitPx = Math.min(viewW, viewH) * 0.44;
    const moonCoords = moons.map((m, idx) => {
      const r = pRad + 16 + ((maxOrbitPx - pRad - 16) * (idx + 1)) / Math.max(1, moons.length);
      const ang = Math.atan2(m.y || Math.sin(idx * 2.1), m.x || Math.cos(idx * 2.1));
      return { m, r, mx: cx + Math.cos(ang) * r, my: cy + Math.sin(ang) * r };
    });

    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "rgba(126, 214, 255, 0.32)";
    ctx.lineWidth = 1;
    moonCoords.forEach(mc => {
      ctx.beginPath();
      ctx.arc(cx, cy, mc.r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();

    // Central high-contrast 3D planet
    drawBrightPlanet(ctx, cx, cy, pRad, pal);

    // Orbiting moons
    moonCoords.forEach(mc => {
      const mRad = 6.5;
      const mKey = mc.m.habitable ? "terran" : (String(mc.m.type || "").toLowerCase().includes("ice") ? "ice" : "moon");
      const mImg = getPlanetSprite(mKey);
      if (mImg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(mc.mx, mc.my, mRad, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(mImg, mc.mx - mRad, mc.my - mRad, mRad * 2, mRad * 2);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(mc.mx, mc.my, 4.8, 0, Math.PI * 2);
        ctx.fillStyle = mc.m.habitable ? "#52ff9f" : (mc.m.type === "Ice World" ? "#8ce0ff" : "#cfdceb");
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      ctx.save();
      ctx.font = "bold 9px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "rgba(2, 8, 14, 0.9)";
      const shortMoon = String(mc.m.name || "").replace(`${planetObj.name} `, "");
      ctx.strokeText(shortMoon, mc.mx, mc.my + mRad + 9);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(shortMoon, mc.mx, mc.my + mRad + 9);
      ctx.restore();
    });
  }

  function openSysPlanetView(sys, planetObj) {
    if (!sys || !planetObj) return;
    const b = planetObj.data || {};
    const moons = getPlanetMoonsForView(sys, planetObj);
    const ownerColor = sys.ownerRace ? getRaceColor(sys.ownerRace) : "#8ca5c0";
    const hexCode = formatHexCode(planetObj.hexCol || 1, planetObj.hexRow || 1);
    const isHab = !!b.habitable;
    const pType = b.type || (isHab ? "Terran" : "Rocky");
    const resVal = (typeof b.resources === "number")
      ? b.resources
      : Math.max(1, Math.round((sys.resources || 0) / Math.max(1, sys.planets || 1)));

    $("#cpSysPlanetName").text(planetObj.name);
    const $det = $("#cpSysPlanetDetails").empty();

    $det.append(`
      <div class="cp-detail-kv-grid">
        <div class="cp-detail-kv">
          <span>World Type</span>
          <strong>${escapeHtml(pType)}</strong>
        </div>
        <div class="cp-detail-kv">
          <span>Habitability</span>
          <strong style="color:${isHab ? "#6bffb8" : "#9cb4c9"};">${isHab ? "Habitable" : "Non-Habitable"}</strong>
        </div>
        <div class="cp-detail-kv">
          <span>Resources</span>
          <strong>${resVal}</strong>
        </div>
        <div class="cp-detail-kv">
          <span>Controller</span>
          <strong><span class="cp-color-dot" style="background:${escapeHtml(ownerColor)};"></span>${escapeHtml(sys.ownerRace || "Neutral")}</strong>
        </div>
        <div class="cp-detail-kv">
          <span>Moons</span>
          <strong>${moons.length}</strong>
        </div>
      </div>
    `);

    if (moons.length > 0) {
      $det.append(`<div class="cp-detail-section-title">Orbiting Moons (${moons.length})</div>`);
      const $mList = $('<div class="cp-detail-list"></div>');
      moons.forEach(m => {
        $mList.append(`
          <div class="cp-ship-mini-row">
            <span><strong>${escapeHtml(m.name)}</strong> <small style="color:var(--fv-text-dim);">(${escapeHtml(m.type || "Barren")})</small></span>
            <span class="cp-outliner-meta" style="margin:0;">${m.habitable ? "Hab · " : ""}Res ${m.resources || 0}</span>
          </div>
        `);
      });
      $det.append($mList);
    } else {
      $det.append('<div class="cp-outliner-meta">No natural satellites orbiting this world.</div>');
    }

    if (isMySystem(sys)) {
      $det.append(`<div class="cp-detail-section-title">Planetary Management</div>`);
      const $pmBtn = $('<button type="button" class="cp-mini-btn cp-mini-btn--accent" style="width:100%;padding:6px 8px;"></button>')
        .text(`Build Facility on ${planetObj.name}`)
        .on("click", () => openSystemManageModal(sys.id, "facilities", planetObj.name));
      $det.append($pmBtn);
    }

    // Show any fleets/facilities sharing this planet's hex
    const hexObjs = (state.hexObjectsByKey.get(hexCode) || []).filter(o => ICON_META[o.iconType]);
    if (hexObjs.length > 0) {
      $det.append(`<div class="cp-detail-section-title">In Local Orbit (${hexObjs.length})</div>`);
      const $oList = $('<div class="cp-detail-list"></div>');
      hexObjs.forEach(o => {
        const $btn = $('<button type="button" class="cp-detail-card"></button>')
          .on("click", () => openObjectDetails(o));
        $btn.append(
          `<div class="cp-detail-card-left">${getIconSvg(o.iconType, o.color, 16)}<div><strong>${escapeHtml(o.name)}</strong><small>${escapeHtml(ICON_META[o.iconType].label)}</small></div></div>`,
          '<span class="cp-mini-btn">Inspect</span>'
        );
        $oList.append($btn);
      });
      $det.append($oList);
    }

    $("#cpSysPlanetPanel").removeAttr("hidden");
    requestAnimationFrame(() => {
      renderSysPlanetCanvas(sys, planetObj, moons);
      renderSystemHexMap();
    });
  }

  function getHexGeometry(viewW, viewH) {
    const padX = 24;
    const padY = 18;
    const availW = Math.max(300, viewW - padX * 2);
    const availH = Math.max(220, viewH - padY * 2);
    // Flat-top hex: total width = ((COLS - 1) * 1.5 + 2) * R; total height = (ROWS + 0.5) * sqrt(3) * R
    const maxRx = availW / ((HEX_COLS - 1) * 1.5 + 2);
    const maxRy = availH / ((HEX_ROWS + 0.5) * Math.sqrt(3));
    const R = Math.max(8, Math.min(maxRx, maxRy));
    const dx = 1.5 * R;
    const dy = Math.sqrt(3) * R;
    const gridW = (HEX_COLS - 1) * dx + 2 * R;
    const gridH = (HEX_ROWS - 1) * dy + 1.5 * dy;
    const startX = (viewW - gridW) / 2 + R;
    const startY = (viewH - gridH) / 2 + dy * 0.55;
    return { R, dx, dy, startX, startY };
  }

  function getFittedSystemGeometry(viewW, viewH, objMap) {
    const padX = 28;
    const padY = 24;
    const availW = Math.max(260, viewW - padX * 2);
    const availH = Math.max(200, viewH - padY * 2);
    const sqrt3 = Math.sqrt(3);

    function unitPos(col, row) {
      return {
        x: (col - 1) * 1.5,
        y: (row - 1) * sqrt3 + ((col % 2 === 0) ? sqrt3 * 0.5 : 0)
      };
    }

    const starU = unitPos(STAR_COL, STAR_ROW);
    let minX = starU.x - 1.2;
    let maxX = starU.x + 1.2;
    let minY = starU.y - 1.2;
    let maxY = starU.y + 1.2;

    if (objMap && typeof objMap.forEach === "function") {
      objMap.forEach(objs => {
        objs.forEach(obj => {
          const u = unitPos(obj.hexCol, obj.hexRow);
          minX = Math.min(minX, u.x - 1.0);
          maxX = Math.max(maxX, u.x + 1.0);
          minY = Math.min(minY, u.y - 1.0);
          maxY = Math.max(maxY, u.y + 1.0);

          if (obj.iconType === "planet") {
            const rad = Math.hypot(u.x - starU.x, u.y - starU.y);
            if (rad > 0.5) {
              minX = Math.min(minX, starU.x - rad - 0.8);
              maxX = Math.max(maxX, starU.x + rad + 0.8);
              minY = Math.min(minY, starU.y - rad - 0.8);
              maxY = Math.max(maxY, starU.y + rad + 0.8);
            }
          } else if (obj.iconType === "asteroid_belt" && obj.ringDist) {
            const rad = obj.ringDist * 1.616;
            minX = Math.min(minX, starU.x - rad - 1.1);
            maxX = Math.max(maxX, starU.x + rad + 1.1);
            minY = Math.min(minY, starU.y - rad - 1.1);
            maxY = Math.max(maxY, starU.y + rad + 1.1);
          }
        });
      });
    }

    const buf = 0.9;
    const bufBottom = 1.4;
    const spanX = Math.max(4, (maxX - minX) + buf * 2);
    const spanY = Math.max(4, (maxY - minY) + buf + bufBottom);
    const R = Math.max(10, Math.min(44, Math.min(availW / spanX, availH / spanY)));
    const dx = 1.5 * R;
    const dy = sqrt3 * R;
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY + (bufBottom - buf) * 0.5) / 2;
    const startX = viewW / 2 - centerX * R;
    const startY = viewH / 2 - centerY * R;
    return { R, dx, dy, startX, startY };
  }

  function hexCenter(geom, col, row) {
    const cx = geom.startX + (col - 1) * geom.dx;
    const cy = geom.startY + (row - 1) * geom.dy + ((col % 2 === 0) ? geom.dy * 0.5 : 0);
    return { cx, cy };
  }

  function hexDistance(c1, r1, c2, r2) {
    const q1 = c1 - 1;
    const axR1 = (r1 - 1) - Math.floor(q1 / 2);
    const s1 = -q1 - axR1;
    const q2 = c2 - 1;
    const axR2 = (r2 - 1) - Math.floor(q2 / 2);
    const s2 = -q2 - axR2;
    return Math.max(Math.abs(q1 - q2), Math.abs(axR1 - axR2), Math.abs(s1 - s2));
  }

  function getHexRing(centerCol, centerRow, dist) {
    const ring = [];
    for (let c = 1; c <= HEX_COLS; c++) {
      for (let r = 1; r <= HEX_ROWS; r++) {
        if (hexDistance(c, r, centerCol, centerRow) === dist) {
          ring.push([c, r]);
        }
      }
    }
    return ring;
  }

  const ASTEROID_VARIANT_COUNT = 12;

  function drawHexAsteroids(ctx, cx, cy, R, seed) {
    const rng = mulberry32(seed);
    const count = 3 + Math.floor(rng() * 2); // 3–4 spaced rocks per hex
    ctx.save();

    // Subtle fine dust / pebble flecks for organic belt depth
    for (let d = 0; d < 3; d++) {
      const da = rng() * Math.PI * 2;
      const dd = R * (0.14 + rng() * 0.72);
      const dx = cx + Math.cos(da) * dd;
      const dy = cy + Math.sin(da) * dd;
      const dr = 0.6 + rng() * 0.9;
      ctx.fillStyle = rng() > 0.5 ? "rgba(210, 186, 148, 0.30)" : "rgba(155, 168, 182, 0.25)";
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (rng() - 0.5) * 1.1;
      const dist = R * (0.16 + rng() * 0.64);
      const ax = cx + Math.cos(ang) * dist;
      const ay = cy + Math.sin(ang) * dist;
      const variant = 1 + Math.floor(rng() * ASTEROID_VARIANT_COUNT);
      const rot = rng() * Math.PI * 2;
      const sizeScale = rng() > 0.80 ? (0.24 + rng() * 0.10) : (0.13 + rng() * 0.10);
      const drawR = Math.max(2.4, R * sizeScale);
      const sprite = getPlanetSprite(`asteroid_${variant}`);

      if (sprite) {
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(rot);
        ctx.drawImage(sprite, -drawR, -drawR, drawR * 2, drawR * 2);
        ctx.restore();
      } else {
        const rad = 1.6 + rng() * 2.5;
        const sides = 5 + Math.floor(rng() * 3);
        ctx.beginPath();
        for (let k = 0; k < sides; k++) {
          const va = (k / sides) * Math.PI * 2 + rng() * 0.4;
          const vr = rad * (0.68 + rng() * 0.45);
          const vx = ax + Math.cos(va) * vr;
          const vy = ay + Math.sin(va) * vr;
          if (k === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        const shade = rng();
        ctx.fillStyle = shade > 0.65 ? "#f5d796" : (shade > 0.3 ? "#cfa96b" : "#9c7c4c");
        ctx.fill();
        ctx.strokeStyle = "rgba(40, 26, 10, 0.7)";
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawCircularAsteroidBelt(ctx, starX, starY, orbitRadius, R, seed) {
    if (!Number.isFinite(orbitRadius) || orbitRadius <= 0) return;
    const rng = mulberry32(seed);
    ctx.save();

    // Smooth periodic density modulation around the 360° orbit so dense shoals & sparse gaps wrap seamlessly
    const p1 = rng() * Math.PI * 2;
    const p2 = rng() * Math.PI * 2;
    const p3 = rng() * Math.PI * 2;
    const p4 = rng() * Math.PI * 2;
    const wp1 = rng() * Math.PI * 2;
    const wp2 = rng() * Math.PI * 2;

    function densityAt(a) {
      const wave = 0.36 * Math.sin(2 * a + p1)
        + 0.30 * Math.sin(3 * a + p2)
        + 0.22 * Math.sin(5 * a + p3)
        + 0.12 * Math.sin(7 * a + p4);
      const t = Math.max(0, Math.min(1, (wave + 0.85) / 1.7));
      return 0.12 + 0.88 * Math.pow(t, 1.35);
    }

    function radialDrift(a) {
      return R * (0.10 * Math.sin(2 * a + wp1) + 0.06 * Math.sin(3 * a + wp2));
    }

    function gaussianOffset() {
      return (rng() + rng() + rng() - 1.5) / 1.5;
    }

    function drawRock(ax, ay, drawR, rot, variant, alpha) {
      const sprite = getPlanetSprite(`asteroid_${variant}`);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (sprite) {
        ctx.translate(ax, ay);
        ctx.rotate(rot);
        ctx.drawImage(sprite, -drawR, -drawR, drawR * 2, drawR * 2);
      } else {
        const sides = 5 + Math.floor(rng() * 3);
        ctx.beginPath();
        for (let k = 0; k < sides; k++) {
          const va = rot + (k / sides) * Math.PI * 2 + rng() * 0.4;
          const vr = drawR * (0.62 + rng() * 0.42);
          const vx = ax + Math.cos(va) * vr;
          const vy = ay + Math.sin(va) * vr;
          if (k === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        const shade = rng();
        ctx.fillStyle = shade > 0.65 ? "#f5d796" : (shade > 0.3 ? "#cfa96b" : "#9c7c4c");
        ctx.fill();
        ctx.strokeStyle = "rgba(40, 26, 10, 0.7)";
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
      ctx.restore();
    }

    const scaleUnits = orbitRadius / Math.max(8, R);

    // 1. Subtle patchy orbital dust haze whose intensity follows the local density
    const hazeSteps = 56;
    for (let h = 0; h < hazeSteps; h++) {
      const a = (h / hazeSteps) * Math.PI * 2 + (rng() - 0.5) * 0.06;
      const d = densityAt(a);
      const rr = orbitRadius + radialDrift(a) + (rng() - 0.5) * R * 0.35;
      const hx = starX + Math.cos(a) * rr;
      const hy = starY + Math.sin(a) * rr;
      const puffR = R * (0.85 + 0.75 * d);
      const grad = ctx.createRadialGradient(hx, hy, 0, hx, hy, puffR);
      grad.addColorStop(0, `rgba(198, 168, 124, ${(0.025 + 0.065 * d).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(162, 146, 128, ${(0.012 + 0.032 * d).toFixed(3)})`);
      grad.addColorStop(1, "rgba(140, 130, 120, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(hx, hy, puffR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Fine dust & pebble flecks with density-modulated scatter
    const dustTarget = Math.max(110, Math.round(scaleUnits * 18));
    let dustPlaced = 0;
    for (let tries = 0; tries < dustTarget * 4 && dustPlaced < dustTarget; tries++) {
      const a = rng() * Math.PI * 2;
      const d = densityAt(a);
      if (rng() > 0.22 + 0.78 * d) continue;
      const bandHalf = R * (0.58 + 0.62 * d);
      const rr = orbitRadius + radialDrift(a) + gaussianOffset() * bandHalf;
      const dx = starX + Math.cos(a) * rr;
      const dy = starY + Math.sin(a) * rr;
      const dr = 0.65 + rng() * 1.15;
      ctx.fillStyle = rng() > 0.5
        ? `rgba(214, 188, 148, ${(0.22 + 0.28 * d).toFixed(2)})`
        : `rgba(158, 172, 188, ${(0.18 + 0.24 * d).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();
      dustPlaced++;
    }

    // 3. Main orbital asteroid scatter with organic density variation & feathered radial edges
    const rockTarget = Math.max(130, Math.round(scaleUnits * 22));
    let rocksPlaced = 0;
    for (let tries = 0; tries < rockTarget * 5 && rocksPlaced < rockTarget; tries++) {
      const a = rng() * Math.PI * 2;
      const d = densityAt(a);
      if (rng() > 0.14 + 0.86 * d) continue;
      const bandHalf = R * (0.50 + 0.54 * d);
      const radialNorm = gaussianOffset();
      const rr = orbitRadius + radialDrift(a) + radialNorm * bandHalf;
      const ax = starX + Math.cos(a) * rr;
      const ay = starY + Math.sin(a) * rr;
      const coreFactor = Math.max(0, 1 - Math.abs(radialNorm));
      const sizeRoll = rng();
      let sizeScale;
      if (sizeRoll > 0.90 - 0.08 * d * coreFactor) {
        sizeScale = 0.30 + rng() * 0.15; // Occasional large boulder in dense core
      } else if (sizeRoll > 0.52) {
        sizeScale = 0.19 + rng() * 0.12; // Medium asteroid
      } else {
        sizeScale = 0.11 + rng() * 0.10; // Small fragment
      }
      const drawR = Math.max(2.0, R * sizeScale);
      const variant = 1 + Math.floor(rng() * ASTEROID_VARIANT_COUNT);
      const rot = rng() * Math.PI * 2;
      const alpha = 0.68 + 0.32 * (0.4 + 0.6 * coreFactor);
      drawRock(ax, ay, drawR, rot, variant, alpha);
      rocksPlaced++;
    }

    // 4. Localized dense rocky clusters (mini-swarms) along richer sections of the orbit
    const clusterCount = 6 + Math.floor(rng() * 5);
    let clustersPlaced = 0;
    for (let tries = 0; tries < clusterCount * 6 && clustersPlaced < clusterCount; tries++) {
      const ca = rng() * Math.PI * 2;
      const d = densityAt(ca);
      if (d < 0.52 && rng() > 0.25) continue;
      const cr = orbitRadius + radialDrift(ca) + gaussianOffset() * R * 0.45;
      const ccx = starX + Math.cos(ca) * cr;
      const ccy = starY + Math.sin(ca) * cr;

      // Anchor boulder
      const anchorR = Math.max(3.2, R * (0.28 + rng() * 0.16));
      drawRock(ccx, ccy, anchorR, rng() * Math.PI * 2, 1 + Math.floor(rng() * ASTEROID_VARIANT_COUNT), 0.96);

      // Companion fragments huddled loosely around the anchor
      const subCount = 3 + Math.floor(rng() * 4);
      for (let s = 0; s < subCount; s++) {
        const sa = rng() * Math.PI * 2;
        const sd = R * (0.18 + rng() * 0.48);
        const sx = ccx + Math.cos(sa) * sd;
        const sy = ccy + Math.sin(sa) * sd;
        const sr = Math.max(1.8, R * (0.10 + rng() * 0.13));
        drawRock(sx, sy, sr, rng() * Math.PI * 2, 1 + Math.floor(rng() * ASTEROID_VARIANT_COUNT), 0.78 + rng() * 0.2);
      }
      clustersPlaced++;
    }

    ctx.restore();
  }

  function drawHexPolygon(ctx, cx, cy, r) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      const hx = cx + r * Math.cos(a);
      const hy = cy + r * Math.sin(a);
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
  }

  const PLANET_VARIANT_COUNTS = {
    terran: 5,
    ocean: 5,
    gas_giant: 10,
    desert: 5,
    volcanic: 5,
    ice: 5,
    rocky: 5
  };
  const GAS_GIANT_HALOS = [
    { halo: "rgba(255, 178, 72, 0.34)",  ringColor: "rgba(255, 224, 150, 0.78)" }, // 1: Jupiter amber
    { halo: "rgba(245, 220, 160, 0.34)", ringColor: "rgba(250, 232, 184, 0.82)" }, // 2: Saturn champagne
    { halo: "rgba(72, 178, 255, 0.38)",  ringColor: "rgba(160, 224, 255, 0.72)" }, // 3: Neptune cobalt
    { halo: "rgba(116, 232, 236, 0.36)", ringColor: "rgba(192, 246, 248, 0.72)" }, // 4: Uranus aqua
    { halo: "rgba(255, 108, 64, 0.38)",  ringColor: "rgba(255, 188, 138, 0.76)" }, // 5: Crimson hot jupiter
    { halo: "rgba(182, 118, 248, 0.38)", ringColor: "rgba(226, 198, 255, 0.76)" }, // 6: Amethyst violet
    { halo: "rgba(68, 222, 176, 0.36)",  ringColor: "rgba(176, 246, 222, 0.74)" }, // 7: Emerald teal
    { halo: "rgba(218, 148, 86, 0.34)",  ringColor: "rgba(232, 188, 142, 0.74)" }, // 8: Obsidian bronze
    { halo: "rgba(248, 154, 148, 0.36)", ringColor: "rgba(255, 212, 202, 0.76)" }, // 9: Rose coral
    { halo: "rgba(148, 194, 242, 0.36)", ringColor: "rgba(212, 232, 252, 0.74)" }  // 10: Storm slate
  ];
  const PLANET_SPRITE_KEYS = [
    "moon", "star", "star_blue", "star_white", "star_orange", "star_red"
  ];
  const STAR_TYPES = {
    blue:   { spriteKey: "star_blue",   spectral: "Class B · Blue Giant",   color: "#6ec6ff", mid: "#2d8cff", scale: 1.12 },
    white:  { spriteKey: "star_white",  spectral: "Class A · White Star",   color: "#eef8ff", mid: "#b8dcff", scale: 1.04 },
    yellow: { spriteKey: "star",        spectral: "Class G · Yellow Star",  color: "#fff29e", mid: "#ffaa22", scale: 1.00 },
    orange: { spriteKey: "star_orange", spectral: "Class K · Orange Dwarf", color: "#ffc278", mid: "#e86f1c", scale: 0.94 },
    red:    { spriteKey: "star_red",    spectral: "Class M · Red Dwarf",    color: "#ff8c6b", mid: "#d6331c", scale: 0.88 }
  };
  const planetSpriteCache = {};

  function getStarMeta(sys) {
    if (!sys) return STAR_TYPES.yellow;
    const raw = String(sys.starType || sys.spectralClass || "").trim().toLowerCase();
    if (raw) {
      if (raw.includes("blue") || raw === "o" || raw === "b") return STAR_TYPES.blue;
      if (raw.includes("white") || raw === "a" || raw === "f") return STAR_TYPES.white;
      if (raw.includes("yellow") || raw === "g") return STAR_TYPES.yellow;
      if (raw.includes("orange") || raw === "k") return STAR_TYPES.orange;
      if (raw.includes("red") || raw === "m") return STAR_TYPES.red;
    }
    if (String(sys.name || "").trim().toLowerCase() === "sol") {
      return STAR_TYPES.yellow;
    }
    const rng = mulberry32((Number(sys.id) || 1) * 2654435761);
    const roll = rng();
    // Homeworlds and habitable systems lean toward stable G/K/F stars; others span all 5 temperatures
    if (sys.isHomeworld) {
      if (roll < 0.45) return STAR_TYPES.yellow;
      if (roll < 0.72) return STAR_TYPES.orange;
      if (roll < 0.90) return STAR_TYPES.white;
      return STAR_TYPES.blue;
    }
    if (roll < 0.14) return STAR_TYPES.blue;
    if (roll < 0.30) return STAR_TYPES.white;
    if (roll < 0.54) return STAR_TYPES.yellow;
    if (roll < 0.76) return STAR_TYPES.orange;
    return STAR_TYPES.red;
  }

  function getPlanetSprite(key) {
    if (!key || typeof Image === "undefined") return null;
    if (!planetSpriteCache[key]) {
      const img = new Image();
      img.onload = () => {
        if (state.campaign) {
          renderMap();
          if (state.selectedSystemId) {
            renderSystemHexMap();
          }
        }
      };
      img.src = `img/campaign/planets/${key}.png`;
      planetSpriteCache[key] = img;
    }
    const cached = planetSpriteCache[key];
    return (cached && cached.complete && cached.naturalWidth > 0) ? cached : null;
  }

  function preloadPlanetSprites() {
    if (typeof Image === "undefined") return;
    PLANET_SPRITE_KEYS.forEach(k => getPlanetSprite(k));
  }

  function pickPlanetVariant(baseType, seed, usedByType, savedSpriteKey) {
    const count = PLANET_VARIANT_COUNTS[baseType] || 1;
    let used = null;
    if (usedByType) {
      if (!usedByType.has(baseType)) usedByType.set(baseType, new Set());
      used = usedByType.get(baseType);
    }

    // Honor spriteKey persisted during campaign map generation if valid for this type
    if (typeof savedSpriteKey === "string") {
      const m = savedSpriteKey.match(/^([a-z_]+)_(\d+)$/);
      if (m && m[1] === baseType) {
        const savedVar = parseInt(m[2], 10);
        if (savedVar >= 1 && savedVar <= count) {
          if (used) used.add(savedVar);
          return { variant: savedVar, spriteKey: savedSpriteKey };
        }
      }
    }

    const rng = mulberry32(((Number(seed) || 1) * 1664525 + 1013904223) >>> 0);
    let available = [];
    for (let v = 1; v <= count; v++) {
      if (!used || !used.has(v)) available.push(v);
    }
    if (available.length === 0) {
      // Only reuse a variant within the same system when all variants of this type are exhausted
      if (used) used.clear();
      for (let v = 1; v <= count; v++) available.push(v);
    }
    const variant = available[Math.floor(rng() * available.length)];
    if (used) used.add(variant);
    return { variant, spriteKey: `${baseType}_${variant}` };
  }

  function getPlanetPalette(b, idx, seed, usedByType) {
    const t = String((b && b.type) || "").toLowerCase();
    const s = (seed != null) ? seed : ((idx || 0) + 1) * 131;
    const savedKey = b && b.spriteKey;

    if (t.includes("ocean") || t.includes("water")) {
      const v = pickPlanetVariant("ocean", s, usedByType, savedKey);
      return { spriteKey: v.spriteKey, light: "#7be8ff", mid: "#28b4ff", dark: "#0a4c7d", halo: "rgba(64, 198, 255, 0.42)", label: "#b8f0ff", ring: false };
    }
    if (b && b.habitable) {
      const v = pickPlanetVariant("terran", s, usedByType, savedKey);
      return { spriteKey: v.spriteKey, light: "#6bffb8", mid: "#1de682", dark: "#0a6e48", halo: "rgba(56, 255, 168, 0.42)", label: "#a6ffd4", ring: false };
    }
    if (t.includes("gas") || t.includes("giant")) {
      const v = pickPlanetVariant("gas_giant", s, usedByType, savedKey);
      const gh = GAS_GIANT_HALOS[(v.variant - 1) % GAS_GIANT_HALOS.length];
      return { spriteKey: v.spriteKey, light: "#ffe08a", mid: "#ff9e3b", dark: "#8c4212", halo: gh.halo, ringColor: gh.ringColor, label: "#ffe2a8", ring: true };
    }
    if (t.includes("ice") || t.includes("arctic") || t.includes("tundra") || t.includes("frozen")) {
      const v = pickPlanetVariant("ice", s, usedByType, savedKey);
      return { spriteKey: v.spriteKey, light: "#c7fbff", mid: "#4de1ff", dark: "#156f9e", halo: "rgba(88, 226, 255, 0.38)", label: "#b8f4ff", ring: false };
    }
    if (t.includes("volcan") || t.includes("lava") || t.includes("molten")) {
      const v = pickPlanetVariant("volcanic", s, usedByType, savedKey);
      return { spriteKey: v.spriteKey, light: "#ffb17a", mid: "#ff5733", dark: "#871b14", halo: "rgba(255, 96, 56, 0.40)", label: "#ffc2ad", ring: false };
    }
    if (t.includes("desert") || t.includes("arid")) {
      const v = pickPlanetVariant("desert", s, usedByType, savedKey);
      return { spriteKey: v.spriteKey, light: "#ffd6a0", mid: "#e38c46", dark: "#7a3b18", halo: "rgba(240, 152, 82, 0.34)", label: "#ffdbb5", ring: false };
    }
    if (t.includes("rock") || t.includes("barren") || t.includes("toxic")) {
      const v = pickPlanetVariant("rocky", s, usedByType, savedKey);
      return { spriteKey: v.spriteKey, light: "#d6dbe0", mid: "#8f98a3", dark: "#3f4650", halo: "rgba(165, 184, 204, 0.28)", label: "#dce6f0", ring: false };
    }
    // High-contrast vibrant fallback biomes cycling by index so planets pop vividly
    const fallbackTypes = ["gas_giant", "ocean", "desert", "rocky", "ice"];
    const chosenType = fallbackTypes[(idx || 0) % fallbackTypes.length];
    const v = pickPlanetVariant(chosenType, s, usedByType, savedKey);
    if (chosenType === "gas_giant") {
      const gh = GAS_GIANT_HALOS[(v.variant - 1) % GAS_GIANT_HALOS.length];
      return { spriteKey: v.spriteKey, light: "#ffe29a", mid: "#f5a642", dark: "#7d4514", halo: gh.halo, ringColor: gh.ringColor, label: "#ffe4b5", ring: true };
    }
    const fallbacks = {
      ocean:  { light: "#b8f2ff", mid: "#47c8ff", dark: "#145d8a", halo: "rgba(71, 200, 255, 0.36)", label: "#c4f3ff", ring: false },
      desert: { light: "#ffc499", mid: "#ff7247", dark: "#852716", halo: "rgba(255, 114, 71, 0.36)", label: "#ffd0bd", ring: false },
      rocky:  { light: "#d6dbe0", mid: "#8f98a3", dark: "#3f4650", halo: "rgba(165, 184, 204, 0.28)", label: "#dce6f0", ring: false },
      ice:    { light: "#c7fbff", mid: "#4de1ff", dark: "#156f9e", halo: "rgba(88, 226, 255, 0.36)", label: "#b8f4ff", ring: false }
    };
    return Object.assign({ spriteKey: v.spriteKey }, fallbacks[chosenType]);
  }

  function drawBrightPlanet(ctx, x, y, rad, palette) {
    ctx.save();
    // Atmospheric glow halo
    const halo = ctx.createRadialGradient(x, y, rad * 0.65, x, y, rad * 1.85);
    halo.addColorStop(0, palette.halo);
    halo.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, rad * 1.85, 0, Math.PI * 2);
    ctx.fill();

    // Back planetary ring for gas giants
    if (palette.ring) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.32);
      ctx.strokeStyle = palette.ringColor || "rgba(255, 224, 150, 0.72)";
      ctx.lineWidth = Math.max(2.4, rad * 0.14);
      ctx.beginPath();
      ctx.ellipse(0, 0, rad * 1.75, rad * 0.52, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const sprite = getPlanetSprite(palette && palette.spriteKey);
    if (sprite) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(sprite, x - rad, y - rad, rad * 2, rad * 2);
      ctx.restore();
    } else {
      // Fallback lit 3D sphere gradient while sprite loads
      const sphere = ctx.createRadialGradient(x - rad * 0.35, y - rad * 0.35, rad * 0.15, x, y, rad);
      sphere.addColorStop(0, palette.light);
      sphere.addColorStop(0.55, palette.mid);
      sphere.addColorStop(1, palette.dark);
      ctx.fillStyle = sphere;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Front planetary ring arc
    if (palette.ring) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.32);
      ctx.strokeStyle = palette.ringColor || "rgba(255, 232, 170, 0.85)";
      ctx.lineWidth = Math.max(2.4, rad * 0.14);
      ctx.beginPath();
      ctx.ellipse(0, 0, rad * 1.75, rad * 0.52, 0, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function buildSystemHexLayout(sys) {
    const objMap = new Map(); // "CCRR" -> array of objects
    const usedHexes = new Set([formatHexCode(STAR_COL, STAR_ROW)]);

    function pushObj(col, row, obj, markUsed) {
      const c = Math.max(1, Math.min(HEX_COLS, col));
      const r = Math.max(1, Math.min(HEX_ROWS, row));
      const code = formatHexCode(c, r);
      if (!objMap.has(code)) objMap.set(code, []);
      obj.hexCol = c;
      obj.hexRow = r;
      obj.hexCode = code;
      objMap.get(code).push(obj);
      if (markUsed !== false) usedHexes.add(code);
    }

    function claimNextFree(candidates, fallbackCol, fallbackRow) {
      for (const [c, r] of candidates) {
        const code = formatHexCode(c, r);
        if (!usedHexes.has(code)) return [c, r];
      }
      return [fallbackCol, fallbackRow];
    }

    // 1. Central Star at 0805
    const starMeta = getStarMeta(sys);
    pushObj(STAR_COL, STAR_ROW, {
      key: `star:${sys.id}`,
      iconType: "star",
      name: `${sys.name} Primary Star (${starMeta.spectral})`,
      color: starMeta.color,
      starMeta,
      systemId: sys.id,
      systemName: sys.name,
      ownerName: sys.ownerRace || "Neutral",
      ownerRace: sys.ownerRace || "Neutral",
      data: sys
    });

    // 2. Planets & True Full-Ring Asteroid Belts around 1412 — unique orbits leaving ~4 hexes past the outermost planet
    const planetSlots = [
      [16, 11], // Orbit 1 (NE)
      [11, 14], // Orbit 2 (SW)
      [18, 14], // Orbit 3 (SE)
      [9, 10],  // Orbit 4 (NW)
      [22, 10], // Orbit 5 (ENE - outside belt)
      [5, 16],  // Orbit 6 (WSW - ~4 hexes from left edge)
      [23, 16], // Orbit 7 (ESE - ~4 hexes from right edge)
      [5, 7]    // Orbit 8 (WNW)
    ];
    const bodies = Array.isArray(sys.planetBodies) && sys.planetBodies.length > 0 ? sys.planetBodies : null;
    const beltNames = [];
    const placedPlanets = [];
    const usedSpritesByType = new Map();
    if (bodies) {
      bodies.slice(0, 10).forEach((b, idx) => {
        const cat = b.category || "planet";
        if (cat === "jump_gate" || cat === "station") return;
        if (cat === "asteroid_belt") {
          beltNames.push(b.name || `${sys.name} Asteroid Belt`);
          return;
        }
        const [pc, pr] = claimNextFree(planetSlots.slice(idx).concat(planetSlots), 7, 4);
        const pal = getPlanetPalette(b, idx, (sys.id || 1) * 997 + (idx + 1) * 131, usedSpritesByType);
        const pObj = {
          key: `body:${sys.id}:${idx}`,
          iconType: "planet",
          name: b.name || `${sys.name} ${idx + 1}`,
          color: pal.mid,
          palette: pal,
          systemId: sys.id,
          systemName: sys.name,
          ownerName: sys.ownerRace || "Neutral",
          ownerRace: sys.ownerRace || "Neutral",
          data: b
        };
        pushObj(pc, pr, pObj);
        placedPlanets.push(pObj);
      });
    } else {
      const pCount = Math.min(sys.planets || 0, 7);
      for (let i = 0; i < pCount; i++) {
        const [pc, pr] = claimNextFree(planetSlots, 7, 4);
        const isHab = i < (sys.habitablePlanets || 0);
        const bData = { habitable: isHab, type: isHab ? "Terran" : (i === pCount - 1 ? "Gas Giant" : "Rocky") };
        const pal = getPlanetPalette(bData, i, (sys.id || 1) * 997 + (i + 1) * 131, usedSpritesByType);
        const pObj = {
          key: `body:${sys.id}:${i}`,
          iconType: "planet",
          name: `${sys.name} ${["I", "II", "III", "IV", "V", "VI", "VII"][i] || (i + 1)}`,
          color: pal.mid,
          palette: pal,
          systemId: sys.id,
          systemName: sys.name,
          ownerName: sys.ownerRace || "Neutral",
          ownerRace: sys.ownerRace || "Neutral",
          data: bData
        };
        pushObj(pc, pr, pObj);
        placedPlanets.push(pObj);
      }
      if ((sys.asteroidBelts || 0) > 0) {
        beltNames.push(`${sys.name} Asteroid Belt`);
      }
    }

    // Populate every hex in the full ring around the star for each Asteroid Belt
    beltNames.slice(0, 2).forEach((bName, bIdx) => {
      const ringDist = bIdx === 0 ? 7 : 5;
      const ringHexes = getHexRing(STAR_COL, STAR_ROW, ringDist);
      ringHexes.forEach(([bc, br]) => {
        pushObj(bc, br, {
          key: `belt:${sys.id}:${bIdx}:${bc}:${br}`,
          iconType: "asteroid_belt",
          name: bName,
          color: "#f0c97d",
          ringDist,
          systemId: sys.id,
          systemName: sys.name,
          ownerName: sys.ownerRace || "Neutral",
          ownerRace: sys.ownerRace || "Neutral",
          data: { category: "asteroid_belt", ringDist }
        }, false);
      });
    });

    // 3. Single Jump Gate per system placed near the habitable planet first, else largest planet (not on outer edge)
    const cfg = state.campaign.mapConfig || {};
    const sysById = new Map((cfg.systems || []).map(s => [s.id, s]));

    function planetSizeScore(p) {
      const d = (p && p.data) || {};
      if (typeof d.size === "number" && Number.isFinite(d.size)) return d.size;
      if (typeof d.radius === "number" && Number.isFinite(d.radius)) return d.radius;
      const t = String(d.type || "").toLowerCase();
      if (t.includes("gas") || t.includes("giant") || t.includes("jovian")) return 50;
      if (t.includes("terran") || t.includes("ocean") || t.includes("earth") || d.habitable) return 40;
      if (t.includes("desert") || t.includes("volcan") || t.includes("lava") || t.includes("jungle") || t.includes("tundra") || t.includes("arctic")) return 30;
      if (t.includes("rock") || t.includes("barren") || t.includes("ice") || t.includes("toxic")) return 20;
      return 15;
    }

    const gatePositions = [];
    const connected = [];
    const seenDestIds = new Set();
    (cfg.jumpGates || []).forEach(g => {
      if (g.from === sys.id && sysById.has(g.to) && !seenDestIds.has(g.to)) {
        seenDestIds.add(g.to);
        connected.push(sysById.get(g.to));
      } else if (g.to === sys.id && sysById.has(g.from) && !seenDestIds.has(g.from)) {
        seenDestIds.add(g.from);
        connected.push(sysById.get(g.from));
      }
    });

    if (connected.length > 0) {
      // Orient the Jump Gate around its anchor planet toward the average direction of connected systems
      let sumVx = 0;
      let sumVy = 0;
      connected.forEach(dest => {
        const len = Math.hypot(dest.x - sys.x, dest.y - sys.y) || 1;
        sumVx += (dest.x - sys.x) / len;
        sumVy += (dest.y - sys.y) / len;
      });
      const targetAngle = (Math.hypot(sumVx, sumVy) > 0.05)
        ? Math.atan2(sumVy, sumVx)
        : Math.atan2(connected[0].y - sys.y, connected[0].x - sys.x);

      // Anchor priority: 1) Habitable planet (largest if multiple), 2) Largest planet, 3) Star
      let anchorCol = STAR_COL;
      let anchorRow = STAR_ROW;
      if (placedPlanets.length > 0) {
        const sorted = placedPlanets.slice().sort((a, b) => {
          const habDiff = (b.data && b.data.habitable ? 1 : 0) - (a.data && a.data.habitable ? 1 : 0);
          if (habDiff !== 0) return habDiff;
          const sizeDiff = planetSizeScore(b) - planetSizeScore(a);
          if (sizeDiff !== 0) return sizeDiff;
          const moonDiff = ((b.data && Array.isArray(b.data.moons) ? b.data.moons.length : 0) -
                            (a.data && Array.isArray(a.data.moons) ? a.data.moons.length : 0));
          if (moonDiff !== 0) return moonDiff;
          return ((b.data && b.data.resources) || 0) - ((a.data && a.data.resources) || 0);
        });
        anchorCol = sorted[0].hexCol;
        anchorRow = sorted[0].hexRow;
      }

      let bestGate = null;
      const searchRings = (placedPlanets.length > 0) ? [1, 2, 3] : [2, 3];
      for (const dist of searchRings) {
        const ring = getHexRing(anchorCol, anchorRow, dist).filter(([rc, rr]) => !usedHexes.has(formatHexCode(rc, rr)));
        if (ring.length === 0) continue;
        let bestDiff = Infinity;
        for (const [rc, rr] of ring) {
          const ang = Math.atan2(rr - anchorRow, rc - anchorCol);
          let diff = Math.abs(ang - targetAngle);
          if (diff > Math.PI) diff = Math.PI * 2 - diff;
          if (diff < bestDiff) {
            bestDiff = diff;
            bestGate = [rc, rr];
          }
        }
        if (bestGate) break;
      }
      if (!bestGate) {
        bestGate = claimNextFree([[STAR_COL + 2, STAR_ROW], [STAR_COL - 2, STAR_ROW], [STAR_COL, STAR_ROW + 2]], STAR_COL + 2, STAR_ROW);
      }

      gatePositions.push(bestGate);
      const gateColor = sys.ownerRace ? getRaceColor(sys.ownerRace) : "#6ad4ff";
      const ownerSlot = sys.ownerRace ? getSlotByFaction(sys.ownerRace) : null;
      pushObj(bestGate[0], bestGate[1], {
        key: `gate:${sys.id}`,
        iconType: "jump_gate",
        name: `${sys.name} Jump Gate`,
        color: gateColor,
        systemId: sys.id,
        systemName: sys.name,
        playerId: ownerSlot ? ownerSlot.playerId : null,
        ownerName: ownerSlot ? (ownerSlot.username || "Controlled") : "Neutral Network",
        ownerRace: sys.ownerRace || "Neutral",
        data: { destinations: connected, allDestinations: connected }
      });
    }

    // 4. Buildings (Ship Yard, Star Base, Mining Facility, Mine Field)
    const defaultBuildingHexes = {
      shipyard: [[16, 10], [12, 12], [14, 10], [16, 14]],
      star_base: [[14, 10], [12, 12], [16, 12], [14, 14]],
      mining_facility: [[7, 15], [21, 14], [6, 12], [22, 12]],
      mine_field: gatePositions.length > 0
        ? [[Math.round((gatePositions[0][0] + STAR_COL) / 2), Math.round((gatePositions[0][1] + STAR_ROW) / 2)], [5, 5], [23, 19]]
        : [[5, 5], [23, 5], [5, 19], [23, 19]]
    };

    (state.campaign.buildings || []).forEach(b => {
      if (b.systemId !== sys.id) return;
      const iconType = normalizeBuildingIconType(b.buildingType);
      const col = getPlayerColor(b.playerId);
      const slot = getSlotByPlayerId(b.playerId);
      let hc = b.hexCol;
      let hr = b.hexRow;
      if (!hc || !hr) {
        [hc, hr] = claimNextFree(defaultBuildingHexes[iconType] || [[9, 4], [7, 4]], 9, 4);
      }
      pushObj(hc, hr, {
        key: `building:${b.id}`,
        iconType,
        name: b.name || (ICON_META[iconType] ? ICON_META[iconType].label : "Structure"),
        color: col,
        systemId: sys.id,
        systemName: sys.name,
        playerId: b.playerId,
        ownerName: slot ? (slot.username || "Commander") : "Unknown",
        ownerRace: slot ? (slot.faction || "") : "",
        data: b
      });
    });

    // 5. Fleets & Freighters (local hex positions)
    const fleetCandidates = [[14, 14], [14, 10], [16, 14], [12, 14], [18, 10], [10, 12], [16, 8], [12, 16]];
    (state.campaign.fleets || []).forEach(f => {
      if (f.systemId !== sys.id || !(f.ships && f.ships.length > 0)) return;
      const iconType = classifyFleetIconType(f);
      const col = getPlayerColor(f.playerId);
      const slot = getSlotByPlayerId(f.playerId);
      let hc = f.hexCol;
      let hr = f.hexRow;
      if (!hc || !hr) {
        [hc, hr] = claimNextFree(fleetCandidates, 14, 14);
      }
      pushObj(hc, hr, {
        key: `fleet:${f.id}`,
        iconType,
        name: f.name,
        color: col,
        systemId: sys.id,
        systemName: sys.name,
        playerId: f.playerId,
        ownerName: slot ? (slot.username || "Commander") : "Unknown",
        ownerRace: slot ? (slot.faction || "") : "",
        data: f
      });
    });

    return objMap;
  }

  function renderHexLegend() {
    const $leg = $("#cpHexLegend").empty();
    const myColor = (state.campaign && state.campaign.mySlot && state.campaign.mySlot.color)
      ? state.campaign.mySlot.color
      : getPlayerColor(state.userId, "#4da6ff");

    const types = ["fleet", "jump_gate", "star_base", "shipyard", "mining_facility", "freighter", "mine_field"];
    types.forEach(t => {
      const col = t === "jump_gate" ? "#6ad4ff" : myColor;
      $leg.append(`
        <div class="cp-hex-legend-item">
          ${getIconSvg(t, col, 16)}
          <span>${ICON_META[t].label}</span>
        </div>
      `);
    });
  }

  // Temporarily hide/disable clickable hexes on all non-homeworld systems.
  // Change this to `return true;` when re-enabling clickable hexes everywhere.
  function isSystemHexGridEnabled(sys) {
    return !!(sys && sys.isHomeworld);
  }

  function renderSystemHexMap() {
    if (!state.campaign || !state.selectedSystemId) return;
    const $win = $("#cpSystemHexWindow");
    if ($win.is("[hidden]")) return;

    const sys = (state.campaign.mapConfig.systems || []).find(s => s.id === state.selectedSystemId);
    if (!sys) return;

    const hexGridEnabled = isSystemHexGridEnabled(sys);
    $("#cpSystemHexWindow .cp-hex-hint").text(
      hexGridEnabled
        ? "Click any numbered hex or icon to inspect details on the left"
        : "Click any planet or object to inspect details"
    );

    const ownerColor = sys.ownerRace ? getRaceColor(sys.ownerRace) : "#8ca5c0";
    $("#cpHexSysName").text(sys.name);
    $("#cpHexSysMeta").text(`Sector (${sys.x}, ${sys.y}) · ${sys.planets} Planets · ${sys.habitablePlanets} Habitable · ${sys.resources} Res · ${sys.moons} Moons`);
    $("#cpHexOwnerBadge")
      .html(`<span class="cp-color-dot" style="background:${escapeHtml(ownerColor)};vertical-align:middle;margin-right:4px;"></span>${escapeHtml(sys.ownerRace || "Neutral")}`);

    const canvas = document.getElementById("cpHexCanvas");
    if (!canvas || !canvas.getContext) return;
    const dpr = getCanvasDpr();
    const wrap = canvas.parentElement;
    const viewW = (wrap && wrap.clientWidth > 100) ? wrap.clientWidth : (canvas.clientWidth || 1180);
    const viewH = (wrap && wrap.clientHeight > 100) ? wrap.clientHeight : (canvas.clientHeight || 660);
    const targetW = Math.round(viewW * dpr);
    const targetH = Math.round(viewH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = viewW;
    const h = viewH;

    ctx.clearRect(0, 0, w, h);

    // Rich deep-space backdrop with subtle starfield
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 16, w * 0.5, h * 0.5, Math.max(w, h) * 0.65);
    bg.addColorStop(0, "#0b2438");
    bg.addColorStop(0.55, "#05131f");
    bg.addColorStop(1, "#02070c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const rng = mulberry32((sys.id || 1) * 7919);
    ctx.fillStyle = "rgba(210, 234, 255, 0.35)";
    for (let i = 0; i < 90; i++) {
      const sz = rng() > 0.8 ? 1.8 : 1.1;
      ctx.fillRect(rng() * w, rng() * h, sz, sz);
    }

    const objMap = buildSystemHexLayout(sys);
    const geom = hexGridEnabled ? getHexGeometry(w, h) : getFittedSystemGeometry(w, h, objMap);
    state.hexObjectsByKey = objMap;
    state.hexCells = [];
    state.hexObjectHits = [];

    const starPos = hexCenter(geom, STAR_COL, STAR_ROW);

    // Layer 1: Unique Luminous Orbital Path for every single planet centered on Primary Star
    ctx.save();
    objMap.forEach(objs => {
      objs.forEach(obj => {
        if (obj.iconType !== "planet") return;
        const pos = hexCenter(geom, obj.hexCol, obj.hexRow);
        const rad = Math.hypot(pos.cx - starPos.cx, pos.cy - starPos.cy);
        if (rad < 16) return;

        ctx.beginPath();
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = obj.data && obj.data.habitable
          ? "rgba(86, 255, 178, 0.38)"
          : "rgba(126, 214, 255, 0.30)";
        ctx.lineWidth = 1.3;
        ctx.arc(starPos.cx, starPos.cy, rad, 0, Math.PI * 2);
        ctx.stroke();
      });
    });
    ctx.restore();

    // Layer 2: Numbered Rectangular 28x24 Hex Grid
    for (let c = 1; c <= HEX_COLS; c++) {
      for (let r = 1; r <= HEX_ROWS; r++) {
        const { cx, cy } = hexCenter(geom, c, r);
        const code = formatHexCode(c, r);
        const objs = objMap.get(code) || [];
        const isHovered = state.hoveredHex && state.hoveredHex.col === c && state.hoveredHex.row === r;
        const isSelected = state.selectedHex && state.selectedHex.col === c && state.selectedHex.row === r;

        state.hexCells.push({ col: c, row: r, code, cx, cy, r: geom.R });

        const hasBelt = objs.some(o => o.iconType === "asteroid_belt");
        const hasNonBelt = objs.some(o => o.iconType !== "asteroid_belt");

        if (hexGridEnabled) {
          drawHexPolygon(ctx, cx, cy, geom.R - 0.6);
          if (isSelected) {
            ctx.fillStyle = "rgba(106, 212, 255, 0.24)";
          } else if (isHovered) {
            ctx.fillStyle = "rgba(106, 212, 255, 0.14)";
          } else if (hasBelt) {
            ctx.fillStyle = "rgba(168, 126, 62, 0.08)";
          } else if (hasNonBelt) {
            ctx.fillStyle = "rgba(18, 52, 74, 0.14)";
          } else {
            ctx.fillStyle = "rgba(4, 16, 24, 0.05)";
          }
          ctx.fill();

          ctx.strokeStyle = isSelected
            ? "#ffffff"
            : (isHovered ? "#7ce0ff" : (hasBelt ? "rgba(218, 174, 96, 0.20)" : "rgba(68, 148, 192, 0.18)"));
          ctx.lineWidth = isSelected ? 2.0 : (isHovered ? 1.4 : 0.75);
          ctx.stroke();
        }

        // Hex Number Label (CCRR) — show always when hexes are large, or on hover/select when half-size
        if (hexGridEnabled && (geom.R >= 20 || isSelected || isHovered)) {
          ctx.font = `${geom.R > 32 ? 9.5 : 8}px Consolas, monospace`;
          ctx.textAlign = "center";
          ctx.fillStyle = (isSelected || isHovered) ? "rgba(235, 245, 255, 0.92)" : "rgba(132, 144, 156, 0.42)";
          ctx.fillText(code, cx, cy - geom.R * 0.48);
        }
      }
    }

    // Layer 2.5: Circular Organic Asteroid Belts (sweeping smoothly through hexes underneath planets/ships)
    preloadPlanetSprites();
    const beltRingDists = [];
    const seenBeltRings = new Set();
    objMap.forEach(objs => {
      objs.forEach(obj => {
        if (obj.iconType === "asteroid_belt" && obj.ringDist && !seenBeltRings.has(obj.ringDist)) {
          seenBeltRings.add(obj.ringDist);
          beltRingDists.push(obj.ringDist);
        }
      });
    });
    beltRingDists.forEach((ringDist, bIdx) => {
      const orbitRadius = ringDist * 1.616 * geom.R;
      drawCircularAsteroidBelt(ctx, starPos.cx, starPos.cy, orbitRadius, geom.R, (sys.id || 1) * 997 + ringDist * 131 + bIdx * 17);
    });

    // Layer 3: Star, Bright High-Contrast Planets, and Color-Coded Tactical Icons (kept crisp full size & centered on hex)
    const iconSize = hexGridEnabled ? 10.5 : Math.max(11, Math.min(15, geom.R * 0.42));
    const planetRad = hexGridEnabled ? 13 : Math.max(15, Math.min(24, geom.R * 0.62));

    objMap.forEach((objs, code) => {
      const foreground = objs.filter(o => o.iconType !== "asteroid_belt");
      if (foreground.length === 0) return;
      const { cx, cy } = hexCenter(geom, foreground[0].hexCol, foreground[0].hexRow);

      foreground.forEach((obj, idx) => {
        const ox = foreground.length === 1 ? cx : cx + (idx === 0 ? -7 : 7);
        const oy = cy;

        if (obj.iconType === "star") {
          const sMeta = obj.starMeta || getStarMeta(sys);
          const starR = Math.max(20, Math.min(38, geom.R * 0.92)) * sMeta.scale;
          const starSprite = getPlanetSprite(sMeta.spriteKey);
          if (starSprite) {
            const drawR = starR * 1.45;
            ctx.drawImage(starSprite, cx - drawR, oy - drawR, drawR * 2, drawR * 2);
          } else {
            const glow = ctx.createRadialGradient(cx, oy, 2, cx, oy, starR);
            glow.addColorStop(0, "#ffffff");
            glow.addColorStop(0.28, sMeta.color);
            glow.addColorStop(0.62, sMeta.mid);
            glow.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(cx, oy, starR, 0, Math.PI * 2);
            ctx.fill();
          }
          state.hexObjectHits.push({ obj, x: cx, y: oy, r: starR });
        } else if (obj.iconType === "planet") {
          const pal = obj.palette || getPlanetPalette(obj.data, idx);
          drawBrightPlanet(ctx, ox, oy, planetRad, pal);
          state.hexObjectHits.push({ obj, x: ox, y: oy, r: planetRad + 4 });
          const pLabel = obj.name.replace(`${sys.name} `, "");
          ctx.save();
          ctx.font = "bold 10px Consolas, monospace";
          ctx.textAlign = "center";
          ctx.lineWidth = 3;
          ctx.strokeStyle = "rgba(2, 8, 14, 0.92)";
          ctx.strokeText(pLabel, ox, oy + planetRad + 11);
          ctx.fillStyle = "#ffffff";
          ctx.fillText(pLabel, ox, oy + planetRad + 11);
          ctx.restore();
        } else {
          drawCampaignIcon(ctx, obj.iconType, ox, oy, iconSize, obj.color, state.selectedIconKey === obj.key, obj);
          state.hexObjectHits.push({ obj, x: ox, y: oy, r: iconSize + 5 });
          const shortLbl = (ICON_META[obj.iconType] && ICON_META[obj.iconType].short) || "";
          if (foreground.length === 1 && shortLbl) {
            ctx.save();
            ctx.font = "bold 10px Consolas, monospace";
            ctx.textAlign = "center";
            ctx.lineWidth = 3;
            ctx.strokeStyle = "rgba(2, 8, 14, 0.92)";
            ctx.strokeText(shortLbl, ox, oy + iconSize + 10);
            ctx.fillStyle = "#ffffff";
            ctx.fillText(shortLbl, ox, oy + iconSize + 10);
            ctx.restore();
          }
        }
      });

      if (foreground.length > 2) {
        ctx.font = "bold 9px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffe89e";
        ctx.fillText(`+${foreground.length - 2}`, cx + geom.R * 0.45, cy + geom.R * 0.55);
      }
    });

    renderHexLegend();
  }

  // ── Map Object Context Menu ────────────────────────────────────────────────
  function closeContextMenu() {
    $("#cpContextMenu").attr("hidden", true).empty();
  }

  function openObjectContextMenu(ent, clientX, clientY) {
    if (!ent) return;
    const $menu = $("#cpContextMenu").empty();
    const meta = ICON_META[ent.iconType] || { label: "Object" };
    const col = ent.color || "#6ad4ff";

    $menu.append(`
      <div class="cp-ctx-head">
        ${getIconSvg(ent.iconType, col, 18)}
        <div class="cp-ctx-head-text">
          <strong>${escapeHtml(ent.name)}</strong>
          <small>${escapeHtml(meta.label)} · ${escapeHtml(ent.systemName || "")}</small>
        </div>
      </div>
    `);

    function addItem(label, onClick, isPrimary) {
      $('<button type="button" class="cp-ctx-item" role="menuitem"></button>')
        .toggleClass("cp-ctx-item--primary", !!isPrimary)
        .text(label)
        .on("click", function (ev) {
          ev.stopPropagation();
          closeContextMenu();
          onClick();
        })
        .appendTo($menu);
    }

    if (ent.iconType === "fleet" || ent.iconType === "freighter") {
      if (ent.data && ent.data.id) {
        addItem("Inspect Fleet (SCS)", () => openFleetScsInspector(ent.data.id, ent.name), true);
      }
      if (ent.systemId) {
        addItem("Open System Hex Map", () => {
          selectSystem(ent.systemId, true);
          if (ent.hexCol && ent.hexRow) {
            state.selectedHex = { col: ent.hexCol, row: ent.hexRow };
            renderSystemHexMap();
          }
        });
      }
      if (ent.playerId === state.userId) {
        if (ent.data && ent.data.id && canChangeFleetStance()) {
          $menu.append('<div class="cp-ctx-sep"></div>');
          addItem("Order Move (Select System)", () => startFleetMoveMode(ent.data), true);
          if (ent.data.pendingMove) {
            addItem("Cancel Pending Move", () => cancelFleetMoveOrder(ent.data.id));
          }
          const curStance = getFleetStanceMeta(ent.data.stance).key;
          $menu.append('<div class="cp-ctx-sep"></div>');
          FLEET_STANCE_ORDER.forEach(sKey => {
            const sm = FLEET_STANCES[sKey];
            const prefix = curStance === sKey ? "✓ " : "   ";
            addItem(`${prefix}Stance: ${sm.label}`, () => setFleetStance(ent.data.id, sKey, ent));
          });
        }
        $menu.append('<div class="cp-ctx-sep"></div>');
        addItem("Manage in Fleet Manager", () => openFleetManager());
      }
    } else if (ent.iconType === "jump_gate") {
      addItem("View Jump Gate Details", () => openObjectDetails(ent), true);
      if (ent.systemId) {
        addItem("Open System Hex Map", () => selectSystem(ent.systemId, true));
      }
      const dests = (ent.data && (ent.data.allDestinations || ent.data.destinations)) || [];
      const origSys = ((state.campaign && state.campaign.mapConfig && state.campaign.mapConfig.systems) || []).find(s => s.id === ent.systemId);
      if (dests.length > 0) {
        $menu.append('<div class="cp-ctx-sep"></div>');
        dests.slice(0, 5).forEach(d => {
          const distU = origSys ? getSystemDistanceUnits(origSys, d) : 0;
          const distLabel = distU > 0 ? `${distU.toFixed(1)}u` : "";
          const normTurns = Math.max(1, Math.ceil(distU / 1));
          const flankTurns = Math.max(1, Math.ceil(distU / 3));
          const tip = distU > 0
            ? `Jump lane to ${d.name} (${distLabel} · ${normTurns}t normal / ${flankTurns}t flank)`
            : `Jump lane connection to ${d.name}`;
          $('<button type="button" class="cp-ctx-item cp-ctx-item--jump" role="menuitem"></button>')
            .attr("title", tip)
            .html(`${getIconSvg("jump_gate", col, 14)}<span class="cp-ctx-jump-arrow" aria-hidden="true">&#8594;</span><span class="cp-ctx-jump-dest">${escapeHtml(d.name)}</span>${distLabel ? `<span class="cp-ctx-jump-dist">${escapeHtml(distLabel)}</span>` : ""}`)
            .on("click", function (ev) {
              ev.stopPropagation();
              closeContextMenu();
              focusSystemOnMap(d);
            })
            .appendTo($menu);
        });
      }
    } else {
      if (ent.iconType === "shipyard" && ent.playerId === state.userId && ent.systemId && canBuildInSystem() && (!ent.data || (ent.data.status || "ACTIVE") === "ACTIVE")) {
        addItem("Build Ships (FV Fleet Selector)", () => {
          window.location.href = `gamelobby.php?campaignId=${state.campaignId}&buildSystemId=${ent.systemId}`;
        }, true);
      }
      addItem(`View ${meta.label} Details`, () => openObjectDetails(ent), ent.iconType !== "shipyard");
      if (ent.systemId) {
        addItem("Open System Hex Map", () => {
          selectSystem(ent.systemId, true);
          if (ent.hexCol && ent.hexRow) {
            state.selectedHex = { col: ent.hexCol, row: ent.hexRow };
            renderSystemHexMap();
          }
        });
      }
    }

    $menu.removeAttr("hidden");
    const menuW = $menu.outerWidth() || 220;
    const menuH = $menu.outerHeight() || 140;
    const left = Math.max(8, Math.min(window.innerWidth - menuW - 8, clientX + 6));
    const top = Math.max(66, Math.min(window.innerHeight - menuH - 8, clientY + 6));
    $menu.css({ left: `${Math.round(left)}px`, top: `${Math.round(top)}px` });
  }

  function isMySystem(sys) {
    if (!sys || !state.campaign) return false;
    if (sys.ownerPlayerId && sys.ownerPlayerId === state.userId) return true;
    const myFaction = state.campaign.mySlot ? state.campaign.mySlot.faction : null;
    return !!(myFaction && sys.ownerRace && sys.ownerRace === myFaction);
  }

  function openSystemContextMenu(sys, clientX, clientY) {
    if (!sys || !state.campaign) return;
    const $menu = $("#cpContextMenu").empty();
    const visTier = typeof sys.visibilityTier === "number" ? sys.visibilityTier : 3;
    const ownerColor = (visTier >= 1 && sys.ownerRace) ? getRaceColor(sys.ownerRace) : "#8ca5c0";
    const mine = isMySystem(sys);
    const sysBuildings = (state.campaign.buildings || []).filter(b => b.systemId === sys.id && b.playerId === state.userId);
    const hasActiveYard = sysBuildings.some(b => b.buildingType === "shipyard" && (b.status || "ACTIVE") === "ACTIVE");
    const subLine = visTier === 0
      ? "Out of Sensor Range"
      : (visTier === 1
        ? `${sys.ownerRace || "Uncharted"} · Long-Range Scan`
        : `${sys.ownerRace || "Neutral"} · ${sys.planets || 0} Pl · ${sys.resources || 0} Res`);

    $menu.append(`
      <div class="cp-ctx-head">
        <span class="cp-color-dot" style="width:14px;height:14px;background:${escapeHtml(ownerColor)};box-shadow:0 0 8px ${escapeHtml(ownerColor)};flex:0 0 auto;"></span>
        <div class="cp-ctx-head-text">
          <strong>${escapeHtml(sys.name)}</strong>
          <small>${escapeHtml(subLine)}</small>
        </div>
      </div>
    `);

    function addItem(label, onClick, isPrimary) {
      $('<button type="button" class="cp-ctx-item" role="menuitem"></button>')
        .toggleClass("cp-ctx-item--primary", !!isPrimary)
        .text(label)
        .on("click", function (ev) {
          ev.stopPropagation();
          closeContextMenu();
          onClick();
        })
        .appendTo($menu);
    }

    if (mine) {
      addItem("Manage System", () => openSystemManageModal(sys.id, "overview"), true);
      if (hasActiveYard) {
        addItem("Build Ships (Shipyard)", () => openSystemManageModal(sys.id, "shipyard"));
      }
      addItem("Build Facilities / Structures", () => openSystemManageModal(sys.id, "facilities"));
      $menu.append('<div class="cp-ctx-sep"></div>');
    }

    if (visTier >= 1) {
      addItem("Open System View", () => selectSystem(sys.id, true), !mine);
    } else {
      $('<button type="button" class="cp-ctx-item" role="menuitem" disabled style="opacity:0.5;cursor:not-allowed;" title="Move a fleet or build a Long Range Sensor Station within range to scan this system."></button>')
        .text("System View (Out of Sensor Range)")
        .appendTo($menu);
    }

    // Connected jump lanes from this system
    const cfg = state.campaign.mapConfig || {};
    const sysById = new Map((cfg.systems || []).map(s => [s.id, s]));
    const seen = new Set();
    const dests = [];
    (cfg.jumpGates || []).forEach(g => {
      const otherId = g.from === sys.id ? g.to : (g.to === sys.id ? g.from : null);
      if (otherId && !seen.has(otherId) && sysById.has(otherId)) {
        seen.add(otherId);
        dests.push(sysById.get(otherId));
      }
    });
    if (dests.length > 0) {
      $menu.append('<div class="cp-ctx-sep"></div>');
      dests.slice(0, 5).forEach(d => {
        const distU = getSystemDistanceUnits(sys, d);
        const distLabel = distU > 0 ? `${distU.toFixed(1)}u` : "";
        const normTurns = Math.max(1, Math.ceil(distU / 1));
        const flankTurns = Math.max(1, Math.ceil(distU / 3));
        const tip = distU > 0
          ? `Jump lane to ${d.name} (${distLabel} · ${normTurns}t normal / ${flankTurns}t flank)`
          : `Jump lane connection to ${d.name}`;
        $('<button type="button" class="cp-ctx-item cp-ctx-item--jump" role="menuitem"></button>')
          .attr("title", tip)
          .html(`${getIconSvg("jump_gate", ownerColor, 14)}<span class="cp-ctx-jump-arrow" aria-hidden="true">&#8594;</span><span class="cp-ctx-jump-dest">${escapeHtml(d.name)}</span>${distLabel ? `<span class="cp-ctx-jump-dist">${escapeHtml(distLabel)}</span>` : ""}`)
          .on("click", function (ev) {
            ev.stopPropagation();
            closeContextMenu();
            focusSystemOnMap(d, false);
          })
          .appendTo($menu);
      });
    }

    $menu.removeAttr("hidden");
    const menuW = $menu.outerWidth() || 220;
    const menuH = $menu.outerHeight() || 150;
    const left = Math.max(8, Math.min(window.innerWidth - menuW - 8, clientX + 6));
    const top = Math.max(66, Math.min(window.innerHeight - menuH - 8, clientY + 6));
    $menu.css({ left: `${Math.round(left)}px`, top: `${Math.round(top)}px` });
  }

  // ── Left-Side Details Window ───────────────────────────────────────────────
  function closeDetailsPanel() {
    state.selectedIconKey = null;
    state.activeDetailsFleetId = null;
    $("#cpDetailsPanel").attr("hidden", true);
    renderMap();
    renderSystemHexMap();
  }

  function refreshOpenFleetDetails(fleetId) {
    if (!state.campaign || $("#cpDetailsPanel").is("[hidden]")) return;
    const targetFleetId = fleetId || state.activeDetailsFleetId;
    if (!targetFleetId || state.activeDetailsFleetId !== targetFleetId) return;
    const fl = (state.campaign.fleets || []).find(f => f.id === targetFleetId);
    if (!fl) return;
    const systems = (state.campaign.mapConfig && state.campaign.mapConfig.systems) || [];
    const sys = systems.find(s => s.id === fl.systemId);
    if (!sys) return;
    const ents = buildGalaxyEntitiesForSystem(sys);
    const freshEnt = ents.find(e => (e.iconType === "fleet" || e.iconType === "freighter") && e.data && e.data.id === targetFleetId);
    if (freshEnt) {
      openObjectDetails(freshEnt);
    }
  }

  function openObjectDetails(ent) {
    if (!ent) return;
    state.selectedIconKey = ent.key;
    state.activeDetailsFleetId = ((ent.iconType === "fleet" || ent.iconType === "freighter") && ent.data && ent.data.id)
      ? ent.data.id
      : null;
    const meta = ICON_META[ent.iconType] || { label: ent.iconType || "Object" };
    const col = ent.color || "#6ad4ff";

    $("#cpDetailsIcon").html(getIconSvg(ent.iconType, col, 20));
    $("#cpDetailsKicker").text(meta.label);
    $("#cpDetailsTitle").text(ent.name);

    const $body = $("#cpDetailsBody").empty();
    const hexStr = (ent.hexCol && ent.hexRow) ? `Hex ${formatHexCode(ent.hexCol, ent.hexRow)}` : "System Orbit";

    $body.append(`
      <div class="cp-detail-kv-grid">
        <div class="cp-detail-kv">
          <span>Owner</span>
          <strong><span class="cp-color-dot" style="background:${escapeHtml(col)};"></span>${escapeHtml(ent.ownerName || "Neutral")}</strong>
        </div>
        <div class="cp-detail-kv">
          <span>Faction</span>
          <strong>${escapeHtml(ent.ownerRace || "Neutral")}</strong>
        </div>
        <div class="cp-detail-kv">
          <span>System</span>
          <strong>${escapeHtml(ent.systemName || "Unknown")}</strong>
        </div>
        <div class="cp-detail-kv">
          <span>Local Position</span>
          <strong>${escapeHtml(hexStr)}</strong>
        </div>
      </div>
    `);

    if (ent.iconType === "fleet" || ent.iconType === "freighter") {
      if (ent.data && ent.data.isContact) {
        const cnt = ent.data.contactCount || (ent.data.ships || []).length || 1;
        $body.append(`
          <div class="cp-detail-section-title">Long-Range Sensor Contact</div>
          <div class="cp-stance-box">
            <div class="cp-stance-desc">Unidentified vessel signature (~${cnt} contact${cnt === 1 ? "" : "s"}). Move closer or bring an ELINT / Exploration fleet within close scan range to identify classes and strength.</div>
          </div>
        `);
        $("#cpDetailsPanel").removeAttr("hidden");
        renderMap();
        renderSystemHexMap();
        return;
      }

      const stanceMeta = getFleetStanceMeta(ent.data && ent.data.stance);
      const isMineFleet = ent.playerId === state.userId && ent.data && ent.data.id;
      const sensorRng = (ent.data && typeof ent.data.sensorRange === "number")
        ? ent.data.sensorRange
        : (stanceMeta.key === "FAST_MOVE" ? 0 : (ent.data && ent.data.hasElint ? 2 : 1) + (stanceMeta.key === "EXPLORATION" ? 1 : 0));
      const travelSpd = (ent.data && typeof ent.data.travelSpeed === "number")
        ? ent.data.travelSpeed
        : (stanceMeta.key === "FAST_MOVE" ? 3 : 1);
      if (isMineFleet || (ent.data && (ent.data.intelTier || 3) >= 3)) {
        const hasJump = !!(ent.data && ent.data.hasJumpDrive);
        $body.append(`
          <div class="cp-detail-kv-grid" style="margin-top:8px;">
            <div class="cp-detail-kv">
              <span>Sensor Range</span>
              <strong>${sensorRng}u${ent.data && ent.data.hasElint ? " (ELINT)" : ""}</strong>
            </div>
            <div class="cp-detail-kv">
              <span>Jump Speed</span>
              <strong>${travelSpd}u / turn</strong>
            </div>
            <div class="cp-detail-kv" style="grid-column: span 2;">
              <span>Hyperspace Capability</span>
              <strong>${hasJump ? "Jump Capable (HSB 1–2u · Gate 3u)" : "Gate Network Only (3u)"}</strong>
            </div>
          </div>
        `);
      }
      if (isMineFleet) {
        const canMove = canChangeFleetStance();
        const pm = ent.data.pendingMove;
        const sysList = (state.campaign && state.campaign.mapConfig && state.campaign.mapConfig.systems) || [];
        const $moveBox = $('<div class="cp-stance-box" style="margin-top:6px;"></div>');
        if (pm && pm.toSystemId) {
          const destSys = sysList.find(s => s.id === pm.toSystemId);
          const destName = destSys ? destSys.name : `System #${pm.toSystemId}`;
          const legs = (Array.isArray(pm.waypoints) && pm.waypoints.length > 0)
            ? pm.waypoints
            : [{
              fromSystemId: ent.data.systemId,
              toSystemId: pm.toSystemId,
              fromName: ent.systemName || "",
              toName: destName,
              routeType: pm.routeType || "GATE",
              distanceUnits: pm.distanceUnits || 0,
              detectionChance: typeof pm.detectionChance === "number" ? pm.detectionChance : (pm.routeType === "GATE" ? 100 : 0),
              turn: 1
            }];
          const etaTurns = pm.etaTurns || legs.length || 1;
          const totalDist = typeof pm.totalDistanceUnits === "number" ? pm.totalDistanceUnits : (pm.distanceUnits || 0);
          const overallDet = typeof pm.overallDetectionChance === "number"
            ? pm.overallDetectionChance
            : computeCumulativeDetectionChance(legs);
          const modeLabel = (pm.pathMode === "STEALTH") ? "Run Silent" : "Flank Speed";
          const detBadgeCol = overallDet === 0 ? "#4cff8f" : (overallDet >= 100 ? "#5cd0ff" : "#ff9f43");

          const $card = $('<div class="cp-order-card"></div>');
          const $head = $('<div class="cp-order-head"></div>');
          $head.append(`
            <div class="cp-order-summary">
              <div><strong>&rarr; ${escapeHtml(destName)}</strong> <span style="color:#8ce8ff;">(ETA ${etaTurns} ${etaTurns === 1 ? "turn" : "turns"})</span></div>
              <div class="cp-order-meta">${escapeHtml(modeLabel)} · ${Number(totalDist).toFixed(2)}u · <span style="color:${detBadgeCol};">${overallDet}% Detection</span></div>
            </div>
          `);

          const $legsBox = $('<div class="cp-order-legs"></div>');
          if (!state.orderLegsExpanded) $legsBox.attr("hidden", true);
          legs.forEach((leg, idx) => {
            const fromN = leg.fromName || (sysList.find(s => s.id === leg.fromSystemId) || {}).name || `#${leg.fromSystemId}`;
            const toN = leg.toName || (sysList.find(s => s.id === leg.toSystemId) || {}).name || `#${leg.toSystemId}`;
            const rType = String(leg.routeType || "GATE").toUpperCase();
            const rCls = (rType === "HSB_1" || rType === "HSB_SILENT_2") ? "hsb1" : (rType === "HSB_2" ? "hsb2" : "gate");
            const legTurns = leg.turnsRemaining || leg.turns || 1;
            const rName = rType === "HSB_1"
              ? "1u Stealth"
              : (rType === "HSB_SILENT_2"
                ? `Silent 1u/t · ${legTurns}t`
                : (rType === "HSB_2" ? "2u Jump" : "Jump Gate (3u)"));
            const det = typeof leg.detectionChance === "number" ? leg.detectionChance : (rType === "GATE" ? 100 : 0);
            const detCol = det === 0 ? "#4cff8f" : (det >= 100 ? "#5cd0ff" : "#ff9f43");
            $legsBox.append(`
              <div class="cp-order-leg-row cp-order-leg-row--${rCls}">
                <span><strong>T${leg.turn || (idx + 1)}:</strong> ${escapeHtml(fromN)} &rarr; ${escapeHtml(toN)} <small style="color:var(--fv-text-dim);">(${escapeHtml(rName)} · ${Number(leg.distanceUnits || 0).toFixed(2)}u)</small></span>
                <span class="cp-order-leg-risk" style="color:${detCol};">${det}%</span>
              </div>
            `);
          });
          $legsBox.append(`<div class="cp-order-meta" style="margin-top:3px;">Total ETA: <strong>${etaTurns} turn(s)</strong> · Cumulative Detection Risk: <strong style="color:${detBadgeCol};">${overallDet}%</strong></div>`);

          const $infoBtn = $('<button type="button" class="cp-order-info-btn" title="Show route waypoints & detection chance details">i</button>')
            .toggleClass("is-open", !!state.orderLegsExpanded)
            .attr("aria-expanded", state.orderLegsExpanded ? "true" : "false")
            .on("click", function () {
              const isOpen = !$legsBox.is("[hidden]");
              state.orderLegsExpanded = !isOpen;
              if (isOpen) {
                $legsBox.attr("hidden", true);
                $(this).removeClass("is-open").attr("aria-expanded", "false");
              } else {
                $legsBox.removeAttr("hidden");
                $(this).addClass("is-open").attr("aria-expanded", "true");
              }
            });
          $head.append($infoBtn);
          $card.append($head, $legsBox);
          $moveBox.append($card);
        }
        const $mRow = $('<div style="display:flex;gap:6px;"></div>');
        $('<button type="button" class="cp-mini-btn cp-mini-btn--accent" style="flex:1;"></button>')
          .prop("disabled", !canMove)
          .attr("title", canMove ? "Click then select a highlighted destination system on the map" : "Movement orders can only be issued during the Orders phase.")
          .text(pm ? "Change Move Target" : "Order Move")
          .on("click", () => startFleetMoveMode(ent.data))
          .appendTo($mRow);
        if (pm && canMove) {
          $('<button type="button" class="cp-mini-btn">Cancel</button>')
            .on("click", () => cancelFleetMoveOrder(ent.data.id))
            .appendTo($mRow);
        }
        $moveBox.append($mRow);
        $body.append(`<div class="cp-detail-section-title">Movement Orders</div>`, $moveBox);
      }
      $body.append(`<div class="cp-detail-section-title">Fleet Stance</div>`);
      const $stanceBox = $('<div class="cp-stance-box"></div>');
      if (isMineFleet) {
        const stanceEditable = canChangeFleetStance();
        const $bar = $('<div class="cp-stance-bar" role="group" aria-label="Fleet Stance"></div>');
        FLEET_STANCE_ORDER.forEach(sKey => {
          const sm = FLEET_STANCES[sKey];
          $('<button type="button" class="cp-stance-btn"></button>')
            .toggleClass("is-active", stanceMeta.key === sKey)
            .addClass(`cp-stance-btn--${sm.tone}`)
            .prop("disabled", !stanceEditable)
            .attr("title", stanceEditable ? sm.description : "Fleet stance can only be changed during the Orders phase.")
            .text(sm.label)
            .on("click", () => {
              if (stanceEditable && stanceMeta.key !== sKey) {
                setFleetStance(ent.data.id, sKey, ent);
              }
            })
            .appendTo($bar);
        });
        $stanceBox.append($bar);
        if (!stanceEditable) {
          $stanceBox.append('<div class="cp-stance-lock-hint">Stance can only be changed during the Orders phase.</div>');
        }
      } else {
        $stanceBox.append(makeStanceBadgeHtml(stanceMeta.key));
      }
      $stanceBox.append($('<div class="cp-stance-desc"></div>').text(stanceMeta.description));
      $body.append($stanceBox);

      const ships = (ent.data && ent.data.ships) || [];
      const totalPts = ships.reduce((sum, s) => sum + (s.pointCost || 0), 0);
      $body.append(`<div class="cp-detail-section-title">Assigned Vessels (${ships.length} · ${totalPts} pts)</div>`);
      const $list = $('<div class="cp-detail-list"></div>');
      ships.forEach(sh => {
        $list.append(`
          <div class="cp-ship-mini-row">
            <span><strong>${escapeHtml(sh.name)}</strong> <small style="color:var(--fv-text-dim);">(${escapeHtml(sh.shipClass)})</small></span>
            <span class="cp-outliner-meta" style="margin:0;">${sh.hullPercent}% · ${escapeHtml(sh.status)}</span>
          </div>
        `);
      });
      $body.append($list);

      if (ent.data && ent.data.id) {
        const $inspectScsBtn = $('<button type="button" class="cp-mini-btn cp-mini-btn--accent" style="width:100%;">Inspect Fleet (SCS)</button>')
          .on("click", () => openFleetScsInspector(ent.data.id, ent.name));
        $body.append($inspectScsBtn);
      }
    } else if (ent.iconType === "jump_gate") {
      const dests = (ent.data && (ent.data.allDestinations || ent.data.destinations)) || [];
      $body.append(`<div class="cp-detail-section-title">Connected Jump Gate Destinations (${dests.length})</div>`);
      const $list = $('<div class="cp-detail-list"></div>');
      dests.forEach(d => {
        const $btn = $('<button type="button" class="cp-detail-card"></button>').on("click", () => {
          focusSystemOnMap(d);
        });
        $btn.append(
          `<div class="cp-detail-card-left">${getIconSvg("jump_gate", "#6ad4ff", 16)}<div><strong>${escapeHtml(d.name)}</strong><small>Sector (${d.x}, ${d.y}) · ${escapeHtml(d.ownerRace || "Neutral")}</small></div></div>`,
          '<span class="cp-mini-btn">Jump →</span>'
        );
        $list.append($btn);
      });
      $body.append($list);
    } else if (ent.data && typeof ent.data.hullPercent !== "undefined") {
      const b = ent.data;
      const facCat = ((state.campaign && state.campaign.facilityCatalog) || []).find(fc => fc.type === b.buildingType);
      const isMineBldg = b.playerId === state.userId;
      const bStatus = String(b.status || "ACTIVE").toUpperCase();
      const ordersOpen = canBuildInSystem();
      const planetOrbit = (b.state && b.state.planet) ? b.state.planet : null;

      $body.append(`
        <div class="cp-detail-kv-grid">
          <div class="cp-detail-kv"><span>Status</span><strong>${escapeHtml(bStatus === "IN_BUILD" ? `Building (${b.turnsRemaining || 1}t)` : bStatus)}</strong></div>
          <div class="cp-detail-kv"><span>Hull Integrity</span><strong>${b.hullPercent}%</strong></div>
          <div class="cp-detail-kv"><span>Supply</span><strong>${b.inSupply ? "In Supply" : "Out of Supply"}</strong></div>
          <div class="cp-detail-kv"><span>FV Unit Class</span><strong>${escapeHtml(b.fvPhpclass || "—")}</strong></div>
          ${planetOrbit ? `<div class="cp-detail-kv" style="grid-column: span 2;"><span>Orbiting</span><strong>${escapeHtml(planetOrbit)}</strong></div>` : ""}
        </div>
      `);

      if (facCat && facCat.description) {
        $body.append(`<div class="cp-stance-box" style="margin-top:8px;"><div class="cp-stance-desc">${escapeHtml(facCat.description)}</div></div>`);
      }

      if (isMineBldg && ent.systemId) {
        const $bActions = $('<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:8px;"></div>');
        if (bStatus === "IN_BUILD" && ordersOpen) {
          $('<button type="button" class="cp-mini-btn">Cancel &amp; Refund</button>')
            .on("click", () => cancelFacilityBuild(b.id, b.name))
            .appendTo($bActions);
        } else if (bStatus === "ACTIVE") {
          if (b.buildingType === "shipyard") {
            $('<button type="button" class="cp-mini-btn cp-mini-btn--accent">Build Ships</button>')
              .on("click", () => openSystemManageModal(ent.systemId, "shipyard"))
              .appendTo($bActions);
          } else if (b.buildingType === "fleet_hq") {
            $('<button type="button" class="cp-mini-btn cp-mini-btn--accent">Fleet Manager</button>')
              .on("click", () => openFleetManager())
              .appendTo($bActions);
            $('<button type="button" class="cp-mini-btn">Economy Ledger</button>')
              .on("click", () => openEconomyLedger("overview"))
              .appendTo($bActions);
          }
          $('<button type="button" class="cp-mini-btn">Manage Facilities</button>')
            .on("click", () => openSystemManageModal(ent.systemId, "facilities"))
            .appendTo($bActions);
        }
        $('<button type="button" class="cp-mini-btn">&larr; System Details</button>')
          .on("click", () => {
            const sysObj = ((state.campaign && state.campaign.mapConfig && state.campaign.mapConfig.systems) || []).find(s => s.id === ent.systemId);
            if (sysObj) openSystemDetails(sysObj);
          })
          .appendTo($bActions);
        $body.append($bActions);
      }
    }

    if (ent.systemId) {
      const $openHex = $('<button type="button" class="cp-mini-btn cp-mini-btn--accent" style="width:100%;margin-top:8px;">Open System Hex Map</button>')
        .on("click", () => {
          selectSystem(ent.systemId, true);
          if (ent.hexCol && ent.hexRow) {
            state.selectedHex = { col: ent.hexCol, row: ent.hexRow };
            renderSystemHexMap();
          }
        });
      $body.append($openHex);
    }

    $("#cpDetailsPanel").removeAttr("hidden");
    renderMap();
    renderSystemHexMap();
  }

  function buildBuildingEntityForDetails(b, sys) {
    const bIcon = normalizeBuildingIconType(b.buildingType);
    const slot = getSlotByPlayerId(b.playerId);
    const col = getPlayerColor(b.playerId);
    return {
      key: `bldg:${b.id}`,
      iconType: bIcon,
      name: b.name,
      playerId: b.playerId,
      ownerName: slot ? (slot.username || "Commander") : "Commander",
      ownerRace: slot ? (slot.faction || sys.ownerRace || "Neutral") : (sys.ownerRace || "Neutral"),
      color: col,
      systemId: sys.id,
      systemName: sys.name,
      hexCol: b.hexCol || null,
      hexRow: b.hexRow || null,
      data: b
    };
  }

  function openSystemDetails(sys) {
    if (!sys || !state.campaign) return;
    state.selectedIconKey = null;
    state.activeDetailsFleetId = null;

    const visTier = typeof sys.visibilityTier === "number" ? sys.visibilityTier : 3;
    const mine = isMySystem(sys);
    const colLevel = sys.colonyLevel || (sys.isHomeworld ? "HOMEWORLD" : (sys.ownerPlayerId ? "COLONY" : "NONE"));
    const colLabelMap = { HOMEWORLD: "Homeworld", COLONY: "Colony", OUTPOST: "Outpost", NONE: "Unclaimed Star System" };
    const colLabel = visTier >= 1 ? (colLabelMap[colLevel] || colLevel) : "Unscanned System";
    const ownerColor = sys.ownerPlayerId
      ? getPlayerColor(sys.ownerPlayerId)
      : (sys.ownerRace ? getRaceColor(sys.ownerRace) : "#6ad4ff");
    const qLabel = sys.planetQualityLabel || "Standard";
    const qMult = typeof sys.planetQualityMultiplier === "number" ? sys.planetQualityMultiplier : 1.0;
    const netInc = typeof sys.netIncome === "number" ? sys.netIncome : 0;
    const netText = netInc > 0 ? `+${netInc}/t` : (netInc < 0 ? `${netInc}/t` : "0/t");
    const netCls = netInc > 0 ? "cp-ledger-pos" : (netInc < 0 ? "cp-ledger-neg" : "");

    $("#cpDetailsIcon").html(
      `<span class="cp-color-dot" style="width:12px;height:12px;background:${escapeHtml(ownerColor)};box-shadow:0 0 8px ${escapeHtml(ownerColor)};"></span>`
    );
    $("#cpDetailsKicker").text(colLabel);
    $("#cpDetailsTitle").text(sys.name);

    const $body = $("#cpDetailsBody").empty();

    if (visTier === 0) {
      $body.append(`
        <div class="cp-detail-kv-grid">
          <div class="cp-detail-kv"><span>Coordinates</span><strong>(${sys.x}, ${sys.y})</strong></div>
          <div class="cp-detail-kv"><span>Sensor Status</span><strong>Out of Range</strong></div>
        </div>
        <div class="cp-empty" style="margin-top:8px;">Move a fleet or build a Long Range Sensor Station closer to scan this system.</div>
      `);
      $("#cpDetailsPanel").removeAttr("hidden");
      return;
    }

    $body.append(`
      <div class="cp-detail-kv-grid">
        <div class="cp-detail-kv">
          <span>Owner</span>
          <strong><span class="cp-color-dot" style="background:${escapeHtml(ownerColor)};"></span>${escapeHtml(sys.ownerRace || "Neutral")}</strong>
        </div>
        <div class="cp-detail-kv"><span>Coordinates</span><strong>(${sys.x}, ${sys.y})</strong></div>
        <div class="cp-detail-kv"><span>Planet Quality</span><strong>${escapeHtml(qLabel)} (${qMult.toFixed(1)}&times;)</strong></div>
        <div class="cp-detail-kv"><span>Net Income</span><strong class="${netCls}">${escapeHtml(netText)}</strong></div>
        <div class="cp-detail-kv"><span>Planets</span><strong>${sys.planets || 0} (${sys.habitablePlanets || 0} Hab)</strong></div>
        <div class="cp-detail-kv"><span>Resources / Moons</span><strong>${sys.resources || 0} Res · ${sys.moons || 0} Moons</strong></div>
      </div>
    `);

    const ordersOpen = canBuildInSystem();
    const treasury = state.campaign.mySlot ? (state.campaign.mySlot.treasury || 0) : 0;
    const econRules = state.campaign.economyRules || { foundOutpostCost: 200, upgradeOutpostToColonyCost: 600 };

    // Quick colony tier actions (Found Outpost or Upgrade Outpost -> Colony)
    if (!mine && !sys.ownerPlayerId && visTier >= 2) {
      const fCost = econRules.foundOutpostCost || 200;
      const $claimWrap = $('<div style="margin-top:8px;"></div>');
      $('<button type="button" class="cp-mini-btn cp-mini-btn--accent" style="width:100%;"></button>')
        .text(`Found Outpost (${fCost} pts)`)
        .prop("disabled", !(ordersOpen && treasury >= fCost))
        .attr("title", !ordersOpen ? "Available during 3. Orders phase" : (treasury < fCost ? "Insufficient treasury" : `Claim ${sys.name} as an Outpost`))
        .on("click", () => foundOutpostAtSystem(sys))
        .appendTo($claimWrap);
      $body.append($claimWrap);
    } else if (mine && colLevel === "OUTPOST") {
      const uCost = econRules.upgradeOutpostToColonyCost || 600;
      const $upgWrap = $('<div style="margin-top:8px;"></div>');
      $('<button type="button" class="cp-mini-btn cp-mini-btn--accent" style="width:100%;"></button>')
        .text(`Upgrade Outpost → Colony (${uCost} pts)`)
        .prop("disabled", !(ordersOpen && treasury >= uCost))
        .attr("title", !ordersOpen ? "Available during 3. Orders phase" : (treasury < uCost ? "Insufficient treasury" : `Upgrade ${sys.name} to a full Colony`))
        .on("click", () => upgradeColonyAtSystem(sys))
        .appendTo($upgWrap);
      $body.append($upgWrap);
    }

    // All Buildings & Facilities in this system (clickable & interactive)
    const sysBldgs = (state.campaign.buildings || []).filter(b => b.systemId === sys.id);
    $body.append(`<div class="cp-detail-section-title" style="margin-top:10px;">Buildings &amp; Facilities (${sysBldgs.length})</div>`);
    if (sysBldgs.length === 0) {
      $body.append('<div class="cp-empty">No facilities built in this system yet.</div>');
    } else {
      const $bList = $('<div class="cp-detail-list"></div>');
      sysBldgs.forEach(b => {
        const bEnt = buildBuildingEntityForDetails(b, sys);
        const bLabel = (ICON_META[bEnt.iconType] && ICON_META[bEnt.iconType].label) || b.buildingType;
        const statusStr = String(b.status || "ACTIVE").toUpperCase() === "IN_BUILD"
          ? `Building (${b.turnsRemaining || 1}t)`
          : `${b.hullPercent || 100}% Hull`;
        const $card = $('<button type="button" class="cp-detail-card"></button>')
          .on("click", () => openObjectDetails(bEnt));
        $card.append(
          `<div class="cp-detail-card-left">${getIconSvg(bEnt.iconType, bEnt.color, 18)}<div><strong>${escapeHtml(b.name)}</strong><small>${escapeHtml(bLabel)} · ${escapeHtml(statusStr)}</small></div></div>`,
          '<span class="cp-mini-btn">Open</span>'
        );
        $bList.append($card);
      });
      $body.append($bList);
    }

    // Fleets currently in this system (clickable)
    const sysFleets = (state.campaign.fleets || []).filter(f => f.systemId === sys.id && (f.ships || []).length > 0);
    if (sysFleets.length > 0) {
      $body.append(`<div class="cp-detail-section-title" style="margin-top:10px;">Fleets Present (${sysFleets.length})</div>`);
      const $fList = $('<div class="cp-detail-list"></div>');
      sysFleets.forEach(f => {
        const fColor = getPlayerColor(f.playerId);
        const fSlot = getSlotByPlayerId(f.playerId);
        const fPts = (f.ships || []).reduce((acc, sh) => acc + (Number(sh.pointCost) || 0), 0);
        const fEnt = {
          key: `fleet:${f.id}`,
          iconType: classifyFleetIconType(f),
          name: f.name,
          playerId: f.playerId,
          ownerName: fSlot ? (fSlot.username || "Commander") : "Unknown",
          ownerRace: fSlot ? (fSlot.faction || "Unknown") : "Unknown",
          color: fColor,
          systemId: sys.id,
          systemName: sys.name,
          hexCol: f.hexCol || null,
          hexRow: f.hexRow || null,
          data: f
        };
        const $card = $('<button type="button" class="cp-detail-card"></button>')
          .on("click", () => openObjectDetails(fEnt));
        $card.append(
          `<div class="cp-detail-card-left">${getIconSvg(fEnt.iconType, fColor, 18)}<div><strong>${escapeHtml(f.name)}</strong><small>${(f.ships || []).length} ships · ${fPts.toLocaleString()} pts</small></div></div>`,
          '<span class="cp-mini-btn">Inspect</span>'
        );
        $fList.append($card);
      });
      $body.append($fList);
    }

    // Bottom System Management & Hex View buttons (equal-size 2-column grid)
    const $sysActions = $('<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:10px;"></div>');
    $('<button type="button" class="cp-mini-btn cp-mini-btn--accent" style="width:100%;">System Hex Map</button>')
      .on("click", () => openSystemHexWindow())
      .appendTo($sysActions);
    if (mine) {
      const hasYard = sysBldgs.some(b => b.playerId === state.userId && b.buildingType === "shipyard" && (b.status || "ACTIVE") === "ACTIVE");
      $('<button type="button" class="cp-mini-btn" style="width:100%;">Manage System</button>')
        .on("click", () => openSystemManageModal(sys.id, "overview"))
        .appendTo($sysActions);
      if (hasYard) {
        $('<button type="button" class="cp-mini-btn" style="width:100%;">Build Ships</button>')
          .on("click", () => openSystemManageModal(sys.id, "shipyard"))
          .appendTo($sysActions);
      }
      $('<button type="button" class="cp-mini-btn" style="width:100%;">Build Facilities</button>')
        .on("click", () => openSystemManageModal(sys.id, "facilities"))
        .appendTo($sysActions);
    }
    $body.append($sysActions);

    $("#cpDetailsPanel").removeAttr("hidden");
  }

  function openHexDetails(sys, col, row) {
    const code = formatHexCode(col, row);
    const objs = state.hexObjectsByKey.get(code) || [];

    // If exactly 1 tactical icon (non-star/planet) is in this hex, open its dedicated detail view
    const tactical = objs.filter(o => o.iconType !== "star" && o.iconType !== "planet" && o.iconType !== "asteroid_belt");
    if (objs.length === 1 && tactical.length === 1) {
      openObjectDetails(tactical[0]);
      return;
    }

    state.selectedIconKey = null;
    const ownerColor = sys.ownerRace ? getRaceColor(sys.ownerRace) : "#6ad4ff";
    $("#cpDetailsIcon").html(`<span style="font-family:var(--fv-mono);font-size:10px;font-weight:700;color:#6ad4ff;">${code}</span>`);
    $("#cpDetailsKicker").text(`${sys.name} · System Hex`);
    $("#cpDetailsTitle").text(`Hex ${code}`);

    const $body = $("#cpDetailsBody").empty();
    $body.append(`
      <div class="cp-detail-kv-grid">
        <div class="cp-detail-kv"><span>Hex Coordinate</span><strong>${code} (Col ${col}, Row ${row})</strong></div>
        <div class="cp-detail-kv"><span>Objects Here</span><strong>${objs.length}</strong></div>
      </div>
    `);

    if (objs.length === 0) {
      $body.append('<div class="cp-empty">Open space hex. No fleets, stations, or bodies currently positioned here.</div>');
    } else {
      $body.append('<div class="cp-detail-section-title">Contents in Hex ' + code + '</div>');
      const $list = $('<div class="cp-detail-list"></div>');
      objs.forEach(o => {
        const label = (ICON_META[o.iconType] && ICON_META[o.iconType].label) || (o.iconType === "star" ? "Star" : (o.iconType === "planet" ? "Planet" : "Asteroid Belt"));
        const $card = $('<button type="button" class="cp-detail-card"></button>').on("click", () => {
          if (ICON_META[o.iconType]) {
            openObjectDetails(o);
          }
        });
        $card.append(
          `<div class="cp-detail-card-left">${getIconSvg(o.iconType, o.color || ownerColor, 18)}<div><strong>${escapeHtml(o.name)}</strong><small>${escapeHtml(label)} · ${escapeHtml(o.ownerName || "Neutral")}</small></div></div>`,
          ICON_META[o.iconType] ? '<span class="cp-mini-btn">Inspect</span>' : ''
        );
        $list.append($card);
      });
      $body.append($list);
    }

    $("#cpDetailsPanel").removeAttr("hidden");
  }

  function focusSystemOnMap(sys, openHexTab) {
    if (!sys || !state.campaign) return;
    const canvas = document.getElementById("cpMapCanvas");
    const cfg = state.campaign.mapConfig;
    state.zoom = Math.max(state.zoom, 1.5);
    $("#cpZoomReset").text(`${Math.round(state.zoom * 100)}%`);

    state.panX = 0;
    state.panY = 0;
    const geom = getGeometry(canvas, cfg);
    const sx = geom.originX + sys.x * geom.scaleX;
    const sy = geom.originY + sys.y * geom.scaleY;
    const viewW = canvas.clientWidth || window.innerWidth;
    const viewH = canvas.clientHeight || window.innerHeight;
    state.panX = viewW / 2 - sx;
    state.panY = viewH / 2 - sy;

    selectSystem(sys.id, openHexTab !== false);
    renderMap();
  }

  function selectSystem(sysId, openHexTab) {
    if (state.selectedSystemId !== sysId) {
      $("#cpSysPlanetPanel").attr("hidden", true);
    }
    state.selectedSystemId = sysId;
    state.selectedHex = null;
    renderOutliner();
    renderMap();

    const $bar = $("#cpSystemInfoBar");
    if (!sysId || !state.campaign) {
      $bar.attr("hidden", true);
      $("#btnHexManageSystem").attr("hidden", true);
      renderSystemHexMap();
      return;
    }

    const sys = (state.campaign.mapConfig.systems || []).find(s => s.id === sysId);
    if (!sys) {
      $bar.attr("hidden", true);
      $("#btnHexManageSystem").attr("hidden", true);
      renderSystemHexMap();
      return;
    }

    if (isMySystem(sys)) {
      $("#btnHexManageSystem").removeAttr("hidden");
    } else {
      $("#btnHexManageSystem").attr("hidden", true);
    }

    const visTier = typeof sys.visibilityTier === "number" ? sys.visibilityTier : 3;
    const yards = (state.campaign.buildings || []).filter(b => b.systemId === sys.id && b.buildingType === "shipyard");
    const sensors = (state.campaign.buildings || []).filter(b => b.systemId === sys.id && b.buildingType === "sensor_station");
    const yardText = yards.length > 0 ? ` · ${yards.length} Starship Yard` : "";
    const sensorText = sensors.length > 0 ? ` · Sensor 3u` : (isMySystem(sys) ? ` · Sensor 1u` : "");

    $("#cpInfoName").text(sys.name);
    $("#cpInfoOwner").text(visTier >= 1 ? (sys.ownerRace || "Neutral") : "Unscanned");
    $("#cpInfoStats").text(
      visTier === 0
        ? `(${sys.x}, ${sys.y}) · Out of Sensor Range`
        : (visTier === 1
          ? `(${sys.x}, ${sys.y}) · Long-Range Scan · ${sys.planets} Planets`
          : `(${sys.x}, ${sys.y}) · ${sys.planets} Planets · ${sys.habitablePlanets} Habitable · ${sys.resources} Res · ${sys.moons} Moons${yardText}${sensorText}`)
    );
    $bar.removeAttr("hidden");
    openSystemDetails(sys);

    if (openHexTab !== false) {
      openSystemHexWindow();
    } else {
      renderSystemHexMap();
    }
  }

  function renderOutliner() {
    if (!state.campaign) return;
    const systems = state.campaign.mapConfig.systems || [];
    const myFaction = state.campaign.mySlot ? state.campaign.mySlot.faction : null;
    const owned = myFaction ? systems.filter(s => s.ownerRace === myFaction) : [];
    const myBuildings = (state.campaign.buildings || []).filter(b => b.playerId === state.userId);
    const shipyardSysIds = new Set(myBuildings.filter(b => b.buildingType === "shipyard").map(b => b.systemId));

    $("#cpOutlinerCount").text(owned.length);
    const $list = $("#cpOutlinerList").empty();

    if (owned.length === 0) {
      $list.append('<div class="cp-empty">You do not own any star systems yet.</div>');
    } else {
      const myColor = getPlayerColor(state.userId);
      const allMyUnassigned = (state.campaign.unassignedShips || []).filter(s => s.playerId === state.userId);
      const locationPinSvg = '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true" style="display:block;"><path d="M8 1.5C5.2 1.5 3 3.7 3 6.5c0 3.6 5 8 5 8s5-4.4 5-8c0-2.8-2.2-5-5-5zm0 6.8a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6z" fill="currentColor"/></svg>';
      owned.forEach(sys => {
        const isExpanded = state.expandedOutlinerSystems.has(sys.id);
        const sysBldgs = myBuildings.filter(b => b.systemId === sys.id);
        const activeYards = sysBldgs.filter(b => b.buildingType === "shipyard" && (b.status || "ACTIVE") === "ACTIVE");
        const inBuildShips = allMyUnassigned.filter(s => s.status === "IN_BUILD" && s.systemId === sys.id);
        const inBuildBldgs = sysBldgs.filter(b => b.status === "IN_BUILD");
        const queueCount = inBuildShips.length + inBuildBldgs.length;

        const $item = $('<div class="cp-outliner-item" style="cursor:pointer;"></div>')
          .toggleClass("is-selected", state.selectedSystemId === sys.id)
          .attr("title", "Click to focus & select system")
          .on("click", () => focusSystemOnMap(sys, false));

        const $locBtn = $('<button type="button" class="cp-mini-btn" style="padding:3px 5px;display:inline-flex;align-items:center;justify-content:center;" title="Open in System View"></button>')
          .html(locationPinSvg)
          .on("click", function (ev) {
            ev.stopPropagation();
            focusSystemOnMap(sys, true);
          });

        const $expandBtn = $('<button type="button" class="cp-mini-btn" style="padding:1px 5px;font-size:10px;line-height:1.2;" title="Expand/Collapse System"></button>')
          .text(isExpanded ? "▴" : "▾")
          .on("click", function (ev) {
            ev.stopPropagation();
            if (state.expandedOutlinerSystems.has(sys.id)) {
              state.expandedOutlinerSystems.delete(sys.id);
            } else {
              state.expandedOutlinerSystems.add(sys.id);
            }
            renderOutliner();
          });

        const $top = $('<div class="cp-outliner-item-top"></div>');
        $top.append($('<span class="cp-outliner-name"></span>').text(sys.name));
        const $badges = $('<div style="display:flex;align-items:center;gap:4px;flex:0 0 auto;"></div>');
        if (shipyardSysIds.has(sys.id)) {
          $badges.append('<span class="cp-yard-badge" title="Starship Yard">YARD</span>');
        }
        if (queueCount > 0) {
          $badges.append($('<span class="cp-count" title="Active Build Queue"></span>').text(`+${queueCount}`));
        }
        if (sys.isHomeworld) {
          $badges.append('<span class="cp-home-badge">HOME</span>');
        }
        $badges.append($locBtn, $expandBtn);
        $top.append($badges);

        const $meta = $('<div class="cp-outliner-meta"></div>').text(
          `(${sys.x}, ${sys.y}) · ${sys.habitablePlanets}/${sys.planets} Hab · ${sys.resources} Res`
        );
        $item.append($top, $meta);

        if (isExpanded) {
          const $det = $('<div class="cp-outliner-sys-details"></div>').on("click", ev => ev.stopPropagation());
          if (sysBldgs.length > 0) {
            sysBldgs.forEach(b => {
              const bIcon = normalizeBuildingIconType(b.buildingType);
              const statusTxt = b.status === "IN_BUILD"
                ? `Building (${b.turnsRemaining || 1}t)`
                : `${b.hullPercent || 100}%`;
              const $bRow = $('<div class="cp-ship-mini-row" style="cursor:pointer;" title="Click to inspect & interact with building"></div>')
                .on("click", ev => {
                  ev.stopPropagation();
                  selectSystem(sys.id, false);
                  openObjectDetails(buildBuildingEntityForDetails(b, sys));
                })
                .append(
                  $('<span style="display:inline-flex;align-items:center;gap:4px;min-width:0;"></span>')
                    .html(`${getIconSvg(bIcon, myColor, 12)}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(b.name)}</span>`),
                  $('<span class="cp-outliner-meta" style="margin:0;flex:0 0 auto;"></span>').text(statusTxt)
                );
              $det.append($bRow);
            });
          } else {
            $det.append('<div class="cp-outliner-meta">No facilities built yet.</div>');
          }

          if (inBuildShips.length > 0) {
            inBuildShips.forEach(sh => {
              $det.append(
                $('<div class="cp-ship-mini-row"></div>').append(
                  $('<span></span>').text(`⚒ ${sh.shipClass}`),
                  $('<span class="cp-outliner-meta" style="margin:0;"></span>').text(`${sh.turnsRemaining || 1}t left`)
                )
              );
            });
          }

          const $actions = $('<div class="cp-outliner-sys-actions"></div>');
          $('<button type="button" class="cp-mini-btn cp-mini-btn--accent">Manage</button>')
            .on("click", () => openSystemManageModal(sys.id, "overview"))
            .appendTo($actions);
          if (activeYards.length > 0) {
            $('<button type="button" class="cp-mini-btn">Build Ships</button>')
              .on("click", () => openSystemManageModal(sys.id, "shipyard"))
              .appendTo($actions);
          }
          $('<button type="button" class="cp-mini-btn">Facilities</button>')
            .on("click", () => openSystemManageModal(sys.id, "facilities"))
            .appendTo($actions);
          $('<button type="button" class="cp-mini-btn">System View</button>')
            .on("click", () => selectSystem(sys.id, true))
            .appendTo($actions);

          $det.append($actions);
          $item.append($det);
        }

        $list.append($item);
      });
    }

    // Fleets & Individual Ships (including Un-deployed Reserve)
    const myFleets = (state.campaign.fleets || []).filter(f => f.playerId === state.userId && (f.ships || []).length > 0);
    const myReserve = (state.campaign.unassignedShips || []).filter(s => s.playerId === state.userId);
    let totalShips = myReserve.length;
    const $fleets = $("#cpOutlinerFleets").empty();
    const sysById = new Map(systems.map(s => [s.id, s]));

    if (myReserve.length > 0) {
      const $resCard = $('<div class="cp-outliner-item" style="cursor:default; border-color:#c99a49;"></div>');
      $resCard.append(
        $('<div class="cp-outliner-item-top"></div>').append(
          $('<span class="cp-outliner-name"></span>').text("Un-deployed Reserve"),
          $('<span class="cp-count"></span>').text(`${myReserve.length} ships`)
        ),
        $('<div class="cp-outliner-meta"></div>').text("Awaiting deployment")
      );
      const $rList = $('<div style="display:flex;flex-direction:column;gap:3px;margin-top:5px;"></div>');
      myReserve.forEach(sh => {
        $rList.append(
          $('<div class="cp-ship-mini-row"></div>').append(
            $('<span></span>').text(`${sh.name} (${sh.shipClass})`),
            $('<span class="cp-outliner-meta" style="margin:0;"></span>').text(`${sh.pointCost} pts · ${sh.status}`)
          )
        );
      });
      $resCard.append($rList);
      $fleets.append($resCard);
    }

    if (myFleets.length === 0 && myReserve.length === 0) {
      $fleets.append('<div class="cp-empty">No ships yet.</div>');
    } else {
      const fleetLocPinSvg = '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true" style="display:block;"><path d="M8 1.5C5.2 1.5 3 3.7 3 6.5c0 3.6 5 8 5 8s5-4.4 5-8c0-2.8-2.2-5-5-5zm0 6.8a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6z" fill="currentColor"/></svg>';
      myFleets.forEach(fl => {
        const ships = fl.ships || [];
        totalShips += ships.length;
        const loc = sysById.get(fl.systemId);
        const iconType = classifyFleetIconType(fl);
        const col = getPlayerColor(fl.playerId);
        const slot = getSlotByPlayerId(fl.playerId);
        const hexLabel = formatHexCode(fl.hexCol || 8, fl.hexRow || 6);
        const isExpanded = state.expandedOutlinerFleets.has(fl.id);

        const fleetEnt = {
          key: `fleet:${fl.id}`,
          iconType,
          name: fl.name,
          color: col,
          systemId: fl.systemId,
          systemName: loc ? loc.name : "Unknown",
          playerId: fl.playerId,
          ownerName: slot ? (slot.username || "Commander") : "Unknown",
          ownerRace: slot ? (slot.faction || "") : "",
          hexCol: fl.hexCol || 8,
          hexRow: fl.hexRow || 6,
          data: fl
        };

        const $card = $('<div class="cp-outliner-item" style="cursor:pointer;"></div>')
          .toggleClass("is-selected", state.selectedIconKey === fleetEnt.key)
          .attr("title", "Click to select fleet")
          .on("click", () => {
            openObjectDetails(fleetEnt);
            renderOutliner();
          });

        const $locBtn = $('<button type="button" class="cp-mini-btn" style="padding:3px 5px;display:inline-flex;align-items:center;justify-content:center;" title="Open Fleet Location in System View"></button>')
          .html(fleetLocPinSvg)
          .on("click", function (ev) {
            ev.stopPropagation();
            if (loc) selectSystem(loc.id, true);
            openObjectDetails(fleetEnt);
          });

        const $expandBtn = $('<button type="button" class="cp-mini-btn" style="padding:1px 5px;font-size:10px;line-height:1.2;" title="Expand/Collapse Ships"></button>')
          .text(isExpanded ? "▴" : "▾")
          .on("click", function (ev) {
            ev.stopPropagation();
            if (state.expandedOutlinerFleets.has(fl.id)) {
              state.expandedOutlinerFleets.delete(fl.id);
            } else {
              state.expandedOutlinerFleets.add(fl.id);
            }
            renderOutliner();
          });

        $card.append(
          $('<div class="cp-outliner-item-top"></div>').append(
            $('<span class="cp-outliner-name" style="display:inline-flex;align-items:center;gap:5px;min-width:0;"></span>')
              .html(`${getIconSvg(iconType, col, 14)}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(fl.name)}</span>`),
            $('<div style="display:inline-flex;align-items:center;gap:4px;flex:0 0 auto;"></div>').append(
              $(makeStanceBadgeHtml(fl.stance)),
              $('<span class="cp-count"></span>').text(`${ships.length}`),
              $locBtn,
              $expandBtn
            )
          )
        );

        if (isExpanded) {
          $card.append(
            $('<div class="cp-outliner-meta"></div>').text(`At: ${loc ? loc.name : "Unknown"} · Hex ${hexLabel} · ${fl.status || "ACTIVE"}`)
          );
          if (ships.length > 0) {
            const $sList = $('<div style="display:flex;flex-direction:column;gap:3px;margin-top:5px;"></div>');
            ships.forEach(sh => {
              $sList.append(
                $('<div class="cp-ship-mini-row"></div>').append(
                  $('<span></span>').text(`${sh.name} (${sh.shipClass})`),
                  $('<span class="cp-outliner-meta" style="margin:0;"></span>').text(`${sh.hullPercent}% · ${sh.status}`)
                )
              );
            });
            $card.append($sList);
          }
        }
        $fleets.append($card);
      });
    }
    $("#cpFleetShipCount").text(totalShips);
  }

  // ── Initial Fleet Builder (campaign_initial) ───────────────────────────────
  function showInitialStatus(msg) {
    if (!msg) {
      $("#cpInitialStatus").attr("hidden", true).empty();
      return;
    }
    $("#cpInitialStatus").text(msg).removeAttr("hidden");
  }

  function flattenFactionShips(rawData) {
    const list = [];
    if (!rawData || typeof rawData !== "object") return list;
    Object.keys(rawData).forEach(cat => {
      const arr = rawData[cat];
      if (!Array.isArray(arr)) return;
      arr.forEach(s => {
        if (!s || !s.phpclass) return;
        const cost = parseInt(s.pointCost, 10) || 0;
        if (cost <= 0) return;
        list.push({
          category: cat,
          phpclass: s.phpclass,
          shipClass: s.shipClass || s.phpclass,
          pointCost: cost,
          isd: s.isd || "",
          imagePath: s.imagePath || ""
        });
      });
    });
    list.sort((a, b) => a.pointCost - b.pointCost || a.shipClass.localeCompare(b.shipClass));
    return list;
  }

  function loadFactionShipCatalog(faction) {
    if (!faction) return;
    if (state.factionShipsLoadedFor === faction && state.factionShips.length > 0) {
      renderShipCatalog();
      if (!$("#cpSystemManageModal").is("[hidden]")) renderSystemManageModal();
      return;
    }
    $("#cpCatalogFaction").text(faction);
    $("#cpShipCatalog").html('<div class="cp-empty">Loading ' + faction + ' ships from Fiery Void&hellip;</div>');

    $.ajax({
      url: "gamelobbyloader.php",
      method: "POST",
      contentType: "application/json; charset=utf-8",
      data: JSON.stringify({ faction })
    })
      .done(data => {
        state.factionShips = flattenFactionShips(data);
        state.factionShipsLoadedFor = faction;
        const cats = Array.from(new Set(state.factionShips.map(s => s.category))).sort();
        const $catSel = $("#cpShipCategory").empty().append('<option value="">All Categories</option>');
        cats.forEach(c => $catSel.append($("<option></option>").val(c).text(c)));
        renderShipCatalog();
        if (!$("#cpSystemManageModal").is("[hidden]")) renderSystemManageModal();
      })
      .fail(() => {
        $("#cpShipCatalog").html('<div class="cp-empty">Failed to load ship list for ' + faction + '.</div>');
      });
  }

  function renderShipCatalog() {
    const $el = $("#cpShipCatalog").empty();
    const q = ($("#cpShipSearch").val() || "").trim().toLowerCase();
    const cat = $("#cpShipCategory").val() || "";
    const treasury = state.campaign && state.campaign.mySlot ? state.campaign.mySlot.treasury : 0;

    const filtered = state.factionShips.filter(s => {
      if (cat && s.category !== cat) return false;
      if (q && !s.shipClass.toLowerCase().includes(q) && !s.category.toLowerCase().includes(q)) return false;
      return true;
    });

    if (filtered.length === 0) {
      $el.append('<div class="cp-empty">No matching ships found.</div>');
      return;
    }

    filtered.forEach(sh => {
      const canAfford = treasury >= sh.pointCost;
      const $row = $('<div class="cp-ship-row"></div>');
      const $info = $('<div class="cp-ship-info"></div>').append(
        $("<strong></strong>").text(sh.shipClass),
        $("<span></span>").text(`${sh.category} · ${sh.pointCost} pts${sh.isd ? " · ISD " + sh.isd : ""}`)
      );
      const $btn = $('<button type="button" class="cp-mini-btn cp-mini-btn--accent">+ Add</button>')
        .prop("disabled", !canAfford)
        .on("click", () => addInitialShip(sh));
      $row.append($info, $btn);
      $el.append($row);
    });
  }

  function addInitialShip(sh) {
    showInitialStatus("");
    const myShips = getMyShips();
    const sameClassCount = myShips.filter(s => s.phpclass === sh.phpclass).length;
    const shipName = `${sh.shipClass} #${sameClassCount + 1}`;

    $.ajax({
      url: "campaignApi.php",
      method: "POST",
      contentType: "application/json; charset=utf-8",
      data: JSON.stringify({
        action: "add_initial_ship",
        campaignId: state.campaignId,
        ship: {
          phpclass: sh.phpclass,
          shipClass: sh.shipClass,
          name: shipName,
          pointCost: sh.pointCost,
          imagePath: sh.imagePath,
          isd: sh.isd,
          category: sh.category
        }
      })
    })
      .done(() => loadCampaign())
      .fail(xhr => {
        const msg = (xhr.responseJSON && xhr.responseJSON.error) ? xhr.responseJSON.error : "Could not add ship.";
        showInitialStatus(msg);
      });
  }

  function removeInitialShip(shipId) {
    showInitialStatus("");
    $.ajax({
      url: "campaignApi.php",
      method: "POST",
      contentType: "application/json; charset=utf-8",
      data: JSON.stringify({
        action: "remove_initial_ship",
        campaignId: state.campaignId,
        shipId
      })
    })
      .done(() => loadCampaign())
      .fail(xhr => {
        const msg = (xhr.responseJSON && xhr.responseJSON.error) ? xhr.responseJSON.error : "Could not remove ship.";
        showInitialStatus(msg);
      });
  }

  function getMyShips() {
    if (!state.campaign) return [];
    const ships = [];
    (state.campaign.fleets || []).forEach(f => {
      if (f.playerId === state.userId) {
        (f.ships || []).forEach(s => ships.push(s));
      }
    });
    (state.campaign.unassignedShips || []).forEach(s => {
      if (s.playerId === state.userId) ships.push(s);
    });
    return ships;
  }

  function renderDeployPanel() {
    if (!state.campaign) return;
    const isDeploy = state.campaign.phase === "campaign_deploy";
    if (!isDeploy) {
      $("#cpDeployPanel").attr("hidden", true);
      return;
    }

    if (state.phaseActionClosed) {
      $("#cpDeployPanel").attr("hidden", true);
    } else {
      $("#cpDeployPanel").removeAttr("hidden");
    }
    $("#cpDeployStatus").attr("hidden", true).empty();

    const turn = state.campaign.currentTurn || 1;
    const isPhaseLocked = !!(state.campaign.mySlot && state.campaign.mySlot.isReady);
    const systems = state.campaign.mapConfig.systems || [];
    const myFaction = state.campaign.mySlot ? state.campaign.mySlot.faction : null;
    const myOwnedSystems = myFaction ? systems.filter(s => s.ownerRace === myFaction) : [];
    const myBuildings = (state.campaign.buildings || []).filter(b => b.playerId === state.userId);
    const shipyardSysIds = new Set(myBuildings.filter(b => b.buildingType === "shipyard").map(b => b.systemId));
    const myFleets = (state.campaign.fleets || []).filter(f => f.playerId === state.userId && (f.ships || []).length > 0);

    const eligibleSystems = turn <= 1
      ? myOwnedSystems
      : myOwnedSystems.filter(s => shipyardSysIds.has(s.id));

    $("#cpDeployHelp").text(
      isPhaseLocked
        ? "Deployment locked — you clicked End Deploy Phase. Click End Deploy Phase ✓ (Undo) in the top bar if you need to change or undo deployments."
        : (turn <= 1
          ? "Turn 1 Deployment: deploy each initial ship to any of your home cluster systems into an existing fleet or a new fleet. You can Undo any deployment until you click End Deploy Phase."
          : "Deploy newly built ships at your Starship Yards into an existing fleet or a new fleet. You can Undo deployments until you click End Deploy Phase.")
    );

    const allMyShips = getMyShips();
    const undeployed = allMyShips.filter(s => s.status === "BUILT");
    $("#cpDeployCountBadge").text(`${undeployed.length} Un-deployed`);

    const $list = $("#cpDeployList").empty();
    const deployableShips = turn <= 1
      ? allMyShips
      : allMyShips.filter(s => s.status === "BUILT" || (s.status === "DEPLOYED" && shipyardSysIds.has(s.systemId)));

    if (deployableShips.length === 0) {
      $list.append('<div class="cp-empty">No ships waiting to deploy. Click End Deploy Phase when ready.</div>');
      return;
    }

    deployableShips.forEach(sh => {
      const $row = $('<div class="cp-deploy-row"></div>');
      const curFleet = sh.fleetId ? myFleets.find(f => f.id === sh.fleetId) : null;
      const statusText = curFleet
        ? `${sh.shipClass} · ${sh.pointCost} pts · In ${curFleet.name}`
        : `${sh.shipClass} · ${sh.pointCost} pts · UN-DEPLOYED`;
      const $info = $('<div class="cp-ship-info" style="min-width:170px;"></div>').append(
        $("<strong></strong>").text(sh.name),
        $("<span></span>").text(statusText)
      );

      const $ctrls = $('<div class="cp-deploy-controls"></div>');
      const $sysSel = $('<select class="cp-input" style="width:175px;flex:0 1 175px;" title="Target System"></select>').prop("disabled", isPhaseLocked);
      eligibleSystems.forEach(sys => {
        $sysSel.append($("<option></option>").val(sys.id).text(sys.name));
      });
      if (sh.systemId && eligibleSystems.some(s => s.id === sh.systemId)) {
        $sysSel.val(sh.systemId);
      }

      const $fleetSel = $('<select class="cp-input" style="min-width:230px;flex:1 1 230px;" title="Target Fleet or New Fleet"></select>').prop("disabled", isPhaseLocked);
      const $newNameInp = $('<input type="text" class="cp-input" style="width:155px;flex:0 1 155px;" placeholder="New fleet name" maxlength="60">').prop("disabled", isPhaseLocked);

      function populateFleetOptions() {
        const chosenSysId = parseInt($sysSel.val(), 10);
        const fleetsHere = myFleets.filter(f => f.systemId === chosenSysId);
        $fleetSel.empty();
        fleetsHere.forEach(f => {
          const hexCode = formatHexCode(f.hexCol || 8, f.hexRow || 6);
          $fleetSel.append(
            $("<option></option>").val(f.id).text(`${f.name} (${f.ships.length} · ${hexCode})`)
          );
        });
        $fleetSel.append('<option value="new">+ Create New Fleet…</option>');

        if (sh.fleetId && fleetsHere.some(f => f.id === sh.fleetId)) {
          $fleetSel.val(String(sh.fleetId));
        } else if (fleetsHere.length > 0) {
          $fleetSel.val(String(fleetsHere[0].id));
        } else {
          $fleetSel.val("new");
        }
        toggleNewFleetInput();
      }

      function toggleNewFleetInput() {
        if ($fleetSel.val() === "new") {
          $newNameInp.show();
        } else {
          $newNameInp.hide();
        }
      }

      $sysSel.on("change", populateFleetOptions);
      $fleetSel.on("change", toggleNewFleetInput);
      populateFleetOptions();

      const $btn = $('<button type="button" class="cp-mini-btn cp-mini-btn--accent"></button>')
        .prop("disabled", isPhaseLocked)
        .text(sh.status === "DEPLOYED" ? "Assign" : "Deploy")
        .on("click", () => {
          const targetSysId = parseInt($sysSel.val(), 10);
          if (!targetSysId) return;
          const fleetVal = $fleetSel.val();
          const fleetId = fleetVal === "new" ? null : parseInt(fleetVal, 10);
          const newFleetName = fleetVal === "new" ? ($newNameInp.val() || "").trim() : "";

          $.ajax({
            url: "campaignApi.php",
            method: "POST",
            contentType: "application/json; charset=utf-8",
            data: JSON.stringify({
              action: "deploy_ship",
              campaignId: state.campaignId,
              shipId: sh.id,
              systemId: targetSysId,
              fleetId,
              newFleetName
            })
          })
            .done(() => loadCampaign(false))
            .fail(xhr => {
              const msg = (xhr.responseJSON && xhr.responseJSON.error) ? xhr.responseJSON.error : "Could not deploy ship.";
              $("#cpDeployStatus").text(msg).removeAttr("hidden");
            });
        });

      $ctrls.append($sysSel, $fleetSel, $newNameInp, $btn);

      if (sh.status === "DEPLOYED") {
        const $undoBtn = $('<button type="button" class="cp-mini-btn cp-mini-btn--danger" title="Return ship to un-deployed reserve">Undo</button>')
          .prop("disabled", isPhaseLocked)
          .on("click", () => {
            $.ajax({
              url: "campaignApi.php",
              method: "POST",
              contentType: "application/json; charset=utf-8",
              data: JSON.stringify({
                action: "undeploy_ship",
                campaignId: state.campaignId,
                shipId: sh.id
              })
            })
              .done(() => loadCampaign(false))
              .fail(xhr => {
                const msg = (xhr.responseJSON && xhr.responseJSON.error) ? xhr.responseJSON.error : "Could not undo deployment.";
                $("#cpDeployStatus").text(msg).removeAttr("hidden");
              });
          });
        $ctrls.append($undoBtn);
      }

      $row.append($info, $ctrls);
      $list.append($row);
    });
  }

  // ── Fleet Manager Modal (Group Ships in Same Hex, Inspect Fleet/Ships) ─────
  function openFleetScsInspector(fleetId, fleetName) {
    if (!state.campaignId || !fleetId) return;
    const url = `campaignFleetInspect.php?campaignId=${encodeURIComponent(state.campaignId)}&fleetId=${encodeURIComponent(fleetId)}&embedded=1`;
    closeFleetManager();
    $("#cpFleetInspectTitle").text(fleetName ? `Fleet Details: ${fleetName}` : "Fleet Details");
    $("#cpFleetInspectFrame").attr("src", url);
    const $win = $("#cpFleetInspectWindow").removeAttr("hidden");
    const winEl = $win[0];
    if (winEl) {
      winEl.style.zIndex = "44";
    }
  }

  function closeFleetScsInspector() {
    $("#cpFleetInspectWindow").attr("hidden", true);
    $("#cpFleetInspectFrame").attr("src", "about:blank");
  }

  function showFmStatus(msg) {
    if (!msg) {
      $("#cpFmStatus").attr("hidden", true).empty();
      return;
    }
    $("#cpFmStatus").text(msg).removeAttr("hidden");
  }

  function openFleetManager() {
    showFmStatus("");
    renderFleetManager();
    $("#cpFleetManagerModal").removeAttr("hidden");
  }

  function closeFleetManager() {
    $("#cpFleetManagerModal").attr("hidden", true);
  }

  function renderFleetManager() {
    if (!state.campaign) return;
    const $body = $("#cpFmBody").empty();
    const systems = state.campaign.mapConfig.systems || [];
    const sysById = new Map(systems.map(s => [s.id, s]));
    const myFleets = (state.campaign.fleets || []).filter(f => f.playerId === state.userId && (f.ships || []).length > 0);
    const fleetById = new Map(myFleets.map(f => [f.id, f]));
    const myReserve = (state.campaign.unassignedShips || []).filter(s => s.playerId === state.userId);
    const myCol = getPlayerColor(state.userId, "#4da6ff");
    const myEcon = state.campaign.myEconomy || {};
    const myCommanders = state.campaign.myCommanders || [];
    const portraits = state.campaign.commanderPortraits || [];
    const maxAdmirals = myEcon.maxAdmirals || myEcon.fleetHqLevel || 1;
    const maxRaids = myEcon.maxRaidCommanders || myEcon.fleetHqLevel || 1;
    const maxFleetPts = myEcon.maxFleetPoints || 3000;
    const raidFleetPts = myEcon.raidFleetPoints || 1200;
    const curAdmirals = myCommanders.filter(c => c.rank === "ADMIRAL").length;
    const curRaids = myCommanders.filter(c => c.rank === "RAID_COMMANDER").length;

    // ── Commanders Roster (Admirals & Raid Commanders) ──────────────────────
    const $cmdSection = $('<div class="cp-fm-group cp-cmd-section"></div>');
    const $cmdHead = $('<div class="cp-fm-group-head"></div>');
    $cmdHead.append(
      `<span class="cp-fm-group-title">Fleet Commanders (Fleet HQ Lv ${myEcon.fleetHqLevel || 1})</span>`,
      `<span class="cp-outliner-meta" style="margin:0;">Admirals: ${curAdmirals}/${maxAdmirals} (≤${maxFleetPts} pts) · Raid Cmdrs: ${curRaids}/${maxRaids} (≤${raidFleetPts} pts)</span>`
    );
    const $cmdActions = $('<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;"></div>');
    $('<button type="button" class="cp-mini-btn cp-mini-btn--accent">+ Add Admiral</button>')
      .prop("disabled", curAdmirals >= maxAdmirals)
      .attr("title", curAdmirals >= maxAdmirals ? "Upgrade Fleet HQ to add more Admirals." : "Add a free Admiral to your roster")
      .on("click", () => {
        const name = window.prompt("New Admiral name:", `Admiral #${curAdmirals + 1}`);
        if (name === null) return;
        $.ajax({
          url: "campaignApi.php",
          method: "POST",
          contentType: "application/json; charset=utf-8",
          data: JSON.stringify({ action: "create_commander", campaignId: state.campaignId, rank: "ADMIRAL", name: name.trim() })
        })
          .done(() => loadCampaign(false))
          .fail(xhr => showFmStatus((xhr.responseJSON && xhr.responseJSON.error) || "Could not create Admiral."));
      })
      .appendTo($cmdActions);
    $('<button type="button" class="cp-mini-btn">+ Add Raid Commander</button>')
      .prop("disabled", curRaids >= maxRaids)
      .attr("title", curRaids >= maxRaids ? "Upgrade Fleet HQ to add more Raid Commanders." : "Add a free Raid Commander to your roster")
      .on("click", () => {
        const name = window.prompt("New Raid Commander name:", `Raid Cmdr #${curRaids + 1}`);
        if (name === null) return;
        $.ajax({
          url: "campaignApi.php",
          method: "POST",
          contentType: "application/json; charset=utf-8",
          data: JSON.stringify({ action: "create_commander", campaignId: state.campaignId, rank: "RAID_COMMANDER", name: name.trim() })
        })
          .done(() => loadCampaign(false))
          .fail(xhr => showFmStatus((xhr.responseJSON && xhr.responseJSON.error) || "Could not create Raid Commander."));
      })
      .appendTo($cmdActions);
    $cmdActions.append(
      '<span class="cp-outliner-meta" style="margin:0;align-self:center;">Fleets require an Admiral or Raid Commander to move and be player-controlled in battle; uncommanded fleets defend via CPU.</span>'
    );

    const $cmdGrid = $('<div class="cp-cmd-grid"></div>');
    if (myCommanders.length === 0) {
      $cmdGrid.append('<div class="cp-empty" style="margin:0;">No commanders in roster yet. Add an Admiral or Raid Commander above.</div>');
    } else {
      const assignableFleets = myFleets.filter(f => !f.reinforceTargetFleetId);
      myCommanders.forEach(cmd => {
        const isAdm = cmd.rank === "ADMIRAL";
        const rankLabel = isAdm ? "Admiral" : "Raid Cmdr";
        const rankCls = isAdm ? "cp-cmd-rank--admiral" : "cp-cmd-rank--raid";
        const $card = $('<div class="cp-cmd-card"></div>');
        const $img = $('<img class="cp-cmd-portrait" alt="Commander Portrait">').attr("src", cmd.portrait || "img/campaign/portraits/generic.jpg");
        const $info = $('<div class="cp-cmd-info"></div>');
        $info.append(
          `<div class="cp-cmd-name-row"><strong>${escapeHtml(cmd.name)}</strong><span class="cp-cmd-rank ${rankCls}">${rankLabel}</span></div>`
        );

        const $assignSel = $('<select class="cp-stance-select cp-cmd-select" title="Assign commander to a fleet"></select>')
          .on("change", function () {
            const val = $(this).val();
            const targetFid = val ? parseInt(val, 10) : null;
            showFmStatus("");
            $.ajax({
              url: "campaignApi.php",
              method: "POST",
              contentType: "application/json; charset=utf-8",
              data: JSON.stringify({ action: "assign_commander", campaignId: state.campaignId, commanderId: cmd.id, fleetId: targetFid })
            })
              .done(() => loadCampaign(false))
              .fail(xhr => {
                showFmStatus((xhr.responseJSON && xhr.responseJSON.error) || "Could not assign commander.");
                renderFleetManager();
              });
          });
        $('<option value="">Unassigned (Reserve)</option>').prop("selected", !cmd.fleetId).appendTo($assignSel);
        assignableFleets.forEach(fl => {
          const pts = (fl.ships || []).reduce((s, sh) => s + (sh.pointCost || 0), 0);
          const sys = sysById.get(fl.systemId);
          const sName = sys ? sys.name : `Sys #${fl.systemId}`;
          $("<option></option>")
            .val(fl.id)
            .text(`${fl.name} (${pts} pts · ${sName})`)
            .prop("selected", cmd.fleetId === fl.id)
            .appendTo($assignSel);
        });

        const $ctrlRow = $('<div class="cp-cmd-ctrls"></div>');
        if (portraits.length > 0) {
          const $pSel = $('<select class="cp-stance-select cp-cmd-portrait-sel" title="Change portrait"></select>')
            .on("change", function () {
              $.ajax({
                url: "campaignApi.php",
                method: "POST",
                contentType: "application/json; charset=utf-8",
                data: JSON.stringify({ action: "update_commander", campaignId: state.campaignId, commanderId: cmd.id, name: cmd.name, portrait: $(this).val() })
              })
                .done(() => loadCampaign(false))
                .fail(xhr => showFmStatus((xhr.responseJSON && xhr.responseJSON.error) || "Could not update portrait."));
            });
          portraits.forEach(p => {
            $("<option></option>").val(p.path).text(p.label).prop("selected", cmd.portrait === p.path).appendTo($pSel);
          });
          $ctrlRow.append($pSel);
        }
        $('<button type="button" class="cp-mini-btn">Rename</button>')
          .on("click", () => {
            const nextName = window.prompt("Rename commander:", cmd.name);
            if (!nextName || !nextName.trim()) return;
            $.ajax({
              url: "campaignApi.php",
              method: "POST",
              contentType: "application/json; charset=utf-8",
              data: JSON.stringify({ action: "update_commander", campaignId: state.campaignId, commanderId: cmd.id, name: nextName.trim(), portrait: cmd.portrait })
            })
              .done(() => loadCampaign(false))
              .fail(xhr => showFmStatus((xhr.responseJSON && xhr.responseJSON.error) || "Could not rename commander."));
          })
          .appendTo($ctrlRow);
        $('<button type="button" class="cp-mini-btn">Dismiss</button>')
          .on("click", () => {
            if (!window.confirm(`Dismiss ${cmd.name}?`)) return;
            $.ajax({
              url: "campaignApi.php",
              method: "POST",
              contentType: "application/json; charset=utf-8",
              data: JSON.stringify({ action: "dismiss_commander", campaignId: state.campaignId, commanderId: cmd.id })
            })
              .done(() => loadCampaign(false))
              .fail(xhr => showFmStatus((xhr.responseJSON && xhr.responseJSON.error) || "Could not dismiss commander."));
          })
          .appendTo($ctrlRow);

        $info.append($assignSel, $ctrlRow);
        $card.append($img, $info);
        $cmdGrid.append($card);
      });
    }
    $cmdSection.append($cmdHead, $cmdActions, $cmdGrid);
    $body.append($cmdSection);

    if (myFleets.length === 0 && myReserve.length === 0) {
      $body.append('<div class="cp-empty">You have no fleets or ships yet. Build your fleet first, then deploy ships into fleets.</div>');
      return;
    }

    // Group deployed fleets by (systemId, hexCol, hexRow)
    const hexGroups = new Map();
    myFleets.forEach(fl => {
      const hc = fl.hexCol || 8;
      const hr = fl.hexRow || 6;
      const key = `${fl.systemId}:${hc}:${hr}`;
      if (!hexGroups.has(key)) {
        hexGroups.set(key, { systemId: fl.systemId, hexCol: hc, hexRow: hr, fleets: [] });
      }
      hexGroups.get(key).fleets.push(fl);
    });

    if (hexGroups.size === 0) {
      $body.append('<div class="cp-empty">No deployed fleets on the map yet. Deploy your reserve ships into a fleet during the Deploy Ships phase.</div>');
    } else {
      hexGroups.forEach(grp => {
        const sys = sysById.get(grp.systemId);
        const sysName = sys ? sys.name : `System #${grp.systemId}`;
        const hexCode = formatHexCode(grp.hexCol, grp.hexRow);
        const totalShipsHere = grp.fleets.reduce((sum, f) => sum + (f.ships || []).length, 0);

        const $grpBox = $('<div class="cp-fm-group"></div>');
        $grpBox.append(`
          <div class="cp-fm-group-head">
            <span class="cp-fm-group-title">${escapeHtml(sysName)} &mdash; Hex ${hexCode}</span>
            <span class="cp-outliner-meta" style="margin:0;">${grp.fleets.length} Fleet(s) · ${totalShipsHere} Ship(s) in same hex</span>
          </div>
        `);

        grp.fleets.forEach(fl => {
          const ships = fl.ships || [];
          const pts = ships.reduce((sum, s) => sum + (s.pointCost || 0), 0);
          const iconType = classifyFleetIconType(fl);
          const slot = getSlotByPlayerId(fl.playerId);

          const stanceMeta = getFleetStanceMeta(fl.stance);
          const isConvoy = !!fl.reinforceTargetFleetId;
          const stanceEditable = canChangeFleetStance() && !isConvoy;
          const $stanceSel = $('<select class="cp-stance-select"></select>')
            .prop("disabled", !stanceEditable)
            .attr("title", isConvoy ? "Reinforcement Convoys move automatically at Flank Speed." : (stanceEditable ? "Change fleet stance" : "Fleet stance can only be changed during the Orders phase."))
            .on("change", function () {
              if (canChangeFleetStance() && !isConvoy) {
                setFleetStance(fl.id, $(this).val());
              }
            });
          FLEET_STANCE_ORDER.forEach(sKey => {
            const sm = FLEET_STANCES[sKey];
            $("<option></option>").val(sKey).text(sm.label).prop("selected", stanceMeta.key === sKey).appendTo($stanceSel);
          });

          const $fCard = $('<div class="cp-fm-fleet-card"></div>');
          const $fHead = $('<div class="cp-fm-fleet-head"></div>');
          let $cmdBadge;
          if (isConvoy) {
            const tFl = fleetById.get(fl.reinforceTargetFleetId);
            $cmdBadge = $('<span class="cp-cmd-badge cp-cmd-badge--convoy"></span>')
              .text(`Auto-Reinforcing → ${tFl ? tFl.name : ("Fleet #" + fl.reinforceTargetFleetId)} (Flank · CPU Defense)`);
          } else if (fl.commander) {
            const rLbl = fl.commander.rank === "RAID_COMMANDER" ? "Raid Cmdr" : "Admiral";
            $cmdBadge = $('<span class="cp-cmd-badge cp-cmd-badge--led"></span>').append(
              $('<img class="cp-cmd-mini-portrait" alt="">').attr("src", fl.commander.portrait || "img/campaign/portraits/generic.jpg"),
              $("<span></span>").text(`${rLbl} ${fl.commander.name}`)
            );
          } else {
            $cmdBadge = $('<span class="cp-cmd-badge cp-cmd-badge--cpu"></span>').text("Uncommanded · Stationary / CPU Defense");
          }

          const $fLeft = $('<div class="cp-fm-fleet-left"></div>').append(
            getIconSvg(iconType, myCol, 18),
            $("<strong></strong>").text(fl.name),
            $cmdBadge,
            $stanceSel,
            $('<span class="cp-outliner-meta" style="margin:0;"></span>').text(`${ships.length} ship(s) · ${pts} pts`)
          );

          const $fBtns = $('<div style="display:flex;gap:5px;"></div>');
          const $inspectBtn = $('<button type="button" class="cp-mini-btn cp-mini-btn--accent" title="Open Fleet Roster &amp; Fiery Void SCS Inspector">Inspect Fleet</button>')
            .on("click", () => {
              openFleetScsInspector(fl.id, fl.name);
            });
          const $gotoBtn = $('<button type="button" class="cp-mini-btn" title="Locate fleet on the map and system hex grid">Go to Fleet</button>')
            .on("click", () => {
              closeFleetManager();
              if (sys) focusSystemOnMap(sys);
              state.selectedHex = { col: grp.hexCol, row: grp.hexRow };
              renderSystemHexMap();
              openObjectDetails({
                key: `fleet:${fl.id}`,
                iconType,
                name: fl.name,
                color: myCol,
                systemId: fl.systemId,
                systemName: sysName,
                playerId: fl.playerId,
                ownerName: slot ? (slot.username || "Commander") : "Unknown",
                ownerRace: slot ? (slot.faction || "") : "",
                hexCol: grp.hexCol,
                hexRow: grp.hexRow,
                data: fl
              });
            });
          const $renameBtn = $('<button type="button" class="cp-mini-btn">Rename</button>')
            .on("click", () => {
              const nextName = window.prompt("Rename fleet:", fl.name);
              if (!nextName || !nextName.trim()) return;
              $.ajax({
                url: "campaignApi.php",
                method: "POST",
                contentType: "application/json; charset=utf-8",
                data: JSON.stringify({
                  action: "rename_fleet",
                  campaignId: state.campaignId,
                  fleetId: fl.id,
                  name: nextName.trim()
                })
              })
                .done(() => loadCampaign(false))
                .fail(xhr => showFmStatus((xhr.responseJSON && xhr.responseJSON.error) || "Could not rename fleet."));
            });
          $fBtns.append($inspectBtn, $gotoBtn, $renameBtn);
          $fHead.append($fLeft, $fBtns);
          $fCard.append($fHead);

          const $sWrap = $('<div style="display:flex;flex-direction:column;gap:4px;"></div>');
          ships.forEach(sh => {
            const $sRow = $('<div class="cp-fm-ship-check"></div>');
            const $lbl = $('<label></label>');
            const $chk = $('<input type="checkbox" class="cp-fm-ship-cb">').val(sh.id);
            $lbl.append($chk, $("<span></span>").html(`<strong>${escapeHtml(sh.name)}</strong> <small style="color:var(--fv-text-dim);">(${escapeHtml(sh.shipClass)})</small>`));
            $sRow.append($lbl, $('<span class="cp-outliner-meta" style="margin:0;"></span>').text(`${sh.hullPercent}% Hull · ${sh.pointCost} pts`));
            $sWrap.append($sRow);
          });
          $fCard.append($sWrap);
          $grpBox.append($fCard);
        });

        // Grouping action bar for ships checked inside THIS hex
        const $bar = $('<div class="cp-fm-group-bar"></div>');
        const $targetSel = $('<select class="cp-input" style="width:190px;"></select>');
        $targetSel.append('<option value="new">+ Group into New Fleet</option>');
        grp.fleets.forEach(f => {
          $targetSel.append($("<option></option>").val(f.id).text(`Merge into: ${f.name}`));
        });
        const $nameInp = $('<input type="text" class="cp-input" style="width:170px;" placeholder="New fleet name" maxlength="60">');
        $targetSel.on("change", () => {
          if ($targetSel.val() === "new") $nameInp.show();
          else $nameInp.hide();
        });

        const $applyBtn = $('<button type="button" class="cp-mini-btn cp-mini-btn--accent">Group Selected Ships</button>')
          .on("click", () => {
            showFmStatus("");
            const selectedIds = $grpBox.find(".cp-fm-ship-cb:checked").map((_, el) => parseInt(el.value, 10)).get();
            if (selectedIds.length === 0) {
              showFmStatus("Check at least one ship in this hex to group or merge.");
              return;
            }
            const tVal = $targetSel.val();
            const targetFleetId = tVal === "new" ? null : parseInt(tVal, 10);
            const newFleetName = tVal === "new" ? ($nameInp.val() || "").trim() : "";

            $.ajax({
              url: "campaignApi.php",
              method: "POST",
              contentType: "application/json; charset=utf-8",
              data: JSON.stringify({
                action: "group_fleet",
                campaignId: state.campaignId,
                shipIds: selectedIds,
                targetFleetId,
                newFleetName
              })
            })
              .done(() => loadCampaign(false))
              .fail(xhr => showFmStatus((xhr.responseJSON && xhr.responseJSON.error) || "Could not group ships."));
          });

        const $selAllBtn = $('<button type="button" class="cp-mini-btn">Select All in Hex</button>')
          .on("click", () => $grpBox.find(".cp-fm-ship-cb").prop("checked", true));

        $bar.append($selAllBtn, $targetSel, $nameInp, $applyBtn);
        $grpBox.append($bar);
        $body.append($grpBox);
      });
    }

    if (myReserve.length > 0) {
      const $resBox = $('<div class="cp-fm-group" style="border-color:#c99a49;"></div>');
      $resBox.append(`
        <div class="cp-fm-group-head">
          <span class="cp-fm-group-title" style="color:#ffe89e;">Un-deployed Reserve (${myReserve.length} Ship${myReserve.length === 1 ? "" : "s"})</span>
          <span class="cp-outliner-meta" style="margin:0;">Not in a fleet — deploy into a fleet during Deploy Ships phase</span>
        </div>
      `);
      myReserve.forEach(sh => {
        $resBox.append(`
          <div class="cp-ship-mini-row">
            <span><strong>${escapeHtml(sh.name)}</strong> (${escapeHtml(sh.shipClass)})</span>
            <span class="cp-outliner-meta" style="margin:0;">${sh.pointCost} pts · ${escapeHtml(sh.status)}</span>
          </div>
        `);
      });
      $body.append($resBox);
    }
  }

  const PHASE_FLOW_ORDER = [
    { key: "campaign_initial", short: "Initial Fleet" },
    { key: "campaign_deploy", short: "1. Deploy" },
    { key: "campaign_orders", short: "2. Orders" },
    { key: "campaign_process_orders", short: "3. Resolve" },
    { key: "campaign_combat", short: "4. Declare" },
    { key: "campaign_combat_resolution", short: "5. Combat" },
    { key: "campaign_post_combat_repair", short: "6. Clean Up" }
  ];

  function renderPhaseFlowWidget() {
    const $nav = $("#cpPhaseFlow").empty();
    if (!state.campaign) return;
    const current = state.campaign.phase || "campaign_initial";
    const defs = state.campaign.phases || {};
    const currentIdx = PHASE_FLOW_ORDER.findIndex(p => p.key === current);

    PHASE_FLOW_ORDER.forEach((step, idx) => {
      if (idx > 0) {
        $nav.append('<span class="cp-phase-sep">&rsaquo;</span>');
      }
      const def = defs[step.key] || {};
      const isActive = step.key === current;
      const isDone = currentIdx > idx;
      const $node = $('<span class="cp-phase-node"></span>')
        .toggleClass("is-active", isActive)
        .toggleClass("is-done", isDone)
        .attr("title", def.description || step.short)
        .text((isDone ? "✓ " : "") + step.short);
      $nav.append($node);
    });
  }

  function renderPhaseActionButton() {
    const $bar = $("#cpPhaseActionBar");
    const $btn = $("#btnPhaseActionToggle");
    if (!state.campaign) {
      $bar.attr("hidden", true);
      return;
    }

    const phase = state.campaign.phase || "";
    const turn = state.campaign.currentTurn || 1;

    if (phase === "campaign_initial") {
      const isOpen = !state.phaseActionClosed;
      $btn
        .toggleClass("is-open", isOpen)
        .text(isOpen ? "▾ Purchase Starting Fleet" : "▸ Purchase Starting Fleet");
      $bar.removeAttr("hidden");
    } else if (phase === "campaign_deploy") {
      const isOpen = !state.phaseActionClosed;
      const undeployed = getMyShips().filter(s => s.status === "BUILT").length;
      const baseText = turn <= 1 ? "Deploy Initial Ships" : "Deploy Ships";
      const suffix = undeployed > 0 ? ` (${undeployed})` : "";
      $btn
        .toggleClass("is-open", isOpen)
        .text((isOpen ? "▾ " : "▸ ") + baseText + suffix);
      $bar.removeAttr("hidden");
    } else if (phase === "campaign_combat") {
      const isOpen = !state.phaseActionClosed;
      const myContested = (state.campaign.contestedSystems || []).filter(cs => cs.myInvolved);
      const pendingCnt = myContested.filter(cs => !cs.myChoice).length;
      const label = pendingCnt > 0
        ? `Combat Declarations (${pendingCnt} pending)`
        : `Combat Declarations (${myContested.length}/${myContested.length} ready)`;
      $btn
        .toggleClass("is-open", isOpen)
        .text((isOpen ? "▾ " : "▸ ") + label);
      $bar.removeAttr("hidden");
    } else if (phase === "campaign_combat_resolution") {
      const isOpen = !state.phaseActionClosed;
      const battles = getCurrentTurnBattles();
      const activeCnt = battles.filter(b => b.status !== "RESOLVED").length;
      const label = activeCnt > 0 ? `Active Combats (${activeCnt}/${battles.length})` : `Combats (${battles.length})`;
      $btn
        .toggleClass("is-open", isOpen)
        .text((isOpen ? "▾ " : "▸ ") + label);
      $bar.removeAttr("hidden");
    } else {
      $bar.attr("hidden", true);
    }
  }

  function getCurrentTurnBattles() {
    if (!state.campaign) return [];
    const curTurn = state.campaign.currentTurn || 1;
    const contested = (state.campaign.contestedSystems || []).filter(cs => cs.hasAttack);
    const hist = (state.campaign.battleHistory || []).filter(bh => bh.turn === curTurn);

    const bySys = new Map();
    hist.forEach(bh => {
      bySys.set(bh.systemId, {
        key: `${bh.turn}:${bh.systemId}:${bh.tacGameId}`,
        turn: bh.turn,
        systemId: bh.systemId,
        systemName: bh.systemName,
        tacGameId: bh.tacGameId,
        gameUrl: bh.gameUrl,
        status: bh.status,
        terrainSummary: bh.terrainSummary,
        fvTurn: bh.fvTurn,
        fvPhase: bh.fvPhase,
        fvStatus: bh.fvStatus,
        involvedPlayerIds: bh.involvedPlayerIds || [],
        myInvolved: (bh.involvedPlayerIds || []).includes(state.userId),
        fleets: [],
        resultSummary: bh.resultSummary || null
      });
    });

    contested.forEach(cs => {
      const existing = bySys.get(cs.systemId);
      const b = cs.battle || {};
      bySys.set(cs.systemId, {
        key: existing ? existing.key : `${curTurn}:${cs.systemId}:${b.tacGameId || 0}`,
        turn: curTurn,
        systemId: cs.systemId,
        systemName: cs.systemName,
        tacGameId: b.tacGameId || (existing ? existing.tacGameId : 0),
        gameUrl: b.gameUrl || (existing ? existing.gameUrl : ""),
        status: b.status || (existing ? existing.status : "PENDING"),
        terrainSummary: b.terrainSummary || (existing ? existing.terrainSummary : ""),
        fvTurn: b.fvTurn !== undefined && b.fvTurn !== null ? b.fvTurn : (existing ? existing.fvTurn : null),
        fvPhase: b.fvPhase !== undefined && b.fvPhase !== null ? b.fvPhase : (existing ? existing.fvPhase : null),
        fvStatus: b.fvStatus || (existing ? existing.fvStatus : null),
        involvedPlayerIds: cs.involvedPlayerIds || (existing ? existing.involvedPlayerIds : []),
        myInvolved: !!cs.myInvolved,
        fleets: cs.fleets || [],
        resultSummary: b.resultSummary || (existing ? existing.resultSummary : null)
      });
    });

    return Array.from(bySys.values());
  }

  function renderBattleOutcomeBlock(b) {
    const rs = b.resultSummary;
    if (!rs) return "";
    const winnerNames = (rs.winnerPlayerIds || []).map(pid => {
      const sl = getSlotByPlayerId(pid);
      return sl ? `${sl.username} (${sl.faction || ""})` : `Player #${pid}`;
    });
    const winText = winnerNames.length > 0 ? winnerNames.join(", ") : "Mutual Destruction / Draw";
    const retHtml = (rs.retreatedFleets || []).map(rf =>
      `<div style="font-size:11.5px;margin-top:3px;">&#8617; <strong>${escapeHtml(rf.fleetName)}</strong> retreated to <strong>${escapeHtml(rf.toSystemName)}</strong> (${escapeHtml(rf.routeType)})</div>`
    ).join("");
    const trapHtml = (rs.trappedDestroyedFleets || []).map(tf =>
      `<div style="font-size:11.5px;margin-top:3px;color:#ff6e6e;">&#9760; <strong>${escapeHtml(tf.fleetName)}</strong> unable to retreat &mdash; <strong>DESTROYED</strong></div>`
    ).join("");

    const outcomes = Array.isArray(rs.shipOutcomes) ? rs.shipOutcomes : [];
    let shipsHtml = "";
    if (outcomes.length > 0) {
      shipsHtml = `<div class="cp-detail-section-title" style="margin-top:8px;">Resulting Fleet Status (${outcomes.length} ships)</div>` +
        outcomes.map(so => {
          const col = getPlayerColor(so.playerId, "#6ad4ff");
          const isDest = so.status === "DESTROYED";
          const secNote = (Array.isArray(so.destroyedSections) && so.destroyedSections.length > 0)
            ? ` · ${so.destroyedSections.length} destroyed sec`
            : "";
          const badge = isDest
            ? '<span class="cp-ledger-neg">DESTROYED</span>'
            : (so.hullPercent < 100
              ? `<span class="cp-ledger-warn">${so.hullPercent}% Hull${escapeHtml(secNote)}</span>`
              : '<span class="cp-ledger-pos">100% Intact</span>');
          return `<div class="cp-ship-outcome-row">
            <span><span class="cp-color-dot" style="background:${escapeHtml(col)};"></span><strong>${escapeHtml(so.name)}</strong> <small style="color:var(--fv-text-dim);">(${escapeHtml(so.shipClass)})</small></span>
            <span>${badge}</span>
          </div>`;
        }).join("");
    }

    return `
      <div class="cp-stance-box" style="margin-top:8px;">
        <div class="cp-stance-desc">
          <strong>Outcome:</strong> Winner &mdash; <strong>${escapeHtml(winText)}</strong><br>
          Ships Destroyed: <strong class="cp-ledger-neg">${rs.destroyedShipCount || 0}</strong> &middot;
          Surviving Damaged: <strong class="cp-ledger-warn">${rs.damagedShipCount || 0}</strong>
          ${retHtml}${trapHtml}
        </div>
      </div>
      ${shipsHtml}
    `;
  }

  function getCombatChoiceIconSvg(kind, size) {
    const sz = size || 16;
    if (kind === "DEFEND") {
      return `<svg width="${sz}" height="${sz}" viewBox="0 0 20 20" fill="none" aria-hidden="true" style="display:block;flex-shrink:0;"><path d="M10 2L3.5 4.8v4.7c0 4.2 2.8 7.6 6.5 8.8 3.7-1.2 6.5-4.6 6.5-8.8V4.8L10 2z" fill="rgba(255,110,110,0.22)" stroke="#ff8a65" stroke-width="1.6"/><path d="M10 5.5v8M7 9.5h6" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"/></svg>`;
    }
    if (kind === "ATTACK") {
      return `<svg width="${sz}" height="${sz}" viewBox="0 0 20 20" fill="none" aria-hidden="true" style="display:block;flex-shrink:0;"><circle cx="10" cy="10" r="8.5" fill="rgba(175,28,34,0.45)" stroke="#ff6e6e" stroke-width="1.4"/><path d="M6 6l8 8M14 6l-8 8M5.8 11.8l2.4 2.4M14.2 11.8l-2.4 2.4" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/></svg>`;
    }
    if (kind === "RETREAT") {
      return `<svg width="${sz}" height="${sz}" viewBox="0 0 20 20" fill="none" aria-hidden="true" style="display:block;flex-shrink:0;"><circle cx="10" cy="10" r="8.5" fill="rgba(24,78,118,0.55)" stroke="#6ad4ff" stroke-width="1.4"/><path d="M8 7L4.8 10.2 8 13.4M5.4 10.2h6.8c1.6 0 2.8 1.1 2.8 2.6" stroke="#8ee0ff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    }
    // UNDECLARED (gray)
    return `<svg width="${sz}" height="${sz}" viewBox="0 0 20 20" fill="none" aria-hidden="true" style="display:block;flex-shrink:0;"><circle cx="10" cy="10" r="8.5" fill="rgba(58,70,84,0.75)" stroke="#9aa8b8" stroke-width="1.4"/><path d="M6.5 6.5l7 7M13.5 6.5l-7 7" stroke="#c8d4e0" stroke-width="1.5" stroke-linecap="round"/></svg>`;
  }

  function renderCombatListPanel() {
    const $panel = $("#cpCombatListPanel");
    if (!state.campaign) {
      $panel.attr("hidden", true);
      return;
    }
    const phase = state.campaign.phase;
    if (phase !== "campaign_combat" && phase !== "campaign_combat_resolution") {
      $panel.attr("hidden", true);
      return;
    }
    if (state.phaseActionClosed) {
      $panel.attr("hidden", true);
      return;
    }
    $panel.removeAttr("hidden");

    const $body = $("#cpCombatListBody").empty();

    if (phase === "campaign_combat") {
      $panel.find(".cp-kicker").text("4. Combat Declaration");
      $panel.find(".cp-initial-title").text("Combat Decisions");

      const allContested = state.campaign.contestedSystems || [];
      const myContested = allContested.filter(cs => cs.myInvolved);
      if (myContested.length === 0) {
        $body.append('<div class="cp-empty">You have no contested systems requiring a decision this turn.</div>');
        return;
      }

      myContested.forEach(cs => {
        const isOwner = !!(cs.ownerPlayerId && cs.ownerPlayerId === state.userId);
        const choiceKind = cs.myChoice === "ATTACK"
          ? (isOwner ? "DEFEND" : "ATTACK")
          : (cs.myChoice === "RETREAT" ? "RETREAT" : "UNDECLARED");
        const choiceColor = choiceKind === "UNDECLARED"
          ? "#9aa8b8"
          : (choiceKind === "RETREAT" ? "#6ad4ff" : "#ff6e6e");
        const rp = cs.myRetreatPreview;
        const canRetreat = !!(rp && rp.available && rp.toSystemName);
        const retreatHint = (choiceKind === "RETREAT" && canRetreat)
          ? ` &rarr; ${escapeHtml(rp.toSystemName)} (${rp.distanceUnits}u)`
          : "";

        const $item = $('<div class="cp-battle-item"></div>');
        const $head = $('<div class="cp-battle-item-head"></div>')
          .on("click", () => {
            const sysObj = ((state.campaign.mapConfig && state.campaign.mapConfig.systems) || []).find(s => s.id === cs.systemId);
            if (sysObj) focusSystemOnMap(sysObj, false);
            openCombatDeclareModal(cs.systemId);
          });
        $head.append(
          `<div style="display:flex;align-items:center;gap:8px;min-width:0;">${getCombatChoiceIconSvg(choiceKind, 20)}<div><strong>${escapeHtml(cs.systemName)}</strong><div class="cp-outliner-meta" style="margin:0;">${(cs.fleets || []).length} fleet(s) present${retreatHint}</div></div></div>`,
          `<span class="cp-diplo-badge" style="color:${choiceColor};">${escapeHtml(choiceKind)}</span>`
        );
        $item.append($head);

        const $quick = $('<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:7px 10px;border-top:1px solid rgba(106,212,255,0.12);"></div>');
        $('<button type="button" class="cp-mini-btn"></button>')
          .toggleClass("cp-mini-btn--accent", cs.myChoice === "ATTACK")
          .html(isOwner ? "&#128737; Defend" : "&#9876; Attack")
          .on("click", ev => { ev.stopPropagation(); submitCombatDeclaration(cs.systemId, "ATTACK"); })
          .appendTo($quick);
        $('<button type="button" class="cp-mini-btn"></button>')
          .toggleClass("cp-mini-btn--accent", cs.myChoice === "RETREAT")
          .prop("disabled", !canRetreat)
          .attr("title", canRetreat ? `Retreat to ${rp.toSystemName} (${rp.distanceUnits}u)` : "No enemy-free retreat system reachable")
          .html("&#8617; Retreat")
          .on("click", ev => { ev.stopPropagation(); if (canRetreat) submitCombatDeclaration(cs.systemId, "RETREAT"); })
          .appendTo($quick);
        $('<button type="button" class="cp-mini-btn">Details</button>')
          .on("click", ev => { ev.stopPropagation(); openCombatDeclareModal(cs.systemId); })
          .appendTo($quick);

        $item.append($quick);
        $body.append($item);
      });
      return;
    }

    $panel.find(".cp-kicker").text("5. Combat Resolution");
    $panel.find(".cp-initial-title").text("Current Turn Combats");

    const battles = getCurrentTurnBattles();
    if (battles.length === 0) {
      $body.append('<div class="cp-empty">No tactical battles scheduled for this turn.</div>');
      return;
    }

    if (!state.expandedBattleKey && battles.length === 1) {
      state.expandedBattleKey = battles[0].key;
    }

    battles.forEach(b => {
      const isExpanded = state.expandedBattleKey === b.key;
      const isResolved = b.status === "RESOLVED";
      const fvTurnStr = b.fvTurn !== null ? `FV Turn ${b.fvTurn}` : "FV Pending";
      const fvStStr = b.fvStatus || (isResolved ? "RESOLVED" : "ACTIVE");
      const statusBadge = isResolved
        ? '<span class="cp-diplo-badge" style="color:#4cff8f;">RESOLVED</span>'
        : `<span class="cp-diplo-badge" style="color:${fvStStr === "FINISHED" || fvStStr === "SURRENDERED" ? "#ffd84d" : "#ff6e6e"};">${escapeHtml(fvTurnStr)} · ${escapeHtml(fvStStr)}</span>`;

      const $item = $('<div class="cp-battle-item"></div>');
      const $head = $('<div class="cp-battle-item-head"></div>')
        .on("click", () => {
          state.expandedBattleKey = isExpanded ? null : b.key;
          renderCombatListPanel();
        });
      $head.append(
        `<div><strong>${escapeHtml(b.systemName)}</strong> <small style="color:var(--fv-text-dim);">${b.tacGameId ? `FV Game #${b.tacGameId}` : "Pending Creation"}</small></div>`,
        statusBadge
      );
      $item.append($head);

      if (isExpanded) {
        const $det = $('<div class="cp-battle-item-body"></div>');
        if (b.terrainSummary) {
          $det.append(`<div class="cp-outliner-meta" style="margin:0 0 8px;">${escapeHtml(b.terrainSummary)}</div>`);
        }

        if (b.fleets && b.fleets.length > 0) {
          $det.append('<div class="cp-detail-section-title">Forces Engaged</div>');
          b.fleets.forEach(fl => {
            const sl = getSlotByPlayerId(fl.playerId);
            const col = getPlayerColor(fl.playerId);
            $det.append(`
              <div class="cp-combat-fleet-row">
                <span><span class="cp-color-dot" style="background:${escapeHtml(col)};"></span><strong>${escapeHtml(fl.name)}</strong> <small style="color:var(--fv-text-dim);">(${escapeHtml(sl ? sl.username : `P${fl.playerId}`)}${sl && sl.faction ? ` · ${escapeHtml(sl.faction)}` : ""})</small></span>
                <span>${fl.shipCount} ships · ${Number(fl.pointCost || 0).toLocaleString()} pts</span>
              </div>
            `);
          });
        }

        if (isResolved && b.resultSummary) {
          $det.append(renderBattleOutcomeBlock(b));
          if (b.tacGameId) {
            $det.append(`<div style="margin-top:8px;"><a href="${escapeHtml(b.gameUrl || `game.php?gameid=${b.tacGameId}`)}" target="_blank" class="cp-btn-link" style="display:inline-block;">View FV Game #${b.tacGameId}</a></div>`);
          }
        } else if (b.tacGameId) {
          const $act = $(`<div style="display:grid;grid-template-columns:${b.myInvolved ? "repeat(2,minmax(0,1fr))" : "1fr"};gap:6px;margin-top:8px;"></div>`);
          $(`<a href="${escapeHtml(b.gameUrl || `game.php?gameid=${b.tacGameId}`)}" target="_blank" class="cp-mini-btn cp-mini-btn--accent" style="text-align:center;text-decoration:none;">&#9876; Go to FV Game #${b.tacGameId}</a>`).appendTo($act);
          if (b.myInvolved) {
            $('<button type="button" class="cp-mini-btn">&#10003; Declare Finished</button>')
              .on("click", () => syncTacticalBattle(b.systemId))
              .appendTo($act);
          }
          $det.append($act);
        }
        $item.append($det);
      }

      $body.append($item);
    });
  }

  // ── Campaign & Battle History Modal ────────────────────────────────────────
  function openHistoryModal(tab) {
    if (tab) state.historyTab = tab;
    $("#cpHistoryModal").removeAttr("hidden");
    renderHistoryModal();
    loadHistoryLog();
  }

  function closeHistoryModal() {
    $("#cpHistoryModal").attr("hidden", true);
  }

  function loadHistoryLog() {
    $.getJSON("campaignApi.php", { action: "history", id: state.campaignId })
      .done(res => {
        state.historyLogRows = (res && Array.isArray(res.history)) ? res.history : [];
        if (res && Array.isArray(res.battleHistory) && state.campaign) {
          state.campaign.battleHistory = res.battleHistory;
        }
        if (!$("#cpHistoryModal").is("[hidden]")) {
          renderHistoryModal();
        }
      });
  }

  function renderHistoryModal() {
    if (!state.campaign) return;
    $("#cpHistoryTabs .cp-sm-tab").each(function () {
      $(this).toggleClass("is-active", $(this).attr("data-history-tab") === state.historyTab);
    });
    const $body = $("#cpHistoryBody").empty();

    if (state.historyTab === "battles") {
      const battles = state.campaign.battleHistory || [];
      if (battles.length === 0) {
        $body.append('<div class="cp-empty">No tactical battles have been fought in this campaign yet.</div>');
        return;
      }
      battles.forEach(b => {
        const isRes = b.status === "RESOLVED";
        const badge = isRes
          ? '<span class="cp-diplo-badge" style="color:#4cff8f;">RESOLVED</span>'
          : `<span class="cp-diplo-badge" style="color:#ff6e6e;">ACTIVE · FV Turn ${b.fvTurn || 1}</span>`;
        const $card = $('<div class="cp-battle-item"></div>');
        $card.append(`
          <div class="cp-battle-item-head" style="cursor:default;">
            <div><strong>Turn ${b.turn} &mdash; ${escapeHtml(b.systemName)}</strong> <small style="color:var(--fv-text-dim);">FV Game #${b.tacGameId} · ${escapeHtml(b.terrainSummary || "")}</small></div>
            ${badge}
          </div>
        `);
        const $inner = $('<div class="cp-battle-item-body"></div>');
        if (isRes && b.resultSummary) {
          $inner.append(renderBattleOutcomeBlock(b));
        } else {
          $inner.append(`<div class="cp-outliner-meta" style="margin:0;">Battle still in progress (${escapeHtml(b.fvStatus || "ACTIVE")}).</div>`);
        }
        if (b.tacGameId) {
          $inner.append(`<div style="margin-top:8px;"><a href="${escapeHtml(b.gameUrl || `game.php?gameid=${b.tacGameId}`)}" target="_blank" class="cp-btn-link" style="display:inline-block;">Open FV Game #${b.tacGameId}</a></div>`);
        }
        $card.append($inner);
        $body.append($card);
      });
      return;
    }

    // Campaign Activity Log tab
    const rows = state.historyLogRows || [];
    if (rows.length === 0) {
      $body.append('<div class="cp-empty">No campaign activity logged yet.</div>');
      return;
    }
    const $tbl = $('<table class="cp-ledger-table"><thead><tr><th>Event</th><th>Details</th></tr></thead><tbody></tbody></table>');
    const $tb = $tbl.find("tbody");
    rows.forEach(r => {
      $tb.append(`<tr><td><strong>${escapeHtml(r.eventType || "")}</strong></td><td>${escapeHtml(r.message || "")}</td></tr>`);
    });
    $body.append($tbl);
  }

  function renderInitialFleetPanel() {
    if (!state.campaign) return;
    const isInitial = state.campaign.phase === "campaign_initial";
    if (!isInitial) {
      $("#cpInitialBanner").attr("hidden", true);
      $("#btnOpenFvFleetBuilder").attr("hidden", true);
      return;
    }

    $("#btnOpenFvFleetBuilder").removeAttr("hidden");
    if (state.phaseActionClosed) {
      $("#cpInitialBanner").attr("hidden", true);
    } else {
      $("#cpInitialBanner").removeAttr("hidden");
    }
    const mySlot = state.campaign.mySlot;
    const treasury = mySlot ? mySlot.treasury : 0;
    const initialPts = (state.campaign.economyRules && state.campaign.economyRules.initialFleetPoints) || 3000;
    const myShips = getMyShips();
    const spent = initialPts - treasury;
    $("#cpInitialBannerMeta").text(
      `Current Fleet: ${myShips.length} unit(s) (${spent} / ${initialPts} pts spent, ${treasury} pts remaining). Open the FV Fleet Builder to build or edit your fleet, then click End Initial Build.`
    );
  }

  // ── Fleet Movement Orders (Orders Phase: Jump Gate 3u / Jump-Capable HSB 1–2u) ──
  function systemHasJumpGate(sys) {
    if (!sys) return false;
    if (sys.hasJumpGate || sys.isHomeworld) return true;
    const gates = (state.campaign && state.campaign.mapConfig && state.campaign.mapConfig.jumpGates) || [];
    return gates.some(g => g.from === sys.id || g.to === sys.id);
  }

  function computeHsb2DetectionChance(distU) {
    const frac = Math.min(1, Math.max(0, distU - 1.0));
    return Math.round(25 + frac * 50);
  }

  function assessFleetMoveTarget(fleet, targetSys) {
    if (!fleet || !targetSys || !state.campaign || !state.campaign.mapConfig) {
      return { valid: false, routeType: null, distU: 0, detectionChance: 0, reason: "Invalid system" };
    }
    const systems = state.campaign.mapConfig.systems || [];
    const fromSys = systems.find(s => s.id === fleet.systemId);
    if (!fromSys || targetSys.id === fromSys.id) {
      return { valid: false, routeType: null, distU: 0, detectionChance: 0, reason: "Current system" };
    }

    const distU = getSystemDistanceUnits(fromSys, targetSys);
    const fromHasGate = systemHasJumpGate(fromSys);
    const toHasGate = systemHasJumpGate(targetSys);
    const toHasBeacon = targetSys.hasHyperspaceBeacon !== false;

    if (fleet.hasJumpDrive && toHasBeacon && distU <= 1.0 + 1e-6) {
      return { valid: true, routeType: "HSB_1", distU, detectionChance: 0, reason: "" };
    }
    if (fleet.hasJumpDrive && toHasBeacon && distU <= 2.0 + 1e-6) {
      return {
        valid: true,
        routeType: "HSB_2",
        distU,
        detectionChance: computeHsb2DetectionChance(distU),
        reason: ""
      };
    }
    if (fromHasGate && toHasGate && distU <= 3.0 + 1e-6) {
      return { valid: true, routeType: "GATE", distU, detectionChance: 100, reason: "" };
    }

    if (!fleet.hasJumpDrive) {
      if (!fromHasGate) return { valid: false, routeType: null, distU, detectionChance: 0, reason: "No Jump Engine & no local Jump Gate" };
      if (!toHasGate) return { valid: false, routeType: null, distU, detectionChance: 0, reason: "Requires Jump Gate (No Jump Engine)" };
      return { valid: false, routeType: null, distU, detectionChance: 0, reason: "Jump Gate out of range (> 3u)" };
    }
    if (!toHasBeacon && !toHasGate) {
      return { valid: false, routeType: null, distU, detectionChance: 0, reason: "No Hyperspace Beacon or Jump Gate" };
    }
    return { valid: false, routeType: null, distU, detectionChance: 0, reason: "Out of range (max 2u HSB / 3u Gate)" };
  }

  function computeCumulativeDetectionChance(waypoints) {
    let undetected = 1.0;
    (waypoints || []).forEach(leg => {
      const c = Math.max(0, Math.min(100, Number(leg.detectionChance || 0)));
      undetected *= (1.0 - c / 100.0);
    });
    return Math.round((1.0 - undetected) * 100);
  }

  function findFleetPath(fleet, targetSys, pathMode) {
    const mode = String(pathMode || state.movePathMode || "FASTEST").toUpperCase() === "STEALTH" ? "STEALTH" : "FASTEST";
    if (!fleet || !targetSys || !state.campaign || !state.campaign.mapConfig) {
      return { valid: false, reason: "Invalid system", distU: 0, waypoints: [] };
    }
    const systems = state.campaign.mapConfig.systems || [];
    const sysById = new Map(systems.map(s => [s.id, s]));
    const fromSys = sysById.get(fleet.systemId);
    if (!fromSys || targetSys.id === fromSys.id) {
      return { valid: false, reason: "Current system", distU: 0, waypoints: [] };
    }

    // Build adjacency list of valid movement hops (1u HSB, 2u HSB [2 turns in Run Silent], or 3u Jump Gate)
    const adj = new Map();
    for (const a of systems) {
      const aEdges = [];
      const aGate = systemHasJumpGate(a);
      for (const b of systems) {
        if (a.id === b.id) continue;
        const du = getSystemDistanceUnits(a, b);
        const bGate = systemHasJumpGate(b);
        const bBeacon = b.hasHyperspaceBeacon !== false;
        let hop = null;
        if (fleet.hasJumpDrive && bBeacon && du <= 1.0 + 1e-6) {
          hop = { to: b.id, routeType: "HSB_1", distanceUnits: Math.round(du * 100) / 100, detectionChance: 0, turns: 1 };
        } else if (fleet.hasJumpDrive && bBeacon && du <= 2.0 + 1e-6) {
          if (mode === "STEALTH") {
            // Run Silent: max speed 1u/turn, allowing jumps up to 2u over 2 turns at 0% detection
            hop = { to: b.id, routeType: "HSB_SILENT_2", distanceUnits: Math.round(du * 100) / 100, detectionChance: 0, turns: 2 };
          } else {
            hop = { to: b.id, routeType: "HSB_2", distanceUnits: Math.round(du * 100) / 100, detectionChance: computeHsb2DetectionChance(du), turns: 1 };
          }
        } else if (aGate && bGate && du <= 3.0 + 1e-6) {
          hop = { to: b.id, routeType: "GATE", distanceUnits: Math.round(du * 100) / 100, detectionChance: 100, turns: 1 };
        }
        if (hop) aEdges.push(hop);
      }
      adj.set(a.id, aEdges);
    }

    const bestCost = new Map([[fromSys.id, 0]]);
    const prev = new Map();
    const visited = new Set();
    const queue = [{ id: fromSys.id, cost: 0 }];

    while (queue.length > 0) {
      queue.sort((x, y) => x.cost - y.cost);
      const cur = queue.shift();
      if (visited.has(cur.id)) continue;
      visited.add(cur.id);
      if (cur.id === targetSys.id) break;

      for (const edge of adj.get(cur.id) || []) {
        if (visited.has(edge.to)) continue;
        const legTurns = Math.max(1, edge.turns || 1);
        let w;
        if (mode === "STEALTH") {
          // Minimize exact cumulative detection probability: sum of -ln(1 - p), then total turns (1u/t max), then distance
          if (edge.routeType === "HSB_1") {
            w = legTurns + edge.distanceUnits * 0.01;
          } else if (edge.routeType === "HSB_SILENT_2" || edge.detectionChance <= 0) {
            w = legTurns + 0.05 + edge.distanceUnits * 0.01;
          } else if (edge.detectionChance >= 100) {
            w = 100000.0 + legTurns + edge.distanceUnits * 0.01;
          } else {
            w = (-Math.log(1.0 - edge.detectionChance / 100.0) * 1000.0) + legTurns + edge.distanceUnits * 0.01;
          }
        } else {
          // FASTEST (Flank Speed): quickest route (fewest turns, then shortest distance) regardless of exposure
          w = 1000.0 * legTurns + edge.distanceUnits * 0.01;
        }
        const nc = cur.cost + w;
        if (!bestCost.has(edge.to) || nc < bestCost.get(edge.to)) {
          bestCost.set(edge.to, nc);
          prev.set(edge.to, { from: cur.id, edge });
          queue.push({ id: edge.to, cost: nc });
        }
      }
    }

    if (!prev.has(targetSys.id)) {
      return {
        valid: false,
        reason: fleet.hasJumpDrive ? "No connected HSB/Gate route" : "No Jump Gate path (<= 3u/hop)",
        distU: getSystemDistanceUnits(fromSys, targetSys),
        waypoints: []
      };
    }

    const legs = [];
    let node = targetSys.id;
    while (node !== fromSys.id && prev.has(node)) {
      const step = prev.get(node);
      const fObj = sysById.get(step.from);
      const tObj = sysById.get(node);
      const legTurns = Math.max(1, step.edge.turns || 1);
      legs.push({
        fromSystemId: step.from,
        toSystemId: node,
        fromName: fObj ? fObj.name : `#${step.from}`,
        toName: tObj ? tObj.name : `#${node}`,
        routeType: step.edge.routeType,
        distanceUnits: step.edge.distanceUnits,
        detectionChance: step.edge.detectionChance,
        turns: legTurns,
        turnsRemaining: legTurns
      });
      node = step.from;
    }
    legs.reverse();
    let totalDist = 0;
    let cumTurns = 0;
    legs.forEach(leg => {
      cumTurns += Math.max(1, leg.turns || 1);
      leg.turn = cumTurns;
      totalDist += leg.distanceUnits;
    });

    return {
      valid: true,
      pathMode: mode,
      etaTurns: cumTurns,
      totalDistanceUnits: Math.round(totalDist * 100) / 100,
      overallDetectionChance: computeCumulativeDetectionChance(legs),
      waypoints: legs
    };
  }

  function computeValidMoveTargets(fleet) {
    const targets = new Map();
    if (!fleet || !state.campaign || !state.campaign.mapConfig) return targets;
    const systems = state.campaign.mapConfig.systems || [];
    for (const s of systems) {
      if (s.id === fleet.systemId) continue;
      const direct = assessFleetMoveTarget(fleet, s);
      if (direct.valid) {
        targets.set(s.id, {
          routeType: direct.routeType,
          distU: direct.distU,
          detectionChance: direct.detectionChance,
          etaTurns: 1
        });
      } else {
        const multi = findFleetPath(fleet, s, state.movePathMode);
        if (multi.valid) {
          const first = multi.waypoints[0];
          targets.set(s.id, {
            routeType: first ? first.routeType : "GATE",
            distU: multi.totalDistanceUnits,
            detectionChance: multi.overallDetectionChance,
            etaTurns: multi.etaTurns
          });
        }
      }
    }
    return targets;
  }

  function startFleetMoveMode(fleet, opts) {
    if (!fleet || !canChangeFleetStance()) return;
    const options = opts || {};
    state.movingFleetId = fleet.id;
    const stanceKey = getFleetStanceMeta(fleet.stance).key;
    if (stanceKey === "EXPLORATION") {
      // Flank Speed stance always plots the quickest route regardless of exposure
      state.movePathMode = "FASTEST";
    } else if (stanceKey === "FAST_MOVE") {
      // Run Silent stance routes the quietest path (1u/turn max)
      state.movePathMode = "STEALTH";
    } else if (fleet.pendingMove && fleet.pendingMove.pathMode) {
      state.movePathMode = fleet.pendingMove.pathMode === "STEALTH" ? "STEALTH" : "FASTEST";
    }
    state.moveTargets = computeValidMoveTargets(fleet);
    if (!options.keepMenu) {
      closeContextMenu();
    }
    if (state.moveTargets.size === 0 && !options.silent) {
      window.alert(fleet.hasJumpDrive
        ? "No reachable star systems found from this location."
        : "This fleet has no jump-capable ship and has no Jump Gate within 3 units.");
      cancelFleetMoveMode();
      return;
    }
    renderMap();
  }

  function cancelFleetMoveMode() {
    state.movingFleetId = null;
    state.moveTargets = new Map();
    renderMap();
  }

  function submitFleetMoveOrder(fleetId, toSystemId) {
    const mode = state.movePathMode || "FASTEST";
    const fl = state.campaign ? (state.campaign.fleets || []).find(f => f.id === fleetId) : null;
    const prevMove = fl ? fl.pendingMove : null;

    // Instant optimistic update for map, outliner, and open Fleet Details panel
    if (fl && state.campaign && state.campaign.mapConfig) {
      const targetSys = (state.campaign.mapConfig.systems || []).find(s => s.id === toSystemId);
      const preview = targetSys ? findFleetPath(fl, targetSys, mode) : null;
      if (preview && preview.valid && preview.waypoints.length > 0) {
        const first = preview.waypoints[0];
        fl.pendingMove = {
          fleetId,
          fromSystemId: fl.systemId,
          toSystemId,
          nextSystemId: first.toSystemId,
          pathMode: preview.pathMode,
          routeType: first.routeType,
          distanceUnits: first.distanceUnits,
          totalDistanceUnits: preview.totalDistanceUnits,
          detectionChance: first.detectionChance,
          overallDetectionChance: preview.overallDetectionChance,
          etaTurns: preview.etaTurns,
          waypoints: preview.waypoints
        };
      }
    }
    cancelFleetMoveMode();
    renderOutliner();
    refreshOpenFleetDetails(fleetId);
    renderMap();

    $.ajax({
      url: "campaignApi.php",
      method: "POST",
      contentType: "application/json",
      data: JSON.stringify({
        action: "order_fleet_move",
        campaignId: state.campaignId,
        fleetId,
        toSystemId,
        pathMode: mode
      })
    })
      .done(res => {
        if (fl && res && res.ok) {
          fl.pendingMove = {
            orderId: res.orderId,
            fleetId,
            fromSystemId: res.fromSystemId,
            toSystemId: res.toSystemId,
            nextSystemId: res.nextSystemId || res.toSystemId,
            pathMode: res.pathMode || mode,
            routeType: res.routeType,
            distanceUnits: res.distanceUnits,
            totalDistanceUnits: res.totalDistanceUnits || res.distanceUnits,
            detectionChance: res.detectionChance,
            overallDetectionChance: res.overallDetectionChance,
            etaTurns: res.etaTurns,
            waypoints: res.waypoints || []
          };
          renderOutliner();
          refreshOpenFleetDetails(fleetId);
          renderMap();
        }
        loadCampaign();
      })
      .fail(xhr => {
        if (fl) {
          fl.pendingMove = prevMove;
          renderOutliner();
          refreshOpenFleetDetails(fleetId);
          renderMap();
        }
        const msg = (xhr.responseJSON && xhr.responseJSON.error) ? xhr.responseJSON.error : "Could not queue fleet movement order.";
        window.alert(msg);
      });
  }

  function cancelFleetMoveOrder(fleetId) {
    const fl = state.campaign ? (state.campaign.fleets || []).find(f => f.id === fleetId) : null;
    const prevMove = fl ? fl.pendingMove : null;

    // Instant optimistic clear for map, outliner, and open Fleet Details panel
    if (fl) {
      fl.pendingMove = null;
      renderOutliner();
      refreshOpenFleetDetails(fleetId);
      renderMap();
    }

    $.ajax({
      url: "campaignApi.php",
      method: "POST",
      contentType: "application/json",
      data: JSON.stringify({
        action: "cancel_fleet_move",
        campaignId: state.campaignId,
        fleetId
      })
    })
      .done(() => {
        loadCampaign();
      })
      .fail(xhr => {
        if (fl) {
          fl.pendingMove = prevMove;
          renderOutliner();
          refreshOpenFleetDetails(fleetId);
          renderMap();
        }
        const msg = (xhr.responseJSON && xhr.responseJSON.error) ? xhr.responseJSON.error : "Could not cancel movement order.";
        window.alert(msg);
      });
  }

  // ── System Management Modal (Shipyard & Facilities) ────────────────────────
  const DEFAULT_FACILITY_CATALOG = [
    { type: "mining_facility", label: "Mining Station", cost: 300, turns: 1, category: "orbital", requires: "colony_or_outpost", description: "Extracts planetary and asteroid resources for your empire. Can be built at Colonies or Outposts." },
    { type: "bureaucracy", label: "Bureaucracy", cost: 350, turns: 1, category: "orbital", requires: "colony", description: "Imperial administrative hub built in orbit around a Colony." },
    { type: "fleet_hq", label: "Fleet HQ", cost: 600, turns: 1, category: "orbital", requires: "colony", description: "Fleet command headquarters built in orbit around a Colony." },
    { type: "sensor_station", label: "Long Range Sensor Station", cost: 400, turns: 1, category: "orbital", requires: "colony", description: "Extends system sensor coverage to 3 units. Built in orbit around a Colony." },
    { type: "star_base", label: "Star Base", cost: 750, turns: 1, category: "orbital", requires: "colony", description: "Fortified orbital defense station guarding a Colony." },
    { type: "shipyard", label: "Starship Yard", cost: 500, turns: 1, category: "orbital", requires: "colony", description: "Constructs and repairs starships in orbit around a Colony." },
    { type: "supply_base", label: "Supply Base", cost: 450, turns: 1, category: "orbital", requires: "colony", description: "Provides supply through the Jump Gate corridor network for fleets and structures." },
    { type: "mine_field", label: "Mine Field", cost: 200, turns: 1, category: "orbital", requires: "colony", description: "Defensive orbital minefield protecting Colony approaches." },
    { type: "outpost", label: "Outpost", cost: 250, turns: 1, category: "outpost", requires: "any_body", description: "Frontier outpost around any planet or asteroid belt in an owned system. Sensor range 2; can build Mining Stations." },
    { type: "colony", label: "Colony", cost: 400, turns: 1, category: "colony", requires: "habitable_planet", description: "Establishes a planetary Colony on a habitable world, unlocking orbital structures." }
  ];

  function getSystemBuildLocations(sys) {
    if (!sys) return [];
    const locs = [];
    const bodies = Array.isArray(sys.planetBodies) && sys.planetBodies.length > 0 ? sys.planetBodies : null;
    if (bodies) {
      bodies.slice(0, 12).forEach((b, idx) => {
        const cat = String(b.category || "planet").toLowerCase();
        if (cat === "jump_gate" || cat === "station") return;
        if (cat === "asteroid_belt") {
          locs.push({
            name: b.name || `${sys.name} Asteroid Belt`,
            kind: "asteroid_belt",
            type: "Asteroid Belt",
            habitable: false
          });
        } else {
          locs.push({
            name: b.name || `${sys.name} ${idx + 1}`,
            kind: "planet",
            type: b.type || (b.habitable ? "Terran" : "World"),
            habitable: !!b.habitable
          });
        }
      });
    } else {
      const romans = ["I", "II", "III", "IV", "V", "VI", "VII"];
      const pCount = Math.min(sys.planets || 0, 7);
      const habCount = sys.habitablePlanets || 0;
      for (let i = 0; i < pCount; i++) {
        const isHab = i < habCount;
        locs.push({
          name: `${sys.name} ${romans[i] || (i + 1)}`,
          kind: "planet",
          type: isHab ? "Terran" : (i === pCount - 1 ? "Gas Giant" : "Rocky"),
          habitable: isHab
        });
      }
      const bCount = sys.asteroidBelts || 0;
      for (let b = 0; b < bCount; b++) {
        locs.push({
          name: b === 0 ? `${sys.name} Asteroid Belt` : `${sys.name} Asteroid Belt ${b + 1}`,
          kind: "asteroid_belt",
          type: "Asteroid Belt",
          habitable: false
        });
      }
    }
    return locs;
  }

  function evaluateFacilityPlacement(fac, loc, sysBldgs) {
    if (!loc) return { allowed: false, reason: "Select a planet or asteroid belt first." };
    const locKey = loc.name.toLowerCase();
    const atLoc = (sysBldgs || []).filter(b => b.state && String(b.state.planet || "").trim().toLowerCase() === locKey);
    const hasActiveColony = atLoc.some(b => b.buildingType === "colony" && (b.status || "ACTIVE") === "ACTIVE");
    const hasAnyColony = atLoc.some(b => b.buildingType === "colony");
    const hasActiveOutpost = atLoc.some(b => b.buildingType === "outpost" && (b.status || "ACTIVE") === "ACTIVE");
    const hasAnyOutpost = atLoc.some(b => b.buildingType === "outpost");
    const req = fac.requires || "colony";

    if (req === "any_body") {
      if (hasAnyOutpost) return { allowed: false, reason: "An Outpost already exists or is under construction here." };
      return { allowed: true, reason: "" };
    }
    if (req === "habitable_planet") {
      if (loc.kind !== "planet" || !loc.habitable) return { allowed: false, reason: "Requires a habitable planet." };
      if (hasAnyColony) return { allowed: false, reason: "A Colony already exists or is under construction here." };
      return { allowed: true, reason: "" };
    }
    if (req === "colony_or_outpost") {
      if (!hasActiveColony && !hasActiveOutpost) {
        return { allowed: false, reason: "Requires an active Colony or Outpost at this location." };
      }
      return { allowed: true, reason: "" };
    }
    if (loc.kind !== "planet" || !hasActiveColony) {
      if (hasActiveOutpost) {
        return { allowed: false, reason: "Outposts can only build Mining Stations; requires an active Colony." };
      }
      return { allowed: false, reason: "Requires an active Colony on this planet." };
    }
    return { allowed: true, reason: "" };
  }

  function getFacilityCatalog() {
    if (state.campaign && Array.isArray(state.campaign.facilityCatalog) && state.campaign.facilityCatalog.length > 0) {
      return state.campaign.facilityCatalog;
    }
    return DEFAULT_FACILITY_CATALOG;
  }

  function canBuildInSystem() {
    return !!(state.campaign && state.campaign.phase === "campaign_orders");
  }

  function showSmStatus(msg) {
    const $s = $("#cpSmStatus");
    if (!msg) {
      $s.attr("hidden", true).text("");
    } else {
      $s.removeAttr("hidden").text(msg);
    }
  }

  function openSystemManageModal(systemId, tab, planetName) {
    if (!state.campaign || !systemId) return;
    state.sysMgmtSystemId = systemId;
    state.sysMgmtTab = tab || "overview";
    state.sysMgmtPlanetName = planetName || "";
    showSmStatus("");
    $("#cpSystemManageModal").removeAttr("hidden");
    const myFaction = state.campaign.mySlot ? state.campaign.mySlot.faction : null;
    if (myFaction && state.sysMgmtTab === "shipyard") {
      loadFactionShipCatalog(myFaction);
    }
    renderSystemManageModal();
  }

  function closeSystemManageModal() {
    $("#cpSystemManageModal").attr("hidden", true);
    showSmStatus("");
  }

  function queueShipBuild(systemId, ship) {
    if (!canBuildInSystem()) {
      showSmStatus("Ships can only be queued for construction during the Orders phase.");
      return;
    }
    $.ajax({
      url: "campaignApi.php",
      method: "POST",
      contentType: "application/json",
      data: JSON.stringify({
        action: "queue_ship_build",
        campaignId: state.campaignId,
        systemId,
        phpclass: ship.phpclass,
        shipClass: ship.shipClass,
        name: ship.shipClass,
        pointCost: ship.pointCost
      })
    })
      .done(res => {
        showSmStatus(`Queued ${ship.shipClass} (${res.turnsRemaining || 1} turn(s)). Treasury: ${res.treasury} pts.`);
        loadCampaign();
      })
      .fail(xhr => {
        const msg = (xhr.responseJSON && xhr.responseJSON.error) ? xhr.responseJSON.error : "Could not queue ship build.";
        showSmStatus(msg);
      });
  }

  function cancelShipBuild(shipId, label) {
    $.ajax({
      url: "campaignApi.php",
      method: "POST",
      contentType: "application/json",
      data: JSON.stringify({
        action: "cancel_ship_build",
        campaignId: state.campaignId,
        shipId
      })
    })
      .done(res => {
        showSmStatus(`Cancelled ${label} (+${res.refunded || 0} pts refunded).`);
        loadCampaign();
      })
      .fail(xhr => {
        const msg = (xhr.responseJSON && xhr.responseJSON.error) ? xhr.responseJSON.error : "Could not cancel build order.";
        showSmStatus(msg);
      });
  }

  function queueFacilityBuild(systemId, buildingType, customName, planetLabel) {
    if (!canBuildInSystem()) {
      showSmStatus("Facilities can only be queued for construction during the Orders phase.");
      return;
    }
    $.ajax({
      url: "campaignApi.php",
      method: "POST",
      contentType: "application/json",
      data: JSON.stringify({
        action: "queue_facility_build",
        campaignId: state.campaignId,
        systemId,
        buildingType,
        name: customName || "",
        planet: planetLabel || null
      })
    })
      .done(res => {
        showSmStatus(`Queued facility construction (${res.turnsRemaining || 1} turn(s)). Treasury: ${res.treasury} pts.`);
        loadCampaign();
      })
      .fail(xhr => {
        const msg = (xhr.responseJSON && xhr.responseJSON.error) ? xhr.responseJSON.error : "Could not queue facility build.";
        showSmStatus(msg);
      });
  }

  function cancelFacilityBuild(buildingId, label) {
    $.ajax({
      url: "campaignApi.php",
      method: "POST",
      contentType: "application/json",
      data: JSON.stringify({
        action: "cancel_facility_build",
        campaignId: state.campaignId,
        buildingId
      })
    })
      .done(res => {
        showSmStatus(`Cancelled ${label} (+${res.refunded || 0} pts refunded).`);
        loadCampaign();
      })
      .fail(xhr => {
        const msg = (xhr.responseJSON && xhr.responseJSON.error) ? xhr.responseJSON.error : "Could not cancel facility build.";
        showSmStatus(msg);
      });
  }

  function renderSystemManageModal() {
    if (!state.campaign || !state.sysMgmtSystemId) return;
    const systems = (state.campaign.mapConfig && state.campaign.mapConfig.systems) || [];
    const sys = systems.find(s => s.id === state.sysMgmtSystemId);
    if (!sys) return;

    const mine = isMySystem(sys);
    const ordersOpen = canBuildInSystem();
    const treasury = state.campaign.mySlot ? (state.campaign.mySlot.treasury || 0) : 0;
    const myColor = getPlayerColor(state.userId);
    const sysBldgs = (state.campaign.buildings || []).filter(b => b.systemId === sys.id && b.playerId === state.userId);
    const activeBldgs = sysBldgs.filter(b => (b.status || "ACTIVE") !== "IN_BUILD");
    const inBuildBldgs = sysBldgs.filter(b => b.status === "IN_BUILD");
    const activeYards = activeBldgs.filter(b => b.buildingType === "shipyard");
    const inBuildShips = (state.campaign.unassignedShips || []).filter(
      s => s.playerId === state.userId && s.status === "IN_BUILD" && s.systemId === sys.id
    );

    $("#cpSmTitle").text(sys.name);
    $("#cpSmTreasuryBadge").text(`${treasury} pts`);
    $("#cpSmTabs .cp-sm-tab").each(function () {
      $(this).toggleClass("is-active", $(this).attr("data-sm-tab") === state.sysMgmtTab);
    });

    const $body = $("#cpSmBody").empty();
    const econRules = (state.campaign && state.campaign.economyRules) || {
      foundOutpostCost: 200,
      upgradeOutpostToColonyCost: 600,
      colonyBaseIncome: 150,
    };
    const colLevel = sys.colonyLevel || (sys.isHomeworld ? "HOMEWORLD" : (sys.ownerPlayerId ? "COLONY" : "NONE"));
    const colLabelMap = { HOMEWORLD: "Homeworld", COLONY: "Colony", OUTPOST: "Outpost", NONE: "Unclaimed" };
    const colLabel = colLabelMap[colLevel] || colLevel;
    const qLabel = sys.planetQualityLabel || "Standard";
    const qMult = typeof sys.planetQualityMultiplier === "number" ? sys.planetQualityMultiplier : 1.0;
    const netInc = typeof sys.netIncome === "number" ? sys.netIncome : 0;
    const netIncText = netInc > 0 ? `+${netInc} pts/turn` : (netInc < 0 ? `${netInc} pts/turn` : "0 pts/turn");

    if (!mine) {
      if (!sys.ownerPlayerId) {
        const potentialColonyInc = Math.round((econRules.colonyBaseIncome || 150) * qMult);
        const foundCost = econRules.foundOutpostCost || 200;
        const canFound = ordersOpen && treasury >= foundCost;
        $body.append(`
          <div class="cp-detail-kv-grid" style="margin-bottom:10px;">
            <div class="cp-detail-kv"><span>Status</span><strong>Unclaimed</strong></div>
            <div class="cp-detail-kv"><span>Planet Quality</span><strong>${escapeHtml(qLabel)} (${qMult.toFixed(1)}&times;)</strong></div>
            <div class="cp-detail-kv"><span>Potential Colony Income</span><strong>+${potentialColonyInc} pts/turn</strong></div>
            <div class="cp-detail-kv"><span>Outpost Upkeep</span><strong>-${econRules.outpostUpkeep || 50} pts/turn</strong></div>
          </div>
        `);
        const $foundBtn = $('<button type="button" class="cp-btn-primary"></button>')
          .text(`Found Outpost (${foundCost} pts)`)
          .prop("disabled", !canFound)
          .attr("title", !ordersOpen ? "Available during 3. Orders phase" : (treasury < foundCost ? "Insufficient treasury" : `Claim ${sys.name} as an Outpost`))
          .on("click", () => foundOutpostAtSystem(sys));
        $body.append($('<div style="margin-top:8px;"></div>').append($foundBtn));
      } else {
        $body.append('<div class="cp-empty">You can only manage star systems that belong to your empire.</div>');
      }
      return;
    }

    if (!ordersOpen) {
      $body.append('<div class="cp-sm-banner">Construction orders can only be queued or cancelled during the <strong>3. Orders</strong> phase. You can still inspect system facilities and queues below.</div>');
    }

    if (state.sysMgmtTab === "overview") {
      $body.append(`
        <div class="cp-detail-kv-grid" style="margin-bottom:10px;">
          <div class="cp-detail-kv"><span>Colony Tier</span><strong>${escapeHtml(colLabel)}</strong></div>
          <div class="cp-detail-kv"><span>Planet Quality</span><strong>${escapeHtml(qLabel)} (${qMult.toFixed(1)}&times;)</strong></div>
          <div class="cp-detail-kv"><span>Net Income</span><strong>${escapeHtml(netIncText)}</strong></div>
          <div class="cp-detail-kv"><span>Shipyards</span><strong>${activeYards.length} Active</strong></div>
          <div class="cp-detail-kv"><span>Coordinates</span><strong>(${sys.x}, ${sys.y})</strong></div>
          <div class="cp-detail-kv"><span>Planets</span><strong>${sys.planets || 0} (${sys.habitablePlanets || 0} Hab)</strong></div>
        </div>
      `);

      if (colLevel === "OUTPOST") {
        const upgCost = econRules.upgradeOutpostToColonyCost || 600;
        const projInc = Math.round((econRules.colonyBaseIncome || 150) * qMult);
        const canUpgrade = ordersOpen && treasury >= upgCost;
        const $upgRow = $('<div class="cp-sm-banner" style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;"></div>');
        $upgRow.append(`<span>Outpost costs <strong>-${econRules.outpostUpkeep || 50} pts/turn</strong>. Upgrade to Colony for <strong>+${projInc} pts/turn</strong>.</span>`);
        $('<button type="button" class="cp-btn-primary"></button>')
          .text(`Upgrade to Colony (${upgCost} pts)`)
          .prop("disabled", !canUpgrade)
          .attr("title", !ordersOpen ? "Available during 3. Orders phase" : (treasury < upgCost ? "Insufficient treasury" : `Upgrade ${sys.name} to a Colony`))
          .on("click", () => upgradeColonyAtSystem(sys))
          .appendTo($upgRow);
        $body.append($upgRow);
      }

      $body.append(`<div class="cp-detail-section-title">Active Build Queue (${inBuildShips.length + inBuildBldgs.length})</div>`);
      const $qList = $('<div class="cp-sm-queue-list"></div>');
      if (inBuildShips.length === 0 && inBuildBldgs.length === 0) {
        $qList.append('<div class="cp-empty">No ships or facilities currently under construction in this system.</div>');
      } else {
        inBuildShips.forEach(sh => {
          const $row = $('<div class="cp-sm-queue-row"></div>');
          $row.append(
            $('<div></div>').html(`<strong>${escapeHtml(sh.name)}</strong> <small style="color:var(--fv-text-dim);">(${escapeHtml(sh.shipClass)} · ${sh.pointCost} pts · ${sh.turnsRemaining || 1} turn(s) left)</small>`)
          );
          if (ordersOpen) {
            $('<button type="button" class="cp-mini-btn">Cancel &amp; Refund</button>')
              .on("click", () => cancelShipBuild(sh.id, sh.name))
              .appendTo($row);
          }
          $qList.append($row);
        });
        inBuildBldgs.forEach(b => {
          const bIcon = normalizeBuildingIconType(b.buildingType);
          const planetNote = b.state && b.state.planet ? ` · ${b.state.planet}` : "";
          const $row = $('<div class="cp-sm-queue-row"></div>');
          $row.append(
            $('<div style="display:inline-flex;align-items:center;gap:6px;"></div>')
              .html(`${getIconSvg(bIcon, myColor, 15)}<span><strong>${escapeHtml(b.name)}</strong> <small style="color:var(--fv-text-dim);">(${b.turnsRemaining || 1} turn(s) left${escapeHtml(planetNote)})</small></span>`)
          );
          if (ordersOpen) {
            $('<button type="button" class="cp-mini-btn">Cancel &amp; Refund</button>')
              .on("click", () => cancelFacilityBuild(b.id, b.name))
              .appendTo($row);
          }
          $qList.append($row);
        });
      }
      $body.append($qList);

      $body.append(`<div class="cp-detail-section-title" style="margin-top:12px;">Operational Facilities (${activeBldgs.length})</div>`);
      const $fList = $('<div class="cp-sm-queue-list"></div>');
      if (activeBldgs.length === 0) {
        $fList.append('<div class="cp-empty">No operational facilities in this system yet.</div>');
      } else {
        activeBldgs.forEach(b => {
          const bIcon = normalizeBuildingIconType(b.buildingType);
          const planetNote = b.state && b.state.planet ? ` · ${b.state.planet}` : "";
          const $row = $('<div class="cp-sm-queue-row"></div>');
          $row.append(
            $('<div style="display:inline-flex;align-items:center;gap:6px;"></div>')
              .html(`${getIconSvg(bIcon, myColor, 15)}<span><strong>${escapeHtml(b.name)}</strong> <small style="color:var(--fv-text-dim);">(${escapeHtml(ICON_META[bIcon] ? ICON_META[bIcon].label : b.buildingType)}${escapeHtml(planetNote)})</small></span>`),
            $('<span class="cp-outliner-meta" style="margin:0;"></span>').text(`${b.hullPercent || 100}% Hull`)
          );
          $fList.append($row);
        });
      }
      $body.append($fList);
      return;
    }

    if (state.sysMgmtTab === "shipyard") {
      if (activeYards.length === 0) {
        const $noYard = $('<div class="cp-empty"></div>').text("This system does not have an operational Starship Yard yet.");
        const $goFac = $('<button type="button" class="cp-mini-btn cp-mini-btn--accent" style="margin-top:8px;">Go to Facilities to Build a Starship Yard</button>')
          .on("click", () => {
            state.sysMgmtTab = "facilities";
            renderSystemManageModal();
          });
        $body.append($noYard, $goFac);
        return;
      }

      const commandedFleets = (state.campaign.fleets || []).filter(
        f => f.playerId === state.userId && f.commander && !f.reinforceTargetFleetId && (f.status || "ACTIVE") === "ACTIVE"
      );
      const $reinfSel = $('<select id="cpSmReinforceTarget" class="cp-stance-select" style="max-width:260px;"></select>');
      $('<option value="">Deploy at Shipyard (Manual)</option>').appendTo($reinfSel);
      commandedFleets.forEach(fl => {
        const rLbl = fl.commander.rank === "RAID_COMMANDER" ? "Raid" : "Adm";
        $("<option></option>")
          .val(fl.id)
          .text(`Auto-Reinforce → ${fl.name} (${rLbl}: ${fl.commander.name})`)
          .appendTo($reinfSel);
      });

      const $launchCard = $('<div class="cp-sm-card" style="margin-bottom:12px;"></div>');
      $launchCard.append(
        $('<div class="cp-sm-card-head"></div>').append(
          $('<span class="cp-sm-card-title"></span>').html(`${getIconSvg("shipyard", myColor, 16)}<span>Fiery Void Fleet Selector</span>`),
          $('<span class="cp-pill cp-pill--gold" style="font-size:10px;padding:1px 6px;"></span>').text(`Treasury: ${treasury} pts`)
        ),
        $('<div class="cp-sm-card-desc"></div>').text(
          "Select starships in the full Fiery Void Fleet Builder (1 turn). Optionally designate a Commander-led fleet to auto-launch completed ships as a flank-speed Reinforcement Convoy (defends via CPU if intercepted)."
        ),
        $('<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:6px 0 8px;"></div>').append(
          '<span class="cp-outliner-meta" style="margin:0;">Destination on Completion:</span>',
          $reinfSel
        ),
        $('<div class="cp-sm-card-foot"></div>').append(
          $('<span class="cp-outliner-meta" style="margin:0;"></span>').text(`${activeYards.length} Operational Shipyard(s)`),
          $('<button type="button" class="cp-mini-btn cp-mini-btn--accent">Open FV Fleet Selector (Build Ships)</button>')
            .prop("disabled", !ordersOpen)
            .attr("title", ordersOpen ? `Open FV Fleet Selector for ${sys.name}` : "Ship construction orders can only be placed during the Orders phase.")
            .on("click", () => {
              const targetFid = $reinfSel.val();
              const builderUrl = `gamelobby.php?campaignId=${state.campaignId}&buildSystemId=${sys.id}${targetFid ? `&reinforceTargetFleetId=${encodeURIComponent(targetFid)}` : ""}`;
              window.location.href = builderUrl;
            })
        )
      );
      $body.append($launchCard);

      $body.append(`<div class="cp-detail-section-title">Ships in Build Queue (${inBuildShips.length})</div>`);
      const $qList = $('<div class="cp-sm-queue-list"></div>');
      if (inBuildShips.length === 0) {
        $qList.append('<div class="cp-empty">No ships currently queued at this Shipyard.</div>');
      } else {
        const allMyFleetsMap = new Map((state.campaign.fleets || []).filter(f => f.playerId === state.userId).map(f => [f.id, f]));
        inBuildShips.forEach(sh => {
          const tFl = sh.reinforceTargetFleetId ? allMyFleetsMap.get(sh.reinforceTargetFleetId) : null;
          const reinfNote = sh.reinforceTargetFleetId
            ? ` · <span style="color:#6ad4ff;">→ Reinforce ${escapeHtml(tFl ? tFl.name : ("Fleet #" + sh.reinforceTargetFleetId))}</span>`
            : "";
          const $row = $('<div class="cp-sm-queue-row"></div>');
          $row.append(
            $('<div></div>').html(`<strong>${escapeHtml(sh.name)}</strong> <small style="color:var(--fv-text-dim);">(${escapeHtml(sh.shipClass)} · ${sh.pointCost} pts · ${sh.turnsRemaining || 1} turn(s) left${reinfNote})</small>`)
          );
          if (ordersOpen) {
            $('<button type="button" class="cp-mini-btn">Cancel &amp; Refund</button>')
              .on("click", () => cancelShipBuild(sh.id, sh.name))
              .appendTo($row);
          }
          $qList.append($row);
        });
      }
      $body.append($qList);
      return;
    }

    // Facilities & Planets tab (planets & asteroid belts; enforces Colony & Outpost placement rules)
    const locations = getSystemBuildLocations(sys);
    const activeColonySet = new Set(
      activeBldgs
        .filter(b => b.buildingType === "colony" && b.state && b.state.planet)
        .map(b => String(b.state.planet).trim().toLowerCase())
    );
    const activeOutpostSet = new Set(
      activeBldgs
        .filter(b => b.buildingType === "outpost" && b.state && b.state.planet)
        .map(b => String(b.state.planet).trim().toLowerCase())
    );

    if (!state.sysMgmtPlanetName || !locations.some(l => l.name === state.sysMgmtPlanetName)) {
      const firstColony = locations.find(l => activeColonySet.has(l.name.toLowerCase()));
      const firstOutpost = locations.find(l => activeOutpostSet.has(l.name.toLowerCase()));
      state.sysMgmtPlanetName = (firstColony || firstOutpost || locations[0] || { name: "" }).name;
    }

    const $optsRow = $('<div class="cp-sm-filter-row"></div>');
    const $planetSel = $('<select id="cpSmPlanetSelect" class="cp-stance-select" style="padding:5px 8px;font-size:11.5px;"></select>')
      .on("change", function () {
        state.sysMgmtPlanetName = $(this).val() || "";
        renderSystemManageModal();
      });
    locations.forEach(loc => {
      const k = loc.name.toLowerCase();
      const tags = [];
      if (activeColonySet.has(k)) tags.push("Colony");
      if (activeOutpostSet.has(k)) tags.push("Outpost");
      if (loc.kind === "asteroid_belt") tags.push("Asteroid Belt");
      else {
        tags.push(loc.type || "World");
        if (loc.habitable) tags.push("Hab");
      }
      $("<option></option>")
        .val(loc.name)
        .text(`${loc.name} (${tags.join(" · ")})`)
        .prop("selected", state.sysMgmtPlanetName === loc.name)
        .appendTo($planetSel);
    });
    const $nameInput = $('<input id="cpSmFacilityName" type="text" class="cp-sm-search" placeholder="Optional custom facility name...">');
    $optsRow.append($planetSel, $nameInput);
    $body.append($optsRow);

    const selectedLoc = locations.find(l => l.name === state.sysMgmtPlanetName) || null;
    const $grid = $('<div class="cp-sm-grid"></div>');
    getFacilityCatalog().filter(fac => !fac.upgradeOnly && fac.type !== "fleet_hq").forEach(fac => {
      const bIcon = normalizeBuildingIconType(fac.type);
      const canAfford = treasury >= fac.cost;
      const check = evaluateFacilityPlacement(fac, selectedLoc, sysBldgs);
      const disabled = !ordersOpen || !canAfford || !check.allowed;
      const tip = !ordersOpen
        ? "Available during Orders phase only"
        : (!check.allowed ? check.reason : (!canAfford ? "Insufficient treasury" : `Queue ${fac.label} at ${selectedLoc.name} for ${fac.cost} pts`));

      const $card = $('<div class="cp-sm-card"></div>');
      if (!check.allowed) $card.css("opacity", "0.62");
      $card.append(
        $('<div class="cp-sm-card-head"></div>').append(
          $('<span class="cp-sm-card-title"></span>').html(`${getIconSvg(bIcon, myColor, 16)}<span>${escapeHtml(fac.label)}</span>`),
          $('<span class="cp-pill cp-pill--gold" style="font-size:10px;padding:1px 6px;"></span>').text(`${fac.cost} pts`)
        ),
        $('<div class="cp-sm-card-desc"></div>').text(fac.description || ""),
        !check.allowed
          ? $('<div class="cp-outliner-meta" style="color:#ff9f43;margin:4px 0 0;"></div>').text(check.reason)
          : "",
        $('<div class="cp-sm-card-foot"></div>').append(
          $('<span class="cp-outliner-meta" style="margin:0;"></span>').text(`Build time: ${fac.turns || 1} turn(s)`),
          $('<button type="button" class="cp-mini-btn cp-mini-btn--accent">Queue Build</button>')
            .prop("disabled", disabled)
            .attr("title", tip)
            .on("click", () => {
              const pLabel = $planetSel.val() || "";
              const customName = ($nameInput.val() || "").trim();
              queueFacilityBuild(sys.id, fac.type, customName, pLabel);
            })
        )
      );
      $grid.append($card);
    });
    $body.append($grid);
  }

  function foundOutpostAtSystem(sys) {
    if (!sys) return;
    $.ajax({
      url: "campaignApi.php",
      method: "POST",
      contentType: "application/json",
      data: JSON.stringify({
        action: "found_outpost",
        campaignId: state.campaignId,
        systemId: sys.id,
      }),
    })
      .done(res => {
        showSmStatus(`Founded Outpost at ${sys.name} (-${res.cost} pts). Treasury: ${res.treasury} pts.`);
        loadCampaign(false);
      })
      .fail(xhr => {
        const msg = (xhr.responseJSON && xhr.responseJSON.error) || "Failed to found outpost.";
        showSmStatus(msg, true);
      });
  }

  function upgradeColonyAtSystem(sys) {
    if (!sys) return;
    $.ajax({
      url: "campaignApi.php",
      method: "POST",
      contentType: "application/json",
      data: JSON.stringify({
        action: "upgrade_colony",
        campaignId: state.campaignId,
        systemId: sys.id,
      }),
    })
      .done(res => {
        showSmStatus(`Upgraded ${sys.name} to Colony (-${res.cost} pts, +${res.netIncome}/turn). Treasury: ${res.treasury} pts.`);
        loadCampaign(false);
      })
      .fail(xhr => {
        const msg = (xhr.responseJSON && xhr.responseJSON.error) || "Failed to upgrade colony.";
        showSmStatus(msg, true);
      });
  }

  // ── Economy Ledger Modal (Income, Expenses, Repairs, Builds & Projections) ──
  function computeFleetHqUpkeepClient(activeHqCount, rules) {
    const r = rules || {};
    const maxLvl = Math.max(1, parseInt(r.fleetHqMaxLevel, 10) || 4);
    const level = Math.max(1, Math.min(maxLvl, 1 + Math.max(0, activeHqCount)));
    const basePts = Number(r.baseFleetPoints) || 3000;
    const sizeBonus = Number(r.fleetHqSizeBonus) || 500;
    const maxCapPts = Number(r.maxFleetPoints) || (basePts + (maxLvl - 1) * sizeBonus);
    const basePct = typeof r.fleetHqUpkeepBasePct === "number" ? r.fleetHqUpkeepBasePct : 2;
    let pct = 0;
    if (level > 1 && basePct > 0) {
      for (let i = 0; i < (level - 1); i++) {
        pct += (basePct + i);
      }
    }
    return {
      fleetHqLevel: level,
      maxFleets: level,
      maxFleetPoints: basePts + (level - 1) * sizeBonus,
      fleetHqUpkeepPct: Number(pct.toFixed(2)),
      fleetHqUpkeep: Math.round(maxCapPts * (pct / 100))
    };
  }

  function computeEconomyLedger(camp, userId) {
    const rules = (camp && camp.economyRules) || {
      initialFleetPoints: 3000,
      baseFleetPoints: 3000,
      maxFleetPoints: 4500,
      fleetHqSizeBonus: 500,
      fleetHqMaxLevel: 4,
      fleetHqUpkeepBasePct: 2,
      shipUpkeepRate: 0.10,
      systemDefenseCap: 800,
      outpostUpkeep: 50,
      colonyBaseIncome: 150,
      homeworldIncome: 400
    };
    const upkeepRate = typeof rules.shipUpkeepRate === "number" ? rules.shipUpkeepRate : 0.10;
    const systems = (camp && camp.mapConfig && camp.mapConfig.systems) || [];
    const sysNameById = new Map();
    systems.forEach(s => sysNameById.set(s.id, s.name));

    const mySystems = systems.filter(s => s.ownerPlayerId === userId);
    const myBuildings = (camp && camp.buildings || []).filter(b => b.playerId === userId);
    const activeBuildings = myBuildings.filter(b => (b.status || "ACTIVE") !== "IN_BUILD");
    const inBuildBuildings = myBuildings.filter(b => b.status === "IN_BUILD");

    const facCatalogMap = new Map();
    ((camp && camp.facilityCatalog) || []).forEach(fc => facCatalogMap.set(fc.type, fc));

    let homeworldIncome = 0;
    let colonyIncome = 0;
    let outpostUpkeep = 0;
    let homeworldCount = 0;
    let colonyCount = 0;
    let outpostCount = 0;

    const systemRows = mySystems.map(s => {
      const colLevel = s.colonyLevel || (s.isHomeworld ? "HOMEWORLD" : "COLONY");
      const netInc = typeof s.netIncome === "number"
        ? s.netIncome
        : (colLevel === "HOMEWORLD" ? (rules.homeworldIncome || 400) : (colLevel === "OUTPOST" ? -(rules.outpostUpkeep || 50) : (rules.colonyBaseIncome || 150)));
      if (colLevel === "HOMEWORLD") {
        homeworldCount++;
        homeworldIncome += netInc;
      } else if (colLevel === "OUTPOST") {
        outpostCount++;
        outpostUpkeep += Math.abs(netInc);
      } else {
        colonyCount++;
        colonyIncome += netInc;
      }
      const bCount = activeBuildings.filter(b => b.systemId === s.id).length;
      return {
        id: s.id,
        name: s.name,
        colonyLevel: colLevel,
        qualityLabel: s.planetQualityLabel || "Standard",
        qualityMult: typeof s.planetQualityMultiplier === "number" ? s.planetQualityMultiplier : 1.0,
        facilityCount: bCount,
        netIncome: netInc
      };
    });

    const grossIncome = homeworldIncome + colonyIncome;

    // Active Fleet HQ & Government Capital stats (prefer server-computed myEconomy when available)
    const srvEcon = (camp && camp.myEconomy && camp.mySlot && camp.mySlot.playerId === userId) ? camp.myEconomy : null;
    const activeHqCount = srvEcon && typeof srvEcon.fleetHqLevel === "number"
      ? Math.max(0, srvEcon.fleetHqLevel - 1)
      : activeBuildings.filter(b => b.buildingType === "fleet_hq").length;
    const hqStats = computeFleetHqUpkeepClient(activeHqCount, rules);
    if (srvEcon) {
      hqStats.maxAdmirals = srvEcon.maxAdmirals || hqStats.fleetHqLevel;
      hqStats.maxRaidCommanders = srvEcon.maxRaidCommanders || hqStats.fleetHqLevel;
      hqStats.raidFleetPoints = srvEcon.raidFleetPoints || (rules.raidFleetPoints || 1200);
      hqStats.fleetHqNextCost = srvEcon.fleetHqNextCost !== undefined ? srvEcon.fleetHqNextCost : null;
    }
    const govStats = srvEcon ? {
      govCapitalLevel: srvEcon.govCapitalLevel || 1,
      govCapitalMaxLevel: srvEcon.govCapitalMaxLevel || 4,
      govCapitalNextCost: srvEcon.govCapitalNextCost !== undefined ? srvEcon.govCapitalNextCost : null,
      govCapitalUpkeep: srvEcon.govCapitalUpkeep || 0,
      bpUsed: srvEcon.bpUsed || 0,
      bpCap: srvEcon.bpCap || 8,
      bpExcess: srvEcon.bpExcess || 0,
      bureaucracyCount: srvEcon.bureaucracyCount || 0,
      overextensionPenaltyPct: srvEcon.overextensionPenaltyPct || 0,
      overextensionPenalty: srvEcon.overextensionPenalty || 0
    } : {
      govCapitalLevel: 1,
      govCapitalMaxLevel: 4,
      govCapitalNextCost: 400,
      govCapitalUpkeep: 0,
      bpUsed: colonyCount * 3 + outpostCount,
      bpCap: 8,
      bpExcess: 0,
      bureaucracyCount: 0,
      overextensionPenaltyPct: 0,
      overextensionPenalty: 0
    };

    // Fleets & Ships
    const myFleets = (camp && camp.fleets || []).filter(f => f.playerId === userId && (f.status || "ACTIVE") === "ACTIVE");
    const myUnassigned = (camp && camp.unassignedShips || []).filter(s => s.playerId === userId);
    const inBuildShips = myUnassigned.filter(s => s.status === "IN_BUILD");
    const activeUnassigned = myUnassigned.filter(s => s.status !== "IN_BUILD" && s.status !== "DESTROYED");

    let mobileFleetCount = 0;
    let sdfFleetCount = 0;
    let mobileFleetPts = 0;
    let sdfFleetPts = 0;
    const damagedUnits = [];

    const fleetRows = myFleets.map(f => {
      const stanceKey = String(f.stance || "COMBAT_READY").toUpperCase();
      const isSdf = stanceKey === "SYSTEM_DEFENSE";
      const liveShips = (f.ships || []).filter(sh => String(sh.status || "").toUpperCase() !== "DESTROYED" && String(sh.status || "").toUpperCase() !== "IN_BUILD");
      const pts = liveShips.reduce((acc, sh) => acc + (Number(sh.pointCost) || 0), 0);
      if (isSdf) {
        sdfFleetCount++;
        sdfFleetPts += pts;
      } else {
        mobileFleetCount++;
        mobileFleetPts += pts;
      }
      liveShips.forEach(sh => {
        const hp = typeof sh.hullPercent === "number" ? sh.hullPercent : 100;
        const destroyedSecs = (sh.state && Array.isArray(sh.state.destroyedSections)) ? sh.state.destroyedSections : [];
        if (hp < 100 || destroyedSecs.length > 0) {
          const inSup = sh.inSupply !== false;
          const atYard = activeBuildings.some(b => b.systemId === f.systemId && b.buildingType === "shipyard");
          const needsYard = destroyedSecs.length > 0 && !atYard;
          damagedUnits.push({
            kind: "Ship",
            name: sh.name,
            detail: `${sh.shipClass} (${f.name})${destroyedSecs.length > 0 ? ` · ${destroyedSecs.length} destroyed sec` : ""}`,
            systemName: sysNameById.get(f.systemId) || `System #${f.systemId}`,
            hullPercent: hp,
            inSupply: inSup,
            needsShipyard: needsYard,
            estTurns: (inSup && !needsYard) ? Math.max(1, Math.ceil((100 - hp) / 25)) : null
          });
        }
      });
      return {
        id: f.id,
        name: f.name,
        isSdf,
        stance: stanceKey,
        systemName: sysNameById.get(f.systemId) || `System #${f.systemId}`,
        shipCount: liveShips.length,
        points: pts,
        cap: isSdf ? (rules.systemDefenseCap || 800) : hqStats.maxFleetPoints,
        upkeep: Math.round(pts * upkeepRate)
      };
    });

    const unassignedActivePts = activeUnassigned.reduce((acc, sh) => acc + (Number(sh.pointCost) || 0), 0);
    activeUnassigned.forEach(sh => {
      const hp = typeof sh.hullPercent === "number" ? sh.hullPercent : 100;
      if (hp < 100) {
        const inSup = sh.inSupply !== false;
        damagedUnits.push({
          kind: "Ship",
          name: sh.name,
          detail: `${sh.shipClass} (Unassigned)`,
          systemName: sh.systemId ? (sysNameById.get(sh.systemId) || `System #${sh.systemId}`) : "Shipyard",
          hullPercent: hp,
          inSupply: inSup,
          estTurns: inSup ? Math.ceil((100 - hp) / 25) : null
        });
      }
    });

    activeBuildings.forEach(b => {
      const hp = typeof b.hullPercent === "number" ? b.hullPercent : 100;
      if (hp < 100) {
        const inSup = b.inSupply !== false;
        damagedUnits.push({
          kind: "Facility",
          name: b.name,
          detail: (facCatalogMap.get(b.buildingType) || {}).label || b.buildingType,
          systemName: sysNameById.get(b.systemId) || `System #${b.systemId}`,
          hullPercent: hp,
          inSupply: inSup,
          estTurns: inSup ? Math.ceil((100 - hp) / 25) : null
        });
      }
    });

    const totalActiveShipPts = mobileFleetPts + sdfFleetPts + unassignedActivePts;
    const mobileShipUpkeep = Math.round(mobileFleetPts * upkeepRate);
    const sdfShipUpkeep = Math.round(sdfFleetPts * upkeepRate);
    const unassignedShipUpkeep = Math.round(unassignedActivePts * upkeepRate);
    const totalShipUpkeep = Math.round(totalActiveShipPts * upkeepRate);
    const totalExpenses = outpostUpkeep + hqStats.fleetHqUpkeep + govStats.govCapitalUpkeep + govStats.overextensionPenalty + totalShipUpkeep;
    const netIncome = grossIncome - totalExpenses;

    // Construction queues
    const shipBuildRows = inBuildShips.map(sh => ({
      id: sh.id,
      name: sh.name,
      shipClass: sh.shipClass,
      systemName: sh.systemId ? (sysNameById.get(sh.systemId) || `System #${sh.systemId}`) : "Shipyard",
      pointCost: Number(sh.pointCost) || 0,
      turnsRemaining: Math.max(1, Number(sh.turnsRemaining) || 1),
      futureUpkeep: Math.round((Number(sh.pointCost) || 0) * upkeepRate)
    }));

    const facilityBuildRows = inBuildBuildings.map(b => {
      const fc = facCatalogMap.get(b.buildingType) || {};
      const cost = (b.state && typeof b.state.cost === "number") ? b.state.cost : (fc.cost || 0);
      const turns = (b.state && typeof b.state.turnsRemaining === "number") ? Math.max(1, b.state.turnsRemaining) : 1;
      return {
        id: b.id,
        name: b.name,
        buildingType: b.buildingType,
        typeLabel: fc.label || b.buildingType,
        systemName: sysNameById.get(b.systemId) || `System #${b.systemId}`,
        cost,
        turnsRemaining: turns
      };
    });

    // Operational facility counts by type
    const facilityCounts = {};
    activeBuildings.forEach(b => {
      const label = (facCatalogMap.get(b.buildingType) || {}).label || b.buildingType;
      facilityCounts[label] = (facilityCounts[label] || 0) + 1;
    });

    // 5-Turn Economy Projection (incorporating queued ship & Fleet HQ completions)
    const currentTurn = Math.max(1, Number(camp && camp.currentTurn) || 1);
    const currentTreasury = (camp && camp.mySlot) ? (Number(camp.mySlot.treasury) || 0) : 0;
    let simTreasury = currentTreasury;
    let simActiveShipPts = totalActiveShipPts;
    let simActiveHqCount = activeHqCount;
    const projections = [];

    for (let step = 0; step < 5; step++) {
      const turnNum = currentTurn + step;
      const events = [];
      if (step > 0) {
        shipBuildRows.forEach(sb => {
          if (sb.turnsRemaining === step) {
            simActiveShipPts += sb.pointCost;
            events.push(`${sb.name} ready (-${sb.futureUpkeep}/t)`);
          }
        });
        facilityBuildRows.forEach(fb => {
          if (fb.turnsRemaining === step) {
            if (fb.buildingType === "fleet_hq") {
              simActiveHqCount++;
              const nextHq = computeFleetHqUpkeepClient(simActiveHqCount, rules);
              events.push(`Fleet HQ Lv ${nextHq.fleetHqLevel} (-${nextHq.fleetHqUpkeep}/t)`);
            } else {
              events.push(`${fb.name} online`);
            }
          }
        });
      }
      const stepHq = computeFleetHqUpkeepClient(simActiveHqCount, rules);
      const stepShipUpkeep = Math.round(simActiveShipPts * upkeepRate);
      const stepExpenses = outpostUpkeep + stepHq.fleetHqUpkeep + govStats.govCapitalUpkeep + govStats.overextensionPenalty + stepShipUpkeep;
      const stepNet = grossIncome - stepExpenses;
      simTreasury = Math.max(0, simTreasury + stepNet);
      projections.push({
        turn: turnNum,
        events,
        gross: grossIncome,
        expenses: stepExpenses,
        net: stepNet,
        endTreasury: simTreasury
      });
    }

    return {
      rules,
      upkeepRate,
      currentTurn,
      currentTreasury,
      homeworldCount,
      colonyCount,
      outpostCount,
      homeworldIncome,
      colonyIncome,
      grossIncome,
      outpostUpkeep,
      hqStats,
      govStats,
      mobileFleetCount,
      sdfFleetCount,
      mobileFleetPts,
      sdfFleetPts,
      unassignedActivePts,
      totalActiveShipPts,
      mobileShipUpkeep,
      sdfShipUpkeep,
      unassignedShipUpkeep,
      totalShipUpkeep,
      totalExpenses,
      netIncome,
      systemRows,
      fleetRows,
      activeUnassigned,
      damagedUnits,
      shipBuildRows,
      facilityBuildRows,
      facilityCounts,
      projections
    };
  }

  // ── Combat Declaration / Resolution Modal ──────────────────────────────────
  function openCombatDeclareModal(systemId) {
    state.combatModalSysId = systemId;
    $("#cpCombatStatus").attr("hidden", true).text("");
    renderCombatDeclareModal();
    $("#cpCombatDeclareModal").removeAttr("hidden");
  }

  function closeCombatDeclareModal() {
    $("#cpCombatDeclareModal").attr("hidden", true);
    state.combatModalSysId = null;
  }

  function submitCombatDeclaration(systemId, choice) {
    const isUndo = (choice === "UNDO");
    const $st = $("#cpCombatStatus").removeAttr("hidden").text(isUndo ? "Undoing declaration..." : `Setting ${choice} declaration...`);
    $.ajax({
      url: "campaignApi.php",
      method: "POST",
      contentType: "application/json",
      data: JSON.stringify({
        action: "submit_combat_declaration",
        campaignId: state.campaignId,
        systemId,
        choice
      })
    })
      .done(res => {
        if (res && res.advanced) {
          closeCombatDeclareModal();
        } else if (isUndo) {
          $st.text("Declaration cleared. Choose Attack or Retreat before clicking End Combat Declaration.");
        } else if (choice === "RETREAT") {
          $st.text("Retreat selected and previewed on the galaxy map. You can undo or change until you click End Combat Declaration.");
        } else {
          $st.text("Attack selected. You can undo or change until you click End Combat Declaration.");
        }
        loadCampaign(false);
      })
      .fail(xhr => {
        const msg = (xhr.responseJSON && xhr.responseJSON.error) || "Failed to update combat declaration.";
        $st.text(msg);
      });
  }

  function createTacticalBattle(systemId, terrainMode) {
    const $st = $("#cpCombatStatus").removeAttr("hidden").text("Generating Fiery Void tactical battle (12-cat simultaneous movement)...");
    $.ajax({
      url: "campaignApi.php",
      method: "POST",
      contentType: "application/json",
      data: JSON.stringify({
        action: "create_tactical_battle",
        campaignId: state.campaignId,
        systemId,
        terrainMode: terrainMode || "system"
      })
    })
      .done(res => {
        $st.text(`Created Fiery Void Battle #${res.tacGameId} (${res.shipCount || 0} ships transferred).`);
        loadCampaign(false);
      })
      .fail(xhr => {
        const msg = (xhr.responseJSON && xhr.responseJSON.error) || "Failed to create Fiery Void tactical battle.";
        $st.text(msg);
      });
  }

  function syncTacticalBattle(systemId) {
    const $st = $("#cpCombatStatus").removeAttr("hidden").text("Checking Fiery Void game state & syncing battle results...");
    $.ajax({
      url: "campaignApi.php",
      method: "POST",
      contentType: "application/json",
      data: JSON.stringify({
        action: "sync_tactical_battle",
        campaignId: state.campaignId,
        systemId
      })
    })
      .done(res => {
        const retCnt = (res.retreatedFleets || []).length;
        const trapCnt = (res.trappedDestroyedFleets || []).length;
        $st.text(`Battle synced: ${res.destroyedShipCount || 0} ship(s) destroyed, ${res.damagedShipCount || 0} damaged, ${retCnt} fleet(s) retreated${trapCnt > 0 ? `, ${trapCnt} trapped & destroyed` : ""}.`);
        loadCampaign(false);
      })
      .fail(xhr => {
        const msg = (xhr.responseJSON && xhr.responseJSON.error) || "Cannot declare combat finished: the Fiery Void game is not yet complete.";
        $st.text(msg);
        window.alert(msg);
      });
  }

  function renderCombatDeclareModal() {
    if (!state.campaign || !state.combatModalSysId) return;
    const contested = (state.campaign.contestedSystems || []).find(cs => cs.systemId === state.combatModalSysId);
    const $body = $("#cpCombatBody").empty();
    if (!contested) {
      $body.append('<div class="cp-empty">This star system is no longer contested.</div>');
      return;
    }

    const isResolution = state.campaign.phase === "campaign_combat_resolution";
    $("#cpCombatKicker").text(isResolution ? "5. Combat Resolution" : "4. Combat Declaration");
    $("#cpCombatTitle").text(`Conflict at ${contested.systemName}`);

    $body.append(`<div class="cp-detail-section-title">Fleets in ${escapeHtml(contested.systemName)}</div>`);
    (contested.fleets || []).forEach(fl => {
      const slot = getSlotByPlayerId(fl.playerId);
      const pName = slot ? (slot.username || "Commander") : `Player #${fl.playerId}`;
      const pFac = slot ? (slot.faction || "") : "";
      const col = getPlayerColor(fl.playerId);
      const isMineFl = fl.playerId === state.userId;
      const isFlOwner = contested.ownerPlayerId && fl.playerId === contested.ownerPlayerId;
      const decl = (isResolution || isMineFl) && contested.declarations ? contested.declarations[fl.playerId] : null;
      const declDisplay = decl === "ATTACK" ? (isFlOwner ? "DEFEND" : "ATTACK") : decl;
      const declTag = declDisplay
        ? `<span class="cp-info-tag" style="border-color:${decl === "ATTACK" ? "#ff6e6e" : "#6ad4ff"};color:${decl === "ATTACK" ? "#ff9b9b" : "#8ee0ff"};">${escapeHtml(declDisplay)}</span>`
        : `<span class="cp-outliner-meta" style="margin:0;">${isMineFl ? "Pending" : "Hidden"}</span>`;
      $body.append(`
        <div class="cp-combat-fleet-row">
          <div>
            <strong><span class="cp-color-dot" style="background:${escapeHtml(col)};"></span>${escapeHtml(fl.name)}</strong>
            <div class="cp-outliner-meta" style="margin:0;">${escapeHtml(pName)}${pFac ? ` · ${escapeHtml(pFac)}` : ""} · ${fl.shipCount} ship(s) · ${Number(fl.pointCost || 0).toLocaleString()} pts</div>
          </div>
          ${declTag}
        </div>
      `);
    });

    if (isResolution) {
      const battle = contested.battle;
      if (!battle || !battle.tacGameId) {
        $body.append(`
          <div class="cp-stance-box" style="margin-top:10px;">
            <div class="cp-stance-desc">
              <strong>Tactical Battle Initializing:</strong> Fiery Void battles are generated automatically at the start of <strong>5. Combat Resolution</strong>. Click Refresh if the game link has not appeared yet.
            </div>
          </div>
        `);
        const $refRow = $('<div style="margin-top:10px;"></div>');
        $('<button type="button" class="cp-mini-btn" style="width:100%;">&#8635; Refresh Battle Status</button>')
          .on("click", () => loadCampaign(false))
          .appendTo($refRow);
        $body.append($refRow);
      } else if (battle.status === "RESOLVED" && battle.resultSummary) {
        const rs = battle.resultSummary;
        const retHtml = (rs.retreatedFleets || []).map(rf =>
          `<div>&#8617; <strong>${escapeHtml(rf.fleetName)}</strong> retreated to <strong>${escapeHtml(rf.toSystemName)}</strong> (${escapeHtml(rf.routeType)})</div>`
        ).join("");
        const trapHtml = (rs.trappedDestroyedFleets || []).map(tf =>
          `<div style="color:#ff6e6e;">&#9760; <strong>${escapeHtml(tf.fleetName)}</strong> unable to retreat &mdash; <strong>DESTROYED</strong></div>`
        ).join("");
        $body.append(`
          <div class="cp-stance-box" style="margin-top:10px;">
            <div class="cp-stance-desc">
              <strong>Battle #${battle.tacGameId} Finished &amp; Imported</strong> (${escapeHtml(battle.terrainSummary || "")})<br>
              Ships Destroyed: <strong>${rs.destroyedShipCount || 0}</strong> &middot; Surviving Damaged: <strong>${rs.damagedShipCount || 0}</strong>
              ${retHtml}${trapHtml}
            </div>
          </div>
        `);
        $body.append(
          `<div style="margin-top:8px;"><a href="${escapeHtml(battle.gameUrl || `game.php?gameid=${battle.tacGameId}`)}" target="_blank" class="cp-btn-link" style="display:inline-block;">View Completed FV Game #${battle.tacGameId}</a></div>`
        );
      } else {
        $body.append(`
          <div class="cp-stance-box" style="margin-top:10px;">
            <div class="cp-stance-desc">
              <strong>Fiery Void Battle #${battle.tacGameId} Active</strong><br>
              <span>${escapeHtml(battle.terrainSummary || "12-Cat Simultaneous Movement")}</span><br>
              ${contested.myInvolved
                ? "Click <strong>Go to Battle</strong> to play in Fiery Void. Once the game is over, click <strong>Declare Combat Finished</strong> to pull all ship damage, losses, and retreats back into the campaign."
                : "Click <strong>Go to Battle</strong> to view or spectate this tactical engagement in Fiery Void."}
            </div>
          </div>
        `);
        const $actRow = $(`<div style="display:grid;grid-template-columns:${contested.myInvolved ? "repeat(2,minmax(0,1fr))" : "1fr"};gap:8px;margin-top:10px;"></div>`);
        $(`<a href="${escapeHtml(battle.gameUrl || `game.php?gameid=${battle.tacGameId}`)}" target="_blank" class="cp-combat-btn cp-combat-btn--attack" style="text-decoration:none;"></a>`)
          .html(`<strong>&#9876; Go to FV Game #${battle.tacGameId}</strong><small>${contested.myInvolved ? "Open the tactical battle in Fiery Void." : "Spectate this battle in Fiery Void."}</small>`)
          .appendTo($actRow);
        if (contested.myInvolved) {
          $('<button type="button" class="cp-combat-btn cp-combat-btn--retreat"></button>')
            .html('<strong>&#10003; Declare Combat Finished</strong><small>Pulls all ship damage, destroyed units &amp; forced retreats into the campaign.</small>')
            .on("click", () => syncTacticalBattle(contested.systemId))
            .appendTo($actRow);
        }
        $body.append($actRow);
      }
      return;
    }

    if (!contested.myInvolved) {
      $body.append('<div class="cp-empty" style="margin-top:10px;">You do not have a fleet participating in this conflict. Waiting for involved commanders to declare.</div>');
      return;
    }

    const rp = contested.myRetreatPreview;
    const canRetreat = !!(rp && rp.available && rp.toSystemName);
    const rtNames = { GATE: "Jump Gate", HSB_2: "2u HSB Jump", HSB_1: "1u HSB Jump" };
    let retreatDescHtml = "Retreat not possible — no enemy-free system is reachable (combat must occur).";
    if (canRetreat) {
      const via = rtNames[rp.routeType] || rp.routeType;
      const towardNote = (rp.closestOwnedName && rp.closestOwnedName !== rp.toSystemName)
        ? ` (toward <strong>${escapeHtml(rp.closestOwnedName)}</strong>)`
        : "";
      retreatDescHtml = `Retreats to <strong>${escapeHtml(rp.toSystemName)}</strong> via <strong>${escapeHtml(via)}</strong> (${rp.distanceUnits}u)${towardNote}. Locked for next Orders phase.`;
    }

    $body.append(`
      <div class="cp-stance-box" style="margin-top:10px;">
        <div class="cp-stance-desc">
          Choose <strong>Attack</strong> or <strong>Retreat</strong>. If <em>either</em> commander chooses <strong>Attack</strong>, battle ensues in <strong>5. Combat Resolution</strong>.
          Retreat moves toward your nearest owned system into an enemy-free system; if none is reachable, combat must occur.
          Selections can be changed or undone until locked in via <strong>End Combat Declaration</strong>.
        </div>
      </div>
    `);

    const isSystemOwner = !!(contested.ownerPlayerId && contested.ownerPlayerId === state.userId);
    const primaryLabel = isSystemOwner ? "&#128737; Defend" : "&#9876; Attack";
    const primarySmall = isSystemOwner
      ? "Defend your star system at your fleet's hex location (determines battle terrain) and force Tactical Combat."
      : "Engage enemy forces and force Tactical Combat in Combat Resolution.";
    const myChoiceDisplay = contested.myChoice === "ATTACK" ? (isSystemOwner ? "DEFEND" : "ATTACK") : contested.myChoice;

    const $choices = $('<div class="cp-combat-choices"></div>');
    $('<button type="button" class="cp-combat-btn cp-combat-btn--attack"></button>')
      .toggleClass("is-chosen", contested.myChoice === "ATTACK")
      .html(`<strong>${primaryLabel}</strong><small>${primarySmall}</small>`)
      .on("click", () => submitCombatDeclaration(contested.systemId, "ATTACK"))
      .appendTo($choices);

    $('<button type="button" class="cp-combat-btn cp-combat-btn--retreat"></button>')
      .toggleClass("is-chosen", contested.myChoice === "RETREAT")
      .prop("disabled", !canRetreat)
      .css("opacity", canRetreat ? "1" : "0.45")
      .html(`<strong>&#8617; Retreat</strong><small>${retreatDescHtml}</small>`)
      .on("click", () => {
        if (canRetreat) submitCombatDeclaration(contested.systemId, "RETREAT");
      })
      .appendTo($choices);

    $body.append($choices);

    if (contested.myChoice) {
      const $choiceRow = $('<div style="margin-top:10px;"></div>');
      $choiceRow.append(
        `<span class="cp-outliner-meta" style="margin:0;">Current selection: <strong style="color:${contested.myChoice === "ATTACK" ? "#ff9b9b" : "#8ee0ff"};">${escapeHtml(myChoiceDisplay)}</strong>${contested.myChoice === "RETREAT" ? " (route previewed on map)" : ""}</span>`
      );
      $body.append($choiceRow);
    }
  }

  // ── Diplomacy Modal (Players, Races & Declared Standings) ──────────────────
  const DEFAULT_DIPLOMACY_STANDINGS = {
    ALLIED:         { label: "Allied",              color: "#4cff8f" },
    NON_AGGRESSION: { label: "Non-Aggression Pact", color: "#6ad4ff" },
    NEUTRAL:        { label: "Neutral",             color: "#c7d8e8" },
    HOSTILE:        { label: "Hostile",             color: "#ffb84d" },
    WAR:            { label: "At War",              color: "#ff5c5c" }
  };

  function getDiplomacyStandingMeta(key) {
    const map = (state.campaign && state.campaign.diplomacyStandings) || DEFAULT_DIPLOMACY_STANDINGS;
    const k = String(key || "NEUTRAL").toUpperCase();
    return { key: map[k] ? k : "NEUTRAL", ...(map[k] || DEFAULT_DIPLOMACY_STANDINGS.NEUTRAL) };
  }

  function getDeclaredStanding(fromPlayerId, toPlayerId) {
    const diplo = (state.campaign && state.campaign.diplomacy) || {};
    const row = diplo[String(fromPlayerId)] || diplo[fromPlayerId] || {};
    return row[String(toPlayerId)] || row[toPlayerId] || "NEUTRAL";
  }

  function openDiplomacyModal() {
    $("#cpDiplomacyStatus").attr("hidden", true).text("");
    renderDiplomacyModal();
    $("#cpDiplomacyModal").removeAttr("hidden");
  }

  function closeDiplomacyModal() {
    $("#cpDiplomacyModal").attr("hidden", true);
  }

  function setDiplomacyStanding(targetPlayerId, standing) {
    const $st = $("#cpDiplomacyStatus").removeAttr("hidden").text("Updating diplomatic standing...");
    $.ajax({
      url: "campaignApi.php",
      method: "POST",
      contentType: "application/json",
      data: JSON.stringify({
        action: "set_diplomacy_standing",
        campaignId: state.campaignId,
        targetPlayerId,
        standing
      })
    })
      .done(res => {
        $st.text(`Declared standing updated to ${(res && res.label) || standing}.`);
        loadCampaign(false);
      })
      .fail(xhr => {
        const msg = (xhr.responseJSON && xhr.responseJSON.error) || "Failed to update diplomatic standing.";
        $st.text(msg);
      });
  }

  function renderDiplomacyModal() {
    if (!state.campaign) return;
    const $body = $("#cpDiplomacyBody").empty();
    const joined = (state.campaign.slots || []).filter(sl => sl.inviteStatus === "JOINED" && sl.playerId);
    const standingDefs = state.campaign.diplomacyStandings || DEFAULT_DIPLOMACY_STANDINGS;
    const standingKeys = Object.keys(standingDefs);

    if (joined.length === 0) {
      $body.append('<div class="cp-empty">No commanders have joined this campaign yet.</div>');
      return;
    }

    $body.append(`<div class="cp-detail-section-title">Campaign Powers (${joined.length})</div>`);
    const $table = $(`
      <table class="cp-ledger-table">
        <thead>
          <tr>
            <th>Commander</th>
            <th>Race / Faction</th>
            <th>Their Standing Toward You</th>
            <th>Your Declared Standing</th>
          </tr>
        </thead>
        <tbody></tbody>
      </table>
    `);
    const $tbody = $table.find("tbody");

    joined.forEach(sl => {
      const pid = sl.playerId;
      const isMe = pid === state.userId;
      const col = sl.color || getPlayerColor(pid, "#6ad4ff");
      const roleTag = sl.role === "CM" ? ' <span class="cp-home-badge" style="font-size:9px;padding:1px 4px;">CM</span>' : "";
      const meTag = isMe ? ' <small style="color:var(--fv-text-dim);">(You)</small>' : "";

      const $tr = $("<tr></tr>");
      $tr.append(
        `<td><strong><span class="cp-color-dot" style="background:${escapeHtml(col)};"></span>${escapeHtml(sl.username || `Player #${pid}`)}</strong>${roleTag}${meTag}</td>`
      );
      $tr.append(`<td>${escapeHtml(sl.faction || "Unassigned")}</td>`);

      if (isMe) {
        $tr.append('<td style="color:var(--fv-text-dim);">&mdash;</td>');
        $tr.append('<td style="color:var(--fv-text-dim);">Your Empire</td>');
      } else {
        const theirMeta = getDiplomacyStandingMeta(getDeclaredStanding(pid, state.userId));
        const myKey = getDeclaredStanding(state.userId, pid);
        $tr.append(
          `<td><span class="cp-diplo-badge" style="color:${escapeHtml(theirMeta.color)};">${escapeHtml(theirMeta.label)}</span></td>`
        );
        const $sel = $('<select class="cp-diplo-select"></select>');
        standingKeys.forEach(k => {
          const optLabel = (standingDefs[k] && standingDefs[k].label) || k;
          $("<option></option>").val(k).text(optLabel).prop("selected", k === myKey).appendTo($sel);
        });
        $sel.on("change", function () {
          setDiplomacyStanding(pid, $(this).val());
        });
        $tr.append($("<td></td>").append($sel));
      }
      $tbody.append($tr);
    });

    $body.append($table);

    // Full Diplomatic Matrix: every player's declared standing toward all other players
    if (joined.length >= 2) {
      $body.append('<div class="cp-detail-section-title" style="margin-top:14px;">Declared Standings Matrix (Row &rarr; Column)</div>');
      const $matWrap = $('<div style="overflow-x:auto;"></div>');
      const $mat = $('<table class="cp-ledger-table"><thead><tr><th>From \\ To</th></tr></thead><tbody></tbody></table>');
      const $headRow = $mat.find("thead tr");
      joined.forEach(colSl => {
        const colColor = colSl.color || getPlayerColor(colSl.playerId, "#6ad4ff");
        $headRow.append(
          `<th><span class="cp-color-dot" style="background:${escapeHtml(colColor)};"></span>${escapeHtml(colSl.username || `P${colSl.playerId}`)}</th>`
        );
      });

      const $matBody = $mat.find("tbody");
      joined.forEach(rowSl => {
        const rowColor = rowSl.color || getPlayerColor(rowSl.playerId, "#6ad4ff");
        const $mtr = $("<tr></tr>");
        $mtr.append(
          `<td><strong><span class="cp-color-dot" style="background:${escapeHtml(rowColor)};"></span>${escapeHtml(rowSl.username || `P${rowSl.playerId}`)}</strong></td>`
        );
        joined.forEach(colSl => {
          if (rowSl.playerId === colSl.playerId) {
            $mtr.append('<td style="color:var(--fv-text-dim);text-align:center;">&mdash;</td>');
          } else {
            const stMeta = getDiplomacyStandingMeta(getDeclaredStanding(rowSl.playerId, colSl.playerId));
            $mtr.append(
              `<td><span class="cp-diplo-badge" style="color:${escapeHtml(stMeta.color)};">${escapeHtml(stMeta.label)}</span></td>`
            );
          }
        });
        $matBody.append($mtr);
      });

      $matWrap.append($mat);
      $body.append($matWrap);
    }
  }

  function openEconomyLedger(tab) {
    if (tab) state.ledgerTab = tab;
    renderEconomyLedger();
    $("#cpEconomyLedgerModal").removeAttr("hidden");
  }

  function closeEconomyLedger() {
    $("#cpEconomyLedgerModal").attr("hidden", true);
  }

  function renderEconomyLedger() {
    if (!state.campaign) return;
    const d = computeEconomyLedger(state.campaign, state.userId);
    const netSign = d.netIncome >= 0 ? "+" : "";
    const netCls = d.netIncome >= 0 ? "cp-ledger-pos" : "cp-ledger-neg";
    $("#cpLedgerTreasuryBadge").text(`${d.currentTreasury.toLocaleString()} pts (${netSign}${d.netIncome}/t)`);

    $("#cpLedgerTabs .cp-sm-tab").each(function () {
      $(this).toggleClass("is-active", $(this).attr("data-ledger-tab") === state.ledgerTab);
    });

    const $body = $("#cpLedgerBody").empty();

    if (state.ledgerTab === "overview") {
      const ratePct = Math.round(d.upkeepRate * 100);
      const gov = d.govStats || { govCapitalLevel: 1, govCapitalMaxLevel: 4, govCapitalNextCost: null, govCapitalUpkeep: 0, bpUsed: 0, bpCap: 8, bpExcess: 0, bureaucracyCount: 0, overextensionPenaltyPct: 0, overextensionPenalty: 0 };
      const ordersOpen = state.campaign && state.campaign.phase === "campaign_orders";
      const bpCls = gov.bpExcess > 0 ? "cp-ledger-neg" : (gov.bpUsed >= gov.bpCap ? "cp-ledger-warn" : "");
      const canUpGov = ordersOpen && gov.govCapitalNextCost !== null && d.currentTreasury >= gov.govCapitalNextCost;
      const canUpHq = ordersOpen && d.hqStats.fleetHqNextCost !== null && d.currentTreasury >= d.hqStats.fleetHqNextCost;
      $body.append(`
        <div class="cp-ledger-kpi-grid">
          <div class="cp-ledger-kpi">
            <span class="cp-ledger-kpi-label">Current Treasury</span>
            <span class="cp-ledger-kpi-val">${d.currentTreasury.toLocaleString()} pts</span>
            <span class="cp-ledger-kpi-sub">Turn ${d.currentTurn} balance</span>
          </div>
          <div class="cp-ledger-kpi">
            <span class="cp-ledger-kpi-label">Net Income / Turn</span>
            <span class="cp-ledger-kpi-val ${netCls}">${netSign}${d.netIncome.toLocaleString()} /t</span>
            <span class="cp-ledger-kpi-sub">Settled in 6. Clean Up</span>
          </div>
          <div class="cp-ledger-kpi">
            <span class="cp-ledger-kpi-label">Bureaucracy (Gov Cap Lv ${gov.govCapitalLevel})</span>
            <span class="cp-ledger-kpi-val ${bpCls}">${gov.bpUsed} / ${gov.bpCap} BP</span>
            <span class="cp-ledger-kpi-sub">${gov.bpExcess > 0 ? `Overextended (-${gov.overextensionPenaltyPct}% colony income)` : `${gov.bureaucracyCount} Bureaucracy hub(s) · Colony 3 BP, Outpost 1 BP`}</span>
          </div>
          <div class="cp-ledger-kpi">
            <span class="cp-ledger-kpi-label">Fleet HQ Command (Lv ${d.hqStats.fleetHqLevel})</span>
            <span class="cp-ledger-kpi-val">${d.hqStats.maxAdmirals || d.hqStats.fleetHqLevel} Adm · ${d.hqStats.maxRaidCommanders || d.hqStats.fleetHqLevel} Raid</span>
            <span class="cp-ledger-kpi-sub">Admiral ≤${d.hqStats.maxFleetPoints.toLocaleString()} · Raid ≤${(d.hqStats.raidFleetPoints || 1200).toLocaleString()} pts</span>
          </div>
        </div>

        <div class="cp-hw-upgrades-row">
          <div class="cp-hw-upgrade-card">
            <div>
              <strong>Homeworld Government Capital &mdash; Lv ${gov.govCapitalLevel} / ${gov.govCapitalMaxLevel}</strong>
              <div class="cp-outliner-meta" style="margin:2px 0 0;">Current Cap: ${gov.bpCap} BP · Upkeep: ${gov.govCapitalUpkeep} pts/t</div>
            </div>
            <button type="button" id="btnUpgradeGovCapital" class="cp-mini-btn cp-mini-btn--accent" ${canUpGov ? "" : "disabled"}>
              ${gov.govCapitalNextCost !== null ? `Upgrade to Lv ${gov.govCapitalLevel + 1} (${gov.govCapitalNextCost} pts)` : "Max Level"}
            </button>
          </div>
          <div class="cp-hw-upgrade-card">
            <div>
              <strong>Homeworld Fleet HQ &mdash; Lv ${d.hqStats.fleetHqLevel} / ${d.hqStats.maxLevel || 4}</strong>
              <div class="cp-outliner-meta" style="margin:2px 0 0;">${d.hqStats.maxAdmirals || d.hqStats.fleetHqLevel} Admirals, ${d.hqStats.maxRaidCommanders || d.hqStats.fleetHqLevel} Raid Cmdrs · Upkeep: ${d.hqStats.fleetHqUpkeep} pts/t</div>
            </div>
            <button type="button" id="btnUpgradeFleetHq" class="cp-mini-btn cp-mini-btn--accent" ${canUpHq ? "" : "disabled"}>
              ${d.hqStats.fleetHqNextCost !== null ? `Upgrade to Lv ${d.hqStats.fleetHqLevel + 1} (${d.hqStats.fleetHqNextCost} pts)` : "Max Level"}
            </button>
          </div>
        </div>

        <div class="cp-ledger-split">
          <div class="cp-ledger-box">
            <div class="cp-ledger-box-title">Income Sources</div>
            <div class="cp-ledger-line"><span>Homeworld (${d.homeworldCount})</span><span class="cp-ledger-pos">+${d.homeworldIncome.toLocaleString()} /t</span></div>
            <div class="cp-ledger-line"><span>Colonies (${d.colonyCount}, quality-scaled)</span><span class="cp-ledger-pos">+${d.colonyIncome.toLocaleString()} /t</span></div>
            <div class="cp-ledger-line cp-ledger-line--total"><span>Total Gross Income</span><span class="cp-ledger-pos">+${d.grossIncome.toLocaleString()} /t</span></div>
          </div>
          <div class="cp-ledger-box">
            <div class="cp-ledger-box-title">Recurring Expenses (Clean Up)</div>
            <div class="cp-ledger-line"><span>Mobile Fleet Upkeep (${ratePct}% of ${d.mobileFleetPts.toLocaleString()} pts)</span><span class="cp-ledger-neg">-${d.mobileShipUpkeep.toLocaleString()} /t</span></div>
            <div class="cp-ledger-line"><span>System Defense Upkeep (${ratePct}% of ${d.sdfFleetPts.toLocaleString()} pts)</span><span class="cp-ledger-neg">-${d.sdfShipUpkeep.toLocaleString()} /t</span></div>
            ${d.unassignedActivePts > 0 ? `<div class="cp-ledger-line"><span>Unassigned Ships (${ratePct}% of ${d.unassignedActivePts.toLocaleString()} pts)</span><span class="cp-ledger-neg">-${d.unassignedShipUpkeep.toLocaleString()} /t</span></div>` : ""}
            <div class="cp-ledger-line"><span>Outpost Upkeep (${d.outpostCount} &times; ${d.rules.outpostUpkeep || 50})</span><span class="cp-ledger-neg">-${d.outpostUpkeep.toLocaleString()} /t</span></div>
            <div class="cp-ledger-line"><span>Fleet HQ Lv ${d.hqStats.fleetHqLevel} Upkeep (${d.hqStats.fleetHqUpkeepPct}%)</span><span class="cp-ledger-neg">-${d.hqStats.fleetHqUpkeep.toLocaleString()} /t</span></div>
            ${gov.govCapitalUpkeep > 0 ? `<div class="cp-ledger-line"><span>Gov Capital Lv ${gov.govCapitalLevel} Upkeep</span><span class="cp-ledger-neg">-${gov.govCapitalUpkeep.toLocaleString()} /t</span></div>` : ""}
            ${gov.overextensionPenalty > 0 ? `<div class="cp-ledger-line"><span>Bureaucracy Overextension (-${gov.overextensionPenaltyPct}%)</span><span class="cp-ledger-neg">-${gov.overextensionPenalty.toLocaleString()} /t</span></div>` : ""}
            <div class="cp-ledger-line cp-ledger-line--total"><span>Total Recurring Expenses</span><span class="cp-ledger-neg">-${d.totalExpenses.toLocaleString()} /t</span></div>
          </div>
        </div>

        <div class="cp-detail-section-title">5-Turn Economy Projection (Includes Queued Builds)</div>
        <table class="cp-ledger-table">
          <thead>
            <tr>
              <th>Turn</th>
              <th>Scheduled Completions</th>
              <th class="num">Gross</th>
              <th class="num">Expenses</th>
              <th class="num">Net</th>
              <th class="num">Projected Treasury</th>
            </tr>
          </thead>
          <tbody>
            ${d.projections.map((p, idx) => {
              const pSign = p.net >= 0 ? "+" : "";
              const pCls = p.net >= 0 ? "cp-ledger-pos" : "cp-ledger-neg";
              const evText = p.events.length > 0 ? escapeHtml(p.events.join(", ")) : (idx === 0 ? '<span style="color:var(--fv-text-dim);">Current turn Clean Up</span>' : '<span style="color:var(--fv-text-dim);">&mdash;</span>');
              return `<tr>
                <td><strong>Turn ${p.turn}</strong></td>
                <td>${evText}</td>
                <td class="num cp-ledger-pos">+${p.gross.toLocaleString()}</td>
                <td class="num cp-ledger-neg">-${p.expenses.toLocaleString()}</td>
                <td class="num ${pCls}">${pSign}${p.net.toLocaleString()}</td>
                <td class="num"><strong>${p.endTreasury.toLocaleString()} pts</strong></td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>
      `);
      $body.find("#btnUpgradeGovCapital").on("click", () => {
        $.ajax({
          url: "campaignApi.php",
          method: "POST",
          contentType: "application/json; charset=utf-8",
          data: JSON.stringify({ action: "upgrade_gov_capital", campaignId: state.campaignId })
        })
          .done(() => loadCampaign(false))
          .fail(xhr => window.alert((xhr.responseJSON && xhr.responseJSON.error) || "Could not upgrade Government Capital."));
      });
      $body.find("#btnUpgradeFleetHq").on("click", () => {
        $.ajax({
          url: "campaignApi.php",
          method: "POST",
          contentType: "application/json; charset=utf-8",
          data: JSON.stringify({ action: "upgrade_fleet_hq", campaignId: state.campaignId })
        })
          .done(() => loadCampaign(false))
          .fail(xhr => window.alert((xhr.responseJSON && xhr.responseJSON.error) || "Could not upgrade Fleet HQ."));
      });
      return;
    }

    if (state.ledgerTab === "systems") {
      if (d.systemRows.length === 0) {
        $body.append('<div class="cp-empty">You do not currently control any star systems.</div>');
        return;
      }
      const colLabelMap = { HOMEWORLD: "Homeworld", COLONY: "Colony", OUTPOST: "Outpost", NONE: "Unclaimed" };
      const sysNetTotal = d.grossIncome - d.outpostUpkeep;
      $body.append(`
        <table class="cp-ledger-table">
          <thead>
            <tr>
              <th>System</th>
              <th>Tier</th>
              <th>Planet Quality</th>
              <th class="num">Facilities</th>
              <th class="num">Net / Turn</th>
            </tr>
          </thead>
          <tbody>
            ${d.systemRows.map(s => {
              const cls = s.netIncome >= 0 ? "cp-ledger-pos" : "cp-ledger-neg";
              const sign = s.netIncome > 0 ? "+" : "";
              return `<tr>
                <td><strong>${escapeHtml(s.name)}</strong></td>
                <td>${escapeHtml(colLabelMap[s.colonyLevel] || s.colonyLevel)}</td>
                <td>${escapeHtml(s.qualityLabel)} (${s.qualityMult.toFixed(1)}&times;)</td>
                <td class="num">${s.facilityCount}</td>
                <td class="num ${cls}">${sign}${s.netIncome.toLocaleString()}</td>
              </tr>`;
            }).join("")}
            <tr class="cp-ledger-total-row">
              <td colspan="4">Total System Net (${d.homeworldCount} HW, ${d.colonyCount} Col, ${d.outpostCount} Outpost)</td>
              <td class="num ${sysNetTotal >= 0 ? "cp-ledger-pos" : "cp-ledger-neg"}">${sysNetTotal >= 0 ? "+" : ""}${sysNetTotal.toLocaleString()}</td>
            </tr>
          </tbody>
        </table>
      `);
      return;
    }

    if (state.ledgerTab === "fleets") {
      $body.append(`<div class="cp-detail-section-title">Active Fleets &amp; Upkeep (${d.fleetRows.length})</div>`);
      if (d.fleetRows.length === 0 && d.activeUnassigned.length === 0) {
        $body.append('<div class="cp-empty">No active fleets or deployed ships.</div>');
      } else {
        $body.append(`
          <table class="cp-ledger-table">
            <thead>
              <tr>
                <th>Fleet</th>
                <th>Role</th>
                <th>Location</th>
                <th class="num">Ships</th>
                <th class="num">Points / Cap</th>
                <th class="num">Upkeep / Turn</th>
              </tr>
            </thead>
            <tbody>
              ${d.fleetRows.map(f => `<tr>
                <td><strong>${escapeHtml(f.name)}</strong></td>
                <td>${f.isSdf ? "System Defense (No Slot)" : escapeHtml(getFleetStanceMeta(f.stance).label)}</td>
                <td>${escapeHtml(f.systemName)}</td>
                <td class="num">${f.shipCount}</td>
                <td class="num">${f.points.toLocaleString()} / ${f.cap.toLocaleString()}</td>
                <td class="num cp-ledger-neg">-${f.upkeep.toLocaleString()}</td>
              </tr>`).join("")}
              ${d.activeUnassigned.length > 0 ? `<tr>
                <td><strong>Unassigned / Built Ships</strong></td>
                <td>In Dock</td>
                <td>Shipyards</td>
                <td class="num">${d.activeUnassigned.length}</td>
                <td class="num">${d.unassignedActivePts.toLocaleString()}</td>
                <td class="num cp-ledger-neg">-${d.unassignedShipUpkeep.toLocaleString()}</td>
              </tr>` : ""}
              <tr class="cp-ledger-total-row">
                <td colspan="4">Total Active Ship Upkeep</td>
                <td class="num">${d.totalActiveShipPts.toLocaleString()} pts</td>
                <td class="num cp-ledger-neg">-${d.totalShipUpkeep.toLocaleString()}</td>
              </tr>
            </tbody>
          </table>
        `);
      }

      $body.append(`<div class="cp-detail-section-title" style="margin-top:12px;">Damaged Units &amp; Repairs (${d.damagedUnits.length})</div>`);
      if (d.damagedUnits.length === 0) {
        $body.append('<div class="cp-empty">All ships and facilities are at 100% hull integrity.</div>');
      } else {
        $body.append(`
          <table class="cp-ledger-table">
            <thead>
              <tr>
                <th>Unit</th>
                <th>Type</th>
                <th>Location</th>
                <th class="num">Hull</th>
                <th>Supply &amp; Repair Status</th>
                <th class="num">Est. Turns</th>
              </tr>
            </thead>
            <tbody>
              ${d.damagedUnits.map(u => `<tr>
                <td><strong>${escapeHtml(u.name)}</strong> <small style="color:var(--fv-text-dim);">${escapeHtml(u.detail)}</small></td>
                <td>${escapeHtml(u.kind)}</td>
                <td>${escapeHtml(u.systemName)}</td>
                <td class="num cp-ledger-warn">${u.hullPercent}%</td>
                <td>${!u.inSupply ? '<span class="cp-ledger-neg">Out of Supply (No Repair / Resupply)</span>' : (u.needsShipyard ? '<span class="cp-ledger-warn">In Supply (Shipyard Required for Destroyed Section)</span>' : '<span class="cp-ledger-pos">In Supply (+25%/turn · Ordnance &amp; Fighters OK)</span>')}</td>
                <td class="num">${u.estTurns !== null ? `${u.estTurns}t` : "&mdash;"}</td>
              </tr>`).join("")}
            </tbody>
          </table>
        `);
      }
      return;
    }

    if (state.ledgerTab === "supply") {
      const sup = state.campaign && state.campaign.mySupply ? state.campaign.mySupply : null;
      if (!sup) {
        $body.append('<div class="cp-empty">Supply network data is available once the campaign is active.</div>');
        return;
      }
      const ordersOpen = state.campaign && state.campaign.phase === "campaign_orders";
      const bases = sup.bases || [];
      const routes = sup.fleetRoutes || [];
      const raidedNote = sup.totalRaidedCredits > 0
        ? `<div class="cp-status-msg" style="margin-bottom:10px;border-color:rgba(255,92,92,0.5);color:#ff8a8a;">Enemy Raid Fleets are siphoning ~<strong>${sup.totalRaidedCredits} pts/turn</strong> from your supply corridors into their treasury!</div>`
        : "";

      $body.append(`
        ${raidedNote}
        <div class="cp-ledger-kpi-grid">
          <div class="cp-ledger-kpi">
            <span class="cp-ledger-kpi-label">Total Supply Capacity</span>
            <span class="cp-ledger-kpi-val">${sup.totalCapacity.toLocaleString()} pts</span>
            <span class="cp-ledger-kpi-sub">${bases.length} active Supply Base(s)</span>
          </div>
          <div class="cp-ledger-kpi">
            <span class="cp-ledger-kpi-label">Supply Used (Delivered)</span>
            <span class="cp-ledger-kpi-val">${sup.usedSupply.toLocaleString()} pts</span>
            <span class="cp-ledger-kpi-sub">Fighters, missiles &amp; std repairs</span>
          </div>
          <div class="cp-ledger-kpi">
            <span class="cp-ledger-kpi-label">Supply Lost (Transit)</span>
            <span class="cp-ledger-kpi-val ${sup.lostSupply > 0 ? "cp-ledger-neg" : ""}">-${sup.lostSupply.toLocaleString()} pts</span>
            <span class="cp-ledger-kpi-sub">${(d.rules.supplyNonGateLossPct !== undefined ? d.rules.supplyNonGateLossPct : 10)}%/u non-gate · ${(d.rules.supplyGateLossPct !== undefined ? d.rules.supplyGateLossPct : 0)}%/gate hop</span>
          </div>
          <div class="cp-ledger-kpi">
            <span class="cp-ledger-kpi-label">Supply Available</span>
            <span class="cp-ledger-kpi-val cp-ledger-pos">${sup.availableSupply.toLocaleString()} pts</span>
            <span class="cp-ledger-kpi-sub">Remaining reserve capacity</span>
          </div>
        </div>

        <div class="cp-detail-section-title">Supply Bases (Upgrade to Extend Reach &amp; Capacity)</div>
        <table class="cp-ledger-table" style="margin-bottom:14px;">
          <thead>
            <tr>
              <th>Supply Base</th>
              <th>System</th>
              <th class="num">Level</th>
              <th class="num">Loss Buffer</th>
              <th class="num">Capacity</th>
              <th class="num">Used / Lost</th>
              <th class="num">Available</th>
              <th class="num">Upgrade</th>
            </tr>
          </thead>
          <tbody>
            ${bases.map(b => {
              const canUp = ordersOpen && b.buildingId > 0 && b.nextUpgradeCost !== null && d.currentTreasury >= b.nextUpgradeCost;
              const upBtn = b.buildingId > 0
                ? (b.nextUpgradeCost !== null
                  ? `<button type="button" class="cp-mini-btn cp-mini-btn--accent cp-up-supply-btn" data-bid="${b.buildingId}" ${canUp ? "" : "disabled"}>Lv ${b.level + 1} (${b.nextUpgradeCost} pts)</button>`
                  : `<span style="color:var(--fv-text-dim);">Max Lv</span>`)
                : `<span style="color:var(--fv-text-dim);">Depot</span>`;
              return `<tr>
                <td><strong>${escapeHtml(b.name)}</strong></td>
                <td>${escapeHtml(b.systemName)}</td>
                <td class="num">Lv ${b.level}/${b.maxLevel}</td>
                <td class="num cp-ledger-pos">-${b.lossBufferPct}%</td>
                <td class="num">${b.capacity.toLocaleString()} pts</td>
                <td class="num">${b.used.toLocaleString()} / <span class="cp-ledger-neg">${b.lost.toLocaleString()}</span></td>
                <td class="num cp-ledger-pos">${b.available.toLocaleString()} pts</td>
                <td class="num">${upBtn}</td>
              </tr>`;
            }).join("")}
          </tbody>
        </table>

        <div class="cp-detail-section-title">Fleet Supply Corridors (${routes.length})</div>
        ${routes.length === 0 ? '<div class="cp-empty">No active fleets on the map.</div>' : `
          <table class="cp-ledger-table">
            <thead>
              <tr>
                <th>Fleet</th>
                <th>System</th>
                <th>Source Base</th>
                <th class="num">Hops</th>
                <th class="num">Lost %</th>
                <th class="num">Lost (pts)</th>
                <th class="num">Used / Demand</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${routes.map(fr => {
                const stBadge = fr.status === "CUT_OFF"
                  ? '<span class="cp-ledger-neg"><strong>Cut Off</strong></span>'
                  : (fr.status === "RAIDED"
                    ? '<span class="cp-ledger-neg"><strong>Raided (Siphoned)</strong></span>'
                    : (fr.status === "SHORT"
                      ? '<span class="cp-ledger-warn"><strong>Short Supply</strong></span>'
                      : '<span class="cp-ledger-pos">Supplied</span>'));
                return `<tr>
                  <td><strong>${escapeHtml(fr.fleetName)}</strong></td>
                  <td>${escapeHtml(fr.systemName)}</td>
                  <td>${fr.baseName ? `${escapeHtml(fr.baseName)}${fr.baseLevel ? ` (Lv ${fr.baseLevel})` : ""}` : '<span class="cp-ledger-neg">None</span>'}</td>
                  <td class="num">${fr.hops}</td>
                  <td class="num ${fr.lossPct > 25 ? "cp-ledger-neg" : ""}">${fr.lossPct}%</td>
                  <td class="num cp-ledger-neg">-${(fr.lostSupply || 0).toLocaleString()}</td>
                  <td class="num">${(fr.usedSupply || 0).toLocaleString()} / ${(fr.demand || 0).toLocaleString()} pts</td>
                  <td>${stBadge}</td>
                </tr>`;
              }).join("")}
            </tbody>
          </table>
        `}
      `);

      $body.find(".cp-up-supply-btn").on("click", function () {
        const bid = parseInt($(this).attr("data-bid"), 10);
        if (!bid) return;
        $.ajax({
          url: "campaignApi.php",
          method: "POST",
          contentType: "application/json; charset=utf-8",
          data: JSON.stringify({ action: "upgrade_supply_base", campaignId: state.campaignId, buildingId: bid })
        })
          .done(() => loadCampaign(false))
          .fail(xhr => window.alert((xhr.responseJSON && xhr.responseJSON.error) || "Could not upgrade Supply Base."));
      });
      return;
    }

    if (state.ledgerTab === "builds") {
      $body.append(`<div class="cp-detail-section-title">Ships Under Construction (${d.shipBuildRows.length})</div>`);
      if (d.shipBuildRows.length === 0) {
        $body.append('<div class="cp-empty">No starships currently queued in shipyards.</div>');
      } else {
        const totShipCost = d.shipBuildRows.reduce((a, s) => a + s.pointCost, 0);
        const totShipUpk = d.shipBuildRows.reduce((a, s) => a + s.futureUpkeep, 0);
        $body.append(`
          <table class="cp-ledger-table">
            <thead>
              <tr>
                <th>Ship</th>
                <th>Class</th>
                <th>Shipyard System</th>
                <th class="num">Cost (Paid)</th>
                <th class="num">Turns Left</th>
                <th class="num">Future Upkeep</th>
              </tr>
            </thead>
            <tbody>
              ${d.shipBuildRows.map(s => `<tr>
                <td><strong>${escapeHtml(s.name)}</strong></td>
                <td>${escapeHtml(s.shipClass)}</td>
                <td>${escapeHtml(s.systemName)}</td>
                <td class="num">${s.pointCost.toLocaleString()} pts</td>
                <td class="num">${s.turnsRemaining}t</td>
                <td class="num cp-ledger-neg">-${s.futureUpkeep.toLocaleString()}/t</td>
              </tr>`).join("")}
              <tr class="cp-ledger-total-row">
                <td colspan="3">Total Queued Ships</td>
                <td class="num">${totShipCost.toLocaleString()} pts</td>
                <td class="num"></td>
                <td class="num cp-ledger-neg">-${totShipUpk.toLocaleString()}/t</td>
              </tr>
            </tbody>
          </table>
        `);
      }

      $body.append(`<div class="cp-detail-section-title" style="margin-top:12px;">Facilities &amp; Buildings Under Construction (${d.facilityBuildRows.length})</div>`);
      if (d.facilityBuildRows.length === 0) {
        $body.append('<div class="cp-empty">No facilities or buildings currently under construction.</div>');
      } else {
        const totFacCost = d.facilityBuildRows.reduce((a, b) => a + b.cost, 0);
        $body.append(`
          <table class="cp-ledger-table">
            <thead>
              <tr>
                <th>Facility</th>
                <th>Type</th>
                <th>System</th>
                <th class="num">Cost (Paid)</th>
                <th class="num">Turns Left</th>
              </tr>
            </thead>
            <tbody>
              ${d.facilityBuildRows.map(b => `<tr>
                <td><strong>${escapeHtml(b.name)}</strong></td>
                <td>${escapeHtml(b.typeLabel)}</td>
                <td>${escapeHtml(b.systemName)}</td>
                <td class="num">${b.cost.toLocaleString()} pts</td>
                <td class="num">${b.turnsRemaining}t</td>
              </tr>`).join("")}
              <tr class="cp-ledger-total-row">
                <td colspan="3">Total Queued Facilities</td>
                <td class="num">${totFacCost.toLocaleString()} pts</td>
                <td class="num"></td>
              </tr>
            </tbody>
          </table>
        `);
      }

      const facKeys = Object.keys(d.facilityCounts);
      $body.append(`<div class="cp-detail-section-title" style="margin-top:12px;">Operational Infrastructure</div>`);
      if (facKeys.length === 0) {
        $body.append('<div class="cp-empty">No operational facilities.</div>');
      } else {
        $body.append(`
          <div class="cp-detail-kv-grid">
            ${facKeys.sort().map(k => `<div class="cp-detail-kv"><span>${escapeHtml(k)}</span><strong>${d.facilityCounts[k]}</strong></div>`).join("")}
          </div>
        `);
      }
    }
  }

  function loadCampaign(openInitialOnLoad) {
    $.getJSON("campaignApi.php", { action: "details", id: state.campaignId })
      .done(camp => {
        state.campaign = camp;
        $("#cpCampaignTitle").text(camp.name);
        $("#cpTurnBadge").text(`Turn ${camp.currentTurn || 1}`);

        const phaseDef = (camp.phases && camp.phases[camp.phase]) || { label: camp.phase, auto: false, actionLabel: "End Phase" };
        $("#cpPhaseBadge").text(phaseDef.label).attr("title", phaseDef.description || "");

        const joined = (camp.slots || []).filter(sl => sl.inviteStatus === "JOINED");
        const readyCount = joined.filter(sl => sl.isReady).length;
        $("#cpPhaseReadyBadge").text(`${readyCount} / ${joined.length} Ready`);

        const mySlot = camp.mySlot;
        const myEcon = camp.myEconomy;
        const treasuryVal = mySlot ? mySlot.treasury : 0;
        if (myEcon && typeof myEcon.netIncome === "number") {
          const sign = myEcon.netIncome >= 0 ? "+" : "";
          const bpTxt = typeof myEcon.bpCap === "number" ? ` · BP ${myEcon.bpUsed}/${myEcon.bpCap}` : "";
          const hqUpkeepNote = myEcon.fleetHqUpkeep > 0
            ? ` | Fleet HQ Lv ${myEcon.fleetHqLevel} (${myEcon.fleetHqUpkeepPct}%): -${myEcon.fleetHqUpkeep}`
            : ` | Fleet HQ Lv ${myEcon.fleetHqLevel || 1} (${myEcon.maxAdmirals || 1} Adm, ${myEcon.maxRaidCommanders || 1} Raid)`;
          const govNote = myEcon.govCapitalUpkeep > 0 ? ` | Gov Cap Lv ${myEcon.govCapitalLevel}: -${myEcon.govCapitalUpkeep}` : "";
          const overNote = myEcon.overextensionPenalty > 0 ? ` | Overextension (-${myEcon.overextensionPenaltyPct}%): -${myEcon.overextensionPenalty}` : "";
          $("#cpTreasuryBadge")
            .text(`${treasuryVal} pts (${sign}${myEcon.netIncome}/t${bpTxt})`)
            .attr(
              "title",
              `Gross Colonies: +${myEcon.grossColonyIncome} | Outpost Upkeep: -${myEcon.outpostUpkeep} | Ship Upkeep: -${myEcon.shipUpkeep}${hqUpkeepNote}${govNote}${overNote}`
            );
        } else {
          $("#cpTreasuryBadge").text(`${treasuryVal} pts`).attr("title", "");
        }
        if (mySlot && mySlot.faction) {
          const myCol = mySlot.color || getPlayerColor(state.userId, "#4da6ff");
          $("#cpFactionBadge").html(
            `<span class="cp-color-dot" style="background:${escapeHtml(myCol)};vertical-align:middle;margin-right:5px;"></span>${escapeHtml(state.username)} · ${escapeHtml(mySlot.faction)}`
          );
        }

        const $endBtn = $("#btnEndPhaseTurn");
        if (mySlot && !phaseDef.auto) {
          const baseLabel = phaseDef.actionLabel || "End Phase";
          $endBtn
            .removeAttr("hidden")
            .text(mySlot.isReady ? `${baseLabel} ✓ (Undo)` : baseLabel);
        } else {
          $endBtn.attr("hidden", true);
        }

        if (camp.dmPlayerId === state.userId) {
          $("#cpCmMenuWrap").removeAttr("hidden");
        } else {
          $("#cpCmMenuWrap").attr("hidden", true);
        }

        if (state.lastPhaseKey !== camp.phase) {
          state.lastPhaseKey = camp.phase;
          state.phaseActionClosed = false;
        }

        renderOutliner();
        renderPhaseFlowWidget();
        renderInitialFleetPanel();
        renderDeployPanel();
        renderCombatListPanel();
        renderPhaseActionButton();
        if (!$("#cpFleetManagerModal").is("[hidden]")) {
          renderFleetManager();
        }
        if (!$("#cpEconomyLedgerModal").is("[hidden]")) {
          renderEconomyLedger();
        }
        if (!$("#cpCombatDeclareModal").is("[hidden]")) {
          renderCombatDeclareModal();
        }
        if (!$("#cpDiplomacyModal").is("[hidden]")) {
          renderDiplomacyModal();
        }
        if (!$("#cpHistoryModal").is("[hidden]")) {
          renderHistoryModal();
        }
        if (!$("#cpSystemManageModal").is("[hidden]")) {
          renderSystemManageModal();
        }
        if (state.selectedSystemId) {
          renderSystemHexMap();
        }
        refreshOpenFleetDetails();
        resizeCanvas();
      })
      .fail(xhr => {
        const msg = (xhr.responseJSON && xhr.responseJSON.error) ? xhr.responseJSON.error : "Failed to load campaign.";
        $("#cpCampaignTitle").text(msg);
      });
  }

  $(function () {
    const body = document.body;
    state.campaignId = parseInt(body.dataset.campaignId || "0", 10);
    state.userId = parseInt(body.dataset.userid || "0", 10);
    state.username = body.dataset.username || "Commander";

    window.addEventListener("resize", () => {
      resizeCanvas();
      renderSystemHexMap();
    });
    loadCampaign(true);

    $("#btnOpenInitialFleet").on("click", () => $("#cpInitialFleetPanel").removeAttr("hidden"));
    $("#btnCloseInitialPanel").on("click", () => $("#cpInitialFleetPanel").attr("hidden", true));
    $("#cpShipSearch").on("input", renderShipCatalog);
    $("#cpShipCategory").on("change", renderShipCatalog);

    function submitCurrentPhaseReady() {
      if (!state.campaign || !state.campaign.mySlot) return;
      const nextReady = !state.campaign.mySlot.isReady;

      // Client-side guard with immediate popup if player tries to end Combat Resolution while combats are still active
      if (nextReady && state.campaign.phase === "campaign_combat_resolution") {
        const activeBattles = (state.campaign.contestedSystems || []).filter(
          cs => cs.hasAttack && (!cs.battle || cs.battle.status !== "RESOLVED")
        );
        if (activeBattles.length > 0) {
          const names = activeBattles.map(cs => cs.systemName).join(", ");
          window.alert(`You still have active combats (${names}). Finish your battle(s) and click "Declare Combat Finished" on the combat icon before ending Combat Resolution.`);
          return;
        }
      }

      $.ajax({
        url: "campaignApi.php",
        method: "POST",
        contentType: "application/json; charset=utf-8",
        data: JSON.stringify({
          action: "submit_phase_ready",
          campaignId: state.campaignId,
          ready: nextReady
        })
      })
        .done(() => loadCampaign(false))
        .fail(xhr => {
          const msg = (xhr.responseJSON && xhr.responseJSON.error) ? xhr.responseJSON.error : "Could not update phase ready state.";
          if (state.campaign && state.campaign.phase === "campaign_initial") {
            showInitialStatus(msg);
          } else {
            window.alert(msg);
          }
        });
    }

    $("#btnLockInitialFleet").on("click", submitCurrentPhaseReady);
    $("#btnEndPhaseTurn").on("click", submitCurrentPhaseReady);

    $("#btnCmFunctions").on("click", function (e) {
      e.stopPropagation();
      const $menu = $("#cpCmMenu");
      const opening = $menu.is("[hidden]");
      if (opening) {
        $menu.removeAttr("hidden");
        $(this).attr("aria-expanded", "true");
      } else {
        $menu.attr("hidden", true);
        $(this).attr("aria-expanded", "false");
      }
    });

    $(document).on("click", function (e) {
      if (!$(e.target).closest("#cpCmMenuWrap").length) {
        $("#cpCmMenu").attr("hidden", true);
        $("#btnCmFunctions").attr("aria-expanded", "false");
      }
      if (!$(e.target).closest("#cpContextMenu").length && !$(e.target).is("#cpMapCanvas, #cpHexCanvas")) {
        closeContextMenu();
      }
    });

    $(document).on("keydown", function (e) {
      if (e.key === "Escape") closeContextMenu();
    });

    $("#btnCloseCampaign").on("click", function () {
      if (!state.campaign) return;
      if (!window.confirm(`Close down "${state.campaign.name}"? This will end and remove the campaign for all players.`)) {
        return;
      }
      const $btn = $(this).prop("disabled", true);
      $.ajax({
        url: "campaignApi.php",
        method: "POST",
        contentType: "application/json; charset=utf-8",
        data: JSON.stringify({
          action: "cancel",
          campaignId: state.campaignId
        })
      })
        .done(() => {
          window.location.href = "campaigns.php";
        })
        .fail(xhr => {
          const msg = (xhr.responseJSON && xhr.responseJSON.error) ? xhr.responseJSON.error : "Could not close campaign.";
          alert(msg);
          $btn.prop("disabled", false);
        });
    });

    // Poll every 5s when waiting for other players to click End Turn / End Phase
    setInterval(() => {
      if (state.campaign && state.campaign.mySlot && state.campaign.mySlot.isReady) {
        loadCampaign(false);
      }
    }, 5000);

    $("#btnToggleDeployPanel").on("click", function () {
      const $panel = $("#cpDeployPanel");
      const $b = $("#cpDeployBody");
      const isHidden = $b.is("[hidden]");
      if (isHidden) {
        $b.removeAttr("hidden");
        $panel.removeClass("is-minimized");
        $(this).html("&minus;").attr("title", "Minimize");
      } else {
        $b.attr("hidden", true);
        $panel.addClass("is-minimized");
        $(this).text("+").attr("title", "Expand");
      }
    });

    $("#btnCloseDeployPanel, #btnCloseInitialBanner").on("click", function () {
      state.phaseActionClosed = true;
      renderInitialFleetPanel();
      renderDeployPanel();
      renderPhaseActionButton();
    });

    $("#btnPhaseActionToggle").on("click", function () {
      state.phaseActionClosed = !state.phaseActionClosed;
      renderInitialFleetPanel();
      renderDeployPanel();
      renderCombatListPanel();
      renderPhaseActionButton();
      if (!state.phaseActionClosed && state.campaign) {
        if (state.campaign.phase === "campaign_deploy") {
          bringWindowToFront(document.getElementById("cpDeployPanel"));
        } else if (state.campaign.phase === "campaign_initial") {
          bringWindowToFront(document.getElementById("cpInitialBanner"));
        } else if (state.campaign.phase === "campaign_combat" || state.campaign.phase === "campaign_combat_resolution") {
          bringWindowToFront(document.getElementById("cpCombatListPanel"));
        }
      }
    });

    $("#btnToggleOutliner").on("click", function () {
      const $b = $("#cpOutlinerBody");
      const isHidden = $b.is("[hidden]");
      if (isHidden) {
        $b.removeAttr("hidden");
        $(this).html("&minus;");
      } else {
        $b.attr("hidden", true);
        $(this).text("+");
      }
    });

    $(document).on("keydown", function (e) {
      if (e.key === "Escape" && state.movingFleetId) {
        cancelFleetMoveMode();
      }
    });

    $("#btnCloseSystemHex").on("click", closeSystemHexWindow);
    $("#btnHexManageSystem").on("click", () => {
      if (state.selectedSystemId) openSystemManageModal(state.selectedSystemId, "overview");
    });
    $("#btnCloseSystemManage, #cpSmBackdrop").on("click", closeSystemManageModal);
    $("#btnSmOpenHexView").on("click", () => {
      const sid = state.sysMgmtSystemId;
      closeSystemManageModal();
      if (sid) selectSystem(sid, true);
    });
    $("#cpSmTabs").on("click", ".cp-sm-tab", function () {
      const nextTab = $(this).attr("data-sm-tab");
      if (!nextTab) return;
      state.sysMgmtTab = nextTab;
      if (nextTab === "shipyard" && state.campaign && state.campaign.mySlot) {
        loadFactionShipCatalog(state.campaign.mySlot.faction);
      }
      renderSystemManageModal();
    });
    $("#btnCloseSysPlanet").on("click", closeSysPlanetView);
    $("#btnCloseDetails").on("click", closeDetailsPanel);
    $("#btnOpenFleetManager").on("click", () => { $("#cpCommandMenu").attr("hidden", true); openFleetManager(); });
    $("#btnCloseFleetManager, #cpFmBackdrop").on("click", closeFleetManager);
    $("#btnOpenEconomyLedger, #cpTreasuryBadge").on("click", () => { $("#cpCommandMenu").attr("hidden", true); openEconomyLedger(); });
    $("#btnCloseEconomyLedger, #cpLedgerBackdrop").on("click", closeEconomyLedger);
    $("#btnOpenDiplomacy").on("click", () => { $("#cpCommandMenu").attr("hidden", true); openDiplomacyModal(); });
    $("#btnCloseDiplomacy, #cpDiplomacyBackdrop").on("click", closeDiplomacyModal);
    $("#btnOpenHistory").on("click", () => { $("#cpCommandMenu").attr("hidden", true); openHistoryModal(); });
    $("#btnCloseHistory, #cpHistoryBackdrop").on("click", closeHistoryModal);
    $("#btnRefreshHistory").on("click", () => { loadCampaign(false); loadHistoryLog(); });
    $("#cpHistoryTabs").on("click", ".cp-sm-tab", function () {
      state.historyTab = $(this).attr("data-history-tab") || "battles";
      renderHistoryModal();
    });
    $("#btnRefreshCombats").on("click", () => loadCampaign(false));
    $("#btnCloseCombatListPanel").on("click", () => {
      state.phaseActionClosed = true;
      renderCombatListPanel();
      renderPhaseActionButton();
    });
    $("#btnCommandMenu").on("click", function (e) {
      e.stopPropagation();
      const $menu = $("#cpCommandMenu");
      const opening = $menu.is("[hidden]");
      $("#cpCmMenu").attr("hidden", true);
      if (opening) {
        $menu.removeAttr("hidden");
        $(this).attr("aria-expanded", "true");
      } else {
        $menu.attr("hidden", true);
        $(this).attr("aria-expanded", "false");
      }
    });
    $(document).on("click", function (e) {
      if (!$(e.target).closest("#cpCommandMenuWrap").length) {
        $("#cpCommandMenu").attr("hidden", true);
        $("#btnCommandMenu").attr("aria-expanded", "false");
      }
    });
    $("#btnCloseCombatModal, #cpCombatBackdrop").on("click", closeCombatDeclareModal);
    $("#cpLedgerTabs").on("click", ".cp-sm-tab", function () {
      state.ledgerTab = $(this).attr("data-ledger-tab") || "overview";
      renderEconomyLedger();
    });

    // ── Make all floating windows draggable by their title bar & bring-to-front on click ──
    let topWindowZ = 28;

    function bringWindowToFront(winEl) {
      if (!winEl) return;
      topWindowZ = Math.min(44, topWindowZ + 1);
      if (topWindowZ >= 44) {
        // Normalize z-indices cleanly if user clicked many times
        document.querySelectorAll(".cp-details-panel, .cp-deploy-panel, .cp-outliner, .cp-hex-window, .cp-initial-banner, .cp-inspect-window").forEach(el => {
          el.style.zIndex = "22";
        });
        topWindowZ = 28;
      }
      winEl.style.zIndex = String(topWindowZ);
    }

    function makeDraggableWindow(winSelector, handleSelector, keepInModal) {
      const winEl = document.querySelector(winSelector);
      if (!winEl) return;
      const handleEl = handleSelector ? winEl.querySelector(handleSelector) : winEl;
      if (!handleEl) return;

      if (!keepInModal) {
        winEl.addEventListener("mousedown", () => bringWindowToFront(winEl));
      }

      let drag = null;
      handleEl.addEventListener("mousedown", function (e) {
        if (e.button !== 0) return;
        if ($(e.target).closest("button, a, input, select, textarea, .cp-resize-handle").length) return;
        e.preventDefault();
        if (!keepInModal) bringWindowToFront(winEl);

        const rect = winEl.getBoundingClientRect();
        winEl.style.animation = "none";
        winEl.style.transform = "none";
        winEl.style.position = "fixed";
        winEl.style.left = `${Math.round(rect.left)}px`;
        winEl.style.top = `${Math.round(rect.top)}px`;
        winEl.style.width = `${Math.round(rect.width)}px`;
        if (winEl.id === "cpSystemHexWindow" || winEl.id === "cpFleetInspectWindow") {
          winEl.style.height = `${Math.round(rect.height)}px`;
        }
        winEl.style.right = "auto";
        winEl.style.bottom = "auto";
        winEl.style.margin = "0";
        winEl.classList.add("cp-window-dragging");

        drag = {
          startX: e.clientX,
          startY: e.clientY,
          origLeft: rect.left,
          origTop: rect.top,
          w: rect.width,
          h: rect.height
        };
      });

      window.addEventListener("mousemove", function (e) {
        if (!drag) return;
        const dx = e.clientX - drag.startX;
        const dy = e.clientY - drag.startY;
        const minTop = keepInModal ? 8 : 64;
        const maxLeft = Math.max(8, window.innerWidth - 80);
        const maxTop = Math.max(minTop, window.innerHeight - 48);
        const nextLeft = Math.max(-drag.w + 80, Math.min(maxLeft, drag.origLeft + dx));
        const nextTop = Math.max(minTop, Math.min(maxTop, drag.origTop + dy));
        winEl.style.left = `${Math.round(nextLeft)}px`;
        winEl.style.top = `${Math.round(nextTop)}px`;
      });

      window.addEventListener("mouseup", function () {
        if (!drag) return;
        drag = null;
        winEl.classList.remove("cp-window-dragging");
      });
    }

    makeDraggableWindow("#cpDetailsPanel", ".cp-details-head", false);
    makeDraggableWindow("#cpDeployPanel", ".cp-initial-head", false);
    makeDraggableWindow("#cpCombatListPanel", ".cp-initial-head", false);
    makeDraggableWindow("#cpOutliner", ".cp-outliner-head", false);
    makeDraggableWindow("#cpSystemHexWindow", ".cp-hex-window-head", false);
    makeDraggableWindow("#cpInitialBanner", null, false);
    makeDraggableWindow("#cpFleetManagerModal .cp-modal-panel", ".cp-initial-head", true);
    makeDraggableWindow("#cpEconomyLedgerModal .cp-modal-panel", ".cp-initial-head", true);
    makeDraggableWindow("#cpDiplomacyModal .cp-modal-panel", ".cp-initial-head", true);
    makeDraggableWindow("#cpHistoryModal .cp-modal-panel", ".cp-initial-head", true);
    makeDraggableWindow("#cpFleetInspectWindow", ".cp-inspect-head", false);
    $("#btnCloseFleetInspect").on("click", closeFleetScsInspector);

    // Resizable In-Page Fleet SCS Inspector Window
    const inspectWin = document.getElementById("cpFleetInspectWindow");
    if (inspectWin) {
      let insResize = null;
      inspectWin.querySelectorAll("[data-inspect-resize]").forEach(handle => {
        handle.addEventListener("mousedown", function (e) {
          e.preventDefault();
          e.stopPropagation();
          bringWindowToFront(inspectWin);
          const rect = inspectWin.getBoundingClientRect();
          inspectWin.style.transform = "none";
          inspectWin.style.left = `${Math.round(rect.left)}px`;
          inspectWin.style.top = `${Math.round(rect.top)}px`;
          inspectWin.style.width = `${Math.round(rect.width)}px`;
          inspectWin.style.height = `${Math.round(rect.height)}px`;
          inspectWin.style.right = "auto";
          inspectWin.style.bottom = "auto";
          inspectWin.classList.add("cp-window-resizing");
          insResize = {
            dir: handle.dataset.inspectResize || "se",
            startX: e.clientX,
            startY: e.clientY,
            startW: rect.width,
            startH: rect.height,
            left: rect.left,
            top: rect.top
          };
        });
      });

      window.addEventListener("mousemove", function (e) {
        if (!insResize) return;
        const dx = e.clientX - insResize.startX;
        const dy = e.clientY - insResize.startY;
        if (insResize.dir === "e" || insResize.dir === "se") {
          const maxW = Math.max(680, window.innerWidth - insResize.left - 12);
          inspectWin.style.width = `${Math.round(Math.max(680, Math.min(maxW, insResize.startW + dx)))}px`;
        }
        if (insResize.dir === "s" || insResize.dir === "se") {
          const maxH = Math.max(440, window.innerHeight - insResize.top - 12);
          inspectWin.style.height = `${Math.round(Math.max(440, Math.min(maxH, insResize.startH + dy)))}px`;
        }
      });

      window.addEventListener("mouseup", function () {
        if (insResize) {
          insResize = null;
          inspectWin.classList.remove("cp-window-resizing");
        }
      });
    }

    // Resizable Deploy Ships Panel (drag right edge, bottom edge, or bottom-right corner)
    const deployPanel = document.getElementById("cpDeployPanel");
    if (deployPanel) {
      let depResize = null;
      deployPanel.querySelectorAll("[data-deploy-resize]").forEach(handle => {
        handle.addEventListener("mousedown", function (e) {
          e.preventDefault();
          e.stopPropagation();
          bringWindowToFront(deployPanel);
          const rect = deployPanel.getBoundingClientRect();
          deployPanel.style.left = `${Math.round(rect.left)}px`;
          deployPanel.style.top = `${Math.round(rect.top)}px`;
          deployPanel.style.width = `${Math.round(rect.width)}px`;
          deployPanel.style.height = `${Math.round(rect.height)}px`;
          deployPanel.style.right = "auto";
          deployPanel.style.bottom = "auto";
          depResize = {
            dir: handle.dataset.deployResize || "se",
            startX: e.clientX,
            startY: e.clientY,
            startW: rect.width,
            startH: rect.height,
            left: rect.left,
            top: rect.top
          };
        });
      });

      window.addEventListener("mousemove", function (e) {
        if (!depResize) return;
        const dx = e.clientX - depResize.startX;
        const dy = e.clientY - depResize.startY;
        if (depResize.dir === "e" || depResize.dir === "se") {
          const maxW = Math.max(520, window.innerWidth - depResize.left - 12);
          deployPanel.style.width = `${Math.round(Math.max(520, Math.min(maxW, depResize.startW + dx)))}px`;
        }
        if (depResize.dir === "s" || depResize.dir === "se") {
          const maxH = Math.max(220, window.innerHeight - depResize.top - 12);
          deployPanel.style.height = `${Math.round(Math.max(220, Math.min(maxH, depResize.startH + dy)))}px`;
        }
      });

      window.addEventListener("mouseup", function () {
        depResize = null;
      });
    }

    // Resizable Star System Hex Map Window (works both before and after dragging)
    const hexWin = document.getElementById("cpSystemHexWindow");
    if (hexWin) {
      let resizeState = null;

      hexWin.querySelectorAll(".cp-resize-handle").forEach(handle => {
        handle.addEventListener("mousedown", function (e) {
          e.preventDefault();
          e.stopPropagation();
          bringWindowToFront(hexWin);
          const rect = hexWin.getBoundingClientRect();
          hexWin.style.animation = "none";
          hexWin.style.left = `${Math.round(rect.left)}px`;
          hexWin.style.top = `${Math.round(rect.top)}px`;
          hexWin.style.width = `${Math.round(rect.width)}px`;
          hexWin.style.height = `${Math.round(rect.height)}px`;
          hexWin.style.right = "auto";
          hexWin.style.bottom = "auto";

          resizeState = {
            dir: handle.dataset.resizeDir || "nw",
            startX: e.clientX,
            startY: e.clientY,
            startLeft: rect.left,
            startTop: rect.top,
            startW: rect.width,
            startH: rect.height
          };
        });
      });

      window.addEventListener("mousemove", function (e) {
        if (!resizeState) return;
        const dx = e.clientX - resizeState.startX;
        const dy = e.clientY - resizeState.startY;
        const dir = resizeState.dir;

        if (dir === "w" || dir === "nw") {
          const rightEdge = resizeState.startLeft + resizeState.startW;
          const nextLeft = Math.max(10, Math.min(rightEdge - 440, resizeState.startLeft + dx));
          hexWin.style.left = `${Math.round(nextLeft)}px`;
          hexWin.style.width = `${Math.round(rightEdge - nextLeft)}px`;
        }
        if (dir === "n" || dir === "nw") {
          const bottomEdge = resizeState.startTop + resizeState.startH;
          const nextTop = Math.max(64, Math.min(bottomEdge - 320, resizeState.startTop + dy));
          hexWin.style.top = `${Math.round(nextTop)}px`;
          hexWin.style.height = `${Math.round(bottomEdge - nextTop)}px`;
        }
        renderSystemHexMap();
      });

      window.addEventListener("mouseup", function () {
        if (resizeState) {
          resizeState = null;
          renderSystemHexMap();
        }
      });

      const canvasWrap = hexWin.querySelector(".cp-hex-canvas-wrap");
      if (canvasWrap && typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(() => {
          if (!hexWin.hidden) renderSystemHexMap();
        });
        ro.observe(canvasWrap);
      }
    }

    // Interactive Numbered System Hex Map hover & click
    const hexCanvas = document.getElementById("cpHexCanvas");
    if (hexCanvas) {
      function getSelectedSystem() {
        if (!state.campaign || !state.selectedSystemId) return null;
        return (state.campaign.mapConfig.systems || []).find(s => s.id === state.selectedSystemId) || null;
      }

      function findHexAtEvent(e) {
        const rect = hexCanvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        let best = null;
        let bestD = Infinity;
        for (const cell of state.hexCells) {
          const d = Math.hypot(sx - cell.cx, sy - cell.cy);
          if (d <= cell.r * 0.96 && d < bestD) {
            bestD = d;
            best = cell;
          }
        }
        return best;
      }

      function findSystemObjectAtEvent(e) {
        const rect = hexCanvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        let best = null;
        let bestD = Infinity;
        for (const item of state.hexObjectHits) {
          const d = Math.hypot(sx - item.x, sy - item.y);
          if (d <= item.r && d < bestD) {
            bestD = d;
            best = item.obj;
          }
        }
        return best;
      }

      hexCanvas.addEventListener("mousemove", function (e) {
        const sys = getSelectedSystem();
        if (!isSystemHexGridEnabled(sys)) {
          const objHit = findSystemObjectAtEvent(e);
          hexCanvas.style.cursor = objHit ? "pointer" : "default";
          if (state.hoveredHex) {
            state.hoveredHex = null;
            renderSystemHexMap();
          }
          return;
        }
        hexCanvas.style.cursor = "pointer";
        const hit = findHexAtEvent(e);
        const prev = state.hoveredHex;
        const changed = (!prev && hit) || (prev && !hit) || (prev && hit && (prev.col !== hit.col || prev.row !== hit.row));
        if (changed) {
          state.hoveredHex = hit ? { col: hit.col, row: hit.row } : null;
          renderSystemHexMap();
        }
      });

      hexCanvas.addEventListener("mouseleave", function () {
        hexCanvas.style.cursor = "";
        if (state.hoveredHex) {
          state.hoveredHex = null;
          renderSystemHexMap();
        }
      });

      hexCanvas.addEventListener("click", function (e) {
        const sys = getSelectedSystem();
        if (!sys) return;

        if (!isSystemHexGridEnabled(sys)) {
          const obj = findSystemObjectAtEvent(e);
          if (!obj) {
            closeContextMenu();
            return;
          }
          if (obj.iconType === "planet") {
            closeContextMenu();
            openSysPlanetView(sys, obj);
          } else if (ICON_META[obj.iconType]) {
            if (obj.iconType === "fleet" || obj.iconType === "freighter") {
              openObjectDetails(obj);
            }
            openObjectContextMenu(obj, e.clientX, e.clientY);
          } else {
            closeContextMenu();
            openObjectDetails(obj);
          }
          return;
        }

        const hit = findHexAtEvent(e);
        if (!hit) {
          closeContextMenu();
          return;
        }
        state.selectedHex = { col: hit.col, row: hit.row };
        renderSystemHexMap();

        const code = formatHexCode(hit.col, hit.row);
        const objs = state.hexObjectsByKey.get(code) || [];
        const planetObj = objs.find(o => o.iconType === "planet");
        const tactical = objs.filter(o => ICON_META[o.iconType]);
        if (planetObj) {
          closeContextMenu();
          openSysPlanetView(sys, planetObj);
        } else if (tactical.length === 1) {
          const obj = tactical[0];
          if (obj.iconType === "fleet" || obj.iconType === "freighter") {
            openObjectDetails(obj);
          }
          openObjectContextMenu(obj, e.clientX, e.clientY);
        } else {
          closeContextMenu();
          openHexDetails(sys, hit.col, hit.row);
        }
      });
    }

    $(document).on("click", "[data-cp-zoom]", function () {
      const delta = parseFloat($(this).attr("data-cp-zoom")) || 0;
      state.zoom = Math.max(0.5, Math.min(5.0, Math.round((state.zoom + delta) * 100) / 100));
      $("#cpZoomReset").text(`${Math.round(state.zoom * 100)}%`);
      renderMap();
    });

    $("#cpZoomReset").on("click", function () {
      state.zoom = 1;
      state.panX = 0;
      state.panY = 0;
      $(this).text("100%");
      renderMap();
    });

    $("#btnToggleSensors").on("click", function () {
      state.showSensorRings = !state.showSensorRings;
      $(this).toggleClass("cp-mini-btn--accent", state.showSensorRings);
      renderMap();
    });

    $("#btnToggleSupply").on("click", function () {
      state.showSupplyOverlay = !state.showSupplyOverlay;
      $(this).toggleClass("cp-mini-btn--accent", state.showSupplyOverlay);
      renderMap();
    });

    const canvas = document.getElementById("cpMapCanvas");
    if (canvas) {
      canvas.addEventListener("wheel", function (e) {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.2 : -0.2;
        state.zoom = Math.max(0.5, Math.min(5.0, Math.round((state.zoom + delta) * 100) / 100));
        $("#cpZoomReset").text(`${Math.round(state.zoom * 100)}%`);
        renderMap();
      }, { passive: false });

      canvas.addEventListener("mousemove", function (e) {
        if (state.dragging || !state.campaign) return;
        const rect = canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        let nextCombatSysId = null;
        for (const ch of state.combatIconHits) {
          if (Math.hypot(px - ch.x, py - ch.y) <= ch.r) {
            nextCombatSysId = ch.systemId;
            break;
          }
        }
        let nextKey = null;
        let bestD = Infinity;
        if (!nextCombatSysId) {
          for (const h of state.mapIconHits) {
            if (!h.entity) continue;
            const activeHitR = h.entity.iconType === "fleet" ? 24 : 18;
            const hitR = state.hoveredMapIconKey === h.entity.key ? Math.max(h.r, activeHitR) : h.r;
            const d = Math.hypot(px - h.x, py - h.y);
            if (d <= hitR && d < bestD) {
              bestD = d;
              nextKey = h.entity.key;
            }
          }
        }
        let nextSysId = null;
        if (!nextCombatSysId && !nextKey) {
          const geom = getGeometry(canvas, state.campaign.mapConfig);
          let bestSysDist = 18;
          for (const s of state.campaign.mapConfig.systems || []) {
            const sx = geom.originX + s.x * geom.scaleX;
            const sy = geom.originY + s.y * geom.scaleY;
            const d = Math.hypot(px - sx, py - sy);
            if (d <= bestSysDist) {
              bestSysDist = d;
              nextSysId = s.id;
            }
          }
        }
        if (nextCombatSysId !== state.hoveredCombatSysId || nextKey !== state.hoveredMapIconKey || nextSysId !== state.hoveredSystemId) {
          state.hoveredCombatSysId = nextCombatSysId;
          state.hoveredMapIconKey = nextKey;
          state.hoveredSystemId = nextSysId;
          canvas.style.cursor = (nextCombatSysId || nextKey || nextSysId) ? "pointer" : "";
          renderMap();
        }
      });

      canvas.addEventListener("mouseleave", function () {
        if (state.hoveredMapIconKey || state.hoveredSystemId) {
          state.hoveredMapIconKey = null;
          state.hoveredSystemId = null;
          canvas.style.cursor = "";
          renderMap();
        }
      });

      canvas.addEventListener("mousedown", function (e) {
        state.dragging = true;
        state.dragMoved = false;
        state.dragStartMouse = { x: e.clientX, y: e.clientY };
        state.dragStartPan = { x: state.panX, y: state.panY };
        canvas.classList.add("is-dragging");
      });

      window.addEventListener("mousemove", function (e) {
        if (!state.dragging || !state.dragStartMouse || !state.dragStartPan) return;
        const dx = e.clientX - state.dragStartMouse.x;
        const dy = e.clientY - state.dragStartMouse.y;
        if (Math.hypot(dx, dy) > 4) state.dragMoved = true;
        state.panX = state.dragStartPan.x + dx;
        state.panY = state.dragStartPan.y + dy;
        renderMap();
      });

      window.addEventListener("mouseup", function (e) {
        if (state.dragging && !state.dragMoved && state.campaign) {
          const rect = canvas.getBoundingClientRect();
          const px = e.clientX - rect.left;
          const py = e.clientY - rect.top;

          // 0. Check large Combat Declaration / Resolution icon above contested systems first
          for (const ch of state.combatIconHits) {
            if (Math.hypot(px - ch.x, py - ch.y) <= ch.r) {
              openCombatDeclareModal(ch.systemId);
              state.dragging = false;
              canvas.classList.remove("is-dragging");
              return;
            }
          }

          // 1. Check clickable map icons first (Fleet, Jump Gate, Star Base, Ship Yard, Mining Facility, Freighter, Mine Field)
          let iconHit = null;
          let bestIconDist = Infinity;
          for (const h of state.mapIconHits) {
            const d = Math.hypot(px - h.x, py - h.y);
            if (d <= h.r && d < bestIconDist) {
              bestIconDist = d;
              iconHit = h;
            }
          }

          if (iconHit) {
            const ent = iconHit.entity;
            state.selectedIconKey = ent.key;
            if (ent.iconType === "fleet" || ent.iconType === "freighter") {
              openObjectDetails(ent);
              // During Orders phase, clicking your own fleet immediately enables hover-to-assess movement targets on the map
              if (ent.playerId === state.userId && ent.data && ent.data.id && canChangeFleetStance()) {
                startFleetMoveMode(ent.data, { silent: true, keepMenu: true });
              }
            } else {
              renderMap();
            }
            openObjectContextMenu(ent, e.clientX, e.clientY);
          } else {
            closeContextMenu();
            // 2. Otherwise check star systems
            const geom = getGeometry(canvas, state.campaign.mapConfig);
            let hit = null;
            let bestDist = 18;
            for (const s of state.campaign.mapConfig.systems || []) {
              const sx = geom.originX + s.x * geom.scaleX;
              const sy = geom.originY + s.y * geom.scaleY;
              const d = Math.hypot(px - sx, py - sy);
              if (d <= bestDist) {
                bestDist = d;
                hit = s;
              }
            }
            if (state.movingFleetId) {
              if (hit && state.moveTargets.has(hit.id)) {
                submitFleetMoveOrder(state.movingFleetId, hit.id);
              } else {
                cancelFleetMoveMode();
              }
            } else if (hit) {
              selectSystem(hit.id, false);
              openSystemContextMenu(hit, e.clientX, e.clientY);
            } else {
              selectSystem(null, false);
            }
          }
        }
        state.dragging = false;
        canvas.classList.remove("is-dragging");
      });
    }
  });
})(jQuery);
