/**
 * Recorded results (data/recorded/gamedata.commit.*.json, recorded while still compared with the frozen legacy client,
 * so they hold what legacy answered) for client/gamedata.js, the commit / initiative-panel / server-data half of window.gamedata:
 * onCommitClicked (every phase's checks and warnings), onSurrenderClicked / doSurrender, doCommit (every phase's
 * refusals), autoCommitOnMovement, onCancelClicked, drawIniGUI (rows, colours, active-mover boxes, the slider and the
 * mine / auto-deploy / reinforcement buttons), sliderToggle, showCommitButton / hideCommitButton, checkGameStatus,
 * goToWaiting, parseServerData, hasShipIdentityChanged, ensureBlueprintsFor (gamelobbyloader.php), mergeStaticShips
 * and setShipsFromJson. The queries / colours half is covered by its own test.
 *
 * gamedata.js is loaded for real (the object calls itself as `gamedata.X`, so each run publishes
 * its own object, filled with its own copy of the seeded state). Every collaborator is a recorder per run
 * (tests/client/support/recorder.ts) answering from that run's fixture: per-ship answers read the ship's `fx`
 * fields, list answers (negative power, specialists, stranded reinforcements, ...) and module toggles come from a
 * per-run answer stream seeded the same way. confirm (confirm / error / warning / confirmOrSurrender) keeps its
 * callbacks; a later step runs OK, cancel, surrender or nothing. mineSweep.readyToCommit sometimes holds the commit
 * and its callback is run later. $.ajax is replaced by a logger whose requests are answered later from seeded
 * replies (a blueprint file, a partial one, {error}, null, a failure). Ship construction returns a decorated copy of
 * the JSON. The page's real jQuery (fx off) and the jsdom DOM are shared and snapshotted after every step, with the
 * object's data fields, the ships, window.staticShips and the slider's jQuery data. Recorded per seed as a log length and a digest.
 *
 * window.location.reload (jsdom: not implemented, cannot be stubbed) is a no-op; a reload is
 * seen through identityReloadPending.
 */
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createGamedata } from '../../source/public/client-ts/gamedata';
import { loadJQuery } from './support/pageGlobals';
import { expectRecorded, expectRecordedForAll, stableNumbers } from './support/recorded';
import { forInKeys, outcome, toPlain } from './support/plain';
import { createRecorder, summarise } from './support/recorder';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** A SHA-256 of a seed's whole result (plain data; undefined kept as "~undefined"), for results too big to write out. */
function sha256Of(result: unknown): string {
    return createHash('sha256').update(JSON.stringify(result, (k, v) => (v === undefined ? '~undefined' : stableNumbers(k, v)))).digest('hex');
}
type Rand = ReturnType<typeof createRandom>;

loadJQuery();
const $: Any = (window as Any).jQuery;
$.fx.off = true;

interface Env { log: unknown[]; requests: Any[]; pending: Any; sweep: Any }
let active: Env = { log: [], requests: [], pending: null, sweep: null };
const note = (name: string, args: unknown[]) => { active.log.push([name, summarise(args)]); };
const norm = (s: unknown) => String(s).replace(/window\./g, '');

// ---------- fixture ----------
const FACTIONS: Record<string, string[]> = { EA: ['Hyperion', 'Omega', 'Nova'], Centauri: ['Primus', 'Vorchan'], Narn: ['GQuan', 'Frazi'] };

function makeSystem(R: Rand, id: number, turn: number, fighter: boolean): Any {
    const kinds = fighter
        ? ['gun', 'gun', 'gun', 'ballistic', 'ballistic', 'prefire', 'aa', 'ammo', 'ram']
        : ['reactor', 'reactor', 'jumpEngine', 'aa', 'hyach', 'gun', 'gun', 'gun', 'gun', 'ballistic', 'ballistic', 'prefire', 'prefire', 'hangar', 'hangar', 'catapult', 'ammo', 'ammo', 'scanner', 'scanner', 'shading', 'cloak', 'ram', 'other'];
    const k = R.pick(kinds);
    const s: Any = { id, name: 'structure', displayName: 'Structure', fireOrders: [] };
    if (R.chance(0.08)) s.fxDestroyed = true;
    const power = () => Array.from({ length: R.pick([0, 0, 0, 1, 2]) }, () => ({ turn: R.pick([turn, turn, turn - 1, String(turn)]), type: R.pick([1, 2, 2]) }));
    const orders = (p: number) => (R.chance(p) ? Array.from({ length: R.int(1, 3) }, () => ({ turn, targetid: R.int(100, 109) })) : []);
    const gun = (name: string, display: string) => {
        s.name = name; s.displayName = display; s.weapon = true; s.ballistic = false;
        s.fireOrders = orders(0.35);
        s.fxLoaded = R.chance(0.8); s.fxNoAmmo = R.chance(0.1);
        if (R.chance(0.3)) { s.canSplitShots = true; s.guns = R.int(1, 3); s.fxWasted = R.chance(0.3); }
    };
    switch (k) {
        case 'reactor': s.name = 'reactor'; s.power = power(); break;
        case 'jumpEngine':
            s.name = 'jumpEngine'; s.weapon = true; s.ballistic = true; s.power = power(); s.fireOrders = orders(0.2);
            s.fxLoaded = R.chance(0.7);
            if (R.chance(0.5)) s.fxBoost = R.chance(0.4);
            if (R.chance(0.7)) s.fxMaint = R.chance(0.5);
            break;
        case 'aa': s.name = 'adaptiveArmorController'; s.fxCanInc = R.chance(0.4); break;
        case 'hyach': s.name = 'hyachComputer'; s.fxCanInc = R.chance(0.5); s.fxHeld = R.chance(0.4); break;
        case 'gun': gun(R.pick(['laser', 'pulse']), R.pick(['Laser', 'Pulse Cannon'])); if (R.chance(0.1)) s.preFires = true; break;
        case 'prefire': gun('laser', 'Laser'); s.preFires = true; if (R.chance(0.4)) { s.canSplitShots = true; s.guns = R.int(2, 3); if (R.chance(0.6)) s.fireOrders = Array.from({ length: s.guns - R.pick([0, 0, 1]) }, () => ({ turn, targetid: 100 })); } break;
        case 'ram': gun('ram', 'Ramming Attack'); if (R.chance(0.5)) s.preFires = true; break;
        case 'ballistic': gun('missileRack', 'Missile Rack'); s.ballistic = true; s.fireOrders = orders(0.3); break;
        case 'hangar': case 'catapult': {
            if (k === 'catapult') { if (R.chance(0.5)) s.name = 'catapult'; else { s.name = 'hangar'; s.isCatapult = true; } } else s.name = R.pick(['hangar', 'hangar', 'fighterRail']);
            if (R.chance(0.1)) s.isShadowHangar = true;
            if (R.chance(0.85)) s.hangarUsage = Array.from({ length: R.int(0, 3) }, () => ({ phpclass: R.pick(['Shuttle', 'Thunderbolt', 'Flyer', 'Sentri']), hangarType: R.pick(['shuttles', 'fighters', ' Shuttles ', 'minesweeping shuttles', '']), cannotLaunch: R.chance(0.15) }));
            if (R.chance(0.25)) s.pendingLaunchOrders = R.pick([[], [{ a: 1 }]]);
            s.output = R.pick<Any>([0, 1, 2, 3, '2', undefined]);
            s.launchedThisTurn = R.pick<Any>([0, 0, 1, undefined]);
            s.landedThisTurn = R.pick<Any>([0, 1, undefined]);
            break;
        }
        case 'ammo': s.name = 'ammoMagazine'; s.fxAmmoOK = R.chance(0.6); break;
        case 'scanner': s.name = 'scanner'; s.fxOutput = R.pick([0, 2, 3, 4, -1]); break;
        case 'shading': s.name = 'ShadingField'; if (R.chance(0.85)) s.fxCanAct = R.chance(0.6); break;
        case 'cloak': s.name = 'CloakingDevice'; if (R.chance(0.85)) s.fxCanAct = R.chance(0.6); break;
        default: break;
    }
    return s;
}

