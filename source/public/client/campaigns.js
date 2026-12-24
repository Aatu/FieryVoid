(function ($) {
  "use strict";

  const RESOURCE_LABELS = {
    scarce: "Scarce",
    low: "Low",
    standard: "Standard",
    rich: "Rich",
    abundant: "Abundant"
  };

  const RESOURCE_BASE_SCORE = {
    scarce: 2,
    low: 4,
    standard: 5,
    rich: 7,
    abundant: 9
  };

  const MAP_PRESETS = {
    small: { width: 8, height: 6, starSystems: 10 },
    medium: { width: 12, height: 8, starSystems: 18 },
    large: { width: 16, height: 12, starSystems: 32 }
  };

  const STAR_PREFIXES = [
    "Epsilon", "Proxima", "Sigma", "Vega", "Altair", "Deneb", "Rigel", "Antares",
    "Cygnus", "Draconis", "Lyra", "Orion", "Centauri", "Tau", "Omicron", "Zeta",
    "Helios", "Kestrel", "Borealis", "Nereid", "Vanguard", "Corvus", "Thule", "Aegis"
  ];

  const TOOL_HINTS = {
    select: "Click a star to inspect, or drag selected star(s) to move.",
    box: "Drag a box to select multiple stars, or drag any selected star to move the group.",
    add: "Click anywhere on the map to place a new star system.",
    gate: "Click Star A, then click Star B to toggle a Jump Gate connection.",
    delete: "Click any star system to delete it and its Jump Gates."
  };

  const TERRAIN_LABELS = {
    nebula: "Nebula Cloud",
    black_hole: "Black Hole",
    pulsar: "Pulsar",
    asteroid_field: "Asteroid Field",
    ion_storm: "Ion Storm",
    void_rift: "Void Rift"
  };

  const PLANET_TYPES = [
    "Terran",
    "Barren",
    "Gas Giant",
    "Ice World",
    "Volcanic",
    "Mining"
  ];

  const BODY_CATEGORY_LABELS = {
    planet: "Planet",
    asteroid_belt: "Asteroid Belt",
    comet: "Comet",
    jump_gate: "Jump Gate",
    station: "Station"
  };

  const SYS_TOOL_HINTS = {
    select: "Click a planet to open Planet View, or drag any object to move it around the star.",
    planet: "Click anywhere in the system to place a new Planet.",
    asteroid_belt: "Click at an orbital distance from the star to place an Asteroid Belt.",
    comet: "Click anywhere in the system to place a Comet.",
    jump_gate: "Click anywhere in the system to place a Jump Gate.",
    delete: "Click any object in the system to delete it."
  };

  const DEFAULT_ECONOMY_RULES = {
    initialFleetPoints: 3000,
    baseFleetPoints: 3000,
    maxFleetPoints: 4500,
    raidFleetPoints: 1200,
    fleetHqSizeBonus: 500,
    fleetHqMaxLevel: 4,
    fleetHqUpkeepBasePct: 2,
    shipUpkeepRate: 0.10,
    systemDefenseCap: 800,
    cpuDefenseLevel: "normal",
    supplyBaseCapacity: 300,
    supplyBaseLevelBonus: 200,
    supplyNonGateLossPct: 10,
    supplyGateLossPct: 0,
    outpostUpkeep: 50,
    colonyBaseIncome: 150,
    homeworldIncome: 400,
    foundOutpostCost: 200,
    upgradeOutpostToColonyCost: 600
  };

  const DEFAULT_PLANET_QUALITIES = {
    poor:     { label: "Poor",     multiplier: 0.6 },
    marginal: { label: "Marginal", multiplier: 0.8 },
    standard: { label: "Standard", multiplier: 1.0 },
    rich:     { label: "Rich",     multiplier: 1.2 },
    pristine: { label: "Pristine", multiplier: 1.4 }
  };

  function cloneDefaultEconomyRules() {
    return Object.assign({}, DEFAULT_ECONOMY_RULES);
  }

  function cloneDefaultPlanetQualities() {
    const out = {};
    Object.keys(DEFAULT_PLANET_QUALITIES).forEach(k => {
      out[k] = Object.assign({}, DEFAULT_PLANET_QUALITIES[k]);
    });
    return out;
  }

  const state = {
    userId: 0,
    username: "",
    defaultCampaignName: "New Campaign",
    ruleSet: "fv_test_campaign",
    playerCount: 4,
    reservedSlots: [],
    factions: [],
    factionsLoaded: false,
    selectedFactions: new Set(),
    economyRules: cloneDefaultEconomyRules(),
    planetQualities: cloneDefaultPlanetQualities(),
    draftEconomyRules: null,
    draftPlanetQualities: null,
    econModelSdfMode: "border",
    mapConfig: {
      width: 12,
      height: 8,
      starSystems: 18,
      habitableRate: 40,
      resourceAbundance: "standard",
      seed: 104729,
      systems: [],
      jumpGates: [], // [{ from: id, to: id }]
      terrainFeatures: [], // [{ id, type, name, x, y, radius }]
      fallbackTemplate: {
        name: "Frontier Sector",
        count: 3,
        planetsPerSys: 3,
        habRate: 25,
        resources: 4
      },
      customFallbacks: {}, // { [race]: { planetsPerSys, habRate, resources } }
      startZones: [], // [{ slotNumber, x, y, radius }]
      raceTemplates: {} // { [race]: { systems: [...3 stars...], gates: [[0,1],[0,2]] } }
    },
    draftMapConfig: null,
    draggingStartZoneSlot: null,
    mapPreviewMode: "racial",
    simulatedActiveRaces: new Set(),
    showAllBeacons: false,
    hoverPlaceGrid: null,
    mapFullscreen: false,
    mapPanelsHidden: false,
    mapTool: "select",
    selectedSystemId: null,
    selectedSystemIds: new Set(),
    selectedTerrainId: null,
    selectedTerrainIds: new Set(),
    pendingGateFromId: null,
    draggingSystemId: null,
    draggingTerrainId: null,
    dragStartGrid: null,
    dragGroupStarts: null,
    marquee: null,
    groupScaleBase: null,
    dragMoved: false,
    sysTool: "select",
    selectedBodyIndex: null,
    draggingBodyIndex: null,
    sysDragMoved: false,
    selectedMoonIndex: null,
    draggingMoonIndex: null,
    views: {
      galaxy: { zoom: 1, panX: 0, panY: 0 },
      system: { zoom: 1, panX: 0, panY: 0 },
      planet: { zoom: 1, panX: 0, panY: 0 }
    },
    panningView: null,
    panStartMouse: null,
    panStartOffset: null
  };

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

  function clampInt(val, min, max, fallback) {
    const n = parseInt(val, 10);
    if (Number.isNaN(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  function clampFloat(val, min, max, fallback) {
    const n = parseFloat(val);
    if (Number.isNaN(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /**
   * Builds a default 3-star home system blueprint for a race:
   * - 1 resource-rich homeworld system (1 habitable planet + resource planets)
   * - 2 surrounding colony systems (1 habitable planet each + resource planets)
   * Varied across the 3 stars per race, but identical net totals across all races:
   * Net Totals: 12 Planets, 3 Habitable (1 per star), 20 Resources, 10 Moons, 3 Asteroid Belts.
   */
  function buildDefaultRaceTemplate(race) {
    const rng = mulberry32(hashString(race));
    const resVariants = [
      [10, 5, 5],
      [9, 6, 5],
      [9, 7, 4],
      [8, 7, 5],
      [10, 6, 4]
    ];
    const planetVariants = [
      [5, 4, 3],
      [5, 3, 4],
      [6, 3, 3],
      [4, 4, 4]
    ];
    const moonVariants = [
      [4, 3, 3],
      [5, 3, 2],
      [4, 4, 2]
    ];
    const beltVariants = [
      [1, 1, 1],
      [2, 1, 0],
      [1, 2, 0]
    ];

    const rSplit = resVariants[Math.floor(rng() * resVariants.length)];
    const pSplit = planetVariants[Math.floor(rng() * planetVariants.length)];
    const mSplit = moonVariants[Math.floor(rng() * moonVariants.length)];
    const bSplit = beltVariants[Math.floor(rng() * beltVariants.length)];

    const baseAng = rng() * Math.PI * 2;
    const dist1 = round1(1.1 + rng() * 0.4);
    const dist2 = round1(1.1 + rng() * 0.4);
    const ang1 = baseAng;
    const ang2 = baseAng + 2.1 + rng() * 0.5;
    const shortName = race.split(" ")[0];

    return {
      systems: [
        {
          name: `${race} Prime`,
          dx: 0,
          dy: 0,
          isHomeworld: true,
          planets: pSplit[0],
          habitablePlanets: 1,
          resources: rSplit[0],
          asteroidBelts: bSplit[0],
          nebulae: 0,
          moons: mSplit[0]
        },
        {
          name: `${shortName} Colony I`,
          dx: round1(Math.cos(ang1) * dist1),
          dy: round1(Math.sin(ang1) * dist1),
          isHomeworld: false,
          planets: pSplit[1],
          habitablePlanets: 1,
          resources: rSplit[1],
          asteroidBelts: bSplit[1],
          nebulae: 0,
          moons: mSplit[1]
        },
        {
          name: `${shortName} Colony II`,
          dx: round1(Math.cos(ang2) * dist2),
          dy: round1(Math.sin(ang2) * dist2),
          isHomeworld: false,
          planets: pSplit[2],
          habitablePlanets: 1,
          resources: rSplit[2],
          asteroidBelts: bSplit[2],
          nebulae: 0,
          moons: mSplit[2]
        }
      ],
      gates: [[0, 1], [0, 2]]
    };
  }

  function findClosestGalaxyStar(cfg, x, y) {
    const systems = (cfg && cfg.systems) ? cfg.systems : [];
    let best = null;
    let bestDist = Infinity;
    for (const s of systems) {
      if (s.ownerRace) continue;
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    if (!best && systems.length > 0) {
      for (const s of systems) {
        const d = Math.hypot(s.x - x, s.y - y);
        if (d < bestDist) {
          bestDist = d;
          best = s;
        }
      }
    }
    return best;
  }

  function getStartZoneRadius(cfg) {
    const diam = Math.max(1.5, Math.min(5.0, parseFloat(cfg && cfg.startZoneDiameter) || 2.5));
    return Math.round((diam * 0.5) * 100) / 100;
  }

  function validateStartZoneGateLinks(cfg) {
    const errors = [];
    const invalidSlots = new Set();
    if (!cfg || !Array.isArray(cfg.startZones) || cfg.startZones.length === 0) {
      return { valid: true, errors, invalidSlots };
    }
    const systems = Array.isArray(cfg.systems) ? cfg.systems : [];
    const sysById = new Map(systems.map(s => [s.id, s]));
    const unitStep = cfg.width > 50 ? 10 : (cfg.width > 25 ? 5 : 1);
    const gatedIds = new Set();
    (cfg.jumpGates || []).forEach(g => {
      if (g && g.from != null) gatedIds.add(g.from);
      if (g && g.to != null) gatedIds.add(g.to);
    });

    for (const z of cfg.startZones) {
      const gw = z.gatewaySystemId ? sysById.get(z.gatewaySystemId) : null;
      if (!gw) {
        invalidSlots.add(z.slotNumber);
        errors.push(`P${z.slotNumber} Start has no linked Jump Gate system within 3.0 units.`);
        continue;
      }
      const distU = Math.hypot(gw.x - z.x, gw.y - z.y) / unitStep;
      if (distU > 3.0 + 1e-6) {
        invalidSlots.add(z.slotNumber);
        errors.push(`P${z.slotNumber} Start's linked star (${gw.name}) is ${distU.toFixed(1)}u away (must be within 3.0u).`);
        continue;
      }
      if (!gatedIds.has(gw.id)) {
        invalidSlots.add(z.slotNumber);
        errors.push(`P${z.slotNumber} Start's linked star (${gw.name}) does not have a connected Jump Gate.`);
      }
    }
    return { valid: errors.length === 0, errors, invalidSlots };
  }

  function ensureStartZoneGatewayStars(cfg) {
    if (!cfg || !Array.isArray(cfg.systems) || !Array.isArray(cfg.startZones)) return;
    const systems = cfg.systems;
    const zones = cfg.startZones;
    if (zones.length === 0) return;
    const unitStep = cfg.width > 50 ? 10 : (cfg.width > 25 ? 5 : 1);
    const maxDist = 3.0 * unitStep;
    const sysById = new Map(systems.map(s => [s.id, s]));
    const insideAnyZone = (px, py) => {
      for (const oz of zones) {
        const zr = (oz.radius || getStartZoneRadius(cfg)) + 0.25;
        if (Math.hypot(px - oz.x, py - oz.y) < zr) return true;
      }
      return false;
    };

    for (const z of zones) {
      // Keep existing gateway if it is valid and <= 3.0 units away
      const cur = z.gatewaySystemId ? sysById.get(z.gatewaySystemId) : null;
      if (cur && !insideAnyZone(cur.x, cur.y) && Math.hypot(cur.x - z.x, cur.y - z.y) <= maxDist + 1e-6) {
        continue;
      }
      // Find closest star outside all start zones within 3.0 units
      let best = null, bestD = Infinity;
      for (const s of systems) {
        if (insideAnyZone(s.x, s.y)) continue;
        const d = Math.hypot(s.x - z.x, s.y - z.y);
        if (d <= maxDist + 1e-6 && d < bestD) {
          bestD = d;
          best = s;
        }
      }
      if (best) {
        z.gatewaySystemId = best.id;
        continue;
      }
      // No star within 3.0 units: place a gateway relay star just outside this Start Zone toward map center
      const cx = cfg.width * 0.5;
      const cy = cfg.height * 0.5;
      const baseAng = Math.atan2(cy - z.y, cx - z.x);
      const stepDist = Math.min(maxDist - 0.15, (z.radius || getStartZoneRadius(cfg)) + 0.55);
      let px = null, py = null;
      for (let k = 0; k < 16; k++) {
        const ang = baseAng + (k % 2 === 0 ? 1 : -1) * Math.ceil(k / 2) * 0.35;
        const tx = round1(Math.max(0.4, Math.min(cfg.width - 0.4, z.x + Math.cos(ang) * stepDist)));
        const ty = round1(Math.max(0.4, Math.min(cfg.height - 0.4, z.y + Math.sin(ang) * stepDist)));
        if (!insideAnyZone(tx, ty) && Math.hypot(tx - z.x, ty - z.y) <= maxDist + 1e-6) {
          px = tx;
          py = ty;
          break;
        }
      }
      if (px == null) {
        px = round1(Math.max(0.4, Math.min(cfg.width - 0.4, z.x + Math.cos(baseAng) * stepDist)));
        py = round1(Math.max(0.4, Math.min(cfg.height - 0.4, z.y + Math.sin(baseAng) * stepDist)));
      }
      const newId = nextSystemId(systems);
      const relay = {
        id: newId,
        name: `Gate Relay P${z.slotNumber}`,
        x: px,
        y: py,
        planets: 3,
        habitablePlanets: 1,
        resources: 5,
        asteroidBelts: 0,
        nebulae: 0,
        moons: 2,
        ownerRace: "",
        isHomeworld: false,
        hasJumpGate: true
      };
      systems.push(relay);
      sysById.set(newId, relay);
      z.gatewaySystemId = newId;
    }
  }

  function relocateStarsOutsideStartZones(cfg) {
    if (!cfg || !Array.isArray(cfg.systems) || !Array.isArray(cfg.startZones)) return false;
    const zones = cfg.startZones;
    if (zones.length === 0) return false;
    const unitStep = cfg.width > 50 ? 10 : (cfg.width > 25 ? 5 : 1);
    const minSpacingUnits = Math.max(0.3, Math.min(2.0, parseFloat(cfg.minStarSpacing) || 0.8));
    const minSpacing = minSpacingUnits * unitStep;
    const padX = Math.min(1.1, cfg.width * 0.08);
    const padY = Math.min(1.0, cfg.height * 0.08);
    const rng = mulberry32((cfg.seed || 104729) + 7919);

    const insideAnyZone = (px, py) => {
      for (const z of zones) {
        const zr = (z.radius || getStartZoneRadius(cfg)) + 0.25;
        if (Math.hypot(px - z.x, py - z.y) < zr) return true;
      }
      return false;
    };

    let movedAny = false;
    for (const s of cfg.systems) {
      if (s.ownerRace || s.isHomeworld) continue;
      if (!insideAnyZone(s.x, s.y)) continue;

      let bestPt = null;
      let bestMinD = -1;
      for (let a = 0; a < 90; a++) {
        const cx = round1(Math.max(0.3, Math.min(cfg.width - 0.3, padX + rng() * (cfg.width - padX * 2))));
        const cy = round1(Math.max(0.3, Math.min(cfg.height - 0.3, padY + rng() * (cfg.height - padY * 2))));
        if (insideAnyZone(cx, cy)) continue;
        let nearestD = Infinity;
        for (const other of cfg.systems) {
          if (other.id === s.id) continue;
          const d = Math.hypot(other.x - cx, other.y - cy);
          if (d < nearestD) nearestD = d;
        }
        if (nearestD >= minSpacing) {
          bestPt = { x: cx, y: cy };
          break;
        }
        if (nearestD > bestMinD) {
          bestMinD = nearestD;
          bestPt = { x: cx, y: cy };
        }
      }
      if (bestPt) {
        s.x = bestPt.x;
        s.y = bestPt.y;
        movedAny = true;
      }
    }

    if (movedAny) {
      zones.forEach(z => { z.gatewaySystemId = null; });
      ensureStartZoneGatewayStars(cfg);
      cfg.jumpGates = [];
      buildJumpGateCorridors(cfg.systems, cfg.jumpGates, cfg);
    } else {
      ensureStartZoneGatewayStars(cfg);
      const chk = validateStartZoneGateLinks(cfg);
      if (!chk.valid) {
        cfg.jumpGates = [];
        buildJumpGateCorridors(cfg.systems, cfg.jumpGates, cfg);
      }
    }
    return movedAny;
  }

  function syncStartZones(cfg, playerCount) {
    if (!cfg) return;
    const count = Math.max(2, Math.min(16, playerCount || 4));
    const existing = Array.isArray(cfg.startZones) ? cfg.startZones : [];
    const validIds = new Set((cfg.systems || []).map(s => s.id));
    const defaultRadius = getStartZoneRadius(cfg);
    const zones = [];
    const cx = cfg.width / 2;
    const cy = cfg.height / 2;
    const rx = Math.max(1.5, cfg.width * 0.34);
    const ry = Math.max(1.2, cfg.height * 0.34);

    for (let i = 0; i < count; i++) {
      const slotNum = i + 1;
      const prev = existing.find(z => z.slotNumber === slotNum);
      let zx, zy, zRad, gwId;
      if (prev) {
        zx = round1(Math.max(0.8, Math.min(cfg.width - 0.8, prev.x)));
        zy = round1(Math.max(0.8, Math.min(cfg.height - 0.8, prev.y)));
        zRad = defaultRadius;
        gwId = (prev.gatewaySystemId && validIds.has(prev.gatewaySystemId)) ? prev.gatewaySystemId : null;
      } else {
        const ang = (Math.PI * 2 * i) / count - Math.PI / 2;
        zx = round1(Math.max(1.0, Math.min(cfg.width - 1.0, cx + Math.cos(ang) * rx)));
        zy = round1(Math.max(1.0, Math.min(cfg.height - 1.0, cy + Math.sin(ang) * ry)));
        zRad = defaultRadius;
        gwId = null;
      }

      if (!gwId) {
        const closest = findClosestGalaxyStar(cfg, zx, zy);
        if (closest) gwId = closest.id;
      }

      zones.push({
        slotNumber: slotNum,
        x: zx,
        y: zy,
        radius: zRad,
        gatewaySystemId: gwId
      });
    }
    cfg.startZones = zones;
  }

  function ensureRaceTemplates(cfg, races) {
    if (!cfg) return;
    if (!cfg.raceTemplates || typeof cfg.raceTemplates !== "object") {
      cfg.raceTemplates = {};
    }
    (races || []).forEach(race => {
      if (!cfg.raceTemplates[race]) {
        cfg.raceTemplates[race] = buildDefaultRaceTemplate(race);
      }
    });
  }

  function nextSystemId(systems) {
    let maxId = 0;
    for (const s of systems) {
      if (s.id > maxId) maxId = s.id;
    }
    return maxId + 1;
  }

  function systemDistance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function hasJumpGate(gates, idA, idB) {
    return gates.some(g => (g.from === idA && g.to === idB) || (g.from === idB && g.to === idA));
  }

  function addJumpGate(gates, idA, idB) {
    if (idA === idB || hasJumpGate(gates, idA, idB)) return false;
    gates.push({ from: idA, to: idB });
    return true;
  }

  function toggleJumpGate(gates, idA, idB) {
    if (idA === idB) return false;
    const idx = gates.findIndex(g => (g.from === idA && g.to === idB) || (g.from === idB && g.to === idA));
    if (idx >= 0) {
      gates.splice(idx, 1);
      return false;
    }
    gates.push({ from: idA, to: idB });
    return true;
  }

  function segmentsIntersect(a, b, c, d) {
    if (a.id === c.id || a.id === d.id || b.id === c.id || b.id === d.id) return false;
    function ccw(p1, p2, p3) {
      return (p3.y - p1.y) * (p2.x - p1.x) > (p2.y - p1.y) * (p3.x - p1.x);
    }
    return ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);
  }

  function generateSystemsForConfig(cfg) {
    const rng = mulberry32(cfg.seed);
    const totalCells = cfg.width * cfg.height;
    const count = Math.min(cfg.starSystems, totalCells);
    const layout = cfg.galaxyLayout || "clusters";
    const regionCount = Math.max(2, Math.min(8, parseInt(cfg.regionCount, 10) || 4));
    const unitStep = cfg.width > 50 ? 10 : (cfg.width > 25 ? 5 : 1);
    const minSpacingUnits = Math.max(0.3, Math.min(2.0, parseFloat(cfg.minStarSpacing) || 0.8));
    const minSpacing = minSpacingUnits * unitStep;

    const habThreshold = cfg.habitableRate / 100;
    const baseRes = RESOURCE_BASE_SCORE[cfg.resourceAbundance] || 5;
    const systems = [];
    const padX = Math.min(1.1, cfg.width * 0.08);
    const padY = Math.min(1.0, cfg.height * 0.08);
    const cxMid = cfg.width * 0.5;
    const cyMid = cfg.height * 0.5;

    // Ensure Player Start Zones exist BEFORE placing neutral stars so no neutral star spawns inside a start zone
    const targetPlayers = Math.max(2, Math.min(16, parseInt(cfg.playerCount || state.playerCount, 10) || 4));
    if (!Array.isArray(cfg.startZones) || cfg.startZones.length !== targetPlayers) {
      syncStartZones(cfg, targetPlayers);
    }
    const startZones = Array.isArray(cfg.startZones) ? cfg.startZones : [];
    const isInsideAnyStartZone = (px, py) => {
      for (const z of startZones) {
        const zr = (z.radius || 1.8) + 0.25;
        if (Math.hypot(px - z.x, py - z.y) < zr) return true;
      }
      return false;
    };

    // Precompute regional anchor centers for cluster/corridor/ring/spiral layouts
    const regionCenters = [];
    if (layout === "clusters") {
      const rx = Math.max(1.5, (cfg.width - padX * 2) * 0.34);
      const ry = Math.max(1.2, (cfg.height - padY * 2) * 0.34);
      const baseAng = rng() * Math.PI * 2;
      for (let r = 0; r < regionCount; r++) {
        if (regionCount >= 5 && r === 0) {
          regionCenters.push({ x: cxMid, y: cyMid });
        } else {
          const ringTotal = regionCount >= 5 ? regionCount - 1 : regionCount;
          const ringIdx = regionCount >= 5 ? r - 1 : r;
          const a = baseAng + (ringIdx / ringTotal) * Math.PI * 2 + (rng() - 0.5) * 0.25;
          regionCenters.push({
            x: cxMid + Math.cos(a) * rx * (0.85 + rng() * 0.25),
            y: cyMid + Math.sin(a) * ry * (0.85 + rng() * 0.25)
          });
        }
      }
    } else if (layout === "corridor") {
      const halves = Math.max(2, Math.min(4, regionCount));
      for (let r = 0; r < halves; r++) {
        const isLeft = r % 2 === 0;
        const rowFrac = halves <= 2 ? 0.5 : (r < 2 ? 0.28 : 0.72);
        regionCenters.push({
          x: isLeft ? cfg.width * 0.22 : cfg.width * 0.78,
          y: cfg.height * rowFrac
        });
      }
    }

    function pickStarPoint(idx) {
      let bestPt = null;
      let bestMinD = -1;
      const attempts = 72;
      for (let a = 0; a < attempts; a++) {
        let x, y, regionId = idx % regionCount;

        // After 36 layout attempts, fall back to open scatter to find space outside Start Zones
        if (a >= 36) {
          x = padX + rng() * (cfg.width - padX * 2);
          y = padY + rng() * (cfg.height - padY * 2);
          const ang = Math.atan2(y - cyMid, x - cxMid);
          regionId = Math.floor(((ang + Math.PI) / (Math.PI * 2)) * regionCount) % regionCount;
        } else if (layout === "clusters") {
          regionId = idx % regionCenters.length;
          const c = regionCenters[regionId];
          const spreadX = Math.max(1.2, cfg.width / (Math.sqrt(regionCenters.length) * 2.5));
          const spreadY = Math.max(1.0, cfg.height / (Math.sqrt(regionCenters.length) * 2.5));
          const ang = rng() * Math.PI * 2;
          const rad = Math.sqrt(rng());
          x = c.x + Math.cos(ang) * rad * spreadX;
          y = c.y + Math.sin(ang) * rad * spreadY;
        } else if (layout === "spiral") {
          const arms = Math.max(2, Math.min(5, regionCount));
          regionId = idx % arms;
          const t = Math.pow(rng(), 0.78); // 0 = core, 1 = outer arm
          const armAngle = (regionId / arms) * Math.PI * 2 + t * 2.6 + (rng() - 0.5) * (0.38 + t * 0.25);
          x = cxMid + Math.cos(armAngle) * t * (cfg.width * 0.44);
          y = cyMid + Math.sin(armAngle) * t * (cfg.height * 0.44);
        } else if (layout === "ring") {
          const ang = rng() * Math.PI * 2;
          regionId = Math.floor(((ang + Math.PI * 2) % (Math.PI * 2)) / ((Math.PI * 2) / regionCount)) % regionCount;
          const rFrac = 0.58 + rng() * 0.36;
          x = cxMid + Math.cos(ang) * rFrac * (cfg.width * 0.46);
          y = cyMid + Math.sin(ang) * rFrac * (cfg.height * 0.46);
        } else if (layout === "corridor") {
          // 12% of stars form the narrow central bottleneck bridge; rest in opposing galaxies
          if (idx % 9 === 0) {
            regionId = regionCenters.length; // Corridor bridge region
            x = cfg.width * (0.36 + rng() * 0.28);
            y = cfg.height * (0.38 + rng() * 0.24);
          } else {
            regionId = idx % regionCenters.length;
            const c = regionCenters[regionId];
            const ang = rng() * Math.PI * 2;
            const rad = Math.sqrt(rng());
            x = c.x + Math.cos(ang) * rad * (cfg.width * 0.17);
            y = c.y + Math.sin(ang) * rad * (cfg.height * 0.34);
          }
        } else {
          // Standard scatter — still assign spatial quadrants as regions for gate density/bottlenecks
          x = padX + rng() * (cfg.width - padX * 2);
          y = padY + rng() * (cfg.height - padY * 2);
          const ang = Math.atan2(y - cyMid, x - cxMid);
          regionId = Math.floor(((ang + Math.PI) / (Math.PI * 2)) * regionCount) % regionCount;
        }

        x = round1(Math.max(0.3, Math.min(cfg.width - 0.3, x)));
        y = round1(Math.max(0.3, Math.min(cfg.height - 0.3, y)));

        // Never place neutral stars inside any player Start Zone
        if (isInsideAnyStartZone(x, y)) continue;

        let nearestD = Infinity;
        for (const existing of systems) {
          const d = Math.hypot(existing.x - x, existing.y - y);
          if (d < nearestD) nearestD = d;
        }
        if (nearestD >= minSpacing) {
          return { x, y, regionId };
        }
        if (nearestD > bestMinD) {
          bestMinD = nearestD;
          bestPt = { x, y, regionId };
        }
      }
      return bestPt;
    }

    for (let i = 0; i < count; i++) {
      const pt = pickStarPoint(i);
      if (!pt) continue;
      const planets = 1 + Math.floor(rng() * 7);
      const isHab = rng() < habThreshold;
      const habitablePlanets = isHab ? Math.min(planets, 1 + Math.floor(rng() * 2)) : 0;
      const resources = Math.max(0, Math.min(10, baseRes + Math.floor(rng() * 5) - 2));
      const asteroidBelts = rng() < 0.45 ? 1 + Math.floor(rng() * 2) : 0;
      const nebulae = rng() < 0.18 ? 1 : 0;
      const moons = Math.floor(rng() * (planets * 2 + 1));
      const prefix = STAR_PREFIXES[i % STAR_PREFIXES.length];
      const suffix = i >= STAR_PREFIXES.length ? ` ${Math.floor(i / STAR_PREFIXES.length) + 1}` : "";

      systems.push({
        id: i + 1,
        name: `${prefix}${suffix}`,
        x: pt.x,
        y: pt.y,
        regionId: pt.regionId,
        planets,
        habitablePlanets,
        resources,
        asteroidBelts,
        nebulae,
        moons,
        ownerRace: "",
        isHomeworld: false
      });
    }

    // Assign new systems & clear stale gateway links BEFORE building corridors so start zones link to the new stars
    cfg.systems = systems;
    if (Array.isArray(cfg.startZones)) {
      cfg.startZones.forEach(z => { z.gatewaySystemId = null; });
    }
    const jumpGates = [];
    buildJumpGateCorridors(systems, jumpGates, cfg);

    cfg.jumpGates = jumpGates;
    systems.forEach(s => ensurePlanetBodies(s, rng, cfg));
  }

  /**
   * Builds a sparse Jump Gate corridor network between home systems / start zones:
   * - Every system has a Hyperspace Beacon (HSB); only home systems and corridor relay hubs get Jump Gates.
   * - Jump Gates have a range of 3 distance units and prefer stepping at ~3 units to keep gates sparse.
   * - Primary corridor pass maximizes gate sharing across all player-to-player routes;
   *   additional corridors (cfg.jumpGateCorridors > 1) add distinct secondary routes.
   * - Finally, any two gated systems within 3 distance units are interconnected.
   */
  function buildJumpGateCorridors(systems, jumpGates, cfg) {
    if (!Array.isArray(systems) || systems.length < 2) return;
    if (cfg && Array.isArray(cfg.startZones) && cfg.startZones.length > 0) {
      ensureStartZoneGatewayStars(cfg);
    }
    const width = (cfg && cfg.width) || 12;
    const unitStep = width > 50 ? 10 : (width > 25 ? 5 : 1);
    const maxGateUnits = 3.0;
    const corridors = clampInt(cfg && cfg.jumpGateCorridors, 1, 4, 1);
    const sysById = new Map(systems.map(s => [s.id, s]));
    const distU = (a, b) => systemDistance(a, b) / unitStep;

    // 1. Collect homeworld / start-zone anchor stars
    const anchorIds = [];
    const anchorSet = new Set();
    const pushAnchor = id => {
      if (id != null && sysById.has(id) && !anchorSet.has(id)) {
        anchorSet.add(id);
        anchorIds.push(id);
      }
    };

    systems.forEach(s => {
      if (s.isHomeworld) pushAnchor(s.id);
    });

    const startZones = (cfg && Array.isArray(cfg.startZones)) ? cfg.startZones : [];
    startZones.forEach(z => {
      // Pick the closest star to this Start Zone as its corridor gateway star (update z.gatewaySystemId too)
      let best = (z.gatewaySystemId && sysById.has(z.gatewaySystemId)) ? sysById.get(z.gatewaySystemId) : null;
      if (!best) {
        let bestD = Infinity;
        for (const s of systems) {
          const d = Math.hypot(s.x - z.x, s.y - z.y);
          if (d < bestD) { bestD = d; best = s; }
        }
      }
      if (best) {
        z.gatewaySystemId = best.id;
        pushAnchor(best.id);
      }
    });

    // If fewer than 2 anchors exist yet (e.g. initial galaxy generation), pick well-spaced farthest-point anchors
    const desiredAnchors = Math.min(systems.length, Math.max(2, parseInt((cfg && cfg.playerCount) || state.playerCount, 10) || 4));
    if (anchorIds.length === 0) {
      let cx = 0, cy = 0;
      systems.forEach(s => { cx += s.x; cy += s.y; });
      cx /= systems.length;
      cy /= systems.length;
      let first = systems[0], bestD = -1;
      systems.forEach(s => {
        const d = Math.hypot(s.x - cx, s.y - cy);
        if (d > bestD) { bestD = d; first = s; }
      });
      pushAnchor(first.id);
    }
    while (anchorIds.length < desiredAnchors) {
      let best = null, bestMinD = -1;
      for (const s of systems) {
        if (anchorSet.has(s.id)) continue;
        let minD = Infinity;
        for (const aid of anchorIds) {
          const d = systemDistance(s, sysById.get(aid));
          if (d < minD) minD = d;
        }
        if (minD > bestMinD) { bestMinD = minD; best = s; }
      }
      if (!best) break;
      pushAnchor(best.id);
    }

    // Build adjacency list of allowed hops (<= 3.0 units, plus closest-neighbor fallback for isolated stars)
    const adj = new Map(systems.map(s => [s.id, []]));
    for (let i = 0; i < systems.length; i++) {
      let hasWithin = false;
      let nearestIdx = -1, nearestD = Infinity;
      for (let j = 0; j < systems.length; j++) {
        if (i === j) continue;
        const du = distU(systems[i], systems[j]);
        if (du < nearestD) { nearestD = du; nearestIdx = j; }
        if (du <= maxGateUnits + 1e-6) {
          adj.get(systems[i].id).push({ to: systems[j].id, du });
          hasWithin = true;
        }
      }
      if (!hasWithin && nearestIdx >= 0) {
        adj.get(systems[i].id).push({ to: systems[nearestIdx].id, du: nearestD });
        adj.get(systems[nearestIdx].id).push({ to: systems[i].id, du: nearestD });
      }
    }

    const gatedSet = new Set(anchorIds);
    const usedEdges = new Set();
    const edgeKey = (a, b) => (a < b ? `${a}:${b}` : `${b}:${a}`);

    function findCorridorPath(startId, goalSet, reuseEdgePenalty) {
      const dist = new Map([[startId, 0]]);
      const prev = new Map();
      const visited = new Set();
      const queue = [{ id: startId, cost: 0 }];

      while (queue.length > 0) {
        queue.sort((a, b) => a.cost - b.cost);
        const cur = queue.shift();
        if (visited.has(cur.id)) continue;
        visited.add(cur.id);
        if (cur.id !== startId && goalSet.has(cur.id)) {
          const path = [];
          let p = cur.id;
          while (p != null) {
            path.unshift(p);
            p = prev.has(p) ? prev.get(p) : null;
          }
          return path;
        }
        for (const nb of adj.get(cur.id) || []) {
          if (visited.has(nb.to)) continue;
          // Prefer hops close to 3.0 units so fewer gates are needed
          let stepCost = 1.0 + Math.abs(maxGateUnits - Math.min(maxGateUnits, nb.du)) * 0.30;
          if (nb.du > maxGateUnits) stepCost += (nb.du - maxGateUnits) * 2.0;
          const ek = edgeKey(cur.id, nb.to);
          if (usedEdges.has(ek)) {
            stepCost *= reuseEdgePenalty;
          } else if (gatedSet.has(nb.to) && !goalSet.has(nb.to)) {
            stepCost *= reuseEdgePenalty > 1 ? 2.5 : 0.35;
          }
          const nextCost = cur.cost + stepCost;
          if (!dist.has(nb.to) || nextCost < dist.get(nb.to)) {
            dist.set(nb.to, nextCost);
            prev.set(nb.to, cur.id);
            queue.push({ id: nb.to, cost: nextCost });
          }
        }
      }
      return null;
    }

    // Pass 1: Shared-hub Steiner backbone connecting ALL home anchors into ONE connected network
    const connectedGated = new Set([anchorIds[0]]);
    for (let k = 1; k < anchorIds.length; k++) {
      const targetAnchor = anchorIds[k];
      if (connectedGated.has(targetAnchor)) continue;
      let path = findCorridorPath(targetAnchor, connectedGated, 0.12);
      if (!path || path.length < 2) {
        // Fallback: bridge directly to the closest star in connectedGated so NO player is ever disconnected
        let closestInNet = null, bestD = Infinity;
        const aStar = sysById.get(targetAnchor);
        connectedGated.forEach(gid => {
          const gs = sysById.get(gid);
          if (!aStar || !gs) return;
          const d = distU(aStar, gs);
          if (d < bestD) { bestD = d; closestInNet = gid; }
        });
        if (closestInNet != null) {
          path = [targetAnchor, closestInNet];
        }
      }
      if (path && path.length >= 2) {
        for (let i = 0; i < path.length; i++) {
          connectedGated.add(path[i]);
          gatedSet.add(path[i]);
          if (i > 0) {
            usedEdges.add(edgeKey(path[i - 1], path[i]));
            addJumpGate(jumpGates, path[i - 1], path[i]);
          }
        }
      }
    }

    // Extra corridor passes (corridors >= 2): add alternate routes between home pairs penalizing reused edges & hubs
    for (let pass = 2; pass <= corridors; pass++) {
      if (anchorIds.length === 2) {
        const path = findCorridorPath(anchorIds[0], new Set([anchorIds[1]]), 6.0);
        if (path && path.length >= 2) {
          for (let j = 0; j < path.length; j++) {
            gatedSet.add(path[j]);
            if (j > 0) {
              usedEdges.add(edgeKey(path[j - 1], path[j]));
              addJumpGate(jumpGates, path[j - 1], path[j]);
            }
          }
        }
      } else {
        for (let i = 0; i < anchorIds.length; i++) {
          const aId = anchorIds[i];
          const offset = 1 + ((pass - 2) % (anchorIds.length - 1));
          const bId = anchorIds[(i + offset) % anchorIds.length];
          if (aId === bId) continue;
          const path = findCorridorPath(aId, new Set([bId]), 6.0);
          if (path && path.length >= 2) {
            for (let j = 0; j < path.length; j++) {
              gatedSet.add(path[j]);
              if (j > 0) {
                usedEdges.add(edgeKey(path[j - 1], path[j]));
                addJumpGate(jumpGates, path[j - 1], path[j]);
              }
            }
          }
        }
      }
    }

    // Final rule: any two Jump Gates within 3 distance units connect to each other
    const gatedList = Array.from(gatedSet).map(id => sysById.get(id)).filter(Boolean);
    for (let i = 0; i < gatedList.length; i++) {
      for (let j = i + 1; j < gatedList.length; j++) {
        if (distU(gatedList[i], gatedList[j]) <= maxGateUnits + 1e-6) {
          addJumpGate(jumpGates, gatedList[i].id, gatedList[j].id);
        }
      }
    }

    systems.forEach(s => {
      s.hasJumpGate = gatedSet.has(s.id);
    });
  }

  function autoConnectNearestGates(systems, jumpGates, maxRange, opts) {
    if (systems.length < 2) return;
    const options = opts || {};
    const targetAvgDeg = Math.max(1.5, Math.min(4.5, parseFloat(options.gateDensity) || 2.5));
    const bottleneck = options.bottleneckLevel || "moderate";
    const bridgesPerPair = bottleneck === "strict" ? 1 : (bottleneck === "open" ? 3 : 2);
    const sysById = new Map(systems.map(s => [s.id, s]));

    // Ensure every star has a regionId (fallback to angular sectors if manually placed/imported)
    const fallbackRegions = Math.max(2, parseInt(options.regionCount, 10) || 4);
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    systems.forEach(s => {
      if (s.x < minX) minX = s.x;
      if (s.x > maxX) maxX = s.x;
      if (s.y < minY) minY = s.y;
      if (s.y > maxY) maxY = s.y;
    });
    const midX = (minX + maxX) * 0.5;
    const midY = (minY + maxY) * 0.5;
    systems.forEach(s => {
      if (typeof s.regionId !== "number") {
        const ang = Math.atan2(s.y - midY, s.x - midX);
        s.regionId = Math.floor(((ang + Math.PI) / (Math.PI * 2)) * fallbackRegions) % fallbackRegions;
      }
    });

    const deg = new Map(systems.map(s => [s.id, 0]));
    const hasEdge = (aId, bId) => jumpGates.some(g => (g.from === aId && g.to === bId) || (g.from === bId && g.to === aId));
    const wouldCross = (a, b) => jumpGates.some(g => {
      const ga = sysById.get(g.from);
      const gb = sysById.get(g.to);
      return ga && gb && segmentsIntersect(a, b, ga, gb);
    });
    const link = (aId, bId) => {
      if (aId === bId || hasEdge(aId, bId)) return false;
      addJumpGate(jumpGates, aId, bId);
      deg.set(aId, (deg.get(aId) || 0) + 1);
      deg.set(bId, (deg.get(bId) || 0) + 1);
      return true;
    };

    // Recompute degrees for any pre-existing gates
    jumpGates.forEach(g => {
      if (deg.has(g.from)) deg.set(g.from, deg.get(g.from) + 1);
      if (deg.has(g.to)) deg.set(g.to, deg.get(g.to) + 1);
    });

    // Step 1: Connect each region internally (MST inside each region first)
    const byRegion = new Map();
    systems.forEach(s => {
      if (!byRegion.has(s.regionId)) byRegion.set(s.regionId, []);
      byRegion.get(s.regionId).push(s);
    });

    byRegion.forEach(regStars => {
      if (regStars.length < 2) return;
      const inTree = new Set([regStars[0].id]);
      while (inTree.size < regStars.length) {
        let bestA = null, bestB = null, bestD = Infinity;
        for (const a of regStars) {
          if (!inTree.has(a.id)) continue;
          for (const b of regStars) {
            if (inTree.has(b.id)) continue;
            const d = systemDistance(a, b);
            if (d < bestD) {
              bestD = d;
              bestA = a.id;
              bestB = b.id;
            }
          }
        }
        if (bestA !== null && bestB !== null) {
          link(bestA, bestB);
          inTree.add(bestB);
        } else {
          break;
        }
      }

      // Step 2: Add short, non-crossing intra-region loops until this region reaches targetAvgDeg
      const pairs = [];
      for (let i = 0; i < regStars.length; i++) {
        for (let j = i + 1; j < regStars.length; j++) {
          pairs.push({ a: regStars[i], b: regStars[j], d: systemDistance(regStars[i], regStars[j]) });
        }
      }
      pairs.sort((p1, p2) => p1.d - p2.d);

      const maxRegEdges = Math.round((regStars.length * targetAvgDeg) / 2);
      let currentRegEdges = jumpGates.filter(g => {
        const sa = sysById.get(g.from);
        const sb = sysById.get(g.to);
        return sa && sb && sa.regionId === regStars[0].regionId && sb.regionId === regStars[0].regionId;
      }).length;

      for (const p of pairs) {
        if (currentRegEdges >= maxRegEdges) break;
        if (hasEdge(p.a.id, p.b.id)) continue;
        if (wouldCross(p.a, p.b)) continue;
        if (link(p.a.id, p.b.id)) {
          currentRegEdges++;
        }
      }
    });

    // Step 3: Connect regions together via controlled chokepoint bridges
    const regionIds = Array.from(byRegion.keys());
    if (regionIds.length > 1) {
      // Build MST across regions first (1 primary chokepoint per neighboring region pair)
      const connectedRegions = new Set([regionIds[0]]);
      const bridgedPairs = new Set();

      while (connectedRegions.size < regionIds.length) {
        let bestPair = null;
        let bestDist = Infinity;
        for (const rA of connectedRegions) {
          for (const rB of regionIds) {
            if (connectedRegions.has(rB)) continue;
            for (const sA of byRegion.get(rA)) {
              for (const sB of byRegion.get(rB)) {
                const d = systemDistance(sA, sB);
                if (d < bestDist) {
                  bestDist = d;
                  bestPair = { rA, rB, sA, sB };
                }
              }
            }
          }
        }
        if (!bestPair) break;
        link(bestPair.sA.id, bestPair.sB.id);
        connectedRegions.add(bestPair.rB);
        const pk = bestPair.rA < bestPair.rB ? `${bestPair.rA}:${bestPair.rB}` : `${bestPair.rB}:${bestPair.rA}`;
        bridgedPairs.add(pk);
      }

      // Add a single closing loop between the two closest unbridged regions (forms strategic ring/corridor loops)
      let extraBest = null;
      let extraDist = Infinity;
      for (let i = 0; i < regionIds.length; i++) {
        for (let j = i + 1; j < regionIds.length; j++) {
          const rA = regionIds[i], rB = regionIds[j];
          const pk = rA < rB ? `${rA}:${rB}` : `${rB}:${rA}`;
          if (bridgedPairs.has(pk)) continue;
          for (const sA of byRegion.get(rA)) {
            for (const sB of byRegion.get(rB)) {
              const d = systemDistance(sA, sB);
              if (d < extraDist && !wouldCross(sA, sB)) {
                extraDist = d;
                extraBest = { rA, rB, sA, sB, pk };
              }
            }
          }
        }
      }
      if (extraBest) {
        link(extraBest.sA.id, extraBest.sB.id);
        bridgedPairs.add(extraBest.pk);
      }

      // If Moderate (2) or Open (3), add secondary bridges across already-bridged neighboring region pairs
      if (bridgesPerPair > 1) {
        bridgedPairs.forEach(pk => {
          const [rA, rB] = pk.split(":").map(Number);
          const candidates = [];
          for (const sA of byRegion.get(rA) || []) {
            for (const sB of byRegion.get(rB) || []) {
              if (!hasEdge(sA.id, sB.id)) {
                candidates.push({ sA, sB, d: systemDistance(sA, sB) });
              }
            }
          }
          candidates.sort((a, b) => a.d - b.d);
          let added = 1;
          for (const c of candidates) {
            if (added >= bridgesPerPair) break;
            if (wouldCross(c.sA, c.sB)) continue;
            if (link(c.sA.id, c.sB.id)) added++;
          }
        });
      }
    }
  }

  function formatMapSummary(cfg) {
    const resLabel = RESOURCE_LABELS[cfg.resourceAbundance] || "Standard";
    const sysCount = cfg.systems ? cfg.systems.length : cfg.starSystems;
    const gateCount = cfg.jumpGates ? cfg.jumpGates.length : 0;
    const hwCount = cfg.systems ? cfg.systems.filter(s => s.isHomeworld).length : 0;
    const terCount = cfg.terrainFeatures ? cfg.terrainFeatures.length : 0;
    return `${cfg.width}×${cfg.height} Sectors · ${sysCount} Systems · ${gateCount} Jump Gates · ${terCount} Terrain · ${hwCount} Homeworlds · ${resLabel} Resources`;
  }

  function getCanvasGeometry(canvas, cfg, useView) {
    const pad = 20;
    const availW = Math.max(80, canvas.width - pad * 2);
    const availH = Math.max(80, canvas.height - pad * 2);
    // Keep sectors perfectly square (uniform scale for X and Y)
    const unitPx = Math.min(availW / Math.max(1, cfg.width), availH / Math.max(1, cfg.height));
    const baseW = unitPx * cfg.width;
    const baseH = unitPx * cfg.height;
    const view = useView ? state.views.galaxy : { zoom: 1, panX: 0, panY: 0 };
    const drawW = baseW * view.zoom;
    const drawH = baseH * view.zoom;
    const originX = canvas.width / 2 - drawW / 2 + view.panX;
    const originY = canvas.height / 2 - drawH / 2 + view.panY;
    const scale = unitPx * view.zoom;
    return {
      pad,
      originX,
      originY,
      drawW,
      drawH,
      scaleX: scale,
      scaleY: scale
    };
  }

  function renderMapCanvas(canvas, cfg, options) {
    if (!canvas || !canvas.getContext) return;
    const opts = options || {};
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const geom = getCanvasGeometry(canvas, cfg, !!opts.interactive);

    ctx.clearRect(0, 0, w, h);

    // Space backdrop
    const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 10, w * 0.5, h * 0.5, w * 0.75);
    bgGrad.addColorStop(0, "#082030");
    bgGrad.addColorStop(1, "#02090e");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Grid (step by 5 or 10 on large maps so 100x100 stays crisp)
    const gridStepX = cfg.width > 50 ? 10 : (cfg.width > 25 ? 5 : 1);
    const gridStepY = cfg.height > 50 ? 10 : (cfg.height > 25 ? 5 : 1);
    ctx.strokeStyle = "rgba(33, 90, 122, 0.35)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= cfg.width; x += gridStepX) {
      const px = Math.round(geom.originX + x * geom.scaleX) + 0.5;
      ctx.beginPath();
      ctx.moveTo(px, geom.originY);
      ctx.lineTo(px, geom.originY + geom.drawH);
      ctx.stroke();
    }
    if (cfg.width % gridStepX !== 0) {
      const px = Math.round(geom.originX + cfg.width * geom.scaleX) + 0.5;
      ctx.beginPath();
      ctx.moveTo(px, geom.originY);
      ctx.lineTo(px, geom.originY + geom.drawH);
      ctx.stroke();
    }
    for (let y = 0; y <= cfg.height; y += gridStepY) {
      const py = Math.round(geom.originY + y * geom.scaleY) + 0.5;
      ctx.beginPath();
      ctx.moveTo(geom.originX, py);
      ctx.lineTo(geom.originX + geom.drawW, py);
      ctx.stroke();
    }
    if (cfg.height % gridStepY !== 0) {
      const py = Math.round(geom.originY + cfg.height * geom.scaleY) + 0.5;
      ctx.beginPath();
      ctx.moveTo(geom.originX, py);
      ctx.lineTo(geom.originX + geom.drawW, py);
      ctx.stroke();
    }

    // Background stars
    const rng = mulberry32(cfg.seed || 104729);
    ctx.fillStyle = "rgba(198, 226, 255, 0.22)";
    for (let i = 0; i < 70; i++) {
      ctx.fillRect(geom.originX + rng() * geom.drawW, geom.originY + rng() * geom.drawH, 1.2, 1.2);
    }

    const systems = cfg.systems || [];
    const sysById = new Map(systems.map(s => [s.id, s]));
    const toPx = sys => ({
      px: geom.originX + sys.x * geom.scaleX,
      py: geom.originY + sys.y * geom.scaleY
    });

    // Large-area Space Terrain Features (drawn underneath gates and stars)
    const avgScale = (geom.scaleX + geom.scaleY) * 0.5;
    for (const tf of cfg.terrainFeatures || []) {
      const tx = geom.originX + tf.x * geom.scaleX;
      const ty = geom.originY + tf.y * geom.scaleY;
      const radPx = Math.max(8, tf.radius * avgScale);

      ctx.save();
      if (tf.type === "nebula") {
        const g = ctx.createRadialGradient(tx, ty, radPx * 0.1, tx, ty, radPx);
        g.addColorStop(0, "rgba(186, 104, 200, 0.36)");
        g.addColorStop(0.6, "rgba(128, 70, 180, 0.18)");
        g.addColorStop(1, "rgba(128, 70, 180, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(tx, ty, radPx, 0, Math.PI * 2);
        ctx.fill();
      } else if (tf.type === "black_hole") {
        const g = ctx.createRadialGradient(tx, ty, radPx * 0.18, tx, ty, radPx);
        g.addColorStop(0, "rgba(255, 140, 40, 0.42)");
        g.addColorStop(0.45, "rgba(200, 80, 20, 0.18)");
        g.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(tx, ty, radPx, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(tx, ty, Math.max(4, radPx * 0.22), 0, Math.PI * 2);
        ctx.fillStyle = "#000000";
        ctx.fill();
        ctx.strokeStyle = "#ff9b42";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      } else if (tf.type === "pulsar") {
        const g = ctx.createRadialGradient(tx, ty, 2, tx, ty, radPx);
        g.addColorStop(0, "rgba(130, 235, 255, 0.45)");
        g.addColorStop(1, "rgba(130, 235, 255, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(tx, ty, radPx, 0, Math.PI * 2);
        ctx.fill();

        // Pulsar beams
        ctx.strokeStyle = "rgba(190, 248, 255, 0.7)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(tx - radPx * 0.85, ty - radPx * 0.45);
        ctx.lineTo(tx + radPx * 0.85, ty + radPx * 0.45);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(tx, ty, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = "#e6fbff";
        ctx.fill();
      } else if (tf.type === "asteroid_field") {
        ctx.fillStyle = "rgba(160, 150, 130, 0.14)";
        ctx.beginPath();
        ctx.arc(tx, ty, radPx, 0, Math.PI * 2);
        ctx.fill();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = "rgba(180, 170, 150, 0.45)";
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (tf.type === "ion_storm") {
        const g = ctx.createRadialGradient(tx, ty, radPx * 0.15, tx, ty, radPx);
        g.addColorStop(0, "rgba(64, 196, 255, 0.32)");
        g.addColorStop(1, "rgba(64, 196, 255, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(tx, ty, radPx, 0, Math.PI * 2);
        ctx.fill();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = "rgba(106, 212, 255, 0.55)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else {
        // void_rift
        const g = ctx.createRadialGradient(tx, ty, 2, tx, ty, radPx);
        g.addColorStop(0, "rgba(95, 75, 200, 0.38)");
        g.addColorStop(1, "rgba(40, 20, 90, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(tx, ty, radPx, 0, Math.PI * 2);
        ctx.fill();
      }

      const isTerSelected = opts.selectedTerrainId === tf.id || (opts.selectedTerrainIds && opts.selectedTerrainIds.has(tf.id));
      if (isTerSelected) {
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(tx, ty, radPx + 2, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (opts.interactive) {
        ctx.font = "9px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(222, 235, 255, 0.72)";
        ctx.fillText(tf.name, tx, ty - radPx - 4);
      }
      ctx.restore();
    }

    // Allocated Player Start Zones (P1 START, P2 START, ...)
    const zoneValidation = validateStartZoneGateLinks(cfg);
    for (const z of cfg.startZones || []) {
      const zx = geom.originX + z.x * geom.scaleX;
      const zy = geom.originY + z.y * geom.scaleY;
      const zRad = Math.max(16, (z.radius || 1.25) * avgScale);
      const isInvalidZone = zoneValidation.invalidSlots.has(z.slotNumber);
      const isHighlightZone = opts.highlightSlot && opts.highlightSlot === z.slotNumber;

      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = isInvalidZone ? "#ff5c5c" : (isHighlightZone ? "#4cff8f" : "rgba(139, 202, 242, 0.5)");
      ctx.lineWidth = (isInvalidZone || isHighlightZone) ? 2 : 1.2;
      ctx.beginPath();
      ctx.arc(zx, zy, zRad, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = isInvalidZone ? "rgba(255, 92, 92, 0.10)" : (isHighlightZone ? "rgba(76, 255, 143, 0.08)" : "rgba(139, 202, 242, 0.05)");
      ctx.fill();

      ctx.font = "bold 9px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = isInvalidZone ? "#ff8080" : (isHighlightZone ? "#4cff8f" : "rgba(139, 202, 242, 0.85)");
      ctx.fillText(isInvalidZone ? `P${z.slotNumber} START (! NO GATE ≤3u)` : `P${z.slotNumber} START`, zx, zy - zRad - 4);

      // Draw gateway connection line from Start Zone to its designated galaxy star
      if (z.gatewaySystemId) {
        const gwSys = sysById.get(z.gatewaySystemId);
        if (gwSys) {
          const gpx = geom.originX + gwSys.x * geom.scaleX;
          const gpy = geom.originY + gwSys.y * geom.scaleY;
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = isInvalidZone ? "#ff5c5c" : (isHighlightZone ? "#4cff8f" : "rgba(106, 212, 255, 0.7)");
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(zx, zy);
          ctx.lineTo(gpx, gpy);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Hyperspace Beacon connections (green <= 1u, red <= 2u)
    const unitStep = cfg.width > 50 ? 10 : (cfg.width > 25 ? 5 : 1);

    if (opts.showAllBeacons && systems.length > 1) {
      ctx.save();
      ctx.setLineDash([4, 4]);
      for (let i = 0; i < systems.length; i++) {
        const a = systems[i];
        const pa = toPx(a);
        for (let j = i + 1; j < systems.length; j++) {
          const b = systems[j];
          const du = systemDistance(a, b) / unitStep;
          if (du <= 2.0 + 1e-6) {
            const pb = toPx(b);
            ctx.beginPath();
            ctx.moveTo(pa.px, pa.py);
            ctx.lineTo(pb.px, pb.py);
            if (du <= 1.0 + 1e-6) {
              ctx.strokeStyle = "rgba(76, 255, 143, 0.72)";
              ctx.lineWidth = 1.5;
            } else {
              ctx.strokeStyle = "rgba(255, 92, 92, 0.56)";
              ctx.lineWidth = 1.2;
            }
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }

    // Highlighted beacon connections while moving star(s)
    if (opts.draggingIds && opts.draggingIds.size > 0) {
      ctx.save();
      ctx.setLineDash([5, 3]);
      for (const srcSys of systems) {
        if (!opts.draggingIds.has(srcSys.id)) continue;
        const pa = toPx(srcSys);
        for (const other of systems) {
          if (other.id === srcSys.id) continue;
          const du = systemDistance(srcSys, other) / unitStep;
          if (du <= 2.0 + 1e-6) {
            const pb = toPx(other);
            ctx.beginPath();
            ctx.moveTo(pa.px, pa.py);
            ctx.lineTo(pb.px, pb.py);
            if (du <= 1.0 + 1e-6) {
              ctx.strokeStyle = "rgba(76, 255, 143, 0.94)";
              ctx.lineWidth = 2.0;
            } else {
              ctx.strokeStyle = "rgba(255, 92, 92, 0.88)";
              ctx.lineWidth = 1.7;
            }
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }

    // Highlighted beacon connections + ghost star marker while placing a new star
    if (opts.placePreview && typeof opts.placePreview.x === "number" && typeof opts.placePreview.y === "number") {
      const pp = toPx(opts.placePreview);
      ctx.save();
      ctx.setLineDash([5, 3]);
      for (const other of systems) {
        const du = systemDistance(opts.placePreview, other) / unitStep;
        if (du <= 2.0 + 1e-6) {
          const pb = toPx(other);
          ctx.beginPath();
          ctx.moveTo(pp.px, pp.py);
          ctx.lineTo(pb.px, pb.py);
          if (du <= 1.0 + 1e-6) {
            ctx.strokeStyle = "rgba(76, 255, 143, 0.94)";
            ctx.lineWidth = 2.0;
          } else {
            ctx.strokeStyle = "rgba(255, 92, 92, 0.88)";
            ctx.lineWidth = 1.7;
          }
          ctx.stroke();
        }
      }
      // Ghost placement reticle
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(pp.px, pp.py, 11, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(139, 202, 242, 0.9)";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(pp.px, pp.py, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(103, 214, 140, 0.85)";
      ctx.fill();
      ctx.restore();
    }

    // Jump Gates
    ctx.strokeStyle = "rgba(106, 212, 255, 0.55)";
    ctx.lineWidth = opts.interactive ? 1.6 : 1.1;
    for (const gate of cfg.jumpGates || []) {
      const a = sysById.get(gate.from);
      const b = sysById.get(gate.to);
      if (!a || !b) continue;
      const pa = toPx(a);
      const pb = toPx(b);
      ctx.beginPath();
      ctx.moveTo(pa.px, pa.py);
      ctx.lineTo(pb.px, pb.py);
      ctx.stroke();
    }

    // Systems
    for (const sys of systems) {
      const { px, py } = toPx(sys);

      // Nebula aura
      if (sys.nebulae > 0) {
        const neb = ctx.createRadialGradient(px, py, 2, px, py, opts.interactive ? 18 : 12);
        neb.addColorStop(0, "rgba(186, 104, 200, 0.45)");
        neb.addColorStop(1, "rgba(186, 104, 200, 0)");
        ctx.fillStyle = neb;
        ctx.beginPath();
        ctx.arc(px, py, opts.interactive ? 18 : 12, 0, Math.PI * 2);
        ctx.fill();
      }

      // Asteroid belt dashed ring
      if (sys.asteroidBelts > 0) {
        ctx.save();
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.arc(px, py, opts.interactive ? 11 : 8, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(173, 196, 213, 0.5)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }

      // High resource ring
      if (sys.resources >= 7) {
        ctx.beginPath();
        ctx.arc(px, py, opts.interactive ? 8.5 : 6.5, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255, 216, 77, 0.85)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Homeworld outer ring
      if (sys.isHomeworld) {
        const isYourStart = opts.highlightRace && sys.ownerRace === opts.highlightRace;
        ctx.beginPath();
        ctx.arc(px, py, opts.interactive ? 13 : (isYourStart ? 13 : 9.5), 0, Math.PI * 2);
        ctx.strokeStyle = isYourStart ? "#4cff8f" : "#ff9b42";
        ctx.lineWidth = isYourStart ? 2.4 : 1.8;
        ctx.stroke();

        if (isYourStart) {
          ctx.beginPath();
          ctx.arc(px, py, 19, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(76, 255, 143, 0.45)";
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.font = "bold 10px Consolas, monospace";
          ctx.textAlign = "center";
          ctx.fillStyle = "#4cff8f";
          ctx.fillText("★ YOUR START", px, py - 21);
        }
      } else if (opts.highlightRace && sys.ownerRace === opts.highlightRace) {
        // Highlight surrounding cluster systems for chosen race
        ctx.beginPath();
        ctx.arc(px, py, 8.5, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(76, 255, 143, 0.75)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Selected / pending gate ring
      const isSelected = opts.selectedId === sys.id || (opts.selectedIds && opts.selectedIds.has(sys.id));
      if (isSelected || opts.pendingGateId === sys.id) {
        ctx.beginPath();
        ctx.arc(px, py, 15.5, 0, Math.PI * 2);
        ctx.strokeStyle = opts.pendingGateId === sys.id ? "#6ad4ff" : "#ffffff";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Star core
      const isHab = sys.habitablePlanets > 0;
      ctx.beginPath();
      ctx.arc(px, py, opts.interactive ? (isHab ? 4.8 : 3.8) : (isHab ? 3.8 : 3.0), 0, Math.PI * 2);
      ctx.fillStyle = isHab ? "#67d68c" : "#8ca5c0";
      ctx.fill();

      // Labels on interactive editor
      if (opts.interactive) {
        ctx.font = "10px Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = sys.isHomeworld ? "#ffd29e" : "#c6e2ff";
        const label = sys.isHomeworld && sys.ownerRace ? `${sys.name} [${sys.ownerRace}]` : sys.name;
        ctx.fillText(label, px, py + 21);
      }
    }

    // Marquee selection box
    if (opts.marquee) {
      const mx = Math.min(opts.marquee.x1, opts.marquee.x2);
      const my = Math.min(opts.marquee.y1, opts.marquee.y2);
      const mw = Math.abs(opts.marquee.x2 - opts.marquee.x1);
      const mh = Math.abs(opts.marquee.y2 - opts.marquee.y1);
      ctx.save();
      ctx.fillStyle = "rgba(139, 202, 242, 0.14)";
      ctx.fillRect(mx, my, mw, mh);
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = "#8bcaf2";
      ctx.lineWidth = 1.4;
      ctx.strokeRect(mx, my, mw, mh);
      ctx.restore();
    }
  }

  function updateSetupMapPreview() {
    const canvas = document.getElementById("cmpSetupMapPreview");
    const wrap = document.getElementById("cmpSetupMapPreviewWrap");
    if (canvas && wrap && wrap.clientWidth > 60 && wrap.clientHeight > 60) {
      const targetW = Math.round(wrap.clientWidth);
      const targetH = Math.round(wrap.clientHeight);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    }
    renderMapCanvas(canvas, state.mapConfig, { interactive: false });
    $("#cmpSetupMapSummary").text(formatMapSummary(state.mapConfig));
    updateSetupEconomySummary();
  }

  function qualityKeyFromResources(res) {
    const r = Number(res) || 0;
    if (r <= 2) return "poor";
    if (r <= 4) return "marginal";
    if (r <= 6) return "standard";
    if (r <= 8) return "rich";
    return "pristine";
  }

  function computeEconomyModel(econRules, planetQualities, mapConfig, playerCount, sdfMode) {
    const rules = Object.assign({}, DEFAULT_ECONOMY_RULES, econRules || {});
    const quals = cloneDefaultPlanetQualities();
    if (planetQualities) {
      Object.keys(quals).forEach(k => {
        if (planetQualities[k] && typeof planetQualities[k].multiplier === "number" && !Number.isNaN(planetQualities[k].multiplier)) {
          quals[k].multiplier = planetQualities[k].multiplier;
        }
      });
    }

    const players = Math.max(2, parseInt(playerCount, 10) || 4);
    const upkeepRate = Math.max(0, Number(rules.shipUpkeepRate) || 0);
    const initialFleet = Math.max(0, Number(rules.initialFleetPoints) || 0);
    const baseFleet = Math.max(100, Number(rules.baseFleetPoints) || 3000);
    const hqSizeBonus = Math.max(0, Number(rules.fleetHqSizeBonus) || 0);
    const hqMaxLevel = Math.max(1, Math.min(8, parseInt(rules.fleetHqMaxLevel, 10) || 4));
    const hqUpkeepBasePct = Math.max(0, Number(rules.fleetHqUpkeepBasePct) || 0);
    const maxFleet = baseFleet + (hqMaxLevel - 1) * hqSizeBonus;
    const sdfSize = Math.max(0, Number(rules.systemDefenseCap) || 0);
    const hwIncome = Math.max(0, Number(rules.homeworldIncome) || 0);
    const colBase = Math.max(0, Number(rules.colonyBaseIncome) || 0);

    // Starting empire: 1 Homeworld + 2 Standard Colonies
    const stdMult = quals.standard.multiplier;
    const startingColonyInc = Math.round(colBase * stdMult);
    const startingGross = hwIncome + 2 * startingColonyInc;
    const startingUpkeep = Math.round(initialFleet * upkeepRate);
    const startingNet = startingGross - startingUpkeep;
    const startingRebuildTurns = startingNet > 0 ? (initialFleet / startingNet) : Infinity;

    // Neutral map systems & quality distribution
    const allSys = (mapConfig && Array.isArray(mapConfig.systems)) ? mapConfig.systems : [];
    const neutralSys = allSys.filter(s => !s.isHomeworld && !s.ownerRace);
    let totalNeutral = neutralSys.length;
    let colonizableNeutral = neutralSys.filter(s => (Number(s.habitablePlanets) || 0) > 0).length;

    let avgNeutralMult = stdMult;
    if (neutralSys.length > 0) {
      const targetPool = colonizableNeutral > 0
        ? neutralSys.filter(s => (Number(s.habitablePlanets) || 0) > 0)
        : neutralSys;
      const sumMult = targetPool.reduce((acc, s) => {
        const qk = qualityKeyFromResources(s.resources);
        return acc + (quals[qk] ? quals[qk].multiplier : stdMult);
      }, 0);
      avgNeutralMult = sumMult / targetPool.length;
    } else if (mapConfig) {
      totalNeutral = Math.max(0, parseInt(mapConfig.starSystems, 10) || 18);
      const habRate = Math.max(0, Math.min(100, Number(mapConfig.habitableRate) || 40));
      colonizableNeutral = Math.round(totalNeutral * (habRate / 100));
    }

    const extraColoniesPerPlayer = Math.floor(colonizableNeutral / players);
    const totalColoniesPerPlayer = 2 + extraColoniesPerPlayer;
    const totalPlanetsPerPlayer = 1 + totalColoniesPerPlayer; // 1 HW + Colonies
    const avgExtraColonyInc = Math.round(colBase * avgNeutralMult);
    const equalShareGross = hwIncome + 2 * startingColonyInc + extraColoniesPerPlayer * avgExtraColonyInc;

    // System Defense Fleets per player based on sdfMode
    let sdfCount = 0;
    const mode = sdfMode || "border";
    if (mode === "all") {
      sdfCount = totalPlanetsPerPlayer;
    } else if (mode === "half") {
      sdfCount = Math.ceil(totalPlanetsPerPlayer / 2);
    } else if (mode === "border") {
      sdfCount = Math.min(6, totalPlanetsPerPlayer);
    } else {
      sdfCount = 0;
    }

    const sdfUpkeepEach = Math.round(sdfSize * upkeepRate);
    const totalSdfUpkeep = sdfCount * sdfUpkeepEach;
    const availableForMainFleets = Math.max(0, equalShareGross - totalSdfUpkeep);
    const oneMaxFleetUpkeep = Math.round(maxFleet * upkeepRate);
    const warRebuildReserve = Math.round(maxFleet / 10); // rebuild 1 max-size fleet every 10 turns

    const breakEvenMaxFleets = oneMaxFleetUpkeep > 0 ? (availableForMainFleets / oneMaxFleetUpkeep) : 0;
    const warAvailable = Math.max(0, availableForMainFleets - warRebuildReserve);
    const warMaxFleets = oneMaxFleetUpkeep > 0 ? (warAvailable / oneMaxFleetUpkeep) : 0;
    const breakEvenFleetPts = upkeepRate > 0 ? Math.floor(availableForMainFleets / upkeepRate) : 0;

    // Effective net income per additional neutral colony (accounting for SDF if mode === 'all')
    const netPerExtraColony = mode === "all"
      ? (avgExtraColonyInc - sdfUpkeepEach)
      : (mode === "half" ? (avgExtraColonyInc - sdfUpkeepEach * 0.5) : avgExtraColonyInc);

    const fleetTargets = [];
    for (let lvl = 1; lvl <= hqMaxLevel; lvl++) {
      const fleetSizeAtLvl = baseFleet + (lvl - 1) * hqSizeBonus;
      const totalPts = lvl * fleetSizeAtLvl;
      let hqUpkeepPct = 0;
      if (lvl > 1 && hqUpkeepBasePct > 0) {
        for (let i = 0; i < (lvl - 1); i++) {
          hqUpkeepPct += (hqUpkeepBasePct + i);
        }
      }
      const hqUpkeep = Math.round(maxFleet * (hqUpkeepPct / 100));
      const shipUpkeep = Math.round(totalPts * upkeepRate);
      const fleetUpkeep = shipUpkeep + hqUpkeep;
      const lvlRebuildReserve = Math.round(fleetSizeAtLvl / 10);
      const fixedSdf = (mode === "all" || mode === "half") ? 0 : totalSdfUpkeep;
      const baseNet = (mode === "all")
        ? (hwIncome - sdfUpkeepEach) + 2 * (startingColonyInc - sdfUpkeepEach)
        : (mode === "half"
          ? (hwIncome - sdfUpkeepEach * 0.5) + 2 * (startingColonyInc - sdfUpkeepEach * 0.5)
          : (startingGross - fixedSdf));

      const calcPlanetsNeeded = (extraReserve) => {
        const deficit = (fleetUpkeep + extraReserve) - baseNet;
        if (deficit <= 0) return 3;
        if (netPerExtraColony <= 0) return Infinity;
        return 3 + Math.ceil(deficit / netPerExtraColony);
      };

      const planetsBreakEven = calcPlanetsNeeded(0);
      const planetsWar = calcPlanetsNeeded(lvlRebuildReserve);
      let fitStatus = "no";
      let fitText = "Unsustainable";
      if (planetsWar !== Infinity && totalPlanetsPerPlayer >= planetsWar) {
        fitStatus = "yes";
        fitText = "Comfortable";
      } else if (planetsBreakEven !== Infinity && totalPlanetsPerPlayer >= planetsBreakEven) {
        fitStatus = "tight";
        fitText = `Tight (+${planetsWar - totalPlanetsPerPlayer} for 10t)`;
      } else if (planetsBreakEven !== Infinity) {
        fitStatus = "no";
        fitText = `Short ${planetsBreakEven - totalPlanetsPerPlayer} pl`;
      }

      fleetTargets.push({
        hqLevel: lvl,
        fleetCount: lvl,
        fleetSize: fleetSizeAtLvl,
        totalPts,
        hqUpkeepPct,
        hqUpkeep,
        shipUpkeep,
        fleetUpkeep,
        planetsBreakEven,
        planetsWar,
        fitStatus,
        fitText
      });
    }

    return {
      players,
      upkeepRate,
      initialFleet,
      baseFleet,
      hqSizeBonus,
      hqMaxLevel,
      hqUpkeepBasePct,
      maxFleet,
      sdfSize,
      sdfMode: mode,
      sdfCount,
      sdfUpkeepEach,
      totalSdfUpkeep,
      hwIncome,
      colBase,
      startingColonyInc,
      startingGross,
      startingUpkeep,
      startingNet,
      startingRebuildTurns,
      totalNeutral,
      colonizableNeutral,
      avgNeutralMult,
      avgExtraColonyInc,
      extraColoniesPerPlayer,
      totalColoniesPerPlayer,
      totalPlanetsPerPlayer,
      equalShareGross,
      availableForMainFleets,
      oneMaxFleetUpkeep,
      warRebuildReserve,
      breakEvenMaxFleets,
      warMaxFleets,
      breakEvenFleetPts,
      fleetTargets
    };
  }

  function updateSetupEconomySummary() {
    const $el = $("#cmpSetupEconomySummary");
    if ($el.length === 0) return;
    const m = computeEconomyModel(
      state.economyRules,
      state.planetQualities,
      state.mapConfig,
      state.playerCount,
      state.econModelSdfMode
    );
    const rebuildStr = Number.isFinite(m.startingRebuildTurns)
      ? `${m.startingRebuildTurns.toFixed(1)}t rebuild`
      : "No surplus";
    $el.html(
      `Start: <strong>${m.initialFleet.toLocaleString()} pts</strong> (${m.startingNet >= 0 ? "+" : ""}${m.startingNet}/t, ${rebuildStr}) &middot; ` +
      `HQ Lv 1&ndash;${m.hqMaxLevel}: <strong>${m.baseFleet.toLocaleString()}&rarr;${m.maxFleet.toLocaleString()} pts/fleet</strong> &middot; ` +
      `Upkeep: <strong>${Math.round(m.upkeepRate * 100)}%</strong> + HQ (${m.hqUpkeepBasePct}%+ escal.)<br>` +
      `Equal Share (${m.totalPlanetsPerPlayer} planets/player): <strong>${m.warMaxFleets.toFixed(1)}</strong> active max fleets (<strong>${m.breakEvenMaxFleets.toFixed(1)}</strong> break-even)`
    );
  }

  function syncEconomyInputsFromDraft() {
    const r = state.draftEconomyRules || state.economyRules;
    const q = state.draftPlanetQualities || state.planetQualities;
    $("#cmpEconInitialFleet").val(r.initialFleetPoints);
    $("#cmpEconBaseFleet").val(r.baseFleetPoints);
    $("#cmpEconHqSizeBonus").val(r.fleetHqSizeBonus);
    $("#cmpEconHqMaxLevel").val(r.fleetHqMaxLevel);
    $("#cmpEconUpkeepPct").val(Math.round((r.shipUpkeepRate || 0) * 100));
    $("#cmpEconHqUpkeepBasePct").val(Number((r.fleetHqUpkeepBasePct || 0).toFixed(2)));
    $("#cmpEconSdfSize").val(r.systemDefenseCap);
    $("#cmpEconRaidFleetSize").val(r.raidFleetPoints || 1200);
    $("#cmpEconCpuDefenseLevel").val(r.cpuDefenseLevel || "normal");
    $("#cmpEconHwIncome").val(r.homeworldIncome);
    $("#cmpEconColonyIncome").val(r.colonyBaseIncome);
    $("#cmpEconOutpostUpkeep").val(r.outpostUpkeep);
    $("#cmpEconFoundOutpost").val(r.foundOutpostCost);
    $("#cmpEconUpgradeColony").val(r.upgradeOutpostToColonyCost);
    $("#cmpEconSupplyBase").val(r.supplyBaseCapacity !== undefined ? r.supplyBaseCapacity : 300);
    $("#cmpEconSupplyLevelBonus").val(r.supplyBaseLevelBonus !== undefined ? r.supplyBaseLevelBonus : 200);
    $("#cmpEconSupplyNonGateLoss").val(r.supplyNonGateLossPct !== undefined ? r.supplyNonGateLossPct : 10);
    $("#cmpEconSupplyGateLoss").val(r.supplyGateLossPct !== undefined ? r.supplyGateLossPct : 0);
    $("#cmpEconQPoor").val(q.poor.multiplier);
    $("#cmpEconQMarginal").val(q.marginal.multiplier);
    $("#cmpEconQStandard").val(q.standard.multiplier);
    $("#cmpEconQRich").val(q.rich.multiplier);
    $("#cmpEconQPristine").val(q.pristine.multiplier);
    $("#cmpEconModelSdfMode").val(state.econModelSdfMode || "border");
  }

  function readEconomyDraftFromInputs() {
    const num = (sel, min, max, fallback) => {
      const v = parseFloat($(sel).val());
      if (Number.isNaN(v)) return fallback;
      return Math.max(min, Math.min(max, v));
    };
    const baseFleet = Math.round(num("#cmpEconBaseFleet", 500, 20000, 3000));
    const hqSizeBonus = Math.round(num("#cmpEconHqSizeBonus", 0, 5000, 500));
    const hqMaxLevel = Math.round(num("#cmpEconHqMaxLevel", 1, 8, 4));
    state.draftEconomyRules = {
      initialFleetPoints: Math.round(num("#cmpEconInitialFleet", 500, 20000, 3000)),
      baseFleetPoints: baseFleet,
      fleetHqSizeBonus: hqSizeBonus,
      fleetHqMaxLevel: hqMaxLevel,
      maxFleetPoints: baseFleet + (hqMaxLevel - 1) * hqSizeBonus,
      raidFleetPoints: Math.round(num("#cmpEconRaidFleetSize", 200, 10000, 1200)),
      shipUpkeepRate: Number((num("#cmpEconUpkeepPct", 0, 50, 10) / 100).toFixed(4)),
      fleetHqUpkeepBasePct: Number(num("#cmpEconHqUpkeepBasePct", 0, 20, 2).toFixed(2)),
      systemDefenseCap: Math.round(num("#cmpEconSdfSize", 0, 5000, 800)),
      cpuDefenseLevel: String($("#cmpEconCpuDefenseLevel").val() || "normal").toLowerCase() === "hard" ? "hard" : "normal",
      homeworldIncome: Math.round(num("#cmpEconHwIncome", 0, 5000, 400)),
      colonyBaseIncome: Math.round(num("#cmpEconColonyIncome", 0, 2000, 150)),
      outpostUpkeep: Math.round(num("#cmpEconOutpostUpkeep", 0, 500, 50)),
      foundOutpostCost: Math.round(num("#cmpEconFoundOutpost", 0, 2000, 200)),
      upgradeOutpostToColonyCost: Math.round(num("#cmpEconUpgradeColony", 0, 5000, 600)),
      supplyBaseCapacity: Math.round(num("#cmpEconSupplyBase", 50, 5000, 300)),
      supplyBaseLevelBonus: Math.round(num("#cmpEconSupplyLevelBonus", 0, 2000, 200)),
      supplyNonGateLossPct: Number(num("#cmpEconSupplyNonGateLoss", 0, 50, 10).toFixed(2)),
      supplyGateLossPct: Number(num("#cmpEconSupplyGateLoss", 0, 25, 0).toFixed(2))
    };
    state.draftPlanetQualities = {
      poor:     { label: "Poor",     multiplier: Number(num("#cmpEconQPoor", 0.1, 3.0, 0.6).toFixed(2)) },
      marginal: { label: "Marginal", multiplier: Number(num("#cmpEconQMarginal", 0.1, 3.0, 0.8).toFixed(2)) },
      standard: { label: "Standard", multiplier: Number(num("#cmpEconQStandard", 0.1, 3.0, 1.0).toFixed(2)) },
      rich:     { label: "Rich",     multiplier: Number(num("#cmpEconQRich", 0.1, 3.0, 1.2).toFixed(2)) },
      pristine: { label: "Pristine", multiplier: Number(num("#cmpEconQPristine", 0.1, 3.0, 1.4).toFixed(2)) }
    };
  }

  function renderEconomyModeler() {
    const r = state.draftEconomyRules || state.economyRules;
    const q = state.draftPlanetQualities || state.planetQualities;

    // Update live colony income previews under each quality multiplier
    $("#cmpEconQPoorVal").text(`${Math.round(r.colonyBaseIncome * q.poor.multiplier)}/t`);
    $("#cmpEconQMarginalVal").text(`${Math.round(r.colonyBaseIncome * q.marginal.multiplier)}/t`);
    $("#cmpEconQStandardVal").text(`${Math.round(r.colonyBaseIncome * q.standard.multiplier)}/t`);
    $("#cmpEconQRichVal").text(`${Math.round(r.colonyBaseIncome * q.rich.multiplier)}/t`);
    $("#cmpEconQPristineVal").text(`${Math.round(r.colonyBaseIncome * q.pristine.multiplier)}/t`);

    const m = computeEconomyModel(r, q, state.mapConfig, state.playerCount, state.econModelSdfMode);

    $("#cmpEconModelMapMeta").html(
      `<strong>${m.players} Players</strong> &middot; Map has <strong>${m.totalNeutral}</strong> neutral systems (<strong>${m.colonizableNeutral}</strong> habitable, avg quality <strong>${m.avgNeutralMult.toFixed(2)}&times;</strong> = ${m.avgExtraColonyInc}/t).<br>` +
      `Equal share per player: <strong>1 Homeworld</strong> + <strong>2 Starting Colonies</strong> + <strong>${m.extraColoniesPerPlayer} Neutral Colonies</strong> = <strong>${m.totalPlanetsPerPlayer} Planets</strong> ` +
      `(${m.sdfCount} defended &times; ${m.sdfSize} pts = -${m.totalSdfUpkeep}/t SDF upkeep).`
    );

    const rebuildText = Number.isFinite(m.startingRebuildTurns)
      ? `${m.startingRebuildTurns.toFixed(1)} turns`
      : "Stalled";
    const startWarn = m.startingNet <= 0 ? " cmp-econ-kpi--warn" : "";
    const warWarn = m.warMaxFleets < 1 ? " cmp-econ-kpi--warn" : "";

    $("#cmpEconModelKpis").html(`
      <div class="cmp-econ-kpi${startWarn}">
        <span class="cmp-econ-kpi-label">Starting Rebuild Pace</span>
        <span class="cmp-econ-kpi-val">${rebuildText}</span>
        <span class="cmp-econ-kpi-sub">${m.startingGross} gross &minus; ${m.startingUpkeep} upkeep = ${m.startingNet >= 0 ? "+" : ""}${m.startingNet}/t</span>
      </div>
      <div class="cmp-econ-kpi">
        <span class="cmp-econ-kpi-label">Equal-Share Gross Income</span>
        <span class="cmp-econ-kpi-val">${m.equalShareGross.toLocaleString()} /t</span>
        <span class="cmp-econ-kpi-sub">${m.availableForMainFleets.toLocaleString()}/t left after -${m.totalSdfUpkeep}/t SDFs</span>
      </div>
      <div class="cmp-econ-kpi">
        <span class="cmp-econ-kpi-label">Break-Even Max Fleets</span>
        <span class="cmp-econ-kpi-val">${m.breakEvenMaxFleets.toFixed(1)} fleets</span>
        <span class="cmp-econ-kpi-sub">${m.breakEvenFleetPts.toLocaleString()} pts cap (${m.maxFleet.toLocaleString()} pt/fleet)</span>
      </div>
      <div class="cmp-econ-kpi${warWarn}">
        <span class="cmp-econ-kpi-label">Active War Fleets (10t Rebuild)</span>
        <span class="cmp-econ-kpi-val">${m.warMaxFleets.toFixed(1)} fleets</span>
        <span class="cmp-econ-kpi-sub">Keeps +${m.warRebuildReserve}/t to replace 1 max fleet / 10t</span>
      </div>
    `);

    // Stacked allocation bar at equal share (war economy)
    const gross = Math.max(1, m.equalShareGross);
    const usedSdf = Math.min(gross, m.totalSdfUpkeep);
    const usedSurplus = Math.min(Math.max(0, gross - usedSdf), m.warRebuildReserve);
    const usedFleet = Math.max(0, gross - usedSdf - usedSurplus);
    const pFleet = ((usedFleet / gross) * 100).toFixed(1);
    const pSdf = ((usedSdf / gross) * 100).toFixed(1);
    const pSurplus = ((usedSurplus / gross) * 100).toFixed(1);

    $("#cmpEconBarCaption").text(`${m.equalShareGross} pts/turn total`);
    $("#cmpEconAllocBar").html(
      `<div class="cmp-econ-bar-seg--fleet" style="width:${pFleet}%;" title="Mobile Fleet Upkeep: ${usedFleet}/t"></div>` +
      `<div class="cmp-econ-bar-seg--sdf" style="width:${pSdf}%;" title="SDF Upkeep: ${usedSdf}/t"></div>` +
      `<div class="cmp-econ-bar-seg--surplus" style="width:${pSurplus}%;" title="10t Rebuild Reserve: ${usedSurplus}/t"></div>`
    );
    $("#cmpEconAllocLegend").html(
      `<span><i class="cmp-econ-legend-dot cmp-econ-bar-seg--fleet"></i>Mobile Fleets: ${usedFleet}/t (${pFleet}%)</span>` +
      `<span><i class="cmp-econ-legend-dot cmp-econ-bar-seg--sdf"></i>SDF Garrisons: ${usedSdf}/t (${pSdf}%)</span>` +
      `<span><i class="cmp-econ-legend-dot cmp-econ-bar-seg--surplus"></i>Rebuild Reserve: ${usedSurplus}/t (${pSurplus}%)</span>`
    );

    $("#cmpEconTableSub").text(`Lv 1: 1×${m.baseFleet.toLocaleString()} → Lv ${m.hqMaxLevel}: ${m.hqMaxLevel}×${m.maxFleet.toLocaleString()} (+${m.hqSizeBonus}/lvl)`);
    const rowsHtml = m.fleetTargets.map(t => {
      const beTxt = Number.isFinite(t.planetsBreakEven) ? `${t.planetsBreakEven} pl` : "&infin;";
      const warTxt = Number.isFinite(t.planetsWar) ? `${t.planetsWar} pl` : "&infin;";
      const fitCls = t.fitStatus === "yes" ? "cmp-econ-fit-yes" : (t.fitStatus === "tight" ? "cmp-econ-fit-tight" : "cmp-econ-fit-no");
      const hqNote = t.hqUpkeep > 0 ? ` + ${t.hqUpkeep} HQ (${t.hqUpkeepPct}%)` : "";
      return `<tr>
        <td><strong>Lv ${t.hqLevel}:</strong> ${t.fleetCount} &times; ${t.fleetSize.toLocaleString()} <small>(${t.totalPts.toLocaleString()})</small></td>
        <td>-${t.fleetUpkeep}/t <small>(${t.shipUpkeep}${hqNote})</small></td>
        <td>${beTxt}</td>
        <td>${warTxt}</td>
        <td class="${fitCls}">${t.fitText}</td>
      </tr>`;
    }).join("");
    $("#cmpEconFleetTableBody").html(rowsHtml);
  }

  function openEconomySetupModal() {
    if (!state.mapConfig.systems || state.mapConfig.systems.length === 0) {
      generateSystemsForConfig(state.mapConfig);
    }
    state.draftEconomyRules = Object.assign({}, state.economyRules);
    state.draftPlanetQualities = {};
    Object.keys(state.planetQualities).forEach(k => {
      state.draftPlanetQualities[k] = Object.assign({}, state.planetQualities[k]);
    });
    syncEconomyInputsFromDraft();
    renderEconomyModeler();
    openModal("campaignEconomyModal");
  }

  function getPreviewConfig(cfg) {
    if (!cfg || state.mapPreviewMode === "racial") return cfg;
    const fb = cfg.fallbackTemplate || { name: "Frontier Sector", count: 3, planetsPerSys: 3, habRate: 25, resources: 4 };
    const activeSet = state.mapPreviewMode === "fallback" ? new Set() : state.simulatedActiveRaces;

    const counters = {};
    const previewSystems = (cfg.systems || []).map(s => {
      if (!s.ownerRace || activeSet.has(s.ownerRace)) {
        return s;
      }
      const race = s.ownerRace;
      const customFb = (cfg.customFallbacks && cfg.customFallbacks[race]) || null;
      const tpl = customFb || fb;
      counters[race] = (counters[race] || 0) + 1;
      const idx = counters[race];
      const rng = mulberry32((cfg.seed || 104729) + s.id * 97);
      const isHab = rng() < ((tpl.habRate || 25) / 100);
      const planets = Math.max(1, tpl.planetsPerSys || 3);
      return Object.assign({}, s, {
        name: `${fb.name || "Frontier"} ${idx}`,
        ownerRace: "",
        isHomeworld: false,
        planets,
        habitablePlanets: isHab ? 1 : 0,
        resources: tpl.resources !== undefined ? tpl.resources : 4
      });
    });

    return Object.assign({}, cfg, { systems: previewSystems });
  }

  function renderSimPicksBar() {
    const cfg = state.draftMapConfig;
    const $bar = $("#cmpSimPicksBar");
    if (!cfg || state.mapPreviewMode !== "simulate") {
      $bar.attr("hidden", true).empty();
      return;
    }

    const homes = (cfg.systems || []).filter(s => s.isHomeworld && s.ownerRace);
    $bar.empty().append("<strong>Active Races:</strong>");
    if (homes.length === 0) {
      $bar.append("<span>No homeworld clusters placed yet.</span>");
    } else {
      homes.forEach(h => {
        const race = h.ownerRace;
        const checked = state.simulatedActiveRaces.has(race);
        const $lbl = $('<label class="cmp-filter-check"></label>');
        const $cb = $('<input type="checkbox">').prop("checked", checked).on("change", function () {
          if (this.checked) state.simulatedActiveRaces.add(race);
          else state.simulatedActiveRaces.delete(race);
          updateMapEditorCanvas();
        });
        $lbl.append($cb, $("<span></span>").text(race));
        $bar.append($lbl);
      });
    }
    $bar.removeAttr("hidden");
  }

  function syncMapEditorCanvasSize() {
    const canvas = document.getElementById("cmpMapSetupPreview");
    if (!canvas) return;
    if (state.mapFullscreen) {
      const w = Math.max(760, window.innerWidth || 1280);
      const h = Math.max(460, window.innerHeight || 720);
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
    } else {
      if (canvas.width !== 760) canvas.width = 760;
      if (canvas.height !== 460) canvas.height = 460;
    }
  }

  function setMapPanelsHidden(hidden) {
    state.mapPanelsHidden = !!hidden;
    $("#campaignMapModal").toggleClass("cmp-map-panels-hidden", state.mapPanelsHidden);
    $("#btnToggleMapPanels").text(state.mapPanelsHidden ? "Show Panels" : "Hide Panels");
  }

  function setMapFullscreen(enabled) {
    state.mapFullscreen = !!enabled;
    const $modal = $("#campaignMapModal");
    $modal.toggleClass("cmp-map-fullscreen", state.mapFullscreen);
    $("#btnToggleMapFullscreen")
      .text(state.mapFullscreen ? "Exit Full Screen" : "Expand Map")
      .toggleClass("is-active", state.mapFullscreen);
    if (state.mapFullscreen) {
      $("#btnToggleMapPanels").removeAttr("hidden");
    } else {
      $("#btnToggleMapPanels").attr("hidden", true);
      setMapPanelsHidden(false);
    }
    syncMapEditorCanvasSize();
    updateMapEditorCanvas();
  }

  function updateMapEditorCanvas() {
    if (!state.draftMapConfig) return;
    syncMapEditorCanvasSize();
    const canvas = document.getElementById("cmpMapSetupPreview");
    const displayCfg = getPreviewConfig(state.draftMapConfig);
    const draggingIds = state.draggingSystemId
      ? new Set(state.dragGroupStarts ? Array.from(state.dragGroupStarts.keys()) : [state.draggingSystemId])
      : null;
    const placePreview = (state.mapTool === "add" && state.hoverPlaceGrid) ? state.hoverPlaceGrid : null;
    renderMapCanvas(canvas, displayCfg, {
      interactive: true,
      selectedId: state.selectedSystemId,
      selectedIds: state.selectedSystemIds,
      selectedTerrainId: state.selectedTerrainId,
      selectedTerrainIds: state.selectedTerrainIds,
      pendingGateId: state.pendingGateFromId,
      marquee: state.marquee,
      showAllBeacons: state.showAllBeacons,
      draggingIds,
      placePreview
    });
    $("#cmpMapSetupSummary").text(formatMapSummary(displayCfg));
    const sysCount = displayCfg.systems.length;
    const gateCount = displayCfg.jumpGates.length;
    const terCount = (displayCfg.terrainFeatures || []).length;
    $("#cmpMapCounts").text(`${sysCount} Systems · ${gateCount} Gates · ${terCount} Terrain`);
    renderUniverseLists();
    renderSimPicksBar();
  }

  // ── Player Slots & Invites ─────────────────────────────────────────────────
  function syncSlotArrayLength() {
    const neededOtherSlots = Math.max(1, state.playerCount - 1);
    while (state.reservedSlots.length < neededOtherSlots) {
      state.reservedSlots.push(null);
    }
    if (state.reservedSlots.length > neededOtherSlots) {
      state.reservedSlots.length = neededOtherSlots;
    }
  }

  function renderPlayerSlots() {
    syncSlotArrayLength();
    const $list = $("#cmpSlotsList").empty();

    $list.append(`
      <div class="cmp-slot-row cmp-slot-row--dm">
        <div class="cmp-slot-left">
          <span class="cmp-slot-num">#1</span>
          <span class="cmp-slot-name">${escapeHtml(state.username)}</span>
          <span class="cmp-role-badge cmp-role-badge--dm">CM</span>
        </div>
        <span class="cmp-role-badge cmp-role-badge--joined">Joined</span>
      </div>
    `);

    let assignedCount = 1;
    state.reservedSlots.forEach((player, idx) => {
      const slotNum = idx + 2;
      if (player) {
        assignedCount++;
        $list.append(`
          <div class="cmp-slot-row">
            <div class="cmp-slot-left">
              <span class="cmp-slot-num">#${slotNum}</span>
              <span class="cmp-slot-name">${escapeHtml(player.username)}</span>
              <span class="cmp-role-badge cmp-role-badge--reserved">Invited / Reserved</span>
            </div>
            <button type="button" class="cmp-mini-btn cmp-mini-btn--danger" data-clear-slot="${idx}">Clear</button>
          </div>
        `);
      } else {
        $list.append(`
          <div class="cmp-slot-row">
            <div class="cmp-slot-left">
              <span class="cmp-slot-num">#${slotNum}</span>
              <span class="cmp-slot-open-label">Open Slot</span>
            </div>
            <div class="cmp-invite-wrap">
              <input type="text"
                     class="cmp-input cmp-input--sm cmp-invite-input"
                     data-slot-index="${idx}"
                     placeholder="Invite FV player..."
                     autocomplete="off">
              <div class="cmp-invite-results" hidden></div>
            </div>
          </div>
        `);
      }
    });

    $("#cmpSlotsSummary").text(`${assignedCount} / ${state.playerCount} Assigned`);
  }

  function isPlayerAlreadyInSlots(playerId) {
    if (playerId === state.userId) return true;
    return state.reservedSlots.some(p => p && p.id === playerId);
  }

  let inviteSearchTimer = null;
  function handleInviteInput($input) {
    const query = $input.val().trim();
    const slotIdx = parseInt($input.attr("data-slot-index"), 10);
    const $results = $input.siblings(".cmp-invite-results");

    clearTimeout(inviteSearchTimer);
    if (query.length < 1) {
      $results.attr("hidden", true).empty();
      return;
    }

    inviteSearchTimer = setTimeout(() => {
      $.getJSON("campaignPlayers.php", { q: query })
        .done(res => {
          const players = (res && Array.isArray(res.players)) ? res.players : [];
          const available = players.filter(p => !isPlayerAlreadyInSlots(p.id));
          $results.empty();

          if (available.length === 0) {
            $results.append('<div class="cmp-invite-empty">No matching available players</div>');
          } else {
            available.forEach(p => {
              const $opt = $('<button type="button" class="cmp-invite-option"></button>')
                .text(p.username)
                .on("click", () => {
                  state.reservedSlots[slotIdx] = { id: p.id, username: p.username };
                  renderPlayerSlots();
                });
              $results.append($opt);
            });
          }
          $results.removeAttr("hidden");
        })
        .fail(() => {
          $results.html('<div class="cmp-invite-empty">Could not search players</div>').removeAttr("hidden");
        });
    }, 180);
  }

  // ── Accepted Races ─────────────────────────────────────────────────────────
  function isFactionAllowedByFilters(factionObj) {
    const showCustom = $("#cmpShowCustomRaces").is(":checked");
    if (factionObj.isCustom) {
      return showCustom;
    }
    const activeTiers = new Set();
    $(".cmp-tier-checkbox:checked").each(function () {
      activeTiers.add($(this).attr("data-tier"));
    });
    return activeTiers.has(factionObj.tier);
  }

  function getVisibleFactions() {
    const filter = ($("#cmpRaceSearch").val() || "").trim().toLowerCase();
    return state.factions.filter(f => {
      if (!isFactionAllowedByFilters(f)) return false;
      if (filter && !f.name.toLowerCase().includes(filter)) return false;
      return true;
    });
  }

  function updateRacesSummary() {
    if (!state.factionsLoaded) {
      $("#cmpRacesSummary").text("Loading…");
      return;
    }
    const eligibleCount = state.factions.filter(isFactionAllowedByFilters).length;
    $("#cmpRacesSummary").text(`${state.selectedFactions.size} / ${eligibleCount} Selected`);
  }

  function renderRacesList() {
    const $list = $("#cmpRacesList").empty();

    if (!state.factionsLoaded) {
      $list.append('<div class="cmp-races-loading">Loading Fiery Void factions&hellip;</div>');
      return;
    }

    const visible = getVisibleFactions();
    if (visible.length === 0) {
      $list.append('<div class="cmp-races-loading">No matching races for current filters</div>');
      updateRacesSummary();
      return;
    }

    visible.forEach(factionObj => {
      const checked = state.selectedFactions.has(factionObj.name);
      const $label = $('<label class="cmp-race-item"></label>');
      const $cb = $('<input type="checkbox">').prop("checked", checked).on("change", function () {
        if (this.checked) {
          state.selectedFactions.add(factionObj.name);
        } else {
          state.selectedFactions.delete(factionObj.name);
        }
        updateRacesSummary();
      });
      const $name = $('<span class="cmp-race-name"></span>').text(factionObj.name);
      const tagText = factionObj.isCustom
        ? "CUSTOM"
        : (factionObj.tier === "ancient"
          ? "ANCIENT"
          : (factionObj.tier === "other" ? "OTHER" : `T${factionObj.tier}`));
      const $tag = $('<span class="cmp-race-tag"></span>')
        .toggleClass("cmp-race-tag--custom", !!factionObj.isCustom)
        .text(tagText);

      $label.append($cb, $name, $tag);
      $list.append($label);
    });

    updateRacesSummary();
  }

  function loadFactionsIfNeeded() {
    if (state.factionsLoaded) {
      renderRacesList();
      return;
    }

    $.getJSON("campaignFactions.php")
      .done(data => {
        if (Array.isArray(data)) {
          state.factions = data;
          if (state.selectedFactions.size === 0) {
            state.factions.filter(isFactionAllowedByFilters).forEach(f => state.selectedFactions.add(f.name));
          }
          state.factionsLoaded = true;
          renderRacesList();
        }
      })
      .fail(() => {
        $("#cmpRacesList").html('<div class="cmp-races-loading">Failed to load Fiery Void factions.</div>');
        $("#cmpRacesSummary").text("Error");
      });
  }

  // ── Map Editor Tabs, Inspector & Homeworlds ────────────────────────────────
  function showMapStatus(msg, isError) {
    $("#cmpMapStatus")
      .toggleClass("cmp-status-banner--error", !!isError)
      .text(msg)
      .removeAttr("hidden");
  }

  function clearMapStatus() {
    $("#cmpMapStatus").attr("hidden", true).empty();
  }

  function switchMapTab(tabName) {
    $(".cmp-tab").removeClass("is-active");
    $(`.cmp-tab[data-map-tab="${tabName}"]`).addClass("is-active");
    $(".cmp-tab-pane").removeClass("is-active").attr("hidden", true);
    $(`.cmp-tab-pane[data-map-pane="${tabName}"]`).addClass("is-active").removeAttr("hidden");
  }

  function switchUniverseSubtab(subtabName) {
    $(".cmp-subtab").removeClass("is-active");
    $(`.cmp-subtab[data-universe-subtab="${subtabName}"]`).addClass("is-active");
    $(".cmp-subtab-pane").removeClass("is-active").attr("hidden", true);
    $(`.cmp-subtab-pane[data-universe-pane="${subtabName}"]`).addClass("is-active").removeAttr("hidden");
  }

  function updateSelectionDeleteButtons() {
    const totalSelected = state.selectedSystemIds.size + state.selectedTerrainIds.size;
    const $uDel = $("#btnUniverseDeleteSelected");
    const $nDel = $("#btnNeutralDeleteSelected");

    $uDel.prop("disabled", totalSelected === 0)
      .text(totalSelected > 0 ? `Delete Selected (${totalSelected})` : "Delete Selected");

    const cfg = state.draftMapConfig;
    const neutralSelectedCount = cfg
      ? cfg.systems.filter(s => !s.ownerRace && state.selectedSystemIds.has(s.id)).length
      : 0;
    $nDel.prop("disabled", neutralSelectedCount === 0)
      .text(neutralSelectedCount > 0 ? `Delete Selected (${neutralSelectedCount})` : "Delete Selected");
  }

  function deleteSelectedUniverseItems(neutralOnly) {
    const cfg = state.draftMapConfig;
    if (!cfg) return;

    const sysIdsToDelete = new Set();
    cfg.systems.forEach(s => {
      if (state.selectedSystemIds.has(s.id)) {
        if (!neutralOnly || !s.ownerRace) {
          sysIdsToDelete.add(s.id);
        }
      }
    });

    if (sysIdsToDelete.size > 0) {
      cfg.systems = cfg.systems.filter(s => !sysIdsToDelete.has(s.id));
      cfg.jumpGates = cfg.jumpGates.filter(g => !sysIdsToDelete.has(g.from) && !sysIdsToDelete.has(g.to));
      sysIdsToDelete.forEach(id => state.selectedSystemIds.delete(id));
      if (sysIdsToDelete.has(state.selectedSystemId)) state.selectedSystemId = null;
    }

    if (!neutralOnly && state.selectedTerrainIds.size > 0) {
      cfg.terrainFeatures = (cfg.terrainFeatures || []).filter(tf => !state.selectedTerrainIds.has(tf.id));
      if (state.selectedTerrainIds.has(state.selectedTerrainId)) state.selectedTerrainId = null;
      state.selectedTerrainIds.clear();
    }

    state.groupScaleBase = null;
    renderHomeworldsList();
    renderTerrainList();
    renderSystemInspector();
    updateMapEditorCanvas();
  }

  function renderUniverseLists() {
    const cfg = state.draftMapConfig;
    if (!cfg) return;

    const systems = cfg.systems || [];
    const terrain = cfg.terrainFeatures || [];
    const neutralSystems = systems.filter(s => !s.ownerRace);
    const homeSystems = systems.filter(s => s.isHomeworld && s.ownerRace);

    function toggleSystemMulti(id) {
      if (state.selectedSystemIds.has(id)) {
        state.selectedSystemIds.delete(id);
        if (state.selectedSystemId === id) {
          state.selectedSystemId = state.selectedSystemIds.size > 0 ? Array.from(state.selectedSystemIds)[0] : null;
        }
      } else {
        state.selectedSystemIds.add(id);
        state.selectedSystemId = id;
      }
      state.groupScaleBase = null;
      renderSystemInspector();
      updateMapEditorCanvas();
    }

    function toggleTerrainMulti(id) {
      if (state.selectedTerrainIds.has(id)) {
        state.selectedTerrainIds.delete(id);
        if (state.selectedTerrainId === id) {
          state.selectedTerrainId = state.selectedTerrainIds.size > 0 ? Array.from(state.selectedTerrainIds)[0] : null;
        }
      } else {
        state.selectedTerrainIds.add(id);
        state.selectedTerrainId = id;
      }
      renderTerrainList();
      updateMapEditorCanvas();
    }

    function makeSystemRow(sys, labelText, badgeText, isHome) {
      const checked = state.selectedSystemIds.has(sys.id);
      const $row = $('<div class="cmp-feature-row"></div>').toggleClass("is-selected", checked);
      const $cb = $('<input type="checkbox" class="cmp-feature-check">')
        .prop("checked", checked)
        .on("click", e => e.stopPropagation())
        .on("change", () => toggleSystemMulti(sys.id));

      $row.on("click", e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) {
          toggleSystemMulti(sys.id);
          return;
        }
        state.selectedSystemId = sys.id;
        state.selectedSystemIds = new Set([sys.id]);
        state.selectedTerrainId = null;
        state.selectedTerrainIds.clear();
        state.groupScaleBase = null;
        renderSystemInspector();
        updateMapEditorCanvas();
      });

      const $badge = isHome
        ? $('<span class="cmp-race-tag cmp-race-tag--custom"></span>').text(badgeText)
        : $('<span class="cmp-race-tag"></span>').text(badgeText);

      $row.append($cb, $('<span class="cmp-feature-name"></span>').text(labelText), $badge);
      return $row;
    }

    // 1. All Universe Features list (Homesystems, Single Systems, Space Terrain)
    const $all = $("#cmpUniverseAllList").empty();
    const totalCount = homeSystems.length + neutralSystems.length + terrain.length;
    $("#cmpUniverseAllCount").text(totalCount);

    if (totalCount === 0) {
      $all.append('<div class="cmp-invite-empty">No universe features yet.</div>');
    } else {
      homeSystems.forEach(h => {
        $all.append(makeSystemRow(h, `${h.name} (${h.ownerRace})`, "HOME", true));
      });

      neutralSystems.forEach(s => {
        $all.append(makeSystemRow(s, `${s.name} (${s.x}, ${s.y})`, "SYSTEM", false));
      });

      terrain.forEach(tf => {
        const checked = state.selectedTerrainIds.has(tf.id);
        const $row = $('<div class="cmp-feature-row"></div>').toggleClass("is-selected", checked);
        const $cb = $('<input type="checkbox" class="cmp-feature-check">')
          .prop("checked", checked)
          .on("click", e => e.stopPropagation())
          .on("change", () => toggleTerrainMulti(tf.id));

        $row.on("click", e => {
          if (e.ctrlKey || e.metaKey || e.shiftKey) {
            toggleTerrainMulti(tf.id);
            return;
          }
          state.selectedTerrainId = tf.id;
          state.selectedTerrainIds = new Set([tf.id]);
          state.selectedSystemId = null;
          state.selectedSystemIds.clear();
          switchUniverseSubtab("terrain");
          renderTerrainList();
          renderSystemInspector();
          updateMapEditorCanvas();
        });

        $row.append(
          $cb,
          $('<span class="cmp-feature-name"></span>').text(`${tf.name} (r:${tf.radius})`),
          $('<span class="cmp-race-tag">TERRAIN</span>')
        );
        $all.append($row);
      });
    }

    // 2. Neutral / Single Systems subtab list
    const $neutral = $("#cmpNeutralList").empty();
    $("#cmpNeutralCountBadge").text(neutralSystems.length);
    if (neutralSystems.length === 0) {
      $neutral.append('<div class="cmp-invite-empty">No neutral single systems.</div>');
    } else {
      neutralSystems.forEach(s => {
        $neutral.append(makeSystemRow(s, `${s.name} (${s.x}, ${s.y})`, `${s.planets}P`, false));
      });
    }

    updateSelectionDeleteButtons();
  }

  function setMapTool(tool) {
    state.mapTool = tool;
    state.pendingGateFromId = null;
    $(".cmp-tool-btn").removeClass("is-active");
    $(`.cmp-tool-btn[data-map-tool="${tool}"]`).addClass("is-active");
    $("#cmpToolHint").text(TOOL_HINTS[tool] || "");
    updateMapEditorCanvas();
  }

  function populateRaceDropdowns() {
    const races = Array.from(state.selectedFactions).sort((a, b) => a.localeCompare(b));

    const $ownerSel = $("#cmpSysOwnerRace").empty().append('<option value="">Unclaimed / Neutral</option>');
    const $hwSel = $("#cmpHwRaceSelect").empty();

    if (races.length === 0) {
      $hwSel.append('<option value="">No accepted races selected</option>');
    } else {
      races.forEach(r => {
        $ownerSel.append($("<option></option>").val(r).text(r));
        $hwSel.append($("<option></option>").val(r).text(r));
      });
    }
  }

  function captureGroupScaleBase() {
    const cfg = state.draftMapConfig;
    if (!cfg || state.selectedSystemIds.size < 2) {
      state.groupScaleBase = null;
      return;
    }
    const items = [];
    let sumX = 0;
    let sumY = 0;
    for (const sys of cfg.systems) {
      if (state.selectedSystemIds.has(sys.id)) {
        items.push({ id: sys.id, x: sys.x, y: sys.y });
        sumX += sys.x;
        sumY += sys.y;
      }
    }
    if (items.length < 2) {
      state.groupScaleBase = null;
      return;
    }
    state.groupScaleBase = {
      cx: sumX / items.length,
      cy: sumY / items.length,
      items
    };
    $("#cmpGroupScaleRange").val(1);
    $("#cmpGroupScaleVal").text("1.00×");
  }

  function applyGroupScale(factor) {
    const cfg = state.draftMapConfig;
    if (!cfg) return;
    if (!state.groupScaleBase) captureGroupScaleBase();
    if (!state.groupScaleBase) return;

    const { cx, cy, items } = state.groupScaleBase;
    const sysById = new Map(cfg.systems.map(s => [s.id, s]));
    for (const item of items) {
      const sys = sysById.get(item.id);
      if (!sys) continue;
      const nx = cx + (item.x - cx) * factor;
      const ny = cy + (item.y - cy) * factor;
      sys.x = round1(Math.max(0.2, Math.min(cfg.width - 0.2, nx)));
      sys.y = round1(Math.max(0.2, Math.min(cfg.height - 0.2, ny)));
    }
    $("#cmpGroupScaleVal").text(`${factor.toFixed(2)}×`);
    renderHomeworldsList();
    updateMapEditorCanvas();
  }

  const PLANET_SPRITE_COUNTS = {
    terran: 5,
    ocean: 5,
    gas_giant: 10,
    desert: 5,
    volcanic: 5,
    ice: 5,
    rocky: 5
  };

  function resolvePlanetSpriteType(b) {
    const t = String((b && b.type) || "").toLowerCase();
    if (t.includes("ocean") || t.includes("water")) return "ocean";
    if (b && b.habitable) return "terran";
    if (t.includes("gas") || t.includes("giant")) return "gas_giant";
    if (t.includes("ice") || t.includes("arctic") || t.includes("tundra") || t.includes("frozen")) return "ice";
    if (t.includes("volcan") || t.includes("lava") || t.includes("molten")) return "volcanic";
    if (t.includes("desert") || t.includes("arid")) return "desert";
    return "rocky";
  }

  function assignUniquePlanetSprites(bodies, rng) {
    if (!Array.isArray(bodies)) return;
    const rand = typeof rng === "function" ? rng : Math.random;
    const usedByType = new Map();

    // First pass: register any valid existing spriteKeys that still match the planet's type
    bodies.forEach(b => {
      if ((b.category || "planet") !== "planet") return;
      const baseType = resolvePlanetSpriteType(b);
      const count = PLANET_SPRITE_COUNTS[baseType] || 1;
      if (typeof b.spriteKey === "string") {
        const m = b.spriteKey.match(/^([a-z_]+)_(\d+)$/);
        if (m && m[1] === baseType) {
          const v = parseInt(m[2], 10);
          if (v >= 1 && v <= count) {
            if (!usedByType.has(baseType)) usedByType.set(baseType, new Set());
            usedByType.get(baseType).add(v);
            return;
          }
        }
      }
      b.spriteKey = null;
    });

    // Second pass: randomly pick an unused sprite for each planet of its type (no duplicates unless exhausted)
    bodies.forEach(b => {
      if ((b.category || "planet") !== "planet" || b.spriteKey) return;
      const baseType = resolvePlanetSpriteType(b);
      const count = PLANET_SPRITE_COUNTS[baseType] || 1;
      if (!usedByType.has(baseType)) usedByType.set(baseType, new Set());
      const used = usedByType.get(baseType);

      let available = [];
      for (let v = 1; v <= count; v++) {
        if (!used.has(v)) available.push(v);
      }
      if (available.length === 0) {
        // All variants of this type are already used in this system; allow wrap-around only when required
        used.clear();
        for (let v = 1; v <= count; v++) available.push(v);
      }
      const chosen = available[Math.floor(rand() * available.length)];
      used.add(chosen);
      b.spriteKey = `${baseType}_${chosen}`;
    });
  }

  function ensurePlanetBodies(sys, rng, cfgOverride) {
    if (Array.isArray(sys.planetBodies)) {
      // Enforce single Jump Gate per system even on existing drafts
      let seenGate = false;
      sys.planetBodies = sys.planetBodies.filter(b => {
        if ((b.category || "planet") === "jump_gate") {
          if (seenGate) return false;
          seenGate = true;
        }
        return true;
      });
      assignUniquePlanetSprites(sys.planetBodies, rng);
      return sys.planetBodies;
    }
    const bodies = [];
    const total = Math.max(0, sys.planets || 0);
    const hab = Math.max(0, Math.min(total, sys.habitablePlanets || 0));
    const roman = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

    for (let i = 0; i < total; i++) {
      const isHab = i < hab;
      const orbitR = 2.0 + i * 1.15;
      const angle = (i * 2.1) % (Math.PI * 2);
      bodies.push({
        category: "planet",
        name: `${sys.name} ${roman[i] || (i + 1)}`,
        type: isHab ? "Terran" : (i % 2 === 0 ? "Barren" : "Gas Giant"),
        habitable: isHab,
        resources: Math.max(0, Math.round((sys.resources || 0) / Math.max(1, total))),
        moons: Math.floor((sys.moons || 0) / Math.max(1, total)) + (i < ((sys.moons || 0) % Math.max(1, total)) ? 1 : 0),
        x: round1(Math.cos(angle) * orbitR),
        y: round1(Math.sin(angle) * orbitR),
        linkedSystemId: null
      });
    }

    for (let b = 0; b < (sys.asteroidBelts || 0); b++) {
      const beltR = 3.2 + b * 2.4;
      bodies.push({
        category: "asteroid_belt",
        name: `${sys.name} Belt ${b + 1}`,
        type: "Mining",
        habitable: false,
        resources: 3,
        moons: 0,
        x: round1(beltR),
        y: 0,
        linkedSystemId: null
      });
    }

    // Add a SINGLE Jump Gate per connected system (serving all connected routes)
    const cfg = cfgOverride || state.draftMapConfig || state.mapConfig;
    if (cfg && cfg.jumpGates) {
      const linked = cfg.jumpGates.filter(g => g.from === sys.id || g.to === sys.id);
      if (linked.length > 0) {
        let sumVx = 0;
        let sumVy = 0;
        let firstOtherId = null;
        linked.forEach(g => {
          const otherId = g.from === sys.id ? g.to : g.from;
          if (firstOtherId === null) firstOtherId = otherId;
          const other = (cfg.systems || []).find(s => s.id === otherId);
          if (other) {
            const len = Math.hypot(other.x - sys.x, other.y - sys.y) || 1;
            sumVx += (other.x - sys.x) / len;
            sumVy += (other.y - sys.y) / len;
          }
        });
        const angle = (Math.hypot(sumVx, sumVy) > 0.05) ? Math.atan2(sumVy, sumVx) : 0.6;
        const gateR = 7.8;
        bodies.push({
          category: "jump_gate",
          name: `${sys.name} Jump Gate`,
          type: "Mining",
          habitable: false,
          resources: 0,
          moons: 0,
          x: round1(Math.cos(angle) * gateR),
          y: round1(Math.sin(angle) * gateR),
          linkedSystemId: firstOtherId
        });
      }
    }

    assignUniquePlanetSprites(bodies, rng);
    sys.planetBodies = bodies;
    return bodies;
  }

  function ensurePlanetMoonList(planet) {
    if (Array.isArray(planet.moonList)) return planet.moonList;
    const count = Math.max(0, planet.moons || 0);
    const list = [];
    for (let i = 0; i < count; i++) {
      const r = 2.4 + i * 1.1;
      const ang = (i * 2.2) % (Math.PI * 2);
      list.push({
        name: `${planet.name} ${String.fromCharCode(97 + (i % 26))}`,
        type: i % 2 === 0 ? "Barren" : "Ice World",
        habitable: false,
        resources: 1,
        x: round1(Math.cos(ang) * r),
        y: round1(Math.sin(ang) * r)
      });
    }
    planet.moonList = list;
    return list;
  }

  function syncSystemTotalsFromBodies(sys) {
    const bodies = sys.planetBodies || [];
    const planetList = bodies.filter(b => (b.category || "planet") === "planet");
    const beltObjects = bodies.filter(b => b.category === "asteroid_belt").length;

    planetList.forEach(p => {
      if (Array.isArray(p.moonList)) {
        p.moons = p.moonList.length;
      }
    });

    sys.planets = planetList.length;
    sys.habitablePlanets = planetList.filter(b => b.habitable).length;
    sys.resources = Math.min(10, bodies.reduce((sum, b) => sum + (b.resources || 0), 0));
    sys.moons = planetList.reduce((sum, b) => sum + (b.moons || 0), 0);
    sys.asteroidBelts = beltObjects;

    $("#cmpSysPlanets").val(sys.planets);
    $("#cmpSysHabitable").val(sys.habitablePlanets);
    $("#cmpSysResources").val(sys.resources);
    $("#cmpSysMoons").val(sys.moons);
    $("#cmpSysBelts").val(sys.asteroidBelts);
  }

  function renderPlanetBodies(sys) {
    const bodies = ensurePlanetBodies(sys);
    const $list = $("#cmpSysBodiesList").empty();
    if (bodies.length === 0) {
      $list.append('<div class="cmp-invite-empty">No bodies in this system. Click + Add or System View.</div>');
      return;
    }

    bodies.forEach((body, idx) => {
      if (!body.category) body.category = "planet";
      const $row = $('<div class="cmp-body-row"></div>');
      const $top = $('<div class="cmp-body-top"></div>');
      const $name = $('<input type="text" class="cmp-mini-input" style="flex:1;" maxlength="40">')
        .val(body.name)
        .on("input", function () { body.name = $(this).val(); });

      const $cat = $('<select class="cmp-mini-input" style="flex:0 0 92px;"></select>');
      Object.keys(BODY_CATEGORY_LABELS).forEach(k => {
        $cat.append($("<option></option>").val(k).text(BODY_CATEGORY_LABELS[k]));
      });
      $cat.val(body.category).on("change", function () {
        body.category = $(this).val();
        syncSystemTotalsFromBodies(sys);
        updateMapEditorCanvas();
      });

      const $del = $('<button type="button" class="cmp-mini-btn cmp-mini-btn--danger">×</button>')
        .on("click", function () {
          bodies.splice(idx, 1);
          syncSystemTotalsFromBodies(sys);
          renderPlanetBodies(sys);
          updateMapEditorCanvas();
        });

      $top.append($name, $cat, $del);

      const $controls = $('<div class="cmp-body-controls"></div>');
      const $habWrap = $('<label class="cmp-filter-check" style="font-size:10px;"></label>');
      const $hab = $('<input type="checkbox">').prop("checked", !!body.habitable).on("change", function () {
        body.habitable = this.checked;
        syncSystemTotalsFromBodies(sys);
        updateMapEditorCanvas();
      });
      $habWrap.append($hab, "<span>Habitable</span>");

      const $resWrap = $('<div class="cmp-mini-field"><span>Res</span></div>');
      const $res = $('<input type="number" class="cmp-mini-input" min="0" max="10">')
        .val(body.resources)
        .on("input change", function () {
          body.resources = clampInt($(this).val(), 0, 10, 0);
          syncSystemTotalsFromBodies(sys);
          updateMapEditorCanvas();
        });
      $resWrap.append($res);

      const $moonWrap = $('<div class="cmp-mini-field"><span>Moons</span></div>');
      const $moons = $('<input type="number" class="cmp-mini-input" min="0" max="10">')
        .val(body.moons)
        .on("input change", function () {
          body.moons = clampInt($(this).val(), 0, 10, 0);
          syncSystemTotalsFromBodies(sys);
        });
      $moonWrap.append($moons);

      $controls.append($habWrap, $resWrap, $moonWrap);
      $row.append($top, $controls);
      $list.append($row);
    });
  }

  function nextTerrainId(features) {
    let maxId = 0;
    for (const f of features) {
      if (f.id > maxId) maxId = f.id;
    }
    return maxId + 1;
  }

  function renderTerrainList() {
    const cfg = state.draftMapConfig;
    if (!cfg) return;
    const features = cfg.terrainFeatures || [];
    $("#cmpTerrainCountBadge").text(features.length);
    const $list = $("#cmpTerrainList").empty();

    if (features.length === 0) {
      $list.append('<div class="cmp-invite-empty">No space terrain features placed yet.</div>');
      return;
    }

    features.forEach((tf, idx) => {
      const $row = $('<div class="cmp-terrain-row"></div>')
        .toggleClass("is-selected", state.selectedTerrainId === tf.id)
        .on("click", function (e) {
          if ($(e.target).is("input, select, button")) return;
          state.selectedTerrainId = tf.id;
          renderTerrainList();
          updateMapEditorCanvas();
        });

      const $top = $('<div class="cmp-terrain-top"></div>');
      const $name = $('<input type="text" class="cmp-mini-input" style="flex:1;" maxlength="40">')
        .val(tf.name)
        .on("input", function () {
          tf.name = $(this).val();
          updateMapEditorCanvas();
        });

      const $typeBadge = $('<span class="cmp-race-tag"></span>').text(TERRAIN_LABELS[tf.type] || tf.type);
      const $del = $('<button type="button" class="cmp-mini-btn cmp-mini-btn--danger">×</button>')
        .on("click", function () {
          features.splice(idx, 1);
          if (state.selectedTerrainId === tf.id) state.selectedTerrainId = null;
          renderTerrainList();
          updateMapEditorCanvas();
        });

      $top.append($name, $typeBadge, $del);

      const $ctrls = $('<div class="cmp-terrain-controls"></div>');
      const $xWrap = $('<div class="cmp-mini-field"><span>X</span></div>');
      const $x = $('<input type="number" class="cmp-mini-input" step="0.2" min="0">')
        .val(tf.x)
        .on("input change", function () {
          tf.x = round1(clampFloat($(this).val(), 0, cfg.width, tf.x));
          updateMapEditorCanvas();
        });
      $xWrap.append($x);

      const $yWrap = $('<div class="cmp-mini-field"><span>Y</span></div>');
      const $y = $('<input type="number" class="cmp-mini-input" step="0.2" min="0">')
        .val(tf.y)
        .on("input change", function () {
          tf.y = round1(clampFloat($(this).val(), 0, cfg.height, tf.y));
          updateMapEditorCanvas();
        });
      $yWrap.append($y);

      const $rWrap = $('<div class="cmp-mini-field"><span>Radius</span></div>');
      const $r = $('<input type="number" class="cmp-mini-input" step="0.25" min="0.5" max="15">')
        .val(tf.radius)
        .on("input change", function () {
          tf.radius = round1(clampFloat($(this).val(), 0.5, 15, tf.radius));
          updateMapEditorCanvas();
        });
      $rWrap.append($r);

      $ctrls.append($xWrap, $yWrap, $rWrap);
      $row.append($top, $ctrls);
      $list.append($row);
    });
  }

  function findHitTerrain(px, py, geom) {
    const cfg = state.draftMapConfig;
    if (!cfg || !cfg.terrainFeatures) return null;
    const avgScale = (geom.scaleX + geom.scaleY) * 0.5;
    for (let i = cfg.terrainFeatures.length - 1; i >= 0; i--) {
      const tf = cfg.terrainFeatures[i];
      const tx = geom.originX + tf.x * geom.scaleX;
      const ty = geom.originY + tf.y * geom.scaleY;
      const radPx = Math.max(10, tf.radius * avgScale);
      if (Math.hypot(px - tx, py - ty) <= radPx) {
        return tf;
      }
    }
    return null;
  }

  function renderSystemInspector() {
    const cfg = state.draftMapConfig;
    if (state.selectedSystemIds.size > 1) {
      $("#cmpGroupTransform").removeAttr("hidden");
      $("#cmpGroupCount").text(`${state.selectedSystemIds.size} Systems Selected`);
    } else {
      $("#cmpGroupTransform").attr("hidden", true);
    }

    const sys = cfg && cfg.systems.find(s => s.id === state.selectedSystemId);
    if (!sys) {
      $("#cmpInspectorEmpty").toggleClass("cmp-hidden", state.selectedSystemIds.size > 1);
      if (state.selectedSystemIds.size > 1) {
        $("#cmpInspectorEmpty").attr("hidden", true);
      } else {
        $("#cmpInspectorEmpty").removeAttr("hidden");
      }
      $("#cmpInspectorForm").attr("hidden", true);
      $("#systemEditorTitle").text("Star System View");
      $("#cmpSysViewSummary").text("No star selected");
      state.selectedBodyIndex = null;
      renderSystemObjInspector();
      renderSystemCanvas();
      return;
    }

    $("#cmpInspectorEmpty").attr("hidden", true);
    $("#cmpInspectorForm").removeAttr("hidden");

    $("#cmpSysName").val(sys.name);
    $("#cmpSysX").val(sys.x);
    $("#cmpSysY").val(sys.y);
    $("#cmpSysPlanets").val(sys.planets);
    $("#cmpSysHabitable").val(sys.habitablePlanets);
    $("#cmpSysResources").val(sys.resources);
    $("#cmpSysMoons").val(sys.moons);
    $("#cmpSysBelts").val(sys.asteroidBelts);
    $("#cmpSysNebulae").val(sys.nebulae);
    $("#cmpSysOwnerRace").val(sys.ownerRace || "");
    $("#cmpSysIsHomeworld").prop("checked", !!sys.isHomeworld);

    renderPlanetBodies(sys);
    $("#systemEditorTitle").text(`Star System View: ${sys.name}`);
    if (state.selectedBodyIndex === null || !sys.planetBodies[state.selectedBodyIndex]) {
      state.selectedBodyIndex = sys.planetBodies.length > 0 ? 0 : null;
    }
    renderSystemObjInspector();
    renderSystemCanvas();

    const $gates = $("#cmpSysGatesList").empty();
    const sysById = new Map(cfg.systems.map(s => [s.id, s]));
    const connected = cfg.jumpGates.filter(g => g.from === sys.id || g.to === sys.id);

    if (connected.length === 0) {
      $gates.append('<div class="cmp-invite-empty">No jump gate links. Use the Jump Gate tool to connect.</div>');
    } else {
      connected.forEach(g => {
        const otherId = g.from === sys.id ? g.to : g.from;
        const other = sysById.get(otherId);
        if (!other) return;
        const dist = round1(systemDistance(sys, other));
        const $row = $(`
          <div class="cmp-gate-row">
            <span>${escapeHtml(other.name)} (${dist}s)</span>
            <button type="button" class="cmp-mini-btn cmp-mini-btn--danger" data-remove-gate="${otherId}">Remove</button>
          </div>
        `);
        $gates.append($row);
      });
    }
  }

  function renderStartConnectionsList() {
    const cfg = state.draftMapConfig;
    const $list = $("#cmpStartConnectionsList").empty();
    if (!cfg || !Array.isArray(cfg.startZones) || cfg.startZones.length === 0) {
      $list.append('<div class="cmp-invite-empty">No player start zones allocated.</div>');
      return;
    }

    const galaxyStars = (cfg.systems || []).filter(s => !s.ownerRace);
    const allStars = galaxyStars.length > 0 ? galaxyStars : (cfg.systems || []);

    cfg.startZones.forEach(z => {
      const $row = $('<div class="cmp-body-row"></div>');
      const $top = $('<div class="cmp-body-top"></div>');
      $top.append($('<span class="cmp-slot-name" style="font-size:12px;"></span>').text(`P${z.slotNumber} START (${z.x}, ${z.y})`));

      const $sel = $('<select class="cmp-mini-input" style="flex:1; max-width:170px;"></select>');
      const sorted = allStars.slice().sort((a, b) => Math.hypot(a.x - z.x, a.y - z.y) - Math.hypot(b.x - z.x, b.y - z.y));
      sorted.forEach(s => {
        const dist = round1(Math.hypot(s.x - z.x, s.y - z.y));
        $sel.append($("<option></option>").val(s.id).text(`${s.name} (${dist}s)`));
      });
      if (z.gatewaySystemId) $sel.val(z.gatewaySystemId);

      $sel.on("change", function () {
        const val = parseInt($(this).val(), 10);
        z.gatewaySystemId = Number.isNaN(val) ? null : val;
        updateMapEditorCanvas();
      });

      $top.append($sel);
      $row.append($top);
      $list.append($row);
    });
  }

  function renderRaceBlueprintEditor() {
    const cfg = state.draftMapConfig;
    const race = $("#cmpHwRaceSelect").val();
    const $list = $("#cmpRaceBlueprintList").empty();

    if (!cfg || !race) {
      $list.append('<div class="cmp-invite-empty">Select an accepted race above to edit its 3-star home system blueprint.</div>');
      $("#cmpBlueprintTotals").text("0P · 0H · 0R");
      return;
    }

    ensureRaceTemplates(cfg, [race]);
    const tpl = cfg.raceTemplates[race];
    const stars = tpl.systems || [];

    function updateTotals() {
      const p = stars.reduce((s, x) => s + (x.planets || 0), 0);
      const h = stars.reduce((s, x) => s + (x.habitablePlanets || 0), 0);
      const r = stars.reduce((s, x) => s + (x.resources || 0), 0);
      const m = stars.reduce((s, x) => s + (x.moons || 0), 0);
      $("#cmpBlueprintTotals").text(`${p}P · ${h}H · ${r}R · ${m}M`);
    }

    stars.forEach((st, idx) => {
      const $row = $('<div class="cmp-body-row"></div>');
      const $top = $('<div class="cmp-body-top"></div>');
      const $name = $('<input type="text" class="cmp-mini-input" style="flex:1;" maxlength="40">')
        .val(st.name)
        .on("input", function () { st.name = $(this).val(); });
      const $tag = $('<span class="cmp-race-tag"></span>')
        .toggleClass("cmp-race-tag--custom", !!st.isHomeworld)
        .text(st.isHomeworld ? "HOME" : `STAR ${idx + 1}`);
      $top.append($name, $tag);

      const $ctrls = $('<div class="cmp-body-controls"></div>');
      const fields = [
        { key: "planets", label: "Planets", max: 12 },
        { key: "habitablePlanets", label: "Hab", max: 6 },
        { key: "resources", label: "Res", max: 15 },
        { key: "moons", label: "Moons", max: 15 },
        { key: "asteroidBelts", label: "Belts", max: 5 },
        { key: "dx", label: "dX", step: 0.2, min: -5, max: 5, isFloat: true }
      ];
      fields.forEach(f => {
        const $wrap = $(`<div class="cmp-mini-field"><span>${f.label}</span></div>`);
        const $inp = $(`<input type="number" class="cmp-mini-input" step="${f.step || 1}" min="${f.min !== undefined ? f.min : 0}" max="${f.max}">`)
          .val(st[f.key] !== undefined ? st[f.key] : 0)
          .on("input change", function () {
            st[f.key] = f.isFloat
              ? round1(clampFloat($(this).val(), f.min, f.max, st[f.key] || 0))
              : clampInt($(this).val(), 0, f.max, st[f.key] || 0);
            updateTotals();
          });
        $wrap.append($inp);
        $ctrls.append($wrap);
      });

      $row.append($top, $ctrls);
      $list.append($row);
    });

    updateTotals();
  }

  function renderHomeworldsList() {
    const cfg = state.draftMapConfig;
    if (!cfg) return;
    const homes = cfg.systems.filter(s => s.isHomeworld && s.ownerRace);
    $("#cmpHwCountBadge").text(homes.length);
    const $list = $("#cmpHwList").empty();

    if (homes.length === 0) {
      $list.append('<div class="cmp-invite-empty">No race homeworld clusters placed yet.</div>');
      return;
    }

    homes.forEach(h => {
      const race = h.ownerRace;
      const clusterSystems = cfg.systems.filter(s => s.ownerRace === race);
      const surrounding = clusterSystems.filter(s => s.id !== h.id);

      const $card = $('<div class="cmp-cluster-card"></div>');
      const $head = $(`
        <div class="cmp-cluster-head">
          <div class="cmp-hw-row-info">
            <strong>${escapeHtml(race)}</strong>
            <span>${escapeHtml(h.name)} (${h.x}, ${h.y}) · ${clusterSystems.length} system(s)</span>
          </div>
        </div>
      `);

      const $actions = $('<div class="cmp-cluster-actions"></div>');
      const hasCustomFb = cfg.customFallbacks && cfg.customFallbacks[race];
      const $btnAdd = $('<button type="button" class="cmp-mini-btn cmp-mini-btn--accent">+ Add System</button>')
        .on("click", () => addSurroundingToCluster(race));
      const $btnFb = $('<button type="button" class="cmp-mini-btn"></button>')
        .toggleClass("cmp-mini-btn--accent", !!hasCustomFb)
        .text(hasCustomFb ? "Fallback: Derived" : "Derive Fallback")
        .attr("title", "Store a neutralized fallback profile derived from this racial cluster")
        .on("click", () => {
          if (!cfg.customFallbacks) cfg.customFallbacks = {};
          if (cfg.customFallbacks[race]) {
            delete cfg.customFallbacks[race];
          } else {
            cfg.customFallbacks[race] = {
              planetsPerSys: Math.max(1, Math.round(clusterSystems.reduce((s, c) => s + c.planets, 0) / clusterSystems.length) - 1),
              habRate: 25,
              resources: Math.max(2, Math.round(clusterSystems.reduce((s, c) => s + c.resources, 0) / clusterSystems.length) - 2)
            };
          }
          renderHomeworldsList();
          updateMapEditorCanvas();
        });
      const $btnMove = $('<button type="button" class="cmp-mini-btn">Select / Move Cluster</button>')
        .on("click", () => {
          state.selectedSystemIds = new Set(clusterSystems.map(s => s.id));
          state.selectedSystemId = h.id;
          state.groupScaleBase = null;
          setMapTool("select");
          renderSystemInspector();
          updateMapEditorCanvas();
          showMapStatus(`Selected ${race} cluster (${clusterSystems.length} systems). Drag any star in it on the map to move the whole cluster.`, false);
        });
      const $btnDel = $('<button type="button" class="cmp-mini-btn cmp-mini-btn--danger">Remove</button>')
        .on("click", () => {
          const removeIds = new Set(clusterSystems.map(s => s.id));
          cfg.systems = cfg.systems.filter(s => !removeIds.has(s.id));
          cfg.jumpGates = cfg.jumpGates.filter(g => !removeIds.has(g.from) && !removeIds.has(g.to));
          if (cfg.customFallbacks) delete cfg.customFallbacks[race];
          removeIds.forEach(id => state.selectedSystemIds.delete(id));
          if (removeIds.has(state.selectedSystemId)) state.selectedSystemId = null;
          renderHomeworldsList();
          renderSystemInspector();
          updateMapEditorCanvas();
        });

      $actions.append($btnAdd, $btnFb, $btnMove, $btnDel);

      const $members = $('<div class="cmp-cluster-members"></div>');
      clusterSystems.forEach(member => {
        const isHome = member.id === h.id;
        const dist = isHome ? "HOME" : `${round1(systemDistance(h, member))}s`;
        const $mRow = $('<div class="cmp-cluster-member"></div>');
        const $mName = $('<span class="cmp-cluster-member-name"></span>')
          .text(`${isHome ? "★ " : ""}${member.name} (${dist})`);
        const $mBtns = $('<div class="cmp-cluster-member-btns"></div>');
        const $mEdit = $('<button type="button" class="cmp-mini-btn">Edit</button>')
          .on("click", () => {
            state.selectedSystemId = member.id;
            state.selectedSystemIds = new Set([member.id]);
            switchMapTab("universe");
            switchUniverseSubtab("homesystems");
            renderSystemInspector();
            updateMapEditorCanvas();
          });
        $mBtns.append($mEdit);

        if (!isHome) {
          const $mRem = $('<button type="button" class="cmp-mini-btn cmp-mini-btn--danger">×</button>')
            .on("click", () => {
              cfg.systems = cfg.systems.filter(s => s.id !== member.id);
              cfg.jumpGates = cfg.jumpGates.filter(g => g.from !== member.id && g.to !== member.id);
              state.selectedSystemIds.delete(member.id);
              if (state.selectedSystemId === member.id) state.selectedSystemId = h.id;
              renderHomeworldsList();
              renderSystemInspector();
              updateMapEditorCanvas();
            });
          $mBtns.append($mRem);
        }

        $mRow.append($mName, $mBtns);
        $members.append($mRow);
      });

      $card.append($head, $actions, $members);
      $list.append($card);
    });
  }

  function addSurroundingToCluster(race) {
    const cfg = state.draftMapConfig;
    if (!cfg) return;
    const home = cfg.systems.find(s => s.isHomeworld && s.ownerRace === race);
    if (!home) return;

    const maxRadius = clampFloat($("#cmpHwRadius").val(), 1, 8, 2.2);
    const connectGates = $("#cmpHwConnectGates").is(":checked");
    const existingCount = cfg.systems.filter(s => s.ownerRace === race && !s.isHomeworld).length;
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.max(0.8, maxRadius * (0.45 + Math.random() * 0.55));
    const sx = round1(Math.max(0.3, Math.min(cfg.width - 0.3, home.x + Math.cos(angle) * dist)));
    const sy = round1(Math.max(0.3, Math.min(cfg.height - 0.3, home.y + Math.sin(angle) * dist)));
    const sid = nextSystemId(cfg.systems);

    cfg.systems.push({
      id: sid,
      name: `${race.split(" ")[0]} Sector ${existingCount + 1}`,
      x: sx,
      y: sy,
      planets: 2 + Math.floor(Math.random() * 4),
      habitablePlanets: Math.random() < 0.5 ? 1 : 0,
      resources: 4 + Math.floor(Math.random() * 5),
      asteroidBelts: Math.random() < 0.5 ? 1 : 0,
      nebulae: Math.random() < 0.15 ? 1 : 0,
      moons: Math.floor(Math.random() * 5),
      ownerRace: race,
      isHomeworld: false
    });

    if (connectGates) {
      addJumpGate(cfg.jumpGates, home.id, sid);
    }

    state.selectedSystemId = sid;
    state.selectedSystemIds = new Set(cfg.systems.filter(s => s.ownerRace === race).map(s => s.id));
    renderHomeworldsList();
    renderSystemInspector();
    updateMapEditorCanvas();
  }

  function addHomeworldOnly() {
    const cfg = state.draftMapConfig;
    const race = $("#cmpHwRaceSelect").val();
    if (!cfg || !race) {
      showMapStatus("Select an accepted race first.", true);
      return;
    }

    const existingHomes = cfg.systems.filter(s => s.isHomeworld && s.ownerRace !== race);
    let bestX = round1(1 + Math.random() * (cfg.width - 2));
    let bestY = round1(1 + Math.random() * (cfg.height - 2));
    if (existingHomes.length > 0) {
      let bestMinDist = -1;
      for (let attempt = 0; attempt < 40; attempt++) {
        const cx = round1(0.8 + Math.random() * (cfg.width - 1.6));
        const cy = round1(0.8 + Math.random() * (cfg.height - 1.6));
        let minDist = Infinity;
        for (const eh of existingHomes) {
          const d = Math.hypot(cx - eh.x, cy - eh.y);
          if (d < minDist) minDist = d;
        }
        if (minDist > bestMinDist) {
          bestMinDist = minDist;
          bestX = cx;
          bestY = cy;
        }
      }
    }

    cfg.systems.forEach(s => {
      if (s.ownerRace === race) {
        s.isHomeworld = false;
        s.ownerRace = "";
      }
    });

    const homeId = nextSystemId(cfg.systems);
    cfg.systems.push({
      id: homeId,
      name: `${race} Prime`,
      x: bestX,
      y: bestY,
      planets: 5,
      habitablePlanets: 2,
      resources: 8,
      asteroidBelts: 1,
      nebulae: 0,
      moons: 4,
      ownerRace: race,
      isHomeworld: true
    });

    state.selectedSystemId = homeId;
    state.selectedSystemIds = new Set([homeId]);
    clearMapStatus();
    renderHomeworldsList();
    renderSystemInspector();
    updateMapEditorCanvas();
  }

  function generateRaceCluster() {
    const cfg = state.draftMapConfig;
    const race = $("#cmpHwRaceSelect").val();
    if (!cfg || !race) {
      showMapStatus("Select an accepted race first.", true);
      return;
    }

    const surroundingCount = clampInt($("#cmpHwSurroundingCount").val(), 0, 10, 3);
    const maxRadius = clampFloat($("#cmpHwRadius").val(), 1, 8, 2.2);
    const connectGates = $("#cmpHwConnectGates").is(":checked");

    // Pick a homeworld location far from existing homeworlds
    const existingHomes = cfg.systems.filter(s => s.isHomeworld && s.ownerRace !== race);
    let bestX = round1(1 + Math.random() * (cfg.width - 2));
    let bestY = round1(1 + Math.random() * (cfg.height - 2));
    if (existingHomes.length > 0) {
      let bestMinDist = -1;
      for (let attempt = 0; attempt < 40; attempt++) {
        const cx = round1(0.8 + Math.random() * (cfg.width - 1.6));
        const cy = round1(0.8 + Math.random() * (cfg.height - 1.6));
        let minDist = Infinity;
        for (const eh of existingHomes) {
          const d = Math.hypot(cx - eh.x, cy - eh.y);
          if (d < minDist) minDist = d;
        }
        if (minDist > bestMinDist) {
          bestMinDist = minDist;
          bestX = cx;
          bestY = cy;
        }
      }
    }

    // Clear previous homeworld marker for this race if re-generating
    cfg.systems.forEach(s => {
      if (s.ownerRace === race) {
        s.isHomeworld = false;
        s.ownerRace = "";
      }
    });

    const homeId = nextSystemId(cfg.systems);
    const homeSys = {
      id: homeId,
      name: `${race} Prime`,
      x: bestX,
      y: bestY,
      planets: 5,
      habitablePlanets: 2,
      resources: 8,
      asteroidBelts: 1,
      nebulae: 0,
      moons: 4,
      ownerRace: race,
      isHomeworld: true
    };
    cfg.systems.push(homeSys);

    const clusterIds = [homeId];
    for (let i = 0; i < surroundingCount; i++) {
      const angle = (Math.PI * 2 * i) / Math.max(1, surroundingCount) + (Math.random() * 0.35 - 0.17);
      const dist = Math.max(0.8, maxRadius * (0.55 + Math.random() * 0.45));
      const sx = round1(Math.max(0.3, Math.min(cfg.width - 0.3, bestX + Math.cos(angle) * dist)));
      const sy = round1(Math.max(0.3, Math.min(cfg.height - 0.3, bestY + Math.sin(angle) * dist)));
      const sid = nextSystemId(cfg.systems);
      cfg.systems.push({
        id: sid,
        name: `${race.split(" ")[0]} Sector ${i + 1}`,
        x: sx,
        y: sy,
        planets: 2 + Math.floor(Math.random() * 4),
        habitablePlanets: Math.random() < 0.5 ? 1 : 0,
        resources: 4 + Math.floor(Math.random() * 5),
        asteroidBelts: Math.random() < 0.5 ? 1 : 0,
        nebulae: Math.random() < 0.15 ? 1 : 0,
        moons: Math.floor(Math.random() * 5),
        ownerRace: race,
        isHomeworld: false
      });
      clusterIds.push(sid);
      if (connectGates) {
        addJumpGate(cfg.jumpGates, homeId, sid);
      }
    }

    state.selectedSystemId = homeId;
    clearMapStatus();
    renderHomeworldsList();
    renderSystemInspector();
    updateMapEditorCanvas();
  }

  function batchGenerateAllRaceClusters() {
    const cfg = state.draftMapConfig;
    if (!cfg) return;
    const races = Array.from(state.selectedFactions).sort((a, b) => a.localeCompare(b));
    if (races.length === 0) {
      showMapStatus("Select at least one accepted race first.", true);
      return;
    }

    const surroundingCount = clampInt($("#cmpHwSurroundingCount").val(), 0, 10, 3);
    const maxRadius = clampFloat($("#cmpHwRadius").val(), 1, 8, 2.2);
    const connectGates = $("#cmpHwConnectGates").is(":checked");
    const existingHomeRaces = new Set(cfg.systems.filter(s => s.isHomeworld && s.ownerRace).map(s => s.ownerRace));

    let created = 0;
    races.forEach(race => {
      if (existingHomeRaces.has(race)) return;
      const existingHomes = cfg.systems.filter(s => s.isHomeworld);
      let bestX = round1(1 + Math.random() * (cfg.width - 2));
      let bestY = round1(1 + Math.random() * (cfg.height - 2));

      if (existingHomes.length > 0) {
        let bestMinDist = -1;
        for (let attempt = 0; attempt < 40; attempt++) {
          const cx = round1(0.8 + Math.random() * (cfg.width - 1.6));
          const cy = round1(0.8 + Math.random() * (cfg.height - 1.6));
          let minDist = Infinity;
          for (const eh of existingHomes) {
            const d = Math.hypot(cx - eh.x, cy - eh.y);
            if (d < minDist) minDist = d;
          }
          if (minDist > bestMinDist) {
            bestMinDist = minDist;
            bestX = cx;
            bestY = cy;
          }
        }
      }

      const homeId = nextSystemId(cfg.systems);
      cfg.systems.push({
        id: homeId,
        name: `${race} Prime`,
        x: bestX,
        y: bestY,
        planets: 5,
        habitablePlanets: 2,
        resources: 8,
        asteroidBelts: 1,
        nebulae: 0,
        moons: 4,
        ownerRace: race,
        isHomeworld: true
      });
      state.simulatedActiveRaces.add(race);

      for (let i = 0; i < surroundingCount; i++) {
        const angle = (Math.PI * 2 * i) / Math.max(1, surroundingCount) + (Math.random() * 0.35 - 0.17);
        const dist = Math.max(0.8, maxRadius * (0.55 + Math.random() * 0.45));
        const sx = round1(Math.max(0.3, Math.min(cfg.width - 0.3, bestX + Math.cos(angle) * dist)));
        const sy = round1(Math.max(0.3, Math.min(cfg.height - 0.3, bestY + Math.sin(angle) * dist)));
        const sid = nextSystemId(cfg.systems);
        cfg.systems.push({
          id: sid,
          name: `${race.split(" ")[0]} Sector ${i + 1}`,
          x: sx,
          y: sy,
          planets: 2 + Math.floor(Math.random() * 4),
          habitablePlanets: Math.random() < 0.5 ? 1 : 0,
          resources: 4 + Math.floor(Math.random() * 5),
          asteroidBelts: Math.random() < 0.5 ? 1 : 0,
          nebulae: Math.random() < 0.15 ? 1 : 0,
          moons: Math.floor(Math.random() * 5),
          ownerRace: race,
          isHomeworld: false
        });
        if (connectGates) {
          addJumpGate(cfg.jumpGates, homeId, sid);
        }
      }
      created++;
    });

    renderHomeworldsList();
    renderSystemInspector();
    updateMapEditorCanvas();
    showMapStatus(
      created > 0
        ? `Generated homeworld clusters for ${created} accepted race(s).`
        : "All accepted races already have homeworld clusters.",
      false
    );
  }

  // ── ZIP / CSV Export & Import ──────────────────────────────────────────────
  function exportMapZip() {
    if (!window.CampaignZip || !state.draftMapConfig) return;
    const cfg = state.draftMapConfig;
    const sysById = new Map(cfg.systems.map(s => [s.id, s]));

    // 1. map_systems.csv
    const systemRows = cfg.systems.map(s => ({
      system_id: s.id,
      system_name: s.name,
      x: s.x,
      y: s.y,
      owner_race: s.ownerRace || "",
      is_homeworld: s.isHomeworld ? 1 : 0,
      planets: s.planets,
      habitable_planets: s.habitablePlanets,
      resources: s.resources,
      asteroid_belts: s.asteroidBelts,
      nebulae: s.nebulae,
      moons: s.moons
    }));
    const systemsCsv = window.CampaignZip.toCsv(
      ["system_id", "system_name", "x", "y", "owner_race", "is_homeworld", "planets", "habitable_planets", "resources", "asteroid_belts", "nebulae", "moons"],
      systemRows
    );

    // 2. jump_gates.csv
    const gateRows = cfg.jumpGates.map(g => {
      const a = sysById.get(g.from);
      const b = sysById.get(g.to);
      return {
        from_system_id: g.from,
        from_system_name: a ? a.name : "",
        to_system_id: g.to,
        to_system_name: b ? b.name : "",
        distance: (a && b) ? round1(systemDistance(a, b)) : ""
      };
    });
    const gatesCsv = window.CampaignZip.toCsv(
      ["from_system_id", "from_system_name", "to_system_id", "to_system_name", "distance"],
      gateRows
    );

    // 3. racial_homeworlds.csv + 4. race_start_layouts.csv
    const homeSystems = cfg.systems.filter(s => s.isHomeworld && s.ownerRace);
    const homeworldRows = [];
    const layoutRows = [];

    for (const home of homeSystems) {
      const race = home.ownerRace;
      const raceSystems = cfg.systems.filter(s => s.ownerRace === race);
      let maxDist = 0;
      const connectedIds = [];

      for (const rs of raceSystems) {
        const dist = round1(systemDistance(home, rs));
        if (dist > maxDist) maxDist = dist;
        if (rs.id !== home.id && hasJumpGate(cfg.jumpGates, home.id, rs.id)) {
          connectedIds.push(rs.id);
        }
        homeworldRows.push({
          race,
          role: rs.id === home.id ? "HOMEWORLD" : "SURROUNDING",
          system_id: rs.id,
          system_name: rs.name,
          x: rs.x,
          y: rs.y,
          distance_from_home: dist,
          planets: rs.planets,
          habitable_planets: rs.habitablePlanets,
          resources: rs.resources,
          asteroid_belts: rs.asteroidBelts,
          nebulae: rs.nebulae,
          moons: rs.moons
        });
      }

      layoutRows.push({
        race,
        home_system_id: home.id,
        home_system_name: home.name,
        home_x: home.x,
        home_y: home.y,
        surrounding_count: Math.max(0, raceSystems.length - 1),
        cluster_radius: maxDist,
        connected_system_ids: connectedIds.join(";")
      });
    }

    const homeworldsCsv = window.CampaignZip.toCsv(
      ["race", "role", "system_id", "system_name", "x", "y", "distance_from_home", "planets", "habitable_planets", "resources", "asteroid_belts", "nebulae", "moons"],
      homeworldRows
    );
    const layoutsCsv = window.CampaignZip.toCsv(
      ["race", "home_system_id", "home_system_name", "home_x", "home_y", "surrounding_count", "cluster_radius", "connected_system_ids"],
      layoutRows
    );

    const terrainRows = (cfg.terrainFeatures || []).map(tf => ({
      terrain_id: tf.id,
      type: tf.type,
      name: tf.name,
      x: tf.x,
      y: tf.y,
      radius: tf.radius
    }));
    const terrainCsv = window.CampaignZip.toCsv(
      ["terrain_id", "type", "name", "x", "y", "radius"],
      terrainRows
    );

    const bodyRows = [];
    for (const s of cfg.systems) {
      const bodies = ensurePlanetBodies(s);
      bodies.forEach((b, idx) => {
        bodyRows.push({
          system_id: s.id,
          system_name: s.name,
          body_index: idx + 1,
          category: b.category || "planet",
          name: b.name,
          type: b.type || "Barren",
          habitable: b.habitable ? 1 : 0,
          resources: b.resources || 0,
          moons: b.moons || 0,
          x: b.x !== undefined ? b.x : 0,
          y: b.y !== undefined ? b.y : 0,
          linked_system_id: b.linkedSystemId || ""
        });
      });
    }
    const bodiesCsv = window.CampaignZip.toCsv(
      ["system_id", "system_name", "body_index", "category", "name", "type", "habitable", "resources", "moons", "x", "y", "linked_system_id"],
      bodyRows
    );

    const blob = window.CampaignZip.buildZipBlob([
      { name: "racial_homeworlds.csv", content: homeworldsCsv },
      { name: "race_start_layouts.csv", content: layoutsCsv },
      { name: "map_systems.csv", content: systemsCsv },
      { name: "jump_gates.csv", content: gatesCsv },
      { name: "map_terrain.csv", content: terrainCsv },
      { name: "system_bodies.csv", content: bodiesCsv }
    ]);

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "campaign-map-csvs.zip";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showMapStatus("Exported campaign-map-csvs.zip (4 CSVs).", false);
  }

  async function importMapZip(file) {
    if (!window.CampaignZip || !file || !state.draftMapConfig) return;
    try {
      const buf = await file.arrayBuffer();
      const entries = await window.CampaignZip.readZipFile(buf);
      if (!entries["map_systems.csv"]) {
        throw new Error("ZIP does not contain map_systems.csv.");
      }

      const sysRows = window.CampaignZip.parseCsv(entries["map_systems.csv"]);
      const gateRows = entries["jump_gates.csv"] ? window.CampaignZip.parseCsv(entries["jump_gates.csv"]) : [];

      const systems = sysRows.map((r, i) => ({
        id: clampInt(r.system_id, 1, 999999, i + 1),
        name: r.system_name || `System ${i + 1}`,
        x: round1(parseFloat(r.x) || 0),
        y: round1(parseFloat(r.y) || 0),
        ownerRace: r.owner_race || "",
        isHomeworld: String(r.is_homeworld) === "1" || String(r.is_homeworld).toLowerCase() === "true",
        planets: clampInt(r.planets, 0, 12, 2),
        habitablePlanets: clampInt(r.habitable_planets, 0, 12, 0),
        resources: clampInt(r.resources, 0, 10, 5),
        asteroidBelts: clampInt(r.asteroid_belts, 0, 5, 0),
        nebulae: clampInt(r.nebulae, 0, 3, 0),
        moons: clampInt(r.moons, 0, 20, 0)
      }));

      let maxX = state.draftMapConfig.width;
      let maxY = state.draftMapConfig.height;
      systems.forEach(s => {
        if (s.x + 1 > maxX) maxX = Math.ceil(s.x + 1);
        if (s.y + 1 > maxY) maxY = Math.ceil(s.y + 1);
      });

      const validIds = new Set(systems.map(s => s.id));
      const jumpGates = [];
      gateRows.forEach(g => {
        const fromId = parseInt(g.from_system_id, 10);
        const toId = parseInt(g.to_system_id, 10);
        if (validIds.has(fromId) && validIds.has(toId)) {
          addJumpGate(jumpGates, fromId, toId);
        }
      });

      const terrainRows = entries["map_terrain.csv"] ? window.CampaignZip.parseCsv(entries["map_terrain.csv"]) : [];
      const terrainFeatures = terrainRows.map((t, i) => ({
        id: clampInt(t.terrain_id, 1, 999999, i + 1),
        type: t.type || "nebula",
        name: t.name || TERRAIN_LABELS[t.type] || `Terrain ${i + 1}`,
        x: round1(parseFloat(t.x) || 0),
        y: round1(parseFloat(t.y) || 0),
        radius: round1(clampFloat(t.radius, 0.5, 15, 2.5))
      }));

      const bodyRows = entries["system_bodies.csv"] ? window.CampaignZip.parseCsv(entries["system_bodies.csv"]) : [];
      if (bodyRows.length > 0) {
        const bySys = new Map();
        bodyRows.forEach(b => {
          const sid = parseInt(b.system_id, 10);
          if (!bySys.has(sid)) bySys.set(sid, []);
          bySys.get(sid).push({
            category: b.category || "planet",
            name: b.name || "Body",
            type: b.type || "Barren",
            habitable: String(b.habitable) === "1" || String(b.habitable).toLowerCase() === "true",
            resources: clampInt(b.resources, 0, 10, 0),
            moons: clampInt(b.moons, 0, 10, 0),
            x: round1(parseFloat(b.x) || 0),
            y: round1(parseFloat(b.y) || 0),
            linkedSystemId: b.linked_system_id ? parseInt(b.linked_system_id, 10) : null
          });
        });
        systems.forEach(s => {
          if (bySys.has(s.id)) s.planetBodies = bySys.get(s.id);
        });
      }

      state.draftMapConfig.width = Math.min(100, maxX);
      state.draftMapConfig.height = Math.min(100, maxY);
      state.draftMapConfig.systems = systems;
      state.draftMapConfig.jumpGates = jumpGates;
      state.draftMapConfig.terrainFeatures = terrainFeatures;
      state.selectedSystemId = systems.length > 0 ? systems[0].id : null;
      state.selectedSystemIds = state.selectedSystemId ? new Set([state.selectedSystemId]) : new Set();

      syncMapControlsFromDraft();
      renderHomeworldsList();
      renderSystemInspector();
      renderTerrainList();
      showMapStatus(`Imported ${systems.length} systems, ${jumpGates.length} jump gates, and ${terrainFeatures.length} terrain features from ${file.name}.`, false);
    } catch (err) {
      showMapStatus(err.message || "Failed to import ZIP.", true);
    }
  }

  // ── Canvas Interaction ─────────────────────────────────────────────────────
  function canvasEventToCoords(canvas, e) {
    const rect = canvas.getBoundingClientRect();
    const scaleCanvasX = canvas.width / rect.width;
    const scaleCanvasY = canvas.height / rect.height;
    const px = (e.clientX - rect.left) * scaleCanvasX;
    const py = (e.clientY - rect.top) * scaleCanvasY;
    const geom = getCanvasGeometry(canvas, state.draftMapConfig, true);
    return {
      px,
      py,
      gx: (px - geom.originX) / geom.scaleX,
      gy: (py - geom.originY) / geom.scaleY,
      geom
    };
  }

  function findHitSystem(px, py, geom) {
    const systems = state.draftMapConfig.systems;
    let best = null;
    let bestDist = 16;
    for (const s of systems) {
      const sx = geom.originX + s.x * geom.scaleX;
      const sy = geom.originY + s.y * geom.scaleY;
      const d = Math.hypot(px - sx, py - sy);
      if (d <= bestDist) {
        bestDist = d;
        best = s;
      }
    }
    return best;
  }

  // ── Star System Editor View ────────────────────────────────────────────────
  function getActiveEditorSystem() {
    const cfg = state.draftMapConfig;
    if (!cfg || !state.selectedSystemId) return null;
    return cfg.systems.find(s => s.id === state.selectedSystemId) || null;
  }

  function setSysTool(tool) {
    state.sysTool = tool;
    $(".cmp-sys-tool-btn").removeClass("is-active");
    $(`.cmp-sys-tool-btn[data-sys-tool="${tool}"]`).addClass("is-active");
    $("#cmpSysToolHint").text(SYS_TOOL_HINTS[tool] || "");
  }

  function renderSystemCanvas() {
    const canvas = document.getElementById("cmpSystemCanvas");
    const sys = getActiveEditorSystem();
    if (!canvas || !canvas.getContext) return;

    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const view = state.views.system;
    const cx = w / 2 + view.panX;
    const cy = h / 2 + view.panY;
    const unitPx = (Math.min(w, h) / 21) * view.zoom; // -10..+10 units

    ctx.clearRect(0, 0, w, h);
    const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, w * 0.65);
    bg.addColorStop(0, "#0a2233");
    bg.addColorStop(1, "#02080c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    if (!sys) {
      ctx.font = "12px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#8ca5c0";
      ctx.fillText("Select a star system on the galaxy map above to view and edit its bodies & jump gates.", cx, cy);
      return;
    }

    const bodies = ensurePlanetBodies(sys);

    // Subtle coordinate crosshairs
    ctx.strokeStyle = "rgba(33, 90, 122, 0.2)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, 12);
    ctx.lineTo(cx, h - 12);
    ctx.moveTo(12, cy);
    ctx.lineTo(w - 12, cy);
    ctx.stroke();

    // Dynamic orbital rings for each planet (updates live when moved)
    bodies.forEach((b, idx) => {
      if ((b.category || "planet") !== "planet") return;
      const orbitR = Math.hypot(b.x || 0, b.y || 0) * unitPx;
      if (orbitR < 6) return;
      ctx.save();
      ctx.strokeStyle = state.selectedBodyIndex === idx
        ? "rgba(139, 202, 242, 0.6)"
        : "rgba(33, 90, 122, 0.4)";
      ctx.lineWidth = state.selectedBodyIndex === idx ? 1.4 : 1;
      ctx.beginPath();
      ctx.arc(cx, cy, orbitR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // Central Star
    const starGlow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 26);
    starGlow.addColorStop(0, "#fff5cc");
    starGlow.addColorStop(0.45, "rgba(255, 196, 64, 0.7)");
    starGlow.addColorStop(1, "rgba(255, 140, 0, 0)");
    ctx.fillStyle = starGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fillStyle = "#ffe27a";
    ctx.fill();

    ctx.font = "11px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe89e";
    ctx.fillText(sys.name, cx, cy + 24);

    // Draw Asteroid Belts as a true rocky ring around the star (no dashed orbit line)
    bodies.forEach((b, idx) => {
      if (b.category !== "asteroid_belt") return;
      const r = Math.max(1.2, Math.hypot(b.x || 3, b.y || 0)) * unitPx;
      ctx.save();
      const rockCount = Math.max(24, Math.round(r * 0.45));
      const beltRng = mulberry32((sys.id || 1) * 997 + idx * 131);
      for (let k = 0; k < rockCount; k++) {
        const a = (k / rockCount) * Math.PI * 2 + (beltRng() - 0.5) * 0.08;
        const rr = r + (beltRng() - 0.5) * 10;
        const rx = cx + Math.cos(a) * rr;
        const ry = cy + Math.sin(a) * rr;
        const rad = 1.5 + beltRng() * 2.2;
        ctx.beginPath();
        ctx.arc(rx, ry, rad, 0, Math.PI * 2);
        ctx.fillStyle = state.selectedBodyIndex === idx ? "#ffffff" : (beltRng() > 0.5 ? "#f5d796" : "#cfa96b");
        ctx.fill();
      }
      ctx.restore();
    });

    // Draw other bodies
    bodies.forEach((b, idx) => {
      const cat = b.category || "planet";
      if (cat === "asteroid_belt") return;
      const bx = cx + (b.x || 0) * unitPx;
      const by = cy + (b.y || 0) * unitPx;

      // Selection ring
      if (state.selectedBodyIndex === idx) {
        ctx.beginPath();
        ctx.arc(bx, by, 14, 0, Math.PI * 2);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      if (cat === "jump_gate") {
        // Ringed vortex Jump Gate icon matching Campaign Play
        ctx.save();
        ctx.beginPath();
        ctx.arc(bx, by, 9, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(3, 12, 20, 0.88)";
        ctx.fill();
        ctx.strokeStyle = "#6ad4ff";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.stroke();
        for (let s = 0; s < 4; s++) {
          const a = (s * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(bx + Math.cos(a) * 5, by + Math.sin(a) * 5);
          ctx.lineTo(bx + Math.cos(a) * 10, by + Math.sin(a) * 10);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(bx, by, 3, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = "#ffffff";
        ctx.fillText(b.name, bx, by + 20);
      } else if (cat === "comet") {
        const ang = Math.atan2(by - cy, bx - cx);
        ctx.save();
        ctx.strokeStyle = "rgba(186, 140, 255, 0.7)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(ang) * 20, by + Math.sin(ang) * 20);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(bx, by, 4, 0, Math.PI * 2);
        ctx.fillStyle = "#d8b4ff";
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = "#d8b4ff";
        ctx.fillText(b.name, bx, by + 16);
      } else if (cat === "moon") {
        ctx.beginPath();
        ctx.arc(bx, by, 4, 0, Math.PI * 2);
        ctx.fillStyle = "#b5c7d9";
        ctx.fill();
        ctx.fillStyle = "#b5c7d9";
        ctx.fillText(b.name, bx, by + 14);
      } else if (cat === "station") {
        ctx.beginPath();
        ctx.moveTo(bx, by - 6);
        ctx.lineTo(bx + 6, by + 5);
        ctx.lineTo(bx - 6, by + 5);
        ctx.closePath();
        ctx.fillStyle = "#ff9b42";
        ctx.fill();
        ctx.fillStyle = "#ffd29e";
        ctx.fillText(b.name, bx, by + 16);
      } else {
        // Planet
        const rad = b.type === "Gas Giant" ? 8.5 : 6.2;
        ctx.beginPath();
        ctx.arc(bx, by, rad, 0, Math.PI * 2);
        if (b.habitable) {
          ctx.fillStyle = "#67d68c";
        } else if (b.type === "Gas Giant") {
          ctx.fillStyle = "#d4a36a";
        } else if (b.type === "Ice World") {
          ctx.fillStyle = "#8ce0ff";
        } else if (b.type === "Volcanic") {
          ctx.fillStyle = "#e06c4f";
        } else {
          ctx.fillStyle = "#8ca5c0";
        }
        ctx.fill();
        ctx.fillStyle = "#deebff";
        ctx.fillText(b.name, bx, by + 18);
      }
    });

    $("#cmpSysViewSummary").text(`${bodies.length} Objects`);
  }

  function renderSystemObjList() {
    const sys = getActiveEditorSystem();
    if (!sys) return;
    const bodies = ensurePlanetBodies(sys);
    $("#cmpSysObjCount").text(bodies.length);
    const $list = $("#cmpSysObjList").empty();

    if (bodies.length === 0) {
      $list.append('<div class="cmp-invite-empty">No objects in this system yet.</div>');
      return;
    }

    bodies.forEach((b, idx) => {
      const catLabel = BODY_CATEGORY_LABELS[b.category || "planet"] || "Body";
      const $row = $('<button type="button" class="cmp-feature-row"></button>')
        .toggleClass("is-selected", state.selectedBodyIndex === idx)
        .on("click", () => {
          state.selectedBodyIndex = idx;
          renderSystemObjList();
          renderSystemObjInspector();
          renderSystemCanvas();
        });
      $row.append(
        $('<span class="cmp-feature-name"></span>').text(b.name),
        $('<span class="cmp-race-tag"></span>').text(catLabel)
      );
      $list.append($row);
    });
  }

  function renderSystemObjInspector() {
    const sys = getActiveEditorSystem();
    const bodies = sys ? ensurePlanetBodies(sys) : [];
    const b = (state.selectedBodyIndex !== null && bodies[state.selectedBodyIndex]) ? bodies[state.selectedBodyIndex] : null;

    if (!b) {
      $("#cmpSysObjInspector").attr("hidden", true);
      $("#cmpSysObjEmpty").removeAttr("hidden");
      updateInlinePlanetView();
      return;
    }

    $("#cmpSysObjEmpty").attr("hidden", true);
    $("#cmpSysObjInspector").removeAttr("hidden");

    $("#cmpObjName").val(b.name);
    $("#cmpObjCategory").val(b.category || "planet");
    $("#cmpObjSubtype").val(b.type || "Barren");
    $("#cmpObjX").val(b.x || 0);
    $("#cmpObjY").val(b.y || 0);
    $("#cmpObjRes").val(b.resources || 0);
    $("#cmpObjMoons").val(b.moons || 0);
    $("#cmpObjHabitable").prop("checked", !!b.habitable);

    if ((b.category || "planet") === "jump_gate") {
      $("#cmpObjGateWrap").removeAttr("hidden");
      const $sel = $("#cmpObjGateTarget").empty().append('<option value="">Unlinked / Local Gate</option>');
      (state.draftMapConfig.systems || []).forEach(other => {
        if (other.id !== sys.id) {
          $sel.append($("<option></option>").val(other.id).text(other.name));
        }
      });
      $sel.val(b.linkedSystemId || "");
    } else {
      $("#cmpObjGateWrap").attr("hidden", true);
    }

    updateInlinePlanetView();
  }

  // ── Planet Local Area Preview Modal ────────────────────────────────────────
  function getActivePlanet() {
    const sys = getActiveEditorSystem();
    if (!sys || state.selectedBodyIndex === null) return null;
    const b = ensurePlanetBodies(sys)[state.selectedBodyIndex];
    if (!b || (b.category || "planet") !== "planet") return null;
    return { sys, planet: b };
  }

  function renderPlanetCanvas() {
    const canvas = document.getElementById("cmpPlanetCanvas");
    const active = getActivePlanet();
    if (!canvas || !canvas.getContext || !active) return;

    const { planet } = active;
    const moons = ensurePlanetMoonList(planet);
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const view = state.views.planet;
    const cx = w / 2 + view.panX;
    const cy = h / 2 + view.panY;
    const unitPx = (Math.min(w, h) / 20) * view.zoom; // -9..+9 local units

    ctx.clearRect(0, 0, w, h);
    const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, w * 0.65);
    bg.addColorStop(0, "#0b2436");
    bg.addColorStop(1, "#02080c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Moon orbital rings
    moons.forEach((m, idx) => {
      const r = Math.hypot(m.x || 0, m.y || 0) * unitPx;
      if (r < 20) return;
      ctx.save();
      ctx.strokeStyle = state.selectedMoonIndex === idx
        ? "rgba(139, 202, 242, 0.7)"
        : "rgba(33, 90, 122, 0.45)";
      ctx.lineWidth = state.selectedMoonIndex === idx ? 1.5 : 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // Central Planet
    const pRad = planet.type === "Gas Giant" ? 26 : 19;
    if (planet.habitable) {
      const atmo = ctx.createRadialGradient(cx, cy, pRad * 0.8, cx, cy, pRad + 12);
      atmo.addColorStop(0, "rgba(103, 214, 140, 0.35)");
      atmo.addColorStop(1, "rgba(103, 214, 140, 0)");
      ctx.fillStyle = atmo;
      ctx.beginPath();
      ctx.arc(cx, cy, pRad + 12, 0, Math.PI * 2);
      ctx.fill();
    }
    if (planet.type === "Gas Giant") {
      ctx.save();
      ctx.strokeStyle = "rgba(212, 163, 106, 0.55)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, pRad + 14, pRad * 0.35, -0.25, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, pRad, 0, Math.PI * 2);
    ctx.fillStyle = planet.habitable
      ? "#67d68c"
      : (planet.type === "Gas Giant" ? "#d4a36a"
        : (planet.type === "Ice World" ? "#8ce0ff"
          : (planet.type === "Volcanic" ? "#e06c4f" : "#8ca5c0")));
    ctx.fill();

    ctx.font = "11px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "#deebff";
    ctx.fillText(`${planet.name} (${planet.type})`, cx, cy + pRad + 18);

    // Draw Moons
    moons.forEach((m, idx) => {
      const mx = cx + (m.x || 0) * unitPx;
      const my = cy + (m.y || 0) * unitPx;
      if (state.selectedMoonIndex === idx) {
        ctx.beginPath();
        ctx.arc(mx, my, 11, 0, Math.PI * 2);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = m.habitable ? "#67d68c" : (m.type === "Ice World" ? "#8ce0ff" : "#b5c7d9");
      ctx.fill();
      ctx.fillStyle = "#c6e2ff";
      ctx.fillText(m.name, mx, my + 16);
    });

    $("#cmpPlanetMoonCount").text(`${moons.length} Moon${moons.length === 1 ? "" : "s"}`);
  }

  function renderPlanetMoonsList() {
    const active = getActivePlanet();
    if (!active) return;
    const { sys, planet } = active;
    const moons = ensurePlanetMoonList(planet);
    const $list = $("#cmpPlanetMoonsList").empty();

    if (moons.length === 0) {
      $list.append('<div class="cmp-invite-empty">No moons orbiting this planet. Click + Add Moon.</div>');
      return;
    }

    moons.forEach((m, idx) => {
      const $row = $('<div class="cmp-body-row"></div>')
        .toggleClass("is-selected", state.selectedMoonIndex === idx)
        .on("click", function (e) {
          if ($(e.target).is("input, select, button")) return;
          state.selectedMoonIndex = idx;
          renderPlanetMoonsList();
          renderPlanetCanvas();
        });

      const $top = $('<div class="cmp-body-top"></div>');
      const $name = $('<input type="text" class="cmp-mini-input" style="flex:1;" maxlength="40">')
        .val(m.name)
        .on("input", function () {
          m.name = $(this).val();
          renderPlanetCanvas();
        });
      const $type = $('<select class="cmp-mini-input" style="flex:0 0 92px;"></select>');
      ["Barren", "Ice World", "Volcanic", "Terran", "Mining"].forEach(t => {
        $type.append($("<option></option>").val(t).text(t));
      });
      $type.val(m.type || "Barren").on("change", function () {
        m.type = $(this).val();
        renderPlanetCanvas();
      });
      const $del = $('<button type="button" class="cmp-mini-btn cmp-mini-btn--danger">×</button>')
        .on("click", function () {
          moons.splice(idx, 1);
          planet.moons = moons.length;
          if (state.selectedMoonIndex === idx) state.selectedMoonIndex = null;
          syncSystemTotalsFromBodies(sys);
          renderPlanetBodies(sys);
          renderSystemObjInspector();
          renderPlanetMoonsList();
          renderPlanetCanvas();
        });
      $top.append($name, $type, $del);

      const $ctrls = $('<div class="cmp-body-controls"></div>');
      const $habWrap = $('<label class="cmp-filter-check" style="font-size:10px;"></label>');
      const $hab = $('<input type="checkbox">').prop("checked", !!m.habitable).on("change", function () {
        m.habitable = this.checked;
        renderPlanetCanvas();
      });
      $habWrap.append($hab, "<span>Habitable</span>");

      const $resWrap = $('<div class="cmp-mini-field"><span>Res</span></div>');
      const $res = $('<input type="number" class="cmp-mini-input" min="0" max="10">')
        .val(m.resources || 0)
        .on("input change", function () {
          m.resources = clampInt($(this).val(), 0, 10, 0);
        });
      $resWrap.append($res);

      $ctrls.append($habWrap, $resWrap);
      $row.append($top, $ctrls);
      $list.append($row);
    });
  }

  function updateInlinePlanetView() {
    const active = getActivePlanet();
    if (!active) {
      $("#planetPreviewTitle").text("Planet Local Area");
      $("#cmpPlanetMoonCount").text("Select a planet");
      $("#cmpPlanetLocalEmpty").removeAttr("hidden");
      $("#cmpPlanetLocalBody").attr("hidden", true);
      return;
    }
    const { planet } = active;
    ensurePlanetMoonList(planet);
    if (state.selectedMoonIndex === null || !planet.moonList[state.selectedMoonIndex]) {
      state.selectedMoonIndex = planet.moonList.length > 0 ? 0 : null;
    }
    $("#planetPreviewTitle").text(`Planet Local Area: ${planet.name}`);
    $("#cmpPlanetLocalMeta").text(`${planet.type} · ${planet.habitable ? "Habitable" : "Non-Habitable"} · Res ${planet.resources || 0}`);
    $("#cmpPlanetLocalEmpty").attr("hidden", true);
    $("#cmpPlanetLocalBody").removeAttr("hidden");
    renderPlanetMoonsList();
    renderPlanetCanvas();
  }

  // ── Modals & Lifecycle ─────────────────────────────────────────────────────
  function openModal(id) {
    $(`#${id}`).removeAttr("hidden");
  }

  function closeModal(id) {
    $(`#${id}`).attr("hidden", true);
    if (id === "campaignLobbyModal") stopLobbyPoll();
  }

  function showSetupStatus(message, isError) {
    $("#cmpSetupStatus")
      .toggleClass("cmp-status-banner--error", !!isError)
      .text(message)
      .removeAttr("hidden");
  }

  function openCampaignSetupModal() {
    $("#cmpSetupStatus").attr("hidden", true).empty();
    if (!$("#cmpNameInput").val().trim()) {
      $("#cmpNameInput").val(state.defaultCampaignName);
    }
    if (!state.mapConfig.systems || state.mapConfig.systems.length === 0) {
      generateSystemsForConfig(state.mapConfig);
    }
    syncStartZones(state.mapConfig, state.playerCount);
    ensureRaceTemplates(state.mapConfig, Array.from(state.selectedFactions));
    renderPlayerSlots();
    loadFactionsIfNeeded();
    updateSetupMapPreview();
    openModal("campaignSetupModal");
  }

  function syncMapControlsFromDraft() {
    const cfg = state.draftMapConfig;
    $("#cmpMapWidth").val(cfg.width);
    $("#cmpMapHeight").val(cfg.height);
    $("#cmpStarSystems").val(cfg.starSystems);
    $("#cmpStarSystemsVal").text(cfg.starSystems);
    $("#cmpHabitableRate").val(cfg.habitableRate);
    $("#cmpHabitableRateVal").text(`${cfg.habitableRate}%`);
    $("#cmpResourceAbundance").val(cfg.resourceAbundance);
    $("#cmpGalaxyLayout").val(cfg.galaxyLayout || "clusters");
    $("#cmpRegionCount").val(cfg.regionCount || 4);
    $("#cmpRegionCountVal").text(cfg.regionCount || 4);
    const mss = Math.max(0.3, Math.min(2.0, parseFloat(cfg.minStarSpacing) || 0.8));
    $("#cmpMinStarSpacing").val(mss);
    $("#cmpMinStarSpacingVal").text(`${mss.toFixed(1)}u`);
    const szd = Math.max(1.5, Math.min(5.0, parseFloat(cfg.startZoneDiameter) || 2.5));
    $("#cmpStartZoneDiameter").val(szd);
    $("#cmpStartZoneDiameterVal").text(`${szd.toFixed(1)}u`);
    const jgc = clampInt(cfg.jumpGateCorridors, 1, 4, 1);
    $("#cmpJumpGateCorridors").val(jgc);
    $("#cmpJumpGateCorridorsVal").text(jgc);
    const gd = parseFloat(cfg.gateDensity) || 2.5;
    $("#cmpGateDensity").val(gd);
    $("#cmpGateDensityVal").text(gd.toFixed(1));
    $("#cmpBottleneckLevel").val(cfg.bottleneckLevel || "moderate");
    updateMapEditorCanvas();
  }

  function openMapSetupModal() {
    state.draftMapConfig = {
      width: state.mapConfig.width,
      height: state.mapConfig.height,
      starSystems: state.mapConfig.starSystems,
      habitableRate: state.mapConfig.habitableRate,
      resourceAbundance: state.mapConfig.resourceAbundance,
      galaxyLayout: state.mapConfig.galaxyLayout || "clusters",
      regionCount: state.mapConfig.regionCount || 4,
      minStarSpacing: Math.max(0.3, Math.min(2.0, parseFloat(state.mapConfig.minStarSpacing) || 0.8)),
      startZoneDiameter: Math.max(1.5, Math.min(5.0, parseFloat(state.mapConfig.startZoneDiameter) || 2.5)),
      jumpGateCorridors: clampInt(state.mapConfig.jumpGateCorridors, 1, 4, 1),
      gateDensity: state.mapConfig.gateDensity || 2.5,
      bottleneckLevel: state.mapConfig.bottleneckLevel || "moderate",
      seed: state.mapConfig.seed,
      systems: state.mapConfig.systems.map(s => Object.assign({}, s)),
      jumpGates: state.mapConfig.jumpGates.map(g => Object.assign({}, g)),
      terrainFeatures: (state.mapConfig.terrainFeatures || []).map(t => Object.assign({}, t)),
      fallbackTemplate: Object.assign({}, state.mapConfig.fallbackTemplate || {
        name: "Frontier Sector",
        count: 3,
        planetsPerSys: 3,
        habRate: 25,
        resources: 4
      }),
      customFallbacks: Object.assign({}, state.mapConfig.customFallbacks || {}),
      startZones: (state.mapConfig.startZones || []).map(z => Object.assign({}, z)),
      raceTemplates: JSON.parse(JSON.stringify(state.mapConfig.raceTemplates || {}))
    };
    syncStartZones(state.draftMapConfig, state.playerCount);
    ensureRaceTemplates(state.draftMapConfig, Array.from(state.selectedFactions));
    state.mapPreviewMode = "racial";
    $("#cmpMapPreviewMode").val("racial");
    state.simulatedActiveRaces = new Set(
      state.draftMapConfig.systems.filter(s => s.isHomeworld && s.ownerRace).map(s => s.ownerRace)
    );
    const fb = state.draftMapConfig.fallbackTemplate;
    $("#cmpFbName").val(fb.name);
    $("#cmpFbCount").val(fb.count);
    $("#cmpFbPlanets").val(fb.planetsPerSys);
    $("#cmpFbHabRate").val(fb.habRate);
    $("#cmpFbRes").val(fb.resources);
    state.selectedSystemId = state.draftMapConfig.systems.length > 0 ? state.draftMapConfig.systems[0].id : null;
    state.selectedSystemIds = state.selectedSystemId ? new Set([state.selectedSystemId]) : new Set();
    state.selectedTerrainId = null;
    state.groupScaleBase = null;
    state.marquee = null;
    clearMapStatus();
    populateRaceDropdowns();
    syncMapControlsFromDraft();
    renderSystemInspector();
    renderHomeworldsList();
    renderStartConnectionsList();
    renderRaceBlueprintEditor();
    renderTerrainList();
    setMapTool("select");
    setCenterView("galaxy");
    switchUniverseSubtab("all");
    switchMapTab("generator");
    openModal("campaignMapModal");
  }

  function redrawView(viewName) {
    const pct = Math.round(state.views[viewName].zoom * 100) + "%";
    if (viewName === "galaxy") {
      $("#cmpZoomReadoutGalaxy").text(pct);
      updateMapEditorCanvas();
    } else if (viewName === "system") {
      $("#cmpZoomReadoutSystem").text(pct);
      renderSystemCanvas();
    } else if (viewName === "planet") {
      $("#cmpZoomReadoutPlanet").text(pct);
      renderPlanetCanvas();
    }
  }

  function adjustViewZoom(viewName, delta) {
    const v = state.views[viewName];
    if (!v) return;
    v.zoom = Math.max(0.5, Math.min(5.0, Math.round((v.zoom + delta) * 100) / 100));
    redrawView(viewName);
  }

  function resetViewZoom(viewName) {
    const v = state.views[viewName];
    if (!v) return;
    v.zoom = 1;
    v.panX = 0;
    v.panY = 0;
    redrawView(viewName);
  }

  function bindCanvasZoomAndPan(canvas, viewName) {
    if (!canvas) return;
    canvas.addEventListener("wheel", function (e) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.2 : -0.2;
      adjustViewZoom(viewName, delta);
    }, { passive: false });

    canvas.addEventListener("contextmenu", e => e.preventDefault());

    canvas.addEventListener("mousedown", function (e) {
      if (e.button === 1 || e.button === 2) {
        e.preventDefault();
        state.panningView = viewName;
        state.panStartMouse = { x: e.clientX, y: e.clientY };
        state.panStartOffset = { x: state.views[viewName].panX, y: state.views[viewName].panY };
      }
    });
  }

  function setCenterView(mode) {
    $(".cmp-view-tab").removeClass("is-active");
    $(`.cmp-view-tab[data-center-view="${mode}"]`).addClass("is-active");

    if (mode === "stacked") {
      $("[data-view-pane]").removeAttr("hidden");
    } else {
      $("[data-view-pane]").attr("hidden", true);
      $(`[data-view-pane="${mode}"]`).removeAttr("hidden");
    }
  }

  // ── Campaign Lists & Lobby Modal ───────────────────────────────────────────
  const EMPIRE_COLORS = [
    { hex: "#4da6ff", name: "Azure" },
    { hex: "#ff5c5c", name: "Crimson" },
    { hex: "#4cff8f", name: "Emerald" },
    { hex: "#ffd84d", name: "Gold" },
    { hex: "#c57bff", name: "Amethyst" },
    { hex: "#ff9442", name: "Amber" },
    { hex: "#3ce8e0", name: "Cyan" },
    { hex: "#ff6eb4", name: "Magenta" },
    { hex: "#a8e84c", name: "Lime" },
    { hex: "#7c8cff", name: "Indigo" },
    { hex: "#f5a67e", name: "Coral" },
    { hex: "#d8e2ee", name: "Silver" }
  ];

  let activeLobbyCampaign = null;
  let activeLobbyColor = "#4da6ff";
  let lobbyPollTimer = null;

  function pickDefaultLobbyColor(camp) {
    if (camp && camp.mySlot && camp.mySlot.color) {
      return camp.mySlot.color.toLowerCase();
    }
    const taken = new Set(
      ((camp && camp.slots) || [])
        .filter(sl => sl.playerId !== state.userId && sl.color)
        .map(sl => sl.color.toLowerCase())
    );
    const free = EMPIRE_COLORS.find(c => !taken.has(c.hex.toLowerCase()));
    return free ? free.hex : EMPIRE_COLORS[0].hex;
  }

  function renderLobbyColorChooser(camp) {
    const takenBy = new Map();
    ((camp && camp.slots) || []).forEach(sl => {
      if (sl.playerId !== state.userId && sl.color) {
        takenBy.set(sl.color.toLowerCase(), sl.username || `Slot #${sl.slotNumber}`);
      }
    });

    const $pal = $("#cmpLobbyColorPalette").empty();
    const sel = (activeLobbyColor || "#4da6ff").toLowerCase();

    EMPIRE_COLORS.forEach(c => {
      const hexLow = c.hex.toLowerCase();
      const owner = takenBy.get(hexLow);
      const $btn = $('<button type="button" class="cmp-color-swatch"></button>')
        .css("background-color", c.hex)
        .toggleClass("is-selected", sel === hexLow)
        .toggleClass("is-taken", !!owner)
        .attr("aria-label", c.name + (owner ? ` (used by ${owner})` : ""))
        .attr("title", owner ? `${c.name} (used by ${owner})` : c.name)
        .on("click", () => selectLobbyColor(c.hex));
      $pal.append($btn);
    });

    $("#cmpLobbyColorCustom").val(sel);
    $("#cmpLobbyColorReadout").text(sel.toUpperCase()).css("color", sel);
  }

  function selectLobbyColor(hex) {
    if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return;
    activeLobbyColor = hex.toLowerCase();
    renderLobbyColorChooser(activeLobbyCampaign);

    if (activeLobbyCampaign && activeLobbyCampaign.mySlot && activeLobbyCampaign.mySlot.inviteStatus === "JOINED") {
      $.ajax({
        url: "campaignApi.php",
        method: "POST",
        contentType: "application/json; charset=utf-8",
        data: JSON.stringify({
          action: "set_color",
          campaignId: activeLobbyCampaign.id,
          color: activeLobbyColor
        })
      }).done(() => openCampaignLobby(activeLobbyCampaign.id));
    }
  }

  function stopLobbyPoll() {
    if (lobbyPollTimer) {
      clearInterval(lobbyPollTimer);
      lobbyPollTimer = null;
    }
  }

  function startLobbyPoll(campaignId) {
    stopLobbyPoll();
    lobbyPollTimer = setInterval(() => {
      if ($("#campaignLobbyModal").is("[hidden]")) {
        stopLobbyPoll();
        return;
      }
      $.getJSON("campaignApi.php", { action: "details", id: campaignId })
        .done(camp => {
          if (camp && camp.status === "ACTIVE") {
            stopLobbyPoll();
            window.location.href = `campaignPlay.php?id=${camp.id}`;
          } else if (camp) {
            renderLobbyDetails(camp);
          }
        });
    }, 4000);
  }

  function loadCampaignLists() {
    $.getJSON("campaignApi.php", { action: "list" })
      .done(data => {
        renderCampaignLists(data);
      })
      .fail(xhr => {
        const msg = (xhr.responseJSON && xhr.responseJSON.error) ? xhr.responseJSON.error : "Could not load campaigns.";
        $("#cmpYourList").html(`<div class="cmp-empty"><strong>Database Notice</strong><span>${escapeHtml(msg)}</span></div>`);
      });
  }

  function renderCampaignLists(data) {
    const yourList = (data && Array.isArray(data.yourCampaigns)) ? data.yourCampaigns : [];
    const joinList = (data && Array.isArray(data.joinCampaigns)) ? data.joinCampaigns : [];
    const recentList = (data && Array.isArray(data.recentActivity)) ? data.recentActivity : [];

    $("#cmpYourCountBadge").text(`${yourList.length} Active`);
    const $your = $("#cmpYourList").empty();
    if (yourList.length === 0) {
      $your.append(`
        <div class="cmp-empty">
          <strong>No Active Campaigns</strong>
          <span>Campaigns you are playing in or managing as CM will appear here with a turn-ready indicator and a left-side Open button.</span>
        </div>
      `);
    } else {
      yourList.forEach(c => {
        const $item = $('<div class="cmp-item cmp-item--stacked"></div>');
        const $btn = $('<button type="button" class="cmp-item-btn"></button>')
          .text(c.status === "ACTIVE" ? "Play" : "Open")
          .on("click", () => {
            if (c.status === "ACTIVE") {
              window.location.href = `campaignPlay.php?id=${c.id}`;
            } else {
              openCampaignLobby(c.id);
            }
          });
        const $body = $('<div class="cmp-item-body"></div>');
        const $top = $('<div class="cmp-item-top"></div>');
        $top.append($('<span class="cmp-item-title"></span>').text(c.name));
        if (c.turnReady) {
          $top.append('<span class="cmp-turn-badge">Turn Ready</span>');
        } else if (c.dmPlayerId === state.userId) {
          $top.append('<span class="cmp-role-badge cmp-role-badge--dm">CM</span>');
        }
        const statusLabel = c.status === "SETUP" ? "Lobby" : `Turn ${c.currentTurn}`;
        $body.append($top, $('<div class="cmp-item-meta"></div>').text(`${statusLabel} · ${c.joinedCount}/${c.maxPlayers} Players · ${c.mapWidth}×${c.mapHeight}`));
        const $histBtn = $('<button type="button" class="cmp-item-btn cmp-item-btn--subtle" title="View campaign action history"></button>')
          .text("History")
          .on("click", () => openCampaignHistory(c.id));
        const $actions = $('<div class="cmp-item-actions"></div>').append($btn, $histBtn);
        $item.append($body, $actions);
        $your.append($item);
      });
    }

    $("#cmpJoinCountBadge").text(`${joinList.length} Open`);
    const $join = $("#cmpJoinList").empty();
    if (joinList.length === 0) {
      $join.append(`
        <div class="cmp-empty">
          <strong>No Open Campaigns</strong>
          <span>Campaigns with open slots or invitations sent to you will appear here so you can join.</span>
        </div>
      `);
    } else {
      joinList.forEach(c => {
        const $item = $('<div class="cmp-item"></div>');
        const isInvited = c.myInviteStatus === "INVITED";
        const $btn = $('<button type="button" class="cmp-item-btn"></button>')
          .text(isInvited ? "Accept" : "Join")
          .on("click", () => openCampaignLobby(c.id));
        const $body = $('<div class="cmp-item-body"></div>');
        const $top = $('<div class="cmp-item-top"></div>');
        $top.append($('<span class="cmp-item-title"></span>').text(c.name));
        if (isInvited) {
          $top.append('<span class="cmp-role-badge cmp-role-badge--reserved">Invited</span>');
        }
        $body.append($top, $('<div class="cmp-item-meta"></div>').text(`CM: ${c.dmName} · ${c.joinedCount}/${c.maxPlayers} Joined · ${c.mapWidth}×${c.mapHeight}`));
        $item.append($btn, $body);
        $join.append($item);
      });
    }

    const $recent = $("#cmpRecentList").empty();
    if (recentList.length === 0) {
      $recent.append(`
        <div class="cmp-empty">
          <strong>No Recent Activity</strong>
          <span>Campaigns with recent phase changes will appear here so any player can look in and see public campaign info.</span>
        </div>
      `);
    } else {
      recentList.forEach(a => {
        const $item = $('<div class="cmp-item"></div>');
        const $infoBtn = $('<button type="button" class="cmp-item-btn" title="View public campaign info"></button>')
          .text("Info")
          .on("click", () => openPublicCampaignInfo(a.campaignId));
        const $body = $('<div class="cmp-item-body"></div>');
        const $top = $('<div class="cmp-item-top"></div>');
        $top.append($('<span class="cmp-item-title"></span>').text(a.campaignName));
        if (a.phaseLabel || a.currentTurn) {
          const phaseText = a.currentTurn ? `T${a.currentTurn} · ${a.phaseLabel || ""}` : (a.phaseLabel || "Active");
          $top.append($('<span class="cmp-role-badge"></span>').text(phaseText.trim()));
        }
        const metaParts = [];
        if (a.message) metaParts.push(a.message);
        if (a.joinedCount != null && a.maxPlayers != null) {
          metaParts.push(`${a.joinedCount}/${a.maxPlayers} Players`);
        }
        $body.append(
          $top,
          $('<div class="cmp-item-meta"></div>').text(metaParts.join(" · "))
        );
        $item.append($infoBtn, $body);
        $recent.append($item);
      });
    }
  }

  function formatActivityTime(ts) {
    if (!ts) return "";
    try {
      return new Date(ts * 1000).toLocaleString();
    } catch (_) {
      return "";
    }
  }

  function renderCampaignHistoryModal(data) {
    $("#cmpHistoryTitle").text(`${data.campaignName || "Campaign"} — History`);
    const turnText = data.status === "SETUP"
      ? "Setup & Lobby"
      : `Turn ${data.currentTurn || 1} · ${data.phaseLabel || data.currentPhase || ""}`;
    $("#cmpHistoryMeta").text(turnText);

    const $list = $("#cmpHistoryList").empty();
    const items = Array.isArray(data.history) ? data.history : [];
    if (items.length === 0) {
      $list.append('<div class="cmp-empty"><strong>No History Yet</strong><span>Actions in this campaign will appear here.</span></div>');
      return;
    }
    items.forEach(item => {
      const $row = $('<div class="cmp-history-row"></div>');
      const $head = $('<div class="cmp-history-head"></div>');
      $head.append(
        $('<span class="cmp-history-tag"></span>').text(item.eventType || "EVENT"),
        $('<span class="cmp-history-time"></span>').text(formatActivityTime(item.createdAt))
      );
      $row.append($head, $('<div class="cmp-history-msg"></div>').text(item.message || ""));
      $list.append($row);
    });
  }

  function openCampaignHistory(campaignId) {
    $("#cmpHistoryTitle").text("Campaign History");
    $("#cmpHistoryMeta").text("Loading...");
    $("#cmpHistoryList").html('<div class="cmp-empty"><span>Loading campaign history...</span></div>');
    openModal("cmpHistoryModal");

    $.getJSON("campaignApi.php", { action: "history", id: campaignId })
      .done(data => renderCampaignHistoryModal(data))
      .fail(xhr => {
        const msg = (xhr.responseJSON && xhr.responseJSON.error) ? xhr.responseJSON.error : "Could not load campaign history.";
        $("#cmpHistoryMeta").text("");
        $("#cmpHistoryList").html(`<div class="cmp-empty"><strong>Unavailable</strong><span>${escapeHtml(msg)}</span></div>`);
      });
  }

  function formatRuleSetLabel(ruleSet) {
    const key = String(ruleSet || "").toLowerCase();
    if (!key || key === "bkam" || key === "fv_test_campaign") return "FV Test Campaign";
    return String(ruleSet);
  }

  function renderPublicCampaignInfoModal(data) {
    $("#cmpPublicInfoTitle").text(data.name || "Campaign Overview");
    const statusText = data.status === "SETUP"
      ? "Setup / Lobby"
      : `Turn ${data.currentTurn || 1} · ${data.phaseLabel || data.currentPhase || ""}`;
    const ruleLabel = formatRuleSetLabel(data.ruleSet);

    $("#cmpPublicInfoOverview").html(`
      <div class="cmp-lobby-kv"><span>Campaign Master</span><strong>${escapeHtml(data.dmName || "Unknown")}</strong></div>
      <div class="cmp-lobby-kv"><span>Current Phase</span><strong>${escapeHtml(statusText)}</strong></div>
      <div class="cmp-lobby-kv"><span>Rule Set</span><strong>${escapeHtml(ruleLabel)}</strong></div>
      <div class="cmp-lobby-kv"><span>Galaxy Map</span><strong>${escapeHtml(`${data.mapWidth || 0}×${data.mapHeight || 0} Sectors · ${data.systemCount || 0} Systems · ${data.jumpGateCount || 0} Gates`)}</strong></div>
    `);

    const players = Array.isArray(data.players) ? data.players : [];
    const joined = players.filter(p => p.inviteStatus === "JOINED");
    $("#cmpPublicPlayersCount").text(`${data.joinedCount != null ? data.joinedCount : joined.length} / ${data.maxPlayers || players.length}`);

    const $pList = $("#cmpPublicPlayersList").empty();
    if (joined.length === 0) {
      $pList.append('<div class="cmp-empty"><span>No players have joined yet.</span></div>');
    } else {
      joined.forEach(p => {
        const dotColor = p.color || "#6ad4ff";
        const roleTag = p.role === "CM" ? '<span class="cmp-role-badge cmp-role-badge--dm">CM</span>' : "";
        const $row = $('<div class="cmp-history-row cmp-public-player-row"></div>');
        $row.append(
          `<span class="cmp-color-swatch" style="background:${escapeHtml(dotColor)};"></span>`,
          $('<strong class="cmp-public-player-name"></strong>').text(p.username || `Slot ${p.slotNumber}`),
          $('<span class="cmp-item-meta" style="margin:0;"></span>').text(p.faction || "Faction TBD"),
          roleTag
        );
        $pList.append($row);
      });
    }

    const $eList = $("#cmpPublicPhaseList").empty();
    const events = Array.isArray(data.phaseEvents) ? data.phaseEvents : [];
    if (events.length === 0) {
      $eList.append('<div class="cmp-empty"><span>No phase changes recorded yet.</span></div>');
    } else {
      events.forEach(ev => {
        const $row = $('<div class="cmp-history-row"></div>');
        const $head = $('<div class="cmp-history-head"></div>');
        $head.append(
          $('<span class="cmp-history-tag"></span>').text(ev.eventType || "PHASE"),
          $('<span class="cmp-history-time"></span>').text(formatActivityTime(ev.createdAt))
        );
        $row.append($head, $('<div class="cmp-history-msg"></div>').text(ev.message || ""));
        $eList.append($row);
      });
    }
  }

  function openPublicCampaignInfo(campaignId) {
    $("#cmpPublicInfoTitle").text("Campaign Overview");
    $("#cmpPublicInfoOverview").empty();
    $("#cmpPublicPlayersList").html('<div class="cmp-empty"><span>Loading public campaign info...</span></div>');
    $("#cmpPublicPhaseList").empty();
    openModal("cmpPublicInfoModal");

    $.getJSON("campaignApi.php", { action: "public_info", id: campaignId })
      .done(data => renderPublicCampaignInfoModal(data))
      .fail(xhr => {
        const msg = (xhr.responseJSON && xhr.responseJSON.error) ? xhr.responseJSON.error : "Could not load campaign info.";
        $("#cmpPublicPlayersList").html(`<div class="cmp-empty"><strong>Unavailable</strong><span>${escapeHtml(msg)}</span></div>`);
      });
  }

  function showLobbyStatus(msg, isError) {
    $("#cmpLobbyStatus")
      .toggleClass("cmp-status-banner--error", !!isError)
      .text(msg)
      .removeAttr("hidden");
  }

  function renderLobbyStartingLocation(camp, chosenRace) {
    const cfg = camp.mapConfig;
    const systems = (cfg.systems || []).map(s => Object.assign({}, s));
    const gates = (cfg.jumpGates || []).map(g => Object.assign({}, g));

    // Determine which start zone slot belongs to the current viewer
    let targetSlotNum = camp.mySlot ? camp.mySlot.slotNumber : null;
    if (!targetSlotNum) {
      const openSlot = (camp.slots || []).find(sl => sl.inviteStatus === "OPEN");
      targetSlotNum = openSlot ? openSlot.slotNumber : 1;
    }

    let raceSystems = chosenRace ? systems.filter(s => s.ownerRace === chosenRace) : [];
    const startZones = cfg.startZones || [];
    const zone = startZones.find(z => z.slotNumber === targetSlotNum) || null;

    // If not yet populated in DB for this race, preview its 3-star blueprint in the allocated Start Zone
    if (chosenRace && raceSystems.length === 0 && zone) {
      const tpl = (cfg.raceTemplates && cfg.raceTemplates[chosenRace]) || buildDefaultRaceTemplate(chosenRace);
      let nextId = nextSystemId(systems);
      const addedIds = [];
      (tpl.systems || []).forEach(st => {
        const sid = nextId++;
        addedIds.push(sid);
        const sysObj = {
          id: sid,
          name: st.name,
          x: round1(Math.max(0.3, Math.min(cfg.width - 0.3, zone.x + (st.dx || 0)))),
          y: round1(Math.max(0.3, Math.min(cfg.height - 0.3, zone.y + (st.dy || 0)))),
          ownerRace: chosenRace,
          isHomeworld: !!st.isHomeworld,
          planets: st.planets || 3,
          habitablePlanets: st.habitablePlanets || 1,
          resources: st.resources || 5,
          asteroidBelts: st.asteroidBelts || 1,
          nebulae: st.nebulae || 0,
          moons: st.moons || 3
        };
        systems.push(sysObj);
        raceSystems.push(sysObj);
      });
      (tpl.gates || [[0, 1], [0, 2]]).forEach(g => {
        if (addedIds[g[0]] && addedIds[g[1]]) {
          gates.push({ from: addedIds[g[0]], to: addedIds[g[1]] });
        }
      });

      // Auto-connect the gateway star to the closest star in the player's home system cluster
      const gwTarget = (zone.gatewaySystemId && systems.find(s => s.id === zone.gatewaySystemId))
        || findClosestGalaxyStar({ systems: cfg.systems || [] }, zone.x, zone.y);
      if (gwTarget && raceSystems.length > 0) {
        let closestHomeStar = raceSystems[0];
        let bestDist = Infinity;
        raceSystems.forEach(rs => {
          const d = Math.hypot(rs.x - gwTarget.x, rs.y - gwTarget.y);
          if (d < bestDist) {
            bestDist = d;
            closestHomeStar = rs;
          }
        });
        addJumpGate(gates, closestHomeStar.id, gwTarget.id);
      }
    }

    const home = raceSystems.find(s => s.isHomeworld) || raceSystems[0] || null;
    const previewCfg = Object.assign({}, cfg, { systems, jumpGates: gates });

    const canvas = document.getElementById("cmpLobbyMapPreview");
    renderMapCanvas(canvas, previewCfg, {
      interactive: false,
      highlightRace: chosenRace || null,
      highlightSlot: targetSlotNum
    });

    const $box = $("#cmpLobbyStartBox");
    if (!chosenRace) {
      $box.html("<strong>No Race Selected</strong><div>Choose a race above to preview your starting location.</div>");
      return;
    }

    if (home) {
      const totalPlanets = raceSystems.reduce((sum, s) => sum + (s.planets || 0), 0);
      const totalHab = raceSystems.reduce((sum, s) => sum + (s.habitablePlanets || 0), 0);
      const totalRes = raceSystems.reduce((sum, s) => sum + (s.resources || 0), 0);
      $box.html(
        `<strong>Starting Location (Slot #${targetSlotNum}) — ${escapeHtml(chosenRace)}</strong>` +
        `<div>Homeworld: <b>${escapeHtml(home.name)}</b> at (${home.x}, ${home.y}) · ${raceSystems.length} star(s) in home system · ${totalHab} habitable / ${totalPlanets} planets · ${totalRes} resources</div>`
      );
    } else {
      $box.html(
        `<strong>Starting Location — ${escapeHtml(chosenRace)}</strong>` +
        `<div>Start Zone P${targetSlotNum} will auto-populate with your 3-star home system upon joining.</div>`
      );
    }
  }

  function renderLobbyDetails(camp) {
    activeLobbyCampaign = camp;
    $("#campaignLobbyTitle").text(camp.name);
    $("#cmpLobbyStatusBadge").text(camp.status);
    $("#cmpLobbyStatus").attr("hidden", true).empty();

    const cfg = camp.mapConfig;
    const ruleLabel = formatRuleSetLabel(camp.ruleSet);
    $("#cmpLobbyOverviewGrid").html(`
      <div class="cmp-lobby-kv"><span>Rule Set</span><strong>${escapeHtml(ruleLabel)}</strong></div>
      <div class="cmp-lobby-kv"><span>Campaign Master (CM)</span><strong>${escapeHtml(camp.dmName)}</strong></div>
      <div class="cmp-lobby-kv"><span>Map Size</span><strong>${cfg.width} × ${cfg.height} Sectors</strong></div>
      <div class="cmp-lobby-kv"><span>Galaxy Contents</span><strong>${cfg.systems.length} Systems · ${cfg.jumpGates.length} Gates · ${cfg.terrainFeatures.length} Terrain</strong></div>
      <div class="cmp-lobby-kv"><span>Resources / Habitable</span><strong>${escapeHtml(RESOURCE_LABELS[cfg.resourceAbundance] || cfg.resourceAbundance)} · ${cfg.habitableRate}%</strong></div>
      <div class="cmp-lobby-kv"><span>Accepted Races</span><strong>${camp.acceptedRaces.length} Factions</strong></div>
    `);

    $("#cmpLobbyMapMeta").text(`${cfg.width}×${cfg.height} Sectors`);
    $("#cmpLobbyMapSummary").text(formatMapSummary(cfg));

    const $raceSel = $("#cmpLobbyRaceSelect").empty();
    camp.acceptedRaces.forEach(r => {
      $raceSel.append($("<option></option>").val(r).text(r));
    });
    const initialRace = (camp.mySlot && camp.mySlot.faction)
      ? camp.mySlot.faction
      : (camp.acceptedRaces[0] || "");
    if (initialRace) $raceSel.val(initialRace);

    renderLobbyStartingLocation(camp, $raceSel.val() || "");

    if (!activeLobbyColor || (camp.mySlot && camp.mySlot.color)) {
      activeLobbyColor = pickDefaultLobbyColor(camp);
    }
    renderLobbyColorChooser(camp);

    const $slots = $("#cmpLobbySlotsList").empty();
    let joinedCount = 0;
    let readyCount = 0;
    camp.slots.forEach(sl => {
      if (sl.inviteStatus === "JOINED") {
        joinedCount++;
        if (sl.isReady) readyCount++;
      }
      const isDm = sl.role === "DM" || sl.role === "CM";
      const nameText = sl.username || (sl.inviteStatus === "OPEN" ? "Open Slot" : "Reserved");
      const raceText = sl.faction ? ` · ${sl.faction}` : "";
      const colorDot = sl.color
        ? `<span class="cmp-player-color-dot" style="background:${escapeHtml(sl.color)};" title="Empire Color: ${escapeHtml(sl.color)}"></span>`
        : "";
      const roleBadge = isDm
        ? '<span class="cmp-role-badge cmp-role-badge--dm">CM</span>'
        : (sl.inviteStatus === "JOINED"
          ? '<span class="cmp-role-badge cmp-role-badge--joined">Joined</span>'
          : (sl.inviteStatus === "INVITED"
            ? '<span class="cmp-role-badge cmp-role-badge--reserved">Invited</span>'
            : ""));
      const readyBadge = sl.inviteStatus === "JOINED"
        ? (sl.isReady
          ? '<span class="cmp-ready-badge cmp-ready-badge--yes">Ready</span>'
          : '<span class="cmp-ready-badge cmp-ready-badge--no">Not Ready</span>')
        : "";

      $slots.append(`
        <div class="cmp-slot-row ${isDm ? "cmp-slot-row--dm" : ""}">
          <div class="cmp-slot-left">
            <span class="cmp-slot-num">#${sl.slotNumber}</span>
            ${colorDot}
            <span class="${sl.username ? "cmp-slot-name" : "cmp-slot-open-label"}">${escapeHtml(nameText)}${escapeHtml(raceText)}</span>
            ${roleBadge}
          </div>
          ${readyBadge}
        </div>
      `);
    });
    $("#cmpLobbyReadyCount").text(`${readyCount} / ${joinedCount} Ready`);

    const isDm = camp.dmPlayerId === state.userId;
    if (isDm) {
      $("#btnLobbyCancelCampaign").removeAttr("hidden");
    } else {
      $("#btnLobbyCancelCampaign").attr("hidden", true);
    }

    const isJoined = camp.mySlot && camp.mySlot.inviteStatus === "JOINED";
    if (isJoined) {
      $("#btnLobbyJoin").attr("hidden", true);
      const isReady = !!camp.mySlot.isReady;
      $("#btnLobbyReady")
        .removeAttr("hidden")
        .toggleClass("cmp-btn--create", isReady)
        .text(isReady ? "Ready ✓ (Click to Unready)" : "Ready to Start");
    } else {
      $("#btnLobbyJoin").removeAttr("hidden");
      $("#btnLobbyReady").attr("hidden", true);
    }
  }

  function openCampaignLobby(campaignId) {
    $.getJSON("campaignApi.php", { action: "details", id: campaignId })
      .done(camp => {
        if (camp && camp.status === "ACTIVE") {
          stopLobbyPoll();
          window.location.href = `campaignPlay.php?id=${camp.id}`;
          return;
        }
        renderLobbyDetails(camp);
        openModal("campaignLobbyModal");
        startLobbyPoll(campaignId);
      })
      .fail(xhr => {
        const msg = (xhr.responseJSON && xhr.responseJSON.error) ? xhr.responseJSON.error : "Could not load campaign details.";
        alert(msg);
      });
  }

  $(function () {
    const body = document.body;
    state.userId = parseInt(body.dataset.userid || "0", 10);
    state.username = body.dataset.username || "Commander";
    state.defaultCampaignName = body.dataset.defaultCampaignName || `${state.username}'s Campaign`;

    loadCampaignLists();

    $("#btnNewCampaign").on("click", openCampaignSetupModal);
    $("#btnOpenMapSetup").on("click", openMapSetupModal);
    $("#btnOpenEconomySetup").on("click", openEconomySetupModal);

    $("#campaignEconomyModal").on("input change", "input[type='number']", function () {
      readEconomyDraftFromInputs();
      renderEconomyModeler();
    });

    $("#cmpEconModelSdfMode").on("change", function () {
      state.econModelSdfMode = $(this).val() || "border";
      renderEconomyModeler();
    });

    $("#btnResetEconomyDefaults").on("click", function () {
      state.draftEconomyRules = cloneDefaultEconomyRules();
      state.draftPlanetQualities = cloneDefaultPlanetQualities();
      syncEconomyInputsFromDraft();
      renderEconomyModeler();
    });

    $("#btnSaveEconomySetup").on("click", function () {
      readEconomyDraftFromInputs();
      state.economyRules = Object.assign({}, state.draftEconomyRules);
      state.planetQualities = {};
      Object.keys(state.draftPlanetQualities).forEach(k => {
        state.planetQualities[k] = Object.assign({}, state.draftPlanetQualities[k]);
      });
      state.draftEconomyRules = null;
      state.draftPlanetQualities = null;
      updateSetupEconomySummary();
      closeModal("campaignEconomyModal");
    });

    $("#btnExportCampaignSettings").on("click", function () {
      const name = ($("#cmpNameInput").val() || "").trim() || "campaign";
      const payload = {
        format: "fieryvoid-campaign-settings",
        version: 1,
        exportedAt: new Date().toISOString(),
        name,
        ruleSet: state.ruleSet,
        playerCount: state.playerCount,
        reservedSlots: state.reservedSlots,
        acceptedRaces: Array.from(state.selectedFactions),
        economyRules: Object.assign({}, state.economyRules),
        planetQualities: state.planetQualities,
        mapConfig: state.mapConfig
      };
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "campaign";
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `fv-campaign-settings-${slug}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showSetupStatus(`Exported all campaign settings to fv-campaign-settings-${slug}.json.`, false);
    });

    $("#btnImportCampaignSettings").on("click", function () {
      $("#cmpImportSettingsFile").val("").trigger("click");
    });

    $("#cmpImportSettingsFile").on("change", function () {
      const file = this.files && this.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        try {
          const parsed = JSON.parse(String(reader.result || "{}"));
          if (!parsed || typeof parsed !== "object") throw new Error("Invalid JSON file.");
          if (typeof parsed.name === "string" && parsed.name.trim()) {
            $("#cmpNameInput").val(parsed.name.trim());
          }
          if (typeof parsed.ruleSet === "string" && parsed.ruleSet.trim()) {
            state.ruleSet = parsed.ruleSet.trim();
            $("#cmpRuleSet").val(state.ruleSet);
          }
          if (typeof parsed.playerCount === "number" && parsed.playerCount >= 2) {
            state.playerCount = Math.max(2, Math.min(12, Math.round(parsed.playerCount)));
            $("#cmpPlayerCount").val(state.playerCount);
          }
          if (Array.isArray(parsed.reservedSlots)) {
            state.reservedSlots = parsed.reservedSlots;
          }
          if (Array.isArray(parsed.acceptedRaces)) {
            state.selectedFactions = new Set(parsed.acceptedRaces);
            if (typeof renderRacesList === "function") renderRacesList();
          }
          if (parsed.economyRules && typeof parsed.economyRules === "object") {
            state.economyRules = Object.assign(cloneDefaultEconomyRules(), parsed.economyRules);
          }
          if (parsed.planetQualities && typeof parsed.planetQualities === "object") {
            state.planetQualities = Object.assign(cloneDefaultPlanetQualities(), parsed.planetQualities);
          }
          if (parsed.mapConfig && typeof parsed.mapConfig === "object") {
            state.mapConfig = parsed.mapConfig;
          }
          if (typeof updateSetupEconomySummary === "function") updateSetupEconomySummary();
          if (typeof renderSetupMapPreview === "function") renderSetupMapPreview();
          showSetupStatus(`Imported campaign settings from ${file.name}.`, false);
        } catch (err) {
          showSetupStatus(`Could not import settings: ${err.message || err}`, true);
        }
      };
      reader.readAsText(file);
    });

    $(document).on("click", "[data-close-modal]", function () {
      closeModal($(this).attr("data-close-modal"));
    });

    $(document).on("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (!$("#campaignEconomyModal").is("[hidden]")) {
        closeModal("campaignEconomyModal");
      } else if (!$("#campaignMapModal").is("[hidden]")) {
        closeModal("campaignMapModal");
      } else if (!$("#campaignSetupModal").is("[hidden]")) {
        closeModal("campaignSetupModal");
      } else if (!$("#campaignLobbyModal").is("[hidden]")) {
        closeModal("campaignLobbyModal");
      } else if (!$("#cmpHistoryModal").is("[hidden]")) {
        closeModal("cmpHistoryModal");
      } else if (!$("#cmpPublicInfoModal").is("[hidden]")) {
        closeModal("cmpPublicInfoModal");
      }
    });

    $("#cmpRuleSet").on("change", function () {
      state.ruleSet = $(this).val() || "fv_test_campaign";
    });

    $("#cmpPlayerCountInput").on("input change", function () {
      state.playerCount = clampInt($(this).val(), 2, 16, 4);
      syncStartZones(state.mapConfig, state.playerCount);
      updateSetupMapPreview();
      renderPlayerSlots();
    });

    $(document).on("click", "[data-clear-slot]", function () {
      const idx = parseInt($(this).attr("data-clear-slot"), 10);
      if (!Number.isNaN(idx) && idx >= 0 && idx < state.reservedSlots.length) {
        state.reservedSlots[idx] = null;
        renderPlayerSlots();
      }
    });

    $(document).on("input", ".cmp-invite-input", function () {
      handleInviteInput($(this));
    });

    $(document).on("click", function (e) {
      if (!$(e.target).closest(".cmp-invite-wrap").length) {
        $(".cmp-invite-results").attr("hidden", true);
      }
    });

    // Accepted races
    $("#cmpRaceSearch").on("input", renderRacesList);

    $("#cmpShowCustomRaces").on("change", function () {
      if (!this.checked) {
        state.factions.forEach(f => {
          if (f.isCustom) state.selectedFactions.delete(f.name);
        });
      }
      renderRacesList();
    });

    $(".cmp-tier-checkbox").on("change", function () {
      const tier = $(this).attr("data-tier");
      if (!this.checked) {
        state.factions.forEach(f => {
          if (!f.isCustom && f.tier === tier) state.selectedFactions.delete(f.name);
        });
      } else {
        state.factions.forEach(f => {
          if (!f.isCustom && f.tier === tier && isFactionAllowedByFilters(f)) {
            state.selectedFactions.add(f.name);
          }
        });
      }
      renderRacesList();
    });

    $("#btnRacesAll").on("click", function () {
      getVisibleFactions().forEach(f => state.selectedFactions.add(f.name));
      renderRacesList();
    });
    $("#btnRacesNone").on("click", function () {
      getVisibleFactions().forEach(f => state.selectedFactions.delete(f.name));
      renderRacesList();
    });

    // Planet Local Area Preview controls
    $("#btnAddMoonToPlanet").on("click", function () {
      const active = getActivePlanet();
      if (!active) return;
      const { sys, planet } = active;
      const moons = ensurePlanetMoonList(planet);
      const r = 2.4 + moons.length * 0.9;
      const ang = Math.random() * Math.PI * 2;
      moons.push({
        name: `${planet.name} ${String.fromCharCode(97 + (moons.length % 26))}`,
        type: "Barren",
        habitable: false,
        resources: 1,
        x: round1(Math.cos(ang) * r),
        y: round1(Math.sin(ang) * r)
      });
      planet.moons = moons.length;
      state.selectedMoonIndex = moons.length - 1;
      syncSystemTotalsFromBodies(sys);
      renderPlanetBodies(sys);
      renderSystemObjInspector();
      renderPlanetMoonsList();
      renderPlanetCanvas();
    });

    const planetCanvas = document.getElementById("cmpPlanetCanvas");
    if (planetCanvas) {
      function planetEventToCoords(e) {
        const rect = planetCanvas.getBoundingClientRect();
        const px = (e.clientX - rect.left) * (planetCanvas.width / rect.width);
        const py = (e.clientY - rect.top) * (planetCanvas.height / rect.height);
        const view = state.views.planet;
        const cx = planetCanvas.width / 2 + view.panX;
        const cy = planetCanvas.height / 2 + view.panY;
        const unitPx = (Math.min(planetCanvas.width, planetCanvas.height) / 20) * view.zoom;
        return {
          px,
          py,
          cx,
          cy,
          unitPx,
          mx: round1(Math.max(-9, Math.min(9, (px - cx) / unitPx))),
          my: round1(Math.max(-9, Math.min(9, (py - cy) / unitPx)))
        };
      }

      planetCanvas.addEventListener("mousedown", function (e) {
        if (e.button !== 0) return;
        const active = getActivePlanet();
        if (!active) return;
        const moons = ensurePlanetMoonList(active.planet);
        const coords = planetEventToCoords(e);
        for (let i = moons.length - 1; i >= 0; i--) {
          const m = moons[i];
          const mx = coords.cx + (m.x || 0) * coords.unitPx;
          const my = coords.cy + (m.y || 0) * coords.unitPx;
          if (Math.hypot(coords.px - mx, coords.py - my) <= 13) {
            state.selectedMoonIndex = i;
            state.draggingMoonIndex = i;
            renderPlanetMoonsList();
            renderPlanetCanvas();
            return;
          }
        }
        state.selectedMoonIndex = null;
        renderPlanetMoonsList();
        renderPlanetCanvas();
      });

      window.addEventListener("mousemove", function (e) {
        if (state.draggingMoonIndex === null) return;
        const active = getActivePlanet();
        if (!active) return;
        const m = ensurePlanetMoonList(active.planet)[state.draggingMoonIndex];
        if (!m) return;
        const coords = planetEventToCoords(e);
        m.x = coords.mx;
        m.y = coords.my;
        renderPlanetCanvas();
      });

      window.addEventListener("mouseup", function () {
        state.draggingMoonIndex = null;
      });
    }

    // System Editor View controls
    $(".cmp-sys-tool-btn").on("click", function () {
      setSysTool($(this).attr("data-sys-tool"));
    });

    $("#btnAutoArrangeSystem").on("click", function () {
      const sys = getActiveEditorSystem();
      if (!sys) return;
      const bodies = ensurePlanetBodies(sys);
      let orbitIdx = 0;
      bodies.forEach((b, i) => {
        if ((b.category || "planet") === "jump_gate") {
          const ang = (i * 1.9) % (Math.PI * 2);
          b.x = round1(Math.cos(ang) * 8.2);
          b.y = round1(Math.sin(ang) * 8.2);
        } else {
          const r = 2.0 + orbitIdx * 1.25;
          const ang = (orbitIdx * 2.15) % (Math.PI * 2);
          b.x = round1(Math.cos(ang) * r);
          b.y = round1(Math.sin(ang) * r);
          orbitIdx++;
        }
      });
      renderSystemObjInspector();
      renderSystemCanvas();
    });

    $("#btnSysObjDelete").on("click", function () {
      const sys = getActiveEditorSystem();
      if (!sys || state.selectedBodyIndex === null) return;
      sys.planetBodies.splice(state.selectedBodyIndex, 1);
      state.selectedBodyIndex = sys.planetBodies.length > 0 ? 0 : null;
      syncSystemTotalsFromBodies(sys);
      renderPlanetBodies(sys);
      renderSystemObjList();
      renderSystemObjInspector();
      renderSystemCanvas();
      updateMapEditorCanvas();
    });

    $("#cmpObjName, #cmpObjCategory, #cmpObjSubtype, #cmpObjX, #cmpObjY, #cmpObjRes, #cmpObjMoons, #cmpObjHabitable, #cmpObjGateTarget")
      .on("input change", function () {
        const sys = getActiveEditorSystem();
        if (!sys || state.selectedBodyIndex === null) return;
        const b = sys.planetBodies[state.selectedBodyIndex];
        if (!b) return;

        b.name = $("#cmpObjName").val();
        b.category = $("#cmpObjCategory").val() || "planet";
        b.type = $("#cmpObjSubtype").val() || "Barren";
        b.x = round1(clampFloat($("#cmpObjX").val(), -10, 10, b.x || 0));
        b.y = round1(clampFloat($("#cmpObjY").val(), -10, 10, b.y || 0));
        b.resources = clampInt($("#cmpObjRes").val(), 0, 10, 0);
        b.moons = clampInt($("#cmpObjMoons").val(), 0, 10, 0);
        b.habitable = $("#cmpObjHabitable").is(":checked");

        if (b.category === "jump_gate") {
          const targetId = parseInt($("#cmpObjGateTarget").val(), 10);
          b.linkedSystemId = Number.isNaN(targetId) ? null : targetId;
          if (b.linkedSystemId) {
            addJumpGate(state.draftMapConfig.jumpGates, sys.id, b.linkedSystemId);
          }
        }

        syncSystemTotalsFromBodies(sys);
        renderPlanetBodies(sys);
        renderSystemObjList();
        renderSystemObjInspector();
        renderSystemCanvas();
        updateMapEditorCanvas();
      });

    // Interactive Star System Canvas mouse events
    const sysCanvas = document.getElementById("cmpSystemCanvas");
    if (sysCanvas) {
      function sysEventToCoords(e) {
        const rect = sysCanvas.getBoundingClientRect();
        const px = (e.clientX - rect.left) * (sysCanvas.width / rect.width);
        const py = (e.clientY - rect.top) * (sysCanvas.height / rect.height);
        const view = state.views.system;
        const cx = sysCanvas.width / 2 + view.panX;
        const cy = sysCanvas.height / 2 + view.panY;
        const unitPx = (Math.min(sysCanvas.width, sysCanvas.height) / 21) * view.zoom;
        return {
          px,
          py,
          cx,
          cy,
          unitPx,
          sx: round1(Math.max(-9.8, Math.min(9.8, (px - cx) / unitPx))),
          sy: round1(Math.max(-9.8, Math.min(9.8, (py - cy) / unitPx)))
        };
      }

      function findHitBody(sys, coords) {
        const bodies = ensurePlanetBodies(sys);
        for (let i = bodies.length - 1; i >= 0; i--) {
          const b = bodies[i];
          if (b.category === "asteroid_belt") {
            const beltR = Math.max(1.2, Math.hypot(b.x || 3, b.y || 0)) * coords.unitPx;
            const clickR = Math.hypot(coords.px - coords.cx, coords.py - coords.cy);
            if (Math.abs(clickR - beltR) <= 10) return i;
          } else {
            const bx = coords.cx + (b.x || 0) * coords.unitPx;
            const by = coords.cy + (b.y || 0) * coords.unitPx;
            if (Math.hypot(coords.px - bx, coords.py - by) <= 14) return i;
          }
        }
        return -1;
      }

      sysCanvas.addEventListener("mousedown", function (e) {
        if (e.button !== 0) return;
        const sys = getActiveEditorSystem();
        if (!sys) return;
        const coords = sysEventToCoords(e);
        const hitIdx = findHitBody(sys, coords);

        if (state.sysTool === "select") {
          if (hitIdx >= 0) {
            state.selectedBodyIndex = hitIdx;
            state.draggingBodyIndex = hitIdx;
            state.sysDragMoved = false;
            renderSystemObjList();
            renderSystemObjInspector();
            renderSystemCanvas();
          } else {
            state.selectedBodyIndex = null;
            renderSystemObjList();
            renderSystemObjInspector();
            renderSystemCanvas();
          }
        } else if (state.sysTool === "delete") {
          if (hitIdx >= 0) {
            sys.planetBodies.splice(hitIdx, 1);
            state.selectedBodyIndex = sys.planetBodies.length > 0 ? 0 : null;
            syncSystemTotalsFromBodies(sys);
            renderPlanetBodies(sys);
            renderSystemObjList();
            renderSystemObjInspector();
            renderSystemCanvas();
            updateMapEditorCanvas();
          }
        } else {
          // Add body at clicked coordinates (enforce single Jump Gate per system: reposition existing gate if one exists)
          const cat = state.sysTool;
          if (cat === "jump_gate") {
            const existingGateIdx = sys.planetBodies.findIndex(b => (b.category || "planet") === "jump_gate");
            if (existingGateIdx !== -1) {
              sys.planetBodies[existingGateIdx].x = coords.sx;
              sys.planetBodies[existingGateIdx].y = coords.sy;
              state.selectedBodyIndex = existingGateIdx;
              syncSystemTotalsFromBodies(sys);
              renderPlanetBodies(sys);
              renderSystemObjList();
              renderSystemObjInspector();
              renderSystemCanvas();
              updateMapEditorCanvas();
              return;
            }
          }
          const idx = sys.planetBodies.length + 1;
          const label = BODY_CATEGORY_LABELS[cat] || "Body";
          sys.planetBodies.push({
            category: cat,
            name: cat === "jump_gate" ? `${sys.name} Jump Gate` : `${sys.name} ${label} ${idx}`,
            type: cat === "planet" ? "Barren" : "Mining",
            habitable: false,
            resources: cat === "asteroid_belt" ? 3 : 2,
            moons: cat === "planet" ? 1 : 0,
            x: coords.sx,
            y: coords.sy,
            linkedSystemId: null
          });
          state.selectedBodyIndex = sys.planetBodies.length - 1;
          syncSystemTotalsFromBodies(sys);
          renderPlanetBodies(sys);
          renderSystemObjList();
          renderSystemObjInspector();
          renderSystemCanvas();
          updateMapEditorCanvas();
        }
      });

      window.addEventListener("mousemove", function (e) {
        if (state.draggingBodyIndex === null) return;
        const sys = getActiveEditorSystem();
        if (!sys) return;
        const b = sys.planetBodies[state.draggingBodyIndex];
        if (!b) return;
        const coords = sysEventToCoords(e);
        b.x = coords.sx;
        b.y = coords.sy;
        state.sysDragMoved = true;
        renderSystemObjInspector();
        renderSystemCanvas();
      });

      window.addEventListener("mouseup", function () {
        state.draggingBodyIndex = null;
        state.sysDragMoved = false;
      });
    }

    // Prevent buttons inside collapsible <summary> headers from toggling <details>
    $(document).on("click", ".cmp-collapse-head button", function (e) {
      e.preventDefault();
    });

    // Center View switcher (Galaxy / System / Planet / Top to Bottom)
    $(document).on("click", "[data-center-view]", function () {
      setCenterView($(this).attr("data-center-view"));
    });

    // Zoom & Pan controls for Galaxy, System, and Planet views
    $(document).on("click", "[data-zoom-view]", function () {
      const viewName = $(this).attr("data-zoom-view");
      const delta = parseFloat($(this).attr("data-zoom-delta")) || 0;
      adjustViewZoom(viewName, delta);
    });

    $(document).on("click", "[data-zoom-reset]", function () {
      resetViewZoom($(this).attr("data-zoom-reset"));
    });

    bindCanvasZoomAndPan(document.getElementById("cmpMapSetupPreview"), "galaxy");
    bindCanvasZoomAndPan(document.getElementById("cmpSystemCanvas"), "system");
    bindCanvasZoomAndPan(document.getElementById("cmpPlanetCanvas"), "planet");

    window.addEventListener("mousemove", function (e) {
      if (!state.panningView || !state.panStartMouse || !state.panStartOffset) return;
      const v = state.views[state.panningView];
      v.panX = state.panStartOffset.x + (e.clientX - state.panStartMouse.x);
      v.panY = state.panStartOffset.y + (e.clientY - state.panStartMouse.y);
      redrawView(state.panningView);
    });

    window.addEventListener("mouseup", function () {
      state.panningView = null;
      state.panStartMouse = null;
      state.panStartOffset = null;
    });

    // Map Editor Tabs & Subtabs
    $(".cmp-tab").on("click", function () {
      switchMapTab($(this).attr("data-map-tab"));
    });

    $(".cmp-subtab").on("click", function () {
      switchUniverseSubtab($(this).attr("data-universe-subtab"));
    });

    $(".cmp-tool-btn").on("click", function () {
      state.hoverPlaceGrid = null;
      setMapTool($(this).attr("data-map-tool"));
      updateMapEditorCanvas();
    });

    $("#btnToggleMapBeacons").on("click", function () {
      state.showAllBeacons = !state.showAllBeacons;
      $(this).toggleClass("cmp-mini-btn--accent is-active", state.showAllBeacons);
      updateMapEditorCanvas();
    });

    $("#btnToggleMapFullscreen").on("click", function () {
      setMapFullscreen(!state.mapFullscreen);
    });

    $("#btnToggleMapPanels").on("click", function () {
      setMapPanelsHidden(!state.mapPanelsHidden);
    });

    window.addEventListener("resize", function () {
      if (state.mapFullscreen && state.draftMapConfig) {
        syncMapEditorCanvasSize();
        updateMapEditorCanvas();
      }
    });

    $(document).on("keydown", function (e) {
      if (e.key === "Escape" && state.mapFullscreen) {
        e.preventDefault();
        setMapFullscreen(false);
      }
    });

    const previewWrap = document.getElementById("cmpSetupMapPreviewWrap");
    if (previewWrap && typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => updateSetupMapPreview());
      ro.observe(previewWrap);
    }

    $("#btnAutoConnectGates").on("click", function () {
      if (!state.draftMapConfig) return;
      state.draftMapConfig.jumpGates = [];
      buildJumpGateCorridors(state.draftMapConfig.systems, state.draftMapConfig.jumpGates, state.draftMapConfig);
      renderSystemInspector();
      renderStartConnectionsList();
      updateMapEditorCanvas();
    });

    $("#btnExportMapZip").on("click", exportMapZip);
    $("#btnImportMapZip").on("click", () => $("#cmpImportZipInput").trigger("click"));
    $("#cmpImportZipInput").on("change", function () {
      if (this.files && this.files[0]) {
        importMapZip(this.files[0]);
      }
      this.value = "";
    });

    // Generator controls
    $("[data-map-preset]").on("click", function () {
      if (!state.draftMapConfig) return;
      const preset = MAP_PRESETS[$(this).attr("data-map-preset")];
      if (!preset) return;
      Object.assign(state.draftMapConfig, preset);
      generateSystemsForConfig(state.draftMapConfig);
      state.selectedSystemId = state.draftMapConfig.systems[0] ? state.draftMapConfig.systems[0].id : null;
      syncMapControlsFromDraft();
      renderSystemInspector();
      renderHomeworldsList();
    });

    $("#cmpMapWidth").on("input change", function () {
      if (!state.draftMapConfig) return;
      state.draftMapConfig.width = clampInt($(this).val(), 6, 100, 12);
      updateMapEditorCanvas();
    });

    $("#cmpMapHeight").on("input change", function () {
      if (!state.draftMapConfig) return;
      state.draftMapConfig.height = clampInt($(this).val(), 4, 100, 8);
      updateMapEditorCanvas();
    });

    $("#cmpStarSystems").on("input change", function () {
      if (!state.draftMapConfig) return;
      state.draftMapConfig.starSystems = clampInt($(this).val(), 4, 400, 18);
      $("#cmpStarSystemsVal").text(state.draftMapConfig.starSystems);
    });

    $("#cmpHabitableRate").on("input change", function () {
      if (!state.draftMapConfig) return;
      state.draftMapConfig.habitableRate = clampInt($(this).val(), 0, 100, 40);
      $("#cmpHabitableRateVal").text(`${state.draftMapConfig.habitableRate}%`);
    });

    $("#cmpResourceAbundance").on("change", function () {
      if (!state.draftMapConfig) return;
      state.draftMapConfig.resourceAbundance = $(this).val() || "standard";
    });

    $("#cmpGalaxyLayout").on("change", function () {
      if (!state.draftMapConfig) return;
      state.draftMapConfig.galaxyLayout = $(this).val() || "clusters";
    });

    $("#cmpRegionCount").on("input change", function () {
      if (!state.draftMapConfig) return;
      state.draftMapConfig.regionCount = clampInt($(this).val(), 2, 8, 4);
      $("#cmpRegionCountVal").text(state.draftMapConfig.regionCount);
    });

    $("#cmpMinStarSpacing").on("input change", function () {
      if (!state.draftMapConfig) return;
      const val = Math.max(0.3, Math.min(2.0, parseFloat($(this).val()) || 0.8));
      state.draftMapConfig.minStarSpacing = Math.round(val * 10) / 10;
      $("#cmpMinStarSpacingVal").text(`${state.draftMapConfig.minStarSpacing.toFixed(1)}u`);
    });

    $("#cmpStartZoneDiameter").on("input change", function () {
      if (!state.draftMapConfig) return;
      const val = Math.max(1.5, Math.min(5.0, parseFloat($(this).val()) || 2.5));
      state.draftMapConfig.startZoneDiameter = Math.round(val * 10) / 10;
      $("#cmpStartZoneDiameterVal").text(`${state.draftMapConfig.startZoneDiameter.toFixed(1)}u`);
      const nextRad = getStartZoneRadius(state.draftMapConfig);
      (state.draftMapConfig.startZones || []).forEach(z => { z.radius = nextRad; });
      relocateStarsOutsideStartZones(state.draftMapConfig);
      renderStartConnectionsList();
      updateMapEditorCanvas();
    });

    $("#cmpJumpGateCorridors").on("input change", function () {
      if (!state.draftMapConfig) return;
      state.draftMapConfig.jumpGateCorridors = clampInt($(this).val(), 1, 4, 1);
      $("#cmpJumpGateCorridorsVal").text(state.draftMapConfig.jumpGateCorridors);
      state.draftMapConfig.jumpGates = [];
      buildJumpGateCorridors(state.draftMapConfig.systems, state.draftMapConfig.jumpGates, state.draftMapConfig);
      renderStartConnectionsList();
      updateMapEditorCanvas();
    });

    $("#cmpGateDensity").on("input change", function () {
      if (!state.draftMapConfig) return;
      const val = Math.max(1.5, Math.min(4.5, parseFloat($(this).val()) || 2.5));
      state.draftMapConfig.gateDensity = Math.round(val * 10) / 10;
      $("#cmpGateDensityVal").text(state.draftMapConfig.gateDensity.toFixed(1));
    });

    $("#cmpBottleneckLevel").on("change", function () {
      if (!state.draftMapConfig) return;
      state.draftMapConfig.bottleneckLevel = $(this).val() || "moderate";
    });

    $("#btnRegenerateMapSeed").on("click", function () {
      if (!state.draftMapConfig) return;
      state.draftMapConfig.seed = Math.floor(Math.random() * 9000000) + 100000;
      syncStartZones(state.draftMapConfig, state.playerCount);
      generateSystemsForConfig(state.draftMapConfig);
      state.selectedSystemId = state.draftMapConfig.systems[0] ? state.draftMapConfig.systems[0].id : null;
      renderSystemInspector();
      renderHomeworldsList();
      renderStartConnectionsList();
      updateMapEditorCanvas();
    });

    // System Inspector field bindings
    $("#cmpSysName, #cmpSysX, #cmpSysY, #cmpSysPlanets, #cmpSysHabitable, #cmpSysResources, #cmpSysMoons, #cmpSysBelts, #cmpSysNebulae, #cmpSysOwnerRace, #cmpSysIsHomeworld")
      .on("input change", function () {
        if (!state.draftMapConfig) return;
        const sys = state.draftMapConfig.systems.find(s => s.id === state.selectedSystemId);
        if (!sys) return;

        sys.name = $("#cmpSysName").val();
        sys.x = round1(clampFloat($("#cmpSysX").val(), 0.1, state.draftMapConfig.width - 0.1, sys.x));
        sys.y = round1(clampFloat($("#cmpSysY").val(), 0.1, state.draftMapConfig.height - 0.1, sys.y));
        sys.planets = clampInt($("#cmpSysPlanets").val(), 0, 12, sys.planets);
        sys.habitablePlanets = clampInt($("#cmpSysHabitable").val(), 0, sys.planets, sys.habitablePlanets);
        sys.resources = clampInt($("#cmpSysResources").val(), 0, 10, sys.resources);
        sys.moons = clampInt($("#cmpSysMoons").val(), 0, 20, sys.moons);
        sys.asteroidBelts = clampInt($("#cmpSysBelts").val(), 0, 5, sys.asteroidBelts);
        sys.nebulae = clampInt($("#cmpSysNebulae").val(), 0, 3, sys.nebulae);
        sys.ownerRace = $("#cmpSysOwnerRace").val() || "";
        sys.isHomeworld = $("#cmpSysIsHomeworld").is(":checked");

        renderHomeworldsList();
        updateMapEditorCanvas();
      });

    $(document).on("click", "[data-remove-gate]", function () {
      if (!state.draftMapConfig || !state.selectedSystemId) return;
      const otherId = parseInt($(this).attr("data-remove-gate"), 10);
      toggleJumpGate(state.draftMapConfig.jumpGates, state.selectedSystemId, otherId);
      renderSystemInspector();
      updateMapEditorCanvas();
    });

    // Homeworlds & Clusters
    $("#cmpHwRaceSelect").on("change", renderRaceBlueprintEditor);
    $("#btnAddHomeworldOnly").on("click", addHomeworldOnly);
    $("#btnGenerateRaceCluster").on("click", generateRaceCluster);
    $("#btnBatchGenerateClusters").on("click", batchGenerateAllRaceClusters);

    $("#cmpFbName, #cmpFbCount, #cmpFbPlanets, #cmpFbHabRate, #cmpFbRes").on("input change", function () {
      if (!state.draftMapConfig) return;
      state.draftMapConfig.fallbackTemplate = {
        name: $("#cmpFbName").val() || "Frontier Sector",
        count: clampInt($("#cmpFbCount").val(), 1, 10, 3),
        planetsPerSys: clampInt($("#cmpFbPlanets").val(), 1, 8, 3),
        habRate: clampInt($("#cmpFbHabRate").val(), 0, 100, 25),
        resources: clampInt($("#cmpFbRes").val(), 0, 10, 4)
      };
      if (state.mapPreviewMode !== "racial") {
        updateMapEditorCanvas();
      }
    });

    $("#cmpMapPreviewMode").on("change", function () {
      state.mapPreviewMode = $(this).val() || "racial";
      if (state.mapPreviewMode === "simulate" && state.draftMapConfig) {
        const homes = state.draftMapConfig.systems.filter(s => s.isHomeworld && s.ownerRace);
        if (state.simulatedActiveRaces.size === 0 && homes.length > 0) {
          homes.slice(0, Math.min(2, homes.length)).forEach(h => state.simulatedActiveRaces.add(h.ownerRace));
        }
      }
      updateMapEditorCanvas();
    });

    $("#btnAssignSelectedHome").on("click", function () {
      const cfg = state.draftMapConfig;
      const race = $("#cmpHwRaceSelect").val();
      const sys = cfg && cfg.systems.find(s => s.id === state.selectedSystemId);
      if (!sys || !race) {
        showMapStatus("Select both a star system on the map and a race.", true);
        return;
      }
      cfg.systems.forEach(s => {
        if (s.ownerRace === race && s.isHomeworld) s.isHomeworld = false;
      });
      sys.ownerRace = race;
      sys.isHomeworld = true;
      if (sys.habitablePlanets < 1) sys.habitablePlanets = 1;
      clearMapStatus();
      renderHomeworldsList();
      renderSystemInspector();
      updateMapEditorCanvas();
    });

    $(document).on("click", "[data-focus-system]", function () {
      state.selectedSystemId = parseInt($(this).attr("data-focus-system"), 10);
      state.selectedSystemIds = new Set([state.selectedSystemId]);
      switchMapTab("universe");
      switchUniverseSubtab("homesystems");
      renderSystemInspector();
      updateMapEditorCanvas();
    });

    // Add Planet Body to selected system
    $("#btnAddPlanetBody").on("click", function () {
      if (!state.draftMapConfig) return;
      const sys = state.draftMapConfig.systems.find(s => s.id === state.selectedSystemId);
      if (!sys) return;
      const bodies = ensurePlanetBodies(sys);
      const roman = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
      const idx = bodies.length;
      bodies.push({
        name: `${sys.name} ${roman[idx] || (idx + 1)}`,
        type: "Barren",
        habitable: false,
        resources: 2,
        moons: 1
      });
      assignUniquePlanetSprites(bodies);
      syncSystemTotalsFromBodies(sys);
      renderPlanetBodies(sys);
      updateMapEditorCanvas();
    });

    // Space Terrain tab controls
    $("#btnAddTerrainFeature").on("click", function () {
      const cfg = state.draftMapConfig;
      if (!cfg) return;
      if (!cfg.terrainFeatures) cfg.terrainFeatures = [];
      const type = $("#cmpTerrainType").val() || "nebula";
      const radius = round1(clampFloat($("#cmpTerrainRadius").val(), 0.5, 15, 2.5));
      const id = nextTerrainId(cfg.terrainFeatures);
      const tf = {
        id,
        type,
        name: `${TERRAIN_LABELS[type] || "Terrain"} ${id}`,
        x: round1(cfg.width * (0.25 + Math.random() * 0.5)),
        y: round1(cfg.height * (0.25 + Math.random() * 0.5)),
        radius
      };
      cfg.terrainFeatures.push(tf);
      state.selectedTerrainId = id;
      renderTerrainList();
      updateMapEditorCanvas();
    });

    $("#btnGenerateTerrainSet").on("click", function () {
      const cfg = state.draftMapConfig;
      if (!cfg) return;
      if (!cfg.terrainFeatures) cfg.terrainFeatures = [];
      const types = ["nebula", "black_hole", "pulsar", "asteroid_field", "ion_storm", "void_rift"];
      const count = Math.max(4, Math.min(18, Math.round((cfg.width * cfg.height) / 35)));
      const maxR = Math.max(1.5, Math.min(6, Math.min(cfg.width, cfg.height) * 0.18));

      for (let i = 0; i < count; i++) {
        const type = types[i % types.length];
        const id = nextTerrainId(cfg.terrainFeatures);
        const radius = round1(1.2 + Math.random() * (maxR - 1.2));
        cfg.terrainFeatures.push({
          id,
          type,
          name: `${TERRAIN_LABELS[type] || "Terrain"} ${id}`,
          x: round1(0.8 + Math.random() * (cfg.width - 1.6)),
          y: round1(0.8 + Math.random() * (cfg.height - 1.6)),
          radius
        });
      }
      renderTerrainList();
      updateMapEditorCanvas();
    });

    $("#btnClearTerrain").on("click", function () {
      if (!state.draftMapConfig) return;
      state.draftMapConfig.terrainFeatures = [];
      state.selectedTerrainId = null;
      renderTerrainList();
      updateMapEditorCanvas();
    });

    // Group Transform controls
    $("#btnClearGroupSelect").on("click", function () {
      state.selectedSystemIds.clear();
      state.selectedSystemId = null;
      state.groupScaleBase = null;
      renderSystemInspector();
      updateMapEditorCanvas();
    });

    $("#cmpGroupScaleRange").on("input change", function () {
      const factor = clampFloat($(this).val(), 0.25, 2.5, 1);
      applyGroupScale(factor);
    });

    $("[data-group-scale]").on("click", function () {
      const mult = clampFloat($(this).attr("data-group-scale"), 0.25, 2.5, 1);
      captureGroupScaleBase();
      applyGroupScale(mult);
      captureGroupScaleBase();
    });

    $("#btnGroupScaleCommit").on("click", function () {
      captureGroupScaleBase();
    });

    $("#btnGroupDeleteSelected").on("click", function () {
      deleteSelectedUniverseItems(false);
    });

    // Universe Features & Neutral Systems multiselect buttons
    $("#btnUniverseSelectAll").on("click", function () {
      const cfg = state.draftMapConfig;
      if (!cfg) return;
      state.selectedSystemIds = new Set((cfg.systems || []).map(s => s.id));
      state.selectedTerrainIds = new Set((cfg.terrainFeatures || []).map(t => t.id));
      state.selectedSystemId = cfg.systems[0] ? cfg.systems[0].id : null;
      state.groupScaleBase = null;
      renderSystemInspector();
      updateMapEditorCanvas();
    });

    $("#btnUniverseSelectNone").on("click", function () {
      state.selectedSystemIds.clear();
      state.selectedTerrainIds.clear();
      state.selectedSystemId = null;
      state.selectedTerrainId = null;
      state.groupScaleBase = null;
      renderSystemInspector();
      renderTerrainList();
      updateMapEditorCanvas();
    });

    $("#btnUniverseDeleteSelected").on("click", function () {
      deleteSelectedUniverseItems(false);
    });

    $("#btnNeutralSelectAll").on("click", function () {
      const cfg = state.draftMapConfig;
      if (!cfg) return;
      const neutral = (cfg.systems || []).filter(s => !s.ownerRace);
      neutral.forEach(s => state.selectedSystemIds.add(s.id));
      if (!state.selectedSystemId && neutral[0]) state.selectedSystemId = neutral[0].id;
      state.groupScaleBase = null;
      renderSystemInspector();
      updateMapEditorCanvas();
    });

    $("#btnNeutralSelectNone").on("click", function () {
      const cfg = state.draftMapConfig;
      if (!cfg) return;
      (cfg.systems || []).filter(s => !s.ownerRace).forEach(s => state.selectedSystemIds.delete(s.id));
      if (state.selectedSystemId && !state.selectedSystemIds.has(state.selectedSystemId)) {
        state.selectedSystemId = null;
      }
      state.groupScaleBase = null;
      renderSystemInspector();
      updateMapEditorCanvas();
    });

    $("#btnNeutralDeleteSelected").on("click", function () {
      deleteSelectedUniverseItems(true);
    });

    // Interactive Canvas mouse events
    const mapCanvas = document.getElementById("cmpMapSetupPreview");
    if (mapCanvas) {
      mapCanvas.addEventListener("mousedown", function (e) {
        if (e.button !== 0) return;
        if (!state.draftMapConfig) return;
        const { px, py, gx, gy, geom } = canvasEventToCoords(mapCanvas, e);
        const hit = findHitSystem(px, py, geom);

        if (state.mapTool === "select") {
          if (hit) {
            if (!state.selectedSystemIds.has(hit.id)) {
              state.selectedSystemIds = new Set([hit.id]);
            }
            state.selectedSystemId = hit.id;
            state.selectedTerrainId = null;
            state.draggingSystemId = hit.id;
            state.dragStartGrid = { gx, gy };
            state.dragGroupStarts = new Map();
            for (const s of state.draftMapConfig.systems) {
              if (state.selectedSystemIds.has(s.id)) {
                state.dragGroupStarts.set(s.id, { x: s.x, y: s.y });
              }
            }
            state.dragMoved = false;
            switchMapTab("universe");
            switchUniverseSubtab(hit.ownerRace ? "homesystems" : "neutral");
            renderSystemInspector();
            updateMapEditorCanvas();
          } else {
            const hitTerrain = findHitTerrain(px, py, geom);
            if (hitTerrain) {
              state.selectedTerrainId = hitTerrain.id;
              state.selectedTerrainIds = new Set([hitTerrain.id]);
              state.selectedSystemId = null;
              state.selectedSystemIds.clear();
              state.draggingTerrainId = hitTerrain.id;
              state.dragStartGrid = { gx, gy, tx: hitTerrain.x, ty: hitTerrain.y };
              switchMapTab("universe");
              switchUniverseSubtab("terrain");
              renderTerrainList();
              renderSystemInspector();
              updateMapEditorCanvas();
            } else {
              // Check if clicking a Player Start Zone to drag it
              const avgScale = (geom.scaleX + geom.scaleY) * 0.5;
              let hitZone = null;
              for (const z of state.draftMapConfig.startZones || []) {
                const zx = geom.originX + z.x * geom.scaleX;
                const zy = geom.originY + z.y * geom.scaleY;
                const zRad = Math.max(16, (z.radius || 1.8) * avgScale);
                if (Math.hypot(px - zx, py - zy) <= zRad) {
                  hitZone = z;
                  break;
                }
              }
              if (hitZone) {
                state.draggingStartZoneSlot = hitZone.slotNumber;
                state.dragStartGrid = { gx, gy, zx: hitZone.x, zy: hitZone.y };
              } else {
                // Empty space click in Select / Move mode deselects current target
                state.selectedSystemId = null;
                state.selectedSystemIds.clear();
                state.selectedTerrainId = null;
                state.selectedTerrainIds.clear();
                state.groupScaleBase = null;
                renderSystemInspector();
                renderTerrainList();
                updateMapEditorCanvas();
              }
            }
          }
        } else if (state.mapTool === "box") {
          if (hit && state.selectedSystemIds.has(hit.id)) {
            // Dragging an already-selected star moves the whole group
            state.selectedSystemId = hit.id;
            state.draggingSystemId = hit.id;
            state.dragStartGrid = { gx, gy };
            state.dragGroupStarts = new Map();
            for (const s of state.draftMapConfig.systems) {
              if (state.selectedSystemIds.has(s.id)) {
                state.dragGroupStarts.set(s.id, { x: s.x, y: s.y });
              }
            }
            state.dragMoved = false;
          } else {
            // Start marquee selection box
            state.marquee = { x1: px, y1: py, x2: px, y2: py };
            updateMapEditorCanvas();
          }
        } else if (state.mapTool === "add") {
          const newId = nextSystemId(state.draftMapConfig.systems);
          const nx = round1(Math.max(0.2, Math.min(state.draftMapConfig.width - 0.2, gx)));
          const ny = round1(Math.max(0.2, Math.min(state.draftMapConfig.height - 0.2, gy)));
          state.draftMapConfig.systems.push({
            id: newId,
            name: `Star ${newId}`,
            x: nx,
            y: ny,
            planets: 3,
            habitablePlanets: 1,
            resources: 5,
            asteroidBelts: 0,
            nebulae: 0,
            moons: 2,
            ownerRace: "",
            isHomeworld: false
          });
          state.selectedSystemId = newId;
          state.selectedSystemIds = new Set([newId]);
          state.groupScaleBase = null;
          switchMapTab("universe");
          switchUniverseSubtab("neutral");
          renderSystemInspector();
          updateMapEditorCanvas();
        } else if (state.mapTool === "gate") {
          // Allow CM to link Jump Gates between two stars OR between a Player Start Location and any star
          const avgScale = (geom.scaleX + geom.scaleY) * 0.5;
          let hitZone = null;
          if (!hit && Array.isArray(state.draftMapConfig.startZones)) {
            let bestZDist = Infinity;
            for (const z of state.draftMapConfig.startZones) {
              const zx = geom.originX + z.x * geom.scaleX;
              const zy = geom.originY + z.y * geom.scaleY;
              const zr = Math.max(18, (z.radius || 1.8) * avgScale);
              const d = Math.hypot(px - zx, py - zy);
              if (d <= zr && d < bestZDist) {
                bestZDist = d;
                hitZone = z;
              }
            }
          }

          if (hitZone) {
            if (state.pendingGateFromId) {
              // Star -> Start Zone: toggle gateway link
              hitZone.gatewaySystemId = (hitZone.gatewaySystemId === state.pendingGateFromId) ? null : state.pendingGateFromId;
              state.pendingGateFromId = null;
              state.pendingGateFromZone = null;
              renderStartConnectionsList();
              updateMapEditorCanvas();
            } else {
              // Start Zone clicked first -> wait for target star
              state.pendingGateFromZone = (state.pendingGateFromZone === hitZone.slotNumber) ? null : hitZone.slotNumber;
              state.pendingGateFromId = null;
              updateMapEditorCanvas();
            }
            return;
          }

          if (!hit) return;
          if (state.pendingGateFromZone != null) {
            // Start Zone -> Star: toggle gateway link
            const z = (state.draftMapConfig.startZones || []).find(sz => sz.slotNumber === state.pendingGateFromZone);
            if (z) {
              z.gatewaySystemId = (z.gatewaySystemId === hit.id) ? null : hit.id;
            }
            state.pendingGateFromZone = null;
            renderStartConnectionsList();
            updateMapEditorCanvas();
          } else if (!state.pendingGateFromId) {
            state.pendingGateFromId = hit.id;
            state.selectedSystemId = hit.id;
            state.selectedSystemIds = new Set([hit.id]);
            updateMapEditorCanvas();
          } else {
            if (state.pendingGateFromId !== hit.id) {
              toggleJumpGate(state.draftMapConfig.jumpGates, state.pendingGateFromId, hit.id);
            }
            state.pendingGateFromId = null;
            renderSystemInspector();
            updateMapEditorCanvas();
          }
        } else if (state.mapTool === "delete") {
          if (!hit) return;
          state.draftMapConfig.systems = state.draftMapConfig.systems.filter(s => s.id !== hit.id);
          state.draftMapConfig.jumpGates = state.draftMapConfig.jumpGates.filter(
            g => g.from !== hit.id && g.to !== hit.id
          );
          state.selectedSystemIds.delete(hit.id);
          if (state.selectedSystemId === hit.id) state.selectedSystemId = null;
          state.groupScaleBase = null;
          renderSystemInspector();
          renderHomeworldsList();
          updateMapEditorCanvas();
        }
      });

      mapCanvas.addEventListener("mousemove", function (e) {
        if (!state.draftMapConfig || state.panningView) return;
        if (state.mapTool === "add" && !state.draggingSystemId && !state.marquee) {
          const { gx, gy } = canvasEventToCoords(mapCanvas, e);
          const nx = round1(Math.max(0.2, Math.min(state.draftMapConfig.width - 0.2, gx)));
          const ny = round1(Math.max(0.2, Math.min(state.draftMapConfig.height - 0.2, gy)));
          if (!state.hoverPlaceGrid || state.hoverPlaceGrid.x !== nx || state.hoverPlaceGrid.y !== ny) {
            state.hoverPlaceGrid = { x: nx, y: ny };
            updateMapEditorCanvas();
          }
        }
      });

      mapCanvas.addEventListener("mouseleave", function () {
        if (state.hoverPlaceGrid) {
          state.hoverPlaceGrid = null;
          updateMapEditorCanvas();
        }
      });

      window.addEventListener("mousemove", function (e) {
        if (!state.draftMapConfig) return;

        if (state.marquee) {
          const { px, py } = canvasEventToCoords(mapCanvas, e);
          state.marquee.x2 = px;
          state.marquee.y2 = py;
          updateMapEditorCanvas();
          return;
        }

        if (state.draggingStartZoneSlot && state.dragStartGrid) {
          const z = (state.draftMapConfig.startZones || []).find(item => item.slotNumber === state.draggingStartZoneSlot);
          if (z) {
            const { gx, gy } = canvasEventToCoords(mapCanvas, e);
            z.x = round1(Math.max(0.8, Math.min(state.draftMapConfig.width - 0.8, state.dragStartGrid.zx + (gx - state.dragStartGrid.gx))));
            z.y = round1(Math.max(0.8, Math.min(state.draftMapConfig.height - 0.8, state.dragStartGrid.zy + (gy - state.dragStartGrid.gy))));
            const closest = findClosestGalaxyStar(state.draftMapConfig, z.x, z.y);
            if (closest) z.gatewaySystemId = closest.id;
            renderStartConnectionsList();
            updateMapEditorCanvas();
          }
          return;
        }

        if (state.draggingTerrainId && state.dragStartGrid) {
          const tf = (state.draftMapConfig.terrainFeatures || []).find(t => t.id === state.draggingTerrainId);
          if (tf) {
            const { gx, gy } = canvasEventToCoords(mapCanvas, e);
            tf.x = round1(Math.max(0.2, Math.min(state.draftMapConfig.width - 0.2, state.dragStartGrid.tx + (gx - state.dragStartGrid.gx))));
            tf.y = round1(Math.max(0.2, Math.min(state.draftMapConfig.height - 0.2, state.dragStartGrid.ty + (gy - state.dragStartGrid.gy))));
            renderTerrainList();
            updateMapEditorCanvas();
          }
          return;
        }

        if (!state.draggingSystemId || !state.dragStartGrid || !state.dragGroupStarts) return;
        const { gx, gy } = canvasEventToCoords(mapCanvas, e);
        const dx = gx - state.dragStartGrid.gx;
        const dy = gy - state.dragStartGrid.gy;

        for (const sys of state.draftMapConfig.systems) {
          const start = state.dragGroupStarts.get(sys.id);
          if (!start) continue;
          sys.x = round1(Math.max(0.2, Math.min(state.draftMapConfig.width - 0.2, start.x + dx)));
          sys.y = round1(Math.max(0.2, Math.min(state.draftMapConfig.height - 0.2, start.y + dy)));
        }
        state.dragMoved = true;
        state.groupScaleBase = null;
        renderSystemInspector();
        updateMapEditorCanvas();
      });

      window.addEventListener("mouseup", function () {
        if (state.marquee && state.draftMapConfig) {
          const geom = getCanvasGeometry(mapCanvas, state.draftMapConfig, true);
          const minX = Math.min(state.marquee.x1, state.marquee.x2);
          const maxX = Math.max(state.marquee.x1, state.marquee.x2);
          const minY = Math.min(state.marquee.y1, state.marquee.y2);
          const maxY = Math.max(state.marquee.y1, state.marquee.y2);

          const newlySelected = new Set();
          for (const s of state.draftMapConfig.systems) {
            const sx = geom.originX + s.x * geom.scaleX;
            const sy = geom.originY + s.y * geom.scaleY;
            if (sx >= minX && sx <= maxX && sy >= minY && sy <= maxY) {
              newlySelected.add(s.id);
            }
          }
          state.selectedSystemIds = newlySelected;
          state.selectedSystemId = newlySelected.size > 0 ? Array.from(newlySelected)[0] : null;
          state.marquee = null;
          captureGroupScaleBase();
          switchMapTab("universe");
          renderSystemInspector();
          updateMapEditorCanvas();
        }

        const wasDraggingSystem = !!state.draggingSystemId;
        if (state.draggingSystemId && state.dragMoved && state.selectedSystemIds.size > 1) {
          captureGroupScaleBase();
        }
        state.draggingSystemId = null;
        if (state.draggingStartZoneSlot && state.draftMapConfig) {
          relocateStarsOutsideStartZones(state.draftMapConfig);
          renderStartConnectionsList();
          updateMapEditorCanvas();
        }
        state.draggingTerrainId = null;
        state.draggingStartZoneSlot = null;
        state.dragStartGrid = null;
        if (wasDraggingSystem && state.draftMapConfig) {
          updateMapEditorCanvas();
        }
        state.dragGroupStarts = null;
      });
    }

    $("#btnApplyMapSetup").on("click", function () {
      if (state.draftMapConfig) {
        const check = validateStartZoneGateLinks(state.draftMapConfig);
        if (!check.valid) {
          showMapStatus(`Cannot apply map settings: ${check.errors.join(" ")}`, true);
          updateMapEditorCanvas();
          return;
        }
        clearMapStatus();
        state.mapConfig = state.draftMapConfig;
        state.draftMapConfig = null;
      }
      updateSetupMapPreview();
      closeModal("campaignMapModal");
    });

    $("#btnCreateCampaignSubmit").on("click", function () {
      const name = ($("#cmpNameInput").val() || "").trim();
      const mapCheck = validateStartZoneGateLinks(state.mapConfig);
      if (!mapCheck.valid) {
        showSetupStatus(`Fix map Jump Gate connections before creating campaign: ${mapCheck.errors.join(" ")}`, true);
        return;
      }
      if (!name) {
        showSetupStatus("Please enter a campaign name.", true);
        $("#cmpNameInput").trigger("focus");
        return;
      }
      if (state.selectedFactions.size === 0) {
        showSetupStatus("Please select at least one accepted race/faction.", true);
        return;
      }

      if (!state.mapConfig.systems || state.mapConfig.systems.length === 0) {
        generateSystemsForConfig(state.mapConfig);
      }
      syncStartZones(state.mapConfig, state.playerCount);
      ensureRaceTemplates(state.mapConfig, Array.from(state.selectedFactions));

      const $btn = $(this).prop("disabled", true).text("Generating...");
      $.ajax({
        url: "campaignApi.php",
        method: "POST",
        contentType: "application/json; charset=utf-8",
        data: JSON.stringify({
          action: "create",
          name,
          ruleSet: state.ruleSet,
          playerCount: state.playerCount,
          reservedSlots: state.reservedSlots,
          acceptedRaces: Array.from(state.selectedFactions),
          mapConfig: state.mapConfig,
          economyRules: state.economyRules,
          planetQualities: state.planetQualities
        })
      })
        .done(res => {
          closeModal("campaignSetupModal");
          loadCampaignLists();
          if (res && res.campaignId) {
            openCampaignLobby(res.campaignId);
          }
        })
        .fail(xhr => {
          const msg = (xhr.responseJSON && xhr.responseJSON.error) ? xhr.responseJSON.error : "Failed to generate campaign.";
          showSetupStatus(msg, true);
        })
        .always(() => {
          $btn.prop("disabled", false).text("Generate Campaign");
        });
    });

    // Campaign Lobby interactions
    $("#cmpLobbyRaceSelect").on("change", function () {
      if (!activeLobbyCampaign) return;
      const chosenRace = $(this).val() || "";
      renderLobbyStartingLocation(activeLobbyCampaign, chosenRace);

      if (activeLobbyCampaign.mySlot && activeLobbyCampaign.mySlot.inviteStatus === "JOINED") {
        $.ajax({
          url: "campaignApi.php",
          method: "POST",
          contentType: "application/json; charset=utf-8",
          data: JSON.stringify({
            action: "set_faction",
            campaignId: activeLobbyCampaign.id,
            faction: chosenRace
          })
        }).done(() => openCampaignLobby(activeLobbyCampaign.id));
      }
    });

    $("#cmpLobbyColorCustom").on("change input", function () {
      const val = $(this).val();
      if (val) selectLobbyColor(val);
    });

    $("#btnLobbyJoin").on("click", function () {
      if (!activeLobbyCampaign) return;
      const chosenRace = $("#cmpLobbyRaceSelect").val() || "";
      if (!chosenRace) {
        showLobbyStatus("Please select a race before joining.", true);
        return;
      }
      $.ajax({
        url: "campaignApi.php",
        method: "POST",
        contentType: "application/json; charset=utf-8",
        data: JSON.stringify({
          action: "join",
          campaignId: activeLobbyCampaign.id,
          faction: chosenRace,
          color: activeLobbyColor
        })
      })
        .done(() => {
          loadCampaignLists();
          openCampaignLobby(activeLobbyCampaign.id);
        })
        .fail(xhr => {
          const msg = (xhr.responseJSON && xhr.responseJSON.error) ? xhr.responseJSON.error : "Failed to join campaign.";
          showLobbyStatus(msg, true);
        });
    });

    $("#btnLobbyReady").on("click", function () {
      if (!activeLobbyCampaign || !activeLobbyCampaign.mySlot) return;
      const nextReady = !activeLobbyCampaign.mySlot.isReady;
      const chosenRace = $("#cmpLobbyRaceSelect").val() || "";
      $.ajax({
        url: "campaignApi.php",
        method: "POST",
        contentType: "application/json; charset=utf-8",
        data: JSON.stringify({
          action: "toggle_ready",
          campaignId: activeLobbyCampaign.id,
          ready: nextReady,
          faction: chosenRace
        })
      })
        .done(res => {
          if (res && res.started) {
            window.location.href = `campaignPlay.php?id=${activeLobbyCampaign.id}`;
            return;
          }
          loadCampaignLists();
          openCampaignLobby(activeLobbyCampaign.id);
        })
        .fail(xhr => {
          const msg = (xhr.responseJSON && xhr.responseJSON.error) ? xhr.responseJSON.error : "Failed to update ready status.";
          showLobbyStatus(msg, true);
        });
    });

    $("#btnLobbyCancelCampaign").on("click", function () {
      if (!activeLobbyCampaign) return;
      if (!window.confirm(`Cancel and abort "${activeLobbyCampaign.name}"? This will remove the campaign for all players.`)) {
        return;
      }
      const $btn = $(this).prop("disabled", true);
      $.ajax({
        url: "campaignApi.php",
        method: "POST",
        contentType: "application/json; charset=utf-8",
        data: JSON.stringify({
          action: "cancel",
          campaignId: activeLobbyCampaign.id
        })
      })
        .done(() => {
          closeModal("campaignLobbyModal");
          activeLobbyCampaign = null;
          loadCampaignLists();
        })
        .fail(xhr => {
          const msg = (xhr.responseJSON && xhr.responseJSON.error) ? xhr.responseJSON.error : "Failed to cancel campaign.";
          showLobbyStatus(msg, true);
        })
        .always(() => {
          $btn.prop("disabled", false);
        });
    });
  });
})(jQuery);
