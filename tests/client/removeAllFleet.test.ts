/**
 * TS-only (the user, 2026-12-12): "Remove All" at the far right of the Load Fleet by #ID row - presses Remove for every unit in
 * the selected slot's Your Fleet list, after a confirm. There is no legacy twin, so nothing to compare with.
 *
 * - removeAllOffered: the link shows only while the selected slot has a unit and the viewer may still edit it (own slot, or a CPU
 *   slot for the creator; not readied) - hidden, not greyed, otherwise.
 * - removeAllShips: asks first; yes empties that slot only (other slots' units stay) and redraws as a row's Remove does.
 *
 * gamelobby.ts runs for real on the jsdom window; playerManager, confirm and the list redraws are stubs/recorders.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { loadJQuery } from './support/pageGlobals';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const ME = 5;
const MESSAGE = 'Are you sure you want to remove all ships in your purchased fleet?';

interface World { gd: Any; asked: string[]; answer: { yes: boolean }; redraws: string[] }

function setUp(opts: { lastphase?: number; playerid?: number; ships?: Any[] } = {}): World {
    loadJQuery();
    const w = window as Any;
    w.$ = w.jQuery;
    document.body.innerHTML = '<button type="button" id="lbRemoveAll" hidden>Remove All</button>';
    const slots: Record<number, Any> = {
        1: { slot: 1, playerid: opts.playerid ?? ME, points: 3500, lastphase: opts.lastphase ?? -3 },
        2: { slot: 2, playerid: 9, points: 3500, lastphase: -3 }
    };
    w.playerManager = { getSlotById: (id: Any) => slots[id] ?? null };
    const asked: string[] = [];
    const answer = { yes: true };
    w.confirm = { confirm: (msg: string, yes: () => void) => { asked.push(msg); if (answer.yes) yes(); } };
    loadPortedFiles(['client/gamelobby.js'], window);
    const gd = w.gamedata;
    gd.thisplayer = ME;
    gd.selectedSlot = 1;
    gd.rules = {};
    gd.slots = slots;
    gd.ships = opts.ships ?? [
        { id: 1, slot: 1, phpclass: 'Hyperion' },
        { id: 2, slot: 2, phpclass: 'GQuan' },
        { id: 3, slot: 1, phpclass: 'Omega' },
        { id: 4, slot: 1, phpclass: 'AuroraStarfury' }
    ];
    const redraws: string[] = [];
    gd.constructFleetList = () => redraws.push('constructFleetList');
    gd.calculateFleet = () => redraws.push('calculateFleet');
    gd.populateFleetDropdown = () => redraws.push('populateFleetDropdown');
    return { gd, asked, answer, redraws };
}

describe('Remove All (TS-only)', () => {
    beforeEach(() => { document.body.innerHTML = ''; });

    describe('removeAllOffered', () => {
        it('with units in an own, unreadied slot - and the link is shown', () => {
            const { gd } = setUp();
            expect(gd.removeAllOffered()).toBe(true);
            gd.refreshRemoveAllLink();
            expect((document.getElementById('lbRemoveAll') as HTMLButtonElement).hidden).toBe(false);
        });
        it('not when the slot has no units (only another slot does) - and the link is hidden', () => {
            const { gd } = setUp({ ships: [{ id: 2, slot: 2, phpclass: 'GQuan' }] });
            expect(gd.removeAllOffered()).toBe(false);
            (document.getElementById('lbRemoveAll') as HTMLButtonElement).hidden = false;
            gd.refreshRemoveAllLink();
            expect((document.getElementById('lbRemoveAll') as HTMLButtonElement).hidden).toBe(true);
        });
        it('not on a readied slot', () => {
            expect(setUp({ lastphase: -2 }).gd.removeAllOffered()).toBe(false);
        });
        it("not on someone else's slot", () => {
            expect(setUp({ playerid: 9 }).gd.removeAllOffered()).toBe(false);
        });
    });

    describe('removeAllShips', () => {
        it('asks first, then empties the selected slot only and redraws', () => {
            const { gd, asked, redraws } = setUp();
            gd.removeAllShips();
            expect(asked).toEqual([MESSAGE]);
            expect(gd.ships.map((s: Any) => s.id)).toEqual([2]);
            expect(redraws).toEqual(['constructFleetList', 'calculateFleet', 'populateFleetDropdown']);
        });
        it('keeps everything when the player says no', () => {
            const { gd, asked, answer, redraws } = setUp();
            answer.yes = false;
            gd.removeAllShips();
            expect(asked).toEqual([MESSAGE]);
            expect(gd.ships.map((s: Any) => s.id)).toEqual([1, 2, 3, 4]);
            expect(redraws).toEqual([]);
        });
        it('skips holes a row Remove left (delete) without touching other slots', () => {
            const ships: Any[] = [{ id: 1, slot: 1 }, { id: 2, slot: 2 }, { id: 3, slot: 1 }];
            delete ships[1];
            ships.push({ id: 5, slot: 2 });
            const { gd } = setUp({ ships });
            gd.removeAllShips();
            expect(Object.values(gd.ships).map((s: Any) => s.id)).toEqual([5]);
        });
        it('does nothing, and does not ask, on a readied slot', () => {
            const { gd, asked } = setUp({ lastphase: -2 });
            gd.removeAllShips();
            expect(asked).toEqual([]);
            expect(gd.ships).toHaveLength(4);
        });
    });
});