/** Re-attach the methods a system / ship answers with (lost in a JSON round trip). */
function decorate(ship: Any): Any {
    const each = (s: Any) => {
        if (!s || typeof s !== 'object') return;
        if ('fxBoost' in s) s.isJumpBoost = function isJumpBoost() { note('sys.isJumpBoost', [this.id]); return this.fxBoost; };
        if ('fxMaint' in s) s.isMaintainingVortex = function isMaintainingVortex() { note('sys.isMaintainingVortex', [this.id]); return this.fxMaint; };
        if ('fxCanInc' in s) s.canIncreaseAnything = function canIncreaseAnything(sh: Any) { note('sys.canIncreaseAnything', [this.id, sh]); return this.fxCanInc; };
        if ('fxCanAct' in s) s.canActivate = function canActivate() { note('sys.canActivate', [this.id]); return this.fxCanAct; };
        if ('fxWasted' in s) s.checkForWastedShots = function checkForWastedShots() { note('sys.checkForWastedShots', [this.id]); return this.fxWasted; };
        if ('fxAmmoOK' in s) {
            s.doVerifyAmmoUsage = function doVerifyAmmoUsage(sh: Any) { note('sys.doVerifyAmmoUsage', [this.id, sh]); return this.fxAmmoOK; };
            s.doVerifyAmmoUsageFighter = function doVerifyAmmoUsageFighter(f: Any) { note('sys.doVerifyAmmoUsageFighter', [this.id, f]); return this.fxAmmoOK; };
        }
        if (Array.isArray(s.systems)) s.systems.forEach(each);
    };
    (ship.systems || []).forEach(each);
    return ship;
}

