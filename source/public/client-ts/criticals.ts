// Port of client/criticals.js (window.shipManager.criticals on game.php and gamelobby.php).
//
// One object literal, as in the legacy file, with the same keys and order. The legacy file assigned it
// onto the shipManager object while loading; the loader in publish.ts does that with
// createShipCriticals(). Collaborators (gamedata, shipManager) are read from window at call time.
//
// Ported as it is (TYPESCRIPT_CLIENT_REFACTOR.md): hasCriticalsIcon joins its last two conditions
// with a bitwise `&`; only the casts were added so the compiler accepts it.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
import type { CriticalEntry } from './types/entries';
import { getSystemAt, valuesOf } from './model/accessors';
import type { Ship } from './model/ship';
import type { Fighter, ShipSystem } from './model/shipSystem';

// The active-critical test that legacy criticals.js repeats in every method: started by `turn` and
// not yet ended (turnend 0 means open-ended). The loose `==` is kept from legacy: '0' counts as 0
// and null as already ended. (Possible later cleanup: `===` once turnend is known to be numeric.)
function isActiveCritical(crit: CriticalEntry, turn: number): boolean {
    return (crit.turn <= turn) && ((crit.turnend == 0) || (crit.turnend >= turn));
}

export function createShipCriticals() {
    return {

    hasCritical: function hasCritical(system: ShipSystem, name: string): number {
		return window.shipManager.criticals.countCriticalOnTurn(system,name,window.gamedata.turn);
		/*
        var amount = 0;
        if (!system) console.trace();

        for (var i in system.criticals) {
            var crit = system.criticals[i];
            if (crit.phpclass == name) amount++;
        }
        return amount;
		*/
    },	

    countCriticalOnTurn: function countCriticalOnTurn(system: ShipSystem, name: string, turn: number) {
        let amount = 0;
        for (const crit of valuesOf(system.criticals)) {
            if (crit.phpclass == name && 
			  //crit.turn == turn
			  isActiveCritical(crit, turn)
			) {
                amount++;
            }
        }
        return amount;
    },

    hasCriticalOnTurn: function hasCriticalOnTurn(system: ShipSystem, name: string, turn: number) {
        for (const crit of valuesOf(system.criticals)) {
            if (crit.phpclass == name && 
			  //crit.turn == turn
			  isActiveCritical(crit, turn)
			) {
                return true;
            }
        }
        return false;
    },

    //Called by CombatLog to see if damage has caused a critical hit
    sufferedCritThisTurn: function sufferedCritThisTurn(system: ShipSystem, turn: number) {
        for (const crit of valuesOf(system.criticals)) {
            if (crit.turn == turn){ //Could also add a check to exempt some crit types if they are causing confusion in Log
                return true;
            }
        }
        return false;
    },


    getCritical: function getCritical(system: ShipSystem, name: string) {
        for (const crit of valuesOf(system.criticals)) {
            if ((crit.phpclass == name) && isActiveCritical(crit, window.gamedata.turn)) return crit;
        }

        return null;
    },
	
	/*gets all CURRENT criticals*/
	getAllCriticals: function getAllCriticals(system: ShipSystem, turn: number = window.gamedata.turn) {
		let critArray: CriticalEntry[] = Array();
        for (const crit of valuesOf(system.criticals)) {
            if (isActiveCritical(crit, turn)) {
				critArray.push(crit);
			}
        }

        return critArray;
    },
	

    hasCriticals: function hasCriticals(system: ShipSystem) {
        //return system.criticals.length > 0;
        for (const crit of valuesOf(system.criticals)) {
            if (isActiveCritical(crit, window.gamedata.turn))
			{
                return true;
            }
        }
        return false;
    },

	//New function to give more fleixbility for system icon healthbar - 01/25 DK
    hasCriticalsIcon: function hasCriticalsIcon(system: ShipSystem) {
        //return system.criticals.length > 0;
        for (const crit of valuesOf(system.criticals)) {
            if ((isActiveCritical(crit, window.gamedata.turn) as unknown as number) & (!crit.forInfo as unknown as number)) // TYPE-ODDITY: bitwise & on two booleans (0 or 1); legacy wrote a && (b & c), the same truthiness
			{
                return true;
            }
        }
        return false;
    },

    //Returns true when the system currently has active criticals AND every one
    //of them is the named phpclass. Used to recolour the icon healthbar cyan
    //instead of orange when the only critical is a benign initiative-penalty
    //event (HangarOperations on a CnC, LaunchedThisTurn on a fighter). 05/26 DK
    //  excludeForInfo mirrors hasCriticalsIcon vs hasCriticals: the SystemIcon
    //  ignores forInfo criticals when colouring, the fighter healthbar does not,
    //  so the "only critical" test must consider the same set that turns it orange.
    hasOnlyCritical: function hasOnlyCritical(system: ShipSystem, name: string, excludeForInfo?: boolean) {
        let found = false;
        for (const crit of valuesOf(system.criticals)) {
            let active = isActiveCritical(crit, window.gamedata.turn);
            if (!active) continue;
            if (excludeForInfo && crit.forInfo) continue;
            if (crit.phpclass != name) return false;
            found = true;
        }
        return found;
    },

    hasCriticalInAnySystem: function hasCriticalInAnySystem(ship: Ship, name: string) {
        let amount = 0;
        for (const system of valuesOf(ship.systems)) {
			amount += window.shipManager.criticals.countCriticalOnTurn(system, name, window.gamedata.turn);
        }
        return amount;
    },

    isDisengagedFighter: function (fighter: Fighter) {
        return Boolean(window.shipManager.criticals.hasCritical(fighter, "DisengagedFighter"));
    },

    //Hangar Ops Stage 9.1: parallel to isDisengagedFighter for fighters that
    //left the flight by entering a hangar (partial dock or partial-launch
    //split). The flight window renders these with a cyan DOCKED label.
    isDockedFighter: function (fighter: Fighter) {
        return Boolean(window.shipManager.criticals.hasCritical(fighter, "DockedFighter"));
    },

    //Hangar Ops Stage 21.7: a fighter that left a DOCKED flight via a partial
    //launch (now on its own "- Split" row). Distinct from DisengagedFighter,
    //which is reserved for combat dropout (took too much damage and left the
    //game, losing its value). Both this and DockedFighter mean "departed to its
    //own row" — used by the fleet list to re-base a remnant's value past them.
    isSplitLaunchedFighter: function (fighter: Fighter) {
        return Boolean(window.shipManager.criticals.hasCritical(fighter, "SplitLaunchedFighter"));
    },

    //Stage S (S-d): a Shadow integrated fighter SEVERED from its carrier — its
    //structure-tether box was destroyed, so it can never land/reabsorb. UNLIKE the
    //departed-to-own-row states above, a cut-off fighter is STILL ALIVE and fighting;
    //it renders a persistent red "CUT OFF" marker (not gated on destroyed).
    isCutOffFighter: function (fighter: Fighter) {
        return Boolean(window.shipManager.criticals.hasCritical(fighter, "ShadowFighterCutOff"));
    },

    /* FIGHTER FLIGHTS (user request 2026-11-16). A flight has no CnC, so an effect on the WHOLE flight is
       parked on its SAMPLE craft, systems[1] - the server's FighterFlight::getSampleFighter(), alive or not -
       and read from there: tmpinidown / tmpsensordown / tmphitreduction, LaunchedThisTurn, HK jamming's
       ReducedIniativeOneTurn and Uncontrolled, the EM storm's EMStormInitiative / EMStormOffensive and the
       Energy Draining Field's Edf* crits. The classes below are the exception: each says what happened to
       THAT craft (it left the flight, or was cut off from its carrier), and the fighter card draws each one
       as its own overlay. A craft's own subsystems carry their own crits too (MissileLost on its magazine). */
    CRAFT_STATE_CRITICALS: ['DisengagedFighter', 'DockedFighter', 'SplitLaunchedFighter', 'ShadowFighterCutOff'],

    isCraftStateCritical: function (crit: CriticalEntry) {
        return Boolean(crit) && window.shipManager.criticals.CRAFT_STATE_CRITICALS.indexOf(crit.phpclass) !== -1;
    },

    //The flight's sample craft (systems[1]), or null for anything that is not a flight.
    getSampleCraft: function (flight: Ship) {
        return (flight && flight.flight && flight.systems && getSystemAt(flight, 1)) ? getSystemAt(flight, 1) : null;
    },

    isSampleCraft: function (flight: Ship, craft: ShipSystem | null | undefined) {
        let sample = window.shipManager.criticals.getSampleCraft(flight);
        return Boolean(sample && craft) && String((sample as ShipSystem).id) === String((craft as ShipSystem).id); // Boolean() hides the null check from narrowing
    },

    //The effects in force on the whole flight this turn: the sample craft's current crits, less its own state markers.
    getFlightCriticals: function (flight: Ship): CriticalEntry[] {
        let sample = window.shipManager.criticals.getSampleCraft(flight);
        if (!sample) return [];
        return window.shipManager.criticals.getAllCriticals(sample).filter(function (crit: CriticalEntry) {
            return !window.shipManager.criticals.isCraftStateCritical(crit);
        });
    }

};
}
