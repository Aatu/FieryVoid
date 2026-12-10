/**
 * Legacy vs TS harness for the system and weapon CLASS files (client/model/system/*.js, model/weapon/*.js):
 * flat scripts of constructor functions that subclass the model's ShipSystem/Weapon/Ballistic.
 *
 * Both worlds load the model core and the class files in page order. The legacy world runs every file in
 * a vm sandbox; the TS world loads the PORTED ones with loadPortedFiles (into the test's own global, as the
 * page does) and runs the still-legacy ones after them with vm.runInThisContext, like the ts-mode bundle.
 *
 * A scenario, per class file under test and seed:
 *   - the prototype shape of every class the file defines (own names, enumerability, function names,
 *     for...in keys, parent);
 *   - three ships built through the real Ship and SystemFactory from seeded system JSON named after the
 *     file's classes;
 *   - every class constructed from seeded JSON, then every OWN prototype method called twice in a seeded
 *     order, with arguments chosen by parameter NAME (target/shooter/ship -> ships, weapon/system -> systems,
 *     fireOrders -> orders, amount/distance/mode -> numbers ...);
 *   - after each call: the outcome (result or thrown error), the instance's own state, the call log.
 * Collaborators (shipManager, weaponManager, webglScene, confirm, emStorm) are recorders answering from a
 * seeded hash of the call, so both worlds get the same answers and their logs compare entry by entry;
 * gamedata is a small object with the fixture's ships; mathlib keeps its pure functions and answers the
 * distance from the hash.
 */
import fs from 'node:fs';
import vm from 'node:vm';
import { vi } from 'vitest';
import { mathlib as tsMathlib } from '../../../source/public/client-ts/mathlib';
import { Cube } from '../../../source/public/client-ts/model/hexagon/Cube';
import { Offset } from '../../../source/public/client-ts/model/hexagon/Offset';
import { loadPortedFiles, portedFileLoaders } from '../../../source/public/client-ts/publish';
import { createLegacyWorld, LEGACY_DIR, type LegacyWorld } from './legacyWorld';
import { legacySource } from './legacyFixes';
import { forInKeys, outcome as plainOutcome, toPlain } from './plain';
import { createRecorder, summarise } from './recorder';
import { createRandom } from './random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export const MODEL_FILES = ['client/model/ship.js', 'client/model/shipSystem.js', 'client/model/systemFactory.js'];
// Class files the model itself needs at call time, so every world loads them (every page does):
// Weapon.updateFiringModeData / changeFiringMode read AntimatterWeapon bare.
const ALWAYS = ['client/model/weapon/antimatter.js'];

/** Page order (game.php) of the class files these tests may load. */
export const CLASS_FILE_ORDER = [
    'client/model/system/baseSystems.js', 'client/model/system/defensive.js', 'client/model/weapon/ammo.js',
    'client/model/weapon/ammoWeapons.js', 'client/model/weapon/laser.js', 'client/model/weapon/particle.js',
    'client/model/weapon/matter.js', 'client/model/weapon/plasma.js', 'client/model/weapon/special.js',
    'client/model/weapon/supportWeapons.js', 'client/model/weapon/torpedo.js', 'client/model/weapon/pulse.js',
    'client/model/weapon/electromagnetic.js', 'client/model/weapon/aoe.js', 'client/model/weapon/molecular.js',
    'client/model/weapon/antimatter.js', 'client/model/weapon/gravitic.js', 'client/model/weapon/missile.js',
    'client/model/weapon/ion.js', 'client/model/weapon/customs.js', 'client/model/weapon/customSW.js',
    'client/model/weapon/customNexus.js', 'client/model/weapon/customDevelopment.js', 'client/model/weapon/customEscalation.js',
    'client/model/weapon/customBSG.js', 'client/model/weapon/customTrek.js', 'client/model/weapon/customCW.js'
];

const sources = new Map<string, string>();
const source = (file: string) => {
    if (!sources.has(file)) sources.set(file, legacySource(file)); // with this branch's fixes (support/legacyFixes.ts)
    return sources.get(file)!;
};

