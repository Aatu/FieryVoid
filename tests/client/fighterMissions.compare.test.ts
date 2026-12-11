/**
 * Legacy vs TS: client/fighterMissions.js (window.fighterMissions).
 *
 * Only fighterMissions.js is loaded for real; it calls itself through `this`, so each world uses its own
 * object. Its collaborators are still legacy: gamedata (turn, gamephase, waiting, ships, getShip, isMyShip,
 * isTerrain), shipManager (getTurnDeployed, isDestroyed, getShipPosition, movement.getPositionAtStartOfTurn)
 * and mathlib.getDistanceBetweenShipsInHex. Each world gets the SAME small logging stubs that answer from
 * fields on its own copy of the seeded fixture (positions are objects with logging distanceTo / equals), so
 * the call logs compare entry by entry.
 *
 * The fixture varies the mission history (dated before, on and after the turn, numeric and string turns,
 * free and paid entries, unknown missions, broken `h`), the owner's pending pick, the arrival turn
 * (deployment and hangar launch), the phase, `waiting`, teams, terrain, mines and destroyed units. The run
 * calls every method on every ship over several turns, edge arguments, and a random sequence of
 * setPending / clearPending and phase changes; results (with thrown errors), call logs and the final
 * ship state must all match.
 */
import { describe, expect, it } from 'vitest';
import { createFighterMissions } from '../../source/public/client-ts/fighterMissions';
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

/** Results: ships (anything with id and name) by id, everything else in full. */
function digest(value: unknown, depth = 0): unknown {
    if (depth > 8) return '…';
    if (value === null || typeof value !== 'object') return typeof value === 'function' ? `fn:${(value as Any).name}` : value;
    if (Array.isArray(value)) return value.map((v) => digest(v, depth + 1));
    const v = value as Any;
    if (v.id !== undefined && v.name !== undefined) return `#${typeof v.id}:${v.id}`;
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(v)) out[k] = digest(v[k], depth + 1);
    return out;
}

const MISSIONS = ['NONE', 'CSP', 'CSP', 'CSP', 'ASA', 'ASA', 'SCOUT', 'SCOUT', 'DEFINT', 'DEFINT', 'BOGUS'];

const hexDist = (a: Any, b: Any) => (Math.abs(a.q - b.q) + Math.abs(a.q + a.r - b.q - b.r) + Math.abs(a.r - b.r)) / 2;
function makePos(q: number, r: number) {
    const p: Any = { q, r };
    p.distanceTo = fn('pos.distanceTo', (o: Any) => hexDist(p, o));
    p.equals = fn('pos.equals', (o: Any) => p.q === o.q && p.r === o.r);
    return p;
}

function makeFixture(seed: number) {
    const R = createRandom(seed);
    const turn = R.int(1, 8);
    const game: Any = {
        turn,
        gamephase: R.pick<Any>([1, 1, 1, '1', 2, 3, 3, 4, -1]),
        waiting: R.chance(0.25),
        ships: [] as Any[]
    };
    const n = R.int(6, 14);
    const ids: Any[] = [];
    for (let i = 0; i < n; i++) ids.push(R.chance(0.1) ? String(200 + i) : 200 + i);
    const flights = ids.map(() => R.chance(0.5));
    const bigIds = ids.filter((_, i) => !flights[i]);
    const keyPick = () => R.pick<Any>([0, 0, null, undefined, R.pick(ids), R.pick(ids), String(R.pick(ids)), 999,
        ...(bigIds.length ? [R.pick(bigIds), R.pick(bigIds), R.pick(bigIds), R.pick(bigIds)] : [])]);
    const near = (range: number) => makePos(R.int(-range, range), R.int(-range, range));
    for (let i = 0; i < n; i++) {
        const flight = flights[i]!;
        const ship: Any = {
            id: ids[i], name: `Unit ${i}`, team: R.pick<Any>([1, 1, 1, 2, 2, '1']), userid: R.pick([1, 2, -5]),
            shipSizeClass: R.pick([-1, 1, 3, 5]), flight,
            fxDeployed: R.pick<Any>([1, turn, turn, turn - 1, turn + 1, String(turn)]),
            fxDestroyed: R.chance(0.1), fxMine: R.chance(0.6), fxTerrain: R.chance(0.08),
            fxPos: R.chance(0.08) ? null : near(1), fxStartPos: near(10)
        };
        if (R.chance(0.05)) ship.mine = true;
        if ((flight && R.chance(0.85)) || R.chance(0.1)) {
            const hist: Any[] = [];
            const len = R.pick([0, 0, 1, 1, 2, 2, 3, 4]);
            for (let h = 0; h < len; h++) {
                hist.push({
                    t: R.pick<Any>([turn, turn, turn - 1, turn - 1, turn - 2, turn - 3, turn + 1, String(turn), String(turn - 1)]),
                    m: R.pick(MISSIONS), k: keyPick(), f: R.pick<Any>([0, 0, 1, 1, '0', '1', undefined])
                });
            }
            ship.fighterMission = R.chance(0.05) ? R.pick<Any>([{}, { h: null }, { h: {} }]) : { h: hist };
            if (R.chance(0.3)) ship.fighterMission.z = R.pick<Any>([1, true, 0]);
        }
        // A settled patrol or intercept (picked last turn, free or not), keyed to a big ship of its own team.
        if (flight && bigIds.length && R.chance(0.3)) {
            const key = R.pick(bigIds);
            ship.fighterMission = { h: [{ t: turn - R.int(1, 3), m: R.pick(['CSP', 'CSP', 'DEFINT']), k: key, f: R.pick([0, 1]) }] };
            ship.fxKeyTeam = key;
        }
        if (R.chance(0.35)) ship.fighterMissionOrder = { m: R.pick(MISSIONS), k: keyPick() };
        if (R.chance(0.2)) ship.hangarLaunchTurn = R.pick<Any>([turn - 1, turn - 1, turn - 2, String(turn - 1), null, undefined]);
        game.ships.push(ship);
    }
    for (const ship of game.ships) {
        if (ship.fxKeyTeam === undefined) continue;
        const key = game.ships.find((s: Any) => s.id === ship.fxKeyTeam);
        ship.team = key.team;
        if (R.chance(0.5)) key.fxDestroyed = false;
        if (R.chance(0.5)) ship.fxPos = key.fxPos;
    }
    return { game, R };
}
type Fixture = ReturnType<typeof makeFixture>;