function makeShip(R: Rand, i: number, turn: number, sysIds: { n: number }): Any {
    const flight = R.chance(0.25);
    const mine = !flight && R.chance(0.12);
    const terrain = !flight && !mine && R.chance(0.07);
    const faction = R.pick(Object.keys(FACTIONS));
    const userid = terrain ? R.pick([-5, 1, 2]) : R.pick([1, 1, 1, 2, 2, 3]);
    const slot = userid === 3 ? 3 : (userid === 2 ? 2 : 1);
    const ship: Any = {
        id: 100 + i, name: `Unit ${i}`, shipClass: mine ? R.pick(['Captor Mine', 'Prox Mine']) : R.pick(['Hyperion', 'Primus', 'Frazi Flight', 'Nova']),
        phpclass: R.pick(FACTIONS[faction]!), faction, userid, slot, team: R.pick([slot, slot, 1]),
        shipSizeClass: terrain ? R.pick([5, 3]) : (flight ? -1 : R.pick([1, 2, 3, 4])),
        flight, imagePath: `img/ships/${i}.png`, spawned: R.pick([-1, -1, -1, 2])
    };
    if (mine) { ship.mine = true; if (R.chance(0.3)) ship.commandControl = true; }
    if (!flight && !mine && R.chance(0.25)) { ship.base = true; if (R.chance(0.3)) ship.nonRotating = true; }
    if (R.chance(0.3)) ship.canPreOrder = true;
    if (R.chance(0.3)) ship.mustPivot = true;
    if (R.chance(0.08)) ship.unavailable = true;
    if (flight && R.chance(0.7)) ship.deploysInHangar = true;
    if (R.chance(0.1)) ship.pendingDeployDock = R.pick<Any>([3, { host: 1 }]);
    if (R.chance(0.06)) ship.pendingLcvDeployDock = 4;
    if (R.chance(0.15)) ship.deploymove = { turn };
    if (R.chance(0.2)) ship.removed = true;
    ship.EW = Array.from({ length: R.pick([0, 0, 1, 2, 3]) }, () => ({ turn: R.pick([turn, turn, turn - 1, String(turn)]), type: R.pick(['DEW', 'OEW', 'CCEW', 'DEW']), amount: R.int(0, 3) }));
    ship.movement = [{ type: 'start', turn: 0, value: 0 }, { type: R.pick(['speedchange', 'deploy', 'move']), turn: R.pick([turn, turn - 1]), value: R.pick([0, 0, 1, 2]) }];
    if (R.chance(0.2)) ship.movement.push({ type: 'deploy', turn: R.pick([turn, turn + 1]), value: 0 });
    const fx: Any = {
        destroyed: R.chance(0.08), placed: R.pick([turn, turn, turn, turn - 1, turn + 1]), deployed: R.pick([turn, turn, turn - 1, turn - 1, turn + 1, 999]),
        arriving: R.chance(0.3), disabled: R.chance(0.08), hidden: R.chance(0.2), surplus: R.pick([0, 0, 0, 2, -1, 5]),
        vortex: R.chance(0.12), exit: R.chance(0.08), canMove: R.chance(0.35), jumpedOut: R.chance(0.12), extTurn: R.chance(0.2),
        pivoted: R.pick([{ left: false, right: false }, { left: false, right: false }, { left: true, right: false }, { left: false, right: true }]),
        hyach: R.chance(0.35), negThrust: R.chance(0.3), anticipated: R.chance(0.12), uncommitted: R.chance(0.5),
        powerless: R.chance(0.2), firing: R.chance(0.5), ewPool: R.chance(0.4),
        ewOK: R.pick<Any>([true, true, true, true, 1, '1', false, 0]), restrictedOK: R.pick<Any>([true, true, true, true, false]), lcvOK: R.pick<Any>([true, true, true, true, 'x', false]),
        hangarFits: R.chance(0.5), outside: R.chance(0.2), ini: R.int(1, 30), activeMover: R.pick<Any>([null, null, true, true, false]),
        ready: R.chance(0.5), deletable: R.chance(0.5)
    };
    ship.fx = fx;
    if (flight) {
        ship.systems = Array.from({ length: R.int(1, 4) }, () => {
            const f: Any = { id: sysIds.n++, name: 'fighter', systems: Array.from({ length: R.int(0, 3) }, () => makeSystem(R, sysIds.n++, turn, true)) };
            if (R.chance(0.15)) f.fxDestroyed = true;
            return f;
        });
    } else if (mine) {
        ship.systems = Array.from({ length: R.int(1, 3) }, () => ({ id: sysIds.n++, name: R.pick(['CaptorMine', 'ProximityMine', 'MineControllerDEW', 'structure']), mineSet: R.chance(0.5), fireOrders: [] }));
    } else {
        ship.systems = Array.from({ length: R.int(2, 8) }, () => makeSystem(R, sysIds.n++, turn, false));
        if (R.chance(0.6)) ship.systems.push({ id: sysIds.n++, name: 'scanner', displayName: 'Scanner', fireOrders: [], fxOutput: R.pick([0, 3, 4, 5]), fxDestroyed: R.chance(0.1) });
        if (R.chance(0.15)) ship.systems.push({ id: sysIds.n++, name: 'jumpEngine', displayName: 'Jump Engine', weapon: true, ballistic: true, fireOrders: [], power: [{ turn, type: 2 }], fxMaint: R.chance(0.5) });
        if (ship.canPreOrder && R.chance(0.7)) ship.systems.push({ id: sysIds.n++, name: R.pick(['ShadingField', 'CloakingDevice']), displayName: 'Field', fireOrders: [], fxCanAct: R.chance(0.7) });
    }
    return decorate(ship);
}

interface Spec {
    seed: number; reinf: boolean; sweep: boolean; missions: boolean; saved: boolean; officers: boolean; mines: boolean;
    auto: boolean; dock: boolean; fleets: boolean; clog: boolean; statics: boolean; media: 'none' | 'wide' | 'narrow'
}

function makeFixture(seed: number) {
    const R = createRandom(seed);
    const turn = R.pick([1, 1, 2, 3, 4]);
    const sysIds = { n: 1000 };
    const ships = Array.from({ length: R.int(4, 9) }, (_, i) => makeShip(R, i, turn, sysIds));
    const threeTeams = R.chance(0.3);
    const slots: Any = {
        1: { slot: 1, playerid: 1, team: 1, playername: 'Alice', surrendered: R.pick<Any>([null, null, null, turn + 1, turn]) },
        2: { slot: 2, playerid: 2, team: 2, playername: 'Bob', surrendered: R.pick<Any>([null, null, null, turn - 1]) }
    };
    if (threeTeams) slots[3] = { slot: 3, playerid: 3, team: 3, playername: 'Cid', surrendered: null };
    else slots[3] = { slot: 3, playerid: 3, team: R.pick([1, 2]), playername: 'Cid', surrendered: null };
    const ids = ships.map((s) => s.id);
    const statics: Any = { EA: { Hyperion: { b: 1 }, Omega: { b: 2 } }, Centauri: { Primus: { b: 3 } } };
    const gd: Any = {
        turn, gamephase: R.pick<Any>([-1, 1, 2, 3, 4, 5]), thisplayer: R.pick<Any>([1, 1, 1, 1, 2, -1, null]), gameid: 77,
        status: R.pick(['ACTIVE', 'ACTIVE', 'ACTIVE', 'FINISHED']), waiting: R.chance(0.1), replay: R.chance(0.1),
        slots, activeship: R.chance(0.5) ? ids.filter(() => R.chance(0.5)) : R.pick(ids), ships
    };
    return { gd, statics };
}
type Fixture = ReturnType<typeof makeFixture>;

