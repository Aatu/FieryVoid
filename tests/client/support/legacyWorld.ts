/**
 * Runs real legacy client files (source/public/client) in an isolated sandbox, the way the page
 * runs them: classic scripts sharing one global object that is also `window`.
 * TYPESCRIPT_CLIENT_PLAN.md section 4: the legacy code is the reference the TS port must match.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

export const PUBLIC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../source/public');

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type LegacyWorld = Record<string, any>;

/**
 * Load the given legacy files, in order, into a fresh sandbox. `files` are paths relative to
 * source/public, as game.php lists them (e.g. "client/mathlib.js"). `globals` are extra globals
 * the files expect, e.g. `Config` or stubs for code that isn't loaded.
 *
 * The sandbox is a separate JS realm: its arrays and objects have different prototypes from the
 * test's, so compare results through toPlain() rather than directly.
 */
export function createLegacyWorld(files: readonly string[], globals: Record<string, unknown> = {}): LegacyWorld {
    const sandbox: LegacyWorld = { console, ...globals };
    sandbox.window = sandbox;
    const context = vm.createContext(sandbox);
    for (const file of files) {
        const code = fs.readFileSync(path.join(PUBLIC_DIR, file), 'utf8');
        vm.runInContext(code, context, { filename: file });
    }
    return sandbox;
}

/**
 * Load the page's real jQuery (client/lib/jquery-4.0.0.min.js) into the test's jsdom window, once.
 * Pass `window.jQuery` into a legacy world so both worlds share one jQuery and one DOM.
 */
export function loadJQuery(): void {
    if ((globalThis as LegacyWorld).jQuery) return;
    const code = fs.readFileSync(path.join(PUBLIC_DIR, 'client/lib/jquery-4.0.0.min.js'), 'utf8');
    // Indirect eval runs in global scope, where jQuery attaches itself to window.
    (0, eval)(code);
}

/**
 * Run code inside a world, e.g. to stub one of its built-ins (`Math.random`), which can't be
 * reached from outside the sandbox.
 */
export function runInWorld(world: LegacyWorld, code: string): unknown {
    return vm.runInContext(code, world);
}

/** Namespace objects whose members are the real exports (window.hexagon = {} and friends). */
const NAMESPACES = ['hexagon'];

/**
 * Names the given files add to a fresh global object, including `hexagon.X`-style sub-keys.
 * `globals` are stubs the files need while loading (e.g. localStorage, jQuery); they're present
 * before and after, so they don't count.
 */
export function globalsDefinedBy(files: readonly string[], globals: Record<string, unknown> = {}): string[] {
    const world = createLegacyWorld([], globals);
    const before = new Set(Object.keys(world));
    const loaded = createLegacyWorld(files, globals);
    const names: string[] = [];
    for (const key of Object.keys(loaded)) {
        if (before.has(key)) continue;
        // Namespaces like window.hexagon = {} hold the real exports one level down.
        const value = loaded[key];
        if (NAMESPACES.includes(key) && value && typeof value === 'object') {
            for (const sub of Object.keys(value)) names.push(`${key}.${sub}`);
        } else {
            names.push(key);
        }
    }
    return names.sort();
}
