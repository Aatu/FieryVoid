import type { Ship } from '../ship';
import type { ShipSystem } from '../shipSystem';
// Port of client/model/weapon/torpedo.js (torpedoes; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createTorpedoClasses(target: Window): Record<string, Any> {

    const Torpedo: Any = function Torpedo(this: Any, json: Any, ship: Ship) {
        window.Ballistic.call(this, json, ship);
    };
    Torpedo.prototype = Object.create(target.Ballistic.prototype);
    Torpedo.prototype.constructor = Torpedo;

    const BallisticTorpedo: Any = function BallisticTorpedo(this: Any, json: Any, ship: Ship) {
        Torpedo.call(this, json, ship);
    };
    BallisticTorpedo.prototype = Object.create(Torpedo.prototype);
    BallisticTorpedo.prototype.constructor = BallisticTorpedo;

    BallisticTorpedo.prototype.initializationUpdate = function() {
    	if(this.fireOrders.length == 0){
    		this.data["Number of shots"] = this.turnsloaded;
    		this.maxVariableShots = this.turnsloaded; 
    	}else{
    		this.data["Number of shots"] = this.maxVariableShots;
    	}
    	return this;
    };

    BallisticTorpedo.prototype.doMultipleFireOrders = function (shooter: Ship, target: Ship, system: ShipSystem) {

    	//Don't add Firing Order and give player error message if they are out of ammo.
    	if(this.data["Number of shots"] <= 0){
    		(confirm as Any).error("A Ballistic Torpedo launcher does not have enough ammo to target another shot.");		
    		return; //No more shots to allocated!
    	}

    	for (let s = 0; s < this.guns; s++) {
    		let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);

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

    		this.maxVariableShots -= fire.shots; 

        	return fire;
    	}
    };

    BallisticTorpedo.prototype.checkFinished = function () {
    	if(this.fireOrders.length == this.turnsloaded) return true; 
        return false;
    };

    const PhasedGraviticTorpedo: Any = function PhasedGraviticTorpedo(this: Any, json: Any, ship: Ship) {
        BallisticTorpedo.call(this, json, ship);
    };
    PhasedGraviticTorpedo.prototype = Object.create(BallisticTorpedo.prototype);
    PhasedGraviticTorpedo.prototype.constructor = PhasedGraviticTorpedo;

    const IonTorpedo: Any = function IonTorpedo(this: Any, json: Any, ship: Ship) {
        Torpedo.call(this, json, ship);
    };
    IonTorpedo.prototype = Object.create(Torpedo.prototype);
    IonTorpedo.prototype.constructor = IonTorpedo;

    const PlasmaWaveTorpedo: Any = function PlasmaWaveTorpedo(this: Any, json: Any, ship: Ship) {
        Torpedo.call(this, json, ship);
    };
    PlasmaWaveTorpedo.prototype = Object.create(Torpedo.prototype);
    PlasmaWaveTorpedo.prototype.constructor = PlasmaWaveTorpedo;

    const PacketTorpedo: Any = function PacketTorpedo(this: Any, json: Any, ship: Ship) {
        Torpedo.call(this, json, ship);
    };
    PacketTorpedo.prototype = Object.create(Torpedo.prototype);
    PacketTorpedo.prototype.constructor = PacketTorpedo;
    PacketTorpedo.prototype.calculateSpecialRangePenalty = function (distance: Any) {
        let distancePenalized = Math.max(0,distance - 10); //ignore first 10 hexes
        let rangePenalty = this.rangePenalty * distancePenalized;
        return rangePenalty;
    };

    const PsionicTorpedo: Any = function PsionicTorpedo(this: Any, json: Any, ship: Ship) {
        window.Weapon.call(this, json, ship);
    };
    PsionicTorpedo.prototype = Object.create(target.Weapon.prototype);
    PsionicTorpedo.prototype.constructor = PsionicTorpedo;

    PsionicTorpedo.prototype.hasMaxBoost = function () {
        return true;
    };

    PsionicTorpedo.prototype.getMaxBoost = function () {
        return this.maxBoostLevel;
    };

    PsionicTorpedo.prototype.initBoostableInfo = function () {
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
    };

    const LimpetBoreTorpedo: Any = function  LimpetBoreTorpedo(this: Any, json: Any, ship: Ship) {
        Torpedo.call(this, json, ship);
    };
    LimpetBoreTorpedo.prototype = Object.create(Torpedo.prototype);
    LimpetBoreTorpedo.prototype.constructor =  LimpetBoreTorpedo;

    const LimpetBoreTorpedoBase: Any = function  LimpetBoreTorpedoBase(this: Any, json: Any, ship: Ship) {
        Torpedo.call(this, json, ship);
    };
    LimpetBoreTorpedoBase.prototype = Object.create(Torpedo.prototype);
    LimpetBoreTorpedoBase.prototype.constructor =  LimpetBoreTorpedoBase;

    const FlexPacketTorpedo: Any = function FlexPacketTorpedo(this: Any, json: Any, ship: Ship) {
        Torpedo.call(this, json, ship);
    };
    FlexPacketTorpedo.prototype = Object.create(Torpedo.prototype);
    FlexPacketTorpedo.prototype.constructor = FlexPacketTorpedo;
    FlexPacketTorpedo.prototype.calculateSpecialRangePenalty = function (distance: Any) {

    	if(this.turnsloaded == 1 || this.firedInRapidMode){ //TurnsLoaded for Intial Orders, Rapid marker for rest of turn.
    	    let distancePenalized = Math.max(0,distance - 5); //Normal range penalty in rapid mode
    	    let rangePenalty = this.rangePenalty * distancePenalized;
    	    return rangePenalty;				
    	}else{	
    	    let distancePenalized = Math.max(0,distance - 20); //ignore first 10 hexes
    	    let rangePenalty = this.rangePenalty * distancePenalized;
    	    return rangePenalty;
    	}
    };

    FlexPacketTorpedo.prototype.doIndividualNotesTransfer = function () { //prepare individualNotesTransfer variable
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

    };

    return { Torpedo, BallisticTorpedo, PhasedGraviticTorpedo, IonTorpedo, PlasmaWaveTorpedo, PacketTorpedo, PsionicTorpedo, LimpetBoreTorpedo, LimpetBoreTorpedoBase, FlexPacketTorpedo };
}
