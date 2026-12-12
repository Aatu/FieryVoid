/**
 * React UI, system menus D (Phase 4): ShieldGeneratorList and StructureSelfRepairList,
 * (.tsx) against recorded runs (data/recorded/reactSystemMenusD.*.json, recorded while still compared
 * with the legacy .js, so they hold what legacy did), through the component
 * harness (support/reactHarness.ts).
 *
 * The systems are the REAL classes (the ported model core + baseSystems.js + defensive.js, loaded once):
 * ThirdspaceShield / ThoughtShield, ThirdspaceShieldGenerator / ThoughtShieldGenerator and StructureSelfRepair /
 * CoopStructureSelfRepair. Each run builds its own ship from the seed. shipManager (power, health queries)
 * and webglScene are seeded stand-ins.
 *
 * Recorded: the rendered DOM after every step, the calls that leave the menu (the systems' do* / setRepairOrder,
 * logged from the prototypes; webglScene.customEvent / requestRender; the ship icon's showWeaponArc / hideWeaponArcs;
 * shipManager.power.clickPlus / clickMinus; requestAnimationFrame / cancelAnimationFrame; window pointer listeners
 * added / removed; whether a dispatched event's default was prevented), the state of every system after every step,
 * and the errors React reports.
 *
 * jsdom has no layout: offsetTop / offsetHeight / offsetWidth / clientHeight / scrollHeight / scrollTop and
 * getBoundingClientRect are stubbed from the DOM (rows 20px high, the list at y=100, 100px tall), so the drag's drop index and auto-scroll paths are reachable. requestAnimationFrame queues into the run
 * and runs only on a 'frame' step.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as React from 'react';
import TsShields from '../../source/public/client-ts/UI/reactJs/system/ShieldGeneratorList';
import TsRepair from '../../source/public/client-ts/UI/reactJs/system/StructureSelfRepairList';
import { MODEL_FILES, digest } from './support/classFiles';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createRandom } from './support/random';
import { expectRecordedForAll } from './support/recorded';
import {
    changeValue, click, runComponent, snapshotText,
    type ComponentRun, type ComponentScenario, type Step, type WorldTools
} from './support/reactHarness';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;

const SEEDS = 60;

// ── The class world ──────────────────────────────────────────────────────────────────────

let W: Any;

interface Ctx {
    tools: WorldTools;
    ship: Any;
    rafQueue: Array<[number, () => void]>;
    rafId: number;
    lastY: number;
}
let current: Ctx | undefined;
const ctx = (): Ctx => {
    if (!current) throw new Error('no world');
    return current;
};
const log = (...entry: unknown[]) => ctx().tools.log.push(entry);

const tagOf = (sys: Any): string => (sys && typeof sys === 'object' ? `${sys.ship?.id}/${sys.id}` : String(sys));

const LOGGED: Record<string, string[]> = {
    ThirdspaceShield: ['doIncrease', 'doDecrease', 'doMin', 'doMax'],
    ThirdspaceShieldGenerator: ['doEqualise'],
    StructureSelfRepair: ['setRepairOrder']
};

beforeAll(() => {
    W = window; // the ported classes look each other up on window (instanceof, base classes), as on the page
    loadPortedFiles([...MODEL_FILES, 'client/model/system/baseSystems.js', 'client/model/system/defensive.js', 'client/model/weapon/antimatter.js'], W);
    for (const [cls, methods] of Object.entries(LOGGED)) {
        const proto = W[cls].prototype;
        for (const m of methods) {
            const original = proto[m];
            proto[m] = function (this: Any, ...args: Any[]) {
                current?.tools.log.push(['call', `${tagOf(this)}.${m}`, ...args.map((a) => digest(a, 1))]);
                return original.apply(this, args);
            };
        }
    }
});

// Window pointer listeners (the drag adds / removes them): logged, so a leak or a missed removal shows.
const realAdd = window.addEventListener;
const realRemove = window.removeEventListener;
beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    window.addEventListener = function (this: Any, type: string, ...rest: Any[]) {
        if (type.startsWith('pointer')) current?.tools.log.push(['listener', 'add', type]);
        return (realAdd as Any).call(this, type, ...rest);
    } as Any;
    window.removeEventListener = function (this: Any, type: string, ...rest: Any[]) {
        if (type.startsWith('pointer')) current?.tools.log.push(['listener', 'remove', type]);
        return (realRemove as Any).call(this, type, ...rest);
    } as Any;
});
afterEach(() => {
    window.addEventListener = realAdd;
    window.removeEventListener = realRemove;
    vi.restoreAllMocks();
    current = undefined;
});

// ── State ──────────────────────────────────────────────────────────────────────────────────────

function sysState(sys: Any): unknown {
    if (!sys || typeof sys !== 'object') return sys ?? null;
    const own: Record<string, unknown> = {};
    for (const k of Object.keys(sys)) {
        if (k === 'ship' || typeof sys[k] === 'function') continue;
        own[k] = digest(sys[k], 1);
    }
    return { cls: sys.constructor?.name, own };
}

const pushState = (label: string) => {
    const systems = ctx().ship.systems;
    const list = Array.isArray(systems) ? systems : Object.values(systems);
    log('state', label, list.map(sysState));
};
const withState = (label: string, run: (c: HTMLElement) => void): Step => ({ label, run: (c) => { run(c); pushState(label); } });

/** Dispatch an event and log whether its default was prevented (an outcome the browser acts on). */
function fire(target: EventTarget | null | undefined, event: Event) {
    if (!target) { log('no target', event.type); return; }
    const notPrevented = target.dispatchEvent(event);
    log('dispatched', event.type, !notPrevented);
}

