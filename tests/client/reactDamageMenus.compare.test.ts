/**
 * React UI (Phase 4): shipWindow/MineDamageMenu, shipWindow/FighterDamageMenu and shipWindow/HitChartPanel, legacy .js
 * vs .tsx.
 *
 * The two damage menus are the lobby's pre-battle damage editors for a bulk mine purchase (bulkBuy N, one row per mine)
 * and a flight (flightSize N, one row per fighter, plus the flight's one Critical Effects section). They run against the
 * REAL battleDamage of each world: the legacy world loads client/battleDamage.js in a vm sandbox, the TS world gets the
 * ported createBattleDamage via loadPortedFiles, and each is installed as the window's `battleDamage` while its run lasts.
 * Each world has its own seeded ship fixture (mine structure 0/1/2/many, bulkBuy missing/0/negative/string/N, flights of
 * flightSize 0/1/N/string/garbage, existing pre-battle entries with damage and criticals), and its own collaborators:
 * shipWindowManagerReact (present/absent), gamedata (absent, without refreshFleetRow, with a non-function one, with a
 * real one; lobby phase or not), ajaxInterface.getSystemCriticals (absent, answering at once, failing, never answering).
 *
 * Compared: the DOM after each step (styles included, so the menu's position for a boundingBox in each quadrant of
 * window.innerWidth/innerHeight), the calls that leave (update, refreshFleetRow, the catalogue fetch), clicks that reach a
 * parent element (the menu stops them), whether each wheel event had its default prevented, React's errors, and at the
 * end the ship (the whole preBattleDamage payload, key order included, and what applyToShip wrote) and battleDamage's
 * caches. Steps: -/+ clicks (disabled ones too), typing (digits, junk, empty, over max, huge), wheel up/down/zero on the
 * inputs, a wheel on an input whose row has gone (its native listener must be detached), propagate, clicks on the
 * header, a shrink/grow of the purchase or flight followed by a refresh, and a rerender with another boundingBox.
 *
 * CriticalEffectsSection (ported in React batch 10) is mocked at both its paths by a probe that
 * renders the props it gets (kind, reference, editable, rows, whether `ship` is the fixture's ship) and a button that
 * writes a seeded critical map through battleDamage.setFlightCriticals and then calls its onChange.
 *
 * HitChartPanel renders seeded hit charts through each world's own buildHitChart: every location set (side columns,
 * centre, base "Sections", six-sided extras, locations past the named ones), empty sections and charts, equal chances.
 */
import * as React from 'react';
import { StyleSheetManager } from 'styled-components';
import { describe, expect, it, vi } from 'vitest';
import LegacyMineDamageMenu from 'legacyReact/shipWindow/MineDamageMenu';
import TsMineDamageMenu from '../../source/public/client-ts/UI/reactJs/shipWindow/MineDamageMenu';
import LegacyFighterDamageMenu from 'legacyReact/shipWindow/FighterDamageMenu';
import TsFighterDamageMenu from '../../source/public/client-ts/UI/reactJs/shipWindow/FighterDamageMenu';
import LegacyHitChartPanel from 'legacyReact/shipWindow/HitChartPanel';
import TsHitChartPanel from '../../source/public/client-ts/UI/reactJs/shipWindow/HitChartPanel';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld } from './support/legacyWorld';
import { createRandom } from './support/random';
import {
    changeValue, click, find, runComponent, snapshotText,
    type ComponentRun, type ComponentScenario, type LogEntry, type Step, type WorldTools
} from './support/reactHarness';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Random = ReturnType<typeof createRandom>;
type WorldName = 'legacy' | 'ts';

