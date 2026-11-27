/**
 * Keeps client-ts/ported.json honest (TYPESCRIPT_CLIENT_PLAN.md, incremental swapping):
 * - every listed file is really loaded by that page (not just mentioned in a commented-out tag)
 * - the list follows the page's script order, so load-time effects keep their order
 * - every listed file defines exactly the globals listed for it
 * - each page's TS entry publishes exactly those globals, no more
 */
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ported from '../../source/public/client-ts/ported.json';
import { portedFileLoaders } from '../../source/public/client-ts/publish';
import { globalsDefinedBy, PUBLIC_DIR } from './support/legacyWorld';

const PAGES = { game: 'game.php', lobby: 'gamelobby.php' } as const;
type Page = keyof typeof PAGES;

/**
 * Top-level helpers that Babel-era legacy files declare for their OWN use (`var _typeof = ...`).
 * They land on the global object, but leaving a file out is only safe if no other file relies
 * on them. The test at the bottom checks that.
 */
const FILE_LOCAL_HELPERS = ['_typeof'];

/** Stubs legacy files need while LOADING (Settings reads localStorage, gameOptions calls jQuery). */
const LOAD_STUBS = { localStorage: { getItem: () => null, setItem: () => undefined }, jQuery: () => undefined };

/** Every global any ported file defines; removed from window before each entry import. */
const ALL_PUBLISHED = ['mathlib', 'hexagon', 'HexagonMath', 'coordinateConverter', 'graphics', 'AbstractCanvas', 'Settings', 'gameOptions', 'uiEvents', 'fvClientTs'];

function pageFiles(page: Page): Record<string, string[]> {
    return ported[page] as Record<string, string[]>;
}

/** <script src> values the page really loads, in order, skipping commented-out lines (as bundle-legacy.js does). */
function scriptSources(phpFile: string): string[] {
    const php = fs.readFileSync(path.join(PUBLIC_DIR, phpFile), 'utf8');
    const sources: string[] = [];
    for (const raw of php.split('\n')) {
        const line = raw.trim();
        if (line.startsWith('<!--') || line.startsWith('//')) continue;
        const match = line.match(/<script(?: defer)? src="([^"]+)"><\/script>/);
        if (match) sources.push(match[1]!);
    }
    return sources;
}

function allLegacyClientFiles(dir = path.join(PUBLIC_DIR, 'client')): string[] {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return entry.name === 'lib' ? [] : allLegacyClientFiles(full);
        return entry.name.endsWith('.js') && !entry.name.includes('.bundle.') ? [full] : [];
    });
}

/** Globals visible on window, with hexagon.X expanded. */
function windowGlobals(): Set<string> {
    const names = new Set(Object.keys(window));
    const hexagon = (window as unknown as { hexagon?: object }).hexagon;
    if (hexagon) for (const sub of Object.keys(hexagon)) names.add(`hexagon.${sub}`);
    return names;
}

afterEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
});

describe.each(Object.keys(PAGES) as Page[])('%s page', (page) => {
    const files = pageFiles(page);

    it('lists only files the page actually loads, in the page\'s order', () => {
        const loaded = scriptSources(PAGES[page]);
        for (const file of Object.keys(files)) {
            expect(loaded, `${file} is not a live <script> on ${PAGES[page]}`).toContain(file);
        }
        expect(Object.keys(files)).toEqual(loaded.filter((src) => src in files));
    });

    it.each(Object.keys(files))('%s defines exactly the listed globals', (file) => {
        const defined = globalsDefinedBy([file], LOAD_STUBS).filter((name) => !FILE_LOCAL_HELPERS.includes(name));
        expect(defined).toEqual([...files[file]!].sort());
    });

    it('TS entry publishes exactly the listed globals', async () => {
        for (const name of ALL_PUBLISHED) {
            delete (window as unknown as Record<string, unknown>)[name];
        }
        vi.spyOn(console, 'info').mockImplementation(() => {});
        const jQueryBefore = window.jQuery;
        window.jQuery = () => undefined; // gameOptions registers a ready handler while loading
        const before = windowGlobals();

        await import(`../../source/public/client-ts/entry/${page}.ts`);

        window.jQuery = jQueryBefore;
        const added = [...windowGlobals()].filter((name) => !before.has(name) && name !== 'fvClientTs');
        // `hexagon` itself is the namespace; its members are what ported.json lists.
        const published = added.filter((name) => name !== 'hexagon').sort();
        expect(published).toEqual(Object.values(files).flat().sort());
    });
});

it.each(FILE_LOCAL_HELPERS)('no legacy file uses %s without declaring it itself', (helper) => {
    const offenders = allLegacyClientFiles().filter((file) => {
        const code = fs.readFileSync(file, 'utf8');
        return new RegExp(`\\b${helper}\\(`).test(code) && !new RegExp(`^var ${helper}\\b`, 'm').test(code);
    });
    expect(offenders.map((file) => path.relative(PUBLIC_DIR, file))).toEqual([]);
});

it('every listed file has a TS loader, and every loader is listed somewhere', () => {
    const listed = new Set((Object.keys(PAGES) as Page[]).flatMap((page) => Object.keys(pageFiles(page))));
    expect([...listed].sort()).toEqual([...portedFileLoaders()].sort());
});
