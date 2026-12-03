/**
 * ts-client-fixes, baseSystems.js (TYPESCRIPT_CLIENT_REFACTOR.md, "Likely bugs"):
 *   - ThirdspaceShieldGenerator.doEqualise / doPreset zeroed every shield and the Generator before checking there was
 *     anything to redistribute to (at most one live shield: the energy was lost), and doPreset zeroed the shields met
 *     before a destroyed priority shield, then returned;
 *   - nextCurrClass (HyachComputer, HyachSpecialists, ThirdspaceShieldGenerator) set the class to undefined when the
 *     current one was not in the list, and canIncreaseAnything / canSelectAnything then never ended;
 *   - HyachSpecialists.canDecrease let a Specialist used in an earlier phase of the turn be undone (user ruling: it
 *     must not be), and the Engine / Maneuvering undo re-picked the strongest engine, recomputed the boost from a
 *     baseOutput only doUse saves (NaN otherwise), and stepped the turn delay cost up a table (0.5 went to 1).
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

// ------------------------------------------------------------------------------------------ HyachSpecialists undo

const SPEC = ['Engine', 'Maneuvering', 'Defence', 'Power'];
const DELAY = [0.25, 0.33, 0.5, 0.66, 0.75, 1, 1.5];

/** A Hyach ship in `phase`, its Specialists all picked, engines of `outputs`. `earlier`: used in an earlier phase of this
 *  turn, as the server sends it - specAllocatedCount only (it never sends currAllocatedSpec, and no baseOutput). */
function hyach(W: Any, outputs: number[], opts: { earlier?: string[]; phase?: number; delay?: number } = {}) {
    const earlier = opts.earlier ?? [];
    W.gamedata = { turn: 3, gamephase: opts.phase ?? 2 };
    W.shipManager = { getTurnPlaced: () => 1, systems: { isDestroyed: () => false } };
    expect(W.officers).toBeUndefined();
    const ship: Any = { id: 1, name: 'Ship', systems: [], turncost: 0.66, turndelaycost: opts.delay ?? 0.5, shipSizeClass: 3, forwardDefense: 15, sideDefense: 17 };
    const hs = new W.HyachSpecialists({
        id: 0, name: 'hyachSpecialists', data: {}, allSpec: Object.fromEntries(SPEC.map((t) => [t, 0])),
        availableSpec: Object.fromEntries(SPEC.map((t) => [t, 1])), currSelectedSpec: Object.fromEntries(SPEC.map((t) => [t, 'selected'])),
        specAllocatedCount: Object.fromEntries(earlier.map((t) => [t, 1])), specTotal: 4, specTotal_used: earlier.length, specPertype: 1, specCurrClass: SPEC[0]
    }, ship);
    ship.systems.push(hs);
    const engines = outputs.map((output, i) => new W.Engine({ id: i + 1, name: 'engine', data: {}, output, boostEfficiency: 2 }, ship));
    ship.systems.push(...engines, new W.Reactor({ id: 9, name: 'reactor', data: {}, output: 10 }, ship));
    const state = () => toPlain({ engines: engines.map((e: Any) => e.output), reactor: ship.systems.at(-1).output, turncost: ship.turncost,
        turndelaycost: ship.turndelaycost, defence: [ship.forwardDefense, ship.sideDefense], used: hs.specTotal_used }) as Any;
    const act = (type: string, method: string) => { hs.specCurrClass = type; return outcome(() => hs[method]()); };
    return { engines, state, act };
}

