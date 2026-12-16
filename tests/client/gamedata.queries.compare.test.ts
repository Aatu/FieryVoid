/**
 * Recorded results (data/recorded/gamedata.queries.*.json, recorded while still compared with the frozen legacy client,
 * so they hold what legacy answered) for client/gamedata.js (window.gamedata) - the data fields and the query half.
 *
 * Covered (legacy line numbers): the data fields at the top, and every method from the commented-out selectShip (68)
 * through shipNameSpan (962): selection/targeting getters, ship lookups and filters (first friendly / deployment /
 * enemy, active ships, getShip, hasMeteorSwarm), isMyShip / isMyorMyTeamShip / isEnemy / isTerrain / isMyOrTeamOneShip,
 * drifting terrain, jump gates and gate signalling, reinforcementsAllowed, canTargetAlly, every team / initiative /
 * overlay / fleet-header / combat-log colour function, isPlayerInGame, shipStatusChanged, the default-shuttle and
 * unlaunched-fighter checks, getInactivePreOrderSystems and shipNameSpan; plus getPlayerTeam .. setPhaseClass (2378-2446),
 * initPhase (2459) and checkPlayerHasDeployedShips (3090). The commit / doCommit / drawIniGUI / parseServerData half has
 * its own test file.
 *
 * gamedata talks to itself as the bare global `gamedata`, so each run gets its own object (createGamedata() published on window) filled with its own copy of the seeded state. Everything else it
 * talks to (shipManager and its movement / systems / power namespaces, weaponManager, playerManager, webglScene, UI,
 * fleetListManager, combatLog, THREE.Color, and its own checkGameStatus) is a small hand-written stub, answering from fx* fields on the fixture and logging every call. jQuery and the jsdom body are real
 * and shared; the body's class is logged after the phase-class steps.
 *
 * Each run: the seed, the random state changes between rounds (player, phase, turn, rules, slots,
 * active ships, selections), the same calls; results (including thrown errors), call logs and the object's state
 * after every round are recorded (per seed, a log length and a digest).
 */
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { loadJQuery } from './support/pageGlobals';
import { expectRecorded, expectRecordedForAll, stableNumbers } from './support/recorded';
import { forInKeys, outcome, toPlain } from './support/plain';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** A SHA-256 of a seed's whole result (plain data; undefined kept as "~undefined"), for results too big to write out. */
function sha256Of(result: unknown): string {
    return createHash('sha256').update(JSON.stringify(result, (k, v) => (v === undefined ? '~undefined' : stableNumbers(k, v)))).digest('hex');
}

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
        note('pos.distanceTo', [{ q: this.q, r: this.r }, o && { q: o.q, r: o.r }]);
        const dq = this.q - o.q, dr = this.r - o.r;
        return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
    }
}

/** THREE.Color stand-in: construction and the sRGB->linear conversion are logged; the values stay on the object. */
class Color {
    r: number; g: number; b: number;
    constructor(r: number, g: number, b: number) { note('THREE.Color', [r, g, b]); this.r = r; this.g = g; this.b = b; }
    convertSRGBToLinear() {
        note('Color.convertSRGBToLinear', [this.r, this.g, this.b]);
        const lin = (c: number) => (c < 0.04045 ? c * 0.0773993808 : Math.pow(c * 0.9478672986 + 0.0521327014, 2.4));
        this.r = lin(this.r); this.g = lin(this.g); this.b = lin(this.b);
        return this;
    }
}

/** Results: game objects (anything with id and name) by id, everything else in full. */
function digest(value: unknown, depth = 0): unknown {
    if (depth > 8) return '…';
    if (value === null || typeof value !== 'object') return typeof value === 'function' ? `fn:${(value as Any).name}` : value;
    if (Array.isArray(value)) return value.map((v) => digest(v, depth + 1));
    const v = value as Any;
    if (v.id !== undefined && v.name !== undefined) return `#${typeof v.id}:${v.id}`;
    const out: Record<string, unknown> = {};
    const proto = Object.getPrototypeOf(v);
    if (proto && proto.constructor && proto.constructor.name && proto.constructor.name !== 'Object') out.__class = proto.constructor.name;
    for (const k of Object.keys(v)) out[k] = digest(v[k], depth + 1);
    return out;
}

