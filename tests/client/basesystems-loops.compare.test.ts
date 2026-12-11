/**
 * Legacy vs TS: three baseSystems.js paths the generic class-file test (classfiles.compare.test.ts, random
 * arguments) does not reach, written when types holes 66-67 rewrote their loops (mutation checks missed them):
 *   - JumpEngine.onBoostIncrease / onBoostDecrease: on a ship, the jump withdraws every fire order of its weapons;
 *     on a fighter flight, the boost is mirrored onto the other craft's drives (mirrorFlightBoost,
 *     getFlightSiblingEngines) and the craft's weapons lose their orders;
 *   - AdaptiveArmorController.canIncreaseAnything: every relevant damage type is asked, not only the first;
 *   - MineControllerDEW.getMineWeapons / buildWeaponLabels / getCurrWeaponId / ensureMultiAllocatedShape:
 *     numbered labels for same-named weapons, and the flat -> per-weapon ranges conversion.
 *
 * Both worlds come from support/classFiles.ts. Collaborators are scripted from per-seed tables and log their
 * calls; after every step the outcome, the calls and the state of every system of every unit are compared.
 */
import { describe, expect, it } from 'vitest';
import { digest, instanceState, legacyClassWorld, tsClassWorld, type ClassWorld } from './support/classFiles';
import { outcome, toPlain } from './support/plain';
import { createRandom } from './support/random';
import { summarise } from './support/recorder';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;

const FILE = 'client/model/system/baseSystems.js';
const SEEDS = 40;
const AA_TYPES = ['Antimatter', 'Ballistic', 'Electromagnetic', 'Laser', 'Matter', 'Particle', 'Plasma'];

interface Ctx {
    W: Any; log: unknown[]; R: Rand; steps: unknown[]; units: Any[];
    boost: Map<string, number>; dead: Set<string>; orders: Set<string>;
    count: (key: string) => void;
}

const key = (unit: Any, sys: Any) => `${unit?.id}:${sys?.id}`;

function install(c: Ctx, gd: Any) {
    const { W, log } = c;
    const note = (name: string, ...args: unknown[]) => { log.push([name, summarise(args)]); };
    const boostOf = (sys: Any) => c.boost.get(key(sys?.ship, sys)) ?? 0;
    W.shipManager = {
        isDestroyed: (ship: Any) => { note('isDestroyed', ship); return c.dead.has(`${ship?.id}`); },
        systems: { isDestroyed: (unit: Any, sys: Any) => { note('systems.isDestroyed', unit, sys); return c.dead.has(key(unit, sys)); } },
        power: {
            getBoost: (sys: Any) => { note('power.getBoost', sys); return boostOf(sys); },
            isBoosted: (ship: Any, sys: Any) => { note('power.isBoosted', ship, sys); return boostOf(sys) > 0; },
            unsetBoost: (unit: Any, sys: Any) => { note('power.unsetBoost', unit, sys); c.boost.set(key(sys?.ship, sys), boostOf(sys) - 1); }
        },
        movement: { isLegacyJumpEngine: (sys: Any) => { note('movement.isLegacyJumpEngine', sys); return true; } }
    };
    W.weaponManager = {
        hasFiringOrder: (unit: Any, w: Any) => { note('hasFiringOrder', unit, w); return c.orders.has(key(w?.ship, w)); },
        removeFiringOrder: (unit: Any, w: Any) => { note('removeFiringOrder', unit, w); c.orders.delete(key(w?.ship, w)); }
    };
    W.webglScene = { customEvent: (name: unknown, payload: unknown) => note('webglScene.customEvent', name, payload) };
    W.gamedata = gd;
}

function step(c: Ctx, label: string, fn: () => unknown): Any {
    const before = c.log.length;
    const r = outcome(() => digest(fn())) as Record<string, unknown>;
    if (typeof r.threw === 'string') r.threw = r.threw.replace(/ \((setting|reading) '#<\w+>'\)$/, '');
    const state = c.units.map((u) => ({ id: u.id, systems: (u.systems || []).map((s: Any) => ({ ...(instanceState(s) as Any), sub: (s?.systems || []).map(instanceState) })) }));
    c.steps.push([label, r, toPlain(c.log.slice(before)), toPlain([...c.orders].sort()), toPlain([...c.boost].sort()), state]);
    return 'ok' in r ? r.ok : undefined;
}

/** A weapon as the factory builds it, or a plain non-weapon system; some carry orders this turn. */
function weaponOn(c: Ctx, host: Any, id: number): Any {
    const { R, W } = c;
    const sys = R.chance(0.75)
        ? new W.Weapon({ id, name: R.pick(['laser', 'laser', 'railgun', 'RammingAttack']), displayName: R.pick(['Laser', 'Laser', 'Railgun']), weapon: true,
            isRammingAttack: R.chance(0.1), weaponClass: R.pick(AA_TYPES), fireControl: [0, 0, 0], loadingtime: 1, turnsloaded: 1, data: {} }, host)
        : new W.ShipSystem({ id, name: R.pick(['structure', 'scanner']), data: {} }, host);
    if (sys.weapon && R.chance(0.6)) c.orders.add(key(host, sys));
    return sys;
}

