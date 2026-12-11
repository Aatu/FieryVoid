/**
 * Legacy vs TS: client/UI/shipMovement.js (window.UI.shipMovement, the movement icons around a ship) and
 * client/ShipMovementCallbacks.js (the handler class the icons call).
 *
 * Both files are loaded for real into each world (the legacy sandbox; the port through loadPortedFiles), and the
 * handler the UI is given is usually a real ShipMovementCallbacks of the same world, so a click goes icon -> UI ->
 * callbacks -> shipManager.movement. Everything else is a recorder built per world from the same seeded answers
 * (support/recorder): shipManager.movement's many can* / is* / get* questions (true and false, at a per-step rate
 * from never to always), its do* orders (deleteMove takes a row off now and then, so "undo all" loops end),
 * shipManager.getShipDoMAngle / getShipHeadingAngle (around the 90 / 270 flips), gamedata (gamephase, getShip),
 * weaponManager.canCombatTurn, mineSweep (optional) and officers (optional), mathlib (deterministic answers), and a
 * recorded handler for some draws. Hand-written and logged: graphics (getCanvas hands out a recording 2D context
 * per canvas id, so tints and the Charge crosshair compare as draw calls), Image (a real jsdom <img> per call,
 * whose load the driver fires later, in order), matchMedia (touch layout or not), console.log, the global `event`
 * (left / right click, or none), an optional global cancelEvent, jQuery's `:hover` (seeded) and Date (one fake
 * clock, stepped by the driver around checkUITimeout's 100 ms).
 *
 * The page's real jQuery and jsdom DOM are shared; each run rebuilds game.php's #shipMovementUI (plus, at times, a
 * .confirm dialog and #movetooltip), then a seeded driver draws the UI for seeded ships and phases, fires image
 * loads, dispatches real DOM events on the icons (click, touchstart, contextmenu, mousedown...), calls every
 * UI.shipMovement method and every ShipMovementCallbacks prototype method directly, and steps the clock. After every
 * step: the result or thrown error, the DOM, each icon's .data('movement-type'), the object's non-function fields,
 * the fake event and the ships. Compared entry by entry, with the call logs between.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { createRecorder, summarise } from './support/recorder';
import { createRandom } from './support/random';
import { createRecordingContext } from './support/recordingContext';
import { SHIP_MOVEMENT_MARKUP } from './support/shipMovementMarkup';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const jq: Any = (window as Any).jQuery;
jq.fx.off = true;

const FILES = ['client/ShipMovementCallbacks.js', 'client/UI/shipMovement.js'];

const ICON_IDS = [...SHIP_MOVEMENT_MARKUP.matchAll(/<div id="([A-Za-z]+)"/g)].map((m) => m[1]!).filter((id) => id !== 'shipMovementUI');

const BOOL_QUERIES = ['canMove', 'canChangeSpeed', 'canCompleteExtendedTurn', 'isChargeSnap', 'canTurn', 'canSlip', 'canTurnIntoPivot',
    'canGraviticTurn', 'isRedlinePivotNext', 'canPivot', 'isEndingPivot', 'canRotate', 'canRoll', 'isRollingForIcon', 'canEmergencyRoll',
    'canDetach', 'canEvade', 'canHalfPhase', 'canContract', 'canBeginExtendedTurn', 'canGravRotate'];
const LOOP_QUERIES = ['canJink', 'canCancelMove'];
const ORDERS = ['doDetach', 'doJink', 'doEvade', 'doHalfPhase', 'toggleCharge', 'doGravRotate', 'toggleRedline', 'doContraction', 'changeSpeed',
    'doRoll', 'doEmergencyRoll', 'doPivot', 'pickRotation', 'doSlip', 'doTurn', 'doBeginExtendedTurn', 'doCompleteExtendedTurn', 'doGraviticTurn',
    'doMoveFully', 'doMove', 'doIntoPivotTurn'];

interface Spec { seed: number; mineSweep: boolean; officers: boolean; cancelEvent: boolean; rounds: number }
interface Env { log: unknown[]; stats: Record<string, number>; images: Any[]; p: number; loopBudget: number; touch: boolean; hover: boolean }

let active: Env = newEnv();
function newEnv(): Env { return { log: [], stats: {}, images: [], p: 0.5, loopBudget: 30, touch: false, hover: false }; }
const bump = (k: string) => { active.stats[k] = (active.stats[k] ?? 0) + 1; };
const logFn = (name: string, impl: (...a: Any[]) => unknown = () => undefined) =>
    ({ [name]: function (...args: Any[]) { active.log.push([name, summarise(args)]); return impl(...args); } })[name]!;

// jsdom never matches :hover; the label refresh behind it is driven by a seeded answer instead.
const realIs = jq.fn.is;
jq.fn.is = function (this: Any, sel: Any) {
    if (sel === ':hover') { active.log.push(['is:hover', this[0] ? this[0].id : null, active.hover]); return active.hover; }
    return realIs.call(this, sel);
};

function makeFixture(seed: number) {
    const R = createRandom(seed);
    const turn = R.int(1, 6);
    const ships: Any[] = [];
    const n = R.int(3, 6);
    for (let i = 0; i < n; i++) {
        const rows = Array.from({ length: R.pick([1, 1, 2, 3, 5]) }, (_, k) => ({ id: k, turn, type: R.pick(['move', 'turnleft', 'speedchange']), x: R.int(-500, 500), y: R.int(-500, 500) }));
        const ship: Any = { id: 300 + i, name: `Ship ${i}`, flight: R.chance(0.3), base: R.chance(0.25), movement: i === n - 1 && R.chance(0.3) ? [] : rows };
        if (R.chance(0.6)) ship.deploymove = { speed: R.int(0, 9) };
        ships.push(ship);
    }
    return { ships, turn };
}
type Fixture = ReturnType<typeof makeFixture>;

/** One world's collaborators: a recorder for the legacy managers, and the hand-written stubs. */
function makeCollaborators(fx: Fixture, spec: Spec, env: Env) {
    const A = createRandom(spec.seed * 7 + 3); // the answers' own stream, consumed in call order
    const b = (name: string) => () => { const v = A.chance(env.p); bump(`${name}:${v}`); return v; };
    const loopy = (name: string) => () => { const v = env.loopBudget-- > 0 && A.chance(Math.min(env.p, 0.8)); bump(`${name}:${v}`); return v; };
    const pickAns = <T>(name: string, items: readonly T[]) => () => { const v = A.pick(items); bump(`${name}:${String(v)}`); return v; };
    const answers: Record<string, unknown> = {
        'gamedata.gamephase': 2,
        'gamedata.turn': fx.turn,
        'gamedata.getShip()': (id: Any) => (A.chance(0.8) ? fx.ships.find((s) => s.id == id) ?? null : null),
        'weaponManager.canCombatTurn()': b('canCombatTurn'),
        'shipManager.getShipDoMAngle()': pickAns('DoM', [0, 30, 60, 89, 90, 91, 180, 269, 270, 271, 300, 359]),
        'shipManager.getShipHeadingAngle()': pickAns('heading', [0, 60, 120, 180, 240, 300]),
        'shipManager.movement.getRemainingMovement()': pickAns('remaining', [0, 3, 7, '<b>9</b>']),
        'shipManager.movement.getJinking()': pickAns('jinking', [0, 1, 4]),
        'shipManager.movement.getContraction()': pickAns('contraction', [0, 2, 5]),
        'shipManager.movement.getOwedExtendedTurn()': pickAns('owed', [{ type: 'extendTurnRight' }, { type: 'extendTurnLeft' }, { type: 'other' }]),
        'shipManager.movement.getChargeState()': pickAns('chargeState', [null, undefined, 'off', 'picking', 'on', 'locked', 'off', 'on']),
        'shipManager.movement.getChargeRow()': () => (A.chance(0.6) ? { value: A.pick([300, 301, 302, 999]) } : null),
        'shipManager.movement.getGravRotateState()': pickAns('gravState', [null, 'ready', 'done', 'ready', 'done']),
        'shipManager.movement.getGravRotateRow()': () => (A.chance(0.6) ? { value: A.int(1, 6) } : null),
        'shipManager.movement.getRedlineState()': pickAns('redlineState', [null, 'ready', 'on', 'locked', 'cooling', 'ready']),
        'shipManager.movement.deleteMove()': (ship: Any) => { if (ship && ship.movement && ship.movement.length > 1 && A.chance(0.6)) ship.movement.pop(); },
        'mineSweep.getModeState()': pickAns('mineState', [null, 'off', 'on', 'locked', 'unavailable', 'off', 'on']),
        'officers.warLeaderState()': pickAns('warState', [null, 'off', 'picking', 'wrath', 'glory', 'wrathDone', 'gloryDone']),
        'officers.warLeaderNamed()': () => ({ wrath: A.pick([undefined, 300, 301, 999]), glory: A.pick([undefined, 302, 303]) }),
        'officers.redlineThrustBonus()': () => A.pick([0, 2, 5]),
        'mathlib.addToDirection()': (a: Any, d: Any) => { const r = (Number(a) + Number(d)) % 360; return r < 0 ? r + 360 : r; },
        'mathlib.getPointInDirection()': (dis: Any, angle: Any, x: Any, y: Any) => {
            const rad = (Number(angle) * Math.PI) / 180;
            return { x: Math.round((Number(x) + Number(dis) * Math.cos(rad)) * 1000) / 1000, y: Math.round((Number(y) + Number(dis) * Math.sin(rad)) * 1000) / 1000 };
        }
    };
    for (const q of BOOL_QUERIES) answers[`shipManager.movement.${q}()`] = b(q);
    for (const q of LOOP_QUERIES) answers[`shipManager.movement.${q}()`] = loopy(q);
    for (const o of ORDERS) answers[`shipManager.movement.${o}()`] = () => { bump(`order:${o}`); return undefined; };
    answers['mineSweep.toggleMode()'] = () => { bump('order:toggleMode'); };
    answers['officers.toggleWarLeaderPick()'] = () => { bump('order:toggleWarLeaderPick'); };
    //The Graviton rotate asks first (DouglasChanges sync 2026-12-08): Confirm, Cancel, or the dialog left open (a second click is then ignored).
    answers['confirm.confirm()'] = (_msg: Any, yes: Any, no: Any) => {
        const k = A.pick(['yes', 'no', 'yes', 'no', 'yes', 'no', 'open']); //'open' rare: it blocks the rotate for the rest of the run
        bump(`gravConfirm:${k}`);
        if (k === 'yes') yes(); else if (k === 'no') no();
    };
    answers['moveLock.escape()'] = (t: Any) => String(t).replace(/</g, '&lt;');
    const make = createRecorder(env.log, answers);

    const ctxs = new Map<string, Any>();
    const names = new Map<Any, string>();
    const graphics = {
        getCanvas: logFn('graphics.getCanvas', (id: Any) => {
            if (!ctxs.has(id)) {
                const ctx: Any = createRecordingContext(env.log, `ctx:${id}`);
                const el = document.getElementById(String(id)) as HTMLCanvasElement | null;
                ctx.canvas = { width: el ? el.width : 0, height: el ? el.height : 0 };
                ctxs.set(id, ctx);
                names.set(ctx, String(id));
            }
            return ctxs.get(id);
        }),
        clearSmallCanvas: (c: Any) => { env.log.push(['graphics.clearSmallCanvas', names.get(c) ?? '?']); },
        drawAndRotate: (c: Any, w: Any, h: Any, iw: Any, ih: Any, angle: Any, img: Any) => {
            bump('drawAndRotate');
            env.log.push(['graphics.drawAndRotate', names.get(c) ?? '?', w, h, iw, ih, angle, img && img.getAttribute ? img.getAttribute('src') : summarise(img)]);
        }
    };
    const FakeImage = function Image() {
        const img = document.createElement('img');
        env.images.push(img);
        env.log.push(['new Image', env.images.length]);
        return img;
    };
    const globals: Record<string, unknown> = {
        shipManager: make('shipManager'), gamedata: make('gamedata'), weaponManager: make('weaponManager'), mathlib: make('mathlib'), graphics,
        Image: FakeImage,
        matchMedia: logFn('matchMedia', () => ({ matches: env.touch })),
        event: { which: 1 }
    };
    if (spec.mineSweep) globals.mineSweep = make('mineSweep');
    if (spec.officers) globals.officers = make('officers');
    if (spec.cancelEvent) globals.cancelEvent = logFn('cancelEvent');
    globals.confirm = make('confirm');
    if (spec.seed % 3 !== 0) globals.moveLock = make('moveLock'); //absent on some seeds: the confirm text then names no ship
    return { globals, make, answers };
}

