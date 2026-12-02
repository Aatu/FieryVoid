/**
 * Legacy vs TS: client/power.js (window.shipManager.power).
 *
 * Only power.js is loaded for real. Its self-calls (shipManager.power.X) go to the real namespace under
 * test in each world. Everything else it talks to is still legacy: the other shipManager namespaces
 * (systems, criticals) and functions (isDestroyed, isDestroyedByDamage, getTurnDeployed,
 * canManagePowerFromHyperspace), gamedata (and its getShip / isMyShip / isTerrain), weaponManager,
 * officers, confirm, webglScene and console. Each world gets the SAME small hand-written stubs that
 * answer from fields on the seeded fixture and log every call, so the call logs compare entry by entry.
 * Weapon, Shield, Scanner, JumpEngine (a Weapon subclass, as on the server) and ThirdspaceShieldGenerator
 * are constructor functions defined per world; the fixture builds real instances so the instanceof
 * branches run both ways. jQuery is the page's real one, shared (copyLastTurnPower's jQuery.extend, and
 * the jsdom "systemwindow" setPowerClasses toggles classes on, snapshotted after each call).
 *
 * webglScene is present or absent per scenario: legacy reads it as a bare name and throws a
 * ReferenceError when it is missing; the port must throw the same.
 *
 * Each world builds its own copy of the fixture from the same seed; results (including thrown errors),
 * call logs (with the touched system's power entries after every mutating step) and the fixture and
 * namespace state afterwards must all match.
 */
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery, type LegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { compareView, effectiveMode, QUERY_VERBS, summarise, type LogPolicy } from './support/recorder';
import { expectSameLog } from './support/compare';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const $: Any = (window as Any).jQuery;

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

function makeCtors() {
    function Weapon(this: Any) { /* class */ }
    function Shield(this: Any) { /* class */ }
    function Scanner(this: Any) { /* class */ }
    function JumpEngine(this: Any) { /* class */ }
    JumpEngine.prototype = Object.create(Weapon.prototype);
    JumpEngine.prototype.constructor = JumpEngine;
    function ThirdspaceShieldGenerator(this: Any) { /* class */ }
    return { Weapon: Weapon as Any, Shield: Shield as Any, Scanner: Scanner as Any, JumpEngine: JumpEngine as Any, ThirdspaceShieldGenerator: ThirdspaceShieldGenerator as Any };
}
type Ctors = ReturnType<typeof makeCtors>;

const CRITS = ['ForcedOfflineOneTurn', 'ForcedOfflineForTurns', 'OutputReducedOneTurn', 'tmppowerdown', 'OutputReduced'];
const FACTIONS = ['Earth Alliance', 'Vorlon Empire', "Pak'ma'ra Confederacy", 'Narn Regime', 'Vorlon Empire', "Pak'ma'ra Confederacy"];
const EXTRAS = ['shield', 'graviticShield', 'shieldGenerator', 'ThirdspaceShieldGenerator', 'jumpEngine', 'jumpEngine', 'powerCapacitor', 'PlasmaBattery',
    'PlasmaBattery', 'PakmaraPlasmaWeb', 'SWScanner', 'AntiquatedScanner', 'hangar', 'thruster', 'other'];