function drive(c: Ctx, host: Any, id: number, gd: Any): Any {
    const { R, W } = c;
    const j: Any = { id, name: 'jumpEngine', displayName: 'Jump Drive', output: 1, data: {}, fireOrders: [],
        ancientJump: R.chance(0.7), walkerJump: R.chance(0.2), loadingtime: 4, turnsloaded: R.pick([2, 4]) };
    if (R.chance(0.2)) j.advancedCharging = true;
    const e = new W.JumpEngine(j, host);
    if (R.chance(0.6)) c.boost.set(key(host, e), R.int(1, 2));
    void gd;
    return e;
}

// ------------------------------------------------------------------------------------------ JumpEngine

function jumpEngine(c: Ctx) {
    const { R } = c;
    const gd: Any = { turn: 3, gamephase: 1, ships: [] };
    install(c, gd);
    if (R.chance(0.5)) {
        const ship: Any = { id: 1, name: 'Ship', systems: [] };
        const n = R.int(2, 6);
        for (let i = 0; i < n; i++) ship.systems.push(weaponOn(c, ship, i));
        const e = drive(c, ship, n, gd);
        c.boost.set(key(ship, e), R.pick([0, 1, 1, 1]));
        ship.systems.push(e);
        c.units.push(ship);
        c.count('ship');
        step(c, 'ship onBoostIncrease', () => e.onBoostIncrease());
        step(c, 'ship onBoostDecrease', () => e.onBoostDecrease());
    } else {
        const flight: Any = { id: 2, name: 'Flight', flight: true, systems: [] };
        gd.getShip = (id: Any) => { c.log.push(['gamedata.getShip', id]); return id === 2 ? flight : null; };
        const crafts = R.int(2, 5);
        for (let f = 0; f < crafts; f++) {
            const craft: Any = { id: 10 + f, fighter: true, flightid: 2, systems: [] };
            const n = R.int(1, 3);
            for (let i = 0; i < n; i++) craft.systems.push(weaponOn(c, craft, 100 + f * 10 + i));
            if (R.chance(0.85)) craft.systems.push(drive(c, craft, 100 + f * 10 + 9, gd));
            flight.systems.push(craft);
            if (f > 0 && R.chance(0.2)) c.dead.add(key(flight, craft));
        }
        c.units.push(flight);
        const first = flight.systems.flatMap((cr: Any) => cr.systems).find((s: Any) => s.name === 'jumpEngine');
        if (!first) return;
        c.boost.set(key(first.ship, first), 1);
        first.ancientJump = R.chance(0.8); first.walkerJump = false;
        c.count('flight');
        step(c, 'flight siblings', () => first.getFlightSiblingEngines().map((s: Any) => s.id));
        step(c, 'flight onBoostIncrease', () => first.onBoostIncrease());
        if (R.chance(0.6)) c.boost.set(key(first.ship, first), 0);
        step(c, 'flight onBoostDecrease', () => first.onBoostDecrease());
    }
}

// ------------------------------------------------------------------------------------------ AdaptiveArmorController

function adaptiveArmor(c: Ctx) {
    const { R, W } = c;
    const types = AA_TYPES.filter(() => R.chance(0.6));
    const ship: Any = { id: 1, name: 'Ship', team: 1, systems: [] };
    const enemy: Any = { id: 5, name: 'Enemy', team: 2, systems: [] };
    const gd: Any = { turn: 2, gamephase: 1, ships: [ship, enemy], rules: { friendlyFire: R.pick([0, 1]) },
        isEnemy: (a: Any, b: Any) => { c.log.push(['isEnemy', a?.id, b?.id]); return a?.team !== b?.team; } };
    install(c, gd);
    const pertype = R.pick([1, 2, 3]);
    const json: Any = { id: 0, name: 'adaptiveArmorController', data: {}, AApertype: pertype, AAtotal: R.int(2, 8), AAtotal_used: R.int(0, 3),
        AApreallocated: R.int(0, 2), AApreallocated_used: R.int(0, 2), currClass: '',
        availableAA: Object.fromEntries(types.map((t) => [t, R.int(0, 3)])),
        allocatedAA: Object.fromEntries(types.map((t) => [t, R.chance(0.5) ? pertype : R.int(0, pertype)])),
        currchangedAA: Object.fromEntries(types.filter(() => R.chance(0.2)).map((t) => [t, 1])) };
    const aa = new W.AdaptiveArmorController(json, ship);
    ship.systems.push(aa);
    for (let i = 1; i <= R.int(1, 4); i++) enemy.systems.push(weaponOn(c, enemy, i));
    c.units.push(ship, enemy);
    step(c, 'relevant', () => aa.getRelevantArmorTypes(ship));
    const any = step(c, 'canIncreaseAnything', () => aa.canIncreaseAnything(ship));
    c.count(`aa.any.${any}`);
    // a later type is the only one that can grow: the answer must still be true
    const rel: string[] = aa.getRelevantArmorTypes(ship);
    if (rel.length > 1) {
        for (const t of rel) aa.allocatedAA[t] = pertype;
        const last = rel[rel.length - 1]!;
        aa.allocatedAA[last] = 0; aa.availableAA[last] = 3; aa.AAtotal_used = 0; aa.AAtotal = 9;
        const r = step(c, 'canIncreaseAnything, only the last type open', () => aa.canIncreaseAnything(ship));
        c.count(`aa.lastOnly.${r}`);
    }
}

