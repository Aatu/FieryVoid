// Port of client/systems.js (window.shipManager.systems on game.php and gamelobby.php).
//
// One object literal, as in the legacy file, with the same keys and order. The legacy file assigned it
// onto the shipManager object while loading; the loader in publish.ts does that with
// createShipSystems(). Collaborators (gamedata, shipManager, Fighter, Shield, nebula, staticShips,
// confirm, ...) are read from window at call time.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
import type { Ship, ShipBlueprint } from './model/ship';
import type { Fighter, ShipSystem, Weapon } from './model/shipSystem';
import { getFighters, getSystemArray, getSystemAt, itemAt, items, valuesOf } from './model/accessors';
import type { FireOrder } from './types/entries';
import { nullAsZero } from './serverNumbers';
type Any = any;

/** getReservedFighterComposition: one row per restricted hangar bay. */
interface ReservedFighterRow {
    category: string;
    phpclass: string; // the bay's sorted class list joined with "+"
    displayName: string;
    count: number;
    isGroup: boolean;
}
/** getDefaultShuttleComposition / getDefaultShuttleCompositionForHangar: a shuttle line. */
interface ShuttleRow {
    type: string;
    count: number;
    slotOnly?: boolean;
}
/** getDefaultShuttleCompositionForHangar's per-hangar share. */
interface HangarShare {
    id: number;
    max: number;
    usage: number;
    rows: ShuttleRow[];
    excluded: boolean;
    pref: boolean;
    overflow: boolean;
}

