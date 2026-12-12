/**
 * The hangar / dock helper globals of client/UI/shipTooltipFireMenu (TS) - the six the IIFE publishes while it
 * loads (hangarBoxesPerCraftFromUnitSize / ForEntry, flightRegeneratesWhileDocked, flightFullRosterCount,
 * hangarBoxesForQueuedCraft, hangarUsedBoxesOnBay) and the 29 defined after it (findEligibleCarriersForDock,
 * findEligibleFlightsForDocking, the LCV-rail helpers, the Docking Bay helpers, ...).
 *
 * Against recorded runs (data/recorded/shipTooltipFireMenu.hangar.*.json, recorded while still compared with the legacy
 * .js, so they hold what legacy did). createShipTooltipMenu(),
 * createShipTooltipFireMenu(..., window) and publishShipTooltipFireMenuGlobals(window) onto the test's real window (the
 * TS bodies read their collaborators as window.X), with every global saved and restored around the run.
 *
 * Collaborators answer from the seeded fixture, logging every call: gamedata (ships,
 * getShip, isMyorMyTeamShip, turn), shipManager (isDestroyed, movement.getLastCommitedMove / isRolling / isPivoting -
 * absent in some seeds - / isHalfPhased / getRemainingEngineThrust, systems.isDestroyed, criticals.isCutOffFighter),
 * officers (redlineThrustBonus, mayRedlineLand; absent in some seeds) and the REAL ported HangarShared, wrapped to log.
 * The fixture: carriers with hangars / catapults / fighter rails / shadow hangars / Docking Bays / LCV docking collars
 * (seeded capacities, damage, usage entries with occupancy, queued dock / launch / ship orders), fighter flights (unit
 * sizes, categories, custom names, regeneration, destroyed and cut-off craft), LCVs, bay ships and enemies, spread over
 * a few hexes, headings and speeds.
 *
 * Every helper is called with seeded and edge arguments (null / undefined / missing fields), then the two clear*
 * helpers mutate the fixture and the queries run again. Recorded after every call: the result (or thrown error), the
 * call log; at the end, the whole fixture.
 */
import { describe, expect, it } from 'vitest';
import { createShipTooltipMenu } from '../../source/public/client-ts/UI/shipTooltipMenu';
import { createShipTooltipFireMenu, publishShipTooltipFireMenuGlobals } from '../../source/public/client-ts/UI/shipTooltipFireMenu';
import { createHangarShared } from '../../source/public/client-ts/hangarShared';
import { expectRecorded, expectRecordedForAll } from './support/recorded';
import { outcome, toPlain } from './support/plain';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

interface Env { log: unknown[] }
let active: Env = { log: [] };
const note = (name: string, args: unknown[]) => { active.log.push([name, summarise(args)]); };
const fn = (name: string, impl: (...a: Any[]) => unknown) =>
    ({ [name]: function (...args: Any[]) { note(name, args); return impl(...args); } })[name]!;

const IIFE_KEYS = ['hangarBoxesPerCraftFromUnitSize', 'hangarBoxesPerCraftForEntry', 'flightRegeneratesWhileDocked', 'flightFullRosterCount',
    'hangarBoxesForQueuedCraft', 'hangarUsedBoxesOnBay'];
const AFTER_KEYS = ['findEligibleCarriersForDock', 'findEligibleFlightsForDocking', 'isLCVRailSystem', 'lcvRailFree', 'lcvRailLaunchable',
    'hasLaunchableLCVRail', 'hasLaunchableFighterHangar', 'lcvRemainingThrust', 'findEligibleLCVRailsForDock', 'findEligibleLCVsForRecover',
    'lcvQueuedDockRail', 'clearQueuedLcvDock', 'lcvRailLabel', 'isDockingBaySystem', 'bayShipBoxes', 'bayOrderBoxes', 'bayOrderClass',
    'bayShipOrderFor', 'bayShipClassThisTurn', 'bayShipRateLeft', 'bayFreeBoxesForShips', 'bayCanTakeShipNow', 'isShipDockableInSomeBay',
    'findEligibleBaysForShipDock', 'findEligibleBayShipsForRecover', 'bayQueuedDock', 'clearQueuedBayShipDock', 'bayLaunchableShips',
    'hasLaunchableBayShip'];
const MY_KEYS = [...IIFE_KEYS, ...AFTER_KEYS];

interface Spec { seed: number; roomy: boolean; officers: boolean; pivoting: boolean }

const HEXES = [{ q: 0, r: 0 }, { q: 0, r: 0 }, { q: 0, r: 0 }, { q: 1, r: 0 }, { q: 0, r: 1 }];

