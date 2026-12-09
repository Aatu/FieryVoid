/**
 * Legacy vs TS: client/ew.js (window.ew).
 *
 * Only ew.js is loaded for real. Its self-calls (ew.X) go to the real object under test in each world.
 * Everything else it talks to is still legacy or page state: shipManager (and its systems, criticals and
 * power namespaces), gamedata (getShip, getElintShips, isMyShip), weaponManager.isOnWeaponArc, mathlib
 * (hex distance, line of sight), officers, nebula, savedOrders, confirm and webglScene. Each world gets the
 * SAME small hand-written stubs that answer from fields on the seeded fixture and log every call, so the
 * call logs compare entry by entry. Positions are Pos instances whose distanceTo is logged too.
 *
 * officers, nebula and savedOrders are optional on the page (read as window.X): each is absent in some
 * seeds (savedOrders is also present without a showNotice function in some). nebula is active in a few.
 * jQuery is the page's real one, shared: the button handlers run against jsdom elements carrying the
 * ship and EW entry as jQuery data, read back after each click.
 *
 * Covered: every reader over every ship, ship pair and EW type, in Initial Orders and in the late
 * (Pre-Firing / Firing) window; the ELINT module routing (max-flow) both through the fixture and on
 * random graphs; the shortfall notices; a random sequence of assignments and de-assignments (AssignOEW,
 * assignEW, deassignEW, the two button handlers, removeEW, convertUnusedToDEW); the EW Detector ladder;
 * and the show-all functions, which throw (no adEWindicators, no drawEntities) - the errors compare.
 *
 * Each world builds its own copy of the fixture from the same seed; results (including thrown errors),
 * call logs (with the touched ships' EW after every mutating step) and the final fixture state must match.
 */
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery, type LegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const $: Any = (window as Any).jQuery;

interface Env { log: unknown[] }
let active: Env = { log: [] };
const note = (name: string, args: unknown[]) => { active.log.push([name, summarise(args)]); };
const logged = (name: string, impl: (...a: Any[]) => unknown) => function (...args: Any[]) { note(name, args); return impl(...args); };

/** A hex position, as shipManager.getShipPosition answers; distanceTo is logged. */
class Pos {
    q: number; r: number;
    constructor(q: number, r: number) { this.q = q; this.r = r; }
    distanceTo(o: Any) {
        note('pos.distanceTo', [this, o]);
        return hexDistance(this, o);
    }
}
function hexDistance(a: Any, b: Any) {
    const dq = a.q - b.q, dr = a.r - b.r;
    return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

/** Results: game objects (anything with id and name) by id, Maps as entry lists, everything else in full. */
function digest(value: unknown, depth = 0): unknown {
    if (depth > 8) return '…';
    if (value === null || typeof value !== 'object') return typeof value === 'function' ? `fn:${(value as Any).name}` : value;
    if (Object.prototype.toString.call(value) === '[object Map]') {
        return { __map: [...(value as Map<unknown, unknown>)].map(([k, v]) => [digest(k, depth + 1), digest(v, depth + 1)]) };
    }
    if (Array.isArray(value)) return value.map((v) => digest(v, depth + 1));
    const v = value as Any;
    if (v.id !== undefined && v.name !== undefined) return `#${typeof v.id}:${v.id}`;
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(v)) out[k] = digest(v[k], depth + 1);
    return out;
}

const TYPES = ['OEW', 'OEW', 'OEW', 'DEW', 'CCEW', 'BDEW', 'DIST', 'SOEW', 'SDEW', 'Detect Stealth', 'Detect Mines', 'JAM'];
const SELF_TYPES = ['DEW', 'CCEW', 'BDEW', 'Detect Stealth', 'Detect Mines'];
const ALL_TYPES = ['OEW', 'DEW', 'CCEW', 'DIST', 'SOEW', 'SDEW', 'BDEW', 'Detect Mines', 'Detect Stealth', 'JAM', undefined];
const SPECIALS = ['ConstrainedEW', 'LCVSensors', 'AdvancedSensors', 'ImprovedSensors'];

