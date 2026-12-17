/**
 * React UI, system menus C (Phase 4): GraviticAugmenterMenu, SystemPowerSettings and JumpEngineMenu,
 * (.tsx) against recorded runs (data/recorded/reactSystemMenusC.*.json, recorded while still compared
 * with the legacy .js, so they hold what legacy did), through the component harness
 * (support/reactHarness.ts).
 *
 * GraviticAugmenterMenu and JumpEngineMenu get the REAL classes (the ported GraviticAugmenter from
 * supportWeapons.js, JumpEngine from baseSystems.js, loaded once); each run builds its own instances from the
 * seed, and the classes and menus read its gamedata / shipManager / weaponManager / webglScene from the jsdom window. SystemPowerSettings
 * reads only fields and shipManager.power, so it gets seeded stand-ins shaped like the systems it is
 * opened for (reactor, jump engine, scanner, weapons, Thirdspace shield, capacitor ...), with a power
 * model whose clickMinus really lowers the boost (the menu's boost-clearing loop depends on it).
 *
 * Recorded: the rendered DOM after every step, the calls that leave the menu (webglScene.customEvent,
 * shipManager.power actions, weaponManager.selectWeapon / unSelectWeapon / removeFiringOrder, the
 * systems' do* / set* / updateRotationNotes - logged from the prototypes), whether each event reached
 * the parent or had its default prevented, the state of the props' objects after every step, a re-render
 * with the same props, and the errors React reports. Render-time questions are not outcomes.
 */
import * as React from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import TsGravitic from '../../source/public/client-ts/UI/reactJs/system/GraviticAugmenterMenu';
import TsPower from '../../source/public/client-ts/UI/reactJs/system/SystemPowerSettings';
import TsJump from '../../source/public/client-ts/UI/reactJs/system/JumpEngineMenu';
import { MODEL_FILES, digest } from './support/classFiles';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createRandom } from './support/random';
import { expectRecordedForAll } from './support/recorded';
import {
    runComponent, snapshotText,
    type ComponentRun, type ComponentScenario, type LogEntry, type Step, type WorldTools
} from './support/reactHarness';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;

const ME = 1;

/** The world being run: the prototypes' loggers and the steps reach its tools and state through this. */
let current: { tools: WorldTools; state: () => unknown } | undefined;
const world = () => {
    if (!current) throw new Error('no world');
    return current;
};

let W: Any;

const tagOf = (sys: Any): string => (sys && typeof sys === 'object' ? `${sys.ship?.id}/${sys.id}` : String(sys));

/** The actions the menus take on the real classes, logged from the prototypes (with their arguments). */
const LOGGED: Record<string, string[]> = {
    GraviticAugmenter: ['setFiringMode', 'doActivate', 'doDeactivate', 'updateRotationNotes'],
    JumpEngine: ['doActivate', 'doDeactivate', 'setAbductionPowerLevel']
};

beforeAll(() => {
    W = window; // the ported classes look each other up on window (instanceof, base classes), as on the page
    // the one mathlib member the classes use (GraviticAugmenter), read from the window
    W.mathlib = {
        arrayIsEmpty(array: Any) {
            for (const _ in array) return false;
            return true;
        }
    };
    loadPortedFiles([...MODEL_FILES, 'client/model/system/baseSystems.js', 'client/model/weapon/supportWeapons.js', 'client/model/weapon/antimatter.js'], W);
    for (const [cls, methods] of Object.entries(LOGGED)) {
        const proto = W[cls].prototype;
        for (const m of methods) {
            const original = proto[m];
            proto[m] = function (this: Any, ...args: Any[]) {
                const result = original.apply(this, args);
                current?.tools.log.push(['call', `${tagOf(this)}.${m}`, ...args, '->', result === undefined ? 'undefined' : result]);
                return result;
            };
        }
    }
});

afterEach(() => {
    vi.restoreAllMocks();
    current = undefined;
});

/** A TS run, taken for the current test's recording (error texts without the TS port's `window.`, as the legacy
 *  comparison compared them: legacy said bare `X`). */
