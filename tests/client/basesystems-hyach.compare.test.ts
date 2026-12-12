/**
 * Five baseSystems.js classes (TS, against recordings of what legacy answered) driven through realistic sequences, which the generic class-file
 * test (classfiles.compare.test.ts, random arguments) does not reach:
 *   - HyachComputer: BFCP allocation by fire-control class (Initial Orders and the Firing phase's reshuffle/hold);
 *   - HyachSpecialists: Deployment picks, then use/cancel - every Specialist's doUse/doDecrease side effects on the
 *     ship (engines, turn cost, reactor, scanners, thrusters, weapons, defence, the Computer);
 *   - SelfRepair: walking the damaged systems, priority overrides and their propagation;
 *   - StructureSelfRepair: the block order;
 *   - ThirdspaceShieldGenerator: preset cycling, Equalise and the reinforce presets.
 *
 * The TS world comes from support/classFiles.ts (model + baseSystems + defensive.js). The scenario replaces the
 * collaborators with scripted ones answering from per-seed tables (damage, destroyed, boost, officers), builds
 * ships as SystemFactory does (`new window[Class](json, ship)`, systems an array from 0), and records after every
 * step: the outcome (result or error), the collaborator calls it made, and the state of every system of the ship.
 *
 * Never fed (legacy hangs, a synchronous loop can't be timed out): a SelfRepair cursor past the ship's systems,
 * a HyachComputer/HyachSpecialists class not in its list before canIncreaseAnything/canSelectAnything, and
 * doPreset for a side no shield of the ship has.
 */
import { describe, expect, it } from 'vitest';
import { digest, instanceState, tsClassWorld, type ClassWorld } from './support/classFiles';
import { outcome as plainOutcome, toPlain } from './support/plain';
import { createRandom } from './support/random';
import { expectRecordedForAll } from './support/recorded';
import { summarise } from './support/recorder';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;

const FILE = 'client/model/system/baseSystems.js';
const EXTRA = ['client/model/system/defensive.js'];
const SEEDS = 60;
const SPEC_TYPES = ['Computer', 'Defence', 'Engine', 'Maneuvering', 'Power', 'Repair', 'Sensor', 'Targeting', 'Thruster', 'Weapon'];
const FC_TYPES = ['Fighter', 'MCV', 'Capital'];
const PRESET_SIDES: Record<string, string> = { Forward: 'F', Starboard: 'R', Aft: 'A', Port: 'L', ForwardPort: 'FP', ForwardStarboard: 'FS', AftPort: 'AP', AftStarboard: 'AS' };
const TURN_LADDER = [0.25, 0.33, 0.5, 0.66, 1, 1.5, 2, 3];

/** As classFiles' outcome: drop V8's cross-realm key suffix from "Cannot read properties of undefined". */
function outcome(fn: () => unknown): Record<string, unknown> {
    const r = plainOutcome(fn) as Record<string, unknown>;
    if (typeof r.threw === 'string') r.threw = r.threw.replace(/ \((setting|reading) '#<\w+>'\)$/, '');
    return r;
}

interface Ctx {
    W: Any; log: unknown[]; R: Rand; steps: unknown[];
    dead: Set<string>; damage: Map<string, number>; boost: Map<string, number>;
    reuse: string[]; holds: boolean; mine: boolean;
    count: (key: string) => void;
    ships: Any[];
}

const sysKey = (ship: Any, sys: Any) => `${ship?.id}:${sys?.id}`;

