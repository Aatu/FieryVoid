/**
 * Legacy vs TS: client/ships.js (window.shipManager).
 *
 * Only ships.js is loaded for real. Everything it talks to is still legacy (the systems /
 * movement / power / criticals namespaces other files hang on shipManager, gamedata,
 * damageManager, mathlib, hexagon.Offset, playerManager, confirm, animation, hexgrid), so each
 * world gets the SAME small hand-written stubs: they answer deterministically from the seeded
 * fixture and log every call, so the call logs compare entry by entry. Each world builds its own
 * copy of the fixture from the same seed; results (including thrown errors), call logs and the
 * fixture state afterwards must all match.
 *
 * Two faithful oddities are exercised both ways: getStructuresDestroyedThisTurn /
 * getOuterReactorDestroyedThisTurn assign the undeclared `system` (a ReferenceError in strict
 * mode unless a global of that name exists), and getShipPositionForDrawing reads the long-gone
 * bare `hexgrid`. Scenarios run once without those globals (both worlds must throw alike) and
 * once with them defined, so the code behind them is compared too.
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

/** One hexagon.Offset class shared by both worlds (same class name, same behaviour). */
class Offset {
    q: number;
    r: number;
    constructor(q: Any, r?: Any) {
        if (q && typeof q === 'object') { this.q = q.q; this.r = q.r; } else { this.q = q; this.r = r; }
    }
    distanceTo(o: Any) {
        note('Offset.distanceTo', [this.q, this.r, o.q, o.r]);
        const dq = this.q - o.q, dr = this.r - o.r;
        return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
    }
    equals(o: Any) {
        note('Offset.equals', [this.q, this.r, o.q, o.r]);
        return this.q === o.q && this.r === o.r;
    }
}

const ABILITIES = ['ELINT', 'Cloaking', 'Stealth', 'Jammer'];
const CRITS = ['ShipDisabledOneTurn', 'ShipDisabled', 'OutputReduced'];
const DISPLAY: Record<string, string> = {
    structure: 'Structure', reactor: 'Reactor', cnC: 'C&C', engine: 'Engine', jumpEngine: 'Jump Engine',
    ShadingField: 'Shading Field', CloakingDevice: 'Cloaking Device', mineStealth: 'Mine Stealth',
    stealth: 'Stealth', hangar: 'Hangar', dockingBay: 'Docking Bay', weapon: 'Laser', fighter: 'Fighter'
};

interface Spec { seed: number; bare: boolean; noGamedata?: boolean; quiet?: boolean } // quiet: TS-only, see its test

