/**
 * Legacy vs TS: HangarShared (client/hangarShared.js) and DeploymentDock (client/renderer/phaseStrategy/
 * DeploymentDock.js, with the four globals it defines after its IIFE).
 *
 * HangarShared is pure: every exported function is swept over thousands of seeded hangars, flights,
 * carriers and categories (the same input object goes to both worlds; nothing is mutated).
 *
 * DeploymentDock mutates the fleet it is given (queues on hangars, rails and bays; flags on flights), so
 * each world gets its own copy of the same seeded fleet, and a seeded sequence of API calls runs over
 * both. gamedata, shipManager, webglScene and validateAllDeploymentGlobal are logging stubs built from the
 * same data. Each step's result, the stub log and the final fleet are compared.
 *
 * Known, deliberate differences (TS-only, user 2026-12-12; TYPESCRIPT_CLIENT_LOG.md), normalised away:
 * - the TS DeploymentDock has two more functions, shipHasUndockableDeployDocks and
 *   carrierAcceptsFlightDeployDock (left out of the key comparison);
 * - unqueueDeployStartDock re-places an undocked flight on the nearest free hex BESIDE its carrier, where
 *   legacy put it on the carrier's own hex. Its one call out, shipManager.movement.deploy (the only
 *   movement.deploy call in DeploymentDock), is dropped from both logs. The TS rule itself is tested in
 *   deploymentDockUndock.test.ts.
 */
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { expectSameForAll, generate } from './support/compare';
import { createLegacyWorld, type LegacyWorld } from './support/legacyWorld';
import { outcome, toPlain } from './support/plain';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const HANGAR_FILE = 'client/hangarShared.js';
const DOCK_FILE = 'client/renderer/phaseStrategy/DeploymentDock.js';
const DOCK_GLOBALS = ['refreshAllHangarTooltips', 'selectShipInDeploymentPhase', 'refreshDeploymentUIForDeployStart', 'refreshFiringHangarTooltips'];

const CATEGORIES = ['', 'fighters', 'Fighters', 'normal', 'heavy', 'Medium', 'light', 'ultralight', ' ultralight ', 'superheavy', 'shuttles', 'minesweeping shuttles',
    'cargo shuttles', 'medical shuttles', 'lifeboats', 'assault shuttles', 'Assault Shuttles', 'breaching pods', 'LCVs', 'lcvs', 'Wraith Wing', 'psi drones', undefined, null];
const PHPCLASSES = ['ShadowMediumFighterFlight', 'Thunderbolt', 'Starfury', 'Sentri', 'Tishat', 'Breaching', 'Lcv', 'Corvette', 'Frigate', ''];

type Rand = ReturnType<typeof createRandom>;

function orders(r: Rand, keys: string[]): Any[] | undefined {
    if (r.chance(0.5)) return r.chance(0.3) ? [] : undefined;
    return generate(r.int(1, 3), () => {
        if (r.chance(0.1)) return null;
        const o: Any = {};
        for (const k of keys) if (r.chance(0.8)) o[k] = r.pick([0, 1, 2, 3, '2', '0', undefined]);
        return o;
    });
}

