/**
 * Legacy vs TS: client/UI/docViewer.js (window.fvDocs, the document viewer: overlay and PAGE MODE).
 *
 * The legacy file is one IIFE called with (window, document); it runs in a sandbox whose global object is
 * its `window`. The port is runDocViewer(window, document), called with a plain window-like object; its bare
 * globals (history, fetch, ...) are set on the test's real window for the run. Both worlds get their own
 * logging stubs built from the same seed: history (pushState / back / replaceState, optionally throwing),
 * location, sessionStorage (seeded content, optionally throwing), fetch (per-document scripts: ok, 404,
 * rejected, text() rejected, fail-then-ok), requestAnimationFrame and setTimeout queues run on demand,
 * navigator.clipboard (resolving, rejecting, absent), prompt, matchMedia (reduced motion) and CSS.escape
 * (present or absent). window/document listeners are forwarded to the real jsdom window/document, logged,
 * and removed after each run. The shared jsdom DOM is rebuilt per run: host links and [data-fvdoc] buttons
 * (overlay runs) or a #fvdPage mount with embedded <template id="fvdSrc-..."> documents (page runs, with
 * readyState "loading" + DOMContentLoaded or immediate). Element geometry (getBoundingClientRect, scrollTop,
 * offsetParent, scrollTo, scrollIntoView) is a deterministic stub on the prototypes, the same for both.
 *
 * Seeded steps: fvDocs.open with every key / "doc#anchor" / unknown / two in a row (navToken), host clicks
 * (plain, modifiers, middle, [data-fvdoc]), clicks on tabs, list items, group heads, sub-headings, results,
 * pager, copy link, retry, content links, close and drawer buttons, search typing + timers, focus + keys
 * (Escape, arrows, Tab, Enter, '/', others) on window and inside, popstate, hashchange, scroll + frames,
 * close(), and environment flips. After each step: the result or error, defaultPrevented / propagation,
 * the body and head HTML, html classes, title, the focused element, isOpen() and the call log.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runDocViewer } from '../../source/public/client-ts/UI/docViewer';
import { createLegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';
import { captureListenerErrors, tsPageWorld } from './support/pageWorlds';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const W = window as Any;
const realSetTimeout = setTimeout;
const realAdd = W.addEventListener.bind(W);
const realRemove = W.removeEventListener.bind(W);
const flush = async () => { for (let i = 0; i < 3; i++) await new Promise((r) => realSetTimeout(r, 0)); };

let log: unknown[] = [];
const note = (name: string, args: unknown[]) => { log.push([name, summarise(args)]); };

/* ── Deterministic geometry, shared by both worlds ─────────────────────────────────────────── */

const scrollTops = new WeakMap<Element, number>();
const protoSaved: [object, string, PropertyDescriptor | undefined][] = [];
const stubProto = (proto: object, key: string, desc: PropertyDescriptor) => {
    protoSaved.push([proto, key, Object.getOwnPropertyDescriptor(proto, key)]);
    Object.defineProperty(proto, key, { configurable: true, ...desc });
};
const tag = (el: Any) => (el && el.nodeType === 1 ? `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}.${el.className || ''}${el.getAttribute('data-key') !== null ? '[' + el.getAttribute('data-key') + ']' : ''}` : String(el && el.nodeName));
const isScroller = (el: Element) => el.classList.contains('fvd-scroll') || el.classList.contains('fvd-toc');

beforeAll(() => {
    stubProto(Element.prototype, 'getBoundingClientRect', {
        value: function (this: Element) {
            const idx = Array.prototype.indexOf.call(document.getElementsByTagName('*'), this);
            let top = idx * 18;
            for (let p = this.parentElement; p; p = p.parentElement) if (isScroller(p)) top -= scrollTops.get(p) ?? 0;
            const height = isScroller(this) ? 300 : 18;
            return { top, bottom: top + height, height, left: 0, right: 500, width: 500 };
        }
    });
    stubProto(Element.prototype, 'scrollTop', {
        get(this: Element) { return scrollTops.get(this) ?? 0; },
        set(this: Element, v: number) { scrollTops.set(this, Math.round(Number(v) * 100) / 100); }
    });
    stubProto(Element.prototype, 'clientHeight', { get() { return 300; } });
    stubProto(Element.prototype, 'scrollHeight', { get(this: Element) { return this.getElementsByTagName('*').length * 18; } });
    stubProto(Element.prototype, 'scrollTo', {
        value: function (this: Element, o: Any) { note('scrollTo', [tag(this), o]); scrollTops.set(this, Math.round(o.top * 100) / 100); }
    });
    stubProto(Element.prototype, 'scrollIntoView', { value: function (this: Element, o: Any) { note('scrollIntoView', [tag(this), o]); } });
    stubProto(HTMLElement.prototype, 'offsetParent', {
        get(this: HTMLElement) {
            if (!this.isConnected || this.closest('[hidden]') || this.closest('.is-collapsed .fvd-toc-list')) return null;
            return document.body;
        }
    });
});
afterAll(() => {
    for (const [proto, key, desc] of protoSaved.reverse()) {
        delete (proto as Any)[key];
        if (desc) Object.defineProperty(proto, key, desc);
    }
});

