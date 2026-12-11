/**
 * React UI (Phase 4): shipWindow/ShipNotesPanel and shipWindow/ShipWindowEw, legacy .js vs .tsx.
 *
 * ShipNotesPanel (read-only): the datasheet rail (Flight Stats, Hangar Capacity through the real buildComplement of
 * each world, Notes with the metadata lines and the custom flag, Enhancements with the officers' line), plus the named
 * exports ManoeuvreStats (blueprint and live figures, framed and bare), EnhancementsPanel, officerSummaryLine and the
 * StatsIcon glyph. Each piece renders inside its own error boundary so one crash does not hide the others.
 *
 * ShipWindowEw: the EW panel of a ship or a flight (DEW, ELINT, CCEW, BDEW, Detect Mines/Stealth, Saved EW, the
 * per-target OEW/DIST/SOEW/SDEW rows) and what its target clicks, target hovers, BDEW/MDEW row hovers and its unmount
 * send out (uiEvents.relay), plus what reached a parent element.
 *
 * Every manager query is answered from a hash of (seed, query, ids), so answers do not depend on query order; only
 * actions (uiEvents.relay) and parent handlers are logged.
 */
import * as React from 'react';
import { StyleSheetManager } from 'styled-components';
import { afterAll, describe, expect, it, vi } from 'vitest';
import LegacyNotes, * as LegacyNotesModule from 'legacyReact/shipWindow/ShipNotesPanel';
import TsNotes, * as TsNotesModule from '../../source/public/client-ts/UI/reactJs/shipWindow/ShipNotesPanel';
import LegacyEw, * as LegacyEwModule from 'legacyReact/shipWindow/ShipWindowEw';
import TsEw, * as TsEwModule from '../../source/public/client-ts/UI/reactJs/shipWindow/ShipWindowEw';
import { createRandom } from './support/random';
import { runComponent, snapshotText, type ComponentRun, type ComponentScenario, type LogEntry, type Step, type WorldTools } from './support/reactHarness';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Random = ReturnType<typeof createRandom>;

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
    if (value && typeof value === 'object') {
        const v = value as Any;
        if ('nativeEvent' in v) return `<${v.type}>`;
        if (v.__ship) return `ship#${String(v.id)}`;
        return Object.fromEntries(Object.entries(v).map(([key, x]) => [key, idOf(x)]));
    }
    return value;
};

let current: { tools: WorldTools; styleHost: HTMLElement } | undefined;

/* Each run injects its styles into its own host, dropped when the next run starts (see reactSystemIcon). */
function freshStyleHost(): HTMLElement {
    current?.styleHost.remove();
    const host = document.createElement('div');
    document.head.appendChild(host);
    return host;
}

afterAll(() => {
    current?.styleHost.remove();
    current = undefined;
});

const PARENT_EVENTS = ['onClick', 'onMouseOver', 'onMouseOut'];
function inHost(inner: React.ReactElement): React.ReactElement {
    const host = current?.styleHost;
    return host ? React.createElement(StyleSheetManager, { target: host }, inner) : inner;
}

class Boundary extends React.Component<{ name: string; children?: React.ReactNode }, { error: string | null }> {
    override state = { error: null as string | null };
    static getDerivedStateFromError(error: Any) {
        return { error: `${error?.name}: ${String(error?.message)}` };
    }
    override render() {
        return this.state.error ? React.createElement('i', { 'data-crash': this.props.name }, this.state.error) : this.props.children;
    }
}

function expectSameRuns(seedLabel: string, expected: ComponentRun, actual: ComponentRun) {
    expect(actual.errors, `${seedLabel}: errors`).toEqual(expected.errors);
    expect(actual.calls, `${seedLabel}: outgoing calls`).toEqual(expected.calls);
    expect(actual.snapshots.length).toBe(expected.snapshots.length);
    expected.snapshots.forEach((snapshot, i) => {
        expect(actual.snapshots[i]?.dom, `${seedLabel}: DOM after ${snapshot.label}`).toEqual(snapshot.dom);
    });
}

// ══ ShipNotesPanel ══════════════════════════════════════════════════════════════════════════════

