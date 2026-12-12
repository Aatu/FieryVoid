/**
 * client/savedOrders.js (window.savedOrders and its jQuery ready handler), against recordings
 * (data/recorded/savedOrders.*.json, recorded while still compared with the legacy client, so they hold what
 * legacy answered). Runs under a fixed clock and UTC date formatting (withFixedClock).
 *
 * Only savedOrders.js is loaded for real (window.savedOrders). Its collaborators are all logging stubs answering
 * from a seeded fixture: gamedata (ships, turn,
 * phase, flags, isPlayerInGame, getMyActiveShips, getShip, isJumpGate), shipManager (hasShipsToDeployThisTurn,
 * movement.isFiringPhaseMove / amendContractValue / getAmountChanneledReal, systems.getSystem), officers,
 * fighterMissions, weaponManager.restoreFiringMode, webglScene.customEvent, fleetListManager,
 * refreshDeploymentUIForDeployStart, hexagon.Offset, ajaxInterface (submiting, the blocking overlay),
 * confirm (error / confirm, whose callback is run now, later or never), console.error, setTimeout /
 * clearTimeout (the notice timer; fired by a step) and $.ajax (saveOrders.php: every request is logged with
 * its body and answered later from seeded replies: success, success without savedAt, {error}, null,
 * timeout, unreachable). Systems carry getDraftState / applyDraftState stubs (hangars, shield
 * reinforcement and the like).
 *
 * The page's real jQuery (fx off, so fades end at once) and the jsdom DOM are shared: each run rebuilds the
 * floppy, the OPTIONS block, the notice, the banner and the blocking overlay, loads savedOrders (which
 * registers the ready handler), waits for jQuery's ready callbacks, then drives a seeded sequence of floppy
 * and Discard clicks, `onshow` events, captures, restores (window.fvSavedOrders: captured round trips with
 * the live orders changed afterwards, and generated drafts: valid, other turn / phase / activation, unknown
 * ships / systems / fighters, version mismatch, malformed), direct helper calls, order changes and phase
 * changes. After every step: the result (or thrown error), the object's fields, the DOM and every ship's
 * full state. location.reload (jsdom: not implemented, cannot be stubbed) is a no-op;
 * a successful Discard is seen through the overlay and `busy` staying up.
 */
import { describe, expect, it, vi } from 'vitest';
import { createSavedOrders, registerSavedOrdersBootstrap } from '../../source/public/client-ts/savedOrders';
import { loadJQuery } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';
import { expectRecorded, expectRecordedForAll } from './support/recorded';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const $: Any = (window as Any).jQuery;
$.fx.off = true;

const realSetTimeout = globalThis.setTimeout;
const realClearTimeout = globalThis.clearTimeout;
/** A fixed clock (noon UTC), so the recorded times do not move: see withFixedClock. */
const NOW = Date.UTC(2026, 5, 15, 12, 0, 0);
const TODAY = Math.floor(NOW / 1000) - 60;

/**
 * Runs a scenario with Date fixed at NOW and the locale-dependent Date formatting (formatTime's time, day and
 * "is it today") answered in UTC, so the recordings hold on any machine's clock, time zone and locale.
 */
async function withFixedClock<T>(run: () => Promise<T>): Promise<T> {
    const pad = (n: number) => String(n).padStart(2, '0');
    const proto = Date.prototype;
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    const spies = [
        vi.spyOn(proto, 'toLocaleTimeString').mockImplementation(function (this: Date) { return pad(this.getUTCHours()) + ':' + pad(this.getUTCMinutes()); }),
        vi.spyOn(proto, 'toLocaleDateString').mockImplementation(function (this: Date) { return this.toUTCString().slice(0, 11); }),
        vi.spyOn(proto, 'toDateString').mockImplementation(function (this: Date) { return this.toUTCString().slice(0, 16); })
    ];
    try { return await run(); } finally {
        for (const spy of spies) spy.mockRestore();
        vi.useRealTimers();
    }
}

interface Env { log: unknown[]; timers: Map<number, () => void>; nextTimer: number; requests: Any[] }
let active: Env = { log: [], timers: new Map(), nextTimer: 1, requests: [] };
const note = (name: string, args: unknown[]) => { active.log.push([name, summarise(args)]); };
const fn = (name: string, impl: (...a: Any[]) => unknown) =>
    ({ [name]: function (...args: Any[]) { note(name, args); return impl(...args); } })[name]!;
const norm = (s: unknown) => String(s).replace(/window\./g, '');

// The notice timer. jQuery's own fx scheduler (no delay) still gets the real one.
const fakeSetTimeout = function (cb: Any, delay?: Any) {
    if (delay === undefined) return realSetTimeout(cb, 0);
    const id = active.nextTimer++;
    active.timers.set(id, cb);
    active.log.push(['setTimeout', delay, id]);
    return id;
};
const fakeClearTimeout = function (id: Any) {
    if (typeof id !== 'number' && id !== null && id !== undefined) return realClearTimeout(id);
    active.log.push(['clearTimeout', id]);
    active.timers.delete(id);
};
const fakeConsoleError = (msg: Any, e?: Any) => { active.log.push(['console.error', norm(msg), e === undefined ? null : norm(e && e.message)]); };

