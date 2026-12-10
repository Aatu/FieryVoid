/**
 * Runs real legacy client files (source/public/client) in an isolated sandbox, the way the page
 * runs them: classic scripts sharing one global object that is also `window`.
 * .claude/skills/ts-port/SKILL.md section 4: the legacy code is the reference the TS port must match.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { legacySource, rawLegacySource } from './legacyFixes';

/** The frozen legacy client (tests/client/legacy, copied from source/public when the old client was retired): paths below it are 'client/...', as the pages listed them. */
export const LEGACY_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../legacy');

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
/** `raw`: the legacy files as they are, without this branch's fixes (support/legacyFixes.ts) - for the fix tests. */
export function createLegacyWorld(files: readonly string[], globals: Record<string, unknown> = {}, raw = false): LegacyWorld {
    const sandbox: LegacyWorld = { console, ...globals };
    sandbox.window = sandbox;
    const context = vm.createContext(sandbox);
    for (const file of files) {
        const code = raw ? rawLegacySource(file) : legacySource(file);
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
    const code = fs.readFileSync(path.join(LEGACY_DIR, 'client/lib/jquery-4.0.0.min.js'), 'utf8');
    // Indirect eval runs in global scope, where jQuery attaches itself to window.
    (0, eval)(code);
}

/**
 * Load the page's vendored seedrandom (client/lib/seedRandom.js) into the test realm, which adds
 * Math.seedrandom(). Calling it REPLACES Math.random, so save and restore Math.random around use.
 * For a legacy world, load the same file into it with createLegacyWorld(['client/lib/seedRandom.js', ...]).
 */
export function loadSeedRandom(): void {
    if ((Math as unknown as { seedrandom?: unknown }).seedrandom) return;
    const code = fs.readFileSync(path.join(LEGACY_DIR, 'client/lib/seedRandom.js'), 'utf8');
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
 * before and after, so they don't count - unless the files REPLACE one (animation/Animation.js
 * overwrites the browser's built-in `Animation`), which is defining it.
 */
export function globalsDefinedBy(files: readonly string[], globals: Record<string, unknown> = {}, prerequisites: readonly string[] = []): string[] {
    const expand = (world: LegacyWorld): Set<string> => {
        const names = new Set<string>();
        for (const key of Object.keys(world)) {
            // Namespaces like window.hexagon = {} hold the real exports one level down.
            const value = world[key];
            if (NAMESPACES.includes(key) && value && typeof value === 'object') {
                for (const sub of Object.keys(value)) names.add(`${key}.${sub}`);
            } else {
                names.add(key);
            }
        }
        return names;
    };
    const beforeWorld = createLegacyWorld(prerequisites, globals);
    const afterWorld = createLegacyWorld([...prerequisites, ...files], globals);
    const before = expand(beforeWorld);
    const after = expand(afterWorld);
    const replaced = Object.keys(globals).filter((name) => beforeWorld[name] === globals[name] && afterWorld[name] !== globals[name]);
    return [...[...after].filter((name) => !before.has(name) && !NAMESPACES.includes(name)), ...replaced].sort();
}
