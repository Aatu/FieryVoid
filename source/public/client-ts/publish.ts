/**
 * Publishes ported TS modules as the globals the legacy files they replace used to define, so
 * unported legacy code keeps working unchanged (TYPESCRIPT_CLIENT_PLAN.md, incremental swapping).
 *
 * Each page publishes exactly what its legacy files defined, listed in client-ts/ported.json.
 * Publishing MORE is not harmless: e.g. the lobby never loaded the hexagon classes, and
 * savedOrders.js (loaded in the lobby) checks `window.hexagon` to decide what to do.
 */
import { coordinateConverter } from './lib/coordinateConverter';
import { HexagonMath } from './lib/HexagonMath';
import { mathlib } from './mathlib';
import { Cube } from './model/hexagon/Cube';
import { Offset } from './model/hexagon/Offset';

declare global {
    interface Window {
        mathlib: typeof mathlib;
        HexagonMath: typeof HexagonMath;
        coordinateConverter: typeof coordinateConverter;
        hexagon: { Offset: typeof Offset; Cube: typeof Cube };
    }
}

/** How to publish each global named in ported.json. */
const publishers: Record<string, (target: Window) => void> = {
    'mathlib': (target) => { target.mathlib = mathlib; },
    'HexagonMath': (target) => { target.HexagonMath = HexagonMath; },
    'coordinateConverter': (target) => { target.coordinateConverter = coordinateConverter; },
    'hexagon.Offset': (target) => { ensureHexagon(target).Offset = Offset; },
    'hexagon.Cube': (target) => { ensureHexagon(target).Cube = Cube; }
};

// Same as the legacy files' `if (typeof window.hexagon === 'undefined') window.hexagon = {};`
function ensureHexagon(target: Window): Window['hexagon'] {
    if (typeof target.hexagon === 'undefined') target.hexagon = {} as Window['hexagon'];
    return target.hexagon;
}

export function publishedGlobalNames(): string[] {
    return Object.keys(publishers);
}

/** Publish the named globals (one page's lists from ported.json) onto `target`. */
export function publishGlobals(names: readonly string[], target: Window = window): void {
    for (const name of names) {
        const publish = publishers[name];
        if (!publish) throw new Error(`publishGlobals: no TS version of global "${name}"`);
        publish(target);
    }
}