function makeSystem(r: Rand, id: number): Any {
    const name = r.pick(['hangar', 'hangar', 'hangar', 'catapult', 'fighterRail', 'dockingCollar', 'Bay', 'structure', undefined]);
    const s: Any = { id, name, location: r.pick([0, 1, 2, 3, 31, 32, 4, 41, 42, 5, '1', '32']), maxhealth: r.pick([0, 1, 2, 4, 6, 8, 12, '6', '10']) };
    if (r.chance(0.15)) s.isCatapult = true;
    if (r.chance(0.1)) s.isRail = true;
    if (r.chance(0.1)) s.isLCVRail = true;
    if (name === 'Bay' || r.chance(0.15)) s.isDockingBay = true;
    if (r.chance(0.6)) s.hangarType = r.pick(CATEGORIES);
    if (r.chance(0.1)) s.isShadowHangar = true;
    if (r.chance(0.3)) s.damage = generate(r.int(0, 3), () => ({ damage: r.pick([0, 1, 3, '2', undefined]), armour: r.pick([0, 1, '1', undefined]) }));
    if (r.chance(0.3)) s.allowedFighterClasses = r.chance(0.3) ? [] : [r.pick(PHPCLASSES), r.pick(PHPCLASSES)];
    if (s.isDockingBay) {
        s.dockableShipClasses = r.chance(0.8) ? [r.pick(PHPCLASSES), 'Lcv', 'Corvette'] : undefined;
        s.twoTurnShipClasses = r.chance(0.5) ? ['Corvette'] : undefined;
        s.shipsDocked = orders(r, ['boxes', 'shipId']);
        if (r.chance(0.3)) s.shipsAttaching = orders(r, ['boxes']);
        if (r.chance(0.3)) s.pendingBayShipDeployStartOrders = orders(r, ['boxes', 'shipId']);
        if (r.chance(0.2)) s.pendingBayShipDockOrders = orders(r, ['boxes']);
        if (r.chance(0.2)) s.pendingBayShipLaunchOrders = orders(r, ['boxes']);
        if (r.chance(0.3)) s.pendingDockOrders = orders(r, ['count']);
        if (r.chance(0.3)) s.pendingLaunchOrders = orders(r, ['size']);
    }
    if (r.chance(0.5)) {
        s.hangarUsage = generate(r.int(0, 3), () => ({
            flightSize: r.pick([1, 2, 3, 6, '4', undefined]), unitSize: r.pick([1, 0.5, 2, 3, '2', undefined]),
            boxesPerCraft: r.pick([undefined, undefined, 2, '1.5', 0, -1]), customFtrName: r.pick([undefined, 'Wraith', 'Ghost']), hangarType: r.pick(CATEGORIES)
        }));
    }
    if (s.isLCVRail || name === 'dockingCollar') {
        if (r.chance(0.3)) s.lcvDocked = { shipId: r.pick([0, 5, 0]) };
        if (r.chance(0.3)) s.pendingLcvDeployStartOrders = r.chance(0.5) ? [] : [{ shipId: r.int(1, 14) }];
    }
    return s;
}

function makeFlight(r: Rand, id: number): Any {
    const f: Any = {
        id: r.chance(0.1) ? String(id) : id, name: `Unit${id}`, flight: r.chance(0.8), phpclass: r.pick(PHPCLASSES),
        hangarRequired: r.pick(CATEGORIES), jinkinglimit: r.pick([0, 4, 6, 7, 8, 9, 10, 12, 99, '10', undefined]),
        flightSize: r.pick([1, 2, 3, 4, 6, 9, '3', undefined]), unitSize: r.pick([1, 1, 0.5, 0.25, 2, 3, '2', null, undefined, 0])
    };
    if (r.chance(0.2)) f.boxesPerCraft = r.pick([2, '1.5', 0, -1]);
    if (r.chance(0.2)) f.customFtrName = r.pick(['Wraith', 'Ghost', '']);
    return f;
}

function makeCarrier(r: Rand, id: number): Any {
    const c: Any = { id, name: `Carrier${id}`, systems: generate(r.int(1, 7), (i) => (r.chance(0.08) ? null : makeSystem(r, id * 100 + i))) };
    if (r.chance(0.7)) {
        c.fighters = {};
        for (const k of ['Normal', 'heavy', 'Medium', 'light', 'ultralight', 'assault shuttles', 'Breaching Pods', 'Wraith Wing', 'superheavy', 'LCVs', 'psi drones']) {
            if (r.chance(0.25)) c.fighters[k] = r.pick([0, 1, 2, 6, 12, '6']);
        }
    }
    if (r.chance(0.3)) c.customFighter = { Wraith: r.pick([0, 3, 6, '9']), Ghost: r.pick([0, 2]) };
    if (r.chance(0.5)) c.enhancementOptions = generate(r.int(0, 3), () => (r.chance(0.1) ? null : [r.pick(['ELITE_CREW', 'POOR_CREW', 'OTHER']), 'x', r.pick([0, 1, 2, '1', -1, undefined])]));
    return c;
}

