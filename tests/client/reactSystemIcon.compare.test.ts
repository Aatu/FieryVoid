/**
 * React UI (Phase 4): system/SystemIcon, legacy .js vs .tsx. The 32px icon of one system in a ship window: its look
 * (border, fill, glow, outline, art, blur, the ::before overlay, badges, the number, the health bar) and what its
 * clicks, hovers, touches and right-clicks send out.
 *
 * Each world builds its own seeded fixture. The managers' queries are answered from a hash of (seed, query, ship id,
 * system id), so the answers do not depend on the order of the queries; only the actions are logged (uiEvents.relay,
 * weaponManager select/unselect/selectAll, the confirm dialogs, reopenSpecialTargeting, officers.pickTarget), plus
 * what reached a parent element, whether each dispatched event had its default prevented, and window.lastTouchActiveTime
 * after every step. AssetManager.getSmartImagePath answers with a tagged path, so the art URL lands in the compared CSS.
 *
 * Date, setTimeout and clearTimeout are faked: the 400ms long press, the 300ms touch flag and the 1000ms ghost-mouse
 * shield run as steps. SystemCard is mocked at both paths (only isCardPinned is used, answered from the seed), and
 * helpers/menuTarget is the real module of each world, set to the fixture's system or cleared.
 */
import * as React from 'react';
import { StyleSheetManager } from 'styled-components';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import LegacySystemIcon, * as LegacyModule from 'legacyReact/system/SystemIcon';
import TsSystemIcon, * as TsModule from '../../source/public/client-ts/UI/reactJs/system/SystemIcon';
import * as LegacyMenuTarget from 'legacyReact/helpers/menuTarget';
import * as TsMenuTarget from '../../source/public/client-ts/UI/reactJs/helpers/menuTarget';
import { createRandom } from './support/random';
import { expectSameComponent, runComponent, type ComponentRun, type ComponentScenario, type LogEntry, type Step, type WorldTools } from './support/reactHarness';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Random = ReturnType<typeof createRandom>;

vi.mock('./legacy/client/UI/reactJs/system/SystemCard.js', () => ({
    isCardPinned: () => Boolean((globalThis as Any).__iconCardPinned)
}));
vi.mock('../../source/public/client-ts/UI/reactJs/system/SystemCard.tsx', () => ({
    isCardPinned: () => Boolean((globalThis as Any).__iconCardPinned)
}));

const NOW = 1_800_000_000_000;
const L = LegacyModule as Any;
const T = TsModule as Any;

beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    vi.setSystemTime(NOW);
});
afterAll(() => {
    vi.useRealTimers();
});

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

const idOf = (value: unknown): unknown => {
    if (value instanceof Element) return `<${value.tagName.toLowerCase()} children=${value.childElementCount}>`;
    if (value && typeof value === 'object') {
        const v = value as Any;
        if ('nativeEvent' in v) return `<${v.type}>`;
        if (v.__ship) return `ship#${String(v.id)}`;
        if ('id' in v) return `sys#${String(v.id)}`;
        return Object.fromEntries(Object.entries(v).map(([key, x]) => [key, idOf(x)]));
    }
    return value;
};

type Focus = 'render' | 'text' | 'click' | 'pointer' | 'touch' | 'destroyed' | 'lobby' | 'hangar';
const FOCI: Focus[] = ['render', 'render', 'text', 'text', 'text', 'click', 'click', 'click', 'hangar', 'hangar', 'hangar', 'pointer', 'touch', 'touch', 'destroyed', 'lobby'];
const focusOf = (seed: number): Focus => createRandom(seed * 13 + 5).pick(FOCI);

const WEAPON_NAMES = ['mediumLaser', 'ionCannon', 'GraviticAugmenter', 'jumpEngine', 'hangar', 'dockingCollar'];
const OTHER_NAMES = ['thruster', 'thruster', 'engine', 'reactor', 'ThirdspaceShield', 'ThoughtShield', 'scanner', 'structure',
    'hangar', 'catapult', 'fighterRail', 'dockingCollar', 'EMShield', 'cnC'];