/** Global names a flat legacy file defines at its top level, in order (function declarations and vars). */
export function topLevelNames(file: string): string[] {
    const src = source(file).replace(/\/\*[\s\S]*?\*\//g, '');
    const out: string[] = [];
    for (const m of src.matchAll(/^(?:var|function)\s+([\w$]+)/gm)) if (!out.includes(m[1]!)) out.push(m[1]!);
    return out;
}

/** Stable small hash of anything summarised, for seeded collaborator answers. */
/**
 * outcome(), minus one realm artefact: V8 leaves the key out of "Cannot set/read properties of undefined (setting
 * '#<Object>')" when the key object comes from another realm (the legacy world runs in a vm context, the harness's
 * arguments come from this one). In a page both run in one realm, so the suffix is dropped before comparing.
 */
function outcome(fn: () => unknown): Record<string, unknown> {
    const r = plainOutcome(fn) as Record<string, unknown>;
    if (typeof r.threw === 'string') r.threw = r.threw.replace(/ \((setting|reading) '#<\w+>'\)$/, '');
    return r;
}

function hash(seed: number, text: string): number {
    let h = seed | 0;
    for (let i = 0; i < text.length; i++) h = (Math.imul(h, 31) + text.charCodeAt(i)) | 0;
    return Math.abs(h);
}

function answers(seed: number) {
    const h = (path: string, args: unknown[]) => hash(seed, path + JSON.stringify(summarise(args)));
    const num = (path: string, mod: number) => (...args: unknown[]) => h(path, args) % mod;
    const flag = (path: string, p: number) => (...args: unknown[]) => h(path, args) % 100 < p;
    return {
        'shipManager.power.getBoost()': num('getBoost', 3),
        'shipManager.power.isOffline()': flag('isOffline', 15),
        'shipManager.power.isOverloading()': flag('isOverloading', 30),
        'shipManager.systems.getOutput()': num('getOutput', 6),
        'shipManager.systems.getOutputNoBoost()': num('getOutputNoBoost', 5),
        'shipManager.systems.isDestroyed()': flag('sysDestroyed', 10),
        'shipManager.systems.getRemainingHealth()': num('remainingHealth', 8),
        // a seeded hex per ship (TransverseDrive's arc check, distances)
        'shipManager.getShipPosition()': (ship: Any) => {
            const v = h('pos', [ship?.id]);
            return { q: (v % 9) - 4, r: ((v >> 4) % 9) - 4, x: (v % 9) - 4, y: ((v >> 4) % 9) - 4, distanceTo: (o: Any) => h('dist', [ship?.id, o?.x, o?.y]) % 12 };
        },
        // turns (0-8, against gamedata.turn 1-8), power, damage and flags the system code branches on (baseSystems.js)
        'shipManager.getTurnPlaced()': num('turnPlaced', 9),
        'shipManager.isDisabled()': flag('isDisabled', 15),
        'shipManager.hasSpecialAbility()': flag('specialAbility', 30),
        'shipManager.systems.getScannerList()': (ship: Any) => Object.values(ship?.systems ?? {}).filter((x: Any) => x && /scanner|elint/i.test(String(x.name))),
        'shipManager.getShipHeadingAngle()': (...args: unknown[]) => (h('heading', args) % 6) * 60,
        'shipManager.getTurnDeployed()': num('turnDeployed', 9),
        'shipManager.power.getReactorPower()': (...args: unknown[]) => h('reactor', args) % 9 - 2,
        'shipManager.power.countBoostPowerUsed()': num('boostUsed', 4),
        'shipManager.power.getVortexUpkeepReserved()': num('vortexUpkeep', 3),
        'shipManager.power.isBoosted()': flag('isBoosted', 40),
        'shipManager.power.isOfflineOnTurn()': flag('offlineOnTurn', 20),
        'shipManager.systems.getTotalDamage()': num('totalDamage', 5),
        'shipManager.movement.isLegacyJumpEngine()': flag('legacyJump', 30),
        'shipManager.isTargetable()': flag('targetable', 70),
        'shipManager.isDetectedByAnyEnemy()': flag('detectedByEnemy', 50),
        'weaponManager.shipHasFiringOrder()': flag('shipFiring', 40),
        'ew.getAllEWExceptDEW()': num('ewExceptDew', 7),
        // real lookups on the ship's own systems
        'shipManager.systems.getSystemByName()': (ship: Any, name: Any) => Object.values(ship?.systems ?? {}).find((x: Any) => x && x.name?.toLowerCase() === String(name).toLowerCase()) ?? null,
        'shipManager.systems.getStructureSystem()': (ship: Any, loc: Any) => Object.values(ship?.systems ?? {}).find((x: Any) => x && x.name === 'structure' && x.location == loc) ?? null,
        // the ship's systems with that class name (ShadingField looks up its siblings)
        'shipManager.systems.getSystemListByName()': (ship: Any, name: Any) => Object.values(ship?.systems ?? {}).filter((x: Any) => x && x.name?.toLowerCase() === String(name).toLowerCase()),
        'shipManager.systems.getSystem()': (ship: Any, id: Any) => (ship && ship.systems ? ship.systems[id] : undefined),
        'shipManager.isDestroyed()': flag('isDestroyed', 10),
        'shipManager.criticals.hasCritical()': num('hasCritical', 2),
        'shipManager.criticals.countCriticalOnTurn()': num('countCrit', 2),
        'weaponManager.canWeaponCall()': flag('canWeaponCall', 70),
        'weaponManager.calculateHitChange()': (...args: unknown[]) => ({ hitChance: h('hitChance', args) % 120 }),
        'weaponManager.isLoaded()': flag('isLoaded', 70),
        'weaponManager.isOnWeaponArc()': flag('onArc', 60),
        'weaponManager.isResolvedFireOrder()': flag('resolved', 30),
        'weaponManager.stripPairingSuffix()': (s: Any) => (typeof s === 'string' ? s.replace(/-.*$/, '') : s),
        // The dialog answers at once with seeded values (die count = the input's max, set damage not always whole blocks).
        'confirm.askForMultipleValues()': (header: unknown, inputs: Any, cb: Any) => {
            if (typeof cb === 'function' && Array.isArray(inputs)) cb(Object.fromEntries(inputs.map((inp: Any, k: number) => [inp.id, { value: inp.max ?? 1, extra: [0, 5, 6, 7, 13][h('amv', [k, inp.id]) % 5] }])));
        },
        'damageManager.getDamage()': num('getDamage', 4), // a number: a recorder answer here would be digested forever
        'emStorm.isEligible()': flag('emEligible', 60),
        'emStorm.isDeclared()': flag('emDeclared', 50)
    };
}

export interface ClassWorld { W: LegacyWorld; log: unknown[]; restore: () => void; timers: Any[] }

function makeGlobals(seed: number, log: unknown[], gamedata: Any) {
    const timers: Any[] = [];
    const make = createRecorder(log, answers(seed));
    const note = (name: string, args: unknown[]) => { log.push([name, summarise(args)]); };
    const mathlib = {
        ...tsMathlib,
        getDistanceBetweenShipsInHex: (a: Any, b: Any) => { note('mathlib.getDistanceBetweenShipsInHex', [a, b]); return hash(seed, `${a?.id}-${b?.id}`) % 5; }
    };
    return {
        // weaponManager and webglScene are game-only too: absent in a few seeds, as on the lobby
        shipManager: make('shipManager'), weaponManager: seed % 7 === 3 ? undefined : make('weaponManager'), webglScene: seed % 6 === 4 ? undefined : make('webglScene'),
        confirm: make('confirm'), damageManager: make('damageManager'), emStorm: seed % 3 === 0 ? undefined : make('emStorm'), mathlib, gamedata,
        // game-only globals: absent in some seeds, as on the lobby (legacy's bare read then throws a ReferenceError)
        ew: seed % 5 === 0 ? undefined : make('ew'),
        // the real (ported, stateless) hex classes: distances and bearings matter to the callers
        hexagon: seed % 5 === 0 ? undefined : { Offset, Cube },
        alert: (m: unknown) => note('alert', [m]),
        // Timers are queued; the scenario fires them after each method call (as the page would, once the call returns).
        setTimeout: (fn: Any, ms: unknown) => { note('setTimeout', [fn, ms]); timers.push(fn); return 42; },
        timers,
        // Stray page globals that some legacy methods read by mistake (a bare `weapon`/`ship`, e.g. TwinArray's
        // doMultipleFireOrders; on a page an element id can define them). Absent in most seeds, as on a real page.
        weapon: seed % 4 === 1 ? { id: 'stray weapon' } : undefined,
        ship: seed % 4 === 1 ? { id: 'stray ship', systems: { 1: { id: 1, name: 'strayParent' }, 2: { id: 2, name: 'strayParent' }, 3: { id: 3, name: 'strayParent' } } } : undefined
    };
}

function gamedataFor(seed: number, log: unknown[]): Any {
    const R = createRandom(seed * 13 + 5);
    const gd: Any = {
        turn: R.int(1, 8), gamephase: R.pick([1, 1, 2, 3, 4, -1]), ships: [] as Any[], selectedSystems: [] as Any[],
        rules: { initiativeCategories: R.pick([4, 6, 12]) },
        blockedHexes: R.pick([[], [{ q: 0, r: 0 }], [{ q: 1, r: -1 }, { q: -2, r: 2 }]]), // terrain hexes (asteroids etc.)
        // summarised: the id can be a whole ship (an argument the harness picked, e.g. a fire order's targetid), and a raw ship in the log is unprintable
        getShip: (id: Any) => { log.push(['gamedata.getShip', summarise(id)]); return gd.ships.find((s: Any) => s.id == id); },
        isMyOrTeamOneShip: (ship: Any) => { log.push(['gamedata.isMyOrTeamOneShip', ship?.id]); return hash(seed, `mine-${ship?.id}`) % 2 === 0; },
        // the rest of what the class files ask gamedata, answered from the seed and the arguments (logged)
        isMyShip: (ship: Any) => { log.push(['gamedata.isMyShip', ship?.id]); return hash(seed, `mine-${ship?.id}`) % 2 === 0; },
        isMyorMyTeamShip: (ship: Any) => { log.push(['gamedata.isMyorMyTeamShip', ship?.id]); return hash(seed, `team-${ship?.id}`) % 3 !== 0; },
        isEnemy: (target: Any, shooter: Any) => { log.push(['gamedata.isEnemy', target?.id, shooter?.id]); return target?.team !== undefined && target?.team !== shooter?.team; },
        isTerrain: (size: Any, userid: Any) => { log.push(['gamedata.isTerrain', summarise(size), summarise(userid)]); return size === 5 || userid === -5; },
        // every third seed views as a spectator (no team): the detection code then walks the slots
        slots: { 1: { playerid: 1, team: 1 }, 2: { playerid: 2, team: 2 } },
        getPlayerTeam: () => { log.push(['gamedata.getPlayerTeam']); return seed % 3 === 0 ? undefined : (seed % 2) + 1; },
        shipNameSpan: (ship: Any) => { log.push(['gamedata.shipNameSpan', ship?.id]); return `<span>${ship?.name}</span>`; }
    };
    return gd;
}

/** raw: the legacy files without this branch's fixes (legacyFixes.ts), for the fix tests. */
export function legacyClassWorld(seed: number, testedFiles: readonly string[], extraFiles: readonly string[] = [], raw = false): ClassWorld {
    const log: unknown[] = [];
    const gamedata = gamedataFor(seed, log);
    const globals: Record<string, unknown> = makeGlobals(seed, log, gamedata);
    for (const k of Object.keys(globals)) if (globals[k] === undefined) delete globals[k];
    const files = CLASS_FILE_ORDER.filter((f) => testedFiles.includes(f) || extraFiles.includes(f) || ALWAYS.includes(f));
    const W = createLegacyWorld([...MODEL_FILES, ...files], globals, raw);
    const timers = globals.timers as Any[];
    delete globals.timers;
    return { W, log, restore: () => undefined, timers };
}

/** The TS world: the test's own global. Ported files via loadPortedFiles, the rest run as classic scripts after. */
export function tsClassWorld(seed: number, testedFiles: readonly string[], extraFiles: readonly string[] = []): ClassWorld {
    const log: unknown[] = [];
    const gamedata = gamedataFor(seed, log);
    const g = makeGlobals(seed, log, gamedata);
    const w = window as Any;
    const saved: Record<string, unknown> = {};
    for (const k of ['shipManager', 'weaponManager', 'webglScene', 'confirm', 'emStorm', 'mathlib', 'gamedata', 'alert', 'weapon', 'ship', 'ew', 'hexagon', 'damageManager']) {
        saved[k] = w[k];
        if ((g as Any)[k] === undefined) delete w[k]; else w[k] = (g as Any)[k];
    }
    const timer = vi.spyOn(window, 'setTimeout').mockImplementation(g.setTimeout as Any);
    // what the files publish is removed again on restore, so one file's classes can't leak into the next test
    const existing = new Set(Object.keys(window));
    // Needed files that are themselves ported (a base class file, e.g. particle.js for pulse.js) load as TS, like the page.
    const ported = new Set(portedFileLoaders());
    const asTs = [...new Set([...testedFiles, ...ALWAYS, ...extraFiles.filter((f) => ported.has(f))])].filter((f) => CLASS_FILE_ORDER.includes(f));
    loadPortedFiles([...MODEL_FILES, ...asTs].sort(byPageOrder), window);
    for (const f of CLASS_FILE_ORDER.filter((x) => extraFiles.includes(x) && !ported.has(x))) vm.runInThisContext(source(f), { filename: f });
    return {
        W: w, log, timers: g.timers,
        restore: () => {
            timer.mockRestore();
            // (`var` globals of legacy scripts run in this realm can't be deleted; they are redefined on every load anyway)
            for (const k of Object.keys(window)) if (!existing.has(k) && Object.getOwnPropertyDescriptor(window, k)?.configurable) delete w[k];
            for (const k of Object.keys(saved)) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; }
        }
    };
}

