/**
 * React UI (Phase 4): shipWindow/FighterIcon and shipWindow/FighterList, legacy .js vs .tsx. One craft's card in a
 * flight's ship window: the overlay (DOCKED > SPLIT > DROPOUT > JUMPED > DESTROYED on a lost craft, CUT OFF on a living
 * one), the health bar (the lobby's pre-battle reading via battleDamage.fighterHealth, or damageManager.getDamage; the
 * crits colour from the craft's own and the flight's crits, cyan when only LaunchedThisTurn), the fwd/aft system rows,
 * the officer insignia and the icon art; and what its hovers, touches and health-bar clicks send out.
 *
 * Each world builds its own seeded fixture. The managers' queries are answered from a hash of (seed, query, ship id,
 * craft id), so the answers do not depend on the order of the queries; only the actions are logged (uiEvents.relay
 * and SystemIcon's own actions), plus what reached a parent element, whether each dispatched event had its default
 * prevented, and window.lastTouchActiveTime after every step. The SystemIcons inside are each world's own real one
 * (legacy inside legacy, the .tsx inside the .tsx).
 *
 * Date, setTimeout and clearTimeout are faked: the 400ms long press, the 300ms touch flag and the 1000ms ghost-mouse
 * shield run as steps. SystemCard is mocked at both paths (only isCardPinned is used by SystemIcon).
 */
import * as React from 'react';
import { StyleSheetManager } from 'styled-components';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import LegacyFighterIcon from 'legacyReact/shipWindow/FighterIcon';
import LegacyFighterList from 'legacyReact/shipWindow/FighterList';
import TsFighterIcon from '../../source/public/client-ts/UI/reactJs/shipWindow/FighterIcon';
import TsFighterList from '../../source/public/client-ts/UI/reactJs/shipWindow/FighterList';
import * as LegacyMenuTarget from 'legacyReact/helpers/menuTarget';
import * as TsMenuTarget from '../../source/public/client-ts/UI/reactJs/helpers/menuTarget';
import { createRandom } from './support/random';
import { runComponent, type ComponentRun, type ComponentScenario, type LogEntry, type Step, type WorldTools } from './support/reactHarness';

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
        if (v.__craft) return `craft#${String(v.id)}`;
        if ('id' in v) return `sys#${String(v.id)}`;
        return Object.fromEntries(Object.entries(v).map(([key, x]) => [key, idOf(x)]));
    }
    return value;
};

type Focus = 'overlay' | 'bar' | 'lobby' | 'pointer' | 'touch';
const FOCI: Focus[] = ['overlay', 'overlay', 'overlay', 'bar', 'bar', 'lobby', 'lobby', 'pointer', 'pointer', 'touch', 'touch', 'touch'];
const focusOf = (seed: number): Focus => createRandom(seed * 13 + 5).pick(FOCI);

const SYSTEM_NAMES = ['mediumLaser', 'ionCannon', 'thruster', 'engine', 'fighterMissile', 'structure', 'scanner'];

function buildCraft(random: Random, id: number, focus: Focus): Any {
    const maxhealth = random.pick([6, 8, 10, 12]);
    const damage: Any[] = [];
    const entries = random.pick([0, 0, 1, 2, 3]);
    for (let n = 0; n < entries; n++) {
        damage.push({
            damageclass: random.chance(focus === 'overlay' ? 0.45 : 0.2) ? 'HyperspaceJump' : random.pick(['', 'Standard', 'Raking', undefined]),
            damage: random.pick([0, 2, 3, 5, 6, 8, 10, 12, 20]),
            armour: random.pick([0, 0, 1, 2, 3, 7, 30])
        });
    }
    // An entry that lands the non-jump total exactly on maxhealth (the `<` boundary).
    if (random.chance(0.25)) {
        const a = random.pick([0, 1, 3]);
        damage.push({ damageclass: 'Standard', damage: maxhealth + a, armour: a });
    }
    const systems: Any[] = [];
    for (let n = random.int(0, 4); n > 0; n--) {
        const weapon = random.chance(0.6);
        systems.push({
            id: id * 10 + n,
            name: random.pick(SYSTEM_NAMES),
            weapon,
            location: random.pick([0, 1, 1, '1', 2, 3]),
            direction: random.int(1, 6),
            maxhealth: random.pick([1, 4, 6]),
            loadingtime: random.pick([1, 2]),
            iconPath: random.pick([undefined, 'laser.png']),
            output: random.pick([0, 2]),
            isTargetable: true
        });
    }
    return {
        __craft: true,
        id,
        name: 'fighter',
        maxhealth,
        iconPath: random.pick(['img/ships/raptor.png', 'img/ships/odd name.png', undefined]),
        damage: random.chance(0.05) ? undefined : damage,
        systems
    };
}

