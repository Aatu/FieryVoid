/**
 * React UI, second group (Phase 4): helpers/ (seven plain-function modules) and the shared styled
 * pieces of the system menus (system/menuControls, system/activationMenu), the .ts against recorded runs
 * (data/recorded/reactHelpers.*.json, recorded while still compared with the legacy .js, so they hold what legacy did).
 *
 * - The plain functions run on seeded inputs (expectRecordedForAll): placement boxes, hit charts,
 *   hangar complements against a seeded shipManager.systems stand-in, the Special texts of every PHP
 *   system file, the menu-target store and the wheel ref driven through call sequences.
 * - The styled pieces render through the component harness (support/reactHarness.ts) for every prop
 *   variant, recorded on the DOM with each class as its CSS rules.
 */
import fs from 'node:fs';
import path from 'node:path';
import * as React from 'react';
import { describe, expect, it } from 'vitest';
import * as TsBeside from '../../source/public/client-ts/UI/reactJs/helpers/besideWindow';
import TsBuildComplement from '../../source/public/client-ts/UI/reactJs/helpers/buildComplement';
import TsBuildHitChart from '../../source/public/client-ts/UI/reactJs/helpers/buildHitChart';
import * as TsMenuTarget from '../../source/public/client-ts/UI/reactJs/helpers/menuTarget';
import TsNonPassiveWheel from '../../source/public/client-ts/UI/reactJs/helpers/nonPassiveWheel';
import * as TsPlace from '../../source/public/client-ts/UI/reactJs/helpers/placeTooltip';
import * as TsRules from '../../source/public/client-ts/UI/reactJs/helpers/rulesText';
import * as TsMenuControls from '../../source/public/client-ts/UI/reactJs/system/menuControls';
import * as TsActivation from '../../source/public/client-ts/UI/reactJs/system/activationMenu';
import { generate } from './support/compare';
import { expectRecorded, expectRecordedForAll } from './support/recorded';
import { createRandom } from './support/random';
import { toPlain } from './support/plain';
import { runComponent, withGlobals, type ComponentScenario } from './support/reactHarness';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Random = ReturnType<typeof createRandom>;
const T = { beside: TsBeside as Any, place: TsPlace as Any, rules: TsRules as Any, target: TsMenuTarget as Any, menu: TsMenuControls as Any, act: TsActivation as Any };

function exportKeys(module: Any): string[] {
    return Object.keys(module).sort();
}

/** A TS component run as recorded: errors, outgoing calls and the DOM after each step (what the legacy comparison compared). */
function tsRun(ts: React.ComponentType<Any>, scenario: ComponentScenario): Any {
    const run = runComponent(ts, scenario);
    return { errors: run.errors, calls: run.calls, snapshots: run.snapshots.map((s) => ({ label: s.label, dom: s.dom })) };
}

// ── Boxes ─────────────────────────────────────────────────────────────────────────────────────

const VIEW_SIZES = [{ width: 1600, height: 900 }, { width: 400, height: 800 }, { width: 1024, height: 768 }, { width: 616, height: 500 }];

/** A box inside (or a little past) the view, with sides on round numbers often enough to hit ties. */
function box(R: Random, view: { width: number; height: number }, minW = 10, maxW = 900): Any {
    const round = R.chance(0.5);
    const w = round ? R.pick([minW, 100, 300, 316, 500, maxW]) : R.float(minW, maxW);
    const h = round ? R.pick([20, 100, 300, 450, 600]) : R.float(10, view.height);
    const left = round ? R.pick([0, 8, 300, view.width / 2 - w / 2, view.width - w, view.width - w - 308]) : R.float(-50, view.width);
    const top = round ? R.pick([0, 8, view.height / 2, view.height / 2 - 1, view.height - h]) : R.float(-20, view.height);
    return { left, top, right: left + w, bottom: top + h, width: w, height: h };
}

