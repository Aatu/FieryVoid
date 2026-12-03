/**
 * Legacy vs TS: client/UI/confirm.js, part C (legacy line 3750 to the end): hangarLaunchNoSplit, shadowFighterBomb,
 * hangarDock, hangarRecover, hangarDeployDockCarrierPicker, lcvDeployDockCarrierPicker, hangarDeployDock and
 * hBlasterTransferList.
 *
 * confirm.js is loaded for real in a sandbox (legacy) and createConfirm() builds the TS object; each world publishes
 * its own object as that world's `confirm` (the dialogs call themselves as `confirm.`/`window.confirm.`). The section
 * builders of other parts (append{Lcv,BayShip}{Launch,Recover,DeployDock}Section) are replaced in both worlds by the
 * same logging fakes (seeded count / overflow / selected bays; their refit() asks the dialog's fighterClaim, and a
 * step can toggle a bay and fire the dialog's onChange). warning and setDialogRowBlocked stay real.
 *
 * Collaborators answer from each world's own copy of the same seeded fixture, logging every call: gamedata (ships,
 * getShip, isEnemy, isDefaultShuttleEntry), shipManager (systems.isDestroyed, criticals.isCutOffFighter, isDestroyed -
 * absent in some seeds), weaponManager (calculateHitChange, isOnWeaponArc; absent in some seeds: the bare-global
 * ReferenceError path), mathlib (hexFacingToAngle, getDistanceBetweenShipsInHex), the REAL ported HangarShared
 * (wrapped to log), the hangar helpers (findEligibleCarriersForDock, findEligibleFlightsForDocking,
 * flightRegeneratesWhileDocked, flightFullRosterCount, hangarUsedBoxesOnBay, refreshFiringHangarTooltips,
 * isLCVRailSystem, lcvRailLabel, refreshDeploymentUIForDeployStart, selectShipInDeploymentPhase; several absent in some
 * seeds), DeploymentDock (full / partial / absent) and alert.
 *
 * The page's real jQuery (fx off) and the jsdom DOM are shared. Each seed opens ~16 dialogs with seeded arguments and
 * drives seeded interactions on the built DOM (amount inputs with input/change/keyup, split checkboxes, add/remove
 * flight links, hangar and direction selects, chain lock-in / remove, carrier buttons, section toggles, OK / cancel).
 * After every step: the result (or thrown error), the call log, document.body's HTML and every ship's hangar orders.
 */
import { describe, expect, it } from 'vitest';
import { createConfirm } from '../../source/public/client-ts/UI/confirm';
import { createHangarShared } from '../../source/public/client-ts/hangarShared';
import { createLegacyWorld, loadJQuery } from './support/legacyWorld';
import { outcome, toPlain } from './support/plain';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

loadJQuery();
const $: Any = (window as Any).jQuery;
$.fx.off = true;

interface Env { log: unknown[] }
let active: Env = { log: [] };
const note = (name: string, args: unknown[]) => { active.log.push([name, summarise(args)]); };
const fn = (name: string, impl: (...a: Any[]) => unknown) =>
    ({ [name]: function (...args: Any[]) { note(name, args); return impl(...args); } })[name]!;
const hash = (...xs: number[]) => { let h = 2166136261; for (const x of xs) { h ^= (x | 0); h = Math.imul(h, 16777619); } return h >>> 0; };

const MY_KEYS = ['hangarLaunchNoSplit', 'shadowFighterBomb', 'hangarDock', 'hangarRecover', 'hangarDeployDockCarrierPicker',
    'lcvDeployDockCarrierPicker', 'hangarDeployDock', 'hBlasterTransferList'];
const FAMILY = ['hangar', 'catapult', 'fighterRail'];
const isFam = (s: Any) => !!(s && FAMILY.includes(s.name));
const LOCS: Any[] = [0, 1, 2, 3, 31, 4, 42, 5, '1', 3, 0];

interface Spec { seed: number; roomy: boolean; wm: 'full' | 'absent'; helpers: boolean; finders: boolean; dd: 'full' | 'partial' | 'absent'; smIsDestroyed: boolean }