/**
 * A snapshot with each class list deduplicated. An ordinary class used in a styled selector (`&.small`) is taken by
 * the harness for a generated one, and its rules (`.X.small`, one per styled class X injected so far, by either
 * world) repeat as `.?&{..}` a number of times that depends on what ran before; once says the class is there.
 */
function dedupeClasses(node: unknown): unknown {
    if (Array.isArray(node)) return node.map(dedupeClasses);
    if (!node || typeof node !== 'object') return node;
    const n = node as { attrs?: Record<string, unknown>; children?: unknown[] };
    const attrs = n.attrs && Array.isArray(n.attrs.class) ? { ...n.attrs, class: [...new Set(n.attrs.class as string[])] } : n.attrs;
    return { ...n, attrs, ...(n.children ? { children: n.children.map(dedupeClasses) } : {}) };
}

/** A TS run, taken for the current test's recording (error texts without the TS port's `window.`, as the legacy
 *  comparison compared them: legacy said bare `X`). */
function runRecorded(ts: React.ComponentType<Any>, scenario: ComponentScenario): ComponentRun {
    const actual = runComponent(ts, scenario);
    taken.push({
        errors: actual.errors.map((e) => e.replace(/\bwindow\./g, '')), calls: actual.calls,
        snapshots: actual.snapshots.map((s) => ({ label: s.label, dom: dedupeClasses(s.dom) }))
    });
    return actual;
}

// ── Recordings ──────────────────────────────────────────────────────────────────────────────────

type RecordedRun = { errors: string[]; calls: unknown[]; snapshots: Array<{ label: string; dom: unknown }> };

/** The TS runs of the current test (errors, outgoing calls, DOM after each step: what the legacy comparison compared),
 *  recorded once it ends as `reactSystemMenusD.<describe>` (the describe's later tests get `.2`, `.3`... by position). */
const taken: RecordedRun[] = [];
afterEach(async (ctx) => {
    const runs = taken.splice(0);
    if (!runs.length) return;
    const suite = ctx.task.suite!;
    const index = suite.tasks.indexOf(ctx.task);
    const base = `reactSystemMenusD.${suite.name.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '')}`;
    await recordRuns(index === 0 ? base : `${base}.${index + 1}`, runs);
});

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

/** Recorded runs: every TS run in `<name>.seeds` (as many written out whole as fit in `budget`, the rest as a digest);
 *  when not even the first fits, `<name>.firstSeed` writes out the first run's snapshots, calls and errors line by
 *  line, as far as `budget` goes (a single snapshot over `budget` as its text), so a change there shows as a readable diff. */
async function recordRuns(name: string, runs: readonly RecordedRun[], budget = 18_000): Promise<void> {
    const shown = fitting(runs, budget);
    await expectRecordedForAll(`${name}.seeds`, runs, (r) => r, shown);
    if (shown > 0) return;
    const r = runs[0]!;
    // a snapshot too big for the budget on its own (the labels test's one big list) goes in as its text; the
    // .seeds digest holds its whole DOM
    const readable = r.snapshots.map((x) => (JSON.stringify(x).length > budget ? { label: x.label, text: snapshotText(x.dom) } : x));
    const lines = [...readable, ...r.calls.map((call) => ({ call })), { errors: r.errors }];
    await expectRecordedForAll(`${name}.firstSeed`, lines, (e) => e, fitting(lines, budget, 1));
}

function tally(run: ComponentRun, counts: Record<string, number>) {
    const add = (k: string, n = 1) => { counts[k] = (counts[k] ?? 0) + n; };
    for (const entry of run.calls) {
        if (entry[0] === 'call') add(String(entry[1]).replace(/^\d+\/\d+\./, ''));
        else if (entry[0] === 'dispatched') add(`dispatched.${entry[1]}${entry[2] ? '.prevented' : ''}`);
        else if (entry[0] === 'listener') add(`listener.${entry[1]}`);
        else if (entry[0] === 'raf' || entry[0] === 'caf' || entry[0] === 'no target') add(String(entry[0]));
    }
    add('errors', run.errors.length);
    for (const e of run.errors) add('error: ' + e.slice(0, 80));
    const dom = JSON.stringify(run.snapshots.map((s) => s.dom));
    add('disabledAttrs', (dom.match(/"disabled":""/g) ?? []).length);
    return run.snapshots.map((s) => snapshotText(s.dom)).join('|');
}

function shuffle<T>(R: Rand, items: T[]): T[] {
    const a = [...items];
    for (let i = a.length - 1; i > 0; i--) { const j = R.int(0, i); [a[i], a[j]] = [a[j]!, a[i]!]; }
    return a;
}

/** Every text node of a snapshot, one string each. */
function textNodes(dom: unknown): string[] {
    const out: string[] = [];
    const walk = (node: unknown) => {
        if (typeof node === 'string') out.push(node);
        else if (Array.isArray(node)) node.forEach(walk);
        else if (node && typeof node === 'object' && 'children' in node) walk((node as { children: unknown }).children);
    };
    walk(dom);
    return out;
}

function report(name: string, value: unknown) {
    if (process.env.MENUSD_GUARDS) process.stdout.write(`GUARDS ${name} ${JSON.stringify(value)}\n`);
}