function makeGlobals(fx: Fixture) {
    const g = fx.game;
    const gamedata: Any = g;
    gamedata.getShip = fn('gamedata.getShip', (id: Any) => g.ships.find((s: Any) => s.id == id) ?? null);
    gamedata.isMyShip = fn('gamedata.isMyShip', (s: Any) => s.fxMine);
    gamedata.isTerrain = fn('gamedata.isTerrain', (size: Any, uid: Any) => size === -1 || uid === -5);
    const shipManager = {
        getTurnDeployed: fn('shipManager.getTurnDeployed', (s: Any) => s.fxDeployed),
        isDestroyed: fn('shipManager.isDestroyed', (s: Any) => s.fxDestroyed),
        getShipPosition: fn('shipManager.getShipPosition', (s: Any) => s.fxPos),
        movement: { getPositionAtStartOfTurn: fn('movement.getPositionAtStartOfTurn', (s: Any) => s.fxStartPos) }
    };
    const mathlib = {
        getDistanceBetweenShipsInHex: fn('mathlib.getDistanceBetweenShipsInHex', (a: Any, b: Any) => hexDist(a.fxStartPos, b.fxStartPos))
    };
    return { gamedata, shipManager, mathlib };
}

const READERS = ['isEligible', 'history', 'arrivalTurn', 'isFreePick', 'isOnBoard', 'mayPick', 'canChoose', 'pending', 'claim', 'keyShipCandidates',
    'extraJinkLevels', 'iniativeModifier', 'covering', 'tooltipLine', 'bannerText', 'buttonInfo'];
const TURNED = ['entryOn', 'entries', 'missionOn', 'selected', 'profileModifier', 'isDefensiveIntercept'];