function byPageOrder(a: string, b: string): number {
    const ia = MODEL_FILES.includes(a) ? MODEL_FILES.indexOf(a) - 10 : CLASS_FILE_ORDER.indexOf(a);
    const ib = MODEL_FILES.includes(b) ? MODEL_FILES.indexOf(b) - 10 : CLASS_FILE_ORDER.indexOf(b);
    return ia - ib;
}

// ------------------------------------------------------------------------------------------ digests

function ref(v: Any): unknown {
    return `#${v.constructor?.name}:${v.id}`;
}

export function digest(value: unknown, depth = 0): unknown {
    if (depth > 5) return '…';
    if (value === null || value === undefined || typeof value !== 'object') {
        return typeof value === 'function' ? `fn:${(value as Any).name}` : value;
    }
    if (Array.isArray(value)) return value.map((v) => digest(v, depth + 1));
    const v = value as Any;
    if (depth > 0 && v.id !== undefined && (v.name !== undefined || v.systems !== undefined)) return ref(v);
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(v)) out[k] = k === 'ship' ? (v.ship ? `#ship:${v.ship.id}` : v.ship) : digest(v[k], depth + 1);
    return out;
}

export function instanceState(sys: Any): unknown {
    if (!sys || typeof sys !== 'object') return sys;
    return { cls: sys.constructor?.name, forIn: forInKeys(sys), own: digest(sys) };
}

