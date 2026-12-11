/**
 * Legacy vs TS: client/UI/scenarioCard.js (window.scenarioCard: the scenario JSON's FIELDS / VERSION contract,
 * storedKeys, normalise, factValue, render, ruleChips, renderRuleChips, escapeHtml).
 *
 * The legacy file runs in a sandbox; the port is published onto the real jsdom window by loadPortedFiles (it
 * reads its own members back as window.scenarioCard.*). The module is pure, so each seed simply feeds both
 * worlds the same generated inputs and compares every result or error: raw scenarios as JSON strings, parsed
 * objects, invalid JSON, blanks, arrays and primitives; every stored key with option values, odd values
 * (numbers, booleans, objects, padded, "None", "Other" with and without its custom text, "Up to X points" with
 * and without points, HTML specials), v missing / old / junk, extra keys; render options; rules objects for
 * ruleChips (every rule, moons, dust and meteors, drift, dust zone, terrain maps, counts as strings and junk)
 * with its options; renderRuleChips on real and hand-made chip lists; escapeHtml on odd values. Some seeds
 * also change the published VERSION or FIELDS first, which both sides must read back through the global.
 */
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { createRandom } from './support/random';
import { ABSENT, legacyPageWorld, tsPageWorld, type PageWorld } from './support/pageWorlds';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const STORED = ['tier', 'tierCustom', 'fleetRequirements', 'fleetRequirementsCustom', 'customFactions', 'forbiddenFactions', 'enhancements',
    'enhancementsPoints', 'mapBorders', 'victoryConditions', 'victoryCustom', 'additionalInfo'];
const OPTION_VALUES: Record<string, unknown[]> = {
    tier: ['Any', 'Tier 1', 'Tier 2', 'Tier 3', 'Ancient', 'Other', 'Other', ' Other ', 'other'],
    fleetRequirements: ['Pass the fleet checker', 'Other', 'Other'],
    customFactions: ['Allowed', 'Custom factions allowed', 'Custom ships in official factions only', 'Not allowed'],
    forbiddenFactions: ['None', 'none', 'NONE', ' None ', 'None of them', 'Drazi, Vree', '<script>x</script>'],
    enhancements: ['Allowed', 'Up to X points', 'Up to X points', 'Not allowed', 'up to x points'],
    mapBorders: ["Can't end movement outside map", 'Cannot leave map at all'],
    victoryConditions: ['Most Points after Turn 12', 'Last unit on map', 'Last ship on map', 'Other', 'Other'],
    additionalInfo: ['Line one\nLine two', 'A & B "quoted" \'single\'', '  padded  ']
};
const CUSTOM_VALUES: unknown[] = ['My custom text', '', '   ', 'x < y & z', 0, 20, '20', '0012', 1.5, true, false, ' 300 '];
const ODD_VALUES: unknown[] = ['', '   ', 0, 1, -3, 20, true, false, null, undefined, {}, [1, 2], 'None', 'Other', 'Up to X points', '<b>&"\'</b>', NaN];

function makeScenario(R: ReturnType<typeof createRandom>): Any {
    const data: Any = {};
    if (R.chance(0.75)) data.v = R.pick([1, 1, 2, 0, '1', '3', 'abc', null, 1.5, -1, true, '']);
    for (const key of STORED) {
        if (!R.chance(0.7)) continue;
        const opts = OPTION_VALUES[key];
        if (opts && R.chance(0.7)) data[key] = R.pick(opts);
        else if (!opts && R.chance(0.6)) data[key] = R.pick(CUSTOM_VALUES);
        else data[key] = R.pick(ODD_VALUES);
    }
    if (R.chance(0.3)) data.extra = R.pick(['x', 5, { a: 1 }]);
    if (R.chance(0.15)) data.calledShots = 'Allowed';
    return data;
}

function makeRaw(R: ReturnType<typeof createRandom>): Any {
    const kind = R.pick(['object', 'object', 'object', 'json', 'json', 'json', 'odd']);
    if (kind === 'object') return makeScenario(R);
    if (kind === 'json') {
        const text = JSON.stringify(makeScenario(R));
        return R.chance(0.2) ? `  ${text}\n` : text;
    }
    return R.pick<Any>(['', '   ', '{', '{"tier": }', 'null', '[]', '[1,2]', '"text"', '42', 'true', null, undefined, 0, 42, true, false, [], ['tier'],
        'not json', '{}', '{"v":2}', '{"tier":"Other","tierCustom":"T5"}', () => 1]);
}

