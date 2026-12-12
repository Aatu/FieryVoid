/**
 * The page's own libraries for tests that run the TS client in the test's jsdom window: jQuery (the page's copy,
 * client/lib/jquery-4.0.0.min.js) and seedrandom (Math.seedrandom, from client-ts/lib/seedRandom.ts).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { installSeedRandom } from '../../../source/public/client-ts/lib/seedRandom';

/** A bag of page globals (window, or a stand-in object holding the globals a test needs). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type PageGlobals = Record<string, any>;

const PUBLIC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../source/public');

/** Load the page's real jQuery into the test's jsdom window, once. */
export function loadJQuery(): void {
    if ((globalThis as PageGlobals).jQuery) return;
    const code = fs.readFileSync(path.join(PUBLIC_DIR, 'client/lib/jquery-4.0.0.min.js'), 'utf8');
    // Indirect eval runs in global scope, where jQuery attaches itself to window.
    (0, eval)(code);
}

/**
 * Add Math.seedrandom() to the test realm, once. Calling it REPLACES Math.random, so save and restore
 * Math.random around use.
 */
export function loadSeedRandom(): void {
    if ((Math as unknown as { seedrandom?: unknown }).seedrandom) return;
    installSeedRandom(Math);
}
