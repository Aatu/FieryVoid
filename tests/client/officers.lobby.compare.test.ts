/**
 * Legacy vs TS: client/officers.js (window.officers), its FIRST HALF (legacy lines 17-2206): the registry and
 * data tables, posts (findPost / strongest / pristine blueprints), needs, the derived lobby list (listFor,
 * placedEntries), placed-officer and fleet/grant blocks, states and texts, the Gunner's and Targeter's shots,
 * moving officers in game and in Fleet Selection (pick, transfers, lobbyMove, side switch, setShipLevelRow,
 * dropDestroyedPosts, decorateMenuRows), the per-officer effects (pilots, coordinator, tailgunner, breaching
 * and troop pods, evader, anticipator, political officer and his free armour, warrior, declarations, software
 * engineer) and summaryLine. The second half has its own test;
 * its methods run here for real whenever the first half calls them.
 *
 * Loaded for real in each world: client/systemEnhancements.js (legacy / ported) - the lobby's refit rows, which
 * call back into the officers object of their own world - and client/officers.js. Everything else is a per-world
 * stub from the same seeded answers, logging every call: gamedata (turn, phase, isMyShip, getShip, fleet refresh,
 * the store's pristine blueprints, the lobby slot), shipManager (systems.getScannerList / isDestroyed / getSystem,
 * movement.getCombatPivotRotation / getChargeRow), battleDamage.getEntry, webglScene.customEvent,
 * shipWindowManagerReact.update and savedOrders.showNotice. Each is absent in some specs.
 *
 * Fixtures: GAME mode (the server's ship.officers with out/how/moving/targets/abilities/covers/..., enemy ships
 * with none, pending officerTransfers, fire orders with called shots) and LOBBY mode (bought ship-level rows,
 * per-system offers and bought placed-officer / refit rows, fleet rules, grants, faction labels, pre-battle damage),
 * ships with hit charts, Structure sections, turrets, hangars, scanners, reactors, computers, Bulkheads; flights
 * (breaching pods, missiles, tail guns, evade rows) and bases. A long seeded sequence of calls of every first-half
 * method follows, with lobby writes, damage and turn/phase changes interleaved.
 *
 * Results (including thrown errors), call logs, the pick state after every step, the ship after every mutating
 * step and the final fixture must match.
 */
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, type LegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;

interface Env { log: unknown[] }
let active: Env = { log: [] };
const note = (name: string, args: unknown[]) => { active.log.push([name, summarise(args)]); };

const FILES = ['client/systemEnhancements.js', 'client/officers.js'];
const REF: Any = createLegacyWorld(['client/officers.js']).officers;
const REGISTRY: Any[] = REF.REGISTRY;
const IDS: string[] = REGISTRY.map((o) => o.id);
const SHIP_IDS = REGISTRY.filter((o) => !o.placed && !o.flight).map((o) => o.id as string);
const PLACED_IDS = REGISTRY.filter((o) => o.placed).map((o) => o.id as string);
const FLIGHT_IDS = REGISTRY.filter((o) => o.flight).map((o) => o.id as string);
const ABILITY_KEYS = Object.keys(REF.ABILITY_NAMES);
/** The last first-half member: everything up to and including it is this file's. */
const LAST_MEMBER = 'summaryLine';
const OWN_KEYS: string[] = (() => { const k = Object.keys(REF); return k.slice(0, k.indexOf(LAST_MEMBER) + 1); })();

const WEAPON_CLASSES = ['Laser', 'Matter', 'Plasma', 'Ion', 'Gravitic', 'Particle', 'Molecular'];
const FACTIONS = ['Centauri', 'Drazi', 'Llort', 'Hyach'];

// ---------------------------------------------------------------------------------------------- fixture

