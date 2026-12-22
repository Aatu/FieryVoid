import type { WeaponData } from '../../types/system';
import type { Ship } from '../ship';
import type { FireOrder } from '../../types/entries';
import { legacyPrototype } from '../../legacyCompat';
import type { ShipSystem } from '../shipSystem';
import { nullAsZero } from '../../serverNumbers';
// Port of client/model/weapon/torpedo.js (torpedoes; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createTorpedoClasses(target: Window) {

    class Torpedo extends target.Ballistic {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Torpedo, ['constructor']);

    class BallisticTorpedo extends Torpedo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
        	if(this.fireOrders.length == 0){
        		this.data["Number of shots"] = this.turnsloaded;
        		this.maxVariableShots = this.turnsloaded; 
        	}else{
        		this.data["Number of shots"] = this.maxVariableShots;
        	}
        	return this;
        }

        override doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem): FireOrder[] | FireOrder | undefined {

        	//Don't add Firing Order and give player error message if they are out of ammo.
        	if(this.data["Number of shots"] <= 0){
        		confirm.error("A Ballistic Torpedo launcher does not have enough ammo to target another shot.");		
        		return; //No more shots to allocated!
        	}

        	for (let s = 0; s < this.guns; s++) {
        		let number = this.fireOrders.length + 1;
        		//a shot withdrawn from the middle leaves the last number taken: the board finds a shot's marker and line by id
        		while (this.fireOrders.some(order => String(order.id) === shooter.id + "_" + this.id + "_" + number)) number++;
        		let fireid = shooter.id + "_" + this.id + "_" + number;

        		let calledid = -1; //Ballistic Topredo CANNOT make called shots.

        	    let damageClass = this.data["Weapon type"].toLowerCase();
        	    let chance = window.weaponManager.calculateHitChange(shooter, target, this, calledid).hitChance;

        	    let fire = {
        	        id: fireid,
        	        type: 'ballistic',
        	        shooterid: shooter.id,
        	        targetid: target.id,
        	        weaponid: this.id,
        	        calledid: calledid,
        	        turn: window.gamedata.turn,
        	        firingMode: this.firingMode,
        	        shots: this.defaultShots,
        	        x: "null",
        	        y: "null",
        	        damageclass: damageClass,
        	        chance: chance,
        			hitmod: 0,	        
        	        notes: "Split"	        
        	        };

        		this.maxVariableShots = nullAsZero(this.maxVariableShots) - fire.shots; 

            	return fire as unknown as FireOrder; // TYPE-ODDITY: a client-built order literal, as GravityNet
        	}
        }

        override checkFinished() {
        	if(this.fireOrders.length == this.turnsloaded) return true; 
            return false;
        }

        /* A magazine: each shot held is an order of its own, at a target of its own. How many it holds this turn, those
           already declared included - the weapon strip shows one icon per shot (UI/shipTooltipWeapons.ts). */
        override shotsHeld() {
        	return Number(this.turnsloaded) || 0;
        }
    }
    legacyPrototype(BallisticTorpedo, ['constructor', 'initializationUpdate', 'doMultipleFireOrders', 'checkFinished', 'shotsHeld']);

    class PhasedGraviticTorpedo extends BallisticTorpedo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(PhasedGraviticTorpedo, ['constructor']);

    class IonTorpedo extends Torpedo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(IonTorpedo, ['constructor']);

    class PlasmaWaveTorpedo extends Torpedo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(PlasmaWaveTorpedo, ['constructor']);

    class PacketTorpedo extends Torpedo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override calculateSpecialRangePenalty(distance: number) {
            let distancePenalized = Math.max(0,distance - 10); //ignore first 10 hexes
            let rangePenalty = this.rangePenalty * distancePenalized;
            return rangePenalty;
        }
    }
    legacyPrototype(PacketTorpedo, ['constructor', 'calculateSpecialRangePenalty']);

    class PsionicTorpedo extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override hasMaxBoost() {
            return true;
        }

        getMaxBoost() {
            return this.maxBoostLevel;
        }

        override initBoostableInfo() {
            if (window.weaponManager.isLoaded(this)) {} else {
                let count = window.shipManager.power.getBoost(this);
                for (let i = 0; i < count; i++) {
                    window.shipManager.power.unsetBoost(null, this);
                }
            }	

            this.data.Boostlevel = window.shipManager.power.getBoost(this);

            switch (window.shipManager.power.getBoost(this)) {
                case 0:
                    this.data["Damage"] = '13 - 22';
                    this.data["Boostlevel"] = '0';
                    break;
                case 1:
                    this.data["Damage"] = '17 - 26';
                    this.data["Boostlevel"] = '1';
                    break;
                case 2:
                    this.data["Damage"] = '21 - 30';
                    this.data["Boostlevel"] = '2';
                    break;          
                default:
                    this.data["Damage"] = '13 - 22';
                    this.data["Boostlevel"] = '0';
                    break;
            }

            return this;
        }
    }
    legacyPrototype(PsionicTorpedo, ['constructor', 'hasMaxBoost', 'getMaxBoost', 'initBoostableInfo']);

    class LimpetBoreTorpedo extends Torpedo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LimpetBoreTorpedo, ['constructor']);

    class LimpetBoreTorpedoBase extends Torpedo {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LimpetBoreTorpedoBase, ['constructor']);

    class FlexPacketTorpedo extends Torpedo {
        declare firedInRapidMode?: boolean; // as on the missile launchers: never sent, so undefined
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override calculateSpecialRangePenalty(distance: number) {

        	if(this.turnsloaded == 1 || this.firedInRapidMode){ //TurnsLoaded for Intial Orders, Rapid marker for rest of turn.
        	    let distancePenalized = Math.max(0,distance - 5); //Normal range penalty in rapid mode
        	    let rangePenalty = this.rangePenalty * distancePenalized;
        	    return rangePenalty;				
        	}else{	
        	    let distancePenalized = Math.max(0,distance - 20); //ignore first 10 hexes
        	    let rangePenalty = this.rangePenalty * distancePenalized;
        	    return rangePenalty;
        	}
        }

        override doIndividualNotesTransfer() { //prepare individualNotesTransfer variable
            // here: transfer information about firing in Rapid mode (e.g., weapon is being fired after 1 turn of arming)
        	let toReturn = false;
         	this.individualNotesTransfer = Array();	
          	//Check for fire order and check Initial Orders  	
            if ((this.fireOrders.length > 0) && (window.gamedata.gamephase == 1)) {		
        		//Check for 1 turn loaded, as this will mean it has to be fired in Rapid Mode.	
        		if (this.turnsloaded == 1) {
        			this.individualNotesTransfer.push('R');
        			toReturn = true;
        		}	
        	}	

        	return toReturn;

        }
    }
    legacyPrototype(FlexPacketTorpedo, ['constructor', 'calculateSpecialRangePenalty', 'doIndividualNotesTransfer']);

    return { Torpedo, BallisticTorpedo, PhasedGraviticTorpedo, IonTorpedo, PlasmaWaveTorpedo, PacketTorpedo, PsionicTorpedo, LimpetBoreTorpedo, LimpetBoreTorpedoBase, FlexPacketTorpedo };
}
