/**
 * Legacy vs TS: client/model/ship.js, shipSystem.js and systemFactory.js (window.Ship,
 * cpdApplyShieldAdaptation, ShipSystem, Fighter, SuperHeavyFighter, Weapon, Ballistic, SystemFactory).
 *
 * Both worlds also run the REAL still-legacy subclass files on top (baseSystems.js, defensive.js,
 * laser.js, antimatter.js): they build their prototypes from the model's constructors while loading
 * and call `Weapon.call(this, …)`, so ships and systems are built through the real chain, as on the page.
 * The legacy world is a vm sandbox; the TS world is the test's own global (loadPortedFiles, then the
 * same legacy subclass files run as classic scripts with vm.runInThisContext).
 *
 * Still-legacy collaborators are stubs built per world from the same answers: shipManager is a recorder
 * (every call logged by path), mathlib a logging stub (headings answered from fixture fields, arc maths
 * from the ported pure functions), gamedata and nebula small logging objects. Each world builds its own
 * copy of the seeded fixture; results (including thrown errors), call logs and the state afterwards must
 * all match.
 */
import fs from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { mathlib as tsMathlib } from '../../source/public/client-ts/mathlib';
import { createLegacyWorld, PUBLIC_DIR, type LegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { createRecorder, summarise } from './support/recorder';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const MODEL = ['client/model/ship.js', 'client/model/shipSystem.js', 'client/model/systemFactory.js'];
const SUBCLASSES = ['client/model/system/baseSystems.js', 'client/model/system/defensive.js', 'client/model/weapon/laser.js', 'client/model/weapon/antimatter.js'];
const MODEL_GLOBALS = ['cpdApplyShieldAdaptation', 'Ship', 'ShipSystem', 'Fighter', 'SuperHeavyFighter', 'Weapon', 'Ballistic', 'SystemFactory'];

/** A system or ship by class and id; everything else plain, a few levels deep. */
function digest(value: unknown, depth = 0): unknown {
    if (depth > 6) return '…';
    if (value === null || value === undefined || typeof value !== 'object') {
        return typeof value === 'function' ? `fn:${(value as Any).name}` : value;
    }
    if (Array.isArray(value)) return value.map((v) => digest(v, depth + 1));
    const v = value as Any;
    if (depth > 0 && v.id !== undefined && v.name !== undefined) return `#${v.constructor?.name}:${v.id}`;
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(v)) out[k] = digest(v[k], depth + 1);
    return out;
}

/** A whole system: its class, the keys for...in sees, and its own fields (references to game objects by id). */
function systemState(sys: Any): unknown {
    if (!sys || typeof sys !== 'object') return sys;
    const own: Record<string, unknown> = {};
    for (const k of Object.keys(sys)) {
        if (k === 'ship') { own.ship = sys.ship ? `#${sys.ship.id}` : sys.ship; continue; }
        if (k === 'systems') { own.systems = systemsState(sys.systems); continue; }
        own[k] = digest(sys[k], 1);
    }
    return { cls: sys.constructor?.name, forIn: forInKeys(sys), own };
}

function systemsState(systems: Any): unknown {
    if (!systems || typeof systems !== 'object') return systems;
    const out: Record<string, unknown> = { isArray: Array.isArray(systems), length: systems.length };
    for (const k of Object.keys(systems)) out[k] = systemState(systems[k]);
    return out;
}

/** A ship without touching its lazy `systems` getter: the own property descriptors, by kind. */
function shipShell(ship: Any): unknown {
    if (!ship || typeof ship !== 'object') return ship;
    const out: Record<string, unknown> = { cls: ship.constructor?.name, forIn: forInKeys(ship) };
    for (const k of Object.getOwnPropertyNames(ship)) {
        const d = Object.getOwnPropertyDescriptor(ship, k)!;
        out[k] = d.get ? { accessor: true, enumerable: d.enumerable, configurable: d.configurable } : (k === 'systems' ? 'systems-value' : digest(d.value, 1));
    }
    return out;
}

/** The prototype chain's shape: own names in order, enumerability, method arities, inherited for...in keys. Method
 *  NAMES are left out: the TS base classes (ShipSystem, Weapon...) are ES classes now, whose methods carry their own
 *  names where the legacy assigned anonymous functions had '' - nothing in the client reads a method's name. */
function protoShape(ctor: Any): unknown {
    if (typeof ctor !== 'function') return String(ctor);
    const proto = ctor.prototype;
    const names = Object.getOwnPropertyNames(proto);
    return {
        name: ctor.name,
        length: ctor.length,
        names,
        enumerable: names.filter((n) => Object.getOwnPropertyDescriptor(proto, n)!.enumerable),
        fnNames: names.map((n) => { const v = Object.getOwnPropertyDescriptor(proto, n)!.value; return typeof v === 'function' ? `${n}/${v.length}` : `${n}:${String(v)}`; }),
        forIn: forInKeys(proto),
        ctorIsOwn: Object.prototype.hasOwnProperty.call(proto, 'constructor') ? proto.constructor.name : null,
        parent: Object.getPrototypeOf(proto)?.constructor?.name
    };
}

// ---------------------------------------------------------------------------------------- fixture

