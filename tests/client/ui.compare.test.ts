/**
 * Legacy vs TS: graphics, AbstractCanvas, Settings, gameOptions and uiEvents.
 * Drawing is compared as recorded canvas calls, DOM output as HTML/attributes, side effects as
 * logs (events dispatched, localStorage writes, console output). Never pixels.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGameOptions, registerGameOptionsBootstrap } from '../../source/public/client-ts/gameOptions';
import { abstractCanvas } from '../../source/public/client-ts/lib/AbstractCanvas';
import { graphics } from '../../source/public/client-ts/lib/graphics';
import { createSettings } from '../../source/public/client-ts/Settings';
import { uiEvents } from '../../source/public/client-ts/uiEventRelay';
import { expectSameForAll, generate } from './support/compare';
import { createLegacyWorld, loadJQuery, type LegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { createRandom } from './support/random';
import { createRecordingContext } from './support/recordingContext';

/** A console that records instead of printing; the same shape is given to both worlds. */
function recordingConsole(log: unknown[]) {
    return {
        log: (...a: unknown[]) => log.push(['console.log', toPlain(a)]),
        trace: () => log.push(['console.trace']),
        dir: (...a: unknown[]) => log.push(['console.dir', toPlain(a)])
    };
}

beforeAll(() => {
    loadJQuery();
});

afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    document.body.innerHTML = '';
});

