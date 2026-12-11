/**
 * Legacy vs TS: client/mineSweep.js (window.mineSweep, live mine sweeping).
 *
 * Only mineSweep.js is loaded for real; it refers to itself as `mineSweep.`, so each world runs its own
 * object. Everything it talks to is still legacy or page state, and each world gets the SAME small
 * hand-written stubs built from its own copy of a seeded fixture, logging every call:
 * - gamedata (turn, phase, waiting/replay, getShip, getMyActiveShips, getPlayerTeam), ew.getDetectMEW,
 *   shipManager (isDestroyed, getTurnDeployed, isDetected - which reads the mine's stealth `detected`, so a
 *   reveal feeds back -, systems.getSystemByName, movement.deleteMove - refusing like movement.js when
 *   mineSweep.isLastRowLocked, or when the last row is not this turn's - and cancelAssignThrustEvent);
 * - the Movement phase strategy (redrawMovementUI, which asks getModeState back, shipThrustUIState,
 *   selectedShip, shipIconContainer, animationStrategy, selectActiveShip), webglScene (customEvent forwards
 *   ShipMovementChanged to onMovementChanged as the strategy does), savedOrders (optional, applyPlottedMoves
 *   replaces this turn's rows), fleetListManager (optional), confirm.error, hexagon.Offset, console.warn;
 * - timers: a fake setTimeout/clearTimeout queue on a fake clock per world, fired only by the driver;
 * - $: the page's real jQuery for selectors (a `.confirm` dialog is put in and taken out of the shared
 *   jsdom), plus a recorded $.ajax whose requests (full bodies) queue up and are answered by the driver
 *   from the same seeded replies: finds, no find, null, retry/busy/logid errors, fail, refused, noRating,
 *   reload, disabled - at seeded points, while further steps are plotted and while commits wait.
 * window.fvLiveMineSweeping and window.fvMineSweep (the reload payload) are set by the driver per world.
 *
 * A seeded driver plots steps (moves, slips, "move fully" runs, non-hex rows, thrust-panel rows), undoes,
 * fires timers, answers requests, commits (readyToCommit with logged proceeds), toggles the mode, asks every
 * getter about every unit, changes phase/turn/waiting/the switch, restores from a reload payload, and calls
 * the pure helpers with random input. Results (including thrown errors), call logs (including every request
 * body), the object's state, the timer and request queues and every unit's rows are compared after each step.
 */
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery, type LegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const jq: Any = (window as Any).jQuery;

interface Stats { [k: string]: number }
interface Env { log: unknown[]; stats: Stats }
let active: Env = { log: [], stats: {} };
const note = (name: string, args: unknown[]) => { active.log.push([name, summarise(args)]); };
const bump = (k: string, n = 1) => { active.stats[k] = (active.stats[k] ?? 0) + n; };
const fn = (name: string, impl: (...a: Any[]) => unknown) =>
    ({ [name]: function (...args: Any[]) { note(name, args); return impl(...args); } })[name]!;

const HEX_TYPES = ['move', 'slipleft', 'slipright'];
const OTHER_TYPES = ['turnleft', 'turnright', 'speedchange', 'pivotleft', 'roll', 'deploy'];

interface Spec { seed: number; flaky: boolean; allowDisabled: boolean; savedOrders: boolean; fleetList: boolean; requestRender: boolean; restoreFirst: boolean }