describe('helpers/besideWindow and placeTooltip', () => {
    it('constants and exports', async () => {
        await expectRecorded({ beside: exportKeys(T.beside), place: exportKeys(T.place), constants: [T.beside.MENU_WIDTH, T.beside.EDGE_MARGIN, T.place.EDGE] }, 'reactHelpers.boxConstants');
    });

    it('besideWindow places the menu', async () => {
        const R = createRandom(2021);
        const inputs = generate(1500, (i) => {
            const view = R.pick(VIEW_SIZES);
            const icon = i % 97 === 0 ? R.pick([null, undefined]) : box(R, view, 10, 40);
            const win = i % 89 === 0 ? R.pick([null, undefined]) : box(R, view);
            // exact ties: the same room both sides, and exactly MENU_WIDTH of room
            if (win && i % 7 === 0) { const w = win.right - win.left; win.left = (view.width - w) / 2; win.right = win.left + w; }
            if (win && i % 11 === 0) { win.right = view.width - 8 - 300; }
            if (icon && i % 13 === 0) { icon.top = view.height / 2; }
            return [icon, win, view.width, view.height] as const;
        });
        const results = inputs.map((args) => T.beside.default(...args));
        expect(results.filter((r) => r === null).length).toBeGreaterThan(50);
        for (const side of ['left', 'right', 'top', 'bottom']) {
            expect(results.filter((r) => r && side in r).length, side).toBeGreaterThan(50);
        }
        await expectRecordedForAll('reactHelpers.besideWindow', inputs, (args) => T.beside.default(...args));
    });

    it('placeTooltip places the card', async () => {
        const R = createRandom(2022);
        const inputs = generate(1500, (i) => {
            const view = R.pick(VIEW_SIZES);
            const icon = box(R, view, 10, 40);
            const win = i % 5 === 0 ? R.pick([null, undefined]) : box(R, view);
            const size = { width: R.pick([200, 300, 420, R.float(100, 700)]), height: R.pick([120, 300, R.float(50, 900)]) };
            if (i % 9 === 0) icon.left = view.width / 2;
            // a window spanning the screen, centred vertically: only above/below are left, with rooms within EDGE of each other
            if (win && i % 6 === 0) { const h = R.float(100, view.height - 200); win.left = R.int(0, 20); win.right = view.width - R.int(0, 20); win.top = (view.height - h) / 2 + R.float(-6, 6); win.bottom = win.top + h; }
            // a sub-pixel icon: the card can cover less than 1px of it
            if (i % 10 === 3) { const s = R.float(0.2, 1.5); icon.right = icon.left + s; icon.bottom = icon.top + s; }
            return [icon, win, size, view] as const;
        });
        const results = inputs.map((args) => T.place.default(...args));
        // the cases spread over the four places and the clamps
        expect(new Set(results.map((r: Any) => r.left)).size).toBeGreaterThan(300);
        expect(results.filter((r: Any) => r.left === 8 || r.top === 8).length).toBeGreaterThan(50);
        await expectRecordedForAll('reactHelpers.placeTooltip', inputs, (args) => T.place.default(...args));
    });

    it('placeTooltip opens the card on the icon\'s right unless there is no room there (TS only)', () => {
        const view = { width: 1600, height: 900 };
        const win = { left: 100, top: 100, right: 1500, bottom: 800 };
        const size = { width: 300, height: 250 };
        const at = (left: number) => ({ left, right: left + 30, top: 150, bottom: 180 });
        // the window's right half (legacy opened leftward here) and left half alike: on the right
        expect(T.place.default(at(1200), win, size, view)).toEqual({ left: 1234, top: 150 });
        expect(T.place.default(at(400), win, size, view)).toEqual({ left: 434, top: 150 });
        // exactly room on the right (right edge at view - EDGE); the screen edge may eat the GAP; then one px onto the icon: on the left
        expect(T.place.default(at(1258), win, size, view)).toEqual({ left: 1292, top: 150 });
        expect(T.place.default(at(1262), win, size, view)).toEqual({ left: 1292, top: 150 });
        expect(T.place.default(at(1263), win, size, view)).toEqual({ left: 959, top: 150 });
        // no window: the same
        expect(T.place.default(at(1200), null, size, view)).toEqual({ left: 1234, top: 150 });
    });

    it('placeTooltip top-aligns the card with the icon unless that runs off the screen (TS only)', () => {
        const view = { width: 1600, height: 900 };
        const win = { left: 100, top: 100, right: 700, bottom: 800 };
        const size = { width: 300, height: 250 };
        const at = (top: number) => ({ left: 200, right: 230, top, bottom: top + 30 });
        // upper half and lower half of the window alike: top on the icon's top
        expect(T.place.default(at(150), win, size, view)).toEqual({ left: 234, top: 150 });
        expect(T.place.default(at(600), win, size, view)).toEqual({ left: 234, top: 600 });
        // no room below (600 + 250 > 900 - 8 is false at 600; at 700 it is true): bottom on the icon's bottom
        expect(T.place.default(at(700), win, size, view)).toEqual({ left: 234, top: 730 - 250 });
        // exactly fits
        expect(T.place.default(at(642), win, size, view)).toEqual({ left: 234, top: 642 });
        expect(T.place.default(at(643), win, size, view)).toEqual({ left: 234, top: 673 - 250 });
    });
});