const NOTE_PIECES = ['Line one', '<b>Bold</b> text', 'a&nbsp;b', '   ', '', '<i>x</i>&nbsp;', '<span title="q">Tagged</span> end',
    'Agile ship', '&nbsp;&nbsp;', 'Some <em>very</em> long note about hangars and things', 'x<br', 'Plain'];
const BREAKS = ['<br>', '<br/>', '<br />', '<BR>', '<Br  />', '<br\t/>', '\n', '<br>'];
const FIGHTER_KEYS = ['normal', 'heavy', 'medium', 'light', 'superheavy', 'ultralight', 'shuttles', 'assault shuttles', 'breaching pods',
    'minesweeping shuttles', 'cargo shuttles', 'yacht', 'LCVs'];

function htmlText(random: Random): string | undefined | null {
    const kind = random.pick(['none', 'null', 'empty', 'text', 'text', 'text']);
    if (kind === 'none') return undefined;
    if (kind === 'null') return null;
    if (kind === 'empty') return '';
    const parts: string[] = [];
    for (let n = random.int(1, 4); n > 0; n--) {
        parts.push(random.pick(NOTE_PIECES));
        if (n > 1) parts.push(random.pick(BREAKS));
    }
    return parts.join('');
}

interface NotesFixture { props: Record<string, unknown>; globals: Record<string, unknown>; pieces: Record<string, boolean>; manoeuvre: Record<string, unknown> }

