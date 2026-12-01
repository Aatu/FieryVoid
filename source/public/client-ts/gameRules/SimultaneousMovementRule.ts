// Port of client/gameRules/SimultaneousMovementRule.js (published as
// window.SimultaneousMovementRule, a singleton). Movement-order questions for games played with
// simultaneous movement. gamedata and shipManager are still legacy, read from window at call time.
import { legacyPrototype } from '../legacyCompat';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Ship = any;

// The class expression is NAMED SimultaneousMovementRule, like the legacy constructor function, so
// the singleton's constructor.name matches.
export const SimultaneousMovementRuleClass = class SimultaneousMovementRule {

    getShipCategoryIndex(ship: Ship): number | null {
        const gamedata = window.gamedata;
        if (! gamedata.rules.initiativeCategories) {
            return null;
        }

        const categories = getGategories(gamedata.rules.initiativeCategories);

        let index: number | null = null;
        categories.find(function (category, i) {
            if (ship.iniative === category) {
                index = i;
                return true;
            }
            return false;
        });

        return categories.length - (index as unknown as number);
    }

    isActiveMovementShip(ship: Ship): boolean | null {
        const active = window.gamedata.getActiveShips();
        if (active.length === 0) {
            return null;
        }

        const ini = active.pop()!.iniative; // not empty: checked above

        return ship.iniative === ini;
    }

    /* The MOVEMENT GROUP number the Order of Battle prints down its left edge - ships sharing an
       initiative total share a group and move together, so this is the number worth showing
       wherever movement order matters, rather than the raw initiative total.

       getIniativeOrder's own validShips filter excludes terrain, mines and not-yet-deployed ships,
       so for those the loop never matches and its `return 0` tail fires. A literal 0 would be wrong
       AND would look like a real group, so all of those cases return null here and each caller
       decides how to render "no group" (the hex stack picker prints an em dash; the map badge draws
       nothing at all). */
    getMovementGroup(ship: Ship): number | null {
        const gamedata = window.gamedata;
        const shipManager = window.shipManager;
        if (gamedata.isTerrain(ship.shipSizeClass, ship.userid)) return null;
        if (ship.mine) return null;
        if (shipManager.getTurnDeployed(ship) > gamedata.turn) return null;

        const order = shipManager.getIniativeOrder(ship);

        return (order > 0) ? order : null;
    }

    isNotYetMovedShip(ship: Ship): boolean | null {
        const active = window.gamedata.getActiveShips();
        if (active.length === 0) {
            return null;
        }

        const ini = active.pop()!.iniative; // not empty: checked above

        return ship.iniative > ini;
    }
};

legacyPrototype(SimultaneousMovementRuleClass, ['getShipCategoryIndex', 'isActiveMovementShip', 'getMovementGroup', 'isNotYetMovedShip']);

function getGategories(number: number): number[] {
    const categories: number[] = [];
    const step = Math.floor(200 / number);

    while (number--) {
        categories.push(step * number);
    }

    return categories;
}

export const simultaneousMovementRule = new SimultaneousMovementRuleClass();