// ── Hit chart ─────────────────────────────────────────────────────────────────────────────────

const SYSTEM_NAMES = ['Structure', 'Primary:Structure', 'Front:Thruster', 'Reactor', 'C&C', 'Heavy Laser', 'Port:Engine', ':odd', 'Scanner', 'Hangar'];

function hitChartShip(R: Random, i: number): Any {
    if (i % 41 === 0) return R.pick([{}, { hitChart: null }, { hitChart: 0 }]);
    const ship: Any = {};
    const kind = R.pick(['ship', 'ship', 'base', 'smallBase', 'six', 'six']);
    if (kind === 'base' || kind === 'smallBase') ship.base = true;
    if (kind === 'smallBase') ship.smallBase = true;
    if (kind === 'six') ship.SixSidedShip = true;
    const locations = kind === 'six' ? [0, 1, 2, 3, 4, 31, 32, 41, 42, 5, 40] : [0, 1, 2, 3, 4, 5];
    const chart: Any = R.chance(0.15) ? [] : {};
    for (const loc of locations) {
        if (R.chance(0.25)) continue; // holes
        const section: Any = {};
        let roll = 0;
        const n = R.int(0, 6);
        for (let k = 0; k < n; k++) {
            roll = Math.min(20, roll + R.int(1, 8));
            section[roll] = R.pick(SYSTEM_NAMES);
        }
        chart[loc] = section;
    }
    ship.hitChart = chart;
    return ship;
}

describe('helpers/buildHitChart', () => {
    it('builds the chart for seeded ships, bases and six-sided ships', async () => {
        const R = createRandom(2023);
        const ships = generate(600, (i) => hitChartShip(R, i));
        const charts = ships.map((s) => TsBuildHitChart(s));
        expect(charts.filter((c: Any[]) => c.some((s) => s.location >= 31)).length).toBeGreaterThan(30);
        expect(charts.filter((c: Any[]) => c.some((s) => s.name === 'Sections')).length).toBeGreaterThan(30);
        expect(charts.filter((c: Any[]) => c.some((s) => s.entries.some((e: Any) => e.name === 'Structure' && e.chance > 0))).length).toBeGreaterThan(100);
        await expectRecordedForAll('reactHelpers.buildHitChart', ships, (s) => TsBuildHitChart(s), 20);
        // a ship without hitChart at all, and a missing ship
        await expectRecordedForAll('reactHelpers.buildHitChart.edge', [undefined, null], (s) => TsBuildHitChart(s as Any));
    });
});