/** A stand-in handler logging each call by name, with the event by its type and target (not jQuery's guid). */
function recordedHandler(env: Env) {
    const evt = (e: Any) => (e && typeof e === 'object' && 'stopPropagation' in e
        ? { type: e.type, target: e.currentTarget ? e.currentTarget.id : null, which: e.which, jq: !!e.originalEvent } : summarise(e));
    return new Proxy({}, {
        get(_t, key) {
            if (typeof key === 'symbol') return undefined;
            return (...args: Any[]) => { env.log.push(['handler.' + key, args.map(evt)]); bump(`handler:${key}`); };
        }
    });
}

function fakeEvent(R: ReturnType<typeof createRandom>, which: Any) {
    const e: Any = { which, type: R.pick(['click', 'touchstart', 'contextmenu']) };
    e.stopPropagation = logFn('e.stopPropagation');
    e.preventDefault = logFn('e.preventDefault');
    return e;
}

const POSITIONS = [{ x: 10, y: 20 }, { x: 10, y: 20 }, { x: 0, y: 0 }, { x: -35.5, y: 120 }];
const HEADINGS = [0, 0, 60, 90, 270, -30];

function setupDom(R: ReturnType<typeof createRandom>) {
    document.body.innerHTML = `<div id="host">${SHIP_MOVEMENT_MARKUP}</div>`;
    if (R.chance(0.5)) jq('body').append('<div id="movetooltip"><span class="movementType">old</span></div>');
}

