import type { WeaponData } from '../../types/system';
import type { Ship } from '../ship';
import { legacyPrototype } from '../../legacyCompat';
import type { FireOrder } from '../../types/entries';
import type { Offset } from '../hexagon/Offset';
import { nullAsZero } from '../../serverNumbers';
// Port of client/model/weapon/aoe.js (area-of-effect weapons and mines; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createAoeClasses(target: Window) {

    class Aoe extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Aoe, ['constructor']);

    class EnergyMine extends Aoe {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EnergyMine, ['constructor']);


    class LightEnergyMine extends Aoe {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightEnergyMine, ['constructor']);


    class CaptorMine extends Aoe {
        declare allocatedRanges: Any; // target type -> range or null (null read as max range); Any: the `=== null ? range : x` reads feed unguarded arithmetic
        declare currClass: string; // TYPE-ODDITY: undefined after next/prevCurrClass when the current class is not among the keys (classes[-1]); it then indexes the "undefined" key, as legacy
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        	this.allocatedRanges = Object.assign({}, this.allocatedRanges);
        	this.data = Object.assign({}, this.data);
        	this.currClass = '';
        	if (this.rangeSetting === undefined) this.rangeSetting = this.range;
        }

        override initializationUpdate() {
        	let ship = this.ship;
        	let stealthSystem = window.shipManager.systems.getSystemByName(ship, "mineStealth");
        	if (stealthSystem && !stealthSystem.isMineRevealed(ship)) {
        		this.range = 0;
        	}

        	this.refreshData();
        	return this
        }

        getCurrClass() { //get current FC class for display; if none, find first!
        	if (this.currClass == '') {
        		let classes = Object.keys(this.allocatedRanges); //Allocated is always the same for HC, so can serve same purpose as availableAA did.
        		if (classes.length > 0) {
        			this.currClass = classes[0] as string;
        		}
        	}
        	return this.currClass;
        }

        canIncrease() { //check if can increase rating for current class; can do if preallocated points are unused or allocated points are less than available
        	//always needs to check that allocated are less than maximum and allocated total is less than total maximum
        	let ship = this.ship;
        	let spawned = Number(ship.spawned);
        	let deploymentTurn = (spawned === -1) ? 1 : spawned + 1;
        	//console.log("Mine: " + ship.name + " (id: " + ship.id + ") | spawned: " + ship.spawned + " | turn: " + gamedata.turn + " | deploymentTurn: " + deploymentTurn);

        	if (window.gamedata.turn !== deploymentTurn) {
        		//console.log("  BLOCKED: Not deployment turn");
        		return false;
        	}
        	this.getCurrClass();
        	if (this.currClass == '') return false; //this would mean there are no FC classes whatsover! Should never happen.

        	//how many are allocated?
        	let allocated = (this.allocatedRanges[this.currClass] === null) ? this.range : this.allocatedRanges[this.currClass];
        	//how many are allowed?
        	let allowed = this.range;
        	if (allocated >= allowed) return false; //full allowance for this FC type filled	

        	//if (available <= 0) { //Could go under 0 after damage?
        	//	return false;
        	//}
        	return true;
        }

        canDecrease() { //can decrease if something was increased
        	let ship = this.ship;
        	let spawned = Number(ship.spawned);
        	let deploymentTurn = (spawned === -1) ? 1 : spawned + 1;
        	if (window.gamedata.turn !== deploymentTurn) return false;
        	this.getCurrClass(); //Should be getCurrClass or similar? The method in aoe.js is getCurrClass
        	if (this.currClass == '') return false;

        	let allocated = (this.allocatedRanges[this.currClass] === null) ? this.range : this.allocatedRanges[this.currClass];
        	if (allocated > 0) return true;
        	return false;
        }

        doIncrease() { //increase BFCP usage
        	this.getCurrClass();

        	if (this.currClass == '') return false; //this would mean there are no FC classes whatsover! Should never happen.

        	let allocated = (this.allocatedRanges[this.currClass] === null) ? this.range : this.allocatedRanges[this.currClass];

        	if (allocated < this.range) { //else use regular pool 
        		this.allocatedRanges[this.currClass] = allocated + 1;
        	}
        	this.mineSet = true; //user changed something, assume they are content.	
        	this.refreshData();
        }

        doDecrease() { //decrease BFCP usage
        	this.getCurrClass();
        	if (this.currClass == '') return false; //this would mean there are no FC classes whatsover!
        	//Decrease could be in current turn, or from previous turn allocation.
        	let allocated = (this.allocatedRanges[this.currClass] === null) ? this.range : this.allocatedRanges[this.currClass];

        	if (allocated > 0) {
        		this.allocatedRanges[this.currClass] = allocated - 1;
        	}
        	this.mineSet = true; //user changed something, assume they are content.	
        	this.refreshData();
        }

        override refreshData() { //refresh description to show correct values
        	let classes = Object.keys(this.allocatedRanges);
        	let entryName = '';
        	let currType = '';
        	let range = null;
        	let hiddenDisplay = '';
        	let ship = this.ship;
        	if (window.gamedata.gamephase !== -2) if (!window.gamedata.isMyOrTeamOneShip(ship)) hiddenDisplay = '?';

        	let stealthSystem = window.shipManager.systems.getSystemByName(ship, "mineStealth");
        	//if (stealthSystem && !stealthSystem.isMineRevealed(ship)) {
        	//    //hiddenDisplay = "?";
        	//	this.data["Max Range"] = hiddenDisplay;		
        	//}else{
        	//	this.data["Max Range"] = this.range;			
        	//}

        	this.data["Fire control (fighter/med/cap)"] = this.fireControl[0] * 5 + '/' + this.fireControl[1] * 5 + '/' + this.fireControl[2] * 5;

        	for (let i = 0; i < classes.length; i++) {
        		currType = classes[i]!;
        		range = this.allocatedRanges[currType];
        		if (range == null) range = this.range;
        		if (hiddenDisplay == '?') range = hiddenDisplay;
        		//entry should exist, just change it to show current values
        		entryName = ' - ' + currType;
        		this.data[entryName + " range"] = range;
        	}

        	//rebuild damage display from current minDamage/maxDamage
        	if (this.minDamage === this.maxDamage) {
        		this.data["Damage"] = this.maxDamage;
        	} else {
        		this.data["Damage"] = this.minDamage + "-" + this.maxDamage;
        	}
        }

        canPropagate() { //can propagate if set to >0
        	if (this.currClass == '') return false; //this would mean there are no FC classes whatsover!
        	if (this.allocatedRanges[this.currClass] > 0) return true;
        	return false;
        }

        getRangeAllocated(rangeIndex: number) { //returns setting for current FC type

        	let rangeSet = 0;
        	let rangeValues = Object.values(this.allocatedRanges);
        	rangeSet = rangeValues[rangeIndex] as number; // allocatedRanges values (range or null; undefined past the end, as legacy)
        	return rangeSet;
        }

        setCurrShipType(shipType: string) { //sets indicated FC type as current (or sets empty as current)
        	this.currClass = ''; //will do if desired type does not exist here, which is rare but possible
        	let classes = Object.keys(this.allocatedRanges);
        	let currType = '';
        	for (let i = 0; i < classes.length; i++) {
        		currType = classes[i]!;
        		if (currType == shipType) { //exists!
        			this.currClass = currType;
        			return; //no need to loop further
        		}
        	}
        }

        override doIndividualNotesTransfer() { //prepare individualNotesTransfer variable - if relevant for this particular system

        	if (window.gamedata.gamephase == -1) {
        		this.individualNotesTransfer = {}; // TYPE-ODDITY: an object here, a string on ShipSystem
        		//every point is denoted as single entry with damage class name
        		let shipCategories = Object.keys(this.allocatedRanges);
        		let rangeValues = Object.values(this.allocatedRanges);

        		for (let i = 0; i < shipCategories.length; i++) {
        			let currType = shipCategories[i]!;
        			if (rangeValues[i] == null) rangeValues[i] = this.range; //Set to max range if nothing set by player.

        			// Initialize the array for the current spec
        			this.individualNotesTransfer[currType] = rangeValues[i];
        		}
        	}
        	return true;
        }

        override afterDraftRestore() {
        	this.refreshData();
        }
    }
    //Save Orders (SAVE_ORDERS_PLAN.md §1.4, Stage 6): the ranges, and the 'player has set them' flag the
    //Deployment commit warning reads. Ranges are set on the turn the mine is placed.
    CaptorMine.prototype.draftStateKeys = ['allocatedRanges', 'mineSet'];
    CaptorMine.prototype.draftStatePhases = [-1];
    legacyPrototype(CaptorMine, ['constructor', 'initializationUpdate', 'getCurrClass', 'canIncrease', 'canDecrease', 'doIncrease', 'doDecrease', 'refreshData', 'canPropagate', 'getRangeAllocated', 'setCurrShipType', 'doIndividualNotesTransfer', 'draftStateKeys', 'draftStatePhases', 'afterDraftRestore']);


    class ProximityMine extends Aoe {
        declare allocatedShipTypes: Record<string, boolean>;
        declare currClass: string; // TYPE-ODDITY: undefined after next/prevCurrClass when the current class is not among the keys (classes[-1]); it then indexes the "undefined" key, as legacy
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        	this.allocatedShipTypes = Object.assign({}, this.allocatedShipTypes);
        	this.data = Object.assign({}, this.data);
        	this.currClass = '';
        	if (this.rangeSetting === undefined) this.rangeSetting = this.range;
        }

        override initializationUpdate() {
        	let ship = this.ship;
        	let stealthSystem = window.shipManager.systems.getSystemByName(ship, "mineStealth");
        	if (stealthSystem && !stealthSystem.isMineRevealed(ship)) {
        		this.range = 0;
        	}

        	this.refreshData();
        	return this
        }

        getCurrClass() { //get current FC class for display; if none, find first!
        	if (this.currClass == '') {
        		let classes = Object.keys(this.allocatedShipTypes); //Allocated is always the same for HC, so can serve same purpose as availableAA did.
        		if (classes.length > 0) {
        			this.currClass = classes[0] as string;
        		}
        	}
        	return this.currClass;
        }

        canSet() { //check if can increase rating for current class; can do if preallocated points are unused or allocated points are less than available
        	//always needs to check that allocated are less than maximum and allocated total is less than total maximum
        	let ship = this.ship;
        	let spawned = Number(ship.spawned);
        	let deploymentTurn = (spawned === -1) ? 1 : spawned + 1;

        	if (window.gamedata.turn !== deploymentTurn) {
        		return false;
        	}
        	this.getCurrClass();
        	if (this.currClass == '') return false; //this would mean there are no FC classes whatsover! Should never happen.

        	//how many are allocated?
        	let allocated = (this.allocatedShipTypes[this.currClass]);
        	//Is it set to false?
        	if (allocated) return false; //Already set to true	

        	return true;
        }

        doSet() { //increase BFCP usage
        	this.getCurrClass();

        	if (this.currClass == '') return false; //this would mean there are no FC classes whatsover! Should never happen.

        	this.allocatedShipTypes[this.currClass] = true;

        	this.mineSet = true; //user changed something, assume they are content.	
        	this.refreshData();
        }

        canUnset() { //can decrease if something was increased
        	//always needs to check that allocated are less than maximum and allocated total is less than total maximum
        	let ship = this.ship;
        	let spawned = Number(ship.spawned);
        	let deploymentTurn = (spawned === -1) ? 1 : spawned + 1;

        	if (window.gamedata.turn !== deploymentTurn) {
        		return false;
        	}
        	this.getCurrClass();
        	if (this.currClass == '') return false; //this would mean there are no FC classes whatsover! Should never happen.

        	//how many are allocated?
        	let allocated = (this.allocatedShipTypes[this.currClass]);
        	//Is it set to false?
        	if (!allocated) return false; //Already set to false	

        	return true;
        }

        doUnset() { //decrease BFCP usage
        	this.getCurrClass();

        	if (this.currClass == '') return false; //this would mean there are no FC classes whatsover! Should never happen.

        	this.allocatedShipTypes[this.currClass] = false;

        	this.mineSet = true; //user changed something, assume they are content.	
        	this.refreshData();
        }

        override refreshData() { //refresh description to show correct values
        	let classes = Object.keys(this.allocatedShipTypes);
        	let entryName = '';
        	let currType = '';
        	let attack = null;
        	let hiddenDisplay = '';
        	let ship = this.ship;
        	if (window.gamedata.gamephase !== -2) if (!window.gamedata.isMyOrTeamOneShip(ship)) hiddenDisplay = '?';

        	let stealthSystem = window.shipManager.systems.getSystemByName(ship, "mineStealth");
        	//if (stealthSystem && !stealthSystem.isMineRevealed(ship)) {
        	//	this.data["Max Range"] = hiddenDisplay;		
        	//}else{
        	//	this.data["Max Range"] = this.range;		
        	//}

        	for (let i = 0; i < classes.length; i++) {
        		currType = classes[i]!;
        		attack = this.allocatedShipTypes[currType];
        		if (hiddenDisplay == '?') {
        			attack = hiddenDisplay;
        		} else if (attack == true) {
        			attack = "Yes";
        		} else {
        			attack = "No";
        		}
        		//entry should exist, just change it to show current values
        		//entryName = ' - ' + currType;
        		this.data[" - Attack " + currType] = attack;
        	}

        	//rebuild damage display from current minDamage/maxDamage
        	if (this.minDamage === this.maxDamage) {
        		this.data["Damage"] = this.maxDamage;
        	} else {
        		this.data["Damage"] = this.minDamage + "-" + this.maxDamage;
        	}
        }

        canPropagate() { //can propagate if set to >0
        	if (this.currClass == '') return false; //this would mean there are no FC classes whatsover!
        	//if (this.allocatedShipTypes[this.currClass] > 0) return true;
        	return false;
        }

        setCurrShipType(shipType: string) { //sets indicated FC type as current (or sets empty as current)
        	this.currClass = ''; //will do if desired type does not exist here, which is rare but possible
        	let classes = Object.keys(this.allocatedShipTypes);
        	let currType = '';
        	for (let i = 0; i < classes.length; i++) {
        		currType = classes[i]!;
        		if (currType == shipType) { //exists!
        			this.currClass = currType;
        			return; //no need to loop further
        		}
        	}
        }

        override doIndividualNotesTransfer() { //prepare individualNotesTransfer variable - if relevant for this particular system

        	if (window.gamedata.gamephase == -1) {
        		this.individualNotesTransfer = {}; // TYPE-ODDITY: an object here, a string on ShipSystem
        		//every point is denoted as single entry with damage class name
        		let shipCategories = Object.keys(this.allocatedShipTypes);
        		let attackValues = Object.values(this.allocatedShipTypes);

        		for (let i = 0; i < shipCategories.length; i++) {
        			let currType = shipCategories[i]!;
        			//if (attackValues[i] == null) attackValues[i] = this.range; //Set to max range if nothing set by player.

        			// Initialize the array for the current spec
        			this.individualNotesTransfer[currType] = attackValues[i];
        		}
        	}
        	return true;
        }

        override afterDraftRestore() {
        	this.refreshData();
        }
    }
    //Save Orders (SAVE_ORDERS_PLAN.md §1.4, Stage 6): which unit types it attacks, and the 'set' flag.
    ProximityMine.prototype.draftStateKeys = ['allocatedShipTypes', 'mineSet'];
    ProximityMine.prototype.draftStatePhases = [-1];
    legacyPrototype(ProximityMine, ['constructor', 'initializationUpdate', 'getCurrClass', 'canSet', 'doSet', 'canUnset', 'doUnset', 'refreshData', 'canPropagate', 'setCurrShipType', 'doIndividualNotesTransfer', 'draftStateKeys', 'draftStatePhases', 'afterDraftRestore']);

    class AsteroidSalvo extends Aoe {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(AsteroidSalvo, ['constructor']);

    /* WALKERS OF SIGMA-957 - ENERGY DRAINING MINE (WALKERS_OF_SIGMA_PLAN.md 3.6, Stage 6).
     * Client half of EnergyDrainingMine (AoE.php) - keep the pair symmetric.
     *
     * It is BallisticTorpedo's storage UI over a HEX target: turnsloaded is the number of mines held,
     * one right-click on a hex declares one mine, and the launcher stays selected until the store is
     * spent. Everything else (the arc test, the range test, the ballistic phase gate) is
     * weaponManager.targetHex's, which routes a canSplitShots weapon here.
     *
     * ⚠️ REMAINING IS DERIVED, NOT COUNTED DOWN FROM A STORED FIELD. torpedo.js keeps a running
     * this.maxVariableShots, which comes back from the server at its FULL value on every poll - so a
     * page reload with two mines already declared reports three still available. turnsloaded minus the
     * orders actually standing cannot drift, and it stays right when an order is withdrawn (the shared
     * withdraw path in weaponManager.removeFiringOrderMulti pops the order, which is all this needs).
     * maxVariableShots is still kept in step for the generic UI that reads it.
     */
    class EnergyDrainingMine extends Aoe {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        	//Plan trap 6: client system fields are shared BY REFERENCE across same-phpclass instances, and
        	//the store line below is per-instance. Two launchers on one hull would otherwise share a
        	//tooltip and the second one built would win.
        	this.data = Object.assign({}, this.data);
        }

        //Mines still available to declare this turn.
        getMinesRemaining() {
        	let held = parseInt(this.turnsloaded, 10);
        	if (isNaN(held)) held = 0;
        	return Math.max(0, held - this.fireOrders.length);
        }

        override initializationUpdate() {
        	let remaining = this.getMinesRemaining();
        	this.maxVariableShots = remaining;
        	this.data["Mines stored"] = remaining + "/" + this.normalload;
        	return this;
        }

        override doMultipleHexFireOrders(shooter: Ship, hexpos: Offset) { //weaponManager.targetHex passes an Offset

        	if (this.getMinesRemaining() <= 0) {
        		confirm.error("This <b>" + this.displayName + "</b> has no mines left to launch this turn.");
        		return [];
        	}

        	let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);

        	let fire = {
        		id: fireid,
        		type: 'ballistic',
        		shooterid: shooter.id,
        		targetid: -1,
        		weaponid: this.id,
        		calledid: -1,
        		turn: window.gamedata.turn,
        		firingMode: this.firingMode,
        		shots: this.defaultShots,
        		x: hexpos.q,
        		y: hexpos.r,
        		//The launcher is Electromagnetic; the icon layer treats an unknown class generically, which
        		//is what a probe that deals no damage wants.
        		damageclass: 'electromagnetic',
        		notes: "Split"
        	};

        	this.maxVariableShots = Math.max(0, nullAsZero(this.maxVariableShots) - fire.shots);

        	return [fire] as unknown as FireOrder[]; // TYPE-ODDITY: a client-built order literal, as GravityNet
        }

        //Unselect the launcher once every held mine has been aimed.
        override checkFinished() {
        	return this.getMinesRemaining() <= 0;
        }
    }
    legacyPrototype(EnergyDrainingMine, ['constructor', 'getMinesRemaining', 'initializationUpdate', 'doMultipleHexFireOrders', 'checkFinished']);

    return { Aoe, EnergyMine, LightEnergyMine, CaptorMine, ProximityMine, AsteroidSalvo, EnergyDrainingMine };
}