function makeFixture(seed: number, C: Ctors) {
    const R = createRandom(seed);
    const turn = R.int(1, 6);
    let sid = 100;
    const nextId = () => { const id = sid++; return R.chance(0.08) ? String(id) : id; };

    const makePower = (sys: Any) => {
        const n = R.pick([0, 1, 1, 2, 2, 3, 4, 5]);
        const out: Any[] = [];
        for (let i = 0; i < n; i++) {
            out.push({
                id: R.chance(0.5) ? null : R.int(1, 999), shipid: 0, systemid: sys.id,
                type: R.pick<Any>([1, 1, 2, 2, 2, 3, 3, '2', '1', 4]),
                turn: R.pick<Any>([turn, turn, turn, turn - 1, turn - 1, turn - 1, turn - 2, String(turn), String(turn - 1), turn + 1]),
                amount: R.pick<Any>([0, 1, 1, 1, 2, 3, '2', -1])
            });
        }
        return out;
    };

    const makeSystem = (kind: string): Any => {
        let sys: Any;
        if (kind === 'weapon' || kind === 'PakmaraPlasmaWeb') sys = new C.Weapon();
        else if (kind === 'jumpEngine') sys = new C.JumpEngine();
        else if (kind === 'shield' && R.chance(0.8)) sys = new C.Shield();
        else if (kind === 'ThirdspaceShieldGenerator' && R.chance(0.8)) sys = new C.ThirdspaceShieldGenerator();
        else if ((kind === 'scanner' || kind === 'elintScanner') && R.chance(0.7)) sys = new C.Scanner();
        else sys = {};
        Object.assign(sys, {
            id: nextId(), name: kind === 'cnC' ? 'cnC' : kind, displayName: kind === 'cnC' ? 'C&C' : kind.toUpperCase(),
            location: R.pick<Any>([0, 0, 1, 2, 3, 4, '1']),
            powerReq: R.pick<Any>([0, 0, 1, 1, 2, 3, 4, '2', -2, undefined]),
            output: R.pick<Any>([0, 1, 2, 3, 4, 5, 6, 8, '3']),
            outputMod: R.pick<Any>([0, 0, 0, -1, -2, 1, undefined]),
            maxhealth: R.int(4, 30),
            destroyed: R.chance(0.1),
            fxDestroyed: R.chance(0.12),
            fxOutAdj: R.pick([0, 0, 1, -1]),
            fxDamage: R.int(0, 20),
            fxFiring: R.chance(0.2),
            fxLoaded: R.chance(0.6),
            fxMeteor: R.chance(0.2),
            fxShunt: R.chance(0.5),
            fxMayShunt: R.chance(0.6),
            fxIonFull: R.chance(0.15),
            criticals: Array.from({ length: R.pick([0, 0, 0, 1, 1, 2]) }, () => ({
                phpclass: R.pick(CRITS), turn: R.pick<Any>([turn, turn - 1, turn - 2, String(turn)]), active: R.chance(0.6)
            }))
        });
        sys.power = R.chance(0.03) ? R.pick<Any>([undefined, null]) : makePower(sys);
        {
            const answer = ['scanner', 'elintScanner', 'SWScanner', 'AntiquatedScanner'].includes(kind) ? R.chance(0.95) : R.chance(0.04);
            sys.isScanner = fn('sys.isScanner', () => answer);
        }
        if (R.chance(0.45) || kind.includes('canner')) sys.boostable = true;
        sys.boostEfficiency = R.chance(0.015) ? undefined : R.pick<Any>([1, 1, 2, '3', 'output+1', 'output+1', 0, 'x']);
        if (R.chance(0.95)) { const hm = R.chance(0.5); sys.hasMaxBoost = fn('sys.hasMaxBoost', () => hm); }
        sys.maxBoostLevel = R.pick<Any>([0, 1, 1, 2, 3, '2', undefined]);
        sys.onBoostIncrease = fn('sys.onBoostIncrease', () => undefined);
        sys.onBoostDecrease = fn('sys.onBoostDecrease', () => undefined);
        if (R.chance(0.3)) sys.overloadable = true;
        if (R.chance(0.08)) sys.alwaysoverloading = true;
        sys.overloadshots = R.pick<Any>([0, 0, 0, 1, 2, undefined]);
        sys.extraoverloadshots = R.pick<Any>([0, 1, 2, 3, undefined]);
        if (R.chance(0.1)) sys.powerLocked = true;
        if (R.chance(0.1)) sys.canOffLine = true;
        if (R.chance(0.1)) sys.active = R.pick([true, 1]);
        if (R.chance(0.08)) sys.parentId = R.pick<Any>([0, -1, '0', 99999]);
        if (kind === 'weapon' || kind === 'PakmaraPlasmaWeb' || R.chance(0.05)) {
            sys.weapon = true;
            sys.loadingtime = R.pick<Any>([0, 1, 1, 2, 3, '2', undefined]);
        }
        if (kind === 'PakmaraPlasmaWeb') {
            sys.fireOrders = Array.from({ length: R.int(0, 3) }, () => ({ firingMode: R.pick<Any>(['2', '2', 2, '1', 1]) }));
        }
        if (kind === 'reactor') {
            if (R.chance(0.25)) sys.edfDrain = R.pick([1, 2, 5]);
            if (R.chance(0.2)) sys.fixedPower = true;
            sys.output = R.pick([8, 10, 12, 15, 20, 25]);
            sys.powerReq = 0;
        }
        if (kind === 'jumpEngine') {
            if (R.chance(0.5)) { const m = R.chance(0.4); sys.isMaintainingVortex = fn('je.isMaintainingVortex', () => m); }
            if (R.chance(0.6)) { const c = R.chance(0.5); sys.chargesVortexUpkeep = fn('je.chargesVortexUpkeep', () => c); }
            if (R.chance(0.4)) { const d = R.pick([0, 2, 3, 5]); sys.getVortexUpkeepDraw = fn('je.getVortexUpkeepDraw', () => d); }
            if (R.chance(0.3)) { const d = R.pick([0, 3]); sys.getAbductionPowerDraw = fn('je.getAbductionPowerDraw', () => d); }
            if (R.chance(0.3)) { const d = R.pick([0, 1, 4]); sys.getChargeBoostPowerDraw = fn('je.getChargeBoostPowerDraw', () => d); }
            if (R.chance(0.3)) { const k = R.pick([0, 1, 2]); sys.getRepeatableBoost = fn('je.getRepeatableBoost', (a: number) => Math.max(0, a - k)); }
            if (R.chance(0.4)) {
                sys.fxAbduct = R.chance(0.6);
                sys.getAbductionOrder = fn('je.getAbductionOrder', () => sys.fxAbduct);
                sys.removeAbductionOrder = fn('je.removeAbductionOrder', () => { sys.fxAbduct = false; });
            }
            if (sys.powerReq === 0 || sys.powerReq === undefined) sys.powerReq = R.pick([0, 2, 5]);
            sys.maxhealth = R.pick([6, 8, 10, 12]);
            sys.fxDamage = R.pick([0, 1, 2, sys.maxhealth / 2, sys.maxhealth / 2, sys.maxhealth]); // exactly half: the warning's boundary
        }
        if (kind === 'powerCapacitor') sys.active = R.chance(0.6);
        if (kind === 'shieldGenerator') sys.destroyed = R.chance(0.35);
        if (kind === 'shieldGenerator' || kind === 'ThirdspaceShieldGenerator') {
            sys.onTurnOff = fn('gen.onTurnOff', () => undefined);
            sys.onTurnOn = fn('gen.onTurnOn', () => undefined);
        }
        if (kind === 'dockingBay') {
            sys.isDockingBay = R.chance(0.9);
            sys.sharesDockedPower = R.chance(0.85);
        }
        // getBoost sums with +, so string amounts concatenate ("1" + "2" = "12"); countBoostPowerUsed's
        // output+1 loop then runs that many times, building a string. Keep string amounts (and string
        // outputs) off those systems so a run stays finite; other systems still see them.
        if (sys.boostEfficiency === 'output+1' && Array.isArray(sys.power)) {
            for (const p of sys.power) if (typeof p.amount === 'string') p.amount = Number(p.amount);
            if (typeof sys.output === 'string') sys.output = Number(sys.output);
        }
        return sys;
    };

    const nShips = R.int(5, 9);
    const ships: Any[] = [];
    for (let i = 1; i <= nShips; i++) {
        const flight = R.chance(0.2);
        const ship: Any = {
            id: R.chance(0.15) ? String(i) : i, name: `Ship ${i}`, faction: R.pick(FACTIONS), userid: R.pick([1, 1, 2, 3]), team: R.pick([1, 2]),
            shipSizeClass: R.pick([-1, 0, 1, 2, 3, 3, 5]), flight: flight ? R.pick<Any>([true, true, 1]) : R.pick<Any>([false, undefined]),
            base: !flight && R.chance(0.2), unavailable: R.chance(0.1), mine: !flight && R.chance(0.05),
            removed: R.chance(0.4), fxDestroyed: R.chance(0.1), fxDestroyedByDamage: R.chance(0.1), fxReactorDead: R.chance(0.08),
            fxDeploy: R.pick([turn - 1, turn, turn, turn + 1]), fxHyper: R.chance(0.5),
            fxRBonus: R.pick([0, 0, 1, 2]), fxETB: R.pick([0, 0, 1]), systems: []
        };
        const gen = R.chance(0.6);
        ship.checkShieldGenerator = fn('ship.checkShieldGenerator', () => gen);
        if (flight) {
            const n = R.int(1, 6);
            for (let f = 0; f < n; f++) {
                const subs = Array.from({ length: R.int(0, 3) }, () => makeSystem(R.pick(['weapon', 'weapon', 'scanner', 'engine', 'jumpEngine'])));
                if (R.chance(0.03)) subs.push(null as Any);
                const fighter: Any = { id: nextId(), name: 'fighter', displayName: 'Fighter', systems: R.chance(0.05) ? undefined : subs, power: [], output: 0, powerReq: 0, fxDestroyed: R.chance(0.2) };
                fighter.isScanner = fn('fighter.isScanner', () => false);
                ship.systems.push(fighter);
            }
        } else {
            const S = ship.systems;
            if (R.chance(0.92)) S.push(makeSystem('reactor'));
            if (ship.base && R.chance(0.6)) S.push(makeSystem('reactor'));
            if (R.chance(0.8)) S.push(makeSystem('cnC'));
            for (let k = R.int(0, 3); k > 0; k--) S.push(makeSystem(R.pick(['scanner', 'scanner', 'elintScanner'])));
            for (let k = R.int(0, 2); k > 0; k--) S.push(makeSystem('engine'));
            for (let k = R.int(0, 4); k > 0; k--) S.push(makeSystem('weapon'));
            for (let k = R.int(0, 4); k > 0; k--) S.push(makeSystem(R.pick(EXTRAS)));
            if (ship.faction === 'Vorlon Empire' && R.chance(0.6)) S.push(makeSystem('powerCapacitor'));
            if (ship.faction === "Pak'ma'ra Confederacy" && R.chance(0.85)) { S.push(makeSystem('PlasmaBattery')); S.push(makeSystem('PakmaraPlasmaWeb')); S.push(makeSystem('scanner')); }
            if (R.chance(0.4)) S.push(makeSystem('dockingBay'));
            if (R.chance(0.3)) S.push(makeSystem('jumpEngine'));
            if (R.chance(0.3)) { S.push(makeSystem('graviticShield')); S.push(makeSystem('shieldGenerator')); }
            for (let k = S.length - 1; k > 0; k--) { if (R.chance(0.3)) { const j = R.int(0, k); [S[k], S[j]] = [S[j], S[k]]; } }
            S.forEach((s: Any, idx: number) => { if (idx > 0 && R.chance(0.06)) s.parentId = S[R.int(0, idx - 1)].id; });
            // A Vorlon hull: a Mag-Grav (fixedPower) reactor and capacitor-fed jump drives that pay an upkeep.
            if (ship.faction === 'Vorlon Empire') {
                if (R.chance(0.5)) S.push(makeSystem('jumpEngine'));
                for (const sys of S) {
                    if (sys.name === 'reactor') sys.fixedPower = R.chance(0.75);
                    if (sys.name === 'jumpEngine' && R.chance(0.8)) {
                        const c = R.chance(0.7), d = R.pick([0, 2, 4]);
                        sys.chargesVortexUpkeep = fn('je.chargesVortexUpkeep', () => c);
                        sys.getVortexUpkeepDraw = fn('je.getVortexUpkeepDraw', () => d);
                    }
                }
            }
            if (R.chance(0.02)) S.push(null);
            if (R.chance(0.04) && S.length) delete R.pick<Any>(S.filter((x: Any) => x)).isScanner;
        }
        for (const s of ship.systems) if (s && Array.isArray(s.power)) for (const p of s.power) p.shipid = ship.id;
        ships.push(ship);
    }
    // Docking bays: list other ships (some removed, some not, some missing), as full entries or bare ids.
    for (const ship of ships) {
        for (const bay of ship.systems) {
            if (!bay || bay.name !== 'dockingBay') continue;
            const ids = Array.from({ length: R.pick([0, 1, 2, 2, 3, 3]) }, () => (R.chance(0.1) ? 999 : R.chance(0.1) ? ship.id : R.pick(ships).id));
            if (R.chance(0.6)) bay.shipsDocked = ids.map((shipId) => ({ shipId }));
            else { bay.shipsDocked = R.pick<Any>([[], undefined]); bay.sharesDockedPowerIds = ids; }
        }
    }
    return {
        ships,
        game: { turn, thisplayer: R.pick([1, 2]), gamephase: R.pick([1, 1, 1, 2, 3, -1, -2]), rules: { desperate: R.pick<Any>([undefined, undefined, -1, 1, 2]) } }
    };
}

