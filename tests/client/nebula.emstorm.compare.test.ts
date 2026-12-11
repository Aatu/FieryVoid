/**
 * Legacy vs TS: client/nebula.js (window.nebula) and client/emStorm.js (window.emStorm).
 *
 * Both files are loaded for real; they call themselves through the global name, so each world publishes its
 * own pair. Their collaborators are still legacy: gamedata (rules, turn, gamephase, waiting, getShip,
 * isMyShip), shipManager (isDestroyed, systems.isDestroyed, getTurnDeployed) and webglScene.customEvent.
 * Each world gets the SAME small logging stubs answering from fields on its own copy of the seeded fixture,
 * so the call logs compare entry by entry.
 *
 * The fixture varies the rules (none, nebula, storm, both, falsy), the phase (numeric and string), the turn,
 * `waiting`, units of every faction age (numbers, strings, junk), ships and flights (fighters whose systems
 * point at the craft, joined on flightid), EM and non-EM weapons with per-mode classes, EM and other shields
 * with declared / undeclared / odd stormDefence values, storm criticals of several turns and params, and
 * whether gamedata.getShip and webglScene exist. The run calls every method with edge arguments and on every
 * unit and system, then a random sequence of declare / withdraw (single and all) mixed with phase, rule,
 * turn and `waiting` changes and a missing gamedata; results (with thrown errors), call logs and the final
 * shield state must all match.
 */
import { describe, expect, it } from 'vitest';
import { createNebula } from '../../source/public/client-ts/nebula';
import { createEmStorm } from '../../source/public/client-ts/emStorm';
import { createLegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

interface Env { log: unknown[] }
let active: Env = { log: [] };
const note = (name: string, args: unknown[]) => { active.log.push([name, summarise(args)]); };
const fn = (name: string, impl: (...a: Any[]) => unknown) =>
    ({ [name]: function (...args: Any[]) { note(name, args); return impl(...args); } })[name]!;

/** Results: units and systems (anything with id and name) by id, everything else in full. */
function digest(value: unknown, depth = 0): unknown {
    if (depth > 6) return '…';
    if (value === null || typeof value !== 'object') return typeof value === 'function' ? `fn:${(value as Any).name}` : value;
    if (Array.isArray(value)) return value.map((v) => digest(v, depth + 1));
    const v = value as Any;
    if (v.id !== undefined && v.name !== undefined) return `#${typeof v.id}:${v.id}`;
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(v)) out[k] = digest(v[k], depth + 1);
    return out;
}

const AGES = [1, 1, 1, 2, 2, 2, 3, 3, 4, '3', '2', '4x', undefined, null, 'x', 2.9];
const RULES = [undefined, null, {}, { nebula: 1 }, { emStorm: 1 }, { nebula: 1, emStorm: 1 }, { nebula: 1, emStorm: 1 }, { nebula: 0, emStorm: 0 }, { emStorm: '1' }, { emStorm: 1 }, { emStorm: 1, nebula: 1 }, { emStorm: 1 }];
const PHASES = [-1, -1, -1, '-1', 1, 1, 1, 1, '1', 2, 3, 4, 0];
const SHIELDS = ['eMShield', 'eMShield', 'FlareShielding', 'EMShield', 'shield', 'graviticShield'];
const CLASSES = ['Electromagnetic', 'Electromagnetic', 'Laser', 'Particle', 'Ballistic', undefined, 'electromagnetic'];