interface Fixture {
    ship: Any;
    system: Any;
    globals: Record<string, unknown>;
    props: Record<string, unknown>;
}

function buildFixture(seed: number, log: LogEntry[]): Fixture {
    const random: Random = createRandom(seed);
    const focus = focusOf(seed);
    const bias = random.pick([0.15, 0.35, 0.5, 0.65, 0.85]);
    const yes = (key: string, p = bias) => hash01(`${seed}|${key}`) < p;
    const pickBy = <V>(key: string, items: readonly V[]): V => items[Math.floor(hash01(`${seed}|${key}`) * items.length)] as V;
    const k = (ship: Any, system?: Any) => `${ship?.id}:${system?.id}`;
    const act = (path: string, impl?: (...args: Any[]) => unknown) => (...args: Any[]) => {
        log.push(['call', path, ...args.map(idOf)]);
        return impl ? impl(...args) : undefined;
    };

    const clicky = focus === 'click' || focus === 'hangar';
    const isWeapon = focus === 'hangar' ? random.chance(0.2) : random.chance(focus === 'text' || clicky ? 0.6 : 0.5);
    const name = focus === 'hangar'
        ? random.pick(['hangar', 'catapult', 'fighterRail', 'dockingCollar', 'dockingCollar', 'railX'])
        : isWeapon ? random.pick(WEAPON_NAMES) : random.pick(OTHER_NAMES);
    const system: Any = {
        id: random.int(1, 40),
        name,
        weapon: isWeapon,
        direction: random.int(1, 6),
        iconPath: random.pick([undefined, undefined, undefined, '', 'laser.png', 'dir/odd name.png']),
        outputDisplay: random.chance(focus === 'text' ? 0.35 : 0.15) ? random.pick([undefined, null, '', 0, '0', 'X', 5, 'Docked']) : undefined,
        stowed: random.chance(0.1),
        stowedArcStart: random.pick([null, undefined, 0, 3]),
        canChangeShots: random.chance(0.4),
        shots: random.pick([1, 2, 4]),
        loadingtime: random.pick([1, 2, 3, 4]),
        normalload: random.pick([0, 0, 2, 5, undefined]),
        overloadturns: random.pick([0, 0, 1, 2]),
        overloadshots: random.pick([0, 0, 0, 2]),
        outputType: random.pick([undefined, undefined, 'thrust', 'power', 'other']),
        output: random.pick([0, 2, 99, '99', 6, '99x']),
        clickableWhenDestroyed: random.chance(0.15),
        maxhealth: random.pick([4, 10, 20]),
        baseRating: random.pick([0, undefined, 10, 20]),
        currentHealth: random.pick([0, 5, 15, 30]),
        activeMeansOff: random.chance(0.2),
        active: random.chance(0.3),
        suppressActiveBoost: random.chance(0.2),
        showDockedVisual: random.chance(0.15),
        activeEffective: random.chance(0.5),
        dockedWithOrbital: random.chance(0.05),
        ballistic: random.chance(0.3),
        preFires: random.chance(0.2),
        canSplitShots: random.chance(0.25),
        hasSpecialTargeting: random.chance(0.2),
        isShadowHangar: random.chance(0.2),
        isLCVRail: name === 'railX' || random.chance(0.05),
        isTargetable: random.pick([true, true, true, false, undefined]),
        orbitalMounted: random.chance(0.2),
        hideInShipWindow: random.chance(0.05)
    };
    if (random.chance(0.2)) system.isSpentLocked = () => yes(`spentLocked:${system.id}`, 0.5);
    if (random.chance(0.15)) system.getVortexIconLoad = () => pickBy(`vortex:${system.id}`, [null, undefined, 0, 2, '3/4']);
    if (random.chance(0.15)) system.canSelectForAbduction = (s: Any) => yes(`canAbduct:${k(s, system)}`, 0.5);
    if (random.chance(0.15)) system.getAbductionOrder = () => (yes(`abduction:${system.id}`, 0.5) ? { id: 1 } : null);
    if (random.chance(0.3)) system.hasPendingDockingOrder = () => yes(`pendingDock:${system.id}`, 0.5);
    if (random.chance(0.6)) system.reopenSpecialTargeting = act('system.reopenSpecialTargeting', (s: Any) => yes(`reopen:${k(s, system)}`, 0.5));

    const ship: Any = {
        __ship: true,
        id: random.int(1, 9),
        userid: random.pick([0, 1, 1, 2]),
        flight: random.chance(0.15),
        mine: random.chance(0.08),
        removed: random.chance(clicky ? 0.15 : 0.08),
        systems: [system]
    };

    const gamephase = focus === 'lobby' ? -2
        : focus === 'hangar' ? random.pick([-1, -1, 3, 3, 3, 1])
            : clicky ? random.pick([1, 1, 3, 3, 3, 5, 5, -1, 2])
                : random.pick([-2, -1, 1, 2, 3, 4, 5]);
    const otherShipId = random.pick([ship.id, ship.id + 1]);
    const gamedata: Any = {
        gamephase,
        waiting: random.chance(clicky ? 0.08 : 0.2),
        replay: random.chance(0.05),
        isMyShip: (s: Any) => yes(`isMyShip:${s?.id}`, 0.7),
        rules: random.pick([undefined, { friendlyFire: 1 }, { friendlyFire: 1 }, { friendlyFire: 0 }]),
        selectedSystems: random.chance(0.5) ? [{ ship: { id: otherShipId } }] : []
    };
    const lobbyCommit = random.pick(['fn', 'absent']);
    if (lobbyCommit === 'fn') gamedata.fleetIsCommitted = () => yes('committed', 0.3);

    const destroyedP = focus === 'destroyed' ? 0.6 : focus === 'hangar' ? 0.05 : 0.12;
    const shipManager: Any = {
        systems: {
            initializeSystem: (x: Any) => x,
            isDestroyed: (s: Any, x: Any) => yes(`sysDestroyed:${k(s, x)}`, destroyedP),
            hasBorderHighlight: (s: Any, x: Any) => pickBy(`highlight:${k(s, x)}`, ['Yellow', 'Orange', 'Red', false, false, undefined]),
            getSystemListByName: (s: Any, n: Any) => new Array(pickBy(`list:${s?.id}:${n}`, [1, 2])).fill({}),
            getOutput: (s: Any, x: Any) => pickBy(`output:${k(s, x)}`, [0, 3, 99, -1])
        },
        isDestroyedByDamage: (s: Any) => yes(`byDamage:${s?.id}`, 0.4),
        isDestroyed: (s: Any, x?: Any) => yes(`isDestroyed:${k(s, x)}`, x === undefined ? 0.08 : destroyedP),
        isAdrift: (s: Any) => yes(`adrift:${s?.id}`, 0.15),
        movement: {
            isRolling: (s: Any) => yes(`rolling:${s?.id}`, 0.2),
            getRemainingEngineThrust: (s: Any) => pickBy(`thrust:${s?.id}`, [0, 4, 7])
        },
        power: {
            isOffline: (s: Any, x: Any) => yes(`offline:${k(s, x)}`, 0.15),
            isBoosted: (s: Any, x: Any) => yes(`boosted:${k(s, x)}`, 0.2),
            isOverloading: (s: Any, x: Any) => yes(`overloading:${k(s, x)}`, 0.5),
            getReactorPower: (s: Any, x: Any) => pickBy(`reactor:${k(s, x)}`, [-2, 0, 3])
        },
        criticals: {
            hasCriticalsIcon: (x: Any) => yes(`crits:${x?.id}`, 0.3),
            hasOnlyCritical: (x: Any, crit: Any, flag: Any) => yes(`only:${x?.id}:${crit}:${flag}`, 0.3)
        }
    };
    if (random.chance(0.8)) shipManager.movement.isPivoting = (s: Any) => pickBy(`pivot:${s?.id}`, ['no', 'no', 'left', false]);

    const weaponManager: Any = {
        isSelectedWeapon: (x: Any) => yes(`selected:${x?.id}`, 0.25),
        hasFiringOrder: (s: Any, x: Any) => pickBy(`hasOrder:${k(s, x)}`, [false, false, true, true, 'self', 0]),
        getFiringOrder: (s: Any, x: Any) => ({ shots: pickBy(`orderShots:${k(s, x)}`, [1, 2, 3]) }),
        getCalledShotInfo: (s: Any, x: Any) => pickBy(`called:${k(s, x)}`, [null, null, { id: 3 }, undefined]),
        canManuallyInterceptWith: (s: Any, x: Any) => yes(`manualIntercept:${k(s, x)}`, 0.15),
        isInterceptOnly: (s: Any, x: Any) => yes(`interceptOnly:${k(s, x)}`, 0.25),
        hasMeteorDefence: (s: Any, x: Any) => yes(`meteor:${k(s, x)}`, 0.15),
        isLoaded: (x: Any) => yes(`loaded:${x?.id}`, 0.7),
        isLoadedAlternate: (x: Any) => yes(`loadedAlt:${x?.id}`, 0.4),
        getWeaponCurrentLoading: (x: Any) => pickBy(`load:${x?.id}`, [0, 1, 2, 6]),
        selectWeapon: act('weaponManager.selectWeapon'),
        unSelectWeapon: act('weaponManager.unSelectWeapon'),
        selectAllWeapons: act('weaponManager.selectAllWeapons')
    };

    const confirmKind = random.pick(focus === 'hangar' ? ['all', 'all', 'all', 'some', 'none', 'absent'] : ['all', 'all', 'some', 'none', 'absent']);
    const confirm: Any = confirmKind === 'absent' ? undefined : {};
    if (confirmKind === 'all' || confirmKind === 'some') {
        confirm.hangarDeployDock = act('confirm.hangarDeployDock');
        confirm.lcvLaunch = act('confirm.lcvLaunch');
        if (confirmKind === 'all') confirm.hangarLaunch = act('confirm.hangarLaunch');
    }

    const globals: Record<string, unknown> = {
        gamedata,
        shipManager,
        weaponManager,
        damageManager: { getDamage: (s: Any, x: Any) => pickBy(`damage:${k(s, x)}`, [0, 1, 3, 25]) },
        AssetManager: { getSmartImagePath: (p: string) => `asset:${p}` },
        uiEvents: { relay: act('uiEvents.relay') },
        matchMedia: (query: string) => ({ media: query, matches: yes(`coarse:${query}`, 0.4) }),
        officers: random.chance(0.6) ? {
            picking: yes('picking', 0.3),
            pickTarget: act('officers.pickTarget', (s: Any, x: Any) => yes(`pickTarget:${k(s, x)}`, 0.5)),
            isPickTarget: (s: Any, x: Any) => yes(`isPickTarget:${k(s, x)}`, 0.2),
            postState: (s: Any, id: Any) => pickBy(`postState:${s?.id}:${id}`, [null, null, 'serving', 'disabled', 'killed', 'moving']),
            describePost: (s: Any, id: Any) => `Post ${s?.id}/${id}`
        } : undefined,
        emStorm: random.chance(0.5) ? {
            isActive: () => yes('stormActive', 0.7),
            isEMShield: (x: Any) => yes(`emShield:${x?.id}`, 0.6),
            isDeclared: (x: Any) => yes(`stormDeclared:${x?.id}`, 0.6)
        } : undefined,
        systemEnhancements: random.chance(0.6) ? { hasAny: (s: Any, id: Any) => yes(`enh:${s?.id}:${id}`, 0.4) } : undefined,
        DeploymentDock: random.pick([undefined, {}, { shipHasOpenableDockDialog: (s: Any) => yes(`openDock:${s?.id}`, 0.6) },
            { shipHasOpenableDockDialog: (s: Any) => yes(`openDock:${s?.id}`, 0.6) }]),
        confirm,
        lcvRailLaunchable: random.chance(0.75) ? (s: Any, x: Any) => yes(`lcvLaunchable:${k(s, x)}`, 0.6) : undefined,
        lastTouchActiveTime: random.pick([undefined, undefined, 0, NOW - 500, NOW - 999, NOW - 1000, NOW - 1001, NOW - 5000]),
        __iconCardPinned: random.chance(0.5)
    };

    const menuTarget = random.pick(['none', 'none', 'this', 'otherShip', 'otherSystem']);
    const target = menuTarget === 'this' ? [ship, system]
        : menuTarget === 'otherShip' ? [{ ...ship }, system]
            : menuTarget === 'otherSystem' ? [ship, { id: system.id + 1 }] : [null, null];
    (LegacyMenuTarget as Any).setMenuTarget(target[0], target[1]);
    TsMenuTarget.setMenuTarget(target[0], target[1]);

    const props = {
        ship,
        system,
        scs: random.chance(0.3),
        fighter: random.chance(0.2),
        destroyed: random.chance(focus === 'destroyed' ? 0.4 : 0.05),
        mirror: random.chance(0.25)
    };
    return { ship, system, globals, props };
}