function makeFixture(seed: number) {
    const R = createRandom(seed);
    const T = R.int(2, 6);
    let sid = 100;
    const sys = (name: string, extra: Any = {}): Any => ({
        id: sid++, name, criticals: [], fxDestroyed: R.chance(0.1), fxOffline: R.chance(0.1), ...extra
    });
    const crits = (names: string[]) => names.filter(() => R.chance(0.35)).map((phpclass) => ({ phpclass }));

    const nShips = R.int(6, 10);
    const ships: Any[] = [];
    const modules: Any[] = [];
    for (let i = 1; i <= nShips; i++) {
        const kind = R.pick(['ship', 'ship', 'ship', 'base', 'osat', 'flight', 'flight', 'kirishiac', 'kirishiac', 'kirishiac']);
        const flight = kind === 'flight';
        const pos = R.chance(0.04) ? null : new Pos(R.int(-22, 22), R.int(-22, 22));
        const ship: Any = {
            id: R.chance(0.1) ? String(i) : i, name: `Ship ${i}`, userid: R.pick([1, 1, 2, 2, 3]),
            team: R.chance(0.05) ? R.pick<Any>([undefined, null, '1']) : R.pick([1, 2]),
            faction: R.pick(['Earth Alliance', 'Narn Regime', 'Torvalus Speculators', 'Kirishiac Lordship', 'Narn Regime']),
            factionAge: R.pick<Any>([1, 2, 3, undefined]), shipSizeClass: R.pick([-1, 0, 1, 2, 3]),
            flight: flight ? R.pick<Any>([true, true, 1]) : R.pick<Any>([false, undefined]),
            base: kind === 'base', osat: kind === 'osat' ? true : undefined,
            minesweeperbonus: R.pick<Any>([0, 0, 1, 2, undefined]),
            systems: [], EW: [],
            fxPos: pos,
            fxOrigin: R.chance(0.85) ? pos : (R.chance(0.5) ? null : new Pos(R.int(-22, 22), R.int(-22, 22))),
            fxAdrift: R.chance(0.05), fxRider: R.chance(0.07), fxElint: R.chance(kind === 'kirishiac' ? 0.7 : 0.35),
            fxDestroyed: R.chance(0.07), fxDeploy: R.pick([T - 1, T, T, T, T + 1]), fxExpert: R.chance(0.3),
            fxSavedBonus: R.pick([0, 0, 0, 1]), fxSpecials: SPECIALS.filter(() => R.chance(0.15))
        };
        if (flight) {
            ship.minesweeper = R.chance(0.3);
            ship.offensivebonus = R.int(0, 7);
            ship.ewCapacity = R.pick<Any>([undefined, 3, 3, 3, '3', 0, 'x', 2, 4]);
            for (let f = R.int(1, 6); f > 0; f--) ship.systems.push({ id: sid++, name: 'fighter', criticals: [] });
        } else {
            const S = ship.systems;
            for (let k = R.int(1, 2); k > 0; k--) S.push(sys('scanner', { outputType: 'EW', output: R.pick([0, 2, 4, 5, 6, 7, 8, 10, -1]) }));
            if (R.chance(0.15)) S.push(sys('elintScanner', { outputType: 'EW', output: R.pick([3, 6]) }));
            if (R.chance(0.9)) S.push(sys('cnC', { criticals: crits(['RestrictedEW', 'RestrictedEW', 'tmpsensordown', 'other']) }));
            if (R.chance(0.12)) S.push(sys('BSGHybrid', { criticals: crits(['SensorLoss', 'SensorLoss']) }));
            if (R.chance(0.25)) S.push(sys('jammer', { output: R.int(0, 3) }));
            if (R.chance(0.25)) S.push(sys('stealth', { output: R.int(1, 3) }));
            if (ship.faction === 'Torvalus Speculators') S.push(sys(R.pick(['ShadingField', 'AlphaShadingField', 'other'])));
            if (R.chance(0.3)) {
                S.push(sys('EWDetector', {
                    effectiveRange: R.pick<Any>([undefined, 20, '20', 0, -1, 'x', 12, null, 30]),
                    range: R.pick<Any>([20, '15', undefined, 0, 25])
                }));
            }
            if (R.chance(0.2)) S.push(sys('ParticleImpeder', { fxEwBoosted: true, fxBoost: R.pick([0, 1, 2, -1]) }));
            if (R.chance(0.1)) S.push(sys('engine', { outputType: R.pick([undefined, 'thrust']), output: 4 }));
            if (kind === 'kirishiac') {
                for (let k = R.int(1, 3); k > 0; k--) {
                    const m = sys('KirishiacElintModule', { output: R.pick([2, 3, 4, 4, 6, 0]) });
                    S.push(m); modules.push(m);
                }
            }
            for (let k = S.length - 1; k > 0; k--) { if (R.chance(0.3)) { const j = R.int(0, k); [S[k], S[j]] = [S[j], S[k]]; } }
            if (R.chance(0.01)) S.push(null);
        }
        ships.push(ship);
    }
    for (const m of modules) m.fxCovers = ships.filter(() => R.chance(0.5)).map((s) => s.id);

    const makeEntry = (ship: Any, kirishiac: boolean): Any => {
        const type = kirishiac && R.chance(0.5) ? R.pick(['OEW', 'OEW', 'SOEW', 'BDEW', 'DIST', 'Detect Stealth', 'JAM', 'CCEW']) : R.pick(TYPES);
        const self = SELF_TYPES.includes(type);
        return {
            shipid: R.chance(0.05) ? 999 : ship.id, type,
            amount: type === 'DIST' ? R.pick([3, 4, 6, 8, 0, 1]) : R.chance(0.03) ? '2' : R.pick([0, 1, 1, 2, 2, 3, 4, 6]),
            targetid: self && R.chance(0.9) ? -1 : R.chance(0.08) ? R.pick([999, -1]) : R.pick(ships).id,
            turn: R.pick<Any>([T, T, T, T, T, T - 1, String(T)])
        };
    };
    for (const ship of ships) {
        const kir = ship.systems.some((s: Any) => s && s.name === 'KirishiacElintModule');
        for (let k = R.int(0, kir ? 8 : 6); k > 0; k--) ship.EW.push(makeEntry(ship, kir));
        // An ELINT supporting someone (SOEW) and locked on to someone else (OEW), so getSupportedOEW has something to give.
        if (ship.fxElint && R.chance(0.6)) {
            ship.EW.push({ shipid: ship.id, type: 'SOEW', amount: R.int(1, 3), targetid: R.pick(ships).id, turn: T });
            ship.EW.push({ shipid: ship.id, type: 'OEW', amount: R.int(2, 6), targetid: R.pick(ships).id, turn: T });
        }
    }
    return {
        ships, T,
        game: {
            turn: T, gamephase: R.pick([1, 1, 2, 3, 5]), waiting: R.chance(0.2), thisplayer: R.pick([1, 2]),
            blockedHexes: R.pick<Any>([undefined, [], [], [{ q: 0, r: 0 }], [{ q: 1, r: 1 }, { q: 2, r: -2 }]])
        }
    };
}

