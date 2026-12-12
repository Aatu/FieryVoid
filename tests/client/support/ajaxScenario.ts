/**
 * Shared harness for the client/ajaxInterface.js comparison tests (ajaxInterface.payloads / .polling).
 *
 * Each world (legacy sandbox, TS port on the test window) runs the same seeded step sequence against its own copy
 * of the same seeded fixture. Everything the file reaches outside itself is faked identically per world:
 *   - $.ajax: logs every request (url, type, options, the JSON body parsed, ships string parsed again) and keeps it
 *     pending; a later step answers one with a seeded reply (success with data and an xhr status, or an error with
 *     status / textStatus, e.g. 507 / 503 / 0 / abort), calling the request's success|error then complete.
 *     $.Deferred and $(...) are the page's real jQuery.
 *   - setTimeout / clearTimeout / Date.now / Math.random: a fake clock (timers fire on 'advance' steps, in due order)
 *     and a seeded random stream per world.
 *   - localStorage / sessionStorage: fake storages (the session one can throw QuotaExceededError).
 *   - console.log/warn/error/dir: logged.
 *   - document.hidden: per world; the visibilitychange listener the file registers while loading is captured and
 *     fired by a step. location is jsdom's (each test file picks its URL: localhost or not).
 *   - collaborators: gamedata is the fixture with logging methods; shipManager, confirm, battleDamage, officers,
 *     fighterMissions, systemEnhancements, lobbyEnhancements, playerManager are recorders answering from the
 *     world's own fixture; fvChatPoll / factionVersions are optional plain stubs.
 * The log holds every call, request, timer and storage write, plus after each step its outcome (thrown errors
 * included) and a snapshot: the object's data fields, pending timers and requests, storages, the overlay, and,
 * after payload-building steps, the full fixture (construcGamedata splices old orders out of it).
 */
import { vi } from 'vitest';
import { loadPortedFiles } from '../../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery, runInWorld } from './legacyWorld';
import { outcome, toPlain } from './plain';
import { createRecorder, summarise } from './recorder';
import { createRandom } from './random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;

loadJQuery();
const jq: Any = (window as Any).jQuery;
const realSetTimeout = globalThis.setTimeout;

// ---------- fakes ----------
class FakeStorage {
    data = new Map<string, string>();
    quota: number | null = null;
    constructor(private env: Env, private label: string) {}
    get length() { return this.data.size; }
    key(i: number) { return [...this.data.keys()][i] ?? null; }
    getItem(k: string) { return this.data.has(k) ? this.data.get(k)! : null; }
    setItem(k: string, v: unknown) {
        const s = String(v);
        let used = s.length;
        for (const [key, val] of this.data) if (key !== k) used += val.length;
        if (this.quota !== null && used > this.quota) {
            this.env.log.push([this.label + '.quota', k]);
            throw Object.assign(new Error('quota exceeded'), { name: 'QuotaExceededError' });
        }
        this.env.log.push([this.label + '.set', k, s.length > 60 ? s.length : s]);
        this.data.set(k, s);
    }
    removeItem(k: string) { this.env.log.push([this.label + '.remove', k]); this.data.delete(k); }
}

export interface Env {
    log: unknown[];
    requests: Any[];
    timers: Map<number, { at: number; cb: Any; delay: number }>;
    nextTimer: number;
    now: number;
    rand: Rand;
    local: FakeStorage;
    session: FakeStorage;
    hidden: boolean;
    listeners: Array<[string, Any]>;
    ajaxCount: number;
}

let active: Env | null = null;
Object.defineProperty(document, 'hidden', { get: () => (active ? active.hidden : false), configurable: true });

function newEnv(seed: number): Env {
    const env: Any = { log: [], requests: [], timers: new Map(), nextTimer: 1, now: 1_700_000_000_000, rand: createRandom(seed * 7 + 3), hidden: false, listeners: [], ajaxCount: 0 };
    env.local = new FakeStorage(env, 'local');
    env.session = new FakeStorage(env, 'session');
    return env;
}

const norm = (s: unknown) => String(s).replace(/window\./g, '');
const fixOutcome = (o: Any) => ('threw' in o ? { threw: norm(o.threw) } : o);

function parseBody(data: unknown): unknown {
    if (typeof data !== 'string') return toPlain(data);
    try {
        const body = JSON.parse(data);
        if (body && typeof body.ships === 'string') {
            try { body.ships = { parsed: JSON.parse(body.ships) }; } catch { /* keep the string */ }
        }
        return body;
    } catch { return { unparsable: data }; }
}

