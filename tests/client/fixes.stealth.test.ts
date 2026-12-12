/**
 * ts-client-fixes: stealth systems read off ships that don't have them. A Torvalus ship without a ShadingField (the Black
 * Dagger carries an AlphaShadingField) made weaponManager.isHidden throw, so every fire click from it threw; the same
 * for a Cloaking ship without a CloakingDevice; and a Shade Modulator in mode 4 aimed at such a ship threw instead of
 * showing its error. As the other fixes.* tests: the TS answers as intended where legacy threw, and as recorded
 * everywhere (data/recorded/fixes.stealth.*.json, recorded while it still answered as the patched legacy).
 *
 * targetShip's ram warning and cancelFire are checked in weaponManager.orders.compare.test.ts (its guards).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { CLASS_FILE_ORDER, tsClassWorld, type ClassWorld } from './support/classFiles';
import { outcome } from './support/plain';
import { expectRecordedForAll } from './support/recorded';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const w = window as Any;
const KEYS = ['shipManager', 'gamedata', 'weaponManager'];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
const open: ClassWorld[] = [];
afterEach(() => {
    while (open.length) open.pop()!.restore();
    for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; }
});

/** A shipManager whose systems answer from `ship.systems` by name, and whose special abilities are `ship.abilities`. */
const shipManager = () => ({
    systems: { getSystemByName: (ship: Any, name: string) => ship.systems.find((s: Any) => s.name === name) ?? null },
    hasSpecialAbility: (ship: Any, a: string) => (ship.abilities ?? []).includes(a)
});

const SHIPS: Array<[string, Any]> = [
    ['Torvalus, active ShadingField', { faction: 'Torvalus Speculators', systems: [{ name: 'ShadingField', active: true }] }],
    ['Torvalus, inactive ShadingField', { faction: 'Torvalus Speculators', systems: [{ name: 'ShadingField', active: false }] }],
    ['Torvalus, AlphaShadingField only (Black Dagger)', { faction: 'Torvalus Speculators', systems: [{ name: 'AlphaShadingField', active: true }] }],
    ['Cloaking, active device', { faction: 'X', abilities: ['Cloaking'], systems: [{ name: 'CloakingDevice', active: true }] }],
    ['Cloaking, inactive device', { faction: 'X', abilities: ['Cloaking'], systems: [{ name: 'CloakingDevice', active: false }] }],
    ['Cloaking, no device', { faction: 'X', abilities: ['Cloaking'], systems: [] }],
    ['neither', { faction: 'Narn Regime', systems: [] }]
];

describe('weaponManager.isHidden', () => {
    it('a ship without the stealth system is not hidden (raw legacy threw)', () => {
        Object.assign(w, { shipManager: shipManager(), gamedata: {} });
        loadPortedFiles(['client/weaponManager.js'], window);
        const ts = w;
        const want = [true, false, false, true, false, false, false];
        SHIPS.forEach(([label, ship], i) => {
            const got = outcome(() => ts.weaponManager.isHidden(ship));
            expect(got, label).toEqual(outcome(() => want[i]));
        });
    });
});

describe('ShadeModulator.doMultipleFireOrders, mode 4', () => {
    it('a Torvalus target without a ShadingField gets the error (raw legacy threw); with one, as recorded', async () => {
        const file = 'client/model/weapon/supportWeapons.js';
        const before = CLASS_FILE_ORDER.slice(0, CLASS_FILE_ORDER.indexOf(file));
        const tsW = tsClassWorld(1, [file], before);
        open.push(tsW);
        const worlds = { ts: tsW.W };
        const run = (W: Any, target: Any) => {
            const log: unknown[] = [];
            W.shipManager = shipManager();
            W.confirm = { error: (m: string) => log.push(['error', m]) };
            W.gamedata = { turn: 3 };
            const shooter: Any = { id: 1, systems: [] };
            const mod = new W.ShadeModulator({ id: 5, name: 'ShadeModulator', data: {}, fireOrders: [], firingMode: 4 }, shooter);
            Object.assign(mod, { firingMode: 4, output: 3, guns: 1 });
            const result = outcome(() => mod.doMultipleFireOrders(shooter, { id: 2, ...target }, mod));
            return { result, log, orders: mod.fireOrders.length };
        };
        const torvalus = SHIPS.slice(0, 3);
        await expectRecordedForAll('fixes.stealth.shadeModulator', torvalus, ([, ship]) => run(worlds.ts, ship));
        const alpha = run(worlds.ts, SHIPS[2]![1]);
        expect(alpha.log).toEqual([['error', 'Shade Modulator can only target Shaded units for Shade Enhancement!']]);
        expect(alpha.orders).toBe(0);
        // the inactive field gets the error, the active one an order: both paths are reached
        expect(run(worlds.ts, SHIPS[1]![1]).log).toHaveLength(1);
        expect(JSON.stringify(run(worlds.ts, SHIPS[0]![1]).result)).toContain('Split'); // the returned order
    });
});
