/**
 * Recorded results (data/recorded/weaponManager.orders.*.json, recorded while still compared with the frozen legacy client,
 * so they hold what legacy answered) for client/weaponManager.js, PART C - the members from targetShip (legacy line 4107) to the end
 * of the literal, plus cancelFire and the two top-level hit-chance tooltip helpers.
 *
 * weaponManager.js is loaded for real; its self-calls (weaponManager.X) go to the object under test. The members it calls OUTSIDE this part (arc, range-independent hit chance, firing hex, conflict /
 * flight-exclusivity / firing-link / boarding checks) are covered by the other two weaponManager tests, so here
 * they are replaced on the object by logged stubs answering from the fixture. The small
 * helpers they share with this part (unSelectWeapon, isHomingReattack, isMeteorDefenceOrder, stripPairingSuffix,
 * canWeaponCall) stay real.
 *
 * Everything else it talks to is still legacy or page state: shipManager (systems, power, movement), gamedata,
 * mathlib, confirm (error / warning / shadowFighterBomb, which sometimes calls back with flight sizes),
 * webglScene.customEvent (which sometimes presses OK on the vortex-facing and gate-signal panels), UI.vortexFacing,
 * ReinforcementEntry and ballistics (each absent in some seeds), and the weapon objects themselves (hooks such as
 * doMultipleFireOrders, doSpecialTargeting, afterTargetingPass, canSelectForAbduction). Each run gets the same
 * hand-written stubs answering from fields on its own copy of the seeded fixture, every call logged. jQuery and the jsdom DOM are shared; the tooltip element is snapshotted after each hover.
 *
 * Covered: every query over every ship / weapon / fire order (fire-order queries in phases 1, 3 and 5, the
 * display and log lists, damage index vs sweep, range with stealth / jammer / sensors, vortex hex block,
 * blocked hexes, hidden, skin dancing, Fighter Bomb pool / cap / chunk); then a random sequence of targetShip,
 * targetHex (vortex, Fighter Bomb, split and normal orders), the remove-order family, changeShots, cancelFire
 * (ReferenceError without `ballistics`), jump-point and gate-signal transactions; with the fire orders,
 * selection, firing modes and ramWarning snapshotted after every step and the whole fixture recorded at the end (per seed, a log length and a digest).
 */
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { loadJQuery } from './support/pageGlobals';
import { expectRecorded, expectRecordedForAll, stableNumbers } from './support/recorded';
import { forInKeys, toPlain } from './support/plain';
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
    distanceTo(o: Any) { note('pos.distanceTo', [this, o]); return hexDistance(this, o); }
}
function hexDistance(a: Any, b: Any) {
    const dq = a.q - b.q, dr = a.r - b.r;
    return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
}

/** The page's Weapon class (hasHexWeaponsSelected's instanceof); most fixture weapons are instances. */
class FakeWeapon {}