// ---------- collaborators ----------
function makeGlobals(fx: Fixture, spec: Spec, env: Env, world: () => Any) {
    const A = createRandom(spec.seed * 7 + 3); // the answer stream
    const sub = (p: number) => world().ships.filter(() => A.chance(p));
    const list = (p: number) => (A.chance(p) ? sub(0.4) : []);
    const getByName = (ship: Any, name: string) => {
        for (const s of ship.systems || []) {
            if (s && s.name === name) return s;
            for (const x of (s && s.systems) || []) if (x && x.name === name) return x;
        }
        return null;
    };
    let built = 0;
    const answers: Record<string, unknown> = {
        'shipManager.isDestroyed()': (s: Any) => s.fx.destroyed,
        'shipManager.getTurnPlaced()': (s: Any) => s.fx.placed,
        'shipManager.getTurnDeployed()': (s: Any) => s.fx.deployed,
        'shipManager.isArrivingReinforcement()': (s: Any) => s.fx.arriving,
        'shipManager.isDisabled()': (s: Any) => s.fx.disabled,
        'shipManager.shouldBeHidden()': (s: Any) => s.fx.hidden,
        'shipManager.hasSpecialAbility()': (s: Any, a: Any) => a === 'HyachSpecialists' && s.fx.hyach,
        'shipManager.getIniativeOrder()': (s: Any) => s.fx.ini,
        'shipManager.systems.getSystemByName()': getByName,
        'shipManager.systems.isDestroyed()': (_s: Any, sys: Any) => !!sys.fxDestroyed,
        'shipManager.systems.getScannerList()': (s: Any) => (s.systems || []).filter((x: Any) => x && x.name === 'scanner'),
        'shipManager.systems.getOutput()': (_s: Any, sys: Any) => sys.fxOutput,
        'shipManager.systems.getUnusedSpecialists()': () => list(0.2),
        'shipManager.systems.getNegativeBFCP()': () => list(0.15),
        'shipManager.systems.checkShieldGenValue()': () => list(0.15),
        'shipManager.movement.getVortexHeldBy()': (s: Any) => (s.fx.vortex ? { vortex: s.id } : null),
        'shipManager.movement.getMaintainableExitHeldBy()': (s: Any) => (s.fx.exit ? { exit: s.id } : null),
        'shipManager.movement.canChangeSpeed()': (s: Any) => s.fx.canMove,
        'shipManager.movement.hasJumpedOut()': (s: Any) => s.fx.jumpedOut,
        'shipManager.movement.getExtendedTurnStart()': (s: Any) => (s.fx.extTurn ? { start: 1 } : null),
        'shipManager.movement.hasPivoted()': (s: Any) => s.fx.pivoted,
        'shipManager.movement.hasNegativeThrust()': (s: Any) => s.fx.negThrust,
        'shipManager.movement.getShipsNegativeThrust()': () => list(0.15),
        'shipManager.movement.hasAnticipated()': (s: Any) => s.fx.anticipated,
        'shipManager.movement.checkHasUncommitted()': (s: Any) => s.fx.uncommitted,
        'shipManager.movement.isMovementReady()': (s: Any) => s.fx.ready,
        'shipManager.movement.hasDeletableMovements()': (s: Any) => s.fx.deletable,
        'shipManager.power.getReactorPower()': (s: Any) => s.fx.surplus,
        'shipManager.power.getShipsNegativePower()': () => list(0.2),
        'shipManager.power.getShipsGraviticShield()': () => list(0.15),
        'shipManager.power.getCapacitorShipsNegativePower()': () => list(0.2),
        'shipManager.power.getPlasmaBatteryShipsNegativePower()': () => list(0.15),
        'shipManager.power.isPowerless()': (s: Any) => s.fx.powerless,
        'weaponManager.isLoaded()': (w: Any) => w.fxLoaded,
        'weaponManager.checkOutOfAmmo()': (_s: Any, w: Any) => w.fxNoAmmo,
        'weaponManager.shipHasFiringOrder()': (s: Any) => s.fx.firing,
        'ew.isFlightEwPool()': (s: Any) => s.fx.ewPool,
        'ew.convertUnusedToDEW()': (s: Any) => s.fx.ewOK,
        'ew.checkRestrictedEW()': (s: Any) => s.fx.restrictedOK,
        'ew.checkLCVSensors()': (s: Any) => s.fx.lcvOK,
        'officers.bfcpHeldBack()': (_s: Any, sys: Any) => sys.fxHeld,
        'ReinforcementEntry.strandedByCommit()': () => list(0.3),
        'ReinforcementEntry.isOffered()': () => A.chance(0.5),
        'ReinforcementEntry.buttonLabel()': () => A.pick(['Manage Reinforcements', 'Cancel <b>Entry</b>']),
        'ReinforcementEntry.isActive()': () => A.chance(0.5),
        'mineSweep.readyToCommit()': (cb: Any) => { if (A.chance(0.7)) return true; env.sweep = cb; return false; },
        'fighterMissions.outsideZone()': (ships: Any[]) => ships.filter((s: Any) => s.fx.outside),
        'savedOrders.isSavePhase()': (p: Any) => [-1, 1, 2, 3, 5].indexOf(Number(p)) >= 0 && p !== '',
        'savedOrders.keepsButtonWithoutTick()': () => A.chance(0.3),
        'VorlonLightningCombination.getCommitWarning()': () => A.pick(['', '', '', 'LIGHTNING: not enough Lightning Cannons<br>']),
        'DeploymentDock.eligibleHangarsForFlight()': (c: Any) => (c.fx.hangarFits ? [{ c: c.id }] : []),
        'SimultaneousMovementRule.isActiveMovementShip()': (s: Any) => s.fx.activeMover,
        'AssetManager.getSmartImagePath()': (p: Any) => `smart/${p}`,
        'playerManager.getSlotById()': (id: Any) => (world().slots || {})[id] || { surrendered: null },
        'MineDeployment.isActive()': () => A.chance(0.5),
        'AutoDeploy.isOffered()': () => A.chance(0.4),
        'new Ship': (json: Any) => { const s = decorate(JSON.parse(JSON.stringify(json))); s.built = ++built; return s; }
    };
    const make = createRecorder(env.log, answers);
    const confirm = {
        confirm: function confirm(text: Any, ok: Any, cancel: Any) { note('confirm.confirm', [text, ok, cancel]); env.pending = { ok, cancel }; },
        error: function error(text: Any, cb: Any) { note('confirm.error', [text, cb]); },
        warning: function warning(text: Any, cb: Any) { note('confirm.warning', [text, cb]); },
        confirmOrSurrender: function confirmOrSurrender(text: Any, ok: Any, surrender: Any) { note('confirm.confirmOrSurrender', [text, ok, surrender]); env.pending = { ok, surrender }; }
    };
    const globals: Record<string, unknown> = {
        confirm,
        shipManager: make('shipManager'), weaponManager: make('weaponManager'), ew: make('ew'), ajaxInterface: make('ajaxInterface'),
        webglScene: make('webglScene'), UI: make('UI'), VorlonLightningCombination: make('VorlonLightningCombination'),
        SimultaneousMovementRule: make('SimultaneousMovementRule'), AssetManager: make('AssetManager'), playerManager: make('playerManager'),
        fleetListManager: make('fleetListManager'), Ship: make('Ship')
    };
    const opt = (on: boolean, name: string) => { if (on) globals[name] = make(name); };
    opt(spec.reinf, 'ReinforcementEntry'); opt(spec.sweep, 'mineSweep'); opt(spec.missions, 'fighterMissions'); opt(spec.saved, 'savedOrders');
    opt(spec.officers, 'officers'); opt(spec.mines, 'MineDeployment'); opt(spec.auto, 'AutoDeploy'); opt(spec.dock, 'DeploymentDock');
    opt(spec.fleets, 'savedFleets'); opt(spec.clog, 'combatLog');
    if (spec.statics) globals.staticShips = fx.statics;
    if (spec.media !== 'none') {
        const matches = spec.media === 'narrow';
        globals.matchMedia = function matchMedia(q: Any) { note('matchMedia', [q]); return { matches }; };
    }
    return globals;
}