const iconState = () => ICON_IDS.map((id) => {
    const el = jq('#' + id);
    return [id, el.data('movement-type')];
});

interface World { S: Any; SMC: Any; set: (k: string, v: unknown) => void }

function runSteps(world: World, fx: Fixture, spec: Spec, C: ReturnType<typeof makeCollaborators>, env: Env) {
    const R = createRandom(spec.seed);
    const S = world.S;
    const ships = fx.ships;
    let lastEvent: Any = null;
    const fields = () => Object.fromEntries(Object.keys(S).filter((k) => typeof S[k] !== 'function').map((k) => {
        const v = S[k];
        if (v && v.jquery) return [k, `$(${v.length}:${v[0] ? v[0].id : ''})`];
        return [k, summarise(v)];
    }));
    const snap = () => [document.body.innerHTML, iconState(), fields(), toPlain(ships), lastEvent ? summarise({ ...lastEvent, stopPropagation: 0, preventDefault: 0 }) : null, env.images.length,
        ICON_IDS.map((id) => { const el = document.getElementById(id); return el ? el.style.display : 'missing'; })];
    const fix = (o: Any) => ('threw' in o ? { threw: String(o.threw).replace(/window\./g, '') } : o);
    const record = (what: unknown, f: () => unknown) => { const o = fix(outcome(f)); if ('threw' in o) bump('throws'); env.log.push(['step', what, o, snap()]); };
    const setEvent = () => {
        const which = R.pick<Any>([1, 1, 3, 3, 2, 'none']);
        const ev = which === 'none' ? undefined : { which };
        world.set('event', ev);
        return which;
    };
    const newHandler = () => {
        const kind = R.pick(['real', 'real', 'real', 'real', 'real', 'real', 'real', 'recorder', 'recorder', 'recorder', 'recorder', 'none']);
        if (kind === 'real') return new world.SMC(R.pick(ships), logFn('updateCallback'));
        if (kind === 'recorder') return recordedHandler(env);
        return undefined;
    };
    const fireImages = () => {
        const imgs = env.images.splice(0, env.images.length);
        record(['fire images', imgs.length], () => { for (const img of imgs) img.dispatchEvent(new Event('load')); });
    };
    const tick = () => { vi.setSystemTime(Date.now() + R.pick([0, 1, 50, 99, 100, 101, 250, 5000])); };
    const events = () => ICON_IDS.map((id) => {
        const ev = jq._data(document.getElementById(id), 'events') || {};
        return [id, Object.keys(ev).map((t) => [t, ev[t].map((h: Any) => h.handler.name)])];
    });

    const UI_ARGS: Record<string, () => unknown[]> = {
        drawShipMovementUI: () => [R.pick(ships), newHandler()],
        drawExtendedTurnIcons: () => [R.pick(ships), R.chance(0.5), R.pick<Any>([true, false, null]), { x: 400, y: 400 }, 40, R.pick([84, 56]), R.pick([0, 60, 300]), 0],
        drawMinesweepIcon: () => [R.pick(ships), { x: 400, y: 400 }, R.pick([84, 100]), R.pick([180, 0])],
        drawChargeIcon: () => [R.pick(ships), { x: 400, y: 400 }, 180],
        drawWarLeaderIcon: () => [R.pick(ships), { x: 400, y: 400 }, 180],
        drawGravRotateIcon: () => [R.pick(ships), { x: 400, y: 400 }, 180],
        drawRedlineIcon: () => [R.pick(ships), { x: 400, y: 400 }, 61, 180],
        pivotArrowTint: () => [jq(R.pick(['#pivotleft', '#pivotright'])), R.chance(0.5), R.pick(['Pivot Left', 'Pivot Right'])],
        turnArrowTint: () => [jq(R.pick(['#turnleft', '#turnright'])), R.chance(0.5), R.pick(['Turn Left', 'Turn Right'])],
        drawChargeReticle: () => [createRecordingContext(env.log, 'reticle'), R.pick([40, 34, 17])],
        reposition: () => [R.pick(POSITIONS), R.pick(HEADINGS)],
        drawUIimage: () => [(C.globals.graphics as Any).getCanvas(R.pick(['rollcanvas', 'chargecanvas'])), 'img/x.png', R.pick([16, 40]), R.pick([0, 90]), R.pick([16, 40]), R.pick([undefined, '#ff0000']), R.pick([undefined, S.drawChargeReticle])],
        drawUIElement: () => [jq('#' + R.pick(ICON_IDS)), 400, 400, R.pick([16, 40]), R.pick([56, 84]), R.pick([0, 90, 180, 300]), 'img/y.png', R.pick(['movecanvas', 'jinkcanvas']), 0, R.pick([undefined, 40]), R.pick([undefined, '#00ff00']), undefined],
        eventmask: () => [fakeEvent(R, 1)],
        pivotCallback: () => [fakeEvent(R, 1), R.chance(0.5)],
        rotateCallback: () => [fakeEvent(R, 1), R.chance(0.5)],
        slipCallback: () => [fakeEvent(R, 1), R.chance(0.5)],
        turnCallback: () => [fakeEvent(R, 1), R.chance(0.5)],
        graviticTurnCallback: () => [fakeEvent(R, 1), R.chance(0.5)]
    };
    const uiMethods = Object.keys(S).filter((k) => typeof S[k] === 'function');
    const smcMethods = Object.keys(world.SMC.prototype);

    const phase = () => {
        C.answers['gamedata.gamephase'] = R.pick<Any>([-1, -1, 1, 2, 2, 2, 3, 3, '2', 4]);
        env.p = R.pick([0, 0.3, 0.5, 0.5, 0.7, 1]);
        env.touch = R.chance(0.4);
        env.hover = R.chance(0.3);
    };

    record(['first draw'], () => { phase(); env.p = 1; return S.drawShipMovementUI(ships[0], new world.SMC(ships[0], logFn('updateCallback'))); });
    env.log.push(['events', events()]);
    fireImages();
    for (let round = 0; round < spec.rounds; round++) {
        env.loopBudget = 30;
        tick();
        const roll = R.next();
        if (roll < 0.2) {
            phase();
            const handler = newHandler();
            const ship = R.pick(ships);
            record(['draw', ship.id, C.answers['gamedata.gamephase'], env.p], () => S.drawShipMovementUI(ship, handler));
            if (R.chance(0.8)) fireImages();
        } else if (roll < 0.27) {
            fireImages();
        } else if (roll < 0.47) {
            // A real DOM event on an icon: jQuery's handlers and the capture-phase contextmenu listener.
            const id = R.pick(ICON_IDS);
            const type = R.pick(['click', 'click', 'touchstart', 'contextmenu', 'mousedown', 'mouseup', 'touchend']);
            const which = setEvent();
            const el = document.getElementById(id)!;
            const ev = type.startsWith('touch') ? new Event(type, { bubbles: true, cancelable: true }) : new MouseEvent(type, { bubbles: true, cancelable: true, button: which === 3 ? 2 : 0 });
            // A handler that throws is reported on window (vitest leaves it alone while a listener is there).
            const errors: string[] = [];
            const onError = (err: ErrorEvent) => { errors.push(String(err.error && err.error.message).replace(/window\./g, '')); err.preventDefault(); };
            window.addEventListener('error', onError);
            try {
                record(['dispatch', id, type, which], () => { el.dispatchEvent(ev); return [ev.defaultPrevented, errors]; });
            } finally { window.removeEventListener('error', onError); }
            if (errors.length) bump('dispatch errors');
        } else if (roll < 0.67) {
            const name = R.pick(uiMethods);
            const which = setEvent();
            const args = UI_ARGS[name] ? UI_ARGS[name]!() : (name.endsWith('Callback') ? [fakeEvent(R, which)] : []);
            lastEvent = args.find((a: Any) => a && typeof a === 'object' && 'stopPropagation' in a && !a.jquery) ?? null;
            bump(`ui:${name}`);
            if (name === 'drawShipMovementUI') phase();
            record(['ui', name, summarise(args), which], () => S[name](...args));
        } else if (roll < 0.87) {
            const name = R.pick(smcMethods);
            const which = setEvent();
            const ship = R.pick(ships);
            if (R.chance(0.3)) C.answers['gamedata.gamephase'] = R.pick<Any>([-1, 2, 3]);
            env.p = R.pick([0, 0.5, 1]);
            const inst = new world.SMC(ship, logFn('updateCallback'));
            const e = fakeEvent(R, which);
            lastEvent = e;
            bump(`smc:${name}:${which}`);
            record(['smc', name, ship.id, which], () => inst[name](e, R.chance(0.5)));
        } else if (roll < 0.92) {
            const n = R.int(1, 3);
            const out: unknown[] = [];
            record(['checkUITimeout', n], () => { for (let i = 0; i < n; i++) { out.push(S.checkUITimeout()); tick(); } return out; });
            bump(`timeout:${out.join()}`);
        } else if (roll < 0.95) {
            const k = R.pick(['confirm', 'noconfirm', 'tooltip', 'resetTime']);
            record(['dom', k], () => {
                if (k === 'confirm') jq('body').append('<div class="confirm">?</div>');
                else if (k === 'noconfirm') jq('.confirm').remove();
                else if (k === 'tooltip') { jq('#movetooltip').remove(); jq('body').append('<div id="movetooltip"><span class="movementType">old</span></div>'); }
                else S.lastUITime = null;
            });
        } else {
            const name = R.pick(['hide', 'show', 'initMoveUI', 'eventmask']);
            const e = fakeEvent(R, 1);
            lastEvent = e;
            bump(`ui:${name}`);
            record(['ui', name], () => S[name](e));
        }
    }
    // A sweep: every callbacks method with a left and a right click, then every UI method, at a mixed answer rate.
    env.p = 0.5;
    for (const which of [1, 3]) {
        for (const name of smcMethods) {
            env.loopBudget = 30;
            tick();
            world.set('event', { which });
            const ship = R.pick(ships);
            const inst = new world.SMC(ship, logFn('updateCallback'));
            const e = fakeEvent(R, which);
            lastEvent = e;
            bump(`smc:${name}:${which}`);
            const right = R.chance(0.5);
            record(['sweep smc', name, ship.id, which], () => inst[name](e, right));
        }
    }
    for (const name of uiMethods) {
        env.loopBudget = 30;
        tick();
        const which = setEvent();
        const args = UI_ARGS[name] ? UI_ARGS[name]!() : (name.endsWith('Callback') ? [fakeEvent(R, which)] : []);
        lastEvent = args.find((a: Any) => a && typeof a === 'object' && 'stopPropagation' in a && !a.jquery) ?? null;
        bump(`ui:${name}`);
        record(['sweep ui', name, summarise(args), which], () => S[name](...args));
    }
    fireImages();
    env.log.push(['events', events()]);
}

