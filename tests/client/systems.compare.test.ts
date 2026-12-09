/**
 * Legacy vs TS: client/systems.js (window.shipManager.systems).
 *
 * Only systems.js is loaded for real. Its self-calls (shipManager.systems.X, this.isDestroyed) go to
 * the real namespace under test in each world. Everything else it talks to is still legacy: the other
 * shipManager namespaces (criticals, power, movement) and functions (getTurnDeployed, getTurnPlaced,
 * isDestroyed), gamedata, mathlib, damageManager, officers, nebula, console. Each world gets the SAME
 * small hand-written stubs that answer from fields on the seeded fixture and log every call, so the
 * call logs compare entry by entry. Fighter and Shield are constructor functions defined per world;
 * the fixture builds real instances of them so the instanceof branches run both ways. staticShips and
 * gamedata.allShips (the two blueprint catalogues) are present or absent per scenario.
 *
 * Each world builds its own copy of the fixture from the same seed; results (including thrown
 * errors), call logs and the fixture state afterwards (initializeSystem and shipHasRestrictedHangar
 * write to it) must all match.
 */
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, type LegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

interface Env { log: unknown[] }
let active: Env = { log: [] };
const note = (name: string, args: unknown[]) => { active.log.push([name, summarise(args)]); };

/** A named, logging function (its name survives toPlain, so the fixture state compares by it). */
const fn = (name: string, impl: (...a: Any[]) => unknown) =>
    ({ [name]: function (...args: Any[]) { note(name, args); return impl(...args); } })[name]!;

/** Results: game objects (anything with id and name) by id, everything else in full. */
function digest(value: unknown, depth = 0): unknown {
    if (depth > 8) return '…';
    if (value === null || typeof value !== 'object') return typeof value === 'function' ? `fn:${(value as Any).name}` : value;
    if (Array.isArray(value)) return value.map((v) => digest(v, depth + 1));
    const v = value as Any;
    if (v.id !== undefined && v.name !== undefined) return `#${typeof v.id}:${v.id}`;
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(v)) out[k] = digest(v[k], depth + 1);
    return out;
}

const DISPLAY: Record<string, string> = {
    structure: 'Structure', reactor: 'Reactor', engine: 'Engine', thruster: 'Thruster', scanner: 'Scanner',
    elintScanner: 'ELINT Scanner', cnC: 'C&C', weapon: 'Laser', hangar: 'Hangar', catapult: 'Catapult', fighterRail: 'Fighter Rail'
};
const CRIT_CLASSES = ['Sabotage', 'SabotageElite', 'CaptureShip', 'CaptureShipElite', 'RescueMission', 'RescueMissionElite', 'DefenderLost',
    'LimpetBore', 'LimpetBoreTravelling', 'MayOverheat', 'OutputReduced', 'ArmorReduced', 'ForcedOfflineOneTurn'];
const FACTIONS = ['Earth Alliance', 'Minbari Federation', 'Minbari Protectorate', 'Abbai Matriarchate', 'Narn Regime', undefined];
const PHP_CLASSES = ['gaimReska', 'HkShiningLight', 'HkShiningStar', 'Shuttle', 'Flyer', 'StarFury', 'Thunderbolt', 'Unknown', 'Nial'];
const ARC_PAIRS: [Any, Any][] = [[0, 360], [300, 60], [240, 120], [90, 90], [0, 0], [0, 720], [180, 0], [330, 30], [60, 120], [-60, 60], [270, 90], ['0', '360']];
const SHUTTLE_KEYS = ['shuttles', 'minesweeping shuttles', 'cargo shuttles', 'medical shuttles', 'lifeboats', 'presidential shuttle', 'yacht'];

interface Spec { seed: number; staticShips: boolean; allShips: boolean; officers: boolean; nebula: 'none' | 'on' | 'off'; cpd: boolean }

function makeCtors() {
    function Fighter(this: Any, json?: Any) { if (json) Object.assign(this, json); }
    function Shield(this: Any, json?: Any) { if (json) Object.assign(this, json); }
    return { Fighter: Fighter as Any, Shield: Shield as Any };
}
type Ctors = ReturnType<typeof makeCtors>;