// ---------- server payloads ----------
function genPayload(R: Rand, g: Any): Any {
    const ships = (g.ships || []).map((s: Any) => JSON.parse(JSON.stringify(s)));
    const kind = R.pick(['same', 'same', 'same', 'identity', 'missing', 'missing', 'missing', 'fewer', 'reordered', 'noships', 'noid', 'null']);
    if (kind === 'null') return R.pick([null, undefined]);
    if (kind === 'identity' && ships.length) { const s = R.pick(ships) as Any; if (R.chance(0.5)) s.phpclass = 'Disguised'; else s.faction = 'Narn'; }
    if (kind === 'missing') {
        const n = R.int(1, 3);
        for (let k = 0; k < n; k++) {
            const base = JSON.parse(JSON.stringify(R.pick(g.ships.length ? g.ships : [{ id: 1, fx: {} }])));
            base.id = 200 + R.int(0, 20); base.name = `Arrival ${base.id}`;
            const f = R.pick(['Narn', 'Minbari', 'EA', 'Centauri', '']);
            base.faction = f; base.phpclass = R.pick(['GQuan', 'Sharlin', 'Nova', 'Hyperion', 'Primus', '']);
            ships.push(base);
        }
        if (R.chance(0.2)) ships.push(null);
    }
    if (kind === 'fewer') ships.splice(R.int(0, Math.max(0, ships.length - 1)), R.int(1, 3));
    if (kind === 'reordered') ships.reverse();
    const ids = ships.filter((s: Any) => s).map((s: Any) => s.id);
    const p: Any = {
        id: kind === 'noid' ? R.pick<Any>([0, undefined, '']) : 77, turn: R.pick([g.turn, g.turn, g.turn + 1]), phase: R.pick<Any>([-1, 1, 2, 3, 4, 5, '-1', '3']),
        activeship: R.chance(0.5) ? ids.filter(() => R.chance(0.5)) : R.pick<Any>(ids.length ? ids : [-1]),
        slots: JSON.parse(JSON.stringify(g.slots || {})), rules: R.pick<Any>([{}, { terrainDrift: 1 }]), name: 'Game <b>X</b>', description: 'desc',
        forPlayer: R.pick<Any>([1, 1, 2, -1]), waiting: R.chance(0.3), status: R.pick(['ACTIVE', 'ACTIVE', 'ACTIVE', 'SURRENDERED', 'FINISHED']),
        gamespace: '30x20', blockedHexes: [{ q: 1, r: 2 }], isStealthPresent: R.chance(0.3), areMinesPresent: R.chance(0.3)
    };
    if (R.chance(0.6)) p.last_update = R.pick<Any>([12345, 0, '999']);
    for (const k of ['cpdAdaptation', 'edfHexes', 'edfNetHexes', 'abductions']) if (R.chance(0.3)) p[k] = R.pick<Any>([{ 1: { x: 2 } }, 0, []]);
    if (kind !== 'noships') p.ships = ships;
    return p;
}

const BLUEPRINT_REPLIES: Any[] = [
    { done: 'wanted' }, { done: 'wanted' }, { done: 'partial' }, { done: { error: 'no such faction' } }, { done: null }, { done: 'overwrite' }, { fail: 'timeout' }
];

// ---------- the run ----------
const PHASES: Any[] = [-1, -1, 1, 1, 2, 2, 3, 3, 4, 5, 5, '2', 0];

const flush = async () => { for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0)); };

