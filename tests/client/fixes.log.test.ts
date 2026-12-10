/**
 * ts-client-fixes, the combat log and order submission: a jumped ship with a numeric name threw in logDestroyedShip; a
 * missing fire.notes printed "undefined"; one order whose shooter or weapon is unknown threw in groupByShipAndWeapon and
 * lost the whole turn's log; a throwing construcGamedata left submitGamedata's blocking overlay (and `submiting`) up for
 * good; a null submit reply threw in successSubmit. (The missing note is checked in combatLog.compare.test.ts.) As the other fixes.* tests: the TS answers as the UNPATCHED legacy
 * where it worked, as intended where it was wrong, and as the patched legacy (support/legacyFixes.ts) everywhere.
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
const KEYS = ['ajaxInterface', // not combatLog: its jQuery ready handler runs after a test and reads window.combatLog
     'gamedata', 'shipManager', 'weaponManager', 'confirm', 'mathlib', '$', 'jQuery'];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; } document.body.innerHTML = ''; });

function worlds(file: string, globals: () => Record<string, unknown>) {
    const raw = createLegacyWorld([file], globals(), true);
    const patched = createLegacyWorld([file], globals());
    const { document: _page, ...own } = globals() as Any;
    Object.assign(w, own);
    loadPortedFiles([file], window);
    return { raw, patched, ts: w as Any };
}

describe('combatLog.logDestroyedShip', () => {
    it('a jumped ship with a numeric name is logged (raw legacy threw); every other case as raw legacy', () => {
        const { raw, patched, ts } = worlds('client/combatLog.js', () => ({ $: jq, jQuery: jq, document, gamedata: {}, shipManager: {} }));
        const run = (W: Any, name: unknown, jumped: boolean) => {
            document.body.innerHTML = '<div id="logLive"></div>';
            const result = outcome(() => { W.combatLog.logDestroyedShip({ id: 4, name }, jumped); return null; });
            return { result, html: document.getElementById('logLive')!.innerHTML };
        };
        for (const name of ['Bin\'Tak', 42]) {
            for (const jumped of [false, true]) {
                const label = `${name} jumped ${jumped}`;
                const got = run(ts, name, jumped);
                expect(got.result, label).toEqual(outcome(() => null));
                expect(run(patched, name, jumped), label).toEqual(got);
                if (name === 42 && jumped) {
                    expect(got.html).toContain('>42</span>');
                    expect(run(raw, name, jumped).result).toHaveProperty('threw');
                } else {
                    // the HYPERSPACE: header on a jump is a TS feature (support/legacyFixes/tsFeatures.ts): raw legacy has none
                    const header = '<span class="logheader hyperspace leaving">HYPERSPACE: </span>';
                    expect(got.html.includes(header), label).toBe(jumped);
                    expect(run(raw, name, jumped), label).toEqual({ ...got, html: got.html.replace(header, '') });
                }
            }
        }
    });
});

describe('combatLog.groupByShipAndWeapon', () => {
    it('skips an order whose shooter or weapon is unknown (raw legacy threw); the rest grouped as raw legacy', () => {
        const ships: Any[] = [
            { id: 1, systems: [{ id: 10, priority: 2, constructor: { name: 'Laser' } }, { id: 11, priority: 1, constructor: { name: 'Pulse' } }] },
            { id: 2, systems: [{ id: 20, priority: 3, constructor: { name: 'Rail' } }] }
        ];
        const globals = () => ({
            $: jq, jQuery: jq, document,
            gamedata: { getShip: (id: number) => ships.find((s) => s.id === id) ?? null },
            shipManager: { systems: { getSystem: (ship: Any, id: number) => ship.systems.find((s: Any) => s.id === id) ?? null } }
        });
        const { raw, patched, ts } = worlds('client/combatLog.js', globals);
        const order = (id: number, shooterid: number, weaponid: number, targetid = 2) => ({ id, type: 'normal', shooterid, weaponid, targetid, firingMode: 1 });
        const good = [order(1, 1, 10), order(2, 1, 11), order(3, 2, 20, 1), order(4, 1, 10)];
        const run = (W: Any, orders: Any[]) => {
            W.combatLog.logKindKey = () => '';
            return outcome(() => toPlain(W.combatLog.groupByShipAndWeapon(orders)));
        };
        const clean = run(ts, good);
        expect(run(raw, good)).toEqual(clean);
        expect(run(patched, good)).toEqual(clean);
        for (const bad of [order(5, 1, 99), order(6, 7, 10)]) {
            const orders = [...good.slice(0, 2), bad, ...good.slice(2)];
            expect(run(ts, orders), `bad ${bad.id}`).toEqual(clean);
            expect(run(patched, orders)).toEqual(clean);
            expect(run(raw, orders)).toHaveProperty('threw');
        }
    });
});

describe('ajaxInterface.submitGamedata / successSubmit', () => {
    const globals = () => ({ $: jq, jQuery: jq, document, gamedata: { waiting: false, goToWaiting: () => undefined, parseServerData: () => undefined } });

    it('a throwing construcGamedata: overlay down, submiting cleared, an error shown, nothing sent (raw legacy: stuck)', () => {
        const { raw, patched, ts } = worlds('client/ajaxInterface.js', globals);
        const run = (W: Any) => {
            const log: string[] = [];
            Object.assign(W.ajaxInterface, {
                submiting: false,
                showBlockingOverlay: () => log.push('overlay on'), hideBlockingOverlay: () => log.push('overlay off'),
                construcGamedata: () => { throw new Error('no movement'); },
                ajaxWithRetry: () => log.push('sent')
            });
            W.confirm = { exception: (d: Any) => log.push(`exception ${d.error}`) };
            W.gamedata.goToWaiting = () => log.push('waiting');
            const result = outcome(() => W.ajaxInterface.submitGamedata());
            return { result, log, submiting: W.ajaxInterface.submiting };
        };
        const got = run(ts);
        expect(got).toEqual({ result: outcome(() => undefined), log: ['overlay on', 'overlay off', 'exception Could not send your orders: Error: no movement'], submiting: false });
        expect(run(patched)).toEqual(got);
        const legacy = run(raw);
        expect(legacy.result).toHaveProperty('threw');
        expect(legacy.log).toEqual(['overlay on']);
        expect(legacy.submiting).toBe(true);
    });

    it('successSubmit: a null reply is ignored (raw legacy threw); an error or a game reply as raw legacy', () => {
        const { raw, patched, ts } = worlds('client/ajaxInterface.js', globals);
        const run = (W: Any, data: Any) => {
            const log: string[] = [];
            W.confirm = { exception: (d: Any) => log.push(`exception ${d.error}`) };
            W.gamedata.parseServerData = (d: Any) => log.push(`parse ${JSON.stringify(d)}`);
            W.gamedata.waiting = true;
            W.ajaxInterface.submiting = true;
            const result = outcome(() => W.ajaxInterface.successSubmit(data));
            return { result, log, waiting: W.gamedata.waiting, submiting: W.ajaxInterface.submiting };
        };
        for (const data of [null, { error: 'bad' }, { id: 5 }]) {
            const got = run(ts, data);
            expect(run(patched, data), JSON.stringify(data)).toEqual(got);
            if (data === null) {
                expect(got).toEqual({ result: outcome(() => undefined), log: ['parse null'], waiting: true, submiting: false });
                expect(run(raw, data).result).toHaveProperty('threw');
            } else {
                expect(run(raw, data), JSON.stringify(data)).toEqual(got);
            }
        }
    });
});

