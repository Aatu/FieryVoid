/**
 * React UI (Phase 4): ShipWindow's drag / resize / screen-fit engine (.tsx), against recorded logs
 * (data/recorded/reactShipWindowDrag.*.json, recorded while still compared with the legacy .js, so they hold what
 * legacy did).
 *
 * Scope: the pointer engine (onDragStart/Move/End: touch pointers and non-primary buttons ignored, header vs
 * grip vs .shipwindow-nodrag, setPointerCapture succeeding or throwing -> document listeners, pointerId
 * filtering, pointercancel), the touch engine (one finger only, findTouch by identifier, the drag slop below the
 * header on .shipwindow-grab-slop, the scroll lock via scrollTo, preventDefault when cancelable), the double-press
 * size reset (400 ms / 6 px, per handle, applied on release), beginResize / moveResize (mirrored grip on
 * right-docked windows, maxScale, clamp 0.35..3, 2dp rounding), applyScreenFit (desktop at scale 1 untransformed,
 * small-screen / portrait / lobby budgets, maxHeight), clampIntoView, keepGripOnScreen, savedWindowPositions
 * restored on mount, the per-side userScale in localStorage (bare-key fallback, bad values, throwing storage),
 * resize / orientationchange listeners and the unmount clean-up. Render variants, banners and the popups are
 * reactShipWindow.compare.test.ts's.
 *
 * The window is the unrevealed-mine variant (header, grab-slop underlay, resize grip and nothing else to mock);
 * every child component is mocked anyway. Windows are mounted inside a host that opens / closes /
 * re-renders them on a step, one per screen side, so savedWindowPositions and the per-side scale carry between
 * windows of one page. The module state (savedWindowPositions, sessionUserScale) is per module instance: each
 * scenario imports a fresh copy (vi.resetModules).
 *
 * jsdom has no layout: the window's geometry is a model (natural size per side, docked position, left/top from
 * the inline style, transform scale and origin from the inline style, max-height);
 * the viewport, matchMedia, scroll position, localStorage, Date.now and pointer capture are stubs driven by the
 * scenario. Gesture coordinates are taken relative to the window's modelled rect.
 *
 * Recorded, entry by entry: the inline style of every open window after every step, localStorage writes and
 * reads and its contents, listeners added / removed on document / window / the window element and the set still
 * live (after unmount too), pointer capture set / release, scrollTo calls, uiEvents.relay calls, whether each
 * dispatched event's default was prevented, debug console output, errors.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as React from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createRandom } from './support/random';
import { expectRecordedForAll } from './support/recorded';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;
type Side = 'left' | 'right';

(globalThis as Any).IS_REACT_ACT_ENVIRONMENT = true;

// ── Children mocked (the mine window renders none of them; this keeps imports light) ──

const childStub = vi.hoisted(() => () => ({ default: () => null, ManoeuvreStats: () => null, EnhancementsPanel: () => null, StatsIcon: () => null, officerSummaryLine: () => null }));
vi.mock('../../source/public/client-ts/UI/reactJs/shipWindow/ShipSection.tsx', childStub);
vi.mock('../../source/public/client-ts/UI/reactJs/shipWindow/ShipWindowEw.tsx', childStub);
vi.mock('../../source/public/client-ts/UI/reactJs/shipWindow/FighterList.tsx', childStub);
vi.mock('../../source/public/client-ts/UI/reactJs/shipWindow/HitChartPanel.tsx', childStub);
vi.mock('../../source/public/client-ts/UI/reactJs/shipWindow/ShipNotesPanel.tsx', childStub);
vi.mock('../../source/public/client-ts/UI/reactJs/system/ShipInfo.tsx', childStub);

const SEEDS = Number(process.env.SWDRAG_SEEDS || 250);
const KEY = 'fv.shipwindow.userScale';
const HEADER_H = 26;

// ── Scenario data ──────────────────────────────────────────────────────────────────────────────

interface Dims { nw: number; nh: number; auto: boolean }
interface Config {
    iw: number; ih: number; cw: number; ch: number;
    small: boolean; portrait: boolean; noMatchMedia: boolean;
    lobby: boolean; manager: boolean; debug: boolean;
    dims: Record<Side, Dims>;
    storage: Record<string, string>;
    storageThrows: 'none' | 'get' | 'set' | 'both';
    hasCaptureLies: boolean;
}

type Target = 'header' | 'name' | 'close' | 'grip' | 'slop' | 'body' | 'container';
type Via = 'container' | 'header' | 'document';

type Action =
    | { kind: 'open' | 'close'; side: Side }
    | { kind: 'rerender' }
    | { kind: 'phase'; lobby: boolean }
    | { kind: 'viewport'; patch: Partial<Config>; fire: 'resize' | 'orientationchange' | null }
    | { kind: 'pdown'; side: Side; target: Target; pointerType: string | undefined; button: number | undefined; pointerId: number; captureFail: boolean; ox: number; oy: number }
    | { kind: 'pmove'; via: Via; pointerId: number; dx: number; dy: number }
    | { kind: 'pup' | 'pcancel'; via: Via; pointerId: number | undefined }
    | { kind: 'tstart'; side: Side; target: Target; ids: number[]; cancelable: boolean; ox: number; oy: number }
    | { kind: 'tmove'; via: Via; ids: number[]; dx: number; dy: number; scroll: [number, number] | null; cancelable: boolean }
    | { kind: 'tend' | 'tcancel'; via: Via; ids: number[] | null }
    | { kind: 'dblclick'; side: Side };

interface StepSpec { dt: number; action: Action }
interface Scenario { label: string; config: Config; steps: StepSpec[] }

// ── One world's live state ─────────────────────────────────────────────────────────────────────

interface Listener { target: EventTarget; type: string; fn: unknown; capture: boolean; desc: string }
interface World {
    log: unknown[][];
    cfg: Config;
    now: number;
    scroll: { x: number; y: number };
    storage: Map<string, string>;
    host?: Any;
    live: Listener[];
    press: { x: number; y: number };
    captureFail: boolean;
    captured: Set<number>;
    tick: number;
}
let W: World | undefined;
const w = (): World => {
    if (!W) throw new Error('no world');
    return W;
};
const log = (...entry: unknown[]) => W?.log.push(entry);

// ── Geometry model ─────────────────────────────────────────────────────────────────────────────

const isWin = (el: Element): boolean => el.hasAttribute && el.hasAttribute('data-ship-window');
const sideOf = (el: Element): Side => ((el.parentElement as HTMLElement | null)?.getAttribute('data-side') === 'right' ? 'right' : 'left');
const viewW = () => w().cfg.cw || w().cfg.iw;
const px = (value: string): number => parseFloat(value);

function layoutOf(el: HTMLElement) {
    const c = w().cfg;
    const d = c.dims[sideOf(el)];
    const styleLeft = px(el.style.left);
    const styleTop = px(el.style.top);
    const inset = c.small ? 4 : 50; // the container's docking rules: 4px on small screens, 50px on desktop
    const left = isFinite(styleLeft) ? styleLeft : (sideOf(el) === 'left' ? inset : viewW() - d.nw - inset);
    const top = isFinite(styleTop) ? styleTop : (c.small ? 8 : 50);
    const mh = el.style.maxHeight;
    const height = mh && mh !== 'none' && isFinite(px(mh)) ? Math.min(d.nh, px(mh)) : d.nh;
    return { left, top, width: d.nw, height };
}

function scaleOf(el: HTMLElement): number {
    const m = /scale\(([^)]+)\)/.exec(el.style.transform || '');
    return m ? Number(m[1]) : 1;
}

function windowRect(el: HTMLElement) {
    const l = layoutOf(el);
    const s = scaleOf(el);
    const pw = l.width * s;
    const ph = l.height * s;
    let left = l.left;
    if ((el.style.transformOrigin || '').includes('right')) left = l.left + l.width - pw;
    return { left, top: l.top, right: left + pw, bottom: l.top + ph, width: pw, height: ph, x: left, y: l.top };
}

const rectObj = (r: { left: number; top: number; right: number; bottom: number }) =>
    ({ ...r, width: r.right - r.left, height: r.bottom - r.top, x: r.left, y: r.top, toJSON() { return this; } });

function windowOf(el: Element | null): HTMLElement | null {
    return el ? (el.closest('[data-ship-window]') as HTMLElement | null) : null;
}

const LAYOUT: Record<string, PropertyDescriptor> = {
    offsetWidth: { get(this: HTMLElement) { return W && isWin(this) ? layoutOf(this).width : 0; } },
    offsetHeight: { get(this: HTMLElement) { return W && isWin(this) ? layoutOf(this).height : 0; } },
    offsetLeft: { get(this: HTMLElement) { return W && isWin(this) ? layoutOf(this).left : 0; } },
    offsetTop: { get(this: HTMLElement) { return W && isWin(this) ? layoutOf(this).top : 0; } },
    clientWidth: { get(this: HTMLElement) { return W && this === document.documentElement ? W.cfg.cw : 0; } },
    clientHeight: { get(this: HTMLElement) { return W && this === document.documentElement ? W.cfg.ch : 0; } },
    getBoundingClientRect: {
        value(this: HTMLElement) {
            if (W && isWin(this)) return rectObj(windowRect(this));
            const win = W ? windowOf(this) : null;
            if (win && this.classList.contains('shipwindow-drag-handle')) {
                const r = windowRect(win);
                return rectObj({ left: r.left, right: r.right, top: r.top, bottom: r.top + HEADER_H * scaleOf(win) });
            }
            return rectObj({ left: 0, top: 0, right: 0, bottom: 0 });
        }
    },
    setPointerCapture: {
        value(this: HTMLElement, id: number) {
            const fail = W?.captureFail;
            log('capture', 'set', id, fail ? 'throws' : 'ok');
            if (fail) throw new Error('InvalidPointerId');
            W?.captured.add(id);
        }
    },
    hasPointerCapture: {
        value(this: HTMLElement, id: number) {
            return Boolean(W && !W.cfg.hasCaptureLies && W.captured.has(id));
        }
    },
    releasePointerCapture: {
        value(this: HTMLElement, id: number) {
            log('capture', 'release', id);
            W?.captured.delete(id);
        }
    }
};

const savedLayout: Array<[string, PropertyDescriptor | undefined]> = [];
beforeAll(() => {
    for (const [name, descriptor] of Object.entries(LAYOUT)) {
        savedLayout.push([name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)]);
        Object.defineProperty(HTMLElement.prototype, name, { configurable: true, ...descriptor });
    }
});
afterAll(() => {
    for (const [name, descriptor] of savedLayout) {
        if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor);
        else delete (HTMLElement.prototype as Any)[name];
    }
});

// ── Listener tracking ──────────────────────────────────────────────────────────────────────────

const realAdd = EventTarget.prototype.addEventListener;
const realRemove = EventTarget.prototype.removeEventListener;
const windowAdd = (globalThis as Any).addEventListener;
const windowRemove = (globalThis as Any).removeEventListener;

function describeTarget(t: EventTarget): string | null {
    if (t === document) return 'document';
    if (t === window || t === globalThis) return 'window';
    if (t instanceof Element && isWin(t)) return 'win:' + sideOf(t);
    return null;
}
const captureOf = (options: unknown) => (typeof options === 'boolean' ? options : Boolean(options && (options as Any).capture));
const optionText = (options: unknown) => (options === undefined ? '' : JSON.stringify(options));
const fnName = (fn: unknown) => (typeof fn === 'function' ? fn.name : String(fn));

beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'log').mockImplementation((...args: unknown[]) => { log('console', ...args); });
    vi.spyOn(Date, 'now').mockImplementation(() => (W ? W.now : 0));
    const trackAdd = function (this: EventTarget, type: string, fn: Any, options?: Any) {
        const desc = W ? describeTarget(this) : null;
        if (desc && W && !/^(error|selectionchange)$/.test(type)) {
            log('listen', 'add', desc, type, fnName(fn), optionText(options));
            const capture = captureOf(options);
            if (!W.live.some((l) => l.target === this && l.type === type && l.fn === fn && l.capture === capture)) {
                W.live.push({ target: this, type, fn, capture, desc: `${desc} ${type} ${fnName(fn)}${capture ? ' capture' : ''}` });
            }
        }
        return (this === globalThis ? windowAdd : realAdd).call(this, type, fn, options);
    } as Any;
    const trackRemove = function (this: EventTarget, type: string, fn: Any, options?: Any) {
        const desc = W ? describeTarget(this) : null;
        if (desc && W && !/^(error|selectionchange)$/.test(type)) {
            log('listen', 'remove', desc, type, fnName(fn), optionText(options));
            const capture = captureOf(options);
            W.live = W.live.filter((l) => !(l.target === this && l.type === type && l.fn === fn && l.capture === capture));
        }
        return (this === globalThis ? windowRemove : realRemove).call(this, type, fn, options);
    } as Any;
    EventTarget.prototype.addEventListener = trackAdd;
    EventTarget.prototype.removeEventListener = trackRemove;
    // vitest's jsdom window is globalThis, with its own bound copies of these
    (globalThis as Any).addEventListener = trackAdd;
    (globalThis as Any).removeEventListener = trackRemove;
});
afterEach(() => {
    EventTarget.prototype.addEventListener = realAdd;
    EventTarget.prototype.removeEventListener = realRemove;
    (globalThis as Any).addEventListener = windowAdd;
    (globalThis as Any).removeEventListener = windowRemove;
    vi.restoreAllMocks();
    W = undefined;
});

// ── Globals ────────────────────────────────────────────────────────────────────────────────────

function installGlobals(world: World): () => void {
    const target = globalThis as Any;
    const storage = {
        getItem(key: string) {
            log('storage', 'get', key);
            if (world.cfg.storageThrows === 'get' || world.cfg.storageThrows === 'both') throw new Error('SecurityError');
            return world.storage.has(key) ? world.storage.get(key) : null;
        },
        setItem(key: string, value: unknown) {
            log('storage', 'set', key, value, typeof value);
            if (world.cfg.storageThrows === 'set' || world.cfg.storageThrows === 'both') throw new Error('QuotaExceededError');
            world.storage.set(key, String(value));
        },
        removeItem(key: string) { world.storage.delete(key); }
    };
    const realGcs = window.getComputedStyle.bind(window);
    const descriptors: Record<string, PropertyDescriptor> = {
        innerWidth: { get: () => world.cfg.iw },
        innerHeight: { get: () => world.cfg.ih },
        scrollX: { get: () => world.scroll.x },
        scrollY: { get: () => world.scroll.y },
        pageXOffset: { get: () => world.scroll.x },
        pageYOffset: { get: () => world.scroll.y },
        localStorage: { get: () => storage },
        matchMedia: {
            get: () => (world.cfg.noMatchMedia ? undefined : (query: string) => ({
                matches: query.includes('max-width') ? world.cfg.small : query.includes('portrait') ? world.cfg.portrait : false
            }))
        },
        scrollTo: { value: (x: number, y: number) => { log('scrollTo', x, y); world.scroll = { x, y }; } },
        getComputedStyle: {
            value: (el: Element) => {
                if (!isWin(el)) return realGcs(el);
                const l = layoutOf(el as HTMLElement);
                const auto = world.cfg.dims[sideOf(el)].auto;
                return { left: auto ? 'auto' : l.left + 'px', top: auto ? 'auto' : l.top + 'px' };
            }
        },
        gamedata: { get: () => ({ gamephase: world.cfg.lobby ? -2 : 2, getPlayerTeam: () => 1, isTerrain: () => false }) },
        ShipWindowManager: { get: () => (world.cfg.manager ? { isLeftSide: (ship: Any) => ship.dock === 'left' } : undefined) },
        shipManager: { value: { systems: { getSystemByName: () => ({ isMineRevealed: () => false }) }, movement: { isRolled: () => false } } },
        AssetManager: { value: { getSmartImagePath: (p: string) => p } },
        uiEvents: { value: { relay: (name: string, payload?: Any) => log('relay', name, payload ? Object.keys(payload).sort() : null) } },
        FV_DRAG_DEBUG: { get: () => world.cfg.debug }
    };
    const saved = Object.keys(descriptors).map((key) => [key, Object.getOwnPropertyDescriptor(target, key)] as const);
    for (const [key, d] of Object.entries(descriptors)) {
        Object.defineProperty(target, key, { configurable: true, enumerable: true, ...d });
    }
    return () => {
        for (const [key, descriptor] of saved) {
            if (descriptor) Object.defineProperty(target, key, descriptor);
            else delete target[key];
        }
    };
}

// ── Host: one window per side, opened / closed / re-rendered by steps ──────────────────────────

function makeHost(SW: React.ComponentType<Any>) {
    return class Host extends React.Component<Any, { wins: Array<{ side: Side; key: number; ship: Any }> }> {
        override state = { wins: [] as Array<{ side: Side; key: number; ship: Any }> };
        override componentDidMount() { if (W) W.host = this; }
        override render() {
            return this.state.wins.map((win) => React.createElement('div', { key: win.key, 'data-side': win.side },
                React.createElement(SW, { ship: win.ship })));
        }
    };
}

const makeShip = (side: Side, tick: number) => ({
    id: side === 'left' ? 11 : 22, name: 'Mine ' + side, shipClass: 'Mine', mine: true, imagePath: 'img/mine.png',
    team: side === 'left' ? 1 : 2, dock: side, systems: [], tick
});

// ── Running a step ─────────────────────────────────────────────────────────────────────────────

function winEl(container: HTMLElement, side: Side): HTMLElement | null {
    return container.querySelector(`[data-side="${side}"] [data-ship-window]`);
}

function targetEl(win: HTMLElement, target: Target): Element | null {
    const header = win.querySelector('.shipwindow-drag-handle');
    switch (target) {
        case 'header': return header;
        case 'name': return header ? header.firstElementChild : null;
        case 'close': return header ? header.querySelector('.shipwindow-nodrag') : null;
        case 'grip': return win.querySelector('.shipwindow-resize-grip');
        case 'slop': return win.querySelector('.shipwindow-grab-slop');
        case 'body': return win.querySelector('.shipwindow-grab-slop')?.nextElementSibling ?? null;
        default: return win;
    }
}

function anchor(win: HTMLElement, side: Side, target: Target): { x: number; y: number } {
    const r = windowRect(win);
    const s = scaleOf(win);
    if (target === 'grip') return side === 'right' ? { x: r.left + 5, y: r.bottom - 5 } : { x: r.right - 5, y: r.bottom - 5 };
    if (target === 'slop' || target === 'body') return { x: r.left + 40, y: r.top + HEADER_H * s };
    return { x: r.left + 30, y: r.top + 10 * s };
}

function viaEl(container: HTMLElement, via: Via): EventTarget {
    if (via === 'document') return document;
    const win = winEl(container, 'left') ?? winEl(container, 'right');
    if (!win) return document;
    return via === 'header' ? (win.querySelector('.shipwindow-drag-handle') ?? win) : win;
}

function fire(target: EventTarget, event: Event) {
    const notPrevented = target.dispatchEvent(event);
    log('dispatched', event.type, !notPrevented);
}

function pointerEvent(type: string, props: Record<string, unknown>): Event {
    const event = new Event(type, { bubbles: true, cancelable: true });
    for (const [k, v] of Object.entries(props)) if (v !== undefined) Object.defineProperty(event, k, { value: v });
    return event;
}

function touchEvent(type: string, touches: unknown[] | null, cancelable: boolean): Event {
    const event = new Event(type, { bubbles: true, cancelable });
    if (touches) for (const k of ['touches', 'targetTouches', 'changedTouches']) Object.defineProperty(event, k, { value: touches });
    return event;
}

function runAction(container: HTMLElement, a: Action) {
    const world = w();
    switch (a.kind) {
        case 'open':
        case 'close': {
            world.tick++;
            const tick = world.tick;
            world.host.setState((s: Any) => ({
                wins: a.kind === 'close'
                    ? s.wins.filter((x: Any) => x.side !== a.side)
                    : [...s.wins.filter((x: Any) => x.side !== a.side), { side: a.side, key: tick, ship: makeShip(a.side, tick) }]
            }));
            return;
        }
        case 'rerender':
            world.tick++;
            world.host.setState((s: Any) => ({ wins: s.wins.map((x: Any) => ({ ...x, ship: makeShip(x.side, world.tick) })) }));
            return;
        case 'phase':
            world.cfg.lobby = a.lobby;
            world.tick++;
            world.host.setState((s: Any) => ({ wins: s.wins.map((x: Any) => ({ ...x, ship: makeShip(x.side, world.tick) })) }));
            return;
        case 'viewport':
            Object.assign(world.cfg, a.patch);
            if (a.fire) fire(window, new Event(a.fire));
            return;
        case 'pdown': {
            const win = winEl(container, a.side);
            if (!win) { log('no window', a.side); return; }
            const t = targetEl(win, a.target) ?? win;
            const p = anchor(win, a.side, a.target);
            world.press = { x: p.x + a.ox, y: p.y + a.oy };
            world.captureFail = a.captureFail;
            fire(t, pointerEvent('pointerdown', { pointerType: a.pointerType, button: a.button, pointerId: a.pointerId, clientX: world.press.x, clientY: world.press.y }));
            return;
        }
        case 'pmove':
            fire(viaEl(container, a.via), pointerEvent('pointermove', { pointerType: 'mouse', pointerId: a.pointerId, clientX: world.press.x + a.dx, clientY: world.press.y + a.dy }));
            return;
        case 'pup':
        case 'pcancel':
            fire(viaEl(container, a.via), pointerEvent(a.kind === 'pup' ? 'pointerup' : 'pointercancel', { pointerType: 'mouse', pointerId: a.pointerId }));
            return;
        case 'tstart': {
            const win = winEl(container, a.side);
            if (!win) { log('no window', a.side); return; }
            const t = targetEl(win, a.target) ?? win;
            const p = anchor(win, a.side, a.target);
            world.press = { x: p.x + a.ox, y: p.y + a.oy };
            const touches = a.ids.map((id, i) => ({ identifier: id, clientX: world.press.x + i * 50, clientY: world.press.y + i * 3 }));
            fire(t, touchEvent('touchstart', touches, a.cancelable));
            return;
        }
        case 'tmove': {
            if (a.scroll) world.scroll = { x: a.scroll[0], y: a.scroll[1] };
            const touches = a.ids.map((id, i) => ({ identifier: id, clientX: world.press.x + a.dx + i * 50, clientY: world.press.y + a.dy + i * 3 }));
            fire(viaEl(container, a.via), touchEvent('touchmove', touches, a.cancelable));
            return;
        }
        case 'tend':
        case 'tcancel': {
            const touches = a.ids ? a.ids.map((id) => ({ identifier: id, clientX: 0, clientY: 0 })) : null;
            fire(viaEl(container, a.via), touchEvent(a.kind === 'tend' ? 'touchend' : 'touchcancel', touches, true));
            return;
        }
        case 'dblclick': {
            const win = winEl(container, a.side);
            const grip = win?.querySelector('.shipwindow-resize-grip');
            if (!grip) { log('no window', a.side); return; }
            fire(grip, new MouseEvent('dblclick', { bubbles: true, cancelable: true }));
            return;
        }
    }
}

function pushState(container: HTMLElement, label: string) {
    const world = w();
    const wins = (['left', 'right'] as Side[]).map((side) => {
        const el = winEl(container, side);
        return el ? [side, el.getAttribute('style')] : [side, null];
    });
    log('state', label, wins, [...world.storage.entries()].sort(), world.scroll, world.live.map((l) => l.desc).sort());
}

function errorText(error: unknown): string {
    const e = error as { name?: string; message?: string };
    return e && typeof e === 'object' && 'message' in e ? `${e.name}: ${String(e.message).replace(/\bwindow\./g, '')}` : String(error);
}

async function loadShipWindow(): Promise<React.ComponentType<Any>> {
    vi.resetModules();
    const mod: Any = await import('../../source/public/client-ts/UI/reactJs/shipWindow/ShipWindow');
    return mod.default;
}

async function runTs(scenario: Scenario): Promise<unknown[][]> {
    const SW = await loadShipWindow();
    const Host = makeHost(SW);
    const cfg: Config = JSON.parse(JSON.stringify(scenario.config));
    const world: World = {
        log: [], cfg, now: 1_000_000, scroll: { x: 0, y: 0 }, storage: new Map(Object.entries(cfg.storage)),
        live: [], press: { x: 100, y: 100 }, captureFail: false, captured: new Set(), tick: 0
    };
    W = world;
    const restore = installGlobals(world);
    const container = document.createElement('div');
    document.body.appendChild(container);
    const onError = (event: ErrorEvent) => { log('error', errorText(event.error ?? event.message)); event.preventDefault(); };
    windowAdd.call(globalThis, 'error', onError as EventListener);
    let root: Root | undefined;
    try {
        root = createRoot(container, {
            onUncaughtError: (e) => log('error', errorText(e)),
            onCaughtError: (e) => log('error', errorText(e)),
            onRecoverableError: (e) => log('error', errorText(e))
        });
        const r = root;
        act(() => r.render(React.createElement(Host)));
        scenario.steps.forEach((step, i) => {
            world.now += step.dt;
            const label = `${i}:${step.action.kind}`;
            try {
                act(() => runAction(container, step.action));
            } catch (error) {
                log('error', label, errorText(error));
            }
            pushState(container, label);
        });
    } finally {
        if (root) {
            const r = root;
            act(() => r.unmount());
        }
        log('after unmount', world.live.map((l) => l.desc).sort(), [...world.storage.entries()].sort());
        windowRemove.call(globalThis, 'error', onError as EventListener);
        container.remove();
        restore();
        W = undefined;
    }
    return world.log;
}


// ── Recordings ──────────────────────────────────────────────────────────────────────────────────

/** How many of `items`, written out whole, fit in `budget` bytes of JSON (at least `min`); a recording takes that many
 *  written out and the rest as a count and a digest. */
