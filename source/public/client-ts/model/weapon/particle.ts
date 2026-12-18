// Port of client/model/weapon/particle.js (particle weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
import type { WeaponData } from '../../types/system';
import { legacyPrototype, legacyBareGlobal } from '../../legacyCompat';
import type { ShipSystem } from '../shipSystem';
import type { FireOrder } from '../../types/entries';
import { valuesOf } from '../accessors';
import type { Ship } from '../ship';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createParticleClasses(target: Window) {

    class Particle extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Particle, ['constructor']);

    class TwinArray extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
            if (this.firingMode == 2) {
                this.data["Shots Remaining"] = this.guns - this.fireOrders.length;
            } else {
                delete this.data["Shots Remaining"];
            }

            if ((this.startArcArray.length ?? 0) > 0) { // an object (keyed by mode) has no length: skipped, as before //More than one arc e.g. Battlecruiser
                this.data["Arc"] = this.startArcArray[0] + "..." + this.endArcArray[0] + ", " + this.startArcArray[1] + "..." + this.endArcArray[1];
            }

            return this;
        }

        override doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem): FireOrder[] | FireOrder | undefined {

            let shotsOnTarget = 1; //we're only ever allocating one shot at a time for this weapon.

            if (this.firingMode == 2 && this.fireOrders.length >= this.guns) return; //one split shot per gun (guns is reduced by GunLost crits).

            let fireOrdersArray = []; // Store multiple fire orders

            for (let s = 0; s < shotsOnTarget; s++) {
                let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
                let calledid = -1;

                if (system) {
                    //check if weapon is eligible for called shot!
                    if (!legacyBareGlobal('weaponManager').canWeaponCall(this)) continue;

                    // When the system is a subsystem, make all damage go through
                    // the parent.
                    while (system.parentId > 0) {
                        system = window.shipManager.systems.getSystem(target, system.parentId) as ShipSystem; // ts-client-fixes: the called system is the target's (legacy read an undeclared `ship`, as weaponManager names the target) // TYPE-ODDITY: assumes the parent system exists
                    }

                    calledid = system.id;
                }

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
            if (this.firingMode == 2 && this.fireOrders.length >= this.guns) return true; //one split shot per gun (guns is reduced by GunLost crits).
            return false;
        }
    }
    legacyPrototype(TwinArray, ['constructor', 'initializationUpdate', 'doMultipleFireOrders', 'checkFinished']);

    class QuadArray extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
            if (this.firingMode == 5) {
                this.data["Shots Remaining"] = this.guns - this.fireOrders.length;
            } else {
                delete this.data["Shots Remaining"];
            }
            return this;
        }

        override doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem): FireOrder[] | FireOrder | undefined {

            let shotsOnTarget = 1; //we're only ever allocating one shot at a time for this weapon.
            /*
            if (this.fireOrders.length > 0) {
                if (this.fireOrders.length >= this.guns) {
                    // All guns already fired → retarget one gun by removing oldest fireorder.
                    this.fireOrders.splice(0, 1);
                }
            }
            */

            if (this.firingMode == 5 && this.fireOrders.length >= this.guns) return; //one split shot per gun (guns is reduced by GunLost crits).

            let fireOrdersArray = []; // Store multiple fire orders

            for (let s = 0; s < shotsOnTarget; s++) {
                let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
                let calledid = -1;

                if (system) {
                    //check if weapon is eligible for called shot!
                    if (!legacyBareGlobal('weaponManager').canWeaponCall(this)) continue;

                    // When the system is a subsystem, make all damage go through
                    // the parent.
                    while (system.parentId > 0) {
                        system = window.shipManager.systems.getSystem(target, system.parentId) as ShipSystem; // ts-client-fixes: the called system is the target's (legacy read an undeclared `ship`, as weaponManager names the target) // TYPE-ODDITY: assumes the parent system exists
                    }

                    calledid = system.id;
                }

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
            if (this.firingMode == 5 && this.fireOrders.length >= this.guns) return true; //one split shot per gun (guns is reduced by GunLost crits).
            return false;
        }
    }
    legacyPrototype(QuadArray, ['constructor', 'initializationUpdate', 'doMultipleFireOrders', 'checkFinished']);

    class HeavyArray extends Particle {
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

        override doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem): FireOrder[] | FireOrder | undefined {

            let shotsOnTarget = 1; //we're only ever allocating one shot at a time for this weapon.

            if (this.firingMode == 2 && this.fireOrders.length >= this.guns) return;

            let fireOrdersArray = []; // Store multiple fire orders

            for (let s = 0; s < shotsOnTarget; s++) {
                let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
                let calledid = -1;

                if (system) {
                    //check if weapon is eligible for called shot!
                    if (!legacyBareGlobal('weaponManager').canWeaponCall(this)) continue;

                    // When the system is a subsystem, make all damage go through
                    // the parent.
                    while (system.parentId > 0) {
                        system = window.shipManager.systems.getSystem(target, system.parentId) as ShipSystem; // ts-client-fixes: the called system is the target's (legacy read an undeclared `ship`, as weaponManager names the target) // TYPE-ODDITY: assumes the parent system exists
                    }

                    calledid = system.id;
                }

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
    legacyPrototype(HeavyArray, ['constructor', 'initializationUpdate', 'doMultipleFireOrders', 'checkFinished']);

    class HeavyParticleBeam extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HeavyParticleBeam, ['constructor']);

    class StdParticleBeam extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(StdParticleBeam, ['constructor']);

    class QuadParticleBeam extends Particle {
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

        override doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem): FireOrder[] | FireOrder | undefined {

            let shotsOnTarget = 1; //we're only ever allocating one shot at a time for this weapon.
            /*
            if (this.fireOrders.length > 0) {
                if (this.fireOrders.length >= this.guns) {
                    // All guns already fired → retarget one gun by removing oldest fireorder.
                    this.fireOrders.splice(0, 1);
                }
            } 
            */

            if (this.firingMode == 2 && this.fireOrders.length > 3) return;

            let fireOrdersArray = []; // Store multiple fire orders

            for (let s = 0; s < shotsOnTarget; s++) {
                let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
                let calledid = -1;

                if (system) {
                    //check if weapon is eligible for called shot!
                    if (!legacyBareGlobal('weaponManager').canWeaponCall(this)) continue;

                    // When the system is a subsystem, make all damage go through
                    // the parent.
                    while (system.parentId > 0) {
                        system = window.shipManager.systems.getSystem(target, system.parentId) as ShipSystem; // ts-client-fixes: the called system is the target's (legacy read an undeclared `ship`, as weaponManager names the target) // TYPE-ODDITY: assumes the parent system exists
                    }

                    calledid = system.id;
                }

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
            if (this.firingMode == 2 && this.fireOrders.length > 3) return true;
            return false;
        }
    }
    legacyPrototype(QuadParticleBeam, ['constructor', 'initializationUpdate', 'doMultipleFireOrders', 'checkFinished']);

    class AdvParticleBeam extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AdvParticleBeam, ['constructor']);

    class PairedParticleGun extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(PairedParticleGun, ['constructor']);

    class GuardianArray extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(GuardianArray, ['constructor']);

    class ParticleCannon extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(ParticleCannon, ['constructor']);

    class ParticleBlaster extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(ParticleBlaster, ['constructor']);

    class ParticleBlasterFtr extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(ParticleBlasterFtr, ['constructor']);

    class HvyParticleCannon extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HvyParticleCannon, ['constructor']);

    class LightParticleCannon extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightParticleCannon, ['constructor']);

    class ParticleCutter extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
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
    }
    legacyPrototype(ParticleCutter, ['constructor', 'initializationUpdate']);

    class SolarCannon extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SolarCannon, ['constructor']);

    class LightParticleBlaster extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightParticleBlaster, ['constructor']);

    class LightParticleBeam extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightParticleBeam, ['constructor']);

    class LightParticleBeamShip extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightParticleBeamShip, ['constructor']);


    class ParticleRepeater extends Particle {
        declare target: Ship | null | undefined; // the initial shot's target, kept for the hex highlight
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initBoostableInfo() {
            // Needed because it can chance during initial phase
            // because of adding extra power.
            /*
                this.data["Weapon type"] = "Particle";
                this.data["Damage type"] = "Standard";
            */
            this.data["Number of shots"] = window.shipManager.power.getBoost(this) + 1;

            if (window.weaponManager.isLoaded(this)) {
                /*
                this.loadingtime = this.getLoadingTime();
                this.turnsloaded = this.getLoadingTime();
                this.normalload = this.getLoadingTime();
                */
            } else {
                let count = window.shipManager.power.getBoost(this);

                for (let i = 0; i < count; i++) {
                    window.shipManager.power.unsetBoost(null, this);
                }
            }

            this.intercept = 1 + window.shipManager.power.getBoost(this);
            this.data.Intercept = this.intercept * -5;

            return this;
        }

        override initializationUpdate() {

            if (window.gamedata.gamephase == 3) {
                this.data["Shots Remaining"] = (this.data["Number of shots"] - this.getShotsFired());
            } else {
                delete this.data["Shots Remaining"];
            }

            if (this.canSplitShots && this.fireOrders.length > 0) {
                if (!legacyBareGlobal('weaponManager').isSelectedWeapon(this)) {
                    legacyBareGlobal('webglScene').customEvent("RemoveTargetedHexagonInArc", { target: this.target, system: this });
                } else if (legacyBareGlobal('weaponManager').isSelectedWeapon(this) && this.target) {
                    legacyBareGlobal('webglScene').customEvent("RemoveTargetedHexagonInArc", { target: this.target, system: this });
                    let initialShot = this.fireOrders[0] as FireOrder; // TYPE-ODDITY: assumes an order exists (legacy reads it unguarded)
                    let initialTarget = window.gamedata.getShip(initialShot.targetid);
                    this.target = initialTarget;
                    legacyBareGlobal('webglScene').customEvent("ShowTargetedHexagonInArc", { shooter: this.ship, target: this.target, system: this, size: 1, color: 'orange', opacity: 0.15 });
                }
            } else { //No fireorders/can't split
                if (this.target) {
                    legacyBareGlobal('webglScene').customEvent("RemoveTargetedHexagonInArc", { target: this.target, system: this });
                }
            }

            return this;
        }

        override doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem): FireOrder[] | FireOrder | undefined {

            let shotsOnTarget = 1; //we're only ever allocating one shot at a time for this weapon.
            let hitmod = 5;
            if (this.fireOrders.length > 0) { //An initial shot has been made.
                if (this.getShotsFired() >= this.data["Number of shots"]) return; //But no point looking further if no more shots.
                let initialShot = this.fireOrders[0] as FireOrder; // TYPE-ODDITY: assumes an order exists (legacy reads it unguarded)
                let initialTarget = window.gamedata.getShip(initialShot.targetid);
                //var intialTargetPos = shipManager.getShipPosition(initialTarget);
                let distance: Any = window.mathlib.getDistanceBetweenShipsInHex(initialTarget, target).toFixed(2); // Any: a toFixed string, compared to numbers
                if (distance > 1) return; //Additonal target too far away
                if (this.fireOrders.length == 1) {
                    hitmod = 10;
                } else {
                    hitmod = 10;
                }
            }

            let fireOrdersArray = []; // Store multiple fire orders

            for (let s = 0; s < shotsOnTarget; s++) {
                let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
                let calledid = -1;

                if (system) {
                    //check if weapon is eligible for called shot!
                    if (!legacyBareGlobal('weaponManager').canWeaponCall(this)) continue;

                    // When the system is a subsystem, make all damage go through
                    // the parent.
                    while (system.parentId > 0) {
                        system = window.shipManager.systems.getSystem(target, system.parentId) as ShipSystem; // ts-client-fixes: the called system is the target's (legacy read an undeclared `ship`, as weaponManager names the target) // TYPE-ODDITY: assumes the parent system exists
                    }

                    calledid = system.id;
                }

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
                    hitmod: hitmod,
                    notes: "Split"
                };
                if (this.fireOrders.length == 0 && fireOrdersArray.length == 0) this.target = target; //store initial target to Particle Repeater object. 
                fireOrdersArray.push(fire); // Store each fire order
            }

            return fireOrdersArray as unknown as FireOrder[]; // Return all fire orders (TYPE-ODDITY: client-built order literals, as special.ts)
        }

        override calculateSpecialHitChanceMod(shooter: Ship, target: Ship, calledid?: number) {
            let mod = 0;
            let currentShot = this.fireOrders.length + 1;

            if (currentShot == 1) return 0;
            if (currentShot == 2) return -1;

            mod -= 1 + 2 * (currentShot - 2);
            return mod;
        }

        override recalculateFireOrders(shooter: Ship, fireOrderNo: number) {

            for (let i = 0; i < this.fireOrders.length; i++) {
                const fireOrder = this.fireOrders[i] as FireOrder; // i < length

                // Ensure we only include fireOrders for the current turn and weapon, and only fireORders AFTER the one we are currently removing.
                if (fireOrder.weaponid === this.id && fireOrder.turn === window.gamedata.turn && i > fireOrderNo) {
                    (fireOrder.chance as number) += fireOrder.hitmod as number; // chance is optional on FireOrder; set on every order here
                }
            }

            let newAnchorIndex = 0;
            if (fireOrderNo === 0) {
                newAnchorIndex = 1;
            }

            //If there are orders remaining (considering we are about to remove one at fireOrderNo)
            //We check > newAnchorIndex because if length is 2, and we remove 0, newAnchor is 1. length is > 1. Valid.
            //If length is 1, remove 0. newAnchor 1. length !> 1. No anchor.
            if (this.fireOrders.length > newAnchorIndex) {
                let initialShot = this.fireOrders[newAnchorIndex] as FireOrder; // length > newAnchorIndex
                let initialTarget = window.gamedata.getShip(initialShot.targetid);

                if (fireOrderNo === 0) {
                    if (this.target) {
                        legacyBareGlobal('webglScene').customEvent("RemoveTargetedHexagonInArc", { target: this.target, system: this });
                    }
                    this.target = initialTarget;
                    //Ensure the new target sprite is shown immediately
                    legacyBareGlobal('webglScene').customEvent("ShowTargetedHexagonInArc", { shooter: shooter, target: this.target, system: this, size: 1, color: 'orange', opacity: 0.2 });
                }

                //Validate all other shots against the new anchor
                //Iterate backwards to safely splice
                for (let i = this.fireOrders.length - 1; i >= 0; i--) {
                    if (i === fireOrderNo) continue; //Skip the one being removed by weaponManager
                    if (i === newAnchorIndex) continue; //Skip the new anchor

                    let fireOrder = this.fireOrders[i] as FireOrder; // i < length
                    //Ensure it's this weapon's order
                    if (fireOrder.weaponid !== this.id || fireOrder.turn !== window.gamedata.turn) continue;

                    let checkTarget = window.gamedata.getShip(fireOrder.targetid);
                    let distance: Any = window.mathlib.getDistanceBetweenShipsInHex(initialTarget, checkTarget).toFixed(2); // Any: a toFixed string, compared to numbers

                    if (distance > 1) {
                        this.fireOrders.splice(i, 1);
                        //Notify UI of removal
                        legacyBareGlobal('webglScene').customEvent('SplitOrderRemoved', { shooter: shooter, target: checkTarget });

                        //Adjustment: If we removed an order that was BEFORE fireOrderNo (unlikely loop direction?), we'd need to adjust fireOrderNo?
                        //But we only remove orders > 1 hex from new anchor.
                        //And we are only changing anchor if fireOrderNo == 0.
                        //So we are removing orders i > 0.
                        //fireOrderNo is 0.
                        //So i > fireOrderNo. Safe.
                    }
                }
            } else {
                this.target = null;
            }
        }

        override checkFinished() {
            if (this.getShotsFired() == this.data["Number of shots"]) {
                legacyBareGlobal('webglScene').customEvent("RemoveTargetedHexagonInArc", { target: this.target, system: this });
                return true;
            }
            return false;
        }

        getShotsFired() {
            let shots = 0;
            for (const order of valuesOf(this.fireOrders)) {
                shots += order.shots;
            }

            return shots;
        }
    }
    legacyPrototype(ParticleRepeater, ['constructor', 'initBoostableInfo', 'initializationUpdate', 'doMultipleFireOrders', 'calculateSpecialHitChanceMod', 'recalculateFireOrders', 'checkFinished', 'getShotsFired']);


    class RepeaterGun extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initBoostableInfo() {
            // Needed because it can chance during initial phase
            // because of adding extra power.
            /*
                this.data["Weapon type"] = "Particle";
                this.data["Damage type"] = "Standard";
            */
            this.data["Number of shots"] = window.shipManager.power.getBoost(this) + 1;

            if (window.weaponManager.isLoaded(this)) {
                /*
                this.loadingtime = this.getLoadingTime();
                this.turnsloaded = this.getLoadingTime();
                this.normalload = this.getLoadingTime();
                */
            } else {
                let count = window.shipManager.power.getBoost(this);

                for (let i = 0; i < count; i++) {
                    window.shipManager.power.unsetBoost(null, this);
                }
            }

            this.intercept = 1 + window.shipManager.power.getBoost(this);
            this.data.Intercept = this.intercept * -5;

            return this;
        }
    }
    legacyPrototype(RepeaterGun, ['constructor', 'initBoostableInfo']);

    class HeavyBolter extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HeavyBolter, ['constructor']);

    class MediumBolter extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MediumBolter, ['constructor']);

    class LightBolter extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightBolter, ['constructor']);

    class SentinelPointDefense extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SentinelPointDefense, ['constructor']);

    class ParticleProjector extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(ParticleProjector, ['constructor']);

    class EMWaveDisruptor extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initBoostableInfo() {
            // Needed because it can chance during initial phase
            // because of adding extra power.
            //in this case: increase number of "guns" (that is, separate shots)

            let count = window.shipManager.power.getBoost(this);

            this.data["Number of guns"] = count + 2;
            this.guns = count + 2;

            return this;
        }
    }
    legacyPrototype(EMWaveDisruptor, ['constructor', 'initBoostableInfo']);

    class BAInterceptorMkI extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BAInterceptorMkI, ['constructor']);

    class BAInterceptorPrototype extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BAInterceptorPrototype, ['constructor']);

    class ParticleHammer extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(ParticleHammer, ['constructor']);

    class HvyParticleProjector extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HvyParticleProjector, ['constructor']);

    class LightParticleProjector extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightParticleProjector, ['constructor']);

    class PentagonArray extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(PentagonArray, ['constructor']);


    class ParticleAccelerator extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(ParticleAccelerator, ['constructor']);


    class LightParticleAccelerator extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightParticleAccelerator, ['constructor']);


    class LightParticleBolt extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightParticleBolt, ['constructor']);


    class UnreliableTwinArray extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(UnreliableTwinArray, ['constructor']);

    class BoltAccelerator extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BoltAccelerator, ['constructor']);

    class TelekineticCutter extends Particle {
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

        override doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem): FireOrder[] | FireOrder | undefined {

            let shotsOnTarget = 1; //we're only ever allocating one shot at a time for this weapon.
            /*
            if (this.fireOrders.length > 0) {
                if (this.fireOrders.length >= this.guns) {
                    // All guns already fired → retarget one gun by removing oldest fireorder.
                    this.fireOrders.splice(0, 1);
                }
            } 
            */

            if (this.firingMode == 2 && this.fireOrders.length > 1) return;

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
            if (this.firingMode == 2 && this.fireOrders.length > 1) return true;
            return false;
        }
    }
    legacyPrototype(TelekineticCutter, ['constructor', 'initializationUpdate', 'doMultipleFireOrders', 'checkFinished']);

    class MinorThoughtPulsar extends Particle {
        declare dmgBoost5: number;
        declare hitBoost5: number;
        declare shotBoost: number;
        declare static THRUST_PER_STEP: number;
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
            //Free thrust allocation (replaces the old firing-mode presets). Each unit below costs
            //THRUST_PER_STEP (3) of spare movement thrust:
            //  hitBoost5 : the % bonus shown in the menu, in multiples of 5. Each +5 = one 3-thrust
            //              step = +2 OB (~+10% to hit) applied server-side. So OB steps = hitBoost5 / 5.
            //  shotBoost : extra shots, +1 per step.
            //  dmgBoost5 : extra damage, in multiples of 5. Each +5 = one 3-thrust step = +5 damage.
            //These are set by the React menu (MinorThoughtPulsarMenu) and encoded into fireOrder.notes
            //as "MTP|<hitBoost5>|<shotBoost>|<dmgBoost5>" so the server can read them (see getBoostNotes).
            if (typeof this.hitBoost5 === 'undefined') this.hitBoost5 = 0;
            if (typeof this.shotBoost === 'undefined') this.shotBoost = 0;
            if (typeof this.dmgBoost5 === 'undefined') this.dmgBoost5 = 0;

            //A gamedata poll rebuilds this weapon object from JSON, resetting the fields above to 0.
            //But a fire order already declared this turn survives (in this.fireOrders) with its notes
            //payload intact, so restore the allocation from it — keeps the React menu in sync with the
            //committed order after every poll.
            this.restoreBoostsFromOrder();
        }

        //Parse "MTP|<hit5>|<shots>|<dmg5>" from this turn's normal order (if any) back into the fields.
        restoreBoostsFromOrder() {
            for (const fo of valuesOf(this.fireOrders)) {
                if (fo.weaponid != this.id || fo.turn != window.gamedata.turn || fo.type != 'normal') continue;
                if (!fo.notes || fo.notes.indexOf('MTP') !== 0) continue;
                let segs = fo.notes.split('|');
                this.hitBoost5 = parseInt(segs[1], 10) || 0;
                this.shotBoost = parseInt(segs[2], 10) || 0;
                this.dmgBoost5 = parseInt(segs[3], 10) || 0;
                return;
            }
        }

        //Total spare-thrust steps this weapon is currently trying to spend (one step per +1 shot,
        //per +5 damage, and per +5 hit-shown). Used by the menu + client display to enforce the budget.
        getAllocatedSteps() {
            return (this.hitBoost5 / 5) + this.shotBoost + (this.dmgBoost5 / 5);
        }

        //Spare thrust available for boosts = remaining engine thrust after movement (== server getSpareThrust).
        getSpareThrust(shooter: Ship) {
            return window.shipManager.movement.getRemainingEngineThrust(shooter);
        }

        //Max whole steps the spare thrust can pay for (floor(spare / 3)). Matches server noOfBoosts.
        getMaxSteps(shooter: Ship) {
            return Math.floor(this.getSpareThrust(shooter) / MinorThoughtPulsar.THRUST_PER_STEP);
        }

        /* Encode the current allocation into the fire order's notes as "MTP|<hit5>|<shots>|<dmg5>",
         * mirroring the Gravitic Augmenter "GA|dir|amt" pattern. The server (beforeFiringOrderResolution)
         * parses this before calculateHitBase overwrites the field. */
        getBoostNotes() {
            return "MTP|" + (this.hitBoost5 | 0) + "|" + (this.shotBoost | 0) + "|" + (this.dmgBoost5 | 0);
        }

        /* Keep any already-declared normal order's notes in sync after the menu changes the allocation. */
        updateBoostNotes() {
            for (const fo of valuesOf(this.fireOrders)) {
                if (fo.weaponid == this.id && fo.turn == window.gamedata.turn && fo.type == 'normal') {
                    fo.notes = this.getBoostNotes();
                }
            }
        }

        /* Stamp the allocation onto the order at creation time (weaponManager targetShip hook). */
        override onFireOrderCreated(fire: FireOrder) {
            if (fire) fire.notes = this.getBoostNotes();
            return fire;
        }

        //Displayed hit-chance modifier so the menu/target preview matches what the server rolls.
        //Each +5 in the menu = +2 OB. (Server: fireControl += (hitBoost5 / 5) * 2.)
        override calculateSpecialHitChanceMod(shooter: Ship, target: Ship, calledid?: number) {
            let obSteps = (this.hitBoost5 | 0) / 5;
            return obSteps * 2;
        }

        /* --- Info-panel display adjustments (SystemInfo.js calls these so it doesn't need to know about
         *     this weapon's internals). The weapon's server-cached data[] strings hold only the BASE
         *     values, so we fold the player's live thrust allocation into what the tooltip shows. --- */

        //Adjust the shown Offensive Bonus (the flight's OB * 5). Each hit step (+5 in the menu) adds +2 OB,
        //and the panel shows OB * 5, so +5 stored => +10 shown. Returns the adjusted OB-percent number.
        adjustOffensiveBonusDisplay(baseObPercent: number) {
            return baseObPercent + (this.hitBoost5 | 0) * 2;
        }

        //Adjust a data[] value for the tooltip so it shows the effective (allocated) figure directly.
        //Damage boosts a SINGLE shot by +5 each and is NOT cumulative, so we can't just shift the whole
        //range — instead we summarise how many shots are boosted, e.g. "6-11 (2 shots at 11-16)". The
        //number of boosted shots is capped at the shots fired (base guns + extra shots). "Number of guns"
        //becomes the total shots fired this turn. Other keys / no allocation return the base untouched.
        adjustDataValueDisplay(key: string, baseValue: unknown) {
            if (key === 'Damage' && (this.dmgBoost5 | 0) > 0) {
                let parts = String(baseValue).split('-');
                let lo = parseInt(parts[0]!, 10);
                let hi = parseInt(parts.length > 1 ? parts[1]! : parts[0]!, 10);
                if (isNaN(lo)) return baseValue; //non-numeric (e.g. "Special") - leave alone
                if (isNaN(hi)) hi = lo;

                let totalShots = (this.guns | 0) + (this.shotBoost | 0);
                let boostedShots = Math.min((this.dmgBoost5 | 0) / 5, totalShots);
                if (boostedShots <= 0) return baseValue;

                let boostedRange = (lo + 5) + '-' + (hi + 5);
                let shotWord = (boostedShots === 1) ? 'shot' : 'shots';
                return baseValue + ' (' + boostedShots + ' ' + shotWord + ' at ' + boostedRange + ')';
            }
            if (key === 'Number of guns' && (this.shotBoost | 0) > 0) {
                return (this.guns | 0) + (this.shotBoost | 0);
            }
            return baseValue;
        }
    }
    legacyPrototype(MinorThoughtPulsar, ['constructor', 'restoreBoostsFromOrder', 'getAllocatedSteps', 'getSpareThrust', 'getMaxSteps', 'getBoostNotes', 'updateBoostNotes', 'onFireOrderCreated', 'calculateSpecialHitChanceMod', 'adjustOffensiveBonusDisplay', 'adjustDataValueDisplay']);

    //Each allocation step costs this much spare thrust and buys +1 shot, +5 damage, OR +2 OB.
    MinorThoughtPulsar.THRUST_PER_STEP = 3;

    /* --- OLD firing-mode preset logic (replaced by free thrust allocation, kept for reference) ---
    MinorThoughtPulsar.prototype.calculateSpecialHitChanceMod = function (shooter, target, calledid) {
        var mod = 0;
        var thrust = shipManager.movement.getRemainingEngineThrust(shooter);
        var boostLevel = Math.floor(thrust / 3);

        switch (this.firingMode) {

            case 1:
                if (boostLevel < 3) { //All put into extra shots, not hit chance mod.
                    return 0;
                } else {
                    boostLevel = boostLevel - 2; //Deduct first two shots.
                    mod += boostLevel * 2;
                }
                break;

            case 2:
                if (boostLevel < 3) { //All put into extra damage, not hit chance mod.
                    return 0;
                } else {
                    boostLevel = boostLevel - 2; //Deduct first two boosts.
                    mod += boostLevel * 2;
                }
                break;

            case 3:
                mod += boostLevel * 2; //All dumped into hit chance.
                break;

            case 4:
                if (boostLevel < 5) { //All put into extra damage, not hit chance mod.
                    return 0;
                } else {
                    boostLevel = boostLevel - 4; //Deduct first four boosts.
                    mod += boostLevel * 2;
                }
                break;

            case 5:
                //Never boosts hit chance.
                break;

        }

        return mod;
    };
    --- end OLD firing-mode preset logic --- */

    class AdvParticleBlastGun extends Particle {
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

        override doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem): FireOrder[] | FireOrder | undefined {

            let shotsOnTarget = 1; //we're only ever allocating one shot at a time for this weapon.

            if (this.firingMode == 2 && this.fireOrders.length >= this.guns) return; //one split shot per gun (guns is reduced by GunLost crits).

            let fireOrdersArray = []; // Store multiple fire orders

            for (let s = 0; s < shotsOnTarget; s++) {
                let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
                let calledid = -1;

                if (system) {
                    //check if weapon is eligible for called shot!
                    if (!legacyBareGlobal('weaponManager').canWeaponCall(this)) continue;

                    // When the system is a subsystem, make all damage go through
                    // the parent.
                    while (system.parentId > 0) {
                        system = window.shipManager.systems.getSystem(target, system.parentId) as ShipSystem; // ts-client-fixes: the called system is the target's (legacy read an undeclared `ship`, as weaponManager names the target) // TYPE-ODDITY: assumes the parent system exists
                    }

                    calledid = system.id;
                }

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
            if (this.firingMode == 2 && this.fireOrders.length >= this.guns) return true; //one split shot per gun (guns is reduced by GunLost crits).
            return false;
        }
    }
    legacyPrototype(AdvParticleBlastGun, ['constructor', 'initializationUpdate', 'doMultipleFireOrders', 'checkFinished']);

    class SolarBlaster extends Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SolarBlaster, ['constructor']);

    return { Particle, TwinArray, QuadArray, HeavyArray, HeavyParticleBeam, StdParticleBeam, QuadParticleBeam, AdvParticleBeam, PairedParticleGun, GuardianArray, ParticleCannon, ParticleBlaster, ParticleBlasterFtr, HvyParticleCannon, LightParticleCannon, ParticleCutter, SolarCannon, LightParticleBlaster, LightParticleBeam, LightParticleBeamShip, ParticleRepeater, RepeaterGun, HeavyBolter, MediumBolter, LightBolter, SentinelPointDefense, ParticleProjector, EMWaveDisruptor, BAInterceptorMkI, BAInterceptorPrototype, ParticleHammer, HvyParticleProjector, LightParticleProjector, PentagonArray, ParticleAccelerator, LightParticleAccelerator, LightParticleBolt, UnreliableTwinArray, BoltAccelerator, TelekineticCutter, MinorThoughtPulsar, AdvParticleBlastGun, SolarBlaster };
}