const SHIP_CLASSES = ['Hyperion', 'Sharlin', 'Omega', 'Starfury', 'Thunderbolt'];
const ENTRY_CLASSES = ['Shuttle', 'Flyer', 'Lifeboat', 'Starfury', 'Thunderbolt', 'Sentri', undefined, 'EmperorsYacht', 'MinesweepingShuttle', 'Nial'];
const HANGAR_TYPES = ['shuttles', ' Shuttles ', 'Minesweeping Shuttles', 'normal', 'heavy', undefined, null, 'assault shuttles', 'superheavy'];

function makeFixture(seed: number) {
    const R = createRandom(seed);
    const T = R.int(1, 8);
    let sid = 1000;

    // Players and teams: 1 to 5 teams, sometimes more slots than teams, a few slots on a high team (palette cycles).
    const nTeams = R.pick([1, 2, 2, 2, 2, 3, 3, 4, 5]);
    const nSlots = R.int(nTeams, nTeams + 2);
    const slots: Any = {};
    const slotList: Any[] = [];
    for (let s = 1; s <= nSlots; s++) {
        let team: Any = s <= nTeams ? s : R.int(1, nTeams);
        if (R.chance(0.04)) team = R.int(9, 20);
        if (R.chance(0.05)) team = String(team);
        const pid = 100 + s;
        const slot = {
            slot: s, playerid: R.chance(0.04) ? String(pid) : pid, team, playername: `Player ${s}`,
            surrendered: R.pick<Any>([null, null, null, null, undefined, T - 1, T, T + 1, 0])
        };
        slots[s] = slot; slotList.push(slot);
    }

    const ships: Any[] = [];
    const entries: Any[] = [];
    const makeEntry = (): Any => (R.chance(0.04) ? null : {
        phpclass: R.pick(ENTRY_CLASSES), hangarType: R.pick(HANGAR_TYPES), cannotLaunch: R.chance(0.2) ? R.pick<Any>([true, 1]) : R.pick<Any>([false, undefined])
    });
    const nShips = R.int(9, 16);
    for (let i = 1; i <= nShips; i++) {
        const kind = R.pick(['ship', 'ship', 'ship', 'ship', 'flight', 'flight', 'base', 'gate', 'gate', 'meteor', 'asteroid', 'terrain', 'mine']);
        const owner = R.pick(slotList);
        const terrainish = kind === 'meteor' || kind === 'asteroid' || kind === 'terrain';
        let userid: Any = terrainish ? R.pick([-5, -5, owner.playerid]) : kind === 'gate' ? R.pick([-5, owner.playerid, owner.playerid]) : owner.playerid;
        if (R.chance(0.05)) userid = R.pick<Any>([String(owner.playerid), 999, '-5']);
        let team: Any = terrainish && userid === -5 ? R.pick<Any>([undefined, 0, -1, owner.team]) : owner.team;
        if (R.chance(0.06)) team = R.pick<Any>([undefined, '1', 0, 12, 17, null]);
        const phpclass = kind === 'gate' ? R.pick(['JumpgateCapital', 'JumpgateCapital', 'jumpgateNew', 'Jumpgate'])
            : kind === 'meteor' ? R.pick(['MeteorSwarm', 'spawnMeteoroid'])
                : kind === 'asteroid' ? R.pick(['asteroidSNew', 'asteroidMNew', 'asteroidLNew', 'asteroidXL'])
                    : kind === 'terrain' ? R.pick(['moonSmall', 'MeteorSwarm', 'asteroidSNew'])
                        : R.pick(SHIP_CLASSES);
        const shipSizeClass: Any = (terrainish || kind === 'gate') ? R.pick<Any>([5, 5, 5, 4, '5']) : kind === 'flight' ? -1 : kind === 'base' ? 3 : R.pick([0, 1, 2, 3]);
        const ship: Any = {
            id: R.chance(0.08) ? String(i) : i, name: `Unit ${i}`, shipClass: R.pick(SHIP_CLASSES), phpclass, userid, team, shipSizeClass,
            mine: kind === 'mine' ? R.pick<Any>([true, 1]) : R.chance(0.03), removed: R.chance(0.1), flight: kind === 'flight' ? true : R.chance(0.03),
            base: kind === 'base', pendingDeployDock: R.chance(0.08), pendingLcvDeployDock: R.chance(0.06), systems: [],
            fxDestroyed: R.chance(0.12), fxPlaced: R.pick([T - 2, T - 1, T, T, T, T + 1]), fxDeployed: R.pick([T - 2, T - 1, T, T, T + 1]),
            fxUncontrolled: R.chance(0.1), fxPos: new Pos(R.int(-14, 14), R.int(-14, 14)), fxHidden: R.chance(0.3),
            fxVortex: R.chance(0.3), fxVortexExit: R.chance(0.2), fxVortexHeld: R.chance(0.15), fxExitHeld: R.chance(0.12), fxElint: R.chance(0.3)
        };
        if (R.chance(0.03)) ship.id = 0;
        const S = ship.systems;
        if (kind === 'gate' || R.chance(0.04)) {
            if (R.chance(0.9)) {
                S.push({ id: sid++, name: R.chance(0.92) ? 'jumpEngine' : 'engine', range: R.pick<Any>([5, 10, 10, 20, 20, '15', 30]),
                    fxDestroyed: R.chance(0.1), fxOffline: R.chance(0.1), fxLoaded: R.chance(0.8) });
            }
            if (R.chance(0.3)) S.unshift(R.chance(0.3) ? null : { id: sid++, name: 'structure' });
            if (R.chance(0.05)) ship.systems = R.pick<Any>([undefined, null, {}]);
        }
        if (kind === 'ship' || kind === 'base' || R.chance(0.1)) {
            for (let k = R.int(0, 3); k > 0; k--) {
                const name = R.pick(['hangar', 'hangar', 'fighterRail', 'catapult', 'scanner', 'hangar']);
                const h: Any = {
                    id: sid++, name, isCatapult: R.chance(0.1) ? R.pick<Any>([true, 1]) : undefined, isShadowHangar: R.chance(0.08),
                    fxDestroyed: R.chance(0.1),
                    hangarUsage: R.chance(0.12) ? R.pick<Any>([undefined, [], 'x', null]) : Array.from({ length: R.int(1, 4) }, makeEntry),
                    pendingLaunchOrders: R.chance(0.2) ? R.pick<Any>([[{}], [], 'x']) : undefined,
                    output: R.pick<Any>([0, 1, 2, '3', undefined, 6, 2]),
                    launchedThisTurn: R.pick<Any>([0, 0, 1, '2', undefined, 3]),
                    landedThisTurn: R.pick<Any>([0, 0, 1, undefined, '1'])
                };
                if (Array.isArray(h.hangarUsage)) entries.push(...h.hangarUsage);
                S.push(h);
            }
        }
        if (Array.isArray(S) && R.chance(0.45)) {
            for (const name of ['ShadingField', 'CloakingDevice']) {
                if (!R.chance(0.6)) continue;
                const p: Any = { id: sid++, name, fxDestroyed: R.chance(0.15), fxCan: R.chance(0.6) };
                p.canActivate = R.chance(0.85) ? function canActivate(this: Any) { note('sys.canActivate', [this.id]); return this.fxCan; } : R.pick<Any>([undefined, true]);
                S.push(p);
            }
        }
        if (Array.isArray(S) && R.chance(0.3)) S.push({ id: sid++, name: 'reactor' });
        if (Array.isArray(S) && R.chance(0.03)) S.push(null);
        ships.push(ship);
    }
    return { ships, slots, slotList, entries, T };
}