const fakeAjax = (opts: Any) => {
    const req: Any = { done: null, fail: null };
    active.log.push(['ajax', summarise(opts), opts.data]);
    active.requests.push(req);
    const xhr: Any = {
        done(cb: Any) { req.done = cb; return xhr; },
        fail(cb: Any) { req.fail = cb; return xhr; }
    };
    return xhr;
};

class Offset { q: number; r: number; constructor(p: Any) { this.q = p.q; this.r = p.r; } }

interface Spec { seed: number; panel: boolean; overlay: 'none' | 'plain' | 'spaced'; notice: boolean; optional: boolean }

function dom(spec: Spec) {
    const overlay = spec.overlay === 'none' ? ''
        : spec.overlay === 'plain' ? '<div id="global-blocking-overlay"><span>TRANSMITTING ORDERS...</span></div>'
            : '<div id="global-blocking-overlay"><span>  <img src="x.png"> TRANSMITTING ORDERS... <b>!</b></span></div>';
    return `<div id="phaseheader"></div><div class="saveturn" style="display:none"><img class="save" title="Save"></div>
${spec.panel ? '<div id="gameoptions"><div id="savedOrdersPanel"><button id="savedOrdersDiscard">Discard</button><span id="savedOrdersStatus">-</span></div></div>' : '<div id="gameoptions"></div>'}
${spec.notice ? '<div id="savedOrdersNotice" style="display:none"></div>' : ''}<div id="infowindow" style="top: 150px">Banner</div>${overlay}`;
}

const FIRE_MOVES = ['pivotleft', 'pivotright', 'evade'];
const MOVE_TYPES = ['move', 'turnleft', 'pivotleft', 'pivotright', 'evade', 'speedchange', 'contract', 'detach', 'deploy', 'start', 'slipleft'];

function makeFixture(seed: number) {
    const R = createRandom(seed);
    const turn = R.int(1, 5);
    let sysId = 1;
    const entry = (t: Any, extra: object = {}) => ({ turn: t, ...extra });
    const someTurn = () => R.pick<Any>([turn, turn, turn, turn - 1, String(turn), turn + 1]);
    const row = (t: Any): Any => {
        const r: Any = { id: R.pick([-1, -1, -1, R.int(10, 99)]), turn: t, type: R.pick(MOVE_TYPES), value: R.pick<Any>([0, 1, 2, -1]) };
        if (R.chance(0.15)) r.preturn = true;
        if (R.chance(0.2)) r.commit = R.pick([false, true]);
        if (R.chance(0.6)) r.position = { q: R.int(-5, 5), r: R.int(-5, 5) };
        if (R.chance(0.5)) { const at: Any = []; at[R.int(1, 6)] = R.int(1, 3); if (R.chance(0.5)) at[R.int(1, 6)] = R.int(1, 2); r.assignedThrust = at; }
        return r;
    };
    const makeSystem = (kind: 'weapon' | 'thruster' | 'other' | 'engine'): Any => {
        const s: Any = { id: sysId++, name: kind === 'engine' ? 'jumpEngine' : R.pick(['laser', 'hangar', 'shieldReinforcement', 'reactor']), displayName: kind === 'thruster' ? 'Thruster' : R.pick(['Laser', 'Hangar']) };
        if (R.chance(0.8)) s.fireOrders = Array.from({ length: R.pick([0, 0, 1, 2, 3]) }, () => entry(someTurn(), { type: R.pick(['normal', 'ballistic', 'abduct', 'vortex']), targetid: R.int(1, 9), firingMode: R.pick([1, 2]) }));
        else if (R.chance(0.5)) s.fireOrders = null;
        if (R.chance(0.7)) s.power = Array.from({ length: R.pick([0, 1, 1, 2, 3]) }, () => entry(R.pick<Any>([turn, turn - 1, turn - 1, String(turn)]), { type: R.pick([1, 2, 3]), amount: R.int(0, 3) }));
        if (kind === 'weapon' || R.chance(0.3)) s.firingMode = R.pick<Any>([1, 2, 3]);
        if (kind === 'thruster') s.channeled = R.int(0, 4);
        if (R.chance(0.35)) {
            s.fxState = R.pick<Any>([null, { launch: [R.int(1, 9)] }, { boost: R.int(1, 3) }, 0]);
            s.fxStatePhases = R.pick([[1], [1, 3], [-1, 1, 2, 3, 5], [2]]);
            s.getDraftState = function getDraftState(phase: Any) { note('system.getDraftState', [this.id, phase]); return this.fxStatePhases.indexOf(phase) >= 0 ? this.fxState : null; };
            if (R.chance(0.8)) s.applyDraftState = function applyDraftState(state: Any, phase: Any) { note('system.applyDraftState', [this.id, state, phase]); this.fxApplied = JSON.parse(JSON.stringify(state)); };
        }
        return s;
    };
    const n = R.int(3, 7);
    const ships: Any[] = [];
    for (let i = 0; i < n; i++) {
        const flight = R.chance(0.3);
        const gate = !flight && R.chance(0.25);
        const ship: Any = {
            id: 500 + i * R.pick([1, 1, 2]), name: `Unit ${i}`, flight,
            userid: gate ? R.pick([1, 2, 2, 2]) : R.pick<Any>([1, 1, 1, 2, '1']),
            fxActive: R.chance(0.6), fxHK: R.chance(0.1), fxGate: gate
        };
        if (R.chance(0.9)) ship.EW = Array.from({ length: R.pick([0, 1, 2, 3]) }, () => entry(someTurn(), { type: R.pick(['DEW', 'OEW', 'CCEW']), amount: R.int(0, 4), targetid: R.int(-1, 9) }));
        if (R.chance(0.9)) ship.movement = Array.from({ length: R.pick([0, 1, 2, 4, 6]) }, () => row(someTurn()));
        if (R.chance(0.2)) ship.attached = R.pick([{}, { 1: 1 }]);
        if (R.chance(0.1)) ship.detached = true;
        if (R.chance(0.15)) ship.reinforcement = true;
        for (const k of ['arrivalVia', 'arrivalSpeed', 'arrivalHangar']) if (R.chance(0.15)) ship[k] = R.pick<Any>([null, 3, 'gate', 0]);
        for (const k of ['pendingDeployDock', 'pendingLcvDeployDock', 'forcedDeployDock']) if (R.chance(0.12)) ship[k] = R.pick<Any>([false, null, 7, { host: 3 }, true]);
        if (flight) {
            if (R.chance(0.4)) ship.fighterMissionOrder = { m: R.pick(['escort', 'strike']), k: R.pick<Any>([0, 2, undefined]) };
            ship.fxCanChoose = R.chance(0.7);
            if (R.chance(0.3)) ship.fxShunt = R.pick<Any>([{ a: 1 }, 2, null]);
            ship.systems = Array.from({ length: R.int(1, 4) }, () => (R.chance(0.15) ? null
                : { id: sysId++, name: 'fighter', systems: Array.from({ length: R.int(0, 3) }, () => (R.chance(0.1) ? null : makeSystem('weapon'))) }));
        } else {
            if (R.chance(0.3)) ship.analystScan = R.pick<Any>([null, { a: 2, t: 500 }, { a: 0, t: 501 }]);
            ship.systems = Array.from({ length: R.int(1, 6) }, () => (R.chance(0.08) ? null : makeSystem(gate ? R.pick(['engine', 'other'] as const) : R.pick(['weapon', 'weapon', 'thruster', 'other'] as const))));
        }
        ships.push(ship);
    }
    const gamedata: Any = {
        id: 'gd', name: 'gamedata', gameid: R.pick([77, 77, 77, 0]), turn, gamephase: R.pick<Any>([1, 1, 2, 2, 3, 5, -1, -1, 4]),
        thisplayer: 1, status: R.pick(['ACTIVE', 'ACTIVE', 'ACTIVE', 'FINISHED']), replay: R.chance(0.1), waiting: R.chance(0.1),
        fxInGame: R.chance(0.9), fxDeploy: R.chance(0.5), ships
    };
    return { gamedata };
}
type Fixture = ReturnType<typeof makeFixture>;

