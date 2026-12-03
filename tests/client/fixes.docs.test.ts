/**
 * ts-client-fixes, the document viewer (UI/docViewer.js): PAGE MODE built its window with "undefined" icons when init()
 * ran at once (the document already loaded), and the load error's "Open it as a page" button retried the document in
 * the window instead of opening the page. As the other fixes.* tests: the TS answers as the UNPATCHED legacy where it
 * worked, as intended where it was wrong, and as the patched legacy (support/legacyFixes/docs.ts) everywhere.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { runDocViewer } from '../../source/public/client-ts/UI/docViewer';
import { createLegacyWorld } from './support/legacyWorld';
import { flush, tsPageWorld } from './support/pageWorlds';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Kind = 'raw' | 'patched' | 'ts';

const W = window as Any;
const added: [EventTarget, string, EventListenerOrEventListenerObject, unknown][] = [];
const realDocAdd = document.addEventListener.bind(document);
const realWinAdd = W.addEventListener.bind(W);
const tsWorld = tsPageWorld();

afterEach(() => {
    for (const [t, type, fn, opt] of added.splice(0)) t.removeEventListener(type, fn, opt as boolean);
    delete (document as Any).addEventListener;
    tsWorld.restore();
    document.body.innerHTML = '';
    document.documentElement.className = '';
});

/** Every listener the viewer adds goes to the real window/document and is removed after the test. */
function track() {
    (document as Any).addEventListener = (type: string, fn: EventListener, opt?: unknown) => {
        added.push([document, type, fn, opt]);
        realDocAdd(type, fn, opt as boolean);
    };
}

function load(kind: Kind, globals: Record<string, unknown>) {
    track();
    const winAdd = (type: string, fn: EventListener, opt?: unknown) => { added.push([W, type, fn, opt]); realWinAdd(type, fn, opt as boolean); };
    const winBits = { addEventListener: winAdd, removeEventListener: W.removeEventListener.bind(W) };
    if (kind === 'ts') {
        for (const [k, v] of Object.entries(globals)) tsWorld.set(k, v);
        const win: Any = { ...winBits };
        runDocViewer(win, document);
        return win;
    }
    return createLegacyWorld(['client/UI/docViewer.js'], { document, ...globals, ...winBits }, kind === 'raw');
}

const env = () => ({
    sessionStorage: W.sessionStorage, location: W.location,
    history: { pushState: () => undefined, back: () => undefined, replaceState: () => undefined },
    requestAnimationFrame: () => 0, cancelAnimationFrame: () => undefined,
    fetch: () => Promise.reject(new Error('offline')),
    matchMedia: () => ({ matches: true })
});

describe('docViewer PAGE MODE with the document already loaded', () => {
    const run = async (kind: Kind) => {
        document.body.innerHTML = '<div id="fvdPage" data-doc="faq"></div>'
            + '<template id="fvdSrc-faq"><section data-key="one" data-title="One"><p>Text</p></section></template>';
        expect(document.readyState).not.toBe('loading'); // init() runs at once
        load(kind, env());
        await flush();
        const brand = document.querySelector('.fvd-brand') as Element;
        const search = document.querySelector('.fvd-search') as Element;
        return {
            emblem: !!brand.querySelector('svg.fvd-emblem'),
            brandText: brand.textContent!.includes('undefined'),
            searchIcon: !!search.querySelector('svg'),
            entry: document.querySelector('.fvd-content')!.textContent!.trim()
        };
    };

    it('raw legacy built the window with "undefined" icons', async () => {
        expect(await run('raw')).toEqual({ emblem: false, brandText: true, searchIcon: false, entry: 'Text' });
    });
    it('TS and patched legacy build it with the icons', async () => {
        const fixed = { emblem: true, brandText: false, searchIcon: true, entry: 'Text' };
        expect(await run('ts')).toEqual(fixed);
        document.body.innerHTML = '';
        for (const [t, type, fn, opt] of added.splice(0)) t.removeEventListener(type, fn, opt as boolean);
        expect(await run('patched')).toEqual(fixed);
    });
});

describe('docViewer: the load error\'s "Open it as a page" button', () => {
    const run = async (kind: Kind) => {
        document.body.innerHTML = '';
        const win = load(kind, env());
        win.fvDocs.open('faq');
        await flush();
        const status = document.querySelector('.fvd-status--error');
        const link = document.querySelector('.fvd-content a.fvd-btn') as HTMLAnchorElement;
        const ev = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
        link.dispatchEvent(ev);
        await flush();
        return {
            error: !!status, href: link.getAttribute('href'), target: link.getAttribute('target'),
            prevented: ev.defaultPrevented, stillError: !!document.querySelector('.fvd-status--error')
        };
    };

    it('raw legacy swallowed the click (retried in the window)', async () => {
        const r = await run('raw');
        expect(r).toMatchObject({ error: true, href: 'faq.php', target: '_blank', prevented: true });
    });
    it('TS and patched legacy leave it to the browser (a new tab with the page)', async () => {
        const fixed = { error: true, href: 'faq.php', target: '_blank', prevented: false, stillError: true };
        expect(await run('ts')).toMatchObject(fixed);
        for (const [t, type, fn, opt] of added.splice(0)) t.removeEventListener(type, fn, opt as boolean);
        expect(await run('patched')).toMatchObject(fixed);
    });
    it('a document link inside an entry still opens in the window (unchanged)', async () => {
        for (const kind of ['raw', 'patched', 'ts'] as Kind[]) {
            document.body.innerHTML = '<template id="fvdSrc-faq"><section data-key="one" data-title="One"><p><a href="factions-tiers.php">F</a></p></section></template>'
                + '<template id="fvdSrc-factions"><section data-key="two" data-title="Two"><p>Factions</p></section></template>';
            const win = load(kind, env());
            win.fvDocs.open('faq');
            await flush();
            const ev = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
            (document.querySelector('.fvd-content a') as Element).dispatchEvent(ev);
            await flush();
            expect([kind, ev.defaultPrevented, document.querySelector('.fvd-content')!.textContent!.trim()]).toEqual([kind, true, 'Factions']);
            win.fvDocs.close();
            for (const [t, type, fn, opt] of added.splice(0)) t.removeEventListener(type, fn, opt as boolean);
            document.body.innerHTML = '';
        }
    });
});