function makeFixture(seed: number) {
    const R = createRandom(seed);
    const turn = R.int(2, 5);
    const team = R.pick<Any>([1, 1, '1']);
    const ships: Any[] = [];
    const row = (type: string, q: number, r: number, t: Any, extra: Any = {}) =>
        ({ id: -1, type, position: { q, r }, turn: t, commit: true, preturn: false, value: 0, ...extra });
    const nOwn = R.int(2, 4);
    for (let i = 0; i < nOwn; i++) {
        const q = R.int(-5, 5), r = R.int(-5, 5);
        const movement: Any[] = [row('deploy', q, r, turn - 1, { id: 1 }), row('move', q, r, turn - 1, { id: 2 })];
        if (R.chance(0.4)) movement.push(row('speedchange', q, r, turn, { id: R.pick([-1, 5]), preturn: R.chance(0.3) }));
        if (R.chance(0.15)) movement.push(row('move', q + 1, r, turn, { id: 7 })); // server row of this turn
        ships.push({
            id: R.chance(0.15) ? String(20 + i) : 20 + i, name: R.chance(0.85) ? `Ship${i}` : '', userid: R.chance(0.9) ? 1 : 2,
            mdew: R.pick<Any>([0, 1, 2, '3', undefined, 'x', 1, 2, 2, 1, 2, 3, 1, 2, 1, 3, 2, 1]), attached: R.chance(0.12) ? { 5: true } : (R.chance(0.5) ? {} : undefined),
            detached: R.chance(0.3), notActive: R.chance(0.08), movement, systems: []
        });
    }
    for (let i = 0; i < R.int(0, 2); i++) ships.push({ id: 40 + i, name: `Enemy${i}`, userid: 2, team: 2, movement: [row('move', 9, 9, turn - 1)], systems: [] });
    const blueprint: Any[] = R.chance(0.5) ? [] : [3];
    const nMines = R.pick([0, 1, 2, 3, 3, 4, 4, 5]);
    for (let i = 0; i < nMines; i++) {
        const stealth = i < 2 || R.chance(0.85) ? { name: 'mineStealth', detected: i < 2 ? blueprint : R.pick<Any>([blueprint, blueprint, undefined, ['1'], [team]]) } : null;
        ships.push({
            id: R.chance(0.2) ? String(60 + i) : 60 + i, name: `Mine${i}`, mine: true, userid: 2,
            team: i < 2 ? 2 : R.pick<Any>([2, '2', 2, 3, 1]), destroyedFlag: i > 1 && R.chance(0.1), deployTurn: i < 2 ? 1 : R.pick([0, 1, turn, turn + 1]),
            iconMissing: R.chance(0.3), movement: [row('deploy', 0, 0, 1)], systems: stealth ? [{ name: 'other' }, stealth] : [{ name: 'other' }]
        });
    }
    const gd: Any = { gameid: 4242, turn: R.chance(0.15) ? String(turn) : turn, gamephase: 2, replay: false, waiting: false, thisplayer: 1, ships, team };
    return { gd, ships, turn };
}
type Fixture = ReturnType<typeof makeFixture>;

