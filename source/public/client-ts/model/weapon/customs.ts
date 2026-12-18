// Port of client/model/weapon/customs.js (custom-faction weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
import type { WeaponData } from '../../types/system';
import { legacyPrototype, legacyBareGlobal } from '../../legacyCompat';
import type { Ship } from '../ship';
import type { ShipSystem } from '../shipSystem';
import type { FireOrder } from '../../types/entries';
import type { SlicerPool } from './molecular';
import { nullAsZero } from '../../serverNumbers';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createCustomsClasses(target: Window) {


    // legacy defines CustomHeavyMatterCannon twice (`var` both times, identical); only the second (below) is ever published, so only it is kept

    class CustomLightMatterCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomLightMatterCannon, ['constructor']);

    class CustomLightMatterCannonF extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomLightMatterCannonF, ['constructor']);


    class CustomMatterStream extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
            let ship = this.ship;
        	if(window.gamedata.gamephase !== -2 && window.shipManager.power.isOverloading(ship, this) && Object.keys(this.sustainedTarget).length > 0){
                const targetId = Object.keys(this.sustainedTarget)[0];
                const target = window.gamedata.getShip(targetId);
        		this.data["Current Target"] = target.name;
        	}else{
                delete this.data["Current Target"];         
            }

        	return this;
        }
    }
    legacyPrototype(CustomMatterStream, ['constructor', 'initializationUpdate']);

    class CustomGatlingMattergunLight extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomGatlingMattergunLight, ['constructor']);

    class CustomGatlingMattergunMedium extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomGatlingMattergunMedium, ['constructor']);

    class CustomGatlingMattergunHeavy extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomGatlingMattergunHeavy, ['constructor']);

    /*moved to official lasers
    var CustomStrikeLaser = function CustomStrikeLaser(json, ship) {
        Weapon.call(this, json, ship);
    };
    CustomStrikeLaser.prototype = Object.create(Weapon.prototype);
    CustomStrikeLaser.prototype.constructor = CustomStrikeLaser;
    */

    class CustomPulsarLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomPulsarLaser, ['constructor']);

    // legacy's second definition of CustomHeavyMatterCannon (the one that wins)
    class CustomHeavyMatterCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomHeavyMatterCannon, ['constructor']);

    class Hlpa extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Hlpa, ['constructor']);

    class Mlpa extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Mlpa, ['constructor']);

    class CustomPhaseDisruptor extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomPhaseDisruptor, ['constructor']);


    class CustomLtPhaseDisruptorShip extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomLtPhaseDisruptorShip, ['constructor']);

    class CustomMphasedBeamAcc extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomMphasedBeamAcc, ['constructor']);

    class CustomLtPolarityPulsar extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomLtPolarityPulsar, ['constructor']);

    class CustomMedPolarityPulsar extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomMedPolarityPulsar, ['constructor']);

    class CustomHeavyPolarityPulsar extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomHeavyPolarityPulsar, ['constructor']);

    class CustomLtPhaseDisruptor extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomLtPhaseDisruptor, ['constructor']);

    const CustomPhaseSweeper: Any = function CustomPhaseSweeper(this: Any, json: WeaponData, ship: Ship) {
        window.Weapon.init(this, json, ship);
    };
    CustomPhaseSweeper.prototype = Object.create(target.Weapon.prototype);
    CustomPhaseSweeper.prototype.constructor = CustomPhaseSweeper;
    /*//Moved to Pulse
    var LightScattergun = function LightScattergun(json, ship) {
        Weapon.call(this, json, ship);
    };
    LightScattergun.prototype = Object.create(Weapon.prototype);
    LightScattergun.prototype.constructor = LightScattergun;
    */

    class CustomERLightPBeam extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomERLightPBeam, ['constructor']);



    class CustomBPALight extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomBPALight, ['constructor']);


    class CustomBPAMedium extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomBPAMedium, ['constructor']);


    class CustomBPAHeavy extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomBPAHeavy, ['constructor']);


    class CustomIndustrialGrappler extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomIndustrialGrappler, ['constructor']);

    class CustomMiningCutter extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomMiningCutter, ['constructor']);

    class CustomLightOMissileRack extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomLightOMissileRack, ['constructor']);

    class CustomLightSoMissileRack extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomLightSoMissileRack, ['constructor']);

    class CustomLightSMissileRack extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomLightSMissileRack, ['constructor']);

    class GromeLgtRailgun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(GromeLgtRailgun, ['constructor']);

    class GromeMedRailgun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(GromeMedRailgun, ['constructor']);

    class GromeHvyRailgun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(GromeHvyRailgun, ['constructor']);


    class CustomLtParticleCutter extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
            let ship = this.ship;
        	if(window.gamedata.gamephase !== -2 && window.shipManager.power.isOverloading(ship, this) && Object.keys(this.sustainedTarget).length > 0){
                const targetId = Object.keys(this.sustainedTarget)[0];
                const target = window.gamedata.getShip(targetId);
        		this.data["Current Target"] = target.name;
        	}else{
                delete this.data["Current Target"];         
            }

        	return this;
        }
    }
    legacyPrototype(CustomLtParticleCutter, ['constructor', 'initializationUpdate']);

    class CustomEarlyLtParticleCutter extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CustomEarlyLtParticleCutter, ['constructor']);

    class GaimPhotonBomb extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(GaimPhotonBomb, ['constructor']);


    class TestLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(TestLaser, ['constructor']);

    class FtrDefenseGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(FtrDefenseGun, ['constructor']);




    class WarLance extends target.Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(WarLance, ['constructor']);

    class LightLaserLance extends target.Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightLaserLance, ['constructor']);

    class ImpRapidGatling extends target.Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(ImpRapidGatling, ['constructor']);

    class GaussRifle extends target.Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(GaussRifle, ['constructor']);

    class HeavyGaussRifle extends target.Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HeavyGaussRifle, ['constructor']);

    class OrieniFlakArray extends target.Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(OrieniFlakArray, ['constructor']);

    class HvyGraviticBolt extends target.Gravitic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initBoostableInfo() {
            // Needed because it can change during initial phase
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
    legacyPrototype(HvyGraviticBolt, ['constructor', 'initBoostableInfo', 'getInterceptRating', 'hasMaxBoost', 'getMaxBoost']);

    class BoltRailgun extends target.Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BoltRailgun, ['constructor']);

    class EarlyParticleCannon extends target.Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EarlyParticleCannon, ['constructor']);

    class LightParticleGun extends target.Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightParticleGun, ['constructor']);

    class ChargedParticleGun extends target.Particle {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(ChargedParticleGun, ['constructor']);

    class InterceptorArray extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(InterceptorArray, ['constructor']);

    class HvyPlasmaGunFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HvyPlasmaGunFtr, ['constructor']);

    class FusionGun extends target.Molecular {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(FusionGun, ['constructor']);

    class HeavySlugCannon extends target.Matter {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HeavySlugCannon, ['constructor']);

    class AttackLaser extends target.Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AttackLaser, ['constructor']);



    class MolecularSlicerBeamA extends target.MolecularSlicerBeamL {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override getPools() {
        	let turns = Math.min(3, Math.max(1, nullAsZero(this.turnsloaded)));
        	//Mode 2 is capped at two turns' output; mirrored server-side by getEffectiveTurnsLoaded().
        	if (this.firingMode == 2) turns = Math.min(2, turns);
        	if(window.gamedata.gamephase == -2) turns = 3; //Always max charge in gamelobby.	    
        	return this.slicerPools[turns] as SlicerPool; // turns clamped to 1..3, the keys every pool table has
        }

        override initializationUpdate() {
        	this.fireControl = this.fireControlArray[this.firingMode]; //reset

        	//Pool sizes and the damage readout (including the mode-2 cap) all come out of
        	//getPools(), so the base implementation covers them.
        	window.MolecularSlicerBeamL.prototype.initializationUpdate.call(this);

        	//Piercing Mode at 1 or 2 turn charge doesn't get -20% hitchance
        	//if(this.turnsloaded < 3 && (this.firingMode == 1 || this.firingMode == 3)){
        	if(nullAsZero(this.turnsloaded) < 3 && this.firingMode == 1){
        		this.data["Fire control (fighter/med/cap)"] = '0/10/20';
        	}

        	return this;
        }

        override calculateSpecialHitChanceMod(shooter: Ship, target: Ship, calledid?: number) {
        	let mod = 0;
        	//Check fireOrders length and deduct (length -1 *5)
        	let currentShots = this.fireOrders.length; //
        	mod -= Math.max(0, currentShots); //This is called when considering the NEXT shot.  So can just use current length as mod.

        	//if (this.turnsloaded < 3 && (this.firingMode == 1 || this.firingMode == 3)) mod += 4;
        	if (nullAsZero(this.turnsloaded) < 3 && this.firingMode == 1) mod += 4;	

            if(target.flight &&  calledid && calledid !== -1){ //Has fireorder against fighter unit, and is a called shot
                mod += 8; //CalledShotmod is -8, so just compensate for that.            
            }

        	return mod;
        }

        // A inherits doMultipleFireOrders from L now that L handles grouping and delegation.
        // We only need to override isLegalToFireMode.
        override isLegalToFireMode(shooter: Ship) {
        	if (nullAsZero(this.turnsloaded) >= 3) {
        		const currentMode = this.firingMode;

        		for (let i = this.fireOrders.length - 1; i >= 0; i--) {
        			//Self-intercept orders are defensive and carry whatever mode the weapon happened
        			//to be set to when declared - not a mode commitment, so skip them.
        			if ((this.fireOrders[i] as FireOrder).type === "selfIntercept") continue; // i is in bounds

        			const existingMode = (this.fireOrders[i] as FireOrder).firingMode; // i is in bounds

        			//const existingPiercing = (existingMode === 1 || existingMode === 3);
        			//const currentPiercing = (currentMode === 1 || currentMode === 3);
        			const existingPiercing = existingMode === 1;
        			const currentPiercing = currentMode === 1;

        			if (existingPiercing !== currentPiercing) {
        				confirm.error("You cannot mix Piercing and Raking modes whilst at full charge.");
        				return false;
        			}
        		}
        	}
        	return true;
        }

        override removeMultiModeSplit(ship: Ship, target: Ship) {

        	let removed = false;

        	if (target) {
        		// Search from newest → oldest
        		for (let i = this.fireOrders.length - 1; i >= 0; i--) {
        			const fireOrder = this.fireOrders[i] as FireOrder; // i is in bounds
        			if (fireOrder.type === "selfIntercept") continue; //has its own remove button

        			if (this.firingMode == fireOrder.firingMode && fireOrder.targetid == target.id) {
        				// Remove the matching fire order
        				this.fireOrders.splice(i, 1);
        				removed = true;
        				break;
        			}
        		}
        	}

        	// If NONE matched, remove the last OFFENSIVE fire order instead. Self-intercept orders
        	// are peeled off with the dedicated intercept-remove button (which also fixes up the
        	// remaining shots' hit chances), so they must not be swept up here.
        	if (!removed) {
        		for (let i = this.fireOrders.length - 1; i >= 0; i--) {
        			if ((this.fireOrders[i] as FireOrder).type === "selfIntercept") continue; // i is in bounds
        			this.fireOrders.splice(i, 1);
        			removed = true;
        			break;
        		}
        	}

        	// Always fire the events if something was removed
        	if (removed) {
        		legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: ship, system: this });
        		legacyBareGlobal('webglScene').customEvent('SplitOrderRemoved', { shooter: ship, target: target });
        	}
        }

        override removeAllMultiModeSplit(ship: Ship) {

        	for (let i = this.fireOrders.length - 1; i >= 0; i--) {
        		this.fireOrders.splice(i, 1); // Remove the specific fire order

        	}

        	legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: ship, system: this });
        }
    }
    //Dice / set-damage pools by turns charged - kept in step with maxDiceArray +
    //setDamageArray on MolecularSlicerBeamA in customs.php. Everything else about the two-pool
    //allocation is inherited from MolecularSlicerBeamL (molecular.js).
    MolecularSlicerBeamA.prototype.slicerPools = {
    	1: { dice: 8, set: 12 },
    	2: { dice: 12, set: 24 },
    	3: { dice: 16, set: 36 }
    };
    legacyPrototype(MolecularSlicerBeamA, ['constructor', 'slicerPools', 'getPools', 'initializationUpdate', 'calculateSpecialHitChanceMod', 'isLegalToFireMode', 'removeMultiModeSplit', 'removeAllMultiModeSplit']);

    return { CustomHeavyMatterCannon, CustomLightMatterCannon, CustomLightMatterCannonF, CustomMatterStream, CustomGatlingMattergunLight, CustomGatlingMattergunMedium, CustomGatlingMattergunHeavy, CustomPulsarLaser, Hlpa, Mlpa, CustomPhaseDisruptor, CustomLtPhaseDisruptorShip, CustomMphasedBeamAcc, CustomLtPolarityPulsar, CustomMedPolarityPulsar, CustomHeavyPolarityPulsar, CustomLtPhaseDisruptor, CustomPhaseSweeper, CustomERLightPBeam, CustomBPALight, CustomBPAMedium, CustomBPAHeavy, CustomIndustrialGrappler, CustomMiningCutter, CustomLightOMissileRack, CustomLightSoMissileRack, CustomLightSMissileRack, GromeLgtRailgun, GromeMedRailgun, GromeHvyRailgun, CustomLtParticleCutter, CustomEarlyLtParticleCutter, GaimPhotonBomb, TestLaser, FtrDefenseGun, WarLance, LightLaserLance, ImpRapidGatling, GaussRifle, HeavyGaussRifle, OrieniFlakArray, HvyGraviticBolt, BoltRailgun, EarlyParticleCannon, LightParticleGun, ChargedParticleGun, InterceptorArray, HvyPlasmaGunFtr, FusionGun, HeavySlugCannon, AttackLaser, MolecularSlicerBeamA };
}
