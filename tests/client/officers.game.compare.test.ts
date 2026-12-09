/**
 * Legacy vs TS: client/officers.js (window.officers), the SECOND half - every member from summaryLine on (legacy
 * lines ~2198-4327): the Ballistic Officer and Quartermaster previews, the Graviton Controller, the Redline Pilot
 * (its clip: Math.random, fetch, URL.createObjectURL, requestIdleCallback / setTimeout, the <video> and its fades),
 * the Evangelist / War Leader prices and orders, the Analyst, the Electrician's shunt, the Lucky Captain, flight
 * prices, displayStat and the Navigator's ladder, reactor / fire-control / turret / jump / laser / plasma / ion /
 * surge / religious / ELINT bonuses and every Damage / Range / Special / fire-control text rewrite
 * (adjustDataDisplay). Another test covers the first half; its methods run for real here (self-calls).
 *
 * Only officers.js is loaded for real; it calls itself through `this`/`self`, so each world runs its own object.
 * Everything else is page state or still-legacy, and each world gets the SAME hand-written stubs built from its own
 * copy of a seeded fixture, logging every call: gamedata (turn, phase, ships, selectedSlot, isMyShip, isTerrain,
 * getShip and the optional getMaxPoints / fleetCost / bulkCount / refreshFleetRow), shipManager (isDestroyed,
 * getTurnDeployed, systems.isDestroyed / getScannerList, movement.getRedlineRow / isRedlineCooling / ..., power.
 * isOfflineOnTurn / isForcedOffline / getBoost - parts dropped in some seeds), ew.getEWByType, mathlib (distance),
 * systemEnhancements (rows, offers, prices, set, clone, syncTooltip), savedOrders.showNotice, weaponManager,
 * webglScene - each optional in some seeds. Timers and idle callbacks queue on a fake clock fired only by the
 * driver; fetch answers with a synchronous thenable (ok, not ok, rejected) from the fixture; $ is a logging fake
 * (the notice's css/outerHeight answers, stop/css/fadeTo/hide on the video, a fade's callback queued); the
 * <video> is a real jsdom element (play/pause stubbed), snapshotted after each step.
 *
 * Fleets mix game ships (ship.officers: posts, out/how, moving, abilities, armed, units; enemy ships with none),
 * lobby ships (bought rows, placed rows, offers - the derived list) and flights (crafts keyed by id with holes,
 * shunt guns, heavy weapons, tail guns, Marines). A seeded driver calls every member with arguments drawn by
 * parameter name from realistic pools (description strings like "12-24", "on a 17+ (d20)", fire-control
 * triples, ELINT and Rad Cannon sentences), changes phase / turn / officers' state between calls, fires timers,
 * idle callbacks and fade callbacks. Results (including thrown errors), call logs, timers, the DOM, the object's
 * state and the touched ships after each step, every ship every 25 steps and at the end must match.
 */
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, runInWorld, type LegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;

interface Stats { [k: string]: number }
interface Env { log: unknown[]; stats: Stats }
let active: Env = { log: [], stats: {} };
const note = (name: string, args: unknown[]) => { active.log.push([name, summarise(args)]); };
const bump = (k: string, n = 1) => { active.stats[k] = (active.stats[k] ?? 0) + n; };
const fn = (name: string, impl: (...a: Any[]) => unknown) =>
    ({ [name]: function (...args: Any[]) { note(name, args); return impl(...args); } })[name]!;

/* ------------------------------------------------------------------ the registry and the member list, read once */

const PROBE: LegacyWorld = createLegacyWorld(['client/officers.js'], {});
const REG: Any[] = toPlain(PROBE.officers.REGISTRY) as Any[];
const ALL_KEYS: string[] = Object.keys(PROBE.officers);
const AREA_KEYS = ALL_KEYS.slice(ALL_KEYS.indexOf('summaryLine'));
const PARAMS: Record<string, string[]> = {};
for (const k of AREA_KEYS) {
    const v = PROBE.officers[k];
    if (typeof v !== 'function') continue;
    const m = /^function\s*[\w$]*\s*\(([^)]*)\)/.exec(String(v));
    PARAMS[k] = m && m[1]!.trim() ? m[1]!.split(',').map((s) => s.trim()) : [];
}
const METHODS = Object.keys(PARAMS);

const SHIP_IDS = REG.filter((o) => !o.flight && !o.placed).map((o) => o.id as string);
const PLACED_IDS = REG.filter((o) => o.placed).map((o) => o.id as string);
const FLIGHT_IDS = REG.filter((o) => o.flight).map((o) => o.id as string);
const KEY_SHIP = ['OFF_BALL', 'OFF_QM', 'OFF_GRAV', 'OFF_EVAN', 'OFF_WLEAD', 'OFF_ANLY', 'OFF_LUCK', 'OFF_LASR', 'OFF_PLAS', 'OFF_ION', 'OFF_SURG',
    'OFF_RELI', 'OFF_TECH', 'OFF_JUMP', 'OFF_ELINT', 'OFF_SOFT', 'OFF_WARR', 'OFF_MWE', 'OFF_NAV', 'OFF_HELM'];
const KEY_PLACED = ['OFF_GUN', 'OFF_TURR', 'OFF_MWEW', 'OFF_RELIP', 'OFF_EVANP'];
const KEY_FLIGHT = ['OFF_REDL', 'OFF_ELEC', 'OFF_EVAD', 'OFF_PILOT', 'OFF_BRCH', 'OFF_TRPOD', 'OFF_DOG', 'OFF_MSL', 'OFF_TAIL'];
const AMMO = ['AMMO_B', 'AMMO_L', 'AMMO_H', 'AMMO_K', 'AMMO_M', 'AMMO_S', 'AMMO_HM', 'MINE_BLB', 'SHELL_X'];
const QM_REFITS = ['SYS_GSGT', 'SYS_ADT', 'IMPR_REA', 'SYS_THR', 'SYS_HARM', 'JUMP_ACC'];
const ABILITIES = ['taunt', 'anticipate', 'wrath', 'glory', 'rotate', 'reroll', 'sure', 'dodge', 'escape', 'initiative', 'ewlast', 'disengage',
    'arming', 'officers', 'hangar', 'ammo', 'cargo'];

/* ------------------------------------------------------------------ the fixture */

interface Spec {
    seed: number; gamedata: boolean; shipsAsObject: boolean; maxPoints: Any; fleetCost: boolean; bulk: boolean; refresh: boolean;
    sm: 'full' | 'noPower' | 'noMovement' | 'bare' | 'absent'; ew: boolean; mathlib: boolean; sysEnh: boolean; savedOrders: 'full' | 'bare' | 'absent';
    idle: boolean; fetch: boolean; weaponManager: boolean;
}