/** One world's globals, timers and requests. */
function makeCollaborators(fx: Fixture, spec: Spec, getMS: () => Any) {
    const gd = fx.gd;
    gd.getShip = fn('gamedata.getShip', (id: Any) => fx.ships.find((s) => s.id == id) ?? null);
    gd.getMyActiveShips = fn('gamedata.getMyActiveShips', () => fx.ships.filter((s) => s.userid === gd.thisplayer && !s.mine && !s.notActive));
    gd.getPlayerTeam = fn('gamedata.getPlayerTeam', () => gd.team);

    const clock = { now: 0, nextId: 1, timers: [] as Any[] };
    const setTimeoutFake = fn('setTimeout', (f: Any, delay: Any) => {
        const id = clock.nextId++;
        clock.timers.push({ id, due: clock.now + Number(delay), f });
        return id;
    });
    const clearTimeoutFake = fn('clearTimeout', (id: Any) => { clock.timers = clock.timers.filter((t) => t.id !== id); });

    const requests: Any[] = [];
    let reqId = 0;
    const $: Any = function $(sel: Any) { note('$', [sel]); return jq(sel); };
    $.ajax = function ajax(opts: Any) {
        note('$.ajax', [opts]);
        bump('requests');
        const req: Any = { id: ++reqId, body: JSON.parse(opts.data) };
        requests.push(req);
        const p: Any = { done(cb: Any) { req.done = cb; return p; }, fail(cb: Any) { req.fail = cb; return p; } };
        return p;
    };

    const strategy: Any = {
        label: 'strategy',
        redrawMovementUI: fn('strategy.redrawMovementUI', () => { bump('redraws'); note('modeState', [getMS().getModeState(strategy.selectedShip)]); }),
        shipThrustUIState: null,
        selectedShip: fx.ships[0],
        shipIconContainer: {
            getByShip: fn('icons.getByShip', (s: Any) => s.iconMissing ? null : { consumeMovement: fn('icon.consumeMovement', () => undefined) })
        },
        animationStrategy: { update: fn('animationStrategy.update', () => undefined) },
        selectActiveShip: fn('strategy.selectActiveShip', () => undefined)
    };
    const bareStrategy: Any = { label: 'bare', redrawMovementUI: 'not a function', selectedShip: fx.ships[0] };

    const shipManager: Any = {
        isDestroyed: fn('shipManager.isDestroyed', (u: Any) => !!u.destroyedFlag),
        getTurnDeployed: fn('shipManager.getTurnDeployed', (u: Any) => u.deployTurn),
        isDetected: fn('shipManager.isDetected', (u: Any) => {
            const st = u.systems.find((s: Any) => s.name === 'mineStealth');
            return !!(st && Array.isArray(st.detected) && st.detected.indexOf(gd.team) !== -1);
        }),
        systems: { getSystemByName: fn('systems.getSystemByName', (u: Any, name: string) => u.systems.find((s: Any) => s.name === name) ?? null) },
        movement: {
            deleteMove: fn('movement.deleteMove', (ship: Any) => {
                const last = ship.movement[ship.movement.length - 1];
                if (!last || last.turn != gd.turn || last.preturn) { bump('deleteStuck'); return; }
                if (getMS().isLastRowLocked(ship)) { bump('lockedRefusals'); return; }
                ship.movement.pop();
                bump('deleted');
            }),
            cancelAssignThrustEvent: fn('movement.cancelAssignThrustEvent', (ship: Any) => {
                bump('thrustCancels');
                if (ship.movement.length && ship.movement[ship.movement.length - 1].commit === false) ship.movement.pop();
                strategy.shipThrustUIState = null;
            })
        }
    };
    const ew = { getDetectMEW: fn('ew.getDetectMEW', (s: Any) => s.mdew) };
    const webglScene: Any = {
        customEvent: fn('webglScene.customEvent', (name: string, payload: Any) => {
            if (name === 'ShipMovementChanged') getMS().onMovementChanged(payload.ship, strategy);
        })
    };
    if (spec.requestRender) webglScene.requestRender = fn('webglScene.requestRender', () => undefined);
    class Offset { q: Any; r: Any; constructor(q: Any, r: Any) { note('new Offset', [q, r]); this.q = q; this.r = r; } }
    const globals: Record<string, unknown> = {
        gamedata: gd, shipManager, ew, webglScene, hexagon: { Offset },
        confirm: { error: fn('confirm.error', () => { bump('reloads'); }) },
        fvLiveMineSweeping: true, fvMineSweep: null, $, setTimeout: setTimeoutFake, clearTimeout: clearTimeoutFake
    };
    // Always on the game page; one variant lacks the optional notice/overlay functions (legacy reads
    // savedOrders.applyPlottedMoves as a bare name, the port through window: absent, the errors differ).
    {
        globals.savedOrders = {
            ...(spec.savedOrders ? {
                showNotice: fn('savedOrders.showNotice', () => { bump('notices'); }),
                showOverlay: fn('savedOrders.showOverlay', () => undefined),
                hideOverlay: fn('savedOrders.hideOverlay', () => undefined)
            } : { showNotice: 'not a function' }),
            applyPlottedMoves: fn('savedOrders.applyPlottedMoves', (ship: Any, rows: Any[], turn: Any) => {
                bump('restoredReplaced');
                ship.movement = ship.movement.filter((m: Any) => m.turn != turn).concat(rows.map((m) => ({ ...m, position: { ...m.position } })));
            }),
            refreshMovementCaches: fn('savedOrders.refreshMovementCaches', () => undefined)
        };
    }
    if (spec.fleetList) globals.fleetListManager = { updateFleetList: fn('fleetListManager.updateFleetList', () => undefined) };
    return { globals, clock, requests, strategy, bareStrategy };
}
type Collab = ReturnType<typeof makeCollaborators>;

interface World { M: Any; set(name: string, value: unknown): void; get(name: string): Any }

