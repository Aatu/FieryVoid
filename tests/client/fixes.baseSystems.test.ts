/**
 * ts-client-fixes, baseSystems.js (TYPESCRIPT_CLIENT_REFACTOR.md, "Likely bugs"):
 *   - ThirdspaceShieldGenerator.doEqualise / doPreset zeroed every shield and the Generator before checking there was
 *     anything to redistribute to (at most one live shield: the energy was lost), and doPreset zeroed the shields met
 *     before a destroyed priority shield, then returned;
 *   - nextCurrClass (HyachComputer, HyachSpecialists, ThirdspaceShieldGenerator) set the class to undefined when the
 *     current one was not in the list, and canIncreaseAnything / canSelectAnything then never ended.
 * As the other fixes.* tests: the TS answers as the UNPATCHED legacy where it worked, as intended where it was wrong,
 * and as the patched legacy (support/legacyFixes/baseSystems.ts) everywhere. Raw legacy is never called where it hangs.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { legacyClassWorld, tsClassWorld, type ClassWorld } from './support/classFiles';
import { outcome, toPlain } from './support/plain';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;

const BASE = 'client/model/system/baseSystems.js';
const DEFENSIVE = 'client/model/system/defensive.js';
const SEEDS = 40;

const open: ClassWorld[] = [];
afterEach(() => { while (open.length) open.pop()!.restore(); });

function worlds(seed: number, extra: string[] = []) {
    const raw = legacyClassWorld(seed, [BASE], extra, true).W as Any;
    const patched = legacyClassWorld(seed, [BASE], extra).W as Any;
    const tsW = tsClassWorld(seed, [BASE], extra);
    open.push(tsW);
    return { raw, patched, ts: tsW.W as Any };
}

// ------------------------------------------------------------------------------------------ shields

const SIDES: Record<string, string> = { Forward: 'F', Starboard: 'R', Aft: 'A', Port: 'L', ForwardPort: 'FP', ForwardStarboard: 'FS', AftPort: 'AP', AftStarboard: 'AS' };

interface ShieldSpec { side: string; current: number; max: number; dead: boolean }
interface Spec { shields: ShieldSpec[]; stored: number; preset: string }

function spec(R: Rand): Spec {
    const n = R.pick([0, 1, 1, 2, 2, 3, 4, 5]);
    const shields = Array.from({ length: n }, () => {
        const max = R.pick([1, 2, 5, 10, 20]);
        return { side: R.pick(Object.values(SIDES)), max, current: R.int(0, max), dead: R.chance(0.25) };
    });
    // a preset whose side is there (raw legacy's doPreset can hang otherwise: fixes.hangs.test.ts)
    const side = shields.length ? R.pick(shields).side : 'F';
    const preset = Object.keys(SIDES).find((p) => SIDES[p] === side)!;
    return { shields, stored: R.pick([0, 0, 1, 3, 7, 15]), preset };
}

function run(W: Any, s: Spec, method: 'doEqualise' | 'doPreset') {
    const ship: Any = { id: 1, name: 'Ship', systems: [] };
    const dead = new Set<number>();
    W.shipManager = { systems: { isDestroyed: (_ship: Any, sys: Any) => dead.has(sys?.id) } };
    const gen = new W.ThirdspaceShieldGenerator({ id: 0, name: 'ThirdspaceShieldGenerator', data: {}, storedCapacity: s.stored }, ship);
    ship.systems.push(gen);
    s.shields.forEach((x, i) => {
        ship.systems.push(new W.ThirdspaceShield({ id: i + 1, name: 'ThirdspaceShield', data: {}, side: x.side, currentHealth: x.current, maxhealth: x.max }, ship));
        if (x.dead) dead.add(i + 1);
    });
    const r = outcome(() => (method === 'doPreset' ? gen.doPreset(s.preset) : gen.doEqualise()));
    return toPlain({ r, stored: gen.storedCapacity, health: ship.systems.slice(1).map((sh: Any) => sh.currentHealth) }) as Any;
}

/** Where the fix changes the answer: energy to move but at most one live shield, or (doPreset) a destroyed priority shield. */
function changed(s: Spec, method: string) {
    const live = s.shields.filter((x) => !x.dead);
    const pool = live.reduce((a, x) => a + x.current, 0) + s.stored;
    const priorityDead = method === 'doPreset' && s.shields.some((x) => x.dead && x.side === SIDES[s.preset]);
    return priorityDead || (pool > 0 && live.length <= 1);
}