function makeGlobals(fx: Fixture, spec: Spec) {
    const g = fx.gamedata;
    const findSystem = (ship: Any, id: Any) => (ship.systems || []).find((s: Any) => s && s.id == id) ?? null;
    g.isPlayerInGame = fn('gamedata.isPlayerInGame', () => g.fxInGame);
    g.getMyActiveShips = fn('gamedata.getMyActiveShips', () => g.ships.filter((s: Any) => s.userid === g.thisplayer && s.fxActive && !s.fxHK));
    g.getShip = fn('gamedata.getShip', (id: Any) => g.ships.find((s: Any) => s.id == id) ?? null);
    g.isJumpGate = fn('gamedata.isJumpGate', (s: Any) => !!s.fxGate);
    const shipManager = {
        hasShipsToDeployThisTurn: fn('shipManager.hasShipsToDeployThisTurn', () => g.fxDeploy),
        movement: {
            isFiringPhaseMove: fn('movement.isFiringPhaseMove', (m: Any) => FIRE_MOVES.indexOf(m.type) >= 0),
            amendContractValue: fn('movement.amendContractValue', (s: Any, v: Any) => { s.fxContract = (s.fxContract || 0) + Number(v); }),
            getAmountChanneledReal: fn('movement.getAmountChanneledReal', (s: Any, t: Any) =>
                (s.movement || []).reduce((sum: number, m: Any) => sum + (m && m.assignedThrust && m.assignedThrust[t.id] ? m.assignedThrust[t.id] : 0), 0))
        },
        systems: { getSystem: fn('systems.getSystem', findSystem) }
    };
    const globals: Record<string, unknown> = {
        gamedata: g, shipManager,
        webglScene: { customEvent: fn('webglScene.customEvent', () => undefined) },
        ajaxInterface: {
            submiting: false,
            showBlockingOverlay: fn('ajaxInterface.showBlockingOverlay', () => undefined),
            hideBlockingOverlay: fn('ajaxInterface.hideBlockingOverlay', () => undefined)
        },
        confirm: {
            error: fn('confirm.error', () => undefined),
            confirm: function (text: Any, cb: Any) { note('confirm.confirm', [text]); active.log.push(['confirmPending']); (active as Any).confirmCb = cb; }
        }
    };
    if (spec.optional) {
        globals.officers = {
            analystScan: fn('officers.analystScan', (s: Any) => !!(s.analystScan && s.analystScan.a)),
            setAnalystScan: fn('officers.setAnalystScan', (s: Any, t: Any, a: Any) => { s.analystScan = t && a ? { a, t: t.id } : null; }),
            shuntPending: fn('officers.shuntPending', (s: Any) => s.fxShunt),
            setShuntSplit: fn('officers.setShuntSplit', (s: Any, v: Any) => { s.fxShunt = v; })
        };
        globals.fighterMissions = { canChoose: fn('fighterMissions.canChoose', (s: Any) => s.fxCanChoose) };
        globals.weaponManager = { restoreFiringMode: fn('weaponManager.restoreFiringMode', (s: Any, m: Any) => { if (m == 1 || m == 2) s.firingMode = m; }) };
        globals.fleetListManager = { updateFleetList: fn('fleetListManager.updateFleetList', () => undefined) };
        globals.refreshDeploymentUIForDeployStart = fn('refreshDeploymentUIForDeployStart', () => undefined);
        globals.hexagon = { Offset };
    }
    return globals;
}

