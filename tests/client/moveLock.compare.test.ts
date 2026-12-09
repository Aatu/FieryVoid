/**
 * Legacy vs TS: client/moveLock.js (window.moveLock, movement locks: the server-decided orders a unit cannot take back).
 *
 * Only moveLock.js is loaded for real; it calls itself as `moveLock.`, so each world runs its own object. Its
 * collaborators are hand-written, logging stubs over each world's own copy of the same seeded fixture: gamedata
 * (gameid, turn, gamephase, waiting, replay, thisplayer, getShip, getMyActiveShips), savedOrders (applyPlottedMoves
 * replaces this turn's player rows, refreshMovementCaches; showOverlay / hideOverlay present or not), webglScene.customEvent,
 * confirm.error (present or not), and `$`: the page's real jQuery (escape) plus a recorded $.ajax whose requests (with
 * full bodies) queue up and are answered by the driver from seeded replies: rows (valid, empty, not an array), an
 * {error} with markup in it, null, {} and a failure - sometimes after the phase, turn, waiting flag or the unit's
 * ownership changed. window.fvMoveLocks (the reload payload) is set per restore.
 *
 * A seeded driver asks (url, unit or none, label, done callback or none, while another order is out or not), answers,
 * calls onReply / apply / onStrategyActivated (gd: gamedata, null, no gameid, replay, waiting, other phase or turn;
 * strategy with or without selectActiveShip) and the pure helpers (isLockType, lockIndex, isLastRowLocked, protects with
 * numeric and string indexes, playerRows, beginsWith on near-identical lists, escape), and changes the game state
 * (including window.gamedata gone, for the lock queries only). After every step: the result or thrown error, inFlight,
 * fvMoveLocks, the queue length and every unit's rows. Compared entry by entry, with the call logs between.
 */
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const jq: Any = (window as Any).jQuery;

interface Env { log: unknown[]; stats: Record<string, number>; requests: Any[] }
let active: Env = { log: [], stats: {}, requests: [] };
const bump = (k: string) => { active.stats[k] = (active.stats[k] ?? 0) + 1; };
const logFn = (name: string, impl: (...a: Any[]) => unknown = () => undefined) =>
    ({ [name]: function (...args: Any[]) { active.log.push([name, summarise(args)]); return impl(...args); } })[name]!;

interface Spec { seed: number; overlay: boolean; confirm: boolean; rounds: number }

const TYPES = ['move', 'move', 'gravRotate', 'gravRotate', 'turnleft', 'speedchange', 'pivotright', 'slipleft'];

function makeRow(R: ReturnType<typeof createRandom>, turn: number, player = true): Any {
    const row: Any = {
        id: player ? R.pick<Any>([-1, -1, -1, -1, '-1', 7]) : R.pick([3, 4, 5]),
        turn: R.pick<Any>([turn, turn, turn, turn, turn - 1, String(turn)]),
        type: R.pick(TYPES),
        value: R.pick<Any>([0, 1, 3, '3', 6]),
        facing: R.int(0, 5), heading: R.int(0, 5), speed: R.pick<Any>([3, 4, '4'])
    };
    if (R.chance(0.9)) row.position = { q: R.int(-3, 3), r: R.pick<Any>([R.int(-3, 3), '1']) };
    if (R.chance(0.1)) row.preturn = true;
    if (R.chance(0.06)) row.forced = true;
    if (R.chance(0.15)) row.commit = R.pick([true, false]);
    return row;
}

function makeFixture(seed: number) {
    const R = createRandom(seed);
    const turn = R.int(2, 6);
    const ships: Any[] = [];
    for (let i = 0; i < R.int(3, 6); i++) {
        // Usually a deploy row of last turn first; sometimes this turn's rows only (a lock may be row 0).
        const movement: Any[] = R.chance(0.75) ? [{ id: 1, turn: turn - 1, type: 'deploy', position: { q: 0, r: 0 }, facing: 0, heading: 0, speed: 3, value: 0 }] : [];
        for (let k = 0; k < R.pick([0, 1, 2, 4, 6, 8]); k++) movement.push(makeRow(R, turn, R.chance(0.85)));
        if (R.chance(0.15)) movement.splice(R.int(0, movement.length), 0, null);
        ships.push({ id: 70 + i, name: `Unit ${i}`, userid: R.pick<Any>([1, 1, 1, 2, '1']), active: R.chance(0.8), movement });
    }
    const gamedata: Any = { id: 'gd', name: 'gamedata', gameid: 55, turn, gamephase: 2, waiting: false, replay: false, thisplayer: 1, ships };
    return { gamedata, ships, turn };
}
type Fixture = ReturnType<typeof makeFixture>;