interface Fixture {
    ship: Any;
    fighter: Any;
    globals: Record<string, unknown>;
}

function buildFixture(seed: number, log: LogEntry[], craftCount?: number): Fixture {
    const random: Random = createRandom(seed);
    const focus = focusOf(seed);
    const yes = (key: string, p: number) => hash01(`${seed}|${key}`) < p;
    const pickBy = <V>(key: string, items: readonly V[]): V => items[Math.floor(hash01(`${seed}|${key}`) * items.length)] as V;
    const k = (ship: Any, system?: Any) => `${ship?.id}:${system?.id}`;
    const act = (path: string, impl?: (...args: Any[]) => unknown) => (...args: Any[]) => {
        log.push(['call', path, ...args.map(idOf)]);
        return impl ? impl(...args) : undefined;
    };

    const count = craftCount ?? random.int(1, 4);
    const crafts: Any[] = [];
    for (let n = 0; n < count; n++) crafts.push(buildCraft(random, 100 + n * 7 + random.int(0, 3), focus));
    const ship: Any = {
        __ship: true,
        id: random.int(1, 9),
        userid: random.pick([0, '0', 1, 1, 2]),
        flight: random.pick([true, true, true, true, 1, false, undefined]),
        systems: crafts
    };
    const fighter = random.pick(crafts);

    const gamephase = focus === 'lobby' ? random.pick([-2, -2, -2, '-2'])
        : focus === 'bar' ? random.pick([-2, -2, -1, 1, 3])
            : random.pick([-2, -1, 1, 2, 3, 4]);
    const gamedata: Any = {
        gamephase,
        waiting: random.chance(0.1),
        replay: false,
        isMyShip: (s: Any) => yes(`isMyShip:${s?.id}`, 0.7),
        rules: undefined,
        selectedSystems: []
    };
    {
        const commit = random.pick(['fn', 'fn', 'absent', 'true']);
        if (commit === 'fn') gamedata.fleetIsCommitted = () => yes('committed', 0.35);
        else if (commit === 'true') gamedata.fleetIsCommitted = true;
    }

    const destroyedP = focus === 'overlay' ? 0.6 : 0.2;
    const critOf = (key: string) => {
        const n = pickBy(`${key}:n`, [0, 0, 1, 1, 2]);
        const out: Any[] = [];
        for (let i = 0; i < n; i++) out.push({ phpclass: pickBy(`${key}:${i}`, ['LaunchedThisTurn', 'LaunchedThisTurn', 'FirstStrike', 'OutputReduced1']) });
        return out;
    };
    const shipManager: Any = {
        systems: {
            initializeSystem: (x: Any) => x,
            isDestroyed: (s: Any, x: Any) => yes(`sysDestroyed:${k(s, x)}`, x?.__craft ? destroyedP : 0.1),
            hasBorderHighlight: (s: Any, x: Any) => pickBy(`highlight:${k(s, x)}`, ['Yellow', false, false, undefined]),
            getSystemListByName: () => [{}],
            getOutput: (s: Any, x: Any) => pickBy(`output:${k(s, x)}`, [0, 3])
        },
        isDestroyedByDamage: (s: Any) => yes(`byDamage:${s?.id}`, 0.2),
        isDestroyed: (s: Any, x?: Any) => yes(`isDestroyed:${k(s, x)}`, 0.1),
        isAdrift: () => false,
        movement: {
            isRolling: () => false,
            getRemainingEngineThrust: () => 0,
            isPivoting: () => 'no'
        },
        power: {
            isOffline: (s: Any, x: Any) => yes(`offline:${k(s, x)}`, 0.1),
            isBoosted: () => false,
            isOverloading: () => false,
            getReactorPower: () => 0
        },
        criticals: {
            hasCriticalsIcon: (x: Any) => yes(`critsIcon:${x?.id}`, 0.2),
            hasOnlyCritical: () => false,
            isDockedFighter: (x: Any) => yes(`docked:${x?.id}`, focus === 'overlay' ? 0.2 : 0.08),
            isSplitLaunchedFighter: (x: Any) => yes(`split:${x?.id}`, focus === 'overlay' ? 0.25 : 0.08),
            isDisengagedFighter: (x: Any) => yes(`dropout:${x?.id}`, focus === 'overlay' ? 0.3 : 0.08),
            isCutOffFighter: (x: Any) => yes(`cutoff:${x?.id}`, focus === 'overlay' ? 0.3 : 0.08),
            getAllCriticals: (x: Any) => critOf(`own:${x?.id}`),
            isSampleCraft: (s: Any, x: Any) => yes(`sample:${k(s, x)}`, 0.4),
            getFlightCriticals: (s: Any) => critOf(`flight:${s?.id}`)
        }
    };

    const weaponManager: Any = {
        isSelectedWeapon: (x: Any) => yes(`selected:${x?.id}`, 0.2),
        hasFiringOrder: () => false,
        getFiringOrder: () => ({ shots: 1 }),
        getCalledShotInfo: () => null,
        canManuallyInterceptWith: () => false,
        isInterceptOnly: () => false,
        hasMeteorDefence: () => false,
        isLoaded: (x: Any) => yes(`loaded:${x?.id}`, 0.7),
        isLoadedAlternate: () => false,
        getWeaponCurrentLoading: () => 1,
        selectWeapon: act('weaponManager.selectWeapon'),
        unSelectWeapon: act('weaponManager.unSelectWeapon'),
        selectAllWeapons: act('weaponManager.selectAllWeapons')
    };

    const globals: Record<string, unknown> = {
        gamedata,
        shipManager,
        weaponManager,
        damageManager: { getDamage: (s: Any, x: Any) => pickBy(`damage:${k(s, x)}`, [0, 0, 1, 3, 6, 10, 25]) },
        battleDamage: { fighterHealth: (s: Any, n: Any) => pickBy(`fh:${s?.id}:${n}`, [0, 3, 6, 10, 2.5, 12]) },
        AssetManager: { getSmartImagePath: (p: string) => `asset:${p}` },
        uiEvents: { relay: act('uiEvents.relay') },
        matchMedia: (query: string) => ({ media: query, matches: false }),
        officers: random.chance(0.6) ? {
            picking: false,
            pickTarget: act('officers.pickTarget'),
            isPickTarget: () => false,
            postState: (s: Any, id: Any) => pickBy(`postState:${s?.id}:${id}`, [null, null, 'serving', 'disabled', 'killed', 'moving']),
            describePost: (s: Any, id: Any) => `Post ${s?.id}/${id}`
        } : undefined,
        emStorm: undefined,
        systemEnhancements: undefined,
        DeploymentDock: undefined,
        confirm: undefined,
        lcvRailLaunchable: undefined,
        lastTouchActiveTime: random.pick([undefined, undefined, 0, NOW - 500, NOW - 999, NOW - 1000, NOW - 1001, NOW - 5000]),
        __iconCardPinned: false
    };

    (LegacyMenuTarget as Any).setMenuTarget(null, null);
    TsMenuTarget.setMenuTarget(null, null);
    return { ship, fighter, globals };
}

