/**
 * Legacy vs TS: client/criticals.js (window.shipManager.criticals).
 *
 * criticals.js only reads gamedata.turn and calls back into window.shipManager.criticals, so each
 * world gets a plain shipManager object to hang the namespace on (as ships.js provides in the page)
 * and a gamedata with the seeded turn. Each world builds its own copy of the same seeded fixture:
 * systems whose criticals are arrays or keyed objects (for...in), crits on both sides of every
 * turn / turnend boundary (string numbers, turnend 0 / '0' / null), forInfo in many shapes, ships
 * and fighter flights (with and without systems[1], ids as strings and numbers). Every method is
 * called over the fixture, plus null / undefined arguments where the legacy code throws. Results
 * (including thrown errors) and the fixture afterwards must match.
 */
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const STATE = ['DisengagedFighter', 'DockedFighter', 'SplitLaunchedFighter', 'ShadowFighterCutOff'];
const OTHER = ['OutputReduced1', 'ForcedOfflineOneTurn', 'LaunchedThisTurn', 'HangarOperations', 'tmpinidown'];
const NAMES = [...STATE, ...OTHER];

interface Spec { seed: number }

function makeFixture(seed: number) {
    const R = createRandom(seed);
    const baseTurn = R.int(1, 6);
    // gamedata.turn is a number in the game; a string now and then checks loose comparisons.
    const turn: Any = R.chance(0.1) ? String(baseTurn) : baseTurn;
    let cid = 1;
    let sid = 1;

    const makeCrit = (name: string) => {
        const crit: Any = {
            cid: cid++, phpclass: name,
            turn: R.pick<Any>([baseTurn - 2, baseTurn - 1, baseTurn - 1, baseTurn, baseTurn, baseTurn, String(baseTurn), baseTurn + 1, 1]),
            turnend: R.pick<Any>([0, 0, 0, '0', baseTurn - 1, baseTurn, baseTurn, String(baseTurn), baseTurn + 1, baseTurn + 2, null])
        };
        const fi = R.pick<Any>([undefined, undefined, false, true, true, 1, 0]);
        if (fi !== undefined || R.chance(0.3)) crit.forInfo = fi;
        return crit;
    };

    const makeSystem = () => {
        const sys: Any = { id: R.chance(0.3) ? String(sid) : sid, name: 'sys' + sid };
        sid++;
        // Half the systems carry only one phpclass, so hasOnlyCritical can answer true.
        const only = R.chance(0.5) ? R.pick(NAMES) : null;
        const n = R.int(0, 5);
        const crits = Array.from({ length: n }, () => makeCrit(only ?? R.pick(NAMES)));
        const shape = R.next();
        if (shape < 0.6) sys.criticals = crits;
        else if (shape < 0.85) { sys.criticals = {}; crits.forEach((c) => { sys.criticals['k' + c.cid] = c; }); }
        else sys.criticals = R.pick<Any>([undefined, null, [], {}]);
        if (shape >= 0.85 && R.chance(0.5)) delete sys.criticals;
        sys.only = only;
        return sys;
    };

    const systems = Array.from({ length: R.int(8, 14) }, makeSystem);
    const ships = Array.from({ length: R.int(2, 4) }, () => {
        const list = Array.from({ length: R.int(0, 5) }, makeSystem);
        let sys: Any = list;
        if (R.chance(0.3)) { sys = {}; list.forEach((s, i) => { sys[i + 1] = s; }); }
        else if (R.chance(0.1)) sys = R.pick<Any>([undefined, null]);
        return { id: sid++, systems: sys };
    });
    const flights = Array.from({ length: R.int(2, 5) }, () => {
        const crafts = Array.from({ length: R.int(0, 4) }, makeSystem);
        let sys: Any;
        const shape = R.next();
        if (shape < 0.5) { sys = {}; crafts.forEach((c, i) => { sys[i + 1] = c; }); }
        else if (shape < 0.8) sys = [null, ...crafts];
        else if (shape < 0.9) sys = crafts; // systems[1] is the second craft (or missing)
        else sys = R.pick<Any>([undefined, null]);
        return { id: sid++, flight: R.pick<Any>([true, true, true, 1, false, undefined]), systems: sys, crafts };
    });
    return { turn, baseTurn, systems, ships, flights };
}

type Fixture = ReturnType<typeof makeFixture>;