function makeFixture(seed: number, lobby: boolean) {
    const R = createRandom(seed);
    const ships: Any[] = [];
    let unitNo = 0;
    const turn = R.int(1, 6);

    const makeShipSystems = (ship: Any) => {
        const sys: Any[] = [];
        let sid = 0;
        const add = (o: Any): Any => {
            const s: Any = { id: ++sid, location: 0, ...o };
            if (R.chance(0.08)) s.destroyed = true;
            if (R.chance(0.04)) s.wrecked = true; // only shipManager.systems.isDestroyed sees it
            if (R.chance(0.15)) s.damage = [{ damage: R.int(0, 6), armour: R.int(0, 4) }, null];
            if (R.chance(0.15)) s.targetProfile = R.pick<Any>([1, 0, null]);
            sys.push(s);
            return s;
        };
        add({ name: 'cnC', displayName: 'C&C', specialAbilities: R.chance(0.25) ? ['FlagBridge'] : R.pick<Any>([undefined, [], 'x']), active: R.chance(0.25) });
        if (R.chance(0.35)) add({ name: 'cnC', displayName: 'Flag C&C', specialAbilities: R.chance(0.5) ? ['FlagBridge'] : [] });
        for (let i = R.int(1, 2); i > 0; i--) {
            add({ name: R.pick(['scanner', 'scanner', 'elintScanner', 'chameleonSensors']), displayName: 'Scanner', isScanner: true,
                output: R.pick<Any>([2, 3, 4, 5, 6, '5', 8]), specialAbilities: R.chance(0.2) ? ['ELINT'] : [] });
        }
        for (let i = R.int(1, 2); i > 0; i--) {
            add({ name: 'reactor', displayName: 'Reactor', maxhealth: R.pick<Any>([10, 18, 24, '20', 30]), output: R.int(0, 6),
                fixedPower: R.chance(0.3) ? 4 : undefined, isTargetable: R.chance(0.2) ? false : undefined });
        }
        for (let i = R.int(1, 2); i > 0; i--) add({ name: 'engine', displayName: 'Engine', output: R.pick<Any>([4, 6, 8, '6']), location: R.pick([0, 2]) });
        if (R.chance(0.4)) add({ name: 'jumpEngine', displayName: 'Jump Engine', range: R.pick<Any>([0, '2', 3]) });
        if (R.chance(0.35)) add({ name: 'hyachComputer', displayName: 'Computer', output: R.int(1, 4), BFCPtotal_used: R.pick<Any>([0, 1, 2, 3, undefined]) });
        for (let i = R.int(0, 2); i > 0; i--) add({ name: 'hangar', displayName: R.chance(0.2) ? undefined : 'Hangar', maxhealth: R.pick([2, 6, 6, 12]), isDockingBay: R.chance(0.2) });
        const medium = R.chance(0.35);
        add({ name: 'structure', displayName: 'Structure', location: 0 });
        if (!medium) {
            const locs = R.chance(0.7) ? [1, 2, 3, 4] : [1, 2, 31, 32, 41, 42];
            for (const l of locs) if (R.chance(0.75)) add({ name: 'structure', displayName: 'Structure', location: l });
        }
        for (let i = R.int(0, 2); i > 0; i--) add({ name: 'Bulkhead', displayName: 'Bulkhead', maxhealth: R.pick<Any>([1, 2, '2']) });
        add({ name: 'thruster', displayName: 'Thruster', location: R.pick([1, 2, 3, 4]), output: 3 });
        for (let i = R.int(3, 7); i > 0; i--) {
            const cls = R.pick(WEAPON_CLASSES);
            const w = add({
                name: R.pick(['laser', 'matterCannon', 'plasmaGun', 'ionCannon', 'ionTorpedo', 'gravBeam', 'particleCannon']),
                displayName: R.chance(0.1) ? undefined : cls + ' Gun', weapon: true, weaponClass: cls,
                damageType: R.pick(['Standard', 'Raking', 'Piercing', 'Pulse', 'Piercing']), firingMode: R.pick<Any>([1, 2, '1', 2]),
                location: R.pick([0, 1, 2, 3, 4]), calledShotMod: R.pick<Any>([-8, -4, undefined, '-8']), fireOrders: []
            });
            if (R.chance(0.3)) w.weaponClassArray = { 1: R.pick(WEAPON_CLASSES), 2: R.pick(WEAPON_CLASSES) };
            if (R.chance(0.15)) w.fixedFireControlModes = R.pick<Any>([[2], ['1'], [1, 2]]);
            if (R.chance(0.35)) w.linkedFiringGroup = R.pick<Any>([1, 2, null]);
            if (R.chance(0.05)) w.isRammingAttack = true;
            if (R.chance(0.25)) { w.ballistic = true; w.ammunition = R.pick<Any>([0, 4, '2']); w.checkAmmoMagazine = R.chance(0.4); }
        }
        if (R.chance(0.1)) sys.push(null);
        return sys;
    };

    const makeFlightSystems = (flight: Any, crafts: number) => {
        const out: Any[] = [];
        for (let k = 1; k <= crafts; k++) {
            const cs: Any[] = [];
            let j = 0;
            const add = (o: Any) => { const s = { id: 100 + k * 10 + (++j), ...o }; cs.push(s); return s; };
            add({ name: 'lightLaser', weapon: true, maxDamage: R.pick([0, 6, 8]), loadingtime: R.pick([1, 1, 2]), tailGun: R.chance(0.2) });
            if (R.chance(0.4)) add({ name: 'missileRack', weapon: true, ballistic: true, missileArray: {}, maxAmount: R.pick<Any>([2, '3', undefined]) });
            if (R.chance(0.25)) add({ name: 'ammoMagazine', capacity: R.pick<Any>([4, '6', 0]) });
            if (R.chance(0.3)) add({ name: 'gun', weapon: true, maxDamageArray: { 1: R.int(0, 9) }, tailGun: R.pick<Any>([true, 'yes', false]) });
            if (R.chance(0.6)) add({ name: R.pick(['Marines', 'ExtraMarines', 'Cargo']) });
            const craft: Any = { id: k, name: 'fighter', displayName: 'Craft ' + k, systems: R.chance(0.6) ? cs : Object.fromEntries(cs.map((s) => [s.id, s])) };
            if (R.chance(0.06)) craft.destroyed = true;
            out.push(craft);
        }
        if (R.chance(0.2) && out.length > 1) out[1] = null; // a hole doLoadFleet leaves
        flight.systems = R.chance(0.5) ? out : Object.fromEntries(out.map((c, i) => [c ? c.id : 90 + i, c]));
    };

    const shipLevelRows = (ship: Any, flight: boolean) => {
        const rows: Any[] = [];
        const pool = flight ? FLIGHT_IDS : SHIP_IDS;
        for (const id of pool) {
            if (!R.chance(flight ? 0.45 : 0.4)) continue;
            const multi = REGISTRY.find((o) => o.id === id).multi;
            rows.push([id, 'old ' + id, R.pick<Any>(multi ? [0, 1, 2, 3, 4, '2'] : [0, 0, 1, 1, 1, '1']), R.pick<Any>(multi ? [4, 2, '3', undefined] : [1, 1, 0]),
                R.pick<Any>([10, 15, 20, 30, '25', 0, 45]), R.pick<Any>([0, 0, 5, '2'])]);
        }
        if (!flight) {
            for (const [id, p] of [['HANG_BP', 0.3], ['AMMO_L', 0.3], ['AMMO_K', 0.2], ['AMMO_B', 0.1], ['MINE_X', 0.1], ['IMPR_REA', 0.3], ['JUMP_ACC', 0.2], ['ELT_MAR', 0.2]] as const) {
                if (R.chance(p)) rows.push([id, id, R.pick<Any>([0, 1, 2, '3']), 4, R.pick<Any>([2, 6, 12, 0]), R.pick<Any>([0, 1, 2])]);
            }
        }
        if (R.chance(0.1)) rows.push(null);
        if (R.chance(0.05)) rows.push([5, 'junk', 1, 1, 1, 0]);
        // shuffle a little so rows are not always in registry order
        for (let i = rows.length - 1; i > 0; i--) if (R.chance(0.3)) { const j = R.int(0, i); [rows[i], rows[j]] = [rows[j], rows[i]]; }
        ship.enhancementOptions = rows;
    };

    const offersAndRows = (ship: Any) => {
        const offers: Any[] = [];
        const list = (Array.isArray(ship.systems) ? ship.systems : Object.values(ship.systems)).filter(Boolean);
        const offer = (enh: string, s: Any) => offers.push([enh, R.pick<Any>([1, 1, 2, 3]), R.pick<Any>([2, 4, 6, 10, '8']), R.pick<Any>([0, 0, 1, 2]),
            R.chance(0.15) ? String(s.id) : s.id, ...(R.chance(0.75) ? [R.pick<Any>([1, 1, 2, 3, '2', 0, undefined])] : [])]);
        for (const s of list) {
            if (s.weapon) {
                if (R.chance(0.6)) offer('OFF_GUN', s);
                if (s.weaponClass === 'Matter' || R.chance(0.15)) offer('OFF_MWEW', s);
                if (s.linkedFiringGroup !== undefined || R.chance(0.2)) offer('OFF_TURR', s);
                if (R.chance(0.4)) offer('SYS_HARM', s);
                if (R.chance(0.3)) offer(R.pick(['SYS_GSGT', 'SYS_ADT']), s);
            } else if (s.name === 'structure') {
                if (R.chance(0.8)) offer('OFF_TARG', s);
                if (R.chance(0.7)) offer('OFF_TARG2', s);
                if (R.chance(0.4)) offer('OFF_EVANP', s);
                if (R.chance(0.4)) offer('SYS_HARM', s);
            } else {
                if (R.chance(0.4)) offer('OFF_RELIP', s);
                if (R.chance(0.3)) offer('OFF_EVANP', s);
                if (R.chance(0.5)) offer('SYS_HARM', s);
                if (s.name === 'thruster' && R.chance(0.5)) offer('SYS_THR', s);
            }
        }
        ship.systemEnhancementOffers = offers;
        const rows: Any[] = [];
        for (const o of offers) {
            if (!R.chance(/TARG/.test(o[0]) ? 0.5 : 0.35)) continue;
            const s = list.find((x: Any) => parseInt(x.id, 10) === parseInt(o[4], 10));
            rows.push([o[0], 'old', R.pick<Any>([1, 1, 1, '1', 2, 0]), o[1], R.pick<Any>([o[2], 0, 4]), o[3], R.chance(0.2) ? String(o[4]) : o[4],
                R.pick<Any>([s.name, s.name, s.name, 'WrongName', '', undefined])]);
        }
        if (R.chance(0.2)) rows.push(['OFF_GUN', 'x', 1, 1, 3, 0, 77, 'Gone']);
        if (R.chance(0.1)) rows.push(null);
        ship.systemEnhancements = rows;
    };

    const gameEntries = (ship: Any) => {
        const list = (Array.isArray(ship.systems) ? ship.systems : Object.values(ship.systems)).filter(Boolean);
        const postFor = (post: string): Any => {
            const by = (f: (s: Any) => boolean) => list.find(f);
            const m: Record<string, Any> = {
                cnc: by((s) => s.name === 'cnC'), scanner: by((s) => s.isScanner), elint: by((s) => s.name === 'elintScanner') || by((s) => s.isScanner),
                reactor: by((s) => s.name === 'reactor'), engine: by((s) => s.name === 'engine'), maggrav: by((s) => s.name === 'reactor'),
                jump: by((s) => s.name === 'jumpEngine'), computer: by((s) => s.name === 'hyachComputer'), hangar: by((s) => s.name === 'hangar'),
                craft: list[0]
            };
            return m[post] || (R.chance(0.5) ? R.pick(list) : null);
        };
        const ids = list.map((s: Any) => s.id);
        const entries: Any[] = [];
        const extras = (e: Any, o: Any) => {
            if (R.chance(0.3)) e.out = R.pick<Any>([0, 1, 2, 3, 5, '2', null, turn, turn - 1, turn + 1]);
            if (e.out !== undefined || R.chance(0.1)) e.how = R.pick<Any>(['disabled', 'killed', 'withdrawn', undefined, 'killed']);
            if (R.chance(0.1)) e.moving = R.pick<Any>([R.pick(ids), String(R.pick(ids)), e.post, null]);
            if (o.movable && R.chance(0.75)) {
                const t = ids.filter(() => R.chance(0.3));
                if (R.chance(0.3)) t.push(e.post);
                e.targets = R.chance(0.2) ? t.map(String) : t;
            }
            if (R.chance(0.45)) {
                e.abilities = {};
                for (const k of ABILITY_KEYS) if (R.chance(0.2)) e.abilities[k] = R.pick<Any>([1, 2, turn, turn - 1, turn + 1, null, '3']);
            }
            if (o.id === 'OFF_GUN' && R.chance(0.4)) e.mode = R.pick<Any>([1, 2, '1']);
            if (o.id === 'OFF_GUN' && R.chance(0.5)) e.abilities = { ...(e.abilities || {}), [R.pick(['called', 'pierce'])]: R.pick<Any>([turn, turn - 1, turn + 1, String(turn)]) };
            if ((o.sameAs || o.id) === 'OFF_TARG') e.covers = ids.filter(() => R.chance(0.35)).map((x: Any) => R.chance(0.2) ? String(x) : x);
            if (o.id === 'OFF_SCAV' && R.chance(0.4)) e.used = R.int(1, 4);
            if (o.id === 'OFF_WARR' && R.chance(0.6)) e.charged = R.pick<Any>([1, 2, 3, '2', null, 99]);
            if (o.id === 'OFF_SOFT' && R.chance(0.7)) e.reuse = R.pick<Any>([['Defence', 'Sensor'], ['Weapon'], [], 'x']);
            if (o.id === 'OFF_TROOP' && R.chance(0.5)) e.pods = R.pick<Any>([0, 1, 2, '3', 'x']);
        };
        if (ship.flight) {
            for (const id of FLIGHT_IDS) {
                if (!R.chance(['OFF_EVAD', 'OFF_COOR', 'OFF_PILOT', 'OFF_BRCH', 'OFF_TRPOD'].includes(id) ? 0.45 : 0.3)) continue;
                const o = REGISTRY.find((x) => x.id === id);
                const n = o.multi ? R.int(1, Math.max(1, list.length)) : 1;
                for (let k = 0; k < n; k++) { const c = list[k] || list[0]; if (!c) continue; const e: Any = { id, post: c.id }; extras(e, o); entries.push(e); }
            }
        } else {
            for (const id of SHIP_IDS) {
                if (!R.chance(['OFF_WARR', 'OFF_POL', 'OFF_SOFT', 'OFF_TROOP', 'OFF_SCAN', 'OFF_RELI', 'OFF_MWE'].includes(id) ? 0.6 : 0.3)) continue;
                const o = REGISTRY.find((x) => x.id === id);
                const p = postFor(o.post);
                if (!p) continue;
                const e: Any = { id, post: R.chance(0.15) ? String(p.id) : p.id };
                extras(e, o);
                entries.push(e);
            }
            const weapons = list.filter((s: Any) => s.weapon);
            const blocks = list.filter((s: Any) => s.name === 'structure');
            for (const id of PLACED_IDS) {
                if (!R.chance(0.45)) continue;
                const o = REGISTRY.find((x) => x.id === id);
                const host = (o.id === 'OFF_TARG' || o.id === 'OFF_TARG2') ? R.pick(blocks) : (o.id === 'OFF_RELIP' || o.id === 'OFF_EVANP') ? R.pick(list) : R.pick(weapons);
                if (!host) continue;
                const e: Any = { id, post: (host as Any).id };
                extras(e, o);
                entries.push(e);
            }
        }
        if (R.chance(0.5) && !ship.flight) {
            // a post where every officer is out: killed, then perhaps one disabled after him (the insignia shows the best state)
            const free = list.filter((x: Any) => !entries.some((e) => String(e.post) === String(x.id)));
            const post = R.pick<Any>(free.length ? free : list).id;
            for (let k = R.int(1, 3); k > 0; k--) {
                entries.push({ id: R.pick(SHIP_IDS), post, out: R.pick<Any>([0, turn - 1, '0']), how: k === 1 ? R.pick(['killed', 'disabled']) : 'killed' });
            }
        }
        ship.officers = entries;
        if (R.chance(0.35) && entries.length) {
            ship.officerTransfers = [];
            const movers = entries.filter((x) => Array.isArray(x.targets) && x.targets.length);
            for (let k = R.int(1, 2); k > 0; k--) {
                const e = movers.length && R.chance(0.7) ? R.pick(movers) : R.pick(entries);
                ship.officerTransfers.push({ id: e.id, from: R.chance(0.2) ? String(e.post) : e.post, to: Array.isArray(e.targets) && e.targets.length && R.chance(0.6) ? R.pick(e.targets) : R.pick(ids) });
            }
        }
    };

    const makeUnit = (userid: number, slot: number, flight: boolean): Any => {
        unitNo++;
        const id: Any = lobby ? (R.chance(0.08) ? 'n' + unitNo : String(unitNo)) : unitNo;
        const faction = R.pick(FACTIONS);
        const u: Any = { id, name: (flight ? 'Flight ' : 'Ship ') + unitNo, userid, slot, team: userid === 3 ? 2 : 1, faction,
            phpclass: (flight ? 'Fighter' : 'Hull') + R.int(1, 3), shipClass: flight ? R.pick(['Light Fighter', 'Breaching Pod', 'Kor-Lyan Breaching Pod Flight', 'Assault Shuttle'])
                : R.pick(['Cruiser', 'Assault Cruiser', 'Base', 'Destroyer']),
            pointCost: R.pick<Any>([300, 450, '500']), pointCostEnh: R.pick<Any>([0, 20, undefined]), pointCostSysEnh: R.pick<Any>([0, 6, undefined]) };
        if (flight) {
            u.flight = true;
            u.flightSize = R.pick<Any>([1, 2, 3, 4, 6, '2', 0, undefined, 'x']);
            u.hangarRequired = R.pick(['Breaching Pods', 'fighters', 'assault shuttles']);
            makeFlightSystems(u, lobby ? (R.chance(0.8) ? 1 : 2) : Math.max(1, parseInt(u.flightSize, 10) || 1));
            if (R.chance(0.5)) u.movement = [{ type: 'move', turn, id: 3 }, { type: 'evade', turn: R.pick([turn, turn - 1]), id: R.pick([-1, -1, 5]) }];
            u.hasNavigator = R.chance(0.3);
        } else {
            u.shipSizeClass = R.pick<Any>([1, 2, 3, 3, '3', 4]);
            if (R.chance(0.1)) u.base = true; else if (R.chance(0.05)) u.smallBase = true; else if (R.chance(0.1)) u.Enormous = true;
            if (R.chance(0.2)) u.gravitic = true;
            const sys = makeShipSystems(u);
            u.systems = lobby && R.chance(0.6) ? Object.fromEntries(sys.filter(Boolean).map((s) => [s.id, s])) : (R.chance(0.5) ? [undefined, ...sys] : sys);
            u.hitChart = R.pick<Any>([{ 0: {}, 1: {}, 2: {} }, { 0: {}, 3: {}, 4: {} }, { 0: {}, 1: {}, 2: {}, 3: {}, 4: {} }, {}, undefined, { 2: {}, x: {} }]);
            u.fighters = R.pick<Any>([{ heavy: 6, medium: 2 }, { normal: '4', 'assault shuttles': 2, 'Breaching Pods': 2 }, {}, { medium: 1 }]);
            if (R.chance(0.2)) u._originalFighters = { heavy: 1, 'Breaching Pods': '1' };
            if (R.chance(0.15)) u.hasAttached = R.pick<Any>([{}, { 5: true }]);
            u.ballisticPicks = R.pick<Any>([0, 1, 2, undefined]);
            u.quartermasterPicks = R.pick<Any>([0, 2, undefined]);
            if (R.chance(0.3)) u.troopEnh = true;
        }
        if (R.chance(0.3)) u.officerLabels = R.pick<Any>([{ OFF_POL: 'Expert Gambler' }, { OFF_HELM: 'Helm', OFF_TARG: 'Spotter', OFF_GUN: '' }]);
        if (R.chance(0.45)) {
            u.officerFleet = {};
            if (R.chance(0.6)) u.officerFleet.OFF_EVAN = R.pick<Any>([{ max: 1 }, { max: 1, notWith: ['OFF_WLEAD'] }, { notWith: ['OFF_WLEAD', 'OFF_LUCK'] }]);
            if (R.chance(0.5)) u.officerFleet.OFF_WLEAD = R.pick<Any>([{ notWith: ['OFF_EVAN'] }, { max: 2 }]);
            if (R.chance(0.5)) u.officerFleet.OFF_GUN = R.pick<Any>([{ max: 2 }, { max: null }, { max: 0 }]);
            if (R.chance(0.4)) u.officerFleet.OFF_TARG = { max: 1 };
            if (R.chance(0.3)) u.officerFleet.OFF_RELI = { max: 1, notWith: ['OFF_HELM'] };
        }
        if (R.chance(0.45)) {
            u.officerGrants = R.chance(0.7)
                ? { OFF_POL: [{ ids: ['SYS_HARM'], count: R.pick([5, 2]), notStructure: R.chance(0.7) }, { ids: ['OFF_HELM', 'OFF_SCAN', 'OFF_ENG', 'OFF_NAV'], count: R.pick([1, 2]) }] }
                : { OFF_QM: [{ ids: ['SYS_ADT', 'OFF_SCAN'], count: 1 }], OFF_POL: 'x' };
        }
        if (lobby || R.chance(0.1)) {
            shipLevelRows(u, flight);
            if (!flight) offersAndRows(u);
        }
        if (!lobby && userid !== 3 && R.chance(0.9)) gameEntries(u);
        if (!lobby && userid === 3 && R.chance(0.1)) u.officers = [];
        return u;
    };

    for (const [userid, slot] of [[1, 1], [2, 1], [3, 2]] as const) {
        const nShips = R.int(2, 3), nFlights = R.int(1, 3);
        for (let i = 0; i < nShips; i++) ships.push(makeUnit(userid, lobby && R.chance(0.25) ? 2 : slot, false));
        for (let i = 0; i < nFlights; i++) ships.push(makeUnit(userid, lobby && R.chance(0.25) ? 2 : slot, true));
    }
    // fire orders: called shots at enemy systems this turn and earlier
    for (const s of ships) {
        if (s.flight) continue;
        const enemies = ships.filter((e) => e.userid !== s.userid && !e.flight);
        for (const w of (Array.isArray(s.systems) ? s.systems : Object.values(s.systems))) {
            if (!w || !w.weapon || !R.chance(0.45)) continue;
            const t = R.pick(enemies);
            const tl = (Array.isArray(t.systems) ? t.systems : Object.values(t.systems)).filter(Boolean);
            w.fireOrders = [{ turn: R.pick<Any>([turn, turn, String(turn), turn - 1]), calledid: R.pick<Any>([0, -1, R.pick<Any>(tl).id, R.pick<Any>(tl).id, '3']),
                type: R.pick(['normal', 'ballistic', 'intercept', 'Intercept']), firingMode: R.pick<Any>([1, 2]), targetid: t.id }, null];
        }
    }
    // the store's pristine copies (lobby): same phpclass, other outputs
    const allShips: Any = {};
    for (const s of ships) {
        if (!R.chance(0.6)) continue;
        const copy = JSON.parse(JSON.stringify(s));
        for (const sys of (Array.isArray(copy.systems) ? copy.systems : Object.values(copy.systems))) {
            if (sys && sys.output !== undefined && R.chance(0.6)) sys.output = (parseInt(sys.output, 10) || 0) + R.pick([1, -1, 2]);
            if (sys && sys.maxhealth !== undefined && R.chance(0.4)) sys.maxhealth = (parseInt(sys.maxhealth, 10) || 0) + R.pick([3, -3]);
        }
        (allShips[s.faction] = allShips[s.faction] || []).push(R.chance(0.15) ? s : copy);
    }
    for (const f of Object.keys(allShips)) if (R.chance(0.3)) allShips[f] = Object.fromEntries(allShips[f].map((x: Any, i: number) => ['k' + i, x]));
    return { ships, turn, allShips };
}
type Fixture = ReturnType<typeof makeFixture>;