function runRecorded(ts: React.ComponentType<Any>, scenario: ComponentScenario): ComponentRun {
    const actual = runComponent(ts, scenario);
    taken.push({
        errors: actual.errors.map((e) => e.replace(/\bwindow\./g, '')), calls: actual.calls,
        snapshots: actual.snapshots.map((s) => ({ label: s.label, dom: s.dom }))
    });
    return actual;
}

// ── Recordings ──────────────────────────────────────────────────────────────────────────────────

type RecordedRun = { errors: string[]; calls: unknown[]; snapshots: Array<{ label: string; dom: unknown }> };

/** The TS runs of the current test (errors, outgoing calls, DOM after each step: what the legacy comparison compared),
 *  recorded once it ends as `reactSystemMenusC.<describe>` (the describe's later tests get `.2`, `.3`... by position). */
const taken: RecordedRun[] = [];
afterEach(async (ctx) => {
    const runs = taken.splice(0);
    if (!runs.length) return;
    const suite = ctx.task.suite!;
    const index = suite.tasks.indexOf(ctx.task);
    const base = `reactSystemMenusC.${suite.name.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '')}`;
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

/** The component inside a parent that logs the events reaching it, so a missing stopPropagation shows. */
function wrapped(Component: React.ComponentType<Any>): React.ComponentType<Any> {
    return function Parent(props: Any) {
        const log = (type: string) => current?.tools.log.push(['parent', type]);
        return React.createElement('div', { onClick: () => log('click'), onContextMenu: () => log('contextmenu') },
            React.createElement(Component, props));
    };
}
const C = {
    ts: { Gravitic: wrapped(TsGravitic), Power: wrapped(TsPower), Jump: wrapped(TsJump) }
};

/** Dispatch a mouse event and log whether its default was prevented (an outcome the browser acts on). */
function fire(element: Element | null | undefined, type: string) {
    if (!element) {
        world().tools.log.push(['no target', type]);
        return;
    }
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: type === 'contextmenu' ? 2 : 0 });
    const notPrevented = element.dispatchEvent(event);
    world().tools.log.push(['dispatched', type, !notPrevented]);
}

/** Every leaf element the menu rendered (buttons, labels, values, notes): the things a player can click. */
const leaves = (c: HTMLElement): Element[] => {
    const menu = c.firstElementChild;
    return menu ? Array.from(menu.querySelectorAll('*')).filter((el) => el.childElementCount === 0) : [];
};

/** A random click (or right-click) on leaf `index` (modulo what is there), then the state. */
function clickSteps(random: Rand, n: number, types: string[] = ['click']): Step[] {
    return Array.from({ length: n }, (_, i) => {
        const index = random.int(0, 9);
        const type = random.pick(types);
        return {
            label: `${type} ${index} (${i})`,
            run: (c: HTMLElement) => {
                const all = leaves(c);
                fire(all.length ? all[index % all.length] : null, type);
                world().tools.log.push(['state', world().state()]);
            }
        };
    });
}

/** A guard: `value` must exceed `min` (MENUS_C_GUARDS=1 prints each one, to set them against the baseline). */
function guard(label: string, value: number, min: number) {
    if (process.env.MENUS_C_GUARDS) process.stderr.write(`guard ${value} > ${min}: ${label}\n`);
    expect.soft(value, label).toBeGreaterThan(min);
}

const rerenderSame = (_tools: WorldTools, first: { props: Record<string, unknown> }) => ({ ...first.props });

const count = (runs: ComponentRun[], pred: (entry: LogEntry) => boolean) =>
    runs.reduce((n, run) => n + run.calls.filter(pred).length, 0);
const calls = (path: string | RegExp) => (entry: LogEntry) =>
    entry[0] === 'call' && (typeof path === 'string' ? entry[1] === path : path.test(String(entry[1])));
const eventNamed = (name: string) => (entry: LogEntry) => entry[0] === 'call' && entry[1] === 'webglScene.customEvent' && (entry[2] as unknown[])[0] === name;
const allText = (run: ComponentRun) => run.snapshots.map((s) => snapshotText(s.dom)).join('|');