function makeFixture(seed: number, C: Ctors) {
    const R = createRandom(seed);
    const turn = R.int(2, 6);
    let sid = 100;
    const nextId = () => { const id = sid++; return R.chance(0.1) ? String(id) : id; };
    const damageList = (max: number) => Array.from({ length: R.int(0, 4) }, () => ({ damage: R.int(0, max), armour: R.int(0, 3) }));

    const makeSystem = (kind: string): Any => {
        const big = kind === 'reactor' && R.chance(0.4);
        const sys: Any = {
            id: nextId(), name: kind, displayName: DISPLAY[kind] ?? kind,
            location: R.pick<Any>([0, 0, 1, 2, 3, 4, '0', '2', 5]),
            maxhealth: big ? R.int(30, 70) : R.int(2, 30),
            armour: R.pick<Any>([0, 1, 2, 3, 4, 5, '2', undefined]),
            damage: damageList(big ? 30 : 10),
            destroyed: R.chance(0.2) ? true : R.pick<Any>([false, false, undefined, 0]),
            output: R.pick<Any>([0, 1, 2, 3, 4, 6, 10, '2', undefined]),
            outputMod: R.pick<Any>([0, 0, 0, -1, -3, 1, -12, undefined]),
            fxArmorCrit: R.pick<Any>([0, 0, 0, 1, 2, 6, true, false]),
            fxBoost: R.pick([0, 0, 1, 2]),
            fxOffline: R.chance(0.15),
            fxOverload: R.chance(0.12),
            fxCount: { MayOverheat: R.pick([0, 0, 1, 2]), DamageReductionReduced: R.pick([0, 0, 0, 1, 2]), ScannedByWalkers: R.pick([0, 0, 1]) },
            fxAll: Array.from({ length: R.pick([0, 0, 1, 2]) }, () => ({ phpclass: R.pick(CRIT_CLASSES) })),
            fxTurnDestroyed: R.pick<Any>([null, null, turn - 1, turn, turn + 1])
        };
        if (R.chance(0.4)) sys.outputType = R.pick(['EW', 'thrust', 'power']);
        if (R.chance(0.3)) sys.edfDrain = R.pick([0, 1, 3, 20]);
        if (R.chance(0.12)) sys.thrustBoosted = R.pick([true, 1]);
        if (R.chance(0.12)) sys.ewBoosted = R.pick([true, 1]);
        if (R.chance(0.1)) sys.hideInShipWindow = true;
        if (R.chance(0.25)) sys.primary = true;
        if (R.chance(0.35)) sys.criticals = Array.from({ length: R.int(1, 3) }, () => ({ param: R.pick<Any>([1, 2, '3', 'x', undefined, 5]) }));
        if (R.chance(0.08)) sys.defensiveType = 'Shield';
        if (kind === 'scanner' || kind === 'elintScanner' || R.chance(0.1)) {
            const answer = kind === 'scanner' || kind === 'elintScanner' ? R.chance(0.9) : R.chance(0.3);
            sys.isScanner = fn('isScanner', () => answer);
        }
        if (kind === 'thruster') sys.direction = R.pick<Any>([1, 2, 3, 4, '2']);
        if (kind === 'weapon' || R.chance(0.1)) {
            sys.weapon = kind === 'weapon' ? R.pick([true, true, 1]) : R.chance(0.5);
            sys.ballistic = R.chance(0.4);
            const [s, e] = R.pick(ARC_PAIRS);
            sys.startArc = s; sys.endArc = e;
            if (R.chance(0.4)) {
                const n = R.int(0, 3);
                const pairs = Array.from({ length: n }, () => R.pick(ARC_PAIRS));
                sys.startArcArray = pairs.map((p) => p[0]);
                sys.endArcArray = pairs.map((p) => p[1]);
                if (n > 1 && R.chance(0.3)) sys.endArcArray.pop();
                if (R.chance(0.1)) sys.endArcArray = undefined;
            }
        }
        // initializeSystem's hooks.
        if (R.chance(0.25)) sys.boostable = true;
        const replacement = R.chance(0.15);
        sys.initBoostableInfo = fn('initBoostableInfo', () => (replacement ? { ...sys, swapped: true } : sys));
        sys.initializationUpdate = fn('initializationUpdate', () => sys);
        if (kind === 'engine' || R.chance(0.05)) sys.addInfo = fn('addInfo', () => { sys.infoAdded = (sys.infoAdded || 0) + 1; });
        if (R.chance(0.2)) {
            sys.missileArray = R.pick<Any>([{ 2: { range: 10 }, 5: { range: 20 } }, {}, null, { 1: { range: 7 } }]);
            sys.firingMode = R.pick([1, 2, 5]);
            sys.rangeMod = R.pick<Any>([0, 1, 3, undefined]);
        }
        if (R.chance(0.2)) sys.isModified = true;
        if (sys.weapon && R.chance(0.7)) {
            sys.fireControl = [R.int(0, 5), R.int(0, 5), R.pick([null, 3])];
            sys.translateFCtoD100txt = fn('translateFCtoD100txt', (fc: Any) => `fc:${JSON.stringify(fc)}`);
            sys.data = {};
        }
        // Kind-specific fields.
        if (kind === 'hyachComputer') { sys.BFCPtotal_used = R.int(0, 6); sys.output = R.int(0, 5); }
        if (kind === 'hyachSpecialists') { const a = R.chance(0.5); sys.canSelectAnything = fn('canSelectAnything', () => a); }
        if (kind === 'ThirdspaceShieldGenerator' || kind === 'ThoughtShieldGenerator') sys.storedCapacity = R.pick<Any>([0, 0, -2, 3, '0', undefined]);
        if (kind === 'PlasmaBattery') sys.output = R.pick([0, 1, 2]);
        if (kind === 'fighterRail') sys.hangarType = R.pick<Any>(['Light ', 'medium', '', undefined, 'ULTRALIGHT']);
        if (kind === 'catapult') sys.isCatapult = R.chance(0.5);
        if (kind === 'shield' && R.chance(0.6)) return Object.assign(new C.Shield(), sys);
        return sys;
    };

    const makeHangar = (): Any => {
        const h = makeSystem('hangar');
        h.maxhealth = R.pick<Any>([1, 2, 3, 4, 5, 6, 6, 8, 10, 12, '6', 'x', 0]);
        h.location = R.pick<Any>([0, 0, 0, '0', 1, 2, 3, 4, '2']);
        const variant = R.int(0, 14);
        if (variant === 0) h.isCatapult = true;
        if (variant === 1) { h.isRail = true; h.hangarType = R.pick(['light', 'Medium']); }
        if (variant === 2) h.isLCVRail = true;
        if (variant === 3) h.isShadowHangar = true;
        if (variant === 4) h.excludeFromDefaultShuttles = true;
        if (variant === 5 || variant === 6) h.hangarType = R.pick(['shuttles', ' Shuttles ', 'minesweeping shuttles', 'Minesweeping Shuttles']);
        if (variant === 7) h.hangarType = R.pick(['light', 'fighters', 'medium']);
        if (variant >= 8 && variant <= 11) {
            h.allowedFighterClasses = R.pick<Any>([['gaimReska'], ['HkShiningLight', 'HkShiningStar'], ['HkShiningStar', 'HkShiningLight'], ['Shuttle', 'X'],
                ['Flyer'], ['StarFury', 'Thunderbolt'], ['StarFury', 'Thunderbolt', 'StarFury'], ['Unknown'], ['Nial', 'gaimReska'], []]);
        }
        if (variant === 12) h.allowedFighterClasses = 'gaimReska';
        if (variant === 13 && R.chance(0.5)) { h.excludeFromDefaultShuttles = true; h.isCatapult = true; }
        return h;
    };

    const makeFighters = (): Any => {
        const f: Any = {};
        const n = R.int(0, 5);
        for (let i = 0; i < n; i++) {
            const key = R.pick(['light', 'medium', 'heavy', 'Superheavy', 'superheavy', 'ultralight', 'Ultralight ', 'LCVs', 'shuttles', 'minesweeping shuttles',
                'cargo shuttles', 'medical shuttles', 'lifeboats', 'presidential shuttle', 'yacht', 'Breaching Pods']);
            f[key] = R.pick<Any>([1, 2, 3, 4, 6, '2', 'x', 0, -2, 5]);
        }
        return f;
    };

    const makeFlight = (ship: Any) => {
        const n = R.int(1, 6);
        const brokenFirst = R.chance(0.12);
        for (let i = 0; i < n; i++) {
            const subs = Array.from({ length: R.int(0, 3) }, () => makeSystem(R.pick(['weapon', 'scanner', 'hyachComputer', 'engine', 'thruster'])));
            for (const s of subs) s.location = 0;
            const unit: Any = {
                id: nextId(), name: 'fighter', displayName: 'Starfury', fighter: R.chance(0.9) ? true : undefined,
                destroyed: R.chance(0.3), systems: subs, location: 0, maxhealth: R.int(5, 15), damage: damageList(6),
                armour: [R.int(0, 5), R.int(0, 5), R.int(0, 5)], fxTurnDestroyed: R.pick<Any>([null, null, turn - 1, turn, turn + 1]),
                fxCount: { MayOverheat: 0 }, fxAll: [], output: 0, outputMod: 0
            };
            if (R.chance(0.5)) unit.initializationUpdate = fn('initializationUpdate', () => unit);
            let built = R.chance(0.6) ? Object.assign(new C.Fighter(), unit) : unit;
            if (i === 0 && brokenFirst) { built = Object.assign(new C.Fighter(), unit); delete built.systems; }
            ship.systems.push(built);
        }
    };

    const nShips = R.int(5, 9);
    const ships: Any[] = [];
    for (let i = 1; i <= nShips; i++) {
        const flight = R.chance(0.25);
        const ship: Any = {
            id: R.chance(0.15) ? String(i) : i, name: `Ship ${i}`, faction: R.pick(FACTIONS), userid: R.pick([1, 1, 2, 3]),
            shipSizeClass: R.pick([-1, 0, 1, 2, 3, 3, 5]), flight: flight ? R.pick([true, true, 1]) : R.pick([false, undefined]),
            osat: !flight && R.chance(0.1), base: !flight && R.chance(0.15), unavailable: R.chance(0.15),
            fxRolled: R.chance(0.4), fxDeployTurn: R.pick([turn - 1, turn, turn, turn + 1]), fxPlaced: R.pick<Any>([turn, turn, turn - 1, String(turn)]),
            fxDestroyed: R.chance(0.15), systems: []
        };
        if (flight) {
            makeFlight(ship);
        } else {
            const S = ship.systems;
            for (let loc = 0; loc <= 4; loc++) if (R.chance(0.7)) { const s = makeSystem('structure'); s.location = R.chance(0.9) ? loc : String(loc); S.push(s); }
            if (R.chance(0.9)) S.push(makeSystem('reactor'));
            if (R.chance(0.2)) S.push(makeSystem('reactor'));
            for (let e = R.int(0, 2); e > 0; e--) S.push(makeSystem('engine'));
            for (let t = R.int(0, 5); t > 0; t--) S.push(makeSystem('thruster'));
            if (R.chance(0.8)) S.push(makeSystem(R.pick(['scanner', 'elintScanner'])));
            if (R.chance(0.7)) S.push(makeSystem('cnC'));
            for (let w = R.int(0, 4); w > 0; w--) S.push(makeSystem('weapon'));
            for (let x = R.int(0, 3); x > 0; x--) {
                S.push(makeSystem(R.pick(['hyachComputer', 'hyachSpecialists', 'ThirdspaceShieldGenerator', 'ThoughtShieldGenerator', 'shield', 'shield',
                    'PlasmaBattery', 'jumpEngine', 'TransverseDrive', 'MicroJumpSystem', 'catapult', 'fighterRail', 'thruster'])));
            }
            if (R.chance(0.4)) S.push(makeSystem(R.pick(['hyachComputer', 'hyachSpecialists', 'ThirdspaceShieldGenerator', 'ThoughtShieldGenerator'])));
            if (R.chance(0.55)) {
                for (let h = R.int(1, 5); h > 0; h--) S.push(makeHangar());
                ship.fighters = makeFighters();
                if (R.chance(0.2)) ship._originalFighters = makeFighters();
                ship.minesweeperbonus = R.pick<Any>([undefined, undefined, 0, 1, '2', 'x']);
                if (R.chance(0.5)) {
                    const opts = Array.from({ length: R.int(1, 3) }, () => [R.pick(['HANG_BP', 'HANG_MSW', 'HANG_MSW', 'OTHER']), 'Option', R.pick<Any>([1, 2, 3, '2', 0, 'x', 9])]);
                    ship.enhancementOptions = R.chance(0.2) ? { a: opts[0], b: opts[opts.length - 1] } : opts;
                }
            }
            // Shuffle a little so primaries and sides interleave.
            for (let k = S.length - 1; k > 0; k--) { if (R.chance(0.3)) { const j = R.int(0, k); [S[k], S[j]] = [S[j], S[k]]; } }
            // Parent chains: a parent always comes earlier, so chains end.
            S.forEach((s: Any, idx: number) => {
                if (idx > 0 && R.chance(0.12)) s.parentId = S[R.int(0, idx - 1)].id;
                else if (R.chance(0.01)) s.parentId = 99999;
                else if (R.chance(0.05)) s.parentId = R.pick<Any>([0, -1, '0', null]);
            });
            if (R.chance(0.5)) {
                const structs = S.filter((s: Any) => s.name === 'structure');
                ship.structures = { 0: structs[0]?.id, 1: structs[1]?.id, 2: R.chance(0.3) ? 99999 : structs[2]?.id };
            }
        }
        if (R.chance(0.04)) ship.systems.push(null);
        ships.push(ship);
    }

    const blueprint = (phpclass: string): Any => ({
        phpclass,
        shipClass: R.pick<Any>(['Reska Light flight', 'Hunter-Killer Flight', 'Starfury', undefined, 'Nial heavy flight ', 'X  FLIGHT']),
        jinkinglimit: R.pick<Any>([99, 100, 10, 12, '10', 9, 8, 7, 6, 5, 0, undefined, 'abc']),
        hangarRequired: R.pick<Any>([undefined, undefined, 'fighters', 'superheavy', 'LCVs']),
        systems: R.pick<Any>([{ 1: { displayName: phpclass + 'Name' } }, [null, { displayName: 'Arr' + phpclass }], { 1: {} }, undefined, {}, { 1: { displayName: 0 } }])
    });
    const staticShips: Any = { 'Empty Faction': null, 'Other': {} };
    const allShips: Any = { junk: 'x', none: null };
    for (const p of PHP_CLASSES) {
        if (R.chance(0.15)) continue; // not loaded anywhere
        if (R.chance(0.55)) {
            const fac = R.pick(['Gaim Intelligence', 'Orieni Imperium', 'Earth Alliance']);
            staticShips[fac] = staticShips[fac] || {};
            staticShips[fac][p] = blueprint(p);
        }
        if (R.chance(0.6)) {
            const fac = R.pick(['Gaim Intelligence', 'Orieni Imperium']);
            allShips[fac] = allShips[fac] || [null];
            allShips[fac].push(blueprint(p));
        }
    }
    return {
        ships, staticShips, allShips,
        game: { turn, replay: R.chance(0.3), thisplayer: R.pick([1, 2]), gamephase: R.pick([1, 2, 3]) }
    };
}

