/**
 * Keeps client-ts/ported.json honest (.claude/skills/ts-port/SKILL.md). The legacy client is retired; its
 * files are the frozen copy in tests/client/legacy, and ported.json keeps the old pages' script order,
 * which is the order the TS entries run the loaders in:
 * - every listed file defines exactly the globals listed for it, needing only earlier files to load
 * - each page's TS entry publishes exactly those globals, no more (less DROPPED_GLOBALS: files the TS
 *   client leaves out on purpose)
 * - published globals keep the legacy names, and every listed file has a loader
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import ported from '../../source/public/client-ts/ported.json';
import { DROPPED_FILES, DROPPED_GLOBALS, portedFileLoaders } from '../../source/public/client-ts/publish';
import { createFakeRenderer } from './support/fakeThree';
import { globalsDefinedBy } from './support/legacyWorld';

const PAGES = { game: 'game.php', lobby: 'gamelobby.php' } as const; // the pages each list was taken from
type Page = keyof typeof PAGES;

/**
 * Top-level helpers that Babel-era legacy files declare for their OWN use (`var _typeof = ...`).
 * They land on the global object; the TS loaders don't publish them.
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

function pageFiles(page: Page): Record<string, string[]> {
    return ported[page] as Record<string, string[]>;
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

    // Each file is loaded after ONLY the ported files listed before it (plus browser/library
    // stubs). That is the load-order rule: anything a ported file needs while loading must itself
    // be ported and come earlier (the old pages ran them in this order too).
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

it('every listed file has a TS loader, and every loader is listed somewhere', () => {
    const listed = new Set((Object.keys(PAGES) as Page[]).flatMap((page) => Object.keys(pageFiles(page))));
    expect([...listed].sort()).toEqual([...portedFileLoaders()].sort());
});
