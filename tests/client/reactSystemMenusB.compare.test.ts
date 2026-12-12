/**
 * React UI, system menus B (Phase 4): HyachSpecialistsList, HyachComputerList, AdaptiveArmorList,
 * ProximityMineSettingsList and MineSettingsList (.tsx) against recorded runs (data/recorded/reactSystemMenusB.*.json, recorded while still compared
 * with the legacy .js, so they hold what legacy did), through the component harness (support/reactHarness.ts).
 *
 * The systems are the REAL classes (the ported model core + baseSystems.js + aoe.js, loaded once):
 * HyachSpecialists, HyachComputer, AdaptiveArmorController, ProximityMine, CaptorMine and MineControllerDEW.
 * Each run builds its own ships from the seed; the class methods and the menus read the run's gamedata /
 * shipManager / officers / webglScene from the jsdom window.
 *
 * Recorded: the rendered DOM after every step, the calls that leave the menu (the systems' do* actions and
 * setCurrWeaponId - logged from the prototypes, so propagation across gamedata.ships shows -, webglScene.customEvent,
 * console.warn safety breaks), the state of every ship and system after every step, and the errors React reports.
 * Render-time questions (canIncrease..., setCurr*Type to ask them) are not outcomes; where they leave the cursor is (state).
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as React from 'react';
import TsSpecialists from '../../source/public/client-ts/UI/reactJs/system/HyachSpecialistsList';
import TsComputer from '../../source/public/client-ts/UI/reactJs/system/HyachComputerList';
import TsArmor from '../../source/public/client-ts/UI/reactJs/system/AdaptiveArmorList';
import TsProximity from '../../source/public/client-ts/UI/reactJs/system/ProximityMineSettingsList';
import TsMines from '../../source/public/client-ts/UI/reactJs/system/MineSettingsList';
import { MODEL_FILES, digest } from './support/classFiles';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createRandom } from './support/random';
import { expectRecordedForAll } from './support/recorded';
import {
    click, runComponent, snapshotText,
    type ComponentRun, type ComponentScenario, type Step, type WorldTools
} from './support/reactHarness';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;

const SEEDS = 40;
const ME = 1;

// ── The class world (the ported classes: the systems are the model, not what is tested) ──

let W: Any;

/** The world being run: the prototypes' loggers, the webglScene stub and the steps reach it through this. */
interface Ctx { tools: WorldTools; ships: Any[] }
let current: Ctx | undefined;
const ctx = (): Ctx => {
    if (!current) throw new Error('no world');
    return current;
};

/** A system as `ship/system` (fighters' systems carry the flight as their ship). */
const tagOf = (sys: Any): string => (sys && typeof sys === 'object' ? `${sys.ship?.id}/${sys.id}` : String(sys));

/** The actions a menu takes on a system: logged from the prototypes, with the system they ran on. */
const LOGGED: Record<string, string[]> = {
    HyachSpecialists: ['doSelect', 'doUnselect', 'doUse', 'doDecrease'],
    HyachComputer: ['doIncrease', 'doDecrease'],
    AdaptiveArmorController: ['doIncrease', 'doDecrease'],
    ProximityMine: ['doSet', 'doUnset'],
    CaptorMine: ['doIncrease', 'doDecrease'],
    MineControllerDEW: ['doIncrease', 'doDecrease', 'setCurrWeaponId']
};

beforeAll(() => {
    W = window; // the ported classes look each other up on window (instanceof, base classes), as on the page
    loadPortedFiles([...MODEL_FILES, 'client/model/system/baseSystems.js', 'client/model/weapon/aoe.js', 'client/model/weapon/antimatter.js'], W);
    for (const [cls, methods] of Object.entries(LOGGED)) {
        const proto = W[cls].prototype;
        for (const m of methods) {
            const original = proto[m];
            proto[m] = function (this: Any, ...args: Any[]) {
                current?.tools.log.push(['call', `${tagOf(this)}.${m}`, ...args]);
                return original.apply(this, args);
            };
        }
    }
});

beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation((...args: Any[]) => { current?.tools.log.push(['console.warn', String(args[0]), tagOf(args[1])]); });
});
afterEach(() => {
    vi.restoreAllMocks();
    current = undefined;
});

// ── State ──────────────────────────────────────────────────────────────────────────────────────

/** Every own field but the back-reference. The current-class cursor stays in: HyachComputerList puts it back after asking. */
const CURSOR = new Set(['ship']);

function sysState(sys: Any): unknown {
    if (!sys || typeof sys !== 'object') return sys ?? null;
    const own: Record<string, unknown> = {};
    for (const k of Object.keys(sys)) {
        if (CURSOR.has(k) || typeof sys[k] === 'function') continue;
        own[k] = k === 'systems' ? systemsState(sys.systems) : digest(sys[k], 1);
    }
    return { cls: sys.constructor?.name, own };
}

function systemsState(systems: Any): unknown {
    if (!systems) return systems ?? null;
    if (Array.isArray(systems)) return systems.map(sysState);
    return Object.fromEntries(Object.keys(systems).map((k) => [k, sysState(systems[k])]));
}

function shipState(ship: Any): unknown {
    const fields: Record<string, unknown> = {};
    for (const k of Object.keys(ship)) if (k !== 'systems') fields[k] = digest(ship[k], 1);
    return { fields, systems: systemsState(ship.systems) };
}

