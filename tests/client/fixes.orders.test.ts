/**
 * ts-client-fixes, order handling: the EW buttons (a type string or "" where an entry was expected threw; de-assigning an
 * entry no longer in ship.EW removed the LAST row), an OSAT turn (requiredThrust stored as the number 0) and the ajax
 * queue (a throwing success/error handler never released it, so every later request waited for good). As the other
 * fixes.* tests: the TS answers as intended where legacy was wrong, and as recorded everywhere (data/recorded/fixes.orders.*.json,
 * recorded while it still answered as the UNPATCHED legacy where that worked and as the patched legacy everywhere).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { loadJQuery } from './support/legacyWorld';
import { outcome, toPlain } from './support/plain';
import { expectRecordedForAll } from './support/recorded';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const w = window as Any;
const jq = w.jQuery;
const KEYS = ['ew', 'shipManager', 'gamedata', 'webglScene', 'mathlib', 'ajaxInterface', '$', 'jQuery', 'confirm'];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; } document.body.innerHTML = ''; });

function worlds(file: string, globals: () => Record<string, unknown>) {
    const { document: _page, ...own } = globals(); // the TS world IS the window: its document is already there
    Object.assign(w, own);
    loadPortedFiles([file], window);
    return { ts: w as Any };
}

// ------------------------------------------------------------------------------------------ EW buttons

describe('ew.buttonDeassignEW / assignEW', () => {
    const globals = () => ({
        $: jq, jQuery: jq,
        gamedata: { waiting: false, gamephase: 1, turn: 3, getShip: () => null },
        shipManager: { hasSpecialAbility: () => false, criticals: { hasCritical: () => 0 }, systems: { getSystemByName: () => ({}) } },
        webglScene: { customEvent: () => undefined }, confirm: { error: () => undefined }
    });
    const prepare = (W: Any) => {
        Object.assign(W.ew, {
            isLateEwWindowOpen: () => false, canDeallocateEwNow: () => true, canAllocateEwNow: () => true, isEwSuspended: () => false,
            getEwLeftFor: () => 5, getElintShortfalls: () => null, noteElintShortfall: () => undefined, getEWByType: () => 0
        });
        return W;
    };
    const rows = () => [{ type: 'OEW', amount: 1, targetid: 7 }, { type: 'DEW', amount: 2, targetid: -1 }, { type: 'CCEW', amount: 1, targetid: -1 }];

    /** Click the de-assign button of a row whose data is `entry` (an index into ship.EW, a stray entry, or a string). */
    const deassign = (W: Any, which: number | 'stray' | string) => {
        const ship: Any = { id: 1, EW: rows() };
        const entry = typeof which === 'number' ? ship.EW[which] : which === 'stray' ? { type: 'OEW', amount: 1, targetid: 9 } : which;
        document.body.innerHTML = '<div class="row"><span class="minus"></span></div>';
        jq('.row').data('ship', ship).data('EW', entry);
        const result = outcome(() => W.ew.buttonDeassignEW.call(jq('.minus')[0], {}));
        return { result, EW: toPlain(ship.EW), data: jq('.row').data('EW') === entry ? 'same' : jq('.row').data('EW') };
    };

    it('de-assign: rows in ship.EW as recorded; a stray entry no longer removes the last row; strings no longer throw', async () => {
        const { ts } = worlds('client/ew.js', globals);
        prepare(ts);
        await expectRecordedForAll('fixes.orders.deassign', [0, 1, 'stray', 'OEW', 'DEW', ''], (which) => deassign(ts, which as Any));
        for (const which of [0, 1, 'stray', 'OEW', 'DEW', '']) {
            const got = deassign(ts, which as Any);
            if (which === 'stray') expect(got.EW).toEqual(toPlain(rows()));
            if (typeof which === 'string' && which !== 'stray') expect(got.result).toEqual(outcome(() => undefined));
        }
        expect(deassign(ts, 0).EW).toEqual(toPlain(rows().slice(1))); // a 1-point row goes
        expect((deassign(ts, 1).EW as Any)[1]).toEqual({ type: 'DEW', amount: 1, targetid: -1 }); // a 2-point row drops to 1
    });

    it('assign: an entry object as recorded; another type string no longer throws', async () => {
        const { ts } = worlds('client/ew.js', globals);
        prepare(ts);
        const run = (W: Any, entry: Any) => {
            const ship: Any = { id: 1, EW: rows(), osat: false, flight: false };
            const e = entry === 'row' ? ship.EW[0] : entry;
            return { result: outcome(() => W.ew.assignEW(ship, e)), EW: toPlain(ship.EW) };
        };
        await expectRecordedForAll('fixes.orders.assign', ['row', 'OEW', 'DEW', '', 'CCEW', 'Detect Stealth'], (entry) => run(ts, entry));
        for (const entry of ['row', 'OEW', 'DEW', '', 'CCEW', 'Detect Stealth']) {
            if (!['OEW', 'DEW', ''].includes(entry)) continue;
            const got = run(ts, entry);
            expect(got.result, entry).toEqual(outcome(() => undefined));
            expect(got.EW).toEqual(toPlain(rows()));
        }
    });
});