type Fixture = ReturnType<typeof makeFixture>;

interface Spec { seed: number; officers: boolean; webgl: boolean }

/** The still-legacy collaborators: answers from the fixture fields, every call logged. */
function makeCollaborators(fx: Fixture, spec: Spec, C: Ctors) {
    const logged = (name: string, impl: (...a: Any[]) => unknown) => function (...args: Any[]) { note(name, args); return impl(...args); };
    const crits = (s: Any) => (s && Array.isArray(s.criticals) ? s.criticals : []);
    const shipManager: Any = {
        systems: {
            isDestroyed: logged('systems.isDestroyed', (_ship: Any, s: Any) => !!(s && (s.fxDestroyed || s.destroyed))),
            getOutput: logged('systems.getOutput', (_ship: Any, s: Any) => s.output + s.fxOutAdj),
            getSystemByName: logged('systems.getSystemByName', (ship: Any, name: string) => {
                for (const s of ship.systems) if (s && s.name === name) return s;
                return null;
            }),
            initializeSystem: logged('systems.initializeSystem', (s: Any) => s),
            getSystem: logged('systems.getSystem', (ship: Any, id: Any) => {
                for (const s of ship.systems) if (s && s.id == id) return s;
                return null;
            }),
            getRemainingHealth: logged('systems.getRemainingHealth', (s: Any) => s.maxhealth - s.fxDamage),
            isReactorDestroyed: logged('systems.isReactorDestroyed', (ship: Any) => !!ship.fxReactorDead)
        },
        criticals: {
            hasCritical: logged('criticals.hasCritical', (s: Any, name: string) => crits(s).filter((c: Any) => c.phpclass === name && c.active).length),
            hasCriticalOnTurn: logged('criticals.hasCriticalOnTurn', (s: Any, name: string, t: Any) => crits(s).some((c: Any) => c.phpclass === name && c.turn == t))
        },
        isDestroyed: logged('shipManager.isDestroyed', (ship: Any) => !!ship.fxDestroyed),
        isDestroyedByDamage: logged('shipManager.isDestroyedByDamage', (ship: Any) => !!ship.fxDestroyedByDamage),
        getTurnDeployed: logged('shipManager.getTurnDeployed', (ship: Any) => ship.fxDeploy),
        canManagePowerFromHyperspace: logged('shipManager.canManagePowerFromHyperspace', (ship: Any) => ship.fxHyper)
    };
    const gamedata: Any = {
        ...fx.game, ships: fx.ships,
        isTerrain: logged('gamedata.isTerrain', (size: Any, userid: Any) => size >= 5 || userid === -5),
        getShip: logged('gamedata.getShip', (id: Any) => fx.ships.find((s: Any) => s.id == id)),
        isMyShip: logged('gamedata.isMyShip', (ship: Any) => ship.userid == gamedata.thisplayer)
    };
    const weaponManager = {
        isLoaded: logged('weaponManager.isLoaded', (s: Any) => s.fxLoaded),
        hasFiringOrder: logged('weaponManager.hasFiringOrder', (_ship: Any, s: Any) => s.fxFiring),
        unSelectWeapon: logged('weaponManager.unSelectWeapon', () => undefined),
        hasMeteorDefence: logged('weaponManager.hasMeteorDefence', (_ship: Any, s: Any) => s.fxMeteor),
        removeMeteorDefence: logged('weaponManager.removeMeteorDefence', (_ship: Any, s: Any) => { s.fxMeteor = false; })
    };
    const officers = {
        shuntAllowed: logged('officers.shuntAllowed', (_ship: Any, s: Any) => s.fxShunt),
        reactorBonus: logged('officers.reactorBonus', (ship: Any) => ship.fxRBonus),
        efficientTransferBonus: logged('officers.efficientTransferBonus', (ship: Any) => ship.fxETB),
        ionBoostFull: logged('officers.ionBoostFull', (_ship: Any, s: Any) => s.fxIonFull),
        mayShunt: logged('officers.mayShunt', (_ship: Any, s: Any) => s.fxMayShunt)
    };
    const confirm = { error: logged('confirm.error', () => undefined), warning: logged('confirm.warning', () => undefined) };
    const webglScene = { customEvent: logged('webglScene.customEvent', () => undefined) };
    const consoleStub = { log: logged('console.log', () => undefined) };
    const globals: Record<string, unknown> = {
        shipManager, gamedata, weaponManager, confirm, jQuery: $,
        Weapon: C.Weapon, Shield: C.Shield, Scanner: C.Scanner, JumpEngine: C.JumpEngine, ThirdspaceShieldGenerator: C.ThirdspaceShieldGenerator
    };
    if (spec.officers) globals.officers = officers;
    if (spec.webgl) globals.webglScene = webglScene;
    return { globals, consoleStub };
}