function install(c: Ctx, o: { turn: number; phase: number; officers: boolean; isMyShip: boolean }) {
    const { W, log } = c;
    const note = (name: string, ...args: unknown[]) => { log.push([name, summarise(args)]); };
    W.shipManager = {
        getTurnPlaced: (ship: Any) => { note('getTurnPlaced', ship); return ship?.turnPlaced; },
        systems: {
            isDestroyed: (ship: Any, sys: Any) => { note('systems.isDestroyed', ship, sys); return c.dead.has(sysKey(ship, sys)); },
            getTotalDamage: (sys: Any) => { note('systems.getTotalDamage', sys); return c.damage.get(sysKey(sys?.ship, sys)) ?? 0; },
            getStructureSystem: (ship: Any, loc: Any) => { note('systems.getStructureSystem', ship, loc); return ship.systems.find((s: Any) => s.name === 'structure' && s.location == loc) ?? null; },
            getSystemByName: (ship: Any, name: Any) => { note('systems.getSystemByName', ship, name); return ship.systems.find((s: Any) => s.name === name) ?? null; }
        },
        power: { getBoost: (sys: Any) => { note('power.getBoost', sys); return c.boost.get(sysKey(sys?.ship, sys)) ?? 0; } }
    };
    W.webglScene = { customEvent: (name: unknown, payload: unknown) => note('webglScene.customEvent', name, payload) };
    const gd: Any = { turn: o.turn, gamephase: o.phase, ships: [] };
    if (o.isMyShip) gd.isMyShip = (ship: Any) => { note('gamedata.isMyShip', ship); return c.mine; };
    W.gamedata = gd;
    if (o.officers) {
        W.officers = {
            SOFTWARE_BFCP: 1,
            specialistReusable: (ship: Any, sys: Any, type: Any) => { note('officers.specialistReusable', ship, sys, type); return c.reuse.includes(type); },
            specialistReuseList: (ship: Any) => { note('officers.specialistReuseList', ship); return c.reuse.slice(); },
            turnCostLevelDown: (x: Any) => { note('officers.turnCostLevelDown', x); const i = TURN_LADDER.indexOf(x); return i > 0 ? TURN_LADDER[i - 1] : x; },
            turnCostLevelUp: (x: Any) => { note('officers.turnCostLevelUp', x); const i = TURN_LADDER.indexOf(x); return i >= 0 && i < TURN_LADDER.length - 1 ? TURN_LADDER[i + 1] : x; },
            holdsFiringBFCP: (ship: Any, sys: Any) => { note('officers.holdsFiringBFCP', ship, sys); return c.holds; }
        };
    } else delete W.officers;
}

/** A ship as the game builds it: systems an array from 0, each `new window[Class](json, ship)`. */
function makeShip(c: Ctx, id: number, fields: Record<string, unknown>, systems: Array<[string, Any]>): Any {
    const ship: Any = { id, name: 'Ship ' + id, ...fields, systems: [] };
    systems.forEach(([cls, json], i) => {
        const j = { id: i, displayName: cls, maxhealth: 10, data: {}, ...json };
        for (const k of Object.keys(j)) if ((j as Any)[k] === undefined) delete (j as Any)[k];
        ship.systems.push(new c.W[cls](j, ship));
    });
    c.ships.push(ship);
    return ship;
}

function shipState(ship: Any): unknown {
    const fields: Any = {};
    for (const k of Object.keys(ship)) if (k !== 'systems') fields[k] = ship[k];
    return { fields: digest(fields), systems: ship.systems.map((s: Any) => instanceState(s)) };
}

/** One step: outcome, the calls it made, every system's state after. Returns the (digested) result. */
function step(c: Ctx, label: string, fn: () => unknown): Any {
    const before = c.log.length;
    const r = outcome(() => digest(fn()));
    c.steps.push([label, r, toPlain(c.log.slice(before)), c.ships.map(shipState)]);
    return 'ok' in r ? r.ok : { threw: r.threw };
}

function shuffled<T>(R: Rand, items: readonly T[]): T[] {
    const a = [...items];
    for (let i = a.length - 1; i > 0; i--) { const j = R.int(0, i); [a[i], a[j]] = [a[j]!, a[i]!]; }
    return a;
}

function computerJson(R: Rand): Any {
    const keys = R.chance(0.08) ? [] : R.chance(0.2) ? ['Fighter', 'Capital'] : FC_TYPES;
    const pertype = R.pick([1, 2, 2, 3]);
    const alloc = Object.fromEntries(keys.map((k) => [k, R.int(0, pertype)]));
    const used = Object.values(alloc).reduce((a, b) => a + b, 0);
    const j: Any = { name: 'hyachComputer', output: R.int(0, 7), BFCPpertype: pertype, allocatedBFCP: alloc,
        BFCPtotal_used: R.chance(0.85) ? used : used + R.int(-1, 2), currClass: R.pick(['', '', ...keys]) };
    // the server's Initial Orders allocation, once a Firing-phase one replaced it (same classes)
    if (R.chance(0.3)) j.ioBFCP = Object.fromEntries(keys.map((k) => [k, R.int(0, pertype)]));
    return j;
}

// ------------------------------------------------------------------------------------------ HyachComputer

