/**
 * React UI (Phase 4): system/SystemInfoButtons, legacy .js vs .tsx. It is the hub that turns the
 * system-info menu's clicks into player actions and picks which system menu to show.
 *
 * Its child menus are compared by their own tests (reactSystemMenusA-D), so here every child is a
 * stub (support/reactMenuStub.ts, `vi.mock`ed at both the legacy and the TS path) that renders the
 * props it gets as attributes and renders its children. What is compared is what the hub decides
 * and sends: which menus appear with which props (the same ship/system objects, readOnly, showModes),
 * its own buttons (titles, images, glyphs, CSS), and every call a click or right-click on them makes
 * (weaponManager / emStorm actions, webglScene.customEvent), whether the click reached the parent
 * or had its default prevented, and the errors React reports.
 *
 * Each world builds its own seeded fixture. The managers' queries are answered from a hash of
 * (seed, query, ship id, system id), so the answers do not depend on the order of the queries; only
 * the actions are logged. Also compared: the exported predicates (canDoAnything, hasStyledMenu, ...)
 * on thousands of seeded inputs, and every handler method (the 30 of them, incl. the ones no button
 * is bound to) called directly, with the weapons' firing modes after it.
 */
import * as React from 'react';
import { describe, expect, it, vi } from 'vitest';
import LegacySystemInfoButtons, * as LegacyModule from 'legacyReact/system/SystemInfoButtons';
import TsSystemInfoButtons, * as TsModule from '../../source/public/client-ts/UI/reactJs/system/SystemInfoButtons';
import { createRandom } from './support/random';
import {
    runComponent, withGlobals,
    type ComponentRun, type ComponentScenario, type LogEntry, type Step, type WorldTools
} from './support/reactHarness';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Random = ReturnType<typeof createRandom>;

// ── Child menus: stubs at both paths ────────────────────────────────────────────────────────────
// vi.mock calls are hoisted above the imports, so the factory maker is hoisted with them.
const { stub } = vi.hoisted(() => ({
    stub: (name: string) => async () => ({ default: (await import('./support/reactMenuStub')).menuStub(name) })
}));
vi.mock('../../source/public/client/UI/reactJs/system/FiringModeSelector.js', stub('FiringModeSelector'));
vi.mock('../../source/public/client-ts/UI/reactJs/system/FiringModeSelector.tsx', stub('FiringModeSelector'));
vi.mock('../../source/public/client/UI/reactJs/system/StructureSelfRepairList.js', stub('StructureSelfRepairList'));
vi.mock('../../source/public/client-ts/UI/reactJs/system/StructureSelfRepairList.tsx', stub('StructureSelfRepairList'));
vi.mock('../../source/public/client/UI/reactJs/system/AdaptiveArmorList.js', stub('AdaptiveArmorList'));
vi.mock('../../source/public/client-ts/UI/reactJs/system/AdaptiveArmorList.tsx', stub('AdaptiveArmorList'));
vi.mock('../../source/public/client/UI/reactJs/system/HyachComputerList.js', stub('HyachComputerList'));
vi.mock('../../source/public/client-ts/UI/reactJs/system/HyachComputerList.tsx', stub('HyachComputerList'));
vi.mock('../../source/public/client/UI/reactJs/system/HyachSpecialistsList.js', stub('HyachSpecialistsList'));
vi.mock('../../source/public/client-ts/UI/reactJs/system/HyachSpecialistsList.tsx', stub('HyachSpecialistsList'));
vi.mock('../../source/public/client/UI/reactJs/system/ShieldGeneratorList.js', stub('ShieldGeneratorList'));
vi.mock('../../source/public/client-ts/UI/reactJs/system/ShieldGeneratorList.tsx', stub('ShieldGeneratorList'));
vi.mock('../../source/public/client/UI/reactJs/system/PowerCapacitor.js', stub('PowerCapacitor'));
vi.mock('../../source/public/client-ts/UI/reactJs/system/PowerCapacitor.tsx', stub('PowerCapacitor'));
vi.mock('../../source/public/client/UI/reactJs/system/JumpEngineMenu.js', stub('JumpEngineMenu'));
vi.mock('../../source/public/client-ts/UI/reactJs/system/JumpEngineMenu.tsx', stub('JumpEngineMenu'));
vi.mock('../../source/public/client/UI/reactJs/system/SystemActivation.js', stub('SystemActivation'));
vi.mock('../../source/public/client-ts/UI/reactJs/system/SystemActivation.tsx', stub('SystemActivation'));
vi.mock('../../source/public/client/UI/reactJs/system/SystemPowerSettings.js', stub('SystemPowerSettings'));
vi.mock('../../source/public/client-ts/UI/reactJs/system/SystemPowerSettings.tsx', stub('SystemPowerSettings'));
vi.mock('../../source/public/client/UI/reactJs/system/MineSettingsList.js', stub('MineSettingsList'));
vi.mock('../../source/public/client-ts/UI/reactJs/system/MineSettingsList.tsx', stub('MineSettingsList'));
vi.mock('../../source/public/client/UI/reactJs/system/ProximityMineSettingsList.js', stub('ProximityMineSettingsList'));
vi.mock('../../source/public/client-ts/UI/reactJs/system/ProximityMineSettingsList.tsx', stub('ProximityMineSettingsList'));
vi.mock('../../source/public/client/UI/reactJs/system/GraviticAugmenterMenu.js', stub('GraviticAugmenterMenu'));
vi.mock('../../source/public/client-ts/UI/reactJs/system/GraviticAugmenterMenu.tsx', stub('GraviticAugmenterMenu'));
vi.mock('../../source/public/client/UI/reactJs/system/MinorThoughtPulsarMenu.js', stub('MinorThoughtPulsarMenu'));
vi.mock('../../source/public/client-ts/UI/reactJs/system/MinorThoughtPulsarMenu.tsx', stub('MinorThoughtPulsarMenu'));
vi.mock('../../source/public/client/UI/reactJs/system/OfficersMenu.js', stub('OfficersMenu'));
vi.mock('../../source/public/client-ts/UI/reactJs/system/OfficersMenu.tsx', stub('OfficersMenu'));
vi.mock('../../source/public/client/UI/reactJs/system/SelfRepairList.js', stub('SelfRepairList'));
vi.mock('../../source/public/client-ts/UI/reactJs/system/SelfRepairList.tsx', stub('SelfRepairList'));
vi.mock('../../source/public/client/UI/reactJs/system/ApplyDamageMenu.js', stub('ApplyDamageMenu'));
vi.mock('../../source/public/client-ts/UI/reactJs/system/ApplyDamageMenu.tsx', stub('ApplyDamageMenu'));

