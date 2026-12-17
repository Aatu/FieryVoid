/**
 * React UI, system menus (Phase 4), group A: FiringModeSelector, PowerCapacitor, SystemActivation,
 * OfficersMenu and MinorThoughtPulsarMenu (.tsx) against recorded runs (data/recorded/reactSystemMenusA.*.json, recorded
 * while still compared with the legacy .js, so they hold what legacy did), through the component harness
 * (support/reactHarness.ts). Each run builds its own seeded stand-ins (systems shaped like the real
 * model classes: PowerCapacitor, ChameleonSensors, LightningArray, KirishiacOrbital, MinorThoughtPulsar)
 * and is driven by the same clicks, right-clicks, wheel turns and typing. Recorded: the rendered DOM
 * (styled classes as their CSS rules), the calls that leave the component (webglScene.customEvent,
 * weaponManager / shipManager.power / officers actions, doActivate / doDeactivate, updateBoostNotes),
 * whether each event reached the parent or had its default prevented, the final state of the props'
 * objects, and the errors React reports.
 */
import * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TsFiringModeSelector from '../../source/public/client-ts/UI/reactJs/system/FiringModeSelector';
import TsPowerCapacitor from '../../source/public/client-ts/UI/reactJs/system/PowerCapacitor';
import TsSystemActivation from '../../source/public/client-ts/UI/reactJs/system/SystemActivation';
import TsOfficersMenu from '../../source/public/client-ts/UI/reactJs/system/OfficersMenu';
import TsMinorThoughtPulsarMenu from '../../source/public/client-ts/UI/reactJs/system/MinorThoughtPulsarMenu';
import { createRandom } from './support/random';
import { expectRecordedForAll } from './support/recorded';
import {
    changeValue, runComponent, snapshotText,
    type ComponentRun, type ComponentScenario, type LogEntry, type Step, type WorldTools
} from './support/reactHarness';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Random = ReturnType<typeof createRandom>;

afterEach(() => vi.restoreAllMocks());

/** The world being run: steps (built once, shared by both worlds) reach its tools and state through this. */
let current: { tools: WorldTools; state: () => unknown } | undefined;
const world = () => {
    if (!current) throw new Error('no world');
    return current;
};

/**
 * A TS run, taken for the current test's recording. Error texts are recorded without `window.` (the TS port reads the
 * page globals as `window.X`, legacy as bare `X`), as the legacy comparison compared them.
 */
function runRecorded(ts: React.ComponentType<Any>, scenario: ComponentScenario): ComponentRun {
    const actual = runComponent(ts, scenario);
    taken.push({
        errors: actual.errors.map((e) => e.replace(/\bwindow\./g, '')), calls: actual.calls,
        snapshots: actual.snapshots.map((s) => ({ label: s.label, dom: stripBareHashes(s.dom) }))
    });
    return actual;
}

// ── Recordings ──────────────────────────────────────────────────────────────────────────────────

type RecordedRun = { errors: string[]; calls: unknown[]; snapshots: Array<{ label: string; dom: unknown }> };

/** The TS runs of the current test (errors, outgoing calls, DOM after each step: what the legacy comparison compared),
 *  recorded once it ends as `reactSystemMenusA.<describe>` (the describe's later tests get `.2`, `.3`... by position). */