const GLOBAL_KEYS = ['shipManager', 'gamedata', 'weaponManager', 'confirm', 'officers', 'webglScene', 'Weapon', 'Shield', 'Scanner', 'JumpEngine', 'ThirdspaceShieldGenerator'];

function subSystemsOf(ship: Any): Any[] {
    const out: Any[] = [];
    for (const s of ship.systems) {
        if (!s) continue;
        if (ship.flight) { if (Array.isArray(s.systems)) out.push(...s.systems.filter((x: Any) => x)); } else out.push(s);
    }
    return out;
}

/**
 * The members something outside power.js calls by name (legacy and TS client files, the React power UI, system
 * classes; grep of client/ and client-ts/, 2026-12-02). In boundary mode only these (and the data members) are
 * driven and shape-compared, so renaming, inlining or splitting any OTHER member (internal: checkBoostValid,
 * countBoostReqPower, setOverloading, getAllReactors... - 14 of the 53 methods today) is a refactor: their behaviour is still
 * compared through the public members that use them. Renaming a PUBLIC member fails (its step throws in TS).
 * When a file outside starts calling an internal member, add it here.
 */
const PUBLIC = ['repeatLastTurnPower', 'copyLastTurnPower', 'isForcedOffline', 'isVortexExemptSystem', 'isMaintainingVortex',
    'getVortexUpkeepReserved', 'getVortexMaintainBlockers', 'isVortexLockedOffline', 'setPowerClasses', 'getHighestSensorsId',
    'getShipsGraviticShield', 'getShipsNegativePower', 'getCapacitorShipsNegativePower', 'getPlasmaBatteryShipsNegativePower', 'getReactorPower',
    'getDockedPowerSummary', 'isPowerless', 'isOfflineOnTurn', 'isOffline', 'setOnline', 'getBoost', 'isBoosted', 'countBoostPowerUsed', 'canBoost',
    'canDeboost', 'canOverload', 'unsetBoost', 'setBoost', 'stopOverloading', 'isOverloading', 'isOverloading', 'clickPlus', 'clickMinus',
    'offlineAll', 'onOfflineClicked', 'onlineAll', 'onOnlineClicked', 'onOverloadClicked', 'onStopOverloadClicked'];