// ---------- generated drafts ----------
function genDraft(R: ReturnType<typeof createRandom>, g: Any): Any {
    const kind = R.pick(['valid', 'valid', 'valid', 'valid', 'turn', 'phase', 'active', 'version', 'nodraft', 'malformed', 'malformed', 'stringy']);
    const turn = g.turn;
    const phase = Number(g.gamephase);
    const draft: Any = { v: kind === 'version' ? R.pick<Any>([2, '1', 0]) : 1, turn: kind === 'turn' ? turn + R.pick([-1, 1]) : (kind === 'stringy' ? String(turn) : turn),
        phase: kind === 'phase' ? R.pick([1, 2, 3, 5, -1].filter((p) => p !== phase)) : (kind === 'stringy' ? String(phase) : phase), ships: {} };
    const own = g.ships.filter((s: Any) => s.userid === 1 && s.fxActive && !s.fxHK).map((s: Any) => s.id);
    if (R.chance(0.9)) {
        draft.active = kind === 'active' ? R.pick([own.concat([999]), own.slice(1), [], 'x']) : (R.chance(0.3) ? own.slice().reverse().map(String) : own.slice());
    }
    const sysRec = (s: Any) => {
        const r: Any = {};
        if (R.chance(0.6)) r.fire = Array.from({ length: R.int(0, 3) }, () => ({ turn, type: R.pick(['normal', 'vortex']), targetid: R.int(1, 9), fromDraft: true }));
        if (R.chance(0.4)) r.power = Array.from({ length: R.int(0, 2) }, () => ({ turn, type: 1, amount: R.int(0, 2), fromDraft: true }));
        if (R.chance(0.4)) r.mode = R.pick<Any>([1, 2, 3, null]);
        if (R.chance(0.25)) r.state = R.pick<Any>([{ launch: [4] }, { boost: 2 }]);
        if (kind === 'malformed' && R.chance(0.3)) r.fire = R.pick<Any>(['ab', 5, { length: 2 }]);
        return s === null ? r : r;
    };
    const candidates = g.ships.concat([{ id: 999, systems: [], fxUnknown: true }]);
    for (const ship of candidates) {
        if (!R.chance(0.7)) continue;
        if (kind === 'malformed' && R.chance(0.2)) { draft.ships[ship.id] = R.pick<Any>([null, 'x', 7]); continue; }
        const rec: Any = {};
        if (R.chance(0.5)) rec.EW = Array.from({ length: R.int(0, 2) }, () => ({ turn, type: 'OEW', amount: R.int(1, 3), fromDraft: true }));
        if (R.chance(0.5)) rec.move = Array.from({ length: R.int(0, 3) }, () => ({ id: -1, turn, type: R.pick(MOVE_TYPES.concat(['contract', 'contract'])), value: R.int(0, 2), commit: R.pick([true, true, false]),
            position: R.chance(0.6) ? { q: R.int(-3, 3), r: R.int(-3, 3) } : undefined, assignedThrust: R.pick<Any>([[null, 2, null, 1], [], undefined, 'x']), fromDraft: true }));
        if (R.chance(0.2)) rec.ship = { arrivalVia: R.pick<Any>([null, 4]), arrivalSpeed: 5, arrivalHangar: null };
        if (R.chance(0.2)) rec.dock = R.pick<Any>([{ pendingDeployDock: 9 }, { forcedDeployDock: { host: 1 } }, {}]);
        if (R.chance(0.2)) rec.mission = { m: 'strike', k: 1 };
        if (R.chance(0.2)) rec.analystScan = { a: 3, t: R.pick([500, 501, 999]) };
        if (R.chance(0.2)) rec.shunt = { a: 2 };
        if (ship.fxGate && R.chance(0.6)) rec.gate = true;
        if (R.chance(0.1)) rec.gate = true;
        const systems = (ship.systems || []).filter((s: Any) => s);
        if (ship.flight) {
            rec.ftr = {};
            for (const f of systems.concat([{ id: 888, systems: [] }])) {
                if (!R.chance(0.6)) continue;
                const fr: Any = {};
                for (const s of (f.systems || []).filter((x: Any) => x).concat([{ id: 777 }])) if (R.chance(0.6)) fr[s.id] = sysRec(s);
                rec.ftr[f.id] = fr;
            }
        } else {
            rec.sys = {};
            for (const s of systems.concat([{ id: 666 }])) if (R.chance(0.6)) rec.sys[s.id] = sysRec(s);
            if (kind === 'malformed' && R.chance(0.3)) rec.sys = R.pick<Any>(['abc', null, [1, 2]]);
            if (kind === 'malformed' && R.chance(0.3)) rec.EW = R.pick<Any>(['xyz', 3]);
        }
        draft.ships[ship.id] = rec;
    }
    if (kind === 'nodraft') return { savedAt: TODAY, draft: R.pick<Any>([null, undefined]) };
    return { savedAt: R.pick<Any>([TODAY, 1700000000, '1700000500', 0, null, 'x']), draft };
}

