// Port of client/model/weapon/pulse.js (pulse weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Then made ES classes by scripts/ts-port/classify.py (classes pilot B, 2026-12-02): constructors
// in the classes, methods kept enumerable in legacy order (legacyPrototype), statics assigned after the class (field
// rules: `declare` only, no initialisers). Pulse and PairedLightBoltCannon followed in classes batch 13; legacy
// PairedLightBoltCannon calls Pulse but inherits Particle, so the class extends Particle (both constructors only call
// Weapon; tests/client/classParents.test.ts). Base classes are read from the loader target while
// loading, other client globals from window at call time, same-file classes as local bindings. `super()` calls
// target.Weapon where the old body called window.Weapon (the same object on the page).
import type { WeaponData } from '../../types/system';
import { legacyPrototype, legacyBareGlobal } from '../../legacyCompat';
import type { Ship } from '../ship';
import type { FireOrder } from '../../types/entries';
import type { ShipSystem } from '../shipSystem';
import { valuesOf } from '../accessors';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createPulseClasses(target: Window) {

    class Pulse extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Pulse, ['constructor']);

    class EnergyPulsar extends Pulse {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EnergyPulsar, ['constructor']);

    class ScatterPulsar extends Pulse {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(ScatterPulsar, ['constructor']);

    class ScatterPulsarFtr extends Pulse {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(ScatterPulsarFtr, ['constructor']);

    class QuadPulsar extends Pulse {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(QuadPulsar, ['constructor']);

    class LightPulse extends Pulse {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightPulse, ['constructor']);

    class MediumPulse extends Pulse {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MediumPulse, ['constructor']);

    class HeavyPulse extends Pulse {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HeavyPulse, ['constructor']);

    class MolecularPulsar extends Pulse {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MolecularPulsar, ['constructor']);

    class GatlingPulseCannon extends Pulse {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(GatlingPulseCannon, ['constructor']);

    class PointPulsar extends Pulse {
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

        override checkFinished() {
        	if(this.fireOrders.length > 2) return true;
            return false;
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

        	if(this.fireOrders.length > 2) return;

            for (const thisOrder of valuesOf(this.fireOrders)){
                if(thisOrder.targetid !== target.id && thisOrder.type !== "selfIntercept") return; //trying to hit a different target!
            }

            let fireOrdersArray = []; // Store multiple fire orders

            for (let s = 0; s < shotsOnTarget; s++) {
                let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
                let calledid = -1; 

                if (system) {
                    // When the system is a subsystem, make all damage go through
                    // the parent.
                    while (system.parentId > 0) {
                        system = window.shipManager.systems.getSystem(target, system.parentId) as ShipSystem; // ts-client-fixes: the called system is the target's (legacy read an undeclared `ship`, as weaponManager names the target) // TYPE-ODDITY: assumes the parent system exists
                    }

                    calledid = system.id;
                }        

                let chance = window.weaponManager.calculateHitChange(shooter, target, this, calledid).hitChance; // this: a PointPulsar (its doMultipleFireOrders signature differs from Weapon's)
                if(chance < 1) continue;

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

            return fireOrdersArray as unknown as FireOrder[]; // Return all fire orders (TYPE-ODDITY: client-built order literals, as GravityNet)
        }

        override calculateSpecialHitChanceMod(shooter: Ship, target: Ship, calledid?: number) {
        	let mod = 0;
            //    var fireOrder = this.fireOrders[i];
                if(target.flight &&  calledid && calledid !== -1){ //Has fireorder against fighter unit, and is a called shot
                    mod += 4; //CalledShotmod is -4, so just compensate for that.            
                }

        	return mod; 
        }

        override checkSelfInterceptSystem() {
        	if(this.fireOrders.length > 2) return false;
            return true;
        }

        /* A defensive shot is always declared in mode 1, whatever mode the weapon is set to -
           doMultipleSelfIntercept below stamps firingMode 1 for the same reason (the power-requirement
           display is derived per order from the mode). A MANUAL intercept is the same kind of shot, so
           weaponManager.declareInterceptWith asks here rather than using the current mode.
           Safe because the rating is a flat ->intercept with no interceptArray - mode does not change it.
           MANUAL_INTERCEPTION_PLAN.md Stage 7. */
        override getInterceptOrderMode() { return 1; }

        override doMultipleSelfIntercept(this: Any, ship: Ship) {

            for (let s = 0; s < 1; s++) {    
                let fireid = ship.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
                let fire = {
                id: fireid,
                type: "selfIntercept",
                shooterid: ship.id,
                targetid: ship.id,
                weaponid: this.id,
                calledid: -1,
                turn: window.gamedata.turn,
                firingMode: 1, //So that powerReqd display accurately always.
                shots: 1,
                x: "null",
                y: "null",
                addToDB: true,
                damageclass: this.data["Weapon type"].toLowerCase()
                };

                this.fireOrders.push(fire);
            } 
            legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: ship, system: this });   
        }
    }
    legacyPrototype(PointPulsar, ['constructor', 'initializationUpdate', 'checkFinished', 'doMultipleFireOrders', 'calculateSpecialHitChanceMod', 'checkSelfInterceptSystem', 'getInterceptOrderMode', 'doMultipleSelfIntercept']);

    class PairedLightBoltCannon extends target.Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship); // legacy calls Pulse here (same constructor, classParents.test.ts)
        }
    }
    legacyPrototype(PairedLightBoltCannon, ['constructor']);

    class ScatterGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(ScatterGun, ['constructor']);

    class LightScattergun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightScattergun, ['constructor']);

    class LtBlastCannon extends Pulse {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LtBlastCannon, ['constructor']);

    class MedBlastCannon extends Pulse {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MedBlastCannon, ['constructor']);

    class HvyBlastCannon extends Pulse {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HvyBlastCannon, ['constructor']);


    class PulseAccelerator extends Pulse {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(PulseAccelerator, ['constructor']);


    class PhasingPulseCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override shieldInteractionDefense(target: Ship, shooter: Ship, shield: ShipSystem, mod: number) {
        	//ignores non-Ancient non-EM shield and shield-like systems
        	if (target.factionAge >= 3) return mod;
        	if (shield.name == 'eMShield') return mod;
            return Math.min(0,mod);
        }
    }
    legacyPrototype(PhasingPulseCannon, ['constructor', 'shieldInteractionDefense']);

    class PhasingPulseCannonH extends PhasingPulseCannon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(PhasingPulseCannonH, ['constructor']);

    class UltraPulseCannon extends Pulse {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(UltraPulseCannon, ['constructor']);

    class TriopticPulsar extends Pulse {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TriopticPulsar, ['constructor']);

    class VolleyLaser extends Pulse {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(VolleyLaser, ['constructor']);


    /* ================================================================================================
     * WALKERS OF SIGMA-957 - Chromatic Pulse Driver         WALKERS_OF_SIGMA_PLAN.md section 3.4
     * ================================================================================================
     *
     * Client half of ChromaticPulseDriver (pulse.php). Deliberately thin - and the rest of the Walker
     * arsenal is in special.js, not here.
     *
     * ⚠️ IT IS IN THIS FILE BECAUSE IT MUST EXTEND Pulse, AND special.js LOADS FIRST. game.php and
     * gamelobby.php both list special.js above pulse.js, so Object.create(Pulse.prototype) evaluated
     * inside special.js would read `undefined` at load time. SystemFactory does `new window[name]`, so
     * the class MUST exist as a window global under the server's capitalised $name or every Traveler
     * blows up on load.
     *
     * WHY THERE IS NOTHING ELSE HERE. The two things that vary on this weapon are both published from
     * the server per instance rather than recomputed on the client:
     *   - the charge-keyed profile (pulses, die, damage) reaches the client through the per-instance
     *     `data`, `minDamage(Array)` and `maxDamage(Array)` that ChromaticPulseDriver::stripForJson
     *     re-publishes, exactly as LaserAccelerator does;
     *   - the mode swap is $damageTypeArray, which ShipSystem.prototype.changeFiringMode already
     *     mirrors on its own.
     * Fire control and range penalty do NOT vary with charge on the current control sheet, so this
     * weapon needs no calculateSpecialHitChanceMod / calculateSpecialRangePenalty mirror. If a later
     * sheet makes either of them vary, they have to be mirrored here or the player reads one number
     * and the server rolls another - see the LightningArray family in special.js for the pattern.
     *
     * The SCANNING mode's effect is not predicted here either: it changes the TARGET's shields, and
     * that is mirrored once, centrally, in Ship.prototype.getHitChangeMod (model/ship.js) off
     * gamedata.cpdAdaptation - so it applies to every weapon in the fleet, not just to this one.
     * ------------------------------------------------------------------------------------------------ */

    class ChromaticPulseDriver extends Pulse {
        declare static MODE_PULSE: number;
        declare static MODE_SCANNING: number;
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(ChromaticPulseDriver, ['constructor']);

    //Firing modes - MUST match the MODE_PULSE / MODE_SCANNING constants in pulse.php.
    ChromaticPulseDriver.MODE_PULSE    = 1;
    ChromaticPulseDriver.MODE_SCANNING = 2;

    return { Pulse, EnergyPulsar, ScatterPulsar, ScatterPulsarFtr, QuadPulsar, LightPulse, MediumPulse, HeavyPulse, MolecularPulsar, GatlingPulseCannon, PointPulsar, PairedLightBoltCannon, ScatterGun, LightScattergun, LtBlastCannon, MedBlastCannon, HvyBlastCannon, PulseAccelerator, PhasingPulseCannon, PhasingPulseCannonH, UltraPulseCannon, TriopticPulsar, VolleyLaser, ChromaticPulseDriver };
}