describe('HangarShared', () => {
    const legacy = createLegacyWorld([HANGAR_FILE]);
    const target = {} as Window;
    loadPortedFiles([HANGAR_FILE], target);
    const ts = target.HangarShared as Any;
    const L = legacy.HangarShared;

    it('has the same functions, in the same order', () => {
        expect(Object.keys(ts)).toEqual(Object.keys(L));
    });

    it('gives the same answers over seeded hangars, flights and carriers', () => {
        const r = createRandom(14);
        const inputs = generate(4000, (i) => {
            const carrier = makeCarrier(r, i);
            const hangars = carrier.systems.filter(Boolean);
            const sys = hangars.length && r.chance(0.85) ? r.pick(hangars) : r.pick([null, undefined, makeSystem(r, 9999)]);
            return {
                carrier, sys, flight: r.chance(0.95) ? makeFlight(r, i) : undefined,
                category: r.pick(CATEGORIES), hangarType: r.pick(CATEGORIES),
                count: r.pick([0, 1, 2, 5, '3', undefined, null]), unitSize: r.pick([1, 0.5, 0.25, 0.3, 2, 3, '2', null, undefined, 0, -1]),
                hangarId: sys && r.chance(0.7) ? sys.id : r.int(0, 9999), withShip: r.chance(0.7)
            };
        });
        for (const name of Object.keys(L)) {
            expectSameForAll(name, inputs, (input) => call(L, name, input), (input) => call(ts, name, input));
        }
        // Guard: the sweep reaches the interesting answers, not only false/0.
        const hits = (name: string, test: (v: unknown) => boolean) => inputs.filter((input) => test(outcome(() => call(L, name, input)))).length;
        expect(hits('hangarAcceptsCategory', (o: Any) => o.ok === true)).toBeGreaterThan(400);
        expect(hits('effectiveHangarBoxes', (o: Any) => o.ok > 0)).toBeGreaterThan(1000);
        expect(hits('bayClaimedByShips', (o: Any) => o.ok === true)).toBeGreaterThan(100);
        expect(hits('bayReservesFlight', (o: Any) => o.ok === true)).toBeGreaterThan(100);
        expect(hits('hangarLabelFor', (o: Any) => /Hangar \d/.test(String(o.ok)))).toBeGreaterThan(100);
        expect(hits('hangarLabelFor', (o: Any) => /(Catapult|Rail) \d/.test(String(o.ok)))).toBeGreaterThan(20);
        expect(hits('crewQualityOf', (o: Any) => o.ok < 0)).toBeGreaterThan(100);
    });

    it('answers every category pair the same way, with and without a declaring ship', () => {
        const r = createRandom(41);
        const ships = [undefined, {}, ...generate(60, (i) => makeCarrier(r, i))];
        const inputs = CATEGORIES.flatMap((hangarType) => CATEGORIES.flatMap((category) => ships.map((ship) => ({ hangarType, category, ship }))));
        expectSameForAll('hangarAcceptsCategory', inputs,
            (i) => L.hangarAcceptsCategory(i.hangarType, i.category, i.ship), (i) => ts.hangarAcceptsCategory(i.hangarType, i.category, i.ship));
    });
});