/** The seeded game: ships (with systems, damage, movement, hangars...), slots and gamedata fields. */
function makeFixture(seed: number) {
    const R = createRandom(seed);
    const turn = R.int(1, 5);
    const nShips = R.int(6, 12);
    const ids = Array.from({ length: nShips }, (_, i) => i + 1);
    const idRef = () => { const id = R.chance(0.08) ? 99 : R.pick(ids); return R.chance(0.3) ? String(id) : id; };
    let sid = 100;

    const orders = () => {
        if (R.chance(0.5)) return R.pick([undefined, {}, null]);
        return Array.from({ length: R.int(1, 2) }, () => R.pick<Any>([{ shipId: idRef() }, { flightId: idRef() }, null, { shipId: undefined, flightId: idRef() }]));
    };

    const makeSystem = (kind: string) => {
        const sys: Any = {
            id: sid++, name: kind, displayName: DISPLAY[kind],
            location: R.pick([0, 0, 0, 1, 2, '0']), maxhealth: R.int(4, 30),
            destroyed: R.pick([false, false, true, true, undefined, 0]), damage: []
        };
        if (R.chance(0.05)) sys.displayName = DISPLAY[R.pick(['structure', 'reactor', 'cnC', 'engine'])];
        const nd = R.int(0, 4);
        for (let d = 0; d < nd; d++) {
            sys.damage.push({
                damage: R.int(0, 15), armour: R.int(0, 5),
                damageclass: R.chance(0.2) ? 'HyperspaceJump' : R.pick(['Standard', 'Raking']),
                destroyed: R.chance(0.35), turn: R.pick([turn, turn, turn - 1, String(turn), turn + 1])
            });
        }
        if (R.chance(0.35)) {
            const list = [R.pick(ABILITIES)];
            if (R.chance(0.3)) list.unshift(R.pick(ABILITIES));
            sys.specialAbilities = R.chance(0.2) ? { a: list[0], b: list[list.length - 1] } : list;
        } else {
            sys.specialAbilities = R.chance(0.5) ? [] : undefined;
        }
        if (R.chance(0.25)) {
            const answer = R.chance(0.5);
            sys.isSpecialAbilityActive = function isSpecialAbilityActive(ability: Any) { note('sys.isSpecialAbilityActive', [sys, ability]); return answer; };
        }
        sys.fxDestroyed = R.chance(0.18);
        sys.fxOffline = R.chance(0.15);
        sys.fxHealth = R.int(0, 20);
        sys.fxCrits = R.chance(0.35) ? Array.from({ length: R.int(1, 2) }, () => `${R.pick(CRITS)}@${R.int(turn - 2, turn)}`) : [];
        sys.fxTurnDestroyed = R.pick<Any>([null, null, 1, 2, 3, turn, String(turn)]);
        sys.fxLegacy = R.chance(0.5);
        const detect = () => R.pick([true, false, true, false, null]);
        const [fT, fK, dM, dT, dK, dS] = [detect(), detect(), detect(), detect(), detect(), detect()];
        sys.forecastDetectionTorvalus = function forecastDetectionTorvalus(s: Any) { note('sys.forecastDetectionTorvalus', [sys, s]); return fT; };
        sys.forecastDetectionTrek = function forecastDetectionTrek(s: Any) { note('sys.forecastDetectionTrek', [sys, s]); return fK; };
        sys.isDetectedMine = function isDetectedMine(s: Any) { note('sys.isDetectedMine', [sys, s]); return dM; };
        sys.isDetectedTorvalus = function isDetectedTorvalus(s: Any, n: Any) { note('sys.isDetectedTorvalus', [sys, s, n]); return dT; };
        sys.isDetectedTrek = function isDetectedTrek(s: Any) { note('sys.isDetectedTrek', [sys, s]); return dK; };
        sys.isDetectedStealth = function isDetectedStealth(s: Any) { note('sys.isDetectedStealth', [sys, s]); return dS; };
        if (kind === 'hangar' || kind === 'dockingBay') {
            if (R.chance(0.5)) {
                sys.shipsAttaching = Array.from({ length: R.int(1, 2) }, () => R.chance(0.1) ? null : { shipId: idRef(), dir: R.pick(['in', 'out', 'out', 'sideways']) });
            } else if (R.chance(0.3)) sys.shipsAttaching = {};
            sys.pendingDockOrders = orders();
            sys.pendingBayShipDockOrders = orders();
            sys.pendingLcvDockOrders = orders();
            sys.pendingBayShipLaunchOrders = orders();
            sys.pendingLcvLaunchOrders = orders();
            sys.lcvDocked = R.chance(0.3) ? { shipId: idRef() } : R.pick([null, undefined]);
            sys.isDockingBay = R.chance(0.6);
            sys.shipsDocked = R.chance(0.5) ? [{ shipId: idRef() }, { shipId: idRef() }] : R.pick([undefined, {}]);
            sys.hangarUsage = R.chance(0.5) ? [R.chance(0.2) ? null : { dockedFlightId: idRef() }, { dockedFlightId: idRef() }] : undefined;
        }
        return sys;
    };

    const pos = (range = 2) => ({ q: R.int(-range, range), r: R.int(-range, range) });
    const makeMove = (first: boolean) => ({
        type: first ? 'start' : R.pick(['move', 'move', 'slipright', 'slipleft', 'turnleft', 'speedchange']),
        turn: R.pick([1, turn, turn, turn + 1, turn - 1]),
        commit: first ? true : R.pick([true, true, true, false, 0]),
        animated: R.pick([false, false, true, 1, undefined]),
        heading: R.pick<Any>([0, 1, 2, 3, 4, 5, '2', '0', '5', 6, -1, null, undefined]),
        facing: R.pick<Any>([0, 1, 2, 3, 4, 5, '4', '0', '5', 7, null]),
        position: pos(first ? 1 : 2), x: R.int(-5, 5), y: R.int(-5, 5),
        xOffset: R.float(-3, 3), yOffset: R.float(-3, 3), animationtics: R.int(0, 30)
    });

    const ships: Any[] = ids.map((i) => {
        const userid = R.pick([1, 1, 2, 2, 3]);
        const flight = R.chance(0.25);
        const ship: Any = {
            id: R.chance(0.15) ? String(i) : i, name: `Ship ${i}`, phpclass: R.chance(0.05) ? 'DustZone' : 'Hull',
            userid, team: R.chance(0.2) ? String(userid === 2 ? 2 : 1) : (userid === 2 ? 2 : 1), slot: R.pick([1, 2, 3, 4]),
            flight: flight ? R.pick([true, true, 1]) : R.pick([false, undefined]),
            base: !flight && R.chance(0.15), osat: !flight && R.chance(0.08), mine: R.chance(0.1),
            shipSizeClass: R.pick([-1, 0, 1, 2, 3, 3, 5]), Huge: R.pick([0, 0, 0, 1, 2, 3, 4]),
            hexOffsets: R.chance(0.12) ? [{ q: 1, r: 0 }, { q: 0, r: 1 }] : R.pick([undefined, undefined, []]),
            destroyed: R.chance(0.1), removed: R.chance(0.22), removedTurn: R.pick([null, undefined, turn - 1, turn, turn + 1]),
            spawned: R.pick([undefined, undefined, -1, -1, turn - 1, turn, turn + 1]),
            reinforcement: R.pick([undefined, false, true, true, 'true']),
            arrivalTurn: R.pick([null, undefined, turn, String(turn), turn + 1, turn - 1, `${turn}x`]),
            arrivalIniPenalty: R.pick([undefined, undefined, null, -5, '-15', 'x', 0, '7.9']),
            trueStealth: R.chance(0.45), faction: R.pick(['Earth Alliance', 'Torvalus Speculators', 'Federation']),
            iniative: R.pick<Any>([10, 20, 20, 30, '25', '100', 'N/A']), iniativebonus: R.pick<Any>([0, 5, 5, 10, '5']),
            unTargetable: R.pick([undefined, undefined, true, 0, 'yes']), attached: R.pick([undefined, {}, { 7: true }, { 3: true }]),
            pendingDeployDock: R.chance(0.08), pendingLcvDeployDock: R.chance(0.06),
            hangarLaunchTurn: R.pick([null, undefined, turn - 1, turn, turn + 1]),
            fxJumpedOut: R.chance(0.15), fxCommittedJump: R.chance(0.15), fxPhase: R.chance(0.1),
            detRange: R.pick([0, -1, 2, 4, 8]), movement: [], systems: []
        };
        // A hangar split fragment is born removed on its dock turn (spawned == removedTurn).
        if (ship.removed && R.chance(0.5)) ship.removedTurn = ship.spawned;
        const nm = R.int(1, 4);
        for (let m = 0; m < nm; m++) ship.movement.push(makeMove(m === 0));
        if (flight) {
            const nf = R.int(1, 4);
            for (let f = 0; f < nf; f++) ship.systems.push(makeSystem('fighter'));
            if (R.chance(0.1)) ship.systems.push(null);
        } else {
            if (R.chance(0.85)) ship.systems.push(makeSystem('structure'));
            if (R.chance(0.8)) ship.systems.push(makeSystem('reactor'));
            const nc = R.pick([0, 1, 1, 2]);
            for (let c = 0; c < nc; c++) ship.systems.push(makeSystem('cnC'));
            const ne = R.int(0, 2);
            for (let e = 0; e < ne; e++) ship.systems.push(makeSystem('engine'));
            const extras = R.int(0, 3);
            for (let x = 0; x < extras; x++) {
                ship.systems.push(makeSystem(R.pick(['jumpEngine', 'ShadingField', 'CloakingDevice', 'mineStealth', 'stealth', 'hangar', 'dockingBay', 'weapon', 'structure', 'reactor'])));
            }
            if (R.chance(0.3)) ship.systems.push(makeSystem(R.pick(['hangar', 'dockingBay'])));
        }
        if (ship.trueStealth && !flight && R.chance(0.85)) {
            if (ship.faction === 'Torvalus Speculators') ship.systems.push(makeSystem('ShadingField'));
            else { const cloak = makeSystem('CloakingDevice'); cloak.specialAbilities = ['Cloaking']; ship.systems.push(cloak); }
        }
        if (R.chance(0.4)) {
            // A clean, live, deployed unit, so the long chains of early-outs get past their first checks.
            Object.assign(ship, { removed: false, destroyed: false, spawned: -1, slot: 1, phpclass: 'Hull' });
            for (const s of ship.systems) if (s) s.fxDestroyed = false;
            Object.assign(ship, R.chance(0.45) ? { reinforcement: true, arrivalTurn: R.pick([null, undefined]) } : { reinforcement: false, mine: false });
        }
        return ship;
    });
    for (const ship of ships) {
        const engines = ship.systems.filter((s: Any) => s && s.name === 'jumpEngine');
        ship.fxJumpEngine = R.chance(0.3) ? (engines[0] ?? makeSystem('jumpEngine')) : null;
    }
    const slots: Record<number, Any> = {
        1: { depavailable: 1, surrendered: null },
        2: { depavailable: R.pick([1, turn, turn + 1, turn + 2]), surrendered: R.pick([null, null, turn - 1, turn, turn + 1]) },
        3: { depavailable: R.pick([2, turn + 1]), surrendered: undefined },
        4: { depavailable: R.pick([1, 3]), surrendered: R.pick([null, turn]) }
    };
    return {
        ships, slots,
        game: {
            turn,
            // Every third seed is a Deployment / Pre-Turn phase, where the stealth forecast applies.
            gamephase: seed % 3 === 0 ? -1 : R.pick([-2, -1, -1, 1, 1, 1, 1, 2, 3]), replay: R.chance(0.2), zoom: R.pick([1, 0.5, 2]),
            thisplayer: R.pick([1, 2]), blockedHexes: R.pick<Any>([undefined, [], [{ q: 0, r: 0 }]])
        }
    };
}