function fitting(items: readonly unknown[], budget: number, min = 0): number {
    let used = 0, n = 0;
    for (const item of items) {
        used += (JSON.stringify(item) ?? '').length + 2;
        if (used > budget && n >= min) break;
        n++;
    }
    return n;
}

/** Recorded logs: every scenario's TS log in `<name>.seeds` (as many written out whole as fit in `budget`, the rest as a
 *  digest); when not even the first fits, `<name>.firstSeed` writes out the first scenario's log entry by entry, as far
 *  as `budget` goes, so a change there shows as a readable diff. */
async function recordLogs(name: string, logs: ReadonlyArray<unknown[][]>, budget: number): Promise<void> {
    const shown = fitting(logs, budget);
    await expectRecordedForAll(`${name}.seeds`, logs, (l) => l, shown);
    if (shown > 0) return;
    await expectRecordedForAll(`${name}.firstSeed`, logs[0]!, (e) => e, fitting(logs[0]!, budget, 1));
}

// ── Scenario generation ────────────────────────────────────────────────────────────────────────

function randomConfig(R: Rand): Config {
    const iw = R.pick([375, 390, 812, 1024, 1280, 1920]);
    const ih = R.pick([390, 667, 768, 812, 1080]);
    const storage: Record<string, string> = {};
    const val = () => R.pick(['1', '1.5', '0.5', '2.25', '0.2', '5', '3', '0.35', 'abc', '-1', '0', '', '1.2345']);
    if (R.chance(0.4)) storage[KEY + '.left'] = val();
    if (R.chance(0.4)) storage[KEY + '.right'] = val();
    if (R.chance(0.35)) storage[KEY] = val();
    const dims = (): Dims => ({ nw: R.chance(0.05) ? 0 : R.pick([250, 410, 640, 900]), nh: R.chance(0.04) ? 0 : R.pick([180, 520, 900]), auto: R.chance(0.3) });
    return {
        iw, ih, cw: R.chance(0.2) ? 0 : iw - R.pick([0, 15]), ch: R.chance(0.3) ? 0 : ih,
        small: R.chance(0.45), portrait: R.chance(0.5), noMatchMedia: R.chance(0.1),
        lobby: R.chance(0.3), manager: R.chance(0.8), debug: R.chance(0.08),
        dims: { left: dims(), right: dims() }, storage,
        storageThrows: R.pick(['none', 'none', 'none', 'none', 'get', 'set', 'both'] as const),
        hasCaptureLies: R.chance(0.15)
    };
}

