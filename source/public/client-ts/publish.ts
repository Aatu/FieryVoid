/**
 * Stands in for the legacy files that have a TS version (TYPESCRIPT_CLIENT_PLAN.md, incremental
 * swapping). For each ported file, its loader does what loading the legacy file did: publish the
 * same globals, and repeat any load-time side effects (e.g. gameOptions.js registering a jQuery
 * ready handler). Unported legacy code then keeps working unchanged.
 *
 * Each page loads exactly the files its legacy page loaded, listed in client-ts/ported.json in
 * the page's script order (load-time effects keep their relative order). Doing MORE is not
 * harmless: e.g. the lobby never loaded the hexagon classes, and savedOrders.js (loaded in the
 * lobby) checks `window.hexagon` to decide what to do.
 */
import { gameOptions, registerGameOptionsBootstrap } from './gameOptions';
import { abstractCanvas } from './lib/AbstractCanvas';
import { coordinateConverter } from './lib/coordinateConverter';
import { graphics } from './lib/graphics';
import { HexagonMath } from './lib/HexagonMath';
import { mathlib } from './mathlib';
import { Cube } from './model/hexagon/Cube';
import { Offset } from './model/hexagon/Offset';
import { createSettings, type Settings } from './Settings';
import { uiEvents } from './uiEventRelay';

declare global {
    interface Window {
        mathlib: typeof mathlib;
        HexagonMath: typeof HexagonMath;
        coordinateConverter: typeof coordinateConverter;
        hexagon: { Offset: typeof Offset; Cube: typeof Cube };
        graphics: typeof graphics;
        AbstractCanvas: typeof abstractCanvas;
        Settings: Settings;
        gameOptions: typeof gameOptions;
        uiEvents: typeof uiEvents;
    }
}

// Same as the legacy files' `if (typeof window.hexagon === 'undefined') window.hexagon = {};`
function ensureHexagon(target: Window): Window['hexagon'] {
    if (typeof target.hexagon === 'undefined') target.hexagon = {} as Window['hexagon'];
    return target.hexagon;
}

/** What loading each ported legacy file did, keyed by its path in game.php / gamelobby.php. */
const fileLoaders: Record<string, (target: Window) => void> = {
    'client/lib/graphics.js': (target) => { target.graphics = graphics; },
    'client/lib/HexagonMath.js': (target) => { target.HexagonMath = HexagonMath; },
    'client/lib/AbstractCanvas.js': (target) => { target.AbstractCanvas = abstractCanvas; },
    'client/Settings.js': (target) => { target.Settings = createSettings(); },
    'client/gameOptions.js': (target) => {
        target.gameOptions = gameOptions;
        registerGameOptionsBootstrap();
    },
    'client/uiEventRelay.js': (target) => { target.uiEvents = uiEvents; },
    'client/lib/coordinateConverter.js': (target) => { target.coordinateConverter = coordinateConverter; },
    'client/model/hexagon/Cube.js': (target) => { ensureHexagon(target).Cube = Cube; },
    'client/model/hexagon/Offset.js': (target) => { ensureHexagon(target).Offset = Offset; },
    'client/mathlib.js': (target) => { target.mathlib = mathlib; }
};

export function portedFileLoaders(): string[] {
    return Object.keys(fileLoaders);
}

/** Load the given ported files (one page's list from ported.json), in order. */
export function loadPortedFiles(files: readonly string[], target: Window = window): void {
    for (const file of files) {
        const load = fileLoaders[file];
        if (!load) throw new Error(`loadPortedFiles: no TS version of ${file}`);
        load(target);
    }
}