function makeFixture(seed: number) {
    const R = createRandom(seed);
    const turn = R.int(1, 8);
    const game: Any = {
        turn: R.chance(0.15) ? String(turn) : turn,
        gamephase: R.pick<Any>(PHASES),
        waiting: R.chance(0.2),
        rules: R.pick<Any>(RULES),
        ships: [] as Any[]
    };
    let sysId = 1;
    const crits = () => {
        const out: Any[] = [];
        const n = R.pick([0, 0, 1, 1, 2, 3]);
        for (let c = 0; c < n; c++) {
            out.push({
                phpclass: R.pick(['EMStormOffensive', 'EMStormOffensive', 'EMStormSensor', 'ForcedOfflineOneTurn']),
                inEffect: R.pick<Any>([true, true, undefined, false, 0]),
                turn: R.pick<Any>([turn - 1, turn - 1, String(turn - 1), turn, turn - 2, undefined]),
                param: R.pick<Any>([1, 2, 3, '2', '1x', null, undefined, 'x'])
            });
        }
        return R.chance(0.1) ? (R.chance(0.5) ? undefined : { a: out[0] ?? { phpclass: 'EMStormOffensive', turn: turn - 1, param: 2 } }) : out;
    };
    const system = (host: Any) => {
        const kind = R.next();
        const s: Any = { id: sysId++, name: 'system', fxDestroyed: R.chance(0.15), criticals: crits(), ship: host };
        if (kind < 0.4) {
            s.name = R.pick(SHIELDS);
            s.stormDefence = R.pick<Any>([true, true, false, false, undefined, 'true', 1]);
        } else if (kind < 0.85) {
            s.name = 'weapon';
            s.weaponClass = R.pick<Any>(CLASSES);
            if (R.chance(0.4)) s.weaponClassArray = R.pick<Any>([{ 1: 'Electromagnetic', 2: 'Laser' }, { 1: 'Laser', 2: 'Electromagnetic' }, { 2: 'Electromagnetic' }, { 0: 'Electromagnetic', 1: 'Laser' }, ['Laser', 'Electromagnetic'], []]);
        }
        return s;
    };
    const n = R.int(4, 9);
    for (let i = 0; i < n; i++) {
        const flight = R.chance(0.35);
        const id = R.chance(0.1) ? String(300 + i) : 300 + i;
        const ship: Any = {
            id, name: `Unit ${i}`, flight, factionAge: R.pick<Any>(AGES),
            fxMine: R.chance(0.75), fxDestroyed: R.chance(0.12),
            fxDeployed: R.pick<Any>([turn, turn, turn - 1, turn + 1, String(turn), 1])
        };
        if (flight) {
            ship.systems = [];
            const crafts = R.int(1, 3);
            for (let f = R.chance(0.2) ? 0 : 1; f <= crafts; f++) {
                const craft: Any = { id: sysId++, name: 'fighter', fighter: true, flightid: R.chance(0.9) ? id : R.pick<Any>([null, 999]), criticals: crits() };
                craft.systems = [system(craft), system(craft)];
                ship.systems[f] = craft;
            }
        } else {
            const list = Array.from({ length: R.int(2, 7) }, () => system(ship));
            if (R.chance(0.2)) { ship.systems = {}; list.forEach((s) => { ship.systems[s.id] = s; }); }
            else ship.systems = list;
        }
        if (R.chance(0.05)) delete ship.systems;
        game.ships.push(ship);
    }
    const scene = R.pick<Any>(['fn', 'fn', 'fn', 'none', 'notfn']);
    const hasGetShip = R.chance(0.85);
    return { game, R, scene, hasGetShip, turn };
}
type Fixture = ReturnType<typeof makeFixture>;

function makeGlobals(fx: Fixture) {
    const g = fx.game;
    const gamedata: Any = g;
    if (fx.hasGetShip) gamedata.getShip = fn('gamedata.getShip', (id: Any) => g.ships.find((s: Any) => s.id == id) ?? null);
    gamedata.isMyShip = fn('gamedata.isMyShip', (s: Any) => s.fxMine);
    const shipManager = {
        isDestroyed: fn('shipManager.isDestroyed', (s: Any) => s.fxDestroyed),
        getTurnDeployed: fn('shipManager.getTurnDeployed', (s: Any) => s.fxDeployed),
        systems: { isDestroyed: fn('shipManager.systems.isDestroyed', (_s: Any, sys: Any) => !!(sys && sys.fxDestroyed)) }
    };
    const out: Record<string, unknown> = { gamedata, shipManager };
    if (fx.scene === 'fn') out.webglScene = { customEvent: fn('webglScene.customEvent', () => undefined) };
    else if (fx.scene === 'notfn') out.webglScene = { customEvent: 5 };
    return out;
}

/** Every system on a unit, fighters' own systems included. */
function systemsOf(ship: Any): Any[] {
    const out: Any[] = [];
    for (const k in ship.systems ?? {}) {
        const s = ship.systems[k];
        out.push(s);
        if (s.fighter) out.push(...s.systems);
    }
    return out;
}

const NEB = ['isActive', 'isAdvanced', 'jinkCostMultiplier', 'fireControl', 'offensiveBonus', 'showOffensiveBonus', 'interceptRating', 'isEmDisabled', 'owningUnit'];
const STORM = ['isActive', 'isAdvanced', 'sumParam', 'offensivePenalty', 'declarationPhase', 'isEMShield', 'isDeclared', 'canDeclare', 'canWithdraw',
    'canChange', 'isEligible', 'declare', 'withdraw', 'refresh', 'declareAll', 'withdrawAll', 'eachShield'];
const NUMBERS = [-4, -3, -1, -0.5, 0, 0.5, 1, 2, 3, 4, 5, 7, 9, '3', '-2', '0', '', null, undefined, NaN, 'x'];

