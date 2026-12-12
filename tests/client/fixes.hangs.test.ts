/**
 * ts-client-fixes, the hangs (TYPESCRIPT_CLIENT_REFACTOR.md, "Fix first"). Each fix is checked two ways:
 *   - where legacy hung or threw, the TS finishes with the intended answer;
 *   - everywhere, the TS answers as recorded (data/recorded/fixes.hangs.*.json, recorded while still compared with
 *     the UNPATCHED legacy wherever it finished, and with the patched legacy, support/legacyFixes, everywhere).
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { instanceState, tsClassWorld, type ClassWorld } from './support/classFiles';
import { outcome, toPlain } from './support/plain';
import { createRandom } from './support/random';
import { expectRecorded, expectRecordedForAll } from './support/recorded';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;

const BASE = 'client/model/system/baseSystems.js';
const DEFENSIVE = 'client/model/system/defensive.js';
const MISSILE = 'client/model/weapon/missile.js';
const SEEDS = 60;

const open: ClassWorld[] = [];
afterEach(() => { while (open.length) open.pop()!.restore(); });

function worlds(seed: number, files: string[], extra: string[] = []) {
    const ts = tsClassWorld(seed, files, extra);
    open.push(ts);
    return { ts };
}

// ------------------------------------------------------------------------------------------ MissileLauncher

describe('MissileLauncher.changeFiringMode', () => {
    const launcher = (W: Any, mode: number, modes: number, missileCount?: number[]) => {
        const ship = { id: 1, name: 'Ship', systems: [] as Any[] };
        const firingModes = Object.fromEntries(Array.from({ length: modes }, (_, i) => [i + 1, `m${i + 1}`]));
        const w = new W.MissileLauncher({ id: 3, name: 'missileLauncher', data: {}, firingModes, fireControl: [0, 0, 0], loadingtime: 1, turnsloaded: 1 }, ship);
        w.firingMode = mode;
        if (missileCount) w.missileCount = missileCount;
        ship.systems.push(w);
        return w;
    };

    it('without missileCount (no server class sends it; raw legacy threw): the TS steps to the next mode, or back to the first', () => {
        const { ts } = worlds(1, [MISSILE]);
        for (const [modes, from, to] of [[3, 1, 2], [3, 2, 3], [3, 3, 1], [1, 1, 1], [2, 7, 1]]) {
            const w = launcher(ts.W, from!, modes!);
            w.changeFiringMode();
            expect(w.firingMode, `${modes} modes, from ${from}`).toBe(to);
        }
    });

    it('with a missileCount long enough for the current mode: the same mode as recorded (raw legacy\'s)', async () => {
        let n = 0;
        const rec: unknown[] = [];
        for (let seed = 1; seed <= SEEDS; seed++) {
            const R = createRandom(seed);
            const { ts } = worlds(seed, [MISSILE]);
            for (let k = 0; k < 6; k++) {
                const len = R.int(2, 6);
                const counts = Array.from({ length: len }, () => R.pick([0, 0, 1, 3]));
                const mode = R.int(0, len - 2); // below the last index: legacy's for loop returns (from the last one it falls into the endless loop)
                const modes = R.int(1, 5);
                const w = launcher(ts.W, mode, modes, counts.slice());
                w.changeFiringMode();
                rec.push([`seed ${seed}: ${counts} from ${mode}, ${modes} modes`, w.firingMode]);
                n++;
            }
        }
        expect(n).toBe(SEEDS * 6);
        await expectRecordedForAll('fixes.hangs.missileModes', rec, (x) => x, 400);
    });

    it('with the mode at or past missileCount\'s last index (legacy looped forever): one step, as without missileCount', () => {
        const { ts } = worlds(2, [MISSILE]);
        for (const [modes, from, to] of [[3, 1, 2], [3, 2, 3], [3, 3, 1], [4, 5, 1]]) {
            const w = launcher(ts.W, from!, modes!, [0, 1]);
            w.changeFiringMode();
            expect(w.firingMode, `${modes} modes, from ${from}`).toBe(to);
        }
    });
});

// ------------------------------------------------------------------------------------------ ThirdspaceShieldGenerator.doPreset

const SIDES: Record<string, string> = { Forward: 'F', Starboard: 'R', Aft: 'A', Port: 'L', ForwardPort: 'FP', ForwardStarboard: 'FS', AftPort: 'AP', AftStarboard: 'AS' };

interface ShieldSpec { side: string; current: number; max: number; dead: boolean }
interface PresetSpec { shields: ShieldSpec[]; stored: number; preset: string }

function presetSpec(R: Rand, forceMissing: boolean): PresetSpec {
    const n = R.int(2, 6);
    const shields = Array.from({ length: n }, () => {
        // a 0-maximum shield gets a point anyway from legacy's one-point pass (kept); the invariants below hold without one
        const max = forceMissing ? R.pick([1, 2, 5, 10, 10, 20]) : R.pick([0, 1, 2, 5, 10, 10, 20]);
        return { side: R.pick(Object.values(SIDES)), max, current: R.int(0, max), dead: R.chance(0.12) };
    });
    let preset = R.pick([...Object.keys(SIDES), 'Nonsense']);
    if (forceMissing) {
        const missing = Object.keys(SIDES).filter((p) => !shields.some((s) => s.side === SIDES[p]));
        preset = missing.length ? R.pick(missing) : 'Nonsense';
    }
    return { shields, stored: R.pick([0, 0, 1, 2, 3, 7, 15, 40]), preset };
}

/** Raw legacy finishes when a shield on the preset side is there (it is marked on the first round) or fewer than two shields are left. */
function legacyFinishes(s: PresetSpec): boolean {
    const live = s.shields.filter((x) => !x.dead);
    return live.length < 2 || s.shields.some((x) => x.side === SIDES[s.preset]);
}

