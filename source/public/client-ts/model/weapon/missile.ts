// Port of client/model/weapon/missile.js (missile launchers; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
import { legacyBareGlobal } from '../../legacyCompat';
import type { Ship } from '../ship';
import type { Weapon } from '../shipSystem';
import type { FireOrder } from '../../types/entries';
import { firstOf, valuesOf } from '../accessors';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createMissileClasses(target: Window): Record<string, Any> {

    const MissileLauncher: Any = function MissileLauncher(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };

    MissileLauncher.prototype = Object.create(target.Weapon.prototype);
    MissileLauncher.prototype.constructor = MissileLauncher;

    MissileLauncher.prototype.getAmmo = function (fireOrder: FireOrder) {
        if (!window.mathlib.arrayIsEmpty(this.missileArray)) {
            let mode = this.firingMode;
            if (fireOrder) mode = fireOrder.mode;

            //console.log("returning ammo: " + this.missileArray[mode].name);
            return this.missileArray[mode];
        } else {
            return null;
        }
    };

    MissileLauncher.prototype.changeFiringMode = function () {
        let mode = this.firingMode;

        let next = false;
        let nextround = false;
        for (let i = 0; i < this.missileCount.length; i++) {
            if (next) {
                if (this.missileCount[i] > 0) {
                    this.firingMode = i;
                    return;
                } else {
                    if (i == this.missileCount.length - 1) {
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

        while (true) {
            mode = this.firingMode + 1; // legacy re-declared the function-level `var mode`: one variable
            if (this.firingModes[mode]) {
                this.firingMode = mode;
            } else {
                this.firingMode = 1;
            }
        }
    };

    const SMissileRack: Any = function SMissileRack(this: Any, json: Any, ship: Ship) {
        MissileLauncher.call(this, json, ship);
    };
    SMissileRack.prototype = Object.create(MissileLauncher.prototype);
    SMissileRack.prototype.constructor = SMissileRack;

    const SoMissileRack: Any = function SoMissileRack(this: Any, json: Any, ship: Ship) {
        MissileLauncher.call(this, json, ship);
    };
    SoMissileRack.prototype = Object.create(MissileLauncher.prototype);
    SoMissileRack.prototype.constructor = SoMissileRack;

    SoMissileRack.prototype.calculateSpecialRangePenalty = function (distance: Any) { //Added here for KK Missile calculation only.  Not normally used.
        let distancePenalized = Math.max(0,distance - 15); //ignore first 15 hexes
        let rangePenalty = this.rangePenalty * distancePenalized;
        return rangePenalty;
    };

    const RMissileRack: Any = function RMissileRack(this: Any, json: Any, ship: Ship) {
        MissileLauncher.call(this, json, ship);
    };
    RMissileRack.prototype = Object.create(MissileLauncher.prototype);
    RMissileRack.prototype.constructor = RMissileRack;

    const LMissileRack: Any = function LMissileRack(this: Any, json: Any, ship: Ship) {
        MissileLauncher.call(this, json, ship);
    };
    LMissileRack.prototype = Object.create(MissileLauncher.prototype);
    LMissileRack.prototype.constructor = LMissileRack;

    const LHMissileRack: Any = function LHMissileRack(this: Any, json: Any, ship: Ship) {
        MissileLauncher.call(this, json, ship);
    };
    LHMissileRack.prototype = Object.create(MissileLauncher.prototype);
    LHMissileRack.prototype.constructor = LHMissileRack;

    const BMissileRack: Any = function BMissileRack(this: Any, json: Any, ship: Ship) {
        MissileLauncher.call(this, json, ship);
    };
    BMissileRack.prototype = Object.create(MissileLauncher.prototype);
    BMissileRack.prototype.constructor = BMissileRack;

    const FighterMissileRack: Any = function FighterMissileRack(this: Any, json: Any, ship: Ship) {
        MissileLauncher.call(this, json, ship);
    };
    FighterMissileRack.prototype = Object.create(MissileLauncher.prototype);
    FighterMissileRack.prototype.constructor = FighterMissileRack;

    const FighterTorpedoLauncher: Any = function FighterTorpedoLauncher(this: Any, json: Any, ship: Ship) {
        FighterMissileRack.call(this, json, ship);
    };
    FighterTorpedoLauncher.prototype = Object.create(FighterMissileRack.prototype);
    FighterTorpedoLauncher.prototype.constructor = FighterTorpedoLauncher;

    const ReloadRack: Any = function ReloadRack(this: Any, json: Any, ship: Ship) {
        window.ShipSystem.call(this, json, ship);
    };
    ReloadRack.prototype = Object.create(target.ShipSystem.prototype);
    ReloadRack.prototype.constructor = ReloadRack;

    const BombRack: Any = function BombRack(this: Any, json: Any, ship: Ship) {
        MissileLauncher.call(this, json, ship);
    };
    BombRack.prototype = Object.create(MissileLauncher.prototype);
    BombRack.prototype.constructor = BombRack;

    const MultiMissileLauncher: Any = function MultiMissileLauncher(this: Any, json: Any, ship: Ship) {
        window.Ballistic.call(this, json, ship);
    };
    MultiMissileLauncher.prototype = Object.create(target.Ballistic.prototype);
    MultiMissileLauncher.prototype.constructor = MultiMissileLauncher;

    const MultiBombRack: Any = function MultiBombRack(this: Any, json: Any, ship: Ship) {
        window.Ballistic.call(this, json, ship);
    };
    MultiBombRack.prototype = Object.create(target.Ballistic.prototype);
    MultiBombRack.prototype.constructor = MultiBombRack;

    const AMissileRack: Any = function AMissileRack(this: Any, json: Any, ship: Ship) {
        window.Ballistic.call(this, json, ship);
    };
    AMissileRack.prototype = Object.create(target.Ballistic.prototype);
    AMissileRack.prototype.constructor = AMissileRack;


    //this is actually a core (technical) system, not a weapon - but closely cooperates with weapons, hence placed here
    const AmmoMagazine: Any = function AmmoMagazine(this: Any, json: Any, ship: Ship) {
        window.ShipSystem.call(this, json, ship);
    };
    AmmoMagazine.prototype = Object.create(target.ShipSystem.prototype);
    AmmoMagazine.prototype.constructor = AmmoMagazine;
    AmmoMagazine.prototype.doIndividualNotesTransfer = function () { //prepare individualNotesTransfer variable - if relevant for this particular system
        //transfer every round used as a separate entry, by mode name
    	this.individualNotesTransfer = [];
        let ammoKeysArray = Object.keys(this.ammoUseArray);
        for (let i = 0; i < ammoKeysArray.length; i++) {
    		let currAmmoKey = ammoKeysArray[i]!;
            let currAmmoUsed = this.ammoUseArray[currAmmoKey];
    		for (let j=0; j<currAmmoUsed; j++){
    		    this.individualNotesTransfer.push(currAmmoKey);
            }
    	}
    	return true;
    };
    AmmoMagazine.prototype.doVerifyAmmoUsage = function (currShip: Any) { //verify whether desired ammo usage is sustainable by rounds actually present in magazine
        let toReturn = true;
        let totalAmmoRequired = 0;
        this.ammoUseArray = [];
        //loop through all weapons for current ship (appropriate to phase) - and check for ammo usage
        for (const currWeapon of valuesOf(currShip.systems)) {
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
                    let currFireOrder = currWeapon.fireOrders[fo];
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
                    let ammoSize = this.ammoSizeArray[modeName];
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
            let ammoPresent = this.ammoCountArray[currAmmoKey];
            let ammoRequired = this.ammoUseArray[currAmmoKey];
            if (ammoPresent < ammoRequired) toReturn = false;
        }
        return toReturn;
    };
    AmmoMagazine.prototype.doVerifyAmmoUsageFighter = function (currFighter: Any) { //verify whether desired ammo usage is sustainable by rounds actually present in magazine
        let toReturn = true;
        let totalAmmoRequired = 0;
        this.ammoUseArray = [];
        //loop through all weapons for current ship (appropriate to phase) - and check for ammo usage
        for (const currWeapon of valuesOf(currFighter.systems)) {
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
                    let currFireOrder = currWeapon.fireOrders[fo];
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
                    let ammoSize = this.ammoSizeArray[modeName];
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
            let ammoPresent = this.ammoCountArray[currAmmoKey];
            let ammoRequired = this.ammoUseArray[currAmmoKey];
            if (ammoPresent < ammoRequired) toReturn = false;
        }
        return toReturn;
    };


    const AmmoMissileRackS: Any = function AmmoMissileRackS(this: Any, json: Any, ship: Ship) {
        window.Ballistic.call(this, json, ship);
    };
    AmmoMissileRackS.prototype = Object.create(target.Ballistic.prototype);
    AmmoMissileRackS.prototype.constructor = AmmoMissileRackS;

    AmmoMissileRackS.prototype.calculateSpecialRangePenalty = function (distance: Any) { //Added here for Orieni KK Missile calculation only.  
        let distancePenalized = Math.max(0,distance - 15); //ignore first 15 hexes
        let rangePenalty = this.rangePenalty * distancePenalized;

        return rangePenalty;
    }; 

     //For HARM Missile
    AmmoMissileRackS.prototype.calculateSpecialHitChanceMod = function (shooter: Ship, target: Ship, calledid: Any) {
    	let mod = 0;
    	mod = (legacyBareGlobal('ew') as Any).getAllOEWandCCEW(target);
    	return mod; 
    };

    //For Intercept Missile, to allow Missile Racks to select canSelfIntercept in Firing phase.
    AmmoMissileRackS.prototype.canWeaponInterceptAtAll = function (weapon: Weapon) {
      let canIntercept = false;

      // Check if weapon intercept rating is greater than 0
      if (this.intercept > 0) {
        canIntercept = true;
      }else {
        // Check if any value in the interceptArray is greater than 0
        let interceptArray = Object.values(this.interceptArray);
        canIntercept = interceptArray.some((element: Any) => element > 0);
      }
      return canIntercept;
    };


    const AmmoMissileRackSO: Any = function AmmoMissileRackSO(this: Any, json: Any, ship: Ship) {
        AmmoMissileRackS.call(this, json, ship);
    };
    AmmoMissileRackSO.prototype = Object.create(AmmoMissileRackS.prototype);
    AmmoMissileRackSO.prototype.constructor = AmmoMissileRackSO;

    const AmmoMissileRackO: Any = function AmmoMissileRackO(this: Any, json: Any, ship: Ship) {
        AmmoMissileRackS.call(this, json, ship);
    };
    AmmoMissileRackO.prototype = Object.create(AmmoMissileRackS.prototype);
    AmmoMissileRackO.prototype.constructor = AmmoMissileRackO;

    const AmmoMissileRackL: Any = function AmmoMissileRackL(this: Any, json: Any, ship: Ship) {
        AmmoMissileRackS.call(this, json, ship);
    };
    AmmoMissileRackL.prototype = Object.create(AmmoMissileRackS.prototype);
    AmmoMissileRackL.prototype.constructor = AmmoMissileRackL;

    const AmmoMissileRackLH: Any = function AmmoMissileRackLH(this: Any, json: Any, ship: Ship) {
        AmmoMissileRackS.call(this, json, ship);
    };
    AmmoMissileRackLH.prototype = Object.create(AmmoMissileRackS.prototype);
    AmmoMissileRackLH.prototype.constructor = AmmoMissileRackLH;

    const AmmoMissileRackR: Any = function AmmoMissileRackR(this: Any, json: Any, ship: Ship) {
        AmmoMissileRackS.call(this, json, ship);
    };
    AmmoMissileRackR.prototype = Object.create(AmmoMissileRackS.prototype);
    AmmoMissileRackR.prototype.constructor = AmmoMissileRackR;

    const AmmoMissileRackD: Any = function AmmoMissileRackD(this: Any, json: Any, ship: Ship) {
        AmmoMissileRackS.call(this, json, ship);
    };
    AmmoMissileRackD.prototype = Object.create(AmmoMissileRackS.prototype);
    AmmoMissileRackD.prototype.constructor = AmmoMissileRackD;

    const AmmoMissileRackB: Any = function AmmoMissileRackB(this: Any, json: Any, ship: Ship) {
        AmmoMissileRackS.call(this, json, ship);
    };
    AmmoMissileRackB.prototype = Object.create(AmmoMissileRackS.prototype);
    AmmoMissileRackB.prototype.constructor = AmmoMissileRackB;

    const AmmoMissileRackA: Any = function AmmoMissileRackA(this: Any, json: Any, ship: Ship) {
        AmmoMissileRackS.call(this, json, ship);
    };
    AmmoMissileRackA.prototype = Object.create(AmmoMissileRackS.prototype);
    AmmoMissileRackA.prototype.constructor = AmmoMissileRackA;

    const AmmoMissileRackG: Any = function AmmoMissileRackG(this: Any, json: Any, ship: Ship) {
        AmmoMissileRackS.call(this, json, ship);
    };
    AmmoMissileRackG.prototype = Object.create(AmmoMissileRackS.prototype);
    AmmoMissileRackG.prototype.constructor = AmmoMissileRackG;

    // GTS_Triad


    // GTS_Triad

    const AmmoMissileRackTriad: Any = function AmmoMissileRackTriad(this: Any, json: Any, ship: Ship) {
        AmmoMissileRackS.call(this, json, ship);
    };
    AmmoMissileRackTriad.prototype = Object.create(AmmoMissileRackS.prototype);
    AmmoMissileRackTriad.prototype.constructor = AmmoMissileRackTriad;

    AmmoMissileRackTriad.prototype.changeFiringMode = function(mode: Any) {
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
    };

    // Called by weaponManager when a fire order is created.
    // Auto-allocate the 6-power boost when boost mode is fired.
    AmmoMissileRackTriad.prototype.onFireOrderCreated = function(fire: FireOrder) {
        if (this.boostModeIndex !== null && fire.firingMode == this.boostModeIndex) {
            fire.skipAmmoCheck = true;
            let ship = window.gamedata.getShip(fire.shooterid);
            if (ship) {
                window.shipManager.power.setBoost(ship, this);
                (legacyBareGlobal('webglScene') as Any).customEvent('SystemDataChanged', { ship: ship, system: this });
            }
        }
    };

    AmmoMissileRackTriad.prototype.clearBoost = function () {
        for (let i in this.power) {
            let power = this.power[i];
            if (power.turn != window.gamedata.turn) continue;
            if (power.type == 2) {
                this.power.splice(i, 1);
                return;
            }
        }
    };

    AmmoMissileRackTriad.prototype.hasMaxBoost = function () {
        return true;
    };

    AmmoMissileRackTriad.prototype.getMaxBoost = function () {
        return this.maxBoostLevel;
    };

    // Runs at turn start via systemFactory initializationUpdate hook.
    // Clears any stale boost entry carried over from the previous turn
    // if there is no boost-mode fire order this turn.
    AmmoMissileRackTriad.prototype.initializationUpdate = function () {
        let boost = window.shipManager.power.getBoost(this);
        if (boost > 0) {
            let hasBoostOrder = false;
            for (let i = 0; i < this.fireOrders.length; i++) {
                let fo = this.fireOrders[i];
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
    };




    const AmmoBombRack: Any = function AmmoBombRack(this: Any, json: Any, ship: Ship) {
        window.Ballistic.call(this, json, ship);//I don't think Bomb Rack ever needs any AmmoMissileRackS function?
    };
    AmmoBombRack.prototype = Object.create(target.Ballistic.prototype);
    AmmoBombRack.prototype.constructor = AmmoBombRack;

    const AmmoFighterRack: Any = function AmmoFighterRack(this: Any, json: Any, ship: Ship) {
        window.Ballistic.call(this, json, ship);//I don't think AmmoFighterRack ever needs any AmmoMissileRackS function?
    };
    AmmoFighterRack.prototype = Object.create(target.Ballistic.prototype);
    AmmoFighterRack.prototype.constructor = AmmoFighterRack;

    /*var MultiDefenseLauncher = function  MultiDefenseLauncher(json, ship) {
        Weapon.call(this, json, ship);
    };
    MultiDefenseLauncher.prototype = Object.create(Weapon.prototype);
    MultiDefenseLauncher.prototype.constructor =  MultiDefenseLauncher;
    */


    const AmmoMissileRackF: Any = function  AmmoMissileRackF(this: Any, json: Any, ship: Ship) {
        AmmoMissileRackS.call(this, json, ship);
    };
    AmmoMissileRackF.prototype = Object.create(AmmoMissileRackS.prototype);
    AmmoMissileRackF.prototype.constructor =  AmmoMissileRackF;

    //For Intercept Missile, to allow Missile Racks to select canSelfIntercept in Firing phase.
    AmmoMissileRackF.prototype.canWeaponInterceptAtAll = function (weapon: Weapon) {
      let canIntercept = false;

    		if (weapon.fireControl[1] == null) { //To stop F-Racks being able to manually intercept after firing Long Range shot.  Technically other modes coul have null FC1, but by the time you get to Firing Phase, F-Rack will default to Basic ammo (which should NOT have null FC unless fired LR last turn).
    		  return false;
    		}     
      // Check if weapon intercept rating is greater than 0
      if (this.intercept > 0) {
        canIntercept = true;
      }else {
        // Check if any value in the interceptArray is greater than 0
        let interceptArray = Object.values(this.interceptArray);
        canIntercept = interceptArray.some((element: Any) => element > 0);
      }
      return canIntercept;
    };


    AmmoMissileRackF.prototype.doIndividualNotesTransfer = function () { //prepare individualNotesTransfer variable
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

    		    let aFireOrder = this.fireOrders[0]; 		    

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

    };

    AmmoMissileRackF.prototype.checkIsInRangeFRack = function (shooter: Ship, target: Ship, weapon: Weapon) { 
            let range = weapon.range;
            let distance: Any = 0;

            if (weapon.hextarget){//For when this function called by FRack to check range of hex targeted missiles e.g. J-Missiles - DK
    	        let hexpos = {
                                x: firstOf(weapon.fireOrders).x,
                                y: firstOf(weapon.fireOrders).y,
                            };        	
    			let targetPosition = new (legacyBareGlobal('hexagon') as Any).Offset(hexpos.x, hexpos.y);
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
        };	

    const BallisticMineLauncher: Any = function BallisticMineLauncher(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    BallisticMineLauncher.prototype = Object.create(target.Weapon.prototype);
    BallisticMineLauncher.prototype.constructor = BallisticMineLauncher;

    //Ballistic-icon flag: BallisticIconContainer reads this directly to render the firing-mode
    //(mine type) name as the hex label, so it shows the instant the hex is targeted rather than
    //only after the lazy initializationUpdate stamps the fire order.
    BallisticMineLauncher.prototype.multiModeHexIcon = true;

    //Needed for Ballistic Icon to display properly
    BallisticMineLauncher.prototype.initializationUpdate = function() {
    	let ship = this.ship;	
        if (this.fireOrders.length > 0) {					
    		let aFireOrder = this.fireOrders[0]; 
    		if(aFireOrder)	aFireOrder.damageclass = 'MultiModeHex';
    	}			        
    	return this;
    };

    BallisticMineLauncher.prototype.getModeNameForEnemy = function (fireOrder: FireOrder) {
    	return "Mine";
    };

    const AbbaiMineLauncher: Any = function AbbaiMineLauncher(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    AbbaiMineLauncher.prototype = Object.create(target.Weapon.prototype);
    AbbaiMineLauncher.prototype.constructor = AbbaiMineLauncher;

    //See BallisticMineLauncher.multiModeHexIcon - shows the mine-type name on the ballistic icon.
    AbbaiMineLauncher.prototype.multiModeHexIcon = true;

    AbbaiMineLauncher.prototype.initializationUpdate = function() {
    	let ship = this.ship;	
        if (this.fireOrders.length > 0) {					
    		let aFireOrder = this.fireOrders[0]; 
    		if(aFireOrder)	aFireOrder.damageclass = 'MultiModeHex';
    	}			        
    	return this;
    };

    AbbaiMineLauncher.prototype.getModeNameForEnemy = function (fireOrder: FireOrder) {
    	return "Mine";
    };

    return { MissileLauncher, SMissileRack, SoMissileRack, RMissileRack, LMissileRack, LHMissileRack, BMissileRack, FighterMissileRack, FighterTorpedoLauncher, ReloadRack, BombRack, MultiMissileLauncher, MultiBombRack, AMissileRack, AmmoMagazine, AmmoMissileRackS, AmmoMissileRackSO, AmmoMissileRackO, AmmoMissileRackL, AmmoMissileRackLH, AmmoMissileRackR, AmmoMissileRackD, AmmoMissileRackB, AmmoMissileRackA, AmmoMissileRackG, AmmoMissileRackTriad, AmmoBombRack, AmmoFighterRack, AmmoMissileRackF, BallisticMineLauncher, AbbaiMineLauncher };
}