type Fixture = ReturnType<typeof makeFixture>;

interface Spec { seed: number; officers: boolean; nebula: 'absent' | 'off' | 'on'; savedOrders: 'absent' | 'nofn' | 'fn' }

/** The still-legacy collaborators: answers from the fixture fields, every call logged. */
function makeCollaborators(fx: Fixture, spec: Spec) {
    const first = (ship: Any, name: string) => { for (const s of ship.systems) if (s && s.name === name) return s; return null; };
    const shipManager: Any = {
        systems: {
            getOutput: logged('systems.getOutput', (_ship: Any, s: Any) => s.output),
            getSystemByName: logged('systems.getSystemByName', (ship: Any, name: string) => first(ship, name)),
            isDestroyed: logged('systems.isDestroyed', (_ship: Any, s: Any) => !!s.fxDestroyed),
            getSystemListEWBoosted: logged('systems.getSystemListEWBoosted', (ship: Any) => ship.systems.filter((s: Any) => s && s.fxEwBoosted))
        },
        criticals: {
            // Reads system.criticals like the real one, so a missing C&C throws the same TypeError.
            hasCritical: logged('criticals.hasCritical', (s: Any, name: string) => s.criticals.filter((c: Any) => c.phpclass === name).length)
        },
        power: {
            isOffline: logged('power.isOffline', (_ship: Any, s: Any) => !!s.fxOffline),
            getBoost: logged('power.getBoost', (s: Any) => s.fxBoost)
        },
        isAdrift: logged('shipManager.isAdrift', (ship: Any) => !!(ship && ship.fxAdrift)),
        getPrimaryCnC: logged('shipManager.getPrimaryCnC', (ship: Any) => first(ship, 'cnC')),
        hasSpecialAbility: logged('shipManager.hasSpecialAbility', (ship: Any, name: string) => ship.fxSpecials.includes(name)),
        isDockingRider: logged('shipManager.isDockingRider', (ship: Any) => !!ship.fxRider),
        isElint: logged('shipManager.isElint', (ship: Any) => !!ship.fxElint),
        getShipPosition: logged('shipManager.getShipPosition', (ship: Any) => ship.fxPos),
        getProjectionOrigin: logged('shipManager.getProjectionOrigin', (ship: Any) => ship.fxOrigin),
        isDestroyed: logged('shipManager.isDestroyed', (ship: Any) => !!ship.fxDestroyed),
        getTurnDeployed: logged('shipManager.getTurnDeployed', (ship: Any) => ship.fxDeploy)
    };
    const gamedata: Any = {
        ...fx.game, ships: fx.ships,
        getShip: logged('gamedata.getShip', (id: Any) => fx.ships.find((s: Any) => s.id == id)),
        getElintShips: logged('gamedata.getElintShips', () => fx.ships.filter((s: Any) => s.fxElint)),
        isMyShip: logged('gamedata.isMyShip', (ship: Any) => ship.userid == gamedata.thisplayer)
    };
    const weaponManager = {
        isOnWeaponArc: logged('weaponManager.isOnWeaponArc', (_ship: Any, unit: Any, module: Any) => (module.fxCovers || []).includes(unit.id))
    };
    const mathlib = {
        getDistanceBetweenShipsInHex: logged('mathlib.getDistanceBetweenShipsInHex', (a: Any, b: Any) => hexDistance(a.fxPos || { q: 0, r: 0 }, b.fxPos || { q: 0, r: 0 })),
        isLoSBlocked: logged('mathlib.isLoSBlocked', (p1: Any, p2: Any, hexes: Any) => ((p1 ? p1.q * 7 : 1) + (p2 ? p2.r * 3 : 2) + hexes.length) % 3 === 0)
    };
    const officers = {
        elintRange: logged('officers.elintRange', (elint: Any, base: number) => (elint.fxExpert ? Math.round(base * 1.25) : base)),
        ballisticBlanket: logged('officers.ballisticBlanket', (elint: Any, b: number) => (elint.fxExpert ? (b * 4) / 3 : b)),
        savedEwBonus: logged('officers.savedEwBonus', (ship: Any) => ship.fxSavedBonus)
    };
    const nebula = { isActive: logged('nebula.isActive', () => spec.nebula === 'on') };
    const savedOrders: Any = spec.savedOrders === 'fn' ? { showNotice: logged('savedOrders.showNotice', () => undefined) } : { showNotice: 'not a function' };
    const confirm = { error: logged('confirm.error', () => undefined) };
    const webglScene = { customEvent: logged('webglScene.customEvent', () => undefined) };
    const globals: Record<string, unknown> = { shipManager, gamedata, weaponManager, mathlib, confirm, webglScene, $, jQuery: $ };
    if (spec.officers) globals.officers = officers;
    if (spec.nebula !== 'absent') globals.nebula = nebula;
    if (spec.savedOrders !== 'absent') globals.savedOrders = savedOrders;
    return globals;
}