const GLOBAL_KEYS = ['UI', 'ShipMovementCallbacks', 'shipManager', 'gamedata', 'weaponManager', 'mathlib', 'graphics', 'Image', 'matchMedia', 'event', 'mineSweep', 'officers', 'cancelEvent', 'confirm', 'moveLock'];

interface Result { log: unknown[]; stats: Record<string, number>; shape: unknown }

const shapeOf = (UI: Any, SMC: Any) => ({
    uiKeys: forInKeys(UI), plain: toPlain(UI.shipMovement), smKeys: forInKeys(UI.shipMovement),
    smc: SMC.name, smcKeys: forInKeys(SMC.prototype), smcPlain: toPlain(SMC.prototype)
});

function withConsole<T>(f: () => T): T {
    const log = console.log;
    console.log = logFn('console.log') as Any;
    try { return f(); } finally { console.log = log; }
}

function runLegacy(spec: Spec): Result {
    const env = newEnv();
    active = env;
    const fx = makeFixture(spec.seed);
    vi.useFakeTimers({ toFake: ['Date'], now: 1_700_000_000_000 });
    try {
        setupDom(createRandom(spec.seed + 1));
        const C = makeCollaborators(fx, spec, env);
        const W = createLegacyWorld(FILES, { ...C.globals, $: jq, jQuery: jq, document, Date: globalThis.Date, console: { log: logFn('console.log'), error: console.error } });
        const shape = shapeOf(W.UI, W.ShipMovementCallbacks);
        runSteps({ S: W.UI.shipMovement, SMC: W.ShipMovementCallbacks, set: (k, v) => { W[k] = v; } }, fx, spec, C, env);
        return { log: env.log, stats: env.stats, shape };
    } finally { vi.useRealTimers(); }
}