/* ── Seeded documents ──────────────────────────────────────────────────────────────────────── */

const DOC_KEYS = ['starter', 'faq', 'factions', 'ammo', 'fleet'];
const SRC: Record<string, string> = {
    starter: 'docs/starter-guide.html', faq: 'docs/faq.html', factions: 'docs/factions-tiers.html', ammo: 'docs/ammo-options.html', fleet: 'docs/fleet-checker.html'
};
const VOCAB = ['ladder', 'missile', 'hex', 'fire', 'intercept', 'thrust', 'ion', 'a.b', 'c++', 'Ladder', 'FIRE', 'cannon', 'the', 'ship', 'turn', 'x(y'];
const KEYS = ['intro', 'ladder', 'interception', 'basics', 'fire-control', 'a"b', 'x]y', 'Ladder2', 's1', 's2', 's3', 's4', 'intro x', 'ion'];
const GROUPS = ['', 'Basics', 'Combat', 'Combat', 'Fleet & <Tiers>', 'Misc'];
const ANCHORS = ['ladder', 'deep', 'Deep', 'intro', 'tbl', 'x"q', 'missile-notes', 'interception'];
const LINKS = ['http://example.com/x', 'https://example.com/faq.php', '#deep', '#ladder', '#nowhere', '#%E0%A4%A', 'faq.php#ladder', './factions-tiers.php', 'FAQ.PHP#Deep',
    'starterGuide.php?x=1#intro%20x', 'games.php', 'fleetchecker.php#', '/ammo-options-enhancements.php#s1'];

interface Fx {
    seed: number;
    page: false | { doc: string; loading: boolean; embedded: Set<string>; hash: string };
    html: Record<string, string>;
    fetchScript: Record<string, string[]>;
    stored: string | null;
    storageThrows: boolean;
    pushThrows: boolean;
    clipboard: 'ok' | 'reject' | 'absent';
    reduced: boolean;
    css: boolean;
    preset: boolean;
}

function words(R: Any, n: number): string {
    const out: string[] = [];
    for (let i = 0; i < n; i++) out.push(R.chance(0.4) ? R.pick(VOCAB) : R.pick(['and', 'or', 'with', 'Ships', 'move', 'damage', 'rules', 'point', '&amp;', '<b>bold ion</b>']));
    return out.join(R.pick([' ', '  ', '\n ']));
}

function makeDocHtml(R: Any): string {
    const n = R.pick([0, 1, 2, 3, 4, 5, 6, 8, 12]);
    let html = '<p>preamble, not a section ladder</p><section data-title="No key">ignored</section>';
    for (let i = 0; i < n; i++) {
        const key = R.chance(0.7) ? KEYS[(i + R.int(0, 3)) % KEYS.length]! : `k${i}`;
        const attrs = [`data-key="${key.replace(/"/g, '&quot;')}"`];
        if (R.chance(0.8)) attrs.push(`data-title="${R.pick(['Ladder rules', 'Fire & <control>', 'Intro', 'Missile defence', 'Ion storms', 'Thrust', 'The hex grid', 'Quote "q"'])}"`);
        if (R.chance(0.75)) attrs.push(`data-group="${R.pick(GROUPS).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}"`);
        if (R.chance(0.3)) attrs.push(`data-alias="${R.pick(['alias1', 'Deep, other', ' spaced  ,Alias2 ', 'ladder'])}"`);
        let body = `<p>${words(R, R.int(0, 14))}</p>`;
        const subs = R.pick([0, 0, 1, 2, 3, 4]);
        for (let j = 0; j < subs; j++) {
            body += `<h3> Sub ${j}  ${R.pick(['ladder', 'notes', '&lt;x&gt;'])}</h3><p>${words(R, R.int(1, 8))}`;
            if (R.chance(0.5)) body += ` <span data-anchor="${R.pick(ANCHORS).replace(/"/g, '&quot;')}">here</span>`;
            body += '</p>';
        }
        if (R.chance(0.35)) {
            const tagged = R.chance(0.2) ? '<span class="fvd-ph-tag">old</span>' : '';
            const ph = R.chance(0.85) ? `<div class="fvd-ph">${tagged}<span>caption ladder ion</span></div>` : '';
            body += `<figure class="fvd-fig fvd-fig--ph"${R.chance(0.5) ? ' data-img="pic.png"' : ''}${R.chance(0.5) ? ` data-ratio="${R.pick(['16:9', '4:3', '1'])}"` : ''}>${ph}</figure>`;
        }
        if (R.chance(0.3)) body += R.chance(0.3) ? '<div class="fvd-table-wrap"><table><tbody><tr><td>wrapped fire</td></tr></tbody></table></div>' : '<table><tbody><tr><td>hex ion</td></tr></tbody></table>';
        const nl = R.int(0, 3);
        for (let j = 0; j < nl; j++) body += ` <a href="${R.pick(LINKS)}">link ${j}</a>`;
        if (R.chance(0.25)) body += R.chance(0.5) ? '<img src="a.png">' : '<img src="b.png" loading="eager">';
        if (R.chance(0.15)) body += '<a>no href</a>';
        html += `<section ${attrs.join(' ')}>${body}</section>`;
    }
    return html;
}

