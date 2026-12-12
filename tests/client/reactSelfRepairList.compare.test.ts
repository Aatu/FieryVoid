/**
 * React UI (Phase 4): SelfRepairList, the Self Repair priority queue (.tsx) against recorded runs (data/recorded/reactSelfRepairList.*.json, recorded while still compared
 * with the legacy .js, so they hold what legacy did), through the
 * component harness (support/reactHarness.ts).
 *
 * The Self Repair systems are the REAL class (the ported model core + baseSystems.js, loaded once), so
 * setOverride writes priorityChanges exactly as the game does (-1 included: it is stored, and read as "no
 * override"). Every other system is a real ShipSystem. Each run builds its own ships from the seed: the
 * carrier with structures, damaged / destroyed systems, criticals (array or PHP map, turn / oneturn / turnend /
 * repairPriority edge values), privateRepairOnly systems, docking bays and several Self Repairs (one restricted,
 * one servicing docked units), and the docked ships (gamedata.getShip). shipManager.systems answers from the
 * seed (isDestroyed only for the system's own ship, so a wrong-ship argument shows).
 *
 * The menu re-renders the way the game does it: webglScene.customEvent('SystemDataChanged') re-renders the host
 * (a wrapper around the menu), so componentDidUpdate's input sync and the previous-order tie-break run.
 *
 * Recorded: the rendered DOM after every step, the calls that leave the menu (setOverride on every Self Repair,
 * logged from the prototype with the key's type; webglScene.customEvent; requestAnimationFrame /
 * cancelAnimationFrame; window pointer listeners added / removed; whether a dispatched event's default was
 * prevented), the priorityChanges of every Self Repair after every step, and the errors React reports.
 *
 * jsdom has no layout: the geometry is stubbed from the DOM as in reactSystemMenusD (rows 20px high, the list at
 * y=100, 100px tall). requestAnimationFrame queues and runs only on a 'frame' step.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as React from 'react';
import TsList from '../../source/public/client-ts/UI/reactJs/system/SelfRepairList';
import { MODEL_FILES } from './support/classFiles';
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

const SEEDS = 140;

// ── The class world ──────────────────────────────────────────────────────────────────────

let W: Any;

interface Ctx {
    tools: WorldTools;
    ship: Any;
    system: Any;
    gamedata: Any;
    rafQueue: Array<[number, () => void]>;
    rafId: number;
    lastY: number;
    bump?: () => void;
}
let current: Ctx | undefined;
const ctx = (): Ctx => {
    if (!current) throw new Error('no world');
    return current;
};
const log = (...entry: unknown[]) => ctx().tools.log.push(entry);

beforeAll(() => {
    W = {};
    loadPortedFiles([...MODEL_FILES, 'client/model/system/baseSystems.js', 'client/model/weapon/antimatter.js'], W);
    const original = W.SelfRepair.prototype.setOverride;
    W.SelfRepair.prototype.setOverride = function (this: Any, key: unknown, value: unknown) {
        current?.tools.log.push(['call', `${this.ship?.id}/${this.id}.setOverride`, key, typeof key, value]);
        return original.call(this, key, value);
    };
});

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

/** The menu inside a host the game's SystemDataChanged re-renders (as the ship window does). */
function hosted(Inner: React.ComponentType<Any>) {
    return class Host extends React.Component<Any, { tick: number }> {
        override state = { tick: 0 };
        override componentDidMount() {
            if (current) current.bump = () => this.setState((s) => ({ tick: s.tick + 1 }));
        }
        override render() {
            return React.createElement(Inner, this.props);
        }
    };
}
const TsHost = hosted(TsList);

// ── State, events, comparison ──────────────────────────────────────────────────────────────────

const listOfSystems = (ship: Any): Any[] => (Array.isArray(ship.systems) ? ship.systems : Object.values(ship.systems));

const pushState = (label: string) => {
    const c = ctx();
    const srs = listOfSystems(c.ship).filter((s) => s.name === 'SelfRepair');
    log('state', label, c.gamedata.turn, srs.map((s) => [s.id, s.priorityChanges === undefined ? 'undefined' : Object.entries(s.priorityChanges)]));
};
const withState = (label: string, run: (c: HTMLElement) => void): Step => ({ label, run: (c) => { run(c); pushState(label); } });

function fire(target: EventTarget | null | undefined, event: Event) {
    if (!target) { log('no target', event.type); return; }
    const notPrevented = target.dispatchEvent(event);
    log('dispatched', event.type, !notPrevented);
}