// ---------------------------------------------------------------------------------------------- collaborators

interface Spec {
    seed: number; lobby: boolean; gamedata: boolean; isMyShip: boolean; fleetRefresh: boolean; getShip: boolean; shipManager: boolean;
    systemEnhancements: boolean; battleDamage: boolean; webglScene: boolean; swm: boolean; savedOrders: boolean;
}

function makeCollaborators(spec: Spec, fx: Fixture) {
    const A: Rand = createRandom(spec.seed ^ 0x0ff1c3);
    const logged = (name: string, impl: (...a: Any[]) => unknown) => function (...args: Any[]) { note(name, args); return impl(...args); };
    const g: Record<string, unknown> = {};
    const systemsOf = (s: Any): Any[] => (!s || !s.systems) ? [] : (Array.isArray(s.systems) ? s.systems : Object.values(s.systems));
    if (spec.gamedata) {
        const gd: Any = {
            turn: fx.turn, gamephase: spec.lobby ? -2 : A.pick([1, 1, 2, 3, 3]), waiting: false, replay: false, thisplayer: 1,
            ships: spec.lobby ? (A.chance(0.6) ? fx.ships.filter((s) => s.userid === 1) : fx.ships) : fx.ships,
            selectedSlot: spec.lobby ? A.pick<Any>([1, '1', 2, undefined]) : undefined,
            allShips: spec.lobby ? fx.allShips : undefined
        };
        if (spec.lobby && A.chance(0.3)) gd.ships = Object.fromEntries(gd.ships.map((s: Any, i: number) => ['u' + i, s]));
        if (spec.isMyShip) gd.isMyShip = logged('gamedata.isMyShip', (s: Any) => Boolean(s) && s.userid === gd.thisplayer);
        if (spec.getShip) gd.getShip = logged('gamedata.getShip', (id: Any) => fx.ships.find((s) => s.id == id) || null);
        if (spec.fleetRefresh) {
            gd.refreshFleetRow = logged('gamedata.refreshFleetRow', () => undefined);
            gd.calculateFleet = logged('gamedata.calculateFleet', () => undefined);
        }
        g.gamedata = gd;
    }
    if (spec.shipManager) {
        g.shipManager = {
            systems: {
                getScannerList: logged('shipManager.systems.getScannerList', (ship: Any) => systemsOf(ship).filter((s) => s && s.isScanner)),
                isDestroyed: logged('shipManager.systems.isDestroyed', (_ship: Any, s: Any) => Boolean(s && (s.destroyed || s.wrecked))),
                getSystem: logged('shipManager.systems.getSystem', (ship: Any, id: Any) => systemsOf(ship).find((s) => s && s.id == id) || null)
            },
            movement: {
                getCombatPivotRotation: logged('shipManager.movement.getCombatPivotRotation', () => A.pick([0, 1, 2, 3, 4])),
                getChargeRow: logged('shipManager.movement.getChargeRow', () => A.chance(0.25) ? { type: 'charge' } : null)
            }
        };
    }
    if (spec.battleDamage) {
        g.battleDamage = {
            KIND_SYSTEM: 'system',
            getEntry: logged('battleDamage.getEntry', () => A.chance(0.6) ? null : { d: A.pick<Any>([0, 1, '2', 'x']), k: A.chance(0.3) })
        };
    }
    if (spec.webglScene) g.webglScene = { customEvent: logged('webglScene.customEvent', () => undefined) };
    if (spec.swm) g.shipWindowManagerReact = { update: logged('shipWindowManagerReact.update', () => undefined) };
    if (spec.savedOrders) g.savedOrders = { showNotice: logged('savedOrders.showNotice', () => undefined) };
    return g;
}
const GLOBAL_KEYS = ['gamedata', 'shipManager', 'battleDamage', 'webglScene', 'shipWindowManagerReact', 'savedOrders', 'lobbyEnhancements', 'SystemFactory'];