// ── Seeded answers ──────────────────────────────────────────────────────────────────────────────

/** FNV-1a of the text, as a fraction in [0, 1). */
function hash01(text: string): number {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 0x01000193) >>> 0;
    }
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
}

const SPECIAL_NAMES = [
    'adaptiveArmorController', 'hyachComputer', 'hyachSpecialists', 'CaptorMine', 'MineControllerDEW', 'ProximityMine',
    'GraviticAugmenter', 'MinorThoughtPulsar', 'ThirdspaceShield', 'ThirdspaceShieldGenerator', 'ThoughtShield',
    'ThoughtShieldGenerator', 'SelfRepair', 'StructureSelfRepair', 'CoopStructureSelfRepair', 'powerCapacitor',
    'PowerCapacitor', 'jumpEngine', 'scanner', 'reactor', 'EMShield'
];
const WEAPON_NAMES = ['mediumLaser', 'ionCannon', 'twinArray', 'AntigravityBeam', 'MinorThoughtPulsar', 'GraviticAugmenter', 'jumpEngine', 'CaptorMine'];
const DISPLAY_NAMES = ['Medium Laser', 'Antigravity Beam A', 'Antigravity Beam B', 'Ion Cannon', 'Twin Array', 'Hypergraviton Beam A'];

interface Fixture {
    ship: Any;
    system: Any;
    weapons: Any[];
    globals: Record<string, unknown>;
    props: Record<string, unknown>;
}

const idOf = (value: unknown): unknown => {
    if (value && typeof value === 'object') {
        const v = value as Any;
        if ('nativeEvent' in v) return `<${v.type}>`;
        return `${v.systems && v.userid !== undefined ? 'ship' : 'sys'}#${String(v.id)}`;
    }
    return value;
};