function msState(M: Any) {
    return {
        turn: M.turn, units: toPlain(M.units), pending: Object.keys(M.pending), pendingValues: toPlain(M.pending), inFlight: toPlain(M.inFlight),
        timer: M.timer, retries: M.retries, waiters: (M.waiters || []).map((w: Any) => w.name), interruptedWhileWaiting: M.interruptedWhileWaiting,
        interrupting: M.interrupting, strategy: M.strategy ? (M.strategy.label ?? 'other') : M.strategy, switchedOff: M.switchedOff,
        consts: [M.DEBOUNCE_MS, M.RETRY_MS, M.MAX_RETRIES]
    };
}

function runSteps(world: World, fx: Fixture, spec: Spec, C: Collab, env: Env) {
    const R = createRandom(spec.seed * 7 + 3);
    const M = world.M;
    const gd = fx.gd;
    const own = fx.ships.filter((s) => !s.mine && Number(s.id) < 40);
    const all = fx.ships;
    let proceeds = 0;
    let confirmEl: Any = null;

    const record = (name: string, args: unknown[], out: Any) => {
        env.log.push(['step', name, summarise(args), out]);
        if ('threw' in out) bump('throws');
        env.log.push(['state', msState(M), all.map((s) => ({ id: s.id, movement: toPlain(s.movement), stealth: toPlain(s.systems) })),
            C.clock.now, C.clock.timers.map((t: Any) => [t.id, t.due, t.f && t.f.name]), C.requests.map((q: Any) => q.id),
            C.strategy.shipThrustUIState ? 'panel' : null, world.get('fvLiveMineSweeping'), toPlain(world.get('fvMineSweep'))]);
        if (M.switchedOff) bump('switchedOffSteps');
        if (M.interruptedWhileWaiting) bump('interruptedWhileWaiting');
        if (M.waiters && M.waiters.length) bump('waitingSteps');
    };
    const call = (name: string, ...args: Any[]) => {
        const out = outcome(() => M[name](...args));
        record(name, args, out);
        return out;
    };
    const strat = () => R.pick<Any>([C.strategy, C.strategy, C.strategy, undefined, C.bareStrategy]);
    const lastPos = (s: Any) => { const m = s.movement[s.movement.length - 1]; return m && m.position ? m.position : { q: 0, r: 0 }; };
    const plot = (s: Any, type: string, extra: Any = {}) => {
        const p = lastPos(s);
        const hex = HEX_TYPES.includes(type);
        s.movement.push({ id: -1, type, position: { q: p.q + (hex ? R.int(-1, 1) : 0), r: p.r + (hex ? R.int(-1, 1) : 0) }, turn: gd.turn, commit: true, preturn: false, value: 0, ...extra });
    };
    const payloadRows = (s: Any) => {
        const rows = s.movement.filter((m: Any) => m.turn == gd.turn).map((m: Any) => ({ ...m, position: { ...m.position } }));
        if (R.chance(0.5)) for (let k = R.int(1, 3); k > 0; k--) rows.push({ id: -1, type: R.pick(HEX_TYPES), position: { q: R.int(-4, 4), r: R.int(-4, 4) }, turn: gd.turn, commit: true, preturn: false });
        if (R.chance(0.3)) rows.splice(R.int(0, rows.length), 0, R.pick<Any>([{ id: 3, type: 'move', turn: gd.turn, position: { q: 1, r: 1 } }, { id: -1, type: 'move', turn: gd.turn, preturn: true, position: { q: 2, r: 0 } },
            { id: -1, type: 'move', turn: gd.turn, commit: false, position: { q: 0, r: 2 } }, null, { id: -1, type: 'move', turn: Number(gd.turn) - 1, position: { q: 5, r: 5 } }]));
        return rows;
    };
    const restore = () => {
        const ships: Any = {};
        for (const s of all.filter((x) => !x.mine && R.chance(0.7))) {
            ships[s.id] = { hexes: R.pick<Any>([1, 2, 3, '2', 0, undefined, 5]), moves: R.chance(0.9) ? payloadRows(s) : 'bad' };
        }
        world.set('fvMineSweep', R.chance(0.9) ? { turn: R.pick<Any>([gd.turn, gd.turn, String(gd.turn), Number(gd.turn) - 1]), ships: R.chance(0.95) ? ships : undefined } : null);
        const g = R.pick<Any>([gd, gd, gd, { gameid: 0 }, null, { gameid: 4242, turn: gd.turn, gamephase: 3 }]);
        call('onStrategyActivated', g, R.pick<Any>([C.strategy, C.strategy, undefined]));
    };
    const reply = (force?: string) => {
        if (!C.requests.length) return;
        const i = R.chance(0.7) ? 0 : R.int(0, C.requests.length - 1);
        const req = C.requests.splice(i, 1)[0];
        const moves = JSON.parse(req.body.moves);
        const hexes = moves.filter((m: Any) => HEX_TYPES.includes(m.type) && m.commit !== false).length;
        const mines = all.filter((s) => s.mine);
        const finalV = R.pick<Any>([hexes, hexes, hexes, hexes, hexes - 1, String(hexes), 0, undefined, hexes + 2]);
        const found = () => Array.from({ length: R.pick([1, 1, 1, 2]) }, () => ({ id: mines.length && R.chance(0.85) ? R.pick(mines).id : 999, q: R.pick<Any>([R.int(-5, 5), '3']), r: R.int(-5, 5), f: R.pick<Any>([0, 3, '2', undefined]) }));
        const kinds = ['ok', 'ok', 'ok', 'ok', 'ok', 'ok', 'find', 'find', 'find', 'find', 'null', 'retry', 'retry', 'busy', 'logid', 'fail', 'fail', 'refused', 'refused', 'noRating', 'reload', 'disabled'];
        let kind = R.pick(kinds);
        if (spec.flaky && R.chance(0.85)) kind = R.pick(['retry', 'fail', 'busy']);
        if (kind === 'disabled' && !spec.allowDisabled) kind = 'ok';
        if (force) kind = force;
        bump(`reply.${kind}`);
        const body: Any = {
            ok: { final: finalV, found: R.chance(0.2) ? [] : (R.chance(0.1) ? 'none' : undefined) },
            find: { final: finalV, found: found() },
            null: null,
            retry: { error: 'Try again', retry: true },
            busy: { error: 'Busy', busy: 1 },
            logid: { error: 'Logged <b>x</b>', logid: 77 },
            refused: { error: 'Not a path' },
            noRating: { final: finalV, noRating: true },
            reload: { error: 'Out of step <i>&</i>', reload: true },
            disabled: { error: 'Off', disabled: true },
            fail: null
        }[kind];
        if (['retry', 'busy', 'logid', 'fail'].includes(kind) && M.retries >= M.MAX_RETRIES && !M.waiters.length) bump('retriesExhausted');
        if (gd.waiting || Number(gd.gamephase) !== 2 || M.turn !== Number(gd.turn)) bump('staleReplies');
        const before = all.map((s) => s.movement.length);
        const out = outcome(() => (kind === 'fail' ? req.fail() : req.done(body)));
        record('reply', [kind, req.id, body], out);
        if (all.some((s, k) => s.movement.length < before[k]!)) bump('interrupts');
        if (kind === 'find') bump('findsDelivered');
    };
    const tick = (ms: number) => {
        const until = C.clock.now + ms;
        for (let guard = 0; guard < 20; guard++) {
            const due = C.clock.timers.filter((t: Any) => t.due <= until).sort((a: Any, b: Any) => a.due - b.due || a.id - b.id)[0];
            if (!due) break;
            C.clock.timers = C.clock.timers.filter((t: Any) => t !== due);
            C.clock.now = due.due;
            bump('timersFired');
            const out = outcome(() => due.f());
            record('timer', [due.id, due.f && due.f.name], out);
        }
        C.clock.now = until;
    };

    if (spec.restoreFirst) restore();
    for (const s of own) if (R.chance(0.8)) call('toggleMode', s);

    const STEPS = 250;
    for (let n = 0; n < STEPS; n++) {
        const s = R.pick(own);
        if ((gd.waiting || gd.replay || Number(gd.gamephase) !== 2 || world.get('fvLiveMineSweeping') !== true) && R.chance(0.15)) {
            gd.waiting = false; gd.replay = false; gd.gamephase = 2; world.set('fvLiveMineSweeping', true);
            record('normal', [], { ok: null });
        }
        const roll = R.int(0, 99);
        if (roll < 20) {
            plot(s, R.pick(HEX_TYPES));
            call('onMovementChanged', s, strat());
        } else if (roll < 25) {
            for (let k = R.int(2, 5); k > 0; k--) plot(s, R.pick([...HEX_TYPES, 'move', 'move', 'turnleft']));
            call('onMovementChanged', s, strat());
        } else if (roll < 30) {
            plot(s, R.pick(OTHER_TYPES), R.chance(0.1) ? { commit: false } : {});
            call('onMovementChanged', s, strat());
        } else if (roll < 37) {
            outcome(() => C.globals.shipManager && (C.globals.shipManager as Any).movement.deleteMove(s));
            call('onMovementChanged', s, strat());
        } else if (roll < 48) {
            tick(R.pick([100, 399, 400, 401, 1000, 2499, 2500, 3000, 9000]));
        } else if (roll < 62) {
            if (spec.flaky && R.chance(0.25)) {
                // A run of failures with nothing plotted between them: the retries run out.
                for (let k = 0; k < 5; k++) { reply(R.pick(['retry', 'fail', 'busy', 'logid'])); tick(2500); }
            } else reply();
        } else if (roll < 67) {
            const k = ++proceeds;
            const proceed = fn(`proceed${k}`, () => { bump('released'); if (k % 4 === 0) gd.waiting = true; });
            call('readyToCommit', proceed);
        } else if (roll < 75) {
            const q = R.pick(['getModeState', 'isLastRowLocked', 'isLastRowSweptStep', 'hasLockedRows', 'lockIndex', 'canSweep', 'isSweeper', 'lockedHexes', 'hexRows', 'isLive', 'hasUnfoundEnemyMine']);
            for (const x of all) call(q, x);
            if (R.chance(0.1)) call(q, R.pick<Any>([null, undefined, { id: 99, movement: null }]));
        } else if (roll < 78) {
            call('toggleMode', s);
        } else if (roll < 81) {
            if (C.strategy.shipThrustUIState) {
                const p = C.strategy.shipThrustUIState.ship;
                const last = p.movement[p.movement.length - 1];
                if (last && last.commit === false && R.chance(0.6)) last.commit = true; else if (last && last.commit === false) p.movement.pop();
                C.strategy.shipThrustUIState = null;
                call('onMovementChanged', p, C.strategy);
            } else {
                plot(s, R.pick(['speedchange', 'move', 'slipleft']), { commit: false });
                C.strategy.shipThrustUIState = { ship: s };
                C.strategy.selectedShip = R.chance(0.7) ? s : R.pick(all);
                call('onMovementChanged', s, C.strategy);
            }
        } else if (roll < 83) {
            if (confirmEl) { confirmEl.remove(); confirmEl = null; } else { confirmEl = jq('<div class="confirm"></div>').appendTo(document.body); }
            record('confirmDialog', [!!confirmEl], { ok: null });
        } else if (roll < 85) {
            C.strategy.selectedShip = R.pick<Any>([...all, null, { id: 1, movement: null }]);
            record('select', [C.strategy.selectedShip], { ok: null });
        } else if (roll < 88) {
            const what = R.pick(['waiting', 'unwait', 'unwait', 'phase3', 'phase2', 'phase2', 'replay', 'unreplay', 'mdew', 'attach', 'active']);
            if (what === 'waiting') gd.waiting = true;
            if (what === 'unwait') gd.waiting = false;
            if (what === 'phase3') gd.gamephase = R.pick<Any>([3, 1]);
            if (what === 'phase2') gd.gamephase = R.pick<Any>([2, '2']);
            if (what === 'replay') gd.replay = true;
            if (what === 'unreplay') gd.replay = false;
            if (what === 'mdew') s.mdew = R.pick<Any>([0, 2, '1', null]);
            if (what === 'attach') s.attached = R.pick<Any>([{}, { 1: 1 }, undefined]);
            if (what === 'active') s.notActive = !s.notActive;
            record('world', [what, s], { ok: null });
        } else if (roll < 89) {
            world.set('fvLiveMineSweeping', R.pick<Any>([true, true, false, 'true']));
            record('live', [], { ok: null });
        } else if (roll < 90) {
            gd.turn = Number(gd.turn) + 1; gd.waiting = false; gd.gamephase = 2;
            for (const x of own) x.notActive = false;
            record('nextTurn', [gd.turn], { ok: null });
            for (const x of own) if (R.chance(0.8)) call('toggleMode', x);
        } else if (roll < 92) {
            restore();
        } else if (roll < 94) {
            const rows = R.chance(0.8) ? payloadRows(s) : R.pick<Any>([null, 'x', [null]]);
            const which = R.pick(['playerRows', 'hexPositions', 'beginsWith']);
            if (which === 'playerRows') call('playerRows', rows, R.pick<Any>([gd.turn, String(gd.turn), 1]));
            else if (which === 'hexPositions') call('hexPositions', rows, R.pick<Any>([gd.turn, String(gd.turn), 1]));
            else {
                const a = Array.from({ length: R.int(0, 4) }, () => R.pick(['1,1', '2,0', '0,2']));
                const b = R.chance(0.5) ? a.slice(0, R.int(0, a.length)) : Array.from({ length: R.int(0, 4) }, () => R.pick(['1,1', '2,0', '0,2']));
                call('beginsWith', a, b, R.int(-1, 5));
            }
        } else if (roll < 96) {
            call(R.pick(['flush', 'settle', 'redrawUI', 'showOverlay', 'hideOverlay']));
        } else if (roll < 97 && R.chance(0.5)) {
            // A mine the team lost track of (the next load masks it again): something left to find.
            const mine = R.pick(all);
            const st = mine.mine && mine.systems.find((x: Any) => x.name === 'mineStealth');
            if (st) st.detected = R.pick<Any>([[], [3], undefined]);
            record('remask', [mine], { ok: null });
        } else if (roll < 97) {
            call('escape', R.pick<Any>(['<b>x</b>', 'a & b', 5, null]));
        } else if (roll < 98) {
            call('notify', s, R.pick([1, 2, 3]));
        } else {
            call('interrupt', s);
        }
    }
    // Drain: let every timer and answer come in, then commit once more.
    for (let k = 0; k < 12; k++) { tick(3000); reply(); }
    call('readyToCommit', fn('proceedLast', () => { bump('released'); }));
    for (let k = 0; k < 6; k++) { tick(3000); reply(); }
    if (confirmEl) confirmEl.remove();
}

