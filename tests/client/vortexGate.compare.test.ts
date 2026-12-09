/**
 * Legacy vs TS: client/UI/vortexFacing.js (window.UI.vortexFacing, the jump-engine vortex facing control) and
 * client/UI/gateSignal.js (window.UI.gateSignal, the jump-gate signal panel).
 *
 * Both files are loaded for real into each world (the legacy sandbox; the port through loadPortedFiles), with
 * window.UI either missing or already there. Their collaborators are still legacy and are recorders built per world
 * from the same seeded answers (support/recorder): coordinateConverter (fromHexToGame, getHexHeightViewport at a
 * per-step zoom), mathlib (hexFacingToAngle, degree/radian, getPointInDirection: deterministic answers), HexagonMath,
 * webglScene (with or without a scene, or missing), BallisticSprite and webglSprite (constructed recorders). Hand-written
 * and logged: graphics.getCanvas (a recording 2D context over the real <canvas>, or null), getComputedStyle (a token,
 * an empty one, or a throw), devicePixelRatio and the viewport size, and the pending transactions' onConfirm.
 *
 * The page's real jQuery and jsdom DOM are shared; each run rebuilds game.php's #vortexFacingUI and #gateSignalUI.
 * A seeded driver opens transactions (entry and exit, every facing, caps 1-6, holds in and out of range), dispatches
 * real DOM events (click/touchstart on the buttons with the fake clock stepped around the 350 / 700 ms windows,
 * typing + input/change/blur, focus, Enter/Escape, wheel/mousewheel/DOMMouseScroll, the press masks, contextmenu),
 * calls every method directly, repositions at changing zooms and viewport sizes, and ends with a sweep over every
 * facing x zoom x exit. After every step: the result or thrown error, the DOM, both objects' fields, then the logs.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { createRecorder, summarise } from './support/recorder';
import { createRandom } from './support/random';
import { createRecordingContext } from './support/recordingContext';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const jq: Any = (window as Any).jQuery;
const realGetComputedStyle = window.getComputedStyle;
jq.fx.off = true;

const FILES = ['client/UI/vortexFacing.js', 'client/UI/gateSignal.js'];

// game.php's two controls (comments dropped), inside the page container the wheel note mentions.
const MARKUP = `<div id="pagecontainer"><div id="vortexFacingUI">
<div id="vortexTurnLeft" class="movement-icon" data-movement-type="Turn Vortex Left"><canvas id="vortexTurnLeftCanvas" width="40" height="40"></canvas></div>
<div id="vortexConfirm" class="movement-icon" data-movement-type="Open Jump Point"><canvas id="vortexConfirmCanvas" width="40" height="40"></canvas></div>
<div id="vortexTurnRight" class="movement-icon" data-movement-type="Turn Vortex Right"><canvas id="vortexTurnRightCanvas" width="40" height="40"></canvas></div>
</div>
<div id="gateSignalUI"><div id="gateSignalPanel">
<div class="gateSignalRow"><span class="gateSignalLabel">Open for</span><span class="gateSignalControls">
<span class="gateSignalButton" id="gateSignalDown">&#8722;</span>
<input type="number" id="gateSignalValue" min="1" step="1" value="1" inputmode="numeric" autocomplete="off">
<span class="gateSignalButton" id="gateSignalUp">+</span></span>
<span class="gateSignalLabel gateSignalUnit">turn</span></div>
<div class="gateSignalRow"><button type="button" id="gateSignalConfirm" class="gateSignalButton">Signal Jump Gate</button></div>
</div></div></div>`;

interface Spec { seed: number; uiPre: boolean; scene: 'full' | 'noScene' | 'none'; colour: 'token' | 'empty' | 'throw'; nullCanvas: boolean; rounds: number }
interface Env { log: unknown[]; stats: Record<string, number>; zoom: number; nullCanvas: boolean }

let active: Env = newEnv();
function newEnv(): Env { return { log: [], stats: {}, zoom: 100, nullCanvas: false }; }
const bump = (k: string) => { active.stats[k] = (active.stats[k] ?? 0) + 1; };
const logFn = (name: string, impl: (...a: Any[]) => unknown = () => undefined) =>
    ({ [name]: function (...args: Any[]) { active.log.push([name, summarise(args)]); return impl(...args); } })[name]!;

const ZOOMS = [10, 40, 80, 100, 116, 160, 300, 640, 900, 0];
const VIEWPORTS: [number, number][] = [[1600, 900], [1024, 768], [400, 300], [320, 1000], [2000, 200]];
const DPRS: Any[] = [1, 1, 2, 1.5, 3, undefined, 0];

const round3 = (v: number) => Math.round(v * 1000) / 1000;

function makeCollaborators(spec: Spec, env: Env) {
    const answers: Record<string, unknown> = {
        'coordinateConverter.fromHexToGame()': (h: Any) => (h ? { x: Number(h.q) * 10, y: Number(h.r) * 7 } : { x: 0, y: 0 }),
        'coordinateConverter.getHexHeightViewport()': () => env.zoom,
        'HexagonMath.getHexHeight()': () => 116,
        'mathlib.hexFacingToAngle()': (f: Any) => Number(f) * 60,
        'mathlib.radianToDegree()': (r: Any) => round3((Number(r) * 180) / Math.PI),
        'mathlib.degreeToRadian()': (d: Any) => round3((Number(d) * Math.PI) / 180),
        'mathlib.getPointInDirection()': (dis: Any, angle: Any, x: Any, y: Any) => {
            const rad = (Number(angle) * Math.PI) / 180;
            return { x: round3(Number(x) + Number(dis) * Math.cos(rad)), y: round3(Number(y) + Number(dis) * Math.sin(rad)) };
        }
    };
    if (spec.scene === 'noScene') answers['webglScene.scene'] = null;
    const make = createRecorder(env.log, answers);

    const graphics = {
        getCanvas: logFn('graphics.getCanvas', (id: Any) => {
            if (env.nullCanvas) return null;
            const ctx: Any = createRecordingContext(env.log, `ctx:${id}`);
            ctx.canvas = document.getElementById(String(id));
            return ctx;
        })
    };
    // jQuery's .show()/.css() read computed styles too (the real ones); only the root's token is stubbed.
    const stub = logFn('getComputedStyle', () => {
        if (spec.colour === 'throw') throw new Error('no style');
        return { getPropertyValue: logFn('getPropertyValue', () => (spec.colour === 'token' ? '  #ffaa00 ' : '')) };
    });
    const getComputedStyle = function getComputedStyle(el: Any, pseudo?: Any) {
        return el === document.documentElement ? stub(el) : realGetComputedStyle.call(window, el, pseudo);
    };
    const globals: Record<string, unknown> = {
        coordinateConverter: make('coordinateConverter'), mathlib: make('mathlib'), HexagonMath: make('HexagonMath'),
        BallisticSprite: make('BallisticSprite'), webglSprite: make('webglSprite'), graphics, getComputedStyle
    };
    if (spec.scene !== 'none') globals.webglScene = make('webglScene');
    return { globals };
}

interface World { V: Any; G: Any; set: (k: string, v: unknown) => void }

function fields(o: Any) {
    return Object.fromEntries(Object.keys(o).filter((k) => typeof o[k] !== 'function').map((k) => {
        const v = o[k];
        if (v && v.jquery) return [k, `$(${v.length}:${v[0] ? v[0].id || v[0].className : ''})`];
        return [k, summarise(v)];
    }));
}

function runSteps(world: World, spec: Spec, env: Env) {
    const R = createRandom(spec.seed);
    const { V, G } = world;
    const snap = () => [document.body.innerHTML, fields(V), fields(G), (document.getElementById('gateSignalValue') as HTMLInputElement | null)?.value];
    const fix = (o: Any) => ('threw' in o ? { threw: String(o.threw).replace(/window\./g, '') } : o);
    const record = (what: unknown, f: () => unknown) => { const o = fix(outcome(f)); if ('threw' in o) bump('throws'); env.log.push(['step', what, o, snap()]); return o; };
    const tick = (choices = [0, 1, 100, 349, 350, 351, 699, 700, 701, 2000]) => { vi.setSystemTime(Date.now() + R.pick(choices)); };
    const dispatch = (id: string, ev: Event, what: unknown) => {
        const el = id === 'document' ? document : document.getElementById(id);
        const errors: string[] = [];
        const onError = (err: ErrorEvent) => { errors.push(String(err.error && err.error.message).replace(/window\./g, '')); err.preventDefault(); };
        window.addEventListener('error', onError);
        try {
            record(['dispatch', id, ev.type, what], () => { if (el) el.dispatchEvent(ev); return [!!el, ev.defaultPrevented, errors]; });
        } finally { window.removeEventListener('error', onError); }
        if (errors.length) bump('dispatch errors');
    };
    const viewport = () => {
        const [w, h] = R.pick(VIEWPORTS);
        world.set('innerWidth', w);
        world.set('innerHeight', h);
        world.set('devicePixelRatio', R.pick(DPRS));
        env.zoom = R.pick(ZOOMS);
    };

    const weapons = [{ id: 1, name: 'JumpEngine', firingModes: { 1: 'Fore', 2: 'Fore Right', 3: 'Aft Right', 4: 'Aft', 5: 'Aft Left', 6: 'Fore Left' } },
        { id: 2, name: 'JumpEngine', firingModes: { 1: 'Ahead', 3: '' } }, { id: 3, name: 'Other' }];
    let lastV: Any = null;
    let lastG: Any = null;
    const newVortex = (facing?: number, exit?: boolean) => {
        const p: Any = { weapon: R.pick(weapons), hexpos: R.hex(8), facing: facing ?? R.pick([0, 1, 2, 3, 4, 5, 5, 0]), exit: exit ?? R.chance(0.4), onConfirm: logFn('vortex.onConfirm', (f: Any) => { bump(`vortexConfirm:${f}`); }) };
        lastV = p;
        return p;
    };
    const newGate = () => {
        const maxHold = R.pick([1, 1, 2, 3, 4, 6]);
        const p: Any = { gate: { id: 77, name: 'Gate' }, engine: { id: 78, name: 'Engine' }, hexpos: R.hex(8), hold: R.pick([1, 1, 2, 3, maxHold, maxHold + 1, 0]), maxHold, exit: R.chance(0.4),
            onConfirm: logFn('gate.onConfirm', (h: Any) => { bump(`gateConfirm:${h === 1 ? 1 : h === maxHold ? 'max' : 'mid'}`); }) };
        lastG = p;
        return p;
    };
    const fakeEvent = (type: string) => ({ type, preventDefault: logFn('e.preventDefault'), stopPropagation: logFn('e.stopPropagation') });
    const pos = () => R.pick([{ x: 10, y: 20 }, { x: 10, y: 20 }, { x: 0, y: 0 }, { x: -35.5, y: 412 }]);

    const V_ARGS: Record<string, () => unknown[]> = {
        open: () => [newVortex()],
        turn: () => [R.pick([-1, 1, 1, -1, 2, -7, 6])],
        closeForWeapon: () => [R.pick([lastV && lastV.weapon, weapons[0], undefined])],
        isOpenFor: () => [R.pick([lastV, newVortex(), null])],
        reposition: () => { viewport(); return [pos()]; },
        drawCurvedArrow: () => [R.pick(['vortexTurnLeftCanvas', 'vortexTurnRightCanvas']), R.pick([40, 24, 64]), R.pick([0, 60, 300, -60]), R.chance(0.5)],
        drawConfirmIcon: () => ['vortexConfirmCanvas', R.pick([40, 24, 64])],
        placeElement: () => [jq(R.pick(['#vortexTurnLeft', '#vortexConfirm'])), R.pick([58, 80]), R.pick([0, 60, -60, 420]), 40],
        turnLeftCallback: () => [fakeEvent('click')], turnRightCallback: () => [fakeEvent('touchstart')], confirmCallback: () => [fakeEvent('click')]
    };
    const G_ARGS: Record<string, () => unknown[]> = {
        open: () => [newGate()],
        setHold: () => [R.pick([-2, 0, 1, 2, 3, 4, 5, 6, 7, 99, NaN]), R.pick([true, false, undefined])],
        step: () => [R.pick([1, -1, 1, -1, 3, -5])],
        readField: () => { (document.getElementById('gateSignalValue') as HTMLInputElement).value = R.pick(['', '0', '2', '5', '-3', '99', '3.7', '1']); return [R.chance(0.5)]; },
        draw: () => [R.pick([true, false, undefined])],
        isOpenFor: () => [R.pick([lastG, newGate(), null])],
        reposition: () => [pos()],
        swallowSyntheticClick: () => [R.pick(['up', 'down', 'confirm']), { type: R.pick(['click', 'touchstart']) }],
        keydownCallback: () => [{ key: R.pick(['Enter', 'Escape', 'a']), ...fakeEvent('keydown') }],
        stepDownCallback: () => [fakeEvent(R.pick(['click', 'touchstart']))], stepUpCallback: () => [fakeEvent(R.pick(['click', 'touchstart']))],
        confirmCallback: () => [fakeEvent(R.pick(['click', 'touchstart']))]
    };
    const vMethods = Object.keys(V).filter((k) => typeof V[k] === 'function');
    const gMethods = Object.keys(G).filter((k) => typeof G[k] === 'function');

    viewport();
    for (let round = 0; round < spec.rounds; round++) {
        tick();
        env.nullCanvas = spec.nullCanvas && R.chance(0.5);
        const roll = R.next();
        if (roll < 0.1) {
            viewport();
            const p = newVortex();
            bump(`vopen:${p.facing}:${p.exit}`);
            record(['vortex open', p.facing, p.exit], () => V.open(p));
        } else if (roll < 0.2) {
            const p = newGate();
            bump(`gopen:${p.exit}`);
            record(['gate open', p.hold, p.maxHold, p.exit], () => G.open(p));
        } else if (roll < 0.36) {
            const id = R.pick(['vortexTurnLeft', 'vortexTurnRight', 'vortexTurnLeft', 'vortexTurnRight', 'vortexConfirm', 'vortexTurnLeftCanvas']);
            const type = R.pick(['click', 'click', 'touchstart', 'mousedown', 'mouseup', 'touchend', 'touchmove', 'contextmenu']);
            tick();
            bump(`vdispatch:${type}`);
            dispatch(id, type.startsWith('touch') ? new Event(type, { bubbles: true, cancelable: true }) : new MouseEvent(type, { bubbles: true, cancelable: true }), null);
        } else if (roll < 0.56) {
            const id = R.pick(['gateSignalUp', 'gateSignalDown', 'gateSignalUp', 'gateSignalDown', 'gateSignalConfirm', 'gateSignalPanel', 'gateSignalUI']);
            const type = R.pick(['click', 'click', 'click', 'touchstart', 'touchstart', 'mousedown', 'mouseup', 'touchend', 'contextmenu']);
            tick([0, 10, 300, 699, 700, 701, 1500]);
            bump(`gdispatch:${type}`);
            dispatch(id, type.startsWith('touch') ? new Event(type, { bubbles: true, cancelable: true }) : new MouseEvent(type, { bubbles: true, cancelable: true }), null);
        } else if (roll < 0.62) {
            // Two presses exactly around the double-event / ghost-click windows.
            const gate = R.chance(0.5);
            const id = gate ? R.pick(['gateSignalUp', 'gateSignalDown', 'gateSignalConfirm']) : R.pick(['vortexTurnLeft', 'vortexTurnRight']);
            const gap = gate ? R.pick([699, 700, 701]) : R.pick([349, 350, 351]);
            const first = gate ? R.pick(['touchstart', 'click']) : 'click';
            dispatch(id, first === 'click' ? new MouseEvent('click', { bubbles: true, cancelable: true }) : new Event(first, { bubbles: true, cancelable: true }), ['window', first]);
            vi.setSystemTime(Date.now() + gap);
            bump(`window:${gate}:${gap}`);
            dispatch(R.chance(0.8) ? id : 'gateSignalUp', new MouseEvent('click', { bubbles: true, cancelable: true }), ['window', gap]);
        } else if (roll < 0.69) {
            // The field: typing, settling, focus, keys.
            const input = document.getElementById('gateSignalValue') as HTMLInputElement;
            const kind = R.pick(['type', 'type', 'type', 'focus', 'dblclick', 'keydown', 'keydown', 'press']);
            if (kind === 'type') {
                const text = R.pick(['', '0', '1', '2', '3', '4', '6', '9', '-1', '3.9', 'x']);
                input.value = text;
                const ev = R.pick(['input', 'input', 'change', 'blur']);
                bump(`type:${ev}`);
                dispatch('gateSignalValue', new Event(ev, { bubbles: ev !== 'blur', cancelable: true }), text);
            } else if (kind === 'keydown') {
                const key = R.pick(['Enter', 'Escape', '5', 'ArrowUp']);
                if (R.chance(0.5)) input.value = R.pick(['', '2', '7', '0']);
                bump(`key:${key}`);
                dispatch('gateSignalValue', new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }), input.value);
            } else if (kind === 'press') {
                const type = R.pick(['mousedown', 'mouseup', 'click', 'touchstart', 'touchend']);
                dispatch('gateSignalValue', type.startsWith('touch') ? new Event(type, { bubbles: true, cancelable: true }) : new MouseEvent(type, { bubbles: true, cancelable: true }), null);
            } else {
                dispatch('gateSignalValue', new Event(kind === 'focus' ? 'focus' : 'dblclick', { bubbles: kind !== 'focus', cancelable: true }), null);
            }
        } else if (roll < 0.74) {
            const name = R.pick(['wheel', 'wheel', 'wheel', 'mousewheel', 'DOMMouseScroll']);
            const target = R.pick(['gateSignalPanel', 'gateSignalUp', 'gateSignalValue']);
            const deltaY = R.pick([-100, -3, 0, 3, 100]);
            bump(`wheel:${name}:${deltaY < 0 ? 'up' : 'down'}`);
            const ev = name === 'wheel' ? new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true }) : new Event(name, { bubbles: true, cancelable: true });
            dispatch(target, ev, deltaY);
        } else if (roll < 0.86) {
            const name = R.pick(vMethods);
            const args = V_ARGS[name] ? V_ARGS[name]!() : [];
            bump(`v:${name}`);
            record(['vortex', name, summarise(args)], () => V[name](...args));
        } else {
            const name = R.pick(gMethods);
            const args = G_ARGS[name] ? G_ARGS[name]!() : [];
            bump(`g:${name}`);
            record(['gate', name, summarise(args)], () => G[name](...args));
        }
    }
    // The sweep: every facing at every zoom, entry and exit, turned both ways and repositioned.
    env.nullCanvas = false;
    for (const exit of [false, true]) {
        for (let facing = 0; facing < 6; facing++) {
            for (const zoom of ZOOMS) {
                env.zoom = zoom;
                const p = newVortex(facing, exit);
                bump(`vopen:${facing}:${exit}`);
                record(['sweep open', facing, zoom, exit], () => V.open(p));
                record(['sweep reposition', facing, zoom], () => V.reposition({ x: zoom, y: facing }));
            }
            tick([1000]);
            dispatch(R.pick(['vortexTurnLeft', 'vortexTurnRight']), new MouseEvent('click', { bubbles: true, cancelable: true }), 'sweep');
        }
    }
    for (const name of vMethods) record(['sweep vortex', name], () => V[name](...(V_ARGS[name] ? V_ARGS[name]!() : [])));
    for (const name of gMethods) record(['sweep gate', name], () => G[name](...(G_ARGS[name] ? G_ARGS[name]!() : [])));
}

const GLOBAL_KEYS = ['UI', 'coordinateConverter', 'mathlib', 'HexagonMath', 'BallisticSprite', 'webglSprite', 'graphics', 'getComputedStyle', 'webglScene', 'devicePixelRatio', 'innerWidth', 'innerHeight'];

interface Result { log: unknown[]; stats: Record<string, number>; shape: unknown }

const shapeOf = (UI: Any) => ({
    uiKeys: forInKeys(UI), v: toPlain(UI.vortexFacing), vKeys: forInKeys(UI.vortexFacing), g: toPlain(UI.gateSignal), gKeys: forInKeys(UI.gateSignal), marker: UI.marker
});

function runLegacy(spec: Spec): Result {
    const env = newEnv();
    active = env;
    vi.useFakeTimers({ toFake: ['Date'], now: 1_700_000_000_000 });
    try {
        document.body.innerHTML = MARKUP;
        const C = makeCollaborators(spec, env);
        const globals: Record<string, unknown> = { ...C.globals, $: jq, jQuery: jq, document, Date: globalThis.Date, innerWidth: 1600, innerHeight: 900, devicePixelRatio: 1 };
        if (spec.uiPre) globals.UI = { marker: 'pre' };
        const W = createLegacyWorld(FILES, globals);
        const shape = shapeOf(W.UI);
        runSteps({ V: W.UI.vortexFacing, G: W.UI.gateSignal, set: (k, v) => { W[k] = v; } }, spec, env);
        return { log: env.log, stats: env.stats, shape };
    } finally { vi.useRealTimers(); }
}

function runTs(spec: Spec): Result {
    const env = newEnv();
    active = env;
    const w = window as Any;
    const g = globalThis as Any;
    const saved = new Map<string, PropertyDescriptor | undefined>();
    const savedG = Object.getOwnPropertyDescriptor(g, 'getComputedStyle');
    for (const k of GLOBAL_KEYS) saved.set(k, Object.getOwnPropertyDescriptor(w, k));
    const set = (k: string, v: unknown) => { Object.defineProperty(w, k, { value: v, configurable: true, writable: true, enumerable: true }); };
    vi.useFakeTimers({ toFake: ['Date'], now: 1_700_000_000_000 });
    try {
        document.body.innerHTML = MARKUP;
        const C = makeCollaborators(spec, env);
        for (const k of GLOBAL_KEYS) {
            if (k in C.globals) set(k, C.globals[k]);
            else delete w[k];
        }
        // The port calls the bare global getComputedStyle.
        Object.defineProperty(g, 'getComputedStyle', { value: C.globals.getComputedStyle, configurable: true, writable: true });
        set('innerWidth', 1600); set('innerHeight', 900); set('devicePixelRatio', 1);
        if (spec.uiPre) set('UI', { marker: 'pre' });
        loadPortedFiles(FILES, window);
        const shape = shapeOf(w.UI);
        runSteps({ V: w.UI.vortexFacing, G: w.UI.gateSignal, set }, spec, env);
        return { log: env.log, stats: env.stats, shape };
    } finally {
        vi.useRealTimers();
        for (const k of GLOBAL_KEYS) {
            const d = saved.get(k);
            if (d) Object.defineProperty(w, k, d); else delete w[k];
        }
        if (savedG) Object.defineProperty(g, 'getComputedStyle', savedG);
    }
}

const SCENES = ['full', 'full', 'noScene', 'none'] as const;
const COLOURS = ['token', 'empty', 'throw'] as const;
const SPECS: Spec[] = Array.from({ length: Number(process.env.VG_N || 16) }, (_, i) => ({
    seed: 9101 + i * 61, uiPre: i % 2 === 1, scene: SCENES[i % 4]!, colour: COLOURS[i % 3]!, nullCanvas: i % 5 === 4, rounds: 160
}));

afterEach(() => { vi.useRealTimers(); });

describe('client/UI/vortexFacing.js and client/UI/gateSignal.js', () => {
    it('publish the same members, in the same order, with the same names', () => {
        for (const uiPre of [false, true]) {
            const legacy = runLegacy({ ...SPECS[0]!, uiPre, rounds: 0 });
            const ts = runTs({ ...SPECS[0]!, uiPre, rounds: 0 });
            expect(ts.shape).toEqual(legacy.shape);
            expect((legacy.shape as Any).vKeys.length).toBeGreaterThan(50);
            expect((legacy.shape as Any).gKeys.length).toBeGreaterThan(25);
        }
    });

    describe.each(SPECS.map((s) => [`seed ${s.seed} (UI ${s.uiPre}, scene ${s.scene}, colour ${s.colour}, nullCanvas ${s.nullCanvas})`, s] as const))('%s', (_label, spec) => {
        it('gives the same results, call logs, draw calls, DOM and object state', () => {
            const legacy = runLegacy(spec);
            const ts = runTs(spec);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
            expect(ts.log.length).toBe(legacy.log.length);
        });
    });

    it('guards: every method, every facing both ways, both windows, clamps, confirms, few throws', () => {
        const total: Record<string, number> = {};
        const steps: Any[] = [];
        let logLen = 0;
        for (const spec of SPECS) {
            const r = runLegacy(spec);
            logLen += r.log.length;
            for (const [k, v] of Object.entries(r.stats)) total[k] = (total[k] ?? 0) + v;
            steps.push(...r.log.filter((e: Any) => e[0] === 'step'));
        }
        const counts: Record<string, number> = {};
        const soft = (name: string, n: number, min: number) => { counts[name] = n; expect.soft(n, name).toBeGreaterThanOrEqual(min); };
        const shape = runLegacy({ ...SPECS[0]!, rounds: 0 }).shape as Any;
        for (const k of shape.vKeys) if (String(shape.v[k]).startsWith('[function')) soft(`v:${k}`, total[`v:${k}`] ?? 0, 4);
        for (const k of shape.gKeys) if (String(shape.g[k]).startsWith('[function')) soft(`g:${k}`, total[`g:${k}`] ?? 0, 4);
        for (let f = 0; f < 6; f++) for (const x of [true, false]) soft(`vopen:${f}:${x}`, total[`vopen:${f}:${x}`] ?? 0, 20);
        for (const t of ['click', 'touchstart', 'mousedown', 'contextmenu']) { soft(`vdispatch:${t}`, total[`vdispatch:${t}`] ?? 0, 10); soft(`gdispatch:${t}`, total[`gdispatch:${t}`] ?? 0, 10); }
        for (const t of ['input', 'change', 'blur']) soft(`type:${t}`, total[`type:${t}`] ?? 0, 10);
        for (const k of ['Enter', 'Escape']) soft(`key:${k}`, total[`key:${k}`] ?? 0, 5);
        for (const k of ['wheel:wheel:up', 'wheel:wheel:down', 'wheel:mousewheel:up', 'wheel:DOMMouseScroll:down']) soft(k, total[k] ?? 0, 3);
        soft('vortex confirms', Object.entries(total).filter(([k]) => k.startsWith('vortexConfirm:')).reduce((a, [, v]) => a + v, 0), 15);
        for (const k of ['gateConfirm:1', 'gateConfirm:max', 'gateConfirm:mid']) soft(k, total[k] ?? 0, 3);
        // The click windows both ways: a turn/step acted on, and one swallowed.
        const vClicks = steps.filter((e) => e[1][0] === 'dispatch' && /^vortexTurn(Left|Right)$/.test(e[1][1]) && (e[1][2] === 'click' || e[1][2] === 'touchstart'));
        soft('vortex clicks', vClicks.length, 100);
        const dims = steps.map((e) => e[3][0] as string);
        soft('disabled up', dims.filter((h) => h.includes('class="gateSignalButton disabled" id="gateSignalUp"')).length, 50);
        soft('enabled up', dims.filter((h) => h.includes('class="gateSignalButton" id="gateSignalUp"')).length, 50);
        soft('disabled down', dims.filter((h) => h.includes('class="gateSignalButton disabled" id="gateSignalDown"')).length, 50);
        soft('enabled down', dims.filter((h) => h.includes('class="gateSignalButton" id="gateSignalDown"')).length, 50);
        soft('turns label', dims.filter((h) => h.includes('gateSignalUnit">turns<')).length, 50);
        soft('exit livery', dims.filter((h) => h.includes('gateSignalExit')).length, 50);
        soft('canvas resized', dims.filter((h) => /width="(80|48|128|60|120)"/.test(h)).length, 50);
        soft('arrow draws', steps.length ? logLen : 0, 20000);
        soft('dispatch errors', total['dispatch errors'] ?? 0, 0);
        for (const g of [349, 350, 351]) soft(`window:false:${g}`, total[`window:false:${g}`] ?? 0, 3);
        for (const g of [699, 700, 701]) soft(`window:true:${g}`, total[`window:true:${g}`] ?? 0, 3);
        const throws = steps.filter((e) => 'threw' in e[2]);
        expect.soft(throws.length / steps.length, 'throw rate').toBeLessThan(0.12);
        const why: Record<string, number> = {};
        for (const e of throws) { const k = `${e[1][0]} ${e[1][1]}: ${e[2].threw}`.slice(0, 90); why[k] = (why[k] ?? 0) + 1; }
        console.log(JSON.stringify(counts), throws.length, steps.length, JSON.stringify(why));
    });
});