/** Whether the scenario drives (and the shape test names) this member in the mode in force. */
const driven = (name: string) => effectiveMode(POLICY) === 'strict' || PUBLIC.includes(name);
/** The published shape as compared: in boundary mode without the internal members' names. */
function comparedShape(shape: Any) {
    if (effectiveMode(POLICY) === 'strict') return shape;
    const keep = (k: string) => typeof shape.plain[k] !== 'string' || !String(shape.plain[k]).startsWith('[function') || PUBLIC.includes(k);
    return { ...shape, keys: shape.keys.filter(keep), plain: Object.fromEntries(Object.entries(shape.plain).filter(([k]) => keep(k))) };
}

const MUTATORS = ['setPowerClasses', 'setOnline', 'setBoost', 'unsetBoost', 'setOverloading', 'stopOverloading', 'clickPlus', 'clickMinus', 'offlineAll',
    'onlineAll', 'onOfflineClicked', 'onOnlineClicked', 'onOverloadClicked', 'onStopOverloadClicked', 'applyForcedOfflineEntry', 'copyLastTurnPower'];

/** Every method, over every ship and system, plus edge values and a random sequence of power changes. */
function runSteps(P: Any, fx: Fixture, spec: Spec, env: Env, G: Any) {
    const R = createRandom(spec.seed * 13 + 5);
    const gd = G.gamedata;
    const step = (name: string, args: unknown[], edge = false) => {
        if (!driven(name)) return undefined;
        const out = outcome(() => digest(P[name](...args)));
        env.log.push(['step', name, summarise(args), out, edge]);
        return out;
    };
    const ships = fx.ships;
    const T = fx.game.turn;

    // Edge values: null / empty arguments, where most methods throw.
    const methods = effectiveMode(POLICY) === 'strict'
        ? Object.keys(P).filter((k) => typeof P[k] === 'function' && k !== 'repeatLastTurnPower')
        : PUBLIC.filter((k) => k !== 'repeatLastTurnPower'); // a fixed list: a renamed internal member must not change the steps
    for (const m of methods) {
        for (const args of [[], [null], [null, null], [{}], [{}, {}], [{ systems: [] }, { power: [] }], [{ systems: [null] }, { id: 1, name: 'x', power: [] }],
            [{ systems: [] }, { id: '7', name: 'reactor', power: [{ type: '1', turn: String(T), amount: '1' }] }, String(T)]]) step(m, args, true);
    }

    const readPass = () => {
        for (const ship of ships) {
            for (const m of ['isMaintainingVortex', 'hasVortexUpkeepDrive', 'getVortexUpkeepReserved', 'getVortexMaintainBlockers', 'getHighestSensorsId',
                'getRemainingFreeablePower', 'getAllReactors', 'getDockedPowerSummary', 'getDockedPowerShared', 'isPowerManageable',
                'countPossiblePower', 'countTotalEffectiveEW']) step(m, [ship]);
            // A flight has no reactor: its balance is never asked for in the game (a few still are, for the throw).
            if (!ship.flight || R.chance(0.2)) step('isPowerless', [ship]);
            for (const loc of [0, 1, 2, 3, 4, '1']) step('getPowerNeedForSection', [ship, loc]);
            const reactor = ship.systems.find((s: Any) => s && s.name === 'reactor');
            if (!ship.flight || R.chance(0.2)) step('getReactorPower', [ship, reactor]);
            if (R.chance(0.3)) step('getReactorPower', [ship, R.pick(ship.systems)]);
            for (const sys of subSystemsOf(ship)) {
                for (const m of ['isForcedOffline', 'isVortexLockedOffline', 'isOffline', 'isBoosted', 'countBoostReqPower', 'countBoostPowerUsed', 'canBoost',
                    'canDeboost', 'canOverload', 'isOverloading', 'flightSystemsNamed', 'checkBoostValid']) step(m, [ship, sys]);
                for (const m of ['isVortexExemptSystem', 'getBoost']) step(m, [sys]);
                for (const t of [T, T - 1, String(T), T + 1]) { step('isOfflineOnTurn', [ship, sys, t]); step('getBoostOnTurn', [sys, t]); }
            }
        }
    };

    readPass();
    // isBoosted's deployment branch: phase -1 on later turns, for every ship's systems.
    const savedPhase = gd.gamephase, savedTurn = gd.turn, savedPlayer = gd.thisplayer;
    for (const phase of [-1, 1]) {
        for (const turn of [T, 1, T + 1]) {
            gd.gamephase = phase; gd.turn = turn;
            for (const ship of ships) for (const sys of subSystemsOf(ship)) step('isBoosted', [ship, sys]);
        }
    }
    gd.gamephase = savedPhase; gd.turn = savedTurn;

    // Whole-game lists, for each player, turn and phase.
    const wholeGame = () => {
        for (const player of [1, 2, 3]) {
            for (const turn of [T, T + 1, T - 1]) {
                gd.thisplayer = player; gd.turn = turn;
                for (const m of ['getShipsGraviticShield', 'getShipsNegativePower', 'getCapacitorShipsNegativePower', 'getPlasmaBatteryShipsNegativePower']) step(m, []);
            }
        }
        gd.thisplayer = savedPlayer; gd.turn = savedTurn;
        for (const phase of [-2, 1]) { gd.gamephase = phase; for (const ship of ships) step('getDockedPowerSummary', [ship]); }
        gd.gamephase = savedPhase;
    };
    wholeGame();

    // A random sequence of power changes, mostly by the owner in phase 1, each followed by a few reads.
    const all = ships.flatMap((ship: Any) => subSystemsOf(ship).map((sys: Any) => [ship, sys]));
    const fighters = ships.filter((s: Any) => s.flight).flatMap((ship: Any) => ship.systems.filter((x: Any) => x).map((f: Any) => [ship, f]));
    // Systems with their own branches, picked more often.
    const rare = all.filter(([ship, sys]: Any) => ['graviticShield', 'shieldGenerator', 'ThirdspaceShieldGenerator', 'jumpEngine', 'reactor', 'scanner', 'PlasmaBattery'].includes(sys.name)
        || (ship.faction === 'Vorlon Empire' && sys.weapon) || sys.overloadable);
    const nSteps = 260;
    for (let k = 0; k < nSteps && all.length; k++) {
        const [ship, sys] = R.chance(0.04) && fighters.length ? R.pick(fighters) : R.chance(0.3) && rare.length ? R.pick(rare) : R.pick(all);
        gd.thisplayer = R.chance(0.75) ? ship.userid : R.pick([1, 2, 3]);
        gd.gamephase = R.chance(0.8) ? 1 : R.pick([2, 3, -1, '1']);
        gd.turn = R.chance(0.9) ? T : R.pick([T + 1, T - 1]);
        const m = R.pick(MUTATORS);
        if (m === 'setPowerClasses') {
            const el = $('<div class="system"></div>');
            if (R.chance(0.3)) el.addClass('offline');
            if (R.chance(0.1)) el.addClass('boosted');
            const out = step(m, [ship, sys, el]);
            env.log.push(['dom', el[0].className, out]);
        } else if (m === 'setOnline') {
            step(m, R.chance(0.5) ? [ship, sys] : [ship, sys, R.pick([true, false, 0])]);
        } else {
            step(m, [ship, sys]);
        }
        env.log.push(['power', sys.id, toPlain(sys.power)]);
        if (R.chance(0.4)) {
            const reactor = ship.systems.find((s: Any) => s && s.name === 'reactor');
            if (!ship.flight) step('getReactorPower', [ship, reactor]);
            step('isOffline', [ship, sys]);
            step('getBoost', [sys]);
            step('isOverloading', [ship, sys]);
        }
        if (R.chance(0.03)) step('repeatLastTurnPower', []);
    }
    // Off then on again, by the owner in phase 1, for the systems with their own branches.
    for (const [ship, sys] of rare) {
        gd.thisplayer = ship.userid; gd.gamephase = 1; gd.turn = T;
        for (const m of ['onOfflineClicked', 'onOnlineClicked', 'onOverloadClicked', 'onStopOverloadClicked']) {
            step(m, [ship, sys]);
            env.log.push(['power', sys.id, toPlain(sys.power)]);
        }
    }
    gd.thisplayer = savedPlayer; gd.gamephase = savedPhase; gd.turn = savedTurn;

    // Next turn: copy last turn's power for every owner, then read everything again.
    for (const player of [1, 2]) { gd.thisplayer = player; gd.turn = T + 1; step('repeatLastTurnPower', []); }
    gd.thisplayer = savedPlayer;
    readPass();
    wholeGame();
    gd.turn = savedTurn;
}