// ── ShieldGeneratorList ────────────────────────────────────────────────────────────────────────

const PREFIXES = ['Front', 'Front Starboard', 'Starboard', 'Aft Starboard', 'Aft', 'Aft Port', 'Port', 'Front Port'];
const BOUNDARIES = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5];

/** The menu's mid-arc (only to aim the fixture at boundaries and wraparound). */
const midOf = (start: number, end: number) => ((start > end ? start + end + 360 : start + end) / 2) % 360;

function arcs(R: Rand): { startArc?: number; endArc?: number } {
    const mode = R.pick(['missing', 'start missing', 'boundary', 'boundary', 'wrap', 'centre', 'random', 'random', 'equal']);
    if (mode === 'missing') return {};
    if (mode === 'start missing') return R.chance(0.5) ? { endArc: R.int(0, 359) } : { startArc: R.int(0, 359) };
    if (mode === 'equal') { const a = R.int(0, 359); return { startArc: a, endArc: a }; }
    const target = mode === 'boundary' ? R.pick(BOUNDARIES) : mode === 'centre' ? R.pick([0, 45, 90, 135, 180, 225, 270, 315]) : -1;
    for (let tries = 0; tries < 5000; tries++) {
        const s = R.int(0, 359);
        const e = R.int(0, 359);
        if (mode === 'wrap' && s > e) return { startArc: s, endArc: e };
        if (mode === 'random') return { startArc: s, endArc: e };
        if (target >= 0 && midOf(s, e) === target) return { startArc: s, endArc: e };
    }
    return { startArc: 0, endArc: 0 };
}

interface ShieldIcons { show: number; hide: number }

function shieldSetup(seed: number) {
    return (tools: WorldTools) => {
        const R = createRandom(seed);
        const ship: Any = { id: 1, name: 'Mindrider', flight: R.chance(0.08), systems: [] };
        const c: Ctx = { tools, ship, rafQueue: [], rafId: 0, lastY: 120 };
        current = c;
        const kind = R.pick(['Thirdspace', 'Thought']);
        const shieldName = kind + 'Shield';
        const genName = kind + 'ShieldGenerator';
        const otherKind = kind === 'Thirdspace' ? 'Thought' : 'Thirdspace';
        const systems: Any[] = [];
        const make = (cls: string, json: Record<string, unknown>) => {
            const j: Record<string, unknown> = { ...json };
            for (const k of Object.keys(j)) if (j[k] === undefined) delete j[k];
            return new W[cls](j, ship);
        };
        const ids = shuffle(R, Array.from({ length: 20 }, (_, i) => 10 + i));
        const n = R.chance(0.07) ? 0 : R.int(1, 8);
        const shields: Any[] = [];
        const sameName = R.chance(0.3);
        for (let i = 0; i < n; i++) {
            const max = R.int(3, 30);
            const s = make(shieldName, {
                id: ids.pop(), name: shieldName, displayName: sameName ? kind + ' Shield' : `${kind} Shield ${i}`,
                maxhealth: max, currentHealth: R.pick([0, max, R.int(0, max), R.int(0, max)]), ...arcs(R)
            });
            shields.push(s);
            systems.push(s);
        }
        // the other kind's shields (never listed) and a structure
        if (R.chance(0.2)) systems.push(make(otherKind + 'Shield', { id: ids.pop(), name: otherKind + 'Shield', displayName: 'Other', maxhealth: 5, currentHealth: 2, startArc: 0, endArc: 60 }));
        const structure = make('ShipSystem', { id: 1, name: 'Structure', displayName: 'Structure', maxhealth: 50 });
        systems.push(structure);
        const genMode = R.pick(['real', 'real', 'real', 'real', 'real', 'real', 'real', 'none', 'fake', 'other kind']);
        let generator: Any = null;
        if (genMode === 'real' || genMode === 'other kind') {
            const name = genMode === 'real' ? genName : otherKind + 'ShieldGenerator';
            generator = make(name, { id: 2, name, displayName: 'Generator', output: R.int(0, 6), storedCapacity: R.pick([0, R.int(0, 40), R.int(0, 40)]), boostLevel: R.int(0, 2) });
        } else if (genMode === 'fake') {
            // named like a generator, but not one for the shields' instanceof lookup: nothing can move
            generator = make('ShipSystem', { id: 2, name: genName, displayName: 'Generator', output: 3, storedCapacity: 7, boostLevel: 0 });
        }
        if (generator) systems.push(generator);
        ship.systems = shuffle(R, systems);
        if (R.chance(0.1)) ship.systems = Object.fromEntries(ship.systems.map((s: Any) => [s.id, s]));

        const dead = new Set<number>(shields.filter(() => R.chance(0.15)).map((s) => s.id));
        const selectedMode = R.pick(['shield', 'shield', 'shield', 'generator', 'generator', 'generator', 'other']);
        const selected = selectedMode === 'shield' && shields.length ? R.pick(shields)
            : selectedMode === 'other' ? structure
                : (generator ?? make(genName, { id: 3, name: genName, displayName: 'Lost generator', output: 0, storedCapacity: 0 }));

        const iconMode = R.pick(['icon', 'icon', 'icon', 'null icon', 'no container', 'no director']);
        const icon = {
            showWeaponArc: tools.spy('shipIcon.showWeaponArc', (s: Any, sys: Any) => void [s, sys]),
            hideWeaponArcs: tools.spy('shipIcon.hideWeaponArcs')
        };
        const webglScene: Any = {
            customEvent: (name: unknown, payload: Any) => log('call', 'webglScene.customEvent', name, payload?.ship?.id, tagOf(payload?.system)),
            requestRender: tools.spy('webglScene.requestRender')
        };
        if (iconMode !== 'no director') {
            webglScene.phaseDirector = iconMode === 'no container' ? {} : {
                shipIconContainer: { getByShip: (s: Any) => (iconMode === 'icon' && s === ship ? icon : null) }
            };
        }
        const shipManager = {
            systems: {
                isDestroyed: (_s: Any, sys: Any) => dead.has(sys?.id),
                getOutputNoBoost: (_s: Any, sys: Any) => sys.output
            },
            power: {
                getBoost: (sys: Any) => sys.boostLevel ?? 0,
                clickPlus: (s: Any, sys: Any) => { log('call', 'shipManager.power.clickPlus', s?.id, tagOf(sys)); if ((sys.boostLevel ?? 0) < 2) sys.boostLevel = (sys.boostLevel ?? 0) + 1; },
                clickMinus: (s: Any, sys: Any) => { log('call', 'shipManager.power.clickMinus', s?.id, tagOf(sys)); if ((sys.boostLevel ?? 0) > 0) sys.boostLevel -= 1; }
            }
        };
        W.shipManager = shipManager;
        W.gamedata = { gamephase: 1 };
        return { props: { ship, system: selected }, globals: { webglScene, shipManager } };
    };
}

