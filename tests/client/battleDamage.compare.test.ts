/**
 * Legacy vs TS: client/battleDamage.js (window.battleDamage).
 *
 * Only battleDamage.js is loaded for real. Its self-calls (battleDamage.X) go to the object under test in
 * each world (window.battleDamage there). Everything else it talks to is page state or still legacy:
 * ajaxInterface.getSystemCriticals (the catalogue fetch), gamedata (gamephase, ships),
 * shipWindowManagerReact.update, shipManager.systems.isDestroyed and damageManager.getDamage. Each world
 * gets the SAME small hand-written stubs that answer from fields on the seeded fixture and log every call.
 *
 * The catalogue fetch is asynchronous on the page: here each world's ajax stub only QUEUES the request,
 * and the scenario driver delivers queued replies at seeded points (or never), from one seeded answer per
 * phpclass/size key: a full catalogue, a failure ({success: false}), null, a bare {success: true}. So the
 * caches (catalogues, catalogueRequests, critMetaIndex) fill in the same order in both worlds, and the
 * onLoaded repaint (applyToShip + shipWindowManagerReact.update) runs at the same points. ajaxInterface is
 * absent, or present without getSystemCriticals, in some seeds; gamedata and shipWindowManagerReact too.
 *
 * Fixture: ordinary ships (reactors and SubReactorUniversal, structures per location, home locations as
 * numbers, arrays and empty arrays, survivesStructureDestruction, shared crit arrays, null holes, string
 * ids), flights of varying (and malformed) flightSize, mines with varying bulkBuy (some also flights), and
 * preBattleDamage payloads: missing, non-objects, PHP-style arrays (with named props), buckets as arrays,
 * string numbers, over-limit counts and params, unknown and excluded crit classes, inherited keys.
 *
 * Every method runs on odd arguments first (edge pass), then a random sequence of ~500 operations over the
 * fleet (setters, getters, memories, resizes with onShipRebuilt, previews, summaries), each followed by a
 * snapshot of the touched ship and of the object's caches. Results (including thrown errors), call logs
 * and the final fleet and cache state must match.
 */
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, type LegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;

interface Env { log: unknown[] }
let active: Env = { log: [] };
const note = (name: string, args: unknown[]) => { active.log.push([name, summarise(args)]); };
const logged = (name: string, impl: (...a: Any[]) => unknown) => function (...args: Any[]) { note(name, args); return impl(...args); };

/**
 * Order-sensitive plain copy: object key order is kept (`__order`), undefined values stay visible, arrays
 * keep named properties (PHP-style payloads), functions by name. Works on objects from either realm.
 */
function snap(v: unknown, depth = 0): unknown {
    if (depth > 9) return '…';
    if (v === undefined) return '<undef>';
    if (v === null || typeof v !== 'object') return typeof v === 'function' ? `fn:${(v as Any).name}` : v;
    if (Array.isArray(v)) {
        const items: unknown[] = [];
        for (let i = 0; i < v.length; i++) items.push(i in v ? snap(v[i], depth + 1) : '<hole>');
        const extra = Object.keys(v).filter((k) => !/^\d+$/.test(k));
        if (!extra.length) return items;
        const out: Record<string, unknown> = { __array: items };
        for (const k of extra) out[k] = snap((v as Any)[k], depth + 1);
        return out;
    }
    const keys = Object.keys(v);
    const out: Record<string, unknown> = {};
    if (keys.length > 1) out.__order = keys.join('|');
    for (const k of keys) out[k] = snap((v as Any)[k], depth + 1);
    return out;
}

function hashString(s: string): number {
    let h = 17;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return h >>> 0;
}

const CRIT_POOL = ['DamageReductionReduced', 'DamageReductionReduced', 'DamageReductionRemoved', 'ReducedArcs', 'ArmorReduced', 'ArmorReduced', 'ContainmentBreach',
    'OutputHalved', 'ForcedOfflineOneTurn', 'TendrilDestroyed', 'OutputReduced1', 'OutputReduced2', 'GunLost', 'GunLost', 'PenaltyToHit', 'ReducedIniative',
    'FieldFluctuations', 'HalfEfficiency', 'AmmoExplosion', 'ForcedOfflineForTurns', 'Sabotage', 'tmphitreduction', 'DockedFighter', 'UnknownCrit', 'ControlsStuck'];
const COUNTS: Any[] = [0, 1, 1, 1, 2, 2, 3, 4, 5, 6, 9, 12, '2', '7', 'x', -1, null, 1.7, '3abc', true];
const PARAMS: Any[] = [undefined, 0, 1, 5, 40, 99, 100, 100, 101, 150, 299, 300, 301, 1000, '40', '120', 'x', -3, 2.6, null];
const CLASSES = ['Omega', 'Hyperion', 'Sentri', 'Thunderbolt', 'MineA', 'Rutarian'];
const SYS_NAMES = ['reactor', 'reactor', 'SubReactorUniversal', 'engine', 'scanner', 'weapon', 'weapon', 'shieldProjection', 'cnC', 'thruster', 'hangar', 'jumpEngine'];