function makeGlobals(fx: Fixture, spec: Spec, env: Env) {
    const g = fx.gamedata;
    g.getShip = logFn('gamedata.getShip', (id: Any) => g.ships.find((s: Any) => s.id == id) ?? null);
    g.getMyActiveShips = logFn('gamedata.getMyActiveShips', () => g.ships.filter((s: Any) => s.userid === g.thisplayer && s.active));
    const savedOrders: Any = {
        applyPlottedMoves: logFn('savedOrders.applyPlottedMoves', (ship: Any, rows: Any, turn: Any) => {
            ship.movement = ship.movement.filter((m: Any) => !(m && m.turn == turn && m.id == -1)).concat(JSON.parse(JSON.stringify(rows)));
        }),
        refreshMovementCaches: logFn('savedOrders.refreshMovementCaches')
    };
    if (spec.overlay) {
        savedOrders.showOverlay = logFn('savedOrders.showOverlay');
        savedOrders.hideOverlay = logFn('savedOrders.hideOverlay');
    }
    const $: Any = function $(sel: Any) { return jq(sel); };
    $.ajax = function ajax(opts: Any) {
        env.log.push(['$.ajax', summarise(opts), opts.data]);
        bump('requests');
        const req: Any = {};
        env.requests.push(req);
        const p: Any = { done(cb: Any) { req.done = cb; return p; }, fail(cb: Any) { req.fail = cb; return p; } };
        return p;
    };
    const globals: Record<string, unknown> = {
        gamedata: g, savedOrders, $,
        webglScene: { customEvent: logFn('webglScene.customEvent') }
    };
    if (spec.confirm) globals.confirm = { error: logFn('confirm.error', (_t: Any, cb: Any) => { if (typeof cb === 'function') cb(); }) };
    return globals;
}

interface World { M: Any; G: () => Any; set: (k: string, v: unknown) => void; del: (k: string) => void }