const shieldInputs = (c: HTMLElement): HTMLInputElement[] => Array.from(c.querySelectorAll<HTMLInputElement>('input[id^="shield-input-"]'));
const shieldRow = (c: HTMLElement, row: number): HTMLElement | null => {
    const inputs = shieldInputs(c);
    if (!inputs.length) return null;
    return inputs[row % inputs.length]!.parentElement!.parentElement as HTMLElement;
};
const byText = (c: HTMLElement, text: string): HTMLElement | null =>
    Array.from(c.querySelectorAll<HTMLElement>('div')).find((d) => d.children.length === 0 && d.textContent === text) ?? null;

function shieldSteps(seed: number): Step[] {
    const S = createRandom(seed);
    const steps: Step[] = [withState('render', () => undefined)];
    const count = S.int(12, 20);
    for (let i = 0; i < count; i++) {
        const row = S.int(0, 9);
        const op = S.pick(['click', 'click', 'click', 'click', 'type', 'type', 'focus type', 'clear then health', 'blur', 'wheel', 'wheel',
            'enter', 'leave', 'move', 'boost', 'deboost', 'equalise', 'external']);
        if (op === 'click') {
            const button = S.pick([0, 1, 2, 3, 4, 6, 7, 8, 9, 10]);
            steps.push(withState(`click ${row}/${button}`, (c) => {
                const r = shieldRow(c, row);
                const target = r ? (r.children[1] as HTMLElement).children[button] : null;
                if (target) click(target); else log('no target', 'click');
            }));
        } else if (op === 'type' || op === 'focus type') {
            const kind = S.pick(['', '.5', 'higher', 'higher', 'lower', 'lower', 'same', '999', '-2', '3.7', '1e1']);
            const k = S.int(1, 12);
            const focus = op === 'focus type';
            steps.push(withState(`${op} ${row} '${kind}'`, (c) => {
                const r = shieldRow(c, row);
                if (!r) { log('no target', 'type'); return; }
                const input = (r.children[1] as HTMLElement).children[5] as HTMLInputElement;
                if (focus) input.focus();
                const cur = Number(input.value) || 0;
                const value = kind === 'higher' ? String(cur + k) : kind === 'lower' ? String(cur - k) : kind === 'same' ? String(cur) : kind;
                changeValue(input, value);
            }));
        } else if (op === 'clear then health') {
            // a focused, cleared input keeps '' (no sync); typing the shield's own value is then a change of 0
            const pick = (c: HTMLElement) => (shieldRow(c, row)?.children[1] as HTMLElement | undefined)?.children[5] as HTMLInputElement | undefined;
            steps.push(withState(`focus clear ${row}`, (c) => { const input = pick(c); if (!input) { log('no target', 'type'); return; } input.focus(); changeValue(input, ''); }));
            steps.push(withState(`type health ${row}`, (c) => {
                const input = pick(c);
                if (!input) { log('no target', 'type'); return; }
                const id = Number(input.id.replace('shield-input-', ''));
                const shield = (Object.values(ctx().ship.systems) as Any[]).find((x) => x.id === id);
                changeValue(input, String(shield.currentHealth));
            }));
        } else if (op === 'blur') {
            steps.push(withState('blur', () => { (document.activeElement as HTMLElement | null)?.blur?.(); }));
        } else if (op === 'wheel') {
            const deltaY = S.pick([-100, -1, 1, 100, 0]);
            steps.push(withState(`wheel ${row} ${deltaY}`, (c) => {
                const r = shieldRow(c, row);
                fire(r ? (r.children[1] as HTMLElement).children[5] : null, new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY }));
            }));
        } else if (op === 'enter') {
            steps.push(withState(`enter ${row}`, (c) => fire(shieldRow(c, row)?.firstElementChild, new MouseEvent('mouseover', { bubbles: true, relatedTarget: null }))));
        } else if (op === 'leave') {
            steps.push(withState(`leave ${row}`, (c) => fire(shieldRow(c, row), new MouseEvent('mouseout', { bubbles: true, relatedTarget: null }))));
        } else if (op === 'move') {
            const to = S.int(0, 9);
            steps.push(withState(`move ${row}->${to}`, (c) => fire(shieldRow(c, row), new MouseEvent('mouseout', { bubbles: true, relatedTarget: shieldRow(c, to) }))));
        } else if (op === 'boost' || op === 'deboost') {
            const title = op === 'boost' ? 'Boost Generator' : 'Reduce Boost';
            steps.push(withState(op, (c) => {
                const b = c.querySelector(`[title="${title}"]`);
                if (b) click(b); else log('no target', op);
            }));
        } else if (op === 'equalise') {
            steps.push(withState('equalise', (c) => {
                const b = byText(c, 'Equalise Shields');
                if (b) click(b); else log('no target', 'equalise');
            }));
        } else {
            // the system changes outside the menu (another view); the next update syncs the inputs
            const v = S.int(0, 30);
            steps.push(withState(`external ${row} ${v}`, () => {
                const list = Object.values(ctx().ship.systems).filter((s: Any) => s && s.currentHealth !== undefined) as Any[];
                if (list.length) list[row % list.length].currentHealth = v;
            }));
        }
    }
    return steps;
}

