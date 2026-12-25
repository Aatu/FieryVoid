(function (global) {
  "use strict";

  const PLANET_VARIANT_COUNTS = {
    terran: 5, ocean: 5, desert: 5, ice: 5, volcanic: 5, rocky: 5, gas_giant: 10, asteroid: 12
  };

  const RESOURCE_LABELS = {
    scarce: "Scarce",
    low: "Low",
    standard: "Standard",
    rich: "Rich",
    abundant: "Abundant"
  };

  const PLANET_SPRITE_COUNTS = {
    terran: 5,
    ocean: 5,
    gas_giant: 10,
    desert: 5,
    volcanic: 5,
    ice: 5,
    rocky: 5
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

  /**
   * Builds a sparse Jump Gate corridor network between home systems / start zones:
   * - Every system has a Hyperspace Beacon (HSB); only home systems and corridor relay hubs get Jump Gates.
   * - Jump Gates have a range of 3 distance units and prefer stepping at ~3 units to keep gates sparse.
   * - Primary corridor pass maximizes gate sharing across all player-to-player routes;
   *   additional corridors (cfg.jumpGateCorridors > 1) add distinct secondary routes.
   * - Finally, any two gated systems within 3 distance units are interconnected.
   */
  function buildJumpGateCorridors(systems, jumpGates, cfg, fallbackPlayerCount) {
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
    const desiredAnchors = Math.min(systems.length, Math.max(2, parseInt((cfg && cfg.playerCount) || fallbackPlayerCount, 10) || 4));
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

  function formatMapSummary(cfg) {
    const resLabel = RESOURCE_LABELS[cfg.resourceAbundance] || "Standard";
    const sysCount = cfg.systems ? cfg.systems.length : cfg.starSystems;
    const gateCount = cfg.jumpGates ? cfg.jumpGates.length : 0;
    const hwCount = cfg.systems ? cfg.systems.filter(s => s.isHomeworld).length : 0;
    const terCount = cfg.terrainFeatures ? cfg.terrainFeatures.length : 0;
    return `${cfg.width}×${cfg.height} Sectors · ${sysCount} Systems · ${gateCount} Jump Gates · ${terCount} Terrain · ${hwCount} Homeworlds · ${resLabel} Resources`;
  }

  function qualityKeyFromResources(res) {
    const r = Number(res) || 0;
    if (r <= 2) return "poor";
    if (r <= 4) return "marginal";
    if (r <= 6) return "standard";
    if (r <= 8) return "rich";
    return "pristine";
  }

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

  function nextTerrainId(features) {
    let maxId = 0;
    for (const f of features) {
      if (f.id > maxId) maxId = f.id;
    }
    return maxId + 1;
  }

  function formatActivityTime(ts) {
    if (!ts) return "";
    try {
      return new Date(ts * 1000).toLocaleString();
    } catch (_) {
      return "";
    }
  }

  function formatRuleSetLabel(ruleSet) {
    const key = String(ruleSet || "").toLowerCase();
    if (!key || key === "bkam" || key === "fv_test_campaign") return "FV Test Campaign";
    return String(ruleSet);
  }

  global.FVCampaignMapGen = {
    RESOURCE_LABELS,
    PLANET_SPRITE_COUNTS,
    mulberry32,
    clampInt,
    clampFloat,
    round1,
    escapeHtml,
    hashString,
    buildDefaultRaceTemplate,
    findClosestGalaxyStar,
    getStartZoneRadius,
    validateStartZoneGateLinks,
    ensureStartZoneGatewayStars,
    relocateStarsOutsideStartZones,
    syncStartZones,
    ensureRaceTemplates,
    nextSystemId,
    systemDistance,
    hasJumpGate,
    addJumpGate,
    toggleJumpGate,
    segmentsIntersect,
    autoConnectNearestGates,
    buildJumpGateCorridors,
    formatMapSummary,
    qualityKeyFromResources,
    resolvePlanetSpriteType,
    assignUniquePlanetSprites,
    ensurePlanetMoonList,
    nextTerrainId,
    formatActivityTime,
    formatRuleSetLabel
  };
})(window);