// ------------------------------------------------------------------------------------------ MineControllerDEW

function mineController(c: Ctx) {
    const { R, W } = c;
    install(c, { turn: 1, gamephase: R.pick([-2, 1]), ships: [] });
    const ship: Any = { id: 1, name: 'Ship', systems: [], enhancementOptions: [] };
    const n = R.int(0, 5);
    for (let i = 0; i < n; i++) ship.systems.push(weaponOn(c, ship, i));
    const flat = { 'Capitals-HCVs': R.pick([null, 4, 7]), 'LCVs-MCVs': R.pick([null, 2]), 'Fighters': R.pick([null, 1]) };
    const ranges = R.pick<Any>(['flat', 'flat', 'empty', 'nestedPartial']);
    let allocatedRanges: Any = ranges === 'flat' ? flat : ranges === 'empty' ? {} : {};
    if (ranges === 'nestedPartial') {
        for (const s of ship.systems) if (s.weapon && R.chance(0.5)) allocatedRanges[s.id] = { ...flat };
        if (!Object.keys(allocatedRanges).length) allocatedRanges = { 99: { ...flat } };
    }
    const mc = new W.MineControllerDEW({ id: n, name: 'mineControllerDEW', data: {}, multiTargetEnabled: R.chance(0.85), allocatedRanges, currClass: '' }, ship);
    ship.systems.push(mc);
    c.units.push(ship);
    c.count(`mine.${ranges}`);
    // as tuples: digest() would shrink a row (it has an id and a name) to a reference, hiding indexInGroup and label
    const rows = step(c, 'getMineWeapons', () => mc.getMineWeapons().map((r: Any) => [r.id, r.name, r.displayName, r.indexInGroup, r.label]));
    if (Array.isArray(rows) && rows.some((r: Any) => r[3] > 1)) c.count('mine.numbered');
    step(c, 'buildWeaponLabels', () => mc.buildWeaponLabels());
    step(c, 'getCurrWeaponId', () => mc.getCurrWeaponId());
    step(c, 'ensureMultiAllocatedShape', () => mc.ensureMultiAllocatedShape());
    step(c, 'isNestedAllocatedShape', () => mc.isNestedAllocatedShape());
}

// ------------------------------------------------------------------------------------------ the test

const SCENARIOS: Record<string, (c: Ctx) => void> = { jumpEngine, adaptiveArmor, mineController };

function run(world: ClassWorld, seed: number, stats?: Map<string, number>): Record<string, unknown[]> {
    const res: Record<string, unknown[]> = {};
    let k = 0;
    for (const [name, fn] of Object.entries(SCENARIOS)) {
        const c: Ctx = {
            W: world.W, log: world.log, R: createRandom(seed * 7919 + ++k * 104729), steps: [], units: [],
            boost: new Map(), dead: new Set(), orders: new Set(),
            count: stats ? (key) => stats.set(key, (stats.get(key) ?? 0) + 1) : () => undefined
        };
        fn(c);
        res[name] = c.steps;
        if (stats) stats.set('throws', (stats.get('throws') ?? 0) + c.steps.filter((s: Any) => 'threw' in s[1]).length);
    }
    return res;
}

describe('baseSystems.js: JumpEngine boost hooks, AdaptiveArmorController.canIncreaseAnything, MineControllerDEW weapons and ranges', () => {
    const stats = new Map<string, number>();
    for (let seed = 1; seed <= SEEDS; seed++) {
        it(`seed ${seed}: same results, calls and unit state after every step`, () => {
            const L = legacyClassWorld(seed, [FILE]);
            const legacy = run(L, seed);
            const T = tsClassWorld(seed, [FILE]);
            let ts: Record<string, unknown[]>;
            try { ts = run(T, seed, stats); } finally { T.restore(); }
            for (const name of Object.keys(SCENARIOS)) {
                const a = toPlain(ts[name]) as unknown[], b = toPlain(legacy[name]) as unknown[];
                const i = a.findIndex((s, j) => JSON.stringify(s) !== JSON.stringify(b[j]));
                if (i >= 0) expect(a[i], `${name} step ${i} (${(b[i] as Any)?.[0]})`).toEqual(b[i]);
                expect(a.length, name).toBe(b.length);
            }
        });
    }
    it('guards: every path is reached', () => {
        const s = (k: string) => stats.get(k) ?? 0;
        if (process.env.LOOPS_STATS) console.log(JSON.stringify(Object.fromEntries([...stats].sort()), null, 1));
        for (const k of ['ship', 'flight', 'aa.any.true', 'aa.any.false', 'aa.lastOnly.true', 'mine.flat', 'mine.empty', 'mine.nestedPartial', 'mine.numbered'])
            expect(s(k), k).toBeGreaterThan(2);
        expect(s('throws')).toBe(0);
    });
});