function makeFixture(seed: number, roomy = false) {
    const R = createRandom(seed);
    let sysId = 100;
    const flights: Any[] = [];
    const nF = R.int(3, 7);
    for (let i = 0; i < nF; i++) {
        const size = R.pick([1, 2, 3, 4, 6, 6, 9, 12]);
        const f: Any = {
            id: 10 + i, name: R.pick(['Alpha', 'Beta', 'Gamma', 'Delta']) + ' ' + i, flight: true, team: 1,
            shipClass: R.pick(['Thunderbolt', 'Starfury', 'Warrior', 'Sentri']), phpclass: R.pick(['Thunderbolt', 'Starfury', 'Warrior']),
            flightSize: R.pick<Any>([size, size, size, String(size), undefined]), unitSize: R.pick<Any>([undefined, 1, 1, 0.5, 2, '0.5']),
            jinkinglimit: R.pick([6, 8, 10, 99]), fxRegen: R.chance(0.25), fxRoster: size + R.pick([0, 0, 2, 3]),
            fxHex: R.int(0, 4), fxDestroyed: R.chance(0.05),
            systems: Array.from({ length: size }, () => ({ id: sysId++, name: 'fighter', fxDestroyed: R.chance(0.15), fxCutOff: R.chance(0.08) }))
        };
        if (R.chance(0.5)) f.customFtrName = R.pick(['Ace', 'Raptor']);
        if (R.chance(0.3)) f.dockRegeneration = R.pick<Any>([0, 3, '4']);
        if (R.chance(0.05)) f.systems = null;
        flights.push(f);
    }
    const flightIds = flights.map((f) => f.id);

    const makeSystem = (kind: string): Any => {
        if (kind === 'null') return null;
        if (kind === 'laser') return { id: sysId++, name: 'laser' };
        if (kind === 'collar') return { id: sysId++, name: 'dockingCollar', fxOccupied: R.chance(0.3), pendingLcvDeployStartOrders: R.chance(0.15) ? [{ shipId: 77 }] : [] };
        const h: Any = {
            id: R.chance(0.04) ? String(sysId++) : sysId++, name: kind === 'cat' ? 'catapult' : kind === 'rail' ? 'fighterRail' : 'hangar',
            location: R.pick(LOCS),
            maxhealth: kind === 'cat' ? R.pick([1, 2, 3]) : kind === 'rail' ? R.pick<Any>([3, 6, '6']) : R.pick<Any>([2, 6, 12, 18, '12', 0, 9]),
            output: R.pick<Any>([0, 1, 2, 3, 4, 6, 12, 12, 20, 20, '3', undefined]), launchedThisTurn: R.pick<Any>([0, 0, 0, 1, undefined, '1']),
            landedThisTurn: R.pick<Any>([0, 0, 0, 2, undefined]), fxDestroyed: R.chance(0.08), fxUsed: R.pick([0, 0, 1, 2.5, 4, 6])
        };
        if (roomy && kind !== 'cat') { h.maxhealth = 30; h.output = 30; h.fxUsed = 0; h.launchedThisTurn = 0; }
        if (kind === 'cat' && R.chance(0.4)) { h.name = 'hangar'; h.isCatapult = true; }
        if (kind === 'rail' && R.chance(0.3)) { h.name = 'hangar'; h.isRail = true; }
        if (kind === 'bay') { h.isDockingBay = true; if (R.chance(0.3)) h.shipsDocked = [{ boxes: 2 }]; if (R.chance(0.15)) h.pendingBayShipDeployStartOrders = [{ shipId: 70 }]; }
        if (kind === 'shadow') h.isShadowHangar = true;
        if (R.chance(0.35)) h.directions = R.pick<Any>([[0], [2], [0, 3], [1, 2, '4'], [], [5, 1]]);
        if (R.chance(0.15)) h.damage = [{ damage: R.int(1, 5), armour: R.int(0, 2) }];
        if (R.chance(0.1)) h.allowedFighterClasses = ['Starfury'];
        if (R.chance(0.1)) h.hangarType = R.pick(['heavy', 'medium', 'fighters']);
        return h;
    };

    const carriers: Any[] = [];
    const nC = R.int(2, 3);
    for (let c = 0; c < nC; c++) {
        const ship: Any = { id: 1 + c, name: R.pick(['Omega', 'Avioki', 'Hyperion', 'Poseidon']) + ' ' + c, team: 1, fxHex: R.int(0, 4), shipSizeClass: 3, systems: [] };
        if (R.chance(0.6)) ship.customFighter = { Ace: R.pick<Any>([0, 2, 6, 12, '3']), Raptor: R.pick([2, 3, 12]) };
        const kinds = [R.pick(['hangar', 'cat', 'rail']), ...Array.from({ length: R.int(1, 6) },
            () => R.pick(['hangar', 'hangar', 'cat', 'cat', 'cat', 'rail', 'rail', 'bay', 'shadow', 'laser', 'null', 'collar', 'collar']))];
        if (R.chance(0.5)) kinds.push('collar');
        for (const kind of kinds) ship.systems.push(makeSystem(kind));
        carriers.push(ship);
    }

    const entryFor = (h: Any, sibs: Any[]): Any => {
        if (R.chance(0.015)) return null;
        const cat = h.isCatapult || h.name === 'catapult';
        const e: Any = {
            dockedFlightId: cat ? R.pick<Any>([0, undefined, R.pick(flightIds)]) : R.chance(0.55)
                ? R.pick<Any>([...flightIds, 900 + R.int(0, 9), String(R.pick(flightIds))]) : R.pick<Any>([0, undefined, '0', -1]),
            phpclass: R.pick<Any>(['Thunderbolt', 'Shuttle', 'NaviShuttle', 'BreachingPod', 'SHFighter', 'Super HeavyX', undefined, 'Shuttle', 'Shuttle']),
            name: R.pick<Any>([undefined, 'Shuttle Group', 'Hawk', 'Ram <b>']),
            flightSize: cat ? 1 : R.pick<Any>([1, 2, 3, 6, '4', undefined, 9, 12, 2, 4]),
            fxDefaultShuttle: R.chance(0.6)
        };
        if (R.chance(0.3)) e.boxesPerCraft = R.pick<Any>([1, 0.5, '2', 0, 'x']);
        if (R.chance(0.1)) e.cannotLaunch = true;
        if (R.chance(0.25)) e.customFtrName = R.pick(['Ace', 'Raptor']);
        if (!cat && R.chance(0.3)) {
            e.occupancy = [{ systemId: h.id, boxes: R.pick<Any>([1, 2, 3, 6, '4']) }];
            if (R.chance(0.7)) e.occupancy.push({ systemId: String(R.pick(sibs).id), boxes: R.pick<Any>([0, 2, 3, 6, undefined]) });
        }
        return e;
    };
    for (const c of carriers) {
        const sibs = c.systems.filter(isFam);
        for (const h of sibs) {
            const cat = h.isCatapult || h.name === 'catapult';
            if (!R.chance(0.08)) h.hangarUsage = Array.from({ length: cat ? R.pick([0, 1, 1, 1, 2]) : R.pick([0, 1, 1, 2, 2, 3]) }, () => entryFor(h, sibs));
            if (R.chance(roomy ? 0.6 : 0.4) && !(roomy && cat)) h.pendingDockOrders = Array.from({ length: R.int(1, 2) }, () => ({ flightId: R.pick<Any>([...flightIds, String(R.pick(flightIds)), 99]), count: R.pick<Any>([0, 1, 2, 3, '2', 6]) }));
            if (!roomy && R.chance(0.35)) {
                h.pendingLaunchOrders = Array.from({ length: R.int(1, 2) }, () => {
                    if (R.chance(0.02)) return null;
                    const e: Any = (Array.isArray(h.hangarUsage) && h.hangarUsage.length && R.pick(h.hangarUsage)) || {};
                    const o: Any = { phpclass: e.phpclass, size: R.pick<Any>([1, 2, 3, '2', 6]) };
                    if (parseInt(e.dockedFlightId || 0, 10) > 0) o.dockedFlightId = e.dockedFlightId;
                    if (R.chance(0.4)) o.direction = R.pick<Any>([0, 2, 3, '4', 5]);
                    return o;
                });
            }
            if (R.chance(0.3)) {
                h.pendingDeployStartOrders = Array.from({ length: R.int(1, 2) }, () => {
                    const o: Any = { flightId: R.pick<Any>([...flightIds, String(R.pick(flightIds))]) };
                    if (R.chance(0.4)) o.count = R.pick<Any>([0, 2, '3', null]);
                    return o;
                });
            }
        }
    }
    for (const f of flights) if (R.chance(0.3)) f.pendingDeployDock = { carrierId: 1, hangarId: 100 };

    const enemies = Array.from({ length: R.int(2, 6) }, (_, i) => ({
        id: 50 + i, name: R.pick(['Enemy', 'Foe <i>', 'Raider']) + ' ' + i, team: R.pick([2, 2, 2, 1]),
        shipSizeClass: R.pick<Any>([0, 1, 2, 3, '2', undefined, 3]), fxHex: R.int(0, 3), fxInArc: R.chance(0.8),
        destroyed: R.chance(0.08), fxDestroyed: R.chance(0.08),
        fxHit: R.pick<Any>([{ hitChance: 55.4 }, { hitChance: -10 }, 120.6, '45.5', null, 'x', { hitChance: 'abc' }, { hitChance: 72.5 }])
    }));

    const ships: Any[] = [...carriers, ...flights, ...enemies];
    for (let i = ships.length - 1; i > 0; i--) { const j = R.int(0, i); [ships[i], ships[j]] = [ships[j], ships[i]]; }
    if (R.chance(0.2)) ships.splice(R.int(0, ships.length), 0, null);

    const dockHangars = (c: Any) => c.systems.filter((s: Any) => isFam(s) && !s.isShadowHangar);
    const tables: Any = { dockCarriers: {}, recover: {}, pending: {}, elig: {}, distribute: {} };
    for (const f of flights) {
        tables.dockCarriers[f.id] = carriers.filter(() => R.chance(0.6)).map((c) => ({
            ship: c, hangars: dockHangars(c).filter(() => R.chance(0.7)).map((h: Any) => ({ hangar: h, capacity: R.pick([0, 1, 2, 3, 6, 12]) })),
            redlineExcess: R.pick<Any>([undefined, 0, 0, 3, 25, '2'])
        }));
    }
    for (const c of carriers) {
        const noRecover = R.chance(0.25);
        tables.recover[c.id] = flights.filter(() => !noRecover && R.chance(0.6)).map((f) => ({
            flight: f, hangars: dockHangars(c).filter((h: Any) => R.chance(0.45) && (!(h.isCatapult || h.name === 'catapult') || R.chance(0.2))).map((h: Any) => ({ hangar: h, capacity: R.pick([1, 3, 6, 12]) })),
            combinedFit: R.chance(0.6),
            redlineExcess: ([undefined, 0, 3, 25, '2'] as Any[])[(f.id + c.id) % 5] // not drawn from R: keeps every seeded fixture as it was
        }));
        const noPending = R.chance(0.3);
        tables.pending[c.id] = flights.filter(() => !noPending && R.chance(0.5));
        for (const f of flights) {
            tables.elig[`${c.id}:${f.id}`] = dockHangars(c).filter(() => R.chance(0.4)).map((h: Any) => ({ hangar: h, capacity: R.pick([1, 3, 6, 12]) }));
            const dh = dockHangars(c);
            tables.distribute[`${c.id}:${f.id}`] = (R.chance(0.6) && dh.length) ? Array.from({ length: R.int(1, 2) }, () => ({ hangar: R.pick(dh), count: R.pick([1, 2, 3, 6]) })) : [];
        }
    }
    return { carriers, flights, enemies, ships, tables };
}
type Fixture = ReturnType<typeof makeFixture>;

