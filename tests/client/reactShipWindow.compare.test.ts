/**
 * React UI (Phase 4): shipWindow/ShipWindow and shipWindow/ShipWindowsContainer.tsx against recorded runs (data/recorded/reactShipWindow.*.json, recorded while still
 * compared with the legacy .js, so they hold what legacy rendered) - the RENDER side
 * (the drag / resize / screen-fit engine has its own file, reactShipWindowDrag.compare.test.ts; here it only has to stay
 * quiet: desktop matchMedia, no stored user scale, so no transform is ever written).
 *
 * Every variant the window renders: lobby flight (FighterList + ShipNotesPanel), game flight with and without the flight
 * EW pool (window.ew.isFlightEwPool), the unrevealed mine ("?" icon), the compact terrain / revealed-mine body (and the
 * terrain with real side sections that falls through to the grid), the grid ship (sortIntoLocations,
 * getSectionNameOverrides, buildTemplateAreas with and without the enh area), rolled ships (mirrored columns + the ROLLED
 * banner), staggered big bases, the lobby grid with its ShipNotesPanel / EnhancementsPanel. Every status banner and its
 * branches, isUndetected's stealth-system lookups, the control buttons (Hit Chart, Ship Art, Ship Stats, Notes: click to
 * pin, hover peek with the 150 ms timer, document pointerdown click-outside, popup anchoring below the button), the
 * window click / ship click (lobby vs game, ignoreNextClick after a long press), the unrevealed mine's "?" mouse, touch
 * and 400 ms long-press handlers, close ✕, and ShipWindowsContainer's per-window error boundary (a window that throws
 * renders the fallback frame with a working ✕; windows keyed by userid + id), a re-render with changed props, unmount.
 *
 * The window renders its real children (the TS twins): ShipSection, SystemIcon,
 * ShipWindowEw, FighterList, FighterIcon, ShipNotesPanel, HitChartPanel, ShipInfo... SystemCard is mocked
 * (isCardPinned only, as in reactShipSection). Manager queries are answered from a hash of (seed, query, ids), so answers
 * do not depend on query order. Logged (recorded): uiEvents.relay, webglScene.customEvent, weapon / officer actions,
 * events that reached a parent element (with defaultPrevented), window.lastTouchActiveTime after each dispatch / timer
 * advance. Date / setTimeout / clearTimeout are faked. Element.getBoundingClientRect and clientLeft/clientTop are given
 * deterministic values so the popup anchoring arithmetic shows in the compared CSS.
 */
import * as React from 'react';
import { StyleSheetManager } from 'styled-components';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import TsContainer from '../../source/public/client-ts/UI/reactJs/shipWindow/ShipWindowsContainer';
import * as TsMenuTarget from '../../source/public/client-ts/UI/reactJs/helpers/menuTarget';
import { createRandom } from './support/random';
import { expectRecordedForAll } from './support/recorded';
import { runComponent, snapshotText, type ComponentRun, type ComponentScenario, type LogEntry, type Step, type WorldTools } from './support/reactHarness';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Random = ReturnType<typeof createRandom>;

vi.mock('../../source/public/client-ts/UI/reactJs/system/SystemCard.tsx', () => ({
    isCardPinned: () => false
}));

const NOW = 1_800_000_000_000;

/* Deterministic layout: a rect from the element's path below its ship window (same DOM, same rect, every run). */
const savedRect = Element.prototype.getBoundingClientRect;
const savedClientLeft = Object.getOwnPropertyDescriptor(Element.prototype, 'clientLeft');
const savedClientTop = Object.getOwnPropertyDescriptor(Element.prototype, 'clientTop');
const savedConsoleError = console.error;

function pathHash(el: Element): number {
    let h = 7;
    let node: Element | null = el;
    while (node && !node.hasAttribute('data-ship-window')) {
        const parent: Element | null = node.parentElement;
        const index = parent ? Array.prototype.indexOf.call(parent.children, node) : 0;
        h = (h * 31 + index * 7 + node.tagName.length) % 100_003;
        node = parent;
    }
    return node ? h : -1;
}

beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    vi.setSystemTime(NOW);
    Element.prototype.getBoundingClientRect = function (this: Element) {
        const h = pathHash(this);
        const left = this.hasAttribute('data-ship-window') ? 100 : h < 0 ? 0 : 100 + (h % 97);
        const top = this.hasAttribute('data-ship-window') ? 40 : h < 0 ? 0 : 40 + (h % 89);
        const width = h < 0 ? 0 : 20 + (h % 13);
        const height = h < 0 ? 0 : 10 + (h % 11);
        return { left, top, right: left + width, bottom: top + height, width, height, x: left, y: top, toJSON() { return this; } } as DOMRect;
    };
    Object.defineProperty(Element.prototype, 'clientLeft', { configurable: true, get() { return this.hasAttribute('data-ship-window') ? 1 : 0; } });
    Object.defineProperty(Element.prototype, 'clientTop', { configurable: true, get() { return this.hasAttribute('data-ship-window') ? 2 : 0; } });
    console.error = () => undefined; // React's and the boundary's own error logging
});
afterAll(() => {
    vi.useRealTimers();
    Element.prototype.getBoundingClientRect = savedRect;
    if (savedClientLeft) Object.defineProperty(Element.prototype, 'clientLeft', savedClientLeft);
    if (savedClientTop) Object.defineProperty(Element.prototype, 'clientTop', savedClientTop);
    console.error = savedConsoleError;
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
        if (v.__ship) return `ship#${String(v.userid)}/${String(v.id)}`;
        if ('id' in v) return `sys#${String(v.id)}`;
        return Object.fromEntries(Object.entries(v).map(([key, x]) => [key, idOf(x)]));
    }
    return value;
};

/** Branch probes (guards only, never compared): which stealth systems isUndetected looked up, etc. */
const probes: Record<string, number> = {};
const probe = (name: string) => { probes[name] = (probes[name] ?? 0) + 1; };

type Kind = 'grid' | 'rolled' | 'lobbyGrid' | 'bigBase' | 'staggered' | 'flightLobby' | 'flightGame' | 'flightEw'
    | 'mineHidden' | 'mineShown' | 'terrain' | 'terrainSides' | 'banners' | 'stealth' | 'broken';
const KINDS: Kind[] = ['grid', 'grid', 'grid', 'rolled', 'lobbyGrid', 'lobbyGrid', 'bigBase', 'staggered', 'flightLobby', 'flightGame',
    'flightEw', 'mineHidden', 'mineHidden', 'mineShown', 'terrain', 'terrainSides', 'banners', 'banners', 'banners', 'stealth', 'stealth', 'broken'];