/** Builds one world's fixture from the seed; `log` receives only the actions (calls that leave the hub). */
function buildFixture(seed: number, log: LogEntry[]): Fixture {
    const random: Random = createRandom(seed);
    const bias = random.pick([0.1, 0.3, 0.5, 0.7, 0.9]);
    const yes = (key: string, p = bias) => hash01(`${seed}|${key}`) < p;
    const pickBy = <T>(key: string, items: readonly T[]): T => items[Math.floor(hash01(`${seed}|${key}`) * items.length)] as T;
    const k = (ship: Any, system?: Any) => `${ship?.id}:${system?.id}`;
    const act = (path: string, impl?: (...args: Any[]) => unknown) => (...args: Any[]) => {
        log.push(['call', path, ...args.map(idOf)]);
        return impl ? impl(...args) : undefined;
    };

    // Each seed focuses on one kind of clicked system, usually in the phase where its menu shows.
    const focus = random.pick([...SPECIAL_NAMES, 'weapon', 'weapon', 'weapon', 'weapon', 'weapon', 'weapon', 'any', 'any', 'any', 'lobby', 'lobby', 'lobby']);
    const preferred: Record<string, Array<number | string>> = {
        CaptorMine: [-1], MineControllerDEW: [-1], ProximityMine: [-1], GraviticAugmenter: [1, 5], MinorThoughtPulsar: [3],
        hyachComputer: [1, 3], weapon: [1, 3, 3, 3, 5], any: [1, 3, 5, -2], lobby: [-2]
    };
    const gamephase = random.chance(0.6)
        ? random.pick(preferred[focus] ?? [1])
        : random.pick([1, 1, 1, 1, 3, 3, 3, 5, 5, -1, -1, -2, -2, 2, 4, '1', 0]);
    const turn = random.pick([1, 1, 2, 3]);

    const makeWeaponFields = (sys: Any) => {
        const modeCount = random.pick([1, 1, 2, 2, 3, 4]);
        const firingModes: Record<number, string> = {};
        for (let m = 1; m <= modeCount; m++) firingModes[m] = random.pick(['Standard', 'Piercing', 'Raking', 'Sustained', 'Flash']);
        Object.assign(sys, {
            weapon: true,
            firingModes,
            firingMode: random.int(1, modeCount),
            ballistic: random.chance(0.25),
            preFires: random.chance(0.15),
            overloadable: random.chance(0.3),
            overloadshots: random.pick([0, 0, 1, 2, 3]),
            extraoverloadshots: random.pick([0, 1, 2, 3]),
            canChangeShots: random.chance(0.6),
            maxVariableShots: random.pick([1, 2, 3, 4]),
            canSplitShots: random.chance(0.35),
            multiModeSplit: random.chance(0.25),
            hideFiringModeSelector: random.chance(0.1)
        });
        if (sys.canSplitShots) sys.checkFinished = () => yes(`checkFinished:${sys.id}`, 0.5);
    };

    let nextId = 1;
    const makeSystem = (forceWeapon?: boolean): Any => {
        const isWeapon = forceWeapon ?? random.chance(0.55);
        const name = isWeapon
            ? random.pick(WEAPON_NAMES)
            : random.chance(0.75) ? random.pick(SPECIAL_NAMES) : random.pick(['engine', 'sensors', 'structure', 'hangar']);
        const sys: Any = {
            id: nextId++,
            name,
            displayName: random.pick(DISPLAY_NAMES),
            weapon: false,
            boostable: random.chance(0.35),
            canOffLine: random.chance(0.4),
            powerReq: random.pick([0, 0, 1, 2]),
            powerLocked: random.chance(0.1),
            stowed: random.chance(0.08),
            maxhealth: random.pick([0, 1, 4, 10, undefined]),
            isTargetable: random.pick([true, true, false, undefined]),
            orbitalMounted: random.chance(0.15),
            hideInShipWindow: random.chance(0.1)
        };
        if (isWeapon) makeWeaponFields(sys);
        sys.isScanner = () => yes(`isScanner:${sys.id}`, 0.3); // a ShipSystem method: every system has it
        const activation = random.pick(['fn', 'fn', 'absent', 'truthy']);
        if (activation === 'fn') {
            sys.canActivate = () => yes(`canActivate:${sys.id}`, 0.4);
            sys.canDeactivate = () => yes(`canDeactivate:${sys.id}`, 0.3);
        } else if (activation === 'truthy') {
            sys.canActivate = 1;
            sys.canDeactivate = 'yes';
        }
        if (name === 'jumpEngine' || random.chance(0.1)) {
            if (random.chance(0.8)) sys.getHeldVortex = () => (yes(`heldVortex:${sys.id}`, 0.4) ? { id: 9 } : null);
            if (random.chance(0.8)) sys.canMaintainVortex = () => yes(`canMaintain:${sys.id}`, 0.4);
            if (random.chance(0.6)) sys.getAbductionOrder = () => (yes(`abduction:${sys.id}`, 0.3) ? { id: 4 } : null);
            if (!sys.canDeactivate || typeof sys.canDeactivate !== 'function') sys.canDeactivate = () => yes(`canDeactivate:${sys.id}`, 0.3);
        }
        if (name === 'GraviticAugmenter' || random.chance(0.1)) {
            if (random.chance(0.8)) sys.isSpentLocked = () => yes(`spentLocked:${sys.id}`, 0.3);
        }
        if (name === 'hyachComputer') {
            sys.firingMode = random.chance(0.8)
                ? () => pickBy(`bfcpMode:${sys.id}`, ['reshuffle', 'hold', null])
                : random.pick([1, undefined]);
        }
        if (random.chance(0.05)) sys.systems = [];
        return sys;
    };

    const flight = random.chance(0.25);
    const ship: Any = {
        id: random.int(1, 9),
        name: 'Ship',
        userid: random.pick([0, 0, 1, 2]),
        flight,
        mine: random.chance(0.12),
        spawned: random.pick([-1, -1, 0, 1, 2]),
        systems: []
    };
    let system: Any;
    const weapons: Any[] = [];
    if (flight) {
        const fighters = random.int(1, 3);
        for (let f = 0; f < fighters; f++) {
            const fighter: Any = { id: 100 + f, name: 'fighter', systems: [] };
            const n = random.int(1, 3);
            for (let s = 0; s < n; s++) fighter.systems.push(makeSystem(random.chance(0.8)));
            ship.systems.push(fighter);
        }
        const all = ship.systems.flatMap((f: Any) => f.systems);
        system = random.pick(all);
    } else {
        const n = random.int(1, 5);
        for (let s = 0; s < n; s++) ship.systems.push(makeSystem());
        system = random.pick(ship.systems);
    }
    if (focus === 'weapon' && !system.weapon) makeWeaponFields(system);
    if (focus === 'weapon') {
        // Similar weapons (same base name, often the same timing) for the "all similar" handlers.
        const holder = flight ? random.pick(ship.systems as Any[]).systems : ship.systems;
        for (let n = random.int(0, 3); n > 0; n--) holder.push(makeSystem(true));
        for (const sys of flight ? ship.systems.flatMap((f: Any) => f.systems) : ship.systems) {
            if (sys === system || !sys.weapon) continue;
            if (random.chance(0.7)) sys.displayName = random.chance(0.7) ? system.displayName : system.displayName.replace(/ A$/, ' B');
            if (random.chance(0.7)) Object.assign(sys, { ballistic: system.ballistic, preFires: system.preFires, stowed: false, hideFiringModeSelector: false });
        }
    }
    if (focus === 'lobby') {
        // A bought ship's real box: what the pre-battle damage and enhancement editors want.
        Object.assign(system, { maxhealth: random.pick([4, 10, 0]), isTargetable: random.pick([true, undefined, false]), hideInShipWindow: random.chance(0.1) });
        delete system.systems;
        ship.mine = random.chance(0.3);
    } else if (focus !== 'weapon' && focus !== 'any') {
        system.name = focus;
        if (focus === 'hyachComputer' && random.chance(0.8)) system.firingMode = () => pickBy(`bfcpMode:${system.id}`, ['reshuffle', 'hold', null]);
        if (['GraviticAugmenter', 'MinorThoughtPulsar', 'jumpEngine'].includes(focus) && !system.weapon) makeWeaponFields(system);
        if (focus.includes('Mine')) {
            ship.mine = random.chance(0.8);
            ship.spawned = random.chance(0.7) ? random.pick([-1, turn - 1]) : random.pick([-1, 0, 1, 2]);
        }
    }
    for (const sys of flight ? ship.systems.flatMap((f: Any) => f.systems) : ship.systems) if (sys.weapon) weapons.push(sys);

    // The clicked system is often a weapon with similar siblings (same base name).
    const nextMode = (weapon: Any) => {
        const keys = Object.keys(weapon.firingModes).map(Number);
        const at = keys.indexOf(Number(weapon.firingMode));
        weapon.firingMode = keys[(at + 1) % keys.length] ?? 1;
    };

    const fireOrders = [false, null, { type: 'normal', shots: 1 }, { type: 'normal', shots: 2 }, { type: 'normal', shots: 4 },
        { type: 'intercept', shots: 1 }, { type: 'selfIntercept', shots: 2 }, { type: 'ballistic', shots: 3 }];

    const gamedata: Any = {
        gamephase,
        turn,
        isMyShip: (s: Any) => yes(`isMyShip:${s?.id}`, 0.75)
    };
    const lobbyCommit = random.pick(['fn', 'absent', 'notfn']);
    if (lobbyCommit === 'fn') gamedata.fleetIsCommitted = () => yes('committed', 0.3);
    else if (lobbyCommit === 'notfn') gamedata.fleetIsCommitted = true;

    const shipManager: Any = {
        power: {
            isOffline: (s: Any, x: Any) => yes(`isOffline:${k(s, x)}`, bias * 0.6),
            getBoost: (x: Any) => pickBy(`getBoost:${x?.id}`, [0, 0, 0, 1, 2, undefined]),
            isForcedOffline: (s: Any, x: Any) => yes(`forcedOffline:${k(s, x)}`, 0.25),
            isVortexLockedOffline: (s: Any, x: Any) => yes(`vortexLocked:${k(s, x)}`, 0.2),
            isOverloading: (s: Any, x: Any) => yes(`overloading:${k(s, x)}`, 0.4),
            canBoost: (s: Any, x: Any) => yes(`canBoost:${k(s, x)}`),
            getHighestSensorsId: (s: Any) => pickBy(`highestSensors:${s?.id}`, [1, 2, 3, 4, 5]),
            onOnlineClicked: act('shipManager.power.onOnlineClicked'),
            onOfflineClicked: act('shipManager.power.onOfflineClicked'),
            onlineAll: act('shipManager.power.onlineAll'),
            offlineAll: act('shipManager.power.offlineAll'),
            onOverloadClicked: act('shipManager.power.onOverloadClicked'),
            onStopOverloadClicked: act('shipManager.power.onStopOverloadClicked'),
            clickPlus: act('shipManager.power.clickPlus'),
            clickMinus: act('shipManager.power.clickMinus')
        },
        systems: { isDestroyed: (s: Any, x: Any) => yes(`destroyed:${k(s, x)}`, 0.2) },
        isDockingRider: (s: Any) => yes(`dockingRider:${s?.id}`, 0.15)
    };

    const weaponManager: Any = {
        hasFiringOrder: (s: Any, x: Any) => yes(`hasFiringOrder:${k(s, x)}`),
        getFiringOrder: (s: Any, x: Any) => pickBy(`getFiringOrder:${k(s, x)}`, fireOrders),
        hasOrderForMode: (x: Any) => yes(`orderForMode:${x?.id}`),
        canSelfInterceptSingle: (s: Any, x: Any) => yes(`canSelfIntercept:${k(s, x)}`),
        canRemInterceptSingle: (s: Any, x: Any) => yes(`canRemIntercept:${k(s, x)}`),
        canDeclareMeteorDefence: (s: Any, x: Any) => yes(`canMeteor:${k(s, x)}`, bias * 0.5),
        canRemoveMeteorDefence: (s: Any, x: Any) => yes(`canRemMeteor:${k(s, x)}`, bias * 0.5),
        hasMeteorDefence: (s: Any, x: Any) => yes(`hasMeteor:${k(s, x)}`, 0.2),
        stripPairingSuffix: (name: Any) => String(name).replace(/ [AB]$/, ''),
        changeShots: act('weaponManager.changeShots'),
        removeFiringOrderMulti: act('weaponManager.removeFiringOrderMulti'),
        removeFiringOrder: act('weaponManager.removeFiringOrder'),
        removeFiringOrderAll: act('weaponManager.removeFiringOrderAll'),
        onDeclareSelfInterceptSingle: act('weaponManager.onDeclareSelfInterceptSingle'),
        onDeclareSelfInterceptSingleAll: act('weaponManager.onDeclareSelfInterceptSingleAll'),
        removeSelfInterceptSingle: act('weaponManager.removeSelfInterceptSingle'),
        onDeclareMeteorDefence: act('weaponManager.onDeclareMeteorDefence'),
        onDeclareMeteorDefenceAll: act('weaponManager.onDeclareMeteorDefenceAll'),
        removeMeteorDefence: act('weaponManager.removeMeteorDefence'),
        removeMeteorDefenceAll: act('weaponManager.removeMeteorDefenceAll'),
        selectAllWeapons: act('weaponManager.selectAllWeapons'),
        // Cycles the mode like the real one (1 -> 2 -> ... -> 1), so allChangeFiringMode's loops end.
        onModeClicked: act('weaponManager.onModeClicked', (_s: Any, weapon: Any) => nextMode(weapon))
    };

    const webglScene = {
        customEvent: (name: string, payload?: Any) => {
            log.push(['call', 'webglScene.customEvent', name, payload ? Object.fromEntries(Object.entries(payload).map(([key, v]) => [key, idOf(v)])) : payload]);
        }
    };

    const globals: Record<string, unknown> = {
        gamedata,
        shipManager,
        webglScene,
        weaponManager: gamephase === -2 && random.chance(0.7) ? undefined : weaponManager, // the lobby loads no weaponManager
        matchMedia: (query: string) => ({ media: query, matches: yes('coarse', 0.5) }),
        emStorm: random.chance(0.6) ? {
            canDeclare: (s: Any, x: Any) => yes(`stormCan:${k(s, x)}`, 0.4),
            canWithdraw: (s: Any, x: Any) => yes(`stormWithdraw:${k(s, x)}`, 0.4),
            declare: act('emStorm.declare'),
            declareAll: act('emStorm.declareAll'),
            withdraw: act('emStorm.withdraw'),
            withdrawAll: act('emStorm.withdrawAll')
        } : undefined,
        officers: random.chance(0.6) ? {
            mayShunt: (s: Any, x: Any) => yes(`mayShunt:${k(s, x)}`, 0.3),
            canManage: (s: Any, x: Any) => yes(`canManage:${k(s, x)}`, 0.25)
        } : undefined,
        systemEnhancements: random.chance(0.6) ? {
            offersFor: (s: Any, x: Any) => new Array(pickBy(`offers:${k(s, x)}`, [0, 0, 1, 2])).fill('offer')
        } : undefined,
        battleDamage: { mineMaxHealth: (s: Any) => pickBy(`mineMax:${s?.id}`, [1, 2, 3]) },
        __menuStubSubjects: { ship, system }
    };
    return { ship, system, weapons, globals, props: { ship, system, selectedShip: random.chance(0.5) ? ship : undefined } };
}