function hyachComputer(c: Ctx) {
    const { R } = c;
    const phase = R.pick([1, 1, 2, 3, 3, 3]);
    c.mine = R.chance(0.8); c.holds = R.chance(0.7);
    const withSpec = R.chance(0.6);
    const spec: Any = { name: 'hyachSpecialists', allSpec: {}, availableSpec: { Computer: 1 }, specAllocatedCount: R.pick([{}, { Computer: 0 }, { Computer: 1 }]) };
    const ship = makeShip(c, 1, { turnPlaced: 1 }, [
        ['Structure', { name: 'structure', location: 0 }],
        ['HyachComputer', computerJson(R)],
        ...(withSpec ? [['HyachSpecialists', spec] as [string, Any]] : []),
        ...(R.chance(0.3) ? [['HyachComputer', computerJson(R)] as [string, Any]] : [])
    ]);
    if (R.chance(0.15)) c.dead.add(sysKey(ship, ship.systems[1]));
    install(c, { turn: 3, phase, officers: R.chance(0.7), isMyShip: R.chance(0.9) });
    const comps = ship.systems.filter((s: Any) => s.name === 'hyachComputer');
    step(c, 'init', () => comps.map((s: Any) => s.initializationUpdate()));
    for (let i = 0; i < 30; i++) {
        const hc = R.chance(0.85) ? comps[0] : R.pick(comps);
        const op = R.pick(['get', 'next', 'next', 'inc', 'inc', 'inc', 'dec', 'dec', 'rawInc', 'rawDec', 'prop', 'type', 'alloc', 'fc', 'set', 'notes', 'mode', 'total', 'same', 'restore', 'draft', 'any', 'refresh']);
        switch (op) {
            case 'get': step(c, 'getCurrClass', () => hc.getCurrClass()); break;
            case 'next': step(c, 'nextCurrClass', () => hc.nextCurrClass()); break;
            case 'inc': {
                const can = step(c, 'canIncrease', () => hc.canIncrease());
                c.count(`comp.canIncrease.${can}.p${phase}`);
                if (can === true) step(c, 'doIncrease', () => hc.doIncrease());
                break;
            }
            case 'dec': {
                const can = step(c, 'canDecrease', () => hc.canDecrease());
                c.count(`comp.canDecrease.${can}.p${phase}`);
                if (can === true) step(c, 'doDecrease', () => hc.doDecrease());
                break;
            }
            case 'rawInc': step(c, 'doIncrease (unchecked)', () => hc.doIncrease()); break;
            case 'rawDec': step(c, 'doDecrease (unchecked)', () => hc.doDecrease()); break;
            case 'prop': step(c, 'canPropagate', () => hc.canPropagate()); break;
            case 'type': step(c, 'getCurrFCType', () => hc.getCurrFCType()); break;
            case 'alloc': step(c, 'getCurrAllocated', () => hc.getCurrAllocated()); break;
            case 'fc': { const k = R.int(0, 3); step(c, `getFCAllocated(${k})`, () => hc.getFCAllocated(k)); break; }
            case 'set': { const t = R.pick([...FC_TYPES, 'Bogus']); step(c, `setCurrFCType(${t})`, () => hc.setCurrFCType(t)); break; }
            case 'notes': {
                const r = step(c, 'doIndividualNotesTransfer', () => { hc.doIndividualNotesTransfer(); return hc.individualNotesTransfer; });
                if (Array.isArray(r) && r[0] === 'firingBFCP') c.count('comp.notes.firingBFCP');
                break;
            }
            case 'mode': { const m = step(c, 'firingMode', () => hc.firingMode()); c.count(`comp.firingMode.${m}`); break; }
            case 'total': { const a = { Fighter: R.pick([0, 2, '1', 'x']), MCV: R.int(0, 3) }; step(c, 'totalOf', () => hc.totalOf(a)); break; }
            case 'same': {
                const a = { Fighter: R.int(0, 2), MCV: R.pick([0, 1, '1']) }; const b = R.chance(0.5) ? { ...a } : { Fighter: R.int(0, 2), Capital: R.int(0, 1) };
                const s = step(c, 'sameAllocation', () => hc.sameAllocation(a, b)); c.count(`comp.same.${s}`);
                break;
            }
            case 'restore': step(c, 'restoreFiringBase', () => hc.restoreFiringBase()); break;
            case 'draft': step(c, 'afterDraftRestore', () => hc.afterDraftRestore()); break;
            case 'any': { const a = step(c, 'canIncreaseAnything', () => hc.canIncreaseAnything()); c.count(`comp.any.${a}`); break; }
            case 'refresh': step(c, 'refreshData', () => hc.refreshData()); break;
        }
    }
}

// ------------------------------------------------------------------------------------------ HyachSpecialists