type Fixture = ReturnType<typeof makeFixture>;

/** The still-legacy collaborators: answers from the fixture fields, every call logged. */
function makeCollaborators(fx: Fixture, spec: Spec, C: Ctors) {
    const logged = (name: string, impl: (...a: Any[]) => unknown) => function (...args: Any[]) { note(name, args); return impl(...args); };
    const shipManager: Any = {
        criticals: {
            hasCritical: logged('criticals.hasCritical', (s: Any) => s.fxArmorCrit),
            countCriticalOnTurn: logged('criticals.countCriticalOnTurn', (s: Any, name: string) => (s.fxCount ? s.fxCount[name] ?? 0 : 0)),
            getAllCriticals: logged('criticals.getAllCriticals', (s: Any) => s.fxAll ?? [])
        },
        power: {
            isOffline: logged('power.isOffline', (_ship: Any, s: Any) => !!(s && s.fxOffline)),
            getBoost: logged('power.getBoost', (s: Any) => s.fxBoost ?? 0),
            isOverloading: logged('power.isOverloading', (_ship: Any, s: Any) => !!s.fxOverload)
        },
        movement: {
            isRolled: logged('movement.isRolled', (ship: Any) => ship.fxRolled)
        },
        getTurnDeployed: logged('shipManager.getTurnDeployed', (ship: Any) => ship.fxDeployTurn),
        getTurnPlaced: logged('shipManager.getTurnPlaced', (ship: Any) => ship.fxPlaced),
        isDestroyed: logged('shipManager.isDestroyed', (ship: Any) => ship.fxDestroyed)
    };
    const gamedata: Any = {
        ...fx.game, ships: fx.ships, selectedSystems: [], cpdAdaptation: spec.cpd,
        isTerrain: logged('gamedata.isTerrain', (size: Any, userid: Any) => size >= 5 || userid === -5)
    };
    if (spec.allShips) gamedata.allShips = fx.allShips;
    const mathlib = {
        getArcLength: logged('mathlib.getArcLength', (a: Any, b: Any) => { const d = b - a; return d >= 360 ? d : ((d % 360) + 360) % 360; }),
        addToDirection: logged('mathlib.addToDirection', (a: Any, b: Any) => ((((a + b) % 360) + 360) % 360))
    };
    const damageManager = { getTurnDestroyed: logged('damageManager.getTurnDestroyed', (_ship: Any, f: Any) => (f ? f.fxTurnDestroyed ?? null : null)) };
    const officers = {
        sensorBonus: logged('officers.sensorBonus', (_ship: Any, s: Any) => (s.id === undefined ? 0 : Number(String(s.id).slice(-1)) % 2)),
        gravitonThrustBonus: logged('officers.gravitonThrustBonus', (_ship: Any, s: Any) => (s.maxhealth % 3 === 0 ? 1 : 0))
    };
    const nebula = { isActive: logged('nebula.isActive', () => spec.nebula === 'on') };
    const consoleStub = { log: logged('console.log', () => undefined), trace: logged('console.trace', () => undefined) };
    const globals: Record<string, unknown> = { shipManager, gamedata, mathlib, damageManager, Fighter: C.Fighter, Shield: C.Shield };
    if (spec.officers) globals.officers = officers;
    if (spec.nebula !== 'none') globals.nebula = nebula;
    if (spec.staticShips) globals.staticShips = fx.staticShips;
    return { globals, consoleStub };
}