function makeFakes(env: Env) {
    const fake$: Any = function (sel: Any, ctx?: Any) { return jq(sel, ctx); };
    fake$.Deferred = jq.Deferred;
    fake$.extend = jq.extend;
    fake$.ajax = (opts: Any) => {
        env.ajaxCount++;
        const id = env.ajaxCount;
        const shown: Any = {};
        for (const k of Object.keys(opts)) shown[k] = k === 'data' ? parseBody(opts.data) : summarise(opts[k]);
        if (shown.data && typeof shown.data === 'object' && 'time' in shown.data) shown.data.time = ['time', (opts.data.time as number) - env.now];
        env.log.push(['ajax', id, shown]);
        env.requests.push({ id, opts });
        return { fakeXhr: id };
    };
    const setTimeoutFake = (cb: Any, delay: Any) => {
        const id = env.nextTimer++;
        env.timers.set(id, { at: env.now + Number(delay || 0), cb, delay });
        env.log.push(['setTimeout', id, delay, typeof cb === 'function' ? cb.name : typeof cb]);
        return id;
    };
    const clearTimeoutFake = (id: Any) => { env.log.push(['clearTimeout', id]); env.timers.delete(id); };
    const consoleFake: Any = {};
    for (const m of ['log', 'warn', 'error', 'dir', 'info']) consoleFake[m] = (...args: Any[]) => { env.log.push(['console.' + m, summarise(args.map((a) => (typeof a === 'string' ? norm(a) : a)))]); };
    return { fake$, setTimeoutFake, clearTimeoutFake, consoleFake };
}

// ---------- fixture ----------
export interface Toggles {
    officers: boolean; fighterMissions: boolean; battleDamage: boolean; systemEnhancements: boolean; lobbyEnhancements: boolean;
    playerManager: boolean; cpuSlot: boolean; chat: 0 | 1 | 2; factionVersions: boolean;
}

const CLASSES = ['Hyperion', 'Omega', 'Sentri', 'Thunderbolt', 'MineA', 'MineB', 'Tethys'];