function makeFixture(seed: number, roomy: boolean) {
    const R = createRandom(seed);
    let sysId = 100;
    const move = (stationary = false): Any => {
        if (R.chance(0.04)) return null;
        if (R.chance(0.03)) return { heading: 0, facing: 0, speed: 0 };
        // Most units share one hex and heading, so the same-hex / same-heading gates pass often.
        if (R.chance(0.55)) return { position: { q: 0, r: 0 }, heading: R.pick<Any>([0, 0, 0, '0']), facing: R.pick([0, 0, 3]), speed: stationary ? R.pick<Any>([0, 0, 0, 2]) : R.pick<Any>([0, 0, 2, 4, 6]) };
        const h = R.pick([0, 0, 0, 0, 1, 3, 5]);
        return {
            position: { ...R.pick(HEXES) }, heading: R.chance(0.1) ? String(h) : h, facing: R.chance(0.6) ? h : R.pick([0, 3, 2]),
            speed: stationary && R.chance(0.7) ? R.pick<Any>([0, 0, '0']) : R.pick<Any>([0, 2, 4, 4, 5, 6, '4', 10])
        };
    };
    const common = (s: Any, stationary = false) => {
        s.fxMove = move(stationary);
        s.fxDestroyed = R.chance(0.06);
        s.fxRolling = R.chance(0.06);
        s.fxPivot = R.chance(0.08) ? R.pick(['left', 'right']) : 'no';
        s.fxHalfPhased = R.chance(0.15);
        s.fxThrust = R.pick<Any>([0, 1, 2, 3, '2', undefined, 'x', -1, 5, 1, 2, 2]);
        s.fxRedline = R.pick([0, 0, 1, 3]);
        s.fxRedlineLand = R.chance(0.3);
        s.team = R.chance(0.85) ? 1 : 2;
        return s;
    };
    const flightIds: number[] = [];
    const bayClasses = ['Scribe', 'Pathfinder', 'Guideship'];

    const flights: Any[] = [];
    const nF = R.int(3, 6);
    for (let i = 0; i < nF; i++) {
        const size = R.pick([1, 2, 3, 4, 6, 9]);
        const f: Any = common({
            id: 10 + i, name: 'Flight ' + i, flight: true, phpclass: R.pick(['Thunderbolt', 'Starfury', 'Warrior', 'ShadowMediumFighterFlight']),
            unitSize: R.pick<Any>([undefined, 1, 1, 1, 0.5, 2, '0.5', 3]), jinkinglimit: R.pick<Any>([6, 8, 10, 99, undefined, '10']),
            freethrust: R.pick<Any>([0, 2, 4, 6, '3', undefined]), flightSize: size,
            systems: Array.from({ length: size + R.pick([0, 0, 1]) }, () => R.chance(0.04) ? null
                : ({ id: sysId++, name: 'fighter', fighter: R.chance(0.92), fxDestroyed: R.chance(0.15), fxCutOff: R.chance(0.08) }))
        });
        if (R.chance(0.25)) f.hangarRequired = R.pick(['Hunter-Killers', 'shuttles', 'fighters', 'superheavy', 'Normal']);
        if (R.chance(0.3)) f.customFtrName = R.pick(['Ace', 'Raptor']);
        if (R.chance(0.3)) f.dockRegeneration = R.pick<Any>([0, 3, '4', -1]);
        if (R.chance(0.04)) f.systems = null;
        flightIds.push(f.id);
        flights.push(f);
    }
    const lcvs: Any[] = Array.from({ length: R.int(1, 3) }, (_, i) => common({
        id: 30 + i, name: 'LCV ' + i, flight: R.chance(0.05), hangarRequired: R.pick(['LCVs', 'lcvs', 'LCVs', 'Shuttles', undefined]),
        phpclass: 'Lcv', unitSize: 1, systems: []
    }));
    const bayShips: Any[] = Array.from({ length: R.int(2, 5) }, (_, i) => common({
        id: 40 + i, name: 'Bay ship ' + i, phpclass: R.pick([...bayClasses, 'Scribe', 'Other']), unitSize: R.pick<Any>([0.5, 0.25, '0.5', 0.34, 1, undefined]),
        mine: R.chance(0.05), flight: R.chance(0.04), systems: R.chance(0.7) ? [] : undefined
    }));
    const shipIds = [...lcvs, ...bayShips].map((s) => s.id);
    const anyId = () => R.pick<Any>([...flightIds, ...shipIds, 99, String(R.pick(shipIds))]);

    const refresh = (s: Any) => { if (R.chance(0.3)) s.refreshHangarTooltip = fn('refreshHangarTooltip', () => undefined); };
    const makeSystem = (kind: string): Any => {
        if (kind === 'null') return null;
        if (kind === 'laser') return { id: sysId++, name: 'laser', location: R.pick([0, 1]) };
        const base: Any = {
            id: R.chance(0.04) ? String(sysId++) : sysId++, location: R.pick<Any>([0, 1, 1, 2, 3, 31, 32, 4, 41, 42, 5, '1']),
            output: R.pick<Any>([0, 1, 2, 3, 6, 6, 12, '3', undefined]), launchedThisTurn: R.pick<Any>([0, 0, 0, 1, undefined, '1']),
            landedThisTurn: R.pick<Any>([0, 0, 0, 2, undefined]), fxDestroyed: R.chance(0.08)
        };
        refresh(base);
        if (kind === 'collar') {
            base.name = R.chance(0.8) ? 'dockingCollar' : 'hangarX';
            if (base.name !== 'dockingCollar') base.isLCVRail = true;
            if (R.chance(0.35)) base.lcvDocked = R.pick<Any>([{ shipId: R.pick(shipIds) }, { shipId: 0 }, {}]);
            if (R.chance(0.3)) base.pendingLcvDockOrders = R.pick<Any>([[], [{ shipId: R.pick(lcvs).id }], [{ shipId: String(R.pick(lcvs).id) }, { shipId: 77 }]]);
            if (R.chance(0.2)) base.pendingLcvLaunchOrders = R.pick<Any>([[], [{ shipId: 31 }]]);
            return base;
        }
        base.name = kind === 'cat' ? 'catapult' : kind === 'rail' ? 'fighterRail' : 'hangar';
        base.maxhealth = kind === 'cat' ? R.pick([1, 2]) : kind === 'rail' ? R.pick<Any>([3, 4, 6, '6']) : R.pick<Any>([2, 6, 12, 18, '12', 0, 9]);
        base.hangarType = R.pick<Any>(['fighters', 'fighters', 'normal', 'heavy', 'light', 'medium', 'Hunter-Killers', 'shuttles', '', undefined]);
        if (roomy && kind !== 'cat') { if (kind !== 'rail') base.maxhealth = R.pick([18, 30]); base.output = R.pick([12, 30]); base.launchedThisTurn = 0; base.hangarType = R.pick(['fighters', 'heavy', 'Hunter-Killers']); }
        if (kind === 'cat' && R.chance(0.4)) { base.name = 'hangar'; base.isCatapult = true; }
        if (kind === 'shadow') base.isShadowHangar = true;
        if (R.chance(0.15)) base.damage = [{ damage: R.int(1, 5), armour: R.int(0, 2) }];
        if (R.chance(0.1)) base.allowedFighterClasses = R.pick<Any>([['Starfury'], ['Thunderbolt', 'Warrior'], []]);
        if (kind === 'bay') {
            base.isDockingBay = true;
            base.maxhealth = R.pick<Any>([6, 12, 12, '8', 3]);
            base.dockableShipClasses = R.pick<Any>([bayClasses, bayClasses, ['Scribe'], ['Pathfinder', 'Scribe'], undefined]);
            base.shipLaunchRates = R.pick<Any>([{ Scribe: 2, Pathfinder: 1, Guideship: 1 }, { Scribe: 2, Pathfinder: 1, Guideship: 1 }, { Scribe: '3' }, undefined, { Scribe: 1, Pathfinder: 0 }]);
            if (R.chance(0.5)) base.shipsDocked = Array.from({ length: R.int(0, 3) }, () => R.chance(0.05) ? null
                : ({ shipId: R.pick(shipIds), boxes: R.pick<Any>([1, 2, '2', undefined]), dockTurn: R.pick<Any>([1, 2, 3, '2', undefined]), deploy: R.chance(0.2) }));
            if (R.chance(0.15)) base.shipsAttaching = [{ shipId: 41, boxes: 2 }];
            const order = (): Any => {
                const o: Any = { shipId: R.chance(0.8) ? R.pick(bayShips).id : anyId() };
                if (R.chance(0.5)) o.boxes = R.pick<Any>([0, 1, 2, '2', 'x', null]);
                if (R.chance(0.5)) o.phpclass = R.pick(bayClasses);
                return o;
            };
            if (R.chance(0.25)) base.pendingBayShipDockOrders = Array.from({ length: R.int(0, 2) }, order);
            if (R.chance(0.2)) base.pendingBayShipLaunchOrders = Array.from({ length: R.int(0, 2) }, order);
            if (R.chance(0.2)) base.pendingBayShipDeployStartOrders = Array.from({ length: R.int(1, 2) }, order);
        }
        return base;
    };

    const carriers: Any[] = [];
    const nC = R.int(2, 4);
    for (let c = 0; c < nC; c++) {
        const ship: Any = common({ id: 1 + c, name: 'Carrier ' + c, phpclass: 'Carrier', unitSize: 1, systems: [] }, true);
        if (R.chance(0.6)) ship.customFighter = { Ace: R.pick<Any>([0, 2, 6, 12, '3']), Raptor: R.pick([2, 3, 12]) };
        if (R.chance(0.7)) ship.fighters = R.pick<Any>([{ normal: 12 }, { heavy: 6, 'Hunter-Killers': R.pick([0, 2, 6, '4']) }, { 'hunter-killers ': 3, light: 6 }, { medium: 6 }]);
        if (R.chance(0.05)) ship.flight = true;
        // A rails-only carrier in some fixtures: a big flight fits only across several rails (combined fit).
        const railCarrier = c === 0 && R.chance(0.5);
        const kinds = railCarrier ? ['rail', 'rail', 'rail', 'cat'] : [R.pick(['hangar', 'cat', 'rail', 'bay', 'collar']), ...Array.from({ length: R.int(1, 6) },
            () => R.pick(['hangar', 'hangar', 'cat', 'cat', 'rail', 'rail', 'bay', 'bay', 'shadow', 'laser', 'null', 'collar', 'collar']))];
        for (const kind of kinds) ship.systems.push(makeSystem(kind));
        if (railCarrier) {
            // Ready to take a big flight across its rails: in the shared hex, stationary, open rails.
            Object.assign(ship, { fxMove: { position: { q: 0, r: 0 }, heading: 0, facing: 3, speed: 0 }, fxDestroyed: false, fxRolling: false, fxPivot: 'no', team: 1 });
            delete ship.fighters;
            if (R.chance(0.85)) ship.customFighter = { Ace: R.pick([4, 5, 7, 10, 12]) };   //a cap the rails' combined capacity overruns
            for (const r of ship.systems) if (r.name === 'fighterRail') Object.assign(r, { maxhealth: R.pick([2, 3, 4, 6]), output: R.pick([6, 12]), hangarType: 'fighters', launchedThisTurn: 0, fxDestroyed: false });
            const big: Any = common({ id: 29, name: 'Big flight', flight: true, phpclass: 'Starfury', unitSize: 1, jinkinglimit: 10, freethrust: 6, flightSize: 9,
                systems: Array.from({ length: R.pick([5, 6, 9]) }, () => ({ id: sysId++, name: 'fighter', fighter: true, fxDestroyed: R.chance(0.1), fxCutOff: false })) });
            if (R.chance(0.85)) big.customFtrName = 'Ace';
            Object.assign(big, { fxMove: { position: { q: 0, r: 0 }, heading: 0, facing: 0, speed: R.pick([0, 2]) }, fxDestroyed: false, team: 1 });
            flights.push(big);
        }
        if (R.chance(0.04)) ship.systems = null;
        carriers.push(ship);
    }
    const isFam = (s: Any) => !!(s && (s.name === 'hangar' || s.name === 'catapult' || s.name === 'fighterRail'));
    for (const c of carriers) {
        if (!Array.isArray(c.systems)) continue;
        const sibs = c.systems.filter(isFam);
        for (const h of sibs) {
            const cat = h.isCatapult || h.name === 'catapult';
            if (h.isDockingBay && R.chance(0.6)) continue;   //a bay mostly kept for ships
            if (!R.chance(0.1)) h.hangarUsage = Array.from({ length: cat ? R.pick([0, 1, 1]) : R.pick(roomy ? [0, 0, 1] : [0, 1, 1, 2, 3]) }, () => {
                const e: Any = { flightSize: R.pick<Any>([1, 2, 3, 6, '4', undefined]), hangarType: R.pick<Any>(['heavy', 'Hunter-Killers', 'hunter-killers', undefined]) };
                if (R.chance(0.3)) e.boxesPerCraft = R.pick<Any>([1, 0.5, '2', 0, 'x']);
                if (R.chance(0.3)) e.unitSize = R.pick<Any>([0.5, 2, '3']);
                if (R.chance(0.1)) e.cannotLaunch = true;
                if (R.chance(0.3)) e.customFtrName = R.pick(['Ace', 'Raptor']);
                if (!cat && R.chance(0.3)) {
                    e.occupancy = [{ systemId: h.id, boxes: R.pick<Any>([1, 2, 3, 6, '4', undefined]) }];
                    if (R.chance(0.7)) e.occupancy.push({ systemId: String(R.pick<Any>(sibs).id), boxes: R.pick<Any>([0, 2, 3, 6, undefined]) });
                }
                return e;
            });
            if (R.chance(roomy ? 0.5 : 0.4)) h.pendingDockOrders = Array.from({ length: R.int(1, 2) }, () => ({
                flightId: R.pick<Any>([...flightIds, String(R.pick(flightIds)), 99, undefined]), count: R.pick<Any>([0, 1, 2, 3, '2', 6, undefined])
            }));
            if (R.chance(roomy ? 0.15 : 0.35)) h.pendingLaunchOrders = Array.from({ length: R.int(1, 2) }, () => ({ size: R.pick<Any>([0, 1, 2, '2', 6, undefined]) }));
        }
    }
    const enemies: Any[] = Array.from({ length: R.int(1, 2) }, (_, i) => {
        const e = common({ id: 50 + i, name: 'Enemy ' + i, phpclass: R.pick(['Scribe', 'Lcv', 'Carrier']), unitSize: R.pick([1, 0.5]), hangarRequired: R.pick([undefined, 'LCVs']), systems: [makeSystem('collar'), makeSystem('hangar')] }, true);
        e.team = 2;
        return e;
    });

    const ships: Any[] = [...carriers, ...flights, ...lcvs, ...bayShips, ...enemies];
    for (let i = ships.length - 1; i > 0; i--) { const j = R.int(0, i); [ships[i], ships[j]] = [ships[j], ships[i]]; }
    if (R.chance(0.15)) ships.splice(R.int(0, ships.length), 0, null);
    return { carriers, flights, lcvs, bayShips, enemies, ships, turn: R.pick([1, 2, 3]) };
}
type Fixture = ReturnType<typeof makeFixture>;