type Fixture = ReturnType<typeof makeFixture>;

interface Spec { seed: number; movement: boolean; combatLog: boolean }

/** The collaborators: answers from the fixture fields, every call logged. `G` gives this world's gamedata. */
function makeCollaborators(fx: Fixture, spec: Spec, G: () => Any) {
    const byId = (id: Any) => fx.ships.find((s: Any) => s.id == id);
    const shipManager: Any = {
        getTurnPlaced: logged('shipManager.getTurnPlaced', (ship: Any) => ship.fxPlaced),
        getTurnDeployed: logged('shipManager.getTurnDeployed', (ship: Any) => ship.fxDeployed),
        isDestroyed: logged('shipManager.isDestroyed', (ship: Any) => !!ship.fxDestroyed),
        getShipPosition: logged('shipManager.getShipPosition', (ship: Any) => ship.fxPos),
        shouldBeHidden: logged('shipManager.shouldBeHidden', (ship: Any) => !!ship.fxHidden),
        isElint: logged('shipManager.isElint', (ship: Any) => !!ship.fxElint),
        hasShipsToDeployThisTurn: logged('shipManager.hasShipsToDeployThisTurn',
            (pid: Any) => fx.ships.some((s: Any) => s.userid == pid && s.fxDeployed == G().turn)),
        systems: {
            isDestroyed: logged('systems.isDestroyed', (_ship: Any, sys: Any) => !!sys.fxDestroyed),
            getSystemByName: logged('systems.getSystemByName', (ship: Any, name: string) => {
                for (const s of ship.systems) if (s && s.name === name) return s;
                return null;
            })
        },
        power: { isOffline: logged('power.isOffline', (_ship: Any, sys: Any) => !!sys.fxOffline) }
    };
    if (spec.movement) {
        shipManager.movement = {
            isUncontrolled: logged('movement.isUncontrolled', (ship: Any) => !!ship.fxUncontrolled),
            getVortexHeldBy: logged('movement.getVortexHeldBy', (ship: Any) => (ship.fxVortexHeld ? { id: 77 } : null)),
            getExitHeldBy: logged('movement.getExitHeldBy', (id: Any) => (byId(id) && byId(id).fxExitHeld ? { id: 78 } : null)),
            isJumpVortexExit: logged('movement.isJumpVortexExit', (ship: Any) => !!ship.fxVortexExit),
            isJumpVortex: logged('movement.isJumpVortex', (ship: Any) => !!ship.fxVortex)
        };
    }
    const weaponManager = { isLoaded: logged('weaponManager.isLoaded', (sys: Any) => !!sys.fxLoaded) };
    const playerManager = { getSlotById: logged('playerManager.getSlotById', (id: Any) => G().slots[id]) };
    const webglScene = { receiveGamedata: (gd: Any) => note('webglScene.receiveGamedata', [gd === G()]) };
    const UI = { shipMovement: { hide: logged('UI.shipMovement.hide', () => undefined) } };
    const fleetListManager = {
        reset: logged('fleetListManager.reset', () => undefined),
        displayFleetLists: logged('fleetListManager.displayFleetLists', () => undefined)
    };
    const combatLog = { updateTurnControls: logged('combatLog.updateTurnControls', () => undefined) };
    const globals: Record<string, unknown> = { shipManager, weaponManager, playerManager, webglScene, UI, fleetListManager, THREE: { Color }, $, jQuery: $ };
    if (spec.combatLog) globals.combatLog = combatLog;
    return globals;
}