describe('graphics', () => {
    let legacy: LegacyWorld;
    const legacyLog: unknown[] = [];
    const tsLog: unknown[] = [];
    const fakeCanvasEl = (log: unknown[]) => ({
        width: 300, height: 150,
        getContext: (type: string) => createRecordingContext(log, `ctx(${type})`)
    });

    beforeAll(() => {
        legacy = createLegacyWorld(['client/mathlib.js', 'client/lib/graphics.js'], {
            $: window.$,
            document: { getElementById: (id: string) => (id === 'c1' ? fakeCanvasEl(legacyLog) : null) },
            console: recordingConsole(legacyLog)
        });
    });

    /** Run a graphics call in both worlds against recording contexts and compare everything. */
    function compareDrawing(label: string, cases: readonly unknown[][], method: string): void {
        const run = (world: LegacyWorld, log: unknown[]) => (args: unknown[]) => {
            log.length = 0;
            const ctx = createRecordingContext(log);
            const result = outcome(() => world.graphics[method](ctx, ...args));
            return { result, log: toPlain(log) };
        };
        expectSameForAll(label, cases, run(legacy, legacyLog), run({ graphics }, tsLog));
    }

    it('exposes the same methods in the same order', () => {
        expect(Object.keys(graphics)).toEqual(Object.keys(legacy.graphics));
    });

    it('every drawing helper records the same canvas calls', () => {
        const rnd = createRandom(3001);
        const n = () => (rnd.chance(0.1) ? rnd.pick([0, -1, 0.4, 1e6]) : rnd.float(-300, 300));
        const N = 300;
        compareDrawing('clearContext', generate(N, () => [{ width: rnd.int(0, 900), height: rnd.int(0, 900) }]), 'clearContext');
        compareDrawing('clearSmallCanvas', [[]], 'clearSmallCanvas');
        compareDrawing('drawBox', generate(N, () => [{ x: n(), y: n() }, n(), n(), n()]), 'drawBox');
        compareDrawing('drawCircle', generate(N, () => [n(), n(), rnd.pick([0, 0.5, 1, n()]), n()]), 'drawCircle');
        compareDrawing('drawHollowCircleAndFill', generate(N, () => [n(), n(), n(), n(), n()]), 'drawHollowCircleAndFill');
        compareDrawing('drawDottedCircle', generate(N, () => [n(), n(), n(), n(), rnd.pick([1, 3, 8, 12, 24, 7]), rnd.pick([0, 0.25, 0.5, 0.9])]), 'drawDottedCircle');
        compareDrawing('drawFilledCircle', generate(N, () => [n(), n(), n(), n()]), 'drawFilledCircle');
        compareDrawing('drawCircleSegment', generate(N, () => [n(), n(), n(), n(), rnd.float(-7, 7), rnd.float(-7, 7)]), 'drawCircleSegment');
        compareDrawing('drawCircleAndFill', generate(N, () => [n(), n(), n(), n()]), 'drawCircleAndFill');
        compareDrawing('drawCircleNoStroke', generate(N, () => [n(), n(), n(), n()]), 'drawCircleNoStroke');
        compareDrawing('drawLine', generate(N, () => [n(), n(), n(), n(), n()]), 'drawLine');
        compareDrawing('drawArrow', generate(N, () => [n(), n(), rnd.angle(), n(), n()]), 'drawArrow');
        compareDrawing('drawX', generate(N, () => [rnd.pick([n(), '12', '0x10', '7.9px', 'abc']), n(), rnd.pick([n(), '5']), n()]), 'drawX');
        compareDrawing('drawCenteredHexagon', generate(N, () => [n(), n(), n(), rnd.chance(0.5), rnd.chance(0.5), rnd.chance(0.5)]), 'drawCenteredHexagon');
        compareDrawing('drawCenteredHexagonNumber', generate(20, () => [n(), n(), n(), rnd.int(0, 99)]), 'drawCenteredHexagonNumber');
        compareDrawing('drawHexagon', generate(N, () => [n(), n(), n(), rnd.chance(0.5), rnd.chance(0.5), rnd.pick([true, false, undefined, 0, 1])]), 'drawHexagon');
        compareDrawing('drawAndRotate', generate(N, () => [rnd.int(0, 500), rnd.int(0, 500), rnd.int(0, 300), rnd.int(0, 300), rnd.angle(), { image: 'img' }, rnd.chance(0.5)]), 'drawAndRotate');
    });

    it('methods that always failed still fail the same way', () => {
        compareDrawing('drawCone', [[{ x: 1, y: 2 }, { x: 3, y: 4 }, { x: 5, y: 6 }, { start: 10, end: 80 }, 2]], 'drawCone');
        const run = (world: LegacyWorld) => (name: string) => outcome(() => world.graphics[name]());
        expectSameForAll('showCanvas/hideCanvas', ['showCanvas', 'hideCanvas'], run(legacy), run({ graphics }));
    });

    it('clearCanvas and getCanvas look up the element the same way', () => {
        vi.spyOn(document, 'getElementById').mockImplementation(((id: string) => (id === 'c1' ? fakeCanvasEl(tsLog) : null)) as never);
        vi.spyOn(console, 'log').mockImplementation((...a: unknown[]) => { tsLog.push(['console.log', toPlain(a)]); });
        vi.spyOn(console, 'trace').mockImplementation(() => { tsLog.push(['console.trace']); });
        const run = (world: LegacyWorld, log: unknown[]) => (c: { method: string; id: string }) => {
            log.length = 0;
            const result = outcome(() => world.graphics[c.method](c.id));
            return { result: toPlain(result), log: toPlain(log) };
        };
        const cases = [{ method: 'clearCanvas', id: 'c1' }, { method: 'clearCanvas', id: 'missing' }, { method: 'getCanvas', id: 'c1' }, { method: 'getCanvas', id: 'missing' }];
        expectSameForAll('clearCanvas/getCanvas', cases, run(legacy, legacyLog), run({ graphics }, tsLog));
    });
});

describe('AbstractCanvas', () => {
    let legacy: LegacyWorld;

    beforeAll(() => {
        legacy = createLegacyWorld(['client/lib/AbstractCanvas.js'], { $: window.$, document });
    });

    it('creates the same canvas element, and appends it only in debug mode', () => {
        const cases = [[10, 20], [128, 128, false], [64, 32, true], ['7', '9', 1]];
        const run = (world: LegacyWorld) => (args: unknown[]) => {
            document.body.innerHTML = '';
            const canvas = world.AbstractCanvas.create(...args);
            return { html: canvas.outerHTML, tag: canvas.tagName, body: document.body.innerHTML };
        };
        expectSameForAll('AbstractCanvas.create', cases, run(legacy), run({ AbstractCanvas: abstractCanvas }));
        expect(forInKeys(abstractCanvas)).toEqual(forInKeys(legacy.AbstractCanvas));
    });
});