function call(H: Any, name: string, i: Any): unknown {
    switch (name) {
        case 'crewQualityOf': case 'crewBlocksArmedShuttles': return H[name](i.withShip ? i.carrier : null);
        case 'boxesPerCraftFromUnitSize': case 'shipBoxesForUnitSize': return H[name](i.unitSize);
        case 'boxesPerCraftForEntry': return H[name](i.withShip ? i.flight : null);
        case 'entryBoxesInHangar': return H[name](i.sys, i.flight);
        case 'craftBoxesInHangar': return H[name](i.sys, i.count, i.unitSize);
        case 'categoryForFlight': return H[name](i.flight);
        case 'bayDocksShipClass': case 'hangarAcceptsFighterClass': case 'bayReservesFighterClass': case 'bayReservesFlight': case 'bayFillRank':
            return H[name](i.sys, i.flight);
        case 'bayShipIsTwoTurn': return H[name](i.sys, i.flight && i.flight.phpclass);
        case 'hangarAcceptsCategory': return H[name](i.hangarType, i.category, i.withShip ? i.carrier : undefined);
        case 'isCustomCombatCategory': return H[name](i.category);
        case 'hangarLabelFor': return H[name](i.carrier, i.sys);
        case 'hangarLabelByIdFor': return H[name](i.carrier, i.hangarId);
        default: return H[name](i.sys); // isDockHangar, isCatapultSys, effectiveHangarBoxes, isDockingBaySys, bayShipBoxesHeld, bayClaimedByShips, bayClaimedByFighters
    }
}

// ---------------------------------------------------------------------------------------------------
// DeploymentDock

interface Fleet { ships: Any[]; turn: number; deployed: Record<number, number>; placed: Record<number, number>; pos: Record<number, Any>; destroyedSystems: Set<number>; destroyed: Set<number> }