function runSteps(N: Any, S: Any, fx: Fixture, seed: number, env: Env, setGame: (v: unknown) => void) {
    const R = createRandom(seed * 7 + 3);
    const g = fx.game;
    const step = (obj: Any, tag: string, name: string, args: unknown[]) => {
        const out = outcome(() => digest(obj[name](...args)));
        env.log.push(['step', `${tag}.${name}`, summarise(args), out]);
        return out;
    };
    const ships = g.ships;

    // Edge arguments.
    const edges = [[], [null], [undefined, undefined], [{}], [{ factionAge: 3 }, {}], [{ id: 1, name: 'x', systems: [{ id: 2, name: 'eMShield' }] }, { name: 'eMShield' }, 1],
        [{ flight: true, systems: [] }, { weaponClass: 'Electromagnetic' }, null], [{ ship: { fighter: true, flightid: ships[0].id } }, 'EMStormOffensive']];
    for (const m of NEB) for (const args of edges) step(N, 'N', m, args);
    for (const m of STORM) for (const args of edges) step(S, 'S', m, args);
    for (const v of NUMBERS) for (const m of ['fireControl', 'offensiveBonus', 'showOffensiveBonus', 'interceptRating']) step(N, 'N', m, [v]);

    const readPass = () => {
        for (const m of ['isActive', 'declarationPhase']) step(m === 'isActive' ? N : S, m === 'isActive' ? 'N' : 'S', m, []);
        step(S, 'S', 'isActive', []);
        for (const v of [-2, 0, 1, 3, 4, 7]) step(N, 'N', 'showOffensiveBonus', [v]);
        for (const ship of ships) {
            for (const m of ['isAdvanced', 'jinkCostMultiplier']) step(N, 'N', m, [ship]);
            for (const m of ['isAdvanced', 'offensivePenalty']) step(S, 'S', m, [ship]);
            for (const sys of systemsOf(ship)) {
                step(N, 'N', 'owningUnit', [sys]);
                if (sys.name === 'weapon') for (const mode of [undefined, null, 0, 1, 2, '1']) if (R.chance(0.5)) step(N, 'N', 'isEmDisabled', [ship, sys, mode]);
                if (R.chance(0.3)) step(N, 'N', 'isEmDisabled', [R.pick(ships), sys, R.pick<Any>([undefined, 1, 2])]);
                step(S, 'S', 'sumParam', [sys, R.pick(['EMStormOffensive', 'EMStormOffensive', 'EMStormSensor', 'Nope'])]);
                for (const m of ['isEMShield', 'isDeclared', 'canDeclare', 'canWithdraw', 'canChange', 'isEligible']) step(S, 'S', m, m.startsWith('is') && m !== 'isEligible' ? [sys] : [ship, sys]);
            }
        }
    };

    readPass();
    for (let round = 0; round < 80; round++) {
        const ship = R.pick<Any>(ships);
        const syss = systemsOf(ship);
        const shields = syss.filter((x: Any) => /Shield/.test(x.name));
        const sys = shields.length && R.chance(0.6) ? R.pick(shields) : syss.length ? R.pick(syss) : null;
        const roll = R.next();
        if (roll < 0.25) step(S, 'S', R.pick(['declare', 'withdraw']), [ship, sys]);
        else if (roll < 0.4) step(S, 'S', R.pick(['declareAll', 'withdrawAll']), [ship]);
        else if (roll < 0.45) step(S, 'S', 'eachShield', [ship, fn('eachShield.fn', () => 1)]);
        else if (roll < 0.5) step(S, 'S', 'refresh', [ship, sys]);
        else if (roll < 0.62) { g.gamephase = R.pick<Any>(PHASES); env.log.push(['phase', g.gamephase]); }
        else if (roll < 0.7) { g.rules = R.pick<Any>(RULES); env.log.push(['rules', g.rules]); }
        else if (roll < 0.78) { g.waiting = !g.waiting; env.log.push(['waiting', g.waiting]); }
        else if (roll < 0.84) { g.turn = fx.turn + R.pick([0, 0, 1, -1]); env.log.push(['turn', g.turn]); }
        else if (roll < 0.88) {
            // A page without gamedata (or before it is set): every method, then back.
            setGame(undefined);
            env.log.push(['nogame']);
            for (const m of NEB) step(N, 'N', m, [ship, sys, 1]);
            for (const m of STORM) step(S, 'S', m, [ship, sys]);
            setGame(g);
        }
        for (const m of ['canDeclare', 'canWithdraw', 'isEligible']) step(S, 'S', m, [ship, sys]);
        if (round % 10 === 9) readPass();
    }
}

const stateOf = (fx: Fixture) => toPlain(fx.game.ships.flatMap((s: Any) => systemsOf(s).map((x: Any) => [x.id, 'stormDefence' in x, x.stormDefence])));

function shape(N: Any, S: Any) {
    return { nk: forInKeys(N), n: toPlain(N), sk: forInKeys(S), s: toPlain(S) };
}

interface Result { log: unknown[]; state: unknown; shape: unknown }