describe('Settings', () => {
    const stored = [
        null,
        '{}',
        JSON.stringify({ ShowAllEW: { keyCode: 65, shiftKey: true, altKey: false, ctrlKey: false, metaKey: false } }),
        JSON.stringify({ ToggleLoS: { keyCode: 76, shiftKey: false, altKey: true, ctrlKey: true, metaKey: false }, ZoomLevelToStrategic: 0.5, Unknown: 1 }),
        JSON.stringify({ CloseAllWindows: null, ToggleSound: 0 }),
        'null',
        '{not json'
    ];

    /** Build a Settings instance in each world from the same stored value. */
    function build(world: 'legacy' | 'ts', raw: string | null, log: unknown[]) {
        localStorage.clear();
        if (raw !== null) localStorage.setItem('settings', raw);
        if (world === 'legacy') {
            return createLegacyWorld(['client/Settings.js'], { localStorage, console: recordingConsole(log) }).Settings;
        }
        vi.spyOn(console, 'log').mockImplementation((...a: unknown[]) => { log.push(['console.log', toPlain(a)]); });
        return createSettings();
    }

    it('loads, matches keys, sets and saves the same way', () => {
        const rnd = createRandom(3002);
        const events = generate(400, () => ({
            keyCode: rnd.pick([87, 88, 89, 66, 70, 69, 82, 72, 77, 83, 32, 27, 65, 76, rnd.int(0, 255)]),
            shiftKey: rnd.chance(0.2), altKey: rnd.chance(0.1), ctrlKey: rnd.chance(0.1), metaKey: rnd.chance(0.05)
        }));
        const run = (world: 'legacy' | 'ts') => (raw: string | null) => {
            const log: unknown[] = [];
            let settings: LegacyWorld;
            try {
                settings = build(world, raw, log);
            } catch (error) {
                return { created: outcome(() => { throw error; }) };
            }
            const shape = { plain: toPlain(settings), forIn: forInKeys(settings) };
            const matches = events.map((e) => settings.matchEvent(e));
            const sets = [
                outcome(() => settings.set('ToggleLoS', { keyCode: 90, shiftKey: false, altKey: false, ctrlKey: false, metaKey: false })),
                outcome(() => settings.set('ZoomLevelToStrategic', 0.3)),
                outcome(() => settings.set('NoSuchKey', 1))
            ];
            settings.save();
            vi.restoreAllMocks();
            return { shape, matches, sets, saved: localStorage.getItem('settings'), log };
        };
        expectSameForAll('Settings', stored, run('legacy'), run('ts'));
    });
});