const kindOf = (seed: number): Kind => createRandom(seed * 13 + 5).pick(KINDS);

const NAME_POOL = ['thruster', 'laser', 'engine', 'reactor', 'scanner', 'hangar', 'cnC'];
const LAYOUTS: number[][] = [
    [0, 1, 2, 3, 4], [0, 1, 2, 3, 4], [0, 1, 2], [0, 1, 2, 31, 32, 41, 42], [0, 1, 2, 3, 4, 31, 32, 41, 42], [0, 1, 3, 4],
    [0, 31, 41], [0, 32, 42], [0, 1, 2, 3], [0, 2, 4], [0], [0, 1, 31, 41, 32, 42], [1, 2], [0, 1, 2, 3, 31, 32], [0, 2, 41, 42],
    [0, 1, 2, 31, 32], [0, 3, 32, 4, 41]
];
const NOTE_TEXT = ['Fast hull.', 'Line one<br>Line two', '<b>Bold</b> note', 'Carries <i>shuttles</i>.'];
const EW_TYPES = ['OEW', 'DIST', 'SOEW', 'SDEW', 'CCEW', 'BDEW', 'DEW'];

let nextSystemId = 0;
function system(random: Random, location: number, name?: string): Any {
    const id = ++nextSystemId;
    const structure = name === 'structure';
    return {
        id,
        name: name ?? random.pick(NAME_POOL),
        location,
        weapon: !structure && random.chance(0.25),
        direction: random.int(1, 6),
        iconPath: structure ? undefined : `s${id}.png`,
        maxhealth: structure ? random.pick([20, 54, 120]) : random.pick([4, 10, 20]),
        output: 0,
        isTargetable: true,
        hideInShipWindow: !structure && random.chance(0.04),
        criticals: [],
        displayName: `Sys ${id}`
    };
}

function sectionSystems(random: Random, locations: number[], big?: { stagger: boolean }): Any[] {
    const out: Any[] = [];
    let staggerDone = false;
    for (const location of locations) {
        const quarter = [31, 32, 41, 42].includes(location);
        let n = random.int(location === 0 ? 1 : 0, 5);
        if (big && quarter) {
            n = big.stagger && !staggerDone ? random.pick([17, 17, 19]) : random.pick([2, 4, 5, 9, 16]);
            if (big.stagger) staggerDone = true;
        }
        const withStructure = random.chance(location === 0 ? 0.9 : 0.75);
        const list: Any[] = [];
        for (let i = 0; i < n; i++) list.push(system(random, location));
        if (withStructure) list.splice(random.int(0, list.length), 0, system(random, location, 'structure'));
        if (list.length === 0) list.push(system(random, location));
        out.push(...list);
    }
    if (random.chance(0.2)) out.push(system(random, 5));
    return out;
}

function hitChartFor(random: Random, locations: number[]): Any {
    const pick = random.pick(['none', 'empty', 'full', 'full', 'full']);
    if (pick === 'none') return undefined;
    if (pick === 'empty') return random.chance(0.5) ? {} : [];
    const chart: Any = {};
    for (const loc of [0, 1, 2, 3, 4, 31, 32, 41, 42].filter((l) => locations.includes(l) || random.chance(0.2))) {
        chart[loc] = { 8: 'Structure', 12: 'Laser', 17: 'Thruster', 20: random.chance(0.5) ? 'Primary:Reactor' : 'C&C' };
    }
    return chart;
}

function craft(random: Random, id: number): Any {
    return {
        __craft: true,
        id,
        name: 'fighter',
        maxhealth: random.pick([6, 10, 12]),
        iconPath: random.pick(['img/ships/raptor.png', undefined]),
        damage: [],
        location: 0,
        criticals: random.chance(0.15) ? [{ phpclass: 'EdfFighterGrounded', turn: 0 }] : [],
        systems: [{ id: id * 10 + 1, name: 'laser', weapon: true, location: 0, direction: 1, maxhealth: 1, loadingtime: 1, output: 0, isTargetable: true }]
    };
}

interface Fixture {
    ships: Any[];
    globals: Record<string, unknown>;
    kind: Kind;
    lobby: boolean;
}