// ---------------------------------------------------------------------------------------------- the steps

const MUTATING = new Set(['dropFleetBlockedPlaced', 'dropUngranted', 'lobbySwitchSide', 'startPick', 'pickTarget', 'cancelPick', 'setTransfer',
    'cancelTransfer', 'setShipLevelRow', 'lobbyMove', 'afterLobbyChange', 'dropDestroyedPosts', 'decorateMenuRows', 'troopBulkheads', 'priceFreeRefits',
    'decorateArmourRow', 'toggleDeclaration', 'SE.set', 'SE.menuRowsFor', 'SE.dropDestroyed', 'SE.apply', 'SE.totalCost']);
/** Results that hold whole ships: compared by summary (ids), not in full. */
const SHIPS_OUT = new Set(['fleetOf']);

function runSteps(P: Any, SE: Any, fx: Fixture, spec: Spec, env: Env, gd: Any) {
    const R = createRandom(spec.seed * 13 + 5);
    const pickState = () => {
        const p = P.picking;
        return p ? { ship: p.ship && p.ship.id, id: p.id, from: p.from, dests: p.dests === undefined ? 'none' : toPlain(p.dests) } : null;
    };
    const step = (ship: Any, name: string, args: Any[], extra?: () => unknown) => {
        const target = name.startsWith('SE.') ? SE : P;
        const fn = name.startsWith('SE.') ? name.slice(3) : name;
        const out = outcome(() => { const v = target[fn](...args); return SHIPS_OUT.has(name) ? summarise(v) : v; });
        const entry: Any[] = ['step', name, summarise(args), out, pickState()];
        if (MUTATING.has(name) && ship && typeof ship === 'object') entry.push(toPlain(ship));
        if (extra) entry.push(toPlain(extra()));
        env.log.push(entry);
        return out;
    };
    const ships = fx.ships;
    const sysList = (s: Any): Any[] => (!s || !s.systems) ? [] : (Array.isArray(s.systems) ? s.systems : Object.values(s.systems)).filter(Boolean);
    const allSystems = (s: Any): Any[] => s && s.flight ? sysList(s).flatMap((c: Any) => [c, ...sysList(c)]) : sysList(s);
    const anyShip = (): Any => R.chance(0.97) ? R.pick(ships) : R.pick<Any>([null, undefined, {}]);
    const sysOf = (s: Any): Any => { const l = allSystems(s); return l.length && R.chance(0.95) ? R.pick(l) : R.pick<Any>([null, { id: 99, name: 'Ghost' }]); };
    const sysIdOf = (s: Any): Any => { const x = sysOf(s); return x ? (R.chance(0.2) ? String(x.id) : x.id) : R.pick<Any>([99, undefined, 'x']); };
    const weaponOf = (s: Any): Any => { const l = allSystems(s).filter((x: Any) => x.weapon); return l.length && R.chance(0.95) ? R.pick(l) : sysOf(s); };
    const anyId = (): Any => R.chance(0.88) ? R.pick(IDS) : R.pick<Any>(['OFF_FOO', 'EXP_X', 'HANG_BP', 'SYS_HARM', undefined, 5, '']);
    const anyTurn = (): Any => R.pick<Any>([0, 1, 2, 3, 4, 5, 6, '3', undefined, fx.turn]);
    const listOf = (s: Any): Any[] => { try { const l = P.listFor(s); return Array.isArray(l) ? l : []; } catch { return []; } };
    const entryOf = (s: Any): Any => {
        const l = listOf(s);
        if (l.length && R.chance(0.85)) return R.pick(l);
        return { id: anyId(), post: sysIdOf(s), ...(R.chance(0.3) ? { out: R.pick<Any>([0, 1, 3]), how: R.pick(['killed', 'disabled']) } : {}),
            ...(R.chance(0.2) ? { targets: [sysIdOf(s), sysIdOf(s)] } : {}), ...(R.chance(0.2) ? { abilities: { called: R.pick<Any>([1, 4, null]), pierce: R.pick<Any>([2, undefined]) } } : {}) };
    };
    const dialogRows = (s: Any): Any[] => {
        const rows: Any[] = [];
        for (let k = R.int(0, 5); k > 0; k--) rows.push({ id: R.chance(0.3) ? R.pick(['OFF_POL', 'OFF_HELM', 'OFF_SCAN', 'OFF_ENG', 'OFF_NAV', 'OFF_EVAN', 'OFF_WLEAD']) : anyId(), count: R.pick([0, 1, 1, 2]) });
        if (s && s.officerGrants && R.chance(0.5)) rows.push({ id: 'OFF_POL', count: 1 });
        return rows;
    };
    const priceRows = (): Any[] => {
        const rows: Any[] = [];
        for (let k = R.int(0, 6); k > 0; k--) rows.push({ id: R.chance(0.6) ? R.pick(['OFF_POL', 'OFF_HELM', 'OFF_SCAN', 'OFF_ENG', 'OFF_NAV']) : anyId(), count: R.pick([0, 1, 1]), price: R.pick([10, 20, 20, 30, 0]) });
        if (R.chance(0.5)) rows.splice(R.int(0, rows.length), 0, { id: 'OFF_POL', count: 1, price: 40 });
        return rows;
    };
    const menuRows = (s: Any, system: Any): Any[] => {
        const offers = s && Array.isArray(s.systemEnhancementOffers) && system ? s.systemEnhancementOffers.filter((o: Any) => parseInt(o[4], 10) === parseInt(system.id, 10)) : [];
        return offers.map((o: Any) => {
            const bought = (Array.isArray(s.systemEnhancements) ? s.systemEnhancements : []).find((r: Any) => r && r[0] === o[0] && parseInt(r[6], 10) === parseInt(o[4], 10));
            return { enhID: o[0], label: 'L ' + o[0], count: bought ? (parseInt(bought[2], 10) || 0) : 0, max: parseInt(o[1], 10) || 1, systemid: parseInt(o[4], 10),
                price: parseFloat(o[2]) || 0, nextPrice: parseFloat(o[2]) || 0, note: R.pick(['', 'n']), officer: o[0].indexOf('OFF_') === 0, blocked: null };
        }).concat(R.chance(0.2) ? [{ enhID: 'SYS_HARM', count: 0, max: 1, price: 4, nextPrice: 4, note: '' }] : []);
    };
    const flights = () => ships.filter((s) => s.flight);
    /** A system some officer of this ship is posted on (half the time), else any. */
    const postSysOf = (s: Any): Any => {
        const posts = listOf(s).map((e: Any) => sysList(s).find((x: Any) => String(x.id) === String(e.post))).filter(Boolean);
        return posts.length && R.chance(0.6) ? R.pick(posts) : sysOf(s);
    };
    /** A unit whose list holds one of `ids` (most of the time), else any. */
    const shipWith = (...ids: string[]): Any => {
        // read off the fixture (no calls into the worlds): his server entry, his bought ship row or his bought per-system row
        const has = (x: Any) => (Array.isArray(x.officers) && x.officers.some((e: Any) => e && ids.includes(e.id)))
            || (Array.isArray(x.enhancementOptions) && x.enhancementOptions.some((r: Any) => r && ids.includes(r[0]) && (parseInt(r[2], 10) || 0) > 0))
            || (Array.isArray(x.systemEnhancements) && x.systemEnhancements.some((r: Any) => r && ids.includes(r[0]) && (parseInt(r[2], 10) || 0) > 0));
        const l = ships.filter(has);
        return l.length && R.chance(0.75) ? R.pick(l) : anyShip();
    };
    const withShip = (w: number, name: string, ids: string[], more: (s: Any) => Any[] = () => []) => call(w, name, () => { const s = shipWith(...ids); return [s, [s, ...more(s)]]; });
    const flightShip = (): Any => R.chance(0.8) ? R.pick(flights()) : anyShip();
    const onFlight = (w: number, name: string, more: (s: Any) => Any[] = () => []) => call(w, name, () => { const s = flightShip(); return [s, [s, ...more(s)]]; });
    const coveredWeapon = (s: Any): Any => {
        const cov = listOf(s).filter((e: Any) => Array.isArray(e.covers)).flatMap((e: Any) => e.covers);
        const w = cov.length && R.chance(0.6) ? sysList(s).find((x: Any) => String(x.id) === String(R.pick(cov))) : null;
        return w || weaponOf(s);
    };
    const lastWeapon = (s: Any): Any => { const l = sysList(s).filter((x: Any) => x.weapon); return l.length && R.chance(0.5) ? l[l.length - 1] : weaponOf(s); };
    const craftOf = (f: Any): Any => { const l = sysList(f); return l.length && R.chance(0.95) ? R.pick(l) : { id: 77 }; };

    const pickDests = (s: Any): Any[] => {
        const e = P.picking && s ? outcome(() => P.pickingEntry(s)) as Any : null;
        const d = e && 'ok' in e && e.ok ? outcome(() => P.destinations(s, P.pickingEntry(s))) as Any : null;
        return d && 'ok' in d && Array.isArray(d.ok) ? d.ok : [];
    };
    const ops: [number, string, () => void][] = [];
    const op = (w: number, name: string, fn: () => void) => ops.push([w, name, fn]);
    const call = (w: number, name: string, makeArgs: () => [Any, Any[]]) => op(w, name, () => { const [ship, args] = makeArgs(); step(ship, name, args); });
    const onShip = (w: number, name: string, more: (s: Any) => Any[] = () => []) => call(w, name, () => { const s = anyShip(); return [s, [s, ...more(s)]]; });

    // registry and ids
    call(1, 'isOfficerId', () => [null, [anyId()]]);
    call(1, 'isFighterOfficer', () => [null, [anyId()]]);
    call(1, 'get', () => [null, [anyId()]]);
    onShip(2, 'label', () => [anyId()]);
    call(1, 'rulesId', () => [null, [anyId()]]);
    call(1, 'isPlacedOfficer', () => [null, [anyId()]]);
    call(1, 'mixes', () => [null, [R.pick(['OFF_BRCH', 'OFF_TRPOD', 'OFF_PILOT', 'OFF_GUN']), R.pick(['OFF_BRCH', 'OFF_TRPOD', 'OFF_PILOT', 5])]]);
    call(1, 'moveFamily', () => [null, [anyId()]]);
    call(1, 'rowMax', () => [null, [anyId(), R.pick<Any>([1, 2, 4, '3', 0, 'x', undefined]), R.pick<Any>([1, 2, 6, '4', 0, undefined]), R.pick<Any>([0, 1, 2, '1', undefined])]]);
    call(1, 'countLines', () => [null, [Array.from({ length: R.int(0, 6) }, () => R.pick(['A', 'B', 'A (x)', 'C', 'A']))]]);
    call(1, 'freeExpertId', () => [null, [priceRows()]]);
    // posts and needs
    onShip(3, 'findPost', () => [R.pick(['cnc', 'scanner', 'elint', 'reactor', 'engine', 'maggrav', 'jump', 'computer', 'hangar', 'craft', 'nope'])]);
    onShip(1, 'strongest', (s) => [sysList(s).filter(() => R.chance(0.5)), R.pick(['output', 'maxhealth', 'range']), R.pick([-1, 3, -1000])]);
    onShip(1, 'pristineSystems');
    onShip(1, 'systemsOf');
    onShip(1, 'firstCraft');
    onShip(1, 'missilesPerCraft');
    onShip(3, 'passesNeeds', () => [R.pick(REGISTRY.filter((o) => o.needs || R.chance(0.1)))]);
    onShip(1, 'isBreachingPod');
    call(1, 'isLaserWeapon', () => { const s = anyShip(); return [s, [weaponOf(s)]]; });
    call(1, 'isMatterWeapon', () => { const s = anyShip(); return [s, [weaponOf(s)]]; });
    call(1, 'isLaserMode', () => { const s = anyShip(); return [s, [weaponOf(s) || {}, R.pick<Any>([1, 2, 3, '1'])]]; });
    call(1, 'isMatterMode', () => { const s = anyShip(); return [s, [weaponOf(s) || {}, R.pick<Any>([1, 2, 3, '2'])]]; });
    // the list
    onShip(6, 'listFor');
    onShip(1, 'derivedEntry', (s) => [anyId(), sysOf(s) || { id: 1 }]);
    onShip(1, 'nthCraft', () => [R.pick([0, 1, 2, 3, 5])]);
    call(2, 'rowLimit', () => {
        const s = R.pick(ships.filter((x) => Array.isArray(x.enhancementOptions)).concat(ships[0]));
        const rows = s && Array.isArray(s.enhancementOptions) ? s.enhancementOptions.filter(Boolean) : [];
        return [s, [s, rows.length && R.chance(0.7) ? R.pick<Any>(rows)[0] : anyId()]];
    });
    onShip(1, 'placedRows');
    onShip(1, 'systemById', (s) => [sysIdOf(s)]);
    onShip(1, 'placedLimit', () => [R.pick(PLACED_IDS.concat(['OFF_HELM']))]);
    onShip(2, 'placedEntries', (s) => [R.chance(0.7) ? listOf(s).filter((e: Any) => !REGISTRY.find((o) => o.id === e.id)?.placed) : R.pick<Any>([undefined, [{ id: 'OFF_MWE' }, { id: 'OFF_RELI' }, { id: 'OFF_EVAN' }]])]);
    onShip(2, 'isPostDamaged', (s) => [sysOf(s) || { id: 1 }]);
    onShip(5, 'placedBlock', (s) => [sysIdOf(s), R.chance(0.85) ? R.pick(PLACED_IDS) : anyId()]);
    onShip(2, 'shipLevelBlock', () => [R.pick(['OFF_MWE', 'OFF_RELI', 'OFF_TARG', 'OFF_EVAN', 'OFF_HELM'])]);
    op(1, 'dropFleetBlockedPlaced', () => {
        const ruled = ships.filter((x) => x.officerFleet);
        const s = ruled.length && R.chance(0.7) ? R.pick(ruled) : anyShip();
        // a copy: same rows, not in the fleet (dropFleetBlockedPlaced rewrites its rows)
        const copy = s && typeof s === 'object' && s.id !== undefined ? { ...s, id: R.pick<Any>(['copy', undefined, s.id, Number(s.id)]), systemEnhancements: Array.isArray(s.systemEnhancements) ? s.systemEnhancements.slice() : s.systemEnhancements } : s;
        step(copy, 'dropFleetBlockedPlaced', [copy]);
    });
    onShip(2, 'offerUnavailable', (s) => [anyId(), R.chance(0.8) ? dialogRows(s) : undefined]);
    onShip(3, 'menuRowUnavailable', (s) => [sysIdOf(s), R.chance(0.6) ? R.pick(PLACED_IDS) : R.pick(['SYS_HARM', 'OFF_SCAN', 'SYS_ADT', 'OFF_HELM'])]);
    onShip(1, 'fleetRule', () => [anyId()]);
    onShip(2, 'boughtOfficers');
    call(4, 'fleetBlock', () => {
        const ruled = ships.filter((x) => x.officerFleet);
        const orig = ruled.length && R.chance(0.7) ? R.pick(ruled) : anyShip();
        // the ship itself, or a lobby window's copy of it (its id the same, or the same digits as a number)
        const s = orig && R.chance(0.4) ? { ...orig, id: R.pick<Any>([orig.id, Number(orig.id), String(orig.id), 'other']) } : orig;
        return [s, [s, ...fleetBlockArgs()]];
    });
    const fleetBlockArgs = () => [R.pick(['OFF_EVAN', 'OFF_EVANP', 'OFF_WLEAD', 'OFF_GUN', 'OFF_TARG', 'OFF_TARG2', 'OFF_RELI', 'OFF_RELIP', 'OFF_HELM']),
        R.chance(0.5) ? undefined : ships.filter(() => R.chance(0.7))];
    onShip(3, 'dialogBlock', (s) => [R.pick(['OFF_EVAN', 'OFF_WLEAD', 'OFF_HELM', 'OFF_SCAN', 'OFF_ENG', 'OFF_NAV', 'OFF_RELI']), dialogRows(s)]);
    onShip(2, 'grantOf', () => [R.pick(['SYS_HARM', 'OFF_HELM', 'OFF_SCAN', 'SYS_ADT', 'OFF_GUN'])]);
    onShip(3, 'refitBlock', (s) => [sysIdOf(s), R.pick(['SYS_HARM', 'SYS_HARM', 'SYS_ADT', 'OFF_SCAN', 'SYS_THR'])]);
    onShip(1, 'dropUngranted');
    onShip(1, 'grantFrees', () => [R.pick(['OFF_POL', 'OFF_QM']), R.pick(['OFF_HELM', 'OFF_SCAN', 'OFF_NAV']), priceRows()]);
    call(2, 'fleetConflicts', () => [null, [R.chance(0.9) ? ships.filter(() => R.chance(0.8)) : R.pick<Any>([undefined, [null, {}]])]]);
    onShip(1, 'isDerived');
    call(1, 'isBought', () => { const s = R.pick(ships.filter((x) => Array.isArray(x.enhancementOptions)).concat(ships[0])); return [s, [s, anyId()]]; });
    call(1, 'boughtCount', () => { const s = R.pick(ships.filter((x) => Array.isArray(x.enhancementOptions)).concat(ships[0])); return [s, [s, anyId()]]; });
    onShip(1, 'isPostDestroyed', (s) => [sysOf(s) || { id: 3 }]);
    onShip(3, 'onPost', (s) => [sysIdOf(s)]);
    call(2, 'serves', () => { const s = anyShip(); return [s, [entryOf(s), anyTurn()]]; });
    call(2, 'isLost', () => { const s = anyShip(); return [s, [entryOf(s), anyTurn()]]; });
    call(1, 'currentTurn', () => [null, []]);
    onShip(4, 'postState', (s) => { const x = postSysOf(s); return [x && R.chance(0.9) ? x.id : sysIdOf(s)]; });
    call(3, 'stateText', () => { const s = anyShip(); return [s, [entryOf(s)]]; });
    call(1, 'abilitiesText', () => { const s = anyShip(); return [s, [R.chance(0.9) ? entryOf(s) : null]]; });
    onShip(4, 'describePost', (s) => { const x = postSysOf(s); return [x && R.chance(0.9) ? x.id : sysIdOf(s)]; });
    // the Gunner and the Targeter
    withShip(5, 'gunnerShotBonus', ['OFF_GUN'], (s) => {
        const gun = listOf(s).filter((e: Any) => e.id === 'OFF_GUN').map((e: Any) => sysList(s).find((x: Any) => String(x.id) === String(e.post))).filter(Boolean);
        const w = gun.length && R.chance(0.5) ? R.pick(gun) : R.chance(0.3) ? coveredWeapon(s) : R.chance(0.5) ? lastWeapon(s) : weaponOf(s);
        return [w, R.pick<Any>([true, true, false, 1, undefined])];
    });
    call(1, 'bonusCall', () => { const s = anyShip(); return [s, [weaponOf(s), R.pick<Any>([true, false, 1])]]; });
    withShip(4, 'targeterShotBonus', ['OFF_TARG', 'OFF_TARG2'], (s) => [coveredWeapon(s), R.pick<Any>([true, true, false])]);
    withShip(2, 'targeterCovering', ['OFF_TARG', 'OFF_TARG2'], (s) => [coveredWeapon(s) || { id: 1 }]);
    // moving officers
    withShip(2, 'movableOn', ['OFF_RELI', 'OFF_MWE', 'OFF_GUN', 'OFF_TARG', 'OFF_TURR', 'OFF_EVAN', 'OFF_MWEW', 'OFF_RELIP', 'OFF_EVANP'], (s) => [sysIdOf(s)]);
    withShip(3, 'canManage', ['OFF_RELI', 'OFF_MWE', 'OFF_GUN', 'OFF_TARG', 'OFF_TURR', 'OFF_EVAN', 'OFF_MWEW', 'OFF_RELIP', 'OFF_EVANP'], (s) => [postSysOf(s)]);
    call(1, 'transferOf', () => { const s = anyShip(); return [s, [s, entryOf(s)]]; });
    call(2, 'movingTo', () => { const s = anyShip(); return [s, [s, entryOf(s)]]; });
    onShip(2, 'arrivingAt', (s) => [sysIdOf(s)]);
    call(3, 'destinations', () => { const s = anyShip(); return [s, [s, entryOf(s)]]; });
    onShip(1, 'systemName', (s) => [sysIdOf(s)]);
    call(1, 'postName', () => [null, [sysOf(anyShip())]]);
    call(3, 'moveText', () => { const s = anyShip(); return [s, [s, entryOf(s)]]; });
    call(3, 'summaryOf', () => { const s = anyShip(); return [s, [s, entryOf(s)]]; });
    call(1, 'coverName', () => { const s = anyShip(); return [s, [s, entryOf(s)]]; });
    onShip(1, 'hasOuterBlock');
    onShip(2, 'sideName', () => [R.pick<Any>(['OFF_TARG', 'OFF_TARG2', 'OFF_HELM', undefined])]);
    call(2, 'sideChoices', () => { const s = anyShip(); const l = listOf(s).filter((e: Any) => /TARG/.test(e.id)); return [s, [s, l.length && R.chance(0.8) ? R.pick(l) : entryOf(s)]]; });
    call(2, 'lobbySwitchSide', () => { const s = anyShip(); const l = listOf(s).filter((e: Any) => /TARG/.test(e.id)); return [s, [s, l.length && R.chance(0.9) ? R.pick(l) : entryOf(s)]]; });
    onShip(2, 'hasPostTooltip', (s) => [postSysOf(s)]);
    call(1, 'arrivalText', () => { const s = anyShip(); return [s, [s, entryOf(s)]]; });
    call(3, 'startPick', () => { const s = R.pick(ships); return [s, [s, entryOf(s)]]; });
    onShip(2, 'pickingEntry');
    call(3, 'isPickTarget', () => {
        const s = P.picking && R.chance(0.7) ? ships.find((x) => P.picking.ship === x) || anyShip() : anyShip();
        const ids = pickDests(s);
        return [s, [s, ids.length && R.chance(0.6) ? sysList(s).find((x: Any) => String(x.id) === String(R.pick(ids))) : sysOf(s)]];
    });
    op(4, 'pickTarget', () => {
        // mostly on the picked ship, at one of his destinations
        const p = P.picking;
        const s = p && R.chance(0.8) ? ships.find((x) => p.ship === x) || anyShip() : anyShip();
        let system = sysOf(s);
        if (p && s && R.chance(0.6)) {
            const ids = pickDests(s);
            if (ids.length) system = sysList(s).find((x: Any) => String(x.id) === String(R.pick(ids))) || system;
        }
        step(s, 'pickTarget', [s, system || { id: 98 }]);
    });
    call(1, 'cancelPick', () => [null, []]);
    call(2, 'setTransfer', () => {
        const s = R.pick(ships);
        const e = entryOf(s);
        return [s, [s, e, e && Array.isArray(e.targets) && e.targets.length && R.chance(0.6) ? R.pick(e.targets) : sysIdOf(s)]];
    });
    call(1, 'cancelTransfer', () => { const s = R.pick(ships); return [s, [s, entryOf(s)]]; });
    call(2, 'transferClaims', () => { const t = ships.filter((x) => Array.isArray(x.officerTransfers)); const s = t.length && R.chance(0.7) ? R.pick(t) : anyShip(); return [s, [s]]; });
    call(1, 'repaint', () => { const s = anyShip(); return [s, [s, R.chance(0.5) ? sysOf(s) : undefined]]; });
    call(1, 'notice', () => [null, [R.pick(['a', 'b'])]]);
    // Fleet Selection moves
    onShip(1, 'shipLevelRow', () => [anyId()]);
    call(3, 'lobbyPostAs', () => { const s = anyShip(); return [s, [s, entryOf(s), sysOf(s)]]; });
    call(2, 'lobbyDestinations', () => { const s = anyShip(); return [s, [s, entryOf(s)]]; });
    onShip(2, 'lobbyEntryAt', (s) => { const l = listOf(s); const e = l.length && R.chance(0.6) ? R.pick(l) : null; return e ? [e.post, R.chance(0.8) ? e.id : anyId()] : [sysIdOf(s), anyId()]; });
    onShip(3, 'setShipLevelRow', () => [R.chance(0.5) ? R.pick(['OFF_POL', 'OFF_QM', 'OFF_BALL', 'OFF_HELM', 'OFF_NAV', 'OFF_SCAN']) : anyId(), R.pick([0, 1, 1, 2])]);
    op(4, 'lobbyMove', () => {
        const s = R.pick(ships);
        const l = listOf(s).filter((e: Any) => REGISTRY.find((o) => o.id === e.id)?.movable);
        const e = l.length && R.chance(0.9) ? R.pick(l) : entryOf(s);
        const d = outcome(() => P.lobbyDestinations(s, e)) as Any;
        const to = 'ok' in d && Array.isArray(d.ok) && d.ok.length && R.chance(0.8) ? R.pick(d.ok) : sysIdOf(s);
        step(s, 'lobbyMove', [s, e, to]);
    });
    onShip(1, 'afterLobbyChange');
    op(3, 'dropDestroyedPosts', () => {
        const s = anyShip();
        const l = sysList(s);
        if (l.length && R.chance(0.6)) { const x = R.pick(l); x.destroyed = true; env.log.push(['destroyed', summarise([s, x])]); }
        step(s, 'dropDestroyedPosts', [s]);
    });
    op(4, 'decorateMenuRows', () => {
        const s = R.chance(0.3) ? shipWith('OFF_TARG', 'OFF_TARG2') : anyShip();
        const system = postSysOf(s);
        const rows = menuRows(s, system);
        step(s, 'decorateMenuRows', [s, system, rows], () => rows);
    });
    // effects
    onFlight(2, 'isActive', () => [R.chance(0.8) ? R.pick(['OFF_SCAN', 'OFF_PILOT', 'OFF_MSL', 'OFF_COOR', 'OFF_TAIL', 'OFF_EVAD', 'OFF_ANTI', 'OFF_HELM']) : anyId()]);
    onFlight(2, 'servingCount', () => [R.pick(['OFF_PILOT', 'OFF_BRCH', 'OFF_GUN', 'OFF_HELM'])]);
    onFlight(2, 'freeJinks');
    withShip(2, 'savedEwBonus', ['OFF_SCAN', 'OFF_WLEAD', 'OFF_LUCK']);
    onFlight(2, 'missileObBonus');
    onFlight(2, 'combatPivotCost', () => [R.pick<Any>([1, 2, 3, 5, '2'])]);
    if (spec.shipManager) onFlight(3, 'waivesCombatPivotPenalty');
    onFlight(2, 'hasTailgunner');
    onFlight(3, 'tailGunLine', () => [R.pick<Any>(['-1 to hit', 'No penalty', undefined])]);
    call(4, 'marinesEliteLine', () => { const s = R.chance(0.8) ? R.pick(flights()) : anyShip(); return [s, [s, sysOf(s) || { id: 1 }, R.pick<Any>(['No', 'Yes', undefined])]]; });
    call(1, 'craftHolding', () => { const s = R.pick(flights()); return [s, [s, sysOf(s) || { id: 1 }]]; });
    call(2, 'breachingFleetCheck', () => [null, [R.chance(0.9) ? ships.filter(() => R.chance(0.8)) : undefined]]);
    withShip(2, 'podAllowance', ['OFF_TROOP']);
    call(2, 'fleetOf', () => { const s = R.pick(ships); return [s, [s]]; });
    call(1, 'podCraftCount', () => { const s = R.pick(flights()); return [s, [s]]; });
    call(3, 'troopAidedCraft', () => { const f = R.pick(flights()); return [f, [f, craftOf(f), anyTurn()]]; });
    call(3, 'troopBonus', () => { const f = R.pick(flights()); return [f, [f, craftOf(f), anyTurn()]]; });
    onShip(1, 'troopBulkheads', () => [R.pick([1, -1])]);
    onFlight(2, 'canEvade');
    onFlight(3, 'pendingEvadeOb');
    withShip(2, 'canAnticipate', ['OFF_ANTI']);
    onShip(1, 'shipRows');
    withShip(2, 'politicalDiscount', ['OFF_POL']);
    call(2, 'shipRowCost', () => { const s = anyShip(); const rows = s && Array.isArray(s.enhancementOptions) ? s.enhancementOptions : []; return [s, [s, rows.length && R.chance(0.9) ? R.pick(rows) : null, R.pick([10, 20, 5])]]; });
    withShip(2, 'freeArmourRows', ['OFF_POL']);
    if (spec.systemEnhancements) withShip(2, 'armourCandidates', ['OFF_POL']);
    onShip(2, 'priceFreeRefits');
    withShip(3, 'armourNextCost', ['OFF_POL'], (s) => [sysOf(s), R.pick([2, 4, 6, 10])]);
    withShip(2, 'armourFreeOpen', ['OFF_POL']);
    withShip(2, 'politicalStatus', ['OFF_POL']);
    op(2, 'decorateArmourRow', () => {
        const s = anyShip();
        const system = sysOf(s) || { id: 1, name: 'x' };
        const row = R.chance(0.8) ? { enhID: 'SYS_HARM', count: R.pick([0, 1]), price: 4, nextPrice: R.pick([4, 6, 10]), note: '' } : { enhID: 'OFF_GUN', count: 0, price: 1 };
        step(s, 'decorateArmourRow', [s, system, row], () => row);
    });
    withShip(4, 'canSpeak', ['OFF_POL'], (s) => [postSysOf(s)]);
    withShip(2, 'warriorEntry', ['OFF_WARR']);
    withShip(2, 'isWarriorPost', ['OFF_WARR'], (s) => [postSysOf(s)]);
    withShip(4, 'chargeHitBonus', ['OFF_WARR'], (s) => {
        const charged = listOf(s).filter((e: Any) => e.id === 'OFF_WARR' && e.charged != null).map((e: Any) => e.charged);
        const t = charged.length && R.chance(0.7) ? ships.find((x) => String(x.id) === String(R.pick(charged))) : null;
        return [weaponOf(s), t || (R.chance(0.9) ? R.pick(ships) : null)];
    });
    withShip(3, 'precisionOpen', ['OFF_WARR']);
    withShip(4, 'precisionWeapon', ['OFF_WARR'], (s) => [lastWeapon(s), R.pick<Any>([true, true, false])]);
    withShip(4, 'precisionStrike', ['OFF_WARR'], (s) => [lastWeapon(s), R.chance(0.9) ? R.pick(ships) : undefined, R.pick<Any>([true, true, false])]);
    withShip(2, 'canCharge', ['OFF_WARR']);
    withShip(4, 'canAnticipateSupreme', ['OFF_WARR'], (s) => [postSysOf(s)]);
    withShip(3, 'declarationCnc', ['OFF_POL', 'OFF_WARR'], () => [R.pick<Any>(['speech', 'anticipation', 'nope'])]);
    withShip(2, 'declared', ['OFF_POL', 'OFF_WARR'], () => [R.pick<Any>(['speech', 'anticipation'])]);
    withShip(3, 'toggleDeclaration', ['OFF_POL', 'OFF_WARR'], () => [R.pick<Any>(['speech', 'anticipation', 'x'])]);
    withShip(2, 'declarationInfo', ['OFF_POL', 'OFF_WARR'], () => [R.pick<Any>(['speech', 'anticipation'])]);
    withShip(3, 'holdsFiringBFCP', ['OFF_SOFT'], (s) => [R.chance(0.7) ? sysList(s).find((x: Any) => x.name === 'hyachComputer') || sysOf(s) : sysOf(s)]);
    withShip(2, 'bfcpHeldBack', ['OFF_SOFT'], (s) => [R.chance(0.7) ? sysList(s).find((x: Any) => x.name === 'hyachComputer') || sysOf(s) : sysOf(s)]);
    withShip(2, 'computerBonus', ['OFF_SOFT'], (s) => [R.chance(0.7) ? sysList(s).find((x: Any) => x.name === 'hyachComputer') || sysOf(s) : sysOf(s)]);
    withShip(2, 'bfcpLine', ['OFF_SOFT'], (s) => [R.chance(0.7) ? sysList(s).find((x: Any) => x.name === 'hyachComputer') || sysOf(s) : sysOf(s), R.pick<Any>(['1/3', '0/2', '4', 5, '1/x'])]);
    withShip(2, 'specialistReuseList', ['OFF_SOFT']);
    withShip(2, 'specialistReusable', ['OFF_SOFT'], () => [R.pick<Any>([{ specAllocatedCount: { Defence: 1, Sensor: 0 } }, { specAllocatedCount: { Weapon: 2 } }, null, {}]), R.pick(['Defence', 'Sensor', 'Weapon', 'Targeting'])]);
    onShip(3, 'summaryLine');

    // lobby writes through the real systemEnhancements, damage, and the clock
    if (spec.systemEnhancements) {
        op(5, 'SE.set', () => {
            const s = R.pick(ships);
            const offers = Array.isArray(s.systemEnhancementOffers) ? s.systemEnhancementOffers : [];
            const o: Any = offers.length ? R.pick<Any>(offers) : null;
            step(s, 'SE.set', [s, o ? o[4] : sysIdOf(s), o && R.chance(0.9) ? o[0] : anyId(), R.pick([0, 1, 1, 1, 2])]);
        });
        onShip(3, 'SE.menuRowsFor', (s) => [postSysOf(s)]);
        onShip(1, 'SE.dropDestroyed');
        onShip(1, 'SE.apply');
        onShip(1, 'SE.totalCost');
    }
    if (gd) {
        op(3, 'clock', () => {
            const was = { turn: gd.turn, gamephase: gd.gamephase };
            if (R.chance(0.5)) gd.turn = R.pick<Any>([fx.turn, fx.turn + 1, fx.turn - 1, 1, 0, '3']);
            if (!spec.lobby && R.chance(0.5)) gd.gamephase = R.pick<Any>([1, 2, 3, '3', 4]);
            if (spec.lobby && R.chance(0.15)) gd.gamephase = R.pick<Any>([-2, 1]);
            if (R.chance(0.1)) gd.waiting = !gd.waiting;
            if (R.chance(0.05)) gd.replay = !gd.replay;
            if (R.chance(0.1)) gd.thisplayer = R.pick([1, 2, 3]);
            if (spec.lobby && R.chance(0.1)) gd.selectedSlot = R.pick<Any>([1, 2, '1', null]);
            env.log.push(['clock', was, { turn: gd.turn, gamephase: gd.gamephase, waiting: gd.waiting, replay: gd.replay, thisplayer: gd.thisplayer, slot: gd.selectedSlot }]);
        });
    }

    const total = ops.reduce((n, [w]) => n + w, 0);
    const nSteps = Number(process.env.OFL_STEPS || 1400);
    for (let k = 0; k < nSteps; k++) {
        let roll = R.next() * total;
        for (const [w, , fn] of ops) { roll -= w; if (roll < 0) { fn(); break; } }
    }
    // every unit once more through the summary and the list
    for (const s of ships) { step(s, 'listFor', [s]); step(s, 'summaryLine', [s]); }
}