/** A weaponManager stand-in: a selection, and orders kept on the weapons themselves. */
function makeWeaponManager(tools: WorldTools, turn: () => number, selected: Set<unknown>) {
    return {
        isSelectedWeapon: (sys: Any) => selected.has(sys),
        selectWeapon: tools.spy('weaponManager.selectWeapon', (_ship: Any, sys: Any) => { if (!sys.autoFireOnly) selected.add(sys); }),
        unSelectWeapon: tools.spy('weaponManager.unSelectWeapon', (_ship: Any, sys: Any) => { selected.delete(sys); }),
        hasFiringOrder: (_ship: Any, sys: Any) => Array.from(sys.fireOrders ?? []).some((fo: Any) => fo.turn == turn()),
        removeFiringOrder: tools.spy('weaponManager.removeFiringOrder', (_ship: Any, sys: Any) => {
            for (let i = sys.fireOrders.length - 1; i >= 0; i--) if (sys.fireOrders[i].turn == turn()) sys.fireOrders.splice(i, 1);
        })
    };
}

// ── GraviticAugmenterMenu ──────────────────────────────────────────────────────────────────────

const GA_MODES = { 1: 'Matter Weapon Enhancement', 2: 'Warrior Enhancement', 3: 'Gravity Shifting' };

describe('GraviticAugmenterMenu', () => {
    it('Initial Orders modes 1/2 (mode 3 reset), arrows, activate, target warrior; Pre-Firing engage and rotations; other phases null', () => {
        const runs: ComponentRun[] = [];
        const SEEDS = 200;
        for (let seed = 1; seed <= SEEDS; seed++) {
            const random = createRandom(seed * 41 + 11);
            const steps = clickSteps(random, random.int(3, 7));
            const run = runRecorded(C.ts.Gravitic, {
                label: `Gravitic ${seed}`,
                setup: (tools) => {
                    const r = createRandom(seed);
                    const phase = r.pick([1, 1, 1, 1, 5, 5, 5, 5, 2, 3, -1, '1', '5']);
                    const turn = r.int(1, 5);
                    const mine = r.chance(0.8);
                    const ship: Any = { id: 1, name: 'Shokos', userid: mine ? ME : 2, team: 1, systems: [] };
                    // Sometimes a mode missing: no name for 2, or no mode 1 to fall back to (a mode 3 then stays 3 in Initial Orders).
                    const modes: Any = r.pick([{ ...GA_MODES }, { ...GA_MODES }, { ...GA_MODES }, { ...GA_MODES }, { ...GA_MODES }, { ...GA_MODES },
                        { 1: GA_MODES[1], 3: GA_MODES[3] }, { 2: GA_MODES[2], 3: GA_MODES[3] }]);
                    const json: Any = {
                        id: 5, name: 'graviticAugmenter', displayName: 'Gravitic Augmenter', maxhealth: 6, data: {},
                        firingModes: modes, firingMode: r.pick([1, 1, 2, 2, 3, '1', '2', 3]), defaultShots: 1,
                        autoFireOnlyArray: { 1: true, 2: false, 3: false },
                        fireOrders: []
                    };
                    if (r.chance(0.5)) json.rotationDirection = r.pick([1, 2, '2', 0]);
                    if (r.chance(0.5)) json.rotationAmount = r.pick([1, 2, '2', 0]);
                    if (r.chance(0.3)) {
                        json.fireOrders.push({
                            id: 'o1', type: phase == 5 ? 'prefiring' : 'ballistic', weaponid: 5, shooterid: 1, turn: r.chance(0.85) ? turn : turn - 1,
                            firingMode: r.pick([1, 2, 3]), notes: ''
                        });
                    }
                    const system = new W.GraviticAugmenter(json, ship);
                    ship.systems.push(system);
                    const selected = new Set<unknown>();
                    if (r.chance(0.3)) selected.add(system);
                    const gamedata = { gamephase: phase, turn, isMyShip: (s: Any) => s?.userid === ME };
                    const globals = {
                        gamedata,
                        webglScene: { customEvent: tools.spy('webglScene.customEvent') },
                        weaponManager: makeWeaponManager(tools, () => turn, selected),
                        shipManager: { getShipPosition: () => ({ q: 3, r: -2 }) }
                    };
                    Object.assign(W, globals);
                    if (r.chance(0.5)) system.initializationUpdate();
                    current = {
                        tools,
                        state: () => [
                            digest({ ...system, ship: undefined }), selected.has(system)
                        ]
                    };
                    return { props: { ship, system }, globals };
                },
                steps,
                rerender: rerenderSame
            });
            runs.push(run);
        }
        const texts = runs.map(allText);
        // Guards: every branch rendered, every action taken, nothing thrown, phases rendering null.
        const has = (s: string) => texts.filter((t) => t.includes(s)).length;
        guard("has('Matter Weapon Enhancement')", has('Matter Weapon Enhancement'), 15);
        guard("has('Warrior Enhancement')", has('Warrior Enhancement'), 15);
        guard("has('Target friendly Warrior')", has('Target friendly Warrior'), 15);
        guard("has('Activate')", has('Activate'), 15);
        guard("has('Engage Gravity Shifting')", has('Engage Gravity Shifting'), 8);
        guard("has('Gravity Shift Settings')", has('Gravity Shift Settings'), 15);
        guard('rendered nothing', texts.filter((t) => t.replace(/\|/g, '') === '').length, 5);
        guard("count(runs, calls('1/5.setFiringMode'))", count(runs, calls('1/5.setFiringMode')), 40);
        guard("count(runs, calls('1/5.doActivate'))", count(runs, calls('1/5.doActivate')), 5);
        guard("count(runs, calls('1/5.updateRotationNotes'))", count(runs, calls('1/5.updateRotationNotes')), 30);
        guard("count(runs, calls('weaponManager.selectWeapon'))", count(runs, calls('weaponManager.selectWeapon')), 5);
        guard("count(runs, calls('weaponManager.unSelectWeapon'))", count(runs, calls('weaponManager.unSelectWeapon')), 0);
        guard("count(runs, eventNamed('CloseSystemInfo'))", count(runs, eventNamed('CloseSystemInfo')), 20);
        guard("count(runs, eventNamed('SystemDataChanged'))", count(runs, eventNamed('SystemDataChanged')), 100);
        guard('events reaching the parent', count(runs, (e) => e[0] === 'parent'), 200);
        expect(runs.reduce((n, run) => n + run.errors.length, 0)).toBe(0);
    });
});