function dedupeClasses(node: unknown): unknown {
    if (Array.isArray(node)) return node.map(dedupeClasses);
    if (!node || typeof node !== 'object') return node;
    const n = node as { attrs?: Record<string, unknown>; children?: unknown[] };
    const attrs = n.attrs && Array.isArray(n.attrs.class) ? { ...n.attrs, class: [...new Set(n.attrs.class as string[])] } : n.attrs;
    return { ...n, attrs, ...(n.children ? { children: n.children.map(dedupeClasses) } : {}) };
}

/** A TS run, taken for the current test's recording (error texts without the TS port's `window.`, as the legacy
 *  comparison compared them: legacy said bare `X`). */
function runRecorded(scenario: ComponentScenario): ComponentRun {
    const actual = runComponent(TsHost, scenario);
    taken.push({
        errors: actual.errors.map((e) => e.replace(/\bwindow\./g, '')), calls: actual.calls,
        snapshots: actual.snapshots.map((s) => ({ label: s.label, dom: dedupeClasses(s.dom) }))
    });
    return actual;
}

// ── Recordings ──────────────────────────────────────────────────────────────────────────────────

type RecordedRun = { errors: string[]; calls: unknown[]; snapshots: Array<{ label: string; dom: unknown }> };

/** The TS runs of the current test (errors, outgoing calls, DOM after each step: what the legacy comparison compared),
 *  recorded once it ends as `reactSelfRepairList.<describe>` (the describe's later tests get `.2`, `.3`... by position). */