function makeFixture(seed: number): Fx {
    const R = createRandom(seed);
    const html: Record<string, string> = {};
    const fetchScript: Record<string, string[]> = {};
    for (const k of DOC_KEYS) {
        html[k] = makeDocHtml(R);
        fetchScript[k] = R.pick([['ok'], ['ok'], ['ok'], ['ok'], ['404', 'ok'], ['reject'], ['textReject', 'ok'], ['500']]);
    }
    const isPage = R.chance(0.3);
    const page = isPage ? {
        doc: R.pick([...DOC_KEYS, 'bogus', '']),
        loading: R.chance(0.5),
        embedded: new Set(DOC_KEYS.filter(() => R.chance(0.6))),
        hash: R.pick(['', '#ladder', '#Deep', '#%E0%A4%A', '#nowhere', '#intro%20x', '#'])
    } : false;
    return {
        seed, page, html, fetchScript,
        stored: R.pick([null, null, '{"faq":"s2","starter":"ladder","fleet":"gone"}', '{"faq":"interception"}', 'not json', '"str"', '5', '{}']),
        storageThrows: R.chance(0.1),
        pushThrows: R.chance(0.1),
        clipboard: R.pick(['ok', 'ok', 'reject', 'absent']),
        reduced: R.chance(0.3),
        css: R.chance(0.7),
        preset: R.chance(0.04)
    };
}

const HOST = `<div id="host">
<a id="h1" href="faq.php">FAQ</a> <a id="h2" href="./faq.php#Ladder">x</a> <a id="h3" href="/starterGuide.php?x=1#intro%20x">s</a>
<a id="h4" href="FACTIONS-TIERS.PHP">f</a> <a id="h5" href="http://example.com/fleetchecker.php#a">e</a> <a id="h6" href="games.php">g</a>
<a id="h7" href="faq.php#%E0%A4%A">bad</a> <a id="h8" href="ammo-options-enhancements.php#">a</a> <a id="h9" href="faq.php.bak">b</a>
<a id="h10" href="faq.php#deep"><span id="h10s">inner</span></a> <a id="h11">no href</a>
<button id="b1" data-fvdoc="faq#interception"><span id="b1s">x</span></button> <div id="b2" data-fvdoc="bogus#ladder">b</div>
<div id="b3" data-fvdoc="">c</div> <a id="b4" data-fvdoc="fleet" href="games.php">d</a> <span id="plain">text</span> <input id="hostInput">
</div>`;
const HOST_TARGETS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7', 'h8', 'h9', 'h10s', 'h11', 'b1s', 'b1', 'b2', 'b3', 'b4', 'plain', 'hostInput'];

function buildDom(fx: Fx) {
    if (fx.page) {
        const tpls = [...fx.page.embedded].map((k) => `<template id="fvdSrc-${k}">${fx.html[k]}</template>`).join('');
        document.body.innerHTML = `<div id="pageHead">x</div><div id="fvdPage" data-doc="${fx.page.doc}"></div>${tpls}<a id="h1" href="faq.php#ladder">l</a><input id="hostInput">`;
    } else {
        document.body.innerHTML = HOST;
    }
    for (const l of Array.from(document.head.querySelectorAll('link'))) l.remove();
    if (fx.seed % 5 === 0) document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="styles/gamesNew.css?v=2">');
}

/* ── Per-world environment ─────────────────────────────────────────────────────────────────── */