/** Where raw legacy lost the energy (at most one live shield, or a destroyed priority shield): the TS keeps it. */
function energyKept(s: PresetSpec): boolean {
    const live = s.shields.filter((x) => !x.dead);
    const pool = live.reduce((a, x) => a + x.current, 0) + s.stored;
    return s.shields.some((x) => x.dead && x.side === SIDES[s.preset]) || (pool > 0 && live.length <= 1);
}

function runPreset(W: Any, s: PresetSpec) {
    const ship: Any = { id: 1, name: 'Ship', systems: [] };
    const dead = new Set<number>();
    W.shipManager = { systems: { isDestroyed: (_ship: Any, sys: Any) => dead.has(sys?.id) } };
    const gen = new W.ThirdspaceShieldGenerator({ id: 0, name: 'ThirdspaceShieldGenerator', data: {}, storedCapacity: s.stored }, ship);
    ship.systems.push(gen);
    s.shields.forEach((x, i) => {
        const sh = new W.ThirdspaceShield({ id: i + 1, name: 'ThirdspaceShield', data: {}, side: x.side, currentHealth: x.current, maxhealth: x.max }, ship);
        if (x.dead) dead.add(i + 1);
        ship.systems.push(sh);
    });
    const r = outcome(() => gen.doPreset(s.preset));
    return toPlain({ r, gen: gen.storedCapacity, shields: ship.systems.slice(1).map((sh: Any) => ({ currentHealth: sh.currentHealth, state: instanceState(sh) })) });
}