// ── Rendering and interacting ───────────────────────────────────────────────────────────────────

let current: { tools: WorldTools; styleHost: HTMLElement } | undefined;

/* Each run injects its styles into its own host (a fresh styled-components sheet), dropped when the next run starts:
   the icon's many prop combinations would otherwise pile up thousands of rules, and the harness re-reads every
   <style> in the document at each snapshot. */
function freshStyleHost(): HTMLElement {
    current?.styleHost.remove();
    const host = document.createElement('div');
    document.head.appendChild(host);
    return host;
}

const PARENT_EVENTS = ['onClick', 'onContextMenu', 'onMouseOver', 'onMouseOut', 'onTouchStart', 'onTouchMove', 'onTouchEnd', 'onTouchCancel'];
function wrapped(Component: React.ComponentType<Any>): React.ComponentType<Any> {
    return function Parent(props: Any) {
        const handlers: Record<string, unknown> = {};
        for (const name of PARENT_EVENTS) handlers[name] = () => current?.tools.log.push(['parent', name]);
        const host = current?.styleHost;
        const inner = React.createElement('div', handlers, React.createElement(Component, props));
        return host ? React.createElement(StyleSheetManager, { target: host }, inner) : inner;
    };
}
const LegacyWrapped = wrapped(LegacySystemIcon);
const TsWrapped = wrapped(TsSystemIcon);