function makeEnv(fx: Fx) {
    const rafQ: [number, Any][] = [];
    const timers: [number, Any, number][] = [];
    let nextId = 0;
    const tries: Record<string, number> = {};
    const env: Any = { pushThrows: fx.pushThrows, backThrows: false, storageThrows: fx.storageThrows, clipboard: fx.clipboard, reduced: fx.reduced, stored: fx.stored };
    const location = { hash: fx.page ? fx.page.hash : '', href: 'http://fv.test/game.php?gameid=3' + (fx.page ? fx.page.hash : '') };
    const history = {
        pushState(...a: unknown[]) { note('history.pushState', a); if (env.pushThrows) throw new Error('denied'); },
        back() { note('history.back', []); if (env.backThrows) throw new Error('denied'); },
        replaceState(...a: unknown[]) { note('history.replaceState', a); if (env.pushThrows) throw new Error('denied'); }
    };
    const sessionStorage = {
        getItem(k: string) { note('sessionStorage.getItem', [k]); if (env.storageThrows) throw new Error('denied'); return env.stored; },
        setItem(k: string, v: string) { note('sessionStorage.setItem', [k, v]); if (env.storageThrows) throw new Error('denied'); env.stored = String(v); }
    };
    const fetch = (url: string, opts: unknown) => {
        note('fetch', [url, opts]);
        const key = DOC_KEYS.find((k) => SRC[k] === url);
        if (!key) return Promise.reject(new Error('unknown url'));
        const n = tries[key] = (tries[key] ?? 0) + 1;
        const script = fx.fetchScript[key]!;
        const what = script[Math.min(n - 1, script.length - 1)];
        if (what === 'reject') return Promise.reject(new TypeError('Failed to fetch'));
        if (what === '404' || what === '500') return Promise.resolve({ ok: false, status: +what, text: () => Promise.resolve('nope') });
        return Promise.resolve({
            ok: true, status: 200,
            text: () => { note('res.text', [key]); return what === 'textReject' ? Promise.reject(new Error('aborted')) : Promise.resolve(fx.html[key]); }
        });
    };
    const globals: Any = {
        history, location, sessionStorage, fetch,
        requestAnimationFrame(cb: Any) { const id = ++nextId; note('requestAnimationFrame', [id]); rafQ.push([id, cb]); return id; },
        setTimeout(cb: Any, ms: number) { const id = ++nextId; note('setTimeout', [id, ms]); timers.push([id, cb, ms]); return id; },
        clearTimeout(id: number) { note('clearTimeout', [id]); const i = timers.findIndex((t) => t[0] === id); if (i >= 0) timers.splice(i, 1); },
        navigator: env.clipboard === 'absent' ? {} : {
            clipboard: { writeText(t: string) { note('clipboard.writeText', [t]); return env.clipboard === 'ok' ? Promise.resolve() : Promise.reject(new Error('no')); } }
        },
        prompt(...a: unknown[]) { note('prompt', a); return null; },
        matchMedia(q: string) { note('matchMedia', [q]); return { matches: env.reduced }; },
        CSS: fx.css ? { escape: (s: string) => String(s).replace(/[^\w-]/g, (c) => '\\' + c) } : undefined
    };
    const runFrames = () => { const q = rafQ.splice(0); for (const [id, cb] of q) { note('frame', [id]); cb(1000 + id); } return q.length; };
    const runTimers = () => { const q = timers.splice(0); for (const [id, cb] of q) { note('timer', [id]); cb(); } return q.length; };
    return { env, globals, location, runFrames, runTimers };
}

/* ── Listener tracking ─────────────────────────────────────────────────────────────────────── */

function trackListeners() {
    const added: [Any, string, Any, Any][] = [];
    const docAdd = document.addEventListener.bind(document);
    const docRemove = document.removeEventListener.bind(document);
    const wrapAdd = (where: string, target: Any, add: Any) => function addEventListener(type: string, fn: Any, opts?: Any) {
        note(`${where}.addEventListener`, [type, fn, opts]);
        added.push([target, type, fn, opts]);
        add(type, fn, opts);
    };
    const wrapRemove = (where: string, remove: Any) => function removeEventListener(type: string, fn: Any, opts?: Any) {
        note(`${where}.removeEventListener`, [type, fn, opts]);
        remove(type, fn, opts);
    };
    (document as Any).addEventListener = wrapAdd('document', document, docAdd);
    (document as Any).removeEventListener = wrapRemove('document', docRemove);
    return {
        winAdd: wrapAdd('window', W, realAdd),
        winRemove: wrapRemove('window', realRemove),
        dispose() {
            delete (document as Any).addEventListener;
            delete (document as Any).removeEventListener;
            for (const [target, type, fn, opts] of added) {
                if (target === document) docRemove(type, fn, opts); else realRemove(type, fn, opts);
            }
        }
    };
}

/* ── Steps ─────────────────────────────────────────────────────────────────────────────────── */

const OPEN_ARGS: [unknown, unknown?][] = [['faq'], ['starter'], ['factions'], ['ammo'], ['fleet'], ['bogus'], [undefined], [null], [''], ['faq#ladder'], ['faq#Deep'],
    ['faq#nowhere'], ['starter#intro x'], ['fleet', 'ladder'], ['faq#a', 'interception'], ['ammo#'], ['#ladder'], ['factions', 's2'], ['faq', 'x"q'], ['starter', 'alias1'], [7]];