function makeFixture(spec: Spec) {
    const R = createRandom(spec.seed);
    const turn = R.int(1, 6);
    let sid = 0;
    const nextId = () => ++sid;
    const dmgPair = (): Any => R.pick<Any>([[1, 10], [2, 20], [5, 5], [0, 0], [4, 12], [3, 30], [6, 6], [0, 8]]);
    const fc = (): Any => R.pick<Any>([[3, 2, 1], [null, 4, 5], [2, '3', null], [0, 0, 0], [5, 6, 7], 'n/a', undefined]);
    const base = (name: string, extra: Any = {}) => ({
        id: nextId(), name, location: R.pick([0, 0, 1, 2, 3, 4, '2']), destroyed: R.chance(0.08), powerReq: R.pick([0, 0, 2, 3, 4, 6, '5']),
        ...extra
    });
    const weapon = (kind: string): Any => {
        const [lo, hi] = dmgPair();
        const w: Any = base('weapon', { weapon: true, minDamage: lo, maxDamage: hi, fireControl: fc(), firingMode: R.pick([1, 1, 2, '1']), shots: R.pick([1, 2, 3, '2', undefined]), loadingtime: R.pick([1, 1, 2, 3]) });
        if (R.chance(0.3)) { w.minDamageArray = { 1: lo, 2: R.int(0, 4) }; w.maxDamageArray = { 1: hi, 2: R.int(0, 20) }; }
        if (R.chance(0.2)) w.fixedFireControlModes = R.pick<Any>([[2], ['1'], [1, 2], 'x']);
        if (R.chance(0.3)) w.linkedFiringGroup = R.pick([1, 2, 'A']);
        if (R.chance(0.15)) w.isRammingAttack = true;
        if (R.chance(0.25)) w.translateFCtoD100txt = fn('translateFCtoD100txt', (arr: Any) => (Array.isArray(arr) ? arr.join('|') : String(arr)));
        if (R.chance(0.3)) w.boost = R.pick([0, 1, 2, 3, '2', 'x']);
        if (R.chance(0.2)) w.criticals = [{ phpclass: R.pick(['ForcedOfflineForTurns', 'Other']), param: R.pick(['electrician', 'x']), turn: R.int(turn - 2, turn) }];
        if (R.chance(0.3)) w.power = [{ type: R.pick([1, 1, 2, '1']), turn: R.pick([turn, turn, turn - 1, String(turn)]) }];
        switch (kind) {
            case 'laser': if (R.chance(0.5)) w.boost = R.pick([0, 1, 2, 3]);
                w.name = R.pick(['BlastLaser', 'SpinalLaser', 'MediumLaser', 'LtBlastLaser', 'improvedBlastLaser']); w.weaponClass = 'Laser';
                if (R.chance(0.3)) w.weaponClassArray = R.pick<Any>([{ 1: 'Laser', 2: 'Particle' }, { 1: 'Particle', 2: 'Laser' }]); break;
            case 'plasma': w.name = R.pick(['Fuser', 'lightPlasma', 'PlasmaCannon', 'PakmaraPlasmaWeb', 'HeavyPlasma']); w.weaponClass = R.pick(['Plasma', 'Plasma', 'Particle']);
                if (w.weaponClass !== 'Plasma' || R.chance(0.3)) w.weaponClassArray = R.pick<Any>([{ 1: 'Plasma' }, { 1: 'Particle', 2: 'Plasma' }]); break;
            case 'ion': w.name = R.pick(['ionTorpedo', 'RadCannon', 'IonCannon', 'IonBolt']); w.weaponClass = R.pick(['Ion', 'Ion', 'Ballistic']);
                if (w.name === 'RadCannon') { w.minDamage = 0; w.maxDamage = 0; }
                if (R.chance(0.6)) w.boost = R.pick([0, 1, 1, 2]);
                if (R.chance(0.3)) w.weaponClassArray = R.pick<Any>([{ 1: 'Ion' }, { 1: 'Particle', 2: 'Ion' }]); break;
            case 'grav': w.name = R.pick(['GravitonBeam', 'GraviticLance', 'GravitonPulsar']); w.weaponClass = 'Gravitic'; w.damageType = R.pick(['Raking', 'Raking', 'Standard']);
                if (R.chance(0.3)) { w.weaponClassArray = R.pick<Any>([{ 1: 'Gravitic' }, { 2: 'Gravitic' }]); w.damageTypeArray = R.pick<Any>([{ 1: 'Raking' }, { 1: 'Pulse' }]); } break;
            case 'em': w.name = R.pick(['SurgeCannon', 'BurstBeam', 'EMWeapon']); w.weaponClass = 'Electromagnetic';
                if (w.name === 'BurstBeam') { w.minDamage = 0; w.maxDamage = 0; } break;
            case 'matter': w.name = R.pick(['Railgun', 'MatterCannon']); w.weaponClass = 'Matter';
                if (R.chance(0.4)) w.weaponClassArray = R.pick<Any>([{ 1: 'Matter', 2: 'Particle' }, { 1: 'Particle', 2: 'Matter' }]); break;
            case 'ballistic': w.name = R.pick(['ClassSMissileRack', 'ProximityLaserNew', 'BombRack', 'LimpetBore']); w.ballistic = true; w.weaponClass = 'Ballistic';
                if (R.chance(0.5)) w.checkAmmoMagazine = R.pick<Any>([true, true, false]); else w.ammunition = R.pick([0, 3, '5', 10]); break;
            case 'ram': w.name = 'RammingAttack'; w.isRammingAttack = true; w.weaponClass = 'Ramming'; break;
            default: w.name = R.pick(['ParticleCannon', 'StdParticleBeam']); w.weaponClass = 'Particle';
        }
        return w;
    };
    const WEAPON_KINDS = ['laser', 'plasma', 'ion', 'grav', 'em', 'matter', 'ballistic', 'ram', 'other'];

    const ships: Any[] = [];
    const slotOf = () => R.pick(['1', '1', '2', 1]);

    const shipSystems = (): Any[] => {
        const systems: Any[] = [];
        systems.push(base('cnC', R.chance(0.2) ? { specialAbilities: ['FlagBridge'] } : {}));
        if (R.chance(0.25)) systems.push(base('cnC'));
        systems.push(base('scanner', { output: R.int(3, 8), specialAbilities: R.chance(0.3) ? ['ELINT'] : [] }));
        if (R.chance(0.4)) systems.push(base(R.pick(['elintScanner', 'chameleonSensors']), { output: R.int(4, 9) }));
        systems.push(base('reactor', { maxhealth: R.int(10, 30), fixedPower: R.chance(0.3), isTargetable: R.pick<Any>([undefined, true, false]), offline: false }));
        systems.push(base('engine', { output: R.int(4, 12) }));
        for (let i = 0; i < R.int(1, 4); i++) systems.push(base('thruster', { direction: R.pick([1, 2, 2, '2', 3]), output: R.pick([2, 3, 4, '5', 4]) }));
        if (R.chance(0.5)) systems.push(base('jumpEngine', { range: R.pick([0, 20, 25, '15']), weapon: R.chance(0.2), ballistic: R.chance(0.2) }));
        if (R.chance(0.3)) systems.push(base('hyachComputer', { output: R.int(2, 6) }));
        if (R.chance(0.4)) systems.push(base('hangar', { maxhealth: R.int(4, 12), isDockingBay: R.chance(0.2) }));
        if (R.chance(0.5)) systems.push(base('ammoMagazine', { capacity: R.pick([0, 20, 40, '280', 33, 57]) }));
        if (R.chance(0.3)) systems.push(base('PlasmaBattery'));
        systems.push(base('structure', { location: R.pick([0, 1, 2]) }));
        for (const kind of ['laser', 'plasma', 'ion', 'grav', 'em', 'matter', 'ballistic']) if (R.chance(0.7)) systems.push(weapon(kind));
        for (let i = 0; i < R.int(1, 3); i++) systems.push(weapon(R.pick(WEAPON_KINDS)));
        for (const s of systems) { s.offline = R.chance(0.15); s.forcedOff = R.chance(0.3); }
        return systems;
    };
    const postFor = (systems: Any[], post: string): Any => {
        const by = (f: (s: Any) => boolean) => systems.filter(f);
        const cands = post === 'cnc' ? by((s) => s.name === 'cnC')
            : post === 'scanner' ? by((s) => s.name === 'scanner' || s.name === 'elintScanner')
                : post === 'elint' ? by((s) => s.name === 'elintScanner' || s.name === 'chameleonSensors')
                    : post === 'reactor' || post === 'maggrav' ? by((s) => s.name === 'reactor')
                        : post === 'engine' ? by((s) => s.name === 'engine' || s.name === 'thruster')
                            : post === 'jump' ? by((s) => s.name === 'jumpEngine')
                                : post === 'computer' ? by((s) => s.name === 'hyachComputer')
                                    : post === 'hangar' ? by((s) => s.name === 'hangar')
                                        : by((s) => s.weapon);
        const pickFrom = cands.length && R.chance(0.92) ? cands : systems;
        return R.pick(pickFrom).id;
    };
    const entry = (id: string, post: Any): Any => {
        const e: Any = { id, post: R.chance(0.1) ? String(post) : post };
        const r = R.next();
        if (r < 0.12) { e.out = R.pick<Any>([0, turn - 1, turn, turn + 1, String(turn), null]); e.how = R.pick(['disabled', 'killed', 'gone']); }
        if (R.chance(0.06)) e.moving = R.pick<Any>([5, null]);
        if (R.chance(0.45)) {
            e.abilities = {};
            const pool = id === 'OFF_WLEAD' ? ['taunt', 'anticipate', 'wrath', 'glory'] : id === 'OFF_LUCK' ? ['reroll', 'sure', 'dodge', 'escape', 'initiative', 'ewlast', 'disengage'] : ABILITIES;
            for (let i = 0; i < R.int(1, 3); i++) e.abilities[R.pick(pool)] = R.pick<Any>([turn, turn, turn - 1, turn - 2, null, String(turn), 'x']);
        }
        if (R.chance(0.2)) e.armed = R.pick(['reroll', 'sure', 'dodge', 'escape']);
        if (R.chance(0.2)) e.disengage = R.pick<Any>([{ ok: true }, { ok: false }, { ok: 1, range: 4 }]);
        return e;
    };
    const lobbyRows = (systems: Any[], flight: boolean): Any => {
        const rows: Any[] = [];
        const pool = flight ? FLIGHT_IDS : SHIP_IDS;
        const key = flight ? KEY_FLIGHT : KEY_SHIP;
        for (let i = 0; i < R.int(1, 5); i++) {
            const id = R.chance(0.7) ? R.pick(key) : R.pick(pool);
            rows.push([id, 'label', R.pick([0, 1, 1, 1, 2, '1']), R.pick([1, 2, 6]), R.pick([10, 25, 40, 57, '30', 0]), R.pick([0, 0, 5]), 0]);
        }
        if (!flight) {
            for (let i = 0; i < R.int(0, 4); i++) rows.push([R.pick(AMMO), 'ammo', R.pick([0, 1, 2, 4, 6]), 40, R.pick([0, 2, 5, 8, 12.5]), R.pick([0, 0, 1]), 0]);
            for (const id of ['IMPR_REA', 'JUMP_ACC']) if (R.chance(0.3)) rows.push([id, 'refit', R.pick([0, 1, 1]), 1, R.pick([0, 15, 40]), 0, 0]);
            if (R.chance(0.1)) rows.push(null);
        }
        const placed: Any[] = [];
        const offers: Any[] = [];
        if (!flight) {
            const weapons = systems.filter((s) => s.weapon);
            for (let i = 0; i < R.int(0, 4); i++) {
                const sys = R.chance(0.8) && weapons.length ? R.pick(weapons) : R.pick(systems);
                const id = R.chance(0.6) ? R.pick(KEY_PLACED) : R.pick(PLACED_IDS);
                placed.push([id, 'placed', R.pick([1, 1, 0]), 1, R.pick([20, 35, '40']), 0, sys.id, R.chance(0.85) ? sys.name : 'other']);
                offers.push([id, sys.id, R.pick([20, 35]), 0, 0, R.pick<Any>([undefined, 1, 2])]);
            }
            for (let i = 0; i < R.int(0, 5); i++) {
                const sys = R.pick(systems);
                const id = R.pick(['SYS_GSGT', 'SYS_ADT', 'SYS_THR', 'SYS_HARM', 'SYS_HARM', 'SYS_OTHER']);
                const count = R.pick([0, 1, 1, 2, 3]);
                placed.push([id, 'refit', count, 3, 0, 0, sys.id, sys.name]);
                if (R.chance(0.85)) offers.push([id, sys.id, R.pick([4, 6, 8, 10]), R.pick([0, 2, 3]), 0]);
            }
        }
        return { rows, placed, offers };
    };
    const craftSystems = (): Any[] => {
        const list: Any[] = [];
        for (let i = 0; i < R.int(1, 3); i++) {
            const w: Any = weapon(R.pick(['other', 'other', 'laser', 'ballistic', 'ion']));
            w.loadingtime = R.chance(0.15) ? 2 : 1;
            if (R.chance(0.4)) w.power = [{ type: 1, turn: R.pick([turn, turn, turn - 1]) }];
            if (R.chance(0.1)) w.loadingtimeArray = { 1: 1, 2: R.pick([1, 3]) };
            if (R.chance(0.2)) w.tailGun = true;
            list.push(w);
        }
        if (R.chance(0.2)) list.push(base(R.pick(['Marines', 'ExtraMarines'])));
        if (R.chance(0.4)) list.push(base('ammoMagazine', { capacity: R.pick([2, 4]) }));
        if (R.chance(0.2)) list.push(base('FighterMissileRack', { missileArray: {}, maxAmount: R.pick([2, '3']) }));
        return list;
    };

    const nShips = R.int(3, 5);
    for (let i = 0; i < nShips; i++) {
        const systems = shipSystems();
        const lobby = R.chance(0.35);
        const own = i < 2 || R.chance(0.6);
        const ship: Any = {
            id: R.chance(0.15) ? String(100 + i) : 100 + i, name: `Ship${i}`, userid: own ? 1 : 2, team: own ? R.pick<Any>([1, 1, '1']) : 2, slot: slotOf(),
            faction: R.pick(['Narn Regime', 'Narn Regime', 'Llort', 'Earth Alliance']), shipSizeClass: R.pick([1, 2, 3, 3, '3', 4]), Enormous: R.chance(0.1),
            pointCost: R.pick([400, 550.5, 800, '650']), pointCostEnh: R.pick([0, 40, '25']), pointCostEnh2: R.pick([0, 10]), pointCostSysEnh: R.pick([0, 30]),
            systems, deployTurn: R.pick([1, 1, 1, turn + 1]), destroyedFlag: R.chance(0.06), mine: R.chance(0.05), remoteControl: R.chance(0.04),
            position: { q: R.int(-12, 12), r: R.int(-12, 12) }, movement: [],
            iniativebonus: R.pick([0, 5, 10, '15']), offensivebonus: R.pick([0, 2, 3]), forwardDefense: R.pick([10, 12, 14]), sideDefense: 13,
            turncost: R.pick([0, 0.33, 0.5, 0.66, 1, 1.5, 2, 99, 0.1]), pivotcost: R.pick([0, 1, 2, 3, 99]), rollcost: R.pick([1, 2, 4]), accelcost: R.pick([0, 2, 3, 4, 100]),
            freethrust: R.pick([0, 6, 8])
        };
        if (R.chance(0.3)) ship.distanceRangeBonus = R.pick<Any>([5, 0, '5', 'x']);
        if (R.chance(0.3)) ship.elintRangeBonus = R.pick<Any>([25, 0, '25']);
        if (R.chance(0.3)) ship.blanketBallistic = R.pick<Any>([3, 0, '2']);
        if (R.chance(0.5)) ship.ballisticSlots = R.pick<Any>([0, 10, '20', 7, 13]);
        if (R.chance(0.5)) ship.ballisticPicks = R.pick<Any>([0, 1, 2, 4, '3']);
        if (R.chance(0.5)) ship.quartermasterPicks = R.pick<Any>([0, 2, 4, '6']);
        if (R.chance(0.2)) ship.warLeaderTaunt = R.pick<Any>([turn, turn - 1, String(turn)]);
        if (R.chance(0.2)) ship.officerLabels = { OFF_WLEAD: 'Shon War Leader', OFF_LUCK: 'Gambler' };
        if (R.chance(0.15)) ship.officerGrants = { OFF_POL: [{ ids: ['OFF_GENE', 'OFF_HELM'], count: R.pick([1, 2]) }] };
        if (R.chance(0.1)) ship.base = true;
        if (R.chance(0.1)) ship.gravitic = true;
        if (R.chance(0.2)) ship.analystScan = { a: R.pick(['arming', 'cargo', 'bogus']), t: R.pick<Any>([100, 101, 102, '103', null]) };
        if (lobby) {
            const L = lobbyRows(systems, false);
            ship.enhancementOptions = L.rows;
            ship.systemEnhancements = R.chance(0.9) ? L.placed : undefined;
            ship.systemEnhancementOffers = L.offers;
        } else if (own) {
            ship.officers = [];
            for (let k = 0; k < R.int(2, 8); k++) {
                const placed = R.chance(0.3);
                const id = placed ? (R.chance(0.7) ? R.pick(KEY_PLACED) : R.pick(PLACED_IDS)) : (R.chance(0.75) ? R.pick(KEY_SHIP) : R.pick(SHIP_IDS));
                const reg = REG.find((o) => o.id === id);
                ship.officers.push(entry(id, postFor(systems, placed ? 'weapon' : reg.post)));
            }
            if (R.chance(0.35)) {
                const e = R.pick<Any>(ship.officers);
                ship.officerTransfers = [{ id: e.id, from: R.chance(0.8) ? e.post : 999, to: R.pick(systems).id }];
            } else if (R.chance(0.2)) ship.officerTransfers = [];
            const wl = ship.officers.find((e: Any) => e.id === 'OFF_WLEAD');
            if (wl && R.chance(0.6)) wl.units = { wrath: R.pick([100, 101, 102, 103, '104']), glory: R.pick([100, 101, 102]) };
            const cnc = systems.find((s) => s.name === 'cnC');
            if (R.chance(0.2)) cnc.warLeaderOrder = R.pick<Any>(['taunt', 'anticipate', 'wrath', null]);
            if (R.chance(0.2)) cnc.warLeaderPick = R.pick<Any>([{ ability: 'wrath', unit: 102 }, { ability: 'glory', unit: 100 }, { ability: 'taunt', unit: 1 }, { ability: 'glory', unit: null }]);
            if (R.chance(0.25)) cnc.luckyOrder = R.pick<Any>(['ewlast', 'disengage', 'initiative', 'reroll', 'bogus']);
        } else if (R.chance(0.3)) {
            ship.officers = [];
        }
        ships.push(ship);
    }
    const nFlights = R.int(1, 3);
    for (let i = 0; i < nFlights; i++) {
        const crafts: Any[] = [];
        for (let c = 0; c < R.int(1, 4); c++) crafts.push({ id: c + 1 + (R.chance(0.2) ? 1 : 0), name: 'fighter', systems: craftSystems(), destroyed: R.chance(0.1) });
        const keyed = R.chance(0.5);
        const systems: Any = keyed ? Object.fromEntries(crafts.map((c) => [c.id, c])) : crafts;
        const own = R.chance(0.75);
        const lobby = R.chance(0.3);
        const ship: Any = {
            id: 200 + i, name: `Flight${i}`, flight: true, userid: own ? 1 : 2, team: own ? 1 : 2, slot: slotOf(), faction: 'Narn Regime', shipSizeClass: -1,
            systems, flightSize: R.pick([1, 2, 6, '3']), maxFlightSize: R.pick([1, 6, 9]), freethrust: R.pick([6, 9, 10, '8', -2]), hasNavigator: R.chance(0.3),
            pointCost: 240, pointCostEnh: 0, deployTurn: 1, destroyedFlag: R.chance(0.05), position: { q: R.int(-20, 20), r: R.int(-20, 20) },
            movement: R.chance(0.4) ? [{ type: 'evade', turn: R.pick([turn, turn - 1]), id: R.pick([-1, 3]) }] : [], redlineRow: R.chance(0.3) ? { type: 'redline' } : null,
            cooling: R.chance(0.3)
        };
        if (R.chance(0.3)) ship.hangarRequired = 'Breaching Pods';
        if (R.chance(0.4)) ship.shuntSplit = { turn: R.pick([turn, turn - 1, String(turn)]), ob: R.pick([0, 1, 2, 5, '1']), thrust: R.pick([0, 1, 3]) };
        if (R.chance(0.3)) ship.electricianShunt = { turn: R.pick([turn, turn - 1]), ob: R.pick([0, 2, '1']), thrust: R.pick([0, 1, 'x']) };
        if (lobby) {
            ship.enhancementOptions = lobbyRows([], true).rows;
        } else if (own || R.chance(0.3)) {
            ship.officers = [];
            const live = crafts.filter(Boolean);
            for (let k = 0; k < R.int(1, 3); k++) ship.officers.push(entry(R.chance(0.8) ? R.pick(['OFF_REDL', 'OFF_ELEC', 'OFF_ELEC', 'OFF_EVAD', 'OFF_BRCH', 'OFF_TAIL']) : R.pick(FLIGHT_IDS), R.pick(live).id));
        }
        ships.push(ship);
    }

    // the Analyst's range edge: an enemy 29, 30 or 31 hexes (along q) from an own ship
    for (const s of ships) if (s.userid === 2 && R.chance(0.6)) {
        const o = R.pick(ships.filter((x) => x.userid === 1));
        s.position = { q: o.position.q + R.pick([29, 30, 30, 31]), r: o.position.r };
    }
    // every key officer somewhere in most seeds: on an own game ship (posted as his post would be), or bought on a lobby ship
    const gameOwn = ships.filter((s) => Array.isArray(s.officers) && s.userid === 1 && !s.flight);
    const lobbyShips = ships.filter((s) => Array.isArray(s.enhancementOptions) && !s.flight);
    for (const id of [...KEY_SHIP, ...KEY_PLACED]) {
        const placed = PLACED_IDS.includes(id);
        if (gameOwn.length && R.chance(0.85)) {
            const s = R.pick(gameOwn);
            s.officers.push(entry(id, postFor(s.systems, placed ? 'weapon' : REG.find((o) => o.id === id).post)));
        }
        if (lobbyShips.length && R.chance(0.5)) {
            const s = R.pick(lobbyShips);
            if (placed) {
                const w = s.systems.filter((x: Any) => x.weapon);
                const sys = w.length ? R.pick<Any>(w) : R.pick<Any>(s.systems);
                (s.systemEnhancements = s.systemEnhancements || []).push([id, 'placed', 1, 1, 35, 0, sys.id, sys.name]);
            } else s.enhancementOptions.push([id, 'label', 1, 1, R.pick([20, 40, '30']), 0, 0]);
        }
    }
    for (const s of gameOwn) {
        if (s.officers.some((e: Any) => e.id === 'OFF_ELINT') && R.chance(0.8)) s.elintRangeBonus = 25;
        if (s.officers.some((e: Any) => e.id === 'OFF_BALL') && R.chance(0.8)) s.distanceRangeBonus = R.pick([5, '5']);
    }
    for (const s of gameOwn) if (R.chance(0.5)) {
        const fcOff = s.officers.filter((e: Any) => ['OFF_GUN', 'OFF_TURR', 'OFF_WARR', 'OFF_MWE', 'OFF_MWEW', 'OFF_LASR', 'OFF_ION'].includes(e.id));
        const e = fcOff.length ? R.pick<Any>(fcOff) : R.pick<Any>(s.officers);
        s.officerTransfers = [{ id: e.id, from: e.post, to: R.pick<Any>(s.systems).id }];
    }
    const gameFlights = ships.filter((s) => s.flight && Array.isArray(s.officers) && s.userid === 1);
    const liveCraft = (s: Any) => (Array.isArray(s.systems) ? s.systems : Object.values(s.systems)).filter(Boolean);
    for (const id of ['OFF_REDL', 'OFF_ELEC', 'OFF_ELEC', 'OFF_EVAD']) if (gameFlights.length && R.chance(0.85)) {
        const s = R.pick(gameFlights);
        s.officers.push(entry(id, R.pick<Any>(liveCraft(s)).id));
    }
    const gd: Any = {
        turn: R.chance(0.1) ? String(turn) : turn, gamephase: R.pick([1, 1, 2, 3, 3, -2, -1, 4, '1', '3']), thisplayer: 1,
        selectedSlot: R.pick<Any>(['1', 1, '2', null]),
        ships: spec.shipsAsObject ? Object.fromEntries(ships.map((s) => [s.id, s])) : ships
    };
    const ewTable: Record<string, Any> = {};
    for (const a of ships) for (const b of ships) if (R.chance(0.4)) ewTable[`${a.id}>${b.id}`] = R.pick<Any>([0, 1, 2, '1.5', 0.5, 'x']);
    const fetchPlan: Any[] = Array.from({ length: 12 }, () => R.pick<Any>(['ok', 'ok', 'notok', 'reject', 'throw']));
    const playPlan: Any[] = Array.from({ length: 12 }, () => R.pick<Any>(['promise', 'promise', 'none', 'object']));
    const notice: Any = { length: R.pick([0, 1, 1]), display: R.pick(['block', 'none', 'block']), top: R.pick(['130px', 'auto', '90px']), height: R.pick([40, 0, 22]) };
    return { gd, ships, turn, ewTable, fetchPlan, playPlan, notice, fleetCostValue: R.pick([0, 1200, 3500.5, '2000']) };
}
type Fixture = ReturnType<typeof makeFixture>;