async function runSteps(S: Any, G: Any, spec: Spec, env: Env) {
    const R = createRandom(spec.seed * 13 + 5);
    const fields = () => toPlain(Object.fromEntries(Object.keys(S).filter((k) => typeof S[k] !== 'function').map((k) => [k, S[k]])));
    const snap = () => [fields(), document.body.className, document.body.innerHTML, toPlain(G.staticShips), toPlain($('#backDiv').data()), env.requests.length, !!env.pending, !!env.sweep];
    const record = (what: unknown, out: unknown) => env.log.push(['step', what, out, snap()]);
    const fix = (o: Any) => ('threw' in o ? { threw: norm(o.threw) } : o);
    const call = (name: string, args: unknown[] = []) => record([name, summarise(args)], fix(outcome(() => S[name](...args))));
    const click = (sel: string, i = 0) => record(['click', sel, i], fix(outcome(() => { const els = $(sel); const el = els.get(Math.min(i, els.length - 1)); if (el) el.click(); return !!el; })));
    const ready = () => { S.gamephase = R.pick(PHASES); S.waiting = false; S.status = 'ACTIVE'; };
    const answer = (how?: string) => {
        const p = env.pending;
        env.pending = null;
        const h = how || R.pick(['ok', 'ok', 'ok', 'cancel', 'surrender', 'ignore']);
        record(['answer', h, !!p], fix(outcome(() => {
            if (!p) return 'none';
            if (h === 'ok') return p.ok();
            if (h === 'cancel') return p.cancel ? p.cancel() : 'no cancel';
            if (h === 'surrender') return p.surrender ? p.surrender() : 'no surrender';
            return 'ignored';
        })));
    };
    const respond = () => {
        const req = env.requests.shift();
        const reply = R.pick(BLUEPRINT_REPLIES);
        const faction = JSON.parse(req.body).faction;
        let data: Any = reply.done;
        if (data === 'wanted') data = { [faction]: { GQuan: { b: 9 }, Sharlin: { b: 10 }, Nova: { b: 11 }, Primus: { b: 12 }, Hyperion: { b: 13 }, '': { b: 0 } } };
        else if (data === 'partial') data = { [faction]: { Frazi: { b: 14 } }, Other: 'x', Third: { Z: { b: 15 } } };
        else if (data === 'overwrite') data = { EA: { Hyperion: { b: 'new' } }, [faction]: { Nova: { b: 16 } } };
        record(['respond', faction, reply], fix(outcome(() => {
            if ('done' in reply) { if (req.done) req.done(data); }
            if (req.always) req.always();
        })));
    };
    const set = () => {
        const k = R.pick(['gamephase', 'gamephase', 'gamephase', 'turn', 'status', 'waiting', 'replay', 'thisplayer', 'identity', 'fetch', 'activeship', 'ship', 'ally', 'dock', 'mine']);
        if (k === 'gamephase') S.gamephase = R.pick(PHASES);
        else if (k === 'turn') S.turn = R.pick([1, 1, 2, 3, S.turn]);
        else if (k === 'status') S.status = R.pick(['ACTIVE', 'ACTIVE', 'FINISHED', 'SURRENDERED']);
        else if (k === 'waiting') S.waiting = R.chance(0.3) ? R.pick<Any>([true, 1]) : false;
        else if (k === 'replay') S.replay = R.chance(0.3);
        else if (k === 'thisplayer') S.thisplayer = R.pick<Any>([1, 1, 2, -1, null, '1']);
        else if (k === 'ally') { const s = R.pick(S.ships) as Any; if (s && s.fx) { s.team = R.pick([1, 2]); s.fx.activeMover = true; } }
        else if (k === 'dock') {
            const f = R.pick(S.ships.filter((s: Any) => s && s.flight && s.fx)) as Any;
            const c = R.pick(S.ships.filter((s: Any) => s && !s.flight && s.fx)) as Any;
            if (f) { f.deploysInHangar = true; delete f.pendingDeployDock; f.userid = 1; f.fx.placed = S.turn; f.fx.deployed = S.turn; }
            if (c) { c.userid = 1; c.fx.placed = S.turn; c.fx.deployed = S.turn; c.fx.hangarFits = true; }
        } else if (k === 'mine') { const s = R.pick(S.ships) as Any; if (s && s.fx) { s.mine = true; s.userid = 1; s.spawned = -1; s.fx.destroyed = false; s.fx.deployed = 1; s.fx.placed = S.turn; } }
        else if (k === 'identity') S.identityReloadPending = false;
        else if (k === 'fetch') { S.blueprintFetchPending = false; if (R.chance(0.5)) S.blueprintFetchAttempted = {}; }
        else if (k === 'activeship') { const ids = S.ships.map((s: Any) => s.id); S.activeship = R.chance(0.5) ? ids.filter(() => R.chance(0.5)) : R.pick(ids.length ? ids : [1]); }
        else {
            const s = R.pick(S.ships) as Any;
            if (s && s.fx) {
                const f = R.pick(['destroyed', 'deployed', 'placed', 'canMove', 'activeMover', 'surplus', 'ewOK', 'arriving', 'hidden', 'ready', 'deletable', 'negThrust']);
                const v: Any = { destroyed: R.chance(0.2), deployed: R.pick([S.turn, S.turn + 1, 1]), placed: R.pick([S.turn, S.turn - 1]), canMove: R.chance(0.5), activeMover: R.pick([null, true, false]),
                    surplus: R.pick([0, 3]), ewOK: R.pick([true, false]), arriving: R.chance(0.5), hidden: R.chance(0.5), ready: R.chance(0.5), deletable: R.chance(0.5), negThrust: R.chance(0.5) };
                s.fx[f] = v[f];
            }
        }
        record(['set', k], null);
    };

    // Phase 3 with nothing to say but the hangar: no ready guns, no split shots, one fresh carrier.
    const quietGuns = () => {
        for (const s of S.ships) for (const x of (s && s.systems) || []) for (const w of (x && x.systems ? x.systems : [x])) if (w) { w.fxLoaded = false; delete w.canSplitShots; }
        const c = R.pick(S.ships.filter((s: Any) => s && !s.flight && Array.isArray(s.systems))) as Any;
        if (c) { c.userid = 1; c.mine = false; c.shipSizeClass = 3; c.fx.destroyed = false; c.fx.deployed = 1; c.systems.push({ id: 9000 + c.id, name: 'hangar', displayName: 'Hangar', fireOrders: [], hangarUsage: [{ phpclass: 'Thunderbolt', hangarType: 'fighters' }], output: 2, launchedThisTurn: 0, landedThisTurn: 0 }); }
        env.log.push(['quietGuns', c ? c.id : null]);
    };
    const commit = () => record(['onCommitClicked'], fix(outcome(() => S.onCommitClicked({ type: 'click' }))));
    for (let round = 0; round < 90; round++) {
        const roll = R.next();
        if (roll < 0.2) { if (R.chance(0.6)) ready(); else if (R.chance(0.2)) S.waiting = R.pick<Any>([1, 'true', 0]); commit(); }
        else if (roll < 0.32) answer();
        else if (roll < 0.36) {
            const cb = env.sweep; env.sweep = null;
            record(['sweep done', !!cb], fix(outcome(() => (cb ? cb() : null))));
        } else if (roll < 0.44) { if (R.chance(0.6)) ready(); call('doCommit'); }
        else if (roll < 0.52) set();
        else if (roll < 0.6) call('drawIniGUI');
        else if (roll < 0.66) { const sel = R.pick(['#iniTable tr', '#iniTable tr', '#backDiv', '#iniGuiActions button', '#iniGuiActions button', '#mineDeployBtn', '#mineDeployBtn', '#autoDeployBtn', '#reinforcementEntryBtn']); if (sel === '#mineDeployBtn' && R.chance(0.6)) { const s = R.pick(S.ships) as Any; if (s && s.fx) { s.mine = true; s.userid = 1; s.spawned = -1; s.fx.destroyed = false; s.fx.deployed = 1; } S.thisplayer = 1; } if (R.chance(0.5)) { if (R.chance(0.5)) { S.gamephase = -1; S.turn = R.pick([1, 1, S.turn]); } call('drawIniGUI'); } click(sel, R.int(0, 3)); }
        else if (roll < 0.74) { if (R.chance(0.6)) S.identityReloadPending = false; call('parseServerData', [genPayload(R, S)]); }
        else if (roll < 0.78) { if (env.requests.length) respond(); else call('ensureBlueprintsFor', [genPayload(R, S)]); }
        else if (roll < 0.9) {
            const which = R.pick(['onSurrenderClicked', 'doSurrender', 'autoCommitOnMovement', 'onCancelClicked', 'sliderToggle', 'showCommitButton', 'hideCommitButton',
                'checkGameStatus', 'goToWaiting', 'hasShipIdentityChanged', 'mergeStaticShips', 'setShipsFromJson']);
            const args: Record<string, () => unknown[]> = {
                onCancelClicked: () => [{}],
                autoCommitOnMovement: () => [R.pick(S.ships)],
                hasShipIdentityChanged: () => [R.pick<Any>([genPayload(R, S)?.ships, undefined, null])],
                mergeStaticShips: () => [R.pick<Any>([null, 'x', { error: 'e' }, { EA: { Hyperion: { b: 'x' }, Nova: { b: 1 } } }, { Minbari: { Sharlin: { b: 2 } }, Bad: null, Str: 'y' }])],
                setShipsFromJson: () => [R.pick<Any>([undefined, (genPayload(R, S) || {}).ships])]
            };
            call(which, args[which] ? args[which]!() : []);
        } else {
            // Single helpers the commit checks lean on.
            const which = R.pick(['shipHasUnlaunchedFighters', 'getInactivePreOrderSystems', 'shipNameSpan']);
            const ship = R.pick(S.ships);
            call(which, which === 'shipNameSpan' ? [R.pick<Any>([ship, 'Plain name', null]), R.pick<Any>([undefined, null, '- x'])] : [ship]);
        }
    }
    while (env.requests.length) respond();
    // Every phase once more, ready to commit, with both answers.
    for (const p of [-1, 1, 2, 5, 3, 4, 0]) {
        for (const how of ['ok', 'cancel']) {
            S.gamephase = p; S.waiting = false; S.status = 'ACTIVE'; S.thisplayer = 1; if (p === -1 && how === 'ok') S.turn = 1;
            if (p === 2 && how === 'ok') S.activeship = S.ships.map((s: Any) => s.id);
            if (p === 3 && how === 'cancel') quietGuns();
            if (env.sweep) { const cb = env.sweep; env.sweep = null; record(['sweep done', true], fix(outcome(() => cb()))); }
            commit();
            answer(how);
            if (p === 4 && how === 'cancel') answer('surrender');
        }
        call('drawIniGUI');
        call('showCommitButton');
    }
}