interface Result { log: unknown[]; state: unknown; shape: unknown }

function snapshot(fx: Fixture, P: Any) {
    return toPlain({ ships: fx.ships, walk: P.dockedPowerWalk, exempt: P.vortexMaintainExemptNames });
}

function runLegacy(spec: Spec): Result {
    const env: Env = { log: [] };
    active = env;
    const C = makeCtors();
    const fx = makeFixture(spec.seed, C);
    const { globals, consoleStub } = makeCollaborators(fx, spec, C);
    const W: LegacyWorld = createLegacyWorld(['client/power.js'], { ...globals, console: consoleStub });
    const P = W.shipManager.power;
    const shape = { keys: forInKeys(P), plain: toPlain(P), namespaces: Object.keys(W.shipManager) };
    runSteps(P, fx, spec, env, W);
    return { log: env.log, state: snapshot(fx, P), shape };
}

function runTs(spec: Spec): Result {
    const env: Env = { log: [] };
    active = env;
    const C = makeCtors();
    const fx = makeFixture(spec.seed, C);
    const { globals, consoleStub } = makeCollaborators(fx, spec, C);
    const w = window as Any;
    const g = globalThis as Any;
    const saved = new Map<string, PropertyDescriptor | undefined>();
    for (const k of GLOBAL_KEYS) { saved.set('w:' + k, Object.getOwnPropertyDescriptor(w, k)); saved.set('g:' + k, Object.getOwnPropertyDescriptor(g, k)); }
    const savedLog = console.log;
    try {
        for (const k of GLOBAL_KEYS) {
            for (const obj of [w, g]) {
                if (k in globals) Object.defineProperty(obj, k, { value: globals[k], configurable: true, writable: true, enumerable: true });
                else delete obj[k];
            }
        }
        console.log = consoleStub.log as Any;
        loadPortedFiles(['client/power.js'], window);
        const P = w.shipManager.power;
        const shape = { keys: forInKeys(P), plain: toPlain(P), namespaces: Object.keys(w.shipManager) };
        runSteps(P, fx, spec, env, w);
        return { log: env.log, state: snapshot(fx, P), shape };
    } finally {
        console.log = savedLog;
        for (const k of GLOBAL_KEYS) {
            for (const [obj, tag] of [[w, 'w:'], [g, 'g:']] as const) {
                const d = saved.get(tag + k);
                if (d) Object.defineProperty(obj, k, d); else delete obj[k];
            }
        }
    }
}

