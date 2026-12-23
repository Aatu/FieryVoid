/** The unit selected when a phase opens (gamedata.getFirstFriendlyShip and …Deployment): never a wreck while another is left. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createGamedata } from '../../source/public/client-ts/gamedata';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const W = window as Any;
const saved: Any = {};

const unit = (id: number, more: Any = {}): Any => ({ id, userid: 1, ...more });

function open(ships: Any): Any {
    W.gamedata = createGamedata();
    Object.assign(W.gamedata, { ships, thisplayer: 1, turn: 6, gamephase: 1, replay: false });
    W.gamedata.isMyShip = (ship: Any) => ship.userid === 1;
    return W.gamedata;
}

beforeEach(() => {
    for (const name of ['gamedata', 'shipManager']) saved[name] = W[name];
    W.shipManager = {
        isDestroyed: (ship: Any) => !!ship.destroyed,
        shouldBeHidden: (ship: Any) => !!ship.destroyed || !!ship.hyperspace,
        getTurnPlaced: (ship: Any) => ship.placed || 1
    };
});
afterEach(() => { Object.assign(W, saved); });

describe('the first own unit', () => {
    it('skips enemies, mines, wrecks and ships still in hyperspace', () => {
        const ships = [unit(1, { userid: 2 }), unit(2, { mine: true }), unit(3, { destroyed: true }), unit(4, { hyperspace: true }), unit(5), unit(6)];
        expect(open(ships).getFirstFriendlyShip().id).toBe(5);
    });

    it('is the first one alive when none is on the map, a wreck when nothing else is left, and none without own units', () => {
        expect(open([unit(3, { destroyed: true }), unit(4, { hyperspace: true })]).getFirstFriendlyShip().id).toBe(4);
        expect(open([unit(3, { destroyed: true })]).getFirstFriendlyShip().id).toBe(3);
        expect(open([unit(1, { userid: 2 })]).getFirstFriendlyShip()).toBeUndefined();
        expect(open(null).getFirstFriendlyShip()).toBeUndefined();
    });

    it('in a later Deployment phase: the unit to place, else the first one alive', () => {
        const wreck = unit(3, { destroyed: true });
        expect(open([wreck, unit(5), unit(6, { placed: 6 })]).getFirstFriendlyShipDeployment().id).toBe(6);
        expect(open([wreck, unit(5), unit(6)]).getFirstFriendlyShipDeployment().id).toBe(5);
        expect(open([wreck]).getFirstFriendlyShipDeployment().id).toBe(3);
        expect(open([]).getFirstFriendlyShipDeployment()).toBeUndefined();
    });
});
