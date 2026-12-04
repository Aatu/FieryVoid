/**
 * React UI (Phase 4): system/SystemInfo and system/ShipInfo, legacy .js vs .tsx, through the component harness
 * (support/reactHarness.ts).
 *
 * SystemInfo builds the system datasheet card (the real SystemCard of its own world draws it) or, for the ship
 * itself (`system instanceof Ship`, or the lobby's jQuery clone `system === ship`), the ship-level tooltip with the
 * real ShipInfo inside. ShipInfo is also rendered on its own, with the ship window's Notes-popup props
 * (hideHitChart, tightBottom, compactText) and a hovered craft.
 *
 * Each world builds its own seeded fixture (ship, systems, crafts, criticals). Every collaborator (shipManager,
 * weaponManager, gamedata, officers, nebula, emStorm, ew, damageManager, battleDamage, window.Ship) is a global of
 * that world, answering from a hash of (seed, query, ids), so the answers do not depend on the order of the queries.
 * Nothing the components ask is compared as a call: compared are the DOM after every step (the card's text, cells,
 * rows, crit colours), SystemCard's uiEvents.relay (a touch card's close: which closeEvent SystemInfo handed it),
 * and React's errors. jsdom has no layout: the card's measurements are stubbed as in reactSystemCard.compare.test.ts.
 * Also compared directly: the exported critLines (with and without a `keep` filter) and sensorDownObPenalty.
 */
import * as React from 'react';
import { StyleSheetManager } from 'styled-components';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import LegacySystemInfo, * as LegacyInfo from 'legacyReact/system/SystemInfo';
import TsSystemInfo, * as TsInfo from '../../source/public/client-ts/UI/reactJs/system/SystemInfo';
import LegacyShipInfo, * as LegacyShipModule from 'legacyReact/system/ShipInfo';
import TsShipInfo, * as TsShipModule from '../../source/public/client-ts/UI/reactJs/system/ShipInfo';
import theme from '../../source/public/client-ts/UI/reactJs/styled/theme';
import { expectSameForAll } from './support/compare';
import { createRandom } from './support/random';
import { runComponent, snapshotText, withGlobals, type ComponentRun, type ComponentScenario, type Step, type WorldTools } from './support/reactHarness';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;

const L = LegacyInfo as Any;
const T = TsInfo as Any;
const NOW = 1_800_000_000_000;

// ── Layout stubs (the SystemCard test's model, one fixed browser) ───────────────────────────────

const len = (el: Element | null | undefined) => (el?.textContent ?? '').length;
const isCard = (el: Element) => Boolean(el.firstElementChild && el.firstElementChild.hasAttribute('data-scale'));
const zoomOf = (scaled: Element | null) => parseFloat(String((scaled as Any)?.style?.zoom)) || 1;
function rulesHeight(rules: HTMLElement): number {
    const cols = parseInt(String(rules.style.columnCount)) || 1;
    const width = parseFloat(rules.style.width) || contentWidth(rules.closest('[data-scale]'));
    const colW = Math.max(40, (width - (cols - 1) * 18) / cols);
    return Math.ceil(Math.ceil(len(rules) * 6.5 / colW) / cols) * 17;
}
function contentWidth(scaled: Element | null): number {
    return Math.max(178, Math.min(284, 120 + len(scaled?.querySelector('[data-head]')) * 4));
}
const isWide = (scaled: Element | null) => Boolean(scaled?.parentElement?.hasAttribute('data-wide'));
const leftHeight = (scaled: Element | null) => 30 + Math.round(len(scaled?.querySelector('[data-left]')) * 0.6);
function bodyHeight(scaled: Element | null): number {
    const rules = scaled?.querySelector<HTMLElement>('[data-rules]');
    const left = leftHeight(scaled);
    if (isWide(scaled)) return Math.max(left, rules ? rulesHeight(rules) : 0) + 17;
    return left + (rules ? rulesHeight(rules) + 10 : 0) + 17;
}
function scaledWidth(scaled: Element | null): number {
    if (isWide(scaled)) {
        const rules = scaled?.querySelector<HTMLElement>('[data-rules]');
        return 20 + 284 + 18 + (parseFloat(rules?.style.width ?? '') || 296);
    }
    return contentWidth(scaled) + 20;
}
function scaledHeight(scaled: Element | null): number {
    const last = scaled?.lastElementChild;
    return 40 + bodyHeight(scaled) + (last && !last.hasAttribute('data-body') ? 20 : 0);
}
const rect = (left: number, top: number, width: number, height: number) =>
    ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON() { return this; } });