function makeGlobals(fx: Fixture, spec: Spec) {
    const ships = fx.ships;
    const gamedata: Any = {
        ships, turn: fx.turn,
        getShip: fn('gamedata.getShip', (id: Any) => ships.find((s: Any) => s && s.id == id) ?? null),
        isMyorMyTeamShip: fn('gamedata.isMyorMyTeamShip', (s: Any) => s.team === 1)
    };
    const movement: Any = {
        getLastCommitedMove: fn('shipManager.movement.getLastCommitedMove', (s: Any) => s.fxMove),
        isRolling: fn('shipManager.movement.isRolling', (s: Any) => !!s.fxRolling),
        isHalfPhased: fn('shipManager.movement.isHalfPhased', (s: Any) => !!s.fxHalfPhased),
        getRemainingEngineThrust: fn('shipManager.movement.getRemainingEngineThrust', (s: Any) => s.fxThrust)
    };
    if (spec.pivoting) movement.isPivoting = fn('shipManager.movement.isPivoting', (s: Any) => s.fxPivot);
    const shipManager: Any = {
        isDestroyed: fn('shipManager.isDestroyed', (s: Any) => !!s.fxDestroyed),
        movement,
        systems: { isDestroyed: fn('shipManager.systems.isDestroyed', (_s: Any, sys: Any) => !!sys.fxDestroyed) },
        criticals: { isCutOffFighter: fn('shipManager.criticals.isCutOffFighter', (f: Any) => !!f.fxCutOff) }
    };
    const realHS: Any = createHangarShared();
    const HangarShared: Any = {};
    for (const k of Object.keys(realHS)) HangarShared[k] = typeof realHS[k] === 'function' ? fn('HangarShared.' + k, realHS[k]) : realHS[k];
    const globals: Record<string, unknown> = { gamedata, shipManager, HangarShared };
    if (spec.officers) {
        globals.officers = {
            redlineThrustBonus: fn('officers.redlineThrustBonus', (f: Any) => f.fxRedline),
            mayRedlineLand: fn('officers.mayRedlineLand', (f: Any) => f.fxRedlineLand)
        };
    }
    return globals;
}