const SHIP_SYSTEMS = ['reactor', 'scanner', 'engine', 'structure', 'thruster', 'shield', 'graviticShield', 'shieldGenerator', 'interceptorMkI', 'cnC', 'hangar'];
const WEAPONS = ['laser', 'heavyLaser', 'mediumLaser', 'antimatterCannon', 'antiprotonGun', 'antimatterTorpedo'];
const FACTIONS = ['Earth Alliance', 'Narn Regime', 'Walkers of Sigma-957', 'Centauri Republic'];

function makeFixture(seed: number) {
    const R = createRandom(seed);
    let nextId = 1;
    const maybeStr = (n: number) => (R.chance(0.1) ? String(n) : n);
    const pos = () => ({ x: R.int(-300, 300), y: R.int(-300, 300) });
    const modeArray = (modes: number[], make: () => unknown, sparse = R.chance(0.2)) => {
        if (R.chance(0.25)) return R.chance(0.5) ? [] : undefined;
        const out: Any = sparse ? {} : [];
        for (const m of modes) out[m] = make();
        return out;
    };
    const fireControl = () => [R.pick([null, 0, 1, 2, 3, -1, 4]), R.pick([null, 0, 2, 3, 5, -2]), R.pick([null, 1, 3, 6, -3])];

    const defensiveFields = (sys: Any) => {
        if (R.chance(0.7)) { sys.startArc = R.pick([0, 300, 60, 180, 90]); sys.endArc = R.pick([360, 60, 120, 0, 270]); }
        if (R.chance(0.15)) sys.startArc = String(sys.startArc ?? 0);
        sys.outputFlag = R.int(-1, 4);
        sys.output = R.int(0, 4);
        // Mostly on the real defensive classes; rarely on a class without getDefensiveHitChangeMod (legacy then throws).
        if (R.chance(['shield', 'graviticShield', 'interceptorMkI'].includes(sys.name) ? 0.2 : 0.02)) sys.defensiveType = R.pick(['Shield', 'Interceptor', 'Other', '']);
    };

    const makeWeapon = (name: string, idx: number): Any => {
        const modes = R.chance(0.6) ? [1, 2] : (R.chance(0.5) ? [1] : [1, 2, 3]);
        const w: Any = { id: nextId++, name, displayName: name, weapon: true, firingMode: R.chance(0.95) ? R.pick(modes) : 4,
            firingModes: Object.fromEntries(modes.map((m) => [m, R.pick(['Standard', 'Piercing', 'Raking', 'Sustained', 'Combined'])])),
            data: { Damage: '1-10', 'Weapon type': 'Laser' }, priority: 5, range: R.int(5, 30), ballistic: R.chance(0.3) };
        if (R.chance(0.15)) w.firingModes = {};
        w.maxDamageArray = modeArray(modes, () => R.int(5, 40));
        w.minDamageArray = modeArray(modes, () => R.int(1, 20));
        w.priorityArray = modeArray(modes, () => R.int(1, 10));
        w.priorityAFArray = modeArray(modes, () => R.int(1, 10)) ?? {};
        w.rangeDamagePenaltyArray = modeArray(modes, () => R.float(0, 2));
        w.rangePenaltyArray = modeArray(modes, () => R.pick([0.33, 0.5, 1, 0.25, 2]));
        w.rangeArray = modeArray(modes, () => R.int(0, 40));
        w.distanceRangeArray = modeArray(modes, () => R.int(0, 60));
        w.fireControlArray = modeArray(modes, fireControl);
        w.loadingtimeArray = modeArray(modes, () => R.int(1, 4));
        w.turnsloadedArray = modeArray(modes, () => R.int(0, 4));
        w.extraoverloadshotsArray = modeArray(modes, () => R.int(0, 2));
        w.uninterceptableArray = modeArray(modes, () => R.chance(0.5));
        w.shotsArray = modeArray(modes, () => R.int(1, 6));
        w.damageTypeArray = modeArray(modes, () => R.pick(['Standard', 'Raking', 'Piercing', 'Pulse']));
        w.weaponClassArray = modeArray(modes, () => R.pick(['Laser', 'Antimatter', 'Particle']));
        w.defaultShotsArray = modeArray(modes, () => R.int(1, 3));
        w.groupingArray = modeArray(modes, () => R.int(0, 25));
        w.gunsArray = modeArray(modes, () => R.int(1, 4));
        w.rakingArray = modeArray(modes, () => R.int(5, 15));
        w.doNotInterceptArray = modeArray(modes, () => R.chance(0.5));
        w.interceptArray = modeArray(modes, () => R.int(0, 3));
        w.ballisticInterceptArray = modeArray(modes, () => R.chance(0.5));
        w.hextargetArray = modeArray(modes, () => R.chance(0.5));
        w.hidetargetArray = modeArray(modes, () => R.chance(0.5));
        w.noLockPenaltyArray = modeArray(modes, () => R.chance(0.5));
        w.calledShotModArray = modeArray(modes, () => R.int(-8, 0));
        w.specialRangeCalculationArray = modeArray(modes, () => R.chance(0.5));
        w.specialHitChanceCalculationArray = modeArray(modes, () => R.chance(0.5));
        w.autoHitArray = modeArray(modes, () => R.chance(0.5));
        w.animationArray = modeArray(modes, () => R.pick(['laser', 'bolt', 'trail']));
        w.animationColorArray = modeArray(modes, () => (R.chance(0.2) ? [1, 2] : [R.int(0, 255), R.int(0, 255), R.int(0, 255)]));
        if (R.chance(0.4)) w.animationColor = R.pick([[255, 0, 0], [0, 10], 'red', null]);
        w.animationExplosionScaleArray = modeArray(modes, () => R.float(0, 1));
        w.startArcArray = modeArray(modes, () => R.int(0, 359));
        w.endArcArray = modeArray(modes, () => R.int(0, 359));
        if (R.chance(0.3)) w.splitArcs = true;
        w.ignoreJinkingArray = modeArray(modes, () => R.chance(0.5));
        w.ignoreAllEWArray = modeArray(modes, () => R.chance(0.5));
        w.canSplitShotsArray = modeArray(modes, () => R.chance(0.5));
        w.autoFireOnlyArray = modeArray(modes, () => R.chance(0.5));
        w.canTargetAlliesArray = modeArray(modes, () => R.chance(0.5));
        w.noProjectileArray = modeArray(modes, () => R.chance(0.5));
        w.rngNoPenaltyArray = modeArray(modes, () => R.int(0, 10));
        w.rngNormalPenaltyArray = modeArray(modes, () => R.int(5, 20));
        w.maxXArray = modeArray(modes, () => R.int(5, 20));
        w.dmgEquationArray = modeArray(modes, () => R.pick(['X+10', '2X+5', 'X']));
        for (const k of Object.keys(w)) if (w[k] === undefined) delete w[k];
        if (R.chance(0.3)) w.checkAmmoMagazine = true;
        if (R.chance(0.2)) delete w.data;
        if (R.chance(0.2)) w.weaponClass = R.pick([{ firingMode: { 1: 'Std' } }, 'Laser', { firingMode: null }]);
        if (R.chance(0.25)) w.isModified = true;
        if (R.chance(0.2)) { w.draftStateKeys = ['firingMode', 'data', 'missing']; w.draftStatePhases = R.pick([null, [1], [2, 3]]); }
        if (R.chance(0.2)) w.fireOrders = [{ firingMode: R.pick([1, 2, undefined]) }];
        defensiveFields(w);
        w.offlineFlag = R.chance(0.15);
        w.destroyed = R.chance(0.1) ? true : undefined;
        if (w.destroyed === undefined) delete w.destroyed;
        void idx;
        return w;
    };

    const makeSystem = (name: string): Any => {
        const s: Any = { id: nextId++, name, displayName: name, maxhealth: R.int(4, 30), armour: R.int(0, 5) };
        if (R.chance(0.6)) s.data = { Health: s.maxhealth, Armor: s.armour };
        if (['shield', 'graviticShield', 'interceptorMkI'].includes(name) || R.chance(0.15)) defensiveFields(s);
        s.offlineFlag = R.chance(0.15);
        if (R.chance(0.1)) s.destroyed = true;
        if (R.chance(0.2)) s.damage = [{ damage: R.int(0, 5) }];
        if (R.chance(0.2)) s.criticals = [{ phpclass: 'OutputReduced' }];
        if (R.chance(0.1)) s.initializeOnLoad = true;
        if (name === 'shieldGenerator') { s.output = R.int(0, 3); s.boostFlag = R.int(0, 2); }
        if (name === 'hangar' && R.chance(0.5)) s.hangarUsage = [];
        if (R.chance(0.15)) { s.draftStateKeys = ['output', 'data', 'nothing']; s.draftStatePhases = R.pick([null, [1, 2]]); }
        return s;
    };

    const makeShipSystems = (): Any => {
        const list: Any[] = [];
        for (const n of SHIP_SYSTEMS) if (R.chance(0.55)) list.push(makeSystem(n));
        const w = R.int(0, 4);
        for (let i = 0; i < w; i++) list.push(makeWeapon(R.pick(WEAPONS), i));
        const asArray = R.chance(0.3);
        const out: Any = asArray ? [] : {};
        list.forEach((s, i) => { out[asArray ? i : s.id] = s; });
        return out;
    };

    const makeFighterStatic = () => {
        const sub: Any = {};
        const n = R.int(0, 3);
        for (let i = 0; i < n; i++) {
            const s = R.chance(0.5) ? makeWeapon(R.pick(WEAPONS), i) : makeSystem(R.pick(['shield', 'engine', 'reactor', 'interceptorMkI']));
            sub[R.chance(0.5) ? s.id : i] = s;
        }
        return { id: nextId++, name: 'fighter', fighter: true, armour: [R.int(0, 3), R.int(0, 3), R.int(0, 3), R.int(0, 3)], maxhealth: R.int(5, 12), systems: sub };
    };

    // Static blueprints (window.staticShips), keyed faction -> phpclass.
    const staticShips: Any = {};
    const classes: Any[] = [];
    for (let c = 0; c < 4; c++) {
        const faction = R.pick(FACTIONS);
        const phpclass = 'Class' + c;
        const flight = R.chance(0.3);
        const bp: Any = { phpclass, faction, flight, shipSizeClass: flight ? -1 : R.int(0, 3), factionAge: R.int(1, 4),
            hexOffsets: R.chance(0.3) ? [{ q: 1, r: 0 }] : undefined, notes: { tag: 'blueprint' }, EW: R.chance(0.5) ? null : [{ type: 'OEW' }] };
        if (bp.hexOffsets === undefined) delete bp.hexOffsets;
        if (flight) {
            const fs: Any = {};
            const n = R.int(1, 3);
            for (let i = 0; i < n; i++) { const f = makeFighterStatic(); fs[R.chance(0.5) ? f.id : i] = f; }
            bp.systems = fs;
        } else if (R.chance(0.85)) bp.systems = makeShipSystems();
        if (!staticShips[faction]) staticShips[faction] = {};
        staticShips[faction][phpclass] = bp;
        classes.push(bp);
    }

    // Live ship JSONs: some of a known blueprint, some unknown; systems sent in full, pruned, or not at all.
    const ships: Any[] = [];
    const nShips = R.int(3, 6);
    for (let s = 0; s < nShips; s++) {
        const bp = R.chance(0.8) ? R.pick(classes) : { phpclass: 'Unknown', faction: R.pick(FACTIONS), flight: R.chance(0.3) };
        const json: Any = { id: 1000 + s, name: 'Ship ' + s, phpclass: bp.phpclass, faction: bp.faction, team: R.int(1, 2),
            headingFlag: R.pick([0, 60, 120, 180, 240, 300]), posFlag: pos(), startPosFlag: pos(), advSensorsFlag: R.chance(0.3) };
        if (R.chance(0.3)) json.factionAge = R.int(1, 4);
        if (R.chance(0.3)) json.hexOffsets = R.chance(0.5) ? [{ q: 0, r: 1 }] : null;
        if (R.chance(0.2)) json.EW = R.chance(0.5) ? null : [];
        if (R.chance(0.2)) json.spawned = R.int(0, 3);
        if (R.chance(0.2)) json.hasAttached = R.pick([false, { 5: true }]);
        if (R.chance(0.2)) json.attached = R.pick([false, { 7: true }]);
        if (R.chance(0.2)) json.enhancementOptions = [['X', 'y']];
        if (R.chance(0.2)) json.flight = bp.flight ? false : R.chance(0.5);
        const flight = json.flight ?? bp.flight;
        const sysChoice = R.int(0, 3);
        if (sysChoice > 0 && bp.systems) {
            // Send a subset of the blueprint's systems (by id or key), with some state changed, and maybe one renamed.
            const sent: Any = {};
            for (const k of Object.keys(bp.systems)) {
                if (sysChoice === 1 && R.chance(0.3)) continue;
                const src = bp.systems[k];
                const j: Any = flight ? { id: src.id, name: 'fighter' } : { id: src.id, name: src.name };
                if (R.chance(0.3)) j.damage = [{ damage: 2 }];
                if (R.chance(0.2)) j.power = [{ type: 1 }];
                if (R.chance(0.15) && !flight) j.name = R.pick(SHIP_SYSTEMS);
                if (R.chance(0.2) && !flight) j.isModified = true, j.fireControl = fireControl();
                if (R.chance(0.2) && !flight) j.data = { Live: 1 };
                if (flight && src.systems) {
                    const sub: Any = {};
                    for (const sk of Object.keys(src.systems)) {
                        const ss = src.systems[sk];
                        sub[R.chance(0.5) ? sk : String(ss.id)] = { id: R.chance(0.8) ? ss.id : ss.id + 500, name: ss.name, damage: [] };
                    }
                    j.systems = sub;
                }
                sent[R.chance(0.2) ? 'k' + k : k] = j;
            }
            json.systems = sent;
        } else if (sysChoice > 0) {
            json.systems = makeShipSystems();
        }
        if (R.chance(0.15)) json.systems = flight ? { 0: makeFighterStatic() } : makeShipSystems();
        ships.push(json);
    }

    const gamedata = {
        turn: R.int(1, 6),
        status: R.pick(['LOBBY', 'ACTIVE', 'ACTIVE']),
        cpdAdaptation: R.chance(0.5) ? { 1: { 'Narn Regime': R.int(-1, 4), 'Earth Alliance': R.int(0, 3) }, 2: { 'Centauri Republic': R.int(1, 3) } } : undefined
    };
    return { R, ships, staticShips: R.chance(0.85) ? staticShips : undefined, gamedata, nebula: R.pick(['none', 'on', 'off']), seed };
}