function runTs(spec: Spec): Result {
    const env = newEnv();
    active = env;
    const fx = makeFixture(spec.seed);
    const w = window as Any;
    const saved = new Map<string, PropertyDescriptor | undefined>();
    for (const k of GLOBAL_KEYS) saved.set(k, Object.getOwnPropertyDescriptor(w, k));
    const set = (k: string, v: unknown) => { Object.defineProperty(w, k, { value: v, configurable: true, writable: true, enumerable: true }); };
    vi.useFakeTimers({ toFake: ['Date'], now: 1_700_000_000_000 });
    try {
        setupDom(createRandom(spec.seed + 1));
        const C = makeCollaborators(fx, spec, env);
        for (const k of GLOBAL_KEYS) {
            if (k in C.globals) set(k, C.globals[k]);
            else delete w[k];
        }
        loadPortedFiles(FILES, window);
        const shape = shapeOf(w.UI, w.ShipMovementCallbacks);
        withConsole(() => runSteps({ S: w.UI.shipMovement, SMC: w.ShipMovementCallbacks, set }, fx, spec, C, env));
        return { log: env.log, stats: env.stats, shape };
    } finally {
        vi.useRealTimers();
        for (const k of GLOBAL_KEYS) {
            const d = saved.get(k);
            if (d) Object.defineProperty(w, k, d); else delete w[k];
        }
    }
}

