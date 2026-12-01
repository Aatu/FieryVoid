// Port of client/model/weapon/customs.js (custom-faction weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
import { legacyBareGlobal } from '../../legacyCompat';
import type { Ship } from '../ship';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createCustomsClasses(target: Window): Record<string, Any> {


    let CustomHeavyMatterCannon: Any = function CustomHeavyMatterCannon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomHeavyMatterCannon.prototype = Object.create(target.Weapon.prototype);
    CustomHeavyMatterCannon.prototype.constructor = CustomHeavyMatterCannon;

    const CustomLightMatterCannon: Any = function CustomLightMatterCannon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomLightMatterCannon.prototype = Object.create(target.Weapon.prototype);
    CustomLightMatterCannon.prototype.constructor = CustomLightMatterCannon;

    const CustomLightMatterCannonF: Any = function CustomLightMatterCannonF(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomLightMatterCannonF.prototype = Object.create(target.Weapon.prototype);
    CustomLightMatterCannonF.prototype.constructor = CustomLightMatterCannonF;


    const CustomMatterStream: Any = function CustomMatterStream(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomMatterStream.prototype = Object.create(target.Weapon.prototype);
    CustomMatterStream.prototype.constructor = CustomMatterStream;

    CustomMatterStream.prototype.initializationUpdate = function() {
        let ship = this.ship;
    	if(window.gamedata.gamephase !== -2 && window.shipManager.power.isOverloading(ship, this) && Object.keys(this.sustainedTarget).length > 0){
            const targetId = Object.keys(this.sustainedTarget)[0];
            const target = window.gamedata.getShip(targetId);
    		this.data["Current Target"] = target.name;
    	}else{
            delete this.data["Current Target"];         
        }

    	return this;
    };

    const CustomGatlingMattergunLight: Any = function CustomGatlingMattergunLight(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomGatlingMattergunLight.prototype = Object.create(target.Weapon.prototype);
    CustomGatlingMattergunLight.prototype.constructor = CustomGatlingMattergunLight;

    const CustomGatlingMattergunMedium: Any = function CustomGatlingMattergunMedium(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomGatlingMattergunMedium.prototype = Object.create(target.Weapon.prototype);
    CustomGatlingMattergunMedium.prototype.constructor = CustomGatlingMattergunMedium;

    const CustomGatlingMattergunHeavy: Any = function CustomGatlingMattergunHeavy(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomGatlingMattergunHeavy.prototype = Object.create(target.Weapon.prototype);
    CustomGatlingMattergunHeavy.prototype.constructor = CustomGatlingMattergunHeavy;

    /*moved to official lasers
    var CustomStrikeLaser = function CustomStrikeLaser(json, ship) {
        Weapon.call(this, json, ship);
    };
    CustomStrikeLaser.prototype = Object.create(Weapon.prototype);
    CustomStrikeLaser.prototype.constructor = CustomStrikeLaser;
    */

    const CustomPulsarLaser: Any = function CustomPulsarLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomPulsarLaser.prototype = Object.create(target.Weapon.prototype);
    CustomPulsarLaser.prototype.constructor = CustomPulsarLaser;

    // legacy defines CustomHeavyMatterCannon twice (`var` both times): one variable, reassigned here
    CustomHeavyMatterCannon = function CustomHeavyMatterCannon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomHeavyMatterCannon.prototype = Object.create(target.Weapon.prototype);
    CustomHeavyMatterCannon.prototype.constructor = CustomHeavyMatterCannon;

    const Hlpa: Any = function Hlpa(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    Hlpa.prototype = Object.create(target.Weapon.prototype);
    Hlpa.prototype.constructor = Hlpa;

    const Mlpa: Any = function Mlpa(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    Mlpa.prototype = Object.create(target.Weapon.prototype);
    Mlpa.prototype.constructor = Mlpa;

    const CustomPhaseDisruptor: Any = function CustomPhaseDisruptor(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomPhaseDisruptor.prototype = Object.create(target.Weapon.prototype);
    CustomPhaseDisruptor.prototype.constructor = CustomPhaseDisruptor;


    const CustomLtPhaseDisruptorShip: Any = function CustomLtPhaseDisruptorShip(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomLtPhaseDisruptorShip.prototype = Object.create(target.Weapon.prototype);
    CustomLtPhaseDisruptorShip.prototype.constructor = CustomLtPhaseDisruptorShip;

    const CustomMphasedBeamAcc: Any = function CustomMphasedBeamAcc(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomMphasedBeamAcc.prototype = Object.create(target.Weapon.prototype);
    CustomMphasedBeamAcc.prototype.constructor = CustomMphasedBeamAcc;

    const CustomLtPolarityPulsar: Any = function CustomLtPolarityPulsar(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomLtPolarityPulsar.prototype = Object.create(target.Weapon.prototype);
    CustomLtPolarityPulsar.prototype.constructor = CustomLtPolarityPulsar;

    const CustomMedPolarityPulsar: Any = function CustomMedPolarityPulsar(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomMedPolarityPulsar.prototype = Object.create(target.Weapon.prototype);
    CustomMedPolarityPulsar.prototype.constructor = CustomMedPolarityPulsar;

    const CustomHeavyPolarityPulsar: Any = function CustomHeavyPolarityPulsar(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomHeavyPolarityPulsar.prototype = Object.create(target.Weapon.prototype);
    CustomHeavyPolarityPulsar.prototype.constructor = CustomHeavyPolarityPulsar;

    const CustomLtPhaseDisruptor: Any = function CustomLtPhaseDisruptor(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomLtPhaseDisruptor.prototype = Object.create(target.Weapon.prototype);
    CustomLtPhaseDisruptor.prototype.constructor = CustomLtPhaseDisruptor;

    const CustomPhaseSweeper: Any = function CustomLtPhaseDisruptor(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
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

    const CustomERLightPBeam: Any = function CustomERLightPBeam(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomERLightPBeam.prototype = Object.create(target.Weapon.prototype);
    CustomERLightPBeam.prototype.constructor = CustomERLightPBeam;



    const CustomBPALight: Any = function  CustomBPALight(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomBPALight.prototype = Object.create(target.Weapon.prototype);
    CustomBPALight.prototype.constructor =  CustomBPALight;


    const CustomBPAMedium: Any = function  CustomBPAMedium(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomBPAMedium.prototype = Object.create(target.Weapon.prototype);
    CustomBPAMedium.prototype.constructor =  CustomBPAMedium;


    const CustomBPAHeavy: Any = function  CustomBPAHeavy(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomBPAHeavy.prototype = Object.create(target.Weapon.prototype);
    CustomBPAHeavy.prototype.constructor =  CustomBPAHeavy;


    const CustomIndustrialGrappler: Any = function  CustomIndustrialGrappler(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomIndustrialGrappler.prototype = Object.create(target.Weapon.prototype);
    CustomIndustrialGrappler.prototype.constructor =  CustomIndustrialGrappler;

    const CustomMiningCutter: Any = function  CustomMiningCutter(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomMiningCutter.prototype = Object.create(target.Weapon.prototype);
    CustomMiningCutter.prototype.constructor =  CustomMiningCutter;

    const CustomLightOMissileRack: Any = function  CustomLightOMissileRack(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomLightOMissileRack.prototype = Object.create(target.Weapon.prototype);
    CustomLightOMissileRack.prototype.constructor =  CustomLightOMissileRack;

    const CustomLightSoMissileRack: Any = function  CustomLightSoMissileRack(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomLightSoMissileRack.prototype = Object.create(target.Weapon.prototype);
    CustomLightSoMissileRack.prototype.constructor =  CustomLightSoMissileRack;

    const CustomLightSMissileRack: Any = function  CustomLightSMissileRack(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomLightSMissileRack.prototype = Object.create(target.Weapon.prototype);
    CustomLightSMissileRack.prototype.constructor =  CustomLightSMissileRack;

    const GromeLgtRailgun: Any = function GromeLgtRailgun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    GromeLgtRailgun.prototype = Object.create(target.Weapon.prototype);
    GromeLgtRailgun.prototype.constructor = GromeLgtRailgun;

    const GromeMedRailgun: Any = function GromeMedRailgun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    GromeMedRailgun.prototype = Object.create(target.Weapon.prototype);
    GromeMedRailgun.prototype.constructor = GromeMedRailgun;

    const GromeHvyRailgun: Any = function GromeHvyRailgun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    GromeHvyRailgun.prototype = Object.create(target.Weapon.prototype);
    GromeHvyRailgun.prototype.constructor = GromeHvyRailgun;


    const CustomLtParticleCutter: Any = function CustomLtParticleCutter(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomLtParticleCutter.prototype = Object.create(target.Weapon.prototype);
    CustomLtParticleCutter.prototype.constructor = CustomLtParticleCutter;

    CustomLtParticleCutter.prototype.initializationUpdate = function() {
        let ship = this.ship;
    	if(window.gamedata.gamephase !== -2 && window.shipManager.power.isOverloading(ship, this) && Object.keys(this.sustainedTarget).length > 0){
            const targetId = Object.keys(this.sustainedTarget)[0];
            const target = window.gamedata.getShip(targetId);
    		this.data["Current Target"] = target.name;
    	}else{
            delete this.data["Current Target"];         
        }

    	return this;
    };

    const CustomEarlyLtParticleCutter: Any = function CustomEarlyLtParticleCutter(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    CustomEarlyLtParticleCutter.prototype = Object.create(target.Weapon.prototype);
    CustomEarlyLtParticleCutter.prototype.constructor = CustomEarlyLtParticleCutter;

    const GaimPhotonBomb: Any = function GaimPhotonBomb(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    GaimPhotonBomb.prototype = Object.create(target.Weapon.prototype);
    GaimPhotonBomb.prototype.constructor = GaimPhotonBomb;


    const TestLaser: Any = function TestLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    TestLaser.prototype = Object.create(target.Weapon.prototype);
    TestLaser.prototype.constructor = TestLaser;

    const FtrDefenseGun: Any = function FtrDefenseGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    FtrDefenseGun.prototype = Object.create(target.Weapon.prototype);
    FtrDefenseGun.prototype.constructor = FtrDefenseGun;




    const WarLance: Any = function WarLance(this: Any, json: Any, ship: Ship) {
        window.Laser.call(this, json, ship);
    };
    WarLance.prototype = Object.create(target.Laser.prototype);
    WarLance.prototype.constructor = WarLance;

    const LightLaserLance: Any = function LightLaserLance(this: Any, json: Any, ship: Ship) {
        window.Laser.call(this, json, ship);
    };
    LightLaserLance.prototype = Object.create(target.Laser.prototype);
    LightLaserLance.prototype.constructor = LightLaserLance;

    const ImpRapidGatling: Any = function ImpRapidGatling(this: Any, json: Any, ship: Ship) {
        window.Matter.call(this, json, ship);
    };
    ImpRapidGatling.prototype = Object.create(target.Matter.prototype);
    ImpRapidGatling.prototype.constructor = ImpRapidGatling;

    const GaussRifle: Any = function GaussRifle(this: Any, json: Any, ship: Ship) {
        window.Matter.call(this, json, ship);
    };
    GaussRifle.prototype = Object.create(target.Matter.prototype);
    GaussRifle.prototype.constructor = GaussRifle;

    const HeavyGaussRifle: Any = function HeavyGaussRifle(this: Any, json: Any, ship: Ship) {
        window.Matter.call(this, json, ship);
    };
    HeavyGaussRifle.prototype = Object.create(target.Matter.prototype);
    HeavyGaussRifle.prototype.constructor = HeavyGaussRifle;

    const OrieniFlakArray: Any = function OrieniFlakArray(this: Any, json: Any, ship: Ship) {
        window.Matter.call(this, json, ship);
    };
    OrieniFlakArray.prototype = Object.create(target.Matter.prototype);
    OrieniFlakArray.prototype.constructor = OrieniFlakArray;

    const HvyGraviticBolt: Any = function HvyGraviticBolt(this: Any, json: Any, ship: Ship) {
        window.Gravitic.call(this, json, ship);
    };
    HvyGraviticBolt.prototype = Object.create(target.Gravitic.prototype);
    HvyGraviticBolt.prototype.constructor = HvyGraviticBolt;

    HvyGraviticBolt.prototype.initBoostableInfo = function () {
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
    };

    HvyGraviticBolt.prototype.getInterceptRating = function () {
        return 1 + window.shipManager.power.getBoost(this);
    };

    HvyGraviticBolt.prototype.hasMaxBoost = function () {
        return true;
    };

    HvyGraviticBolt.prototype.getMaxBoost = function () {
        return this.maxBoostLevel;
    };

    const BoltRailgun: Any = function BoltRailgun(this: Any, json: Any, ship: Ship) {
        window.Matter.call(this, json, ship);
    };
    BoltRailgun.prototype = Object.create(target.Matter.prototype);
    BoltRailgun.prototype.constructor = BoltRailgun;

    const EarlyParticleCannon: Any = function EarlyParticleCannon(this: Any, json: Any, ship: Ship) {
        window.Particle.call(this, json, ship);
    };
    EarlyParticleCannon.prototype = Object.create(target.Particle.prototype);
    EarlyParticleCannon.prototype.constructor = EarlyParticleCannon;

    const LightParticleGun: Any = function LightParticleGun(this: Any, json: Any, ship: Ship) {
        window.Particle.call(this, json, ship);
    };
    LightParticleGun.prototype = Object.create(target.Particle.prototype);
    LightParticleGun.prototype.constructor = LightParticleGun;

    const ChargedParticleGun: Any = function ChargedParticleGun(this: Any, json: Any, ship: Ship) {
        window.Particle.call(this, json, ship);
    };
    ChargedParticleGun.prototype = Object.create(target.Particle.prototype);
    ChargedParticleGun.prototype.constructor = ChargedParticleGun;

    const InterceptorArray: Any = function InterceptorArray(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    InterceptorArray.prototype = Object.create(target.Weapon.prototype);
    InterceptorArray.prototype.constructor = InterceptorArray;

    const HvyPlasmaGunFtr: Any = function HvyPlasmaGunFtr(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    HvyPlasmaGunFtr.prototype = Object.create(target.Weapon.prototype);
    HvyPlasmaGunFtr.prototype.constructor = HvyPlasmaGunFtr;

    const FusionGun: Any = function FusionGun(this: Any, json: Any, ship: Ship) {
    	window.Molecular.call(this, json, ship);
    };
    FusionGun.prototype = Object.create(target.Molecular.prototype);
    FusionGun.prototype.constructor = FusionGun;

    const HeavySlugCannon: Any = function HeavySlugCannon(this: Any, json: Any, ship: Ship) {
        window.Matter.call(this, json, ship);
    };
    HeavySlugCannon.prototype = Object.create(target.Matter.prototype);
    HeavySlugCannon.prototype.constructor = HeavySlugCannon;

    const AttackLaser: Any = function AttackLaser(this: Any, json: Any, ship: Ship) {
        window.Laser.call(this, json, ship);
    };
    AttackLaser.prototype = Object.create(target.Laser.prototype);
    AttackLaser.prototype.constructor = AttackLaser;



    const MolecularSlicerBeamA: Any = function MolecularSlicerBeamA(this: Any, json: Any, ship: Ship) {
    	window.MolecularSlicerBeamL.call(this, json, ship);
    };
    MolecularSlicerBeamA.prototype = Object.create(target.MolecularSlicerBeamL.prototype);
    MolecularSlicerBeamA.prototype.constructor = MolecularSlicerBeamA;

    //Dice / set-damage pools by turns charged - kept in step with maxDiceArray +
    //setDamageArray on MolecularSlicerBeamA in customs.php. Everything else about the two-pool
    //allocation is inherited from MolecularSlicerBeamL (molecular.js).
    MolecularSlicerBeamA.prototype.slicerPools = {
    	1: { dice: 8, set: 12 },
    	2: { dice: 12, set: 24 },
    	3: { dice: 16, set: 36 }
    };

    MolecularSlicerBeamA.prototype.getPools = function () {
    	let turns = Math.min(3, Math.max(1, this.turnsloaded));
    	//Mode 2 is capped at two turns' output; mirrored server-side by getEffectiveTurnsLoaded().
    	if (this.firingMode == 2) turns = Math.min(2, turns);
    	if(window.gamedata.gamephase == -2) turns = 3; //Always max charge in gamelobby.	    
    	return this.slicerPools[turns];
    };

    MolecularSlicerBeamA.prototype.initializationUpdate = function () {
    	this.fireControl = this.fireControlArray[this.firingMode]; //reset

    	//Pool sizes and the damage readout (including the mode-2 cap) all come out of
    	//getPools(), so the base implementation covers them.
    	window.MolecularSlicerBeamL.prototype.initializationUpdate.call(this);

    	//Piercing Mode at 1 or 2 turn charge doesn't get -20% hitchance
    	//if(this.turnsloaded < 3 && (this.firingMode == 1 || this.firingMode == 3)){
    	if(this.turnsloaded < 3 && this.firingMode == 1){
    		this.data["Fire control (fighter/med/cap)"] = '0/10/20';
    	}

    	return this;
    };

    MolecularSlicerBeamA.prototype.calculateSpecialHitChanceMod = function (shooter: Ship, target: Ship, calledid: Any) {
    	let mod = 0;
    	//Check fireOrders length and deduct (length -1 *5)
    	let currentShots = this.fireOrders.length; //
    	mod -= Math.max(0, currentShots); //This is called when considering the NEXT shot.  So can just use current length as mod.

    	//if (this.turnsloaded < 3 && (this.firingMode == 1 || this.firingMode == 3)) mod += 4;
    	if (this.turnsloaded < 3 && this.firingMode == 1) mod += 4;	

        if(target.flight &&  calledid && calledid !== -1){ //Has fireorder against fighter unit, and is a called shot
            mod += 8; //CalledShotmod is -8, so just compensate for that.            
        }

    	return mod;
    };

    // A inherits doMultipleFireOrders from L now that L handles grouping and delegation.
    // We only need to override isLegalToFireMode.
    MolecularSlicerBeamA.prototype.isLegalToFireMode = function (shooter: Ship) {
    	if (this.turnsloaded >= 3) {
    		const currentMode = this.firingMode;

    		for (let i = this.fireOrders.length - 1; i >= 0; i--) {
    			//Self-intercept orders are defensive and carry whatever mode the weapon happened
    			//to be set to when declared - not a mode commitment, so skip them.
    			if (this.fireOrders[i].type === "selfIntercept") continue;

    			const existingMode = this.fireOrders[i].firingMode;

    			//const existingPiercing = (existingMode === 1 || existingMode === 3);
    			//const currentPiercing = (currentMode === 1 || currentMode === 3);
    			const existingPiercing = existingMode === 1;
    			const currentPiercing = currentMode === 1;

    			if (existingPiercing !== currentPiercing) {
    				(confirm as Any).error("You cannot mix Piercing and Raking modes whilst at full charge.");
    				return false;
    			}
    		}
    	}
    	return true;
    };

    MolecularSlicerBeamA.prototype.removeMultiModeSplit = function (ship: Ship, target: Ship) {

    	let removed = false;

    	if (target) {
    		// Search from newest → oldest
    		for (let i = this.fireOrders.length - 1; i >= 0; i--) {
    			const fireOrder = this.fireOrders[i];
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
    			if (this.fireOrders[i].type === "selfIntercept") continue;
    			this.fireOrders.splice(i, 1);
    			removed = true;
    			break;
    		}
    	}

    	// Always fire the events if something was removed
    	if (removed) {
    		(legacyBareGlobal('webglScene') as Any).customEvent('SystemDataChanged', { ship: ship, system: this });
    		(legacyBareGlobal('webglScene') as Any).customEvent('SplitOrderRemoved', { shooter: ship, target: target });
    	}
    };

    MolecularSlicerBeamA.prototype.removeAllMultiModeSplit = function (ship: Ship) {

    	for (let i = this.fireOrders.length - 1; i >= 0; i--) {
    		this.fireOrders.splice(i, 1); // Remove the specific fire order

    	}

    	(legacyBareGlobal('webglScene') as Any).customEvent('SystemDataChanged', { ship: ship, system: this });
    };

    return { CustomHeavyMatterCannon, CustomLightMatterCannon, CustomLightMatterCannonF, CustomMatterStream, CustomGatlingMattergunLight, CustomGatlingMattergunMedium, CustomGatlingMattergunHeavy, CustomPulsarLaser, Hlpa, Mlpa, CustomPhaseDisruptor, CustomLtPhaseDisruptorShip, CustomMphasedBeamAcc, CustomLtPolarityPulsar, CustomMedPolarityPulsar, CustomHeavyPolarityPulsar, CustomLtPhaseDisruptor, CustomPhaseSweeper, CustomERLightPBeam, CustomBPALight, CustomBPAMedium, CustomBPAHeavy, CustomIndustrialGrappler, CustomMiningCutter, CustomLightOMissileRack, CustomLightSoMissileRack, CustomLightSMissileRack, GromeLgtRailgun, GromeMedRailgun, GromeHvyRailgun, CustomLtParticleCutter, CustomEarlyLtParticleCutter, GaimPhotonBomb, TestLaser, FtrDefenseGun, WarLance, LightLaserLance, ImpRapidGatling, GaussRifle, HeavyGaussRifle, OrieniFlakArray, HvyGraviticBolt, BoltRailgun, EarlyParticleCannon, LightParticleGun, ChargedParticleGun, InterceptorArray, HvyPlasmaGunFtr, FusionGun, HeavySlugCannon, AttackLaser, MolecularSlicerBeamA };
}