// ── CriticalEffectsSection probe, at both paths (each world's FighterDamageMenu imports its own twin) ──
// vi.mock calls are hoisted above the imports, so the factory is hoisted with them.
const { critProbe } = vi.hoisted(() => ({
    critProbe: async (importOriginal: () => Promise<Any>) => {
        const actual = await importOriginal();
        const R = await import('react');
        function CritProbe(props: Any) {
            const g = globalThis as Any;
            return R.createElement('div', {
                'data-probe': 'crit',
                'data-props': Object.keys(props).sort().join(','),
                'data-kind': `${typeof props.kind}:${String(props.kind)}`,
                'data-reference': `${typeof props.reference}:${String(props.reference)}`,
                'data-editable': `${typeof props.editable}:${String(props.editable)}`,
                'data-ship': props.ship === g.__probeShip ? 'same' : 'other',
                'data-rows': JSON.stringify(props.rows)
            }, R.createElement('button', {
                'data-probe-change': '1',
                onClick: () => {
                    const next = g.__probeNext;
                    if (next) g.battleDamage.setFlightCriticals(props.ship, next.c, next.p);
                    props.onChange();
                }
            }, 'change'));
        }
        return { ...actual, default: CritProbe };
    }
}));
vi.mock('../../source/public/client/UI/reactJs/system/CriticalEffectsSection.js', critProbe);
vi.mock('../../source/public/client-ts/UI/reactJs/system/CriticalEffectsSection.tsx', critProbe);

// ── Order-sensitive plain copy (works on either realm) ──────────────────────────────────────────

function snap(v: unknown, depth = 0): unknown {
    if (depth > 9) return '…';
    if (v === undefined) return '<undef>';
    if (typeof v === 'number' && Number.isNaN(v)) return '<NaN>';
    if (v === null || typeof v !== 'object') return typeof v === 'function' ? `fn:${(v as Any).name}` : v;
    if (Array.isArray(v)) {
        const items: unknown[] = [];
        for (let i = 0; i < v.length; i++) items.push(i in v ? snap(v[i], depth + 1) : '<hole>');
        return items;
    }
    const keys = Object.keys(v);
    const out: Record<string, unknown> = {};
    if (keys.length > 1) out.__order = keys.join('|');
    for (const k of keys) out[k] = snap((v as Any)[k], depth + 1);
    return out;
}

// ── Worlds ──────────────────────────────────────────────────────────────────────────────────────

function makeBattleDamage(world: WorldName, sandboxGlobals: Record<string, unknown>): Any {
    if (world === 'legacy') return createLegacyWorld(['client/battleDamage.js'], sandboxGlobals).battleDamage;
    const target: Any = {};
    loadPortedFiles(['client/battleDamage.js'], target);
    return target.battleDamage;
}

interface Current {
    tools: WorldTools;
    styleHost: HTMLElement;
    ship: Any;
    bd: Any;
    stash: HTMLElement[];
    pending: Array<() => void>;
}
let current: Current | undefined;

/* Each run injects its styles into its own host, dropped when the run ends: $position differs per box and would
   otherwise pile up rules that the harness re-reads at every snapshot. */
function freshStyleHost(): HTMLElement {
    const host = document.createElement('div');
    document.head.appendChild(host);
    return host;
}

function wrapped(Component: React.ComponentType<Any>): React.ComponentType<Any> {
    return function Parent(props: Any) {
        const host = current?.styleHost;
        const inner = React.createElement(Component, props);
        return React.createElement('div', { 'data-parent': '1', onClick: () => current?.tools.log.push(['parent', 'click']) },
            host ? React.createElement(StyleSheetManager, { target: host }, inner) : inner);
    };
}

const LegacyMine = wrapped(LegacyMineDamageMenu);
const TsMine = wrapped(TsMineDamageMenu);
const LegacyFighter = wrapped(LegacyFighterDamageMenu);
const TsFighter = wrapped(TsFighterDamageMenu);

// ── Fixtures ────────────────────────────────────────────────────────────────────────────────────

type Kind = 'mine' | 'fighter';

interface Env {
    swm: boolean;
    gamedata: 'none' | 'noFn' | 'notFn' | 'fn';
    lobby: boolean;
    ajax: 'none' | 'sync' | 'fail' | 'never';
    inner: [number, number];
}

function envFor(R: Random): Env {
    return {
        swm: R.chance(0.7),
        gamedata: R.pick(['none', 'noFn', 'notFn', 'fn', 'fn', 'fn'] as const),
        lobby: R.chance(0.75),
        ajax: R.pick(['none', 'sync', 'sync', 'fail', 'never'] as const),
        inner: R.pick([[1024, 768], [1600, 900], [800, 600]] as Array<[number, number]>)
    };
}