const pushState = (label: string) => ctx().tools.log.push(['state', label, ctx().ships.map(shipState)]);
const stateStep = (label: string): Step => ({ label, run: () => pushState(label) });
/** A step that records every ship's state after it (before React re-renders: the next step's state has that). */
const withState = (label: string, run: (c: HTMLElement) => void): Step => ({ label, run: (c) => { run(c); pushState(label); } });

// ── Globals ────────────────────────────────────────────────────────────────────────────────────

interface GlobalsSpec {
    turn: Any; phase: number; officers?: Any; dead?: Set<number>; deadSystems?: Set<string>; friendlyFire?: number;
}

/** This world's globals, in the class sandbox and (returned) on the window for the menu. */
function install(c: Ctx, o: GlobalsSpec): Record<string, unknown> {
    const dead = o.dead ?? new Set<number>();
    const deadSystems = o.deadSystems ?? new Set<string>();
    const findByName = (ship: Any, name: string) => {
        const systems = ship?.systems ?? [];
        for (const k of Object.keys(systems)) if (systems[k] && systems[k].name === name) return systems[k];
        return null;
    };
    const gamedata: Any = {
        turn: o.turn, gamephase: o.phase, ships: c.ships,
        rules: o.friendlyFire === undefined ? undefined : { friendlyFire: o.friendlyFire },
        isMyShip: (ship: Any) => ship?.userid === ME,
        isMyOrTeamOneShip: (ship: Any) => ship?.userid === ME,
        isEnemy: (a: Any, b: Any) => a?.team !== b?.team
    };
    const shipManager = {
        isDestroyed: (ship: Any) => dead.has(ship?.id),
        getTurnPlaced: (ship: Any) => ship?.turnPlaced,
        getTurnDeployed: (ship: Any) => ship?.turnDeployed,
        systems: {
            isDestroyed: (_ship: Any, sys: Any) => deadSystems.has(tagOf(sys)),
            getSystemByName: findByName
        }
    };
    const webglScene = {
        customEvent: (name: unknown, payload: Any) => c.tools.log.push(['call', 'webglScene.customEvent', name, payload?.ship?.id, tagOf(payload?.system)])
    };
    const globals = { gamedata, shipManager, webglScene, officers: o.officers };
    Object.assign(W, globals);
    return globals;
}

// ── Fixture helpers ────────────────────────────────────────────────────────────────────────────

function subset<T>(R: Rand, items: readonly T[], min = 0, max = items.length): T[] {
    const a = [...items];
    for (let i = a.length - 1; i > 0; i--) { const j = R.int(0, i); [a[i], a[j]] = [a[j]!, a[i]!]; }
    return a.slice(0, R.int(min, max));
}

function makeSystem(cls: string, ship: Any, json: Record<string, unknown>): Any {
    const j: Record<string, unknown> = { maxhealth: 10, data: {}, ...json };
    for (const k of Object.keys(j)) if (j[k] === undefined) delete j[k];
    return new W[cls](j, ship);
}

/** A fighter flight: fighters (some holes), each with systems (some holes). */
function makeFlight(R: Rand, id: number, fields: Record<string, unknown>, craftSystem: (flight: Any, sysId: number) => Any): Any {
    const flight: Any = { id, name: 'Flight ' + id, flight: true, ...fields, systems: [] };
    const n = R.int(1, 4);
    for (let f = 0; f < n; f++) {
        if (R.chance(0.15)) { flight.systems.push(null); continue; }
        const fighter: Any = { id: 100 + f, name: 'fighter', systems: [] };
        if (R.chance(0.25)) fighter.systems.push(null);
        if (R.chance(0.2)) fighter.systems.push(makeSystem('ShipSystem', flight, { id: 200 + f * 10, name: 'armour', displayName: 'Armour' }));
        if (R.chance(0.85)) fighter.systems.push(craftSystem(flight, 300 + f * 10));
        if (R.chance(0.25)) fighter.systems.push(craftSystem(flight, 301 + f * 10)); // a second one: only the first counts
        flight.systems.push(fighter);
    }
    return flight;
}

const rows = (c: HTMLElement): HTMLElement[] =>
    Array.from(c.querySelectorAll('img'))
        .filter((img) => img.parentElement && img === img.parentElement.firstElementChild && img.parentElement.children.length === 3)
        .map((img) => img.parentElement as HTMLElement);

/** A click on button `button` of row `row` (both taken modulo what is there; nothing to click: no-op). */
const rowClick = (row: number, button: number): ((c: HTMLElement) => void) => (c) => {
    const all = rows(c);
    if (!all.length) return;
    const controls = all[row % all.length]!.children[2] as HTMLElement;
    const target = controls.children[button];
    if (target) click(target);
};

/** A TS run, taken for the current test's recording (error texts without the TS port's `window.`, as the legacy
 *  comparison compared them: legacy said bare `X`). */
function runRecorded(ts: React.ComponentType<Any>, scenario: ComponentScenario): ComponentRun {
    const actual = runComponent(ts, scenario);
    taken.push({
        errors: actual.errors.map((e) => e.replace(/\bwindow\./g, '')), calls: actual.calls,
        snapshots: actual.snapshots.map((s) => ({ label: s.label, dom: s.dom }))
    });
    return actual;
}

// ── Recordings ──────────────────────────────────────────────────────────────────────────────────