// ── Rendering and interacting ───────────────────────────────────────────────────────────────────

let current: { tools: WorldTools; styleHost: HTMLElement } | undefined;

function freshStyleHost(): HTMLElement {
    current?.styleHost.remove();
    const host = document.createElement('div');
    document.head.appendChild(host);
    return host;
}

const PARENT_EVENTS = ['onClick', 'onMouseOver', 'onMouseOut', 'onTouchStart', 'onTouchMove', 'onTouchEnd', 'onTouchCancel'];
function wrapped(Component: React.ComponentType<Any>): React.ComponentType<Any> {
    return function Parent(props: Any) {
        const handlers: Record<string, unknown> = {};
        for (const name of PARENT_EVENTS) handlers[name] = () => current?.tools.log.push(['parent', name]);
        const host = current?.styleHost;
        const inner = React.createElement('div', handlers, React.createElement(Component, props));
        return host ? React.createElement(StyleSheetManager, { target: host }, inner) : inner;
    };
}
const LegacyIconWrapped = wrapped(LegacyFighterIcon);
const TsIconWrapped = wrapped(TsFighterIcon);
const LegacyListWrapped = wrapped(LegacyFighterList);
const TsListWrapped = wrapped(TsFighterList);

const lastTouch = () => {
    const v = (window as Any).lastTouchActiveTime;
    return typeof v === 'number' ? v - NOW : v;
};
function record(type: string, notPrevented: boolean) {
    current?.tools.log.push(['dispatched', type, !notPrevented, lastTouch()]);
}