function critMap(R: Rand, n = R.int(1, 5)): Any {
    const pick = R.next();
    if (pick < 0.08) return R.pick<Any>([undefined, null, {}, 0, 'GunLost']);
    const out: Any = R.chance(0.05) ? Object.create({ GunLost: 3, OutputHalved: 1 }) : {};
    for (let i = 0; i < n; i++) out[R.pick(CRIT_POOL)] = R.pick(COUNTS);
    if (R.chance(0.2)) out.DamageReductionReduced = R.pick(COUNTS);
    return out;
}
function paramMap(R: Rand): Any {
    if (R.chance(0.25)) return R.pick<Any>([undefined, null, {}]);
    const out: Any = { DamageReductionReduced: R.pick(PARAMS) };
    if (R.chance(0.3)) out[R.pick(CRIT_POOL)] = R.pick(PARAMS);
    return out;
}
function entry(R: Rand, withCrits: boolean): Any {
    if (R.chance(0.04)) return R.pick<Any>([null, 0, 'x']);
    const e: Any = {};
    if (R.chance(0.7)) e.d = R.pick<Any>([0, 1, 1, 2, 3, 5, 8, '2', '4', -1, 'x', 40, 2.5]);
    if (R.chance(0.25)) e.k = R.pick<Any>([0, 1, 1, '1', true, false]);
    if (withCrits && R.chance(0.45)) e.c = critMap(R);
    if (withCrits && R.chance(0.25)) e.p = paramMap(R);
    return e;
}

function makePayload(R: Rand, ship: Any): Any {
    const roll = R.next();
    if (roll < 0.12) return R.pick<Any>([undefined, null, 'x', 5, [], [], {}]);
    const ids = (ship.systems || []).filter((s: Any) => s).map((s: Any) => s.id);
    const bucket = (makeKey: () => Any, withCrits: boolean, asArray: boolean): Any => {
        const b: Any = asArray ? [] : {};
        for (let n = R.int(0, 5); n > 0; n--) b[makeKey()] = entry(R, withCrits);
        return b;
    };
    const ord = () => R.pick<Any>([1, 1, 2, 2, 3, 4, 5, 7, 9, '0', 'x']);
    const payload: Any = roll < 0.2 ? [] : {};
    if (!ship.flight && !ship.mine || R.chance(0.2)) payload.sys = bucket(() => (ids.length && R.chance(0.85) ? R.pick(ids) : R.pick([99, 'x', -1])), true, R.chance(0.2));
    if (ship.flight || R.chance(0.1)) payload.ftr = bucket(ord, true, R.chance(0.2));
    if (ship.mine || R.chance(0.08)) payload.mne = bucket(ord, R.chance(0.3), R.chance(0.2));
    if (R.chance(0.05)) payload.sys = R.pick<Any>([null, 'x', 3]);
    if (R.chance(0.04)) payload.extra = { 1: { d: 2 } };
    return payload;
}

function existingCrits(R: Rand): Any[] {
    return Array.from({ length: R.pick([0, 0, 1, 2, 3]) }, () => {
        const c: Any = { id: R.int(1, 99), phpclass: R.chance(0.05) ? R.pick<Any>([undefined, '']) : R.pick(CRIT_POOL), turn: R.pick<Any>([0, 0, 1, 3, '0']) };
        if (R.chance(0.7)) c.turnend = R.pick<Any>([0, 0, 2, 5, undefined]);
        if (R.chance(0.2)) c.preBattle = true;
        if (R.chance(0.15)) c.oneturn = R.pick<Any>([true, 1, false]);
        if (R.chance(0.1)) c.forInfo = true;
        if (R.chance(0.4)) c.param = R.pick(PARAMS);
        return c;
    });
}
function existingDamage(R: Rand): Any[] | undefined {
    if (R.chance(0.15)) return undefined;
    return Array.from({ length: R.pick([0, 0, 1, 2]) }, () => ({ id: R.int(1, 99), damage: R.int(1, 6), damageclass: R.pick(['PreGame', 'Standard', 'Plasma']) }));
}

function makeSystem(R: Rand, id: Any, name: string, location: Any): Any {
    const maxhealth = name === 'structure' ? R.pick<Any>([0, 1, 6, 20, 36, 36, '30']) : R.pick<Any>([0, 1, 2, 4, 6, 8, 8, 12, 20, '10']);
    const s: Any = { id, name, location, maxhealth };
    const dmg = existingDamage(R);
    if (dmg) s.damage = dmg;
    if (R.chance(0.8)) s.criticals = existingCrits(R);
    if (R.chance(0.2)) s.critData = { GunLost: 'Gun lost', OutputReduced1: 'Output -1' };
    if (R.chance(0.15)) s.destroyed = true;
    if (name !== 'structure' && R.chance(0.12)) s.survivesStructureDestruction = R.pick<Any>([true, 1, false]);
    if (name !== 'structure' && R.chance(0.15)) s.structureHomeLocation = R.pick<Any>([1, 2, 3, '2', [1, 2], [2, 3], [], null, [0]]);
    const mh = Number(maxhealth) || 0;
    s.fxDamage = R.pick<Any>([0, 0, 1, 3, mh - 1, mh, mh + 4, -2]);
    s.fxDestroyed = R.chance(0.15);
    return s;
}