const GLOBAL_KEYS = ['shipManager', 'gamedata', 'mathlib', 'damageManager', 'Fighter', 'Shield', 'officers', 'nebula', 'staticShips'];

function allSystemsOf(ship: Any): Any[] {
    const out: Any[] = [];
    for (const k in ship.systems) {
        const s = ship.systems[k];
        if (!s) continue;
        out.push(s);
        if (Array.isArray(s.systems)) out.push(...s.systems);
    }
    return out;
}

/** Every method, over every ship and system, plus edge values. */
function runSteps(SYS: Any, fx: Fixture, spec: Spec, env: Env, G: Any) {
    const R = createRandom(spec.seed * 13 + 5);
    const step = (name: string, args: unknown[], edge = false) => {
        const out = outcome(() => digest(SYS[name](...args)));
        env.log.push(['step', name, summarise(args), out, edge]);
    };
    const ships = fx.ships;
    const every = ships.flatMap(allSystemsOf);

    // Edge values: null / empty arguments, where most methods throw.
    const methods = Object.keys(SYS).filter((k) => typeof SYS[k] === 'function');
    for (const m of methods) {
        for (const args of [[], [null], [null, null], [{}], [{}, {}], [{ systems: [] }, {}], [{ systems: [null] }, { id: 1 }]]) step(m, args, true);
    }

    // Selected weapons: gamedata.selectedSystems is read fresh each call.
    for (let i = 0; i < 8; i++) {
        const picked = Array.from({ length: R.int(0, 4) }, () => R.pick(every));
        G.gamedata.selectedSystems = R.chance(0.2) ? Object.fromEntries(picked.map((s, j) => [`k${j}`, s])) : picked;
        step('selectedShipHasSelectedWeapons', [R.pick(ships), false]);
        step('selectedShipHasSelectedWeapons', [R.pick(ships), true]);
        step('selectedShipHasSelectedWeapons', [R.pick(ships), R.pick([undefined, 1, 0])]);
    }

    for (const ship of ships) {
        const own = allSystemsOf(ship);
        const top = Array.isArray(ship.systems) ? ship.systems.filter((s: Any) => s) : [];
        for (const m of ['isEngineDestroyed', 'isReactorDestroyed', 'getFlightArmour', 'getTotalHangarCapacity', 'shipHasCatapult', 'shipHasRail',
            'railFighterCategories', 'getDefaultShuttles', 'getDefaultShuttleHangar', 'factionDefaultShuttleLabel', 'getDefaultShuttleComposition',
            'getReservedFighterComposition', 'shipHasRestrictedHangar', 'getSystemListThrustBoosted', 'getSystemListEWBoosted', 'getGateMaxHold']) step(m, [ship]);
        for (const replay of [false, true]) { G.gamedata.replay = replay; step('getActiveFighterCount', [ship]); }
        G.gamedata.replay = fx.game.replay;
        step('getShuttlePoolDeclared', [ship.fighters, ship]);
        step('getShuttlePoolDeclared', [ship._originalFighters, ship]);
        step('getShuttlePoolDeclared', [R.pick<Any>([{ Superheavy: 2, light: 3 }, { ultralight: 5 }, { ' LCVs ': 2, medium: '3' }, null, {}]), ship]);
        for (const s of own) {
            for (const m of ['getArmour', 'isDestroyed', 'getOutput', 'getOutputNoBoost', 'hasBorderHighlight', 'getArcs', 'getMultipleArcs']) step(m, [ship, s]);
            for (const m of ['getDisplayName', 'getLocationName', 'getTotalDamage', 'getRemainingHealth', 'showsArcWhenSelected', 'excludesDefaultShuttles']) step(m, [s]);
            step('getSystem', [ship, s.id]);
            step('getSystem', [ship, String(s.id)]);
            step('getFighterBySystem', [ship, s.id]);
            if (ship.flight) step('getFighterForSystem', [ship, s]);
        }
        // Same system id looked up under the wrong ship, and missing ids.
        step('getSystem', [R.pick(ships), R.pick(own)?.id]);
        step('getSystem', [ship, 99999]);
        step('getSystem', [null, 1]);
        for (const name of ['reactor', 'engine', 'scanner', 'weapon', 'hyachComputer', 'thruster', 'nothing', 'structure', 'hangar']) {
            step('getSystemByName', [ship, name]);
            step('getSystemListByName', [ship, name]);
        }
        for (const inc of [true, false, undefined]) step('getScannerList', [ship, inc]);
        for (const loc of [0, 1, 2, 3, 4, '0', 5, undefined]) {
            step('getSystemByNameInLoc', [ship, R.pick(['reactor', 'structure', 'hangar', 'weapon']), loc]);
            step('getSystemsInLocation', [ship, loc]);
            step('getSystemsForShipStatus', [ship, loc]);
            step('getStructureSystem', [ship, loc]);
        }
        for (const dir of [1, 2, 3, 4, '1', 0]) step('getThrusters', [ship, dir]);
        if (ship.flight) {
            for (const f of top) {
                for (const sub of (Array.isArray(f.systems) ? f.systems : [])) step('getFighterSystem', [ship, f.id, R.chance(0.5) ? sub.id : String(sub.id)]);
                step('getFighterSystem', [ship, f.id, 99999]);
            }
            step('getFighterSystem', [ship, 99999, 1]);
        }
        // Default shuttles per hangar: every hangar of the ship, a foreign one, a string-id copy.
        const hangars = own.filter((s) => s.name === 'hangar');
        for (const h of hangars) {
            step('getDefaultShuttleCompositionForHangar', [ship, h]);
            step('getDefaultShuttleCompositionForHangar', [ship, { id: String(h.id) }]);
        }
        if (hangars.length) step('getDefaultShuttleCompositionForHangar', [ship, { id: 99999 }]);
        step('getDefaultShuttleCompositionForHangar', [ship, null]);
        // groupSystems over this ship's sections and a random mix.
        for (const loc of [0, 1, 2, 3, 4]) step('groupSystems', [top.filter((s: Any) => s.location == loc)]);
        const names = ['laser', 'laser', 'pulse', 'rail', 'thruster'];
        const mix = Array.from({ length: R.int(0, 14) }, (_, j) => ({ id: 5000 + j, name: R.pick(names), primary: R.chance(0.3) }));
        step('groupSystems', [mix]);
        // initializeSystem writes to the system: last, so the reads above saw the original.
        for (const s of own) step('initializeSystem', [s]);
    }

    // Blueprint lookups, with and without the catalogues.
    for (const p of [...PHP_CLASSES, '', null, undefined]) {
        step('findFighterBlueprint', [p]);
        step('displayNameForFighterClass', [p]);
        step('fighterSizeCategory', [p]);
    }
    for (const allowed of [[], ['gaimReska'], ['HkShiningLight', 'HkShiningStar'], ['HkShiningStar', 'HkShiningLight'], ['HkShiningLight', 'HkShiningLight'],
        ['HkShiningLight', 'HkShiningStar', 'Shuttle'], ['StarFury', 'Thunderbolt'], ['StarFury', 'StarFury'], ['Unknown', 'Nial', 'Flyer'], 'gaimReska', null]) {
        step('displayNameForAllowedClasses', [allowed]);
    }

    // Whole-game warnings, for each player and turn.
    for (const player of [1, 2, 3]) {
        for (const turn of [fx.game.turn, fx.game.turn + 1, fx.game.turn - 1]) {
            G.gamedata.thisplayer = player; G.gamedata.turn = turn;
            step('getNegativeBFCP', []);
            step('getUnusedSpecialists', []);
            step('checkShieldGenValue', []);
        }
    }
    G.gamedata.thisplayer = fx.game.thisplayer; G.gamedata.turn = fx.game.turn;
}

