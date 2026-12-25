(function (global) {
  "use strict";
  const { qualityKeyFromResources } = global.FVCampaignMapGen;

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

  global.FVCampaignEconomyModeler = {
    DEFAULT_ECONOMY_RULES,
    DEFAULT_PLANET_QUALITIES,
    cloneDefaultEconomyRules,
    cloneDefaultPlanetQualities,
    computeEconomyModel
  };
})(window);