describe('ShieldGeneratorList', () => {
    it('Thirdspace / Thought, labels and order, every button, typing, wheel, hover, boost and equalise', () => {
        const counts: Record<string, number> = {};
        const texts: Record<string, number> = {};
        const seen = (k: string) => { texts[k] = (texts[k] ?? 0) + 1; };
        for (let seed = 0; seed < SEEDS * 2; seed++) {
            const run = runRecorded(TsShields, {
                label: `shields ${seed}`, setup: shieldSetup(7100 + seed), steps: shieldSteps(71_000 + seed),
                rerender: (_tools, first) => ({ ...first.props })
            });
            const text = tally(run, counts);
            for (const t of ['Thirdspace Shields', 'Thought Shields', 'No Generator Found', 'No Shields Found', 'Regeneration Rate', 'Unallocated Shield Energy: -']) {
                if (text.includes(t)) seen(t);
            }
            const labels = new Set(run.snapshots.flatMap((s) => textNodes(s.dom)).map((t) => /^([A-Za-z ]+) - /.exec(t)?.[1]).filter(Boolean));
            for (const p of labels) seen(p as string);
        }
        report('shields', { counts, texts });
        for (const t of ['Thirdspace Shields', 'Thought Shields', 'No Generator Found', 'No Shields Found', 'Regeneration Rate']) expect(texts[t] ?? 0, t).toBeGreaterThanOrEqual(3);
        for (const p of PREFIXES) expect(texts[p] ?? 0, p).toBeGreaterThanOrEqual(3);
        for (const k of ['doIncrease', 'doDecrease', 'doMin', 'doMax', 'doEqualise']) expect(counts[k] ?? 0, k).toBeGreaterThanOrEqual(10);
        for (const k of ['shipManager.power.clickPlus', 'shipManager.power.clickMinus', 'shipIcon.showWeaponArc', 'shipIcon.hideWeaponArcs']) expect(counts[k] ?? 0, k).toBeGreaterThanOrEqual(5);
        expect(counts['webglScene.customEvent'] ?? 0).toBeGreaterThanOrEqual(100);
        expect(counts['webglScene.requestRender'] ?? 0).toBeGreaterThanOrEqual(10);
        expect(counts.disabledAttrs ?? 0).toBeGreaterThanOrEqual(100);
        expect(counts['dispatched.wheel'] ?? 0).toBeGreaterThanOrEqual(10);
        // only the 'fake' generator (a plain system named like one) has no doEqualise
        expect(counts.errors ?? 0).toBe(counts['error: TypeError: generator.doEqualise is not a function'] ?? 0);
        expect(counts.errors ?? 0).toBeLessThanOrEqual(20);
    });

    it('labels for each direction and the wraparound, in the requested order', () => {
        // one shield per mid-arc case, ids against the order
        const cases: Array<[number | undefined, number | undefined]> = [
            [0, 0], [337, 338], [330, 345], [22, 23], [10, 30], [67, 68], [60, 70], [112, 113], [100, 120], [157, 158], [150, 170],
            [202, 203], [190, 210], [247, 248], [240, 250], [292, 293], [280, 300], [300, 60], [350, 100], [270, 90], [200, 10],
            [359, 0], [undefined, 90], [45, undefined], [undefined, undefined]
        ];
        const setup = (tools: WorldTools) => {
            const ship: Any = { id: 1, systems: [] };
            current = { tools, ship, rafQueue: [], rafId: 0, lastY: 120 };
            cases.forEach(([startArc, endArc], i) => {
                const json: Any = { id: 100 - i, name: 'ThirdspaceShield', displayName: 'S' + i, maxhealth: 10, currentHealth: 5 };
                if (startArc !== undefined) json.startArc = startArc;
                if (endArc !== undefined) json.endArc = endArc;
                ship.systems.push(new W.ThirdspaceShield(json, ship));
            });
            const gen = new W.ThirdspaceShieldGenerator({ id: 1, name: 'ThirdspaceShieldGenerator', output: 2, storedCapacity: 3 }, ship);
            ship.systems.push(gen);
            const shipManager = { systems: { getOutputNoBoost: () => 2, isDestroyed: () => false }, power: { getBoost: () => 1 } };
            W.shipManager = shipManager;
            return { props: { ship, system: gen }, globals: { shipManager, webglScene: { customEvent: () => undefined } } };
        };
        const run = runRecorded(TsShields, { label: 'labels', setup });
        const names = textNodes(run.snapshots[0]!.dom).filter((t) => /(^| - )S\d+$/.test(t));
        expect(names.length).toBe(cases.length);
        expect(new Set(names.filter((t) => t.includes(' - ')).map((t) => t.split(' - ')[0]))).toEqual(new Set(PREFIXES));
    });
});