type Fixture = ReturnType<typeof makeFixture>;

/** The still-legacy collaborators: deterministic answers from the fixture, every call logged. */
function makeCollaborators(fx: Fixture) {
    const logged = <T extends (...a: Any[]) => unknown>(name: string, fn: T): T =>
        Object.assign(function (...args: Any[]) { note(name, args); return fn(...args); }, {}) as unknown as T;
    const myTeam = fx.game.thisplayer === 2 ? 2 : 1;
    const lastMove = (ship: Any) => {
        const moves = ship.movement.filter((m: Any) => m.commit !== false);
        return moves[moves.length - 1] ?? ship.movement[0];
    };
    const byName = (ship: Any, name: string) => (ship.systems || []).find((s: Any) => s && s.name === name) ?? null;
    return {
        systems: {
            isDestroyed: logged('systems.isDestroyed', (_ship: Any, sys: Any) => !!(sys && sys.fxDestroyed)),
            getSystemByName: logged('systems.getSystemByName', byName),
            getStructureSystem: logged('systems.getStructureSystem', (ship: Any, loc: Any) =>
                ship.systems.find((s: Any) => s && s.name === 'structure' && s.location === loc) ?? null),
            getSystemByNameInLoc: logged('systems.getSystemByNameInLoc', (ship: Any, name: string, loc: Any) =>
                ship.systems.find((s: Any) => s && s.name === name && s.location === loc) ?? null),
            getRemainingHealth: logged('systems.getRemainingHealth', (sys: Any) => sys.fxHealth)
        },
        movement: {
            getLastCommitedMove: logged('movement.getLastCommitedMove', lastMove),
            getPositionAtStartOfTurn: logged('movement.getPositionAtStartOfTurn', (ship: Any) => new Offset(ship.movement[0].position)),
            hasJumpedOut: logged('movement.hasJumpedOut', (ship: Any) => ship.fxJumpedOut),
            hasCommittedJumpOut: logged('movement.hasCommittedJumpOut', (ship: Any) => ship.fxCommittedJump),
            getJumpingOutEngine: logged('movement.getJumpingOutEngine', (ship: Any) => ship.fxJumpEngine),
            isLegacyJumpEngine: logged('movement.isLegacyJumpEngine', (e: Any) => e.fxLegacy),
            isPhaseInVortex: logged('movement.isPhaseInVortex', (ship: Any) => ship.fxPhase)
        },
        power: {
            isOffline: logged('power.isOffline', (_ship: Any, sys: Any) => !!(sys && sys.fxOffline))
        },
        criticals: {
            hasCriticalOnTurn: logged('criticals.hasCriticalOnTurn', (sys: Any, name: string, turn: number) =>
                !!(sys && sys.fxCrits.includes(`${name}@${turn}`))),
            hasCriticalInAnySystem: logged('criticals.hasCriticalInAnySystem', (ship: Any, name: string) =>
                ship.systems.some((s: Any) => s && s.fxCrits.some((c: string) => c.startsWith(name + '@'))))
        },
        gamedata: {
            ...fx.game,
            ships: fx.ships,
            isTerrain: logged('gamedata.isTerrain', (size: Any, userid: Any) => size >= 5 || userid === -5),
            isEnemy: logged('gamedata.isEnemy', (a: Any, b: Any) => a.team != b.team),
            isMyShip: logged('gamedata.isMyShip', (s: Any) => s.userid === fx.game.thisplayer),
            isMyorMyTeamShip: logged('gamedata.isMyorMyTeamShip', (s: Any) => s.team == myTeam)
        },
        damageManager: {
            getTurnDestroyed: logged('damageManager.getTurnDestroyed', (_ship: Any, sys: Any) => (sys ? sys.fxTurnDestroyed : null))
        },
        mathlib: {
            addToDirection: logged('mathlib.addToDirection', (a: number, b: number) => (a + b) % 360),
            getPointInDirection: logged('mathlib.getPointInDirection', (r: number, dir: number, x: number, y: number) =>
                ({ x: x + Math.round(r * Math.cos(dir / 57.3) * 100) / 100, y: y + Math.round(r * Math.sin(dir / 57.3) * 100) / 100 })),
            getRotatedHex: logged('mathlib.getRotatedHex', (p: Any, o: Any, facing: Any) => new Offset(p.q + o.q + (facing % 2), p.r + o.r)),
            getDistanceBetweenShipsInHex: logged('mathlib.getDistanceBetweenShipsInHex', (a: Any, b: Any) => {
                const pa = lastMove(a).position, pb = lastMove(b).position;
                return String(new Offset(pa).distanceTo(new Offset(pb)) * 2);
            }),
            isLoSBlocked: logged('mathlib.isLoSBlocked', (p1: Any, p2: Any) => (p1.q + p2.q + 10) % 2 === 0),
            getPointBetween: logged('mathlib.getPointBetween', (a: Any, b: Any, perc: number) => ({ x: a.x + (b.x - a.x) * perc, y: a.y + (b.y - a.y) * perc }))
        },
        hexagon: { Offset },
        playerManager: { getSlotById: logged('playerManager.getSlotById', (id: Any) => fx.slots[id]) },
        confirm: { error: logged('confirm.error', () => undefined) },
        animation: { movementspeed: 10 },
        hexgrid: { hexCoToPixel: logged('hexgrid.hexCoToPixel', (x: number, y: number) => ({ x: x * 10, y: y * 7 })) }
    };
}

