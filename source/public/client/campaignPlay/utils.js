(function (global) {
  "use strict";
  const HEX_COLS = 28;
  const HEX_ROWS = 24;
  const STAR_COL = 14;
  const STAR_ROW = 12;
  let _getSlotByPlayerId = () => null;
  let _getPlayerColor = (_, fallback) => fallback || "#6ad4ff";
  function getSlotByPlayerId(playerId) { return _getSlotByPlayerId(playerId); }
  function getPlayerColor(playerId, fallbackColor) { return _getPlayerColor(playerId, fallbackColor); }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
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

  function getCanvasDpr() {
    return Math.min(3, Math.max(window.devicePixelRatio || 1, 2));
  }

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

  function formatHexCode(col, row) {
    return String(col).padStart(2, "0") + String(row).padStart(2, "0");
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

  function computeHsb2DetectionChance(distU) {
    const frac = Math.min(1, Math.max(0, distU - 1.0));
    return Math.round(25 + frac * 50);
  }

  function computeCumulativeDetectionChance(waypoints) {
    let undetected = 1.0;
    (waypoints || []).forEach(leg => {
      const c = Math.max(0, Math.min(100, Number(leg.detectionChance || 0)));
      undetected *= (1.0 - c / 100.0);
    });
    return Math.round((1.0 - undetected) * 100);
  }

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

  global.FVCampaignPlayUtils = {
    setPlayerLookups(getSlotFn, getColorFn) {
      _getSlotByPlayerId = typeof getSlotFn === "function" ? getSlotFn : (() => null);
      _getPlayerColor = typeof getColorFn === "function" ? getColorFn : ((_, fb) => fb || "#6ad4ff");
    },
    escapeHtml,
    normalizeBuildingIconType,
    getCanvasDpr,
    hexToRgba,
    getShipRawPointCost,
    getFleetLeadImagePath,
    mulberry32,
    formatHexCode,
    getHexGeometry,
    getFittedSystemGeometry,
    hexCenter,
    hexDistance,
    getHexRing,
    drawHexPolygon,
    flattenFactionShips,
    computeHsb2DetectionChance,
    computeCumulativeDetectionChance,
    getSystemBuildLocations,
    getCombatChoiceIconSvg,
    renderBattleOutcomeBlock,
    getPlanetMoonsForView,
    computeFleetHqUpkeepClient
  };
})(window);
