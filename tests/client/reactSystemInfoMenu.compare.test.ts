/**
 * React UI (Phase 4): system/SystemInfoMenu and system/WeaponList (.tsx) against recorded runs
 * (data/recorded/reactSystemInfoMenu.*.json, recorded while still compared with the legacy .js, so they hold what
 * legacy did), through the component harness (support/reactHarness.ts).
 *
 * SystemInfoMenu: SystemInfoButtons' component is a stub (support/reactMenuStub.ts: its props as
 * attributes); its predicates canDoAnything / hasStyledMenu stay the real ones (vi.mock with
 * importOriginal), answering from hashed seeded collaborators (gamedata, shipManager, weaponManager, emStorm, officers,
 * systemEnhancements, battleDamage, matchMedia). Recorded: whether the menu shows, its placement (besideWindow beside
 * the lobby's ship window, else getPosition at the icon, as CSS), opacity, $bare in the lobby (phase -2), the props
 * handed to the buttons, and helpers/menuTarget - isMenuTarget probed after render and rerender, and
 * shipWindowManagerReact.update (the repaint a target change sends) through mount, update and unmount.
 *
 * WeaponList: SystemIcon is a stub; recorded are which systems get an icon, in which order, with which
 * props (fighter, the very system and ship objects).
 */
import * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TsMenu from '../../source/public/client-ts/UI/reactJs/system/SystemInfoMenu';
import TsWeaponList from '../../source/public/client-ts/UI/reactJs/system/WeaponList';
import * as TsMenuTarget from '../../source/public/client-ts/UI/reactJs/helpers/menuTarget';
import { createRandom } from './support/random';
import { runComponent, snapshotText, type ComponentRun, type ComponentScenario, type Step, type WorldTools } from './support/reactHarness';
import { expectRecordedForAll } from './support/recorded';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;

// ── Stubs at both paths ─────────────────────────────────────────────────────────────────────────
const { stubKeeping, stub } = vi.hoisted(() => ({
    stub: (name: string) => async () => ({ default: (await import('./support/reactMenuStub')).menuStub(name) }),
    stubKeeping: (name: string) => async (importOriginal: () => Promise<Record<string, unknown>>) =>
        ({ ...(await importOriginal()), default: (await import('./support/reactMenuStub')).menuStub(name) })
}));
vi.mock('../../source/public/client-ts/UI/reactJs/system/SystemInfoButtons.tsx', stubKeeping('SystemInfoButtons'));
vi.mock('../../source/public/client-ts/UI/reactJs/system/SystemIcon.tsx', stub('SystemIcon'));
vi.mock('../../source/public/client-ts/UI/reactJs/system/EwBox.tsx', () => ({ default: () => null, hasEwBox: () => false })); // its own test: ewBox.test.tsx

// ── Seeded answers ──────────────────────────────────────────────────────────────────────────────

function hash01(text: string): number {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 0x01000193) >>> 0;
    }
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
}

const NAMES = ['mediumLaser', 'ionCannon', 'GraviticAugmenter', 'jumpEngine', 'adaptiveArmorController', 'hyachComputer', 'CaptorMine',
    'ProximityMine', 'MineControllerDEW', 'MinorThoughtPulsar', 'powerCapacitor', 'scanner', 'reactor', 'engine', 'structure', 'ThoughtShield'];

function systemOf(R: Rand, id: number): Any {
    const weapon = R.chance(0.5);
    const sys: Any = {
        id, name: R.pick(NAMES), displayName: 'Sys ' + id, weapon,
        boostable: R.chance(0.3), canOffLine: R.chance(0.3), powerReq: R.pick([0, 0, 1]), powerLocked: R.chance(0.1),
        stowed: R.chance(0.05), maxhealth: R.pick([0, 1, 4, 10]), isTargetable: R.pick([true, true, false, undefined]),
        orbitalMounted: R.chance(0.1), hideInShipWindow: R.chance(0.08)
    };
    if (weapon) {
        const n = R.pick([1, 2, 3]);
        sys.firingModes = Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, 'Mode' + i]));
        Object.assign(sys, {
            firingMode: 1, ballistic: R.chance(0.25), preFires: R.chance(0.1), overloadable: R.chance(0.2),
            canChangeShots: R.chance(0.3), maxVariableShots: 2, canSplitShots: R.chance(0.2), multiModeSplit: R.chance(0.2),
            hideFiringModeSelector: R.chance(0.1)
        });
    }
    return sys;
}

let current: { tools: WorldTools; menuTarget: Any; ship: Any; system: Any; other: Any } | undefined;