interface Result { log: unknown[]; state: unknown; shape: unknown }

function runLegacy(spec: Spec): Result {
    const env: Env = { log: [] };
    active = env;
    const C = makeCtors();
    const fx = makeFixture(spec.seed, C);
    const { globals, consoleStub } = makeCollaborators(fx, spec, C);
    const W: LegacyWorld = createLegacyWorld(['client/systems.js'], { ...globals, console: consoleStub });
    const SYS = W.shipManager.systems;
    const shape = { keys: forInKeys(SYS), plain: toPlain(SYS), namespaces: Object.keys(W.shipManager) };
    runSteps(SYS, fx, spec, env, W);
    return { log: env.log, state: toPlain({ ships: fx.ships, staticShips: fx.staticShips, allShips: fx.allShips }), shape };
}

function runTs(spec: Spec): Result {
    const env: Env = { log: [] };
    active = env;
    const C = makeCtors();
    const fx = makeFixture(spec.seed, C);
    const { globals, consoleStub } = makeCollaborators(fx, spec, C);
    const w = window as Any;
    const saved = new Map<string, PropertyDescriptor | undefined>();
    for (const k of GLOBAL_KEYS) saved.set(k, Object.getOwnPropertyDescriptor(w, k));
    const savedLog = console.log, savedTrace = console.trace;
    try {
        for (const k of GLOBAL_KEYS) {
            if (k in globals) Object.defineProperty(w, k, { value: globals[k], configurable: true, writable: true, enumerable: true });
            else delete w[k];
        }
        console.log = consoleStub.log as Any;
        console.trace = consoleStub.trace as Any;
        loadPortedFiles(['client/systems.js'], window);
        const SYS = w.shipManager.systems;
        const shape = { keys: forInKeys(SYS), plain: toPlain(SYS), namespaces: Object.keys(w.shipManager) };
        runSteps(SYS, fx, spec, env, w);
        return { log: env.log, state: toPlain({ ships: fx.ships, staticShips: fx.staticShips, allShips: fx.allShips }), shape };
    } finally {
        console.log = savedLog;
        console.trace = savedTrace;
        for (const k of GLOBAL_KEYS) {
            const d = saved.get(k);
            if (d) Object.defineProperty(w, k, d); else delete w[k];
        }
    }
}