const iconOf = (c: HTMLElement) => c.firstElementChild?.firstElementChild as HTMLElement | null;
const lastTouch = () => {
    const v = (window as Any).lastTouchActiveTime;
    return typeof v === 'number' ? v - NOW : v;
};
function record(type: string, notPrevented: boolean) {
    current?.tools.log.push(['dispatched', type, !notPrevented, lastTouch()]);
}

type Where = 'icon' | 'child';
const targetOf = (c: HTMLElement, where: Where) => {
    const icon = iconOf(c);
    if (!icon) return null;
    return where === 'child' ? (icon.lastElementChild as HTMLElement | null) ?? icon : icon;
};

function mouse(c: HTMLElement, type: string, where: Where, related?: 'none' | 'inside' | 'self' | 'outside') {
    const el = targetOf(c, where);
    if (!el) return;
    const icon = iconOf(c) as HTMLElement;
    const relatedTarget = related === 'inside' ? (icon.firstElementChild ?? icon) : related === 'self' ? icon : related === 'outside' ? document.body : null;
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: type === 'contextmenu' ? 2 : 0, relatedTarget });
    record(type, el.dispatchEvent(event));
}

const touchAt = { x: 50, y: 50 };
function touch(c: HTMLElement, type: string, dx = 0, dy = 0) {
    const el = targetOf(c, 'icon');
    if (!el) return;
    const event = new Event(type, { bubbles: true, cancelable: true });
    const point = { clientX: touchAt.x + dx, clientY: touchAt.y + dy, identifier: 0, target: el, pageX: 0, pageY: 0, screenX: 0, screenY: 0 };
    const list = type === 'touchend' || type === 'touchcancel' ? [] : [point];
    Object.defineProperty(event, 'touches', { value: list });
    Object.defineProperty(event, 'targetTouches', { value: list });
    Object.defineProperty(event, 'changedTouches', { value: [point] });
    record(type, el.dispatchEvent(event));
}