const GLOBAL_KEYS = ['shipManager', 'weaponManager', 'playerManager', 'webglScene', 'UI', 'fleetListManager', 'combatLog', 'THREE', '$', 'jQuery', 'gamedata'];

/** This file's area: the methods it calls. */
const AREA = ['getElintShips', 'getSelectedShip', 'getTargetedShip', 'getFirstFriendlyShip', 'getFirstFriendlyShipDeployment', 'getFirstEnemyShip',
    'getActiveShips', 'getMyActiveShips', 'getShip', 'hasMeteorSwarm', 'isMyShip', 'isMyorMyTeamShip', 'isEnemy', 'isTerrain', 'isDriftingTerrain',
    'isJumpGate', 'getGateJumpEngine', 'getGateSignalSource', 'canSignalJumpGate', 'canSignalJumpGateForArrival', 'reinforcementsAllowed',
    'isMyOrTeamOneShip', 'canTargetAlly', 'getTeamColorRGB', 'getIniTeamColorRGB', 'getMutedTeamColorRGB', 'getMidTeamColorRGB',
    'getIniActiveTeamStyle', 'getTeamColor', 'getShipOverlayColor', 'getFleetHeaderColorRGB', 'getShipLogColorCss', 'isPlayerInGame',
    'shipStatusChanged', 'isDefaultShuttleEntry', 'shipHasUnlaunchedFighters', 'getInactivePreOrderSystems', 'shipNameSpan',
    'getPlayerTeam', 'getPlayerSlot', 'getDistinctTeamCount', 'hasSlotSurrendered', 'getPlayerNameById', 'getPhasename', 'setPhaseClass',
    'initPhase', 'checkPlayerHasDeployedShips'];