function boxFor(R: Random, inner: [number, number]): Any {
    const [w, h] = inner;
    const top = R.pick([0, 40, h / 2 - 1, h / 2, h / 2 + 1, h - 60, h]);
    const left = R.pick([0, 25, w / 2 - 1, w / 2, w / 2 + 1, w - 70, w]);
    return { top, left, right: left + R.pick([0, 32, 45]), bottom: top + 32, height: R.pick([20, 32]), width: 32 };
}

function mineShip(R: Random): Any {
    const max = R.pick<Any>([1, 2, 2, 3, 3, 4, 6, 6, 6, 10, 10, 10, '6', 0, undefined]);
    const structure = { id: 5, name: 'structure', maxhealth: max, damage: [], criticals: [] };
    const other = { id: 1, name: R.pick(['ProximityMine', 'CaptorMine']), maxhealth: 2, damage: R.chance(0.3) ? [{ damageclass: 'PreGame', damage: 1 }] : [], criticals: [] };
    const layout = R.pick(['array', 'array', 'array', 'object', 'object', 'array', 'array', 'none']);
    const systems = layout === 'array' ? [other, structure] : layout === 'object' ? { 1: other, 5: structure } : [other];
    const ship: Any = {
        id: R.int(1, 40), name: 'Mine', phpclass: R.pick(['MineA', 'MineB']), userid: R.pick([0, 3, 3]),
        mine: R.chance(0.94), flight: false, bulkBuy: R.pick<Any>([undefined, 1, 2, 2, 3, 3, 3, 4, 4, 4, 6, '3', 0, -2, 'x']), systems
    };
    const roll = R.next();
    if (roll < 0.2) return ship;
    const mne: Any = R.chance(0.15) ? [] : {};
    for (const o of [1, 2, 3, 4, 6, 9]) if (R.chance(0.45)) mne[o] = { d: R.pick<Any>([0, 1, 2, '1', 3, 5, 9, 'x']) };
    ship.preBattleDamage = roll < 0.3 ? [] : { mne };
    if (R.chance(0.2)) ship.preBattleDamage.sys = { 5: { d: 1 } };
    return ship;
}

const CRITS = ['GunLost', 'OutputReduced1', 'DamageReductionReduced', 'ForcedOfflineOneTurn', 'ArmorReduced'];

function critMap(R: Random): Any {
    const c: Any = {};
    for (let n = R.int(1, 3); n > 0; n--) c[R.pick(CRITS)] = R.pick<Any>([1, 2, '3', 0]);
    return c;
}

function fighterShip(R: Random): Any {
    const max = R.pick<Any>([0, 1, 2, 3, 3, 6, 6, 6, 10, 10, 10, '8']);
    const sample = { id: 7, name: 'Fighter', maxhealth: max, systems: [{ id: 70, name: 'gun', damage: [], criticals: [] }], damage: [], criticals: [] };
    const second = { id: 8, name: 'Fighter', maxhealth: 99, systems: [], damage: [], criticals: [] };
    const layout = R.pick(['plain', 'plain', 'plain', 'hole', 'hole', 'plain', 'plain', 'empty']);
    const systems = layout === 'plain' ? [sample, second] : layout === 'hole' ? [null, sample, second] : [];
    const ship: Any = {
        id: R.int(1, 40), name: 'Flight', phpclass: R.pick(['Thunderbolt', 'Sentri']), userid: R.pick([0, 3, 3]),
        flight: true, flightSize: R.pick<Any>([undefined, 0, 1, 1, 2, 2, 3, 3, 3, 4, 4, 6, '4', 'x']), systems
    };
    if (R.chance(0.4)) ship.preBattleCritDesc = { GunLost: 'Gun destroyed', OutputReduced1: 'Output -1' };
    if (R.chance(0.3)) ship.preBattleCritTransient = { ForcedOfflineOneTurn: true, GunLost: R.chance(0.5) };
    if (R.chance(0.2)) return ship;
    const ftr: Any = {};
    for (const o of [1, 2, 3, 4, 6, 8]) {
        if (!R.chance(0.45)) continue;
        const e: Any = {};
        if (R.chance(0.8)) e.d = R.pick<Any>([0, 1, 2, '1', 3, 5, 9, 'x']);
        if (R.chance(0.4)) e.c = critMap(R);
        if (R.chance(0.2)) e.p = { DamageReductionReduced: R.pick([20, 40, 120]) };
        ftr[o] = e;
    }
    ship.preBattleDamage = { ftr };
    return ship;
}