const LAYOUT: Record<string, PropertyDescriptor> = {
    offsetWidth: {
        get(this: HTMLElement) {
            if (isCard(this)) return Math.round(scaledWidth(this.firstElementChild) * zoomOf(this.firstElementChild)) + 2;
            return this.hasAttribute('data-scale') ? scaledWidth(this) : 0;
        }
    },
    offsetHeight: {
        get(this: HTMLElement) {
            if (isCard(this)) {
                const natural = Math.round(scaledHeight(this.firstElementChild) * zoomOf(this.firstElementChild)) + 2;
                const max = parseFloat(this.style.maxHeight);
                return max > 0 ? Math.min(natural, max) : natural;
            }
            if (this.hasAttribute('data-scale')) return scaledHeight(this);
            if (this.hasAttribute('data-body')) return bodyHeight(this.closest('[data-scale]'));
            if (this.hasAttribute('data-rules')) return rulesHeight(this);
            return 0;
        }
    },
    getBoundingClientRect: {
        value(this: HTMLElement) {
            if (this.hasAttribute('data-scale')) return rect(0, 0, scaledWidth(this) * zoomOf(this), scaledHeight(this) * zoomOf(this));
            if (this.hasAttribute('data-track')) {
                const scaled = this.closest('[data-scale]');
                const card = scaled?.parentElement as HTMLElement | undefined;
                const zoom = zoomOf(scaled ?? null);
                return rect((parseFloat(card?.style.left ?? '') || 0) + 1 + 10 * zoom, 0, (scaledWidth(scaled ?? null) - 20) * zoom, 10 * zoom);
            }
            return rect(0, 0, 0, 0);
        }
    }
};
const saved: Array<[string, PropertyDescriptor | undefined]> = [];
let savedClient: Array<[string, PropertyDescriptor | undefined]> = [];

beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    for (const [name, descriptor] of Object.entries(LAYOUT)) {
        saved.push([name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)]);
        Object.defineProperty(HTMLElement.prototype, name, { configurable: true, ...descriptor });
    }
    const root = document.documentElement;
    savedClient = ['clientWidth', 'clientHeight'].map((n) => [n, Object.getOwnPropertyDescriptor(root, n)]);
    Object.defineProperty(root, 'clientWidth', { configurable: true, get: () => 1280 });
    Object.defineProperty(root, 'clientHeight', { configurable: true, get: () => 900 });
});
afterAll(() => {
    vi.useRealTimers();
    for (const [name, descriptor] of saved) {
        if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor);
        else delete (HTMLElement.prototype as Any)[name];
    }
    for (const [name, descriptor] of savedClient) {
        if (descriptor) Object.defineProperty(document.documentElement, name, descriptor);
        else delete (document.documentElement as Any)[name];
    }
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

const FIRE_CONTROL = 'Fire control (fighter/med/cap)';
const PRIORITY = 'Resolution Priority (ship/fighter)';
const WEAPON_CLASSES = [...Object.keys(theme.chips.weaponClass), 'Ramming', 'Unlisted'];
const DAMAGE_TYPES = [...Object.keys(theme.chips.damageType), 'Odd'];
const CRIT_CLASSES = ['ArmorReduced', 'EdnPowerDoubled', 'ReducedArcs', 'ReducedDamage', 'ReducedDamageAntimatter', 'DiceLost',
    'ReducedRangeAntimatter', 'ReducedRangeValue', 'GunLost', 'ReducedRange', 'OutputReduced1', 'OutputHalved', 'OutputReducedX',
    'EdfThrustDrain', 'EdfPowerDrain', 'EdfIniDrain', 'EdfEwDrain', 'EdfExposed', 'EMStormSensors', 'EMStormPower', 'EMStormInitiative',
    'EMStormOffensive', 'DamageReductionReduced', 'ForcedOfflineOneTurn', 'ForcedOfflineForTurns', 'ForcedOfflineX', 'MissileLost',
    'tmpsensordown', 'tmpinaccurate', 'DisengagedFighter', 'SomethingElse', 'XOutputReduced'];
const SYSTEM_NAMES = ['structure', 'structure', 'ShadowFighterBomb', 'mediumLaser', 'mediumLaser', 'reactor', 'engine', 'scanner',
    'GrapplingClaw', 'Marines', 'jumpEngine', 'ammoMagazine', 'particleCannon', 'MinorThoughtPulsar'];
const DISPLAY = ['Medium Laser', 'Reactor', 'Engine', 'Scanner', 'Structure', 'Ion Cannon', 'Grappling Claw', 'Fighter Bomb'];

function criticalsOf(R: Rand, turn: number, many = false): Any {
    if (R.chance(many ? 0.1 : 0.35)) return R.pick([undefined, [], {}]);
    const pool = many && R.chance(0.5) ? ['tmpsensordown', 'EMStormOffensive', 'MissileLost', 'ReducedDamage', 'tmpinaccurate'] : CRIT_CLASSES;
    const list = Array.from({ length: R.int(1, many ? 6 : 4) }, () => ({
        phpclass: R.pick(pool),
        turn: R.pick([0, turn - 1, turn, turn, turn + 1]),
        turnend: R.pick([0, 0, turn - 1, turn, turn + 1, turn + 3]),
        param: R.pick([undefined, '2', 'x', 3, '10', 0])
    }));
    if (R.chance(0.2)) return Object.fromEntries(list.map((c, i) => [100 + i, c]));
    return list;
}
function critDataOf(R: Rand, crits: Any): Any {
    if (!R.chance(0.45)) return R.pick([undefined, {}]);
    const list: Any[] = Array.isArray(crits) ? crits : Object.values(crits || {});
    const out: Record<string, string> = {};
    for (const c of list) if (R.chance(0.6)) out[c.phpclass] = 'Desc of ' + c.phpclass;
    if (R.chance(0.5)) out[R.pick(CRIT_CLASSES)] = 'Unused crit text';
    return out;
}

function dataOf(R: Rand, name: string): Any {
    if (R.chance(0.08)) return undefined;
    const makers: Array<[string, () => unknown, number]> = [
        ['Weapon type', () => R.pick(WEAPON_CLASSES), 0.5],
        ['Damage type', () => R.pick(DAMAGE_TYPES), 0.5],
        ['Damage', () => R.pick(['2d10+4', '24-60', 12, '1d6-1']), 0.5],
        ['Arc', () => R.pick(['0..360', '300..60']), 0.5],
        ['Power Used', () => R.pick([0, 2, '3']), 0.5],
        ['Range penalty', () => R.pick(['1 per hex', '0.5 per 2 hexes']), 0.4],
        ['Range', () => R.pick([10, '15']), 0.4],
        [FIRE_CONTROL, () => R.pick(['5/3/-', '-/-/-', '2/2/2']), 0.4],
        ['Intercept', () => R.pick([-2, '-1', 0, '2']), 0.3],
        ['Number of guns', () => R.pick([1, 2]), 0.25],
        ['Number of shots', () => R.pick([1, 3]), 0.25],
        [PRIORITY, () => R.pick([5, '7']), 0.3],
        ['ID', () => R.pick(['A', '12', 0]), 0.2],
        ['Special', () => R.pick(['', 'Raking(10).<br>Ignores armor.', 'Special rule text.']), 0.5],
        ['Ammunition', () => R.pick([3, '5/5']), name === 'GrapplingClaw' || name === 'Marines' ? 0.8 : 0.2],
        ['Output', () => R.pick([2, 4]), 0.2],
        ['Current Output ', () => R.pick([1, 3]), 0.15],
        ['Shield rating', () => 2, 0.15],
        ['Own thrust', () => 3, 0.1],
        ['Guns', () => 2, 0.15],
        ['Loading', () => '1/2', 0.3],
        ['Boostlevel', () => 1, 0.2]
    ];
    const keys = makers.filter((m) => R.chance(m[2]));
    // the data's own order decides the leftover rows' order
    for (let i = keys.length - 1; i > 0; i--) { const j = R.int(0, i); [keys[i], keys[j]] = [keys[j]!, keys[i]!]; }
    return Object.fromEntries(keys.map(([k, make]) => [k, make()]));
}

let nextId = 1;
function systemOf(R: Rand, turn: number, forceName?: string): Any {
    const name = forceName ?? R.pick(SYSTEM_NAMES);
    const criticals = criticalsOf(R, turn);
    const weapon = ['mediumLaser', 'ShadowFighterBomb', 'particleCannon', 'MinorThoughtPulsar', 'GrapplingClaw', 'jumpEngine'].includes(name) ? R.chance(0.9) : R.chance(0.1);
    const sys: Any = {
        id: R.chance(0.04) ? null : nextId++,
        name,
        displayName: R.pick(DISPLAY),
        weapon,
        ballistic: R.chance(0.3),
        outputType: name === 'reactor' ? R.pick(['power', 'power', null]) : name === 'engine' ? 'thrust' : name === 'scanner' ? 'EW' : R.pick([undefined, undefined, 'settings', 'power']),
        maxhealth: R.pick([0, 1, 4, 10, 20, 40]),
        data: dataOf(R, name),
        criticals,
        critData: critDataOf(R, criticals),
        uninterceptable: R.chance(0.3)
    };
    if (R.chance(0.45)) {
        const start = R.pick([1, 1, 1, 2]);
        const n = R.int(1, 4);
        sys.firingModes = {};
        for (let m = start; m < start + n; m++) sys.firingModes[m] = R.pick(['Standard', 'Piercing', 'Raking', 'Sustained']) + m;
        sys.firingMode = R.pick([start, start + n - 1, String(start), 9]);
    }
    if (R.chance(0.25)) sys.missileArray = R.pick([{}, { 1: { amount: 3 }, 2: { amount: 0 } }, { 2: { amount: 5 } }]);
    if (sys.missileArray && sys.firingMode === undefined) sys.firingMode = R.pick([1, 2]);
    sys.checkAmmoMagazine = R.pick([true, true, false, undefined, 'true']);
    if (R.chance(0.15)) sys.adjustOffensiveBonusDisplay = (v: number) => v + 7;
    if (R.chance(0.15)) sys.adjustDataValueDisplay = (k: string, v: unknown) => (k === 'Damage' || k === 'Loading' ? 'adj ' + String(v) : v);
    if (name === 'jumpEngine' || R.chance(0.08)) {
        const order = R.pick([null, { targetid: 5 }, { targetid: 99 }]);
        sys.getAbductionOrder = () => order && { ...order };
    }
    return sys;
}

type Kind = 'card' | 'shipTip' | 'info';
type Focus = 'plain' | 'flight' | 'mine' | 'structure' | 'called' | 'officers' | 'lobby';
const FOCI: Focus[] = ['plain', 'plain', 'flight', 'flight', 'mine', 'structure', 'called', 'called', 'called', 'called', 'officers', 'lobby'];

interface World {
    props: Record<string, unknown>;
    next: Record<string, unknown>;
    globals: Record<string, unknown>;
    ship: Any;
    system: Any;
}

/** One world's fixture and collaborators, from the seed alone. */
function buildWorld(seed: number, kind: Kind, tools: WorldTools): World {
    nextId = 1;
    const R = createRandom(seed);
    const focus = R.pick(FOCI);
    const bias = R.pick([0.2, 0.4, 0.6, 0.8]);
    const yes = (key: string, p = bias) => hash01(`${seed}|${key}`) < p;
    const pickBy = <V>(key: string, items: readonly V[]): V => items[Math.floor(hash01(`${seed}|${key}`) * items.length)] as V;
    const turn = R.pick([1, 2, 3, 5]);

    class FakeShip { }
    const flight = focus === 'flight' ? true : R.chance(0.15);
    const ship: Any = kind === 'shipTip' && R.chance(0.4) ? new FakeShip() : {};
    Object.assign(ship, {
        id: R.int(1, 9),
        name: R.pick(['Agrippa', 'Cleaver', 'Ship 7']),
        shipClass: R.pick(['Omega Destroyer', 'Starfury Flight', 'Proximity Mine']),
        userid: R.pick([0, 1, 2]),
        flight,
        mine: focus === 'mine' ? R.chance(0.85) : R.chance(0.05),
        minesweeper: R.chance(0.3),
        offensivebonus: R.pick([0, 2, 4, 7]),
        shipSizeClass: R.pick([-1, 0, 1, 3, 5]),
        notes: R.pick(['', '', 'First note<br>Second note', 'One note', undefined]),
        enhancementTooltip: R.pick(['', '', 'Improved Armor<br>Expert Crew', 'Single enh']),
        hasAttached: R.pick([undefined, {}, { 7: 1, 8: 4, 9: 31, 10: 99, 11: 1 }, { 3: 42 }]),
        forwardDefense: R.pick([5, 6, 8]),
        sideDefense: R.pick([6, 7]),
        iniativebonus: R.pick([12, 20]),
        freethrust: R.pick([8, 10]),
        turncost: R.pick([0.33, 0.5, 1]),
        // ts-client-fixes reactSystem: no 0 (legacy prints a stray "0" there, TS nothing: fixes.reactSystem.test.ts); null = PHP's unset default
        turndelay: R.pick([null, null, 1, 2]),
        turndelaycost: R.pick([0.33, 0.5, 1]),
        base: R.chance(0.1),
        smallBase: R.chance(0.3),
        SixSidedShip: R.chance(0.15)
    });
    if (R.chance(0.5)) {
        ship.hitChart = {};
        for (const loc of [0, 1, 2, 3, 4, 31, 41, 7]) {
            if (R.chance(0.55)) ship.hitChart[loc] = R.pick([{ 8: 'Structure', 14: 'Reactor', 20: 'Primary:Scanner' }, { 10: 'Thruster', 20: 'Structure' }]);
        }
    }

    let system: Any;
    let crafts: Any[] = [];
    if (flight) {
        const n = R.int(1, 4);
        crafts = Array.from({ length: n }, (_, c) => {
            const craftCrits = criticalsOf(R, turn, true);
            return {
                id: c + 1, name: 'fighter', displayName: R.pick(['Starfury', 'Thunderbolt', 'Sentri']),
                criticals: craftCrits, critData: critDataOf(R, craftCrits),
                systems: [] as Any[]
            };
        });
        for (const craft of crafts) {
            const weapons = Array.from({ length: R.int(0, 2) }, () => systemOf(R, turn, R.pick(['mediumLaser', 'particleCannon', 'ammoMagazine', 'MinorThoughtPulsar'])));
            craft.systems = R.chance(0.2) ? Object.fromEntries(weapons.map((w) => [w.id, w])) : R.chance(0.1) ? undefined : weapons;
        }
        ship.systems = R.chance(0.6) ? [undefined, ...crafts] : Object.fromEntries(crafts.map((c) => [c.id, c]));
        if (R.chance(0.1) && crafts.length > 1) ship.systems = crafts; // an array from 0: systems[1] is the second craft (a 1-craft one throws in both)
        const allWeapons = crafts.flatMap((c) => (Array.isArray(c.systems) ? c.systems : Object.values(c.systems || {})));
        system = allWeapons.length && R.chance(0.85) ? R.pick(allWeapons) : systemOf(R, turn);
    } else {
        ship.systems = Array.from({ length: R.int(1, 4) }, () => systemOf(R, turn));
        system = R.pick(ship.systems as Any[]);
        if (focus === 'structure') { system.name = 'structure'; system.weapon = false; }
    }
    const craft = flight && R.chance(0.75) ? R.pick(crafts) : undefined;

    const otherShip: Any = { id: 20 + R.int(0, 3), name: 'Shooter', systems: [] };
    const selectedWeapons = Array.from({ length: focus === 'called' ? R.int(1, 3) : R.pick([0, 0, 1, 2]) }, (_, i) => ({ id: 50 + i, name: 'w', displayName: R.pick(['Heavy Laser', 'Ion Bolter', 'Twin Array']) }));
    const selectedShip = focus === 'called' ? R.pick([otherShip, otherShip, otherShip, null]) : R.pick([otherShip, otherShip, null, undefined]);
    const gamephase = focus === 'lobby' ? -2 : focus === 'called' ? R.pick([1, 3, 5, '3', 5]) : R.pick([-2, -1, 1, 2, 3, 4, 5]);
    const k = (s: Any, x?: Any) => `${s?.id}:${x?.id}`;

    const gamedata: Any = {
        turn,
        gamephase,
        waiting: focus === 'called' ? R.pick([false, false, false, 0, true]) : R.pick([false, true, undefined]),
        selectedSystems: selectedWeapons,
        rules: R.pick([undefined, { friendlyFire: 1 }, { friendlyFire: 1 }, { friendlyFire: 0 }, { friendlyFire: '1' }]),
        areMinesPresent: R.chance(0.3),
        isMyShip: (s: Any) => yes(`isMyShip:${s?.id}`, 0.55),
        getShip: (id: Any) => (id === 5 ? { id: 5, name: 'Victim' } : null)
    };
    if (R.chance(0.7)) gamedata.isMyorMyTeamShip = (s: Any) => yes(`myTeam:${s?.id}`, 0.5);
    if (R.chance(0.6)) gamedata.isTerrain = (size: Any, uid: Any) => yes(`terrain:${size}:${uid}`, 0.3);
    if (R.chance(0.5)) gamedata.fleetIsCommitted = () => yes('committed', 0.3);

    const critListOf = (x: Any): Any[] => (Array.isArray(x?.criticals) ? x.criticals.slice() : Object.values(x?.criticals || {}));
    const sampleMode = R.pick(['first', 'first', 'first', 'none', 'system']);
    const sampleOf = (s: Any) => {
        if (!s?.flight) return null;
        if (sampleMode === 'none') return null;
        if (sampleMode === 'system') return system;
        return crafts[0] ?? null;
    };
    const shipManager: Any = {
        systems: {
            getSystemByName: (s: Any, n: string) => (s?.mine && n === 'mineStealth' && yes(`stealth:${s.id}`, 0.8)
                ? { isMineRevealed: (x: Any) => yes(`revealed:${x?.id}`, 0.45) } : null),
            getArmour: (s: Any, x: Any) => pickBy(`armour:${k(s, x)}`, [0, 2, 4, '3']),
            getOutput: (s: Any, x: Any) => pickBy(`output:${k(s, x)}`, [0, 3, 6]),
            getFlightArmour: (s: Any) => pickBy(`flightArmour:${s?.id}`, ['2/2/2', '3/2/1'])
        },
        criticals: {
            getSampleCraft: sampleOf,
            getAllCriticals: (x: Any) => critListOf(x),
            hasCritical: (x: Any, cls: string) => critListOf(x).filter((c) => c.phpclass === cls).length,
            isCraftStateCritical: (c: Any) => c?.phpclass === 'DisengagedFighter' || c?.phpclass === 'tmpinaccurate',
            isSampleCraft: (s: Any, c: Any) => sampleOf(s) === c
        }
    };
    if (R.chance(0.7)) {
        shipManager.power = R.chance(0.85) ? {
            getDockedPowerSummary: (s: Any) => ({ donors: pickBy(`donors:${s?.id}`, [0, 1, 3]), shared: pickBy(`shared:${s?.id}`, [0, 2]), surplus: 4 })
        } : {};
    }
    const weaponManager: Any = {
        hasFiringOrder: (s: Any, x: Any) => yes(`hasOrder:${k(s, x)}`, 0.5),
        getCalledShotInfo: (s: Any, x: Any) => (yes(`calledInfo:${k(s, x)}`, 0.7)
            ? { targetSystem: { displayName: 'Reactor', id: 3 }, targetShip: { name: 'Target' } } : null),
        canCalledshot: (s: Any, x: Any) => yes(`canCalled:${k(s, x)}`, 0.75),
        isOnWeaponArc: (_a: Any, _b: Any, w: Any) => yes(`arc:${w?.id}`, 0.6),
        checkIsInRange: (_a: Any, _b: Any, w: Any) => yes(`range:${w?.id}`, 0.75),
        canWeaponCall: (w: Any) => yes(`canCall:${w?.id}`, 0.5),
        calculateHitChange: (_a: Any, _b: Any, w: Any, id: Any) => ({ hitChance: pickBy(`hit:${w?.id}:${id}`, [0, 35, 80, '40']) })
    };
    if (R.chance(0.6)) weaponManager.shadowFighterBombPool = (s: Any, x: Any, pending: Any) => pickBy(`pool:${k(s, x)}:${pending}`, [0, 2, 5]);

    const officersOn = focus === 'officers' ? R.chance(0.9) : R.chance(0.4);
    const officers: Any = officersOn ? {
        displayStat: (s: Any, stat: string) => pickBy(`stat:${s?.id}:${stat}`, [0, 3, 6]),
        shuntOb: (s: Any) => pickBy(`shuntOb:${s?.id}`, [0, 0, 1, 2]),
        shuntThrust: (s: Any) => pickBy(`shuntThrust:${s?.id}`, [0, 0, 2]),
        postName: (x: Any) => 'Post of ' + x?.id,
        laserBoostText: (s: Any, x: Any) => pickBy(`laser:${k(s, x)}`, [null, null, '+2 damage']),
        ionBoostText: (s: Any, x: Any) => pickBy(`ion:${k(s, x)}`, [null, null, '2 thrust, must fire']),
        adjustDataDisplay: (_s: Any, x: Any, key: string, v: unknown) => (yes(`adjust:${x?.id}:${key}`, 0.15) ? String(v) + '*' : v),
        onPost: (s: Any, id: Any) => (yes(`onPost:${s?.id}:${id}`, focus === 'officers' ? 0.8 : 0.3)
            ? Array.from({ length: pickBy(`onPostN:${id}`, [1, 2]) }, (_, i) => ({ id: 30 + i, post: id })) : []),
        arrivingAt: (s: Any, id: Any) => (yes(`arriving:${s?.id}:${id}`, 0.3) ? [{ entry: { id: 40, post: 9 } }] : []),
        currentTurn: () => turn,
        moveText: (_s: Any, e: Any) => pickBy(`move:${e?.id}`, [null, '', '(moving to Engine)']),
        stateText: (e: Any) => pickBy(`state:${e?.id}`, ['', '(wounded)', null]),
        serves: (e: Any, t: Any) => yes(`serves:${e?.id}:${t}`, 0.7),
        movingTo: (_s: Any, e: Any) => pickBy(`movingTo:${e?.id}`, [null, null, 4]),
        label: (id: Any) => 'Officer ' + id,
        summaryOf: (_s: Any, e: Any) => 'Effect of ' + e?.id,
        arrivalText: (_s: Any, e: Any) => 'Arrives: ' + e?.id,
        listFor: (s: Any) => (yes(`listFor:${s?.id}`, focus === 'officers' ? 0.9 : 0.5)
            ? Array.from({ length: pickBy(`listN:${s?.id}`, [1, 3, 4]) }, (_, i) => ({ id: pickBy(`lid:${i}`, [30, 31]), post: pickBy(`lpost:${i}`, [1, 2, '1']) }))
            : []),
        get: (id: Any) => (id === 31 && yes('noOfficer', 0.2) ? null : { multi: yes(`multi:${id}`, 0.5), summary: 'Sum ' + id }),
        displayIniativeBonus: (s: Any) => pickBy(`ini:${s?.id}`, [14, 22])
    } : undefined;

    const touch = R.chance(0.35);
    const boundingBox = { left: R.pick([10, 300, 900]), top: R.pick([20, 400, 700]), width: 32, height: 32, right: 0, bottom: 0 };
    boundingBox.right = boundingBox.left + 32;
    boundingBox.bottom = boundingBox.top + 32;
    const avoidBox = R.pick([null, undefined, { left: 0, top: 0, right: 500, bottom: 600 }]);
    const structureBar = R.pick([undefined, undefined, true, 1]);

    const globals: Record<string, unknown> = {
        Ship: FakeShip,
        gamedata, shipManager, weaponManager, officers,
        nebula: R.chance(0.6) ? { isActive: () => yes('nebula', 0.5), showOffensiveBonus: (v: number) => Math.floor(v / 2) } : undefined,
        emStorm: R.chance(0.6) ? { isActive: () => yes('storm', 0.5), offensivePenalty: (s: Any) => pickBy(`stormOb:${s?.id}`, [0, 1, 3]) } : undefined,
        ew: { getDetectMEW: (s: Any) => pickBy(`mew:${s?.id}`, [0, 1, 2]) },
        damageManager: { getDamage: (s: Any, x: Any) => pickBy(`damage:${k(s, x)}`, [0, 1, 5, 50]) },
        battleDamage: { mineMaxHealth: (s: Any) => pickBy(`mineMax:${s?.id}`, [1, 2, 6]), mineHealth: (s: Any, i: Any) => pickBy(`mineHp:${s?.id}:${i}`, [0, 1, 4]) },
        innerWidth: 1280, innerHeight: 900, devicePixelRatio: 1,
        CSS: { supports: () => true },
        lastTouchActiveTime: touch ? NOW - 100 : undefined,
        getComputedStyle: () => ({ paddingTop: '8px', paddingBottom: '9px' }),
        uiEvents: { relay: tools.spy('uiEvents.relay') }
    };

    let props: Record<string, unknown>;
    let next: Record<string, unknown>;
    if (kind === 'info') {
        props = { ship, craft, hideHitChart: R.pick([undefined, true, false]), tightBottom: R.pick([undefined, true]), compactText: R.pick([undefined, true]) };
        next = { ...props, craft: flight ? R.pick(crafts) : undefined, compactText: !props.compactText };
    } else if (kind === 'shipTip') {
        // the ship itself; or (instanceof only) another ship object, whose own flight decides the unit name
        let tipSystem: Any = ship;
        if (!(ship instanceof FakeShip) && R.chance(0.3)) {
            tipSystem = new FakeShip();
            Object.assign(tipSystem, { id: ship.id, flight: R.chance(0.5), systems: ship.flight ? ship.systems : { 1: { displayName: 'Other craft' } } });
        }
        props = { ship, system: tipSystem, selectedShip, boundingBox, avoidBox, craft };
        next = { ...props, boundingBox: { ...boundingBox, top: 900 - boundingBox.top, left: 1280 - boundingBox.left, right: 1312 - boundingBox.left } };
    } else {
        props = { ship, system, selectedShip, boundingBox, avoidBox, structureBar, craft };
        const others = (flight ? crafts.flatMap((c) => (Array.isArray(c.systems) ? c.systems : Object.values(c.systems || {}))) : ship.systems) as Any[];
        next = { ...props, system: others.length ? R.pick(others) : system, structureBar: R.pick([undefined, true]) };
    }
    return { props, next, globals, ship, system };
}

// ── Running ─────────────────────────────────────────────────────────────────────────────────────

let current: { tools: WorldTools; styleHost: HTMLElement } | undefined;
/* Each run injects its styles into its own host, dropped when the next run starts: the harness re-reads every <style>
   at each snapshot, and the cards' prop combinations would otherwise pile up thousands of rules. */
function freshStyleHost(): HTMLElement {
    current?.styleHost.remove();
    const host = document.createElement('div');
    document.head.appendChild(host);
    return host;
}
function wrapped(Component: React.ComponentType<Any>) {
    return function Wrapped(props: Any) {
        const { __next, ...rest } = props;
        void __next;
        const host = current?.styleHost;
        const inner = React.createElement(Component, rest);
        return host ? React.createElement(StyleSheetManager, { target: host }, inner) : inner;
    };
}
const Legacy = { info: wrapped(LegacySystemInfo), ship: wrapped(LegacyShipInfo) };
const Ts = { info: wrapped(TsSystemInfo), ship: wrapped(TsShipInfo) };

const STEPS: Step[] = [
    { label: 'pointerdown outside', run: () => document.body.dispatchEvent(new Event('pointerdown', { bubbles: true })) }
];

function scenario(seed: number, kind: Kind) {
    return {
        label: `${kind} seed ${seed}`,
        setup: (tools: WorldTools) => {
            current = { tools, styleHost: freshStyleHost() };
            const world = buildWorld(seed, kind, tools);
            return { props: { ...world.props, __next: world.next }, globals: world.globals };
        },
        steps: STEPS,
        rerender: (_tools: WorldTools, first: { props: Record<string, unknown> }) => first.props.__next as Record<string, unknown>
    };
}

function runAll(kind: Kind, seeds: number): ComponentRun[] {
    const runs: ComponentRun[] = [];
    try {
        for (let seed = 1; seed <= seeds; seed++) {
            const pair = kind === 'info' ? [Legacy.ship, Ts.ship] : [Legacy.info, Ts.info];
            runs.push(expectSame(pair[0]!, pair[1]!, scenario(seed, kind)));
        }
    } finally {
        current?.styleHost.remove();
        current = undefined;
    }
    return runs;
}

/* The harness canonicalises a styled class into the rules it stands for; a styled component whose CSS is empty
   (ShipInfo's container with neither $tightBottom nor $compactText) has no rule, so its build-specific hash would stay.
   Such a bare generated name is replaced by a marker. */
function normalise(node: unknown): unknown {
    if (Array.isArray(node)) return node.map(normalise);
    if (!node || typeof node !== 'object') return node;
    const n = node as Any;
    const attrs = n.attrs?.class ? { ...n.attrs, class: n.attrs.class.map((c: string) => (c.includes('{') ? c : '<no rules>')) } : n.attrs;
    return { ...n, attrs, ...(n.children ? { children: n.children.map(normalise) } : {}) };
}

/** expectSameComponent, with the snapshots normalised (above). Returns the legacy run. */
function expectSame(legacy: React.ComponentType<Any>, ts: React.ComponentType<Any>, sc: ComponentScenario): ComponentRun {
    const expected = runComponent(legacy, sc);
    const actual = runComponent(ts, sc);
    expect(actual.errors, `${sc.label}: errors`).toEqual(expected.errors);
    expect(actual.calls, `${sc.label}: outgoing calls`).toEqual(expected.calls);
    expect(actual.snapshots.map((s) => s.label)).toEqual(expected.snapshots.map((s) => s.label));
    expected.snapshots.forEach((snapshot, i) => {
        expect(normalise(actual.snapshots[i]?.dom), `${sc.label}: DOM after ${snapshot.label}`).toEqual(normalise(snapshot.dom));
    });
    return expected;
}

const textsOf = (runs: ComponentRun[]) => runs.map((r) => r.snapshots.map((s) => snapshotText(s.dom)).join('|'));
const countOf = (texts: string[], needle: string | RegExp) =>
    texts.filter((t) => (typeof needle === 'string' ? t.includes(needle) : needle.test(t))).length;

// ── Tests ───────────────────────────────────────────────────────────────────────────────────────

describe('system/SystemInfo and system/ShipInfo', () => {
    it('export the same names', () => {
        expect(Object.keys(T).sort()).toEqual(Object.keys(L).sort());
        expect(Object.keys(TsShipModule).sort()).toEqual(Object.keys(LegacyShipModule).sort());
    });

    it('critLines and sensorDownObPenalty agree', () => {
        const R = createRandom(4242);
        const cases = Array.from({ length: 600 }, (_, i) => {
            const turn = R.pick([1, 2, 3, 5]);
            const criticals = criticalsOf(R, turn, true);
            return { i, turn, system: { criticals, critData: critDataOf(R, criticals) }, filter: R.pick([0, 1, 2]) };
        });
        const keeps = [undefined, (c: Any) => c.phpclass !== 'tmpinaccurate', (c: Any) => ['EMStormOffensive', 'tmpsensordown'].includes(c.phpclass)];
        let lines = 0;
        const run = (fn: Any) => (c: (typeof cases)[number]) => {
            let out: unknown;
            withGlobals({ gamedata: { turn: c.turn } }, () => { out = fn(c.system, keeps[c.filter]); });
            return out;
        };
        expectSameForAll('critLines', cases, run(L.critLines), (c) => {
            const out = run(T.critLines)(c) as Any[];
            lines += out.length;
            return out;
        });
        expect(lines).toBeGreaterThan(600);
        const sm = (sample: Any) => ({ criticals: { getSampleCraft: () => sample, hasCritical: (x: Any, cls: string) => (x.n ?? 0) + cls.length } });
        const samples = [null, undefined, { n: 0 }, { n: 2 }, 0];
        const runPenalty = (fn: Any) => (s: unknown) => {
            let out: unknown;
            withGlobals({ shipManager: sm(s) }, () => { out = fn({ id: 1 }); });
            return out;
        };
        expectSameForAll('sensorDownObPenalty', samples, runPenalty(L.sensorDownObPenalty), runPenalty(T.sensorDownObPenalty));
    });

    it('draws the same system cards (seeded)', () => {
        const runs = runAll('card', 360);
        const texts = textsOf(runs);
        const relays = runs.flatMap((r) => r.calls.filter((c) => c[1] === 'uiEvents.relay')).map((c) => JSON.stringify(c[2]));
        const guards: Record<string, number> = {
            structure: countOf(texts, 'Structure'),
            mineHidden: countOf(texts, 'No details known'),
            calledEnemyOrFriendly: countOf(texts, 'Called shot, approx. to hit'),
            cannotTarget: countOf(texts, 'Cannot Target'),
            notInArc: countOf(texts, 'Not in Arc'),
            notInRange: countOf(texts, 'Not in Range'),
            cannotCall: countOf(texts, 'Cannot Called Shot'),
            ownCalled: countOf(texts, 'Called shot target'),
            officers: countOf(texts, 'Officer 3'),
            arriving: countOf(texts, 'Arrives:'),
            crits: countOf(texts, /until end of turn/),
            paramSum: countOf(texts, /reduced by \d|drained by|EM storm:|Energy Draining Field/),
            critData: countOf(texts, 'Desc of '),
            flightOb: countOf(texts, /OB\d/),
            output: countOf(texts, /Output\d/),
            bomb: countOf(texts, 'Fighters available'),
            docked: countOf(texts, 'Shared by docked ships'),
            abduction: countOf(texts, 'Abduction target'),
            laserBoost: countOf(texts, 'Laser boost'),
            ionBoost: countOf(texts, 'Thrust boost'),
            modes: countOf(texts, 'Firing mode'),
            ammo: countOf(texts, 'Ammo'),
            uninterceptable: countOf(texts, 'Uninterceptable'),
            priority: countOf(texts, 'Resolution priority'),
            postName: countOf(texts, 'Post of '),
            relaySystem: relays.filter((r) => r.includes('SystemMouseOut')).length,
            relayStructure: relays.filter((r) => r.includes('StructureMouseOut')).length,
            errors: runs.filter((r) => r.errors.length > 0).length
        };
        // eslint-disable-next-line no-console
        if (process.env.SYSINFO_GUARDS) console.log('card guards', guards);
        for (const [name, n] of Object.entries(guards)) {
            if (name === 'errors') expect(n, name).toBeLessThan(20);
            else expect(n, name).toBeGreaterThan(name === 'mineHidden' ? 4 : 6);
        }
    }, 120_000);

    it('draws the same ship-level tooltips (seeded)', () => {
        const runs = runAll('shipTip', 220);
        const texts = textsOf(runs);
        const guards: Record<string, number> = {
            mine: countOf(texts, 'Mine - Mine'),
            fighterName: countOf(texts, /Starfury|Thunderbolt|Sentri|Other craft/),
            ob: countOf(texts, 'Offensive bonus'),
            hitChart: countOf(texts, 'HIT CHART:'),
            notes: countOf(texts, 'NOTES:'),
            errors: runs.filter((r) => r.errors.length > 0).length
        };
        // eslint-disable-next-line no-console
        if (process.env.SYSINFO_GUARDS) console.log('tip guards', guards);
        for (const [name, n] of Object.entries(guards)) {
            if (name === 'errors') expect(n, name).toBeLessThan(30);
            else expect(n, name).toBeGreaterThan(5);
        }
    }, 60_000);

    it('draws the same ShipInfo blocks (seeded)', () => {
        const runs = runAll('info', 260);
        const texts = textsOf(runs);
        const guards: Record<string, number> = {
            ob: countOf(texts, 'Offensive bonus'),
            shunted: countOf(texts, 'shunted'),
            turnDelay: countOf(texts, 'Turn Delay'),
            flightCrits: countOf(texts, 'CRITICALS (WHOLE FLIGHT)'),
            ownCrits: countOf(texts, 'CRITICALS (THIS FIGHTER)'),
            countX: countOf(texts, '×'),
            notes: countOf(texts, 'NOTES:'),
            hidden: countOf(texts, 'No details known'),
            hitChart: countOf(texts, 'HIT CHART:'),
            attached: countOf(texts, 'UNITS ATTACHED:'),
            enhancements: countOf(texts, 'ENHANCEMENTS:'),
            officers: countOf(texts, 'OFFICERS:'),
            dedup: countOf(texts, /Officer 3\d \(\d\)/),
            errors: runs.filter((r) => r.errors.length > 0).length
        };
        // eslint-disable-next-line no-console
        if (process.env.SYSINFO_GUARDS) console.log('info guards', guards);
        for (const [name, n] of Object.entries(guards)) {
            if (name === 'errors') expect(n, name).toBeLessThan(10);
            else expect(n, name).toBeGreaterThan(5);
        }
    }, 60_000);
});