// Section builders from other parts of confirm.js, the same logging fake in both worlds.
interface WorldState { sections: Any[]; calls: number; perStep: number }
function installSections(C: Any, spec: Spec, ws: WorldState) {
    const mk = (kind: string, container: Any, carrier: Any, opts?: Any) => {
        const k = ++ws.calls;
        const h = hash(spec.seed, k, kind.length, carrier ? Number(carrier.id) : -1);
        note('section.' + kind, [container, carrier, opts ? Object.keys(opts) : null]);
        $('<div class="fakeSection" data-kind="' + kind + '">' + kind + ' #' + k + '</div>').appendTo(container);
        const bays = ((carrier && carrier.systems) || []).filter((s: Any) => s && (s.isDockingBay || s.name === 'hangar' || s.name === 'fighterRail'));
        const selected: Any = {};
        bays.forEach((b: Any, i: number) => { if (((h >> (i * 2)) & 3) < 2) selected[b.id] = true; });
        const lcv = kind.startsWith('Lcv');
        const sec: Any = {
            count: h % 2 === 0 ? 0 : h % 5,
            // A split row clamped by refitBayConflicts kept its sub-inputs' total, so updateBudgets and
            // refitBayConflicts called each other until the stack ran out (fixed: fixes.confirm.test.ts); kept as a
            // guard so a runaway stops at the same call in both worlds.
            selectedBayIds: fn('section.selectedBayIds', () => {
                if (++ws.perStep > 200) throw new Error('runaway refit loop');
                return { ...selected };
            }),
            hasOverflow: fn('section.hasOverflow', () => sec.fxOverflow),
            commit: fn('section.commit', () => undefined),
            refit: fn('section.refit', () => {
                if (opts && opts.fighterClaim) bays.forEach((b: Any) => note('fighterClaim', [b.id, opts.fighterClaim(b)]));
            })
        };
        Object.defineProperty(sec, 'fxOverflow', { value: lcv ? (h % 7 === 0) : (h % 6 === 0 ? 'Bay says no' : null), writable: true, enumerable: false });
        Object.defineProperty(sec, 'fxToggle', {
            enumerable: false, value: (i: number) => {
                if (i === 7) { sec.fxOverflow = lcv ? !sec.fxOverflow : (sec.fxOverflow ? null : 'Bay toggled no'); return 'overflow'; }
                if (!bays.length) return 'none';
                if (i === 6) { bays.forEach((b: Any) => { selected[b.id] = true; }); if (opts && opts.onChange) opts.onChange(); return 'all'; }
                const b = bays[i % bays.length];
                if (selected[b.id]) delete selected[b.id]; else selected[b.id] = true;
                if (opts && opts.onChange) opts.onChange();
                return b.id;
            }
        });
        if (kind === 'LcvLaunch' && h % 5 === 0) delete sec.commit;
        if (kind === 'LcvRecover' && h % 5 === 0) delete sec.hasOverflow;
        ws.sections.push(sec);
        return sec;
    };
    C.appendLcvLaunchSection = function appendLcvLaunchSection(c: Any, carrier: Any) { return mk('LcvLaunch', c, carrier); };
    C.appendBayShipLaunchSection = function appendBayShipLaunchSection(c: Any, carrier: Any, opts: Any) { return mk('BayLaunch', c, carrier, opts); };
    C.appendLcvRecoverSection = function appendLcvRecoverSection(c: Any, carrier: Any) { return mk('LcvRecover', c, carrier); };
    C.appendBayShipRecoverSection = function appendBayShipRecoverSection(c: Any, carrier: Any, opts: Any) { return mk('BayRecover', c, carrier, opts); };
    C.appendLcvDeployDockSection = function appendLcvDeployDockSection(c: Any, carrier: Any) { return mk('LcvDeploy', c, carrier); };
    C.appendBayShipDeployDockSection = function appendBayShipDeployDockSection(c: Any, carrier: Any, opts: Any) { return mk('BayDeploy', c, carrier, opts); };
}

