/**
 * Comparison harness for the React UI (.claude/skills/ts-port/SKILL.md, Phase 4).
 *
 * The legacy component (client/UI/reactJs/*.js, JSX compiled by the fv:jsx-in-js plugin) and its
 * TS port (client-ts/UI/reactJs/*.tsx) are each rendered with react-dom into jsdom, from the same
 * seeded fixture, and driven through the same steps (clicks, keys, input changes). The harness
 * compares OUTCOMES, never internal call logs, so the components can later be refactored freely:
 *
 * - the rendered DOM after the first render and after every step, with each styled-components
 *   class replaced by the CSS rules it stands for (class names are hashes that differ between the
 *   two builds; the rules they carry are what the player sees);
 * - the calls that LEAVE the component (`outgoing` picks them from the world's log: props
 *   callbacks, manager actions, AJAX, webglScene events), with their arguments summarised;
 * - errors React reports (render errors, errors thrown in event handlers).
 *
 * Queries a component makes to answer its own render (`shipManager.isDestroyed(...)`, `gamedata.turn`)
 * are fixture inputs, not outcomes: answer them with real data or a recorder `answers` map, and
 * leave them out of `outgoing`.
 *
 * The two worlds run one after the other, each with its own fixture and its own globals installed on
 * the jsdom window (legacy components read bare globals like `gamedata`), restored afterwards.
 */
import * as React from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { expect } from 'vitest';
import { createRecorder, summarise } from './recorder';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

(globalThis as Any).IS_REACT_ACT_ENVIRONMENT = true;

export type LogEntry = unknown[];

/** What a scenario's `setup` gets: this world's log and helpers that write to it. */
export interface WorldTools {
    log: LogEntry[];
    /** A recorder (see recorder.ts) that logs into this world's log; `answers` keyed by path. */
    recorder: (path: string, answers?: Record<string, unknown>) => Any;
    /** A function that logs `['call', path, summarised args]` and then runs `impl` (if any). */
    spy: <F extends (...args: Any[]) => Any>(path: string, impl?: F) => F;
}

export interface WorldSetup {
    /** The props the component is rendered with. */
    props: Record<string, unknown>;
    /** Globals installed on the window while this world runs (`gamedata`, `shipManager`...). */
    globals?: Record<string, unknown>;
}

export interface Step {
    label: string;
    run: (container: HTMLElement) => void;
}

export interface ComponentScenario {
    label: string;
    setup: (tools: WorldTools) => WorldSetup;
    steps?: Step[];
    /** Which log entries are calls that leave the component. Default: every entry. */
    outgoing?: (entry: LogEntry) => boolean;
    /** Re-render with these props after the steps (each world builds its own from its tools). */
    rerender?: (tools: WorldTools, first: WorldSetup) => Record<string, unknown>;
}

export interface ComponentRun {
    snapshots: Array<{ label: string; dom: unknown }>;
    calls: LogEntry[];
    errors: string[];
}

// ── Running one world ──────────────────────────────────────────────────────────────────────────

export function runComponent(Component: React.ComponentType<Any>, scenario: ComponentScenario): ComponentRun {
    const log: LogEntry[] = [];
    const makers = new Map<string, Any>();
    const tools: WorldTools = {
        log,
        recorder(path, answers = {}) {
            const make = createRecorder(log, answers);
            const recorder = make(path);
            makers.set(path, recorder);
            return recorder;
        },
        spy(path, impl) {
            return function (this: unknown, ...args: Any[]) {
                log.push(['call', path, summarise(args.map(eventSummary))]);
                return impl ? impl.apply(this, args) : undefined;
            } as Any;
        }
    };
    const setup = scenario.setup(tools);
    const errors: string[] = [];
    const snapshots: ComponentRun['snapshots'] = [];

    const container = document.createElement('div');
    document.body.appendChild(container);
    const onWindowError = (event: ErrorEvent) => {
        errors.push(errorText(event.error ?? event.message));
        event.preventDefault();
    };

    withGlobals(setup.globals ?? {}, () => {
        window.addEventListener('error', onWindowError);
        let root: Root | undefined;
        try {
            root = createRoot(container, {
                onUncaughtError: (error) => errors.push(errorText(error)),
                onCaughtError: (error) => errors.push(errorText(error)),
                onRecoverableError: (error) => errors.push(errorText(error))
            });
            const mounted = root;
            act(() => mounted.render(React.createElement(Component, setup.props)));
            snapshots.push({ label: 'render', dom: snapshotDom(container) });
            for (const step of scenario.steps ?? []) {
                try {
                    act(() => step.run(container));
                } catch (error) {
                    errors.push(`${step.label}: ${errorText(error)}`);
                }
                snapshots.push({ label: step.label, dom: snapshotDom(container) });
            }
            if (scenario.rerender) {
                const props = scenario.rerender(tools, setup);
                act(() => mounted.render(React.createElement(Component, props)));
                snapshots.push({ label: 'rerender', dom: snapshotDom(container) });
            }
        } finally {
            if (root) {
                const mounted = root;
                act(() => mounted.unmount());
            }
            window.removeEventListener('error', onWindowError);
            container.remove();
        }
    });

    const outgoing = scenario.outgoing ?? (() => true);
    return { snapshots, calls: log.filter(outgoing), errors };
}