function advance(ms: number) {
    vi.advanceTimersByTime(ms);
    current?.tools.log.push(['advanced', ms, lastTouch()]);
}

function makeSteps(seed: number): Step[] {
    const focus = focusOf(seed);
    const random = createRandom(seed * 31 + 7);
    const steps: Step[] = [];
    const add = (label: string, run: (c: HTMLElement) => void) => steps.push({ label: `${steps.length} ${label}`, run });
    const rel = () => random.pick(['none', 'inside', 'self', 'outside'] as const);
    const where = (): Where => (random.chance(0.3) ? 'child' : 'icon');
    const mouseStep = () => {
        const type = random.pick(['mouseover', 'mouseout']);
        const w = where();
        const r = rel();
        add(`${type} ${w} ${r}`, (c) => mouse(c, type, w, r));
    };
    const clickStep = () => {
        const w = where();
        add(`click ${w}`, (c) => mouse(c, 'click', w));
    };
    const advanceStep = () => {
        const ms = random.pick([1, 100, 299, 300, 399, 400, 401, 600, 999, 1000, 1001]);
        add(`advance ${ms}`, () => advance(ms));
    };
    const touchSequence = () => {
        add('touchstart', (c) => touch(c, 'touchstart'));
        if (random.chance(0.5)) {
            const d = random.pick([0, 5, 10, 10.5, 11, -10, -11, 30]);
            const axis = random.pick(['x', 'y']);
            add(`touchmove ${axis} ${d}`, (c) => touch(c, 'touchmove', axis === 'x' ? d : 0, axis === 'y' ? d : 0));
        }
        if (random.chance(0.8)) advanceStep();
        const end = random.chance(0.8) ? 'touchend' : 'touchcancel';
        add(end, (c) => touch(c, end));
        if (random.chance(0.7)) clickStep();
        if (random.chance(0.5)) mouseStep();
        if (random.chance(0.5)) advanceStep();
        if (random.chance(0.4)) mouseStep();
    };

    switch (focus) {
        case 'click':
        case 'hangar':
            for (let n = random.int(1, 3); n > 0; n--) clickStep();
            if (random.chance(0.3)) add('contextmenu', (c) => mouse(c, 'contextmenu', where()));
            break;
        case 'pointer':
            for (let n = random.int(3, 7); n > 0; n--) {
                const r = random.next();
                if (r < 0.5) mouseStep();
                else if (r < 0.7) advanceStep();
                else if (r < 0.85) add('contextmenu', (c) => mouse(c, 'contextmenu', where()));
                else clickStep();
            }
            break;
        case 'touch':
            for (let n = random.int(1, 2); n > 0; n--) touchSequence();
            break;
        default:
            if (random.chance(0.6)) clickStep();
            if (random.chance(0.4)) add('contextmenu', (c) => mouse(c, 'contextmenu', where()));
            if (random.chance(0.3)) mouseStep();
    }
    return steps;
}

