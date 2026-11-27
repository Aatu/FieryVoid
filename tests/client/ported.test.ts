/**
 * Keeps client-ts/ported.json honest (TYPESCRIPT_CLIENT_PLAN.md, incremental swapping):
 * - every listed file is really loaded by that page, so leaving it out means something
 * - every listed file defines exactly the globals listed for it
 * - each page's TS entry publishes exactly those globals, no more
 */
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ported from '../../source/public/client-ts/ported.json';
import { publishedGlobalNames } from '../../source/public/client-ts/publish';
import { globalsDefinedBy, PUBLIC_DIR } from './support/legacyWorld';

const PAGES = { game: 'game.php', lobby: 'gamelobby.php' } as const;
type Page = keyof typeof PAGES;

/**
 * Top-level helpers that Babel-era legacy files declare for their OWN use (`var _typeof = ...`).
 * They land on the global object, but leaving a file out is only safe if no other file relies
 * on them. The last test below checks that.
 */
const FILE_LOCAL_HELPERS = ['_typeof'];

function allLegacyClientFiles(dir = path.join(PUBLIC_DIR, 'client')): string[] {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return entry.name === 'lib' ? [] : allLegacyClientFiles(full);
        return entry.name.endsWith('.js') && !entry.name.includes('.bundle.') ? [full] : [];
    });
}

function pageFiles(page: Page): Record<string, string[]> {
    return ported[page] as Record<string, string[]>;
}

function scriptSources(phpFile: string): string[] {
    const php = fs.readFileSync(path.join(PUBLIC_DIR, phpFile), 'utf8');
    return [...php.matchAll(/<script(?: defer)? src="([^"]+)"><\/script>/g)].map((m) => m[1]!);
}

/** Globals visible on window, with hexagon.X expanded, as a sorted list. */
function windowGlobals(): Set<string> {
    const names = new Set(Object.keys(window));
    const hexagon = (window as unknown as { hexagon?: object }).hexagon;
    if (hexagon) for (const sub of Object.keys(hexagon)) names.add(`hexagon.${sub}`);
    return names;
}

afterEach(() => {
    vi.resetModules();
});

describe.each(Object.keys(PAGES) as Page[])('%s page', (page) => {
    const files = pageFiles(page);

    it('lists only files the page actually loads', () => {
        const loaded = scriptSources(PAGES[page]);
        for (const file of Object.keys(files)) {
            expect(loaded, `${file} is not a <script> on ${PAGES[page]}`).toContain(file);
        }
    });

    it.each(Object.keys(files))('%s defines exactly the listed globals', (file) => {
        const defined = globalsDefinedBy([file]).filter((name) => !FILE_LOCAL_HELPERS.includes(name));
        expect(defined).toEqual([...files[file]!].sort());
    });

    it('TS entry publishes exactly the listed globals', async () => {
        for (const name of ['mathlib', 'hexagon', 'HexagonMath', 'coordinateConverter', 'fvClientTs']) {
            delete (window as unknown as Record<string, unknown>)[name];
        }
        vi.spyOn(console, 'info').mockImplementation(() => {});
        const before = windowGlobals();

        await import(`../../source/public/client-ts/entry/${page}.ts`);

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

it('every global listed anywhere has a TS publisher', () => {
    const listed = new Set((Object.keys(PAGES) as Page[]).flatMap((page) => Object.values(pageFiles(page)).flat()));
    for (const name of listed) expect(publishedGlobalNames()).toContain(name);
});