function makeShip(R: Rand, index: number): Any {
    const type = R.pick(['ship', 'ship', 'ship', 'flight', 'flight', 'mine', 'mine']);
    const ship: Any = {
        id: R.chance(0.1) ? String(index) : index, name: `Ship ${index}`, userid: R.pick([0, 1, 1, 2, '0']),
        phpclass: R.chance(0.06) ? R.pick<Any>([undefined, '']) : R.pick(CLASSES)
    };
    if (type === 'ship') {
        const systems: Any[] = [];
        let id = R.chance(0.85) ? 0 : 1;
        const nextId = () => { const v = id++; return R.chance(0.06) ? String(v) : v; };
        const locs = [0, 1, 2, 3].filter((l) => l === 0 ? R.chance(0.92) : R.chance(0.7));
        for (const l of locs) systems.push(makeSystem(R, nextId(), 'structure', R.chance(0.05) ? String(l) : l));
        if (R.chance(0.85)) systems.push(makeSystem(R, nextId(), R.pick(['reactor', 'reactor', 'SubReactorUniversal']), 0));
        for (let k = R.int(2, 9); k > 0; k--) systems.push(makeSystem(R, nextId(), R.pick(SYS_NAMES), R.pick<Any>([0, 1, 2, 3, 4, '1'])));
        for (let k = systems.length - 1; k > 0; k--) if (R.chance(0.3)) { const j = R.int(0, k); [systems[k], systems[j]] = [systems[j], systems[k]]; }
        // Same-phpclass instances share arrays on the page: applyToShip must copy before writing.
        if (systems.length > 3 && R.chance(0.3)) systems[1].criticals = systems[2].criticals = systems[2].criticals || [];
        if (R.chance(0.08)) systems.splice(R.int(0, systems.length), 0, null);
        ship.systems = systems;
        if (R.chance(0.08)) ship.base = true;
    } else if (type === 'flight') {
        ship.flight = R.pick<Any>([true, true, 1]);
        ship.flightSize = R.pick<Any>([1, 2, 3, 3, 6, 6, 9, '4', '0', 0, undefined, 'x']);
        const n = R.pick([1, 1, 1, 2, 3, 6, 0]);
        const fighters: Any[] = [];
        const mh = R.pick<Any>([0, 6, 9, 10, 12, 12, '9']);
        for (let f = 0; f < n; f++) {
            const fighter = makeSystem(R, 1000 + f, 'fighter', 0);
            fighter.maxhealth = mh;
            if (R.chance(0.85)) fighter.systems = Array.from({ length: R.int(0, 3) }, (_, k) => (R.chance(0.08) ? null : makeSystem(R, 2000 + f * 10 + k, R.pick(['weapon', 'engine']), 0)));
            fighters.push(fighter);
        }
        if (R.chance(0.15)) fighters.unshift(null);
        ship.systems = R.chance(0.03) ? undefined : fighters;
    } else {
        ship.mine = true;
        ship.bulkBuy = R.pick<Any>([1, 2, 3, 3, 5, 10, '4', 0, -1, undefined, 'x']);
        if (R.chance(0.3)) { ship.flight = true; ship.flightSize = R.pick<Any>([1, 2, 6]); }
        const systems: Any[] = [];
        if (R.chance(0.2)) systems.push(null);
        if (R.chance(0.3)) systems.push(makeSystem(R, 0, 'weapon', 0));
        if (R.chance(0.9)) systems.push(makeSystem(R, systems.length, 'structure', 0));
        if (R.chance(0.3)) systems.push(makeSystem(R, systems.length, 'scanner', 0));
        ship.systems = systems;
    }
    ship.preBattleDamage = makePayload(R, ship);
    if (R.chance(0.1)) ship.preBattleCritSeen = R.pick<Any>(['x', { 'sys:1': ['GunLost'], 'ftr:0': 'x' }, null]);
    if (R.chance(0.1)) ship.preBattleHealthSeen = R.pick<Any>([{ 'sys:1': 3, 'ftr:2': '5', 'mne:3': 0 }, 7, null]);
    if (R.chance(0.3)) ship.preBattleCritDesc = { GunLost: 'Gun destroyed', OutputReduced1: 'Output -1', DamageReductionReduced: 'never used' };
    return ship;
}

/** One seeded server reply per phpclass/size key, built fresh on every delivery. */
function answerFor(seed: number, key: string): Any {
    const R = createRandom((seed * 7919) ^ hashString(key));
    const roll = R.next();
    if (roll < 0.1) return 'never';
    if (roll < 0.22) return { success: false, error: 'no such class' };
    if (roll < 0.3) return R.pick<Any>([null, undefined, 0]);
    if (roll < 0.36) return { success: true };
    const list = () => Array.from({ length: R.int(0, 5) }, () => R.pick(CRIT_POOL));
    const systems: Any = {};
    for (let id = 0; id < 14; id++) if (R.chance(0.7)) systems[id] = R.chance(0.1) ? { ssd: true } : { crits: list(), ssd: R.chance(0.15) };
    const fighters: Any = {};
    for (let o = 1; o <= 6; o++) if (R.chance(0.6)) fighters[o] = list();
    const meta: Any = {};
    for (const type of CRIT_POOL) {
        if (!R.chance(0.6)) continue;
        meta[type] = {
            label: R.chance(0.85) ? `${type} (${key})` : '', limit: R.pick<Any>([0, 1, 2, 3, '2', undefined, 7, -1]),
            param: type === 'DamageReductionReduced', transient: R.chance(0.2)
        };
    }
    const out: Any = { success: R.pick<Any>([true, true, 1]), systems, fighters, meta, all: [...list(), '', null as Any, 'GunLost'] };
    if (R.chance(0.1)) delete out.all;
    if (R.chance(0.08)) delete out.fighters;
    return out;
}

