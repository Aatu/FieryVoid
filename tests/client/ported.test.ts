/**
 * Keeps client-ts/ported.json honest (.claude/skills/ts-port/SKILL.md, incremental swapping):
 * - every listed file is really loaded by that page (not just mentioned in a commented-out tag)
 * - the list follows the page's script order, so load-time effects keep their order
 * - every listed file defines exactly the globals listed for it
 * - each page's TS entry publishes exactly those globals, no more (less DROPPED_GLOBALS: files the TS
 *   client leaves out on purpose, still listed so the ts-mode bundle drops the legacy file too)
 */
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ported from '../../source/public/client-ts/ported.json';
import { DROPPED_FILES, DROPPED_GLOBALS, portedFileLoaders } from '../../source/public/client-ts/publish';
import { createFakeRenderer } from './support/fakeThree';
import { globalsDefinedBy, LEGACY_DIR } from './support/legacyWorld';

const PAGES = { game: 'game.php', lobby: 'gamelobby.php' } as const;
type Page = keyof typeof PAGES;

/**
 * Top-level helpers that Babel-era legacy files declare for their OWN use (`var _typeof = ...`).
 * They land on the global object, but leaving a file out is only safe if no other file relies
 * on them. The test at the bottom checks that.
 */
const FILE_LOCAL_HELPERS = ['_typeof'];

/** Globals the React UI's modules define (UI.js, shipWindow/ShipWindowEw.js); see the entry test. */
const REACT_UI_GLOBALS = ['UIManager', 'EW_LABEL_COLORS'];

/** Stand-in for the browser's built-in Web Animations constructor (not in jsdom). */
function BrowserAnimation() { /* built-in */ }

/**
 * Browser/library stubs legacy files need while LOADING: Settings reads localStorage, gameOptions
 * calls jQuery, webglSprite builds THREE objects from the page's shader <script> tags, ShipIcon
 * asks AssetManager (its own deferred script, ahead of the TS module on the page) for image
 * paths, and ReplayAnimationStrategy builds prototypes from the browser's built-in Web Animations
 * `Animation` (which jsdom lacks; the game's own Animation replaces it later in page order). Never
 * legacy client globals: those must come from ported files listed earlier (the load-order rule).
 */
const LOAD_STUBS = {
    localStorage: { getItem: () => null, setItem: () => undefined },
    jQuery: () => undefined,
    $: () => ({ on: () => undefined }), // declarations.js registers its ready handler as $(...) while loading; fleetList.js binds $(document).on(...)
    THREE: createFakeRenderer().THREE,
    AssetManager: { getSmartImagePath: (path: string) => path },
    Animation: BrowserAnimation,
    addEventListener: () => undefined, // windowevents.js adds a window pageshow listener while loading
    document: { getElementById: (id: string) => (id === 'fvdPage' ? null : { innerHTML: '' }), addEventListener: () => undefined } // ajaxInterface.js adds a visibilitychange listener while loading; docViewer.js's init looks for #fvdPage (page mode) and listens for clicks
};

/**
 * Every global any ported file defines (from ported.json; `hexagon.Cube` -> the `hexagon` namespace), plus
 * fvClientTs; removed from window before each entry import.
 */
const ALL_PUBLISHED = [...new Set([
    ...Object.values(ported).filter((v) => typeof v === 'object').flatMap((files) => Object.values(files as Record<string, string[]>).flat()).map((name) => name.split('.')[0]!),
    'fvClientTs'
])];

/** Files a page lists more than once on purpose (legacy runs them twice; the TS loader runs them once). */
const LISTED_TWICE: Record<Page, string[]> = { game: ['client/renderer/animationStrategy/animation/ParticleEmitter.js'], lobby: [] };

function pageFiles(page: Page): Record<string, string[]> {
    return ported[page] as Record<string, string[]>;
}

/** <script src> values the page really loads, in order, skipping commented-out lines (as bundle-legacy.js does). */
function scriptSources(phpFile: string): string[] {
    const php = fs.readFileSync(path.join(LEGACY_DIR, '../../../source/public', phpFile), 'utf8');
    const sources: string[] = [];
    for (const raw of php.split('\n')) {
        const line = raw.trim();
        if (line.startsWith('<!--') || line.startsWith('//')) continue;
        const match = line.match(/<script(?: defer)? src="([^"]+)"><\/script>/);
        if (match) sources.push(match[1]!);
    }
    return sources;
}