// ── Steps ───────────────────────────────────────────────────────────────────────────────────────

const log = (...entry: unknown[]) => current?.tools.log.push(entry);

const TYPED = ['3', '0', '', 'abc', '12x', 'ab3', '1a2', '999', '-2', '1.5', '7', '2', '10', '11', '99999999999999999999']; // 20 digits: from 1e21 on legacy's parseInt reads the exponent form ("1e+22" -> 1), fixed in TS (fixes.reactWindow.test.ts)

function wheel(el: Element, deltaY: number) {
    const event = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true });
    el.dispatchEvent(event);
    log('wheel', deltaY, event.defaultPrevented);
}

function makeSteps(seed: number, kind: Kind): Step[] {
    const R = createRandom(seed * 31 + 7);
    const steps: Step[] = [];
    const row = () => R.pick([0, 0, 0, 1, 1, 1, 2, 2, 3, 5]);
    for (let n = R.int(6, 16); n > 0; n--) {
        const what = R.pick(['minus', 'minus', 'minus', 'plus', 'plus', 'type', 'type', 'type', 'wheel', 'wheel', 'wheel', 'propagate',
            'propagate', 'header', 'parent', 'resize', 'external', ...(kind === 'fighter' ? ['crit', 'crit'] : [])]);
        if (what === 'minus' || what === 'plus') {
            const i = row();
            const times = R.pick([1, 1, 2, 4, 12]);
            steps.push({ label: `${what} ${i} x${times}`, run: (c) => { for (let t = 0; t < times; t++) click(find(c, `[title="${what === 'minus' ? 'More damage' : 'Repair'}"]`, i)); } });
        } else if (what === 'type') {
            const i = row();
            const text = R.pick(TYPED);
            steps.push({ label: `type ${i} "${text}"`, run: (c) => changeValue(find(c, 'input', i) as HTMLInputElement, text) });
        } else if (what === 'wheel') {
            const i = row();
            const deltas = Array.from({ length: R.pick([1, 1, 3, 8]) }, () => R.pick([-100, -3, 0, 3, 100]));
            steps.push({ label: `wheel ${i} ${deltas.join(',')}`, run: (c) => { for (const d of deltas) wheel(find(c, 'input', i), d); } });
        } else if (what === 'propagate') {
            steps.push({ label: 'propagate', run: (c) => click(find(c, '[title^="Copy"]')) });
        } else if (what === 'header') {
            steps.push({ label: 'header', run: (c) => click(find(c, '[data-parent] > div > div')) });
        } else if (what === 'parent') {
            steps.push({ label: 'parent', run: (c) => click(find(c, '[data-parent]')) });
        } else if (what === 'resize') {
            // Change the size behind the menu's back, then let a click refresh it; afterwards wheel the stashed
            // inputs, whose rows may have gone (their listeners must be detached, so nothing happens).
            const size = R.pick<Any>([1, 2, 3, 5, '2', 0]);
            const deltaY = R.pick([-100, 100]);
            steps.push({
                label: `resize ${size}`,
                run: (c) => {
                    if (!current) return;
                    current.stash = Array.from(c.querySelectorAll('input'));
                    if (kind === 'mine') current.ship.bulkBuy = size; else current.ship.flightSize = size;
                    const plus = c.querySelector('[title="Repair"]');
                    if (plus) click(plus);
                }
            });
            // A separate step: React commits the refresh when the previous act() ends.
            steps.push({ label: 'wheel stashed', run: () => current?.stash.forEach((el) => wheel(el, deltaY)) });
        } else if (what === 'external') {
            // Answer a fetch that was still pending (applyToShip's onLoaded repaint), if any.
            steps.push({ label: 'deliver', run: () => { const p = current?.pending.shift(); if (p) p(); } });
        } else {
            const next = R.pick<Any>([{ c: { GunLost: 2 } }, { c: {} }, { c: { DamageReductionReduced: 1 }, p: { DamageReductionReduced: 60 } }, null, { c: critMap(R) }]);
            steps.push({ label: `crit ${JSON.stringify(next)}`, run: (c) => { (globalThis as Any).__probeNext = next; click(find(c, '[data-probe-change]')); } });
        }
    }
    return steps;
}