// ------------------------------------------------------------------------------------------ OSAT turn

describe('movement.doNormalTurn on an OSAT', () => {
    it('stores requiredThrust as an empty array, and the thrust calculations over the row work (raw legacy: 0, which threw)', async () => {
        const globals = () => ({
            gamedata: { turn: 3, gamephase: 2 },
            mathlib: { addToHexFacing: (f: number, s: number) => (f + s + 6) % 6 },
            shipManager: { getIniativeOrder: () => 2, systems: { isDestroyed: () => false } },
            webglScene: { customEvent: () => undefined }
        });
        const { ts } = worlds('client/movement.js', globals);
        const run = (W: Any, osat: boolean) => {
            const ship: Any = {
                id: 1, osat, flight: false, systems: [], turncost: 1, turndelaycost: 1,
                movement: [{ id: 1, type: 'start', turn: 3, commit: true, position: { q: 0, r: 0 }, facing: 0, heading: 0, speed: 0, value: 0, requiredThrust: [], assignedThrust: [], preturn: false }]
            };
            Object.assign(W.shipManager.movement, { isChargeSnap: () => false, calculateRequiredThrust: () => [1, null, null, null, null] });
            const turn = outcome(() => W.shipManager.movement.doNormalTurn(ship, true));
            const row = ship.movement[1];
            const after = row ? outcome(() => W.shipManager.movement.calculateThrustStillReq(ship, row)) : null;
            return { turn, row: toPlain(row), after };
        };
        await expectRecordedForAll('fixes.orders.osatTurn', [true, false], (osat) => run(ts, osat));
        const got = run(ts, true);
        expect((got.row as Any).requiredThrust).toEqual([]);
        expect(got.after).not.toHaveProperty('threw');
    });
});

// ------------------------------------------------------------------------------------------ ajax queue

describe('ajaxInterface.ajaxWithRetry', () => {
    it('a throwing success or error handler still releases the queue: the next request runs (raw legacy: never)', async () => {
        const run = async (W: Any) => {
            const ran: string[] = [];
            let call = 0;
            const fakeAjax = (opts: Any) => {
                const n = ++call;
                ran.push(`ajax ${n}`);
                setTimeout(() => {
                    try { // the handlers' own errors surface here, as on the page (logged, not caught by the queue)
                        if (n === 2) opts.error({ status: 500 }, 'error', 'boom');
                        else opts.success({ n }, 'success', {});
                    } catch (e) { ran.push(`threw ${(e as Error).message}`); }
                    opts.complete && opts.complete({}, 'done');
                }, 0);
                return {};
            };
            W.$.ajax = fakeAjax;
            W.ajaxInterface.ajaxWithRetry({ url: 'a', success: () => { ran.push('success 1'); throw new Error('handler 1'); } });
            W.ajaxInterface.ajaxWithRetry({ url: 'b', retryCodes: [], error: () => { ran.push('error 2'); throw new Error('handler 2'); } });
            W.ajaxInterface.ajaxWithRetry({ url: 'c', success: () => ran.push('success 3') });
            for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 5));
            return ran;
        };
        const $ = jq;
        const mk = () => ({ $: Object.assign((...a: Any[]) => $(...a), $, { ajax: undefined }), jQuery: $, document });
        const { ts } = worlds('client/ajaxInterface.js', mk);
        const got = await run(ts);
        expect(got).toEqual(['ajax 1', 'success 1', 'threw handler 1', 'ajax 2', 'error 2', 'threw handler 2', 'ajax 3', 'success 3']);
    });
});

// ------------------------------------------------------------------------------------------ canPivot

describe('movement.canPivot', () => {
    it('an agile ship may start the opposite pivot in both directions (raw legacy: only a right-pivoting one); others as before', () => {
        const globals = () => ({
            gamedata: { turn: 3, gamephase: 2 },
            shipManager: { isDestroyed: () => false, isAdrift: () => false, systems: { isEngineDestroyed: () => false } }
        });
        const { ts } = worlds('client/movement.js', globals);
        const run = (W: Any, agile: boolean, pivoting: string, right: boolean) => {
            Object.assign(W.shipManager.movement, {
                hasJumpedOut: () => false, isRedlineCooling: () => false, extendedTurnForbids: () => false, isManeuverBlockedByAttachment: () => false,
                isRolling: () => false, hasPivoted: () => ({ left: false, right: false }), hasTurnedIntoPivot: () => false,
                isPivoting: () => pivoting, getRemainingEngineThrust: () => 10
            });
            return W.shipManager.movement.canPivot({ agile, flight: false, osat: false, attached: {}, pivotcost: 1 }, right);
        };
        for (const agile of [true, false]) {
            for (const pivoting of ['no', 'left', 'right']) {
                for (const right of [true, false]) {
                    const label = `agile ${agile}, pivoting ${pivoting}, right ${right}`;
                    const opposite = (right && pivoting === 'left') || (!right && pivoting === 'right');
                    const got = run(ts, agile, pivoting, right);
                    expect(got, label).toBe(!opposite || agile);
                }
            }
        }
    });
});
