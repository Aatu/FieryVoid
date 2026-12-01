import type { Ship } from '../ship';
// Port of client/model/weapon/aoe.js (area-of-effect weapons and mines; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createAoeClasses(target: Window): Record<string, Any> {

    const Aoe: Any = function Aoe(this: Any, json: Any, ship: Ship) {
    	window.Weapon.call(this, json, ship);
    };
    Aoe.prototype = Object.create(target.Weapon.prototype);
    Aoe.prototype.constructor = Aoe;

    const EnergyMine: Any = function EnergyMine(this: Any, json: Any, ship: Ship) {
    	Aoe.call(this, json, ship);
    };
    EnergyMine.prototype = Object.create(Aoe.prototype);
    EnergyMine.prototype.constructor = EnergyMine;


    const LightEnergyMine: Any = function LightEnergyMine(this: Any, json: Any, ship: Ship) {
    	Aoe.call(this, json, ship);
    };
    LightEnergyMine.prototype = Object.create(Aoe.prototype);
    LightEnergyMine.prototype.constructor = LightEnergyMine;


    const CaptorMine: Any = function CaptorMine(this: Any, json: Any, ship: Ship) {
    	Aoe.call(this, json, ship);
    	this.allocatedRanges = Object.assign({}, this.allocatedRanges);
    	this.data = Object.assign({}, this.data);
    	this.currClass = '';
    	if (this.rangeSetting === undefined) this.rangeSetting = this.range;
    };
    CaptorMine.prototype = Object.create(Aoe.prototype);
    CaptorMine.prototype.constructor = CaptorMine;

    CaptorMine.prototype.initializationUpdate = function () {
    	let ship = this.ship;
    	let stealthSystem = window.shipManager.systems.getSystemByName(ship, "mineStealth");
    	if (stealthSystem && !stealthSystem.isMineRevealed(ship)) {
    		this.range = 0;
    	}

    	this.refreshData();
    	return this
    }

    CaptorMine.prototype.getCurrClass = function () { //get current FC class for display; if none, find first!
    	if (this.currClass == '') {
    		let classes = Object.keys(this.allocatedRanges); //Allocated is always the same for HC, so can serve same purpose as availableAA did.
    		if (classes.length > 0) {
    			this.currClass = classes[0];
    		}
    	}
    	return this.currClass;
    };

    CaptorMine.prototype.canIncrease = function () { //check if can increase rating for current class; can do if preallocated points are unused or allocated points are less than available 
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
    };
    CaptorMine.prototype.canDecrease = function () { //can decrease if something was increased
    	let ship = this.ship;
    	let spawned = Number(ship.spawned);
    	let deploymentTurn = (spawned === -1) ? 1 : spawned + 1;
    	if (window.gamedata.turn !== deploymentTurn) return false;
    	this.getCurrClass(); //Should be getCurrClass or similar? The method in aoe.js is getCurrClass
    	if (this.currClass == '') return false;

    	let allocated = (this.allocatedRanges[this.currClass] === null) ? this.range : this.allocatedRanges[this.currClass];
    	if (allocated > 0) return true;
    	return false;
    };
    CaptorMine.prototype.doIncrease = function () { //increase BFCP usage
    	this.getCurrClass();

    	if (this.currClass == '') return false; //this would mean there are no FC classes whatsover! Should never happen.

    	let allocated = (this.allocatedRanges[this.currClass] === null) ? this.range : this.allocatedRanges[this.currClass];

    	if (allocated < this.range) { //else use regular pool 
    		this.allocatedRanges[this.currClass] = allocated + 1;
    	}
    	this.mineSet = true; //user changed something, assume they are content.	
    	this.refreshData();
    };
    CaptorMine.prototype.doDecrease = function () { //decrease BFCP usage
    	this.getCurrClass();
    	if (this.currClass == '') return false; //this would mean there are no FC classes whatsover!
    	//Decrease could be in current turn, or from previous turn allocation.
    	let allocated = (this.allocatedRanges[this.currClass] === null) ? this.range : this.allocatedRanges[this.currClass];

    	if (allocated > 0) {
    		this.allocatedRanges[this.currClass] = allocated - 1;
    	}
    	this.mineSet = true; //user changed something, assume they are content.	
    	this.refreshData();
    };

    CaptorMine.prototype.refreshData = function () { //refresh description to show correct values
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
    };

    CaptorMine.prototype.canPropagate = function () { //can propagate if set to >0
    	if (this.currClass == '') return false; //this would mean there are no FC classes whatsover!
    	if (this.allocatedRanges[this.currClass] > 0) return true;
    	return false;
    };

    CaptorMine.prototype.getRangeAllocated = function (rangeIndex: Any) { //returns setting for current FC type

    	let rangeSet = 0;
    	let rangeValues: Any = Object.values(this.allocatedRanges);
    	rangeSet = rangeValues[rangeIndex];
    	return rangeSet;
    };
    CaptorMine.prototype.setCurrShipType = function (shipType: Any) { //sets indicated FC type as current (or sets empty as current)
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
    };
    CaptorMine.prototype.doIndividualNotesTransfer = function () { //prepare individualNotesTransfer variable - if relevant for this particular system

    	if (window.gamedata.gamephase == -1) {
    		this.individualNotesTransfer = {};
    		//every point is denoted as single entry with damage class name
    		let shipCategories = Object.keys(this.allocatedRanges);
    		let rangeValues: Any = Object.values(this.allocatedRanges);

    		for (let i = 0; i < shipCategories.length; i++) {
    			let currType = shipCategories[i]!;
    			if (rangeValues[i] == null) rangeValues[i] = this.range; //Set to max range if nothing set by player.

    			// Initialize the array for the current spec
    			this.individualNotesTransfer[currType] = rangeValues[i];
    		}
    	}
    	return true;
    };

    //Save Orders (SAVE_ORDERS_PLAN.md §1.4, Stage 6): the ranges, and the 'player has set them' flag the
    //Deployment commit warning reads. Ranges are set on the turn the mine is placed.
    CaptorMine.prototype.draftStateKeys = ['allocatedRanges', 'mineSet'];
    CaptorMine.prototype.draftStatePhases = [-1];
    CaptorMine.prototype.afterDraftRestore = function () {
    	this.refreshData();
    };


    const ProximityMine: Any = function ProximityMine(this: Any, json: Any, ship: Ship) {
    	Aoe.call(this, json, ship);
    	this.allocatedShipTypes = Object.assign({}, this.allocatedShipTypes);
    	this.data = Object.assign({}, this.data);
    	this.currClass = '';
    	if (this.rangeSetting === undefined) this.rangeSetting = this.range;
    };
    ProximityMine.prototype = Object.create(Aoe.prototype);
    ProximityMine.prototype.constructor = ProximityMine;

    ProximityMine.prototype.initializationUpdate = function () {
    	let ship = this.ship;
    	let stealthSystem = window.shipManager.systems.getSystemByName(ship, "mineStealth");
    	if (stealthSystem && !stealthSystem.isMineRevealed(ship)) {
    		this.range = 0;
    	}

    	this.refreshData();
    	return this
    }

    ProximityMine.prototype.getCurrClass = function () { //get current FC class for display; if none, find first!
    	if (this.currClass == '') {
    		let classes = Object.keys(this.allocatedShipTypes); //Allocated is always the same for HC, so can serve same purpose as availableAA did.
    		if (classes.length > 0) {
    			this.currClass = classes[0];
    		}
    	}
    	return this.currClass;
    };

    ProximityMine.prototype.canSet = function () { //check if can increase rating for current class; can do if preallocated points are unused or allocated points are less than available 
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
    };

    ProximityMine.prototype.doSet = function () { //increase BFCP usage
    	this.getCurrClass();

    	if (this.currClass == '') return false; //this would mean there are no FC classes whatsover! Should never happen.

    	this.allocatedShipTypes[this.currClass] = true;

    	this.mineSet = true; //user changed something, assume they are content.	
    	this.refreshData();
    };

    ProximityMine.prototype.canUnset = function () { //can decrease if something was increased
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
    };

    ProximityMine.prototype.doUnset = function () { //decrease BFCP usage
    	this.getCurrClass();

    	if (this.currClass == '') return false; //this would mean there are no FC classes whatsover! Should never happen.

    	this.allocatedShipTypes[this.currClass] = false;

    	this.mineSet = true; //user changed something, assume they are content.	
    	this.refreshData();
    };

    ProximityMine.prototype.refreshData = function () { //refresh description to show correct values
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
    };

    ProximityMine.prototype.canPropagate = function () { //can propagate if set to >0
    	if (this.currClass == '') return false; //this would mean there are no FC classes whatsover!
    	//if (this.allocatedShipTypes[this.currClass] > 0) return true;
    	return false;
    };


    ProximityMine.prototype.setCurrShipType = function (shipType: Any) { //sets indicated FC type as current (or sets empty as current)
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
    };
    ProximityMine.prototype.doIndividualNotesTransfer = function () { //prepare individualNotesTransfer variable - if relevant for this particular system

    	if (window.gamedata.gamephase == -1) {
    		this.individualNotesTransfer = {};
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
    };

    //Save Orders (SAVE_ORDERS_PLAN.md §1.4, Stage 6): which unit types it attacks, and the 'set' flag.
    ProximityMine.prototype.draftStateKeys = ['allocatedShipTypes', 'mineSet'];
    ProximityMine.prototype.draftStatePhases = [-1];
    ProximityMine.prototype.afterDraftRestore = function () {
    	this.refreshData();
    };

    const AsteroidSalvo: Any = function AsteroidSalvo(this: Any, json: Any, ship: Ship) {
        Aoe.call(this, json, ship);
    };
    AsteroidSalvo.prototype = Object.create(Aoe.prototype);
    AsteroidSalvo.prototype.constructor = AsteroidSalvo;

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
    const EnergyDrainingMine: Any = function EnergyDrainingMine(this: Any, json: Any, ship: Ship) {
    	Aoe.call(this, json, ship);
    	//Plan trap 6: client system fields are shared BY REFERENCE across same-phpclass instances, and
    	//the store line below is per-instance. Two launchers on one hull would otherwise share a
    	//tooltip and the second one built would win.
    	this.data = Object.assign({}, this.data);
    };
    EnergyDrainingMine.prototype = Object.create(Aoe.prototype);
    EnergyDrainingMine.prototype.constructor = EnergyDrainingMine;

    //Mines still available to declare this turn.
    EnergyDrainingMine.prototype.getMinesRemaining = function () {
    	let held = parseInt(this.turnsloaded, 10);
    	if (isNaN(held)) held = 0;
    	return Math.max(0, held - this.fireOrders.length);
    };

    EnergyDrainingMine.prototype.initializationUpdate = function () {
    	let remaining = this.getMinesRemaining();
    	this.maxVariableShots = remaining;
    	this.data["Mines stored"] = remaining + "/" + this.normalload;
    	return this;
    };

    EnergyDrainingMine.prototype.doMultipleHexFireOrders = function (shooter: Ship, hexpos: Any) {

    	if (this.getMinesRemaining() <= 0) {
    		(confirm as Any).error("This <b>" + this.displayName + "</b> has no mines left to launch this turn.");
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

    	this.maxVariableShots = Math.max(0, this.maxVariableShots - fire.shots);

    	return [fire];
    };

    //Unselect the launcher once every held mine has been aimed.
    EnergyDrainingMine.prototype.checkFinished = function () {
    	return this.getMinesRemaining() <= 0;
    };

    return { Aoe, EnergyMine, LightEnergyMine, CaptorMine, ProximityMine, AsteroidSalvo, EnergyDrainingMine };
}