// ── One world's run ─────────────────────────────────────────────────────────────────────────────

interface Run extends ComponentRun { final: unknown; text: string[] }

function scenarioFor(world: WorldName, seed: number, kind: Kind): ComponentScenario {
    return {
        label: `${kind} seed ${seed}`,
        setup(tools) {
            const R = createRandom(seed);
            const env = envFor(R);
            const ship = kind === 'mine' ? mineShip(R) : fighterShip(R);
            const box = boxFor(R, env.inner);
            const pending: Array<() => void> = [];

            const shipWindowManagerReact = { update: () => tools.log.push(['shipWindowManagerReact.update']) };
            const gamedata: Any = env.gamedata === 'none' ? undefined : { gamephase: env.lobby ? -2 : 1 };
            if (env.gamedata === 'fn') gamedata.refreshFleetRow = (s: Any) => tools.log.push(['refreshFleetRow', s === ship]);
            if (env.gamedata === 'notFn') gamedata.refreshFleetRow = 'nope';
            const catalogue = () => ({ success: true, systems: {}, fighters: { 1: ['GunLost'] }, meta: { GunLost: { label: 'Gun gone', limit: 2 } }, all: ['GunLost'] });
            const ajaxInterface = env.ajax === 'none' ? undefined : {
                getSystemCriticals: (phpclass: Any, size: Any, cb: Any) => {
                    tools.log.push(['ajax.getSystemCriticals', phpclass, size]);
                    if (env.ajax === 'sync') cb(catalogue());
                    else if (env.ajax === 'fail') cb({ success: false });
                    else pending.push(() => cb(catalogue()));
                }
            };
            const globals: Record<string, unknown> = {
                shipWindowManagerReact: env.swm ? shipWindowManagerReact : undefined,
                gamedata, ajaxInterface,
                shipManager: { systems: { isDestroyed: () => false } },
                damageManager: { getDamage: () => 0 }
            };
            const bd = makeBattleDamage(world, globals);
            current = { tools, styleHost: freshStyleHost(), ship, bd, stash: [], pending };
            return {
                props: { ship, boundingBox: box },
                globals: { ...globals, battleDamage: bd, innerWidth: env.inner[0], innerHeight: env.inner[1], __probeShip: ship, __probeNext: undefined }
            };
        },
        steps: makeSteps(seed, kind),
        rerender(_tools, first) {
            const R = createRandom(seed * 17 + 3);
            const ship = first.props.ship as Any;
            if (R.chance(0.3)) {
                const size = R.pick<Any>([1, 2, 4]);
                if (kind === 'mine') ship.bulkBuy = size; else ship.flightSize = size;
            }
            return { ship, boundingBox: boxFor(R, R.pick([[1024, 768]] as Array<[number, number]>)) };
        }
    };
}

function runWorld(world: WorldName, seed: number, kind: Kind): Run {
    const Component = kind === 'mine' ? (world === 'legacy' ? LegacyMine : TsMine) : (world === 'legacy' ? LegacyFighter : TsFighter);
    try {
        const run = runComponent(Component, scenarioFor(world, seed, kind));
        const c = current!;
        const final = snap({ ship: c.ship, catalogues: c.bd.catalogues, requests: c.bd.catalogueRequests, index: c.bd.critMetaIndex });
        return { ...run, final, text: run.snapshots.map((s) => snapshotText(s.dom)) };
    } finally {
        current?.styleHost.remove();
        current = undefined;
    }
}