// ---------- the player changing orders after a save ----------
function changeOrders(R: ReturnType<typeof createRandom>, g: Any) {
    const turn = g.turn;
    for (const ship of g.ships) {
        if (!R.chance(0.5)) continue;
        if (Array.isArray(ship.EW) && R.chance(0.5)) { if (R.chance(0.5)) ship.EW.push({ turn, type: 'DEW', amount: 9, live: true }); else ship.EW.splice(0, 1); }
        if (Array.isArray(ship.movement) && R.chance(0.5)) {
            if (R.chance(0.6)) ship.movement.push({ id: -1, turn, type: R.pick(MOVE_TYPES), value: 1, live: true, assignedThrust: [] });
            else ship.movement.splice(R.int(0, 3), 1);
        }
        for (const s of ship.systems || []) {
            const list = s && s.systems ? s.systems : [s];
            for (const x of list) {
                if (!x || !R.chance(0.4)) continue;
                if (Array.isArray(x.fireOrders)) { if (R.chance(0.5)) x.fireOrders.push({ turn, type: 'normal', targetid: 1, live: true }); else x.fireOrders.splice(0, 1); }
                if (Array.isArray(x.power) && R.chance(0.5)) x.power.push({ turn, type: 2, amount: 1, live: true });
                if (x.firingMode !== undefined && R.chance(0.3)) x.firingMode = R.pick([1, 2]);
            }
        }
        if (R.chance(0.2)) ship.arrivalVia = 'changed';
        if (R.chance(0.2)) ship.pendingDeployDock = 42;
    }
}

const countThisTurn = (g: Any) => {
    let filled = 0;
    let empty = 0;
    for (const ship of g.ships) for (const s of ship.systems || []) for (const x of (s && s.systems ? s.systems : [s])) {
        if (!x || !Array.isArray(x.fireOrders)) continue;
        if (x.fireOrders.some((o: Any) => o && o.turn == g.turn)) filled++; else empty++;
    }
    return [filled, empty];
};

const flush = async () => { for (let i = 0; i < 3; i++) await new Promise((r) => realSetTimeout(r, 0)); };

const shipState = (g: Any) => JSON.stringify(toPlain(g.ships.map((s: Any) => ({
    s,
    deployIdx: Array.isArray(s.movement) ? s.movement.indexOf(s.deploymove) : 'n/a',
    thrustKeys: Array.isArray(s.movement) ? s.movement.map((m: Any) => m && Array.isArray(m.assignedThrust) ? Object.keys(m.assignedThrust).join(',') : null) : null
}))));

const REPLIES: Any[] = [
    { done: { savedAt: TODAY } }, { done: { savedAt: 1700000000 } }, { done: { savedAt: TODAY + 30 } }, { done: {} },
    { done: { error: 'Not your <b>game</b>' } }, { done: null }, { fail: 'timeout' }, { fail: 'error' }
];
const PHASES: Any[] = [1, 1, 2, 2, 3, 5, -1, -1, 4, '3', 0];