const QUERIES = ['ladder', 'la', 'l', '', '  ', 'LADDER', 'fire ion', 'ion fire hex', 'zzz', 'a.b', 'c++', 'x(y', 'the', ' ship   turn ', 'ladder zzz', 'ph', 'caption', 'intro', 'q"', '&amp'];
const KEYS_PRESSED: [string, boolean][] = [['Escape', false], ['Escape', false], ['ArrowDown', false], ['ArrowDown', false], ['ArrowUp', false], ['ArrowUp', false],
    ['Enter', false], ['/', false], ['a', false], ['Tab', false], ['Tab', true]];
const FOCUS_TARGETS = ['.fvd-search-input', '.fvd-toc-item', '.fvd-toc-item:last-of-type', '.fvd-result', '.fvd-toc-grouphead', '.fvd-toc-sub', '.fvd-panel', '#hostInput', 'blur',
    '.fvd-copylink', '.fvd-tab', '.fvd-pager-btn'];
const CLICKS = ['.fvd-tab', '.fvd-tab.is-active', '.fvd-toc-item', '.fvd-toc-item', '.fvd-toc-grouphead', '.fvd-toc-grouplabel', '.fvd-toc-sub', '.fvd-result', '.fvd-result-snip',
    '.fvd-pager-btn', '.fvd-pager-name', '.fvd-copylink span', '[data-fvd-retry]', '.fvd-content a', '.fvd-content a', '.fvd-close', '.fvd-scrim', '.fvd-contents-btn',
    '.fvd-drawer-scrim', '.fvd-content', '.fvd-btn--ghost', '.fvd-title', '.fvd-content mark'];

interface Run { log: unknown[]; shape: unknown }

/* jsdom moves focus off an element hidden under display:none on its own rendering timer (real time), so the
   focused element would depend on timing. Do that fixup here, deterministically, at the end of each step. */
function focusFixup() {
    const a = document.activeElement as HTMLElement | null;
    if (a && a !== document.body && a.closest('[hidden]')) a.blur();
}