/** A seeded fleet in one player's slot: carriers, flights, LCVs, bay-dockable ships, an enemy, terrain. */
function makeFleet(seed: number): Fleet {
    const r = createRandom(seed);
    const ships: Any[] = [];
    const deployed: Record<number, number> = {};
    const placed: Record<number, number> = {};
    const pos: Record<number, Any> = {};
    const destroyedSystems = new Set<number>();
    const destroyed = new Set<number>();
    const hexes = [{ q: 1, r: 1 }, { q: 1, r: 1 }, { q: 2, r: 1 }, null];
    // Three well-formed carriers (clean hangars; a docking bay; free LCV collars) and one random one,
    // then units that are mostly well-formed (same slot and player, placed this turn, on the carriers' hex),
    // with a little noise everywhere so the refusals are reached too.
    const clean = (sys: Any, extra: object) => { delete sys.damage; delete sys.isCatapult; delete sys.isDockingBay; delete sys.isShadowHangar; delete sys.allowedFighterClasses; return Object.assign(sys, extra); };
    for (let id = 1; id <= 14; id++) {
        const kind = id <= 4 ? 'carrier' : r.pick(['flight', 'flight', 'flight', 'lcv', 'lcv', 'ship', 'ship', 'carrier']);
        const unit = kind === 'carrier' ? makeCarrier(r, id) : makeFlight(r, id);
        const tidy = r.chance(0.8);
        Object.assign(unit, { slot: tidy || r.chance(0.5) ? 1 : 2, userid: tidy || r.chance(0.5) ? 1 : 2, shipSizeClass: tidy ? 3 : r.pick([1, 2, 3, 5]) });
        if (kind === 'carrier') unit.flight = !tidy && r.chance(0.2);
        if (id === 1) unit.systems = generate(r.int(2, 4), (i) => clean(makeSystem(r, 100 + i), { name: r.pick(['hangar', 'hangar', 'catapult', 'fighterRail']), maxhealth: r.pick([6, 12, 18]), hangarType: r.pick(['normal', 'fighters', 'medium', 'heavy', 'light', 'ultralight', 'shuttles']) }));
        if (id === 2) unit.systems = [clean(makeSystem(r, 200), { name: 'hangar', maxhealth: 12, hangarType: 'normal' }), clean(makeSystem(r, 201), { name: 'Bay', isDockingBay: true, maxhealth: r.pick([4, 8, 12]), dockableShipClasses: ['Corvette', 'Lcv'], shipsDocked: [], shipsAttaching: r.chance(0.2) ? [{ boxes: 1 }] : [], pendingBayShipDockOrders: [], pendingBayShipLaunchOrders: [] })];
        if (id === 3) unit.systems = generate(r.int(1, 3), (i) => clean(makeSystem(r, 300 + i), { name: r.pick(['dockingCollar', 'hangar']), isLCVRail: r.chance(0.5), maxhealth: 6, hangarType: r.pick(['normal', 'LCVs']), lcvDocked: r.chance(0.2) ? { shipId: 9 } : undefined, pendingLcvDeployStartOrders: r.chance(0.2) ? [{ shipId: r.int(5, 13) }] : undefined }));
        if (kind === 'flight') { unit.flight = true; if (tidy) unit.hangarRequired = r.pick(['', 'fighters', 'normal', 'medium', 'shuttles', 'Wraith Wing']); }
        if (kind === 'lcv') { unit.flight = false; unit.hangarRequired = r.pick(['LCVs', 'lcvs', 'LCVs', '']); unit.phpclass = 'Lcv'; }
        if (kind === 'ship') { unit.flight = false; unit.phpclass = r.pick(['Corvette', 'Lcv', 'Frigate']); unit.unitSize = r.pick([1, 1, 0.5, 0.25, 2]); }
        // Custom fighters: carrier 1 is outfitted for some, and tidy flights often are them, so the caps bite.
        if (id === 1) unit.customFighter = { Wraith: r.pick([2, 3, 4, 6]), Ghost: r.pick([0, 3]) };
        if (kind === 'flight' && tidy && r.chance(0.4)) unit.customFtrName = r.pick(['Wraith', 'Wraith', 'Ghost']);
        if (r.chance(0.05)) unit.removed = true;
        if (r.chance(0.05)) unit.mine = true;
        if (r.chance(0.06)) unit.forcedDeployDock = true;
        if (r.chance(0.1)) unit.pendingDeployDock = { carrierId: r.int(1, 4), hangarId: 0 };
        if (r.chance(0.1)) unit.pendingLcvDeployDock = { carrierId: r.int(1, 4), railId: 0, bay: r.chance(0.5) };
        for (const sys of unit.systems || []) {
            if (sys && r.chance(0.06)) destroyedSystems.add(sys.id);
            if (sys && r.chance(0.25)) sys.pendingDeployStartOrders = generate(r.int(0, 2), () => ({ flightId: r.int(1, 14), ...(r.chance(0.5) ? { count: r.pick([0, 1, 1, 2, '2']) } : {}) }));
        }
        if (r.chance(0.04)) destroyed.add(id);
        deployed[id] = tidy || r.chance(0.5) ? 1 : 2;
        placed[id] = tidy || r.chance(0.5) ? 3 : 2;
        pos[id] = r.chance(0.05) ? 'throw' : tidy ? { q: 1, r: 1 } : r.pick(hexes);
        ships.push(unit);
    }
    if (r.chance(0.3)) ships.push(null);
    return { ships, turn: 3, deployed, placed, pos, destroyedSystems, destroyed };
}