// ── Complement ────────────────────────────────────────────────────────────────────────────────

const CATEGORIES = ['normal', 'superheavy', 'heavy', 'medium', 'light', 'ultralight', 'shuttles', 'minesweeping shuttles', 'cargo shuttles',
    'lifeboats', 'medical shuttles', 'presidential shuttle', 'yacht', 'assault shuttles', 'breaching pods', 'LCVs'];
const FIGHTERS = [['Reska', 'Reska'], ['Frazi', 'Frazi'], ['HunterKiller', 'Hunter-Killer'], ['Sentri', 'Sentri']];

/** A seeded ship and the answers its world's shipManager.systems gives (fresh objects per world). */
function complementCase(R: Random, i: number): Any {
    if (i % 53 === 0) return { ship: R.pick([null, undefined, { flight: true, fighters: { light: 6 } }]) };
    const fighters: Any = R.chance(0.1) ? [] : {};
    for (const cat of CATEGORIES) if (R.chance(0.3)) fighters[cat] = R.int(0, 24);
    const restricted = R.chance(0.6);
    const reserved = restricted ? generate(R.int(0, 5), () => {
        const [phpclass, displayName] = R.pick(FIGHTERS) as string[];
        return { category: R.pick(['heavy', 'medium', 'light', 'light', 'ultralight', 'normal']), phpclass, displayName, count: R.int(-1, 12), isGroup: R.chance(0.3), extra: 'x' };
    }) : [];
    const shuttles = generate(R.int(0, 3), () => ({ count: R.int(1, 6), type: R.pick(['Shuttles', 'Minesweeping Shuttles']) }));
    return { ship: { fighters: R.chance(0.05) ? undefined : fighters }, restricted, reserved, shuttles };
}

function runComplement(build: (ship: Any) => unknown, c: Any): unknown {
    const copy = structuredClone(c);
    const calls: unknown[] = [];
    const systems = {
        shipHasRestrictedHangar: (ship: Any) => { calls.push(['shipHasRestrictedHangar', ship === copy.ship]); return copy.restricted; },
        getReservedFighterComposition: (ship: Any) => { calls.push(['getReservedFighterComposition', ship === copy.ship]); return copy.reserved; },
        getDefaultShuttleComposition: (ship: Any) => { calls.push(['getDefaultShuttleComposition', ship === copy.ship]); return copy.shuttles; },
    };
    let rows: unknown;
    withGlobals({ shipManager: { systems } }, () => { rows = build(copy.ship); });
    // the rows, and the answers left untouched (the helper must not mutate shared system data)
    return { rows, calls, after: toPlain(copy) };
}

describe('helpers/buildComplement', () => {
    it('lists the complement rows for seeded hangars and reserved bays', async () => {
        const R = createRandom(2024);
        const cases = generate(800, (i) => complementCase(R, i));
        const results = cases.map((c) => runComplement(TsBuildComplement, c) as Any);
        const rows = results.flatMap((r) => r.rows as string[]);
        for (const pattern of [/ Reska Light Fighters$/, /Hunter-Killers$/, /^\d+ Fighters$/, /^\d+ Light Fighters$/, /Shuttles$/, /Breaching Pods$/, /^\d+ LCVs$/]) {
            expect(rows.filter((r) => pattern.test(r)).length, String(pattern)).toBeGreaterThan(5);
        }
        expect(rows.filter((r) => /^(\d+) Reska/.test(r) && Number(/^(\d+)/.exec(r)?.[1]) > 12).length, 'merged bays').toBeGreaterThan(0);
        await expectRecordedForAll('reactHelpers.buildComplement', cases, (c) => runComplement(TsBuildComplement, c), 30);
    });
});

// ── Menu target ───────────────────────────────────────────────────────────────────────────────