describe('ThirdspaceShieldGenerator.doPreset', () => {
    it('the formerly hanging case: no shield on the preset side, a pool between n and n + 2', () => {
        const s: PresetSpec = { preset: 'Starboard', stored: 4, shields: ['F', 'A', 'L'].map((side) => ({ side, current: 0, max: 10, dead: false })) };
        expect(legacyFinishes(s)).toBe(false);
        const { ts } = worlds(1, [BASE], [DEFENSIVE]);
        const out = runPreset(ts.W, s) as Any;
        expect(out.shields.map((x: Any) => x.currentHealth)).toEqual([2, 1, 1]);
    });

    it('the same shields as recorded (raw legacy\'s where it finishes); everywhere: capacity kept up to the shields\' maximum, no shield over it', async () => {
        let compared = 0, missing = 0;
        const rec: unknown[] = [];
        for (let seed = 1; seed <= SEEDS; seed++) {
            const R = createRandom(seed * 31 + 7);
            const { ts } = worlds(seed, [BASE], [DEFENSIVE]);
            for (let k = 0; k < 8; k++) {
                const s = presetSpec(R, k % 2 === 1);
                const out = runPreset(ts.W, s) as Any;
                rec.push({ s, out });
                if (energyKept(s)) continue; // the baseSystems fix differs from raw legacy here (fixes.baseSystems.test.ts)
                if (legacyFinishes(s)) {
                    compared++;
                    continue;
                }
                const live = s.shields.map((x, i) => ({ ...x, after: out.shields[i].currentHealth })).filter((x) => !x.dead);
                if (live.some((x) => x.max === 0)) continue; // legacy's one-point pass may give a 0-maximum shield a point (kept)
                missing++;
                const pool = live.reduce((a, x) => a + x.current, 0) + s.stored;
                const room = live.reduce((a, x) => a + x.max, 0);
                expect(live.reduce((a, x) => a + x.after, 0), `seed ${seed} case ${k}`).toBe(Math.min(pool, room));
                for (const x of live) expect(x.after).toBeLessThanOrEqual(x.max);
                expect(out.gen).toBe(0);
            }
        }
        expect(compared).toBeGreaterThan(SEEDS); // fewer since the baseSystems fix (energyKept)
        expect(missing).toBeGreaterThan(SEEDS * 2);
        await expectRecordedForAll('fixes.hangs.preset', rec, (x) => x, 10);
    });
});

// ------------------------------------------------------------------------------------------ SelfRepair.getNextSystem

describe('SelfRepair.getNextSystem', () => {
    function repairer(W: Any, R: Rand, damaged: boolean) {
        const ship: Any = { id: 1, name: 'Ship', systems: [] };
        const n = R.int(2, 8);
        const damage = new Map<number, number>();
        for (let i = 0; i < n; i++) {
            const sys: Any = { id: i + 1, name: R.pick(['structure', 'laser', 'engine']), location: R.pick([0, 1, 2]), repairPriority: R.pick([0, 1, 5]), ship };
            ship.systems.push(sys);
            damage.set(sys.id, damaged && R.chance(0.4) ? R.int(1, 4) : 0);
        }
        const sr = new W.SelfRepair({ id: 99, name: 'SelfRepair', data: {} }, ship);
        sr.priorityChanges = damaged && R.chance(0.3) ? { [R.int(0, n - 1)]: 3 } : {};
        W.shipManager = { systems: {
            isDestroyed: () => false,
            getStructureSystem: () => null,
            getTotalDamage: (sys: Any) => damage.get(sys.id) ?? 0
        } };
        const found = ship.systems.some((s: Any, i: number) => s.repairPriority != 0 && ((i in sr.priorityChanges) || (damage.get(s.id) ?? 0) > 0));
        return { sr, n, found };
    }
    const next = (W: Any, seed: number, damaged: boolean, start: (n: number, R: Rand) => number) => {
        const R = createRandom(seed);
        const { sr, n, found } = repairer(W, R, damaged);
        sr.currentlyDisplayedSystem = start(n, R);
        return { r: sr.getNextSystem(), after: sr.currentlyDisplayedSystem, found };
    };

    it('the same answers as recorded (raw legacy\'s) from a displayed system, from nothing displayed, and from a stale index with something to find', async () => {
        let stale = 0;
        const rec: unknown[] = [];
        for (let seed = 1; seed <= SEEDS; seed++) {
            const { ts } = worlds(seed, [BASE]);
            const starts: Array<[string, (n: number, R: Rand) => number]> = [['shown', (n, R) => R.int(0, n - 1)], ['none', () => -1], ['skip', () => -2], ['stale', (n, R) => n + R.int(0, 3)]];
            for (const [label, start] of starts) {
                for (const damaged of [true, false]) {
                    const probe = next(ts.W, seed, damaged, start);
                    if (label === 'stale' && !probe.found) continue; // raw legacy loops forever here (next test)
                    if (label === 'stale') stale++;
                    rec.push([`seed ${seed} ${label} damaged=${damaged}`, probe]);
                }
            }
        }
        expect(stale).toBeGreaterThan(SEEDS / 3);
        await expectRecordedForAll('fixes.hangs.selfRepair', rec, (x) => x, 480);
    });

    it('a stale index with nothing to repair (legacy looped forever): nothing found, -2', () => {
        let n = 0;
        for (let seed = 1; seed <= SEEDS; seed++) {
            const { ts } = worlds(seed, [BASE]);
            const out = next(ts.W, seed, false, (count) => count + seed % 3);
            if (out.found) continue;
            expect(out.r).toBe(-2);
            expect(out.after).toBe(-2);
            n++;
        }
        expect(n).toBeGreaterThan(SEEDS / 2); // was SEEDS, counted over the TS and the patched legacy together
    });
});