const n = (R: ReturnType<typeof createRandom>) => R.pick<Any>([undefined, null, 0, 1, 2, 3, '0', '1', '2', '5', '-1', -2, 'abc', '2.9', 2.9, '12px', true, '', 100, '100', 150, '3000000000']);

function makeRules(R: ReturnType<typeof createRandom>): Any {
    if (R.chance(0.08)) return R.pick<Any>([null, undefined, {}, 'rules', 0]);
    const r: Any = {};
    const maybe = (key: string, gen: () => unknown, p = 0.45) => { if (R.chance(p)) r[key] = gen(); };
    const flag = () => R.pick<Any>([true, false, 1, 0, '1', '', null]);
    maybe('ladder', flag);
    maybe('initiativeCategories', () => n(R));
    maybe('allowMines', flag);
    maybe('allowReinforcements', flag);
    maybe('desperate', () => R.pick<Any>([null, undefined, -1, 0, 1, 2, 3, '1', '2', '3', 'x', '2abc']));
    maybe('friendlyFire', flag);
    maybe('asteroids', () => n(R));
    maybe('moons', () => (R.chance(0.15) ? R.pick<Any>([true, 'x', {}]) : { small: n(R), medium: n(R), large: n(R) }));
    maybe('dustAndMeteors', () => (R.chance(0.1) ? {} : { dust: n(R), meteors: n(R) }));
    maybe('gravityWell', () => n(R), 0.3);
    maybe('terrainDrift', () => (R.chance(0.1) ? null : { asteroids: n(R), meteors: n(R) }), 0.35);
    maybe('dustZone', () => (R.chance(0.1) ? null : { coverage: R.chance(0.2) ? R.pick<Any>([100, "100", 100.4]) : n(R) }), 0.35);
    maybe('nebula', flag, 0.3);
    maybe('emStorm', flag, 0.3);
    maybe('terrainLayout', () => {
        if (R.chance(0.1)) return R.pick<Any>([null, {}, { units: null }]);
        return { units: R.pick<Any>([[], [{ q: 1 }], [{}, {}], 'ab', '']), name: R.pick<Any>([undefined, null, '', '   ', 'Belt <A>', ' Ring & Co ', 7, 0]) };
    }, 0.35);
    return r;
}

function makeChipOptions(R: ReturnType<typeof createRandom>): Any {
    if (R.chance(0.25)) return R.pick<Any>([undefined, null, {}]);
    const o: Any = {};
    if (R.chance(0.4)) o.isPrivate = R.pick<Any>([true, false, 1, '']);
    if (R.chance(0.4)) o.unlimitedPoints = R.pick<Any>([true, false, 1, 0]);
    if (R.chance(0.5)) o.inServiceDate = R.pick<Any>([null, undefined, 2250, '2260', 0, -5, 'abc', '2245.7', 2245.7]);
    return o;
}

const ESCAPE_VALUES: unknown[] = [null, undefined, '', 'plain', '<a href="x">&amp;</a>', "it's", 0, false, 12.5, ['<', '>'], { toString: () => '"obj"' }, '&&&'];

interface Run { log: unknown[]; shape: unknown }