const GLOBAL_KEYS = ['shipManager', 'gamedata', 'weaponManager', 'mathlib', 'officers', 'nebula', 'savedOrders', 'confirm', 'webglScene', '$', 'jQuery', 'ew'];

/** Every method, over every ship, pair and type, then a random sequence of EW changes. */
function runSteps(P: Any, fx: Fixture, spec: Spec, env: Env, G: Any) {
    const R = createRandom(spec.seed * 17 + 3);
    const gd = G.gamedata;
    const step = (name: string, args: unknown[], edge = false) => {
        const out = outcome(() => digest(P[name](...args)));
        env.log.push(['step', name, summarise(args), out, edge]);
        return out;
    };
    const ships = fx.ships;
    const T = fx.T;
    const saved = { phase: gd.gamephase, turn: gd.turn, player: gd.thisplayer, waiting: gd.waiting };
    const restore = () => { gd.gamephase = saved.phase; gd.turn = saved.turn; gd.thisplayer = saved.player; gd.waiting = saved.waiting; };

    // Edge values: null / empty arguments, where most methods throw.
    const methods = Object.keys(P).filter((k) => typeof P[k] === 'function');
    for (const m of methods) {
        if (m === 'buttonAssignEW' || m === 'buttonDeassignEW') continue; // need a DOM element as `this`
        for (const args of [[], [null], [null, null], [{}], [{}, {}], [{ EW: [], systems: [] }, { EW: [], id: 1 }], [{ EW: [{ type: 'OEW', amount: 1, turn: T, targetid: 1 }], systems: [null] }, 'OEW'],
            [{ id: 1, flight: true, EW: [], systems: [] }, 'CCEW', { id: 2 }]]) {
            // An object row index: V8 words that TypeError differently inside a vm context (no port difference).
            if (m === 'elintFindPath' && args[0] && typeof args[0] === 'object') continue;
            step(m, args, true);
        }
    }

    const modulesOf = (ship: Any) => (ship.systems || []).filter((s: Any) => s && s.name === 'KirishiacElintModule');
    const readShip = (ship: Any) => {
        for (const m of ['getScannerOutput', 'getFlightEwCapacity', 'isFlightEwPool', 'getFlightEwLeft', 'getElintModules', 'hasElintModules',
            'getLiveElintModules', 'getElintModulePool', 'routeElintModuleRows', 'getElintModuleSplit', 'getElintShortfalls', 'getFlightDEW',
            'getUsedEW', 'getDefensiveEW', 'getAllOffensiveEW', 'getAllOEWandCCEW', 'getAllEWExceptDEW', 'getNumOfOffensiveTargets',
            'checkLCVSensors', 'checkRestrictedEW', 'getListedDEW', 'getEWLeft', 'getBDEW', 'getBDEWentry', 'getCCEW', 'getCCEWentry',
            'getDetectSEW', 'getDetectSEWentry', 'getDetectMEW', 'getDetectMEWentry', 'isEwSuspended', 'getSupportedDEW', 'getDistruptionEW',
            'getDetectorAllowance', 'getUnspentEwLive', 'getSavedEwPool', 'getSavedEwAllowance', 'isLateEwWindowOpen', 'getLateEwSpent',
            'getLateEwRemaining']) step(m, [ship]);
        step('getSupportedBDEW', [ship, false]);
        step('getSupportedBDEW', [ship, true]);
        for (const cost of [1, 3, 4, undefined]) { step('canAllocateEwNow', [ship, cost]); step('canDeallocateEwNow', [ship, cost]); }
        for (const type of ALL_TYPES) {
            step('isFlightEwType', [type]);
            const target = R.chance(0.2) ? null : R.pick(ships);
            step('getEwLeftFor', [ship, type, target]);
            if (modulesOf(ship).length) step('getElintModuleEwLeftFor', [ship, type, target]);
            step('getEWByType', [type, ship]);
            step('getEWByType', [type, ship, R.pick(ships)]);
        }
        for (const type of ['BDEW', 'Detect Stealth', 'OEW']) step('getElintAreaPointsReaching', [ship, R.chance(0.1) ? null : R.pick(ships), type]);
    };
    const readPair = (ship: Any, unit: Any) => {
        for (const m of ['isCoveredByElintModule', 'isTargetDistByOtherElint', 'getTargetingEW', 'getJammerValueFromTo', 'getSupportedOEW']) step(m, [ship, unit]);
        step('getOffensiveEW', [ship, unit]);
        step('getOffensiveEW', [ship, unit, R.pick(['CCEW', 'DIST', 'SOEW', 'OEW'])]);
        step('getEntryByTargetAndType', [ship, R.chance(0.15) ? null : unit, R.pick(TYPES), R.pick<Any>([T, T, T - 1, String(T)])]);
        step('checkInELINTDistance', [ship, unit, R.pick<Any>([undefined, 0, 5, 10, 20, 30])]);
        step('elintRange', [ship, R.pick([20, 30, 50])]);
        for (const m of modulesOf(ship)) step('elintModuleCovers', [ship, m, R.chance(0.05) ? null : unit]);
    };
    const readGame = () => {
        const out = step('collectEwDetectors', []);
        step('isLateEwPhase', []);
        step('showAllEnemyEW', []);
        step('showAllFriendlyEW', []);
        // No unit of the other side / none of mine: the loops finish and the missing drawEntities() throws.
        const player = gd.thisplayer, phase = gd.gamephase;
        gd.thisplayer = 99;
        step('showAllFriendlyEW', []);
        gd.thisplayer = player;
        gd.ships = ships.filter((s: Any) => s.userid == player);
        for (const p of [2, 1]) { gd.gamephase = p; step('showAllEnemyEW', []); }
        gd.ships = ships; gd.gamephase = phase;
        for (let c = -1; c <= 14; c++) step('savedEwAllowanceFromDetectors', [c]);
        for (const c of ['5', 'x', 3.7, null]) step('savedEwAllowanceFromDetectors', [c]);
        // Feed the ladder the detector list just collected, re-built as Pos objects (the digest flattened them).
        const detectors = 'ok' in out && Array.isArray(out.ok) ? (out.ok as Any[]).map((d) => ({ team: d.team, pos: new Pos(d.pos.q, d.pos.r), range: d.range })) : [];
        for (const ship of ships) {
            step('countEwDetectorsCovering', [detectors, R.pick<Any>([ship.team, 1, 2, '2']), ship.fxPos]);
            step('getDetectorAllowance', [ship, detectors]);
            step('getSavedEwAllowance', [ship, R.chance(0.5) ? detectors : undefined]);
        }
    };

    const CONFIGS = [{ phase: 1, waiting: false }, { phase: 5, waiting: false }, { phase: 3, waiting: false }, { phase: 3, waiting: true }, { phase: 2, waiting: false }];
    CONFIGS.forEach((cfg, ci) => {
        gd.gamephase = cfg.phase; gd.waiting = cfg.waiting;
        for (const ship of ships) {
            gd.thisplayer = ci % 2 ? ship.userid : saved.player;
            readShip(ship);
            if (ci < 2) for (const unit of ships) readPair(ship, unit);
        }
        gd.thisplayer = saved.player;
        readGame();
    });
    restore();

    // The max-flow on random graphs: rows, the sinks each may reach, sink capacities, whole steps.
    for (let k = 0; k < 40; k++) {
        const nSinks = R.int(1, 4);
        const nRows = R.int(1, 5);
        const rows = Array.from({ length: nRows }, () => ({ amount: R.pick([0, 1, 2, 3, 4, 5, 6, 7, -1]) }));
        const reach = rows.map(() => Array.from({ length: nSinks }, (_, s) => s).filter(() => R.chance(0.55)));
        const capacity = Array.from({ length: nSinks }, () => R.int(0, 4));
        const steps = rows.map(() => R.pick([1, 1, 1, 3, 4]));
        const out = step('elintMaxFlow', [rows, reach, capacity, steps]);
        if ('ok' in out) {
            const flow = out.ok as number[][];
            const used = capacity.map((_, s) => flow.reduce((a, row) => a + row[s]!, 0));
            for (let start = 0; start < nRows; start++) step('elintFindPath', [start, reach, flow, capacity, used]);
        }
    }

    // Shortfall notices, asked directly: an empty "before" (every shortfall grew) and the current one (none grew).
    for (const ship of ships) {
        if (!modulesOf(ship).length) continue;
        for (const phase of [1, 1, 2]) {
            gd.gamephase = phase;
            const clicked = R.chance(0.3) || !ship.EW.length ? null : R.pick<Any>(ship.EW);
            step('noteElintShortfall', [ship, new Map(), clicked]);
            step('noteElintShortfall', [ship, P.getElintShortfalls(ship), clicked]);
            step('noteElintShortfall', [ship, null, clicked]);
        }
    }
    restore();

    // A random sequence of EW changes, mostly by the owner in Initial Orders, some in the late window.
    const record = (...touched: Any[]) => { for (const s of touched) if (s && typeof s === 'object') env.log.push(['ew', s.id, toPlain(s.EW)]); };
    const anEntry = (ship: Any, removal = false) => {
        const mine = ship.EW.filter((e: Any) => removal || e.turn == gd.turn);
        if (R.chance(0.08)) return { shipid: ship.id, type: R.pick(TYPES), amount: R.int(0, 4), targetid: R.pick(ships).id, turn: gd.turn }; // not in ship.EW
        return mine.length && R.chance(0.85) ? R.pick<Any>(mine) : R.pick<Any>(['CCEW', 'BDEW', 'Detect Stealth', 'Detect Mines', 'DEW', 'OEW', null]);
    };
    const button = (handler: string, ship: Any, entry: Any) => {
        const parent = $('<div class="ewentry"><span class="button"></span></div>');
        if (R.chance(0.95)) parent.data('ship', ship);
        parent.data('EW', entry);
        const out = outcome(() => digest(P[handler].call(parent.children()[0], { type: 'click' })));
        env.log.push(['step', handler, summarise([ship, entry]), out, false]);
        env.log.push(['data', summarise(parent.data('EW'))]);
    };
    const MUTATORS = ['AssignOEW', 'AssignOEW', 'AssignOEW', 'assignEW', 'assignEW', 'assignEW', 'buttonAssignEW', 'buttonDeassignEW', 'buttonDeassignEW',
        'deassignEW', 'deassignEW', 'removeEW', 'convertUnusedToDEW', 'convertUnusedToDEW'];
    for (let k = 0; k < 320; k++) {
        const ship = R.pick(ships);
        const target = R.pick(ships);
        gd.thisplayer = R.chance(0.8) ? ship.userid : R.pick([1, 2, 3]);
        gd.gamephase = R.chance(0.65) ? 1 : R.pick([5, 5, 3, 3, 2]);
        gd.waiting = R.chance(0.1);
        gd.turn = R.chance(0.95) ? T : T + 1;
        const m = R.pick(MUTATORS);
        if (m === 'AssignOEW') step(m, [ship, target, R.pick<Any>([undefined, 'OEW', 'OEW', 'DIST', 'SOEW', 'SDEW', 'JAM', 'CCEW'])]);
        else if (m === 'assignEW' || m === 'deassignEW') step(m, [ship, anEntry(ship, m === 'deassignEW')]);
        else if (m === 'buttonAssignEW' || m === 'buttonDeassignEW') button(m, ship, anEntry(ship, m === 'buttonDeassignEW'));
        else step(m, [ship]);
        record(ship, target);
        if (R.chance(0.3)) {
            step('getEWLeft', [ship]);
            step('getLateEwRemaining', [ship]);
            step('getLateEwSpent', [ship]);
            step('getDefensiveEW', [ship]);
        }
    }
    restore();
    // Blanket protection on every ELINT by its owner, which refuses next to the other ELINT functions.
    gd.gamephase = 1;
    for (const ship of ships) {
        if (!ship.fxElint) continue;
        gd.thisplayer = ship.userid;
        step('assignEW', [ship, 'BDEW']);
        record(ship);
    }
    restore();
    // Commit: every ship's unused points become DEW; then the late window, read again.
    for (const ship of ships) step('convertUnusedToDEW', [ship]);
    gd.gamephase = 5; gd.waiting = false;
    for (const ship of ships) { gd.thisplayer = ship.userid; readShip(ship); }
    restore();
}

