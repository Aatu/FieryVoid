/**
 * React UI (Phase 4): shipWindow/ShipSection, legacy .js vs .tsx. One block of a ship window: the dotted panel (grid area,
 * alignment, width class, min height, hidden), the header bar (structure health fill, criticals colour, name with
 * nameOverride and the "Stbd" shortening, the enhancement star and officer insignia, the readout "54/60 A6" or a bought
 * mine's per-copy health) and the icon grid, whose ORDER comes from orderSystems (pick / pickOuter / findFriendForTwo /
 * reverseRowsOfThree per location, wide, and orderWide for the rest). Plus what the header's clicks, hovers and touches
 * send out.
 *
 * Each world renders its own real SystemIcon (legacy file / TS twin through the imports). Every icon system carries
 * iconPath `s<id>.png`, so its art URL lands in the compared CSS and the icon order can be read back from the DOM.
 * Lists are drawn from small name pools so names repeat in every grouping the helpers care about.
 *
 * Manager queries are answered from a hash of (seed, query, ids), so answers do not depend on query order. Logged:
 * uiEvents.relay (payloads by id), officers.pickTarget, events that reached a parent element, and
 * window.lastTouchActiveTime after each dispatch / timer advance. Date, setTimeout and clearTimeout are faked (the 400ms
 * long press, the 300ms touch flag, the 1000ms ghost-mouse shield). SystemCard is mocked at both paths (isCardPinned,
 * from the seed); SystemInfoButtons and helpers/menuTarget are each world's real module.
 */
import * as React from 'react';
import { StyleSheetManager } from 'styled-components';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import LegacyShipSection from 'legacyReact/shipWindow/ShipSection';
import TsShipSection from '../../source/public/client-ts/UI/reactJs/shipWindow/ShipSection';
import * as LegacyMenuTarget from 'legacyReact/helpers/menuTarget';
import * as TsMenuTarget from '../../source/public/client-ts/UI/reactJs/helpers/menuTarget';
import { createRandom } from './support/random';
import { runComponent, type ComponentRun, type ComponentScenario, type LogEntry, type Step, type WorldTools } from './support/reactHarness';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Random = ReturnType<typeof createRandom>;

