// Port of client/model/weapon/gravitic.js (gravitic weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
import type { WeaponData } from '../../types/system';
import { legacyPrototype, legacyBareGlobal } from '../../legacyCompat';
import type { Ship } from '../ship';
import type { FireOrder } from '../../types/entries';
import { valuesOf } from '../accessors';
import type { ShipSystem } from '../shipSystem';
import type { Offset } from '../hexagon/Offset';

/** One hop of a Hypergraviton Blaster's transfer queue (the HBT notes' `id:flag` pairs). */
interface HBlasterTransferHop {
    shipid: number;
    transferOnStructure: boolean;
}
/** The transfer window's preselect (parsed back from the notes) and its callback's answer. */
interface HBlasterPreselect {
    queue: HBlasterTransferHop[];
    initialOnStructure: boolean;
}
interface HBlasterTransferResult extends HBlasterPreselect {
    cancelled?: boolean;
}
/** The window's "slot taken" banner (another Blaster on the ship holds the transfer slot). */
interface HBlasterLockInfo {
    locked: boolean;
    holderName: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createGraviticClasses(target: Window) {

    class Gravitic extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Gravitic, ['constructor']);

    class GravitonPulsar extends target.Pulse {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initBoostableInfo() {
            // Needed because it can chance during initial phase
            // because of adding extra power.   

            if (window.weaponManager.isLoaded(this)) {
                /*no longer needed
                this.loadingtime = 1 + shipManager.power.getBoost(this);
                this.turnsloaded = 1 + shipManager.power.getBoost(this);
                this.normalload = 1 + shipManager.power.getBoost(this);
                */
            } else {
                let count = window.shipManager.power.getBoost(this);

                for (let i = 0; i < count; i++) {
                    window.shipManager.power.unsetBoost(null, this);
                }
            }

            this.intercept = this.getInterceptRating();
            this.data.Intercept = this.getInterceptRating() * -5;

            return this;
        }

        override getInterceptRating() {
            return 1 + window.shipManager.power.getBoost(this);
        }

        override hasMaxBoost() {
            return true;
        }

        getMaxBoost() {
            return this.maxBoostLevel;
        }
    }
    legacyPrototype(GravitonPulsar, ['constructor', 'initBoostableInfo', 'getInterceptRating', 'hasMaxBoost', 'getMaxBoost']);

    class GraviticBolt extends Gravitic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initBoostableInfo() {
            // Needed because it can chance during initial phase
            // because of adding extra power.

            if (window.weaponManager.isLoaded(this)) {
                /*no longer needed!
                this.loadingtime = 1 + shipManager.power.getBoost(this);
                this.turnsloaded = 1 + shipManager.power.getBoost(this);
                this.normalload = 1 + shipManager.power.getBoost(this);
                */
            } else {
                let count = window.shipManager.power.getBoost(this);

                for (let i = 0; i < count; i++) {
                    window.shipManager.power.unsetBoost(null, this);
                }
            }

            this.intercept = this.getInterceptRating();
            this.data.Intercept = this.getInterceptRating() * -5;

            return this;
        }

        override getInterceptRating() {
            return 1 + window.shipManager.power.getBoost(this);
        }

        override hasMaxBoost() {
            return true;
        }

