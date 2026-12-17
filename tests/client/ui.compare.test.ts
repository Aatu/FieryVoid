/**
 * graphics, AbstractCanvas, Settings, gameOptions and uiEvents against recorded results (data/recorded/ui.*.json,
 * recorded while still compared with the legacy client, so they hold what legacy answered).
 * Drawing is recorded as canvas calls, DOM output as HTML/attributes, side effects as
 * logs (events dispatched, localStorage writes, console output). Never pixels.
 * ui.settings holds three TS-only Settings defaults legacy lacks (3D view: a5072ae0c, 3400aebf6): CameraPanButton,
 * CameraRotateButton and DefaultView; the verify run stripped exactly those from the TS side.
 */
import { afterEach, beforeAll, beforeEach, describe, it, vi } from 'vitest';
import { createGameOptions, registerGameOptionsBootstrap } from '../../source/public/client-ts/gameOptions';
import { abstractCanvas } from '../../source/public/client-ts/lib/AbstractCanvas';
import { graphics } from '../../source/public/client-ts/lib/graphics';
import { createSettings } from '../../source/public/client-ts/Settings';
import { uiEvents } from '../../source/public/client-ts/uiEventRelay';
import { generate } from './support/compare';
import { loadJQuery } from './support/pageGlobals';
import { forInKeys, outcome, toPlain } from './support/plain';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
import { createRecordingContext } from './support/recordingContext';
import { expectRecorded, expectRecordedForAll } from './support/recorded';

beforeAll(() => {
    loadJQuery();
});

afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    document.body.innerHTML = '';
});

describe('graphics', () => {
    const tsLog: unknown[] = [];
    const fakeCanvasEl = (log: unknown[]) => ({
        width: 300, height: 150,
        getContext: (type: string) => createRecordingContext(log, `ctx(${type})`)
    });

    /** Run a graphics call against recording contexts and record everything. */
    async function compareDrawing(label: string, cases: readonly unknown[][], method: string, shown = 10): Promise<void> {
        const run = (world: Any, log: unknown[]) => (args: unknown[]) => {
            log.length = 0;
            const ctx = createRecordingContext(log);
            const result = outcome(() => world.graphics[method](ctx, ...args));
            return { result, log: toPlain(log) };
        };
        await expectRecordedForAll(`ui.graphics.${method}`, cases, run({ graphics }, tsLog), shown);
    }

    it('exposes the same methods in the same order', async () => {
        await expectRecorded(Object.keys(graphics), 'ui.graphics.keys');
    });

    it('every drawing helper records the same canvas calls', async () => {
        const rnd = createRandom(3001);
        const n = () => (rnd.chance(0.1) ? rnd.pick([0, -1, 0.4, 1e6]) : rnd.float(-300, 300));
        const N = 300;
        await compareDrawing('clearContext', generate(N, () => [{ width: rnd.int(0, 900), height: rnd.int(0, 900) }]), 'clearContext');
        await compareDrawing('clearSmallCanvas', [[]], 'clearSmallCanvas');
        await compareDrawing('drawBox', generate(N, () => [{ x: n(), y: n() }, n(), n(), n()]), 'drawBox');
        await compareDrawing('drawCircle', generate(N, () => [n(), n(), rnd.pick([0, 0.5, 1, n()]), n()]), 'drawCircle');
        await compareDrawing('drawHollowCircleAndFill', generate(N, () => [n(), n(), n(), n(), n()]), 'drawHollowCircleAndFill');
        await compareDrawing('drawDottedCircle', generate(N, () => [n(), n(), n(), n(), rnd.pick([1, 3, 8, 12, 24, 7]), rnd.pick([0, 0.25, 0.5, 0.9])]), 'drawDottedCircle', 4); // long call logs: fewer written out
        await compareDrawing('drawFilledCircle', generate(N, () => [n(), n(), n(), n()]), 'drawFilledCircle');
        await compareDrawing('drawCircleSegment', generate(N, () => [n(), n(), n(), n(), rnd.float(-7, 7), rnd.float(-7, 7)]), 'drawCircleSegment');
        await compareDrawing('drawCircleAndFill', generate(N, () => [n(), n(), n(), n()]), 'drawCircleAndFill');
        await compareDrawing('drawCircleNoStroke', generate(N, () => [n(), n(), n(), n()]), 'drawCircleNoStroke');
        await compareDrawing('drawLine', generate(N, () => [n(), n(), n(), n(), n()]), 'drawLine');
        await compareDrawing('drawArrow', generate(N, () => [n(), n(), rnd.angle(), n(), n()]), 'drawArrow');
        await compareDrawing('drawX', generate(N, () => [rnd.pick([n(), '12', '0x10', '7.9px', 'abc']), n(), rnd.pick([n(), '5']), n()]), 'drawX');
        await compareDrawing('drawCenteredHexagon', generate(N, () => [n(), n(), n(), rnd.chance(0.5), rnd.chance(0.5), rnd.chance(0.5)]), 'drawCenteredHexagon');
        await compareDrawing('drawCenteredHexagonNumber', generate(20, () => [n(), n(), n(), rnd.int(0, 99)]), 'drawCenteredHexagonNumber');
        await compareDrawing('drawHexagon', generate(N, () => [n(), n(), n(), rnd.chance(0.5), rnd.chance(0.5), rnd.pick([true, false, undefined, 0, 1])]), 'drawHexagon');
        await compareDrawing('drawAndRotate', generate(N, () => [rnd.int(0, 500), rnd.int(0, 500), rnd.int(0, 300), rnd.int(0, 300), rnd.angle(), { image: 'img' }, rnd.chance(0.5)]), 'drawAndRotate');
    });

    it('methods that always failed still fail the same way', async () => {
        await compareDrawing('drawCone', [[{ x: 1, y: 2 }, { x: 3, y: 4 }, { x: 5, y: 6 }, { start: 10, end: 80 }, 2]], 'drawCone');
        const run = (world: Any) => (name: string) => outcome(() => world.graphics[name]());
        await expectRecordedForAll('ui.graphics.showHideCanvas', ['showCanvas', 'hideCanvas'], run({ graphics }));
    });

    it('clearCanvas and getCanvas look up the element the same way', async () => {
        vi.spyOn(document, 'getElementById').mockImplementation(((id: string) => (id === 'c1' ? fakeCanvasEl(tsLog) : null)) as never);
        vi.spyOn(console, 'log').mockImplementation((...a: unknown[]) => { tsLog.push(['console.log', toPlain(a)]); });
        vi.spyOn(console, 'trace').mockImplementation(() => { tsLog.push(['console.trace']); });
        const run = (world: Any, log: unknown[]) => (c: { method: string; id: string }) => {
            log.length = 0;
            const result = outcome(() => world.graphics[c.method](c.id));
            return { result: toPlain(result), log: toPlain(log) };
        };
        const cases = [{ method: 'clearCanvas', id: 'c1' }, { method: 'clearCanvas', id: 'missing' }, { method: 'getCanvas', id: 'c1' }, { method: 'getCanvas', id: 'missing' }];
        await expectRecordedForAll('ui.graphics.clearGetCanvas', cases, run({ graphics }, tsLog));
    });
});