function makeGlobals(fx: Fixture, spec: Spec, removeGlobal: (name: string) => void) {
    const ships = fx.ships;
    const gamedata: Any = {
        ships,
        getShip: fn('gamedata.getShip', (id: Any) => ships.find((s: Any) => s && s.id == id) ?? null),
        isEnemy: fn('gamedata.isEnemy', (a: Any, b: Any) => a.team != b.team),
        isDefaultShuttleEntry: fn('gamedata.isDefaultShuttleEntry', (e: Any) => e.fxDefaultShuttle)
    };
    const shipManager: Any = {
        systems: { isDestroyed: fn('shipManager.systems.isDestroyed', (_s: Any, sys: Any) => !!sys.fxDestroyed) },
        criticals: { isCutOffFighter: fn('shipManager.criticals.isCutOffFighter', (f: Any) => !!f.fxCutOff) }
    };
    if (spec.smIsDestroyed) shipManager.isDestroyed = fn('shipManager.isDestroyed', (s: Any) => !!s.fxDestroyed);
    const mathlib = {
        hexFacingToAngle: fn('mathlib.hexFacingToAngle', (d: Any) => d * 60),
        getDistanceBetweenShipsInHex: fn('mathlib.getDistanceBetweenShipsInHex', (a: Any, c: Any) => {
            const d = Math.abs(a.fxHex - c.fxHex);
            if ((a.id + c.id) % 11 === 0) return 'x';
            return (d === 1 && (a.id + c.id) % 2) ? '1' : d;
        })
    };
    const realHS: Any = createHangarShared();
    const HangarShared: Any = {};
    for (const k of Object.keys(realHS)) HangarShared[k] = typeof realHS[k] === 'function' ? fn('HangarShared.' + k, realHS[k]) : realHS[k];
    const fresh = (list: Any[]) => list.map((x: Any) => ({ ...x }));
    const T = fx.tables;
    const globals: Record<string, unknown> = {
        gamedata, shipManager, mathlib, HangarShared,
        alert: fn('alert', () => undefined),
        lcvRailLabel: fn('lcvRailLabel', (c: Any, r: Any) => 'LCV Rail ' + r.id + ' of ' + c.id)
    };
    if (spec.wm === 'full') {
        globals.weaponManager = {
            calculateHitChange: fn('weaponManager.calculateHitChange', (_s: Any, t: Any) => (t.fxHit !== undefined ? t.fxHit : { hitChance: (Number(t.id) * 7) % 90 })),
            isOnWeaponArc: fn('weaponManager.isOnWeaponArc', (_s: Any, c: Any) => c.fxInArc !== false)
        };
    }
    if (spec.finders) {
        globals.findEligibleCarriersForDock = fn('findEligibleCarriersForDock', (f: Any) =>
            (T.dockCarriers[f.id] || []).map((c: Any) => ({ ...c, hangars: fresh(c.hangars) })));
        globals.findEligibleFlightsForDocking = fn('findEligibleFlightsForDocking', (c: Any) =>
            (T.recover[c.id] || []).map((e: Any) => ({ ...e, hangars: fresh(e.hangars) })));
    }
    if (spec.helpers) {
        globals.flightRegeneratesWhileDocked = fn('flightRegeneratesWhileDocked', (f: Any) => !!f.fxRegen);
        globals.flightFullRosterCount = fn('flightFullRosterCount', (f: Any) => f.fxRoster);
        globals.hangarUsedBoxesOnBay = fn('hangarUsedBoxesOnBay', (_c: Any, s: Any) => s.fxUsed);
        globals.refreshFiringHangarTooltips = fn('refreshFiringHangarTooltips', () => undefined);
        globals.isLCVRailSystem = fn('isLCVRailSystem', (s: Any) => !!(s && s.name === 'dockingCollar'));
        globals.refreshDeploymentUIForDeployStart = fn('refreshDeploymentUIForDeployStart', () => undefined);
        globals.selectShipInDeploymentPhase = fn('selectShipInDeploymentPhase', () => undefined);
    }
    if (spec.dd !== 'absent') {
        const strip = (f: Any) => fx.carriers.forEach((c: Any) => c.systems.forEach((s: Any) => {
            if (s && Array.isArray(s.pendingDeployStartOrders)) s.pendingDeployStartOrders = s.pendingDeployStartOrders.filter((o: Any) => o.flightId != f.id);
        }));
        const DD: Any = {
            findPendingFlightsForCarrier: fn('DD.findPendingFlightsForCarrier', (c: Any) => (T.pending[c.id] || []).slice()),
            distributeFlightAcrossHangars: fn('DD.distributeFlightAcrossHangars', (c: Any, f: Any) => fresh(T.distribute[`${c.id}:${f.id}`] || [])),
            unqueueDeployStartDock: fn('DD.unqueueDeployStartDock', (f: Any) => { strip(f); f.pendingDeployDock = null; }),
            queueDeployStartDock: fn('DD.queueDeployStartDock', (c: Any, f: Any) => {
                const h = c.systems.find((s: Any) => isFam(s));
                if (h) { (h.pendingDeployStartOrders ||= []).push({ flightId: f.id, count: 1 }); f.pendingDeployDock = { carrierId: c.id, hangarId: h.id }; }
            }),
            autoQueueDockOnCarrier: fn('DD.autoQueueDockOnCarrier', (c: Any, f: Any) => (c.id + f.id) % 3 !== 0),
            queueLcvDeployDock: fn('DD.queueLcvDeployDock', (_c: Any, _l: Any, r: Any) => r.id % 2 === 0),
            freeLcvDeployRails: fn('DD.freeLcvDeployRails', (c: Any) => c.systems.filter((s: Any) => s && s.name === 'dockingCollar' && !s.fxOccupied))
        };
        if (spec.dd === 'full') DD.eligibleHangarsForFlight = fn('DD.eligibleHangarsForFlight', (c: Any, f: Any) => fresh(T.elig[`${c.id}:${f.id}`] || []));
        else delete DD.queueLcvDeployDock;
        globals.DeploymentDock = DD;
    }
    void removeGlobal;
    return globals;
}