function notesFixture(seed: number): NotesFixture {
    const random = createRandom(seed);
    const yes = (key: string, p = 0.5) => hash01(`${seed}|${key}`) < p;
    const pickBy = <V>(key: string, items: readonly V[]): V => items[Math.floor(hash01(`${seed}|${key}`) * items.length)] as V;

    const flight = random.chance(0.25);
    const fighters: Record<string, number> = {};
    if (!flight && random.chance(0.65)) {
        if (random.chance(0.5)) fighters[random.pick(['light', 'medium', 'heavy'])] = random.pick([3, 6, 12]);
        for (let n = random.int(1, 4); n > 0; n--) fighters[random.pick(FIGHTER_KEYS)] = random.pick([1, 2, 3, 6, 12, 24]);
    }
    const ship: Any = {
        __ship: true,
        id: random.int(1, 9),
        name: 'Ship',
        flight,
        base: random.chance(0.15),
        submarine: random.chance(0.25),
        notes: htmlText(random),
        enhancementTooltip: htmlText(random),
        limited: random.pick([undefined, 0, '0', 10, '33', 33]),
        variantOf: random.pick([undefined, '', 'Omega Destroyer', 'Hyperion']),
        occurence: random.pick([undefined, '', 'rare', 'uncommon', 'unique']),
        isd: random.pick([undefined, 0, 2245, '2260']),
        unofficial: random.pick([undefined, false, true, 'S', '', 1]),
        fighters: random.pick([fighters, fighters, fighters, undefined]),
        forwardDefense: random.pick([11, 13, 15, 6, 7]),
        sideDefense: random.pick([13, 15, 17, 8]),
        turncost: random.pick([0.33, 0.5, 0.66, 1, 1.33, 0.25, 1.5]),
        turndelaycost: random.pick([0, 0.33, 0.5, 0.66, 1, 1.5, '0']),
        accelcost: random.pick([1, 2, 3, 4]),
        pivotcost: random.pick([1, 2, 4]),
        rollcost: random.pick([1, 2, 3]),
        iniativebonus: random.pick([0, 5, 12, 60, undefined]),
        iniativeadded: random.pick([0, 0, -10, 5, undefined]),
        offensivebonus: random.pick([3, 4, 6, 8]),
        freethrust: random.pick([6, 8, 10, 12]),
        movement: random.pick([[], [{}], [{}, {}], undefined])
    };

    const officers = random.chance(0.5) ? {
        displayStat: (s: Any, field: string) => (typeof s[field] === 'number' ? s[field] + pickBy(`stat:${field}`, [0, 0, 1, -1]) : s[field]),
        shuntOb: () => pickBy('shuntOb', [0, 1, 2]),
        shuntThrust: () => pickBy('shuntThrust', [0, 1, 3]),
        displayIniativeBonus: (s: Any) => (s.iniativebonus ?? 0) + pickBy('iniOfficer', [0, 1, 5]),
        summaryLine: () => pickBy('summary', [null, '', 'Officers (2)', undefined, 'Officers (1)'])
    } : undefined;

    // shipManager: needed by the rail (flight armour, buildComplement); absent only when the rail is not rendered.
    const managerKind = random.pick(['full', 'full', 'full', 'noMovement', 'noTurnCost', 'noSystems', 'absent']);
    const reserved = () => {
        const rows: Any[] = [];
        for (let n = pickBy('reservedN', [0, 1, 2, 3, 4]); n > 0; n--) {
            rows.push({
                category: pickBy(`rcat${n}`, ['light', 'medium', 'heavy', 'normal', 'light']),
                phpclass: pickBy(`rcls${n}`, ['Reska', 'Reska', 'Tishat', 'HK']),
                displayName: pickBy(`rname${n}`, ['Reska', 'Tishat', 'Hunter-Killer']),
                count: pickBy(`rcount${n}`, [1, 3, 6, 30]),
                isGroup: yes(`rgroup${n}`, 0.3)
            });
        }
        return rows;
    };
    const shipManager: Any = managerKind === 'absent' ? undefined : {
        systems: {
            getFlightArmour: (s: Any) => `${s.id}/${pickBy('armour', ['2/2/1', '3/3/2', '4/2/2'])}`,
            shipHasRestrictedHangar: () => yes('restricted', 0.75),
            getReservedFighterComposition: reserved,
            getDefaultShuttleComposition: () => pickBy('shuttles', [[], [], [{ count: 2, type: 'Shuttles' }], [{ count: 4, type: 'Minesweeping Shuttles' }, { count: 1, type: 'Lifeboat' }]]),
            getSystemByName: (_s: Any, name: string) => (yes(`cnc:${name}`, 0.8) ? { id: 1, name } : null)
        },
        criticals: yes('criticals', 0.8) ? { hasCritical: (_x: Any, crit: string) => pickBy(`crit:${crit}`, [0, 0, 1, 2]) } : undefined
    };
    if (shipManager && managerKind === 'noSystems') shipManager.systems = { ...shipManager.systems, getSystemByName: undefined };
    if (shipManager && managerKind === 'noSystems') delete shipManager.systems.getSystemByName;
    if (shipManager && managerKind === 'noSystems' && yes('nullSystems', 0.5)) shipManager.systems = null;
    if (shipManager && managerKind !== 'noMovement') {
        const movement: Any = {
            getSpeed: () => pickBy('speed', [0, 1, 3, 5, 7, 10]),
            getDockedLcvTurnSurcharge: () => pickBy('lcv', [0, 0, 1, 2]),
            getTurnDelayCost: (s: Any) => pickBy('delayRate', [s.turndelaycost, s.turndelaycost, 0.75, 1.33]),
            getTurnCost: (s: Any) => pickBy('turnRate', [s.turncost, s.turncost, 0.83, 1.83]),
            isGoingBackwards: () => yes('backwards', 0.5),
            applyCrewTurnDelay: (_s: Any, d: number) => Math.max(1, d + pickBy('crew', [0, 0, -1, 1])),
            getQuartermasterTurnDelay: (_s: Any, d: number) => Math.ceil(d * 1.1)
        };
        if (managerKind === 'noTurnCost') movement.getTurnCost = pickBy('turnCostKind', [undefined, 3]);
        if (yes('noQuartermaster', 0.4)) delete movement.getQuartermasterTurnDelay;
        shipManager.movement = movement;
    }

    const railOk = shipManager && shipManager.systems;
    const pieces = {
        rail: Boolean(railOk) && random.chance(0.85),
        manoeuvre: random.chance(0.8),
        enhancements: random.chance(0.5),
        summary: random.chance(0.5),
        icon: random.chance(0.2)
    };
    const props = {
        ship,
        full: random.chance(0.25),
        grid: random.chance(0.4),
        hideEnhancements: random.chance(0.3)
    };
    const manoeuvre = { ship, live: random.chance(0.6), bare: random.chance(0.4) };
    const globals: Record<string, unknown> = { shipManager, officers };
    return { props, globals, pieces, manoeuvre };
}

