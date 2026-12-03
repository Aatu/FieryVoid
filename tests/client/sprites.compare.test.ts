/**
 * Legacy vs TS: the 12 sprite classes in renderer/sprite/. Each world gets its own recording
 * fake THREE, recording canvases and stubs, runs the same scenario, and must produce the same
 * THREE objects, canvas calls, console output and sprite state, in the same order.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createFakeRenderer } from './support/fakeThree';
import { createLegacyWorld, loadJQuery, type LegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { installCanvasRecorder } from './support/recordingContext';

const SPRITES = [
    'webglSprite', 'HexagonSprite', 'ShipEWSprite', 'ShipSelectedSprite', 'ShipIniOrderSprite', 'BoxSprite',
    'PlainSprite', 'LineSprite', 'BallisticSprite', 'BallisticLineSprite', 'TextSprite', 'HexNumberSprite'
];
const SPRITE_FILES = SPRITES.map((name) => `client/renderer/sprite/${name}.js`);
const SUPPORT_FILES = ['client/lib/graphics.js', 'client/lib/HexagonMath.js', 'client/lib/AbstractCanvas.js', 'client/mathlib.js',
    'client/model/hexagon/Cube.js', 'client/model/hexagon/Offset.js'];

/** The error the fake image loader fails with; the only unhandled rejection the tests expect. */
const LOAD_FAILURE = 'FAKE_TEXTURE_LOAD_FAILURE';

/** Everything one world's sprites can touch, all recorded into `log`. */
function createEnvironment(log: unknown[]) {
    const fake = createFakeRenderer();
    const images: FakeImage[] = [];
    class FakeImage {
        onload: (() => void) | null = null;
        private _src = '';
        constructor() { images.push(this); log.push(['new Image', images.length]); }
        set src(value: string) { this._src = value; log.push(['Image.src', value]); }
        get src() { return this._src; }
    }
    return {
        fake, images, FakeImage,
        Config: { HEX_SIZE: 50, MAX_CONCURRENT_IMAGES: 2 },
        AssetManager: { getSmartImagePath: (p: string) => (p.endsWith('.png') ? p.replace('.png', '.webp') : p) },
        HexagonTexture: {
            renderHexGrid: (...args: unknown[]) => {
                // A 5th argument is `repeat`; BallisticSprite passes a ctx there by mistake (see BallisticSprite.ts).
                log.push(['renderHexGrid', toPlain(args.slice(0, 4)), args.length > 4 ? 'with 5th argument' : 'no 5th argument']);
                return args.length > 4 ? undefined : document.createElement('canvas');
            }
        },
        webglScene: { requestRender: () => log.push('requestRender') },
        console: {
            warn: (...a: unknown[]) => log.push(['console.warn', toPlain(a)]),
            error: (...a: unknown[]) => log.push(['console.error', toPlain(a)]),
            log: (...a: unknown[]) => log.push(['console.log', toPlain(a)])
        }
    };
}

type Environment = ReturnType<typeof createEnvironment>;

function legacyClasses(env: Environment): LegacyWorld {
    return createLegacyWorld([...SUPPORT_FILES, ...SPRITE_FILES], {
        THREE: env.fake.THREE, document, $: window.$, Config: env.Config, AssetManager: env.AssetManager,
        HexagonTexture: env.HexagonTexture, webglScene: env.webglScene, console: env.console, Image: env.FakeImage,
        setTimeout: (fn: () => void, ms?: number) => setTimeout(fn, ms)
    });
}

function tsClasses(env: Environment): LegacyWorld {
    window.THREE = env.fake.THREE as unknown as typeof window.THREE;
    window.Config = env.Config;
    window.AssetManager = env.AssetManager;
    window.HexagonTexture = env.HexagonTexture as unknown as Window['HexagonTexture'];
    window.webglScene = env.webglScene as unknown as Window['webglScene'];
    delete (window as Partial<Window>).textureQueue;
    delete (window as Partial<Window>).activeTextureLoads;
    vi.stubGlobal('Image', env.FakeImage);
    vi.spyOn(console, 'warn').mockImplementation(env.console.warn);
    vi.spyOn(console, 'error').mockImplementation(env.console.error);
    const target = {} as LegacyWorld;
    loadPortedFiles(SPRITE_FILES, target as unknown as Window);
    return target;
}

