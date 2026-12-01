// Port of client/model/weapon/pulse.js (pulse weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
import { legacyBareGlobal } from '../../legacyCompat';
import type { Ship } from '../ship';
import type { ShipSystem } from '../shipSystem';
import { valuesOf } from '../accessors';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createPulseClasses(target: Window): Record<string, Any> {

    const Pulse: Any = function Pulse(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    Pulse.prototype = Object.create(target.Weapon.prototype);
    Pulse.prototype.constructor = Pulse;

    const EnergyPulsar: Any = function EnergyPulsar(this: Any, json: Any, ship: Ship) {
        Pulse.call(this, json, ship);
    };
    EnergyPulsar.prototype = Object.create(Pulse.prototype);
    EnergyPulsar.prototype.constructor = EnergyPulsar;

    const ScatterPulsar: Any = function ScatterPulsar(this: Any, json: Any, ship: Ship) {
        Pulse.call(this, json, ship);
    };
    ScatterPulsar.prototype = Object.create(Pulse.prototype);
    ScatterPulsar.prototype.constructor = ScatterPulsar;

    const ScatterPulsarFtr: Any = function ScatterPulsarFtr(this: Any, json: Any, ship: Ship) {
        Pulse.call(this, json, ship);
    };
    ScatterPulsarFtr.prototype = Object.create(Pulse.prototype);
    ScatterPulsarFtr.prototype.constructor = ScatterPulsarFtr;

    const QuadPulsar: Any = function QuadPulsar(this: Any, json: Any, ship: Ship) {
        Pulse.call(this, json, ship);
    };
    QuadPulsar.prototype = Object.create(Pulse.prototype);
    QuadPulsar.prototype.constructor = QuadPulsar;

    const LightPulse: Any = function LightPulse(this: Any, json: Any, ship: Ship) {
        Pulse.call(this, json, ship);
    };
    LightPulse.prototype = Object.create(Pulse.prototype);
    LightPulse.prototype.constructor = LightPulse;

    const MediumPulse: Any = function MediumPulse(this: Any, json: Any, ship: Ship) {
        Pulse.call(this, json, ship);
    };
    MediumPulse.prototype = Object.create(Pulse.prototype);
    MediumPulse.prototype.constructor = MediumPulse;

    const HeavyPulse: Any = function HeavyPulse(this: Any, json: Any, ship: Ship) {
        Pulse.call(this, json, ship);
    };
    HeavyPulse.prototype = Object.create(Pulse.prototype);
    HeavyPulse.prototype.constructor = HeavyPulse;

    const MolecularPulsar: Any = function MolecularPulsar(this: Any, json: Any, ship: Ship) {
        Pulse.call(this, json, ship);
    };
    MolecularPulsar.prototype = Object.create(Pulse.prototype);
    MolecularPulsar.prototype.constructor = MolecularPulsar;

    const GatlingPulseCannon: Any = function GatlingPulseCannon(this: Any, json: Any, ship: Ship) {
        Pulse.call(this, json, ship);
    };
    GatlingPulseCannon.prototype = Object.create(Pulse.prototype);
    GatlingPulseCannon.prototype.constructor = GatlingPulseCannon;

    const PointPulsar: Any = function PointPulsar(this: Any, json: Any, ship: Ship) {
        Pulse.call(this, json, ship);
    };
    PointPulsar.prototype = Object.create(Pulse.prototype);
    PointPulsar.prototype.constructor = PointPulsar;

    PointPulsar.prototype.initializationUpdate = function() {
    	if (this.firingMode == 2) {
    		this.data["Shots Remaining"] = this.guns - this.fireOrders.length;
    	} else {
    		delete this.data["Shots Remaining"];
    	}
    	return this;
    };

    PointPulsar.prototype.checkFinished = function () {
    	if(this.fireOrders.length > 2) return true;
        return false;
    };

    PointPulsar.prototype.doMultipleFireOrders = function (shooter: Ship, target: Ship, system: ShipSystem) {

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
                    system = window.shipManager.systems.getSystem(legacyBareGlobal('ship'), system.parentId);
                }

                calledid = system.id;
            }        

            let chance = window.weaponManager.calculateHitChange(shooter, target, this, calledid).hitChance;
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

        return fireOrdersArray; // Return all fire orders
    };

    PointPulsar.prototype.calculateSpecialHitChanceMod = function (shooter: Ship, target: Ship, calledid: Any) {
    	let mod = 0;
        //    var fireOrder = this.fireOrders[i];
            if(target.flight &&  calledid && calledid !== -1){ //Has fireorder against fighter unit, and is a called shot
                mod += 4; //CalledShotmod is -4, so just compensate for that.            
            }

    	return mod; 
    };

    PointPulsar.prototype.checkSelfInterceptSystem = function() {
    	if(this.fireOrders.length > 2) return false;
        return true;
    };

    /* A defensive shot is always declared in mode 1, whatever mode the weapon is set to -
       doMultipleSelfIntercept below stamps firingMode 1 for the same reason (the power-requirement
       display is derived per order from the mode). A MANUAL intercept is the same kind of shot, so
       weaponManager.declareInterceptWith asks here rather than using the current mode.
       Safe because the rating is a flat ->intercept with no interceptArray - mode does not change it.
       MANUAL_INTERCEPTION_PLAN.md Stage 7. */
    PointPulsar.prototype.getInterceptOrderMode = function () { return 1; };

    PointPulsar.prototype.doMultipleSelfIntercept = function(ship: Ship) {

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
        (legacyBareGlobal('webglScene') as Any).customEvent('SystemDataChanged', { ship: ship, system: this });   
    };

    const PairedLightBoltCannon: Any = function PairedLightBoltCannon(this: Any, json: Any, ship: Ship) {
        Pulse.call(this, json, ship);
    };
    PairedLightBoltCannon.prototype = Object.create(target.Particle.prototype);
    PairedLightBoltCannon.prototype.constructor = PairedLightBoltCannon;

    const ScatterGun: Any = function ScatterGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    ScatterGun.prototype = Object.create(target.Weapon.prototype);
    ScatterGun.prototype.constructor = ScatterGun;

    const LightScattergun: Any = function LightScattergun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    LightScattergun.prototype = Object.create(target.Weapon.prototype);
    LightScattergun.prototype.constructor = LightScattergun;

    const LtBlastCannon: Any = function LtBlastCannon(this: Any, json: Any, ship: Ship) {
        Pulse.call(this, json, ship);
    };
    LtBlastCannon.prototype = Object.create(Pulse.prototype);
    LtBlastCannon.prototype.constructor = LtBlastCannon;

    const MedBlastCannon: Any = function MedBlastCannon(this: Any, json: Any, ship: Ship) {
        Pulse.call(this, json, ship);
    };
    MedBlastCannon.prototype = Object.create(Pulse.prototype);
    MedBlastCannon.prototype.constructor = MedBlastCannon;

    const HvyBlastCannon: Any = function HvyBlastCannon(this: Any, json: Any, ship: Ship) {
        Pulse.call(this, json, ship);
    };
    HvyBlastCannon.prototype = Object.create(Pulse.prototype);
    HvyBlastCannon.prototype.constructor = HvyBlastCannon;


    const PulseAccelerator: Any = function PulseAccelerator(this: Any, json: Any, ship: Ship) {
        Pulse.call(this, json, ship);
    };
    PulseAccelerator.prototype = Object.create(Pulse.prototype);
    PulseAccelerator.prototype.constructor = PulseAccelerator;


    const PhasingPulseCannon: Any = function PhasingPulseCannon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    PhasingPulseCannon.prototype = Object.create(target.Weapon.prototype);
    PhasingPulseCannon.prototype.constructor = PhasingPulseCannon;
    PhasingPulseCannon.prototype.shieldInteractionDefense = function (target: Ship, shooter: Ship, shield: Any, mod: Any) {
    	//ignores non-Ancient non-EM shield and shield-like systems
    	if (target.factionAge >= 3) return mod;
    	if (shield.name == 'eMShield') return mod;
        return Math.min(0,mod);
    };

    const PhasingPulseCannonH: Any = function PhasingPulseCannonH(this: Any, json: Any, ship: Ship) {
        PhasingPulseCannon.call(this, json, ship);
    };
    PhasingPulseCannonH.prototype = Object.create(PhasingPulseCannon.prototype);
    PhasingPulseCannonH.prototype.constructor = PhasingPulseCannonH;

    const UltraPulseCannon: Any = function UltraPulseCannon(this: Any, json: Any, ship: Ship) {
        Pulse.call(this, json, ship);
    };
    UltraPulseCannon.prototype = Object.create(Pulse.prototype);
    UltraPulseCannon.prototype.constructor = UltraPulseCannon;

    const TriopticPulsar: Any = function TriopticPulsar(this: Any, json: Any, ship: Ship) {
        Pulse.call(this, json, ship);
    };
    TriopticPulsar.prototype = Object.create(Pulse.prototype);
    TriopticPulsar.prototype.constructor = TriopticPulsar;

    const VolleyLaser: Any = function VolleyLaser(this: Any, json: Any, ship: Ship) {
        Pulse.call(this, json, ship);
    };
    VolleyLaser.prototype = Object.create(Pulse.prototype);
    VolleyLaser.prototype.constructor = VolleyLaser;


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

    const ChromaticPulseDriver: Any = function ChromaticPulseDriver(this: Any, json: Any, ship: Ship) {
        Pulse.call(this, json, ship);
    };
    ChromaticPulseDriver.prototype = Object.create(Pulse.prototype);
    ChromaticPulseDriver.prototype.constructor = ChromaticPulseDriver;

    //Firing modes - MUST match the MODE_PULSE / MODE_SCANNING constants in pulse.php.
    ChromaticPulseDriver.MODE_PULSE    = 1;
    ChromaticPulseDriver.MODE_SCANNING = 2;

    return { Pulse, EnergyPulsar, ScatterPulsar, ScatterPulsarFtr, QuadPulsar, LightPulse, MediumPulse, HeavyPulse, MolecularPulsar, GatlingPulseCannon, PointPulsar, PairedLightBoltCannon, ScatterGun, LightScattergun, LtBlastCannon, MedBlastCannon, HvyBlastCannon, PulseAccelerator, PhasingPulseCannon, PhasingPulseCannonH, UltraPulseCannon, TriopticPulsar, VolleyLaser, ChromaticPulseDriver };
}