const TARGETS: Target[] = ['header', 'header', 'header', 'name', 'close', 'grip', 'grip', 'grip', 'slop', 'body', 'container'];
const VIAS: Via[] = ['container', 'header', 'document'];
const DELTAS = [0, 3, 6, 7, -6, -7, 15, -25, 60, -120, 250, -400, 900];
const SLOP_OY = [-1, 0, 4, 7.9, 8, 8.1, 9, 30, -30];

function randomGesture(R: Rand, open: Side[], out: StepSpec[]) {
    const side = R.pick(open);
    const target = R.pick(TARGETS);
    const pressDt = R.pick([5, 100, 250, 399, 400, 401, 800]);
    const moves = R.pick([0, 0, 1, 2, 3, 5]);
    if (R.chance(0.6)) {
        const pointerId = R.pick([1, 1, 2]);
        out.push({ dt: pressDt, action: {
            kind: 'pdown', side, target,
            pointerType: R.pick(['mouse', 'mouse', 'mouse', 'pen', 'touch', undefined]),
            button: R.pick([0, 0, 0, 0, undefined, 1, 2]), pointerId, captureFail: R.chance(0.3),
            ox: R.pick([0, 0, 2, -3]), oy: target === 'slop' || target === 'body' ? R.pick(SLOP_OY) : R.pick([0, 1, -2])
        } });
        let dx = 0;
        let dy = 0;
        for (let i = 0; i < moves; i++) {
            dx += R.pick(DELTAS);
            dy += R.pick(DELTAS);
            out.push({ dt: R.pick([0, 16, 40]), action: { kind: 'pmove', via: R.pick(VIAS), pointerId: R.chance(0.85) ? pointerId : 3 - pointerId, dx, dy } });
        }
        out.push({ dt: R.pick([0, 30, 120]), action: { kind: R.chance(0.85) ? 'pup' : 'pcancel', via: R.pick(VIAS), pointerId: R.chance(0.85) ? pointerId : R.pick([3 - pointerId, undefined]) } });
        if (R.chance(0.15)) out.push({ dt: 10, action: { kind: 'pup', via: 'document', pointerId } });
    } else {
        const id = R.pick([5, 7]);
        const ids = R.pick([[id], [id], [id], [id, id + 1], []]);
        out.push({ dt: pressDt, action: {
            kind: 'tstart', side, target, ids, cancelable: R.chance(0.8),
            ox: R.pick([0, 0, 2, -3]), oy: target === 'slop' || target === 'body' ? R.pick(SLOP_OY) : R.pick([0, 1, -2])
        } });
        let dx = 0;
        let dy = 0;
        for (let i = 0; i < moves; i++) {
            dx += R.pick(DELTAS);
            dy += R.pick(DELTAS);
            const moveIds = R.pick([[id], [id], [id], [id + 1], [id + 1, id], []]);
            out.push({ dt: R.pick([0, 16, 40]), action: {
                kind: 'tmove', via: R.pick(VIAS), ids: moveIds, dx, dy, cancelable: R.chance(0.8),
                scroll: R.chance(0.3) ? [R.pick([0, 0, 12]), R.pick([0, 40, 300])] : null
            } });
        }
        if (R.chance(0.15)) out.push({ dt: 5, action: { kind: 'tend', via: R.pick(VIAS), ids: [id] } });
        out.push({ dt: R.pick([0, 30, 120]), action: { kind: R.chance(0.85) ? 'tend' : 'tcancel', via: R.pick(VIAS), ids: R.pick([[], [], [id + 1], null]) } });
    }
}