// Results by reference: game objects (id + name) as '#id', so a result names WHICH ship / bay it holds.
function brief(v: unknown, d = 0): unknown {
    if (v === null || v === undefined || typeof v !== 'object') return typeof v === 'function' ? 'fn' : (typeof v === 'number' && !Number.isFinite(v) ? String(v) : v);
    if (d > 6) return '…';
    const o = v as Any;
    if ((o.id !== undefined && o.name !== undefined) && d > 0) return `#${o.id}`;
    const out: Any = Array.isArray(o) ? { __array: o.map((x: Any) => brief(x, d + 1)) } : {};
    for (const k of Object.keys(o)) if (!Array.isArray(o) || !/^\d+$/.test(k)) out[k] = brief(o[k], d + 1);
    return out;
}

// One seeded run of every helper; identical in both worlds (the same R over the same fixture).
type Step = [string, unknown[], unknown, unknown[]];
function runSteps(H: Any, fx: Fixture, spec: Spec, env: Env): Step[] {
    const R = createRandom(spec.seed * 7 + 3);
    const steps: Step[] = [];
    const call = (name: string, ...args: Any[]) => {
        const start = env.log.length;
        let res: Any;
        try { res = { ok: brief(H[name](...args)) }; } catch (e) { res = outcome(() => { throw e; }); }
        steps.push([name, summarise(args) as unknown[], res, env.log.slice(start)]);
    };
    const ships = fx.ships.filter(Boolean);
    const allSys = () => ships.flatMap((s: Any) => (Array.isArray(s.systems) ? s.systems.map((sys: Any) => [s, sys]) : []));
    const edge = [null, undefined, {}, { id: 5, name: 'x', flight: true }];

    // The six published while the IIFE loads.
    for (const u of [undefined, null, 1, 0.5, 0.25, 2, '0.5', '3', 0, -1, 'x', 1.5]) { call('hangarBoxesPerCraftFromUnitSize', u); call('hangarBoxesPerCraftForEntry', { unitSize: u, boxesPerCraft: R.pick<Any>([undefined, 0, '2', 0.5, 'x']) }); }
    call('hangarBoxesPerCraftForEntry', null); call('hangarBoxesPerCraftForEntry');
    for (const s of [...ships, ...edge, { dockRegeneration: '2' }, { dockRegeneration: -1 }, { systems: [null, { fighter: 1 }, { fighter: 0 }] }, { systems: 'x' }]) {
        call('flightRegeneratesWhileDocked', s);
        call('flightFullRosterCount', s);
    }
    for (let i = 0; i < 25; i++) call('hangarBoxesForQueuedCraft', R.pick<Any>([...fx.flights.map((f: Any) => f.id), null, undefined, 99, '10', 40]), R.pick<Any>([0, 1, 2, '3', -1, undefined, null, 6, '2.7']));

    const query = () => {
        for (const [s, sys] of allSys()) {
            if (sys === null && !R.chance(0.1)) continue;
            call('hangarUsedBoxesOnBay', R.chance(0.9) ? s : null, sys, R.pick<Any>([false, false, true, undefined, sys && (sys.isCatapult || sys.name === 'catapult')]));
            call('isLCVRailSystem', sys);
            call('isDockingBaySystem', sys);
            call('lcvRailFree', s, sys);
            call('lcvRailLaunchable', s, sys);
            call('lcvRailLabel', R.chance(0.95) ? s : null, sys);
            if (sys) call('bayShipClassThisTurn', sys, R.pick<Any>([undefined, null, ...fx.bayShips.map((b: Any) => b.id), '40', 99]));
            if (sys) call('bayShipRateLeft', sys, R.pick<Any>(['Scribe', 'Pathfinder', 'Guideship', 'Other', undefined]), R.pick<Any>([undefined, null, ...fx.bayShips.map((b: Any) => b.id), '41']));
            if (sys && sys.isDockingBay) call('bayFreeBoxesForShips', s, sys, R.pick<Any>([undefined, null, ...fx.bayShips.map((b: Any) => b.id), '40']));
            if (sys) call('bayLaunchableShips', s, sys);
            if (sys && (sys.isDockingBay || R.chance(0.1))) for (const b of [...fx.bayShips, ...(R.chance(0.3) ? [R.pick(ships)] : [])]) call('bayCanTakeShipNow', s, sys, b);
            if (sys && Array.isArray(sys.pendingBayShipDockOrders)) for (const o of sys.pendingBayShipDockOrders) { call('bayOrderBoxes', o); call('bayOrderClass', o); }
        }
        for (const s of [...ships, ...edge]) {
            call('findEligibleCarriersForDock', s);
            call('findEligibleFlightsForDocking', s);
            call('hasLaunchableLCVRail', s);
            call('hasLaunchableFighterHangar', s);
            call('findEligibleLCVRailsForDock', s);
            call('findEligibleLCVsForRecover', s);
            call('lcvQueuedDockRail', s);
            call('bayShipBoxes', s);
            call('isShipDockableInSomeBay', s);
            call('findEligibleBaysForShipDock', s);
            call('findEligibleBayShipsForRecover', s);
            call('bayQueuedDock', s);
            call('hasLaunchableBayShip', s);
            if (s) call('lcvRemainingThrust', s);
            if (s && R.chance(0.6)) call('bayShipOrderFor', s, R.pick<Any>([true, false, undefined, 1]));
        }
        call('lcvRemainingThrust', null); call('bayShipOrderFor', null);
        for (const o of [null, undefined, { shipId: 40 }, { shipId: '41' }, { shipId: 99 }, { boxes: '3' }, { boxes: 0, shipId: 40 }, { boxes: 'x' }, { phpclass: 'Scribe', shipId: 41 }, { phpclass: '', shipId: 40 }]) {
            call('bayOrderBoxes', o); call('bayOrderClass', o);
        }
        call('lcvQueuedDockRail', { id: String(R.pick(fx.lcvs).id) });
        call('bayQueuedDock', { id: String(R.pick(fx.bayShips).id) });
    };
    query();
    // The clear* helpers mutate the fixture; the queries then see what is left.
    for (const s of [...R.pick([fx.lcvs, fx.bayShips]), ...fx.lcvs, ...fx.bayShips, null, undefined, { id: '30' }, { id: '40' }, { id: 77 }]) {
        if (s && R.chance(0.3)) continue;
        call('clearQueuedLcvDock', s);
        call('clearQueuedBayShipDock', s);
    }
    query();
    return steps;
}