function allLegacyClientFiles(dir = path.join(LEGACY_DIR, 'client')): string[] {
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
        // First occurrence only: the TS loader runs a twice-listed file once, at its first position.
        expect(Object.keys(files)).toEqual(loaded.filter((src, i) => src in files && loaded.indexOf(src) === i));
        // Notice if upstream ever drops the duplicate: the note in ParticleEmitter.ts would be stale.
        for (const file of Object.keys(files)) {
            const count = loaded.filter((src) => src === file).length;
            expect(count, `${file} appears ${count} times on ${PAGES[page]}`).toBe(LISTED_TWICE[page].includes(file) ? 2 : 1);
        }
    });

    // Each file is loaded after ONLY the ported files listed before it (plus browser/library
    // stubs). That is the load-order rule: anything a ported file needs while loading must itself
    // be ported and come earlier, because the TS entry runs before the whole legacy bundle.
    it.each(Object.keys(files))('%s defines exactly the listed globals, needing only earlier ported files to load', (file) => {
        const earlier = Object.keys(files).slice(0, Object.keys(files).indexOf(file));
        const defined = globalsDefinedBy([file], LOAD_STUBS, earlier).filter((name) => !FILE_LOCAL_HELPERS.includes(name));
        expect(defined).toEqual([...files[file]!].sort());
    });

    it('TS entry publishes exactly the listed globals', async () => {
        for (const name of ALL_PUBLISHED) {
            delete (window as unknown as Record<string, unknown>)[name];
        }
        vi.spyOn(console, 'info').mockImplementation(() => {});
        const jQueryBefore = window.jQuery;
        window.jQuery = (() => undefined) as unknown as JQueryStatic; // gameOptions registers a ready handler while loading
        const dollarBefore = window.$;
        window.$ = (() => ({ on: () => undefined })) as unknown as JQueryStatic; // fleetList.js binds $(document).on(...) while loading
        // window.THREE: the entry installs the real one first (threeGlobal.ts); webglSprite builds THREE objects while loading.
        window.AssetManager = LOAD_STUBS.AssetManager; // ShipIcon asks it for image paths while loading
        (window as unknown as { Animation: unknown }).Animation = BrowserAnimation; // the browser's built-in, until Animation.js replaces it
        document.body.innerHTML = '<script id="spriteVertexShader"></script><script id="spriteFragmentShader"></script>';
        const before = windowGlobals();

        await import(`../../source/public/client-ts/entry/${page}.ts`);

        window.jQuery = jQueryBefore;
        window.$ = dollarBefore;
        document.body.innerHTML = '';
        // Added names, plus the browser built-in the entry replaces (Animation).
        // The React UI replaces UI.bundle.js in ts mode (Phase 4) and defines its globals: not
        // ported.json files. Checked apart, since a module evaluates once and the second page's
        // import re-uses it. Under Vitest, styled-components' tslib also resolves to its UMD build,
        // which puts its helpers (__assign...) on the global; neither real bundle has them.
        for (const name of REACT_UI_GLOBALS) expect((window as unknown as Record<string, unknown>)[name], name).toBeDefined();
        const added = [...windowGlobals()].filter((name) => (!before.has(name) || (name === 'Animation' && (window as unknown as { Animation: unknown }).Animation !== BrowserAnimation)) && name !== 'fvClientTs' && !REACT_UI_GLOBALS.includes(name) && !/^__[a-z]/.test(name) && name !== 'THREE' && name !== '__THREE__');
        // THREE and __THREE__ (three's revision marker) come from threeGlobal.ts, not a ported file.
        // `hexagon` itself is the namespace; its members are what ported.json lists.
        const published = added.filter((name) => name !== 'hexagon').sort();
        expect(published).toEqual(Object.values(files).flat().filter((name) => !DROPPED_GLOBALS.includes(name)).sort());
    });
});

it.each(FILE_LOCAL_HELPERS)('no legacy file uses %s without declaring it itself', (helper) => {
    const offenders = allLegacyClientFiles().filter((file) => {
        const code = fs.readFileSync(file, 'utf8');
        return new RegExp(`\\b${helper}\\(`).test(code) && !new RegExp(`^var ${helper}\\b`, 'm').test(code);
    });
    expect(offenders.map((file) => path.relative(LEGACY_DIR, file))).toEqual([]);
});