// ---------------------------------------------------------------------------------------------- worlds

interface Result { log: unknown[]; state: unknown; shape: unknown; officers: unknown }

const officersState = (P: Any) => {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(P)) if (typeof P[k] !== 'function' && k !== 'picking') out[k] = toPlain(P[k]);
    out.picking = P.picking ? { ship: P.picking.ship && P.picking.ship.id, rest: summarise(P.picking) } : P.picking;
    return out;
};

function runLegacy(spec: Spec): Result {
    const env: Env = { log: [] };
    active = env;
    const fx = makeFixture(spec.seed, spec.lobby);
    const g = makeCollaborators(spec, fx);
    const W: LegacyWorld = createLegacyWorld(spec.systemEnhancements ? FILES : ['client/officers.js'], g);
    const P = W.officers;
    const shape = { keys: forInKeys(P), plain: toPlain(P) };
    runSteps(P, W.systemEnhancements, fx, spec, env, g.gamedata);
    return { log: env.log, state: toPlain(fx.ships), shape, officers: officersState(P) };
}

function runTs(spec: Spec): Result {
    const env: Env = { log: [] };
    active = env;
    const fx = makeFixture(spec.seed, spec.lobby);
    const globals = makeCollaborators(spec, fx);
    const w = window as Any;
    const g = globalThis as Any;
    const keys = [...GLOBAL_KEYS, 'systemEnhancements', 'officers'];
    const saved = new Map<string, PropertyDescriptor | undefined>();
    for (const k of keys) { saved.set('w:' + k, Object.getOwnPropertyDescriptor(w, k)); saved.set('g:' + k, Object.getOwnPropertyDescriptor(g, k)); }
    try {
        for (const k of [...GLOBAL_KEYS, 'systemEnhancements']) {
            for (const obj of [w, g]) {
                if (k in globals) Object.defineProperty(obj, k, { value: globals[k], configurable: true, writable: true, enumerable: true });
                else delete obj[k];
            }
        }
        loadPortedFiles(spec.systemEnhancements ? FILES : ['client/officers.js'], window);
        const P = w.officers;
        const shape = { keys: forInKeys(P), plain: toPlain(P) };
        runSteps(P, w.systemEnhancements, fx, spec, env, globals.gamedata);
        return { log: env.log, state: toPlain(fx.ships), shape, officers: officersState(P) };
    } finally {
        for (const k of keys) {
            for (const [obj, tag] of [[w, 'w:'], [g, 'g:']] as const) {
                const d = saved.get(tag + k);
                if (d) Object.defineProperty(obj, k, d); else delete obj[k];
            }
        }
    }
}