function randomScenario(seed: number): Scenario {
    const R = createRandom(seed * 7919 + 13);
    const config = randomConfig(R);
    const steps: StepSpec[] = [];
    const open = new Set<Side>();
    const openSide = (side: Side) => { steps.push({ dt: 0, action: { kind: 'open', side } }); open.add(side); };
    openSide(R.pick(['left', 'right'] as Side[]));
    if (R.chance(0.35)) openSide(open.has('left') ? 'right' : 'left');
    const n = R.int(5, 16);
    for (let i = 0; i < n; i++) {
        const roll = R.next();
        if (!open.size) { openSide(R.pick(['left', 'right'] as Side[])); continue; }
        if (roll < 0.6) randomGesture(R, [...open], steps);
        else if (roll < 0.68) {
            // a double press on one handle, made common: press-release twice, quickly
            const side = R.pick([...open]);
            const target = R.pick(['header', 'grip'] as Target[]);
            const touch = R.chance(0.4);
            for (let k = 0; k < 2; k++) {
                const dt = k === 0 ? 50 : R.pick([100, 399, 400, 401]);
                if (touch) {
                    steps.push({ dt, action: { kind: 'tstart', side, target, ids: [9], cancelable: true, ox: 0, oy: 0 } });
                    if (R.chance(0.3)) steps.push({ dt: 10, action: { kind: 'tmove', via: 'document', ids: [9], dx: R.pick([6, 7, -7]), dy: R.pick([0, 6]), scroll: null, cancelable: true } });
                    steps.push({ dt: 20, action: { kind: 'tend', via: 'document', ids: [] } });
                } else {
                    steps.push({ dt, action: { kind: 'pdown', side, target, pointerType: 'mouse', button: 0, pointerId: 1, captureFail: R.chance(0.2), ox: 0, oy: 0 } });
                    if (R.chance(0.3)) steps.push({ dt: 10, action: { kind: 'pmove', via: 'container', pointerId: 1, dx: R.pick([6, 7, -7]), dy: R.pick([0, 6, -6, 7]) } });
                    steps.push({ dt: 20, action: { kind: 'pup', via: 'container', pointerId: 1 } });
                }
            }
        } else if (roll < 0.74) {
            const patch: Partial<Config> = {};
            if (R.chance(0.5)) patch.small = !config.small;
            if (R.chance(0.5)) patch.portrait = R.chance(0.5);
            if (R.chance(0.5)) { patch.iw = R.pick([390, 800, 1280]); patch.cw = R.chance(0.2) ? 0 : patch.iw; }
            if (R.chance(0.4)) patch.ih = R.pick([0, 400, 900]);
            steps.push({ dt: 0, action: { kind: 'viewport', patch, fire: R.pick(['resize', 'orientationchange', null] as const) } });
        } else if (roll < 0.79) steps.push({ dt: 0, action: { kind: 'rerender' } });
        else if (roll < 0.82) steps.push({ dt: 0, action: { kind: 'phase', lobby: R.chance(0.5) } });
        else if (roll < 0.9) {
            const side = R.pick([...open]);
            steps.push({ dt: 0, action: { kind: 'close', side } });
            open.delete(side);
            if (R.chance(0.7)) openSide(R.chance(0.7) ? side : (side === 'left' ? 'right' : 'left'));
        } else if (roll < 0.95) steps.push({ dt: 5, action: { kind: 'dblclick', side: R.pick([...open]) } });
        else openSide(R.pick(['left', 'right'] as Side[]));
    }
    return { label: `seed ${seed}`, config, steps };
}