const NUM_VALUES: Any[] = [0, 1, 2, 3, 4, 5, 6, 9, 13, -1, '', '2', 0, 1, 1, 2];
const CLICK_SEL = '.confirm .launchSplitAddFlight, .confirm .launchSplitRemove, .confirm .bombAddFlight, .confirm .bombRemoveFlight, '
    + '.confirm .hBlasterAvailRow, .confirm .hBlasterRemove:not(.hBlasterRemoveSpacer), .confirm .name-value-button-ally';
const FINISH_SEL = '.confirm .confirmok, .confirm .confirmcancel, .confirm .hBlasterBtn';
const METHODS = ['hangarLaunchNoSplit', 'hangarLaunchNoSplit', 'hangarLaunchNoSplit', 'hangarLaunchNoSplit', 'hangarRecover', 'hangarRecover', 'hangarRecover',
    'hangarDeployDock', 'hangarDeployDock', 'hangarDeployDock', 'hangarDock', 'hangarDock', 'hangarDock', 'shadowFighterBomb', 'shadowFighterBomb',
    'hBlasterTransferList', 'hBlasterTransferList', 'hBlasterTransferList', 'hangarDeployDockCarrierPicker', 'lcvDeployDockCarrierPicker', 'lcvDeployDockCarrierPicker',
    'hangarDeployDock', 'hangarLaunchNoSplit'];