async function runSteps(S: Any, G: Any, fx: Fixture, spec: Spec, env: Env) {
    const R = createRandom(spec.seed * 13 + 5);
    const g = fx.gamedata;
    const fields = () => toPlain(Object.fromEntries(Object.keys(S).filter((k) => typeof S[k] !== 'function').map((k) => [k, S[k]])));
    const snap = () => [fields(), document.body.innerHTML, shipState(g), toPlain(G.fvSavedOrders), env.requests.length];
    const record = (what: unknown, out: unknown) => env.log.push(['step', what, out, snap()]);
    const fix = (o: Any) => ('threw' in o ? { threw: norm(o.threw) } : o);
    const call = (name: string, args: unknown[] = []) => record([name, summarise(args)], fix(outcome(() => S[name](...args))));
    const click = (sel: string) => record(['click', sel], fix(outcome(() => { $(sel).trigger('click'); })));
    const strategy = () => R.pick<Any>([null, {}, {
        ballisticIconContainer: { consumeGamedata: fn('ballistic.consumeGamedata', () => undefined) },
        shipIconContainer: { id: 'sic', name: 'sic' },
        selectActiveShip: fn('strategy.selectActiveShip', () => undefined)
    }]);
    const respond = () => {
        const req = env.requests.shift();
        const reply = R.pick(REPLIES);
        record(['respond', reply], fix(outcome(() => {
            if ('done' in reply) { if (req.done) req.done(reply.done === null ? null : JSON.parse(JSON.stringify(reply.done))); }
            else if (req.fail) req.fail({}, reply.fail);
        })));
    };
    const restore = (pending: Any) => {
        G.fvSavedOrders = pending;
        const before = countThisTurn(g);
        const gd = R.pick<Any>([g, g, g, g, null, { gameid: 0 }]);
        const how = R.pick(['onStrategyActivated', 'onStrategyActivated', 'applyPending']);
        record([how, summarise(pending && pending.draft ? { v: pending.draft.v, turn: pending.draft.turn, phase: pending.draft.phase } : pending)],
            fix(outcome(() => S[how](gd, strategy()))));
        env.log.push(['fireOrders this turn', before, countThisTurn(g)]);
    };

    $('#gameoptions').trigger('onshow');
    record(['first onshow'], null);
    for (let round = 0; round < 90; round++) {
        const roll = R.next();
        if (roll < 0.14) click(R.pick(['.saveturn', '.saveturn', '.saveturn .save', '#savedOrdersDiscard']));
        else if (roll < 0.2) record(['onshow'], fix(outcome(() => { $('#gameoptions').trigger('onshow'); })));
        else if (roll < 0.3) {
            // Round trip: capture now, change the live orders, restore.
            const draft = outcome(() => S.capture());
            env.log.push(['captured', draft]);
            if ('ok' in draft && R.chance(0.85)) {
                const d = S.capture();
                changeOrders(R, g);
                if (R.chance(0.15)) g.ships.forEach((s: Any) => { s.fxActive = R.chance(0.6); });
                restore({ savedAt: R.pick([TODAY, 1700000000]), draft: d });
            }
        } else if (roll < 0.42) restore(genDraft(R, g));
        else if (roll < 0.5) { changeOrders(R, g); record(['changeOrders'], null); }
        else if (roll < 0.58) {
            const k = R.pick(['gamephase', 'gamephase', 'gamephase', 'turn', 'status', 'replay', 'waiting', 'gameid', 'fxInGame', 'submiting', 'fxDeploy', 'active']);
            if (k === 'gamephase') g.gamephase = R.pick(PHASES);
            else if (k === 'turn') g.turn = R.pick([g.turn, g.turn + 1, g.turn - 1]);
            else if (k === 'status') g.status = R.pick(['ACTIVE', 'ACTIVE', 'LOBBY']);
            else if (k === 'replay' || k === 'waiting' || k === 'fxInGame' || k === 'fxDeploy') g[k] = R.chance(k === 'fxInGame' ? 0.85 : 0.25);
            else if (k === 'gameid') g.gameid = R.pick([77, 77, 0]);
            else if (k === 'submiting') G.ajaxInterface.submiting = R.chance(0.3);
            else g.ships.forEach((s: Any) => { s.fxActive = R.chance(0.6); });
            record(['set', k], null);
        } else if (roll < 0.66) { if (env.requests.length) respond(); else call('refreshPanel'); }
        else if (roll < 0.7) {
            const cb = (env as Any).confirmCb;
            (env as Any).confirmCb = null;
            record(['confirm accepted', !!cb], fix(outcome(() => { if (cb && R.chance(0.8)) cb(); })));
        } else if (roll < 0.73) {
            const timers = [...env.timers.entries()];
            env.timers.clear();
            record(['timers', timers.map((t) => t[0])], fix(outcome(() => timers.forEach((t) => t[1]()))));
        } else if (roll < 0.86) {
            call(R.pick(['syncButton', 'refreshPanel', 'canSaveNow', 'keepsButtonWithoutTick', 'hasSaveForThisPhase', 'save', 'discard', 'capture', 'activeIds', 'onSaveClicked', 'hideOverlay']));
        } else {
            // Helpers, directly.
            const which = R.pick(['isSavePhase', 'phaseName', 'sameIds', 'sparse', 'countOrders', 'countShipOrders', 'formatTime', 'escape', 'thisTurn', 'replaceThisTurn',
                'isRiding', 'showsWithoutTick', 'rememberSave', 'showNotice', 'showOverlay', 'applySystem', 'applyGate', 'applyPlottedMoves', 'captureShip', 'captureGate', 'refreshMovementCaches', 'copy']);
            const ship = R.pick(g.ships) as Any;
            const sys = R.pick((ship.systems || []).filter((s: Any) => s)) as Any;
            const phase = R.pick([-1, 1, 2, 3, 5, 4]);
            const arg: Record<string, () => unknown[]> = {
                isSavePhase: () => [R.pick<Any>([-1, 1, 2, 3, 4, 5, '5', ' 3', null, 'x'])],
                phaseName: () => [R.pick<Any>([-1, 1, 2, 3, 4, 5, '-1', null])],
                sameIds: () => [R.pick<Any>([[1, 2], ['2', '1'], [1], null, [3, 1, 2]]), R.pick<Any>([[1, 2], [2, 1], ['1', 2], [], undefined])],
                sparse: () => [R.pick<Any>([[null, 1, undefined, 2], [], 'x', null, [0, null]])],
                countOrders: () => [R.pick<Any>([null, { fire: [1, 2] }, { power: [1] }, { mode: 0 }, { state: {} }, { 1: { fire: [1] }, 2: { mode: 1 } }, {}, { 1: null }])],
                countShipOrders: () => [R.pick<Any>([{}, { EW: [1], move: [1, 2], mission: 1, analystScan: 1, shunt: 1, sys: { 1: { fire: [1, 2, 3] } }, ftr: { 9: { 1: { power: [1] } } } }])],
                formatTime: () => [R.pick<Any>([TODAY, 1700000000, '1700000000', null, undefined, 'abc', 0])],
                escape: () => [R.pick<Any>(['<b>x</b> & y', 5, null])],
                thisTurn: () => [R.pick<Any>([null, [null, { turn: 1 }, { turn: '1' }, { turn: 2 }]]), 1],
                replaceThisTurn: () => [[{ turn: 1 }, null, { turn: '1', a: 1 }, { turn: 2 }], 1, R.pick<Any>([null, [], [{ turn: 1, b: 2 }], 'ab'])],
                isRiding: () => [R.pick<Any>([{}, { attached: { 1: 1 } }, { attached: { 1: 1 }, detached: true }, { attached: {} }])],
                showsWithoutTick: () => [R.pick<Any>([-1, 2, '2', 1, 3])],
                rememberSave: () => [R.pick<Any>([TODAY, 'x', 0, null]), R.pick<Any>([g.turn, String(g.turn)]), R.pick<Any>([g.gamephase, 3, '1'])],
                showNotice: () => [R.pick(['Hello', 'Saved <b>']), R.pick<Any>([undefined, 0, 2000])],
                showOverlay: () => [R.pick(['SAVING ORDERS...', 'X'])],
                applySystem: () => [ship, sys && sys.systems ? R.pick(sys.systems.filter((x: Any) => x).concat([{ id: 1 }])) : (sys || { id: 1 }),
                    R.pick<Any>([null, { fire: [{ turn: g.turn, d: 1 }], power: [{ turn: g.turn, d: 2 }], mode: 2, state: { s: 1 } }, { mode: null }, {}]), g.turn, phase],
                applyGate: () => [ship, R.pick<Any>([{}, { sys: { [sys ? sys.id : 1]: { fire: [{ turn: g.turn, gate: 1 }] }, 4242: { fire: [1, 2] } } }]), g.turn, phase],
                applyPlottedMoves: () => [ship, R.pick<Any>([[], [{ id: -1, turn: g.turn, type: 'detach', assignedThrust: [null, 1] }, { id: -1, turn: g.turn, type: 'contract', commit: true, value: 2, position: { q: 1, r: 2 } }]]), g.turn],
                captureShip: () => [ship, g.turn, phase],
                captureGate: () => [ship, g.turn, phase],
                refreshMovementCaches: () => [ship],
                copy: () => [R.pick<Any>([{ a: [1, { b: 2 }] }, [undefined, 1], 'x'])]
            };
            call(which, arg[which]!());
        }
    }
    // Drain: every outstanding request, the confirm and the timers.
    while (env.requests.length) respond();
    const timers = [...env.timers.entries()];
    record(['final timers', timers.map((t) => t[0])], fix(outcome(() => timers.forEach((t) => t[1]()))));
    // Every phase once, with a fresh round trip and a fresh generated draft.
    for (const p of [1, 5, 3, -1, 2]) {
        g.gamephase = p; g.status = 'ACTIVE'; g.replay = false; g.waiting = false; g.gameid = 77; g.fxInGame = true; S.busy = false;
        const d = outcome(() => S.capture());
        env.log.push(['captured', d]);
        if ('ok' in d) { const draft = S.capture(); changeOrders(R, g); restore({ savedAt: TODAY, draft }); }
        restore(genDraft(R, g));
        click('.saveturn');
        if (env.requests.length) respond();
    }
}