vi.mock('../../source/public/client/UI/reactJs/system/SystemCard.js', () => ({
    isCardPinned: () => Boolean((globalThis as Any).__sectionCardPinned)
}));
vi.mock('../../source/public/client-ts/UI/reactJs/system/SystemCard.tsx', () => ({
    isCardPinned: () => Boolean((globalThis as Any).__sectionCardPinned)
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
        if ('id' in v) return `sys#${String(v.id)}`;
        return Object.fromEntries(Object.entries(v).map(([key, x]) => [key, idOf(x)]));
    }
    return value;
};

type Focus = 'order' | 'render' | 'click' | 'pointer' | 'touch' | 'mine';
const FOCI: Focus[] = ['order', 'order', 'order', 'order', 'render', 'render', 'click', 'click', 'click', 'pointer', 'touch', 'touch', 'mine', 'mine'];
const focusOf = (seed: number): Focus => createRandom(seed * 13 + 5).pick(FOCI);

const LOCATIONS = [0, 1, 2, 3, 4, 5, 31, 32, 41, 42, 0, 1, 3, 4, 31, 32, 41, 42, 6, 7];
const NAME_POOL = ['thruster', 'laser', 'engine', 'reactor', 'scanner', 'hangar', 'cnC'];

/** A list of icon systems with repeated names (plus, maybe, structures somewhere in it). */
function makeSystems(random: Random, idBase: number, focus: Focus): Any[] {
    const kinds = random.int(1, random.pick([2, 3, 4, 5]));
    const names = NAME_POOL.slice(0, NAME_POOL.length).sort(() => random.next() - 0.5).slice(0, kinds);
    const n = random.chance(0.2) ? random.pick([3, 4]) : focus === 'order' ? random.int(0, 16) : random.int(0, 9);
    const systems: Any[] = [];
    for (let i = 0; i < n; i++) {
        const id = idBase + i;
        systems.push({
            id,
            name: random.pick(names),
            weapon: random.chance(0.2),
            direction: random.int(1, 6),
            iconPath: `s${id}.png`,
            maxhealth: random.pick([4, 10, 20]),
            output: 0,
            isTargetable: true
        });
    }
    return systems;
}

interface Fixture {
    ship: Any;
    systems: Any[];
    structure: Any;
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
    const interactive = focus === 'click' || focus === 'pointer' || focus === 'touch' || focus === 'mine';

    const systems = makeSystems(random, 10, focus);
    const hasStructure = random.chance(interactive ? 0.92 : 0.7);
    const structure: Any = hasStructure ? {
        id: random.int(1, 9),
        name: 'structure',
        maxhealth: random.pick([1, 20, 54, 60, 120, 600]),
        isTargetable: random.pick([true, true, true, false]),
        orbitalMounted: random.chance(0.1),
        hideInShipWindow: random.chance(0.08)
    } : null;
    if (structure) {
        systems.splice(random.int(0, systems.length), 0, structure);
        //a second structure (never the header's) is filtered out of the icons too
        if (random.chance(0.1)) systems.splice(random.int(0, systems.length), 0, { ...structure, id: structure.id + 50 });
    }

    const ship: Any = {
        __ship: true,
        id: random.int(1, 9),
        userid: random.pick([0, 1, 1, 2]),
        flight: random.chance(0.06),
        mine: random.chance(focus === 'mine' ? 0.8 : 0.1),
        systems
    };

    const gamephase = interactive ? random.pick([-2, -2, -2, 1, 3, -1]) : random.pick([-2, -1, 1, 3]);
    const gamedata: Any = {
        gamephase,
        waiting: random.chance(0.1),
        replay: false,
        isMyShip: (s: Any) => yes(`isMyShip:${s?.id}`, 0.7),
        rules: undefined,
        selectedSystems: []
    };
    if (random.chance(0.6)) gamedata.fleetIsCommitted = () => yes('committed', 0.25);

    const shipManager: Any = {
        systems: {
            initializeSystem: (x: Any) => x,
            isDestroyed: (s: Any, x: Any) => yes(`sysDestroyed:${k(s, x)}`, 0.1),
            hasBorderHighlight: (s: Any, x: Any) => pickBy(`highlight:${k(s, x)}`, [false, false, 'Yellow']),
            getSystemListByName: () => [{}],
            getOutput: (s: Any, x: Any) => pickBy(`output:${k(s, x)}`, [0, 3]),
            getArmour: (s: Any, x: Any) => pickBy(`armour:${k(s, x)}`, [0, 2, 6, 8])
        },
        isDestroyedByDamage: () => false,
        isDestroyed: (s: Any, x?: Any) => (x === undefined ? false : yes(`isDestroyed:${k(s, x)}`, 0.1)),
        isAdrift: () => false,
        movement: { isRolling: () => false, getRemainingEngineThrust: () => 4, isPivoting: () => 'no' },
        power: {
            isOffline: (s: Any, x: Any) => yes(`offline:${k(s, x)}`, 0.1),
            isBoosted: () => false,
            isOverloading: () => false,
            getReactorPower: () => 0
        },
        criticals: {
            hasCriticals: (x: Any) => yes(`crits:${x?.id}`, 0.3),
            hasCriticalsIcon: (x: Any) => yes(`critsIcon:${x?.id}`, 0.3),
            hasOnlyCritical: () => false
        }
    };

    const weaponManager: Any = {
        isSelectedWeapon: () => false,
        hasFiringOrder: () => false,
        getFiringOrder: () => ({ shots: 1 }),
        getCalledShotInfo: () => null,
        canManuallyInterceptWith: () => false,
        isInterceptOnly: () => false,
        hasMeteorDefence: () => false,
        isLoaded: (x: Any) => yes(`loaded:${x?.id}`, 0.8),
        isLoadedAlternate: () => false,
        getWeaponCurrentLoading: () => 0,
        selectWeapon: act('weaponManager.selectWeapon'),
        unSelectWeapon: act('weaponManager.unSelectWeapon'),
        selectAllWeapons: act('weaponManager.selectAllWeapons')
    };

    const globals: Record<string, unknown> = {
        gamedata,
        shipManager,
        weaponManager,
        damageManager: { getDamage: (s: Any, x: Any) => pickBy(`damage:${k(s, x)}`, [0, 0, 1, 3, 25, 54, 60, 600]) },
        battleDamage: {
            mineHealth: (s: Any, copy: Any) => pickBy(`mineHealth:${s?.id}:${copy}`, [0, 1, 3, 7, 12]),
            mineMaxHealth: (s: Any) => pickBy(`mineMax:${s?.id}`, [0, 1, 2, 7, 12, 12])
        },
        AssetManager: { getSmartImagePath: (p: string) => `asset:${p}` },
        uiEvents: { relay: act('uiEvents.relay') },
        matchMedia: (query: string) => ({ media: query, matches: false }),
        officers: random.chance(interactive ? 0.7 : 0.5) ? {
            picking: yes('picking', 0.35),
            pickTarget: act('officers.pickTarget', (s: Any, x: Any) => yes(`pickTarget:${k(s, x)}`, 0.5)),
            isPickTarget: (s: Any, x: Any) => yes(`isPickTarget:${k(s, x)}`, 0.3),
            canManage: (s: Any, x: Any) => yes(`canManage:${k(s, x)}`, 0.4),
            postState: (s: Any, id: Any) => pickBy(`postState:${s?.id}:${id}`, [null, null, 'serving', 'disabled', 'killed', 'moving']),
            describePost: (s: Any, id: Any) => `Post ${s?.id}/${id}`
        } : undefined,
        emStorm: undefined,
        systemEnhancements: random.chance(0.6) ? { hasAny: (s: Any, id: Any) => yes(`enh:${s?.id}:${id}`, 0.4) } : undefined,
        DeploymentDock: undefined,
        confirm: undefined,
        lcvRailLaunchable: undefined,
        lastTouchActiveTime: random.pick([undefined, undefined, 0, NOW - 500, NOW - 999, NOW - 1000, NOW - 1001, NOW - 5000]),
        __sectionCardPinned: random.chance(0.5)
    };

    const menuTarget = structure ? random.pick(['none', 'none', 'this', 'otherShip', 'otherSystem']) : 'none';
    const target = menuTarget === 'this' ? [ship, structure]
        : menuTarget === 'otherShip' ? [{ ...ship }, structure]
            : menuTarget === 'otherSystem' ? [ship, { id: structure.id + 1 }] : [null, null];
    (LegacyMenuTarget as Any).setMenuTarget(target[0], target[1]);
    TsMenuTarget.setMenuTarget(target[0], target[1]);

    const location = random.pick(LOCATIONS);
    const props: Record<string, unknown> = {
        ship,
        systems,
        location,
        displayLocation: random.chance(0.25) ? random.pick(LOCATIONS) : random.chance(0.1) ? location : undefined,
        area: random.pick([undefined, undefined, 'port', 'fwd']),
        valign: random.pick([undefined, 'start', 'end']),
        justify: random.pick([undefined, 'center', 'end']),
        wide: random.chance(0.2),
        isTerrain: random.chance(0.1),
        minHeight: random.pick([undefined, undefined, 0, 40, 75]),
        nameOverride: random.pick([undefined, undefined, undefined, '', 'Port', 'Starboard', 'Keel']),
        hidden: random.chance(0.1)
    };
    return { ship, systems, structure, globals, props };
}

// ── Rendering and interacting ───────────────────────────────────────────────────────────────────

let current: { tools: WorldTools; styleHost: HTMLElement } | undefined;

/* Each run injects its styles into its own host (a fresh styled-components sheet), dropped when the next run starts. */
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
const LegacyWrapped = wrapped(LegacyShipSection);
const TsWrapped = wrapped(TsShipSection);

const sectionOf = (c: HTMLElement) => c.firstElementChild?.firstElementChild as HTMLElement | null;
/** The header is the section's first child when there is one (the icon area is then the second). */
const headerOf = (c: HTMLElement) => {
    const section = sectionOf(c);
    return section && section.childElementCount === 2 ? (section.firstElementChild as HTMLElement) : null;
};
const lastTouch = () => {
    const v = (window as Any).lastTouchActiveTime;
    return typeof v === 'number' ? v - NOW : v;
};
function record(type: string) {
    current?.tools.log.push(['dispatched', type, lastTouch()]);
}

type Where = 'bar' | 'name' | 'readout';
const targetOf = (c: HTMLElement, where: Where): HTMLElement | null => {
    const header = headerOf(c);
    if (!header) return null;
    if (where === 'name') return (header.firstElementChild?.firstElementChild as HTMLElement | null) ?? header;
    if (where === 'readout') return (header.lastElementChild as HTMLElement | null) ?? header;
    return header;
};

function mouse(c: HTMLElement, type: string, where: Where, related?: 'none' | 'inside' | 'self' | 'outside') {
    const el = targetOf(c, where);
    if (!el) return;
    const header = headerOf(c) as HTMLElement;
    const relatedTarget = related === 'inside' ? (header.lastElementChild ?? header) : related === 'self' ? header : related === 'outside' ? document.body : null;
    el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, relatedTarget }));
    record(type);
}