export function protoShape(ctor: Any): unknown {
    if (typeof ctor !== 'function') return `${typeof ctor}:${String(ctor)}`;
    const proto = ctor.prototype;
    if (!proto) return { name: ctor.name, length: ctor.length, noPrototype: true };
    const names = Object.getOwnPropertyNames(proto);
    return {
        name: ctor.name, length: ctor.length, names,
        // the constructor's own enumerable statics (ChromaticPulseDriver.MODE_PULSE...): classes pilot B
        statics: Object.keys(ctor).map((k) => `${k}=${JSON.stringify(toPlain((ctor as unknown as Record<string, unknown>)[k]))}`),
        // enumerable statics reached through the constructor's own prototype chain: an ES subclass inherits its
        // parent's (legacy's functions inherit none); the test drops the accepted ones (INHERITED_STATICS_OK)
        inheritedStatics: forInKeys(ctor).filter((k) => !Object.prototype.hasOwnProperty.call(ctor, k)),
        enumerable: names.filter((n) => Object.getOwnPropertyDescriptor(proto, n)!.enumerable),
        values: names.map((n) => {
            const d = Object.getOwnPropertyDescriptor(proto, n)!;
            const v = d.value;
            // a method's own name is not an outcome (legacy's assigned methods are anonymous, class methods named);
            // the constructor's name is (classes pilot B)
            return typeof v === 'function' ? `${n}=fn ${n === 'constructor' ? v.name : ''}/${v.length}` : `${n}=${JSON.stringify(toPlain(v))}`;
        }),
        forIn: forInKeys(proto),
        parent: Object.getPrototypeOf(proto)?.constructor?.name
    };
}

// ------------------------------------------------------------------------------------------ scenario