/** Every live method, called over every ship (and the edge values the null-safe ones accept). */
function runSteps(SM: Any, fx: Fixture, spec: Spec, env: Env) {
    const R = createRandom(spec.seed * 7 + 3);
    const step = (name: string, args: unknown[]) => {
        const out = outcome(() => SM[name](...args));
        env.log.push(['step', name, summarise(args), out]);
    };
    const ships = fx.ships;
    if (spec.noGamedata) {
        for (const s of ships) {
            for (const m of ['getHangarManoeuvre', 'carrierHolding', 'isJumpingToHyperspace', 'canManagePowerFromHyperspace', 'isDockingRider']) step(m, [s]);
        }
        return;
    }
    for (const v of [null, undefined]) {
        for (const m of ['isTargetable', 'getHangarManoeuvre', 'isDockingRider', 'carrierHolding', 'getProjectionOrigin', 'isJumpingToHyperspace',
            'isDestroyed', 'isHiddenUnit', 'isDestroyedByDamage', 'isArrivingReinforcement', 'canManagePowerFromHyperspace', 'getArrivalIniPenalty']) step(m, [v]);
    }
    const ONE = ['getShipDoMAngle', 'getShipHeadingAngle', 'getShipPosition', 'getShipPositionForDrawing', 'getPrimaryCnC', 'isTargetable',
        'isDisabled', 'getHangarManoeuvre', 'isDockingRider', 'carrierHolding', 'getProjectionOrigin', 'isJumpingToHyperspace',
        'hasJumpedNotDestroyed', 'isDestroyed', 'isHiddenUnit', 'isDestroyedByDamage', 'getStructuresDestroyedThisTurn',
        'getOuterReactorDestroyedThisTurn', 'isAdrift', 'isEngineless', 'getTurnDestroyed', 'getIniativeOrder', 'getShipsInSameHex',
        'isElint', 'listEscorting', 'shouldBeHidden', 'getTurnDeployed', 'getTurnPlaced', 'isArrivingReinforcement',
        'canManagePowerFromHyperspace', 'getArrivalIniPenalty', 'getStealthToggleForecast', 'isDetected'];
    for (const s of ships) {
        for (const m of ONE) step(m, spec.quiet && m === 'getShipsInSameHex' ? [s, undefined, true] : [s]);
        for (const ability of [R.pick(ABILITIES), R.pick(ABILITIES)]) {
            step('getSpecialAbilitySystem', [s, ability]);
            step('hasSpecialAbility', [s, ability]);
            step('getSpecialAbilityStealth', [s, ability]);
        }
        step('getShipsInSameHex', [R.chance(0.5) ? null : s, new Offset(R.int(-3, 3), R.int(-3, 3)), ...(spec.quiet ? [true] : [])]);
        step('isEscorting', [s, R.chance(0.3) ? undefined : R.pick(ships)]);
        // The same unit from another source, its id a string (ids of mid-battle spawns are).
        step('isEscorting', [{ ...s, id: String(s.id) }, R.chance(0.3) ? undefined : R.pick(ships)]);
        const rangeFn = function detectionRange(other: Any) { note('getDetectionRange', [other]); return other.detRange; };
        step('isDetectedByAnyEnemy', [s, rangeFn]);
    }
    for (let i = 0; i < ships.length * 3; i++) {
        const a = R.pick(ships), b = R.chance(0.1) ? a : R.pick(ships);
        step('hasBetterInitive', [a, b]);
        step('hasWorseInitiveSort', [a, b]);
    }
    for (const pos of [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, '3', null, 2.5]) {
        step('getFighterPosition', [pos, R.int(0, 359), R.pick([1, 0.5, 2])]);
    }
    for (const p of [1, 2, 3, '1', 9]) step('hasShipsToDeployThisTurn', [p]);
}

