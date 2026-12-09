// Port of client/model/ship.js (published as window.Ship and window.cpdApplyShieldAdaptation, game and lobby).
//
// A constructor function with an object-literal prototype, as in the legacy file (so `constructor` and the
// methods are enumerable own properties of Ship.prototype). createShip() runs per load, so each loaded copy
// (and each test world) gets its own prototype. The client globals it names (shipManager, mathlib, gamedata,
// SystemFactory, staticShips, cpdApplyShieldAdaptation) are read from window at call time, where the legacy
// code named them. The legacy file's commented-out "OLD VERSION - CHANGED DEC 2025" copy is not carried over.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

import type { LobbyShipFields, ShipData } from '../types/ship';
import type { ShipSystem, Weapon } from './shipSystem';
import type { Offset } from './hexagon/Offset';
import { valueAt, valuesOf } from './accessors';

/* WALKERS OF SIGMA-957 - Chromatic Pulse Driver shield adaptation (WALKERS_OF_SIGMA_PLAN.md 3.4).
 *
 * Client mirror of CpdScanRegistry::applyToShieldBucket (server/lib/CpdScanRegistry.php). A CPD
 * scanning hit teaches the SHOOTER's team about the TARGET's race, and from the next turn that
 * team's shots see that race's shields as N points weaker. The server applies it to the aggregated
 * per-defensive-type bucket rather than inside each shield class, and this does the same, in the
 * same place, so the previewed hit chance and the rolled one cannot drift.
 *
 * ⚠️ Mirrors the SERVER's arithmetic exactly: only the "Shield" bucket, only when it is positive,
 * clamped at 0.
 *
 * ⭐ AND IT MIRRORS THE SERVER'S GATE TOO. `gamedata.cpdAdaptation` is absent unless a scan has
 * actually landed - the server omits it rather than sending an empty map, off the same
 * TacGamedata::$cpdAdaptationPresent boolean the four server-side call sites test. So BOTH callers
 * below test it before calling, and an ordinary game pays one property read per hit-chance preview
 * and never enters this function. The checks inside it are a second line of defence for anything
 * that calls it directly, not the gate - keep the call sites guarded.
 *
 * Both `team` and `faction` are published on every stripped ship. A chameleon-disguised ship
 * publishes its DISGUISED faction, so a fleet that has adapted to the disguise reads no benefit
 * here - which is the deception working, not a bug.
 *
 * ⚠️ SHAPED DIFFERENTLY FROM ITS PHP TWIN, on purpose. applyToShieldBucket() RETURNS the modified
 * array, because a PHP array is a value. A JS array is a reference, so this one mutates in place
 * and returns THE NUMBER OF POINTS IT ACTUALLY REMOVED - which the hit-chance tooltip needs in
 * order to show the target's real shielding and the scan's credit on two separate lines.
 *
 * ⭐⭐ "ACTUALLY REMOVED" IS NOT "points". The clamp at 0 means 3 points of adaptation against a
 * 1-point shield removes 1, not 3. Reporting `points` would put a -15% line in a tooltip whose
 * total only moved 5%, and calculateHitChange's sum-equals-hitChance invariant would start
 * warning. Always return the difference the bucket actually saw. */
export function cpdApplyShieldAdaptation(affectingSystems: Record<string, number>, target: Ship, shooter: Ship) {
    // Legacy: `typeof gamedata === 'undefined'`, the bare global.
    if (typeof window.gamedata === 'undefined' || !window.gamedata.cpdAdaptation) return 0;
    if (!target || !shooter) return 0;
    if (!((affectingSystems['Shield'] as number) > 0)) return 0; // undefined > 0 is false, as legacy

    let byFaction = window.gamedata.cpdAdaptation[shooter.team];
    if (!byFaction) return 0;

    let points = valueAt(byFaction, target.faction);
    if (!(points > 0)) return 0;

    let before = affectingSystems['Shield'] as number; // > 0, checked above
    let after = Math.max(0, before - points);
    affectingSystems['Shield'] = after;
    return before - after;
}

// A system that passed checkIsValidAffectingSystem: a defensive system (shield, EM shield...).
// TYPE-ODDITY: the guard checks `defensiveType`; the hook is assumed on every class that sets it.
export type DefensiveSystem = ShipSystem & { defensiveType: string; getDefensiveHitChangeMod(target: Ship, shooter: Ship, weapon: Weapon): number };

// getHitChangeMod's optional out-object: the parts a tooltip shows apart (weaponManager.computeShotModifiers).
export interface HitChangeDetail { shieldAdaptation?: number }

