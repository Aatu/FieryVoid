/**
 * Legacy vs TS: the renderer core (batch 15): webglScene, PhaseDirector, the two hex grid renderers,
 * webglScrolling, webglZooming, Animation.js and ShipWindowManager.
 *
 * Each scenario runs the same steps in both worlds against per-world fakes built from the same
 * state (recorders for THREE and the still-legacy collaborators, hand-written jQuery / element /
 * event fakes that log every call), and compares the logs entry by entry plus the final state.
 *
 * One known, deliberate difference is normalised away: legacy `Foo.prototype.bar = function () {}`
 * methods have an empty `name`, class methods are named, so `this.bar.bind(this)` is "bound " in
 * legacy and "bound bar" in TS. Nothing in the client reads method names.
 *
 * Deliberate TS-only calls are dropped from the TS log (TS_ONLY): webglScene.init hands the camera to
 * the coordinate converter (CC.setCamera, 3D view step 1a; tests/client/coordinateConverterCamera.test.ts),
 * and render() derives the draw order before drawing (scene.updateMatrixWorld, traverseVisible,
 * matrixWorldAutoUpdate; step 1b, tests/client/drawOrder.test.ts).
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, type LegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { createRecorder, summarise } from './support/recorder';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const FILES = [
    'client/uiEventRelay.js',
    'client/renderer/webglHexGridRenderer.js',
    'client/renderer/canvasHexGridRenderer.js',
    'client/renderer/webglScene.js',
    'client/renderer/webglScrolling.js',
    'client/renderer/webglZooming.js',
    'client/renderer/PhaseDirector.js',
    'client/renderer/Animation.js',
    'client/renderer/shipWindowManager.js'
];

/** summarise(), with bound-method names normalised (see the header). */
function sum(value: unknown): unknown {
    return JSON.parse(JSON.stringify(summarise(value) ?? null).replace(/fn:bound [A-Za-z]+/g, 'fn:bound '));
}

function plain(value: unknown): unknown {
    return JSON.parse(JSON.stringify(toPlain(value) ?? null).replace(/\[function bound [A-Za-z]+\]/g, '[function bound ]'));
}

interface Env {
    log: unknown[];
    state: Any;
    timers: Map<number, () => void>;
    nextTimer: number;
    handlers: Record<string, Array<(e: Any) => void>>;
    globals: Record<string, unknown>;
}

function makeJQuery(env: Env) {
    const chain = (label: string) => {
        const o: Any = {};
        for (const m of ['text', 'appendTo', 'append', 'addClass', 'remove', 'css', 'resize', 'on']) {
            o[m] = (...a: unknown[]) => { env.log.push([`${label}.${m}`, sum(a)]); return o; };
        }
        o.width = () => { env.log.push([`${label}.width`]); return env.state.pageWidth; };
        o.height = () => { env.log.push([`${label}.height`]); return env.state.pageHeight; };
        return o;
    };
    return (sel: Any) => {
        const label = '$(' + (sel && sel.window === sel ? 'window' : typeof sel === 'string' ? sel : JSON.stringify(sum(sel))) + ')';
        env.log.push(['$', label]);
        return chain(label);
    };
}

function makeElement(env: Env) {
    const node: Any = {
        addEventListener(type: string, fn: Any, capture: boolean) {
            env.log.push(['node.addEventListener', type, sum(fn), capture]);
            (env.handlers[type] ||= []).push(fn);
        }
    };
    return {
        0: { offsetLeft: 5, offsetTop: 7 },
        get(i: number) { env.log.push(['el.get', i]); return env.state.nodeWithoutListener ? {} : node; },
        on(type: string, fn: Any) { env.log.push(['el.on', type, sum(fn)]); },
        offset() { return { left: 5, top: 7 }; }
    };
}

function makeEvent(env: Env, label: string, props: Any) {
    return {
        ...props,
        stopPropagation() { env.log.push([label, 'stopPropagation']); },
        preventDefault() { env.log.push([label, 'preventDefault']); }
    };
}

/** One world's fakes, all logging into env.log. */
function makeEnv(state: Any, extra: (env: Env, rec: ReturnType<typeof createRecorder>) => Record<string, unknown> = () => ({})): Env {
    const env: Env = { log: [], state, timers: new Map(), nextTimer: 1, handlers: {}, globals: {} };
    let clock = 100;
    const camera = () => {
        const c: Any = { position: { x: 0, y: 0 } };
        c.updateProjectionMatrix = () => env.log.push(['camera.updateProjectionMatrix', c.left, c.right, c.top, c.bottom]);
        return c;
    };
    const rec = createRecorder(env.log, {
        'new THREE.OrthographicCamera': (...a: unknown[]) => { env.log.push(['camera', sum(a)]); return camera(); },
        'new THREE.WebGLRenderer': (...a: unknown[]) => {
            if (env.state.noWebGL) throw new Error('Error creating WebGL context.');
            return rec(`renderer${JSON.stringify(sum(a))}`);
        },
        'PD.isAnimating()': () => env.state.animating,
        'CC.fromViewPortToGame()': (p: Any) => ({ x: p.x * 2, y: p.y * 3 }),
        'CC.fromGameToHex()': (g: Any, snap: Any) => ({ q: Math.round(g.x / 10), r: Math.round(g.y / 10), snap: snap === true }),
        '$()': () => [document.body],
        'graphics.getCanvas()': () => rec('ctx'),
    });
    env.globals = {
        console: { log: (...a: unknown[]) => env.log.push(['console.log', sum(a)]) },
        requestAnimationFrame: (fn: Any) => { env.log.push(['raf', sum(fn)]); return 0; },
        setTimeout: (fn: () => void, ms: number) => { const id = env.nextTimer++; env.timers.set(id, fn); env.log.push(['setTimeout', ms]); return id; },
        clearTimeout: (id: number) => { env.log.push(['clearTimeout', env.timers.has(id) ? 'live' : String(id)]); env.timers.delete(id); },
        navigator: { vibrate: (ms: number) => env.log.push(['vibrate', ms]) },
        performance: { now: () => (clock += 2.5) },
        THREE: rec('THREE'),
        jQuery: makeJQuery(env),
        $: rec('$'),
        Settings: { matchEvent: (e: Any) => (e.key === ' ' ? 'TogglePlayPause' : 'Key:' + e.key) },
        StarField: rec('StarField'),
        mathlib: { distance: (a: Any, b: Any) => { env.log.push(['mathlib.distance', a, b]); return Math.hypot(b.x - a.x, b.y - a.y); } },
        gamedata: state.gamedata,
        HexagonMath: {
            getHexB: () => 43.3, getHexWidth: () => 86.6, getHexRowHeight: () => 75,
            getGridWidth: (n: number) => n * 86.6, getGridHeight: (n: number) => n * 75
        },
        HexagonTexture: rec('HexagonTexture'),
        Config: { HEX_SIZE: 50 },
        BoxSprite: rec('BoxSprite'),
        graphics: rec('graphics'),
        ...extra(env, rec)
    };
    if (state.hexgrid !== undefined) env.globals.hexgrid = state.hexgrid;
    return env;
}