// ── Directed scenarios ─────────────────────────────────────────────────────────────────────────

const baseConfig = (patch: Partial<Config> = {}): Config => ({
    iw: 1280, ih: 900, cw: 1265, ch: 900, small: false, portrait: false, noMatchMedia: false, lobby: false, manager: true,
    debug: false, dims: { left: { nw: 640, nh: 520, auto: false }, right: { nw: 640, nh: 520, auto: false } }, storage: {},
    storageThrows: 'none', hasCaptureLies: false, ...patch
});
const pd = (side: Side, target: Target, extra: Partial<Extract<Action, { kind: 'pdown' }>> = {}, dt = 50): StepSpec =>
    ({ dt, action: { kind: 'pdown', side, target, pointerType: 'mouse', button: 0, pointerId: 1, captureFail: false, ox: 0, oy: 0, ...extra } });
const pm = (dx: number, dy: number, via: Via = 'container', pointerId = 1): StepSpec => ({ dt: 16, action: { kind: 'pmove', via, pointerId, dx, dy } });
const pu = (via: Via = 'container', pointerId: number | undefined = 1): StepSpec => ({ dt: 20, action: { kind: 'pup', via, pointerId } });
const ts = (side: Side, target: Target, oy = 0, ids = [4], dt = 50): StepSpec => ({ dt, action: { kind: 'tstart', side, target, ids, cancelable: true, ox: 0, oy } });
const tm = (dx: number, dy: number, scroll: [number, number] | null = null, ids = [4]): StepSpec => ({ dt: 16, action: { kind: 'tmove', via: 'document', ids, dx, dy, scroll, cancelable: true } });
const te = (ids: number[] | null = []): StepSpec => ({ dt: 20, action: { kind: 'tend', via: 'document', ids } });
const open = (side: Side): StepSpec => ({ dt: 0, action: { kind: 'open', side } });
const close = (side: Side): StepSpec => ({ dt: 0, action: { kind: 'close', side } });