interface Result { log: unknown[]; shape: unknown }

const newEnv = (): Env => ({ log: [], timers: new Map(), nextTimer: 1, requests: [] });

const GLOBAL_KEYS = ['gamedata', 'shipManager', 'webglScene', 'ajaxInterface', 'confirm', 'officers', 'fighterMissions', 'weaponManager', 'fleetListManager',
    'refreshDeploymentUIForDeployStart', 'hexagon', 'savedOrders', 'fvSavedOrders'];

async function runTs(spec: Spec): Promise<Result> {
    const fx = makeFixture(spec.seed);
    const env = newEnv();
    active = env;
    document.body.innerHTML = dom(spec);
    const w = window as Any;
    const saved: Record<string, unknown> = {};
    for (const k of GLOBAL_KEYS) { saved[k] = w[k]; delete w[k]; }
    const savedAjax = $.ajax;
    const savedErr = console.error;
    try {
        Object.assign(w, makeGlobals(fx, spec));
        w.savedOrders = createSavedOrders();
        registerSavedOrdersBootstrap();
        await flush();
        $.ajax = fakeAjax;
        (globalThis as Any).setTimeout = fakeSetTimeout;
        (globalThis as Any).clearTimeout = fakeClearTimeout;
        console.error = fakeConsoleError;
        const S = w.savedOrders;
        const shape = { keys: forInKeys(S), plain: toPlain(S) };
        await runSteps(S, w, fx, spec, env);
        return { log: env.log, shape };
    } finally {
        (globalThis as Any).setTimeout = realSetTimeout;
        (globalThis as Any).clearTimeout = realClearTimeout;
        console.error = savedErr;
        $.ajax = savedAjax;
        for (const k of GLOBAL_KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; }
    }
}

const SPECS: Spec[] = Array.from({ length: 40 }, (_, i) => ({
    seed: 11 + i * 37, panel: i % 5 !== 4, overlay: (['plain', 'spaced', 'none'] as const)[i % 3]!, notice: i % 7 !== 6, optional: i % 6 !== 5
}));

/** Log entries written out per seed (the first entry, for the first 16 seeds; the entries are big); the rest of
 *  each log is a count and a digest. */
const shown = (spec: Spec) => (SPECS.indexOf(spec) < 16 ? 1 : 0);