// ── Rendering and clicking ──────────────────────────────────────────────────────────────────────

let current: { tools: WorldTools } | undefined;

function wrapped(Component: React.ComponentType<Any>): React.ComponentType<Any> {
    return function Parent(props: Any) {
        const log = (type: string) => current?.tools.log.push(['parent', type]);
        return React.createElement('div', { onClick: () => log('click'), onContextMenu: () => log('contextmenu') },
            React.createElement(Component, props));
    };
}
const LegacyWrapped = wrapped(LegacySystemInfoButtons);
const TsWrapped = wrapped(TsSystemInfoButtons);

function fire(container: HTMLElement, index: number, type: 'click' | 'contextmenu') {
    const log = current?.tools.log;
    const element = container.querySelectorAll('[title]')[index];
    if (!element) return;
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: type === 'contextmenu' ? 2 : 0 });
    const notPrevented = element.dispatchEvent(event);
    log?.push(['dispatched', type, element.getAttribute('title'), !notPrevented]);
}

const STEPS: Step[] = [];
for (let i = 0; i < 12; i++) {
    STEPS.push({ label: `click ${i}`, run: (c) => fire(c, i, 'click') });
    STEPS.push({ label: `contextmenu ${i}`, run: (c) => fire(c, i, 'contextmenu') });
}