/** A synchronous thenable, so fetch's chain settles inside the step that started it (same order in both worlds). */
class SyncThen {
    constructor(private value: Any, private rejected = false) { }
    then(onOk?: Any, onErr?: Any): SyncThen {
        const f = this.rejected ? onErr : onOk;
        if (typeof f !== 'function') return this;
        try {
            const r = f(this.value);
            return r instanceof SyncThen ? r : new SyncThen(r);
        } catch (e) { return new SyncThen(e, true); }
    }
    catch(onErr: Any): SyncThen { return this.then(undefined, onErr); }
}

/* ------------------------------------------------------------------ one world's collaborators */

function makeCollaborators(fx: Fixture, spec: Spec) {
    const gd = fx.gd;
    const shipList = () => fx.ships;
    gd.isMyShip = fn('gamedata.isMyShip', (s: Any) => !!s && s.userid == gd.thisplayer);
    gd.isTerrain = fn('gamedata.isTerrain', (size: Any, userid: Any) => Number(size) >= 4 || userid == -5);
    gd.getShip = fn('gamedata.getShip', (id: Any) => shipList().find((s) => s.id == id) ?? null);
    if (spec.maxPoints !== 'absent') gd.getMaxPoints = fn('gamedata.getMaxPoints', () => spec.maxPoints);
    if (spec.fleetCost) gd.fleetCost = fn('gamedata.fleetCost', () => fx.fleetCostValue);
    if (spec.bulk) gd.bulkCount = fn('gamedata.bulkCount', (u: Any) => (u.flight ? 2 : (u.shipSizeClass == 4 ? 'x' : 1)));
    if (spec.refresh) gd.refreshFleetRow = fn('gamedata.refreshFleetRow', () => undefined);

    const clock = { now: 0, nextId: 1, timers: [] as Any[], idle: [] as Any[], fades: [] as Any[], fetches: 0, plays: 0, blobs: 0 };
    const setTimeoutFake = fn('setTimeout', (f: Any, delay: Any) => {
        const id = clock.nextId++;
        clock.timers.push({ id, due: clock.now + Number(delay), f });
        return id;
    });
    const clearTimeoutFake = fn('clearTimeout', (id: Any) => { clock.timers = clock.timers.filter((t) => t.id !== id); });

    const allSystems = (ship: Any) => (Array.isArray(ship.systems) ? ship.systems : Object.values(ship.systems || {}));
    const shipManager: Any = {
        isDestroyed: fn('shipManager.isDestroyed', (u: Any) => !!(u && u.destroyedFlag)),
        getTurnDeployed: fn('shipManager.getTurnDeployed', (u: Any) => u.deployTurn),
        systems: {
            isDestroyed: fn('shipManager.systems.isDestroyed', (_s: Any, sys: Any) => !!(sys && sys.destroyed)),
            getScannerList: fn('shipManager.systems.getScannerList', (s: Any) => allSystems(s).filter((x: Any) => x && /scanner|elintScanner|chameleonSensors/.test(x.name))),
            getSystem: fn('shipManager.systems.getSystem', (s: Any, id: Any) => allSystems(s).find((x: Any) => x && x.id == id) ?? null)
        },
        movement: {
            getRedlineRow: fn('shipManager.movement.getRedlineRow', (s: Any) => s.redlineRow ?? null),
            isRedlineCooling: fn('shipManager.movement.isRedlineCooling', (s: Any) => !!s.cooling),
            getChargeRow: fn('shipManager.movement.getChargeRow', () => null),
            canJink: fn('shipManager.movement.canJink', () => true),
            getCombatPivotRotation: fn('shipManager.movement.getCombatPivotRotation', () => 0)
        },
        power: {
            isOfflineOnTurn: fn('shipManager.power.isOfflineOnTurn', (_s: Any, sys: Any) => !!sys.offline),
            isForcedOffline: fn('shipManager.power.isForcedOffline', (_s: Any, sys: Any) => !!sys.forcedOff),
            getBoost: fn('shipManager.power.getBoost', (sys: Any) => (sys ? sys.boost : undefined))
        }
    };
    if (spec.sm === 'noPower') delete shipManager.power;
    if (spec.sm === 'noMovement') { shipManager.movement = {}; shipManager.power.getBoost = 'not a function'; }
    if (spec.sm === 'bare') { delete shipManager.isDestroyed; delete shipManager.getTurnDeployed; }

    const sysEnh: Any = {
        systemById: fn('systemEnhancements.systemById', (ship: Any, id: Any) => allSystems(ship).find((s: Any) => s && parseInt(s.id, 10) === parseInt(id, 10)) ?? null),
        offerFor: fn('systemEnhancements.offerFor', (ship: Any, sysid: Any, enhID: Any) =>
            (ship.systemEnhancementOffers || []).find((o: Any) => o[0] === enhID && String(o[1]) === String(sysid)) ?? null),
        priceForLevel: fn('systemEnhancements.priceForLevel', (offer: Any, level: Any) => offer[2] + level * (offer[3] || 0)),
        rowFor: fn('systemEnhancements.rowFor', (ship: Any, sysid: Any, enhID: Any) =>
            (ship.systemEnhancements || []).find((r: Any) => r && r[0] === enhID && String(r[6]) === String(sysid)) ?? null),
        rows: fn('systemEnhancements.rows', (ship: Any) => (Array.isArray(ship.systemEnhancements) ? ship.systemEnhancements : [])),
        clone: fn('systemEnhancements.clone', (rows: Any) => rows.map((r: Any) => (Array.isArray(r) ? r.slice() : r))),
        set: fn('systemEnhancements.set', (ship: Any, sysid: Any, enhID: Any, n: Any) => {
            if (!Array.isArray(ship.systemEnhancements)) ship.systemEnhancements = [];
            let row = ship.systemEnhancements.find((r: Any) => r && r[0] === enhID && String(r[6]) === String(sysid));
            if (!row) { row = [enhID, 'refit', 0, 3, 0, 0, sysid, 'x']; ship.systemEnhancements.push(row); }
            const delta = (n - row[2]) * 7;
            row[2] = n;
            ship.pointCostSysEnh = (parseFloat(ship.pointCostSysEnh) || 0) + delta;
            ship.pointCostEnh = (parseFloat(ship.pointCostEnh) || 0) + (enhID === 'SYS_GSGT' ? -3 : 0);
            ship.pointCost = (parseFloat(ship.pointCost) || 0) + delta;
        }),
        syncTooltip: fn('systemEnhancements.syncTooltip', () => undefined),
        label: fn('systemEnhancements.label', (id: Any) => `L:${id}`)
    };

    const chain = (target: Any): Any => {
        const tag = typeof target === 'string' ? target : summarise(target);
        const c: Any = {
            length: target === '#savedOrdersNotice' ? fx.notice.length : 1,
            css: fn('$.css', (arg: Any) => {
                if (typeof arg === 'string') return arg === 'display' ? fx.notice.display : fx.notice.top;
                return c;
            }),
            outerHeight: fn('$.outerHeight', () => fx.notice.height),
            stop: fn('$.stop', () => c),
            fadeTo: fn('$.fadeTo', (_ms: Any, _op: Any, cb: Any) => { if (typeof cb === 'function') clock.fades.push({ tag, cb }); return c; }),
            hide: fn('$.hide', () => c)
        };
        return c;
    };
    const $: Any = function $(sel: Any) { note('$', [sel]); return chain(sel); };

    const fetchFake = fn('fetch', (src: Any) => {
        const plan = fx.fetchPlan[clock.fetches++ % fx.fetchPlan.length];
        if (plan === 'throw') throw new Error('network down');
        if (plan === 'reject') return new SyncThen(new Error('refused'), true);
        return new SyncThen({ ok: plan === 'ok', blob: fn('response.blob', () => new SyncThen({ size: ++clock.blobs, src })) });
    });
    const URLfake = {
        createObjectURL: fn('URL.createObjectURL', (b: Any) => `blob:clip-${b.size}`),
        revokeObjectURL: fn('URL.revokeObjectURL', () => undefined)
    };
    const play = fn('video.play', () => {
        const plan = fx.playPlan[clock.plays++ % fx.playPlan.length];
        if (plan === 'none') return undefined;
        if (plan === 'object') return { catch: 'no' };
        return new SyncThen(new Error('autoplay blocked'), true);
    });
    const pause = fn('video.pause', () => undefined);

    const globals: Record<string, unknown> = { $, setTimeout: setTimeoutFake, clearTimeout: clearTimeoutFake };
    if (spec.gamedata) globals.gamedata = gd;
    if (spec.sm !== 'absent') globals.shipManager = shipManager;
    if (spec.ew) globals.ew = { getEWByType: fn('ew.getEWByType', (type: Any, a: Any, b: Any) => fx.ewTable[`${a && a.id}>${b && b.id}`] ?? 0) };
    if (spec.mathlib) {
        globals.mathlib = {
            getDistanceBetweenShipsInHex: fn('mathlib.getDistanceBetweenShipsInHex', (a: Any, b: Any) => {
                const dq = a.position.q - b.position.q, dr = a.position.r - b.position.r;
                return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
            })
        };
    }
    if (spec.sysEnh) globals.systemEnhancements = sysEnh;
    if (spec.savedOrders === 'full') globals.savedOrders = { showNotice: fn('savedOrders.showNotice', () => { bump('notices'); }) };
    if (spec.savedOrders === 'bare') globals.savedOrders = { showNotice: 'nope' };
    if (spec.weaponManager) globals.weaponManager = { getTailGunMod: fn('weaponManager.getTailGunMod', () => 1), computeOEW: fn('weaponManager.computeOEW', () => 0) };
    globals.webglScene = { customEvent: fn('webglScene.customEvent', () => undefined) };
    if (spec.idle) globals.requestIdleCallback = fn('requestIdleCallback', (f: Any, opts: Any) => { clock.idle.push({ f, opts }); return clock.idle.length; });
    if (spec.fetch) globals.fetch = fetchFake;
    return { globals, clock, URLfake, play, pause };
}
type Collab = ReturnType<typeof makeCollaborators>;