const N = Number(process.env.OFL_N || 40);
const SPECS: Spec[] = Array.from({ length: N }, (_, i) => ({
    seed: 4201 + i * 53, lobby: i % 2 === 0,
    gamedata: i % 9 !== 8, isMyShip: i % 4 !== 3, fleetRefresh: i % 3 !== 2, getShip: i % 5 !== 4,
    shipManager: i % 7 !== 6, systemEnhancements: i % 2 === 0 ? i % 10 !== 8 : i % 6 !== 5,
    battleDamage: i % 3 !== 1, webglScene: i % 4 !== 1, swm: i % 5 !== 2, savedOrders: i % 6 !== 3
}));
const labelOf = (s: Spec) => `seed ${s.seed} ${s.lobby ? 'LOBBY' : 'GAME'}` + (['gamedata', 'isMyShip', 'fleetRefresh', 'getShip', 'shipManager', 'systemEnhancements', 'battleDamage', 'webglScene', 'swm', 'savedOrders'] as const)
    .filter((k) => !s[k]).map((k) => ' no ' + k).join('');

const allLegacyLog: Any[] = [];

describe('client/officers.js, first half (window.officers: registry, posts, lobby list, blocks, moves, effects)', () => {
    it('publishes the same members, in the same order, with the same names and data', () => {
        const legacy = runLegacy({ ...SPECS[0]!, seed: 1 });
        const ts = runTs({ ...SPECS[0]!, seed: 1 });
        expect(ts.shape).toEqual(legacy.shape);
        expect((legacy.shape as Any).keys.length).toBe(423); // 333 methods and the data tables
        expect(OWN_KEYS.length).toBe(172); // ID_PREFIX .. summaryLine
    });

    describe.each(SPECS.map((s) => [labelOf(s), s] as const))('%s', (_label, spec) => {
        it('gives the same results, call logs, pick state and final fixture', () => {
            const legacy = runLegacy(spec);
            const ts = runTs(spec);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((entry, i) => expect([i, entry]).toEqual([i, legacy.log[i]]));
            expect(ts.state).toEqual(legacy.state);
            expect(ts.officers).toEqual(legacy.officers);
            for (const e of legacy.log) allLegacyLog.push(e);
        });
    });

    it('guards: every first-half method is called often, reaches several answers, and mostly does not throw', () => {
        const steps = allLegacyLog.filter((e) => e[0] === 'step');
        const stats = new Map<string, { n: number; threw: number; values: Set<string> }>();
        for (const e of steps) {
            const st = stats.get(e[1]) ?? { n: 0, threw: 0, values: new Set<string>() };
            st.n++;
            if ('threw' in e[3]) st.threw++; else st.values.add(JSON.stringify(e[3].ok ?? null).slice(0, 300));
            stats.set(e[1], st);
        }
        const okOf = (m: string) => steps.filter((e) => e[1] === m && 'ok' in e[3]).map((e) => e[3].ok);
        const calls = (name: string) => allLegacyLog.filter((e) => e[0] === name).length;
        const strings = (m: string) => new Set(okOf(m).filter((v) => typeof v === 'string'));
        const methods = OWN_KEYS.filter((k) => typeof REF[k] === 'function');
        const g = {
            steps: steps.length,
            threw: steps.filter((e) => 'threw' in e[3]).length,
            postStates: [...new Set(okOf('postState'))].map(String).sort().join(','),
            placedBlockTexts: strings('placedBlock').size,
            fleetBlockTexts: strings('fleetBlock').size,
            dialogBlockTexts: strings('dialogBlock').size,
            refitBlockTexts: strings('refitBlock').size,
            stateTexts: strings('stateText').size,
            gunner: [...new Set(okOf('gunnerShotBonus'))].sort().join(','),
            targeter4: okOf('targeterShotBonus').filter((v) => v === 4).length,
            lobbyMoved: okOf('lobbyMove').filter((v) => v === true).length,
            lobbyMoveRefused: okOf('lobbyMove').filter((v) => v === false).length,
            switched: okOf('lobbySwitchSide').filter((v) => v === true).length,
            picked: okOf('pickTarget').filter((v) => v === true).length,
            refunded: okOf('dropDestroyedPosts').filter((v) => Array.isArray(v) && v.length).length,
            ungranted: okOf('dropUngranted').filter((v) => Array.isArray(v) && v.length).length,
            fleetDropped: okOf('dropFleetBlockedPlaced').filter((v) => Array.isArray(v) && v.length).length,
            moveTo: okOf('decorateMenuRows').flat().filter((r: Any) => r && Array.isArray(r.moveTo) && r.moveTo.length).length,
            fixedRows: okOf('decorateMenuRows').flat().filter((r: Any) => r && r.fixed).length,
            sideRows: [...okOf('decorateMenuRows'), ...okOf('SE.menuRowsFor')].flat().filter((r: Any) => r && Array.isArray(r.sides)).length,
            troop: [...new Set(okOf('troopBonus'))].sort().join(','),
            eliteTexts: strings('marinesEliteLine').size,
            speak: okOf('canSpeak').filter((v) => v === true).length,
            toggled: okOf('toggleDeclaration').filter((v) => v === true).length,
            charge2: okOf('chargeHitBonus').filter((v) => v === 2).length,
            precision: okOf('precisionStrike').filter((v) => v !== 0).length,
            freeExpert: okOf('freeExpertId').filter((v) => v).length,
            armourCheaper: steps.filter((e) => e[1] === 'armourNextCost' && 'ok' in e[3] && e[3].ok < e[2][2]).length,
            derivedLists: okOf('listFor').filter((v) => Array.isArray(v) && v.length && v.every((x: Any) => !('targets' in x))).length,
            pilots: okOf('freeJinks').filter((v) => v > 1).length,
            settled: calls('gamedata.refreshFleetRow') + calls('webglScene.customEvent'),
            notices: calls('savedOrders.showNotice'),
            getEntry: calls('battleDamage.getEntry'),
            pivot: calls('shipManager.movement.getCombatPivotRotation'),
            chargeRow: calls('shipManager.movement.getChargeRow'),
            getSystem: calls('shipManager.systems.getSystem'),
            getShip: calls('gamedata.getShip'),
            precOpen: okOf('precisionOpen').filter((v) => v === true).length,
            precWeapon: okOf('precisionWeapon').filter((v) => v === true).length
        };
        if (process.env.OFL_STATS) { // a file path: the guard numbers and per-method counts
            fs.writeFileSync(process.env.OFL_STATS, JSON.stringify(g) + '\n' + [...stats].map(([m, s]) => `${m} n=${s.n} threw=${s.threw} vals=${s.values.size}`).join('\n')
                + '\n' + [...new Set(steps.filter((e) => 'threw' in e[3]).map((e) => `THREW ${e[1]}: ${e[3].threw}`))].join('\n'));
        }
        expect.soft(g.steps).toBeGreaterThan(25000);
        expect.soft(g.threw / g.steps).toBeLessThan(0.05);
        const constant = new Set(['repaint', 'notice', 'cancelPick', 'afterLobbyChange', 'startPick', 'setTransfer', 'cancelTransfer', 'troopBulkheads', 'priceFreeRefits',
            'decorateArmourRow', 'currentTurn']);
        for (const m of methods) {
            expect.soft(stats.get(m)?.n ?? 0, m).toBeGreaterThanOrEqual(['currentTurn', 'craftHolding', 'podCraftCount', 'cancelPick', 'notice'].includes(m) ? 40 : 80);
            if (!constant.has(m)) expect.soft(stats.get(m)?.values.size ?? 0, `${m} distinct answers`).toBeGreaterThanOrEqual(2);
        }
        expect.soft(g.postStates).toBe('disabled,killed,moving,null,serving');
        expect.soft(g.placedBlockTexts).toBeGreaterThanOrEqual(15);
        expect.soft(g.fleetBlockTexts).toBeGreaterThanOrEqual(8);
        expect.soft(g.dialogBlockTexts).toBeGreaterThanOrEqual(8);
        expect.soft(g.refitBlockTexts).toBeGreaterThanOrEqual(5);
        expect.soft(g.stateTexts).toBeGreaterThanOrEqual(30);
        expect.soft(g.gunner).toBe('0,3,4');
        expect.soft(g.targeter4).toBeGreaterThanOrEqual(10);
        expect.soft(g.lobbyMoved).toBeGreaterThanOrEqual(20);
        expect.soft(g.lobbyMoveRefused).toBeGreaterThanOrEqual(20);
        expect.soft(g.switched).toBeGreaterThanOrEqual(5);
        expect.soft(g.picked).toBeGreaterThanOrEqual(30);
        expect.soft(g.refunded).toBeGreaterThanOrEqual(15);
        expect.soft(g.ungranted).toBeGreaterThanOrEqual(3);
        expect.soft(g.fleetDropped).toBeGreaterThanOrEqual(3);
        expect.soft(g.moveTo).toBeGreaterThanOrEqual(20);
        expect.soft(g.fixedRows).toBeGreaterThanOrEqual(10);
        expect.soft(g.sideRows).toBeGreaterThanOrEqual(3);
        expect.soft(g.troop).toBe('-1,-3,0');
        expect.soft(g.eliteTexts).toBeGreaterThanOrEqual(4);
        expect.soft(g.speak).toBeGreaterThanOrEqual(5);
        expect.soft(g.toggled).toBeGreaterThanOrEqual(5);
        expect.soft(g.charge2).toBeGreaterThanOrEqual(5);
        expect.soft(g.precision).toBeGreaterThanOrEqual(5);
        expect.soft(g.freeExpert).toBeGreaterThanOrEqual(30);
        expect.soft(g.armourCheaper).toBeGreaterThanOrEqual(10);
        expect.soft(g.derivedLists).toBeGreaterThanOrEqual(200);
        expect.soft(g.pilots).toBeGreaterThanOrEqual(5);
        expect.soft(g.settled).toBeGreaterThanOrEqual(100);
        expect.soft(g.notices).toBeGreaterThanOrEqual(50);
        expect.soft(g.getEntry).toBeGreaterThanOrEqual(50);
        expect.soft(g.pivot).toBeGreaterThanOrEqual(10);
        expect.soft(g.chargeRow).toBeGreaterThanOrEqual(20);
        expect.soft(g.getSystem).toBeGreaterThanOrEqual(20);
    });
});