describe('helpers/menuTarget', () => {
    it('stores, matches and repaints through a seeded call sequence', async () => {
        const R = createRandom(2025);
        const ships = [{ id: 1 }, { id: 1 }, { id: 2 }];
        const systems = [{ id: 5 }, { id: 5 }, { id: 6 }, { id: '5' }];
        const pickShip = () => R.chance(0.1) ? R.pick([null, undefined]) : R.pick(ships);
        const pickSystem = () => R.chance(0.1) ? R.pick([null, undefined, 0]) : R.pick(systems);
        const steps = generate(800, (i) => ({ op: i === 0 ? 'set' : R.pick(['set', 'is', 'is']), ship: i === 0 ? null : pickShip(), system: i === 0 ? null : pickSystem(), repainter: R.int(0, 2) }));
        const run = (module: Any) => {
            const updates: number[] = [];
            const manager = [undefined, null, { update: () => updates.push(1) }];
            return steps.map((step) => {
                let result: unknown;
                const before = updates.length;
                withGlobals({ shipWindowManagerReact: manager[step.repainter] }, () => {
                    result = step.op === 'set' ? module.setMenuTarget(step.ship, step.system) : module.isMenuTarget(step.ship, step.system);
                });
                return [step.op, result, updates.length - before];
            });
        };
        const results = run(T.target);
        expect(results.filter(([op, r]) => op === 'is' && r === true).length).toBeGreaterThan(30);
        expect(results.filter(([op, , u]) => op === 'set' && u === 1).length).toBeGreaterThan(30);
        await expectRecorded(results, 'reactHelpers.menuTarget');
    });
});

// ── Wheel ref ─────────────────────────────────────────────────────────────────────────────────

describe('helpers/nonPassiveWheel', () => {
    it('attaches, swaps and detaches, and cancels the scroll', async () => {
        const R = createRandom(2026);
        const actions = generate(300, () => R.pick(['bind0', 'bind1', 'bind0', 'null', 'wheel0', 'wheel1', 'wheel0', 'wheel1']));
        const run = (make: Any) => {
            const nodes = [document.createElement('input'), document.createElement('div')];
            nodes.forEach((n) => document.body.appendChild(n));
            const handled: number[] = [];
            const ref = make((e: WheelEvent) => handled.push(e.deltaY));
            const out = actions.map((action, i) => {
                if (action === 'null') { ref(null); return action; }
                const node = nodes[Number(action.slice(-1))] as HTMLElement;
                if (action.startsWith('bind')) { ref(node); return action; }
                const event = new WheelEvent('wheel', { deltaY: i % 2 ? -i : i, cancelable: true });
                const count = handled.length;
                node.dispatchEvent(event);
                return [action, event.defaultPrevented, handled.length - count];
            });
            nodes.forEach((n) => n.remove());
            return { out, handled };
        };
        const results = run(TsNonPassiveWheel);
        expect(results.out.filter((o) => Array.isArray(o) && o[1] === true && o[2] === 1).length).toBeGreaterThan(30);
        expect(results.out.filter((o) => Array.isArray(o) && o[1] === false && o[2] === 0).length).toBeGreaterThan(30);
        await expectRecorded(results, 'reactHelpers.nonPassiveWheel');
    });
});

// ── Rules text ────────────────────────────────────────────────────────────────────────────────