/** Render both, require the same DOM snapshots, outgoing calls and errors. Returns the legacy run. */
export function expectSameComponent(
    legacy: React.ComponentType<Any>,
    ts: React.ComponentType<Any>,
    scenario: ComponentScenario
): ComponentRun {
    const expected = runComponent(legacy, scenario);
    const actual = runComponent(ts, scenario);
    expect(actual.errors, `${scenario.label}: errors`).toEqual(expected.errors);
    expect(actual.calls, `${scenario.label}: outgoing calls`).toEqual(expected.calls);
    expect(actual.snapshots.map((s) => s.label)).toEqual(expected.snapshots.map((s) => s.label));
    expected.snapshots.forEach((snapshot, i) => {
        expect(actual.snapshots[i]?.dom, `${scenario.label}: DOM after ${snapshot.label}`).toEqual(snapshot.dom);
    });
    return expected;
}

/**
 * React's synthetic events as `<click on div#id>`: their full content (timestamps, the native
 * event) is not an outcome, and the timestamps differ between the worlds.
 */
export function eventSummary(value: unknown): unknown {
    const event = value as { nativeEvent?: unknown; type?: string; target?: Element | null };
    if (!event || typeof event !== 'object' || !('nativeEvent' in event)) return value;
    const target = event.target;
    const name = target && target.nodeName ? String(target.nodeName).toLowerCase() + (target.id ? '#' + target.id : '') : '?';
    return `<${event.type} on ${name}>`;
}

function errorText(error: unknown): string {
    const e = error as { name?: string; message?: string };
    if (e && typeof e === 'object' && 'message' in e) {
        return `${e.name}: ${String(e.message).replace(/__vite_ssr_import_\d+__\./g, '')}`;
    }
    return String(error);
}

/** Install globals on the window for the duration of `fn`, then restore what was there. */
export function withGlobals(globals: Record<string, unknown>, fn: () => void): void {
    const target = globalThis as Any;
    const saved = Object.keys(globals).map((key) => [key, Object.getOwnPropertyDescriptor(target, key)] as const);
    for (const [key, value] of Object.entries(globals)) {
        Object.defineProperty(target, key, { value, writable: true, configurable: true, enumerable: true });
    }
    try {
        fn();
    } finally {
        for (const [key, descriptor] of saved) {
            if (descriptor) Object.defineProperty(target, key, descriptor);
            else delete target[key];
        }
    }
}

// ── Interactions (run inside act by the harness) ──────────────────────────────────────────────

export function find(container: HTMLElement, selector: string, index = 0): HTMLElement {
    const all = container.querySelectorAll<HTMLElement>(selector);
    const element = all[index];
    if (!element) throw new Error(`no element ${selector} [${index}] (found ${all.length})`);
    return element;
}

export function click(element: Element): void {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
}

export function keyDown(element: Element, init: KeyboardEventInit & { keyCode?: number }): void {
    element.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
}