async function runSteps(fx: Fx, win: Any, E: ReturnType<typeof makeEnv>) {
    const R = createRandom(fx.seed * 13 + 5);
    const root = () => document.querySelector('.fvd');
    const snap = () => [
        document.body.innerHTML, document.head.innerHTML, document.documentElement.className, document.title, tag(document.activeElement),
        win.fvDocs && win.fvDocs.isOpen ? win.fvDocs.isOpen() : 'no fvDocs', E.env.stored,
        ['.fvd-scroll', '.fvd-toc'].map((s) => { const el = document.querySelector(s); return el ? scrollTops.get(el) ?? 0 : null; })
    ];
    const step = async (label: unknown[], fn: () => unknown) => {
        const out = outcome(fn);
        focusFixup();
        await flush();
        focusFixup();
        log.push(['step', label, out, snap()]);
    };
    let reached: string[] = [];
    const reach = (e: Event) => { reached.push(`${e.type}@${e.eventPhase}`); };
    const lastClick = (e: Event) => { reached.push(`last:${e.defaultPrevented}`); e.preventDefault(); };
    // Test-owned listeners (not tracked through the wrappers): did a key reach the host page, and stop links navigating jsdom.
    const docAdd = EventTarget.prototype.addEventListener;
    for (const t of ['keydown', 'keyup', 'keypress']) docAdd.call(document, t, reach);
    realAdd('click', lastClick);
    const pick = (sel: string) => {
        const r = root();
        const all = r ? Array.from(r.querySelectorAll(sel)) : [];
        return all.length ? all[R.int(0, all.length - 1)] as HTMLElement : null;
    };
    const click = (el: Element | null, init: MouseEventInit = {}) => {
        if (!el) return 'no element';
        reached = [];
        const ev = new MouseEvent('click', { bubbles: true, cancelable: true, ...init });
        el.dispatchEvent(ev);
        return reached; // 'last:<defaultPrevented>' from the last listener, which then cancels jsdom's navigation
    };
    const mods = (): MouseEventInit => R.pick<MouseEventInit>([{}, {}, {}, {}, { ctrlKey: true }, { shiftKey: true }, { metaKey: true }, { altKey: true }, { button: 1 }]);

    try {
        const n = R.int(30, 55);
        for (let i = 0; i < n; i++) {
            const kind = R.pick(['open', 'open', 'open2', 'host', 'host', 'click', 'click', 'click', 'click', 'click', 'type', 'type', 'timers', 'focus', 'key', 'key', 'key',
                'popstate', 'hash', 'scroll', 'frames', 'close', 'env', 'escSearch']);
            if (kind === 'open') {
                const a = R.pick(OPEN_ARGS);
                await step(['open', ...a.map(String)], () => win.fvDocs.open(a[0], a[1]));
            } else if (kind === 'open2') {
                const a = R.pick(OPEN_ARGS); const b = R.pick(OPEN_ARGS);
                await step(['open2', String(a[0]), String(b[0])], () => { win.fvDocs.open(a[0], a[1]); return win.fvDocs.open(b[0], b[1]); });
            } else if (kind === 'host') {
                const id = R.pick(HOST_TARGETS); const m = mods();
                await step(['host', id, m], () => click(document.getElementById(id), m));
            } else if (kind === 'click') {
                const sel = R.pick(CLICKS); const m = sel === '.fvd-content a' ? mods() : {};
                const el = pick(sel);
                await step(['click', sel, tag(el), m], () => click(el, m));
            } else if (kind === 'type') {
                const q = R.pick(QUERIES);
                const input = document.querySelector('.fvd-search-input') as HTMLInputElement | null;
                await step(['type', q], () => { if (!input) return 'no input'; input.value = q; input.dispatchEvent(new Event('input', { bubbles: true })); return 'typed'; });
                if (R.chance(0.7)) await step(['timers'], () => E.runTimers());
            } else if (kind === 'timers') {
                await step(['timers'], () => E.runTimers());
            } else if (kind === 'focus') {
                const sel = R.pick(FOCUS_TARGETS);
                await step(['focus', sel], () => {
                    if (sel === 'blur') { (document.activeElement as HTMLElement | null)?.blur(); return 'blurred'; }
                    const el = sel === '#hostInput' ? document.getElementById('hostInput') : pick(sel);
                    el?.focus();
                    return tag(el);
                });
            } else if (kind === 'key') {
                const [key, shift] = R.pick(KEYS_PRESSED);
                if (R.chance(0.5)) { const sel = R.pick(FOCUS_TARGETS); const el = sel === '#hostInput' ? document.getElementById('hostInput') : pick(sel); el?.focus(); }
                const type = R.pick(['keydown', 'keydown', 'keydown', 'keyup', 'keypress']);
                await step(['key', type, key, shift, tag(document.activeElement)], () => {
                    reached = [];
                    const t = document.activeElement ?? document.body;
                    const ev = new KeyboardEvent(type, { key, shiftKey: shift, bubbles: true, cancelable: true });
                    t.dispatchEvent(ev);
                    return [ev.defaultPrevented, reached];
                });
            } else if (kind === 'escSearch') {
                // Escape in the search box: clears a query, or (empty) falls through to closing the overlay.
                const input = document.querySelector('.fvd-search-input') as HTMLInputElement | null;
                const v = R.pick(['', '', 'la', 'ladder']);
                await step(['escSearch', v], () => {
                    if (!input) return 'no input';
                    input.value = v;
                    input.focus();
                    reached = [];
                    const ev = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
                    input.dispatchEvent(ev);
                    return [ev.defaultPrevented, reached];
                });
            } else if (kind === 'popstate') {
                await step(['popstate'], () => W.dispatchEvent(new PopStateEvent('popstate', { state: null })));
            } else if (kind === 'hash') {
                const h = R.pick(['#ladder', '#Deep', '', '#', '#nowhere', '#intro%20x', '#s1', '#%E0%A4%A']);
                E.location.hash = h;
                await step(['hash', h], () => W.dispatchEvent(new HashChangeEvent('hashchange')));
            } else if (kind === 'scroll') {
                const top = R.pick([0, 20, 90, 200, 500, 2000]);
                const sc = document.querySelector('.fvd-scroll');
                await step(['scroll', top], () => { if (!sc) return 'none'; scrollTops.set(sc, top); sc.dispatchEvent(new Event('scroll')); sc.dispatchEvent(new Event('scroll')); return 'scrolled'; });
                if (R.chance(0.7)) await step(['frames'], () => E.runFrames());
            } else if (kind === 'frames') {
                await step(['frames'], () => E.runFrames());
            } else if (kind === 'close') {
                await step(['close'], () => win.fvDocs.close());
            } else {
                const what = R.pick(['clipboard', 'reduced', 'push', 'back', 'storage', 'isOpen', 'docs']);
                if (what === 'clipboard') E.env.clipboard = R.pick(['ok', 'reject']);
                else if (what === 'reduced') E.env.reduced = !E.env.reduced;
                else if (what === 'push') E.env.pushThrows = !E.env.pushThrows;
                else if (what === 'back') E.env.backThrows = !E.env.backThrows;
                else if (what === 'storage') E.env.storageThrows = !E.env.storageThrows;
                await step(['env', what], () => (what === 'isOpen' ? win.fvDocs.isOpen() : what === 'docs' ? win.fvDocs.docs : 'ok'));
            }
        }
        await step(['final frames'], () => E.runFrames());
        await step(['final timers'], () => E.runTimers());
    } finally {
        for (const t of ["keydown", "keyup", "keypress"]) EventTarget.prototype.removeEventListener.call(document, t, reach);
        realRemove('click', lastClick);
    }
}