type RecordedRun = { errors: string[]; calls: unknown[]; snapshots: Array<{ label: string; dom: unknown }> };

/** The TS runs of the current test (errors, outgoing calls, DOM after each step: what the legacy comparison compared),
 *  recorded once it ends as `reactSystemMenusB.<describe>` (the describe's later tests get `.2`, `.3`... by position). */
const taken: RecordedRun[] = [];
afterEach(async (ctx) => {
    const runs = taken.splice(0);
    if (!runs.length) return;
    const suite = ctx.task.suite!;
    const index = suite.tasks.indexOf(ctx.task);
    const base = `reactSystemMenusB.${suite.name.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '')}`;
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

/** Guard counters from a run. */
function tally(run: ComponentRun, counts: Record<string, number>, mainTag: string) {
    const add = (k: string, n = 1) => { counts[k] = (counts[k] ?? 0) + n; };
    for (const entry of run.calls) {
        if (entry[0] === 'call' && entry[1] === 'webglScene.customEvent') add('customEvent');
        else if (entry[0] === 'call') {
            const [who, action] = String(entry[1]).split('.');
            add(who === mainTag ? `main.${action}` : `other.${action}`);
        } else if (entry[0] === 'console.warn') add('warn');
    }
    add('errors', run.errors.length);
    const text = run.snapshots.map((s) => snapshotText(s.dom)).join('|');
    add('rendered', text ? 1 : 0);
    const dom = JSON.stringify(run.snapshots.map((s) => s.dom));
    add('disabledAttrs', (dom.match(/"disabled":""/g) ?? []).length);
    return text;
}

const outgoing = (entry: unknown[]) => entry[0] !== 'note';

// ── HyachSpecialistsList ───────────────────────────────────────────────────────────────────────

const SPEC = ['Computer', 'Defence', 'Engine', 'Maneuvering', 'Power', 'Repair', 'Sensor', 'Targeting', 'Thruster', 'Weapon'];

function specialistsSetup(seed: number) {
    return (tools: WorldTools) => {
        const R = createRandom(seed);
        const c: Ctx = { tools, ships: [] };
        current = c;
        const turn = R.int(1, 4);
        const placed = R.pick(['same', 'same', 'same', 'earlier', 'string']);
        const phase = R.pick([-1, -1, -1, -1, 1, 1, 2, 3]);
        const ship: Any = {
            id: 1, name: 'Hyach', userid: ME, team: 1, turnPlaced: placed === 'same' ? turn : placed === 'string' ? String(turn) : turn - 1,
            forwardDefense: 14, sideDefense: 16, turncost: R.pick([0.5, 0.66, 1]), turndelaycost: R.pick([0.5, 0.66, 1, 1.5]),
            toHitBonus: 0, shipSizeClass: R.int(1, 3), systems: []
        };
        c.ships.push(ship);
        const allKeys = R.chance(0.05) ? [] : subset(R, SPEC, 1);
        const availKeys = R.chance(0.08) ? [] : subset(R, allKeys.length ? allKeys : SPEC, 0, 6);
        const availableSpec = Object.fromEntries(availKeys.map((k) => [k, R.pick([0, 1, 1])]));
        const json: Record<string, unknown> = {
            id: 7, name: 'hyachSpecialists', displayName: 'Specialists',
            allSpec: R.chance(0.05) ? undefined : Object.fromEntries(allKeys.map((k) => [k, 1])),
            availableSpec,
            currSelectedSpec: Object.fromEntries(availKeys.filter((k) => availableSpec[k] && R.chance(0.85)).map((k) => [k, 'selected'])),
            currAllocatedSpec: Object.fromEntries(availKeys.filter(() => R.chance(0.25)).map((k) => [k, 'allocated'])),
            specAllocatedCount: Object.fromEntries(availKeys.filter(() => R.chance(0.25)).map((k) => [k, 1])),
            allocatedSpec: R.chance(0.3) ? Object.fromEntries(availKeys.filter(() => R.chance(0.3)).map((k) => [k, 1])) : undefined,
            specTotal: R.int(1, 4), specTotal_used: R.chance(0.2) ? undefined : R.int(0, 2), specPertype: 1, specCurrClass: ''
        };
        ship.systems.push(makeSystem('HyachComputer', ship, { id: 1, name: 'hyachComputer', displayName: 'Computer', output: 3, BFCPpertype: 2, BFCPtotal_used: 1, allocatedBFCP: { Fighter: 1, MCV: 0 }, currClass: '' }));
        ship.systems.push(makeSystem('Engine', ship, { id: 2, name: 'engine', output: R.int(4, 12), boostEfficiency: R.int(1, 3) }));
        ship.systems.push(makeSystem('Reactor', ship, { id: 3, name: 'reactor', output: 0 }));
        ship.systems.push(makeSystem('Scanner', ship, { id: 4, name: 'scanner', output: 6 }));
        ship.systems.push(makeSystem('Thruster', ship, { id: 5, name: 'thruster', output: 3 }));
        ship.systems.push(makeSystem('Weapon', ship, { id: 6, name: 'laser', minDamage: R.int(0, 8), maxDamage: 12, intercept: R.int(0, 2) }));
        const system = makeSystem('HyachSpecialists', ship, json);
        ship.systems.push(system);
        const reuse = subset(R, SPEC, 0, 3);
        const officers = R.chance(0.5) ? {
            SOFTWARE_BFCP: 1,
            specialistReuseList: () => reuse.slice(),
            specialistReusable: (_s: Any, _sys: Any, type: string) => reuse.includes(type),
            holdsFiringBFCP: () => false,
            turnCostLevelDown: (x: number) => x / 2
        } : undefined;
        return { props: { ship, system }, globals: install(c, { turn, phase, officers }) };
    };
}

describe('HyachSpecialistsList', () => {
    it('Deployment picks and in-game use/cancel: same DOM, actions, ship and system state', () => {
        const counts: Record<string, number> = {};
        const texts = { deploy: 0, inGame: 0, repeat: 0, empty: 0, nullRender: 0 };
        for (let seed = 0; seed < SEEDS; seed++) {
            const S = createRandom(seed + 50_000);
            const steps: Step[] = [stateStep('render')];
            for (let i = 0; i < 9; i++) {
                const row = S.int(0, 9);
                const button = S.int(0, 1);
                steps.push(withState(`click ${row}/${button}`, rowClick(row, button)));
            }
            const run = runRecorded(TsSpecialists, { label: `specialists ${seed}`, setup: specialistsSetup(5100 + seed), steps, outgoing });
            const text = tally(run, counts, '1/7');
            if (text.includes('Specialists Selected')) texts.deploy++;
            if (text.includes('Specialists Used')) texts.inGame++;
            if (text.includes('(repeat)')) texts.repeat++;
            if (text.includes('No Specialists Available')) texts.empty++;
            if (!text.replace(/\|/g, "")) texts.nullRender++;
        }
        report('specialists', { counts, texts });
        expect(texts.deploy).toBeGreaterThanOrEqual(8);
        expect(texts.inGame).toBeGreaterThanOrEqual(8);
        expect(texts.repeat).toBeGreaterThanOrEqual(2);
        expect(texts.empty).toBeGreaterThanOrEqual(1);
        for (const k of ['main.doSelect', 'main.doUnselect', 'main.doUse', 'main.doDecrease']) expect(counts[k] ?? 0, k).toBeGreaterThanOrEqual(3);
        expect(counts.customEvent ?? 0).toBeGreaterThanOrEqual(20);
        expect(counts.disabledAttrs ?? 0).toBeGreaterThanOrEqual(50);
    });
});

// ── HyachComputerList ──────────────────────────────────────────────────────────────────────────

const FC_TYPES = ['Fighter', 'MCV', 'Capital'];

function computerJson(R: Rand, id: number, keys = R.chance(0.08) ? [] : R.chance(0.2) ? ['Fighter', 'Capital'] : FC_TYPES): Record<string, unknown> {
    const pertype = R.pick([1, 2, 2, 3]);
    const alloc = Object.fromEntries(keys.map((k) => [k, R.int(0, pertype)]));
    const used = Object.values(alloc).reduce((a, b) => a + b, 0);
    return {
        id, name: 'hyachComputer', displayName: R.chance(0.08) ? 'Computer Core' : 'Computer', allocatedBFCP: alloc, BFCPpertype: pertype,
        BFCPtotal_used: used, output: used + R.int(-1, 3), currClass: '', ioBFCP: R.chance(0.3) ? Object.fromEntries(keys.map((k) => [k, R.int(0, 1)])) : undefined
    };
}

function computerSetup(seed: number) {
    return (tools: WorldTools) => {
        const R = createRandom(seed);
        const c: Ctx = { tools, ships: [] };
        current = c;
        const phase = R.pick([1, 1, 3, 3, 3, 2, -1]);
        const ship: Any = { id: 1, name: 'Hyach', userid: ME, team: 1, systems: [] };
        c.ships.push(ship);
        const system = makeSystem('HyachComputer', ship, computerJson(R, 4, R.chance(0.05) ? [] : FC_TYPES));
        system.displayName = 'Computer';
        ship.systems.push(makeSystem('ShipSystem', ship, { id: 1, name: 'structure', displayName: 'Structure' }), system);
        ship.systems.push(makeSystem('HyachSpecialists', ship, {
            id: 5, name: 'hyachSpecialists', displayName: 'Specialists', availableSpec: { Computer: 1 }, specCurrClass: '',
            specAllocatedCount: R.chance(0.4) ? { Computer: 1 } : {}
        }));
        const dead = new Set<number>();
        const n = R.int(2, 6);
        for (let i = 0; i < n; i++) {
            const id = 2 + i;
            const fields = { userid: R.pick([ME, ME, 2]), team: 1 };
            if (R.chance(0.2)) dead.add(id);
            if (R.chance(0.35)) {
                c.ships.push(makeFlight(R, id, fields, (flight, sysId) => makeSystem('HyachComputer', flight, computerJson(R, sysId))));
            } else {
                const other: Any = { id, name: 'Ship ' + id, ...fields, systems: [] };
                if (R.chance(0.03)) other.systems.push(null); // a hole: the ship loop has no guard (legacy throws)
                other.systems.push(makeSystem('ShipSystem', other, { id: 1, name: 'structure', displayName: 'Structure' }));
                if (R.chance(0.85)) other.systems.push(makeSystem('HyachComputer', other, computerJson(R, 2)));
                if (R.chance(0.3)) other.systems.push(makeSystem('HyachComputer', other, computerJson(R, 3)));
                c.ships.push(other);
            }
        }
        const deadSystems = new Set<string>(R.chance(0.15) ? ['1/4'] : []);
        const officers = R.chance(0.6) ? { SOFTWARE_BFCP: 1, holdsFiringBFCP: () => R.chance(0.6) } : undefined;
        if (officers) { const holds = R.chance(0.6); officers.holdsFiringBFCP = () => holds; }
        return { props: { ship, system }, globals: install(c, { turn: 3, phase, officers, dead, deadSystems }) };
    };
}

describe('HyachComputerList', () => {
    it('+ / - / propagate over own, enemy, destroyed ships and flights; the Firing phase modes', () => {
        const counts: Record<string, number> = {};
        const texts = { reshuffle: 0, hold: 0, empty: 0, nullRender: 0 };
        for (let seed = 0; seed < SEEDS; seed++) {
            const S = createRandom(seed + 60_000);
            const steps: Step[] = [stateStep('render')];
            for (let i = 0; i < 10; i++) {
                const row = S.int(0, 9);
                const button = S.pick([0, 2, 2, 3, 3]);
                steps.push(withState(`click ${row}/${button}`, rowClick(row, button)));
            }
            const run = runRecorded(TsComputer, { label: `computer ${seed}`, setup: computerSetup(6100 + seed), steps, outgoing });
            const text = tally(run, counts, '1/4');
            if (text.includes('Computer Specialist')) texts.reshuffle++;
            if (text.includes('Expert Software Engineer')) texts.hold++;
            if (text.includes('No FC types available')) texts.empty++;
            if (!text.replace(/\|/g, "")) texts.nullRender++;
        }
        report('computer', { counts, texts });
        expect(texts.reshuffle).toBeGreaterThanOrEqual(2);
        expect(texts.hold).toBeGreaterThanOrEqual(2);
        expect(texts.empty).toBeGreaterThanOrEqual(1);
        for (const k of ['main.doIncrease', 'main.doDecrease', 'other.doIncrease', 'other.doDecrease']) expect(counts[k] ?? 0, k).toBeGreaterThanOrEqual(5);
        expect(counts.customEvent ?? 0).toBeGreaterThanOrEqual(20);
        expect(counts.errors ?? 0).toBeGreaterThanOrEqual(1);
        expect(counts.errors ?? 0).toBeLessThanOrEqual(10);
    });
});

// ── AdaptiveArmorList ──────────────────────────────────────────────────────────────────────────

const DMG = ['Antimatter', 'Electromagnetic', 'Gravitic', 'Ion', 'Laser', 'Matter', 'Molecular', 'Particle', 'Plasma'];

function armorJson(R: Rand, id: number, keys = subset(R, DMG, 1, 6)): Record<string, unknown> {
    const available = Object.fromEntries(keys.map((k) => [k, R.int(0, 3)]));
    const allocated = Object.fromEntries(keys.filter(() => R.chance(0.85)).map((k) => [k, R.int(0, Math.max(0, available[k]!))]));
    const changed = Object.fromEntries(keys.filter(() => R.chance(0.5)).map((k) => [k, R.int(0, 2)]));
    const used = Object.values(allocated).reduce((a, b) => a + b, 0);
    const total = used + R.pick([-1, 0, 0, 1, 2, 4]);
    const pre = R.int(0, 3);
    return {
        id, name: 'adaptiveArmorController', displayName: 'Adaptive Armor Controller', availableAA: available, allocatedAA: allocated,
        currchangedAA: changed, AAtotal: total, AAtotal_used: used, AApertype: R.int(1, 3), AApreallocated: pre,
        AApreallocated_used: Math.max(0, pre + R.pick([-1, 0, 0, 1])), currClass: ''
    };
}

function armorSetup(seed: number) {
    return (tools: WorldTools) => {
        const R = createRandom(seed);
        const c: Ctx = { tools, ships: [] };
        current = c;
        const turn = R.int(1, 3);
        const ship: Any = { id: 1, name: 'Shadow', userid: ME, team: 1, turnDeployed: R.pick([1, turn]), systems: [] };
        c.ships.push(ship);
        const system = makeSystem('AdaptiveArmorController', ship, armorJson(R, 3, R.chance(0.05) ? [] : subset(R, DMG, 2, 7)));
        ship.systems.push(makeSystem('ShipSystem', ship, { id: 1, name: 'structure', displayName: 'Structure' }), system);
        const dead = new Set<number>();
        const n = R.int(2, 6);
        for (let i = 0; i < n; i++) {
            const id = 2 + i;
            const userid = R.pick([ME, ME, 2, 2]);
            const fields = { userid, team: userid === ME ? 1 : 2, turnDeployed: R.pick([1, turn]) };
            if (R.chance(0.2)) dead.add(id);
            const weapon = (owner: Any, sysId: number) => makeSystem('Weapon', owner, { id: sysId, name: 'gun', weaponClass: R.pick(DMG) });
            if (R.chance(0.35)) {
                c.ships.push(makeFlight(R, id, fields, (flight, sysId) =>
                    R.chance(0.5) ? makeSystem('AdaptiveArmorController', flight, armorJson(R, sysId)) : weapon(flight, sysId)));
            } else {
                const other: Any = { id, name: 'Ship ' + id, ...fields, systems: [] };
                other.systems.push(makeSystem('ShipSystem', other, { id: 1, name: 'structure', displayName: 'Structure' }));
                for (let w = 0; w < R.int(0, 3); w++) other.systems.push(weapon(other, 10 + w));
                if (R.chance(0.8)) other.systems.push(makeSystem('AdaptiveArmorController', other, armorJson(R, 2)));
                if (R.chance(0.3)) other.systems.push(makeSystem('AdaptiveArmorController', other, armorJson(R, 4))); // only the first counts
                c.ships.push(other);
            }
        }
        return { props: { ship, system }, globals: install(c, { turn, phase: 1, dead, friendlyFire: R.pick([0, 0, 1, undefined as Any]) }) };
    };
}

describe('AdaptiveArmorList', () => {
    it('+ at its boundaries (total, per type, pre-assigned), -, propagate to own controllers', () => {
        const counts: Record<string, number> = {};
        const texts = { empty: 0, nullRender: 0, rows: 0 };
        for (let seed = 0; seed < SEEDS; seed++) {
            const S = createRandom(seed + 70_000);
            const steps: Step[] = [stateStep('render')];
            for (let i = 0; i < 10; i++) {
                const row = S.int(0, 9);
                const button = S.pick([0, 2, 2, 2, 3, 3]);
                steps.push(withState(`click ${row}/${button}`, rowClick(row, button)));
            }
            const run = runRecorded(TsArmor, { label: `armor ${seed}`, setup: armorSetup(7100 + seed), steps, outgoing });
            const text = tally(run, counts, '1/3');
            if (text.includes('No armor types available')) texts.empty++;
            if (!text.replace(/\|/g, "")) texts.nullRender++;
            texts.rows += (JSON.stringify(run.snapshots[0]?.dom).match(/AAclasses\/[A-Z]/g) ?? []).length;
        }
        report('armor', { counts, texts });
        expect(texts.empty).toBeGreaterThanOrEqual(1);
        expect(texts.rows).toBeGreaterThanOrEqual(60);
        for (const k of ['main.doIncrease', 'main.doDecrease', 'other.doIncrease']) expect(counts[k] ?? 0, k).toBeGreaterThanOrEqual(5);
        expect(counts.customEvent ?? 0).toBeGreaterThanOrEqual(10);
        expect(counts.disabledAttrs ?? 0).toBeGreaterThanOrEqual(100);
    });
});

// ── ProximityMineSettingsList ──────────────────────────────────────────────────────────────────

const TARGETS = ['Capitals-HCVs', 'LCVs-MCVs', 'Fighters'];

function proximityJson(R: Rand, id: number, name: string, keys = subset(R, TARGETS, 1)): Record<string, unknown> {
    return {
        id, name, displayName: 'Proximity Laser', allocatedShipTypes: Object.fromEntries(keys.map((k) => [k, R.pick([true, true, false, false, 1, 0, '0'])])),
        fireControl: [1, 2, 3], minDamage: 5, maxDamage: R.pick([5, 9]), range: 5
    };
}

const deploymentTurn = (spawned: Any) => (Number(spawned) === -1 ? 1 : Number(spawned) + 1);

function proximitySetup(seed: number) {
    return (tools: WorldTools) => {
        const R = createRandom(seed);
        const c: Ctx = { tools, ships: [] };
        current = c;
        const spawned = R.pick([-1, -1, 0, 1, 2, '2', '-1']);
        const turn = R.chance(0.65) ? deploymentTurn(spawned) : R.pick([1, 2, 3, 4]);
        const ship: Any = { id: 1, name: 'Minefield', userid: ME, team: 1, shipClass: 'Proximity Field', spawned, systems: [] };
        c.ships.push(ship);
        const system = makeSystem('ProximityMine', ship, proximityJson(R, 2, 'proximityLaser', R.chance(0.06) ? [] : subset(R, TARGETS, 1)));
        ship.systems.push(system);
        const dead = new Set<number>();
        const n = R.int(2, 6);
        for (let i = 0; i < n; i++) {
            const id = 2 + i;
            if (R.chance(0.2)) dead.add(id);
            const other: Any = {
                id, name: 'Field ' + id, userid: R.pick([ME, ME, 2]), team: 1, shipClass: R.pick(['Proximity Field', 'Proximity Field', 'Other Field']),
                spawned: R.chance(0.8) ? spawned : R.pick([-1, 3]), systems: []
            };
            other.systems.push(makeSystem('ShipSystem', other, { id: 1, name: 'structure' }));
            const k = R.int(0, 2);
            for (let m = 0; m < k; m++) other.systems.push(makeSystem('ProximityMine', other, proximityJson(R, 2 + m, R.chance(0.8) ? 'proximityLaser' : 'proximityOther')));
            c.ships.push(other);
        }
        return { props: { ship, system }, globals: install(c, { turn, phase: -1, dead }) };
    };
}

describe('ProximityMineSettingsList', () => {
    it('toggle on the deployment turn only (ship.spawned), propagate to same-class mines', () => {
        const counts: Record<string, number> = {};
        const texts = { yes: 0, no: 0, empty: 0 };
        for (let seed = 0; seed < SEEDS; seed++) {
            const S = createRandom(seed + 80_000);
            const steps: Step[] = [stateStep('render')];
            for (let i = 0; i < 8; i++) {
                const row = S.int(0, 9);
                const button = S.pick([1, 1, 2]);
                steps.push(withState(`click ${row}/${button}`, rowClick(row, button)));
            }
            const run = runRecorded(TsProximity, { label: `proximity ${seed}`, setup: proximitySetup(8100 + seed), steps, outgoing });
            const text = tally(run, counts, '1/2');
            if (text.includes('YES')) texts.yes++;
            if (text.includes('NO')) texts.no++;
            if (text.includes('No ship types available')) texts.empty++;
        }
        report('proximity', { counts, texts });
        expect(texts.yes).toBeGreaterThanOrEqual(10);
        expect(texts.no).toBeGreaterThanOrEqual(10);
        expect(texts.empty).toBeGreaterThanOrEqual(1);
        for (const k of ['main.doSet', 'main.doUnset', 'other.doSet', 'other.doUnset']) expect(counts[k] ?? 0, k).toBeGreaterThanOrEqual(4);
        expect(counts.customEvent ?? 0).toBeGreaterThanOrEqual(15);
    });
});

// ── MineSettingsList ───────────────────────────────────────────────────────────────────────────

function rangesFlat(R: Rand, keys = TARGETS): Record<string, number | null> {
    return Object.fromEntries(keys.map((k) => [k, R.chance(0.4) ? null : R.int(0, 6)]));
}

/** A DEW controller's ship: mine weapons (repeated display names give "Name 1/2"), a RammingAttack, maybe Multiple Targets. */
function dewShip(R: Rand, c: Ctx, id: number, fields: Record<string, unknown>, multi: boolean, asMap = false): Any {
    const ship: Any = { id, name: 'DEW ' + id, ...fields, systems: [] };
    const sys: Any[] = [];
    sys.push(makeSystem('ShipSystem', ship, { id: 1, name: 'structure', displayName: 'Structure' }));
    const weaponNames = R.chance(0.15) ? [] : subset(R, ['Mine Launcher', 'Mine Launcher', 'Energy Mine', 'Mine Launcher'], 1);
    weaponNames.forEach((d, i) => sys.push(makeSystem('Weapon', ship, { id: 10 + i, name: 'mineWeapon', displayName: d, fireControl: [1, null, 2] })));
    sys.push(makeSystem('Weapon', ship, { id: 20, name: 'RammingAttack', displayName: 'Ramming', fireControl: [0, 0, 0] }));
    const rangeSetting = R.int(2, 6);
    const nested = R.chance(multi ? 0.5 : 0.2) && weaponNames.length; // nested without Multiple Targets: toggled off in the lobby after opening
    const json: Record<string, unknown> = {
        id: 2, name: 'mineControllerDEW', displayName: 'Mine Controller', rangeSetting, range: R.chance(0.4) ? R.int(1, 6) : undefined,
        allocatedRanges: nested ? Object.fromEntries(weaponNames.filter(() => R.chance(0.8)).map((_d, i) => [10 + i, rangesFlat(R)])) : rangesFlat(R, R.chance(0.1) ? [] : TARGETS),
        validTargets: R.chance(0.4) ? subset(R, TARGETS, 1, 2) : undefined, multiTargetEnabled: multi && R.chance(0.5) ? true : undefined, currClass: ''
    };
    if (multi && !json.multiTargetEnabled) ship.enhancementOptions = [['OTHER', 'x', 1], ['MINE_MULTI', 'Multiple Targets', 1]];
    else if (R.chance(0.3)) ship.enhancementOptions = [['MINE_MULTI', 'Multiple Targets', 0]];
    sys.splice(1, 0, makeSystem('MineControllerDEW', ship, json));
    if (asMap) {
        ship.systems = {};
        for (const s of sys) ship.systems[s.id] = s;
    } else ship.systems = sys;
    c.ships.push(ship);
    return ship;
}

function captorShip(R: Rand, c: Ctx, id: number, fields: Record<string, unknown>): Any {
    const ship: Any = { id, name: 'Captor ' + id, ...fields, systems: [] };
    const range = R.pick([0, 3, 5, 5]);
    ship.systems.push(makeSystem('ShipSystem', ship, { id: 1, name: 'structure' }));
    ship.systems.push(makeSystem('CaptorMine', ship, {
        id: 2, name: 'captorMine', displayName: 'Captor Mine', range, rangeSetting: R.chance(0.4) ? R.int(0, 6) : undefined,
        allocatedRanges: rangesFlat(R, R.chance(0.08) ? [] : subset(R, TARGETS, 1)), fireControl: [1, 2, 3], minDamage: 6, maxDamage: R.pick([6, 10]),
        validTargets: R.chance(0.3) ? subset(R, TARGETS, 1, 2) : undefined
    }));
    c.ships.push(ship);
    return ship;
}

function minesSetup(seed: number) {
    return (tools: WorldTools) => {
        const R = createRandom(seed);
        const c: Ctx = { tools, ships: [] };
        current = c;
        const kind = R.pick(['captor', 'dewFlat', 'dewMulti', 'dewMulti']);
        const spawned = R.pick([-1, -1, 0, 2]);
        const turn = R.chance(0.75) ? deploymentTurn(spawned) : 3;
        const mainFields = { userid: ME, team: 1, spawned, shipClass: 'Field', phpclass: R.chance(0.8) ? 'MineField' : undefined };
        const ship = kind === 'captor' ? captorShip(R, c, 1, mainFields) : dewShip(R, c, 1, mainFields, kind === 'dewMulti');
        const system = Array.isArray(ship.systems) ? ship.systems[1] : ship.systems[2];
        const dead = new Set<number>();
        const n = R.int(2, 6);
        for (let i = 0; i < n; i++) {
            const id = 2 + i;
            if (R.chance(0.2)) dead.add(id);
            const fields = {
                userid: R.pick([ME, ME, ME, 2]), team: 1, spawned: R.chance(0.8) ? spawned : 5,
                shipClass: R.pick(['Field', 'Field', 'Other']), phpclass: R.pick(['MineField', 'MineField', 'OtherField', undefined])
            };
            if (kind === 'captor' || R.chance(0.15)) captorShip(R, c, id, fields);
            else dewShip(R, c, id, fields, R.chance(kind === 'dewMulti' ? 0.75 : 0.25), R.chance(0.1));
        }
        return { props: { ship, system }, globals: install(c, { turn, phase: -1, dead }) };
    };
}

const wheel = (row: number, deltaY: number) => (c: HTMLElement) => {
    const all = rows(c);
    if (!all.length) return;
    all[row % all.length]!.children[2]!.dispatchEvent(new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true }));
};
const arrow = (title: string) => (c: HTMLElement) => {
    const el = c.querySelector(`[title="${title}"]`);
    if (el) click(el);
};