// ---------------------------------------------------------------------------------------- worlds

function answersFor() {
    return {
        'shipManager.power.isOffline()': (_ship: Any, sys: Any) => !!sys?.offlineFlag,
        'shipManager.power.getBoost()': (sys: Any) => sys?.boostFlag ?? 0,
        'shipManager.power.isOverloading()': () => false,
        'shipManager.getShipHeadingAngle()': (ship: Any) => ship?.headingFlag,
        'shipManager.getShipPosition()': (ship: Any) => ship?.posFlag,
        'shipManager.movement.getPositionAtStartOfTurn()': (ship: Any) => ship?.startPosFlag,
        'shipManager.hasSpecialAbility()': (ship: Any) => !!ship?.advSensorsFlag,
        'shipManager.systems.getOutput()': (_ship: Any, sys: Any) => sys?.outputFlag,
        'shipManager.systems.getOutputNoBoost()': (_ship: Any, sys: Any) => sys?.outputFlag,
        'shipManager.criticals.hasCritical()': () => 0
    };
}

function makeGlobals(log: unknown[], fx: ReturnType<typeof makeFixture>) {
    const note = (name: string, args: unknown[]) => { log.push([name, summarise(args)]); };
    const heading = (a: Any, b: Any) => {
        const ax = a?.x ?? 0, ay = a?.y ?? 0, bx = b?.x ?? 0, by = b?.y ?? 0;
        return ((Math.round(Math.atan2(by - ay, bx - ax) * 180 / Math.PI) % 360) + 360) % 360;
    };
    const mathlib = {
        arrayIsEmpty: (a: Any) => tsMathlib.arrayIsEmpty(a),
        addToDirection: (c: Any, a: Any) => { note('mathlib.addToDirection', [c, a]); return tsMathlib.addToDirection(c, a); },
        isInArc: (d: Any, s: Any, e: Any) => { note('mathlib.isInArc', [d, s, e]); return tsMathlib.isInArc(d, s, e); },
        getCompassHeadingOfPoint: (a: Any, b: Any) => { note('mathlib.getCompassHeadingOfPoint', [a, b]); return heading(a, b); },
        getCompassHeadingOfShip: (a: Any, b: Any) => { note('mathlib.getCompassHeadingOfShip', [a, b]); return heading(a.posFlag, b.posFlag); },
        getDistanceBetweenShipsInHex: (a: Any, b: Any) => { note('mathlib.getDistanceBetweenShipsInHex', [a, b]); return (a.posFlag?.x ?? 0) === (b.posFlag?.x ?? 0) ? 0 : 3; }
    };
    const gamedata: Any = { ...fx.gamedata, getShip: (id: Any) => { note('gamedata.getShip', [id]); return undefined; } };
    if (gamedata.cpdAdaptation === undefined) delete gamedata.cpdAdaptation;
    const nebula = fx.nebula === 'none' ? undefined : {
        isActive: () => { note('nebula.isActive', []); return fx.nebula === 'on'; },
        fireControl: (v: Any) => { note('nebula.fireControl', [v]); return v > 0 ? Math.floor(v / 2) : v * 2; }
    };
    const shipManager = createRecorder(log, answersFor())('shipManager');
    return { mathlib, gamedata, nebula, shipManager, staticShips: fx.staticShips };
}