describe('gameOptions', () => {
    const PREF_KEY = 'fv.gameOptions.v1';

    /** One world's gameOptions plus everything it can touch, all recorded into `log`. */
    function setUp(world: 'legacy' | 'ts', log: unknown[], withTooltip = true) {
        const webglScene = {
            phaseDirector: { phaseStrategy: { refreshNotMovedMarkers: () => log.push('refreshNotMovedMarkers'),
                repositionTooltip: () => log.push('repositionTooltip'), repositionSelectFromShips: () => log.push('repositionSelectFromShips') } },
            requestRender: () => log.push('requestRender')
        };
        const gamedata = { playAudio: 'unset' };
        // The "Ship tooltip size" slider's onChange (upstream 2026-12-02) resizes the cards through it.
        const ShipTooltip = withTooltip ? { applyScale: (...a: unknown[]) => log.push(['applyScale', a.length]) } : undefined;
        const readyHandlers: Array<() => void> = [];
        // jQuery, except that ready handlers are captured so the test decides when they run.
        const jq = function (this: unknown, ...args: unknown[]) {
            if (typeof args[0] === 'function') { readyHandlers.push(args[0] as () => void); return undefined; }
            return (window.jQuery as unknown as (...a: unknown[]) => JQuery)(...args);
        };
        if (world === 'legacy') {
            const w = createLegacyWorld(['client/gameOptions.js'], {
                jQuery: jq, $: jq, localStorage, webglScene, gamedata, ShipTooltip,
                CustomEvent: window.CustomEvent,
                dispatchEvent: (e: CustomEvent) => { log.push(['event', e.type, toPlain(e.detail)]); return true; }
            });
            return { options: w.gameOptions, gamedata, readyHandlers };
        }
        const options = createGameOptions();
        window.gameOptions = options;
        window.webglScene = webglScene as unknown as Window['webglScene'];
        window.gamedata = gamedata as unknown as Window['gamedata'];
        window.ShipTooltip = ShipTooltip as unknown as Window['ShipTooltip'];
        vi.spyOn(window, 'dispatchEvent').mockImplementation(((e: CustomEvent) => { log.push(['event', e.type, toPlain(e.detail)]); return true; }) as never);
        const realJQuery = window.jQuery;
        window.jQuery = jq as unknown as JQueryStatic;
        registerGameOptionsBootstrap();
        window.jQuery = realJQuery;
        return { options, gamedata, readyHandlers };
    }

    const scenarios = [
        { stored: null, panel: true },
        { stored: JSON.stringify({ showIniOverlay: false, playSoundEffects: 'no', hideMapBackground: true, retired: true }), panel: true },
        { stored: '{broken', panel: true },
        { stored: JSON.stringify({ playSoundEffects: false }), panel: false },
        // The sliders (upstream 2026-12-02): stored numbers clamped and snapped, junk ignored, a boolean ignored.
        { stored: JSON.stringify({ shipTooltipSize: 137, systemCardSize: 'x' }), panel: true, tooltip: false },
        { stored: JSON.stringify({ shipTooltipSize: 62, systemCardSize: 97.4, showIniOverlay: 3 }), panel: true },
        { stored: JSON.stringify({ shipTooltipSize: true, systemCardSize: -5 }), panel: true }
    ];

    it('get, set, render, the change handler and the ready bootstrap behave the same', () => {
        const run = (world: 'legacy' | 'ts') => (s: (typeof scenarios)[number]) => {
            localStorage.clear();
            if (s.stored !== null) localStorage.setItem(PREF_KEY, s.stored);
            document.body.innerHTML = s.panel ? '<div id="gameOptionsList"></div>' : '';
            const log: unknown[] = [];
            const { options, gamedata, readyHandlers } = setUp(world, log, (s as { tooltip?: boolean }).tooltip !== false);
            const $ = window.$;

            const reads = ['showIniOverlay', 'playSoundEffects', 'hideMapBackground', 'shipTooltipSize', 'systemCardSize', 'nope'].map((k) => outcome(() => options.get(k)));
            readyHandlers.forEach((fn) => fn()); // the bootstrap renders the panel, if there is one
            const afterBootstrap = { html: document.body.innerHTML, bound: $('#gameOptionsList').attr('data-fv-bound') };

            const sets = [
                outcome(() => options.set('showIniOverlay', 0)),
                outcome(() => options.set('showIniOverlay', false)), // no change: no save, no callback
                outcome(() => options.set('playSoundEffects', 'yes')),
                outcome(() => options.set('hideMapBackground', true)),
                outcome(() => options.set('bogus', true)),
                outcome(() => options.set('shipTooltipSize', '89')),
                outcome(() => options.set('shipTooltipSize', 91)), // snapped to the same value: no change
                outcome(() => options.set('shipTooltipSize', 'abc')),
                outcome(() => options.set('shipTooltipSize', 500)),
                outcome(() => options.set('systemCardSize', 1)),
                outcome(() => options.get('shipTooltipSize')),
                outcome(() => options.get('systemCardSize'))
            ];
            const stored = localStorage.getItem(PREF_KEY);

            // Untick a box through the real delegated change handler.
            const box = $('.fv-opt-check[data-option="playSoundEffects"]');
            if (box.length) { box.prop('checked', false); box.trigger('change'); }
            options.render(); // re-render: must not bind a second handler
            const box2 = $('.fv-opt-check[data-option="playSoundEffects"]');
            if (box2.length) { box2.prop('checked', true); box2.trigger('change'); }

            // Drag a slider through the real delegated input handler: the readout follows.
            const slider = $('.fv-opt-range[data-option="shipTooltipSize"]');
            if (slider.length) { slider.val('72'); slider.trigger('input'); }
            const slider2 = $('.fv-opt-range[data-option="systemCardSize"]');
            if (slider2.length) { slider2.val('140'); slider2.trigger('input'); }
            const sliderReads = [outcome(() => options.get('shipTooltipSize')), outcome(() => options.get('systemCardSize'))];

            // Re-rendering must not bind a second change handler. Behaviour can't show a duplicate
            // (the second call sets the same value), so read jQuery's own event data.
            const panel = $('#gameOptionsList')[0];
            const changeHandlers = panel ? ((window.jQuery as unknown as { _data(el: Element, key: string): { change?: unknown[] } | undefined })._data(panel, 'events')?.change?.length ?? 0) : null;

            vi.restoreAllMocks();
            return {
                changeHandlers,
                keys: Object.keys(options), prefKey: options.PREF_KEY,
                reads, afterBootstrap, sets, sliderReads, stored, finalStored: localStorage.getItem(PREF_KEY),
                html: document.body.innerHTML, playAudio: gamedata.playAudio, readyHandlers: readyHandlers.length, log
            };
        };
        expectSameForAll('gameOptions', scenarios, run('legacy'), run('ts'));
    });

    it('survives localStorage throwing, like the legacy code', () => {
        const run = (world: 'legacy' | 'ts') => () => {
            const log: unknown[] = [];
            const throwing = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
            let options: LegacyWorld;
            if (world === 'legacy') {
                options = createLegacyWorld(['client/gameOptions.js'], {
                    jQuery: () => undefined, localStorage: throwing, gamedata: { playAudio: 1 }, CustomEvent: window.CustomEvent,
                    dispatchEvent: (e: CustomEvent) => { log.push(e.type); return true; }
                }).gameOptions;
            } else {
                vi.spyOn(window, 'localStorage', 'get').mockReturnValue(throwing as unknown as Storage);
                vi.spyOn(window, 'dispatchEvent').mockImplementation(((e: CustomEvent) => { log.push(e.type); return true; }) as never);
                window.gamedata = { playAudio: 1 } as unknown as Window['gamedata'];
                options = createGameOptions();
            }
            const result = [outcome(() => options.get('playSoundEffects')), outcome(() => options.set('playSoundEffects', false)), outcome(() => options.get('playSoundEffects'))];
            vi.restoreAllMocks();
            return { result, log };
        };
        expectSameForAll('gameOptions without storage', [0], run('legacy'), run('ts'));
    });
});

describe('uiEvents', () => {
    let legacy: LegacyWorld;
    beforeEach(() => {
        legacy = createLegacyWorld(['client/uiEventRelay.js']);
        uiEvents.setHandler(null);
    });

    it('relays only once a handler is set, with the same object shape', () => {
        const run = (relay: LegacyWorld) => () => {
            const log: unknown[] = [];
            relay.relay('Early', { a: 1 });
            relay.setHandler((name: string, payload: unknown) => log.push([name, toPlain(payload)]));
            relay.relay('SystemMouseOver', { id: 3 });
            relay.relay('CloseShipWindow');
            relay.setHandler(null);
            relay.relay('Late', 1);
            return { log, keys: forInKeys(relay), handler: relay.handler };
        };
        expectSameForAll('uiEvents', [0], run(legacy.uiEvents), run(uiEvents));
    });
});
