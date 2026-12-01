// Port of client/model/weapon/customEscalation.js (Escalation Wars custom weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
import { legacyBareGlobal } from '../../legacyCompat';
import type { Ship } from '../ship';
import type { ShipSystem } from '../shipSystem';
import type { FireOrder } from '../../types/entries';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createCustomEscalationClasses(target: Window): Record<string, Any> {
    const EWRocketLauncher: Any = function  EWRocketLauncher(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWRocketLauncher.prototype = Object.create(target.Weapon.prototype);
    EWRocketLauncher.prototype.constructor =  EWRocketLauncher;

    const EWDualRocketLauncher: Any = function  EWDualRocketLauncher(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWDualRocketLauncher.prototype = Object.create(target.Weapon.prototype);
    EWDualRocketLauncher.prototype.constructor =  EWDualRocketLauncher;

    //var EWGraviticTractingRod = function  EWGraviticTractingRod(json, ship) {
    //    Weapon.call(this, json, ship);
    //};
    //EWGraviticTractingRod.prototype = Object.create(Weapon.prototype);
    //EWGraviticTractingRod.prototype.constructor =  EWGraviticTractingRod;

    const EWTwinLaserCannon: Any = function  EWTwinLaserCannon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWTwinLaserCannon.prototype = Object.create(target.Weapon.prototype);
    EWTwinLaserCannon.prototype.constructor =  EWTwinLaserCannon;

    const EWHeavyPointPlasmaGun: Any = function  EWHeavyPointPlasmaGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWHeavyPointPlasmaGun.prototype = Object.create(target.Weapon.prototype);
    EWHeavyPointPlasmaGun.prototype.constructor =  EWHeavyPointPlasmaGun;

    const EWParticleGun: Any = function  EWParticleGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWParticleGun.prototype = Object.create(target.Weapon.prototype);
    EWParticleGun.prototype.constructor =  EWParticleGun;

    const EWLightParticleGun: Any = function  EWLightParticleGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWLightParticleGun.prototype = Object.create(target.Weapon.prototype);
    EWLightParticleGun.prototype.constructor =  EWLightParticleGun;

    const EWParticleLance: Any = function  EWParticleLance(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWParticleLance.prototype = Object.create(target.Weapon.prototype);
    EWParticleLance.prototype.constructor =  EWParticleLance;

    const EWHeavyRocketLauncher: Any = function  EWHeavyRocketLauncher(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWHeavyRocketLauncher.prototype = Object.create(target.Weapon.prototype);
    EWHeavyRocketLauncher.prototype.constructor =  EWHeavyRocketLauncher;

    const EWRangedHeavyRocketLauncher: Any = function  EWRangedHeavyRocketLauncher(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWRangedHeavyRocketLauncher.prototype = Object.create(target.Weapon.prototype);
    EWRangedHeavyRocketLauncher.prototype.constructor =  EWRangedHeavyRocketLauncher;

    const EWPointPlasmaGun: Any = function  EWPointPlasmaGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWPointPlasmaGun.prototype = Object.create(target.Weapon.prototype);
    EWPointPlasmaGun.prototype.constructor =  EWPointPlasmaGun;

    const EWHeavyPlasmaGun: Any = function  EWHeavyPlasmaGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWHeavyPlasmaGun.prototype = Object.create(target.Weapon.prototype);
    EWHeavyPlasmaGun.prototype.constructor =  EWHeavyPlasmaGun;

    const EWLightLaserBeam: Any = function  EWLightLaserBeam(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWLightLaserBeam.prototype = Object.create(target.Weapon.prototype);
    EWLightLaserBeam.prototype.constructor =  EWLightLaserBeam;

    const EWOMissileRack: Any = function  EWOMissileRack(this: Any, json: Any, ship: Ship) {
        window.MissileLauncher.call(this, json, ship);
    };
    EWOMissileRack.prototype = Object.create(target.MissileLauncher.prototype);
    EWOMissileRack.prototype.constructor =  EWOMissileRack;

    const EWGatlingLaser: Any = function  EWGatlingLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWGatlingLaser.prototype = Object.create(target.Weapon.prototype);
    EWGatlingLaser.prototype.constructor =  EWGatlingLaser;

    const EWHeavyGatlingLaser: Any = function  EWHeavyGatlingLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWHeavyGatlingLaser.prototype = Object.create(target.Weapon.prototype);
    EWHeavyGatlingLaser.prototype.constructor =  EWHeavyGatlingLaser;

    const EWPlasmaGun: Any = function  EWPlasmaGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWPlasmaGun.prototype = Object.create(target.Weapon.prototype);
    EWPlasmaGun.prototype.constructor =  EWPlasmaGun;

    const EWUltralightPlasmaGun: Any = function  EWUltralightPlasmaGun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWUltralightPlasmaGun.prototype = Object.create(target.Weapon.prototype);
    EWUltralightPlasmaGun.prototype.constructor =  EWUltralightPlasmaGun;

    const EWParticleMaul: Any = function  EWParticleMaul(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWParticleMaul.prototype = Object.create(target.Weapon.prototype);
    EWParticleMaul.prototype.constructor =  EWParticleMaul;

    const EWGatlingParticleBeam: Any = function  EWGatlingParticleBeam(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWGatlingParticleBeam.prototype = Object.create(target.Weapon.prototype);
    EWGatlingParticleBeam.prototype.constructor =  EWGatlingParticleBeam;

    const EWFighterTorpedoLauncher: Any = function  EWFighterTorpedoLauncher(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWFighterTorpedoLauncher.prototype = Object.create(target.Weapon.prototype);
    EWFighterTorpedoLauncher.prototype.constructor =  EWFighterTorpedoLauncher;

    const EWLightPlasmaMine: Any = function  EWLightPlasmaMine(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWLightPlasmaMine.prototype = Object.create(target.Weapon.prototype);
    EWLightPlasmaMine.prototype.constructor =  EWLightPlasmaMine;

    const EWPlasmaMine: Any = function  EWPlasmaMine(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWPlasmaMine.prototype = Object.create(target.Weapon.prototype);
    EWPlasmaMine.prototype.constructor =  EWPlasmaMine;

    const EWRangedRocketLauncher: Any = function  EWRangedRocketLauncher(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWRangedRocketLauncher.prototype = Object.create(target.Weapon.prototype);
    EWRangedRocketLauncher.prototype.constructor =  EWRangedRocketLauncher;

    const EWRangedDualRocketLauncher: Any = function  EWRangedDualRocketLauncher(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWRangedDualRocketLauncher.prototype = Object.create(target.Weapon.prototype);
    EWRangedDualRocketLauncher.prototype.constructor =  EWRangedDualRocketLauncher;

    const EWLightGaussCannon: Any = function  EWLightGaussCannon(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWLightGaussCannon.prototype = Object.create(target.Weapon.prototype);
    EWLightGaussCannon.prototype.constructor =  EWLightGaussCannon;

    const EWPlasmaArc: Any = function  EWPlasmaArc(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWPlasmaArc.prototype = Object.create(target.Weapon.prototype);
    EWPlasmaArc.prototype.constructor =  EWPlasmaArc;

    const EWElectronPolarizer: Any = function  EWElectronPolarizer(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWElectronPolarizer.prototype = Object.create(target.Weapon.prototype);
    EWElectronPolarizer.prototype.constructor =  EWElectronPolarizer;

    const EWEMTorpedo: Any = function  EWEMTorpedo(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWEMTorpedo.prototype = Object.create(target.Weapon.prototype);
    EWEMTorpedo.prototype.constructor =  EWEMTorpedo;
    EWEMTorpedo.prototype.calculateSpecialRangePenalty = function (distance: Any) {
        let distancePenalized = Math.max(0,distance - 20); //ignore first 20 hexes
        let rangePenalty = this.rangePenalty * distancePenalized;
        return rangePenalty;
    };

    const EWEarlyRailgun: Any = function  EWEarlyRailgun(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWEarlyRailgun.prototype = Object.create(target.Weapon.prototype);
    EWEarlyRailgun.prototype.constructor =  EWEarlyRailgun;

    const EWRangedDualHeavyRocketLauncher: Any = function  EWRangedDualHeavyRocketLauncher(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWRangedDualHeavyRocketLauncher.prototype = Object.create(target.Weapon.prototype);
    EWRangedDualHeavyRocketLauncher.prototype.constructor =  EWRangedDualHeavyRocketLauncher;

    const EWDefenseLaser: Any = function  EWDefenseLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWDefenseLaser.prototype = Object.create(target.Weapon.prototype);
    EWDefenseLaser.prototype.constructor =  EWDefenseLaser;

    const EWDefenseLaser2: Any = function  EWDefenseLaser2(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWDefenseLaser2.prototype = Object.create(target.Weapon.prototype);
    EWDefenseLaser2.prototype.constructor =  EWDefenseLaser2;

    const EWNuclearTorpedo: Any = function  EWNuclearTorpedo(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWNuclearTorpedo.prototype = Object.create(target.Weapon.prototype);
    EWNuclearTorpedo.prototype.constructor =  EWNuclearTorpedo;

    const EWNuclearMine: Any = function  EWNuclearMine(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWNuclearMine.prototype = Object.create(target.Weapon.prototype);
    EWNuclearMine.prototype.constructor =  EWNuclearMine;

    const EWRangedNuclearTorpedo: Any = function  EWRangedNuclearTorpedo(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWRangedNuclearTorpedo.prototype = Object.create(target.Weapon.prototype);
    EWRangedNuclearTorpedo.prototype.constructor =  EWRangedNuclearTorpedo;

    const EWLaserBolt: Any = function  EWLaserBolt(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWLaserBolt.prototype = Object.create(target.Weapon.prototype);
    EWLaserBolt.prototype.constructor =  EWLaserBolt;

    const EWDualLaserBolt: Any = function  EWDualLaserBolt(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWDualLaserBolt.prototype = Object.create(target.Weapon.prototype);
    EWDualLaserBolt.prototype.constructor =  EWDualLaserBolt;

    const EWRoyalLaser: Any = function  EWRoyalLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWRoyalLaser.prototype = Object.create(target.Weapon.prototype);
    EWRoyalLaser.prototype.constructor =  EWRoyalLaser;

    const EWSovereignLaser: Any = function  EWSovereignLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWSovereignLaser.prototype = Object.create(target.Weapon.prototype);
    EWSovereignLaser.prototype.constructor =  EWSovereignLaser;

    const EWPulseTorpedo: Any = function  EWPulseTorpedo(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWPulseTorpedo.prototype = Object.create(target.Weapon.prototype);

    const EWLaserBoltFtr: Any = function  EWLaserBoltFtr(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWLaserBoltFtr.prototype = Object.create(target.Weapon.prototype);
    EWLaserBoltFtr.prototype.constructor =  EWLaserBoltFtr;

    const EWProtoMedLaser: Any = function  EWProtoMedLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWProtoMedLaser.prototype = Object.create(target.Weapon.prototype);
    EWProtoMedLaser.prototype.constructor =  EWProtoMedLaser;

    const EWHETLaser: Any = function  EWHETLaser(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWHETLaser.prototype = Object.create(target.Weapon.prototype);
    EWHETLaser.prototype.constructor =  EWHETLaser;







    const EWGraviticTractingRod: Any = function EWGraviticTractingRod(this: Any, json: Any, ship: Ship) {
        window.Gravitic.call(this, json, ship);
    };
    EWGraviticTractingRod.prototype = Object.create(target.Gravitic.prototype);
    EWGraviticTractingRod.prototype.constructor = EWGraviticTractingRod;

    EWGraviticTractingRod.prototype.calculateSpecialHitChanceMod = function (shooter: Ship, target: Ship) {
    	let mod = 0;

        if(target.gravitic || target.factionAge >= 3) mod = -3; //-15% to hit gravitic and/or Ancient targets.    

        if(shooter.team == target.team){
            let distance = window.mathlib.getDistanceBetweenShipsInHex(shooter, target).toFixed(2);        
            let rangePenalty = (legacyBareGlobal('weaponManager') as Any).calculateRangePenalty(distance, this);
            mod += rangePenalty; //refund range penalty for friendly units since OEW lock on allies not possible.
        }    

    	return mod; 
    };

    EWGraviticTractingRod.prototype.initializationUpdate = function() {
        if(window.gamedata.gamephase == 1 || window.gamedata.gamephase == 5){ //update weapon data field to show this gravity net's max movement distance or return to TBD
            this.data["Move Distance"] = this.moveDistance;
        } 
        if (this.fireOrders.length > 0) {
            this.hextarget = true;
            this.ignoresLoS = false;


        }else{
            this.hextarget = false;
            this.ignoresLoS = false; 
            if(this.target){   
                (legacyBareGlobal('webglScene') as Any).customEvent("RemoveTargetedHexagonInArc", {target: this.target, system: this});
            }                
        } 

        return this;
    };

    EWGraviticTractingRod.prototype.doMultipleFireOrders = function (shooter: Ship, target: Ship, system: ShipSystem) {
        let shotsOnTarget = 1; //we're only ever allocating one shot at a time for this weapon in Split mode.

        if (this.fireOrders.length > 0) {
            return;
        } 

        let fireOrdersArray = []; // Store multiple fire orders

        for (let s = 0; s < shotsOnTarget; s++) {
            let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
            let calledid = -1; //No called shots.     

            let chance = window.weaponManager.calculateHitChange(shooter, target, this, calledid).hitChance;
            if(chance < 1) continue;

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
        }

        (legacyBareGlobal('webglScene') as Any).customEvent("ShowTargetedHexagonInArc", {shooter: shooter, target: target, system: this});
        this.hextarget = true; //switch gravNet from shipTarget mode to hexTarget mode.

        return fireOrdersArray; // Return all fire orders
    };    

    EWGraviticTractingRod.prototype.doMultipleHexFireOrders = function (shooter: Ship, hexpos: Any) {

        let shotsOnTarget = 1; //we're only ever allocating one shot at a time for this weapon in Split mode.

        if (this.fireOrders.length > 1) {
            return;
        }         
        let targetMoveHexValid = this.validateTargetMoveHex(hexpos, this.moveDistance);

        let fireOrdersArray = []; // Store multiple fire orders

        if(targetMoveHexValid){
            for (let s = 0; s < shotsOnTarget; s++) {
                    let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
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
                        damageclass: 'tractingRodMoveHex', 
                        notes: "split"                
                    };
                fireOrdersArray.push(fire);
            }  
            (legacyBareGlobal('webglScene') as Any).customEvent("RemoveTargetedHexagonInArc", {target: this.target, system: this}); 
        }
        return fireOrdersArray; // Return all fire orders
    };  

    EWGraviticTractingRod.prototype.validateTargetMoveHex = function(hexpos: Any, maxmoverange: Any){ //function to validate desired target movement hex, will check LOS from target ship to move hex and range and make sure no collisions occur.

        //get gravNetTargetHex to check range and LOS for gravNetTargetMovementHex
        //Target of grav net which will be used as shooter for grav net target hex.
        let valid = false; //default to false
        let tractingRodTargetFireOrder = this.fireOrders[0];//get fireorder of grav net firing ship (So we can use it's hex as fireing hex), this should always be the first fire order
        if (tractingRodTargetFireOrder){	// check that the grav net firing ship set a fire order
            let targetShip = window.gamedata.getShip(tractingRodTargetFireOrder.targetid);
            let targetShipHex = window.shipManager.getShipPosition(targetShip);
            let targetMoveHex = hexpos;
            let dist = targetShipHex.distanceTo(targetMoveHex);
            if(dist <= maxmoverange){            
                //var blockedHexes = weaponManager.getBlockedHexes();
    	        let blockedHexes = window.gamedata.blockedHexes; //Are there any blocked hexes, no point checking if no.             
                // legacy calls a mathlib function that doesn't exist (always throws); the local name keeps legacy's
                // error message ("mathlib.checkLineOfSight is not a function", not "window.mathlib...")
                const mathlib: Any = window.mathlib;
                let loSBlocked = mathlib.checkLineOfSight(targetShipHex, targetMoveHex, blockedHexes);
                if(!loSBlocked && !blockedHexes.some((blocked) => blocked.q === targetMoveHex.q && blocked.r === targetMoveHex.r)){//make sure hexpos is a not a blocked hex and LOS is not blocked      
                    valid = true ;  
                }    
            }                 
        }

        return valid;
    };             

    EWGraviticTractingRod.prototype.checkFinished = function () {
    	if(this.fireOrders.length > 1) return true;
        return false;
    };

    const ChoukaMineLauncher: Any = function ChoukaMineLauncher(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    ChoukaMineLauncher.prototype = Object.create(target.Weapon.prototype);
    ChoukaMineLauncher.prototype.constructor = ChoukaMineLauncher;

    //See BallisticMineLauncher.multiModeHexIcon - shows the mine-type name on the ballistic icon.
    ChoukaMineLauncher.prototype.multiModeHexIcon = true;

    ChoukaMineLauncher.prototype.initializationUpdate = function() {
    	let ship = this.ship;	
        if (this.fireOrders.length > 0) {					
    		let aFireOrder = this.fireOrders[0]; 
    		if(aFireOrder)	aFireOrder.damageclass = 'MultiModeHex';
    	}			        
    	return this;
    };

    ChoukaMineLauncher.prototype.getModeNameForEnemy = function (fireOrder: FireOrder) {
    	return "Mine";
    };

    const EWFlakBattery: Any = function EWFlakBattery(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    EWFlakBattery.prototype = Object.create(target.Weapon.prototype);
    EWFlakBattery.prototype.constructor = EWFlakBattery;
    //EWFlakBattery.prototype.initializationUpdate = function () {
    //    this.data['Range'] = this.range;
    //    return this;
    EWFlakBattery.prototype.initializationUpdate = function () {
        const rangeCrit = window.shipManager.criticals.countCriticalOnTurn(this, "ReducedRangeValue", window.gamedata.turn);
        if (rangeCrit > 0) this.range = 1;
        this.data['Range'] = this.range;
        return this;
    };

    const EWEMLaser: Any = function  EWEMLaser(this: Any, json: Any, ship: Ship) {
        window.Laser.call(this, json, ship);
    };
    EWEMLaser.prototype = Object.create(target.Laser.prototype);
    EWEMLaser.prototype.constructor =  EWEMLaser;

    const EWHvyEMLaser: Any = function  EWHvyEMLaser(this: Any, json: Any, ship: Ship) {
        window.Laser.call(this, json, ship);
    };
    EWHvyEMLaser.prototype = Object.create(target.Laser.prototype);
    EWHvyEMLaser.prototype.constructor =  EWHvyEMLaser;

    return { EWRocketLauncher, EWDualRocketLauncher, EWTwinLaserCannon, EWHeavyPointPlasmaGun, EWParticleGun, EWLightParticleGun, EWParticleLance, EWHeavyRocketLauncher, EWRangedHeavyRocketLauncher, EWPointPlasmaGun, EWHeavyPlasmaGun, EWLightLaserBeam, EWOMissileRack, EWGatlingLaser, EWHeavyGatlingLaser, EWPlasmaGun, EWUltralightPlasmaGun, EWParticleMaul, EWGatlingParticleBeam, EWFighterTorpedoLauncher, EWLightPlasmaMine, EWPlasmaMine, EWRangedRocketLauncher, EWRangedDualRocketLauncher, EWLightGaussCannon, EWPlasmaArc, EWElectronPolarizer, EWEMTorpedo, EWEarlyRailgun, EWRangedDualHeavyRocketLauncher, EWDefenseLaser, EWDefenseLaser2, EWNuclearTorpedo, EWNuclearMine, EWRangedNuclearTorpedo, EWLaserBolt, EWDualLaserBolt, EWRoyalLaser, EWSovereignLaser, EWPulseTorpedo, EWLaserBoltFtr, EWProtoMedLaser, EWHETLaser, EWGraviticTractingRod, ChoukaMineLauncher, EWFlakBattery, EWEMLaser, EWHvyEMLaser };
}