function runSteps(FM: Any, fx: Fixture, seed: number, env: Env) {
    const R = createRandom(seed * 7 + 3);
    const g = fx.game;
    const T = g.turn;
    const step = (name: string, args: unknown[]) => {
        const out = outcome(() => digest(FM[name](...args)));
        env.log.push(['step', name, summarise(args), out]);
        return out;
    };
    const ships = g.ships;
    const turns = [undefined, null, T, T - 1, T + 1, T - 2, String(T), 0];

    // Edge arguments.
    for (const m of Object.keys(FM).filter((k) => typeof FM[k] === 'function')) {
        for (const args of [[], [null], [undefined, T], [{}], [{ flight: true, fighterMission: {} }, { m: 'CSP', k: 0 }], [{ id: 1, name: 'x' }, {}, null, 3]]) step(m, args);
    }
    for (const id of ['NONE', 'CSP', 'ASA', 'SCOUT', 'DEFINT', 'BOGUS', undefined, null, 3]) step('getLabel', [id]);
    for (const ob of [-3, -1, 0, 0.5, 1, 2, 3, 4, 5, 8, '5', '0']) step('penalised', [ob]);

    const readPass = () => {
        for (const ship of ships) {
            for (const m of READERS) step(m, [ship]);
            for (const m of TURNED) for (const t of turns) if (R.chance(0.6)) step(m, [ship, t]);
            step('latest', [FM.history(ship).slice(), R.pick(turns), R.chance(0.5)]);
            step('latest', [FM.entries(ship, T), R.pick(turns), R.pick([true, false, undefined])]);
            step('inZone', [ship, R.pick<Any>([...ships.map((s: Any) => s.id), 0, null, 999])]);
            step('keyShipValid', [ship, R.pick(ships)]);
            if (R.chance(0.2)) step('keyShipValid', [ship, R.pick<Any>([null, { flight: true }, { mine: true }])]);
            const state = R.chance(0.5) ? FM.missionOn(ship) : { m: R.pick(MISSIONS), k: R.pick<Any>([0, R.pick<Any>(ships).id, R.pick<Any>(ships).id, 999]) };
            step('missionText', [ship, state]);
            for (let i = 0; i < 2; i++) {
                const target = R.chance(0.1) ? null : R.pick(ships);
                const weapon = R.pick<Any>([null, {}, { ballistic: true }, { ballistic: false }]);
                step('adjustOffensiveBonus', [ship, target, weapon, R.pick<Any>([-2, 0, 1, 2, 3, 4, 5, 7, '4']), R.pick(turns)]);
            }
        }
        step('outsideZone', [ships]);
        step('outsideZone', [ships.filter(() => R.chance(0.5))]);
    };

    readPass();
    for (let round = 0; round < 40; round++) {
        const ship = R.pick(ships);
        const roll = R.next();
        if (roll < 0.5) step('setPending', [ship, R.pick(MISSIONS), R.pick<Any>([0, undefined, R.pick<Any>(ships).id, String(R.pick<Any>(ships).id), 'x'])]);
        else if (roll < 0.62) step('clearPending', [R.chance(0.9) ? ship : null]);
        else if (roll < 0.7) { g.gamephase = R.pick<Any>([1, 1, '1', 2, 3]); env.log.push(['phase', g.gamephase]); }
        else if (roll < 0.76) { g.waiting = !g.waiting; env.log.push(['waiting', g.waiting]); }
        else if (roll < 0.8) { g.turn = T + R.pick([0, 0, 1, -1]); env.log.push(['turn', g.turn]); }
        for (const m of ['pending', 'claim', 'tooltipLine', 'missionOn', 'iniativeModifier', 'entries']) step(m, [ship]);
        if (round % 10 === 9) readPass();
    }
    g.turn = T;
}

const stateOf = (fx: Fixture) => toPlain(fx.game.ships.map((s: Any) => ({ id: s.id, order: s.fighterMissionOrder, has: 'fighterMissionOrder' in s, fm: s.fighterMission })));

function shape(FM: Any) {
    return { keys: forInKeys(FM), plain: toPlain(FM) };
}

interface Result { log: unknown[]; state: unknown; shape: unknown }

function runLegacy(seed: number): Result {
    const fx = makeFixture(seed);
    const env: Env = { log: [] };
    active = env;
    const W = createLegacyWorld(['client/fighterMissions.js'], makeGlobals(fx));
    const sh = shape(W.fighterMissions);
    runSteps(W.fighterMissions, fx, seed, env);
    return { log: env.log, state: stateOf(fx), shape: sh };
}

function runTs(seed: number): Result {
    const fx = makeFixture(seed);
    const env: Env = { log: [] };
    active = env;
    const w = window as Any;
    const globals = makeGlobals(fx);
    const saved: Record<string, unknown> = {};
    for (const k of Object.keys(globals)) { saved[k] = w[k]; w[k] = (globals as Any)[k]; }
    try {
        const FM = createFighterMissions();
        const sh = shape(FM);
        runSteps(FM, fx, seed, env);
        return { log: env.log, state: stateOf(fx), shape: sh };
    } finally {
        for (const k of Object.keys(saved)) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; }
    }
}

const SEEDS = Array.from({ length: 60 }, (_, i) => 41 + i * 17);