/** Own-key snapshot with keys sorted (ShipEWSprite/ShipSelectedSprite differ only in key order; see their .ts files). */
function sortedState(value: object): unknown {
    const plain = toPlain(value) as Record<string, unknown>;
    return Object.fromEntries(Object.keys(plain).sort().map((k) => [k, plain[k]]));
}

/** How legacy code would see a class: its name, prototype chain and enumerable prototype methods. */
function classShape(C: { name: string; prototype: object }, instance: object) {
    const chain: string[] = [];
    // Stop before the root Object.prototype, whichever realm it belongs to.
    for (let p: object | null = C.prototype; p && Object.getPrototypeOf(p) !== null; p = Object.getPrototypeOf(p)) {
        chain.push(Object.prototype.hasOwnProperty.call(p, 'constructor') ? (p as { constructor: { name: string } }).constructor.name : '(inherits constructor)');
    }
    return { name: C.name, chain, prototypeKeys: forInKeys(Object.getPrototypeOf(instance)), instanceConstructor: (instance as { constructor: { name: string } }).constructor.name };
}

/** The scenario, run identically in each world. Returns everything observable. */
async function scenario(classes: LegacyWorld, globals: LegacyWorld, env: Environment, log: unknown[]) {
    const C = classes;
    const out: Record<string, unknown> = {};
    const size = { width: 120, height: 80 };
    const flush = () => vi.runAllTimersAsync();

    // --- webglSprite: image loading (queue of 2, WebP fallback, failure), cache, methods
    const ready: unknown[] = [];
    const a = new C.webglSprite('img/a.png', size, 3);
    const a2 = new C.webglSprite('img/a.png', size); // same image: shares the load
    const b = new C.webglSprite('img/b.png', { width: 64, height: 64 }, 1);
    const c = new C.webglSprite('img/c.png', size, 2);
    const d = new C.webglSprite('img/d.jpg', size, 2);
    const blank = new C.webglSprite(null, size, 0);
    for (const [name, s] of Object.entries({ a, a2, b, c, d, blank })) s.whenTextureReady((t: { id: number }) => ready.push([name, t.id]));
    await flush();
    out.queueAfterKickoff = { pending: env.fake.pendingLoads.map((p) => p.url), active: globals.activeTextureLoads, queued: globals.textureQueue.length };
    // Settle every load as it comes: a succeeds; b's WebP fails, its PNG succeeds; c fails twice; d succeeds.
    for (let i = 0; i < env.fake.pendingLoads.length; i++) {
        const load = env.fake.pendingLoads[i]!;
        if (load.url === 'img/b.webp' || load.url === 'img/c.webp' || load.url === 'img/c.png') load.onError(new Error(LOAD_FAILURE));
        else load.onLoad({ width: 20, height: 15 }); // 300 pixels: every alpha value occurs
        await flush();
    }
    out.loads = env.fake.pendingLoads.map((p) => p.url);
    out.queueAtEnd = { active: globals.activeTextureLoads, queued: globals.textureQueue.length };
    out.ready = ready;
    out.texturesShared = a.uniforms.spriteTexture.value === a2.uniforms.spriteTexture.value;

    a.hide(); a.show(); a.setPosition({ x: 5, y: -7 }); a.setOpacity(0.5); a.setOverlayColorAlpha(0.25);
    a.setOverlayColor({ r: 1 }); a.setScale(2, 3); a.setFacing(90);
    const damage = document.createElement('canvas');
    a.setDamageMap(damage, 0.7); a.setDamageMap(damage, 0.2); a.setDamageMap(null); a.setDamageMap(damage, 1);
    a.destroy(); blank.destroy();
    out.webgl = [a, a2, b, c, d, blank].map(sortedState);

    // --- subclasses and standalone sprites
    const hexes = [new C.HexagonSprite(), new C.HexagonSprite(5, 2), new C.HexagonSprite(0, 0.5)];
    const ew = new C.ShipEWSprite(size, 4);
    ew.update(0, 0); ew.update(2, 0); ew.update(2, 0); ew.update(5, 1); ew.update(0, 4);
    const selected = [
        new C.ShipSelectedSprite(size, 1, 'mine', false), new C.ShipSelectedSprite(size, 1, 'mine', true),
        new C.ShipSelectedSprite(size, 1, 'ally', true), new C.ShipSelectedSprite(size, 1, 'enemy', false),
        new C.ShipSelectedSprite(size, 1, 'terrain', true), new C.ShipSelectedSprite(size, 1, 'whatever', false),
        new C.ShipSelectedSprite(size, 1, 'team3', false, [10.4, 200.6, 30]), new C.ShipSelectedSprite(size, 1, 'team3', true, [10.4, 200.6, 30]),
        new C.ShipSelectedSprite(size, 1, 'team3', false, [1, 2, 3]) // cached: colour ignored
    ];
    const ini = new C.ShipIniOrderSprite(size, 6);
    ini.setLabel('3'); ini.setLabel('3'); ini.setLabel('10+'); ini.setZoom(0.5); ini.setZoom(2); ini.setZoom(7); ini.setLabel(''); ini.setLabel('1234567');
    const box = new C.BoxSprite(size, 4, 2, 0xff0000, 0.6); box.hide(); box.setPosition({ x: 1, y: 2 });
    const plains = [new C.PlainSprite(size, 1, 0x00ff00, 0.3), new C.PlainSprite(size, 1, 0x00ff00, 0.3, 1), new C.PlainSprite({ width: 300, height: 50 }, 2, 1, 1, 3), new C.PlainSprite({ width: 50, height: 300 }, 2, 1, 1, '3')];
    const line = new C.LineSprite({ x: 0, y: 0 }, { x: 30, y: 40 }, 3, 2, 0xffffff, 0.8, { blending: 'AdditiveBlending' });
    line.multiplyOpacity(0.5); line.setStartAndEnd({ x: -5, y: 5 }, { x: 5, y: -5 }); line.setFacing(45); line.hide(); line.show(); line.destroy();
    const line2 = new C.LineSprite({ x: 1, y: 1 }, { x: 2, y: 9 }, 1);
    const texture = new env.fake.THREE.CanvasTexture('preset');
    const ballistics = [
        new C.BallisticSprite({ x: 1, y: 2 }, 'hexRed'), new C.BallisticSprite({ x: 3, y: 4 }, 'hexClear'),
        new C.BallisticSprite({ x: 5, y: 6 }, 'unknown'), new C.BallisticSprite({ x: 7, y: 8 }, texture),
        new C.BallisticSprite({ x: 9, y: 0 }, 'hexBlue', 'Sustained Fire Mode Extended', '#336699'),
        new C.BallisticSprite({ x: 9, y: 1 }, 'hexBlue', 'Sustained Fire Mode Extended', '#336699'), // cached
        new C.BallisticSprite({ x: 9, y: 2 }, 'hexBlue', '@w=230.4 tail', '#336699'), // a line exactly at the wrap width
        new C.BallisticSprite({ x: 2, y: 2 }, 'hexGreen', 'Go', '#ff0000', 'img/icon.png'),
        new C.BallisticSprite({ x: 2, y: 3 }, 'hexGreen', '', '#ff0000', 'img/icon2.png')
    ];
    env.images.forEach((img) => img.onload?.());
    const arrows = [
        new C.BallisticLineSprite({ x: 0, y: 0 }, { x: 100, y: 50 }, 4, 0, 0xffaa00, 0.7),
        new C.BallisticLineSprite({ x: 3, y: 3, z: 1 }, { x: 3, y: 3, z: 1 }, 4, 5, 1, 1)
    ];
    arrows[0].setPosition({ x: 4, y: 4 }); arrows[0].destroy(); arrows[1].destroy();
    const texts = [new C.TextSprite('Hello'), new C.TextSprite('7', '#f00', 3, { size: 64, fontSize: '20px', font: 'Arial' })];
    texts[0].setScale(2, 2); texts[0].setOpacity(0.4); texts[0].setPosition({ x: 1, y: 1 }); texts[1].destroy();
    const numbers = [outcome(() => sortedState(new C.HexNumberSprite({ x: 1, y: 1 }, 'x'))), outcome(() => new C.HexNumberSprite({ x: 1, y: 1 }, 'x', 'Ion Field'))];

    out.instances = {
        hexes: hexes.map(sortedState), ew: sortedState(ew), selected: selected.map(sortedState), ini: sortedState(ini),
        box: sortedState(box), plains: plains.map(sortedState), lines: [line, line2].map(sortedState), ballistics: ballistics.map(sortedState),
        arrows: arrows.map(sortedState), texts: texts.map(sortedState), numbers
    };
    out.ownKeys = { ew: Object.keys(ew), selected: Object.keys(selected[0]), box: Object.keys(box), plain: Object.keys(plains[0]), ini: Object.keys(ini), line: Object.keys(line), hex: Object.keys(hexes[0]) };
    out.shapes = Object.fromEntries(SPRITES.map((name) => [name, classShape(C[name], ({ webglSprite: a, HexagonSprite: hexes[0], ShipEWSprite: ew, ShipSelectedSprite: selected[0], ShipIniOrderSprite: ini, BoxSprite: box, PlainSprite: plains[0], LineSprite: line, BallisticSprite: ballistics[0], BallisticLineSprite: arrows[0], TextSprite: texts[0], HexNumberSprite: (numbers[0] as { ok?: object }).ok ?? {} } as Record<string, object>)[name]!)]));
    out.log = toPlain([...env.fake.log, ...log]);
    return out;
}