/* Where an event lands: the card itself, the health bar, its text, a system icon, the overlay label. */
type Where = 'card' | 'bar' | 'barText' | 'icon' | 'overlay';
let listMode = false;
let cardIndex = 0;
function cardOf(c: HTMLElement): HTMLElement | null {
    const outer = c.firstElementChild;
    if (!outer) return null;
    if (!listMode) return outer.firstElementChild as HTMLElement | null;
    const list = outer.firstElementChild;
    if (!list || list.childElementCount === 0) return null;
    return list.children[cardIndex % list.childElementCount] as HTMLElement;
}
function targetOf(c: HTMLElement, where: Where): HTMLElement | null {
    const card = cardOf(c);
    if (!card) return null;
    const faded = card.firstElementChild as HTMLElement | null;
    const bar = faded?.lastElementChild as HTMLElement | null;
    switch (where) {
        case 'card': return card;
        case 'bar': return bar ?? card;
        case 'barText': return (bar?.firstElementChild as HTMLElement | null) ?? card;
        case 'icon': return (faded?.firstElementChild?.firstElementChild as HTMLElement | null)
            ?? (faded?.children[1]?.firstElementChild as HTMLElement | null) ?? card;
        case 'overlay': return (card.children[1] as HTMLElement | undefined) ?? card;
    }
}

function mouse(c: HTMLElement, type: string, where: Where, firesTouch?: boolean | null) {
    const el = targetOf(c, where);
    if (!el) return;
    const event = new MouseEvent(type, { bubbles: true, cancelable: true });
    if (firesTouch !== undefined) {
        Object.defineProperty(event, 'sourceCapabilities', { value: firesTouch === null ? null : { firesTouchEvents: firesTouch } });
    }
    record(type, el.dispatchEvent(event));
}