function compareSeed(seed: number, kind: Kind): Run {
    const expected = runWorld('legacy', seed, kind);
    const actual = runWorld('ts', seed, kind);
    const label = `${kind} seed ${seed}`;
    expect(actual.errors, `${label}: errors`).toEqual(expected.errors);
    expect(actual.calls, `${label}: outgoing`).toEqual(expected.calls);
    expect(actual.snapshots.map((s) => s.label)).toEqual(expected.snapshots.map((s) => s.label));
    expected.snapshots.forEach((s, i) => {
        expect(actual.snapshots[i]?.dom, `${label}: DOM after ${s.label}`).toEqual(s.dom);
    });
    expect(actual.final, `${label}: final state`).toEqual(expected.final);
    return expected;
}

const SEEDS = Number(process.env.DMG_N || 90);

function guardsFor(runs: Run[]) {
    const calls = runs.flatMap((r) => r.calls);
    const count = (pred: (e: LogEntry) => boolean) => calls.filter(pred).length;
    return {
        rendered: runs.filter((r) => r.text.some((t) => t.length > 0)).length,
        empty: runs.filter((r) => r.text[0] === '').length,
        propagated: runs.filter((r) => r.snapshots.some((s) => s.label === 'propagate') && r.text[0]!.includes('Apply')).length,
        update: count((e) => e[0] === 'shipWindowManagerReact.update'),
        refreshRow: count((e) => e[0] === 'refreshFleetRow'),
        ajax: count((e) => e[0] === 'ajax.getSystemCriticals'),
        parentClick: count((e) => e[0] === 'parent'),
        wheelPrevented: count((e) => e[0] === 'wheel' && e[2] === true),
        wheelIgnored: count((e) => e[0] === 'wheel' && e[2] === false),
        errors: runs.reduce((n, r) => n + r.errors.length, 0),
        steps: runs.reduce((n, r) => n + r.snapshots.length, 0),
        otherErrors: runs.flatMap((r) => r.errors).filter((e) => !e.includes('no element')).length
    };
}

describe('MineDamageMenu: legacy vs TS', () => {
    it(`matches on ${SEEDS} seeded bulk buys`, () => {
        const runs: Run[] = [];
        for (let seed = 1; seed <= SEEDS; seed++) runs.push(compareSeed(seed, 'mine'));
        const g = guardsFor(runs);
        expect(g.rendered).toBeGreaterThan(SEEDS * 0.6);
        expect(g.empty).toBeGreaterThan(SEEDS * 0.15);
        expect(g.propagated).toBeGreaterThan(SEEDS * 0.25);
        expect(g.update).toBeGreaterThan(SEEDS * 3);
        expect(g.refreshRow).toBeGreaterThan(SEEDS * 2);
        expect(g.ajax).toBeGreaterThan(SEEDS * 0.15);
        expect(g.parentClick).toBeGreaterThan(SEEDS * 0.2);
        expect(g.wheelPrevented).toBeGreaterThan(SEEDS * 1.5);
        expect(g.wheelIgnored).toBeGreaterThan(SEEDS * 0.3);
        expect(g.errors).toBeLessThan(g.steps * 0.4);
        expect(g.otherErrors).toBe(0);
    });
});

describe('FighterDamageMenu: legacy vs TS', () => {
    it(`matches on ${SEEDS} seeded flights`, () => {
        const runs: Run[] = [];
        for (let seed = 1; seed <= SEEDS; seed++) runs.push(compareSeed(1000 + seed, 'fighter'));
        const g = guardsFor(runs);
        const critChanges = runs.filter((r) => r.snapshots.some((s) => s.label.startsWith('crit {"c":{"G'))).length;
        expect(g.rendered).toBeGreaterThan(SEEDS * 0.6);
        expect(g.empty).toBeGreaterThan(SEEDS * 0.15);
        expect(g.propagated).toBeGreaterThan(SEEDS * 0.25);
        expect(g.update).toBeGreaterThan(SEEDS * 3);
        expect(g.refreshRow).toBeGreaterThan(SEEDS * 2);
        expect(g.ajax).toBeGreaterThan(SEEDS * 0.15);
        expect(g.parentClick).toBeGreaterThan(SEEDS * 0.2);
        expect(g.wheelPrevented).toBeGreaterThan(SEEDS * 1.5);
        expect(g.wheelIgnored).toBeGreaterThan(SEEDS * 0.3);
        expect(critChanges).toBeGreaterThan(3);
        expect(g.errors).toBeLessThan(g.steps * 0.4);
        expect(g.otherErrors).toBe(0);
    });
});