async function run(kind: 'legacy' | 'ts', seed: number): Promise<Run> {
    const fx = makeFixture(seed);
    log = [];
    buildDom(fx);
    document.title = 'Host';
    (document.activeElement as HTMLElement | null)?.blur();
    const E = makeEnv(fx);
    const stopErrors = captureListenerErrors(note);
    const savedRejection = process.listeners('unhandledRejection');
    process.removeAllListeners('unhandledRejection');
    process.on('unhandledRejection', (r: Any) => note('unhandledRejection', [`${r && r.name}: ${r && r.message}`]));
    const tracker = trackListeners();
    let readyState: PropertyDescriptor | null = null;
    if (fx.page && fx.page.loading) { readyState = { configurable: true, get: () => 'loading' }; Object.defineProperty(document, 'readyState', readyState); }
    const tsWorld = tsPageWorld();
    try {
        let win: Any;
        const winBits = { addEventListener: tracker.winAdd, removeEventListener: tracker.winRemove, ...(fx.preset ? { fvDocs: { preset: true } } : {}) };
        if (kind === 'legacy') {
            win = createLegacyWorld(['client/UI/docViewer.js'], {
                document, ...E.globals, ...winBits, URL, NodeFilter: W.NodeFilter, getComputedStyle: W.getComputedStyle.bind(W)
            });
        } else {
            for (const [k, v] of Object.entries(E.globals)) if (k !== 'prompt' && k !== 'matchMedia') tsWorld.set(k, v);
            win = { ...winBits, CSS: E.globals.CSS, prompt: E.globals.prompt, matchMedia: E.globals.matchMedia };
            runDocViewer(win, document);
        }
        const shape = { keys: win.fvDocs ? forInKeys(win.fvDocs) : null, plain: toPlain(win.fvDocs) };
        await flush();
        log.push(['loaded', document.body.innerHTML, document.title]);
        if (readyState) {
            delete (document as Any).readyState;
            readyState = null;
            document.dispatchEvent(new Event('DOMContentLoaded'));
            await flush();
            log.push(['ready', document.body.innerHTML, document.title]);
        }
        if (!fx.preset) await runSteps(fx, win, E);
        return { log, shape };
    } finally {
        if (readyState) delete (document as Any).readyState;
        tsWorld.restore();
        tracker.dispose();
        stopErrors();
        process.removeAllListeners('unhandledRejection');
        for (const l of savedRejection) process.on('unhandledRejection', l);
        document.documentElement.className = '';
    }
}

/** Where two log entries first differ, as a short window of their JSON (the full HTML snapshots are long). */
function firstDiff(a: unknown, b: unknown): string {
    const x = JSON.stringify(toPlain(a)) ?? '', y = JSON.stringify(toPlain(b)) ?? '';
    let i = 0;
    while (i < x.length && x[i] === y[i]) i++;
    return `ts: ${x.slice(Math.max(0, i - 120), i + 120)}\nlegacy: ${y.slice(Math.max(0, i - 120), i + 120)}`;
}

const SEEDS = Array.from({ length: 50 }, (_, i) => 211 + i * 37);