interface Spec { seed: number; ajax: 'yes' | 'none' | 'nofn'; gamedata: boolean; swm: boolean }

function makeFixture(spec: Spec) {
    const R = createRandom(spec.seed);
    const ships = Array.from({ length: R.int(6, 12) }, (_, i) => makeShip(R, i + 1));
    const gamedata: Any = { gamephase: R.pick([-2, -2, -2, 1]), ships: R.chance(0.8) ? ships : R.pick<Any>([undefined, { a: ships[0], b: null }]) };
    return { ships, gamedata };
}
type Fixture = ReturnType<typeof makeFixture>;

interface Pending { phpclass: Any; size: Any; cb: Any }

function makeCollaborators(fx: Fixture, spec: Spec) {
    const pending: Pending[] = [];
    const ajaxInterface: Any = spec.ajax === 'nofn' ? { getSystemCriticals: 'not a function' } : {
        getSystemCriticals: logged('ajax.getSystemCriticals', (phpclass: Any, size: Any, cb: Any) => { pending.push({ phpclass, size, cb }); })
    };
    const shipManager = { systems: { isDestroyed: logged('shipManager.systems.isDestroyed', (_ship: Any, s: Any) => !!(s && s.fxDestroyed)) } };
    const damageManager = { getDamage: logged('damageManager.getDamage', (_ship: Any, s: Any) => s.fxDamage) };
    const shipWindowManagerReact = { update: logged('shipWindowManagerReact.update', () => undefined) };
    const globals: Record<string, unknown> = { shipManager, damageManager };
    if (spec.ajax !== 'none') globals.ajaxInterface = ajaxInterface;
    if (spec.gamedata) globals.gamedata = fx.gamedata;
    if (spec.swm) globals.shipWindowManagerReact = shipWindowManagerReact;
    return { globals, pending };
}

const GLOBAL_KEYS = ['battleDamage', 'ajaxInterface', 'gamedata', 'shipWindowManagerReact', 'shipManager', 'damageManager'];

const MUTATORS = new Set(['get', 'setFlightCriticals', 'setEntry', 'setSystem', 'setFighter', 'setMine', 'setWholeEntry', 'setCriticals', 'critMemory',
    'rememberCriticals', 'rememberHealth', 'clear', 'onShipRebuilt', 'trimOrdinals', 'padOrdinals', 'applyToShip', 'cascadeStructure', 'revertShip', 'loadCatalogue']);

/** Weighted operation list for the random sequence. */
const OPS: [string, number][] = [
    ['critLimit', 3], ['isParamCritical', 2], ['sanitiseParam', 3], ['critLabel', 3], ['isTransientCritical', 2], ['catalogueKey', 2], ['catalogueFor', 2],
    ['loadCatalogue', 4], ['critMeta', 2], ['offerableCriticals', 5], ['survivesStructureDestruction', 3], ['get', 3], ['toPlainObject', 2], ['peek', 2],
    ['bucketName', 2], ['isFlightRef', 2], ['getEntry', 4], ['flightCritEntry', 3], ['setFlightCriticals', 4], ['setEntry', 6], ['isIndestructible', 2],
    ['systemById', 2], ['setSystem', 7], ['setFighter', 5], ['mineCount', 2], ['mineStructure', 2], ['mineMaxHealth', 2], ['mineHealth', 3], ['setMine', 5],
    ['mineSummary', 5], ['setWholeEntry', 4], ['setCriticals', 10], ['critMemory', 2], ['rememberCriticals', 3], ['healthMemory', 3], ['rememberHealth', 3],
    ['clear', 2], ['clone', 2], ['ordinalCount', 2], ['ordinalBucket', 2], ['onShipRebuilt', 6], ['trimOrdinals', 3], ['padOrdinals', 3], ['isEmpty', 2],
    ['contents', 2], ['filter', 3], ['fleetHasDamage', 2], ['applyToShip', 7], ['cascadeStructure', 2], ['revertShip', 2], ['findSystem', 2],
    ['sampleFighter', 2], ['fighterMaxHealth', 2], ['fighterHealth', 3], ['fighterCriticals', 2], ['fighterCriticalParams', 2], ['flightSummary', 3],
    ['survivingFighters', 2], ['survivingFlightSize', 2], ['summariseShip', 5], ['summariseSystem', 4], ['summariseCriticals', 4],
    ['#deliver', 6], ['#phase', 2], ['#resize', 3]
];
const OP_TOTAL = OPS.reduce((a, [, w]) => a + w, 0);