const touchAt = { x: 50, y: 50 };
function touch(c: HTMLElement, type: string, dx = 0, dy = 0) {
    const el = targetOf(c, 'bar');
    if (!el) return;
    const event = new Event(type, { bubbles: true, cancelable: true });
    const point = { clientX: touchAt.x + dx, clientY: touchAt.y + dy, identifier: 0, target: el, pageX: 0, pageY: 0, screenX: 0, screenY: 0 };
    const list = type === 'touchend' || type === 'touchcancel' ? [] : [point];
    Object.defineProperty(event, 'touches', { value: list });
    Object.defineProperty(event, 'targetTouches', { value: list });
    Object.defineProperty(event, 'changedTouches', { value: [point] });
    el.dispatchEvent(event);
    record(type);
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
    const where = (): Where => random.pick(['bar', 'bar', 'name', 'readout'] as const);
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
        case 'mine':
            for (let n = random.int(1, 3); n > 0; n--) {
                if (random.chance(0.3)) mouseStep();
                clickStep();
            }
            break;
        case 'pointer':
            for (let n = random.int(3, 7); n > 0; n--) {
                const r = random.next();
                if (r < 0.6) mouseStep();
                else if (r < 0.8) advanceStep();
                else clickStep();
            }
            break;
        case 'touch':
            for (let n = random.int(1, 2); n > 0; n--) touchSequence();
            break;
        case 'render':
            if (random.chance(0.4)) clickStep();
            if (random.chance(0.4)) mouseStep();
            break;
        default:
            break;
    }
    return steps;
}