// ── HitChartPanel ───────────────────────────────────────────────────────────────────────────────

const SYSTEM_NAMES = ['Structure', 'Primary Structure', 'Reactor', 'Scanner', 'Engine', 'Hangar', 'Medium Laser', 'Thruster', 'C&C', 'Jump Engine'];

function hitSection(R: Random): Any {
    const section: Any = {};
    if (R.chance(0.1)) return section;
    let roll = 0;
    const equal = R.chance(0.35) ? R.pick([2, 4, 5]) : 0;
    while (roll < 20) {
        roll = Math.min(20, roll + (equal || R.pick([1, 2, 3, 4, 6])));
        const name = R.pick(SYSTEM_NAMES);
        section[roll] = R.chance(0.15) ? `Structure:${name}` : name;
    }
    return section;
}

function hitChartShip(seed: number): Any {
    const R = createRandom(seed);
    const flavour = R.pick(['plain', 'plain', 'six', 'six', 'base', 'smallBase']);
    const ship: Any = { id: R.int(1, 60), name: 'Ship' };
    if (flavour === 'six') ship.SixSidedShip = true;
    if (flavour === 'base' || flavour === 'smallBase') ship.base = true;
    if (flavour === 'smallBase') ship.smallBase = true;
    const roll = R.next();
    if (roll < 0.05) return ship;
    const chart: Any = R.chance(0.3) ? [] : {};
    if (roll >= 0.1) {
        for (const location of [0, 1, 2, 3, 4, 5, 7, 30, 31, 32, 41, 42]) if (R.chance(0.55)) chart[location] = hitSection(R);
    }
    ship.hitChart = chart;
    return ship;
}

function hitScenario(seed: number): ComponentScenario {
    return {
        label: `hit chart seed ${seed}`,
        setup: () => {
            current = { tools: undefined as Any, styleHost: freshStyleHost(), ship: undefined, bd: undefined, stash: [], pending: [] };
            return { props: { ship: hitChartShip(seed) } };
        },
        rerender: () => ({ ship: hitChartShip(seed + 5000) })
    };
}

function runHit(Component: React.ComponentType<Any>, seed: number): ComponentRun {
    try {
        return runComponent(Component, hitScenario(seed));
    } finally {
        current?.styleHost.remove();
        current = undefined;
    }
}

const LegacyHit = wrapped(LegacyHitChartPanel);
const TsHit = wrapped(TsHitChartPanel);

describe('HitChartPanel: legacy vs TS', () => {
    it('matches on seeded hit charts', () => {
        let tables = 0, empty = 0, ties = 0, sides = 0;
        for (let seed = 1; seed <= 150; seed++) {
            const expected = runHit(LegacyHit, seed);
            const actual = runHit(TsHit, seed);
            expect(actual.errors, `seed ${seed}: errors`).toEqual(expected.errors);
            expect(actual.snapshots, `seed ${seed}: DOM`).toEqual(expected.snapshots);
            for (const s of expected.snapshots) {
                const text = snapshotText(s.dom);
                if (text === '') empty++;
                tables += (text.match(/%/g) || []).length;
                if (/Port|Starboard/.test(text)) sides++;
                if (/(\d+)%.*?\1%/.test(text)) ties++;
            }
        }
        expect(tables).toBeGreaterThan(500);
        expect(empty).toBeGreaterThan(10);
        expect(ties).toBeGreaterThan(30);
        expect(sides).toBeGreaterThan(30);
    });
});