/* ------------------------------------------------------------------ the driver */

const DAMAGE_LINES = ['12-24', '  8 - 16 ', '10', '0', '0-0', '4-10+2', '2d10', 7, '5-5', '1-30', ''];
const RANGE_LINES = ['30/70', '30', ' 12 / 24 ', '0', '0/0', '30/x', 'unlimited', 25, '40/20'];
const VALUE_TEXTS: Record<string, Any[]> = {
    Damage: DAMAGE_LINES,
    Range: RANGE_LINES.concat(['20', 'x']),
    Ammunition: ['10', 'x', 0, '3 rounds', 12, '-1'],
    'Turret Mount': ['Jams on a 17+ (d20) when it fires', 'JAMMED - locked to its last arc', 'Roll on a 5+ (d20); then on a 9+ (d20)', 'none'],
    'Tail Gun': ['-1 to hit', 'Fires aft'],
    Elite: ['Yes', 'No', ''],
    'Bonus Fire Control Points (BFCP)': ['3/6', '2/x', '5', '1/2/3', '0/0'],
    'Fire control (fighter/med/cap)': ['15/10/5', '-/20/25', 'x'],
    Special: [
        'Total rounds: 280/280', 'Total rounds: 12/40<br>Basic: 12',
        'Can target a hex within 20 hexes. Opens a jump point.', 'target a hex within 15 hexes',
        'Structure: 10 boxes damaged.<br> - C&C: critical roll forced (at +2)<br> - Scanner: output reduced by 1.<br> - Engine: output reduced by 2.',
        'SDEW at 50 hexes, SOEW and Disruption at 30 hexes, Blanket protection at 20 hexes: -1 per 4 points allocated.',
        'Range 150 hexes, 120 hexes and 20 hexes per 4 points allocated.', 'Nothing special'
    ],
    Other: ['whatever', 5]
};
const DATA_KEYS = Object.keys(VALUE_TEXTS);
const SPECIAL_BY_NAME: Record<string, string[]> = {
    RadCannon: [VALUE_TEXTS.Special![4], 'Structure: 10 boxes damaged.', 'Scanner: output reduced by 1. Engine: output reduced by 2.'],
    elintScanner: [VALUE_TEXTS.Special![5], VALUE_TEXTS.Special![6], 'Blanket at 20 hexes.'],
    chameleonSensors: [VALUE_TEXTS.Special![5], 'SOEW at 30 hexes'],
    ammoMagazine: [VALUE_TEXTS.Special![0], VALUE_TEXTS.Special![1]],
    jumpEngine: ['Can target a hex within 20 hexes. Opens a jump point.', 'target a hex within 25 hexes', 'within 15 hexes', 'within 0 hexes']
};
const METHOD_VALUES: Record<string, Any[]> = {
    ballisticRangeLine: VALUE_TEXTS.Range!, ballisticAmmunitionLine: VALUE_TEXTS.Ammunition!, ballisticMagazineSpecial: VALUE_TEXTS.Special!,
    turretMountLine: VALUE_TEXTS['Turret Mount']!, radCannonSpecial: VALUE_TEXTS.Special!, elintSpecial: VALUE_TEXTS.Special!,
    bfcpLine: VALUE_TEXTS['Bonus Fire Control Points (BFCP)']!
};
const STAT_FIELDS = ['iniativebonus', 'offensivebonus', 'forwardDefense', 'sideDefense', 'turncost', 'pivotcost', 'rollcost', 'accelcost', 'freethrust', 'critRollMod', 'toHitBonus', 'x'];