/** Type into a controlled input: React listens for 'input' and reads the value through its setter. */
export function changeValue(element: HTMLInputElement, value: string): void {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    setter?.call(element, value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
}

// ── DOM snapshots ─────────────────────────────────────────────────────────────────────────────

interface CssRule { media: string; selector: string; body: string }

/** Flat rules from styled-components' style text (`.a{..}.a:hover{..}@media (..){.a{..}}`). */
function parseCss(text: string, media = '', out: CssRule[] = []): CssRule[] {
    const source = text.replace(/\/\*[\s\S]*?\*\//g, '');
    let i = 0;
    while (i < source.length) {
        const open = source.indexOf('{', i);
        if (open < 0) break;
        const selector = source.slice(i, open).trim();
        let depth = 1;
        let j = open + 1;
        while (j < source.length && depth > 0) {
            if (source[j] === '{') depth++;
            else if (source[j] === '}') depth--;
            j++;
        }
        const body = source.slice(open + 1, j - 1);
        if (selector.startsWith('@')) parseCss(body, (media ? media + ' ' : '') + selector, out);
        else out.push({ media, selector, body: body.trim() });
        i = j;
    }
    return out;
}

function currentRules(): CssRule[] {
    const text = Array.from(document.querySelectorAll('style')).map((s) => s.textContent ?? '').join('\n');
    return parseCss(text);
}

/**
 * A class attribute with each styled-components class replaced by its rules (selector with the
 * class as `&`, other generated names as `.?`, component ids as `.sc-?`). `sc-` component ids
 * alone carry no style and are dropped; ordinary class names stay as they are.
 */
function canonicalClass(value: string, rules: CssRule[], generated: Set<string>): string[] {
    const out: string[] = [];
    for (const token of value.split(/\s+/).filter(Boolean)) {
        if (token.startsWith('sc-')) continue;
        if (!generated.has(token)) {
            out.push(token);
            continue;
        }
        const own = new RegExp(`\\.${token}(?![\\w-])`);
        const ownAll = new RegExp(own.source, 'g');
        for (const rule of rules.filter((r) => own.test(r.selector))) {
            const selector = rule.selector
                .replace(ownAll, '&')
                .replace(/\.sc-[\w-]+/g, '.sc-?')
                .replace(/\.([A-Za-z][\w-]*)/g, (m, name: string) => (generated.has(name) ? '.?' : m));
            out.push(`${rule.media ? rule.media + ' ' : ''}${selector}{${rule.body}}`);
        }
    }
    return out;
}

/**
 * The container's DOM as plain data: tag, attributes (class canonicalised, see above), the live
 * `value` / `checked` of form fields (React sets the property, not the attribute), children.
 */
export function snapshotDom(container: HTMLElement): unknown {
    const rules = currentRules();
    const generated = new Set<string>();
    for (const rule of rules) {
        for (const match of rule.selector.matchAll(/\.([A-Za-z][\w-]*)/g)) {
            if (match[1] && !match[1].startsWith('sc-')) generated.add(match[1]);
        }
    }
    const walk = (node: Node): unknown => {
        if (node.nodeType === Node.TEXT_NODE) return node.textContent;
        if (node.nodeType !== Node.ELEMENT_NODE) return undefined;
        const element = node as Element;
        const attrs: Record<string, unknown> = {};
        for (const name of element.getAttributeNames().sort()) {
            const value = element.getAttribute(name) ?? '';
            attrs[name] = name === 'class' ? canonicalClass(value, rules, generated) : value;
        }
        const out: Record<string, unknown> = { tag: element.tagName.toLowerCase(), attrs };
        if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) {
            out.value = element.value;
            if (element instanceof HTMLInputElement) out.checked = element.checked;
        }
        const children = Array.from(element.childNodes).map(walk).filter((child) => child !== undefined);
        if (children.length) out.children = children;
        return out;
    };
    return Array.from(container.childNodes).map(walk).filter((child) => child !== undefined);
}

/** Every text node in a snapshot, in order: a cheap guard that a scenario rendered something. */
export function snapshotText(dom: unknown): string {
    const parts: string[] = [];
    const walk = (node: unknown) => {
        if (typeof node === 'string') parts.push(node);
        else if (Array.isArray(node)) node.forEach(walk);
        else if (node && typeof node === 'object' && 'children' in node) walk((node as { children: unknown }).children);
    };
    walk(dom);
    return parts.join('');
}