const DATA_FIELDS = ['gamewidth', 'gameheight', 'zoom', 'zoomincrement', 'scroll', 'scrollOffset', 'animating', 'ships', 'ballistics', 'thisplayer',
    'waiting', 'selectedShips', 'targetedShips', 'selectedSystems', 'effectsDrawing', 'finished', 'gamephase', 'subphase', 'selectedSlot',
    'gamespace', 'replay', 'playAudio', 'showLoS', 'blockedHexes', 'isStealthPresent', 'areMinesPresent', 'cpdAdaptation', 'edfHexes',
    'edfNetHexes', 'abductions', 'edfNetPreview', 'identityReloadPending', 'mouseOverShipId', 'elintShips', 'DRIFT_KINDS', 'teamBaseColors',
    'teamBaseColorsMultiTeam', 'INI_TEAM_DARKEN', 'MUTED_TEAM_SAT', 'MUTED_TEAM_LIGHT', 'MID_TEAM_MIX', 'INI_ACTIVE_FILL', 'preOrderToggleSystems'];

const TEAMS: Any[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 16, 17, 24, 25, 33, 41, 0, -1, -9, '3', ' 2', '7abc', 'x', null, undefined, 2.9, NaN, '', 100];
const RULES: Any[] = [undefined, null, {}, {}, { allowReinforcements: false }, { allowReinforcements: undefined }, { terrainDrift: { asteroids: 1 } },
    { terrainDrift: { meteors: true, asteroids: 0 }, allowReinforcements: 1 }, { terrainDrift: null }, { terrainDrift: { asteroids: true, meteors: true } },
    { terrainDrift: { comets: true } }];

function snapshotState(P: Any) {
    const out: Record<string, unknown> = {};
    for (const k of DATA_FIELDS) out[k] = k === 'ships' ? (P.ships || []).map((s: Any) => s && s.id) : digest(P[k]);
    out.slots = toPlain(P.slots);
    out.turn = P.turn; out.rules = toPlain(P.rules); out.activeship = toPlain(P.activeship);
    out.body = document.body.className;
    return out;
}