/** Thrown messages: the port reads collaborators through window. */
function result(fn: () => unknown): { ok: unknown } | { threw: string } {
    try {
        return { ok: digest(fn()) };
    } catch (error) {
        const e = error as Any;
        return { threw: `${e.name}: ${String(e.message).replace(/__vite_ssr_import_\d+__\./g, '').replace(/window\./g, '')}` };
    }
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

const WEAPON_KINDS = ['StdParticleBeam', 'StdParticleBeam', 'MediumLaser', 'MissileRack', 'RammingAttack', 'jumpEngine', 'ShadowFighterBomb',
    'VortexDisruptor', 'TransverseDrive', 'MicroJumpSystem', 'ProximityMine', 'Slicer', 'BoardingAction', 'SensorCharge', 'WalkerDrive'];
const DAMAGE_CLASSES = [undefined, undefined, 'Particle', 'Sweeping', 'HomingMissile', 'abduction', 'jumpexit', 'AutoRam', 'TerrainCrash',
    'SecondAttack', 'Reactor', 'JumpVortex', 'GravityWellPull', 'gateexit', 'Ballistic'];
const SHORT_TYPES = ['HyperspaceJump', 'JumpFailure', 'JumpVortexExit', 'SelfDestruct', 'Boarding', 'EdfExposure', 'SensorCharge', 'Abduction',
    'PoliticalSpeech', 'HangarEscape', 'EMStorm', 'GravityWellCollision', 'TerrainCollision', 'Laser', 'Raking', '', 'jumppoint'];

function makeFixture(seed: number) {
    const R = createRandom(seed);
    /** Answers the stubs give at run time (confirm / panel callbacks); consumed in call order, identically in both worlds. */
    const Rs = createRandom(seed * 31 + 7);
    const T = R.int(3, 8);
    let sid = 100;
    let fid = 5000;
    const gd: Any = {
        turn: T, gamephase: R.pick([1, 3, 3, 5, 2]), thisplayer: R.pick([1, 2]), fxMyTeam: R.pick([1, 2]),
        rules: { desperate: R.pick<Any>([undefined, undefined, 1, 2, -1]) }, selectedSystems: [], ships: []
    };

    const order = (w: Any, type: string, targetid: unknown, extra: Any = {}) => ({
        id: `${extra.shooterid ?? 's'}_${w.id}_${w.fireOrders.length + 1}`, type, shooterid: extra.shooterid, targetid, weaponid: w.id,
        calledid: -1, turn: gd.turn, firingMode: w.firingMode, shots: w.defaultShots, x: 'null', y: 'null', damageclass: 'Sweeping', ...extra
    });

    const weapon = (kind: string): Any => {
        const w: Any = R.chance(0.85) ? new FakeWeapon() : {};
        const hexKind = ['jumpEngine', 'ShadowFighterBomb', 'VortexDisruptor', 'TransverseDrive', 'MicroJumpSystem', 'SensorCharge'].includes(kind);
        Object.assign(w, {
            id: sid++, name: kind, displayName: kind + R.pick(['', '', ' A', ' B', ' b']),
            weapon: R.chance(0.96) ? true : undefined,
            ballistic: kind === 'MissileRack' || kind === 'jumpEngine' ? R.chance(0.8) : R.chance(0.12),
            hextarget: hexKind ? R.chance(0.9) : R.chance(0.08), preFires: R.chance(0.12), autoFireOnly: R.chance(0.04),
            loadingtime: R.int(0, 3), turnsloaded: R.int(0, 4), overloadturns: R.pick<Any>([0, undefined, 2, 5]),
            loadingtimeArray: R.pick<Any>([undefined, [2, 1], { a: 3, b: 5 }, [], [4]]),
            stowed: R.chance(0.04), stowedArcStart: R.pick<Any>([null, undefined, 0, 90]),
            ignoresLoS: R.chance(0.25), overrideCallingRestrictions: R.chance(0.1), canOnlyCalledShot: R.chance(0.04),
            weaponClass: R.pick(['Particle', 'Particle', 'Support', 'Laser', 'Matter']),
            fireControl: [R.chance(0.15) ? null : R.int(0, 3), R.chance(0.15) ? null : R.int(0, 3), R.chance(0.1) ? null : R.int(0, 3)],
            reinforceAmount: R.pick<Any>([undefined, undefined, null, null, null, 2]),
            isBoardingAction: kind === 'BoardingAction' || R.chance(0.02), firingMode: R.int(1, 3),
            hasSpecialTargeting: R.chance(0.1), canSplitShots: kind === 'Slicer' || R.chance(0.12),
            guns: R.pick([1, 1, 1, 2, 3, 0]), defaultShots: R.int(1, 4),
            data: { 'Weapon type': R.pick(['Particle', 'Laser', 'Ballistic', 'JumpPoint', 'Matter']) },
            damageType: R.pick(['Standard', 'Standard', 'Pulse', 'Raking', 'Flash']), range: R.pick([0, 5, 10, 15, 20, 30, 40]),
            factionAge: R.pick([1, 2, 3]), isRammingAttack: kind === 'RammingAttack' || R.chance(0.02),
            designedToRam: R.chance(0.35), multiModeSplit: R.chance(0.06), maxVariableShots: R.int(0, 3), priority: R.int(1, 6),
            alwaysHideFireOrders: R.chance(0.25), linkedFiringGroup: R.pick(['g1', 'g2', undefined]), flightExclusiveGroup: R.pick(['fx1', 'fx2']),
            canShootMines: R.chance(0.3), fireOrders: [], damage: [],
            fxConflict: R.chance(0.04), fxFlightBlock: R.chance(0.05), fxLinkBlock: R.chance(0.07), fxArc: R.int(0, 3), fxChance: R.chance(0.2) ? R.pick([0, 0.5, 1, -1]) : R.int(-30, 95),
            fxDestroyed: R.chance(0.05), fxOffline: R.chance(0.06)
        });
        if (kind === 'ShadowFighterBomb') w.bombHangarIndex = R.pick<Any>([undefined, null, 0, 1, '1']);
        if (kind === 'ProximityMine') w.potentialTargets = R.chance(0.7) ? { 1: true, 2: true, 3: true, 5: true } : undefined;
        if (kind === 'WalkerDrive' || R.chance(0.04)) {
            const yes = R.chance(0.6);
            w.canSelectForAbduction = logged(`${kind}.canSelectForAbduction`, () => yes);
        }
        if (R.chance(0.12)) w.afterTargetingPass = logged(`${kind}.afterTargetingPass`, () => undefined);
        if (w.hasSpecialTargeting) {
            w.doSpecialTargeting = logged(`${kind}.doSpecialTargeting`, (shooter: Any, target: Any) => {
                if (Rs.chance(0.4)) return false;
                w.fireOrders.push(order(w, 'normal', target.id, { shooterid: shooter.id, damageclass: 'special' }));
                return true;
            });
        }
        if (w.canSplitShots || R.chance(0.03)) {
            const max = R.int(1, 3);
            const make = (shooter: Any, targetid: unknown, how: number) => {
                if (how === 0) return null;
                if (how === 1) return order(w, 'normal', targetid, { shooterid: shooter.id });
                if (how === 2) return [];
                return [order(w, 'normal', targetid, { shooterid: shooter.id, hitmod: 1 }), order(w, 'normal', targetid, { shooterid: shooter.id, hitmod: 2 })];
            };
            w.doMultipleFireOrders = logged(`${kind}.doMultipleFireOrders`, (shooter: Any, target: Any) => make(shooter, target.id, Rs.int(0, 3)));
            w.doMultipleHexFireOrders = logged(`${kind}.doMultipleHexFireOrders`, (shooter: Any, hex: Any, pref: Any) => make(shooter, pref ?? -1, Rs.int(0, 3)));
            w.checkFinished = logged(`${kind}.checkFinished`, () => w.fireOrders.length >= max);
        }
        if (R.chance(0.3)) w.onFireOrderCreated = logged(`${kind}.onFireOrderCreated`, (fire: Any) => { fire.notes = 'stamped'; });
        if (w.reinforceAmount != null && R.chance(0.85)) {
            const ok = R.chance(0.6);
            w.checkReinforcement = logged(`${kind}.checkReinforcement`, () => ok);
        }
        if (R.chance(0.1)) { const ok = R.chance(0.5); w.isCraftEligible = logged(`${kind}.isCraftEligible`, () => ok); }
        if (kind === 'SensorCharge' || R.chance(0.05)) w.isHexOnFiringArc = logged(`${kind}.isHexOnFiringArc`, (_s: Any, hex: Any) => (hex.q & 1) === 0);
        if (w.multiModeSplit) {
            w.removeAllMultiModeSplit = logged(`${kind}.removeAllMultiModeSplit`, () => { w.fireOrders.splice(0); });
            w.removeMultiModeSplit = logged(`${kind}.removeMultiModeSplit`, () => { w.fireOrders.pop(); });
        }
        if (R.chance(0.5)) w.recalculateFireOrders = logged(`${kind}.recalculateFireOrders`, (_s: Any, i: number) => { for (const f of w.fireOrders.slice(i)) f.hitmod = 0; });
        return w;
    };

    const nShips = R.int(7, 11);
    const ships: Any[] = [];
    const allWeapons: Any[] = [];
    for (let i = 1; i <= nShips; i++) {
        const kind = R.pick(['ship', 'ship', 'ship', 'flight', 'flight', 'terrain', 'gate', 'gate', 'base', 'mine']);
        const flight = kind === 'flight';
        const terrain = kind === 'terrain' || kind === 'gate';
        const ship: Any = {
            id: R.chance(0.05) ? String(i) : i, name: `Ship ${i}`, team: R.pick([1, 2]), userid: terrain ? -5 : R.pick([1, 2, 3]),
            flight: flight ? true : R.pick<Any>([false, undefined]), flightSize: flight ? R.int(1, 6) : R.pick<Any>([undefined, 0]),
            shipSizeClass: flight ? -1 : terrain ? 5 : kind === 'mine' ? R.pick([0, 1]) : R.pick([0, 1, 2, 3]),
            Huge: kind === 'terrain' ? R.pick([0, 0, 1, 2]) : R.pick([0, 0, 0, 0, 0, 1]), Enormous: kind === 'terrain' ? R.chance(0.7) : R.chance(0.05),
            mine: kind === 'mine' ? true : undefined, base: kind === 'base',
            faction: flight && R.chance(0.95) ? 'Shadows' : R.pick(['Earth Alliance', 'Narn Regime', 'Torvalus Speculators', 'Shadows', 'Earth Alliance']),
            skinDancing: R.pick<Any>([{}, {}, {}, {}, {}, R.chance(0.3) ? undefined : {}, { 3: true }, { 2: 'Failed' }, { 4: false }, { 1: true, 5: true }]),
            attached: R.pick<Any>([undefined, {}, {}, { 2: 1 }]), hasAttached: R.pick<Any>([undefined, {}, { 3: 1 }]),
            removed: R.chance(0.03), hexOffsets: terrain && R.chance(0.4) ? [{ q: 1, r: 0 }, { q: 0, r: 1 }] : R.pick<Any>([undefined, []]),
            systems: [], fireOrders: [],
            fxDestroyed: R.chance(0.06), fxUntargetable: R.chance(0.04), fxDisabled: R.chance(0.04), fxAdrift: R.chance(0.04),
            fxUncontrolled: flight && R.chance(0.08), fxHalfPhased: R.chance(0.12), fxVortexHeld: R.chance(0.1), fxExitHeld: R.chance(0.4),
            fxPos: new Pos(R.int(-8, 8), R.int(-8, 8)), fxHeading: R.pick([0, 30, 59, 60, 90, 180, 299, 300, 330]),
            fxSpecials: ['AdvancedSensors', 'ImprovedSensors', 'Cloaking'].filter((x) => R.chance(x === 'Cloaking' && flight ? 0.01 : 0.15)),
            fxLastMove: R.pick<Any>([null, { facing: R.int(0, 5) }, {}]),
            fxCanSignal: R.chance(0.8), fxArrival: R.chance(0.6), fxMaxHold: R.int(1, 4), fxSourceIdx: R.int(1, nShips + 2), fxGateEngine: R.pick(['own', 'own', 'none', 'noorders'])
        };
        const S = ship.systems;
        if (flight) {
            const mapmaker = R.chance(0.5);
            for (let f = R.int(1, 5); f > 0; f--) {
                const fighter: Any = { id: sid++, name: 'fighter', fighter: true, systems: [], damage: [] };
                for (let k = R.int(1, 2); k > 0; k--) fighter.systems.push(weapon(R.pick(['StdParticleBeam', 'RammingAttack', 'MissileRack', 'Slicer', 'SensorCharge', 'BoardingAction'])));
                if (mapmaker && R.chance(0.85)) fighter.systems.push(weapon('jumpEngine'));
                if (R.chance(0.3)) fighter.systems.push({ id: sid++, name: R.pick(['fighteradvsensors', 'fighterimprsensors', 'shield']), damage: [] });
                S.push(fighter);
            }
            if (R.chance(0.02)) S.push(null);
            for (const fighter of S) if (fighter) for (const s of fighter.systems) if (s.weapon) allWeapons.push([ship, s]);
        } else {
            const structure: Any = { id: sid++, name: 'structure', location: 0, fxHealth: R.pick<Any>([0, 3, 6, 20, '4']), damage: [] };
            if (R.chance(0.85)) S.push(structure);
            for (let k = R.int(1, 5); k > 0; k--) S.push(weapon(R.pick(WEAPON_KINDS)));
            if (kind === 'gate' || R.chance(0.1)) S.push(weapon('jumpEngine'));
            if (R.chance(0.25)) S.push({ id: sid++, name: 'stealth', output: R.int(1, 3), damage: [] });
            if (R.chance(0.25)) S.push({ id: sid++, name: 'jammer', output: R.int(1, 3), fxOfflineLast: R.chance(0.3), damage: [] });
            if (ship.faction === 'Torvalus Speculators' && R.chance(0.9)) S.push({ id: sid++, name: 'ShadingField', active: R.chance(0.4), damage: [] });
            if (ship.fxSpecials.includes('Cloaking') && R.chance(0.9)) S.push({ id: sid++, name: 'CloakingDevice', active: R.chance(0.5), damage: [] });
            if (R.chance(0.25)) S.push({ id: sid++, name: 'fighteradvsensors', damage: [] });
            if (R.chance(0.25)) S.push({ id: sid++, name: 'subsystem', parentId: R.chance(0.7) ? structure.id : 0, damage: [] });
            if (R.chance(0.3) || S.some((s: Any) => s.name === 'ShadowFighterBomb')) {
                for (let h = R.int(1, 2); h > 0; h--) {
                    const hangar: Any = {
                        id: sid++, name: 'ShadowHangar', isShadowHangar: R.chance(0.9), bombGroupIndex: R.pick<Any>([0, 1, '1', undefined]),
                        hangarUsage: R.chance(0.1) ? 'none' : Array.from({ length: R.int(0, 3) }, () => R.chance(0.1) ? null : ({
                            phpclass: R.pick(['ShadowMediumFighterFlight', 'ShadowMediumFighterFlight', 'Other']), cannotLaunch: R.chance(0.15),
                            flightSize: R.pick<Any>([undefined, 3, 6, '4'])
                        })), damage: []
                    };
                    if (R.chance(0.7)) hangar.refreshHangarTooltip = logged('hangar.refreshHangarTooltip', () => undefined);
                    S.push(hangar);
                }
            }
            for (const s of S) if (s.weapon) allWeapons.push([ship, s]);
        }
        ships.push(ship);
    }
    gd.ships = ships;
    const shipIds = ships.map((s) => s.id);

    // Existing fire orders, on every weapon.
    const fireIds: unknown[] = [];
    for (const [ship, w] of allWeapons) {
        for (let k = R.int(0, w.name === 'jumpEngine' ? 4 : 3); k > 0; k--) {
            const type = R.pick(['normal', 'normal', 'ballistic', 'ballistic', 'prefiring', 'intercept', 'selfIntercept', 'meteorDefence']);
            const id = R.chance(0.6) ? fid++ : `${ship.id}_${w.id}_${k}`;
            const targetid = type === 'intercept' && fireIds.length && R.chance(0.8) ? R.pick(fireIds) : R.pick<Any>([...shipIds, -1, -1, String(R.pick(shipIds))]);
            const fire: Any = {
                id, type, shooterid: R.chance(0.9) ? ship.id : R.pick(shipIds), targetid, weaponid: R.chance(0.96) ? w.id : R.pick(allWeapons)[1].id,
                calledid: R.pick<Any>([-1, -1, null, undefined, R.int(100, sid)]), turn: R.pick<Any>([T, T, T, T, T - 1, String(T)]),
                rolled: R.pick<Any>([0, 1, 1, undefined, '2', null]), shotshit: R.int(0, 3), shots: R.int(0, 4), firingMode: R.pick<Any>([1, 2, 3, '2', 5, 7, 'x']),
                damageclass: R.pick(DAMAGE_CLASSES), notes: R.pick<Any>([undefined, undefined, 'PersistentEffect']), hitmod: R.pick([0, 0, 1, 2]), x: R.int(-5, 5), y: R.int(-5, 5)
            };
            if (R.chance(0.05)) fire.rolled = R.pick([true, 3]);
            w.fireOrders.push(fire);
            fireIds.push(id);
            if (R.chance(0.3)) ship.fireOrders.push(fire);
        }
        if (R.chance(0.05)) w.fireOrders = R.pick<Any>([undefined, null]);
    }
    // Damage entries, on systems and on fighter subsystems.
    const allSystems = (ship: Any) => {
        const out: Any[] = [];
        for (const s of ship.systems) { if (!s) continue; out.push(s); if (s.fighter) for (const f of s.systems) out.push(f); }
        return out;
    };
    for (const ship of ships) {
        for (const s of allSystems(ship)) {
            for (let k = R.int(0, 2); k > 0; k--) {
                const fo = R.chance(0.85) && fireIds.length ? R.pick(fireIds) : R.pick<Any>([null, undefined, 999, 'null']);
                s.damage.push({
                    id: sid++, fireorderid: R.chance(0.15) && fo != null ? String(fo) : fo, shipid: R.chance(0.9) ? ship.id : R.pick(shipIds), systemid: R.chance(0.9) ? s.id : R.int(100, sid),
                    armour: R.int(0, 4), damage: R.int(0, 12), damageclass: R.pick(['Particle', 'Laser', undefined]), destroyed: R.chance(0.2)
                });
            }
        }
    }
    gd.blockedHexes = R.pick<Any>([undefined, [], [], [new Pos(0, 0)], [new Pos(1, 1), new Pos(2, -2)]]);
    return { ships, gd, T, R, Rs, allWeapons, fireIds, allSystems };
}

type Fixture = ReturnType<typeof makeFixture>;

interface Spec { seed: number; ui: 'absent' | 'novf' | 'vf'; reinforcement: boolean; ballistics: boolean }

/** The still-legacy collaborators: answers from the fixture fields, every call logged. */
function makeCollaborators(fx: Fixture, spec: Spec) {
    const gd = fx.gd;
    const Rs = fx.Rs;
    const findSystem = (ship: Any, id: Any): Any => {
        for (const s of ship.systems || []) {
            if (!s) continue;
            if (s.id == id) return s;
            if (s.fighter) for (const f of s.systems) if (f.id == id) return f;
        }
        return null;
    };
    const getShip = (id: Any) => fx.ships.find((s: Any) => s.id == id);
    const shipManager: Any = {
        isDestroyed: logged('shipManager.isDestroyed', (ship: Any) => !!ship.fxDestroyed),
        isTargetable: logged('shipManager.isTargetable', (ship: Any) => !ship.fxUntargetable),
        isDisabled: logged('shipManager.isDisabled', (ship: Any) => !!ship.fxDisabled),
        isAdrift: logged('shipManager.isAdrift', (ship: Any) => !!ship.fxAdrift),
        getShipPosition: logged('shipManager.getShipPosition', (ship: Any) => ship.fxPos),
        hasSpecialAbility: logged('shipManager.hasSpecialAbility', (ship: Any, name: string) => (ship.fxSpecials || []).includes(name)),
        getShipHeadingAngle: logged('shipManager.getShipHeadingAngle', (ship: Any) => ship.fxHeading),
        movement: {
            isUncontrolled: logged('movement.isUncontrolled', (ship: Any) => !!ship.fxUncontrolled),
            isHalfPhased: logged('movement.isHalfPhased', (ship: Any) => !!ship.fxHalfPhased),
            getVortexHeldBy: logged('movement.getVortexHeldBy', (ship: Any) => (ship.fxVortexHeld ? { id: 77 } : null)),
            getExitHeldBy: logged('movement.getExitHeldBy', (id: Any) => !!(getShip(id) || {}).fxExitHeld),
            getLastCommitedMove: logged('movement.getLastCommitedMove', (ship: Any) => ship.fxLastMove)
        },
        systems: {
            isDestroyed: logged('systems.isDestroyed', (_ship: Any, s: Any) => !!s.fxDestroyed),
            getSystem: logged('systems.getSystem', (ship: Any, id: Any) => findSystem(ship, id)),
            getSystemByName: logged('systems.getSystemByName', (ship: Any, name: string) => (ship.systems || []).find((s: Any) => s && s.name === name) || null),
            getOutput: logged('systems.getOutput', (_ship: Any, s: Any) => s.output),
            getStructureSystem: logged('systems.getStructureSystem', (ship: Any) => (ship.systems || []).find((s: Any) => s && s.name === 'structure') || null),
            getRemainingHealth: logged('systems.getRemainingHealth', (s: Any) => s.fxHealth),
            getGateMaxHold: logged('systems.getGateMaxHold', (gate: Any) => gate.fxMaxHold)
        },
        power: {
            isOffline: logged('power.isOffline', (_ship: Any, s: Any) => !!s.fxOffline),
            isOfflineOnTurn: logged('power.isOfflineOnTurn', (_ship: Any, s: Any) => !!s.fxOfflineLast)
        }
    };
    const gateEngine = (gate: Any) => {
        if (gate.fxGateEngine === 'none') return null;
        const e = (gate.systems || []).find((s: Any) => s && s.name === 'jumpEngine');
        if (!e) return null;
        if (gate.fxGateEngine === 'noorders') return { id: e.id, name: 'jumpEngine', fireOrders: 'x' };
        return e;
    };
    Object.assign(gd, {
        getShip: logged('gamedata.getShip', getShip),
        isMyShip: logged('gamedata.isMyShip', (ship: Any) => ship.userid == gd.thisplayer),
        isMyOrTeamOneShip: logged('gamedata.isMyOrTeamOneShip', (ship: Any) => ship.team == gd.fxMyTeam),
        getPlayerTeam: logged('gamedata.getPlayerTeam', () => gd.fxMyTeam),
        isTerrain: logged('gamedata.isTerrain', (_size: Any, userid: Any) => userid == -5),
        shipStatusChanged: logged('gamedata.shipStatusChanged', () => undefined),
        getGateJumpEngine: logged('gamedata.getGateJumpEngine', gateEngine),
        canSignalJumpGate: logged('gamedata.canSignalJumpGate', (gate: Any) => !!gate.fxCanSignal),
        canSignalJumpGateForArrival: logged('gamedata.canSignalJumpGateForArrival', (gate: Any) => !!gate.fxArrival),
        getGateSignalSource: logged('gamedata.getGateSignalSource', (gate: Any) => getShip(gate.fxSourceIdx) || null)
    });
    const mathlib = {
        getDistanceBetweenShipsInHex: logged('mathlib.getDistanceBetweenShipsInHex', (a: Any, b: Any) => hexDistance(a.fxPos, b.fxPos) + (((a.fxPos.q + b.fxPos.r) & 3) === 1 ? 0.5 : 0)),
        isLoSBlocked: logged('mathlib.isLoSBlocked', (p1: Any, p2: Any, hexes: Any) => ((p1 ? p1.q * 7 : 1) + (p2 ? p2.r * 3 : 2) + hexes.length) % 3 === 0),
        getRotatedHex: logged('mathlib.getRotatedHex', (p: Any, o: Any, facing: number) => ({ q: p.q + (facing & 1 ? o.r : o.q), r: p.r + (facing & 1 ? o.q : o.r) })),
        getNeighbouringHexes: logged('mathlib.getNeighbouringHexes', (p: Any, radius: number) => [{ q: p.q + radius, r: p.r }, { q: p.q, r: p.r - radius }, { q: p.q - 1, r: p.r + 1 }]),
        getCompassHeadingOfShip: logged('mathlib.getCompassHeadingOfShip', (a: Any, b: Any) => (((b.fxPos.q - a.fxPos.q) * 47 + (b.fxPos.r - a.fxPos.r) * 13 + 720) % 12) * 30),
        getAngleBetween: logged('mathlib.getAngleBetween', (a: number, b: number) => (((b - a) % 360) + 360) % 360)
    };
    const BOMB_ANSWERS: Any[] = ['none', null, { sizes: [] }, { sizes: [3] }, { sizes: ['2', 'x', 0, -1, 4] }, { sizes: 'all' }, { sizes: [6, 6, 3] }];
    const confirm = {
        error: logged('confirm.error', () => undefined),
        warning: logged('confirm.warning', () => undefined),
        shadowFighterBomb: logged('confirm.shadowFighterBomb', (_c: Any, _p: Any, _cap: Any, _chunk: Any, cb: Any) => {
            const a = Rs.pick(BOMB_ANSWERS);
            if (a !== 'none') cb(a && typeof a === 'object' ? JSON.parse(JSON.stringify(a)) : a);
        })
    };
    const webglScene = {
        customEvent: logged('webglScene.customEvent', (name: string, payload: Any) => {
            if (name === 'VortexFacingRequested' && Rs.chance(0.75)) payload.onConfirm(Rs.int(0, 5));
            if (name === 'GateSignalRequested' && Rs.chance(0.75)) payload.onConfirm(Rs.pick<Any>([1, 2, '3', 'x', 9, 0, -1, undefined]));
        })
    };
    const globals: Record<string, unknown> = { shipManager, gamedata: gd, mathlib, confirm, webglScene, $, jQuery: $, Weapon: FakeWeapon };
    if (spec.ui === 'vf') globals.UI = { vortexFacing: { closeForWeapon: logged('UI.vortexFacing.closeForWeapon', () => undefined) } };
    if (spec.ui === 'novf') globals.UI = {};
    if (spec.reinforcement) {
        globals.ReinforcementEntry = {
            clearGateManifest: logged('ReinforcementEntry.clearGateManifest', () => undefined),
            showGateManifest: logged('ReinforcementEntry.showGateManifest', () => undefined)
        };
    }
    if (spec.ballistics) globals.ballistics = { updateList: logged('ballistics.updateList', () => undefined) };
    return globals;
}

const GLOBAL_KEYS = ['shipManager', 'gamedata', 'mathlib', 'confirm', 'webglScene', '$', 'jQuery', 'Weapon', 'UI', 'ReinforcementEntry', 'ballistics',
    'weaponManager', '_showHitChanceTooltip', '_hideHitChanceTooltip'];

/** Members outside part C that part C calls: the same logged stubs on both worlds' objects. */
function stubOutside(P: Any) {
    Object.assign(P, {
        checkConflictingFireOrder: logged('wm.checkConflictingFireOrder', (_s: Any, w: Any) => !!w.fxConflict),
        getFlightExclusivityBlock: logged('wm.getFlightExclusivityBlock', (_s: Any, w: Any) => (w.fxFlightBlock ? `Flight block ${w.flightExclusiveGroup}` : null)),
        getLinkedFiringBlock: logged('wm.getLinkedFiringBlock', (_s: Any, w: Any) => (w.fxLinkBlock ? `Linked block ${w.linkedFiringGroup}` : null)),
        getBoardingAttachInfo: logged('wm.getBoardingAttachInfo', (_s: Any, t: Any) => ({ reason: t.base || t.mine ? 'No room.' : null, certain: (Number(t.id) & 1) === 1, label: 'Port' })),
        getFiringHex: logged('wm.getFiringHex', (s: Any) => s.fxPos),
        isOnWeaponArc: logged('wm.isOnWeaponArc', (_s: Any, t: Any, w: Any) => (w.fxArc + Number(t.id)) % 4 !== 0),
        isPosOnWeaponArc: logged('wm.isPosOnWeaponArc', (_s: Any, hex: Any, w: Any) => (hex.q + hex.r + w.id) % 3 !== 0),
        calculateHitChange: logged('wm.calculateHitChange', (_s: Any, t: Any, w: Any, called: Any) => ({ hitChance: w.fxChance - (called > 0 ? 25 : 0) + (Number(t.id) % 3) * 5 }))
    });
}

/** Methods of part C, for the edge calls and the guards. */
const AREA = ['cancelFire', 'targetShip', 'checkIsInRange', 'targetHex', 'shadowFighterBombPool', 'shadowFighterBombFlightCap', 'shadowFighterBombAutoChunk',
    'queueJumpPointOrder', 'createJumpPointOrder', 'getGateSignalOrder', 'removeGateSignalOrder', 'queueGateSignalOrder', 'createGateSignalOrder',
    'queueShadowFighterBombOrder', 'refreshShadowHangarTooltips', 'removeFiringOrder', 'removeFiringOrderMulti', 'removeFiringOrderAll', 'hasFiringOrder',
    'hasOrderForMode', 'hasTargetedThisShip', 'shipHasFiringOrder', 'canCombatTurn', 'getFiringOrder', 'getCalledShotInfo', 'getAllFireOrders',
    'getAllBallisticsAgainst', 'isResolvedFireOrder', 'getAllHexTargetedBallistics', 'isTerrainReturnDamage', 'getAllPreFireOrdersForDisplayingAgainst',
    'getAllFireOrdersForDisplayingAgainst', 'getAllFireOrdersFromSystem', 'getInterceptingFiringOrders', 'changeShots', 'damageIndexKey', 'buildDamageIndex',
    'getDamagesCausedBy', 'isLoaded', 'isLoadedAlternate', 'getFireOrderById', 'getFiringWeapon', 'doShortLogText', 'getFlightJumpEngine', 'getVortexHexBlock',
    'getBlockedHexes', 'isHidden', 'checkSkindancing', 'getAllFireOrdersForAllShipsForTurn', 'getAllFireOrdersForLogPrint', 'getAllFireOrdersLog',
    'getAllFireOrdersFromSystemLog', 'hasHexWeaponsSelected', 'hasAbductionSelection'];

function runSteps(P: Any, G: Any, fx: Fixture, spec: Spec, env: Env) {
    const R = createRandom(spec.seed * 13 + 5);
    const gd = fx.gd;
    const ships = fx.ships;
    const T = fx.T;
    const step = (name: string, args: unknown[], edge = false) => {
        const out = result(() => P[name](...args));
        env.log.push(['step', name, summarise(args), out, edge]);
        return out;
    };
    // Orders, selection and the flags this part writes, after a mutating step.
    const snap = () => {
        const orders: unknown[] = [];
        for (const [ship, w] of fx.allWeapons) {
            orders.push([ship.id, w.id, w.firingMode, w.maxVariableShots, toPlain(w.fireOrders)]);
        }
        for (const ship of ships) for (const s of ship.systems) if (s && s.name === 'jumpEngine' && !s.weapon) orders.push(['gate', toPlain(s.fireOrders)]);
        env.log.push(['state', gd.selectedSystems.map((w: Any) => w && w.id), P.ramWarning, orders]);
    };
    const savedPhase = gd.gamephase;
    const weaponsOf = (ship: Any) => fx.allWeapons.filter(([s]) => s === ship).map(([, w]) => w);
    const anyWeapon = () => R.pick(fx.allWeapons)[1];
    const hexes = () => R.pick<Any>([
        () => ({ q: R.pick(ships).fxPos.q, r: R.pick(ships).fxPos.r }),
        () => ({ ...R.pick(ships).fxPos }),
        () => ({ q: R.int(-9, 9), r: R.int(-9, 9) }),
        () => { const t = ships.find((s: Any) => s.userid == -5) || ships[0]; return { q: t.fxPos.q + R.int(-2, 2), r: t.fxPos.r + R.int(-1, 1) }; }
    ])();

    // 1. Edge values: null / empty arguments, where most methods throw.
    for (const m of AREA) {
        for (const args of [[], [null], [{}], [{}, {}], [{ systems: [], fireOrders: [], skinDancing: {} }, { systems: [], id: 1 }],
            [{ id: 1, flight: true, systems: [{ systems: [{ name: 'jumpEngine', id: 9, fireOrders: [], data: { 'Weapon type': 'X' } }] }] }, { name: 'jumpEngine', id: 8, fireOrders: [] }, { q: 0, r: 0 }]]) {
            step(m, args, true);
        }
    }
    gd.selectedSystems = [];

    // 2. Queries over the whole fixture, in each phase.
    for (const phase of [1, 3, 5]) {
        gd.gamephase = phase;
        for (const [ship, w] of fx.allWeapons) {
            step('hasFiringOrder', [ship, w]);
            step('hasOrderForMode', [w]);
            step('hasTargetedThisShip', [R.pick(ships), w]);
            step('getFiringOrder', [ship, w]);
            step('getCalledShotInfo', [ship, w]);
            if (phase === 1) {
                step('getAllFireOrdersFromSystem', [w]);
                step('getAllFireOrdersFromSystemLog', [w]);
                step('isLoaded', [w]);
                step('isLoadedAlternate', [w]);
                step('getFiringWeapon', [w, w.fireOrders && w.fireOrders[0]]);
                step('checkIsInRange', [ship, R.pick(ships), w]);
            }
        }
        for (const ship of ships) {
            step('shipHasFiringOrder', [ship]);
            step('canCombatTurn', [ship]);
        }
    }
    gd.gamephase = savedPhase;
    // Range, over many pairs: stealth, jammers and sensors.
    for (let k = 0; k < 60; k++) {
        const w = anyWeapon();
        gd.gamephase = R.pick([3, 5, 5]);
        step('checkIsInRange', [R.pick(ships), R.pick(ships), w]);
    }
    gd.gamephase = savedPhase;
    for (const ship of ships) {
        for (const m of ['getAllFireOrders', 'getAllFireOrdersLog', 'getFlightJumpEngine', 'isHidden', 'getGateSignalOrder', 'refreshShadowHangarTooltips',
            'getAllPreFireOrdersForDisplayingAgainst', 'getAllFireOrdersForDisplayingAgainst']) step(m, [ship]);
        step('getAllBallisticsAgainst', [ship]);
        step('getAllBallisticsAgainst', [[ship, R.pick(ships)], ship.fxPos]);
        for (const other of ships) step('checkSkindancing', [ship, other]);
        for (const w of [...weaponsOf(ship), anyWeapon()]) {
            step('shadowFighterBombPool', [ship, w]);
            step('shadowFighterBombPool', [ship, w, true]);
        }
        step('shadowFighterBombPool', [ship]);
        step('getVortexHexBlock', [ship, anyWeapon(), hexes()]);
    }
    for (const t of [T, T - 1, String(T), T + 1]) {
        for (const type of [undefined, 'ballistic', 'normal', 'prefiring', 'intercept']) step('getAllFireOrdersForAllShipsForTurn', [t, type]);
        step('getAllFireOrdersForLogPrint', [ships, t]);
        step('getAllFireOrdersForLogPrint', [ships.slice(0, 3), t]);
    }
    step('getAllHexTargetedBallistics', []);
    step('getBlockedHexes', []);
    let index: Any = null;
    try { index = P.buildDamageIndex(ships); } catch { /* a null craft on a flight */ }
    step('buildDamageIndex', [ships]);
    step('buildDamageIndex', []);
    for (const target of ships) step('getAllFireOrdersForDisplayingAgainst', [target, index]);
    const allFires: Any[] = [];
    for (const [, w] of fx.allWeapons) for (const f of w.fireOrders || []) allFires.push(f);
    for (const f of allFires) {
        step('isResolvedFireOrder', [f]);
        step('isTerrainReturnDamage', [f]);
        step('doShortLogText', [f, R.pick(ships)]);
        step('doShortLogText', [{ ...f, damageclass: R.pick(SHORT_TYPES) }]);
        step('damageIndexKey', [f.id]);
        step('getInterceptingFiringOrders', [f.id]);
        step('getFireOrderById', [f.id]);
        step('getDamagesCausedBy', [f]);
        step('getDamagesCausedBy', [f, null, null, index]);
        step('getDamagesCausedBy', [f, [{ ship: R.pick(ships), damages: [{ id: 1 }] }], ships.slice(0, 4)]);
    }
    for (const k of [null, undefined, 0, '0', 'null', 12, '12', 'id:3']) { step('damageIndexKey', [k]); step('getFireOrderById', [k]); }
    for (const pool of [0, 1, 5, 6, 7, 8, 9, 10, 12, '4', 'x', -2, undefined, null, 3.5]) {
        step('shadowFighterBombFlightCap', [null, pool]);
        step('shadowFighterBombAutoChunk', [null, pool]);
    }
    for (let k = 0; k < 6; k++) {
        gd.selectedSystems = fx.allWeapons.filter(() => R.chance(0.3)).map(([, w]) => w);
        step('hasHexWeaponsSelected', []);
        step('hasAbductionSelection', [R.pick(ships)]);
    }

    // 3. A random sequence of declarations and withdrawals.
    const OPS = ['targetShip', 'targetShip', 'targetShip', 'targetShip', 'targetShip', 'targetHex', 'targetHex', 'targetHex', 'removeFiringOrder',
        'removeFiringOrderMulti', 'removeFiringOrderMulti', 'removeFiringOrderAll', 'changeShots', 'cancelFire', 'queueJumpPointOrder', 'createJumpPointOrder', 'queueGateSignalOrder',
        'createGateSignalOrder', 'removeGateSignalOrder', 'queueShadowFighterBombOrder', 'tooltip'];
    const live = ships.filter((s: Any) => !s.fxDestroyed);
    for (let n = 0; n < 220; n++) {
        const op = R.pick(OPS);
        gd.gamephase = R.pick([1, 3, 3, 5, 2]);
        gd.thisplayer = R.pick([1, 2]);
        if (R.chance(0.2)) P.ramWarning = false;
        const ship = R.chance(0.85) && live.length ? R.pick(live) : R.pick(ships);
        const mine = weaponsOf(ship);
        const w = mine.length && R.chance(0.9) ? R.pick(mine) : anyWeapon();
        const select = () => {
            gd.selectedSystems = mine.filter(() => R.chance(0.6));
            if (R.chance(0.1)) gd.selectedSystems.push(anyWeapon());
            if (R.chance(0.08)) gd.selectedSystems = [];
        };
        const type = R.pick(['normal', 'ballistic', 'prefiring']);
        switch (op) {
            case 'targetShip': {
                select();
                const target = R.pick(ships);
                const sys = R.chance(0.3) ? R.pick(fx.allSystems(target).concat([{ id: 1, parentId: 0 }])) : undefined;
                step(op, [ship, target, sys]);
                break;
            }
            case 'targetHex':
                select();
                if (R.chance(0.5)) gd.selectedSystems.push(...mine.filter((x: Any) => x.hextarget && !gd.selectedSystems.includes(x)));
                // A flight's jump engines, all selected: one vortex declaration for the lot.
                if (ship.flight && R.chance(0.6)) {
                    gd.selectedSystems = mine.filter((x: Any) => x.name === 'jumpEngine');
                    gd.gamephase = R.pick([1, 1, 3]);
                }
                step(op, [ship, hexes(), R.pick<Any>([undefined, R.pick(ships).id])]);
                break;
            case 'removeFiringOrder': case 'cancelFire': step(op, [ship, w]); break;
            case 'removeFiringOrderMulti': {
                const aimed = (w.fireOrders || []).map((f: Any) => ships.find((s: Any) => s.id == f.targetid)).filter(Boolean);
                const target = aimed.length && R.chance(0.6) ? R.pick(aimed) : R.pick<Any>([undefined, null, R.pick(ships)]);
                if (R.chance(0.7)) gd.gamephase = w.ballistic ? 1 : 3;
                step(op, [ship, w, target, R.chance(0.6)]);
                break;
            }
            case 'removeFiringOrderAll': step(op, [ship, w]); break;
            case 'changeShots': step(op, [ship, w, R.pick([1, -1, 2])]); break;
            case 'queueJumpPointOrder': select(); step(op, [ship, w, hexes(), type]); break;
            case 'createJumpPointOrder': select(); step(op, [ship, w, hexes(), type, R.int(0, 5)]); break;
            case 'queueGateSignalOrder': step(op, [ship, R.chance(0.5)]); break;
            case 'createGateSignalOrder': step(op, [ship, R.pick<Any>([1, 2, 4, '3', 'x', 0, 9]), R.chance(0.5)]); break;
            case 'removeGateSignalOrder': step(op, [ship]); break;
            case 'queueShadowFighterBombOrder': {
                const bomb = mine.find((x: Any) => x.name === 'ShadowFighterBomb') || w;
                select();
                step(op, [ship, bomb, hexes(), type]);
                break;
            }
            case 'tooltip': {
                const el = document.createElement('div');
                document.body.appendChild(el);
                const lines = Array.from({ length: R.int(0, 4) }, (_, i) => `line ${i} ${R.int(0, 99)}%`);
                const raw = R.pick<Any>([lines.join('\n'), '', null, 42, 'One line']);
                if (raw !== null) $(el).data('tooltip', raw);
                const rect = { top: R.int(-20, 600), bottom: 0, left: R.int(-50, 1100), width: R.int(0, 200), height: 20 };
                rect.bottom = rect.top + 20;
                el.getBoundingClientRect = () => rect as DOMRect;
                if (R.chance(0.3)) document.getElementById('custom-hit-chance-tooltip')?.remove();
                env.log.push(['tooltip', result(() => G._showHitChanceTooltip.call(el, { type: 'mouseover' })), document.getElementById('custom-hit-chance-tooltip')?.outerHTML]);
                if (R.chance(0.5)) env.log.push(['tooltip-hide', result(() => G._hideHitChanceTooltip()), document.getElementById('custom-hit-chance-tooltip')?.outerHTML]);
                el.remove();
                break;
            }
        }
        snap();
        if (R.chance(0.3)) {
            step('hasFiringOrder', [ship, w]);
            step('getGateSignalOrder', [ship]);
            step('shadowFighterBombPool', [ship, w, true]);
            step('getAllFireOrdersForAllShipsForTurn', [gd.turn, 'ballistic']);
        }
    }
    gd.gamephase = savedPhase;
}

interface Result { log: unknown[]; state: unknown; shape: unknown; wm: unknown }

function wmState(P: Any) {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(P)) if (typeof P[k] !== 'function') out[k] = toPlain(P[k]);
    return out;
}


