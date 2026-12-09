// Port of client/model/weapon/customEscalation.js (Escalation Wars custom weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
import type { WeaponData } from '../../types/system';
import { legacyPrototype, legacyBareGlobal } from '../../legacyCompat';
import type { Ship } from '../ship';
import type { ShipSystem, Weapon } from '../shipSystem';
import type { FireOrder } from '../../types/entries';
import type { Offset } from '../hexagon/Offset';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createCustomEscalationClasses(target: Window) {
    class EWRocketLauncher extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWRocketLauncher, ['constructor']);

    class EWDualRocketLauncher extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWDualRocketLauncher, ['constructor']);

    //var EWGraviticTractingRod = function  EWGraviticTractingRod(json, ship) {
    //    Weapon.call(this, json, ship);
    //};
    //EWGraviticTractingRod.prototype = Object.create(Weapon.prototype);
    //EWGraviticTractingRod.prototype.constructor =  EWGraviticTractingRod;

    class EWTwinLaserCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWTwinLaserCannon, ['constructor']);

    class EWHeavyPointPlasmaGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWHeavyPointPlasmaGun, ['constructor']);

    class EWParticleGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWParticleGun, ['constructor']);

    class EWLightParticleGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWLightParticleGun, ['constructor']);

    class EWParticleLance extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWParticleLance, ['constructor']);

    class EWHeavyRocketLauncher extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWHeavyRocketLauncher, ['constructor']);

    class EWRangedHeavyRocketLauncher extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWRangedHeavyRocketLauncher, ['constructor']);

    class EWPointPlasmaGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWPointPlasmaGun, ['constructor']);

    class EWHeavyPlasmaGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWHeavyPlasmaGun, ['constructor']);

    class EWLightLaserBeam extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWLightLaserBeam, ['constructor']);

    class EWOMissileRack extends target.MissileLauncher {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWOMissileRack, ['constructor']);

    class EWGatlingLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWGatlingLaser, ['constructor']);

    class EWHeavyGatlingLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWHeavyGatlingLaser, ['constructor']);

    class EWPlasmaGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWPlasmaGun, ['constructor']);

    class EWUltralightPlasmaGun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWUltralightPlasmaGun, ['constructor']);

    class EWParticleMaul extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWParticleMaul, ['constructor']);

    class EWGatlingParticleBeam extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWGatlingParticleBeam, ['constructor']);

    class EWFighterTorpedoLauncher extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWFighterTorpedoLauncher, ['constructor']);

    class EWLightPlasmaMine extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWLightPlasmaMine, ['constructor']);

    class EWPlasmaMine extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWPlasmaMine, ['constructor']);

    class EWRangedRocketLauncher extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWRangedRocketLauncher, ['constructor']);

    class EWRangedDualRocketLauncher extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWRangedDualRocketLauncher, ['constructor']);

    class EWLightGaussCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWLightGaussCannon, ['constructor']);

    class EWPlasmaArc extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWPlasmaArc, ['constructor']);

    class EWElectronPolarizer extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWElectronPolarizer, ['constructor']);

    class EWEMTorpedo extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override calculateSpecialRangePenalty(distance: number) {
            let distancePenalized = Math.max(0,distance - 20); //ignore first 20 hexes
            let rangePenalty = this.rangePenalty * distancePenalized;
            return rangePenalty;
        }
    }
    legacyPrototype(EWEMTorpedo, ['constructor', 'calculateSpecialRangePenalty']);

    class EWEarlyRailgun extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWEarlyRailgun, ['constructor']);

    class EWRangedDualHeavyRocketLauncher extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWRangedDualHeavyRocketLauncher, ['constructor']);

    class EWDefenseLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWDefenseLaser, ['constructor']);

    class EWDefenseLaser2 extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWDefenseLaser2, ['constructor']);

    class EWNuclearTorpedo extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWNuclearTorpedo, ['constructor']);

    class EWNuclearMine extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWNuclearMine, ['constructor']);

    class EWRangedNuclearTorpedo extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWRangedNuclearTorpedo, ['constructor']);

    class EWLaserBolt extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWLaserBolt, ['constructor']);

    class EWDualLaserBolt extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWDualLaserBolt, ['constructor']);

    class EWRoyalLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWRoyalLaser, ['constructor']);

    class EWSovereignLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWSovereignLaser, ['constructor']);

    const EWPulseTorpedo: Any = function  EWPulseTorpedo(this: Any, json: WeaponData, ship: Ship) {
        window.Weapon.init(this, json, ship);
    };
    EWPulseTorpedo.prototype = Object.create(target.Weapon.prototype);

    class EWLaserBoltFtr extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWLaserBoltFtr, ['constructor']);

    class EWProtoMedLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWProtoMedLaser, ['constructor']);

    class EWHETLaser extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWHETLaser, ['constructor']);







    class EWGraviticTractingRod extends target.Gravitic {
        declare moveDistance: number;
        declare target?: Ship; //the ship the rod's first order targets
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override calculateSpecialHitChanceMod(shooter: Ship, target: Ship) {
        	let mod = 0;

            if(target.gravitic || target.factionAge >= 3) mod = -3; //-15% to hit gravitic and/or Ancient targets.    

            if(shooter.team == target.team){
                let distance = window.mathlib.getDistanceBetweenShipsInHex(shooter, target).toFixed(2);        
                let rangePenalty = legacyBareGlobal('weaponManager').calculateRangePenalty(distance as unknown as number, this); // TYPE-ODDITY: distance is a toFixed string (coerced by the arithmetic)
                mod += rangePenalty; //refund range penalty for friendly units since OEW lock on allies not possible.
            }    

        	return mod; 
        }

        override initializationUpdate() {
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
                    legacyBareGlobal('webglScene').customEvent("RemoveTargetedHexagonInArc", {target: this.target, system: this});
                }                
            } 

            return this;
        }

        override doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem) {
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

            legacyBareGlobal('webglScene').customEvent("ShowTargetedHexagonInArc", {shooter: shooter, target: target, system: this});
            this.hextarget = true; //switch gravNet from shipTarget mode to hexTarget mode.

            return fireOrdersArray as unknown as FireOrder[]; // Return all fire orders (TYPE-ODDITY: client-built order literals, as GravityNet)
        }

        override doMultipleHexFireOrders(shooter: Ship, hexpos: Offset) { //weaponManager.targetHex passes an Offset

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
                legacyBareGlobal('webglScene').customEvent("RemoveTargetedHexagonInArc", {target: this.target, system: this}); 
            }
            return fireOrdersArray as unknown as FireOrder[]; // Return all fire orders (TYPE-ODDITY: client-built order literals, as GravityNet)
        }

        validateTargetMoveHex(hexpos: Offset, maxmoverange: number) { //function to validate desired target movement hex, will check LOS from target ship to move hex and range and make sure no collisions occur.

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
                    const mathlib: Any = window.mathlib; // Any: reads a mathlib method that does not exist
                    let loSBlocked = mathlib.checkLineOfSight(targetShipHex, targetMoveHex, blockedHexes);
                    if(!loSBlocked && !blockedHexes.some((blocked) => blocked.q === targetMoveHex.q && blocked.r === targetMoveHex.r)){//make sure hexpos is a not a blocked hex and LOS is not blocked      
                        valid = true ;  
                    }    
                }                 
            }

            return valid;
        }

        override checkFinished() {
        	if(this.fireOrders.length > 1) return true;
            return false;
        }
    }
    legacyPrototype(EWGraviticTractingRod, ['constructor', 'calculateSpecialHitChanceMod', 'initializationUpdate', 'doMultipleFireOrders', 'doMultipleHexFireOrders', 'validateTargetMoveHex', 'checkFinished']);

    class ChoukaMineLauncher extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
        	let ship = this.ship;	
            if (this.fireOrders.length > 0) {					
        		let aFireOrder = this.fireOrders[0]; 
        		if(aFireOrder)	aFireOrder.damageclass = 'MultiModeHex';
        	}			        
        	return this;
        }

        override getModeNameForEnemy(fireOrder: FireOrder) {
        	return "Mine";
        }
    }
    //See BallisticMineLauncher.multiModeHexIcon - shows the mine-type name on the ballistic icon.
    ChoukaMineLauncher.prototype.multiModeHexIcon = true;
    legacyPrototype(ChoukaMineLauncher, ['constructor', 'multiModeHexIcon', 'initializationUpdate', 'getModeNameForEnemy']);

    class EWFlakBattery extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        //EWFlakBattery.prototype.initializationUpdate = function () {
        //    this.data['Range'] = this.range;
        //    return this;
        override initializationUpdate() {
            const rangeCrit = window.shipManager.criticals.countCriticalOnTurn(this, "ReducedRangeValue", window.gamedata.turn);
            if (rangeCrit > 0) this.range = 1;
            this.data['Range'] = this.range;
            return this;
        }
    }
    legacyPrototype(EWFlakBattery, ['constructor', 'initializationUpdate']);

    class EWEMLaser extends target.Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWEMLaser, ['constructor']);

    class EWHvyEMLaser extends target.Laser {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EWHvyEMLaser, ['constructor']);

    return { EWRocketLauncher, EWDualRocketLauncher, EWTwinLaserCannon, EWHeavyPointPlasmaGun, EWParticleGun, EWLightParticleGun, EWParticleLance, EWHeavyRocketLauncher, EWRangedHeavyRocketLauncher, EWPointPlasmaGun, EWHeavyPlasmaGun, EWLightLaserBeam, EWOMissileRack, EWGatlingLaser, EWHeavyGatlingLaser, EWPlasmaGun, EWUltralightPlasmaGun, EWParticleMaul, EWGatlingParticleBeam, EWFighterTorpedoLauncher, EWLightPlasmaMine, EWPlasmaMine, EWRangedRocketLauncher, EWRangedDualRocketLauncher, EWLightGaussCannon, EWPlasmaArc, EWElectronPolarizer, EWEMTorpedo, EWEarlyRailgun, EWRangedDualHeavyRocketLauncher, EWDefenseLaser, EWDefenseLaser2, EWNuclearTorpedo, EWNuclearMine, EWRangedNuclearTorpedo, EWLaserBolt, EWDualLaserBolt, EWRoyalLaser, EWSovereignLaser, EWPulseTorpedo, EWLaserBoltFtr, EWProtoMedLaser, EWHETLaser, EWGraviticTractingRod, ChoukaMineLauncher, EWFlakBattery, EWEMLaser, EWHvyEMLaser };
}