function kindFor(R: Rand, ship: Any): Any {
    if (R.chance(0.2)) return R.pick<Any>([0, 1, 2, 'sys', 'ftr', 'mne', undefined, '1', 3, null]);
    return ship && ship.mine ? 2 : ship && ship.flight ? 1 : 0;
}
function refFor(R: Rand, ship: Any, kind: Any): Any {
    const ords = () => R.pick<Any>([0, 1, 1, 2, 2, 3, 4, 5, 6, 7, 9, 10, '1', '2', '0', -1, 'x', undefined, 1.5]);
    const sysKind = !(kind === 1 || kind === 'ftr' || kind === 2 || kind === 'mne');
    const ids = ship && Array.isArray(ship.systems) ? ship.systems.filter((s: Any) => s).map((s: Any) => s.id) : [];
    if (sysKind && ids.length && R.chance(0.8)) return R.chance(0.1) ? String(R.pick(ids)) : R.pick(ids);
    return ords();
}
function allSystems(ship: Any): Any[] {
    const out: Any[] = [];
    if (!ship || !Array.isArray(ship.systems)) return out;
    for (const s of ship.systems) {
        if (!s) continue;
        out.push(s);
        if (Array.isArray(s.systems)) for (const x of s.systems) if (x) out.push(x);
    }
    return out;
}
function patch(R: Rand): Any {
    const r = R.next();
    if (r < 0.06) return R.pick<Any>([undefined, null, {}, Object.create({ d: 3 })]);
    const p: Any = {};
    if (r < 0.85) p.d = R.pick<Any>([0, 1, 1, 2, 3, 4, 5, 7, 8, 11, 12, 20, 35, 36, 50, '3', '9', -2, 'x', 2.7, null]);
    if (R.chance(0.35)) p.k = R.pick<Any>([0, 1, 1, true, false, '0']);
    if (R.chance(0.1)) { p.c = { GunLost: 1 }; p.extra = 1; }
    return p;
}

function argsFor(name: string, R: Rand, ship: Any, fx: Fixture, bd: Any): Any[] {
    const kind = kindFor(R, ship);
    const ref = refFor(R, ship, kind);
    const sys = () => { const all = allSystems(ship); return all.length && R.chance(0.92) ? R.pick(all) : R.pick<Any>([null, {}, { id: 5, name: 'x', maxhealth: '4', criticals: [] }]); };
    const type = () => R.chance(0.9) ? R.pick(CRIT_POOL) : R.pick<Any>([undefined, '', 'hasOwnProperty', null]);
    const payloadArg = () => R.chance(0.6) ? (ship && ship.preBattleDamage) : makePayload(R, ship || {});
    switch (name) {
        case 'critLimit': case 'isParamCritical': case 'critMeta': return [type()];
        case 'sanitiseParam': return [R.pick(PARAMS), R.chance(0.7) ? 'DamageReductionReduced' : type()];
        case 'critLabel': return [type(), R.pick<Any>([undefined, null, ship && ship.preBattleCritDesc, { GunLost: 'Gun lost!', ArmorReduced: '' }]), R.pick(PARAMS)];
        case 'isTransientCritical': return [R.chance(0.1) ? null : existingCrits(R)[0] ?? { oneturn: R.pick([0, 1]), turnend: R.pick([0, 3, undefined]) }];
        case 'loadCatalogue': return [ship, R.pick<Any>([logged('onLoaded', () => undefined), logged('onLoaded', () => undefined), undefined, 'x'])];
        case 'offerableCriticals': return [ship, kind, ref, R.pick<Any>([false, true, true, 1, undefined])];
        case 'survivesStructureDestruction': return [ship, sys()];
        case 'toPlainObject': return [R.pick<Any>([[1, null, 3], { a: 1, b: null, c: undefined }, null, 'str', 5, payloadArg(), Object.assign([4, , 6], { sys: { 1: { d: 1 } } })])];
        case 'bucketName': return [kind];
        case 'isFlightRef': return R.chance(0.5) ? [R.pick<Any>([1, 1, '1', 0, 'ftr']), R.pick<Any>([0, '0', 0.4, ' 0', 1, -0])] : [kind, ref];
        case 'getEntry': return [ship, kind, ref];
        case 'setFlightCriticals': return [ship, critMap(R), paramMap(R)];
        case 'setEntry': return [ship, kind, ref, patch(R)];
        case 'isIndestructible': { const r = allSystems(ship).filter((x: Any) => x.name === 'reactor' || x.name === 'SubReactorUniversal'); return [r.length && R.chance(0.4) ? R.pick(r) : sys()]; }
        case 'systemById': case 'findSystem': return [ship, ref];
        case 'setSystem': return [ship, R.chance(0.8) ? refFor(R, ship, 0) : ref, patch(R)];
        case 'setFighter': case 'setMine': return [ship, refFor(R, ship, name === 'setMine' ? 2 : 1), patch(R)];
        case 'mineHealth': case 'fighterHealth': case 'fighterCriticals': case 'fighterCriticalParams': return [ship, refFor(R, ship, 1)];
        case 'setWholeEntry': return [ship, kind, ref, R.pick<Any>([undefined, null, {}, entry(R, true), entry(R, false), { d: 2 }])];
        case 'setCriticals': return [ship, kind, R.chance(0.2) && kind === 1 ? R.pick<Any>([0, '0']) : ref, critMap(R), paramMap(R)];
        case 'critMemory': return [ship, kind, ref];
        case 'rememberCriticals': return [ship, kind, ref, R.pick<Any>([undefined, [], ['GunLost', 'GunLost', '', null, 'ArmorReduced'], [R.pick(CRIT_POOL), R.pick(CRIT_POOL)]])];
        case 'healthMemory': return [ship, kind, ref];
        case 'rememberHealth': return [ship, kind, ref, R.pick<Any>([0, 1, 3, 7, '5', -1, 'x', undefined, 12])];
        case 'clone': case 'isEmpty': case 'contents': return [payloadArg()];
        case 'filter': return [payloadArg(), R.pick<Any>([true, false, 1, undefined]), R.pick<Any>([true, false, 1, undefined])];
        case 'onShipRebuilt': {
            const now = bd.ordinalCount(ship);
            return [ship, R.pick<Any>([now, now, undefined, null, 1, 2, 3, 6, 9, '3', 'x', 0, typeof now === 'number' ? now + 2 : 4])];
        }
        case 'trimOrdinals': return [ship, R.pick<Any>([0, 1, 1, 2, 3, '2', -1, 'x', undefined])];
        case 'padOrdinals': return [ship, R.pick<Any>([0, 1, 1, 2, 3, '1', undefined, 'x']), R.pick<Any>([1, 2, 3, 4, 6, 9, '5', undefined])];
        case 'fleetHasDamage': return [];
        case 'summariseShip': return [ship, R.pick<Any>([undefined, null, { includeTransient: true }, { includeTransient: false }, { includeTransient: 1 }])];
        case 'summariseSystem': return [ship, sys(), R.pick<Any>([true, false, undefined, 1]), R.pick<Any>([undefined, { includeTransient: true }])];
        case 'summariseCriticals': return [sys(), R.pick<Any>([undefined, { includeTransient: true }, { includeTransient: 0 }])];
        default: return [ship];
    }
}