const SUBCLASS_SOURCES = SUBCLASSES.map((f) => [f, fs.readFileSync(`${PUBLIC_DIR}/${f}`, 'utf8')] as const);

function legacyWorld(globals: Record<string, unknown>): LegacyWorld {
    const g = { ...globals };
    for (const k of Object.keys(g)) if (g[k] === undefined) delete g[k];
    return createLegacyWorld([...MODEL, ...SUBCLASSES], g);
}

function tsWorld(globals: Record<string, unknown>): LegacyWorld {
    const w = window as Any;
    for (const k of ['nebula', 'staticShips', 'staticFighter']) delete w[k];
    for (const [k, v] of Object.entries(globals)) if (v !== undefined) w[k] = v;
    loadPortedFiles(MODEL, window);
    for (const [file, src] of SUBCLASS_SOURCES) vm.runInThisContext(src, { filename: file });
    return w;
}

// ---------------------------------------------------------------------------------------- scenario

const stats = { ships: 0, shipThrows: 0, systemsBuilt: 0, fighters: 0, weapons: 0, hitMods: 0, nonZeroHitMods: 0, cpdRemoved: 0, arcChecks: 0, offArc: 0,
    hitModThrows: 0, factoryThrows: 0, superHeavyOk: 0, shieldGenTrue: 0, shieldGenFalse: 0, modeChanges: 0, antimatterData: 0, fcNebula: 0, draftStates: 0, staticMerge: 0, statefulDeletes: 0, setterFirst: 0 };