describe('ThirdspaceShieldGenerator.doEqualise / doPreset', () => {
    for (const method of ['doEqualise', 'doPreset'] as const) {
        it(`${method}: nothing is zeroed when the energy can't be redistributed (raw legacy lost it); otherwise as raw legacy`, () => {
            let same = 0, fixed = 0;
            for (let seed = 1; seed <= SEEDS; seed++) {
                const R = createRandom(seed * 17 + 3);
                const { raw, patched, ts } = worlds(seed, [DEFENSIVE]);
                for (let k = 0; k < 6; k++) {
                    const s = spec(R);
                    const got = run(ts, s, method);
                    expect(run(patched, s, method), `seed ${seed} case ${k}`).toEqual(got);
                    const legacy = run(raw, s, method);
                    if (!changed(s, method)) {
                        expect(legacy, `seed ${seed} case ${k}`).toEqual(got);
                        same++;
                        continue;
                    }
                    // the TS leaves everything as it was
                    expect(got.health, `seed ${seed} case ${k}`).toEqual(s.shields.map((x) => x.current));
                    expect(got.stored).toBe(s.stored);
                    const before = s.shields.reduce((a, x) => a + x.current, 0) + s.stored;
                    const after = (r: Any) => r.health.reduce((a: number, x: number) => a + x, 0) + r.stored;
                    if (after(legacy) !== before) fixed++; // raw legacy lost energy
                    expect(after(legacy)).toBeLessThanOrEqual(before);
                }
            }
            expect(same).toBeGreaterThan(SEEDS);
            expect(fixed).toBeGreaterThan(SEEDS / 2);
        });
    }

    it('the plain cases: one live shield keeps its energy and the Generator its store; a dead priority shield changes nothing', () => {
        const { raw, patched, ts } = worlds(1, [DEFENSIVE]);
        const one: Spec = { preset: 'Forward', stored: 4, shields: [{ side: 'F', current: 6, max: 10, dead: false }, { side: 'A', current: 3, max: 10, dead: true }] };
        for (const method of ['doEqualise', 'doPreset'] as const) {
            expect(run(ts, one, method)).toEqual({ r: { ok: undefined }, stored: 4, health: [6, 3] });
            expect(run(patched, one, method)).toEqual(run(ts, one, method));
            expect(run(raw, one, method)).toEqual({ r: { ok: undefined }, stored: 0, health: [0, 3] }); // raw legacy: lost
        }
        const deadPriority: Spec = { preset: 'Aft', stored: 2, shields: [{ side: 'F', current: 5, max: 10, dead: false }, { side: 'L', current: 4, max: 10, dead: false }, { side: 'A', current: 1, max: 10, dead: true }] };
        expect(run(ts, deadPriority, 'doPreset')).toEqual({ r: { ok: undefined }, stored: 2, health: [5, 4, 1] });
        expect(run(patched, deadPriority, 'doPreset')).toEqual(run(ts, deadPriority, 'doPreset'));
        expect(run(raw, deadPriority, 'doPreset').health).toEqual([0, 0, 1]); // raw legacy: zeroed, then returned
    });
});

// ------------------------------------------------------------------------------------------ nextCurrClass and the any-loops

const CLASSES = ['Alpha', 'Beta', 'Gamma'];