function scenario(seed: number): ComponentScenario {
    const focus = focusOf(seed);
    return {
        label: `seed ${seed}`,
        setup: (tools) => {
            current = { tools, styleHost: freshStyleHost() };
            vi.clearAllTimers();
            vi.setSystemTime(NOW);
            const fixture = buildFixture(seed, tools.log);
            return { props: fixture.props, globals: fixture.globals };
        },
        steps: makeSteps(seed),
        // the same section re-rendered at another location / width (and sometimes without its structure)
        rerender: focus === 'order' || focus === 'render' ? (_tools, first) => {
            const random = createRandom(seed * 17 + 11);
            const props = { ...first.props } as Any;
            props.location = random.pick(LOCATIONS);
            props.displayLocation = random.chance(0.3) ? random.pick(LOCATIONS) : undefined;
            props.wide = random.chance(0.25);
            if (random.chance(0.2)) props.systems = (props.systems as Any[]).filter((s) => s.name !== 'structure');
            return props;
        } : undefined
    };
}

/** The icon ids in rendered order, read from their art URLs. */
function iconOrder(dom: unknown): number[] {
    const seen: number[] = [];
    for (const m of JSON.stringify(dom).matchAll(/systemicons\/s(\d+)\.png/g)) {
        const id = Number(m[1]);
        if (!seen.includes(id)) seen.push(id);
    }
    return seen;
}