// Legacy code can read a class's or singleton's constructor NAME (combatLog keys on
// weapon.constructor.name), so every published global must carry the legacy name.
it('every published global has the same name / constructor name as the legacy one', async () => {
    const { createLegacyWorld } = await import('./support/legacyWorld');
    const files = Object.keys(pageFiles('game')).filter((file) => !DROPPED_FILES.includes(file));
    const legacy = createLegacyWorld(files, LOAD_STUBS);
    const { loadPortedFiles } = await import('../../source/public/client-ts/publish');
    window.THREE = createFakeRenderer().THREE as unknown as typeof window.THREE;
    window.AssetManager = LOAD_STUBS.AssetManager;
    (window as unknown as { Animation: unknown }).Animation = BrowserAnimation;
    document.body.innerHTML = '<script id="spriteVertexShader"></script><script id="spriteFragmentShader"></script>';
    const jQueryBefore = window.jQuery;
    window.jQuery = (() => undefined) as unknown as JQueryStatic;
    const dollarBefore = window.$;
    window.$ = (() => ({ on: () => undefined })) as unknown as JQueryStatic; // fleetList.js binds $(document).on(...) while loading
    const ts = { Animation: BrowserAnimation, addEventListener: () => undefined } as Record<string, unknown>; // a window has the browser's built-in Animation, and docViewer's init listens on it
    loadPortedFiles(files, ts as unknown as Window);
    window.jQuery = jQueryBefore;
    window.$ = dollarBefore;
    document.body.innerHTML = '';
    const nameOf = (value: unknown): string => typeof value === 'function'
        ? `function ${value.name}`
        : `instance of ${(value as { constructor?: { name?: string } })?.constructor?.name}`;
    const names = (world: Record<string, unknown>) => Object.values(pageFiles('game')).flat().map((global) => {
        const value = global.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], world);
        return `${global}: ${nameOf(value)}`;
    });
    expect(names(ts)).toEqual(names(legacy));
});

// A legacy subclass calls its base constructor as `Base.call(this, ...)`, and an ES class throws
// when called without `new`. So a ported base class stays a constructor function while any
// unported legacy file still calls it that way (Animation, ParticleAnimation...).
it('no remaining legacy file .call()s or .apply()s a ported constructor that became an ES class', async () => {
    const portedPaths = new Set((Object.keys(PAGES) as Page[]).flatMap((page) => Object.keys(pageFiles(page))));
    // Only files some page really loads: game.php comments out dualWeapon.js/duoWeapon.js (they still Weapon.call).
    const live = new Set((Object.keys(PAGES) as Page[]).flatMap((page) => scriptSources(PAGES[page])));
    const remaining = allLegacyClientFiles().filter((file) => !portedPaths.has(path.relative(LEGACY_DIR, file)) && live.has(path.relative(LEGACY_DIR, file)));
    const { loadPortedFiles } = await import('../../source/public/client-ts/publish');
    window.THREE = createFakeRenderer().THREE as unknown as typeof window.THREE;
    window.AssetManager = LOAD_STUBS.AssetManager;
    (window as unknown as { Animation: unknown }).Animation = BrowserAnimation;
    document.body.innerHTML = '<script id="spriteVertexShader"></script><script id="spriteFragmentShader"></script>';
    const jQueryBefore = window.jQuery;
    window.jQuery = (() => undefined) as unknown as JQueryStatic;
    const dollarBefore = window.$;
    window.$ = (() => ({ on: () => undefined })) as unknown as JQueryStatic; // fleetList.js binds $(document).on(...) while loading
    const ts = { Animation: BrowserAnimation, addEventListener: () => undefined } as Record<string, unknown>; // a window has the browser's built-in Animation, and docViewer's init listens on it
    loadPortedFiles(Object.keys(pageFiles('game')), ts as unknown as Window);
    window.jQuery = jQueryBefore;
    window.$ = dollarBefore;
    document.body.innerHTML = '';
    const offenders: string[] = [];
    for (const [name, value] of Object.entries(ts)) {
        if (typeof value !== 'function' || !Function.prototype.toString.call(value).startsWith('class')) continue;
        for (const file of remaining) {
            if (new RegExp(`\\b${name}\\.(call|apply)\\(`).test(fs.readFileSync(file, 'utf8'))) offenders.push(`${path.relative(LEGACY_DIR, file)} calls ${name}.call/apply, but the TS ${name} is a class`);
        }
    }
    expect(offenders).toEqual([]);
});

it('every listed file has a TS loader, and every loader is listed somewhere', () => {
    const listed = new Set((Object.keys(PAGES) as Page[]).flatMap((page) => Object.keys(pageFiles(page))));
    expect([...listed].sort()).toEqual([...portedFileLoaders()].sort());
});