interface World { M: Any; get(name: string): Any }

/* Which officers and systems a member is about - the driver hands it ships carrying them and systems of the kind (most of the time). */
interface Family { re: RegExp; ids: string[]; sys?: (s: Any) => boolean; abilities?: string[] }
const cls = (s: Any, c: string) => s.weaponClass === c || (s.weaponClassArray && Object.values(s.weaponClassArray).includes(c));
const FAMILIES: Family[] = [
    { re: /warLeader|WarLeader|leadership|isLed|fleetKey|onBoardUnit|unitHullCost|spentTurn/, ids: ['OFF_WLEAD'], sys: (s) => s.weapon, abilities: ['taunt', 'anticipate', 'wrath', 'glory'] },
    { re: /lucky|Lucky/, ids: ['OFF_LUCK'], abilities: ['reroll', 'sure', 'dodge', 'escape', 'initiative', 'ewlast', 'disengage'] },
    { re: /analyst|Analys/, ids: ['OFF_ANLY'], abilities: ['arming', 'officers', 'hangar', 'ammo', 'cargo'] },
    { re: /shunt|Shunt|lectric|Fried|gunCount|gunMaxDamage|HeavyFighter/, ids: ['OFF_ELEC'], sys: (s) => s.weapon },
    { re: /redline|Redline/, ids: ['OFF_REDL'] },
    { re: /laser|Laser|gunnerServesOn/, ids: ['OFF_LASR', 'OFF_GUN'], sys: (s) => s.weapon && cls(s, 'Laser') },
    { re: /plasma|Plasma|battery/, ids: ['OFF_PLAS'], sys: (s) => (s.weapon && cls(s, 'Plasma')) || s.name === 'PlasmaBattery' },
    { re: /^ion|Ion|radCannon/, ids: ['OFF_ION', 'OFF_GUN'], sys: (s) => s.weapon && (cls(s, 'Ion') || s.name === 'ionTorpedo' || s.name === 'RadCannon') },
    { re: /grav|Grav/, ids: ['OFF_GRAV'], sys: (s) => (s.weapon && cls(s, 'Gravitic')) || s.name === 'thruster' || s.name === 'engine' },
    { re: /surgeDamage|surgeDamageLine/, ids: ['OFF_SURG'], sys: (s) => s.weapon && cls(s, 'Electromagnetic') },
    { re: /religious|modeOne|hitBonus/, ids: ['OFF_RELI', 'OFF_RELIP'], sys: (s) => s.weapon },
    { re: /allistic|distanceRange/, ids: ['OFF_BALL'], sys: (s) => s.ballistic || s.name === 'ammoMagazine' },
    { re: /uartermaster|refit|Refit/, ids: ['OFF_QM'], sys: (s) => s.location != 0 },
    { re: /vangelist|morale|reprice|priceBlueprint|fleetFamily|percentOf|FleetPriced/, ids: ['OFF_EVAN', 'OFF_EVANP', 'OFF_WLEAD'] },
    { re: /turret|Turret/, ids: ['OFF_TURR'], sys: (s) => s.weapon && s.linkedFiringGroup !== undefined },
    { re: /jump/, ids: ['OFF_JUMP'], sys: (s) => s.name === 'jumpEngine' },
    { re: /sensor|elint/, ids: ['OFF_ELINT'], sys: (s) => s.name === 'elintScanner' || s.name === 'chameleonSensors' },
    { re: /reactor|efficientTransfer|surgePower/, ids: ['OFF_TECH', 'OFF_SURG'], sys: (s) => s.name === 'reactor' },
    { re: /FireControl|fireControl/, ids: ['OFF_GUN', 'OFF_WARR', 'OFF_TURR', 'OFF_MWE', 'OFF_MWEW', 'OFF_EVAN'], sys: (s) => s.weapon },
    { re: /displayStat|Iniative|navigator|servingDerived|turnCost/, ids: ['OFF_NAV', 'OFF_HELM', 'OFF_EVAN', 'OFF_WLEAD', 'OFF_GENE'] },
    { re: /bfcp|computer/, ids: ['OFF_SOFT'], sys: (s) => s.name === 'hyachComputer' },
    { re: /tailGun|marines/, ids: ['OFF_TAIL', 'OFF_BRCH', 'OFF_TRPOD'], sys: (s) => s.tailGun || s.name === 'Marines' || s.name === 'ExtraMarines' },
    { re: /flight|Flight|perCraft|priceNote/, ids: ['OFF_MSL', 'OFF_PILOT', 'OFF_BRCH', 'OFF_DOG', 'OFF_EVAN', 'OFF_WLEAD'] }
];
const TEXT_FAMILIES = ['^ion', 'sensor', 'allistic', 'jump', 'bfcp', 'turret', 'FireControl', 'laser', 'plasma', 'grav', 'surgeDamage', 'religious', 'tailGun']
    .map((k) => FAMILIES.find((f) => f.re.source.includes(k))!);