/** Globals the page provides on window that the legacy sandbox needs explicitly. */
function windowLike(state: Any) {
    return {
        location: { search: state.search || '' },
        devicePixelRatio: window.devicePixelRatio,
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
        document
    };
}

/** Bare globals the TS code resolves on globalThis; patched only while its steps run. */
const BARE = ['console', 'requestAnimationFrame', 'setTimeout', 'clearTimeout', 'navigator', 'performance'];

function runLegacy(state: Any, steps: (W: LegacyWorld, env: Env) => void, extra?: Parameters<typeof makeEnv>[1]): Env {
    const env = makeEnv(state, extra);
    const W = createLegacyWorld(FILES, { ...windowLike(state), ...env.globals });
    steps(W, env);
    return env;
}

function runTs(state: Any, steps: (W: LegacyWorld, env: Env) => void, extra?: Parameters<typeof makeEnv>[1]): Env {
    const env = makeEnv(state, extra);
    const W = window as unknown as LegacyWorld;
    const saved = new Map<string, PropertyDescriptor | undefined>();
    const patch = (obj: Any, key: string, value: unknown, tag: string) => {
        saved.set(tag + key, Object.getOwnPropertyDescriptor(obj, key));
        Object.defineProperty(obj, key, { value, configurable: true, writable: true, enumerable: true });
    };
    const restore = (obj: Any, key: string, tag: string) => {
        const d = saved.get(tag + key);
        if (d) Object.defineProperty(obj, key, d); else delete obj[key];
    };
    const windowKeys = Object.keys(env.globals).filter((k) => !BARE.includes(k));
    const before = window.location.href;
    if (state.search) window.history.replaceState(null, '', state.search);
    for (const k of windowKeys) patch(window, k, env.globals[k], 'w:');
    for (const k of BARE) patch(globalThis, k, env.globals[k], 'g:');
    const uiHandler = (window as Any).uiEvents?.handler;
    try {
        loadPortedFiles(FILES, window);
        steps(W, env);
    } finally {
        for (const k of BARE) restore(globalThis, k, 'g:');
        for (const k of windowKeys) restore(window, k, 'w:');
        window.history.replaceState(null, '', before);
        if ((window as Any).uiEvents) (window as Any).uiEvents.handler = uiHandler;
    }
    return env;
}

/** Methods the TS adds: webglScene's 3D view (step 2a, tests/client/cameraRig3D.test.ts) and the endless grid's followCamera. */
const TS_ONLY_METHODS = ['setView3D', 'cameraChanged', 'turnByFingers', 'followCamera'];

/** TS-only fields of webglScene: the jump vortex cones (9973535de). */
const TS_ONLY_FIELDS = ['jumpCones'];

/** TS-only calls dropped from the TS log (see the header). */
const TS_ONLY = ['CC.setCamera', 'updateMatrixWorld', 'traverseVisible', 'matrixWorldAutoUpdate', 'HG.followCamera',
    'PD.shipIconContainer.getArray']; // the 3D models' and jump cones' sync each frame (legacy webglScene never reads the icons)

/** TS log entry as legacy would have it: TS-only method names out of key lists. */
function normaliseTsEntry(entry: unknown): unknown {
    if (Array.isArray(entry)) return entry.filter((e) => !(typeof e === 'string' && TS_ONLY_METHODS.includes(e))).map(normaliseTsEntry);
    if (entry && typeof entry === 'object') return Object.fromEntries(Object.entries(entry).filter(([k]) => !TS_ONLY_FIELDS.includes(k)).map(([k, v]) => [k, normaliseTsEntry(v)]));
    return entry;
}

/** A deliberate TS change: both logs as they should then agree (the legacy log returned is unchanged). */
interface Adapt { legacy: (log: unknown[]) => unknown[]; ts: (log: unknown[]) => unknown[] }

function compare(state: () => Any, steps: (W: LegacyWorld, env: Env) => void, extra?: Parameters<typeof makeEnv>[1], adapt?: Adapt) {
    const legacy = runLegacy(state(), steps, extra);
    const ts = runTs(state(), steps, extra);
    ts.log = ts.log.filter((entry) => !TS_ONLY.some((text) => JSON.stringify(entry).includes(text))).map(normaliseTsEntry);
    const legacyLog = adapt ? adapt.legacy(legacy.log) : legacy.log;
    if (adapt) ts.log = adapt.ts(ts.log);
    expect(ts.log.length).toBe(legacyLog.length);
    ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacyLog[i]]));
    return legacy.log;
}