function runLegacy(seed: number): Result {
    const fx = makeFixture(seed);
    const env: Env = { log: [] };
    active = env;
    const W = createLegacyWorld(['client/nebula.js', 'client/emStorm.js'], makeGlobals(fx));
    const sh = shape(W.nebula, W.emStorm);
    runSteps(W.nebula, W.emStorm, fx, seed, env, (v) => { W.gamedata = v; });
    return { log: env.log, state: stateOf(fx), shape: sh };
}

function runTs(seed: number): Result {
    const fx = makeFixture(seed);
    const env: Env = { log: [] };
    active = env;
    const w = window as Any;
    const globals: Record<string, unknown> = { ...makeGlobals(fx), nebula: createNebula(), emStorm: createEmStorm() };
    const saved: Record<string, unknown> = {};
    for (const k of ['gamedata', 'shipManager', 'webglScene', 'nebula', 'emStorm']) { saved[k] = w[k]; if (k in globals) w[k] = globals[k]; else delete w[k]; }
    try {
        const sh = shape(w.nebula, w.emStorm);
        runSteps(w.nebula, w.emStorm, fx, seed, env, (v) => { w.gamedata = v; });
        return { log: env.log, state: stateOf(fx), shape: sh };
    } finally {
        for (const k of Object.keys(saved)) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; }
    }
}

const SEEDS = Array.from({ length: 50 }, (_, i) => 23 + i * 31);

describe('client/nebula.js and client/emStorm.js (window.nebula, window.emStorm)', () => {
    it('publishes the same members, in the same order, with the same names', () => {
        const legacy = runLegacy(1);
        const ts = runTs(1);
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).nk.length).toBe(NEB.length);
        expect((legacy.shape as Any).sk.length).toBe(STORM.length);
    });

    describe.each(SEEDS.map((s) => [`seed ${s}`, s] as const))('%s', (_label, seed) => {
        it('gives the same results, call logs and final shield state', () => {
            const legacy = runLegacy(seed);
            const ts = runTs(seed);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
            expect(ts.state).toEqual(legacy.state);
        });
    });

    it('guards: every method is called, booleans go both ways, state changes', () => {
        const all: Any[] = [];
        for (const seed of SEEDS) all.push(...runLegacy(seed).log);
        const steps = all.filter((e) => e[0] === 'step');
        const of = (m: string) => steps.filter((e) => e[1] === m);
        const oks = (m: string) => of(m).filter((e) => 'ok' in e[3]).map((e) => e[3].ok);
        for (const m of NEB) expect.soft(of(`N.${m}`).length, `N.${m}`).toBeGreaterThanOrEqual(200);
        for (const m of STORM) expect.soft(of(`S.${m}`).length, `S.${m}`).toBeGreaterThanOrEqual(150);
        for (const m of ['N.isActive', 'N.isAdvanced', 'N.isEmDisabled', 'S.isActive', 'S.isAdvanced', 'S.isEMShield', 'S.isDeclared', 'S.canDeclare', 'S.canWithdraw', 'S.canChange', 'S.isEligible']) {
            expect.soft(oks(m).filter((x: Any) => x === true).length, `${m} true`).toBeGreaterThanOrEqual(20);
            expect.soft(oks(m).filter((x: Any) => x === false).length, `${m} false`).toBeGreaterThanOrEqual(20);
        }
        for (const v of [-1, 1]) expect.soft(oks('S.declarationPhase').filter((x: Any) => x === v).length, `phase ${v}`).toBeGreaterThanOrEqual(20);
        expect.soft(new Set(oks('S.sumParam')).size, 'sumParam values').toBeGreaterThanOrEqual(4);
        expect.soft(oks('S.offensivePenalty').filter((x: Any) => x > 0).length, 'penalty > 0').toBeGreaterThanOrEqual(20);
        expect.soft(oks('N.owningUnit').filter((x: Any) => typeof x === 'string' && x.startsWith('#') && x.includes(':3')).length, 'owner is a unit').toBeGreaterThanOrEqual(100);
        expect.soft(all.filter((e) => e[0] === 'gamedata.getShip').length, 'getShip').toBeGreaterThanOrEqual(50);
        expect.soft(all.filter((e) => e[0] === 'webglScene.customEvent').length, 'customEvent').toBeGreaterThanOrEqual(30);
        expect.soft(all.filter((e) => e[0] === 'shipManager.getTurnDeployed').length, 'getTurnDeployed').toBeGreaterThanOrEqual(50);
        expect.soft(all.filter((e) => e[0] === 'eachShield.fn').length, 'eachShield fn').toBeGreaterThanOrEqual(10);
        const real = steps.filter((e) => typeof e[2][0] === 'string' && e[2][0].startsWith('#') && !['S.eachShield'].includes(e[1]));
        expect.soft(real.filter((e) => 'threw' in e[3]).length / real.length, 'real-call throw rate').toBeLessThan(0.1);
    });
});