/** One system of each kind, its current class set to `current`; `field` is where the class lives. */
function makers(W: Any) {
    W.gamedata = { turn: 3, gamephase: 1 };
    W.shipManager = { getTurnPlaced: () => 1, systems: { isDestroyed: () => false } };
    const ship: Any = { id: 1, name: 'Ship', systems: [] };
    const keys = Object.fromEntries(CLASSES.map((c) => [c, 1]));
    return {
        HyachComputer: { field: 'currClass', make: (current: string) => new W.HyachComputer({ id: 1, name: 'HyachComputer', data: {}, allocatedBFCP: keys, currClass: current }, ship) },
        HyachSpecialists: { field: 'specCurrClass', make: (current: string) => new W.HyachSpecialists({ id: 2, name: 'HyachSpecialists', data: {}, allSpec: keys, availableSpec: keys, specCurrClass: current }, ship) },
        ThirdspaceShieldGenerator: { field: 'presetCurrClass', make: (current: string) => new W.ThirdspaceShieldGenerator({ id: 3, name: 'ThirdspaceShieldGenerator', data: {}, shieldPresets: CLASSES, presetCurrClass: current }, ship) }
    } as Record<string, { field: string; make: (current: string) => Any }>;
}

describe('nextCurrClass', () => {
    it('a class not in the list steps to the first (raw legacy: undefined); in the list, as raw legacy', () => {
        const { raw, patched, ts } = worlds(1);
        const [mr, mp, mt] = [makers(raw), makers(patched), makers(ts)];
        for (const name of Object.keys(mt)) {
            for (const current of ['', ...CLASSES, 'Nowhere']) {
                const step = (m: Any) => {
                    const sys = m[name].make(current);
                    return [sys.nextCurrClass(), sys.nextCurrClass(), sys[m[name].field]];
                };
                const got = step(mt);
                expect(step(mp), `${name} ${current}`).toEqual(got);
                if (current === 'Nowhere') {
                    expect(got, name).toEqual(['Alpha', 'Beta', 'Beta']);
                    expect(step(mr), name).toEqual([undefined, undefined, undefined]); // raw legacy
                } else {
                    expect(step(mr), `${name} ${current}`).toEqual(got);
                }
            }
        }
    });
});

describe('canIncreaseAnything / canSelectAnything', () => {
    const LOOPS: Array<[string, string, string]> = [['HyachComputer', 'canIncreaseAnything', 'canIncrease'], ['HyachSpecialists', 'canSelectAnything', 'canSelect']];

    /** The any-loop over a stubbed check that answers true only for `yes`; returns the answer and the classes checked. */
    const loop = (m: Any, name: string, any: string, check: string, current: string, yes: string | null) => {
        const sys = m[name].make(current);
        const seen: unknown[] = [];
        sys[check] = function () { seen.push(this[m[name].field]); return this[m[name].field] === yes; };
        return { r: sys[any](), seen, after: sys[m[name].field] };
    };

    it('ends when the current class is not in the list (raw legacy looped forever); otherwise as raw legacy', () => {
        const { raw, patched, ts } = worlds(1);
        const [mr, mp, mt] = [makers(raw), makers(patched), makers(ts)];
        for (const [name, any, check] of LOOPS) {
            for (const yes of [null, ...CLASSES]) {
                for (const current of ['', ...CLASSES]) {
                    const got = loop(mt, name, any, check, current, yes);
                    expect(loop(mp, name, any, check, current, yes), `${name} ${current} ${yes}`).toEqual(got);
                    expect(loop(mr, name, any, check, current, yes), `${name} ${current} ${yes}`).toEqual(got);
                }
                // not in the list: raw legacy is not called (it never returns)
                const got = loop(mt, name, any, check, 'Nowhere', yes);
                expect(loop(mp, name, any, check, 'Nowhere', yes), `${name} ${yes}`).toEqual(got);
                expect(got.r, `${name} ${yes}`).toBe(yes !== null);
                expect(got.seen, `${name} ${yes}`).toEqual(['Nowhere', ...CLASSES.slice(0, yes === null ? 3 : CLASSES.indexOf(yes) + 1)]);
            }
        }
    });
});