function runTs(spec: Spec): Result {
    const env: Env = { log: [] };
    active = env;
    document.getElementById('custom-hit-chance-tooltip')?.remove();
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
        loadPortedFiles(['client/weaponManager.js'], window);
        const P = w.weaponManager;
        const shape = { keys: forInKeys(P), plain: toPlain(P), helpers: [typeof w._showHitChanceTooltip, typeof w._hideHitChanceTooltip] };
        stubOutside(P);
        runSteps(P, w, fx, spec, env);
        return { log: env.log, state: toPlain(fx.ships), shape, wm: wmState(P) };
    } finally {
        for (const k of GLOBAL_KEYS) {
            for (const [obj, tag] of [[w, 'w:'], [g, 'g:']] as const) {
                const d = saved.get(tag + k);
                if (d) Object.defineProperty(obj, k, d); else delete obj[k];
            }
        }
    }
}

const UIS: Spec['ui'][] = ['vf', 'absent', 'novf'];
const SPECS: Spec[] = Array.from({ length: Number(process.env.WMC_N || 60) }, (_, i) => ({
    seed: 9301 + i * 53, ui: UIS[i % 3]!, reinforcement: i % 4 !== 1, ballistics: i % 5 === 2
}));

const allLog: Any[] = [];

describe('client/weaponManager.js part C (fire orders, targeting, queries)', () => {
    it('publishes the same members, in the same order, with the same names', async () => {
        const ts = runTs(SPECS[0]!);
        await expectRecorded(ts.shape, 'weaponManager.orders.shape');
        expect((ts.shape as Any).helpers).toEqual(['function', 'function']);
    });

    it('every seed: results, call logs, DOM and final fixture state', async () => {
        // A seed's result is too big to write out: each seed is recorded as its log length and a digest.
        const lines: unknown[] = [];
        let first: Any = null;
        for (const spec of SPECS) {
            const ts = runTs(spec);
            if (spec === SPECS[0]) first = ts;
            for (const e of ts.log as Any[]) allLog.push(e);
            lines.push({ seed: spec.seed, log: ts.log.length, sha256: sha256Of({ log: ts.log, state: ts.state, wm: ts.wm }) });
        }
        await expectRecorded(lines, 'weaponManager.orders.seeds');
        // Seed 1 written out (its log as far as ~100 KB, the rest as a digest), so a change shows as a readable diff.
        await expectRecordedForAll('weaponManager.orders.firstSeed', first.log, (e) => e, 580);
        await expectRecorded({ state: first.state, wm: first.wm }, 'weaponManager.orders.firstSeedState');
    }, 600000);

    it('guards: every method is reached often, with several answers, and the key branches are hit', () => {
        const steps = allLog.filter((e) => e[0] === 'step' && !e[4]);
        const stats = new Map<string, { n: number; threw: number; values: Set<string> }>();
        for (const e of steps) {
            const st = stats.get(e[1]) ?? { n: 0, threw: 0, values: new Set<string>() };
            st.n++;
            if ('threw' in e[3]) st.threw++;
            else st.values.add(JSON.stringify(e[3].ok ?? null).slice(0, 300));
            stats.set(e[1], st);
        }
        const logText = allLog.map((e) => JSON.stringify(e));
        const count = (text: string) => logText.filter((t) => t.includes(text)).length;
        const thrown = new Map<string, number>();
        for (const e of steps) if ('threw' in e[3]) { const k = `${e[1]}: ${e[3].threw}`; thrown.set(k, (thrown.get(k) ?? 0) + 1); }
        if (process.env.WMC_STATS) {
            console.info(`steps ${steps.length}, log ${allLog.length}`);
            console.info([...stats].map(([m, s]) => `${m} n=${s.n} threw=${s.threw} vals=${s.values.size}`).join('\n'));
            console.info([...thrown].sort((x, y) => y[1] - x[1]).slice(0, 40).map(([k, n]) => `THROW ${n} ${k}`).join('\n'));
        }
        expect.soft(steps.length).toBeGreaterThan(40000);
        const MIN: Record<string, number> = {};
        const FEW = ['getAllHexTargetedBallistics', 'getBlockedHexes', 'buildDamageIndex', 'hasHexWeaponsSelected', 'hasAbductionSelection', 'shadowFighterBombFlightCap',
            'shadowFighterBombAutoChunk', 'getAllFireOrdersForLogPrint', 'getAllFireOrdersForAllShipsForTurn'];
        for (const m of FEW) MIN[m] = 30;
        for (const m of ['queueJumpPointOrder', 'createJumpPointOrder', 'queueGateSignalOrder', 'createGateSignalOrder', 'removeGateSignalOrder', 'queueShadowFighterBombOrder',
            'removeFiringOrder', 'removeFiringOrderMulti', 'removeFiringOrderAll', 'changeShots', 'cancelFire']) MIN[m] = 100;
        for (const m of AREA) expect.soft(stats.get(m)?.n ?? 0, m).toBeGreaterThanOrEqual(MIN[m] ?? 400);
        const VOID = ['cancelFire', 'targetShip', 'targetHex', 'queueJumpPointOrder', 'createJumpPointOrder', 'removeGateSignalOrder', 'queueGateSignalOrder',
            'createGateSignalOrder', 'queueShadowFighterBombOrder', 'refreshShadowHangarTooltips', 'removeFiringOrder', 'removeFiringOrderMulti', 'removeFiringOrderAll', 'changeShots'];
        for (const m of AREA.filter((x) => !VOID.includes(x))) expect.soft(stats.get(m)?.values.size ?? 0, `${m} distinct answers`).toBeGreaterThanOrEqual(2);
        const THROWY: Record<string, number> = { isHidden: 0.2, targetShip: 0.25, targetHex: 0.25, getAllHexTargetedBallistics: 0.35, getAllFireOrdersForDisplayingAgainst: 0.2 };
        for (const m of AREA) {
            const st = stats.get(m);
            if (st) expect.soft(st.threw / st.n, `${m} throw rate`).toBeLessThan(THROWY[m] ?? 0.12);
        }
        // ts-client-fixes: cancelFire no longer reads the missing ballistics global, and targetShip's ram warning no longer
        // reads the loop's last weapon (it threw with nothing selected): neither throw is left, the warning still shows.
        expect.soft(thrown.get('cancelFire: ReferenceError: ballistics is not defined') ?? 0, 'cancelFire ReferenceError').toBe(0);
        expect.soft(allLog.filter((e) => e[0] === 'ballistics.updateList').length, 'ballistics.updateList').toBe(0);
        expect.soft(count('WARNING - Ramming Attacks'), 'ram warning').toBeGreaterThanOrEqual(5);
        expect.soft(thrown.get("targetShip: TypeError: Cannot read properties of undefined (reading 'isRammingAttack')") ?? 0, 'empty selection').toBe(0);
        for (const msg of ['UNCONTROLLED', 'Wreak Havoc', 'section of', 'no free section', 'Flight block', 'Linked block', 'unsuccessful attempt to Skin Dance',
            'when you are stealthed', 'half-phased ship cannot fire', 'already holding a jump point', 'A jump vortex cannot be opened', 'breaks your concealment',
            'No line of sight', 'Half-phased ships cannot launch', 'No integrated fighters', 'can no longer be signalled', 'has no reinforcements']) {
            expect.soft(count(msg), msg).toBeGreaterThanOrEqual(3);
        }
        for (const ev of ['ShipTargeted', 'HexTargeted', 'VortexFacingRequested', 'GateSignalRequested', 'SplitOrderRemoved', 'ShipMovementChanged', 'SystemDataChanged']) {
            expect.soft(allLog.filter((e) => e[0] === 'webglScene.customEvent' && e[1][0] === ev).length, ev).toBeGreaterThanOrEqual(10);
        }
        for (const ev of ['doMultipleFireOrders', 'doMultipleHexFireOrders', 'doSpecialTargeting', 'afterTargetingPass', 'canSelectForAbduction', 'onFireOrderCreated',
            'checkReinforcement', 'isCraftEligible', 'isHexOnFiringArc', 'removeAllMultiModeSplit', 'removeMultiModeSplit', 'recalculateFireOrders', 'checkFinished']) {
            expect.soft(allLog.filter((e) => typeof e[0] === 'string' && e[0].endsWith('.' + ev)).length, ev).toBeGreaterThanOrEqual(5);
        }
        for (const ev of ['confirm.shadowFighterBomb', 'hangar.refreshHangarTooltip', 'ReinforcementEntry.clearGateManifest', 'ReinforcementEntry.showGateManifest',
            'UI.vortexFacing.closeForWeapon', 'wm.calculateHitChange', 'mathlib.isLoSBlocked', 'mathlib.getRotatedHex', 'mathlib.getNeighbouringHexes', 'pos.distanceTo',
            'power.isOfflineOnTurn', 'gamedata.shipStatusChanged', 'mathlib.getAngleBetween']) {
            expect.soft(allLog.filter((e) => e[0] === ev).length, ev).toBeGreaterThanOrEqual(10);
        }
        // Orders actually built by this part: normal (with a hit chance), hex, vortex (facing + 1), gate claims, Fighter Bomb flights.
        const states = allLog.filter((e) => e[0] === 'state').map((e) => JSON.stringify(e[3]));
        const built = (re: RegExp) => states.filter((s) => re.test(s)).length;
        expect.soft(built(/"chance":/), 'targetShip orders').toBeGreaterThanOrEqual(50);
        expect.soft(built(/"x":"null","y":"null","damageclass":"(particle|laser|ballistic|jumppoint|matter)"/), 'targetShip order shape').toBeGreaterThanOrEqual(50);
        expect.soft(built(/"gateexit"/), 'gate exit claims').toBeGreaterThanOrEqual(5);
        const tips = allLog.filter((e) => e[0] === 'tooltip');
        expect.soft(tips.filter((e) => String(e[2]).includes('hctt-row')).length, 'tooltip rows').toBeGreaterThanOrEqual(10);
        expect.soft(allLog.filter((e) => e[0] === 'tooltip-hide' && String(e[2]).includes('display: none')).length, 'tooltip hidden').toBeGreaterThanOrEqual(10);
    });
});