function runSteps(world: PageWorld, seed: number): unknown[] {
    const R = createRandom(seed);
    const log: unknown[] = [];
    const step = (label: unknown[], fn: () => unknown) => { log.push([label, outcome(fn)]); };
    const sc = () => world.g.scenarioCard;

    // Some seeds change the published contract first: both sides must read it back through the global.
    const tweak = R.pick(['none', 'none', 'none', 'none', 'version', 'versionJunk', 'addField', 'dropField', 'flipOmit']);
    if (tweak === 'version') sc().VERSION = 4;
    else if (tweak === 'versionJunk') sc().VERSION = R.pick<Any>([0, '9', null]);
    else if (tweak === 'addField') sc().FIELDS.push({ key: 'extra', factLabel: 'Extra & more', otherKey: 'extraCustom', pointsKey: 'extraPoints', wide: true });
    else if (tweak === 'dropField') sc().FIELDS.splice(R.int(0, 7), 1);
    else if (tweak === 'flipOmit') sc().FIELDS.forEach((f: Any) => { f.omitNone = !f.omitNone; f.multiline = !f.multiline; });
    log.push(['tweak', tweak]);

    step(['storedKeys'], () => sc().storedKeys());
    const steps = R.int(25, 40);
    for (let i = 0; i < steps; i++) {
        const which = R.pick(['normalise', 'normalise', 'factValue', 'factValue', 'render', 'render', 'render', 'ruleChips', 'ruleChips', 'ruleChips',
            'renderRuleChips', 'renderRuleChips', 'escapeHtml', 'unbound']);
        if (which === 'normalise') {
            const raw = makeRaw(R);
            step(['normalise'], () => sc().normalise(raw));
        } else if (which === 'factValue') {
            const fields = sc().FIELDS;
            const field = R.chance(0.85) ? fields[R.int(0, fields.length - 1)] : R.pick<Any>([{}, { key: 'tier' }, { key: 'x', otherKey: 'tierCustom', pointsKey: 'enhancementsPoints' }]);
            const data = R.chance(0.6) ? sc().normalise(makeScenario(R)) : R.chance(0.9) ? makeScenario(R) : R.pick<Any>([null, undefined, {}]);
            step(['factValue', field && field.key], () => sc().factValue(field, data));
        } else if (which === 'render') {
            const raw = makeRaw(R);
            const opts = R.pick<Any>([undefined, undefined, null, {}, { plain: true }, { plain: true }, { plain: 0 }, { plain: 'yes' }, 'plain']);
            step(['render'], () => sc().render(raw, opts));
        } else if (which === 'ruleChips') {
            const rules = makeRules(R);
            const opts = makeChipOptions(R);
            step(['ruleChips'], () => sc().ruleChips(rules, opts));
            if (R.chance(0.6)) step(['renderRuleChips(ruleChips)'], () => sc().renderRuleChips(sc().ruleChips(rules, opts)));
        } else if (which === 'renderRuleChips') {
            const chips = R.pick<Any>([null, undefined, [], 'abc', '', [{ kind: 'rule', text: 'A <b>' }], [{ kind: 'x"y', text: null }, { kind: undefined, text: 5 }],
                [{}], { length: 0 }]);
            step(['renderRuleChips'], () => sc().renderRuleChips(chips));
        } else if (which === 'escapeHtml') {
            const value = R.pick(ESCAPE_VALUES);
            step(['escapeHtml'], () => sc().escapeHtml(value));
        } else {
            // Methods taken off the object still find their siblings through the global.
            const m = R.pick(['render', 'normalise', 'storedKeys', 'ruleChips']);
            const fn = sc()[m];
            const arg = m === 'ruleChips' ? makeRules(R) : makeRaw(R);
            step(['unbound', m], () => fn(arg, { plain: true }));
        }
    }
    return log;
}

function run(kind: 'legacy' | 'ts', seed: number): Run {
    let world: PageWorld | undefined;
    try {
        if (kind === 'legacy') {
            world = legacyPageWorld(createLegacyWorld(['client/UI/scenarioCard.js']));
        } else {
            world = tsPageWorld();
            world.set('scenarioCard', ABSENT);
            loadPortedFiles(['client/UI/scenarioCard.js'], window);
        }
        const sc = world.g.scenarioCard;
        const shape = { keys: forInKeys(sc), plain: toPlain(sc), fieldKeys: sc.FIELDS.map((f: Any) => forInKeys(f)) };
        return { log: runSteps(world, seed), shape };
    } finally {
        world?.restore();
    }
}

const SEEDS = Array.from({ length: 60 }, (_, i) => 211 + i * 37);

