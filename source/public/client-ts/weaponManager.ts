// Port of client/weaponManager.js (published as window.weaponManager on game.php).
//
// One object literal, as in the legacy file, same keys and order; createWeaponManager() builds a fresh one per
// load. Collaborators are read from window at call time. The file also defined two top-level helpers for the
// hit-chance tooltip (_showHitChanceTooltip/_hideHitChanceTooltip), exported here and published as globals.
// Deliberate, commented changes: targetShip's and setSelfIntercept's loop `var weapon` (re-declared as the loop's
// own key) are one `let` before the loop. ts-client-fixes changed behaviour where marked "ts-client-fixes".
import type { Ship } from './model/ship';
import type { HexCoord } from './types/geometry';
import type { PhpMap } from './types/ship';
import type { Offset } from './model/hexagon/Offset';
import type { Fighter, ShipSystem, Weapon } from './model/shipSystem';
import type { BallisticHitQuery, DamageEntry, FireOrder, HexTargetedFire, IncomingBallistic, IncomingFire } from './types/entries';
import { entriesNewestFirst, firstOf, getFighters, getSystemArray, getSystemAt, itemAt, items, lastOf, valuesOf } from './model/accessors';
import { nullAsZero } from './serverNumbers';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** One line of a hit-chance breakdown, in d20 units; ShipTooltipBallisticsMenu adds a high/low range. */
export interface HitChanceModifier { key: string; label: string; value: number; valueHigh?: number; valueLow?: number; }
/** A line of the 'Other' sub-breakdown (computeShotModifiers' otherDetail). */
export interface HitChanceDetail { label: string; value: number; }
/** What calculateHitChange / calculateRamChance / calculateBoardingAction return. */
export interface HitChanceResult {
    hitChance: number;
    autoHit: boolean;
    isOutOfRange: boolean;
    breakdownReason: string | null; // set on the early returns
    modifiers: HitChanceModifier[];
    note?: string | null; // boarding: the section it attaches to
    _otherDetail: HitChanceDetail[];
}
/** One structure section's attached units (getSectionOccupancy). */
export interface SectionOccupancy { pods: number; claws: number; units: number; }
/** getSectionOccupancy's result: the target's attached units by resolved section, and totals. */
export interface AttachOccupancy { sections: Record<string, SectionOccupancy>; podTotal: number; clawTotal: number; unitTotal: number; clawSections: number[]; }
/** getBoardingAttachInfo's result: the section is known (`certain`) or the server rolls it. */
export type BoardingAttachInfo =
    | { section: number; label: string; reason: string | null; certain: true }
    | { section: null; label: null; reason: string | null; certain: false };
/** The makeResult helpers' options. */
interface HitChanceOpts { autoHit?: boolean; isOutOfRange?: boolean; breakdownReason?: string; modifiers?: HitChanceModifier[]; note?: string; }

export function createWeaponManager() {
return {
    mouseoverTimer: null,
    mouseOutTimer: null,
    mouseoverSystem: null,
    currentSystem: null,
    currentShip: null,
    ramWarning: false,

    getWeaponCurrentLoading: function getWeaponCurrentLoading(weapon: Weapon) {
        return weapon.turnsloaded;
    },

    onModeClicked: function onModeClicked(ship: Ship, system: Weapon) {
        //throw new Error("Route trough phase strategy to get selected ship");
        if (!system) return;

        if (window.gamedata.gamephase != 3 && !system.ballistic && !system.preFires) return;

        if (window.gamedata.gamephase != 1 && system.ballistic) return;

        if (window.gamedata.gamephase != 5 && system.preFires) return;

        if (window.weaponManager.hasFiringOrder(ship, system) && !system.multiModeSplit) return;

        if (window.gamedata.isMyShip(ship)) {

            system.changeFiringMode();

            window.webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });

        }
    },

    onSetModeClicked: function onSetModeClicked(ship: Ship, system: Weapon, mode: number) {
        if (!system) return;

        if (window.gamedata.gamephase != 3 && !system.ballistic && !system.preFires) return;

        if (window.gamedata.gamephase != 1 && system.ballistic) return;

        if (window.gamedata.gamephase != 5 && system.preFires) return;

        if (window.weaponManager.hasFiringOrder(ship, system) && !system.multiModeSplit) return;

        if (window.gamedata.isMyShip(ship)) {
            system.setFiringMode(mode);
            window.webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
        }
    },

    onSetModeAllClicked: function onSetModeAllClicked(ship: Ship, system: ShipSystem, mode: number) {
        if (!system) return;

        if (window.gamedata.gamephase != 3 && !system.ballistic && !system.preFires) return;
        if (window.gamedata.gamephase != 1 && system.ballistic) return;
        if (window.gamedata.gamephase != 5 && system.preFires) return;

        let modeSet = mode;
        //set this mode on ALL similar weapons that aren't declared and can change firing mode
        let allWeapons: Weapon[] = [];
        if (ship.flight) {
            allWeapons = getFighters(ship)
                .map((fighter: Fighter) => fighter.systems)
                .reduce((all: ShipSystem[], weapons: ShipSystem[]) => all.concat(weapons), [] as ShipSystem[])
                .filter((system: ShipSystem): system is Weapon => system.weapon as boolean);
        } else {
            allWeapons = getSystemArray(ship).filter((system: ShipSystem): system is Weapon => system.weapon as boolean);
        }
        //group by BASE displayName so paired Kirishiac weapons ('...A'/'...B') count as one type
        let baseName = window.weaponManager.stripPairingSuffix(system.displayName);
        let similarWeapons = new Array();
        for (let i = 0; i < allWeapons.length; i++) {
            if (baseName === window.weaponManager.stripPairingSuffix((allWeapons[i] as Weapon).displayName)) {
                if (system.weapon) {
                    similarWeapons.push(allWeapons[i]);
                }
            }
        }

        for (let i = 0; i < similarWeapons.length; i++) {
            let weapon = similarWeapons[i];

            if (window.weaponManager.hasFiringOrder(ship, weapon) && !weapon.multiModeSplit) continue;

            if (weapon.firingMode == modeSet) continue;
            //A weapon whose own selector is hidden (e.g. a Sustained weapon mid-sequence) must not be
            //switched by a right-click on a sibling's grid either.
            if (weapon.hideFiringModeSelector) continue;
            //Replicate canChangeFiringMode logic
            if (!((window.gamedata.gamephase === 1 && weapon.ballistic) || (window.gamedata.gamephase === 5 && weapon.preFires) || (window.gamedata.gamephase === 3 && !weapon.ballistic && !weapon.preFires))) continue;

            //Check if mode exists for this weapon
            if (weapon.firingModes[modeSet]) {
                weapon.setFiringMode(modeSet);
            }
        }

        window.webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
    },

    cancelFire: function cancelFire(ship: Ship, system: Weapon) {
        window.weaponManager.removeFiringOrder(ship, system);
        // ts-client-fixes: legacy called ballistics.updateList() here, a global that no longer exists (it threw, so shipStatusChanged never ran)
        window.gamedata.shipStatusChanged(ship);
    },

    unSelectWeapon: function unSelectWeapon(ship: Ship, weapon: Weapon) {
        for (let i = window.gamedata.selectedSystems.length - 1; i >= 0; i--) {
            if (window.gamedata.selectedSystems[i] == weapon) {
                window.gamedata.selectedSystems.splice(i, 1);
            }
            /* Cleaned 19.8.25 - DK		
            if (weapon.duoWeapon) {
                for (var j in weapon.weapons) {
                    var subweapon = weapon.weapons[j];

                    weaponManager.unSelectWeapon(ship, subweapon);
                }
            }
            */
        }

        //JUMP_POINTS_PLAN.md Stage 2b: a pending vortex declaration belongs to the engine that is
        //SELECTED, so deselecting it abandons the transaction exactly as clicking away on the map
        //does. Hooked here rather than at the weapon-list icon because this is the choke point
        //every deselect route funnels through - the icon toggle, selecting another ship, and the
        //phase teardown sweep alike. No-op for every other weapon and whenever nothing is pending.
        if (window.UI && window.UI.vortexFacing) window.UI.vortexFacing.closeForWeapon(weapon);

        window.webglScene.customEvent('SystemDataChanged', { ship: ship, system: weapon });
    },

    /* HOMING MISSILE (HOMING_MISSILE_PLAN.md): is this fire order a missile ALREADY IN THE AIR,
       coming round for another pass, rather than something this player declared?

       It sits on the launcher's fireOrders exactly like a fresh launch, and since 2026-09-03 it is
       there from Initial Orders onward - which is the whole point, both sides should be looking at
       an incoming missile while they plan the turn. But the player did not order it and cannot
       change it: the server built it and the row is already in the database. So every place that
       asks "has this weapon been given an order this turn" has to answer NO for it, or the rack
       reads as fired, cannot be taken offline, cannot be powered down, and - the one that actually
       loses information - has its in-flight missile silently spliced away by removeFiringOrder the
       moment the player declares a new launch with the same rack.

       This mirrors AmmoMissileRackS::firedOnTurn on the server, which excludes the same orders from
       the same question for the same reason. */
    isHomingReattack: function isHomingReattack(fire?: FireOrder): fire is FireOrder & { damageclass: 'HomingMissile' } {
        return !!fire && fire.damageclass === 'HomingMissile';
    },

    checkConflictingFireOrder: function checkConflictingFireOrder(ship: Ship, weapon: Weapon, alert?: boolean) {
        let p: Ship | Fighter = ship; // the ship, or a flight's craft carrying the weapon
        if (ship.flight) {
            p = window.shipManager.systems.getFighterBySystem(ship, weapon.id) as Fighter; // TYPE-ODDITY: undefined when no craft carries it (p.systems then throws)
        }

        for (const system of valuesOf(p.systems)) {
            if (system.id == weapon.id) continue; //can't conflict itself

            if (window.weaponManager.hasFiringOrder(ship, system)) {
                /*I make it so guns prevent guns from firing, but not missiles - and vice versa*/
                if ((weapon.exclusive || system.exclusive) && weapon.ballistic == system.ballistic) {
                    if (alert) (window.confirm as typeof confirm).error("You cannot fire <b>" + weapon.displayName + "</b> and <b>" + system.displayName + "</b> together!");
                    return true;
                }
            }
        }

        return false;
    },

    /* ⭐ WALKERS_OF_SIGMA_PLAN.md §3.13 (Stage 14), D16 - FLIGHT-WIDE WEAPON EXCLUSIVITY.
       Weapons that share a `flightExclusiveGroup` string may not both be fired by one FLIGHT in one
       turn: if any Mapmaker fires its Medium Lightning Array, no Mapmaker may fire its Light
       Chromatic Pulsar, and the reverse.

       ⚠️ WHY checkConflictingFireOrder ABOVE CANNOT EXPRESS THIS. That one narrows to the CRAFT
       (getFighterBySystem) before it looks, which is right for the `exclusive` flag it enforces - a
       fighter's own two mounts - and wrong here: it would happily let probe #2 fire the pulsar while
       probe #1 fired the array, which is exactly the combination the rule forbids. So this walks the
       flight's craft instead, and asks nothing of a non-flight.

       Same kind never conflicts with same kind (six arrays firing together IS the weapon). Returns
       null when the declaration is allowed, or an HTML reason string when it is blocked - the same
       contract getLinkedFiringBlock uses, and it shares that caller's one-popup-per-click guard.

       ⚠️ OFFENSIVE ORDERS ONLY, and hasFiringOrder() is therefore the wrong question: it answers
       true for a manual 'intercept' order and for a selfIntercept marker as well. D16 is a rule
       about FIRING - a probe that has committed its pulsar to interception has not fired it - and
       the server's own test (MedLightningArrayFtr::planFlightVolley) filters to type 'normal'.
       Asking the looser question here would refuse a declaration the server then allows.

       Free for every other weapon in the game: `flightExclusiveGroup` is declared on the two
       Mapmaker classes only, so the first line returns for everything else. */
    getFlightExclusivityBlock: function getFlightExclusivityBlock(shooter: Ship, weapon: Weapon) {
        if (!weapon || !weapon.flightExclusiveGroup) return null;
        if (!shooter || !shooter.flight) return null;

        let hasOffensiveOrder = function (sys: ShipSystem) {
            for (const fire of valuesOf(sys.fireOrders)) {
                if (fire.weaponid != sys.id || fire.turn != window.gamedata.turn || fire.rolled) continue;
                if (fire.type === 'intercept' || fire.type === 'selfIntercept') continue;
                if (window.weaponManager.isHomingReattack(fire)) continue; //in flight, not declared
                return true;
            }
            return false;
        };

        for (const craft of valuesOf(shooter.systems)) {
            if (!craft || !craft.systems) continue;

            for (const sys of valuesOf(craft.systems)) {
                if (!sys || sys.id == weapon.id) continue;
                if (sys.flightExclusiveGroup !== weapon.flightExclusiveGroup) continue;
                if (sys.name === weapon.name) continue; //the same weapon on another craft - that is the point
                if (!hasOffensiveOrder(sys)) continue;

                return "This flight cannot fire its <b>" + weapon.displayName + "</b> and its <b>"
                     + sys.displayName + "</b> in the same turn.";
            }
        }
        return null;
    },

    //Smallest angular separation (0-180 deg) between two units as seen from a common observer.
    //Used by the firing-link "within N degrees" rule (Vree linked primaries).
    getBearingSeparation: function getBearingSeparation(observer: Ship, unitA: Ship, unitB: Ship) {
        let a = window.mathlib.getCompassHeadingOfShip(observer, unitA);
        let b = window.mathlib.getCompassHeadingOfShip(observer, unitB);
        return window.weaponManager.getHeadingSeparation(a, b);
    },

    //Smallest angular separation (0-180 deg) between two compass headings.
    getHeadingSeparation: function getHeadingSeparation(a: number, b: number) {
        let diff = Math.abs(a - b) % 360;
        return diff > 180 ? 360 - diff : diff;
    },

    //Compass heading, as seen from $firingUnit, of whatever a fire order is AIMED AT — a target
    //ship (targetid > 0) or the target HEX of a hex-targeted order (targetid -1 with x/y set,
    //e.g. Antimatter Shredder mode 1). Null if the order aims at neither (self-intercept, or a
    //target ship that is no longer in gamedata).
    //
    //This is what lets the firing-link rule treat a hex order like any other: a turret is one
    //mount, so where its hex-targeting weapon is pointed constrains its mate exactly as a ship
    //target would, and vice versa. Before this, hex orders were skipped entirely and a Vree
    //turret's Shredder and Cannon could point in completely opposite directions.
    getFireOrderBearing: function getFireOrderBearing(firingUnit: Ship, fo?: FireOrder) {
        if (!fo) return null;
        if (fo.targetid > 0) {
            let target = window.gamedata.getShip(fo.targetid);
            return target ? window.mathlib.getCompassHeadingOfShip(firingUnit, target) : null;
        }
        if (fo.x !== undefined && fo.x !== null && fo.y !== undefined && fo.y !== null) {
            return window.mathlib.getCompassHeadingOfPoint(
                window.shipManager.getShipPosition(firingUnit), new window.hexagon.Offset(fo.x as number, fo.y as number)); // TYPE-ODDITY: x/y may arrive as strings (FireOrder.x is number | string)
        }
        return null;
    },

    //Human-readable name for what a fire order is aimed at, for the "blocked" message.
    getFireOrderAimLabel: function getFireOrderAimLabel(fo: FireOrder) {
        if (!fo) return 'its paired target';
        if (fo.targetid > 0) return (window.gamedata.getShip(fo.targetid) || {}).name || 'its paired target';
        if (fo.x !== undefined && fo.y !== undefined) return 'the hex at ' + fo.x + ',' + fo.y;
        return 'its paired target';
    },

    //Firing-link ("linkedFiringGroup") enforcement, evaluated AT TARGETING TIME (not at commit).
    //Weapons sharing a non-null linkedFiringGroup ON THE SAME PARENT UNIT constrain each other:
    //once a sibling in the group has declared a fire order this turn, the others are limited by it.
    //  - linkedFiringSpread == null : all members must fire at the SAME target unit (Thunderbolt's
    //                                 twin missile racks).
    //  - linkedFiringSpread == N    : each member's target must lie within N degrees of every
    //                                 already-targeted sibling's target, measured from the firing
    //                                 unit (Vree linked primaries = 60; their 360-degree turrets
    //                                 mean weapon arcs can't express this restriction themselves).
    //Scope is per-fighter for flights (each fighter's group is independent, so different fighters in
    //a flight may pick different targets) and whole-ship otherwise. The FIRST member to declare is
    //always free.
    //
    //HEX ORDERS COUNT, in both directions (angular-spread groups only): a hex-targeted weapon on the
    //turret (Antimatter Shredder mode 1) both CONSTRAINS its mate and IS CONSTRAINED by it — the
    //turret is one physical mount, so it can only point one way. Pass `candidateHex` (a hexagon
    //Offset) instead of `candidateTarget` when the candidate is a hex. Self-intercept orders, and
    //orders whose target ship has vanished, still never constrain (no resolvable bearing).
    //The same-unit rule (spread == null, Thunderbolt twin racks) is deliberately left ship-only —
    //those groups contain no hex weapons and "same target UNIT" has no meaning for a hex.
    //
    //Returns null when the candidate is allowed, or an HTML reason string when blocked.
    getLinkedFiringBlock: function getLinkedFiringBlock(firingUnit: Ship, weapon: Weapon, candidateTarget: Ship | null, candidateHex?: Offset) { // TYPE-ODDITY: candidateTarget is null only with a candidateHex (byHex), where its id is not read
        if (!weapon.linkedFiringGroup) return null;

        let siblings: ShipSystem[] | PhpMap<ShipSystem>; // a craft's or the ship's systems (array or id-keyed map)
        if (firingUnit.flight) {
            let fighter = window.shipManager.systems.getFighterBySystem(firingUnit, weapon.id);
            siblings = fighter ? fighter.systems : [];
        } else {
            siblings = firingUnit.systems;
        }

        let spread = weapon.linkedFiringSpread;
        let byHex = (candidateHex !== undefined && candidateHex !== null);

        //Bearing of the candidate aim point, measured from the firing unit — the common currency
        //the spread rule compares in, whether the candidate is a ship or a hex.
        let candidateBearing: number | null = null;
        if (spread != null) {
            candidateBearing = byHex
                ? window.mathlib.getCompassHeadingOfPoint(window.shipManager.getShipPosition(firingUnit), candidateHex as Offset) // byHex: candidateHex is set
                : window.mathlib.getCompassHeadingOfShip(firingUnit, candidateTarget);
        }

        for (const sib of valuesOf(siblings)) {
            if (!sib || sib.id == weapon.id) continue; //can't link to itself
            if (sib.linkedFiringGroup !== weapon.linkedFiringGroup) continue;

            for (const fo of valuesOf(sib.fireOrders)) {
                if (fo.turn != window.gamedata.turn || fo.rolled) continue;

                if (spread == null || spread === undefined) {
                    //Same-target-UNIT rule: ship orders only, and only a ship candidate can satisfy
                    //or violate it — "the same target UNIT" is meaningless for a hex, so a hex
                    //candidate is left unconstrained here rather than blocked outright. (No such
                    //group contains a hex weapon today; this just keeps the rule honest.)
                    if (byHex || !(fo.targetid > 0)) continue;
                    if (fo.targetid == (candidateTarget as Ship).id) continue; //same unit is always allowed
                    let lockedName = window.weaponManager.getFireOrderAimLabel(fo);
                    return "<b>" + weapon.displayName + "</b> must fire at the same target as its paired weapon (<b>" + lockedName + "</b>).";
                }

                //Angular-spread rule: any order with a resolvable bearing constrains, hex included.
                if (!byHex && fo.targetid == (candidateTarget as Ship).id) continue; //same unit is always allowed
                let sibBearing = window.weaponManager.getFireOrderBearing(firingUnit, fo);
                if (sibBearing === null || candidateBearing === null) continue;

                if (window.weaponManager.getHeadingSeparation(candidateBearing, sibBearing) > spread) {
                    let aimLabel = window.weaponManager.getFireOrderAimLabel(fo);
                    return "<b>" + weapon.displayName + "</b>" + (byHex ? "'s target hex" : "'s target")
                        + " must be within " + spread + "° of its paired weapon’s target (<b>" + aimLabel + "</b>).";
                }
            }
        }
        return null;
    },

    //Bearing (from $firingUnit) of the first live order declared this turn by a system — ship
    //target OR target hex. Null if the system has no such order.
    getFirstLiveOrderBearing: function getFirstLiveOrderBearing(firingUnit: Ship, system?: ShipSystem) {
        if (!system || !system.fireOrders) return null;
        for (const fo of valuesOf(system.fireOrders)) {
            if (fo.turn != window.gamedata.turn || fo.rolled) continue;
            let bearing = window.weaponManager.getFireOrderBearing(firingUnit, fo);
            if (bearing !== null) return bearing;
        }
        return null;
    },

    //The BEARING this weapon's linked group is committed to this turn — from THIS weapon's own
    //declared order if it has one, otherwise from a sibling's (same linkedFiringGroup, same parent
    //unit). Null if no member has declared. For an angular-spread group this is the centre of the
    //weapon's reduced allowed arc. Used by ShipIcon.showWeaponArc to draw the reduced arc on hover -
    //both for a sibling-locked weapon AND for a weapon that has itself locked a firing order. (Groups
    //are two-weapon turrets in practice, so the first committed member is the relevant one.)
    //A bearing rather than a target ship, so a hex-targeted order (Antimatter Shredder mode 1)
    //centres the wedge just as a ship target does.
    getLinkedGroupDeclaredBearing: function getLinkedGroupDeclaredBearing(firingUnit: Ship, weapon: Weapon) {
        if (!weapon.linkedFiringGroup) return null;

        //Prefer this weapon's own committed order, so a locked weapon shows the wedge on its own aim.
        let own = window.weaponManager.getFirstLiveOrderBearing(firingUnit, weapon);
        if (own !== null) return own;

        let siblings: ShipSystem[] | PhpMap<ShipSystem>; // a craft's or the ship's systems (array or id-keyed map)
        if (firingUnit.flight) {
            let fighter = window.shipManager.systems.getFighterBySystem(firingUnit, weapon.id);
            siblings = fighter ? fighter.systems : [];
        } else {
            siblings = firingUnit.systems;
        }

        for (const sib of valuesOf(siblings)) {
            if (!sib || sib.id == weapon.id) continue;
            if (sib.linkedFiringGroup !== weapon.linkedFiringGroup) continue;
            let b = window.weaponManager.getFirstLiveOrderBearing(firingUnit, sib);
            if (b !== null) return b;
        }
        return null;
    },

    //Is this firing mode actually fireable? A mode whose entire fireControlArray
    //entry is null (e.g. AMMO_DUM Dummy Missiles) can never fire, so it must not
    //count as live ammo. Detect by null FC rather than by mode name so any future
    //unfireable ammo is handled automatically.
    isFireableMode: function isFireableMode(weapon: Weapon, mode: string) {
        if (!weapon.fireControlArray) return true; //no per-mode FC info: assume fireable
        let fc = weapon.fireControlArray[mode];
        if (fc == null) return true; //no entry for this mode: don't exclude it
        //all three FC slots (fighter/<medium/<capital) null -> unfireable
        return !(fc[0] === null && fc[1] === null && fc[2] === null);
    },

    //Total fireable rounds available to an AmmoMagazine-fed weapon, across all of
    //its firing modes, drawn from the owning unit's ammoMagazine. Excludes modes
    //that can never fire (see isFireableMode). Returns null if this unit has no
    //magazine (weapon is not magazine-fed after all).
    getMagazineFireableAmmo: function getMagazineFireableAmmo(unit: Ship | undefined, weapon: Weapon) {
        if (!unit || !unit.systems) return null;

        let magazine: ShipSystem | null = null;
        for (const system of valuesOf(unit.systems)) {
            if (system.name == "ammoMagazine") { magazine = system; break; }
        }
        if (!magazine || !magazine.ammoCountArray) return null;

        let total = 0;
        for (let mode in weapon.firingModes) {
            if (!window.weaponManager.isFireableMode(weapon, mode)) continue; //skip dummy/unfireable modes
            let modeName = weapon.firingModes[mode];
            let count = magazine.ammoCountArray[modeName];
            if (typeof count === "number" && count > 0) total += count;
        }
        return total;
    },

    checkOutOfAmmo: function checkOutOfAmmo(ship: Ship, weapon: Weapon, silent?: boolean): boolean {

        let p: Any = ship; // the ship, or a flight's craft carrying the weapon
        if (ship.flight) {
            p = window.shipManager.systems.getFighterBySystem(ship, weapon.id);
        } else {
            return window.weaponManager.checkOutOfAmmoShip(ship, weapon, silent);
        }

        if (weapon.hasOwnProperty("ammunition")) {
            if ((weapon.ammunition as number) > 0) { // hasOwnProperty("ammunition") checked above
                return false;
            } else {
                //(window.confirm as typeof confirm).error("This fighter gun is out of ammunition.");
                if (!silent) (window.confirm as typeof confirm).error("This weapon is out of ammunition.");
                return true;
            }
        }

        //modern AmmoMagazine-fed weapons: ammo lives centrally in the fighter's magazine
        if (weapon.checkAmmoMagazine) {
            let available = window.weaponManager.getMagazineFireableAmmo(p, weapon);
            if (available !== null && available <= 0) {
                if (!silent) (window.confirm as typeof confirm).error("This weapon is out of ammunition.");
                return true;
            }
            return false;
        }

        for (const system of valuesOf(p.systems)) {
            if (system.id != weapon.id) continue;

            if (system.missileArray) {
                //any firing mode with rounds remaining means the rack can still fire
                for (let j in system.missileArray) {
                    let missile = system.missileArray[j];
                    if (missile.amount > 0) return false;
                }
                if (!silent) (window.confirm as typeof confirm).error("This missile rack is out of ammo.");
                return true;
            }
        }

        return false;
    },


    //checks whether a shipborne weapon has ran out of ammo
    checkOutOfAmmoShip: function checkOutOfAmmoShip(ship: Ship, weapon: Weapon, silent?: boolean): boolean {
        if (ship.flight) {
            return window.weaponManager.checkOutOfAmmo(ship, weapon, silent);
        }

        if (weapon.hasOwnProperty("ammunition")) {
            if ((weapon.ammunition as number) > 0) { // hasOwnProperty("ammunition") checked above
                return false;
            } else {
                if (!silent) (window.confirm as typeof confirm).error("This weapon is out of ammunition.");
                return true;
            }
        }

        //modern AmmoMagazine-fed weapons: ammo lives centrally in the ship's magazine
        if (weapon.checkAmmoMagazine) {
            let available = window.weaponManager.getMagazineFireableAmmo(ship, weapon);
            if (available !== null && available <= 0) {
                if (!silent) (window.confirm as typeof confirm).error("This weapon is out of ammunition.");
                return true;
            }
            return false;
        }

        return false;
    },


    selectWeapon: function selectWeapon(ship: Ship, weapon: Weapon) {
        if (window.weaponManager.checkOutOfAmmo(ship, weapon)) {
            return;
        }

        if (window.weaponManager.checkConflictingFireOrder(ship, weapon, true)) { //legacy passes the global window.alert here: a truthy flag, so the conflict is reported
            return;
        }

        //WALKERS §3.18 (Stage 20): a Walker jump drive is a legacy drive, so autoFireOnly - but it may be
        //selected in Initial Orders to declare an abduction. Asked of the drive, not by relaxing the flag.
        //D63: that includes a drive RECHARGING after an abduction it may still continue, hence before isLoaded.
        let abductionSelect = typeof weapon.canSelectForAbduction === 'function' && weapon.canSelectForAbduction(ship);

        if (!window.weaponManager.isLoaded(weapon) && !abductionSelect)
            return;

        if (window.shipManager.power.isOffline(ship, weapon)) {
            return;
        }

        if (window.shipManager.systems.isDestroyed(ship, weapon)) {
            return;
        }

        if (weapon.stowed && weapon.stowedArcStart == null) return; //stowed weapons with a stowed arc set (Kirishiac Heavy Orbital) remain operational

        if (weapon.autoFireOnly && !abductionSelect) return; //this is auto-fire only weapon, should not be fired manually!

        //a ballistic weapon on a craft with a Ramming Prow may not be used (user ruling 2026-11-01; Weapon::fitRamProw)
        if (weapon.ramProw && weapon.ballistic) return;

        //An Ancient ship jumping out this turn may not fire (JumpEngine::$ancientJump). Setting the
        //jump already withdrew its orders (JumpEngine.onBoostIncrease); this stops new ones, and the
        //server withdraws anything that gets past both (Firing::withdrawFireFromJumpingUnits). A ram
        //is a collision, not firing, and the server lets it stand, so it is not refused here either.
        if (!weapon.isRammingAttack && window.shipManager.movement.isJumpFireForbidden(ship)) return;

        /* WALKERS_OF_SIGMA_PLAN.md 3.14a (Stage 19, user ruling 2026-09-12): a ship riding a Docking
           Bay's aft through its two-turn procedure may not fire either - it is a ship under tow,
           steering nothing, with its arcs bolted to another hull. Same shape and same exclusion as
           the jump refusal above (a ram is a collision, not firing), and the same backstop behind
           it: Firing::withdrawFireFromDockingRiders drops anything that gets past this.
           ⚠️ shipManager.isDockingRider, NOT `ship.attached` - a breaching pod's host wears that
           too, and a boarded ship is emphatically still allowed to shoot. */
        if (!weapon.isRammingAttack && window.shipManager.isDockingRider(ship)) return;

        /* NEBULA_PLAN.md #14 - "Electromagnetic weapons do not function unless mounted on advanced race ships", in the
           weapon's current mode (three BSG missiles mix EM and non-EM modes). `ship` is the unit - the flight, for a
           fighter's weapon. Said with a passive notice, since nothing else shows why the click did nothing; the server
           rejects anything that gets past (Firing::validateFireOrders). */
        if (window.nebula && window.nebula.isActive() && window.nebula.isEmDisabled(ship, weapon, weapon.firingMode)) {
            if (window.savedOrders && typeof window.savedOrders.showNotice === 'function') {
                window.savedOrders.showNotice('Electromagnetic weapons do not function in a nebula.');
            }
            return;
        }

        //Spent & locked Gravitic Augmenter: already committed its order for the turn and is outside
        //that order's declaration phase — block re-selection from every path (icon click, select-all,
        //right-click) at this single chokepoint.
        if (typeof weapon.isSpentLocked === 'function' && weapon.isSpentLocked()) return;

        //Declared against meteors in Initial Orders: committed for the whole turn (METEOR_DEFENCE_PLAN.md
        //D1) - it may neither fire nor intercept. Same single chokepoint as the lock above.
        if (window.weaponManager.hasMeteorDefence(ship, weapon)) return;


        //(legacy has a flight-only loop here that tests `i < ship.systems.systems` - undefined, so it never ran: removed)
        //⚠️ ORDER MATTERS, TWICE OVER.
        //
        //`WeaponSelected` goes FIRST because the phase strategies answer it by switching the
        //selected ship, and setSelectedShip -> deselectShip clears gamedata.selectedSystems on the
        //way out of the old one. Push before the event and the weapon the player just clicked is
        //swept away again whenever they click a weapon on a ship that was not already selected -
        //DK 6.25, "friendly fighter flight is selected unit". So the push stays after it.
        //
        //Which leaves every listener reading a selection that does NOT yet contain this weapon,
        //and that is what SystemDataChanged below is for. unSelectWeapon has always fired it AFTER
        //splicing, so the deselect path notified with correct state while the select path notified
        //with stale state - deselecting a weapon updated the tooltip's TARGETING list and
        //reselecting it did nothing until some other click came along (user report 2026-08-24).
        //Firing it here makes the two paths symmetric: state first, notification second.
        window.webglScene.customEvent('WeaponSelected', { ship: ship, weapon: weapon });
        window.gamedata.selectedSystems.push(weapon);
        window.webglScene.customEvent('SystemDataChanged', { ship: ship, system: weapon });
    },

    isSelectedWeapon: function isSelectedWeapon(weapon: Weapon) {
        if (window.$.inArray(weapon, window.gamedata.selectedSystems) >= 0) return true;

        return false;
    },

    //For use if we allow targeting allies to toggle type of tooltips - DK
    hasShipWeaponsSelected: function hasShipWeaponsSelected() {
        return window.gamedata.selectedSystems.some(function (system: ShipSystem) {
            //return system instanceof Weapon && system.targetsShips === true;
            return system instanceof window.Weapon && system.hextarget !== true;
        });
    },

    //Paired Kirishiac-family weapons (Antigravity Beam, Hypergraviton Beam, Lightning Gun,
    //Proximity Launcher/Laser, Gravitic Augmenter, Phased Gravitic Torpedo, ...) append a
    //per-instance pairing letter to displayName, e.g. 'Antigravity Beam A' / 'Antigravity Beam B'.
    //"apply to all similar weapons" groups by displayName, so without stripping that suffix each
    //weapon only ever matched itself. Pairings are always a single trailing ' <UPPERCASE LETTER>'
    //(assigned as ' ' . $pairing in the server ship blueprints); no normal weapon displayName ends
    //in a lone capital, so this is safe. Returns the base name for grouping.
    stripPairingSuffix: function stripPairingSuffix(displayName?: string) {
        if (typeof displayName !== 'string') return displayName;
        return displayName.replace(/ [A-Z]$/, '');
    },

    selectAllWeapons: function selectAllWeapons(ship: Ship, system: Weapon, touchToggleOverride: boolean | string) { // or "forceSelect" (SystemInfoButtons)
        if (!window.gamedata.isMyShip(ship)) {
            return;
        }
        let array: Weapon[] = [];
        let systems: Weapon[] = [];
        if (ship.flight) {
            systems = getFighters(ship)
                .map((fighter: Fighter) => fighter.systems)
                .reduce((all: ShipSystem[], weapons: ShipSystem[]) => all.concat(weapons), [] as ShipSystem[])
                .filter((system: ShipSystem): system is Weapon => system.weapon as boolean);
        } else {
            systems = getSystemArray(ship).filter((system: ShipSystem): system is Weapon => system.weapon as boolean);
        }

        //group by BASE displayName so paired Kirishiac weapons ('...A'/'...B') count as one type
        let baseName = window.weaponManager.stripPairingSuffix(system.displayName);
        array = systems.filter(function (weapon) { return window.weaponManager.stripPairingSuffix(weapon.displayName) === baseName });

        let currentWasSelected = window.weaponManager.isSelectedWeapon(system); //all others affected weapons will have state set the same as current!

        if (touchToggleOverride === "forceSelect") {
            currentWasSelected = false; // Always select
        } else if (touchToggleOverride === "forceDeselect") {
            currentWasSelected = true; // Always unselect
        } else if (touchToggleOverride === true) {
            let selectable = array.filter(function (w) {
                if (w.destroyed) return false;
                if (window.gamedata.gamephase != 3 && !w.ballistic && !w.preFires) return false;
                if (window.gamedata.gamephase != 1 && w.ballistic) return false;
                if (window.gamedata.gamephase != 5 && w.preFires) return false;
                if (window.weaponManager.hasFiringOrder(ship, w) && !w.canSplitShots && !w.hasSpecialTargeting) return false;
                return true;
            });

            if (selectable.length > 0) {
                let allSelected = selectable.every(function (w) { return window.weaponManager.isSelectedWeapon(w); });
                currentWasSelected = allSelected;
            }
        }

        for (let i = 0; i < array.length; i++) {
            let system = array[i] as Weapon;

            if (window.gamedata.waiting) return;

            if (window.shipManager.isDestroyed(ship) || window.shipManager.isAdrift(ship)) {
                return;
            }

            if (system.destroyed) {
                continue;
            }


            if (system.weapon) {
                if (window.gamedata.gamephase != 3 && !system.ballistic && !system.preFires) continue; //improper at this moment
                if (window.gamedata.gamephase != 1 && system.ballistic) continue;	//improper at this moment
                if (window.gamedata.gamephase != 5 && system.preFires) continue;	//improper at this moment                
                if (window.weaponManager.hasFiringOrder(ship, system) && !system.canSplitShots && !system.hasSpecialTargeting) continue;//already declared, do not touch it! (special-targeting weapons may be re-clicked to edit)

                if (currentWasSelected) {//unselect
                    if (window.weaponManager.isSelectedWeapon(system)) window.weaponManager.unSelectWeapon(ship, system);
                } else {//select
                    if (!window.weaponManager.isSelectedWeapon(system)) window.weaponManager.selectWeapon(ship, system);
                }
            }

        }
    },

    // Build hover-tooltip text from a calculateHitChange result.
    // Returns '' when there is nothing to show.
    buildHitChanceTooltipText: function buildHitChanceTooltipText(result?: HitChanceResult) {
        if (!result) return '';
        if (result.breakdownReason) return result.breakdownReason;
        if (!result.modifiers || result.modifiers.length === 0) return '';
        function fmtPct(value: number, key: string) {
            let pct = Math.round(value * 5 * 10) / 10; //one-decimal %, trailing .0 dropped by toString
            let sign = (pct > 0 && key !== 'base') ? '+' : ''; //base is the starting value, not a modifier; +0 shown as 0
            return sign + pct + '%';
        }
        let lines = ['Hit chance: ' + result.hitChance + '%'];
        for (let i = 0; i < result.modifiers.length; i++) {
            let m = result.modifiers[i] as HitChanceModifier;
            //A modifier may carry a value range (valueHigh/valueLow, d20 units) - e.g. the
            //cumulative split penalty spread across already-locked shots - rendered "high to low".
            if (typeof m.valueHigh === 'number' && typeof m.valueLow === 'number' && m.valueHigh !== m.valueLow) {
                lines.push('• ' + m.label + ': ' + fmtPct(m.valueHigh, m.key) + ' to ' + fmtPct(m.valueLow, m.key));
            } else {
                lines.push('• ' + m.label + ': ' + fmtPct(m.value, m.key));
            }
        }
        //Free-text footer that is not a percentage - boarding uses it to name the structure
        //section the unit will attach to.
        if (result.note) lines.push(result.note);
        return lines.join('\n');
    },

    // Attach the hit-chance hover-tooltip delegated handlers to a container.
    // We bind locally rather than on document because the parent ShipTooltip
    // element calls stopPropagation() on mouseover/out, which would otherwise
    // eat the bubbled event before it reaches document.
    attachHitChanceTooltipDelegation: function attachHitChanceTooltipDelegation($el: JQuery<HTMLElement>) {
        $el.off('.hitchance')
           .on('mouseenter.hitchance touchstart.hitchance', '.hit-chance-tooltip', window._showHitChanceTooltip)
           .on('mouseleave.hitchance touchend.hitchance touchmove.hitchance', '.hit-chance-tooltip', window._hideHitChanceTooltip);
    },

    targetingShipTooltip: function targetingShipTooltip(selectedShip: Ship, ship: Ship, e: JQuery<HTMLElement>, calledid?: number | null) {
        //e.find(".shipname").html(ship.name);
        let f = window.$(".targeting", e);
        f.html("");

        window.weaponManager.attachHitChanceTooltipDelegation(f);

        if (window.gamedata.selectedSystems.length === 0) {
            return;
        }

        /* One row per weapon - identical ones grouped, see the end of this function
           (SHIP_TOOLTIP_REDESIGN_PLAN.md Stage 4, §14.9): weapon | mode | hit chance,
           with no "Approx:" - every number in the last column is a hit chance. A weapon that cannot
           shoot shows its reason across the last two columns instead; the reason keeps its old
           class, so it keeps its old colour. */
        function row(weaponName: string, statusClass: string, statusText: string) {
            return '<div class="tt-row"><span class="weapon" title="' + String(weaponName).replace(/"/g, "&quot;") + '">' + weaponName + '</span>'
                + '<span class="' + statusClass + ' tt-status">' + statusText + '</span></div>';
        }

        /* The "-PORT-" side line that used to open this list is the ship card's Facing now
           (SHIP_TOOLTIP_REDESIGN_PLAN.md §4.4: "TARGETING list incl. -PORT- side line -> From
           <sel> Facing"), read from the same getShipHittingSide, in the "From" section above. */

        /* Boarding attaches to the section its ENTRY HEX EDGE points at, not to whichever arc
           the bearing happens to fall in, so name that one section. Without this the player was
           left to guess from the incoming-fire arcs above - and on a six-section base those list
           THREE candidates. Outside the calledid guard on purpose: a Sabotage boarding action is
           a called shot, and where it attaches still matters. */
        if (!ship.flight && !ship.mine && ship.shipSizeClass != 5) {
            let hasBoarding = false;
            for (const selected of window.gamedata.selectedSystems) {
                if (selected.isBoardingAction) { hasBoarding = true; break; }
            }
            if (hasBoarding) {
                let attach = window.weaponManager.getBoardingAttachInfo(selectedShip, ship);
                let attachHtml;
                if (attach.reason !== null) {
                    attachHtml = attach.certain
                        ? 'BOARDING ' + attach.label.toUpperCase() + ': ' + attach.reason
                        : 'BOARDING: no free section on target';
                } else if (attach.certain) {
                    attachHtml = 'BOARDING: attaching to ' + attach.label.toUpperCase();
                } else {
                    attachHtml = 'BOARDING: section rolled by server (two sections tie)';
                }
                window.$('<div class="tt-line"><span class="weapon">' + attachHtml + '</span></div>').appendTo(f);
            }
        }

        //var blockedLosHex = weaponManager.getBlockedHexes(); //Are there any blocked hexes, no point checking if no.
        let blockedLosHex = window.gamedata.blockedHexes; //Are there any blocked hexes, no point checking if no.        
        let loSBlocked = false; //Default to LoS not blocked.
        let skinDanceBlocked: string | null = null;
        // Attached pod logic
        let attachedUnitHidden = false;
        // Host targeting Pod restriction
        if (selectedShip.hasAttached && selectedShip.hasAttached[ship.id] !== undefined) {
            attachedUnitHidden = true; // Parent cannot target the attached pod
        }
        if (ship.attached && Object.keys(ship.attached).length > 0) {
            let hostId = Object.keys(ship.attached)[0];
            let podLocation = parseInt(ship.attached[hostId!]);
            if (!isNaN(podLocation) && podLocation !== 0) {
                let hostShip = window.gamedata.getShip(hostId);
                if (hostShip) {
                    let hostSections = window.weaponManager.getShipHittingSide(selectedShip, hostShip);
                    if (!hostSections.includes(podLocation)) {
                        attachedUnitHidden = true; // Pod is attached to a side not facing the shooter
                    }
                }
            }
        }


        for (let weapon of window.gamedata.selectedSystems) {
            let attachedWeaponHidden = false;
            let clawBlindSpot = false;

            if (window.weaponManager.isOnWeaponArc(selectedShip, ship, weapon)) {
                if (window.weaponManager.checkIsInRange(selectedShip, ship, weapon)) {

                    //Check for skin-dancing ships, these can't be targeted unless the shooter is also skin-dancing on same target.
                    if (window.gamedata.gamephase == 3) {
                        let sharedSkinDancing = false;
                        //Check if TARGET is skindancing
                        if (ship.skinDancing && Object.values(ship.skinDancing).includes(true)) {
                            for (const [targetID, value] of Object.entries(ship.skinDancing)) {
                                if (value === true && selectedShip.skinDancing && selectedShip.skinDancing[targetID] === true) {
                                    sharedSkinDancing = true;
                                    break;
                                }
                            }

                            if (!sharedSkinDancing) {
                                skinDanceBlocked = 'Target'; //Can't target a skin-dancing ship if shooter is not skindancing same Enormous unit
                            }
                        }

                        //Check if SHOOTER is skindancing
                        if (selectedShip.skinDancing && Object.values(selectedShip.skinDancing).includes(true)) {
                            let targetCompassHeading = window.mathlib.getCompassHeadingOfShip(selectedShip, ship);
                            let shooterFacing = window.shipManager.getShipHeadingAngle(selectedShip);
                            let targetBearing = window.mathlib.getAngleBetween(shooterFacing, targetCompassHeading, true);

                            //Restriction: If not shooting Host, AND in valid arc, AND not shared -> Block.
                            //Inverse (Allow): Shooting Host OR Side/Rear OR Shared.
                            if (!selectedShip.skinDancing[ship.id] && (targetBearing < 60 || targetBearing > 300) && !sharedSkinDancing) skinDanceBlocked = 'Shooter';
                        }
                    }
                    //New check to prevent attached ship from firing at it's host UNLESS it's a boarding weapon.    
                    //If selected ship is a flight, it cannot fire ANY non-boarding weapons at ANY target while attached.
                    if (selectedShip.attached && Object.keys(selectedShip.attached).length > 0) {
                        if (selectedShip.flight || selectedShip.attached[ship.id] !== undefined) {
                            if (!weapon.isBoardingAction) {
                                attachedWeaponHidden = true; // Prevent pods and ships from firing weapons at each others.
                            }
                        }
                        if (!weapon.isBoardingAction && window.weaponManager.isTargetInGrapplingClawBlindSpot(selectedShip, ship)) {
                            clawBlindSpot = true;
                        }
                    }




                    if (blockedLosHex.length > 0 && !loSBlocked) {
                        let sPosShooter = window.weaponManager.getFiringHex(selectedShip, weapon);
                        let sPosTarget = window.shipManager.getShipPosition(ship);
                        //If one weapon has blocked LoS, they all do so change value outside loop
                        loSBlocked = window.mathlib.isLoSBlocked(sPosShooter, sPosTarget, blockedLosHex);
                    }

                    if (weapon.ignoresLoS) loSBlocked = false;

                    let value = weapon.firingMode;
                    value = weapon.firingModes[value];
                    let keys = Object.keys(weapon.firingModes);

                    /* ⭐ WALKERS §3.18b (user ruling 2026-09-20) - A WALKER JUMP DRIVE DECLARES AN
                       ABDUCTION, NOT A SHOT. It has no hit chance worth quoting, and since terrain
                       became abductable it is the one system that may aim at Huge multi-hex terrain -
                       so without this line the tooltip would answer "Cannot Target" on exactly the
                       target the click is about to accept. Ahead of the refusal below, which still
                       holds for every other weapon in the selection. */
                    let abductionLine = typeof weapon.canSelectForAbduction === 'function'
                        && weapon.canSelectForAbduction(selectedShip)
                        && typeof window.JumpEngine !== 'undefined'
                        && window.JumpEngine.isAbductableTarget(ship)
                        //The same team test doSpecialTargeting opens with - and false for terrain, whoever bought it.
                        && !window.gamedata.isMyorMyTeamShip(ship);

                    //!isTargetable: a unit there is no point in shooting at (the Energy Draining
                    //Mine's orb - plan 3.10c). Same refusal as Huge terrain, and deliberately in
                    //the same line: what the player needs is one "Cannot Target", not a new reason.
                    if (abductionLine) {
                        //tt-abduction: the ship card counts this row as one its Target button can fire
                        window.$(row(weapon.displayName, 'hexTargeted tt-abduction', 'Abduction')).appendTo(f);
                    } else if (ship.Huge > 0 || !window.shipManager.isTargetable(ship) || attachedUnitHidden || attachedWeaponHidden || clawBlindSpot) { //Cannot Target larger terrain or POds that are attached to non-facing sides
                        window.$(row(weapon.displayName, 'cannotTarget', 'Cannot Target')).appendTo(f);
                    } else if (loSBlocked) {
                        // LOS is blocked - only display the blocked message
                        window.$(row(weapon.displayName, 'losBlocked', 'Line of Sight Blocked')).appendTo(f);
                    } else if (skinDanceBlocked !== null) {
                        // Can't target outside forward 120 degrees if skin-dancing
                        window.$(row(weapon.displayName, 'skinDanceBlocked', skinDanceBlocked + ' is Skin Dancing')).appendTo(f);
                    } else if (weapon.hextarget) {
                        // Don't show hit chance if targeting the hex.
                        window.$(row(weapon.displayName, 'hexTargeted', 'Hex Targeted')).appendTo(f);
                    } else if (window.weaponManager.getLinkedFiringBlock(selectedShip, weapon, ship) != null) {
                        // Firing-linked weapon: this target is disallowed by a sibling's existing order
                        // (a different unit, or outside the group's angular spread). Shown while aiming
                        // so the restriction is visible before the click; the click itself is blocked
                        // with the full reason in targetShip.
                        window.$(row(weapon.displayName, 'cannotTarget', 'Linked Firing')).appendTo(f);
                    } else {
                        // LOS is not blocked, not hex targeted, show normal hit chance info, check Sweeping weapons first.
                        if (calledid != null && !window.weaponManager.canWeaponCall(weapon)) {
                            window.$(row(weapon.displayName, 'cannotCalled', 'Cannot Called Shot')).appendTo(f);
                        } else {
                            let result = window.weaponManager.calculateHitChange(selectedShip, ship, weapon, calledid);
                            let hitChance = result.hitChance;

                            let tooltipText = window.weaponManager.buildHitChanceTooltipText(result);
                            let chanceClass = (hitChance <= 0 ? 'negHitchange' : 'posHitchange');
                            //tt-ballistic: a ballistic launches at 0% or less, anything else does not
                            //(targetShip) - the ship card's Target button reads it off the row
                            if (weapon.ballistic) chanceClass += ' tt-ballistic';
                            if (tooltipText) chanceClass += ' hit-chance-tooltip';
                            let dataAttr = tooltipText ? ' data-tooltip="' + tooltipText + '"' : '';

                            if (keys.length > 1) {
                                window.$('<div class="tt-row"><span class="weapon" title="' + String(weapon.displayName).replace(/"/g, "&quot;") + '">' + weapon.displayName + '</span><span class="firingMode">' + value + '</span><span class="' + chanceClass + '"' + dataAttr + '><span class="hitvalue">' + hitChance + '%</span></span></div>').appendTo(f);
                            } else {
                                window.$('<div class="tt-row"><span class="weapon" title="' + String(weapon.displayName).replace(/"/g, "&quot;") + '">' + weapon.displayName + '</span><span class="firingMode"></span><span class="' + chanceClass + '"' + dataAttr + '><span class="hitvalue">' + hitChance + '%</span></span></div>').appendTo(f);
                            }
                        }
                    }
                } else {
                    window.$(row(weapon.displayName, 'notInRange', 'Not In Range')).appendTo(f);
                }
            } else {
                window.$(row(weapon.displayName, 'notInArc', 'Not In Arc')).appendTo(f);
            }
        }

        /* Identical weapons share one row (user, 2026-11-16): a flight's six guns, a broadside of
           one weapon type. Two rows group only when their MARKUP is identical - the same name, mode
           and hit chance, down to the breakdown behind the number - so the same weapon with a range
           penalty critical, or in another mode, keeps a row of its own. Status rows group the same
           way (3× … NOT IN ARC). The count goes IN FRONT of the name, where the name's ellipsis can
           never cut it, and on the row as data-count, which the ship card's Target button counts. */
        let groups: Record<string, { row: HTMLElement; count: number }> = {};
        let order: string[] = [];
        f.children('.tt-row').each(function () {
            let key = this.outerHTML;
            if (groups[key]) {
                groups[key].count++;
                window.$(this).remove();
            } else {
                groups[key] = { row: this, count: 1 };
                order.push(key);
            }
        });
        order.forEach(function (key) {
            let group = groups[key] as { row: HTMLElement; count: number }; // pushed with its key
            if (group.count < 2) return;
            window.$(group.row).attr('data-count', group.count)
                .find('.weapon').first().prepend(window.$('<span class="tt-count"></span>').text(group.count + '×'));
        });

    },


    canWeaponCall: function canWeaponCall(weapon: Weapon) {
        //is this weapon eleigible for calling precision shot?...
        //Standard or Pulse, not Ballistic!
        //18 August 2022 (Geoffrey Stano) - With Marcin's input a new flag was created "overrideCallingRestrictions"
        //which can be used to specifically override the no ballistic called shots with the four lines below updated
        //		if (weapon.ballistic || weapon.hextarget) return false;
        if (weapon.hextarget) return false;
        if (weapon.overrideCallingRestrictions) return true; //weapon feature specifically overriden to allow called shot
        if (weapon.ballistic) return false; //ballistic weapons cannot do called shots
        if (weapon.damageType == 'Standard' || weapon.damageType == 'Pulse') return true;
        return false;
    },

    canCalledshot: function canCalledshot(target: Ship, system: ShipSystem, shooter: Ship) {
        /*Marcin Sawicki, new version $outerSections-based - October 2017*/
        let sectionEligible = false; //section that system is mounted on is eligible for caled shots
        if (!shooter) return false;
        if (system.isTargetable != true) return false; //cannot be targeted by called shots under any conditions

        //a system may belong to ANOTHER section's structure block than the one it is displayed
        //on (structureHomeLocation - Kirishiac orbitals): it can only be hit from its HOME
        //block's facings, so match section arcs against the home location
        let sysLoc = (system.structureHomeLocation !== undefined && system.structureHomeLocation !== null) ? system.structureHomeLocation as number : system.location; // TYPE-ODDITY: the list form of structureHomeLocation is blueprint-only; game systems carry a number or null

        if (target.flight) return true; //allow called shots at fighters (in effect it will affect particular fighter, not fighter system)

        //Added fragment below to allow Limpet Bore Torpedo to target any exterior system, no other weapon should meet criteria at this time - DK - 16 Apr 2024
        for (let shooterSystem of window.gamedata.selectedSystems) {
            if (shooterSystem.weapon && shooterSystem.canTargetAllExtSections && (system.location != 0 || system.location == 0 && system.isPrimaryTargetable)) return true;
        }

        // If target is an attached ship (e.g. breaching pod), use the attachment location directly
        // instead of compass heading, which defaults to Front for same-hex speed-0 ships.
        if (shooter.attached && Object.keys(shooter.attached).length > 0) {
            let hostId = Object.keys(shooter.attached)[0];
            let attachedLocation = parseInt(shooter.attached[hostId!]);
            if (!isNaN(attachedLocation) && attachedLocation !== 0) {
                // Only allow called shots against systems on the section the target is attached to
                if (sysLoc === attachedLocation) {
                    // Check if this section is eligible for called shots
                    for (let j = 0; j < target.outerSections.length; j++) {
                        if (itemAt(target.outerSections, j).loc === attachedLocation && itemAt(target.outerSections, j).call === true) {
                            return true;
                        }
                    }
                }
                // Also check primary-targetable systems (location 0) that overlap the attached section
                if (system.location === 0 && system.isPrimaryTargetable) {
                    return true;
                }
                return false; // System is not on the attached section
            }
        }

        let shooterCompassHeading = window.mathlib.getCompassHeadingOfShip(target, shooter);
        let targetFacing = window.shipManager.getShipHeadingAngle(target);

        for (let i = 0; i < target.outerSections.length; i++) {
            let currSectionData = itemAt(target.outerSections, i);
            let arcFrom = 0;
            let arcTo = 0;
            if (sysLoc == currSectionData.loc) {

                if (window.shipManager.movement.isRolled(target)) {
                    arcTo = window.mathlib.addToDirection(currSectionData.min, currSectionData.min * -2);
                    arcFrom = window.mathlib.addToDirection(currSectionData.max, currSectionData.max * -2);
                } else { //ship NOT rolled
                    arcFrom = currSectionData.min;
                    arcTo = currSectionData.max;
                }
                if (window.mathlib.isInArc(shooterCompassHeading, window.mathlib.addToDirection(arcFrom, targetFacing), window.mathlib.addToDirection(arcTo, targetFacing))) {
                    if (currSectionData.call == true) return true;
                }

                /*old version - not taking Rolled state into account
                if (mathlib.isInArc(shooterCompassHeading, mathlib.addToDirection(currSectionData.min, targetFacing), mathlib.addToDirection(currSectionData.max, targetFacing))) {
                    if (currSectionData.call == true) return true;
                }
                */
                sectionEligible = currSectionData.call;
            }
            //"loc" => $curr['loc'], "min" => $curr['min'], "max" => $curr['max'], "call" => $call
        }
        //options here: PRIMARY, incorrect facing of targeted section, section not eligible for called shots (eg. on MCVs)
        if (sysLoc > 0 && sectionEligible == true) {
            return false; //non-PRIMARY and eligible for called shots, but still here => must be out of arc!
        }
        //option here: section not normally eligible for target shots (PRIMARY or outer section on MCV)
        //check whether system is PRIMARY-targetable!
        if (system.isPrimaryTargetable != true) return false; //cannot be targeted under these conditions
        //check whether it's in arc
        if (window.mathlib.isInArc(shooterCompassHeading, window.mathlib.addToDirection(nullAsZero(system.startArc), targetFacing), window.mathlib.addToDirection(nullAsZero(system.endArc), targetFacing))) {
            return true;
        }
        return false;
    }, //endof function canCalledshot



    getTargetableThruster: function getTargetableThruster(shooter: Ship, target: Ship) {
        let targetFacing = window.shipManager.getShipHeadingAngle(target);
        let shooterCompassHeading = window.mathlib.getCompassHeadingOfShip(target, shooter);

        //if (target.draziHCV){ //ALWAYS, not just for Drazi HCV layout!
        if (window.mathlib.isInArc(shooterCompassHeading, window.mathlib.addToDirection(330, targetFacing), window.mathlib.addToDirection(30, targetFacing))) {
            return 1;
        }
        if (window.mathlib.isInArc(shooterCompassHeading, window.mathlib.addToDirection(150, targetFacing), window.mathlib.addToDirection(210, targetFacing))) {
            return 2;
        }
        //}
        if (window.mathlib.isInArc(shooterCompassHeading, window.mathlib.addToDirection(210, targetFacing), window.mathlib.addToDirection(330, targetFacing))) {
            return 3;
        }
        if (window.mathlib.isInArc(shooterCompassHeading, window.mathlib.addToDirection(30, targetFacing), window.mathlib.addToDirection(150, targetFacing))) {
            return 4;
        }
    },

    isPosOnWeaponArc: function isPosOnWeaponArc(shooter: Ship, position: Offset, weapon: Weapon): boolean {
        let shooterFacing = window.shipManager.getShipHeadingAngle(shooter);
        let targetCompassHeading = window.mathlib.getCompassHeadingOfPoint(window.shipManager.getShipPosition(shooter), position);

        //Some weapons like Transverse Drive have special arcs, refer to weapon function to check these separately.
        if (weapon.specialArcs) {
            let onArc = weapon.isPosOnSpecialArc(shooter, position);
            //(window.confirm as typeof confirm).error("Target hex is not in arc.");	          
            return onArc;
        }

        //A split-arc mount (Shadow Heavy Slicer) bears in EVERY one of its arcs, exactly as
        //isOnWeaponArc treats it for ship targets - and the live startArc/endArc is no guide to
        //which one, since changeFiringMode indexes startArcArray by firing mode and a split pair
        //sits at indices 0 and 1. Without this, picking intercept targets off incoming ballistics
        //and hex targeting both saw one arbitrary arc of the pair.
        if (weapon.splitArcs) {
            let multipleArcs = window.shipManager.systems.getMultipleArcs(shooter, weapon);
            if (multipleArcs.length) {
                return multipleArcs.some(function (arc: { start: number; end: number }) {
                    return window.mathlib.isInArc(targetCompassHeading,
                        window.mathlib.addToDirection(arc.start, shooterFacing),
                        window.mathlib.addToDirection(arc.end, shooterFacing));
                });
            }
        }

        let arcs = window.shipManager.systems.getArcs(shooter, weapon);
        arcs.start = window.mathlib.addToDirection(arcs.start, shooterFacing);
        arcs.end = window.mathlib.addToDirection(arcs.end, shooterFacing);

        return window.mathlib.isInArc(targetCompassHeading, arcs.start, arcs.end);
    },

    isOnWeaponArc: function isOnWeaponArc(shooter: Ship, target: Ship, weapon: Weapon) {
        if (weapon.splitArcs) return window.weaponManager.isOnWeaponArcMultiple(shooter, target, weapon);

        //console.log("is on arc");
        let shooterFacing = window.shipManager.getShipHeadingAngle(shooter);
        let targetCompassHeading = window.mathlib.getCompassHeadingOfShip(shooter, target);

        let arcs = window.shipManager.systems.getArcs(shooter, weapon);
        arcs.start = window.mathlib.addToDirection(arcs.start, shooterFacing);
        arcs.end = window.mathlib.addToDirection(arcs.end, shooterFacing);
        let oPos = window.shipManager.getShipPosition(shooter);
        let tPos = window.shipManager.getShipPosition(target);

        /*if two ships are at same hex, then their relative position depends on THIS TURN Ini;
        and it should on PREVIOUS turn Ini... this may affect ability to launch missiles. 
        Hence at range 0 missile launch is always allowed, no matter the arc.
        */
        if (weapon.ballistic && oPos.equals(tPos)) return true;


        return window.mathlib.isInArc(targetCompassHeading, arcs.start, arcs.end);
    },

    //Weapons like Shadow Heavy Slicer have two distinct arcs to check
    isOnWeaponArcMultiple: function isOnWeaponArcMultiple(shooter: Ship, target: Ship, weapon: Weapon) {
        const shooterFacing = window.shipManager.getShipHeadingAngle(shooter);
        const targetCompassHeading = window.mathlib.getCompassHeadingOfShip(shooter, target);

        const oPos = window.shipManager.getShipPosition(shooter);
        const tPos = window.shipManager.getShipPosition(target);

        /* Range-0 ballistic exception */
        if (weapon.ballistic && oPos.equals(tPos)) return true;

        // Get all weapon arcs (already roll-corrected)
        const arcs = window.shipManager.systems.getMultipleArcs(shooter, weapon);

        // No arcs = cannot fire
        if (!arcs.length) return false;

        // Check against ANY arc
        for (let i = 0; i < arcs.length; i++) {
            const arc = arcs[i] as { start: number; end: number }; // i < length

            const start = window.mathlib.addToDirection(arc.start, shooterFacing);
            const end = window.mathlib.addToDirection(arc.end, shooterFacing);

            if (window.mathlib.isInArc(targetCompassHeading, start, end)) {
                return true;
            }
        }

        return false;
    },

    isTargetInGrapplingClawBlindSpot: function isTargetInGrapplingClawBlindSpot(shooter: Ship, target: Ship) {
        if (shooter.flight) return false;
        if (!shooter.attached || Object.keys(shooter.attached).length === 0) return false;

        let targetCompassHeading = window.mathlib.getCompassHeadingOfShip(shooter, target);
        let shooterFacing = window.shipManager.getShipHeadingAngle(shooter);

        for (const system of valuesOf(shooter.systems)) {
            if (system.name === "GrapplingClaw" && !window.shipManager.systems.isDestroyed(shooter, system)) {
                // If this claw is currently attached to something
                if (system.hostShipId && system.hostShipId > 0) {
                    let arcs = window.shipManager.systems.getArcs(shooter, system);
                    let start = window.mathlib.addToDirection(arcs.start, shooterFacing);
                    let end = window.mathlib.addToDirection(arcs.end, shooterFacing);
                    if (window.mathlib.isInArc(targetCompassHeading, start, end)) {
                        return true;
                    }
                }
            }
        }
        return false;
    },

    /* `target`, `calledid` and `fireOrder` are OPTIONAL and only reach the weapon-specific branch: every
       calculateSpecialRangePenalty implementation but one ignores them. The Lightning Array needs
       them because its per-hex penalty depends on how many discharges the shot against THAT target
       fuses, and the hook is otherwise handed nothing but a distance - which would leave the range
       half of a prediction describing a different shot from the fire-control half. */
    /* A to-hit goal on the d20 scale -> the percentage a shot needs. ⚠️ MIRROR PAIR with
       Weapon::goalToPercent (PHP) - read its note. The goal is a sum of fractions added in a
       different order on each side, so it is snapped to six decimals before it is rounded, and a
       half rounds away from zero as PHP's round() does (Math.round alone sends -0.5 to 0). */
    goalToPercent: function goalToPercent(goal: number) {
        let percent = Math.round(goal * 5 * 1e6) / 1e6;
        return percent < 0 ? -Math.round(-percent) : Math.round(percent);
    },

    calculateRangePenalty: function calculateRangePenalty(distance: number, weapon: Weapon, target?: Ship, calledid?: number, fireOrder?: FireOrder) {
        let rangePenalty = 0;

        if (weapon.specialRangeCalculation) {
            rangePenalty = weapon.calculateSpecialRangePenalty(distance, target, calledid, fireOrder);
        } else { //standard calculation
            rangePenalty = weapon.rangePenalty * distance;
        }
        return rangePenalty;
    },

    /*Marcin Sawicki, September 2019: simplified to using calculateHitChange instead*/
    //`ball.fireOrder`, where the caller has it, is what lets a homing re-attack resolve its own
    //launch hex rather than its launcher's - see getFiringHex. Optional: an entry built without one
    //behaves exactly as before.
    calculataBallisticHitChange: function calculataBallisticHitChange(ball: BallisticHitQuery, calledid?: number): number {
        let shooter = window.gamedata.getShip(ball.shooterid);
        let weapon = window.shipManager.systems.getSystem(shooter, ball.weaponid) as Weapon; // TYPE-ODDITY: assumes the fire order's weapon exists (null would throw)
        let target = window.gamedata.getShip(ball.targetid);
        return window.weaponManager.calculateHitChange(shooter, target, weapon, calledid, ball.fireOrder).hitChance;
    },//endof calculataBallisticHitChange

    /* Kept only as the legacy entry point: it was always called as getInterception(ball) where
       ball carried .fireOrderId, and it never applied degradation or read the ORDER's firing mode.
       getDeclaredInterception does both. Returns d20 points - multiply by 5 for a percentage. */
    getInterception: function getInterception(ball?: Any) { // TYPE-ODDITY: no caller; reads ball.fireOrderId, which IncomingBallistic does not carry
        if (!ball) return 0;
        return window.weaponManager.getDeclaredInterception(ball.fireOrderId, ball.weapon);
    },

    calculateBaseHitChange: function calculateBaseHitChange(target: Ship, base: number, shooter?: Ship, weapon?: Any) { // a Weapon whenever shooter is given (ShipTooltip passes neither); read unguarded in the shooter branch
        let jink = 0;
        let dew = 0;

        //if (target.flight && shooter) {
        if ((target.flight || target.jinkinglimit > 0) && shooter) {
            if (!shooter.flight) {
                jink = window.shipManager.movement.getJinking(target);
            } else {
                if (shooter) {
                    let sPosHex = window.shipManager.getShipPosition(shooter);
                    let tPosHex = window.shipManager.getShipPosition(target);

                    if ((weapon.ballistic) || (!sPosHex.equals(tPosHex)) || (window.shipManager.movement.getJinking(shooter) > 0)) { //same hex direct fire ignores jinking
                        jink = window.shipManager.movement.getJinking(target);
                    }
                }
            }

            if (weapon && weapon.ignoreJinking) { //some weapons do ignore Jinking completely
                jink = 0;
            }
        }

        if (!target.flight) {
            dew = window.ew.getDefensiveEW(target);
        }

        let bdew = 0;
        let sdew = 0;

        sdew = window.ew.getSupportedDEW(target);
        bdew = window.ew.getSupportedBDEW(target, Boolean(weapon && weapon.ballistic)); //a ballistic: an Expert ELINT Officer's blanket counts a third (OFFICERS_PLAN.md Stage 20)

        if (shooter && shooter.flight && !weapon.ballistic) {
            dew = 0;
            bdew = 0;
            sdew = 0;
        }

        //advanced sensors: negates BDEW and SDEW, unless target is unit of advanced race
        if (shooter && (target.factionAge < 3) && (window.shipManager.hasSpecialAbility(shooter, "AdvancedSensors"))) {
            bdew = 0;
            sdew = 0;
        }

        //some weapons do ignore EW completely
        if (weapon && weapon.ignoreAllEW) {
            dew = 0;
            bdew = 0;
            sdew = 0;
        }

        //half-phasing target is more difficult to hit
        let halfphase = 0;
        if (shooter && weapon) { //consider half-phasing in calculations for a particular shot, but not in base profile
            if (window.shipManager.movement.isHalfPhased(target)) {
                halfphase = 4; //basic penalty induced by half-phasing target
                //ballistics double the penalty
                if (weapon && weapon.ballistic) halfphase = 8;
            }
            //if firing unit is itself half phasing, that's -10
            if (shooter && window.shipManager.movement.isHalfPhased(shooter)) halfphase = 10;
        }

        return base - dew - jink - bdew - sdew - halfphase;
    },


    /*calculate hit chance for ramming attack - different procedure*/
    /*also, it would be a bit different (simplified) from B5Wars original*/
    /* Refactored DK 2026: returns same shape as calculateHitChange so the
       targeting tooltip can show a per-modifier breakdown. */
    calculateRamChance: function calculateRamChance(shooter: Ship, target: Ship, weapon: Weapon, calledid: number) {
        function makeResult(hitChance: number, opts?: HitChanceOpts): HitChanceResult {
            opts = opts || {};
            return {
                hitChance: hitChance,
                autoHit: !!opts.autoHit,
                isOutOfRange: false,
                breakdownReason: opts.breakdownReason || null,
                modifiers: opts.modifiers || [],
                _otherDetail: []
            };
        }

        if (calledid > 0) return makeResult(0, { breakdownReason: 'Ramming: cannot called shot' });
        if ((!shooter.flight) && (target.flight)) return makeResult(0, { breakdownReason: 'Ramming: ship cannot ram a fighter' });

        let shooterHalfphased = window.shipManager.movement.isHalfPhased(shooter);
        let targetHalfphased = window.shipManager.movement.isHalfPhased(target);
        if (shooterHalfphased != targetHalfphased) return makeResult(0, { breakdownReason: 'Ramming: half-phase mismatch' });

        let modifiers: HitChanceModifier[] = [];
        function pushIfNonZero(key: string, label: string, value: number) {
            if (value !== 0) modifiers.push({ key: key, label: label, value: value });
        }

        pushIfNonZero('base', 'Base Chance', 8); //40%
        if (target.Enormous)  pushIfNonZero('targetEnormous',  'Target Enormous',  6);
        if (shooter.Enormous) pushIfNonZero('shooterEnormous', 'Shooter Enormous', 6);

        if (!shooter.flight && (target.shipSizeClass >= 3) && (shooter.shipSizeClass < 3)) {
            pushIfNonZero('targetCapital', 'Target Capital',  2);
        }
        if ((shooter.shipSizeClass >= 3) && (target.shipSizeClass < 3)) {
            pushIfNonZero('subCapTarget',  'Sub-Capital Target', -2);
        }
        if (shooter.flight && !target.flight) {
            pushIfNonZero('fighterVsShip', 'Fighter vs Ship', 4);
        }

        let targetSpeed = Math.abs(window.shipManager.movement.getSpeed(target));
        let speedMod;
        switch (targetSpeed) {
            case 0: speedMod =  5; break;
            case 1: speedMod =  3; break;
            case 2:
            case 3: speedMod =  2; break;
            case 4:
            case 5: speedMod =  1; break;
            default: speedMod = -Math.ceil((targetSpeed - 5) / 5);
        }
        pushIfNonZero('targetSpeed',     'Target Speed',     speedMod);
        pushIfNonZero('shooterJinking',  'Shooter Jinking', -window.shipManager.movement.getJinking(shooter));
        pushIfNonZero('targetJinking',   'Target Jinking',  -window.shipManager.movement.getJinking(target));
        pushIfNonZero('fireControl',     'Fire Control',     window.weaponManager.getFireControl(target, weapon));

        //HK Targeting: penalty per hex the ramming unit moved this turn (speed == hexes moved).
        //Normally the class' own rangePenalty (-1/3); worsens to -1/2 when the flight is UNCONTROLLED
        //(command link severed). Gated to the three Orieni Hunter-Killer classes - mirrors calculateHitBaseRam.
        let ownSpeed = Math.abs(window.shipManager.movement.getSpeed(shooter));
        let hkClasses = ['HkShiningStar', 'HkShiningLight', 'hkBlazingStarGC'];
        let hkRangePenalty = weapon.rangePenalty;
        if (hkClasses.indexOf(shooter.phpclass) !== -1 && window.shipManager.movement.isUncontrolled(shooter)) {
            hkRangePenalty = 0.5; //-1/2 hexes when uncontrolled
        }
        pushIfNonZero('range',           'Targeting',    -(hkRangePenalty * ownSpeed));

        let sum = modifiers.reduce(function (s, m) { return s + m.value; }, 0);
        let hitChance = Math.round(sum * 5); //d20 -> d100
        return makeResult(hitChance, { modifiers: modifiers });
    }, //endof calculateRamChance

    /* ------------------------------------------------------------
       OLD calculateRamChance — kept for reference. Do not call.
       Replaced by the breakdown-returning version above. Behavior preserved.
       ------------------------------------------------------------
    calculateRamChance: function (shooter, target, weapon, calledid) {
        if (calledid > 0) return 0;//can't call ramming attack!
        if ((!shooter.flight) && (target.flight)) return 0;//ship has no chance to ram a fighter!
        var hitChance = 8; //base: 40%

        //half-phased and non-half-phased ship cannot ram each other
        var shooterHalfphased = shipManager.movement.isHalfPhased(shooter);
        var targetHalfphased = shipManager.movement.isHalfPhased(target);
        if (shooterHalfphased != targetHalfphased) return 0;

        if (target.Enormous) hitChance += 6;//+6 vs Enormous units
        if (shooter.Enormous) hitChance += 6;//+6 if ramming unit is Enormous

        if (!shooter.flight) { //upon re-reading - this bonus does not apply to fighters
            if ((target.shipSizeClass >= 3) && (shooter.shipSizeClass < 3)) hitChance += 2;//+2 if target is Capital and ramming unit is not
        }

        if ((shooter.shipSizeClass >= 3) && (target.shipSizeClass < 3)) hitChance -= 2;//-2 if shooter is Capital and rammed unit is not
        if ((shooter.flight) && (!target.flight)) hitChance += 4;//+4 for fighter trying to ram a ship
        var targetSpeed = Math.abs(shipManager.movement.getSpeed(target)); //I think speed cannot be negative, but just in case ;)
        switch (targetSpeed) {
            case 0: //+5 if the target is not moving.
                hitChance += 5;
                break;
            case 1://+3 if the target is moving speed 1.
                hitChance += 3;
                break;
            case 2://+2 if the target is moving speed 2 or 3.
            case 3:
                hitChance += 2;
                break;
            case 4://+1 if the target is moving speed 4 or 5.
            case 5:
                hitChance += 1;
                break;
            default: //this means >5; ‐1 for every 5 points of speed (or fraction thereof) that the target is moving faster than 5.
                hitChance -= Math.ceil((targetSpeed - 5) / 5);
        }
        //‐1 for every level of jinking the ramming or target unit is using
        hitChance -= shipManager.movement.getJinking(shooter);
        hitChance -= shipManager.movement.getJinking(target);

        //fire control: usually 0, but units specifically designed for ramming may have some bonus!
        hitChance += weaponManager.getFireControl(target, weapon);

        //range penalty - based on ramming units' speed (typical ramming has no range penalty, but HKs do!
        var ownSpeed = Math.abs(shipManager.movement.getSpeed(shooter));
        var rangePenalty = weapon.rangePenalty * ownSpeed;
        hitChance -= rangePenalty;

        hitChance = Math.round(hitChance * 5); //convert d20->d100
        return hitChance;
    }, //endof calculateRamChance
    ------------------------------------------------------------ */


    /* ------------------------------------------------------------------------
       BOARDING ATTACHMENT - front-end mirror of Marines::isAttachBlocked
       (source/server/model/weapons/specialWeapons.php).

       Limits are per STRUCTURE SECTION: two breaching pods per section, one
       grappling claw per section which it holds exclusively, and one attached
       craft in total on an LCV or OSAT. Without this mirror the player saw a
       healthy hit chance and the server silently cancelled the attachment.

       The SERVER rolls which section is hit, so these helpers only ever answer
       "is EVERY section this shooter could reach blocked". If some are free we
       must not pretend to know which one the server will pick.
       ------------------------------------------------------------------------ */

    //Section key for an EXISTING attachment. Mirrors BaseShip::getStructureSystem,
    //which falls back to Primary (0) for any location with no Structure of its own -
    //so an MCV's locations 1 and 2 are correctly the same section. No destroyed rule
    //here: the server resolves stored attachments the same way, breached or not.
    resolveAttachSection: function resolveAttachSection(target: Ship, location: number) {
        let loc = parseInt(location, 10);
        if (isNaN(loc) || loc === 0) return 0;

        let structure = window.shipManager.systems.getStructureSystem(target, loc);
        if (!structure) return 0;

        let structLoc = parseInt(structure.location, 10);
        return isNaN(structLoc) ? 0 : structLoc;
    },

    //Section the server would roll for a hit at this outer location. Mirrors
    //BaseShip::getHitSection, which redirects to Primary once the facing structure
    //was destroyed as of turn-1 - which is exactly what the client's destroyed flag
    //shows during order entry, since this turn's damage has not resolved yet.
    resolveAttachCandidate: function resolveAttachCandidate(target: Ship, location: number) {
        let loc = parseInt(location, 10);
        if (isNaN(loc) || loc === 0) return 0;

        let structure = window.shipManager.systems.getStructureSystem(target, loc);
        if (!structure) return 0;                                          //no Structure of its own
        if (window.shipManager.systems.isDestroyed(target, structure)) return 0;  //breached -> Primary

        return loc;
    },

    /* How many pods the PRIMARY section (0) can hold. On a hull with exterior Structures,
       pods reach Primary only through a breach - getHitSection redirects a hit to 0 exactly
       when the facing structure is destroyed - so its capacity is two per BREACHED exterior
       section, and zero while the hull is intact. A hull with no exterior structures (MCV,
       LCV, OSAT) keeps the flat two, because for those Primary IS the only section.
       Mirrors Marines::getPrimaryPodCap. */
    getPrimaryPodCap: function getPrimaryPodCap(target: Ship) {
        let exterior = 0;
        let breached = 0;

        for (let loc in target.structures) {
            if (parseInt(loc, 10) === 0) continue; //Primary itself is not a way in

            exterior++;
            let structure = window.shipManager.systems.getSystem(target, target.structures[loc] as number); // for...in key
            if (structure && window.shipManager.systems.isDestroyed(target, structure)) breached++;
        }

        if (exterior === 0) return 2; //Primary is the hull's only section

        return 2 * breached;
    },

    //Slots this unit takes on its section: live pods for a flight, the whole
    //section for a claw ship.
    getAttachFootprint: function getAttachFootprint(unit: Ship) {
        if (!unit.flight) return 1;

        let live = 0;
        for (const system of valuesOf(unit.systems)) {
            if (!window.shipManager.systems.isDestroyed(unit, system)) live++;
        }
        return live;
    },

    //An LCV or OSAT supports a single attached craft, pod flight or claw ship.
    isSingleAttachHull: function isSingleAttachHull(target: Ship) {
        return (target.hangarRequired === 'LCVs' || !!target.osat);
    },

    /* Hull-wide ceiling on attached pods, applied on top of the two-per-section rule, so a
       many-sectioned hull (a Vree saucer has six outer Structure blocks plus Primary) can
       never hold more than its size class allows. Enormous units and bases are exempt from
       the class table and take 12. Mirrors Marines::getHullPodCap. */
    getHullPodCap: function getHullPodCap(target: Ship) {
        if (target.base || target.Enormous) return 12;
        if (target.shipSizeClass >= 3) return 8;   //capital
        if (target.shipSizeClass == 2) return 4;   //HCV
        return 2;                                  //medium ship and smaller
    },

    //Opposite-ends pairing for the capital claw rule. Only 1<->2 and 3<->4 exist on
    //a non-base capital hull and Primary is never a valid partner; bases and Enormous
    //units skip this test entirely, exactly as the server does.
    isOppositeSection: function isOppositeSection(a?: number, b?: number) {
        a = parseInt(a, 10);
        b = parseInt(b, 10);
        if (!a || !b) return false;
        if (a === 1) return (b === 2);
        if (a === 2) return (b === 1);
        if (a === 3) return (b === 4);
        if (a === 4) return (b === 3);
        return false;
    },

    //Human-readable structure-section name, for telling the player where a boarder will land.
    //Same labels ShipInfo.js uses for already-attached units, plus Primary.
    getSectionLabel: function getSectionLabel(loc: number): string {
        let labels: Record<number, string> = {
            0: "Primary", 1: "Forward", 2: "Aft",
            3: "Port", 31: "Port-Forward", 32: "Port-Aft",
            4: "Starboard", 41: "Starboard-Forward", 42: "Starboard-Aft"
        };
        let name = labels[parseInt(loc, 10)];
        return name ? name : "section " + loc;
    },

    //Mirror of BaseShip::getBearingOnUnit - the boarder's bearing relative to the target's own
    //facing, mirrored when the target is rolled exactly as the server does.
    getAttachRelativeBearing: function getAttachRelativeBearing(target: Ship, unit: Ship) {
        let bearing = window.mathlib.addToDirection(
            window.mathlib.getCompassHeadingOfShip(target, unit),
            -window.shipManager.getShipHeadingAngle(target));

        if (window.shipManager.movement.isRolled(target) && bearing !== 0) bearing = 360 - bearing;

        return Math.round(bearing);
    },

    /* Mirror of BaseShip::doGetAttachSectionBearing. A boarding unit attaches to the section
       whose arc is CENTRED on the hex edge it crossed, not merely to one that contains its
       bearing - so the player can see and plan the section rather than watch the server roll it.

       Returns the raw location, or null when two sections are equally centred on that edge (the
       server falls back to its profile-weighted roll there, and we must not claim to know which
       it picks). outerSections carries the same {loc, min, max} arcs as the server's
       getLocations(), minus Primary - which has no arc and is reached only via a breach. */
    getAttachLocation: function getAttachLocation(shooter: Ship, target: Ship): number | null {
        if (!target.outerSections || target.outerSections.length === 0) return 0; //Primary-only hull

        let bearing = window.weaponManager.getAttachRelativeBearing(target, shooter);
        let best: number | null = null;
        let bestDist: number | null = null;
        let tied = false;

        for (let i = 0; i < target.outerSections.length; i++) {
            let arc = itemAt(target.outerSections, i);
            if (!window.mathlib.isInArc(bearing, arc.min, arc.max)) continue;

            let dist = window.mathlib.getAngleDistance(bearing, window.mathlib.getArcCentre(arc.min, arc.max));

            if (bestDist === null || dist < bestDist - 0.001) {
                bestDist = dist;
                best = parseInt(arc.loc, 10);
                tied = false;
            } else if (dist < bestDist + 0.001 && parseInt(arc.loc, 10) !== best) {
                tied = true; //two distinct sections equally centred - the server rolls
            }
        }

        if (best === null || tied) return null;
        return best;
    },

    //The section a boarder actually lands on: the entry-edge location, then the breached-structure
    //-> Primary redirect. null when getAttachLocation could not commit to one.
    getAttachSection: function getAttachSection(shooter: Ship, target: Ship) {
        let loc = window.weaponManager.getAttachLocation(shooter, target);
        if (loc === null) return null;

        return window.weaponManager.resolveAttachCandidate(target, loc);
    },

    //Mirror of Marines::getSectionOccupancy. skipId excludes the unit being tested.
    //Destroyed attached units are skipped so a dead claw does not hold a section.
    //
    //NOTE: unlike the server this cannot see attachments DECLARED but not yet resolved this
    //turn - the client never learns the opponent's declarations. So every answer here is
    //occupancy as of the START of the turn; a section that fills up during resolution is
    //reported by the server in the combat log instead. See Marines::getPendingAttachments.
    getSectionOccupancy: function getSectionOccupancy(target: Ship, skipId?: number | string) { // compared loosely to the hasAttached keys
        let occ: AttachOccupancy = { sections: {}, podTotal: 0, clawTotal: 0, unitTotal: 0, clawSections: [] };
        if (!target.hasAttached) return occ;

        for (let attachedId in target.hasAttached) {
            if (skipId !== undefined && attachedId == skipId) continue;

            let unit = window.gamedata.getShip(attachedId);
            if (!unit) continue;
            if (window.shipManager.isDestroyed(unit)) continue;

            let section = window.weaponManager.resolveAttachSection(target, target.hasAttached[attachedId]);
            if (!occ.sections[section]) occ.sections[section] = { pods: 0, claws: 0, units: 0 };

            occ.unitTotal++;
            occ.sections[section].units++;

            if (unit.flight) {
                let pods = window.weaponManager.getAttachFootprint(unit);
                occ.sections[section].pods += pods;
                occ.podTotal += pods;
            } else {
                occ.sections[section].claws++;
                occ.clawTotal++;
                occ.clawSections.push(section);
            }
        }

        return occ;
    },

    //Mirror of Marines::isAttachBlocked for ONE resolved section. Returns the reason
    //string if the attachment is refused, or null if it is allowed.
    getAttachBlockedReason: function getAttachBlockedReason(target: Ship, shooter: Ship, section: number, occ: AttachOccupancy) {
        let here = occ.sections[section] || { pods: 0, claws: 0, units: 0 };
        let isClaw = !shooter.flight;

        //A. LCV / OSAT - one attached craft on the whole hull.
        if (window.weaponManager.isSingleAttachHull(target)) {
            if (occ.unitTotal >= 1) return 'This unit can only support a single attached craft.';
            return null;
        }

        //B. A claw ship holds its section exclusively - pods may never join it.
        //Deliberately asymmetric: a claw may still take a section holding pods.
        if (here.claws >= 1) return 'A Grappling Claw already holds this section.';

        if (isClaw) {
            //C. Whole-hull claw caps. Bases and Enormous units have no hull-wide cap -
            //one claw per section (rule B) is their only limit.
            if (!target.base && !target.Enormous) {
                if (target.shipSizeClass <= 2) { //medium ship or HCV
                    if (occ.clawTotal >= 1) return 'Only one vessel may grapple a medium ship or HCV.';
                } else { //capital
                    if (occ.clawTotal >= 2) return 'A capital ship can be grappled by two vessels only.';
                    if (occ.clawTotal === 1 && !window.weaponManager.isOppositeSection(occ.clawSections[0], section)) {
                        return 'Grappling vessels must attach to opposite ends.';
                    }
                }
            }
            return null;
        }

        let footprint = window.weaponManager.getAttachFootprint(shooter);

        //E. Pods: two per section, counting live pods across every attached flight.
        //Primary is the exception - two per BREACHED exterior section. See getPrimaryPodCap.
        let sectionCap = (section === 0) ? window.weaponManager.getPrimaryPodCap(target) : 2;

        if (here.pods + footprint > sectionCap) {
            return (sectionCap === 0)
                ? 'Breaching Pods can only reach the Primary section through a destroyed structure section.'
                : 'No room for more Breaching Pods on this section.';
        }

        //F. Hull-wide ceiling by size class, on top of the per-section rule.
        if (occ.podTotal + footprint > window.weaponManager.getHullPodCap(target)) {
            return 'This ship cannot support any more Breaching Pods.';
        }

        return null;
    },

    /* Where this unit will attach and whether it can. Single source of truth for the boarding
       hit chance, the targeting tooltip and the declaration-time warning.

       Returns { section, label, reason, certain } where:
         section  the resolved structure section, or null when the server will roll it
         label    that section's name, or null
         reason   why the attachment is refused, or null if it is allowed
         certain  true when we know the exact section, false when the server rolls between ties

       When the section is known we test only THAT section - the honest answer, and what lets
       the UI name it. When it ties we fall back to the old conservative test: refuse only if
       EVERY reachable section is blocked, because we must not pretend to know the server's roll. */
    getBoardingAttachInfo: function getBoardingAttachInfo(shooter: Ship, target: Ship): BoardingAttachInfo {
        let unknown: BoardingAttachInfo = { section: null, label: null, reason: null, certain: false };

        //Targets nothing can attach to anyway - the callers refuse these separately, and terrain
        //has no outerSections to walk.
        if (!target || target.flight || target.mine || target.shipSizeClass == 5) return unknown;

        //An already-attached unit keeps the section it holds and is never refused.
        if (target.hasAttached && target.hasAttached[shooter.id] !== undefined) {
            let held = window.weaponManager.resolveAttachSection(target, target.hasAttached[shooter.id]);
            return { section: held, label: window.weaponManager.getSectionLabel(held), reason: null, certain: true };
        }

        let occ = window.weaponManager.getSectionOccupancy(target, shooter.id);
        let section = window.weaponManager.getAttachSection(shooter, target);

        if (section !== null) {
            return {
                section: section,
                label: window.weaponManager.getSectionLabel(section),
                reason: window.weaponManager.getAttachBlockedReason(target, shooter, section, occ),
                certain: true
            };
        }

        //Tie: the server rolls. Only assert a refusal if nothing at all is reachable.
        let candidates = target.outerSections ? window.weaponManager.getShipHittingSide(shooter, target) : null;
        if (!candidates || candidates.length === 0) candidates = [0];

        let seen: Record<string, boolean> = {};
        let lastReason: string | null = null;
        for (let i = 0; i < candidates.length; i++) {
            let candidate = window.weaponManager.resolveAttachCandidate(target, candidates[i] as number); // i < length
            if (seen[candidate]) continue; //two locations can collapse onto one section
            seen[candidate] = true;

            let reason = window.weaponManager.getAttachBlockedReason(target, shooter, candidate, occ);
            if (reason === null) return unknown; //at least one section is still free
            lastReason = reason;
        }

        return { section: null, label: null, reason: lastReason, certain: false };
    },

    //True when this unit cannot attach to the target at all. See getBoardingAttachInfo.
    isBoardingFullyBlocked: function isBoardingFullyBlocked(shooter: Ship, target: Ship) {
        return (window.weaponManager.getBoardingAttachInfo(shooter, target).reason !== null);
    },

    //calculate hit chance for Boarding Action - different procedure
    /* Refactored DK 2026: returns same shape as calculateHitChange so the
       targeting tooltip can show a per-modifier breakdown. */
    calculateBoardingAction: function calculateBoardingAction(shooter: Ship, target: Ship, weapon: Weapon) {
        function makeResult(hitChance: number, opts?: HitChanceOpts): HitChanceResult {
            opts = opts || {};
            return {
                hitChance: hitChance,
                autoHit: !!opts.autoHit,
                isOutOfRange: false,
                breakdownReason: opts.breakdownReason || null,
                modifiers: opts.modifiers || [],
                note: opts.note || null,
                _otherDetail: []
            };
        }

        if (target.flight)              return makeResult(0, { breakdownReason: 'Boarding: cannot board fighter' });
        if (target.shipSizeClass == 5)  return makeResult(0, { breakdownReason: 'Boarding: cannot board terrain' });
        if (target.mine)                return makeResult(0, { breakdownReason: 'Boarding: cannot board mine' });

        let attach = window.weaponManager.getBoardingAttachInfo(shooter, target);

        //hasAttached, not attached: target.attached is keyed by the TARGET's own host,
        //so this branch never fired and an attached unit showed a rolled chance instead
        //of the automatic hit the server has always given it.
        if (target.hasAttached[shooter.id] !== undefined) {
            return makeResult(100, { autoHit: true,
                breakdownReason: 'Boarding: already attached at ' + attach.label });
        }
        if (window.shipManager.movement.getJinking(shooter) > 0) {
            return makeResult(0, { breakdownReason: 'Boarding: cannot jink and attach' });
        }
        if (attach.reason !== null) {
            //Name the section when we know it, so the player can see WHERE the problem is and
            //re-route rather than just being told the attempt fails.
            return makeResult(0, { breakdownReason: attach.certain
                ? 'Boarding: ' + attach.label + ' - ' + attach.reason
                : 'Boarding: no free section on target' });
        }

        //The section is fixed by the hex edge this unit crossed, so tell the player which one.
        let attachNote = attach.certain
            ? 'Will attach to: ' + attach.label
            : 'Attach section rolled by server (two sections tie on this approach)';

        let modifiers: HitChanceModifier[] = [];
        function pushIfNonZero(key: string, label: string, value: number) {
            if (value !== 0) modifiers.push({ key: key, label: label, value: value });
        }

        pushIfNonZero('base',        'Base Chance',  20); //100%
        pushIfNonZero('fireControl', 'Fire Control', window.weaponManager.getFireControl(target, weapon));

        let targetSpeed = Math.abs(window.shipManager.movement.getSpeed(target));
        let ownSpeed    = Math.abs(window.shipManager.movement.getSpeed(shooter));
        let speedDifference = Math.abs(targetSpeed - ownSpeed);
        let freeThrust = shooter.freethrust;

        if (shooter.flight) { //Breaching Pods
            if (speedDifference > freeThrust) {
                return makeResult(0, { breakdownReason: 'Boarding: insufficient thrust to match speed' });
            }
            if (targetSpeed > ownSpeed) {
                //Each point of speed difference equates to 10% chance to miss.
                pushIfNonZero('speedDifference', 'Speed Difference', -(speedDifference * 2));
            }
        } else { //Grapple Ships
            if (target.iniative > shooter.iniative) {
                return makeResult(0, { breakdownReason: 'Boarding: target won initiative' });
            }
            if (speedDifference > 0) {
                //Each point of speed difference equates to 5% chance to miss.
                pushIfNonZero('speedDifference', 'Speed Difference', -speedDifference);
                //Cannot attach to Enormous without auto-ramming; partial bonus offered.
                if (target.Enormous) pushIfNonZero('targetEnormous', 'Target Enormous', 2);
            }
        }

        let sum = modifiers.reduce(function (s, m) { return s + m.value; }, 0);
        let hitChance = Math.round(sum * 5); //d20 -> d100
        return makeResult(hitChance, { modifiers: modifiers, note: attachNote });
    }, //endof calculateBoardingAction

    /* ------------------------------------------------------------
       OLD calculateBoardingAction — kept for reference. Do not call.
       Replaced by the breakdown-returning version above. Behavior preserved.
       ------------------------------------------------------------
    calculateBoardingAction: function calculateBoardingAction(shooter, target, weapon) {
        if (target.flight || target.shipSizeClass == 5 || target.mine) return 0;//Cannot board fighters,  terrain, or mines!
        if (target.attached[shooter.id] !== undefined) return 100; // Pod attacking parent gets 100% chance to hit
        var jinking = shipManager.movement.getJinking(shooter); //Raider pods can jink, but can't attach at same time.
        if (jinking > 0) return 0;

        var hitChance = 20; //base: 100%

        //fire control: should be 0, but units specifically designed for boarding may have some bonus!
        hitChance += weaponManager.getFireControl(target, weapon);

        var targetSpeed = Math.abs(shipManager.movement.getSpeed(target)); //I think speed cannot be negative, but just in case ;)
        var ownSpeed = Math.abs(shipManager.movement.getSpeed(shooter));
        var speedDifference = Math.abs(targetSpeed - ownSpeed); //keep it a positive number.
        var freeThrust = shooter.freethrust;

        if (shooter.flight) {	//Breaching Pods.
            if (speedDifference > freeThrust) return 0;//Not enough thrust to compensate for speed difference, automatic miss.

            if (targetSpeed > ownSpeed) {//Target is moving faster, what are chances to attach?
                var speedChance = speedDifference * 2;//Each point of speed differnece equates to 10% chance to miss.
                var newHitchance = hitChance - speedChance;//Take current hitChance, and remove speed difference penalty.
                hitChance = Math.round(newHitchance * 5);//Convert to % value
                return hitChance;
            } else {
                hitChance = Math.round(hitChance * 5);	//Convert to % value
                return hitChance;
            }
        } else { //Grapple Ships
            if (target.iniative > shooter.iniative) return 0;//Cannot grapple ships which rolled equal or higher initiative than you.
            if (speedDifference > 0) {//Check Speed difference
                var speedChance = speedDifference;//Each point of speed difference equates to 5% chance to miss.
                var newHitchance = hitChance - speedChance;//Take current hitChance, and remove speed difference penalty.
                if (target.Enormous) newHitchance += 2;//You can't attach to Enormous Units without auto-ramming, but at least you get a bonus :)
                hitChance = Math.round(newHitchance * 5);//Convert to % value
                return hitChance;
            } else {
                hitChance = Math.round(hitChance * 5);	//Convert to % value
                return hitChance;
            }
        }

    }, //endof calculateBoardingAction
    ------------------------------------------------------------ */


    /* Where a shot is fired FROM, in hex coordinates. The client mirror of
       Weapon::getFiringHex($gamedata, $fireOrder) on the server.

       ⭐ $fireOrder IS OPTIONAL BUT MATTERS: the server's version is per-ORDER and this one used to
       be per-WEAPON only, which is a real divergence for anything whose launch hex is not its
       launcher's. A homing missile on its second or later pass runs in from the hex its TARGET was
       standing on when the previous pass missed, and that hex rides on the order (x/y) - so a
       preview computed without the order resolves the target's DEFENCE PROFILE against the wrong
       bearing and disagrees with the server by whatever the two profiles differ by (game 4328
       turn 3: client 0-20%, server -5%-15%).
       Pass the order wherever you have it. Callers that legitimately have none (a shot the player
       has not declared yet) get exactly the old answer. */
    getFiringHex: function getFiringHex(shooter: Ship, weapon: Weapon, fireOrder?: FireOrder) {
        let sPosLaunch: Offset | null = null;

        let homingHex = window.weaponManager.getHomingLaunchHex(fireOrder);
        if (homingHex) return homingHex;

        if (weapon.hasSpecialLaunchHexCalculation) { //Does weapon have a different method of determining point of shot e.g. Proximity Laser?
            sPosLaunch = weapon.getFiringHex(shooter, weapon);
        } else {
            if (weapon.ballistic) {	 //standard ballistic calculation						
                sPosLaunch = window.shipManager.movement.getPositionAtStartOfTurn(shooter, window.gamedata.turn);
            } else { //Direct fire
                sPosLaunch = window.shipManager.getShipPosition(shooter);
            }
        }
        return sPosLaunch;
    },

    /* ============================================================
       calculateHitChange and its helpers (refactored DK 2026)
       Behavior preserved exactly; modifier accumulation broken out
       so the targeting tooltip can show a per-modifier breakdown.
       The pre-refactor monolithic version is preserved at the bottom
       of this block, commented out for reference.
       ============================================================ */

    // Mirrors calculateBaseHitChange but returns each component separately.
    computeBaseDefenceBreakdown: function computeBaseDefenceBreakdown(shooter: Ship, target: Ship, weapon: Weapon, base: number) {
        let jink = 0;
        let dew = 0;
        let bdew = 0;
        let sdew = 0;

        if ((target.flight || target.jinkinglimit > 0) && shooter) {
            if (!shooter.flight) {
                jink = window.shipManager.movement.getJinking(target);
            } else {
                if (shooter) {
                    let sPosHex = window.shipManager.getShipPosition(shooter);
                    let tPosHex = window.shipManager.getShipPosition(target);
                    if ((weapon.ballistic) || (!sPosHex.equals(tPosHex)) || (window.shipManager.movement.getJinking(shooter) > 0)) {
                        jink = window.shipManager.movement.getJinking(target);
                    }
                }
            }
            if (weapon && weapon.ignoreJinking) {
                jink = 0;
            }
        }

        if (!target.flight) {
            dew = window.ew.getDefensiveEW(target);
        } else if (window.ew.isFlightEwPool(target)) {
            /* ⭐ WALKERS OF SIGMA-957 (WALKERS_OF_SIGMA_PLAN.md 3.11, Stage 12) - A MAPMAKER'S OWN
               DEW, which is the half of the rule that is easy to forget: "Mapmaker DEW works
               exactly the same as ship DEW e.g. is ignored by fighters". The server has always
               read it - $dew = $target->getDEW($turn) works on a FighterFlight - so before Stage
               12 the two agreed only because no flight had ever had a DEW row. A ship shooting at
               a Mapmaker that took DEW would otherwise preview a hit chance the resolution does
               not honour.
               ⚠️ ew.getFlightDEW, NOT ew.getDefensiveEW: the latter is an alias for getEWLeft()
               and on a flight answers with the MINE-DETECTION allowance (see ew.js). */
            dew = window.ew.getFlightDEW(target);
        }

        sdew = window.ew.getSupportedDEW(target);
        bdew = window.ew.getSupportedBDEW(target, Boolean(weapon && weapon.ballistic)); //a ballistic: an Expert ELINT Officer's blanket counts a third (OFFICERS_PLAN.md Stage 20)

        /* WALKERS_OF_SIGMA_PLAN.md 3.13c: the total BEFORE the fighter waiver below, which is
           what cancels an ordinary fighter weapon's flight OEW (never its offensive bonus - the
           target's DEW, blanket and supported EW stack inside the subtraction). computeOEW cannot
           re-derive it, because the waiver has zeroed all three by the time it runs. 0 for every
           shot the waiver does not fire on.
           ⚠️ A useFlightEW weapon (the Mapmakers' Medium Lightning Array) is NOT waived: it uses
           ship rules, so the target's DEW/BDEW/SDEW stay in the profile total as for a ship.
           MIRROR PAIR with the FighterFlight branch of Weapon::calculateHitBase. */
        let defensiveEwBeforeWaiver = 0;

        if (shooter && shooter.flight && !weapon.ballistic && !weapon.useFlightEW) {
            defensiveEwBeforeWaiver = dew + bdew + sdew;
            dew = 0;
            bdew = 0;
            sdew = 0;
        }

        if (shooter && (target.factionAge < 3) && (window.shipManager.hasSpecialAbility(shooter, "AdvancedSensors"))) {
            bdew = 0;
            sdew = 0;
        }

        if (weapon && weapon.ignoreAllEW) {
            dew = 0;
            bdew = 0;
            sdew = 0;
        }

        let halfphase = 0;
        if (shooter && weapon) {
            if (window.shipManager.movement.isHalfPhased(target)) {
                halfphase = 4;
                if (weapon && weapon.ballistic) halfphase = 8;
            }
            if (shooter && window.shipManager.movement.isHalfPhased(shooter)) halfphase = 10;
        }

        return {
            base: base,
            dew: dew,
            sdew: sdew,
            bdew: bdew,
            //Stage 12/3.13c: only computeOEW reads this, and only for an ORDINARY fighter weapon. It
            //is NOT a modifier and must never join the goal - the three fields above are already 0
            //when it is non-zero, which is the fighter waiver saying the shot ignores defensive EW.
            defensiveEwBeforeWaiver: defensiveEwBeforeWaiver,
            jinking: jink,
            halfPhase: halfphase,
            total: base - dew - jink - bdew - sdew - halfphase
        };
    },

    // Returns shooter's offensive EW: { oew, soew }. Handles fighter offensive bonus path.
    // defensiveEw: the target's DEW + BDEW + SDEW as they stood BEFORE the fighter waiver zeroed
    // them (computeBaseDefenceBreakdown.defensiveEwBeforeWaiver). Stage 12 only; 0 otherwise.
    computeOEW: function computeOEW(shooter: Ship, target: Ship, weapon: Weapon, sPosTarget: Offset, defensiveEw?: number) {
        let oew = 0;
        let soew = 0;
        /* Stealth Coating's LOCK (SHIP_ENHANCEMENTS_PLAN.md D9): a weapon that uses OEW, fired by a
           unit holding OEW >= 1 on the target after disruption EW. Captured straight after the DIST
           subtraction, before the flight branch below turns oew into the offensive bonus.
           ⚠️ MIRROR PAIR with $coatingLock in Weapon::calculateHitBase (PHP). */
        let coatingLock = false;

        if (weapon.useOEW) {
            oew = window.ew.getTargetingEW(shooter, target);
            /* AEGIS SENSOR POD: the shooter's OEW at a flight one of its own pods has fired at this turn is the larger of the
               pod's output and the OEW + CCEW it holds there - never both. Before DIST, as on the server. Gated: AegisSensorPod.inGame
               is false in every game without one, a flight never carries a pod, and a pod can only be fired at a flight.
               ⚠️ MIRROR PAIR with the 'BonusOEW' block of BaseShip::getOEW (PHP). */
            if (window.AegisSensorPod.inGame && target.flight && !shooter.flight) oew = Math.max(oew, window.weaponManager.getAegisPodOEW(shooter, target));
            soew = window.ew.getSupportedOEW(shooter, target);
            let dist = window.ew.getDistruptionEW(shooter);
            oew -= dist;
            coatingLock = (oew >= 1);
            if (oew < 1) soew = 0;
            if (oew < 0) oew = 0;
        }

        if (shooter.flight === true) {
            let firstFighter = getSystemAt(shooter, 1);
            let OBcrit = window.shipManager.criticals.hasCritical(firstFighter, "tmpsensordown");
            //an EM storm's 1d3, capped when rolled (EM_STORM_PLAN.md #2) - ⚠️ MIRROR PAIR with the EMStormOffensive term in Weapon::calculateHitBase
            if (window.emStorm && window.emStorm.isActive()) OBcrit += window.emStorm.offensivePenalty(shooter);
            //the RAW Detect Mines amount, as the server's getEWByType (getDetectMEW adds minesweeperbonus, which the server's flight path does not)
            let mdew = window.ew.getDetectMEW(shooter) - (shooter.minesweeperbonus || 0);
            //each point costs 2 OB, 1 for a minesweeping flight (user ruling 2026-12-03) - ⚠️ MIRROR PAIR with $mdewCost in Weapon::calculateHitBase
            let mdewCost = shooter.minesweeper ? 1 : 2;
            /* ⭐⭐ WALKERS OF SIGMA-957 (WALKERS_OF_SIGMA_PLAN.md 3.11/3.13c) - THE FLIGHT'S OWN
               OEW, and the two ways a fighter weapon may use it. MIRROR PAIR with the
               `$shooter instanceof FighterFlight` branch of Weapon::calculateHitBase (PHP).
               CORRECTED 2026-09-11 from the rulebook text: the DEW contest belongs to the Pulsar.

               `oew` currently holds ew.getTargetingEW(shooter, target) - DIST, floored at 0, from
               the useOEW block above. For every flight in the game except a Mapmaker it is 0,
               because nothing else can write a flight OEW row - which is what makes both terms
               below free everywhere else.

                 ordinary fighter weapon   offensive bonus PLUS (flight OEW - target DEW, min 0).
                                           The target's DEW + BDEW + SDEW can cancel the OEW term
                                           but never eat into the bonus ("+0, not -2").
                 useFlightEW weapon        SHIP RULES: flight OEW is the lock, no offensive bonus.
                                           The target's defensive EW is NOT waived for it (see
                                           computeBaseDefenceBreakdown), and no OEW means the
                                           ordinary no-lock penalty in computeJammerNoLock.

               ⚠️ getTargetingEW would add CCEW against a flight target, which the server's
               FighterFlight::getOEW does not - harmless only because no flight can allocate CCEW
               (addCCEW carries notFlight, and Stage 12 relaxed the OEW entries alone).

               ⚠️ THE BALLISTIC BRANCH BELOW IS UNTOUCHED, matching the server: its `oew` is not a
               lock at all but a CONDITIONAL GRANT of the offensive bonus (navigator, arc, LoS,
               skindancing), and no flight with an EW pool carries a ballistic. */
            let flightOew = Math.max(0, oew);
            //max(0) here, not only on the sum below: the server clamps $effectiveOB before it is
            //used, so a crit-suppressed bonus must not eat into the flight's own OEW.
            //minus an Expert Evader's Evade not yet sent (officers.pendingEvadeOb; the server applies a sent one)
            let baseOB = shooter.offensivebonus - (window.officers ? window.officers.pendingEvadeOb(shooter) : 0);
            //a nebula halves the offensive bonus, rounding up (NEBULA_PLAN.md #7) - ⚠️ MIRROR PAIR with Nebula::offensiveBonus in Weapon::calculateHitBase
            if (window.nebula && window.nebula.isActive()) baseOB = window.nebula.offensiveBonus(baseOB);
            //a fighter mission's term goes on the bonus BEFORE the crit / mine deductions (FIGHTER_MISSIONS_PLAN.md D5) -
            //⚠️ MIRROR PAIR with FighterMissions::adjustOffensiveBonus in Weapon::calculateHitBase
            if (window.fighterMissions) baseOB = window.fighterMissions.adjustOffensiveBonus(shooter, target, weapon, baseOB);
            //an Expert Electrician's shunted power: OB for this turn's DIRECT fire, before the crit / mine deductions (OFFICERS_PLAN.md Stage 36) -
            //⚠️ MIRROR PAIR with Officers::shuntOb in Weapon::calculateHitBase
            if (!weapon.ballistic && window.officers) baseOB += window.officers.shuntOb(shooter);
            let effectiveOB = Math.max(0, baseOB - OBcrit - (mdew * mdewCost));

            if (weapon.ballistic) {
                //A ballistic's bonus is a CONDITIONAL GRANT, not a lock, and flight OEW plays no
                //part in it - the server sets $oew = 0 and then re-grants $effectiveOB alone, 1 more
                //with an Expert Missileer aboard (⚠️ MIRROR PAIR with $ballisticOB in weapon.php).
                oew = effectiveOB + (window.officers ? window.officers.missileObBonus(shooter) : 0);

                let shooterLoSBlocked = false;
                let blockedLosHex = window.gamedata.blockedHexes;
                if (blockedLosHex && blockedLosHex.length > 0) {
                    let shooterPos = window.shipManager.getShipPosition(shooter);
                    shooterLoSBlocked = window.mathlib.isLoSBlocked(shooterPos, sPosTarget, blockedLosHex);
                }
                if ((!shooter.hasNavigator &&
                    !window.weaponManager.isOnWeaponArc(shooter, target, weapon)) ||
                    shooterLoSBlocked ||
                    Object.values(shooter.skinDancing).includes(true) ||
                    Object.values(shooter.skinDancing).includes("Failed")) {
                    oew = 0;
                } else if (oew > 0 && !shooter.hasNavigator && window.weaponManager.craftFiresOtherWeapon(shooter, weapon, true)) {
                    /* A craft that fires its direct-fire guns this turn cannot use its OB to guide the missiles it launched,
                       unless the flight has a navigator. Asked last, so only a fighter's ballistic that would otherwise keep its
                       bonus pays for it - a walk over one craft's few systems. Ramming counted (true), as the server does.
                       ⚠️ MIRROR PAIR with Weapon::isFtrFiringNonBallisticWeapons in Weapon::calculateHitBase (PHP). */
                    oew = 0;
                }
            } else {
                oew = weapon.useFlightEW
                    ? flightOew
                    : (effectiveOB + Math.max(0, flightOew - (defensiveEw || 0)));
            }
            oew = Math.max(0, oew);
            if (oew == 0) soew = 0;
        }

        return { oew: oew, soew: soew, coatingLock: coatingLock };
    },

    // Computes jammer + no-lock penalties as a combined pair.
    // Returns { jammermod, noLockMod, soewSuppressed, oewSuppressed }.
    // Caller applies suppression to the OEW result it already holds.
    computeJammerNoLock: function computeJammerNoLock(shooter: Ship, target: Ship, weapon: Weapon, oew: number, distance: number, rangePenalty: number, calledid: number, fireOrder?: FireOrder) {
        let noLockPenalty = 0;
        let noLockMod = 0;
        let jammermod = 0;
        let soewSuppressed = false;
        let oewSuppressed = false;

        if (oew < 0.5) {
            noLockPenalty = 1;
        } else if (oew < 1) {
            noLockPenalty = 0.5;
        }

        if (shooter.mine) noLockPenalty = 0; //mines assume lock; jammer may still apply

        /* WALKERS_OF_SIGMA_PLAN.md 3.13c: a useFlightEW shot takes this penalty exactly like a
           ship - its oew is the allocated OEW, uncancelled by DEW, so it is < 1 only when no OEW
           was allocated. MIRROR PAIR with the same comment in Weapon::calculateHitBase. */

        jammermod = window.ew.getJammerValueFromTo(shooter, target);

        if (jammermod > 0) {
            soewSuppressed = true; //jammer negates SOEW
        }

        if (weapon.ignoreAllEW) {
            noLockPenalty = 0;
            jammermod = 0;
            oewSuppressed = true;
            soewSuppressed = true;
        }

        if (!weapon.noLockPenalty) {
            jammermod = 0;
            noLockPenalty = 0;
        }

        if ((jammermod > 0) || (noLockPenalty > 0)) {
            if (weapon.doubleRangeIfNoLock) { //e.g. Antimatter
                let modifiedDistance = distance * (1 + noLockPenalty);
                noLockMod = window.weaponManager.calculateRangePenalty(modifiedDistance, weapon, target, calledid, fireOrder) - rangePenalty;
                modifiedDistance = distance * (1 + jammermod);
                jammermod = window.weaponManager.calculateRangePenalty(modifiedDistance, weapon, target, calledid, fireOrder) - rangePenalty;
            } else {
                noLockMod = rangePenalty * noLockPenalty;
                jammermod = jammermod * rangePenalty;
            }
            jammermod = jammermod - noLockMod; //noLock cannot be overcome by sensors
            if (jammermod < 0) jammermod = 0;
        }

        //jammer and jinking do not stack
        if (target.flight) {
            let jinking = window.shipManager.movement.getJinking(target);
            if (jinking > jammermod) {
                jammermod = 0;
            } else {
                jammermod = jammermod - jinking;
            }
        }

        return { jammermod: jammermod, noLockMod: noLockMod, soewSuppressed: soewSuppressed, oewSuppressed: oewSuppressed };
    },

    // Returns weapon fire-control value, including HyachComputer bonus and ballistic LoS-blocked logic.
    // calledid (optional): a called shot at a system carrying fireControlIndexOverride (Kirishiac
    // Orbital: "targeted as if a fighter") uses that FC category instead of the target ship's.
    computeFireControl: function computeFireControl(shooter: Ship, target: Ship, weapon: Weapon, sPosTarget: Offset, calledid: number) {
        let fcIndexOverride: number | null = null;
        if (calledid > 0) {
            let calledFCSystem = window.shipManager.systems.getSystem(target, calledid);
            if (calledFCSystem && calledFCSystem.fireControlIndexOverride != null) {
                fcIndexOverride = calledFCSystem.fireControlIndexOverride;
            }
        }

        let firecontrol = (fcIndexOverride != null) ? weapon.fireControl[fcIndexOverride] : window.weaponManager.getFireControl(target, weapon);
        /* An officer the player has just ordered to move (OFFICERS_PLAN.md Stage 10) serves nowhere this turn: the server
           drops his +1 once the move is committed, so the preview drops it now. 0 for every ordinary weapon. */
        if (firecontrol !== null && firecontrol !== undefined && window.officers) firecontrol -= window.officers.pendingMoveFireControl(shooter, weapon);
        /* A nebula halves a fire control bonus (rounding up) and doubles a penalty (NEBULA_PLAN.md #5) - the weapon's own
           figure only: the Hyach Computer's bonus below is "not affected by ... nebulas" (KS). ⚠️ MIRROR PAIR with
           Nebula::fireControl in Weapon::calculateHitBase, which applies it at the same point. */
        let nebulaActive = !!(window.nebula && window.nebula.isActive());
        if (nebulaActive) firecontrol = window.nebula.fireControl(firecontrol);

        if (window.shipManager.hasSpecialAbility(shooter, "HyachComputer")) {
            let computer = window.shipManager.systems.getSystemByName(shooter, "hyachComputer") as ShipSystem; // TYPE-ODDITY: assumes a HyachComputer ship has the system (checked by special ability only)
            let FCIndex = (fcIndexOverride != null) ? fcIndexOverride : window.weaponManager.getFireControlIndex(target);
            let bonusfirecontrol = computer.getFCAllocated(FCIndex as number); // getFireControlIndex's lookup
            firecontrol += bonusfirecontrol;
        }

        if (weapon.ballistic && (!shooter.flight) && !weapon.ignoresLoS) {
            if (!(firecontrol <= 0)) {
                let blockedLosHex = window.gamedata.blockedHexes;
                let shooterPos2 = window.shipManager.getShipPosition(shooter);
                let loSBlocked = window.mathlib.isLoSBlocked(shooterPos2, sPosTarget, blockedLosHex);
                if (loSBlocked) {
                    if (weapon instanceof (window as Any).AmmoMissileRackS) {
                        if (weapon.hasOwnProperty('basicFC') && Array.isArray(weapon.basicFC) && weapon.basicFC.length > 0) {
                            let basicFC = weapon.basicFC[window.weaponManager.getFireControlIndex(target)!];
                            firecontrol -= Number(nebulaActive ? window.nebula.fireControl(basicFC) : basicFC); //the launcher's share, as halved above (Number(): a missing entry -> NaN, as legacy)
                        }
                    } else {
                        firecontrol = 0;
                    }
                }
            }
        }

        return firecontrol;
    },

    // Returns the rest of the per-shot modifiers, broken into:
    //   defensiveSystems  (positive - subtracted from goal)
    //   calledShot        (signed - added to goal when calledid > 0)
    //   otherTotal        (signed sum of otherDetail entries)
    //   otherDetail       ([{label, value}, ...] for future tooltip expansion)
    //   launchPos (optional): the ballistic's launch hex, per ORDER. Mirrors the server's $posmod
    //                         argument to getHitChanceMod - it is the bearing the target's
    //                         arc-limited defensive systems are tested against.

    /* ------------------------------------------------------------------------------------
       WALKERS OF SIGMA-957 - ENERGY DRAINING FIELD targeting penalty, CLIENT MIRROR.
       (WALKERS_OF_SIGMA_PLAN.md 2.1, Stage 4.)

       Server twin: TacGamedata::getEdfPenaltyHexes(). Returns a raw HEX COUNT - how many hexes
       of somebody ELSE'S field lie BETWEEN the two ends.

       ⚠️⚠️ INTERVENING HEXES ONLY (user ruling, 2026-09-04): mathlib.hexLine mirrors the
       server's i = 0 .. steps and so returns BOTH endpoints, and neither of them counts. The
       shot is drained by the field it crosses, not by the field its two ends are standing in.
       Adjacent and same-hex shots therefore cross nothing. Change this with its server twin.

       The count is -1 to hit per hex, DOUBLED for a young or middleborn race's Plasma and
       Antimatter - see getEdfPenalty below, which mirrors Weapon::getEdfHitPenalty. Plasma's
       extra helping at damage time is server-side only (Weapon::getEdfDamageRangeBonus); the
       client draws no damage preview, and neither class touches the RANGE arithmetic anywhere.

       "Somebody else's" is the shooter's team: a hex covered ONLY by the shooter's own team is
       free, which is the rules' "the rest of the fleet of the ship deploying the EDF is immune".

       ⚠️ Gated on gamedata.edfHexes, which the server publishes as null (never []) when no field
       is on the board - so an ordinary game costs one property read per preview. gamedata.js
       must copy the key by name or this reads null forever; see the note beside cpdAdaptation
       in parseServerData.
       ------------------------------------------------------------------------------------ */
    getEdfPenaltyHexes: function getEdfPenaltyHexes(fromPos?: Offset, toPos?: Offset, shooterTeam?: number | null) {
        let map = window.gamedata && window.gamedata.edfHexes;
        if (!map) return 0;
        if (!fromPos || !toPos) return 0;

        let line = window.mathlib.hexLine(fromPos, toPos);
        let count = 0;
        for (let i = 1; i < line.length - 1; i++) { //INTERVENING ONLY - endpoints deliberately skipped
            let entry = map[(line[i] as HexCoord).q + ',' + (line[i] as HexCoord).r]; // i < length - 1
            if (!entry) continue;
            let teams = Object.keys(entry.teams || {});
            //own-fleet immunity: covered by exactly one team, and that team is the shooter's
            if (shooterTeam !== null && shooterTeam !== undefined
                && teams.length === 1 && String(teams[0]) === String(shooterTeam)) continue;
            count++;
        }
        return count;
    },

    /* The full penalty in d20 units, doubling included. Mirrors Weapon::getEdfHitPenalty:
       -1 per INTERVENING hex, doubled for a young or middleborn race's Plasma and Antimatter,
       which is the whole of "especially disruptive to plasma and antimatter" as far as a to-hit
       roll is concerned. Plasma also counts each hex twice for its rangeDamagePenalty, but that
       is a damage-time figure the client never previews - and NEITHER class changes the range
       the ordinary range penalty is computed at. Keep this in step with the server. */
    getEdfPenalty: function getEdfPenalty(shooter: Ship, target: Ship, weapon: Weapon, launchPos: Offset, targetPos: Offset) {
        let hexes = window.weaponManager.getEdfPenaltyHexes(launchPos, targetPos,
                        (shooter && shooter.team !== undefined) ? shooter.team : null);
        if (hexes <= 0) return 0;
        if (shooter && shooter.factionAge < 3
            && (weapon.weaponClass === 'Plasma' || weapon.weaponClass === 'Antimatter')) {
            return hexes * 2; //"especially disruptive to plasma and antimatter"
        }
        return hexes;
    },
    /* A fighter's TAIL GUN (OFFICERS_PLAN.md Stage 21; `tailGun` from the static blueprint): -2 (-10%) on a turn its craft also
       fires another DIRECT-FIRE weapon - not a ballistic launch, an interception, a Meteor Defence declaration or the ramming attack
       (user ruling 2026-10-21) - unless the flight has a
       navigator; under an Expert Tailgunner no penalty, or +1 on a tail gun that has none. The shown chance follows the orders
       declared so far: a tail gun declared BEFORE its craft's other guns shows no penalty, though the server's resolution has it.
       ⚠️ MIRROR PAIR with Weapon::getTailGunMod (PHP). */
    TAIL_GUN_PENALTY: 2,
    getTailGunMod: function getTailGunMod(shooter: Ship, weapon: Weapon) {
        if (!weapon || !weapon.tailGun || !shooter || !shooter.flight) return 0;
        let penalised = !shooter.hasNavigator;
        if (window.officers && window.officers.hasTailgunner(shooter)) return penalised ? 0 : window.officers.TAILGUNNER_BONUS;
        if (!penalised || !window.weaponManager.craftFiresOtherWeapon(shooter, weapon)) return 0;
        return -window.weaponManager.TAIL_GUN_PENALTY;
    },

    /* A weapon on a craft with a RAMMING PROW (`ramProw` from the live payload, Weapon::fitRamProw): -2 (-10%) to hit. Its arc
       arrives with the payload too, and a ballistic one may not be fired at all (selectWeapon).
       ⚠️ MIRROR PAIR with Weapon::getRamProwMod (PHP). */
    RAM_PROW_PENALTY: 2,
    getRamProwMod: function getRamProwMod(weapon: Weapon) {
        return (weapon && weapon.ramProw) ? -window.weaponManager.RAM_PROW_PENALTY : 0;
    },

    //Weapon::firedOffensivelyOnTurn over the weapon's craft's OTHER direct-fire weapons, this turn.
    //countRamming: the ramming attack counts as firing - true for a missile's OB (Weapon::isFtrFiringNonBallisticWeapons
    //does not skip it); left out for the tail gun (Weapon::craftFiresOtherWeapon does).
    craftFiresOtherWeapon: function craftFiresOtherWeapon(shooter: Ship, weapon: Weapon, countRamming?: boolean) {
        let craft = window.shipManager.systems.getFighterBySystem(shooter, weapon.id);
        if (!craft) return false;
        for (const sys of valuesOf(craft.systems)) {
            if (!sys || sys.id == weapon.id || !sys.weapon || (sys.isRammingAttack && !countRamming) || sys.ballistic) continue;
            for (const fire of valuesOf(sys.fireOrders)) {
                if (fire.weaponid != sys.id || fire.turn != window.gamedata.turn) continue;
                if (fire.type === 'meteorDefence' || String(fire.type).indexOf('ntercept') !== -1) continue;
                return true;
            }
        }
        return false;
    },

    //The first 'normal' order of THIS turn on a system, or null - what the server's getFireOrders($turn) loop picks.
    getNormalOrderThisTurn: function getNormalOrderThisTurn(system: ShipSystem): FireOrder | null {
        for (const fire of valuesOf(system.fireOrders)) {
            if (fire.turn == window.gamedata.turn && fire.type === 'normal') return fire;
        }
        return null;
    },

    /* AEGIS SENSOR POD - the best output among the shooter's own pods whose first 'normal' order this turn is at the target
       (getOutput: 0 when destroyed or off, and its OutputReduced3 critical switches it off). 0 when none.
       Called only behind AegisSensorPod.inGame (computeOEW). ⚠️ MIRROR PAIR with the 'BonusOEW' block of BaseShip::getOEW (PHP). */
    getAegisPodOEW: function getAegisPodOEW(shooter: Ship, target: Ship) {
        let best = 0;
        for (const pod of valuesOf(shooter.systems)) {
            if (!(pod instanceof window.AegisSensorPod)) continue;
            let order = window.weaponManager.getNormalOrderThisTurn(pod);
            if (!order || order.targetid != target.id) continue;
            best = Math.max(best, window.shipManager.systems.getOutput(shooter, pod));
        }
        return best;
    },

    /* GROME TARGETING ARRAY - the to-hit bonus (d20 points) the arrays fired at the target this turn give a shot by the shooter:
       each array of the shooter's own, or an ESCORT array of a ship of its team within 5 hexes, whose first 'normal' order this
       turn is at the target - not destroyed, not off. The best counts in full, each next one 1 less (never below 0). A flight's
       shot gets nothing. The array's raw output, as GromeTargetingArray::getOutput reads it (an OutputReduced critical lowers no
       bonus on the server). A Haphazard Targeting malfunction is rolled at resolution and cannot be previewed.
       Only arrays the page can see count: a teammate's uncommitted array order is not on this page.
       Called only behind GromeTargetingArray.inGame (computeShotModifiers).
       ⚠️ MIRROR PAIR with TargetingArrayHandler::getHitBonus / sortByOutput (PHP). */
    getTargetingArrayBonus: function getTargetingArrayBonus(shooter: Ship, target: Ship) {
        if (shooter.flight) return 0;
        let outputs: number[] = [];
        for (const unit of valuesOf(window.gamedata.ships)) {
            let ownShip = (unit.id == shooter.id);
            if (!ownShip && unit.team != shooter.team) continue; //only the shooter's own, or a teammate's escort array
            let inEscortRange: boolean | null = null; //measured once per unit, and only if an escort array of it is fired at the target
            for (const array of valuesOf(unit.systems)) {
                if (!(array instanceof window.GromeTargetingArray)) continue;
                if (!ownShip && !array.escortArray) continue;
                let order = window.weaponManager.getNormalOrderThisTurn(array);
                if (!order || order.targetid != target.id) continue;
                if (window.shipManager.systems.isDestroyed(unit, array) || window.shipManager.power.isOffline(unit, array)) continue;
                if (!ownShip) {
                    if (inEscortRange === null) inEscortRange = window.mathlib.getDistanceBetweenShipsInHex(unit, shooter) <= 5;
                    if (!inEscortRange) continue;
                }
                outputs.push(array.output || 0);
            }
        }
        if (outputs.length === 0) return 0;
        outputs.sort(function (a, b) { return b - a; });
        let bonus = 0;
        for (const [r, output] of outputs.entries()) bonus += Math.max(0, output - r);
        return bonus;
    },

    computeShotModifiers: function computeShotModifiers(shooter: Ship, target: Ship, weapon: Weapon, calledid: number, distance: number, launchPos: Offset, fireOrder?: FireOrder) {
        /* Chromatic Pulse Driver shield adaptation (WALKERS_OF_SIGMA_PLAN.md 3.4). getHitChangeMod
           returns the ADAPTED total - that is what the server rolls and it must not change. But a
           breakdown that silently shows the target's shields one point weaker than their sheet says
           is unreadable, so the reduction is asked for separately and split back out: the
           'Defensive Systems' row shows the REAL shielding and 'Shield Adaptation' shows what the
           scan bought. calculateHitChange adds it straight back, so the goal is bit-identical.
           ⚠️ Gated on the same property the server's TacGamedata::$cpdAdaptationPresent publishes,
           so an ordinary game does one property read and does not even allocate the out-object. */
        let cpdDetail: { shieldAdaptation?: number } | null = (window.gamedata && window.gamedata.cpdAdaptation) ? {} : null;
        let defensiveSystems = target.getHitChangeMod(shooter, weapon, launchPos, cpdDetail);
        let shieldAdaptation = (cpdDetail && cpdDetail.shieldAdaptation) || 0;
        if (shieldAdaptation) defensiveSystems += shieldAdaptation; //un-reduce, FOR DISPLAY ONLY
        let calledShot = 0;
        let otherDetail: HitChanceDetail[] = [];

        if (target.mine) {
            let mdew = window.ew.getDetectMEW(shooter);
            //getDetectMEW already includes minesweeperbonus: the server's Detect Mines amount + minesweeperbonus, once (weapon.php calculateHitBase)
            let mineBonusActual = Math.max(0, mdew - distance - (target.signature as number)); // a mine (checked above) carries it
            if (mineBonusActual !== 0) otherDetail.push({ label: 'Mine Detection', value: mineBonusActual });
        }

        if (weapon.specialHitChanceCalculation) {
            let specialMod = weapon.calculateSpecialHitChanceMod(shooter, target, calledid, fireOrder);
            if (specialMod !== 0) otherDetail.push({ label: 'Weapon Special', value: specialMod });
        }

        /* Grome Targeting Arrays already fired at this target this turn - so a shot they lift above 0% may be declared.
           Gated: GromeTargetingArray.inGame is false in every game without one, and a flight's shot gets nothing.
           ⚠️ MIRROR PAIR with the TargetingArrayHandler::getHitBonus line in Weapon::calculateHitBase (PHP). */
        if (window.GromeTargetingArray.inGame && !shooter.flight) {
            let arrayBonus = window.weaponManager.getTargetingArrayBonus(shooter, target);
            if (arrayBonus !== 0) otherDetail.push({ label: 'Targeting Array', value: arrayBonus });
        }

        if (shooter.flight === true) {
            if (!weapon.ignoreJinking) {
                let shooterJink = window.shipManager.movement.getJinking(shooter);
                if (shooterJink !== 0) otherDetail.push({ label: 'Shooter Jinking', value: -shooterJink });
            }
            let pivotPenalty = window.shipManager.movement.combatPivotPenalty(shooter); //tripled after a Redline Pilot's pivot without the thrust (OFFICERS_PLAN.md Stage 32)
            if (pivotPenalty > 0) {
                otherDetail.push({ label: pivotPenalty > 1 ? 'Combat Pivot (Redline)' : 'Combat Pivot', value: -pivotPenalty });
            }
            let tailGun = window.weaponManager.getTailGunMod(shooter, weapon);
            if (tailGun !== 0) otherDetail.push({ label: tailGun > 0 ? 'Expert Tailgunner' : 'Tail Gun', value: tailGun });
            let ramProw = window.weaponManager.getRamProwMod(weapon);
            if (ramProw !== 0) otherDetail.push({ label: 'Ramming Prow', value: ramProw });
        } else {
            let rolling = (shooter.agile === true)
                ? window.shipManager.movement.hasRolled(shooter)
                : window.shipManager.movement.isRolling(shooter);
            if (rolling && !shooter.ignoreManoeuvreMods) {
                otherDetail.push({ label: 'Rolling', value: -3 });
            }
            if (window.shipManager.movement.hasPivotedForShooting(shooter) && !shooter.ignoreManoeuvreMods) {
                otherDetail.push({ label: 'Pivot for Shooting', value: -3 });
            }
            //an Expert Graviton Controller's rotation this turn (OFFICERS_PLAN.md Stage 31). ⚠️ MIRROR PAIR with Officers::rotationPenalty (PHP)
            if (window.officers && window.shipManager.movement.hasGravRotated(shooter) && !shooter.ignoreManoeuvreMods) {
                otherDetail.push({ label: 'Gravitic Rotation', value: -window.officers.GRAV_ROTATION_PENALTY });
            }
            if (shooter.osat && window.shipManager.movement.hasTurned(shooter)) {
                otherDetail.push({ label: 'OSAT Turn', value: -1 });
            }
            if (shooter.toHitBonus !== 0) {
                otherDetail.push({ label: 'Crew Quality', value: shooter.toHitBonus });
            }
            if (!shooter.osat) {
                let cnC = window.shipManager.systems.getSystemByName(shooter, "cnC") as ShipSystem; // TYPE-ODDITY: legacy assumes the ship has one (a null would throw)
                let penaltyToHit = -window.shipManager.criticals.hasCritical(cnC, "PenaltyToHit");
                let tmpHitReduction = -window.shipManager.criticals.hasCritical(cnC, "tmphitreduction");
                let shadowPilotPain = -window.shipManager.criticals.hasCritical(cnC, "ShadowPilotPain");
                if (penaltyToHit !== 0) otherDetail.push({ label: 'C&C: Penalty to Hit', value: penaltyToHit });
                if (tmpHitReduction !== 0) otherDetail.push({ label: 'C&C: Temp Hit Reduction', value: tmpHitReduction });
                if (shadowPilotPain !== 0) otherDetail.push({ label: 'Shadow Pilot Pain', value: shadowPilotPain });
            }
        }

        let standardCalledShot = false;
        if (calledid > 0) {
            let calledSystem = window.shipManager.systems.getSystem(target, calledid);
            if (calledSystem && calledSystem.targetProfile != null) {
                calledShot = 0; //flat fighter-style profile (Kirishiac Orbital) - no called-shot penalty or bonus; the profile replaces base defence in calculateHitChange
            } else {
                standardCalledShot = true;
                calledShot = weapon.calledShotMod;
                if (target.base) calledShot += weapon.calledShotMod; //double penalty vs bases
                if (calledSystem && calledSystem.calledShotBonus != null) calledShot += calledSystem.calledShotBonus;
            }
        }

        /* An Expert Warrior's precision strike (OFFICERS_PLAN.md Stage 28): his ship's first called shot without its penalty; and +2 at the
           unit his charge holds against (his +1 is in the weapon's fire control). ⚠️ MIRROR PAIR with the Stage 28 lines in Weapon::calculateHitBase. */
        let precision = window.officers ? window.officers.precisionStrike(shooter, weapon, target, standardCalledShot) : 0;
        if (precision !== 0) otherDetail.push({ label: 'Precision Strike', value: precision });
        let chargeHit = window.officers ? window.officers.chargeHitBonus(shooter, weapon, target) : 0;
        if (chargeHit !== 0) otherDetail.push({ label: 'Charge', value: chargeHit });
        /* This turn's Expert War Leader abilities (OFFICERS_PLAN.md Stage 34): his wrath, a center of glory, a taunt.
           ⚠️ MIRROR PAIR with the warLeaderShotBonus line in Weapon::calculateHitBase. */
        let warLeader = window.officers ? window.officers.warLeaderShotBonus(shooter, weapon, target) : 0;
        if (warLeader !== 0) otherDetail.push({ label: 'War Leader', value: warLeader });

        /* An Expert Gunner's once-per-battle shot (OFFICERS_PLAN.md Stage 10): +4 on his gun's first native Piercing
           shot, +3 on its first called shot. ⚠️ MIRROR PAIR with the gunnerShotBonus line in Weapon::calculateHitBase. */
        let gunnerShot = window.officers ? window.officers.gunnerShotBonus(shooter, weapon, standardCalledShot) : 0;
        if (gunnerShot !== 0) otherDetail.push({ label: 'Expert Gunner', value: gunnerShot });
        //Stage 19: an Expert Targeter's +4 on a called shot by a weapon he covers. ⚠️ MIRROR PAIR with Officers::targeterShotBonus.
        let targeterShot = window.officers ? window.officers.targeterShotBonus(shooter, weapon, standardCalledShot) : 0;
        if (targeterShot !== 0) otherDetail.push({ label: 'Expert Targeter', value: targeterShot });

        let ammo = weapon.getAmmo(null);
        if (ammo && ammo.hitChanceMod !== 0) {
            otherDetail.push({ label: 'Ammo', value: ammo.hitChanceMod });
        }

        let otherTotal =otherDetail.reduce(function (s, d) { return s + d.value; }, 0);
        return {
            defensiveSystems: defensiveSystems,
            shieldAdaptation: shieldAdaptation,
            calledShot: calledShot,
            otherTotal: otherTotal,
            otherDetail: otherDetail
        };
    },

    // New calculateHitChange. Returns:
    //   {
    //     hitChance: int,           // same number the old function returned
    //     autoHit: bool,
    //     isOutOfRange: bool,
    //     breakdownReason: string|null,  // set on early-return cases (Auto-hit, Out of range, etc.)
    //     modifiers: [{key,label,value}, ...],  // non-zero, ordered for tooltip
    //     _otherDetail: [{label,value}, ...]    // sub-breakdown of the 'Other' line
    //   }
    // Invariant: Math.round(sum(modifiers[*].value) / 20 * 100) === hitChance
    // fireOrder (optional): the ORDER being previewed. Only ballistics care, and only to resolve
    // their launch hex - see getFiringHex. Without it a homing missile's preview is computed from
    // its launcher's hex instead of the hex it is actually flying in from.
    calculateHitChange: function calculateHitChange(shooter: Ship, target: Ship, weapon: Weapon, calledid: Any, fireOrder?: FireOrder) { // calledid: a system id, -1, null (tooltip) or undefined (ballistics menu)
        function makeResult(hitChance: number, opts?: HitChanceOpts): HitChanceResult {
            opts = opts || {};
            return {
                hitChance: hitChance,
                autoHit: !!opts.autoHit,
                isOutOfRange: !!opts.isOutOfRange,
                breakdownReason: opts.breakdownReason || null,
                modifiers: [],
                _otherDetail: []
            };
        }

        if (weapon.autoHit) return makeResult(100, { autoHit: true, breakdownReason: 'Auto-hit' });

        if (weapon.isRammingAttack) {
            return window.weaponManager.calculateRamChance(shooter, target, weapon, calledid);
        }
        if (weapon.isBoardingAction) {
            return window.weaponManager.calculateBoardingAction(shooter, target, weapon);
        }

        //Sustained-overload weapons auto-hit/auto-miss based on previous turn target
        //The stored value is last turn's shotshit, so a multi-shot order (Type 7 Phaser, shots=2) can
        //store 2 - hence >= 1, matching the server's calculateHitBase, not === 1.
        if (window.shipManager.power.isOverloading(shooter, weapon)) {
            if (weapon.sustainedTarget && Object.keys(weapon.sustainedTarget).length > 0) {
                if (weapon.firingMode !== 1) return makeResult(0, { breakdownReason: 'Sustained: wrong firing mode' });
                if (!weapon.sustainedTarget.hasOwnProperty(target.id)) {
                    return makeResult(0, { breakdownReason: 'Sustained: wrong target' });
                } else if (weapon.sustainedTarget[target.id] >= 1) {
                    return makeResult(100, { autoHit: true, breakdownReason: 'Sustained: auto-hit' });
                }
            }
        }

        //Mass-driver-style weapons that require enormous immobile target
        if (weapon.targetsImmobile) {
            let ownSpeed = window.shipManager.movement.getSpeed(shooter);
            let targetSpeed = window.shipManager.movement.getSpeed(target);
            if (!target.Enormous || ownSpeed > 0 || targetSpeed > 0) return makeResult(0, { breakdownReason: 'Target not immobile' });
        }

        //Geometry: defence value + distance + sPosTarget (used by helpers for ballistics)
        //⭐ THE LAUNCH HEX IS PER-ORDER, not per-weapon (see getFiringHex). It decides which of the
        //target's profiles the shot is resolved against - and on the server it is
        //getHitSectionProfilePos($launchPos), the single largest term in the goal. Getting it from
        //the shooter for a homing re-attack is what made the preview disagree.
        let defence = 0;
        //a NUMBER (rounded to 2 places): a toFixed string concatenated in Antimatter's `distance + 3*crits` (ReducedRangeAntimatter), as the server's never does
        let distance = 0;
        let sPosTarget: Any = null; // an Offset for ballistics, null for direct fire (TYPE-ODDITY: the null goes on to params typed Offset | undefined)
        let sPosLaunch: Any = null; // the same
        if (weapon.ballistic) {
            sPosLaunch = window.weaponManager.getFiringHex(shooter, weapon, fireOrder);
            sPosTarget = window.shipManager.getShipPosition(target);
            defence = window.weaponManager.getShipDefenceValuePos(sPosLaunch, target);
            distance = Number(sPosLaunch.distanceTo(sPosTarget).toFixed(2));
        } else {
            defence = window.weaponManager.getShipDefenceValue(shooter, target);
            distance = Number(window.mathlib.getDistanceBetweenShipsInHex(shooter, target).toFixed(2));
        }

        //called shot at a system with a flat target profile ("targeted as if they were fighters" -
        //Kirishiac Orbitals): the system's own profile replaces the ship's bearing profile entirely
        //(computeShotModifiers skips the called-shot penalty/bonus for the same case)
        let flatProfile = false;
        if (calledid > 0) {
            let calledProfileSystem = window.shipManager.systems.getSystem(target, calledid);
            if (calledProfileSystem && calledProfileSystem.targetProfile != null) {
                defence = calledProfileSystem.targetProfile;
                flatProfile = true;
            }
        }

        let maxDistance = Math.max(weapon.range, weapon.distanceRange);
        //OFFICERS_PLAN.md Stage 29: an Expert Ballistic Officer's +5 distance range (Weapon::isInDistanceRange's twin; 0 stays unlimited)
        if (maxDistance > 0 && window.officers) maxDistance += window.officers.distanceRangeBonus(shooter, weapon);
        if ((maxDistance > 0) && (maxDistance < distance)) {
            return makeResult(0, { isOutOfRange: true, breakdownReason: 'Out of range' });
        }

        //Compute components via helpers
        let baseBreakdown = window.weaponManager.computeBaseDefenceBreakdown(shooter, target, weapon, defence);
        //Stage 12: defensiveEwBeforeWaiver is what a useFlightEW shot is contested by. Every other
        //shot gets 0 and computeOEW never looks at it.
        let ewLock = window.weaponManager.computeOEW(shooter, target, weapon, sPosTarget, baseBreakdown.defensiveEwBeforeWaiver);
        let rangePenalty = window.weaponManager.calculateRangePenalty(distance, weapon, target, calledid, fireOrder);
        let jammer = window.weaponManager.computeJammerNoLock(shooter, target, weapon, ewLock.oew, distance, rangePenalty, calledid, fireOrder);
        if (jammer.oewSuppressed) { ewLock.oew = 0; ewLock.soew = 0; ewLock.coatingLock = false; }
        else if (jammer.soewSuppressed) ewLock.soew = 0;
        /* Stealth Coating (SHIP_ENHANCEMENTS_PLAN.md §2.2.6): -1 profile on a covered facing, given the
           lock. Never under a flat called-shot profile, which replaces the bearing profile on the server
           AFTER the coating is taken off. A weapon that ignores all EW (oewSuppressed) holds no lock.
           ⚠️ MIRROR PAIR with the coating line in Weapon::calculateHitBase (PHP). */
        let profileCoating = (!flatProfile && ewLock.coatingLock)
            ? window.weaponManager.getProfileCoatingReduction(shooter, target, sPosLaunch) : 0;
        /* A target flight on Scout Penetration: both profiles -1 (FIGHTER_MISSIONS_PLAN.md §3.5). Never under a flat
           called-shot profile, which replaces it on the server. ⚠️ MIRROR PAIR with the profileModifier line in
           Weapon::calculateHitBase (PHP). */
        let missionProfile = (!flatProfile && window.fighterMissions) ? window.fighterMissions.profileModifier(target) : 0;
        let fireControl = window.weaponManager.computeFireControl(shooter, target, weapon, sPosTarget, calledid);
        //sPosLaunch threaded in for the same reason as above: the server passes $launchPos to
        //getHitChanceMod as $posmod, and it is what decides which ARC-LIMITED defensive systems
        //(shields, webs) actually cover the incoming shot.
        let shotMods = window.weaponManager.computeShotModifiers(shooter, target, weapon, calledid, distance, sPosLaunch, fireOrder);
        /* Walkers of Sigma-957 (Stage 4): -1 to hit per INTERVENING hex of somebody else's Energy
           Draining Field, doubled for young/middleborn Plasma and Antimatter. Mirrors the
           $edfPenalty line in Weapon::calculateHitBase. Nothing above it changes - neither class
           lengthens the range the range penalty is computed at.
           ⚠️ sPosLaunch/sPosTarget are only filled in for BALLISTICS above - direct fire leaves
           both null, so both ends are resolved here. The server measures the same two hexes:
           $launchPos comes from getFiringHex(), which answers the shooter's own hex for a
           non-ballistic, and $targetPos is $target->getHexPos(). A ballistic is drained along
           the line it actually flew, from where it was launched.
           ⚠️ getEdfPenaltyHexes' own gate on gamedata.edfHexes is what keeps this free in an
           ordinary game - one property read per preview and no line walk. */
        let edfFrom = sPosLaunch || window.shipManager.getShipPosition(shooter);
        let edfTo   = sPosTarget || window.shipManager.getShipPosition(target);
        let edfPenalty = window.weaponManager.getEdfPenalty(shooter, target, weapon, edfFrom, edfTo);

        //Goal: identical to old formula (baseDef - jammermod - noLockMod - rangePenalty + oew + soew + firecontrol + mod)
        //where mod = -defensiveSystems + calledShot + otherTotal
        //⭐ shieldAdaptation is a pure REGROUPING, not a new term: computeShotModifiers handed back
        //the target's FULL shielding plus the points a CPD scan removed from it, so subtracting the
        //full value and adding the reduction back reproduces the adapted total exactly. It is here
        //only so the breakdown can show the two separately; it is 0 in every game with no scan.
        let goal = baseBreakdown.total
                 - profileCoating
                 + missionProfile
                 - jammer.jammermod - jammer.noLockMod
                 - rangePenalty
                 + ewLock.oew + ewLock.soew + fireControl
                 - shotMods.defensiveSystems
                 + shotMods.shieldAdaptation
                 + shotMods.calledShot
                 + shotMods.otherTotal
                 - edfPenalty;
        /* A mine-capable defensive weapon (Interceptor, Guardian Array, Sentinel) at a Mine: -20% straight off the hit
           chance, after the d20 total is turned into a percentage - its fire control (usually null, counted as 0) is
           left as it is. ⚠️ MIRROR PAIR with `if($targetShip instanceof Mine) $fireOrder->needed -= 20;` in
           InterceptorMkI/GuardianArray::calculateHitBase (defensive.php). Legacy instead wrote fireControl[1] = -4 into
           the weapon, so its first preview had no penalty and every later one at any small target had FC -4. */
        let minePenalty = (target.mine && weapon.canShootMines) ? 20 : 0;
        let hitChance = window.weaponManager.goalToPercent(goal) - minePenalty;

        //Build modifier list (zeros omitted)
        let modifiers: HitChanceModifier[] = [];
        function pushIfNonZero(key: string, label: string, value: number) {
            if (value !== 0) modifiers.push({ key: key, label: label, value: value });
        }
        pushIfNonZero('base',             'Base Defense',      baseBreakdown.base);
        pushIfNonZero('profileCoating',   'Stealth Coating',   -profileCoating);
        pushIfNonZero('fighterMission',   'Fighter Mission',   missionProfile);
        pushIfNonZero('fireControl',      'Fire Control',      fireControl);
        pushIfNonZero('oew',              'OEW',               ewLock.oew);
        pushIfNonZero('soew',             'Supported OEW',     ewLock.soew);           
        pushIfNonZero('dew',              'DEW',               -baseBreakdown.dew);
        pushIfNonZero('sdew',             'SDEW',              -baseBreakdown.sdew);
        pushIfNonZero('bdew',             'BDEW',              -baseBreakdown.bdew);
        pushIfNonZero('targetJinking',    'Target Jinking',    -baseBreakdown.jinking);
        pushIfNonZero('halfPhase',        'Half-Phase',        -baseBreakdown.halfPhase);
        pushIfNonZero('range',            'Range',             -rangePenalty);
        pushIfNonZero('jammerNoLock',     'No Lock',            -(jammer.jammermod + jammer.noLockMod));
        pushIfNonZero('defensiveSystems', 'Defensive Systems', -shotMods.defensiveSystems);
        //Immediately under the shielding it is discounting, so the two read as one statement:
        //"Defensive Systems -20%, Shield Adaptation +5%".
        pushIfNonZero('shieldAdaptation', 'Shield Adaptation',  shotMods.shieldAdaptation);
        if (calledid > 0) pushIfNonZero('calledShot', 'Called Shot', shotMods.calledShot);
        pushIfNonZero('edfPenalty',       'Energy Draining Field', -edfPenalty);
        pushIfNonZero('other',            'Other',             shotMods.otherTotal);

        //Dev-mode invariant: breakdown sum must reproduce hitChance (the mine row is a whole -20%, taken after rounding)
        let sumCheck = modifiers.reduce(function (s, m) { return s + m.value; }, 0);
        pushIfNonZero('mineTarget',       'Defensive Weapon vs Mine', -minePenalty / 5);
        if (window.weaponManager.goalToPercent(sumCheck) - minePenalty !== hitChance) {
            console.warn('calculateHitChange breakdown sum mismatch', { sumCheck: sumCheck, hitChance: hitChance, goal: goal });
        }

        return {
            hitChance: hitChance,
            autoHit: false,
            isOutOfRange: false,
            breakdownReason: null,
            modifiers: modifiers,
            _otherDetail: shotMods.otherDetail
        };
    },

    /* ------------------------------------------------------------
       OLD calculateHitChange — kept for reference. Do not call.
       Replaced by the helper-based version above. Behavior preserved.
       ------------------------------------------------------------
    calculateHitChange: function calculateHitChange(shooter, target, weapon, calledid) {

        if (weapon.autoHit) return 100; //Some weapons always hit, let's just show 100% chance to prevent confusion at firing. DK - 12 Apr 2024

        if (weapon.isRammingAttack) {
            return weaponManager.calculateRamChance(shooter, target, weapon, calledid);
        }
        if (weapon.isBoardingAction) {
            return weaponManager.calculateBoardingAction(shooter, target, weapon);
        }

        //New check for sustained weapons, to see if they will auto-hit/auto-miss targets from previous turn.  If conditions not true, normal routine.
        if (shipManager.power.isOverloading(shooter, weapon)) {
            if (weapon.sustainedTarget && Object.keys(weapon.sustainedTarget).length > 0) {
                if (weapon.firingMode !== 1) return 0;
                if (!weapon.sustainedTarget.hasOwnProperty(target.id)) {
                    return 0;
                } else if (weapon.sustainedTarget[target.id] === 1) {
                    return 100;
                }
            }
        }

        //Weapons like Mass Drivers have special criteria for targets and shooter speed etc.
        if (weapon.targetsImmobile) {
            var ownSpeed = shipManager.movement.getSpeed(shooter);
            var targetSpeed = shipManager.movement.getSpeed(target);
            if (!target.Enormous || ownSpeed > 0 || targetSpeed > 0) return 0;
        }

        var defence = 0;
        var distance = 0;
        if (weapon.ballistic) {
            var sPosLaunch = weaponManager.getFiringHex(shooter, weapon);
            var sPosTarget = shipManager.getShipPosition(target);
            defence = weaponManager.getShipDefenceValuePos(sPosLaunch, target);
            distance = sPosLaunch.distanceTo(sPosTarget).toFixed(2);
        } else {
            defence = weaponManager.getShipDefenceValue(shooter, target);
            distance = mathlib.getDistanceBetweenShipsInHex(shooter, target).toFixed(2);
        }

        var maxDistance = Math.max(weapon.range, weapon.distanceRange);
        if ((maxDistance > 0) && (maxDistance < distance)) {
            return 0;
        }

        var baseDef = weaponManager.calculateBaseHitChange(target, defence, shooter, weapon);

        var soew = 0;
        var dist = 0;
        var oew = 0;
        var mdew = 0;

        if (weapon.useOEW) {
            oew = ew.getTargetingEW(shooter, target);
            soew = ew.getSupportedOEW(shooter, target);
            dist = ew.getDistruptionEW(shooter);
            oew -= dist;
            if (oew < 1) soew = 0;
            if (oew < 0) oew = 0;
        } else {
            oew = 0;
            soew = 0;
        }

        var mod = 0;

        if (target.mine) {
            mdew = ew.getDetectMEW(shooter);
            var mineBonus = (mdew + shooter.minesweeperbonus) - distance - target.signature;
            mod += Math.max(0, mineBonus);
        }

        mod -= target.getHitChangeMod(shooter, weapon);

        if (weapon.specialHitChanceCalculation) {
            mod += weapon.calculateSpecialHitChanceMod(shooter, target, calledid);
        }

        if (shooter.flight === true) {
            var firstFighter = shooter.systems[1];
            var OBcrit = shipManager.criticals.hasCritical(firstFighter, "tmpsensordown");
            mdew = ew.getDetectMEW(shooter);
            oew = shooter.offensivebonus - OBcrit - (mdew * 2);

            if (weapon.ballistic) {
                var shooterLoSBlocked = false;
                var blockedLosHex = gamedata.blockedHexes;
                if (blockedLosHex && blockedLosHex.length > 0) {
                    var shooterPos = shipManager.getShipPosition(shooter);
                    shooterLoSBlocked = mathlib.isLoSBlocked(shooterPos, sPosTarget, blockedLosHex);
                }
                if ((!shooter.hasNavigator &&
                    !weaponManager.isOnWeaponArc(shooter, target, weapon)) ||
                    shooterLoSBlocked ||
                    Object.values(shooter.skinDancing).includes(true) ||
                    Object.values(shooter.skinDancing).includes("Failed")) {
                    oew = 0;
                }
            }
            oew = Math.max(0, oew);
            if (oew == 0) soew = 0;

            if (!weapon.ignoreJinking) {
                mod -= shipManager.movement.getJinking(shooter);
            }

            if (shipManager.movement.hasCombatPivoted(shooter) && (!shooter.ignoreManoeuvreMods)) mod--;
        } else {
            if (shooter.agile === true) {
                if (shipManager.movement.hasRolled(shooter)) {
                    if (!shooter.ignoreManoeuvreMods) mod -= 3;
                }
            } else {
                if (shipManager.movement.isRolling(shooter)) {
                    if (!shooter.ignoreManoeuvreMods) mod -= 3;
                }
            }

            if (shipManager.movement.hasPivotedForShooting(shooter)) {
                if (!shooter.ignoreManoeuvreMods) mod -= 3;
            }

            if (shooter.osat && shipManager.movement.hasTurned(shooter)) {
                mod -= 1;
            }

            if (shooter.toHitBonus != 0) {
                mod += shooter.toHitBonus;
            }

            if (!shooter.osat) {
                mod -= shipManager.criticals.hasCritical(shipManager.systems.getSystemByName(shooter, "cnC"), "PenaltyToHit");
                mod -= shipManager.criticals.hasCritical(shipManager.systems.getSystemByName(shooter, "cnC"), "tmphitreduction");
                mod -= shipManager.criticals.hasCritical(shipManager.systems.getSystemByName(shooter, "cnC"), "ShadowPilotPain");
            }
        }
        if (calledid > 0) {
            mod += weapon.calledShotMod;
            if (target.base) mod += weapon.calledShotMod;
            var calledSystem = shipManager.systems.getSystem(target, calledid);
            if (calledSystem.calledShotBonus != null) mod += calledSystem.calledShotBonus;
        }

        var ammo = weapon.getAmmo(null);
        if (ammo) mod += ammo.hitChanceMod;

        var noLockPenalty = 0;
        var noLockMod = 0;
        if (oew < 0.5) {
            noLockPenalty = 1;
        } else if (oew < 1) {
            noLockPenalty = 0.5;
        }

        if (shooter.mine) noLockPenalty = 0;

        var jammermod = 0;
        jammermod = ew.getJammerValueFromTo(shooter, target);
        if (jammermod > 0) {
            soew = 0;
        }

        if (weapon.ignoreAllEW) {
            noLockPenalty = 0;
            jammermod = 0;
            oew = 0;
            soew = 0;
        }

        var rangePenalty = weaponManager.calculateRangePenalty(distance, weapon);
        if (!weapon.noLockPenalty) { jammermod = 0; noLockPenalty = 0; }
        if ((jammermod > 0) || (noLockPenalty > 0)) {
            if (weapon.doubleRangeIfNoLock) {
                var modifiedDistance = distance * (1 + noLockPenalty);
                noLockMod = weaponManager.calculateRangePenalty(modifiedDistance, weapon) - rangePenalty;
                modifiedDistance = distance * (1 + jammermod);
                jammermod = weaponManager.calculateRangePenalty(modifiedDistance, weapon) - rangePenalty;
            } else {
                noLockMod = rangePenalty * noLockPenalty;
                jammermod = jammermod * rangePenalty;
            }
            jammermod = jammermod - noLockMod;
            if (jammermod < 0) jammermod = 0;
        }

        if (target.flight) {
            var jinking = shipManager.movement.getJinking(target);
            if (jinking > jammermod) {
                jammermod = 0;
            } else {
                jammermod = jammermod - jinking;
            }
        }

        var firecontrol = weaponManager.getFireControl(target, weapon);
        if (target.mine && weapon.canShootMines) weapon.fireControl[1] = -4;

        if (shipManager.hasSpecialAbility(shooter, "HyachComputer")) {
            var bonusfirecontrol = 0;
            var computer = shipManager.systems.getSystemByName(shooter, "hyachComputer");
            var FCIndex = weaponManager.getFireControlIndex(target);
            bonusfirecontrol = computer.getFCAllocated(FCIndex);
            firecontrol += bonusfirecontrol;
        }

        if (weapon.ballistic && (!shooter.flight) && !weapon.ignoresLoS) {
            if (!(firecontrol <= 0)) {
                var loSBlocked = false;
                var blockedLosHex = gamedata.blockedHexes;
                var shooterPos2 = shipManager.getShipPosition(shooter);
                loSBlocked = mathlib.isLoSBlocked(shooterPos2, sPosTarget, blockedLosHex);

                if (loSBlocked) {
                    if (weapon instanceof AmmoMissileRackS) {
                        if (weapon.hasOwnProperty('basicFC') && Array.isArray(weapon.basicFC) && weapon.basicFC.length > 0) {
                            firecontrol -= weapon.basicFC[weaponManager.getFireControlIndex(target)];
                        }
                    } else {
                        firecontrol = 0;
                    }
                }
            }
        }

        var goal = baseDef - jammermod - noLockMod - rangePenalty + oew + soew + firecontrol + mod;
        var hitChance = Math.round(goal / 20 * 100);
        return hitChance;
    },
    ------------------------------------------------------------ */


    getFireControl: function getFireControl(target: Ship, weapon: Weapon): number {
        //NB: Gravitic Augmenter Mode 1 modifies fireControl SERVER-SIDE and force-sends the
        //altered value via weapon.php stripForJson (the generic isModified flag), so the values
        //here already include the augmenter mod — no client-side mirror needed.
        if (target.shipSizeClass > 1) {
            return weapon.fireControl[2];
        }
        if (target.shipSizeClass >= 0) {
            return weapon.fireControl[1];
        }
        if (target.mine == true) {
            return weapon.fireControl[1];
        }

        return weapon.fireControl[0];
    },

    getFireControlIndex: function getFireControlIndex(target: Ship) {
        if (target.shipSizeClass >= 2) return 2;
        if (target.shipSizeClass >= 0) return 1;
        if (target.shipSizeClass < 0) return 0;
    },


    /* WHICH FACING A SHOT ARRIVES ON - 'front' (330-30 off the bow), 'aft' (150-210) or 'side' -
       from the compass heading of the shooter (or of a ballistic's launch hex) as seen from the target.
       The one place these arcs live on the client: the defence value below is built on it, and so is
       the Stealth Coating's covered-facing test, so the two cannot disagree about a facing.
       ⚠️ MIRROR PAIR with BaseShip::getProfileCoatingFacing (PHP), which tests the same arcs on the
       relative bearing (SHIP_ENHANCEMENTS_PLAN.md §2.2.4/§2.2.6). */
    getShipDefenceFacingFromHeading: function getShipDefenceFacingFromHeading(shooterCompassHeading: number, target: Ship) {
        let targetFacing = window.shipManager.getShipHeadingAngle(target);
        if (window.mathlib.isInArc(shooterCompassHeading, window.mathlib.addToDirection(330, targetFacing), window.mathlib.addToDirection(30, targetFacing))) {
            return 'front';
        } else if (window.mathlib.isInArc(shooterCompassHeading, window.mathlib.addToDirection(150, targetFacing), window.mathlib.addToDirection(210, targetFacing))) {
            return 'aft';
        }
        return 'side';
    },

    getShipDefenceFacing: function getShipDefenceFacing(shooter: Ship, target: Ship) {
        return window.weaponManager.getShipDefenceFacingFromHeading(window.mathlib.getCompassHeadingOfShip(target, shooter), target);
    },

    // 'position' should be in HEX coordinate
    getShipDefenceFacingPos: function getShipDefenceFacingPos(position: Offset, target: Ship) {
        let targetPos = window.shipManager.getShipPosition(target);
        return window.weaponManager.getShipDefenceFacingFromHeading(window.mathlib.getCompassHeadingOfPoint(targetPos, position), target);
    },

    // 'position' should be in HEX coordinate
    getShipDefenceValuePos: function getShipDefenceValuePos(position: Offset, target: Ship): number {
        return (window.weaponManager.getShipDefenceFacingPos(position, target) === 'side') ? target.sideDefense : target.forwardDefense;
    },

    /* STEALTH COATING (SHIP_ENHANCEMENTS_PLAN.md §2.2.6) - the profile points the target's coating takes
       off this shot, 0 or profileCoatingMod. The caller has settled the lock (computeOEW's coatingLock)
       and that no flat called-shot profile replaces the bearing profile. profileCoating rides the payload
       only on a coated ship ('all' / 'fs' / 'front'). sPosLaunch is a ballistic's launch hex (D12).
       ⚠️ MIRROR PAIR with BaseShip::getProfileCoatingReduction (PHP). */
    getProfileCoatingReduction: function getProfileCoatingReduction(shooter: Ship, target: Ship, sPosLaunch?: Offset) {
        let coverage = target.profileCoating;
        if (!coverage) return 0;
        if (shooter && (target.factionAge < 3) && window.shipManager.hasSpecialAbility(shooter, "AdvancedSensors")) return 0;

        let facing = sPosLaunch ? window.weaponManager.getShipDefenceFacingPos(sPosLaunch, target)
                                : window.weaponManager.getShipDefenceFacing(shooter, target);
        let covered = (coverage === 'all')
            || (coverage === 'fs' && facing !== 'aft')
            || (coverage === 'front' && facing === 'front');
        return covered ? (Number(target.profileCoatingMod) || 1) : 0;
    },

    getShipHittingSide: function getShipHittingSide(shooter: Ship, target: Ship) {
        //Marcin Sawicki, October 2017: new approach!
        let shooterCompassHeading = window.mathlib.getCompassHeadingOfShip(target, shooter);
        let targetFacing = window.shipManager.getShipHeadingAngle(target);
        let toReturn: number[] = [];

        for (let i = 0; i < target.outerSections.length; i++) {
            let currSectionData = itemAt(target.outerSections, i);
            if (window.mathlib.isInArc(shooterCompassHeading, window.mathlib.addToDirection(currSectionData.min, targetFacing), window.mathlib.addToDirection(currSectionData.max, targetFacing))) {
                toReturn.push(currSectionData.loc);
            }
            //"loc" => $curr['loc'], "min" => $curr['min'], "max" => $curr['max'], "call" => $call
        }
        toReturn.sort();
        return toReturn;
    },


    getShipDefenceValue: function getShipDefenceValue(shooter: Ship, target: Ship): number {
        if (target.base) {
            return target.forwardDefense;
        }
        return (window.weaponManager.getShipDefenceFacing(shooter, target) === 'side') ? target.sideDefense : target.forwardDefense;
    },

    /* ==== MANUAL INTERCEPTION =================================================================
       Player-directed intercept assignment: select intercept-capable weapons in the Firing phase
       and click an incoming shot in the ship tooltip's INCOMING list to commit them to that shot.
       Automated interception (Firing::automateIntercept) still handles everything left unassigned.

       Every predicate here mirrors a server-side test in Firing::isLegalIntercept /
       Firing::validateManualIntercept. The server drops an illegal order silently - by design, so
       nothing leaks about hidden state - which means the client predicate has to be strict enough
       that a drop means a stale blueprint, not a legitimate click.

       Throughout, a "shot" is one entry from getAllBallisticsAgainst - {fireOrder, shooter, weapon}
       - optionally carrying .position, the launch hex the tooltip already resolved from the
       shooter's icon. ========================================================================= */

    /* Read a per-mode weapon flag WITHOUT changing the weapon's mode. The display path in
       ShipTooltipBallisticsMenu cycles changeFiringMode() to match an order, and weapon objects are
       shared between same-phpclass systems, so mutating one here would corrupt another's display.
       Falls back to the live field for weapons that have no array for that flag. */
    getModeFlag: function getModeFlag(weapon: Weapon, flagName: string, mode: number) {
        if (!weapon) return undefined;
        let fields = weapon as unknown as Record<string, Any>; // looked up by name
        let array = fields[flagName + 'Array'];
        if (array && array[mode] !== undefined) return array[mode];
        return fields[flagName];
    },

    /* Put a weapon into the mode one of its fire orders was declared in, for a DISPLAY-ONLY read (a
       hit-chance recalculation, a per-mode damage or range line), and hand back the mode it was in
       so the caller can put it back with restoreFiringMode.

       ⚠️⚠️ ALWAYS RESTORE IT. These are the LIVE system objects on the ship - the very objects a new
       declaration reads `firingMode` off (every weapon model builds its order with
       `firingMode: this.firingMode`) - so a display switch that is never undone silently re-arms the
       player's weapon. A homing missile still in the air is a CURRENT-TURN ballistic order sitting in
       'Homing' mode on a rack that is deliberately NOT counted as fired (isHomingReattack), so merely
       rendering its row in the INCOMING list or the declarations panel flipped the rack to Homing and
       the player's next launch went out as a homing missile they never chose (user report).

       The cycle is bounded by the number of declared modes: changeFiringMode() wraps around, so an
       order naming a mode this weapon does not have - the Chameleon fire-order remap can produce
       exactly that - would otherwise spin forever and hang the tab. */
    setModeForFireOrder: function setModeForFireOrder(weapon: Weapon, fireOrder: FireOrder) {
        if (!weapon || !fireOrder) return null;
        let previous = weapon.firingMode;
        //A multiModeSplit weapon holds orders in several modes at once, so it is left alone unless it
        //opts in with displaysOrdersInOwnMode: one whose per-mode numbers follow its firingMode (the
        //Vorlon Lightning Gun, the Heavy Slicer) is safe to switch per ORDER, now that every caller
        //restores it - and restoreFiringMode lets it rebuild its own readouts afterwards.
        if (weapon.multiModeSplit && !weapon.displaysOrdersInOwnMode) return previous;

        let wanted = fireOrder.firingMode;
        let guard = weapon.firingModes ? Object.keys(weapon.firingModes).length : 1;
        while (wanted != weapon.firingMode && guard-- > 0) {
            weapon.changeFiringMode();
        }
        return previous;
    },

    /* Undo setModeForFireOrder - put the weapon back in the mode the PLAYER left it in. */
    restoreFiringMode: function restoreFiringMode(weapon: Weapon, mode?: number | null) {
        if (!weapon || mode === null || mode === undefined) return;
        if (weapon.firingMode === mode) return;
        if (typeof weapon.setFiringMode === 'function') weapon.setFiringMode(mode);
        //Fallback for a weapon whose only way round is changeFiringMode (a magazine-fed rack skips
        //the modes it holds no ammo for) - same bound as above.
        let guard = weapon.firingModes ? Object.keys(weapon.firingModes).length : 1;
        while (weapon.firingMode !== mode && guard-- > 0) weapon.changeFiringMode();

        //Both switches ran updateFiringModeData, which rewrites the generic per-mode readouts
        //("Damage", "Fire control", "Loading"). An opted-in multiModeSplit weapon may keep its own
        //versions of those - the Heavy Slicer's pool-based damage and its charge-dependent Piercing
        //fire control - so let it rebuild them, or the ship window shows the generic ones until
        //something else happens to re-run initializationUpdate.
        if (weapon.displaysOrdersInOwnMode && typeof weapon.initializationUpdate === 'function') {
            weapon.initializationUpdate();
        }
    },

    /* Where an incoming shot is bearing FROM, in hex coordinates.
       Ballistic: the launch hex - what the server's getFiringHex resolves to, and what the tooltip
       already recorded as ball.position. Non-ballistic (a Sweeping shot): the server bears on the
       shooter's CURRENT hex, so a start-of-turn position would be the wrong answer. Moot while
       every Sweeping weapon in the game is uninterceptable, but it must not be inherited wrong. */
    getIncomingSourcePos: function getIncomingSourcePos(ball: IncomingBallistic) {
        let shooter = ball.shooter || window.gamedata.getShip(ball.fireOrder.shooterid);
        if (!ball.weapon || !ball.weapon.ballistic) {
            return shooter ? window.shipManager.getShipPosition(shooter) : null;
        }
        /* ⭐ A HOMING MISSILE IS NOT COMING FROM ITS LAUNCHER. On every pass after the first it
           runs in from the hex its TARGET was standing on when the last pass missed - that is the
           rules' "treating its target's previous location as its new launch hex for directional
           purposes", and the server has always resolved it that way through
           AmmoMissileRackS::getFiringHex. The launch hex rides on the ORDER (x/y), per-order and
           not per-weapon, so it is read here and not from hasSpecialLaunchHexCalculation.

           This is the bearing every interception predicate below measures: which defensive arcs
           cover the shot, and where a freeintercept escort has to be standing. Read off the
           shooter, two missiles chasing two different ships would both be judged as though they
           came in over the launching ship - and the escort geometry would be measured against a hull
           that may be nowhere near the missile's actual approach. */
        let homingHex = window.weaponManager.getHomingLaunchHex(ball.fireOrder);
        if (homingHex) return homingHex;
        if (ball.position) return new window.hexagon.Offset(ball.position);
        return shooter ? window.shipManager.movement.getPositionAtStartOfTurn(shooter) : null;
    },

    /* The per-ORDER launch hex of a homing missile re-attack, or null for anything else.
       Mirrors AmmoMissileRackS::getHomingLaunchHex on the server. */
    getHomingLaunchHex: function getHomingLaunchHex(fire?: FireOrder) {
        if (!window.weaponManager.isHomingReattack(fire)) return null;
        if (fire.x === undefined || fire.y === undefined) return null;
        if (fire.x === null || fire.y === null || fire.x === "null" || fire.y === "null") return null;
        return new window.hexagon.Offset(Number(fire.x), Number(fire.y));
    },

    /* Which firing mode would this weapon intercept in? Mirrors MissileLauncher::switchModeForIntercept.
       The current mode wins when it already has a rating; otherwise ONLY a canModesIntercept weapon
       (an Interceptor-missile rack) is allowed to look at its other modes - that flag is exactly the
       gate Firing::getUnassignedInterceptors uses before calling switchModeForIntercept, and without
       it an ordinary multi-mode weapon would silently intercept in a mode it is not set to.
       Returns null when the weapon cannot intercept in any mode. */
    getInterceptModeFor: function getInterceptModeFor(weapon: Weapon): number | null {
        if (!weapon || !weapon.weapon) return null;
        if (weapon.intercept > 0) return weapon.firingMode;
        if (!weapon.canModesIntercept) return null;
        if (window.mathlib.arrayIsEmpty(weapon.interceptArray)) return null;

        let bestMode: number | null = null;
        let bestValue = 0;
        for (let mode in weapon.interceptArray) {
            let value = weapon.interceptArray[mode];
            if (value > bestValue) {
                bestValue = value;
                bestMode = parseInt(mode, 10);
            }
        }
        return bestValue > 0 ? bestMode : null;
    },

    /* Intercept rating (d20 points) this weapon carries in a given mode - read from interceptArray
       rather than by switching the weapon, for the shared-object reason above. */
    getInterceptRatingInMode: function getInterceptRatingInMode(weapon: Weapon, mode: Any): number { // a firing mode number, or getInterceptModeFor's null (then indexes the "null" key)
        if (!weapon) return 0;
        let rating = (weapon.interceptArray && weapon.interceptArray[mode] !== undefined) ? weapon.interceptArray[mode] : (weapon.intercept || 0);
        /* A nebula: 1 less as the rating is spent, and an EM gun does not function (NEBULA_PLAN.md #8/#14) - so a gun
           taken to 0 drops out of the manual intercept options, the preview totals and Meteor Defence together.
           ⚠️ MIRROR PAIR with Weapon::getInterceptionMod / Firing::isValidInterceptor (PHP). */
        if (window.nebula && window.nebula.isActive()) {
            if (window.nebula.isEmDisabled(window.nebula.owningUnit(weapon), weapon, mode)) return 0;
            rating = window.nebula.interceptRating(rating);
        }
        return rating;
    },

    /* This turn's orders on one weapon, split by kind. selfIntercept is counted separately because
       it is a PERMISSION MARKER ("the automation may use me"), not a shot - the server's own gun
       arithmetic makes the same distinction. */
    countCurrentTurnOrders: function countCurrentTurnOrders(weapon: Weapon): { offensive: number; intercept: number; selfIntercept: number } {
        let counts: { offensive: number; intercept: number; selfIntercept: number } = { offensive: 0, intercept: 0, selfIntercept: 0 };
        if (!weapon || !weapon.fireOrders) return counts;
        for (const fire of items(weapon.fireOrders)) {
            if (fire.turn != window.gamedata.turn) continue;
            //A homing missile in flight is not a shot this launcher took this turn, which is exactly
            //what AmmoMissileRackS::firedOnTurn decides on the server. Counted, it would read as an
            //offensive order and bar the rack from being hand-assigned to interception (R7).
            if (window.weaponManager.isHomingReattack(fire)) continue;
            if (fire.type === 'selfIntercept') counts.selfIntercept++;
            else if (fire.type === 'intercept') counts.intercept++;
            else counts.offensive++;
        }
        return counts;
    },

    /* Does this shot admit interception AT ALL, independent of who might shoot at it?
       Returns null when it does, or a short reason for the disabled button's title.
       'uninterceptable' is deliberately NOT tested here: canInterceptUninterceptable is a property
       of the INTERCEPTOR, so an uninterceptable shot is a per-weapon question, answered in
       canInterceptBallistic. The row still reports it, from getInterceptDisabledReason. */
    getShotInterceptRefusal: function getShotInterceptRefusal(ball?: IncomingBallistic) {
        if (!ball || !ball.weapon || !ball.fireOrder) return 'Unknown shot';
        let mode = ball.fireOrder.firingMode;
        if (window.weaponManager.getModeFlag(ball.weapon, 'doNotIntercept', mode)) return 'Cannot be intercepted';
        if (window.weaponManager.getModeFlag(ball.weapon, 'hextarget', mode)) return 'Hex-targeted';
        if (!window.gamedata.getShip(ball.fireOrder.targetid)) return 'No target';
        /* A homing missile whose fire order has not reached the database cannot be NAMED by an
           intercept order (its targetid is the intercepted order's id), so the server would drop
           any declaration against it - Firing::automateIntercept resolves that id and -1 matches
           nothing. Say so rather than letting the player spend weapons on a silent no-op.
           Only reachable for a missile whose note predates the up-front row insert; a normal one
           carries a real id from the first load of the turn (HOMING_MISSILE_PLAN.md). */
        if (window.weaponManager.isHomingReattack(ball.fireOrder) && !(Number(ball.fireOrder.id) > 0)) {
            return 'Missile not yet trackable this turn';
        }
        return null;
    },

    /* Client mirror of AmmoMagazine::canDrawInterceptor. The server tracks rounds already committed
       to interception in a private per-request counter the client never sees, so count our own
       declared intercept orders for that mode instead. Non-magazine weapons pass trivially. */
    ammoAvailableForIntercept: function ammoAvailableForIntercept(ship: Ship, weapon: Weapon, mode: number) {
        if (!weapon || !weapon.checkAmmoMagazine) return true; //not magazine-fed - nothing to check

        //The magazine sits on the unit that carries the weapon: the ship itself, or the individual
        //fighter of a flight. Same lookup by name that getMagazineFireableAmmo uses.
        let unit: Ship | Fighter | undefined = ship;
        if (ship.flight) unit = window.shipManager.systems.getFighterBySystem(ship, weapon.id);
        if (!unit || !unit.systems) return false;

        let magazine: Any = null; // the unit's AmmoMagazine (remainingAmmo / ammoCountArray are not on the system type)
        for (const system of valuesOf(unit.systems)) {
            if (system.name == "ammoMagazine") { magazine = system; break; }
        }
        //Magazine-fed weapon on a unit with no magazine: the server's getAmmoMagazine returns null
        //and canInterceptAtAll refuses, so refuse here too.
        if (!magazine || !magazine.ammoCountArray) return false;
        if (!(magazine.remainingAmmo > 0)) return false;

        let modeName = weapon.firingModes ? weapon.firingModes[mode] : null;
        if (!modeName) return false;

        //canDrawInterceptor compares the mode's round count against rounds already committed to
        //interception THIS request. That counter is private and server-side, so mirror it by
        //counting the intercept orders this unit has already declared for the same round.
        let held = magazine.ammoCountArray[modeName] || 0;
        let declared = 0;
        for (const other of valuesOf(unit.systems)) {
            if (!other.fireOrders || !other.checkAmmoMagazine || !other.firingModes) continue;
            for (const fire of items(other.fireOrders)) {
                if (fire.type !== 'intercept') continue;
                if (fire.turn != window.gamedata.turn) continue;
                if (other.firingModes[fire.firingMode] !== modeName) continue;
                declared++;
            }
        }

        return (held - declared) >= 1;
    },

    //Same hex NOW - the Defensive Intercept rule (FIGHTER_MISSIONS_PLAN.md), which replaced the escort rule below
    sharesHexNow: function sharesHexNow(ship: Ship, other: Ship) {
        let nowSelf = window.shipManager.getShipPosition(ship);
        let nowOther = window.shipManager.getShipPosition(other);
        return !!(nowSelf && nowOther && nowSelf.equals(nowOther));
    },

    /* Same hex NOW and at the end of the previous turn - the fighter-escort rule the server applied
       in isLegalIntercept. RETIRED 2026-10-22 for the Defensive Intercept mission and kept for a revert
       (canInterceptBallistic's call is commented out). shipManager.isEscorting tests the start-of-turn
       position ONLY, which is why it could not be reused here: it would offer orders the server then drops. */
    sharesHexNowAndAtStartOfTurn: function sharesHexNowAndAtStartOfTurn(ship: Ship, other: Ship): boolean {
        let nowSelf = window.shipManager.getShipPosition(ship);
        let nowOther = window.shipManager.getShipPosition(other);
        if (!nowSelf || !nowOther || !nowSelf.equals(nowOther)) return false;

        let wasSelf = window.shipManager.movement.getPositionAtStartOfTurn(ship);
        let wasOther = window.shipManager.movement.getPositionAtStartOfTurn(other);
        if (!wasSelf || !wasOther) return false;
        return wasSelf.equals(wasOther);
    },

    /* Standard $freeintercept geometry: the protected unit must lie roughly opposite the incoming
       shot - within 60 degrees either side of the bearing away from it. Mirrors the arc built in
       isLegalIntercept. Both bearings are taken as absolute compass headings rather than relative
       ones: the server's relative transform (facing offset plus the rolled-ship mirror) is applied
       identically to both, and the window is symmetric about the opposite bearing, so it cancels. */
    isBetweenShooterAndTarget: function isBetweenShooterAndTarget(ship: Ship, target: Ship, ball: IncomingBallistic) {
        let sourcePos = window.weaponManager.getIncomingSourcePos(ball);
        if (!sourcePos) return false;

        let incomingHeading = window.mathlib.getCompassHeadingOfPoint(window.shipManager.getShipPosition(ship), sourcePos);
        let from = window.mathlib.addToDirection(incomingHeading, 120);
        let to = window.mathlib.addToDirection(from, 120);
        let targetHeading = window.mathlib.getCompassHeadingOfShip(ship, target);

        return window.mathlib.isInArc(targetHeading, from, to);
    },

    /* THE predicate. One weapon, one shot: may this weapon be hand-assigned to intercept it?
       Used by the button-enable test AND by the declaration loop, so the UI can never offer
       something the declaration would silently skip. */
    canInterceptBallistic: function canInterceptBallistic(ship: Ship, weapon: Weapon, ball?: IncomingBallistic) {
        if (window.gamedata.gamephase !== 3) return false; //R1 - Firing phase only
        if (!ship || !weapon || !weapon.weapon || !ball || !ball.fireOrder) return false;
        if (!window.gamedata.isMyShip(ship)) return false;
        //The weapon must be one of THIS unit's: the order is stamped with ship.id and the weapon's id, so another
        //unit's weapon would be written as whatever system holds that id here (game 4507 - see ShipTooltip.update).
        if (window.shipManager.systems.getSystem(ship, weapon.id) !== weapon) return false;
        if (window.shipManager.isDestroyed(ship)) return false;
        if (!ship.flight && window.shipManager.isDisabled(ship)) return false;

        if (window.shipManager.systems.isDestroyed(ship, weapon)) return false;
        if (window.shipManager.power.isOffline(ship, weapon)) return false;
        if (weapon.stowed) return false; //docked Kirishiac Orbital - non-operational
        if (weapon.autoFireOnly) return false; //server drives these; the player never assigns them
        if (!window.weaponManager.isLoaded(weapon)) return false;

        if (window.weaponManager.getShotInterceptRefusal(ball) !== null) return false;

        let incoming = ball.weapon;
        let mode = ball.fireOrder.firingMode;
        if (window.weaponManager.getModeFlag(incoming, 'uninterceptable', mode) && !weapon.canInterceptUninterceptable) return false;
        if (weapon.ballisticIntercept && !incoming.ballistic) return false; //may only stop ballistics

        //Rating, in the mode the order will actually carry (R6).
        let interceptMode = window.weaponManager.getInterceptModeFor(weapon);
        if (interceptMode === null) return false;
        if (window.weaponManager.getInterceptRatingInMode(weapon, interceptMode) <= 0) return false;

        //Weapons that price interception per DIE out of a shared pool rather than per gun. The
        //generic gun accounting below is meaningless for them, so they answer for themselves:
        //  - Molecular Slicer  - implements the pair of hooks and spends a die or a block of set
        //                        damage per engagement (Stage 7).
        //  - Hyperplasma Cutter - one die (-5%) per click, carried on the intercept order itself
        //                        (TRIAD_ADVANCED_FEATURES_PLAN.md §2).
        //A custom weapon WITHOUT the hooks is still refused.
        if (weapon.usesCustomInterceptAllocation) {
            if (typeof weapon.canDeclareManualIntercept !== 'function') return false;
            if (!weapon.canDeclareManualIntercept(ship)) return false;
        }

        //Gun accounting. Skipped entirely for the custom-allocation weapons above - guns are not
        //the currency they spend, and ->guns is 1 on a Slicer, which would cap it at one order.
        let counts = window.weaponManager.countCurrentTurnOrders(weapon);
        if (weapon.usesCustomInterceptAllocation) {
            //answered above, by the weapon itself
        } else if (weapon.ballistic || weapon.preFires) {
            //R7 - these declare in an EARLIER phase, so their orders are already committed and
            //nothing may be wiped to make room: they qualify only if they have fired nothing.
            if (counts.offensive > 0) return false;
            if (counts.intercept >= weapon.guns) return false;
            if (!window.weaponManager.ammoAvailableForIntercept(ship, weapon, interceptMode)) return false;
        } else if (weapon.canSplitShots) {
            //R3 - one gun per manual intercept; the rest stay available to fire or be auto-assigned.
            if (counts.offensive + counts.intercept >= weapon.guns) return false;
        }
        //A non-split direct-fire weapon needs no cap here: the click wipes its own uncommitted
        //orders and re-declares (R4), exactly as targetShip does in the opposite direction.

        //Arc, measured from where the shot is coming from.
        let sourcePos = window.weaponManager.getIncomingSourcePos(ball);
        if (!sourcePos) return false;
        if (!window.weaponManager.isPosOnWeaponArc(ship, sourcePos, weapon)) return false;

        //Who is being shot at?
        let target = window.gamedata.getShip(ball.fireOrder.targetid);
        if (!target) return false;

        if (target.id !== ship.id) { //fire directed at a third party - only some weapons may step in
            if (ball.fireOrder.shooterid === ship.id) return false; //never intercept your own shot
            if (target.team !== ship.team) return false;

            if (ship.flight) {
                /* ⭐ DEFENSIVE INTERCEPT REPLACES ESCORTING (FIGHTER_MISSIONS_PLAN.md, user 2026-10-22): ballistics
                   only, never fire aimed at another flight, and the flight must be flying the mission on the shot's
                   turn and share the ship's hex NOW - it no longer has to have started the turn there.
                   ⚠️ MIRROR PAIR with Firing::isLegalIntercept's flight branch. */
                if (!incoming.ballistic) return false;
                if (target.flight) return false;
                //if (!weaponManager.sharesHexNowAndAtStartOfTurn(ship, target)) return false; //the retired escort rule
                if (!window.weaponManager.sharesHexNow(ship, target)) return false;
                if (!window.fighterMissions || !window.fighterMissions.isDefensiveIntercept(ship, ball.fireOrder.turn)) return false;
            } else {
                if (!weapon.freeintercept) return false;
                //freeinterceptspecial weapons decide third-party legality in their own server-side
                //canFreeInterceptShot, which has no client mirror. Rather than offer an order the
                //server may drop, leave those to the automation - they keep working, and every one
                //of them can still be hand-assigned to fire aimed at its OWN ship.
                if (weapon.freeinterceptspecial) return false;
                if (!window.weaponManager.isBetweenShooterAndTarget(ship, target, ball)) return false;
            }
        }

        return true;
    },

    /* The eligible part of the current selection, ordered the way the server ranks interceptors in
       compareInterceptAbility: best rating first, faster-recharging first on a tie. Client and
       server therefore agree on what "strongest" means when the greedy fill spends them. */
    getSelectedInterceptorsFor: function getSelectedInterceptorsFor(ship: Ship, ball: IncomingBallistic) {
        let eligible: Weapon[] = [];
        for (let weapon of window.gamedata.selectedSystems) {
            if (window.weaponManager.canInterceptBallistic(ship, weapon, ball)) eligible.push(weapon);
        }

        eligible.sort(function (a, b) {
            let ra = window.weaponManager.getInterceptRatingInMode(a, window.weaponManager.getInterceptModeFor(a));
            let rb = window.weaponManager.getInterceptRatingInMode(b, window.weaponManager.getInterceptModeFor(b));
            if (ra !== rb) return rb - ra;
            let la = Math.max(a.loadingtime || 0, a.normalload || 0);
            let lb = Math.max(b.loadingtime || 0, b.normalload || 0);
            if (la !== lb) return la - lb;
            return a.id - b.id;
        });

        //Weapons that spend ONE shared pool (a ship's Hyperplasma Cutters - getInterceptPoolKey) answer a
        //click once between them: the first-ranked eligible one stands for the lot, so selecting all three
        //cutters still puts one die on the shot, not three.
        let poolsSeen: Record<string, boolean> = {};
        return eligible.filter(function (weapon) {
            if (typeof weapon.getInterceptPoolKey !== 'function') return true;
            let key = weapon.getInterceptPoolKey(ship);
            if (poolsSeen[key]) return false;
            poolsSeen[key] = true;
            return true;
        });
    },

    /* Why is the INTERCEPT button on this row disabled? Null when it is not. */
    getInterceptDisabledReason: function getInterceptDisabledReason(ship: Ship, ball: IncomingBallistic) {
        let shotRefusal = window.weaponManager.getShotInterceptRefusal(ball);
        if (shotRefusal) return shotRefusal;

        if (window.weaponManager.getSelectedInterceptorsFor(ship, ball).length > 0) return null;

        //Nothing eligible - say which of the two reasons it is, since they call for opposite actions.
        //A custom-allocation weapon counts as an interceptor only if it implements the manual hooks
        //(the Slicer and the Hyperplasma Cutter both do).
        let anyInterceptorSelected = window.gamedata.selectedSystems.some(function (weapon: Weapon) {
            if (weapon.usesCustomInterceptAllocation
                && typeof weapon.canDeclareManualIntercept !== 'function') return false;
            return window.weaponManager.getInterceptModeFor(weapon) !== null;
        });
        if (!anyInterceptorSelected) {
            let anyCustom = window.gamedata.selectedSystems.some(function (weapon: Weapon) {
                return weapon.usesCustomInterceptAllocation
                    && typeof weapon.canDeclareManualIntercept !== 'function';
            });
            return anyCustom
                ? 'Use this weapon\'s own intercept declaration'
                : 'No interceptor selected';
        }

        let mode = ball.fireOrder.firingMode;
        if (window.weaponManager.getModeFlag(ball.weapon, 'uninterceptable', mode)) return 'Uninterceptable';
        return 'No selected weapon can reach this shot';
    },

    /* Interception this side has DECLARED against one shot, in d20 points (x5 for a percentage).
       Mirrors Weapon::getInterceptionMod, degradation included: each interceptor after the first is
       worth one point less, but only where degradation applies at all - it is switched off against
       ballistics and against noInterceptDegradation weapons, unless the weapon sets
       doInterceptDegradation (the Nexus Laser Missiles).

       This is DECLARED interception only. Automated assignment happens server-side after commit and
       is deliberately not previewed, and a teammate's uncommitted orders are not in this payload -
       hence the "Committed" wording on the row rather than "Interception". */
    getDeclaredInterception: function getDeclaredInterception(fireOrderId: number | string, interceptedWeapon?: Weapon) {
        /* ⚠️ AN ORDER WITH NO ROW HAS NO IDENTITY, and crediting interception to it credits it to
           every other order in the same state. A server-generated shot that has not been inserted
           yet carries id -1, and an intercept order declared against one carries targetid -1 too -
           so the loop below matched BOTH, and two homing missiles in flight each showed the other's
           declared interception while the server, which resolves that targetid by id, threw the
           orders away entirely (game 4328). Homing re-attacks now arrive with a real id; this is
           what stops anything else in that state from repeating it.
           A locally-built order's id is a STRING ("<ship>_<weapon>_<n>") and must NOT be caught by
           this, hence the isNaN guard rather than a bare <= 0. */
        let numericId = Number(fireOrderId);
        if (!isNaN(numericId) && numericId <= 0) return 0;

        let degrades = interceptedWeapon
            ? (interceptedWeapon.doInterceptDegradation
                || !(interceptedWeapon.ballistic || interceptedWeapon.noInterceptDegradation))
            : true;

        let total = 0;
        let prior = 0;

        for (const ship of window.gamedata.ships || []) {
            let fires = window.weaponManager.getAllFireOrders(ship);
            for (let f in fires) {
                let fire = fires[f];
                if (fire.type !== 'intercept') continue;
                if (fire.turn != window.gamedata.turn) continue;
                if (fire.targetid != fireOrderId) continue;

                let weapon = window.shipManager.systems.getSystem(ship, fire.weaponid) as Weapon | null;
                if (!weapon) continue;

                let rating = window.weaponManager.getInterceptRatingInMode(weapon, fire.firingMode);
                if (degrades) rating -= prior;
                total += Math.max(0, rating);
                prior++;
            }
        }

        return total;
    },

    /* Base hit chance of an incoming shot, BEFORE interception.

       A BALLISTIC in flight has no stored hit chance at all: tac_fireorder has no `chance` column
       (the client-side field of that name never leaves the browser), and the row's `needed` stays 0
       until the shot resolves. So the obvious `chance ?? needed` reads 0% for every missile on the
       board - which made every ballistic look already-suppressed and stopped the greedy fill dead
       before it declared anything. The INCOMING row has always shown a LIVE recompute for these, so
       anything that subtracts interception has to start from the same number.

       A direct-fire (Sweeping) order does carry its declared chance, so that is preferred where it
       exists - it is what the row's own "normal" branches print. */
    getIncomingShotHitChance: function getIncomingShotHitChance(ball?: IncomingBallistic): number {
        if (!ball || !ball.fireOrder) return 0;

        if (ball.fireOrder.type === 'normal') {
            let stored = ball.fireOrder.chance ?? ball.fireOrder.needed;
            if (stored > 0) return stored;
        }

        let shooter = ball.shooter || window.gamedata.getShip(ball.fireOrder.shooterid);
        if (!shooter || !ball.weapon) return 0;

        //Same call - and therefore the same number - the row's headline and the grouping key use.
        //fireOrder carried so a homing re-attack resolves its own launch hex (see getFiringHex).
        //⚠️ Priced in the mode the SHOT was declared in, on THIS shot's own launcher. A grouped row
        //("4x Class-L Missile Rack (Antifighter)") is keyed on weapon NAME, so its members are
        //usually separate racks - and the row only switches its representative's rack, so every
        //other member was priced in whatever mode its rack was left in (game 4451: 75% / 60% /
        //60% / 60%). The greedy fill calls this from a click, after the row has restored even the
        //representative. A no-op when the caller has already switched this weapon.
        let restoreMode = window.weaponManager.setModeForFireOrder(ball.weapon, ball.fireOrder);
        try {
            return window.weaponManager.calculataBallisticHitChange({
                weaponid: ball.weapon.id,
                targetid: ball.fireOrder.targetid,
                shooterid: shooter.id,
                fireOrder: ball.fireOrder
            });
        } finally {
            window.weaponManager.restoreFiringMode(ball.weapon, restoreMode);
        }
    },

    /* Hit chance left on a shot once this side's declared interception is subtracted. NOT floored
       at 0 (user direction, 2026-08-20): the server does not floor 'needed - totalIntercept' for
       the roll either, and the overshoot is information the player is spending weapons to buy -
       "-25%" says "this shot is dead twice over, stop feeding it" where a floored 0% cannot.
       Every consumer must therefore cope with a negative. The greedy fill's `<= 0` test still
       advances correctly; the row formats a negative range with "to" so a leading minus cannot
       read as a second hyphen.

       The server behaves the same way: automateIntercept drops any shot whose
       'needed - totalIntercept' is <= 0, so an over-intercepted shot is simply gone. */
    getRemainingHitChance: function getRemainingHitChance(ball: IncomingBallistic) {
        let base = window.weaponManager.getIncomingShotHitChance(ball);
        let committed = window.weaponManager.getDeclaredInterception(ball.fireOrder.id, ball.weapon) * 5;
        return base - committed;
    },

    /* Commit ONE weapon to ONE shot. Returns the number of orders created. */
    declareInterceptWith: function declareInterceptWith(ship: Ship, weapon: Weapon, ball: IncomingBallistic) {
        let mode = window.weaponManager.getInterceptModeFor(weapon);
        if (mode === null) return 0;

        //Some weapons price a DEFENSIVE shot in a fixed firing mode regardless of the mode they
        //are set to - their doMultipleSelfIntercept overrides stamp firingMode 1 for exactly this
        //reason (VorlonDischargeCannon bills 5 x firingMode of power PER ORDER, so a mode-3
        //intercept would be charged 15 instead of 5). A manual intercept is the same kind of shot
        //and has to be stamped the same way. Only ever narrows the mode, never the rating: every
        //weapon that overrides this carries a flat ->intercept with no interceptArray.
        if (typeof weapon.getInterceptOrderMode === 'function') mode = weapon.getInterceptOrderMode(mode);

        //Weapons with their own interception currency declare through their own hook - the
        //Molecular Slicer spends a damage die or a block of set damage, not a gun (Stage 7). It
        //owns everything below, INCLUDING whether a selfIntercept marker is spent or reused, so
        //this returns straight out rather than falling through to the generic path.
        if (typeof weapon.declareManualIntercept === 'function') {
            return weapon.declareManualIntercept(ship, ball, mode);
        }

        //A selfIntercept marker offers the weapon to the automation; a targeted order supersedes
        //that offer, so trade one for the other (same consent, a strictly more specific
        //commitment). removeSelfInterceptSingle re-prices split weapons via recalculateForIntercept.
        if (window.weaponManager.canRemInterceptSingle(ship, weapon)) {
            window.weaponManager.removeSelfInterceptSingle(ship, weapon);
        }

        let orders = 1;
        if (!weapon.canSplitShots) {
            //R4 - a non-split weapon commits every gun to the shot it was pointed at. Its own
            //uncommitted orders are cleared first so a second click retargets rather than stacks.
            //NOT for split weapons: removeFiringOrder would wipe their offensive shots too, and on
            //a multiModeSplit weapon it detours through removeAllMultiModeSplit.
            if (!weapon.ballistic && !weapon.preFires && !weapon.multiModeSplit) {
                window.weaponManager.removeFiringOrder(ship, weapon);
            }
            orders = weapon.guns;
        }

        let damageClass = (weapon.data && weapon.data["Weapon type"])
            ? weapon.data["Weapon type"].toLowerCase() : '';

        for (let s = 0; s < orders; s++) {
            weapon.fireOrders.push({
                id: ship.id + "_" + weapon.id + "_" + (weapon.fireOrders.length + 1),
                type: 'intercept',
                shooterid: ship.id,
                //An intercept order's targetid is the id of the FIRE ORDER it is stopping - a
                //different id space from every other order type, where it is a unit id.
                targetid: ball.fireOrder.id,
                weaponid: weapon.id,
                calledid: -1,
                turn: window.gamedata.turn,
                firingMode: mode,
                shots: weapon.defaultShots,
                x: "null",
                y: "null",
                damageclass: damageClass
            } as FireOrder); // built by the client: the server fills the rest
        }

        window.webglScene.customEvent('SystemDataChanged', { ship: ship, system: weapon });
        return orders;
    },

    /* Commit the whole eligible selection to ONE named shot - the expanded sub-row's INTERCEPT,
       where the player has been explicit about which shot they mean. */
    targetBallistic: function targetBallistic(ship: Ship, ball?: IncomingBallistic) {
        if (window.gamedata.gamephase !== 3) return 0;
        if (!ship || !ball) return 0;

        let declared = 0;
        let eligible = window.weaponManager.getSelectedInterceptorsFor(ship, ball);

        for (let i = 0; i < eligible.length; i++) {
            let weapon = eligible[i] as Weapon; // i < length
            //Re-test: an earlier weapon in this pass may have drawn the last interceptor round.
            if (!window.weaponManager.canInterceptBallistic(ship, weapon, ball)) continue;
            if (window.weaponManager.declareInterceptWith(ship, weapon, ball) > 0) {
                declared++;
                if (window.weaponManager.isWeaponSpentForIntercept(ship, weapon)) {
                    window.weaponManager.unSelectWeapon(ship, weapon);
                }
            }
        }

        if (declared > 0) window.gamedata.shipStatusChanged(ship);
        return declared;
    },

    /* A weapon with shots left stays selected so the player can keep spending it; one that is out
       is unselected, matching what targetShip does through checkFinished. */
    isWeaponSpentForIntercept: function isWeaponSpentForIntercept(ship: Ship, weapon: Weapon) {
        //A custom-allocation weapon knows exactly when its pool is empty, and neither ->guns nor
        //the generic order count means anything to it (a Slicer's ->guns is 1, which would retire
        //it after a single engagement with most of its dice still in hand).
        if (typeof weapon.canDeclareManualIntercept === 'function') {
            return !weapon.canDeclareManualIntercept(ship);
        }
        if (!weapon.canSplitShots) return true; //committed every gun
        if (typeof weapon.checkFinished === 'function' && weapon.checkFinished()) return true;
        let counts = window.weaponManager.countCurrentTurnOrders(weapon);
        return (counts.offensive + counts.intercept) >= weapon.guns;
    },

    /* Greedy fill across the members of a grouped row (3x Missile). One click walks the eligible
       selection strongest-first and puts each weapon on the FOCUS shot - the first member still
       above 0% once declared interception is subtracted. When a member reaches 0% the focus moves
       on, so nothing is wasted on a shot that is already suppressed, and the click stops early if
       every member is suppressed. Allocation is at WEAPON granularity: a non-split weapon's guns
       all follow it onto the same shot (R4). */
    allocateIntercept: function allocateIntercept(ship: Ship, members?: IncomingBallistic[]) {
        if (window.gamedata.gamephase !== 3) return 0;
        if (!ship || !members || members.length === 0) return 0;

        let ordered = members.slice().sort(function (a, b) {
            return String(a.fireOrder.id).localeCompare(String(b.fireOrder.id), undefined, { numeric: true });
        });

        //One eligibility pass, against the first member: every member of a group shares shooter,
        //weapon, firing mode and geometry, so eligibility cannot differ between them.
        let eligible = window.weaponManager.getSelectedInterceptorsFor(ship, firstOf(ordered));
        let declared = 0;
        let focus = 0;

        for (let i = 0; i < eligible.length; i++) {
            while (focus < ordered.length && window.weaponManager.getRemainingHitChance(itemAt(ordered, focus)) <= 0) {
                focus++;
            }
            if (focus >= ordered.length) break; //whole group suppressed - spend nothing more

            let weapon = eligible[i] as Weapon; // i < length
            let ball = itemAt(ordered, focus);
            if (!window.weaponManager.canInterceptBallistic(ship, weapon, ball)) continue;

            if (window.weaponManager.declareInterceptWith(ship, weapon, ball) > 0) {
                declared++;
                if (window.weaponManager.isWeaponSpentForIntercept(ship, weapon)) {
                    window.weaponManager.unSelectWeapon(ship, weapon);
                }
            }
        }

        if (declared > 0) window.gamedata.shipStatusChanged(ship);
        return declared;
    },

    /* Does this weapon's whole contribution this turn consist of interception? True when it carries
       at least one manual 'intercept' order or 'selfIntercept' marker and nothing aimed at anyone.
       Drives the GREEN system-icon highlight that tells a defensive commitment apart from the
       orange "this weapon is shooting at something".

       Withdrawing a manual intercept is deliberately NOT offered in the ballistics tooltip: it is an
       ordinary fire order, so the ship window's existing remove button clears it like any other. */
    isInterceptOnly: function isInterceptOnly(ship: Ship, weapon: Weapon) {
        if (!weapon || !weapon.weapon) return false;
        let counts = window.weaponManager.countCurrentTurnOrders(weapon);
        return counts.offensive === 0 && (counts.intercept + counts.selfIntercept) > 0;
    },

    /* May this weapon be SELECTED in the Firing phase purely so it can be hand-assigned to
       interception? The normal selection gate in SystemIcon allows a phase-3 click only on a
       direct-fire weapon; a missile rack loaded with Interceptor missiles is intercept-capable but
       ballistic, so without this it cannot be picked up at all (D3).

       Note this asks only "is it selectable"; whether it may take a PARTICULAR shot is
       canInterceptBallistic's question, and the two agree on every test they share. */
    canManuallyInterceptWith: function canManuallyInterceptWith(ship: Ship, weapon: Weapon) {
        if (window.gamedata.gamephase !== 3) return false;
        if (!ship || !weapon || !weapon.weapon) return false;
        if (!window.gamedata.isMyShip(ship)) return false;
        if (window.shipManager.isAdrift(ship)) return false;
        if (window.shipManager.isDestroyed(ship)) return false;

        if (weapon.stowed) return false;
        if (weapon.autoFireOnly) return false;
        if (window.shipManager.systems.isDestroyed(ship, weapon)) return false;
        if (window.shipManager.power.isOffline(ship, weapon)) return false;
        if (!window.weaponManager.isLoaded(weapon)) return false;
        if (weapon.usesCustomInterceptAllocation) return false; //allocates per die, via its own dialog

        let mode = window.weaponManager.getInterceptModeFor(weapon);
        if (mode === null) return false;

        //R7 - a rack that launched in Initial Orders has fired; a rack that manually intercepts
        //cannot then launch. Its orders are already committed server-side, so nothing may be wiped
        //to make room.
        let counts = window.weaponManager.countCurrentTurnOrders(weapon);
        if (counts.offensive > 0) return false;
        if (weapon.canSplitShots) {
            if (counts.intercept >= weapon.guns) return false;
        } else if (counts.intercept > 0) {
            return false;
        }

        return window.weaponManager.ammoAvailableForIntercept(ship, weapon, mode);
    },

    canSelfIntercept: function canSelfIntercept(ship: Ship) {
        for (let weapon of window.gamedata.selectedSystems) {
            let loadingTimeActual = Math.max(weapon.loadingtime, weapon.normalload);//Accelerator (or multi-mode) weapons may have loading time of 1, yet reach full potential only after longer charging 
            if (window.weaponManager.isLoaded(weapon) && weapon.intercept >= 1 && loadingTimeActual > 1) {
                return true;
            }
        }
        return false;
    },

    checkSelfIntercept: function checkSelfIntercept(ship: Ship) {
        let invalid: Weapon[] = [];
        let valid: Weapon[] = [];

        for (let weapon of window.gamedata.selectedSystems) {

            if (window.weaponManager.hasFiringOrder(ship, weapon)) {
                window.weaponManager.removeFiringOrder(ship, weapon);
            }

            let loadingTimeActual = Math.max(weapon.loadingtime, weapon.normalload);//Accelerator (or multi-mode) weapons may have loading time of 1, yet reach full potential only after longer charging
            if (window.weaponManager.isLoaded(weapon) && weapon.intercept >= 1 && loadingTimeActual > 1) {
                valid.push(weapon);
            } else invalid.push(weapon);
        }

        if (valid.length > 0) {
            window.weaponManager.confirmSelfIntercept(ship, valid, invalid, "Do you want to order the selected weapons to intercept incoming fire ?");
        }
    },

    confirmSelfIntercept: function confirmSelfIntercept(ship: Ship, valid: Weapon[], invalid: Weapon[], message: string) {
        (window.confirm as typeof confirm).confirmWithOptions(message, "Yessss", "Nope", function (response: unknown) {
            if (response) {
                window.weaponManager.setSelfIntercept(ship, valid);
                for (let i in invalid) {
                    window.weaponManager.unSelectWeapon(ship, invalid[i] as Weapon); // for...in over an array
                }
            }
        });
    },

    /*check whether a long-recharge weapon is eligible for interception*/
    canSelfInterceptSingle: function checkSelfIntercept(ship: Ship, weapon: Weapon) {
        if (window.gamedata.gamephase != 3) return false;//declaration in firing phase only
        if (!weapon.weapon) return false;//only weapons can intercept ;)
        if (weapon.stowed) return false;//stowed (Kirishiac Orbital docked) - non-operational
        let loadingTimeActual = Math.max(weapon.loadingtime, weapon.normalload);//Accelerator (or multi-mode) weapons may have loading time of 1, yet reach full potential only after longer charging
        if ((weapon.intercept < 1) && !(window.weaponManager.canWeaponInterceptAtAll(weapon)) || (loadingTimeActual <= 1)) return false;//cannot intercept or quick to recharge anyway and will be auto-assigned
        if (weapon.ballistic && !(window.weaponManager.canWeaponInterceptAtAll(weapon))) return false;//no interception using ballistic weapons    
        if (window.weaponManager.hasFiringOrder(ship, weapon) && !weapon.canSplitShots) return false;//already declared and can't split shots.
        if (window.weaponManager.hasMeteorDefence(ship, weapon)) return false;//committed against meteors for the whole turn
        if (!window.weaponManager.isLoaded(weapon)) return false;//not ready to fire
        if (weapon.canSplitShots) {
            let canSelfIntercept = weapon.checkSelfInterceptSystem(); //Look to weapon itself now, to see if any special criteria should apply.
            if (!canSelfIntercept) return false;
        }
        return true;
    },

    onDeclareSelfInterceptSingle: function onDeclareSelfInterceptSingle(ship: Ship, weapon: Weapon) {
        if (!window.weaponManager.canSelfInterceptSingle(ship, weapon)) return; //last check whether weapon is eligible for that!
        if (weapon.canSplitShots) { //Discharge Gun/Slicers use their own logic here, so diverge to their own methods.
            weapon.doMultipleSelfIntercept(ship);
            let outOfShots = weapon.checkFinished();
            if (outOfShots) window.weaponManager.unSelectWeapon(ship, weapon);
            return;
        }
        let fireid = ship.id + "_" + weapon.id + "_" + (weapon.fireOrders.length + 1);
        let fire: Any = { // a client-built order: lacks the server-filled FireOrder fields (shotshit, rolled...) until it comes back
            id: fireid,
            type: "selfIntercept",
            shooterid: ship.id,
            targetid: ship.id,
            weaponid: weapon.id,
            calledid: -1,
            turn: window.gamedata.turn,
            firingMode: weapon.firingMode,
            shots: weapon.defaultShots,
            x: "null",
            y: "null",
            addToDB: true,
            damageclass: weapon.data["Weapon type"].toLowerCase()
        };
        weapon.fireOrders.push(fire);
        window.weaponManager.unSelectWeapon(ship, weapon);
    },

    /*declare self-intercept for all similar undeclared weapons*/
    onDeclareSelfInterceptSingleAll: function onDeclareSelfInterceptSingleAll(ship: Ship, weapon: Weapon) {
        let allWeapons: Weapon[] = [];
        if (ship.flight) {
            allWeapons = getFighters(ship)
                .map((fighter: Fighter) => fighter.systems)
                .reduce((all: ShipSystem[], weapons: ShipSystem[]) => all.concat(weapons), [] as ShipSystem[])
                .filter((system: ShipSystem): system is Weapon => system.weapon as boolean);
        } else {
            allWeapons = getSystemArray(ship).filter((system: ShipSystem): system is Weapon => system.weapon as boolean);
        }
        //group by BASE displayName so paired Kirishiac weapons ('...A'/'...B') count as one type
        let baseName = window.weaponManager.stripPairingSuffix(weapon.displayName);
        let similarWeapons = new Array();
        for (let i = 0; i < allWeapons.length; i++) {
            if (baseName === window.weaponManager.stripPairingSuffix((allWeapons[i] as Weapon).displayName)) { //this will include this particular system too, of course
                similarWeapons.push(allWeapons[i]);
            }
        }
        for (let i = 0; i < similarWeapons.length; i++) {
            let otherWeapon = similarWeapons[i];
            window.weaponManager.onDeclareSelfInterceptSingle(ship, otherWeapon); //will check whether weapon is actually eligible for such declaration
        }
    },

    //Some split shots weapons add self-intercepts at beginning of fireorders, this lets us check if such an order exists - DK
    canRemInterceptSingle: function canRemInterceptSingle(ship: Ship, weapon: Weapon) {
        if (window.gamedata.gamephase != 3) return false;//declaration in firing phase only
        if (!weapon.weapon) return false;//only weapons can intercept ;)        
        for (const fire of items(weapon.fireOrders)) {
            if (fire.type == "selfIntercept") {
                return true; //An order found
            }
        }
        return false;
    },

    //Some split shots weapons add self-intercepts at beginning of fireorders, this lets us remove them without deleting all offensive orders - DK
    removeSelfInterceptSingle: function removeSelfInterceptSingle(ship: Ship, weapon: Weapon) {
        for (const [i, fire] of items(weapon.fireOrders).entries()) {
            if (fire.type == "selfIntercept") {
                weapon.fireOrders.splice(i, 1);
                break; //we are only remove one order
            }
        }

        //On a weapon whose manual intercepts are PAID FOR by its markers (the Molecular Slicer -
        //MANUAL_INTERCEPTION_PLAN.md Stage 7), removing the last spare marker would strand an
        //engagement with nothing behind it. MolecularSlicerBeamL::getInterceptionMod pays out only
        //while engagements <= markers, so a stranded intercept order is worth exactly 0 - it would
        //still sit in the ship window looking committed. Withdraw it with the marker that bought it.
        if (typeof weapon.getSpareInterceptCapacity === 'function' && weapon.getSpareInterceptCapacity() < 0) {
            for (const [j, fire] of entriesNewestFirst(weapon.fireOrders)) {
                if (fire.type == "intercept") {
                    weapon.fireOrders.splice(j, 1);
                    break; //one marker bought one engagement - withdraw one
                }
            }
        }

        weapon.recalculateForIntercept(false); //Slicers need this to adjust hit chance for other shots, perhaps other will in future too. 
        window.webglScene.customEvent('SystemDataChanged', { ship: ship, system: weapon });
    },


    setSelfIntercept: function setSelfIntercept(ship: Ship, valid: Weapon[]) {
        let weapon: Any; //legacy: `for (var weapon in valid) { var weapon = valid[weapon];` - one variable, key then weapon (two lets would read the inner one before it is set)
        for (weapon in valid) {
            weapon = valid[weapon];

            let fireid = ship.id + "_" + weapon.id + "_" + (weapon.fireOrders.length + 1);

            let fire: Any = { // a client-built order: lacks the server-filled FireOrder fields (shotshit, rolled...) until it comes back
                id: fireid,
                type: "selfIntercept",
                shooterid: ship.id,
                targetid: ship.id,
                weaponid: weapon.id,
                calledid: -1,
                turn: window.gamedata.turn,
                firingMode: weapon.firingMode,
                shots: weapon.defaultShots,
                x: "null",
                y: "null",
                addToDB: true,
                damageclass: weapon.data["Weapon type"].toLowerCase()
            };

            weapon.fireOrders.push(fire);
            window.weaponManager.unSelectWeapon(ship, weapon);
        }
        //	gamedata.shipStatusChanged(ship);
    },


    canWeaponInterceptAtAll: function canWeaponInterceptAtAll(weapon: Weapon) {
        let canIntercept = false;
        let loadingTimeActual = Math.max(weapon.loadingtime, weapon.normalload);//Accelerator (or multi-mode) weapons may have loading time of 1, yet reach full potential only after longer charging

        if (weapon.canModesIntercept && (loadingTimeActual > 1)) { //Could weapon have alternative modes with Intercept Rating, and would need to use Self Intercept?
            canIntercept = weapon.canWeaponInterceptAtAll(weapon);//Call to weapon function to check modes for intercept ratings.
        }

        return canIntercept;
    },


    /* ===== METEOR DEFENCE (METEOR_DEFENCE_PLAN.md) =================================================
       A weapon declared in Initial Orders to defend its unit against meteors. When the unit then enters
       a Meteor Swarm, the declared guns that cover its direction of motion reduce each meteor's damage
       by their intercept rating (resolved server-side in Pre-Firing, RammingAttack::defendAgainstMeteor).
       The declaration is a 'meteorDefence' order naming the unit itself, and it commits the weapon for
       the WHOLE turn whether or not a meteor ever arrives: it cannot fire or intercept, and a slow
       weapon loses its charge (D1, D4). It is not a firing order, so hasFiringOrder and its siblings
       look past it - hasMeteorDefence is the question to ask instead. */
    isMeteorDefenceOrder: function isMeteorDefenceOrder(fire: FireOrder) {
        return Boolean(fire) && fire.type === 'meteorDefence';
    },

    getMeteorDefenceOrder: function getMeteorDefenceOrder(weapon: Weapon) {
        if (!weapon || !weapon.fireOrders) return null;
        for (const fire of items(weapon.fireOrders)) {
            if (window.weaponManager.isMeteorDefenceOrder(fire) && fire.turn == window.gamedata.turn) return fire;
        }
        return null;
    },

    hasMeteorDefence: function hasMeteorDefence(ship: Ship, weapon: Weapon) {
        return window.weaponManager.getMeteorDefenceOrder(weapon) !== null;
    },

    /* The client mirror of Firing::getMeteorDefenceBlock - the normal intercept identification without
       the consent rule, because the declaration IS the consent. */
    canDeclareMeteorDefence: function canDeclareMeteorDefence(ship: Ship, weapon: Weapon) {
        if (window.gamedata.gamephase !== 1) return false; //"announced at the start of the turn"
        if (!ship || !weapon || !weapon.weapon) return false;
        if (!window.gamedata.isMyShip(ship)) return false;
        if (!window.gamedata.hasMeteorSwarm()) return false; //D7
        if (window.shipManager.isDestroyed(ship)) return false;
        if (window.shipManager.isDockingRider(ship)) return false; //may not fire - interception included
        if (window.shipManager.movement.isJumpFireForbidden(ship)) return false; //an Ancient jumping out fires nothing
        if (weapon.stowed) return false;
        if (window.shipManager.systems.isDestroyed(ship, weapon)) return false;
        if (ship.flight) {
            let fighter = window.shipManager.systems.getFighterBySystem(ship, weapon.id);
            if (!fighter || window.shipManager.systems.isDestroyed(ship, fighter)) return false;
        }
        if (window.shipManager.power.isOffline(ship, weapon)) return false;
        if (!window.weaponManager.isLoaded(weapon)) return false;

        //Already declared, or anything else this turn - a missile rack cannot both launch and defend.
        if (window.weaponManager.hasMeteorDefence(ship, weapon)) return false;
        let counts = window.weaponManager.countCurrentTurnOrders(weapon);
        if (counts.offensive + counts.intercept + counts.selfIntercept > 0) return false;

        let mode = window.weaponManager.getInterceptModeFor(weapon);
        if (mode === null) return false;
        if (window.weaponManager.getInterceptRatingInMode(weapon, mode) < 1) return false;
        return window.weaponManager.ammoAvailableForIntercept(ship, weapon, mode); //an Interceptor round aboard
    },

    onDeclareMeteorDefence: function onDeclareMeteorDefence(ship: Ship, weapon: Weapon) {
        if (!window.weaponManager.canDeclareMeteorDefence(ship, weapon)) return; //last check whether weapon is eligible for that!
        //The mode it defends in - a launcher's Interceptor mode. Stamped on the order only: the weapon
        //object is shared between same-class systems, so its own mode is left alone.
        let mode = window.weaponManager.getInterceptModeFor(weapon);
        if (window.weaponManager.isSelectedWeapon(weapon)) window.weaponManager.unSelectWeapon(ship, weapon);
        weapon.fireOrders.push({
            id: ship.id + "_" + weapon.id + "_" + (weapon.fireOrders.length + 1),
            type: 'meteorDefence',
            shooterid: ship.id,
            targetid: ship.id,
            weaponid: weapon.id,
            calledid: -1,
            turn: window.gamedata.turn,
            firingMode: mode,
            shots: weapon.guns, //every gun is committed (D5); the server sets this authoritatively
            shotshit: 0,
            rolled: 0,
            x: "null",
            y: "null",
            damageclass: 'MeteorDefence'
        } as FireOrder); // built by the client: the server fills the rest
        window.webglScene.customEvent('SystemDataChanged', { ship: ship, system: weapon });
    },

    /*declare meteor defence for all similar eligible weapons - every craft's, for a flight*/
    onDeclareMeteorDefenceAll: function onDeclareMeteorDefenceAll(ship: Ship, weapon: Weapon) {
        window.weaponManager.getSimilarWeapons(ship, weapon).forEach(function (otherWeapon: Weapon) {
            window.weaponManager.onDeclareMeteorDefence(ship, otherWeapon); //checks eligibility itself
        });
    },

    canRemoveMeteorDefence: function canRemoveMeteorDefence(ship: Ship, weapon: Weapon) {
        if (window.gamedata.gamephase !== 1) return false; //binding once Initial Orders are committed
        if (!ship || !weapon || !window.gamedata.isMyShip(ship)) return false;
        return window.weaponManager.hasMeteorDefence(ship, weapon);
    },

    removeMeteorDefence: function removeMeteorDefence(ship: Ship, weapon: Weapon) {
        if (!window.weaponManager.canRemoveMeteorDefence(ship, weapon)) return;
        for (const [i, fire] of entriesNewestFirst(weapon.fireOrders)) {
            if (window.weaponManager.isMeteorDefenceOrder(fire) && fire.turn == window.gamedata.turn) {
                weapon.fireOrders.splice(i, 1);
            }
        }
        window.webglScene.customEvent('SystemDataChanged', { ship: ship, system: weapon });
    },

    removeMeteorDefenceAll: function removeMeteorDefenceAll(ship: Ship, weapon: Weapon) {
        window.weaponManager.getSimilarWeapons(ship, weapon).forEach(function (otherWeapon: Weapon) {
            window.weaponManager.removeMeteorDefence(ship, otherWeapon);
        });
    },

    //Every weapon on the unit - on every craft, for a flight - sharing this one's BASE displayName (see
    //stripPairingSuffix), this one included. The grouping the "all similar weapons" actions use.
    getSimilarWeapons: function getSimilarWeapons(ship: Ship, weapon: Weapon) {
        let allWeapons: Weapon[] = [];
        if (ship.flight) {
            allWeapons = getFighters(ship)
                .map((fighter: Fighter) => fighter.systems)
                .reduce((all: ShipSystem[], weapons: ShipSystem[]) => all.concat(weapons), [] as ShipSystem[])
                .filter((system: ShipSystem): system is Weapon => system.weapon as boolean);
        } else {
            allWeapons = getSystemArray(ship).filter((system: ShipSystem): system is Weapon => system.weapon as boolean);
        }
        let baseName = window.weaponManager.stripPairingSuffix(weapon.displayName);
        return allWeapons.filter(function (other) {
            return window.weaponManager.stripPairingSuffix(other.displayName) === baseName;
        });
    },


    //system is for called shot!
    targetShip: function targetShip(selectedShip: Ship, ship: Ship, system?: ShipSystem) {
        let debug = false;

        debug && console.log("weaponManager target ship", ship, system);

        if (window.shipManager.isDestroyed(selectedShip)) return;
        if (selectedShip.mine && ship.mine) return;  //Mine can't shoot mines.
        /* ⭐ WALKERS §3.18b (user ruling 2026-09-20) - LARGE MULTI-HEX TERRAIN CANNOT BE SHOT AT, WITH
           EXACTLY ONE EXCEPTION: an Extra-Dimensional Jump Drive may ABDUCT it. So the blanket refusal
           that stood on this line became a PER-WEAPON one in the loop below - every other weapon still
           skips a Huge target silently, as it always did - and the function only bails outright when
           nothing in the selection could abduct anything. */
        let hugeTarget = ship.Huge > 0;
        if (hugeTarget && !window.weaponManager.hasAbductionSelection(selectedShip)) return;
        if (!window.shipManager.isTargetable(ship)) return; //Nothing to gain by shooting it - see plan 3.10c.
        if (!selectedShip.flight && window.shipManager.isDisabled(selectedShip)) return;
        if (window.weaponManager.isHidden(selectedShip)) return; //Block invisible ships from firing where appropriate.

        //Uncontrolled-flight block. A remote-controlled Hunter-Killer flight whose command
        //link is severed (node shortfall or ELINT jamming) is driven entirely by the server -
        //it moves itself (drift/seek) and auto-rams a co-located enemy. The player has no
        //control, so declaring fire for it only produces a spurious DOUBLE attack (the server
        //rejects it in Firing::validateFireOrders anyway). Warn and block at declaration so the
        //player gets immediate feedback instead of a silently-dropped order.
        if (window.shipManager.movement.isUncontrolled(selectedShip)) {
            (window.confirm as typeof confirm).warning("This Hunter-Killer flight is UNCONTROLLED - It cannot be given fire orders.");
            return;
        }

        //Check for skin-dancing ships, these can't be targeted unless the shooter is also skin-dancing on same target, they also have their own rules about firing.
        if (window.gamedata.gamephase == 3) {
            if (!window.weaponManager.checkSkindancing(selectedShip, ship)) return; //Returns false if skin dancing conditions prevent firing at or from a skin dancing unit.
        }

        //var blockedLosHex = weaponManager.getBlockedHexes();
        let blockedLosHex = window.gamedata.blockedHexes; //Are there any blocked hexes, no point checking if no.         
        let loSBlocked = false;

        let toUnselect: Weapon[] = [];
        let splitTargeted: Weapon[] = [];
        let linkedWarned: Record<string, boolean> = {}; //firing-link groups already warned about this click (one popup per group)
        /* Weapons that want to look at the WHOLE declaration pass rather than at one order - see the
           afterTargetingPass hook below the loop. Collected before any `continue` so a weapon that
           declared nothing at all still gets to say why. */
        let passHooks: Weapon[] = [];
        let weapon: Weapon | undefined; // assigned in the loop (legacy: a var inside the loop)
        for (weapon of window.gamedata.selectedSystems) {

            if (typeof weapon.afterTargetingPass === 'function') passHooks.push(weapon);

            //WALKERS §3.18b: the other half of the Huge-terrain rule above. A moon or a multi-hex
            //asteroid is a legal target for an abduction and for nothing else, so every other weapon
            //skips it here - silently, exactly as the blanket refusal used to do for the whole click.
            if (hugeTarget && !(typeof weapon.canSelectForAbduction === 'function' && weapon.canSelectForAbduction(selectedShip))) continue;

            // Attachment firing restriction: Flights attached to anything, or non-flights targeting their host.
            if (selectedShip.attached && Object.keys(selectedShip.attached).length > 0) {
                if (selectedShip.flight || selectedShip.attached[ship.id] !== undefined) {
                    if (!weapon.isBoardingAction) {
                        continue;
                    }
                }
            }

            // Host targeting Pod restriction
            if (selectedShip.hasAttached && selectedShip.hasAttached[ship.id] !== undefined) {
                continue; // Parent cannot target the attached pod
            }

            if (weapon.isBoardingAction && weapon.firingMode == 2 && !system) {
                if (window.gamedata.rules.desperate === undefined || (window.gamedata.rules.desperate !== ship.team && window.gamedata.rules.desperate !== -1)) {
                    let html = "You cannot choose to Wreak Havoc unless Desperate scenario rules are in effect.";
                    (window.confirm as typeof confirm).warning(html);
                    return;
                }
            }

            //Boarding: refuse a target this unit cannot attach to, so the order is not burned on
            //an attachment the server will cancel. Names the section when the entry hex edge
            //fixes it, so the player knows to approach from a different side.
            if (weapon.isBoardingAction) {
                let attachInfo = window.weaponManager.getBoardingAttachInfo(selectedShip, ship);
                if (attachInfo.reason !== null) {
                    (window.confirm as typeof confirm).warning(attachInfo.certain
                        ? "This unit would attach to the " + attachInfo.label + " section of "
                          + ship.name + ". " + attachInfo.reason
                        : "There is no free section on " + ship.name + " for this unit to attach to.");
                    return;
                }
            }
            //Only need to check first weapon
            if (blockedLosHex && blockedLosHex.length > 0 && !loSBlocked) {
                let sPosShooter = window.weaponManager.getFiringHex(selectedShip, weapon);
                let sPosTarget = window.shipManager.getShipPosition(ship);

                loSBlocked = window.mathlib.isLoSBlocked(sPosShooter, sPosTarget, blockedLosHex);
            }

            if (loSBlocked && !weapon.ignoresLoS) continue;

            //WALKERS §3.18 (D63): a Walker drive recharging after an abduction may still CONTINUE it - asked of
            //the drive, whose doSpecialTargeting then refuses any unit but the one it may continue.
            let abductionContinues = !window.weaponManager.isLoaded(weapon)
                && typeof weapon.canSelectForAbduction === 'function' && weapon.canSelectForAbduction(selectedShip);
            if (window.shipManager.systems.isDestroyed(selectedShip, weapon) || (!window.weaponManager.isLoaded(weapon) && !abductionContinues) || (weapon.stowed && weapon.stowedArcStart == null)) {
                debug && console.log("Weapon destroyed, not loaded, or stowed (Kirishiac Orbital docked)"); //a stowed arc set (Heavy Orbital) keeps the weapon operational
                continue;
            }

            if (weapon.hextarget) {
                debug && console.log("This weapon targets only hexagons");
                continue;
            }

            if (weapon.ballistic && window.gamedata.gamephase != 1) {
                debug && console.log("trying to fire in wrong phase for ballistic weapon");
                continue;
            }
            //The selection rule's phases (SystemIcon click, selectAllWeapons, onModeClicked): a normal weapon in
            //Firing (3), a pre-firing one in Pre-Firing (5); the ballistic test above holds Initial Orders (1). Legacy
            //only refused a pre-firing weapon outside 3/5. An abduction drive declares in Initial Orders, as it selects.
            if (!weapon.ballistic && !(window.gamedata.gamephase == 3 && !weapon.preFires) && !(window.gamedata.gamephase == 5 && weapon.preFires)
                && !(typeof weapon.canSelectForAbduction === 'function' && weapon.canSelectForAbduction(selectedShip))) {
                debug && console.log("trying to fire in wrong phase for normal weapon");
                continue;
            }

            if (weapon.ballistic && system && (!weapon.overrideCallingRestrictions)) { //25.11.23 - Added last condition to allow Limpet Bore to make called shots as a ballsitic weapon.
                debug && console.log("trying to call shot with ballistic");
                continue;
            }

            if ((!system) && weapon.canOnlyCalledShot) { //25.11.23 - New statement to make sure Limpet Bore can ONLY make Called Shots.
                debug && console.log("trying to target ship with weapon that can only target systems");
                continue;
            }

            if (!window.gamedata.isMyOrTeamOneShip(ship) && weapon.weaponClass == 'Support') { //30.06.24 - New statement to stop players supporting enemies!
                debug && console.log("trying to target enemy ship with a support weapon");
                continue;
            }

            if (window.weaponManager.checkConflictingFireOrder(selectedShip, weapon, true)) {
                debug && console.log("has conflicting fire orders");
                for (let j = window.gamedata.selectedSystems.length - 1; j >= 0; j--) {
                    let sel_weapon = window.gamedata.selectedSystems[j] as Weapon; // j < length, and each pass removes only the entry at j
                    window.weaponManager.removeFiringOrder(selectedShip, sel_weapon);
                    window.weaponManager.unSelectWeapon(selectedShip, sel_weapon);
                }
                return;
            }

            /* Flight-wide exclusivity (WALKERS_OF_SIGMA_PLAN.md §3.13, D16). Warned once per group
               per click and the whole declaration abandoned - unlike the per-craft check above, this
               one withdraws nothing that is already declared: the standing orders are the LEGAL half
               of the pair and the click is what has to give way. The server refuses it as well, in
               MedLightningArrayFtr::planFlightVolley, which is the half a POST cannot edit out. */
            let flightBlock = window.weaponManager.getFlightExclusivityBlock(selectedShip, weapon);
            if (flightBlock) {
                if (!linkedWarned['fx:' + weapon.flightExclusiveGroup]) {
                    linkedWarned['fx:' + weapon.flightExclusiveGroup] = true;
                    (window.confirm as typeof confirm).warning(flightBlock);
                }
                continue;
            }

            /* WALKERS_OF_SIGMA_PLAN.md §3.13 (Stage 14): a probe that has taken ANY damage cannot
               contribute to a combined array, and the server marks its order technical. Skipped
               SILENTLY here, exactly as the destroyed/unloaded skips above are - with six craft
               selected, one popup per damaged probe would be worse than the missing order, and the
               shortfall it causes is what afterTargetingPass below speaks up about. */
            if (typeof weapon.isCraftEligible === 'function' && !weapon.isCraftEligible(selectedShip)) {
                debug && console.log("craft not eligible to contribute with this weapon");
                continue;
            }

            if (ship.flight && weapon.fireControl[0] === null) {
                debug && console.log("cant fire flight");
                continue;
            }

            if (!ship.flight && ship.shipSizeClass < 2 && weapon.fireControl[1] === null) {
                if (ship.mine && weapon.canShootMines) {
                    //Do nothing in certain circumstances e.g. Interceptors firing at mines.
                } else {
                    debug && console.log("can't fire small ships");
                    continue;
                }
            }

            if (ship.shipSizeClass >= 2 && weapon.fireControl[2] === null) {
                debug && console.log("can't fire big ships");
                continue;
            }

            let type = 'normal';
            if (weapon.ballistic) {
                type = 'ballistic';
            } else if (window.gamedata.gamephase == 5) {
                type = 'prefiring';
            }

            if (weapon.reinforceAmount != null) {
                if (!weapon.checkReinforcement(selectedShip, ship)) return;
            }

            if (window.weaponManager.isOnWeaponArc(selectedShip, ship, weapon)) {
                debug && console.log("is on arc");
                if (window.weaponManager.checkIsInRange(selectedShip, ship, weapon)) {
                    debug && console.log("is in range");

                    //Firing-link guard: a linked weapon's target is constrained by any sibling in its
                    //group that has already declared (same target for Thunderbolt; within N degrees
                    //for Vree). Placed here - after the arc/range pass - so we never nag when this
                    //weapon couldn't have fired at the clicked unit anyway. The same-pass select-all
                    //case is fine: the first sibling declares, the rest are then measured against it.
                    let linkBlock = window.weaponManager.getLinkedFiringBlock(selectedShip, weapon, ship);
                    if (linkBlock) {
                        if (!linkedWarned[weapon.linkedFiringGroup]) {
                            linkedWarned[weapon.linkedFiringGroup] = true;
                            (window.confirm as typeof confirm).warning(linkBlock);
                        }
                        continue;
                    }

                    if (weapon.hasSpecialTargeting) {
                        //Weapons that need a bespoke targeting flow (e.g. Hypergraviton Blaster's
                        //transfer-target ordering window) handle their own fire-order creation in
                        //doSpecialTargeting. They declare a plain single normal/raking fire order,
                        //so they deliberately bypass the canSplitShots machinery (ballistic icons,
                        //split menus, etc.). Only unselect if an order was actually declared.
                        let declared = weapon.doSpecialTargeting(selectedShip, ship, system);
                        if (declared) {
                            toUnselect.push(weapon);
                            window.webglScene.customEvent('SystemDataChanged', { ship: ship, system: weapon });
                        }
                    } else if (weapon.canSplitShots) {
                        let fire = weapon.doMultipleFireOrders(selectedShip, ship, system);
                        if (!Array.isArray(fire)) fire = fire ? [fire] : []; // Ensure fire is an array or an empty one                       

                        if (fire.length === 0) continue;

                        weapon.fireOrders.push(...fire);
                        let finishedFiring = weapon.checkFinished(); //Split weapons should unselect after they've used all their shots.
                        if (finishedFiring) {
                            toUnselect.push(weapon); //Normal method
                        } else {
                            splitTargeted.push(weapon); //Not finished, to be added to toUnselect aray at correct time below. 	  
                        }
                        window.webglScene.customEvent('SystemDataChanged', { ship: ship, system: weapon });
                    } else {
                        window.weaponManager.removeFiringOrder(selectedShip, weapon);
                        for (let s = 0; s < weapon.guns; s++) {
                            let fireid = selectedShip.id + "_" + weapon.id + "_" + (weapon.fireOrders.length + 1);
                            let calledid = -1;

                            if (system) {
                                //check if weapon is eligible for called shot!
                                if (!window.weaponManager.canWeaponCall(weapon)) continue;

                                // When the system is a subsystem, make all damage go through
                                // the parent.
                                while (system.parentId > 0) {
                                    system = window.shipManager.systems.getSystem(ship, system.parentId) as ShipSystem; // TYPE-ODDITY: undefined for a missing parent (legacy then throws on .parentId)
                                }

                                calledid = system.id;
                            }

                            let damageClass = weapon.data["Weapon type"].toLowerCase();
                            let chance = window.weaponManager.calculateHitChange(selectedShip, ship, weapon, calledid).hitChance;

                            if ((chance < 1) && (!weapon.ballistic)) {//now ballistics can be launched when hit chance is 0 or less - important for Packet Torpedo!
                                //debug && console.log("Can't fire, change < 0");
                                continue;
                            }

                            let fire: Any = { // a client-built order: lacks the server-filled FireOrder fields (shotshit, rolled...) until it comes back
                                id: fireid,
                                type: type,
                                shooterid: selectedShip.id,
                                targetid: ship.id,
                                weaponid: weapon.id,
                                calledid: calledid,
                                turn: window.gamedata.turn,
                                firingMode: weapon.firingMode,
                                shots: weapon.defaultShots,
                                x: "null",
                                y: "null",
                                damageclass: damageClass,
                                chance: chance
                            };
                            //Hook for weapons that need to stamp custom per-shot data onto the
                            //order at creation (e.g. Gravitic Augmenter Mode 3 rotation notes).
                            if (typeof weapon.onFireOrderCreated === 'function') weapon.onFireOrderCreated(fire);
                            weapon.fireOrders.push(fire);
                            toUnselect.push(weapon);
                        }
                    }
                    //Marcin Sawicki: moving this statement so only weapons actually declared are unselected
                    //toUnselect.push(weapon);
                }
            }
        }

        /* Weapons whose rule is about the WHOLE pass rather than one order get a look at it here -
           the Mapmakers' Medium Lightning Array combines 3 or 6 craft into one shot, so "did enough
           of you declare together?" is a question no single order can answer, and it is asked ONCE
           per weapon KIND rather than once per mount. Runs before the unselect below so the hook
           sees the selection as the player left it. */
        let passHooksDone: Record<string, boolean> = {};
        for (const hookWeapon of passHooks) {
            if (passHooksDone[hookWeapon.name]) continue;
            passHooksDone[hookWeapon.name] = true;
            hookWeapon.afterTargetingPass!(selectedShip, ship); // pushed only when it is a function
        }

        for (const unselected of toUnselect) {
            window.weaponManager.unSelectWeapon(selectedShip, unselected);
        }

        toUnselect.push(...splitTargeted); //We don't want to unselect, but want these weapons passed to onShipTargeted - DK 01.25
        window.webglScene.customEvent('ShipTargeted', { shooter: selectedShip, target: ship, weapons: toUnselect })

        //Reset Movement UI after moment of targeting, to prevent cancel of last Combat Pivot AFTER locking target! - DK 10.24
        if (window.gamedata.gamephase == 3 && selectedShip.flight) {
            window.webglScene.customEvent("ShipMovementChanged", { ship: ship }); //Redraw movement for Combat Pivots         	 	
        }

        //Add new warning for when people ignore tooltip and try to ram when they possibly shouldn't - DK 10/24
        //No warning for ships designed to ram or if desperate rules apply!
        // ts-client-fixes: legacy read the loop's LAST selected weapon (and threw with none selected); now any weapon that took an order
        if (toUnselect.some((w) => w.isRammingAttack && !w.designedToRam)) {
            // No warning for ships designed to ram or if desperate rules apply
            if (window.gamedata.rules.desperate === undefined ||
                (window.gamedata.rules.desperate !== ship.team && window.gamedata.rules.desperate !== -1)) {
                if (!window.weaponManager.ramWarning) {
                    let html = "WARNING - Ramming Attacks should only be used in scenarios where they are specifically permitted.";
                    window.weaponManager.ramWarning = true;
                    (window.confirm as typeof confirm).warning(html);
                }
            }
        }

    },


    checkIsInRange: function checkIsInRange(shooter: Ship, target: Ship, weapon: Weapon) {

        if (weapon.name == "ProximityMine" && window.gamedata.gamephase == 5 && weapon.potentialTargets && weapon.potentialTargets[target.id] !== undefined) {
            return true;
        }

        let range = weapon.range;
        let distance: Any = window.mathlib.getDistanceBetweenShipsInHex(shooter, target).toFixed(2);

        let stealthSystem = window.shipManager.systems.getSystemByName(target, "stealth");

		//GTS_Triad - Allowing Ancients to ignore stealth with ballistics (Triad Missile Rack and Phased Gravitic Torpedo)
        if (stealthSystem && distance > 5 && weapon.ballistic && target.flight && weapon.factionAge < 3) {
            return false;
        }

        if (range === 0) return true;

        let jammer = window.shipManager.systems.getSystemByName(target, "jammer");
        if (jammer || stealthSystem) {

            //			if (!shipManager.power.isOfflineOnTurn(target, jammer, (gamedata.turn-1) )){ //Amended this section to accommodate Hyach Stealth ships - DK 18.3.24
            /*Improved/Advanced Sensors effect*/
            let jammerValue = 0;
            if (jammer && (!window.shipManager.power.isOfflineOnTurn(target, jammer, (window.gamedata.turn - 1)))) {//Jammer exists and was enabled last turn.
                jammerValue = window.shipManager.systems.getOutput(target, jammer);
            }
            let stealthValue = 0;
            let stealthDistance = 12; //Default for ships
            if (shooter.flight) stealthDistance = 4; //Fighters
            if (shooter.base) stealthDistance = 24; //Bases

            if (stealthSystem && (distance > stealthDistance) && target.shipSizeClass >= 0) {
                stealthValue = window.shipManager.systems.getOutput(target, stealthSystem);
            }

            if (stealthValue > jammerValue) jammerValue = stealthValue;//larger value is used

            if (window.shipManager.hasSpecialAbility(shooter, "AdvancedSensors") || window.shipManager.systems.getSystemByName(shooter, "fighteradvsensors")) {
                jammerValue = 0; //negated
            } else if (window.shipManager.hasSpecialAbility(shooter, "ImprovedSensors") || window.shipManager.systems.getSystemByName(shooter, "fighterimprsensors")) {
                jammerValue = jammerValue * 0.5; //halved
            }
            range = range / (1 + jammerValue);
            //range = range / (shipManager.systems.getOutput(target, jammer)+1);
            //		}
        }

        return distance <= range;
    },


    /* preferredTargetId is OPTIONAL and is only ever set by the ship tooltip's hex button, which
       knows which UNIT the player right-clicked (shipTooltipFireMenu.js). It reaches a split-shot
       weapon's doMultipleHexFireOrders and nothing else - a hex is still a hex to every other
       weapon here, and none of the checks in this loop are about the unit standing on it.
       WALKERS_OF_SIGMA_PLAN.md 3.9: the Sensor Charge Transceiver uses it to record which of the
       units sharing a hex the charge should hit. */
    targetHex: function targetHex(selectedShip: Ship, hexpos: Offset, preferredTargetId?: number | null) {
        if (window.shipManager.isDestroyed(selectedShip)) return;
        if (!selectedShip.flight && window.shipManager.isDisabled(selectedShip)) return;
        let hidden = window.weaponManager.isHidden(selectedShip); //Block invisible ships from firing where appropriate.

        let toUnselect: Weapon[] = Array();
        let splitTargeted: Weapon[] = [];
        let linkedWarned: Record<string, boolean> = {}; //one firing-link warning per group, not per weapon
        let vortexQueued = false; //Stage 13 - one vortex declaration per pass, however many engines are selected
        for (let weapon of window.gamedata.selectedSystems) {

            // Attachment firing restriction: Flights attached to anything cannot target hexes with non-boarding weapons.
            if (selectedShip.flight && selectedShip.attached && Object.keys(selectedShip.attached).length > 0) {
                if (!weapon.isBoardingAction) {
                    continue;
                }
            }

            //jumpEngine joins the exemptions: a concealed ship MAY open a jump point, and doing so
            //breaks its concealment (JUMP_POINTS_PLAN.md section 2.1, user ruling 2026-08-21). The
            //server writes the reveal at commit - ShadingField/CloakingDevice generateIndividualNotes
            //via JumpEngine::vortexRevealNotes - so the warning below is the player's only notice
            //before the fact.
            if (hidden && weapon.name !== 'TransverseDrive' && weapon.name !== 'MicroJumpSystem' && weapon.name !== 'jumpEngine') {
                let html = "You cannot fire weapons on a turn when you are stealthed.";
                (window.confirm as typeof confirm).warning(html);
                toUnselect.push(weapon);
                continue;
            }


            if (window.shipManager.systems.isDestroyed(selectedShip, weapon) || !window.weaponManager.isLoaded(weapon)) continue;

            if (window.shipManager.power.isOffline(selectedShip, weapon)) {
                toUnselect.push(weapon);
                continue;
            }

            if (!weapon.hextarget) {
                continue;
            }

            if (weapon.autoFireOnly) {
                continue;
            }

            if (weapon.ballistic && window.gamedata.gamephase != 1) {
                continue;
            }
            //The selection rule's phases, as in targetShip: a normal weapon in 3, a pre-firing one in 5 (ballistic: 1, above).
            if (!weapon.ballistic && !(window.gamedata.gamephase == 3 && !weapon.preFires) && !(window.gamedata.gamephase == 5 && weapon.preFires)) {
                continue;
            }

            if (window.weaponManager.checkConflictingFireOrder(selectedShip, weapon)) {
                continue;
            }

            /* VORTEX DISRUPTOR - A HALF-PHASED SHADOW HULL CANNOT USE IT (user ruling
               2026-08-29). The server has always said so, but only by setting the hit chance to
               ZERO in VortexDisruptor::calculateHitBase - so the order was accepted, the weapon
               discharged, and the player found out at the end of the turn that they had spent a
               3-turn recharge on a shot that could not physically hit. Refused here instead, with a
               reason, and REPORTED rather than silently skipped for the same reason the vortex
               declaration below is: the hex was picked deliberately.
               ⚠️ The server keeps its hit chance of 0 - this is the courtesy, not the rule. */
            if (weapon.name === 'VortexDisruptor' && window.shipManager.movement.isHalfPhased(selectedShip)) {
                (window.confirm as typeof confirm).error("A half-phased ship cannot fire its <b>Vortex Disruptor</b> - the beam has "
                    + "nothing to bite on. Stay in phase to disrupt a jump point.");
                toUnselect.push(weapon);
                continue;
            }

            //Vortex declaration legality (JUMP_POINTS_PLAN.md section 2.1). Reported rather than
            //silently skipped: the player picked this hex deliberately, and the server would
            //otherwise drop the order without telling anyone. The weapon stays SELECTED so the
            //next right-click can try a different hex.
            if (weapon.name === 'jumpEngine') {
                /* ⭐⭐ WALKERS_OF_SIGMA_PLAN.md §3.12 (Stage 13) - A FLIGHT DECLARES WITH ONE ENGINE.
                   The player clicks whichever craft's icon is under the mouse, but the declaration
                   belongs to the FLIGHT ("only let an entire flight of Mapmakers open 1 jump point,
                   not one per fighter" - user, D13), so the order is built on the flight's engine
                   whichever one was selected. vortexQueued then makes "select all six and
                   right-click" produce ONE facing dialog and ONE order rather than six of each.
                   The server normalises the weaponid again at the wire, so this is the UX half of
                   the rule, not the enforcement. */
                if (selectedShip.flight) {
                    if (vortexQueued) continue;
                    let flightEngine = window.weaponManager.getFlightJumpEngine(selectedShip);
                    if (flightEngine) weapon = flightEngine as Weapon; // a JumpEngine (a Weapon subclass)
                }

                //STAGE 5 - one vortex per ship, across turns. Told rather than silently dropped:
                //the server refuses a second opening (Firing::getVortexDeclarationBlock) and the
                //player would otherwise watch the order vanish at commit with no explanation.
                //MAINTAINING an open vortex is NOT done from the map - it is the Maintain toggle in
                //the Jump Engine's own menu (JumpEngineMenu), because it also has to take the ship
                //dark, which a hex-target gesture cannot do. Hence the pointer rather than a second
                //map path to the same order.
                if (window.shipManager.movement.getVortexHeldBy(selectedShip)) {
                    (window.confirm as typeof confirm).error("This ship is already holding a jump point open. Use <b>Maintain Vortex</b> "
                        + "on the Jump Engine to keep it open, or let it close before opening another.");
                    continue;
                }

                let vortexBlock = window.weaponManager.getVortexHexBlock(selectedShip, weapon, hexpos);
                if (vortexBlock) {
                    (window.confirm as typeof confirm).error(vortexBlock);
                    continue;
                }
                //Concealed ships are allowed through the isHidden guard above for this weapon only.
                //Say so before the order is built - the reveal is written server-side at commit and
                //there is no other signal until the next gamedata load.
                if (hidden) {
                    (window.confirm as typeof confirm).warning("Opening a jump point breaks your concealment: this ship will be "
                        + "revealed to every enemy, and loses its cloak/shading bonuses for the rest of the turn.");
                }
            }

            //Firing-link guard for HEX targeting — the mirror of the one in targetShip. A turret is
            //one mount, so a hex-targeting weapon (Antimatter Shredder mode 1) must aim within its
            //group's spread of whatever its mate has already declared, ship or hex alike. Without
            //this a jammed Vree turret could shell a hex behind the ship while its cannon fired
            //forward. Placed after the phase/conflict guards and before the arc test so we only
            //nag about weapons that were otherwise eligible.
            let linkBlock = window.weaponManager.getLinkedFiringBlock(selectedShip, weapon, null, hexpos);
            if (linkBlock) {
                if (!linkedWarned[weapon.linkedFiringGroup]) {
                    linkedWarned[weapon.linkedFiringGroup] = true;
                    (window.confirm as typeof confirm).warning(linkBlock);
                }
                continue;
            }

            let type = 'normal';
            if (weapon.ballistic) {
                type = 'ballistic';
            } else if (window.gamedata.gamephase == 5) {
                type = 'prefiring';
            }

            /* ⭐ A WEAPON MAY ANSWER THE ARC QUESTION ITSELF. For every weapon that SHOOTS at a
               hex, "is that hex in my arc" is the right question and isPosOnWeaponArc is the right
               answer. For one whose hex declaration is a FLIGHT PATH rather than an aim point it
               is not: the Sensor Charge Transceiver's mount aims the launch, and the waypoints
               after it go wherever the charge can steer (WALKERS_OF_SIGMA_PLAN.md 3.9). Without
               this hook every waypoint outside the ship's forward wedge was dropped here - and
               dropped SILENTLY, since this `if` has no else. */
            let onArc = (typeof weapon.isHexOnFiringArc === 'function')
                ? weapon.isHexOnFiringArc(selectedShip, hexpos)
                : window.weaponManager.isPosOnWeaponArc(selectedShip, hexpos, weapon);

            if (onArc) {

                //Check for Line of sight
                //var blockedLosHex = weaponManager.getBlockedHexes();
                let blockedLosHex = window.gamedata.blockedHexes; //Are there any blocked hexes, no point checking if no.                 
                let loSBlocked = false;
                if (blockedLosHex && blockedLosHex.length > 0) {
                    let sPosShooter = window.weaponManager.getFiringHex(selectedShip, weapon);

                    loSBlocked = window.mathlib.isLoSBlocked(sPosShooter, hexpos, blockedLosHex);
                }

                if (loSBlocked && !weapon.ignoresLoS) {
                    (window.confirm as typeof confirm).error("No line of sight between firing ship and target hex.");
                    return; //End work if no line of sight.
                }

                if (weapon.range === 0 || window.shipManager.getShipPosition(selectedShip).distanceTo(hexpos) <= weapon.range) {

                    if (weapon.canSplitShots) {
                        let fire = weapon.doMultipleHexFireOrders!(selectedShip, hexpos, preferredTargetId); // canSplitShots weapons define it
                        if (!Array.isArray(fire)) fire = fire ? [fire] : []; // Ensure fire is an array or an empty one                       
                        if (fire.length === 0) continue;

                        weapon.fireOrders.push(...fire);
                        let finishedFiring = weapon.checkFinished(); //Split weapons should unselect after they've used all their shots.
                        if (finishedFiring) {
                            toUnselect.push(weapon); //Normal method
                        } else {
                            splitTargeted.push(weapon); //Not finished, to be added to toUnselect aray at correct time below. 	  
                        }
                        window.webglScene.customEvent('SystemDataChanged', { ship: selectedShip, system: weapon });
                    } else if (weapon.name === 'jumpEngine') {
                        //JUMP_POINTS_PLAN.md Stage 2b. The vortex FACING is part of the
                        //declaration, so the order cannot be built here: open the on-map facing
                        //control and let its OK button build it. Async (callback), so we DON'T
                        //fall through to the synchronous order build below - the same shape as
                        //ShadowFighterBomb beneath this.
                        //The `continue` also skips the loop tail, so the OK callback owns
                        //unSelectWeapon and the HexTargeted event itself (see
                        //createJumpPointOrder). Clicking away instead simply never calls it,
                        //which is what makes discarding cost nothing to clean up.
                        window.weaponManager.queueJumpPointOrder(selectedShip, weapon, hexpos, type);
                        vortexQueued = true; //Stage 13 - a flight's other five engines must not raise a second dialog
                        continue;
                    } else if (weapon.name === 'ShadowFighterBomb') {
                        //Stage S (S-f): the Fighter Bomb launches a player-chosen
                        //number of held integrated fighters (1..remaining in the
                        //ShadowHangar) at the target hex. Pop the standard numeric
                        //count picker (confirm.askForMultipleValues), then create the
                        //single fire order with shots = chosen count — the server
                        //(performBombLaunch) clamps to the held pool and launches that
                        //many. Async (callback), so we DON'T fall through to the
                        //synchronous order build / toUnselect below.
                        window.weaponManager.queueShadowFighterBombOrder(selectedShip, weapon, hexpos, type);
                        continue;
                    } else {

                        window.weaponManager.removeFiringOrder(selectedShip, weapon);
                        for (let s = 0; s < weapon.guns; s++) {

                            let fireid = selectedShip.id + "_" + weapon.id + "_" + (weapon.fireOrders.length + 1);
                            let fire: Any = { // a client-built order: lacks the server-filled FireOrder fields (shotshit, rolled...) until it comes back
                                id: fireid,
                                type: type,
                                shooterid: selectedShip.id,
                                targetid: -1,
                                weaponid: weapon.id,
                                calledid: -1,
                                turn: window.gamedata.turn,
                                firingMode: weapon.firingMode,
                                shots: weapon.defaultShots,
                                x: hexpos.q,
                                y: hexpos.r,
                                damageclass: weapon.data["Weapon type"].toLowerCase()
                            };
                            weapon.fireOrders.push(fire);
                        }

                        toUnselect.push(weapon);
                    }
                }
            }
        }

        for (const unselected of toUnselect) {
            window.weaponManager.unSelectWeapon(selectedShip, unselected);
        }

        toUnselect.push(...splitTargeted); //We don't want to unselect, but want these weapons passed to onHexTargeted - DK 01.25
        window.webglScene.customEvent('HexTargeted', { shooter: selectedShip, hexagon: hexpos })
    },

    // Stage S (S-f): held integrated-fighter count the Fighter Bomb can launch.
    // Sums ShadowMediumFighterFlight entries (skipping cannotLaunch wrecks). Mirrors
    // the server pool sum in HangarOps::performBombLaunch.
    //
    // MULTI-BAY (shadowRegenBaseBomb): pass the firing $weapon — when it carries a
    // bombHangarIndex the pool is scoped to ITS bay only (the ShadowHangar whose
    // bombGroupIndex matches), since each bomb launches just its own 6. SINGLE-BAY
    // (shadowCruiserBomb): $weapon omitted / no index → sum across all ShadowHangars.
    //
    // $subtractPending (default false): when true, also nets off fighters already QUEUED
    // to launch this turn (pending bomb fire orders on the relevant bay's bomb) so a
    // DISPLAY like "Fighters available" drops immediately after a launch is queued. The
    // launch DIALOG must NOT pass this — it replaces prior orders, so it needs the full
    // pre-order pool as the max (otherwise re-editing an order double-discounts).
    shadowFighterBombPool: function shadowFighterBombPool(carrier?: Ship, weapon?: Weapon, subtractPending?: boolean) {
        let pool = 0;
        if (!carrier || !carrier.systems) return 0;
        let bayIndex = (weapon && weapon.bombHangarIndex !== undefined && weapon.bombHangarIndex !== null)
            ? parseInt(weapon.bombHangarIndex, 10) : null;
        for (const sys of valuesOf(carrier.systems)) {
            if (!sys || !sys.isShadowHangar || !Array.isArray(sys.hangarUsage)) continue;
            // Scope to this bomb's own bay when a bombHangarIndex was given.
            if (bayIndex !== null && parseInt(sys.bombGroupIndex, 10) !== bayIndex) continue;
            sys.hangarUsage.forEach(function (e) {
                if (!e || e.phpclass !== 'ShadowMediumFighterFlight' || e.cannotLaunch) return;
                pool += parseInt(e.flightSize || 1, 10);
            });
        }

        // Net off fighters QUEUED to launch this turn so a display reflects the pending
        // order immediately (the held hangarUsage above doesn't shrink until the turn
        // resolves and the server drains it). Count each ShadowFighterBomb's pending
        // shots, scoped to the same bay (its bombHangarIndex matches $weapon's, or both
        // unindexed on a single-bay hull).
        if (subtractPending) {
            for (const bsys of valuesOf(carrier.systems)) {
                if (!bsys || bsys.name !== 'ShadowFighterBomb' || !Array.isArray(bsys.fireOrders)) continue;
                let bIdx = (bsys.bombHangarIndex !== undefined && bsys.bombHangarIndex !== null)
                    ? parseInt(bsys.bombHangarIndex, 10) : null;
                if (bIdx !== bayIndex) continue;   //a bomb only draws from its own bay
                bsys.fireOrders.forEach(function (fo: FireOrder) {
                    if (!fo) return;
                    if (fo.turn != null && typeof window.gamedata !== 'undefined' && fo.turn != window.gamedata.turn) return;
                    pool -= Math.max(0, parseInt(fo.shots || 0, 10));
                });
            }
            pool = Math.max(0, pool);
        }

        // Stage S (S-d): STRUCTURE-BOX cap. Each integrated fighter in space binds a
        // marked structure box, so a carrier can never launch more than it has boxes
        // for. Clamp the offered pool to remaining structure (a combat-reduced carrier
        // with 4 structure but 6 held can only launch 4; the rest stay held until
        // SelfRepair restores structure). The server (HangarOps::performBombLaunch)
        // is the authoritative clamp — it also nets off fighters already in space; this
        // is a UX guard so the dialog doesn't offer a launch that gets silently trimmed.
        let struct = window.shipManager.systems.getStructureSystem(carrier, 0);
        if (struct) {
            let structRemaining = Math.max(0, parseInt(window.shipManager.systems.getRemainingHealth(struct), 10) || 0);
            pool = Math.min(pool, structRemaining);
        }
        return pool;
    },

    // Stage S (S-f): max fighters per flight a Fighter Bomb can spawn. Mirrors the
    // server HangarOps cap: min(class flight-size limit, fighters currently HELD).
    // The class limit for the only bomb-launched class (ShadowMediumFighterFlight,
    // jinking 8) is 9; clamped to $pool so a bay holding fewer (ShadowCruiser: 6)
    // never offers a per-flight size bigger than its stock. This is the MANUAL
    // per-flight ceiling; the AUTOMATIC split groups into smaller chunks (see below).
    shadowFighterBombFlightCap: function shadowFighterBombFlightCap(carrier: Ship, pool: number) {
        let classLimit = 9;
        let p = parseInt(pool, 10);
        if (!isNaN(p) && p > 0 && p < classLimit) return p;
        return classLimit;
    },

    // Preferred per-flight size for the AUTOMATIC split (user 2026-07-09). Mirrors
    // HangarOps::bombAutoSplitChunk (6). Distinct from the cap: the auto-split groups
    // fighters into flights of 6 with a trailing remainder (12→6+6, 15→6+6+3, 7→6+1,
    // ≤6→one flight); a manual override may still reach the cap (9). Clamped to $pool.
    shadowFighterBombAutoChunk: function shadowFighterBombAutoChunk(carrier: Ship, pool: number) {
        let chunk = 6;
        let p = parseInt(pool, 10);
        if (!isNaN(p) && p > 0 && p < chunk) return p;
        return chunk;
    },

    /* JUMP_POINTS_PLAN.md STAGE 2b - start a vortex declaration transaction.

       Raises the facing control and returns; NOTHING is committed here. PhaseStrategy relays
       VortexFacingRequested to UI.vortexFacing, anchors it to the hex, and registers the
       click-away discard. createJumpPointOrder below is reached only from the OK button.

       DEFAULT FACING IS ALWAYS 0 (east) - user ruling 2026-08-21. It was briefly derived from the
       declaring ship's heading (heading + 3, so the mouth pointed back at the ship and a
       straight-ahead projection was OK-and-done), but a fixed, predictable starting point that
       never depends on how the ship happens to be pointing is easier to read and to teach, and the
       turn buttons now flank the facing arrow so stepping round is cheap. */
    queueJumpPointOrder: function queueJumpPointOrder(ship: Ship, weapon: Weapon, hexpos: Offset, type: string) {
        window.webglScene.customEvent('VortexFacingRequested', {
            ship: ship,
            weapon: weapon,
            hexpos: hexpos,
            type: type,
            facing: 0,
            onConfirm: function (facing: number) {
                window.weaponManager.createJumpPointOrder(ship, weapon, hexpos, type, facing);
            }
        });
    },

    /* The OK half of the transaction: build the declaration and do the work targetHex's loop tail
       would have done, since the `continue` up there skipped it.

       firingMode carries the FACING (mode = facing + 1) - that is the whole reason JumpEngine has
       seven functionally identical modes: it persists to tac_fireorder.firingmode, so the facing
       needs no schema change and no new column.

       Exactly ONE order, not one per weapon.guns: a ship may hold one vortex, and
       Firing::getVortexDeclarationBlock rejects every declaration after the first anyway. */
    createJumpPointOrder: function createJumpPointOrder(ship: Ship, weapon: Weapon, hexpos: Offset, type: string, facing: number) {
        //Re-checked at OK, not just at targeting: a server poll can land between the two and move
        //a terrain unit's owner or reveal a unit that was not there when the hex was picked.
        let vortexBlock = window.weaponManager.getVortexHexBlock(ship, weapon, hexpos);
        if (vortexBlock) {
            (window.confirm as typeof confirm).error(vortexBlock);
            return;
        }

        window.weaponManager.removeFiringOrder(ship, weapon);

        let fireid = ship.id + "_" + weapon.id + "_" + (weapon.fireOrders.length + 1);
        weapon.fireOrders.push({
            id: fireid,
            type: type,
            shooterid: ship.id,
            targetid: -1,
            weaponid: weapon.id,
            calledid: -1,
            turn: window.gamedata.turn,
            firingMode: facing + 1,
            shots: weapon.defaultShots,
            x: hexpos.q,
            y: hexpos.r,
            damageclass: weapon.data["Weapon type"].toLowerCase()
        } as FireOrder); // built by the client: the server fills the rest

        window.weaponManager.unSelectWeapon(ship, weapon);

        /* Stage 13 - AND EVERY OTHER JUMP ENGINE THE PLAYER HAD SELECTED ON THIS UNIT. On a flight
           the order was built on the flight's engine (see targetHex) rather than on whichever
           craft's icon was clicked, so without this the clicked one stays lit with nothing to do.
           A hull never has more than one selected here, so this is a no-op for every other unit.
           Iterated backwards because unSelectWeapon splices the array it is walking. */
        for (let u = window.gamedata.selectedSystems.length - 1; u >= 0; u--) {
            let selected = window.gamedata.selectedSystems[u];
            if (selected && selected.name === 'jumpEngine') window.weaponManager.unSelectWeapon(ship, selected);
        }

        window.webglScene.customEvent('HexTargeted', { shooter: ship, hexagon: hexpos });
    },

    /* JUMP_POINTS_PLAN.md STAGE 5 - MAINTAINING is NOT here. It is a toggle in the Jump Engine's
       own system menu (JumpEngineMenu / JumpEngine.doActivate in model/system/baseSystems.js),
       because the declaration is only half of it: the ship also has to shut everything down, which
       is not something a right-click on a hex can do, and the two halves have to happen together or
       the vortex closes at the end of the turn anyway. The ORDER the toggle produces is identical -
       firing mode 7 at the vortex's own hex - so the server side is the same either way. */

    /* =============== JUMP_GATES_PLAN.md STAGE 3 - SIGNALLING A FIXED JUMP GATE ================

       ⭐ THIS IS NOT A TARGETING GESTURE, AND IT DELIBERATELY DOES NOT GO THROUGH targetHex.

       Everything above starts from "I have a ship selected and some of its weapons selected, and I
       have right-clicked a hex". A gate signal starts from clicking THE GATE, with no ship selected
       and none needed - which unit of mine is in range is never chosen and never matters (plan
       section 2.1) - and the weapon it declares on belongs to a unit the player does not own. Every
       gate in targetHex's loop (weapon selection, arc, range from the shooter, line of sight, the
       firing-link test) is either the wrong question or an outright wrong answer here, which is why
       this is its own short path from the Initial Orders tooltip.

       THIS TURN'S SIGNAL ORDER ON $gate, or null - "does a claim of mine stand on this gate?".

       ⚠️ SCOPED TO THIS TURN AND TO MODES 1-4, never a bare fireOrders check. A gate's engine
       accumulates every claim ever made on it across the game, and the ones from earlier turns are
       history that must not be mistaken for a live one - the same reason
       JumpEngine.removeVortexMaintainOrder is turn-scoped rather than going through
       removeFiringOrder. While Initial Orders are open the only current-turn order that can be here
       is one THIS client just made: TacGamedata::hideSystemFireOrders strips every phase-1 ballistic
       order from every payload, its author's included. */
    getGateSignalOrder: function getGateSignalOrder(gate: Ship): FireOrder | null {
        let engine = window.gamedata.getGateJumpEngine(gate);
        if (!engine || !Array.isArray(engine.fireOrders)) return null;

        for (let i = 0; i < engine.fireOrders.length; i++) {
            let fire = engine.fireOrders[i];
            if (!fire || fire.turn != window.gamedata.turn) continue;
            let mode = parseInt(fire.firingMode, 10);
            if (isNaN(mode) || mode < 1 || mode > 4) continue;
            return fire;
        }

        return null;
    },

    /* Withdraw it again. Turn-scoped for the reason above - removeFiringOrder would take every
       claim this gate has ever carried with it. */
    removeGateSignalOrder: function removeGateSignalOrder(gate: Ship) {
        let engine = window.gamedata.getGateJumpEngine(gate);
        if (!engine || !Array.isArray(engine.fireOrders)) return;

        for (let i = engine.fireOrders.length - 1; i >= 0; i--) {
            let fire = engine.fireOrders[i];
            if (!fire || fire.turn != window.gamedata.turn) continue;
            let mode = parseInt(fire.firingMode, 10);
            if (isNaN(mode) || mode < 1 || mode > 4) continue;
            engine.fireOrders.splice(i, 1);
        }

        /* ⭐ REINFORCEMENTS_PLAN.md STAGE 8 - AND THE MANIFEST GOES WITH IT, exactly as
           ReinforcementEntry.withdraw() drops a ship exit's. A berth naming a gate whose claim
           has just been taken back is a booking for a doorway that will not exist, and leaving it
           standing would post a manifest for nothing - the server would refuse it (the gate is no
           longer in persistManifest's opener list) and the player would never be told.
           ⚠️ ONLY WHEN THE GATE IS NOT ALREADY HOLDING A DOORWAY. Cancelling THIS turn's claim on a
           gate whose exit is already open from an earlier turn takes nothing away - the berth
           still has a doorway to ride, and clearing it would quietly cancel a wave the player never
           asked to cancel.

           ⚠️ createGateSignalOrder BELOW IS ALSO A CALLER - it withdraws before it re-declares, to
           keep one claim per player per gate per turn. That path cannot lose a manifest silently:
           the two tooltip buttons are gated on noGateSignalYet so a live claim cannot be replaced
           without cancelling first, and the manifest dialog opens immediately afterwards, so an
           empty list would be on screen rather than merely true. */
        if (window.ReinforcementEntry && !window.shipManager.movement.getExitHeldBy(gate.id)) {
            window.ReinforcementEntry.clearGateManifest(gate);
        }

        window.webglScene.customEvent('SystemDataChanged', { ship: gate, system: engine });
        window.webglScene.customEvent('HexTargeted', { shooter: gate, hexagon: window.shipManager.getShipPosition(gate) });
    },

    /* START A SIGNAL TRANSACTION. Raises the duration panel and returns; NOTHING is declared here.
       PhaseStrategy relays GateSignalRequested to UI.gateSignal, anchors it to the gate's hex and
       registers the click-away discard. createGateSignalOrder below is reached only from SIGNAL.

       DEFAULT DURATION IS 1 TURN, clamped to the gate's cap. The shortest opening is the cheapest
       mistake - a jump point standing open for four turns is a door the enemy may also use (plan
       section 2.6: ANY unit may fly into a gate vortex), so the safe number is the default and
       longer is a deliberate choice. */
    queueGateSignalOrder: function queueGateSignalOrder(gate: Ship, exit?: boolean) {
        if (!window.gamedata.canSignalJumpGate(gate)) return;
        //REINFORCEMENTS_PLAN.md Stage 8: an ARRIVAL claim needs the reinforcements rule to be on in
        //this game (it no longer needs anything of this player's to be waiting - user ruling
        //2026-09-02, see gamedata.canSignalJumpGateForArrival). Re-asked here as well as on the
        //tooltip button because a poll can land in between - and the server refuses the claim
        //outright (Firing::getGateSignalBlock), so an order built without it would be silently
        //dropped at commit.
        if (exit && !window.gamedata.canSignalJumpGateForArrival(gate)) return;

        let engine = window.gamedata.getGateJumpEngine(gate);
        let maxHold = window.shipManager.systems.getGateMaxHold(gate);

        window.webglScene.customEvent('GateSignalRequested', {
            gate: gate,
            engine: engine,
            hexpos: window.shipManager.getShipPosition(gate),
            hold: 1,                 //maxHold is never below 1, so the default never needs clamping
            maxHold: maxHold,
            /* REINFORCEMENTS_PLAN.md STAGE 8 - WHICH WAY THE DOORWAY FACES. The panel wears its blue
               livery and its own button label off this flag, and it rides the confirm through to the
               order's damageclass. Everything else about the transaction is identical: a gate holds
               ONE jump point, so entry and entrance are two answers to one question, never two claims. */
            exit: !!exit,
            onConfirm: function (hold: number) {
                window.weaponManager.createGateSignalOrder(gate, hold, exit);
            }
        });
    },

    /* THE SIGNAL HALF OF THE TRANSACTION: build the claim.

       The order is an ordinary ballistic hex-target FireOrder on the GATE's own Jump Engine, aimed
       at the GATE's own hex - and that single choice buys the whole pipeline for free: secrecy
       until Initial Orders close (hideSystemFireOrders strips every phase-1 ballistic order), the
       map marker, the replay, the combat-log line and the server-side legality check (plan
       section 3.3).

       firingMode CARRIES THE PROGRAMMED OPEN DURATION IN TURNS, 1-4 - not a facing. That is what
       markGate() re-purposes the modes for, and it persists to tac_fireorder.firingmode with no
       schema change. A gate's facing is fixed when the gate is placed and is never in the order.

       targetid CARRIES THE CLAIMING PLAYER, as their nearest qualifying unit, because tac_fireorder
       has no player column and the gate belongs to nobody in particular. ⚠️ IT IS A HINT, NEVER AN
       AUTHORITY: Firing::getGateSignalBlock re-derives the nearest unit from $gamedata->forPlayer
       and OVERWRITES this before the row is written, and TacGamedata::hideSystemFireOrders masks it
       for every viewer it does not belong to - because it is the only field that could name a
       signaller, and a signaller is never named (plan section 2.1, trap 4).

       Re-checked at SIGNAL rather than only at the tooltip: a server poll can land between opening
       the panel and pressing the button, and it can move the ships the range test reads. */
    createGateSignalOrder: function createGateSignalOrder(gate: Ship, hold: number, exit?: boolean) {
        if (!window.gamedata.canSignalJumpGate(gate)) {
            (window.confirm as typeof confirm).error("This jump gate can no longer be signalled.");
            return;
        }

        //The message is about the RULE, not about the fleet: since 2026-09-02 a player may open an
        //arrival doorway with nothing of their own waiting behind it (a teammate's wave, or their
        //own on a later turn, can ride it), so the only way to reach this is a game that does not
        //have reinforcements at all.
        if (exit && !window.gamedata.canSignalJumpGateForArrival(gate)) {
            (window.confirm as typeof confirm).error("This game has no reinforcements, so a jump gate cannot be signalled to "
                + "open a way in from hyperspace.");
            return;
        }

        let engine = window.gamedata.getGateJumpEngine(gate);
        let source = window.gamedata.getGateSignalSource(gate);
        if (!engine || !source) return;

        let maxHold = window.shipManager.systems.getGateMaxHold(gate);
        hold = Math.max(1, Math.min(parseInt(hold, 10) || 1, maxHold));

        let hex = window.shipManager.getShipPosition(gate);

        window.weaponManager.removeGateSignalOrder(gate);   //one claim per player per gate per turn

        engine.fireOrders.push({
            id: gate.id + "_" + engine.id + "_" + (engine.fireOrders.length + 1),
            type: 'ballistic',
            shooterid: gate.id,
            targetid: source.id,
            weaponid: engine.id,
            calledid: -1,
            turn: window.gamedata.turn,
            firingMode: hold,
            shots: engine.defaultShots,
            x: hex.q,
            y: hex.r,
            /* ⭐ REINFORCEMENTS_PLAN.md STAGE 8 - THE FLAVOUR IS THE damageclass, mirroring the way
               'jumpexit' tells a ship's exit from its entrance (§3.4). 'gateexit' asks the gate for
               a doorway IN: Firing::getGateSignalBlock judges it by the identical gate list plus two
               rules, and JumpEngine::resolveGateClaims spawns a SpawnJumpPointExit for it if the
               claim wins the contest. Anything else keeps the Phase 2 value ('jumppoint'), so an
               ordinary entrance claim is byte-identical to before. */
            damageclass: exit ? 'gateexit' : engine.data["Weapon type"].toLowerCase()
        } as FireOrder); // built by the client: the server fills the rest

        window.webglScene.customEvent('SystemDataChanged', { ship: gate, system: engine });
        window.webglScene.customEvent('HexTargeted', { shooter: gate, hexagon: hex });

        /* ⭐⭐ AND THE MANIFEST FOLLOWS IMMEDIATELY (user request 2026-08-28). Signalling a gate for
           arrival is only half a gesture: the claim opens the doorway and the manifest says who
           walks through it, and they are named in the same breath everywhere else in this feature
           (ReinforcementEntry.createExitOrder does exactly this). Without it the player would
           have to signal the gate, close the panel, then find "Manage Reinforcements" and pick the
           gate out of the list to do the other half - and a gate signalled with nobody on its
           manifest brings nothing through, silently.
           Guarded on the module: gateSignal.js has no load-order relationship with it. */
        if (exit && window.ReinforcementEntry) window.ReinforcementEntry.showGateManifest(gate);
    },

    // Stage S (S-f): open the Fighter Bomb launch dialog (count + auto-split toggle /
    // manual per-flight sizes), then emit the fire order(s) at the target hex. A launch
    // bigger than the flight-size cap must spawn multiple flights:
    //   - AUTO (checkbox on): ONE fire order with shots = total; the server splits it.
    //   - MANUAL (checkbox off): ONE fire order PER chosen flight, shots = that size.
    // The combat log groups the same-hex orders into one "Fighter Bomb" entry.
    queueShadowFighterBombOrder: function queueShadowFighterBombOrder(carrier: Ship, weapon: Weapon, hexpos: Offset, type: string) {
        //A carrier that half-phased this turn is partly in hyperspace and cannot
        //form/expel its integrated fighters — the server (ShadowFighterBomb::fire)
        //rejects the launch too, so block the order here for immediate feedback.
        if (window.shipManager.movement.isHalfPhased(carrier)) {
            (window.confirm as typeof confirm).warning("Half-phased ships cannot launch fighters with the Fighter Bomb.");
            return;
        }
        //Multi-bay: scope the offered pool to THIS bomb's bay (weapon.bombHangarIndex).
        let pool = window.weaponManager.shadowFighterBombPool(carrier, weapon);
        if (pool <= 0) {
            (window.confirm as typeof confirm).warning("No integrated fighters left in this hangar to launch.");
            return;
        }
        let cap = window.weaponManager.shadowFighterBombFlightCap(carrier, pool);
        let chunk = window.weaponManager.shadowFighterBombAutoChunk(carrier, pool);

        (window.confirm as typeof confirm).shadowFighterBomb(carrier, pool, cap, chunk, function (result: { sizes: (number | string)[] } | null | undefined) {
            let sizes = (result && Array.isArray(result.sizes)) ? result.sizes : [];
            if (sizes.length === 0) return;

            // Replace any prior bomb order(s) on this weapon, then emit one per flight.
            window.weaponManager.removeFiringOrder(carrier, weapon);
            sizes.forEach(function (sz: number | string) {
                sz = parseInt(sz, 10);
                if (isNaN(sz) || sz < 1) return;
                let fireid = carrier.id + "_" + weapon.id + "_" + (weapon.fireOrders.length + 1);
                weapon.fireOrders.push({
                    id: fireid,
                    type: type,
                    shooterid: carrier.id,
                    targetid: -1,
                    weaponid: weapon.id,
                    calledid: -1,
                    turn: window.gamedata.turn,
                    firingMode: weapon.firingMode,
                    shots: sz,                          //this flight's fighter count
                    x: hexpos.q,
                    y: hexpos.r,
                    damageclass: weapon.data["Weapon type"].toLowerCase()
                } as FireOrder);
            });

            window.weaponManager.unSelectWeapon(carrier, weapon);
            window.webglScene.customEvent('SystemDataChanged', { ship: carrier, system: weapon });
            window.webglScene.customEvent('HexTargeted', { shooter: carrier, hexagon: hexpos });
            //Refresh the carrier's ShadowHangar tooltip(s) so their capacity line
            //immediately shows "(Launching N)" from this bomb order (S-f).
            window.weaponManager.refreshShadowHangarTooltips(carrier);
        });
    },

    // Stage S (S-f): recompute + redraw the ShadowHangar tooltip(s) on a carrier so
    // their projected "(Launching N)" capacity line reflects the current Fighter Bomb
    // fire order (placed or cleared). Called after a bomb order changes.
    refreshShadowHangarTooltips: function refreshShadowHangarTooltips(carrier?: Ship) {
        if (!carrier || !carrier.systems) return;
        for (const sys of valuesOf(carrier.systems)) {
            if (!sys || !sys.isShadowHangar) continue;
            if (typeof sys.refreshHangarTooltip === 'function') sys.refreshHangarTooltip();
            window.webglScene.customEvent('SystemDataChanged', { ship: carrier, system: sys });
        }
    },

    removeFiringOrder: function removeFiringOrder(ship: Ship, system: Weapon) {
        /* Stage 13 - THE MIRROR OF hasFiringOrder's DIVERT, and it has to be here or the rule is a
           trap: all six of a flight's Jump Engine icons report the declaration, so the player will
           withdraw it from whichever one they are looking at - and on five of them the order is not
           theirs to splice. Withdrawing from the flight's engine is what makes the icon they
           clicked actually clear. */
        if (ship && ship.flight && system && system.name === 'jumpEngine') {
            let flightJumpEngine = window.weaponManager.getFlightJumpEngine(ship);
            if (flightJumpEngine && flightJumpEngine !== system) system = flightJumpEngine as Weapon; // TYPE-ODDITY: `system` may hold a jump engine
        }

        if (system.multiModeSplit) { //Divert to weapon function for these specific weapons.
            system.removeAllMultiModeSplit(ship);
            return;
        }
        for (let i = system.fireOrders.length - 1; i >= 0; i--) {
            //⚠️ A homing missile already in the air is NOT this weapon's declared order and must
            //survive being cleared. targetShip() calls this before every new non-split declaration,
            //so without the guard launching a fresh missile made the one still chasing a target
            //vanish off the map (its DB row lives on, so the icon simply came back on the next
            //poll - which is worse, not better).
            if (window.weaponManager.isHomingReattack(system.fireOrders[i])) continue;
            //A Meteor Defence declaration has its own remove button (Initial Orders only) and is binding
            //after that, so clearing fire orders must not take it with them.
            if (window.weaponManager.isMeteorDefenceOrder(system.fireOrders[i] as FireOrder)) continue; // counted loop: in range
            if (system.fireOrders[i]!.weaponid == system.id) {
                system.fireOrders.splice(i, 1);
            }
        }

        window.webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });

        //Stage S (S-f): clearing a Fighter Bomb order frees its launching fighters —
        //refresh the carrier's ShadowHangar tooltip(s) so their "(Launching N)" line
        //disappears (the bomb order this method just removed no longer projects).
        if (system.name === 'ShadowFighterBomb') window.weaponManager.refreshShadowHangarTooltips(ship);

        if (window.gamedata.gamephase == 3 && ship.flight) window.webglScene.customEvent("ShipMovementChanged", { ship: ship }); //Redraw movement for Combat Pivots
    },

    removeFiringOrderMulti: function removeFiringOrderMulti(ship: Ship, system: Weapon, target: Ship | null = null, button: boolean = false) {

        if (system.multiModeSplit) { //Divert to weapon function for these specific weapons.
            system.removeMultiModeSplit(ship, target);
            return;
        }
        if (window.weaponManager.hasFiringOrder(ship, system)) {
            // Remove the fire order for targeted ship
            if (button) {
                // When a tooltip button is pressed on targeted enemy ship, check for a matching fireOrder and remove
                for (let i = system.fireOrders.length - 1; i >= 0; i--) {
                    let fireOrder = system.fireOrders[i]!;
                    if (window.weaponManager.isHomingReattack(fireOrder)) continue; //in flight, not declared
                    // Check if the fire order's target matches the provided target
                    if (fireOrder.targetid == target?.id) {
                        if ((fireOrder.hitmod ?? 0) > 0) { //Slicers have cumulative hitmod on split shots, when a fireOrder is removed all orders are reclaculated.
                            system.recalculateFireOrders(ship, i);
                        }

                        system.fireOrders.splice(i, 1); // Remove the specific fire order
                        system.maxVariableShots = nullAsZero(system.maxVariableShots) + 1; // Increment your counter
                        window.webglScene.customEvent('SplitOrderRemoved', { shooter: ship, target: target });

                        break; // Exit the loop after removing one matching fire order and recalculating the rest (if required).
                    }
                }
            } else {
                // Default case: Remove only the LAST fire order. No need to adjust hitMod as it's the last order anyway.'
                let lastFireOrder = lastOf(system.fireOrders);
                if (lastFireOrder.weaponid == system.id && lastFireOrder.turn == window.gamedata.turn
                        && !window.weaponManager.isHomingReattack(lastFireOrder)) { //in flight, not declared
                    system.fireOrders.pop(); // Remove the last firing order
                    system.maxVariableShots = nullAsZero(system.maxVariableShots) + 1; // Increment your counter
                    let targetShip = window.gamedata.getShip(lastFireOrder.targetid);
                    window.webglScene.customEvent('SplitOrderRemoved', { shooter: ship, target: targetShip });
                }
            }

        }

        // Trigger custom event to notify of system data changes - call ballisticIconContianer.consumeGamedata()
        window.webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });

        // Handle redraw for ship movement in combat phase
        if (window.gamedata.gamephase == 3 && ship.flight) {
            window.webglScene.customEvent("ShipMovementChanged", { ship: ship });
        }
    },


    removeFiringOrderAll: function removeFiringOrderAll(ship: Ship, system: ShipSystem) { //remove firing orders for ALL similar weapons that have them
        if (!window.gamedata.isMyShip(ship)) {
            return;
        }
        if (window.shipManager.isDestroyed(ship) || window.shipManager.isAdrift(ship)) {
            return;
        }

        let array: Weapon[] = [];
        let systems: Weapon[] = [];
        if (ship.flight) {
            systems = getFighters(ship)
                .map((fighter: Fighter) => fighter.systems)
                .reduce((all: ShipSystem[], weapons: ShipSystem[]) => all.concat(weapons), [] as ShipSystem[])
                .filter((system: ShipSystem): system is Weapon => system.weapon as boolean);
        } else {
            systems = getSystemArray(ship).filter((system: ShipSystem): system is Weapon => system.weapon as boolean);
        }

        //group by BASE displayName so paired Kirishiac weapons ('...A'/'...B') count as one type
        let baseName = window.weaponManager.stripPairingSuffix(system.displayName);
        array = systems.filter(function (weapon) { return window.weaponManager.stripPairingSuffix(weapon.displayName) === baseName });

        for (let i = 0; i < array.length; i++) {
            let weapon = array[i] as Weapon;
            if (!window.weaponManager.hasFiringOrder(ship, weapon)) continue;//does not have any declared firing orders
            window.weaponManager.removeFiringOrder(ship, weapon);
        }

        window.webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });

        if (window.gamedata.gamephase == 3 && ship.flight) window.webglScene.customEvent("ShipMovementChanged", { ship: ship }); //Redraw movement for Combat Pivots         
    },


    hasFiringOrder: function hasFiringOrder(ship: Ship, system: ShipSystem) {
        /* ⭐ WALKERS_OF_SIGMA_PLAN.md §3.12 (Stage 13) - "IF ONE JUMP ENGINE HAS A fireOrder THEY
           ALL DO" (user, D13), literally. A flight declares with its ONE engine (see
           getFlightJumpEngine), so the other five craft would otherwise draw an un-ordered icon for
           a declaration the flight has certainly made. Asking the flight engine here is the whole of
           it: this is the single chokepoint the SCS icon, the select/unselect gate and
           selectAllWeapons all read.
           Narrow by construction - only a flight, only a jumpEngine - so nothing else in the game
           sees a different answer. */
        if (ship && ship.flight && system && system.name === 'jumpEngine') {
            let flightEngine = window.weaponManager.getFlightJumpEngine(ship);
            if (flightEngine && flightEngine !== system) system = flightEngine;
        }

        for (const fire of valuesOf(system.fireOrders)) {
            if (window.weaponManager.isHomingReattack(fire)) continue; //in flight, not declared - see isHomingReattack
            //A Meteor Defence declaration is not a firing order - see hasMeteorDefence, which is what the
            //icon, the selection gate and the menu ask about it instead.
            if (window.weaponManager.isMeteorDefenceOrder(fire)) continue;
            if (fire.weaponid == system.id && fire.turn == window.gamedata.turn && !fire.rolled) {
                if ((window.gamedata.gamephase == 1 || window.gamedata.gamephase == 3) && system.ballistic || window.gamedata.gamephase == 3 && !system.ballistic || window.gamedata.gamephase == 5 && system.preFires) {
                    if (fire.type == "selfIntercept") {
                        return "self";
                    } else return true;
                }
            }
        }
        return false;
    },

    hasOrderForMode: function hasOrderForMode(system: Weapon) {
        for (const fire of valuesOf(system.fireOrders)) {
            if (window.weaponManager.isHomingReattack(fire)) continue; //in flight, not declared
            if (window.weaponManager.isMeteorDefenceOrder(fire)) continue; //not a firing order
            if (fire.weaponid == system.id && fire.turn == window.gamedata.turn && !fire.rolled) {
                if ((window.gamedata.gamephase == 1 || window.gamedata.gamephase == 3) && system.ballistic || window.gamedata.gamephase == 3 && !system.ballistic || window.gamedata.gamephase == 5 && system.preFires) {
                    if (fire.firingMode == system.firingMode) {
                        return true;
                    }
                }
            }
        }
        return false;
    },


    hasTargetedThisShip: function hasTargetedThisShip(target: Ship, system: ShipSystem) {
        for (const fire of valuesOf(system.fireOrders)) {
            if (window.weaponManager.isHomingReattack(fire)) continue; //in flight, not declared
            if (window.weaponManager.isMeteorDefenceOrder(fire)) continue; //names its own unit, but aims at nothing
            if (fire.weaponid == system.id && fire.turn == window.gamedata.turn && !fire.rolled && fire.targetid == target.id) {
                if ((window.gamedata.gamephase == 1 || window.gamedata.gamephase == 3) && system.ballistic || window.gamedata.gamephase == 3 && !system.ballistic || window.gamedata.gamephase == 5 && system.preFires) {
                    return true;
                }
            }
        }
        return false;
    },

    shipHasFiringOrder: function shipHasFiringOrder(ship: Ship) {
        for (let i in ship.systems) {
            if (ship.flight) {
                let fighter = getSystemAt(ship, i);
                for (const system of valuesOf(fighter.systems)) {
                    if (system.weapon) {
                        let orders = window.weaponManager.getAllFireOrdersFromSystem(system) as FireOrder[]; // a weapon (checked above): its list
                        if (orders.length > 0) return true;
                    }
                }
            } else {
                let system = getSystemAt(ship, i);
                if (system.weapon) {
                    let orders = window.weaponManager.getAllFireOrdersFromSystem(system) as FireOrder[]; // a weapon (checked above): its list
                    if (orders.length > 0) return true;
                }
            }
        }
        return false;
    },


    canCombatTurn: function canCombatTurn(ship: Ship) {
        let fires = window.weaponManager.getAllFireOrders(ship);
        if (Object.values(ship.skinDancing).includes(true) || Object.values(ship.skinDancing).includes("Failed")) return false; //Cannot combat pivot while skindancing or after failure      
        for (let i in fires) {
            let fire = fires[i];
            let weapon = window.shipManager.systems.getSystem(ship, fire.weaponid) as Weapon; // TYPE-ODDITY: assumes the fire order's weapon exists (null would throw)

            /* ⚠️⚠️ A LEGACY JUMP DRIVE'S DECLARATION IS NOT A SHOT (user report 2026-09-20, game 4371).
               markLegacy() clears `ballistic` on every Walker, Ancient and Shadow drive, so an ABDUCTION
               and a hyperspace EXIT - both type-'ballistic' orders declared in Initial Orders that
               resolve at the END of the turn - read as declared direct fire in the test below, and the
               ship silently lost its CANCEL MOVE icon for the whole Movement phase (this function is
               what UI.shipMovement gates that icon on). An ordinary drive's 'jumppoint' order needs no
               exemption because its engine is still ballistic - which is exactly why opening a vortex
               never showed the bug and abducting always did.
               ⭐ The SAME two damageclasses, for the same reason, are exempted in
               TacGamedata::hideSystemFireOrders. Keep the two lists in step. */
            if (fire.damageclass === 'abduction' || fire.damageclass === 'jumpexit') continue;

            //Added Persistent effect check below, as was preventing cancel moves when non-ballistic Plasma Web generated a plasma cloud in Intial Orders - DK 09.24
            if (fire.turn == window.gamedata.turn && !fire.rolled && !weapon.ballistic && fire.notes != 'PersistentEffect') {
                return false;
            }
        }

        return true;
    },


    getFiringOrder: function getFiringOrder(ship: Ship, system: ShipSystem): FireOrder | false {
        let fires = window.weaponManager.getAllFireOrders(ship);
        for (let i in fires) {
            let fire = fires[i];
            if (window.weaponManager.isMeteorDefenceOrder(fire)) continue; //not a firing order
            if (fire.weaponid == system.id && fire.turn == window.gamedata.turn && !fire.rolled) return fire;
        }

        return false;
    },

    getCalledShotInfo: function getCalledShotInfo(ship: Ship, system: ShipSystem) {
        let fire = window.weaponManager.getFiringOrder(ship, system);
        if (!fire || fire.calledid == null || fire.calledid == -1) return null;
        let targetShip = window.gamedata.getShip(fire.targetid);
        if (!targetShip) return null;
        let targetSystem = window.shipManager.systems.getSystem(targetShip, fire.calledid);
        if (!targetSystem) return null;
        return {
            targetShip: targetShip,
            targetSystem: targetSystem,
            calledId: fire.calledid
        };
    },


    getAllFireOrders: function getAllFireOrders(ship: Ship) {
        let fires = new Array();
        for (let i in ship.systems) {
            if (ship.flight) {
                let fighter = getSystemAt(ship, i);
                for (const system of valuesOf(fighter.systems)) {
                    let sysFires = window.weaponManager.getAllFireOrdersFromSystem(system);
                    if (sysFires) fires = fires.concat(sysFires);
                }
            } else {
                let system = getSystemAt(ship, i);
                let sysFires = window.weaponManager.getAllFireOrdersFromSystem(system);
                if (sysFires) fires = fires.concat(sysFires);
            }
        }
        return fires;
    },


    getAllBallisticsAgainst: function getAllBallisticsAgainst(ships: Ship | Ship[], hex?: Offset): IncomingBallistic[] { // a Ship or a Ship[] (`[].concat(ships)`)
        ships = ([] as Ship[]).concat(ships);

        return window.gamedata.ships.reduce(function (fires: FireOrder[], shooter: Ship) {
            return fires.concat(window.weaponManager.getAllFireOrders(shooter).filter(function (fire: FireOrder) {

                let targetingShip = ships.some(function (ship: Ship) {
                    return ship.id === fire.targetid;
                });

                //TODO: show weapons targeted at hex
                //var targetingHex = fire.targetid === -1 && new hexagon.Offset(fire.x, fire.q).equals(hex);

                return targetingShip; // || targetingHex;
            }));
        }, []).filter(function (fire: FireOrder) {
            //WALKERS §3.18 (Stage 20): an abduction is not a shot - nothing to intercept, no hit chance. The
            //target's tooltip reports it on a status line of its own instead (ShipTooltip).
            if (fire.damageclass === 'abduction') return false;
            return fire.type === "ballistic" || (fire.type === "normal" && fire.damageclass === "Sweeping"); //Ballistics and Shadow Slicers
        }).map(function (fireOrder: FireOrder) {
            let shooter = window.gamedata.getShip(fireOrder.shooterid);
            return {
                id: fireOrder.id,
                fireOrder: fireOrder,
                shooter: shooter,
                weapon: window.shipManager.systems.getSystem(shooter, fireOrder.weaponid) as Weapon // TYPE-ODDITY: null when the launcher is not found
            };
        });
    },

    /*
    getAllHexTargetedBallistics: function getAllHexTargetedBallistics() { //that's all hex targeted weapons, not just ballistics
        return gamedata.ships.reduce(function (fires, shooter) {
            return fires.concat(weaponManager.getAllFireOrders(shooter).filter(function (fire) {
                return fire.targetid === -1;
            }));
        }, []).filter(function (fire) {
            return fire.rolled !== 0;
        }).map(function (fireOrder) {
            var shooter = gamedata.getShip(fireOrder.shooterid);
            return {
                id: fireOrder.id,
                fireOrder: fireOrder,
                shots: fireOrder.shots,
                shooter: shooter,
                weapon: shipManager.systems.getSystem(shooter, fireOrder.weaponid)
            };
        })
    },
    */

    /* True once the SERVER has resolved this fire order, i.e. the dice have been rolled and
       shotshit/needed/damage all mean something. The four callers below use it to decide whether
       an order may be RENDERED AS A RESULT - a replay fire animation, a combat-log line.

       This replaces `fire.rolled !== 0`, which was right about server data and wrong about the
       client's own. An order the player has just declared is built as a plain object literal (see
       setSelfIntercept and the weapon models' equivalents) that carries no `rolled` key at all, so
       `undefined !== 0` passed the old test and the order was drawn as though it had been fired -
       with `shotshit` equally absent, printing the literal "NaN/2 shots hit" (user report
       2026-08-03).

       Those locally-built objects survive far longer than they look like they should: while a
       player waits, the APCu fast poll answers with a bare "{}" (gamedata.php), which
       parseServerData discards without reaching setShipsFromJson - so nothing replaces them until
       the server actually has news. Surrendering mid-wait then puts that same client into
       ReplayPhaseStrategy over its own never-resolved orders, which Firing::withdrawSurrenderedFireOrders
       has meanwhile withdrawn server-side. Re-fetching the turn already showed the correct log,
       which is why the entries vanished on stepping away and back; this closes the window before
       that fetch. Nothing about the hole is surrender-specific - any replay rendered over
       unsubmitted local state would have hit the same NaN.

       `> 0` rather than a bare truthy test, to match the server's own convention for the same
       question (Firing::fireWeapons and the Weapon::fire family gate on `$fire->rolled > 0`, and
       auto-hit weapons force `max(1, rolled)` purely to satisfy it). Verified equivalent to the
       old test on real data: across the local corpus every persisted order has `rolled` 0 or
       positive - never null, never negative - and no order with a recorded hit has `rolled` 0. */
    isResolvedFireOrder: function isResolvedFireOrder(fire: FireOrder) {
        return Number(fire.rolled) > 0;
    },

    getAllHexTargetedBallistics: function () {

        let results: HexTargetedFire[] = [];
        let playerTeam = window.gamedata.getPlayerTeam();

        for (const shooter of window.gamedata.ships) {
            let fires = window.weaponManager.getAllFireOrders(shooter);

            for (let f = 0; f < fires.length; f++) {

                let fireOrder = fires[f];

                if (fireOrder.targetid !== -1) continue;
                if (!window.weaponManager.isResolvedFireOrder(fireOrder)) continue;

                let weapon = window.shipManager.systems.getSystem(shooter, fireOrder.weaponid) as Weapon; // TYPE-ODDITY: assumes the fire order's weapon exists (null would throw)

                if (weapon.alwaysHideFireOrders && shooter.team !== playerTeam) {
                    let hasSecondAttack = false;
                    for (const otherBall of valuesOf(weapon.fireOrders)) {
                        if (otherBall.shooterid == shooter.id && otherBall.damageclass == "SecondAttack") {
                            hasSecondAttack = true;
                            break;
                        }
                    }
                    if (!hasSecondAttack) {
                        continue;
                    }
                }

                results.push({
                    id: fireOrder.id,
                    fireOrder: fireOrder,
                    shots: fireOrder.shots,
                    shooter: shooter,
                    weapon: weapon
                });
            }
        }

        return results;
    },


    /* Terrain collision return damage - bookkeeping, not an attack.

       A ship crashing into an asteroid or moon is resolved entirely by the TERRAIN's
       RammingAttack: it damages the ship (the "COLLISION!" order, which is what players want to
       see), then applies return damage to itself. That return damage is dealt while the fire
       order id is still -1, so DBManager::submitDamages has to reattach it by matching
       shooter/target/weapon - and the collision order targets the SHIP, so it never matches.
       RammingAttack::fire therefore invents this self-targeted 'AutoRam' order purely as
       something for the damage to hang off.

       Players read it as the asteroid shooting itself, alongside a collision entry that already
       reports the damage they care about, so it is kept out of both the combat log and the replay
       animation. Scoped to terrain shooters: a SHIP ramming an Enormous unit produces the same
       order shape and still shows its own return damage exactly as before. */
    isTerrainReturnDamage: function isTerrainReturnDamage(fire: FireOrder) {
        if (!fire || fire.damageclass !== "AutoRam") return false;
        let shooter = window.gamedata.getShip(fire.shooterid);
        return !!shooter && window.gamedata.isTerrain(shooter.shipSizeClass, shooter.userid);
    },

    getAllPreFireOrdersForDisplayingAgainst: function getAllPreFireOrdersForDisplayingAgainst(target: Ship): IncomingFire[] {
        //one reverse map for every order resolved against this target, instead of one full
        //fleet sweep per order - see the note above getDamagesCausedBy
        let damageIndex = window.weaponManager.buildDamageIndex(window.gamedata.ships);
        return window.gamedata.ships.reduce(function (fires: FireOrder[], shooter: Ship) {
            return fires.concat(window.weaponManager.getAllFireOrders(shooter).filter(function (fire: FireOrder) {
                return fire.targetid === target.id && (fire.type === "prefiring");
            }));
        }, [] as FireOrder[]).filter(function (fire: FireOrder) {
            if (window.weaponManager.isTerrainReturnDamage(fire)) return false;
            return window.weaponManager.isResolvedFireOrder(fire);
        }).map(function (fireOrder: FireOrder) {
            let shooter = window.gamedata.getShip(fireOrder.shooterid);
            return {
                id: fireOrder.id,
                fireOrder: fireOrder,
                shots: fireOrder.shots,
                hits: fireOrder.shotshit,
                firingMode: fireOrder.firingMode,
                shooter: shooter,
                weapon: window.shipManager.systems.getSystem(shooter, fireOrder.weaponid),
                targetSystem: window.shipManager.systems.getSystem(target, fireOrder.calledid),
                damagesCaused: window.weaponManager.getDamagesCausedBy(fireOrder, null, null, damageIndex).reduce(function (damages: DamageEntry[], damage: { damages: DamageEntry[] }) {
                    return damages.concat(damage.damages);
                }, [] as DamageEntry[]).map(function (damage: DamageEntry) {
                    return {
                        armour: damage.armour,
                        damage: damage.damage,
                        damageclass: damage.damageclass,
                        destroyed: damage.destroyed,
                        system: window.shipManager.systems.getSystem(window.gamedata.getShip(damage.shipid), damage.systemid)
                    };
                }),
            } as IncomingFire; // the shooter, weapon and damaged systems are found (TYPE-ODDITY in IncomingFire)
        }).sort(function (obj1: IncomingFire, obj2: IncomingFire) {
            if (obj1.weapon.priority !== obj2.weapon.priority) {
                return obj1.weapon.priority - obj2.weapon.priority;
            } else {
                let $val = obj1.shooter.id - obj2.shooter.id;
                if ($val === 0) $val = (obj1.id as number) - (obj2.id as number); // resolved orders carry the server's numeric id
                return $val;
            }
        });
    },

    // damageIndex is optional, and follows the same convention as logFireOrders: a caller that
    // asks about several targets in a row (the replay's fire pass, which now walks the fleet
    // twice - once for multi-target volleys, once for everything else) builds ONE index and
    // passes it in, so the fleet sweep happens once for the whole pass instead of once per
    // target. Callers that pass nothing keep the original per-call sweep.
    getAllFireOrdersForDisplayingAgainst: function getAllFireOrdersForDisplayingAgainst(target: Ship, damageIndex?: Map<string, unknown>): IncomingFire[] {
        //one reverse map for every order resolved against this target, instead of one full
        //fleet sweep per order - see the note above getDamagesCausedBy
        if (!damageIndex) damageIndex = window.weaponManager.buildDamageIndex(window.gamedata.ships);
        return window.gamedata.ships.reduce(function (fires: FireOrder[], shooter: Ship) {
            return fires.concat(window.weaponManager.getAllFireOrders(shooter).filter(function (fire: FireOrder) {
                return fire.targetid === target.id && (fire.type === "normal" || fire.type === "ballistic");
            }));
        }, [] as FireOrder[]).filter(function (fire: FireOrder) {
            if (window.weaponManager.isTerrainReturnDamage(fire)) return false;
            return window.weaponManager.isResolvedFireOrder(fire);
        }).map(function (fireOrder: FireOrder) {
            let shooter = window.gamedata.getShip(fireOrder.shooterid);
            return {
                id: fireOrder.id,
                fireOrder: fireOrder,
                shots: fireOrder.shots,
                hits: fireOrder.shotshit,
                firingMode: fireOrder.firingMode,
                shooter: shooter,
                weapon: window.shipManager.systems.getSystem(shooter, fireOrder.weaponid),
                targetSystem: window.shipManager.systems.getSystem(target, fireOrder.calledid),
                damagesCaused: window.weaponManager.getDamagesCausedBy(fireOrder, null, null, damageIndex).reduce(function (damages: DamageEntry[], damage: { damages: DamageEntry[] }) {
                    return damages.concat(damage.damages);
                }, [] as DamageEntry[]).map(function (damage: DamageEntry) {
                    return {
                        armour: damage.armour,
                        damage: damage.damage,
                        damageclass: damage.damageclass,
                        destroyed: damage.destroyed,
                        system: window.shipManager.systems.getSystem(window.gamedata.getShip(damage.shipid), damage.systemid)
                    };
                }),
                intercepts: window.weaponManager.getInterceptingFiringOrders(fireOrder.id).map(function (intercept: FireOrder) {
                    let interceptShooter = window.gamedata.getShip(intercept.shooterid);
                    return {
                        fireOrder: intercept,
                        shooter: interceptShooter,
                        weapon: window.shipManager.systems.getSystem(interceptShooter, intercept.weaponid)
                    };
                })
            } as IncomingFire; // the shooter, weapon and damaged systems are found (TYPE-ODDITY in IncomingFire)
        }).sort(function (obj1: IncomingFire, obj2: IncomingFire) {
            if (obj1.weapon.priority !== obj2.weapon.priority) {
                return obj1.weapon.priority - obj2.weapon.priority;
            } else {
                let $val = obj1.shooter.id - obj2.shooter.id;
                if ($val === 0) $val = (obj1.id as number) - (obj2.id as number); // resolved orders carry the server's numeric id
                return $val;
            }
        });
    },

    getAllFireOrdersFromSystem: function getAllFireOrdersFromSystem(system: ShipSystem) {
        if (!system.weapon) return;

        let fires = system.fireOrders;

        return fires;
    },

    /* Every intercept order committed against ONE fire order, by its DB id. Feeds the combat log's
       per-shot "intercepted by" list (getIncomingFireAgainst).

       `id` is a FIRE ORDER id, so only type 'intercept' can match it: an 'intercept' order's
       targetid is the id of the shot it is stopping, whereas a 'selfIntercept' order's targetid is
       the interceptor's OWN SHIP id (see weaponManager.setSelfIntercept and the
       doMultipleSelfIntercept overrides - all five set `targetid: ship.id`). The old condition also
       tested for selfIntercept here; that clause could never legitimately match and fired only when
       a tac_ship.id happened to collide with a tac_fireorder.id, listing an unrelated weapon as an
       interceptor of this shot. Same id-space confusion as the one fixed in
       Firing::automateIntercept's totals loop, and the server's own counters have always tested
       'intercept' alone. Nothing is lost: a selfIntercept marker that actually intercepted is given
       a REAL intercept order by Firing::automateIntercept, and that order is what belongs here. */
    getInterceptingFiringOrders: function getInterceptingFiringOrders(id?: number | string) {
        let intercepts = Array();

        for (const ship of window.gamedata.ships || []) {
            let fires = window.weaponManager.getAllFireOrders(ship);
            for (let i in fires) {
                let fire = fires[i];
                if (fire.type == "intercept" && fire.targetid == id && fire.turn == window.gamedata.turn) {
                    intercepts.push(fire);
                }
            }
        }

        return intercepts;
    },

    changeShots: function changeShots(ship: Ship, system: ShipSystem, mod: number) {
        let fires = window.weaponManager.getAllFireOrders(ship);
        for (let i in fires) {
            let fire = fires[i];
            if (fire.weaponid == system.id && fire.turn == window.gamedata.turn && !fire.rolled) {
                if (window.gamedata.gamephase == 1 && system.ballistic || window.gamedata.gamephase == 3 && !system.ballistic || window.gamedata.gamephase == 5 && system.preFires) fire.shots += mod;
            }
        }

        window.webglScene.customEvent('SystemDataChanged', { ship: ship, system: system });
    },

    /* ---- damage lookup by fire order -------------------------------------------------
       getDamagesCausedBy answers "what did this shot do" by sweeping every ship, system and
       fighter subsystem for entries stamped with the fire order's id. That is fine for a
       one-off lookup, but the replay and log paths ask it once per fire order, so a turn with
       many shots re-walks the whole fleet hundreds of times. A caller that is about to process
       a BATCH of fire orders can build the reverse map once with buildDamageIndex() and pass it
       in; the sweep is kept intact as the fallback, so any caller that passes no index behaves
       exactly as before.

       An index is deliberately never cached across calls. gamedata.setShipsFromJson rebuilds
       ship objects in place on every poll (the ships ARRAY keeps its identity, so an array-keyed
       cache would silently go stale), and a couple of display paths re-point system.damage at a
       parent weapon's array (SystemIcon / shipwindow). Every index built here therefore lives
       and dies inside one synchronous pass over data that cannot change underneath it. */

    // Map key for a fire order id. The sweep compares with == so a numeric id and its string
    // form match; String() reproduces that for every id shape in play (ints from the server,
    // client-side composite strings like "12_3_1"). Real keys carry an "id:" prefix so the
    // nullish key can never collide with an id that stringifies to the same word - this codebase
    // does put the literal string "null" in fire orders (FireOrder.x/y). null and undefined
    // share one key because null == undefined is true.
    damageIndexKey: function damageIndexKey(fireorderid?: number | string) {
        if (fireorderid === null || fireorderid === undefined) return "nullish";
        return "id:" + String(fireorderid);
    },

    // fire order id -> [{ship, damages}], ships in iteration order and each ship's entries in
    // the same order the sweep would have collected them (system order, own damage before
    // fighter-subsystem damage). One pass instead of one pass per fire order.
    buildDamageIndex: function buildDamageIndex(ships?: Ship[]) {
        let shipsToIterate = ships || window.gamedata.ships;
        let index = new Map();

        function record(ship: Ship, d: DamageEntry) {
            let key = window.weaponManager.damageIndexKey(d.fireorderid);
            let perShip = index.get(key);
            if (!perShip) {
                perShip = [];
                index.set(key, perShip);
            }
            // a ship is walked to completion before the next one starts, so all of its entries
            // for a given key are contiguous - the last bucket is this ship's if it has one
            let bucket = perShip.length > 0 ? perShip[perShip.length - 1] : null;
            if (!bucket || bucket.ship !== ship) {
                bucket = { ship: ship, damages: [] };
                perShip.push(bucket);
            }
            bucket.damages.push(d);
        }

        for (let i in shipsToIterate) {
            let ship = shipsToIterate[i] as Ship; // a for...in key of a Ship[]: defined
            for (const system of valuesOf(ship.systems)) {
                for (let b in system.damage) record(ship, system.damage[b] as DamageEntry); // a for...in key: defined
                if (system.fighter) {
                    for (const fighterSystem of valuesOf(system.systems)) {
                        for (let e in fighterSystem.damage) record(ship, fighterSystem.damage[e] as DamageEntry); // a for...in key: defined
                    }
                }
            }
        }

        return index;
    },

    getDamagesCausedBy: function getDamagesCausedBy(fire?: Any, damages?: Any, ships: Any = null, index: Any = null) {

        if (!damages) {
            damages = [];
        }

        let matches;

        if (index) {
            matches = index.get(window.weaponManager.damageIndexKey(fire.id)) || [];
        } else {
            matches = [];
            let shipsToIterate = ships || window.gamedata.ships;

            for (let i in shipsToIterate) {
                let ship = shipsToIterate[i];
                let list = Array();

                for (let a in ship.systems) {
                    let system = ship.systems[a];
                    for (const d of valuesOf(system.damage)) {
                        if (d.fireorderid == fire.id) {
                            list.push(d);
                        }
                    }
                    // A flight carries its defensive systems on the individual craft, and a
                    // capacity-pool absorber (Shield Projection) records what it soaked as a damage
                    // entry on ITSELF. Those entries live one level down, so without this the combat
                    // log reported a fully absorbed shot against a flight as "damaged for 0". Same
                    // fighter recursion as shipManager.systems.getSystem.
                    if (system.fighter) {
                        for (const fighterSystem of valuesOf(system.systems)) {
                            for (const fd of valuesOf(fighterSystem.damage)) {
                                if (fd.fireorderid == fire.id) {
                                    list.push(fd);
                                }
                            }
                        }
                    }
                }

                if (list.length > 0) matches.push({ ship: ship, damages: list });
            }
        }

        for (let m = 0; m < matches.length; m++) {
            let match = matches[m];
            let found = false;
            for (let f in damages) {
                let entry = damages[f];
                if (entry.ship.id == match.ship.id) {
                    found = true;
                    entry.damages = entry.damages.concat(match.damages);
                }
            }
            // copy: the caller owns what it gets back, and a shared index must stay intact for
            // the next fire order in the batch
            if (!found) damages.push({ ship: match.ship, damages: match.damages.slice() });
        }

        return damages;
    },

    isLoaded: function isLoaded(weapon: Weapon) {
        return weapon.loadingtime <= nullAsZero(weapon.turnsloaded) || weapon.loadingtime <= weapon.overloadturns;
    },
    isLoadedAlternate: function isLoaded(weapon: Weapon) {
        //check if ANY mode's loading time is satisfied
        let shortestLoad = 999;
        for (let currTime in weapon.loadingtimeArray) {
            if (shortestLoad > weapon.loadingtimeArray[currTime]) {
                shortestLoad = weapon.loadingtimeArray[currTime];
            }
        }
        return shortestLoad <= nullAsZero(weapon.turnsloaded);
    },

    getFireOrderById: function getFireOrderById(id: number | string): FireOrder | false {

        for (const ship of window.gamedata.ships || []) {
            // TYPE-ODDITY: ships have no fireOrders (weapons do); this loop never runs (refactor list).
            for (let a in (ship as Any).fireOrders) {
                let fire = (ship as Any).fireOrders[a];
                if (fire.id == id) return fire;
            }
        }

        return false;
    },

    getFiringWeapon: function getFiringWeapon(weapon: Weapon, fire: FireOrder) {

        return weapon;
    },


    //Function called in Combat Log animation to check if a particular fireORder needs to use the full log message e.g. Reactor overlaods, Hyperspace jumps
    //shooter is optional - only the terrain-crash rule below needs it, and it is the ship the log
    //entry has already resolved from fire.shooterid.
    doShortLogText: function doShortLogText(fire: FireOrder, shooter?: Ship) {
        const shortLogTypes = [
            //JumpVortex (JUMP_POINTS_PLAN.md Stage 6): a jump point opening or closing. Like every
            //other entry here it is a log line wearing a fire order's clothes - there is no shot,
            //no target and no damage - so the log prints its sentence alone rather than "firing 1x
            //Ramming Attack ... 1/1 shots hit" at a ship nobody shot at.
            //JumpVortexExit is the BLUE doorway's twin of JumpVortex, split off so the combat log
            //can head the two in different colours (HYPERSPACE_IMPROVEMENTS_PLAN.md Item 1). It is
            //the same kind of order and belongs on this list for the same reason.
            "HyperspaceJump", "JumpFailure", "JumpVortex", "JumpVortexExit", "SelfDestruct", "ContainmentBreach",
            "Reactor", "Sabotage", "WreakHavoc", "Capture", "Rescue", "LimpetBore",
            "MagazineExplosion", "NoHangar", "TerrainCollision", "HalfPhase", "TranverseCrit", "Boarding",
            //EdfExposure (WALKERS_OF_SIGMA_PLAN.md 2.2): the Energy Draining Field's per-unit drain
            //report. Like HkJamming beside it, the order is a log line wearing a fire order's
            //clothes - self-targeted, 0 shots - so without this it printed "firing 1x Ramming
            //Attack at <itself>. 0/0 shots hit" in front of the sentence that matters.
            "InadequateHangar", "HkJamming", "EdfExposure",
            //SensorCharge (WALKERS_OF_SIGMA_PLAN.md 3.9): the Sensor Charge Transceiver's report of
            //where its charge went - received, or lost for want of a transceiver at the end of the
            //course. Also a log line wearing a fire order's clothes (0 shots, hosted on the
            //transceiver itself), so it prints its sentence alone. ⚠️ The shots the charge scored
            //along the way are ORDINARY fire orders carrying damageclass 'electromagnetic', and
            //must NOT be listed here or the log would stop reporting what they hit.
            "SensorCharge",
            //Abduction (WALKERS_OF_SIGMA_PLAN.md 3.18): the Extra-Dimensional Jump Drive's per-turn report
            //- power-turns delivered, or why it took no hold. EdfExposure's shape exactly.
            "Abduction",
            //PoliticalSpeech (OFFICERS_PLAN.md Stage 25): an Expert Political Officer's stirring speech - its sentence alone, under a
            //"SPEECH:" header (combatLog.logFireOrders), 0 shots on the ship's own Ramming Attack.
            "PoliticalSpeech",
            //RedlineLanding (OFFICERS_PLAN.md Stage 32): a Redline Pilot's landing beyond the thrust tolerance that held - its roll. 0 shots
            //on his craft's Ramming Attack, at his own flight; its sentence continues the header with "'s" (a crash is the ram itself).
            "RedlineLanding",
            //WarLeader (OFFICERS_PLAN.md Stage 34): an Expert War Leader's taunt, anticipation, wrath or center of glory - its sentence alone,
            //under a "WAR LEADER!:" header (combatLog.logFireOrders), 0 shots on the ship's own Ramming Attack, as the speech.
            "WarLeader",
            //AnalystScan (OFFICERS_PLAN.md Stage 35): an Expert Analyst's cargo scan - its sentence alone, under a "CARGO SCAN:" header, 0 shots on
            //his ship's own Ramming Attack, as the speech.
            "AnalystScan",
            //LuckyCaptain (OFFICERS_PLAN.md Stage 37): a Lucky Captain's feat - its sentence alone, under a "LUCKY CAPTAIN:" header, 0 shots on his ship's
            //own Ramming Attack, as the speech.
            "LuckyCaptain",
            //HangarEscape (HangarOps::escapeLogOrder): a destroyed carrier's escape roll - what flew free and what was lost with the
            //ship. 0 shots on the carrier's own Ramming Attack; its sentence continues the header with "'s".
            "HangarEscape",
            //EMStorm (EM_STORM_PLAN.md): what an EM storm did to a unit for the coming turn - its sentence alone, under an
            //"EM STORM:" header (combatLog.logFireOrders), 0 shots on the unit's own Ramming Attack, as the speech.
            "EMStorm",
            //GRAVITY_WELL_PLAN.md: a Gravity Well pulling one unit (0 shots) and destroying one that fell in - each its
            //sentence alone, naming the unit, under a "GRAVITY WELL:" header (combatLog.logFireOrders).
            "GravityWellPull", "GravityWellCollision"
        ];

        //A crash into Huge terrain (multi-hex asteroid, moon) reads like the small-asteroid
        //TerrainCollision above: the "COLLISION!" pubnotes and the damage, without the
        //"firing Ramming Attack ... 1/1 shots hit" wording, which describes the asteroid as
        //shooting at the ship it was run into. Gated on the shooter actually being terrain,
        //because the same damage class is reused for the auto-ram that follows a failed
        //skin-dance against a non-terrain Enormous unit - those orders carry no pubnotes, so
        //short text would print an empty entry.
        if (fire.damageclass === "TerrainCrash" && shooter
            && window.gamedata.isTerrain(shooter.shipSizeClass, shooter.userid)) {
            return true;
        }

        return shortLogTypes.includes(fire.damageclass);
    },

    /* ⭐⭐ WALKERS_OF_SIGMA_PLAN.md §3.12 (Stage 13) - THE ONE JUMP ENGINE A FLIGHT HAS, or null.

       The client mirror of FighterFlight::getFlightJumpEngine, and it exists for the same reason:
       six Mapmakers carry six engines but "an entire flight opens 1 jump point, not one per
       fighter" (user, D13). The SAMPLE fighter's is the flight's, and systems[1] is that craft on
       both sides - a flight's system ids are construction order, so the first fighter is 1.

       ⚠️ THE SERVER IS THE AUTHORITY, NOT THIS. Firing::validateVortexDeclaration re-points every
       flight declaration at the flight engine's id whatever the client sent, so a mismatch here
       could only ever cost a highlight, never a wrong vortex. The fallback scan is for exactly that
       reason - answer something sensible rather than nothing.

       Returns null for a hull (which does not need it - its engines are its own systems) and for
       every flight in the game but a Mapmaker's. */
    getFlightJumpEngine: function getFlightJumpEngine(ship: Ship) {
        if (!ship || !ship.flight || !ship.systems) return null;

        let craftList = getSystemAt(ship, 1) ? [getSystemAt(ship, 1)] : [];
        for (const system of valuesOf(ship.systems)) {
            if (system && system !== craftList[0]) craftList.push(system);
        }

        for (let c = 0; c < craftList.length; c++) {
            let craft = craftList[c];
            if (!craft || !craft.systems) continue;
            for (const system of valuesOf(craft.systems)) {
                if (system && system.name === 'jumpEngine') return system;
            }
        }

        return null;
    },

    /* JUMP_POINTS_PLAN.md STAGE 2 - the client half of Firing::getVortexDeclarationBlock. Returns
       null when hexpos is a legal site for a jump vortex, or the message to show the player when it
       is not. A vortex may be projected onto SHIPS, friendly or enemy; what it may not share a hex
       with is any part of a Terrain unit (which is also what a jump gate, and from Stage 3 another
       vortex, is) or an Enormous unit.

       Range is deliberately not tested here - targetHex's own weapon.range check already covers it
       and refuses out-of-range hexes the same way it does for every other weapon.

       The sweep reads gamedata.ships rather than the ready-made gamedata.blockedHexes because the
       two are not the same set: blockedHexes holds ENORMOUS units only, and the Stage 3 vortex is
       Terrain that is deliberately NOT Enormous (so it cannot ram units flying over it). */
    getVortexHexBlock: function getVortexHexBlock(ship: Ship, weapon: Weapon, hexpos: Offset) {
        for (const unit of window.gamedata.ships || []) {
            if (!unit || unit.removed) continue;
            if (window.shipManager.isDestroyed(unit)) continue;

            let isTerrain = window.gamedata.isTerrain(unit.shipSizeClass, unit.userid);
            if (!isTerrain && !unit.Enormous) continue; //ordinary ships may sit in a vortex hex

            //Whole footprint, not just the centre hex: an irregular terrain shape carries
            //hexOffsets (rotated to its facing) and a moon carries a Huge radius. Same shape as
            //getBlockedHexes below and as RammingAttack::getTerrainOccupiedHexes on the server.
            let position = window.shipManager.getShipPosition(unit);
            let occupied: HexCoord[] = [position];

            if (unit.hexOffsets && unit.hexOffsets.length > 0) {
                let lastMove = window.shipManager.movement.getLastCommitedMove(unit) || 0;
                let facing = lastMove.facing || 0;
                for (let j in unit.hexOffsets) {
                    occupied.push(window.mathlib.getRotatedHex(position, itemAt(unit.hexOffsets, j), facing));
                }
            } else if (unit.Huge > 0) {
                occupied.push(...window.mathlib.getNeighbouringHexes(position, unit.Huge));
            }

            for (let k in occupied) {
                if ((occupied[k] as HexCoord).q == hexpos.q && (occupied[k] as HexCoord).r == hexpos.r) { // for...in keys
                    return "A jump vortex cannot be opened in a hex occupied by <b>" + unit.name + "</b>.";
                }
            }
        }

        return null;
    },

    //Should have been replaced by gamedata.blockedHexes, but leaving just in case I've missed a call somewhere - DK 10.2.26
    getBlockedHexes: function getBlockedHexes() {
        let blockedHexes: HexCoord[] = [];

        for (const ship of window.gamedata.ships || []) {

            if (ship.Enormous && !window.shipManager.isDestroyed(ship)) { // Only enormous or Huge units block LoS.
                let position = window.shipManager.getShipPosition(ship);
                blockedHexes.push(position);

                if (ship.hexOffsets && ship.hexOffsets.length > 0) {
                    // Assuming ship.facing is available on client side ship object. 
                    // shipManager stores it, usually ship.facing property exists.
                    let lastMove = window.shipManager.movement.getLastCommitedMove(ship) || 0;
                    let facing = lastMove.facing || 0;

                    for (let j in ship.hexOffsets) {
                        let offset = itemAt(ship.hexOffsets, j);

                        // Use getRotatedHex for accurate positioning
                        let newHex = window.mathlib.getRotatedHex(position, offset, facing);
                        blockedHexes.push(newHex);
                    }
                } else if (ship.Huge > 0) { // Occupies more than 1 hex
                    let neighbourHexes = window.mathlib.getNeighbouringHexes(position, ship.Huge);
                    // Add surrounding hexes directly
                    blockedHexes.push(...neighbourHexes);
                }
            }
        }

        return blockedHexes;
    },


    isHidden: function isHidden(ship: Ship) {
        if (ship.faction == "Torvalus Speculators") {
            let shadingField = window.shipManager.systems.getSystemByName(ship, "ShadingField");
            if (shadingField && shadingField.active) { // ts-client-fixes: the Black Dagger has an AlphaShadingField only, and legacy threw on every fire click
                return true; //Shading Field active this turn, ship cannot fire.   If one Field active on fighters, all should be.
            }
        }

        if (window.shipManager.hasSpecialAbility(ship, "Cloaking")) {
            let cloakingDevice = window.shipManager.systems.getSystemByName(ship, "CloakingDevice");
            if (cloakingDevice && cloakingDevice.active) { // ts-client-fixes: guarded as the Shading Field
                //var html = "You cannot fire weapons on a turn when your Cloaking Device was active.";
                //(window.confirm as typeof confirm).warning(html);
                return true; //Cloaking Device active this turn, ship cannot fire.
            }
        }

        return false;
    },

    checkSkindancing: function checkSkindancing(selectedShip: Ship, ship: Ship) {
        // 0. Pre-calculate Shared Skindancing State
        let sharedSkinDancing = false;
        if (ship.skinDancing && Object.values(ship.skinDancing).includes(true)) {
            for (const [targetID, value] of Object.entries(ship.skinDancing)) {
                if (value === true && selectedShip.skinDancing && selectedShip.skinDancing[targetID] === true) {
                    sharedSkinDancing = true;
                    break;
                }
            }
        }
        // 1. Check if SHOOTER has skindanced (Failed OR Success)
        if (selectedShip.skinDancing) {
            const statusValues = Object.values(selectedShip.skinDancing);
            // Case A: Shooter FAILED -> Cannot fire at all.
            if (statusValues.includes("Failed")) {
                (window.confirm as typeof confirm).warning("You cannot fire weapons after an unsuccessful attempt to Skin Dance.");
                return false;
            }
            // Case B: Shooter SUCCEEDED -> Restrict targeting
            if (statusValues.includes(true)) {
                let targetCompassHeading = window.mathlib.getCompassHeadingOfShip(selectedShip, ship);
                let shooterFacing = window.shipManager.getShipHeadingAngle(selectedShip);
                let targetBearing = window.mathlib.getAngleBetween(shooterFacing, targetCompassHeading, true);
                // Allow firing if: Target is Host OR Target is in Side/Rear Arc OR Shared Target
                if (selectedShip.skinDancing[ship.id] !== true && (targetBearing < 60 || targetBearing > 300) && !sharedSkinDancing) {
                    return false;
                }
            }
        }
        // 2. Check if TARGET is skindancing (Protection from others)
        // If target is skindancing (and we haven't already confirmed we share it), we can't shoot.
        if (ship.skinDancing && Object.values(ship.skinDancing).includes(true)) {
            if (!sharedSkinDancing) {
                return false; //Can't target a skin-dancing ship if shooter is not skindancing same Enormous unit
            }
        }

        return true;
    },


    getAllFireOrdersForAllShipsForTurn: function getAllFireOrdersForAllShipsForTurn(turn: number, type?: string) {
        let fires: FireOrder[] = [];
        let toReturn = false;

        window.gamedata.ships.forEach(function (ship: Ship) {
            fires = fires.concat(window.weaponManager.getAllFireOrders(ship));
        });

        fires = fires.filter(function (fireOrder) {
            return fireOrder.turn == turn;
        });

        if (type) {
            fires = fires.filter(function (fireOrder) {
                //attempt to show hex-targeted non-ballistics as well
                toReturn = false;
                if (fireOrder.type == type) {//Is ballistic generally.
                    toReturn = true;
                }
                //show hex-targeted direct fire as ballistics, too
                if ((!toReturn) && (type == 'ballistic') && (fireOrder.type == 'normal' || fireOrder.type == 'prefiring') && (fireOrder.targetid == -1)) {
                    toReturn = true;
                }
                //show split shot direct fire as ballistics, too
                if ((!toReturn) && (type == 'ballistic') && (fireOrder.type == 'normal' || fireOrder.type == 'prefiring') && (fireOrder.damageclass == "Sweeping")) {
                    toReturn = true;
                }
                return toReturn;
                //return fireOrder.type == type;
            });
        }

        return fires;
    },

    getAllFireOrdersForLogPrint: function getAllFireOrdersForLogPrint(ships: Ship[], turn?: number) {
        let fires: FireOrder[] = [];
        let toReturn = false;

        // Collect all fire orders from all given ships
        ships.forEach(function (ship: Ship) {
            fires = fires.concat(window.weaponManager.getAllFireOrdersLog(ship));
        });

        // ✅ Combined filter: only keep orders from the given turn that have been rolled
        fires = fires.filter(function (fireOrder) {
            return fireOrder.turn == turn && window.weaponManager.isResolvedFireOrder(fireOrder);
        });

        return fires;
    },

    getAllFireOrdersLog: function getAllFireOrdersLog(ship: Ship) {
        let fires = new Array();
        for (let i in ship.systems) {
            if (ship.flightSize > 0) { //We can't use ship.flight here, it's not variable passed by combatLog.js in data.ships
                let fighter = getSystemAt(ship, i);
                for (const system of valuesOf(fighter.systems)) {
                    let sysFires = window.weaponManager.getAllFireOrdersFromSystem(system);
                    if (sysFires) fires = fires.concat(sysFires);
                }
            } else {
                let system = getSystemAt(ship, i);
                let sysFires = window.weaponManager.getAllFireOrdersFromSystemLog(system);
                if (sysFires) fires = fires.concat(sysFires);
            }
        }
        return fires;
    },

    getAllFireOrdersFromSystemLog: function getAllFireOrdersFromSystemLog(system: ShipSystem) {
        if (!system.fireOrders) return;

        let fires = system.fireOrders;

        return fires;
    },

    hasHexWeaponsSelected: function hasHexWeaponsSelected() {
        return window.gamedata.selectedSystems.some(function (system: ShipSystem) {
            return system instanceof window.Weapon && system.hextarget === true;
        });
    },

    /* WALKERS §3.18b - is anything in the current selection an abduction-capable Walker jump drive?
       The one system in the game that may aim at Huge (multi-hex) terrain, which is why targetShip
       asks before applying the refusal that holds for everything else. canSelectForAbduction carries
       the phase, ownership, damage, power and charge rules, so there is nothing to restate here. */
    hasAbductionSelection: function hasAbductionSelection(shooter: Ship) {
        return window.gamedata.selectedSystems.some(function (system: ShipSystem) {
            return typeof system.canSelectForAbduction === 'function' && system.canSelectForAbduction(shooter);
        });
    },


};
}

// Hover tooltip for hit-chance breakdown in targetingShipTooltip.
// Bound locally on the .targeting div by targetingShipTooltip itself, because
// the parent ShipTooltip element calls stopPropagation() on mouseover/out,
// which would prevent any document-level delegation from firing.
export function _showHitChanceTooltip(this: HTMLElement, e: JQuery.TriggeredEvent) {
    let tooltip = window.$('#custom-hit-chance-tooltip');
    if (!tooltip.length) {
        tooltip = window.$('<div id="custom-hit-chance-tooltip" class="custom-hit-chance-tooltip"></div>').appendTo('body');
    }
    let raw = String(window.$(this).data('tooltip') || '');
    let lines = raw.split('\n');
    let $header = window.$('<div class="hctt-header"></div>').text(lines[0] || '');
    tooltip.empty().append($header);
    for (let i = 1; i < lines.length; i++) {
        tooltip.append(window.$('<div class="hctt-row"></div>').text(lines[i]!));
    }
    let rect = this.getBoundingClientRect();
    let topPos = rect.top - (tooltip.outerHeight() as number) - 5; // TYPE-ODDITY: outerHeight/outerWidth are undefined on an empty set (NaN here); the element exists
    if (topPos < 0) topPos = rect.bottom + 5;
    let leftPos = rect.left + rect.width / 2 - (tooltip.outerWidth() as number) / 2;
    if (leftPos < 0) leftPos = 5;
    if (leftPos + (tooltip.outerWidth() as number) > window.innerWidth) leftPos = window.innerWidth - (tooltip.outerWidth() as number) - 5;
    tooltip.css({ top: topPos + 'px', left: leftPos + 'px' }).show();
}
export function _hideHitChanceTooltip() {
    window.$('#custom-hit-chance-tooltip').hide();
}