/** Logging stubs shared by both worlds' code (one set per world, same answers). */
function stubs(fleet: Fleet, log: unknown[], tag: (v: unknown) => unknown) {
    const ps: Any = {
        setSelectedShip: (s: Any) => log.push(['ps.setSelectedShip', tag(s)]),
        consumeGamedata: () => log.push(['ps.consumeGamedata']),
        syncEdfNetPreview: () => log.push(['ps.syncEdfNetPreview']),
        syncAllEdfFields: () => { log.push(['ps.syncAllEdfFields']); if (fleet.turn === 4) throw new Error('edf'); },
        hideSystemInfo: (v: unknown) => log.push(['ps.hideSystemInfo', v])
    };
    const gamedata: Any = {
        turn: fleet.turn,
        ships: fleet.ships,
        isMyShip: (s: Any) => !!s && s.userid === 1,
        isTerrain: (size: number, uid: number) => size === 5 || uid === -5,
        getShip: (id: unknown) => fleet.ships.find((s) => s && s.id == id),
        showCommitButton: () => log.push(['gamedata.showCommitButton'])
    };
    const shipManager: Any = {
        getTurnPlaced: (s: Any) => fleet.placed[s.id],
        getTurnDeployed: (s: Any) => fleet.deployed[s.id],
        isDestroyed: (s: Any) => fleet.destroyed.has(s.id),
        getShipPosition: (s: Any) => {
            const p = fleet.pos[s.id];
            if (p === 'throw') throw new Error('no position');
            return p ? { q: p.q, r: p.r } : p;
        },
        systems: { isDestroyed: (_ship: Any, sys: Any) => fleet.destroyedSystems.has(sys.id) },
        movement: { deploy: (s: Any, p: Any) => { log.push(['movement.deploy', tag(s), toPlain(p)]); if (s.id === 13) throw new Error('deploy'); } }
    };
    const webglScene = { phaseDirector: { phaseStrategy: ps } };
    const validateAllDeploymentGlobal = (g: unknown, sprites: unknown) => { log.push(['validateAllDeploymentGlobal', g === gamedata, toPlain(sprites)]); return fleet.turn !== 5; };
    // Hangar tooltips: a function on some systems, logged by system id.
    for (const ship of fleet.ships) {
        for (const sys of (ship && ship.systems) || []) {
            if (sys && sys.id % 3 !== 0) sys.refreshHangarTooltip = () => log.push(['refreshHangarTooltip', sys.id]);
        }
    }
    return { gamedata, shipManager, webglScene, validateAllDeploymentGlobal, _deploymentSprites: [{ id: 'sprite' }] };
}

/** A seeded op sequence. Each op names its args by fleet index, so both worlds resolve their own copies. */
function ops(seed: number, n: number) {
    const r = createRandom(seed);
    const names = ['carrierAcceptsBayShipDeployDock', 'queueBayShipDeployDock', 'unqueueBayShipDeployDock', 'shipHasOpenableDockDialog', 'arrivesOnSameTurn',
        'carrierAcceptsLcvDeployDock', 'freeLcvDeployRailCount', 'freeLcvDeployRails', 'queueLcvDeployDock', 'unqueueLcvDeployDock', 'findPendingFlightsForCarrier',
        'eligibleHangarsForFlight', 'queueDeployStartDock', 'autoQueueDockOnCarrier', 'unqueueDeployStartDock', 'hangarFreeBoxes', 'distributeFlightAcrossHangars',
        'planFlightsIntoCarrier', ...DOCK_GLOBALS];
    return generate(n, () => {
        // Mostly (carrier, unit) pairs: the first four units are carriers; bay ops mostly ask the carrier
        // with the docking bay (index 1), LCV ops the one with collars (index 2).
        const name = r.pick(names);
        const steer = /BayShip/.test(name) ? 1 : /Lcv/.test(name) ? 2 : -1;
        return {
        name, a: steer >= 0 && r.chance(0.6) ? steer : r.chance(0.75) ? r.int(0, 3) : r.int(-1, 14), b: r.chance(0.75) ? r.int(4, 13) : r.int(-1, 14), sys: r.int(0, 7), reclaim: r.pick([null, undefined, 5, 7, '9']),
        list: generate(r.int(0, 5), () => r.int(-1, 14)), extra: r.chance(0.3) ? { [r.int(1, 4) * 100 + r.int(0, 6)]: r.int(1, 4) } : undefined
        };
    });
}