function argsFor(m: string, R: ReturnType<typeof createRandom>, fx: Fixture): Any[] {
    const C = R.pick(fx.carriers);
    const callback = function callback(r: Any) { note('callback', [r]); };
    switch (m) {
        case 'hangarLaunchNoSplit': {
            const fam = C.systems.filter(isFam);
            if (R.chance(0.7)) {
                const all = fam.filter((s: Any) => !s.isShadowHangar);
                const occ: Any = {};
                all.forEach((h: Any) => Array.isArray(h.hangarUsage) && h.hangarUsage.forEach((e: Any) => e && Array.isArray(e.occupancy)
                    && e.occupancy.forEach((o: Any) => { occ[parseInt(o.systemId, 10)] = true; })));
                return [C, all.filter((h: Any) => (Array.isArray(h.hangarUsage) && h.hangarUsage.length > 0) || occ[parseInt(h.id, 10)])];
            }
            return [C, fam.filter(() => R.chance(0.7))];
        }
        case 'shadowFighterBomb': {
            const pool = R.pick<Any>([0, 1, 3, 6, 7, 15, 24, '12', 'x', -2, 9, 13]);
            const cap = R.pick<Any>([9, 6, '9', 0, undefined, 3, 9]);
            if (R.chance(0.15)) return [C, pool, cap, callback];
            return [C, pool, cap, R.pick<Any>([6, undefined, null, 4, 12, '3', 6]), callback];
        }
        case 'hangarDock': return [R.chance(0.08) ? R.pick<Any>([null, C]) : R.pick(fx.flights)];
        case 'hangarRecover': return [R.chance(0.04) ? null : C];
        case 'hangarDeployDock': return [R.chance(0.04) ? null : C];
        case 'hangarDeployDockCarrierPicker': {
            const f = R.pick(fx.flights);
            const list = (fx.tables.dockCarriers[f.id] || []).map((c: Any) => ({ ship: c.ship, hangars: c.hangars.map((h: Any) => ({ ...h })) }));
            return [R.chance(0.05) ? null : f, R.chance(0.08) ? 'x' : list];
        }
        case 'lcvDeployDockCarrierPicker': {
            const lcv = R.pick<Any>([...fx.enemies, ...fx.flights]);
            return [lcv, fx.carriers.filter(() => R.chance(0.7)).map((c: Any) => ({ ship: c, free: R.int(0, 2) }))];
        }
        default: {
            const ids = fx.enemies.map((e: Any) => e.id);
            const preselect = R.pick<Any>([undefined, null, 'Q', 'Q', 'Q', { queue: 'x', initialOnStructure: true }, { initialOnStructure: 1 }]);
            const pre = preselect === 'Q' ? {
                queue: Array.from({ length: R.int(1, 4) }, () => ({ shipid: R.pick<Any>([...ids, String(R.pick(ids))]), transferOnStructure: R.chance(0.5) })),
                initialOnStructure: R.chance(0.5)
            } : preselect;
            const lock = R.pick<Any>([undefined, undefined, undefined, { locked: true, holderName: 'Blaster #2' }, { locked: true }, { locked: false }]);
            const opts = R.pick<Any>([undefined, { showWeaponId: true }, { showWeaponId: false }]);
            const weapon = R.pick<Any>([{ id: 999, name: 'hBlaster' }, { id: 0, name: 'hBlaster' }, { name: 'hBlaster' }]);
            return [C, weapon, R.pick(fx.enemies), callback, pre, lock, opts];
        }
    }
}

function stateOf(fx: Fixture) {
    const keys = ['pendingDockOrders', 'pendingDockOrdersDirty', 'pendingLaunchOrders', 'pendingLaunchOrdersDirty', 'pendingDeployStartOrders',
        'pendingDeployStartOrdersDirty', 'hangarUsage'];
    return JSON.stringify(toPlain(fx.ships.filter(Boolean).map((s: Any) => ({
        id: s.id, pdd: s.pendingDeployDock,
        sys: (Array.isArray(s.systems) ? s.systems : []).map((y: Any) => y && Object.fromEntries(keys.filter((k) => k in y).map((k) => [k, y[k]])))
    }))));
}

function runSteps(C: Any, fx: Fixture, spec: Spec, env: Env, ws: WorldState) {
    const R = createRandom(spec.seed * 31 + 7);
    // checkbox states too: `.prop('checked')` (the blaster chain's "on structure" boxes) is not in innerHTML
    const checked = () => (Array.from(document.querySelectorAll('input[type=checkbox]')) as HTMLInputElement[]).map((x) => x.checked);
    const record = (what: unknown, out: unknown) => { env.log.push(['step', what, out, document.body.innerHTML, stateOf(fx), checked()]); ws.perStep = 0; };
    const q = (sel: string) => Array.from(document.querySelectorAll(sel)) as Any[];
    const act = () => {
        const nums = q('.confirm input[type=number]');
        const checks = q('.confirm input[type=checkbox]');
        const selects = q('.confirm select');
        const clicks = q(CLICK_SEL);
        const finish = q(FINISH_SEL);
        const cats: string[] = [];
        if (nums.length) cats.push('num', 'num', 'num', 'num');
        if (checks.length) cats.push('check', 'check', 'check');
        if (selects.length) cats.push('select', 'select');
        if (clicks.length) cats.push('click', 'click', 'click');
        if (ws.sections.length) cats.push('toggle', 'toggle');
        if (finish.length && R.chance(0.5)) cats.push('finish');
        if (!cats.length || !q('.confirm').length) return false;
        const cat = R.pick(cats);
        if (cat === 'num') {
            const i = R.int(0, nums.length - 1);
            const el = nums[i];
            const max = el.getAttribute('max');
            const v = (R.chance(0.3) && max != null) ? String(parseInt(max, 10) + R.pick([0, 0, 1, -1])) : R.pick(NUM_VALUES);
            const evt = R.pick(['input', 'change', 'keyup']);
            record(['num', i, v, evt], outcome(() => { $(el).val(v).trigger(evt); }));
        } else if (cat === 'check') {
            const i = R.int(0, checks.length - 1);
            record(['check', i], outcome(() => { checks[i].click(); }));
        } else if (cat === 'select') {
            const i = R.int(0, selects.length - 1);
            const el = selects[i];
            const o = R.int(0, Math.max(0, el.options.length - 1));
            record(['select', i, o], outcome(() => { if (el.options.length) el.value = el.options[o].value; $(el).trigger('change'); }));
        } else if (cat === 'click') {
            const i = R.int(0, clicks.length - 1);
            record(['click', i, clicks[i].className], outcome(() => { $(clicks[i]).trigger('click'); }));
        } else if (cat === 'toggle') {
            const s = ws.sections[R.int(0, ws.sections.length - 1)];
            const i = R.int(0, 7);
            record(['toggle', i], outcome(() => s.fxToggle(i)));
        } else {
            const i = R.int(0, finish.length - 1);
            record(['finish', i, finish[i].className], outcome(() => { $(finish[i]).trigger('click'); }));
        }
        return true;
    };

    for (let session = 0; session < 24; session++) {
        if (!R.chance(0.15)) document.body.innerHTML = '';
        ws.sections = [];
        const m = R.pick(METHODS);
        const args = argsFor(m, R, fx);
        record(['open', m, summarise(args)], outcome(() => C[m](...args)));
        const n = R.int(3, 20);
        for (let a = 0; a < n; a++) if (!act()) break;
        if (q('.confirm').length) {
            const roll = R.next();
            const ok = q('.confirm .confirmok, .confirm .hBlasterConfirm')[0];
            if (roll < 0.7 && ok) record(['ok'], outcome(() => { $(ok).trigger('click'); }));
            else if (roll < 0.85) record(['cancel'], outcome(() => { $(q('.confirm .confirmcancel, .confirm .hBlasterCancel')[0]).trigger('click'); }));
        }
        if (q('.confirm .confirmok').length && R.chance(0.5)) record(['ok2'], outcome(() => { $(q('.confirm .confirmok')[0]).trigger('click'); }));
    }
}