/** The object's caches, after every step. */
const cacheSnap = (bd: Any) => ({ requests: Object.keys(bd.catalogueRequests), catalogues: Object.keys(bd.catalogues), index: Object.keys(bd.critMetaIndex).length });

function runSteps(bd: Any, fx: Fixture, spec: Spec, env: Env, pending: Pending[]) {
    const R = createRandom(spec.seed * 31 + 11);
    const step = (name: string, args: unknown[], edge = false) => {
        const out = outcome(() => snap(bd[name](...args)));
        env.log.push(['step', name, summarise(args), out, edge]);
        return out;
    };

    // Edge values: missing / null / empty arguments.
    const methods = Object.keys(bd).filter((k) => typeof bd[k] === 'function');
    for (const m of methods) {
        for (const args of [[], [null], [null, null, null, null], [{}], [{}, {}, {}, {}], [{ systems: [] }, 0, '0', {}], [{ systems: [null], flight: true, flightSize: 2 }, 1, 0, { d: 1 }],
            [{ phpclass: 'Edge', systems: {} }, 'ftr', 1, { GunLost: 2 }, {}]]) step(m, args, true);
    }

    const deliver = () => {
        if (!pending.length) { env.log.push(['deliver-none']); return; }
        const [req] = pending.splice(R.int(0, pending.length - 1), 1);
        const key = `${req!.phpclass}/${req!.size}`;
        const answer = answerFor(spec.seed, key);
        if (answer === 'never') { env.log.push(['lost', key]); return; }
        env.log.push(['deliver', key, outcome(() => req!.cb(answer))]);
    };

    const ships = fx.ships;
    for (let k = 0; k < 700; k++) {
        const ship = R.chance(0.97) ? R.pick(ships) : R.pick<Any>([null, undefined, {}, { systems: null }, { flight: true, flightSize: 3, systems: [] }]);
        let roll = R.next() * OP_TOTAL;
        let name = OPS[0]![0];
        for (const [n, w] of OPS) { if ((roll -= w) < 0) { name = n; break; } }
        if (name === '#deliver') { deliver(); env.log.push(['cache', cacheSnap(bd)]); continue; }
        if (name === '#phase') { fx.gamedata.gamephase = R.pick([-2, -2, 1, 3]); env.log.push(['phase', fx.gamedata.gamephase]); continue; }
        if (name === '#resize') {
            if (!ship || !(ship.flight || ship.mine)) continue;
            const before = bd.ordinalCount(ship);
            if (ship.mine) ship.bulkBuy = R.pick<Any>([1, 2, 3, 5, '2', 0, 8]); else ship.flightSize = R.pick<Any>([1, 2, 3, 6, 9, '2', 0]);
            step('onShipRebuilt', [ship, R.chance(0.9) ? before : R.pick<Any>([undefined, null])]);
            env.log.push(['ship', snap(ship)]);
            continue;
        }
        step(name, argsFor(name, R, ship, fx, bd));
        if (MUTATORS.has(name) && ship && typeof ship === 'object') env.log.push(['ship', snap(ship)]);
        env.log.push(['cache', cacheSnap(bd)]);
    }
    // Everything still queued arrives (or is lost), then a last preview and summary of every ship.
    while (pending.length) deliver();
    for (const ship of ships) {
        step('applyToShip', [ship]);
        step('summariseShip', [ship, { includeTransient: true }]);
        step('summariseShip', [ship]);
        step('contents', [ship.preBattleDamage]);
    }
    step('fleetHasDamage', []);
}

interface Result { log: unknown[]; state: unknown; shape: unknown }

const finalState = (fx: Fixture, bd: Any) => snap({ ships: fx.ships, catalogues: bd.catalogues, requests: bd.catalogueRequests, index: bd.critMetaIndex, phase: fx.gamedata.gamephase });

function runLegacy(spec: Spec): Result {
    const env: Env = { log: [] };
    active = env;
    const fx = makeFixture(spec);
    const { globals, pending } = makeCollaborators(fx, spec);
    const W: LegacyWorld = createLegacyWorld(['client/battleDamage.js'], globals);
    const bd = W.battleDamage;
    const shape = { keys: forInKeys(bd), plain: toPlain(bd) };
    runSteps(bd, fx, spec, env, pending);
    return { log: env.log, state: finalState(fx, bd), shape };
}