export function makeFixture(seed: number) {
    const R = createRandom(seed);
    const broken = seed % 4 === 0;  // some seeds carry malformed ships (missing arrays): those steps throw, and submitGamedata stays stuck
    const whole = () => !broken || R.chance(0.9);
    const turn = R.int(2, 6);
    let sysId = 1;
    const log: unknown[] = [];
    const logged = (name: string, impl: (...a: Any[]) => unknown) =>
        ({ [name]: function (this: Any, ...args: Any[]) { (active as Env).log.push([name, summarise(args)]); return impl.apply(this, args); } })[name]!;
    const someTurn = () => R.pick<Any>([turn, turn, turn, turn - 1, turn - 2, String(turn), turn + 1, String(turn - 1)]);
    const orders = (n: number[], extra: () => object = () => ({})) => Array.from({ length: R.pick(n) }, () => ({ turn: someTurn(), targetid: R.int(1, 9), ...extra() }));
    const missiles = (): Any => R.pick<Any>([null, undefined, undefined,
        { 1: { amount: R.int(0, 4), cost: R.pick([2, 5, 7.5]) }, 3: { amount: R.int(0, 2), cost: 8 } },
        [{ amount: R.int(1, 3), cost: 4 }, { amount: 2, cost: R.pick([1, 3]) }]]);
    const notes = function (this: Any) { (active as Env).log.push(['doIndividualNotesTransfer', this.id]); this.individualNotesTransfer = [this.id, (this.fireOrders || []).length]; };
    const makeSystem = (gate: boolean): Any => {
        const s: Any = { id: sysId++, name: gate ? R.pick(['jumpEngine', 'jumpEngine', 'reactor']) : R.pick(['laser', 'reactor', 'missileRack', 'jumpEngine', 'dockingCollar']) };
        s.power = whole() ? orders([0, 1, 2, 3], () => ({ type: R.pick([1, 2]) })) : undefined;
        s.fireOrders = whole() ? orders([0, 1, 2, 3], () => ({ firingMode: R.pick<Any>([1, 2, 4, 5, 7, 0, '3', 'x', null]) })) : undefined;
        if (gate && R.chance(0.6)) s.fireOrders = R.pick<Any>([null, 'abc', [null, { turn, firingMode: 2 }], [{ turn, firingMode: R.pick<Any>([1, 4, "3", 5, 0]) }, { turn: String(turn), firingMode: 2 }], [{ turn, firingMode: 1 }], [{ turn, firingMode: 4 }, { turn, firingMode: 5 }], [{ turn: turn - 1, firingMode: 1 }]]);
        const m = missiles();
        if (m !== undefined) s.missileArray = m;
        if (R.chance(0.5)) s.individualNotesTransfer = R.pick<Any>([[], ['old'], null]);
        s.doIndividualNotesTransfer = notes;
        if (R.chance(0.2)) s.lcvDocked = { shipId: R.pick<Any>([String(600 + R.int(0, 6)), 600 + R.int(0, 6), null]) };
        if (R.chance(0.1)) { s.isDockingBay = true; s.shipsDocked = R.pick<Any>([[{ shipId: String(600 + R.int(0, 6)) }], [], null]); }
        return s;
    };
    const n = R.int(4, 9);
    const ships: Any[] = [];
    for (let i = 0; i < n; i++) {
        const flight = R.chance(0.3);
        const gate = !flight && R.chance(0.3);
        const mine = !flight && !gate && R.chance(0.4);
        const ship: Any = {
            id: R.pick<Any>([600 + i, 600 + i, 600 + i, String(600 + i), -(600 + i)]), name: `Unit ${i}`, phpclass: mine ? R.pick(['MineA', 'MineA', 'MineB']) : R.pick(CLASSES),
            userid: gate ? R.pick<Any>([2, 2, 2, 1]) : R.pick<Any>([1, 1, 1, 1, 2, '1']), team: R.pick([1, 2]), slot: R.pick([1, 2, 3]),
            pointCost: R.pick([50, 100, 375, 12.5]), pointCostEnh: R.pick([0, 5, 2.5]), pointCostEnh2: R.pick([0, 10, 0.5]),
            shipSizeClass: R.pick([-1, 0, 1, 3, 5]), flight, mine, fxGate: gate
        };
        if (R.chance(0.3)) ship.bulkBuy = R.pick<Any>([1, 3, '2', 'x']);
        if (mine) { ship.mineType = R.pick(['A', 'B', 'A']); ship.spawned = R.pick([-1, -1, -1, 3]); ship.userid = R.pick<Any>([1, 1, 1, 2]); if (ship.removed) delete ship.removed; }
        if (R.chance(0.25)) ship.removed = true;
        if (R.chance(0.1)) ship.jumpedWithCarrier = true;
        if (R.chance(0.15)) ship.reinforcement = R.pick<Any>([true, 1, 0]);
        if (flight) ship.flightSize = R.int(1, 6);
        ship.attached = whole() ? R.pick<Any>([{}, {}, {}, { 1: 1 }]) : undefined;
        if (R.chance(0.2)) ship.detached = R.pick([true, false]);
        ship.movement = whole() ? orders([0, 1, 2, 4], () => ({ type: R.pick(['move', 'turnleft', 'speedchange']) })) : undefined;
        ship.EW = whole() ? orders([0, 1, 2, 3], () => ({ type: R.pick(['DEW', 'OEW']), amount: R.int(0, 3) })) : undefined;
        if (R.chance(0.4)) ship.enhancementOptions = [[R.pick(['IPSH', 'ELT_MAR']), 1]];
        if (R.chance(0.3)) ship.preBattleDamage = R.pick<Any>([{}, { s: { 1: 2 } }, null]);
        if (R.chance(0.3)) ship.systemEnhancements = [{ sys: 1, e: 'X' }];
        if (R.chance(0.25)) { ship.arrivalVia = R.pick([601, 0, "gate"]); ship.arrivalSpeed = R.pick([0, 5]); ship.arrivalHangar = R.pick<Any>([null, 3, 0]); }
        else for (const k of ['arrivalVia', 'arrivalSpeed', 'arrivalHangar']) if (R.chance(0.35)) ship[k] = R.pick<Any>([null, undefined, 0, 4, 'gate']);
        if (flight) {
            ship.systems = Array.from({ length: R.int(1, 3) }, () => {
                const f: Any = { id: sysId++, name: 'fighter', systems: Array.from({ length: R.int(0, 2) }, () => makeSystem(false)) };
                if (R.chance(0.5)) f.individualNotesTransfer = ['f'];
                f.doIndividualNotesTransfer = notes;
                return f;
            });
        } else {
            ship.systems = Array.from({ length: R.int(1, 5) }, () => makeSystem(gate));
        }
        // collaborator answers
        ship.fxTerrain = R.chance(0.08); ship.fxShuttle = R.chance(0.2); ship.fxDead = R.chance(mine ? 0.05 : 0.15); ship.fxDestroyed = R.pick<Any>([0, 1, undefined, true]);
        ship.fxJumpOut = R.chance(0.3); ship.fxSurv = R.int(0, 6); ship.fxEnh = R.pick([0, 0, 1, 2]); ship.fxProw = R.pick([0, 0, 1]);
        ship.fxTransfers = R.pick<Any>([[], [], [{ o: 1 }]]); ship.fxAnalyst = R.pick<Any>([null, { t: 3 }]); ship.fxShunt = R.pick<Any>([null, 0, { a: 1 }]);
        ship.fxMission = R.pick<Any>([null, '', 'strike']); ship.fxSummary = R.pick<Any>([{}, { s: 1 }, { mne: { 1: { d: R.int(0, 3) } } }, { mne: { 1: {} } }, null]);
        ships.push(ship);
    }
    // a saveable minefield: two or three live mines of one class, so the regrouping (bulkBuy = members) shows up
    if (R.chance(0.6)) {
        const count = R.pick([2, 2, 3]);
        for (let k = 0; k < count; k++) {
            ships.push({ id: 700 + k, name: 'Mine ' + k, phpclass: 'MineA', userid: 1, team: 1, slot: 1, pointCost: 30, pointCostEnh: 0.5, pointCostEnh2: 0, shipSizeClass: 0, flight: false, mine: true,
                mineType: 'A', spawned: -1, fxGate: false, attached: {}, movement: [], EW: [], systems: [], fxSummary: { mne: { 1: { d: k } } }, fxDead: false, fxEnh: 0, fxProw: 0,
                fxTransfers: [], fxAnalyst: null, fxShunt: null, fxMission: null, reinforcement: R.chance(0.2) });
        }
    }
    const gamedata: Any = {
        id: undefined, gameid: R.pick([77, 77, 77, 0]), turn, gamephase: R.pick<Any>([1, 1, 2, 3, 4, -2, -2, '1']), activeship: R.pick([null, 601]),
        thisplayer: 1, selectedSlot: R.pick<Any>([null, 1, 2, 2, undefined]), status: R.pick(['ACTIVE', 'LOBBY']), waiting: R.pick<Any>([true, true, false, undefined]),
        lastUpdateTimestamp: R.pick<Any>([0, undefined, 1699999999]), animating: R.chance(0.2),
        rules: R.pick<Any>([undefined, {}, { fleetTest: 1 }, { fleetTest: '1' }]),
        slots: R.pick<Any>([{}, { 1: { playerid: 1, lastphase: '-3' } }, { 1: { playerid: '1', lastphase: '-2' }, 2: { playerid: null, lastphase: '-3' } }, { 2: { playerid: 2, lastphase: '-3' }, 1: { playerid: 1, lastphase: -3 } }]),
        ships
    };
    delete gamedata.id;
    gamedata.isTerrain = logged('gamedata.isTerrain', (size: Any, userid: Any) => ships.some((s) => s.shipSizeClass === size && s.userid === userid && s.fxTerrain));
    gamedata.isDefaultShuttleEntry = logged('gamedata.isDefaultShuttleEntry', (s: Any) => s.fxShuttle);
    gamedata.isJumpGate = logged('gamedata.isJumpGate', (s: Any) => s.fxGate);
    gamedata.isMyShip = logged('gamedata.isMyShip', (s: Any) => s.userid === 1);
    gamedata.goToWaiting = logged('gamedata.goToWaiting', () => undefined);
    gamedata.parseServerData = logged('gamedata.parseServerData', () => undefined);
    const toggles: Toggles = {
        officers: R.chance(0.6), fighterMissions: R.chance(0.6), battleDamage: R.chance(0.6), systemEnhancements: R.chance(0.6), lobbyEnhancements: R.chance(0.5),
        playerManager: R.chance(0.6), cpuSlot: R.chance(0.6), chat: R.pick([0, 1, 2]), factionVersions: R.chance(0.6)
    };
    if (toggles.cpuSlot) gamedata.isCpuSlot = logged('gamedata.isCpuSlot', (slot: Any) => !!slot && slot.id == 2);
    void log;
    return { gamedata, toggles };
}
type Fixture = ReturnType<typeof makeFixture>;