const SPECS: Spec[] = Array.from({ length: Number(process.env.POWER_N || 48) }, (_, i) => ({ seed: 3001 + i * 37, officers: i % 3 !== 2, webgl: i % 4 !== 3 }));

const allLegacySteps: Any[] = [];
const allLegacyLog: Any[] = [];

/**
 * Boundary mode (the test-dependability audit): the collaborators' lookups are inputs, not outcomes. Their
 * answers drive what each step returns, the power entries logged after every mutating step and the final
 * fixture state, all still compared. What is compared of the log: the calls that change something or leave
 * power.js (unSelectWeapon, removeMeteorDefence, onBoost*, onTurnOn/Off, removeAbductionOrder, confirm.*,
 * webglScene.customEvent, console.log), in their order. FV_LOG_MODE=strict
 * compares the whole log as before.
 */
const POLICY: LogPolicy = {
    mode: 'boundary',
    markers: ['step', 'power', 'dom'],
    // QUERY_VERBS: systems.get* / is*, criticals.has*, shipManager.is* / get* / can*, gamedata.*, weaponManager
    // isLoaded / hasFiringOrder / hasMeteorDefence, sys.isScanner / hasMaxBoost, je.get* / is*, ship.checkShieldGenerator.
    queries: [QUERY_VERBS, 'officers', 'systems.initializeSystem', 'je.chargesVortexUpkeep']
};