function hyachSpecialists(c: Ctx) {
    const { R } = c;
    const deploy = R.chance(0.35);
    const turnPlaced = R.int(1, 3);
    const turn = deploy ? (R.chance(0.85) ? turnPlaced : turnPlaced + 1) : turnPlaced + R.int(0, 3);
    const phase = deploy ? -1 : R.pick([1, 1, 2, 2, 3, 3, 4]);
    const picked = shuffled(R, SPEC_TYPES).slice(0, R.int(2, 5));
    const spec: Any = {
        name: 'hyachSpecialists', allSpec: Object.fromEntries(SPEC_TYPES.map((t) => [t, 0])),
        availableSpec: deploy ? (R.chance(0.5) ? {} : { [picked[0]!]: 1 }) : Object.fromEntries(picked.map((t) => [t, R.chance(0.9) ? 1 : 0])),
        currSelectedSpec: deploy ? {} : Object.fromEntries(picked.map((t) => [t, 'selected'])),
        specTotal: R.int(1, 4), specTotal_used: R.int(0, 2), specPertype: 1, specCurrClass: R.pick(['', '', ...(deploy ? [] : picked)])
    };
    if (!deploy) {
        // used on an earlier turn (the server's count; empty values as it sends them), or this turn already
        spec.allocatedSpec = Object.fromEntries(picked.filter(() => R.chance(0.4)).map((t) => [t, R.pick([1, 1, 0, null, ''])]));
        const now = picked.filter(() => R.chance(0.2));
        spec.specAllocatedCount = Object.fromEntries(now.map((t) => [t, 1]));
        spec.currAllocatedSpec = Object.fromEntries(now.map((t) => [t, 'allocated']));
    }
    const engines = Array.from({ length: R.int(1, 3) }, () => ['Engine', { name: 'engine', output: R.int(0, 22), boostEfficiency: R.int(0, 3) }] as [string, Any]);
    const weaponData = R.chance(0.08) ? undefined : {};
    const systems: Array<[string, Any]> = [
        ['Structure', { name: 'structure', location: 0 }],
        ['HyachSpecialists', spec],
        ...engines,
        ['Reactor', { name: 'reactor', output: R.int(0, 20) }],
        ['Scanner', { name: 'scanner', output: R.int(2, 9) }],
        ...(R.chance(0.3) ? [['Scanner', { name: 'scanner', output: R.int(2, 9) }] as [string, Any]] : []),
        ['Thruster', { name: 'thruster', output: R.int(0, 5) }],
        ['Thruster', { name: 'thruster', output: R.int(0, 5) }],
        ['Weapon', { name: 'particleCannon', minDamage: R.int(0, 8), maxDamage: R.int(0, 20), intercept: R.pick([0, 1, 2, undefined]), data: weaponData }],
        ['Weapon', { name: 'interceptor', minDamage: R.int(1, 8), maxDamage: R.int(5, 20), intercept: R.pick([1, 2, '2']) }],
        ['Weapon', { name: 'jumpEngine' }],
        ['HyachComputer', computerJson(R)]
    ];
    const ship = makeShip(c, 2, { turnPlaced, shipSizeClass: R.int(0, 3), forwardDefense: R.int(10, 18), sideDefense: R.int(12, 20),
        turncost: R.pick([0.33, 0.5, 0.66, 1, 1.5]), turndelaycost: R.pick([0.25, 0.33, 0.5, 0.66, 0.75, 1, 1.5]), toHitBonus: R.pick([0, 0.6, 1]) }, systems);
    const hs = ship.systems[1];
    c.reuse = R.chance(0.7) ? picked.filter(() => R.chance(0.6)) : [];
    c.mine = true; c.holds = R.chance(0.3);
    install(c, { turn, phase, officers: R.chance(0.6), isMyShip: true });
    const engineOutputs = () => ship.systems.filter((s: Any) => s instanceof c.W.Engine).map((s: Any) => s.output).join(',');

    for (let i = 0; i < 25; i++) {
        const op = deploy
            ? R.pick(['next', 'next', 'prev', 'sel', 'sel', 'sel', 'unsel', 'unsel', 'any', 'notes', 'refresh', 'draft', 'apply', 'rawSel', 'use'])
            : R.pick(['next', 'next', 'prev', 'use', 'use', 'use', 'dec', 'dec', 'notes', 'refresh', 'draft', 'apply', 'second', 'get']);
        switch (op) {
            case 'next': step(c, 'nextCurrClass', () => hs.nextCurrClass()); break;
            case 'prev': step(c, 'prevCurrClass', () => hs.prevCurrClass()); break;
            case 'get': step(c, 'getCurrClass', () => hs.getCurrClass()); break;
            case 'sel': {
                const can = step(c, 'canSelect', () => hs.canSelect()); c.count(`spec.canSelect.${can}`);
                if (can === true) step(c, 'doSelect', () => hs.doSelect());
                break;
            }
            case 'unsel': {
                const can = step(c, 'canUnselect', () => hs.canUnselect()); c.count(`spec.canUnselect.${can}`);
                if (can === true) step(c, 'doUnselect', () => hs.doUnselect());
                break;
            }
            case 'rawSel': step(c, 'doSelect (unchecked)', () => hs.doSelect()); break;
            case 'any': { const a = step(c, 'canSelectAnything', () => hs.canSelectAnything()); c.count(`spec.selectAnything.${a}`); break; }
            case 'use': {
                const can = step(c, 'canUse', () => hs.canUse()); c.count(`spec.canUse.${can}`);
                if (can === true) { c.count(`spec.used.${hs.specCurrClass}`); step(c, 'doUse', () => hs.doUse()); }
                break;
            }
            case 'dec': {
                const can = step(c, 'canDecrease', () => hs.canDecrease()); c.count(`spec.canDecrease.${can}`);
                if (can === true) step(c, 'doDecrease', () => hs.doDecrease());
                break;
            }
            case 'notes': step(c, 'doIndividualNotesTransfer', () => { hs.doIndividualNotesTransfer(); return hs.individualNotesTransfer; }); break;
            case 'refresh': step(c, 'refreshData', () => hs.refreshData()); break;
            case 'draft': {
                const p = R.pick([phase, phase, -1, 1, 4]);
                const d = step(c, `getDraftState(${p})`, () => hs.getDraftState(p)); c.count(`spec.draft.${d === null ? 'null' : 'some'}`);
                break;
            }
            case 'apply': {
                const types = shuffled(R, SPEC_TYPES).slice(0, R.int(0, 3));
                const state = R.chance(0.15) ? null : deploy ? { selected: types } : { used: types };
                step(c, 'applyDraftState', () => hs.applyDraftState(state));
                break;
            }
            case 'second': { const t = R.pick([...picked, ...SPEC_TYPES]); const s = step(c, `isSecondUse(${t})`, () => hs.isSecondUse(t)); c.count(`spec.second.${s}`); break; }
        }
    }

    // Every Specialist's effect on the ship, used then cancelled (doUse/doDecrease don't check canUse themselves).
    const shown = hs.specCurrClass;
    const order = shuffled(R, SPEC_TYPES);
    for (const t of order) {
        hs.specCurrClass = t;
        const before = [engineOutputs(), ship.turncost, ship.turndelaycost].join('|');
        step(c, `doUse ${t}`, () => hs.doUse());
        if ([engineOutputs(), ship.turncost, ship.turndelaycost].join('|') !== before) c.count(`spec.doUse.${t}.changedShip`);
        c.count(`spec.doUse.${t}`);
    }
    for (const t of shuffled(R, order)) {
        hs.specCurrClass = t;
        step(c, `canDecrease ${t}`, () => hs.canDecrease());
        step(c, `doDecrease ${t}`, () => hs.doDecrease());
    }
    hs.specCurrClass = shown;
    step(c, 'doIndividualNotesTransfer (end)', () => { hs.doIndividualNotesTransfer(); return hs.individualNotesTransfer; });
}