const COLLAB_KEYS = ['gamedata', 'damageManager', 'mathlib', 'hexagon', 'playerManager', 'confirm', 'animation'];
const BARE_KEYS = ['system', 'hexgrid'];

function attachNamespaces(SM: Any, c: ReturnType<typeof makeCollaborators>) {
    SM.systems = c.systems;
    SM.movement = c.movement;
    SM.power = c.power;
    SM.criticals = c.criticals;
}

interface Result { log: unknown[]; state: unknown; shape: unknown }

function runLegacy(spec: Spec): Result {
    const env: Env = { log: [] };
    active = env;
    const fx = makeFixture(spec.seed);
    const c: Any = makeCollaborators(fx);
    const globals: Record<string, unknown> = {};
    for (const k of COLLAB_KEYS) if (!(spec.noGamedata && k === 'gamedata')) globals[k] = c[k];
    if (spec.bare) { globals.system = null; globals.hexgrid = c.hexgrid; }
    const W: LegacyWorld = createLegacyWorld(['client/ships.js'], globals);
    const shape = { keys: forInKeys(W.shipManager), plain: toPlain(W.shipManager) };
    attachNamespaces(W.shipManager, c);
    runSteps(W.shipManager, fx, spec, env);
    return { log: env.log, state: toPlain({ ships: fx.ships, system: spec.bare ? summarise(W.system) : 'absent' }), shape };
}