export function createShipSystems() {
    return {

    selectedShipHasSelectedWeapons: function selectedShipHasSelectedWeapons(ship: Ship, ballistic?: boolean) { // a boolean: ballistic weapons only
        for (let system of Object.values(window.gamedata.selectedSystems || {})) { // Object.values: the comparison test also feeds an id-keyed object
            if (!ballistic && system.weapon) return true;
            if (ballistic && system.weapon && system.ballistic) return true;
        }

        return false;
    },

    getArmour: function getArmour(ship: Ship, system: ShipSystem) {
        let armour = (system.armour as number) - window.shipManager.criticals.hasCritical(system, "ArmorReduced");
        if (armour < 0) armour = 0;

        return armour;
    },

    getFighterForSystem: function getFighterForSystem(ship: ShipBlueprint, system: ShipSystem) {

        return getFighters(ship).find(function (fighter: Fighter) {
            return fighter && fighter.systems.includes(system);
        })
    },

    isDestroyed: function isDestroyed(ship: ShipBlueprint, system: ShipSystem | null): boolean { // any system, or a fighter craft (narrowed by instanceof below)
        if (!system) return false;
        if (system.parentId > 0) {
            let parentSystem = system;

            while (parentSystem.parentId > 0) {
                parentSystem = window.shipManager.systems.getSystem(ship, parentSystem.parentId) as ShipSystem; // TYPE-ODDITY: assumes the parent system exists (null would throw on .parentId)
            }

            return parentSystem.destroyed;
        }

        //Fighter detection duck-types on .systems (only the fighter units of a flight
        //carry a subsystem array), not just instanceof: lobby fleet ships are
        //jQuery.extend clones without the prototype chain, so a bought flight's
        //fighter failed instanceof Fighter, was treated as a SUBSYSTEM, and
        //getFighterForSystem returned undefined -> crash on .destroyed.
        if (ship.flight && !(system instanceof window.Fighter) && !Array.isArray(system.systems)) {
            let fighter = window.shipManager.systems.getFighterForSystem(ship, system);
            if (fighter && fighter.destroyed) {
                return true;
            }
        }

        return system.destroyed;
    },

    isEngineDestroyed: function isEngineDestroyed(ship: Ship) {
        if (ship.flight || ship.osat) return false;

        // Check all engines, as Dilgar have two of them.
        for (const system of valuesOf(ship.systems)) {
            if (system.name == "engine") {
                if (!window.shipManager.systems.isDestroyed(ship, system)) {
                    // At least one of the engines is still alive
                    return false;
                }
            }
        }

        return true;
    },

    isReactorDestroyed: function isReactorDestroyed(ship: Ship): boolean {
        if (ship.flight) return false;
        if (ship.base) {
            return window.shipManager.systems.isDestroyed(ship, window.shipManager.systems.getSystemByNameInLoc(ship, "reactor", 0));
        }

        return window.shipManager.systems.isDestroyed(ship, window.shipManager.systems.getSystemByName(ship, "reactor"));
    },

    getOutput: function (ship: Ship, system: ShipSystem): number {
        if (!system) {
            console.log("ERROR: getOutput system missing");
            console.trace();
        }

        if (this.isDestroyed(ship, system))
            return 0;

        if (window.shipManager.power.isOffline(ship, system))
            return 0;

        let output = system.output + system.outputMod + window.shipManager.power.getBoost(system);
        //a lobby Expert ELINT Officer's +1 on his array (OFFICERS_PLAN.md Stage 20); 0 in game, where the server raised `output`
        if (system.outputType === 'EW' && window.officers) output += window.officers.sensorBonus(ship, system);
        //...and a lobby Expert Graviton Controller's +1 on his Engine and the largest aft thruster (Stage 31); 0 in game likewise
        if ((system.outputType === 'thrust' || system.name === 'thruster') && window.officers) output += window.officers.gravitonThrustBonus(ship, system);
        output = Math.max(0, output); //output cannot be negative!
        /* Walkers of Sigma-957 (WALKERS_OF_SIGMA_PLAN.md 2.2): an Energy Draining Field takes
           thrust off an Engine and power off a Reactor for one turn. The server applies it in
           Engine/Reactor::getOutput() through a TURN-FILTERED param critical - which is why it
           cannot ride outputMod (ShipSystem::effectCriticals sums those with no turn filter at
           all) - and publishes the current turn's figure as edfDrain from those two systems.
           undefined on every other system, and in every game with no field on the board.
           ⚠️ It is EVERY one-turn drain the server applies: an EM storm's sensor and power losses ride it too
           (EM_STORM_PLAN.md #1, #4 - published by Scanner and Reactor::stripForJson). */
        if (system.edfDrain) output = Math.max(0, output - system.edfDrain);

        return output;
    },

    getOutputNoBoost: function getOutputNoBoost(this: { isDestroyed(ship: Ship, system: ShipSystem): boolean }, ship: Ship, system: ShipSystem) {
        if (!system) {
            console.log("ERROR: getOutputNoBoost system missing");
            console.trace();
        }

        if (this.isDestroyed(ship, system))
            return 0;

        if (window.shipManager.power.isOffline(ship, system))
            return 0;

        let output = system.output + system.outputMod;
        if (system.outputType === 'EW' && window.officers) output += window.officers.sensorBonus(ship, system); //see getOutput above
        if ((system.outputType === 'thrust' || system.name === 'thruster') && window.officers) output += window.officers.gravitonThrustBonus(ship, system);
        output = Math.max(0, output); //output cannot be negative!
        //EDF drain - see the note in getOutput above.
        if (system.edfDrain) output = Math.max(0, output - system.edfDrain);

        return output;
    },

    getFighterSystem: function getFighterSystem(ship: Ship, fighterid: number | string, systemid: number | string) {
        for (const fighter of valuesOf(ship.systems)) {
            if (fighter.id == fighterid) {
                for (const system of valuesOf(fighter.systems)) {
                    if (system.id == systemid) return system;
                }
            }
        }
    },

    getFighterBySystem: function getFighterBySystem(ship: Ship, systemid: number | string) {
        for (const fighter of valuesOf(ship.systems)) {

            for (const system of valuesOf(fighter.systems)) {
                if (system.id == systemid) return fighter as Fighter; // a flight's systems are its craft
            }
        }
    },

    getSystem: function getSystem(ship: ShipBlueprint, id: number | string) {

        if (ship == null) {
            return null;
        }

        for (const system of valuesOf(ship.systems)) {

            if (system.id == id) {
                return system;
            }

            if (system.fighter) {
                for (const fighter_system of valuesOf(system.systems)) {

                    if (fighter_system.id == id) {
                        return fighter_system;
                    }
                }
            }
        }

        return null;
    },

    initializeSystem: function initializeSystem(system: ShipSystem) { // any system (power.ts, SystemIcon); weapon-only reads are guarded

        if (system.boostable) {
            system = system.initBoostableInfo();
        }
        system = system.initializationUpdate(); //very rarely - system needs to update data not on a particular event

        if (system.name == "engine") {
            system.addInfo();
        }

        // Check the number of elements in missileArray
        // This has to be done like this, as length doesn't give the correct
        // return because the elements in the missileArray aren't on consequetive
        // indices.
        let cnt = 0;
        for (let i in system.missileArray) {
            cnt++;
        }

        if (system.missileArray !== null && cnt > 0) {
            system.range = system.missileArray[system.firingMode as number].range + system.rangeMod; // missile launchers: firingMode is set
        }

        //When a system altered this weapon's fire control mid-game (e.g. Gravitic Augmenter
        //Mode 1, flagged server-side via the generic isModified flag), the systemInfo tooltip
        //"Fire control" string is normally only rebuilt on a firing-mode change. Rebuild it here
        //on every load so the modified value shows. Server force-sends the modified fireControl.
        //...and in a NEBULA, whose fire control translateFCtoD100txt shows halved / doubled (NEBULA_PLAN.md #5) - the
        //blueprint's line was written without it.
        if ((system.isModified || (window.nebula && window.nebula.isActive())) && system.weapon && typeof (system as Weapon).translateFCtoD100txt === 'function') {
            system.data["Fire control (fighter/med/cap)"] = (system as Weapon).translateFCtoD100txt((system as Weapon).fireControl);
        }

        return system;
    },

    getSystemByName: function getSystemByName(ship: Ship, name: string) {
        for (const system of valuesOf(ship.systems)) {
            if (system.fighter) {
                for (const figsys of valuesOf(system.systems)) {

                    if ((figsys.name == name)
                        && (!window.shipManager.systems.isDestroyed(ship, figsys))) { //only on alive fighters!
                        return figsys;
                    }
                }
            }
            if (system.name == name) {
                return system;
            }
        }

        return null;
    },


    getSystemListByName: function getSystemByName(ship: Ship, name: string) {
        let toReturn = Array();
        for (const system of valuesOf(ship.systems)) {
            if (system.fighter) {
                for (const figsys of valuesOf(system.systems)) {

                    if ((figsys.name == name)
                        && (!window.shipManager.systems.isDestroyed(ship, figsys))) { //only on alive fighters!
                        toReturn.push(figsys);
                    }
                }
            }
            if (system.name == name) {
                toReturn.push(system);
            }
        }

        return toReturn;
    },

    /*Every sensor array on a ship, ELINT ones included. Mirrors the server's `instanceof Scanner` test.
      Use this instead of matching name == "scanner" / "elintScanner": subclasses carry their own name
      (eg. chameleonSensors) and a name list silently skips them.
      isScanner is guarded because lobby fleet ships are jQuery.extend clones - method calls survive the
      clone, but a system built from bare JSON may not have the method at all.*/
    getScannerList: function getScannerList(ship: ShipBlueprint, includeFighters?: boolean) {
        let toReturn = Array();
        for (const system of valuesOf(ship.systems)) {
            if (includeFighters && system.fighter) {
                for (const figsys of valuesOf(system.systems)) {
                    if (figsys.isScanner && figsys.isScanner()
                        && (!window.shipManager.systems.isDestroyed(ship, figsys))) { //only on alive fighters!
                        toReturn.push(figsys);
                    }
                }
            }
            if (system.isScanner && system.isScanner()) {
                toReturn.push(system);
            }
        }

        return toReturn;
    },

    getSystemByNameInLoc: function getSystemByNameInLoc(ship: Ship, name: string, loc?: number) {
        for (const system of valuesOf(ship.systems)) {

            if (system.location == loc && system.name == name) {
                return system;
            }
        }

        return null;
    },

    /* A ROLL mirrors every arc across the ship's centreline, which for an ordinary wedge is
       [start, end] -> [-end, -start]. A 360 degree mount is its own mirror image, and the
       arithmetic below cannot say so: it turns 0..360 into 360..0, which mathlib.isInArc reads as
       the single bearing 0 and mathlib.getArcLength measures as a zero-degree wedge. That silently
       emptied every full-circle overlay on a ROLLED ship - the Transverse Drive's six-armed star
       collapsed to one arm, a 0..360 turret's hex arc to a single line of hexes, and a 360 degree
       shield or intercept wedge vanished outright. Targeting mostly escaped it by luck:
       weaponManager.isPosOnWeaponArc adds the ship's facing first, which turns start and end back
       into the same number - isInArc's own spelling of a full circle - at every facing but 0.

       So hand a full circle straight back, unmirrored. Both spellings are caught: start == end is
       how the rest of the client writes it (isInArc's first line, showCircularArc's arcLength), and
       0..360 is how the blueprints do. Genuine wedges are untouched - 300..60 and 240..120 already
       mirror onto themselves correctly. */
    getArcs: function getArcs(ship: Ship, weapon: ShipSystem) { // any arc-bearing system (ShipIcon passes structures)

        // A system without an arc sends null for both: that was 0 in every reader's arithmetic, and a full circle here.
        let startArc = nullAsZero(weapon.startArc), endArc = nullAsZero(weapon.endArc);
        let isFullCircle = startArc === endArc || window.mathlib.getArcLength(startArc, endArc) >= 360;

        if (window.shipManager.movement.isRolled(ship) && !isFullCircle) {
            return { start: window.mathlib.addToDirection(endArc, endArc * -2), end: window.mathlib.addToDirection(startArc, startArc * -2) };
        } else {
            return { start: startArc, end: endArc };
        }
    },


    getMultipleArcs: function getMultipleArcs(ship: Ship, weapon: Weapon) {
        const arcs: { start: number; end: number }[] = [];

        const isRolled = window.shipManager.movement.isRolled(ship);

        // Nothing to return if arrays are missing or empty
        if (!weapon.startArcArray?.length || !weapon.endArcArray?.length) {
            return arcs;
        }

        for (let i = 0; i < weapon.startArcArray.length; i++) {
            const start = itemAt(weapon.startArcArray, i);
            const end = weapon.endArcArray[i];

            // Skip unmatched pairs
            if (end === undefined) continue;

            //A full circle mirrors to itself - see getArcs above. No split mount is one today (both
            //entries of a pair are real wedges), but the mirror has to mean the same thing here.
            const isFullCircle = start === end || window.mathlib.getArcLength(start, end) >= 360;

            if (isRolled && !isFullCircle) {
                arcs.push({
                    start: window.mathlib.addToDirection(end, end * -2),
                    end: window.mathlib.addToDirection(start, start * -2)
                });
            } else {
                arcs.push({ start, end });
            }
        }

        return arcs;
    },


    getDisplayName: function getDisplayName(system: ShipSystem) {

        if (system.name == "structure") {
            if (system.location == 0) return "Primary structure";
            if (system.location == 1) return "Forward structure";
            if (system.location == 2) return "Aft structure";
            if (system.location == 3) return "Port structure";
            if (system.location == 4) return "Starboard structure";
        }

        return system.displayName;
    },

    getLocationName: function getLocationName(system: ShipSystem) {

        if (system.location == 0) return "Primary";
        if (system.location == 1) return "Forward";
        if (system.location == 2) return "Aft";
        if (system.location == 3) return "Port";
        if (system.location == 4) return "Starboard";

        return "error, system location not defined";
    },

    getSystemsInLocation: function getSystemsInLocation(ship: Ship, location: number) {
        let systems = Array();

        for (const system of valuesOf(ship.systems)) {
            if (system.location == location) systems.push(system);
        }

        return systems;
    },

    getSystemsForShipStatus: function getSystemsForShipStatus(ship: Ship, location?: number) {

        let systems = Array();

        for (const system of valuesOf(ship.systems)) {
            //hideInShipWindow: technical-only systems (e.g. InvulnerableThruster) are omitted from the
            //icon grid. Purely cosmetic - thrust mechanics iterate ship.systems directly, not this list.
            if (system.location == location && system.name != "structure" && !system.hideInShipWindow) systems.push(system);
        }

        return systems;
    },

    getStructureSystem: function getStructureSystem(ship: ShipBlueprint, location: number): ShipSystem | null {
        if (ship.flight) {
            return null;
        }

        if (ship.structures && ship.structures[location]) {
            return window.shipManager.systems.getSystem(ship, ship.structures[location]);
        }

        // Fallback for dynamically created ships (e.g. mines) that don't have structures array serialized
        for (const system of valuesOf(ship.systems)) {
            if (system.name == "structure" && system.location == location) {
                return system;
            }
        }

        return null;
    },

    groupSystems: function groupSystems(systems: ShipSystem[]) {
        let grouped = Array();
        let found = false;

        for (let i in systems) {
            let system = systems[i] as ShipSystem; // for...in key of the array

            let found = false;
            for (let a in grouped) {
                for (let b in grouped[a]) {
                    if (!found && (grouped[a][b].name == system.name || grouped[a][b].primary && system.primary) && grouped[a].length < 4) {
                        grouped[a].push(system);
                        found = true;
                        break;
                    }
                }
            }
            if (!found) {
                let group = Array();
                group.push(system);
                grouped.push(group);
            }
        }

        grouped.sort(function (a, b) {

            let al = a.length;
            let bl = b.length;

            if (al == 3 && bl == 2) return -1;

            if (bl == 3 && al == 2) return 1;

            if (al > bl) return 1;

            if (bl > al) return -1;

            return 0;
        });

        return grouped;
    },

    getFlightArmour: function getFlightArmour(ship: Ship, system?: ShipSystem) { // system unused
        let front = (getSystemAt(ship, 1).armour as number[])[0]; // a flight craft: armour is [front, aft, side]
        let aft = (getSystemAt(ship, 1).armour as number[])[1];
        let side = (getSystemAt(ship, 1).armour as number[])[2];

        let armour = front + " / " + side + " / " + aft;

        return armour;
    },

    //How many fighters of a flight are still flying — the "(N)" every surface prints
    //beside a flight's name. Lives here because it has two consumers now: the hex picker
    //(SelectFromShips) and the hover ShipTooltip's stack grid.
    //
    //REPLAY-AWARE, and that is the whole subtlety. Inside replay, gamedata.turn is the
    //turn being VIEWED, so count each fighter by its state as of that turn: one
    //docked or destroyed during turn N was still flying while turn N's combat happened.
    //Counting it out would show a flight that partial-docked 3 of 6 on turn N as "(3)"
    //on turn N itself, when "(6)" is what was on the board. Outside replay there is no
    //past to reconstruct, so the plain destroyed check is the answer.
    getActiveFighterCount: function getActiveFighterCount(ship: Ship) {
        if (!ship || !ship.systems) return 0;

        let count = 0;
        getSystemArray(ship).forEach(function (ftr) {
            let counted;
            if (window.gamedata.replay) {
                let turnDestroyed = window.damageManager.getTurnDestroyed(ship, ftr);
                counted = (turnDestroyed === null || turnDestroyed >= window.gamedata.turn);
            } else {
                counted = !window.shipManager.systems.isDestroyed(ship, ftr);
            }
            if (counted) count++;
        });

        return count;
    },

    //Total declared hangar slots on a ship (sum of maxhealth across Hangar systems).
    //Includes Hangars but not other system types.
    getTotalHangarCapacity: function getTotalHangarCapacity(ship: ShipBlueprint) {
        let total = 0;
        if (!ship || !ship.systems) return 0;
        for (const system of valuesOf(ship.systems)) {
            //Catapults (name "catapult") are excluded: their boxes are structural
            //HP only and never contribute to the default-shuttle pool (Stage 16).
            if (system && system.name == "hangar") total += parseInt(system.maxhealth, 10) || 0;
        }
        return total;
    },

    //Stage 16: does this ship carry a Catapult? Superheavy fighters live in the
    //catapult, not the shuttle-pool hangars, so when a catapult is present the
    //'superheavy' fighters declaration must be excluded from the leftover-shuttle
    //math (mirrors HangarOps::populateInitialHangarUsage skipping 'superheavy'
    //from $totalDeclared when $hasCatapult).
    shipHasCatapult: function shipHasCatapult(ship: ShipBlueprint | undefined) {
        if (!ship || !ship.systems) return false;
        for (const s of valuesOf(ship.systems)) {
            if (s && (s.name == "catapult" || s.isCatapult)) return true;
        }
        return false;
    },

    //Fighter Rails mirror the catapult exclusion: rail boxes are structure HP
    //(already excluded from getTotalHangarCapacity, which sums only name=="hangar"),
    //and the rail-borne fighter category (e.g. "light") must be excluded from the
    //declared-shuttle-pool sum so leftover-shuttle math matches the server's
    //HangarOps::getDefaultShuttles. Mirrors HangarOps::shipHasRail / railFighterCategories.
    shipHasRail: function shipHasRail(ship: Ship) {
        if (!ship || !ship.systems) return false;
        for (const s of valuesOf(ship.systems)) {
            if (s && (s.name == "fighterRail" || s.isRail)) return true;
        }
        return false;
    },

    //Mirror of HangarOps::excludesDefaultShuttles: a hangar flagged
    //excludeFromDefaultShuttles (e.g. ScoravarefittedAM's heavy-fighter bay)
    //is steered OUT of the default-shuttle distribution — its boxes still
    //count toward total capacity (so the leftover COUNT is unchanged) but the
    //shuttles pile into the other hangar(s). Catapults/rails are excluded from
    //the pool wholesale elsewhere and never reach this flag.
    excludesDefaultShuttles: function excludesDefaultShuttles(hangar: ShipSystem) {
        if (!hangar) return false;
        if (hangar.isCatapult || hangar.isRail || hangar.isLCVRail) return false;
        if (hangar.excludeFromDefaultShuttles) return true;
        //Mirror of the server: a per-bay fighter-class allow-list that doesn't
        //permit any default-shuttle class steers default shuttles away, so the
        //auto-fill never blocks the reserved fighter (e.g. Reska-only Suom bays).
        //The full PHP subclass hierarchy isn't visible client-side, so match the
        //known default-shuttle phpclasses by name.
        let allowed = hangar.allowedFighterClasses;
        if (Array.isArray(allowed) && allowed.length > 0) {
            let shuttleClasses: Record<string, number> = { "Shuttle": 1, "MinesweepingShuttle": 1, "CargoShuttle": 1, "MedicalShuttle": 1, "Lifeboat": 1, "PresidentialShuttle": 1, "EmperorsYacht": 1, "Flyer": 1, "FlyerProtectorate": 1 };
            for (const cls of allowed) {
                if (shuttleClasses[cls]) return false;   //bay accepts a shuttle class, keep it in the pool
            }
            return true;
        }
        return false;
    },

    //Lowercased set of ship.fighters category keys (e.g. "light") that ride this
    //ship's rails. Returns a plain object used as a membership set.
    railFighterCategories: function railFighterCategories(ship: ShipBlueprint | undefined) {
        let cats: Record<string, boolean> = {};
        if (!ship || !ship.systems) return cats;
        for (const s of valuesOf(ship.systems)) {
            if (s && (s.name == "fighterRail" || s.isRail)) {
                let cat = String(s.hangarType || "").toLowerCase().trim();
                if (cat !== "") cats[cat] = true;
            }
        }
        return cats;
    },

    //Sum of declared fighters that consume default-shuttle-pool hangar boxes.
    //Excludes catapult-destined 'superheavy' fighters when the ship has a
    //catapult. Single source of truth for getDefaultShuttles / Composition.
    //Per B5W §10.1, ultralight fighters fit two per box (0.5 each); ceil()
    //so an odd ultralight count doesn't yield a free half-box. Mirrors
    //HangarOps::shuttlePoolBoxesFor on the server.
    getShuttlePoolDeclared: function getShuttlePoolDeclared(fighters?: Record<string, number | string>, ship?: ShipBlueprint) {
        let declared = 0;
        if (!fighters) return 0;
        let hasCatapult = window.shipManager.systems.shipHasCatapult(ship);
        let railCategories = window.shipManager.systems.railFighterCategories(ship);
        for (let k in fighters) {
            let key = String(k).toLowerCase().trim();
            if (hasCatapult && key === "superheavy") continue;
            if (railCategories[key]) continue;   //rail-borne fighters aren't shuttle pool
            if (key === "lcvs") continue;        //LCVs ride LCV rails, not the shuttle pool
            let count = parseInt(fighters[k], 10) || 0;
            if (count <= 0) continue;
            declared += (key === "ultralight") ? Math.ceil(count / 2) : count;
        }
        return declared;
    },

    //Mirrors HangarOps::populateInitialHangarUsage step 3: any hangar capacity
    //that isn't accounted for by entries in ship.fighters auto-fills with the
    //faction-appropriate default shuttle (or MinesweepingShuttles when
    //minesweeperbonus > 0). The hangar SLOT key stays "shuttles" regardless
    //of faction — Flyers / Shuttles / armed variants all compete for the
    //same pool in checkChoices.
    //Returns {count, type, key} where:
    //  type — display string ("Shuttles" / "Flyers" / "Minesweeping Shuttles")
    //  key  — matching ship.fighters slot key ("shuttles" / "minesweeping shuttles")
    //  count — leftover slot count (>= 0)
    getDefaultShuttles: function getDefaultShuttles(ship: ShipBlueprint) {
        if (window.shipManager.systems.getTotalHangarCapacity(ship) <= 0) {
            return { count: 0, type: "Shuttles", key: "shuttles" };
        }
        let capacity = window.shipManager.systems.getTotalHangarCapacity(ship);
        let declared = window.shipManager.systems.getShuttlePoolDeclared(ship.fighters, ship);
        let leftover = capacity - declared;
        if (leftover < 0) leftover = 0;
        //Explicit "minesweeping shuttles" in ship.fighters is the designer's
        //authoritative MSW count — leftover falls through to the faction shuttle
        //even on minesweeper-bonus carriers, matching HangarOps::populateInitialHangarUsage.
        let hasExplicitMsw = !!(ship.fighters && parseInt(ship.fighters["minesweeping shuttles"], 10) > 0);
        let minesweeper = !!(ship.minesweeperbonus && parseInt(ship.minesweeperbonus, 10) > 0);
        if (minesweeper && !hasExplicitMsw) {
            return { count: leftover, type: "Minesweeping Shuttles", key: "minesweeping shuttles" };
        }
        return {
            count: leftover,
            type: window.shipManager.systems.factionDefaultShuttleLabel(ship),
            key: "shuttles"
        };
    },

    //Picks the single Hangar system that should display the ship's default
    //shuttle load (see getDefaultShuttles). Prefers a hangar in the primary
    //section (location 0); otherwise the first hangar found. Returns the
    //system, or null if the ship has no hangars.
    getDefaultShuttleHangar: function getDefaultShuttleHangar(ship: Ship) {
        if (!ship || !ship.systems) return null;
        let firstHangar: ShipSystem | null = null;
        for (const system of valuesOf(ship.systems)) {
            if (!system || system.name != "hangar") continue;
            if (firstHangar === null) firstHangar = system;
            if (system.location == 0) return system;
        }
        return firstHangar;
    },

    //Find a fighter-flight blueprint by phpclass from whatever client-side ship
    //catalogue is populated. Two different catalogues exist depending on entry
    //point — both are checked so the allow-list display works in BOTH contexts:
    //  - In-game (game.php): window.staticShips, keyed faction -> phpclass ->
    //    blueprint. A carrier's allowedFighterClasses are preloaded there even
    //    when no such flight is deployed (game.php's Hangar preload loop).
    //  - Lobby (gamelobby.php): window.staticShips is NOT populated; ships live
    //    in gamedata.allShips[faction] as an array of Ship objects, loaded per
    //    faction on demand. The carrier's faction is always already open (you're
    //    looking at its ship window), so its reserved fighter is in the same
    //    faction array.
    //Returns the blueprint/Ship object or null when not yet loaded.
    findFighterBlueprint: function findFighterBlueprint(phpclass?: string) {
        if (!phpclass) return null;
        if (window.staticShips) {
            for (let faction in window.staticShips) {
                let bp = window.staticShips[faction] && window.staticShips[faction][phpclass];
                if (bp) return bp;
            }
        }
        if (window.gamedata && window.gamedata.allShips) {
            for (let fac in window.gamedata.allShips) {
                let list = window.gamedata.allShips[fac];
                if (!Array.isArray(list)) continue;
                for (let i = 0; i < list.length; i++) {
                    if (list[i] && list[i].phpclass == phpclass) return list[i];
                }
            }
        }
        return null;
    },

    //Resolve a fighter-flight phpclass (e.g. "gaimReskaFighter") to a friendly
    //display label. Prefer the sample fighter's own displayName ("Reska") — the
    //craft inside the flight at systems[1], matching the server's
    //getSampleFighter() and SystemInfo.js's flight-name display. Fall back to the
    //flight's shipClass ("Reska Light flight") with a trailing " flight" stripped,
    //then to the phpclass verbatim, so callers degrade gracefully whatever the
    //blueprint shape (lobby Ship object: systems is an array; in-game JSON
    //blueprint: systems is an object keyed by id).
    //Used by the per-bay fighter-class allow-list display (Hangar systemInfo
    //"Type:" line + the lobby ship-window fighter complement).
    displayNameForFighterClass: function displayNameForFighterClass(phpclass?: string) {
        if (!phpclass) return "";
        let bp = window.shipManager.systems.findFighterBlueprint(phpclass);
        if (bp) {
            //systems[1] is the sample craft in both shapes (object key "1" or
            //array index 1). Guard the lazy getter / missing slot defensively.
            let sample = bp.systems ? bp.systems[1] : null;
            if (sample && sample.displayName) return String(sample.displayName);
            if (bp.shipClass) return String(bp.shipClass).replace(/\s+flight$/i, "");
        }
        return phpclass;
    },

    //Friendly label for a bay's WHOLE allowedFighterClasses list. A single-class
    //bay reads as that fighter's name ("Reska"). A multi-class bay would otherwise
    //pick just the first class (misleading — it can hold the others too), so a
    //known group of classes gets a collective name (e.g. the Orieni HK classes
    //HkShiningLight + HkShiningStar → "Hunter-Killer"); any other multi-class set
    //falls back to joining the individual display names with " / ". Keep the group
    //table in sync with any new multi-class restricted bay.
    displayNameForAllowedClasses: function displayNameForAllowedClasses(allowed: string[] | undefined) {
        if (!Array.isArray(allowed) || allowed.length === 0) return "";
        if (allowed.length === 1) return window.shipManager.systems.displayNameForFighterClass(allowed[0] as string);

        //Named groups: an UNORDERED set of phpclasses → collective label. Matched
        //when the bay's allow-list contains exactly the group's classes.
        let groups = [
            { classes: ["HkShiningLight", "HkShiningStar"], label: "Hunter-Killer" }
        ];
        for (let g = 0; g < groups.length; g++) {
            let gc = groups[g]!.classes;
            if (gc.length !== allowed.length) continue;
            let allMatch = true;
            for (let c = 0; c < gc.length; c++) {
                if (allowed.indexOf(gc[c] as string) === -1) { allMatch = false; break; }
            }
            if (allMatch) return groups[g]!.label;
        }

        //Generic fallback: list each fighter's display name.
        let names: string[] = [];
        for (let i = 0; i < allowed.length; i++) {
            let nm = window.shipManager.systems.displayNameForFighterClass(allowed[i]);
            if (nm && names.indexOf(nm) === -1) names.push(nm);
        }
        return names.join(" / ");
    },

    //Classify a fighter-flight blueprint into a ship.fighters size category key
    //("light"/"medium"/"heavy"/"ultralight" or an explicit hangarRequired).
    //Mirrors the jinkinglimit classification in gamelobby.js checkChoices() so a
    //reserved-fighter row lands on the same $fighters size slot the carrier
    //declares (e.g. Reska jinkinglimit 10 -> "light", matching gaimSuom's
    //fighters.light). Returns null when the class isn't loaded.
    fighterSizeCategory: function fighterSizeCategory(phpclass: string) {
        let bp = window.shipManager.systems.findFighterBlueprint(phpclass);
        if (!bp) return null;
        if (bp.hangarRequired && bp.hangarRequired != 'fighters') return String(bp.hangarRequired);
        let jl = parseInt(bp.jinkinglimit || 0, 10);
        if (jl >= 99) return 'ultralight';
        if (jl >= 10) return 'light';
        if (jl >= 8)  return 'medium';
        if (jl >= 6)  return 'heavy';
        return null;
    },

    //Per-bay fighter-class allow-list display (arch_hangar_class_allowlist): the
    //reserved-fighter complement of a carrier, derived from its class-restricted
    //hangars. Returns an array of {category, phpclass, displayName, count} where
    //count is the bay's box capacity (1 box = 1 light/medium/heavy fighter; this
    //display path doesn't carry ultralight/superheavy reservers today). Pure
    //display: ship.fighters stays size-keyed and drives all accounting — this
    //just lets the lobby ship window name the specific fighter a reserved bay
    //will hold instead of the generic "N Light Fighters".
    //Cheap pre-check: does this ship have ANY hangar bay with a non-empty
    //allowedFighterClasses list? Restricted bays are rare in FV, so this lets the
    //common case (no restricted bay) skip getReservedFighterComposition and its
    //per-class blueprint lookups entirely. Result is memoised on the ship object
    //(ships are rebuilt per faction-load, so the cache can't go stale) so a
    //carrier's window can be reopened without re-walking systems each time.
    shipHasRestrictedHangar: function shipHasRestrictedHangar(ship: ShipBlueprint) {
        if (!ship || !ship.systems) return false;
        if (ship._hasRestrictedHangar !== undefined) return ship._hasRestrictedHangar;
        let found = false;
        for (const s of valuesOf(ship.systems)) {
            if (s && s.name == "hangar" && Array.isArray(s.allowedFighterClasses) && s.allowedFighterClasses.length > 0) {
                found = true;
                break;
            }
        }
        ship._hasRestrictedHangar = found;
        return found;
    },

    getReservedFighterComposition: function getReservedFighterComposition(ship: ShipBlueprint) {
        let rows: ReservedFighterRow[] = [];
        if (!window.shipManager.systems.shipHasRestrictedHangar(ship)) return rows;
        for (const s of valuesOf(ship.systems)) {
            if (!s || s.name != "hangar") continue;
            if (s.isCatapult || s.isRail || s.isLCVRail || s.isShadowHangar) continue;
            let allowed = s.allowedFighterClasses;
            if (!Array.isArray(allowed) || allowed.length == 0) continue;
            //One reserved row per bay. A single-class bay names that fighter (e.g.
            //the Suom's Reska-only aft bay). A MULTI-class bay names the whole
            //allowed set via displayNameForAllowedClasses (e.g. the Orieni Penitent's
            //HK bays → "Hunter-Killer"), so the window doesn't misleadingly pick just
            //one of the classes it can hold. The size category comes from the first
            //class (a multi-class group shares one category — the HK pair is medium).
            let phpclass = allowed[0] as string; // length checked above
            let category = window.shipManager.systems.fighterSizeCategory(phpclass);
            if (!category) continue;   //unknown size — leave the generic line intact
            //Stable per-bay-shape merge key: identical multi-class bays (e.g. the
            //Penitent's four HK arc bays) collapse to ONE window row. Using the
            //sorted class list keeps the key independent of declaration order.
            let mergeKey = allowed.slice().sort().join("+");
            //A multi-class bay shows a standalone group label ("Hunter-Killer" →
            //"24 Hunter-Killers"); the size descriptor is dropped because the group
            //name already conveys the unit (and the underlying size is just a proxy
            //slot). A single-class bay keeps the "N <Name> <Size> Fighters" format.
            rows.push({
                category: category,
                phpclass: mergeKey,
                displayName: window.shipManager.systems.displayNameForAllowedClasses(allowed),
                count: parseInt(s.maxhealth || 0, 10),
                isGroup: allowed.length > 1
            });
        }
        return rows;
    },

    //Display label for a ship's auto-populated default shuttle. Mirrors
    //HangarOps::factionShuttleClass on the server — extend this switch in
    //lockstep whenever a faction-specific default shuttle subclass is added
    //(e.g. Flyer for Minbari). Plural form, used in the ship-info window
    //and in the gamelobby fleet check report.
    factionDefaultShuttleLabel: function factionDefaultShuttleLabel(ship: ShipBlueprint) {
        let faction = ship && ship.faction ? String(ship.faction) : "";
        switch (faction) {
            case "Minbari Federation":
            case "Minbari Protectorate":
                return "Cargo Flyers";
            default:
                return "Shuttles";
        }
    },

    //Post-enhancement breakdown of the auto-populated default shuttle pool, for
    //display only (Hangar systemInfo tooltip, ship-info window). Applies the two
    //shuttle-slot lobby enhancements:
    //  HANG_BP  — converts N default slots into dedicated Breaching Pod slots.
    //  HANG_MSW — retypes N default shuttles as Minesweeping Shuttles (no
    //             capacity change; gated to non-minesweeper carriers server-side).
    //Returns an ordered array of {type, count} rows (empty when no default pool).
    //
    //The pool size is read from a Breaching-Pod-clean fighters base: the
    //gamelobby fleet check bakes HANG_BP into ship.fighters["Breaching Pods"]
    //(snapshotting the pre-bake shape in ship._originalFighters), so using
    //_originalFighters when present keeps this correct regardless of whether the
    //fleet check has run — and avoids double-subtracting the converted slots.
    getDefaultShuttleComposition: function getDefaultShuttleComposition(ship: ShipBlueprint) {
        let rows: ShuttleRow[] = [];
        let capacity = window.shipManager.systems.getTotalHangarCapacity(ship);
        if (capacity <= 0) return rows;
        let base = ship._originalFighters || ship.fighters || {};
        let declared = window.shipManager.systems.getShuttlePoolDeclared(base, ship);

        //Explicit shuttle-category declarations ("shuttles", "minesweeping shuttles",
        //"cargo shuttles") are auto-populated free shuttles per HangarOps step 1 —
        //not purchasable slots like combat-fighter declarations. Surface them as
        //composition rows so the Hangar tooltip reflects the full auto-populated
        //picture (declared + leftover), not just the leftover. Cargo shuttles are
        //opt-in only — they never join the leftover-fill, so they show up here only
        //when declared.
        let declaredMsw = parseInt(base["minesweeping shuttles"], 10) || 0;
        let declaredShuttle = parseInt(base["shuttles"], 10) || 0;
        let declaredCargo = parseInt(base["cargo shuttles"], 10) || 0;
        let declaredMedical = parseInt(base["medical shuttles"], 10) || 0; 
        let declaredLifeboats = parseInt(base["lifeboats"], 10) || 0;  
        let declaredPresidents = parseInt(base["presidential shuttle"], 10) || 0; 
        let declaredYachts = parseInt(base["yacht"], 10) || 0;              

        if (declaredMsw > 0) rows.push({ type: "Minesweeping Shuttles", count: declaredMsw });
        if (declaredShuttle > 0) rows.push({ type: window.shipManager.systems.factionDefaultShuttleLabel(ship), count: declaredShuttle });
        if (declaredCargo > 0) rows.push({ type: "Cargo Shuttles", count: declaredCargo });
        if (declaredMedical > 0) rows.push({ type: "Medical Shuttles", count: declaredMedical }); 
        if (declaredLifeboats > 0) rows.push({ type: "Lifeboats", count: declaredLifeboats });                
        if (declaredPresidents > 0) rows.push({ type: "Presidential Shuttles", count: declaredPresidents }); 
        if (declaredYachts > 0) rows.push({ type: "Yacht", count: declaredYachts });                  

        let pool = capacity - declared;
        if (pool <= 0) return rows;

        let bp = 0, msw = 0;
        if (ship.enhancementOptions) {
            for (let e in ship.enhancementOptions) {
                let id = itemAt(ship.enhancementOptions, e)[0];
                let n = parseInt(itemAt(ship.enhancementOptions, e)[2], 10) || 0;
                if (n <= 0) continue;
                if (id === "HANG_BP") bp += n;
                else if (id === "HANG_MSW") msw += n;
            }
        }
        if (bp > pool) bp = pool;          //can't convert more slots than exist
        let afterBP = pool - bp;           //BP conversion removes slots from the pool
        if (msw > afterBP) msw = afterBP;  //MSW retypes within the remaining pool

        //Explicit "minesweeping shuttles" in ship.fighters is the designer's
        //authoritative MSW count — the leftover pool falls through to the faction
        //shuttle even on minesweeper-bonus carriers, matching HangarOps step 2.
        let hasExplicitMsw = !!(base && parseInt(base["minesweeping shuttles"], 10) > 0);
        let minesweeper = !!(ship.minesweeperbonus && parseInt(ship.minesweeperbonus, 10) > 0);
        if (minesweeper && !hasExplicitMsw) {
            //Default pool is already MinesweepingShuttle; HANG_MSW is a no-op here.
            if (afterBP > 0) rows.push({ type: "Minesweeping Shuttles", count: afterBP });
        } else {
            let plain = afterBP - msw;
            if (plain > 0) rows.push({ type: window.shipManager.systems.factionDefaultShuttleLabel(ship), count: plain });
            if (msw > 0) rows.push({ type: "Minesweeping Shuttles", count: msw });
        }
        //HANG_BP only converts a hangar slot to be BP-capable; the pod unit is
        //bought separately. slotOnly flags this as available capacity, not a
        //present unit, so the in-game Hangar tooltip can suppress it while the
        //lobby loadout (shipwindow) still reflects the converted slot.
        if (bp > 0) rows.push({ type: "Breaching Pods", count: bp, slotOnly: true });
        return rows;
    },

    //Per-hangar slice of getDefaultShuttleComposition for the lobby/system-info
    //tooltip — mirrors HangarOps::populateInitialHangarUsage so a hangar's
    //tooltip in the lobby matches the in-game initial population. Each
    //composition row is distributed with the same least-used + fair-share
    //algorithm as pickHangarForShuttle + fairShareCap on the server, over the
    //distribution set (HangarOps::distributionHangars):
    //
    //  • Primary-structure hangars present → the pool splits evenly across the
    //    primary (location 0) hangars (Pirocia's three → 2+2+2); a lone primary
    //    still shows the whole pool, and side hangars show only overflow.
    //  • No primary hangar (e.g. Marata: two side hangars) → the pool splits
    //    evenly across all hangars (6 default shuttles → 3+3, not 6+0).
    getDefaultShuttleCompositionForHangar: function getDefaultShuttleCompositionForHangar(ship: Ship, targetHangar?: ShipSystem) {
        if (!ship || !targetHangar || !ship.systems) return [];
        let hangars: ShipSystem[] = [];
        for (const s of valuesOf(ship.systems)) {
            //ShadowHangars (integrated-fighter bays) never hold default shuttles —
            //excluded server-side in HangarOps too. Catapults already excluded here.
            if (s && s.name == "hangar" && !s.isCatapult && !s.isShadowHangar) hangars.push(s);
        }
        if (hangars.length === 0) return [];

        let fullRows = window.shipManager.systems.getDefaultShuttleComposition(ship);
        if (fullRows.length === 0) return [];

        //Distribution set mirrors HangarOps::distributionHangars on the server:
        //the primary (location 0) hangars if the ship has any, else every hangar.
        //Several primary hangars (e.g. Pirocia's three) share the pool evenly
        //(2+2+2); a lone primary still shows the whole pool. Side hangars on a
        //ship that has primaries get only overflow once the primaries are full.
        //
        //$excludeFromDefaultShuttles bays are dropped from the eligible set
        //first (mirrors HangarOps::distributionHangars / excludesDefaultShuttles):
        //their boxes still count in capacity, but shuttles steer to the other
        //hangar(s). Guarded so a ship whose hangars are ALL flagged still places
        //shuttles somewhere (fall back to treating none as excluded).
        let anyEligible = false;
        for (let ei = 0; ei < hangars.length; ei++) {
            if (!window.shipManager.systems.excludesDefaultShuttles((hangars[ei] as ShipSystem))) { anyEligible = true; break; }
        }
        let eligible = function (hgr: ShipSystem) {
            return anyEligible ? !window.shipManager.systems.excludesDefaultShuttles(hgr) : true;
        };
        //Shuttle-only narrowing (mirrors HangarOps::isShuttleOnlyHangar): if any
        //eligible bay is explicitly shuttle-tagged (hangarType 'shuttles'/
        //'minesweeping shuttles' — e.g. Vree Xeecra/Xaarix/Vyreel's small shuttle
        //bay next to big fighter bays, or EA Babylon5's front shuttle bay), the
        //default-shuttle pool prefers those bays only, so the fighter bays stay
        //free. The general bays still get overflow once the shuttle bays fill.
        //
        //This narrowing takes PRECEDENCE over the primary-section narrowing
        //below (mirrors HangarOps::distributionHangars): a dedicated shuttle bay
        //wins the pool no matter which section it sits on, so Babylon5's
        //front-section ('shuttles') bay isn't stranded by the location-0 fighter
        //bay. The Vree/Kowart, whose shuttle-only bay is already on the primary,
        //resolve to the same bay either way.
        let isShuttleOnly = function (hgr: ShipSystem) {
            if (hgr.isCatapult || hgr.isRail) return false;
            let t = ("" + (hgr.hangarType || "")).toLowerCase().trim();
            return t === "shuttles" || t === "minesweeping shuttles";
        };
        let hasShuttleOnly = false;
        for (let sh = 0; sh < hangars.length; sh++) {
            if (eligible((hangars[sh] as ShipSystem)) && isShuttleOnly((hangars[sh] as ShipSystem))) { hasShuttleOnly = true; break; }
        }

        //Primary-section narrowing only applies when there's no shuttle-only bay
        //to claim the pool: prefer the location-0 hangars if the ship has any
        //eligible ones, else every eligible hangar.
        let hasPrimary = false;
        if (!hasShuttleOnly) {
            for (let h = 0; h < hangars.length; h++) {
                if (eligible((hangars[h] as ShipSystem)) && parseInt((hangars[h] as ShipSystem).location, 10) === 0) { hasPrimary = true; break; }
            }
        }
        let inSet = function (hgr: ShipSystem) {
            if (!eligible(hgr)) return false;
            return hasPrimary ? (parseInt(hgr.location, 10) === 0) : true;
        };

        let per: HangarShare[] = [];
        for (let p = 0; p < hangars.length; p++) {
            let isPref = hasShuttleOnly ? (eligible((hangars[p] as ShipSystem)) && isShuttleOnly((hangars[p] as ShipSystem))) : inSet((hangars[p] as ShipSystem));
            per.push({
                id: (hangars[p] as ShipSystem).id,
                max: parseInt((hangars[p] as ShipSystem).maxhealth, 10) || 0,
                usage: 0,
                rows: [],
                excluded: !eligible((hangars[p] as ShipSystem)),
                pref: isPref,
                //Overflow bays: eligible and NOT in the preferred distribution set
                //(mirrors HangarOps::overflowHangars). The spillover spreads evenly
                //across these once the preferred bays fill — e.g. Babylon5 Refit's
                //4 spill shuttles → 2+2 across its two primary fighter bays.
                overflow: eligible((hangars[p] as ShipSystem)) && !isPref
            });
        }

        //Least-used hangar in the distribution set; once that's full, overflow to
        //the LEAST-USED overflow bay so spillover spreads evenly (mirrors
        //pickHangarForShuttle + overflowHangars).
        let pickIdx = function (flightSize: number) {
            let bestIdx = -1, bestUsage = Infinity;
            for (let i = 0; i < per.length; i++) {
                if (!(per[i] as HangarShare).pref) continue;
                if ((per[i] as HangarShare).max - (per[i] as HangarShare).usage < flightSize) continue;
                if ((per[i] as HangarShare).usage < bestUsage) { bestUsage = (per[i] as HangarShare).usage; bestIdx = i; }
            }
            if (bestIdx !== -1) return bestIdx;
            //Overflow: least-used eligible non-pref bay (excluded bays never
            //receive shuttles even once the preferred ones fill).
            bestIdx = -1; bestUsage = Infinity;
            for (let j = 0; j < per.length; j++) {
                if (!(per[j] as HangarShare).overflow) continue;
                if ((per[j] as HangarShare).max - (per[j] as HangarShare).usage < flightSize) continue;
                if ((per[j] as HangarShare).usage < bestUsage) { bestUsage = (per[j] as HangarShare).usage; bestIdx = j; }
            }
            return bestIdx;
        };

        //Fair-share cap over the distribution-set hangars with room (mirrors
        //fairShareCap): Infinity when only one remains so it takes the rest. Once
        //the preferred set is full, fall through to the overflow bays so spillover
        //also rounds out evenly.
        let fairCap = function (remaining: number) {
            let withRoom = 0;
            for (let i = 0; i < per.length; i++) {
                if ((per[i] as HangarShare).pref && (per[i] as HangarShare).max - (per[i] as HangarShare).usage > 0) withRoom++;
            }
            if (withRoom === 0) {
                for (let o = 0; o < per.length; o++) {
                    if ((per[o] as HangarShare).overflow && (per[o] as HangarShare).max - (per[o] as HangarShare).usage > 0) withRoom++;
                }
            }
            if (withRoom <= 1) return Infinity;
            return Math.ceil(remaining / withRoom);
        };

        for (let r = 0; r < fullRows.length; r++) {
            let row = fullRows[r] as ShuttleRow;
            let count = parseInt(row.count, 10) || 0;
            while (count > 0) {
                let idx = pickIdx(1);
                if (idx < 0) break;
                let free = (per[idx] as HangarShare).max - (per[idx] as HangarShare).usage;
                let take = Math.min(count, free, fairCap(count));
                if (take <= 0) break;
                let existing: ShuttleRow | null = null;
                for (let er = 0; er < (per[idx] as HangarShare).rows.length; er++) {
                    if (((per[idx] as HangarShare).rows[er] as ShuttleRow).type === row.type && !!((per[idx] as HangarShare).rows[er] as ShuttleRow).slotOnly === !!row.slotOnly) {
                        existing = ((per[idx] as HangarShare).rows[er] as ShuttleRow);
                        break;
                    }
                }
                if (existing) existing.count += take;
                else (per[idx] as HangarShare).rows.push({ type: row.type, count: take, slotOnly: row.slotOnly });
                (per[idx] as HangarShare).usage += take;
                count -= take;
            }
        }

        for (let k = 0; k < per.length; k++) {
            if ((per[k] as HangarShare).id == targetHangar.id) return (per[k] as HangarShare).rows;
        }
        return [];
    },

    getThrusters: function getThrusters(ship: Ship, direction: number) {
        let list = Array();
        for (const system of valuesOf(ship.systems)) {

            if (system.name == "thruster" && system.direction == direction) list.push(system);
        }

        return list;
    },

    getTotalDamage: function getTotalDamage(system: ShipSystem) {
        let total = 0;

        for (const entry of items(system.damage)) {
            let damage = entry.damage - entry.armour;
            //if (damage > 0) {// healing is a thing!
            total += damage;
            //}
        }

        return total;
    },

    //Looks for ships with Hyach Computer and lists any where the balance of BFCP is negative for error message.
    //Returns ship OBJECTS, not names: the commit-error dialogs render these through
    //gamedata.shipNameSpan, which needs ship.id to make the name clickable (scroll-to-ship).
    getNegativeBFCP: function getNegativeBFCP() {
        let ships = new Array();
        let counter = 0;
        for (const ship of Object.values(window.gamedata.ships || [])) {
            let deployTurn = window.shipManager.getTurnDeployed(ship);
            if (window.gamedata.isTerrain(ship.shipSizeClass, ship.userid)) continue;
            if (deployTurn > window.gamedata.turn) continue;  //Don't bother checking for ships that haven't deployed yet.
            if (ship.unavailable) continue;
            if (ship.flight) continue;
            if (ship.userid != window.gamedata.thisplayer) continue;
            if (!(window.shipManager.systems.getSystemByName(ship, "hyachComputer"))) continue; //Does it have a computer?
            if (window.shipManager.isDestroyed(ship)) continue;
            let computer = (window.shipManager.systems.getSystemByName(ship, "hyachComputer")) as ShipSystem; // checked by name above
            if (window.shipManager.systems.isDestroyed(ship, computer)) continue;
            if (computer.BFCPtotal_used > computer.output) { //Is the total BFCP used greater than output and Computer NOT destroyed, usually due to damage to Computer.
                ships[counter] = ship;
                counter++;
            }
        }
        return ships;
    },	//endof getNegativeBFCP

    //Looks for ships with Hyach Specialists and lists any where these have not been selected in Deployment Phase.
    //Returns ship OBJECTS, not names - see getNegativeBFCP above.
    getUnusedSpecialists: function getUnusedSpecialists() {
        let ships = new Array();
        let counter = 0;

        for (const ship of Object.values(window.gamedata.ships || [])) {
            if (window.gamedata.isTerrain(ship.shipSizeClass, ship.userid)) continue;
            //PLACEMENT turn, not arrival turn - Specialists are chosen in the Deployment phase
            //the ship is PLACED in, which for a reinforcement is the turn before it arrives
            //(and its only Deployment phase). The `unavailable` guard below has to go with it:
            //a reinforcement being placed is unavailable BY DEFINITION until it arrives, so
            //keeping it would silently skip exactly the ships this warning exists for.
            if (window.shipManager.getTurnPlaced(ship) !== window.gamedata.turn) continue;

            if (window.shipManager.isDestroyed(ship)) continue;
            if (ship.flight) continue;
            if (ship.userid != window.gamedata.thisplayer) continue;
            if (!(window.shipManager.systems.getSystemByName(ship, "hyachSpecialists"))) continue; //Does it Specialists?

            let specialists = (window.shipManager.systems.getSystemByName(ship, "hyachSpecialists")) as ShipSystem; // checked by name above
            if (specialists.canSelectAnything()) { //Can anymore Specialists be selected?
                ships[counter] = ship;
                counter++;
            }
        }

        return ships;
    },	//endof getUnusedSpecialists

    // Looks for ships with Thirdspace Shield Generators or ThoughtShieldGenerators and compiles a list of any with negative capacity.
    //Returns ship OBJECTS, not names - see getNegativeBFCP above.
    checkShieldGenValue: function checkShieldGenValue() {
        let ships: Ship[] = [];
        let counter = 0;
        for (const ship of Object.values(window.gamedata.ships || [])) {
            if (window.gamedata.isTerrain(ship.shipSizeClass, ship.userid)) continue;
            if (ship.unavailable) continue;
            if (ship.flight) continue;
            if (ship.userid != window.gamedata.thisplayer) continue;

            let deployTurn = window.shipManager.getTurnDeployed(ship);
            if (deployTurn > window.gamedata.turn) continue;  //Don't bother checking for ships that haven't deployed yet.

            // Check for either ThirdspaceShieldGenerator or ThoughtShieldGenerator
            let generator = window.shipManager.systems.getSystemByName(ship, "ThirdspaceShieldGenerator") ||
                window.shipManager.systems.getSystemByName(ship, "ThoughtShieldGenerator");
            if (!generator) continue; // No generator found

            if (window.shipManager.isDestroyed(ship)) continue;
            if (window.shipManager.systems.isDestroyed(ship, generator)) continue;

            if (generator.storedCapacity != 0) { // Generator is not zero, either too much or too little shield allocation.
                ships[counter] = ship;
                counter++;
            }
        }
        return ships;
    }, // end of checkShieldGenValue

    getSystemListThrustBoosted: function getSystemListThrustBoosted(ship: Ship) { //For Nexus PLasma Charge, but coulod be used for other Thrust-boosted system - DK 25.3.24
        let toReturn = Array();
        for (const system of valuesOf(ship.systems)) {

            if (system.thrustBoosted) {
                toReturn.push(system);
            }
        }

        return toReturn;
    },


    getSystemListEWBoosted: function getSystemListEWBoosted(ship: Ship) { //Instead of listing weapons like Psionic Lances separately, call one function - DK 25.3.24
        let toReturn = Array();
        for (const system of valuesOf(ship.systems)) {

            if (system.ewBoosted) {
                toReturn.push(system);
            }
        }

        return toReturn;
    },

    /* JUMP_POINTS_PLAN.md Stage 6 - SYSTEMS WHOSE ARC STAYS ON SCREEN WHILE THEY ARE SELECTED.
       Every weapon draws its arc on HOVER (PhaseStrategy.onSystemMouseOver); the moment the player
       clicks to select it the pointer leaves the icon, mouse-out fires and the arc goes - which is
       exactly the moment they want to see it, because the next thing they do is pick a hex on the
       map (user request 2026-08-22).

       Deliberately a SHORT LIST rather than every weapon. What these three have in common is that
       the arc is a REACH the player has to aim inside, not a bearing check they have already made:
         jumpEngine       - where a jump point may be projected (4 hexes, all round)
         TransverseDrive  - the straight-line lanes an Ancient ship may jump along
         MicroJumpSystem  - the same, for a Warp Drive
       All three are hex-targeted, so the selection is followed by a right-click on the map with
       nothing else to guide it. Leaving every gun's arc up instead would paint the map solid the
       moment a player selected a broadside.

       Matched by name because the client has no class information on a system object, and stated
       ONCE here so the arc sweep in PhaseStrategy and any future caller cannot drift apart. */
    ARC_VISIBLE_WHEN_SELECTED: ['jumpEngine', 'TransverseDrive', 'MicroJumpSystem'],

    showsArcWhenSelected: function showsArcWhenSelected(system: ShipSystem) {
        return !!system && window.shipManager.systems.ARC_VISIBLE_WHEN_SELECTED.indexOf(system.name) !== -1;
    },

    hasBorderHighlight: function hasBorderHighlight(ship: Ship, system: ShipSystem) {
        // Try to prioritise effects and optimise performance. Can only return ONE border highlight colour.

        // Check Abbai faction-specific conditions
        if (ship.faction === "Abbai Matriarchate") {
            const mayOverheat = window.shipManager.criticals.countCriticalOnTurn(system, "MayOverheat", window.gamedata.turn);
            if (mayOverheat === 2) return 'Red';
            // Uncomment if orange highlight for "MayOverheat === 1" is required
            // if (mayOverheat === 1) return 'orange';
        }

        // Check CnC critical effects (most important first)
        if (system.name === "cnC") {
            const cnCCrits = window.shipManager.criticals.getAllCriticals(system, window.gamedata.turn);
            for (const crit of cnCCrits) {
                if (["Sabotage", "SabotageElite", "CaptureShip", "CaptureShipElite",
                    "RescueMission", "RescueMissionElite", "DefenderLost"].includes(crit.phpclass)) {
                    return 'Orange';
                }
            }
        }

        // Shield highlights
        if (system instanceof window.Shield || system.defensiveType == "Shield") {
            const shieldCrits = window.shipManager.criticals.countCriticalOnTurn(system, "DamageReductionReduced", window.gamedata.turn);
            if(shieldCrits > 0){
                let paramTotal = 0; //sum of `param` across in-effect crits of this type (param-sum crits)
                for (const crit of valuesOf(system.criticals)) {
                    paramTotal += parseInt(crit.param, 10) || 0; 
                }    

                if(paramTotal >= system.output){
                    return 'Red';
                }else{
                    return 'Orange';
                }              
           }
            if (window.gamedata && window.gamedata.cpdAdaptation){           
                const ShieldScans = window.shipManager.criticals.countCriticalOnTurn(system, "ScannedByWalkers", window.gamedata.turn);
                    if(ShieldScans > 0){
                        return 'Yellow';        
                    }  
            }    
        }        

        // Check critical effects for the current system
        const allCrits = window.shipManager.criticals.getAllCriticals(system, window.gamedata.turn);
        for (const crit of allCrits) {
            // Prioritise red effects
            if (["Sabotage", "SabotageElite", "LimpetBore"].includes(crit.phpclass)) {
                return 'Red';
            }
            // Check orange effects
            if (["LimpetBoreTravelling", "MayOverheat"].includes(crit.phpclass)) {
                return 'Orange';
            }
        }

        // Check for overloading systems
        if (window.shipManager.power.isOverloading(ship, system)){
            return 'Yellow';
        }else if(system.name == "PlasmaBattery"){
            //if(system.output > 0 && gamedata.gamephase > 1){
            if(system.output > 0){            
                return 'Yellow';
            }                
        }

        // No highlight if none of the conditions are met
        return null;
    },


    getRemainingHealth: function getRemainingHealth(system: ShipSystem) {
        let damage = window.shipManager.systems.getTotalDamage(system);
        let max = system.maxhealth;

        let rem = max - damage;

        if (rem < 0) {
            rem = 0;
        }

        return rem;
    },

    /* ⭐ JUMP_GATES_PLAN.md section 2.5 - THE LONGEST OPEN DURATION A FIXED JUMP GATE CAN BE
       PROGRAMMED FOR, 1 to 4 turns. The client mirror of JumpEngine::getGateMaxHold; keep the two
       in step.

       A GATE'S WHOLE DAMAGE MODEL IS THE NUMBER OF POINTS ON ITS REACTOR. It rolls no criticals at
       all (JumpgateCapital silences its Reactor's chart and the gate engine's has been empty since
       Phase 1), so its condition is one number, D, and three rules read off it: the recharge
       lengthens by D/3 turns, the maximum hold shortens by D/15 turns with a floor of 1, and total
       reactor loss destroys the gate.

       ⭐ DERIVED FROM THE UNIT, NOT MIRRORED ONTO THE SYSTEM, and that is deliberate: client system
       objects built from the same static blueprint SHARE field references across every instance of
       a phpclass, so a cap stashed on the Jump Engine would leak between two gates in one game
       (JUMP_GATES_PLAN.md trap 9). Reactor damage is sent fresh per ship, so computing it here is
       both correct per instance and free. */
    getGateMaxHold: function getGateMaxHold(gate: Ship) {
        let MAX_VORTEX_TURNS = 4;      //JumpEngine::MAX_VORTEX_TURNS
        let HOLD_PER_DAMAGE = 15;      //JumpEngine::GATE_HOLD_PER_DAMAGE

        let reactor = window.shipManager.systems.getSystemByName(gate, "reactor");
        if (!reactor) return MAX_VORTEX_TURNS;

        let damage = Math.max(0, reactor.maxhealth - window.shipManager.systems.getRemainingHealth(reactor));

        return Math.max(1, MAX_VORTEX_TURNS - Math.floor(damage / HOLD_PER_DAMAGE));
    }

};
}