// ------------------------------------------------------------------------------------------ SelfRepair

function selfRepair(c: Ctx) {
    const { R } = c;
    const n = R.int(4, 10);
    const srAt = new Set<number>([R.int(0, n - 1)]);
    for (let k = R.int(0, 2); k > 0; k--) srAt.add(R.int(0, n - 1));
    const systems: Array<[string, Any]> = [];
    for (let i = 0; i < n; i++) {
        const common = { maxhealth: R.int(4, 30), repairPriority: R.pick([0, 4, 10, 10, undefined]), iconPath: R.pick([null, '', 'Engine.png', undefined]), displayName: 'Sys ' + i };
        if (srAt.has(i)) {
            const pc: Any = R.chance(0.4) ? {} : Object.fromEntries(Array.from({ length: R.int(1, 3) }, () => [R.int(0, n - 1), R.pick([-1, 0, 5, 20])]));
            systems.push(['SelfRepair', { ...common, name: 'SelfRepair', priorityChanges: pc, currentlyDisplayedSystem: R.pick([-1, -1, -1, -2, R.int(0, n - 1)]),
                output: R.int(0, 6), outputDoubled: R.chance(0.3), maxBoostLevel: R.pick([0, 1, undefined]) }]);
        } else if (R.chance(0.35)) {
            systems.push(['Structure', { ...common, name: 'structure', location: R.int(0, 3) }]);
        } else {
            const cls = R.pick(['Engine', 'Reactor', 'Scanner', 'Thruster']);
            systems.push([cls, { ...common, name: cls.toLowerCase(), location: R.int(0, 3) }]);
        }
    }
    const ship = makeShip(c, 3, {}, systems);
    for (const s of ship.systems) {
        if (R.chance(0.35)) c.damage.set(sysKey(ship, s), R.int(1, 10));
        if (R.chance(0.15)) c.dead.add(sysKey(ship, s));
    }
    install(c, { turn: 2, phase: 1, officers: false, isMyShip: true });
    const srs = ship.systems.filter((s: Any) => s.name === 'SelfRepair');
    step(c, 'init', () => srs.map((s: Any) => s.initializationUpdate()));
    for (let i = 0; i < 22; i++) {
        const sr = R.chance(0.8) ? srs[0] : R.pick(srs);
        switch (R.pick(['curr', 'curr', 'next', 'next', 'next', 'desc', 'icon', 'prio', 'prio', 'over', 'notes', 'reset', 'boost', 'damage'])) {
            case 'curr': step(c, 'getCurrSystem', () => sr.getCurrSystem()); break;
            case 'next': { const r = step(c, 'getNextSystem', () => sr.getNextSystem()); c.count(`sr.next.${typeof r === 'number' ? (r >= 0 ? 'found' : r) : 'threw'}`); break; }
            case 'desc': { const d = step(c, 'getCurrSystemDescription', () => sr.getCurrSystemDescription()); c.count(`sr.desc.${d ? 'some' : 'empty'}`); break; }
            case 'icon': step(c, 'getCurrSystemIcon', () => sr.getCurrSystemIcon()); break;
            case 'prio': {
                const p = R.pick([-1, 0, 5, 20]);
                step(c, `setRepairPriority(${p})`, () => sr.setRepairPriority(p));
                if (srs.length > 1 && sr.currentlyDisplayedSystem >= 0) c.count('sr.prio.propagated');
                break;
            }
            case 'over': { const id = R.pick([R.int(0, n - 1), 99]); const v = R.pick([-1, 0, 5, 20]); step(c, `setOverride(${id}, ${v})`, () => sr.setOverride(id, v)); break; }
            case 'notes': step(c, 'doIndividualNotesTransfer', () => { sr.doIndividualNotesTransfer(); return sr.individualNotesTransfer; }); break;
            case 'reset': { const v = R.pick([-1, -1, -2]); step(c, `cursor = ${v}`, () => { sr.currentlyDisplayedSystem = v; }); break; }
            case 'boost': step(c, 'hasMaxBoost', () => sr.hasMaxBoost()); break;
            case 'damage': { const s = R.pick(ship.systems as Any[]); const d = R.pick([0, 3]); step(c, `damage ${s.id} = ${d}`, () => { c.damage.set(sysKey(ship, s), d); }); break; }
        }
    }
}