// ------------------------------------------------------------------------------------------ movement.calculateTurndelayAtMove

describe('shipManager.movement.calculateTurndelayAtMove', () => {
    const TYPES = ['move', 'move', 'move', 'slipleft', 'slipright', 'turnleft', 'turnright', 'speedchange', 'speedchange', 'pivotleft'];
    const stub = (M: Any, counter: { n: number }, cost: number) => {
        M.getTurnDelayCost = () => { counter.n++; return cost; };
        M.getCrewTurnDelayModifier = () => 0;
        M.getDockedLcvTurnSurcharge = () => 0;
        M.calculateTurnSequenceExtraThrust = () => 0;
        M.isTurn = (m: Any) => m.type === 'turnleft' || m.type === 'turnright';
    };
    const tsMovement = () => {
        const w = window as Any;
        const saved = w.shipManager;
        w.shipManager = {};
        try {
            loadPortedFiles(['client/mathlib.js', 'client/movement.js'], window);
            return w.shipManager.movement;
        } finally { w.shipManager = saved; }
    };
    // the TS reads window.shipManager.movement at call time
    const withTs = <T>(M: Any, f: () => T): T => {
        const w = window as Any;
        const saved = w.shipManager;
        w.shipManager = { movement: M };
        try { return f(); } finally { w.shipManager = saved; }
    };

    it('the same delay as recorded (raw legacy\'s) at every move of random move lists', async () => {
        const rec: unknown[] = [];
        const ts = tsMovement();
        stub(ts, { n: 0 }, 1);
        let positive = 0;
        for (let seed = 1; seed <= SEEDS * 3; seed++) {
            const R = createRandom(seed);
            const cost = R.pick([0.33, 0.5, 1, 1.5]);
            ts.getTurnDelayCost = () => cost;
            const ship = { id: 1, movement: Array.from({ length: R.int(1, 25) }, () => ({ type: R.pick(TYPES), speed: R.chance(0.08) ? 0 : R.int(1, 9) })) };
            const delays: unknown[] = [];
            rec.push([`seed ${seed}`, delays]);
            for (let i = -1; i < ship.movement.length; i++) {
                const got = withTs(ts, () => ts.calculateTurndelayAtMove(ship, i));
                delays.push(got);
                if (got > 0) positive++;
            }
        }
        expect(positive).toBeGreaterThan(200);
        await expectRecordedForAll('fixes.hangs.turnDelay', rec, (x) => x, 180);
    });

    it('a turn followed by many speed changes: linear work, not exponential', () => {
        const ts = tsMovement();
        const tsCount = { n: 0 };
        stub(ts, tsCount, 1);
        const ship = (k: number) => ({ id: 1, movement: [{ type: 'turnleft', speed: 30 }, ...Array.from({ length: k }, () => ({ type: 'speedchange', speed: 30 }))] });
        // raw legacy answered 30 too, after 2^14 or more getTurnDelayCost calls (doubling with every speed change)
        expect(withTs(ts, () => ts.calculateTurndelayAtMove(ship(14), 14))).toBe(30);
        expect(tsCount.n).toBe(15);
        tsCount.n = 0;
        expect(withTs(ts, () => ts.calculateTurndelayAtMove(ship(200), 200))).toBe(30);
        expect(tsCount.n).toBe(201);
    });
});