// ── StructureSelfRepairList ────────────────────────────────────────────────────────────────────

const ROW_H = 20;
const LIST_TOP = 100;
const LIST_H = 100;

const scrollTops = new WeakMap<Element, number>();
const isRow = (el: Element) => el.hasAttribute('data-keyid') || (el.parentElement !== null && isList(el.parentElement) && el.children.length > 0);
const isList = (el: Element): boolean => Array.from(el.children).some((ch) => ch.hasAttribute('data-keyid'))
    || (el.children.length === 1 && el.firstElementChild?.textContent === 'No structure blocks found');
const rowsOf = (list: Element) => Array.from(list.children);
const contentHeight = (list: Element) => rowsOf(list).length * ROW_H;
const maxScroll = (list: Element) => Math.max(0, contentHeight(list) - LIST_H);

const LAYOUT: Record<string, PropertyDescriptor> = {
    offsetTop: { get(this: HTMLElement) { return this.parentElement && isList(this.parentElement) ? rowsOf(this.parentElement).indexOf(this) * ROW_H : 0; } },
    offsetHeight: { get(this: HTMLElement) { return isList(this) ? Math.min(contentHeight(this), LIST_H) + 2 : isRow(this) ? ROW_H : 0; } },
    offsetWidth: { get(this: HTMLElement) { return isRow(this) ? 247 : 250; } },
    clientHeight: { get(this: HTMLElement) { return isList(this) ? LIST_H : 0; } },
    scrollHeight: { get(this: HTMLElement) { return isList(this) ? Math.max(contentHeight(this), LIST_H) : 0; } },
    scrollTop: {
        get(this: HTMLElement) { return scrollTops.get(this) ?? 0; },
        set(this: HTMLElement, v: number) { scrollTops.set(this, isList(this) ? Math.min(Math.max(0, Number(v) || 0), maxScroll(this)) : 0); }
    },
    getBoundingClientRect: {
        value(this: HTMLElement) {
            let top = 0;
            let height = 0;
            if (isList(this)) { top = LIST_TOP; height = LIST_H; } else if (this.parentElement && isList(this.parentElement)) {
                top = LIST_TOP + rowsOf(this.parentElement).indexOf(this) * ROW_H - (scrollTops.get(this.parentElement) ?? 0);
                height = ROW_H;
            }
            return { top, bottom: top + height, left: 0, right: 250, width: 250, height, x: 0, y: top, toJSON() { return this; } };
        }
    }
};
const savedLayout: Array<[string, PropertyDescriptor | undefined]> = [];

function repairSetup(seed: number, force: { blocks?: number; readOnly?: boolean } = {}) {
    return (tools: WorldTools) => {
        const R = createRandom(seed);
        const ship: Any = { id: 1, name: 'Triad', systems: [] };
        const c: Ctx = { tools, ship, rafQueue: [], rafId: 0, lastY: 120 };
        current = c;
        const drawn = R.chance(0.08) ? 0 : R.int(1, 9);
        const n = force.blocks ?? drawn;
        const blocks: Any[] = [];
        const dead = new Set<number>();
        for (let i = 0; i < n; i++) {
            const id = 10 + i;
            const max = R.pick([20, 30, 40, 40, 60]);
            blocks.push({ id, displayName: R.pick(['Forward', 'Aft', 'Port', 'Starboard', 'Primary']) + ' Structure', maxhealth: R.chance(0.1) ? undefined : max });
            if (R.chance(0.85)) {
                const dmg = R.pick([0, 0, max, R.int(1, max), R.int(1, max), R.int(1, max)]);
                ship.systems.push(new W.ShipSystem({ id, name: 'structure', displayName: 'Structure', maxhealth: R.chance(0.2) ? max + 10 : max, dmg }, ship));
                if (dmg >= max || R.chance(0.1)) dead.add(id);
            }
        }
        ship.systems.push(new W.ShipSystem({ id: 2, name: 'reactor', maxhealth: 20, dmg: 0 }, ship));
        if (R.chance(0.15)) ship.systems = Object.fromEntries(ship.systems.map((s: Any) => [s.id, s]));
        const ids = blocks.map((b) => b.id);
        const order = R.chance(0.45) ? [] : [...shuffle(R, ids).slice(0, R.int(1, Math.max(1, ids.length))), ...(R.chance(0.3) ? [777] : [])];
        const json: Record<string, unknown> = { id: 99, name: 'structureSelfRepair', displayName: 'Self Repair', maxhealth: 10 };
        if (!R.chance(0.08)) json.structureBlocks = shuffle(R, blocks);
        if (R.chance(0.9)) json.repairOrder = shuffle(R, order);
        const system = new W[R.pick(['StructureSelfRepair', 'CoopStructureSelfRepair'])](json, ship);
        if (R.chance(0.05)) system.repairOrder = undefined;
        const drawnReadOnly = R.pick([false, false, false, true, undefined]);
        const readOnly = 'readOnly' in force ? force.readOnly : drawnReadOnly;
        const shipManager = {
            systems: {
                getRemainingHealth: (sys: Any) => Math.max(0, sys.maxhealth - (sys.dmg ?? 0)),
                isDestroyed: (_s: Any, sys: Any) => dead.has(sys.id)
            }
        };
        W.shipManager = shipManager;
        const webglScene = {
            customEvent: (name: unknown, payload: Any) => log('call', 'webglScene.customEvent', name, payload?.ship?.id, tagOf(payload?.system))
        };
        const requestAnimationFrame = (cb: () => void) => { const id = ++c.rafId; c.rafQueue.push([id, cb]); log('raf', id); return id; };
        const cancelAnimationFrame = (id: number) => { log('caf', id); c.rafQueue = c.rafQueue.filter(([i]) => i !== id); };
        return { props: { ship, system, readOnly }, globals: { shipManager, webglScene, requestAnimationFrame, cancelAnimationFrame } };
    };
}