function runTs(spec: Spec): Result {
    const env: Env = { log: [] };
    active = env;
    const fx = makeFixture(spec.seed);
    const c: Any = makeCollaborators(fx);
    const saved = new Map<string, PropertyDescriptor | undefined>();
    const patch = (obj: Any, key: string, value: unknown, tag: string) => {
        saved.set(tag + key, Object.getOwnPropertyDescriptor(obj, key));
        Object.defineProperty(obj, key, { value, configurable: true, writable: true, enumerable: true });
    };
    const restore = (obj: Any, key: string, tag: string) => {
        const d = saved.get(tag + key);
        if (d) Object.defineProperty(obj, key, d); else delete obj[key];
    };
    const w = window as Any;
    const g = globalThis as Any;
    for (const k of [...COLLAB_KEYS, 'shipManager']) saved.set('w:' + k, Object.getOwnPropertyDescriptor(w, k));
    for (const k of BARE_KEYS) saved.set('g:' + k, Object.getOwnPropertyDescriptor(g, k));
    try {
        for (const k of COLLAB_KEYS) patch(w, k, spec.noGamedata && k === 'gamedata' ? undefined : c[k], 'w:');
        for (const k of BARE_KEYS) delete g[k];
        if (spec.bare) { patch(g, 'system', null, 'g:'); patch(g, 'hexgrid', c.hexgrid, 'g:'); }
        loadPortedFiles(['client/ships.js'], window);
        const SM = w.shipManager;
        const shape = { keys: forInKeys(SM), plain: toPlain(SM) };
        attachNamespaces(SM, c);
        runSteps(SM, fx, spec, env);
        const state = toPlain({ ships: fx.ships, system: spec.bare ? summarise(g.system) : 'absent' });
        return { log: env.log, state, shape };
    } finally {
        for (const k of [...COLLAB_KEYS, 'shipManager']) restore(w, k, 'w:');
        for (const k of BARE_KEYS) restore(g, k, 'g:');
    }
}