function runSteps(P: Any, fx: Fixture, spec: Spec, env: Env) {
    const R = createRandom(spec.seed * 31 + 7);
    const ships = fx.ships;
    const T = fx.T;
    const step = (name: string, args: unknown[], edge = false) => {
        const out = outcome(() => digest(P[name](...args)));
        env.log.push(['step', name, summarise(args), out, edge]);
        if (name === 'setPhaseClass' || name === 'initPhase') env.log.push(['dom', document.body.className]);
        return out;
    };

    for (const m of AREA) for (const args of [[], [null], [{}], [{}, {}]]) step(m, args, true);
    step('hasSlotSurrendered', [999], true);

    const pids = fx.slotList.map((s: Any) => s.playerid);
    for (let round = 0; round < 12; round++) {
        // A new game situation, the same in both worlds.
        P.thisplayer = R.chance(0.8) ? R.pick(pids) : R.pick<Any>([-1, null, 999, String(pids[0])]);
        P.gamephase = R.pick<Any>([-1, -1, 1, 1, 1, 2, 3, 3, 4, 5, 0, '1', 6]);
        P.turn = R.pick([T, T, T, T - 1, T + 1]);
        P.waiting = R.chance(0.15);
        P.rules = RULES[R.int(0, RULES.length - 1)];
        P.activeship = R.chance(0.5) ? ships.filter(() => R.chance(0.5)).map((s: Any) => s.id).concat(R.chance(0.2) ? [999] : [])
            : R.pick<Any>([...ships.map((s: Any) => s.id), undefined, 999]);
        P.selectedSystems = [{ canTargetAllies: true }, { canTargetAll: 1 }, {}, { canTargetAllies: 0 }, { canTargetAll: false }].filter(() => R.chance(0.3));
        P.targetedShips = R.chance(0.5) ? [] : ships.filter(() => R.chance(0.3));
        if (R.chance(0.3)) P.elintShips = [];
        if (R.chance(0.3)) {
            const slot = R.pick(fx.slotList);
            if (R.chance(0.5)) slot.surrendered = R.pick<Any>([null, T, T + 1, P.turn, undefined]);
            else slot.team = R.int(1, 3);
        }
        if (R.chance(0.15)) { ships.push(ships.shift()); } // another ship order: first-match loops

        for (const m of ['getElintShips', 'getSelectedShip', 'getTargetedShip', 'getFirstFriendlyShip', 'getFirstFriendlyShipDeployment', 'getFirstEnemyShip',
            'getActiveShips', 'getMyActiveShips', 'hasMeteorSwarm', 'reinforcementsAllowed', 'canTargetAlly', 'isPlayerInGame', 'getPlayerTeam',
            'getPlayerSlot', 'getDistinctTeamCount', 'getPhasename', 'checkPlayerHasDeployedShips', 'shipStatusChanged', 'setPhaseClass', 'initPhase']) step(m, []);

        for (const ship of ships) {
            for (const m of ['isMyShip', 'isMyorMyTeamShip', 'isMyOrTeamOneShip', 'isDriftingTerrain', 'isJumpGate', 'getGateJumpEngine', 'getGateSignalSource',
                'canSignalJumpGate', 'canSignalJumpGateForArrival', 'getShipLogColorCss', 'shipHasUnlaunchedFighters', 'getInactivePreOrderSystems']) step(m, [ship]);
            step('isTerrain', [ship.shipSizeClass, ship.userid]);
            step('getShipOverlayColor', [ship, R.chance(0.4), R.chance(0.4), R.chance(0.3)]);
            step('shipNameSpan', [ship, R.pick<Any>([undefined, undefined, null, 'Label', '', 0])]);
            step('isEnemy', [ship, R.pick(ships)]);
            step('getShip', [R.chance(0.8) ? ship.id : String(ship.id)]);
        }
        // The gate checks again in the one phase they answer in, as a player who owns something.
        const phase = P.gamephase, waiting = P.waiting;
        P.gamephase = 1; P.waiting = false;
        for (const ship of ships) {
            if (!(ship.phpclass === 'JumpgateCapital')) continue;
            for (const pid of pids) {
                P.thisplayer = pid;
                for (const m of ['getGateSignalSource', 'canSignalJumpGate', 'canSignalJumpGateForArrival']) step(m, [ship]);
            }
        }
        P.gamephase = phase; P.waiting = waiting;

        for (const t of TEAMS) {
            for (const m of ['getTeamColorRGB', 'getIniTeamColorRGB', 'getMutedTeamColorRGB', 'getMidTeamColorRGB', 'getTeamColor']) step(m, [t]);
            step('getIniActiveTeamStyle', [t, R.pick<Any>([true, false, undefined, 1, 0])]);
        }
        for (const slot of fx.slotList) {
            step('getFleetHeaderColorRGB', [slot]);
            step('hasSlotSurrendered', [slot.slot]);
            step('getPlayerNameById', [slot.playerid]);
            step('getPlayerNameById', [String(slot.playerid)]);
        }
        step('getPlayerNameById', [999]);
        step('getFleetHeaderColorRGB', [{ playerid: R.pick(pids), team: R.pick(TEAMS) }]);
        for (const e of fx.entries) step('isDefaultShuttleEntry', [e]);
        for (const [sc, uid] of [[5, 1], ['5', 2], [4, -5], [4, '-5'], [undefined, undefined], [3, 101], [5.0, -5]]) step('isTerrain', [sc, uid]);
        for (const label of [undefined, 'Just a name', null]) step('shipNameSpan', [R.pick<Any>(['A string ship', null, undefined, { id: 0, name: 'zero' }]), label]);

        env.log.push(['state', snapshotState(P)]);
    }
}

function fill(P: Any, fx: Fixture, env: Env) {
    P.ships = fx.ships;
    P.slots = fx.slots;
    P.turn = fx.T;
    P.status = 'ACTIVE';
    P.checkGameStatus = logged('gamedata.checkGameStatus', () => undefined);
    void env;
}

interface Result { log: unknown[]; state: unknown; shape: unknown }


function runTs(spec: Spec): Result {
    const env: Env = { log: [] };
    active = env;
    document.body.className = 'start';
    const fx = makeFixture(spec.seed);
    let P: Any = null;
    const globals = makeCollaborators(fx, spec, () => P);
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
        loadPortedFiles(['client/gamedata.js'], window);
        P = w.gamedata;
        const shape = { keys: forInKeys(P), plain: toPlain(P) };
        fill(P, fx, env);
        runSteps(P, fx, spec, env);
        return { log: env.log, state: snapshotState(P), shape };
    } finally {
        for (const k of GLOBAL_KEYS) {
            for (const [obj, tag] of [[w, 'w:'], [g, 'g:']] as const) {
                const d = saved.get(tag + k);
                if (d) Object.defineProperty(obj, k, d); else delete obj[k];
            }
        }
    }
}

const SPECS: Spec[] = Array.from({ length: Number(process.env.GDQ_N || 40) }, (_, i) => ({ seed: 7001 + i * 53, movement: i % 7 !== 6, combatLog: i % 3 !== 1 }));