const taken: RecordedRun[] = [];
afterEach(async (ctx) => {
    const runs = taken.splice(0);
    if (!runs.length) return;
    const suite = ctx.task.suite!;
    const index = suite.tasks.indexOf(ctx.task);
    const base = `reactSystemMenusA.${suite.name.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '')}`;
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

/**
 * A styled component whose rules are all conditional (OfficersMenu's SideButton when not lit) still gets
 * a generated class, but with no CSS rule the harness can't tell it from an ordinary class name, and the
 * hash differs between the builds. The only ordinary class these menus carry is the test's own `child`:
 * keep that and the canonicalised (`...{...}`) entries, drop the rest.
 */
function stripBareHashes(dom: unknown): unknown {
    if (Array.isArray(dom)) return dom.map(stripBareHashes);
    if (!dom || typeof dom !== 'object') return dom;
    const node = dom as { attrs?: Record<string, unknown>; children?: unknown[] };
    const attrs = { ...node.attrs };
    if (Array.isArray(attrs.class)) attrs.class = (attrs.class as string[]).filter((c) => c === 'child' || c.includes('{'));
    return { ...node, attrs, ...(node.children ? { children: node.children.map(stripBareHashes) } : {}) };
}

/**
 * The component inside a parent that logs the clicks reaching it, so a missing stopPropagation shows.
 * One wrapper per component, built once (a new type per render would remount).
 */
function wrapped(Component: React.ComponentType<Any>): React.ComponentType<Any> {
    return function Parent(props: Any) {
        const log = (type: string) => current?.tools.log.push(['parent', type]);
        return React.createElement('div', { onClick: () => log('click'), onContextMenu: () => log('contextmenu') },
            React.createElement(Component, props));
    };
}
const W = {
    ts: {
        FiringModeSelector: wrapped(TsFiringModeSelector), PowerCapacitor: wrapped(TsPowerCapacitor),
        SystemActivation: wrapped(TsSystemActivation), OfficersMenu: wrapped(TsOfficersMenu),
        MinorThoughtPulsarMenu: wrapped(TsMinorThoughtPulsarMenu)
    }
};

/** The component's own root (inside the Parent wrapper). */
const root = (c: HTMLElement): HTMLElement | null => (c.firstElementChild?.firstElementChild as HTMLElement | null) ?? null;

/** Dispatch a mouse / wheel event and log whether its default was prevented (an outcome the browser acts on). */
function fire(element: Element | null | undefined, type: string, init: Record<string, unknown> = {}) {
    if (!element) {
        world().tools.log.push(['no target', type]);
        return;
    }
    const options = { bubbles: true, cancelable: true, ...init };
    const event = type === 'wheel' ? new WheelEvent(type, options) : new MouseEvent(type, { ...options, button: type === 'contextmenu' ? 2 : 0 });
    const notPrevented = element.dispatchEvent(event);
    world().tools.log.push(['dispatched', type, !notPrevented]);
}

const stateStep: Step = { label: 'state', run: () => world().tools.log.push(['state', world().state()]) };
const rerenderSame = (_tools: WorldTools, first: { props: Record<string, unknown> }) => ({ ...first.props });

const count = (runs: ComponentRun[], pred: (entry: LogEntry) => boolean) =>
    runs.reduce((n, run) => n + run.calls.filter(pred).length, 0);
const calls = (path: string | RegExp) => (entry: LogEntry) =>
    entry[0] === 'call' && (typeof path === 'string' ? entry[1] === path : path.test(String(entry[1])));

// ── FiringModeSelector ──────────────────────────────────────────────────────────────────────────

const MODE_NAMES = ['Standard', 'Piercing', 'Raking', 'Sustained', 'Flash', 'Pulse', 'Overload', 'Dual-beam', 'X'];

function firingSystem(random: Random) {
    // Sometimes an inherited key, which for...in sees and hasOwnProperty must skip.
    const firingModes: Record<string, string> = Object.create(random.chance(0.3) ? { 9: 'Inherited' } : {});
    const keys = random.chance(0.5)
        ? Array.from({ length: random.int(1, 5) }, (_, i) => i + 1)
        : [...new Set(Array.from({ length: random.int(0, 5) }, () => random.int(0, 8)))];
    for (const key of keys) firingModes[key] = random.pick(MODE_NAMES);
    const modeLettersArray = random.chance(0.4)
        ? Object.fromEntries(keys.filter(() => random.chance(0.7)).map((k) => [k, random.pick([0, 1, 2, 4, 20])]))
        : undefined;
    return {
        id: random.int(1, 30), name: random.pick(['mediumLaser', 'twinArray', 'ionCannon']),
        firingMode: random.pick([1, '1', 2, '2', 3, '0', 5, undefined, '2x']),
        firingModes,
        modeLetters: random.pick([undefined, 0, 1, 2, 3, 10]),
        modeLettersArray,
        iconPath: random.pick([undefined, '', 'laser.png', 'special/twin.webp'])
    };
}

describe('FiringModeSelector', () => {
    it('modes, letters, icons, showModes and children; click and right-click reach weaponManager', () => {
        const runs: ComponentRun[] = [];
        let buttons = 0;
        let hiddenGrid = 0;
        for (let seed = 1; seed <= 60; seed++) {
            const random = createRandom(seed * 31 + 7);
            const showModes = random.pick([true, false, undefined, null, 0]);
            const withChild = random.chance(0.5);
            const steps: Step[] = Array.from({ length: 5 }, (_, i) => {
                const index = random.int(0, 6);
                const type = random.pick(['click', 'contextmenu']);
                const onChild = withChild && random.chance(0.2);
                return {
                    label: `${type} ${onChild ? 'child' : index} (${i})`,
                    run: (c: HTMLElement) => {
                        if (onChild) return fire(c.querySelector('span.child'), type);
                        const grid = root(c)?.lastElementChild;
                        const modes = grid ? Array.from(grid.children).filter((el) => el.tagName === 'DIV') : [];
                        fire(modes.length ? modes[index % modes.length] : grid, type);
                    }
                };
            });
            const run = runRecorded(W.ts.FiringModeSelector, {
                label: `FiringModeSelector ${seed}`,
                setup: (tools) => {
                    const r = createRandom(seed);
                    const ship = { id: r.int(1, 9), name: 'ship' };
                    const system = firingSystem(r);
                    current = { tools, state: () => system.firingMode };
                    const children = withChild
                        ? React.createElement('span', { className: 'child', onClick: tools.spy('child.onClick') }, 'self-intercept')
                        : undefined;
                    return {
                        props: { ship, system, showModes, children },
                        globals: {
                            weaponManager: {
                                onSetModeClicked: tools.spy('weaponManager.onSetModeClicked'),
                                onSetModeAllClicked: tools.spy('weaponManager.onSetModeAllClicked')
                            }
                        }
                    };
                },
                steps
            });
            runs.push(run);
            const dom = JSON.stringify(run.snapshots[0]?.dom);
            buttons += (dom.match(/Set mode:/g) ?? []).length;
            if (!dom.includes('Select Firing Mode')) hiddenGrid++;
            expect(run.errors).toEqual([]);
        }
        // Guards: both actions, the grid hidden and shown, the child clicked, the parent reached only from outside a mode.
        expect(count(runs, calls('weaponManager.onSetModeClicked'))).toBeGreaterThan(70);
        expect(count(runs, calls('weaponManager.onSetModeAllClicked'))).toBeGreaterThan(70);
        expect(count(runs, calls('child.onClick'))).toBeGreaterThan(8);
        expect(count(runs, (e) => e[0] === 'parent')).toBeGreaterThan(60);
        expect(buttons).toBeGreaterThan(100);
        expect(hiddenGrid).toBeGreaterThan(5);
        expect(hiddenGrid).toBeLessThan(40);
    });
});

// ── PowerCapacitor ──────────────────────────────────────────────────────────────────────────────

describe('PowerCapacitor', () => {
    it('petals (boost) and double recharge (activate) across phases, gated the same', () => {
        const runs: ComponentRun[] = [];
        for (let seed = 1; seed <= 60; seed++) {
            const random = createRandom(seed * 17 + 3);
            const steps: Step[] = Array.from({ length: 7 }, (_, i) => {
                const index = random.int(0, 3);
                return {
                    label: `click ${index} (${i})`,
                    run: (c: HTMLElement) => {
                        const all = root(c)?.querySelectorAll(':scope > div > div:nth-child(2) > div') ?? [];
                        fire(all.length ? all[index % all.length] : null, 'click');
                    }
                };
            });
            steps.push(stateStep);
            const run = runRecorded(W.ts.PowerCapacitor, {
                label: `PowerCapacitor ${seed}`,
                setup: (tools) => {
                    const r = createRandom(seed);
                    const gamephase = r.pick([1, 1, 1, 1, 1, 2, 3, -1, '1']);
                    const ship = { id: 3, name: 'vorlon' };
                    // PowerCapacitor's own gates use ==, the menu's boost gates ===.
                    const system: Any = {
                        id: r.int(1, 20), name: 'powerCapacitor',
                        boostable: r.pick([true, true, true, false, undefined, 1]),
                        active: r.pick([true, false, undefined, 1, 0]),
                        boost: r.pick([0, 0, 1, 2, undefined]),
                        maxBoost: r.pick([0, 2, 3, 5]),
                        canActivate() { return gamephase == 1 && !this.active; },
                        canDeactivate() { return gamephase == 1 && Boolean(this.active); },
                        doActivate: tools.spy('system.doActivate', function (this: Any) { this.active = true; }),
                        doDeactivate: tools.spy('system.doDeactivate', function (this: Any) { this.active = false; })
                    };
                    current = { tools, state: () => ({ active: system.active, boost: system.boost }) };
                    return {
                        props: { ship, system },
                        globals: {
                            gamedata: { gamephase },
                            webglScene: { customEvent: tools.spy('webglScene.customEvent') },
                            shipManager: {
                                power: {
                                    clickPlus: tools.spy('power.clickPlus', (_s: Any, sys: Any) => { sys.boost = (sys.boost | 0) + 1; }),
                                    clickMinus: tools.spy('power.clickMinus', (_s: Any, sys: Any) => { sys.boost = (sys.boost | 0) - 1; }),
                                    canBoost: (_s: Any, sys: Any) => (sys.boost | 0) < sys.maxBoost,
                                    getBoost: (sys: Any) => sys.boost
                                }
                            }
                        }
                    };
                },
                steps,
                rerender: rerenderSame
            });
            runs.push(run);
            expect(run.errors).toEqual([]);
        }
        expect(count(runs, calls('power.clickPlus'))).toBeGreaterThan(18);
        expect(count(runs, calls('power.clickMinus'))).toBeGreaterThan(12);
        expect(count(runs, calls('system.doActivate'))).toBeGreaterThan(35);
        expect(count(runs, calls('system.doDeactivate'))).toBeGreaterThan(40);
        expect(count(runs, calls('webglScene.customEvent'))).toBeGreaterThan(110);
        // and clicks that are gated off (disabled buttons still receive clicks)
        expect(count(runs, (e) => e[0] === 'parent')).toBeGreaterThan(count(runs, calls('webglScene.customEvent')) + 50);
    });
});

// ── SystemActivation ────────────────────────────────────────────────────────────────────────────

const KINDS = ['plain', 'weapon', 'toggle', 'orbital', 'chameleon', 'bare'] as const;
type Kind = typeof KINDS[number];

/** A system shaped like the class `kind` stands for; its gates read `phaseOk` (the world's phase answer). */
function activatable(tools: WorldTools, r: Random, kind: Kind, id: number, name: string, phaseOk: boolean): Any {
    const s: Any = { id, name, displayName: `${name} ${id}`, active: r.pick([true, false, false, undefined]) };
    const spyDo = (on: boolean | 'toggle') => function (this: Any) { this.active = on === 'toggle' ? !this.active : on; };
    const label = (text: string) => r.chance(0.85) ? function () { return text; } : function () { return ''; };
    if (kind === 'bare') {
        s.canActivate = r.pick([undefined, true, 'yes', 0]);
        s.canDeactivate = r.pick([undefined, true, 1]);
        if (r.chance(0.5)) s.weapon = true;
        return s;
    }
    if (kind === 'orbital') {
        s.singleActivationButton = true;
        s.activeEffective = r.chance(0.5);
        s.destroyed = r.chance(0.2);
        s.canActivate = function () { return phaseOk && !this.activeEffective; };
        s.canDeactivate = function () { return phaseOk && this.activeEffective && !this.destroyed; };
        s.getActivateLabel = label('Dock');
        s.getDeactivateLabel = label('Deploy');
        s.doActivate = tools.spy(`sys${id}.doActivate`, spyDo('toggle'));
        s.doDeactivate = tools.spy(`sys${id}.doDeactivate`, spyDo('toggle'));
        return s;
    }
    s.canActivate = function () { return phaseOk && !this.active; };
    s.canDeactivate = function () { return phaseOk && Boolean(this.active); };
    s.doActivate = tools.spy(`sys${id}.doActivate`, spyDo(true));
    s.doDeactivate = tools.spy(`sys${id}.doDeactivate`, spyDo(false));
    if (kind === 'weapon') s.weapon = r.pick([true, true, 1]);
    if (kind === 'toggle') {
        s.weapon = true;
        s.activationIsToggle = r.pick([true, true, 1]);
        s.getActivateLabel = label('Wide Beam');
        s.getDeactivateLabel = label('Normal Beam');
    }
    if (kind === 'chameleon') {
        s.activationMenuPurple = r.pick([true, true, 1]);
        if (r.chance(0.15)) s.weapon = true; // a weapon keeps its red, purple or not
        s.getActivateLabel = label('Disguised');
        s.getDeactivateLabel = label('Drop Disguise');
    }
    return s;
}

describe('SystemActivation', () => {
    it('every kind of activatable system: labels, single button, purple and weapon chrome, (de)activate one or all', () => {
        const runs: ComponentRun[] = [];
        const kindsSeen = new Set<string>();
        for (let seed = 1; seed <= 120; seed++) {
            const random = createRandom(seed * 13 + 5);
            const kind = KINDS[(seed - 1) % KINDS.length] as Kind;
            const steps: Step[] = Array.from({ length: 6 }, (_, i) => {
                const index = random.int(0, 1);
                const type = random.pick(['click', 'contextmenu', 'contextmenu']);
                return {
                    label: `${type} ${index} (${i})`,
                    run: (c: HTMLElement) => {
                        const all = root(c)?.querySelectorAll(':scope > div > div > div') ?? [];
                        fire(all.length ? all[index % all.length] : null, type);
                    }
                };
            });
            steps.push(stateStep);
            const run = runRecorded(W.ts.SystemActivation, {
                label: `SystemActivation ${seed} ${kind}`,
                setup: (tools) => {
                    const r = createRandom(seed);
                    const phaseOk = r.chance(0.8);
                    const name = r.pick(['orbital', 'chameleonSensors', 'lightningArray']);
                    let nextId = 100;
                    const system = activatable(tools, r, kind, 1, name, phaseOk);
                    // Same-name siblings (each gated on its own), other names, nameless ones.
                    const others = (): Any[] => Array.from({ length: r.int(0, 4) }, () => {
                        const roll = r.next();
                        const id = nextId++;
                        if (roll < 0.5) return activatable(tools, r, r.pick([kind, kind, 'plain', 'bare']), id, name, r.chance(0.8));
                        if (roll < 0.8) return activatable(tools, r, 'plain', id, 'other', true);
                        return { ...activatable(tools, r, 'plain', id, name, true), name: r.pick(['', undefined]) };
                    });
                    const flight = r.chance(0.35);
                    const all: Any[] = [];
                    let ship: Any;
                    if (flight) {
                        const fighters = Array.from({ length: r.int(1, 4) }, (_, i) => ({ id: 50 + i, name: 'fighter', systems: others() }));
                        (fighters[r.int(0, fighters.length - 1)] as Any).systems.push(system);
                        ship = { id: 9, name: 'flight', flight: true, systems: fighters };
                        for (const f of fighters) all.push(...f.systems);
                    } else {
                        const systems = [...others(), system, ...others()];
                        ship = { id: 9, name: 'ship', flight: r.pick([false, undefined]), systems };
                        all.push(...systems);
                    }
                    const firingOrder = r.pick([false, true, 'self', undefined, null]);
                    current = { tools, state: () => all.map((s) => [s.id, s.active]) };
                    return {
                        props: { ship, system },
                        globals: {
                            webglScene: { customEvent: tools.spy('webglScene.customEvent') },
                            weaponManager: { hasFiringOrder: (sh: Any, sys: Any) => (sh === ship && sys === system ? firingOrder : 'wrong') }
                        }
                    };
                },
                steps,
                rerender: rerenderSame
            });
            runs.push(run);
            expect(run.errors).toEqual([]);
            if (snapshotText(run.snapshots[0]?.dom)) kindsSeen.add(kind);
        }
        expect([...kindsSeen].sort()).toEqual([...KINDS].sort());
        // Guards: single and all activations; siblings reached by right-click (ids >= 100); prevented right-clicks.
        expect(count(runs, calls('sys1.doActivate'))).toBeGreaterThan(100);
        expect(count(runs, calls('sys1.doDeactivate'))).toBeGreaterThan(60);
        expect(count(runs, calls(/^sys1\d\d\.doActivate$/))).toBeGreaterThan(80);
        expect(count(runs, calls(/^sys1\d\d\.doDeactivate$/))).toBeGreaterThan(50);
        expect(count(runs, calls('webglScene.customEvent'))).toBeGreaterThan(200);
        expect(count(runs, (e) => e[0] === 'dispatched' && e[1] === 'contextmenu' && e[2] === true)).toBeGreaterThan(300);
        expect(count(runs, (e) => e[0] === 'no target')).toBeGreaterThan(10);
    });
});

// ── OfficersMenu ────────────────────────────────────────────────────────────────────────────────

describe('OfficersMenu', () => {
    it('movable officers, pending orders and side switches: move, cancel and switch reach officers', () => {
        const runs: ComponentRun[] = [];
        let sideRows = 0;
        let orderedRows = 0;
        for (let seed = 1; seed <= 80; seed++) {
            const random = createRandom(seed * 19 + 11);
            const steps: Step[] = Array.from({ length: 4 }, (_, i) => {
                const index = random.int(0, 7);
                return {
                    label: `click ${index} (${i})`,
                    run: (c: HTMLElement) => {
                        const all = root(c)?.querySelectorAll('[title]') ?? [];
                        fire(all.length ? all[index % all.length] : root(c), 'click');
                    }
                };
            });
            steps.push(stateStep);
            const run = runRecorded(W.ts.OfficersMenu, {
                label: `OfficersMenu ${seed}`,
                setup: (tools) => {
                    const r = createRandom(seed);
                    const system = { id: r.int(1, 12), name: 'post' };
                    const entries = Array.from({ length: r.int(0, 4) }, () => {
                        const id = r.pick([1, 2, 3, 7, 'expertGunner']);
                        const post = r.pick([system.id, system.id, String(system.id), 40]);
                        const entry: Any = { id, post, targets: [21, 22, 23].filter(() => r.chance(0.7)) };
                        if (r.chance(0.4)) {
                            const mine = { id, name: r.pick(['Port', 'Fwd']), current: true };
                            const other = { id: r.pick([8, 9]), name: r.pick(['Starboard', 'Aft']), current: false };
                            entry.sides = r.chance(0.5) ? [mine, other] : [other, mine];
                        }
                        return entry;
                    });
                    const ship: Any = {
                        id: 4, name: 'ship', picking: null,
                        officerTransfers: entries.filter(() => r.chance(0.45)).map((e) => ({ id: e.id, from: e.post, to: r.pick([21, 22, e.post]) }))
                    };
                    const turn = r.int(1, 12);
                    const officers = {
                        currentTurn: () => turn,
                        movableOn: (sh: Any, systemId: Any) => (sh === ship && systemId === system.id ? entries : []),
                        transferOf: (sh: Any, entry: Any) => (sh.officerTransfers as Any[]).find((o) => o.id === entry.id && String(o.from) === String(entry.post)) ?? null,
                        sideChoices: (_sh: Any, entry: Any) => entry.sides ?? null,
                        label: (id: Any, sh: Any) => (sh === ship ? `Officer ${id}` : 'wrong ship'),
                        systemName: (_sh: Any, id: Any) => `System #${id}`,
                        startPick: tools.spy('officers.startPick', (_sh: Any, entry: Any) => { ship.picking = entry.id; }),
                        cancelTransfer: tools.spy('officers.cancelTransfer', (_sh: Any, entry: Any) => {
                            ship.officerTransfers = ship.officerTransfers.filter((o: Any) => !(o.id === entry.id && String(o.from) === String(entry.post)));
                        }),
                        setTransfer: tools.spy('officers.setTransfer', (_sh: Any, entry: Any, to: Any) => {
                            ship.officerTransfers = [...ship.officerTransfers, { id: entry.id, from: entry.post, to }];
                        })
                    };
                    current = { tools, state: () => ({ transfers: ship.officerTransfers, picking: ship.picking }) };
                    return { props: { ship, system }, globals: { officers, webglScene: { customEvent: tools.spy('webglScene.customEvent') } } };
                },
                steps,
                rerender: rerenderSame
            });
            runs.push(run);
            expect(run.errors).toEqual([]);
            const dom = JSON.stringify(run.snapshots[0]?.dom);
            sideRows += (dom.match(/weapons/g) ?? []).length;
            orderedRows += (dom.match(/Keep him at this post|Switching to/g) ?? []).length;
        }
        expect(count(runs, calls('officers.startPick'))).toBeGreaterThan(50);
        expect(count(runs, calls('officers.cancelTransfer'))).toBeGreaterThan(45);
        expect(count(runs, calls('officers.setTransfer'))).toBeGreaterThan(20);
        expect(count(runs, calls('webglScene.customEvent'))).toBe(count(runs, calls('officers.startPick')));
        // side clicks that change nothing (the lit side with no order, the other with one) still stop at the menu
        expect(count(runs, (e) => e[0] === 'dispatched' && e[2] === true)).toBeGreaterThan(
            count(runs, calls(/^officers\.(startPick|cancelTransfer|setTransfer)$/)) + 5);
        expect(sideRows).toBeGreaterThan(100);
        expect(orderedRows).toBeGreaterThan(40);
    });
});

// ── MinorThoughtPulsarMenu ──────────────────────────────────────────────────────────────────────

describe('MinorThoughtPulsarMenu', () => {
    const TYPED = ['+20%', '15', 'abc', '', '7', '1e3', '-5', '+100', '3.5', '2', '10', '8', '+9', '4'];

    it('steps, wheel and typing allocate within the thrust budget and the shot cap, synced across the flight', () => {
        const runs: ComponentRun[] = [];
        let notMine = 0;
        for (let seed = 1; seed <= 100; seed++) {
            const random = createRandom(seed * 23 + 1);
            const steps: Step[] = Array.from({ length: 8 }, (_, i) => {
                const row = random.int(0, 2);
                const action = random.pick(['minus', 'plus', 'plus', 'wheelUp', 'wheelDown', 'type']);
                const typed = random.pick(TYPED);
                const deltaY = action === 'wheelUp' ? -random.int(1, 100) : random.pick([40, 0, 3]);
                return {
                    label: `${action} row ${row}${action === 'type' ? ` "${typed}"` : ''} (${i})`,
                    run: (c: HTMLElement) => {
                        const rowEl = root(c)?.children[2 + row];
                        if (!rowEl) return fire(null, action);
                        if (action === 'minus') fire(rowEl.children[1], 'click');
                        else if (action === 'plus') fire(rowEl.children[3], 'click');
                        else if (action === 'type') changeValue(rowEl.children[2] as HTMLInputElement, typed);
                        else fire(rowEl.children[2], 'wheel', { deltaY });
                    }
                };
            });
            steps.unshift(stateStep);
            steps.push(stateStep);
            const run = runRecorded(W.ts.MinorThoughtPulsarMenu, {
                label: `MinorThoughtPulsarMenu ${seed}`,
                setup: (tools) => {
                    const r = createRandom(seed);
                    const spare = r.pick([0, 2, 3, 6, 9, 12, 16, 30]);
                    const fallbackThrust = r.pick([0, 4, 9, 15]);
                    const withMax = r.chance(0.6);
                    const withSpare = r.chance(0.6);
                    let nextId = 1;
                    const pulsar = (): Any => {
                        const id = nextId++;
                        const p: Any = {
                            id, name: 'MinorThoughtPulsar',
                            guns: r.pick([1, 1, 2, 3, undefined]),
                            hitBoost5: r.pick([0, 0, 5, 10, 15, undefined, 7]),
                            shotBoost: r.pick([0, 0, 1, 2, undefined]),
                            dmgBoost5: r.pick([0, 5, 10, 15, undefined])
                        };
                        if (withMax) p.getMaxSteps = (sh: Any) => (sh ? Math.floor(spare / 3) : -1);
                        if (withSpare) p.getSpareThrust = (sh: Any) => (sh ? spare : -1);
                        if (r.chance(0.85)) p.updateBoostNotes = tools.spy(`pulsar${id}.updateBoostNotes`);
                        return p;
                    };
                    const system = pulsar();
                    const fighters: Any[] = Array.from({ length: r.int(1, 4) }, (_, i) => ({
                        id: 50 + i, name: 'mindrider',
                        systems: [r.chance(0.8) ? pulsar() : { id: 90 + i, name: 'Particle' }, { id: 70 + i, name: 'Particle', hitBoost5: 0 }]
                    }));
                    if (r.chance(0.9)) (fighters[0] as Any).systems.unshift(system); // else: a pulsar outside the flight
                    if (r.chance(0.2)) fighters.push(null, { id: 60, name: 'bare' });
                    const ship = { id: 7, name: 'flight', flight: true, systems: fighters };
                    const mine = r.chance(0.9);
                    const pulsars = fighters.flatMap((f) => (f?.systems ?? []).filter((w: Any) => w.name === 'MinorThoughtPulsar'));
                    if (!pulsars.includes(system)) pulsars.unshift(system);
                    current = { tools, state: () => pulsars.map((p: Any) => [p.id, p.hitBoost5, p.shotBoost, p.dmgBoost5]) };
                    return {
                        props: { ship, system },
                        globals: {
                            gamedata: { isMyShip: (sh: Any) => (sh === ship ? mine : 'wrong') },
                            webglScene: { customEvent: tools.spy('webglScene.customEvent') },
                            shipManager: { movement: { getRemainingEngineThrust: (sh: Any) => (sh === ship ? fallbackThrust : -1) } }
                        }
                    };
                },
                steps,
                rerender: rerenderSame
            });
            runs.push(run);
            expect(run.errors).toEqual([]);
            if (!run.calls.some(calls('webglScene.customEvent'))) notMine++;
        }
        expect(count(runs, calls('webglScene.customEvent'))).toBeGreaterThan(500);
        expect(count(runs, calls('pulsar1.updateBoostNotes'))).toBeGreaterThan(400);
        expect(count(runs, calls(/^pulsar[2-9]\.updateBoostNotes$/))).toBeGreaterThan(800);
        expect(count(runs, (e) => e[0] === 'dispatched' && e[1] === 'wheel')).toBeGreaterThan(180);
        expect(notMine).toBeGreaterThan(3);
        expect(notMine).toBeLessThan(30);
        // allocations really move: final states differ from the first across most runs
        const moved = runs.filter((run) => {
            const states = run.calls.filter((e) => e[0] === 'state');
            return JSON.stringify(states[0]) !== JSON.stringify(states[states.length - 1]);
        });
        expect(moved.length).toBeGreaterThan(75);
    });

    it('no system renders nothing', () => {
        const run = runRecorded(TsMinorThoughtPulsarMenu, {
            label: 'no system', setup: () => ({ props: { ship: { id: 1, name: 's', systems: [] }, system: null } })
        });
        expect(run.snapshots[0]?.dom).toEqual([]);
    });
});