const SEEDS = Array.from({ length: 80 }, (_, i) => 1001 + i * 17);
const SPECS: Spec[] = [
    ...SEEDS.map((seed) => ({ seed, bare: false })),
    ...SEEDS.slice(0, 30).map((seed) => ({ seed: seed + 5, bare: true })),
    ...SEEDS.slice(0, 4).map((seed) => ({ seed, bare: false, noGamedata: true }))
];

const allLegacySteps: Any[] = [];

describe('client/ships.js (window.shipManager)', () => {
    it('publishes the same methods, in the same order, with the same names', () => {
        const legacy = runLegacy(SPECS[0]!);
        const ts = runTs(SPECS[0]!);
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).keys.length).toBeGreaterThan(40);
    });

    // Before the per-seed runs: the bare-globals seeds leave a `system` global behind that changes two unrelated
    // methods (getStructuresDestroyedThisTurn, getOuterReactorDestroyedThisTurn) on the legacy side only.
    /* TS-only (user 2026-12-12; TYPESCRIPT_CLIENT_LOG.md): getShipsInSameHex's third argument, quiet, makes it a PROBE -
       the same units listed, without the "You cannot deploy on terrain." popup (DeploymentDock.nearestFreeDeployHex tests
       hex after hex with it). Legacy has no such argument and ignores it, so its log is compared with its confirm.error
       calls taken out - and across these seeds it must have made some. */
    it('quiet: the same answers and calls, without the terrain popup (TS-only)', () => {
        // A step's calls are logged before its own ['step', name, …] entry, so a getShipsInSameHex popup is a
        // confirm.error between the previous step entry and that one. Other methods' popups stay compared.
        const sameHexPopups = (log: unknown[]) => {
            const out = new Set<number>();
            let segment: number[] = [];
            log.forEach((e, i) => {
                if (Array.isArray(e) && e[0] === 'step') {
                    if (e[1] === 'getShipsInSameHex') segment.forEach((j) => out.add(j));
                    segment = [];
                } else if (Array.isArray(e) && e[0] === 'confirm.error') segment.push(i);
            });
            return out;
        };
        let popups = 0;
        for (const seed of SEEDS.slice(0, 20)) {
            const spec: Spec = { seed, bare: false, quiet: true };
            const legacy = runLegacy(spec);
            const ts = runTs(spec);
            const legacyPopups = sameHexPopups(legacy.log);
            popups += legacyPopups.size;
            expect([...sameHexPopups(ts.log)], `seed ${seed}`).toEqual([]);
            expect(ts.log, `seed ${seed}`).toEqual(legacy.log.filter((_e, i) => !legacyPopups.has(i)));
            expect(ts.state).toEqual(legacy.state);
        }
        expect(popups).toBeGreaterThanOrEqual(5);
    });

    describe.each(SPECS.map((s) => [`seed ${s.seed}${s.bare ? ' with system/hexgrid globals' : ''}${s.noGamedata ? ' without gamedata' : ''}`, s] as const))('%s', (_label, spec) => {
        it('gives the same results, call logs and final fixture state', () => {
            const legacy = runLegacy(spec);
            const ts = runTs(spec);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
            expect(ts.state).toEqual(legacy.state);
            for (const e of legacy.log as Any[]) if (e[0] === 'step') allLegacySteps.push({ ...e, bare: spec.bare });
        });
    });

    it('guards: every method is called often, reaches both answers, and mostly does not throw', () => {
        expect(allLegacySteps.length).toBeGreaterThan(10000);
        const stats = new Map<string, { n: number; t: number; f: number; threw: number; values: Set<string> }>();
        for (const e of allLegacySteps) {
            const name = e[1] as string;
            const out = e[3] as Any;
            const st = stats.get(name) ?? { n: 0, t: 0, f: 0, threw: 0, values: new Set<string>() };
            st.n++;
            if ('threw' in out) st.threw++;
            else {
                if (out.ok === true) st.t++;
                if (out.ok === false) st.f++;
                st.values.add(JSON.stringify(out.ok ?? null).slice(0, 200));
            }
            stats.set(name, st);
        }
        const legacyMethods = Object.keys(createLegacyWorld(['client/ships.js'], {}).shipManager);
        for (const m of legacyMethods) expect(stats.get(m)?.n ?? 0, m).toBeGreaterThanOrEqual(80);

        const BOOLEAN = ['isTargetable', 'isDisabled', 'isDockingRider', 'isJumpingToHyperspace', 'hasJumpedNotDestroyed', 'isDestroyed',
            'isHiddenUnit', 'isDestroyedByDamage', 'isAdrift', 'isEngineless', 'hasSpecialAbility', 'isElint', 'isEscorting', 'shouldBeHidden',
            'isArrivingReinforcement', 'canManagePowerFromHyperspace', 'hasBetterInitive', 'hasShipsToDeployThisTurn', 'isDetectedByAnyEnemy',
            'isDetected', 'getStealthToggleForecast'];
        for (const m of BOOLEAN) {
            const st = stats.get(m)!;
            expect(st.t, `${m} true`).toBeGreaterThanOrEqual(5);
            expect(st.f, `${m} false`).toBeGreaterThanOrEqual(5);
        }
        // Non-boolean methods: several distinct answers each.
        for (const m of legacyMethods.filter((x) => !BOOLEAN.includes(x) && x !== 'hasWorseInitiveSort')) {
            expect(stats.get(m)!.values.size, `${m} distinct answers`).toBeGreaterThanOrEqual(3);
        }
        // Throws: only the known faithful throwers may throw often.
        const MAY_THROW = ['getStructuresDestroyedThisTurn', 'getOuterReactorDestroyedThisTurn', 'getShipPositionForDrawing'];
        for (const m of legacyMethods.filter((x) => !MAY_THROW.includes(x))) {
            const st = stats.get(m)!;
            expect(st.threw / st.n, `${m} throw rate`).toBeLessThan(0.1);
        }
        // With the bare globals defined, the oddities run their real code.
        for (const m of MAY_THROW) {
            const withGlobals = allLegacySteps.filter((e) => e.bare && e[1] === m);
            const ok = withGlobals.filter((e) => 'ok' in e[3]);
            expect(ok.length, `${m} runs with globals`).toBeGreaterThan(withGlobals.length * 0.8);
        }
        const nonNull = (m: string) => allLegacySteps.filter((e) => e[1] === m && e.bare && 'ok' in e[3] && e[3].ok !== null).length;
        expect(nonNull('getStructuresDestroyedThisTurn')).toBeGreaterThanOrEqual(5);
        expect(nonNull('getOuterReactorDestroyedThisTurn')).toBeGreaterThanOrEqual(5);
        // Key inner branches reached.
        const hangar = allLegacySteps.filter((e) => e[1] === 'getHangarManoeuvre' && e[3].ok);
        for (const text of ['"riding":true', '"riding":false', 'Launching from', 'Docking with']) {
            expect(hangar.filter((e) => JSON.stringify(e[3]).includes(text)).length, text).toBeGreaterThanOrEqual(3);
        }
        expect(allLegacySteps.filter((e) => e[1] === 'carrierHolding' && e[3].ok).length).toBeGreaterThanOrEqual(10);
        expect(allLegacySteps.filter((e) => e[1] === 'getProjectionOrigin' && e[3].ok).length).toBeGreaterThanOrEqual(20);
        expect(allLegacySteps.filter((e) => e[1] === 'getTurnDeployed' && e[3].ok === 999).length).toBeGreaterThanOrEqual(5);
        expect(allLegacySteps.filter((e) => e[1] === 'listEscorting' && typeof e[3].ok === 'string' && e[3].ok.length > 0).length).toBeGreaterThanOrEqual(5);
        expect(allLegacySteps.filter((e) => e[1] === 'getShipsInSameHex' && Array.isArray(e[3].ok) && e[3].ok.length > 0).length).toBeGreaterThanOrEqual(20);
        expect(allLegacySteps.filter((e) => e[1] === 'getStealthToggleForecast' && e[3].ok !== null).length).toBeGreaterThanOrEqual(10);
    });
});