// ------------------------------------------------------------------------------------------ StructureSelfRepair

function structureSelfRepair(c: Ctx) {
    const { R } = c;
    const ship = makeShip(c, 4, {}, [
        ['Structure', { name: 'structure', location: 0 }],
        ['Structure', { name: 'structure', location: 1 }],
        ['StructureSelfRepair', { name: 'structureSelfRepair', repairOrder: R.pick([undefined, [], [0, 1], 'x', [1]]), output: R.int(0, 5), outputDoubled: R.chance(0.4), maxBoostLevel: R.pick([0, 1, 2, undefined]) }]
    ]);
    install(c, { turn: 2, phase: 1, officers: false, isMyShip: true });
    const ssr = ship.systems[2];
    for (let i = 0; i < 10; i++) {
        switch (R.pick(['init', 'set', 'set', 'set', 'notes', 'notes', 'max', 'boost'])) {
            case 'init': step(c, 'initializationUpdate', () => ssr.initializationUpdate()); break;
            case 'set': {
                const arr = R.pick([null, undefined, [], [1, 0], [0, 0, 1]]);
                const copy = Array.isArray(arr) ? [...arr] : arr;
                step(c, `setRepairOrder(${JSON.stringify(copy)})`, () => ssr.setRepairOrder(copy));
                // the caller's array changes later (the order list's drag and drop): the system keeps its own copy
                if (Array.isArray(copy) && copy.length) { step(c, 'caller edits its array', () => { copy.push(99); copy[0] = 42; }); c.count('ssr.copyChecked'); }
                break;
            }
            case 'notes': step(c, 'doIndividualNotesTransfer', () => { ssr.doIndividualNotesTransfer(); return ssr.individualNotesTransfer; }); break;
            case 'max': { const r = step(c, 'getCurrentMaxRepairPoints', () => ssr.getCurrentMaxRepairPoints()); c.count(`ssr.max.${r && r.threw ? 'threw' : 'ok'}`); break; }
            case 'boost': step(c, 'hasMaxBoost', () => ssr.hasMaxBoost()); break;
        }
    }
}

// ------------------------------------------------------------------------------------------ ThirdspaceShieldGenerator