/** Record a step's result (or thrown error) in the log. */
function step(env: Env, name: string, fn: () => unknown) {
    env.log.push(['step', name, plain(outcome(fn))]);
}

const count = (log: unknown[], pred: (e: Any) => boolean) => log.filter(pred).length;
const has = (log: unknown[], text: string) => count(log, (e) => JSON.stringify(e).includes(text));

afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
});

beforeAll(() => {
    // jsdom has no canvas contexts; both worlds share this document, so one stub covers both.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((type: string) => (type === 'webgl' ? {} : null)) as never);
});

describe('loading', () => {
    it('the TS has the 3D view and endless-grid methods left out of the comparisons', () => {
        const ts = runTs({ gamedata: {} }, (W, env) => {
            for (const k of ['setView3D', 'cameraChanged', 'turnByFingers']) env.log.push([k, typeof W.webglScene[k]]);
            env.log.push(['followCamera', typeof W.webglHexGridRenderer.prototype.followCamera]);
        });
        expect(ts.log).toEqual(TS_ONLY_METHODS.map((k) => [k, 'function']));
    });

    it('defines the same globals with the same shapes', () => {
        const shape = (W: LegacyWorld, env: Env) => {
            for (const name of ['webglHexGridRenderer', 'canvasHexGridRenderer', 'phaseDirector', 'ShipWindowManager', 'animation']) {
                const C = W[name];
                env.log.push([name, typeof C, C.name, C.length, Object.keys(C), forInKeys(C.prototype), Object.getOwnPropertyNames(C.prototype)]);
            }
            // webglScene's 3D view methods (step 2a) are TS-only; checked to exist, then left out.
            const keys = (name: string) => forInKeys(W[name]).filter((k: string) => !TS_ONLY_METHODS.includes(k));
            for (const name of ['webglScene', 'webglSrcolling', 'webglZooming']) {
                env.log.push([name, plain(W[name]), keys(name), W[name].constructor.name]);
                for (const key of keys(name)) {
                    if (typeof W[name][key] === 'function') env.log.push([name, key, W[name][key].length]);
                }
            }
            step(env, 'animation()', () => W.animation());
            step(env, 'new animation', () => new W.animation());
            env.log.push(['handler set', typeof W.uiEvents.handler]);
        };
        const log = compare(() => ({ gamedata: {} }), shape);
        expect(log.length).toBeGreaterThan(40);
    });
});

describe('ShipWindowManager', () => {
    const ships = [
        { id: 1, name: 'a', team: 1, userid: 5 },
        { id: 2, name: 'b', team: 2, userid: 0 },
        { id: 3, name: 'c', team: '1', userid: '0' },
        { id: 4, name: 'd', team: 2, userid: 7 },
        { id: 5, name: 'e', team: '2', userid: 9 }
    ];
    const gamedatas: Array<[string, Any]> = [
        ['lobby', { gamephase: -2 }],
        ['string -2 is not the lobby', { gamephase: '-2', getPlayerTeam: () => 2 }],
        ['team 1', { gamephase: 3, getPlayerTeam: () => 1 }],
        ['team 2', { gamephase: 3, getPlayerTeam: () => 2 }],
        ['team "2"', { gamephase: 1, getPlayerTeam: () => '2' }],
        ['spectator undefined', { gamephase: 3, getPlayerTeam: () => undefined }],
        ['spectator null', { gamephase: 3, getPlayerTeam: () => null }],
        ['no gamedata', undefined]
    ];

    for (const [label, gamedata] of gamedatas) {
        it(`opens, replaces and closes windows per side (${label})`, () => {
            const log = compare(() => ({ gamedata }), (W, env) => {
                const ui = { renderShipWindows: (a: Any) => env.log.push(['render', a.ships.map((s: Any) => s.id)]) };
                for (const s of ships) step(env, `isLeftSide ${s.id}`, () => W.ShipWindowManager.isLeftSide(s));
                const m = new W.ShipWindowManager(ui);
                env.log.push(['fresh', plain(m), forInKeys(m)]);
                const order = [1, 2, 3, 4, 1, 5, 3];
                for (const id of order) {
                    const s = ships[id - 1];
                    step(env, `open ${id}`, () => m.open(s));
                    step(env, `isOpen`, () => ships.map((x) => m.isOpen(x)));
                }
                step(env, 'close 4', () => m.close(ships[3]));
                step(env, 'close absent', () => m.close({ id: 99 }));
                step(env, 'reopen 1', () => m.open(ships[0]));
                step(env, 'close a copy of an open ship', () => { m.close({ ...ships[0] }); return m.ships.map((x: Any) => x.id); });
                step(env, 'update', () => m.update());
                step(env, 'closeAll', () => m.closeAll(ships[0]));
                step(env, 'ships', () => m.ships.map((s: Any) => s.id));
            });
            if (gamedata) expect(count(log, (e) => e[0] === 'render')).toBeGreaterThan(8);
        });
    }
});

describe('Animation', () => {
    it('is the same empty constructor', () => {
        compare(() => ({}), (W, env) => {
            env.log.push([W.animation.name, W.animation.length, Object.keys(W.animation), Object.getOwnPropertyNames(W.animation.prototype)]);
            step(env, 'turningspeed', () => W.animation.turningspeed);
        });
    });
});