function runSteps(C: Any, fx: Fixture, spec: Spec, log: unknown[]) {
    const R = createRandom(spec.seed * 11 + 5);
    const step = (name: string, args: unknown[]) => {
        const out = outcome(() => C[name](...args));
        log.push(['step', name, summarise(args), out]);
    };
    const b = fx.baseTurn;
    const turns: Any[] = [b - 2, b - 1, b, b + 1, b + 2, String(b), String(b + 1), 0];
    const allCrits: Any[] = [];

    for (const v of [null, undefined]) {
        for (const m of ['hasCritical', 'countCriticalOnTurn', 'hasCriticalOnTurn', 'sufferedCritThisTurn', 'getCritical', 'getAllCriticals',
            'hasCriticals', 'hasCriticalsIcon', 'hasOnlyCritical', 'hasCriticalInAnySystem', 'isDisengagedFighter', 'isDockedFighter',
            'isSplitLaunchedFighter', 'isCutOffFighter', 'isCraftStateCritical', 'getSampleCraft', 'isSampleCraft', 'getFlightCriticals']) step(m, [v]);
        step('isSampleCraft', [fx.flights[0], v]);
    }

    const systems = [...fx.systems, ...fx.flights.flatMap((f) => f.crafts)];
    for (const s of systems) {
        if (Array.isArray(s.criticals)) allCrits.push(...s.criticals);
        else if (s.criticals) allCrits.push(...Object.values(s.criticals));
        const names = [s.only ?? R.pick(NAMES), R.pick(NAMES), R.pick(STATE)];
        for (const name of names) {
            step('hasCritical', [s, name]);
            step('getCritical', [s, name]);
            for (const ex of [true, false, undefined, 1]) step('hasOnlyCritical', [s, name, ex]);
            for (const t of turns) {
                step('countCriticalOnTurn', [s, name, t]);
                step('hasCriticalOnTurn', [s, name, t]);
            }
        }
        for (const t of turns) {
            step('sufferedCritThisTurn', [s, t]);
            step('getAllCriticals', [s, t]);
        }
        step('getAllCriticals', [s]);
        step('getAllCriticals', [s, undefined]);
        step('hasCriticals', [s]);
        step('hasCriticalsIcon', [s]);
        for (const m of ['isDisengagedFighter', 'isDockedFighter', 'isSplitLaunchedFighter', 'isCutOffFighter']) step(m, [s]);
    }
    for (const c of allCrits) step('isCraftStateCritical', [c]);
    for (const v of [0, '', {}, { phpclass: 'DockedFighter' }, { phpclass: 'dockedfighter' }]) step('isCraftStateCritical', [v]);

    for (const ship of fx.ships) {
        for (const name of [R.pick(NAMES), R.pick(NAMES), R.pick(STATE)]) step('hasCriticalInAnySystem', [ship, name]);
    }
    // Flights double as ships (hasCriticalInAnySystem) and plain systems as non-flights.
    for (const f of fx.flights) {
        step('getSampleCraft', [f]);
        step('getFlightCriticals', [f]);
        step('hasCriticalInAnySystem', [f, R.pick(NAMES)]);
        const sample = f.systems ? f.systems[1] : undefined;
        const craftArgs: Any[] = [...f.crafts, null, { id: 'x' }];
        if (sample) craftArgs.push({ id: String(sample.id) }, { id: Number(sample.id) }, { id: sample.id + ' ' });
        for (const c of craftArgs) step('isSampleCraft', [f, c]);
    }
    step('getSampleCraft', [fx.systems[0]]);
    step('getFlightCriticals', [fx.ships[0]]);
}

function runLegacy(spec: Spec) {
    const log: unknown[] = [];
    const fx = makeFixture(spec.seed);
    const W = createLegacyWorld(['client/criticals.js'], { shipManager: {}, gamedata: { turn: fx.turn } });
    const C = W.shipManager.criticals;
    const shape = { keys: forInKeys(C), plain: toPlain(C), craft: toPlain(C.CRAFT_STATE_CRITICALS) };
    runSteps(C, fx, spec, log);
    return { log, state: toPlain(fx), shape };
}

function runTs(spec: Spec) {
    const log: unknown[] = [];
    const fx = makeFixture(spec.seed);
    const w = window as Any;
    const saved = ['shipManager', 'gamedata'].map((k) => [k, Object.getOwnPropertyDescriptor(w, k)] as const);
    try {
        w.shipManager = {};
        w.gamedata = { turn: fx.turn };
        loadPortedFiles(['client/criticals.js'], window);
        const C = w.shipManager.criticals;
        const shape = { keys: forInKeys(C), plain: toPlain(C), craft: toPlain(C.CRAFT_STATE_CRITICALS) };
        runSteps(C, fx, spec, log);
        return { log, state: toPlain(fx), shape };
    } finally {
        for (const [k, d] of saved) { if (d) Object.defineProperty(w, k, d); else delete w[k]; }
    }
}