function thirdspaceGenerator(c: Ctx) {
    const { R } = c;
    const sides = Object.values(PRESET_SIDES);
    const shields = Array.from({ length: R.int(1, 6) }, () => {
        const max = R.chance(0.05) ? 0 : R.int(5, 40);
        return ['ThirdspaceShield', { name: 'thirdspaceShield', side: R.pick(sides), maxhealth: max, currentHealth: R.int(0, max) }] as [string, Any];
    });
    const present = new Set(shields.map(([, j]) => j.side));
    // only presets for a side the ship has (doPreset never ends otherwise, see the header)
    const safe = Object.keys(PRESET_SIDES).filter((p) => present.has(PRESET_SIDES[p]!));
    const presets = R.chance(0.1) ? [] : ['Equalise', ...shuffled(R, safe).slice(0, R.int(1, Math.max(1, safe.length)))];
    const phase = R.pick([1, 1, 2, 3]);
    const ship = makeShip(c, 5, {}, [
        ['Structure', { name: 'structure', location: 0 }],
        ['ThirdspaceShieldGenerator', { name: 'thirdspaceShieldGenerator', output: R.int(0, 20), storedCapacity: R.int(0, 30), shieldPresets: presets,
            presetCurrClass: R.pick(['', '', ...presets]), maxBoostLevel: R.pick([0, 2, undefined]) }],
        ...shields
    ]);
    for (const s of ship.systems) if (s.name === 'thirdspaceShield' && R.chance(0.15)) c.dead.add(sysKey(ship, s));
    c.boost.set(sysKey(ship, ship.systems[1]), R.int(0, 3));
    install(c, { turn: 2, phase, officers: false, isMyShip: true });
    const gen = ship.systems[1];
    const shieldTotal = () => ship.systems.filter((s: Any) => s.name === 'thirdspaceShield').reduce((a: number, s: Any) => a + s.currentHealth, 0);
    for (let i = 0; i < 22; i++) {
        switch (R.pick(['init', 'next', 'next', 'prev', 'prev', 'can', 'sel', 'sel', 'sel', 'eq', 'preset', 'preset', 'charge', 'drain', 'boost'])) {
            case 'init': step(c, 'initializationUpdate', () => gen.initializationUpdate()); break;
            case 'next': { const r = step(c, 'nextCurrClass', () => gen.nextCurrClass()); if (presets.length > 1 && r === presets[0]) c.count('tsg.next.wrapped'); break; }
            case 'prev': { const r = step(c, 'prevCurrClass', () => gen.prevCurrClass()); if (presets.length > 1 && r === presets[presets.length - 1]) c.count('tsg.prev.wrapped'); break; }
            case 'can': { const r = step(c, 'canSelect', () => gen.canSelect()); c.count(`tsg.canSelect.${r}`); break; }
            case 'sel': {
                if (step(c, 'canSelect', () => gen.canSelect()) !== true) break;
                const before = shieldTotal() + gen.storedCapacity;
                const which = gen.presetCurrClass;
                step(c, `doSelect ${which}`, () => gen.doSelect());
                c.count(`tsg.doSelect.${which === 'Equalise' ? 'equalise' : 'preset'}${shieldTotal() > 0 && before > 0 ? '.charged' : ''}`);
                break;
            }
            case 'eq': step(c, 'doEqualise', () => gen.doEqualise()); break;
            case 'preset': { if (!safe.length) break; const p = R.pick(safe); step(c, `doPreset(${p})`, () => gen.doPreset(p)); c.count('tsg.doPreset'); break; }
            case 'charge': { const v = R.int(0, 15); step(c, `storedCapacity += ${v}`, () => { gen.storedCapacity += v; }); break; }
            case 'drain': {
                const s = R.pick(ship.systems.filter((x: Any) => x.name === 'thirdspaceShield') as Any[]); const v = R.int(0, s.maxhealth);
                step(c, `shield ${s.id} health = ${v}`, () => { s.currentHealth = v; });
                break;
            }
            case 'boost': step(c, 'hasMaxBoost', () => gen.hasMaxBoost()); break;
        }
    }
}

// ------------------------------------------------------------------------------------------ the test

const SCENARIOS: Record<string, (c: Ctx) => void> = { hyachComputer, hyachSpecialists, selfRepair, structureSelfRepair, thirdspaceGenerator };

function run(world: ClassWorld, seed: number, stats?: Map<string, number>): Record<string, unknown[]> {
    const res: Record<string, unknown[]> = {};
    let k = 0;
    for (const [name, fn] of Object.entries(SCENARIOS)) {
        const c: Ctx = {
            W: world.W, log: world.log, R: createRandom(seed * 7919 + ++k * 104729), steps: [],
            dead: new Set(), damage: new Map(), boost: new Map(), reuse: [], holds: false, mine: true, ships: [],
            count: stats ? (key) => stats.set(key, (stats.get(key) ?? 0) + 1) : () => undefined
        };
        fn(c);
        res[name] = c.steps;
        if (stats) { stats.set('steps', (stats.get('steps') ?? 0) + c.steps.length); stats.set('throws', (stats.get('throws') ?? 0) + c.steps.filter((s: Any) => 'threw' in s[1]).length); }
    }
    return res;
}

