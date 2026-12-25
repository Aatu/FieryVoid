(function (global) {
  "use strict";
  const { mulberry32, hexToRgba, getCanvasDpr } = global.FVCampaignPlayUtils;
  let _getPlanetSprite = () => null;
  function getPlanetSprite(key) { return _getPlanetSprite(key); }

  const ASTEROID_VARIANT_COUNT = 12;
  const PLANET_VARIANT_COUNTS = {
    terran: 5, ocean: 5, desert: 5, ice: 5, volcanic: 5, rocky: 5, gas_giant: 10, asteroid: 12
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
  const STAR_TYPES = {
    blue:   { spriteKey: "star_blue",   spectral: "Class B · Blue Giant",   color: "#6ec6ff", mid: "#2d8cff", scale: 1.12 },
    white:  { spriteKey: "star_white",  spectral: "Class A · White Star",   color: "#eef8ff", mid: "#b8dcff", scale: 1.04 },
    yellow: { spriteKey: "star",        spectral: "Class G · Yellow Star",  color: "#ffd966", mid: "#ffaa22", scale: 1.00 },
    orange: { spriteKey: "star_orange", spectral: "Class K · Orange Dwarf", color: "#ff9e4a", mid: "#ff6611", scale: 0.96 },
    red:    { spriteKey: "star_red",    spectral: "Class M · Red Dwarf",    color: "#ff5c4d", mid: "#cc2211", scale: 0.92 }
  };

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

  global.FVCampaignPlayCelestial = {
    setPlanetSpriteGetter(fn) { _getPlanetSprite = typeof fn === 'function' ? fn : (() => null); },
    PLANET_VARIANT_COUNTS,
    STAR_TYPES,
    drawHexAsteroids,
    drawCircularAsteroidBelt,
    drawBrightPlanet,
    renderSysPlanetCanvas,
    getStarMeta,
    pickPlanetVariant,
    getPlanetPalette
  };
})(window);