        getMaxBoost() {
            return this.maxBoostLevel;
        }
    }
    legacyPrototype(GraviticBolt, ['constructor', 'initBoostableInfo', 'getInterceptRating', 'hasMaxBoost', 'getMaxBoost']);

    class GravitonBeam extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(GravitonBeam, ['constructor']);

    class LightGravitonBeam extends Gravitic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightGravitonBeam, ['constructor']);

    class GraviticCannon extends Gravitic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(GraviticCannon, ['constructor']);

    class GraviticShifter extends Gravitic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override calculateSpecialHitChanceMod(shooter: Ship, target: Ship, calledid?: number) {
            let mod = 0;

            if (target.gravitic || target.factionAge >= 3) mod = -3; //-15% to hit gravitic and/or Ancient targets.    

            /* //Removed since OEW lock on allies enabled - DK 17.1.26    
            if(shooter.team == target.team){
                var distance = mathlib.getDistanceBetweenShipsInHex(shooter, target).toFixed(2);        
                var rangePenalty = weaponManager.calculateRangePenalty(distance, this);
                mod += rangePenalty; //refund range penalty for friendly units since OEW lock on allies not possible.
            }
            */

            return mod;
        }
    }
    legacyPrototype(GraviticShifter, ['constructor', 'calculateSpecialHitChanceMod']);

    class GravityNet extends Gravitic {
        declare moveDistance: number;
        declare target?: Ship; //the ship the net's first order targets
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override calculateSpecialHitChanceMod(shooter: Ship, target: Ship) {
            let mod = 0;

            if (target.gravitic || target.factionAge >= 3) mod = -3; //-15% to hit gravitic and/or Ancient targets.    

            /* //Removed since OEW lock on allies enabled - DK 17.1.26
            if(shooter.team == target.team){
                var distance = mathlib.getDistanceBetweenShipsInHex(shooter, target).toFixed(2);        
                var rangePenalty = weaponManager.calculateRangePenalty(distance, this);
                mod += rangePenalty; //refund range penalty for friendly units since OEW lock on allies not possible.
            } 
            */

            return mod;
        }

        override initializationUpdate() {
            if (window.gamedata.gamephase == 1 || window.gamedata.gamephase == 5) { //update weapon data field to show this gravity net's max movement distance or return to TBD
                this.data["Move Distance"] = this.moveDistance;
            }
            if (this.fireOrders.length > 0) {
                this.hextarget = true;
                this.ignoresLoS = false;
                if (this.fireOrders.length == 1) {
                    if (!legacyBareGlobal('weaponManager').isSelectedWeapon(this)) {
                        legacyBareGlobal('webglScene').customEvent("RemoveTargetedHexagonInArc", { target: this.target, system: this });
                    } else if (legacyBareGlobal('weaponManager').isSelectedWeapon(this) && this.target) {
                        legacyBareGlobal('webglScene').customEvent("RemoveTargetedHexagonInArc", { target: this.target, system: this });//Remove any old sprites to prevent duplication.
                        legacyBareGlobal('webglScene').customEvent("ShowTargetedHexagonInArc", { shooter: this.ship, target: this.target, system: this });
                    }
                }
            } else {
                this.hextarget = false;
                this.ignoresLoS = false;
                if (this.target) {
                    legacyBareGlobal('webglScene').customEvent("RemoveTargetedHexagonInArc", { target: this.target, system: this });
                }
            }

            return this;
        }

        override doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem) {
            let shotsOnTarget = 1; //we're only ever allocating one shot at a time for this weapon in Split mode.

            if (this.fireOrders.length > 0) {
                return;
            }

            if (target.mine) { //Can't move mines.
                return;
            } 

            if (target.shipSizeClass > 3) { //Can't mvoe enormous or larger units.   
                return;
            }        

            let fireOrdersArray = []; // Store multiple fire orders

            for (let s = 0; s < shotsOnTarget; s++) {
                let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
                let calledid = -1; //No called shots.     

                let chance = window.weaponManager.calculateHitChange(shooter, target, this, calledid).hitChance;
                if (chance < 1) continue;

                let fire = {
                    id: fireid,
                    type: 'prefiring',
                    shooterid: shooter.id,
                    targetid: target.id,
                    weaponid: this.id,
                    calledid: calledid,
                    turn: window.gamedata.turn,
                    firingMode: this.firingMode,
                    shots: 1,
                    x: "null",
                    y: "null",
                    damageclass: 'gravitic',
                    chance: chance,
                    hitmod: 0,
                    notes: "Split"
                };
                this.target = target; //store current target to this gravity net object.       
                fireOrdersArray.push(fire); // Store each fire order

                legacyBareGlobal('webglScene').customEvent("ShowTargetedHexagonInArc", { shooter: shooter, target: target, system: this });
                this.hextarget = true; //switch gravNet from shipTarget mode to hexTarget mode.        
            }

            return fireOrdersArray as unknown as FireOrder[]; // Return all fire orders (TYPE-ODDITY: client-built order literals, as special.ts)
        }

        override doMultipleHexFireOrders(shooter: Ship, hexpos: Offset) { //weaponManager.targetHex passes an Offset

            let shotsOnTarget = 1; //we're only ever allocating one shot at a time for this weapon in Split mode.

            if (this.fireOrders.length > 1) {
                return;
            }
            let targetMoveHexValid = this.validateTargetMoveHex(hexpos, this.moveDistance);

            let fireOrdersArray = []; // Store multiple fire orders

            if (targetMoveHexValid) {
                for (let s = 0; s < shotsOnTarget; s++) {
                    let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
                    // Capture the target ship ID from the first fire order so BallisticIconContainer 
                    // can draw the line starting from the target ship rather than the firing ship.
                    let gravNetTargetId = (this.fireOrders.length > 0) ? (this.fireOrders[0] as FireOrder).targetid : -1; // length > 0
                    let fire = {
                        id: fireid,
                        type: 'prefiring',
                        shooterid: shooter.id,
                        targetid: -1,
                        weaponid: this.id,
                        calledid: -1,
                        turn: window.gamedata.turn,
                        firingMode: this.firingMode,
                        shots: this.defaultShots,
                        x: hexpos.q,
                        y: hexpos.r,
                        damageclass: 'gravNetMoveHex',
                        notes: "split",
                        gravNetTargetId: gravNetTargetId // ID of ship being moved, used as line start point
                    };
                    fireOrdersArray.push(fire);
                }
                legacyBareGlobal('webglScene').customEvent("RemoveTargetedHexagonInArc", { target: this.target, system: this });
            }
            return fireOrdersArray as unknown as FireOrder[]; // Return all fire orders (TYPE-ODDITY: client-built order literals, as special.ts)
        }

        validateTargetMoveHex(hexpos: Offset, maxmoverange: number) { //function to validate desired target movement hex, will check LOS from target ship to move hex and range and make sure no collisions occur.

            //get gravNetTargetHex to check range and LOS for gravNetTargetMovementHex
            //Target of grav net which will be used as shooter for grav net target hex.
            let valid = false; //default to false
            let gravNetTargetFireOrder = this.fireOrders[0];//get fireorder of grav net firing ship (So we can use it's hex as fireing hex), this should always be the first fire order
            if (gravNetTargetFireOrder) {	// check that the grav net firing ship set a fire order
                let targetShip = window.gamedata.getShip(gravNetTargetFireOrder.targetid);
                let targetShipHex = window.shipManager.getShipPosition(targetShip);
                let targetMoveHex = hexpos;
                let dist = targetShipHex.distanceTo(targetMoveHex);
                if (dist <= maxmoverange) {
                    //var blockedHexes = weaponManager.getBlockedHexes();
                    let blockedHexes = window.gamedata.blockedHexes; //Are there any blocked hexes, no point checking if no.             
                    let loSBlocked = window.mathlib.isLoSBlocked(targetShipHex, targetMoveHex, blockedHexes);
                    if (!loSBlocked && !blockedHexes.some((blocked) => blocked.q === targetMoveHex.q && blocked.r === targetMoveHex.r)) {//make sure hexpos is a not a blocked hex and LOS is not blocked      
                        valid = true;
                    }
                }
            }

            return valid;
        }

        override checkFinished() {
            if (this.fireOrders.length > 1) return true;
            return false;
        }
    }
    legacyPrototype(GravityNet, ['constructor', 'calculateSpecialHitChanceMod', 'initializationUpdate', 'doMultipleFireOrders', 'doMultipleHexFireOrders', 'validateTargetMoveHex', 'checkFinished']);

    class LightGraviticBolt extends Gravitic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightGraviticBolt, ['constructor']);

    class UltraLightGraviticBolt extends Gravitic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(UltraLightGraviticBolt, ['constructor']);


    class GraviticLance extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
            if (this.firingMode == 3) {
                this.data["Shots Remaining"] = this.guns - this.fireOrders.length;
            } else {
                delete this.data["Shots Remaining"];
            }

            let ship = this.ship;
            if (window.gamedata.gamephase !== -2 && window.shipManager.power.isOverloading(ship, this) && Object.keys(this.sustainedTarget).length > 0) {
                const targetId = Object.keys(this.sustainedTarget)[0];
                const target = window.gamedata.getShip(targetId);
                this.data["Current Target"] = target.name;
            } else {
                delete this.data["Current Target"];
            }

            return this;
        }

        override doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem) {

            /*var shotsOnTarget = this.guns; // Default guns initially.  We never want teh palyer to miss firing a shot for such a powerful weapon (and it can't intercept).
            if (this.fireOrders.length == 2) { // Two shots have been locked in, remove the first.
                this.fireOrders.splice(0, 1); // Remove the first fire order.
                shotsOnTarget--; //Reduce guns to 1, the one currently being retargeted!
            }else if(this.fireOrders.length == 1){
                shotsOnTarget--; //Reduce guns to 1, one shot is already locked and we don't want to target 3 :)        
            }
            */

            if (this.firingMode == 3 && this.fireOrders.length > 1) return;

            let shotsOnTarget = 1;
            let fireOrdersArray = []; // Store multiple fire orders

            for (let s = 0; s < shotsOnTarget; s++) {
                let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
                let calledid = -1; //Grav Beams are raking, can never called shot.

                let chance = window.weaponManager.calculateHitChange(shooter, target, this, calledid).hitChance;
                if (chance < 1) continue;

                let fire = {
                    id: fireid,
                    type: 'normal',
                    shooterid: shooter.id,
                    targetid: target.id,
                    weaponid: this.id,
                    calledid: calledid,
                    turn: window.gamedata.turn,
                    firingMode: this.firingMode,
                    shots: 1,
                    x: "null",
                    y: "null",
                    damageclass: 'Sweeping',
                    chance: chance,
                    hitmod: 0,
                    notes: "Split"
                };

                fireOrdersArray.push(fire); // Store each fire order
            }

            return fireOrdersArray as unknown as FireOrder[]; // Return all fire orders (TYPE-ODDITY: client-built order literals, as special.ts)
        }

        override checkFinished() {
            if (this.firingMode == 3 && this.fireOrders.length > 1) return true;
            return false;
        }
    }
    legacyPrototype(GraviticLance, ['constructor', 'initializationUpdate', 'doMultipleFireOrders', 'checkFinished']);

    class GraviticCutter extends Gravitic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initBoostableInfo() {
            // Needed because it can chance during initial phase
            // because of adding extra power.

            this.data["Weapon type"] = "Raking";
            this.data["Damage type"] = "Standard";

            switch (window.shipManager.power.getBoost(this)) {
                case 0:
                    this.data["Damage"] = '10-28';
                    break;
                case 1:
                    this.data["Damage"] = '13-40';
                    break;
                default:
                    this.data["Damage"] = '10-28';
                    break;
            }

            if (window.weaponManager.isLoaded(this)) {
                this.loadingtime = 2 + window.shipManager.power.getBoost(this);
                this.turnsloaded = 2 + window.shipManager.power.getBoost(this);
                this.normalload = 2 + window.shipManager.power.getBoost(this);
            } else {
                let count = window.shipManager.power.getBoost(this);

                for (let i = 0; i < count; i++) {
                    window.shipManager.power.unsetBoost(null, this);
                }
            }

            return this;
        }

        override hasMaxBoost() {
            return true;
        }

        getMaxBoost() {
            return this.maxBoostLevel;
        }
    }
    legacyPrototype(GraviticCutter, ['constructor', 'initBoostableInfo', 'hasMaxBoost', 'getMaxBoost']);

    class HypergravitonBeam extends Gravitic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initBoostableInfo() {
            // Needed because it can change during initial phase
            // because of adding extra power.

            if (window.weaponManager.isLoaded(this)) {

            } else {
                let count = window.shipManager.power.getBoost(this);

                for (let i = 0; i < count; i++) {
                    window.shipManager.power.unsetBoost(null, this);
                }
            }
            return this;
        }
    }
    legacyPrototype(HypergravitonBeam, ['constructor', 'initBoostableInfo']);

    class HypergravitonBlaster extends Gravitic {
        declare static isTransferOrder: (fire: FireOrder | false | null | undefined) => boolean; //weaponManager.getFiringOrder's answer
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
            this.hasSpecialTargeting = true; //route target selection through doSpecialTargeting (transfer-target UI hook)
        }

        /* The OTHER Hypergraviton Blaster on $shooter (not $this) that currently holds the
         * transfer "slot" (a fire order with a non-empty transfer queue), or null. Mirrors the
         * server rule that only one Blaster per ship may transfer per turn. */
        getOtherTransferringBlaster(shooter: Ship) {
            if (!shooter || !shooter.systems) return null;
            for (const sys of valuesOf(shooter.systems)) {
                if (!sys || sys === this) continue;
                if (!(sys instanceof HypergravitonBlaster)) continue;
                let fire = legacyBareGlobal('weaponManager').getFiringOrder(shooter, sys);
                if (HypergravitonBlaster.isTransferOrder(fire)) return sys;
            }
            return null;
        }

        /* Scenario A (multiple Blasters selected at once, then target a ship): only ONE Blaster
         * may carry a transfer list, so only the BEST-loaded selected Blaster gets the window;
         * the rest fire normally. Returns true if $this is that best-loaded selected Blaster.
         * Only Blasters that can actually hit $target (in arc + range) are considered, so a more-
         * loaded Blaster that can't bear on this target doesn't steal the slot from one that can.
         * Priority: highest turnsloaded wins (a 2-turn-loaded beam beats a 1-turn one); ties
         * break on system id (stable/deterministic). */
        isPreferredSelectedBlaster(shooter: Ship, target: Ship) {
            let selected = window.gamedata.selectedSystems || [];
            let best = null;
            for (let i = 0; i < selected.length; i++) {
                let w = selected[i];
                if (!(w instanceof HypergravitonBlaster)) continue;
                if (w.ship && shooter && w.ship.id !== shooter.id) continue; //only this ship's selected Blasters
                //Only Blasters that can fire on this target compete for the transfer slot.
                if (target && !(legacyBareGlobal('weaponManager').isOnWeaponArc(shooter, target, w) && legacyBareGlobal('weaponManager').checkIsInRange(shooter, target, w))) continue;
                if (best === null) { best = w; continue; }
                let wLoad = parseInt(w.turnsloaded, 10) || 0;
                let bLoad = parseInt(best.turnsloaded, 10) || 0;
                if (wLoad > bLoad || (wLoad === bLoad && parseInt(w.id, 10) < parseInt(best.id, 10))) {
                    best = w;
                }
            }
            return best === null || best === this;
        }

        override doSpecialTargeting(shooter: Ship, target: Ship, system: ShipSystem) {
            let calledid = -1; //raking weapon, no called shots
            let chance = window.weaponManager.calculateHitChange(shooter, target, this, calledid).hitChance;
            if (chance < 1) return false; //no declaration made

            //Scenario A: several Blasters selected together. Only the best-loaded one opens the
            //transfer window; the others fire a plain shot. (Also guards against stacking multiple
            //modals: if a transfer window is already open this targeting action, fire normally.)
            let aWindowIsOpen = (typeof window.$ === 'function') && window.$('.hBlasterTransfer').length > 0;
            if (aWindowIsOpen || !this.isPreferredSelectedBlaster(shooter, target)) {
                this.declareTransferShot(shooter, target, chance, [], false);
                return false;
            }

            //Scenario B: another Blaster on this ship already holds the transfer slot. Open the
            //window in "locked" mode (banner + Confirm List disabled — fire-normally/cancel only).
            let holder = this.getOtherTransferringBlaster(shooter);
            let lockInfo = holder ? { locked: true, holderName: this.blasterDisplayName(shooter, holder) } : null;

            //Scenario A disambiguation: when MORE THAN ONE Blaster on this ship is selected,
            //show this window's weapon id in the header so the player knows which Blaster it's for.
            let opts = (this.countSelectedBlasters(shooter) > 1) ? { showWeaponId: true } : null;

            this.openTransferWindow(shooter, target, chance, null, lockInfo, opts);
            return false; //declaration (if any) happens asynchronously inside the callback
        }

        /* Count of HypergravitonBlasters on $shooter currently in gamedata.selectedSystems. */
        countSelectedBlasters(shooter: Ship) {
            let selected = window.gamedata.selectedSystems || [];
            let n = 0;
            for (let i = 0; i < selected.length; i++) {
                let w = selected[i];
                if (!(w instanceof HypergravitonBlaster)) continue;
                if (w.ship && shooter && w.ship.id !== shooter.id) continue;
                n++;
            }
            return n;
        }

        /* A short human label for a Blaster on $shooter, used in the "slot taken" banner.
         * Prefers the system's displayName/name + a location word; falls back to "another Blaster". */
        blasterDisplayName(shooter: Ship, blaster: ShipSystem) {
            if (!blaster) return 'another Blaster';
            let loc = '';
            switch (parseInt(blaster.location, 10)) {
                case 1: loc = 'Front '; break;
                case 2: loc = 'Aft '; break;
                case 3: case 31: case 32: loc = 'Port '; break;
                case 4: case 41: case 42: loc = 'Starboard '; break;
                default: loc = '';
            }
            return loc + 'Hypergraviton Blaster';
        }

        /* Re-opens the transfer window for an ALREADY-DECLARED TRANSFER order (player clicked the
         * system icon to edit). Reads the existing fire order, parses its notes back into the
         * saved order + checkbox states, and re-opens seeded from the same initial target.
         * Returns true if a window was opened (caller should then stop / not toggle selection).
         * Returns FALSE when the existing order is a plain (non-transfer) shot, so the caller
         * falls through to the normal workflow (re-click removes the order / shows the info menu). */
        reopenSpecialTargeting(shooter: Ship) {
            let fire = legacyBareGlobal('weaponManager').getFiringOrder(shooter, this);
            if (!fire) return false;

            //Only re-open the transfer window for an actual transfer order; a plain Blaster
            //shot uses the normal click workflow.
            if (!HypergravitonBlaster.isTransferOrder(fire)) return false;

            let target = window.gamedata.getShip(fire.targetid);
            if (!target) return false;

            let chance = (typeof fire.chance !== 'undefined' && fire.chance !== null)
                ? fire.chance
                : window.weaponManager.calculateHitChange(shooter, target, this, -1).hitChance;

            //If ANOTHER Blaster now holds the transfer slot, re-open locked (transfer disabled).
            let holder = this.getOtherTransferringBlaster(shooter);
            let lockInfo = holder ? { locked: true, holderName: this.blasterDisplayName(shooter, holder) } : null;

            //Select the weapon while its window is open (clicking the icon to edit is a
            //"select + edit" action). Declaring an order will unselect it again; cancelling
            //leaves it selected so the player can retarget. Mirrors normal icon-click select.
            if (!legacyBareGlobal('weaponManager').isSelectedWeapon(this)) {
                legacyBareGlobal('weaponManager').selectWeapon(shooter, this);
            }

            let preselect = this.parseTransferNotes(fire.notes, target.id);
            this.openTransferWindow(shooter, target, chance, preselect, lockInfo);
            return true;
        }

        /* Shared window-open + callback wiring for both first-declare and re-open. preselect is
         * null on a fresh declaration, or { queue, initialOnStructure } when re-editing. lockInfo
         * is null normally, or { locked:true, holderName } when another Blaster on the ship holds
         * the transfer slot (window opens with Confirm List disabled). opts is null normally, or
         * { showWeaponId:true } to append "(ID: X)" to the header (Scenario A disambiguation). */
        openTransferWindow(shooter: Ship, target: Ship, chance: number, preselect: HBlasterPreselect | null, lockInfo: HBlasterLockInfo | null, opts?: { showWeaponId: boolean } | null) {
            let self = this;
            if (window.confirm && typeof (window.confirm as typeof confirm).hBlasterTransferList === 'function') {
                (window.confirm as typeof confirm).hBlasterTransferList(shooter, this, target, function (result: HBlasterTransferResult) {
                    if (result.cancelled) {
                        //"Cancel Shot": remove any existing order and leave the weapon SELECTED so
                        //the player can retarget immediately. The weapon is (re)selected when the
                        //window is opened from the system icon (reopenSpecialTargeting), so we just
                        //remove the order here without unselecting — matching the normal
                        //remove-fire-order pathway (removeFiringOrder never unselects).
                        legacyBareGlobal('weaponManager').removeFiringOrder(shooter, self);
                        legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: shooter, system: self });
                        legacyBareGlobal('webglScene').customEvent('ShipTargeted', { shooter: shooter, target: target, weapons: [self] });
                        return;
                    }
                    self.declareTransferShot(shooter, target, chance, result.queue, result.initialOnStructure);
                }, preselect, lockInfo, opts);
            } else {
                //Fallback (window unavailable): declare a plain no-transfer shot so the
                //weapon still fires rather than silently doing nothing.
                this.declareTransferShot(shooter, target, chance, [], false);
            }
        }

        /* Parses an "HBT|initialId:flag|transferId:flag|..." notes string back into the window's
         * preselect shape: { queue:[{shipid,transferOnStructure}], initialOnStructure }. The first
         * entry (matching initialTargetId) becomes initialOnStructure; the rest become the queue.
         * Returns null if the notes aren't our format (so the window opens with fresh defaults). */
        parseTransferNotes(notes: string | undefined, initialTargetId: number | string) {
            if (!notes || notes.indexOf('HBT') !== 0) return null;
            let segments = notes.split('|');
            segments.shift(); //drop leading 'HBT'

            let result: HBlasterPreselect = { queue: [], initialOnStructure: false };
            for (let i = 0; i < segments.length; i++) {
                if (segments[i] === '') continue;
                let parts = (segments[i] as string).split(':'); // i < length
                let shipid = parseInt(parts[0], 10);
                let flag = (parts.length > 1) && (parseInt(parts[1], 10) === 1);
                if (!shipid) continue;
                if (shipid === parseInt(initialTargetId, 10)) {
                    result.initialOnStructure = flag;
                } else {
                    result.queue.push({ shipid: shipid, transferOnStructure: flag });
                }
            }
            return result;
        }

        /* Builds + declares the Blaster's single normal/raking fire order against $target,
         * encoding the initial target's structure flag + the ordered transfer queue into notes,
         * then refreshes the targeting UI exactly as the synchronous targetShip() path does.
         * queue = [{ shipid, transferOnStructure }, ...] (transfer hops, already ordered).
         * initialOnStructure = the initial target's own "transfer on structure loss" flag.
         */
        declareTransferShot(shooter: Ship, target: Ship, chance: number, queue: HBlasterTransferHop[], initialOnStructure: boolean) {
            let calledid = -1; //raking weapon, no called shots

            //Replace any prior declaration (re-click to re-target / re-order).
            legacyBareGlobal('weaponManager').removeFiringOrder(shooter, this);

            //Initial target first (so its flag reaches getTransferFlagForShip; the server skips
            //it as a transfer hop), then the player-ordered transfer queue.
            let notes = "HBT|" + parseInt(target.id, 10) + ":" + (initialOnStructure ? 1 : 0);
            if (Array.isArray(queue)) {
                for (let i = 0; i < queue.length; i++) {
                    let flag = (queue[i] as HBlasterTransferHop).transferOnStructure ? 1 : 0; // i < length
                    notes += "|" + parseInt((queue[i] as HBlasterTransferHop).shipid, 10) + ":" + flag;
                }
            }

            let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
            let damageClass = this.data["Weapon type"] ? this.data["Weapon type"].toLowerCase() : 'raking';
            let fire = {
                id: fireid,
                type: 'normal',
                shooterid: shooter.id,
                targetid: target.id,
                weaponid: this.id,
                calledid: calledid,
                turn: window.gamedata.turn,
                firingMode: this.firingMode,
                shots: 1,
                x: "null",
                y: "null",
                damageclass: damageClass,
                chance: chance,
                hitmod: 0,
                notes: notes
            };

            this.fireOrders.push(fire as unknown as FireOrder); // TYPE-ODDITY: a client-built order literal, as special.ts

            //Mirror the post-declaration refresh from weaponManager.targetShip(): unselect
            //the weapon and notify the UI so the order's sprite/weapon-list/tooltip update.
            legacyBareGlobal('weaponManager').unSelectWeapon(shooter, this);
            legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: shooter, system: this });
            legacyBareGlobal('webglScene').customEvent('ShipTargeted', { shooter: shooter, target: target, weapons: [this] });
        }

        override initBoostableInfo() {
            // Needed because it can change during initial phase
            // because of adding extra power.
            if(window.gamedata.gamephase !== -2){
                let count = window.shipManager.power.getBoost(this);

                if (window.weaponManager.isLoaded(this)) {

                } else {
                    for (let i = 0; i < count; i++) {
                        window.shipManager.power.unsetBoost(null, this);
                    }
                }

                let minDamage = 90;
                let maxDamage = 180;

                switch (this.turnsloaded) {
                    case 1:
                        minDamage = 45 + count*10;
                        maxDamage = 90 + count*10;
                        break;
                    case 2:
                        minDamage = 90 + count*10;
                        maxDamage = 180 + count*10;
                        break;
                    default:
                        minDamage = 45 + count*10;
                        maxDamage = 90 + count*10;
                        break;
                }
                this.data["Damage"] = '' + minDamage + ' - ' + maxDamage +'';
            }

            return this;
        }

        /* Surfaces a "Transfer Shot" row in the system info menu when this Blaster holds a
         * transfer fire order (a declared order whose notes encode a non-empty transfer
         * queue). Runs on every system-data refresh via systems.initializeSystem. */
        override initializationUpdate() {
            if(window.gamedata.gamephase !== -2){
                let fire = (this.ship && window.weaponManager)
                ? legacyBareGlobal('weaponManager').getFiringOrder(this.ship, this)
                : null;

                if (fire && HypergravitonBlaster.isTransferOrder(fire)) {
                    //Count ALL targets the player sees in the confirm window: the pinned
                    //initial target (always present) PLUS each transfer hop in the queue.
                    //parseTransferNotes peels the initial target out into initialOnStructure,
                    //so queue.length is just the hops — add 1 for the initial target so this
                    //matches the window's row count (e.g. window shows 4 rows -> "4 targets").
                    let preselect = this.parseTransferNotes(fire.notes, fire.targetid);
                    let count = (preselect ? preselect.queue.length : 0) + 1;
                    this.data["Transfer Shot"] = count + (count === 1 ? " target" : " targets");
                } else {
                    delete this.data["Transfer Shot"];
                }
            }    

            return this;
        }
    }
    /* Replay: play this weapon's whole volley as one event rather than one victim at a time -
     * see animateWeaponVolleys in ReplayAnimationStrategy. A transferring beam mints a synthetic
     * fire order per hop (buildTransferFireOrder), which the default per-target pass would replay
     * as a separate camera pan per hop. The volley pass overlaps them on a short stagger, which
     * reads as the cascade this actually is - each hop costs 20 damage and needs the previous
     * victim dead, so it is genuinely sequential and must not collapse to a single instant. */
    HypergravitonBlaster.prototype.volleyAnimation = true;
    legacyPrototype(HypergravitonBlaster, ['constructor', 'volleyAnimation', 'getOtherTransferringBlaster', 'isPreferredSelectedBlaster', 'doSpecialTargeting', 'countSelectedBlasters', 'blasterDisplayName', 'reopenSpecialTargeting', 'openTransferWindow', 'parseTransferNotes', 'declareTransferShot', 'initBoostableInfo', 'initializationUpdate']);

    /* STAGE 4 - HBlasterList transfer-target ordering window.
     * Declares ONE plain normal/raking fire order against the chosen target (so it behaves
     * exactly like an ordinary Blaster shot to the rest of the client), but encodes the
     * INITIAL target + the ordered transfer-target list into the notes field as:
     *   HBT|<initialId>:<initialFlag>|<transferId>:<flag>|<transferId>:<flag>|...
     * The FIRST entry is always the initial target (so its structure-loss flag reaches the
     * server via getTransferFlagForShip); the server's getNextTransferTarget skips the fire
     * order's own targetid so the initial target is never consumed as a transfer hop. The
     * remaining entries are the player-ordered transfer queue. flag = transferOnStructure.
     *
     * The list + per-ship structure flags come from the confirm.hBlasterTransferList window.
     * The server-side beforeFiringOrderResolution parses + clears this notes payload, and is
     * authoritative for the per-hop range/arc geometry (isLegalTransferTarget, Stage 5b).
     *
     * Reached via the hasSpecialTargeting divert in weaponManager.targetShip() (first click)
     * or via reopenSpecialTargeting() (clicking the system icon when an order already exists,
     * to edit the list). Either way we replace any existing order rather than stacking one.
     *
     * The window is asynchronous, so doSpecialTargeting returns false (no synchronous
     * declaration); the window callback declares the order via declareTransferShot and then
     * replicates the post-declaration UI refresh the synchronous targetShip() path would do.
     */
    /* Returns true if a fire order's notes encode a NON-EMPTY transfer queue (i.e. the order
     * actually carries transfer hops beyond the initial target). "HBT|<initial>:<flag>" alone
     * (initial target only, no hops) is NOT a transfer for slot-ownership purposes. */
    HypergravitonBlaster.isTransferOrder = function (fire: FireOrder | false | null | undefined) {
        if (!fire || !fire.notes || fire.notes.indexOf('HBT') !== 0) return false;
        let segs = fire.notes.split('|');
        //segs[0]='HBT', segs[1]=initial target; a transfer queue needs at least segs[2].
        for (let i = 2; i < segs.length; i++) {
            if (segs[i] !== '') return true;
        }
        return false;
    };

    class MedAntigravityBeam extends Gravitic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
            if (this.firingMode == 2) {
                this.data["Shots Remaining"] = this.guns - this.fireOrders.length;
            } else {
                delete this.data["Shots Remaining"];
            }
            return this;
        }

        override doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem) {

            let shotsOnTarget = 1; //we're only ever allocating one shot at a time for this weapon.
            /*
            if (this.fireOrders.length > 0) {
                if (this.fireOrders.length >= this.guns) {
                    // All guns already fired → retarget one gun by removing oldest fireorder.
                    this.fireOrders.splice(0, 1);
                }
            } 
            */
            if (this.firingMode == 2 && this.fireOrders.length >= this.guns) return;

            let fireOrdersArray = []; // Store multiple fire orders

            for (let s = 0; s < shotsOnTarget; s++) {
                let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
                let calledid = -1; //Raking, cannot called shot.       

                let chance = window.weaponManager.calculateHitChange(shooter, target, this, calledid).hitChance;
                if (chance < 1) continue;

                let fire = {
                    id: fireid,
                    type: 'normal',
                    shooterid: shooter.id,
                    targetid: target.id,
                    weaponid: this.id,
                    calledid: calledid,
                    turn: window.gamedata.turn,
                    firingMode: this.firingMode,
                    shots: 1,
                    x: "null",
                    y: "null",
                    damageclass: 'Sweeping',
                    chance: chance,
                    hitmod: 0,
                    notes: "Split"
                };

                fireOrdersArray.push(fire); // Store each fire order
            }

            return fireOrdersArray as unknown as FireOrder[]; // Return all fire orders (TYPE-ODDITY: client-built order literals, as special.ts)
        }

        override checkFinished() {
            if (this.firingMode == 2 && this.fireOrders.length >= this.guns) return true;
            return false;
        }
    }
    legacyPrototype(MedAntigravityBeam, ['constructor', 'initializationUpdate', 'doMultipleFireOrders', 'checkFinished']);

    class AntigravityBeam extends Gravitic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
            if (this.firingMode == 2) {
                this.data["Shots Remaining"] = this.guns - this.fireOrders.length;
            } else {
                delete this.data["Shots Remaining"];
            }
            return this;
        }

        override doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem) {

            let shotsOnTarget = 1; //we're only ever allocating one shot at a time for this weapon.
            /*
            if (this.fireOrders.length > 0) {
                if (this.fireOrders.length >= this.guns) {
                    // All guns already fired → retarget one gun by removing oldest fireorder.
                    this.fireOrders.splice(0, 1);
                }
            } 
            */
            if (this.firingMode == 2 && this.fireOrders.length >= this.guns) return;

            let fireOrdersArray = []; // Store multiple fire orders

            for (let s = 0; s < shotsOnTarget; s++) {
                let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
                let calledid = -1; //Raking, cannot called shot.       

                let chance = window.weaponManager.calculateHitChange(shooter, target, this, calledid).hitChance;
                if (chance < 1) continue;

                let fire = {
                    id: fireid,
                    type: 'normal',
                    shooterid: shooter.id,
                    targetid: target.id,
                    weaponid: this.id,
                    calledid: calledid,
                    turn: window.gamedata.turn,
                    firingMode: this.firingMode,
                    shots: 1,
                    x: "null",
                    y: "null",
                    damageclass: 'Sweeping',
                    chance: chance,
                    hitmod: 0,
                    notes: "Split"
                };

                fireOrdersArray.push(fire); // Store each fire order
            }

            return fireOrdersArray as unknown as FireOrder[]; // Return all fire orders (TYPE-ODDITY: client-built order literals, as special.ts)
        }

        override checkFinished() {
            if (this.firingMode == 2 && this.fireOrders.length >= this.guns) return true;
            return false;
        }
    }
    legacyPrototype(AntigravityBeam, ['constructor', 'initializationUpdate', 'doMultipleFireOrders', 'checkFinished']);

    class GraviticMine extends Gravitic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(GraviticMine, ['constructor']);

    return { Gravitic, GravitonPulsar, GraviticBolt, GravitonBeam, LightGravitonBeam, GraviticCannon, GraviticShifter, GravityNet, LightGraviticBolt, UltraLightGraviticBolt, GraviticLance, GraviticCutter, HypergravitonBeam, HypergravitonBlaster, MedAntigravityBeam, AntigravityBeam, GraviticMine };
}