function scenario(seed: number): ComponentScenario {
    return {
        label: `seed ${seed}`,
        setup: (tools) => {
            current = { tools, styleHost: freshStyleHost() };
            vi.clearAllTimers();
            vi.setSystemTime(NOW);
            const fixture = buildFixture(seed, tools.log);
            return { props: fixture.props, globals: fixture.globals };
        },
        steps: makeSteps(seed)
    };
}

/** Seeds whose legacy icon drew the invalid plain firing glow (ts-client-fixes reactSystem). */
const invalidGlowSeeds = new Set<number>();

function expectSame(seed: number): ComponentRun {
    const s = scenario(seed);
    const expected = runComponent(LegacyWrapped, s);
    const actual = runComponent(TsWrapped, s);
    expect(actual.errors.map((e) => e.replace(/\bwindow\./g, '')), `seed ${seed}: errors`).toEqual(expected.errors);
    expect(actual.calls, `seed ${seed}: outgoing calls`).toEqual(expected.calls);
    expect(actual.snapshots.length).toBe(expected.snapshots.length);
    expected.snapshots.forEach((snapshot, i) => {
        // ts-client-fixes reactSystem: legacy's plain firing glow repeats the property name inside the value (invalid CSS)
        // (the TS fix, tested here: the guard below counts the seeds that reach it)
        const legacyText = JSON.stringify(snapshot.dom ?? null);
        if (legacyText.includes('box-shadow:box-shadow:')) invalidGlowSeeds.add(seed);
        const legacyDom = JSON.parse(legacyText.replace(/box-shadow:box-shadow:/g, 'box-shadow:'));
        expect(actual.snapshots[i]?.dom ?? null, `seed ${seed}: DOM after ${snapshot.label}`).toEqual(legacyDom);
    });
    return expected;
}