function menuWorld(seed: number, tools: WorldTools, menuTarget: Any) {
    const R = createRandom(seed);
    const bias = R.pick([0.03, 0.1, 0.25, 0.5]);
    const yes = (key: string, p = bias) => hash01(`${seed}|${key}`) < p;
    const pickBy = <V>(key: string, items: readonly V[]): V => items[Math.floor(hash01(`${seed}|${key}`) * items.length)] as V;
    const k = (s: Any, x?: Any) => `${s?.id}:${x?.id}`;
    const lobby = R.chance(0.35);
    const ship: Any = {
        id: R.int(1, 9), name: 'Ship', userid: R.pick([0, 1, 1, 2]), flight: R.chance(0.15), mine: R.chance(0.15), spawned: R.pick([-1, 0, 1]),
        systems: [] as Any[]
    };
    for (let i = 1; i <= R.int(2, 4); i++) ship.systems.push(systemOf(R, i));
    for (const sys of ship.systems) {
        sys.isScanner = () => yes(`isScanner:${sys.id}`, 0.3); // a ShipSystem method: every system has it
        if (R.chance(0.5)) {
            sys.canActivate = () => yes(`canActivate:${sys.id}`);
            sys.canDeactivate = () => yes(`canDeactivate:${sys.id}`);
        }
    }
    const system = R.pick(ship.systems as Any[]);
    const other = ship.systems.find((s: Any) => s !== system);
    const gamedata: Any = {
        gamephase: lobby ? -2 : R.pick([1, 1, 3, 3, 5, -1, 2, '3']),
        turn: R.pick([1, 2]),
        isMyShip: (s: Any) => yes(`isMyShip:${s?.id}`, 0.8)
    };
    if (R.chance(0.5)) gamedata.fleetIsCommitted = () => yes('committed', 0.2);
    const globals: Record<string, unknown> = {
        gamedata,
        shipManager: {
            power: {
                isOffline: (s: Any, x: Any) => yes(`isOffline:${k(s, x)}`),
                getBoost: (x: Any) => pickBy(`getBoost:${x?.id}`, [0, 0, 1]),
                isForcedOffline: (s: Any, x: Any) => yes(`forced:${k(s, x)}`),
                isVortexLockedOffline: (s: Any, x: Any) => yes(`vortex:${k(s, x)}`),
                isOverloading: (s: Any, x: Any) => yes(`overloading:${k(s, x)}`),
                canBoost: (s: Any, x: Any) => yes(`canBoost:${k(s, x)}`),
                getHighestSensorsId: (s: Any) => pickBy(`sensors:${s?.id}`, [1, 2, 3])
            },
            systems: { isDestroyed: (s: Any, x: Any) => yes(`destroyed:${k(s, x)}`, 0.2) },
            isDockingRider: (s: Any) => yes(`rider:${s?.id}`, 0.1)
        },
        weaponManager: {
            hasFiringOrder: (s: Any, x: Any) => yes(`hasOrder:${k(s, x)}`),
            getFiringOrder: (s: Any, x: Any) => pickBy(`order:${k(s, x)}`, [null, { type: 'normal', shots: 1 }, { type: 'normal', shots: 2 }]),
            hasOrderForMode: (x: Any) => yes(`orderMode:${x?.id}`),
            canSelfInterceptSingle: (s: Any, x: Any) => yes(`selfInt:${k(s, x)}`),
            canRemInterceptSingle: (s: Any, x: Any) => yes(`remInt:${k(s, x)}`),
            canDeclareMeteorDefence: (s: Any, x: Any) => yes(`meteor:${k(s, x)}`),
            canRemoveMeteorDefence: (s: Any, x: Any) => yes(`remMeteor:${k(s, x)}`),
            hasMeteorDefence: (s: Any, x: Any) => yes(`hasMeteor:${k(s, x)}`),
            stripPairingSuffix: (n: Any) => String(n)
        },
        emStorm: R.chance(0.3) ? { canDeclare: (s: Any, x: Any) => yes(`storm:${k(s, x)}`), canWithdraw: (s: Any, x: Any) => yes(`stormW:${k(s, x)}`) } : undefined,
        officers: R.chance(0.3) ? { mayShunt: (s: Any, x: Any) => yes(`shunt:${k(s, x)}`), canManage: (s: Any, x: Any) => yes(`manage:${k(s, x)}`) } : undefined,
        systemEnhancements: R.chance(0.6) ? { offersFor: (s: Any, x: Any) => new Array(pickBy(`offers:${k(s, x)}`, [0, 0, 1, 2])).fill({}) } : undefined,
        battleDamage: { mineMaxHealth: (s: Any) => pickBy(`mineMax:${s?.id}`, [1, 2, 6]) },
        matchMedia: () => ({ matches: yes('coarse', 0.3) }),
        innerWidth: R.pick([1024, 1600]),
        innerHeight: R.pick([700, 900]),
        shipWindowManagerReact: R.chance(0.9) ? { update: tools.spy('shipWindowManagerReact.update') } : undefined
    };
    const view = R.pick([0, 0, 1200, 1500]);
    Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, get: () => view });
    Object.defineProperty(document.documentElement, 'clientHeight', { configurable: true, get: () => (view ? view * 0.6 : 0) });
    const iconBox = () => {
        const left = R.pick([10, 300, 700, 1300]), top = R.pick([20, 300, 500, 800]);
        return { left, top, right: left + 32, bottom: top + 32, width: 32, height: 32 };
    };
    const windowBox = () => R.pick([null, undefined,
        { left: 400, top: 100, right: 800, bottom: 600 },   // room on both sides
        { left: 20, top: 100, right: 500, bottom: 600 },    // room on the right
        { left: 900, top: 100, right: 1300, bottom: 600 },  // room on the left
        { left: 0, top: 0, right: 1590, bottom: 900 }]);    // no room: getPosition
    const props = { ship, system, selectedShip: R.chance(0.5) ? { id: 30, name: 'Other' } : undefined, boundingBox: iconBox(), avoidBox: windowBox() };
    const next = R.chance(0.5)
        ? { ...props, avoidBox: windowBox(), boundingBox: iconBox() }
        : { ...props, system: other ?? system, avoidBox: windowBox() };
    current = { tools, menuTarget, ship, system, other };
    (globalThis as Any).__menuStubSubjects = { ship, system };
    return { props: { ...props, __next: next }, globals };
}