describe('MineSettingsList', () => {
    it('flat and Multiple Targets: +/-, wheel, weapon arrows, N/A rows, propagate by phpclass/shipClass', () => {
        const counts: Record<string, number> = {};
        const texts = { na: 0, multiHeader: 0, flatHeader: 0, nullRender: 0, empty: 0, label2: 0 };
        for (let seed = 0; seed < SEEDS + 20; seed++) {
            const S = createRandom(seed + 90_000);
            const steps: Step[] = [stateStep('render')];
            for (let i = 0; i < 12; i++) {
                const row = S.int(0, 9);
                const what = S.pick(['minus', 'plus', 'plus', 'prop', 'prop', 'wheelUp', 'wheelDown', 'prev', 'next', 'next']);
                const run = what === 'minus' ? rowClick(row, 0) : what === 'plus' ? rowClick(row, 2) : what === 'prop' ? rowClick(row, 3)
                    : what === 'wheelUp' ? wheel(row, -S.int(1, 120)) : what === 'wheelDown' ? wheel(row, S.pick([0, 53])) : arrow(what === 'prev' ? 'Previous weapon' : 'Next weapon');
                steps.push(withState(`${what} ${row}`, run));
            }
            const run = runRecorded(TsMines, { label: `mines ${seed}`, setup: minesSetup(9100 + seed), steps, outgoing });
            const text = tally(run, counts, '1/2');
            if (text.includes('N/A')) texts.na++;
            if (text.includes('Set Mine Range')) texts.flatHeader++;
            if (text.includes('Mine Launcher')) texts.multiHeader++;
            if (text.includes('Mine Launcher 2')) texts.label2++;
            if (text.includes('No ship types available')) texts.empty++;
            if (!text.replace(/\|/g, "")) texts.nullRender++;
        }
        report('mines', { counts, texts });
        expect(texts.na).toBeGreaterThanOrEqual(5);
        expect(texts.flatHeader).toBeGreaterThanOrEqual(10);
        expect(texts.multiHeader).toBeGreaterThanOrEqual(8);
        expect(texts.label2).toBeGreaterThanOrEqual(2);
        expect(texts.nullRender).toBeGreaterThanOrEqual(1);
        for (const k of ['main.doIncrease', 'main.doDecrease', 'other.doIncrease', 'other.doDecrease', 'main.setCurrWeaponId', 'other.setCurrWeaponId']) {
            expect(counts[k] ?? 0, k).toBeGreaterThanOrEqual(4);
        }
        // a non-Multiple-Targets controller still nested (lobby toggle) loops to the safety break: legacy's quirk, same in both
        expect(counts.warn ?? 0).toBeGreaterThanOrEqual(1);
        expect(counts.customEvent ?? 0).toBeGreaterThanOrEqual(20);
    });
});