describe('client/UI/scenarioCard.js (window.scenarioCard)', () => {
    it('publishes the same members, FIELDS and VERSION', () => {
        const legacy = run('legacy', SEEDS[0]!);
        const ts = run('ts', SEEDS[0]!);
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).keys.length).toBe(9);
        expect((legacy.shape as Any).fieldKeys.length).toBe(8);
    });

    describe.each(SEEDS.map((s) => [`seed ${s}`, s] as const))('%s', (_label, seed) => {
        it('gives the same results and errors', () => {
            const legacy = run('legacy', seed);
            const ts = run('ts', seed);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
        });
    });

    it('guards: the inputs reach the branches that matter and mostly do not throw', () => {
        const all: Any[] = [];
        for (const seed of SEEDS) all.push(...run('legacy', seed).log.filter((e: Any) => Array.isArray(e[0])));
        const of = (k: string) => all.filter((e) => e[0][0] === k);
        const oks = (k: string) => of(k).filter((e) => 'ok' in e[1]).map((e) => e[1].ok);
        const c: Record<string, number> = {};
        c.steps = all.length;
        c.throws = all.filter((e) => 'threw' in e[1]).length;
        c.normNull = oks('normalise').filter((v) => v === null).length;
        c.normObj = oks('normalise').filter((v) => v && typeof v === 'object').length;
        c.normV1 = oks('normalise').filter((v) => v && v.v === 1).length;
        c.normVOther = oks('normalise').filter((v) => v && v.v !== 1).length;
        const renders = [...oks('render'), ...of('unbound').filter((e) => e[0][1] === 'render' && 'ok' in e[1]).map((e) => e[1].ok)];
        c.renderEmpty = renders.filter((v) => v === '').length;
        c.renderGrid = renders.filter((v) => /^<dl class="fv-scn-grid">/.test(v)).length;
        c.renderPlain = renders.filter((v) => /fv-scn-grid--plain/.test(v)).length;
        c.renderWide = renders.filter((v) => /fv-scn-fact--wide/.test(v)).length;
        c.renderMultiline = renders.filter((v) => /fv-scn-value--multiline/.test(v)).length;
        c.renderOtherCustom = renders.filter((v) => /Tier<\/dt><dd class="fv-scn-value">(?!Any|Tier \d|Ancient|Other)/.test(v)).length;
        c.renderOtherBare = renders.filter((v) => /Tier<\/dt><dd class="fv-scn-value">Other</.test(v)).length;
        c.renderPoints = renders.filter((v) => /Up to .+ pts/.test(v)).length;
        c.renderPointsBare = renders.filter((v) => /Up to X points</.test(v)).length;
        c.renderForbidden = renders.filter((v) => /Forbidden Factions/.test(v)).length;
        c.renderEscaped = renders.filter((v) => /&lt;|&amp;|&quot;|&#39;/.test(v)).length;
        const chips = oks('ruleChips').flat();
        const text = (re: RegExp) => chips.filter((ch: Any) => re.test(ch.text)).length;
        c.chipsEmpty = oks('ruleChips').filter((v) => v.length === 0).length;
        c.private = text(/^Private/); c.ladder = text(/^Ladder/); c.bracket1 = text(/\(1 bracket\)/); c.brackets = text(/\d brackets\)/);
        c.mines = text(/^Mines/); c.reinf = text(/^Reinforcements/); c.team1 = text(/Team 1/); c.team2 = text(/Team 2/); c.both = text(/Both teams/);
        c.ff = text(/^Friendly/); c.unlimited = text(/^Unlimited/); c.isd = text(/^In-Service/);
        c.random = text(/^Random Terrain/); c.moons = text(/Moons\s\(/); c.multiTerrain = text(/\u00a0·\s/); c.gravity = text(/Gravity\sWell/);
        c.drift = text(/^Drifting/); c.driftBoth = text(/ & Meteor/); c.dustEntire = text(/Entire Map/); c.dustPct = text(/% of Map/);
        c.nebula = text(/^Nebula/); c.storm = text(/^EM Storm/); c.mapNamed = text(/^Terrain Map: (?!Pre-placed)/); c.mapPre = text(/Pre-placed/);
        const rendered = [...oks('renderRuleChips'), ...oks('renderRuleChips(ruleChips)')];
        c.rrcNone = rendered.filter((v) => /--none/.test(v)).length;
        c.rrcChips = rendered.filter((v) => !/--none/.test(v)).length;
        c.factValue = oks('factValue').length;
        c.escape = oks('escapeHtml').length;
        // eslint-disable-next-line no-console
        if (process.env.SC_GUARDS) console.log(JSON.stringify(c));
        expect.soft(c.steps).toBeGreaterThan(1800);
        expect.soft(c.throws / c.steps, 'throw rate').toBeLessThan(0.05);
        for (const [k, v] of Object.entries(c)) {
            if (k === 'steps') continue;
            expect.soft(v, k).toBeGreaterThanOrEqual(k === 'throws' ? 3 : 8);
        }
    });
});