const touchAt = { x: 50, y: 50 };
function touch(c: HTMLElement, type: string, where: Where, dx = 0, dy = 0) {
    const el = targetOf(c, where);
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
    const where = (): Where => random.pick(['card', 'card', 'card', 'bar', 'icon', 'overlay', 'barText'] as const);
    const mouseStep = () => {
        const type = random.pick(['mouseover', 'mouseout']);
        const w = where();
        const fires = random.pick([undefined, undefined, undefined, true, false, null] as const);
        add(`${type} ${w} ${String(fires)}`, (c) => mouse(c, type, w, fires));
    };
    const clickStep = () => {
        const w = random.pick(['bar', 'bar', 'barText', 'card', 'icon'] as const);
        add(`click ${w}`, (c) => mouse(c, 'click', w));
    };
    const advanceStep = (long = false) => {
        const ms = long ? random.pick([1000, 1001, 1200]) : random.pick([1, 100, 299, 300, 399, 400, 401, 600, 999, 1000, 1001]);
        add(`advance ${ms}`, () => advance(ms));
    };
    const touchSequence = () => {
        const w = random.pick(['card', 'card', 'card', 'bar', 'icon'] as const);
        add(`touchstart ${w}`, (c) => touch(c, 'touchstart', w));
        if (random.chance(0.5)) {
            const d = random.pick([0, 5, 10, 10.5, 11, -10, -11, 30]);
            const axis = random.pick(['x', 'y']);
            add(`touchmove ${axis} ${d}`, (c) => touch(c, 'touchmove', w, axis === 'x' ? d : 0, axis === 'y' ? d : 0));
        }
        if (random.chance(0.8)) advanceStep(random.chance(0.3));
        const end = random.chance(0.8) ? 'touchend' : 'touchcancel';
        add(end, (c) => touch(c, end, w));
        if (random.chance(0.4)) clickStep();
        if (random.chance(0.5)) advanceStep();
        if (random.chance(0.6)) mouseStep();
        if (random.chance(0.4)) advanceStep();
        if (random.chance(0.4)) mouseStep();
    };

    switch (focus) {
        case 'pointer':
            for (let n = random.int(3, 7); n > 0; n--) {
                const r = random.next();
                if (r < 0.6) mouseStep();
                else if (r < 0.85) advanceStep();
                else clickStep();
            }
            break;
        case 'touch':
            for (let n = random.int(1, 2); n > 0; n--) touchSequence();
            break;
        case 'lobby':
        case 'bar':
            for (let n = random.int(1, 2); n > 0; n--) clickStep();
            if (random.chance(0.5)) mouseStep();
            if (random.chance(0.3)) touchSequence();
            break;
        default:
            if (random.chance(0.4)) clickStep();
            if (random.chance(0.4)) mouseStep();
    }
    return steps;
}

function scenario(seed: number, list: boolean): ComponentScenario {
    return {
        label: `seed ${seed}`,
        setup: (tools) => {
            current = { tools, styleHost: freshStyleHost() };
            listMode = list;
            cardIndex = createRandom(seed * 7 + 3).int(0, 3);
            vi.clearAllTimers();
            vi.setSystemTime(NOW);
            const fixture = buildFixture(seed, tools.log, list ? createRandom(seed * 5 + 1).int(0, 5) : undefined);
            const props = list ? { ship: fixture.ship } : { ship: fixture.ship, fighter: fixture.fighter };
            return { props, globals: fixture.globals };
        },
        steps: makeSteps(seed)
    };
}

function expectSame(seed: number, list = false): ComponentRun {
    const s = scenario(seed, list);
    const expected = runComponent(list ? LegacyListWrapped : LegacyIconWrapped, s);
    const actual = runComponent(list ? TsListWrapped : TsIconWrapped, s);
    expect(actual.errors.map((e) => e.replace(/\bwindow\./g, '')), `seed ${seed}: errors`).toEqual(expected.errors);
    expect(actual.calls, `seed ${seed}: outgoing calls`).toEqual(expected.calls);
    expect(actual.snapshots.length).toBe(expected.snapshots.length);
    expected.snapshots.forEach((snapshot, i) => {
        expect(actual.snapshots[i]?.dom, `seed ${seed}: DOM after ${snapshot.label}`).toEqual(snapshot.dom);
    });
    return expected;
}

function runAll(seeds: number, list: boolean): ComponentRun[] {
    const runs: ComponentRun[] = [];
    try {
        for (let seed = 1; seed <= seeds; seed++) runs.push(expectSame(seed, list));
    } finally {
        current?.styleHost.remove();
        current = undefined;
        listMode = false;
    }
    return runs;
}