const GLOBAL_KEYS = ['gamedata', 'shipManager', 'ew', 'webglScene', 'hexagon', 'confirm', 'savedOrders', 'fleetListManager', 'fvLiveMineSweeping', 'fvMineSweep', '$', 'setTimeout', 'clearTimeout', 'mineSweep'];

interface Result { log: unknown[]; stats: Stats; shape: unknown }

function withWarn<T>(f: () => T): T {
    const warn = console.warn;
    console.warn = fn('console.warn', () => undefined) as Any;
    try { return f(); } finally { console.warn = warn; }
}

function runLegacy(spec: Spec): Result {
    const env: Env = { log: [], stats: {} };
    active = env;
    const fx = makeFixture(spec.seed);
    let W: LegacyWorld = {};
    const C = makeCollaborators(fx, spec, () => W.mineSweep);
    W = createLegacyWorld(['client/mineSweep.js'], C.globals);
    const shape = { keys: forInKeys(W.mineSweep), plain: toPlain(W.mineSweep) };
    const world: World = { M: W.mineSweep, set: (k, v) => { W[k] = v; }, get: (k) => W[k] };
    withWarn(() => runSteps(world, fx, spec, C, env));
    return { log: env.log, stats: env.stats, shape };
}

function runTs(spec: Spec): Result {
    const env: Env = { log: [], stats: {} };
    active = env;
    const fx = makeFixture(spec.seed);
    const w = window as Any;
    const g = globalThis as Any;
    const C = makeCollaborators(fx, spec, () => w.mineSweep);
    const saved = new Map<string, PropertyDescriptor | undefined>();
    for (const k of GLOBAL_KEYS) { saved.set('w:' + k, Object.getOwnPropertyDescriptor(w, k)); saved.set('g:' + k, Object.getOwnPropertyDescriptor(g, k)); }
    const set = (k: string, v: unknown) => { for (const obj of [w, g]) Object.defineProperty(obj, k, { value: v, configurable: true, writable: true, enumerable: true }); };
    try {
        for (const k of GLOBAL_KEYS) {
            if (k in C.globals) set(k, C.globals[k]);
            else for (const obj of [w, g]) delete obj[k];
        }
        loadPortedFiles(['client/mineSweep.js'], window);
        const shape = { keys: forInKeys(w.mineSweep), plain: toPlain(w.mineSweep) };
        const world: World = { M: w.mineSweep, set, get: (k) => w[k] };
        withWarn(() => runSteps(world, fx, spec, C, env));
        return { log: env.log, stats: env.stats, shape };
    } finally {
        for (const k of GLOBAL_KEYS) {
            for (const [obj, tag] of [[w, 'w:'], [g, 'g:']] as const) {
                const d = saved.get(tag + k);
                if (d) Object.defineProperty(obj, k, d); else delete obj[k];
            }
        }
    }
}

