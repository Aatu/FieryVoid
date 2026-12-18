// Port of client/model/weapon/molecular.js (molecular weapons; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.
import type { WeaponData } from '../../types/system';
import { legacyPrototype, legacyBareGlobal } from '../../legacyCompat';
import type { Ship } from '../ship';
import type { ShipSystem } from '../shipSystem';
import type { FireOrder, IncomingBallistic } from '../../types/entries';
import { valuesOf } from '../accessors';
import { nullAsZero } from '../../serverNumbers';


/** One row of confirm.askForMultipleValues' result for a row with an extra (set-damage) box: the object shape. */
interface MultiValueAllocation { value: number; count: number; extra: number }
/** A Slicer's damage pools for one charge level. */
/** A Slicer waiting for the shared self-interception dialog. */
type SlicerQueueEntry = Window['slicerSelfInterceptQueue'][number];
export interface SlicerPool { dice: number; set: number }

export function createMolecularClasses(target: Window) {

    // classes batch 6: the legacy file-level globals and the hoisted dialog helper, moved up from between the Slicer's
    // methods so the classes are contiguous (load-time assignments only; publication order is the return list below).
    // Legacy top-level vars: globals that the code reads (and reassigns) through the global object.
    target.SLICER_SET_DAMAGE_BLOCK = 6; //points of set damage that buy one self-intercept

    /* Self-interception is declared through its own allocation dialog: the player commits a
       number of damage dice AND/OR a number of whole blocks of set damage, and EACH die and
       EACH block becomes one selfIntercept fire order. The server counts orders (not points)
       when working out how many incoming shots the Slicer may engage, so one order per unit
       of committed capacity is what makes the two ends agree.

       weaponManager.onDeclareSelfInterceptSingleAll (right-click) calls doMultipleSelfIntercept
       synchronously for every similar weapon on the ship, so collect whoever asks within the
       current tick and open a SINGLE dialog for the lot instead of stacking one per weapon. */
    target.slicerSelfInterceptQueue = [];   // [{ship, weapon}]
    target.slicerSelfInterceptTimer = null;

    function openSlicerSelfInterceptDialog() {
    	window.slicerSelfInterceptTimer = null;
    	let queued = window.slicerSelfInterceptQueue;
    	window.slicerSelfInterceptQueue = [];
    	if (queued.length === 0) return;

    	let inputs = [];
    	for (let i = 0; i < queued.length; i++) {
    		let weapon = (queued[i] as SlicerQueueEntry).weapon; // i < length
    		let maxDice = weapon.getRemainingDice();
    		let maxBlocks = Math.floor(weapon.getRemainingSetDamage() / window.SLICER_SET_DAMAGE_BLOCK);
    		if (maxDice <= 0 && maxBlocks <= 0) continue;

    		inputs.push({
    			id: weapon.id,
    			label: weapon.displayName,
    			max: maxDice,
    			min: 0,
    			value: maxDice > 0 ? 1 : 0,
    			extra: {
    				//Entered as POINTS of set damage rather than as a block count, so the number
    				//the player types is the number they see everywhere else on the weapon. The
    				//step keeps it on whole blocks - a part-block buys no interception.
    				max: maxBlocks * window.SLICER_SET_DAMAGE_BLOCK,
    				value: 0,
    				min: 0,
    				step: window.SLICER_SET_DAMAGE_BLOCK,
    				label: 'damage'
    			}
    		});
    	}

    	if (inputs.length === 0) {
    		confirm.error("Molecular Slicer has nothing left to commit to interception.");
    		return;
    	}

    	let header = "Commit to interception - 1 die or " + window.SLICER_SET_DAMAGE_BLOCK + " set damage per intercept";
    	confirm.askForMultipleValues(header, inputs, function (results: Record<string, MultiValueAllocation>) {
    		for (let id in results) {
    			let val = results[id] as MultiValueAllocation; // id from for...in over results
    			let entry = null;
    			for (let k = 0; k < queued.length; k++) {
    				if ((queued[k] as SlicerQueueEntry).weapon.id == (id as unknown as number)) { // TYPE-ODDITY: loose compare of the numeric id with the string results key; k < length
    					entry = queued[k] as SlicerQueueEntry;
    					break;
    				}
    			}
    			if (!entry) continue;
    			//Back from points to whole blocks - one intercept order per block.
    			let blocks = Math.floor((val.extra || 0) / window.SLICER_SET_DAMAGE_BLOCK);
    			entry.weapon.addSelfInterceptOrders(entry.ship, val.value, blocks);
    		}
    	});
    }

    class Molecular extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Molecular, ['constructor']);

    class FusionCannon extends Molecular {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(FusionCannon, ['constructor']);

    class HeavyFusionCannon extends Molecular {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HeavyFusionCannon, ['constructor']);

    class LightfusionCannon extends Molecular {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightfusionCannon, ['constructor']);

    class MolecularDisruptor extends Molecular {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MolecularDisruptor, ['constructor']);

    class SuperHeavyMolecularDisruptor extends Molecular {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SuperHeavyMolecularDisruptor, ['constructor']);



    class LightMolecularDisruptorShip extends Molecular {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(LightMolecularDisruptorShip, ['constructor']);

    class MolecularPenetrator extends Molecular {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MolecularPenetrator, ['constructor']);

    class DestabilizerBeam extends Molecular {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(DestabilizerBeam, ['constructor']);

    class MolecularFlayer extends Molecular {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MolecularFlayer, ['constructor']);

    class FusionAgitator extends Molecular {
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
        	switch (window.shipManager.power.getBoost(this)) {
        		case 0:
        			this.data["Damage"] = '15 - 60';
        			this.data["Boostlevel"] = '0';
        			break;
        		case 1:
        			this.data["Damage"] = '16 - 70';
        			this.data["Boostlevel"] = '1';
        			break;
        		case 2:
        			this.data["Damage"] = '17 - 80';
        			this.data["Boostlevel"] = '2';
        			break;
        		case 3:
        			this.data["Damage"] = '18 - 90';
        			this.data["Boostlevel"] = '3';
        			break;
        		case 4:
        			this.data["Damage"] = '19 - 100';
        			this.data["Boostlevel"] = '4';
        			break;
        		default:
        			this.data["Damage"] = '15 - 60';
        			this.data["Boostlevel"] = '0';
        			break;
        	}
        	return this;
        }
    }
    legacyPrototype(FusionAgitator, ['constructor', 'hasMaxBoost', 'getMaxBoost', 'initBoostableInfo']);

    class EarlyFusionAgitator extends Molecular {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EarlyFusionAgitator, ['constructor']);

    class FusionCutter extends Molecular {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(FusionCutter, ['constructor']);

    class FtrPolarityCannon extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(FtrPolarityCannon, ['constructor']);


    /* ---------------------------------------------------------------------------------
     * Molecular Slicer Beams (Light / regular / Heavy)
     *
     * A Slicer's volley is TWO independent pools, both fixed by how long the weapon has been
     * charging (and, for the Heavy, by firing mode - Raking never draws on more than two
     * turns' worth of charge):
     *     - damage DICE : d10s
     *     - SET damage  : flat points added on top of the dice
     * The player splits BOTH freely across as many shots as they like. Dice ride in the fire
     * order's ->shots field (as they always have); the set-damage allocation rides in ->notes
     * as "MSB|d:<dice>|s:<set>" - the same client->server channel the Hypergraviton Blaster
     * uses for its transfer list (Manager.php copies notes onto the rehydrated FireOrder).
     * molecular.php re-parses and re-clamps both pools server-side; never trust these numbers
     * to arrive intact.
     *
     * Either pool can also be spent on DEFENCE instead: the self-interception dialog takes
     * damage dice and whole blocks of SLICER_SET_DAMAGE_BLOCK set damage, and each die and
     * each block committed becomes one selfIntercept fire order (= one incoming shot the
     * Slicer may engage). The Light Slicer has no interception rating and is excluded.
     * ------------------------------------------------------------------------------- */

    class MolecularSlicerBeamL extends target.Weapon {
        declare handlingInput?: boolean; // set on peer Slicers while one dialog handles them all
        declare slicerPools: Record<number, SlicerPool>;
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        getPools() {
        	let turns = Math.min(3, Math.max(1, nullAsZero(this.turnsloaded)));
        	if(window.gamedata.gamephase == -2) turns = 3; //Always max charge in gamelobby.
        	return this.slicerPools[turns] as SlicerPool; // turns clamped to 1..3, the keys every pool table has
        }

        getShotsUsed() {
        	let shotsUsed = 0;
        	for (let i = 0; i < this.fireOrders.length; i++) {
        		shotsUsed += (this.fireOrders[i] as FireOrder).shots; // i < length
        	}
        	return shotsUsed;
        }

        /* Set damage committed to a single fire order. Freshly declared orders carry it in
           ->setDam; an order that has round-tripped through the server (page reloaded after
           submitting, before the turn resolves) only has the encoded ->notes token left, so fall
           back to reading that. */
        override getOrderSetDamage(fireOrder: FireOrder) {
        	if (typeof fireOrder.setDam === 'number') return fireOrder.setDam;
        	if (typeof fireOrder.notes === 'string') {
        		let match = fireOrder.notes.match(/MSB\|d:(\d+)\|s:(\d+)/);
        		if (match) return parseInt(match[2], 10);
        	}
        	return 0;
        }

        getSetDamageUsed() {
        	let used = 0;
        	for (let i = 0; i < this.fireOrders.length; i++) {
        		used += this.getOrderSetDamage((this.fireOrders[i] as FireOrder)); // i < length
        	}
        	return used;
        }

        override getRemainingDice() {
        	return Math.max(0, this.getPools().dice - this.getShotsUsed());
        }

        override getRemainingSetDamage() {
        	return Math.max(0, this.getPools().set - this.getSetDamageUsed());
        }

        override checkForWastedShots() {
        	//Drives the "this ship still has shots left" warning at commit. Unspent capacity in
        	//either pool is simply lost, so flag both.
        	return (this.getRemainingDice() > 0 || this.getRemainingSetDamage() > 0);
        }

        override initializationUpdate() {
        	let pools = this.getPools();
        	let defensiveDice = 0;
        	let defensiveSet = 0;
        	let defensiveShots = 0;

        	this.data["Max number of Dice"] = pools.dice;
        	this.data["Max Set Damage"] = pools.set;

        	if (window.gamedata.gamephase == 3) {
        		for (const fireOrder of valuesOf(this.fireOrders)) {
        			if (fireOrder.type != "selfIntercept") continue;
        			//Each self-intercept order costs one die OR one block of set damage and buys one
        			//engagement, so the two are reported as a single "Defensive Shots" count rather
        			//than as two separate lines the player has to add up.
        			defensiveShots++;
        			defensiveDice += fireOrder.shots;
        			defensiveSet += this.getOrderSetDamage(fireOrder);
        		}

        		this.data["Defensive Shots"] = defensiveShots;
        		this.data["Offensive Dice"] = this.getShotsUsed() - defensiveDice;
        		this.data["Remaining Dice"] = this.getRemainingDice();
        		this.data["Remaining Set Damage"] = this.getRemainingSetDamage();
        	}

        	//Displayed damage is what the OFFENSIVE half of the volley can still produce, so
        	//anything already committed to self-interception comes off the top.
        	let dice = Math.max(0, pools.dice - defensiveDice);
        	let set = Math.max(0, pools.set - defensiveSet);
        	this.data["Damage"] = "" + (dice + set) + "-" + (dice * 10 + set);

        	return this;
        }

        isLegalToFireMode(shooter: Ship) {
        	return true;
        }

        override doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem) {

        	if (this.handlingInput) {
        		this.handlingInput = false;
        		return [];
        	}

        	// Identify all Molecular Slicers currently selected
        	let slicers: MolecularSlicerBeamL[] = [];
        	let systems = window.gamedata.selectedSystems;
        	for (let i in systems) {
        		let sys = systems[i];
        		if (sys instanceof MolecularSlicerBeamL) {
        			if (legacyBareGlobal('weaponManager').isOnWeaponArc(shooter, target, sys)) {
        				slicers.push(sys);
        			}
        		}
        	}

        	// Validity Checks
        	let inputs = [];
        	let isFlight = target.flight;
        	for (let i in slicers) {
        		let slicer = slicers[i] as MolecularSlicerBeamL; // i from for...in over the pushed array

        		// Mode check (for Heavy Slicer)
        		if (!slicer.isLegalToFireMode(shooter)) {
        			return [];
        		}

        		// Ammo check - either pool on its own is enough to declare a shot with
        		let remainingDice = slicer.getRemainingDice();
        		let remainingSet = slicer.getRemainingSetDamage();
        		if (remainingDice <= 0 && remainingSet <= 0) continue; //Skip empty

        		inputs.push({
        			id: slicer.id,
        			label: slicer.displayName,
        			max: remainingDice,
        			//A shot may be made of set damage alone, so committing 0 dice is legal.
        			min: 0,
        			value: isFlight ? Math.min(1, remainingDice) : remainingDice,
        			multiplier: isFlight,
        			extra: {
        				max: remainingSet,
        				//Ships: pour the whole remaining set-damage pool into this shot by default,
        				//mirroring the dice box. Fighters: default to none, since a flight rarely
        				//needs it and spending it here would starve the rest of the volley.
        				value: isFlight ? 0 : remainingSet,
        				min: 0,
        				label: 'damage'
        			}
        		});
        	}

        	if (inputs.length === 0) {
        		confirm.error("Molecular Slicer does not have enough damage dice or set damage to target another shot.");
        		return;
        	}

        	// Mark peers as handled
        	for (let i in slicers) {
        		if ((slicers[i] as MolecularSlicerBeamL).id !== this.id) { // i from for...in over the pushed array
        			(slicers[i] as MolecularSlicerBeamL).handlingInput = true;
        		}
        	}

        	// Callback function
        	let onConfirm = function (results: Record<string, MultiValueAllocation>) {
        		for (let id in results) {
        			let val = results[id] as MultiValueAllocation; // id from for...in over results
        			let weapon = null;

        			// Find weapon instance - look in selectedSystems
        			for (let k in slicers) {
        				if ((slicers[k] as MolecularSlicerBeamL).id == (id as unknown as number)) { // TYPE-ODDITY: loose compare of the numeric id with the string results key; k from for...in
        					weapon = slicers[k] as MolecularSlicerBeamL;
        					break;
        				}
        			}
        			if (!weapon) continue;

        			let damagePerShot = val.value;
        			let setPerShot = val.extra || 0;
        			let shotsToFire = val.count || 1;

        			if (damagePerShot <= 0 && setPerShot <= 0) continue; //nothing allocated to this weapon

        			//Resolve the called system per weapon - don't reassign the shared `system`, or
        			//the second Slicer in the dialog would inherit the first one's walked-up parent.
        			let calledid = -1;
        			if (system && target.flight) { //Slicers CAN target individual fighters!
        				let calledSystem = system;
        				// When the system is a subsystem, make all damage go through the parent.
        				while (calledSystem.parentId > 0) {
        					calledSystem = window.shipManager.systems.getSystem(target, calledSystem.parentId) as ShipSystem; // TYPE-ODDITY: assumes the parent system exists
        				}
        				calledid = calledSystem.id;
        			}

        			//Check valid shot?
        			let chance = window.weaponManager.calculateHitChange(shooter, target, weapon, calledid).hitChance;
        			if (chance < 1) continue;

        			for (let s = 0; s < shotsToFire; s++) {
        				//Recalculated per shot: every order this weapon has already declared adds a
        				//further cumulative -5% (calculateSpecialHitChanceMod counts existing orders).
        				chance = window.weaponManager.calculateHitChange(shooter, target, weapon, calledid).hitChance;
        				let fireid = shooter.id + "_" + weapon.id + "_" + (weapon.fireOrders.length + 1);
        				weapon.resolveFireOrder(damagePerShot, setPerShot, shooter, target, fireid, calledid, chance);
        			}
        		}
        	};

        	if (isFlight) {
        		confirm.askForMultipleValues("Allocate damage dice (d10), shots and set damage", inputs, onConfirm);
        	} else {
        		confirm.askForMultipleValues("Allocate damage dice (d10) and set damage", inputs, onConfirm);
        	}

        	return [];
        }

        override resolveFireOrder(dice: number, setDam: number, shooter: Ship, target: Ship, fireid: string, calledid: number, chance: number) {
        	let fire = {
        		id: fireid,
        		type: 'normal',
        		shooterid: shooter.id,
        		targetid: target.id,
        		weaponid: this.id,
        		calledid: calledid,
        		turn: window.gamedata.turn,
        		firingMode: this.firingMode,
        		shots: dice,
        		setDam: setDam,
        		x: "null",
        		y: "null",
        		damageclass: 'Sweeping',
        		chance: chance,
        		hitmod: 5,
        		//"Split" stays as the long-standing split-shot marker; the MSB token carries this
        		//shot's dice/set-damage allocation to molecular.php, which strips it back out
        		//before anything is written to the fire order log.
        		notes: "Split MSB|d:" + dice + "|s:" + setDam
        	};

        	this.fireOrders.push(fire as unknown as FireOrder); // TYPE-ODDITY: a client-built order without the server's result fields (as special.ts)

        	legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: this.ship, system: this });

        	// Check if finished
        	if (this.checkFinished()) {
        		legacyBareGlobal('weaponManager').unSelectWeapon(this.ship, this);
        	}
        	let weaponArray = [] //onShipTargeted() expects an array, so convert.
        	weaponArray.push(this);
            legacyBareGlobal('webglScene').customEvent('ShipTargeted', {shooter: this.ship, target: target, weapons: weaponArray})	
        }

        override checkSelfInterceptSystem() {
        	//The Light Slicer has no interception rating and can never be committed to defensive
        	//fire (weaponManager.canSelfInterceptSingle rejects it on that basis too - stated here
        	//as well so the rule lives with the weapon).
        	if (this.intercept < 1) return false;
        	//Needs a spare die, or a whole spare block of set damage, to commit anything.
        	if (this.getRemainingDice() <= 0 && this.getRemainingSetDamage() < window.SLICER_SET_DAMAGE_BLOCK) return false;
        	return true;
        }

        /* ── Manual interception (MANUAL_INTERCEPTION_PLAN.md Stage 7) ─────────────────────────────────
           THE SERVER'S ARITHMETIC IS WHAT DICTATES THE SHAPE. MolecularSlicerBeamL::getInterceptionMod
           (molecular.php) counts selfIntercept orders as how many shots the Slicer is ALLOWED to engage
           and distinct 'intercept' targetids as how many it HAS engaged, and pays out the full rating only
           while engaged <= allowed. A bare 'intercept' order with no marker behind it is therefore worth
           EXACTLY NOTHING - which is why the Slicer could not simply be let onto the generic path.

           So one manual intercept is TWO orders:
             - a selfIntercept order, which spends one die or one whole block of set damage and buys one
               engagement (identical to what the self-interception dialog produces), and
             - the targeted intercept order, which names the shot to spend it on.

           Capacity the player already bought through the dialog is REUSED rather than paid for twice: an
           unmatched marker is spare capacity. That is D4's conversion expressed in this weapon's own
           currency - the generic path deletes the marker it finds, this one spends it.

           Capacity is counted per intercept ORDER, not per distinct target: one order is one engagement and
           costs one die, whether or not it lands on a shot this weapon is already engaging.

           ⚠ THE SERVER HAD TO BE TAUGHT THE SAME (bug found in game 4306, 2026-08-20). Its own
           getInterceptionMod compares DISTINCT targetids against the marker count, so 22 engagements
           stacked on 2 shots read as "2 of 22 spent" - and the automation cheerfully spent the other 20
           markers all over again, 44 defensive shots against 4 missiles. The correction is in
           MolecularSlicerBeamL::beforeFiringOrderResolution, which no longer pads $guns for an 'intercept'
           order, so automateIntercept's budget comes out as (markers - manual intercepts + spare). Do NOT
           "fix" it at this end by counting distinct targets here - that would undercharge the pool instead,
           letting one die buy any number of engagements against the same shot.
           See MANUAL_INTERCEPTION_PLAN.md §16. */
        override getSpareInterceptCapacity() {
        	let markers = 0;
        	let engagements = 0;
        	for (let i = 0; i < this.fireOrders.length; i++) {
        		let fire = this.fireOrders[i] as FireOrder; // i < length
        		if (fire.turn != window.gamedata.turn) continue;
        		if (fire.type === 'selfIntercept') markers++;
        		else if (fire.type === 'intercept') engagements++;
        	}
        	return markers - engagements;
        }

        override canDeclareManualIntercept(ship: Ship) {
        	//The Light Slicer has no interception rating and can never be committed to defensive fire.
        	if (this.intercept < 1) return false;
        	//An engagement the player has already paid for through the dialog.
        	if (this.getSpareInterceptCapacity() > 0) return true;
        	//Otherwise there has to be a die, or a WHOLE block of set damage, left to spend. Same test
        	//checkSelfInterceptSystem makes - a part-block buys nothing.
        	return (this.getRemainingDice() > 0 || this.getRemainingSetDamage() >= window.SLICER_SET_DAMAGE_BLOCK);
        }

        override declareManualIntercept(ship: Ship, ball: IncomingBallistic, mode: number) {
        	if (!this.canDeclareManualIntercept(ship)) return 0;

        	//Buy the engagement unless one is already paid for. addSelfInterceptOrders is the SAME call
        	//the dialog makes: it unshifts the marker to the front of the array (index order drives the
        	//cumulative -5%, so defensive orders must lead) and runs recalculateForIntercept(true) to
        	//charge the offensive shots for it. Dice first, exactly as the dialog spends them.
        	if (this.getSpareInterceptCapacity() <= 0) {
        		if (this.getRemainingDice() > 0) {
        			this.addSelfInterceptOrders(ship, 1, 0);
        		} else {
        			this.addSelfInterceptOrders(ship, 0, 1);
        		}
        	}

        	this.fireOrders.push({
        		id: ship.id + "_" + this.id + "_" + (this.fireOrders.length + 1),
        		type: 'intercept',
        		shooterid: ship.id,
        		//An intercept order's targetid is the id of the FIRE ORDER it is stopping.
        		targetid: ball.fireOrder.id as number, // TYPE-ODDITY: a fire-order id (number from the server, "shooter_weapon_n" on a client-built order) stored in targetid
        		weaponid: this.id,
        		calledid: -1,
        		turn: window.gamedata.turn,
        		firingMode: mode,
        		//ZERO of both pools. The die (or block) was spent by the marker above, and getShotsUsed /
        		//getSetDamageUsed sum EVERY order in the array - carrying a 1 here would charge the pool
        		//twice and silently eat a die out of the offensive volley.
        		shots: 0,
        		setDam: 0,
        		x: "null",
        		y: "null",
        		damageclass: this.data["Weapon type"].toLowerCase()
        	} as unknown as FireOrder); // TYPE-ODDITY: client-built order (as special.ts)

        	legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: ship, system: this });
        	return 1;
        }

        override doMultipleSelfIntercept(ship: Ship) {
        	for (let q = 0; q < window.slicerSelfInterceptQueue.length; q++) {
        		if ((window.slicerSelfInterceptQueue[q] as SlicerQueueEntry).weapon === this) return; //already queued this tick (q < length)
        	}
        	window.slicerSelfInterceptQueue.push({ ship: ship, weapon: this });

        	if (window.slicerSelfInterceptTimer !== null) return;
        	window.slicerSelfInterceptTimer = window.setTimeout(openSlicerSelfInterceptDialog, 0);
        }

        /* Creates one selfIntercept fire order per committed die and per committed block of set
           damage. Orders are unshifted so they sit at the FRONT of the array: both the client's
           hit-chance display and the server's calculateHitBase derive each offensive shot's
           cumulative -5% from its index in this list, so defensive orders must come first for the
           two ends to agree. */
        addSelfInterceptOrders(ship: Ship, dice: number, blocks: number) {
        	let total = dice + blocks;
        	if (total <= 0) return;

        	for (let i = 0; i < total; i++) {
        		//Dice first, then the set-damage blocks. Each order spends exactly one or the other.
        		let usesDie = (i < dice);
        		let diceSpent = usesDie ? 1 : 0;
        		let setSpent = usesDie ? 0 : window.SLICER_SET_DAMAGE_BLOCK;
        		let fireid = ship.id + "_" + this.id + "_" + (this.fireOrders.length + 1);

        		this.fireOrders.unshift({
        			id: fireid,
        			type: "selfIntercept",
        			shooterid: ship.id,
        			targetid: ship.id,
        			weaponid: this.id,
        			calledid: -1,
        			turn: window.gamedata.turn,
        			firingMode: this.firingMode,
        			shots: diceSpent,
        			setDam: setSpent,
        			x: "null",
        			y: "null",
        			addToDB: true,
        			damageclass: this.data["Weapon type"].toLowerCase(),
        			//Self-intercept orders never pass through the server's calculateHitBase, so this
        			//token survives in the stored row (harmless - the combat log only prints orders
        			//with rolled !== 0). It is also what getOrderSetDamage reads back if the page is
        			//reloaded after submitting but before the turn resolves.
        			notes: "MSB|d:" + diceSpent + "|s:" + setSpent
        		} as unknown as FireOrder); // TYPE-ODDITY: client-built order (as special.ts)

        		this.recalculateForIntercept(true); //each defensive order costs the offensive shots 5%
        	}

        	legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: ship, system: this });
        	if (this.checkFinished()) legacyBareGlobal('weaponManager').unSelectWeapon(ship, this);
        }

        override calculateSpecialHitChanceMod(shooter: Ship, target: Ship, calledid?: number) {
        	let mod = 0;
        	//Check fireOrders length and deduct (length -1 *5)
        	let currentShots = this.fireOrders.length; //
        	mod -= Math.max(0, currentShots); //This is called when considering the NEXT shot.  So can just use current length as mod.

            if(target.flight &&  calledid && calledid !== -1){ //Has fireorder against fighter unit, and is a called shot
                mod += 8; //CalledShotmod is -8, so just compensate for that.            
            }

        	return mod;
        }

        override recalculateFireOrders(shooter: Ship, fireOrderNo: number) {

        	for (let i = 0; i < this.fireOrders.length; i++) {
        		const fireOrder = this.fireOrders[i] as FireOrder; // i < length

        		// Ensure we only include fireOrders for the current turn and weapon, and only fireORders AFTER the one we are currently removing.
        		if (fireOrder.weaponid === this.id && fireOrder.turn === window.gamedata.turn && i > fireOrderNo) {
        			(fireOrder.chance as number) += fireOrder.hitmod as number; // set by this weapon's own split-shot code; undefined would give NaN as before
        		}
        	}

        }

        /* Re-prices the OFFENSIVE shots when a defensive order is added or withdrawn: each one costs them
           a further cumulative 5%.

           Both defensive kinds are skipped. selfIntercept always was; 'intercept' was added with the manual
           path (Stage 7) because a manual intercept order carries neither ->chance nor ->hitmod, so the
           arithmetic below would write NaN into it - harmless in itself (nothing reads an intercept order's
           chance, and Manager.php drops the field on POST) but it would surface as "NaN%" the moment
           anything did. */
        override recalculateForIntercept(add: boolean) {
        	for (let i = 0; i < this.fireOrders.length; i++) {
        		const fireOrder = this.fireOrders[i] as FireOrder; // i < length
        		if (fireOrder.type !== "selfIntercept" && fireOrder.type !== "intercept") {
        			if (add) {
        				(fireOrder.chance as number) -= fireOrder.hitmod as number;
        			} else {
        				(fireOrder.chance as number) += fireOrder.hitmod as number; // set by this weapon's own split-shot code; undefined would give NaN as before
        			}
        		}
        	}

        }

        override checkFinished() {
        	//Nothing left to declare only once BOTH pools are spent - leftover set damage can still
        	//be poured into a dice-less shot, so dice running out alone isn't "finished".
        	return (this.getRemainingDice() <= 0 && this.getRemainingSetDamage() <= 0);
        }
    }
    //Dice / set-damage available by turns charged. Overridden by the heavier varieties; kept
    //in step with maxDiceArray + setDamageArray in molecular.php.
    MolecularSlicerBeamL.prototype.slicerPools = {
    	1: { dice: 4, set: 4 },
    	2: { dice: 6, set: 6 },
    	3: { dice: 8, set: 8 }
    };
    /* The Slicer does not spend GUNS on interception: it spends dice and set damage out of a shared
       pool, and each defensive order costs the offensive shots 5% through recalculateForIntercept. A
       generic "one order per gun" allocation would misprice all three sizes and corrupt the pool
       arithmetic, so it stays out of weaponManager's per-gun path. It is NOT out of manual
       interception - it declares through the two hooks below (Stage 7). The Hyperplasma Cutter sets
       the same flag and implements the same two hooks in its own currency (one die per click,
       TRIAD_ADVANCED_FEATURES_PLAN.md §2). */
    MolecularSlicerBeamL.prototype.usesCustomInterceptAllocation = true;
    legacyPrototype(MolecularSlicerBeamL, ['constructor', 'slicerPools', 'getPools', 'getShotsUsed', 'getOrderSetDamage', 'getSetDamageUsed', 'getRemainingDice', 'getRemainingSetDamage', 'checkForWastedShots', 'initializationUpdate', 'isLegalToFireMode', 'doMultipleFireOrders', 'resolveFireOrder', 'checkSelfInterceptSystem', 'usesCustomInterceptAllocation', 'getSpareInterceptCapacity', 'canDeclareManualIntercept', 'declareManualIntercept', 'doMultipleSelfIntercept', 'addSelfInterceptOrders', 'calculateSpecialHitChanceMod', 'recalculateFireOrders', 'recalculateForIntercept', 'checkFinished']);

    class MolecularSlicerBeamM extends MolecularSlicerBeamL {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    MolecularSlicerBeamM.prototype.slicerPools = {
    	1: { dice: 8, set: 12 },
    	2: { dice: 12, set: 24 },
    	3: { dice: 16, set: 36 }
    };
    legacyPrototype(MolecularSlicerBeamM, ['constructor', 'slicerPools']);

    class MolecularSlicerBeamH extends MolecularSlicerBeamL {
        declare slicerPools: Record<number, SlicerPool>;
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override getPools() {
        	let turns = Math.min(3, Math.max(1, nullAsZero(this.turnsloaded)));
        	//Raking mode can never draw on a three-turn charge - it is capped at two turns' output
        	//(see setSystemDataWindow). Mirrored server-side by getEffectiveTurnsLoaded().
        	if (this.firingMode == 2) turns = Math.min(2, turns);
        	if(window.gamedata.gamephase == -2) turns = 3; //Always max charge in gamelobby.	
        	return this.slicerPools[turns] as SlicerPool; // turns clamped to 1..3, the keys every pool table has
        }

        override initializationUpdate() {
        	this.fireControl = this.fireControlArray[this.firingMode]; //reset

        	//Pool sizes and the damage readout (including the Raking-at-full-charge cap) all come
        	//out of getPools(), so the base implementation covers them.
        	MolecularSlicerBeamL.prototype.initializationUpdate.call(this);

        	//Piercing Mode at 1 or 2 turn charge doesn't get -20% hitchance
        	//if(this.turnsloaded < 3 && (this.firingMode == 1 || this.firingMode == 3)){
        	if(nullAsZero(this.turnsloaded) < 3 && this.firingMode == 1){
        		this.data["Fire control (fighter/med/cap)"] = '20/30/40';
        	}

            if((this.startArcArray.length ?? 0) > 0){ // an object (keyed by mode) has no length: skipped, as before //More than one arc e.g. Battlecruiser
        		this.data["Arc"] = this.startArcArray[0] + "..." + this.endArcArray[0] + ", " +  this.startArcArray[1] + "..." + this.endArcArray[1];
        	}

        	return this;
        }

        override calculateSpecialHitChanceMod(shooter: Ship, target: Ship, calledid?: number) {
        	let mod = 0;
        	//Check fireOrders length and deduct (length -1 *5)
        	let currentShots = this.fireOrders.length; //
        	mod -= Math.max(0, currentShots); //This is called when considering the NEXT shot.  So can just use current length as mod.

        	//if (this.turnsloaded < 3 && (this.firingMode == 1 || this.firingMode == 3)) mod += 4;
        	if (nullAsZero(this.turnsloaded) < 3 && this.firingMode == 1) mod += 4;	

            if(target.flight &&  calledid && calledid !== -1){ //Has fireorder against fighter unit, and is a called shot
                mod += 8; //CalledShotmod is -8, so just compensate for that.            
            }

        	return mod;
        }

        // H inherits doMultipleFireOrders from L now that L handles grouping and delegation.
        // We only need to override isLegalToFireMode.
        override isLegalToFireMode(shooter: Ship) {
        	if (nullAsZero(this.turnsloaded) >= 3) {
        		const currentMode = this.firingMode;

        		for (let i = this.fireOrders.length - 1; i >= 0; i--) {
        			//Self-intercept orders are defensive and carry whatever mode the weapon happened
        			//to be set to when they were declared - they aren't a mode commitment, so they
        			//must not trip the Piercing/Raking mixing guard.
        			if ((this.fireOrders[i] as FireOrder).type === "selfIntercept") continue; // i < length

        			const existingMode = (this.fireOrders[i] as FireOrder).firingMode; // i < length

        			//const existingPiercing = (existingMode === 1 || existingMode === 3);
        			//const currentPiercing = (currentMode === 1 || currentMode === 3);
        			const existingPiercing = existingMode === 1;
        			const currentPiercing = currentMode === 1;

        			if (existingPiercing !== currentPiercing) {
        				confirm.error("You cannot mix Piercing and Raking modes whilst at full charge.");
        				return false;
        			}
        		}
        	}
        	return true;
        }

        override removeMultiModeSplit(ship: Ship, target: Ship) {

        	let removed = false;

        	if (target) {
        		// Search from newest → oldest
        		for (let i = this.fireOrders.length - 1; i >= 0; i--) {
        			const fireOrder = this.fireOrders[i] as FireOrder; // i < length
        			if (fireOrder.type === "selfIntercept") continue; //has its own remove button

        			if (this.firingMode == fireOrder.firingMode && fireOrder.targetid == target.id) {
        				// Remove the matching fire order
        				this.fireOrders.splice(i, 1);
        				removed = true;
        				break;
        			}
        		}
        	}

        	// If NONE matched, remove the last OFFENSIVE fire order instead. Self-intercept orders
        	// are peeled off with the dedicated intercept-remove button (which also fixes up the
        	// remaining shots' hit chances), so they must not be swept up here.
        	if (!removed) {
        		for (let i = this.fireOrders.length - 1; i >= 0; i--) {
        			if ((this.fireOrders[i] as FireOrder).type === "selfIntercept") continue; // i < length
        			this.fireOrders.splice(i, 1);
        			removed = true;
        			break;
        		}
        	}

        	// Always fire the events if something was removed
        	if (removed) {
        		legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: ship, system: this });
        		legacyBareGlobal('webglScene').customEvent('SplitOrderRemoved', { shooter: ship, target: target });
        	}
        }

        override removeAllMultiModeSplit(ship: Ship) {

        	for (let i = this.fireOrders.length - 1; i >= 0; i--) {
        		this.fireOrders.splice(i, 1); // Remove the specific fire order

        	}

        	legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: ship, system: this });
        }
    }
    MolecularSlicerBeamH.prototype.slicerPools = {
    	1: { dice: 8, set: 12 },
    	2: { dice: 16, set: 24 },
    	3: { dice: 24, set: 36 }
    };
    /* Piercing and Raking shots can stand side by side (below full charge), and their fire control differs
       by mode, as does the +4 Piercing-below-full-charge correction in calculateSpecialHitChanceMod above -
       both read this.firingMode. So the display paths may switch the Slicer into a shot's OWN mode to price
       it (weaponManager.setModeForFireOrder); restoreFiringMode then re-runs initializationUpdate to put
       back the pool-based "Damage" and the Piercing fire-control readout the switch overwrote. Without this
       the INCOMING list priced a Raking shot with Piercing fire control once the Slicer was switched back. */
    MolecularSlicerBeamH.prototype.displaysOrdersInOwnMode = true;
    legacyPrototype(MolecularSlicerBeamH, ['constructor', 'slicerPools', 'getPools', 'initializationUpdate', 'calculateSpecialHitChanceMod', 'displaysOrdersInOwnMode', 'isLegalToFireMode', 'removeMultiModeSplit', 'removeAllMultiModeSplit']);

    class MultiphasedCutterL extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MultiphasedCutterL, ['constructor']);

    class MultiphasedCutter extends target.Weapon {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
        	if (this.firingMode == 2) {
        		this.data["Shots Remaining"] = this.guns - this.fireOrders.length;
        	} else {
        		delete this.data["Shots Remaining"];
        	}
        	return this;
        }

        override checkFinished() {
        	if (this.fireOrders.length > 2) return true;
        	return false;
        }

        override doMultipleFireOrders(shooter: Ship, target: Ship, system: ShipSystem): FireOrder[] | undefined {

        	let shotsOnTarget = 1; //we're only ever allocating one shot at a time for this weapon.

        	if (this.fireOrders.length > 2) return;

        	let fireOrdersArray = []; // Store multiple fire orders

        	for (let s = 0; s < shotsOnTarget; s++) {
        		let fireid = shooter.id + "_" + this.id + "_" + (this.fireOrders.length + 1);
        		let calledid = -1;

        		if (system) {
        			// When the system is a subsystem, make all damage go through
        			// the parent.
        			while (system.parentId > 0) {
        				system = window.shipManager.systems.getSystem(target, system.parentId) as ShipSystem; // ts-client-fixes: the called system is the target's (legacy read an undeclared `ship`, as weaponManager names the target) // TYPE-ODDITY: assumes the parent system exists
        			}

        			calledid = system.id;
        		}

        		let chance = window.weaponManager.calculateHitChange(shooter, target, this, calledid).hitChance;
        		if (chance < 1) continue;

        		let fire = {
        			id: fireid,
        			type: 'normal',
        			shooterid: shooter.id,
        			targetid: target.id,
        			weaponid: this.id,
        			calledid: calledid,
        			turn: window.gamedata.turn,
        			firingMode: this.firingMode,
        			shots: 1,
        			x: "null",
        			y: "null",
        			damageclass: 'Sweeping',
        			chance: chance,
        			hitmod: 0,
        			notes: "Split"
        		};

        		fireOrdersArray.push(fire); // Store each fire order
        	}

        	return fireOrdersArray as unknown as FireOrder[]; // Return all fire orders (TYPE-ODDITY: client-built order literals, as special.ts)
        }
    }
    legacyPrototype(MultiphasedCutter, ['constructor', 'initializationUpdate', 'checkFinished', 'doMultipleFireOrders']);

    return { Molecular, FusionCannon, HeavyFusionCannon, LightfusionCannon, MolecularDisruptor, SuperHeavyMolecularDisruptor, LightMolecularDisruptorShip, MolecularPenetrator, DestabilizerBeam, MolecularFlayer, FusionAgitator, EarlyFusionAgitator, FusionCutter, FtrPolarityCannon, MolecularSlicerBeamL, openSlicerSelfInterceptDialog, MolecularSlicerBeamM, MolecularSlicerBeamH, MultiphasedCutterL, MultiphasedCutter };
}