function runSteps(world: World, fx: Fixture, spec: Spec, env: Env) {
    const R = createRandom(spec.seed * 11 + 1);
    const g = fx.gamedata;
    const M = world.M;
    const snap = () => [toPlain(M.inFlight), toPlain(world.G().fvMoveLocks), env.requests.length, JSON.stringify(toPlain(g.ships.map((s: Any) => s.movement)))];
    const fix = (o: Any) => ('threw' in o ? { threw: String(o.threw).replace(/window\./g, '') } : o);
    const record = (what: unknown, f: () => unknown) => {
        const o = fix(outcome(f));
        bump('threw' in o ? 'throws' : 'ok');
        env.log.push(['step', what, o, snap()]);
        return o;
    };
    const ship = () => R.pick<Any>([...g.ships, ...g.ships, null, { id: 999, name: 'Ghost', movement: [] }]);
    const done = () => R.pick<Any>([logFn('done'), logFn('done'), undefined, 'not a function']);
    const thisTurnRows = (s: Any) => (s && Array.isArray(s.movement) ? s.movement.filter((m: Any) => m && m.turn == g.turn) : []);
    const serverRows = () => {
        const rows = Array.from({ length: R.int(0, 4) }, () => ({ ...makeRow(R, g.turn), id: -1, turn: g.turn }));
        if (R.chance(0.8)) rows.push({ id: -1, turn: g.turn, type: 'gravRotate', value: R.int(1, 6), position: { q: 1, r: 1 }, facing: 2, heading: 2, speed: 4 });
        return rows;
    };
    const reply = () => R.pick<Any>([{ rows: serverRows() }, { rows: serverRows() }, { rows: serverRows() }, { rows: [] }, { rows: 'x' },
        { error: 'Not <b>yours</b> & no' }, { error: '' }, null, {}, 'fail']);
    const respond = () => {
        const req = env.requests.shift();
        const r = reply();
        bump(`reply:${r === null ? 'null' : r === 'fail' ? 'fail' : r.error !== undefined ? 'error' : Array.isArray(r.rows) ? 'rows' : 'other'}`);
        record(['respond', summarise(r)], () => {
            if (r === 'fail') { if (req.fail) req.fail({}, 'error'); } else if (req.done) req.done(r === null ? null : JSON.parse(JSON.stringify(r)));
        });
    };
    const changeState = () => {
        const k = R.pick(['gamephase', 'gamephase', 'waiting', 'turn', 'userid', 'active', 'inFlight', 'restore']);
        record(['set', k], () => {
            if (k === 'gamephase') g.gamephase = R.pick<Any>([2, 2, '2', 1, 3, -1]);
            else if (k === 'waiting') g.waiting = R.chance(0.3);
            else if (k === 'turn') g.turn = R.pick([g.turn, g.turn, g.turn + 1]);
            else if (k === 'userid') { const s: Any = R.pick(g.ships); s.userid = R.pick<Any>([1, 2, '1']); }
            else if (k === 'active') { const s: Any = R.pick(g.ships); s.active = R.chance(0.7); }
            else if (k === 'inFlight') M.inFlight = R.pick<Any>([null, null, { shipId: '70' }]);
            else { g.gamephase = 2; g.waiting = false; g.replay = false; g.gameid = 55; }
        });
    };
    const pending = () => {
        const kind = R.pick(['locked', 'locked', 'locked', 'kept', 'other turn', 'string turn', 'empty', 'none', 'junk']);
        const ships: Any = {};
        for (const s of g.ships) {
            if (!R.chance(0.6)) continue;
            const mine = thisTurnRows(s).filter((m: Any) => m.id == -1 && !m.preturn && !m.forced);
            if (kind === 'kept') ships[s.id] = mine.slice(0, R.int(0, mine.length));
            else ships[R.chance(0.15) ? String(s.id) : s.id] = serverRows();
        }
        if (R.chance(0.2)) ships[999] = serverRows();
        if (kind === 'none') return null;
        if (kind === 'junk') return R.pick<Any>([{ turn: g.turn }, { turn: g.turn, ships: null }, {}]);
        if (kind === 'empty') return { turn: g.turn, ships: {} };
        return { turn: kind === 'other turn' ? g.turn - 1 : kind === 'string turn' ? String(g.turn) : g.turn, ships };
    };
    const gd = () => R.pick<Any>([g, g, g, g, null, { gameid: 0 }, { ...g, replay: true }, { ...g, waiting: true }, { ...g, gamephase: 3 }, { ...g, gamephase: '2', turn: String(g.turn) }]);
    const strategy = () => R.pick<Any>([undefined, {}, { selectActiveShip: logFn('strategy.selectActiveShip') }, { selectActiveShip: 5 }]);
    const nearCopy = (list: Any[]) => {
        const copy = JSON.parse(JSON.stringify(list));
        if (copy.length && R.chance(0.5)) {
            const m = R.pick(copy.filter((x: Any) => x)) as Any;
            if (m) {
                const f = R.pick(['type', 'q', 'r', 'facing', 'heading', 'speed', 'value', 'value', 'position', 'qstr', 'speedstr', 'valuestr', 'valuestr']);
                if (f === 'type') m.type = m.type === 'gravRotate' ? 'move' : 'gravRotate';
                else if (f === 'q' && m.position) m.position.q = Number(m.position.q) + 1;
                else if (f === 'r' && m.position) m.position.r = Number(m.position.r) - 1;
                else if (f === 'qstr' && m.position) m.position.q = String(m.position.q);
                else if (f === 'speedstr') m.speed = String(m.speed);
                else if (f === 'valuestr') m.value = typeof m.value === 'string' ? Number(m.value) : String(m.value);
                else if (f === 'position') delete m.position;
                else if (f === 'value') m.value = Number(m.value) + 1;
                else if (f !== 'q' && f !== 'r') m[f] = Number(m[f]) + 1;
            }
        }
        return copy;
    };

    for (let round = 0; round < spec.rounds; round++) {
        const roll = R.next();
        if (roll < 0.16) {
            const s = ship();
            if (R.chance(0.2)) M.inFlight = null;
            const url = R.pick(['gravRotate.php', 'other.php']);
            const label = R.pick(['ROTATING...', 'X']);
            bump(M.inFlight ? 'ask while out' : 'ask');
            record(['ask', url, s && s.id, label], () => M.ask(url, s, label, done()));
        } else if (roll < 0.3) {
            if (env.requests.length) respond(); else changeState();
        } else if (roll < 0.4) changeState();
        else if (roll < 0.5) {
            world.set('fvMoveLocks', pending());
            const before = toPlain(world.G().fvMoveLocks);
            bump('restore');
            const rowsBefore = JSON.stringify(toPlain(g.ships.map((x: Any) => x.movement)));
            const n = env.log.length;
            record(['onStrategyActivated', summarise(before)], () => M.onStrategyActivated(gd(), strategy()));
            const applied = env.log.slice(n).filter((e: Any) => e[0] === 'savedOrders.applyPlottedMoves').length;
            if (applied) bump('restore applied');
            if (applied && rowsBefore !== JSON.stringify(toPlain(g.ships.map((x: Any) => x.movement)))) bump('restore changed rows');
            if (!applied && before && (before as Any).ships && Object.keys((before as Any).ships).length && (before as Any).turn == g.turn) bump('restore skipped');
        } else if (roll < 0.56) {
            const s = R.pick(g.ships) as Any;
            const id = R.pick<Any>([s.id, String(s.id), 999]);
            const r = reply();
            record(['onReply', id, summarise(r)], () => M.onReply(id, r === 'fail' ? {} : (r === null ? {} : r), done()));
        } else if (roll < 0.6) {
            const s = R.pick(g.ships) as Any;
            record(['apply', s.id], () => M.apply(s, serverRows().concat(R.chance(0.3) ? [makeRow(R, g.turn)] : []), R.pick<Any>([g.turn, String(g.turn)])));
        } else if (roll < 0.63) {
            // Without gamedata the lock queries answer "no lock" (the others are never called without it).
            const saved = world.G().gamedata;
            world.del('gamedata');
            const s = R.pick(g.ships) as Any;
            record(['no gamedata'], () => [M.lockIndex(s), M.isLastRowLocked(s), M.protects(s, 0)]);
            world.set('gamedata', saved);
        } else {
            const name = R.pick(['isLockType', 'lockIndex', 'lockIndex', 'isLastRowLocked', 'isLastRowLocked', 'protects', 'protects', 'protects', 'playerRows', 'beginsWith', 'beginsWith', 'beginsWith', 'escape']);
            const s = ship();
            const rows = thisTurnRows(s);
            const args: Record<string, () => unknown[]> = {
                isLockType: () => [R.pick<Any>(['gravRotate', 'gravrotate', 'move', null, undefined, ['gravRotate'], { toString: () => 'gravRotate' }])],
                lockIndex: () => [s],
                isLastRowLocked: () => [R.pick<Any>([s, s, s, { movement: [] }, { movement: null }])],
                protects: () => {
                    const lock = M.lockIndex(s);
                    return [s, R.pick<Any>([lock, lock - 1, lock + 1, String(lock), String(lock + 1), 0, -1, 'x', null, undefined])];
                },
                playerRows: () => [R.pick<Any>([s && s.movement, s && s.movement, 'x', null, [null, { turn: g.turn, id: -1 }]]), R.pick<Any>([g.turn, String(g.turn), g.turn - 1])],
                beginsWith: () => {
                    const list = R.pick<Any>([rows, rows, M.playerRows(s && s.movement, g.turn)]);
                    const prefix = nearCopy(list.slice(0, R.int(0, list.length + 1)));
                    return R.chance(0.15) ? R.pick<Any>([[null, prefix], [list, 'x'], [list.slice(0, 1), prefix.concat(prefix)]]) : [R.chance(0.15) ? nearCopy(list) : list, prefix];
                },
                escape: () => [R.pick<Any>(['<b>x</b> & "y"', 5, null, undefined, ''])]
            };
            const a = args[name]!();
            bump(`call:${name}`);
            const o = record(['call', name, summarise(a)], () => M[name](...a));
            if ('ok' in o) bump(`${name}:${JSON.stringify(o.ok)}`.slice(0, 40));
        }
    }
    while (env.requests.length) respond();
}