function buildFixture(seed: number, log: LogEntry[]): Fixture {
    const random: Random = createRandom(seed);
    const kind = kindOf(seed);
    nextSystemId = 0;
    const yes = (key: string, p = 0.5) => hash01(`${seed}|${key}`) < p;
    const pickBy = <V>(key: string, items: readonly V[]): V => items[Math.floor(hash01(`${seed}|${key}`) * items.length)] as V;
    const k = (ship: Any, x?: Any) => `${ship?.userid}/${ship?.id}:${x?.id}`;
    const act = (path: string, impl?: (...args: Any[]) => unknown) => (...args: Any[]) => {
        log.push(['call', path, ...args.map(idOf)]);
        return impl ? impl(...args) : undefined;
    };

    const stealthy = kind === 'stealth';
    const lobby = kind === 'lobbyGrid' || kind === 'flightLobby' || (kind !== 'banners' && !stealthy && kind !== 'rolled' && kind !== 'flightEw' && kind !== 'flightGame' && random.chance(0.25));
    const gamephase = lobby ? -2 : random.pick([-1, -1, 1, 1, 2, 3, 4]);
    const turn = random.int(2, 6);
    const playerTeam = random.pick([1, 2]);

    // the ship itself
    let locations = random.pick(LAYOUTS);
    let systems: Any[];
    const flight = kind === 'flightLobby' || kind === 'flightGame' || kind === 'flightEw' || (kind === 'banners' && random.chance(0.35));
    const mine = kind === 'mineHidden' || kind === 'mineShown' || (kind === 'banners' && !flight && random.chance(0.4)) || (stealthy && random.chance(0.35));
    const terrain = kind === 'terrain' || kind === 'terrainSides';
    if (flight) {
        systems = [];
        for (let n = random.int(1, 6); n > 0; n--) systems.push(craft(random, 100 + systems.length));
    } else if (kind === 'staggered' || kind === 'bigBase') {
        locations = random.pick([[0, 31, 32, 41, 42], [0, 1, 2, 31, 32, 41, 42], [0, 31, 32, 41, 42, 2]]);
        systems = sectionSystems(random, locations, { stagger: kind === 'staggered' });
    } else if ((mine || terrain) && kind !== 'terrainSides') {
        locations = random.chance(0.85) ? [0] : random.pick([[0, 1], [0, 2], [1]]);
        systems = sectionSystems(random, locations);
    } else {
        if (kind === 'terrainSides') locations = random.pick([[0, 1, 2, 3, 4], [0, 31, 41], [0, 3]]);
        systems = sectionSystems(random, locations);
    }

    const shipId = random.int(1, 9);
    const ship: Any = {
        __ship: true,
        id: shipId,
        userid: random.pick([0, 1, 1, 2]),
        team: stealthy ? (random.chance(0.7) ? playerTeam : 3 - playerTeam) : random.pick([1, 2]),
        name: random.pick(['Agrippa', 'Agrippa', 'Kestrel', '', undefined]),
        shipClass: random.pick(['Omega Destroyer', 'Hyperion Cruiser', 'Starfury Flight']),
        faction: stealthy ? random.pick(['EA', 'Torvalus Speculators']) : random.pick(['EA', 'EA', 'Torvalus Speculators', 'Minbari']),
        flight,
        mine,
        base: kind === 'staggered' || kind === 'bigBase' || random.chance(0.05),
        smallBase: (kind !== 'staggered' && kind !== 'bigBase') && random.chance(0.05),
        SixSidedShip: locations.some((l) => l > 30) && random.chance(0.7),
        shipSizeClass: terrain ? 5 : flight ? -1 : random.pick([1, 2, 3, 3]),
        imagePath: random.chance(0.85) ? random.pick(['img/ships/omega.png', 'img/ships/mine.png']) : random.pick([undefined, '']),
        hitChart: hitChartFor(random, locations),
        notes: random.chance(0.5) ? random.pick(NOTE_TEXT) : random.pick([undefined, '', null]),
        enhancementTooltip: random.chance(0.35) ? random.pick(NOTE_TEXT) : '', // always a string from the server (ShipInfo splits it)
        trueStealth: stealthy || kind === 'banners' ? random.chance(stealthy ? 1 : 0.75) : kind === 'mineShown' ? random.chance(0.7) : random.chance(0.15),
        systems,
        EW: [] as Any[],
        forwardDefense: random.pick([11, 13, 15]),
        sideDefense: random.pick([13, 15, 17]),
        turncost: random.pick([0.33, 0.5, 1]),
        turndelaycost: random.pick([0, 0.5, 1]),
        accelcost: random.pick([1, 2, 3]),
        pivotcost: random.pick([1, 2]),
        rollcost: random.pick([1, 2]),
        iniativebonus: random.pick([0, 5, 60]),
        iniativeadded: random.pick([0, -10]),
        offensivebonus: random.pick([3, 5]),
        freethrust: random.pick([6, 10]),
        movement: [],
        fighters: random.chance(0.3) ? { light: 6 } : undefined
    };
    for (let n = random.int(0, 3); n > 0; n--) {
        ship.EW.push({ type: random.pick(EW_TYPES), turn, targetid: random.pick([20, 21]), amount: random.pick([1, 2, 3]) });
    }

    // other ships: attachment hosts, riders, EW targets
    const others: Record<string, Any> = {};
    for (const id of [20, 21, 22, 23]) others[id] = { __ship: true, id, userid: 3, name: `Other ${id}` };
    const bannerHeavy = kind === 'banners';
    const attachP = bannerHeavy ? 0.8 : 0.12;
    if (random.chance(attachP)) {
        const hostId = random.pick(['20', '21', '20', '29']);
        const sideLoc = random.pick([0, 1, 1, 2, 2, 3, 31, 32, 4, 41, 42, '3', '41', 5]);
        // banner-heavy windows cycle through every side by seed (the Front / Aft / Port / Starboard labels)
        ship.attached = { [hostId]: bannerHeavy ? [1, 2, 3, 31, 32, 4, 41, 42, '3', 0][seed % 10] : sideLoc };
        ship.detached = random.chance(0.2);
    } else if (random.chance(0.05)) ship.attached = {};
    if (random.chance(attachP)) {
        ship.hasAttached = {};
        for (const id of random.pick([['22'], ['23'], ['22', '23'], ['29'], ['22', '29']])) ship.hasAttached[id] = 1;
    } else if (random.chance(0.05)) ship.hasAttached = {};

    const ships: Any[] = [ship];
    if (kind === 'broken') {
        // a window that throws while rendering (sortIntoLocations on a location no grid has), next to a healthy one
        const broken: Any = { ...ship, id: shipId + 1, userid: random.pick([1, 2]), flight: false, mine: false, shipSizeClass: 3,
            name: random.pick(['Broken', '', undefined]), systems: [{ id: 999, name: 'laser', location: 7 }] };
        if (random.chance(0.5)) ships.unshift(broken); else ships.push(broken);
    } else if (random.chance(0.15)) {
        // a second window: sometimes the same numeric id from another user (the lobby store / fleet pair)
        ships.push({ ...ship, userid: ship.userid === 0 ? 1 : 0, id: random.chance(0.6) ? shipId : shipId + 1, systems: ship.systems });
    }

    // stealth systems
    const stealth = (name: string, s: Any) => {
        probe(`stealth:${name}`);
        if (!yes(`hasStealth:${name}:${k(s)}`, 0.8)) return null;
        const arr = (key: string) => pickBy(`${key}:${name}:${k(s)}`, [[], [], [1], true, false, undefined]);
        return {
            id: 50,
            name,
            detected: arr('det'),
            detectedNew: arr('detNew'),
            isMineRevealed: () => yes(`mineRevealed:${k(s)}`, kind === 'mineShown' ? 0.95 : kind === 'mineHidden' ? 0.05 : 0.5),
            isMineRevealedToOpponent: () => yes(`mineRevealedOpp:${k(s)}`, 0.5)
        };
    };

    const gamedata: Any = {
        gamephase,
        turn,
        waiting: random.chance(0.1),
        replay: false,
        rules: undefined,
        selectedSystems: [],
        isMyShip: (s: Any) => yes(`isMyShip:${k(s)}`, 0.6),
        isMyorMyTeamShip: (s: Any) => yes(`myTeam:${k(s)}`, 0.55),
        isPlayerInGame: () => yes('inGame', 0.75),
        isTerrain: (sizeClass: Any, userid: Any) => sizeClass === 5 && userid !== 'never',
        getPlayerTeam: () => playerTeam,
        areMinesPresent: () => yes('minesPresent', 0.3),
        getShip: (id: Any) => others[id] ?? null
    };
    if (random.chance(0.6)) gamedata.fleetIsCommitted = () => yes('committed', 0.3);

    const deployTurnPick = bannerHeavy ? [turn - 1, turn, turn + 1, turn + 2, 999, 1000, 1] : [1, 1, 1, turn, turn + 1];
    const shipManager: Any = {
        systems: {
            initializeSystem: (x: Any) => x,
            isDestroyed: (s: Any, x: Any) => yes(`sysDestroyed:${k(s, x)}`, 0.1),
            hasBorderHighlight: () => false,
            getSystemListByName: () => [{}],
            getOutput: (s: Any, x: Any) => pickBy(`output:${k(s, x)}`, [0, 3]),
            getArmour: (s: Any, x: Any) => pickBy(`armour:${k(s, x)}`, [0, 2, 6]),
            getSystemByName: (s: Any, name: string) => stealth(name, s),
            getSystem: (s: Any, id: Any) => (s?.systems || []).find((x: Any) => x.id === id) ?? (id === 1 && s?.flight ? {
                id: 1, criticals: pickBy(`edf:${k(s)}`, [[], [{ phpclass: 'EdfFighterGrounded', turn: turn - 1 }], [{ phpclass: 'EdfFighterGrounded', turn }],
                    [{ phpclass: 'Other', turn: turn - 1 }], undefined, [{ phpclass: 'X', turn: 0 }, { phpclass: 'EdfFighterGrounded', turn: turn - 1 }]])
            } : null),
            getFlightArmour: (s: Any) => `${s.id}/2/2/1`,
            shipHasRestrictedHangar: () => yes('restricted', 0.7),
            getReservedFighterComposition: () => [],
            getDefaultShuttleComposition: () => []
        },
        isDestroyedByDamage: () => false,
        isDestroyed: (s: Any, x?: Any) => (x === undefined ? false : yes(`isDestroyed:${k(s, x)}`, 0.1)),
        isAdrift: () => false,
        hasSpecialAbility: (_s: Any, name: string) => yes(`ability:${name}`, 0.4),
        shouldBeHidden: (s: Any) => yes(`hidden:${k(s)}`, 0.2),
        getTurnDeployed: (s: Any) => pickBy(`deployed:${k(s)}`, deployTurnPick),
        getTurnPlaced: (s: Any) => pickBy(`placed:${k(s)}`, [1, turn, turn - 1]),
        getArrivalIniPenalty: (s: Any) => pickBy(`arrival:${k(s)}`, bannerHeavy ? [0, 0, -2, -5] : [0, 0, 0, 0, -2]),
        getStealthToggleForecast: (s: Any) => pickBy(`forecast:${k(s)}`, [null, null, undefined, true, false]),
        isJumpingToHyperspace: (s: Any) => yes(`jumping:${k(s)}`, bannerHeavy ? 0.3 : 0.05),
        getHangarManoeuvre: (s: Any) => pickBy(`hangar:${k(s)}`, bannerHeavy
            ? [null, null, { text: 'Docking with Other', riding: true }, { text: 'Launching from hangar', riding: false }]
            : [null, null, null, null, { text: 'Docking with Other', riding: false }]),
        isDockingRider: (r: Any) => { probe('isDockingRider'); return yes(`rider:${r?.id}`, 0.5); },
        isDetected: (s: Any) => { probe('isDetected'); return yes(`detected:${k(s)}`, stealthy ? 0.25 : 0.4); },
        getSpecialAbilityStealth: (s: Any, name: string) => { probe(`ability:${name}`); return yes(`stealthAbility:${name}:${k(s)}`, 0.55); },
        movement: {
            isRolling: () => false,
            isRolled: (s: Any) => (kind === 'rolled' ? yes(`rolled:${k(s)}`, 0.9) : yes(`rolled:${k(s)}`, 0.15)),
            getRemainingEngineThrust: () => 4,
            isPivoting: () => 'no',
            getExtendedTurnStatus: (s: Any) => pickBy(`extTurn:${k(s)}`, bannerHeavy
                ? [null, { text: 'Making Extended Turn (port)', cancelled: false }, { text: 'Extended turn cancelled', cancelled: true }]
                : [null, null, null, null, null, { text: 'Making Extended Turn (stbd)', cancelled: false }]),
            getSpeed: () => pickBy('speed', [0, 3, 5]),
            getDockedLcvTurnSurcharge: () => 0,
            getTurnDelayCost: (s: Any) => s.turndelaycost,
            getTurnCost: (s: Any) => s.turncost,
            isGoingBackwards: () => false,
            applyCrewTurnDelay: (_s: Any, d: number) => d
        },
        power: {
            isOffline: (s: Any, x: Any) => yes(`offline:${k(s, x)}`, 0.1),
            isBoosted: () => false,
            isOverloading: () => false,
            getReactorPower: () => 0
        },
        criticals: {
            hasCriticals: (x: Any) => yes(`crits:${x?.id}`, 0.2),
            hasCriticalsIcon: (x: Any) => yes(`critsIcon:${x?.id}`, 0.2),
            hasOnlyCritical: () => false,
            hasCritical: () => 0,
            isDockedFighter: () => false,
            isSplitLaunchedFighter: () => false,
            isDisengagedFighter: (x: Any) => yes(`dropout:${x?.id}`, 0.1),
            isCutOffFighter: () => false,
            getAllCriticals: () => [],
            isSampleCraft: () => false,
            getFlightCriticals: () => []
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

    const ew: Any = lobby && random.chance(0.7) ? undefined : {
        isFlightEwPool: (s: Any) => (kind === 'flightEw' ? yes(`ewPool:${k(s)}`, 0.95) : kind === 'flightGame' ? false : yes(`ewPool:${k(s)}`, 0.3)),
        getFlightDEW: () => 2,
        getDefensiveEW: () => pickBy('dew', [0, 3, 4]),
        hasElintModules: () => false,
        getElintModuleSplit: () => ({ freeM: 0, M: 2 }),
        getElintModules: () => [],
        getCCEW: () => pickBy('ccew', [0, 1]),
        getDistruptionEW: () => 0,
        getBDEW: () => pickBy('bdew', [0, 2]),
        getDetectSEW: () => 0,
        getDetectMEW: () => pickBy('dmew', [0, 1]),
        getSavedEwAllowance: () => 0,
        isLateEwWindowOpen: () => false,
        isLateEwPhase: () => false,
        getLateEwRemaining: () => 0
    };

    const officers: Any = random.chance(0.4) ? {
        picking: false,
        pickTarget: act('officers.pickTarget'),
        isPickTarget: () => false,
        canManage: () => false,
        postState: () => null,
        describePost: (s: Any, id: Any) => `Post ${s?.id}/${id}`,
        displayStat: (s: Any, field: string) => s[field],
        shuntOb: () => 0,
        shuntThrust: () => 0,
        displayIniativeBonus: (s: Any) => s.iniativebonus ?? 0,
        summaryLine: (s: Any) => pickBy(`summary:${k(s)}`, [null, null, 'Officers (2)', '']),
        currentTurn: () => turn,
        listFor: () => [],
        get: () => null,
        label: () => 'Officer',
        serves: () => false,
        stateText: () => ''
    } : undefined;

    const globals: Record<string, unknown> = {
        gamedata,
        shipManager,
        weaponManager,
        ew,
        officers,
        damageManager: { getDamage: (s: Any, x: Any) => pickBy(`damage:${k(s, x)}`, [0, 0, 1, 3]) },
        battleDamage: {
            mineHealth: () => 3,
            mineMaxHealth: () => 7,
            fighterHealth: (s: Any, n: Any) => pickBy(`fh:${k(s)}:${n}`, [0, 3, 6])
        },
        AssetManager: { getSmartImagePath: (p: string) => `asset:${p}` },
        uiEvents: { relay: act('uiEvents.relay') },
        webglScene: { customEvent: act('webglScene.customEvent') },
        matchMedia: (query: string) => ({ media: query, matches: false }),
        ShipWindowManager: random.chance(0.6) ? { isLeftSide: (s: Any) => yes(`left:${k(s)}`, 0.5) } : undefined,
        fighterMissions: random.chance(bannerHeavy || flight ? 0.7 : 0.2) ? {
            bannerText: (s: Any) => pickBy(`mission:${k(s)}`, [null, { tone: 'warning', text: 'Mission changed (-60 Ini)' }, { tone: 'info', text: 'Mission: Patrol' }])
        } : undefined,
        JumpEngine: random.chance(bannerHeavy ? 0.6 : 0.15) ? pickBy('jumpEngineKind', [
            { getAbductionChain: (id: Any) => pickBy(`abduct:${id}`, [null, { total: 3, cost: 8 }, { total: 0, cost: 4 }]), formatAbductionHalves: (n: number) => `${n / 2}` },
            { getAbductionChain: 'not a function', formatAbductionHalves: () => 'x' }
        ]) : undefined,
        systemEnhancements: undefined,
        nebula: undefined,
        emStorm: undefined,
        UIManager: undefined,
        DeploymentDock: undefined,
        confirm: undefined,
        lcvRailLaunchable: undefined,
        FV_DRAG_DEBUG: undefined,
        lastTouchActiveTime: random.pick([undefined, undefined, 0, NOW - 500, NOW - 999, NOW - 1000, NOW - 1001, NOW - 5000])
    };
    return { ships, globals, kind, lobby };
}

// ── Rendering and interacting ───────────────────────────────────────────────────────────────────

let current: { tools: WorldTools; styleHost: HTMLElement } | undefined;

function freshStyleHost(): HTMLElement {
    current?.styleHost.remove();
    const host = document.createElement('div');
    document.head.appendChild(host);
    return host;
}

function wrapped(Component: React.ComponentType<Any>): React.ComponentType<Any> {
    return function Parent(props: Any) {
        const host = current?.styleHost;
        const inner = React.createElement('div', {
            onClick: (e: Any) => current?.tools.log.push(['parent', 'onClick', e.defaultPrevented]),
            onContextMenu: (e: Any) => current?.tools.log.push(['parent', 'onContextMenu', e.defaultPrevented])
        }, React.createElement(Component, props));
        return host ? React.createElement(StyleSheetManager, { target: host }, inner) : inner;
    };
}
const TsWrapped = wrapped(TsContainer as Any);

const lastTouch = () => {
    const v = (window as Any).lastTouchActiveTime;
    return typeof v === 'number' ? v - NOW : v;
};
const record = (what: string, extra?: unknown) => current?.tools.log.push(['dispatched', what, lastTouch(), extra]);

const windowOf = (c: HTMLElement, index = 0) => c.querySelectorAll<HTMLElement>('[data-ship-window]')[index] ?? null;
/** The element whose own text is `text` (a control button: "⊕" icon span + "Hit Chart" text node). */
function byOwnText(root: Element | null, text: string): HTMLElement | null {
    if (!root) return null;
    for (const el of Array.from(root.querySelectorAll<HTMLElement>('*'))) {
        if (Array.from(el.childNodes).some((n) => n.nodeType === Node.TEXT_NODE && n.textContent === text)) return el;
    }
    return null;
}
type Button = 'Hit Chart' | 'Ship Art' | 'Ship Stats' | 'Notes';
const BUTTONS: Button[] = ['Hit Chart', 'Ship Art', 'Ship Stats', 'Notes'];

function clickEl(el: Element | null, label: string) {
    if (!el) return;
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    el.dispatchEvent(event);
    record(label, event.defaultPrevented);
}
function mouse(el: Element | null, type: string, related: Element | null, label: string) {
    if (!el) return;
    el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, relatedTarget: related }));
    record(label);
}
function pointerDown(el: Element | null, label: string) {
    if (!el) return;
    el.dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true }));
    record(label);
}
const touchAt = { x: 50, y: 50 };
function touch(el: Element | null, type: string, dx = 0, dy = 0) {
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
/** The popup (renderPopup draws it last) when it is open, else null. */
function popupOf(c: HTMLElement): HTMLElement | null {
    const w = windowOf(c);
    const last = w?.lastElementChild as HTMLElement | null;
    if (!last || last.classList.contains('shipwindow-resize-grip')) return null;
    const text = last.textContent ?? '';
    if (text.includes('—') || text.includes('Rolled')) return null; // a status banner
    return last;
}
const unknownIcon = (c: HTMLElement) => {
    const w = windowOf(c);
    return w ? Array.from(w.querySelectorAll<HTMLElement>('div')).find((d) => d.textContent === '?' && d.childElementCount === 0) ?? null : null;
};

function makeSteps(seed: number): Step[] {
    const kind = kindOf(seed);
    const random = createRandom(seed * 31 + 7);
    const steps: Step[] = [];
    const add = (label: string, run: (c: HTMLElement) => void) => steps.push({ label: `${steps.length} ${label}`, run });
    const advanceStep = () => {
        const ms = random.pick([1, 100, 149, 150, 151, 299, 300, 399, 400, 401, 1000]);
        add(`advance ${ms}`, () => advance(ms));
    };
    const buttonStep = () => {
        const b = random.pick(BUTTONS);
        const what = random.pick(['click', 'click', 'enter', 'leave']);
        add(`${what} ${b}`, (c) => {
            const el = byOwnText(windowOf(c), b);
            if (what === 'click') clickEl(el, `click ${b}`);
            else if (what === 'enter') mouse(el, 'mouseover', document.body, `enter ${b}`);
            else mouse(el, 'mouseout', document.body, `leave ${b}`);
        });
    };
    const popupStep = () => {
        const what = random.pick(['enter', 'leave', 'pointerdown']);
        add(`popup ${what}`, (c) => {
            const p = popupOf(c);
            const inner = p?.querySelector('*') ?? p;
            if (what === 'enter') mouse(p, 'mouseover', document.body, 'enter popup');
            else if (what === 'leave') mouse(p, 'mouseout', document.body, 'leave popup');
            else pointerDown(inner, 'pointerdown popup');
        });
    };
    const outsideStep = () => {
        const where = random.pick(['body', 'body', 'button', 'section', 'hitArea']);
        const b = random.pick(BUTTONS);
        add(`pointerdown ${where}`, (c) => {
            const w = windowOf(c);
            if (where === 'body') pointerDown(document.body, 'pointerdown body');
            else if (where === 'button') pointerDown(byOwnText(w, b), `pointerdown ${b}`);
            else if (where === 'hitArea') pointerDown(w?.querySelector('.shipwindow-grab-slop') ?? null, 'pointerdown hitArea');
            else pointerDown(w?.querySelector('img, span:not(.shipwindow-nodrag)') ?? null, 'pointerdown inside');
        });
    };
    const clickStep = () => {
        const where = random.pick(['hitArea', 'hitArea', 'close', 'header', 'context', 'second']);
        add(`click ${where}`, (c) => {
            const w = windowOf(c);
            if (where === 'hitArea') clickEl(w?.querySelector('.shipwindow-grab-slop') ?? null, 'click hitArea');
            else if (where === 'close') clickEl(w?.querySelector('.shipwindow-drag-handle .shipwindow-nodrag') ?? null, 'click close');
            else if (where === 'header') clickEl(w?.querySelector('.shipwindow-drag-handle span') ?? null, 'click header');
            else if (where === 'second') {
                const w2 = windowOf(c, 1);
                clickEl(w2?.querySelector('.shipwindow-grab-slop') ?? null, 'click second hitArea');
                // the boundary fallback's ✕
                const fallback = Array.from(c.querySelectorAll('span')).find((s) => s.textContent === '✕');
                clickEl(fallback ?? null, 'click fallback close');
            } else {
                const el = w?.querySelector('.shipwindow-drag-handle span') ?? null;
                if (el) {
                    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
                    el.dispatchEvent(event);
                    record('contextmenu', event.defaultPrevented);
                }
            }
        });
    };
    // hover peek: enter a peek button, leave it, maybe cross into the popup, let the 150 ms timer run
    const hoverPeek = () => {
        const b = random.pick(['Ship Stats', 'Notes'] as const);
        add(`peek enter ${b}`, (c) => mouse(byOwnText(windowOf(c), b), 'mouseover', document.body, `enter ${b}`));
        if (random.chance(0.4)) buttonStep();
        add(`peek leave ${b}`, (c) => mouse(byOwnText(windowOf(c), b), 'mouseout', document.body, `leave ${b}`));
        if (random.chance(0.35)) {
            const pre = random.pick([50, 100, 149]);
            add(`advance ${pre}`, () => advance(pre));
            add('peek enter popup', (c) => mouse(popupOf(c), 'mouseover', document.body, 'enter popup'));
            if (random.chance(0.5)) add('peek leave popup', (c) => mouse(popupOf(c), 'mouseout', document.body, 'leave popup'));
        }
        const ms = random.pick([100, 149, 150, 151, 300]);
        add(`advance ${ms}`, () => advance(ms));
    };
    const unknownStep = () => {
        const what = random.pick(['over', 'out', 'touch', 'touch', 'touch']);
        if (what === 'over') add('? mouseover', (c) => mouse(unknownIcon(c), 'mouseover', document.body, '? over'));
        else if (what === 'out') add('? mouseout', (c) => mouse(unknownIcon(c), 'mouseout', document.body, '? out'));
        else {
            add('? touchstart', (c) => touch(unknownIcon(c), 'touchstart'));
            if (random.chance(0.4)) {
                const d = random.pick([0, 5, 10, 10.5, 11, -11, 30]);
                const axis = random.pick(['x', 'y']);
                add(`? touchmove ${axis} ${d}`, (c) => touch(unknownIcon(c), 'touchmove', axis === 'x' ? d : 0, axis === 'y' ? d : 0));
            }
            if (random.chance(0.85)) {
                const ms = random.pick([100, 399, 400, 400, 401, 600]);
                add(`advance ${ms}`, () => advance(ms));
            }
            const end = random.chance(0.8) ? 'touchend' : 'touchcancel';
            add(`? ${end}`, (c) => touch(unknownIcon(c), end));
            // the click a long press swallows (ignoreNextClick), and the one after it, which must go through again
            if (random.chance(0.6)) add('click hitArea after touch', (c) => clickEl(windowOf(c)?.querySelector('.shipwindow-grab-slop') ?? null, 'click hitArea'));
            if (random.chance(0.6)) add('click hitArea again', (c) => clickEl(windowOf(c)?.querySelector('.shipwindow-grab-slop') ?? null, 'click hitArea'));
            if (random.chance(0.5)) advanceStep();
        }
    };

    if (kind === 'mineHidden') {
        for (let n = random.int(2, 6); n > 0; n--) {
            const r = random.next();
            if (r < 0.55) unknownStep();
            else if (r < 0.7) advanceStep();
            else if (r < 0.85) clickStep();
            else buttonStep();
        }
        return steps;
    }
    if (random.chance(0.5)) hoverPeek();
    for (let n = random.int(1, 5); n > 0; n--) {
        const r = random.next();
        if (r < 0.4) buttonStep();
        else if (r < 0.55) advanceStep();
        else if (r < 0.68) popupStep();
        else if (r < 0.8) outsideStep();
        else clickStep();
    }
    return steps;
}

const RERENDERS = ['changeShip', 'changeShip', 'swapUser', 'dropSystems', 'reorder', 'addBroken', 'same'] as const;
const rerenderOf = (seed: number) => createRandom(seed * 17 + 11).pick(RERENDERS);

function scenario(seed: number): ComponentScenario {
    return {
        label: `seed ${seed}`,
        setup: (tools) => {
            current = { tools, styleHost: freshStyleHost() };
            vi.clearAllTimers();
            vi.setSystemTime(NOW);
            const fixture = buildFixture(seed, tools.log);
            return { props: { ships: fixture.ships }, globals: fixture.globals };
        },
        steps: makeSteps(seed),
        rerender: (_tools, first) => {
            const random = createRandom(seed * 17 + 11);
            const ships = [...(first.props.ships as Any[])];
            const what = random.pick(RERENDERS);
            const s = { ...ships[0] };
            if (what === 'changeShip') {
                s.hitChart = random.chance(0.5) ? undefined : { 0: { 20: 'Structure' } };
                s.notes = random.pick([undefined, 'New note']);
                s.imagePath = random.pick([undefined, 'img/ships/other.png']);
                s.name = random.pick(['Renamed', '']);
                ships[0] = s;
            } else if (what === 'swapUser') {
                s.userid = s.userid === 0 ? 1 : 0; // key changes: a fresh window (panel state dropped)
                ships[0] = s;
            } else if (what === 'dropSystems' && Array.isArray(s.systems)) {
                s.systems = s.systems.filter((x: Any) => x.location === 0 || x.location === 2 || x.__craft);
                ships[0] = s;
            } else if (what === 'reorder') {
                ships.reverse();
            } else if (what === 'addBroken') {
                ships.push({ ...s, id: 77, userid: 5, flight: false, mine: false, name: 'Late', systems: [{ id: 1, location: 9 }] });
            }
            return { ships };
        }
    };
}

/**
 * ShipWindows (the container's own styled div) carries no CSS, so the harness cannot tell its generated class from an
 * ordinary one and keeps the build-specific hash: name it instead.
 */
function normaliseRoot(run: ComponentRun): ComponentRun {
    for (const snapshot of run.snapshots) {
        const root = (snapshot.dom as Any)?.[0]?.children?.[0];
        if (root?.attrs?.class) root.attrs.class = root.attrs.class.map((c: string) => (/^[A-Za-z]{4,8}$/.test(c) ? '<ShipWindows>' : c));
    }
    return run;
}

function runTs(seed: number): ComponentRun {
    const s = scenario(seed);
    const ts = normaliseRoot(runComponent(TsWrapped, s));
    const actual = { ...ts, errors: ts.errors.map((e) => e.replace(/\bwindow\./g, '')) };
    return actual;
}

// ── Recordings ──────────────────────────────────────────────────────────────────────────────────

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

/** Recorded runs: every seed's TS run in `<name>.seeds` (as many written out whole as fit in `budget`, the rest as a
 *  digest); when not even the first fits, `<name>.firstSeed` writes out the first seed's snapshots, calls, errors (and
 *  final state) line by line, as far as `budget` goes, so a change there shows as a readable diff. */
async function recordRuns(name: string, runs: ReadonlyArray<{ snapshots: unknown[]; calls: unknown[]; errors: unknown[]; final?: unknown }>, budget = 30_000): Promise<void> {
    const shown = fitting(runs, budget);
    await expectRecordedForAll(`${name}.seeds`, runs, (r) => r, shown);
    if (shown > 0) return;
    const r = runs[0]!;
    const lines = [...r.snapshots, ...r.calls.map((call) => ({ call })), { errors: r.errors }, ...('final' in r ? [{ final: r.final }] : [])];
    await expectRecordedForAll(`${name}.firstSeed`, lines, (e) => e, fitting(lines, budget, 1));
}

describe('ShipWindow / ShipWindowsContainer: layouts, banners, controls, popups, clicks and the error boundary', () => {
    it('recorded runs on seeded windows, managers and event sequences', async () => {
        const seeds = Number(process.env.SHIPWINDOW_SEEDS ?? 260);
        const runs: ComponentRun[] = [];
        const kinds: Record<string, number> = {};
        const timeByKind: Record<string, number> = {};
        for (const key of Object.keys(probes)) delete probes[key];
        try {
            for (let seed = 1; seed <= seeds; seed++) {
                const t0 = performance.now();
                runs.push(runTs(seed));
                kinds[kindOf(seed)] = (kinds[kindOf(seed)] ?? 0) + 1;
                timeByKind[kindOf(seed)] = (timeByKind[kindOf(seed)] ?? 0) + performance.now() - t0;
            }
        } finally {
            current?.styleHost.remove();
            current = undefined;
            TsMenuTarget.setMenuTarget(null as Any, null as Any);
        }
        await recordRuns('reactShipWindow', runs.map((r) => ({ errors: r.errors, calls: r.calls, snapshots: r.snapshots })), 100_000);

        const checks: Array<[string, number, number]> = [];
        const atLeast = (label: string, n: number, min: number) => checks.push([label, n, min]);
        const allDoms = runs.map((r) => r.snapshots.map((x) => JSON.stringify(x.dom)).join('\n'));
        const firstDoms = runs.map((r) => JSON.stringify(r.snapshots[0]?.dom ?? null));
        const texts = runs.map((r) => r.snapshots.map((x) => snapshotText(x.dom)).join('\n'));
        const countIn = (list: string[], needle: string) => list.filter((d) => d.includes(needle)).length;

        const looks: Record<string, [string[], string]> = {
            // banners
            rolled: [texts, 'Rolled — port / starboard reversed'], deploying: [texts, 'Deploying on Turn'], arrival: [texts, 'Arrival Scatter'],
            undetected: [texts, 'Undetected'], revealed: [texts, 'Detected - Revealed'], notRevealed: [texts, 'Detected - Not Revealed'],
            wouldBe: [texts, 'Would be Detected'], detectedPlain: [firstDoms, '"Detected"'], jumping: [texts, 'Jumping to Hyperspace'],
            missionWarn: [texts, 'Mission changed'], missionInfo: [texts, 'Mission: Patrol'], extOk: [texts, 'Making Extended Turn'],
            extCancelled: [texts, 'Extended turn cancelled'], abducted: [texts, 'Being abducted'], hangar: [texts, 'Docking with Other'],
            hangarLaunch: [texts, 'Launching from hangar'], attached: [texts, 'Attached to Other'], attFront: [texts, '[Front]'],
            attAft: [texts, '[Aft]'], attPort: [texts, '[Port]'], attStbd: [texts, '[Starboard]'], boarded: [texts, 'Ship is being boarded!'],
            edf: [texts, 'Energy Drained - cannot fire'],
            // variants and chrome
            unknownIcon: [firstDoms, '"children":["?"]'], fallback: [texts, 'window failed to render'], hitChart: [texts, 'Hit Chart'],
            shipArt: [texts, 'Ship Art'], shipStats: [texts, 'Ship Stats'], notes: [texts, 'Notes'], enhArea: [firstDoms, '  enh'], aftEnh: [firstDoms, 'aft  enh'], newEnhRow: [firstDoms, '.  .  enh'],
            stagger: [firstDoms, 'lup'], quarters: [firstDoms, 'lfwd'], mids: [firstDoms, 'left  prim  right'], allSix: [firstDoms, 'rfwd\\" \\"left'], primOnly: [firstDoms, 'ctrl  prim  ew'], primEnh: [firstDoms, 'ctrl  prim  enh'],
            ctrlSpan: [firstDoms, 'ctrl  aft'], ewSpan: [firstDoms, 'prim  ew'], portOverride: [firstDoms, '"Port"'], stbdOverride: [firstDoms, '"Starboard"'],
            artOn: [allDoms, 'filter:none'], mineOffset: [firstDoms, '20px'], lobbyOffset: [firstDoms, '35px'], popupTop: [allDoms, 'top:'],
            popupNotes: [allDoms, 'Fast hull'], hitChartTable: [allDoms, 'Thruster']
        };
        const RARE_LOOKS = ['attFront', 'attAft', 'attPort', 'attStbd', 'missionWarn', 'missionInfo', 'revealed', 'notRevealed', 'wouldBe',
            'detectedPlain', 'abducted', 'hangarLaunch', 'newEnhRow', 'allSix', 'primEnh', 'popupNotes'];
        const counts: Record<string, number> = {};
        for (const [key, [list, needle]] of Object.entries(looks)) {
            counts[key] = countIn(list, needle);
            atLeast(`look ${key}`, counts[key], key.startsWith('att') && key !== 'attached' ? 0 : RARE_LOOKS.includes(key) ? 1 : 3);
        }

        const calls = runs.flatMap((r) => r.calls);
        const relays: Record<string, number> = {};
        for (const e of calls) if (e[0] === 'call' && e[1] === 'uiEvents.relay') relays[String(e[2])] = (relays[String(e[2])] ?? 0) + 1;
        for (const name of ['CloseSystemInfo', 'SystemClicked', 'CloseShipWindow', 'SystemMouseOver', 'SystemMouseOut']) {
            atLeast(`relay ${name}`, relays[name] ?? 0, 10);
        }
        // long presses on the "?" (a SystemMouseOver straight after a timer advance) and clicks it swallowed
        const longPress = runs.filter((r) => r.calls.some((e, i) => e[0] === 'advanced' && r.calls[i + 1]?.[2] === 'SystemMouseOver')
            || r.calls.some((e, i) => e[2] === 'SystemMouseOver' && r.calls[i + 1]?.[0] === 'advanced')).length;
        atLeast('long presses', longPress, 5);
        // a long press followed by two hit-area clicks: the first swallowed, the second relayed
        const swallowed = runs.filter((r) => r.calls.some((e, i) => e[1] === 'click hitArea' && r.calls[i + 1]?.[0] === 'call'
            && r.calls[i + 2]?.[1] === 'click hitArea' && r.calls.slice(0, i).some((x) => x[2] === 'SystemMouseOver'))).length;
        atLeast('swallowed click then a relayed one', swallowed, 3);
        // popups opened by hover alone then closed by the 150 ms timer
        const hoverClosed = runs.filter((r) => r.snapshots.some((x, i) => i > 0 && x.label.includes('advance')
            && JSON.stringify(r.snapshots[i - 1]?.dom).length > JSON.stringify(x.dom).length)).length;
        atLeast('snapshots that shrank on a timer advance', hoverClosed, 5);
        const changed = runs.filter((r) => r.snapshots.some((x, i) => i > 0 && JSON.stringify(x.dom) !== JSON.stringify(r.snapshots[i - 1]?.dom))).length;
        atLeast('runs whose DOM changed after a step', changed, seeds / 4);
        for (const p of ['stealth:mineStealth', 'stealth:ShadingField', 'stealth:CloakingDevice', 'stealth:stealth', 'isDetected', 'isDockingRider',
            'ability:Cloaking', 'ability:Stealth']) atLeast(`probe ${p}`, probes[p] ?? 0, 1); // TS runs only (was > 3 over both worlds)
        for (const kind of new Set(KINDS)) atLeast(`kind ${kind}`, kinds[kind] ?? 0, 5);

        const errorRuns = runs.filter((r) => r.errors.length > 0).length;
        const brokenRuns = kinds.broken ?? 0;
        const expectedBroken = (i: number) => kindOf(i + 1) === 'broken' || rerenderOf(i + 1) === 'addBroken';
        const unexpectedErrors = runs.filter((r, i) => r.errors.length > 0 && !expectedBroken(i)).length;
        const brokenWithoutError = runs.filter((r, i) => r.errors.length === 0 && expectedBroken(i)).length;
        if (process.env.SHIPWINDOW_DEBUG) {
            (await import('fs')).writeFileSync(process.env.SHIPWINDOW_DEBUG, JSON.stringify({
                checks, errorRuns, brokenRuns, unexpectedErrors, brokenWithoutError, relays, probes, timeByKind,
                areas: [...new Set(firstDoms.flatMap((d) => [...d.matchAll(/grid-template-areas:([^;]*)/g)].map((m) => m[1])))],
                errorKinds: runs.map((r, i) => r.errors.length ? kindOf(i + 1) + ':' + r.errors.join('|').slice(0, 80) : '').filter(Boolean).slice(0, 20),
                firstErrors: runs.map((r, i) => [i + 1, r.errors.slice(0, 2)]).filter((x) => (x[1] as string[]).length).slice(0, 8)
            }, null, 1));
        }
        for (const [label, n, min] of checks) expect(n, label).toBeGreaterThan(min);
        // only the deliberately broken windows (and the re-rendered "addBroken" ones) report errors, and they all do
        expect(unexpectedErrors, 'runs with unexpected errors').toBe(0);
        expect(brokenWithoutError, 'broken windows that did not throw').toBe(0);
        expect(brokenRuns, 'broken windows').toBeGreaterThan(5);
    }, 300_000);
});