/** Parameter names of a function, from its source (types are gone in both worlds). */
export function paramNames(fn: Any): string[] {
    const src = Function.prototype.toString.call(fn);
    const m = src.match(/^[^(]*\(([^)]*)\)/);
    if (!m || !m[1]!.trim()) return [];
    return m[1]!.split(',').map((p) => p.trim().replace(/=.*$/, '').trim()).filter(Boolean);
}

export interface ClassFileStats {
    classes: number; shipSystems: number; constructed: number; ctorThrows: number; calls: number; callThrows: number; logEntries: number;
    methodsCalled: Set<string>; methodsOk: Set<string>;
}

export function newStats(): ClassFileStats {
    return { classes: 0, shipSystems: 0, constructed: 0, ctorThrows: 0, calls: 0, callThrows: 0, logEntries: 0, methodsCalled: new Set(), methodsOk: new Set() };
}

function systemJson(R: ReturnType<typeof createRandom>, id: number, name: string): Any {
    const modes = R.pick([[1], [1, 2], [1, 2, 3]]);
    const fc = () => [R.pick([null, 0, 2, 4]), R.pick([null, 1, 3, 5]), R.pick([null, 2, 4, 6])];
    const j: Any = {
        id, name, displayName: name, maxhealth: R.int(4, 30), armour: R.int(0, 5), output: R.int(0, 6), location: R.int(0, 4),
        firingMode: R.pick(modes), firingModes: Object.fromEntries(modes.map((m: number) => [m, R.pick(['Standard', 'Piercing', 'Raking', 'Sustained', 'Intercept'])])),
        data: { 'Fire control (fighter/med/cap)': '10/20/30', Damage: '1-10', ...(R.chance(0.7) ? { 'Weapon type': R.pick(['Particle', 'Pulse', 'Gravitic', 'Molecular']) } : {}) }, fireControl: fc(), range: R.int(3, 30), loadingtime: R.int(1, 4),
        turnsloaded: R.pick([0, 1, 1, 2, 3, 4]), guns: R.pick([1, 1, 2, 3, 4]), shots: R.int(1, 3), defaultShots: R.int(1, 2), intercept: R.int(0, 3),
        boostable: R.chance(0.5), maxBoostLevel: R.int(0, 3), boostEfficiency: R.int(0, 4), rangePenalty: R.pick([0.33, 0.5, 1]),
        rngNoPenalty: R.int(0, 8), rngNormalPenalty: R.int(6, 16), minDamage: R.int(1, 10), maxDamage: R.int(10, 30),
        active: R.chance(0.3), destroyed: R.chance(0.1), hasOverload: R.chance(0.3), overloadturns: R.int(0, 2),
        fireOrders: R.chance(0.4) ? Array.from({ length: R.pick([1, 1, 2, 3]) }, (_, k) => ({ id: id * 10 + k, targetid: R.pick([1, 2, 3]), shooterid: R.pick([1, 2, 3]), weaponid: id, firingMode: R.pick(modes), turn: R.int(1, 8), type: R.pick(['normal', 'normal', 'selfIntercept', 'intercept', 'ballistic']), shots: R.int(1, 3), resolution: R.int(0, 1), notes: R.pick(['', '', 'MTP|5|1|10', 'SCT|w:1', 'SCT|w:2|t:3']),
            x: R.int(-4, 4), y: R.int(-4, 4), rolled: R.chance(0.3) })) : [],
        power: R.chance(0.3) ? [{ type: R.int(1, 3), turn: R.int(1, 8), amount: R.int(0, 2) }] : [],
        criticals: R.chance(0.2) ? [{ phpclass: R.pick(['OutputReduced1', 'ReducedRange', 'GunLost']), turn: 1 }] : [],
        sustainedTarget: R.chance(0.2) ? { [R.pick([1, 2, 3])]: 1 } : [], ammunitionArray: R.chance(0.3) ? { 1: R.int(0, 5), 2: R.int(0, 5) } : undefined,
        individualNotes: R.chance(0.2) ? [R.int(0, 2)] : undefined, maxDice: R.pick([undefined, undefined, 0, 1, 2, 10]), startArc: R.pick([0, 300, 60, undefined]), endArc: R.pick([360, 60, 120, undefined]),
        // the server always sends the split-arc lists (Weapon::$startArcArray, default empty); TwinArray formats two arcs
        ...(R.chance(0.3) ? { startArcArray: [300, 120], endArcArray: [60, 240] } : { startArcArray: [], endArcArray: [] }),
        // a lower id only, so parent chains always end (real data has no cycles; code walks them with `while`)
        parentId: R.chance(0.15) && id > 1 ? R.int(1, Math.min(3, id - 1)) : undefined,
        // boost allocations some weapons keep on the instance (MinorThoughtPulsar)
        dmgBoost5: R.pick([undefined, 0, 5, 10]), shotBoost: R.pick([undefined, 0, 1]),
        // per-class allocations (CaptorMine and the other AoE weapons): null = not set by the player
        allocatedRanges: R.chance(0.5) ? { Capital: R.pick([null, 0, 1, 3]), Medium: R.pick([null, 2, 5]), Fighter: R.pick([null, 4]) } : undefined,
        allocatedShipTypes: R.chance(0.5) ? { Capital: R.pick([null, 0, 1, 3]), Fighter: R.pick([null, 2]) } : undefined,
        // hex-targeted weapons, ammo magazines (missile racks), per-mode power (Triad rack)
        hextarget: R.chance(0.2) || undefined,
        // magazines are keyed by firing-mode NAME (AmmoMagazine counts what the weapons' fire orders draw)
        ...(R.chance(0.6) ? { ammoCountArray: { Standard: R.int(0, 3), Piercing: R.int(0, 3), 1: R.int(0, 3) }, ammoUseArray: { Standard: R.int(0, 2), 1: R.int(0, 2) },
            ammoSizeArray: { Standard: 1, Piercing: 2, Raking: 1, Sustained: 1, Intercept: 1 }, remainingAmmo: R.pick([0, 3, 20]) } : {}),
        powerReqArray: R.chance(0.3) ? { 1: R.int(0, 3), 2: R.int(2, 6) } : undefined,
        checkAmmoMagazine: R.chance(0.5) || undefined, ballistic: R.chance(0.3) || undefined,
        // a proximity laser's launcher (special.js), with or without a targeted hex
        launcher: R.chance(0.4) ? { id: id + 1000, name: 'launcher', fireOrders: R.chance(0.6) ? [{ x: R.int(-5, 5), y: R.int(-5, 5) }] : [] } : undefined,
        // per-system state the server sends for baseSystems.js (self repair, Hyach specialists, Thirdspace presets)
        // detection by team (the Trek/stealth families), from the id so the random stream is unchanged
        detectedNew: [[1], [2], [1, 2], []][id % 4],
        priorityChanges: R.chance(0.6) ? (R.chance(0.5) ? {} : { 1: R.int(0, 3), 2: R.int(0, 9) }) : undefined,
        repairOrder: R.chance(0.5) ? [R.int(100, 110), R.int(100, 110)] : undefined,
        // SelfRepair's cursor: the server sends -1; never past the ship's systems (legacy's search would never end)
        currentlyDisplayedSystem: R.pick([-1, -1, -2, 0]),
        shieldPresets: R.chance(0.5) ? R.pick([['Forward', 'Aft', 'Port', 'Starboard'], ['Equal'], []]) : undefined,
        ...(R.chance(0.5) ? { allSpec: { Engine: 1, Sensor: 1, Weapon: 1 }, availableSpec: { Engine: R.int(0, 1), Sensor: R.int(0, 1) }, allocatedSpec: { Engine: R.pick([0, 1, null, '']) },
            specTotal: R.int(1, 3), specPertype: 1 } : {}),
        // PowerCapacitor's stored power, maximum and this turn's recharge flag (baseSystems.js, getTurnStartTopUp)
        ...(R.chance(0.7) ? { nominalOutput: R.int(0, 4), powerCurr: R.int(0, 12), powerMax: R.pick([undefined, null, 4, 8, 12]), rechargedThisTurn: R.chance(0.3) } : {})
    };
    for (const k of Object.keys(j)) if (j[k] === undefined) delete j[k];
    if (R.chance(0.3)) { j.rangeArray = Object.fromEntries(modes.map((m: number) => [m, R.int(3, 30)])); j.fireControlArray = Object.fromEntries(modes.map((m: number) => [m, fc()])); }
    return j;
}