const GLOBAL_KEYS = ['moveLock', 'gamedata', 'savedOrders', 'webglScene', 'confirm', '$', 'fvMoveLocks'];

interface Result { log: unknown[]; stats: Record<string, number>; shape: unknown }

function runLegacy(spec: Spec): Result {
    const env: Env = { log: [], stats: {}, requests: [] };
    active = env;
    const fx = makeFixture(spec.seed);
    const W = createLegacyWorld(['client/moveLock.js'], { ...makeGlobals(fx, spec, env), jQuery: jq });
    const shape = { keys: forInKeys(W.moveLock), plain: toPlain(W.moveLock) };
    runSteps({ M: W.moveLock, G: () => W, set: (k, v) => { W[k] = v; }, del: (k) => { delete W[k]; } }, fx, spec, env);
    return { log: env.log, stats: env.stats, shape };
}

function runTs(spec: Spec): Result {
    const env: Env = { log: [], stats: {}, requests: [] };
    active = env;
    const fx = makeFixture(spec.seed);
    const w = window as Any;
    const saved = new Map<string, PropertyDescriptor | undefined>();
    for (const k of GLOBAL_KEYS) saved.set(k, Object.getOwnPropertyDescriptor(w, k));
    const set = (k: string, v: unknown) => { Object.defineProperty(w, k, { value: v, configurable: true, writable: true, enumerable: true }); };
    try {
        const globals = makeGlobals(fx, spec, env);
        for (const k of GLOBAL_KEYS) { if (k in globals) set(k, globals[k]); else delete w[k]; }
        loadPortedFiles(['client/moveLock.js'], window);
        const shape = { keys: forInKeys(w.moveLock), plain: toPlain(w.moveLock) };
        runSteps({ M: w.moveLock, G: () => w, set, del: (k) => { delete w[k]; } }, fx, spec, env);
        return { log: env.log, stats: env.stats, shape };
    } finally {
        for (const k of GLOBAL_KEYS) {
            const d = saved.get(k);
            if (d) Object.defineProperty(w, k, d); else delete w[k];
        }
    }
}