describe('no system, or one without its data', () => {
    it('every menu renders nothing (and asks nothing)', () => {
        const pairs: Array<[string, React.ComponentType<Any>, Any[]]> = [
            ['specialists', TsSpecialists, [undefined, null]],
            ['computer', TsComputer, [undefined, { allocatedBFCP: undefined }]],
            ['armor', TsArmor, [undefined, { availableAA: undefined }]],
            ['proximity', TsProximity, [undefined, null]],
            ['mines', TsMines, [undefined, { range: 0 }, { range: 0, rangeSetting: 0 }]]
        ];
        let runs = 0;
        for (const [name, ts, systems] of pairs) {
            for (const system of systems) {
                const run = runRecorded(ts, {
                    label: `${name} ${JSON.stringify(system)}`,
                    setup: (tools) => { current = { tools, ships: [] }; return { props: { ship: { id: 1 }, system }, globals: install(current, { turn: 1, phase: 1 }) }; }
                });
                expect(run.snapshots[0]?.dom).toEqual([]);
                runs++;
            }
        }
        expect(runs).toBe(11);
    });
});

/** Guard numbers, printed for the baseline check (MENUSB_GUARDS=1). */
function report(name: string, value: unknown) {
    if (process.env.MENUSB_GUARDS) process.stdout.write(`GUARDS ${name} ${JSON.stringify(value)}\n`);
}