function collaborators(fx: Fixture, env: Env): Record<string, unknown> {
    const t = fx.toggles;
    const answers: Record<string, unknown> = {
        'shipManager.isDestroyedByDamage()': (s: Any) => s.fxDead,
        'shipManager.movement.hasCommittedJumpOut()': (c: Any) => c.fxJumpOut,
        'shipManager.isDestroyed()': (c: Any) => c.fxDestroyed,
        'battleDamage.survivingFlightSize()': (s: Any) => s.fxSurv,
        'battleDamage.isEmpty()': (p: Any) => !p || Object.keys(p).length === 0,
        'battleDamage.summariseShip()': (s: Any) => s.fxSummary,
        'systemEnhancements.count()': (s: Any) => s.fxEnh,
        'lobbyEnhancements.ordnanceCraft()': (size: Any, prow: Any) => size - prow,
        'lobbyEnhancements.prowCount()': (s: Any) => s.fxProw,
        'officers.transferClaims()': (s: Any) => s.fxTransfers,
        'officers.analystClaim()': (s: Any) => s.fxAnalyst,
        'officers.shuntClaim()': (s: Any) => s.fxShunt,
        'fighterMissions.claim()': (s: Any) => s.fxMission,
        'playerManager.getSlotById()': (id: Any) => (id === null || id === undefined ? null : { id })
    };
    const rec = createRecorder(env.log, answers);
    const g: Record<string, unknown> = { gamedata: fx.gamedata, shipManager: rec('shipManager'), confirm: rec('confirm') };
    for (const k of ['officers', 'fighterMissions', 'battleDamage', 'systemEnhancements', 'lobbyEnhancements', 'playerManager'] as const) if (t[k]) g[k] = rec(k);
    if (t.chat === 1) g.fvChatPoll = { observe: function observe(ids: Any) { env.log.push(['fvChatPoll.observe', summarise(ids)]); } };
    if (t.chat === 2) g.fvChatPoll = { observe: 'not a function' };
    if (t.factionVersions) g.factionVersions = { EA: 1700000123, Narn: 'a b&c' };
    return g;
}
const OPTIONAL = ['officers', 'fighterMissions', 'battleDamage', 'systemEnhancements', 'lobbyEnhancements', 'playerManager', 'fvChatPoll', 'factionVersions'];