function notesView(M: Any) {
    return function NotesView(p: Any) {
        const { pieces, props, manoeuvre } = p;
        const parts: React.ReactElement[] = [];
        if (pieces.rail) parts.push(React.createElement(Boundary, { key: 'rail', name: 'rail' }, React.createElement(M.default, props)));
        if (pieces.manoeuvre) parts.push(React.createElement(Boundary, { key: 'man', name: 'man' }, React.createElement(M.ManoeuvreStats, manoeuvre)));
        if (pieces.enhancements) parts.push(React.createElement(Boundary, { key: 'enh', name: 'enh' }, React.createElement(M.EnhancementsPanel, { ship: props.ship })));
        if (pieces.summary) {
            const line = M.officerSummaryLine(p.summaryArg === 'ship' ? props.ship : p.summaryArg === 'null' ? null : undefined);
            parts.push(React.createElement('u', { key: 'sum' }, JSON.stringify(line === undefined ? '<undefined>' : line)));
        }
        if (pieces.icon) parts.push(React.createElement(M.StatsIcon, { key: 'icon' }, React.createElement('i'), React.createElement('i'), React.createElement('i')));
        return inHost(React.createElement('div', null, ...parts));
    };
}
const LegacyNotesView = notesView(LegacyNotesModule);
const TsNotesView = notesView(TsNotesModule);

function notesScenario(seed: number): ComponentScenario {
    return {
        label: `notes seed ${seed}`,
        setup: (tools) => {
            current = { tools, styleHost: freshStyleHost() };
            const f = notesFixture(seed);
            const summaryArg = createRandom(seed * 7 + 3).pick(['ship', 'ship', 'null', 'undefined']);
            return { props: { pieces: f.pieces, props: f.props, manoeuvre: f.manoeuvre, summaryArg }, globals: f.globals };
        }
    };
}

describe('ShipNotesPanel: rail, ManoeuvreStats, EnhancementsPanel, officerSummaryLine', () => {
    it('exports the same names', () => {
        expect(Object.keys(TsNotesModule).sort()).toEqual(Object.keys(LegacyNotesModule).sort());
        expect(TsNotes).toBeTypeOf('function');
        expect(LegacyNotes).toBeTypeOf('function');
    });

    it('matches legacy on 1,500 seeded ships, managers and officers', async () => {
        const seeds = Number(process.env.NOTES_SEEDS ?? 1500);
        const runs: ComponentRun[] = [];
        for (let seed = 1; seed <= seeds; seed++) {
            const s = notesScenario(seed);
            const expected = runComponent(LegacyNotesView, s);
            const actual = runComponent(TsNotesView, s);
            expectSameRuns(`notes seed ${seed}`, expected, actual);
            runs.push(expected);
        }
        const doms = runs.map((r) => JSON.stringify(r.snapshots[0]?.dom ?? null));
        const texts = runs.map((r) => snapshotText(r.snapshots[0]?.dom));
        const count = (xs: string[], s: string) => xs.filter((x) => x.includes(s)).length;
        const guards: Record<string, number> = {};
        for (const t of ['Flight Stats', 'Hangar Capacity', 'Notes', 'Enhancements', 'Semi-Custom', 'Limited: ', 'variant of', 'Rare variant',
            'In-Service (ISD)', 'Shuttles', 'Officers (2)', 'Ship Stats', 'Turn cost', 'Initiative',
            ' (0.', '"<undefined>"', 'null', 'Tagged end', 'a b']) guards[t] = count(texts, t);
        guards.reserved = texts.filter((t) => /\d (Reska|Tishat) (Light|Medium|Heavy) Fighters/.test(t)).length;
        guards.reservedGroup = texts.filter((t) => /\d (Reska|Tishat|Hunter-Killer)s/.test(t)).length;
        guards.customOnly = texts.filter((t) => /Custom/.test(t.replace(/Semi-Custom/g, ''))).length;
        guards.changed = count(doms, 'color:#cccc00;margin-right:5px');
        guards.crashes = count(doms, 'data-crash');
        if (process.env.NOTES_DEBUG) (await import('fs')).writeFileSync(process.env.NOTES_DEBUG, JSON.stringify({ guards, crashes: [...new Set(doms.flatMap((d) => d.match(/data-crash[^}]*}[^]]*/g) ?? []))].slice(0, 8) }));
        for (const [key, n] of Object.entries(guards)) {
            if (key === 'crashes') continue;
            expect(n, `guard ${key}`).toBeGreaterThan(15);
        }
        expect(guards.crashes, 'crashes').toBeLessThan(seeds / 10);
        expect(runs.filter((r) => r.errors.length > 0).length).toBeLessThan(seeds / 10);
        (globalThis as Any).__notesGuards = guards;
    });
});