const allSteps: Any[] = [];
const allLog: Any[] = [];

describe('client/gamedata.js (window.gamedata): data fields and queries', () => {
    it('publishes the same members, in the same order, with the same values', async () => {
        const ts = runTs(SPECS[0]!);
        await expectRecorded(ts.shape, 'gamedata.queries.shape');
        const keys = (ts.shape as Any).keys as string[];
        for (const k of [...AREA, ...DATA_FIELDS]) expect(keys, k).toContain(k);
        expect((ts.shape as Any).plain.teamBaseColorsMultiTeam[7]).toEqual([255, 80, 80]);
    });

    it('every seed: results, call logs and state', async () => {
        // A seed's result is too big to write out: each seed is recorded as its log length and a digest.
        const lines: unknown[] = [];
        let first: Any = null;
        for (const spec of SPECS) {
            const ts = runTs(spec);
            if (spec === SPECS[0]) first = ts;
            for (const e of ts.log as Any[]) { allLog.push(e); if (e[0] === 'step') allSteps.push(e); }
            lines.push({ seed: spec.seed, log: ts.log.length, sha256: sha256Of({ log: ts.log, state: ts.state }) });
        }
        await expectRecorded(lines, 'gamedata.queries.seeds');
        // Seed 1 written out (its log as far as ~100 KB, the rest as a digest), so a change shows as a readable diff.
        await expectRecordedForAll('gamedata.queries.firstSeed', first.log, (e) => e, 1300);
        await expectRecorded({ state: first.state }, 'gamedata.queries.firstSeedState');
    }, 600000);

    it('guards: every method is called often, reaches several answers, and mostly does not throw', () => {
        const steps = allSteps.filter((e) => !e[4]);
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
        if (process.env.GDQ_STATS) {
            console.info([...stats].map(([m, s]) => `${m} n=${s.n} t=${s.t} f=${s.f} threw=${s.threw} vals=${s.values.size}`).join('\n'));
            const msgs = new Map<string, number>();
            for (const e of steps) if ('threw' in e[3]) { const k = `${e[1]}: ${e[3].threw}`; msgs.set(k, (msgs.get(k) ?? 0) + 1); }
            console.info([...msgs].sort((x, y) => y[1] - x[1]).slice(0, 30).map(([k, n]) => `THROW ${n} ${k}`).join('\n'));
        }
        expect.soft(steps.length).toBeGreaterThan(40000);
        for (const m of AREA) expect.soft(stats.get(m)?.n ?? 0, m).toBeGreaterThanOrEqual(['getSelectedShip', 'initPhase'].includes(m) ? 200 : 250);

        const BOOLEAN = ['hasMeteorSwarm', 'isMyShip', 'isMyorMyTeamShip', 'isEnemy', 'isTerrain', 'isDriftingTerrain', 'isJumpGate', 'canSignalJumpGate',
            'canSignalJumpGateForArrival', 'reinforcementsAllowed', 'isMyOrTeamOneShip', 'isPlayerInGame', 'isDefaultShuttleEntry', 'shipHasUnlaunchedFighters',
            'hasSlotSurrendered', 'checkPlayerHasDeployedShips'];
        for (const m of BOOLEAN) {
            expect.soft(stats.get(m)!.t, `${m} true`).toBeGreaterThanOrEqual(20);
            expect.soft(stats.get(m)!.f, `${m} false`).toBeGreaterThanOrEqual(20);
        }
        const VOID = ['getSelectedShip', 'shipStatusChanged', 'setPhaseClass', 'initPhase', 'canTargetAlly']; // canTargetAlly: true or undefined
        for (const m of AREA.filter((x) => !BOOLEAN.includes(x) && !VOID.includes(x))) {
            expect.soft(stats.get(m)!.values.size, `${m} distinct answers`).toBeGreaterThanOrEqual(3);
        }
        // getSelectedShip always throws; getMyActiveShips throws without shipManager.movement; hasSlotSurrendered on a missing slot.
        const THROWY: Record<string, number> = { getSelectedShip: 1.01, getMyActiveShips: 0.3, getShipOverlayColor: 0.1 };
        for (const m of AREA) {
            const st = stats.get(m)!;
            expect.soft(st.threw / st.n, `${m} throw rate`).toBeLessThan(THROWY[m] ?? 0.05);
        }
        const okOf = (m: string) => steps.filter((e) => e[1] === m && 'ok' in e[3]).map((e) => e[3].ok);
        const distinct = (vals: unknown[]) => new Set(vals.map((v) => JSON.stringify(v ?? null)));
        expect.soft(okOf('getGateSignalSource').filter((v) => v !== null).length, 'signal source found').toBeGreaterThanOrEqual(50);
        expect.soft(okOf('getGateSignalSource').filter((v) => v === null).length, 'no signal source').toBeGreaterThanOrEqual(50);
        expect.soft(distinct(okOf('getGateSignalSource')).size, 'signal sources').toBeGreaterThanOrEqual(10);
        expect.soft(okOf('canSignalJumpGateForArrival').filter((v) => v === true).length, 'arrival signal').toBeGreaterThanOrEqual(20);
        expect.soft(okOf('getInactivePreOrderSystems').filter((v) => v.length === 2).length, 'both toggles').toBeGreaterThanOrEqual(5);
        expect.soft(okOf('getInactivePreOrderSystems').filter((v) => v.length === 1).length, 'one toggle').toBeGreaterThanOrEqual(20);
        expect.soft(distinct(okOf('getDistinctTeamCount')).size, 'team counts').toBeGreaterThanOrEqual(4);
        expect.soft(distinct(okOf('getPhasename')).size, 'phase names').toBeGreaterThanOrEqual(8);
        expect.soft(distinct(okOf('getShipLogColorCss')).size, 'log colours').toBeGreaterThanOrEqual(8);
        expect.soft(distinct(okOf('getFleetHeaderColorRGB')).size, 'header colours').toBeGreaterThanOrEqual(8);
        expect.soft(distinct(okOf('getShipOverlayColor')).size, 'overlay colours').toBeGreaterThanOrEqual(10);
        expect.soft(distinct(okOf('shipNameSpan')).size, 'name spans').toBeGreaterThanOrEqual(20);
        expect.soft(okOf('shipNameSpan').filter((v) => v.includes('clickable')).length, 'clickable').toBeGreaterThanOrEqual(30);
        expect.soft(okOf('shipNameSpan').filter((v) => !v.includes('clickable')).length, 'inert').toBeGreaterThanOrEqual(30);
        expect.soft(okOf('getActiveShips').filter((v) => v.length > 1).length, 'several active').toBeGreaterThanOrEqual(20);
        expect.soft(okOf('getMyActiveShips').filter((v) => v.length > 0).length, 'my active').toBeGreaterThanOrEqual(20);
        expect.soft(okOf('getFirstFriendlyShipDeployment').filter((v) => v !== undefined).length, 'deployment pick').toBeGreaterThanOrEqual(30);
        expect.soft(okOf('canTargetAlly').filter((v) => v === true).length, 'ally target').toBeGreaterThanOrEqual(20);
        expect.soft(okOf('canTargetAlly').filter((v) => v === undefined).length, 'no ally target').toBeGreaterThanOrEqual(20);
        expect.soft(okOf('getTargetedShip').filter((v) => v !== undefined).length, 'targeted').toBeGreaterThanOrEqual(20);
        const doms = allLog.filter((e) => e[0] === 'dom').map((e) => e[1] as string);
        for (const cls of ['phase-1', 'phase1', 'phase2', 'phase3', 'phase4', 'phase5', 'phase0']) {
            expect.soft(doms.filter((c) => c.split(' ').includes(cls)).length, `class ${cls}`).toBeGreaterThanOrEqual(3);
        }
        for (const ev of ['fleetListManager.reset', 'combatLog.updateTurnControls', 'UI.shipMovement.hide', 'webglScene.receiveGamedata', 'gamedata.checkGameStatus',
            'sys.canActivate', 'pos.distanceTo', 'movement.getExitHeldBy', 'movement.getVortexHeldBy', 'weaponManager.isLoaded', 'power.isOffline',
            'movement.isJumpVortexExit', 'movement.isJumpVortex', 'shipManager.shouldBeHidden', 'shipManager.hasShipsToDeployThisTurn', 'playerManager.getSlotById',
            'shipManager.isElint', 'movement.isUncontrolled', 'Color.convertSRGBToLinear']) {
            expect.soft(allLog.filter((e) => e[0] === ev).length, ev).toBeGreaterThanOrEqual(20);
        }
    });
});