/**
 * One scenario over the classes `file` defines. Returns the plain results; counts into `stats` when given.
 * Both worlds must be built from the same seed.
 */
export function classFileScenario(world: ClassWorld, file: string, seed: number, stats?: ClassFileStats): Record<string, unknown> {
    const { W, log } = world;
    const R = createRandom(seed * 101 + 7);
    const res: Record<string, unknown> = {};
    const names = topLevelNames(file);
    const classes = names.filter((n) => typeof W[n] === 'function' && W[n].prototype && W[n].prototype instanceof W.ShipSystem);
    res.globals = names.map((n) => `${n}:${typeof W[n]}`);
    res.shapes = names.map((n) => protoShape(W[n]));

    // Ships built through Ship + SystemFactory from systems named after this file's classes.
    // Each ship repeats a favourite class, weighted by how much code the class has (its own methods).
    // most standing orders are this turn's (code that reads orders usually filters on gamedata.turn)
    const thisTurn = (j: Any) => { for (const fo of j.fireOrders ?? []) if (R.chance(0.6)) fo.turn = W.gamedata.turn; };
    // the server sends firingMode only for weapons (ShipSystem.php has none): drop it from half the other systems
    const realistic = (j: Any, cls: string) => { thisTurn(j); if (!(W[cls].prototype instanceof W.Weapon) && R.chance(0.5)) delete j.firingMode; };
    const weighted = classes.flatMap((c) => Array(1 + Object.getOwnPropertyNames(W[c].prototype).length).fill(c) as string[]);
    let nextId = 100;
    const ships: Any[] = [];
    for (let s = 1; s <= 3; s++) {
        const sys: Any = {};
        const n = R.int(2, 9);
        const favourite = R.pick(weighted); // repeated, so per-ship pools (several of one class) form
        for (let i = 0; i < n; i++) {
            const cls = R.chance(0.5) ? favourite : R.pick(classes);
            // ids 0..n-1 per ship, as a real ship's systems array (contiguous from 0; SelfRepair walks it by index)
            nextId++;
            const j = systemJson(R, i, cls.charAt(0).toLowerCase() + cls.slice(1));
            realistic(j, cls);
            sys[j.id] = j;
        }
        const json: Any = { id: s, name: 'Ship ' + s, phpclass: 'Test' + s, faction: R.pick(['Abbai Matriarchate', 'Earth Alliance', 'Thirdspace', 'Narn Regime']),
            team: R.int(1, 2), flight: false, shipSizeClass: R.int(0, 3), phpclassHint: 'x', systems: sys, flightid: R.pick([1, 2, 3]),
            factionAge: R.pick([undefined, 1, 2, 3, 4]), gravitic: R.chance(0.2), spawned: R.pick([undefined, -1, 0, 1, 3]),
            movement: R.chance(0.8) ? [{ id: 1, type: 'start', turn: 1, value: 0, position: { q: R.int(-4, 4), r: R.int(-4, 4) }, facing: R.int(0, 5), heading: R.int(0, 5), speed: R.int(0, 8) }] : [] };
        const made = outcome(() => { ships.push(new W.Ship(json)); return null; });
        res['ship' + s] = made;
    }
    // A flight (plain objects, as the fighter-level code only walks them); tested instances join its fighters below.
    const flight: Any = { id: 4, name: 'Flight 4', flight: true, team: R.int(1, 2), faction: 'Earth Alliance', systems: {}, offensivebonus: R.pick([undefined, 1, 3, 4, 5]) };
    ships.push(flight);
    W.gamedata.ships = ships;
    const shipSystems: Any[] = [];
    const selectAfter = R.int(0, 3); // gamedata.selectedSystems: a few of the ships' systems
    res.shipSystems = ships.map((ship) => outcome(() => {
        const out: unknown[] = [];
        for (const k in ship.systems) { shipSystems.push(ship.systems[k]); out.push(instanceState(ship.systems[k])); if (stats) stats.shipSystems++; }
        return out;
    }));
    W.gamedata.selectedSystems = Array.from({ length: selectAfter }, () => R.pick(shipSystems)).filter(Boolean);

    const fireOrders = () => Array.from({ length: R.int(0, 3) }, (_, i) => ({ id: 900 + i, targetid: R.pick([1, 2, 3, -1]), shooterid: R.pick([1, 2, 3]), weaponid: R.pick(shipSystems)?.id,
        firingMode: R.int(1, 3), type: R.pick(['normal', 'selfIntercept', 'intercept', 'ballistic']), shots: R.int(1, 4), shotshit: R.int(0, 2), turn: R.int(1, 8),
        resolution: R.int(0, 1), notes: R.pick(['', 'split', 'sustained']), x: R.int(-5, 5), y: R.int(-5, 5) }));
    const arg = (name: string, self: Any): unknown => {
        const n = name.toLowerCase();
        if (['target', 'shooter', 'ship', 'flight', 'unit', 'currship', 'othership'].includes(n)) return R.chance(0.92) ? R.pick(ships) : R.pick([undefined, null]);
        if (['weapon', 'system', 'sys', 'ball', 'shield', 'cutter'].includes(n)) return R.chance(0.3) ? self : R.chance(0.9) ? R.pick(shipSystems) : undefined;
        if (n === 'fireorders') return fireOrders();
        if (n === 'fireorder' || n === 'order') return fireOrders()[0] ?? { id: 1, targetid: 1, firingMode: 1 };
        // a fire order whose notes may carry a Hypergraviton transfer queue (gravitic.js, isTransferOrder): none, empty hops, a hop
        if (n === 'fire') return R.chance(0.1) ? R.pick([undefined, null]) : { ...(fireOrders()[0] ?? { id: 1, targetid: 1, firingMode: 1 }), notes: R.pick(['', 'HBT|1:0', 'HBT|1:0|', 'HBT|1:0||', 'HBT|1:0|2', 'HBT|1:0||3', 'xHBT|1:0|2']) };
        if (n === 'distance') return R.pick([0, 1, 3, 5, -1, 11, 13, 21, 30]); // range penalties start at 10-20 hexes
        if (['amount', 'mode', 'blocks', 'phase', 'turn', 'add', 'value', 'count', 'index', 'id'].includes(n)) return R.pick([0, 1, 2, 3, 5, -1]);
        if (['dropped', 'active', 'on', 'flag', 'force'].includes(n)) return R.chance(0.5);
        if (n === 'state') return R.pick([null, { output: 3 }, {}]);
        if (n === 'raw') return R.int(-30, 230); // a raw initiative
        if (n === 'projection') return Object.fromEntries(ships.map((sh) => [sh.id, { iniative: R.int(0, 200), raw: R.int(0, 200) }])); // CnC's initiative projection
        if (n === 'ships') return R.chance(0.9) ? ships.filter(() => R.chance(0.7)) : undefined;
        if (n === 'to' || n === 'hex' || n === 'hexpos') return { q: R.int(-6, 6), r: R.int(-6, 6) };
        if (n === 'plan') { // a course plan as SensorChargeTransceiver.getCoursePlan builds it
            const hex = () => ({ q: R.int(-6, 6), r: R.int(-6, 6) });
            const origin = hex(); let head = origin; const legs: Any[] = [];
            for (let k = R.int(0, 3); k > 0; k--) { const to = hex(); legs.push({ from: head, to, bearing: R.int(0, 5), length: R.int(1, 6), turnCost: R.int(0, 2), targetId: R.pick([null, 1, 2]) }); head = to; }
            return R.chance(0.15) ? null : { shooter: R.pick(ships), origin, waypoints: legs.map((l) => l.to), legs, hexes: [], hexesUsed: R.int(0, 8), manoeuvresUsed: R.int(0, 3),
                lastBearing: legs.length ? legs[legs.length - 1].bearing : null, head, boost: R.int(0, 3), receiver: null };
        }
        if (n === 'key') return R.pick(['Damage', 'Number of guns', 'Range', undefined]);
        if (n === 'basevalue') return R.pick(['6-11', '8', 'Special', 7, undefined]);
        return R.pick([undefined, 1, 'x', {}, R.pick(ships)]);
    };

    // Every class: construct, then every own prototype method twice, in a seeded order.
    const perClass: unknown[] = [];
    for (const cls of [...classes, ...classes]) { // each class twice, from different seeded JSON
        if (stats) stats.classes++;
        const C = W[cls];
        const ship = R.pick(ships) ?? { id: 0, name: 'none' };
        const json = systemJson(R, nextId++, cls.charAt(0).toLowerCase() + cls.slice(1));
        realistic(json, cls);
        const entry: unknown[] = [cls];
        let inst: Any;
        const made = outcome(() => { inst = new C(json, ship); return null; });
        entry.push(made);
        if ('threw' in made) { if (stats) stats.ctorThrows++; perClass.push(entry); continue; }
        if (stats) stats.constructed++;
        entry.push(instanceState(inst));
        if (R.chance(0.35)) {
            const fid = 700 + nextId++;
            flight.systems[fid] = { id: fid, name: 'fighter', destroyed: R.chance(0.2), systems: { [inst.id]: inst } };
            if (R.chance(0.5)) flight.systems[fid + 1] = { id: fid + 1, name: 'fighter', destroyed: R.chance(0.3), systems: {} };
        }
        const methods = Object.getOwnPropertyNames(C.prototype).filter((m) => m !== 'constructor' && typeof Object.getOwnPropertyDescriptor(C.prototype, m)!.value === 'function');
        const order = [...methods, ...methods];
        for (let i = order.length - 1; i > 0; i--) { const j = R.int(0, i); [order[i], order[j]] = [order[j]!, order[i]!]; }
        for (const m of order) {
            const args = paramNames(C.prototype[m]).map((p) => arg(p, inst));
            // the page asks isPosOnSpecialArc about a HEX (a jump destination), not a ship
            if (m === 'isPosOnSpecialArc' && R.chance(0.5)) args[1] = { q: R.int(-5, 5), r: R.int(-5, 5), x: R.int(-5, 5), y: R.int(-5, 5) };
            const before = log.length;
            // Results by digest: many methods return `this`, and a system reaches its ship and every sibling.
            const r = outcome(() => digest(inst[m](...args)));
            const fired = world.timers.splice(0).map((fn: Any) => outcome(() => digest(typeof fn === 'function' ? fn() : fn)));
            if (stats) {
                stats.calls++; stats.methodsCalled.add(`${cls}.${m}`);
                if ('threw' in r) stats.callThrows++; else stats.methodsOk.add(`${cls}.${m}`);
                stats.logEntries += log.length - before;
            }
            entry.push([m, r, fired, log.length - before, instanceState(inst)]);
        }
        perClass.push(entry);
    }
    res.classes = perClass;
    // The constructors' own non-function statics AFTER every class was built: a constructor may set one (the
    // GromeTargetingArray / AegisSensorPod `inGame` gates weaponManager reads, DouglasChanges sync 2026-12-08).
    res.staticsAfter = names.filter((n) => typeof W[n] === 'function').map((n) => [n, Object.keys(W[n]).filter((k) => typeof W[n][k] !== 'function')
        .map((k) => `${k}=${JSON.stringify(toPlain(W[n][k]))}`)]);
    // Static functions on the constructors (ElintScanner.getJealousQuota, CnC.canNominate, ...): each twice, args by name.
    res.statics = names.filter((n) => typeof W[n] === 'function' && W[n].prototype).map((n) => {
        const C = W[n];
        const fns = Object.getOwnPropertyNames(C).filter((k) => !['prototype', 'length', 'name', 'arguments', 'caller'].includes(k) && typeof C[k] === 'function');
        return [n, [...fns, ...fns].map((k) => {
            const before = log.length;
            const r = outcome(() => digest(C[k](...paramNames(C[k]).map((p) => arg(p, null)))));
            if (stats) { stats.calls++; stats.methodsCalled.add(`${n}.${k}`); if ('threw' in r) stats.callThrows++; else stats.methodsOk.add(`${n}.${k}`); }
            return [k, r, log.length - before];
        })];
    }).filter((e) => (e[1] as unknown[]).length);
    // Plain-object globals with functions (special.js's VorlonLightningCombination): each function twice, args by name.
    res.objects = names.filter((n) => W[n] && typeof W[n] === 'object' && !Array.isArray(W[n])).map((n) => {
        const o = W[n];
        const fns = Object.keys(o).filter((k) => typeof o[k] === 'function');
        // the values too (a moved literal must keep them), functions by name
        return [n, Object.keys(o).map((k) => [k, digest(o[k])]), [...fns, ...fns].map((k) => {
            const before = log.length;
            const r = outcome(() => digest(o[k](...paramNames(o[k]).map((p) => arg(p, null)))));
            if (stats) { stats.calls++; stats.methodsCalled.add(`${n}.${k}`); if ('threw' in r) stats.callThrows++; else stats.methodsOk.add(`${n}.${k}`); }
            return [k, r, log.length - before];
        })];
    });
    res.shipsAfter = ships.map((s) => digest(s));
    res.log = toPlain(log);
    return res;
}