// ══ ShipWindowEw ════════════════════════════════════════════════════════════════════════════════

const EW_TYPES = ['OEW', 'OEW', 'DIST', 'SOEW', 'SDEW', 'DEW', 'CCEW', 'BDEW'];

function ewFixture(seed: number, log: LogEntry[]) {
    const random = createRandom(seed);
    const yes = (key: string, p = 0.5) => hash01(`${seed}|${key}`) < p;
    const pickBy = <V>(key: string, items: readonly V[]): V => items[Math.floor(hash01(`${seed}|${key}`) * items.length)] as V;
    const act = (path: string) => (...args: Any[]) => { log.push(['call', path, ...args.map(idOf)]); };

    const turn = random.int(2, 6);
    const shipId = random.int(1, 5);
    const targets = [10, 11, 12, 13].map((id) => ({ __ship: true, id, name: `Target ${id}${id === 13 ? ' with a rather long wrapping name' : ''}` }));
    const ewEntries: Any[] = [];
    const seen = new Set<string>();
    for (let n = random.int(0, 7); n > 0; n--) {
        const e = { type: random.pick(EW_TYPES), turn: random.pick([turn, turn, turn, turn - 1, turn + 1]), targetid: random.pick(targets).id,
            amount: random.pick([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 2.5]) };
        const key = `${e.type}-${e.targetid}`;
        if (seen.has(key)) continue;
        seen.add(key);
        ewEntries.push(e);
    }
    const ship: Any = { __ship: true, id: shipId, name: 'Own', flight: random.chance(0.15), EW: ewEntries };
    const flightProp = ship.flight ? random.chance(0.8) : random.chance(0.05);

    const gamedata: Any = {
        turn,
        gamephase: random.pick([1, 1, '1', 2, 3, 4, -1]),
        isPlayerInGame: () => yes('inGame', 0.75),
        isMyorMyTeamShip: (s: Any) => yes(`myTeam:${s?.id}`, 0.55),
        isMyShip: (s: Any) => yes(`mine:${s?.id}`, 0.5),
        getShip: (id: Any) => targets.find((t) => t.id === id)
    };
    const ew: Any = {
        getFlightDEW: () => pickBy('flightDew', [0, 1, 2.555, 3]),
        getDefensiveEW: () => pickBy('dew', [0, 1, 4, 3.333, 7]),
        hasElintModules: () => yes('elint', 0.4),
        getElintModuleSplit: () => ({ freeM: pickBy('freeM', [0, 1, 2.5]), M: pickBy('M', [2, 3, 4.125]) }),
        getElintModules: () => pickBy('modules', [[], [{ elintLost: 1 }], [{ elintLost: 0 }, { elintLost: 2 }], [{}], [{ elintLost: undefined }, { elintLost: 1 }]]),
        getCCEW: () => pickBy('ccew', [0, 0, 1, 2, 4, 2.5]),
        getDistruptionEW: () => pickBy('disruption', [0, 0, 0, 1, 2, 0.5]),
        getBDEW: () => pickBy('bdew', [0, 0, 1, 2, 3, 4, 5, 7, 10]),
        getDetectSEW: () => pickBy('dsew', [0, 0, 1, 2.5]),
        getDetectMEW: () => pickBy('dmew', [0, 0, 1, 3.333]),
        getSavedEwAllowance: () => pickBy('saved', [0, 0, 1, 2, -1, 1.5]),
        isLateEwWindowOpen: () => yes('lateWindow', 0.35),
        isLateEwPhase: () => yes('latePhase', 0.5),
        getLateEwRemaining: () => pickBy('lateRemaining', [0, 1, 0.5])
    };
    const shipManager: Any = {
        hasSpecialAbility: (_s: Any, name: string) => yes(`ability:${name}`, 0.4),
        shouldBeHidden: (s: Any) => yes(`hidden:${s?.id}`, 0.3)
    };
    const globals: Record<string, unknown> = {
        gamedata,
        ew,
        shipManager,
        webglScene: random.chance(0.7) ? {} : undefined,
        uiEvents: { relay: act('uiEvents.relay') }
    };
    return { props: { ship, flight: flightProp }, globals };
}