function runSteps(world: World, fx: Fixture, spec: Spec, C: Collab, env: Env) {
    const R: Rand = createRandom(spec.seed * 13 + 5);
    const M = world.M;
    const ships = fx.ships;
    const gd = fx.gd;
    const sysOf = (s: Any): Any[] => {
        const list = Array.isArray(s.systems) ? s.systems : Object.values(s.systems || {});
        const out: Any[] = [];
        for (const x of list) { if (!x) continue; out.push(x); if (Array.isArray(x.systems)) out.push(...x.systems); }
        return out;
    };
    const anyShip = () => R.pick(ships);
    const holds = (s: Any, ids: string[]) => !!s && (
        (Array.isArray(s.officers) && s.officers.some((e: Any) => ids.includes(e.id)))
        || (Array.isArray(s.enhancementOptions) && s.enhancementOptions.some((r: Any) => r && ids.includes(r[0]) && parseInt(r[2], 10) > 0))
        || (Array.isArray(s.systemEnhancements) && s.systemEnhancements.some((r: Any) => r && ids.includes(r[0]) && parseInt(r[2], 10) > 0)));
    const familyShip = (fam: Family | undefined): Any => {
        if (!fam || R.chance(0.3)) return R.chance(0.95) ? anyShip() : R.pick<Any>([null, undefined, {}]);
        const list = ships.filter((s) => holds(s, fam.ids));
        return list.length ? R.pick(list) : anyShip();
    };
    const familySystem = (s: Any, fam: Family | undefined): Any => {
        if (!fam || !s || !s.systems || R.chance(0.25)) return sysPick(s);
        if (R.chance(0.35) && Array.isArray(s.officers)) {
            const posts = s.officers.filter((e: Any) => fam.ids.includes(e.id)).map((e: Any) => sysOf(s).find((x: Any) => String(x.id) === String(e.post))).filter(Boolean);
            if (posts.length) return R.pick(posts);
        }
        const list = fam.sys ? sysOf(s).filter(fam.sys) : [];
        return list.length ? R.pick(list) : sysPick(s);
    };
    const sysPick = (s: Any): Any => {
        if (R.chance(0.04)) return R.pick<Any>([null, undefined]);
        const own = s && s.systems ? sysOf(s) : [];
        if (own.length && R.chance(0.85)) return R.pick(own);
        return R.pick(sysOf(anyShip()));
    };
    const entryPick = (s: Any): Any => {
        const list = s && Array.isArray(s.officers) && s.officers.length ? s.officers : null;
        if (list && R.chance(0.75)) return R.pick(list);
        if (R.chance(0.1)) return R.pick<Any>([null, undefined]);
        const e: Any = { id: R.pick(['OFF_WLEAD', 'OFF_LUCK', 'OFF_X']), abilities: {} };
        for (let i = 0; i < R.int(0, 3); i++) e.abilities[R.pick(ABILITIES)] = R.pick<Any>([fx.turn, fx.turn - 1, null, '1']);
        return e;
    };
    const rowsGen = (): Any[] => {
        const rows: Any[] = [];
        if (R.chance(0.75)) rows.push({ id: R.pick(['OFF_BALL', 'OFF_QM']), count: R.pick([1, 1, 0]), price: 30, step: 0 });
        if (R.chance(0.5)) rows.push({ id: R.pick(['OFF_BALL', 'OFF_QM']), count: 1, price: 30, step: 0 });
        for (let i = 0; i < R.int(0, 5); i++) rows.push({ id: R.pick(AMMO.concat(['IMPR_REA', 'JUMP_ACC'])), count: R.pick([0, 1, 2, 3, 5]), price: R.pick([0, 2, 5, 5, 8, 12.5, 40]), step: R.pick<Any>([0, 0, 1, undefined]) });
        return rows;
    };
    const arg = (method: string, name: string, ctx: Any): Any => {
        switch (name) {
            case 'ship': case 'unit': case 'elint': case 'shooter':
                return R.chance(0.04) ? R.pick<Any>([null, undefined]) : ctx.ship;
            case 'target': return R.chance(0.04) ? null : (R.chance(0.2) ? ctx.ship : anyShip());
            case 'system': case 'weapon': case 'computer': case 'battery':
                return familySystem(ctx.ship, ctx.fam);
            case 'value':
                if (METHOD_VALUES[method]) return R.pick(METHOD_VALUES[method]!);
                if (/Damage|raise|hitBonus/.test(method)) return R.pick(DAMAGE_LINES);
                return R.pick(VALUE_TEXTS[R.pick(DATA_KEYS)]!);
            case 'key': return R.pick(DATA_KEYS);
            case 'ability':
                if (R.chance(0.08)) return R.pick<Any>([null, undefined, 'bogus']);
                if (ctx.fam && ctx.fam.abilities && R.chance(0.8)) return R.pick(ctx.fam.abilities);
                return R.pick(ABILITIES);
            case 'id': case 'enhID':
                if (/Pick$|RowLimit/.test(method) && R.chance(0.7)) return R.pick(AMMO);
                if (method === 'quartermasterPair' && R.chance(0.8)) return R.pick(['SYS_HARM', 'SYS_HARM', 'SYS_GSGT', 'SYS_ADT']);
                if (ctx.fam && R.chance(0.5)) return R.pick(ctx.fam.ids);
                return R.pick<Any>([...KEY_SHIP, ...KEY_FLIGHT, ...KEY_PLACED, ...AMMO, ...QM_REFITS, 'EXP_MOTIV', 'OFF_X', 5, null]);
            case 'entry': return entryPick(ctx.ship);
            case 'serving': return (ctx.ship && Array.isArray(ctx.ship.officers) ? ctx.ship.officers : []).filter(() => R.chance(0.7));
            case 'rows': return R.chance(0.5) && ctx.ship ? (ctx.ship.enhancementOptions || []).filter(Boolean).map((r: Any) => ({ id: r[0], count: parseInt(r[2], 10) || 0, price: parseFloat(r[4]) || 0, step: parseFloat(r[5]) || 0 })) : rowsGen();
            case 'list':
                return Array.from({ length: R.int(0, 5) }, (_, i) => ({ index: i, points: R.pick([4, 6, 8, 8, 10]), id: R.int(1, 9), location: R.pick([0, 1, 2, 2]) }));
            case 'picks': case 'ballisticPicks': return R.pick<Any>([0, 1, 2, 3, 4, '3', undefined, -1]);
            case 'price': return R.pick<Any>([0, 10, 12.5, '15', -3, undefined, 'x', 40]);
            case 'points': return R.pick<Any>([100, 3333.33, -5, '200', 0, 12345.678, undefined, 66.67, 333.34, 6667.67]);
            case 'pct': return R.pick<Any>([5, 25, 1.5, 0.33, 'x', 150, 1.5, 0.33]);
            case 'extra': return R.pick<Any>([0, 100, '50', undefined, 'x', 3]);
            case 'count': case 'n': return R.pick<Any>([0, 1, 2, 3, '2', -1]);
            case 'enhCost': return R.pick<Any>([0, 30, 57, '40', undefined]);
            case 'size': return R.pick<Any>([1, 2, 6, 9, '3', undefined]);
            case 'standard': return R.pick<Any>([1, 6, undefined, '6']);
            case 'max': return R.pick<Any>([10, 40, undefined, 0]);
            case 'field': return method === 'stepShunt' || method === 'allShunt' ? R.pick(['ob', 'thrust', 'thrust', 'x']) : R.pick(STAT_FIELDS);
            case 'step': return R.pick<Any>([1, 1, -1, 2, -2]);
            case 'split': return R.pick<Any>([null, undefined, { ob: 1, thrust: 0 }, { ob: '2', thrust: -1 }, { ob: 0, thrust: 3 }, { ob: 'x' }]);
            case 'src': return R.pick<Any>(['img/redline3.mp4', 'img/redline9.mp4', 'img/redline1.mp4?x', 'x', undefined, 'blob:img/redline2.mp4']);
            case 'arr': return R.pick<Any>([{ 1: 5 }, { 2: 3 }, [0, 7], null, { 1: 0 }]);
            case 'fallback': return R.pick<Any>([4, '6', undefined, 0]);
            case 'enhancement': return [R.pick<Any>([...KEY_FLIGHT, 'OFF_EVAN', 'OFF_EVANP', 'OFF_WLEAD', 'OFF_GENE', 'OFF_HELM', 'OFF_X']), 'label', 1, 1, R.pick([30, 57, '45'])];
            case 'family': return R.pick<Any>(['OFF_EVAN', 'OFF_WLEAD', undefined, 'OFF_X']);
            case 'anyPost': return R.pick<Any>([true, false, undefined]);
            case 'row': return { enhID: R.pick(QM_REFITS.concat(['SYS_X'])), count: R.pick([0, 1, 2]), max: R.pick([1, 2, 3]), price: 5, note: R.pick<Any>([undefined, 'Note.']) };
            case 'before': return R.pick<Any>([0, 15, 40, -10]);
            case 'base': return R.pick<Any>([20, 30, 50, 7, '30']);
            case 'blanket': return R.pick<Any>([2, 4, 'x', 0]);
            case 'flat': case 'boost': case 'bonus': return R.pick<Any>([0, 1, 2, -1, 0, 3]);
            case 'mode': return R.pick<Any>([1, 2, '1', undefined]);
            default: return `?${name}`;
        }
    };

    // the port reads `window.gamedata.x` where legacy reads `gamedata.x` after a window.gamedata guard: same error otherwise
    const run = (f: () => unknown): Any => {
        const out: Any = outcome(f);
        if ('threw' in out) out.threw = out.threw.replace(/\bwindow\./g, '');
        return out;
    };
    const record = (label: string, args: unknown[], out: Any, touched: Any[]) => {
        env.log.push(['step', label, summarise(args), out]);
        if ('threw' in out) bump('throws');
        const video = document.getElementById('redlineClip') as Any;
        env.log.push(['state',
            toPlain({ clip: M.redlineClip, shown: M.redlineClipShown, timer: M.redlineClipTimer, picking: M.warLeaderPicking }),
            touched.map((s) => (s && typeof s === 'object' ? JSON.stringify(toPlain(s)) : s)),
            C.clock.now, C.clock.timers.map((t: Any) => [t.id, t.due]), C.clock.idle.length, C.clock.fades.length,
            video ? [video.outerHTML, video.src, video.muted, video.loop, video.playsInline] : null,
            gd.turn, gd.gamephase]);
    };
    const stats = env.stats;
    const resultKey = (method: string, out: Any) => {
        const k = `${method}`;
        if ('threw' in out) return; // a throw is never one of the outcomes that count
        if (out.ok && !(Array.isArray(out.ok) && !out.ok.length)) bump(`hit:${method}`);
        const s = JSON.stringify(out) + (out.ok === undefined ? JSON.stringify(env.log[env.log.length - 1]) : '');
        const m = distinct.get(k) ?? new Set<string>();
        if (m.size < 40) m.add(s);
        distinct.set(k, m);
    };
    const callMethod = (method: string, args: Any[], touched: Any[]) => {
        const out = run(() => M[method](...args));
        bump(`call:${method}`);
        record(method, args, out, touched);
        resultKey(method, out);
        return out;
    };

    const STEPS = Number(process.env.OFG_STEPS || 700);
    for (let step = 0; step < STEPS; step++) {
        const roll = R.next();
        let ship = R.chance(0.95) ? anyShip() : R.pick<Any>([null, undefined, {}]);
        if (roll < 0.62) {
            const method = R.pick(METHODS);
            const fam = FAMILIES.find((f) => f.re.test(method));
            ship = familyShip(fam);
            const ctx = { ship, fam };
            const args = PARAMS[method]!.map((p) => arg(method, p, ctx));
            if (R.chance(0.05)) args.push('extra-arg');
            callMethod(method, args, args.filter((a) => a && typeof a === 'object' && (a.systems || a.officers || a.enhancementOptions)));
        } else if (roll < 0.74) {
            // adjustDataDisplay with a key that fits the system, and a realistic line
            const fam = R.pick(TEXT_FAMILIES);
            const s0 = familyShip(fam);
            const s = s0 && s0.systems ? s0 : anyShip();
            const system = familySystem(s, fam);
            let key = R.pick(DATA_KEYS);
            if (system && R.chance(0.7)) {
                const n = system.name;
                key = n === 'RadCannon' || n === 'elintScanner' || n === 'chameleonSensors' || n === 'ammoMagazine' ? R.pick(['Special', 'Damage'])
                    : n === 'jumpEngine' ? R.pick(['Range', 'Special']) : n === 'hyachComputer' ? 'Bonus Fire Control Points (BFCP)'
                        : n === 'Marines' || n === 'ExtraMarines' ? 'Elite' : system.tailGun && R.chance(0.4) ? 'Tail Gun'
                            : system.weapon ? R.pick(['Damage', 'Damage', 'Fire control (fighter/med/cap)', 'Range', 'Ammunition', 'Turret Mount']) : key;
            }
            const special = key === 'Special' && system && SPECIAL_BY_NAME[system.name];
            const value = special && R.chance(0.8) ? R.pick(special) : R.pick(VALUE_TEXTS[key] ?? VALUE_TEXTS.Other!);
            const out = callMethod('adjustDataDisplay', [s, system, key, value], [s]);
            if ('ok' in out && JSON.stringify(out.ok) !== JSON.stringify(toPlain(value))) bump(`rewrote:${key}`);
        } else if (roll < 0.80) {
            // redline: the Movement phase opens, a burn, the clip
            const flights = ships.filter((s) => s.flight);
            const f = R.pick(flights);
            const which = R.pick(['prefetchRedlineClip', 'prefetchRedlineClip', 'redlineBurnFeedback', 'playRedlineClip', 'canRedline', 'mayRedlineLand', 'redlineThrustBonus']);
            if (which === 'prefetchRedlineClip' && R.chance(0.6)) gd.gamephase = 2;
            callMethod(which, which === 'prefetchRedlineClip' || which === 'playRedlineClip' ? [] : [f], [f]);
        } else if (roll < 0.86) {
            // a phase / turn / slot change, or an officer's state
            const what = R.int(0, 6);
            if (what === 0) gd.gamephase = R.pick<Any>([1, 1, 2, 3, 3, -2, '1', 4]);
            else if (what === 1) gd.turn = R.pick<Any>([fx.turn, fx.turn, fx.turn + 1, fx.turn - 1, String(fx.turn)]);
            else if (what === 2) gd.selectedSlot = R.pick<Any>(['1', '2', null]);
            else if (what === 3 && ship && Array.isArray(ship.officers) && ship.officers.length) {
                const e = R.pick<Any>(ship.officers);
                if (R.chance(0.5)) { e.out = R.pick<Any>([undefined, 0, fx.turn, fx.turn - 1]); e.how = R.pick(['disabled', 'killed']); } else e.abilities = { [R.pick(ABILITIES)]: R.pick<Any>([fx.turn, fx.turn - 1, null]) };
            } else if (what === 4 && ship && ship.systems) {
                const sys = sysPick(ship);
                if (sys) sys.destroyed = !sys.destroyed;
            } else if (what === 5) M.warLeaderPicking = R.pick<Any>([null, 100, '101', 102]);
            else if (ship) ship.officerTransfers = R.chance(0.5) ? [] : [{ id: R.pick(['OFF_GUN', 'OFF_TURR', 'OFF_MWE']), from: sysPick(ship)?.id, to: 1 }];
            record(`world:${what}`, [], { ok: null }, ship && typeof ship === 'object' ? [ship] : []);
        } else if (roll < 0.92) {
            // time passes: due timers fire, then pending fades complete
            C.clock.now += R.pick([500, 1600, 2300, 5000]);
            const due = C.clock.timers.filter((t: Any) => t.due <= C.clock.now).sort((a: Any, b: Any) => a.due - b.due || a.id - b.id);
            C.clock.timers = C.clock.timers.filter((t: Any) => t.due > C.clock.now);
            for (const t of due) { bump('timersFired'); record('timer', [t.id], run(() => t.f()), []); }
            const fades = C.clock.fades.splice(0);
            for (const f of fades) { bump('fadesDone'); record('fade', [f.tag], run(() => f.cb()), []); }
        } else if (roll < 0.93) {
            const idle = C.clock.idle.splice(0);
            for (const i of idle) { bump('idleRun'); record('idle', [i.opts], run(() => i.f()), []); }
        } else {
            // warLeader / analyst / lucky / shunt flows on an own ship in its phase
            const own = ships.filter((s) => s.userid === 1);
            const s = R.pick(own);
            const flow = R.pick(['warLeader', 'analyst', 'lucky', 'shunt']);
            if (flow === 'warLeader') {
                gd.gamephase = R.pick([1, 3]);
                callMethod('setWarLeaderOrder', [s, R.pick<Any>(['taunt', 'anticipate', null])], [s]);
                callMethod('toggleWarLeaderPick', [s], [s]);
                callMethod('warLeaderState', [s], [s]);
                callMethod('warLeaderPickingFor', [s], [s]);
                callMethod('warLeaderUsed', [s, R.pick(['wrath', 'glory', 'taunt'])], [s]);
                callMethod('pickWarLeaderUnit', [s, anyShip()], [s]);
                callMethod('warLeaderShotBonus', [anyShip(), sysPick(s), anyShip()], []);
            } else if (flow === 'analyst') {
                gd.gamephase = 1;
                const a = familyShip(FAMILIES.find((f) => f.ids.includes('OFF_ANLY')));
                const foes = ships.filter((x) => a && x.team != a.team);
                const t = foes.length && R.chance(0.8) ? R.pick(foes) : anyShip();
                callMethod('mayAnalyse', [a, t, R.pick<Any>([undefined, 'arming', 'cargo', 'officers'])], [a]);
                callMethod('setAnalystScan', [s, t, R.pick<Any>(['arming', 'officers', 'ammo', null])], [s]);
                callMethod('analystClaim', [s], [s]);
                callMethod('canAnalyse', [s, t], [s]);
            } else if (flow === 'lucky') {
                gd.gamephase = R.pick([1, 3]);
                callMethod('setLuckyChoice', [s, R.pick<Any>(['ewlast', 'disengage', 'initiative', 'reroll', null])], [s]);
                callMethod('luckyButtonInfo', [s], [s]);
            } else {
                gd.gamephase = 1;
                const f = R.pick(ships.filter((x) => x.flight));
                callMethod(R.pick(['stepShunt', 'allShunt']), [f, R.pick(['ob', 'thrust']), R.pick([1, -1])], [f]);
                callMethod('electricianButtonInfo', [f], [f]);
            }
        }
        if (step % 25 === 24) env.log.push(['ships', JSON.stringify(toPlain(ships))]);
    }
    env.log.push(['end', JSON.stringify(toPlain(ships)), toPlain(M)]);
    void stats;
}

