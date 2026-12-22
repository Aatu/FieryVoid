// Port of client/model/system/defensive.js (defensive systems: interceptors, shields, shield generators; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
import type { FighterData, ShipSystemData, WeaponData } from '../../types/system';
import { legacyPrototype, legacyBareGlobal } from '../../legacyCompat';
import type { Ship } from '../ship';
import type { ShipSystem } from '../shipSystem';
import type { Weapon } from '../shipSystem';
import type { FireOrder } from '../../types/entries';
import { getSystemArray, getSystemAt, valuesOf } from '../accessors';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export function createDefensiveClasses(target: Window) {

    class InterceptorMkI extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        	this.defensiveType = "Interceptor";
        }

        override hasMaxBoost() {
        	return true;
        }

        getMaxBoost() {
        	return this.maxBoostLevel;
        }

        override initializationUpdate() {
        	let boost = window.shipManager.power.getBoost(this);
        	if (boost > 0) {
        		this.data["Intercept"] = "-"; //To inform player.
        		this.data["Fire control (fighter/med/cap)"] = "30/-/-";
        	}
        	return this;
        }

        override getDefensiveHitChangeMod(target: Ship, shooter: Ship, weapon: Weapon) {
        	return window.shipManager.systems.getOutputNoBoost(target, this);
        }
    }
    legacyPrototype(InterceptorMkI, ['constructor', 'hasMaxBoost', 'getMaxBoost', 'initializationUpdate', 'getDefensiveHitChangeMod']);

    class InterceptorMkII extends InterceptorMkI {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
        	let boost = window.shipManager.power.getBoost(this);
        	if (boost > 0) {
        		this.data["Intercept"] = "-"; //To inform player.
        		this.data["Fire control (fighter/med/cap)"] = "40/-/-";
        	}
        	return this;
        }
    }
    legacyPrototype(InterceptorMkII, ['constructor', 'initializationUpdate']);

    class InterceptorPrototype extends InterceptorMkI {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(InterceptorPrototype, ['constructor']);

    class Shield extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.defensiveType = "Shield";
        }

        override getDefensiveHitChangeMod(target: Ship, shooter: Ship, weapon: Weapon) {
        	if (!weapon.ballistic) {
        		if (shooter.flight && (window.mathlib.getDistanceBetweenShipsInHex(target, shooter) == 0)) return 0;
        	}
        	return window.shipManager.systems.getOutput(target, this);
        }
    }
    legacyPrototype(Shield, ['constructor', 'getDefensiveHitChangeMod']);

    class EMShield extends Shield {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.defensiveType = "Shield";
        }

        override initializationUpdate() {
        	// Turns systems back on after Capacitor was double charged the previous turn
        	let ship = this.ship;
        	if (ship.faction == "Vorlon Empire") {
        		this.reactivated = true;		
        		if (!this.reactivated && window.gamedata.gamephase === 1 && window.shipManager.power.isOffline(ship, this)) {
        			window.shipManager.power.setOnline(ship, this);
        		}
        	}
        	return this;
        }

        /* EM_STORM_PLAN.md - Storm Defence, a standing order: at a Deployment or Initial Orders commit, post this shield's
           current state, [1] standing or [0] withdrawn. EMShield::generateIndividualNotes writes a note only when that differs
           from what the server has; emStorm.js holds the rules. */
        override doIndividualNotesTransfer() {
        	this.individualNotesTransfer = "";
        	if (!window.emStorm || !legacyBareGlobal('emStorm').isEligible(this.ship, this)) return false;
        	this.individualNotesTransfer = [legacyBareGlobal('emStorm').isDeclared(this) ? 1 : 0];
        	return true;
        }
    }
    //Save Orders: the declaration, in the two phases it is made (SAVE_ORDERS_PLAN.md §1.4).
    EMShield.prototype.draftStateKeys = ['stormDefence'];
    EMShield.prototype.draftStatePhases = [-1, 1];
    legacyPrototype(EMShield, ['constructor', 'initializationUpdate', 'doIndividualNotesTransfer', 'draftStateKeys', 'draftStatePhases']);

    // GTS_Triad
    class FlareShielding extends Shield {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.defensiveType = "Shield";
        }
    }
    legacyPrototype(FlareShielding, ['constructor']);

    class AlphaShadingField extends EMShield {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.defensiveType = "Shield";
        }
    }
    legacyPrototype(AlphaShadingField, ['constructor']);

    class GraviticShield extends Shield {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.defensiveType = "Shield";
        }

        override getDefensiveHitChangeMod(target: Ship, shooter: Ship, weapon: Weapon) {
        	if (!weapon.ballistic) {
        		if (shooter.flight && (window.mathlib.getDistanceBetweenShipsInHex(target, shooter) == 0)) return 0;
        	}

        	let defenceMod = window.shipManager.systems.getOutput(target, this);; // Default value

        	// New check looking for Abbai Shield Projectors and updating front-end values
        	let thisShip = this.ship;
        	if (thisShip.faction == "Abbai Matriarchate") {

        		window.gamedata.ships.forEach((ship: Ship) => {
        			if (ship.faction !== "Abbai Matriarchate") return; //Only Abbai have Projectors.
        			if (ship.team !== target.team) return; // On same team as the target
        			if (window.shipManager.isDestroyed(ship)) return; // Skip destroyed ships
        			if (ship.phpclass == 'alanti' || ship.phpclass == 'pirocia') {  // Only OSAT and Base matter
        				// Process each system in the current ship
        				getSystemArray(ship).forEach((system: ShipSystem) => {
        					if (!(system instanceof window.AbbaiShieldProjector)) return; // Only Shield Reinforcement systems

        					// Process all fire orders for the system, should only be one.
        					system.fireOrders.forEach((fireOrder: FireOrder) => {
        						if (fireOrder.targetid === thisShip.id) {
        							defenceMod += system.output; // Increase defenceMod for this shield
        						}
        					});

        				});
        			}
        		});
        	}

        	return defenceMod;
        }
    }
    legacyPrototype(GraviticShield, ['constructor', 'getDefensiveHitChangeMod']);

    /* Kirishiac orbital refit (KIRISHIAC_ORBITAL_REFITS_PLAN.md) - mirrors KirishiacAdvGravShield in
       baseSystems.php. A Gravitic Shield in every client-side rule: getOutput is the defence mod and the
       ship's shield bucket keeps only the strongest. Its name differs from graviticShield on purpose -
       the Shield Generator coupling in ship.js / power.js is keyed on that name, and this shield needs
       no generator (A1). The class exists because SystemFactory builds `new window[Name]`. */
    class KirishiacAdvGravShield extends GraviticShield {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    //what ShipIcon.showWeaponArc draws a shield's wedge on hover for. An ordinary shield gets it from its static
    //blueprint; this one is built from its own game payload (plan D6), which does not carry it.
    (KirishiacAdvGravShield.prototype as ShipSystem & { defensiveSystem?: boolean }).defensiveSystem = true;
    legacyPrototype(KirishiacAdvGravShield, ['constructor', 'defensiveSystem']);

    class ShieldGenerator extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        override onTurnOff(ship: Ship) {
        	for (const system of valuesOf(ship.systems)) {
        		if (system.name == 'graviticShield') {
        			// Shut it down.
        			system.power.push({
        				id: null,
        				shipid: ship.id,
        				systemid: system.id,
        				type: 1,
        				turn: window.gamedata.turn,
        				amount: 0
        			});
        		}
        	}
        }

        override onTurnOn(ship: Ship) {
        	for (const system of valuesOf(ship.systems)) {
        		if (system.name == 'graviticShield') {
        			// Turn it all on.
        			window.shipManager.power.setOnline(ship, system);
        		}
        	}
        }
    }
    legacyPrototype(ShieldGenerator, ['constructor', 'onTurnOff', 'onTurnOn']);

    class Swrayshield extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.defensiveType = "Shield";
        }

        override getDefensiveHitChangeMod(target: Ship, shooter: Ship, weapon: Weapon) {
        	return 0; //Ray shield does not affect hit chance
        }

        override hasMaxBoost() {
        	return true;
        }

        getMaxBoost() {
        	return this.maxBoostLevel;
        }
    }
    legacyPrototype(Swrayshield, ['constructor', 'getDefensiveHitChangeMod', 'hasMaxBoost', 'getMaxBoost']);

    class CWShield extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.defensiveType = "Shield";
        }

        override getDefensiveHitChangeMod(target: Ship, shooter: Ship, weapon: Weapon) {
        	return 0; //Ray shield does not affect hit chance
        }

        override hasMaxBoost() {
        	return true;
        }

        getMaxBoost() {
        	return this.maxBoostLevel;
        }
    }
    legacyPrototype(CWShield, ['constructor', 'getDefensiveHitChangeMod', 'hasMaxBoost', 'getMaxBoost']);

    class SatyraShield extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.defensiveType = "Shield";
        }

        override getDefensiveHitChangeMod(target: Ship, shooter: Ship, weapon: Weapon) {
        	return 0; //Ray shield does not affect hit chance
        }

        override hasMaxBoost() {
        	return true;
        }

        getMaxBoost() {
        	return this.maxBoostLevel;
        }
    }
    legacyPrototype(SatyraShield, ['constructor', 'getDefensiveHitChangeMod', 'hasMaxBoost', 'getMaxBoost']);

    class Absorbtionshield extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.defensiveType = "Shield";
        }

        override getDefensiveHitChangeMod(target: Ship, shooter: Ship, weapon: Weapon) {
        	return 0; //absorbtion shield does not affect hit chance
        }

        override hasMaxBoost() {
        	return true;
        }

        getMaxBoost() {
        	return this.maxBoostLevel;
        }
    }
    legacyPrototype(Absorbtionshield, ['constructor', 'getDefensiveHitChangeMod', 'hasMaxBoost', 'getMaxBoost']);

    class Particleimpeder extends target.Weapon {
        declare outputDisplay: string | number;
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        	this.defensiveType = "Impeder";
        }

        override getDefensiveHitChangeMod(target: Ship, shooter: Ship, weapon: Weapon) {
        	return window.shipManager.systems.getOutput(target, this);
        	/* now it affects everything!
        	if (shooter.flight) {
        		//only affects fighters
        		return shipManager.systems.getOutput(target, this);
        	} else {
        		return 0;
        	}
        	*/
        }

        override hasMaxBoost() {
        	return true;
        }

        getMaxBoost() {
        	return this.maxBoostLevel;
        }

        override initBoostableInfo() {
        	// Needed because it can chance during initial phase
        	if (window.weaponManager.isLoaded(this)) { } else {
        		let count = window.shipManager.power.getBoost(this);
        		for (let i = 0; i < count; i++) {
        			window.shipManager.power.unsetBoost(null, this);
        		}
        	}

        	this.intercept = this.getInterceptRating();
        	this.data.Intercept = this.getInterceptRating() * -5;
        	this.data.Boostlevel = window.shipManager.power.getBoost(this);

        	//display current boost as output - because that is actual shield rating from Impeder!
        	if (this.data.Boostlevel > 0) {
        		this.outputDisplay = this.data.Boostlevel;
        	} else {
        		this.outputDisplay = '-'; //'0' is not shown!
        	}


        	return this;
        }

        override getInterceptRating() {
        	return 3 + window.shipManager.power.getBoost(this);
        }
    }
    legacyPrototype(Particleimpeder, ['constructor', 'getDefensiveHitChangeMod', 'hasMaxBoost', 'getMaxBoost', 'initBoostableInfo', 'getInterceptRating']);

    class FtrShield extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.defensiveType = "Shield";
        }

        override getDefensiveHitChangeMod(target: Ship, shooter: Ship, weapon: Weapon) {
        	return window.shipManager.systems.getOutput(target, this);
        }
    }
    legacyPrototype(FtrShield, ['constructor', 'getDefensiveHitChangeMod']);

    /*
    	Grav Shield variant for the Abbai Kotha. May be "dropped" during Initial Orders (active = true)
    	to gain +2 thrust; whilst dropped the shield provides no defensive benefit. Toggle persistence
    	and flight-wide replication mirror FtrPetals.
    */
    class FtrGravShield extends target.ShipSystem {
        declare activeMeansOff: boolean;
        declare outputDisplay: string | number;
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.defensiveType = "Shield";
        	this.activeMeansOff = true; //when active, the system is switched OFF (shield dropped) - its icon then looks powered down
        }

        //while dropped (active) the shield provides no defensive benefit
        override getDefensiveHitChangeMod(target: Ship, shooter: Ship, weapon: Weapon) {
        	if (this.active) return 0;
        	return window.shipManager.systems.getOutput(target, this);
        }

        //Called from systemFactory.js (initializeOnLoad) so the flight's thrust/tooltip update on page load.
        override initializationUpdate() {
        	let ship = this.ship;
        	let flight = window.gamedata.getShip((ship as unknown as FighterData).flightid);//Need to convert to full ship info. TYPE-ODDITY: a craft system's ship is its craft

        	if (this.active) {
        		this.outputDisplay = "OFF"; //shield dropped
        		//Incredibly specific here, but it avoids alot of issues trying to pass effects from server
        		if (flight && ship.name == "Kotha") {
        			flight.freethrust = 13; //11 base +2 thrust whilst shield dropped
        		}
        	} else {
        		this.outputDisplay = "-";
        		if (flight && ship.name == "Kotha") {
        			flight.freethrust = 11;
        		}
        	}

        	return this;
        }

        //Buttons are reversed vs FtrPetals: the shield is normally ON, so "Deactivate" drops it (active = true)
        //for +2 thrust and "Activate" raises it again (active = false).
        override canActivate() {
        	if (window.gamedata.gamephase == 1 && this.active) return true; //raise shield (currently dropped)
        	return false;
        }

        override canDeactivate() {
        	if (window.gamedata.gamephase == 1 && !this.active) return true; //drop shield (currently raised)
        	return false;
        }

        override doActivate() { //raise the shield across the whole flight
        	this.setFlightDropped(false);
        }

        override doDeactivate() { //drop the shield across the whole flight
        	this.setFlightDropped(true);
        }

        //Set the dropped state on every FtrGravShield in the flight (flight-wide toggle, like FtrPetals).
        setFlightDropped(dropped: boolean) {
        	let ship = this.ship;
        	let flight = window.gamedata.getShip((ship as unknown as FighterData).flightid); // see initializationUpdate//Need to convert to full ship info.
        	if (flight) {
        		for (let i in flight.systems) {
        			let system = getSystemAt(flight, i); //The fighter
        			if (!window.shipManager.systems.isDestroyed(ship, getSystemAt(flight, i))) {
        				for (const fighterSystem of valuesOf(system.systems)) { //The fighter's systems.
        					if (fighterSystem.name == "FtrGravShield") {
        						fighterSystem.active = dropped; //Set marker for notes.
        					}
        				}
        			}
        		}
        		legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: flight, system: this });
        	}
        }

        override doIndividualNotesTransfer(): Any { // TYPE-ODDITY: returns undefined where the base returns false
        	if (window.gamedata.gamephase == 1) {
        		let active = this.active; //Was dropped this turn.
        		this.individualNotesTransfer = Array();
        		if (active) {
        			this.individualNotesTransfer.push(1);
        		}
        	}
        }
    }
    //Save Orders (SAVE_ORDERS_PLAN.md §1.4): the flight-wide "dropped" marker, kept per fighter as it is set.
    FtrGravShield.prototype.draftStateKeys = ['active'];
    FtrGravShield.prototype.draftStatePhases = [1];
    legacyPrototype(FtrGravShield, ['constructor', 'getDefensiveHitChangeMod', 'initializationUpdate', 'canActivate', 'canDeactivate', 'doActivate', 'doDeactivate', 'setFlightDropped', 'doIndividualNotesTransfer', 'draftStateKeys', 'draftStatePhases']);

    class HeavyInterceptorBattery extends InterceptorMkI {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
        	let boost = window.shipManager.power.getBoost(this);
        	if (boost > 0) {
        		this.data["Intercept"] = "-"; //To inform player.
        		this.data["Fire control (fighter/med/cap)"] = "50/-/-";
        	}
        	return this;
        }
    }
    legacyPrototype(HeavyInterceptorBattery, ['constructor', 'initializationUpdate']);

    class Interdictor extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Interdictor, ['constructor']);

    class FtrInterdictor extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        	this.name = "FtrInterdictor";
        	this.displayName = "Light Interdictor";
        	this.iconPath = "Interdictor.png";
        	this.fireControl = [null, null, null];
        	this.data = {
        		"Damage type": "Standard",
        		"Weapon type": "Particle",
        		"Damage": "0",
        		"Range penalty": "10.00 per hex",
        		"Fire control (fighter/med/cap)": "-/-/-",
        		"Intercept": "-15",
        		"Resolution Priority (ship/fighter)": "1/1",
        		"Special": "May intercept for friendly units. Must have friendly and enemy unit in arc and have friendly unit within 3 hexes.<br>Only one interdictor can be applied to any incoming shot, including ballistics.<br>When intercepting non-ballistic fire from an enemy fighter flight, all enemy fighters have their chance to hit reduced by 15.<br>Note - Automated intercept routines will often prioritise ship or missile fire, so aim Interdictor carefully to make full use of it against enemy fighter fire."
        	};
        	if (this.guns > 1) {
        		this.data["Number of guns"] = this.guns;
        	}
        }
    }
    legacyPrototype(FtrInterdictor, ['constructor']);


    class ThirdspaceShield extends Shield {
        declare outputDisplay: string | number;
        declare currentHealth: number; // sent by the server for this class (optional on ShipSystem)
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.defensiveType = "none";
        }

        override getDefensiveHitChangeMod(target: Ship, shooter: Ship, weapon: Weapon) {
        	//this is made to be a shield just to display arc visually, no actual protection
        	return 0;
        }

        override initializationUpdate() {
        	this.outputDisplay = this.currentHealth;

        	if (this.currentHealth == 0) {
        		this.outputDisplay = '-'; //'0' is not shown!							
        	}

        	return this;
        }

        getGenerator() {
        	let ship = this.ship;
        	for (const system of valuesOf(ship.systems)) {
        		if (system instanceof window.ThirdspaceShieldGenerator) {
        			return system;
        		}
        	}
        	return null;
        }

        canIncrease() {
        	if (this.ship.flight) return false; //Fighters can't increase or decrease shields
        	if (this.currentHealth >= this.maxhealth) return false; //Shield at maximum output.
        	return !!this.getGenerator(); //No generator, can't move shields around.
        }

        canDecrease() {
        	if (this.ship.flight) return false;
        	if (this.currentHealth <= 0) return false;
        	return !!this.getGenerator();
        }

        doIncrease(amount?: number) {
        	let generator = this.getGenerator();
        	if (!generator) return;

        	let increment = Math.min(amount || 1, this.maxhealth - this.currentHealth);
        	if (increment <= 0) return;

        	this.currentHealth += increment;
        	(generator as { storedCapacity: number }).storedCapacity -= increment;
        	this.outputDisplay = this.currentHealth;
        }

        doDecrease(amount?: number) {
        	let generator = this.getGenerator();
        	if (!generator) return;

        	let decrement = Math.min(amount || 1, this.currentHealth);
        	if (decrement <= 0) return;

        	this.currentHealth -= decrement;
        	(generator as { storedCapacity: number }).storedCapacity += decrement;
        	this.outputDisplay = this.currentHealth === 0 ? '-' : this.currentHealth;
        }

        doMin() {
        	this.doDecrease(this.currentHealth);
        }

        doMax() {
        	this.doIncrease(this.maxhealth - this.currentHealth);
        }

        override doIndividualNotesTransfer() { //prepare individualNotesTransfer variable - if relevant for this particular system
        	this.individualNotesTransfer = Array();
        	//Now pass a note to create a damage entry that will either increase or decrease shields strength.
        	let startHealth = window.shipManager.systems.getRemainingHealth(this); //What was the health at start of Initial Orders?
        	let endHealth = this.currentHealth; //currentHealth is effectively the counter for where shield strength ends up.
        	let shieldChange = startHealth - endHealth;//What is the change that should go into Damage Entry. Positive if decreased, negative if increased.

        	if (window.gamedata.gamephase == 1 && (shieldChange != 0)) {
        		this.individualNotesTransfer.push(shieldChange); //Push change in shield strength to back end for Damage Entry creation if required e.g. over or under 0.
        	}

        	return true;
        }

        override afterDraftRestore() {
        	this.initializationUpdate();   //outputDisplay
        }
    }
    /* Save Orders (SAVE_ORDERS_PLAN.md §1.4): where this shield's strength ends up - the transfer above
       sends its difference from the start of the phase. The generator keeps its own half of each move
       (ThirdspaceShieldGenerator.draftStateKeys). ThoughtShield inherits both. */
    ThirdspaceShield.prototype.draftStateKeys = ['currentHealth'];
    ThirdspaceShield.prototype.draftStatePhases = [1];
    legacyPrototype(ThirdspaceShield, ['constructor', 'getDefensiveHitChangeMod', 'initializationUpdate', 'getGenerator', 'canIncrease', 'canDecrease', 'doIncrease', 'doDecrease', 'doMin', 'doMax', 'doIndividualNotesTransfer', 'draftStateKeys', 'draftStatePhases', 'afterDraftRestore']);


    //MINDRIDER THOUGHT SHIELDS
    class ThoughtShield extends ThirdspaceShield {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.defensiveType = "none";
        }

        override getDefensiveHitChangeMod(target: Ship, shooter: Ship, weapon: Weapon) {
        	let thisShip = this.ship;
        	let defenceMod = 0; // Default value

        	// Iterate through all ships
        	window.gamedata.ships.forEach((ship: Ship) => {
        		if (ship.phpclass !== 'Consortium') return; // Only Consortium ships
        		if (ship.team !== target.team) return; // Same team as the target
        		if (window.shipManager.isDestroyed(ship)) return; // Skip destroyed ships

        		// Process each system in the current ship
        		getSystemArray(ship).forEach((system: ShipSystem) => {
        			if (!(system instanceof window.ShieldReinforcement)) return; // Only Shield Reinforcement systems

        			// Calculate baseOutput once
        			const baseOutput = window.shipManager.systems.getRemainingHealth(system);
        			let noOfShieldsBoosted = 0;

        			// Process all fire orders for the system
        			system.fireOrders.forEach((fireOrder: FireOrder) => {
        				if (fireOrder.targetid === thisShip.id) {
        					defenceMod = system.reinforceAmount; // Set defenceMod for this ship
        				}

        				// Check the target ship's systems for Thought Shields
        				const reinforceTarget = window.gamedata.getShip(fireOrder.targetid);
        				noOfShieldsBoosted += getSystemArray(reinforceTarget).filter((s) => s instanceof ThoughtShield).length;
        			});

        			// Handle the case where the Consortium is the target ship
        			if (ship.id === thisShip.id) {
        				const usedOutput = noOfShieldsBoosted * system.reinforceAmount;
        				const remainingOutput = baseOutput - usedOutput;

        				// Count Thought Shields on this ship
        				const ownShields = (thisShip.systems as Any).filter((s: ShipSystem) => s instanceof ThoughtShield).length; // TYPE-ODDITY: systems filtered as an array

        				if (ownShields > 0) {
        					defenceMod = Math.floor(remainingOutput / ownShields);
        				}
        			}
        		});
        	});

        	return defenceMod; // Return the calculated defenceMod
        }
    }
    legacyPrototype(ThoughtShield, ['constructor', 'getDefensiveHitChangeMod']);

    return { InterceptorMkI, InterceptorMkII, InterceptorPrototype, Shield, EMShield, FlareShielding, AlphaShadingField, GraviticShield, KirishiacAdvGravShield, ShieldGenerator, Swrayshield, CWShield, SatyraShield, Absorbtionshield, Particleimpeder, FtrShield, FtrGravShield, HeavyInterceptorBattery, Interdictor, FtrInterdictor, ThirdspaceShield, ThoughtShield };
}