function ewWrapped(Component: React.ComponentType<Any>): React.ComponentType<Any> {
    return function Parent(props: Any) {
        const handlers: Record<string, unknown> = {};
        for (const name of PARENT_EVENTS) handlers[name] = () => current?.tools.log.push(['parent', name]);
        return inHost(React.createElement('div', handlers, React.createElement(Component, props)));
    };
}
const LegacyEwWrapped = ewWrapped(LegacyEw);
const TsEwWrapped = ewWrapped(TsEw);

const panelOf = (c: HTMLElement) => c.firstElementChild?.firstElementChild as HTMLElement | null;
const targetSpans = (c: HTMLElement) => Array.from(panelOf(c)?.querySelectorAll<HTMLElement>(':scope > div > div > span:nth-child(2)') ?? []);
const rangeRows = (c: HTMLElement) => Array.from(panelOf(c)?.querySelectorAll<HTMLElement>(':scope > div') ?? [])
    .filter((row) => /^(BDEW|Detect Mines|Detect Stealth|DEW)$/.test(row.firstElementChild?.textContent ?? ''));

function dispatch(el: HTMLElement | undefined, type: string, related: Element | null) {
    if (!el) {
        current?.tools.log.push(['missing', type]);
        return;
    }
    const ok = el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, relatedTarget: related }));
    current?.tools.log.push(['dispatched', type, !ok]);
}
const nth = <T>(xs: T[], i: number): T | undefined => (xs.length ? xs[i % xs.length] : undefined);

function ewSteps(seed: number): Step[] {
    const random = createRandom(seed * 31 + 7);
    const steps: Step[] = [];
    const add = (label: string, run: (c: HTMLElement) => void) => steps.push({ label: `${steps.length} ${label}`, run });
    for (let n = random.int(0, 6); n > 0; n--) {
        const i = random.int(0, 5);
        const r = random.next();
        if (r < 0.25) add(`enter target ${i}`, (c) => dispatch(nth(targetSpans(c), i), 'mouseover', null));
        else if (r < 0.4) add(`leave target ${i}`, (c) => dispatch(nth(targetSpans(c), i), 'mouseout', document.body));
        else if (r < 0.6) add(`click target ${i}`, (c) => dispatch(nth(targetSpans(c), i), 'click', null));
        else if (r < 0.8) add(`enter row ${i}`, (c) => dispatch(nth(rangeRows(c), i), 'mouseover', null));
        else if (r < 0.92) add(`leave row ${i}`, (c) => dispatch(nth(rangeRows(c), i), 'mouseout', document.body));
        else add('click panel', (c) => dispatch(panelOf(c) ?? undefined, 'click', null));
    }
    return steps;
}

function ewScenario(seed: number): ComponentScenario {
    return {
        label: `ew seed ${seed}`,
        setup: (tools) => {
            current = { tools, styleHost: freshStyleHost() };
            return ewFixture(seed, tools.log);
        },
        steps: ewSteps(seed)
    };
}