function expectSame(seed: number): ComponentRun {
    const s = scenario(seed);
    const expected = runComponent(LegacyWrapped, s);
    const actual = runComponent(TsWrapped, s);
    expect(actual.errors.map((e) => e.replace(/\bwindow\./g, '')), `seed ${seed}: errors`).toEqual(expected.errors);
    expect(actual.snapshots.map((x) => iconOrder(x.dom)), `seed ${seed}: icon order`).toEqual(expected.snapshots.map((x) => iconOrder(x.dom)));
    expect(actual.calls, `seed ${seed}: outgoing calls`).toEqual(expected.calls);
    expect(actual.snapshots.length).toBe(expected.snapshots.length);
    expected.snapshots.forEach((snapshot, i) => {
        expect(actual.snapshots[i]?.dom, `seed ${seed}: DOM after ${snapshot.label}`).toEqual(snapshot.dom);
    });
    return expected;
}

// ── Guard helpers: which ordering branch an input list exercises ────────────────────────────────

function orderClass(location: number, wide: boolean, n: number): string {
    if (wide) return 'wide';
    if ([4, 41, 42].includes(location)) return 'three';
    if ([3, 31, 32].includes(location)) return 'threeReversed';
    if ([0, 1, 2].includes(location)) return 'four';
    return n === 3 ? 'wide3' : n === 4 ? 'wide4' : 'asIs';
}

function features(fixture: Fixture, props: Any): string[] {
    const icons = (props.systems as Any[]).filter((s) => s.name !== 'structure');
    const loc = props.displayLocation !== undefined ? props.displayLocation : props.location;
    const cls = orderClass(loc, Boolean(props.wide), icons.length);
    const counts = Object.values(icons.reduce<Record<string, number>>((o, s) => ((o[s.name] = (o[s.name] ?? 0) + 1), o), {}));
    const out = [`class:${cls}`];
    const threeish = cls === 'three' || cls === 'threeReversed';
    const fourish = cls === 'four' || cls === 'wide';
    if (threeish) {
        if (counts.some((c) => c >= 3)) out.push('three:triple');
        const pairs = counts.filter((c) => c % 3 === 2).length;
        const singles = counts.filter((c) => c % 3 === 1).length;
        if (pairs && singles) out.push('three:pairWithSingle');
        if (pairs >= 2 && !singles) out.push('three:pairsOnly');
        if (pairs === 1 && !singles) out.push('three:lonePair');
        if (cls === 'threeReversed' && icons.length % 3 !== 0) out.push('three:reversedRagged');
        if (cls === 'threeReversed' && icons.length >= 6 && icons.length % 3 === 0) out.push('three:reversedFull');
    }
    if (fourish) {
        if (counts.some((c) => c >= 4)) out.push('four:quad');
        if (counts.some((c) => c >= 5 && c % 4 !== 0)) out.push('four:middleBack');
        const pairsLeft = counts.filter((c) => c % 4 >= 2).length;
        if (pairsLeft >= 2) out.push('four:twoPairs');
        if (pairsLeft === 1 && counts.some((c) => c % 4 === 1)) out.push('four:pairWithSingles');
        if (pairsLeft === 1 && counts.every((c) => c % 4 >= 2 || c % 4 === 0)) out.push('four:pairAlone');
    }
    if (fixture.structure) out.push('header');
    else out.push('noHeader');
    return out;
}