function scenario(W: LegacyWorld, fx: ReturnType<typeof makeFixture>, log: unknown[], count: boolean) {
    const R = createRandom(fx.seed * 7 + 1);
    const res: Record<string, unknown> = {};
    const tick = (k: keyof typeof stats, n = 1) => { if (count) stats[k] += n; };

    res.protos = ['Ship', 'ShipSystem', 'Fighter', 'SuperHeavyFighter', 'Weapon', 'Ballistic', 'Laser', 'AntimatterWeapon', 'Shield'].map((n) => protoShape(W[n]));
    res.factoryKeys = Object.keys(W.SystemFactory).map((k) => `${k}=${W.SystemFactory[k].name}`);
    res.cpdName = W.cpdApplyShieldAdaptation.name;

    // Log every hangar tooltip refresh (the Hangar constructor's own, and Ship's pass once all systems exist).
    const refresh = W.Hangar.prototype.refreshHangarTooltip;
    W.Hangar.prototype.refreshHangarTooltip = function (this: Any) { log.push(['refreshHangarTooltip', this.id]); return refresh.apply(this, arguments as Any); };

    // Build every ship: the shell (own descriptors, lazy getter) first, then its systems.
    const ships: Any[] = [];
    res.ships = fx.ships.map((json: Any) => {
        const out: Record<string, unknown> = {};
        const made = outcome(() => { const s = new W.Ship(json); ships.push(s); return null; });
        tick('ships');
        if ('threw' in made) { tick('shipThrows'); return made; }
        const ship = ships[ships.length - 1];
        out.shell = shipShell(ship);
        if (R.chance(0.15)) {
            // The setter, before the getter ever ran.
            ship.systems = { replaced: true };
            tick('setterFirst');
            out.afterSet = shipShell(ship);
        }
        out.systems = outcome(() => systemsState(ship.systems));
        if ('ok' in (out.systems as Any)) tick('systemsBuilt');
        out.again = outcome(() => ship.systems === ship.systems);
        out.after = shipShell(ship);
        return out;
    });

    // Hit chance modifiers between every pair, with every weapon on the shooter plus plain stand-ins.
    const allSystems = (ship: Any): Any[] => {
        const list: Any[] = [];
        let systems: Any;
        try { systems = ship.systems; } catch { return list; }
        if (!systems || typeof systems !== 'object') return list;
        for (const k in systems) {
            const s = systems[k];
            if (!s || typeof s !== 'object') continue;
            list.push(s);
            if (s instanceof W.Fighter) { tick('fighters'); for (const j in s.systems) list.push(s.systems[j]); }
        }
        return list;
    };
    const hitMods: unknown[] = [];
    for (const target of ships) {
        for (const shooter of ships) {
            if (!R.chance(0.6)) continue;
            const weapons = allSystems(shooter).filter((s) => s instanceof W.Weapon);
            const bonus = R.pick([0, 0, 1, -2]);
            weapons.push({ ballistic: R.chance(0.5), shieldInteractionDefense: (_t: Any, _s: Any, _sh: Any, mod: Any) => mod + bonus });
            for (const weapon of weapons.slice(0, 3)) {
                const detail: Any = R.chance(0.7) ? {} : undefined;
                const launch = R.chance(0.3) ? { x: R.int(-200, 200), y: R.int(-200, 200) } : undefined;
                const r = outcome(() => target.getHitChangeMod(shooter, weapon, launch, detail));
                tick('hitMods');
                if ('threw' in r) tick('hitModThrows');
                if ('ok' in r && r.ok) tick('nonZeroHitMods');
                if (detail && detail.shieldAdaptation) tick('cpdRemoved');
                hitMods.push([target.id, shooter.id, weapon.id ?? 'plain', r, toPlain(detail)]);
            }
        }
    }
    res.hitMods = hitMods;

    // checkIsValidAffectingSystem directly, with and without a position; checkShieldGenerator.
    const checks: unknown[] = [];
    for (const ship of ships) {
        for (const sys of allSystems(ship)) {
            if (!R.chance(0.5)) continue;
            const shooter = R.pick(ships);
            const p = R.chance(0.45) ? null : (R.chance(0.15) ? R.pick([0, '', false]) : { x: R.int(-200, 200), y: R.int(-200, 200) });
            const r = outcome(() => (R.chance(0.2) ? ship.checkIsValidAffectingSystem(sys, shooter) : ship.checkIsValidAffectingSystem(sys, shooter, p)));
            if (typeof sys.startArc == 'number' && typeof sys.endArc == 'number' && sys.defensiveType && !sys.destroyed && !sys.offlineFlag) {
                tick('arcChecks');
                if ('ok' in r && r.ok === false) tick('offArc');
            }
            checks.push([ship.id, sys.id, r]);
        }
        const g = outcome(() => ship.checkShieldGenerator());
        if ('ok' in g) tick(g.ok ? 'shieldGenTrue' : 'shieldGenFalse');
        checks.push(['gen', ship.id, g]);
    }
    res.checks = checks;

    // cpdApplyShieldAdaptation directly.
    res.cpd = [0, 1, 2, 3, 4, 5, 6, 7].map(() => {
        const bucket: Any = R.chance(0.8) ? { Shield: R.pick([0, 1, 2, 3, 5, -1, '2', '0', null]), Interceptor: 2 } : {};
        const t = R.chance(0.9) ? R.pick(ships) : undefined;
        const s = R.chance(0.9) ? R.pick(ships) : null;
        return [outcome(() => W.cpdApplyShieldAdaptation(bucket, t, s)), toPlain(bucket)];
    });

    // Weapon methods on every weapon, in a seeded order.
    const weaponResults: unknown[] = [];
    for (const ship of ships) {
        for (const w of allSystems(ship)) {
            if (!(w instanceof W.Weapon)) continue;
            tick('weapons');
            const r: unknown[] = [w.id];
            r.push(outcome(() => w.getFiringModeDisplayName(R.pick([undefined, null, { firingMode: 2 }, { firingMode: undefined }, { firingMode: 1 }, { firingMode: 0 }, { firingMode: null }]))));
            r.push(outcome(() => w.getModeNameForEnemy({})));
            r.push(outcome(() => w.getAmmo({})));
            r.push(outcome(() => w.translateFCtoD100txt(R.pick([[1, 2, 3], [null, 0, -2], [4, null, null], ['2', 1, 0]]))));
            if (fx.nebula === 'on') tick('fcNebula');
            for (let k = 0; k < R.int(1, 4); k++) {
                r.push(outcome(() => (R.chance(0.6) ? w.changeFiringMode() : w.setFiringMode(R.pick([1, 2, 3, 4, 0, '2'])))));
                r.push(digest({ ...w, ship: undefined }));
                tick('modeChanges');
            }
            if (w instanceof W.AntimatterWeapon && w.data && (w.data['Range brackets'] || w.data['X-dependent damage'])) tick('antimatterData');
            r.push(outcome(() => w.getAnimationColourCss()));
            r.push(outcome(() => [w.getTurnsloaded(), w.getInterceptRating(), w.checkFinished(), w.shieldInteractionDefense(1, 2, 3, 4),
                w.removeMultiModeSplit(), w.removeAllMultiModeSplit(), w.recalculateForIntercept(1), w.checkForWastedShots(), w.getDeclaredArea()]));
            weaponResults.push(r);
        }
    }
    res.weapons = weaponResults;

    // Base ShipSystem behaviour on every system: the hooks, and the draft state round trip.
    const sysResults: unknown[] = [];
    for (const ship of ships) {
        for (const s of allSystems(ship)) {
            if (!R.chance(0.6)) continue;
            const r: unknown[] = [s.id];
            r.push(outcome(() => [s.initBoostableInfo() === s, s.hasMaxBoost(), s.onBoostIncrease(), s.onBoostDecrease(), s.doMultipleFireOrders(),
                s.doMultipleSelfIntercept(), s.checkSelfInterceptSystem(), s.canActivate(), s.canDeactivate(), s.isScanner(), s.isSpecialAbilityActive('ELINT')]));
            const phase = R.pick([1, 2, 3]);
            const st = outcome(() => s.getDraftState(phase));
            if ('ok' in st && st.ok) tick('draftStates');
            r.push(st);
            const draft: Any = R.pick([null, { output: 7, data: { a: [1] }, nothing: 1 }, { firingMode: 2, extra: 1 }]);
            r.push(outcome(() => s.applyDraftState(draft, phase)));
            // A restored object must be a fresh copy: changing the state afterwards must not reach the system.
            if (draft && draft.data) draft.data.a.push('later');
            r.push(outcome(() => s.doIndividualNotesTransfer()));
            r.push(systemState({ ...s, ship: undefined, constructor: undefined }));
            sysResults.push(r);
        }
    }
    res.systems = sysResults;

    // SystemFactory directly: live instances (stateful fields dropped), isModified, the data copy, unknown classes, fighters.
    const factory: unknown[] = [];
    const ship0 = ships[0];
    for (let k = 0; k < 6; k++) {
        const live = ship0 ? allSystems(ship0).find((s) => !(s instanceof W.Fighter)) : undefined;
        const staticSys: Any = R.pick([undefined, null, live, { name: 'reactor', data: { A: 1 }, damage: [9], power: [1], fireControl: [1, 2, 3] },
            { fighter: true, armour: [1, 2], systems: {} }]);
        const json: Any = { id: 900 + k, name: R.pick(['reactor', 'laser', 'nonsuchSystem', 'shield', 'fighter']) };
        if (R.chance(0.4)) json.isModified = true;
        if (R.chance(0.3)) json.data = { Own: 1 };
        if (staticSys === live && live) tick('statefulDeletes');
        if (staticSys && staticSys !== live) tick('staticMerge');
        const r = outcome(() => {
            const sys = W.SystemFactory.createSystemFromJson(json, staticSys, ship0 ?? { id: 0, name: 'none' });
            return [systemState({ ...sys, ship: undefined }), sys.constructor.name, staticSys && sys.data === staticSys.data,
                staticSys && sys.fireControl === staticSys.fireControl];
        });
        if ('threw' in r) tick('factoryThrows');
        factory.push(r);
    }
    // The fighter branch's index/key/id fallbacks, and the fighter.systems fallback.
    for (let k = 0; k < 3; k++) {
        const fighter: Any = { id: 950 + k, name: 'fighter', systems: R.chance(0.5) ? { a: { id: 1, name: 'shield', data: {} }, b: { id: 2, name: 'laser' } } : undefined };
        const jsons: Any = { x: { id: 2, name: 'laser' }, 1: { id: 1, name: 'shield' }, y: { id: 7, name: 'interceptorMkI', initializeOnLoad: true, boostFlag: 1, data: {} } };
        const src = R.pick([undefined, { x: { name: 'laser', range: 9 }, 1: { name: 'shield', output: 3 } }, { 7: { name: 'reactor', output: 1 } }]);
        factory.push(outcome(() => systemsState(W.SystemFactory.createSystemsFromJson(jsons, { id: 77, flight: true }, fighter, src))));
    }
    // A flight with built systems and no blueprint source: every system merges onto the flight's FIRST system.
    for (let k = 0; k < 2; k++) {
        const flight: Any = { id: 78, flight: true, systems: { 3: { id: 3, name: 'laser', range: 11, data: { F: 1 } }, 4: { id: 4, name: 'shield', output: 2 } } };
        const jsons: Any = { 0: { id: 4, name: R.pick(['shield', 'laser']) }, 1: { id: 9, name: 'laser' } };
        factory.push(outcome(() => systemsState(W.SystemFactory.createSystemsFromJson(jsons, flight, null))));
    }
    res.factory = factory;

    // SuperHeavyFighter reads an undeclared `staticFighter`: a ReferenceError, unless such a global exists.
    res.superHeavy = outcome(() => systemsState({ a: new W.SuperHeavyFighter({ id: 5, name: 'shf' }, ship0) }));
    W.staticFighter = { armour: [1, 2], name: 'tmpl', maxhealth: 9 };
    res.superHeavy2 = outcome(() => systemsState({ a: new W.SuperHeavyFighter({ id: 6, name: 'shf', systems: { 0: { id: 1, name: 'laser' } } }, ship0) }));
    if ('ok' in (res.superHeavy2 as Any)) tick('superHeavyOk');
    delete W.staticFighter;
    res.ballistic = outcome(() => systemState({ ...new W.Ballistic({ id: 8, name: 'b', firingMode: 1 }, ship0), ship: undefined }));

    // Blueprint objects must be deep-cloned onto each ship, and a fighter's arrays sliced from its blueprint fighter:
    // change the ships' copies, then compare the blueprints.
    for (const ship of ships) for (const s of allSystems(ship)) if (s instanceof W.Fighter && Array.isArray(s.armour)) s.armour.push(99);
    for (const ship of ships) if (ship.notes && typeof ship.notes === 'object') ship.notes.tag = 'changed by ' + ship.id;
    res.statics = toPlain(fx.staticShips);

    // The state everything left behind on the fixture.
    res.fixture = fx.ships.map((j: Any) => digest(j));
    res.logLength = log.length;
    return res;
}