// ---------- worlds ----------
export interface World { S: Any; G: Any; env: Env; fx: Fixture; teardown: () => void }

function captureListeners(env: Env) {
    (document as Any).addEventListener = function (type: string, fn: Any) { env.log.push(['addEventListener', type, typeof fn]); env.listeners.push([type, fn]); };
    return () => { delete (document as Any).addEventListener; };
}

function legacyWorld(seed: number): World {
    const env = newEnv(seed);
    active = env;
    const fx = makeFixture(seed);
    const f = makeFakes(env);
    const globals = {
        ...collaborators(fx, env), $: f.fake$, jQuery: f.fake$, document, location: window.location,
        localStorage: env.local, sessionStorage: env.session, setTimeout: f.setTimeoutFake, clearTimeout: f.clearTimeoutFake,
        console: f.consoleFake, __now: () => env.now, __rand: () => env.rand.next()
    };
    const release = captureListeners(env);
    let G: Any;
    try { G = createLegacyWorld(['client/ajaxInterface.js'], globals); } finally { release(); }
    runInWorld(G, 'Date.now = function () { return __now(); }; Math.random = function () { return __rand(); };');
    return { S: G.ajaxInterface, G, env, fx, teardown: () => { active = null; } };
}

function tsWorld(seed: number): World {
    const env = newEnv(seed);
    active = env;
    const fx = makeFixture(seed);
    const f = makeFakes(env);
    const W: Any = window;
    const saved = { $: W.$, jQuery: W.jQuery, confirm: W.confirm };
    vi.stubGlobal('localStorage', env.local);
    vi.stubGlobal('sessionStorage', env.session);
    vi.stubGlobal('setTimeout', f.setTimeoutFake);
    vi.stubGlobal('clearTimeout', f.clearTimeoutFake);
    vi.spyOn(Date, 'now').mockImplementation(() => env.now);
    vi.spyOn(Math, 'random').mockImplementation(() => env.rand.next());
    for (const m of ['log', 'warn', 'error', 'dir', 'info'] as const) vi.spyOn(console, m).mockImplementation(f.consoleFake[m]);
    const collab = collaborators(fx, env);
    for (const k of OPTIONAL) delete W[k];
    Object.assign(W, collab);
    W.$ = f.fake$;
    W.jQuery = f.fake$;
    const release = captureListeners(env);
    try { loadPortedFiles(['client/ajaxInterface.js'], W); } finally { release(); }
    const teardown = () => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
        for (const k of [...Object.keys(collab), 'ajaxInterface']) delete W[k];
        W.$ = saved.$; W.jQuery = saved.jQuery; W.confirm = saved.confirm;
        active = null;
    };
    return { S: W.ajaxInterface, G: W, env, fx, teardown };
}

// ---------- steps ----------
export type Mode = 'payloads' | 'polling';

const flush = async () => { for (let i = 0; i < 2; i++) await new Promise((r) => realSetTimeout(r, 0)); };

const REPLIES_OK: Any[] = [{}, { error: 'Server <b>refused</b>' }, { fleets: [{ id: 1 }] }, { fleets: null }, { ships: [{ id: 1 }] }, { success: true, systems: [1] },
    { chatIds: [4, 5] }, { chatIds: [6], error: 'Omitting required data' }, { error: 'Omitting required data' }, { id: 3 }, 0, ''];
const REPLIES_ERR: Any[] = [[500, 'error', 'Internal Server Error'], [507, 'error', 'Insufficient Storage'], [503, 'error', ''], [0, 'error', ''], [0, 'abort', ''],
    [0, 'timeout', ''], [400, 'error', 'Bad Request'], [404, 'parsererror', null], [507, '', 'x']];
const ADVANCE = [0, 1, 299, 300, 301, 400, 499, 500, 800, 1600, 2999, 3000, 4000, 6000, 8000, 20000, 29999, 30001, 60000, 1800000];

