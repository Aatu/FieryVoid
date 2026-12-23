// Port of client/model/system/baseSystems.js (the core ship systems: reactor, engine, scanner, C&C, hangar, ...; game and lobby). Every global the legacy file defined is
// returned by create…Classes(target), in definition order, and published on the page by publish.ts.
//
// Converted by scripts/ts-port/flat.py + fix.py + loadtime.py (TYPESCRIPT_CLIENT_LOG.md, batch 21): the legacy top level
// is the factory body. Constructor functions, NOT classes, with assigned (enumerable) prototype methods: later legacy
// files subclass them the old way (`X.call(this, …)`, `Object.create(X.prototype)`). Base classes are read from the
// loader target while loading, other client globals from window at call time, same-file classes as local bindings.

import type { BayShipOrder, DraftState, HangarDisplayEntry, HangarLaunchOrder, HangarOccupancy, HangarUsageEntry, LcvShipOrder, PendingFlightOrder, PendingLcvDockOrder, ShipSystemData, WeaponData } from '../../types/system';
import { legacyPrototype, legacyBareGlobal } from '../../legacyCompat';
import type { Ship, ShipBlueprint } from '../ship';
import type { Fighter, ShipSystem, SystemHost, Weapon } from '../shipSystem';
import type { DamageEntry, FireOrder, MovementEntry } from '../../types/entries';
import type { AbductionChain } from '../../types/gamedata';
import { countOf, getSystemArray, getSystemAt, valueAt, valuesOf } from '../accessors';

/** A mine controller's weapon row (MineController.getMineWeapons): numbered within its display-name group when the ship has several. */
export interface MineWeaponEntry {
    id: number;
    name: string;
    displayName: string;
    indexInGroup: number;
    label: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** CnC.getIniativeProjection: every ship's projected totals by ship id (`raw` = the rolled total, simultaneous movement). */
type IniativeProjection = Record<number, { iniative: number; raw: number }>;

export function createBaseSystemsClasses(target: Window) {

    class Reactor extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        override hasMaxBoost() {
        	return true;
        }
    }
    legacyPrototype(Reactor, ['constructor', 'hasMaxBoost']);

    class MagGravReactor extends Reactor {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        override hasMaxBoost() {
        	return true;
        }
    }
    legacyPrototype(MagGravReactor, ['constructor', 'hasMaxBoost']);

    class MagGravReactorTechnical extends Reactor {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        override hasMaxBoost() {
        	return true;
        }
    }
    legacyPrototype(MagGravReactorTechnical, ['constructor', 'hasMaxBoost']);

    class AdvancedSingularityDrive extends Reactor {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        override hasMaxBoost() {
        	return true;
        }
    }
    legacyPrototype(AdvancedSingularityDrive, ['constructor', 'hasMaxBoost']);