interface Result { steps: Step[]; shape: unknown; state: unknown }
const shapeOf = (W: Any) => [...MY_KEYS.map((k) => [k, typeof W[k], W[k] && W[k].name, W[k] && W[k].length]),
    W.hangarBoxesPerCraftFromUnitSize === W.HangarShared.boxesPerCraftFromUnitSize, W.hangarBoxesPerCraftForEntry === W.HangarShared.boxesPerCraftForEntry];
const stateOf = (fx: Fixture) => toPlain(fx.ships);


const GLOBAL_KEYS = ['gamedata', 'shipManager', 'HangarShared', 'officers', 'ShipTooltipMenu', 'ShipTooltipFireMenu', ...MY_KEYS];

function runTs(spec: Spec): Result {
    const fx = makeFixture(spec.seed, spec.roomy);
    const env: Env = { log: [] };
    active = env;
    const w = window as Any;
    const saved = new Map<string, PropertyDescriptor | undefined>();
    for (const k of GLOBAL_KEYS) { saved.set(k, Object.getOwnPropertyDescriptor(w, k)); delete w[k]; }
    try {
        Object.assign(w, makeGlobals(fx, spec));
        w.ShipTooltipMenu = createShipTooltipMenu();
        w.ShipTooltipFireMenu = createShipTooltipFireMenu(w.ShipTooltipMenu, window);
        publishShipTooltipFireMenuGlobals(window);
        const shape = shapeOf(w);
        const steps = runSteps(w, fx, spec, env);
        return { steps, shape, state: stateOf(fx) };
    } finally {
        for (const k of GLOBAL_KEYS) {
            const d = saved.get(k);
            if (d) Object.defineProperty(w, k, d); else delete w[k];
        }
    }
}