function runOps(D: Any, G: Any, fleet: Fleet, steps: ReturnType<typeof ops>, log: unknown[]) {
    const unit = (i: number) => (i < 0 ? null : fleet.ships[i % fleet.ships.length]);
    const sysOf = (i: number, j: number) => { const u = unit(i); return u && u.systems ? u.systems[j % Math.max(1, u.systems.length)] : undefined; };
    const results: unknown[] = [];
    for (const s of steps) {
        const a = unit(s.a), b = unit(s.b);
        log.push(['>', s.name]);
        const res = outcome(() => {
            switch (s.name) {
                case 'freeLcvDeployRailCount': case 'freeLcvDeployRails': return D[s.name](a, s.reclaim);
                case 'queueLcvDeployDock': return D[s.name](a, b, sysOf(s.a, s.sys));
                case 'unqueueBayShipDeployDock': case 'unqueueLcvDeployDock': case 'unqueueDeployStartDock': return D[s.name](b);
                case 'shipHasOpenableDockDialog': case 'findPendingFlightsForCarrier': return D[s.name](a);
                case 'hangarFreeBoxes': { const h = sysOf(s.a, s.sys); return h ? D[s.name](h, s.reclaim) : null; }
                case 'distributeFlightAcrossHangars': return a && b ? D[s.name](a, b, s.reclaim, s.extra) : null;
                case 'planFlightsIntoCarrier': return D[s.name](a, s.list.map(unit));
                case 'refreshAllHangarTooltips': case 'refreshDeploymentUIForDeployStart': case 'refreshFiringHangarTooltips': return G[s.name]();
                case 'selectShipInDeploymentPhase': return G[s.name](b);
                default: return D[s.name](a, b); // the (carrier, unit) pairs, and arrivesOnSameTurn
            }
        });
        results.push([s.name, res]);
    }
    return results;
}