/* ------------------------------------------------------------------ the two worlds */

const GLOBAL_KEYS = ['gamedata', 'shipManager', 'ew', 'mathlib', 'systemEnhancements', 'savedOrders', 'weaponManager', 'webglScene', '$',
    'setTimeout', 'clearTimeout', 'fetch', 'requestIdleCallback', 'officers'];

interface Result { log: unknown[]; stats: Stats; shape: unknown }
const distinct = new Map<string, Set<string>>();

/** Math.random, URL's statics and the <video>'s play/pause for one run, both worlds from the same answers. */
function withPage<T>(spec: Spec, C: Collab, setLegacyRandom: ((f: () => number) => void) | null, f: () => T): T {
    const R = createRandom(spec.seed * 31 + 1);
    const random = fn('Math.random', () => R.next()) as () => number;
    const savedRandom = Math.random;
    const U = URL as Any;
    const savedURL = [U.createObjectURL, U.revokeObjectURL];
    const proto = (window as Any).HTMLMediaElement.prototype;
    const savedMedia = [proto.play, proto.pause];
    document.getElementById('redlineClip')?.remove();
    try {
        if (setLegacyRandom) setLegacyRandom(random); else Math.random = random;
        U.createObjectURL = C.URLfake.createObjectURL;
        U.revokeObjectURL = C.URLfake.revokeObjectURL;
        proto.play = C.play;
        proto.pause = C.pause;
        return f();
    } finally {
        Math.random = savedRandom;
        [U.createObjectURL, U.revokeObjectURL] = savedURL;
        [proto.play, proto.pause] = savedMedia;
        document.getElementById('redlineClip')?.remove();
    }
}