function scenario(seed: number): ComponentScenario {
    return {
        label: `seed ${seed}`,
        setup: (tools) => {
            current = { tools };
            const fixture = buildFixture(seed, tools.log);
            return { props: fixture.props, globals: fixture.globals };
        },
        steps: STEPS,
        rerender: (_tools, first) => ({ ...first.props })
    };
}

function expectSame(seed: number): ComponentRun {
    const s = scenario(seed);
    const expected = runComponent(LegacyWrapped, s);
    const actual = runComponent(TsWrapped, s);
    expect(actual.errors.map((e) => e.replace(/\bwindow\./g, '')), `seed ${seed}: errors`).toEqual(expected.errors);
    expect(actual.calls, `seed ${seed}: outgoing calls`).toEqual(expected.calls);
    expect(actual.snapshots.length).toBe(expected.snapshots.length);
    expected.snapshots.forEach((snapshot, i) => {
        expect(actual.snapshots[i]?.dom, `seed ${seed}: DOM after ${snapshot.label}`).toEqual(snapshot.dom);
    });
    return expected;
}

const domText = (run: ComponentRun) => JSON.stringify(run.snapshots[0]?.dom ?? null);

describe('SystemInfoButtons: rendered menus and buttons, and the calls their clicks make', () => {
    it('matches legacy on 1,500 seeded systems, phases and manager answers', () => {
        const runs: ComponentRun[] = [];
        for (let seed = 1; seed <= 1500; seed++) runs.push(expectSame(seed));

        // Guards: every button, every menu and every action must have been reached, in both directions.
        const doms = runs.map(domText);
        const withMenu = (name: string) => doms.filter((d) => d.includes(`"data-menu":"${name}"`)).length;
        const menus = ['FiringModeSelector', 'StructureSelfRepairList', 'AdaptiveArmorList', 'HyachComputerList', 'HyachSpecialistsList',
            'ShieldGeneratorList', 'PowerCapacitor', 'JumpEngineMenu', 'SystemActivation', 'SystemPowerSettings', 'MineSettingsList',
            'ProximityMineSettingsList', 'GraviticAugmenterMenu', 'MinorThoughtPulsarMenu', 'OfficersMenu', 'SelfRepairList', 'ApplyDamageMenu'];
        const menuCounts = Object.fromEntries(menus.map((m) => [m, withMenu(m)]));
        for (const m of menus) expect(menuCounts[m], `${m} rendered`).toBeGreaterThan(m === 'ApplyDamageMenu' || m.includes('Mine') ? 3 : 8);
        expect(doms.filter((d) => d.includes('"data-showmodes":"boolean:true"')).length).toBeGreaterThan(30);
        expect(doms.filter((d) => d.includes('"data-showmodes":"boolean:false"')).length).toBeGreaterThan(30);
        expect(doms.filter((d) => d.includes('"data-readonly":"boolean:true"')).length).toBeGreaterThan(10);
        expect(doms.filter((d) => d.includes('"data-readonly":"boolean:false"')).length).toBeGreaterThan(5);
        expect(doms.filter((d) => d === 'null' || d === '[]' || !d.includes('data-menu') && !d.includes('title')).length).toBeGreaterThan(50);

        const titles = ['More shots', 'Less shots', 'Allow interception', 'Remove an intercept order', 'Meteor Defence:', 'Remove Meteor Defence',
            'Remove last fire order', 'Remove all fire orders', 'Storm Defence:', 'Withdraw Storm Defence', 'Select all weapons', 'Deselect all weapons'];
        const clicks = runs.flatMap((r) => r.calls.filter((e) => e[0] === 'dispatched'));
        for (const t of titles) {
            expect(clicks.filter((e) => e[1] === 'click' && String(e[2]).startsWith(t)).length, `${t} clicked`).toBeGreaterThan(8);
            expect(clicks.filter((e) => e[1] === 'contextmenu' && String(e[2]).startsWith(t)).length, `${t} right-clicked`).toBeGreaterThan(8);
        }
        const actions = runs.flatMap((r) => r.calls.filter((e) => e[0] === 'call').map((e) => String(e[1]) + (e[1] === 'webglScene.customEvent' ? ':' + String(e[2]) : '')));
        for (const a of ['weaponManager.changeShots', 'weaponManager.removeFiringOrderMulti', 'weaponManager.removeFiringOrder', 'weaponManager.removeFiringOrderAll',
            'weaponManager.onDeclareSelfInterceptSingle', 'weaponManager.onDeclareSelfInterceptSingleAll', 'weaponManager.removeSelfInterceptSingle',
            'weaponManager.onDeclareMeteorDefence', 'weaponManager.onDeclareMeteorDefenceAll', 'weaponManager.removeMeteorDefence',
            'weaponManager.removeMeteorDefenceAll', 'weaponManager.selectAllWeapons', 'emStorm.declare', 'emStorm.declareAll', 'emStorm.withdraw',
            'emStorm.withdrawAll', 'webglScene.customEvent:CloseSystemInfo']) {
            expect(actions.filter((x) => x === a).length, `${a} called`).toBeGreaterThan(5);
        }
        // Only right-clicks on buttons without an onContextMenu reach the parent (compared above, entry by entry).
        const reaching = runs.flatMap((r) => r.calls).filter((e) => e[0] === 'parent');
        expect(reaching.filter((e) => e[1] === 'contextmenu').length).toBeGreaterThan(50);
        expect(reaching.filter((e) => e[1] === 'click').length).toBe(0);
        const errors = runs.filter((r) => r.errors.length > 0).length;
        expect(errors, 'runs with errors').toBeLessThan(400);
    });
});