interface Result { log: unknown[]; shape: unknown }
const shapeOf = (C: Any) => MY_KEYS.map((k) => [k, typeof C[k], C[k] && C[k].name, C[k] && C[k].length]);

function runLegacy(spec: Spec): Result {
    const fx = makeFixture(spec.seed, spec.roomy);
    const env: Env = { log: [] };
    active = env;
    document.body.innerHTML = '';
    const ws: WorldState = { sections: [], calls: 0, perStep: 0 };
    let W: Any = null;
    const globals = makeGlobals(fx, spec, (name) => { delete W[name]; });
    W = createLegacyWorld(['client/UI/confirm.js'], { ...globals, $, jQuery: $, document });
    const shape = shapeOf(W.confirm);
    installSections(W.confirm, spec, ws);
    runSteps(W.confirm, fx, spec, env, ws);
    return { log: env.log, shape };
}

const GLOBAL_KEYS = ['gamedata', 'shipManager', 'weaponManager', 'mathlib', 'HangarShared', 'alert', 'lcvRailLabel', 'findEligibleCarriersForDock',
    'findEligibleFlightsForDocking', 'flightRegeneratesWhileDocked', 'flightFullRosterCount', 'hangarUsedBoxesOnBay', 'refreshFiringHangarTooltips',
    'isLCVRailSystem', 'refreshDeploymentUIForDeployStart', 'selectShipInDeploymentPhase', 'DeploymentDock', 'confirm'];

function runTs(spec: Spec): Result {
    const fx = makeFixture(spec.seed, spec.roomy);
    const env: Env = { log: [] };
    active = env;
    document.body.innerHTML = '';
    const w = window as Any;
    const saved: Record<string, unknown> = {};
    const had: Record<string, boolean> = {};
    for (const k of GLOBAL_KEYS) { had[k] = k in w; saved[k] = w[k]; delete w[k]; }
    try {
        const ws: WorldState = { sections: [], calls: 0, perStep: 0 };
        Object.assign(w, makeGlobals(fx, spec, (name) => { delete w[name]; }));
        w.confirm = createConfirm();
        const shape = shapeOf(w.confirm);
        installSections(w.confirm, spec, ws);
        runSteps(w.confirm, fx, spec, env, ws);
        return { log: env.log, shape };
    } finally {
        for (const k of GLOBAL_KEYS) { if (had[k]) w[k] = saved[k]; else delete w[k]; }
    }
}

const SPECS: Spec[] = Array.from({ length: 60 }, (_, i) => ({
    seed: 11 + i * 37,
    roomy: i % 4 === 1,
    wm: i % 5 === 3 ? 'absent' : 'full',
    helpers: i % 4 !== 2,
    finders: i % 8 !== 5,
    dd: (['full', 'full', 'partial', 'full', 'absent', 'full', 'full'] as const)[i % 7]!,
    smIsDestroyed: i % 3 !== 1
}));