beforeAll(() => {
    loadJQuery();
});

beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = '<script type="x-shader/x-vertex" id="spriteVertexShader">void main() {}</script>'
        + '<script type="x-shader/x-fragment" id="spriteFragmentShader">void main() { gl_FragColor = vec4(1.0); }</script>';
});

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
});

describe('sprites', () => {
    it('build the same THREE objects, canvas drawings and state as the legacy sprites', async () => {
        const legacyLog: unknown[] = [];
        const legacyEnv = createEnvironment(legacyLog);
        installCanvasRecorder(legacyLog);
        const legacyWorld = legacyClasses(legacyEnv);
        const legacy = await scenario(legacyWorld, legacyWorld, legacyEnv, legacyLog);
        vi.restoreAllMocks();

        const tsLog: unknown[] = [];
        const tsEnv = createEnvironment(tsLog);
        installCanvasRecorder(tsLog);
        const ts = await scenario(tsClasses(tsEnv), window as unknown as LegacyWorld, tsEnv, tsLog);

        // The one documented difference: ShipEWSprite sets DEW/CCEW before calling the parent
        // constructor, which an ES class can't. Same keys, different order. (ShipSelectedSprite's
        // unused copies were dropped in ts-client-fixes; legacy is patched to match.)
        const legacyKeys = legacy.ownKeys as Record<string, string[]>;
        const tsKeys = ts.ownKeys as Record<string, string[]>;
        for (const name of ['ew']) {
            expect(legacyKeys[name]!.slice(0, 2)).toEqual(['DEW', 'CCEW']);
            expect(tsKeys[name]).toEqual([...legacyKeys[name]!.slice(2), 'DEW', 'CCEW']);
            delete legacyKeys[name]; delete tsKeys[name];
        }

        // Guard against a vacuous pass: the scenario must really exercise the load queue (2 at a
        // time), the WebP->PNG fallback, a double failure, and texture sharing.
        expect(legacy.queueAfterKickoff).toEqual({ pending: ['img/a.webp', 'img/b.webp'], active: 2, queued: 2 });
        expect(legacy.loads).toEqual(['img/a.webp', 'img/b.webp', 'img/c.webp', 'img/b.png', 'img/c.png', 'img/d.jpg']);
        expect((legacy.ready as unknown[][]).map((r) => r[0])).toEqual(['a', 'a2', 'b', 'd']);
        expect(legacy.texturesShared).toBe(true);
        expect((legacy.log as unknown[]).length).toBeGreaterThan(900);

        for (const key of Object.keys(legacy)) {
            expect(ts[key], `scenario part "${key}"`).toEqual(legacy[key]);
        }
    });

});