export async function runWorld(world: World, seed: number, mode: Mode, rounds: number) {
    const { S, G, env, fx } = world;
    const R = createRandom(seed * 31 + (mode === 'payloads' ? 1 : 2));
    const g = fx.gamedata;
    const fields = () => toPlain(Object.fromEntries(Object.keys(S).filter((k) => typeof S[k] !== 'function' && k !== 'requestQueue').map((k) => [k, S[k]])));
    const overlay = () => { const o = document.getElementById('global-blocking-overlay'); return o ? o.style.display : 'absent'; };
    const snap = (ships: boolean) => [fields(), [...env.timers.entries()].map(([id, t]) => [id, t.at - env.now]), env.requests.map((r) => r.id),
        [...env.local.data], [...env.session.data.keys()], overlay(), ships ? JSON.stringify(toPlain(g.ships)) : null];
    const record = (what: unknown, out: Any, ships = false) => env.log.push(['step', what, fixOutcome(out), snap(ships)]);
    const cb = (name: string) => ({ [name]: function (...args: Any[]) { env.log.push(['cb.' + name, summarise(args)]); } })[name]!;
    const ship = () => (R.chance(0.08) ? R.pick<Any>([null, undefined]) : R.pick(g.ships));
    const subset = () => g.ships.filter(() => R.chance(0.5));
    const opts = () => R.pick<Any>([undefined, {}, { includeTransient: true }, { includeDamage: 0, includeCriticals: 'y' }, { includeDamage: true }]);
    const call = async (name: string, args: unknown[], ships = false) => {
        record([name, summarise(args)], outcome(() => {
            const r = S[name](...args);
            return r && typeof r.done === 'function' ? 'deferred' : r;
        }), ships);
        await flush();
    };

    const respond = async (late: boolean) => {
        if (!env.requests.length) return;
        const idx = R.chance(0.7) ? 0 : R.int(0, env.requests.length - 1);
        const req = env.requests.splice(idx, 1)[0];
        const o = req.opts;
        if (R.chance(0.6)) {
            let data = R.pick(REPLIES_OK);
            if (late && R.chance(0.15)) data = null;
            const status = R.pick([200, 200, 200, 200, 201, 500]);
            const xhr = { status, responseText: 'rt' };
            record(['respond', req.id, 'success', data, status], outcome(() => { if (o.success) o.success(data === null ? null : JSON.parse(JSON.stringify(data)), 'success', xhr); }));
            record(['complete', req.id], outcome(() => { if (o.complete) o.complete(xhr, 'success'); }));
        } else {
            const [status, text, thrown] = R.pick(REPLIES_ERR);
            const xhr = late && R.chance(0.1) ? null : { status, responseText: 'err' };
            record(['respond', req.id, 'error', status, text, thrown, xhr === null], outcome(() => { if (o.error) o.error(xhr, text, thrown); }));
            record(['complete', req.id], outcome(() => { if (o.complete) o.complete(xhr, text); }));
        }
        await flush();
    };

    const advance = async () => {
        const ms = R.pick(ADVANCE);
        const until = env.now + ms;
        const fired: number[] = [];
        for (;;) {
            const due = [...env.timers.entries()].filter(([, t]) => t.at <= until).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0];
            if (!due || fired.length > 50) break;
            env.timers.delete(due[0]);
            env.now = Math.max(env.now, due[1].at);
            fired.push(due[0]);
            const out = outcome(() => due[1].cb());
            if ('threw' in out) env.log.push(['timer threw', fixOutcome(out)]);
            await flush();
        }
        env.now = until;
        record(['advance', ms, fired], { ok: null });
    };

    const setField = () => {
        const k = R.pick(["gamephase", "gamephase", "gamephase", "turn", "submiting", "submiting", "submiting", 'selectedSlot', 'waiting', 'waiting', 'hidden', 'gameid', 'pollcount', '_lastPollTime',
            'storage', 'quota', 'quota', 'rules', 'animating', 'submitingGames', 'thisplayer', 'pollActive', 'poll']);
        let v: Any;
        if (k === 'gamephase') g.gamephase = v = R.pick<Any>([1, 1, 2, 3, 4, -2, -2, '1', '-2']);
        else if (k === 'turn') g.turn = v = R.pick([g.turn, g.turn + 1, g.turn - 1]);
        else if (k === 'submiting' || k === 'submitingGames' || k === 'pollActive') S[k] = v = R.chance(0.4);
        else if (k === "selectedSlot") g.selectedSlot = v = R.pick<Any>([null, 1, 2, 2, "2", undefined]);
        else if (k === 'waiting') g.waiting = v = R.pick<Any>([true, true, false, undefined, 0]);
        else if (k === 'hidden') env.hidden = v = R.chance(0.5);
        else if (k === 'gameid') g.gameid = v = R.pick([77, 77, 0]);
        else if (k === 'pollcount') S.pollcount = v = R.pick([0, 2, 3, 5, 6, 14, 15, 39, 40, 299, 300, 301]);
        else if (k === '_lastPollTime') S._lastPollTime = v = R.pick<Any>([undefined, 0, env.now - 30000, env.now - 30001, env.now - 29999, env.now]);
        else if (k === 'storage') {
            const key = R.pick(['fv_lastTacGamedataRequest', 'fv_lastGamesRequest']);
            v = R.pick<Any>([null, 'garbage', env.now - 499, env.now - 500, env.now - 299, env.now - 300, env.now + 1000]);
            if (v === null) env.local.data.delete(key); else env.local.data.set(key, String(v));
            v = [key, v === null ? null : (typeof v === 'number' ? v - env.now : v)];
        } else if (k === 'quota') { env.session.quota = v = R.pick<Any>([null, 5, 40, 40, 400]); if (R.chance(0.6)) env.session.data.set("fv_ships_old", "x".repeat(30)); if (R.chance(0.3)) env.session.data.set("other", "y".repeat(8)); }
        else if (k === 'rules') g.rules = v = R.pick<Any>([undefined, {}, { fleetTest: 1 }, { fleetTest: '1' }]);
        else if (k === 'animating') g.animating = v = R.chance(0.3);
        else if (k === 'thisplayer') g.thisplayer = v = R.pick<Any>([1, 1, 2, '1']);
        else if (k === 'poll') S.poll = v = R.pick<Any>([null, undefined, 0, 9999]);
        record(['set', k, v], { ok: null });
    };

    const visibility = async () => {
        if (R.chance(0.15)) {
            // typeof gamedata === 'undefined'
            const keep = G.gamedata;
            G.gamedata = undefined;
            env.hidden = false;
            record(['visibilitychange without gamedata'], outcome(() => env.listeners.forEach(([, fn]) => fn.call(document, { type: 'visibilitychange' }))));
            G.gamedata = keep;
        } else {
            env.hidden = R.chance(0.3);
            record(['visibilitychange', env.hidden], outcome(() => env.listeners.forEach(([, fn]) => fn.call(document, { type: 'visibilitychange' }))));
        }
        await flush();
    };

    const payloadAction = async () => {
        const which = R.pick(['construcGamedata', 'construcGamedata', 'submitGamedata', 'submitGamedata', 'constructSavedShips', 'constructSavedShips', 'submitSavedFleet', 'submitSavedFleet',
            'construcGamedata2', 'isSaveableFleetShip', 'isSaveableDockedShip', 'isDepartedWithCarrier', 'groupSaveableShips', 'fleetPointsTotal', 'summariseGroup', 'missileCraft',
            'getGateSignalOrders', 'getGateSignalOrders', 'successSubmit', 'successRequest', 'errorAjax', 'showBlockingOverlay', 'hideBlockingOverlay',
            'autoComposeCpuFleet', 'autoComposeCpuFleet']); // autoComposeCpuFleet: added upstream, ported at the 2026-11-30 master sync
        const shipsStep = ['construcGamedata', 'submitGamedata', 'construcGamedata2'].includes(which);
        const args: Record<string, () => unknown[]> = {
            construcGamedata: () => [], submitGamedata: () => [], construcGamedata2: () => [],
            constructSavedShips: () => [R.pick(['Fleet A', '']), R.pick<Any>([true, false, 1]), opts()],
            submitSavedFleet: () => [R.pick(['Fleet A', 'B']), R.pick([true, false]), R.pick<Any>([cb('saved'), undefined, 'x']), opts()],
            isSaveableFleetShip: () => [ship()], isSaveableDockedShip: () => [ship()], isDepartedWithCarrier: () => [ship()],
            groupSaveableShips: () => [subset()], fleetPointsTotal: () => [subset()],
            summariseGroup: () => [fx.toggles.battleDamage ? R.pick<Any>([undefined, [], subset(), [R.pick(g.ships)]]) : R.pick<Any>([undefined, []]), opts()],
            missileCraft: () => [ship(), R.int(0, 6)], getGateSignalOrders: () => [ship()],
            successSubmit: () => [R.pick<Any>([{}, { error: 'x' }, { a: 1 }])],
            successRequest: () => [R.pick<Any>([null, undefined, {}, { error: 'x' }, { error: 'Omitting required data' }, { chatIds: [1] }, { chatIds: [], error: 'y' }])],
            errorAjax: () => [R.pick<Any>([null, { status: 500 }]), R.pick<Any>([null, 'timeout']), R.pick<Any>(['E', undefined])],
            showBlockingOverlay: () => [], hideBlockingOverlay: () => [],
            autoComposeCpuFleet: () => [R.int(0, 4), R.pick<Any>([null, 'Narn Regime', '', undefined]), cb('composed')]
        };
        await call(which, args[which]!(), shipsStep);
    };

    const fleetAction = async () => {
        const which = R.pick(['getSavedFleets', 'loadSavedFleet', 'loadSavedFleet', 'getSystemCriticals', 'changeFleetPublic', 'deleteSavedFleet', 'submitSlotAction', 'submitSlotAction', 'submitSlotAction',
            'getRecentGames', 'callServer', 'callServer']);
        const args: Record<string, () => unknown[]> = {
            getSavedFleets: () => [cb('fleets')],
            loadSavedFleet: () => (R.chance(0.3) ? [R.int(1, 9), cb('loaded')] : [R.int(1, 9), R.pick<Any>([undefined, null, {}, { includeDamage: 0 }, { includeCriticals: 'y', includeDamage: true }]), cb('loaded')]),
            getSystemCriticals: () => [R.pick(['Hyperion', 'Sentri']), R.pick<Any>([0, undefined, 3]), cb('crits')],
            changeFleetPublic: () => [R.int(1, 9), R.pick<Any>([cb('pub'), undefined])],
            deleteSavedFleet: () => [R.int(1, 9), R.pick<Any>([cb('del'), null])],
            submitSlotAction: () => [R.pick(['take', 'leave']), R.int(1, 3), R.pick<Any>([cb('slot'), undefined])],
            getRecentGames: () => [cb('recentOk'), R.pick<Any>([cb('recentErr'), undefined])],
            callServer: () => [R.pick(['Manager::getLadderStandings', 'Manager::getLadderHistory', 'Manager::getLadderHistory', 'Manager::other', '']), R.pick<Any>([[7], ['9', 2]]),
                R.pick<Any>([cb('server'), undefined]), R.pick<Any>([cb('serverErr'), undefined])]
        };
        await call(which, args[which]!());
    };

    const pollAction = async () => {
        if (R.chance(0.2)) {
            // the decay ladder's and the 300-poll stop's boundaries, polled straight away
            S.pollActive = true;
            S.pollcount = R.pick([2, 3, 5, 6, 14, 15, 39, 40, 299, 300]);
            if (R.chance(0.6)) g.waiting = true;
            await call('pollGamedata', [S.pollcount]);
            return;
        }
        const which = R.pick(['startPollingGamedata', 'startPollingGamedata', 'stopPolling', 'pollGamedata', 'requestGamedata', 'requestGamedata', 'pollGames', 'requestAllGames', 'requestAllGames',
            '_sendGameRequest', 'startPollingGames']);
        await call(which, []);
    };

    const factionAction = async () => {
        if (R.chance(0.25)) {
            const o: Any = { type: 'POST', url: R.pick(['a.php', 'b.php']), data: R.pick<Any>([{ q: 1 }, JSON.stringify({ x: 2 })]) };
            if (R.chance(0.5)) o.maxAttempts = R.pick([1, 2, 3]);
            if (R.chance(0.4)) o.retryCodes = R.pick([[500], [503, 507], []]);
            if (R.chance(0.5)) o.success = cb('directOk');
            if (R.chance(0.5)) o.error = cb('directErr');
            if (R.chance(0.5)) o.complete = cb('directDone');
            const viaQueue = R.chance(0.6);
            record(['direct', viaQueue], outcome(() => {
                const d = viaQueue ? S.ajaxWithRetry(o, R.pick<Any>([undefined, 1, 2])) : S._doAjaxWithRetry(o, R.pick([1, 2, 3]));
                d.done(cb('deferredDone')).fail(cb('deferredFail'));
                return null;
            }));
            await flush();
            return;
        }
        await call('getShipsForFaction', [R.pick<Any>(['EA', 'EA', 'Narn', 'Centauri', '', null]), cb('faction'), R.pick<Any>([cb('factionErr'), undefined])]);
    };

    record(['start'], { ok: null });
    for (let round = 0; round < rounds; round++) {
        const late = round > rounds * 0.75;
        const roll = R.next();
        const w = mode === 'payloads' ? [0.25, 0.37, 0.41, 0.45, 0.7, 0.82, 0.9] : [0.06, 0.12, 0.3, 0.42, 0.62, 0.8, 0.88];
        if (roll < w[0]!) await payloadAction();
        else if (roll < w[1]!) await fleetAction();
        else if (roll < w[2]!) await pollAction();
        else if (roll < w[3]!) await factionAction();
        else if (roll < w[4]!) await respond(late);
        else if (roll < w[5]!) await advance();
        else if (roll < w[6]!) setField();
        else if (R.chance(0.3)) await visibility();
        else if (mode === 'polling') await (R.chance(0.5) ? pollAction() : factionAction());
        else await payloadAction();
    }
}