interface Result { log: unknown[]; state: unknown; shape: unknown }

function runLegacy(spec: Spec): Result {
    const env: Env = { log: [] };
    active = env;
    const fx = makeFixture(spec.seed);
    const globals = makeCollaborators(fx, spec);
    const W: LegacyWorld = createLegacyWorld(['client/ew.js'], globals);
    const P = W.ew;
    const shape = { keys: forInKeys(P), plain: toPlain(P) };
    runSteps(P, fx, spec, env, W);
    return { log: env.log, state: toPlain(fx.ships), shape };
}

function runTs(spec: Spec): Result {
    const env: Env = { log: [] };
    active = env;
    const fx = makeFixture(spec.seed);
    const globals = makeCollaborators(fx, spec);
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
        loadPortedFiles(['client/ew.js'], window);
        const P = w.ew;
        const shape = { keys: forInKeys(P), plain: toPlain(P) };
        runSteps(P, fx, spec, env, w);
        return { log: env.log, state: toPlain(fx.ships), shape };
    } finally {
        for (const k of GLOBAL_KEYS) {
            for (const [obj, tag] of [[w, 'w:'], [g, 'g:']] as const) {
                const d = saved.get(tag + k);
                if (d) Object.defineProperty(obj, k, d); else delete obj[k];
            }
        }
    }
}