const STATS: Record<string, number> = {};
describe('DeploymentDock', () => {
    afterAll(() => { if (process.env.HANGAR_STATS) console.log(Object.entries(STATS).sort().map((e) => e.join(' ')).join('\n')); });
    afterEach(() => {
        for (const name of ['HangarShared', 'DeploymentDock', 'gamedata', 'shipManager', 'webglScene', 'validateAllDeploymentGlobal', '_deploymentSprites', ...DOCK_GLOBALS]) {
            delete (window as unknown as Record<string, unknown>)[name];
        }
    });

    it('has the same functions, in the same order, and the same globals', () => {
        const fleet = makeFleet(1);
        const legacy = createLegacyWorld([HANGAR_FILE, DOCK_FILE], stubs(fleet, [], String));
        loadPortedFiles([HANGAR_FILE, DOCK_FILE], window);
        const TS_ONLY = ['shipHasUndockableDeployDocks', 'carrierAcceptsFlightDeployDock'];
        expect(Object.keys(window.DeploymentDock).filter((k) => !TS_ONLY.includes(k))).toEqual(Object.keys(legacy.DeploymentDock));
        expect(DOCK_GLOBALS.map((n) => (window as Any)[n].name)).toEqual(DOCK_GLOBALS.map((n) => legacy[n].name));
    });

    it('counts a partial order against custom-fighter and category caps by its count', () => {
        // Carrier 1 is outfitted for 4 Wraiths and 4 "psi drones"; one craft of each 3-craft flight 2/4 is
        // already queued (count 1). So 3 more fit for flights 3/5, and only if the queued slice counts as 1, not 3.
        const fleet = (): Fleet => {
            const carrier = { id: 1, name: 'C', slot: 1, userid: 1, shipSizeClass: 3, customFighter: { Wraith: 4 }, fighters: { Normal: 6, 'Psi Drones': 4 },
                systems: [{ id: 101, name: 'hangar', maxhealth: 12, hangarType: 'normal', pendingDeployStartOrders: [{ flightId: 2, count: 1 }] },
                    { id: 102, name: 'hangar', maxhealth: 12, hangarType: 'psi drones', pendingDeployStartOrders: [{ flightId: 4, count: 1 }] }] };
            const f = (id: number, extra: object) => ({ id, name: `F${id}`, flight: true, slot: 1, userid: 1, flightSize: 3, unitSize: 1, jinkinglimit: 8, ...extra });
            const ships = [carrier, f(2, { customFtrName: 'Wraith' }), f(3, { customFtrName: 'Wraith' }), f(4, { hangarRequired: 'psi drones' }), f(5, { hangarRequired: 'psi drones' })];
            const all = Object.fromEntries(ships.map((x) => [x.id, 1]));
            return { ships, turn: 3, deployed: all, placed: { ...Object.fromEntries(ships.map((x) => [x.id, 3])) }, pos: Object.fromEntries(ships.map((x) => [x.id, { q: 1, r: 1 }])), destroyedSystems: new Set(), destroyed: new Set() };
        };
        const run = (D: Any, fl: Fleet) => [3, 5].flatMap((id) => [toPlain(D.eligibleHangarsForFlight(fl.ships[0], fl.ships.find((x) => x.id === id))),
            toPlain(D.distributeFlightAcrossHangars(fl.ships[0], fl.ships.find((x) => x.id === id)))]);
        const lf = fleet();
        const legacy = createLegacyWorld([HANGAR_FILE, DOCK_FILE], stubs(lf, [], String));
        const tf = fleet();
        Object.assign(window, stubs(tf, [], String));
        loadPortedFiles([HANGAR_FILE, DOCK_FILE], window);
        const expected = run(legacy.DeploymentDock, lf);
        expect(expected.every((x: Any) => x.length > 0), JSON.stringify(expected)).toBe(true); // they fit
        expect(run(window.DeploymentDock, tf)).toEqual(expected);
    });

    it('makes the same changes and calls over seeded fleets and call sequences', () => {
        const tag = (v: unknown) => (v && typeof v === 'object' ? (v as Any).id : v);
        let totalOk = 0, queued = 0, planned = 0;
        for (let seed = 1; seed <= 60; seed++) {
            const steps = ops(seed * 7, 160);
            const turn = seed % 10 === 0 ? 4 : seed % 10 === 5 ? 5 : 3;

            const legacyFleet = { ...makeFleet(seed), turn };
            const legacyLog: unknown[] = [];
            const legacy: LegacyWorld = createLegacyWorld([HANGAR_FILE, DOCK_FILE], stubs(legacyFleet, legacyLog, tag));
            const legacyResults = runOps(legacy.DeploymentDock, legacy, legacyFleet, steps, legacyLog);

            const tsFleet = { ...makeFleet(seed), turn };
            const tsLog: unknown[] = [];
            Object.assign(window, stubs(tsFleet, tsLog, tag));
            loadPortedFiles([HANGAR_FILE, DOCK_FILE], window);
            const tsResults = runOps(window.DeploymentDock, window, tsFleet, steps, tsLog);

            for (let i = 0; i < steps.length; i++) expect(tsResults[i], `seed ${seed}, step ${i}`).toEqual(legacyResults[i]);
            const withoutRePlacement = (log: unknown[]) => toPlain(log.filter((e) => !(Array.isArray(e) && e[0] === 'movement.deploy'))); // see the header
            expect(withoutRePlacement(tsLog), `seed ${seed} log`).toEqual(withoutRePlacement(legacyLog));
            expect(toPlain(tsFleet.ships), `seed ${seed} fleet`).toEqual(toPlain(legacyFleet.ships));

            for (const x of legacyResults as Any[]) { const k = x[0] + ':' + ('threw' in x[1] ? 'threw' : JSON.stringify(x[1].ok)?.slice(0, 20)); STATS[k] = (STATS[k] || 0) + 1; }
            totalOk += legacyResults.filter((x: Any) => 'ok' in x[1]).length;
            queued += legacyResults.filter((x: Any) => /^queue/.test(x[0]) && x[1].ok && x[1].ok !== null).length;
            planned += legacyResults.filter((x: Any) => (x[0] === 'distributeFlightAcrossHangars' || x[0] === 'planFlightsIntoCarrier') && Array.isArray(x[1].ok) && x[1].ok.length > 0).length;
        }
        // Guards: mostly real answers, and the queueing and planning paths succeed often.
        expect(totalOk).toBeGreaterThan(60 * 160 * 0.9);
        expect(queued).toBeGreaterThan(120);
        expect(planned).toBeGreaterThan(120);
        expect(STATS['carrierAcceptsBayShipDeployDock:true']).toBeGreaterThan(10);
        expect(STATS['carrierAcceptsLcvDeployDock:true']).toBeGreaterThan(10);
    });
});