export interface Ship extends ShipData {
    getHitChangeMod(shooter: Ship, weapon: Weapon, launchPos?: Offset | null, outDetail?: HitChangeDetail | null): number;
    getHitChangeModFlight(shooter: Ship, weapon: Weapon, launchPos?: Offset | null, outDetail?: HitChangeDetail | null): number;
    checkIsValidAffectingSystem(system: ShipSystem, shooter: Ship, pos?: Offset | null): system is DefensiveSystem;
    checkShieldGenerator(): boolean;
}

/**
 * A lobby unit: a Store blueprint (`new Ship(blueprintJson)`, setShipsFromFaction) or a fleet entry copied from one.
 * The same constructor as a game Ship, but built from the blueprint half alone, so `iniative` is still the
 * blueprint's "N/A" and `team` null; plus the lobby-only fields. Every game Ship is also a ShipBlueprint, so shared
 * code the lobby calls takes this type.
 */
export interface ShipBlueprint extends Omit<Ship, 'id' | 'iniative' | 'team' | 'unmodifiedIniative'>, LobbyShipFields {
    id: number | string; // TYPE-ODDITY: a unit bought in the lobby gets a temporary string id (Date.now() + a random suffix)
    iniative: number | string; // TYPE-ODDITY: "N/A" until a game assigns it
    team: number | null;
    unmodifiedIniative: number | null; // null until a game rolls it
}

export interface ShipConstructor {
    new (json: ShipData): Ship;
    prototype: Ship;
}