const NEBULA: Spec['nebula'][] = ['off', 'absent', 'off', 'absent', 'off', 'on'];
const SAVED: Spec['savedOrders'][] = ['absent', 'nofn', 'fn', 'fn'];
const SPECS: Spec[] = Array.from({ length: Number(process.env.EW_N || 40) }, (_, i) => ({
    seed: 7001 + i * 41, officers: i % 3 !== 2, nebula: NEBULA[i % 6]!, savedOrders: SAVED[i % 4]!
}));

const allLegacySteps: Any[] = [];
const allLegacyLog: Any[] = [];

describe('client/ew.js (window.ew)', () => {
    it('publishes the same members, in the same order, with the same names', () => {
        const legacy = runLegacy(SPECS[0]!);
        const ts = runTs(SPECS[0]!);
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).keys.length).toBe(76);
    });

    describe.each(SPECS.map((s) => [`seed ${s.seed}${s.officers ? '' : ' (no officers)'} nebula ${s.nebula}, savedOrders ${s.savedOrders}`, s] as const))('%s', (_label, spec) => {
        it('gives the same results, call logs and final fixture state', () => {
            const legacy = runLegacy(spec);
            const ts = runTs(spec);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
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
            if ('threw' in e[3]) st.threw++;
            else {
                if (e[3].ok === true) st.t++;
                if (e[3].ok === false) st.f++;
                st.values.add(JSON.stringify(e[3].ok ?? null).slice(0, 300));
            }
            stats.set(e[1], st);
        }
        if (process.env.EW_STATS) console.info(`steps ${steps.length}, log ${allLegacyLog.length}`);
        if (process.env.EW_STATS) {
            console.info([...stats].map(([m, s]) => `${m} n=${s.n} t=${s.t} f=${s.f} threw=${s.threw} vals=${s.values.size}`).join('\n'));
            const msgs = new Map<string, number>();
            for (const e of steps) if ('threw' in e[3]) { const k = `${e[1]}: ${e[3].threw}`; msgs.set(k, (msgs.get(k) ?? 0) + 1); }
            console.info([...msgs].sort((x, y) => y[1] - x[1]).slice(0, 40).map(([k, n]) => `THROW ${n} ${k}`).join('\n'));
        }
        expect.soft(steps.length).toBeGreaterThan(100000);
        const W = createLegacyWorld(['client/ew.js']);
        const legacyMethods = Object.keys(W.ew).filter((k) => typeof W.ew[k] === 'function');
        const MIN: Record<string, number> = { showAllEnemyEW: 150, showAllFriendlyEW: 150, isLateEwPhase: 150, collectEwDetectors: 150, noteElintShortfall: 300,
            buttonAssignEW: 300, removeEW: 300, elintModuleCovers: 1000 };
        for (const m of legacyMethods) expect.soft(stats.get(m)?.n ?? 0, m).toBeGreaterThanOrEqual(MIN[m] ?? 400);
        const BOOLEAN = ['isFlightEwPool', 'hasElintModules', 'isCoveredByElintModule', 'elintModuleCovers', 'isTargetDistByOtherElint', 'checkLCVSensors',
            'checkRestrictedEW', 'isEwSuspended', 'checkInELINTDistance', 'isLateEwPhase', 'isLateEwWindowOpen', 'canAllocateEwNow', 'canDeallocateEwNow', 'convertUnusedToDEW'];
        for (const m of BOOLEAN) {
            expect.soft(stats.get(m)!.t, `${m} true`).toBeGreaterThanOrEqual(20);
            expect.soft(stats.get(m)!.f, `${m} false`).toBeGreaterThanOrEqual(20);
        }
        const VOID = ['AssignOEW', 'buttonAssignEW', 'assignEW', 'buttonDeassignEW', 'deassignEW', 'removeEW', 'noteElintShortfall', 'showAllEnemyEW', 'showAllFriendlyEW',
            'isFlightEwType', 'isLateEwPhase', 'getElintShortfalls'];
        for (const m of legacyMethods.filter((x) => !BOOLEAN.includes(x) && !VOID.includes(x))) {
            expect.soft(stats.get(m)!.values.size, `${m} distinct answers`).toBeGreaterThanOrEqual(3);
        }
        const THROWY: Record<string, number> = { showAllEnemyEW: 1.01, showAllFriendlyEW: 1.01, assignEW: 0.3, deassignEW: 0.3, buttonDeassignEW: 0.3, buttonAssignEW: 0.3 };
        for (const m of legacyMethods) {
            const st = stats.get(m)!;
            expect.soft(st.threw / st.n, `${m} throw rate`).toBeLessThan(THROWY[m] ?? 0.12);
        }
        // The show-all functions: both of their errors.
        const thrown = (m: string) => steps.filter((e) => e[1] === m && 'threw' in e[3]).map((e) => e[3].threw as string);
        for (const m of ['showAllEnemyEW', 'showAllFriendlyEW']) {
            expect.soft(thrown(m).filter((t) => t === 'ReferenceError: drawEntities is not defined').length, `${m} drawEntities`).toBeGreaterThanOrEqual(10);
            expect.soft(thrown(m).filter((t) => t === 'TypeError: ew.adEWindicators is not a function').length, `${m} adEWindicators`).toBeGreaterThanOrEqual(10);
        }
        const logText = allLegacyLog.map((e) => JSON.stringify(e));
        const count = (text: string) => logText.filter((t) => t.includes(text)).length;
        for (const msg of ['is outside every ELINT module arc', 'can be paid by the ELINT modules -', 'can be paid by the scanner and the ELINT modules covering it',
            'can be paid by the ELINT modules covering it', 'the other point is lost', 'are lost', 'cannot use blanket protection']) {
            expect.soft(count(msg), msg).toBeGreaterThanOrEqual(3);
        }
        for (const ev of ['webglScene.customEvent', 'officers.elintRange', 'officers.ballisticBlanket', 'officers.savedEwBonus', 'nebula.isActive', 'mathlib.isLoSBlocked',
            'pos.distanceTo', 'weaponManager.isOnWeaponArc', 'power.getBoost', 'shipManager.getProjectionOrigin', 'savedOrders.showNotice']) {
            expect.soft(allLegacyLog.filter((e) => e[0] === ev).length, ev).toBeGreaterThanOrEqual(20);
        }
        const okOf = (m: string) => steps.filter((e) => e[1] === m && 'ok' in e[3]).map((e) => e[3].ok);
        // Max-flow: points on module sinks, re-routed paths (more than one move), dead ends, partly carried rows.
        const routed = okOf('routeElintModuleRows').filter((r) => r.flow.some((row: number[]) => row.slice(1).some((x) => x > 0)));
        expect.soft(routed.length, 'routing onto modules').toBeGreaterThanOrEqual(30);
        const paths = okOf('elintFindPath');
        expect.soft(paths.filter((p) => p && p.moves.length > 1).length, 're-routed paths').toBeGreaterThanOrEqual(10);
        expect.soft(paths.filter((p) => p === null).length, 'no path').toBeGreaterThanOrEqual(10);
        expect.soft(okOf('getElintShortfalls').filter((m) => m && m.__map.length > 0).length, 'shortfalls').toBeGreaterThanOrEqual(20);
        expect.soft(okOf('getElintAreaPointsReaching').filter((v) => v > 0).length, 'area points').toBeGreaterThanOrEqual(20);
        for (const m of ['getSupportedOEW', 'getSupportedDEW', 'getSupportedBDEW', 'getDistruptionEW', 'getJammerValueFromTo', 'getDetectorAllowance', 'getLateEwRemaining', 'getLateEwSpent']) {
            expect.soft(okOf(m).filter((v) => typeof v === 'number' && v > 0).length, `${m} > 0`).toBeGreaterThanOrEqual(20);
        }
        expect.soft(okOf('collectEwDetectors').filter((v) => v.length > 0).length, 'detectors').toBeGreaterThanOrEqual(30);
        // Late-window allocations went through (an EW change logged outside phase 1 is hard to see here; count allowed late clicks).
        expect.soft(steps.filter((e) => e[1] === 'canAllocateEwNow' && e[3].ok === true).length).toBeGreaterThanOrEqual(50);
        const datas = allLegacyLog.filter((e) => e[0] === 'data').map((e) => e[1]);
        expect.soft(datas.filter((d) => d === '').length, 'button cleared the entry').toBeGreaterThanOrEqual(10);
    });
});