// ── The exported predicates ─────────────────────────────────────────────────────────────────────

const PREDICATES = ['canDoAnything', 'hasStyledMenu', 'canSystemPowerSettings', 'canSystemActivation',
    'canApplyPreBattleDamage', 'canApplySystemEnhancements', 'canApplyMineDamage'] as const;

function predicateRun(module: Any, seed: number): unknown[] {
    const log: LogEntry[] = [];
    const fixture = buildFixture(seed, log);
    const random = createRandom(seed * 7 + 3);
    const out: unknown[] = [];
    withGlobals(fixture.globals, () => {
        // The clicked system, and two more: another of the ship's, and an odd one (null / bare) for the lobby predicates.
        const systems = [fixture.system, ...fixture.weapons.slice(0, 2), random.pick([null, undefined, {}, { maxhealth: 3 }])];
        for (const system of systems) {
            for (const name of PREDICATES) {
                try {
                    out.push([name, idOf(system), module[name](fixture.ship, system)]);
                } catch (error) {
                    out.push([name, idOf(system), 'throws', String((error as Error)?.message ?? error).replace(/\bwindow\./g, '')]);
                }
            }
        }
    });
    out.push(log);
    return out;
}

describe('SystemInfoButtons: exported predicates', () => {
    it('match legacy on 6,000 seeded fixtures', () => {
        let truthy = 0, falsy = 0, throws = 0;
        const perName: Record<string, [number, number]> = {};
        for (let seed = 1; seed <= 6000; seed++) {
            const expected = predicateRun(LegacyModule, seed);
            const actual = predicateRun(TsModule, seed);
            expect(actual, `seed ${seed}`).toEqual(expected);
            for (const entry of expected.slice(0, -1) as unknown[][]) {
                const name = String(entry[0]);
                perName[name] ??= [0, 0];
                if (entry[2] === 'throws') throws++;
                else if (entry[2]) { truthy++; (perName[name] as [number, number])[0]++; } else { falsy++; (perName[name] as [number, number])[1]++; }
            }
        }
        expect(throws).toBeGreaterThan(20);
        expect(truthy).toBeGreaterThan(3000);
        expect(falsy).toBeGreaterThan(3000);
        for (const name of PREDICATES) {
            expect((perName[name] as [number, number])[0], `${name} true`).toBeGreaterThan(40);
            expect((perName[name] as [number, number])[1], `${name} false`).toBeGreaterThan(40);
        }
    });

    it('export the same names', () => {
        expect(Object.keys(TsModule).sort()).toEqual(Object.keys(LegacyModule).sort());
    });
});

