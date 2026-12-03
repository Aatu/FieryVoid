/**
 * ts-client-fixes, order handling: the EW buttons (a type string or "" where an entry was expected threw; de-assigning an
 * entry no longer in ship.EW removed the LAST row), an OSAT turn (requiredThrust stored as the number 0) and the ajax
 * queue (a throwing success/error handler never released it, so every later request waited for good). As the other
 * fixes.* tests: the TS answers as the UNPATCHED legacy where it worked, as intended where it was wrong, and as the
 * patched legacy (support/legacyFixes.ts) everywhere.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery } from './support/legacyWorld';
import { outcome, toPlain } from './support/plain';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const w = window as Any;
const jq = w.jQuery;
const KEYS = ['ew', 'shipManager', 'gamedata', 'webglScene', 'mathlib', 'ajaxInterface', '$', 'jQuery', 'confirm'];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; } document.body.innerHTML = ''; });

function worlds(file: string, globals: () => Record<string, unknown>) {
    const raw = createLegacyWorld([file], globals(), true);
    const patched = createLegacyWorld([file], globals());
    const { document: _page, ...own } = globals(); // the TS world IS the window: its document is already there
    Object.assign(w, own);
    loadPortedFiles([file], window);
    return { raw, patched, ts: w as Any };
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

    it('de-assign: rows in ship.EW as raw legacy; a stray entry no longer removes the last row; strings no longer throw', () => {
        const { raw, patched, ts } = worlds('client/ew.js', globals);
        for (const W of [raw, patched, ts]) prepare(W);
        for (const which of [0, 1, 'stray', 'OEW', 'DEW', '']) {
            const got = deassign(ts, which as Any);
            expect(deassign(patched, which as Any), String(which)).toEqual(got);
            const legacy = deassign(raw, which as Any);
            if (typeof which === 'number') expect(legacy, String(which)).toEqual(got);
            else expect(legacy, String(which)).not.toEqual(got);
            if (which === 'stray') { expect(got.EW).toEqual(toPlain(rows())); expect(legacy.EW).toEqual(toPlain(rows().slice(0, 2))); }
            if (typeof which === 'string' && which !== 'stray') { expect(got.result).toEqual(outcome(() => undefined)); expect(legacy.result).toHaveProperty('threw'); }
        }
        expect(deassign(ts, 0).EW).toEqual(toPlain(rows().slice(1))); // a 1-point row goes
        expect((deassign(ts, 1).EW as Any)[1]).toEqual({ type: 'DEW', amount: 1, targetid: -1 }); // a 2-point row drops to 1
    });

    it('assign: an entry object as raw legacy; another type string no longer throws', () => {
        const { raw, patched, ts } = worlds('client/ew.js', globals);
        for (const W of [raw, patched, ts]) prepare(W);
        const run = (W: Any, entry: Any) => {
            const ship: Any = { id: 1, EW: rows(), osat: false, flight: false };
            const e = entry === 'row' ? ship.EW[0] : entry;
            return { result: outcome(() => W.ew.assignEW(ship, e)), EW: toPlain(ship.EW) };
        };
        for (const entry of ['row', 'OEW', 'DEW', '', 'CCEW', 'Detect Stealth']) {
            const got = run(ts, entry);
            expect(run(patched, entry), entry).toEqual(got);
            const legacy = run(raw, entry);
            if (['OEW', 'DEW', ''].includes(entry)) { expect(got.result, entry).toEqual(outcome(() => undefined)); expect(legacy.result, entry).toHaveProperty('threw'); expect(got.EW).toEqual(toPlain(rows())); }
            else expect(legacy, entry).toEqual(got);
        }
    });
});

// ------------------------------------------------------------------------------------------ OSAT turn

describe('movement.doNormalTurn on an OSAT', () => {
    it('stores requiredThrust as an empty array, and the thrust calculations over the row work (raw legacy: 0, which threw)', () => {
        const globals = () => ({
            gamedata: { turn: 3, gamephase: 2 },
            mathlib: { addToHexFacing: (f: number, s: number) => (f + s + 6) % 6 },
            shipManager: { getIniativeOrder: () => 2, systems: { isDestroyed: () => false } },
            webglScene: { customEvent: () => undefined }
        });
        const { raw, patched, ts } = worlds('client/movement.js', globals);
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
        for (const osat of [true, false]) {
            const got = run(ts, osat);
            expect(run(patched, osat), `osat ${osat}`).toEqual(got);
            const legacy = run(raw, osat);
            if (osat) {
                expect((got.row as Any).requiredThrust).toEqual([]);
                expect(got.after).not.toHaveProperty('threw');
                expect((legacy.row as Any).requiredThrust).toBe(0);
                expect(legacy.after).toHaveProperty('threw');
            } else {
                expect(legacy).toEqual(got);
            }
        }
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
        const { raw, patched, ts } = worlds('client/ajaxInterface.js', mk);
        const got = await run(ts);
        expect(got).toEqual(['ajax 1', 'success 1', 'threw handler 1', 'ajax 2', 'error 2', 'threw handler 2', 'ajax 3', 'success 3']);
        expect(await run(patched)).toEqual(got);
        expect(await run(raw)).toEqual(['ajax 1', 'success 1', 'threw handler 1']); // the queue stuck after the first handler threw
    });
});

// ------------------------------------------------------------------------------------------ canPivot

describe('movement.canPivot', () => {
    it('an agile ship may start the opposite pivot in both directions (raw legacy: only a right-pivoting one); others as raw legacy', () => {
        const globals = () => ({
            gamedata: { turn: 3, gamephase: 2 },
            shipManager: { isDestroyed: () => false, isAdrift: () => false, systems: { isEngineDestroyed: () => false } }
        });
        const { raw, patched, ts } = worlds('client/movement.js', globals);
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
                    expect(run(patched, agile, pivoting, right), label).toBe(got);
                    // raw legacy: an agile ship pivoting LEFT could not start a right pivot
                    expect(run(raw, agile, pivoting, right), label).toBe(agile && right && pivoting === 'left' ? false : got);
                }
            }
        }
    });
});