interface Result { log: unknown[]; shape: unknown }
const newEnv = (): Env => ({ log: [], requests: [], pending: null, sweep: null });

const DOM = '<div id="phaseheader"></div><div class="committurn" style="display:none">Commit</div><div class="saveturn" style="display:none">Save</div>'
    + '<div id="iniGui"></div><div id="backDiv"></div><button id="mineDeployBtn">stale</button>';

function makeAjax(env: Env) {
    return (opts: Any) => {
        const req: Any = { body: opts.data, done: null, always: null };
        env.log.push(['ajax', summarise(opts)]);
        env.requests.push(req);
        const xhr: Any = {
            done(cb: Any) { req.done = cb; return xhr; },
            always(cb: Any) { req.always = cb; return xhr; }
        };
        return xhr;
    };
}


const GLOBAL_KEYS = ['gamedata', 'confirm', 'shipManager', 'weaponManager', 'ew', 'ajaxInterface', 'webglScene', 'UI', 'VorlonLightningCombination',
    'SimultaneousMovementRule', 'AssetManager', 'playerManager', 'fleetListManager', 'Ship', 'ReinforcementEntry', 'mineSweep', 'fighterMissions',
    'savedOrders', 'officers', 'MineDeployment', 'AutoDeploy', 'DeploymentDock', 'savedFleets', 'combatLog', 'staticShips', 'matchMedia'];

async function runTs(spec: Spec): Promise<Result> {
    const fx = makeFixture(spec.seed);
    const env = newEnv();
    active = env;
    document.body.innerHTML = DOM;
    document.body.className = '';
    const w = window as Any;
    const saved: Record<string, unknown> = {};
    const had: Record<string, boolean> = {};
    for (const k of GLOBAL_KEYS) { had[k] = k in w; saved[k] = w[k]; w[k] = undefined; delete w[k]; }
    const savedAjax = $.ajax;
    try {
        Object.assign(w, makeGlobals(fx, spec, env, () => w.gamedata));
        w.gamedata = createGamedata();
        Object.assign(w.gamedata, fx.gd);
        $.ajax = makeAjax(env);
        const shape = { keys: forInKeys(w.gamedata) };
        await runSteps(w.gamedata, w, spec, env);
        return { log: env.log, shape };
    } finally {
        $.ajax = savedAjax;
        $('#backDiv').removeData();
        for (const k of GLOBAL_KEYS) { if (had[k]) w[k] = saved[k]; else delete w[k]; }
    }
}

const SPECS: Spec[] = Array.from({ length: 60 }, (_, i) => ({
    seed: 23 + i * 41, reinf: i % 4 !== 3, sweep: i % 3 !== 2, missions: i % 5 !== 4, saved: i % 6 !== 5, officers: i % 4 !== 1, mines: i % 3 !== 1,
    auto: i % 2 === 0, dock: i % 5 !== 2, fleets: i % 3 !== 0, clog: i % 4 !== 2, statics: i % 7 !== 6, media: (['none', 'wide', 'narrow'] as const)[i % 3]!
}));