function runTs(spec: Spec): Result {
    const env: Env = { log: [] };
    active = env;
    const fx = makeFixture(spec);
    const { globals, pending } = makeCollaborators(fx, spec);
    const w = window as Any;
    const g = globalThis as Any;
    const saved = new Map<string, PropertyDescriptor | undefined>();
    for (const k of GLOBAL_KEYS) { saved.set('w:' + k, Object.getOwnPropertyDescriptor(w, k)); saved.set('g:' + k, Object.getOwnPropertyDescriptor(g, k)); }
    try {
        for (const k of GLOBAL_KEYS) {
            for (const obj of [w, g]) {
                if (k in globals) Object.defineProperty(obj, k, { value: globals[k], configurable: true, writable: true, enumerable: true });
                else delete obj[k];
            }
        }
        loadPortedFiles(['client/battleDamage.js'], window);
        const bd = w.battleDamage;
        const shape = { keys: forInKeys(bd), plain: toPlain(bd) };
        runSteps(bd, fx, spec, env, pending);
        return { log: env.log, state: finalState(fx, bd), shape };
    } finally {
        for (const k of GLOBAL_KEYS) {
            for (const [obj, tag] of [[w, 'w:'], [g, 'g:']] as const) {
                const d = saved.get(tag + k);
                if (d) Object.defineProperty(obj, k, d); else delete obj[k];
            }
        }
    }
}

const SPECS: Spec[] = Array.from({ length: Number(process.env.BD_N || 40) }, (_, i) => ({
    seed: 7001 + i * 53, ajax: (['yes', 'yes', 'yes', 'yes', 'none', 'yes', 'nofn', 'yes'] as const)[i % 8]!, gamedata: i % 9 !== 4, swm: i % 5 !== 2
}));

const allLegacyLog: Any[] = [];