describe('ShipSection: section panel, icon order and what its header sends', () => {
    it('matches legacy on 1,500 seeded sections, locations, lists and event sequences', async () => {
        const runs: ComponentRun[] = [];
        const seeds = Number(process.env.SECTION_SEEDS ?? 1500);
        const feature: Record<string, number> = {};
        let reordered = 0;
        try {
            for (let seed = 1; seed <= seeds; seed++) {
                const run = expectSame(seed);
                runs.push(run);
                const fixture = buildFixture(seed, []);
                for (const f of features(fixture, fixture.props)) feature[f] = (feature[f] ?? 0) + 1;
                const order = iconOrder(run.snapshots[0]?.dom);
                const input = fixture.systems.filter((x: Any) => x.name !== 'structure').map((x: Any) => x.id);
                if (order.length === input.length && order.join() !== input.join()) reordered++;
                if (order.length !== input.length) throw new Error(`seed ${seed}: ${order.length} icons for ${input.length} systems`);
            }
        } finally {
            current?.styleHost.remove();
            current = undefined;
            TsMenuTarget.setMenuTarget(null as Any, null as Any);
            (LegacyMenuTarget as Any).setMenuTarget(null, null);
        }

        // Guards: every ordering branch, look and action reached.
        const checks: Array<[string, number, number]> = [];
        const atLeast = (label: string, n: number, min: number) => checks.push([label, n, min]);
        for (const f of ['class:wide', 'class:three', 'class:threeReversed', 'class:four', 'class:wide3', 'class:wide4', 'class:asIs',
            'three:triple', 'three:pairWithSingle', 'three:pairsOnly', 'three:lonePair', 'three:reversedRagged', 'three:reversedFull',
            'four:quad', 'four:middleBack', 'four:twoPairs', 'four:pairWithSingles', 'four:pairAlone', 'header', 'noHeader']) {
            atLeast(`feature ${f}`, feature[f] ?? 0, 15);
        }
        atLeast('lists the ordering changed', reordered, seeds / 5);

        const doms = runs.map((r) => JSON.stringify(r.snapshots[0]?.dom ?? null));
        const looks: Record<string, string> = {
            star: '✦', stbd: '"Stbd"', starboard: '"Starboard"', primary: '"Primary"', portFwd: '"Port Fwd"', keel: '"Keel"',
            insignia: '"aria-label":"Post ', killed: '#ff4d4f', hidden: 'visibility:hidden', area: 'grid-area:', valign: 'align-self:', justify: 'justify-self:',
            terrain: 'width:125px', wide: 'width:156px', side: 'width:128px', minHeight: 'min-height:', solid: '1px solid', dotted: '1px dotted',
            pointer: 'cursor:pointer', outline: 'outline:2px solid', destroyed: 'blur(1px)', armour: '" A","6"', mirror: 'scaleX(-1)'
        };
        const counts: Record<string, number> = {};
        for (const [key, text] of Object.entries(looks)) counts[key] = doms.filter((d) => d.includes(text)).length;
        for (const [key, n] of Object.entries(counts)) atLeast(`look ${key}`, n, 8);

        const calls = runs.flatMap((r) => r.calls);
        const relays = calls.filter((e) => e[0] === 'call' && e[1] === 'uiEvents.relay').map((e) => String(e[2]));
        const relayCounts: Record<string, number> = {};
        for (const name of ['SystemClicked', 'MineDamageClicked', 'StructureMouseOver', 'StructureMouseOut']) {
            relayCounts[name] = relays.filter((x) => x === name).length;
            atLeast(`relay ${name}`, relayCounts[name], 30);
        }
        const picks = calls.filter((e) => e[1] === 'officers.pickTarget').length;
        atLeast('officers.pickTarget', picks, 20);
        const parent = calls.filter((e) => e[0] === 'parent').map((e) => String(e[1]));
        const parentCounts: Record<string, number> = {};
        for (const p of PARENT_EVENTS) {
            parentCounts[p] = parent.filter((x) => x === p).length;
        }
        for (const p of ['onClick', 'onMouseOver', 'onMouseOut']) atLeast(`parent ${p}`, parentCounts[p] ?? 0, 30);
        // the bar stops every touch event; the guard is that they were dispatched at all
        const dispatched = calls.filter((e) => e[0] === 'dispatched').map((e) => String(e[1]));
        for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) atLeast(`dispatched ${t}`, dispatched.filter((x) => x === t).length, 30);
        // Long presses that raised the arc (StructureMouseOver right after a timer advance), and unmount sweeps.
        const longPress = runs.filter((r) => r.calls.some((e, i) => e[2] === 'StructureMouseOver' && r.calls[i + 1]?.[0] === 'advanced')).length;
        atLeast('long presses', longPress, 20);
        const unmountSweep = runs.filter((r) => r.calls[r.calls.length - 1]?.[2] === 'StructureMouseOut').length;
        atLeast('mouse-out relayed last (unmount sweep)', unmountSweep, 20);
        const errors = runs.filter((r) => r.errors.length > 0).length;
        if (process.env.SECTION_DEBUG) (await import('fs')).writeFileSync(process.env.SECTION_DEBUG, JSON.stringify({ checks, errors, firstErrors: runs.flatMap((r) => r.errors).slice(0, 3) }));
        for (const [label, n, min] of checks) expect(n, label).toBeGreaterThan(min);
        expect(errors, 'runs with errors').toBeLessThan(seeds / 20);
    }, 300_000);
});