const SPECS: Spec[] = Array.from({ length: 60 }, (_, i) => ({
    seed: 2001 + i * 31,
    staticShips: i % 3 !== 1,
    allShips: i % 4 !== 2,
    officers: i % 2 === 0,
    nebula: (['none', 'on', 'off'] as const)[i % 3]!,
    cpd: i % 5 < 2
}));

const allLegacySteps: Any[] = [];

describe('client/systems.js (window.shipManager.systems)', () => {
    it('publishes the same members, in the same order, with the same names', () => {
        const legacy = runLegacy(SPECS[0]!);
        const ts = runTs(SPECS[0]!);
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).keys.length).toBe(55);
    });

    describe.each(SPECS.map((s) => [`seed ${s.seed}${s.staticShips ? '' : ' (no staticShips)'}${s.allShips ? '' : ' (no allShips)'}`, s] as const))('%s', (_label, spec) => {
        it('gives the same results, call logs and final fixture state', () => {
            const legacy = runLegacy(spec);
            const ts = runTs(spec);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
            expect(ts.state).toEqual(legacy.state);
            for (const e of legacy.log as Any[]) if (e[0] === 'step') allLegacySteps.push(e);
        });
    });

    it('guards: every method is called often, reaches several answers, and mostly does not throw', () => {
        const steps = allLegacySteps.filter((e) => !e[4]);
        expect(steps.length).toBeGreaterThan(50000);
        const stats = new Map<string, { n: number; t: number; f: number; threw: number; values: Set<string> }>();
        for (const e of steps) {
            const st = stats.get(e[1]) ?? { n: 0, t: 0, f: 0, threw: 0, values: new Set<string>() };
            st.n++;
            if ('threw' in e[3]) st.threw++;
            else {
                if (e[3].ok === true) st.t++;
                if (e[3].ok === false) st.f++;
                st.values.add(JSON.stringify(e[3].ok ?? null).slice(0, 300));
            }
            stats.set(e[1], st);
        }
        const W = createLegacyWorld(['client/systems.js'], { shipManager: {} });
        const legacyMethods = Object.keys(W.shipManager.systems).filter((k) => typeof W.shipManager.systems[k] === 'function');
        for (const m of legacyMethods) expect(stats.get(m)?.n ?? 0, m).toBeGreaterThanOrEqual(150);

        const BOOLEAN = ['selectedShipHasSelectedWeapons', 'isDestroyed', 'isEngineDestroyed', 'isReactorDestroyed', 'shipHasCatapult', 'shipHasRail',
            'excludesDefaultShuttles', 'shipHasRestrictedHangar', 'showsArcWhenSelected'];
        for (const m of BOOLEAN) {
            expect(stats.get(m)!.t, `${m} true`).toBeGreaterThanOrEqual(10);
            expect(stats.get(m)!.f, `${m} false`).toBeGreaterThanOrEqual(10);
        }
        for (const m of legacyMethods.filter((x) => !BOOLEAN.includes(x))) {
            expect(stats.get(m)!.values.size, `${m} distinct answers`).toBeGreaterThanOrEqual(m === 'factionDefaultShuttleLabel' ? 2 : 4);
        }
        for (const m of legacyMethods) {
            const st = stats.get(m)!;
            expect(st.threw / st.n, `${m} throw rate`).toBeLessThan(0.15);
        }
        // Named answers and rare branches.
        const okOf = (m: string) => steps.filter((e) => e[1] === m && 'ok' in e[3]).map((e) => e[3].ok);
        const countText = (m: string, text: string) => okOf(m).filter((v) => JSON.stringify(v ?? null).includes(text)).length;
        for (const colour of ['"Red"', '"Orange"', '"Yellow"', 'null']) expect(countText('hasBorderHighlight', colour), colour).toBeGreaterThanOrEqual(20);
        for (const v of [1, 2, 3, 4]) expect(okOf('getGateMaxHold').filter((x) => x === v).length, `gate hold ${v}`).toBeGreaterThanOrEqual(3);
        for (const c of ['ultralight', 'light', 'medium', 'heavy', 'superheavy', 'LCVs']) {
            expect(okOf('fighterSizeCategory').filter((x) => x === c).length, `size ${c}`).toBeGreaterThanOrEqual(3);
        }
        expect(okOf('fighterSizeCategory').filter((x) => x === null).length).toBeGreaterThanOrEqual(20);
        expect(countText('displayNameForAllowedClasses', 'Hunter-Killer')).toBeGreaterThanOrEqual(60);
        expect(countText('displayNameForAllowedClasses', ' / ')).toBeGreaterThanOrEqual(30);
        for (const t of ['Minesweeping Shuttles', 'Cargo Flyers', '"Shuttles"']) expect(countText('getDefaultShuttles', t), t).toBeGreaterThanOrEqual(5);
        for (const t of ['Breaching Pods', 'Minesweeping Shuttles', 'Cargo Flyers', 'Cargo Shuttles', 'Medical Shuttles', 'Lifeboats', 'Presidential', 'Yacht']) {
            expect(countText('getDefaultShuttleComposition', t), t).toBeGreaterThanOrEqual(3);
        }
        const perHangar = okOf('getDefaultShuttleCompositionForHangar');
        expect(perHangar.filter((v) => Array.isArray(v) && v.length > 0).length).toBeGreaterThanOrEqual(150);
        expect(perHangar.filter((v) => Array.isArray(v) && v.length > 1).length).toBeGreaterThanOrEqual(30);
        expect(perHangar.filter((v) => JSON.stringify(v).includes('slotOnly":true')).length).toBeGreaterThanOrEqual(10);
        expect(okOf('getReservedFighterComposition').filter((v) => v.length > 0).length).toBeGreaterThanOrEqual(20);
        expect(countText('getReservedFighterComposition', '"isGroup":true')).toBeGreaterThanOrEqual(10);
        for (const m of ['getNegativeBFCP', 'getUnusedSpecialists', 'checkShieldGenValue']) {
            expect(okOf(m).filter((v) => v.length > 0).length, `${m} non-empty`).toBeGreaterThanOrEqual(20);
        }
        expect(okOf('getMultipleArcs').filter((v) => v.length > 1).length).toBeGreaterThanOrEqual(30);
        expect(okOf('getActiveFighterCount').filter((v) => v > 1).length).toBeGreaterThanOrEqual(30);
        expect(okOf('groupSystems').filter((v) => v.length > 2).length).toBeGreaterThanOrEqual(30);
        expect(okOf('getStructureSystem').filter((v) => v !== null).length).toBeGreaterThanOrEqual(100);
        expect(steps.filter((e) => e[1] === 'isDestroyed' && 'threw' in e[3]).length).toBeGreaterThanOrEqual(3);
    });
});