function runBoth(seed: number, count: boolean) {
    const legacyFx = makeFixture(seed);
    const legacyLog: unknown[] = [];
    const L = legacyWorld(makeGlobals(legacyLog, legacyFx));
    const legacy = scenario(L, legacyFx, legacyLog, false);
    legacy.log = toPlain(legacyLog);

    const tsFx = makeFixture(seed);
    const tsLog: unknown[] = [];
    const T = tsWorld(makeGlobals(tsLog, tsFx));
    const ts = scenario(T, tsFx, tsLog, count);
    ts.log = toPlain(tsLog);
    return { legacy, ts };
}

describe('model core (ship.js, shipSystem.js, systemFactory.js): legacy vs TS', () => {
    it('defines the same globals', () => {
        const L = legacyWorld({});
        const T = tsWorld({});
        for (const name of MODEL_GLOBALS) {
            expect(typeof T[name], name).toBe(typeof L[name]);
            expect(protoShape(T[name]), name).toEqual(protoShape(L[name]));
        }
    });

    const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);
    for (const seed of SEEDS) {
        it(`seed ${seed}: same ships, systems, hit modifiers, weapon modes, calls and state`, () => {
            const { legacy, ts } = runBoth(seed, true);
            for (const key of Object.keys(legacy)) expect(toPlain(ts[key]), `${key}`).toEqual(toPlain(legacy[key]));
            expect(legacy.superHeavy).toEqual({ threw: 'ReferenceError: staticFighter is not defined' });
        });
    }

    it('guards: the scenarios reach the interesting branches', () => {
        const s = stats;
        // MODEL_STATS=<file> writes the guard numbers, for checking a guard against the baseline.
        if (process.env.MODEL_STATS) fs.writeFileSync(process.env.MODEL_STATS, JSON.stringify(s));
        expect(s.ships).toBeGreaterThan(150);
        expect(s.systemsBuilt).toBeGreaterThan(100);
        expect(s.shipThrows).toBeLessThan(s.ships / 4);
        expect(s.fighters).toBeGreaterThan(20);
        expect(s.weapons).toBeGreaterThan(100);
        expect(s.hitMods).toBeGreaterThan(300);
        expect(s.nonZeroHitMods).toBeGreaterThan(50);
        expect(s.cpdRemoved).toBeGreaterThan(3);
        expect(s.arcChecks).toBeGreaterThan(30);
        expect(s.offArc).toBeGreaterThan(5);
        expect(s.shieldGenTrue).toBeGreaterThan(5);
        expect(s.shieldGenFalse).toBeGreaterThan(5);
        expect(s.antimatterData).toBeGreaterThan(5);
        expect(s.fcNebula).toBeGreaterThan(10);
        expect(s.draftStates).toBeGreaterThan(5);
        expect(s.staticMerge).toBeGreaterThan(20);
        expect(s.statefulDeletes).toBeGreaterThan(10);
        expect(s.setterFirst).toBeGreaterThan(5);
        expect(s.hitModThrows).toBeLessThan(s.hitMods / 10);
        expect(s.factoryThrows).toBeGreaterThan(5);
        expect(s.factoryThrows).toBeLessThan(200);
        expect(s.superHeavyOk).toBeGreaterThan(30);
    });
});