describe('ShipWindowEw: rows, target and range hovers, clicks and unmount', () => {
    it('exports the same names', () => {
        expect(Object.keys(TsEwModule).sort()).toEqual(Object.keys(LegacyEwModule).sort());
    });

    it('matches legacy on 2,000 seeded ships, EW entries, manager answers and pointer sequences', async () => {
        const seeds = Number(process.env.EW_SEEDS ?? 2000);
        const runs: ComponentRun[] = [];
        for (let seed = 1; seed <= seeds; seed++) {
            const s = ewScenario(seed);
            const expected = runComponent(LegacyEwWrapped, s);
            const actual = runComponent(TsEwWrapped, s);
            expectSameRuns(`ew seed ${seed}`, expected, actual);
            runs.push(expected);
        }
        const doms = runs.map((r) => JSON.stringify(r.snapshots[0]?.dom ?? null));
        const texts = runs.map((r) => snapshotText(r.snapshots[0]?.dom));
        const count = (xs: string[], s: string) => xs.filter((x) => x.includes(s)).length;
        const guards: Record<string, number> = {};
        for (const t of ['ELINT Modules', '(lost ', 'CCEW', 'BDEW', 'Detect Mines', 'Detect Stealth', 'Saved EW', 'OEWTarget', 'DISTTarget',
            'SOEWTarget', 'SDEWTarget', ' / ']) guards[t] = count(texts, t);
        guards.hostileOew = count(doms, '#e49b9b');
        guards.greenOew = doms.filter((d) => /color:#acd7a8[^"]*"\]\},"children":\["OEW"/.test(d)).length;
        guards.flightPanels = count(doms, 'width:150px;box-sizing:border-box') - count(doms, 'grid-area:ew');
        guards.interactive = count(doms, 'cursor:pointer');
        const calls = runs.flatMap((r) => r.calls);
        const relays = calls.filter((e) => e[1] === 'uiEvents.relay');
        guards.scroll = relays.filter((e) => e[2] === 'ScrollToShip').length;
        guards.highlightOn = relays.filter((e) => e[2] === 'EwTargetHighlight' && (e[3] as Any)?.active === true).length;
        guards.highlightOff = relays.filter((e) => e[2] === 'EwTargetHighlight' && (e[3] as Any)?.active === false).length;
        guards.rangeOn = relays.filter((e) => e[2] === 'EwRangeHover' && (e[3] as Any)?.active === true).length;
        guards.rangeOnMdew = relays.filter((e) => e[2] === 'EwRangeHover' && (e[3] as Any)?.type === 'MDEW').length;
        guards.rangeOff = relays.filter((e) => e[2] === 'EwRangeHover' && (e[3] as Any)?.active === false).length;
        // unmount while active: the run's last log entries are the clean-up relays (no step follows them)
        guards.unmountHighlight = runs.filter((r) => { const l = r.calls[r.calls.length - 1]; return l?.[2] === 'EwTargetHighlight' && (l?.[3] as Any)?.active === false; }).length;
        guards.unmountRange = runs.filter((r) => { const l = r.calls[r.calls.length - 1]; return l?.[2] === 'EwRangeHover' && (l?.[3] as Any)?.active === false; }).length;
        guards.parentClick = calls.filter((e) => e[0] === 'parent' && e[1] === 'onClick').length;
        guards.clickStopped = runs.filter((r) => r.calls.some((e, i) => e[0] === 'dispatched' && e[1] === 'click' && r.calls[i - 1]?.[0] !== 'parent' && r.calls[i - 1]?.[2] !== 'ScrollToShip')).length;
        if (process.env.EW_DEBUG) (await import('fs')).writeFileSync(process.env.EW_DEBUG, JSON.stringify({ guards, errors: runs.flatMap((r) => r.errors).slice(0, 5) }));
        for (const [key, n] of Object.entries(guards)) expect(n, `guard ${key}`).toBeGreaterThan(15);
        expect(runs.filter((r) => r.errors.length > 0).length).toBeLessThan(seeds / 20);
        (globalThis as Any).__ewGuards = guards;
    });

    it('publishes the same window.EW_LABEL_COLORS on load', async () => {
        const read = async (path: string) => {
            delete (window as Any).EW_LABEL_COLORS;
            vi.resetModules();
            await import(path);
            return (window as Any).EW_LABEL_COLORS;
        };
        const legacy = await read('legacyReact/shipWindow/ShipWindowEw');
        const ts = await read('../../source/public/client-ts/UI/reactJs/shipWindow/ShipWindowEw');
        expect(Object.keys(legacy ?? {}).length).toBeGreaterThan(10);
        expect(ts).toEqual(legacy);
        expect(Object.keys(ts)).toEqual(Object.keys(legacy));
    });
});