// ── Every handler, called directly ──────────────────────────────────────────────────────────────

const HANDLERS = ['online', 'offline', 'allOnline', 'allOffline', 'overload', 'stopOverload', 'boost', 'deboost', 'addShots', 'reduceShots',
    'removeFireOrderMulti', 'removeFireOrder', 'removeFireOrderAll', 'allChangeFiringMode', 'changeFiringMode', 'selectAllWeapons',
    'deselectAllWeapons', 'declareSelfIntercept', 'declareSelfInterceptAll', 'remSelfIntercept', 'declareMeteorDefence',
    'declareMeteorDefenceAll', 'remMeteorDefence', 'remMeteorDefenceAll', 'declareStormDefence', 'declareStormDefenceAll',
    'remStormDefence', 'remStormDefenceAll', 'nextCurrClass', 'prevCurrClass'] as const;

function handlerRun(Component: Any, seed: number, handler: string): unknown[] {
    const log: LogEntry[] = [];
    const fixture = buildFixture(seed, log);
    // nextCurrClass / prevCurrClass: the AA / Hyach panels' steppers.
    if (seed % 2 === 0) {
        fixture.system.nextCurrClass = () => log.push(['call', 'system.nextCurrClass', idOf(fixture.system)]);
        fixture.system.prevCurrClass = () => log.push(['call', 'system.prevCurrClass', idOf(fixture.system)]);
    }
    const event = {
        stopPropagation: () => log.push(['event', 'stopPropagation']),
        preventDefault: () => log.push(['event', 'preventDefault'])
    };
    withGlobals(fixture.globals, () => {
        const instance = new Component(fixture.props);
        try {
            log.push(['returned', instance[handler](event)]);
        } catch (error) {
            log.push(['throws', String((error as Error)?.message ?? error).replace(/\bwindow\./g, '')]);
        }
    });
    log.push(['modes', fixture.weapons.map((w) => [w.id, typeof w.firingMode === 'function' ? 'method' : w.firingMode])]); // a Hyach computer's firingMode is a method
    return log;
}