describe('client/gamedata.js: commit checks, the initiative panel and server data', () => {
    it('publishes the same members, in the same order', async () => {
        const ts = await runTs(SPECS[0]!);
        await expectRecorded(ts.shape, 'gamedata.commit.shape');
    });

    it('every seed: results, call logs, requests, DOM and state', async () => {
        // A seed's result is too big to write out: each seed is recorded as its log length and a digest.
        const lines: unknown[] = [];
        let first: Any = null;
        for (const spec of SPECS) {
            const ts = await runTs(spec);
            if (spec === SPECS[0]) first = ts;
            lines.push({ seed: spec.seed, log: ts.log.length, sha256: sha256Of({ log: ts.log }) });
        }
        await expectRecorded(lines, 'gamedata.commit.seeds');
        // Seed 1 written out (its log as far as ~100 KB, the rest as a digest), so a change shows as a readable diff.
        await expectRecordedForAll('gamedata.commit.firstSeed', first.log, (e) => e, 60);
    }, 600000);

    it('guards: every warning and refusal reached, commits sent, both answers, payloads applied and deferred', async () => {
        const all: Any[] = [];
        for (const spec of SPECS) all.push(...(await runTs(spec)).log);
        const counts: Record<string, number> = {};
        const soft = (name: string, n: number, min: number) => { counts[name] = n; expect.soft(n, name).toBeGreaterThanOrEqual(min); };
        const texts = (kind: string) => all.filter((e) => e[0] === kind).map((e) => String(e[1][0]));
        const confirms = texts('confirm.confirm').concat(texts('confirm.confirmOrSurrender'));
        const errors = texts('confirm.error');
        const WARN = ['Please setup the rotation', 'You have not set ranges', 'You have not activated the', 'could not be brought out of hyperspace', 'SELF DESTRUCT',
            'JUMP TO HYPERSPACE', 'JUMP POINTS held', 'REINFORCEMENTS are not riding', 'not assigned any EW', 'ballistic launch', 'AA points', 'BFCP points',
            'unassigned Power reserves', 'LEAVE THE BATTLE', 'EXTENDED TURN', 'can still move', 'pre-fire orders for', 'unused shots', 'any fire orders',
            'not launched fighters', 'LIGHTNING', 'COMMIT YOUR TURN', 'COMMIT YOUR FIRE ORDERS', 'COMMIT YOUR PRE-FIRE', 'COMMIT YOUR MOVEMENT', 'COMMIT YOUR INITIAL', 'commit your orders', 'clickable'];
        expect(confirms.filter((t) => t.includes('FIRING ORDERS'))).toEqual([]); // ts-client-fixes 16: both phase 3 confirms say FIRE ORDERS
        for (const w of WARN) soft(`confirm: ${w}`, confirms.filter((t) => t.includes(w)).length + (w.startsWith('Please') ? errors.filter((t) => t.includes(w)).length : 0), 3);
        soft('fire: hangar warning alone', confirms.filter((t) => t.includes('not launched fighters') && !t.includes('any fire orders') && !t.includes('unused shots') && !t.includes('LIGHTNING')).length, 3);
        const ERR = ['not selected Specialists', 'must be deployed inside a Hangar', 'insufficient power', 'insufficient Engine Thrust', 'too many active shields', 'Bonus Fire Control',
            'too much or too little power', 'too many EW points set', 'LCVs', 'launch more ordnance', 'derelict', 'must pivot', 'insufficient engine thrust', 'fire more ordnance',
            'insufficient plasma battery', 'turn whose thrust'];
        for (const w of ERR) soft(`error: ${w}`, errors.filter((t) => t.includes(w)).length, 3);
        const calls = (path: string) => all.filter((e) => e[0] === 'call' && e[1] === path).length;
        soft('submitGamedata', calls('ajaxInterface.submitGamedata'), 150);
        soft('stopPolling', calls('ajaxInterface.stopPolling'), 10);
        soft('startPollingGamedata', calls('ajaxInterface.startPollingGamedata'), 10);
        soft('showNotice', calls('savedOrders.showNotice'), 5);
        soft('UI show', calls('UI.shipMovement.show'), 20);
        soft('ScrollToShip', all.filter((e) => e[0] === 'call' && e[1] === 'webglScene.customEvent').length, 10);
        soft('MineDeployment.toggle', calls('MineDeployment.toggle'), 3);
        soft('AutoDeploy.onButtonClicked', calls('AutoDeploy.onButtonClicked'), 3);
        soft('AutoDeploy.close', calls('AutoDeploy.close'), 10);
        soft('Reinforcement click', calls('ReinforcementEntry.onButtonClicked'), 3);
        soft('new Ship', all.filter((e) => e[0] === 'new' && e[1] === 'Ship').length, 200);
        soft('blueprint requests', all.filter((e) => e[0] === 'ajax').length, 20);
        const steps = all.filter((e) => e[0] === 'step');
        const answers = steps.filter((e) => e[1][0] === 'answer' && e[1][2]);
        for (const h of ['ok', 'cancel', 'surrender', 'ignore']) soft(`answer ${h}`, answers.filter((e) => e[1][1] === h).length, 10);
        soft('sweep re-entries', steps.filter((e) => e[1][0] === 'sweep done' && e[1][1]).length, 10);
        soft('commit refusals (false)', steps.filter((e) => e[2] && e[2].ok === false).length, 50);
        const html = (e: Any) => e[3][2] as string;
        const draws = steps.filter((e) => e[1][0] === 'drawIniGUI');
        soft('ini rows', draws.filter((e) => html(e).includes('iniTr')).length, 100);
        for (const c of ['iniMyShip', 'iniAllyShip', 'iniEnemyShip', 'iniActiveMoved', 'iniActive"', 'iniActiveAlly', 'iniActiveEnemy', 'color: rgb', 'mineDeployBtn', 'autoDeployBtn', 'reinforcementEntryBtn', 'closed', 'flight']) {
            soft(`ini ${c}`, draws.filter((e) => html(e).includes(c)).length, 5);
        }
        const parses = steps.filter((e) => e[1][0] === 'parseServerData');
        soft('payloads applied', parses.filter((e) => all.length && JSON.stringify(e[3][0]).includes('Game <b>X</b>')).length, 50);
        soft('identity reloads', steps.filter((e) => e[3][0].identityReloadPending === true).length, 10);
        const throws = steps.filter((e) => e[2] && 'threw' in e[2]);
        soft('throws (any)', throws.length, 1);
        expect.soft(throws.length / steps.length, 'throw rate').toBeLessThan(0.1);
        console.log(JSON.stringify(counts), JSON.stringify([...new Set(throws.map((e) => `${e[1][0]}: ${e[2].threw}`))]));
    });
});