describe('client/fighterMissions.js (window.fighterMissions)', () => {
    it('publishes the same members, in the same order, with the same names', () => {
        const legacy = runLegacy(1);
        const ts = runTs(1);
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).keys.length).toBe(41);
    });

    describe.each(SEEDS.map((s) => [`seed ${s}`, s] as const))('%s', (_label, seed) => {
        it('gives the same results, call logs and final ship state', () => {
            const legacy = runLegacy(seed);
            const ts = runTs(seed);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
            expect(ts.state).toEqual(legacy.state);
        });
    });

    it('guards: methods are called often, reach several answers, and mostly do not throw', () => {
        const all: Any[] = [];
        for (const seed of SEEDS) all.push(...runLegacy(seed).log);
        const steps = all.filter((e) => e[0] === 'step');
        const of = (m: string) => steps.filter((e) => e[1] === m);
        const oks = (m: string) => of(m).filter((e) => 'ok' in e[3]).map((e) => e[3].ok);
        const distinct = (m: string) => new Set(oks(m).map((v) => JSON.stringify(v))).size;
        const stats: Record<string, number> = {};
        expect.soft(steps.length).toBeGreaterThan(40000);
        for (const m of [...READERS, ...TURNED, 'latest', 'inZone', 'keyShipValid', 'missionText', 'adjustOffensiveBonus', 'outsideZone', 'setPending', 'clearPending']) {
            stats[m] = of(m).length;
            expect.soft(of(m).length, m).toBeGreaterThanOrEqual(300);
        }
        // Real (non-edge) calls mostly succeed.
        for (const m of ['missionOn', 'tooltipLine', 'iniativeModifier', 'claim', 'adjustOffensiveBonus', 'missionText']) {
            const real = of(m).filter((e) => e[2][0] && typeof e[2][0] === 'string' && e[2][0].startsWith('#'));
            const threw = real.filter((e) => 'threw' in e[3]).length;
            expect.soft(threw / real.length, `${m} throw rate`).toBeLessThan(0.05);
        }
        const mo = oks('missionOn');
        for (const m of ['NONE', 'CSP', 'ASA', 'SCOUT', 'DEFINT', 'BOGUS']) expect.soft(mo.filter((v: Any) => v.m === m).length, `missionOn ${m}`).toBeGreaterThanOrEqual(30);
        expect.soft(mo.filter((v: Any) => v.changing).length, 'changing').toBeGreaterThanOrEqual(100);
        expect.soft(mo.filter((v: Any) => v.m === 'CSP' && v.k).length, 'CSP with key').toBeGreaterThanOrEqual(50);
        for (const v of [-60, 0, 5]) expect.soft(oks('iniativeModifier').filter((x: Any) => x === v).length, `ini ${v}`).toBeGreaterThanOrEqual(30);
        for (const kind of ['pending', 'changing', 'active']) expect.soft(oks('tooltipLine').filter((x: Any) => x && x.kind === kind).length, `tooltip ${kind}`).toBeGreaterThanOrEqual(30);
        for (const m of ['isFreePick', 'mayPick', 'canChoose', 'isOnBoard', 'keyShipValid', 'isDefensiveIntercept']) {
            expect.soft(oks(m).filter((x: Any) => x === true).length, `${m} true`).toBeGreaterThanOrEqual(30);
            expect.soft(oks(m).filter((x: Any) => x === false).length, `${m} false`).toBeGreaterThanOrEqual(30);
        }
        expect.soft(oks('claim').filter((x: Any) => x).length, 'claim non-null').toBeGreaterThanOrEqual(30);
        expect.soft(oks('outsideZone').filter((x: Any) => x.length).length, 'outsideZone hits').toBeGreaterThanOrEqual(10);
        expect.soft(oks('covering').filter((x: Any) => x.length).length, 'covering hits').toBeGreaterThanOrEqual(20);
        expect.soft(oks('missionText').filter((x: Any) => /covering|lost|in zone|outside zone/.test(x)).length, 'missionText decorations').toBeGreaterThanOrEqual(50);
        for (const pat of ['lost', 'in zone', 'outside zone', 'covering']) expect.soft(oks('missionText').filter((x: Any) => String(x).includes(pat)).length, pat).toBeGreaterThanOrEqual(10);
        expect.soft(distinct('adjustOffensiveBonus'), 'OB values').toBeGreaterThanOrEqual(8);
        expect.soft(distinct('keyShipCandidates'), 'candidate lists').toBeGreaterThanOrEqual(30);
        expect.soft(steps.filter((e) => e[1] === 'setPending').length).toBeGreaterThan(500);
        const states = all.filter((e) => e[0] === 'step' && e[1] === 'pending').map((e) => e[3].ok);
        expect.soft(states.filter((x: Any) => x && typeof x === 'object').length, 'pending set').toBeGreaterThanOrEqual(200);
        expect.soft(all.filter((e) => e[0] === 'pos.distanceTo').length, 'distanceTo').toBeGreaterThanOrEqual(50);
        expect.soft(all.filter((e) => e[0] === 'pos.equals').length, 'equals').toBeGreaterThanOrEqual(50);
        void stats;
    });
});