describe('SystemIcon: rendered icon and what its clicks, hovers, touches and right-clicks send', () => {
    it('matches legacy on 2,500 seeded systems, phases, manager answers and event sequences', async () => {
        const runs: ComponentRun[] = [];
        const seeds = Number(process.env.ICON_SEEDS ?? 2500);
        try {
            for (let seed = 1; seed <= seeds; seed++) runs.push(expectSame(seed));
        } finally {
            current?.styleHost.remove();
            current = undefined;
        }

        // Guards: every look must have been drawn, every action and branch reached.
        const doms = runs.map((r) => JSON.stringify(r.snapshots[0]?.dom ?? null));
        const counts: Record<string, number> = {};
        const looks: Record<string, string> = {
            calledShot: '2px solid #ff3366', meteor: '1px solid #d9a441', intercept: '1px solid #52b352', firing: '1px solid #eb5c15',
            pending: '2px solid #00e5ff', yellow: '1px solid #e1b000', orange: '2px solid #ff6d3c', red: '2px solid #ff0000',
            plain: '1px solid #496791', selected: '#4e6c91', off: '#852d2d', boosted: '#cca300', loadedAlt: '#CD9E9E',
            blur: 'blur(1px)', offline: 'offline.png', mirror: 'scaleX(-1)', scs: '3px 0', loadingFade: 'orange', dockFade: '#1a4a6e',
            dockedText: 'position:relative;z-index:1;', outline: 'outline:2px solid', comet: '☄', storm: '⚡', star: '✦',
            infinity: '∞', tick: '✓', crosshair: '⊕', overloadShots: '"S2"', overloadTurns: '(1)/', thrusterArt: 'asset:./img/systemicons/thruster',
            iconPath: 'asset:./img/systemicons/laser.png', nameArt: 'asset:./img/systemicons/scanner.png', critBar: '#ed6738',
            cyanBar: '#00ffff', greenBar: '#427231', insigniaKilled: '#ff4d4f', postTitle: 'Post ', fullBar: 'width:100%'
        };
        for (const [key, text] of Object.entries(looks)) counts[key] = doms.filter((d) => d.includes(text)).length;
        const calls = runs.flatMap((r) => r.calls);
        if (process.env.ICON_DEBUG) {
            const tally = (xs: string[]) => xs.reduce<Record<string, number>>((o, x) => ((o[x] = (o[x] ?? 0) + 1), o), {});
            (await import("fs")).writeFileSync(process.env.ICON_DEBUG, JSON.stringify({ counts, calls: tally(calls.map((e) => e.slice(0, e[0] === 'call' && e[1] === 'uiEvents.relay' ? 3 : e[0] === 'dispatched' ? 3 : 2).join(' '))),
                errors: runs.flatMap((r) => r.errors).slice(0, 5), nErr: runs.filter((r) => r.errors.length).length }));
        }
        for (const [key, n] of Object.entries(counts)) expect(n, `look ${key}`).toBeGreaterThan(8);
        expect(invalidGlowSeeds.size, 'seeds where legacy drew the invalid firing glow and TS the valid one').toBeGreaterThan(8);
        const noBar = doms.filter((d) => !d.includes('height:7px') && !d.includes('height: 7px')).length;
        expect(noBar, 'fighter icons without a health bar').toBeGreaterThan(8);

        const relays = calls.filter((e) => e[1] === 'uiEvents.relay').map((e) => String(e[2]));
        for (const name of ['SystemClicked', 'SystemTargeted', 'SystemMouseOver', 'SystemMouseOut']) {
            expect(relays.filter((x) => x === name).length, `relay ${name}`).toBeGreaterThan(30);
        }
        const actions = calls.filter((e) => e[0] === 'call').map((e) => String(e[1]));
        for (const a of ['weaponManager.selectWeapon', 'weaponManager.unSelectWeapon', 'weaponManager.selectAllWeapons', 'confirm.hangarDeployDock',
            'confirm.hangarLaunch', 'confirm.lcvLaunch', 'system.reopenSpecialTargeting', 'officers.pickTarget']) {
            expect(actions.filter((x) => x === a).length, `${a} called`).toBeGreaterThan(8);
        }
        const dispatched = calls.filter((e) => e[0] === 'dispatched');
        for (const type of ['click', 'contextmenu', 'mouseover', 'mouseout', 'touchstart', 'touchmove', 'touchend', 'touchcancel']) {
            expect(dispatched.filter((e) => e[1] === type && e[2] === true).length, `${type} prevented`).toBeGreaterThan(type.startsWith('touch') ? -1 : 20);
            expect(dispatched.filter((e) => e[1] === type && e[2] === false).length, `${type} not prevented`).toBeGreaterThan(10);
        }
        const parent = calls.filter((e) => e[0] === 'parent').map((e) => String(e[1]));
        for (const p of ['onClick', 'onContextMenu', 'onMouseOver', 'onMouseOut']) expect(parent.filter((x) => x === p).length, `parent ${p}`).toBeGreaterThan(8);
        // Long presses that fired, and touchends that restarted the ghost shield.
        const longPress = runs.filter((r) => r.calls.some((e, i) => e[2] === 'SystemMouseOver' && r.calls[i + 1]?.[0] === 'advanced')).length;
        expect(longPress, 'long presses').toBeGreaterThan(20);
        const errors = runs.filter((r) => r.errors.length > 0).length;
        expect(errors, 'runs with errors').toBeLessThan(seeds / 10);
        (globalThis as Any).__iconGuardCounts = { counts, relays: relays.length, actions: actions.length, longPress, errors, noBar };
    }, 60_000); // heavy: ~10 s alone, slower under the full suite's load
});

// ── Exports ─────────────────────────────────────────────────────────────────────────────────────

describe('SystemIcon: exports', () => {
    it('export the same names', () => {
        expect(Object.keys(TsModule).sort()).toEqual(Object.keys(LegacyModule).sort());
    });

    it('OfficerInsignia matches legacy in every state', () => {
        for (const state of ['serving', 'disabled', 'killed', 'moving', 'odd', undefined]) {
            for (const title of ['Captain', '', undefined]) {
                expectSameComponent(L.OfficerInsignia, T.OfficerInsignia, {
                    label: `insignia ${state} ${title}`,
                    setup: () => ({ props: { state, title } })
                });
            }
        }
    });

    it('EnhancementStar matches legacy', () => {
        expectSameComponent(L.EnhancementStar, T.EnhancementStar, {
            label: 'star',
            setup: () => ({ props: { title: 'x', children: '✦' } })
        });
    });
});