function wrap(Component: React.ComponentType<Any>) {
    return function Wrapped(props: Any) {
        const { __next, ...rest } = props;
        void __next;
        return React.createElement(Component, rest);
    };
}
const TsMenuW = wrap(TsMenu);

const probe: Step = {
    label: 'probe',
    run: () => {
        const c = current;
        if (!c) return;
        c.tools.log.push(['probe', c.menuTarget.isMenuTarget(c.ship, c.system), c.menuTarget.isMenuTarget(c.ship, c.other), c.menuTarget.isMenuTarget({ id: c.ship.id }, c.system)]);
    }
};

const clientDescriptors = ['clientWidth', 'clientHeight'].map((n) => [n, Object.getOwnPropertyDescriptor(document.documentElement, n)] as const);
function restoreClient() {
    for (const [name, d] of clientDescriptors) {
        if (d) Object.defineProperty(document.documentElement, name, d);
        else delete (document.documentElement as Any)[name];
    }
}

// ── WeaponList ──────────────────────────────────────────────────────────────────────────────────

function weaponShip(R: Rand): Any {
    if (R.chance(0.08)) return R.pick([null, undefined]);
    let id = 1;
    const sys = () => ({
        id: id++, name: 's', weapon: R.pick([true, false, false, undefined, 1]),
        outputType: R.pick([undefined, 'thrust', 'EW', 'power', 'settings', 'other', 'Thrust'])
    });
    if (R.chance(0.4)) {
        const crafts = Array.from({ length: R.int(0, 4) }, (_, c) => ({
            id: 100 + c, name: 'fighter', weapon: R.chance(0.2),
            systems: R.chance(0.1) ? { 9: { id: 9, weapon: true } } : Array.from({ length: R.int(0, 3) }, sys)
        }));
        return { id: R.int(1, 9), name: 'Flight', flight: R.pick([true, 1]), systems: crafts };
    }
    return { id: R.int(1, 9), name: 'Ship', flight: R.pick([false, undefined, 0]), systems: Array.from({ length: R.int(0, 8) }, sys) };
}

/** A TS run, taken for the current test's recording (errors, outgoing calls, DOM after each step). */
function runRecorded(ts: React.ComponentType<Any>, scenario: ComponentScenario): ComponentRun {
    const actual = runComponent(ts, scenario);
    taken.push({ errors: actual.errors, calls: actual.calls, snapshots: actual.snapshots.map((s) => ({ label: s.label, dom: s.dom })) });
    return actual;
}

// ── Recordings ──────────────────────────────────────────────────────────────────────────────────

type RecordedRun = { errors: string[]; calls: unknown[]; snapshots: Array<{ label: string; dom: unknown }> };

/** The TS runs of the current test (errors, outgoing calls, DOM after each step: what the legacy comparison compared),
 *  recorded once it ends as `reactSystemInfoMenu.<describe>` (the describe's later tests get `.2`, `.3`... by position). */