function runLegacy(spec: Spec): Result {
    const env: Env = { log: [], stats: {} };
    active = env;
    const fx = makeFixture(spec);
    const C = makeCollaborators(fx, spec);
    const W = createLegacyWorld(['client/officers.js'], { ...C.globals, document, URL: C.URLfake });
    const shape = { keys: forInKeys(W.officers), plain: toPlain(W.officers) };
    const world: World = { M: W.officers, get: (k) => W[k] };
    withPage(spec, C, (r) => { W.__random = r; runInWorld(W, 'Math.random = function () { return __random(); };'); },
        () => runSteps(world, fx, spec, C, env));
    return { log: env.log, stats: env.stats, shape };
}

function runTs(spec: Spec): Result {
    const env: Env = { log: [], stats: {} };
    active = env;
    const fx = makeFixture(spec);
    const C = makeCollaborators(fx, spec);
    const w = window as Any;
    const g = globalThis as Any;
    const saved = new Map<string, PropertyDescriptor | undefined>();
    for (const k of GLOBAL_KEYS) { saved.set('w:' + k, Object.getOwnPropertyDescriptor(w, k)); saved.set('g:' + k, Object.getOwnPropertyDescriptor(g, k)); }
    const set = (k: string, v: unknown) => { for (const obj of [w, g]) Object.defineProperty(obj, k, { value: v, configurable: true, writable: true, enumerable: true }); };
    try {
        for (const k of GLOBAL_KEYS) {
            if (k in C.globals) set(k, C.globals[k]);
            else for (const obj of [w, g]) delete obj[k];
        }
        loadPortedFiles(['client/officers.js'], window);
        const shape = { keys: forInKeys(w.officers), plain: toPlain(w.officers) };
        const world: World = { M: w.officers, get: (k) => w[k] };
        withPage(spec, C, null, () => runSteps(world, fx, spec, C, env));
        return { log: env.log, stats: env.stats, shape };
    } finally {
        for (const k of GLOBAL_KEYS) {
            for (const [obj, tag] of [[w, 'w:'], [g, 'g:']] as const) {
                const d = saved.get(tag + k);
                if (d) Object.defineProperty(obj, k, d); else delete obj[k];
            }
        }
    }
}

const SM: Spec['sm'][] = ['full', 'full', 'full', 'noPower', 'full', 'noMovement', 'full', 'bare', 'full', 'absent'];
const SPECS: Spec[] = Array.from({ length: Number(process.env.OFG_N || 80) }, (_, i) => ({
    seed: 5303 + i * 41, gamedata: i % 15 !== 14, shipsAsObject: i % 5 === 2, maxPoints: (['absent', -1, 3500, '5000', 'x', -1] as Any[])[i % 6],
    fleetCost: i % 4 !== 3, bulk: i % 3 !== 1, refresh: i % 4 !== 1, sm: SM[i % SM.length]!, ew: i % 7 !== 6, mathlib: i % 6 !== 5,
    sysEnh: i % 5 !== 4, savedOrders: (['full', 'full', 'bare', 'full', 'absent'] as const)[i % 5]!, idle: i % 2 === 0, fetch: i % 9 !== 8,
    weaponManager: i % 3 !== 2
}));

const total: Stats = {};

/* A known port difference (reported): where legacy reads a global BARE with no guard (systemEnhancements in refitTryCost,
   shipManager in mayRedlineLand / shuntAllowed, gamedata in redlineBurnFeedback / playRedlineClip), the port reads window.X,
   so with that global absent legacy throws a ReferenceError and the port a TypeError. Only that pair is accepted. */
const ABSENT = /^ReferenceError: (systemEnhancements|shipManager|gamedata) is not defined$/;
function knownDifference(tsEntry: unknown, legacyEntry: unknown): unknown {
    const t = tsEntry as Any, l = legacyEntry as Any;
    if (!Array.isArray(t) || !Array.isArray(l) || t[0] !== 'step' || l[0] !== 'step' || t[1] !== l[1]) return tsEntry;
    if (!t[3] || !l[3] || !('threw' in t[3]) || !('threw' in l[3])) return tsEntry;
    if (ABSENT.test(l[3].threw) && /^TypeError: Cannot read properties of undefined \(reading '\w+'\)$/.test(t[3].threw)) {
        total.knownAbsentGlobal = (total.knownAbsentGlobal ?? 0) + 1;
        return [t[0], t[1], t[2], l[3]];
    }
    return tsEntry;
}

describe('client/officers.js second half (window.officers, summaryLine on)', () => {
    it('publishes the same members, in the same order, with the same values', () => {
        const legacy = runLegacy({ ...SPECS[0]!, seed: 1 });
        const ts = runTs({ ...SPECS[0]!, seed: 1 });
        expect(ts.shape).toEqual(legacy.shape);
        expect(AREA_KEYS.length).toBeGreaterThan(200);
        expect(METHODS.length).toBeGreaterThan(180);
    });

    describe.each(SPECS.map((s) => [`seed ${s.seed} sm:${s.sm}${s.sysEnh ? '' : ' no-sysEnh'}`, s] as const))('%s', (_label, spec) => {
        it('gives the same results, call logs, timers, DOM and state after every step', () => {
            const legacy = runLegacy(spec);
            const ts = runTs(spec);
            expect(ts.log.length).toBe(legacy.log.length);
            ts.log.forEach((entry, i) => expect([i, knownDifference(entry, legacy.log[i])]).toEqual([i, legacy.log[i]]));
            for (const [k, v] of Object.entries(legacy.stats)) total[k] = (total[k] ?? 0) + v;
            total.steps = (total.steps ?? 0) + (legacy.log as Any[]).filter((e) => e[0] === 'step').length;
            total.logEntries = (total.logEntries ?? 0) + legacy.log.length;
        });
    });

    it('guards: every member called, most with several different outcomes, the text rewriters rewrite, timers and clips run', () => {
        if (process.env.OFG_STATS) {
            fs.writeFileSync(process.env.OFG_STATS, JSON.stringify(total) + '\n'
                + JSON.stringify([...distinct].filter(([, s]) => s.size < 3).map(([k, s]) => [k, [...s].map((x) => x.slice(0, 80))])) + '\n');
        }
        for (const m of METHODS) expect.soft(total[`call:${m}`] ?? 0, `calls of ${m}`).toBeGreaterThanOrEqual(40);
        // constant answers by design (or for every input the driver can make): left out of the distinct-outcome rule
        const CONSTANT = new Set<string>([]);
        const varied = METHODS.filter((m) => (distinct.get(m)?.size ?? 0) >= 2);
        expect.soft(varied.length, 'methods with 2+ outcomes').toBeGreaterThanOrEqual(METHODS.length - CONSTANT.size);
        for (const m of METHODS) if (!CONSTANT.has(m)) expect.soft(distinct.get(m)?.size ?? 0, `distinct outcomes of ${m}`).toBeGreaterThanOrEqual(2);
        const MIN: Record<string, number> = {
            'rewrote:Damage': 190, 'rewrote:Special': 35, 'rewrote:Range': 14, 'rewrote:Fire control (fighter/med/cap)': 38, 'rewrote:Turret Mount': 10,
            'rewrote:Tail Gun': 15, 'rewrote:Bonus Fire Control Points (BFCP)': 6, 'rewrote:Elite': 1, 'rewrote:Ammunition': 1,
            timersFired: 360, fadesDone: 360, idleRun: 18, notices: 220, knownAbsentGlobal: 1, steps: 60000
        };
        for (const [k, n] of Object.entries(MIN)) expect.soft(total[k] ?? 0, k).toBeGreaterThanOrEqual(n);
        expect.soft(total.throws ?? 0, 'throws').toBeLessThan((total.steps ?? 0) / 8);
    });
});