/**
 * TS only (3d-renderer): the grid plane's lines are drawn by a shader material, not a canvas texture
 * on a MeshBasicMaterial (fixes.endlessHexGrid.test.ts). Both materials are made a marker; the rest
 * (plane, position, opacity by zoom, game-space box) must match.
 */
const renameMaterial = (e: unknown): unknown => typeof e === 'string' ? e.replaceAll('ShaderMaterial', 'MeshBasicMaterial')
    : Array.isArray(e) ? e.map(renameMaterial) : e;
const GRID_MATERIAL: Adapt = {
    legacy: (log) => log
        .filter((e) => !JSON.stringify(e).includes('getHexGridTexture'))
        .map((e) => (JSON.stringify(e).startsWith('["new","THREE.MeshBasicMaterial"') ? ['grid material'] : e)),
    ts: (log) => log
        // the shader material's own setup, right after it is made
        .filter((e, i) => !(i > 0 && /^\["set","THREE\.ShaderMaterial#\d+\.(opacity|onBeforeRender)"/.test(JSON.stringify(e))
            && /ShaderMaterial/.test(JSON.stringify(log[i - 1])) && !/"step"/.test(JSON.stringify(log[i - 1]))))
        .map((e) => (JSON.stringify(e).startsWith('["new","THREE.ShaderMaterial"') ? ['grid material'] : renameMaterial(e)))
};

/** TS only: a resize keeps the starfield (and the 3D sky); legacy threw it away (its own was off). */
const RESIZE_KEEPS_STARS: Adapt = {
    legacy: (log) => log.filter((e) => !/StarField#\d+\.cleanUp/.test(JSON.stringify(e))),
    ts: (log) => log
};

describe('webglHexGridRenderer', () => {
    const spaces = [undefined, '', '-1x-1', '-1x12', '20x30', '21x10', '7x-1', 'x5', '12x'];
    for (const gamespace of spaces) {
        it(`renders the grid and game space (${String(gamespace)})`, () => {
            const log = compare(() => ({ gamedata: { gamespace } }), (W, env) => {
                const r = new W.webglHexGridRenderer('GRAPHICS');
                env.log.push(['fresh', plain(r), forInKeys(r)]);
                // The TS grid is endless (4599 hexes, following the camera; fixes.endlessHexGrid.test.ts).
                // Compared at legacy's size: legacy has no gridHexCount and ignores it.
                r.gridHexCount = 199;
                step(env, 'onZoom before render', () => r.onZoom(2));
                step(env, 'renderHexGrid', () => r.renderHexGrid({ add: (o: unknown) => env.log.push(['scene.add', sum(o)]) }, 0.1, 7));
                for (const z of [0.05, 0.5, 1, 1.0001, 2, 4.5, 7, 9]) {
                    step(env, `onZoom ${z}`, () => r.onZoom(z));
                    env.log.push(['opacity', z, String(r.material.opacity)]);
                }
                r.maxZoom = 1;
                step(env, 'onZoom maxZoom 1', () => r.onZoom(3));
                env.log.push(['opacity maxZoom 1', String(r.material.opacity)]);
                env.log.push(['final', plain({ min: r.minZoom, max: r.maxZoom, hexSize: r.hexSize, graphics: r.graphics })]);
            }, undefined, GRID_MATERIAL);
            expect(has(log, 'BoxSprite') > 0).toBe(gamespace === '20x30' || gamespace === '21x10' || gamespace === 'x5' || gamespace === '12x');
            expect(has(log, 'getHexGridTexture')).toBeGreaterThan(0);
        });
    }
});

describe('canvasHexGridRenderer', () => {
    const cases: Array<[string, Any]> = [
        ['no hexgrid global', { hexgrid: undefined, gamephase: 2, scrollY: 0 }],
        ['deployment, even row', { hexgrid: { hexWidth: () => 40, hexHeight: () => 35 }, gamephase: -1, scrollY: 0 }],
        ['odd row, whole counts', { hexgrid: { hexWidth: () => 26, hexHeight: () => 19 }, gamephase: 2, scrollY: 1 }],
        ['string phase', { hexgrid: { hexWidth: () => 55, hexHeight: () => 20 }, gamephase: '-1', scrollY: 3 }]
    ];
    for (const [label, c] of cases) {
        it(`draws the same hexagons and labels (${label})`, () => {
            const log = compare(() => ({ hexgrid: c.hexgrid }), (W, env) => {
                const hexgrid = { hexlinecolor: '#abc', hexlinewidth: 2, hexWidth: () => 30, hexHeight: () => 25, hexlenght: 20 };
                const gamedata = { gamephase: c.gamephase, zoom: 1.5, gamewidth: 130, gameheight: 95, scroll: { x: 3, y: c.scrollY }, scrollOffset: { x: 4, y: 6 } };
                const G = { drawHexagon: (...a: unknown[]) => env.log.push(['drawHexagon', sum(a.slice(1))]) };
                const dep = { drawDeploymentAreas: (cv: unknown) => env.log.push(['drawDeploymentAreas', sum(cv)]) };
                const r = new W.canvasHexGridRenderer(hexgrid, gamedata, G, dep);
                env.log.push(['fresh', plain(r), forInKeys(r)]);
                step(env, 'renderHexGridOnCanvas', () => r.renderHexGridOnCanvas('cid'));
            });
            if (c.hexgrid) expect(count(log, (e) => e[0] === 'drawHexagon')).toBeGreaterThan(12);
            else expect(JSON.stringify(log)).toContain('hexgrid is not defined');
        });
    }
});

describe('webglSrcolling', () => {
    it('scrolls, captures and fails to dispatch the same way', () => {
        compare(() => ({}), (W, env) => {
            const s = W.webglSrcolling;
            step(env, 'pos', () => s.getCurrentPosition());
            step(env, 'speed', () => s.getScrollingSpeed());
            step(env, 'onZoom 4', () => s.onZoom({ zoom: 4 }));
            step(env, 'onZoom none', () => s.onZoom({ zoom: 0 }));
            step(env, 'speed', () => s.getScrollingSpeed());
            step(env, 'stopped', () => s.scroll({ stopped: true, delta: { game: { x: 1, y: 1 } } }));
            let captured: Any = null;
            step(env, 'capture', () => s.scroll({ capture: (fn: Any) => { captured = fn; env.log.push(['captured', sum(fn)]); } }));
            step(env, 'captured scroll', () => captured({ delta: { game: { x: 3, y: 4 } } }));
            step(env, 'release', () => s.scroll({ release: true, delta: { game: { x: 9, y: 9 } } }));
            step(env, 'scroll', () => s.scroll({ delta: { game: { x: -2, y: 5 } } }));
            step(env, 'pos', () => ({ ...s.getCurrentPosition() }));
            step(env, 'scrollTo no dispatch', () => s.scrollTo({ x: 10, y: 20 }));
            s.dispatch = (p: Any) => env.log.push(['dispatch', { ...p }]);
            step(env, 'scrollTo', () => s.scrollTo({ x: 11, y: 21 }));
            env.log.push(['final', plain(s)]);
        });
    });
});

describe('webglZooming', () => {
    it('zooms, animates, binds the wheel and cancels events the same way', () => {
        const log = compare(() => ({}), (W, env) => {
            const z = W.webglZooming;
            step(env, 'zoom', () => z.getCurrentZoom());
            step(env, 'dispatchZoom without dispatcher', () => z.dispatchZoom(0.5));
            z.dispatcher = { dispatch: (e: Any) => env.log.push(['dispatch', e]) };
            for (const s of [1, 3, -0.4, -1, -3, 0.2]) step(env, `changeZoom ${s}`, () => { z.changeZoom(s); return z.zoomTarget; });
            z.zoom = 0.05;
            step(env, 'changeZoom below 0.1', () => { z.changeZoom(-1); return z.zoomTarget; });
            z.zoom = 1;
            for (let i = 0; i < 45; i++) step(env, `animate ${i}`, () => { z.animate(); return z.zoom; });
            z.zoomTarget = 1; z.zoom = 0.995;
            step(env, 'animate near 1', () => { z.animate(); return z.zoom; });
            z.zoomTarget = 0.5; z.zoom = 0.500001;
            step(env, 'animate near target', () => { z.animate(); return z.zoom; });
            step(env, 'init', () => z.init(makeElement(env)));
            for (const e of [{ detail: 3, pageX: 50, pageY: 60 }, { wheelDelta: -120 }, { wheelDelta: 240 }, { detail: -2 }]) {
                const ev: Any = makeEvent(env, 'wheel', e);
                step(env, 'wheel', () => { env.handlers.mousewheel![0]!(ev); return [z.zoomTarget, ev.cancelBubble, ev.cancel, ev.returnValue]; });
            }
            step(env, 'cancelEvent bare', () => { const e: Any = {}; const r = z.cancelEvent(e); return [r, e]; });
            env.state.nodeWithoutListener = true;
            step(env, 'bindEvent without addEventListener', () => z.bindEvent(makeElement(env)));
            env.log.push(['final', plain({ ...z, element: null, dispatcher: null })]);
        });
        expect(count(log, (e) => e[0] === 'dispatch')).toBeGreaterThan(30);
        expect(count(log, (e) => e[0] === 'raf')).toBeGreaterThan(40);
    });
});

describe('PhaseDirector', () => {
    function strategies(env: Env) {
        const make = (name: string) => {
            const C: Any = function (this: Any, cc: unknown) { env.log.push(['new', name, sum(cc)]); this.name = name; this.inactive = false; };
            Object.defineProperty(C, 'name', { value: name });
            C.prototype.activate = function (...a: unknown[]) {
                env.log.push([`${name}.activate`, sum(a.slice(0, 6)), a.length, a[6] === undefined]);
                if (env.state.activateReturns === 'sub') return Object.create(C.prototype, { constructor: { value: Object }, name: { value: 'sub of ' + name }, inactive: { value: false } });
                return env.state.activateReturns === 'other' ? { name: 'other', inactive: false, onEvent() {}, render() {}, deactivate() {} } : this;
            };
            C.prototype.update = function (g: Any) { env.log.push([`${name}.update`, g.label]); };
            C.prototype.deactivate = function () { env.log.push([`${name}.deactivate`]); };
            C.prototype.onEvent = function (n: string, p: unknown) { env.log.push([`${name}.onEvent`, n, sum(p)]); };
            C.prototype.render = function (...a: unknown[]) { env.log.push([`${name}.render`, sum(a)]); };
            C.prototype.isAnimating = function () { env.log.push([`${name}.isAnimating`]); return env.state.animating; };
            return C;
        };
        const out: Record<string, unknown> = {};
        for (const n of ['ReplayPhaseStrategy', 'WaitingPhaseStrategy', 'DeploymentPhaseStrategy', 'InitialPhaseStrategy', 'MovementPhaseStrategy', 'PreFiringPhaseStrategy', 'FirePhaseStrategy']) out[n] = make(n);
        return out;
    }

    const moduleSets: Array<[string, Any]> = [
        ['no optional modules', {}],
        ['all optional modules', { savedOrders: true, mineSweep: true, moveLock: true, officers: 'fn' }],
        ['officers without prefetch', { officers: 'obj', moveLock: true }]
    ];

    for (const [label, mods] of moduleSets) {
        it(`picks, updates and swaps strategies (${label})`, () => {
            const log = compare(() => ({ animating: 'yes' }), (W, env) => {
                const pd = new W.phaseDirector('GFX');
                env.log.push(['fresh', plain(pd), forInKeys(pd)]);
                step(env, 'relay before init', () => pd.relayEvent('X', {}));
                step(env, 'render before init', () => pd.render('S', 'C', 1));
                step(env, 'isAnimating before init', () => pd.isAnimating());
                step(env, 'init', () => pd.init('CONV', 'SCENE'));
                const g = (label: string, p: Any) => ({ label, isPlayerInGame: () => p.inGame !== false, replay: p.replay, status: p.status, waiting: p.waiting, gamephase: p.phase });
                const sequence: Array<[string, Any]> = [
                    ['not in game', { inGame: false, phase: 2 }], ['replay', { replay: true, phase: 3 }], ['surrendered', { status: 'SURRENDERED', phase: 1 }],
                    ['finished', { status: 'FINISHED', phase: 1 }], ['waiting', { waiting: true, phase: 2 }], ['default 4', { phase: 4 }],
                    ['deploy', { phase: -1 }], ['deploy again', { phase: -1 }], ['initial', { phase: 1 }], ['movement', { phase: 2 }],
                    ['prefire', { phase: 5 }], ['fire', { phase: 3 }], ['fire again', { phase: 3 }], ['string phase', { phase: '3' }], ['active', { status: 'ACTIVE', phase: 2 }]
                ];
                for (const [name, p] of sequence) {
                    step(env, name, () => pd.receiveGamedata(g(name, p), 'SCENE'));
                    step(env, 'relay', () => pd.relayEvent('Click', { n: name }));
                    step(env, 'render', () => pd.render('S', 'C', 2));
                    step(env, 'isAnimating', () => pd.isAnimating());
                }
                pd.phaseStrategy.inactive = true;
                step(env, 'relay inactive', () => pd.relayEvent('Y', {}));
                step(env, 'render inactive', () => pd.render('S', 'C', 2));
                step(env, 'isAnimating inactive', () => pd.isAnimating());
                pd.phaseStrategy.inactive = false;
                pd.phaseStrategy.isAnimating = 5;
                step(env, 'isAnimating not a function', () => pd.isAnimating());
                env.state.activateReturns = 'sub';
                step(env, 'activate returns a subclass instance', () => pd.receiveGamedata(g('sub', { phase: 1 }), 'SCENE'));
                step(env, 'same phase on the subclass instance', () => pd.receiveGamedata(g('sub again', { phase: 1 }), 'SCENE'));
                env.state.activateReturns = 'other';
                step(env, 'activate returns another object', () => pd.receiveGamedata(g('other', { phase: 1 }), 'SCENE'));
                step(env, 'after', () => pd.phaseStrategy.name);
                env.log.push(['final', plain({ ...pd, phaseStrategy: pd.phaseStrategy && pd.phaseStrategy.name })]);
            }, (env, rec) => {
                const extra: Record<string, unknown> = {
                    ShipIconContainer: rec('ShipIconContainer'), EWIconContainer: rec('EWIconContainer'),
                    BallisticIconContainer: rec('BallisticIconContainer'), UIManager: rec('UIManager'),
                    ...strategies(env)
                };
                if (mods.savedOrders) extra.savedOrders = rec('savedOrders');
                if (mods.mineSweep) extra.mineSweep = rec('mineSweep');
                if (mods.moveLock) extra.moveLock = rec('moveLock');
                if (mods.officers === 'fn') extra.officers = { prefetchRedlineClip: () => env.log.push(['prefetchRedlineClip']) };
                if (mods.officers === 'obj') extra.officers = { prefetchRedlineClip: 'nope' };
                return extra;
            });
            expect(count(log, (e) => typeof e[0] === 'string' && e[0].endsWith('.update'))).toBeGreaterThanOrEqual(2);
            expect(count(log, (e) => typeof e[0] === 'string' && e[0].endsWith('.deactivate'))).toBeGreaterThan(5);
            expect(has(log, '"new","UIManager"')).toBeGreaterThan(0);
            if (mods.officers === 'fn') expect(count(log, (e) => e[0] === 'prefetchRedlineClip')).toBeGreaterThan(5);
        });
    }
});

describe('webglScene', () => {
    const pd = (rec: Any) => rec('PD');

    function init(W: LegacyWorld, env: Env, rec: Any) {
        const el = makeElement(env);
        step(env, 'init', () => W.webglScene.init('#webgl', el, rec('HG'), pd(rec), { label: 'G' }, rec('CC')));
    }

    const touch = (env: Env, type: string, pts: Array<[number, number]>) =>
        makeEvent(env, type, { type, originalEvent: { touches: pts.map(([x, y]) => ({ pageX: x, pageY: y })) } });
    const mouse = (env: Env, type: string, x: number, y: number, extra: Any = {}) =>
        makeEvent(env, type, { type, pageX: x, pageY: y, button: 0, originalEvent: {}, ...extra });

    it('does nothing but remember the zoom before init', () => {
        compare(() => ({ gamedata: {} }), (W, env) => {
            const s = W.webglScene;
            step(env, 'customEvent', () => s.customEvent('A', {}));
            step(env, 'moveCamera', () => s.moveCamera({ x: 1, y: 2 }));
            step(env, 'moveCameraTo', () => s.moveCameraTo({ x: 1, y: 2 }));
            step(env, 'zoomCamera', () => s.zoomCamera(2.5, 1));
            step(env, 'receiveGamedata', () => s.receiveGamedata({}));
            step(env, 'onWindowResize', () => s.onWindowResize());
            step(env, 'relay through uiEvents', () => W.uiEvents.relay('B', { b: 1 }));
            env.log.push(['final', plain(s)]);
        });
    });

    for (const search of ['', '?perf=1']) {
        it(`init builds the scene and paints, then idles (${search || 'no perf'})`, () => {
            const log = compare(() => ({ gamedata: {}, search, pageWidth: 1600, pageHeight: 900, animating: false }), (W, env) => {
                init(W, env, env.globals.__rec as Any);
                const s = W.webglScene;
                for (let i = 0; i < 6; i++) step(env, `render ${i}`, () => { s.render(); return s.framesToRender; });
                env.state.animating = true;
                step(env, 'render animating', () => { s.render(); return s.framesToRender; });
                env.state.animating = false;
                step(env, 'requestRender', () => s.requestRender());
                step(env, 'render after request', () => { s.render(); return s.framesToRender; });
                env.log.push(['final', plain({ ...s, element: null })]);
            }, (_env, rec) => ({ __rec: rec }));
            expect(has(log, 'PD.render')).toBeGreaterThan(0);
            expect(has(log, 'renderHexGrid')).toBeGreaterThan(0);
            if (search) expect(has(log, '[FV load]')).toBeGreaterThan(3);
        });
    }

    it('shows the WebGL notice and rethrows when the renderer cannot start', () => {
        const log = compare(() => ({ gamedata: {}, noWebGL: true, pageWidth: 800, pageHeight: 600 }), (W, env) => {
            init(W, env, env.globals.__rec as Any);
            env.log.push(['final', plain({ ...W.webglScene, element: null })]);
        }, (_env, rec) => ({ __rec: rec }));
        expect(has(log, 'webglUnavailable')).toBeGreaterThan(0);
        expect(has(log, 'Error creating WebGL context')).toBeGreaterThan(0);
    });

    it('turns mouse, wheel, key and UI input into the same camera moves and events', () => {
        const log = compare(() => ({ gamedata: { showLoS: false }, pageWidth: 1600, pageHeight: 900, animating: false }), (W, env) => {
            init(W, env, env.globals.__rec as Any);
            const s = W.webglScene;
            const frames = (n: number) => { for (let i = 0; i < n; i++) step(env, 'frame', () => { s.render(); return [s.zoom, s.zoomTarget, s.framesToRender]; }); };

            // Wheel zoom in and out, animated by the render loop.
            for (const e of [{ wheelDelta: 120 }, { detail: 3 }, { wheelDelta: -120 }, { detail: -6 }]) {
                step(env, 'wheel', () => { env.handlers.mousewheel![0]!(e); return s.zoomTarget; });
                frames(8);
            }
            frames(60);
            // A short drag (a click) and a long drag (a scroll), then a mouse-out mid-drag.
            step(env, 'down', () => s.mouseDown(mouse(env, 'mousedown', 100, 100, { ctrlKey: true })));
            step(env, 'move', () => s.mouseMove(mouse(env, 'mousemove', 103, 104)));
            step(env, 'up', () => s.mouseUp(mouse(env, 'mouseup', 103, 104)));
            step(env, 'down 2', () => s.mouseDown(mouse(env, 'mousedown', 200, 200)));
            for (const [x, y] of [[215, 190], [240, 170], [260, 150]] as Array<[number, number]>) step(env, 'drag', () => s.mouseMove(mouse(env, 'mousemove', x, y)));
            step(env, 'up 2', () => s.mouseUp(mouse(env, 'mouseup', 260, 150, { shiftKey: true })));
            step(env, 'down 25px', () => s.mouseDown(mouse(env, 'mousedown', 400, 400)));
            step(env, 'drag 25px', () => s.mouseMove(mouse(env, 'mousemove', 415, 420)));
            step(env, 'up 25px', () => s.mouseUp(mouse(env, 'mouseup', 415, 420)));
            step(env, 'move idle', () => s.mouseMove(mouse(env, 'mousemove', 300, 310)));
            step(env, 'down 3', () => s.mouseDown(mouse(env, 'mousedown', 10, 10)));
            step(env, 'out dragging', () => s.mouseOut({}));
            step(env, 'out', () => s.mouseOut({}));
            step(env, 'over', () => s.mouseOver({}));
            step(env, 'drag without last position', () => { s.lastDraggingPosition = null; s.dragging = false; s.drag(mouse(env, 'mousemove', 50, 60)); return s.lastDraggingPosition; });
            // Line of sight: mouse-down relays instead of dragging (left button only).
            W.gamedata.showLoS = true;
            step(env, 'los down', () => s.mouseDown(mouse(env, 'mousedown', 30, 40, { altKey: true })));
            step(env, 'los down right button', () => s.mouseDown(mouse(env, 'mousedown', 30, 40, { button: 2 })));
            step(env, 'los down middle button', () => s.mouseDown(mouse(env, 'mousedown', 30, 40, { button: 1 })));
            step(env, 'los up', () => s.mouseUp(mouse(env, 'mouseup', 30, 40, { metaKey: true })));
            W.gamedata.showLoS = false;
            // Camera moves and zoom from outside.
            step(env, 'moveCamera', () => s.moveCamera({ x: 12, y: -7 }));
            step(env, 'moveCameraTo', () => s.moveCameraTo({ x: 100, y: 50 }));
            for (const zm of [0.5, 6.5, 7.5, 3]) step(env, `zoomCamera ${zm}`, () => s.zoomCamera(zm, zm > 5 ? 'yes' : 0));
            step(env, 'customEvent', () => s.customEvent('Hello', { a: 1 }));
            step(env, 'receiveGamedata', () => s.receiveGamedata({ label: 'G2' }));
            step(env, 'uiEvents relay', () => W.uiEvents.relay('FromUi', { u: 2 }));
            // Keys: spacebar is suppressed unless typing.
            for (const [key, target] of [[' ', { tagName: 'div' }], [' ', { tagName: 'input' }], [' ', { tagName: 'TEXTAREA' }], [' ', { tagName: 'select' }],
                [' ', { isContentEditable: true }], [' ', null], [' ', {}], ['a', { tagName: 'DIV' }]] as Array<[string, Any]>) {
                step(env, 'keyDown', () => s.keyDown(makeEvent(env, 'keydown', { key, target })));
                step(env, 'keyUp', () => s.keyUp(makeEvent(env, 'keyup', { key, target })));
            }
            // Resize.
            env.state.pageWidth = 1200; env.state.pageHeight = 700;
            step(env, 'resize', () => s.onWindowResize());
            step(env, 'resize no starField', () => { const f = s.starField; s.starField = null; s.onWindowResize(); s.starField = f; });
            env.log.push(['final', plain({ ...s, element: null, dragging: typeof s.dragging })]);
        }, (_env, rec) => ({ __rec: rec }), RESIZE_KEEPS_STARS);
        expect(count(log, (e) => JSON.stringify(e).includes('ClickEvent'))).toBeGreaterThanOrEqual(2);
        expect(has(log, 'ScrollEvent')).toBeGreaterThan(3);
        expect(has(log, 'MouseDownEvent')).toBeGreaterThan(0);
        expect(has(log, 'MouseMoveEvent')).toBeGreaterThan(0);
        expect(count(log, (e) => JSON.stringify(e).includes('"animationReady":true'))).toBeGreaterThan(0);
        expect(count(log, (e) => e[0] === 'keydown' && e[1] === 'preventDefault')).toBe(3);
    });

    it('handles long-press, drag, LoS move and pinch on touch screens the same way', () => {
        const log = compare(() => ({ gamedata: { showLoS: false }, pageWidth: 1600, pageHeight: 900, animating: false }), (W, env) => {
            init(W, env, env.globals.__rec as Any);
            const s = W.webglScene;
            const fire = () => { for (const [id, fn] of [...env.timers]) { env.timers.delete(id); fn(); } };
            // Long press: held still, the timer fires a shift-click; lifting then does not click.
            step(env, 'start', () => s.touchstart(touch(env, 'touchstart', [[100, 100]])));
            step(env, 'tiny move', () => s.touchmove(touch(env, 'touchmove', [[104, 103]])));
            step(env, 'long press fires', fire);
            step(env, 'end', () => s.touchend(touch(env, 'touchend', [])));
            // A press that moves more than 10px cancels the long press, drags, and does not click.
            step(env, 'start 2', () => s.touchstart(touch(env, 'touchstart', [[100, 100]])));
            for (const [x, y] of [[106, 108], [112, 114], [140, 160]] as Array<[number, number]>) step(env, 'move 2', () => s.touchmove(touch(env, 'touchmove', [[x, y]])));
            step(env, 'timers left', () => env.timers.size);
            step(env, 'end 2', () => s.touchend(touch(env, 'touchend', [])));
            // A quick tap clicks.
            step(env, 'tap start', () => s.touchstart(touch(env, 'touchstart', [[300, 200]])));
            step(env, 'tap end', () => s.touchend(touch(env, 'touchend', [])));
            // Line of sight: one-finger moves are mouse moves.
            W.gamedata.showLoS = true;
            step(env, 'los start', () => s.touchstart(touch(env, 'touchstart', [[50, 50]])));
            step(env, 'los move', () => s.touchmove(touch(env, 'touchmove', [[80, 90]])));
            step(env, 'los end', () => s.touchend(touch(env, 'touchend', [])));
            W.gamedata.showLoS = false;
            // Pinch: the second finger cancels the long press; spreading zooms in, pinching out.
            step(env, 'pinch start 1', () => s.touchstart(touch(env, 'touchstart', [[100, 100]])));
            step(env, 'pinch start 2', () => s.touchstart(touch(env, 'touchstart', [[100, 100], [200, 100]])));
            for (const d of [100, 140, 60, 20, 900, 2000, 600, 100, 97]) step(env, `pinch ${d}`, () => { s.touchmove(touch(env, 'touchmove', [[100, 100], [100 + d, 100]])); return [s.zoom, s.lastPinchDistance]; });
            step(env, 'one finger while pinching', () => s.touchmove(touch(env, 'touchmove', [[150, 150]])));
            step(env, 'lift one', () => s.touchend(touch(env, 'touchend', [[100, 100]])));
            step(env, 'lift all', () => s.touchend(touch(env, 'touchend', [])));
            step(env, 'three fingers', () => s.touchstart(touch(env, 'touchstart', [[1, 1], [2, 2], [3, 3]])));
            step(env, 'three fingers move', () => s.touchmove(touch(env, 'touchmove', [[1, 1], [2, 2], [3, 3]])));
            step(env, 'lift to two', () => s.touchend(touch(env, 'touchend', [[1, 1], [2, 2]])));
            fire();
            env.log.push(['final', plain({ ...s, element: null, dragging: typeof s.dragging, lastTouchMove: null })]);
        }, (_env, rec) => ({ __rec: rec }));
        expect(count(log, (e) => e[0] === 'vibrate')).toBe(1);
        expect(count(log, (e) => JSON.stringify(e).includes('ClickEvent'))).toBeGreaterThanOrEqual(2);
        expect(count(log, (e) => JSON.stringify(e).includes('"shiftKey":true'))).toBeGreaterThan(0);
        expect(has(log, 'MouseMoveEvent')).toBeGreaterThan(0);
        expect(has(log, 'ZoomEvent')).toBeGreaterThan(3);
    });
});