describe('client/UI/docViewer.js (window.fvDocs: the document viewer)', () => {
    it('publishes the same fvDocs', async () => {
        const legacy = await run('legacy', SEEDS[0]!);
        const ts = await run('ts', SEEDS[0]!);
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).keys).toEqual(['open', 'close', 'isOpen', 'docs']);
    });

    describe.each(SEEDS.map((s) => [`seed ${s}`, s] as const))('%s', (_label, seed) => {
        it('gives the same results, call logs and DOM', async () => {
            const legacy = await run('legacy', seed);
            const ts = await run('ts', seed);
            expect(ts.shape).toEqual(legacy.shape);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((entry, i) => expect([i, entry], firstDiff(entry, legacy.log[i])).toEqual([i, legacy.log[i]]));
        });
    });

    it('guards: the scenarios reach the branches that matter and mostly do not throw', { timeout: 120000 }, async () => {
        const all: Any[] = [];
        let pageRuns = 0, loadingRuns = 0, presetRuns = 0;
        for (const seed of SEEDS) {
            const fx = makeFixture(seed);
            if (fx.page) pageRuns++;
            if (fx.page && fx.page.loading) loadingRuns++;
            if (fx.preset) presetRuns++;
            all.push(...(await run('legacy', seed)).log);
        }
        const steps = all.filter((e) => e[0] === 'step');
        const html = (e: Any) => e[3][0] as string;
        const c: Record<string, number> = { pageRuns, loadingRuns, presetRuns };
        c.steps = steps.length;
        c.throws = steps.filter((e) => 'threw' in e[2]).length;
        c.uncaught = all.filter((e) => e[0] === 'uncaught' || e[0] === 'unhandledRejection').length;
        for (const k of DOC_KEYS) c['doc_' + k] = steps.filter((e) => html(e).includes(`fvd-tab is-active" role="tab" aria-selected="true" data-doc="${k}"`) || html(e).includes(`data-doc="${k}" class="fvd-tab is-active"`)).length;
        c.entries = steps.filter((e) => /class="fvd-index">Entry \d+/.test(html(e))).length;
        c.loadError = steps.filter((e) => html(e).includes('Signal lost')).length;
        c.empty = steps.filter((e) => html(e).includes('No entries')).length;
        c.resultsHit = steps.filter((e) => html(e).includes('class="fvd-result"')).length;
        c.resultsNone = steps.filter((e) => html(e).includes('No entry mentions')).length;
        c.marks = steps.filter((e) => html(e).includes('<mark class="fvd-hit">')).length;
        c.landed = all.filter((e) => e[0] === 'scrollTo').length;
        c.fetch = all.filter((e) => e[0] === 'fetch').length;
        c.push = all.filter((e) => e[0] === 'history.pushState').length;
        c.back = all.filter((e) => e[0] === 'history.back').length;
        c.replace = all.filter((e) => e[0] === 'history.replaceState').length;
        c.clipboard = all.filter((e) => e[0] === 'clipboard.writeText').length;
        c.prompt = all.filter((e) => e[0] === 'prompt').length;
        c.stored = all.filter((e) => e[0] === 'sessionStorage.setItem').length;
        const keys = steps.filter((e) => e[1][0] === 'key' && 'ok' in e[2]);
        c.keyPrevented = keys.filter((e) => e[2].ok[0] === true).length;
        c.keyStopped = keys.filter((e) => e[2].ok[1].length === 0).length;
        c.keyReached = keys.filter((e) => e[2].ok[1].length > 0).length;
        c.hostOpened = steps.filter((e) => e[1][0] === 'host' && 'ok' in e[2] && e[2].ok[0] === 'last:true').length;
        c.hostIgnored = steps.filter((e) => e[1][0] === 'host' && 'ok' in e[2] && e[2].ok[0] === 'last:false').length;
        c.contentLinkFollowed = steps.filter((e) => e[1][1] === '.fvd-content a' && 'ok' in e[2] && e[2].ok[0] === 'last:true').length;
        c.contentLinkLeft = steps.filter((e) => e[1][1] === '.fvd-content a' && 'ok' in e[2] && e[2].ok[0] === 'last:false').length;
        c.collapsed = steps.filter((e) => html(e).includes('fvd-toc-group is-collapsed')).length;
        c.subs = steps.filter((e) => html(e).includes('fvd-toc-sub is-current')).length;
        c.drawer = steps.filter((e) => /class="fvd[^"]*is-toc-open/.test(html(e))).length;
        c.copied = steps.filter((e) => html(e).includes('<span>Copied</span>')).length;
        c.closed = steps.filter((e) => e[3][5] === false).length;
        c.escClosed = steps.filter((e) => e[1][0] === 'escSearch' && e[1][1] === '' && e[3][5] === false).length;
        c.escCleared = steps.filter((e) => e[1][0] === 'escSearch' && e[1][1] !== '' && e[3][5] === true).length;
        if (process.env.DV_GUARDS) {
            const h: Record<string, number> = {};
            for (const e of all) { const k = e[0] === 'uncaught' || e[0] === 'unhandledRejection' ? e[0] + ' ' + e[1][0] : (e[0] === 'step' && 'threw' in e[2] ? 'T ' + e[1][0] + ' ' + e[2].threw : ''); if (k) h[k] = (h[k] || 0) + 1; }
            // eslint-disable-next-line no-console
            console.log(JSON.stringify(c), JSON.stringify(h));
        }
        expect.soft(c.steps).toBeGreaterThan(1500);
        expect.soft((c.throws + c.uncaught) / c.steps, 'throw rate').toBeLessThan(0.05);
        expect.soft(c.pageRuns).toBeGreaterThanOrEqual(8);
        expect.soft(c.loadingRuns).toBeGreaterThanOrEqual(3);
        expect.soft(c.presetRuns).toBeGreaterThanOrEqual(1);
        for (const k of ['doc_starter', 'doc_faq', 'doc_factions', 'doc_ammo', 'doc_fleet', 'entries', 'loadError', 'empty', 'resultsHit', 'resultsNone', 'marks', 'landed', 'fetch',
            'push', 'back', 'replace', 'clipboard', 'prompt', 'stored', 'keyPrevented', 'keyStopped', 'keyReached', 'hostOpened', 'hostIgnored', 'contentLinkFollowed', 'contentLinkLeft', 'collapsed', 'subs', 'drawer',
            'copied', 'closed', 'escClosed', 'escCleared']) {
            // The rarer paths (prompt fallback, content links, prevented keys) come from one step kind each. contentLinkFollowed
            // is 3 since ts-client-fixes: the load error's "Open it as a page" button no longer counts as a followed link.
            expect.soft(c[k], k).toBeGreaterThanOrEqual(k === 'contentLinkFollowed' ? 3 : ['prompt', 'clipboard', 'contentLinkLeft', 'keyPrevented'].includes(k) ? 5 : 10);
        }
    });
});