describe('client/battleDamage.js (window.battleDamage)', () => {
    it('publishes the same members, in the same order, with the same values', () => {
        const legacy = runLegacy(SPECS[0]!);
        const ts = runTs(SPECS[0]!);
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).keys.length).toBe(79);
    });

    describe.each(SPECS.map((s) => [`seed ${s.seed} (ajax ${s.ajax}${s.gamedata ? '' : ', no gamedata'}${s.swm ? '' : ', no shipWindowManagerReact'})`, s] as const))('%s', (_label, spec) => {
        it('gives the same results, call logs and final fleet and cache state', () => {
            const legacy = runLegacy(spec);
            const ts = runTs(spec);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((e, i) => expect([i, e]).toEqual([i, legacy.log[i]]));
            expect(ts.state).toEqual(legacy.state);
            for (const e of legacy.log as Any[]) allLegacyLog.push(e);
        });
    });

    it('guards: every method is called often, reaches several answers, and mostly does not throw', () => {
        const steps = allLegacyLog.filter((e) => e[0] === 'step' && !e[4]);
        const stats = new Map<string, { n: number; t: number; f: number; threw: number; values: Set<string> }>();
        for (const e of steps) {
            const st = stats.get(e[1]) ?? { n: 0, t: 0, f: 0, threw: 0, values: new Set<string>() };
            st.n++;
            if ('threw' in e[3]) st.threw++;
            else {
                if (e[3].ok === true) st.t++;
                if (e[3].ok === false) st.f++;
                st.values.add(JSON.stringify(e[3].ok ?? null).slice(0, 400));
            }
            stats.set(e[1], st);
        }
        if (process.env.BD_STATS) {
            console.info([...stats].map(([m, s]) => `${m} n=${s.n} t=${s.t} f=${s.f} threw=${s.threw} vals=${s.values.size}`).join('\n'));
            const msgs = new Map<string, number>();
            for (const e of steps) if ('threw' in e[3]) { const k = `${e[1]}: ${e[3].threw}`; msgs.set(k, (msgs.get(k) ?? 0) + 1); }
            console.info([...msgs].sort((x, y) => y[1] - x[1]).slice(0, 30).map(([k, n]) => `THROW ${n} ${k}`).join('\n'));
        }
        expect.soft(steps.length).toBeGreaterThan(15000);
        const W = createLegacyWorld(['client/battleDamage.js']);
        const methods = Object.keys(W.battleDamage).filter((k) => typeof W.battleDamage[k] === 'function');
        for (const m of methods) expect.soft(stats.get(m)?.n ?? 0, m).toBeGreaterThanOrEqual(m === 'fleetHasDamage' ? 60 : 100);
        const BOOLEAN = ['isParamCritical', 'isTransientCritical', 'survivesStructureDestruction', 'isFlightRef', 'isIndestructible', 'onShipRebuilt', 'trimOrdinals',
            'padOrdinals', 'isEmpty', 'fleetHasDamage'];
        for (const m of BOOLEAN) {
            expect.soft(stats.get(m)!.t, `${m} true`).toBeGreaterThanOrEqual(m === 'fleetHasDamage' ? 15 : 10);
            expect.soft(stats.get(m)!.f, `${m} false`).toBeGreaterThanOrEqual(10);
        }
        const VOID = ['rememberHealth', 'clear', 'applyToShip', 'cascadeStructure', 'revertShip'];
        for (const m of methods.filter((x) => !BOOLEAN.includes(x) && !VOID.includes(x))) {
            expect.soft(stats.get(m)!.values.size, `${m} distinct answers`).toBeGreaterThanOrEqual(['bucketName', 'ordinalBucket', 'fighterCriticalParams'].includes(m) ? 3 : 4);
        }
        // survivingFighters/summarise on a null system throw by design (no null check); the rest seldom.
        const THROWY: Record<string, number> = { summariseCriticals: 0.15, summariseSystem: 0.15 };
        for (const m of methods) expect.soft(stats.get(m)!.threw / stats.get(m)!.n, `${m} throw rate`).toBeLessThan(THROWY[m] ?? 0.1);

        const okOf = (m: string) => steps.filter((e) => e[1] === m && 'ok' in e[3]).map((e) => e[3].ok);
        const text = (v: unknown) => JSON.stringify(v);
        // Limits and clamps.
        expect.soft(okOf('critLimit').filter((v) => v === 5).length, 'MAX_CRIT_COUNT default').toBeGreaterThanOrEqual(20);
        expect.soft(okOf('critLimit').filter((v) => v === 1).length, 'CRIT_LIMITS / meta 1').toBeGreaterThanOrEqual(20);
        expect.soft(okOf('critLimit').filter((v) => v === 10 || v === '2' || v === 7 || v === 3).length, 'other limits').toBeGreaterThanOrEqual(20);
        expect.soft(okOf('sanitiseParam').filter((v) => v === 100).length, 'param clamped to 100').toBeGreaterThanOrEqual(20);
        expect.soft(okOf('sanitiseParam').filter((v) => v === 300 || v === 299).length, 'MAX_CRIT_PARAM').toBeGreaterThanOrEqual(3);
        expect.soft(okOf('sanitiseParam').filter((v) => v === 0).length, 'param none').toBeGreaterThanOrEqual(20);
        const crits = okOf('setCriticals').map(text);
        expect.soft(crits.filter((t) => t.includes('"GunLost":5')).length, 'count clamp 5').toBeGreaterThanOrEqual(5);
        expect.soft(crits.filter((t) => t.includes('"ArmorReduced":9')).length, 'ArmorReduced 9 kept (limit 10)').toBeGreaterThanOrEqual(3);
        expect.soft(crits.filter((t) => t.includes('"DamageReductionReduced":100')).length, 'param collapse').toBeGreaterThanOrEqual(5);
        expect.soft(crits.filter((t) => t.includes('"OutputHalved":1')).length, 'flag limit 1').toBeGreaterThanOrEqual(5);
        const caps = [...okOf('setSystem'), ...okOf('setFighter'), ...okOf('setMine')].map(text);
        expect.soft(caps.filter((t) => t.includes('"k":1')).length, 'destroyed system').toBeGreaterThanOrEqual(10);
        // Ordinals and flights.
        expect.soft(okOf('flightCritEntry').filter((v) => v !== null).length, 'flight union').toBeGreaterThanOrEqual(20);
        expect.soft(okOf('setFlightCriticals').filter((v) => v !== null).length, 'flight write').toBeGreaterThanOrEqual(20);
        expect.soft(okOf('flightSummary').filter((v) => v.percent < 100 && v.percent > 0).length, 'damaged flight').toBeGreaterThanOrEqual(20);
        expect.soft(okOf('mineSummary').filter((v) => v.remaining < v.total).length, 'damaged mines').toBeGreaterThanOrEqual(20);
        expect.soft(okOf('offerableCriticals').filter((v) => v.length > 0).length, 'offered crits').toBeGreaterThanOrEqual(50);
        // Catalogue traffic: requests, all four reply kinds, repaint on arrival, cache hits.
        const deliveries = allLegacyLog.filter((e) => e[0] === 'deliver');
        expect.soft(deliveries.length, 'deliveries').toBeGreaterThanOrEqual(80);
        expect.soft(allLegacyLog.filter((e) => e[0] === 'lost').length, 'lost replies').toBeGreaterThanOrEqual(5);
        for (const ev of ['ajax.getSystemCriticals', 'onLoaded', 'shipWindowManagerReact.update', 'shipManager.systems.isDestroyed', 'damageManager.getDamage']) {
            expect.soft(allLegacyLog.filter((e) => e[0] === ev).length, ev).toBeGreaterThanOrEqual(20);
        }
        expect.soft(okOf('loadCatalogue').filter((v) => v && typeof v === 'object').length, 'cache hit').toBeGreaterThanOrEqual(30);
        expect.soft(okOf('critLabel').filter((v) => typeof v === 'string' && v.includes('/')).length, 'meta label').toBeGreaterThanOrEqual(10);
        // Previews: pre-battle damage written, systems destroyed, structure cascade.
        const shipsAfter = allLegacyLog.filter((e) => e[0] === 'ship').map((e) => text(e[1]));
        expect.soft(shipsAfter.filter((t) => t.includes('"damageclass":"PreGame"')).length, 'preview damage').toBeGreaterThanOrEqual(100);
        expect.soft(shipsAfter.filter((t) => t.includes('"preBattle":true')).length, 'preview crits').toBeGreaterThanOrEqual(100);
        expect.soft(okOf('onShipRebuilt').filter((v) => v === true).length, 'resize discarded').toBeGreaterThanOrEqual(10);
        // Summaries of live ships.
        const sums = okOf('summariseShip').map(text);
        for (const b of ['"sys"', '"ftr"', '"mne"', '"k":1', '"p"']) expect.soft(sums.filter((t) => t.includes(b)).length, `summary ${b}`).toBeGreaterThanOrEqual(10);
    });
});
