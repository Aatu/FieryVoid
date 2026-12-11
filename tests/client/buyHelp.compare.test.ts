/**
 * Legacy vs TS: client/buyHelp.js (window.buyHelp, the buy dialog's "?" texts by enhancement id).
 *
 * The legacy file runs in a sandbox; the port is published onto the real jsdom window by loadPortedFiles (it
 * reads window.officers and window.buyHelp is only reached through `this`). officers is a hand-made fake per
 * world, built from the same seed: absent, null, or an object whose get() answers an officer (with or without a
 * summary), a falsy value, or throws; every get() call is logged.
 *
 * Seeded steps: textOf with every known id, SHELL_H/M/L + suffix forms (and near misses), unknown ids, inherited
 * names ('toString', 'hasOwnProperty', '__proto__', 'constructor'), odd values (null, numbers, objects with their
 * own toString, arrays); textOf called detached or with another `this`; and changes through the global between
 * steps (TEXT keys added / deleted, TEXT replaced, a shadowing own hasOwnProperty, officers swapped). After each:
 * the result or error, and the whole buyHelp object as plain data.
 */
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { createRandom } from './support/random';
import { ABSENT, legacyPageWorld, tsPageWorld, type PageWorld } from './support/pageWorlds';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

type Rand = ReturnType<typeof createRandom>;

let log: unknown[] = [];

/** The legacy TEXT keys, read once from a throwaway legacy world. */
const KNOWN: string[] = Object.keys(createLegacyWorld(['client/buyHelp.js']).buyHelp.TEXT);

const SHELLS = ['SHELL_HBSC', 'SHELL_MFLH', 'SHELL_LSCT', 'SHELL_HHVY', 'SHELL_MLR', 'SHELL_LULR', 'SHELL_XBSC', 'SHELL_HXYZ',
    'SHELL_H', 'SHELL_BSC', 'xSHELL_HBSC', 'SHELL_HBSCX', 'SHELL_HLRX', 'SHELL_hBSC', 'SHELL_HMBSC'];
const ODD: Any[] = [null, undefined, 0, 1, -1, NaN, true, false, '', ' ', 'AMMO_b', 'ammo_b', ' AMMO_B', 'AMMO_B ', 'RE-EVAL', 'RE_EVAL',
    'toString', 'hasOwnProperty', '__proto__', 'constructor', 'valueOf', 'TEXT', 'textOf', 'NEW_ONE', 'OFFICER_1', 'OFFICER_2',
    ['AMMO_B'], ['SHELL_HBSC'], { toString: () => 'AMMO_C' }, { toString: () => 'SHELL_MHVY' }, {}, 12.5];

function makeOfficers(R: Rand): Any {
    const kind = R.pick(['absent', 'null', 'fake', 'fake', 'fake', 'falsy']);
    if (kind === 'absent') return ABSENT;
    if (kind === 'null') return null;
    if (kind === 'falsy') return R.pick([0, '', false]);
    const mode = R.pick(['some', 'some', 'none', 'throwing', 'all']);
    return {
        get(id: Any) {
            log.push(['officers.get', toPlain(id), mode]);
            const key = String(id);
            if (mode === 'throwing' && key === 'AMMO_B') throw new Error('broken registry');
            if (mode === 'none') return undefined;
            if (mode === 'all') return { summary: `Officer for ${key}` };
            if (key === 'OFFICER_1') return { summary: 'A skilled navigator.' };
            if (key === 'OFFICER_2') return { name: 'no summary' };
            if (key === 'AMMO_A') return { summary: '' };
            if (key === 'ELITE_CREW') return { summary: 0 };
            if (key === 'SHELL_HBSC') return 0;
            return null;
        }
    };
}

function pickId(R: Rand): Any {
    const kind = R.pick(['known', 'known', 'known', 'shell', 'odd', 'odd', 'added']);
    if (kind === 'known') return R.pick(KNOWN);
    if (kind === 'shell') return R.pick(SHELLS);
    if (kind === 'added') return R.pick(['NEW_ONE', 'SHELL_NEW', 'SHELL_LNEW']);
    return R.pick(ODD);
}