describe('AbstractCanvas', () => {
    it('creates the same canvas element, and appends it only in debug mode', async () => {
        const cases = [[10, 20], [128, 128, false], [64, 32, true], ['7', '9', 1]];
        const run = (world: Any) => (args: unknown[]) => {
            document.body.innerHTML = '';
            const canvas = world.AbstractCanvas.create(...args);
            return { html: canvas.outerHTML, tag: canvas.tagName, body: document.body.innerHTML };
        };
        await expectRecordedForAll('ui.abstractCanvas.create', cases, run({ AbstractCanvas: abstractCanvas }));
        await expectRecorded(forInKeys(abstractCanvas), 'ui.abstractCanvas.keys');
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

    /** Build a Settings instance from the stored value. */
    function build(raw: string | null, log: unknown[]) {
        localStorage.clear();
        if (raw !== null) localStorage.setItem('settings', raw);
        vi.spyOn(console, 'log').mockImplementation((...a: unknown[]) => { log.push(['console.log', toPlain(a)]); });
        return createSettings();
    }

    it('loads, matches keys, sets and saves the same way', async () => {
        const rnd = createRandom(3002);
        const events = generate(400, () => ({
            keyCode: rnd.pick([87, 88, 89, 66, 70, 69, 82, 72, 77, 83, 32, 27, 65, 76, rnd.int(0, 255)]),
            shiftKey: rnd.chance(0.2), altKey: rnd.chance(0.1), ctrlKey: rnd.chance(0.1), metaKey: rnd.chance(0.05)
        }));
        const run = (raw: string | null) => {
            const log: unknown[] = [];
            let settings: Any;
            try {
                settings = build(raw, log);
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
        await expectRecordedForAll('ui.settings', stored, run);
    });
});

describe('gameOptions', () => {
    const PREF_KEY = 'fv.gameOptions.v1';

    /** gameOptions plus everything it can touch, all recorded into `log`. */
    function setUp(log: unknown[], withTooltip = true) {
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

    it('get, set, render, the change handler and the ready bootstrap behave the same', async () => {
        const run = (s: (typeof scenarios)[number]) => {
            localStorage.clear();
            if (s.stored !== null) localStorage.setItem(PREF_KEY, s.stored);
            document.body.innerHTML = s.panel ? '<div id="gameOptionsList"></div>' : '';
            const log: unknown[] = [];
            const { options, gamedata, readyHandlers } = setUp(log, (s as { tooltip?: boolean }).tooltip !== false);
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
        await expectRecordedForAll('ui.gameOptions', scenarios, run);
    });

    it('survives localStorage throwing', async () => {
        const run = () => {
            const log: unknown[] = [];
            const throwing = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
            vi.spyOn(window, 'localStorage', 'get').mockReturnValue(throwing as unknown as Storage);
            vi.spyOn(window, 'dispatchEvent').mockImplementation(((e: CustomEvent) => { log.push(e.type); return true; }) as never);
            window.gamedata = { playAudio: 1 } as unknown as Window['gamedata'];
            const options: Any = createGameOptions();
            const result = [outcome(() => options.get('playSoundEffects')), outcome(() => options.set('playSoundEffects', false)), outcome(() => options.get('playSoundEffects'))];
            vi.restoreAllMocks();
            return { result, log };
        };
        await expectRecordedForAll('ui.gameOptions.noStorage', [0], run);
    });
});

describe('uiEvents', () => {
    beforeEach(() => {
        uiEvents.setHandler(null);
    });

    it('relays only once a handler is set, with the same object shape', async () => {
        const run = (relay: Any) => () => {
            const log: unknown[] = [];
            relay.relay('Early', { a: 1 });
            relay.setHandler((name: string, payload: unknown) => log.push([name, toPlain(payload)]));
            relay.relay('SystemMouseOver', { id: 3 });
            relay.relay('CloseShipWindow');
            relay.setHandler(null);
            relay.relay('Late', 1);
            return { log, keys: forInKeys(relay), handler: relay.handler };
        };
        await expectRecordedForAll('ui.uiEvents', [0], run(uiEvents));
    });
});