const taken: RecordedRun[] = [];
afterEach(async (ctx) => {
    const runs = taken.splice(0);
    if (!runs.length) return;
    const suite = ctx.task.suite!;
    const index = suite.tasks.indexOf(ctx.task);
    const base = `reactSystemInfoMenu.${suite.name.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '')}`;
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

// ── Tests ───────────────────────────────────────────────────────────────────────────────────────

describe('system/SystemInfoMenu', () => {
    it('shows, places and marks (seeded)', () => {
        const runs: ComponentRun[] = [];
        try {
            for (let seed = 1; seed <= 500; seed++) {
                const make = (menuTarget: Any) => (tools: WorldTools) => menuWorld(seed, tools, menuTarget);
                const tsSetup = make(TsMenuTarget);
                const sc = {
                    label: `seed ${seed}`,
                    setup: tsSetup,
                    steps: [probe],
                    rerender: (_t: WorldTools, first: { props: Record<string, unknown> }) => first.props.__next as Record<string, unknown>
                };
                runs.push(runRecorded(TsMenuW, sc));
                // unmounted: the target is cleared
                expect(TsMenuTarget.isMenuTarget(current?.ship, current?.system), `seed ${seed}: target cleared`).toBe(false);
            }
        } finally {
            restoreClient();
            current = undefined;
            delete (globalThis as Any).__menuStubSubjects;
        }
        const doms = runs.map((r) => JSON.stringify(r.snapshots.map((s) => s.dom)));
        const first = runs.map((r) => JSON.stringify(r.snapshots[0]?.dom));
        const probes = runs.flatMap((r) => r.calls.filter((c) => c[0] === 'probe')) as Any[];
        const guards: Record<string, number> = {
            shown: first.filter((d) => d.includes('SystemInfoButtons')).length,
            hidden: first.filter((d) => d === '[]').length,
            bare: doms.filter((d) => d.includes('padding:0;')).length,
            styled95: doms.filter((d) => d.includes('opacity:0.95')).length,
            plain8: doms.filter((d) => d.includes('opacity:0.8')).length,
            besideLeft: doms.filter((d) => /left:(500|800)px/.test(d)).length,
            besideRight: doms.filter((d) => /right:(\d+)px/.test(d)).length,
            atIcon: doms.filter((d) => /left:(10|300|700)px/.test(d)).length,
            bottomPlaced: doms.filter((d) => /bottom:\d+px/.test(d)).length,
            marked: probes.filter((p) => p[1] === true).length,
            unmarked: probes.filter((p) => p[1] === false).length,
            updates: runs.filter((r) => r.calls.some((c) => c[1] === 'shipWindowManagerReact.update')).length,
            errors: runs.filter((r) => r.errors.length > 0).length
        };
        // eslint-disable-next-line no-console
        if (process.env.SYSINFO_GUARDS) console.log('menu guards', guards);
        for (const [name, n] of Object.entries(guards)) {
            if (name === 'errors') expect(n, name).toBe(0);
            else expect(n, name).toBeGreaterThan(10);
        }
    }, 60_000);
});

describe('system/WeaponList', () => {
    it('lists the icons (seeded)', () => {
        const runs: ComponentRun[] = [];
        for (let seed = 1; seed <= 300; seed++) {
            const sc = {
                label: `seed ${seed}`,
                setup: () => {
                    const R = createRandom(seed);
                    const ship = weaponShip(R);
                    (globalThis as Any).__menuStubSubjects = { ship };
                    return { props: { ship, gamePhase: R.pick([1, 3, undefined]), __next: { ship: weaponShip(R), gamePhase: 3 } } };
                },
                rerender: (_t: WorldTools, first: { props: Record<string, unknown> }) => {
                    (globalThis as Any).__menuStubSubjects = { ship: (first.props.__next as Any).ship };
                    return first.props.__next as Record<string, unknown>;
                }
            };
            runs.push(runRecorded(wrap(TsWeaponList), sc));
        }
        delete (globalThis as Any).__menuStubSubjects;
        const doms = runs.map((r) => JSON.stringify(r.snapshots.map((s) => s.dom)));
        const icons = doms.map((d) => (d.match(/"data-menu":"SystemIcon"/g) ?? []).length);
        const guards = {
            withIcons: icons.filter((n) => n > 0).length,
            many: icons.filter((n) => n >= 4).length,
            fighter: doms.filter((d) => d.includes('"data-fighter":"boolean:true"')).length,
            fighterOne: doms.filter((d) => d.includes('"data-fighter":"number:1"')).length,
            empty: runs.filter((r) => snapshotText(r.snapshots[0]?.dom) === '' && JSON.stringify(r.snapshots[0]?.dom) === '[]').length,
            sameShip: doms.filter((d) => d.includes('same')).length,
            errors: runs.filter((r) => r.errors.length > 0).length
        };
        // eslint-disable-next-line no-console
        if (process.env.SYSINFO_GUARDS) console.log('weapon guards', guards);
        for (const [name, n] of Object.entries(guards)) {
            if (name === 'errors') expect(n, name).toBe(0);
            else expect(n, name).toBeGreaterThan(8);
        }
    });
});