function runSteps(world: PageWorld, seed: number) {
    const R = createRandom(seed * 7 + 3);
    const g = world.g;
    const step = (label: unknown[], fn: () => unknown) => { log.push(['step', label, outcome(fn), toPlain(g.buyHelp)]); };

    // Every known id once, in order.
    for (const id of KNOWN) step(['known', id], () => g.buyHelp.textOf(id));

    const n = R.int(60, 90);
    for (let i = 0; i < n; i++) {
        const kind = R.pick(['call', 'call', 'call', 'call', 'call', 'call', 'call', 'call', 'detached', 'other', 'change', 'change', 'officers']);
        if (kind === 'call') {
            const id = pickId(R);
            step(['call', toPlain(id)], () => g.buyHelp.textOf(id));
        } else if (kind === 'detached') {
            const id = pickId(R);
            step(['detached', toPlain(id)], () => { const f = g.buyHelp.textOf; return f(id); });
        } else if (kind === 'other') {
            const id = pickId(R);
            const self = R.pick<Any>([{ TEXT: { AMMO_B: 'other' } }, { TEXT: {} }, {}]);
            step(['other this', toPlain(id), toPlain(self)], () => g.buyHelp.textOf.call(self, id));
        } else if (kind === 'officers') {
            world.set('officers', makeOfficers(R));
            step(['officers swapped'], () => 'ok');
        } else {
            const what = R.pick(['add', 'add', 'delete', 'delete', 'retext', 'replace', 'shadow', 'unshadow', 'unshadow', 'shellNew']);
            const T = g.buyHelp.TEXT;
            if (what === 'add') T.NEW_ONE = R.pick(['A new line.', '', 0]);
            else if (what === 'delete') delete T[R.pick(KNOWN)];
            else if (what === 'retext') T[R.pick(KNOWN)] = R.pick(['Changed.', '', null]);
            else if (what === 'replace') g.buyHelp.TEXT = R.pick<Any>([{ AMMO_B: 'Only one.' }, {}, { toString: 'own toString' }]);
            else if (what === 'shadow') T.hasOwnProperty = R.pick<Any>([() => true, () => false, () => true, () => false, 'not a function']);
            else if (what === 'unshadow') delete T.hasOwnProperty;
            else T.SHELL_NEW = 'A new shell.';
            step(['change', what], () => 'ok');
        }
    }
}

interface Run { log: unknown[]; shape: unknown }

function run(kind: 'legacy' | 'ts', seed: number): Run {
    log = [];
    const R = createRandom(seed);
    const officers = makeOfficers(R);
    let world: PageWorld | undefined;
    try {
        if (kind === 'legacy') {
            world = legacyPageWorld(createLegacyWorld(['client/buyHelp.js']));
        } else {
            world = tsPageWorld();
            world.set('buyHelp', ABSENT);
            loadPortedFiles(['client/buyHelp.js'], window);
        }
        world.set('officers', officers);
        const shape = { keys: forInKeys(world.g.buyHelp), textKeys: forInKeys(world.g.buyHelp.TEXT), plain: toPlain(world.g.buyHelp) };
        runSteps(world, seed);
        return { log, shape };
    } finally {
        world?.restore();
    }
}

const SEEDS = Array.from({ length: 30 }, (_, i) => 211 + i * 53);

describe('client/buyHelp.js (window.buyHelp)', () => {
    it('publishes the same members and texts', () => {
        const legacy = run('legacy', SEEDS[0]!);
        const ts = run('ts', SEEDS[0]!);
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).keys).toEqual(['TEXT', 'textOf']);
        expect(KNOWN.length).toBeGreaterThan(90);
    });

    describe.each(SEEDS.map((s) => [`seed ${s}`, s] as const))('%s', (_label, seed) => {
        it('gives the same results, officer lookups and final object', () => {
            const legacy = run('legacy', seed);
            const ts = run('ts', seed);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
        });
    });

    it('guards: every branch is reached and few steps throw', () => {
        const all: Any[] = [];
        for (const seed of SEEDS) all.push(...run('legacy', seed).log);
        const steps = all.filter((e) => e[0] === 'step');
        const oks = steps.filter((e) => 'ok' in e[2]);
        const c: Record<string, number> = {};
        c.steps = steps.length;
        c.throws = steps.filter((e) => 'threw' in e[2]).length;
        c.lookups = all.filter((e) => e[0] === 'officers.get').length;
        c.officerText = oks.filter((e) => typeof e[2].ok === 'string' && /^(A skilled|Officer for)/.test(e[2].ok)).length;
        c.officerFalsySummary = oks.filter((e) => e[2].ok === '' && e[1][1] === 'AMMO_A').length;
        c.officerNoSummary = oks.filter((e) => e[2].ok === undefined && e[1][0] !== 'change' && e[1][0] !== 'officers swapped').length;
        c.empty = oks.filter((e) => e[2].ok === '').length;
        c.shellText = oks.filter((e) => /^SHELL_[HML]/.test((typeof e[1][1] === "string" ? e[1][1] : "")) && typeof e[2].ok === 'string' && e[2].ok.length > 0).length;
        c.shellMiss = oks.filter((e) => /^SHELL_/.test((typeof e[1][1] === "string" ? e[1][1] : "")) && e[2].ok === '').length;
        c.inheritedEmpty = oks.filter((e) => ['toString', 'hasOwnProperty', 'constructor'].includes(e[1][1]) && e[2].ok === '').length;
        c.longText = oks.filter((e) => typeof e[2].ok === 'string' && e[2].ok.length > 20).length;
        c.added = oks.filter((e) => e[1][1] === 'NEW_ONE' && e[2].ok !== '').length;
        c.registryThrows = steps.filter((e) => 'threw' in e[2] && /broken registry/.test(e[2].threw)).length;
        // eslint-disable-next-line no-console
        if (process.env.BH_GUARDS) console.log(JSON.stringify(c));
        expect.soft(c.steps).toBeGreaterThan(4000);
        expect.soft(c.throws / c.steps, 'throw rate').toBeLessThan(0.05);
        for (const [k, v] of Object.entries(c)) {
            if (k === 'steps') continue;
            expect.soft(v, k).toBeGreaterThanOrEqual(['throws', 'registryThrows'].includes(k) ? 2 : 8);
        }
    });
});