// ── SystemPowerSettings ────────────────────────────────────────────────────────────────────────

const POWER_NAMES = ['laser', 'laser', 'reactor', 'reactor', 'jumpEngine', 'jumpEngine', 'jumpEngine', 'scanner', 'engine',
    'ThirdspaceShieldGenerator', 'powerCapacitor', 'PowerCapacitor'];

describe('SystemPowerSettings', () => {
    it('online/offline (and right-click all), boost stepper vs Self-Destruct / Jump to Hyperspace / Extra Charging, overcharge', () => {
        const runs: ComponentRun[] = [];
        const SEEDS = 320;
        for (let seed = 1; seed <= SEEDS; seed++) {
            const random = createRandom(seed * 23 + 5);
            const steps = clickSteps(random, random.int(3, 8), ['click', 'click', 'contextmenu']);
            const run = runRecorded(C.ts.Power, {
                label: `Power ${seed}`,
                setup: (tools) => {
                    const r = createRandom(seed);
                    const phase = r.pick([1, 1, 1, 1, 1, 1, 1, 2, 3, '1']);
                    const name = r.pick(POWER_NAMES);
                    const ship: Any = { id: 2, name: 'Omega' };
                    const isScanner = name === 'scanner' || r.chance(0.1);
                    const system: Any = {
                        id: r.int(3, 6), name,
                        boostable: r.pick([true, true, true, false, undefined, 1]),
                        canOffLine: r.pick([true, false, undefined]),
                        powerReq: r.pick([0, 0, 1, 3]),
                        powerLocked: r.chance(0.15),
                        weapon: r.pick([true, true, false, undefined]),
                        overloadable: r.pick([true, true, false, undefined]),
                        overloadshots: r.pick([0, 0, 1, 2, 3]),
                        extraoverloadshots: r.pick([0, 1, 2, 3]),
                        isScanner: () => isScanner
                    };
                    if (seed % 5 === 0) Object.assign(system, { weapon: true, overloadable: true, boostable: false, canOffLine: false, powerReq: 0 }); // the Overcharge row alone
                    if (name === 'jumpEngine' && r.chance(0.6)) {
                        const max = r.pick([0, 1, 2, 3]);
                        system.getChargeBoostMax = () => max;
                    }
                    const highestSensors = r.pick([system.id, system.id, 99]);
                    const p: Any = {
                        offline: r.chance(0.35), forced: r.chance(0.15), vortexLocked: r.chance(0.1),
                        boost: r.pick([0, 0, 0, 1, 2, 3]), maxBoost: r.pick([0, 1, 2, 3, 4]), overloading: r.chance(0.3),
                        firingOrder: r.chance(0.15)
                    };
                    const officers = r.pick([undefined, undefined, { mayShunt: () => true }, { mayShunt: () => false }]);
                    const power = {
                        isOffline: () => p.offline,
                        isForcedOffline: () => p.forced,
                        isVortexLockedOffline: () => p.vortexLocked,
                        getBoost: () => p.boost,
                        canBoost: () => p.boost < p.maxBoost,
                        isOverloading: () => p.overloading,
                        getHighestSensorsId: () => highestSensors,
                        onOnlineClicked: tools.spy('power.onOnlineClicked', () => { p.offline = false; }),
                        onlineAll: tools.spy('power.onlineAll', () => { p.offline = false; }),
                        onOfflineClicked: tools.spy('power.onOfflineClicked', () => { p.offline = true; }),
                        offlineAll: tools.spy('power.offlineAll', () => { p.offline = true; }),
                        clickPlus: tools.spy('power.clickPlus', () => { p.boost++; }),
                        clickMinus: tools.spy('power.clickMinus', () => { p.boost--; }),
                        onOverloadClicked: tools.spy('power.onOverloadClicked', () => { p.overloading = true; }),
                        onStopOverloadClicked: tools.spy('power.onStopOverloadClicked', () => { p.overloading = false; })
                    };
                    current = { tools, state: () => ({ ...p }) };
                    return {
                        props: { ship, system },
                        globals: {
                            gamedata: { gamephase: phase },
                            officers,
                            shipManager: { power },
                            weaponManager: { hasFiringOrder: () => p.firingOrder },
                            webglScene: { customEvent: tools.spy('webglScene.customEvent') }
                        }
                    };
                },
                steps,
                rerender: rerenderSame
            });
            runs.push(run);
        }
        const texts = runs.map(allText);
        const has = (s: string) => texts.filter((t) => t.includes(s)).length;
        guard("has('Power Settings')", has('Power Settings'), 60);
        guard("has('Boost Level')", has('Boost Level'), 10);
        guard("has('Self-Destruct')", has('Self-Destruct'), 3);
        guard("has('Jump to Hyperspace')", has('Jump to Hyperspace'), 3);
        guard("has('Extra Charging')", has('Extra Charging'), 2);
        guard("has('Overcharge')", has('Overcharge'), 10);
        guard('rendered nothing', texts.filter((t) => t.replace(/\|/g, '') === '').length, 30);
        guard("count(runs, calls('power.onOnlineClicked'))", count(runs, calls('power.onOnlineClicked')), 5);
        guard("count(runs, calls('power.onlineAll'))", count(runs, calls('power.onlineAll')), 3);
        guard("count(runs, calls('power.onOfflineClicked'))", count(runs, calls('power.onOfflineClicked')), 5);
        guard("count(runs, calls('power.offlineAll'))", count(runs, calls('power.offlineAll')), 3);
        guard("count(runs, calls('power.clickPlus'))", count(runs, calls('power.clickPlus')), 10);
        guard("count(runs, calls('power.clickMinus'))", count(runs, calls('power.clickMinus')), 15);
        guard("count(runs, calls('power.onOverloadClicked'))", count(runs, calls('power.onOverloadClicked')), 5);
        guard("count(runs, calls('power.onStopOverloadClicked'))", count(runs, calls('power.onStopOverloadClicked')), 3);
        guard('right-clicks prevented', count(runs, (e) => e[0] === 'dispatched' && e[1] === 'contextmenu' && e[2] === true), 10);
        guard('right-clicks not prevented', count(runs, (e) => e[0] === 'dispatched' && e[1] === 'contextmenu' && e[2] === false), 10);
        expect(runs.reduce((n, run) => n + run.errors.length, 0)).toBe(0);
    });

    it('offline clears every boost level first (the while loop), on click and on right-click', () => {
        const runs: ComponentRun[] = [];
        for (const type of ['click', 'contextmenu']) {
            for (const boost of [0, 1, 3]) {
                const run = runRecorded(C.ts.Power, {
                    label: `offline ${type} boost ${boost}`,
                    setup: (tools) => {
                        const p = { offline: false, boost };
                        current = { tools, state: () => ({ ...p }) };
                        const system = { id: 4, name: 'laser', boostable: true, powerReq: 2, weapon: false, isScanner: () => false };
                        return {
                            props: { ship: { id: 2, name: 'Omega' }, system },
                            globals: {
                                gamedata: { gamephase: 1 }, officers: undefined,
                                shipManager: {
                                    power: {
                                        isOffline: () => p.offline, isForcedOffline: () => false, isVortexLockedOffline: () => false,
                                        getBoost: () => p.boost, canBoost: () => p.boost < 4, isOverloading: () => false,
                                        getHighestSensorsId: () => 4,
                                        clickMinus: tools.spy('power.clickMinus', () => { p.boost--; }),
                                        onOfflineClicked: tools.spy('power.onOfflineClicked', () => { p.offline = true; }),
                                        offlineAll: tools.spy('power.offlineAll', () => { p.offline = true; })
                                    }
                                },
                                weaponManager: { hasFiringOrder: () => false },
                                webglScene: { customEvent: tools.spy('webglScene.customEvent') }
                            }
                        };
                    },
                    steps: [{
                        label: `${type} Off`,
                        run: (c) => {
                            fire(Array.from(leaves(c)).find((el) => el.textContent === 'Off'), type);
                            world().tools.log.push(['state', world().state()]);
                        }
                    }]
                });
                expect(count([run], calls('power.clickMinus'))).toBe(boost);
                runs.push(run);
            }
        }
        expect(count(runs, calls(/power\.(onOfflineClicked|offlineAll)/))).toBe(6);
    });
});