export function createShip(): ShipConstructor {
    const Ship = function Ship(this: Ship, json: ShipData) {
        let inputSystems: ShipData['systems'] | null = null;
        let staticSystems: Any = null; // the blueprint's raw systems JSON (staticShip is copied by name)

        if (window.staticShips && window.staticShips[json.faction] && (window.staticShips[json.faction] as Record<string, ShipBlueprint>)[json.phpclass]) { // the faction entry was just checked
            let staticShip: Any = (window.staticShips[json.faction] as Record<string, ShipBlueprint>)[json.phpclass]; // fields copied by name: no static type
            Object.keys(staticShip).forEach(function (this: Ship, key: string) {
                if (key !== 'systems') {
                    if (staticShip[key] !== null && typeof staticShip[key] === 'object') {
                        // Deep clone arrays and objects to prevent shared references
                        (this as Any)[key] = JSON.parse(JSON.stringify(staticShip[key])); // fields copied by name: no static type
                    } else {
                        (this as Any)[key] = staticShip[key]; // Copy other props
                    }
                } else {
                    staticSystems = staticShip[key]; // Preserve static systems
                }
            }, this)
        }

        for (let i in json) {
            if (i == 'systems') {
                inputSystems = json[i];
            } else {
                (this as Any)[i] = json[i as keyof typeof json]; // fields copied by name: no static type
            }
        }

        this.hexOffsets = json.hexOffsets || this.hexOffsets || null;

        // Optimization: Server omits empty/default ship-level properties.
        if (this.EW === undefined || this.EW === null) this.EW = [];
        if (this.spawned === undefined) this.spawned = -1;
        if (this.skinDancing === undefined) this.skinDancing = false;
        // TYPE-ODDITY: the server may send hasAttached/attached as false (none seen in the local games); normalised here.
        if (this.hasAttached === undefined || (this.hasAttached as Any) === false) this.hasAttached = {};
        if (this.attached === undefined || (this.attached as Any) === false) this.attached = {};

        if (json.enhancementOptions === undefined && (window.gamedata && window.gamedata.status !== 'LOBBY')) {
            this.enhancementOptions = [];
        }

        // If we have any system data, proceed
        let systemsToLoad = inputSystems || staticSystems;

        if (systemsToLoad) {
            Object.defineProperty(this, 'systems', {
                configurable: true,
                enumerable: true,
                get: function (this: Ship) {
                    if (this._initializingSystems) return undefined;
                    this._initializingSystems = true;

                    try {
                        // Pass explicit staticSystems to factory to allow merging
                        // without needing to access this.systems (which would recurse)
                        let parsed = window.SystemFactory.createSystemsFromJson(systemsToLoad, this, null, staticSystems);

                        Object.defineProperty(this, 'systems', {
                            value: parsed,
                            enumerable: true,
                            writable: true
                        });

                        // Stage 21: each Hangar computes its tooltip in its OWN
                        // constructor, before sibling hangars exist — so a multi-bay
                        // docked flight's foreign occupancy (boxes it places on OTHER
                        // bays) wasn't counted, leaving those bays reading 0 capacity.
                        // Now that every system is built AND cached on `this.systems`,
                        // recompute each hangar's tooltip so per-bay capacity is
                        // occupancy-accurate across all bays. (Must run after the
                        // defineProperty above so the helpers can read this.ship.systems.)
                        for (let hi in parsed) {
                            let hsys = parsed[hi];
                            if (hsys && (hsys.name === 'hangar' || hsys.name === 'fighterRail' || hsys.name === 'catapult')
                                && typeof hsys.refreshHangarTooltip === 'function') {
                                hsys.refreshHangarTooltip();
                            }
                        }
                        return parsed;
                    } finally {
                        delete this._initializingSystems;
                    }
                },
                set: function (this: Ship, val: ShipData['systems']) {
                    Object.defineProperty(this, 'systems', {
                        value: val,
                        enumerable: true,
                        writable: true
                    });
                }
            });
        }
    } as unknown as ShipConstructor;

    Ship.prototype = {
        constructor: Ship,

        /* launchPos (optional): the ballistic's launch hex for THIS ORDER, which is what
           checkIsValidAffectingSystem tests arc-limited defensive systems against. The default below is
           the shooter's start-of-turn hex, and that is wrong for anything whose launch hex is not its
           launcher's - a homing missile on its second or later pass comes in from its target's previous
           hex (HOMING_MISSILE_PLAN.md). The server passes the same value as $posmod.
           Mirrors weaponManager.getFiringHex(shooter, weapon, fireOrder); callers with no order in hand
           pass nothing and get exactly the old answer.

           outDetail (optional): an object this fills in with the parts of the answer a tooltip wants
           spelled out rather than folded into the total. Today that is `shieldAdaptation` - the points
           a Chromatic Pulse Driver scan took off the target's shields, so the breakdown can show the
           real shielding and the scan's credit on separate lines. The RETURN VALUE is unchanged either
           way: it is always the final, adapted sum, so every existing caller and the server mirror are
           untouched. */
        getHitChangeMod: function getHitChangeMod(this: Ship, shooter: Ship, weapon: Weapon, launchPos?: Offset | null, outDetail?: HitChangeDetail | null) {
            if (this.flight) return this.getHitChangeModFlight(shooter, weapon, launchPos, outDetail); //separate function for fighter flight - same approach, different loop

            let firingPos = null;
            if (weapon.ballistic) { //ballistic weapon uses position fron start of turn; direct fire weapons use ship itself rather than any position - important at range 0!
                firingPos = launchPos || window.shipManager.movement.getPositionAtStartOfTurn(shooter, window.gamedata.turn);
            }

            let affectingSystems = Array() as unknown as Record<string, number>; // TYPE-ODDITY: an array used as a map keyed by defensiveType
            for (const system of valuesOf(this.systems)) {

                //if (!this.checkIsValidAffectingSystem(system, shipManager.getShipPosition(shooter)))

                if (!this.checkIsValidAffectingSystem(system, shooter, firingPos)) //Marcin Sawicki: change to unit itself...
                    continue;

                /* redirecting - this will be covered by getDefensiveHitChangeMod function itself; it already is in back end!
                            if (system instanceof Shield && mathlib.getDistanceBetweenShipsInHex(shooter, this) === 0 && shooter.flight) {
                                // Shooter is a flight, and the flight is under the shield
                                continue;
                            }
                */

                let mod = system.getDefensiveHitChangeMod(this, shooter, weapon);
                mod = weapon.shieldInteractionDefense(this, shooter, system, mod);

                if (mod > 0) {
                    //Advanced Sensors negate positive (eg. reducing profile) defensive systems' effects operated by less advanced races
                    if ((this.factionAge < 3) && (window.shipManager.hasSpecialAbility(shooter, "AdvancedSensors"))) {
                        mod = 0;
                    }
                }

                if (!(affectingSystems[system.defensiveType])
                    || (affectingSystems[system.defensiveType] as number) < mod) { // truthy, checked on the left
                    affectingSystems[system.defensiveType] = mod;
                }
            }
            /* Chromatic Pulse Driver adaptation - mirrors the server line in BaseShip::getHitChanceMod,
               including its gate: `gamedata.cpdAdaptation` is absent unless a scan has actually landed, so
               an ordinary game pays one property read here and never enters the helper. The helper mutates
               the bucket and hands back what it REALLY removed, which the tooltip shows on its own line. */
            if (window.gamedata && window.gamedata.cpdAdaptation) {
                let cpdRemoved = window.cpdApplyShieldAdaptation(affectingSystems, this, shooter);
                if (outDetail && cpdRemoved) outDetail.shieldAdaptation = cpdRemoved;
            }
            let sum = 0;
            for (let i in affectingSystems) {
                sum += affectingSystems[i] as number; // i is a key of the map
            }
            return sum;
        }, //getHitChangeMod

        //loop through ALL fighters - sample fighter should be enough, but let's loop through all in case of eg. criticals
        //launchPos / outDetail: as getHitChangeMod above.
        getHitChangeModFlight: function getHitChangeModFlight(this: Ship, shooter: Ship, weapon: Weapon, launchPos?: Offset | null, outDetail?: HitChangeDetail | null) {
            let firingPos = null;
            if (weapon.ballistic) { //ballistic weapon uses position fron start of turn; direct fire weapons use ship itself rather than any position - important at range 0!
                firingPos = launchPos || window.shipManager.movement.getPositionAtStartOfTurn(shooter, window.gamedata.turn);
            }

            let affectingSystems = Array() as unknown as Record<string, number>; // TYPE-ODDITY: an array used as a map keyed by defensiveType
            for (const fighter of valuesOf(this.systems)) {
                for (const system of valuesOf(fighter.systems)) {

                    //if (!this.checkIsValidAffectingSystem(system, shipManager.getShipPosition(shooter)))
                    if (!this.checkIsValidAffectingSystem(system, shooter, firingPos)) //Marcin Sawicki: change to unit itself...
                        continue;

                    let mod = system.getDefensiveHitChangeMod(this, shooter, weapon);
                    mod = weapon.shieldInteractionDefense(this, shooter, system, mod);

                    if (mod > 0) {
                        //Advanced Sensors negate positive (eg. reducing profile) defensive systems' effects operated by less advanced races
                        if ((this.factionAge < 3) && (window.shipManager.hasSpecialAbility(shooter, "AdvancedSensors"))) {
                            mod = 0;
                        }
                    }

                    if (!(affectingSystems[system.defensiveType])
                        || (affectingSystems[system.defensiveType] as number) < mod) { // truthy, checked on the left
                        affectingSystems[system.defensiveType] = mod;
                    }
                }
            }
            /* Chromatic Pulse Driver adaptation - mirrors the server line in BaseShip::getHitChanceMod,
               including its gate: `gamedata.cpdAdaptation` is absent unless a scan has actually landed, so
               an ordinary game pays one property read here and never enters the helper. The helper mutates
               the bucket and hands back what it REALLY removed, which the tooltip shows on its own line. */
            if (window.gamedata && window.gamedata.cpdAdaptation) {
                let cpdRemoved = window.cpdApplyShieldAdaptation(affectingSystems, this, shooter);
                if (outDetail && cpdRemoved) outDetail.shieldAdaptation = cpdRemoved;
            }
            let sum = 0;
            for (let i in affectingSystems) {
                sum += affectingSystems[i] as number; // i is a key of the map
            }
            return sum;
        }, //getHitChangeModFlight


        //Marcin Sawicki: this should use shooter, not pos - OR insert pos only if necessary!
        //otherwise serious trouble at range 0
        //checkIsValidAffectingSystem: function(system, pos)
        checkIsValidAffectingSystem: function checkIsValidAffectingSystem(this: Ship, system: ShipSystem, shooter: Ship, pos: Offset | null = null): system is DefensiveSystem {
            if (!system.defensiveType) return false;

            //If the system was destroyed last turn continue
            //(If it has been destroyed during this turn, it is still usable)
            if (system.destroyed) return false;

            //If the system is offline either because of a critical or power management, continue
            if (window.shipManager.power.isOffline(this, system)) return false;

            //if the system has arcs, check that the position is on arc
            if (typeof system.startArc == 'number' && typeof system.endArc == 'number') {

                let tf = window.shipManager.getShipHeadingAngle(this);

                let heading = 0;

                //get the heading of position, not ship (in case ballistic)
                if (pos !== null) {
                    heading = window.mathlib.getCompassHeadingOfPoint(window.shipManager.getShipPosition(this), pos);
                } else {
                    heading = window.mathlib.getCompassHeadingOfShip(this, shooter);
                }

                //if not on arc, continue!
                if (!window.mathlib.isInArc(heading, window.mathlib.addToDirection(system.startArc, tf), window.mathlib.addToDirection(system.endArc, tf))) {
                    return false;
                }
            }

            return true;
        },

        checkShieldGenerator: function checkShieldGenerator(this: Ship) {
            let shieldCapacity = 0;
            let activeShields = 0;

            for (const system of valuesOf(this.systems)) {

                if (system.name == "shieldGenerator") {
                    if (system.destroyed || window.shipManager.power.isOffline(this, system)) {
                        continue;
                    }
                    shieldCapacity = system.output + window.shipManager.power.getBoost(system);
                }

                if (system.name == "graviticShield" && !(system.destroyed || window.shipManager.power.isOffline(this, system))) {
                    activeShields = activeShields + 1;
                }
                if (system.name == "abbaiShieldProjector" && !(system.destroyed || window.shipManager.power.isOffline(this, system))) {
                    activeShields = activeShields + 1;
                }
            }

            return shieldCapacity >= activeShields;
        }

    } as unknown as Ship; // the prototype carries the methods only; the data fields come from each instance

    return Ship;
}