describe('client/UI/confirm.js part C (hangar launch / dock / recover / deploy-dock dialogs, Fighter Bomb, Blaster transfer list)', () => {
    it('publishes the same members with the same names and arities', () => {
        const legacy = runLegacy(SPECS[0]!);
        const ts = runTs(SPECS[0]!);
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any[]).every((s: Any) => s[1] === 'function')).toBe(true);
    });

    describe.each(SPECS.map((s) => [`seed ${s.seed}${s.roomy ? ' roomy' : ''} (wm ${s.wm}, helpers ${s.helpers}, finders ${s.finders}, dd ${s.dd}, sm.isDestroyed ${s.smIsDestroyed})`, s] as const))('%s', (_label, spec) => {
        it('gives the same results, call logs, DOM and hangar orders after every step', () => {
            const legacy = runLegacy(spec);
            const ts = runTs(spec);
            for (let i = 0; i < Math.max(ts.log.length, legacy.log.length); i++) expect([i, ts.log[i]]).toEqual([i, legacy.log[i]]);
        });
    });

    it('guards: every dialog, branch and interaction is reached, and opens mostly do not throw', () => {
        const all: Any[] = [];
        for (const spec of SPECS) all.push(...runLegacy(spec).log);
        const steps = all.filter((e) => e[0] === 'step');
        const htmls = steps.map((e) => e[3] as string);
        const count = (pred: (e: Any) => boolean) => all.filter(pred).length;
        expect.soft(steps.length, 'steps').toBeGreaterThan(3000);
        const opens = steps.filter((e) => e[1][0] === 'open');
        for (const m of MY_KEYS) expect.soft(opens.filter((e) => e[1][1] === m).length, 'opens ' + m).toBeGreaterThanOrEqual(m.startsWith('lcv') || m.endsWith('Picker') ? 15 : 40);
        const threw = opens.filter((e) => 'threw' in e[2]);
        expect.soft(threw.length / opens.length, 'open throw rate').toBeLessThan(0.15);
        expect.soft(threw.filter((e) => /weaponManager is not defined/.test(e[2].threw)).length, 'weaponManager ReferenceError').toBeGreaterThanOrEqual(5);
        expect.soft(threw.filter((e) => /weaponManager is not defined/.test(e[2].threw) && e[1][2][4] && Array.isArray(e[1][2][4].queue)).length,
            'ReferenceError through the replay (isOnWeaponArc read)').toBeGreaterThanOrEqual(2);
        for (const kind of ['num', 'check', 'select', 'click', 'toggle', 'finish', 'ok', 'cancel']) {
            expect.soft(steps.filter((e) => e[1][0] === kind).length, 'action ' + kind).toBeGreaterThanOrEqual(kind === 'cancel' ? 30 : 100);
        }
        const actions = steps.filter((e) => ['num', 'check', 'select', 'click', 'toggle', 'finish'].includes(e[1][0]));
        expect.soft(actions.filter((e) => 'threw' in e[2]).length / actions.length, 'action throw rate').toBeLessThan(0.05);
        for (const pat of ['launch-budget-remaining', 'launchSplitPanel" style="">', 'launchSplitFlightRow', '(Catapult 1)', '(Catapult)', 'Catapult 2',
            '(across 2 bays)', 'Fighter Rail', 'Launch at:', 'launches at:', 'color: rgb(255, 102, 102)', 'bay-row-why', 'up to ', 'wrecked, cannot relaunch',
            'No docked flights to launch.', 'bombFlightRow', 'too many!', 'Split Flights Automatically', 'Fighters to launch', 'No integrated fighters left',
            'dock-alloc-count', 'Redline landing', 'Reserves ', 'must dock as a whole flight', 'hangar-capacity-pill', 'All bays full',
            'across rails/bays', 'queued (no longer in hex)', 'reserves ', 'No friendly flights in this hex', 'deployDockHangar', 'disabled=""',
            'No Hangar Operations available.', 'No hangar bay on', 'choose carrier', 'choose LCV rail', 'hBlasterAvailRow', 'hBlasterLocked',
            'No available targets within 1 hex!', '(ID: ', 'Transfer on structure loss', 'Ship destruction only', '✕ Remove', 'Another Blaster', 'fakeSection']) {
            expect.soft(htmls.filter((h) => h.includes(pat)).length, pat).toBeGreaterThanOrEqual(pat.startsWith('must dock') ? 5 : 10);
        }
        for (const msg of ['exceeds that bay', 'Only one type of craft may launch', 'Bay says no', 'Total allocated', 'Cannot recover: capacity',
            'Cannot recover: customFighter', 'More LCVs selected than free', 'Only one type of craft may be recovered', 'Cannot dock: capacity', 'Cannot dock: customFighter']) {
            expect.soft(count((e) => e[0] === 'alert' && String(e[1][0]).includes(msg)), 'alert ' + msg).toBeGreaterThanOrEqual(msg.includes('Total') ? 0 : (msg.includes('recover') || msg.includes('exceeds')) ? 1 : 3);
        }
        const cbs = all.filter((e) => e[0] === 'callback').map((e) => e[1][0]);
        expect.soft(cbs.filter((r: Any) => Array.isArray(r.sizes) && r.sizes.length > 1).length, 'bomb manual multi-flight').toBeGreaterThanOrEqual(5);
        expect.soft(cbs.filter((r: Any) => Array.isArray(r.sizes) && r.sizes.length === 1).length, 'bomb single').toBeGreaterThanOrEqual(10);
        expect.soft(cbs.filter((r: Any) => r.cancelled === true).length, 'blaster cancelled').toBeGreaterThanOrEqual(5);
        expect.soft(cbs.filter((r: Any) => r.cancelled === false && r.queue && r.queue.length > 0).length, 'blaster chain confirmed').toBeGreaterThanOrEqual(10);
        expect.soft(cbs.filter((r: Any) => r.initialOnStructure === true).length, 'blaster initial structure').toBeGreaterThanOrEqual(3);
        expect.soft(count((e) => e[0] === 'DD.queueDeployStartDock'), 'DD.queueDeployStartDock').toBeGreaterThanOrEqual(3);
        for (const ev of ['fighterClaim', 'section.commit', 'DD.unqueueDeployStartDock', 'DD.autoQueueDockOnCarrier', 'DD.queueLcvDeployDock',
            'HangarShared.bayFillRank', 'hangarUsedBoxesOnBay', 'flightFullRosterCount', 'refreshFiringHangarTooltips', 'selectShipInDeploymentPhase', 'mathlib.hexFacingToAngle',
            'weaponManager.isOnWeaponArc', 'shipManager.isDestroyed', 'gamedata.isDefaultShuttleEntry']) {
            expect.soft(count((e) => e[0] === ev), ev).toBeGreaterThanOrEqual(10);
        }
        // Orders actually written: the state string changes on OK steps.
        let changed = 0;
        for (let i = 1; i < steps.length; i++) if (steps[i][4] !== steps[i - 1][4] && ['ok', 'ok2', 'finish'].includes(steps[i][1][0])) changed++;
        expect.soft(changed, 'state-changing OKs').toBeGreaterThanOrEqual(100);
        for (const field of ['"pendingLaunchOrders":[{', '"pendingLaunchOrdersDirty":true', '"pendingDockOrdersDirty":true', '"pendingDeployStartOrdersDirty":true', '"pdd":{"carrierId"']) {
            expect.soft(steps.filter((e) => e[4].includes(field)).length, field).toBeGreaterThanOrEqual(50);
        }
    });
});
