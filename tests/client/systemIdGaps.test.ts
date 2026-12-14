/**
 * System ids with gaps (SHIP_VARIANTS_PLAN.md step 2). A ship's systems are an Array keyed by system id, and ids may now
 * skip numbers (a removed system's id is never reused; a variant's own systems start at 500), so the client gets the
 * systems as an id-keyed JSON object - as it already did for a flight, whose craft start at id 1. Checked here: the
 * factory keeps every system under its id, the lookups find them, and loops that walk the systems skip the holes
 * (systemList for for...of, a guard on each counted loop) instead of throwing on `undefined`.
 * The server side of the same is tests/server/systemIdGaps.php.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { systemList } from '../../source/public/client-ts/model/accessors';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const MODEL = ['client/model/ship.js', 'client/model/shipSystem.js', 'client/model/systemFactory.js', 'client/model/system/baseSystems.js'];
const IDS = [0, 1, 2, 3, 5, 6, 7, 8, 9, 20, 29, 30];

/** What the server sends for tests/server/systemIdGaps.php's GapTestShip: an object keyed by id. */
function gapSystemsJson(): Record<string, Any> {
    const kinds: Record<number, [string, number, Record<string, Any>?]> = {
        0: ['Reactor', 0], 1: ['CnC', 0], 2: ['Scanner', 0], 3: ['Engine', 0],
        5: ['Thruster', 1, { direction: 1 }], 6: ['JumpEngine', 1, { loadingtime: 20, turnsloaded: 20 }],
        7: ['Thruster', 2, { direction: 2 }], 8: ['Thruster', 2, { direction: 2 }], 9: ['Structure', 1],
        20: ['Structure', 2], 29: ['CargoBay', 0], 30: ['Structure', 0],
    };
    const out: Record<string, Any> = {};
    for (const id of IDS) {
        const [cls, location, extra] = kinds[id]!;
        const name = cls === 'JumpEngine' ? 'jumpEngine' : cls.charAt(0).toLowerCase() + cls.slice(1);
        out[id] = { id, name, displayName: cls, location, armour: 3, maxhealth: 10, powerReq: id === 20 ? 4 : 1, output: 0,
            damage: [], criticals: [], power: [], fireOrders: [], destroyed: false, ...extra };
    }
    return out;
}

let W: Any;
beforeAll(() => {
    W = window as Any;
    W.shipManager = W.shipManager || {};
    loadPortedFiles([...MODEL, 'client/systems.js', 'client/power.js', 'client/lobbyEnhancements.js'], window);
});

describe('systemList', () => {
    it('gives a hole-free array the array itself, so loops behave as before', () => {
        const systems = [{ id: 0 }, { id: 1 }, { id: 2 }];
        expect(systemList({ systems } as Any)).toBe(systems);
    });
    it('leaves the holes out, in id order', () => {
        const systems: Any[] = [];
        systems[0] = { id: 0 }; systems[5] = { id: 5 }; systems[20] = { id: 20 };
        expect(systemList({ systems } as Any).map((s) => s.id)).toEqual([0, 5, 20]);
    });
    it('reads an id-keyed object as its values', () => {
        expect(systemList({ systems: { 3: { id: 3 }, 9: { id: 9 } } } as Any).map((s) => s.id)).toEqual([3, 9]);
    });
});

describe('a ship whose system ids have gaps', () => {
    function gapShip(): Any {
        const ship: Any = { id: 11, name: 'Gappy', flight: false, systems: undefined };
        ship.systems = W.SystemFactory.createSystemsFromJson(gapSystemsJson(), ship);
        return ship;
    }

    it('the factory keeps every system under its own id', () => {
        const ship = gapShip();
        expect(Array.isArray(ship.systems)).toBe(true);
        expect(Object.keys(ship.systems).map(Number)).toEqual(IDS);
        for (const id of IDS) expect(ship.systems[id].id).toBe(id);
        expect(ship.systems[4]).toBeUndefined();
        expect(ship.systems.length).toBe(31); // highest id + 1: the id a lobby enhancement appends at (systemEnhancements.ts)
    });

    it('shipManager.systems.getSystem finds systems past the gaps, and nothing in them', () => {
        const ship = gapShip();
        expect(W.shipManager.systems.getSystem(ship, 20).id).toBe(20);
        expect(W.shipManager.systems.getSystem(ship, 30).location).toBe(0);
        expect(W.shipManager.systems.getSystem(ship, 4)).toBeNull();
    });

    it('a for...of over the systems (applyCrewJumpDelay) skips the holes', () => {
        const ship = gapShip();
        expect(() => W.lobbyEnhancements.applyCrewJumpDelay(ship, 1)).not.toThrow();
        expect(ship.systems[6].loadingtime).toBe(16);
    });

    it('a counted loop over the systems (getPowerNeedForSection) skips the holes', () => {
        const ship = gapShip();
        expect(W.shipManager.power.getPowerNeedForSection(ship, 2)).toBe(1 + 1 + 4); // thrusters 7 and 8, structure 20
    });
});