const SPECS: Spec[] = Array.from({ length: Number(process.env.SM_N || 36) }, (_, i) => ({
    seed: 4101 + i * 53, mineSweep: i % 4 !== 3, officers: i % 3 !== 2, cancelEvent: i % 5 === 4, rounds: 140
}));

afterEach(() => { vi.useRealTimers(); });

describe('client/UI/shipMovement.js and client/ShipMovementCallbacks.js', () => {
    it('publish the same members, in the same order, with the same names', () => {
        const legacy = runLegacy({ ...SPECS[0]!, rounds: 0 });
        const ts = runTs({ ...SPECS[0]!, rounds: 0 });
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).smKeys.length).toBeGreaterThan(100);
        expect((legacy.shape as Any).smcKeys.length).toBeGreaterThan(35);
    });

    describe.each(SPECS.map((s) => [`seed ${s.seed} (mineSweep ${s.mineSweep}, officers ${s.officers}, cancelEvent ${s.cancelEvent})`, s] as const))('%s', (_label, spec) => {
        it('gives the same results, call logs, draw calls, DOM, labels and object state', () => {
            const legacy = runLegacy(spec);
            const ts = runTs(spec);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
            expect(ts.log.length).toBe(legacy.log.length);
        });
    });

    it('guards: every method reached, both answers, every icon shown and hidden, few throws', () => {
        const total: Record<string, number> = {};
        const steps: Any[] = [];
        for (const spec of SPECS.slice(0, 18)) {
            const r = runLegacy(spec);
            for (const [k, v] of Object.entries(r.stats)) total[k] = (total[k] ?? 0) + v;
            steps.push(...r.log.filter((e: Any) => e[0] === 'step'));
        }
        const counts: Record<string, number> = {};
        const soft = (name: string, n: number, min: number) => { counts[name] = n; expect.soft(n, name).toBeGreaterThanOrEqual(min); };
        const legacy = runLegacy({ ...SPECS[0]!, rounds: 0 });
        for (const k of (legacy.shape as Any).smKeys) if (typeof (legacy.shape as Any).plain[k] === 'string' && String((legacy.shape as Any).plain[k]).startsWith('[function')) soft(`ui:${k}`, total[`ui:${k}`] ?? 0, 20);
        for (const k of (legacy.shape as Any).smcKeys) for (const w of [1, 3]) soft(`smc:${k}:${w}`, total[`smc:${k}:${w}`] ?? 0, 18);
        for (const q of [...BOOL_QUERIES, ...LOOP_QUERIES, 'canCombatTurn']) { soft(`${q}:true`, total[`${q}:true`] ?? 0, 20); soft(`${q}:false`, total[`${q}:false`] ?? 0, 20); }
        for (const o of ORDERS) soft(`order:${o}`, total[`order:${o}`] ?? 0, 3);
        for (const k of ['yes', 'no', 'open']) soft(`gravConfirm:${k}`, total[`gravConfirm:${k}`] ?? 0, 3);
        for (const s of ['off', 'picking', 'on', 'locked']) soft(`chargeState:${s}`, total[`chargeState:${s}`] ?? 0, 10);
        for (const s of ['off', 'on', 'locked', 'unavailable']) soft(`mineState:${s}`, total[`mineState:${s}`] ?? 0, 10);
        for (const s of ['off', 'picking', 'wrath', 'glory', 'wrathDone', 'gloryDone']) soft(`warState:${s}`, total[`warState:${s}`] ?? 0, 5);
        for (const s of ['ready', 'on', 'locked', 'cooling']) soft(`redlineState:${s}`, total[`redlineState:${s}`] ?? 0, 10);
        soft('timeout:true', Object.entries(total).filter(([k]) => k.startsWith('timeout:') && k.includes('true')).reduce((a, [, v]) => a + v, 0), 10);
        soft('timeout:false', Object.entries(total).filter(([k]) => k.startsWith('timeout:') && k.includes('false')).reduce((a, [, v]) => a + v, 0), 10);
        soft('drawAndRotate', total.drawAndRotate ?? 0, 1000);
        const draws = steps.filter((e) => e[1][0] === 'draw' || (e[1][0] === 'ui' && e[1][1] === 'drawShipMovementUI'));
        soft('draws true', draws.filter((e) => e[2].ok === true).length, 100);
        soft('draws false (confirm open)', draws.filter((e) => e[2].ok === false).length, 3);
        // Each icon both visible and hidden after some draw.
        for (const id of ICON_IDS) {
            const at = ICON_IDS.indexOf(id);
            const shown = draws.filter((e) => 'ok' in e[2] && e[2].ok && e[3][6][at] !== 'none').length;
            const hidden = draws.filter((e) => 'ok' in e[2] && e[2].ok && e[3][6][at] === 'none').length;
            soft(`shown ${id}`, shown, 3);
            soft(`hidden ${id}`, hidden, 3);
        }
        soft('dispatches', steps.filter((e) => e[1][0] === 'dispatch').length, 200);
        const mask = steps.filter((e) => e[1][1] === 'eventmask');
        soft('eventmask ok (global cancelEvent)', mask.filter((e) => 'ok' in e[2]).length, 5);
        soft('eventmask ReferenceError', mask.filter((e) => 'threw' in e[2]).length, 20);
        soft('tooltip relabelled', steps.filter((e) => /class="movementType">(?!old<)[^<]+</.test(e[3][0])).length, 50);
        soft('handler (recorded) calls', Object.entries(total).filter(([k]) => k.startsWith('handler:')).reduce((a, [, v]) => a + v, 0), 50);
        soft('dispatch errors', total['dispatch errors'] ?? 0, 3);
        const throws = steps.filter((e) => 'threw' in e[2]);
        expect.soft(throws.length / steps.length, 'throw rate').toBeLessThan(0.15);
        const why: Record<string, number> = {};
        for (const e of throws) { const k = `${e[1][1]}: ${e[2].threw}`.slice(0, 90); why[k] = (why[k] ?? 0) + 1; }
        console.log(JSON.stringify(counts), throws.length, steps.length, JSON.stringify(why));
    });
});