describe('baseSystems.js: HyachComputer, HyachSpecialists, SelfRepair, StructureSelfRepair, ThirdspaceShieldGenerator sequences', () => {
    const stats = new Map<string, number>();
    it('every seed: results, calls and ship state after every step', async () => {
        const all: Record<string, unknown[]>[] = [];
        for (let seed = 1; seed <= SEEDS; seed++) {
            const T = tsClassWorld(seed, [FILE], EXTRA);
            let ts: Record<string, unknown[]>;
            try { ts = run(T, seed, stats); } finally { T.restore(); }
            all.push(toPlain(ts) as Record<string, unknown[]>);
        }
        // A seed is >1 MB: all seeds only as a digest, and seed 1's steps written out, the scenarios taken in turn
        // (step 0 of each, then step 1...), the first 15 of them (~100 KB; the rest of the seed as a digest).
        await expectRecordedForAll('basesystems-hyach.seeds', all, (r) => r, 0);
        const first = Object.entries(all[0]!);
        const rounds = Math.max(...first.map(([, steps]) => steps.length));
        const turns = Array.from({ length: rounds }, (_, i) => first.filter(([, steps]) => i < steps.length).map(([name, steps]) => [name, i, steps[i]])).flat();
        await expectRecordedForAll('basesystems-hyach.firstSeed', turns, (e) => e, 15);
    }, 60_000);
    it('guards: the branches the sequences are for were reached, both ways', () => {
        const s = (k: string) => stats.get(k) ?? 0;
        if (process.env.HYACH_STATS) console.log(JSON.stringify(Object.fromEntries([...stats].sort()), null, 1));
        expect(s('steps')).toBeGreaterThan(SEEDS * 100);
        expect(s('throws')).toBeLessThan(s('steps') / 10);
        // HyachComputer: both answers in Initial Orders and the Firing phase, all three firing modes
        for (const k of ['comp.canIncrease.true.p1', 'comp.canIncrease.false.p1', 'comp.canIncrease.true.p3', 'comp.canIncrease.false.p3',
            'comp.canDecrease.true.p1', 'comp.canDecrease.false.p1', 'comp.canDecrease.true.p3', 'comp.canDecrease.false.p3',
            'comp.firingMode.reshuffle', 'comp.firingMode.hold', 'comp.firingMode.null', 'comp.notes.firingBFCP',
            'comp.any.true', 'comp.any.false', 'comp.same.true', 'comp.same.false']) expect(s(k), k).toBeGreaterThan(2);
        // HyachSpecialists: picks, uses and cancels both ways; every Specialist's doUse, the ship-changing ones changing it
        for (const k of ['spec.canSelect.true', 'spec.canSelect.false', 'spec.canUnselect.true', 'spec.canUnselect.false', 'spec.selectAnything.true',
            'spec.selectAnything.false', 'spec.canUse.true', 'spec.canUse.false', 'spec.canDecrease.true', 'spec.canDecrease.false',
            'spec.draft.null', 'spec.draft.some', 'spec.second.true', 'spec.second.false']) expect(s(k), k).toBeGreaterThan(2);
        for (const t of SPEC_TYPES) expect(s(`spec.doUse.${t}`), t).toBe(SEEDS);
        for (const t of ['Engine', 'Maneuvering']) expect(s(`spec.doUse.${t}.changedShip`), t).toBeGreaterThan(SEEDS / 3);
        expect(s('spec.used.Engine') + s('spec.used.Maneuvering') + s('spec.used.Computer') + s('spec.used.Power')).toBeGreaterThan(5);
        // SelfRepair: found and not found, descriptions, propagation to the ship's other self repairs
        for (const k of ['sr.next.found', 'sr.next.-2', 'sr.desc.some', 'sr.desc.empty', 'sr.prio.propagated']) expect(s(k), k).toBeGreaterThan(2);
        // StructureSelfRepair: its own copy of the order; the legacy getCurrentMaxRepairPoints always throws
        expect(s('ssr.copyChecked')).toBeGreaterThan(10);
        expect(s('ssr.max.threw')).toBeGreaterThan(5);
        expect(s('ssr.max.ok')).toBe(0);
        // ThirdspaceShieldGenerator: cycling wraps both ways, Equalise and presets with energy to share
        for (const k of ['tsg.next.wrapped', 'tsg.prev.wrapped', 'tsg.canSelect.true', 'tsg.canSelect.false', 'tsg.doSelect.equalise.charged',
            'tsg.doSelect.preset.charged', 'tsg.doPreset']) expect(s(k), k).toBeGreaterThan(2);
    });
});