const repairRows = (c: HTMLElement) => Array.from(c.querySelectorAll<HTMLElement>('[data-keyid]'));
const listOf = (c: HTMLElement) => c.querySelector<HTMLElement>('[data-keyid]')?.parentElement ?? null;
const rowTop = (c: HTMLElement, i: number) => LIST_TOP + i * ROW_H - (listOf(c)?.scrollTop ?? 0);
const pointer = (type: string, init: PointerEventInit) => new PointerEvent(type, { bubbles: true, cancelable: true, ...init });

function repairSteps(seed: number): Step[] {
    const S = createRandom(seed);
    const steps: Step[] = [withState('render', () => undefined)];
    const count = S.int(10, 22);
    for (let i = 0; i < count; i++) {
        const op = S.pick(['down', 'down', 'down', 'down action', 'down button', 'small move', 'move', 'move', 'move', 'move', 'move edge',
            'foreign move', 'frame', 'frame', 'scroll list', 'up', 'up', 'foreign up', 'cancel', 'reset']);
        const row = S.int(0, 9);
        const off = S.int(0, ROW_H - 1);
        if (op === 'down' || op === 'down button') {
            const button = op === 'down' ? 0 : S.pick([1, 2]);
            steps.push(withState(`${op} ${row}+${off}`, (c) => {
                const rows = repairRows(c);
                if (!rows.length) { log('no target', 'down'); return; }
                const idx = row % rows.length;
                ctx().lastY = rowTop(c, idx) + off;
                fire(rows[idx]!.firstElementChild?.firstElementChild ?? rows[idx], pointer('pointerdown', { pointerId: 1, clientY: ctx().lastY, button }));
            }));
        } else if (op === 'down action') {
            // a control inside the row (the class the handler skips): the row must not start a drag
            steps.push(withState(`down action ${row}`, (c) => {
                const rows = repairRows(c);
                if (!rows.length) { log('no target', 'down action'); return; }
                const host = rows[row % rows.length]!.firstElementChild as HTMLElement;
                const button = document.createElement('span');
                button.className = 'ssr-action-button';
                host.appendChild(button);
                fire(button, pointer('pointerdown', { pointerId: 1, clientY: 130 }));
                button.remove();
            }));
        } else if (op === 'small move') {
            const dy = S.pick([-3, -1, 1, 3, 4, -4]);
            steps.push(withState(`small move ${dy}`, () => fire(window, pointer('pointermove', { pointerId: 1, clientY: ctx().lastY + dy }))));
        } else if (op === 'move' || op === 'move edge' || op === 'foreign move') {
            const y = op === 'move edge' ? S.pick([LIST_TOP - 5, LIST_TOP + 2, LIST_TOP + 15, LIST_TOP + 29, LIST_TOP + LIST_H - 29, LIST_TOP + LIST_H - 5, LIST_TOP + LIST_H + 10])
                : S.int(LIST_TOP - 30, LIST_TOP + 200);
            const pointerId = op === 'foreign move' ? 2 : 1;
            steps.push(withState(`${op} ${y}`, () => fire(window, pointer('pointermove', { pointerId, clientY: y }))));
        } else if (op === 'scroll list') {
            // the player scrolls the list (wheel / scrollbar) during a drag
            const to = S.pick([0, 1000, 15]);
            steps.push(withState(`scroll list ${to}`, (c) => { const list = listOf(c); if (list) list.scrollTop = to; else log('no target', 'scroll'); }));
        } else if (op === 'frame') {
            steps.push(withState('frame', () => {
                const queue = ctx().rafQueue;
                ctx().rafQueue = [];
                for (const [id, cb] of queue) { log('frame', id); cb(); }
            }));
        } else if (op === 'up' || op === 'foreign up' || op === 'cancel') {
            const type = op === 'cancel' ? 'pointercancel' : 'pointerup';
            const pointerId = op === 'foreign up' ? 3 : 1;
            steps.push(withState(op, () => fire(window, pointer(type, { pointerId }))));
        } else {
            steps.push(withState('reset', (c) => {
                const b = c.querySelector('.ssr-action-button');
                if (b) click(b); else log('no target', 'reset');
            }));
        }
    }
    return steps;
}

/** Window pointer listeners still added after a run (the run ends with the menu unmounted). */
function leftListening(run: ComponentRun): number {
    // adding the same listener twice is a no-op in the DOM, so a set per type, not a count
    const on = new Set<string>();
    for (const e of run.calls) if (e[0] === 'listener') { if (e[1] === 'add') on.add(String(e[2])); else on.delete(String(e[2])); }
    return on.size;
}

