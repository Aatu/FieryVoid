// Port of client/model/weapon/particle.js (particle weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
import { legacyBareGlobal } from '../../legacyCompat';
import type { ShipSystem } from '../shipSystem';
import type { FireOrder } from '../../types/entries';
import { valuesOf } from '../accessors';
import type { Ship } from '../ship';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createParticleClasses(target: Window): Record<string, Any> {

    const Particle: Any = function Particle(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    Particle.prototype = Object.create(target.Weapon.prototype);
    Particle.prototype.constructor = Particle;

    const TwinArray: Any = function TwinArray(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    TwinArray.prototype = Object.create(Particle.prototype);
    TwinArray.prototype.constructor = TwinArray;

    TwinArray.prototype.initializationUpdate = function () {
        if (this.firingMode == 2) {
            this.data["Shots Remaining"] = this.guns - this.fireOrders.length;
        } else {
            delete this.data["Shots Remaining"];
        }

        if (this.startArcArray.length > 0) { //More than one arc e.g. Battlecruiser
            this.data["Arc"] = this.startArcArray[0] + "..." + this.endArcArray[0] + ", " + this.startArcArray[1] + "..." + this.endArcArray[1];
        }

        return this;
    };

    TwinArray.prototype.doMultipleFireOrders = function (shooter: Ship, target: Ship, system: ShipSystem) {

        let shotsOnTarget = 1; //we're only ever allocating one shot at a time for this weapon.

        if (this.firingMode == 2 && this.fireOrders.length >= this.guns) return; //one split shot per gun (guns is reduced by GunLost crits).

        let fireOrdersArray = []; // Store multiple fire orders

        for (let s = 0; s < shotsOnTarget; s++) {
            let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
            let calledid = -1;

            if (system) {
                //check if weapon is eligible for called shot!
                if (!(legacyBareGlobal('weaponManager') as Any).canWeaponCall(legacyBareGlobal('weapon'))) continue;

                // When the system is a subsystem, make all damage go through
                // the parent.
                while (system.parentId > 0) {
                    system = window.shipManager.systems.getSystem(legacyBareGlobal('ship'), system.parentId);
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

        return fireOrdersArray; // Return all fire orders
    };

    TwinArray.prototype.checkFinished = function () {
        if (this.firingMode == 2 && this.fireOrders.length >= this.guns) return true; //one split shot per gun (guns is reduced by GunLost crits).
        return false;
    };

    const QuadArray: Any = function QuadArray(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    QuadArray.prototype = Object.create(Particle.prototype);
    QuadArray.prototype.constructor = QuadArray;

    QuadArray.prototype.initializationUpdate = function () {
        if (this.firingMode == 5) {
            this.data["Shots Remaining"] = this.guns - this.fireOrders.length;
        } else {
            delete this.data["Shots Remaining"];
        }
        return this;
    };

    QuadArray.prototype.doMultipleFireOrders = function (shooter: Ship, target: Ship, system: ShipSystem) {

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
                if (!(legacyBareGlobal('weaponManager') as Any).canWeaponCall(legacyBareGlobal('weapon'))) continue;

                // When the system is a subsystem, make all damage go through
                // the parent.
                while (system.parentId > 0) {
                    system = window.shipManager.systems.getSystem(legacyBareGlobal('ship'), system.parentId);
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

        return fireOrdersArray; // Return all fire orders
    };

    QuadArray.prototype.checkFinished = function () {
        if (this.firingMode == 5 && this.fireOrders.length >= this.guns) return true; //one split shot per gun (guns is reduced by GunLost crits).
        return false;
    };

    const HeavyArray: Any = function HeavyArray(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    HeavyArray.prototype = Object.create(Particle.prototype);
    HeavyArray.prototype.constructor = HeavyArray;

    HeavyArray.prototype.initializationUpdate = function () {
        if (this.firingMode == 2) {
            this.data["Shots Remaining"] = this.guns - this.fireOrders.length;
        } else {
            delete this.data["Shots Remaining"];
        }
        return this;
    };

    HeavyArray.prototype.doMultipleFireOrders = function (shooter: Ship, target: Ship, system: ShipSystem) {

        let shotsOnTarget = 1; //we're only ever allocating one shot at a time for this weapon.

        if (this.firingMode == 2 && this.fireOrders.length >= this.guns) return;

        let fireOrdersArray = []; // Store multiple fire orders

        for (let s = 0; s < shotsOnTarget; s++) {
            let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
            let calledid = -1;

            if (system) {
                //check if weapon is eligible for called shot!
                if (!(legacyBareGlobal('weaponManager') as Any).canWeaponCall(legacyBareGlobal('weapon'))) continue;

                // When the system is a subsystem, make all damage go through
                // the parent.
                while (system.parentId > 0) {
                    system = window.shipManager.systems.getSystem(legacyBareGlobal('ship'), system.parentId);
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

        return fireOrdersArray; // Return all fire orders
    };

    HeavyArray.prototype.checkFinished = function () {
        if (this.firingMode == 2 && this.fireOrders.length >= this.guns) return true;
        return false;
    };

    const HeavyParticleBeam: Any = function HeavyParticleBeam(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    HeavyParticleBeam.prototype = Object.create(Particle.prototype);
    HeavyParticleBeam.prototype.constructor = HeavyParticleBeam;

    const StdParticleBeam: Any = function StdParticleBeam(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    StdParticleBeam.prototype = Object.create(Particle.prototype);
    StdParticleBeam.prototype.constructor = StdParticleBeam;

    const QuadParticleBeam: Any = function QuadParticleBeam(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    QuadParticleBeam.prototype = Object.create(Particle.prototype);
    QuadParticleBeam.prototype.constructor = QuadParticleBeam;

    QuadParticleBeam.prototype.initializationUpdate = function () {
        if (this.firingMode == 2) {
            this.data["Shots Remaining"] = this.guns - this.fireOrders.length;
        } else {
            delete this.data["Shots Remaining"];
        }
        return this;
    };

    QuadParticleBeam.prototype.doMultipleFireOrders = function (shooter: Ship, target: Ship, system: ShipSystem) {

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
                if (!(legacyBareGlobal('weaponManager') as Any).canWeaponCall(legacyBareGlobal('weapon'))) continue;

                // When the system is a subsystem, make all damage go through
                // the parent.
                while (system.parentId > 0) {
                    system = window.shipManager.systems.getSystem(legacyBareGlobal('ship'), system.parentId);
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

        return fireOrdersArray; // Return all fire orders
    };

    QuadParticleBeam.prototype.checkFinished = function () {
        if (this.firingMode == 2 && this.fireOrders.length > 3) return true;
        return false;
    };

    const AdvParticleBeam: Any = function AdvParticleBeam(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    AdvParticleBeam.prototype = Object.create(Particle.prototype);
    AdvParticleBeam.prototype.constructor = AdvParticleBeam;

    const PairedParticleGun: Any = function PairedParticleGun(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    PairedParticleGun.prototype = Object.create(Particle.prototype);
    PairedParticleGun.prototype.constructor = PairedParticleGun;

    const GuardianArray: Any = function GuardianArray(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    GuardianArray.prototype = Object.create(Particle.prototype);
    GuardianArray.prototype.constructor = GuardianArray;

    const ParticleCannon: Any = function ParticleCannon(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    ParticleCannon.prototype = Object.create(Particle.prototype);
    ParticleCannon.prototype.constructor = ParticleCannon;

    const ParticleBlaster: Any = function ParticleBlaster(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    ParticleBlaster.prototype = Object.create(Particle.prototype);
    ParticleBlaster.prototype.constructor = ParticleBlaster;

    const ParticleBlasterFtr: Any = function ParticleBlasterFtr(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    ParticleBlasterFtr.prototype = Object.create(Particle.prototype);
    ParticleBlasterFtr.prototype.constructor = ParticleBlasterFtr;

    const HvyParticleCannon: Any = function HvyParticleCannon(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    HvyParticleCannon.prototype = Object.create(Particle.prototype);
    HvyParticleCannon.prototype.constructor = HvyParticleCannon;

    const LightParticleCannon: Any = function LightParticleCannon(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    LightParticleCannon.prototype = Object.create(Particle.prototype);
    LightParticleCannon.prototype.constructor = LightParticleCannon;

    const ParticleCutter: Any = function ParticleCutter(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    ParticleCutter.prototype = Object.create(Particle.prototype);
    ParticleCutter.prototype.constructor = ParticleCutter;

    ParticleCutter.prototype.initializationUpdate = function () {
        let ship = this.ship;
        if (window.gamedata.gamephase !== -2 && window.shipManager.power.isOverloading(ship, this) && Object.keys(this.sustainedTarget).length > 0) {
            const targetId = Object.keys(this.sustainedTarget)[0];
            const target = window.gamedata.getShip(targetId);
            this.data["Current Target"] = target.name;
        } else {
            delete this.data["Current Target"];
        }

        return this;
    };

    const SolarCannon: Any = function SolarCannon(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    SolarCannon.prototype = Object.create(Particle.prototype);
    SolarCannon.prototype.constructor = SolarCannon;

    const LightParticleBlaster: Any = function LightParticleBlaster(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    LightParticleBlaster.prototype = Object.create(Particle.prototype);
    LightParticleBlaster.prototype.constructor = LightParticleBlaster;

    const LightParticleBeam: Any = function LightParticleBeam(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    LightParticleBeam.prototype = Object.create(Particle.prototype);
    LightParticleBeam.prototype.constructor = LightParticleBeam;

    const LightParticleBeamShip: Any = function LightParticleBeamShip(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    LightParticleBeamShip.prototype = Object.create(Particle.prototype);
    LightParticleBeamShip.prototype.constructor = LightParticleBeamShip;


    const ParticleRepeater: Any = function ParticleRepeater(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    ParticleRepeater.prototype = Object.create(Particle.prototype);
    ParticleRepeater.prototype.constructor = ParticleRepeater;

    ParticleRepeater.prototype.initBoostableInfo = function () {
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
    };

    ParticleRepeater.prototype.initializationUpdate = function () {

        if (window.gamedata.gamephase == 3) {
            this.data["Shots Remaining"] = (this.data["Number of shots"] - this.getShotsFired());
        } else {
            delete this.data["Shots Remaining"];
        }

        if (this.canSplitShots && this.fireOrders.length > 0) {
            if (!(legacyBareGlobal('weaponManager') as Any).isSelectedWeapon(this)) {
                (legacyBareGlobal('webglScene') as Any).customEvent("RemoveTargetedHexagonInArc", { target: this.target, system: this });
            } else if ((legacyBareGlobal('weaponManager') as Any).isSelectedWeapon(this) && this.target) {
                (legacyBareGlobal('webglScene') as Any).customEvent("RemoveTargetedHexagonInArc", { target: this.target, system: this });
                let initialShot = this.fireOrders[0];
                let initialTarget = window.gamedata.getShip(initialShot.targetid);
                this.target = initialTarget;
                (legacyBareGlobal('webglScene') as Any).customEvent("ShowTargetedHexagonInArc", { shooter: this.ship, target: this.target, system: this, size: 1, color: 'orange', opacity: 0.15 });
            }
        } else { //No fireorders/can't split
            if (this.target) {
                (legacyBareGlobal('webglScene') as Any).customEvent("RemoveTargetedHexagonInArc", { target: this.target, system: this });
            }
        }

        return this;
    };

    ParticleRepeater.prototype.doMultipleFireOrders = function (shooter: Ship, target: Ship, system: ShipSystem) {

        let shotsOnTarget = 1; //we're only ever allocating one shot at a time for this weapon.
        let hitmod = 5;
        if (this.fireOrders.length > 0) { //An initial shot has been made.
            if (this.getShotsFired() >= this.data["Number of shots"]) return; //But no point looking further if no more shots.
            let initialShot = this.fireOrders[0];
            let initialTarget = window.gamedata.getShip(initialShot.targetid);
            //var intialTargetPos = shipManager.getShipPosition(initialTarget);
            let distance: Any = window.mathlib.getDistanceBetweenShipsInHex(initialTarget, target).toFixed(2);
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
                if (!(legacyBareGlobal('weaponManager') as Any).canWeaponCall(legacyBareGlobal('weapon'))) continue;

                // When the system is a subsystem, make all damage go through
                // the parent.
                while (system.parentId > 0) {
                    system = window.shipManager.systems.getSystem(legacyBareGlobal('ship'), system.parentId);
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

        return fireOrdersArray; // Return all fire orders
    };

    ParticleRepeater.prototype.calculateSpecialHitChanceMod = function (shooter: Ship, target: Ship, calledid: Any) {
        let mod = 0;
        let currentShot = this.fireOrders.length + 1;

        if (currentShot == 1) return 0;
        if (currentShot == 2) return -1;

        mod -= 1 + 2 * (currentShot - 2);
        return mod;
    };

    ParticleRepeater.prototype.recalculateFireOrders = function (shooter: Ship, fireOrderNo: Any) {

        for (let i = 0; i < this.fireOrders.length; i++) {
            const fireOrder = this.fireOrders[i];

            // Ensure we only include fireOrders for the current turn and weapon, and only fireORders AFTER the one we are currently removing.
            if (fireOrder.weaponid === this.id && fireOrder.turn === window.gamedata.turn && i > fireOrderNo) {
                fireOrder.chance += fireOrder.hitmod;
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
            let initialShot = this.fireOrders[newAnchorIndex];
            let initialTarget = window.gamedata.getShip(initialShot.targetid);

            if (fireOrderNo === 0) {
                if (this.target) {
                    (legacyBareGlobal('webglScene') as Any).customEvent("RemoveTargetedHexagonInArc", { target: this.target, system: this });
                }
                this.target = initialTarget;
                //Ensure the new target sprite is shown immediately
                (legacyBareGlobal('webglScene') as Any).customEvent("ShowTargetedHexagonInArc", { shooter: shooter, target: this.target, system: this, size: 1, color: 'orange', opacity: 0.2 });
            }

            //Validate all other shots against the new anchor
            //Iterate backwards to safely splice
            for (let i = this.fireOrders.length - 1; i >= 0; i--) {
                if (i === fireOrderNo) continue; //Skip the one being removed by weaponManager
                if (i === newAnchorIndex) continue; //Skip the new anchor

                let fireOrder = this.fireOrders[i];
                //Ensure it's this weapon's order
                if (fireOrder.weaponid !== this.id || fireOrder.turn !== window.gamedata.turn) continue;

                let checkTarget = window.gamedata.getShip(fireOrder.targetid);
                let distance: Any = window.mathlib.getDistanceBetweenShipsInHex(initialTarget, checkTarget).toFixed(2);

                if (distance > 1) {
                    this.fireOrders.splice(i, 1);
                    //Notify UI of removal
                    (legacyBareGlobal('webglScene') as Any).customEvent('SplitOrderRemoved', { shooter: shooter, target: checkTarget });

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
    };

    ParticleRepeater.prototype.checkFinished = function () {
        if (this.getShotsFired() == this.data["Number of shots"]) {
            (legacyBareGlobal('webglScene') as Any).customEvent("RemoveTargetedHexagonInArc", { target: this.target, system: this });
            return true;
        }
        return false;
    };

    ParticleRepeater.prototype.getShotsFired = function () {
        let shots = 0;
        for (const order of valuesOf(this.fireOrders)) {
            shots += order.shots;
        }

        return shots;
    };


    const RepeaterGun: Any = function RepeaterGun(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    RepeaterGun.prototype = Object.create(Particle.prototype);
    RepeaterGun.prototype.constructor = RepeaterGun;
    RepeaterGun.prototype.initBoostableInfo = function () {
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
    };

    const HeavyBolter: Any = function HeavyBolter(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    HeavyBolter.prototype = Object.create(Particle.prototype);
    HeavyBolter.prototype.constructor = HeavyBolter;

    const MediumBolter: Any = function MediumBolter(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    MediumBolter.prototype = Object.create(Particle.prototype);
    MediumBolter.prototype.constructor = MediumBolter;

    const LightBolter: Any = function LightBolter(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    LightBolter.prototype = Object.create(Particle.prototype);
    LightBolter.prototype.constructor = LightBolter;

    const SentinelPointDefense: Any = function SentinelPointDefense(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    SentinelPointDefense.prototype = Object.create(Particle.prototype);
    SentinelPointDefense.prototype.constructor = SentinelPointDefense;

    const ParticleProjector: Any = function ParticleProjector(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    ParticleProjector.prototype = Object.create(Particle.prototype);
    ParticleProjector.prototype.constructor = ParticleProjector;

    const EMWaveDisruptor: Any = function EMWaveDisruptor(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    EMWaveDisruptor.prototype = Object.create(Particle.prototype);
    EMWaveDisruptor.prototype.constructor = EMWaveDisruptor;

    EMWaveDisruptor.prototype.initBoostableInfo = function () {
        // Needed because it can chance during initial phase
        // because of adding extra power.
        //in this case: increase number of "guns" (that is, separate shots)

        let count = window.shipManager.power.getBoost(this);

        this.data["Number of guns"] = count + 2;
        this.guns = count + 2;

        return this;
    };

    const BAInterceptorMkI: Any = function BAInterceptorMkI(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    BAInterceptorMkI.prototype = Object.create(Particle.prototype);
    BAInterceptorMkI.prototype.constructor = BAInterceptorMkI;

    const BAInterceptorPrototype: Any = function BAInterceptorPrototype(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    BAInterceptorPrototype.prototype = Object.create(Particle.prototype);
    BAInterceptorPrototype.prototype.constructor = BAInterceptorPrototype;

    const ParticleHammer: Any = function ParticleHammer(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    ParticleHammer.prototype = Object.create(Particle.prototype);
    ParticleHammer.prototype.constructor = ParticleHammer;

    const HvyParticleProjector: Any = function HvyParticleProjector(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    HvyParticleProjector.prototype = Object.create(Particle.prototype);
    HvyParticleProjector.prototype.constructor = HvyParticleProjector;

    const LightParticleProjector: Any = function LightParticleProjector(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    LightParticleProjector.prototype = Object.create(Particle.prototype);
    LightParticleProjector.prototype.constructor = LightParticleProjector;

    const PentagonArray: Any = function PentagonArray(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    PentagonArray.prototype = Object.create(target.Weapon.prototype);
    PentagonArray.prototype.constructor = PentagonArray;


    const ParticleAccelerator: Any = function ParticleAccelerator(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    ParticleAccelerator.prototype = Object.create(target.Weapon.prototype);
    ParticleAccelerator.prototype.constructor = ParticleAccelerator;


    const LightParticleAccelerator: Any = function LightParticleAccelerator(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    LightParticleAccelerator.prototype = Object.create(target.Weapon.prototype);
    LightParticleAccelerator.prototype.constructor = LightParticleAccelerator;


    const LightParticleBolt: Any = function LightParticleBolt(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    LightParticleBolt.prototype = Object.create(target.Weapon.prototype);
    LightParticleBolt.prototype.constructor = LightParticleBolt;


    const UnreliableTwinArray: Any = function UnreliableTwinArray(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    UnreliableTwinArray.prototype = Object.create(Particle.prototype);
    UnreliableTwinArray.prototype.constructor = UnreliableTwinArray;

    const BoltAccelerator: Any = function BoltAccelerator(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    BoltAccelerator.prototype = Object.create(Particle.prototype);
    BoltAccelerator.prototype.constructor = BoltAccelerator;

    const TelekineticCutter: Any = function TelekineticCutter(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    TelekineticCutter.prototype = Object.create(Particle.prototype);
    TelekineticCutter.prototype.constructor = TelekineticCutter;

    TelekineticCutter.prototype.initializationUpdate = function () {
        if (this.firingMode == 2) {
            this.data["Shots Remaining"] = this.guns - this.fireOrders.length;
        } else {
            delete this.data["Shots Remaining"];
        }
        return this;
    };

    TelekineticCutter.prototype.doMultipleFireOrders = function (shooter: Ship, target: Ship, system: ShipSystem) {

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

        return fireOrdersArray; // Return all fire orders
    };

    TelekineticCutter.prototype.checkFinished = function () {
        if (this.firingMode == 2 && this.fireOrders.length > 1) return true;
        return false;
    };

    const MinorThoughtPulsar: Any = function MinorThoughtPulsar(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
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
    };
    MinorThoughtPulsar.prototype = Object.create(Particle.prototype);
    MinorThoughtPulsar.prototype.constructor = MinorThoughtPulsar;

    //Each allocation step costs this much spare thrust and buys +1 shot, +5 damage, OR +2 OB.
    MinorThoughtPulsar.THRUST_PER_STEP = 3;

    //Parse "MTP|<hit5>|<shots>|<dmg5>" from this turn's normal order (if any) back into the fields.
    MinorThoughtPulsar.prototype.restoreBoostsFromOrder = function () {
        for (const fo of valuesOf(this.fireOrders)) {
            if (fo.weaponid != this.id || fo.turn != window.gamedata.turn || fo.type != 'normal') continue;
            if (!fo.notes || fo.notes.indexOf('MTP') !== 0) continue;
            let segs = fo.notes.split('|');
            this.hitBoost5 = parseInt(segs[1], 10) || 0;
            this.shotBoost = parseInt(segs[2], 10) || 0;
            this.dmgBoost5 = parseInt(segs[3], 10) || 0;
            return;
        }
    };

    //Total spare-thrust steps this weapon is currently trying to spend (one step per +1 shot,
    //per +5 damage, and per +5 hit-shown). Used by the menu + client display to enforce the budget.
    MinorThoughtPulsar.prototype.getAllocatedSteps = function () {
        return (this.hitBoost5 / 5) + this.shotBoost + (this.dmgBoost5 / 5);
    };

    //Spare thrust available for boosts = remaining engine thrust after movement (== server getSpareThrust).
    MinorThoughtPulsar.prototype.getSpareThrust = function (shooter: Ship) {
        return window.shipManager.movement.getRemainingEngineThrust(shooter);
    };

    //Max whole steps the spare thrust can pay for (floor(spare / 3)). Matches server noOfBoosts.
    MinorThoughtPulsar.prototype.getMaxSteps = function (shooter: Ship) {
        return Math.floor(this.getSpareThrust(shooter) / MinorThoughtPulsar.THRUST_PER_STEP);
    };

    /* Encode the current allocation into the fire order's notes as "MTP|<hit5>|<shots>|<dmg5>",
     * mirroring the Gravitic Augmenter "GA|dir|amt" pattern. The server (beforeFiringOrderResolution)
     * parses this before calculateHitBase overwrites the field. */
    MinorThoughtPulsar.prototype.getBoostNotes = function () {
        return "MTP|" + (this.hitBoost5 | 0) + "|" + (this.shotBoost | 0) + "|" + (this.dmgBoost5 | 0);
    };

    /* Keep any already-declared normal order's notes in sync after the menu changes the allocation. */
    MinorThoughtPulsar.prototype.updateBoostNotes = function () {
        for (const fo of valuesOf(this.fireOrders)) {
            if (fo.weaponid == this.id && fo.turn == window.gamedata.turn && fo.type == 'normal') {
                fo.notes = this.getBoostNotes();
            }
        }
    };

    /* Stamp the allocation onto the order at creation time (weaponManager targetShip hook). */
    MinorThoughtPulsar.prototype.onFireOrderCreated = function (fire: FireOrder) {
        if (fire) fire.notes = this.getBoostNotes();
        return fire;
    };

    //Displayed hit-chance modifier so the menu/target preview matches what the server rolls.
    //Each +5 in the menu = +2 OB. (Server: fireControl += (hitBoost5 / 5) * 2.)
    MinorThoughtPulsar.prototype.calculateSpecialHitChanceMod = function (shooter: Ship, target: Ship, calledid: Any) {
        let obSteps = (this.hitBoost5 | 0) / 5;
        return obSteps * 2;
    };

    /* --- Info-panel display adjustments (SystemInfo.js calls these so it doesn't need to know about
     *     this weapon's internals). The weapon's server-cached data[] strings hold only the BASE
     *     values, so we fold the player's live thrust allocation into what the tooltip shows. --- */

    //Adjust the shown Offensive Bonus (the flight's OB * 5). Each hit step (+5 in the menu) adds +2 OB,
    //and the panel shows OB * 5, so +5 stored => +10 shown. Returns the adjusted OB-percent number.
    MinorThoughtPulsar.prototype.adjustOffensiveBonusDisplay = function (baseObPercent: Any) {
        return baseObPercent + (this.hitBoost5 | 0) * 2;
    };

    //Adjust a data[] value for the tooltip so it shows the effective (allocated) figure directly.
    //Damage boosts a SINGLE shot by +5 each and is NOT cumulative, so we can't just shift the whole
    //range — instead we summarise how many shots are boosted, e.g. "6-11 (2 shots at 11-16)". The
    //number of boosted shots is capped at the shots fired (base guns + extra shots). "Number of guns"
    //becomes the total shots fired this turn. Other keys / no allocation return the base untouched.
    MinorThoughtPulsar.prototype.adjustDataValueDisplay = function (key: Any, baseValue: Any) {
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
    };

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

    const AdvParticleBlastGun: Any = function AdvParticleBlastGun(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    AdvParticleBlastGun.prototype = Object.create(Particle.prototype);
    AdvParticleBlastGun.prototype.constructor = AdvParticleBlastGun;

    AdvParticleBlastGun.prototype.initializationUpdate = function () {
        if (this.firingMode == 2) {
            this.data["Shots Remaining"] = this.guns - this.fireOrders.length;
        } else {
            delete this.data["Shots Remaining"];
        }

        return this;
    };

    AdvParticleBlastGun.prototype.doMultipleFireOrders = function (shooter: Ship, target: Ship, system: ShipSystem) {

        let shotsOnTarget = 1; //we're only ever allocating one shot at a time for this weapon.

        if (this.firingMode == 2 && this.fireOrders.length >= this.guns) return; //one split shot per gun (guns is reduced by GunLost crits).

        let fireOrdersArray = []; // Store multiple fire orders

        for (let s = 0; s < shotsOnTarget; s++) {
            let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
            let calledid = -1;

            if (system) {
                //check if weapon is eligible for called shot!
                if (!(legacyBareGlobal('weaponManager') as Any).canWeaponCall(legacyBareGlobal('weapon'))) continue;

                // When the system is a subsystem, make all damage go through
                // the parent.
                while (system.parentId > 0) {
                    system = window.shipManager.systems.getSystem(legacyBareGlobal('ship'), system.parentId);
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

        return fireOrdersArray; // Return all fire orders
    };

    AdvParticleBlastGun.prototype.checkFinished = function () {
        if (this.firingMode == 2 && this.fireOrders.length >= this.guns) return true; //one split shot per gun (guns is reduced by GunLost crits).
        return false;
    };

    const SolarBlaster: Any = function SolarBlaster(this: Any, json: Any, ship: Ship) {
        Particle.call(this, json, ship);
    };
    SolarBlaster.prototype = Object.create(Particle.prototype);
    SolarBlaster.prototype.constructor = SolarBlaster;

    return { Particle, TwinArray, QuadArray, HeavyArray, HeavyParticleBeam, StdParticleBeam, QuadParticleBeam, AdvParticleBeam, PairedParticleGun, GuardianArray, ParticleCannon, ParticleBlaster, ParticleBlasterFtr, HvyParticleCannon, LightParticleCannon, ParticleCutter, SolarCannon, LightParticleBlaster, LightParticleBeam, LightParticleBeamShip, ParticleRepeater, RepeaterGun, HeavyBolter, MediumBolter, LightBolter, SentinelPointDefense, ParticleProjector, EMWaveDisruptor, BAInterceptorMkI, BAInterceptorPrototype, ParticleHammer, HvyParticleProjector, LightParticleProjector, PentagonArray, ParticleAccelerator, LightParticleAccelerator, LightParticleBolt, UnreliableTwinArray, BoltAccelerator, TelekineticCutter, MinorThoughtPulsar, AdvParticleBlastGun, SolarBlaster };
}