const SPECS: Spec[] = Array.from({ length: Number(process.env.MS_N || 80) }, (_, i) => ({
    seed: 9101 + i * 37, flaky: i % 4 === 1, allowDisabled: i % 4 === 3, savedOrders: i % 6 !== 5, fleetList: i % 3 !== 0,
    requestRender: i % 2 === 0, restoreFirst: i % 3 === 1
}));

const total: Stats = {};
const methodsCalled = new Map<string, number>();
const throwMsgs = new Map<string, number>();

describe('client/mineSweep.js (window.mineSweep)', () => {
    it('publishes the same members, in the same order, with the same names', () => {
        const legacy = runLegacy(SPECS[0]!);
        const ts = runTs(SPECS[0]!);
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).keys.length).toBe(46);
    });

    describe.each(SPECS.map((s) => [`seed ${s.seed}${s.flaky ? ' flaky' : ''}${s.allowDisabled ? ' disabling' : ''}`, s] as const))('%s', (_label, spec) => {
        it('gives the same results, call logs, state and rows after every step', () => {
            const legacy = runLegacy(spec);
            const ts = runTs(spec);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
            for (const [k, v] of Object.entries(legacy.stats)) total[k] = (total[k] ?? 0) + v;
            for (const e of legacy.log as Any[]) if (e[0] === 'step') {
                methodsCalled.set(e[1], (methodsCalled.get(e[1]) ?? 0) + 1);
                if ('threw' in e[3]) throwMsgs.set(`${e[1]}: ${e[3].threw}`, (throwMsgs.get(`${e[1]}: ${e[3].threw}`) ?? 0) + 1);
            }
            total.steps = (total.steps ?? 0) + (legacy.log as Any[]).filter((e) => e[0] === 'step').length;
            total.log = (total.log ?? 0) + legacy.log.length;
        });
    });

    it('guards: requests, finds, interrupts, retries, waiters, refusals, switch-off and restores are all reached', () => {
        if (process.env.MS_STATS) console.info(JSON.stringify(total), JSON.stringify([...methodsCalled]), JSON.stringify([...throwMsgs]));
        const MIN: Record<string, number> = {
            requests: 550, findsDelivered: 50, interrupts: 15, 'reply.retry': 100, 'reply.fail': 110, 'reply.refused': 25, 'reply.noRating': 8,
            'reply.reload': 15, 'reply.disabled': 4, 'reply.busy': 80, 'reply.logid': 40, 'reply.null': 12, released: 170, lockedRefusals: 90, deleteStuck: 100,
            deleted: 1000, switchedOffSteps: 1000, reloads: 15, notices: 160, restoredReplaced: 50, thrustCancels: 6, timersFired: 430, redraws: 160,
            interruptedWhileWaiting: 120, waitingSteps: 2500, retriesExhausted: 30, staleReplies: 5
        };
        for (const [k, n] of Object.entries(MIN)) expect.soft(total[k] ?? 0, k).toBeGreaterThanOrEqual(n);
        expect.soft(total.throws ?? 0, 'throws').toBeLessThan((total.steps ?? 0) / 50);
        for (const m of ['onStrategyActivated', 'readyToCommit', 'toggleMode', 'getModeState', 'playerRows', 'hexPositions', 'beginsWith', 'interrupt', 'notify', 'escape'])
            expect.soft(methodsCalled.get(m) ?? 0, m).toBeGreaterThanOrEqual(10);
    });
});