describe('StructureSelfRepairList', () => {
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

    it('default and player order, Reset, and the pointer drag (threshold, drop index, auto-scroll, cancel, unmount)', () => {
        const counts: Record<string, number> = {};
        const texts: Record<string, number> = {};
        const seen = (k: string) => { texts[k] = (texts[k] ?? 0) + 1; };
        for (let seed = 0; seed < SEEDS * 2; seed++) {
            const run = runRecorded(TsRepair, {
                label: `repair ${seed}`, setup: repairSetup(8100 + seed), steps: repairSteps(81_000 + seed),
                rerender: (_tools, first) => ({ ...first.props, readOnly: seed % 3 === 0 ? !first.props.readOnly : first.props.readOnly })
            });
            const text = tally(run, counts);
            expect(leftListening(run), `repair ${seed}: listeners left`).toBe(0);
            for (const t of ['view only', 'Manage Structure Repair', 'No structure blocks found', 'Reset to Default Order', 'Using Default Order', 'DESTROYED']) {
                if (text.includes(t)) seen(t);
            }
            const dom = JSON.stringify(run.snapshots.map((s) => s.dom));
            for (const css of ['position:absolute', 'box-shadow', 'bottom:-1px', 'top:-2px', 'max-height:12']) if (dom.includes(css)) seen(css);
            if (dom.includes('"style":"top:')) seen('positioned');
            const orders = run.calls.filter((e) => e[0] === 'call' && String(e[1]).endsWith('setRepairOrder'));
            if (orders.some((e) => Array.isArray(e[2]) && (e[2] as unknown[]).length > 0)) seen('reordered');
            if (orders.some((e) => Array.isArray(e[2]) && (e[2] as unknown[]).length === 0)) seen('reset');
            const lastState = run.calls.findLastIndex((e) => e[0] === 'state');
            const afterSteps = run.calls.slice(lastState + 1);
            if (leftListening({ ...run, calls: run.calls.slice(0, lastState) }) > 0) seen('unmount mid-drag');
            if (afterSteps.some((e) => e[0] === 'caf')) seen('unmount mid-scroll');
        }
        report('repair', { counts, texts });
        for (const t of ['view only', 'Manage Structure Repair', 'No structure blocks found', 'Reset to Default Order', 'Using Default Order', 'DESTROYED', 'reordered', 'reset', 'positioned', 'unmount mid-drag', 'unmount mid-scroll']) {
            expect(texts[t] ?? 0, t).toBeGreaterThanOrEqual(3);
        }
        for (const css of ['position:absolute', 'box-shadow', 'bottom:-1px', 'top:-2px']) expect(texts[css] ?? 0, css).toBeGreaterThanOrEqual(3);
        expect(counts.setRepairOrder ?? 0).toBeGreaterThanOrEqual(30);
        expect(counts['webglScene.customEvent'] ?? 0).toBeGreaterThanOrEqual(30);
        expect(counts.raf ?? 0).toBeGreaterThanOrEqual(10);
        expect(counts.caf ?? 0).toBeGreaterThanOrEqual(5);
        expect(counts['listener.add'] ?? 0).toBeGreaterThanOrEqual(60);
        expect(counts['dispatched.pointerdown.prevented'] ?? 0).toBeGreaterThanOrEqual(20);
        expect(counts['dispatched.pointerdown'] ?? 0).toBeGreaterThanOrEqual(10);
        expect(counts['dispatched.pointermove.prevented'] ?? 0).toBeGreaterThanOrEqual(20);
        expect(counts['dispatched.pointermove'] ?? 0).toBeGreaterThanOrEqual(20);
        expect(counts.errors ?? 0).toBeLessThanOrEqual(5);
    });

    it('auto-scroll that the player has already scrolled to the end stops instead of re-dropping', () => {
        // drag the first row to the bottom edge (auto-scroll down starts), the list is scrolled to the end / top by
        // hand, then the frame runs: the tick finds nothing to scroll and stops
        let frames = 0;
        for (let seed = 0; seed < 6; seed++) {
            const down = withState('down', (c) => fire(repairRows(c)[0]!, pointer('pointerdown', { pointerId: 1, clientY: LIST_TOP + 5 })));
            const move = (y: number) => withState(`move ${y}`, () => fire(window, pointer('pointermove', { pointerId: 1, clientY: y })));
            const scroll = (to: number) => withState(`scroll ${to}`, (c) => { listOf(c)!.scrollTop = to; });
            const frame = withState('frame', () => {
                const queue = ctx().rafQueue;
                ctx().rafQueue = [];
                for (const [id, cb] of queue) { log('frame', id); cb(); frames++; }
            });
            const up = withState('up', () => fire(window, pointer('pointerup', { pointerId: 1 })));
            const steps = seed % 2 === 0
                ? [down, move(LIST_TOP + LIST_H - 15), scroll(1000), frame, frame, up]
                : [down, move(LIST_TOP + LIST_H - 15), frame, frame, move(LIST_TOP + 10), scroll(0), frame, up];
            runRecorded(TsRepair, { label: `scroll ${seed}`, setup: repairSetup(9100 + seed, { blocks: 9, readOnly: false }), steps });
        }
        expect(frames).toBeGreaterThanOrEqual(6);
    });
});