describe('HyachSpecialists undo', () => {
    it('a use from an earlier phase of the turn cannot be undone (raw legacy could, and the engine went to NaN)', () => {
        const { raw, patched, ts } = worlds(1);
        for (const type of SPEC) {
            for (const phase of [1, 2, 3]) {
                const run = (W: Any) => { const h = hyach(W, [12, 9], { earlier: [type], phase }); return { can: h.act(type, 'canDecrease'), state: h.state() }; };
                const got = run(ts);
                expect(got.can, `${type} p${phase}`).toEqual({ ok: false });
                expect(run(patched), `${type} p${phase}`).toEqual(got);
                expect(run(raw).can, `${type} p${phase}`).toEqual({ ok: true }); // raw legacy
            }
        }
        // raw legacy's undo of it: baseOutput1 is saved only by doUse, so the Engine Specialist's engine became NaN
        const h = hyach(raw, [12, 9], { earlier: ['Engine'] });
        h.act('Engine', 'doDecrease');
        expect(h.state().engines[0]).toBeNaN();
    });

    it('a use made here this phase is undone exactly: the engine it boosted by that boost, the delay cost it found (the raw legacy table sent 0.25, 0.33, 0.5 and 0.75 up)', () => {
        let same = 0, delayFixed = 0, engineFixed = 0;
        for (let seed = 1; seed <= SEEDS; seed++) {
            const R = createRandom(seed * 31 + 7);
            const { raw, patched, ts } = worlds(seed);
            const outputs = Array.from({ length: R.int(1, 3) }, () => R.pick([0, 3, 4, 8, 10, 10, 12, 15, 22]));
            const delay = R.pick(DELAY);
            const used = SPEC.filter(() => R.chance(0.7));
            const undo = [...used].sort(() => (R.chance(0.5) ? 1 : -1));
            const bump = R.chance(0.3); // another engine overtakes the boosted one before the undo (raw legacy took it from that one)
            const run = (W: Any) => {
                const h = hyach(W, outputs, { delay });
                const start = h.state();
                const log: unknown[] = used.map((t) => [h.act(t, 'canUse'), h.act(t, 'doUse')]);
                const top = h.engines.reduce((a: Any, e: Any) => (e.output > a.output ? e : a));
                const other = h.engines.find((e: Any) => e !== top);
                if (bump && other) other.output = top.output + 5;
                log.push(h.state(), ...undo.map((t) => [h.act(t, 'canDecrease'), h.act(t, 'doDecrease')]));
                return { start, log, end: h.state(), bumped: bump && other ? h.engines.indexOf(other) : -1, bumpedTo: other?.output };
            };
            const got = run(ts);
            expect(run(patched), `seed ${seed}`).toEqual(got);
            for (const [can] of got.log.slice(used.length + 1) as Any[]) expect(can, `seed ${seed}`).toEqual({ ok: true });
            const expected = { ...got.start, engines: [...got.start.engines] };
            if (got.bumped >= 0) expected.engines[got.bumped] = got.bumpedTo;
            expect(got.end, `seed ${seed}`).toEqual(expected); // all given back, exactly
            const legacy = run(raw);
            const delayWrong = used.includes('Maneuvering') && [0.25, 0.33, 0.5, 0.75].includes(delay);
            const engineWrong = got.bumped >= 0 && used.some((t) => t === 'Engine' || t === 'Maneuvering') && Math.max(...outputs) >= 4;
            if (!delayWrong && !engineWrong) { expect(legacy, `seed ${seed}`).toEqual(got); same++; continue; }
            expect(legacy.end, `seed ${seed}`).not.toEqual(got.end); // raw legacy
            if (delayWrong) { expect(legacy.end.turndelaycost).not.toBe(delay); delayFixed++; }
            if (engineWrong && legacy.end.engines.join() !== got.end.engines.join()) engineFixed++;
        }
        expect(same).toBeGreaterThan(SEEDS / 4);
        expect(delayFixed).toBeGreaterThan(3);
        expect(engineFixed).toBeGreaterThan(2);
    });

    it('the plain cases: an undo after another engine overtook the boosted one; the delay cost 0.5 (raw legacy: 1)', () => {
        const { raw, patched, ts } = worlds(1);
        const run = (W: Any) => {
            const h = hyach(W, [12, 9], { delay: 0.5 });
            h.act('Engine', 'doUse'); // 12 -> 15
            h.act('Maneuvering', 'doUse'); // 15 -> 16, delay 0.5 -> 0.25
            h.engines[1].output = 20;
            h.act('Engine', 'doDecrease');
            h.act('Maneuvering', 'doDecrease');
            return h.state();
        };
        const got = run(ts);
        expect(got.engines).toEqual([12, 20]);
        expect(got.turndelaycost).toBe(0.5);
        expect(run(patched)).toEqual(got);
        const legacy = run(raw);
        expect(legacy.engines[0]).toBe(15); // raw legacy: the Engine undo hit the other engine (NaN: no baseOutput1 there)
        expect(legacy.engines[1]).toBeNaN();
        expect(legacy.turndelaycost).toBe(1);
    });
});