const SPECS: Spec[] = Array.from({ length: 60 }, (_, i) => ({ seed: 3001 + i * 13 }));
const allLegacySteps: Any[] = [];

describe('client/criticals.js (window.shipManager.criticals)', () => {
    it('publishes the same members, in the same order, with the same names', () => {
        const legacy = runLegacy(SPECS[0]!);
        const ts = runTs(SPECS[0]!);
        expect(ts.shape).toEqual(legacy.shape);
        expect(legacy.shape.keys.length).toBe(19);
        expect(legacy.shape.craft).toEqual(STATE);
    });

    describe.each(SPECS.map((s) => [`seed ${s.seed}`, s] as const))('%s', (_label, spec) => {
        it('gives the same results and final fixture state', () => {
            const legacy = runLegacy(spec);
            const ts = runTs(spec);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
            expect(ts.state).toEqual(legacy.state);
            allLegacySteps.push(...legacy.log);
        });
    });

    it('guards: every method is called often, reaches both answers, and mostly does not throw', () => {
        const stats = new Map<string, { n: number; t: number; f: number; threw: number; values: Set<string>; big: number }>();
        for (const e of allLegacySteps) {
            const name = e[1] as string;
            const out = e[3] as Any;
            const st = stats.get(name) ?? { n: 0, t: 0, f: 0, threw: 0, values: new Set<string>(), big: 0 };
            st.n++;
            if ('threw' in out) st.threw++;
            else {
                if (out.ok === true) st.t++;
                if (out.ok === false) st.f++;
                if ((typeof out.ok === 'number' && out.ok > 1) || (Array.isArray(out.ok) && out.ok.length > 1)) st.big++;
                st.values.add(JSON.stringify(out.ok ?? null).slice(0, 200));
            }
            stats.set(name, st);
        }
        const legacyMethods = Object.keys(createLegacyWorld(['client/criticals.js'], { shipManager: {} }).shipManager.criticals)
            .filter((k) => k !== 'CRAFT_STATE_CRITICALS');
        for (const m of legacyMethods) expect(stats.get(m)?.n ?? 0, m).toBeGreaterThanOrEqual(150);

        const BOOLEAN = ['hasCriticalOnTurn', 'sufferedCritThisTurn', 'hasCriticals', 'hasCriticalsIcon', 'hasOnlyCritical', 'isDisengagedFighter',
            'isDockedFighter', 'isSplitLaunchedFighter', 'isCutOffFighter', 'isCraftStateCritical', 'isSampleCraft'];
        for (const m of BOOLEAN) {
            const st = stats.get(m)!;
            expect(st.t, `${m} true`).toBeGreaterThanOrEqual(20);
            expect(st.f, `${m} false`).toBeGreaterThanOrEqual(20);
        }
        for (const m of ['hasCritical', 'countCriticalOnTurn', 'hasCriticalInAnySystem', 'getAllCriticals', 'getFlightCriticals']) {
            expect(stats.get(m)!.big, `${m} > 1`).toBeGreaterThanOrEqual(10);
        }
        for (const m of ['getCritical', 'getSampleCraft']) {
            const nonNull = allLegacySteps.filter((e) => e[1] === m && e[3].ok !== null && e[3].ok !== undefined).length;
            const nulls = allLegacySteps.filter((e) => e[1] === m && e[3].ok === null).length;
            expect(nonNull, `${m} found`).toBeGreaterThanOrEqual(30);
            expect(nulls, `${m} null`).toBeGreaterThanOrEqual(30);
        }
        // Throws only come from the null / undefined calls; hasCriticalInAnySystem also throws on a flight whose
        // systems array has a null hole at [0] (countCriticalOnTurn reads null.criticals) - faithful.
        for (const m of legacyMethods) {
            const st = stats.get(m)!;
            expect(st.threw / st.n, `${m} throw rate`).toBeLessThan(m === 'hasCriticalInAnySystem' ? 0.35 : 0.1);
        }
        const threw = allLegacySteps.filter((e) => 'threw' in e[3]).length;
        expect(threw).toBeGreaterThanOrEqual(SPECS.length * 10);
    });
});