// ---------- comparison ----------
const stable = (v: unknown) => JSON.stringify(v, (_k, x) => (x === undefined ? '__undef__' : (typeof x === 'number' && Number.isNaN(x) ? '__NaN__' : x)));

/** The TS world alone: one seeded run of the TS port, its log as plain data (runBoth's TS half, the same code). */
export async function runTs(seed: number, mode: Mode, rounds: number, html: string): Promise<unknown[]> {
    document.body.innerHTML = html;
    const T = tsWorld(seed);
    try { await runWorld(T, seed, mode, rounds); } finally { T.teardown(); }
    return T.env.log.map((e) => toPlain(e));
}

export async function runBoth(seed: number, mode: Mode, rounds: number, html: string) {
    document.body.innerHTML = html;
    const L = legacyWorld(seed);
    try { await runWorld(L, seed, mode, rounds); } finally { L.teardown(); }
    const legacyLog = L.env.log.map((e) => toPlain(e));
    const tsLog = await runTs(seed, mode, rounds, html);
    const a = legacyLog.map(stable);
    const b = tsLog.map(stable);
    let first = -1;
    for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { first = i; break; }
    return { legacyLog, tsLog, first };
}

// ---------- guards ----------
export type Entry = Any[];
export const entries = (log: unknown[], tag: string) => (log as Entry[]).filter((e) => Array.isArray(e) && e[0] === tag);
export const ajaxUrls = (log: unknown[]) => entries(log, 'ajax').map((e) => String(e[2].url));
export const stepOutcomes = (log: unknown[]) => entries(log, 'step').map((e) => e[2]);
export const recorderCalls = (log: unknown[], path: string) => (log as Entry[]).filter((e) => Array.isArray(e) && e[0] === 'call' && e[1] === path);