const SPECS: Spec[] = Array.from({ length: Number(process.env.ML_N || 40) }, (_, i) => ({
    seed: 7301 + i * 41, overlay: i % 4 !== 3, confirm: i % 5 !== 4, rounds: 300
}));

describe('client/moveLock.js (window.moveLock)', () => {
    it('publishes the same members, in the same order, with the same names', () => {
        const legacy = runLegacy({ ...SPECS[0]!, rounds: 0 });
        const ts = runTs({ ...SPECS[0]!, rounds: 0 });
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).keys.length).toBe(13);
    });

    describe.each(SPECS.map((s) => [`seed ${s.seed} (overlay ${s.overlay}, confirm ${s.confirm})`, s] as const))('%s', (_label, spec) => {
        it('gives the same results, requests, call logs, inFlight and rows', () => {
            const legacy = runLegacy(spec);
            const ts = runTs(spec);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
            expect(ts.log.length).toBe(legacy.log.length);
        });
    });

    it('guards: orders asked and answered every way, locks restored and kept, both answers of every query, few throws', () => {
        const total: Record<string, number> = {};
        const all: Any[] = [];
        for (const spec of SPECS.slice(0, 20)) {
            const r = runLegacy(spec);
            for (const [k, v] of Object.entries(r.stats)) total[k] = (total[k] ?? 0) + v;
            all.push(...r.log);
        }
        const counts: Record<string, number> = {};
        const soft = (name: string, n: number, min: number) => { counts[name] = n; expect.soft(n, name).toBeGreaterThanOrEqual(min); };
        const count = (name: string) => all.filter((e) => e[0] === name).length;
        soft('requests', total.requests ?? 0, 100);
        soft('ask while out', total['ask while out'] ?? 0, 20);
        for (const r of ['rows', 'error', 'null', 'fail', 'other']) soft(`reply:${r}`, total[`reply:${r}`] ?? 0, 10);
        soft('applyPlottedMoves', count('savedOrders.applyPlottedMoves'), 100);
        soft('ShipMovementChanged', count('webglScene.customEvent'), 100);
        soft('done', count('done'), 30);
        soft('confirm.error', count('confirm.error'), 30);
        soft('showOverlay', count('savedOrders.showOverlay'), 30);
        soft('selectActiveShip', count('strategy.selectActiveShip'), 10);
        const restores = all.filter((e) => e[0] === 'step' && e[1][0] === 'onStrategyActivated');
        soft('restores', restores.length, 200);
        soft('restore applied', total['restore applied'] ?? 0, 40);
        soft('restore changed rows', total['restore changed rows'] ?? 0, 30);
        soft('restore skipped', total['restore skipped'] ?? 0, 40);
        for (const k of ['lockIndex', 'isLastRowLocked', 'protects', 'beginsWith', 'isLockType']) {
            const answers = Object.keys(total).filter((x) => x.startsWith(`${k}:`));
            soft(`${k} answers`, answers.length, 2);
        }
        soft('lockIndex >= 0', Object.entries(total).filter(([x]) => /^lockIndex:\d/.test(x)).reduce((a, [, v]) => a + v, 0), 20);
        soft('isLastRowLocked true', total['isLastRowLocked:true'] ?? 0, 10);
        soft('protects true', total['protects:true'] ?? 0, 20);
        soft('protects false', total['protects:false'] ?? 0, 20);
        soft('beginsWith true', total['beginsWith:true'] ?? 0, 20);
        soft('beginsWith false', total['beginsWith:false'] ?? 0, 20);
        const steps = all.filter((e) => e[0] === 'step');
        const throws = steps.filter((e) => 'threw' in e[2]);
        expect.soft(throws.length / steps.length, 'throw rate').toBeLessThan(0.1);
        const why: Record<string, number> = {};
        for (const e of throws) { const k = `${e[1][0]} ${e[1][1]}: ${e[2].threw}`.slice(0, 90); why[k] = (why[k] ?? 0) + 1; }
        console.log(JSON.stringify(counts), throws.length, steps.length, JSON.stringify(why));
    });
});
