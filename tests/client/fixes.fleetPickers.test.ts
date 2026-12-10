/**
 * ts-client-fixes, fleet list and pickers: the fleet list's mine rows (user ruling: a row shows the premium-inclusive
 * price the lobby charges, its current value keeps the group's own damaged/total ratio, so rows sum to the header) and
 * the vortex facing control's double-event guard (one 350ms window shared by
 * all three buttons swallowed a turn quickly followed by Ok, or Ok after a turn, so the second button did nothing).
 * It is now kept per button, as gateSignal's is. As the other fixes.* tests: the TS answers as the UNPATCHED legacy
 * where it worked, as intended where it was wrong, and as the patched legacy (support/legacyFixes.ts) everywhere.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery } from './support/legacyWorld';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const w = window as Any;
const jq = w.jQuery;
const KEYS = ['UI', '$', 'jQuery', 'gamedata', 'shipManager', 'fleetListManager'];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
// fleetList.ts sets up in a jQuery ready callback, which jQuery runs on a timer: let it run while
// window.fleetListManager is still there (else it throws after the test, an unhandled error).
afterEach(async () => { vi.useRealTimers(); await new Promise((resolve) => setTimeout(resolve, 0)); document.body.innerHTML = ''; for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; } });

const FILE = 'client/UI/vortexFacing.js';
const START = 1_700_000_000_000;

function worlds() {
    vi.useFakeTimers({ toFake: ['Date'], now: START });
    const globals = () => ({ $: jq, jQuery: jq, Date: globalThis.Date });
    const raw = createLegacyWorld([FILE], globals(), true);
    const patched = createLegacyWorld([FILE], globals());
    delete w.UI;
    Object.assign(w, { $: jq, jQuery: jq });
    loadPortedFiles([FILE], window);
    return { raw, patched, ts: w as Any };
}

/** Press buttons at the given ms offsets; returns what actually ran (turn steps and confirms). */
function press(W: Any, steps: [string, number, string?][]) {
    const V = W.UI.vortexFacing;
    const ran: unknown[] = [];
    V.turn = (step: number) => { ran.push(step); };
    V.confirm = () => { ran.push('ok'); };
    V.lastActionTime = 0;
    const ev = (type: string) => ({ type, preventDefault: () => undefined, stopPropagation: () => undefined });
    const cb: Record<string, string> = { left: 'turnLeftCallback', right: 'turnRightCallback', ok: 'confirmCallback' };
    for (const [button, at, type] of steps) {
        vi.setSystemTime(START + at);
        V[cb[button]!](ev(type ?? 'click'));
    }
    return ran;
}

describe('vortexFacing double-event guard', () => {
    const cases: { name: string; steps: [string, number, string?][]; fixed: boolean }[] = [
        { name: 'tap on turn (touchstart + ghost click) still turns once', steps: [['right', 0, 'touchstart'], ['right', 300]], fixed: false },
        { name: 'tap on Ok (touchstart + ghost click) confirms once', steps: [['ok', 0, 'touchstart'], ['ok', 300]], fixed: false },
        { name: 'slow presses all act', steps: [['left', 0], ['right', 400], ['ok', 800]], fixed: false },
        { name: 'turn then Ok quickly: Ok now acts', steps: [['right', 0], ['ok', 200]], fixed: true },
        { name: 'left then right quickly: both act', steps: [['left', 0], ['right', 100]], fixed: true },
        { name: 'tapped turn then tapped Ok: Ok acts once (legacy reached it only through the ghost click)', steps: [['left', 0, 'touchstart'], ['left', 300], ['ok', 320, 'touchstart'], ['ok', 600]], fixed: false },
    ];
    for (const c of cases) {
        it(c.name, () => {
            const { raw, patched, ts } = worlds();
            const got = press(ts, c.steps);
            expect(press(patched, c.steps)).toEqual(got);
            const legacy = press(raw, c.steps);
            if (c.fixed) expect(legacy).not.toEqual(got);
            else expect(legacy).toEqual(got);
        });
    }

    it('turn then Ok quickly: exact results', () => {
        const { raw, ts } = worlds();
        expect(press(ts, [['right', 0], ['ok', 200]])).toEqual([1, 'ok']);
        expect(press(raw, [['right', 0], ['ok', 200]])).toEqual([1]);
        expect(press(ts, [['left', 0, 'touchstart'], ['left', 300], ['ok', 320, 'touchstart'], ['ok', 600]])).toEqual([-1, 'ok']);
    });
});

// ------------------------------------------------------------------------------------------ fleet list mine rows

describe('fleetList mine rows', () => {
    const FL = 'client/UI/fleetList.js';
    const PAGE = '<div id="fleetListBody"></div><div id="logtemplates"><div class="fleetlistentry"><div class="fleetheader"></div><div class="fleetlist"><div class="fleetlistline"></div></div></div></div>';
    const mine = (id: number, shipClass: string, pointCost: number, bulkBuy: number, combatValue?: number) =>
        ({ id, shipClass, pointCost, bulkBuy, combatValue, mine: true, spawned: -1, userid: 1, slot: 1, shipSizeClass: 0 });
    // Class A: 2 x 5 mines at 10, one group half damaged; class B: 3 mines at 20. Lobby: round((100 + 160) * 1.1) = 286.
    const ships = () => [mine(1, 'A', 10, 5, 100), mine(2, 'A', 10, 5, 50), mine(3, 'B', 20, 3)];
    const globals = () => ({
        $: jq, jQuery: jq,
        gamedata: { ships: ships(), turn: 3, gamephase: 1, isTerrain: () => false, getFleetHeaderColorRGB: () => 'red' },
        shipManager: { systems: { getSystemByName: () => null }, getIniativeOrder: () => 1 }
    });
    const slot = () => ({ slot: 1, playerid: 1, team: 1, playername: 'p', surrendered: null, depavailable: 0, waiting: false });

    const build = (W: Any) => {
        document.body.innerHTML = PAGE;
        const M = W.fleetListManager;
        M.createFleetList(slot(), jq('#logtemplates .fleetlistentry'));
        const rows = jq('#fleetListBody .minerow').toArray().map((el: Element) =>
            [jq(el).attr('data-sort-name'), jq(el).find('.value').text(), jq(el).attr('data-sort-value')]);
        return { rows, header: jq('#fleetListBody .fleetcp').text() };
    };
    const worlds = () => {
        const raw = createLegacyWorld([FL], { ...globals(), document }, true);
        const patched = createLegacyWorld([FL], { ...globals(), document });
        Object.assign(w, globals());
        loadPortedFiles([FL], window);
        return { raw, patched, ts: w as Any };
    };

    it('rows carry the lobby premium and the group ratio, and sum to the header', () => {
        const { raw, patched, ts } = worlds();
        const got = build(ts);
        expect(got).toEqual({ rows: [['a (10)', '134/179CP', '134'], ['b (3)', '107/107CP', '107']], header: '241 / 286 CP' });
        expect(build(patched)).toEqual(got);
        // Raw legacy: rows show the plain sums, and the header's current value used the first mine's combatValue.
        expect(build(raw)).toEqual({ rows: [['a (10)', '75/100CP', '75'], ['b (3)', '60/60CP', '60']], header: '286 / 286 CP' });
    });
});