/** How many of `items`, written out whole, fit in `budget` bytes of JSON (at least `min`). */
function fitting(items: readonly unknown[], budget: number, min = 0): number {
    let used = 0, n = 0;
    for (const item of items) {
        used += (JSON.stringify(item) ?? '').length + 2;
        if (used > budget && n >= min) break;
        n++;
    }
    return n;
}

const SPECS: Spec[] = Array.from({ length: 50 }, (_, i) => ({
    seed: 7 + i * 41, roomy: i % 3 === 1, officers: i % 4 !== 2, pivoting: i % 5 !== 3
}));

const positive = (name: string, r: Any): boolean => {
    if (!('ok' in r)) return false;
    const v = r.ok;
    if (name.startsWith('clear')) return false;
    // Helpers that always answer something: "positive" is the non-default answer.
    if (name === 'hangarBoxesPerCraftFromUnitSize' || name === 'hangarBoxesPerCraftForEntry' || name === 'bayShipBoxes') return v !== 1;
    if (name === 'lcvRailLabel') return /\d$/.test(v);
    if (name === 'bayShipOrderFor') return 'thrustLeft' in v;
    if (v && typeof v === 'object' && Array.isArray(v.__array)) return v.__array.length > 0;
    return !!v;
};

describe('client/UI/shipTooltipFireMenu hangar / dock helper globals', () => {
    const results = SPECS.map((spec) => ({ spec, ts: runTs(spec) }));

    it('publishes the globals with their names and arities', async () => {
        const { ts } = results[0]!;
        await expectRecorded(ts.shape, 'shipTooltipFireMenu.hangar.shape');
        expect((ts.shape as Any[]).slice(0, MY_KEYS.length).every((s: Any) => s[1] === 'function')).toBe(true);
    });

    it('every seed: results, call logs and final fixture', async () => {
        // as many seeds written out whole as fit in ~100 KB, the rest as a digest; when not even one fits, the first
        // seed's steps written out as far as ~100 KB goes
        const runs = results.map((r) => ({ steps: r.ts.steps, state: r.ts.state }));
        const shown = fitting(runs, 100_000);
        await expectRecordedForAll('shipTooltipFireMenu.hangar.seeds', runs, (r) => r, shown);
        if (shown === 0) {
            const lines = [...runs[0]!.steps, { state: runs[0]!.state }];
            await expectRecordedForAll('shipTooltipFireMenu.hangar.firstSeed', lines, (e) => e, fitting(lines, 100_000, 1));
        }
    });

    it('guards: every helper is called often, answers both ways, and rarely throws', () => {
        const steps = results.flatMap((r) => r.ts.steps);
        const stats: Record<string, { n: number; pos: number; neg: number; threw: number }> = {};
        for (const [name, , res] of steps) {
            const s = (stats[name] ??= { n: 0, pos: 0, neg: 0, threw: 0 });
            s.n++;
            if ('threw' in (res as Any)) s.threw++;
            else if (positive(name, res)) s.pos++; else s.neg++;
        }
        if (process.env.FIREHANGAR_STATS) console.log(JSON.stringify(stats));
        for (const k of MY_KEYS) {
            const s = stats[k] ?? { n: 0, pos: 0, neg: 0, threw: 0 };
            expect.soft(s.n, 'calls ' + k).toBeGreaterThanOrEqual(80);
            if (!k.startsWith('clear')) {
                expect.soft(s.pos, 'positive ' + k).toBeGreaterThanOrEqual(10);
                expect.soft(s.neg, 'negative ' + k).toBeGreaterThanOrEqual(10);
            }
            expect.soft(s.threw / s.n, 'throw rate ' + k).toBeLessThan(0.15);
        }
        // The clear* helpers really remove orders and dirty the bays / rails.
        const st = JSON.stringify(results.map((r) => r.ts.state));
        expect.soft((st.match(/pendingLcvDockOrdersDirty/g) || []).length, 'LCV rails dirtied').toBeGreaterThanOrEqual(5);
        expect.soft((st.match(/pendingBayShipDockOrdersDirty/g) || []).length, 'bays dirtied').toBeGreaterThanOrEqual(5);
        const logged = new Set(steps.flatMap((s) => (s[3] as Any[]).map((e: Any) => e[0])));
        for (const ev of ['officers.redlineThrustBonus', 'officers.mayRedlineLand', 'shipManager.movement.isPivoting', 'shipManager.movement.isHalfPhased',
            'shipManager.criticals.isCutOffFighter', 'refreshHangarTooltip', 'HangarShared.bayFillRank', 'HangarShared.isCustomCombatCategory',
            'HangarShared.bayClaimedByFighters', 'HangarShared.bayDocksShipClass', 'gamedata.getShip']) expect.soft(logged.has(ev), ev).toBe(true);
        // Multi-carrier / multi-hangar answers and the combined-pool fit are reached.
        const okOf = (name: string) => steps.filter((s) => s[0] === name && 'ok' in (s[2] as Any)).map((s) => (s[2] as Any).ok);
        expect.soft(okOf('findEligibleCarriersForDock').filter((v: Any) => v.__array.some((c: Any) => c.hangars.__array.length > 1)).length, 'carrier with 2+ hangars').toBeGreaterThanOrEqual(5);
        expect.soft(okOf('findEligibleCarriersForDock').filter((v: Any) => v.__array.some((c: Any) => c.redlineExcess > 0)).length, 'redline excess').toBeGreaterThanOrEqual(3);
        // The custom-fighter cap clamps a multi-rail carrier (the Big flight, id 29, named 'Ace').
        const big = steps.filter((s) => s[0] === 'findEligibleCarriersForDock' && s[1][0] === '#29' && 'ok' in (s[2] as Any));
        expect.soft(big.filter((s) => (s[2] as Any).ok.__array.some((c: Any) => c.hangars.__array.length > 1 && [4, 5, 7, 10, 12].includes(c.totalCapacity))).length, 'capped multi-rail').toBeGreaterThanOrEqual(3);
        expect.soft(okOf('findEligibleFlightsForDocking').filter((v: Any) => v.__array.some((e: Any) => e.combinedFit && e.hangars.__array.length === 0)).length, 'combined fit only').toBeGreaterThanOrEqual(3);
        expect.soft(okOf('findEligibleFlightsForDocking').filter((v: Any) => v.__array.some((e: Any) => e.hangars.__array.length > 0)).length, 'single-bay fit').toBeGreaterThanOrEqual(5);
    });
});