describe('client/savedOrders.js (window.savedOrders and the ready handler)', () => {
    it('publishes the same members, in the same order, with the same names', async () => {
        const ts = await withFixedClock(() => runTs(SPECS[0]!));
        await expectRecorded(ts.shape, 'savedOrders.shape');
        expect((ts.shape as Any).keys.length).toBeGreaterThan(40);
    });

    describe.each(SPECS.map((s) => [`seed ${s.seed} (panel ${s.panel}, overlay ${s.overlay}, optional ${s.optional})`, s] as const))('%s', (_label, spec) => {
        it('gives the same results, call logs, requests, DOM, object state and ship state', async () => {
            const ts = await withFixedClock(() => runTs(spec));
            await expectRecordedForAll(`savedOrders.seed${spec.seed}`, ts.log, (e) => e, shown(spec));
        });
    });

    it('guards: drafts per phase, real restores and refusals, saves and clears sent, few throws', async () => {
        const all: Any[] = [];
        for (const spec of SPECS) all.push(...(await withFixedClock(() => runTs(spec))).log);
        const steps = all.filter((e) => e[0] === 'step');
        const counts: Record<string, number> = {};
        const soft = (name: string, n: number, min: number) => { counts[name] = n; expect.soft(n, name).toBeGreaterThanOrEqual(min); };
        // Drafts captured per phase, with ships in them.
        const captured = all.filter((e) => e[0] === 'captured' && 'ok' in e[1]).map((e) => e[1].ok);
        for (const p of [1, 5, 3, -1, 2]) soft(`drafts phase ${p}`, captured.filter((d) => d.phase === p && Object.keys(d.ships).length > 0).length, 30);
        soft('drafts with sys', captured.filter((d) => Object.values(d.ships).some((s: Any) => s.sys)).length, 50);
        soft('drafts with ftr', captured.filter((d) => Object.values(d.ships).some((s: Any) => s.ftr)).length, 30);
        soft('drafts with move', captured.filter((d) => Object.values(d.ships).some((s: Any) => s.move)).length, 50);
        soft('drafts with state', captured.filter((d) => Object.values(d.ships).some((s: Any) => s.sys && Object.values(s.sys).some((x: Any) => x.state))).length, 10);
        soft('drafts with gate', captured.filter((d) => Object.values(d.ships).some((s: Any) => s.gate)).length, 3);
        // Restores: notices of restored drafts, failures, and silent refusals.
        const restores = steps.filter((e) => e[1][0] === 'onStrategyActivated' || e[1][0] === 'applyPending');
        const html = (e: Any) => e[3][1] as string;
        soft('restores', restores.length, 800);
        soft('restored notices', restores.filter((e) => html(e).includes(' restored.')).length, 150);
        soft('could not be placed', restores.filter((e) => html(e).includes('could not be placed')).length, 40);
        soft('restore failed', all.filter((e) => e[0] === 'console.error' && e[1] === 'Save Orders: restore failed').length, 5);
        const refused = restores.filter((e, i) => !html(e).includes('restored') && e[3][3] === null);
        soft('refused', refused.length, 150);
        const trace = all.filter((e) => e[0] === 'fireOrders this turn');
        soft('systems reset to nothing', trace.filter((e) => e[2][1] > e[1][1]).length, 100);
        soft('systems filled from draft', trace.filter((e) => e[2][0] > e[1][0]).length, 10);
        soft('fire orders changed', trace.filter((e) => JSON.stringify(e[1]) !== JSON.stringify(e[2])).length, 120);
        soft('applyDraftState', all.filter((e) => e[0] === 'system.applyDraftState').length, 50);
        soft('restoreFiringMode', all.filter((e) => e[0] === 'weaponManager.restoreFiringMode').length, 100);
        soft('amendContractValue', all.filter((e) => e[0] === 'movement.amendContractValue').length, 10);
        soft('ShipMovementChanged', all.filter((e) => e[0] === 'webglScene.customEvent' && e[1][0] === 'ShipMovementChanged').length, 100);
        soft('selectActiveShip', all.filter((e) => e[0] === 'strategy.selectActiveShip').length, 20);
        soft('refreshDeploymentUI', all.filter((e) => e[0] === 'refreshDeploymentUIForDeployStart').length, 20);
        // Requests.
        const ajax = all.filter((e) => e[0] === 'ajax').map((e) => JSON.parse(e[2]));
        soft('saves sent', ajax.filter((b) => b.action === 'save').length, 150);
        soft('clears sent', ajax.filter((b) => b.action === 'clear').length, 20);
        soft('save errors shown', all.filter((e) => e[0] === 'confirm.error').length, 50);
        soft('saved notices', steps.filter((e) => e[1][0] === 'respond' && html(e).includes('Orders saved (')).length, 40);
        soft('panel saved', steps.filter((e) => html(e).includes('— saved')).length, 100);
        soft('panel nothing saved', steps.filter((e) => html(e).includes('Nothing saved for this phase.')).length, 100);
        soft('floppy shown', steps.filter((e) => html(e).includes('fv-save-shown')).length, 100);
        const clicks = steps.filter((e) => e[1][0] === 'click');
        const throws = steps.filter((e) => e[2] && 'threw' in e[2]);
        soft('throws (any)', throws.length, 0);
        expect.soft(clicks.filter((e) => 'threw' in e[2]).length, 'click throws').toBe(0);
        expect.soft(throws.length / steps.length, 'throw rate').toBeLessThan(0.08);
        console.log(JSON.stringify(counts), JSON.stringify(throws.map((e) => [e[1][0], e[2].threw])));
    });
});