describe('client/power.js (window.shipManager.power)', () => {
    it('publishes the same members, in the same order, with the same names', () => {
        const legacy = runLegacy(SPECS[0]!);
        const ts = runTs(SPECS[0]!);
        expect(comparedShape(ts.shape)).toEqual(comparedShape(legacy.shape));
        expect((legacy.shape as Any).keys.length).toBe(54);
        // PUBLIC names only members legacy has (a typo there would silently drop a member from the boundary run).
        for (const m of PUBLIC) expect(typeof (legacy.shape as Any).plain[m], m).toBe('string');
        expect((legacy.shape as Any).plain.vortexMaintainExemptNames).toEqual(['jumpEngine', 'reactor', 'scanner', 'elintScanner', 'SWScanner', 'AntiquatedScanner']);
        expect((legacy.shape as Any).plain.dockedPowerWalk).toBe(false);
    });

    describe.each(SPECS.map((s) => [`seed ${s.seed}${s.officers ? '' : ' (no officers)'}${s.webgl ? '' : ' (no webglScene)'}`, s] as const))('%s', (_label, spec) => {
        it('gives the same results, call logs and final fixture state', () => {
            const legacy = runLegacy(spec);
            const ts = runTs(spec);
            expectSameLog(ts.log, legacy.log, POLICY);
            expect(ts.state).toEqual(legacy.state);
            for (const e of legacy.log as Any[]) { allLegacyLog.push(e); if (e[0] === 'step') allLegacySteps.push(e); }
        });
    });

    it('guards: every method is called often, reaches several answers, and mostly does not throw', () => {
        const steps = allLegacySteps.filter((e) => !e[4]);
        const stats = new Map<string, { n: number; t: number; f: number; threw: number; values: Set<string> }>();
        for (const e of steps) {
            const st = stats.get(e[1]) ?? { n: 0, t: 0, f: 0, threw: 0, values: new Set<string>() };
            st.n++;
            if ('threw' in e[3]) { if (e[3].threw !== 'ReferenceError: webglScene is not defined') st.threw++; }
            else {
                if (e[3].ok === true) st.t++;
                if (e[3].ok === false) st.f++;
                st.values.add(JSON.stringify(e[3].ok ?? null).slice(0, 300));
            }
            stats.set(e[1], st);
        }
        const report = [...stats].map(([m, s]) => `${m} n=${s.n} t=${s.t} f=${s.f} threw=${s.threw} vals=${s.values.size}`);
        if (process.env.POWER_STATS) console.info(report.join('\n'));
        if (process.env.POWER_STATS) {
            const msgs = new Map<string, number>();
            for (const e of steps) if ('threw' in e[3]) { const k = `${e[1]}: ${e[3].threw}`; msgs.set(k, (msgs.get(k) ?? 0) + 1); }
            console.info([...msgs].sort((x, y) => y[1] - x[1]).slice(0, 40).map(([k, n]) => `THROW ${n} ${k}`).join('\n'));
        }
        expect.soft(steps.length).toBeGreaterThan(80000);
        const W = createLegacyWorld(['client/power.js'], { shipManager: {} });
        const legacyMethods = Object.keys(W.shipManager.power).filter((k) => typeof W.shipManager.power[k] === 'function' && driven(k));
        for (const m of legacyMethods) expect.soft(stats.get(m)?.n ?? 0, m).toBeGreaterThanOrEqual(m === 'repeatLastTurnPower' ? 100 : 400);
        const BOOLEAN = ['isForcedOffline', 'isVortexExemptSystem', 'isMaintainingVortex', 'hasVortexUpkeepDrive', 'isVortexLockedOffline', 'isPowerManageable',
            'isPowerless', 'isOfflineOnTurn', 'isOffline', 'isBoosted', 'canBoost', 'canDeboost', 'canOverload', 'isOverloading', 'checkBoostValid'];
        for (const m of BOOLEAN.filter(driven)) {
            expect.soft(stats.get(m)!.t, `${m} true`).toBeGreaterThanOrEqual(20);
            expect.soft(stats.get(m)!.f, `${m} false`).toBeGreaterThanOrEqual(20);
        }
        // Methods that return nothing on success: every outcome is undefined, so distinct answers don't apply.
        const VOID = ['repeatLastTurnPower', 'copyLastTurnPower', 'applyForcedOfflineEntry', 'setOnline', 'unsetBoost', 'setBoost', 'setOverloading', 'stopOverloading',
            'clickPlus', 'clickMinus', 'offlineAll', 'onlineAll', 'onOfflineClicked', 'onOnlineClicked', 'onOverloadClicked', 'onStopOverloadClicked'];
        for (const m of legacyMethods.filter((x) => !BOOLEAN.includes(x) && !VOID.includes(x))) {
            expect.soft(stats.get(m)!.values.size, `${m} distinct answers`).toBeGreaterThanOrEqual(3);
        }
        // (webglScene ReferenceErrors, a quarter of the scenarios on purpose, are not counted.)
        const THROWY: Record<string, number> = { countTotalEffectiveEW: 0.7, countBoostReqPower: 0.2, countBoostPowerUsed: 0.2, clickPlus: 0.3, clickMinus: 0.3 };
        for (const m of legacyMethods) {
            const st = stats.get(m)!;
            expect.soft(st.threw / st.n, `${m} throw rate`).toBeLessThan(THROWY[m] ?? 0.15);
        }
        // Named rare branches and messages.
        // The boundary view is not vacuous: what it keeps of the call log (beyond the step / power / dom markers).
        const kept = new Map<string, number>();
        for (const e of compareView(allLegacyLog, { ...POLICY, mode: 'boundary' }) as Any[]) if (!POLICY.markers!.includes(e[0])) kept.set(e[0], (kept.get(e[0]) ?? 0) + 1);
        if (process.env.POWER_STATS) process.stderr.write('boundary keeps ' + JSON.stringify(Object.fromEntries(kept)) + ' of ' + allLegacyLog.length + '\n');
        for (const name of ['weaponManager.unSelectWeapon', 'sys.onBoostIncrease', 'sys.onBoostDecrease', 'confirm.error', 'webglScene.customEvent']) {
            expect.soft(kept.get(name) ?? 0, `boundary keeps ${name}`).toBeGreaterThanOrEqual(20);
        }
        const logText = allLegacyLog.map((e) => JSON.stringify(e));
        const count = (text: string) => logText.filter((t) => t.includes(text)).length;
        for (const msg of ['while Power Capacitor is doubling', 'while the Jump Engine is maintaining', 'shield generator has been destroyed',
            'Power up your shield generator first', 'Plasma Batteries cannot be used', 'sufficient energy to boost', 'can not boost this system any further',
            'Jump Drive should only be deactivated', 'I am boosting!']) {
            // Boundary mode: checkBoostValid (internal) is reached only through clickPlus, and no scenario yet gets a Pak'ma'ra
            // scanner that far - a known gap of the boundary run (the audit's pilot), covered in strict mode only.
            if (msg === 'Plasma Batteries cannot be used' && !driven('checkBoostValid')) continue;
            expect.soft(count(msg), msg).toBeGreaterThanOrEqual(3);
        }
        const doms = allLegacyLog.filter((e) => e[0] === 'dom').map((e) => e[1] as string);
        for (const cls of ['forcedoffline', 'offline', 'overload', 'canoverload', 'canboost', 'boosted', 'canoffline']) {
            expect.soft(doms.filter((c) => c.split(' ').includes(cls)).length, `class ${cls}`).toBeGreaterThanOrEqual(5);
        }
        expect.soft(doms.filter((c) => c === 'system').length, 'reactor recovery removes offline').toBeGreaterThanOrEqual(3);
        for (const ev of ['webglScene.customEvent', 'gen.onTurnOff', 'gen.onTurnOn', 'je.removeAbductionOrder', 'weaponManager.removeMeteorDefence',
            'weaponManager.unSelectWeapon', 'sys.onBoostIncrease', 'sys.onBoostDecrease', 'je.getRepeatableBoost', 'officers.shuntAllowed', 'officers.mayShunt',
            'je.getChargeBoostPowerDraw', 'je.getAbductionPowerDraw', 'je.getVortexUpkeepDraw', 'officers.reactorBonus', 'gamedata.getShip']) {
            expect.soft(allLegacyLog.filter((e) => e[0] === ev).length, ev).toBeGreaterThanOrEqual(5);
        }
        expect.soft(steps.filter((e) => 'threw' in e[3] && e[3].threw === 'ReferenceError: webglScene is not defined').length).toBeGreaterThanOrEqual(20);
        const okOf = (m: string) => steps.filter((e) => e[1] === m && 'ok' in e[3]).map((e) => e[3].ok);
        for (const m of ['getShipsGraviticShield', 'getShipsNegativePower', 'getCapacitorShipsNegativePower', 'getPlasmaBatteryShipsNegativePower', 'getVortexMaintainBlockers']) {
            expect.soft(okOf(m).filter((v) => v.length > 0).length, `${m} non-empty`).toBeGreaterThanOrEqual(10);
        }
        expect.soft(okOf('getDockedPowerSummary').filter((v) => v.donors > 0).length, 'docked donors').toBeGreaterThanOrEqual(10);
        expect.soft(okOf('getDockedPowerSummary').filter((v) => v.shared > 0).length, 'docked share').toBeGreaterThanOrEqual(5);
        expect.soft(okOf('getVortexUpkeepReserved').filter((v) => v > 0).length, 'upkeep reserved').toBeGreaterThanOrEqual(10);
        expect.soft(okOf('getReactorPower').filter((v) => typeof v === 'number' && v < 0).length, 'negative balance').toBeGreaterThanOrEqual(50);
        if (driven('getAllReactors')) expect.soft(okOf('getAllReactors').filter((v) => v.length > 1).length, 'two reactors').toBeGreaterThanOrEqual(10);
    });
});
