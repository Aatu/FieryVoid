// Port of client/model/weapon/supportWeapons.js (support weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
import type { WeaponData } from '../../types/system';
import { legacyPrototype, legacyBareGlobal } from '../../legacyCompat';
import type { Ship } from '../ship';
import type { Offset } from '../hexagon/Offset';
import type { ShipSystem } from '../shipSystem';
import type { Weapon } from '../shipSystem';
import type { FireOrder } from '../../types/entries';
import { valuesOf } from '../accessors';
import { nullAsZero } from '../../serverNumbers';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createSupportWeaponsClasses(target: Window) {

    class AbbaiShieldProjector extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
            this.defensiveType = "Shield";    
        }

        override getDefensiveHitChangeMod(target: Ship, shooter: Ship, weapon: Weapon) {
            if (!weapon.ballistic) {
                if (shooter.flight && (window.mathlib.getDistanceBetweenShipsInHex(target, shooter) == 0)) return 0;
            }
            if(nullAsZero(this.turnsloaded) < 1) return 0;

            return window.shipManager.systems.getOutput(target, this);
        }
    }
    legacyPrototype(AbbaiShieldProjector, ['constructor', 'getDefensiveHitChangeMod']);

    class ShieldReinforcement extends target.Weapon {
        declare outputDisplay: string | number;
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initBoostableInfo() {
        	//If fired last turn, keep same boost level.  Will zero boost if NOT fired this turn anyway.
            let count = window.shipManager.power.getBoost(this);
        	this.reinforceAmount = count;       	
        	this.outputDisplay = this.reinforceAmount;

        	if (this.reinforceAmount == 0) {
        		this.outputDisplay = '-'; //'0' is not shown!							
        	}

        	this.data["Capacity"] = window.shipManager.systems.getRemainingHealth(this);

        	return this;
        }

        override hasMaxBoost() {
            return true;
        }

        getMaxBoost() {
            return this.maxBoostLevel;
        }

        override onBoostIncrease() {

        	let aFireOrder = this.fireOrders[0];

        	if(aFireOrder != null){
        		confirm.error("Cannot change Shield Reinforcement after weapon is targeted.");
        		window.shipManager.power.unsetBoost(null, this);		
              	return;	
        	}

        	return;	 		
        }

        override onBoostDecrease() {

        	let aFireOrder = this.fireOrders[0];

        	if(aFireOrder != null){
        		confirm.error("Cannot change Shield Reinforcement after weapon is targeted.");
        		window.shipManager.power.setBoost(this.ship, this); // ts-client-fixes: legacy passed null, and setBoost reads ship.id when it has to add a boost entry back (the decrease removed the last one), so it threw and the decrease stood
              	return;	
        	}

        	return;	   	
        }

        override checkReinforcement(shooter: Ship, target: Ship) {

                if (this.reinforceAmount > 0){ //Check and change reinforce amount for Mindrider Shield Reinforcement!
        			if(!this.confirmReinforcement(shooter, target)){
        			    confirm.error("You do not have enough capacity to reinforce allied unit's shields by that amount.");
        	   			return false;	
        			}	
                }else if(this.reinforceAmount == 0){
                    let html = '';		
        	        html += "WARNING - You have not allocated an amount to reinforce allied ship's shield.";
        	        html += "<br>";
        			confirm.warning(html);	
        			return true;	            	            	
        	    }

        	    return true;
        }

        confirmReinforcement(shooter: Ship, target: Ship) {

        	let canTarget = true;
        	let noOfshields = 0;//Initialise

        	for (const system of valuesOf(target.systems)) {//Check all systems for Thought Shield

        		if (system instanceof window.ThoughtShield) {
        				    noOfshields += 1;//Shield found, add it to tally.
        		}
        	}

        	let output = window.shipManager.systems.getRemainingHealth(this);
        	let totalCost = noOfshields * this.reinforceAmount;

        	if(totalCost > output){	
        		canTarget = false;		
        	}

        	return canTarget;	
        }

        override doIndividualNotesTransfer() { //prepare individualNotesTransfer variable - if relevant for this particular system
        	this.individualNotesTransfer = Array();
        	//Now pass a note to create a damage entry that will either increase or decrease shields strength.

        	let aFireOrder = this.fireOrders[0];

        		if(aFireOrder != null){	//Only pass notes if there is a Fire Order.
        			let shieldBoost = this.reinforceAmount; //What was level of Reinforcement at end of Initial Orders?	
        			if(window.gamedata.gamephase == 1 && (shieldBoost != 0)){
        				this.individualNotesTransfer.push(shieldBoost); //Push change in shield strength to back end for Damage Entry creation if required e.g. over or under 0.
        			}
        		}else{//No point being boosted if not fired.
        		    let count = window.shipManager.power.getBoost(this);

        		    for (let i = 0; i < count; i++) {
        		        window.shipManager.power.unsetBoost(null, this);
        		    }
        		}


        	return true;
        }
    }
    /* Save Orders (SAVE_ORDERS_PLAN.md §1.4): the amount the transfer above sends. It is re-derived
       from the boost entries whenever the system is initialised, but nothing guarantees that happens
       between a restore and the commit, so it is kept as it was. The boosts themselves come back with
       the power entries, and the order with the fire orders. */
    ShieldReinforcement.prototype.draftStateKeys = ['reinforceAmount'];
    ShieldReinforcement.prototype.draftStatePhases = [1];
    legacyPrototype(ShieldReinforcement, ['constructor', 'initBoostableInfo', 'hasMaxBoost', 'getMaxBoost', 'onBoostIncrease', 'onBoostDecrease', 'checkReinforcement', 'confirmReinforcement', 'doIndividualNotesTransfer', 'draftStateKeys', 'draftStatePhases']);

    class ShadeModulator extends target.Weapon {
        declare outputDisplay: string | number;
        declare blanketShield: number;
        declare blanketShade: number;
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initBoostableInfo() {

        	this.outputDisplay = this.output;
        	//this.noHexTargeting = true; 

        	if (this.output == 0) {
        		this.outputDisplay = '-'; //'0' is not shown properly!							
        	}

        	this.data["Capacity"] = this.outputDisplay;

        	return this;
        }

        override hasMaxBoost() {
            return true;
        }

        getMaxBoost() {
            return this.maxBoostLevel;
        }

        override onBoostIncrease() {
        	this.output += 1;

        }

        override onBoostDecrease() {
        	this.output -= 1;

        }

        override canActivate() {
        	if(window.gamedata.gamephase == 3 && (this.firingMode == 1 || this.firingMode == 3)){
        		return true;	
        	}
        	return false; 
        }

        //This creates Fire Orders for Modes 1 and 3.
        override doActivate() {

        	//Check capacity.
        	if(this.firingMode == 1 && this.output <= 3 || this.firingMode == 3 && this.output <= 1){
        		confirm.error("Shade Modulator does not have enough output.");		
        		return; //No more shots to allocated!
        	} 
        		let ship = this.ship;
        		let fireid = ship.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
        		let position = window.shipManager.getShipPosition(ship);			

        		let fire = {
        			id: fireid,
        			type: 'normal',
        			shooterid: ship.id,
        			targetid: -1,
        			weaponid: this.id,
        			calledid: -1,
        			turn: window.gamedata.turn,
        			firingMode: this.firingMode,
        			shots: this.defaultShots,
        			x: position.q,
        			y: position.r,
        			damageclass: 'Blanket',
        			chance: 100,
        			hitmod: 0,
        			notes: "Split" //Used to identify split targeting.
        		};

        		// Push to arrays / fire orders
        		this.fireOrders.push(fire as FireOrder);

        		// Ensure counters exist
        		if (!this.blanketShield) this.blanketShield = 0;
        		if (!this.blanketShade) this.blanketShade = 0;

        		// Add tooltip note based on firing mode
        		if (this.firingMode == 1) {
        			this.output -= 4;
        			this.blanketShield += 1;

        		} else {
        			this.output -= 2;
        			this.blanketShade += 1;			
        		}

        		this.data["Blanket Shield Enhancement"] = this.blanketShield;	
        		this.data["Blanket Shade Enhancement"] = this.blanketShade;				

        }

        //This creates Fire Orders for Modes 2 and 4.
        override doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem): FireOrder[] | FireOrder | undefined {

        	if(target.faction !== "Torvalus Speculators"){
        		confirm.error("Shade Modulator cannot target non-Toralus ships.");		
        		return; //No more shots to allocated!
        	} 

        	if(this.firingMode == 2 && target.flight){
        		confirm.error("Shade Modulator cannot target fighters for Shield Enhancement!");		
        		return; //No more shots to allocated!
        	} 

        	if(this.firingMode == 4){
                let shadingField = window.shipManager.systems.getSystemByName(target, "ShadingField");
                if(!shadingField || !shadingField.active){ // ts-client-fixes: a target without a Shading Field threw; now it gets the error			
        			confirm.error("Shade Modulator can only target Shaded units for Shade Enhancement!");		
        			return; //No more shots to allocated!
        		}	
        	} 

        	//Don't add Firing Order and give player error message if they are out of capacity.
        	if(this.firingMode == 2 && this.output <= 1 || this.firingMode == 4 && this.output <= 0){
        		confirm.error("Shade Modulator does not have enough output.");		
        		return; //No more shots to allocated!
        	} 

        	if(this.firingMode == 2 || this.firingMode == 4){
        		for (let s = 0; s < this.guns; s++) {
        			let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);

        			let fire = {
        				id: fireid,
        				type: 'normal',
        				shooterid: shooter.id,
        				targetid: target.id,
        				weaponid: this.id,
        				calledid: -1,
        				turn: window.gamedata.turn,
        				firingMode: this.firingMode,
        				shots: this.defaultShots,
        				x: "null",
        				y: "null",
        				damageclass: 'Sweeping',
        				chance: 100,
        				hitmod: 0,
        				notes: "Split" //Used to identify split targeting.
        			};

        			if(this.firingMode == 2){
        				this.output -= 2;				
        			} else{
        				this.output -= 1;				
        			}	

        			return fire as unknown as FireOrder; // TYPE-ODDITY: a client-built order literal, as GravityNet
        		}
        	}else{
        		return;
        	};
        }

        override removeMultiModeSplit(ship: Ship, target: Ship) {

        	for (let i = this.fireOrders.length - 1; i >= 0; i--) {
                let fireOrder = this.fireOrders[i]!;	
        		if(this.firingMode == fireOrder.firingMode){ //Find the latest fireOrder for this mode.

                    this.fireOrders.splice(i, 1); // Remove the specific fire order
        			if(fireOrder.firingMode == 1){
        				this.output += 4;
        				this.blanketShield -= 1;
        				this.data["Blanket Shield Enhancement"] = this.blanketShield;															
        			} else if(fireOrder.firingMode == 2){
        				this.output += 2;				
        			} else if(fireOrder.firingMode == 3){
        				this.output += 2;
        				this.blanketShade -= 1;
        				this.data["Blanket Shade Enhancement"] = this.blanketShade;																
        			} else{
        				this.output += 1;						
        			}
           		 	legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: ship, system: this });

                    break; // Exit the loop after removing one matching fire order and recalculating the rest (if required).
        		}	
        	}  
        }

        override removeAllMultiModeSplit(ship: Ship) {

        	for (let i = this.fireOrders.length - 1; i >= 0; i--) {
                let fireOrder = this.fireOrders[i]!;	

                    this.fireOrders.splice(i, 1); // Remove the specific fire order
        			if(fireOrder.firingMode == 1){
        				this.output += 4;	
        				this.blanketShield -= 1;
        				this.data["Blanket Shield Enhancement"] = this.blanketShield;														
        			} else if(fireOrder.firingMode == 2){
        				this.output += 2;				
        			} else if(fireOrder.firingMode == 3){
        				this.output += 2;
        				this.blanketShade -= 1;
        				this.data["Blanket Shade Enhancement"] = this.blanketShade;																
        			} else{
        				this.output += 1;						
        			}
        	}
            legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: ship, system: this });
        }
    }
    legacyPrototype(ShadeModulator, ['constructor', 'initBoostableInfo', 'hasMaxBoost', 'getMaxBoost', 'onBoostIncrease', 'onBoostDecrease', 'canActivate', 'doActivate', 'doMultipleFireOrders', 'removeMultiModeSplit', 'removeAllMultiModeSplit']);


    class TransverseDrive extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
            this.defensiveType = "Blink"; 	 
        }

        override getDefensiveHitChangeMod(target: Ship, shooter: Ship, weapon: Weapon) {
        	if(weapon.ballistic && this.fireOrders.length > 0 && window.gamedata.gamephase == 3){
        		let fireOrder = this.fireOrders[0]!;

        		const notes = fireOrder.notes; // e.g. "shooter: 2,-2 target: 2,0 dis: 2"

        		// Default distance
        		let dis = 0;

        		// Try to extract the number after "dis:"
        		const match = notes.match(/dis:\s*(\d+)/);

        		if (match) {
        			dis = parseInt(match[1], 10);
        		}

        		const mod = dis * 4;
        		return mod;		
        	}else{
        		return 0;
        	}

        }

        override isPosOnSpecialArc(shooter: Ship, target: Offset) { // an Offset: getCompassHeadingOfPoint reads it as a hex only through instanceof Offset
            let shooterPos = window.shipManager.getShipPosition(shooter);
            let heading = window.mathlib.getCompassHeadingOfPoint(shooterPos, target);

            // The 6 hex directions
            const hexDirections = [0, 60, 120, 180, 240, 300];
            const tolerance = 0.5; // degrees

            // Check if heading is within tolerance of any hex direction
            for (let dir of hexDirections) {
                let delta = Math.abs(heading - dir);
                // wrap around 360
                delta = delta > 180 ? 360 - delta : delta;

                if (delta <= tolerance) {
                    return true;
                }
            }
            return false;
        }
    }
    legacyPrototype(TransverseDrive, ['constructor', 'getDefensiveHitChangeMod', 'isPosOnSpecialArc']);


    class GraviticAugmenter extends target.Weapon {
        declare rotationDirection: Any; // set by the React menu
        declare rotationAmount: Any;
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initBoostableInfo() {
        	return this;
        }

        override initializationUpdate() {
        	//Modes 1 & 2 both fire in Initial Orders, so both are ballistic (Mode 1 self-activates
        	//with no target, Mode 2 targets a friendly Warrior flight). Flagging Mode 1 ballistic is
        	//also what lets weaponManager.hasFiringOrder/canOffline recognise its order (their phase
        	//gate keys off system.ballistic). Mode 3 is a Pre-Firing prefire weapon instead.

        	//Pre-Firing is Mode 3's phase, so default an Augmenter to Mode 3 here — BUT only if it hasn't
        	//already committed an order this turn. A weapon that fired Mode 1/2 in Initial Orders must STAY
        	//in the mode it fired: flipping it to 3 makes its committed order's mode disagree with the
        	//weapon, which breaks the spent-locked detection (and would wrongly offer the Gravity-Shift menu
        	//on an already-spent weapon). getOrderThisTurn is defined below but hoisted (prototype method).
        	if (window.gamedata.gamephase == 5) {
        		let committed = this.getOrderThisTurn();
        		if (committed) {
        			this.firingMode = committed.firingMode; //keep the mode it actually fired
        		} else {
        			this.firingMode = 3;
        		}
        	}

        	//We set this.firingMode directly (not via setFiringMode), so the per-mode flags that live in
        	//the *Array properties are NOT re-derived for the new mode. Re-run updateFiringModeData() so
        	//autoFireOnly / hextarget / canTargetAllies etc. all match the current mode. Without this they
        	//keep the Mode-1 defaults, and Mode 3 (Gravity Shifting) breaks in two ways:
        	//  - autoFireOnly stays true, so weaponManager.selectWeapon() bails at its
        	//    `if (weapon.autoFireOnly) return;` guard and the weapon can't be selected to pick a target.
        	//  - hextarget stays true, so the Pre-Firing strategy treats it as a hex weapon and a click on
        	//    the enemy ship never routes to weaponManager.targetShip().
        	//The Augmenter has no ballisticArray/preFiresArray/turnsloadedArray, so this call leaves
        	//ballistic/preFires/turnsloaded untouched (we set those explicitly below).
        	this.updateFiringModeData();

        	this.ballistic = (this.firingMode == 1 || this.firingMode == 2);
        	this.preFires  = (this.firingMode == 3);

        	//Mode 3 rotation defaults, used by the React menu + fire-order encoding.
        	if (typeof this.rotationDirection === 'undefined') this.rotationDirection = 1; //1 = clockwise
        	if (typeof this.rotationAmount === 'undefined') this.rotationAmount = 1;       //1 = 60deg

        	return this;
        }

        //Returns this Augmenter's live (unrolled, this-turn) fire order, or null. Non-destructive display
        //predicate — do NOT clobber turnsloaded to signal "spent" (that corrupts real load state: once
        //zeroed it never restores, so removing the order strands the weapon at 0/1 and unfireable).
        getOrderThisTurn() {
        	//Use for-in (like weaponManager.hasFiringOrder), NOT a length-indexed loop: fireOrders can be a
        	//plain object (from JSON) rather than a JS array, in which case .length is undefined and an
        	//indexed loop silently finds nothing.
        	for (const fo of valuesOf(this.fireOrders)) {
        		if (fo.weaponid == this.id && fo.turn == window.gamedata.turn && !fo.rolled) return fo;
        	}
        	return null;
        }

        //"Spent & locked": once the weapon has committed its order for the turn, it should read as spent
        //(dimmed) and be non-interactive in EVERY phase except the one where the order is still being
        //declared/edited. We key off the ORDER's own `type` (set at creation and never rewritten):
        //  - 'prefiring' => Mode 3, declared in Pre-Firing (phase 5)
        //  - anything else ('ballistic') => Mode 1/2, declared in Initial Orders (phase 1)
        //`type` is more robust than firingMode here because the weapon's firingMode is force-flipped in
        //phase 5; the order's type is immutable. So a committed order is spent-locked whenever we're OUTSIDE
        //its declaration phase (Movement/Firing for a Mode 1/2 order; Firing for a Mode 3 order).
        override isSpentLocked() {
        	let order = this.getOrderThisTurn();
        	if (!order) return false;
        	let declarationPhase = (order.type === 'prefiring') ? 5 : 1;
        	return window.gamedata.gamephase != declarationPhase;
        }

        //Mode 1 uses the green menu's Activate/Deactivate toggle (creates the non-targeted ballistic order).
        override canActivate() {
        	return (window.gamedata.gamephase == 1 && this.firingMode == 1 && this.fireOrders.length === 0);
        }

        override canDeactivate() {
        	return (window.gamedata.gamephase == 1 && this.firingMode == 1 && this.fireOrders.length > 0);
        }

        //Mode 1: create the non-targeted ballistic "Matter Augment" order (no target ship).
        override doActivate() {
        	if (this.firingMode != 1) return;
        	if (this.fireOrders.length > 0) return; //already active

        	let ship = this.ship;
        	let fireid = ship.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
        	let position = window.shipManager.getShipPosition(ship);

        	let fire = {
        		id: fireid,
        		type: 'ballistic',
        		shooterid: ship.id,
        		targetid: -1,
        		weaponid: this.id,
        		calledid: -1,
        		turn: window.gamedata.turn,
        		firingMode: this.firingMode,
        		shots: this.defaultShots,
        		x: position.q,
        		y: position.r,
        		damageclass: 'support',
        		chance: 100,
        		hitmod: 0,
        		notes: ""
        	};

        	this.fireOrders.push(fire as FireOrder);

        	//Once the order exists the green menu hides and the standard remove-fire-order button
        	//takes over, so unselect the weapon (mirrors how targetShip unselects after declaring).
        	if (legacyBareGlobal('weaponManager').isSelectedWeapon(this)) {
        		legacyBareGlobal('weaponManager').unSelectWeapon(this.ship, this);
        	}
        }

        //Mode 1: remove the Matter Augment order (the green menu's Deactivate).
        override doDeactivate() {
        	if (this.firingMode != 1) return;
        	legacyBareGlobal('weaponManager').removeFiringOrder(this.ship, this);
        }

        /* Mode 1 (Matter Weapon Enhancement) is the one mode with a real footprint: the server boosts and
           degrades fire control for every unit in this Augmenter's own ARC and RANGE
           (GraviticAugmenter::isShipInMatterAugmentRange), so the declared area is exactly the 'arc' shape
           with the weapon's own numbers - nothing to pass but the shape.

           Read off the ORDER's firingMode rather than the weapon's: initializationUpdate force-flips the
           weapon to Mode 3 in the Pre-Firing phase, so this.firingMode is not a reliable record of what was
           declared. Modes 2 and 3 name a single target ship, which the map already shows, so neither
           declares an area.

           Gated to Initial Orders - where the order is still editable (isSpentLocked) and where the area is
           what the player is actually deciding about. Its own animation green at a low opacity, so a 20-hex
           wedge does not swamp the units standing in it. */
        override getDeclaredArea() {
        	if (window.gamedata.gamephase != 1) return null;

        	let order = this.getOrderThisTurn();
        	if (!order || order.firingMode != 1) return null;

        	return { shape: 'arc', color: this.getAnimationColourCss(), opacity: 0.05, borderOpacity: 0.2 };
        }

        /* Mode 3 (Gravity Shifting): the React menu sets the chosen direction (1=CW, 2=ACW) and
         * amount (1=60deg, 2=120deg) on the system. We encode them into the fire order's notes as
         * "GA|<dir>|<amt>" so the server (beforeFiringOrderResolution) can read them before
         * calculateHitBase overwrites the field. Mirrors the Hypergraviton Blaster notes pattern. */
        getRotationNotes() {
        	let dir = (this.rotationDirection == 2) ? 2 : 1;
        	let amt = (this.rotationAmount == 2) ? 2 : 1;
        	return "GA|" + dir + "|" + amt;
        }

        /* Called by the React menu after the player picks a new rotation while a Mode 3 order is
         * already declared, so the live order's notes stay in sync with the menu selection. */
        updateRotationNotes() {
        	for (let i = 0; i < this.fireOrders.length; i++) {
        		if (this.fireOrders[i]!.firingMode == 3) {
        			this.fireOrders[i]!.notes = this.getRotationNotes();
        		}
        	}
        }

        /* Stamp the rotation notes onto the Mode 3 prefire order at creation time. weaponManager's
         * generic targetShip() builds the order; this hook lets us inject our notes payload. */
        override onFireOrderCreated(fire: FireOrder) {
        	if (this.firingMode == 3 && fire) {
        		fire.notes = this.getRotationNotes();
        	}
        	return fire;
        }
    }
    legacyPrototype(GraviticAugmenter, ['constructor', 'initBoostableInfo', 'initializationUpdate', 'getOrderThisTurn', 'isSpentLocked', 'canActivate', 'canDeactivate', 'doActivate', 'doDeactivate', 'getDeclaredArea', 'getRotationNotes', 'updateRotationNotes', 'onFireOrderCreated']);




    // GTS_Triad
    class FlareGenerator extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
            this.mode2FiredThisTurn = json.mode2FiredThisTurn ? window.gamedata.turn : -1;
        }

        override getDefensiveHitChangeMod(target: Ship, shooter: Ship, weapon: Weapon) {
            if (this.mode2FiredThisTurn === window.gamedata.turn) {
                let distance = window.mathlib.getDistanceBetweenShipsInHex(target, shooter);
                if (distance <= 0) return 0;
                if (distance <= 1) return 4;
                if (distance <= 2) return 6;
                return 7;
            }
            return 4;
        }

        getDefensiveDamageMod(target: Ship, shooter: Ship, weapon: Weapon) {
            if (this.mode2FiredThisTurn === window.gamedata.turn) {
                let distance = window.mathlib.getDistanceBetweenShipsInHex(target, shooter);
                if (distance <= 0) return 0;
                if (distance <= 1) return 4;
                if (distance <= 2) return 6;
                return 7;
            }
            return 4;
        }

        override initializationUpdate() {
            let committed = this.getOrderThisTurn();

            if (window.gamedata.gamephase == 1) {
                if (!committed) {
                    this.firingMode = 2;
                } else {
                    this.firingMode = committed.firingMode;
                }
            } else if (window.gamedata.gamephase == 3) {
                if (this.mode2FiredThisTurn === window.gamedata.turn) {
                    this.firingMode = 2;
                } else if (!committed) {
                    this.firingMode = 1;
                } else {
                    this.firingMode = committed.firingMode;
                }
            }

            this.updateFiringModeData();
            this.ballistic = (this.firingMode == 2);
            this.preFires = false;

            return this;
        }

        getOrderThisTurn() {
            for (const fo of valuesOf(this.fireOrders)) {
                if (fo.weaponid == this.id && fo.turn == window.gamedata.turn && !fo.rolled) return fo;
            }
            return null;
        }

        override isSpentLocked() {
            let order = this.getOrderThisTurn();
            if (!order) return false;
            let declarationPhase = (order.type === 'ballistic') ? 1 : 3;
            return window.gamedata.gamephase != declarationPhase;
        }

        override canActivate() {
            //not while offline: an unpowered generator does not act, and the server cancels the order (Firing::fireProblems)
            return (window.gamedata.gamephase == 1 && this.firingMode == 2 && !this.getOrderThisTurn() && legacyBareGlobal('weaponManager').isLoaded(this)
                && !window.shipManager.power.isOffline(this.ship, this));
        }

        override canDeactivate() {
            return (window.gamedata.gamephase == 1 && this.firingMode == 2 && !!this.getOrderThisTurn());
        }

        override doActivate() {
            if (this.firingMode != 2) return;
            if (this.getOrderThisTurn()) return;
            if (!legacyBareGlobal('weaponManager').isLoaded(this)) return;
            let ship = this.ship;
            let position = window.shipManager.getShipPosition(ship);
            let fireid = ship.id + "_" + this.id + "_1";

            let fire = {
                id: fireid,
                type: 'ballistic',
                shooterid: ship.id,
                targetid: ship.id,
                weaponid: this.id,
                calledid: -1,
                turn: window.gamedata.turn,
                firingMode: 2,
                shots: 1,
                x: position.q,
                y: position.r,
                damageclass: 'electromagnetic',
                chance: 100,
                hitmod: 0,
                notes: ""
            };

            this.fireOrders.push(fire as FireOrder);
            this.mode2FiredThisTurn = window.gamedata.turn;

            if (legacyBareGlobal('weaponManager').isSelectedWeapon(this)) {
                legacyBareGlobal('weaponManager').unSelectWeapon(this.ship, this);
            }
        }

        override doDeactivate() {
            if (this.firingMode != 2) return;
            this.mode2FiredThisTurn = -1;
            legacyBareGlobal('weaponManager').removeFiringOrder(this.ship, this);
        }
    }
    FlareGenerator.prototype.defensiveType = "Shield";
    FlareGenerator.prototype.defensiveSystem = true;
    legacyPrototype(FlareGenerator, ['constructor', 'defensiveType', 'defensiveSystem', 'getDefensiveHitChangeMod', 'getDefensiveDamageMod', 'initializationUpdate', 'getOrderThisTurn', 'isSpentLocked', 'canActivate', 'canDeactivate', 'doActivate', 'doDeactivate']);

    return { AbbaiShieldProjector, ShieldReinforcement, ShadeModulator, TransverseDrive, GraviticAugmenter, FlareGenerator };
}