const taken: RecordedRun[] = [];
afterEach(async (ctx) => {
    const runs = taken.splice(0);
    if (!runs.length) return;
    const suite = ctx.task.suite!;
    const index = suite.tasks.indexOf(ctx.task);
    const base = `reactSelfRepairList.${suite.name.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '')}`;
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
 *  line, as far as `budget` goes, so a change there shows as a readable diff. */
async function recordRuns(name: string, runs: readonly RecordedRun[], budget = 25_000): Promise<void> {
    const shown = fitting(runs, budget);
    await expectRecordedForAll(`${name}.seeds`, runs, (r) => r, shown);
    if (shown > 0) return;
    const r = runs[0]!;
    const lines = [...r.snapshots, ...r.calls.map((call) => ({ call })), { errors: r.errors }];
    await expectRecordedForAll(`${name}.firstSeed`, lines, (e) => e, fitting(lines, budget, 1));
}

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

/** The priority each row shows (input value, or the read-only figure), in order, per snapshot. */
function shownPriorities(dom: unknown): number[] {
    const out: number[] = [];
    const walk = (node: unknown) => {
        if (Array.isArray(node)) { node.forEach(walk); return; }
        if (!node || typeof node !== 'object') return;
        const n = node as Any;
        if (n.tag === 'input') out.push(Number(n.value));
        else if (n.attrs?.title === 'Priority (view only)') out.push(Number(textNodes(n.children).join('')));
        if (n.children) walk(n.children);
    };
    walk(dom);
    return out;
}

function report(name: string, value: unknown) {
    if (process.env.SRLIST_GUARDS) process.stdout.write(`GUARDS ${name} ${JSON.stringify(value)}\n`);
}

// ── Layout stubs (jsdom has none) ──────────────────────────────────────────────────────────────

const ROW_H = 20;
const LIST_TOP = 100;
const LIST_H = 100;

const scrollTops = new WeakMap<Element, number>();
const isList = (el: Element): boolean => Array.from(el.children).some((ch) => ch.hasAttribute('data-keyid'))
    || (el.children.length === 1 && el.firstElementChild?.textContent === 'No damaged systems');
const isRow = (el: Element) => el.hasAttribute('data-keyid') || (el.parentElement !== null && isList(el.parentElement) && el.children.length > 0);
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

// ── Fixture ────────────────────────────────────────────────────────────────────────────────────

const DOCKED_IDS = [5, 6, 7];

function randomCrits(R: Rand, turn: number): Any {
    const n = R.pick([0, 0, 1, 1, 2, 3]);
    const base = R.int(1, 20);
    const crits: Any[] = [];
    for (let i = 0; i < n; i++) {
        const c: Any = { id: base + i, phpclass: R.pick(['OutputReduced1', 'ForcedOfflineOneTurn', 'DamageReductionRemoved']), repairCost: R.pick([1, 2, 3]) };
        if (R.chance(0.7)) c.description = R.pick(['Output -1', 'Sensors damaged', '']);
        c.turn = R.pick([turn - 2, turn - 1, turn - 1, turn - 1, turn, turn + 1, 1]);
        if (R.chance(0.12)) c.oneturn = R.pick([true, 1, false, 0]);
        const te = R.pick([undefined, undefined, 0, 0, turn, -1]);
        if (te !== undefined) c.turnend = te;
        const rp = R.pick([undefined, undefined, 0, 1, 3, 9, 10, 11]);
        if (rp !== undefined) c.repairPriority = rp;
        crits.push(c);
    }
    return R.chance(0.25) ? Object.fromEntries(crits.map((c, i) => ['k' + i, c])) : crits;
}

function buildShip(R: Rand, id: number, name: string, turn: number, docked: boolean, dead: Set<Any>): Any {
    const ship: Any = { id, name, systems: [] };
    let nextId = R.int(1, 3);
    const add = (cls: string, json: Record<string, unknown>) => {
        const sys = new W[cls](json, ship);
        ship.systems.push(sys);
        return sys;
    };
    for (let loc = 0; loc < 4; loc++) {
        if (!R.chance(0.75)) continue;
        const max = R.pick([20, 30, 40]);
        const sys = add('ShipSystem', {
            id: nextId, name: 'structure', displayName: 'Structure', location: loc, maxhealth: max,
            repairPriority: R.pick([0, 1, 2, 5, 9, 10]), seedDamage: R.pick([0, 0, 1, max, R.int(1, max)]), criticals: randomCrits(R, turn)
        });
        if (R.chance(0.2) || (sys.seedDamage >= max && R.chance(0.7))) dead.add(sys);
        nextId += R.int(1, 2);
    }
    const n = docked ? R.int(2, 5) : R.int(2, 7);
    const names = docked ? ['cnC', 'cnC', 'SelfRepair', 'reactor', 'weapon', 'engine'] : ['reactor', 'engine', 'cnC', 'sensor', 'weapon', 'weapon', 'thruster'];
    for (let i = 0; i < n; i++) {
        const sysName = R.pick(names);
        const max = R.pick([4, 10, 20, 30]);
        const json: Record<string, unknown> = {
            id: nextId, name: sysName, displayName: sysName === 'cnC' ? 'C&C' : sysName[0]!.toUpperCase() + sysName.slice(1),
            location: R.int(0, 3), maxhealth: max, repairPriority: R.pick([0, 1, 1, 2, 4, 5, 9, 10, 11, 15]),
            seedDamage: R.pick([0, 0, 1, max, R.int(1, max), R.int(1, max)]),
            criticals: R.chance(0.04) ? null : randomCrits(R, turn)
        };
        const home = R.pick([undefined, undefined, undefined, null, 0, 1, 2, 3]);
        if (home !== undefined) json.structureHomeLocation = home;
        if (R.chance(0.12)) json.privateRepairOnly = true;
        if (sysName === 'SelfRepair') json.priorityChanges = {};
        const sys = add(sysName === 'SelfRepair' ? 'SelfRepair' : 'ShipSystem', json);
        if (R.chance(0.12) || (sys.seedDamage >= max && R.chance(0.6))) dead.add(sys);
        nextId += R.int(1, 2);
    }
    if (!docked) {
        const bays = R.pick([0, 1, 1, 2]);
        for (let b = 0; b < bays; b++) {
            const entries = Array.from({ length: R.int(0, 3) }, () => ({ shipId: R.pick([5, 6, 7, 7, 99, 1]) }));
            add('ShipSystem', {
                id: nextId, name: 'dockingBay', displayName: 'Docking Bay', location: R.int(0, 3), maxhealth: 10,
                repairPriority: R.pick([0, 3]), seedDamage: R.pick([0, 2]), isDockingBay: R.chance(0.9),
                shipsDocked: R.chance(0.9) ? entries : { a: { shipId: 5 } }
            });
            nextId += 1;
        }
    }
    return ship;
}

function keysOf(ship: Any, prefix: string): Array<string | number> {
    const keys: Array<string | number> = [];
    for (const sys of listOfSystems(ship)) {
        keys.push(prefix ? prefix + sys.id : sys.id);
        const crits = sys.criticals ? (Array.isArray(sys.criticals) ? sys.criticals : Object.values(sys.criticals)) : [];
        for (const c of crits as Any[]) keys.push(prefix + sys.id + '-' + c.id);
    }
    return keys;
}

function randomChanges(R: Rand, keys: Array<string | number>): Record<string, number> {
    const out: Record<string, number> = {};
    const n = R.pick([0, 1, 2, 3, 5, 8]);
    for (let i = 0; i < n && keys.length; i++) out[String(R.pick(keys))] = R.pick([-1, -1, 0, 1, 2, 5, 9, 10, 11, 20]);
    if (R.chance(0.1)) out.junk = 4;
    return out;
}

function makeGlobals(c: Ctx, dead: Set<Any>) {
    const shipManager = {
        systems: {
            isDestroyed: (s: Any, sys: Any) => dead.has(sys) && s === sys.ship,
            getTotalDamage: (sys: Any) => sys.seedDamage ?? 0,
            getRemainingHealth: (sys: Any) => Math.max(0, sys.maxhealth - (sys.seedDamage ?? 0)),
            getStructureSystem: (s: Any, loc: unknown) => listOfSystems(s).find((x) => x.name === 'structure' && x.location == loc) ?? null
        }
    };
    W.shipManager = shipManager;
    const webglScene = {
        customEvent: (name: unknown, payload: Any) => {
            log('call', 'webglScene.customEvent', name, payload?.ship?.id, payload?.system?.id);
            ctx().bump?.();
        }
    };
    const requestAnimationFrame = (cb: () => void) => { const id = ++c.rafId; c.rafQueue.push([id, cb]); log('raf', id); return id; };
    const cancelAnimationFrame = (id: number) => { log('caf', id); c.rafQueue = c.rafQueue.filter(([i]) => i !== id); };
    return { shipManager, webglScene, gamedata: c.gamedata, requestAnimationFrame, cancelAnimationFrame };
}

function randomSetup(seed: number) {
    return (tools: WorldTools) => {
        const R = createRandom(seed);
        const turn = R.int(2, 6);
        const dead = new Set<Any>();
        const ship = buildShip(R, 1, 'Traveler', turn, false, dead);
        const dockedShips = new Map<number, Any>();
        for (const id of DOCKED_IDS) if (R.chance(0.8)) dockedShips.set(id, buildShip(R, id, R.pick(['Scribe', 'Seeker', 'Scribe']) + ' ' + id, turn, true, dead));
        // the Self Repairs (one to several), the menu shows one of them
        const nSr = R.pick([1, 1, 2, 2, 3]);
        const ownKeys = keysOf(ship, '');
        const dockedKeys = [...dockedShips.values()].flatMap((d) => keysOf(d, 'd' + d.id + ':'));
        const srs: Any[] = [];
        for (let i = 0; i < nSr; i++) {
            const json: Record<string, unknown> = {
                id: 50 + i, name: 'SelfRepair', displayName: 'Self Repair', location: 0, maxhealth: 6, repairPriority: R.pick([0, 3]), seedDamage: R.pick([0, 0, 2]),
                priorityChanges: randomChanges(R, [...ownKeys, ...dockedKeys])
            };
            if (R.chance(0.04)) delete json.priorityChanges;
            const sr = new W.SelfRepair(json, ship);
            srs.push(sr);
        }
        const system = R.pick(srs);
        if (system.priorityChanges === undefined && R.chance(0.5)) system.priorityChanges = {};
        if (R.chance(0.5)) system.servicesDockedUnits = R.pick([true, 1]);
        // a Heavy Orbital's restricted Self Repair: its own (privateRepairOnly) systems and a few others
        if (R.chance(0.2)) system.repairRestrictedTo = listOfSystems(ship).filter((s: Any) => s.privateRepairOnly || R.chance(0.4)).map((s: Any) => s.id);
        else if (R.chance(0.2)) system.repairRestrictedTo = null;
        for (const sr of srs) ship.systems.splice(R.int(0, ship.systems.length), 0, sr);
        if (R.chance(0.1)) ship.systems = Object.fromEntries(ship.systems.map((s: Any) => [s.id, s]));
        for (const d of dockedShips.values()) if (R.chance(0.2)) d.systems = Object.fromEntries(d.systems.map((s: Any) => [s.id, s]));

        const gamedata = { turn, getShip: (id: number) => dockedShips.get(id) ?? (id === 1 ? ship : undefined) };
        const c: Ctx = { tools, ship, system, gamedata, rafQueue: [], rafId: 0, lastY: 120 };
        current = c;
        W.gamedata = gamedata;
        const readOnly = R.pick([false, false, false, false, true, undefined]);
        return { props: { ship, system, readOnly }, globals: makeGlobals(c, dead) };
    };
}

/** A plain queue: `n` damaged own systems with tied priorities, some overridden. For the drop and input-sync tests. */
function plainSetup(seed: number, n: number) {
    return (tools: WorldTools) => {
        const R = createRandom(seed);
        const ship: Any = { id: 1, name: 'Plain', systems: [] };
        const dead = new Set<Any>();
        for (let i = 0; i < n; i++) {
            ship.systems.push(new W.ShipSystem({
                id: 10 + i, name: 'weapon', displayName: 'Gun ' + i, location: 0, maxhealth: 10, seedDamage: 3,
                repairPriority: R.pick([1, 2, 2, 5, 5, 9])
            }, ship));
        }
        const system = new W.SelfRepair({ id: 50, name: 'SelfRepair', displayName: 'Self Repair', location: 0, maxhealth: 6, repairPriority: 0, priorityChanges: {} }, ship);
        for (let i = 0; i < n; i++) if (R.chance(0.3)) system.priorityChanges[10 + i] = R.pick([2, 5, 7]);
        ship.systems.push(system);
        const gamedata = { turn: 3, getShip: () => undefined };
        const c: Ctx = { tools, ship, system, gamedata, rafQueue: [], rafId: 0, lastY: 120 };
        current = c;
        W.gamedata = gamedata;
        return { props: { ship, system, readOnly: false }, globals: makeGlobals(c, dead) };
    };
}

// ── Steps ──────────────────────────────────────────────────────────────────────────────────────

const rowsIn = (c: HTMLElement) => Array.from(c.querySelectorAll<HTMLElement>('[data-keyid]'));
const listOf = (c: HTMLElement) => c.querySelector<HTMLElement>('[data-keyid]')?.parentElement ?? null;
const rowTop = (c: HTMLElement, i: number) => LIST_TOP + i * ROW_H - (listOf(c)?.scrollTop ?? 0);
const pointer = (type: string, init: PointerEventInit) => new PointerEvent(type, { bubbles: true, cancelable: true, ...init });
const TITLES = ['Reset Default', 'Decrease Priority', 'Increase Priority', 'Move to Top'];

const frameStep = () => withState('frame', () => {
    const queue = ctx().rafQueue;
    ctx().rafQueue = [];
    for (const [id, cb] of queue) { log('frame', id); cb(); }
});

function pointerDownOn(c: HTMLElement, row: number, off: number, button = 0) {
    const rows = rowsIn(c);
    if (!rows.length) { log('no target', 'down'); return; }
    const idx = row % rows.length;
    ctx().lastY = rowTop(c, idx) + off;
    fire(rows[idx]!.firstElementChild?.firstElementChild ?? rows[idx], pointer('pointerdown', { pointerId: 1, clientY: ctx().lastY, button }));
}

function randomSteps(seed: number): Step[] {
    const S = createRandom(seed);
    const steps: Step[] = [withState('render', () => undefined)];
    const count = S.int(12, 24);
    for (let i = 0; i < count; i++) {
        const op = S.pick(['button', 'button', 'button', 'button', 'button', 'type', 'type', 'focus type', 'blur', 'wheel', 'wheel', 'propagate',
            'external', 'external', 'bump', 'turn',
            'down', 'down', 'down', 'down action', 'down input', 'down button', 'small move', 'move', 'move', 'move', 'move edge',
            'foreign move', 'frame', 'scroll list', 'up', 'up', 'foreign up', 'cancel']);
        const row = S.int(0, 11);
        if (op === 'button') {
            const title = S.pick(TITLES);
            steps.push(withState(`${title} ${row}`, (c) => {
                const rows = rowsIn(c);
                const b = rows.length ? rows[row % rows.length]!.querySelector(`[title="${title}"]`) : null;
                if (b) click(b); else log('no target', title);
            }));
        } else if (op === 'type' || op === 'focus type') {
            const kind = S.pick(['', 'abc', '0', '1', '-2', 'higher', 'higher', 'lower', 'lower', 'same', '15', '3.7', '007']);
            const k = S.int(1, 6);
            const focus = op === 'focus type';
            steps.push(withState(`${op} ${row} '${kind}'`, (c) => {
                const rows = rowsIn(c);
                const input = rows.length ? rows[row % rows.length]!.querySelector('input') : null;
                if (!input) { log('no target', 'type'); return; }
                if (focus) input.focus();
                const cur = Number(input.value) || 0;
                const value = kind === 'higher' ? String(cur + k) : kind === 'lower' ? String(cur - k) : kind === 'same' ? String(cur) : kind;
                changeValue(input, value);
            }));
        } else if (op === 'blur') {
            steps.push(withState('blur', () => { (document.activeElement as HTMLElement | null)?.blur?.(); }));
        } else if (op === 'wheel') {
            const deltaY = S.pick([-100, -1, 1, 100, 0]);
            steps.push(withState(`wheel ${row} ${deltaY}`, (c) => {
                const rows = rowsIn(c);
                fire(rows.length ? rows[row % rows.length]!.querySelector('input') : null, new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY }));
            }));
        } else if (op === 'propagate') {
            steps.push(withState('propagate', (c) => {
                const b = Array.from(c.querySelectorAll('div')).find((d) => d.children.length === 0 && d.textContent === 'Set all Self Repair systems');
                if (b) click(b); else log('no target', 'propagate');
            }));
        } else if (op === 'external') {
            // another view changes the queue: the next re-render syncs the inputs that are not focused
            const v = S.pick([-1, 0, 1, 4, 12]);
            steps.push(withState(`external ${row} ${v}`, (c) => {
                const rows = rowsIn(c);
                const pc = ctx().system.priorityChanges;
                if (!rows.length || !pc) { log('no target', 'external'); return; }
                pc[rows[row % rows.length]!.getAttribute('data-keyid')!] = v;
                ctx().bump?.();
            }));
        } else if (op === 'bump') {
            steps.push(withState('bump', () => ctx().bump?.()));
        } else if (op === 'turn') {
            const d = S.pick([-1, 1]);
            steps.push(withState(`turn ${d}`, () => { ctx().gamedata.turn += d; ctx().bump?.(); }));
        } else if (op === 'down' || op === 'down button') {
            const button = op === 'down' ? 0 : S.pick([1, 2]);
            const off = S.int(0, ROW_H - 1);
            steps.push(withState(`${op} ${row}+${off}`, (c) => pointerDownOn(c, row, off, button)));
        } else if (op === 'down action' || op === 'down input') {
            const title = S.pick(TITLES);
            steps.push(withState(`${op} ${row}`, (c) => {
                const rows = rowsIn(c);
                const r = rows.length ? rows[row % rows.length]! : null;
                fire(r ? r.querySelector(op === 'down input' ? 'input' : `[title="${title}"]`) : null, pointer('pointerdown', { pointerId: 1, clientY: 130 }));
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
            const to = S.pick([0, 1000, 15]);
            steps.push(withState(`scroll list ${to}`, (c) => { const list = listOf(c); if (list) list.scrollTop = to; else log('no target', 'scroll'); }));
        } else if (op === 'frame') {
            steps.push(frameStep());
        } else {
            const type = op === 'cancel' ? 'pointercancel' : 'pointerup';
            const pointerId = op === 'foreign up' ? 3 : 1;
            steps.push(withState(op, () => fire(window, pointer(type, { pointerId }))));
        }
    }
    return steps;
}

function leftListening(calls: unknown[][]): number {
    const on = new Set<string>();
    for (const e of calls) if (e[0] === 'listener') { if (e[1] === 'add') on.add(String(e[2])); else on.delete(String(e[2])); }
    return on.size;
}

// ── Tests ──────────────────────────────────────────────────────────────────────────────────────

describe('SelfRepairList', () => {
    it('queue building and order, every button, typing, wheel, propagate, docked units and the pointer drag', () => {
        const counts: Record<string, number> = {};
        const add = (k: string, n = 1) => { counts[k] = (counts[k] ?? 0) + n; };
        for (let seed = 0; seed < SEEDS; seed++) {
            const run = runRecorded({
                label: `queue ${seed}`, setup: randomSetup(9300 + seed), steps: randomSteps(93_000 + seed),
                rerender: (_tools, first) => ({ ...first.props, readOnly: seed % 3 === 0 ? !first.props.readOnly : first.props.readOnly })
            });
            expect(leftListening(run.calls), `queue ${seed}: listeners left`).toBe(0);
            for (const e of run.calls) {
                if (e[0] === 'call' && String(e[1]).endsWith('.setOverride')) {
                    add('setOverride');
                    const key = e[2];
                    if (typeof key === 'number') add('key number');
                    else if (String(key).startsWith('d')) add(String(key).includes('-') ? 'key docked crit' : 'key docked');
                    else if (String(key).includes('-')) add('key crit');
                    else add('key other string');
                    if (e[4] === -1) add('value -1');
                } else if (e[0] === 'call') add(String(e[1]));
                else if (e[0] === 'dispatched') add(`dispatched.${e[1]}${e[2] ? '.prevented' : ''}`);
                else if (e[0] === 'listener') add(`listener.${e[1]}`);
                else if (e[0] === 'raf' || e[0] === 'caf') add(String(e[0]));
            }
            // which steps wrote: setOverride calls between a step's state entry and the previous one
            let writes = 0;
            for (const e of run.calls) {
                if (e[0] === 'call' && String(e[1]).endsWith('.setOverride')) writes++;
                if (e[0] === 'state') {
                    if (writes) add('writes after ' + String(e[1]).split(' ')[0]);
                    writes = 0;
                }
            }
            // a propagate writes to a Self Repair other than the one shown
            const shownId = (run.calls.find((e) => e[0] === 'call' && e[1] === 'webglScene.customEvent') ?? [])[4];
            if (run.calls.some((e) => e[0] === 'call' && String(e[1]).endsWith('.setOverride') && shownId !== undefined && !String(e[1]).startsWith(`1/${shownId}.`))) add('propagated');
            add('errors', run.errors.length);
            for (const err of run.errors) add('error: ' + err.slice(0, 70));
            const text = run.snapshots.map((s) => snapshotText(s.dom)).join('|');
            for (const t of ['Manage Repair Queue', 'Repair Queue (view only)', 'No damaged systems', 'Set all Self Repair systems', 'Cost: 4', 'Scribe', 'Seeker']) if (text.includes(t)) add('text ' + t);
            const dom = JSON.stringify(run.snapshots.map((s) => s.dom));
            for (const css of ['color:#ff3333', 'color:#ffb833', 'color:#00b8e6', 'position:absolute', 'box-shadow', 'bottom:-1px', 'top:-2px']) if (dom.includes(css)) add('css ' + css);
            if (dom.includes('"style":"top:')) add('positioned');
            for (const s of run.snapshots) {
                const p = shownPriorities(s.dom);
                for (let i = 1; i < p.length; i++) if (p[i] === p[i - 1]) add('tied rows');
                if (p.length >= 6) add('long list');
            }
            const lastState = run.calls.findLastIndex((e) => e[0] === 'state');
            if (leftListening(run.calls.slice(0, lastState)) > 0) add('unmount mid-drag');
            if (run.calls.slice(lastState + 1).some((e) => e[0] === 'caf')) add('unmount mid-scroll');
        }
        report('queue', counts);
        for (const k of ['key number', 'key crit', 'key docked', 'key docked crit', 'value -1', 'propagated', 'unmount mid-drag', 'unmount mid-scroll', 'positioned']) expect(counts[k] ?? 0, k).toBeGreaterThanOrEqual(3);
        for (const t of ['Manage Repair Queue', 'Repair Queue (view only)', 'No damaged systems', 'Set all Self Repair systems', 'Cost: 4', 'Scribe', 'Seeker']) expect(counts['text ' + t] ?? 0, t).toBeGreaterThanOrEqual(3);
        for (const css of ['color:#ff3333', 'color:#ffb833', 'color:#00b8e6', 'position:absolute', 'box-shadow', 'bottom:-1px', 'top:-2px']) expect(counts['css ' + css] ?? 0, css).toBeGreaterThanOrEqual(3);
        expect(counts.setOverride ?? 0).toBeGreaterThanOrEqual(300);
        expect(counts['webglScene.customEvent'] ?? 0).toBeGreaterThanOrEqual(200);
        expect(counts['tied rows'] ?? 0).toBeGreaterThanOrEqual(200);
        expect(counts['long list'] ?? 0).toBeGreaterThanOrEqual(200);
        expect(counts.raf ?? 0).toBeGreaterThanOrEqual(10);
        expect(counts.caf ?? 0).toBeGreaterThanOrEqual(5);
        expect(counts['listener.add'] ?? 0).toBeGreaterThanOrEqual(60);
        expect(counts['dispatched.pointerdown.prevented'] ?? 0).toBeGreaterThanOrEqual(20);
        expect(counts['dispatched.pointerdown'] ?? 0).toBeGreaterThanOrEqual(10);
        expect(counts['dispatched.pointermove.prevented'] ?? 0).toBeGreaterThanOrEqual(20);
        // React's wheel listener is passive: preventDefault does nothing, the wheel still writes
        for (const k of ['Reset', 'Decrease', 'Increase', 'Move', 'type', 'focus', 'wheel', 'propagate', 'up']) expect(counts['writes after ' + k] ?? 0, 'writes after ' + k).toBeGreaterThanOrEqual(5);
        // ship.systems as a PHP map: propagate's for...of throws (both worlds); setOverride on a Self Repair without priorityChanges
        expect(counts.errors ?? 0).toBeLessThanOrEqual(25);
    });

    it('drops at the top, the middle, the end and on the same slot cascade the priorities', () => {
        const kinds: Record<string, number> = {};
        for (let seed = 0; seed < 24; seed++) {
            const n = [1, 2, 3, 4, 6, 8][seed % 6]!;
            const S = createRandom(94_000 + seed);
            const steps: Step[] = [withState('render', () => undefined)];
            for (let d = 0; d < 10; d++) {
                const from = S.int(0, n - 1);
                const off = S.int(0, ROW_H - 1);
                const y = S.pick([LIST_TOP - 10, LIST_TOP + 1, LIST_TOP + n * ROW_H + 5, LIST_TOP + S.int(0, n) * ROW_H + S.pick([0, 9, 10, 11, 19])]);
                steps.push(withState(`down ${from}+${off}`, (c) => pointerDownOn(c, from, off)));
                steps.push(withState(`move ${y}`, () => fire(window, pointer('pointermove', { pointerId: 1, clientY: y }))));
                if (S.chance(0.3)) steps.push(frameStep());
                steps.push(withState('up', () => fire(window, pointer('pointerup', { pointerId: 1 }))));
            }
            const run = runRecorded({ label: `drop ${seed}`, setup: plainSetup(9400 + seed, n), steps });
            // what each drop did: read the indicator from the DOM after the move, the writes after the up
            for (let i = 1; i < run.snapshots.length; i++) {
                if (!run.snapshots[i]!.label.startsWith('move')) continue;
                const dom = JSON.stringify(run.snapshots[i]!.dom);
                const kind = dom.includes('box-shadow') ? 'top' : dom.includes('bottom:-1px') ? 'end' : dom.includes('top:-2px') ? 'middle' : 'none';
                kinds[kind] = (kinds[kind] ?? 0) + 1;
            }
            let since = 0;
            for (const e of run.calls) {
                if (e[0] === 'call' && String(e[1]).endsWith('.setOverride')) since++;
                if (e[0] === 'state') {
                    if (e[1] === 'up') kinds[since ? (since > 1 ? 'cascade' : 'single write') : 'no write'] = (kinds[since ? (since > 1 ? 'cascade' : 'single write') : 'no write'] ?? 0) + 1;
                    since = 0;
                }
            }
        }
        report('drop', kinds);
        for (const k of ['top', 'end', 'middle', 'cascade', 'single write', 'no write']) expect(kinds[k] ?? 0, k).toBeGreaterThanOrEqual(5);
    });

    it('input sync: a typed value is kept while focused, replaced by the queue value once not', () => {
        const inputValues = (dom: unknown): string[] => {
            const out: string[] = [];
            const walk = (node: unknown) => {
                if (Array.isArray(node)) { node.forEach(walk); return; }
                if (!node || typeof node !== 'object') return;
                const n = node as Any;
                if (n.tag === 'input') out.push(n.value);
                if (n.children) walk(n.children);
            };
            walk(dom);
            return out;
        };
        for (let seed = 0; seed < 8; seed++) {
            const first = (c: HTMLElement) => rowsIn(c)[seed % 3]!.querySelector('input')!;
            const steps: Step[] = [
                withState('type -2', (c) => changeValue(first(c), '-2')),
                withState('focus type -3', (c) => { first(c).focus(); changeValue(first(c), '-3'); }),
                withState('external', () => ctx().bump?.()),
                withState('focus clear', (c) => { first(c).focus(); changeValue(first(c), ''); }),
                withState('blur', () => { (document.activeElement as HTMLElement | null)?.blur?.(); }),
                withState('bump', () => ctx().bump?.()),
                withState('type 7', (c) => changeValue(first(c), '7')),
                withState('focus type 30', (c) => { first(c).focus(); changeValue(first(c), '30'); }),
                withState('reset', (c) => click(rowsIn(c).find((r) => r.querySelector('input') === document.activeElement)!.querySelector('[title="Reset Default"]')!)),
                withState('blur', () => { (document.activeElement as HTMLElement | null)?.blur?.(); }),
                withState('bump', () => ctx().bump?.())
            ];
            const run = runRecorded({ label: `sync ${seed}`, setup: plainSetup(9500 + seed, 3 + (seed % 3)), steps });
            const at = (label: string, nth = 0) => inputValues(run.snapshots.filter((s) => s.label === label)[nth]!.dom);
            // not focused: a negative entry is synced straight back to the queue's value
            expect(at('type -2')).not.toContain('-2');
            // focused: the typed value stays, through a re-render too
            expect(at('focus type -3')).toContain('-3');
            expect(at('external')).toContain('-3');
            expect(at('focus clear')).toContain('');
            // blurred and re-rendered: the queue's values again
            expect(at('bump')).not.toContain('');
            expect(at('bump')).not.toContain('-3');
            // focused through a Reset: the typed 30 stays although the queue went back to the default
            expect(at('reset')).toContain('30');
            expect(at('bump', 1)).not.toContain('30');
        }
    });

    it('auto-scroll that the player has already scrolled to the end stops instead of re-dropping', () => {
        let frames = 0;
        for (let seed = 0; seed < 6; seed++) {
            const down = withState('down', (c) => fire(rowsIn(c)[0]!, pointer('pointerdown', { pointerId: 1, clientY: LIST_TOP + 5 })));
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
            runRecorded({ label: `scroll ${seed}`, setup: plainSetup(9600 + seed, 9), steps });
        }
        expect(frames).toBeGreaterThanOrEqual(6);
    });
});