describe('FighterIcon: rendered craft card and what its hovers, touches and health-bar clicks send', () => {
    it('matches legacy on 1,500 seeded flights, craft, phases, manager answers and event sequences', async () => {
        const seeds = Number(process.env.FIGHTER_SEEDS ?? 1500);
        const runs = runAll(seeds, false);

        // Guards: every look drawn, every action and branch reached.
        const doms = runs.map((r) => JSON.stringify(r.snapshots[0]?.dom ?? null));
        const looks: Record<string, string> = {
            docked: '"DOCKED"', split: '"SPLIT"', dropout: '"DROPOUT"', jumped: '"JUMPED"', destroyedLabel: '"DESTROYED"', cutOff: '"CUT OFF"',
            fade: 'opacity:0.5', preBattleTitle: 'Apply pre-battle damage', dockedBar: '#00b8e6',
            benign: '#00ccff', critBar: '#ed6738', greenBar: '#427231', insignia: 'Post ', art: 'asset:img/ships/raptor.png',
            transparentText: 'color:transparent'
        };
        const counts: Record<string, number> = {};
        for (const [key, text] of Object.entries(looks)) counts[key] = doms.filter((d) => d.includes(text) || d.includes(text.replace(/"/g, '\\"'))).length;
        const calls = runs.flatMap((r) => r.calls);
        const relays = calls.filter((e) => e[1] === 'uiEvents.relay').map((e) => String(e[2]));
        const relayCounts: Record<string, number> = {};
        for (const name of ['SystemMouseOver', 'SystemMouseOut', 'FighterDamageClicked']) relayCounts[name] = relays.filter((x) => x === name).length;
        const longPress = calls.filter((e) => e[1] === 'uiEvents.relay' && e[2] === 'SystemMouseOver' && (e[3] as Any)?.showInfo === true && (e[3] as Any)?.craft).length;
        const parentClick = calls.filter((e) => e[0] === 'parent' && e[1] === 'onClick').length;
        const prevented = calls.filter((e) => e[0] === 'dispatched' && e[1] === 'click' && e[2] === true).length;
        const errors = runs.filter((r) => r.errors.length > 0).length;
        const guards = { counts, relayCounts, longPress, parentClick, prevented, errors };
        if (process.env.FIGHTER_DEBUG) (await import('fs')).writeFileSync(process.env.FIGHTER_DEBUG, JSON.stringify({ guards, errs: runs.flatMap((r) => r.errors).slice(0, 5) }));
        for (const [key, n] of Object.entries(counts)) expect(n, `look ${key}`).toBeGreaterThan(10);
        for (const [key, n] of Object.entries(relayCounts)) expect(n, `relay ${key}`).toBeGreaterThan(20);
        expect(longPress, 'long presses').toBeGreaterThan(20);
        expect(parentClick, 'clicks reaching the parent').toBeGreaterThan(20);
        expect(prevented, 'clicks prevented').toBeGreaterThan(20);
        expect(errors, 'runs with errors').toBeLessThan(seeds / 10);
    }, 60_000); // heavy: ~10 s alone, slower under the full suite's load
});

describe('FighterList: one card per craft', () => {
    it('matches legacy on 300 seeded flights of 0-5 craft', () => {
        const runs = runAll(Number(process.env.FIGHTER_LIST_SEEDS ?? 300), true);
        const cards = runs.map((r) => (JSON.stringify(r.snapshots[0]?.dom).match(/"(?:\d+(?:\.\d+)?|NaN) \/ \d+"/g) ?? []).length);
        expect(cards.filter((n) => n >= 3).length, 'lists of three or more cards').toBeGreaterThan(50);
        expect(cards.filter((n) => n === 0).length, 'empty lists').toBeGreaterThan(5);
        expect(runs.flatMap((r) => r.calls).filter((e) => e[1] === 'uiEvents.relay').length, 'relays from list cards').toBeGreaterThan(30);
    }, 60_000); // heavy: ~10 s alone, slower under the full suite's load
});