    class SubReactorUniversal extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SubReactorUniversal, ['constructor']);


    class Scanner extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        override isScanner() {
        	return true;
        }

        override hasMaxBoost() {
        	if ((this.maxBoostLevel as number) > 0) { // TYPE-ODDITY: maxBoostLevel may be null (null > 0 is false)
        		return true;
        	} else {
        		return false;
        	}
        }
    }
    legacyPrototype(Scanner, ['constructor', 'isScanner', 'hasMaxBoost']);

    class SWScanner extends Scanner {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        override hasMaxBoost() {
        	return true;
        }
    }
    legacyPrototype(SWScanner, ['constructor', 'hasMaxBoost']);

    class AntiquatedScanner extends Scanner {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        override hasMaxBoost() {
        	return true;
        }
    }
    legacyPrototype(AntiquatedScanner, ['constructor', 'hasMaxBoost']);

    class ElintScanner extends Scanner {
        declare jealousElintTurn?: number | null; // client-set (designateJealous / standDownJealous)
        declare static getJealousArray: (ship: Ship) => ElintScanner | null;
        declare static getFleetShips: (ship: Ship) => Ship[];
        declare static getJealousQuota: (ship: Ship) => number;
        declare static countJealousDesignated: (ship: Ship) => number;
        declare static canDesignateJealous: (ship: Ship) => boolean;
        declare static isDesignatedJealous: (ship: Ship) => boolean;
        declare static designateJealous: (ship: Ship) => void;
        declare static ELINT_EW_TYPES: string[];
        declare static standDownJealous: (ship: Ship) => void;
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        /* ===== JEALOUS ELINT (Triad - TRIAD_ADVANCED_FEATURES_PLAN.md §3) ======================================
           Mirrors ElintScanner in baseSystems.php. A Jealous array lists "ELINT" but only works as one on a turn
           it was DESIGNATED in Initial Orders, and a fleet (= slot) may designate ceil(N/4) of its N Jealous
           ships per turn. jealousElintTurn is that designation: set locally by the tooltip button, posted at
           the commit, and sent back by the server for the current turn (masked from enemies during Initial
           Orders). Everything that asks "is this an ELINT?" goes through shipManager.getSpecialAbilitySystem,
           which asks isSpecialAbilityActive below - so SOEW/SDEW/BDEW/DIST/JAM/Detect Stealth buttons and every
           ELINT read follow the designation with no call-site changes. */
        override isJealousElint() {
        	return Array.isArray(this.specialAbilities) && this.specialAbilities.indexOf("JealousELINT") !== -1;
        }

        isJealousElintActive() {
        	return this.jealousElintTurn !== undefined && this.jealousElintTurn !== null && this.jealousElintTurn == window.gamedata.turn;
        }

        override isSpecialAbilityActive(ability: string) {
        	if (ability === "ELINT" && this.isJealousElint()) return this.isJealousElintActive();
        	return true;
        }

        override doIndividualNotesTransfer() {
        	this.individualNotesTransfer = "";
        	if (window.gamedata.gamephase != 1 || !this.isJealousElint() || !window.gamedata.isMyShip(this.ship)) return false;
        	this.individualNotesTransfer = [this.isJealousElintActive() ? 1 : 0];
        	return true;
        }
    }
    //Save Orders (SAVE_ORDERS_PLAN.md §1.4): the designation, in the one phase it is made. Undefined on every
    //other ELINT array, which getDraftState skips.
    ElintScanner.prototype.draftStateKeys = ['jealousElintTurn'];
    ElintScanner.prototype.draftStatePhases = [1];
    legacyPrototype(ElintScanner, ['constructor', 'isJealousElint', 'isJealousElintActive', 'isSpecialAbilityActive', 'doIndividualNotesTransfer', 'draftStateKeys', 'draftStatePhases']);

    //The ship's Jealous ELINT array (in any state), or null.
    ElintScanner.getJealousArray = function (ship: Ship) {
    	if (!ship || ship.flight || !ship.systems) return null;
    	for (const system of valuesOf(ship.systems)) {
    		if (system instanceof ElintScanner && system.isJealousElint()) return system;
    	}
    	return null;
    };

    //The units of this ship's fleet, the ship itself included (as ElintScanner::getJealousElintQuota counts) - same
    //player, same slot (one player may hold several slots).
    ElintScanner.getFleetShips = function (ship: Ship) {
    	return window.gamedata.ships.filter(function (other) {
    		return other.userid == ship.userid && other.slot == ship.slot;
    	});
    };

    //ceil(N/4), N = the fleet's live, deployed ships with at least one intact Jealous array (any of them, not only
    //the first: getJealousArray's). Mirrors ElintScanner::getJealousElintQuota, which is what the server enforces.
    ElintScanner.getJealousQuota = function (ship: Ship) {
    	let count = 0;
    	ElintScanner.getFleetShips(ship).forEach(function (other: Ship) {
    		if (window.shipManager.isDestroyed(other)) return;
    		if (window.shipManager.getTurnDeployed(other) > window.gamedata.turn) return;
    		if (other.flight || !other.systems) return;
    		for (const system of valuesOf(other.systems)) {
    			if (system instanceof ElintScanner && system.isJealousElint() && !window.shipManager.systems.isDestroyed(other, system)) {
    				count++;
    				return;
    			}
    		}
    	});
    	return Math.ceil(count / 4);
    };

    ElintScanner.countJealousDesignated = function (ship: Ship) {
    	let count = 0;
    	ElintScanner.getFleetShips(ship).forEach(function (other: Ship) {
    		let array = ElintScanner.getJealousArray(other);
    		if (array && array.isJealousElintActive()) count++;
    	});
    	return count;
    };

    /* May this ship be designated now? Own ship, Initial Orders, not yet committed, on the board, with a
       working Jealous array, not already designated - and a place left in the fleet's quota. */
    ElintScanner.canDesignateJealous = function (ship: Ship) {
    	if (window.gamedata.gamephase != 1 || window.gamedata.waiting) return false;
    	if (!ship || !window.gamedata.isMyShip(ship) || window.shipManager.isDestroyed(ship)) return false;
    	if (window.shipManager.getTurnDeployed(ship) > window.gamedata.turn) return false;
    	let array = ElintScanner.getJealousArray(ship);
    	if (!array || array.isJealousElintActive()) return false;
    	if (window.shipManager.systems.isDestroyed(ship, array) || window.shipManager.power.isOffline(ship, array)) return false;
    	return ElintScanner.countJealousDesignated(ship) < ElintScanner.getJealousQuota(ship);
    };

    ElintScanner.isDesignatedJealous = function (ship: Ship) {
    	if (!ship || !window.gamedata.isMyShip(ship)) return false;
    	let array = ElintScanner.getJealousArray(ship);
    	return !!(array && array.isJealousElintActive());
    };

    ElintScanner.designateJealous = function (ship: Ship) {
    	if (!ElintScanner.canDesignateJealous(ship)) return;
    	(ElintScanner.getJealousArray(ship) as ElintScanner).jealousElintTurn = window.gamedata.turn; //canDesignateJealous checked it
    	window.gamedata.elintShips = Array(); //lazy cache of ELINT ships - rebuilt on next read
    	legacyBareGlobal('webglScene').customEvent("ShipEwChanged", { ship: ship });
    };

    /* Stand the ship down - and take back what only an ELINT could have allocated this turn, or it would
       sit in the EW panel spending points the ship can no longer use. */
    ElintScanner.ELINT_EW_TYPES = ["SOEW", "SDEW", "BDEW", "DIST", "JAM", "Detect Stealth"];
    ElintScanner.standDownJealous = function (ship: Ship) {
    	if (window.gamedata.gamephase != 1 || window.gamedata.waiting) return;
    	let array = ElintScanner.getJealousArray(ship);
    	if (!array || !array.isJealousElintActive()) return;
    	array.jealousElintTurn = null;
    	ship.EW = ship.EW.filter(function (entry) {
    		return !(entry.turn == window.gamedata.turn && ElintScanner.ELINT_EW_TYPES.indexOf(entry.type) !== -1);
    	});
    	window.gamedata.elintShips = Array();
    	legacyBareGlobal('webglScene').customEvent("ShipEwChanged", { ship: ship });
    };

    /* Kirishiac orbital refit (KIRISHIAC_ORBITAL_REFITS_PLAN.md) - mirrors KirishiacElintModule in
       baseSystems.php. Deliberately NOT a Scanner (no isScanner): its points are a pool of their own,
       never part of the ship's normal EW (plan D10, §8.1). It carries the "ELINT" special ability, which
       is what makes shipManager.isElint answer true for its ship. */
    class KirishiacElintModule extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(KirishiacElintModule, ['constructor']);

    //Chameleon Sensor Suite - mirrors ChameleonSensors in baseSystems.php. Extends ElintScanner so
    //isScanner() stays true; the distinct class exists because createSystemFromJson does new window[Name].
    class ChameleonSensors extends ElintScanner {
        declare hasDisguise?: boolean;
        declare revealedTeams?: number[]; // team ids; guarded by Array.isArray
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	//Opt-in flag read by reactJs/system/SystemActivation.js: render the Disguise / Drop Disguise
        	//menu in the Hyach Computer purple rather than standard ship chrome, so the exotic abilities
        	//read as one family. Set here rather than matched on by name in the React layer.
        	this.activationMenuPurple = true;
        }

        /*The disguise toggle. SystemActivation renders the button for any system implementing
          canActivate/canDeactivate and honours the two label getters, so no React work is needed here.
          `hasDisguise` and `active` are sent by the server to the owner and their team ONLY - an enemy
          receives hasDisguise:false, so the button never appears on a ship they are looking at.
          Allowed in the Deployment/pre-turn phase and in Firing (effective next turn), the same convention
          Hangar Ops and the Kirishiac Orbitals use.*/
        isTogglePhase() {
        	return (window.gamedata.gamephase == 1);
        }

        override initializationUpdate() {
        	if(window.gamedata.gamephase == -2) this.active = false;

        	return this;	
        }

        /*Once every enemy team has seen through the deception there is nothing left to protect, so the
          button is withdrawn entirely rather than offering a switch that changes nothing. In a 1v1 this is
          simply "revealed". revealedTeams is sent to the owner and their team only.*/
        isFullyRevealed() {
        	if (!Array.isArray(this.revealedTeams) || this.revealedTeams.length === 0) return false;

        	let myTeam = parseInt(this.ship.team, 10);
        	let enemyTeams: number[] = [];
        	for (const slot of Object.values(window.gamedata.slots || {})) {
        		let team = parseInt(slot.team, 10);
        		if (team !== myTeam && enemyTeams.indexOf(team) === -1) enemyTeams.push(team);
        	}
        	if (enemyTeams.length === 0) return false;

        	for (const enemyTeam of enemyTeams) {
        		if (this.revealedTeams.indexOf(enemyTeam) === -1) return false;
        	}
        	return true;
        }

        override canActivate() {
        	if (!this.hasDisguise || this.active) return false;
        	if (!this.isTogglePhase()) return false;
        	if (this.isFullyRevealed()) return false;
        	if (window.shipManager.systems.isDestroyed(this.ship, this)) return false;
        	if (window.shipManager.power.isOfflineOnTurn(this.ship, this, window.gamedata.turn)) return false;
        	return true;
        }

        override canDeactivate() {
        	if (!this.hasDisguise || !this.active) return false;
        	if (!this.isTogglePhase()) return false;
        	if (this.isFullyRevealed()) return false;
        	if (window.shipManager.systems.isDestroyed(this.ship, this)) return false;
        	return true;
        }

        override getActivateLabel() {
        	return "Disguised";
        }

        override getDeactivateLabel() {
        	return "Drop Disguise";
        }

        override doActivate() {
        	this.active = true;
        }

        override doDeactivate() {
        	this.active = false;
        }

        override doIndividualNotesTransfer() {
        	if (!this.isTogglePhase()) return false;
        	/*`active` arrives as the EFFECTIVE projection state (ChameleonSensors::stripForJson), so it
        	  reads false for a suite with no simulacrum and for one every enemy team has seen through -
        	  display truth, not a player decision. The toggle button is withdrawn in both cases
        	  (canActivate / canDeactivate), so never post that false back as if the player had clicked it.*/
        	if (!this.hasDisguise || this.isFullyRevealed()) return false;
        	this.individualNotesTransfer = [this.active ? 1 : 0];
        	return true;
        }
    }
    //Save Orders (SAVE_ORDERS_PLAN.md §1.4): the toggle, in the one phase it can be changed.
    ChameleonSensors.prototype.draftStateKeys = ['active'];
    ChameleonSensors.prototype.draftStatePhases = [1];
    legacyPrototype(ChameleonSensors, ['constructor', 'isTogglePhase', 'initializationUpdate', 'isFullyRevealed', 'canActivate', 'canDeactivate', 'getActivateLabel', 'getDeactivateLabel', 'doActivate', 'doDeactivate', 'doIndividualNotesTransfer', 'draftStateKeys', 'draftStatePhases']);

    class Engine extends target.ShipSystem {
        declare boostEfficiency: number; // number | string in types/system.ts, but Engine::__construct casts it to int (every engine class goes through it); the Hyach specialists do arithmetic on it through `instanceof Engine`
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        override addInfo() {
        	//this.data["Effiency"] = this.boostEfficiency;
        	this.data["Efficiency"] = this.boostEfficiency;
        }

        override doIndividualNotesTransfer() { //prepare individualNotesTransfer variable - if relevant for this particular system

        	if (!this.hasOwnProperty('contraction')) return;//Method below only relates to ships which can Contract.

        	let ship = this.ship;
        	let activeShips = window.gamedata.activeship;
        	let contractOnTurn = 0;

        	if (window.gamedata.gamephase == 2) {
        		if (Array.isArray(activeShips) ? activeShips.includes(ship.id) : activeShips === ship.id) {
        			this.individualNotesTransfer = Array();

        			for (const move of Object.values(ship.movement || []) as MovementEntry[]) {

        				if (move.turn != window.gamedata.turn) continue;

        				if (move.type == "contract") {
        					contractOnTurn += move.value as number;//Will +1 depending on Contraction.
        				}
        			}
        		}
        	}

        	//Now pass a note to amend Contraction level in backend and make stat changes.
        	if (contractOnTurn != 0) {
        		(this.individualNotesTransfer as unknown[]).push(contractOnTurn); //Push change in shield strength to back end for Damage Entry creation if required e.g. over or under 0.
        	}

        	return true;
        }
    }
    legacyPrototype(Engine, ['constructor', 'addInfo', 'doIndividualNotesTransfer']);


    class CnC extends target.ShipSystem {
        declare commandNodeSwap?: number | string | null; // a ship id (client-set)
        declare commandNodeTurn?: number | null; // client-set
        declare marines?: number;
        declare static getTriadNode: (ship: Ship) => CnC | null;
        declare static canEditCommandNode: () => boolean;
        declare static isSameFleet: (ship: Ship, other: Ship) => boolean;
        declare static canNominate: (ship: Ship) => boolean;
        declare static isCommandNode: (ship: Ship) => boolean;
        declare static getFleetCommandNode: (ship: Ship) => Ship | null;
        declare static nominate: (ship: Ship) => void;
        declare static withdraw: (ship: Ship) => void;
        declare static canSwapWith: (ship: Ship, other: Ship) => boolean;
        declare static isSwappingWith: (ship: Ship, other: Ship) => boolean;
        declare static setSwap: (ship: Ship, other: Ship) => void;
        declare static clearSwap: (ship: Ship) => void;
        declare static getTooltipLine: (ship: Ship) => string;
        declare static isSimultaneousMovement: () => boolean;
        declare static getIniativeCategory: (raw: number) => number;
        declare static getIniativeProjection: () => IniativeProjection | null;
        declare static getProjectedIniativeOrder: (ship: Ship, projection: IniativeProjection) => number;
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
        	let ship = this.ship;
        	if (!this.data) this.data = {};
        	if (ship.factionAge > 2 || window.gamedata.isTerrain(ship.shipSizeClass, ship.userid)) {
        		this.data["Marine Units"] = 'N/A';
        	} else if (window.gamedata.gamephase == -2) {
        		let structureTotal = 0;
        		for (const system of valuesOf(ship.systems)) {
        			if (system.name === 'structure') structureTotal += system.maxhealth;
        		}
        		let multiplier = ship.shipSizeClass === 1 ? 1.2 : 1.1;
        		let marines = Math.floor(Math.ceil(structureTotal * multiplier) / 20);

        		if (ship.shipSizeClass !== -1) {
        			for (const system of valuesOf(ship.systems)) {
        				if (system.name === 'GrapplingClaw') marines += (system.data["Ammunition"] || 0);
        			}
        		}

        		if (ship.base) {
        			let sections: Record<number, boolean> = {};
        			for (const system of valuesOf(ship.systems)) {
        				if (system.name === 'structure') sections[system.location] = true;
        			}
        			marines += Object.keys(sections).length;
        		}

        		if (ship.shipClass && ship.shipClass.indexOf('Assault') !== -1) {
        			if (ship.shipSizeClass === 3) marines += 4;
        			else if (ship.shipSizeClass === 2) marines += 3;
        			else if (ship.shipSizeClass === 1) marines += 2;
        		}

        		// Stage 17 ext: live MAR_CONT count during buying — every purchased
        		// Extra Marine Contingent represents 1 marine unit added to defenders
        		// (spent total is 0 in buying phase so capacity == remaining).
        		if (ship.enhancementOptions && ship.enhancementOptions.length) {
        			for (let ei = 0; ei < ship.enhancementOptions.length; ei++) {
        				let enh = ship.enhancementOptions[ei];
        				if (enh && enh[0] === 'MAR_CONT' && (enh[2] | 0) > 0) {
        					marines += (enh[2] | 0);
        				}
        			}
        		}

        		this.data["Marine Units"] = Math.max(0, marines);
        	} else {
        		this.data["Marine Units"] = this.marines || 0;
        	}
        	return this;
        }

        /* ===== TRIAD COMMAND NODE (TRIAD_ADVANCED_FEATURES_PLAN.md §4) =========================================
           Mirrors CnC in baseSystems.php. "Once a turn, nominate one Triad capital ship to be the Command Node:
           +2 initiative, and it may swap initiative totals with any other friendly Triad capital ship." The
           nomination is made in Initial Orders from the ship tooltip and applied by the server when the phase
           closes (CnC::applyTriadCommandNodes). It lives on the nominated ship's C&C: commandNodeTurn (the turn)
           and commandNodeSwap (the partner's ship id, or null) - set locally by the buttons, posted at the
           commit, and sent back by the server for the current turn (masked from enemies during Initial Orders).
           Hulls opt in through CnC::addTriad, which lists "CommandNode" among the C&C's special abilities. */
        override isTriadNode() {
        	return Array.isArray(this.specialAbilities) && this.specialAbilities.indexOf("CommandNode") !== -1;
        }

        isCommandNodeThisTurn() {
        	return this.commandNodeTurn !== undefined && this.commandNodeTurn !== null && this.commandNodeTurn == window.gamedata.turn;
        }

        override doIndividualNotesTransfer() {
        	this.individualNotesTransfer = "";
        	if (!window.gamedata.isMyShip(this.ship)) return false;
        	//OFFICERS_PLAN.md Stage 34: an Expert War Leader's order on this C&C - Taunt / Anticipate in Initial Orders, Wrath / Center of Glory (with
        	//the unit, "wrath:<id>") in the Firing phase. Beside whatever else the C&C posts (Officers::saveWarLeaderOrder / saveWarLeaderPick read it).
        	let leader = this.getWarLeaderTransfer();
        	if (window.gamedata.gamephase == 3) {
        		let declared = leader ? [leader] : [];
        		//OFFICERS_PLAN.md Stage 25: an Expert Political Officer's speech, ordered this Firing phase from his ship's tooltip (CnC::saveFirePhaseDeclaration
        		//reads it). Stage 28: or, on an Expert Warrior's C&C, his Supreme Anticipation
        		if (this.active) declared.unshift(this.isWarriorPost() ? 'anticipation' : 'speech');
        		//OFFICERS_PLAN.md Stage 37: a Lucky Captain's Firing-phase feat, armed from his menu (CnC::saveFirePhaseDeclaration -> Officers::saveLuckyArm)
        		let luck = this.getLuckyTransfer();
        		if (luck) declared.push(luck);
        		if (!declared.length) return false;
        		this.individualNotesTransfer = declared;
        		return true;
        	}
        	if (window.gamedata.gamephase != 1) return false;
        	let transfer: unknown[] = []; //only passed on to the server (individualNotesTransfer)
        	if (this.isTriadNode() && this.isCommandNodeThisTurn()) {
        		let swap = (this.commandNodeSwap !== undefined && this.commandNodeSwap !== null) ? this.commandNodeSwap : -1;
        		transfer = [1, swap]; //the Triad's reads its first two places only
        	}
        	if (leader) transfer.push(leader);
        	//Stage 37: a Lucky Captain's Initial Orders feat (Officers::saveLuckyOrder reads it)
        	let luck = this.getLuckyTransfer();
        	if (luck) transfer.push(luck);
        	if (!transfer.length) return false;
        	this.individualNotesTransfer = transfer;
        	return true;
        }

        //Stage 37: what this C&C's Lucky Captain picked for the commit - 'luck:<ability>' - or null. Only the C&C he is posted in carries it (officers.luckyCnc).
        getLuckyTransfer() {
        	if (!window.officers || window.officers.luckyCnc(this.ship) !== this) return null;
        	let choice = window.officers.luckyChoice(this.ship);
        	return choice ? 'luck:' + choice : null;
        }

        //Stage 34: what this C&C's Expert War Leader has ordered for the commit - 'taunt' / 'anticipate' (Initial Orders), 'wrath:<id>' / 'glory:<id>'
        //(Firing phase) - or null. Only the C&C he is posted in carries it (officers.warLeaderCnc).
        getWarLeaderTransfer() {
        	if (!window.officers || window.officers.warLeaderCnc(this.ship) !== this) return null;
        	if (window.gamedata.gamephase == 1) return window.officers.warLeaderOrder(this.ship);
        	let pick = window.gamedata.gamephase == 3 ? window.officers.warLeaderPick(this.ship) : null;
        	return pick ? pick.ability + ':' + pick.unit : null;
        }

        isWarriorPost() {
        	return Boolean(window.officers) && window.officers.isWarriorPost(this.ship, this);
        }
    }
    /* ===== EXPERT POLITICAL OFFICER'S SPEECH (OFFICERS_PLAN.md Stage 25) ===================================
       "Once during each scenario, the political officer can give a stirring speech to his ship's crew ... +30 to its initiative": a toggle on
       his own ship's Firing-phase tooltip (shipTooltipFireMenu.js, officers.toggleDeclaration), offered while he serves and has not spoken
       (officers.canSpeak). This C&C's `active` is this turn's order alone - posted at the commit (doIndividualNotesTransfer), judged and spent
       by the server (Officers::saveSpeech), told in the combat log as firing resolves; the +30 is the next turn's. It is no power boost, so the
       icon does not glow as one (suppressActiveBoost).
       ===== EXPERT WARRIOR'S SUPREME ANTICIPATION (OFFICERS_PLAN.md Stage 28) - the same `active` on HIS C&C (the Drazi have no Political Officer),
       its own toggle: "+ 50 initiative bonus ... on the next turn" (officers.canAnticipateSupreme). Both were this C&C's Activate box until
       the user moved them to the tooltip (2026-11-01). */
    (CnC.prototype as Any).suppressActiveBoost = true;
    //Save Orders (SAVE_ORDERS_PLAN.md §1.4): the Command Node's nomination and swap in Initial Orders, the speech in the Firing phase.
    CnC.prototype.draftStateKeys = ['commandNodeTurn', 'commandNodeSwap', 'active', 'warLeaderOrder', 'warLeaderPick', 'luckyOrder']; //Stage 34: the War Leader's; Stage 37: the Lucky Captain's
    CnC.prototype.draftStatePhases = [1, 3];
    legacyPrototype(CnC, ['constructor', 'initializationUpdate', 'isTriadNode', 'isCommandNodeThisTurn', 'doIndividualNotesTransfer', 'getLuckyTransfer', 'getWarLeaderTransfer', 'suppressActiveBoost', 'isWarriorPost', 'draftStateKeys', 'draftStatePhases']);

    //The ship's Triad C&C (in any state), or null.
    CnC.getTriadNode = function (ship: Ship) {
    	if (!ship || ship.flight || !ship.systems) return null;
    	for (const system of valuesOf(ship.systems)) {
    		if (system instanceof CnC && system.isTriadNode()) return system;
    	}
    	return null;
    };

    //Initial Orders, not yet committed - the only time the choice can be made or changed.
    CnC.canEditCommandNode = function () {
    	return window.gamedata.gamephase == 1 && !window.gamedata.waiting;
    };

    //Same player AND same slot: one player may hold several fleets in a game, and each has its own node.
    CnC.isSameFleet = function (ship: Ship, other: Ship) {
    	return !!(ship && other && ship.userid == other.userid && ship.slot == other.slot);
    };

    //May this ship be nominated? An own Triad capital ship, alive, on the board, with an intact C&C.
    CnC.canNominate = function (ship: Ship) {
    	if (!CnC.canEditCommandNode()) return false;
    	if (!ship || !window.gamedata.isMyShip(ship) || window.shipManager.isDestroyed(ship)) return false;
    	if (window.shipManager.getTurnDeployed(ship) > window.gamedata.turn) return false;
    	let node = CnC.getTriadNode(ship);
    	return !!(node && !window.shipManager.systems.isDestroyed(ship, node));
    };

    CnC.isCommandNode = function (ship: Ship) {
    	let node = CnC.getTriadNode(ship);
    	return !!(node && node.isCommandNodeThisTurn());
    };

    //The Command Node of this ship's fleet this turn, or null.
    CnC.getFleetCommandNode = function (ship: Ship) {
    	for (const other of Object.values(window.gamedata.ships || [])) {
    		if (CnC.isSameFleet(ship, other) && CnC.isCommandNode(other)) return other;
    	}
    	return null;
    };

    //One node per fleet: nominating a ship withdraws whichever ship held it.
    CnC.nominate = function (ship: Ship) {
    	if (!CnC.canNominate(ship)) return;
    	let current = CnC.getFleetCommandNode(ship);
    	if (current) CnC.withdraw(current);
    	let node = CnC.getTriadNode(ship) as CnC; //canNominate checked it
    	node.commandNodeTurn = window.gamedata.turn;
    	node.commandNodeSwap = null;
    };

    CnC.withdraw = function (ship: Ship) {
    	if (!CnC.canEditCommandNode()) return;
    	let node = CnC.getTriadNode(ship);
    	if (!node) return;
    	node.commandNodeTurn = null;
    	node.commandNodeSwap = null;
    };

    /* May the Command Node `ship` swap initiative totals with `other`? Another Triad capital ship of the same
       fleet, alive and on the board. The partner's own C&C state does not matter - it is not the one doing
       the commanding. Also what keeps the selection when the node clicks it (InitialPhaseStrategy.selectShip). */
    CnC.canSwapWith = function (ship: Ship, other: Ship) {
    	if (!CnC.canEditCommandNode()) return false;
    	if (!ship || !other || ship === other) return false;
    	if (!CnC.isCommandNode(ship) || !CnC.isSameFleet(ship, other)) return false;
    	if (window.shipManager.isDestroyed(other) || window.shipManager.getTurnDeployed(other) > window.gamedata.turn) return false;
    	return !!CnC.getTriadNode(other);
    };

    CnC.isSwappingWith = function (ship: Ship, other: Ship) {
    	let node = CnC.getTriadNode(ship);
    	return !!(node && other && node.isCommandNodeThisTurn() && node.commandNodeSwap == other.id);
    };

    CnC.setSwap = function (ship: Ship, other: Ship) {
    	if (!CnC.canSwapWith(ship, other)) return;
    	(CnC.getTriadNode(ship) as CnC).commandNodeSwap = other.id; //canSwapWith checked isCommandNode
    };

    CnC.clearSwap = function (ship: Ship) {
    	if (!CnC.canEditCommandNode()) return;
    	let node = CnC.getTriadNode(ship);
    	if (node) node.commandNodeSwap = null;
    };

    /* The ship tooltip's Command Node notice for a node or its swap partner, or '' - a yellow entry among the
       tooltip's status notices (ShipTooltip), while the Ini line carries the total it produces. During Initial
       Orders it is the owner's plan, nothing applied yet; once the phase closes it is the server's record of what
       was applied, for every viewer. In FV's d100 initiative, +2 is +10. */
    CnC.getTooltipLine = function (ship: Ship) {
    	if (!ship || ship.flight) return '';
    	//During Initial Orders the Ini line already shows the totals AS THEY WILL BE (getIniativeProjection), so
    	//this notice says what the roll was; once the phase has closed the server has applied it.
    	let projecting = !!CnC.getIniativeProjection();
    	let rolled = function (s: ShipBlueprint) { return CnC.isSimultaneousMovement() ? s.unmodifiedIniative : s.iniative; };
    	let node = CnC.getTriadNode(ship);
    	if (node && node.isCommandNodeThisTurn()) {
    		let line = 'Command Node: +10 Ini' + (projecting ? ' (rolled ' + rolled(ship) + ')' : '');
    		let partner = (node.commandNodeSwap !== undefined && node.commandNodeSwap !== null) ? window.gamedata.getShip(node.commandNodeSwap) : null;
    		if (partner) line += ', swapped with ' + partner.name;
    		return line;
    	}
    	let commandNode = CnC.getFleetCommandNode(ship);
    	if (commandNode && commandNode !== ship && CnC.isSwappingWith(commandNode, ship)) {
    		return 'Swapped Ini with ' + commandNode.name;
    	}
    	return '';
    };

    CnC.isSimultaneousMovement = function () {
    	return !!(window.gamedata.rules && window.gamedata.rules.initiativeCategories);
    };

    /* The category a raw initiative total falls into under simultaneous movement - the client copy of
       SimultaneousMovementRule::getIniativeCategory (keep the two in step): -20..220 cut into N equal steps,
       and a total sits in the highest step it EXCEEDS. (SimultaneousMovementRule.js carries an older 0..200
       version of the cut for its own purposes; this one has to match what the server will write.) */
    CnC.getIniativeCategory = function (raw: number) {
    	let number = parseInt(window.gamedata.rules.initiativeCategories, 10);
    	let min = -20, max = 220;
    	let step = Math.floor((max - min) / number);
    	for (let n = number - 1; n >= 0; n--) {
    		let category = min + step * n;
    		if (raw > category) return category;
    	}
    	return min;
    };

    /* ⭐ THE COMMAND NODE, AS IT WILL BE APPLIED (user request 2026-10-09: "show the effects immediately").
       During Initial Orders only - the server rewrites tac_iniative when the phase closes
       (CnC::applyTriadCommandNodes), and after that the loaded totals already carry it. Returns null when there
       is nothing to project, else { shipId: { iniative, raw } } for EVERY ship, so an Ini Order computed from it
       shows the whole field re-ranked. The same steps the server takes: per fleet one node, its ROLLED total
       swapped with a valid partner's, then +10 on the node (on the raw total, re-categorised, under simultaneous
       movement) - the bonus is the node's own and never travels with the swap (ruling C4) - then, classic movement
       only, the +1 nudge off an exact tie, node first. Only nominations this client can see are projected: its
       own and its team's, while the phase is open.
       FIGHTER MISSIONS (FIGHTER_MISSIONS_PLAN.md §3.6, user 2026-10-22): the server's NEXT step at the close is
       projected too, in the same order - FighterMissions::applyInitiative, a mission change -60 (loses its ties),
       a Combat Space Patrol in its zone +5 (wins them). */
    CnC.getIniativeProjection = function () {
    	if (window.gamedata.gamephase != 1) return null;
    	let simultaneous = CnC.isSimultaneousMovement();
    	let onBoard = function (s: ShipBlueprint) { return !window.shipManager.isDestroyed(s as Ship) && window.shipManager.getTurnDeployed(s as Ship) <= window.gamedata.turn; }; // game page (phase 1): gamedata's ships
    	let projection: Any = null; // IniativeProjection | null, filled inside the closures (narrowing can't follow)
    	let changed: number[] = [];
    	let fleetsDone: Record<string, boolean> = {};
    	let start = function () {
    		if (projection) return;
    		projection = {};
    		window.gamedata.ships.forEach(function (s) { projection[s.id] = { iniative: s.iniative, raw: s.unmodifiedIniative }; });
    	};
    	//+amount on the raw total, re-categorised, under simultaneous movement; on the total itself in a classic game
    	let shift = function (id: number, amount: number) {
    		let p = projection[id];
    		if (simultaneous) {
    			p.raw = Number(p.raw) + amount;
    			p.iniative = CnC.getIniativeCategory(p.raw);
    		} else {
    			p.iniative = Number(p.iniative) + amount;
    		}
    	};
    	//classic movement only: each changed ship steps off an exact tie, +1 winning it or -1 losing it (CnC::breakCommandNodeTies)
    	let breakTies = function (ids: number[], step: number) {
    		ids.forEach(function (id: number) {
    			let tied;
    			do {
    				tied = window.gamedata.ships.some(function (other) {
    					return other.id != id && Number(projection[other.id].iniative) === Number(projection[id].iniative);
    				});
    				if (tied) projection[id].iniative = Number(projection[id].iniative) + step;
    			} while (tied);
    		});
    	};

    	window.gamedata.ships.forEach(function (ship: Ship) {
    		let node = CnC.getTriadNode(ship);
    		if (!node || !node.isCommandNodeThisTurn()) return;
    		if (window.shipManager.systems.isDestroyed(ship, node) || !onBoard(ship)) return;
    		let fleet = ship.userid + '_' + ship.slot;
    		if (fleetsDone[fleet]) return;
    		fleetsDone[fleet] = true;

    		start();
    		let mine = projection[ship.id];
    		changed.push(ship.id);

    		let partner = (node.commandNodeSwap !== undefined && node.commandNodeSwap !== null) ? window.gamedata.getShip(node.commandNodeSwap) : null;
    		if (partner && partner !== ship && CnC.isSameFleet(ship, partner) && CnC.getTriadNode(partner) && onBoard(partner)) {
    			let theirs = projection[partner.id];
    			let ini = mine.iniative; mine.iniative = theirs.iniative; theirs.iniative = ini;
    			if (simultaneous) { let raw = mine.raw; mine.raw = theirs.raw; theirs.raw = raw; }
    			changed.push(partner.id);
    		}

    		//the node keeps its +10, swapped or not
    		shift(ship.id, 10);
    	});

    	if (projection && !simultaneous) breakTies(changed, 1);

    	if (window.fighterMissions) {
    		let up: number[] = [], down: number[] = [];
    		window.gamedata.ships.forEach(function (ship: Ship) {
    			let amount = window.fighterMissions.iniativeModifier(ship);
    			if (!amount) return;
    			start();
    			shift(ship.id, amount);
    			(amount < 0 ? down : up).push(ship.id);
    		});
    		if (!simultaneous) {
    			breakTies(down, -1);
    			breakTies(up, 1);
    		}
    	}
    	return projection;
    };

    //shipManager.getIniativeOrder, ranked on a projection instead of the loaded totals.
    CnC.getProjectedIniativeOrder = function (ship: Ship, projection: IniativeProjection) {
    	let valid: Ship[] = window.gamedata.ships.filter(function (s) {
    		return !window.shipManager.isDestroyed(s) && !window.gamedata.isTerrain(s.shipSizeClass, s.userid) && !s.mine && !(window.shipManager.getTurnDeployed(s) > window.gamedata.turn);
    	}).sort(function (a, b) {
    		let d = valueAt(projection, a.id).iniative - valueAt(projection, b.id).iniative;
    		return d !== 0 ? d : a.id - b.id;
    	});
    	let previous = -100000;
    	let order = 0;
    	for (const unit of valid) {
    		if (valueAt(projection, unit.id).iniative > previous) {
    			order++;
    			previous = valueAt(projection, unit.id).iniative;
    		}
    		if (unit.id === ship.id) return order;
    	}
    	return 0;
    };

    class ProtectedCnC extends CnC {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(ProtectedCnC, ['constructor']);

    class PakmaraCnC extends CnC {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(PakmaraCnC, ['constructor']);

    class SecondaryCnC extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(SecondaryCnC, ['constructor']);

    class OSATCnC extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(OSATCnC, ['constructor']);

    class Thruster extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.channeled = 0;
        }
    }
    legacyPrototype(Thruster, ['constructor']);

    class GraviticThruster extends Thruster {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(GraviticThruster, ['constructor']);

    class MindriderThruster extends Thruster {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MindriderThruster, ['constructor']);

    class MagGraviticThruster extends Thruster {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(MagGraviticThruster, ['constructor']);

    class Hangar extends target.ShipSystem {
        declare hangarType: string; // server default 'fighters', never empty (Hangar::__construct)
        declare hangarUsageHidden?: boolean;
        declare marinePoolCapacity?: number;
        declare marinePoolSpent: number;
        declare pendingBayShipDockOrder?: BayShipOrder[] | null; // server: null when none (hydrated into pendingBayShipDockOrders)
        declare pendingBayShipLaunchOrder?: BayShipOrder[] | null; // server: null when none
        declare pendingDockOrder?: PendingFlightOrder[] | null; // server: null when none
        declare pendingLaunchOrder?: HangarLaunchOrder[] | null; // server: null when none
        declare reloadPoolCapacity?: number;
        declare reloadPoolSpent: number;
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	//SystemFactory.createSystemFromJson uses Object.assign (shallow), and the
        	//server's stripForJson doesn't transmit `data` (it's computed client-side
        	//via refreshHangarTooltip below). Result: every Hangar instance built from
        	//the same static blueprint shares ONE `data` object reference. Without
        	//this clone, refreshHangarTooltip's writes to this.data["Capacity"] /
        	//this.data["Stored Craft"] mutate the shared object, so the last carrier
        	//to refresh overwrites every prior Whitestar's tooltip. Same fix the ship
        	//constructor already applies at the ship level (model/ship.js:11-13).
        	if (this.data && typeof this.data === 'object') {
        		this.data = JSON.parse(JSON.stringify(this.data));
        	} else {
        		this.data = {};
        	}
        	//Hydrate from any already-submitted orders for this turn so the dialogs
        	//can pre-fill (and the player can amend/cancel via the same dialog).
        	//pendingLaunchOrder/pendingDockOrder come from Hangar::stripForJson on the
        	//server (set by onIndividualNotesLoaded from the latest hangarLaunchOrder/
        	//hangarDockOrder note for the current turn).
        	this.pendingLaunchOrders = Array.isArray(this.pendingLaunchOrder) ? this.pendingLaunchOrder.slice() : [];
        	this.pendingDockOrders   = Array.isArray(this.pendingDockOrder)   ? this.pendingDockOrder.slice()   : [];
        	//Stage 7: deploy-start orders are one-shot (resolved immediately on commit
        	//rather than queued like Firing-Phase orders), so there's no server-side
        	//pendingDeployStartOrder to hydrate from — we just track them client-side
        	//for the current Deployment Phase session.
        	this.pendingDeployStartOrders = [];
        	//Dirty flags distinguish "the dialog has touched this since hydration"
        	//from "nothing to send". When a dialog OK leaves the list empty (a
        	//"cancel everything" action), we still need to ship an explicit empty
        	//payload so the server can replace any prior order from this Firing Phase.
        	this.pendingLaunchOrdersDirty      = false;
        	this.pendingDockOrdersDirty        = false;
        	this.pendingDeployStartOrdersDirty = false;
        	//WALKERS_OF_SIGMA_PLAN.md 3.14 - a Docking Bay is a plain Hangar on this side (its server
        	//$name is 'hangar'); isDockingBay marks the one that also queues whole-SHIP orders, by shipId.
        	//Same hydrate-then-dirty pattern as the fighter orders above. Deploy-docks are one-shot, as
        	//for fighters, so there is nothing to hydrate for them.
        	if (this.isDockingBay) {
        		this.pendingBayShipDockOrders   = Array.isArray(this.pendingBayShipDockOrder)   ? this.pendingBayShipDockOrder.slice()   : [];
        		this.pendingBayShipLaunchOrders = Array.isArray(this.pendingBayShipLaunchOrder) ? this.pendingBayShipLaunchOrder.slice() : [];
        		this.pendingBayShipDeployStartOrders = [];
        		this.pendingBayShipDockOrdersDirty        = false;
        		this.pendingBayShipLaunchOrdersDirty      = false;
        		this.pendingBayShipDeployStartOrdersDirty = false;
        	}
        	this.refreshHangarTooltip();
        }

        // Submit-time hook called from ajaxInterface for every system. The base class
        // version resets individualNotesTransfer to "" — which would wipe any launch
        // orders the dialog set directly. Build the payload from pendingLaunchOrders
        // + pendingDockOrders here instead so it survives until serialisation.
        //
        // Payload shape (Stage 5+): {launches: [{phpclass, size}], docks: [{flightId, count}]}.
        // Stage 7 adds: {deployStarts: [{flightId}]}.
        // Any key may be empty / omitted; the server-side Hangar::doIndividualNotesTransfer
        // also accepts the legacy Stage 4 launches-only list shape for safety.
        override doIndividualNotesTransfer(): boolean | undefined {
        	// Send IF any of the three is non-empty OR the dialog explicitly touched it.
        	// The dirty flag lets a "clear all orders" pass through — without it, the
        	// server would keep replaying the prior turn's launch/dock note.
        	let launchDirty      = !!this.pendingLaunchOrdersDirty;
        	let dockDirty        = !!this.pendingDockOrdersDirty;
        	let deployStartDirty = !!this.pendingDeployStartOrdersDirty;
        	let hasLaunch       = launchDirty      || (Array.isArray(this.pendingLaunchOrders)      && this.pendingLaunchOrders.length      > 0);
        	let hasDock         = dockDirty        || (Array.isArray(this.pendingDockOrders)        && this.pendingDockOrders.length        > 0);
        	let hasDeployStart  = deployStartDirty || (Array.isArray(this.pendingDeployStartOrders) && this.pendingDeployStartOrders.length > 0);
        	//Docking Bay ship orders (WALKERS_OF_SIGMA_PLAN.md 3.14) - DockingBay::doIndividualNotesTransfer
        	//takes these keys out before the ordinary hangar parser sees the payload.
        	let bay = !!this.isDockingBay;
        	let hasShipDock   = bay && (!!this.pendingBayShipDockOrdersDirty        || (Array.isArray(this.pendingBayShipDockOrders)        && this.pendingBayShipDockOrders.length        > 0));
        	let hasShipLaunch = bay && (!!this.pendingBayShipLaunchOrdersDirty      || (Array.isArray(this.pendingBayShipLaunchOrders)      && this.pendingBayShipLaunchOrders.length      > 0));
        	let hasShipDeploy = bay && (!!this.pendingBayShipDeployStartOrdersDirty || (Array.isArray(this.pendingBayShipDeployStartOrders) && this.pendingBayShipDeployStartOrders.length > 0));
        	if (!hasLaunch && !hasDock && !hasDeployStart && !hasShipDock && !hasShipLaunch && !hasShipDeploy) {
        		this.individualNotesTransfer = "";
        		return;
        	}
        	let payload: Record<string, unknown> = {};
        	if (hasLaunch)      payload.launches     = Array.isArray(this.pendingLaunchOrders)      ? this.pendingLaunchOrders      : [];
        	if (hasDock)        payload.docks        = Array.isArray(this.pendingDockOrders)        ? this.pendingDockOrders        : [];
        	if (hasDeployStart) payload.deployStarts = Array.isArray(this.pendingDeployStartOrders) ? this.pendingDeployStartOrders : [];
        	if (hasShipDock)    payload.bayShipDocks        = Array.isArray(this.pendingBayShipDockOrders)        ? this.pendingBayShipDockOrders        : [];
        	if (hasShipLaunch)  payload.bayShipLaunches     = Array.isArray(this.pendingBayShipLaunchOrders)      ? this.pendingBayShipLaunchOrders      : [];
        	if (hasShipDeploy)  payload.bayShipDeployStarts = Array.isArray(this.pendingBayShipDeployStartOrders) ? this.pendingBayShipDeployStartOrders : [];
        	this.individualNotesTransfer = JSON.stringify(payload);
        	if (bay) {
        		this.pendingBayShipDockOrders = [];
        		this.pendingBayShipLaunchOrders = [];
        		this.pendingBayShipDeployStartOrders = [];
        		this.pendingBayShipDockOrdersDirty = false;
        		this.pendingBayShipLaunchOrdersDirty = false;
        		this.pendingBayShipDeployStartOrdersDirty = false;
        	}
        	// Reset state — the next gamedata reload will re-hydrate from the server.
        	this.pendingLaunchOrders = [];
        	this.pendingDockOrders = [];
        	this.pendingDeployStartOrders = [];
        	this.pendingLaunchOrdersDirty = false;
        	this.pendingDockOrdersDirty = false;
        	this.pendingDeployStartOrdersDirty = false;
        }

        override afterDraftRestore() {
        	this.refreshHangarTooltip();   //the "(Launching)" / "(Recovering)" projection of the queues
        }

        // "Carrying" and "Stored Craft" lines are recomputed from the live $hangarUsage
        // (sent via stripForJson) rather than read from the static blueprint, because
        // data[] isn't transmitted on the live gamedata payload — only the static
        // blueprint contains the baked-in (empty) version. Without this, the tooltip
        // would always say "0 / N boxes" no matter how many craft are actually stored.
        //
        // Stage 10.2 extends the projection to cover Firing-Phase queued orders too:
        //   - pendingDeployStartOrders (Stage 7, deployment): additive, "(Deploying)"
        //   - pendingDockOrders (Stage 5, firing-phase dock):  additive, "(Recovering)"
        //   - pendingLaunchOrders (Stage 4, firing-phase launch): SUBTRACTIVE — these
        //     consume stored craft, so they shrink "Carrying" and render as a separate
        //     "(Launching)" line beneath the stored-craft listing.
        override refreshHangarTooltip() {
        	if (!this.data) this.data = {};
        	if (!Array.isArray(this.hangarUsage)) this.hangarUsage = [];

        	// Per-bay fighter-class allow-list (arch_hangar_class_allowlist): a bay that
        	// declares allowedFighterClasses accepts ONLY those phpclasses, so its
        	// systemInfo "Type:" line should name that specific fighter rather than the
        	// generic "Fighters". The server stamps data["Type"] = ucwords(hangarType)
        	// on the static blueprint (setSystemDataWindow); we override it here client-
        	// side because data[] isn't transmitted live and this is where the rest of
        	// the hangar's live data is recomputed. LCV rails / catapults keep their own
        	// Type (they don't carry FighterFlights with this restriction).
        	if (!this.isLCVRail && Array.isArray(this.allowedFighterClasses) && this.allowedFighterClasses.length > 0
        		&& window.shipManager && window.shipManager.systems && window.shipManager.systems.displayNameForAllowedClasses) {
        		//A multi-class bay shows its collective group name ("Hunter-Killer") rather
        		//than listing each class, matching the lobby ship-window complement line.
        		let allowedLabel = window.shipManager.systems.displayNameForAllowedClasses(this.allowedFighterClasses);
        		if (allowedLabel) this.data["Type"] = allowedLabel;
        	}

        	// Enemy/observer view of an ENCLOSED bay: Hangar::stripForJson withheld its contents
        	// (and any queued launch/dock orders) as own-team-only, sending hangarUsageHidden in
        	// their place. External mounts — catapults, fighter rails, docking collars, ShadowHangar
        	// bays — are exempt there and never reach this branch: their occupants ride outside the
        	// hull, so an opponent can see them and the normal projection below is correct.
        	// Report the bay as UNKNOWN and stop — running the projection below over the
        	// blanked list would render a confident "0 / N slots" and an empty stored-craft
        	// line, which states something false rather than withholding something true. The
        	// "Type" line above is blueprint-derived (the bay's declared category, printed on
        	// the SCS) so it stays. Own team, spectators of a FINISHED game, and every
        	// server-side caller never see this flag and take the full path.
        	if (this.hangarUsageHidden) {
            	let currentHealth = window.shipManager.systems.getRemainingHealth(this)		
        		this.data["Capacity"] = currentHealth;
        		this.data["Stored Craft"] = "<br>???";
        		return;
        	}

        	// Hangar boxes a single stored craft occupies. A unitSize<1 craft (Vorlon
        	// Assault Fighter et al.) needs more than one box each; a unitSize>1 ultralight
        	// (Zorth) packs several per box and costs a FRACTIONAL 1/unitSize boxes (0.5).
        	// The server stamps boxesPerCraft on such stored entries, and for pending orders
        	// we derive it from the source flight's unitSize. Mirrors
        	// HangarOps::boxesPerCraftForEntry / boxesPerCraftForClass so the "Capacity:
        	// X / Y slots" line matches the server's box accounting (totalStored is summed
        	// fractional and the displayed used-boxes is rounded UP). The per-class "Stored
        	// Craft" list below still counts CRAFT (so a 3-ship Vorlon flight reads "3 x").
        	function boxesPerCraftOf(entry: Any) {
        		if (entry && entry.boxesPerCraft) {
        			let b = parseFloat(entry.boxesPerCraft);   // float: fractional (0.5) round-trips
        			return b > 0 ? b : 1;
        		}
        		let u = (entry && entry.unitSize != null) ? parseFloat(entry.unitSize) : 1;
        		if (u > 0 && u < 1) return Math.ceil(1 / u);   // superheavy: >1 box/craft
        		if (u > 1) return 1 / u;                        // ultralight: fractional box/craft
        		return 1;
        	}

        	// Additive projections: queued dock orders + queued deploy-start orders
        	// both bring craft INTO the hangar. The committed $hangarUsage list is
        	// the baseline; the two pending arrays each contribute extra entries
        	// flagged with a `_pending` variant that drives the suffix at render time.
        	let displayEntries: HangarDisplayEntry[] = this.hangarUsage.slice();

        	if (Array.isArray(this.pendingDeployStartOrders) && this.pendingDeployStartOrders.length > 0) {
        		for (let q = 0; q < this.pendingDeployStartOrders.length; q++) {
        			let order = this.pendingDeployStartOrders[q] as PendingFlightOrder; // q < length
        			let flight = order && order.flightId != null ? window.gamedata.getShip(order.flightId) : null;
        			if (!flight) continue;
        			//A Fighter-Rail auto-distribute spread sends a per-bay `count` slice
        			//(a 9-flight across a 6-box + 3-box rail → 6 here, 3 there); fall back
        			//to the full flight size for a legacy single-bay deploy-dock order.
        			let deploySlice = (order.count != null && parseInt(order.count, 10) > 0)
        				? parseInt(order.count, 10)
        				: parseInt(flight.flightSize || 1, 10);
        			displayEntries.push({
        				phpclass:   flight.phpclass,
        				name:       flight.name,
        				flightSize: deploySlice,
        				boxesPerCraft: boxesPerCraftOf({ unitSize: flight.unitSize }),
        				hangarType: this.hangarType,
        				_pending:   'deploying'
        			});
        		}
        	}

        	// Firing-phase dock projection (Stage 10.2). pendingDockOrders is
        	// {flightId, count} per row where count may be < the source flight's
        	// full size (partial dock). Display label / phpclass come from the
        	// source flight so the player sees which flight is incoming.
        	if (Array.isArray(this.pendingDockOrders) && this.pendingDockOrders.length > 0) {
        		for (let d = 0; d < this.pendingDockOrders.length; d++) {
        			let dockOrder = this.pendingDockOrders[d] as PendingFlightOrder; // d < length
        			let dockFlight = dockOrder && dockOrder.flightId != null ? window.gamedata.getShip(dockOrder.flightId) : null;
        			if (!dockFlight) continue;
        			let dockCount = parseInt(dockOrder.count || 0, 10);
        			if (dockCount <= 0) continue;
        			displayEntries.push({
        				phpclass:   dockFlight.phpclass,
        				name:       dockFlight.name,
        				flightSize: dockCount,
        				boxesPerCraft: boxesPerCraftOf({ unitSize: dockFlight.unitSize }),
        				hangarType: this.hangarType,
        				_pending:   'recovering'
        			});
        		}
        	}

        // totalStored is in BOXES (capacity units), so unitSize<1 craft count their
        		// per-craft box cost — matching the server's maxhealth-based capacity.
        		//
        		// Stage 21 (no-split): a multi-bay docked flight is ONE entry on its primary
        		// bay with an `occupancy` list naming every bay it fills. Count only the
        		// boxes occupancy assigns to THIS bay (not the whole flight); boxes that
        		// sibling bays' entries spill onto this one are added after the loop. An
        		// entry with no occupancy (single-bay / legacy / pending projection) counts
        		// its full boxes here. Mirrors HangarOps usageCountFor + foreignOccupancyBoxesOn.
        		let myId = parseInt(this.id, 10);
        		let selfHangar = this;
        		function entryBoxesOnThis(entry: Any) {
        			if (entry && Array.isArray(entry.occupancy)) {
        				let b = 0;
        				for (let oi = 0; oi < entry.occupancy.length; oi++) {
        					if (parseInt(entry.occupancy[oi].systemId, 10) === myId) b += parseInt(entry.occupancy[oi].boxes || 0, 10);
        				}
        				return b;
        			}
        			return parseInt(entry.flightSize || 1, 10) * boxesPerCraftOf(entry);
        		}
        		let totalStored = 0;
        		for (let i = 0; i < displayEntries.length; i++) {
        			totalStored += entryBoxesOnThis(displayEntries[i]);
        		}
        		// Foreign occupancy: boxes that OTHER hangar-family systems' entries place
        		// on this bay (an entry hosted on a sibling rail spilling into this one).
        		if (selfHangar.ship && Array.isArray(selfHangar.ship.systems)) {
        			for (let si = 0; si < selfHangar.ship.systems.length; si++) {
        				let fsys = selfHangar.ship.systems[si];
        				if (!fsys || fsys === selfHangar) continue;
        				if (fsys.name !== 'hangar' && fsys.name !== 'fighterRail' && fsys.name !== 'catapult') continue;
        				if (!Array.isArray(fsys.hangarUsage)) continue;
        				for (let ei = 0; ei < fsys.hangarUsage.length; ei++) {
        					let oe = fsys.hangarUsage[ei];
        					if (!oe || !Array.isArray(oe.occupancy)) continue;
        					for (let oj = 0; oj < oe.occupancy.length; oj++) {
        						if (parseInt((oe.occupancy[oj] as HangarOccupancy).systemId, 10) === myId) totalStored += parseInt((oe.occupancy[oj] as HangarOccupancy).boxes || 0, 10); // oj < length
        					}
        				}
        			}
        		}

        	// Subtractive projection: queued launches take craft OUT of the hangar.
        	// Subtract from totalStored so "Carrying" reflects projected post-resolve
        	// state; collect per-phpclass entries so we can render a separate
        	// "(Launching)" line per class beneath the stored-craft listing. Showing
        	// launches in a separate line (rather than decrementing the matching
        	// stored-craft line) keeps the math obvious: stored count is what's
        	// CURRENTLY in the hangar, launching count is what's about to leave,
        	// Carrying is the post-resolve delta. Trying to fold launches into the
        	// per-class stored line is ambiguous: "3 x Aurora" with "3 x Aurora
        	// (Launching)" beneath is clearer than "0 x Aurora" + "3 x Aurora (out)".
        	let launchByClass: Any = {};
        	if (Array.isArray(this.pendingLaunchOrders) && this.pendingLaunchOrders.length > 0) {
        		for (let L = 0; L < this.pendingLaunchOrders.length; L++) {
        			let launchOrder = this.pendingLaunchOrders[L];
        			if (!launchOrder) continue;
        			let launchSize = parseInt(launchOrder.size || 0, 10);
        			if (launchSize <= 0) continue;

        			let lphpclass = launchOrder.phpclass || 'unknown';
        			//Look up the launching craft's friendly name AND per-craft box cost
        			//from a matching stash entry so the line reads "6 x Aurora" (not
        			//"6 x starfuryEA") and the box subtraction matches what was stored.
        			let launchDisplayName = lphpclass;
        			let launchBpc = 1;
        			for (let s = 0; s < this.hangarUsage.length; s++) {
        				if (this.hangarUsage[s] && (this.hangarUsage[s] as HangarUsageEntry).phpclass === lphpclass) { // s < length
        					launchDisplayName = (this.hangarUsage[s] as HangarUsageEntry).name || lphpclass;
        					launchBpc = boxesPerCraftOf(this.hangarUsage[s] as HangarUsageEntry);
        					break;
        				}
        			}
        			totalStored = Math.max(0, totalStored - launchSize * launchBpc);
        			if (!launchByClass[lphpclass]) launchByClass[lphpclass] = { name: launchDisplayName, count: 0 };
        			launchByClass[lphpclass].count += launchSize;
        		}
        	}

        	// Stage S (S-f): a ShadowHangar launches ONLY via the Fighter Bomb weapon, which
        	// creates a normal WEAPON fire order (not a pendingLaunchOrder), so the projection
        	// above never sees it. Detect a same-turn ShadowFighterBomb fire order on this ship
        	// and feed its launch count into launchByClass — that reuses the exact "(Launching)"
        	// machinery (capacity subtraction + the rendered line) ordinary hangars use.
        	if (this.isShadowHangar && this.ship && Array.isArray(this.ship.systems)) {
        		let bombLaunching = 0;
        		//Multi-bay (shadowRegenBaseBomb): count ONLY the Fighter Bomb that serves THIS bay
        		//(its bombHangarIndex == this bay's bombGroupIndex). Single-bay hull: bays/bombs
        		//carry no index, so every ShadowFighterBomb order counts (matches null == null).
        		let thisBayIndex = (this.bombGroupIndex !== undefined && this.bombGroupIndex !== null)
        			? parseInt(this.bombGroupIndex, 10) : null;
        		for (let bsi = 0; bsi < this.ship.systems.length; bsi++) {
        			let bsys = this.ship.systems[bsi];
        			if (!bsys || bsys.name !== 'ShadowFighterBomb' || !Array.isArray(bsys.fireOrders)) continue;
        			let bombIndex = (bsys.bombHangarIndex !== undefined && bsys.bombHangarIndex !== null)
        				? parseInt(bsys.bombHangarIndex, 10) : null;
        			if (thisBayIndex !== bombIndex) continue;   //a bomb only feeds its own bay's line
        			for (let bfi = 0; bfi < bsys.fireOrders.length; bfi++) {
        				let bfo = bsys.fireOrders[bfi];
        				if (!bfo) continue;
        				if (bfo.turn != null && window.gamedata && bfo.turn != window.gamedata.turn) continue;
        				bombLaunching += Math.max(0, parseInt(bfo.shots || 0, 10));
        			}
        		}
        		if (bombLaunching > 0) {
        			//Held integrated fighters are flightSize-1 ShadowMediumFighterFlights → 1 box each.
        			let bombName = 'Integrated Fighter';
        			for (let bhi = 0; bhi < this.hangarUsage.length; bhi++) {
        				if (this.hangarUsage[bhi] && (this.hangarUsage[bhi] as HangarUsageEntry).phpclass === 'ShadowMediumFighterFlight') { // bhi < length
        					bombName = (this.hangarUsage[bhi] as HangarUsageEntry).name || bombName;
        					break;
        				}
        			}
        			//Don't show more launching than is actually held in THIS bay (the bomb pool
        			//spans all the ship's ShadowHangars; clamp the per-bay line to this bay's stock).
        			let bombShown = Math.min(bombLaunching, Math.ceil(totalStored));
        			if (bombShown > 0) {
        				totalStored = Math.max(0, totalStored - bombShown);
        				if (!launchByClass['ShadowMediumFighterFlight']) launchByClass['ShadowMediumFighterFlight'] = { name: bombName, count: 0 };
        				launchByClass['ShadowMediumFighterFlight'].count += bombShown;
        			}
        		}
        	}

        	// WALKERS_OF_SIGMA_PLAN.md 3.14 - a Docking Bay's SHIPS share these boxes. Committed ships count
        	// (a ship queued to launch is listed "(Launching)" and frees its boxes, as a fighter does), and
        	// queued docks and deploy-docks count in. A server-hydrated order carries no box cost, so it is
        	// priced off the ship's unitSize, the same arithmetic as boxesPerCraftOf above.
        	let shipLines: string[] = [];
        	if (this.isDockingBay && typeof window.gamedata !== 'undefined' && window.gamedata.getShip) {
        		let bayShipName = function (id: number) {
        			let s = window.gamedata.getShip(id);
        			return (s && s.name) ? s.name : ('Ship ' + id);
        		};
        		let bayShipBoxesOf = function (o: BayShipOrder) {
        			if (o && o.boxes != null) return parseInt(o.boxes, 10) || 0;
        			let s = window.gamedata.getShip(o.shipId);
        			return Math.ceil(boxesPerCraftOf({ unitSize: s ? s.unitSize : 1 }));
        		};
        		let shipsLeaving: Record<number, boolean> = {};
        		(this.pendingBayShipLaunchOrders || []).forEach(function (o) { shipsLeaving[parseInt(o.shipId, 10)] = true; });
        		(this.shipsDocked || []).forEach(function (e) {
        			let leaving = !!shipsLeaving[parseInt(e.shipId, 10)];
        			if (!leaving) totalStored += parseInt(e.boxes || 0, 10);
        			shipLines.push(bayShipName(e.shipId) + ' (' + parseInt(e.boxes || 0, 10) + ' boxes)' + (leaving ? ' (Launching)' : ''));
        		});
        		(this.pendingBayShipDockOrders || []).forEach(function (o) {
        			totalStored += bayShipBoxesOf(o);
        			shipLines.push(bayShipName(o.shipId) + ' (Recovering)');
        		});
        		(this.pendingBayShipDeployStartOrders || []).forEach(function (o) {
        			totalStored += bayShipBoxesOf(o);
        			shipLines.push(bayShipName(o.shipId) + ' (Deploying)');
        		});
        	}

        	// Effective capacity = maxhealth - damage that got past armour, clamped >= 0.
        	// Damage is needed in the line to make hangar damage visible — without it,
        	// "Carrying: 8 / 14" never changes when boxes are destroyed but no craft
        	// has been evicted (because the destroyed boxes were empty slots).
        	let netDamage = 0;
        	if (Array.isArray(this.damage)) {
        		for (let di = 0; di < this.damage.length; di++) {
        			let dmg = this.damage[di] as DamageEntry; // di < length
        			netDamage += Math.max(0, parseInt(dmg.damage || 0, 10) - parseInt(dmg.armour || 0, 10));
        		}
        	}
        	// Stage 16: a catapult holds ONE fighter — its extra boxes are structural HP,
        	// not capacity. Display "/ 1" regardless of box count, and a damaged catapult
        	// still has its single slot (it launches/lands regardless of damage), but we
        	// still surface "(N destroyed)" because the destroyed-box count drives the
        	// landing-damage rule (16.5) and is useful to the player.
        	let maxCapacity      = this.isCatapult ? 1 : this.maxhealth;
        	let effectiveCapacity = this.isCatapult ? 1 : Math.max(0, this.maxhealth - netDamage);

        	// Used boxes round UP to whole boxes (ultralights leave fractional totalStored,
        	// e.g. 3 Zorth = 1.5 → shows 2): mirrors HangarOps::occupiedBoxes so the line
        	// reads "12 / 12 slots" for 24 Zorth, never "12.5 / 12".
        	let usedBoxes = Math.ceil(totalStored);
        	if (netDamage > 0) {
        		this.data["Capacity"] = usedBoxes + " / " + effectiveCapacity + " slots (" + netDamage + " destroyed)";
        	} else {
        		this.data["Capacity"] = usedBoxes + " / " + maxCapacity + " slots";
        	}

        	// Stage 15: the primary hangar carries the carrier-level reload-points
        	// reserve (from HANG_ORD). Server emits reloadPoolCapacity + reloadPoolSpent
        	// only on the primary; everything else gets undefined and skips this line.
        	if (typeof this.reloadPoolCapacity === 'number' && this.reloadPoolCapacity > 0) {
        		let spent = parseInt(this.reloadPoolSpent || 0, 10);
        		let remaining = Math.max(0, this.reloadPoolCapacity - spent);
        		this.data["Ordnance Reserve"] = remaining + " / " + this.reloadPoolCapacity + " pts";
        	} else {
        		delete this.data["Ordnance Reserve"];
        	}

        	// Stage 17 ext: parallel marine-pool display (from MAR_CONT). Same
        	// primary-only emission pattern as Ordnance Reserve. Units are marines,
        	// not points — each pool entry equals one marine unit and each restock
        	// costs 10 CP to purchase (cost lives in the price, not the unit).
        	if (typeof this.marinePoolCapacity === 'number' && this.marinePoolCapacity > 0) {
        		let marSpent = parseInt(this.marinePoolSpent || 0, 10);
        		let marRemaining = Math.max(0, this.marinePoolCapacity - marSpent);
        		this.data["Marine Contingents"] = marRemaining + " / " + this.marinePoolCapacity;
        	} else {
        		delete this.data["Marine Contingents"];
        	}

        	let hasLaunches = false;
        	for (let lkc in launchByClass) { hasLaunches = true; break; }
        	// Stage 21: this bay may hold NO entries of its own yet still hold boxes of a
        	// multi-bay flight hosted on a sibling bay (foreign occupancy). Detect that so
        	// we don't early-return and skip listing those craft below.
        	let hasForeignOccupancy = false;
        	if (selfHangar.ship && Array.isArray(selfHangar.ship.systems)) {
        		for (let hfi = 0; hfi < selfHangar.ship.systems.length && !hasForeignOccupancy; hfi++) {
        			let hfsys = selfHangar.ship.systems[hfi];
        			if (!hfsys || hfsys === selfHangar || !Array.isArray(hfsys.hangarUsage)) continue;
        			for (let hfei = 0; hfei < hfsys.hangarUsage.length; hfei++) {
        				let hfoe = hfsys.hangarUsage[hfei];
        				if (!hfoe || !Array.isArray(hfoe.occupancy)) continue;
        				for (let hfoj = 0; hfoj < hfoe.occupancy.length; hfoj++) {
        					if (parseInt((hfoe.occupancy[hfoj] as HangarOccupancy).systemId, 10) === myId) { hasForeignOccupancy = true; break; } // hfoj < length
        				}
        				if (hasForeignOccupancy) break;
        			}
        		}
        	}
        	if (displayEntries.length === 0 && !hasLaunches && !hasForeignOccupancy && shipLines.length === 0) {
        		delete this.data["Stored Craft"];
        		return;
        	}

        	// Group docked / queued craft for display. Prefer entry.name (the friendly
        	// flight name like "Aurora-1" or "Shuttle"), falling back to phpclass.
        	// Bucket by phpclass + _pending variant so launches/docks of the same
        	// fighter type aggregate per category but stay visually separated from
        	// already-stored craft. _pending values: undefined (committed),
        	// 'deploying' (Stage 7), 'recovering' (Stage 10.2).
        // Stage 21 (no-split, split-count display): a multi-bay docked flight is ONE
        	// entry on its host bay; show only the CRAFT it keeps in THIS bay (its
        	// occupancy boxes here / boxesPerCraft) so a 12-flight across two rails reads
        	// "6 x DeltaV" in each, matching the per-bay capacity. An entry with no
        	// occupancy (single-bay / legacy / pending projection) counts its full size.
        	function entryCraftOnThis(entry: Any) {
        		if (entry && Array.isArray(entry.occupancy)) {
        			let bpc = boxesPerCraftOf(entry);
        			let boxes = 0;
        			for (let oi = 0; oi < entry.occupancy.length; oi++) {
        				if (parseInt(entry.occupancy[oi].systemId, 10) === myId) boxes += parseInt(entry.occupancy[oi].boxes || 0, 10);
        			}
        			return Math.floor(boxes / (bpc > 0 ? bpc : 1));
        		}
        		return parseInt(entry.flightSize || 1, 10);
        	}
        	// Mirrors HangarOps::flightNeedsRegeneration (PHP): true when the docked
        	// flight has a destroyed/dropped-out craft or net damage on a living one.
        	// Fail-OPEN (true) when the flight can't be resolved — an unverifiable entry
        	// keeps the old "Regenerating" display rather than hiding a real dwell.
        	function dockedFlightNeedsRegen(flightId: Any) {
        		try {
        			if (flightId == null) return true;
        			let f = (typeof window.gamedata !== 'undefined' && window.gamedata.getShip) ? window.gamedata.getShip(flightId) : null;
        			if (!f || !Array.isArray(f.systems)) return true;
        			for (let ri = 0; ri < f.systems.length; ri++) {
        				let ftr = f.systems[ri];
        				if (!ftr) continue;
        				if (window.shipManager.systems.isDestroyed(f, ftr)) return true;               //destroyed craft to regrow
        				if (window.shipManager.criticals.isDisengagedFighter(ftr as Fighter)) return true; // a flight's systems are its craft        //dropped-out craft to recover
        				if (window.shipManager.systems.getTotalDamage(ftr) > 0) return true;           //damage to heal
        			}
        			return false;
        		} catch (err) {
        			return true;   //fail-open: tooltip status is cosmetic, keep old behaviour on error
        		}
        	}
        	let byClass: Any = {};
        	for (let ei = 0; ei < displayEntries.length; ei++) {
        		let entry = displayEntries[ei] as HangarDisplayEntry; // ei < length
        		let entryCraftHere = entryCraftOnThis(entry);
        		if (entryCraftHere <= 0) continue;   // none of this entry's craft live in this bay
        		let phpKey = (entry.phpclass && entry.phpclass !== "")
        			? entry.phpclass
        			: ("(" + (entry.hangarType || "unknown") + " slot)");
        		let pendingMarker = entry._pending ? ('|' + entry._pending) : '';
        		//Stage 16.5: a cannotLaunch entry is a wreck (fighter destroyed landing on
        		//a damaged catapult). Bucket it apart so it renders distinctly and never
        		//merges with a launchable craft of the same class.
        		let wreckMarker = entry.cannotLaunch ? '|wrecked' : '';
        		//Kirishiac Warrior regeneration: a docked flight whose entry carries a
        		//regenTurn stamp regrows to full strength at the END of that turn (server
        		//HangarOps::applyDockedRegeneration). Bucket it apart from same-class
        		//committed craft so its status suffix renders on its own line.
        		//A PRISTINE docked flight shows NO regen status: the server no longer
        		//stamps regenTurn on undamaged docks (2026-07-12), but entries written
        		//before that fix (and mid-game states) may still carry the stamp — mirror
        		//the server's flightNeedsRegeneration so "Regenerating" only renders when
        		//the linked flight actually has losses/damage to restore.
        		let regenMarker = '';
        		if (!entry._pending && entry.regenTurn) {
        			if (entry.regenerated) regenMarker = '|regenerated';
        			else if (dockedFlightNeedsRegen(entry.dockedFlightId)) regenMarker = '|regen' + entry.regenTurn;
        		}
        		let entryDisplayName = entry.displayName
        			|| (entry.name && entry.name !== "" ? entry.name : phpKey);
        		//Stage 21.2: bucket by the friendly flight name (not phpclass alone) so two
        		//distinct flights of the same class — e.g. "Sentri #2" and "Sentri #3" both
        		//docked in one Primus bay — list as separate lines instead of merging into
        		//one "12 x Sentri #3" entry (the count summed correctly but the name was
        		//whichever flight created the bucket first). phpKey stays in the key so a
        		//launch (which keys off phpclass) can still find and decrement these via the
        		//phpKey-matching loop below; phpKey is also stashed on the bucket for that.
        		let bucketKey = phpKey + '|' + entryDisplayName + pendingMarker + wreckMarker + regenMarker;
        		if (!byClass[bucketKey]) {
        			byClass[bucketKey] = {
        				name: entryDisplayName, phpKey: phpKey, count: 0,
        				pending: entry._pending || null, wrecked: !!entry.cannotLaunch,
        				regenerated: !!(!entry._pending && entry.regenTurn && entry.regenerated),
        				regenTurn: (!entry._pending && entry.regenTurn && !entry.regenerated) ? parseInt(entry.regenTurn, 10) : null
        			};
        		}
        		byClass[bucketKey].count += entryCraftHere;
        	}
        	// Foreign occupancy: craft that OTHER bays' multi-bay entries keep in THIS bay
        	// (an entry hosted on a sibling rail spilling into this one) — list them here
        	// too so the per-bay "Stored Craft" matches the capacity number.
        	if (selfHangar.ship && Array.isArray(selfHangar.ship.systems)) {
        		for (let fsi = 0; fsi < selfHangar.ship.systems.length; fsi++) {
        			let fsys2 = selfHangar.ship.systems[fsi];
        			if (!fsys2 || fsys2 === selfHangar) continue;
        			if (fsys2.name !== 'hangar' && fsys2.name !== 'fighterRail' && fsys2.name !== 'catapult') continue;
        			if (!Array.isArray(fsys2.hangarUsage)) continue;
        			for (let fei = 0; fei < fsys2.hangarUsage.length; fei++) {
        				let foe = fsys2.hangarUsage[fei];
        				if (!foe || !Array.isArray(foe.occupancy)) continue;
        				let fbpc = boxesPerCraftOf(foe);
        				let fboxes = 0;
        				for (let foj = 0; foj < foe.occupancy.length; foj++) {
        					if (parseInt((foe.occupancy[foj] as HangarOccupancy).systemId, 10) === myId) fboxes += parseInt((foe.occupancy[foj] as HangarOccupancy).boxes || 0, 10); // foj < length
        				}
        				let fcraft = Math.floor(fboxes / (fbpc > 0 ? fbpc : 1));
        				if (fcraft <= 0) continue;
        				let fphpKey = (foe.phpclass && foe.phpclass !== "") ? foe.phpclass : ("(" + (foe.hangarType || "unknown") + " slot)");
        				let fName = foe.displayName || (foe.name && foe.name !== "" ? foe.name : fphpKey);
        				let fKey = fphpKey + '|' + fName;   //Stage 21.2: name in key, see stored-craft loop above
        				if (!byClass[fKey]) byClass[fKey] = { name: fName, phpKey: fphpKey, count: 0, pending: null, wrecked: false };
        				byClass[fKey].count += fcraft;
        			}
        		}
        	}

        	// Launches consume committed stash — subtract the launching count from
        	// the matching committed bucket(s) so the stored-craft line only counts
        	// what's STAYING. Without this the player sees both "2 x Shuttle" and
        	// "2 x Shuttle (Launching)" simultaneously and the math reads as 4 shuttles
        	// total. Committed-only because the launch dialog reads $hangarUsage
        	// (committed stash) — you can't launch a fighter that hasn't arrived yet via
        	// a pending dock order, so the deploying/recovering buckets are never the
        	// source of a launch.
        	//
        	// Stage 21.2: buckets are now keyed by phpclass+name (so same-class flights
        	// list separately), but a launch order carries only a phpclass — no flight
        	// identity. Spread the launch count across every committed (non-pending,
        	// non-wreck) bucket sharing that phpKey, in iteration order, until exhausted.
        	for (let lkc in launchByClass) {
        		let toRemove = launchByClass[lkc].count;
        		for (let bk in byClass) {
        			if (toRemove <= 0) break;
        			if (byClass[bk].phpKey !== lkc) continue;
        			if (byClass[bk].pending || byClass[bk].wrecked) continue;
        			let take = Math.min(byClass[bk].count, toRemove);
        			byClass[bk].count -= take;
        			toRemove -= take;
        		}
        	}

        	let lines: string[] = [];
        	for (let k in byClass) {
        		if (byClass[k].count <= 0) continue;     //fully launched-out → suppress, "(Launching)" line below carries the info
        		let suffix = '';
        		if (byClass[k].wrecked) suffix = ' (wrecked — cannot relaunch)';
        		else if (byClass[k].pending === 'deploying')  suffix = ' (Deploying)';
        		else if (byClass[k].pending === 'recovering') suffix = ' (Recovering)';
        		//Kirishiac Warrior regeneration status: dwell completes at the END of
        		//regenTurn (launching before that forfeits the regeneration entirely).
        		else if (byClass[k].regenerated) suffix = ' (Regenerated)';
        		else if (byClass[k].regenTurn)   suffix = ' (Regenerating — complete end of turn ' + byClass[k].regenTurn + ')';
        		lines.push(byClass[k].count + " x " + byClass[k].name + suffix);
        	}
        	for (let lk in launchByClass) {
        		lines.push(launchByClass[lk].count + " x " + launchByClass[lk].name + ' (Launching)');
        	}
        	for (const shipLine of shipLines) lines.push(shipLine);   //Docking Bay ships (3.14)
        	this.data["Stored Craft"] = "<br>" + lines.join("<br>");
        }
    }
    /* Save Orders (SAVE_ORDERS_PLAN.md §1.4): the Firing-phase queues and their dirty flags - read
       straight off the fields, never through the transfer above, which EMPTIES them. A Docking Bay's
       whole-ship queues ride along; a plain hangar simply has no such fields, and undefined keys are
       skipped. Deployment adds the deploy-start queues (Stage 6). Catapults, Fighter Rails and Shadow
       hangars inherit all of this; a Docking Collar lists its own LCV queues instead. */
    Hangar.prototype.draftStateKeys = [
    	'pendingLaunchOrders', 'pendingDockOrders', 'pendingLaunchOrdersDirty', 'pendingDockOrdersDirty',
    	'pendingBayShipDockOrders', 'pendingBayShipLaunchOrders', 'pendingBayShipDockOrdersDirty', 'pendingBayShipLaunchOrdersDirty',
    	//Deployment (Stage 6): the units queued to START the battle aboard. Their own markers
    	//(pendingDeployDock / pendingLcvDeployDock) are kept on the unit by savedOrders.js.
    	'pendingDeployStartOrders', 'pendingDeployStartOrdersDirty',
    	'pendingBayShipDeployStartOrders', 'pendingBayShipDeployStartOrdersDirty'
    ];
    Hangar.prototype.draftStatePhases = [-1, 3];
    legacyPrototype(Hangar, ['constructor', 'doIndividualNotesTransfer', 'draftStateKeys', 'draftStatePhases', 'afterDraftRestore', 'refreshHangarTooltip']);

    class MindriderHangar extends target.ShipSystem {
        declare outputDisplay: string | number;
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
        	this.outputDisplay = '-'; //Doesn't operate as a Hangar, so show null capacity.
        	return this;
        }
    }
    legacyPrototype(MindriderHangar, ['constructor', 'initializationUpdate']);

    // Hangar Ops Stage 16: a Catapult is a Hangar that holds one fighter and
    // displays capacity as 1 regardless of its (structural) box count. Extending
    // Hangar inherits the data deep-clone (Stage 12 shared-reference fix), the
    // pending-order hydration, refreshHangarTooltip, and doIndividualNotesTransfer.
    // The launch/dock UI helpers all gate on name === 'hangar', so a catapult is
    // not yet offered launch/dock dialogs (16.3-16.5 wire those up).
    class Catapult extends Hangar {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	// Set the discriminator client-side so the tooltip / dialogs don't depend on
        	// it round-tripping through the gamedata JSON. Hangar.call already ran
        	// refreshHangarTooltip once (capacity = box count); recompute now that
        	// isCatapult is set so capacity renders as "/ 1".
        	this.isCatapult = true;
        	this.refreshHangarTooltip();
        }
    }
    legacyPrototype(Catapult, ['constructor']);

    // Fighter Rails (B5W "Fighter Racks"): a FighterRail is a Hangar whose boxes
    // are bolted to a structure block — each box carries one fighter that launches
    // and lands independently. Extending Hangar inherits the data deep-clone (Stage
    // 12 shared-reference fix), pending-order hydration, refreshHangarTooltip, and
    // doIndividualNotesTransfer. UNLIKE a catapult, a rail uses the ordinary
    // (box-count) capacity arithmetic — it has a launch/land output budget and its
    // capacity shrinks with damage — so refreshHangarTooltip's non-catapult branch
    // is already correct and the "(N destroyed)" line works from box-loss damage
    // rows. The launch/dock UI helpers gate on name (added alongside 'catapult').
    class FighterRail extends Hangar {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	// Set the discriminator client-side so the tooltip / dialogs don't depend on
        	// it round-tripping through the gamedata JSON (matches Catapult). Hangar.call
        	// already ran refreshHangarTooltip once; no need to recompute — a rail's
        	// capacity uses the same non-catapult branch Hangar already rendered.
        	this.isRail = true;
        }
    }
    legacyPrototype(FighterRail, ['constructor']);

    // Shadow integrated-fighter hangar (B5W "integrated fighters", FV Stage S): NO
    // client subclass. Unlike Catapult/FighterRail/DockingCollar, a ShadowHangar
    // keeps the base Hangar's $name = 'hangar' server-side so it still flows through
    // the standard fighter launch/dock/recover UI (every helper gates on
    // name === 'hangar'). systemFactory therefore instantiates a plain `Hangar`; the
    // isShadowHangar discriminator round-trips as a DATA property via the server's
    // Hangar::stripForJson and is read off the live Hangar instance where needed
    // (e.g. systems.js shuttle-pool exclusion). Crit-immunity is server-authoritative
    // (ShadowHangar::testCritical), so the client needs no behaviour here.

    class CargoBay extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CargoBay, ['constructor']);

    class Quarters extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Quarters, ['constructor']);

    // LCV Rails (B5W §10.1): a DockingCollar docks/launches a WHOLE LCV (a full
    // ship), not a FighterFlight. It extends Hangar to inherit the data deep-clone
    // and tooltip skeleton, but it does NOT use the fighter hangarUsage / launch /
    // dock order pipeline — instead it tracks a single pending LCV dock/launch order
    // and ships them under lcvDocks/lcvLaunches keys. isLCVRail is the discriminator
    // the dock/launch UI gates on (parallel to isCatapult / isRail).
    class DockingCollar extends Hangar {
        declare hangarUsageHidden?: boolean;
        declare pendingLcvDockOrder?: PendingLcvDockOrder[] | null; // server: null when none
        declare pendingLcvLaunchOrder?: LcvShipOrder[] | null; // server: null when none
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.isLCVRail = true;
        	// Pending whole-ship orders for this turn (one LCV per rail).
        	// Hydrated from server-sent pending orders so the dialog can amend/cancel.
        	this.pendingLcvDockOrders   = Array.isArray(this.pendingLcvDockOrder)   ? this.pendingLcvDockOrder.slice()   : [];
        	this.pendingLcvLaunchOrders = Array.isArray(this.pendingLcvLaunchOrder) ? this.pendingLcvLaunchOrder.slice() : [];
        	this.pendingLcvDockOrdersDirty   = false;
        	this.pendingLcvLaunchOrdersDirty = false;
        	//Deployment-phase deploy-dock queue (one LCV per rail). Resolved immediately
        	//on commit server-side, so there's no server-sent pending order to hydrate —
        	//tracked only for the current Deployment Phase session (mirrors fighters'
        	//pendingDeployStartOrders).
        	this.pendingLcvDeployStartOrders = [];
        	this.pendingLcvDeployStartOrdersDirty = false;
        	this.refreshHangarTooltip();
        }

        // LCV rails ship their orders under lcvDocks/lcvLaunches (Firing) and
        // lcvDeployStarts (Deployment), all whole-ship by shipId. Mirrors the base Hangar
        // transfer's dirty-flag semantics so a "cancel" sends an explicit empty.
        override doIndividualNotesTransfer(): undefined {
        	let dockDirty    = !!this.pendingLcvDockOrdersDirty;
        	let launchDirty  = !!this.pendingLcvLaunchOrdersDirty;
        	let deployDirty  = !!this.pendingLcvDeployStartOrdersDirty;
        	let hasDock        = dockDirty   || (Array.isArray(this.pendingLcvDockOrders)        && this.pendingLcvDockOrders.length        > 0);
        	let hasLaunch      = launchDirty || (Array.isArray(this.pendingLcvLaunchOrders)      && this.pendingLcvLaunchOrders.length      > 0);
        	let hasDeployStart = deployDirty || (Array.isArray(this.pendingLcvDeployStartOrders) && this.pendingLcvDeployStartOrders.length > 0);
        	if (!hasDock && !hasLaunch && !hasDeployStart) {
        		this.individualNotesTransfer = "";
        		return;
        	}
        	let payload: Record<string, unknown> = {};
        	if (hasDock)        payload.lcvDocks        = Array.isArray(this.pendingLcvDockOrders)        ? this.pendingLcvDockOrders        : [];
        	if (hasLaunch)      payload.lcvLaunches     = Array.isArray(this.pendingLcvLaunchOrders)      ? this.pendingLcvLaunchOrders      : [];
        	if (hasDeployStart) payload.lcvDeployStarts = Array.isArray(this.pendingLcvDeployStartOrders) ? this.pendingLcvDeployStartOrders : [];
        	this.individualNotesTransfer = JSON.stringify(payload);
        	this.pendingLcvDockOrders = [];
        	this.pendingLcvLaunchOrders = [];
        	this.pendingLcvDeployStartOrders = [];
        	this.pendingLcvDockOrdersDirty = false;
        	this.pendingLcvLaunchOrdersDirty = false;
        	this.pendingLcvDeployStartOrdersDirty = false;
        }

        // LCV rails hold one LCV; capacity is "occupied / 1", not box count. The occupant
        // is known from the server-sent lcvDocked link, adjusted by any pending order.
        // Mirrors the fighter "Stored Craft" line so the player sees the LCV name plus a
        // "(Recovering)" / "(Launching)" projection for queued orders this turn.
        override refreshHangarTooltip() {
        	if (!this.data) this.data = {};

        	// Safety net, not a live path: an LCV rail is an EXTERNAL mount, so Hangar::stripForJson
        	// exempts it from the contents mask and never raises this flag today (its occupant is
        	// plainly visible on the hull; only its queued LCV orders are withheld, and those
        	// hydrate to empty arrays on their own). Kept because the flag is written by shared
        	// inherited code — if a collar is ever put back inside the mask, the projection below
        	// would render a confident "0 / 1 slots" off the blanked link, which states something
        	// false rather than withholding something true.
        	if (this.hangarUsageHidden) {
        		this.data["Type"] = "LCVs";
        		this.data["Capacity"] = "Unknown";
        		this.data["Stored Craft"] = "<br>Contents not disclosed.";
        		return;
        	}

        	let lcvName = function (id: number) {
        		if (!id) return 'LCV';
        		let s = (typeof window.gamedata !== 'undefined' && window.gamedata.getShip) ? window.gamedata.getShip(id) : null;
        		return (s && s.name) ? s.name : 'LCV';
        	};

        	// Committed occupant (server-sent link), then overlay queued orders.
        	let dockedNow = (this.lcvDocked && this.lcvDocked.shipId) ? 1 : 0;
        	let storedLine = '';
        	let pendingLaunch = Array.isArray(this.pendingLcvLaunchOrders) && this.pendingLcvLaunchOrders.length > 0;
        	let pendingDock   = Array.isArray(this.pendingLcvDockOrders)   && this.pendingLcvDockOrders.length   > 0;
        	let pendingDeploy = Array.isArray(this.pendingLcvDeployStartOrders) && this.pendingLcvDeployStartOrders.length > 0;

        	if (pendingDeploy) {
        		// Deployment-phase deploy-dock: the LCV starts docked here this turn.
        		dockedNow = 1;
        		storedLine = lcvName((this.pendingLcvDeployStartOrders as LcvShipOrder[])[0]!.shipId) + ' (Deploying)'; // pendingDeploy: length > 0
        	} else if (pendingDock) {
        		// An incoming LCV this turn — shows as "(Recovering)" even if the rail was
        		// empty (the order claims it). Takes precedence over a stale committed link.
        		dockedNow = 1;
        		storedLine = lcvName((this.pendingLcvDockOrders as PendingLcvDockOrder[])[0]!.shipId) + ' (Recovering)'; // pendingDock: length > 0
        	} else if (this.lcvDocked && this.lcvDocked.shipId) {
        		dockedNow = 1;
        		storedLine = lcvName(this.lcvDocked.shipId) + (pendingLaunch ? ' (Launching)' : '');
        		if (pendingLaunch) dockedNow = 0;   // leaving this turn → capacity frees
        	}

        	this.data["Type"] = "LCVs";
        	this.data["Capacity"] = dockedNow + " / 1 slots";
        	if (storedLine) this.data["Stored Craft"] = "<br>" + storedLine;
        	else delete this.data["Stored Craft"];
        }
    }
    //Save Orders: a collar's OWN Firing-phase queues, replacing the fighter ones it would otherwise
    //inherit from Hangar. afterDraftRestore is inherited, and runs this class's refreshHangarTooltip.
    DockingCollar.prototype.draftStateKeys = [
    	'pendingLcvDockOrders', 'pendingLcvLaunchOrders', 'pendingLcvDockOrdersDirty', 'pendingLcvLaunchOrdersDirty',
    	'pendingLcvDeployStartOrders', 'pendingLcvDeployStartOrdersDirty'   //Deployment (Stage 6)
    ];
    legacyPrototype(DockingCollar, ['constructor', 'doIndividualNotesTransfer', 'draftStateKeys', 'refreshHangarTooltip']);

    class Magazine extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Magazine, ['constructor']);

    /* Mirrors the server: JumpEngine extends Weapon (JUMP_POINTS_PLAN.md section 3.1) so it can declare
       a hex-targeted vortex through the existing ballistic pipeline. From Stage 2 the engine is a live
       ballistic hex-target weapon with range 4, so it is selectable in Initial Orders like a mine
       launcher, hovering it draws a 4-hex 360-degree reach overlay, and its seven firing modes carry
       the vortex facing (the mode SELECTOR is suppressed - hideFiringModeSelector - because the facing
       is set on the map, not by cycling a letter).
       Defined AFTER shipSystem.js in game.php / gamelobby.php script order, which is what makes
       Weapon.prototype available at eval time here. */
    class JumpEngine extends target.Weapon {
        declare abductionLastHold?: { level: number; targetid: number; turn: number } | null;
        declare advancedCharging?: boolean;
        declare chargeBoostMax?: number;
        declare extraDimensional?: boolean;
        declare outputDisplay: string | number;
        declare vortexUpkeep?: boolean;
        declare vortexUpkeepCost?: number;
        declare static continueVortexMaintains: () => number;
        declare static continueAbductions: () => number;
        declare static isAbductableTarget: (target: Ship) => boolean;
        declare static getAbductionChain: (targetId: number) => AbductionChain | null;
        declare static getAbductionCostPreview: (targetId: number) => number | null;
        declare static formatAbductionHalves: (halves: number | string) => string;
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        	/* WALKERS_OF_SIGMA_PLAN.md §3.18 (Stage 20) - a drive that can join an abduction builds its own
        	   order through weaponManager.targetShip's doSpecialTargeting divert. Per INSTANCE and keyed off
        	   abductionMaxPower, which JumpEngine::stripForJson sends only for such a drive: on the prototype it
        	   would also change how every vortex engine's icon treats a re-click (SystemIcon's `committed`). */
        	if (this.abductionMaxPower) {
        		this.hasSpecialTargeting = true;
        		/* No line of sight is needed to declare an abduction (user ruling 2026-09-13) - without this,
        		   targetShip's blocked-LoS skip drops the click silently. Same per-instance keying, same reason. */
        		this.ignoresLoS = true;
        	}
        	/* ⭐⭐ HYPERSPACE_IMPROVEMENTS_PLAN.md §5 (Stage H4) - WHAT A BOOST MEANS ON THIS DRIVE THIS TURN,
        	   decided ONCE, from the payload's start-of-turn charge (R2). Only on a drive that charges the Ancient
        	   way (advancedCharging, JumpEngine::hasAdvancedCharging); every other engine keeps its blueprint
        	   boostable / maxBoostLevel untouched. Per INSTANCE and primitives only, so no shared-reference trap -
        	   the same shape AmmoMissileRackTriad.changeFiringMode uses to switch its boost on and off.
        	     recharging, chargeBoostMax sent -> EXTRA CHARGING: boostable, up to that many levels (a Vorlon
        	                                        drive is not boostable in its blueprint - this is what lets it);
        	     recharging, nothing to buy       -> NO BOOST AT ALL: it may not jump until charged (§10 A4), and a
        	                                        boost could not add charge (a jump point still standing, only
        	                                        the abduction cooldown running, a flight, or one turn short);
        	     fully charged                     -> the blueprint's answer: Jump to Hyperspace on a legacy drive,
        	                                        nothing on a Vorlon's. One level - it is a Yes/No. */
        	if (this.advancedCharging) {
        		let chargeBoostMax = parseInt(this.chargeBoostMax, 10) || 0;
        		if (chargeBoostMax > 0) {
        			this.boostable = true;
        			this.maxBoostLevel = chargeBoostMax;
        		} else if (!this.isChargedForJump()) {
        			this.boostable = false;
        		} else {
        			this.maxBoostLevel = 1;
        		}
        	}
        }

        override initializationUpdate() {
        	/* Stage H4 - "JUMP" only when the boost IS the jump. On an Ancient-charging drive the boost may be
        	   EXTRA CHARGING instead, and then the icon keeps its "charge / recharge time" counter (outputDisplay
        	   0 falls through to it). Asked of THIS turn's boost on such a drive: isBoosted's Deployment-phase
        	   look at last turn would call last turn's charge boost a jump - a drive still on the board did not
        	   jump. Every other drive is exactly as before. */
        	let jumping = this.hasAdvancedCharging() ? this.isJumpBoost() : window.shipManager.power.isBoosted(this.ship, this);
        	if (jumping) {
        		this.outputDisplay = "JUMP";
        	} else {
        		this.outputDisplay = this.output;
        	}
        	return this;
        }

        /* ===== HYPERSPACE_IMPROVEMENTS_PLAN.md §5 (Stage H4) - BOOSTING THE RECHARGE ======================

           An Ancient's drive (factionAge 3+: Vorlons, The System, every Ancient / Walker drive) cannot be used
           at all until fully charged - jumping out included - and while it recharges it may be BOOSTED to
           charge faster: boost N = N extra turns of charging, credited at the END of the turn, up to 3 a turn,
           for the drive's powerReq per level. Every rule's authority is the server (JumpEngine::isJumpOutBoost,
           getChargeBoostMax, the 'ChargeBoost' note); these read what it published and nothing else. */

        //Mirror of JumpEngine::hasAdvancedCharging(). `advancedCharging` rides the payload only when true.
        hasAdvancedCharging() {
        	return Boolean(this.advancedCharging);
        }

        /* How many levels of EXTRA CHARGING a boost may buy THIS turn, or 0 when a boost buys none - the server's
           JumpEngine::getChargeBoostMax, published as chargeBoostMax only when non-zero. */
        getChargeBoostMax() {
        	if (!this.hasAdvancedCharging()) return 0;
        	return parseInt(this.chargeBoostMax, 10) || 0;
        }

        /* Is the drive charged enough to be USED this turn? Always, on a drive that does not charge the Ancient way
           (its boost-jump never had a charge test); otherwise the start-of-turn charge, which is what the server's
           isJumpOutBoost reads. turnsloaded already carries the abduction cooldown (getVortexRechargeLoad). */
        isChargedForJump() {
        	if (this.isFlightMounted()) return true;
        	if (!this.hasAdvancedCharging()) return true;
        	return !(parseInt(this.turnsloaded, 10) < parseInt(this.loadingtime, 10));
        }

        //Is this turn's boost EXTRA CHARGING? The two meanings cannot both hold (R2): chargeBoostMax is only
        //ever published for a drive that is NOT charged.
        isChargeBoost() {
        	return this.getChargeBoostMax() > 0 && window.shipManager.power.getBoost(this) > 0;
        }

        /* ⭐ IS THIS TURN'S BOOST A JUMP TO HYPERSPACE? Mirror of JumpEngine::isJumpOutBoost, and what every
           client "who is leaving" question asks instead of a bare boost test: the commit checklist
           (gamedata.js), shipManager.movement.getJumpingOutEngine (and through it isJumpingToHyperspace and
           isJumpFireForbidden), onBoostIncrease and the "JUMP" read-out. A legacy drive only - a Vorlon's boost is
           only ever charging - and on an Ancient-charging drive only once it is charged. */
        override isJumpBoost() {
        	if (!(window.shipManager.power.getBoost(this) > 0)) return false;
        	if (!window.shipManager.movement.isLegacyJumpEngine(this)) return false;
        	return this.isChargedForJump();
        }

        /* ⭐ WHAT EXTRA CHARGING COSTS THE REACTOR THIS TURN: "the same as their normal power required", per level
           (user request, Item 2) - the drive's powerReq again for each level, and 0 on every drive that is not
           charging. It is THE BOOST'S PRICE: shipManager.power.countBoostPowerUsed returns it for a jump engine,
           so getReactorPower charges it and PowerCapacitor.initializationUpdate adds it back after the commit,
           like any other boost. (Charged beside the abduction draw instead, it was subtracted a second time after
           the commit - game 4348, "cost 22".)
           ⚠️ NEVER boostEfficiency: that is what the JUMP boost costs, it is 0, and 195 young-race hulls rely on it.
           ⭐ ONE PAYER, THE FRONT END. Unlike the H3 upkeep there is no server draw, so on a Vorlon this is spent
           by the capacitor storing less at the commit (PowerCapacitor.doIndividualNotesTransfer) - which is why it
           is NOT in getVortexUpkeepReserved's add-back. */
        override getChargeBoostPowerDraw() {
        	if (!this.isChargeBoost()) return 0;
        	return Math.min(window.shipManager.power.getBoost(this), this.getChargeBoostMax()) * (this.powerReq || 0);
        }

        /* ⚠️⚠️ HOW MUCH OF LAST TURN'S BOOST shipManager.power.copyLastTurnPower MAY CARRY INTO THIS TURN.
           It copies every power row forward, boosts included - and on an Ancient-charging drive a charge boost
           carried onto a turn the drive is fully charged IS A JUMP TO HYPERSPACE: the ship would leave the battle
           on a click the player made for something else. So a boost carries only while the drive is still
           charging, and never more than can still count; 0 drops it. Any other drive: unchanged. */
        override getRepeatableBoost(amount: number) {
        	if (!this.hasAdvancedCharging()) return amount;
        	return Math.min(amount, this.getChargeBoostMax());
        }

        override hasMaxBoost() {
        	return true;
        }

        /* ===== JUMP_POINTS_PLAN.md STAGE 5 - MAINTAINING A JUMP POINT =================================

           A vortex closes at the end of every turn unless its holder declares Maintain in that turn's
           Initial Orders, and maintaining requires the ship to shut down everything except its Scanner and
           this engine (plan section 2.4).

           ⭐ THE DECLARATION IS STILL A FIRING-MODE-7 BALLISTIC ORDER AT THE VORTEX'S OWN HEX - exactly
           what Firing::getVortexDeclarationBlock validates and JumpEngine::getMaintainDeclaration reads.
           Nothing on the server changed when this moved into a menu; only the way the player produces the
           order did. Keeping the order as the single source of truth is also what makes 'am I maintaining?'
           survive a poll, a page reload and the commit without a flag of its own to synchronise.

           The control is the ordinary system-menu activation pair (canActivate / doActivate ...), which is
           how the Vorlon Power Capacitor's Double Recharge - the closest existing thing to this - is
           built. The generic Activate/Deactivate buttons in SystemInfoButtons are suppressed for this
           system so only JumpEngineMenu's labelled row appears, the same exclusion powerCapacitor and
           GraviticAugmenter already carry. */

        /* ⭐⭐ WALKERS_OF_SIGMA_PLAN.md §3.12 (Stage 13) - THE UNIT THIS ENGINE BELONGS TO, which is NOT
           always this.ship.

           SystemFactory builds a hull's systems with `new window[name](args, ship)` but a FIGHTER's systems
           with `new window[name](args, fighter)` - so on a Mapmaker the engine's `this.ship` is the CRAFT,
           an object with a per-flight autoid for an id and no position, no team and no vortex. Every method
           below asks about the flight: which vortex it holds (matched on the flight's ship id), where it is,
           whether it is mine. Ask the craft and they all silently answer "no".

           The join is `flightid`, which Fighter::stripForJson has always published. Falls back to this.ship
           for every ship-mounted engine in the game, so their behaviour is unchanged. */
        getOwningUnit() { // this.ship may be a fighter CRAFT here (SystemHost)
        	let host = this.ship as SystemHost;
        	if (host && host.fighter && host.flightid !== undefined && host.flightid !== null && window.gamedata) {
        		/* ⚠️ gamedata.getShip - THE CLIENT HAS NO getShipById (that is the SERVER's name). This used to
        		   ask for getShipById behind a typeof guard, so on every real client it silently fell back to the
        		   CRAFT, and every flight rule keyed off the owning unit answered "no" - which is why boosting one
        		   Mapmaker drive never boosted the others (user report 2026-09-11, game 4347). */
        		let lookup = (typeof window.gamedata.getShip === 'function') ? window.gamedata.getShip
        			: ((typeof window.gamedata.getShipById === 'function') ? window.gamedata.getShipById : null);
        		if (lookup) return (lookup.call(window.gamedata, host.flightid) || host) as Ship; // TYPE-ODDITY: the craft itself when the flight is not found
        	}
        	return host as Ship; // TYPE-ODDITY: a craft whose flight lookup failed (lobby, no gamedata) comes back as itself
        }

        /* The open vortex this ship is holding, or null. Also the source of the target hex.

           ⭐ STAGE H5 - AN ENTRANCE, OR THE SHIP'S OWN BLUE EXIT ONCE IT HAS COME OUT THROUGH IT. From its
           arrival turn a ship holds its exit exactly as it would an entrance, so every reader of this - the
           Maintain toggle (canMaintainVortex / declareVortexMaintain), its carry-forward
           (continueVortexMaintain), the icon counter's fallback and SystemInfoButtons' "holding a vortex, no
           fire-order buttons" - is right for it unchanged. The exit half is asked SECOND and separately:
           getVortexHeldBy stays entrance-only by design (see shipManager.movement.isJumpVortex).
           Guarded, because harnesses drive this file against a stubbed shipManager.movement. */
        getHeldVortex() {
        	let unit = this.getOwningUnit();
        	let entrance = window.shipManager.movement.getVortexHeldBy(unit);
        	if (entrance) return entrance;
        	if (typeof window.shipManager.movement.getMaintainableExitHeldBy !== 'function') return null;
        	return window.shipManager.movement.getMaintainableExitHeldBy(unit);
        }

        /* STAGE 6 - WHAT THE SYSTEM ICON SHOWS, when it should show something other than the ordinary
           load counter. Returns "N/4" - turns this jump point has been OPEN, out of the four it can ever
           have - while one stands, and null the rest of the time so SystemIcon.getText falls through to
           the normal "charge/recharge time" display.

           The two are genuinely different things and Stage 5 conflated them: it sent the vortex age in
           turnsloaded, which made the engine's real loading state unreadable. turnsloaded now means what
           it means on every other weapon (JumpEngine::getVortexRechargeLoad), and this is the counter.

           vortexTurnsOpen / vortexMaxTurns are sent by JumpEngine::stripForJson only while a jump point
           stands, so their mere presence is the test. The fallback derives the same number from the vortex
           UNIT - spawned == openTurn + 1, so age == turn - spawned + 1 - which covers a payload written
           before this change (an in-flight game mid-deploy) and a lobby object with no live state at all.

           ⚠️ It must come BEFORE getText's "has a firing order" branch. A maintaining engine holds a
           mode-7 order all turn, and that branch has nothing to say about a weapon that cannot change
           shots and was not a called shot - so the icon drew EMPTY. */
        getVortexIconLoad() {
        	/* JumpEngine::MAX_VORTEX_TURNS is the fallback, not the rule: stripForJson sends the real
        	   denominator, which on a FIXED JUMP GATE is the PROGRAMMED HOLD (1-4 turns, chosen when the
        	   gate was signalled) rather than the four turns a ship's vortex may be maintained to
        	   (JUMP_GATES_PLAN.md Stage 4). So a gate signalled for two turns reads 1/2 then 2/2 and closes,
        	   which is what the player asked for.

        	   ⭐ AND ON A FIGHTER FLIGHT IT IS 1 (WALKERS §3.12, Stage 13, user ruling 2026-09-10): a flight
        	   has no Maintain, so its jump point is open for exactly one turn and the icon reads "1/1". The
        	   server sends that denominator too; this only decides what the FALLBACK below counts out of. */
        	/* ⭐⭐ STAGE H3 / R5 - AND A CAPACITOR-FED (VORLON) DRIVE HAS NO DENOMINATOR AT ALL. Its jump
        	   point stands for as long as the upkeep is paid, so there is no number to count out of:
        	   stripForJson sends no vortexMaxTurns for one and the counter reads "3" rather than "3/4",
        	   which would have claimed the doorway was about to close every turn from the fourth onwards.
        	   ⚠️ Tested BEFORE the fallback below, which would otherwise clamp the derived age to 4. */
        	let openEnded = this.chargesVortexUpkeep() && (this.vortexMaxTurns === undefined || this.vortexMaxTurns === null);
        	let max = this.vortexMaxTurns || (this.isFlightMounted() ? 1 : 4);

        	if (this.vortexTurnsOpen !== undefined && this.vortexTurnsOpen !== null) {
        		return openEnded ? String(this.vortexTurnsOpen) : this.vortexTurnsOpen + "/" + max;
        	}

        	let vortex = this.getHeldVortex();
        	if (!vortex || vortex.spawned === undefined || vortex.spawned === -1) return null;

        	let age = window.gamedata.turn - vortex.spawned + 1;
        	if (age < 0) return null;

        	if (openEnded) return String(age);

        	return Math.min(age, max) + "/" + max;
        }

        /* ⭐ Stage 13 - IS THIS ENGINE MOUNTED ON A FIGHTER CRAFT? The client mirror of
           JumpEngine::isFlightMounted(), and it asks the DIRECT fact - SystemFactory hands a fighter's
           systems the CRAFT as their `ship` - rather than going through getOwningUnit(), so it cannot be
           wrong even when the flight lookup finds nothing (the lobby, a mid-poll payload). */
        isFlightMounted() { // this.ship may be a fighter CRAFT here (SystemHost)
        	return Boolean(this.ship && (this.ship as SystemHost).fighter);
        }

        /* ⭐⭐ HYPERSPACE_IMPROVEMENTS_PLAN.md §4 (Stage H3) - IS THIS A CAPACITOR-FED (VORLON) JUMP DRIVE?
           Mirror of JumpEngine::chargesVortexUpkeep(), and it reads the SERVER'S answer rather than
           re-deriving one: `vortexUpkeep` is published by JumpEngine::stripForJson only on a drive the
           server will actually charge (marked, non-zero powerReq, and a Power Capacitor on the hull to pay
           from), so the two ends cannot disagree about which drives the rule applies to.

           ⚠️ ABSENT ON EVERY OTHER JUMP ENGINE IN THE GAME, and on this one in the LOBBY - the flag rides
           the in-game payload, not the static blueprint (a public property would have cost 776 of them).
           Everything keyed off it therefore falls back to the ordinary B5 behaviour by construction, which
           is what a lobby object and a pre-H3 payload both need. */
        override chargesVortexUpkeep() {
        	return Boolean(this.vortexUpkeep);
        }

        /* What one turn of holding the jump point costs: the drive's own powerReq, sent alongside the flag
           so the number lives in one place (JumpEngine::getVortexUpkeepCost). 0 when nothing is charged, so
           a caller can subtract it unconditionally. */
        getVortexUpkeepCost() {
        	if (!this.chargesVortexUpkeep()) return 0;
        	return parseInt(this.vortexUpkeepCost, 10) || (this.powerReq || 0);
        }

        /* ⭐ IS THIS DRIVE BEING USED ON A JUMP POINT THIS TURN? An OPENING declaration (firing modes 1-6,
           the six vortex facings), a MAINTAIN one (mode 7) - both 'jumppoint' - or (⭐ Stage H5) a blue EXIT
           declaration from hyperspace, 'jumpexit'. All three are the drive in use.

           ⭐⭐ THE EXIT IS CHARGED NOW (user ruling 2026-09-19, reversing H3): opening a jump point is using
           the drive whichever way the doorway faces, so a Vorlon forming its exit from hyperspace pays powerReq
           exactly as it would opening an entrance. The server takes it in getVortexClosureReason's exit branch
           on the forming turn. Maintaining the exit once the ship is on the board is an ordinary mode-7
           'jumppoint' order and was always counted.

           ⚠️ THE DAMAGECLASS IS STILL THE TEST, NOT THE MODE: any other order type on this system (an
           abduction carries 'abduction', a gate claim 'gateexit' on a gate's engine) stays excluded for free. */
        isUsingVortexThisTurn() {
        	for (const fire of valuesOf(this.fireOrders)) {
        		if (fire.turn != window.gamedata.turn) continue;
        		let damageclass = String(fire.damageclass).toLowerCase();
        		if (damageclass !== 'jumppoint' && damageclass !== 'jumpexit') continue;
        		return true;
        	}

        	return false;
        }

        /* ⭐⭐ WHAT THE JUMP DRIVE TAKES OFF THE REACTOR BALANCE THIS TURN - a RESERVATION, not a payment.
           Read by shipManager.power.getReactorPower, which is the whole balance and what the Initial Orders
           commit gate reads (getCapacitorShipsNegativePower), so a Vorlon that has allocated its capacitor
           away is asked to power something down before it may commit. Same shape and same site as the EDJD's
           getAbductionPowerDraw.

           ⭐ IT IS A PER-USE COST AND THE ONLY ONE THIS DRIVE HAS (user ruling 2026-09-18): powerReq on a
           turn the drive OPENS or MAINTAINS a jump point, and 0 on every other turn - an idle Vorlon drive
           costs its ship nothing at all. getReactorPower gives back the standing draw fixedPower would
           otherwise have taken; see the note at that site, which is the other half of this.

           ⚠️⚠️ THE SERVER IS WHAT ACTUALLY SPENDS IT, at the end of the turn, in
           JumpEngine::payVortexUpkeep. This figure must therefore be ADDED BACK into the power the capacitor
           stores - see PowerCapacitor.doIndividualNotesTransfer - or the same power is charged twice: once
           here, by shrinking the stored figure the front end posts, and again there. The reservation
           constrains the ALLOCATION; the spend is the server's.

           ⚠️ A DECLARATION THE SERVER THEN REFUSES (an illegal hex) is reserved for and never spent, so the
           player keeps the power and is out by one turn's reservation. That is the safe direction, and the
           alternative - reserving nothing until the doorway exists - would let them allocate away the very
           power the opening needs. */
        override getVortexUpkeepDraw() {
        	if (!this.chargesVortexUpkeep()) return 0;
        	if (!this.isUsingVortexThisTurn()) return 0;
        	return this.getVortexUpkeepCost();
        }

        /* ⭐ AN ANCIENT SPECIAL JUMP DRIVE (user ruling 2026-09-11) - mirror of JumpEngine::isAncientJump().
           A legacy drive (no jump point; it jumps by the Initial Orders "Jump to Hyperspace" boost) whose
           ship may NOT fire on the turn it jumps and which no Vortex Disruptor can touch. Shadows, Kirishiac,
           Mindriders, Torvalus, Triad, Thirdspace and the Walkers carry one.
           `ancientJump` / `walkerJump` ride the in-game payload (JumpEngine::stripForJson), sent only when
           set, so both are absent - falsy - on every other engine in the game. */
        isAncientJump() {
        	return Boolean(this.ancientJump);
        }

        /* WALKERS_OF_SIGMA_PLAN.md §3.17 - an Ancient drive whose ship MAY fire on its jump turn and which
           has no chance of failure. Mirror of JumpEngine::isWalkerJump(). */
        isWalkerJump() {
        	return Boolean(this.walkerJump);
        }

        //Mirror of JumpEngine::forbidsFireWhileJumping(): "except as noted, the ship may not fire weapons
        //while jumping" - and the Walkers are the note.
        forbidsFireWhileJumping() {
        	return this.isAncientJump() && !this.isWalkerJump();
        }

        /* ⭐ SETTING "JUMP TO HYPERSPACE" ON AN ANCIENT DRIVE WITHDRAWS THIS TURN'S FIRE ORDERS - a ship
           jumping out may not fire (Firing::withdrawFireFromJumpingUnits is the server's rule). Called by
           shipManager.power.clickPlus straight after the boost is written, which is the choke point every
           boost path goes through. Same one-click shape as Maintain's doActivate: the rule is all or
           nothing, so withdraw the orders rather than make the player find each one - and after this,
           weaponManager.selectWeapon refuses a new one (shipManager.movement.isJumpFireForbidden).
           The drive itself holds no orders (a legacy engine is autoFireOnly), and on a flight
           getOwningUnit is the flight, whose weapons are one level down on the craft. */
        override onBoostIncrease() {
        	/* §3.18 (Stage 20) - a Walker drive's boost IS its jump, and it cannot pour the same power into an
        	   abduction as well: setting the jump withdraws this turn's abduction, the way Maintain withdraws a
        	   shot. The server ignores a jumping unit's abduction anyway (EdjdAbduction::isDriveWorking), and
        	   canSelectForAbduction refuses a new one while the boost stands. (Stage H4: a charging boost too -
        	   canSelectForAbduction refuses on ANY boost, so the drive does one thing a turn either way.) */
        	if (this.getAbductionOrder()) this.removeAbductionOrder();

        	/* ⭐⭐ STAGE H4 - EXTRA CHARGING IS NOT A JUMP, AND THIS IS WHERE THAT MATTERS MOST. Everything
        	   below is the jump's: withdraw every fire order on the unit and mirror the boost across a flight.
        	   Run it for a charge boost and a Vorlon that speeds its recharge silently loses every shot it had
        	   declared. (A flight never charges - chargeBoostMax is never sent for one - so nothing to mirror.) */
        	if (!this.isJumpBoost()) return;

        	this.mirrorFlightBoost(true);

        	if (!this.forbidsFireWhileJumping()) return;

        	let unit = this.getOwningUnit();
        	if (!unit || !unit.systems) return;

        	let weapons: ShipSystem[] = [];
        	for (const system of valuesOf(unit.systems)) {
        		if (!system) continue;
        		if (unit.flight) {
        			for (const craftSystem of valuesOf(system.systems)) weapons.push(craftSystem); // a flight's craft
        		} else {
        			weapons.push(system);
        		}
        	}

        	for (const system of weapons) {
        		if (!system || !system.weapon || system.name === 'jumpEngine') continue;
        		let weapon = system as Weapon; // its weapon flag is set
        		if (weapon.isRammingAttack) continue; //a collision, not firing - the server leaves rams alone too
        		if (!legacyBareGlobal('weaponManager').hasFiringOrder(unit, weapon)) continue;
        		legacyBareGlobal('weaponManager').removeFiringOrder(unit, weapon);
        	}
        }

        override onBoostDecrease() {
        	this.mirrorFlightBoost(false);
        }

        /* ⭐ A MAPMAKER FLIGHT JUMPS AS ONE, SO ITS DRIVES SHOW THE JUMP AS ONE (user report 2026-09-11,
           game 4347: boosting one probe's drive left the others reading unboosted). Same shape as the Stiletto
           Shading Field's doActivate - set one and they all go. The server needs none of it
           (JumpEngine::getUnitJumpingEngine takes the whole flight off ANY boosted craft); this is so every
           probe's icon and power row agree, and so "No" on any probe cancels the jump for the whole flight.
           One real row per engine, written in the shape shipManager.power.setBoost writes, so each travels to
           the server with the ordinary power submit. A hull-mounted engine has no siblings: no-op. */
        mirrorFlightBoost(boosted: boolean) {
        	let flight = this.getOwningUnit();
        	let siblings = this.getFlightSiblingEngines();
        	if (!siblings.length) return;

        	for (const sibling of siblings) {
        		if (!Array.isArray(sibling.power)) sibling.power = [];

        		if (boosted) {
        			if (!window.shipManager.power.getBoost(sibling)) {
        				sibling.power.push({ id: null, shipid: flight.id, systemid: sibling.id, type: 2, turn: window.gamedata.turn, amount: 1 });
        			}
        		} else {
        			while (window.shipManager.power.getBoost(sibling) > 0) window.shipManager.power.unsetBoost(flight, sibling);
        		}
        		if (typeof sibling.initializationUpdate === 'function') sibling.initializationUpdate(); //the "JUMP" read-out
        	}

        	if (typeof window.webglScene !== 'undefined' && legacyBareGlobal('webglScene').customEvent) {
        		legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: flight, system: this });
        	}
        }

        //The OTHER jump engines of this engine's fighter flight, skipping destroyed craft - or [] on a hull.
        getFlightSiblingEngines() {
        	if (!this.isFlightMounted()) return [];
        	let flight = this.getOwningUnit();
        	if (!flight || !flight.flight || !flight.systems) return [];

        	let siblings: ShipSystem[] = [];
        	for (const craft of valuesOf(flight.systems)) {
        		if (!craft || !craft.systems) continue;
        		if (window.shipManager.systems.isDestroyed(flight, craft)) continue;
        		for (const system of valuesOf(craft.systems)) {
        			if (system && system !== this && system.name === 'jumpEngine') siblings.push(system);
        		}
        	}
        	return siblings;
        }

        /* ===== WALKERS_OF_SIGMA_PLAN.md §3.18 (Stage 20) - THE EXTRA-DIMENSIONAL JUMP DRIVE ==============

           An EDJD (Wanderer, Traveler, Waymarker, Guideship) is selected in Initial Orders and clicked onto an
           ENEMY unit to declare an abduction: a type-'ballistic' order, damageclass 'abduction', whose firing
           mode is the POWER LEVEL. Every other Walker hull drive may add half a power-turn for double power but
           cannot begin one. Everything that decides whether a turn COUNTS - the target's end-of-movement field,
           the OEW/DEW contest, the consecutive chain, the locked cost - is the server's (EdjdAbduction), at the
           end of the Firing phase; nothing here predicts it. What the client owns is the order, its power
           cost on the reactor balance, and the read-outs of gamedata.abductions. */

        //Mirror of JumpEngine::isExtraDimensional().
        isExtraDimensional() {
        	return Boolean(this.extraDimensional);
        }

        //Mirror of JumpEngine::canJoinAbduction(): any Walker drive on a hull, never a Mapmaker probe's.
        canJoinAbduction() {
        	return this.isWalkerJump() && !this.isFlightMounted();
        }

        //This turn's abduction order on this drive, or null.
        override getAbductionOrder() {
        	for (const fire of valuesOf(this.fireOrders)) {
        		if (!fire || fire.turn != window.gamedata.turn) continue;
        		if (fire.damageclass === 'abduction') return fire;
        	}
        	return null;
        }

        override removeAbductionOrder() {
        	for (let i = this.fireOrders.length - 1; i >= 0; i--) {
        		let fire = this.fireOrders[i];
        		if (fire && fire.turn == window.gamedata.turn && fire.damageclass === 'abduction') this.fireOrders.splice(i, 1);
        	}
        }

        /* The power level the order applies: an EDJD's firing mode, clamped to the ceiling the server sent;
           a supporting drive's is always 2 ("double power"), the only level Firing accepts on one. */
        getAbductionPowerLevel(order: FireOrder) {
        	order = order || this.getAbductionOrder();
        	if (!order) return 0;
        	if (!this.isExtraDimensional()) return 2;
        	let max = this.abductionMaxPower || 1;
        	return Math.max(1, Math.min(max, parseInt(order.firingMode, 10) || 1));
        }

        /* What the order is worth, in HALF power-turns - the server's own unit (JumpEngine::getAbductionHalves),
           so a supporting drive's half is an integer here too. */
        getAbductionHalves(order: FireOrder) {
        	order = order || this.getAbductionOrder();
        	if (!order || !this.isAbductionPowered(order)) return 0;
        	return this.isExtraDimensional() ? 2 * this.getAbductionPowerLevel(order) : 1;
        }

        /* ⭐ D64 (user ruling 2026-09-13) - DOES THIS ORDER APPLY POWER, OR ONLY TAKE HOLD? Power-turns start the
           turn AFTER an EDJD's targeting succeeded, so an order at a unit with no standing chain (as of last turn,
           gamedata.abductions) is a TARGETING order: no power level, no reactor cost, no power-turns. The server
           decides the same thing at resolution (EdjdAbduction::resolveTarget's $continuing) - and can go one way
           the client cannot see coming: if last turn's anchors all fail now while another EDJD qualifies, the
           chain RESTARTS and that turn's power is lost. */
        isAbductionPowered(order: FireOrder) {
        	order = order || this.getAbductionOrder();
        	return Boolean(order && JumpEngine.getAbductionChain(order.targetid));
        }

        /* ⭐ WHAT THE ABDUCTION COSTS THE REACTOR THIS TURN: "applying normal jump engine power (over the
           standard norm) for an entire turn" is one power-turn, so each level is the drive's powerReq AGAIN.
           Read by shipManager.power.getReactorPower, which is the whole balance and what the Initial Orders
           commit gate reads - so a Walker that cannot pay is asked to power something down before it may
           commit. ⚠️ CLIENT-COMPUTED AND ADVISORY, exactly as D46 rules for the docked grant: the server has no
           power balance to check against. */
        override getAbductionPowerDraw() {
        	let order = this.getAbductionOrder();
        	if (!order || !this.isAbductionPowered(order)) return 0;   //D64: a targeting turn costs nothing
        	return this.getAbductionPowerLevel(order) * (this.powerReq || 0);
        }

        /* May this drive be SELECTED to declare an abduction right now? A legacy drive is autoFireOnly, and
           neither weaponManager.selectWeapon nor SystemIcon.clickSystem would ever select one in Initial Orders
           (it is not ballistic either) - both ask this instead of relaxing those flags for every legacy drive.
           ⚠️ A drive set to Jump to Hyperspace is refused: its boost is the jump. */
        override canSelectForAbduction(ship: Ship) {
        	if (typeof window.gamedata === 'undefined' || window.gamedata.gamephase !== 1) return false;
        	if (!this.canJoinAbduction()) return false;
        	let unit = this.getOwningUnit() || ship;
        	if (!unit || !window.gamedata.isMyShip(unit)) return false;
        	if (window.shipManager.isDestroyed(unit)) return false;
        	if (window.shipManager.systems.isDestroyed(unit, this)) return false;
        	if (window.shipManager.power.isOffline(unit, this)) return false;
        	if (window.shipManager.power.getBoost(this) > 0) return false;
        	if (typeof window.shipManager.isDockingRider === 'function' && window.shipManager.isDockingRider(unit)) return false;
        	if (window.shipManager.getTurnDeployed(unit) > window.gamedata.turn) return false;
        	//D63: a drive recharging after an abduction may still be selected to CONTINUE the one it fed last turn.
        	return legacyBareGlobal('weaponManager').isLoaded(this) || this.getContinuableAbductionTargetId() !== null;
        }

        /* Mirror of JumpEngine::isContinuingAbduction, as the id of the unit this drive may keep abducting
           without a charge, or null: it delivered power to that unit LAST turn and the chain still stands.
           (turnsloaded already carries the abduction cooldown - JumpEngine::getAbductionRechargeLoad.) */
        getContinuableAbductionTargetId() {
        	let hold = this.abductionLastHold;
        	if (!hold || typeof window.gamedata === 'undefined' || parseInt(hold.turn, 10) !== window.gamedata.turn - 1) return null;
        	if (!JumpEngine.getAbductionChain(hold.targetid)) return null;
        	return parseInt(hold.targetid, 10);
        }

        /* ⭐ THE DECLARATION, reached through weaponManager.targetShip's hasSpecialTargeting divert once the
           generic arc/range/fire-control screens have passed (all trivially true for this system). Refuses what
           Firing::getVortexDeclarationBlock's abduction branch refuses, with a reason, and REPLACES any
           abduction this drive already declared this turn - one per unit, and re-clicking another enemy is how
           a player changes their mind. A new EDJD order starts at power level 1; the level is then set in the
           drive's own menu (JumpEngineMenu). A called shot is not a thing: the whole unit is taken. */
        override doSpecialTargeting(shooter: Ship, target: Ship, system: ShipSystem) {
        	if (!this.canSelectForAbduction(shooter)) return false;

        	if (!target || window.gamedata.isMyorMyTeamShip(target)) {
        		confirm.error("Only an <b>enemy</b> unit can be abducted by an Extra-Dimensional Jump Drive.");
        		return false;
        	}
        	//An EDJD cannot target fighter flights (user ruling 2026-09-13) - EdjdAbduction::getDeclarationBlock agrees.
        	if (target.flight) {
        		confirm.error("A fighter flight cannot be abducted.");
        		return false;
        	}
        	/* ⭐ §3.18b (user ruling 2026-09-20) - TERRAIN CAN BE ABDUCTED, and the blanket "Terrain cannot be
        	   abducted" that stood here is gone. An asteroid, a moon, a fixed jump gate and a shipyard are all
        	   objects the drive can take hold of; terrain belongs to nobody, so the friendly refusal above lets
        	   it straight through (gamedata.isMyorMyTeamShip is false for every terrain unit outside deployment)
        	   and the server agrees by exempting terrain from its own team test. What is still refused is a unit
        	   that is not an object at all - a jump point - and anything untargetable. */
        	if (!JumpEngine.isAbductableTarget(target)) {
        		confirm.error(window.shipManager.movement.isAnyJumpVortex(target)
        			? "A <b>jump point</b> cannot be abducted - there is nothing standing there to take hold of."
        			: "This unit cannot be abducted.");
        		return false;
        	}
        	//D64: a supporting drive only joins an abduction an EDJD has already taken hold of (EdjdAbduction::isHeldByTeam).
        	if (!this.isExtraDimensional() && !JumpEngine.getAbductionChain(target.id)) {
        		confirm.error("This jump drive can only contribute when an <b>Extra-Dimensional Jump Drive</b> has already begun an abduction.");
        		return false;
        	}
        	//D63: recharging, it may only keep going against the unit it fed last turn.
        	if (!legacyBareGlobal('weaponManager').isLoaded(this) && this.getContinuableAbductionTargetId() !== parseInt(target.id, 10)) {
        		let held = window.gamedata.getShip(this.getContinuableAbductionTargetId());
        		confirm.error("This jump drive is recharging (" + this.turnsloaded + "/" + this.loadingtime + ")"
        			+ (held ? " and may only continue its abduction of " + held.name + "." : "."));
        		return false;
        	}

        	let unit = this.getOwningUnit() || shooter;

        	//One abduction per unit: a second Walker drive on the same hull cannot declare beside this one.
        	for (const other of valuesOf(unit.systems)) {
        		if (!other || other === this || other.name !== 'jumpEngine' || typeof other.getAbductionOrder !== 'function') continue;
        		if (other.getAbductionOrder()) {
        			confirm.error(unit.name + " is already declaring an abduction this turn.");
        			return false;
        		}
        	}

        	let level = this.isExtraDimensional() ? 1 : 2;
        	let previous = this.getAbductionOrder();
        	if (previous && previous.targetid === target.id) level = this.getAbductionPowerLevel(previous);
        	this.removeAbductionOrder();

        	this.pushAbductionOrder(unit, target, level);
        	return true;
        }

        //The abduction order itself - shared by a player's click (doSpecialTargeting) and continueAbduction.
        pushAbductionOrder(unit: Any, target: Ship, level: Any) {
        	this.fireOrders.push({
        		id: unit.id + "_" + this.id + "_" + (this.fireOrders.length + 1),
        		type: 'ballistic',
        		shooterid: unit.id,
        		targetid: target.id,
        		weaponid: this.id,
        		calledid: -1,
        		turn: window.gamedata.turn,
        		firingMode: level,
        		shots: 1,
        		x: "null",
        		y: "null",
        		damageclass: 'abduction',
        		chance: 100
        	} as unknown as FireOrder); // TYPE-ODDITY: a client-built order lacks the server-only result fields
        }

        /* ⭐ AN ABDUCTION THAT TOOK HOLD KEEPS GOING (user request 2026-09-13, play test 4352) - "the player
           shouldn't have to manually retarget every turn". At the start of Initial Orders the drive re-declares
           last turn's order, same target and power level, when ALL of these hold:
             - its latest note delivered power LAST turn (abductionLastHold, JumpEngine::getLatestAbductionHold) -
               a no-hold or cancelled turn writes 0 halves and publishes nothing, so a lapsed chain stays lapsed;
             - the chain is still published (JumpEngine.getAbductionChain) - not completed, target still on board;
             - the drive may still declare (canSelectForAbduction): the owner's, powered, intact, not set to jump
               (it is NOT charged - D63's cooldown counts from last turn - and continuing is its exemption). That is "until deactivated/destroyed" - and it runs AFTER repeatLastTurnPower, so a drive
               left offline last turn reads offline here;
             - it has no order yet this turn, and no other drive on the unit has one.
           An ordinary client-side declaration from then on: CANCEL withdraws it, the level can be changed, and the
           commit gate prices it. ⚠️ A page reload during Initial Orders re-seeds it - nothing server-side records
           a cancel until the commit. */
        override continueAbduction() {
        	let hold = this.abductionLastHold;
        	if (!hold || parseInt(hold.turn, 10) !== window.gamedata.turn - 1) return false;
        	if (this.getAbductionOrder()) return false;

        	let unit = this.getOwningUnit();
        	if (!unit || !this.canSelectForAbduction(unit)) return false;
        	if (!JumpEngine.getAbductionChain(hold.targetid)) return false;

        	let target = window.gamedata.getShip(hold.targetid);
        	if (!target || window.shipManager.isDestroyed(target) || target.flight || window.gamedata.isMyorMyTeamShip(target)) return false;

        	for (const other of valuesOf(unit.systems)) {
        		if (!other || other === this || typeof other.getAbductionOrder !== 'function') continue;
        		if (other.getAbductionOrder()) return false;
        	}

        	let level = this.isExtraDimensional() ? Math.max(1, Math.min(this.abductionMaxPower || 1, parseInt(hold.level, 10) || 1)) : 2;
        	this.pushAbductionOrder(unit, target, level);
        	return true;
        }

        /* ⭐ A MAINTAINED JUMP POINT STAYS MAINTAINED (user request 2026-09-18, play test 4348) - "if a player
           decided to maintain a Jump Point with their Jump Engine, then the Jump Engine should continue to
           maintain this automatically when Initial Orders load the following turn(s) until they decide to
           manually toggle it off". Same shape and same call site as continueAbduction above.

           ⭐ LAST TURN'S ORDER IS NOT AVAILABLE, AND IS NOT NEEDED. Only the current turn's fire orders reach a
           system (DBManager::getFireOrdersForShips loads one turn), so "was Maintain declared last turn" cannot
           be read off the mode-7 order. It is DERIVED instead, and exactly: a jump point still open now that was
           not opened last turn survived last turn ONLY because it was maintained - on any turn after its opening
           turn, an undeclared jump point closes at the end of it (JumpEngine::getVortexClosureReason). In client
           terms `spawned` is openTurn + 1, so "not opened last turn" is gamedata.turn > vortex.spawned.

           ⚠️ SO THE FIRST MAINTAIN IS ALWAYS THE PLAYER'S. On the first turn a jump point is open (turn ==
           spawned) nothing has been maintained yet and nothing is re-declared - opening a jump point is not a
           decision to hold it.

           Everything else is canActivate's, which is why it is asked rather than restated: the owner's unit,
           intact, the drive powered and in range, and NOT on an ordinary drive's four-turn cap turn (there
           maintaining changes nothing - a capacitor-fed Vorlon drive has no cap and is offered indefinitely).
           It runs AFTER repeatLastTurnPower, so a drive left offline last turn reads offline here and stops.

           An ordinary client-side declaration from then on: OFF withdraws it and the commit gate prices it (a
           Vorlon whose capacitor cannot cover the upkeep is named at the commit and turns it off or powers
           down). On an ordinary ship declareVortexMaintain also takes the ship dark again, which repeatLastTurnPower
           has mostly done already. ⚠️ A page reload during Initial Orders re-seeds it - nothing server-side
           records the OFF until the commit, exactly as for continueAbduction. */
        override continueVortexMaintain() {
        	if (this.isMaintainingVortex()) return false;

        	let vortex = this.getHeldVortex();
        	if (!vortex || vortex.spawned === undefined || vortex.spawned === null || vortex.spawned === -1) return false;
        	if (!(window.gamedata.turn > parseInt(vortex.spawned, 10))) return false;   //first open turn - the player's call

        	return this.declareVortexMaintain() !== null;
        }

        /* ⭐ A DECLARED ABDUCTION IS "SPENT & LOCKED" OUTSIDE INITIAL ORDERS - the Gravitic Augmenter's hook, and
           the exact state: committed, resolved at the end of Firing, not editable now. It is what keeps the
           generic remove button off the drive in the Firing phase (weaponManager.hasFiringOrder counts a
           non-ballistic weapon's order there, and a client-side splice would not un-write the stored row), and
           what dims the icon to a tick instead of the orange of a shot being fired. getAbductionOrder FIRST,
           so a lobby object - no orders at all - never reads the game phase. */
        override isSpentLocked() {
        	return Boolean(this.getAbductionOrder()) && window.gamedata.gamephase !== 1;
        }

        /* Set the power level of this turn's order (an EDJD only). Returns false when nothing changed. */
        setAbductionPowerLevel(level: number) {
        	let order = this.getAbductionOrder();
        	if (!order || !this.isExtraDimensional()) return false;
        	let max = this.abductionMaxPower || 1;
        	level = Math.max(1, Math.min(max, parseInt(level, 10) || 1));
        	if (parseInt(order.firingMode, 10) === level) return false;
        	order.firingMode = level;
        	return true;
        }

        //Does a Maintain declaration for THIS turn stand on this engine?
        override isMaintainingVortex() {
        	for (const fire of valuesOf(this.fireOrders)) {
        		if (fire.turn != window.gamedata.turn) continue;
        		if (parseInt(fire.firingMode, 10) !== 7) continue;   //JumpEngine::MAINTAIN_MODE
        		return true;
        	}

        	return false;
        }

        //Drop it again. Scoped to THIS turn's mode-7 order rather than going through
        //weaponManager.removeFiringOrder, which clears every order the weapon holds - on a jump engine
        //that would also take the opening declaration made earlier in the game.
        removeVortexMaintainOrder() {
        	for (let i = this.fireOrders.length - 1; i >= 0; i--) {
        		let fire = this.fireOrders[i] as FireOrder; // 0 <= i < length
        		if (fire.turn != window.gamedata.turn) continue;
        		if (parseInt(fire.firingMode, 10) !== 7) continue;
        		this.fireOrders.splice(i, 1);
        	}
        }

        /* Is Maintain a choice this ship can make at all this turn? Mirrors the server's own list in
           Firing::getVortexDeclarationBlock, plus one thing the server has no reason to test:

           ⭐ THE LAST TURN IS NOT OFFERED. A vortex is open for FOUR TURNS - the turn it was declared does
           not count - so it closes unconditionally at the end of openTurn + 4 (plan section 2.3,
           JumpEngine::MAX_VORTEX_TURNS). On that final turn declaring Maintain changes nothing at all, and
           a control that cannot do anything should not be shown. openTurn is not sent to the client, but
           `spawned` is, and spawned == openTurn + 1, so the cap turn is spawned + 3. A forming vortex is
           not offered either, and that falls out for free: getVortexInHex skips a unit whose spawned turn
           is still ahead of the turn being viewed. */
        override canMaintainVortex() {
        	if (window.gamedata.gamephase !== 1) return false;
        	/* ⭐ AND THIS IS ALSO WHAT KEEPS MAINTAIN OFF A FIXED JUMP GATE (JUMP_GATES_PLAN.md section 2.3).
        	   A gate has NO Maintain: the open duration is programmed once, when the gate is signalled, and
        	   cannot be changed afterwards. gamedata.isMyShip is false for terrain in every live phase and a
        	   gate IS terrain (JumpgateCapital sets shipSizeClass 5), so the menu is never offered on one -
        	   the rule holding by construction rather than by a branch. Recorded because the temptation on
        	   reading the gate feature is to "let the owner keep their gate open", which is the opposite of
        	   the ruling. The server refuses it independently: JumpEngine::getMaintainDeclaration returns
        	   null outright for a gate engine, so a tampered mode-7 order cannot get there either. */
        	//getOwningUnit, not this.ship - on a Mapmaker this.ship is the CRAFT (Stage 13).
        	let unit = this.getOwningUnit();

        	/* ⭐⭐ WALKERS §3.12 (Stage 13, user ruling 2026-09-10) - A FIGHTER FLIGHT HAS NO MAINTAIN:
        	   "as fighters, Mapmakers cannot hold a jump point open for more than 1 turn". So the control is
        	   not offered at all, which is also what stops every question below it being asked of a unit
        	   they do not fit - the all-systems-offline half of Maintain is a rule about a SHIP's power
        	   allocation and a flight has none. The server refuses it independently in
        	   JumpEngine::getMaintainDeclaration and at the wire in Firing::getVortexDeclarationBlock. */
        	if (this.isFlightMounted()) return false;

        	if (!window.gamedata.isMyShip(unit)) return false;
        	if (window.shipManager.isDestroyed(unit)) return false;
        	if (window.shipManager.systems.isDestroyed(unit, this)) return false;
        	if (window.shipManager.power.isOffline(unit, this)) return false;

        	let vortex = this.getHeldVortex();
        	if (!vortex) return false;

        	/* ⭐⭐ STAGE H3 / R5 - THE CAP TEST MUST NOT RUN ON A CAPACITOR-FED (VORLON) DRIVE. There is no
        	   four-turn cap on one, so "its last turn" never arrives - and without this guard the toggle
        	   would vanish on spawned+3 and the player would silently lose the control that keeps a jump
        	   point they are paying for open. This is the single highest-consequence line of H3's client
        	   half: everything else here would merely look wrong. */
        	/* The cap is the payload's vortexMaxTurns (4, or 5 while an Expert Jump Officer serves in this drive -
        	   OFFICERS_PLAN.md Stage 7; JumpEngine::getMaxVortexTurns), sent while the jump point stands; 4 without it. */
        	let cap = parseInt(this.vortexMaxTurns, 10) > 0 ? parseInt(this.vortexMaxTurns, 10) : 4;
        	if (!this.chargesVortexUpkeep() && window.gamedata.turn >= vortex.spawned + cap - 1) return false;   //its last turn - see above

        	//Out of range NOW is refused by the server's declaration test too. (Straying out of range
        	//LATER, during Movement, closes the vortex at end of turn - that one is not preventable here.)
        	let distance = window.shipManager.getShipPosition(unit).distanceTo(window.shipManager.getShipPosition(vortex));
        	if (distance > this.range) return false;

        	return true;
        }

        override canActivate() {
        	return this.canMaintainVortex() && !this.isMaintainingVortex();
        }

        override canDeactivate() {
        	return window.gamedata.gamephase === 1 && window.gamedata.isMyShip(this.getOwningUnit()) && this.isMaintainingVortex();
        }

        /* Turn Maintain ON: make the declaration, and take the ship dark in the same click.

           Shutting the systems down here rather than leaving it to the player is the point of the control -
           the rule is all-or-nothing and the penalty for missing one system is losing the jump point at the
           end of the turn, which is a long way from the mistake. shipManager.power.setOnline then refuses
           to bring any of them back while the declaration stands. */
        override doActivate() {
        	let hex = this.declareVortexMaintain();
        	if (!hex) return;

        	let ship = this.getOwningUnit();
        	legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: ship, system: this });
        	legacyBareGlobal('webglScene').customEvent('HexTargeted', { shooter: ship, hexagon: hex });   //draw the marker on the vortex hex
        }

        /* THE DECLARATION ITSELF - the order and the shutdown, and nothing that draws. Split out of doActivate
           (Stage H3 follow-up) so continueVortexMaintain can re-declare at the start of Initial Orders without
           firing UI events at a phase strategy that has not activated yet: the ballistic marker is rebuilt from
           the fire orders when it does (PhaseStrategy -> ballisticIconContainer.consumeGamedata).
           Returns the vortex hex on success, null when Maintain cannot be declared. */
        declareVortexMaintain() {
        	if (!this.canActivate()) return null;

        	let ship = this.getOwningUnit();
        	let vortex = this.getHeldVortex();
        	if (!vortex) return null;

        	let hex = window.shipManager.getShipPosition(vortex);

        	this.removeVortexMaintainOrder();
        	this.fireOrders.push({
        		id: ship.id + "_" + this.id + "_" + (this.fireOrders.length + 1),
        		type: 'ballistic',
        		shooterid: ship.id,
        		targetid: -1,
        		weaponid: this.id,
        		calledid: -1,
        		turn: window.gamedata.turn,
        		firingMode: 7,                                  //JumpEngine::MAINTAIN_MODE
        		shots: this.defaultShots,
        		x: hex.q,
        		y: hex.r,
        		damageclass: this.data["Weapon type"].toLowerCase()
        	} as unknown as FireOrder); // TYPE-ODDITY: a client-built order lacks the server-only result fields

        	/* ⭐⭐ STAGE H3 / R4 - A CAPACITOR-FED (VORLON) DRIVE SHUTS NOTHING DOWN. It pays an upkeep out
        	   of the Power Capacitor INSTEAD of taking the ship dark, so this loop must not run for one -
        	   getVortexMaintainBlockers answers with an empty list for it, which is what makes this a
        	   statement of the rule here rather than a second copy of it. The reservation the player has to
        	   cover is shown instead, by getVortexUpkeepDraw through the reactor balance. */
        	let blockers = window.shipManager.power.getVortexMaintainBlockers(ship);
        	for (let i in blockers) {
        		let system = blockers[i] as ShipSystem; // i < length

        		//A declared shot and a powered-down mount are incompatible, which is exactly why the
        		//ordinary Off button refuses a weapon that has one (canOffline tests hasFiringOrder). The
        		//player cannot fire this turn anyway, so withdraw the order rather than refuse the toggle.
        		legacyBareGlobal('weaponManager').removeFiringOrder(ship, system as Weapon); // any powered system: a non-weapon has no order to remove
        		window.shipManager.power.stopOverloading(ship, system);
        		if (window.shipManager.power.getBoost(system)) window.shipManager.power.unsetBoost(ship, system);

        		system.power.push({ id: null, shipid: ship.id, systemid: system.id, type: 1, turn: window.gamedata.turn, amount: 0 });
        	}

        	return hex;
        }

        /* Turn Maintain OFF: withdraw the declaration, then give the ship its power back.

           ⚠️ ORDER MATTERS - the declaration goes first, because setOnline's own lock reads it and would
           otherwise refuse every restore below.

           The restore is broad: everything non-exempt that is currently offline comes back on, so a system
           the player had ALREADY powered down by hand before turning Maintain on comes back too. Same
           broad-brush the Power Capacitor's Double Recharge uses, and for the same reason - remembering
           exactly which systems this toggle switched off would not survive the gamedata poll that rebuilds
           a ship's systems. It is visible on screen and one click to undo. */
        override doDeactivate() {
        	if (!this.canDeactivate()) return;

        	let ship = this.getOwningUnit();
        	this.removeVortexMaintainOrder();
        	this.releaseHeldExitManifest(ship);

        	/* ⭐⭐ STAGE H3 / R4 - AND NOTHING TO RESTORE ON A CAPACITOR-FED (VORLON) DRIVE, because
        	   doActivate shut nothing down. The restore below is deliberately BROAD (see the note above), so
        	   running it here would switch on every system the player had powered down by hand - turning
        	   Maintain off would silently undo their whole power plan. The declaration is withdrawn above,
        	   which is the entire job on one of these. */
        	if (this.chargesVortexUpkeep()) {
        		legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: ship, system: this });
        		return;
        	}

        	for (const system of valuesOf(ship.systems)) {
        		if (!system) continue;
        		if (window.shipManager.power.isVortexExemptSystem(system)) continue;
        		if (!(system.powerReq > 0)) continue;
        		if (window.shipManager.systems.isDestroyed(ship, system)) continue;
        		if (window.shipManager.power.isForcedOffline(ship, system)) continue;   //cooldown crit - not ours to lift
        		if (!window.shipManager.power.isOffline(ship, system)) continue;

        		window.shipManager.power.setOnline(ship, system, true); //skip the message: a bulk restore must not nag per system
        	}

        	legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: ship, system: this });
        }

        /* ⭐⭐ STAGE H5 - TURNING MAINTAIN OFF ON A HELD BLUE EXIT CANCELS THE WAVE BOOKED THROUGH IT.
           Both decisions are made in the same Initial Orders: hold the doorway open, and who comes through it
           next turn. A doorway let go closes at the end of this turn, so a berth on it can never be honoured -
           this un-books those riders and names them, which is FEEDBACK, not enforcement. The server is the
           authority (InitialOrdersGamePhase::collectHeldExitOpeners writes a berth as NULL unless the opener
           re-declared Maintain in the same commit); this only stops the player committing a manifest they
           would then watch vanish.
           An entrance has no riders, and a ship still in hyperspace has no Maintain to turn off, so this is a
           no-op everywhere but a held exit. Guarded on the module: harnesses and the lobby load this file
           without ReinforcementEntry. */
        releaseHeldExitManifest(ship: Ship) {
        	if (!ship || !window.ReinforcementEntry || typeof window.ReinforcementEntry.releaseManifest !== 'function') return;
        	if (typeof window.shipManager.movement.getMaintainableExitHeldBy !== 'function') return;
        	if (!window.shipManager.movement.getMaintainableExitHeldBy(ship)) return;

        	let released = window.ReinforcementEntry.releaseManifest(ship.id);
        	if (released.length === 0) return;

        	let names = released.map(function (unit) { return '<b>' + unit.name + '</b>'; }).join(', ');
        	confirm.warning(ship.name + "'s jump point will close at the end of this turn, so nothing can come "
        		+ "through it next turn. Taken off its manifest and left waiting in hyperspace: " + names + ".");
        }
    }
    legacyPrototype(JumpEngine, ['constructor', 'initializationUpdate', 'hasAdvancedCharging', 'getChargeBoostMax', 'isChargedForJump', 'isChargeBoost', 'isJumpBoost', 'getChargeBoostPowerDraw', 'getRepeatableBoost', 'hasMaxBoost', 'getOwningUnit', 'getHeldVortex', 'getVortexIconLoad', 'isFlightMounted', 'chargesVortexUpkeep', 'getVortexUpkeepCost', 'isUsingVortexThisTurn', 'getVortexUpkeepDraw', 'isAncientJump', 'isWalkerJump', 'forbidsFireWhileJumping', 'onBoostIncrease', 'onBoostDecrease', 'mirrorFlightBoost', 'getFlightSiblingEngines', 'isExtraDimensional', 'canJoinAbduction', 'getAbductionOrder', 'removeAbductionOrder', 'getAbductionPowerLevel', 'getAbductionHalves', 'isAbductionPowered', 'getAbductionPowerDraw', 'canSelectForAbduction', 'getContinuableAbductionTargetId', 'doSpecialTargeting', 'pushAbductionOrder', 'continueAbduction', 'continueVortexMaintain', 'isSpentLocked', 'setAbductionPowerLevel', 'isMaintainingVortex', 'removeVortexMaintainOrder', 'canMaintainVortex', 'canActivate', 'canDeactivate', 'doActivate', 'declareVortexMaintain', 'doDeactivate', 'releaseHeldExitManifest']);

    //Every own jump engine's continueVortexMaintain - InitialPhaseStrategy.activate, beside continueAbductions.
    JumpEngine.continueVortexMaintains = function () {
    	if (typeof window.gamedata === 'undefined' || window.gamedata.gamephase !== 1) return 0;
    	let count = 0;
    	for (const ship of Object.values(window.gamedata.ships || [])) {
    		if (!ship || ship.flight || !window.gamedata.isMyShip(ship)) continue;   //a flight has no Maintain (Stage 13)
    		for (const system of valuesOf(ship.systems)) {
    			if (system && typeof system.continueVortexMaintain === 'function' && system.continueVortexMaintain()) count++;
    		}
    	}
    	return count;
    };

    //Every own Walker drive's continueAbduction - InitialPhaseStrategy.activate, right after repeatLastTurnPower.
    JumpEngine.continueAbductions = function () {
    	if (typeof window.gamedata === 'undefined' || window.gamedata.gamephase !== 1) return 0;
    	let count = 0;
    	for (const ship of Object.values(window.gamedata.ships || [])) {
    		if (!ship || ship.flight || !window.gamedata.isMyShip(ship)) continue;
    		for (const system of valuesOf(ship.systems)) {
    			if (system && typeof system.continueAbduction === 'function' && system.continueAbduction()) count++;
    		}
    	}
    	return count;
    };

    /* ⭐⭐ §3.18b (user ruling 2026-09-20) - MAY THIS UNIT BE DRAGGED INTO HYPERSPACE AT ALL? The client
       mirror of EdjdAbduction::isAbductableTerrain and the two refusals that sit beside it in
       getDeclarationBlock, held in ONE place because three sites ask and they must not drift apart:
       doSpecialTargeting (the click), weaponManager.targetShip (whose blanket Huge-terrain refusal now has
       this one exception) and the targeting tooltip's line for the drive.

       ⚠️ NO TEAM TEST HERE. Terrain belongs to nobody - gamedata.isMyorMyTeamShip answers false for every
       terrain unit outside deployment, whoever bought it - and whether an ordinary unit is a legal target
       is the caller's question, not this one's. */
    JumpEngine.isAbductableTarget = function (target: Ship) {
    	if (!target) return false;
    	if (target.flight) return false;                                                    //D61
    	if (!window.shipManager.isTargetable(target)) return false;                                //the Energy Draining Mine's orb
    	if (window.shipManager.movement.isAnyJumpVortex(target)) return false;                     //a hole in space, not an object
    	return true;
    };

    /* The published chain against a unit, or null - {total (halves), cost, since}, from
       EdjdAbduction::publish via gamedata.abductions. Static in shape, so the tooltip and the menu share it. */
    JumpEngine.getAbductionChain = function (targetId: number) {
    	if (typeof window.gamedata === 'undefined' || !window.gamedata.abductions || !window.gamedata.abductions.chains) return null;
    	return window.gamedata.abductions.chains[targetId] || null;
    };

    //The published cost preview for a unit (hull and attached units only - see EdjdAbduction::publish), or null.
    JumpEngine.getAbductionCostPreview = function (targetId: number) {
    	if (typeof window.gamedata === 'undefined' || !window.gamedata.abductions || !window.gamedata.abductions.costs) return null;
    	let cost = window.gamedata.abductions.costs[targetId];
    	return (cost === undefined) ? null : cost;
    };

    //Halves as a display string: 5 -> "2.5", 4 -> "2".
    JumpEngine.formatAbductionHalves = function (halves: number | string) {
    	halves = parseInt(halves, 10) || 0;
    	return (halves % 2 === 0) ? String(halves / 2) : (Math.floor(halves / 2) + ".5");
    };

    class Structure extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Structure, ['constructor']);

    class StructureTechnical extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(StructureTechnical, ['constructor']);

    class KirishiacOrbital extends target.ShipSystem {
        declare activeEffective: boolean;
        declare outputDisplay: string | number;
        declare turnsDocked: number;
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        //active = latest ORDERED docking state (sent to the server).
        //activeEffective = state in EFFECT this turn - a firing-phase order only kicks in next turn.
        //Both come from the server via stripForJson. An ORDER is pending when the two differ.
        hasPendingDockingOrder() {
        	return Boolean(this.active) !== Boolean(this.activeEffective);
        }

        //deploy guard (client mirror of the server veto): the block's merged maxhealth includes this
        //orbital's docked boxes - if withdrawing them would leave the block with no remaining
        //structure, the server refuses the deploy order, so don't offer the button in the first place
        deployWouldBreachStructure() {
        	if (!this.activeEffective || !this.ship) return false; //no merge in effect while deployed
        	//the home block may differ from the display section (structureHomeLocation - Conqueror declutter)
        	let blockLoc = (this.structureHomeLocation !== undefined && this.structureHomeLocation !== null) ? this.structureHomeLocation : this.location;
        	let block = window.shipManager.systems.getStructureSystem(this.ship, blockLoc as number); // TYPE-ODDITY: structureHomeLocation may be a list (blueprints)
        	if (!block) block = window.shipManager.systems.getStructureSystem(this.ship, 0); //no section structure - block is PRIMARY
        	if (!block || window.shipManager.systems.isDestroyed(this.ship, block)) return false; //block already gone - nothing left to protect
        	let myBoxes = Math.max(0, this.maxhealth - window.damageManager.getDamage(this.ship, this)); //this orbital's contribution to the merged pool
        	let blockRemaining = block.maxhealth - window.damageManager.getDamage(this.ship, block);
        	return (blockRemaining - myBoxes) <= 0;
        }

        //tooltip Status line: Deployed / Docked (steady) or Docking / Deploying (order pending);
        //refreshed on every initializationUpdate and immediately on button clicks
        updateDockingStatus() {
        	if (!this.data) this.data = {};
        	if (this.activeEffective) {
        		if (this.hasPendingDockingOrder()) {
        			this.data["Status"] = "Deploying";
        		} else if (this.deployWouldBreachStructure()) {
        			this.data["Status"] = "Docked (cannot deploy - structure would collapse)";
        		} else {
        			this.data["Status"] = "Docked";
        		}
        	} else {
        		this.data["Status"] = this.hasPendingDockingOrder() ? "Docking" : "Deployed";
        	}
        }

        override initializationUpdate() {
        	if (this.activeEffective) {
        		//the [n/5] regeneration counter is only meaningful while actually regenerating
        		//(the OrbitalRepairing marker is only created when there was damage to repair)
        		let regenerating = window.shipManager.criticals.hasCritical(this, "OrbitalRepairing");
        		this.outputDisplay = regenerating ? "[" + Math.min(this.turnsDocked-1, 4) + "/5]" : "-";
        	} else {
        		this.outputDisplay = "-";
        	}

        	this.updateDockingStatus();

        	return this;
        }

        //The single button is keyed on the CURRENT state (not the pending order): a deployed
        //orbital always shows "Dock", a docked one always shows "Deploy". Clicking toggles the
        //pending order on/off (the button lights up while an order is set) - it never swaps label.
        //No destroyed-check: a destroyed orbital may still be recovered for regeneration.
        override canActivate() { //Dock (shown while deployed)
        	if ((window.gamedata.gamephase == -1 || window.gamedata.gamephase == 3) && !this.activeEffective) return true;

        	return false;
        }

        override canDeactivate() { //Deploy (shown while docked)
        	if ((window.gamedata.gamephase == -1 || window.gamedata.gamephase == 3) && this.activeEffective) {
        		//a destroyed orbital cannot be deployed - it must stay docked to regenerate (the server
        		//force-docks it on destruction anyway); keep the Dock action reachable, hide Deploy
        		if (window.shipManager.systems.isDestroyed(this.ship, this)) return false;
        		//deploying is refused while the block depends on this orbital's boxes; keep the
        		//button reachable if an order is somehow already pending, so it can be cancelled
        		if (!this.hasPendingDockingOrder() && this.deployWouldBreachStructure()) return false;
        		return true;
        	}

        	return false;
        }

        override getActivateLabel() {
        	return "Dock";
        }

        override getDeactivateLabel() {
        	return "Deploy";
        }

        override doActivate() { //toggle the Dock order on/off
        	this.active = !this.active;
        	this.updateDockingStatus();
        }

        override doDeactivate() { //toggle the Deploy order on/off
        	this.active = !this.active;
        	this.updateDockingStatus();
        }

        override doIndividualNotesTransfer(): undefined {
        	//always send the ordered state explicitly (1 = docked, 0 = deployed) so the server can
        	//persist it without guessing; absence of a transfer means "no orbital input this request"
        	if (window.gamedata.gamephase == -1 || window.gamedata.gamephase == 3) {
        		this.individualNotesTransfer = Array();
        		this.individualNotesTransfer.push(this.active ? 1 : 0);
        	}
        }

        override afterDraftRestore() {
        	this.updateDockingStatus();
        }
    }
    //a destroyed orbital may still be recovered (docked) for regeneration - keep its menu clickable
    (KirishiacOrbital.prototype as Any).clickableWhenDestroyed = true;
    //show only the applicable action button (Dock while deployed, Deploy while docked)
    KirishiacOrbital.prototype.singleActivationButton = true;
    //active here means DOCKED, not power-boosted - suppress the yellow boosted highlight...
    (KirishiacOrbital.prototype as Any).suppressActiveBoost = true;
    //...and use the docked visual instead (blue fade + cyan healthbar, keyed on activeEffective)
    (KirishiacOrbital.prototype as Any).showDockedVisual = true;
    //Save Orders (SAVE_ORDERS_PLAN.md §1.4): the pending dock/deploy order, in both phases it can be given.
    KirishiacOrbital.prototype.draftStateKeys = ['active'];
    KirishiacOrbital.prototype.draftStatePhases = [-1, 3];
    legacyPrototype(KirishiacOrbital, ['constructor', 'clickableWhenDestroyed', 'singleActivationButton', 'suppressActiveBoost', 'showDockedVisual', 'hasPendingDockingOrder', 'deployWouldBreachStructure', 'updateDockingStatus', 'initializationUpdate', 'canActivate', 'canDeactivate', 'getActivateLabel', 'getDeactivateLabel', 'doActivate', 'doDeactivate', 'doIndividualNotesTransfer', 'draftStateKeys', 'draftStatePhases', 'afterDraftRestore']);

    //lighter Orbital variant (Kirishiac Conqueror) - identical client behaviour
    class KirishiacOrbitalLight extends KirishiacOrbital {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(KirishiacOrbitalLight, ['constructor']);

    //HEAVY Orbital variant (Kirishiac Overlord) - same dock/deploy client behaviour; it cannot
    //regenerate (no OrbitalRepairing crit is ever created, so the inherited initializationUpdate
    //never shows the [n/5] counter). Its mounted weapon stays operational while docked (reduced
    //arc via the weapon's stowedArcStart/End) and its attached Self Repair is restricted to the
    //orbital's systems (repairRestrictedTo, honoured by SelfRepairList).
    class KirishiacHeavyOrbital extends KirishiacOrbital {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(KirishiacHeavyOrbital, ['constructor']);



















    class Jammer extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Jammer, ['constructor']);

    class Stealth extends target.ShipSystem {
        declare detected?: boolean | number[]; // TYPE-ODDITY: a boolean on these, a team-id list on mines (the data has both)
        declare detectedNew?: number[]; // team ids
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        override isDetectedStealth(ship: Ship) {
        	if (window.gamedata.gamephase == -1 && window.gamedata.turn == 1) return true;  //Do not hide in Turn 1 Deployment Phase.          
        	//if (ship.team === gamedata.getPlayerTeam()) return true; // Friendly ships are always visible
        	if (this.detected === true) return true; // Fallback support for boolean
        	let myTeam = window.gamedata.getPlayerTeam();
        	if (Array.isArray(this.detectedNew) && this.detectedNew.includes(myTeam as number)) return true; // Already detected by our team.

        	// If the ship used offensive or ELINT EW, it is revealed
        	const usedEW = legacyBareGlobal('ew').getAllEWExceptDEW(ship); //Has used any EW abilities except DEW?
        	if (usedEW > 0) {
        		return true; //If so, revealed.
        	}

        	if (myTeam === undefined) { // A third player viewing, only show detected ships if ALL teams can see them
        		let enemyTeams: number[] = [];
        		for (const slot of Object.values(window.gamedata.slots || {})) {
        			if (slot.team !== ship.team && enemyTeams.indexOf(slot.team) === -1) {
        				enemyTeams.push(slot.team);
        			}
        		}

        		let allOthersDetected = (enemyTeams.length > 0);
        		for (const teamId of enemyTeams) {
        			if (!Array.isArray(this.detectedNew) || this.detectedNew.indexOf(teamId) === -1) {
        				allOthersDetected = false;
        				break;
        			}
        		}

        		if (allOthersDetected) return true;
        	}

        	if (window.shipManager.isDestroyed(ship)) return true;//It's blown up, assume revealed.
        	//if (shipManager.power.isOffline(ship, this)) return true;
        	if (legacyBareGlobal('weaponManager').shipHasFiringOrder(ship)) return true;

        	/*
        	if (gamedata.gamephase != 3 && gamedata.gamephase != 5) return false;  //Cannot only try to detect at start of Pre-Firing/Firing Phase

        	// Check all enemy ships to see if any can detect this ship
        	for (const otherShip of gamedata.ships) {
        		if (otherShip.team === ship.team) continue; // Skip friendly ships
        		if (gamedata.isTerrain(otherShip.shipSizeClass, otherShip.userid)) continue; //Skip Terrain 
        		if (shipManager.isDestroyed(otherShip)) continue; //Skip destroyed

        		let totalDetection = 0;

        		if (!otherShip.flight) {
        			if (shipManager.isDisabled(otherShip)) continue; //Skip disabled ships               
        			// Not a fighter — use scanner systems for detection
        			const scanners = shipManager.systems.getScannerList(otherShip, true);

        			for (const scanner of scanners) {
        				if (!shipManager.systems.isDestroyed(otherShip, scanner) && !shipManager.power.isOfflineOnTurn(otherShip, scanner, gamedata.turn)) {
        					totalDetection += scanner.output;
        				}
        			}

        			// Apply detection multiplier based on ship type
        			if (otherShip.base) {
        				totalDetection *= 5;
        			} else if (shipManager.hasSpecialAbility(otherShip, "ELINT")) {
        				totalDetection *= 3;
        				//Then add any Detect Stealth bonus here.
        				var bonusDSEW = ew.getEWByType("Detect Stealth", otherShip);
        				totalDetection += bonusDSEW * 2;
        			} else {
        				totalDetection *= 2;
        			}
        		} else {
        			// Fighter unit — use offensive bonus
        			if (otherShip.offensivebonus) totalDetection = otherShip.offensivebonus;
        		}

        		// Get distance to the stealth ship and check line of sight
        		const distance = parseFloat(mathlib.getDistanceBetweenShipsInHex(ship, otherShip));
        		var loSBlocked = false;
        		//var blockedLosHex = weaponManager.getBlockedHexes(); //Check if there are any hexes that block LoS
        		var blockedLosHex = gamedata.blockedHexes; //Are there any blocked hexes, no point checking if no.		
        		var shipPos = shipManager.getShipPosition(ship);
        		var otherShipPos = shipManager.getShipPosition(otherShip);
        		loSBlocked = mathlib.isLoSBlocked(shipPos, otherShipPos, blockedLosHex); // Defaults to false (LoS NOT blocked)            

        		// If within detection range, the ship is revealed
        		if (totalDetection >= distance && !loSBlocked) { //In range and LoS not blocked.
        			this.detected = true;
        			return true; //Just return, if one ship can see the stealthed ship then all can.
        		}
        	}
        	*/
        	//No one detected the ship
        	return false;
        }
    }
    legacyPrototype(Stealth, ['constructor', 'isDetectedStealth']);

    class MineStealth extends target.ShipSystem {
        declare detected?: boolean | number[]; // TYPE-ODDITY: a team-id list, or a boolean (legacy fallback)
        declare revealInfo?: boolean | number[]; // TYPE-ODDITY: a team-id list, or true (legacy fallback)
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        override initializationUpdate() {
        	let ship = this.ship;
        	this.data["Current Signature"] = ship.signature;
        	if (ship.mineType && ship.mineType == 'DEW' && ship.signature !== ship.detectedSignature) this.data["Activated Signature"] = ship.detectedSignature;
        	return this
        }

        override isDetectedMine(ship: Ship) {
        	if (window.gamedata.gamephase == -1 && window.gamedata.turn == 1) return true;  //Do not hide in Turn 1 Deployment Phase.          
        	let myTeam = window.gamedata.getPlayerTeam();
        	if (Array.isArray(this.detected)) {
        		if (this.detected.includes(myTeam as number)) return true; // myTeam: undefined for a spectator (includes then finds nothing)
        	} //else if (this.detected === true) {
        	//return true; //Already detected (legacy/fallback).
        	//}
        	if (myTeam === undefined) { // A third player viewing, only show detected ships if ALL teams can see them
        		let enemyTeams: number[] = [];
        		for (const slot of Object.values(window.gamedata.slots || {})) {
        			if (slot.team !== ship.team && enemyTeams.indexOf(slot.team) === -1) {
        				enemyTeams.push(slot.team);
        			}
        		}

        		let allOthersDetected = (enemyTeams.length > 0);
        		for (const teamId of enemyTeams) {
        			if (!Array.isArray(this.detected) || this.detected.indexOf(teamId) === -1) {
        				allOthersDetected = false;
        				break;
        			}
        		}

        		if (allOthersDetected) return true;
        	}

        	if (window.shipManager.isDestroyed(ship)) return true;//It's blown up, assume revealed. 
        	if (window.shipManager.power.isOffline(ship, this)) return true;
        	if (legacyBareGlobal('weaponManager').shipHasFiringOrder(ship)) return true;

        	//No one detected the ship
        	return false;
        }

        override isMineRevealed(ship: Ship) {
        	let myTeam = window.gamedata.getPlayerTeam();

        	// Always revealed to friendly players
        	if (ship.team === myTeam) return true;

        	if (Array.isArray(this.revealInfo)) {
        		if (this.revealInfo.includes(myTeam as number)) return true; // myTeam: undefined for a spectator (includes then finds nothing)
        	} else if (this.revealInfo === true) {
        		return true; // Legacy fallback
        	}

        	return false;
        }

        /*Reveal state as the side that does NOT own the mine sees it - what the ship window's status
          banner needs. isMineRevealed answers "may I see this mine's details", so it short-circuits
          true for the owner; that is never the interesting question about your own mine, where what
          you want to know is whether the enemy has scanned it yet. Detection and identification are
          separate server-side (`detected` = teams that found it, `revealInfo` = teams that locked it
          with OEW to learn its type), so a mine can sit detected-but-anonymous for turns.*/
        override isMineRevealedToOpponent(ship: Ship) {
        	let myTeam = window.gamedata.getPlayerTeam();

        	if (ship.team !== myTeam) return this.isMineRevealed(ship); //someone else's mine: has MY team scanned it

        	if (this.revealInfo === true) return true; // Legacy fallback, as isMineRevealed keeps
        	if (!Array.isArray(this.revealInfo)) return false;

        	//Own mine: any OTHER team knowing what it is means the surprise is gone.
        	return this.revealInfo.some(function (team: number) { return team != myTeam; });
        }
    }
    legacyPrototype(MineStealth, ['constructor', 'initializationUpdate', 'isDetectedMine', 'isMineRevealed', 'isMineRevealedToOpponent']);

    class Fighteradvsensors extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Fighteradvsensors, ['constructor']);

    class Fighterimprsensors extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(Fighterimprsensors, ['constructor']);

    class HkControlNode extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HkControlNode, ['constructor']);

    class HkControlNodeOrieni extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(HkControlNodeOrieni, ['constructor']);

    class DrakhRaiderController extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        override hasMaxBoost() {
        	return true;
        }
    }
    legacyPrototype(DrakhRaiderController, ['constructor', 'hasMaxBoost']);

    class NexusLCVController extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        override hasMaxBoost() {
        	return true;
        }
    }
    legacyPrototype(NexusLCVController, ['constructor', 'hasMaxBoost']);

    class NexusPolarenLCVController extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        override hasMaxBoost() {
        	return true;
        }
    }
    legacyPrototype(NexusPolarenLCVController, ['constructor', 'hasMaxBoost']);

    class ConnectionStrut extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(ConnectionStrut, ['constructor']);

    class AdaptiveArmorController extends target.ShipSystem {
        declare AApertype: number;
        declare AApreallocated: number;
        declare AApreallocated_used: number;
        declare AAtotal_used: number;
        declare allocatedAA: Record<string, number>; // count by class name ([] when empty): index reads cast, not countOf (no test covers this class: holes 31)
        declare availableAA: Record<string, number>; // count by class name ([] when empty): index reads cast (see allocatedAA)
        declare currClass: string; // TYPE-ODDITY: undefined after next/prevCurrClass when the current class is not among the keys (classes[-1]); it then indexes the "undefined" key, as legacy
        declare currchangedAA: Record<string, number>; // count by class name ([] when empty): index reads cast (see allocatedAA)
        declare pressignedReset: boolean;
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.availableAA = Object.assign({}, this.availableAA);
        	this.allocatedAA = Object.assign({}, this.allocatedAA);
        	this.currchangedAA = Object.assign({}, this.currchangedAA);
        	this.data = Object.assign({}, this.data);
        }

        override initializationUpdate() { // this.ship may be a fighter CRAFT here (SystemHost)
        	let ship = this.ship as SystemHost;

        	let deployTurn = 1;
        	if (window.gamedata.gamephase == -2) {//Buying phase
        		let currSlot = window.playerManager.getSlotById(window.gamedata.selectedSlot);
        		if (currSlot) deployTurn = currSlot.depavailable; // no slot: the ship editor's ship window (turn 1)
        	} else {
        		let currSlot = 0;
        		for (const checkShip of Object.values(window.gamedata.ships || [])) {
        			if (ship.flightid == checkShip.id) ship = checkShip;
        		}
        		deployTurn = window.shipManager.getTurnDeployed(ship as Ship); // TYPE-ODDITY: still the craft if no ship matched its flightid
        	}
        	//If a ship deploys later in game, it DOES get a chance to pre-allocate.
        	if (window.gamedata.turn <= deployTurn && this.pressignedReset == false) {
        		this.AApreallocated_used = 0 + this.AAtotal_used; //Reset but since propagation can still be done in previous turns, so add total used. 
        		this.data[" - Pre-assigned remaining"] = this.AApreallocated - this.AApreallocated_used; //Update system data window.			
        		this.pressignedReset = true; //Only do this once.
        	}
        	return this;
        }

        getCurrClass() { //get current damage class for display; if none, find first!
        	if (this.currClass == '') {
        		let classes = Object.keys(this.availableAA);
        		if (classes.length > 0) {
        			this.currClass = classes[0] as string;
        		}
        	}
        	return this.currClass;
        }

        nextCurrClass() { //get next damage class for display
        	this.getCurrClass();
        	if (this.currClass == '') return ''; //this would mean there are no damage classes whatsover!
        	let classes = Object.keys(this.availableAA);
        	let currId = -1;
        	for (let i = 0; i < classes.length; i++) {
        		if (this.currClass == classes[i]) {
        			currId = i + 1;
        			break; //loop
        		}
        	}
        	if (currId >= classes.length) currId = 0;
        	this.currClass = classes[currId] as string;
        	return this.currClass;
        }

        prevCurrClass() { // get previous damage class for display
        	this.getCurrClass();
        	if (this.currClass == '') return ''; // no damage classes available
        	let classes = Object.keys(this.availableAA);
        	let currId = -1;
        	for (let i = 0; i < classes.length; i++) {
        		if (this.currClass == classes[i]) {
        			currId = i - 1;
        			break; // exit loop
        		}
        	}
        	if (currId < 0) currId = classes.length - 1;
        	this.currClass = classes[currId] as string;
        	return this.currClass;
        }

        canIncrease() { //check if can increase rating for current class; can do if preallocated points are unused or allocated points are less than available
        	//always needs to check that allocated are less than maximum and allocated total is less than total maximum
        	this.getCurrClass();
        	if (this.currClass == '') return false; //this would mean there are no damage classes whatsover!

        	//total pool of AA points filled?
        	if (this.AAtotal_used >= this.AAtotal) return false;

        	//how many are allocated?
        	let allocated = (this.allocatedAA[this.currClass] as number);
        	//how many are allowed?
        	let allowed = this.AApertype;
        	if (allocated >= allowed) return false; //full allowance for this damage type filled

        	//availability for this dmg type remaining - or preallocated points remaining? (eg. false if both are full)
        	let available = (this.availableAA[this.currClass] as number);
        	if ((this.AApreallocated <= this.AApreallocated_used) //preallocated pool filled
        		&& (available <= allocated) //pool for this damage type filled
        	) {
        		return false;
        	}

        	return true;
        }

        canDecrease() { //can decrease if something was increased
        	this.getCurrClass();
        	if (this.currClass == '') return false; //this would mean there are no damage classes whatsover!
        	if ((this.currchangedAA[this.currClass] as number) > 0) return true;
        	return false;
        }

        doIncrease() { //increase AA usage
        	this.getCurrClass();
        	if (this.currClass == '') return false; //this would mean there are no damage classes whatsover!
        	//if preallocated are available - use them
        	if (this.AApreallocated > this.AApreallocated_used) {
        		this.AApreallocated_used++;
        		(this.allocatedAA[this.currClass] as number)++;
        		(this.availableAA[this.currClass] as number)++; //preallocated assignment increases availability as well
        		if ((this.currchangedAA[this.currClass] as number) > 0) {
        			(this.currchangedAA[this.currClass] as number)++;
        		} else {
        			this.currchangedAA[this.currClass] = 1;
        		}
        		this.AAtotal_used++;
        	} else if ((this.allocatedAA[this.currClass] as number) < (this.availableAA[this.currClass] as number)) { //else use regular pool 
        		(this.allocatedAA[this.currClass] as number)++;
        		if ((this.currchangedAA[this.currClass] as number) > 0) {
        			(this.currchangedAA[this.currClass] as number)++;
        		} else {
        			this.currchangedAA[this.currClass] = 1;
        		}
        		this.AAtotal_used++;
        	}
        	this.refreshData();
        }

        doDecrease() { //decrease AA usage
        	this.getCurrClass();
        	if (this.currClass == '') return false; //this would mean there are no damage classes whatsover!
        	//in first turn use preallocated points, later regular pool
        	let ship = this.ship;
        	if ((this.currchangedAA[this.currClass] as number) > 0) {
        		if (window.gamedata.turn == window.shipManager.getTurnDeployed(ship)) {
        			if (this.AApreallocated_used > 0) {
        				this.AApreallocated_used--;
        				(this.currchangedAA[this.currClass] as number)--;
        				(this.allocatedAA[this.currClass] as number)--;
        				(this.availableAA[this.currClass] as number)--;
        				this.AAtotal_used--;
        			}
        		} else {
        			(this.currchangedAA[this.currClass] as number)--;
        			(this.allocatedAA[this.currClass] as number)--;
        			this.AAtotal_used--;
        		}
        	}
        	this.refreshData();
        }

        override refreshData() { //refresh description to show correct values
        	let classes = Object.keys(this.availableAA);
        	let entryName = '';
        	let currType = '';
        	for (let i = 0; i < classes.length; i++) {
        		currType = classes[i] as string;
        		//entry should exist, just change it to show current values
        		entryName = ' - ' + currType;
        		//this.data[entryName] = this.allocatedAA[currType] + '/' + this.availableAA[currType];
        		this.data[entryName] = this.allocatedAA[currType];
        	}
        	//fix pre-allocated data, too!
        	//this.data[" - Pre-assigned Amount"] =  this.AApreallocated_used + '/' + this.AApreallocated;
        	this.data[" - Pre-assigned remaining"] = this.AApreallocated - this.AApreallocated_used;
        	this.data["Total AA Assigned"] = this.AAtotal_used + '/' + this.AAtotal;

        	//this.preallocated_used =  this.AApreallocated_used;
        }

        canPropagate() { //can propagate if set to >0
        	if (this.currClass == '') return false; //this would mean there are no damage classes whatsover!
        	if ((this.allocatedAA[this.currClass] as number) > 0) return true;
        	return false;
        }

        getCurrDmgType() { //returns current damage type
        	return this.currClass;
        }

        getCurrAllocated() { //returns setting for current damage type
        	if (this.currClass == '') return 0;
        	return this.allocatedAA[this.currClass];
        }

        setCurrDmgType(dmgTypeToSet: string) { //sets indicated damage type as current (or sets empty as current)
        	this.currClass = ''; //will do if desired type does not exist here, which is rare but possible
        	let classes = Object.keys(this.availableAA);
        	let currType = '';
        	for (let i = 0; i < classes.length; i++) {
        		currType = classes[i] as string;
        		if (currType == dmgTypeToSet) { //exists!
        			this.currClass = currType;
        			return; //no need to loop further
        		}
        	}
        }

        override doIndividualNotesTransfer() { //prepare individualNotesTransfer variable - if relevant for this particular system
        	this.individualNotesTransfer = Array();
        	//every point is denoted as single entry with damage class name
        	let dmgClasses = Object.keys(this.currchangedAA);
        	let currType = '';
        	for (let i = 0; i < dmgClasses.length; i++) {
        		currType = dmgClasses[i] as string;
        		for (let j = 0; j < (this.currchangedAA[currType] as number); j++) this.individualNotesTransfer.push(currType);
        	}
        	return true;
        }

        override afterDraftRestore() {
        	this.refreshData();
        }

        //Returns the list of damage types the player can actually act on for this controller:
        //unlocked types (availableAA) that are still carried by a currently-alive board unit
        //(or are already allocated/changed this turn). This is the SINGLE SOURCE OF TRUTH for both
        //the AA UI rows and the commit-time "unassigned AA" warning, so the two can never disagree.
        //`ship` is the owning unit (flight for fighter ACs), used only for friendly-fire filtering.
        getRelevantArmorTypes(ship: Ship) {
        	if (!this.availableAA) return [];
        	ship = ship || this.ship;

        	let friendlyFire = window.gamedata.rules && window.gamedata.rules.friendlyFire === 1;
        	let relevantTypes: Record<string, boolean> = {};

        	//always include types we already allocated or changed this turn (player must keep seeing them)
        	for (let t in this.allocatedAA) {
        		if ((this.allocatedAA[t] as number) > 0) relevantTypes[t] = true;
        	}
        	for (let c in this.currchangedAA) {
        		if (this.currchangedAA[c] !== 0) relevantTypes[c] = true;
        	}

        	let collectWeaponClasses = function (sys: ShipSystem) { // any system: only weapons have a weaponClass
        		if (sys && sys.weaponClass) relevantTypes[sys.weaponClass] = true;
        	};

        	for (const otherShip of Object.values(window.gamedata.ships || [])) {
        		if (window.shipManager.isDestroyed(otherShip)) continue;
        		//if friendly fire is off, only enemy weapons can ever hit us - skip friendlies
        		if (!friendlyFire && ship && !window.gamedata.isEnemy(ship, otherShip)) continue;

        		if (otherShip.flight) {
        			for (let iFtr = 0; iFtr < getSystemArray(otherShip).length; iFtr++) {
        				if (getSystemAt(otherShip, iFtr) === undefined) continue; // a gap in the system ids
        				let ftr = getSystemAt(otherShip, iFtr);
        				if (ftr) for (let iSys = 0; iSys < getSystemArray(ftr).length; iSys++) {
        					if (getSystemAt(ftr, iSys) === undefined) continue; // a gap in the system ids
        					collectWeaponClasses(getSystemAt(ftr, iSys));
        				}
        			}
        		} else {
        			for (let iSys2 = 0; iSys2 < getSystemArray(otherShip).length; iSys2++) {
        				if (getSystemAt(otherShip, iSys2) === undefined) continue; // a gap in the system ids
        				collectWeaponClasses(getSystemAt(otherShip, iSys2));
        			}
        		}
        	}

        	let result: string[] = [];
        	for (let type in this.availableAA) {
        		if (relevantTypes[type]) result.push(type);
        	}
        	result.sort();
        	return result;
        }

        override canIncreaseAnything(ship: Ship) { //returns true if any AA points can currently be allocated
        	//only consider types the player can actually act on (visible in the UI); otherwise the
        	//commit warning fires for unlocked-but-unreachable types and can never be cleared.
        	let relevantTypes = this.getRelevantArmorTypes(ship);
        	let savedCurrClass = this.currClass; //don't disturb the displayed selection
        	let toReturn = false;
        	for (const relevantType of relevantTypes) {
        		this.setCurrDmgType(relevantType);
        		if (this.canIncrease()) {
        			toReturn = true;
        			break;
        		}
        	}
        	this.currClass = savedCurrClass;
        	return toReturn;
        }
    }
    /* Save Orders (SAVE_ORDERS_PLAN.md §1.4): everything doIncrease / doDecrease move, not just the two
       the commit reads - the pools and counters decide what the panel lets the player do next.
       pressignedReset too: initializationUpdate resets the pre-assigned counter ONCE per page on the
       deploy turn, and must not run that reset again over counters restored from after it. */
    AdaptiveArmorController.prototype.draftStateKeys = [
    	'availableAA', 'allocatedAA', 'currchangedAA', 'AAtotal_used', 'AApreallocated_used', 'pressignedReset'
    ];
    AdaptiveArmorController.prototype.draftStatePhases = [1];
    legacyPrototype(AdaptiveArmorController, ['constructor', 'initializationUpdate', 'getCurrClass', 'nextCurrClass', 'prevCurrClass', 'canIncrease', 'canDecrease', 'doIncrease', 'doDecrease', 'refreshData', 'canPropagate', 'getCurrDmgType', 'getCurrAllocated', 'setCurrDmgType', 'doIndividualNotesTransfer', 'draftStateKeys', 'draftStatePhases', 'afterDraftRestore', 'getRelevantArmorTypes', 'canIncreaseAnything']);
    //endof AA Controller



    class HyachComputer extends target.ShipSystem {
        declare BFCPpertype: number;
        declare BFCPtotal_used: number;
        declare allocatedBFCP: Record<string, number>; // count by class name ([] when empty): index reads through countOf
        declare currClass: string; // TYPE-ODDITY: undefined after next/prevCurrClass when the current class is not among the keys (classes[-1]); it then indexes the "undefined" key, as legacy
        declare ioBFCP?: Record<string, number>; // count by class name, like allocatedBFCP
        declare lockedBFCP: Record<string, number>; // count by class name; set in the constructor
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.allocatedBFCP = Object.assign({}, this.allocatedBFCP);
        	this.data = Object.assign({}, this.data);
        	/* OFFICERS_PLAN.md Stage 26: what the Firing phase starts from and a held point is added to - Initial Orders' allocation (the server's
        	   ioBFCP once a Firing-phase one has replaced it), taken as the ship is built, before any click or Save Orders restore moves it. */
        	this.lockedBFCP = Object.assign({}, this.ioBFCP || this.allocatedBFCP);
        }

        override initializationUpdate() {
        	this.data["Max Per Category"] = this.BFCPpertype;

        	return this;
        }

        getCurrClass() { //get current FC class for display; if none, find first!
        	if (this.currClass == '') {
        		let classes = Object.keys(this.allocatedBFCP); //Allocated is always the same for HC, so can serve same purpose as availableAA did.
        		if (classes.length > 0) {
        			this.currClass = classes[0] as string;
        		}
        	}
        	return this.currClass;
        }

        nextCurrClass() { //get next FC class for display
        	this.getCurrClass();
        	if (this.currClass == '') return ''; //this would mean there are no FC classes whatsover!  Should never happen.
        	let classes = Object.keys(this.allocatedBFCP);
        	let currId = -1;
        	for (let i = 0; i < classes.length; i++) {
        		if (this.currClass == classes[i]) {
        			currId = i + 1;
        			break; //loop
        		}
        	}
        	if (currId < 0 || currId >= classes.length) currId = 0; // ts-client-fixes: not in the list -> the first (legacy: classes[-1], undefined)
        	this.currClass = classes[currId] as string;
        	return this.currClass;
        }

        canIncrease() { //check if can increase rating for current class; can do if preallocated points are unused or allocated points are less than available
        	//always needs to check that allocated are less than maximum and allocated total is less than total maximum
        	this.getCurrClass();
        	if (this.currClass == '') return false; //this would mean there are no FC classes whatsover! Should never happen.

        	if (window.gamedata.gamephase === 3) { //Stage 26: the Firing-phase allocation (firingMode) - a held point is ONE more than Initial Orders'
        		let mode = this.firingMode();
        		if (!mode) return false;
        		if (mode === 'hold' && this.totalOf(this.allocatedBFCP) >= this.totalOf(this.lockedBFCP) + window.officers.SOFTWARE_BFCP) return false;
        	}

        	if (this.BFCPtotal_used >= (this.output)) return false; //Is the number of BFCP points used more than possible by this HC?	

        	//how many are allocated?
        	let allocated = countOf(this.allocatedBFCP, this.currClass);
        	//how many are allowed?
        	let allowed = this.BFCPpertype;
        	if (allocated >= allowed) return false; //full allowance for this FC type filled	
        	//availability for this FC type remaining.
        	let available = this.output - this.BFCPtotal_used;
        	if (available <= 0) { //Could go under 0 after damage?
        		return false;
        	}
        	return true;
        }

        canDecrease() { //can decrease if something was increased
        	this.getCurrClass();
        	if (this.currClass == '') return false; //this would mean there are no FC classes whatsover!  Should never happen.		

        	if (window.gamedata.gamephase === 3) { //Stage 26: in the Firing phase only what may move there - with a held point, only that point
        		let mode = this.firingMode();
        		if (!mode) return false;
        		if (mode === 'hold') return countOf(this.allocatedBFCP, this.currClass) > (this.lockedBFCP[this.currClass] || 0);
        	}

        	if (countOf(this.allocatedBFCP, this.currClass) > 0) return true;
        	return false;
        }

        doIncrease() { //increase BFCP usage
        	this.getCurrClass();
        	if (this.currClass == '') return false; //this would mean there are no FC classes whatsover! Should never happen.

        	if (countOf(this.allocatedBFCP, this.currClass) < this.BFCPpertype) { //else use regular pool 
        		(this.allocatedBFCP[this.currClass] as number)++;

        		this.BFCPtotal_used++;
        	}
        	this.refreshData();
        }

        doDecrease() { //decrease BFCP usage
        	this.getCurrClass();
        	if (this.currClass == '') return false; //this would mean there are no FC classes whatsover!
        	//Decrease could be in current turn, or from previous turn allocation.
        	if (countOf(this.allocatedBFCP, this.currClass) > 0) {

        		(this.allocatedBFCP[this.currClass] as number)--;
        		this.BFCPtotal_used--;
        	}
        	this.refreshData();
        }

        override refreshData() { //refresh description to show correct values
        	let classes = Object.keys(this.allocatedBFCP);
        	let entryName = '';
        	let currType = '';
        	for (let i = 0; i < classes.length; i++) {
        		currType = classes[i] as string;
        		//entry should exist, just change it to show current values
        		entryName = ' - ' + currType;
        		this.data[entryName] = this.allocatedBFCP[currType] + '/' + this.BFCPpertype;
        	}

        	this.data["Bonus Fire Control Points (BFCP)"] = this.BFCPtotal_used + '/' + this.output;

        }

        canPropagate() { //can propagate if set to >0
        	if (this.currClass == '') return false; //this would mean there are no FC classes whatsover!
        	if (countOf(this.allocatedBFCP, this.currClass) > 0) return true;
        	return false;
        }

        getCurrFCType() { //returns current FC type
        	return this.currClass;
        }

        getCurrAllocated() { //returns setting for current FC type
        	if (this.currClass == '') return 0;
        	return this.allocatedBFCP[this.currClass];
        }

        override getFCAllocated(FCIndex: number) { //returns setting for current FC type

        	let bonusfirecontrol = 0;
        	let FCvalues: Any = Object.values(this.allocatedBFCP);
        	bonusfirecontrol = FCvalues[FCIndex];
        	return bonusfirecontrol;
        }

        setCurrFCType(FCType: string) { //sets indicated FC type as current (or sets empty as current)
        	this.currClass = ''; //will do if desired type does not exist here, which is rare but possible
        	let classes = Object.keys(this.allocatedBFCP);
        	let currType = '';
        	for (let i = 0; i < classes.length; i++) {
        		currType = classes[i] as string;
        		if (currType == FCType) { //exists!
        			this.currClass = currType;
        			return; //no need to loop further
        		}
        	}
        }

        override doIndividualNotesTransfer() { //prepare individualNotesTransfer variable - if relevant for this particular system
        	this.individualNotesTransfer = Array();
        	/* Stage 26: in the Firing phase an allocation that changed there goes marked - ['firingBFCP', one FC type per point], written as one
        	   note (HyachComputer::saveFirePhaseDeclaration) and judged on the loaded ship (settleFiringBFCP). Unchanged, it goes as ever below. */
        	if (window.gamedata.gamephase === 3 && this.firingMode() && !this.sameAllocation(this.allocatedBFCP, this.lockedBFCP)) this.individualNotesTransfer.push('firingBFCP');
        	//every point is denoted as single entry with damage class name
        	let FCCategories = Object.keys(this.allocatedBFCP);
        	let currType = '';
        	for (let i = 0; i < FCCategories.length; i++) {
        		currType = FCCategories[i] as string;
        		for (let j = 0; j < countOf(this.allocatedBFCP, currType); j++) this.individualNotesTransfer.push(currType); //Passes a equal number of currType notes as the value of each FC Type in allocatedBFCP
        	}
        	return true;
        }

        /* ⭐ OFFICERS_PLAN.md Stage 26 - may this Computer's points be allocated in the Firing phase now, and how: 'reshuffle' while a Computer
           Specialist is used this turn (every point - "allows these points to be reshuffled to any desired values ... during the Firing Phase"),
           'hold' while an Expert Software Engineer serves in it (one point added to Initial Orders', none moved), or null. Own ships only.
           ⚠️ MIRROR PAIR with HyachComputer::settleFiringBFCP (PHP). */
        // @ts-expect-error -- legacy: HyachComputer.firingMode is a method, ShipSystem.firingMode a number field
        override firingMode() {
        	if (!window.gamedata || window.gamedata.gamephase !== 3) return null;
        	let ship = this.ship;
        	if (!ship || (typeof window.gamedata.isMyShip === 'function' && !window.gamedata.isMyShip(ship))) return null;
        	if (window.shipManager.systems.isDestroyed(ship, this as unknown as ShipSystem)) return null;
        	let specialists = window.shipManager.systems.getSystemByName(ship, 'hyachSpecialists');
        	if (specialists && specialists.specAllocatedCount && (specialists.specAllocatedCount['Computer'] as number) > 0) return 'reshuffle'; // undefined > 0 is false
        	if (window.officers && window.officers.holdsFiringBFCP(ship, this)) return 'hold';
        	return null;
        }

        totalOf(allocation: Record<string, number | string>) {
        	let total = 0;
        	for (let type in allocation) total += parseInt(allocation[type], 10) || 0;
        	return total;
        }

        sameAllocation(a: Record<string, number | string>, b: Record<string, number | string>) {
        	let types = Object.keys(Object.assign({}, a, b));
        	for (let i = 0; i < types.length; i++) {
        		if ((parseInt(a[types[i]!], 10) || 0) !== (parseInt(b[types[i]!], 10) || 0)) return false;
        	}
        	return true;
        }

        //Stage 26: back to what the Firing phase started from - a Computer Specialist cancelled takes its reshuffle with it (HyachSpecialists.doDecrease)
        override restoreFiringBase() {
        	this.allocatedBFCP = Object.assign({}, this.lockedBFCP);
        	this.BFCPtotal_used = this.totalOf(this.allocatedBFCP);
        	this.refreshData();
        }

        override afterDraftRestore() {
        	this.refreshData();
        }

        override canIncreaseAnything() { //returns true if any BFCP points can currently be allocated
        	let toReturn = false;
        	let startingFrom = this.getCurrClass(); //so we know where we should stop checking
        	let lookingAt = startingFrom;
        	let seen = [startingFrom]; // ts-client-fixes: a class met again ends the round (legacy never ended when the start was not in the list)
        	do {
        		if (this.canIncrease()) {
        			toReturn = true;
        		} else {
        			lookingAt = this.nextCurrClass();
        			if (seen.includes(lookingAt)) break;
        			seen.push(lookingAt);
        		}
        	} while ((toReturn != true) && (lookingAt != startingFrom));
        	return toReturn;
        }
    }
    //Save Orders (SAVE_ORDERS_PLAN.md §1.4): the allocation and its running total - in the Firing phase too (Stage 26).
    HyachComputer.prototype.draftStateKeys = ['allocatedBFCP', 'BFCPtotal_used'];
    HyachComputer.prototype.draftStatePhases = [1, 3];
    legacyPrototype(HyachComputer, ['constructor', 'initializationUpdate', 'getCurrClass', 'nextCurrClass', 'canIncrease', 'canDecrease', 'doIncrease', 'doDecrease', 'refreshData', 'canPropagate', 'getCurrFCType', 'getCurrAllocated', 'getFCAllocated', 'setCurrFCType', 'doIndividualNotesTransfer', 'firingMode', 'totalOf', 'sameAllocation', 'restoreFiringBase', 'draftStateKeys', 'draftStatePhases', 'afterDraftRestore', 'canIncreaseAnything']);
    //Endof HyachComputer


    class HyachSpecialists extends target.ShipSystem {
        declare draftStatePhases: number[]; // set on the prototype below
        declare allSpec: Record<string, number>; // count by class name ([] when empty): index reads through countOf
        declare allocatedSpec: Record<string, number>; // count by class name ([] when empty): index reads through countOf
        declare availableSpec: Record<string, number>; // count by class name ([] when empty): index reads through countOf
        declare currAllocatedSpec: Record<string, string>; // 'allocated' or '' by specialist name ([] when empty)
        declare currSelectedSpec: Record<string, string>; // 'selected' or '' by specialist name ([] when empty)
        declare specAllocatedCount: Record<string, number>; // count by class name ([] when empty): index reads through countOf
        declare specCurrClass: string;
        declare specDecreased: Record<string, boolean>; // by specialist name ([] when empty)
        declare specIncreased: Record<string, boolean>; // by specialist name ([] when empty)
        declare specPertype: number;
        declare specBoost?: Record<string, { systemId: number; boost: number }>; // client-set by doUse: the engine it boosted and by how much, by type (Engine, Maneuvering)
        declare specDelayCost?: number; // client-set by a Maneuvering doUse: the ship's turndelaycost before it
        declare specTotal: number;
        declare specTotal_used: number;
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.availableSpec = Object.assign({}, this.availableSpec);
        	this.currSelectedSpec = Object.assign({}, this.currSelectedSpec);
        	this.currAllocatedSpec = Object.assign({}, this.currAllocatedSpec);
        	this.specAllocatedCount = Object.assign({}, this.specAllocatedCount);
        	this.specIncreased = Object.assign({}, this.specIncreased);
        	this.specDecreased = Object.assign({}, this.specDecreased);
        	this.data = Object.assign({}, this.data);
        }

        getCurrClass() {
        	let ship = this.ship;
        	if ((window.gamedata.turn === window.shipManager.getTurnPlaced(ship)) && window.gamedata.gamephase == -1 && this.specCurrClass == '') {
        		let classes = Object.keys(this.allSpec);
        		if (classes.length > 0) {
        			this.specCurrClass = classes[0] as string; // length checked above
        		}
        	} else if (this.specCurrClass == '') {
        		let classes = Object.keys(this.availableSpec);
        		if (classes.length > 0) {
        			this.specCurrClass = classes[0] as string; // length checked above
        		}
        	}
        	return this.specCurrClass;
        }

        nextCurrClass() { //get next class for display
        	this.getCurrClass();
        	if (this.specCurrClass == '') return ''; //this would mean there are no classes whatsover!
        	let classes: Any, currId: Any; // legacy declared these with `var` in both branches and reads them after: one variable each
        	let ship = this.ship;
        	if (window.gamedata.turn === window.shipManager.getTurnPlaced(ship) && window.gamedata.gamephase == -1) {
        		classes = Object.keys(this.allSpec);
        		currId = -1;
        		for (let i = 0; i < classes.length; i++) {
        			if (this.specCurrClass == classes[i]) {
        				currId = i + 1;
        				break; //loop
        			}
        		}
        	} else {
        		classes = Object.keys(this.availableSpec);
        		currId = -1;
        		for (let i = 0; i < classes.length; i++) {
        			if (this.specCurrClass == classes[i]) {
        				currId = i + 1;
        				break; //loop
        			}
        		}
        	}
        	if (currId < 0 || currId >= classes.length) currId = 0; // ts-client-fixes: not in the list -> the first (legacy: classes[-1], undefined)
        	this.specCurrClass = classes[currId];


        	return this.specCurrClass;
        }

        prevCurrClass() { //get previous class for display, useful when selecting from 10+ Specialists!
        	this.getCurrClass();
        	if (this.specCurrClass == '') return ''; //this would mean there are no classes whatsover!
        	let classes: Any, currId: Any; // legacy declared these with `var` in both branches and reads them after: one variable each
        	let ship = this.ship;
        	if (window.gamedata.turn === window.shipManager.getTurnPlaced(ship) && window.gamedata.gamephase == -1) {
        		classes = Object.keys(this.allSpec);
        		currId = -1;
        		for (let i = 0; i < classes.length; i++) {
        			if (this.specCurrClass == classes[i]) {
        				currId = i - 1;
        				break; //loop
        			}
        		}
        	} else {
        		classes = Object.keys(this.availableSpec);
        		currId = -1;
        		for (let i = 0; i < classes.length; i++) {
        			if (this.specCurrClass == classes[i]) {
        				currId = i - 1;
        				break; //loop
        			}
        		}
        	}
        	if (currId < 0) currId = classes.length - 1;
        	this.specCurrClass = classes[currId];


        	return this.specCurrClass;
        }

        canSelect() { //check if can increase rating for current class; can do if preallocated points are unused or allocated points are less than available
        	//always needs to check that allocated are less than maximum and allocated total is less than total maximum
        	this.getCurrClass();
        	if (this.specCurrClass == '') return false; //this would mean there are no Specialist classes whatsover!
        	let ship = this.ship;
        	if ((window.gamedata.gamephase !== -1) || window.gamedata.turn != window.shipManager.getTurnPlaced(ship)) return false;//Can only be selected in the Deployment phase the ship is PLACED in - for a reinforcement that is the turn BEFORE it arrives, and its only such phase.

        	let totalSpecSelected: Any = Object.values(this.availableSpec).reduce((accumulator: Any, currentValue: Any) => accumulator + currentValue, 0);
        	if (totalSpecSelected >= this.specTotal) return false;

        	let selected = countOf(this.availableSpec, this.specCurrClass);//0 or 1			
        	//how many are allowed?
        	let allowed = this.specPertype;	//Always 1.		
        	if (selected >= allowed) return false; //full allowance for this damage type filled			

        	return true;
        }

        canUnselect() { //can unselect Specialists on turn the ship deploys.
        	this.getCurrClass();
        	let ship = this.ship;
        	if ((window.gamedata.gamephase !== -1) || window.gamedata.turn != window.shipManager.getTurnPlaced(ship)) return false;//Can only be selected in the Deployment phase the ship is PLACED in - for a reinforcement that is the turn BEFORE it arrives, and its only such phase.
        	if (this.specCurrClass == '') return false; //this would mean there are no Specialists whatsover!

        	if (this.currSelectedSpec[this.specCurrClass]) return true;	//If it's filled, you can unselect.

        	return false;
        }

        canUse() { //check if can increase rating for current class; can do if preallocated points are unused or allocated points are less than available
        	//always needs to check that allocated are less than maximum and allocated total is less than total maximum
        	if (window.gamedata.gamephase == -1) return false;
        	this.getCurrClass();
        	if (this.specCurrClass == '') return false; //this would mean there are no Specialist classes whatsover!

        	//OFFICERS_PLAN.md Stage 26: a software Specialist an Expert Software Engineer lets this ship use a second time (the server's list)
        	let reuse = window.officers ? window.officers.specialistReusable(this.ship, this, this.specCurrClass) : false;

        	//total pool of Specialists used?
        	if (!reuse && !this.availableSpec[this.specCurrClass]) return false; //Not selected, can't increase or decrease on Turn 1.
        	if (!reuse && countOf(this.availableSpec, this.specCurrClass) < 1) return false; //Not selected, can't increase or decrease on Turn 1.

        	if (window.gamedata.gamephase !== 1 &&
        		(this.specCurrClass == 'Power' ||
        			this.specCurrClass == 'Repair' ||
        			this.specCurrClass == 'Sensor')) return false; //Can only use on Initial Orders	
        	//Stage 26: the Computer Specialist's own rules - "This ability is activated during the Firing Phase" (it was Initial Orders, +2 BFCP)
        	if (window.gamedata.gamephase !== 3 && this.specCurrClass == 'Computer') return false;

        	if ((window.gamedata.gamephase !== 1 && window.gamedata.gamephase !== 2) &&
        		(this.specCurrClass == 'Engine' ||
        			this.specCurrClass == 'Maneuvering' ||
        			this.specCurrClass == 'Thruster')) return false; //Can only use on Initial Orders or Movement phase.	


        	//Has it been allocated?
        	let allocatedThisTurn = countOf(this.specAllocatedCount, this.specCurrClass);//0 or 1
        	if (reuse) return !(allocatedThisTurn > 0); //Stage 26: its first use was an earlier turn - only this turn's counts
        	let allocatedPreviousTurns = 0;
        	if (this.allocatedSpec && countOf(this.allocatedSpec, this.specCurrClass) !== undefined && countOf(this.allocatedSpec, this.specCurrClass) !== null && (countOf(this.allocatedSpec, this.specCurrClass) as unknown) !== "") { // TYPE-ODDITY: the data holds numbers only; the "" check is a legacy guard
        		// allocatedSpec is not null, we can use it here
        		allocatedPreviousTurns = countOf(this.allocatedSpec, this.specCurrClass); //0 or 1 (legacy re-declared the outer `var` here: one variable, shadows.py)
        	}
        	let allocated = allocatedThisTurn + allocatedPreviousTurns;	//Should still only ever be 0 or 1!						
        	let allowed = this.specPertype;	//Always 1
        	if (allocated >= allowed) return false; //full allowance for this Specialist type filled

        	return true;
        }

        canDecrease() { //can decrease if something was increased
        	if (window.gamedata.gamephase == -1) return false;
        	this.getCurrClass();
        	if (this.specCurrClass == '') return false; //this would mean there are no Specialists whatsover!
        	let reuse = window.officers ? window.officers.specialistReusable(this.ship, this, this.specCurrClass) : false; //Stage 26: a second use, cancelled
        	if (!reuse && !this.availableSpec[this.specCurrClass]) return false; //Not selected, can't increase or decrease on Turn 1.
        	if (!reuse && countOf(this.availableSpec, this.specCurrClass) < 1) return false; //Not selected, can't increase or decrease on Turn 1.

        	//Only a use this page's own doUse made this phase can be undone (user ruling): the server's specAllocatedCount also
        	//counts a use committed in an earlier phase of the turn, and the server never sends currAllocatedSpec.
        	if (this.currAllocatedSpec[this.specCurrClass] !== 'allocated') return false;
        	if (countOf(this.specAllocatedCount, this.specCurrClass) > 0) return true;	//If it's been increased, you can decrease.

        	return false;
        }

        //OFFICERS_PLAN.md Stage 26: is a use of `type` this turn its SECOND - an Expert Software Engineer's reuse (the server's list says which may)
        isSecondUse(type: string) {
        	return Boolean(window.officers) && window.officers.specialistReuseList(this.ship).indexOf(type) !== -1;
        }

        doSelect() { //increase AA usage
        	this.getCurrClass();
        	if (this.specCurrClass == '') return false; //this would mean there are no Specialist classes whatsover!	

        	this.currSelectedSpec[this.specCurrClass] = 'selected';
        	this.availableSpec[this.specCurrClass] = 1;
        	this.specAllocatedCount[this.specCurrClass] = 0; //Set this variable for system data window.


        	this.refreshData();
        }

        doUnselect() { //can unslect Specialists in Turn 1.
        	this.getCurrClass();
        	if (this.specCurrClass == '') return false; //this would mean there are no Specialist classes whatsover!

        	this.currSelectedSpec[this.specCurrClass] = "";	//Empty array	
        	this.availableSpec[this.specCurrClass] = 0;

        	this.specAllocatedCount[this.specCurrClass] = 0; //Remove any allocations made after this Specialist was selected.

        	if (this.currAllocatedSpec[this.specCurrClass]) {//If player had allocated, then de-selected before removing allocation, make sure info window doesn't still say used.'

        		this.specDecreased[this.specCurrClass] = true;
        		this.specIncreased[this.specCurrClass] = false;
        		this.currAllocatedSpec[this.specCurrClass] = "";
        	}

        	this.refreshData();
        }

        doUse() { //Mark Specialist as used.
        	this.getCurrClass();
        	if (this.specCurrClass == '') return false; //this would mean there are no Specialist classes whatsover!

        	this.currAllocatedSpec[this.specCurrClass] = 'allocated';
        	this.specAllocatedCount[this.specCurrClass] = 1;	//Just for Status Window.
        	if (!this.isSecondUse(this.specCurrClass)) this.specTotal_used++; //Stage 26: a second use spends no Specialist slot
        	this.specIncreased[this.specCurrClass] = true;
        	this.specDecreased[this.specCurrClass] = false;

        	let ship = this.ship;

        	let strongestSystem: Any, strongestValue: Any; // legacy `var`s re-declared in several cases: one variable each
        	switch (this.specCurrClass) {
        		case 'Computer'://Make front-end changes to Computer Output
        			//OFFICERS_PLAN.md Stage 26 - its own rules: +1 BFCP, the cap per category unchanged, every point free to move this Firing phase
        			//(HyachComputer.firingMode reads this Specialist's specAllocatedCount)
        			for (const system of valuesOf(ship.systems)) {
        				if (system instanceof HyachComputer) {
        					system.output += 1;
        					system.refreshData();
        				}
        			}
        			break;

        		case 'Defence'://Make front-end changes to Defence
        			ship.forwardDefense -= 2;
        			ship.sideDefense -= 2;

        			for (const system of valuesOf(ship.systems)) {
        				if (typeof system.intercept === "number" && system.intercept > 0) {
        					let newIntercept = (system.intercept + 2) * 5;
        					system.data["Intercept"] = "-" + newIntercept;
        				}
        			}
        			break;

        		case 'Engine':
        			strongestSystem = null;
        			strongestValue = -1;

        			for (const system of valuesOf(ship.systems)) {
        				if (system instanceof Engine && system.output > strongestValue) {
        					strongestValue = system.output;
        					strongestSystem = system;
        				}
        			}

        			if (strongestSystem && strongestValue > 0) {
        				let specialistBoost = Math.floor(strongestSystem.output * 0.25);
        				strongestSystem.output += specialistBoost;
        				if (!this.specBoost) this.specBoost = {};
        				this.specBoost[this.specCurrClass] = { systemId: strongestSystem.id, boost: specialistBoost }; //what doDecrease gives back
        			}
        			break;

        		case 'Maneuvering':
        			strongestSystem = null;
        			strongestValue = -1;

        			for (const system of valuesOf(ship.systems)) {
        				if (system instanceof Engine && system.output > strongestValue) {
        					strongestValue = system.output;
        					strongestSystem = system;
        				}
        			}

        			if (strongestSystem && strongestValue > 0) {
        				let specialistBoost = Math.floor(strongestSystem.output * 0.1);
        				strongestSystem.output += specialistBoost;
        				if (!this.specBoost) this.specBoost = {};
        				this.specBoost[this.specCurrClass] = { systemId: strongestSystem.id, boost: specialistBoost }; //what doDecrease gives back
        			}

        			this.specDelayCost = ship.turndelaycost; //what doDecrease gives back
        			ship.turncost = Math.round(ship.turncost * 100) / 100;
        			ship.turndelaycost = Math.round(ship.turndelaycost * 100) / 100;

        			//Turn Cost one level down the rulebook ladder - an Expert Navigator's step, applied after his (the
        			//server has already put it into ship.turncost). OFFICERS_PLAN.md §9.11; MIRROR of the server's case.
        			if (window.officers) ship.turncost = window.officers.turnCostLevelDown(ship.turncost);

        			if (ship.turndelaycost == 0.5) ship.turndelaycost = 0.25;
        			if (ship.turndelaycost == 0.66) ship.turndelaycost = 0.33;
        			if (ship.turndelaycost == 1) ship.turndelaycost = 0.5;
        			if (ship.turndelaycost == 1.5) ship.turndelaycost = 0.75;

        			break;

        		case 'Power'://Make front-end changes to Power output in Initial Orders phase.
        			let powerBoost = 0;
        			for (const system of valuesOf(ship.systems)) {
        				if (system instanceof Reactor) {
        					if (ship.shipSizeClass >= 3) powerBoost = 12;//Capital or larger	
        					if (ship.shipSizeClass == 2) powerBoost = 10;//HCV						
        					if (ship.shipSizeClass <= 1) powerBoost = 8;//MCV or lower							
        					system.output += powerBoost;
        				}
        			}
        			break;

        		case 'Sensor'://Make front-end changes to Scanner output in Initial Orders phase.
        			for (const system of valuesOf(ship.systems)) {

        				if (system instanceof Scanner) {
        					system.output += 1;
        				}
        			}
        			break;

        		case 'Targeting':
        			ship.toHitBonus += 0.6;
        			break;

        		case 'Thruster': //Make front-end changes to Engine efficiency in Initial Orders phase.
        			for (const system of valuesOf(ship.systems)) {

        				if (system instanceof Engine) {
        					//Never below 1, as on the server (SHIP_ENHANCEMENTS_PLAN.md D4) - an Advanced Engine
        					//Module may already have taken one step off. What was actually taken is remembered,
        					//so doDecrease gives back exactly that and an engine already at 1 is not raised to 2.
        					let cut = (system.boostEfficiency > 1) ? 1 : 0;
        					system.boostEfficiency -= cut;
        					system.hyachThrusterCut = cut;
        				}
        				if (system instanceof Thruster) {
        					system.output += 50; //Increase by nominal amount, 50 allows for any amount of thrust
        				}
        			}
        			break;

        		case 'Weapon':
        			for (const system of valuesOf(ship.systems)) {
        				//jumpEngine is a Weapon subclass with no damage at all (JUMP_POINTS_PLAN.md
        				//section 3.1); Hyach hulls carry one, and without this its tooltip gains a
        				//"Damage: undefined-undefined" line the moment Weapon specialists are allocated.
        				if (system instanceof window.Weapon && system.name !== "jumpEngine") {
        					let minDam = system.minDamage;
        					let maxDam = system.maxDamage;

        					if (minDam !== null && minDam > 0) minDam += 3; // null stays null (shown as before)
        					if (maxDam !== null && maxDam > 0) maxDam += 3;
        					system.data["Damage"] = "" + minDam + "-" + maxDam;
        				}
        			}
        			break;
        	}

        	this.refreshData();

        }

        /* The Engine / Maneuvering undo: the engine doUse boosted, by exactly that boost - not the "strongest" engine again
           (after the boost it may be another one) nor a boost recomputed from an output saved only by doUse. */
        undoEngineBoost(type: string) {
        	let saved = this.specBoost ? this.specBoost[type] : undefined;
        	if (!saved) return;
        	delete this.specBoost![type];
        	for (const system of valuesOf(this.ship.systems)) {
        		if (system.id === saved.systemId) system.output -= saved.boost;
        	}
        }

        doDecrease() { //decrease Specialist allocation in current phase.
        	this.getCurrClass();
        	if (this.specCurrClass == '') return false; //this would mean there are no Specialist classes whatsover!

        	this.currAllocatedSpec[this.specCurrClass] = "";
        	this.specAllocatedCount[this.specCurrClass] = 0;//Just for Status Window.
        	this.specDecreased[this.specCurrClass] = true;
        	this.specIncreased[this.specCurrClass] = false;

        	if (!this.isSecondUse(this.specCurrClass)) this.specTotal_used--; //Stage 26, as doUse
        	let ship = this.ship;

        	switch (this.specCurrClass) {
        		case 'Computer'://Make front-end changes to Computer Output
        			for (const system of valuesOf(ship.systems)) {

        				if (system instanceof HyachComputer) {
        					system.output -= 1;
        					system.restoreFiringBase(); //Stage 26: its reshuffle goes with it
        				}
        			}
        			break;

        		case 'Defence'://Make front-end changes to Defence
        			ship.forwardDefense += 2;
        			ship.sideDefense += 2;

        			for (const system of valuesOf(ship.systems)) {
        				if (typeof system.intercept === "number" && system.intercept > 0) {
        					let newIntercept = system.intercept * 5;
        					system.data["Intercept"] = "-" + newIntercept;
        				}
        			}
        			break;

        		case 'Engine':
        			this.undoEngineBoost(this.specCurrClass); //exactly the engine and boost doUse gave
        			break;

        		case 'Maneuvering':
        			this.undoEngineBoost(this.specCurrClass); //exactly the engine and boost doUse gave

        			ship.turncost = Math.round(ship.turncost * 100) / 100;
        			ship.turndelaycost = Math.round(ship.turndelaycost * 100) / 100;

        			if (window.officers) ship.turncost = window.officers.turnCostLevelUp(ship.turncost); //undo the one-level step

        			//the delay cost doUse found (a table back up sent 0.5 to 1 through its 0.25 step, and 0.25 / 0.33, which doUse leaves, up)
        			if (this.specDelayCost !== undefined) ship.turndelaycost = this.specDelayCost;
        			delete this.specDelayCost;

        			break;

        		case 'Power'://Make front-end changes to Power output in Initial Orders phase.
        			let powerBoost = 0;
        			for (const system of valuesOf(ship.systems)) {
        				if (system instanceof Reactor) {
        					if (ship.shipSizeClass >= 3) powerBoost = 12;//Capital or larger	
        					if (ship.shipSizeClass == 2) powerBoost = 10;//HCV						
        					if (ship.shipSizeClass <= 1) powerBoost = 8;//MCV or lower							
        					system.output -= powerBoost;
        				}
        			}
        			break;

        		case 'Sensor'://Make front-end changes to Scanner output in Initial Orders phase.
        			for (const system of valuesOf(ship.systems)) {

        				if (system instanceof Scanner) {
        					system.output -= 1;
        				}
        			}
        			break;

        		case 'Targeting':
        			ship.toHitBonus -= 0.6;
        			break;

        		case 'Thruster': //Make front-end changes to Engine efficiency in Initial Orders phase.
        			for (const system of valuesOf(ship.systems)) {

        				if (system instanceof Engine) {
        					//exactly what doUse took off; an allocation this page did not make (canDecrease also
        					//accepts a server-side specAllocatedCount) keeps the old +1
        					system.boostEfficiency += (system.hyachThrusterCut === undefined) ? 1 : system.hyachThrusterCut;
        					system.hyachThrusterCut = undefined;
        				}
        				if (system instanceof Thruster) {
        					system.output -= 50; //Increase by nominal amount, 50 allows for any amount of thrust
        				}
        			}
        			break;

        		case 'Weapon':
        			for (const system of valuesOf(ship.systems)) {
        				//jumpEngine is a Weapon subclass with no damage at all (JUMP_POINTS_PLAN.md
        				//section 3.1); Hyach hulls carry one, and without this its tooltip gains a
        				//"Damage: undefined-undefined" line the moment Weapon specialists are allocated.
        				if (system instanceof window.Weapon && system.name !== "jumpEngine") {
        					let minDam = system.minDamage;
        					let maxDam = system.maxDamage;

        					system.data["Damage"] = "" + minDam + "-" + maxDam;
        				}
        			}
        			break;
        	}

        	this.refreshData();
        }

        override refreshData() {
        	let classes = Object.keys(this.availableSpec);
        	let entryName = '';
        	let currType = '';
        	let usedList: string[] = [];
        	let ship = this.ship;

        	for (let i = 0; i < classes.length; i++) {
        		currType = classes[i] as string;
        		entryName = ' - ' + currType;

        		if (!this.specAllocatedCount[currType]) this.specAllocatedCount[currType] = 0; //Will show 1 if selected but not used, 0 if selected and used.
        		this.data[entryName] = Math.max(0, countOf(this.availableSpec, currType) - countOf(this.specAllocatedCount, currType));

        		if (this.availableSpec[currType] == 0 && (window.gamedata.turn == window.shipManager.getTurnPlaced(ship)) && window.gamedata.gamephase == -1) { //This way it's removed form list on Turn 1 whenever it's deselected.
        			delete this.data[entryName];
        		}

        		if (countOf(this.specAllocatedCount, currType) > 0) { //add entry showing which Specialists are being used this turn.
        			usedList.push(currType);
        		}
        	}

        	let totalSpecSelected = Object.values(this.availableSpec).reduce((accumulator: Any, currentValue: Any) => accumulator + currentValue, 0);
        	if ((window.gamedata.turn == window.shipManager.getTurnPlaced(ship)) && window.gamedata.gamephase == -1) { //Show Specialists selected in Turn 1 Initial Orders only, then change to showing Specilists used.
        		this.data["Specialists"] = totalSpecSelected + '/' + this.specTotal;
        	} else {
        		this.data["Specialists"] = this.specTotal - this.specTotal_used;
        	}

        	// If usedSpecialists is empty, set it to 'NONE'
        	if (usedList.length > 0) {
        		this.data["Specialists Used This Turn"] = usedList.join(', ');
        	} else {
        		delete this.data["Specialists Used This Turn"];
        	}

        	legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: ship, system: this });
        }

        override doIndividualNotesTransfer() {
        	this.individualNotesTransfer = {}; // Change to object for better key-value pairing
        	let specClasses = Object.keys(this.allSpec);

        	for (let i = 0; i < specClasses.length; i++) {
        		let currType = specClasses[i]!;

        		// Initialize the array for the current spec
        		this.individualNotesTransfer[currType] = [];

        		// Check specSelected for 'selected' and specUsed for 'allocated'
        		if (this.currSelectedSpec[currType] === 'selected') {
        			(this.individualNotesTransfer[currType] as number[]).push(1); // Push 1 if 'selected'
        		} else {
        			(this.individualNotesTransfer[currType] as number[]).push(0); // Push 0 otherwise
        		}

        		if (this.currAllocatedSpec[currType] === 'allocated') {
        			(this.individualNotesTransfer[currType] as number[]).push(2); // Push 2 if 'allocated'
        		} else {
        			(this.individualNotesTransfer[currType] as number[]).push(0); // Push 0 otherwise
        		}
        	}
        	return true;
        }

        override getDraftState(phase: number) {
        	if (this.draftStatePhases.indexOf(phase) === -1) return null;

        	let field = (phase === -1) ? this.currSelectedSpec : this.currAllocatedSpec;
        	let marker = (phase === -1) ? 'selected' : 'allocated';
        	let types: string[] = [];
        	for (let type in field) {
        		if (field[type] === marker) types.push(type);
        	}
        	if (!types.length) return null;
        	return (phase === -1) ? { selected: types } : { used: types };
        }

        override applyDraftState(state: DraftState | null | undefined) {
        	if (!state) return;

        	let shownClass = this.specCurrClass;   //doSelect / doUse act on the class the panel is showing
        	let i, type;
        	for (i = 0; Array.isArray(state.selected) && i < state.selected.length; i++) {
        		type = state.selected[i];
        		if (this.currSelectedSpec[type] === 'selected') continue;   //already picked
        		this.specCurrClass = type;
        		if (this.canSelect()) this.doSelect();
        	}
        	for (i = 0; Array.isArray(state.used) && i < state.used.length; i++) {
        		type = state.used[i];
        		if (this.currAllocatedSpec[type] === 'allocated') continue;   //already in effect
        		this.specCurrClass = type;
        		if (this.canUse()) this.doUse();
        	}
        	this.specCurrClass = shownClass;
        }

        override canSelectAnything() { //returns true if any AA points can currently be allocated
        	let toReturn = false;
        	let startingFrom = this.getCurrClass(); //so we know where we should stop checking
        	let lookingAt = startingFrom;
        	let seen = [startingFrom]; // ts-client-fixes: a class met again ends the round (legacy never ended when the start was not in the list)
        	do {
        		if (this.canSelect()) {
        			toReturn = true;
        		} else {
        			lookingAt = this.nextCurrClass();
        			if (seen.includes(lookingAt)) break;
        			seen.push(lookingAt);
        		}
        	} while ((toReturn != true) && (lookingAt != startingFrom));
        	return toReturn;
        }
    }
    /* Save Orders (SAVE_ORDERS_PLAN.md §1.4) - NOT the field-copy every other system uses. Using a
       Specialist changes the SHIP as well as this system (doUse: defence, reactor, scanner and engine
       output, the to-hit bonus, weapon damage readouts), so assigning `currAllocatedSpec` back would
       commit the Specialist while the client went on computing EW, power and hit chances without it.
       The draft therefore records WHICH Specialists were used this phase - exactly what the commit
       sends (`allocated`, code 2) - and the restore replays doUse() for each, behind canUse(), so every
       side effect lands the way the player's own click put it there. Initial Orders, Movement and
       Firing: the phases whose commit writes the notes (Pre-Firing's process() saves none). Movement
       (Stage 7) is where Engine, Maneuvering and Thruster may be used, and an Engine Specialist's thrust
       is what the restored moves were paid with.
       Deployment (Stage 6) keeps the PICKS instead - `selected`, code 1, the Deployment commit refuses
       without them - and replays doSelect() behind canSelect() the same way. */
    HyachSpecialists.prototype.draftStatePhases = [-1, 1, 2, 3];
    legacyPrototype(HyachSpecialists, ['constructor', 'getCurrClass', 'nextCurrClass', 'prevCurrClass', 'canSelect', 'canUnselect', 'canUse', 'canDecrease', 'isSecondUse', 'doSelect', 'doUnselect', 'doUse', 'undoEngineBoost', 'doDecrease', 'refreshData', 'doIndividualNotesTransfer', 'draftStatePhases', 'getDraftState', 'applyDraftState', 'canSelectAnything']);
    //endof HyachSpecialists


    class DiffuserTendril extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(DiffuserTendril, ['constructor']);
    class DiffuserTendrilFtr extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(DiffuserTendrilFtr, ['constructor']);
    class EnergyDiffuser extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(EnergyDiffuser, ['constructor']);



    class SelfRepair extends target.ShipSystem {
        declare ID?: number; // TYPE-ODDITY: never set by the server or the client, so setRepairPriority's `i != this.ID` is always true (refactor list)
        declare currentlyDisplayedSystem: number;
        declare outputDisplay: string | number;
        declare outputDoubled?: boolean;
        declare priorityChanges: Record<string, number>; // priority by system id ([] when empty)
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.data = Object.assign({}, this.data);
        }

        override initializationUpdate() {
        	if(this.outputDoubled) this.outputDisplay = this.output * 2;

        	return this;
        }

        override doIndividualNotesTransfer() { //prepare individualNotesTransfer variable - if relevant for this particular system
        	this.individualNotesTransfer = Array();
        	//every entry contains one system override, in format: systemID;overrideValue
        	let overridedArray = Object.keys(this.priorityChanges);
        	for (let i = 0; i < overridedArray.length; i++) {
        		let currSystem = overridedArray[i]!;
        		let currEntry = "";
        		currEntry += currSystem + ';' + this.priorityChanges[currSystem];
        		this.individualNotesTransfer.push(currEntry);
        	}
        	return true;
        }

        setOverride(systemID: number, overrideValue: number) { //set override of repair priority value of a system
        	this.priorityChanges[systemID] = overrideValue;
        }

        getCurrSystem() { //gets system ID of currently displayed system
        	if (this.currentlyDisplayedSystem == -1) { //not searched yet!
        		this.getNextSystem();//currentlyDisplayedSystem will be updated inside
        	}//else searched and either found or not found and no point in further searches
        	return this.currentlyDisplayedSystem;
        }

        getNextSystem() { //gets system ID of next damaged system
        	if (this.currentlyDisplayedSystem != -2) { //-2 means there's no point looking
        		let count = (this.ship.systems as ShipSystem[]).length; // a ship's systems array
        		// ts-client-fixes: an index at or past the end (the ship's systems changed under it) counts as nothing displayed.
        		// Legacy kept it as the start, which the wrap-around (back to 0 at count) never meets again: with nothing damaged
        		// the page froze. With something damaged the scan order is the same either way (from system 0).
        		if (this.currentlyDisplayedSystem >= count) this.currentlyDisplayedSystem = -1;
        		let searchID = this.currentlyDisplayedSystem;
        		let startID = searchID;
        		if (startID < 0) { //search up to last system in this case!
        			startID = count - 1;
        		}
        		do {
        			searchID++;
        			if (searchID >= count) searchID = 0;
        			let checkedSystem = (this.ship.systems as ShipSystem[])[searchID] as ShipSystem; // 0 <= searchID < count
        			if (checkedSystem.repairPriority == 0) continue; //this system cannot be repaired
        			//belongs here if is damaged or is on modified priorities list
        			if (searchID in this.priorityChanges) { //already modified
        				this.currentlyDisplayedSystem = searchID;
        				break;
        			} else {
        				//if Structure - skip if destroyed (can't be repaired anyway)
        				if ((checkedSystem.name == 'structure') && (window.shipManager.systems.isDestroyed(checkedSystem.ship, checkedSystem))) continue;
        				//if fitted to destroyed Structure - skip (can't be repaired anyway)
        				if ((checkedSystem.name != 'structure') && (checkedSystem.location != 0)) {
        					let stru = window.shipManager.systems.getStructureSystem(checkedSystem.ship, checkedSystem.location);
        					if (stru && window.shipManager.systems.isDestroyed(checkedSystem.ship, stru)) continue;
        				}
        				//is it damaged?
        				let damage = window.shipManager.systems.getTotalDamage(checkedSystem);
        				if (damage > 0) {
        					this.currentlyDisplayedSystem = searchID;
        					break;
        				}
        			}
        		} while (startID != searchID);
        	}//else searched and either found or not found and no point in further searches
        	if (this.currentlyDisplayedSystem == -1) this.currentlyDisplayedSystem = -2;//if nothing found - mark so further searches are skipped
        	return this.currentlyDisplayedSystem;
        }

        getCurrSystemDescription() { //gets description onmouseover for currently displayed system
        	let description = '';
        	if (this.currentlyDisplayedSystem >= 0) { //something is displayed!
        		let displayedSystem = (this.ship.systems as ShipSystem[])[this.currentlyDisplayedSystem] as ShipSystem; // TYPE-ODDITY: assumes currentlyDisplayedSystem (>= 0 here) is still a valid index
        		//first, ID name
        		description += displayedSystem.displayName;
        		description += ', ID ' + displayedSystem.id;
        		//Priority
        		let priority = displayedSystem.repairPriority;
        		if (this.currentlyDisplayedSystem in this.priorityChanges) if ((this.priorityChanges[this.currentlyDisplayedSystem] as number) >= 0) priority = this.priorityChanges[this.currentlyDisplayedSystem] as number; // checked with `in` above
        		description += ', priority ' + priority;
        		//current damage
        		description += ', dmg ' + window.shipManager.systems.getTotalDamage(displayedSystem) + '/' + displayedSystem.maxhealth;
        		//status (alive/destroyed)
        		if (window.shipManager.systems.isDestroyed(displayedSystem.ship, displayedSystem)) {
        			description += ' DESTROYED';
        		}
        	}
        	return description;
        }

        getCurrSystemIcon() { //gets description onmouseover for currently displayed system
        	let icon = '';
        	if (this.currentlyDisplayedSystem >= 0) { //something is displayed!
        		let displayedSystem = (this.ship.systems as ShipSystem[])[this.currentlyDisplayedSystem] as ShipSystem; // TYPE-ODDITY: assumes currentlyDisplayedSystem (>= 0 here) is still a valid index
        		if ((displayedSystem.iconPath != null) && (displayedSystem.iconPath != '')) {
        			icon = displayedSystem.iconPath;
        		} else {
        			icon = displayedSystem.name + '.png';
        		}
        		icon = './img/systemicons/' + icon;
        	}
        	return icon;
        }

        setRepairPriority(newPriority: number) { //sets priorityoverride for current system
        	if (this.currentlyDisplayedSystem >= 0) { //something is displayed!
        		this.priorityChanges[this.currentlyDisplayedSystem] = newPriority;
        		//propagate the change to ALL other self-repair systems on ship!
        		let count = (this.ship.systems as ShipSystem[]).length; // a ship's systems array
        		let i = 0;
        		for (i = 0; i < count; i++) if (i != this.ID) {
        			let displayedSystem = (this.ship.systems as ShipSystem[])[i] as ShipSystem; // i < count
        			if (displayedSystem.name == 'SelfRepair') {
        				(displayedSystem as SelfRepair).priorityChanges[this.currentlyDisplayedSystem] = newPriority; // name == 'SelfRepair'
        			}
        		}
        	}
        }

        override hasMaxBoost() {
        	if ((this.maxBoostLevel as number) > 0) { // TYPE-ODDITY: maxBoostLevel may be null (null > 0 is false)
        		return true;
        	} else {
        		return false;
        	}
        }
    }
    //Save Orders (SAVE_ORDERS_PLAN.md §1.4): the player's repair-priority overrides.
    SelfRepair.prototype.draftStateKeys = ['priorityChanges'];
    SelfRepair.prototype.draftStatePhases = [1];
    legacyPrototype(SelfRepair, ['constructor', 'initializationUpdate', 'doIndividualNotesTransfer', 'setOverride', 'draftStateKeys', 'draftStatePhases', 'getCurrSystem', 'getNextSystem', 'getCurrSystemDescription', 'getCurrSystemIcon', 'setRepairPriority', 'hasMaxBoost']);

    class ThirdspaceSelfRepair extends SelfRepair {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        getMaxBoost() {
        	return this.maxBoostLevel;
        }
    }
    legacyPrototype(ThirdspaceSelfRepair, ['constructor', 'getMaxBoost']);

    class BioDrive extends Engine {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BioDrive, ['constructor']);
    class BioThruster extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BioThruster, ['constructor']);


    class ShadowPilot extends CnC {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(ShadowPilot, ['constructor']);


    class PhasingDrive extends JumpEngine {
        constructor(json: WeaponData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(PhasingDrive, ['constructor']);



    class Bulkhead extends target.ShipSystem {
        declare outputDisplay: string | number;
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        /* Its readout is the boxes it has left - Bulkhead::getOutput, which the server sends as `output` in game. A static blueprint carries 0, so a lobby
           window showed 0: the figure is worked out here instead, as its health bar's (user request 2026-10-23). 0 falls through to the generic readout. */
        override initializationUpdate() {
        	this.outputDisplay = Math.max(0, (parseInt(this.maxhealth, 10) || 0) - window.damageManager.getDamage(this.ship, this));
        	return this;
        }
    }
    legacyPrototype(Bulkhead, ['constructor', 'initializationUpdate']);



    class PowerCapacitor extends target.ShipSystem {
        declare nominalOutput: number;
        declare powerCurr: number;
        declare rechargedThisTurn?: boolean;
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.data = Object.assign({}, this.data);
        }

        /*old version - regenerating power IN initial phase
        PowerCapacitor.prototype.initializationUpdate = function () {
        	// Needed because it can change during initial phase  
        	var effectiveOutput = this.powerCurr;
        	if (gamedata.gamephase == 1){//in Initial phase - add output to power available
        		effectiveOutput += this.output;
        		var boostCount = shipManager.power.getBoost(this);	
        		if(boostCount > 0){//boosted!
        			effectiveOutput += Math.round(this.output *0.5);
        		}
        	}else if (gamedata.gamephase > 1){//later phases - actually ADD power used by other systems - that's boosts that are already subtracted from power held!
        		//ACTUALLY only Engine and Sensors can have meaningful boosts; still, check everything except obvious exceptions
        		this.ship.systems.forEach(function (systemToCheck) {
        			if ( (systemToCheck.name != 'powerCapacitor') && (systemToCheck.name != 'reactor') ){ //checking these might end badly!
        				effectiveOutput += shipManager.power.countBoostPowerUsed(this.ship, systemToCheck);
        			}
        		}, this);
        	}
        	//can be more than maximum - but cannot HOLD more than maximum after Initial phase (server end takes care of that)
        	this.powerReq =  - effectiveOutput; //NEGATIVE VALUE - this system adds power to Reactor :)
        	return this;
        };
        */
        override initializationUpdate() {
        	// Needed because it can change during initial phase  
        	let effectiveOutput = this.powerCurr;
        	let regeneration = this.getRegeneration();
        	this.data["Power regeneration"] = regeneration;
        	let boostCount = window.shipManager.power.getBoost(this);
        	if (boostCount > 0) {//boosted!
        		regeneration -= 1; //system will automatically add boostlevel to output display in this case...
        	}
        	this.output = regeneration;
        	//Stage H3 follow-up: this turn's recharge is shown from the START of Initial Orders - see getTurnStartTopUp.
        	effectiveOutput += this.getTurnStartTopUp();
        	if (window.gamedata.gamephase > 1) {//later phases - actually ADD power used by other systems - that's boosts that are already subtracted from power held!
        		//ACTUALLY only Engine and Sensors can have meaningful boosts; still, check everything except obvious exceptions
        		(this.ship.systems as ShipSystem[]).forEach(function (this: PowerCapacitor, systemToCheck: ShipSystem) { // a ship's systems array
        			if ((systemToCheck.name != 'powerCapacitor') && (systemToCheck.name != 'reactor')) { //checking these might end badly!
        				effectiveOutput += window.shipManager.power.countBoostPowerUsed(this.ship, systemToCheck);
        			}
        		}, this);
        	}
        	//can be more than maximum - but cannot HOLD more than maximum after Initial phase (server end takes care of that)
        	this.powerReq = - effectiveOutput; //NEGATIVE VALUE - this system adds power to Reactor :)
        	return this;
        }

        getRegeneration() {
        	let regeneration = this.nominalOutput;
        	let boostCount = window.shipManager.power.getBoost(this);
        	if (boostCount > 0) {//boosted!
        		regeneration += Math.round(this.nominalOutput * 0.5);
        	}
        	if (this.active) regeneration += this.nominalOutput; //Double if weapons/shields have been shutdown.
        	return regeneration;
        }

        /* ⭐⭐ THE RECHARGE, SHOWN FROM THE START OF INITIAL ORDERS (HYPERSPACE_IMPROVEMENTS_PLAN.md Stage H3
           follow-up, user report 2026-09-18, game 4348).

           "New power is produced in the Initial Orders phase" - but the 2021 rework adds the recharge to the
           stored figure only at the COMMIT (doIndividualNotesTransfer posts balance + regeneration), so for the
           whole of Initial Orders the reactor showed LAST turn's leftovers. Anything drawn at the end of a turn
           - weapon fire, and from H3 the Vorlon jump-drive upkeep - therefore read as missing at the start of
           the next one, although the capacitor was about to refill: a Heavy Cruiser that paid 6 to hold its
           jump point opened the next turn on 26 instead of 32, every turn.

           This is how much of this turn's recharge fits before the cap - min(stored + recharge, max) - stored -
           shown on top of the stored power in Initial Orders only. It is 0:
             - outside Initial Orders (the recharge was banked at the commit and is IN powerCurr by then);
             - once this turn's recharge HAS been banked (rechargedThisTurn, from the server - a player who
               commits and then reloads while waiting would otherwise see it counted twice);
             - on a capacitor already at or above its maximum (never NEGATIVE: a damaged capacitor holding more
               than its shrunken maximum is not reduced by the display, only by the server's cap).

           ⚠️ SINCE THE H4 FOLLOW-UP (user ruling 2026-09-18, game 4348) THIS IS THE RECHARGE, FULL STOP:
           doIndividualNotesTransfer banks the balance as displayed, so the stored figure is what was LEFT after
           this turn's recharge and allocations, and a full capacitor no longer absorbs Initial Orders spending
           up to its recharge for free (which the first version of this deliberately preserved). The commit gate
           (getCapacitorShipsNegativePower) reads the same balance, so it cannot bank below zero. */
        getTurnStartTopUp() {
        	if (typeof window.gamedata === 'undefined' || window.gamedata.gamephase !== 1) return 0;
        	if (this.rechargedThisTurn) return 0;
        	let stored = this.powerCurr || 0;
        	let max = (this.powerMax === undefined || this.powerMax === null) ? stored : this.powerMax;
        	return Math.max(0, Math.min(stored + this.getRegeneration(), max) - stored);
        }

        override hasMaxBoost() {
        	return true;
        }

        getMaxBoost() {
        	return this.maxBoostLevel;
        }

        override doIndividualNotesTransfer() { //prepare individualNotesTransfer variable - if relevant for this particular system
        	this.individualNotesTransfer = Array();
        	//note power currently remaining ON REACTOR as charge held
        	let powerRemaining = window.shipManager.power.getReactorPower(this.ship, this);
        	/* ⭐⭐ HYPERSPACE_IMPROVEMENTS_PLAN.md §4 (Stage H3) - THE JUMP-POINT UPKEEP IS PUT BACK, AND
        	   THAT IS NOT A REFUND. This line is the whole reason the upkeep is charged exactly once.

        	   getReactorPower subtracts the upkeep (JumpEngine.getVortexUpkeepDraw) so the player can see
        	   what holding their jump point costs and cannot allocate it away - the commit gate names them
        	   if they try. But this function is not a display: what it returns becomes the capacitor's
        	   STORED power on the server (powerReceivedFromFrontEnd -> setPowerHeld), and the SERVER is what
        	   actually spends the upkeep, at the end of the turn, in JumpEngine::payVortexUpkeep. Leave the
        	   subtraction in here and the same power is taken twice - once by shrinking what is stored, and
        	   again by the closure sweep drawing from what is left.

        	   So: the reservation constrains the ALLOCATION, the power stays in the capacitor, and the
        	   server takes it. Exactly 0 on every other ship in the game - only a Vorlon drive opening or
        	   maintaining a jump point this turn (a blue exit included, from Stage H5) answers anything but 0. */
        	powerRemaining = powerRemaining + window.shipManager.power.getVortexUpkeepReserved(this.ship);
        	/* ⭐⭐ Stage H4 follow-up (user ruling 2026-09-18, game 4348) - THE CAPACITOR BANKS WHAT IS LEFT.
        	   The balance above already holds this turn's recharge, capped at the maximum (getTurnStartTopUp),
        	   so it is posted as it stands: min(stored + recharge, max) - allocations. "32 - 18 = 14 on turn 4,
        	   then 14 + 14 = 28 at the start of turn 5."
        	   It used to take the top-up back out and add the FULL recharge instead - the pre-H3 banking,
        	   min(stored - allocations + recharge, max) - which on a full or nearly full capacitor let Initial
        	   Orders spending up to the recharge cost nothing at all: 32 - 18 banked 28, and turn 5 opened on 32.
        	   The two agree whenever the recharge fits under the cap, which is why the H3 play test (upkeep only,
        	   added back above) never told them apart. */
        	powerRemaining = Math.min(powerRemaining, this.powerMax as number); // TYPE-ODDITY: unguarded here (NaN when absent), guarded above
        	//this.individualNotesTransfer.push(powerRemaining);
        	this.individualNotesTransfer = {
        		powerRemaining: powerRemaining,
        		doubled: this.active === true
        	};

        	return true;
        }

        override canActivate() {
        	if (window.gamedata.gamephase == 1 && !this.active) return true;

        	return false;
        }

        override canDeactivate() {
        	if (window.gamedata.gamephase == 1 && this.active) return true;

        	return false;
        }

        override doActivate() { // this.ship may be a fighter CRAFT here (SystemHost)
        	let ship = this.ship as SystemHost;
        	let flight = window.gamedata.getShip(ship.flightid);//Need to conver tto full ship info.
        	//If you boost one Shading field in a flight, boost them all.
        	if (ship) {
        		for (let i in ship.systems) {
        			let system = ship.systems[i]; //The fighter
        			if (window.shipManager.systems.isDestroyed(ship as Ship, system)) continue; // TYPE-ODDITY: on a fighter craft, the craft is passed as the ship
        			//jumpEngine joins RammingAttack as a Weapon-by-inheritance that is not a gun
        			//(JUMP_POINTS_PLAN.md section 3.1): the Vorlon capacitor takes weapons and shields
        			//offline, never the jump engine.
        			if (system.name == "eMShield" || system instanceof window.Weapon && system.name !== "RammingAttack" && system.name !== "jumpEngine") { //Is shading Field but not this one
        				system.power.push({ id: null, shipid: ship.id, systemid: system.id, type: 1, turn: window.gamedata.turn, amount: 0 });
        				system.reactivated = true; //To prevent it from immediately being powered back on.
        			}
        		}
        	}
        	this.active = true;
        	legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: flight, system: this });
        }

        override doDeactivate() { // this.ship may be a fighter CRAFT here (SystemHost)
        	let ship = this.ship as SystemHost;
        	let flight = window.gamedata.getShip(ship.flightid);//Need to conver tto full ship info.
        	//If you boost one Shading field in a flight, boost them all.
        	this.active = false;
        	if (ship) {
        		for (let i in ship.systems) {
        			let system = ship.systems[i]; //The fighter
        			if (window.shipManager.systems.isDestroyed(ship as Ship, system)) continue; // TYPE-ODDITY: on a fighter craft, the craft is passed as the ship
        			//jumpEngine joins RammingAttack as a Weapon-by-inheritance that is not a gun
        			//(JUMP_POINTS_PLAN.md section 3.1): the Vorlon capacitor takes weapons and shields
        			//offline, never the jump engine.
        			if (system.name == "eMShield" || system instanceof window.Weapon && system.name !== "RammingAttack" && system.name !== "jumpEngine") { //Is shading Field but not this one
        				window.shipManager.power.setOnline(ship as Ship, system); // TYPE-ODDITY: the craft on a fighter
        			}
        		}
        	}
        	legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: flight, system: this });
        }
    }
    legacyPrototype(PowerCapacitor, ['constructor', 'initializationUpdate', 'getRegeneration', 'getTurnStartTopUp', 'hasMaxBoost', 'getMaxBoost', 'doIndividualNotesTransfer', 'canActivate', 'canDeactivate', 'doActivate', 'doDeactivate']);

    class BSGHybrid extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(BSGHybrid, ['constructor']);


    class PlasmaBattery extends target.ShipSystem {
        declare powerStoredFront: number; // server default 0
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        override doIndividualNotesTransfer() { //prepare individualNotesTransfer variable - if relevant for this particular system
        	this.individualNotesTransfer = Array();
        	//note power currently remaining ON REACTOR as charge held, but no more than remaining structure - and split between batteries
        	let capacity = window.shipManager.systems.getRemainingHealth(this);
        	//an Expert Plasma Scientist's extra point, while the battery stands (OFFICERS_PLAN.md Stage 12; PlasmaBattery::getMaxCapacity)
        	if (capacity > 0 && window.officers) capacity += window.officers.batteryCapacityBonus(this.ship, this);
        	let reactorSurplus = window.shipManager.power.getReactorPower(this.ship, this);
        	for (const system of valuesOf(this.ship.systems)) {
        		if (system.displayName == "Plasma Battery") { //no point checking other systems
        			reactorSurplus -= system.powerStoredFront as number; // a Plasma Battery's (server default 0)
        		}
        	}

        	while ((this.powerStoredFront < capacity) && (reactorSurplus > 0)) {
        		this.powerStoredFront++; //increase charge
        		reactorSurplus--; //note reduced surplus
        		this.powerReq++; //mark as increased power usage, for further Batteries (if any)
        	}
        	this.individualNotesTransfer.push(this.powerStoredFront);
        	return true;
        }
    }
    legacyPrototype(PlasmaBattery, ['constructor', 'doIndividualNotesTransfer']);


    class ThirdspaceShieldGenerator extends target.ShipSystem {
        declare storedCapacity: number; // server default 0
        declare outputDisplay: string | number;
        declare presetCurrClass: string;
        declare shieldPresets: string[];
        declare totalOutput: number; // client-set
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.data = Object.assign({}, this.data);
        }

        override initializationUpdate() {
        	let ship = this.ship;
        	let shieldCount = 0;
        	let currentShieldHealth = 0;

        	for (let i = 0; i < (ship.systems as ShipSystem[]).length; i++) { // a ship's systems array
        		let system = (ship.systems as ShipSystem[])[i];

        		// Find total pool of shield energy
        		if (system instanceof window.ThirdspaceShield) {
        			shieldCount++;
        			currentShieldHealth += system.currentHealth;
        		}
        	}

        	let boostCount = window.shipManager.power.getBoost(this); //Find any boost.
        	if (shieldCount > 0) boostCount = boostCount * shieldCount; //Multiply boost count by number of shields.
        	this.totalOutput = this.output + boostCount; // Get total output. 		

        	if (window.gamedata.gamephase == 1) {
        		this.outputDisplay = this.storedCapacity;

        		if (this.storedCapacity == 0) {
        			this.outputDisplay = '-'; //'0' is not shown!
        		}
        		this.data["Current Output "] = this.totalOutput;	//Update this to help show player how much they've boosted, since outputDisplay used for transferring.
        		this.data["Current Shield Power "] = currentShieldHealth;
        		this.data["Boosted by "] = boostCount;
        	} else {
        		this.outputDisplay = this.totalOutput;
        		this.data["Current Output"] = this.totalOutput;
        		this.data["Current Shield Power "] = currentShieldHealth;
        	}

        	return this;
        }

        override hasMaxBoost() {
        	if ((this.maxBoostLevel as number) > 0) { // TYPE-ODDITY: maxBoostLevel may be null (null > 0 is false)
        		return true;
        	} else {
        		return false;
        	}
        }

        getCurrClass() { //get current preset for display; if none, find first!
        	if (this.presetCurrClass == '') {
        		let classes = this.shieldPresets; //
        		if (classes.length > 0) {
        			this.presetCurrClass = classes[0] as string; // after the length check
        		}
        	}
        	return this.presetCurrClass;
        }

        nextCurrClass() { //get next preset for display
        	this.getCurrClass();
        	if (this.presetCurrClass == '') return ''; //this would mean there are no presets whatsover!  Should never happen.
        	let classes = this.shieldPresets;
        	let currId = -1;
        	for (let i = 0; i < classes.length; i++) {
        		if (this.presetCurrClass == classes[i]) {
        			currId = i + 1;
        			break; //loop
        		}
        	}
        	if (currId < 0 || currId >= classes.length) currId = 0; // ts-client-fixes: not in the list -> the first (legacy: classes[-1], undefined)
        	this.presetCurrClass = classes[currId] as string;
        	return this.presetCurrClass;
        }

        prevCurrClass() { //get previous class for display.
        	this.getCurrClass();
        	if (this.presetCurrClass == '') return ''; //this would mean there are no presets whatsover!  Should never happen.

        	let classes = this.shieldPresets;
        	let currId = -1;
        	for (let i = 0; i < classes.length; i++) {
        		if (this.presetCurrClass == classes[i]) {
        			currId = i - 1;
        			break; //loop
        		}
        	}

        	if (currId < 0) currId = classes.length - 1;
        	this.presetCurrClass = classes[currId] as string; // TYPE-ODDITY: undefined only for an empty preset list


        	return this.presetCurrClass;
        }

        canSelect() {

        	this.getCurrClass();
        	if (this.presetCurrClass == '') return false;

        	return true;
        }

        doSelect() { //check if can increase rating for current class; can do if preallocated points are unused or allocated points are less than available
        	this.getCurrClass();
        	if (this.presetCurrClass == 'Equalise') {
        		this.doEqualise();
        	} else {
        		this.doPreset(this.presetCurrClass);
        	}

        	return;
        }

        doEqualise() { //Check if there is extra power still in Generator.

        	let totalShieldPool = 0;
        	let shieldsAvailable: Any[] = [];

        	let ship = this.ship;
        	for (let i = 0; i < (ship.systems as ShipSystem[]).length; i++) { // a ship's systems array
        		let system = (ship.systems as ShipSystem[])[i];

        		// Find total pool of shield energy
        		if (system instanceof window.ThirdspaceShield) {
        			if (window.shipManager.systems.isDestroyed(ship, system)) continue; // Shield is destroyed.			
        			totalShieldPool += system.currentHealth; // Add each shield's current health to the overall pool of shield energy.
        			shieldsAvailable.push(system); // ts-client-fixes: zeroed below, once the energy is sure to be redistributed
        		}
        	}

        	totalShieldPool += this.storedCapacity;//Add anything currently in Generator.
        	// ts-client-fixes: legacy zeroed every shield and the Generator before this check (and, in doPreset, before
        	// the destroyed-priority-shield return), so with at most one live shield the energy was lost
        	if (!(totalShieldPool > 0 && shieldsAvailable.length > 1)) return;
        	for (const shield of shieldsAvailable) shield.currentHealth = 0;
        	this.storedCapacity = 0;

        	// Now distribute accordingly!
        	if (totalShieldPool > 0 && shieldsAvailable.length > 1) { // There is energy to distribute, and shields to distribute to!
        		let shieldsToCharge = shieldsAvailable.slice(); // Create a copy of the shieldsAvailable array

        		while (totalShieldPool > 0 && shieldsToCharge.length > 0) {
        			let noOfShields = shieldsToCharge.length;
        			let amountEachShield = Math.floor(totalShieldPool / noOfShields);

        			// Break the loop if the remaining energy is too small to be meaningfully distributed
        			if (amountEachShield < 1) {
        				break;
        			}

        			let remainingShieldPool = 0;

        			for (let j = 0; j < shieldsToCharge.length; j++) {
        				let shield = shieldsToCharge[j];
        				let shieldHeadRoom = shield.maxhealth - shield.currentHealth;
        				let amountToAdd = Math.min(amountEachShield, shieldHeadRoom);

        				shield.currentHealth += amountToAdd;
        				totalShieldPool -= amountToAdd;

        				if (amountToAdd < amountEachShield) {
        					remainingShieldPool += amountEachShield - amountToAdd;
        				}
        			}

        			// Remove fully charged shields from the shieldsToCharge array
        			shieldsToCharge = shieldsToCharge.filter(shield => shield.maxhealth > shield.currentHealth);


        		}

        		// Distribute any remaining energy (if totalShieldPool is less than the number of shields)
        		if (totalShieldPool > 0) {
        			for (let j = 0; j < shieldsToCharge.length; j++) {
        				let shield = shieldsToCharge[j];
        				let amountToAdd = Math.min(1, totalShieldPool); // Distribute 1 unit at a time
        				shield.currentHealth += amountToAdd;
        				totalShieldPool -= amountToAdd;
        				if (totalShieldPool <= 0) break;
        			}
        		}
        	}
        }

        doPreset(presetCurrClass: Any) { // Check if there is extra power still in Generator.
        	let totalShieldPool = 0;
        	let shieldsAvailable: Any[] = [];
        	let priorityShield = null; // Single priority shield
        	let reinforceLocation: Any = -1;

        	//Note which shield we are reinforcing.	
        	if (presetCurrClass == 'Forward') reinforceLocation = 'F';
        	if (presetCurrClass == 'Starboard') reinforceLocation = 'R';
        	if (presetCurrClass == 'Aft') reinforceLocation = 'A';
        	if (presetCurrClass == 'Port') reinforceLocation = 'L';
        	if (presetCurrClass == 'ForwardPort') reinforceLocation = 'FP';
        	if (presetCurrClass == 'ForwardStarboard') reinforceLocation = 'FS';
        	if (presetCurrClass == 'AftPort') reinforceLocation = 'AP';
        	if (presetCurrClass == 'AftStarboard') reinforceLocation = 'AS';

        	let ship = this.ship;
        	// Find total pool of shield energy		 	
        	for (let i = 0; i < (ship.systems as ShipSystem[]).length; i++) { // a ship's systems array
        		let system = (ship.systems as ShipSystem[])[i];
        		if (system instanceof window.ThirdspaceShield) {
        			if (system.side == reinforceLocation && window.shipManager.systems.isDestroyed(ship, system)) return; // Priority Shield is destroyed, cannot reinforce!				
        			if (window.shipManager.systems.isDestroyed(ship, system)) continue; //Non-priority Shield is destroyed.			
        			totalShieldPool += system.currentHealth; // Add each shield's current health to the overall pool of shield energy.
        			shieldsAvailable.push(system); // ts-client-fixes: zeroed below, once the energy is sure to be redistributed
        		}
        	}

        	totalShieldPool += this.storedCapacity;//Add anything currently in Generator.
        	// ts-client-fixes: legacy zeroed every shield and the Generator before this check (and, in doPreset, before
        	// the destroyed-priority-shield return), so with at most one live shield the energy was lost
        	if (!(totalShieldPool > 0 && shieldsAvailable.length > 1)) return;
        	for (const shield of shieldsAvailable) shield.currentHealth = 0;
        	this.storedCapacity = 0;

        	// Now distribute accordingly!
        	if (totalShieldPool > 0 && shieldsAvailable.length > 1) { // There is energy to distribute and more than one shield!
        		let shieldsToCharge = shieldsAvailable.slice(); // Create a copy of the shieldsAvailable array
        		let priorityShieldFound = false;

        		while (totalShieldPool > 0 && shieldsToCharge.length > 0) {
        			let noOfShieldsToCharge = shieldsToCharge.length;
        			let totalUnits = (priorityShieldFound ? noOfShieldsToCharge : noOfShieldsToCharge + 2);
        			let amountEachShield = Math.floor(totalShieldPool / totalUnits);
        			let prioritisedAmount = amountEachShield * 3;
        			let remainingShieldPool = 0;

        			// ts-client-fixes: legacy broke only on `totalShieldPool < noOfShieldsToCharge`. With an even share of 0 and a pool of
        			// n to n+1, a pass that marks the priority shield lets the next one share by n - but with no priority shield left to
        			// mark (none on the preset's side, a preset not in the side map, or it is already full) nothing ever changed and the
        			// loop never ended. Break there too; the loop below hands the rest out one point at a time.
        			let priorityStillToMark = !priorityShieldFound && shieldsToCharge.some(shield => shield.side == reinforceLocation);
        			if (amountEachShield < 1 && (totalShieldPool < noOfShieldsToCharge || !priorityStillToMark)) {
        				// If the remaining energy is too small to be meaningfully distributed, break the loop
        				break;
        			}

        			for (let j = 0; j < shieldsToCharge.length; j++) {
        				let shield = shieldsToCharge[j];
        				let amountToAdd = amountEachShield;

        				if (shield.side == reinforceLocation && !priorityShieldFound) { // This is the shield to reinforce!
        					amountToAdd = prioritisedAmount;
        					priorityShield = shield; // Mark which shield is a priority.
        					priorityShieldFound = true;
        				}

        				let shieldHeadRoom = shield.maxhealth - shield.currentHealth;
        				amountToAdd = Math.min(amountToAdd, shieldHeadRoom);

        				shield.currentHealth += amountToAdd;
        				totalShieldPool -= amountToAdd;

        				if (amountToAdd < amountEachShield) {
        					remainingShieldPool += amountEachShield - amountToAdd;
        				}
        			}

        			// Remove fully charged shields from the shieldsToCharge array
        			shieldsToCharge = shieldsToCharge.filter(shield => shield.maxhealth > shield.currentHealth);

        		}

        		// Distribute any remaining energy (if totalShieldPool is less than the number of shields)
        		if (totalShieldPool > 0) {
        			for (const shield of shieldsToCharge) {
        				let amountToAdd = Math.min(1, totalShieldPool); // Distribute 1 unit at a time
        				shield.currentHealth += amountToAdd;
        				totalShieldPool -= amountToAdd;
        				if (totalShieldPool <= 0) break;
        			}
        		}
        		// ts-client-fixes: what one pass leaves (only when the break above stopped with no priority shield to mark, the pool
        		// between n and n + 2) goes out a point at a time to the shields with room, until the pool or the room runs out.
        		while (totalShieldPool > 0) {
        			let gave = false;
        			for (const shield of shieldsToCharge) {
        				if (shield.currentHealth >= shield.maxhealth) continue;
        				shield.currentHealth += 1;
        				totalShieldPool -= 1;
        				gave = true;
        				if (totalShieldPool <= 0) break;
        			}
        			if (!gave) break;
        		}
        	}
        }
    }
    /* Save Orders (SAVE_ORDERS_PLAN.md §1.4): the energy not yet given to a shield. Every point a
       ThirdspaceShield takes or gives back moves through here (defensive.js doIncrease / doDecrease),
       so restoring the shields without it would leave the commit's "unallocated shield energy" check
       reading the load-time figure. ThoughtShieldGenerator inherits it. */
    ThirdspaceShieldGenerator.prototype.draftStateKeys = ['storedCapacity'];
    ThirdspaceShieldGenerator.prototype.draftStatePhases = [1];
    legacyPrototype(ThirdspaceShieldGenerator, ['constructor', 'initializationUpdate', 'draftStateKeys', 'draftStatePhases', 'hasMaxBoost', 'getCurrClass', 'nextCurrClass', 'prevCurrClass', 'canSelect', 'doSelect', 'doEqualise', 'doPreset']);

    class ThoughtShieldGenerator extends ThirdspaceShieldGenerator {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        override onTurnOff(ship: Ship) {
        	for (const system of valuesOf(ship.systems)) {
        		if (system.name == 'ThoughtShield') {
        			system.currentHealth = 0;  // Shut it down.
        		}
        	}
        }

        override onTurnOn(ship: Ship) {
        	let CnCvalue = 1;
        	let CnC = window.shipManager.systems.getSystemByName(ship, "cnC");
        	let CnC2 = window.shipManager.systems.getSystemByName(ship, "SecondaryCnC");

        	if (window.shipManager.systems.isDestroyed(ship, CnC2)) CnCvalue = 0.5;//50% if Secondary CnC is destroyed.        
        	if (window.shipManager.systems.isDestroyed(ship, CnC)) CnCvalue = 0;//0% if CnC is destroyed.

        	for (const system of valuesOf(ship.systems)) {

        		if (system.name == 'ThoughtShield') {
        			system.currentHealth = Math.round((system.baseRating as number) * CnCvalue); //Power back up (TYPE-ODDITY: ThoughtShield carries baseRating)
        		}
        	}
        }
    }
    legacyPrototype(ThoughtShieldGenerator, ['constructor', 'onTurnOff', 'onTurnOn']);

    class ShadingField extends target.ShipSystem {
        declare outputDisplay: string | number;
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.defensiveType = "Shield";
        }

        override initializationUpdate() {
        	if (this.active) {
        		this.outputDisplay = "SHADE";
        	} else {
        		this.outputDisplay = this.output;
        	}
        	let power = this.powerReq;

        	if (window.gamedata.gamephase == -1) {
        		let ship = this.ship;
        		if (window.shipManager.power.isOfflineOnTurn(ship, this, window.gamedata.turn)) this.active = false;
        	}

        	if (power == 0) {
        		this.data["Power Used"] = 'None';
        	} else {
        		this.data["Power Used"] = this.powerReq;
        	}
        	return this;
        }

        override getDefensiveHitChangeMod(target: Ship, shooter: Ship, weapon: Weapon) {
        	if (target.flight) {
        		if (this.active) {
        			return this.output; //No modifiers for fighters, just return basic output.			
        		} else {
        			return 0;
        		}
        	} else {
        		return this.getOutput(target, this);
        	}
        }

        override canActivate() {
        	let ship = this.ship;
        	if (window.gamedata.gamephase == -1 && !this.active && !window.shipManager.power.isOfflineOnTurn(ship, this, window.gamedata.turn)) return true;

        	return false;
        }

        override canDeactivate() {
        	if (window.gamedata.gamephase == -1 && this.active) return true;

        	return false;
        }

        override doActivate() { // this.ship may be a fighter CRAFT here (SystemHost)
        	let ship = this.ship as SystemHost;
        	if (ship.fighter) {
        		let flight = window.gamedata.getShip(ship.flightid);//Need to conver tto full ship info.
        		//If you boost one Shading field in a flight, boost them all.
        		if (flight) {
        			for (let i in flight.systems) {
        				let system = getSystemAt(flight, i); //The fighter
        				if (!window.shipManager.systems.isDestroyed(ship as unknown as Ship, getSystemAt(flight, i))) { // TYPE-ODDITY: passes the CRAFT as the ship (no `flight`, so isDestroyed skips its flight branch)
        					for (const fighterSystem of valuesOf(system.systems)) { //The fighter's systems.
        						if (fighterSystem.name == "ShadingField") { //Is shading Field but not this one
        							if (!fighterSystem.active) { //Is not boosted.
        								fighterSystem.active = true; //Set boost marker for notes.										
        							}
        						}

        					}
        				}
        			}
        			legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: flight, system: this });
        		}
        	} else {
        		this.active = true;
        	}
        }

        override doDeactivate() { // this.ship may be a fighter CRAFT here (SystemHost)
        	let ship = this.ship as SystemHost;
        	if (ship.fighter) {
        		let flight = window.gamedata.getShip(ship.flightid);//Need to conver tto full ship info.
        		//If you boost one Shading field in a flight, boost them all.
        		if (flight) {
        			for (let i in flight.systems) {
        				let system = getSystemAt(flight, i); //The fighter
        				if (!window.shipManager.systems.isDestroyed(ship as unknown as Ship, getSystemAt(flight, i))) { // TYPE-ODDITY: passes the CRAFT as the ship (no `flight`, so isDestroyed skips its flight branch)
        					for (const fighterSystem of valuesOf(system.systems)) { //The fighter's systems.
        						if (fighterSystem.name == "ShadingField") { //Is shading Field but not this one
        							if (fighterSystem.active) { //Is boosted.
        								fighterSystem.active = false; //Set boost marker for notes.										
        							}
        						}

        					}
        				}
        			}
        			legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: flight, system: this });
        		}
        	} else {
        		this.active = false;
        	}
        }

        override doIndividualNotesTransfer(): undefined {

        	if (window.gamedata.gamephase == -1) {
        		let active = this.active; //Was shaded this turn.		
        		this.individualNotesTransfer = Array();
        		if (active) {
        			this.individualNotesTransfer.push(1);
        		}
        	}
        }

        getOutput(ship: Ship, system: ShipSystem) {
        	if (!system) {
        		console.log("ERROR: getOutput system missing");
        		console.trace();
        	}

        	if (window.shipManager.systems.isDestroyed(ship, system))
        		return 0;

        	if (window.shipManager.power.isOffline(ship, system))
        		return 0;

        	let output = system.output;
        	output = output + system.outputMod;	//Mod is negative.	
        	if (this.active && !ship.flight) output = output * 2; //Boosted ships get double output.	
        	output = Math.max(0, output); //output cannot be negative!

        	return output;
        }

        //A flight carries a Shading Field on EVERY fighter, but the server only ever tracks detection
        //state on the FIRST fighter's copy: checkStealth resolves it via FighterFlight::getSystemByName
        //(first match, destroyed fighters NOT skipped) and writes its notes against that one system id.
        //Every other copy keeps the class default detected=true. So detection MUST be read from this one
        //instance, and it must NOT skip destroyed fighters - shipManager.systems.getSystemByName does skip
        //them, so it would drift onto a default-valued copy once the first fighter dies.
        getFlightField(ship: Ship) {
        	for (const fighter of valuesOf(ship.systems)) {
        		if (!fighter.fighter) continue;

        		for (const system of valuesOf(fighter.systems)) {
        			if (system.name == "ShadingField") return system;
        		}
        	}

        	return null;
        }

        //Collective shading: if one Shading Field is active they all are, and vice versa, so losing one
        //fighter's field does not unshade the flight - only once EVERY field is destroyed or offline does
        //shading stop. getSystemListByName already excludes destroyed fighters' systems.
        flightHasLiveField(ship: Ship) {
        	let fields = window.shipManager.systems.getSystemListByName(ship, "ShadingField");
        	for (let i = 0; i < fields.length; i++) {
        		if (!window.shipManager.power.isOffline(ship, fields[i])) return true;
        	}

        	return false;
        }

        /*What the server's checkStealthNextPhase (baseSystems.php) will record when the
          Deployment/Pre-Turn phase advances, judged against the CURRENT Shading Mode toggle:
          an unshaded ship is marked detected by every enemy team, a shaded one only by teams
          with a unit inside 15 hexes and line of sight. Called only through
          shipManager.getStealthToggleForecast, which owns the phase/ownership gating - this
          function just states the rule.*/
        override forecastDetectionTorvalus(ship: Ship, detection = 15) {
        	//A field that cannot work at all can't shade, whatever the toggle says.
        	if (ship.flight) {
        		if (!this.flightHasLiveField(ship)) return true;
        	} else {
        		if (window.shipManager.systems.isDestroyed(ship, this)) return true;
        		if (window.shipManager.power.isOffline(ship, this)) return true;
        	}

        	/*Read the toggle off THIS copy, not the canonical first-fighter field isDetectedTorvalus
        	  uses: detection state is only ever written to the first field, but Shading Mode is set on
        	  every live copy (doActivate/doDeactivate) and each fighter persists its own Shaded note.
        	  Callers reach this through shipManager.systems.getSystemByName, which skips dead fighters,
        	  so this is always a field the player's toggle actually touched.*/
        	if (!this.active) return true; //Not shaded: the server marks it detected by every enemy team.

        	//Shaded: flat 15 hex range, scanner ratings play no part (server: ShadingField::isDetected).
        	return window.shipManager.isDetectedByAnyEnemy(ship, function () { return detection; });
        }

        override isDetectedTorvalus(ship: Ship, detection = 15) {
        	if (window.gamedata.gamephase == -1 && window.gamedata.turn == 1) return true;  //Do not hide in Turn 1 Deployment Phase.
        	if (window.shipManager.isDestroyed(ship)) return true;//It's blown up, assume revealed.

        	//A flight tracks detection on the first fighter's field ONLY, so re-resolve it here rather than
        	//trusting whichever copy the caller happened to find - every other copy holds the class default
        	//detected=true and would read as permanently revealed.
        	let field = (ship.flight && this.getFlightField(ship)) || this;

        	if (field.detected === true) return true; // Fallback support for boolean legacy saves
        	let myTeam = window.gamedata.getPlayerTeam();
        	if (Array.isArray(field.detectedNew) && field.detectedNew.includes(myTeam as number)) return true; // Already detected by our team.

        	if (myTeam === undefined) { // A third player viewing, only show detected ships if ALL teams can see them
        		let enemyTeams: number[] = [];
        		for (const slot of Object.values(window.gamedata.slots || {})) {
        			if (slot.team !== ship.team && enemyTeams.indexOf(slot.team) === -1) {
        				enemyTeams.push(slot.team);
        			}
        		}

        		let allOthersDetected = (enemyTeams.length > 0);
        		for (const teamId of enemyTeams) {
        			if (!Array.isArray(field.detectedNew) || field.detectedNew.indexOf(teamId) === -1) {
        				allOthersDetected = false;
        				break;
        			}
        		}

        		if (allOthersDetected) return true;
        	}

        	if (ship.flight) {
        		//Judge shading flight-wide, not on the single (first-fighter) instance we read detection
        		//from - see flightHasLiveField.
        		if (!this.flightHasLiveField(ship)) return true;
        	} else {
        		if (window.shipManager.systems.isDestroyed(ship, this)) return true;
        		if (window.shipManager.power.isOffline(ship, this)) return true;
        	}

        	/* //Check server side at end of Movement/After Transverse Jump
        	if (gamedata.gamephase != 3 && gamedata.gamephase != 5) return false;  //Cannot only try to detect at start of Firing Phase (and Initial Phase should be handled on server via detected value).

        	// Check all enemy ships to see if any can detect this ship
        	for (const otherShip of gamedata.ships) {
        		if (otherShip.team === ship.team) continue; // Skip friendly ships
        		if (gamedata.isTerrain(otherShip.shipSizeClass, otherShip.userid)) continue; //Skip Terrain 
        		if (shipManager.isDestroyed(otherShip)) continue; //Skip destroyed

        		let totalDetection = detection; //Shading Field detection range is always 15.

        		// Get distance to the stealth ship and check line of sight
        		const distance = parseFloat(mathlib.getDistanceBetweenShipsInHex(ship, otherShip));
        		var loSBlocked = false;
        		//var blockedLosHex = weaponManager.getBlockedHexes(); //Check if there are any hexes that block LoS
        		var blockedLosHex = gamedata.blockedHexes; //Are there any blocked hexes, no point checking if no.			
        		var shipPos = shipManager.getShipPosition(ship);
        		var otherShipPos = shipManager.getShipPosition(otherShip);
        		loSBlocked = mathlib.isLoSBlocked(shipPos, otherShipPos, blockedLosHex); // True is LoSBlocked          

        		// If within detection range, the ship is revealed
        		if (distance <= totalDetection && !loSBlocked) { //In range and LoS not blocked.
        			this.detected = true;
        			return true; //Just return, if one ship can see the stealthed ship then all can.
        		}
        	}
        	*/
        	// No one detected the ship
        	return false;
        }
    }
    //Save Orders (SAVE_ORDERS_PLAN.md §1.4, Stage 6): the Pre-Turn toggle (flight-wide on fighters, kept per
    //fighter as it is set).
    ShadingField.prototype.draftStateKeys = ['active'];
    ShadingField.prototype.draftStatePhases = [-1];
    legacyPrototype(ShadingField, ['constructor', 'initializationUpdate', 'getDefensiveHitChangeMod', 'canActivate', 'canDeactivate', 'doActivate', 'doDeactivate', 'doIndividualNotesTransfer', 'draftStateKeys', 'draftStatePhases', 'getOutput', 'getFlightField', 'flightHasLiveField', 'forecastDetectionTorvalus', 'isDetectedTorvalus']);


    class FtrPetals extends target.ShipSystem {
        declare outputDisplay: string | number;
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }

        //As well as usualy places this is also called from systemFactory.js so tooltip updates on hover without having to open shipwindow - DK
        override initializationUpdate() { // this.ship may be a fighter CRAFT here (SystemHost)
        	if (this.active) {
        		this.outputDisplay = "OPEN";
        		let ship = this.ship as unknown as Fighter; // FtrPetals is fighter-only: always the craft
        		let flight = window.gamedata.getShip(ship.flightid);//Need to convert to full ship info.

        		//Incredibly specific here, but it avoids alot of issues trying to pass effects from server
        		if (ship.name == "VorlonHeavyFighterFlight") {
        			flight.forwardDefense = 8;
        			flight.sideDefense = 10;
        			flight.freethrust = 16;
        			ship.armour[2] = 1; //Reduce side armour of fighters
        			ship.armour[3] = 1; //Reduce side armour of fighters			
        		} else if (ship.name == "VorlonAssaultFighterFlight") {
        			flight.forwardDefense = 11;
        			flight.sideDefense = 13;
        			flight.freethrust = 15;
        			ship.armour[2] = 2; //Reduce side armour of fighters
        			ship.armour[3] = 2; //Reduce side armour of fighters
        		}
        	} else {
        		this.outputDisplay = "-";
        		let ship = this.ship as unknown as Fighter; // FtrPetals is fighter-only: always the craft
        		let flight = window.gamedata.getShip(ship.flightid);//Need to convert to full ship info.			
        		//Incredibly specific here, but it avoids alot of issues trying to pass effects from server
        		if (ship.name == "VorlonHeavyFighterFlight") {
        			flight.forwardDefense = 7;
        			flight.sideDefense = 9;
        			flight.freethrust = 14;
        			ship.armour[2] = 3; //Reduce side armour of fighters
        			ship.armour[3] = 3; //Reduce side armour of fighters			
        		} else if (ship.name == "VorlonAssaultFighterFlight") {
        			flight.forwardDefense = 10;
        			flight.sideDefense = 12;
        			flight.freethrust = 13;
        			ship.armour[2] = 4; //Reduce side armour of fighters
        			ship.armour[3] = 4; //Reduce side armour of fighters
        		}
        	}

        	this.data["Power Used"] = 'None';

        	return this;
        }

        override canActivate() {
        	if (window.gamedata.gamephase == 1 && !this.active) return true;

        	return false;
        }

        override canDeactivate() {
        	if (window.gamedata.gamephase == 1 && this.active) return true;

        	return false;
        }

        override doActivate() { // this.ship may be a fighter CRAFT here (SystemHost)
        	let ship = this.ship as SystemHost;
        	let flight = window.gamedata.getShip(ship.flightid);//Need to conver tto full ship info.
        	//If you boost one Petals in a flight, boost them all.
        	if (flight) {
        		for (let i in flight.systems) {
        			let system = getSystemAt(flight, i); //The fighter	
        			if (!window.shipManager.systems.isDestroyed(ship as unknown as Ship, getSystemAt(flight, i))) { // TYPE-ODDITY: passes the CRAFT as the ship (no `flight`, so isDestroyed skips its flight branch)
        				for (const fighterSystem of valuesOf(system.systems)) { //The fighter's systems.
        					if (fighterSystem.name == "FtrPetals") { //Is shading Field but not this one
        						if (!fighterSystem.active) { //Is not boosted.
        							fighterSystem.active = true; //Set boost marker for notes.										
        						}
        					}

        				}
        			}
        		}

        		legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: flight, system: this });
        	}

        }

        override doDeactivate() { // this.ship may be a fighter CRAFT here (SystemHost)
        	let ship = this.ship as SystemHost;
        	let flight = window.gamedata.getShip(ship.flightid);//Need to conver tto full ship info.
        	//If you boost one Petals in a flight, boost them all.
        	if (flight) {
        		for (let i in flight.systems) {
        			let system = getSystemAt(flight, i); //The fighter			
        			if (!window.shipManager.systems.isDestroyed(ship as unknown as Ship, getSystemAt(flight, i))) { // TYPE-ODDITY: passes the CRAFT as the ship (no `flight`, so isDestroyed skips its flight branch)
        				for (const fighterSystem of valuesOf(system.systems)) { //The fighter's systems.
        					if (fighterSystem.name == "FtrPetals") { //Is shading Field but not this one
        						if (fighterSystem.active) { //Is  boosted.
        							fighterSystem.active = false; //Set boost marker for notes.	

        						}
        					}
        				}
        			}
        		}

        		legacyBareGlobal('webglScene').customEvent('SystemDataChanged', { ship: flight, system: this });
        	}
        }

        override doIndividualNotesTransfer(): undefined {

        	if (window.gamedata.gamephase == 1) {
        		let active = this.active; //Was shaded this turn.
        		this.individualNotesTransfer = Array();
        		if (active) {
        			this.individualNotesTransfer.push(1);
        		}
        	}
        }
    }
    //Save Orders (SAVE_ORDERS_PLAN.md §1.4): the flight-wide toggle, kept per fighter as it is set.
    FtrPetals.prototype.draftStateKeys = ['active'];
    FtrPetals.prototype.draftStatePhases = [1];
    legacyPrototype(FtrPetals, ['constructor', 'initializationUpdate', 'canActivate', 'canDeactivate', 'doActivate', 'doDeactivate', 'doIndividualNotesTransfer', 'draftStateKeys', 'draftStatePhases']);


    class MineControllerDEW extends target.ShipSystem {
        declare FCRefreshed?: boolean; // client-set
        declare allocatedRanges: Any;
        declare currClass: string; // TYPE-ODDITY: undefined after next/prevCurrClass when the current class is not among the keys (classes[-1]); it then indexes the "undefined" key, as legacy
        declare currWeaponId?: number | string | null; // a weapon id (client-set)
        declare multiTargetEnabled: boolean;
        declare validTargets?: string[] | null;
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	this.allocatedRanges = Object.assign({}, this.allocatedRanges);
        	this.data = Object.assign({}, this.data);
        }

        override initializationUpdate() {
        	let ship = this.ship;

        	if (window.gamedata.gamephase == -2 && !this.FCRefreshed) {//Buying phase, need to set FC for DEW weapons in Front End only.
        		this.refreshFireControl();
        	}

        	this.refreshData();
        	return this
        }

        refreshFireControl() { //refresh description to show correct values

        	let ship = this.ship;
        	for (const weapon of valuesOf(ship.systems)) {
        		if (weapon instanceof window.Weapon && weapon.name !== "RammingAttack") {
        			if (weapon.fireControl[0] !== null) weapon.fireControl[0] = weapon.fireControl[0] + this.data["Accuracy"];
        			if (weapon.fireControl[1] !== null) weapon.fireControl[1] = weapon.fireControl[1] + this.data["Accuracy"];
        			if (weapon.fireControl[2] !== null) weapon.fireControl[2] = weapon.fireControl[2] + this.data["Accuracy"];
        		}
        	}
        	this.FCRefreshed = true;
        }

        getCurrClass() { //get current FC class for display; if none, find first!
        	if (this.currClass == '') {
        		let classes = Object.keys(this.getCurrAllocations() || {});
        		if (classes.length > 0) {
        			this.currClass = classes[0] as string;
        		}
        	}
        	return this.currClass;
        }

        // Returns the {shipType: range} object the UI is currently editing.
        // In single-target mode this IS this.allocatedRanges. In multi mode it is allocatedRanges[currWeaponId].
        getCurrAllocations() {
        	if (this.hasMultiTarget()) {
        		this.ensureMultiAllocatedShape();
        		let wid = this.getCurrWeaponId();
        		if (wid == null) return null;
        		return this.allocatedRanges[wid];
        	}
        	return this.allocatedRanges;
        }

        canIncrease() { //check if can increase rating for current class; can do if preallocated points are unused or allocated points are less than available
        	//always needs to check that allocated are less than maximum and allocated total is less than total maximum
        	let ship = this.ship;
        	let spawned = Number(ship.spawned);
        	let deploymentTurn = (spawned === -1) ? 1 : spawned + 1;

        	if (window.gamedata.turn !== deploymentTurn) {
        		return false;
        	}
        	this.getCurrClass();
        	if (this.currClass == '') return false;
        	let alloc = this.getCurrAllocations();
        	if (!alloc) return false;

        	let allocated = (alloc[this.currClass] === null) ? this.rangeSetting : alloc[this.currClass];
        	if (allocated >= this.rangeSetting) return false; //full allowance for this FC type filled

        	return true;
        }

        canDecrease() { //can decrease if something was increased
        	let ship = this.ship;
        	let spawned = Number(ship.spawned);
        	let deploymentTurn = (spawned === -1) ? 1 : spawned + 1;
        	if (window.gamedata.turn !== deploymentTurn) return false;
        	this.getCurrClass();
        	if (this.currClass == '') return false;
        	let alloc = this.getCurrAllocations();
        	if (!alloc) return false;

        	let allocated = (alloc[this.currClass] === null) ? this.rangeSetting : alloc[this.currClass];
        	if (allocated > 0) return true;
        	return false;
        }

        doIncrease() { //increase BFCP usage
        	this.getCurrClass();
        	if (this.currClass == '') return false;
        	let alloc = this.getCurrAllocations();
        	if (!alloc) return false;

        	let allocated = (alloc[this.currClass] === null) ? this.rangeSetting : alloc[this.currClass];

        	if (allocated < this.rangeSetting) {
        		alloc[this.currClass] = allocated + 1;
        	}
        	this.mineSet = true;
        	this.refreshData();
        }

        doDecrease() { //decrease BFCP usage
        	this.getCurrClass();
        	if (this.currClass == '') return false;
        	let alloc = this.getCurrAllocations();
        	if (!alloc) return false;

        	let allocated = (alloc[this.currClass] === null) ? this.rangeSetting : alloc[this.currClass];

        	if (allocated > 0) {
        		alloc[this.currClass] = allocated - 1;
        	}
        	this.mineSet = true;
        	this.refreshData();
        }

        override refreshData() { //refresh description to show correct values
        	if (!this.data) this.data = {};
        	let entryName = '';
        	let currType = '';
        	let range = null;
        	let hiddenDisplay = '';
        	let ship = this.ship;
        	if (window.gamedata.gamephase !== -2) {
        		if (!window.gamedata.isMyOrTeamOneShip(ship)) {
        			hiddenDisplay = '?';
        		}
        	}

        	//Wipe stale per-shipType / per-weapon range keys so a mode flip never leaves both kinds in the dict.
        	let dataKeys = Object.keys(this.data);
        	for (let dk = 0; dk < dataKeys.length; dk++) {
        		if (dataKeys[dk]!.indexOf(' - ') === 0) delete this.data[dataKeys[dk]!];
        	}

        	for (const weapon of valuesOf(ship.systems)) {
        		if (weapon instanceof window.Weapon && weapon.name !== "RammingAttack") {
        			weapon.data["Fire control (fighter/med/cap)"] = weapon.translateFCtoD100txt(weapon.fireControl);
        			weapon.range = this.rangeSetting;
        		}
        	}

        	let stealthSystem = window.shipManager.systems.getSystemByName(ship, "mineStealth");
        	if (stealthSystem && !stealthSystem.isMineRevealed(ship)) {
        		this.data["Max Range"] = hiddenDisplay;
        	} else {
        		this.data["Max Range"] = this.rangeSetting;
        	}

        	if (this.hasMultiTarget()) {
        		this.ensureMultiAllocatedShape();
        		let labels = this.buildWeaponLabels();
        		let weaponIds = Object.keys(this.allocatedRanges);
        		for (let w = 0; w < weaponIds.length; w++) {
        			let wid = weaponIds[w]!;
        			let perType = this.allocatedRanges[wid];
        			if (!perType || typeof perType !== 'object') continue;
        			let label = labels[wid] || ('weapon ' + wid);
        			let typeKeys = Object.keys(perType);
        			for (let t = 0; t < typeKeys.length; t++) {
        				currType = typeKeys[t] as string;
        				if (this.validTargets && !this.validTargets.includes(currType)) continue;
        				range = perType[currType];
        				if (range == null) range = this.rangeSetting;
        				if (hiddenDisplay == '?') range = hiddenDisplay;
        				this.data[' - ' + label + ' ' + currType + ' range'] = range;
        			}
        		}
        	} else {
        		this.ensureFlatAllocatedShape();
        		let classes = Object.keys(this.allocatedRanges);
        		for (let i = 0; i < classes.length; i++) {
        			currType = classes[i] as string;
        			if (this.validTargets && !this.validTargets.includes(currType)) continue;
        			range = this.allocatedRanges[currType];
        			if (range == null) range = this.rangeSetting;
        			if (hiddenDisplay == '?') range = hiddenDisplay;
        			entryName = ' - ' + currType;
        			this.data[entryName + " range"] = range;
        		}
        	}
        }

        canPropagate() { //can propagate if set to >0
        	if (this.currClass == '') return false; //this would mean there are no FC classes whatsover!
        	if (this.allocatedRanges[this.currClass] > 0) return true;
        	return false;
        }

        getRangeAllocated(rangeIndex: number) { //returns setting for current FC type

        	let rangeSet = 0;
        	let rangeValues: Any = Object.values(this.allocatedRanges);
        	rangeSet = rangeValues[rangeIndex];
        	return rangeSet;
        }

        setCurrShipType(shipType: string) { //sets indicated FC type as current (or sets empty as current)
        	this.currClass = '';
        	let alloc = this.getCurrAllocations();
        	if (!alloc) return;
        	let classes = Object.keys(alloc);
        	for (let i = 0; i < classes.length; i++) {
        		if (classes[i] == shipType) {
        			this.currClass = classes[i] as string;
        			return;
        		}
        	}
        }

        override doIndividualNotesTransfer() { //prepare individualNotesTransfer variable
        	if (window.gamedata.gamephase != -1) return true;

        	this.individualNotesTransfer = {};

        	if (this.hasMultiTarget()) {
        		this.ensureMultiAllocatedShape();
        		let weaponIds = Object.keys(this.allocatedRanges);
        		for (let w = 0; w < weaponIds.length; w++) {
        			let wid = weaponIds[w]!;
        			let perType = this.allocatedRanges[wid];
        			if (!perType || typeof perType !== 'object') continue;
        			let typeKeys = Object.keys(perType);
        			for (let t = 0; t < typeKeys.length; t++) {
        				let currType = typeKeys[t]!;
        				if (this.validTargets && !this.validTargets.includes(currType)) continue;
        				let val = perType[currType];
        				if (val == null) val = this.rangeSetting;
        				//Compound notekey "<weaponId>;<shipType>" - server splits on ';' in doIndividualNotesTransfer.
        				this.individualNotesTransfer[wid + ';' + currType] = val;
        			}
        		}
        	} else {
        		let shipCategories = Object.keys(this.allocatedRanges);
        		let rangeValues: Any = Object.values(this.allocatedRanges);
        		for (let i = 0; i < shipCategories.length; i++) {
        			let currType = shipCategories[i]!;
        			if (this.validTargets && !this.validTargets.includes(currType)) continue;
        			if (rangeValues[i] == null) rangeValues[i] = this.rangeSetting;
        			this.individualNotesTransfer[currType] = rangeValues[i];
        		}
        	}
        	return true;
        }

        override afterDraftRestore() {
        	this.refreshData();
        }

        // === MINE_MULTI: Multiple Targets enhancement helpers ===

        hasMultiTarget() {
        	if (this.multiTargetEnabled) return true; //server-supplied flag (preferred)
        	let ship = this.ship;
        	if (!ship || !ship.enhancementOptions) return false;
        	for (let i = 0; i < ship.enhancementOptions.length; i++) {
        		let enh = ship.enhancementOptions[i];
        		if (enh && enh[0] === 'MINE_MULTI' && Number(enh[2]) > 0) return true;
        	}
        	return false;
        }

        getMineWeapons(): MineWeaponEntry[] {
        	let ship = this.ship;
        	if (!ship || !ship.systems) return [];
        	let totals: Record<string, number> = {};
        	for (let i = 0; i < (ship.systems as ShipSystem[]).length; i++) { // a ship's systems array
        		let sys = (ship.systems as ShipSystem[])[i];
        		if (sys instanceof window.Weapon && sys.name !== 'RammingAttack') {
        			let d = sys.displayName || sys.name;
        			totals[d] = (totals[d] || 0) + 1;
        		}
        	}
        	let counts: Record<string, number> = {};
        	let out: MineWeaponEntry[] = [];
        	for (let i = 0; i < (ship.systems as ShipSystem[]).length; i++) { // a ship's systems array
        		let sys = (ship.systems as ShipSystem[])[i];
        		if (sys instanceof window.Weapon && sys.name !== 'RammingAttack') {
        			let d = sys.displayName || sys.name;
        			let indexInGroup = (counts[d] || 0) + 1;
        			counts[d] = indexInGroup;
        			let label = ((totals[d] || 0) > 1) ? (d + ' ' + indexInGroup) : d; // totals[d] is set by the loop above
        			out.push({ id: sys.id, name: sys.name, displayName: d, indexInGroup: indexInGroup, label: label });
        		}
        	}
        	return out;
        }

        buildWeaponLabels() {
        	let labels: Record<string, string> = {};
        	let weapons = this.getMineWeapons();
        	for (const weapon of weapons) {
        		labels[weapon.id] = weapon.label;
        	}
        	return labels;
        }

        getCurrWeaponId() {
        	if (this.currWeaponId != null) {
        		let weapons = this.getMineWeapons();
        		for (const weapon of weapons) {
        			if (String(weapon.id) === String(this.currWeaponId)) return this.currWeaponId;
        		}
        		this.currWeaponId = null;
        	}
        	let firstWeapons = this.getMineWeapons();
        	let firstWeapon = firstWeapons[0];
        	if (!firstWeapon) return null; // the rows are objects: undefined only when the list is empty
        	this.currWeaponId = firstWeapon.id;
        	return this.currWeaponId;
        }

        setCurrWeaponId(id: number) {
        	this.currWeaponId = id;
        	this.currClass = ''; //force getCurrClass to re-resolve against the new weapon's allocations
        }

        //Detect whether allocatedRanges is currently in nested per-weapon form.
        isNestedAllocatedShape() {
        	let keys = Object.keys(this.allocatedRanges || {});
        	if (keys.length === 0) return false;
        	let firstVal = this.allocatedRanges[keys[0]!];
        	return (firstVal != null && typeof firstVal === 'object');
        }

        //Inverse of ensureMultiAllocatedShape — used in the lobby when the user toggles MINE_MULTI off
        //after having opened the settings (which mutated to nested). Collapses to flat using the first
        //weapon's values, or all-null if no entries.
        ensureFlatAllocatedShape() {
        	if (this.hasMultiTarget()) return;
        	if (!this.isNestedAllocatedShape()) return;
        	let weaponKeys = Object.keys(this.allocatedRanges);
        	let defaults = { 'Capitals-HCVs': null, 'LCVs-MCVs': null, 'Fighters': null };
        	if (weaponKeys.length > 0) {
        		let first = this.allocatedRanges[weaponKeys[0]!];
        		if (first && typeof first === 'object') {
        			if (first['Capitals-HCVs'] !== undefined) defaults['Capitals-HCVs'] = first['Capitals-HCVs'];
        			if (first['LCVs-MCVs'] !== undefined) defaults['LCVs-MCVs'] = first['LCVs-MCVs'];
        			if (first['Fighters'] !== undefined) defaults['Fighters'] = first['Fighters'];
        		}
        	}
        	this.allocatedRanges = defaults;
        }

        // When MINE_MULTI is active but allocatedRanges is still flat (e.g. just-bought, never deployed),
        // convert to nested {weaponId: {shipType: range}} shape using current flat values as defaults.
        ensureMultiAllocatedShape() {
        	if (!this.hasMultiTarget()) return;
        	let weapons = this.getMineWeapons();
        	if (weapons.length === 0) return;

        	//Detect flat shape: keys are shipType strings, values are not objects.
        	let keys = Object.keys(this.allocatedRanges || {});
        	let isFlat = false;
        	if (keys.length === 0) {
        		isFlat = true;
        	} else {
        		let firstVal = this.allocatedRanges[keys[0]!];
        		if (firstVal == null || typeof firstVal !== 'object') isFlat = true;
        	}

        	if (!isFlat) {
        		//Already nested - but make sure every weapon has an entry.
        		for (const weapon of weapons) {
        			if (!this.allocatedRanges[weapon.id]) {
        				this.allocatedRanges[weapon.id] = { 'Capitals-HCVs': null, 'LCVs-MCVs': null, 'Fighters': null };
        			}
        		}
        		return;
        	}

        	//Convert flat to nested. Use existing flat values as the per-weapon defaults.
        	let flatDefaults = {
        		'Capitals-HCVs': (this.allocatedRanges && this.allocatedRanges['Capitals-HCVs'] != null) ? this.allocatedRanges['Capitals-HCVs'] : null,
        		'LCVs-MCVs': (this.allocatedRanges && this.allocatedRanges['LCVs-MCVs'] != null) ? this.allocatedRanges['LCVs-MCVs'] : null,
        		'Fighters': (this.allocatedRanges && this.allocatedRanges['Fighters'] != null) ? this.allocatedRanges['Fighters'] : null
        	};
        	let nested: Record<number, typeof flatDefaults> = {};
        	for (const weapon of weapons) {
        		nested[weapon.id] = {
        			'Capitals-HCVs': flatDefaults['Capitals-HCVs'],
        			'LCVs-MCVs': flatDefaults['LCVs-MCVs'],
        			'Fighters': flatDefaults['Fighters']
        		};
        	}
        	this.allocatedRanges = nested;
        }
    }
    //Save Orders (SAVE_ORDERS_PLAN.md §1.4, Stage 6): the ranges - flat, or per weapon on a multi-target
    //controller - and the 'set' flag. refreshData rebuilds the readouts and the weapons' ranges from them.
    MineControllerDEW.prototype.draftStateKeys = ['allocatedRanges', 'mineSet'];
    MineControllerDEW.prototype.draftStatePhases = [-1];
    legacyPrototype(MineControllerDEW, ['constructor', 'initializationUpdate', 'refreshFireControl', 'getCurrClass', 'getCurrAllocations', 'canIncrease', 'canDecrease', 'doIncrease', 'doDecrease', 'refreshData', 'canPropagate', 'getRangeAllocated', 'setCurrShipType', 'doIndividualNotesTransfer', 'draftStateKeys', 'draftStatePhases', 'afterDraftRestore', 'hasMultiTarget', 'getMineWeapons', 'buildWeaponLabels', 'getCurrWeaponId', 'setCurrWeaponId', 'isNestedAllocatedShape', 'ensureFlatAllocatedShape', 'ensureMultiAllocatedShape']);

    // GTS_Triad
    class StructureSelfRepair extends target.ShipSystem {
        declare outputDisplay: string | number;
        declare outputDoubled?: boolean;
        declare repairOrder: number[]; // structure system ids, player priority first; the constructor sets [] when absent
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
            this.data = Object.assign({}, this.data);
            // repairOrder: array of structure system IDs in player-specified priority order.
            // Empty array = use server default (destroyed first, then highest damage).
            // Not persisted across turns — resets to [] each Initial Orders phase.
            this.repairOrder = (json && Array.isArray(json.repairOrder)) ? json.repairOrder.slice() : [];
        }

        override initializationUpdate() {
            if (this.outputDoubled) this.outputDisplay = this.output * 2;
            return this;
        }

        /* getCurrentMaxRepairPoints: remaining health * 10, mirrors PHP side */
        getCurrentMaxRepairPoints() {
            return window.shipManager.systems.getRemainingHealth(this) * 10; // ts-client-fixes: legacy called this.getRemainingHealth(), which systems don't have (threw)
        }

        /* Set a new repair order (array of structure system IDs, highest priority first).
           Pass an empty array to restore the server default. */
        setRepairOrder(orderedIds: number[] | null | undefined) {
            this.repairOrder = orderedIds ? orderedIds.slice() : [];
        }

        /* Serialize repairOrder for transfer to PHP in Initial Orders phase.
           Each entry: "order;<systemId>" — one entry per block in priority order. */
        override doIndividualNotesTransfer() {
            this.individualNotesTransfer = Array();
            for (let i = 0; i < this.repairOrder.length; i++) {
                this.individualNotesTransfer.push('order;' + this.repairOrder[i]);
            }
            return true;
        }

        override hasMaxBoost() {
            return ((this.maxBoostLevel as number) > 0);
        }
    }
    //Save Orders (SAVE_ORDERS_PLAN.md §1.4): the player's block order.
    StructureSelfRepair.prototype.draftStateKeys = ['repairOrder'];
    StructureSelfRepair.prototype.draftStatePhases = [1];
    legacyPrototype(StructureSelfRepair, ['constructor', 'initializationUpdate', 'getCurrentMaxRepairPoints', 'setRepairOrder', 'doIndividualNotesTransfer', 'draftStateKeys', 'draftStatePhases', 'hasMaxBoost']);

    class CoopStructureSelfRepair extends StructureSelfRepair {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        }
    }
    legacyPrototype(CoopStructureSelfRepair, ['constructor']);

    /* Inherits everything from StructureSelfRepair:
       - repairOrder / setRepairOrder / doIndividualNotesTransfer
       - initializationUpdate
       - getCurrentMaxRepairPoints
       - hasMaxBoost
       No client-side additions needed — cooperative repair logic runs entirely server-side
       in criticalPhaseEffects. The UI (StructureSelfRepairList) works unchanged since
       SystemInfoButtons checks for both names. */


    /* =======================================================================================
       WALKERS OF SIGMA-957 - ENERGY DRAINING FIELD (WALKERS_OF_SIGMA_PLAN.md 2.1 + 3.5, Stage 4)
       Server twin: EnergyDrainingField in server/model/systems/baseSystems.php.

       IT LIVES HERE, NOT IN A WALKER FILE, deliberately. SystemFactory builds every system with
       `new window[name]`, so this class has to be defined by the time a Traveler is constructed -
       and baseSystems.js is the FIRST model file both game.php and gamelobby.php load. The
       Chromatic Pulse Driver had to go into pulse.js for the mirror-image reason (section 3.4);
       keeping each pair in matching files is what stops that class of load-order bug.

       The field's arithmetic is entirely server-side and published: the radius, the hex map
       (gamedata.edfHexes) and the tooltip all arrive on the payload. This class exists so the
       factory has something to build and so the two per-instance scalars survive.
       ⚠️ ShipCompactor strips FALSE booleans out of a blueprint (plan trap 8), so `this.variable`
       arrives as UNDEFINED on a fixed field, never as false. Read it as truthy - never `=== false`.
       ======================================================================================= */
    class EnergyDrainingField extends target.ShipSystem {
        declare outputDisplay: string | number;
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	/* Trap 6 - client system fields are shared by reference across same-phpclass instances.
        	   A hull mounting a fixed AND a variable field would otherwise show one tooltip on both.
        	   The server republishes data/radius/variable per instance; this clone keeps a later
        	   client-side edit of one field's tooltip from bleeding onto the other. */
        	this.data = Object.assign({}, this.data);
        }

        /* Only a variable field offers the double-power boost. maxBoostLevel rides the blueprint. */
        override hasMaxBoost() {
        	return (this.variable ? (this.maxBoostLevel as number) > 0 : false);
        }

        /* The number on the SCS icon while a variable field is boosted: the radius double power buys.
           ⚠️ boostRadiusBonus, NEVER a literal 3. The Extended Draining Field refit (EDF_RANGE,
           WALKERS_OF_SIGMA_PLAN.md Stage 5) raises `radius` and spends `boostRadiusBonus` down by the
           same amount, so that a variable field's DOUBLE-power radius does not move - a hard-coded 3
           would show a refitted field a boosted radius it does not have. It also read `this.output`,
           which an EDF does not have and which is therefore always 0.
           The server's own answer (effectiveRadius) cannot be used here: a boost allocated THIS turn has
           not been submitted yet, and immediate feedback is the whole point of this hook. */
        override initializationUpdate() {
        	/* ⚠️ effectiveRadius FIRST, this.radius only as the fallback. effectiveRadius is the server's
        	   own answer AFTER criticals and boost; this.radius is the blueprint value the refit moved,
        	   which knows nothing about an EdfRadiusReduced / EdfBoostLost crit - so `radius` alone keeps
        	   showing the designed size on a field the enemy has already shot down a hex. The lobby has
        	   no effectiveRadius (stripForJson is the in-game payload, and the static blueprint does not
        	   run it), which is exactly what the fallback is for. */
        	let published = parseInt(this.effectiveRadius, 10);
        	this.outputDisplay = isNaN(published) ? (parseInt(this.radius, 10) || 0) : published;

        	/* ⚠️ boostedRadius FIRST here too, for the reason spelled out on
        	   PhaseStrategy.getEdfRadiusForShip: it is the SERVER's answer to "what would double power
        	   buy", so it already knows that an EdfBoostLost critical has taken the boost away - which
        	   radius + boostRadiusBonus cannot, and the client cannot see that crit from here. The local
        	   sum stays as the fallback because the LOBBY has no boostedRadius (stripForJson is the
        	   in-game payload), and in the lobby no critical has been rolled yet, so it is exact there. */
        	if (this.variable && window.shipManager.power.getBoost(this) > 0) {
        		let boosted = parseInt(this.boostedRadius, 10);
        		this.outputDisplay = isNaN(boosted)
        			? (parseInt(this.radius, 10) || 0) + (parseInt(this.boostRadiusBonus, 10) || 0)
        			: boosted;
        	}

            return this;
        }
    }
    legacyPrototype(EnergyDrainingField, ['constructor', 'hasMaxBoost', 'initializationUpdate']);


    /* =======================================================================================
       WALKERS OF SIGMA-957 - ENERGY DRAINING NET (WALKERS_OF_SIGMA_PLAN.md 3.7, Stage 7)
       Server twin: EnergyDrainingNet in server/model/systems/baseSystems.php.

       Beside the Energy Draining Field for the same load-order reason: SystemFactory builds every
       system with `new window[name]`, so the class must exist before a Traveler is constructed, and
       baseSystems.js is the FIRST model file both game.php and gamelobby.php load. A missing class
       here is not a degraded tooltip - it is a TypeError that stops the ship being built at all.

       THERE IS DELIBERATELY NO ARITHMETIC IN HERE. A Net's field is generated BETWEEN Nets, and
       which hexes it covers is a fleet-wide question the client cannot answer from one system: the
       server resolves it in EdfNetLinks and publishes the result twice over - into gamedata.edfHexes
       (where the to-hit penalty mirror reads it, unchanged from Stage 4) and into gamedata.edfNetHexes
       (where BallisticIconContainer draws it). The escalating power requirement arrives the same way,
       as the ordinary published powerReq, so the power UI needs nothing either.
       ======================================================================================= */
    class EnergyDrainingNet extends target.ShipSystem {
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	/* Trap 6 - client system fields are shared by reference across same-phpclass instances, so
        	   two Nets on one hull would otherwise share one tooltip object and the second built would
        	   win. The server republishes `data` per instance (the power multiplier is per-system); this
        	   clone keeps a later client-side edit of one from bleeding onto the other. */
        	this.data = Object.assign({}, this.data);
        }
    }
    legacyPrototype(EnergyDrainingNet, ['constructor']);


    /* =======================================================================================
       WALKERS OF SIGMA-957 - EW DETECTOR (WALKERS_OF_SIGMA_PLAN.md 3.8, Stage 10A)
       Server twin: EWDetector in server/model/systems/baseSystems.php.

       Beside the Energy Draining Field and Net for the same load-order reason: SystemFactory builds
       every system with `new window[name]`, so the class must exist before a Waymarker is constructed,
       and baseSystems.js is the FIRST model file both game.php and gamelobby.php load. A missing class
       here is not a degraded tooltip - it is a TypeError that stops the ship being built at all.

       THE ARITHMETIC IS NOT IN HERE, but unlike the Net's it is not on the server either - it is in
       ew.js, because the answer depends on where every friendly ship ENDS its movement, which is a
       fleet-wide question over PLOTTED, UNCOMMITTED positions. This class carries the detector's own
       two numbers and nothing else; ew.collectEwDetectors reads them off it.

       ⚠️ `effectiveRange` is the server's answer AFTER destruction and power-down and is what the
       sweep reads; `range` is the blueprint value and is the LOBBY's only answer, since stripForJson
       is the in-game payload and the static blueprint never runs it. Same fallback shape as the EDF's
       effectiveRadius.
       ======================================================================================= */
    class EWDetector extends target.ShipSystem {
        declare outputDisplay: string | number;
        constructor(json: ShipSystemData, ship: Ship) {
            super(json, ship);
        	/* Trap 6 - client system fields are shared by reference across same-phpclass instances, so two
        	   detectors on one hull would otherwise share one tooltip object and the second built would
        	   win. The server republishes `data` per instance; this clone keeps a later client-side edit of
        	   one from bleeding onto the other. */
        	this.data = Object.assign({}, this.data);
        }

        /* The range shown on the SCS icon. Published value first, blueprint as the lobby fallback - see
           the class note. */
        override initializationUpdate() {
        	let published = parseInt(this.effectiveRange, 10);
        	this.outputDisplay = isNaN(published) ? (parseInt(this.range, 10) || 0) : published;

        	return this;
        }
    }
    legacyPrototype(EWDetector, ['constructor', 'initializationUpdate']);

    return { Reactor, MagGravReactor, MagGravReactorTechnical, AdvancedSingularityDrive, SubReactorUniversal, Scanner, SWScanner, AntiquatedScanner, ElintScanner, KirishiacElintModule, ChameleonSensors, Engine, CnC, ProtectedCnC, PakmaraCnC, SecondaryCnC, OSATCnC, Thruster, GraviticThruster, MindriderThruster, MagGraviticThruster, Hangar, MindriderHangar, Catapult, FighterRail, CargoBay, Quarters, DockingCollar, Magazine, JumpEngine, Structure, StructureTechnical, KirishiacOrbital, KirishiacOrbitalLight, KirishiacHeavyOrbital, Jammer, Stealth, MineStealth, Fighteradvsensors, Fighterimprsensors, HkControlNode, HkControlNodeOrieni, DrakhRaiderController, NexusLCVController, NexusPolarenLCVController, ConnectionStrut, AdaptiveArmorController, HyachComputer, HyachSpecialists, DiffuserTendril, DiffuserTendrilFtr, EnergyDiffuser, SelfRepair, ThirdspaceSelfRepair, BioDrive, BioThruster, ShadowPilot, PhasingDrive, Bulkhead, PowerCapacitor, BSGHybrid, PlasmaBattery, ThirdspaceShieldGenerator, ThoughtShieldGenerator, ShadingField, FtrPetals, MineControllerDEW, StructureSelfRepair, CoopStructureSelfRepair, EnergyDrainingField, EnergyDrainingNet, EWDetector };
}