const DIRECTED: Scenario[] = [
    { label: 'desktop drag, reopen restores the position per side', config: baseConfig(), steps: [
        open('left'), pd('left', 'header'), pm(120, 60), pm(-2000, -500), pm(300, 2000), pu(), close('left'), open('left'), open('right'), close('left'), open('left')] },
    { label: 'small screen: reopen does not restore', config: baseConfig({ small: true }), steps: [
        open('right'), pd('right', 'header'), pm(-100, 40), pu(), close('right'), open('right')] },
    { label: 'capture throws: document listeners, then released', config: baseConfig(), steps: [
        open('left'), pd('left', 'header', { captureFail: true }), pm(30, 30, 'document'), pm(40, 40, 'document', 2), pu('document', 2), pu('document')] },
    { label: 'grip resize left and right, storage per side', config: baseConfig({ storage: { [KEY]: '1.5' } }), steps: [
        open('left'), open('right'), pd('left', 'grip'), pm(200, 150), pm(5000, 5000), pm(-5000, -5000), pm(80, 40), pu(),
        pd('right', 'grip'), pm(-300, 100), pm(-3000, 0), pu(), pd('right', 'grip', {}, 500), pm(400, -200), pu()] },
    { label: 'double press resets (399 vs 400 ms, header and grip, moved)', config: baseConfig({ storage: { [KEY + '.left']: '2' } }), steps: [
        open('left'), pd('left', 'header'), pu(), pd('left', 'header', {}, 379), pu(),
        { dt: 0, action: { kind: 'open', side: 'right' } }, pd('left', 'grip'), pm(100, 100), pu(),
        pd('left', 'grip', {}, 500), pu(), pd('left', 'grip', {}, 380), pu(), pd('left', 'header', {}, 100), pu(), pd('left', 'grip', {}, 100), pu(),
        pd('left', 'grip', {}, 100), pm(100, 0), pu(), pd('left', 'grip', {}, 100), pm(7, 0), pu(), pd('left', 'grip', {}, 100), pu(),
        pd('left', 'grip', {}, 100), pm(6, -6), pu()] },
    { label: 'touch slop boundaries and scroll lock', config: baseConfig({ small: true, portrait: true, iw: 390, cw: 390, ih: 844, ch: 844 }), steps: [
        open('left'), ts('left', 'slop', 8), tm(10, 10, [0, 50]), tm(20, 20), te(), ts('left', 'slop', 8.5), tm(10, 10), te(),
        ts('left', 'slop', -27), te(), ts('left', 'body', 2), te(), ts('left', 'header', 0, [4, 5]), te(), ts('left', 'grip'), tm(-100, -100, [3, 3]), tm(50, 50, null, [5]), te([4]), te(null)] },
    { label: 'lobby small portrait budget, reset via dblclick', config: baseConfig({ small: true, portrait: true, lobby: true, iw: 390, cw: 0, ih: 844, ch: 0, storage: { [KEY + '.right']: '0.2' } }), steps: [
        open('right'), { dt: 0, action: { kind: 'dblclick', side: 'right' } }, pd('right', 'grip'), pm(-50, 50), pu(),
        { dt: 0, action: { kind: 'viewport', patch: { portrait: false, iw: 844, cw: 844, ih: 390, ch: 390 }, fire: 'orientationchange' } },
        { dt: 0, action: { kind: 'dblclick', side: 'right' } }] },
    { label: 'storage throws, odd values', config: baseConfig({ storageThrows: 'both', storage: { [KEY + '.left']: '2' } }), steps: [
        open('left'), pd('left', 'grip'), pm(100, 100), pu(), close('left'), open('left')] },
    { label: 'non-primary, touch pointers, nodrag', config: baseConfig(), steps: [
        open('left'), pd('left', 'header', { button: 2 }), pd('left', 'header', { pointerType: 'touch' }), pd('left', 'close'), pd('left', 'body'),
        pd('left', 'name', { button: undefined }), pm(10, 10), { dt: 5, action: { kind: 'pcancel', via: 'container', pointerId: 1 } }, pm(50, 50)] },
    { label: 'zero natural size: no resize, no fit', config: baseConfig({ small: true, dims: { left: { nw: 0, nh: 300, auto: true }, right: { nw: 300, nh: 0, auto: true } } }), steps: [
        open('left'), open('right'), pd('left', 'grip'), pm(50, 50), pu(), pd('right', 'grip'), pm(50, 50), pu(), pd('left', 'header'), pm(10, 10), pu()] },
    { label: 'oversized window pulled back, then shrunk and reset fully on screen', config: baseConfig({ iw: 800, cw: 800, dims: { left: { nw: 900, nh: 520, auto: false }, right: { nw: 640, nh: 520, auto: false } }, storage: { [KEY]: '0.5' } }), steps: [
        open('left'), pd('left', 'header'), pm(-500, 0), pu(), pd('left', 'grip'), pm(400, 300), pm(1500, 900), pu(),
        { dt: 0, action: { kind: 'viewport', patch: { iw: 500, cw: 500 }, fire: 'resize' } },
        pd('left', 'header', {}, 600), pm(-400, 0), pu(), pd('left', 'header', {}, 100), pu(), pd('left', 'header', {}, 100), pu(),
        open('right'), pd('right', 'grip'), pm(-200, 0), pu(), { dt: 0, action: { kind: 'viewport', patch: { iw: 300, cw: 300 }, fire: 'resize' } }] },
    { label: 'unmount mid-gesture cleans up', config: baseConfig(), steps: [
        open('left'), open('right'), pd('left', 'header', { captureFail: true }), pm(10, 10), ts('right', 'header'), close('left'), tm(5, 5), close('right')] }
];