// ── JumpEngineMenu ─────────────────────────────────────────────────────────────────────────────

describe('JumpEngineMenu', () => {
    it('maintain ON/OFF (with and without upkeep), abduction powered/targeting, EDJD stepper, notes, CANCEL', () => {
        const runs: ComponentRun[] = [];
        const SEEDS = 300;
        for (let seed = 1; seed <= SEEDS; seed++) {
            const random = createRandom(seed * 19 + 3);
            const steps = clickSteps(random, random.int(3, 7));
            const run = runRecorded(C.ts.Jump, {
                label: `Jump ${seed}`,
                setup: (tools) => {
                    const r = createRandom(seed);
                    const phase = r.pick([1, 1, 1, 1, 1, 1, 2, 3, '1']);
                    const turn = r.int(3, 6);
                    const mine = r.chance(0.85);
                    const kind = r.pick(['maintain', 'maintain', 'abduction', 'abduction', 'abduction', 'none']);
                    const ship: Any = { id: 1, name: 'Walker', userid: mine ? ME : 2, team: 1, systems: [] };
                    // Sometimes on a fighter craft: the drive's owning unit is then the flight gamedata finds by flightid,
                    // not the ship the menu was given (the events and orders name the owning unit).
                    const flight = kind !== 'none' && r.chance(0.12);
                    const flightUnit: Any = { id: 8, name: 'Mapmakers', userid: ship.userid, flight: true, systems: [] };
                    const host: Any = flight ? { id: 77, name: 'craft', fighter: true, flightid: 8 } : ship;
                    const edjd = r.chance(0.6);
                    const json: Any = {
                        id: 9, name: 'jumpEngine', displayName: 'Jump Engine', maxhealth: 10,
                        data: { 'Weapon type': 'JumpPoint' }, defaultShots: 1, range: r.pick([2, 4]),
                        powerReq: r.pick([0, 2, 4]), firingModes: { 1: 'A', 2: 'B', 7: 'Maintain' }, firingMode: 1,
                        fireOrders: []
                    };
                    if (r.chance(0.4)) { json.vortexUpkeep = true; json.vortexUpkeepCost = r.pick([undefined, 3, 6]); }
                    if (r.chance(0.3)) json.vortexMaxTurns = r.pick([4, 5]);
                    if (kind === 'abduction') {
                        if (edjd) json.extraDimensional = true;
                        json.abductionMaxPower = r.pick([undefined, 1, 2, 3]);
                    }
                    const others = [1, 2, 3].map((i) => new W.ShipSystem({ id: 20 + i, name: 'sys' + i, powerReq: r.pick([0, 1, 2]) }, ship));
                    const system = new W.JumpEngine(json, host);
                    ship.systems.push(...others, system);
                    // fire orders this world starts with
                    if (kind === 'maintain' && r.chance(0.5)) {
                        system.fireOrders.push({ id: 'm', type: 'ballistic', weaponid: 9, turn: r.chance(0.9) ? turn : turn - 1, firingMode: r.pick([7, '7']), damageclass: 'jumppoint' });
                        for (const o of others) if (o.powerReq > 0 && r.chance(0.7)) o.power.push({ type: 1, turn, amount: 0 });
                    }
                    const target: Any = r.chance(0.85)
                        ? {
                            id: 30, name: r.pick(['Asteroid', 'Dreadnought']), shipSizeClass: r.pick([3, 5]), userid: r.pick([-5, 2]),
                            hexOffsets: r.pick([undefined, [], [{ q: 1, r: 0 }]]), Huge: r.pick([undefined, 0, 1])
                        }
                        : null;
                    let powered = false;
                    if (kind === 'abduction') {
                        system.fireOrders.push({
                            id: 'a', type: 'ballistic', weaponid: 9, targetid: 30, turn, damageclass: 'abduction',
                            firingMode: r.pick([1, 2, 3, '2', 5])
                        });
                        powered = r.chance(0.6);
                    }
                    const abductions: Any = {};
                    if (powered) abductions.chains = { 30: { total: r.pick([0, 1, 3, 4, 7]), cost: r.pick([6, 10]) } };
                    if (r.chance(0.6)) abductions.costs = { 30: r.pick([0, 8, 12]) };
                    const vortex = r.chance(0.8) ? { id: 500, name: 'vortex', spawned: turn - r.int(0, 4) } : null;
                    const distance = r.pick([0, 1, 2, 3, 5]);
                    const position = (q: number) => ({ q, r: 0, distanceTo: () => distance });
                    const deadEngine = r.chance(0.05);
                    const getShip = (id: Any) => (id === 1 ? ship : id === 8 ? flightUnit : id === 30 ? target : null);
                    const gamedata: Any = {
                        gamephase: phase, turn, ships: [ship], abductions,
                        isMyShip: (s: Any) => s?.userid === ME,
                        getShip,
                        isTerrain: (sizeClass: Any, userid: Any) => sizeClass >= 5 || userid === -5
                    };
                    const isOffline = (_s: Any, sys: Any) => Array.from(sys.power ?? []).some((e: Any) => e.type === 1 && e.turn == turn);
                    const shipManager: Any = {
                        isDestroyed: () => false,
                        getShipPosition: (unit: Any) => position(unit === vortex ? 4 : 0),
                        systems: { isDestroyed: (_s: Any, sys: Any) => deadEngine && sys === system },
                        movement: { getVortexHeldBy: () => vortex },
                        power: {
                            isOffline,
                            isForcedOffline: () => false,
                            isVortexExemptSystem: (sys: Any) => sys === system,
                            getBoost: () => 0,
                            getVortexMaintainBlockers: (s: Any) => (system.chargesVortexUpkeep() ? [] : s.systems.filter((x: Any) => x !== system && x.powerReq > 0)),
                            stopOverloading: tools.spy('power.stopOverloading'),
                            unsetBoost: tools.spy('power.unsetBoost'),
                            setOnline: tools.spy('power.setOnline', (_s: Any, sys: Any) => {
                                sys.power = sys.power.filter((e: Any) => !(e.type === 1 && e.turn == turn));
                            })
                        }
                    };
                    const globals = {
                        gamedata, shipManager, JumpEngine: W.JumpEngine,
                        webglScene: { customEvent: tools.spy('webglScene.customEvent') },
                        weaponManager: makeWeaponManager(tools, () => turn, new Set())
                    };
                    Object.assign(W, globals);
                    current = {
                        tools,
                        state: () => [digest(system.fireOrders), others.map((o: Any) => digest(o.power))]
                    };
                    return { props: { ship, system }, globals };
                },
                steps,
                rerender: rerenderSame
            });
            runs.push(run);
        }
        const texts = runs.map(allText);
        const has = (s: string) => texts.filter((t) => t.includes(s)).length;
        guard("has('Maintain Vortex')", has('Maintain Vortex'), 20);
        guard("has('Held open. All powered')", has('Held open. All powered'), 3);
        guard("has('Shuts down all powered')", has('Shuts down all powered'), 3);
        guard("has('drawn from the Power Capacitor')", has('drawn from the Power Capacitor'), 2);
        guard("has('nothing is drawn on a turn it is idle')", has('nothing is drawn on a turn it is idle'), 2);
        guard("has('Abduction: ')", has('Abduction: '), 20);
        guard("has('Double power')", has('Double power'), 3);
        guard("has('every hex it occupies is')", has('every hex it occupies is'), 1);
        guard("has('takes hold if it is inside')", has('takes hold if it is inside'), 1);
        guard("has('ends its move in your connected field')", has('ends its move in your connected field'), 2);
        guard("has('power-turns will abduct it')", has('power-turns will abduct it'), 3);
        guard("has('Power can be applied from next turn.')", has('Power can be applied from next turn.'), 3);
        guard("has('power-turns for')", has('power-turns for'), 3);
        guard("has('power-turn for')", has('power-turn for'), 1);
        guard("has('CANCEL')", has('CANCEL'), 20);
        guard('rendered nothing', texts.filter((t) => t.replace(/\|/g, '') === '').length, 5);
        guard("count(runs, calls(/\/9\.doActivate$/))", count(runs, calls(/\/9\.doActivate$/)), 5);
        guard("count(runs, calls(/\/9\.doDeactivate$/))", count(runs, calls(/\/9\.doDeactivate$/)), 5);
        guard('power level changed', count(runs, (e) => calls(/\/9\.setAbductionPowerLevel$/)(e) && e[e.length - 1] === true), 5);
        guard('power level unchanged (clamped)', count(runs, (e) => calls(/\/9\.setAbductionPowerLevel$/)(e) && e[e.length - 1] === false), 0);
        guard("count(runs, calls('power.setOnline'))", count(runs, calls('power.setOnline')), 3);
        guard("count(runs, calls('weaponManager.removeFiringOrder'))", count(runs, calls('weaponManager.removeFiringOrder')), 10);
        guard("count(runs, eventNamed('HexTargeted'))", count(runs, eventNamed('HexTargeted')), 5);
        guard("count(runs, eventNamed('SystemDataChanged'))", count(runs, eventNamed('SystemDataChanged')), 20);
        expect(runs.reduce((n, run) => n + run.errors.length, 0)).toBe(0);
    });
});