/** Every string literal the PHP system files append to data["Special"] (PHP escapes \t \n \" undone). */
function specialPieces(): string[] {
    const pieces: string[] = [];
    const walk = (dir: string) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) walk(full);
            else if (entry.name.endsWith('.php')) {
                const text = fs.readFileSync(full, 'utf8');
                for (const m of text.matchAll(/data\["Special"\]\s*\.?=\s*(["'])((?:[^\\]|\\.)*?)\1/g)) {
                    const raw = m[2] as string;
                    pieces.push(m[1] === '"' ? raw.replace(/\\t/g, '\t').replace(/\\n/g, '\n').replace(/\\(["\\$])/g, '$1') : raw.replace(/\\'/g, "'"));
                }
            }
        }
    };
    walk(path.resolve(__dirname, '../../source/server/model'));
    return pieces;
}

const SYNTHETIC = ['<br>', '<BR/>', '<br />', ' - Mode A: 1d10', '\tsub: tabbed', '– en dash: item', 'Heading:', 'WARNING: hot', 'NOTE careful', 'SHOULD NOT fire twice',
    'MOSTLY CAPITAL LETTERS HERE ok', '<b>Bold</b> lead', 'stray </b> half', '<b>open only', 'Six Word Term Is Way Too: long', 'Term: x'.padEnd(60, 'y'),
    '<i>literal</i>', '', '   ', 'ABCDEFGHI jkl ok', 'Xy ABCDEFGHIJ abcde', ' - k: ' + 'v'.repeat(44), ' - j: ' + 'w'.repeat(43), '<b></b>x', 'a<b></b>', 'Energy Web: -20 to hit', ' - a: 1', ' - b: 2', ' - c: ' + 'z'.repeat(50)];

describe('helpers/rulesText', () => {
    it('exports and constants', async () => {
        await expectRecorded({ keys: exportKeys(T.rules), BRIEF_LINES: T.rules.BRIEF_LINES, FULL_RULES_SYSTEMS: [...T.rules.FULL_RULES_SYSTEMS] }, 'reactHelpers.rulesConstants');
    });

    it('parses, shortens, tables and bolds the PHP Special texts', async () => {
        const pieces = specialPieces();
        expect(pieces.length).toBeGreaterThan(1000);
        const R = createRandom(2027);
        const texts: unknown[] = [...pieces, null, undefined, 0, 42, '', ...generate(1500, () => generate(R.int(1, 9), () => R.chance(0.3) ? R.pick(SYNTHETIC) : R.pick(pieces)).join(R.pick(['<br>', '', '<br/>'])))];
        const systems = [null, undefined, { name: 'ammoMagazine' }, { name: 'laser' }, {}];
        const all = (rules: Any) => (text: unknown) => {
            const items = rules.parseRulesText(text);
            return {
                items,
                brief: systems.map((s) => rules.briefCount(items, s)),
                blocks: rules.rulesBlocks(items),
                bold: items.map((item: Any) => rules.boldSegments(item.line)),
                raw: rules.boldSegments(text),
                shows: systems.map((s) => rules.showsAllRules(s)),
            };
        };
        const results = texts.map(all(T.rules));
        const kinds = results.flatMap((r: Any) => r.items.map((x: Any) => x.kind));
        for (const kind of ['item', 'sub', 'head', 'warn']) expect(kinds.filter((k) => k === kind).length, kind).toBeGreaterThan(50);
        expect(results.filter((r: Any) => r.blocks.some((b: Any) => b.type === 'table')).length).toBeGreaterThan(30);
        expect(results.filter((r: Any) => r.brief[1] < r.items.length && r.brief[2] === r.items.length).length).toBeGreaterThan(30);
        expect(results.filter((r: Any) => r.bold.some((s: Any[]) => s.some((x) => x.bold))).length).toBeGreaterThan(10);
        await expectRecordedForAll('reactHelpers.rulesText', texts, all(T.rules), 20);
    });
});

// ── Styled pieces ─────────────────────────────────────────────────────────────────────────────

/** A named export of a module rendered with props; `ink` names a SECTION_INK entry of THAT module. */
const exportOf = (module: Any, name: string) => ({ ink, ...props }: Any) =>
    React.createElement(module[name], ink ? { ...props, $ink: module.SECTION_INK[ink] } : props);

describe('system/menuControls and activationMenu', () => {
    it('tokens and exports', async () => {
        await expectRecorded({ menu: exportKeys(T.menu), act: exportKeys(T.act), MENU_CHROME: toPlain(T.menu.MENU_CHROME), SECTION_INK: toPlain(T.menu.SECTION_INK) }, 'reactHelpers.menuTokens');
    });

    const INKS = [undefined, 'enh', 'damage', 'crit', 'officer'];
    const BOOLS = [undefined, true, false];
    const menuCases: Array<[string, Any[]]> = [
        ['MenuRow', BOOLS.map(($gold) => ({ $gold }))],
        ['MenuRowLabel', [{}]],
        ['MenuLabelText', [{ title: 'Advanced Defensive Targeting' }]],
        ['MenuHint', BOOLS.map(($gold) => ({ $gold }))],
        ['ActionButton', INKS.flatMap((ink) => BOOLS.map((disabled) => ({ ink, disabled })))],
        ['ValueInput', INKS.flatMap((ink) => BOOLS.flatMap(($destroyed) => [false, true].map((disabled) => ({ ink, $destroyed, disabled, value: '3', readOnly: true }))))],
        ['MenuHeader', BOOLS.map(($sticky) => ({ $sticky }))],
        ['SectionBody', INKS.map((ink) => ({ ink }))],
        ['EnhSectionHeader', [{}]],
        ['OfficerSectionHeader', [{}]],
        ['DamageSectionHeader', [{}]],
        ['CritSectionHeader', [{}]],
        ['SectionDivider', BOOLS.map(($chrome) => ({ $chrome }))],
    ];
    for (const [name, variants] of menuCases) {
        it(`menuControls ${name} renders in every variant`, async () => {
            const children = name === 'ValueInput' ? undefined : 'x';
            const scenario = (props: Any): ComponentScenario => ({ label: `${name} ${JSON.stringify(props)}`, setup: () => ({ props: { ...props, children } }) });
            for (const props of variants) expect(JSON.stringify(tsRun(exportOf(T.menu, name), scenario(props)).snapshots[0]?.dom).length).toBeGreaterThan(40);
            await expectRecordedForAll(`reactHelpers.menuControls.${name}`, variants, (props) => tsRun(exportOf(T.menu, name), scenario(props)), 6);
        });
    }

    it('section bars stacked in a body (the :first-child rule)', async () => {
        const stack = (module: Any) => () => React.createElement(module.SectionBody, { $ink: module.SECTION_INK.crit },
            React.createElement(module.CritSectionHeader, { key: 1 }, 'Critical Effects'),
            React.createElement(module.DamageSectionHeader, { key: 2 }, 'Damage'),
            React.createElement(module.SectionDivider, { key: 3, $chrome: true }),
            React.createElement(module.MenuRow, { key: 4, $gold: true }, React.createElement(module.ActionButton, { $ink: module.SECTION_INK.enh }, '+')));
        await expectRecorded(tsRun(stack(T.menu), { label: 'stack', setup: () => ({ props: {} }) }), 'reactHelpers.menuControls.stack');
    });

    const actCases: Array<[string, Any[]]> = [
        ['Container', [{}]], ['Header', [{}]], ['Row', [{}]], ['Label', [{}]], ['Controls', [{}]], ['Note', [{ children: ['why ', React.createElement('b', { key: 1 }, 'this')] }]],
        ['ActionButton', BOOLS.flatMap((disabled) => BOOLS.flatMap(($active) => [undefined, 'activate', 'deactivate'].map(($variant) => ({ disabled, $active, $variant }))))],
    ];
    for (const [name, variants] of actCases) {
        it(`activationMenu ${name} renders in every variant`, async () => {
            const scenario = (props: Any): ComponentScenario => ({ label: `${name} ${JSON.stringify(props)}`, setup: () => ({ props: { children: 'x', ...props } }) });
            for (const props of variants) expect(JSON.stringify(tsRun(exportOf(T.act, name), scenario(props)).snapshots[0]?.dom).length).toBeGreaterThan(40);
            await expectRecordedForAll(`reactHelpers.activationMenu.${name}`, variants, (props) => tsRun(exportOf(T.act, name), scenario(props)), 6);
        });
    }
});