// ── Tests ──────────────────────────────────────────────────────────────────────────────────────

function report(name: string, value: unknown) {
    if (process.env.SWDRAG_GUARDS) process.stdout.write(`GUARDS ${name} ${JSON.stringify(value)}\n`);
}

describe('ShipWindow drag / resize / screen fit (recorded)', () => {
    const allLogs: unknown[][][] = [];

    it('directed scenarios', async () => {
        const logs: unknown[][][] = [];
        for (const scenario of DIRECTED) logs.push(await runTs(scenario));
        await recordLogs('reactShipWindowDrag.directed', logs, 70_000);
        allLogs.push(...logs);
    });

    it(`${SEEDS} seeded gesture sequences`, async () => {
        const logs: unknown[][][] = [];
        for (let seed = 1; seed <= SEEDS; seed++) logs.push(await runTs(randomScenario(seed)));
        await recordLogs('reactShipWindowDrag', logs, 70_000);
        allLogs.push(...logs);
    });

    it('guards: the scenarios reach every branch', () => {
        const entries = allLogs.flat();
        const count = (pred: (e: Any[]) => boolean) => entries.filter((e) => pred(e as Any[])).length;
        const styles = entries.filter((e) => e[0] === 'state').flatMap((e) => (e[2] as Any[]).map((x) => String(x[1] ?? '')));
        const g = {
            pointerDragDoc: count((e) => e[0] === 'listen' && e[1] === 'add' && e[2] === 'document' && e[3] === 'pointermove'),
            pointerDragEl: count((e) => e[0] === 'listen' && e[1] === 'add' && String(e[2]).startsWith('win:') && e[3] === 'pointermove'),
            captureThrows: count((e) => e[0] === 'capture' && e[3] === 'throws'),
            captureRelease: count((e) => e[0] === 'capture' && e[1] === 'release'),
            touchDrags: count((e) => e[0] === 'listen' && e[1] === 'add' && e[3] === 'touchmove'),
            scrollTo: count((e) => e[0] === 'scrollTo'),
            preventedDown: count((e) => e[0] === 'dispatched' && (e[1] === 'pointerdown' || e[1] === 'touchstart') && e[2] === true),
            notPreventedDown: count((e) => e[0] === 'dispatched' && (e[1] === 'pointerdown' || e[1] === 'touchstart') && e[2] === false),
            preventedMove: count((e) => e[0] === 'dispatched' && e[1] === 'touchmove' && e[2] === true),
            storageSet: count((e) => e[0] === 'storage' && e[1] === 'set'),
            storageSetOne: count((e) => e[0] === 'storage' && e[1] === 'set' && e[3] === '1'),
            storageGetBare: count((e) => e[0] === 'storage' && e[1] === 'get' && e[2] === KEY),
            scaled: styles.filter((s) => s.includes('scale(')).length,
            originRight: styles.filter((s) => s.includes('transform-origin: right top')).length,
            originLeft: styles.filter((s) => s.includes('transform-origin: left top')).length,
            scaleMax: styles.filter((s) => s.includes('scale(3)')).length,
            scaleMin: styles.filter((s) => s.includes('scale(0.35)')).length,
            restoredOnOpen: entries.filter((e) => e[0] === 'state' && String(e[1]).endsWith(':open')
                && (e[2] as Any[]).some((x) => /left: -?\d/.test(String(x[1] ?? '')))).length,
            maxHeight: styles.filter((s) => s.includes('max-height')).length,
            rightAuto: styles.filter((s) => s.includes('right: auto')).length,
            negativeLeft: styles.filter((s) => /left: -/.test(s)).length,
            resizeListeners: count((e) => e[0] === 'listen' && e[2] === 'window' && e[3] === 'orientationchange'),
            // legacy oddity: a second pointerdown during a gesture re-targets the move/up listeners and leaks the first set
            leftoverOnElement: count((e) => e[0] === 'after unmount' && (e[1] as string[]).some((d) => d.startsWith('win:'))),
            leftoverOnDocOrWindow: count((e) => e[0] === 'after unmount' && (e[1] as string[]).some((d) => !d.startsWith('win:'))),
            errors: count((e) => e[0] === 'error'),
            console: count((e) => e[0] === 'console'),
            scenarios: allLogs.length
        };
        report('counts', g);
        expect(g.scenarios).toBe(DIRECTED.length + SEEDS);
        expect(g.pointerDragDoc).toBeGreaterThan(60);
        expect(g.pointerDragEl).toBeGreaterThan(200);
        expect(g.captureThrows).toBeGreaterThan(60);
        expect(g.captureRelease).toBeGreaterThan(150);
        expect(g.touchDrags).toBeGreaterThan(150);
        expect(g.scrollTo).toBeGreaterThan(30);
        expect(g.preventedDown).toBeGreaterThan(400);
        expect(g.notPreventedDown).toBeGreaterThan(400);
        expect(g.preventedMove).toBeGreaterThan(100);
        expect(g.storageSet).toBeGreaterThan(200);
        expect(g.storageSetOne).toBeGreaterThan(80);
        expect(g.storageGetBare).toBeGreaterThan(80);
        expect(g.scaled).toBeGreaterThan(2500);
        expect(g.originRight).toBeGreaterThan(1500);
        expect(g.originLeft).toBeGreaterThan(1500);
        expect(g.maxHeight).toBeGreaterThan(1500);
        expect(g.negativeLeft).toBeGreaterThan(1000);
        expect(g.resizeListeners).toBeGreaterThan(500);
        expect(g.scaleMax).toBeGreaterThan(100);
        expect(g.scaleMin).toBeGreaterThan(300);
        expect(g.restoredOnOpen).toBeGreaterThan(80);
        expect(g.errors).toBe(0);
        expect(g.console).toBeGreaterThan(0);
    });
});
