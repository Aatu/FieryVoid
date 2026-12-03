// Port of client/model/weapon/missile.js (missile launchers; game and lobby). Every global the legacy file defined is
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
import type { FireOrder, PowerEntry } from '../../types/entries';
import { firstOf, valuesOf } from '../accessors';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createMissileClasses(target: Window) {

    class MissileLauncher extends target.Weapon {
        declare missileCount: number[]; // TYPE-ODDITY: no server class sends it; changeFiringMode reads it unguarded
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override getAmmo(fireOrder: FireOrder) {
            if (!window.mathlib.arrayIsEmpty(this.missileArray)) {
                let mode = this.firingMode;
                if (fireOrder) mode = fireOrder.mode;

                //console.log("returning ammo: " + this.missileArray[mode].name);
                return this.missileArray[mode];
            } else {
                return null;
            }
        }

        override changeFiringMode() {
            let mode = this.firingMode;

            let next = false;
            let nextround = false;
            let missileCount = this.missileCount || []; // ts-client-fixes: no server class sends missileCount; legacy threw here
            for (let i = 0; i < missileCount.length; i++) {
                if (next) {
                    if ((missileCount[i] as number) > 0) { // i < length
                        this.firingMode = i;
                        return;
                    } else {
                        if (i == missileCount.length - 1) {
                            if (nextround) {
                                this.firingMode = 1;
                                return;
                            }
                            nextround = true;
                            i = -1;
                        }
                    }
                }

                if (i == mode) next = true;
            }

            // ts-client-fixes: legacy wrapped this step in `while (true)` with no exit (the page froze); it is meant to run once:
            // the next firing mode, or back to the first.
            mode = this.firingMode + 1;
            if (this.firingModes[mode]) {
                this.firingMode = mode;
            } else {
                this.firingMode = 1;
            }
        }
    }
    legacyPrototype(MissileLauncher, ['constructor', 'getAmmo', 'changeFiringMode']);

    class SMissileRack extends MissileLauncher {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SMissileRack, ['constructor']);

    class SoMissileRack extends MissileLauncher {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override calculateSpecialRangePenalty(distance: number) { //Added here for KK Missile calculation only.  Not normally used.
            let distancePenalized = Math.max(0,distance - 15); //ignore first 15 hexes
            let rangePenalty = this.rangePenalty * distancePenalized;
            return rangePenalty;
        }
    }
    legacyPrototype(SoMissileRack, ['constructor', 'calculateSpecialRangePenalty']);

    class RMissileRack extends MissileLauncher {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(RMissileRack, ['constructor']);

    class LMissileRack extends MissileLauncher {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LMissileRack, ['constructor']);

    class LHMissileRack extends MissileLauncher {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LHMissileRack, ['constructor']);

    class BMissileRack extends MissileLauncher {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BMissileRack, ['constructor']);

    class FighterMissileRack extends MissileLauncher {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(FighterMissileRack, ['constructor']);

    class FighterTorpedoLauncher extends FighterMissileRack {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(FighterTorpedoLauncher, ['constructor']);

    class ReloadRack extends target.ShipSystem {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(ReloadRack, ['constructor']);

    class BombRack extends MissileLauncher {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BombRack, ['constructor']);

    class MultiMissileLauncher extends target.Ballistic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MultiMissileLauncher, ['constructor']);

    class MultiBombRack extends target.Ballistic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MultiBombRack, ['constructor']);

    class AMissileRack extends target.Ballistic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AMissileRack, ['constructor']);


    //this is actually a core (technical) system, not a weapon - but closely cooperates with weapons, hence placed here
    class AmmoMagazine extends target.ShipSystem {
        declare ammoUseArray: Record<string, number>; // set by the server JSON (empty: []); mode name -> rounds, rebuilt by the verify methods
        declare remainingAmmo: number; // set by the server JSON
        declare ammoSizeArray: Record<string, number>; // every AmmoMagazine sends both
        declare ammoCountArray: Record<string, number>;
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override doIndividualNotesTransfer() { //prepare individualNotesTransfer variable - if relevant for this particular system
            //transfer every round used as a separate entry, by mode name
        	this.individualNotesTransfer = [];
            let ammoKeysArray = Object.keys(this.ammoUseArray);
            for (let i = 0; i < ammoKeysArray.length; i++) {
        		let currAmmoKey = ammoKeysArray[i]!;
                let currAmmoUsed = this.ammoUseArray[currAmmoKey] as number; // key from Object.keys
        		for (let j=0; j<currAmmoUsed; j++){
        		    this.individualNotesTransfer.push(currAmmoKey);
                }
        	}
        	return true;
        }

        override doVerifyAmmoUsage(currShip: Ship) { //verify whether desired ammo usage is sustainable by rounds actually present in magazine
            let toReturn = true;
            let totalAmmoRequired = 0;
            this.ammoUseArray = [] as unknown as Record<string, number>; // TYPE-ODDITY: an array, then used as a mode-name map
            //loop through all weapons for current ship (appropriate to phase) - and check for ammo usage
            for (const currWeapon of valuesOf(currShip.systems) as Weapon[]) { // any system; checkAmmoMagazine picks the weapons
                //Manual interception (MANUAL_INTERCEPTION_PLAN.md §4.7c): a BALLISTIC rack may be
                //hand-assigned to intercept in the Firing phase, and every such order draws a round
                //(MissileLauncher::fireDefensively). Those orders sit outside the phase test below - which
                //only ever looked at ballistics in Initial Orders - so without counting them here the
                //client would happily commit six interceptors from a magazine holding two, and the server
                //would silently drop four.
                let interceptOnly = (window.gamedata.gamephase == 3) && (currWeapon.ballistic);
                if ( (currWeapon.checkAmmoMagazine) //this confirms both that it is a weapon and that it requires ammo
                    && ( ((window.gamedata.gamephase == 1) && (currWeapon.ballistic)) || ((window.gamedata.gamephase == 3) && (!currWeapon.ballistic)) || interceptOnly ) //appropriate phase - Initial for ballistics, Firing Declaration for direct fire, plus phase-3 interception by a ballistic
                ) {
                    //loop through firing orders
                    for (let fo = 0; fo < currWeapon.fireOrders.length; fo++) {
                        let currFireOrder = currWeapon.fireOrders[fo] as FireOrder; // fo < length
                        //On the intercept-only pass this weapon's launch orders are NOT ours to count -
                        //they belong to Initial Orders and were charged there.
                        if (interceptOnly && !(currFireOrder.type == 'intercept' && currFireOrder.turn == window.gamedata.turn)) continue;
        				if (currFireOrder.skipAmmoCheck) continue; // GTS_Triad
                        let modeName = currWeapon.firingModes[currFireOrder.firingMode];
                        //mark ammo drawn (particular ammo)
                        if(this.ammoUseArray[modeName]){
                            this.ammoUseArray[modeName] += 1;
                        }else{
                            this.ammoUseArray[modeName] = 1;
                        }
                        //mark ammo drawn (total capacity)
                        let ammoSize = this.ammoSizeArray[modeName] as number; // TYPE-ODDITY: a mode the magazine lacks reads undefined (NaN total)
                        totalAmmoRequired += ammoSize;
                    }
                }
            }
            //check total usage
            if (totalAmmoRequired > this.remainingAmmo) toReturn = false;
            //check every individual kind of missile, too
            let ammoKeysArray = Object.keys(this.ammoUseArray);
            for (let a = 0; a < ammoKeysArray.length; a++) {
                let currAmmoKey = ammoKeysArray[a]!;
                let ammoPresent = this.ammoCountArray[currAmmoKey] as number; // TYPE-ODDITY: as ammoSize (undefined < n is false)
                let ammoRequired = this.ammoUseArray[currAmmoKey] as number; // key from Object.keys
                if (ammoPresent < ammoRequired) toReturn = false;
            }
            return toReturn;
        }

        override doVerifyAmmoUsageFighter(currFighter: ShipSystem) { //verify whether desired ammo usage is sustainable by rounds actually present in magazine
            let toReturn = true;
            let totalAmmoRequired = 0;
            this.ammoUseArray = [] as unknown as Record<string, number>; // TYPE-ODDITY: an array, then used as a mode-name map
            //loop through all weapons for current ship (appropriate to phase) - and check for ammo usage
            for (const currWeapon of valuesOf(currFighter.systems) as Weapon[]) { // any craft system; checkAmmoMagazine picks the weapons
                //Manual interception (MANUAL_INTERCEPTION_PLAN.md §4.7c): a BALLISTIC rack may be
                //hand-assigned to intercept in the Firing phase, and every such order draws a round
                //(MissileLauncher::fireDefensively). Those orders sit outside the phase test below - which
                //only ever looked at ballistics in Initial Orders - so without counting them here the
                //client would happily commit six interceptors from a magazine holding two, and the server
                //would silently drop four.
                let interceptOnly = (window.gamedata.gamephase == 3) && (currWeapon.ballistic);
                if ( (currWeapon.checkAmmoMagazine) //this confirms both that it is a weapon and that it requires ammo
                    && ( ((window.gamedata.gamephase == 1) && (currWeapon.ballistic)) || ((window.gamedata.gamephase == 3) && (!currWeapon.ballistic)) || interceptOnly ) //appropriate phase - Initial for ballistics, Firing Declaration for direct fire, plus phase-3 interception by a ballistic
                ) {
                    //loop through firing orders
                    for (let fo = 0; fo < currWeapon.fireOrders.length; fo++) {
                        let currFireOrder = currWeapon.fireOrders[fo] as FireOrder; // fo < length
                        //On the intercept-only pass this weapon's launch orders are NOT ours to count -
                        //they belong to Initial Orders and were charged there.
                        if (interceptOnly && !(currFireOrder.type == 'intercept' && currFireOrder.turn == window.gamedata.turn)) continue;
                        let modeName = currWeapon.firingModes[currFireOrder.firingMode];
                        //mark ammo drawn (particular ammo)
                        if(this.ammoUseArray[modeName]){
                            this.ammoUseArray[modeName] += 1;
                        }else{
                            this.ammoUseArray[modeName] = 1;
                        }
                        //mark ammo drawn (total capacity)
                        let ammoSize = this.ammoSizeArray[modeName] as number; // TYPE-ODDITY: a mode the magazine lacks reads undefined (NaN total)
                        totalAmmoRequired += ammoSize;
                    }
                }
            }
            //check total usage
            if (totalAmmoRequired > this.remainingAmmo) toReturn = false;
            //check every individual kind of missile, too
            let ammoKeysArray = Object.keys(this.ammoUseArray);
            for (let a = 0; a < ammoKeysArray.length; a++) {
                let currAmmoKey = ammoKeysArray[a]!;
                let ammoPresent = this.ammoCountArray[currAmmoKey] as number; // TYPE-ODDITY: as ammoSize (undefined < n is false)
                let ammoRequired = this.ammoUseArray[currAmmoKey] as number; // key from Object.keys
                if (ammoPresent < ammoRequired) toReturn = false;
            }
            return toReturn;
        }
    }
    legacyPrototype(AmmoMagazine, ['constructor', 'doIndividualNotesTransfer', 'doVerifyAmmoUsage', 'doVerifyAmmoUsageFighter']);


    class AmmoMissileRackS extends target.Ballistic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override calculateSpecialRangePenalty(distance: number) { //Added here for Orieni KK Missile calculation only.
            let distancePenalized = Math.max(0,distance - 15); //ignore first 15 hexes
            let rangePenalty = this.rangePenalty * distancePenalized;

            return rangePenalty;
        }

         //For HARM Missile
        override calculateSpecialHitChanceMod(shooter: Ship, target: Ship, calledid?: number) {
        	let mod = 0;
        	mod = legacyBareGlobal('ew').getAllOEWandCCEW(target);
        	return mod; 
        }

        //For Intercept Missile, to allow Missile Racks to select canSelfIntercept in Firing phase.
        override canWeaponInterceptAtAll(weapon: Weapon) {
          let canIntercept = false;

          // Check if weapon intercept rating is greater than 0
          if (this.intercept > 0) {
            canIntercept = true;
          }else {
            // Check if any value in the interceptArray is greater than 0
            let interceptArray = Object.values(this.interceptArray as Record<string, number>); // read unguarded: racks carry one
            canIntercept = interceptArray.some((element: number) => element > 0);
          }
          return canIntercept;
        }
    }
    legacyPrototype(AmmoMissileRackS, ['constructor', 'calculateSpecialRangePenalty', 'calculateSpecialHitChanceMod', 'canWeaponInterceptAtAll']);


    class AmmoMissileRackSO extends AmmoMissileRackS {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AmmoMissileRackSO, ['constructor']);

    class AmmoMissileRackO extends AmmoMissileRackS {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AmmoMissileRackO, ['constructor']);

    class AmmoMissileRackL extends AmmoMissileRackS {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AmmoMissileRackL, ['constructor']);

    class AmmoMissileRackLH extends AmmoMissileRackS {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AmmoMissileRackLH, ['constructor']);

    class AmmoMissileRackR extends AmmoMissileRackS {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AmmoMissileRackR, ['constructor']);

    class AmmoMissileRackD extends AmmoMissileRackS {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AmmoMissileRackD, ['constructor']);

    class AmmoMissileRackB extends AmmoMissileRackS {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AmmoMissileRackB, ['constructor']);

    class AmmoMissileRackA extends AmmoMissileRackS {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AmmoMissileRackA, ['constructor']);

    class AmmoMissileRackG extends AmmoMissileRackS {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AmmoMissileRackG, ['constructor']);

    // GTS_Triad


    // GTS_Triad

    class AmmoMissileRackTriad extends AmmoMissileRackS {
        declare powerReqArray?: Record<string, number>; // set by the server JSON, only when not empty; mode -> power
        declare boostModeIndex: number | null; // set by the server JSON
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override changeFiringMode(mode: number) {
            AmmoMissileRackS.prototype.changeFiringMode.call(this, mode);
            if (this.powerReqArray && this.powerReqArray[mode] !== undefined) {
                this.powerReq = this.powerReqArray[mode];
            }
            if (this.boostModeIndex !== null && mode == this.boostModeIndex) {
                this.boostable       = true;
                this.boostEfficiency = 6;
                this.maxBoostLevel   = 1;
            } else {
                this.boostable = false;
            }
        }

        // Called by weaponManager when a fire order is created.
        // Auto-allocate the 6-power boost when boost mode is fired.
        override onFireOrderCreated(fire: FireOrder): undefined {
            if (this.boostModeIndex !== null && fire.firingMode == this.boostModeIndex) {
                fire.skipAmmoCheck = true;
                let ship = window.gamedata.getShip(fire.shooterid);
                if (ship) {
                    window.shipManager.power.setBoost(ship, this);
                    legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: ship, system: this });
                }
            }
        }

        clearBoost() {
            for (let i in this.power) {
                let power = this.power[i as unknown as number] as PowerEntry; // for...in key over the power array
                if (power.turn != window.gamedata.turn) continue;
                if (power.type == 2) {
                    this.power.splice(i as unknown as number, 1); // the for...in key (a string; splice coerces it)
                    return;
                }
            }
        }

        override hasMaxBoost() {
            return true;
        }

        getMaxBoost() {
            return this.maxBoostLevel;
        }

        // Runs at turn start via systemFactory initializationUpdate hook.
        // Clears any stale boost entry carried over from the previous turn
        // if there is no boost-mode fire order this turn.
        override initializationUpdate() {
            let boost = window.shipManager.power.getBoost(this);
            if (boost > 0) {
                let hasBoostOrder = false;
                for (let i = 0; i < this.fireOrders.length; i++) {
                    let fo = this.fireOrders[i] as FireOrder; // i < length
                    if (fo.turn == window.gamedata.turn && fo.firingMode == this.boostModeIndex) {
                        hasBoostOrder = true;
                        break;
                    }
                }
                if (!hasBoostOrder) {
                    this.clearBoost();
                } else {
                    this.data["Damage"] = '20 (Extra Power Basic Missile)';
                    this.data["Range"]  = '40 / 120';
                }
            }
            return this;
        }
    }
    legacyPrototype(AmmoMissileRackTriad, ['constructor', 'changeFiringMode', 'onFireOrderCreated', 'clearBoost', 'hasMaxBoost', 'getMaxBoost', 'initializationUpdate']);




    class AmmoBombRack extends target.Ballistic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);//I don't think Bomb Rack ever needs any AmmoMissileRackS function?
        }
    }
    legacyPrototype(AmmoBombRack, ['constructor']);

    class AmmoFighterRack extends target.Ballistic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);//I don't think AmmoFighterRack ever needs any AmmoMissileRackS function?
        }
    }
    legacyPrototype(AmmoFighterRack, ['constructor']);

    /*var MultiDefenseLauncher = function  MultiDefenseLauncher(json, ship) {
        Weapon.call(this, json, ship);
    };
    MultiDefenseLauncher.prototype = Object.create(Weapon.prototype);
    MultiDefenseLauncher.prototype.constructor =  MultiDefenseLauncher;
    */


    class AmmoMissileRackF extends AmmoMissileRackS {
        declare firedInRapidMode?: boolean; // TYPE-ODDITY: private in PHP, never sent; read with == true
        declare firedInLongRangeMode?: boolean; // likewise
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        //For Intercept Missile, to allow Missile Racks to select canSelfIntercept in Firing phase.
        override canWeaponInterceptAtAll(weapon: Weapon) {
          let canIntercept = false;

        		if (weapon.fireControl[1] == null) { //To stop F-Racks being able to manually intercept after firing Long Range shot.  Technically other modes coul have null FC1, but by the time you get to Firing Phase, F-Rack will default to Basic ammo (which should NOT have null FC unless fired LR last turn).
        		  return false;
        		}     
          // Check if weapon intercept rating is greater than 0
          if (this.intercept > 0) {
            canIntercept = true;
          }else {
            // Check if any value in the interceptArray is greater than 0
            let interceptArray = Object.values(this.interceptArray as Record<string, number>); // read unguarded: racks carry one
            canIntercept = interceptArray.some((element: number) => element > 0);
          }
          return canIntercept;
        }

        override doIndividualNotesTransfer() { //prepare individualNotesTransfer variable
            // here: transfer information about firing in Rapid mode
            // (e.g., weapon is being fired after 1 turn of arming)
        		let toReturn = false;
         		this.individualNotesTransfer = Array();	
          //Check for fire order and check Initial Orders  	
            	if ((this.fireOrders.length > 0) && (window.gamedata.gamephase == 1)) {		
        	//Check for 1 turn loaded, as this will mean it has to be fired in Rapid Mode.	
        			if (this.turnsloaded == 1) {
        				this.individualNotesTransfer.push('R');
        				toReturn = true;
        			}

        	// Code below is for Long Ranged shot conditions.		
        		if (this.turnsloaded == 2) {

        		    let aFireOrder = this.fireOrders[0] as FireOrder; // fireOrders.length > 0 checked above 		    

        		    let firingShip = window.gamedata.getShip(aFireOrder.shooterid);

        		    let targetShip = window.gamedata.getShip(aFireOrder.targetid); 

        		    this.range -= 15; //Reduce range to normal range, check if shot is still in range.
        		    let normalRange = this.checkIsInRangeFRack(firingShip, targetShip, this);
        		    this.range += 15;  // Reset range to full.

        		    if (!normalRange) { //Is a long range shot.
        		        this.individualNotesTransfer.push('L');
        		        toReturn = true;	
        		    } else {
        		        toReturn = false;	
        		    }
        		}	
        	}	

            	if ((this.fireOrders.length > 0) && (window.gamedata.gamephase == 3)) {

            		if (this.firedInRapidMode == true) {
            			this.individualNotesTransfer.push('R');
        				toReturn = true;
            		}
            		if (this.firedInLongRangeMode == true) {
            			this.individualNotesTransfer.push('L');
        				toReturn = true;
            		} else {
        		        toReturn = false;	   			
        			}
        		}			
        	return toReturn;

        }

        checkIsInRangeFRack(shooter: Ship, target: Ship, weapon: Weapon) {
                let range = weapon.range;
                let distance: Any = 0; // mixed: a number (hex target) or a toFixed(2) string, compared with > and <=

                if (weapon.hextarget){//For when this function called by FRack to check range of hex targeted missiles e.g. J-Missiles - DK
        	        let hexpos = {
                                    x: firstOf(weapon.fireOrders).x,
                                    y: firstOf(weapon.fireOrders).y,
                                };        	
        			let targetPosition = new (legacyBareGlobal('hexagon')).Offset(hexpos.x as number, hexpos.y as number); // TYPE-ODDITY: x/y of a fire order are numeric strings or integers
        			distance = window.shipManager.getShipPosition(shooter).distanceTo(targetPosition);        
        		}else{
                    distance = window.mathlib.getDistanceBetweenShipsInHex(shooter, target).toFixed(2);
                }

        	   if (range === 0) return true;

               if(!weapon.hextarget){		
        	        let stealthSystem = window.shipManager.systems.getSystemByName(target, "stealth");

                if (stealthSystem && distance > 5 && weapon.ballistic && target.flight) { //Fighters with stealth can't be targeted over 5 hexes.
                    return false;
                }

               let jammer = window.shipManager.systems.getSystemByName(target, "jammer");
        			if (jammer || stealthSystem)
        			{
        			let jammerValue = 0;
        					if (jammer && (!window.shipManager.power.isOfflineOnTurn(target, jammer, (window.gamedata.turn-1) ))) {//Jammer exists and was enabled last turn.
        						jammerValue = window.shipManager.systems.getOutput(target, jammer);
        					}
        				let stealthValue = 0;	
                        let stealthDistance = 12; //Default for ships
                        if(shooter.flight) stealthDistance = 4; //Fighters
                        if(shooter.base) stealthDistance = 24; //Bases

        				if (stealthSystem && (distance > stealthDistance) && target.shipSizeClass >= 0){
        				    stealthValue = window.shipManager.systems.getOutput(target, stealthSystem);
        				} 

        				if(stealthValue > jammerValue) jammerValue = stealthValue;//larger value is used

        				if (window.shipManager.hasSpecialAbility(shooter,"AdvancedSensors") || window.shipManager.systems.getSystemByName(shooter, "fighteradvsensors")) {
        					jammerValue = 0; //negated
        				} else if (window.shipManager.hasSpecialAbility(shooter,"ImprovedSensors") || window.shipManager.systems.getSystemByName(shooter, "fighterimprsensors")) {
        					jammerValue = jammerValue * 0.5; //halved
        				}
        				range = range / (1+jammerValue);
        			}
        		}	
                return distance <= range;
        }
    }
    legacyPrototype(AmmoMissileRackF, ['constructor', 'canWeaponInterceptAtAll', 'doIndividualNotesTransfer', 'checkIsInRangeFRack']);

    class BallisticMineLauncher extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        //Needed for Ballistic Icon to display properly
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
    //Ballistic-icon flag: BallisticIconContainer reads this directly to render the firing-mode
    //(mine type) name as the hex label, so it shows the instant the hex is targeted rather than
    //only after the lazy initializationUpdate stamps the fire order.
    BallisticMineLauncher.prototype.multiModeHexIcon = true;
    legacyPrototype(BallisticMineLauncher, ['constructor', 'multiModeHexIcon', 'initializationUpdate', 'getModeNameForEnemy']);

    class AbbaiMineLauncher extends target.Weapon {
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
    AbbaiMineLauncher.prototype.multiModeHexIcon = true;
    legacyPrototype(AbbaiMineLauncher, ['constructor', 'multiModeHexIcon', 'initializationUpdate', 'getModeNameForEnemy']);

    return { MissileLauncher, SMissileRack, SoMissileRack, RMissileRack, LMissileRack, LHMissileRack, BMissileRack, FighterMissileRack, FighterTorpedoLauncher, ReloadRack, BombRack, MultiMissileLauncher, MultiBombRack, AMissileRack, AmmoMagazine, AmmoMissileRackS, AmmoMissileRackSO, AmmoMissileRackO, AmmoMissileRackL, AmmoMissileRackLH, AmmoMissileRackR, AmmoMissileRackD, AmmoMissileRackB, AmmoMissileRackA, AmmoMissileRackG, AmmoMissileRackTriad, AmmoBombRack, AmmoFighterRack, AmmoMissileRackF, BallisticMineLauncher, AbbaiMineLauncher };
}