describe('SystemInfoButtons: every handler method', () => {
    it('matches legacy when called directly on 2,000 seeded fixtures each (10,000 for the firing-mode pair)', () => {
        const callsPer: Record<string, number> = {};
        let modeChanges = 0;
        for (const handler of HANDLERS) {
            const seeds = handler.endsWith('hangeFiringMode') ? 10000 : 2000; // the all-similar loop needs similar weapons that may change mode
            for (let seed = 1; seed <= seeds; seed++) {
                const expected = handlerRun(LegacySystemInfoButtons, seed, handler);
                const actual = handlerRun(TsSystemInfoButtons, seed, handler);
                expect(actual, `${handler} seed ${seed}`).toEqual(expected);
                const n = expected.filter((e) => (e as unknown[])[0] === 'call').length;
                callsPer[handler] = (callsPer[handler] ?? 0) + n;
                if (handler === 'allChangeFiringMode') {
                    modeChanges += expected.filter((e) => (e as unknown[])[1] === 'weaponManager.onModeClicked').length;
                }
            }
        }
        for (const handler of HANDLERS) expect(callsPer[handler], `${handler} made calls`).toBeGreaterThan(30);
        expect(modeChanges, 'allChangeFiringMode clicks on similar weapons').toBeGreaterThan(200);
    });
});
