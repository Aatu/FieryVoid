/**
 * ts-client-fixes, gamelobby.js: "is this slot readied" compared lastphase to the STRING "-2" (text order for a string
 * lastphase: '-1' >= '-2' is false), now to the number -2; buyBulk / buyShip / copyShip / editShip threw a TypeError with
 * no slot selected (after Leave Slot), now they return false; onLeaveClicked navigated away inside its loop over my slots,
 * so an unready first slot left the game even when a later slot had a confirmed fleet (and then showed "cannot leave").
 * As the other fixes.* tests: the TS answers as intended, and where legacy worked as recorded
 * (data/recorded/fixes.gamelobby.*.json, recorded while still compared with the UNPATCHED and the patched legacy).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { loadJQuery } from './support/pageGlobals';
import { ABSENT, tsPageWorld, type PageWorld } from './support/pageWorlds';
import { outcome } from './support/plain';
import { expectRecorded } from './support/recorded';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const FILE = 'client/gamelobby.js';

let tsWorld: PageWorld | undefined;
afterEach(() => { tsWorld?.restore(); tsWorld = undefined; });

interface Run { world: PageWorld; gd: Any; errors: string[] }

/** One world with gamelobby.js loaded, a playerManager over `slots`, confirm.error recorded and a plain location. */
function world(slots: Any[], selectedSlot: number | null): Run {
    const errors: string[] = [];
    const globals: Record<string, unknown> = {
        playerManager: { getSlotById: (id: unknown) => slots.find((s) => s.slot == id) || null },
        confirm: { error: (msg: string) => errors.push(msg) },
        location: 'gamelobby.php?gameid=3'
    };
    const w: PageWorld = tsWorld = tsPageWorld();
    w.set('gamedata', ABSENT);
    for (const [k, v] of Object.entries(globals)) w.set(k, v);
    loadPortedFiles([FILE], window);
    const gd = w.g.gamedata;
    Object.assign(gd, { thisplayer: 7, gameid: 3, slots: Object.fromEntries(slots.map((s) => [s.slot, s])), selectedSlot });
    gd.getShipByType = () => ({ phpclass: 'X', enhancementOptions: [] });
    gd.isCpuSlot = () => false;
    return { world: w, gd, errors };
}

const slot = (n: number, lastphase: number | string, playerid = 7) => ({ slot: n, playerid, lastphase });

describe('gamelobby: lastphase compared to the number -2', () => {
    it('numbers answer as before; a string lastphase is read as its number (raw legacy compared it as text)', () => {
        for (const lp of [-3, -2, -1, 1, 5, '-3', '-2', '-1', '5']) {
            expect(world([slot(1, lp)], 1).gd.fleetIsCommitted(), String(lp)).toBe(Number(lp) >= -2);
        }
    });

    it('buyShip refuses a readied slot whose lastphase is "-1"', () => {
        const r = world([slot(1, '-1')], 1);
        expect(r.gd.buyShip('X')).toBe(false);
        expect(r.errors).toEqual(['This slot has already bought a fleet!']);
    });
});

describe('gamelobby buyBulk / buyShip / copyShip / editShip with no slot selected', () => {
    const calls: Array<[string, (gd: Any) => unknown]> = [
        ['buyBulk', (gd) => gd.buyBulk('X')], ['buyShip', (gd) => gd.buyShip('X')],
        ['copyShip', (gd) => gd.copyShip({ id: 1 })], ['editShip', (gd) => gd.editShip({ id: 1 })]
    ];
    it('return false and show nothing (raw legacy threw a TypeError)', () => {
        for (const [name, call] of calls) {
            const r = world([slot(1, -3)], null);
            expect(outcome(() => call(r.gd)), name).toEqual({ ok: false });
            expect(r.errors).toEqual([]);
        }
    });

    it('a readied selected slot still gets its error', () => {
        for (const [name, call] of calls) {
            const r = world([slot(1, -2)], 1);
            expect(call(r.gd), name).toBe(false);
            expect(r.errors.length).toBe(1);
        }
    });
});

describe('gamelobby onLeaveClicked', () => {
    const other = slot(9, -3, 8); // another human in the game: leaving is checked
    const leave = (mine: Any[]) => {
        const r = world([...mine, other], 1);
        r.gd.onLeaveClicked();
        return { location: String(r.world.g.location), errors: r.errors };
    };
    const LEFT = 'gamelobby.php?gameid=3&leave=true';

    it('stays when any of my slots has a confirmed fleet (raw legacy left when an unready slot came first)', () => {
        const mine = [slot(1, -3), slot(2, -2)];
        const want = { location: 'gamelobby.php?gameid=3', errors: ['You have already confirmed a fleet for this game, you cannot now leave!'] };
        expect(leave(mine)).toEqual(want);
    });

    it('answers as before otherwise', async () => {
        const cases: Any[][] = [[slot(1, -3)], [slot(1, -3), slot(2, -3)], [slot(1, -2), slot(2, -3)], [slot(1, -1)], []];
        await expectRecorded(cases.map((mine) => [mine, leave(mine)]), 'fixes.gamelobby.leave');
        expect(leave([slot(1, -3)]).location).toBe(LEFT);
        expect(leave([]).location).toBe('gamelobby.php?gameid=3');
    });
});
