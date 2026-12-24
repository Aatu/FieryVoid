/**
 * Shared loader & lightweight DOM/jQuery/Canvas test harness for loading
 * source/public/client/zipCsv.js, campaigns.js, and campaignPlay.js in
 * Vitest (jsdom) without modifying production scripts.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

export interface AjaxCall {
    url: string;
    method: string;
    data: unknown;
    contentType?: string;
}

export interface FakeDeferred {
    done(cb: (data: unknown) => void): FakeDeferred;
    fail(cb: (xhr: unknown) => void): FakeDeferred;
    always(cb: () => void): FakeDeferred;
}

export class FakeElement {
    tagName: string;
    id = '';
    classes = new Set<string>();
    attrs = new Map<string, string>();
    props = new Map<string, unknown>();
    children: FakeElement[] = [];
    parent: FakeElement | null = null;
    listeners = new Map<string, Array<(e?: unknown) => void>>();
    textContent = '';
    innerHTML = '';
    value = '';
    width = 600;
    height = 400;
    clientWidth = 600;
    clientHeight = 400;
    offsetWidth = 600;
    offsetHeight = 400;
    style: Record<string, string> = {};
    dataset: Record<string, string> = {};

    get classList(): { add: (c: string) => void; remove: (c: string) => void; toggle: (c: string, f?: boolean) => void; contains: (c: string) => boolean } {
        return {
            add: (c: string) => { this.classes.add(c); },
            remove: (c: string) => { this.classes.delete(c); },
            toggle: (c: string, f?: boolean) => {
                if (f === true) this.classes.add(c);
                else if (f === false) this.classes.delete(c);
                else if (this.classes.has(c)) this.classes.delete(c);
                else this.classes.add(c);
            },
            contains: (c: string) => this.classes.has(c),
        };
    }

    constructor(tag = 'div') {
        this.tagName = tag.toLowerCase();
    }

    appendChild(child: FakeElement): FakeElement {
        child.parent = this;
        this.children.push(child);
        return child;
    }

    removeChild(child: FakeElement): FakeElement {
        this.children = this.children.filter(c => c !== child);
        child.parent = null;
        return child;
    }

    remove(): void {
        if (this.parent) this.parent.removeChild(this);
    }

    click(): void {
        for (const fn of this.listeners.get('click') ?? []) fn({ target: this, preventDefault() {}, stopPropagation() {} });
    }

    getContext(): Record<string, unknown> {
        const noop = (): void => {};
        const grad = { addColorStop: noop };
        return {
            save: noop,
            restore: noop,
            translate: noop,
            scale: noop,
            rotate: noop,
            setTransform: noop,
            resetTransform: noop,
            transform: noop,
            beginPath: noop,
            closePath: noop,
            moveTo: noop,
            lineTo: noop,
            quadraticCurveTo: noop,
            bezierCurveTo: noop,
            arcTo: noop,
            arc: noop,
            ellipse: noop,
            rect: noop,
            roundRect: noop,
            clip: noop,
            fill: noop,
            stroke: noop,
            fillRect: noop,
            strokeRect: noop,
            clearRect: noop,
            fillText: noop,
            strokeText: noop,
            setLineDash: noop,
            drawImage: noop,
            measureText: (s: string) => ({ width: String(s).length * 6 }),
            createRadialGradient: () => grad,
            createLinearGradient: () => grad,
            fillStyle: '',
            strokeStyle: '',
            lineWidth: 1,
            lineJoin: 'miter',
            lineCap: 'butt',
            font: '12px sans-serif',
            textAlign: 'left',
            textBaseline: 'alphabetic',
            globalAlpha: 1,
            shadowColor: '',
            shadowBlur: 0,
        };
    }

    getBoundingClientRect(): { left: number; top: number; width: number; height: number } {
        return { left: 0, top: 0, width: this.width, height: this.height };
    }

    querySelector(sel: string): FakeElement | null {
        const walk = (node: FakeElement): FakeElement | null => {
            for (const c of node.children) {
                if (c.matchesSelector(sel)) return c;
                const found = walk(c);
                if (found) return found;
            }
            return null;
        };
        return walk(this);
    }

    querySelectorAll(sel: string): FakeElement[] {
        const out: FakeElement[] = [];
        const walk = (node: FakeElement): void => {
            for (const c of node.children) {
                if (c.matchesSelector(sel)) out.push(c);
                walk(c);
            }
        };
        walk(this);
        return out;
    }

    addEventListener(evt: string, fn: (e?: unknown) => void): void {
        const arr = this.listeners.get(evt) ?? [];
        arr.push(fn);
        this.listeners.set(evt, arr);
    }

    matchesSelector(sel: string): boolean {
        const s = sel.trim();
        if (s.includes(',')) {
            return s.split(',').some(part => this.matchesSelector(part));
        }
        if (s.startsWith('#')) return this.id === s.slice(1);
        if (s.startsWith('.')) {
            const parts = s.split(':');
            const cls = parts[0]!.slice(1);
            if (!this.classes.has(cls)) return false;
            if (parts[1] === 'checked') return Boolean(this.props.get('checked'));
            return true;
        }
        if (s.startsWith('[') && s.endsWith(']')) {
            const attrName = s.slice(1, -1).split('=')[0]!.trim();
            return this.attrs.has(attrName);
        }
        return this.tagName === s.toLowerCase();
    }
}

export class FakeJQueryCollection {
    els: FakeElement[];
    [index: number]: FakeElement | undefined;

    constructor(els: FakeElement[]) {
        this.els = els;
        els.forEach((el, i) => {
            this[i] = el;
        });
    }

    get length(): number {
        return this.els.length;
    }

    text(val?: unknown): unknown {
        if (val === undefined) return this.els[0]?.textContent ?? '';
        const s = String(val);
        for (const el of this.els) {
            el.textContent = s;
            el.innerHTML = s;
        }
        return this;
    }

    html(val?: unknown): unknown {
        if (val === undefined) return this.els[0]?.innerHTML ?? '';
        const s = String(val);
        for (const el of this.els) {
            el.innerHTML = s;
            el.textContent = s.replace(/<[^>]+>/g, '');
        }
        return this;
    }

    val(v?: unknown): unknown {
        if (v === undefined) return this.els[0]?.value ?? '';
        const s = String(v);
        for (const el of this.els) {
            el.value = s;
        }
        return this;
    }

    attr(name: string, val?: unknown): unknown {
        if (val === undefined) return this.els[0]?.attrs.get(name);
        for (const el of this.els) {
            if (val === false || val === null) {
                el.attrs.delete(name);
            } else {
                el.attrs.set(name, val === true ? '' : String(val));
            }
        }
        return this;
    }

    removeAttr(name: string): this {
        for (const el of this.els) el.attrs.delete(name);
        return this;
    }

    prop(name: string, val?: unknown): unknown {
        if (val === undefined) return this.els[0]?.props.get(name);
        for (const el of this.els) el.props.set(name, val);
        return this;
    }

    is(sel: string): boolean {
        if (sel === ':checked') return Boolean(this.els[0]?.props.get('checked'));
        if (sel === '[hidden]') return Boolean(this.els[0]?.attrs.has('hidden'));
        return Boolean(this.els[0]?.matchesSelector(sel));
    }

    toggleClass(cls: string, force?: boolean): this {
        for (const el of this.els) {
            const add = force !== undefined ? Boolean(force) : !el.classes.has(cls);
            if (add) el.classes.add(cls);
            else el.classes.delete(cls);
        }
        return this;
    }

    addClass(cls: string): this {
        return this.toggleClass(cls, true);
    }

    removeClass(cls: string): this {
        return this.toggleClass(cls, false);
    }

    empty(): this {
        for (const el of this.els) {
            el.children = [];
            el.innerHTML = '';
            el.textContent = '';
        }
        return this;
    }

    append(...items: unknown[]): this {
        for (const el of this.els) {
            for (const item of items) {
                if (item instanceof FakeJQueryCollection) {
                    for (const c of item.els) el.appendChild(c);
                } else if (item instanceof FakeElement) {
                    el.appendChild(item);
                } else if (typeof item === 'string') {
                    const node = parseSnippet(item);
                    el.appendChild(node);
                    el.innerHTML += item;
                }
            }
        }
        return this;
    }

    appendTo(target: FakeJQueryCollection | FakeElement): this {
        if (target instanceof FakeJQueryCollection) {
            target.append(this);
        } else if (target instanceof FakeElement) {
            for (const c of this.els) target.appendChild(c);
        }
        return this;
    }

    prepend(...items: unknown[]): this {
        return this.append(...items);
    }

    on(evt: string, ...args: unknown[]): this {
        const fn = args[args.length - 1];
        const selector = args.length >= 2 && typeof args[0] === 'string' ? args[0] : null;
        if (typeof fn === 'function') {
            for (const el of this.els) {
                const key = selector ? `${evt}::${selector}` : evt;
                el.addEventListener(key, fn as (e?: unknown) => void);
            }
        }
        return this;
    }

    off(): this {
        return this;
    }

    trigger(evt: string, eventObj?: unknown): this {
        for (const el of this.els) {
            const handlers = el.listeners.get(evt) ?? [];
            for (const h of handlers) {
                h.call(el, eventObj ?? { target: el, preventDefault() {}, stopPropagation() {} });
            }
        }
        return this;
    }

    each(cb: (this: FakeElement, index: number, el: FakeElement) => void): this {
        this.els.forEach((el, idx) => cb.call(el, idx, el));
        return this;
    }

    map<R>(cb: (this: FakeElement, index: number, el: FakeElement) => R): { get(): R[]; length: number } {
        const res = this.els.map((el, idx) => cb.call(el, idx, el));
        return { get: () => res, length: res.length };
    }

    find(sel: string): FakeJQueryCollection {
        const out: FakeElement[] = [];
        const walk = (node: FakeElement): void => {
            for (const c of node.children) {
                if (c.matchesSelector(sel)) out.push(c);
                walk(c);
            }
        };
        for (const el of this.els) walk(el);
        return new FakeJQueryCollection(out);
    }

    siblings(sel?: string): FakeJQueryCollection {
        const out: FakeElement[] = [];
        for (const el of this.els) {
            if (!el.parent) continue;
            for (const c of el.parent.children) {
                if (c !== el && (!sel || c.matchesSelector(sel))) out.push(c);
            }
        }
        return new FakeJQueryCollection(out);
    }

    closest(sel: string): FakeJQueryCollection {
        let cur: FakeElement | null = this.els[0] ?? null;
        while (cur) {
            if (cur.matchesSelector(sel)) return new FakeJQueryCollection([cur]);
            cur = cur.parent;
        }
        return new FakeJQueryCollection([]);
    }

    css(): this {
        return this;
    }

    width(): number {
        return this.els[0]?.width ?? 200;
    }

    height(): number {
        return this.els[0]?.height ?? 120;
    }

    outerWidth(): number {
        return this.width();
    }

    outerHeight(): number {
        return this.height();
    }

    show(): this {
        for (const el of this.els) el.attrs.delete('hidden');
        return this;
    }

    hide(): this {
        for (const el of this.els) el.attrs.set('hidden', '');
        return this;
    }

    toggle(force?: boolean): this {
        if (force === true) return this.show();
        if (force === false) return this.hide();
        for (const el of this.els) {
            if (el.attrs.has('hidden')) el.attrs.delete('hidden');
            else el.attrs.set('hidden', '');
        }
        return this;
    }

    parent(): FakeJQueryCollection {
        const out = this.els.map(e => e.parent).filter((p): p is FakeElement => p !== null);
        return new FakeJQueryCollection(out);
    }

    children(sel?: string): FakeJQueryCollection {
        const out: FakeElement[] = [];
        for (const el of this.els) {
            for (const c of el.children) {
                if (!sel || c.matchesSelector(sel)) out.push(c);
            }
        }
        return new FakeJQueryCollection(out);
    }

    first(): FakeJQueryCollection {
        return new FakeJQueryCollection(this.els[0] ? [this.els[0]] : []);
    }

    last(): FakeJQueryCollection {
        return new FakeJQueryCollection(this.els.length ? [this.els[this.els.length - 1]!] : []);
    }

    eq(i: number): FakeJQueryCollection {
        const el = this.els[i];
        return new FakeJQueryCollection(el ? [el] : []);
    }

    data(k: string, v?: unknown): unknown {
        if (v === undefined) return this.els[0]?.attrs.get(`data-${k}`);
        for (const el of this.els) el.attrs.set(`data-${k}`, String(v));
        return this;
    }

    remove(): this {
        for (const el of this.els) {
            if (el.parent) {
                el.parent.children = el.parent.children.filter(c => c !== el);
                el.parent = null;
            }
        }
        return this;
    }

    focus(): this {
        return this;
    }

    select(): this {
        return this;
    }

    get(i?: number): FakeElement | FakeElement[] | undefined {
        return i === undefined ? this.els : this.els[i];
    }

    [Symbol.iterator](): Iterator<FakeElement> {
        return this.els[Symbol.iterator]();
    }
}

function parseSnippet(html: string): FakeElement {
    const trimmed = html.trim();
    const tagMatch = /^<(\w+)/.exec(trimmed);
    const el = new FakeElement(tagMatch ? tagMatch[1]! : 'div');
    const classMatch = /class="([^"]+)"/.exec(trimmed);
    if (classMatch) {
        for (const c of classMatch[1]!.split(/\s+/)) {
            if (c) el.classes.add(c);
        }
    }
    const idMatch = /id="([^"]+)"/.exec(trimmed);
    if (idMatch) el.id = idMatch[1]!;
    el.innerHTML = trimmed;
    el.textContent = trimmed.replace(/<[^>]+>/g, '');
    return el;
}

export interface CampaignEnv {
    elements: Map<string, FakeElement>;
    extraElements: FakeElement[];
    ajaxCalls: AjaxCall[];
    ajaxResponses: Map<string, { ok: boolean; payload: unknown }>;
    readyCallbacks: Array<() => void>;
    winListeners: Map<string, Array<(e?: unknown) => void>>;
    confirmResult: boolean;
    $: ((sel: unknown) => FakeJQueryCollection) & {
        ajax: (opts: Record<string, unknown>) => FakeDeferred;
        getJSON: (url: string, data?: unknown) => FakeDeferred;
    };
    getEl(id: string): FakeElement;
    registerElement(el: FakeElement): FakeElement;
    emitWindow(evt: string, eventObj?: unknown): void;
}

export function createCampaignEnv(bodyDataset: Record<string, string> = {}): CampaignEnv {
    const elements = new Map<string, FakeElement>();
    const extraElements: FakeElement[] = [];
    const ajaxCalls: AjaxCall[] = [];
    const ajaxResponses = new Map<string, { ok: boolean; payload: unknown }>();
    const readyCallbacks: Array<() => void> = [];
    const winListeners = new Map<string, Array<(e?: unknown) => void>>();

    const getEl = (id: string): FakeElement => {
        let el = elements.get(id);
        if (!el) {
            el = new FakeElement(id.toLowerCase().includes('canvas') ? 'canvas' : 'div');
            el.id = id;
            elements.set(id, el);
        }
        return el;
    };

    const registerElement = (el: FakeElement): FakeElement => {
        if (el.id) elements.set(el.id, el);
        extraElements.push(el);
        return el;
    };

    const makeDeferred = (key: string): FakeDeferred => {
        const res = ajaxResponses.get(key) ?? ajaxResponses.get('*');
        const def: FakeDeferred = {
            done(cb) {
                if (res && res.ok) cb(res.payload);
                return def;
            },
            fail(cb) {
                if (res && !res.ok) cb(res.payload);
                return def;
            },
            always(cb) {
                cb();
                return def;
            },
        };
        return def;
    };

    const jq = ((sel: unknown): FakeJQueryCollection => {
        if (typeof sel === 'function') {
            readyCallbacks.push(sel as () => void);
            return new FakeJQueryCollection([]);
        }
        if (sel instanceof FakeJQueryCollection) return sel;
        if (sel instanceof FakeElement) return new FakeJQueryCollection([sel]);
        if (sel && typeof sel === 'object' && 'getElementById' in sel) {
            return new FakeJQueryCollection([getEl('__document__')]);
        }
        if (typeof sel !== 'string') return new FakeJQueryCollection([]);

        const s = sel.trim();
        if (s.startsWith('<')) {
            return new FakeJQueryCollection([parseSnippet(s)]);
        }
        if (s.startsWith('#') && !s.includes(' ')) {
            return new FakeJQueryCollection([getEl(s.slice(1))]);
        }
        const matched: FakeElement[] = [];
        for (const el of [...elements.values(), ...extraElements]) {
            if (el.matchesSelector(s)) matched.push(el);
        }
        return new FakeJQueryCollection(matched);
    }) as CampaignEnv['$'];

    jq.ajax = (opts: Record<string, unknown>): FakeDeferred => {
        const url = String(opts['url'] ?? '');
        const method = String(opts['method'] ?? opts['type'] ?? 'GET').toUpperCase();
        let data = opts['data'];
        if (typeof data === 'string') {
            try {
                data = JSON.parse(data);
            } catch {
                // keep raw string
            }
        }
        ajaxCalls.push({ url, method, data, contentType: opts['contentType'] as string | undefined });
        const action = (data && typeof data === 'object' && 'action' in data)
            ? String((data as Record<string, unknown>)['action'])
            : '';
        return makeDeferred(action ? `${url}:${action}` : url);
    };

    jq.getJSON = (url: string, data?: unknown): FakeDeferred => {
        ajaxCalls.push({ url, method: 'GET', data });
        const action = (data && typeof data === 'object' && 'action' in data)
            ? String((data as Record<string, unknown>)['action'])
            : '';
        return makeDeferred(action ? `${url}:${action}` : url);
    };

    const env: CampaignEnv = {
        elements,
        extraElements,
        ajaxCalls,
        ajaxResponses,
        readyCallbacks,
        winListeners,
        confirmResult: true,
        $: jq,
        getEl,
        registerElement,
        emitWindow(evt: string, eventObj?: unknown) {
            for (const fn of winListeners.get(evt) ?? []) fn(eventObj);
        },
    };

    // Attach body dataset on a synthetic body element
    const body = getEl('__body__');
    body.dataset = { ...bodyDataset };

    return env;
}

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export function loadZipCsv(): {
    toCsv: (headers: string[], rows: Array<Record<string, unknown>>) => string;
    parseCsv: (text: string) => Array<Record<string, string>>;
    buildZipBlob: (files: Array<{ name: string; content: string | Uint8Array }>) => Blob;
    readZipFile: (buf: ArrayBuffer) => Promise<Record<string, string>>;
} {
    const filePath = path.join(REPO_ROOT, 'source/public/client/zipCsv.js');
    const code = fs.readFileSync(filePath, 'utf8');
    const win: Record<string, unknown> = {};
    const ctx = vm.createContext({
        window: win,
        TextEncoder,
        TextDecoder,
        Uint8Array,
        Uint32Array,
        ArrayBuffer,
        DataView,
        Blob,
        Response,
        DecompressionStream: globalThis.DecompressionStream,
    });
    vm.runInContext(code, ctx, { filename: 'zipCsv.js' });
    return win['CampaignZip'] as ReturnType<typeof loadZipCsv>;
}

export function loadCampaignScript<T extends Record<string, unknown>>(
    relScriptPath: string,
    exportNames: string[],
    bodyDataset: Record<string, string> = {},
    runReady = false
): { exports: T; env: CampaignEnv } {
    const filePath = path.join(REPO_ROOT, relScriptPath);
    const raw = fs.readFileSync(filePath, 'utf8');
    const marker = '})(jQuery);';
    const idx = raw.lastIndexOf(marker);
    if (idx < 0) {
        throw new Error(`Could not locate IIFE closing marker in ${relScriptPath}`);
    }

    const exportSnippet = `\n  globalThis.__fvTestExports = { ${exportNames.join(', ')} };\n`;
    const instrumented = raw.slice(0, idx) + exportSnippet + raw.slice(idx);

    const env = createCampaignEnv(bodyDataset);
    const body = env.getEl('__body__');

    const doc = {
        body,
        getElementById: (id: string) => env.getEl(id),
        querySelector: (sel: string) => env.$(sel).els[0] ?? null,
        querySelectorAll: (sel: string) => env.$(sel).els,
        createElement: (tag: string) => new FakeElement(tag),
        addEventListener: (evt: string, fn: (e?: unknown) => void) => {
            const arr = env.winListeners.get(evt) ?? [];
            arr.push(fn);
            env.winListeners.set(evt, arr);
        },
    };

    const win: Record<string, unknown> = {
        innerWidth: 1280,
        innerHeight: 720,
        devicePixelRatio: 1,
        location: { href: '' },
        confirm: () => env.confirmResult,
        prompt: () => 'Renamed Fleet',
        alert: () => {},
        addEventListener: (evt: string, fn: (e?: unknown) => void) => {
            const arr = env.winListeners.get(evt) ?? [];
            arr.push(fn);
            env.winListeners.set(evt, arr);
        },
        requestAnimationFrame: (cb: () => void) => { cb(); return 1; },
        cancelAnimationFrame: () => {},
        CampaignZip: loadZipCsv(),
    };

    const ctx = vm.createContext({
        window: win,
        document: doc,
        jQuery: env.$,
        $: env.$,
        console,
        alert: () => {},
        confirm: () => env.confirmResult,
        prompt: () => 'Renamed Fleet',
        setTimeout,
        clearTimeout,
        setInterval,
        clearInterval,
        requestAnimationFrame: (cb: () => void) => { cb(); return 1; },
        cancelAnimationFrame: () => {},
        Math,
        Date,
        JSON,
        Number,
        String,
        Boolean,
        Array,
        Object,
        Map,
        Set,
        RegExp,
        Error,
        parseInt,
        parseFloat,
        isNaN,
        Infinity,
        encodeURIComponent,
        decodeURIComponent,
        URL: {
            createObjectURL: () => 'blob:mock-url',
            revokeObjectURL: () => {},
        },
        Blob,
        TextEncoder,
        TextDecoder,
    });

    // Preload extracted companion modules for modularized campaignPlay.js / campaigns.js
    const companionModules: Record<string, string[]> = {
        'source/public/client/campaignPlay.js': [
            'source/public/client/campaignPlay/utils.js',
            'source/public/client/campaignPlay/icons.js',
            'source/public/client/campaignPlay/celestial.js',
        ],
        'source/public/client/campaigns.js': [
            'source/public/client/campaigns/mapGenerator.js',
            'source/public/client/campaigns/economyModeler.js',
        ],
    };
    const normRel = relScriptPath.replace(/\\/g, '/');
    for (const depRel of companionModules[normRel] ?? []) {
        const depAbs = path.resolve(REPO_ROOT, depRel);
        if (fs.existsSync(depAbs)) {
            vm.runInContext(fs.readFileSync(depAbs, 'utf8'), ctx, { filename: path.basename(depRel) });
        }
    }

    vm.runInContext(instrumented, ctx, { filename: path.basename(relScriptPath) });

    if (runReady) {
        for (const fn of env.readyCallbacks) {
            fn();
        }
    }

    const exportsObj = (ctx['__fvTestExports'] ?? {}) as T;
    return { exports: exportsObj, env };
}
