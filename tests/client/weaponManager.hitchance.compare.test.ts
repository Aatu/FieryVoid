/**
 * Recorded results (data/recorded/weaponManager.hitchance.*.json, recorded while still compared with the frozen legacy client,
 * so they hold what legacy answered) for client/weaponManager.js (window.weaponManager), PART B - the members from getFiringHex to
 * getSimilarWeapons (legacy lines 1939-4106): the hit-chance machinery (firing hex, defence breakdown, OEW, jammer /
 * no-lock, fire control, EDF, tail gun / ram prow, shot modifiers, calculateHitChange), the defence facings and
 * values, the Stealth Coating reduction, the per-mode flags and the display-only mode switch, manual interception
 * (source hex, homing launch hex, intercept modes and ratings, refusals, ammo, geometry, canInterceptBallistic,
 * the selection, declared interception, remaining hit chance, declaring, the greedy fill), self-intercept and
 * Meteor Defence. Parts A and C have their own test files.
 *
 * Only weaponManager.js is loaded for real, one fresh object per run; its self-calls (weaponManager.X) go to the
 * object under test. Members OUTSIDE this part that it calls are replaced on the object by logged
 * stubs (calculateRangePenalty, isLoaded, isOnWeaponArc, isPosOnWeaponArc, removeFiringOrder, hasFiringOrder,
 * unSelectWeapon, isSelectedWeapon, getAllFireOrders, calculataBallisticHitChange, calculateRamChance,
 * calculateBoardingAction); the pure ones (goalToPercent, isHomingReattack, stripPairingSuffix) run for real.
 * mathlib's pure functions (addToDirection, isInArc, arrayIsEmpty, hexLine, the point compass heading) are the
 * ported TS ones, logged. Everything else (gamedata, shipManager and its systems / criticals / power / movement
 * namespaces, ew, officers, nebula, fighterMissions, emStorm, confirm, webglScene, hexagon.Offset) is a small
 * logged stub answering from the seeded fixture or from a seeded hash of the call; ships, systems and weapons are
 * plain seeded objects whose methods (getHitChangeMod, getAmmo, changeFiringMode, the intercept hooks ...) are
 * logged too. officers, nebula, fighterMissions and emStorm are absent in some seeds.
 *
 * Each run builds its own copy of the fixture from the seed. Recorded (per seed, a log length and a digest): every result (thrown errors
 * included), the call log entry by entry (with the touched weapons' fire orders, firing modes and the selection
 * after each mutating step), console.warn, the object's own non-function state and the final fixture state.
 */
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { mathlib as tsMathlib } from '../../source/public/client-ts/mathlib';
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

interface Env { log: unknown[] }
let active: Env = { log: [] };
const note = (name: string, args: unknown[]) => { active.log.push([name, summarise(args)]); };
const logged = (name: string, impl: (...a: Any[]) => unknown) => function (...args: Any[]) { note(name, args); return impl(...args); };

function hash(...parts: unknown[]): number {
    let h = 2166136261;
    const s = parts.map((p) => String(p)).join('|');
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
}
const hpick = <T>(items: readonly T[], ...parts: unknown[]): T => items[hash(...parts) % items.length] as T;

/** A hex (odd-r offset), as shipManager.getShipPosition answers and as hexagon.Offset builds. */
class Pos {
    q: number; r: number;
    constructor(q: Any, r?: Any) {
        if (q && typeof q === 'object') { this.q = q.q; this.r = q.r; } else { this.q = q; this.r = r; }
    }
    distanceTo(o: Any) { note('pos.distanceTo', [this, o]); return hexDistance(this, o); }
    equals(o: Any) { note('pos.equals', [this, o]); return !!o && this.q === o.q && this.r === o.r; }
}
function hexDistance(a: Any, b: Any) {
    const cube = (h: Any) => { const x = h.q - (h.r - (h.r & 1)) / 2; const z = h.r; return [x, -x - z, z]; };
    const A = cube(a), B = cube(b);
    return Math.max(Math.abs(A[0]! - B[0]!), Math.abs(A[1]! - B[1]!), Math.abs(A[2]! - B[2]!));
}
const pixel = (p: Any) => (p instanceof Pos ? { x: Math.sqrt(3) * (p.q + 0.5 * (p.r & 1)), y: 1.5 * p.r } : p);

/** The page's missile-rack class, for computeFireControl's instanceof. */
class AmmoMissileRackS { }

/** Results: game objects (id and name) by id, everything else in full, class names kept. */
function digest(value: unknown, depth = 0): unknown {
    if (depth > 8) return '…';
    if (value === null || typeof value !== 'object') return typeof value === 'function' ? `fn:${(value as Any).name}` : value;
    if (Array.isArray(value)) return value.map((v) => digest(v, depth + 1));
    const v = value as Any;
    if (v.id !== undefined && v.name !== undefined) return `#${typeof v.id}:${v.id}:${v.name}`;
    const out: Record<string, unknown> = {};
    if (v instanceof Pos) out.__class = 'Pos';
    for (const k of Object.keys(v)) out[k] = digest(v[k], depth + 1);
    return out;
}

const MODE_NAMES = ['Standard', 'Interceptor', 'Long', 'Piercing'];
const DISPLAY = ['Laser Cannon', 'Laser Cannon A', 'Laser Cannon B', 'Missile Rack', 'Interceptor Mk I', 'Particle Gun', 'Particle Gun C', 'Pulse'];
const KINDS = ['ship', 'ship', 'ship', 'base', 'osat', 'flight', 'flight', 'flight', 'mine', 'enormous'];
const HEADINGS = [0, 60, 120, 180, 240, 300, 0, 60, 30, 90, 330, 210];

function makeFixture(seed: number) {
    const R = createRandom(seed);
    const T = R.int(2, 8);
    const units: Any[] = [];
    const allWeapons: Any[] = [];

    const makeWeapon = (unit: Any, id: number, flight: boolean): Any => {
        const isRack = R.chance(0.2);
        const w: Any = isRack ? Object.create(AmmoMissileRackS.prototype) : {};
        const nModes = R.int(1, 4);
        const firingModes: Any = {};
        for (let m = 1; m <= nModes; m++) firingModes[m] = R.chance(0.1) ? MODE_NAMES[0] : MODE_NAMES[m - 1];
        const ballistic = isRack || R.chance(0.2);
        Object.assign(w, {
            id, name: `weapon${unit.id}_${id}`, displayName: R.pick(DISPLAY), weapon: R.chance(0.96) ? true : R.pick<Any>([false, undefined]),
            fireControl: [R.pick<Any>([null, -2, 0, 1, 3, 5]), R.pick<Any>([null, -1, 0, 2, 4]), R.pick<Any>([null, 0, 1, 3, 6])],
            range: R.pick([0, 0, 3, 6, 8, 15, 30]), distanceRange: R.pick<Any>([0, undefined, 12, 25]),
            ballistic, useOEW: R.chance(0.8), noLockPenalty: R.chance(0.8), doubleRangeIfNoLock: R.chance(0.15), ignoreJinking: R.chance(0.12),
            ignoreAllEW: R.chance(0.07), useFlightEW: flight && R.chance(0.25), autoHit: R.chance(0.03), isRammingAttack: R.chance(0.03),
            isBoardingAction: R.chance(0.03), firingMode: R.int(1, nModes), firingModes,
            targetsImmobile: R.chance(0.05), specialHitChanceCalculation: R.chance(0.1), calledShotMod: R.pick([-8, -4, -6]),
            canShootMines: R.chance(0.25), ignoresLoS: R.chance(0.2), weaponClass: R.pick(['Plasma', 'Antimatter', 'Laser', 'Particle']),
            tailGun: flight && R.chance(0.4), ramProw: R.chance(0.1), intercept: R.pick([0, 0, 1, 2, 3, 2]),
            canModesIntercept: R.chance(0.3), multiModeSplit: R.chance(0.1), displaysOrdersInOwnMode: R.chance(0.5),
            canInterceptUninterceptable: R.chance(0.2), ballisticIntercept: R.chance(0.15), stowed: R.chance(0.03), autoFireOnly: R.chance(0.03),
            usesCustomInterceptAllocation: R.chance(0.08), preFires: R.chance(0.05), canSplitShots: R.chance(0.3), guns: R.int(1, 3),
            checkAmmoMagazine: R.chance(isRack ? 0.6 : 0.1), loadingtime: R.pick([1, 1, 2, 3, 4]), normalload: R.pick<Any>([0, 1, 2, 3, undefined]),
            defaultShots: R.int(1, 2), data: R.chance(0.95) ? { 'Weapon type': R.pick(['Laser', 'Particle', 'Ballistic', 'Matter']) } : undefined,
            freeintercept: R.chance(0.5), freeinterceptspecial: R.chance(0.1), loadingtimeActual: undefined,
            fireOrders: [],
            fxLoaded: R.chance(0.88), fxOverloading: R.chance(0.12), fxDestroyed: R.chance(0.05), fxOffline: R.chance(0.05), fxEm: R.chance(0.15),
            fxRp: R.pick([0, 0.25, 0.5, 1, 1 / 3]), fxArc: R.chance(0.85), fxStuck: R.chance(0.08), fxThrowCalc: R.chance(0.04)
        });
        if (w.canModesIntercept && R.chance(0.5)) w.intercept = 0;
        if (R.chance(w.canModesIntercept ? 0.85 : 0.3)) w.interceptArray = R.chance(0.1) ? {} : Object.fromEntries(Object.keys(firingModes).map((m) => [m, R.pick([0, 0, 1, 2, 3])]));
        if (isRack && R.chance(0.7)) w.basicFC = R.chance(0.1) ? [] : [R.int(0, 3), R.int(0, 3), R.int(0, 3)];
        if (R.chance(0.15)) { w.sustainedTarget = R.chance(0.2) ? {} : { [R.int(1, 10)]: R.pick([0, 1, 2]) }; w.fxOverloading = R.chance(0.7); }
        for (const flag of ['doNotIntercept', 'hextarget', 'uninterceptable']) {
            if (R.chance(0.06)) w[flag] = true;
            if (R.chance(0.12)) w[flag + 'Array'] = Object.fromEntries(Object.keys(firingModes).map((m) => [m, R.chance(0.3)]));
        }
        const name = w.name;
        const fn = (key: string, impl: (...a: Any[]) => unknown) => { w[key] = logged(`${key}`, impl); };
        fn('getAmmo', () => (w.fxAmmoKind === 0 ? null : w.fxAmmoKind === 1 ? { hitChanceMod: 0 } : { hitChanceMod: w.fxAmmoKind - 3 }));
        w.fxAmmoKind = R.pick([0, 0, 0, 1, 2, 4]);
        fn('changeFiringMode', () => {
            if (w.fxStuck) return;
            const keys = Object.keys(w.firingModes || {}).map(Number);
            const i = keys.indexOf(w.firingMode);
            w.firingMode = keys[(i + 1) % keys.length];
        });
        if (R.chance(0.6)) fn('setFiringMode', (mode: Any) => { if (!w.fxStuck && w.firingModes[mode] !== undefined) w.firingMode = Number(mode); });
        if (R.chance(0.2)) fn('initializationUpdate', () => undefined);
        if (R.chance(0.06)) { w.hasSpecialLaunchHexCalculation = true; fn('getFiringHex', () => R.chance(0.1) ? null : new Pos(R.int(-6, 6), R.int(-6, 6))); }
        fn('calculateSpecialHitChanceMod', (...a: Any[]) => hpick([0, 1, -2, 3], name, 'special', a[1] && a[1].id, a[2]));
        if (w.usesCustomInterceptAllocation ? R.chance(0.7) : R.chance(0.08)) {
            w.fxDice = R.int(0, 3);
            fn('canDeclareManualIntercept', () => w.fxDice > 0);
        }
        if (R.chance(0.09)) fn('declareManualIntercept', (_ship: Any, ball: Any, mode: Any) => {
            if (w.fxDice > 0) w.fxDice--;
            w.fireOrders.push({ id: `custom_${w.id}_${w.fireOrders.length}`, type: 'intercept', targetid: ball.fireOrder.id, turn: T, firingMode: mode, weaponid: w.id });
            return hpick([1, 1, 0], name, w.fireOrders.length);
        });
        if (R.chance(0.1)) fn('getInterceptOrderMode', () => 1);
        if (R.chance(0.1)) fn('getInterceptPoolKey', (ship: Any) => `pool${ship.id}_${w.fxPool}`);
        w.fxPool = R.int(0, 1);
        if (R.chance(0.6)) fn('checkFinished', () => w.fireOrders.length >= w.guns);
        if (R.chance(0.15)) fn('getSpareInterceptCapacity', () => {
            const n = (t: string) => w.fireOrders.filter((f: Any) => f.type === t).length;
            return n('selfIntercept') - n('intercept');
        });
        if (R.chance(0.93)) fn('recalculateForIntercept', () => undefined);
        fn('checkSelfInterceptSystem', () => hpick([true, true, false], name, w.fireOrders.length));
        fn('doMultipleSelfIntercept', (ship: Any) => {
            w.fireOrders.unshift({ id: `${ship.id}_${w.id}_si${w.fireOrders.length}`, type: 'selfIntercept', turn: T, firingMode: 1, weaponid: w.id });
        });
        if (R.chance(0.8)) fn('canWeaponInterceptAtAll', () => hpick([true, false], name, 'modes'));
        allWeapons.push(w);
        return w;
    };

    const nUnits = R.int(7, 10);
    for (let i = 1; i <= nUnits; i++) {
        const kind = R.pick(KINDS);
        const flight = kind === 'flight';
        const team = R.pick([1, 2]);
        const host = flight && R.chance(0.5) ? units.find((u) => !u.flight && u.team === team && u.fxPos) : undefined;
        const pos = host ? new Pos(host.fxPos.q, host.fxPos.r) : R.chance(0.03) ? null : new Pos(R.int(-7, 7), R.int(-7, 7));
        const unit: Any = {
            id: i, name: `Unit ${i}`, team, userid: R.chance(0.85) ? team : 3 - team,
            flight: flight ? (R.chance(0.05) ? 1 : true) : false, base: kind === 'base', osat: kind === 'osat', mine: kind === 'mine',
            Enormous: kind === 'enormous' || R.chance(0.05), factionAge: R.pick<Any>([1, 2, 3, undefined]),
            jinkinglimit: flight ? R.int(0, 8) : R.pick<Any>([0, 0, undefined, 2]),
            shipSizeClass: flight ? -1 : kind === 'base' || kind === 'enormous' ? 3 : kind === 'mine' ? R.pick([-1, 0]) : R.pick([0, 1, 2, 3]),
            offensivebonus: R.int(0, 6), hasNavigator: R.chance(flight ? 0.35 : 0.2),
            skinDancing: R.pick<Any>([{}, {}, { 1: false }, { 2: true }, { 3: 'Failed' }]),
            agile: R.chance(0.3), ignoreManoeuvreMods: R.chance(0.15), toHitBonus: R.pick<Any>([0, 0, 0, 1, -1, 2]),
            minesweeperbonus: R.pick([0, 1, 3]), signature: R.pick([0, 2, 4]),
            forwardDefense: R.int(8, 18), sideDefense: R.int(10, 20),
            profileCoating: R.pick<Any>([undefined, undefined, 'all', 'fs', 'front', 'x']), profileCoatingMod: R.pick<Any>([undefined, 1, 2, '2', 'x']),
            outerSections: R.chance(flight ? 0.5 : 0.95) ? [{ loc: 1, min: 330, max: 30 }, { loc: 2, min: 150, max: 210 }, { loc: R.pick([3, 4]), min: 30, max: 150 },
                { loc: R.pick([3, 4]), min: 210, max: 330 }, ...(R.chance(0.3) ? [{ loc: 0, min: 0, max: 360 }] : [])] : undefined,
            systems: [],
            fxPos: pos, fxStart: R.chance(0.05) ? null : R.chance(0.6) ? pos : new Pos(R.int(-5, 5), R.int(-5, 5)),
            fxHeading: R.pick(HEADINGS), fxSame: R.pick([0, 30, 60, 180, 210, 330, 150]),
            fxJink: flight ? R.pick([0, 0, 1, 2, 4]) : R.pick([0, 0, 1]), fxHalf: R.chance(0.15), fxSpeed: R.pick([0, 0, 3, 5]),
            fxRolling: R.chance(0.2), fxRolled: R.chance(0.2), fxPivotShoot: R.chance(0.15), fxGrav: R.chance(0.1), fxTurned: R.chance(0.3),
            fxPivotPen: R.pick([0, 0, 1, 3]), fxDestroyed: R.chance(0.05), fxDisabled: R.chance(0.05), fxAdrift: R.chance(0.05),
            fxRider: R.chance(0.05), fxJump: R.chance(0.05),
            fxSpecials: ['AdvancedSensors', 'HyachComputer'].filter((n) => R.chance(n === 'HyachComputer' && flight ? 0.01 : 0.15)),
            fxDEW: R.int(0, 4), fxPool: R.chance(0.3), fxFlightDEW: R.int(0, 2), fxSDEW: R.pick([0, 0, 1, 2]), fxBDEW: R.pick([0, 0, 1, 3]), fxMEW: R.pick([0, 0, 1, 2]),
            fxDist: R.pick([0, 0, 0, 1, 2]), fxMission: R.chance(0.15), fxDefInt: R.chance(0.6), fxShield: R.pick([0, 0, 1, 2, 3]), fxCpd: R.pick([0, 0, 1, 2])
        };
        unit.getHitChangeMod = logged('ship.getHitChangeMod', (_s: Any, _w: Any, launchPos: Any, cpd: Any) => {
            if (cpd && unit.fxCpd) cpd.shieldAdaptation = unit.fxCpd;
            return unit.fxShield + (launchPos ? 1 : 0) - (cpd && unit.fxCpd ? unit.fxCpd : 0);
        });
        const S = unit.systems;
        if (flight) {
            for (let f = 1; f <= R.int(1, 4); f++) {
                const fighter: Any = { id: f, name: 'fighter', systems: [], fxCrits: { tmpsensordown: R.pick([0, 0, 1, 2]) }, fxDestroyed: R.chance(0.1) };
                for (let j = 1; j <= R.int(1, 2); j++) fighter.systems[f * 10 + j] = makeWeapon(unit, f * 10 + j, true);
                if (R.chance(0.3)) fighter.systems[f * 10 + 9] = { id: f * 10 + 9, name: 'ammoMagazine', remainingAmmo: R.pick<Any>([0, 3, '2']), ammoCountArray: R.chance(0.9) ? { Interceptor: R.int(0, 3), Standard: R.int(0, 2) } : undefined };
                S[f] = fighter;
            }
        } else {
            S[1] = R.chance(0.97) ? { id: 1, name: 'cnC', fxCrits: { PenaltyToHit: R.pick([0, 0, 1]), tmphitreduction: R.pick([0, 0, 2]), ShadowPilotPain: R.pick([0, 0, 1]) } } : { id: 1, name: 'structure' };
            let id = 2;
            if (unit.fxSpecials.includes('HyachComputer') && R.chance(0.85)) {
                const comp: Any = { id, name: 'hyachComputer' };
                comp.getFCAllocated = logged('hyachComputer.getFCAllocated', (i: Any) => hpick([0, 1, 2], seed, unit.id, i));
                S[id++] = comp;
            }
            if (R.chance(0.4)) S[id++] = { id: id - 1, name: 'ammoMagazine', remainingAmmo: R.pick<Any>([0, 4, 1, '3']), ammoCountArray: R.chance(0.9) ? { Interceptor: R.int(0, 3), Standard: R.int(0, 2), Long: R.int(0, 1) } : undefined };
            for (let k = R.int(2, 4); k > 0; k--) { S[id] = makeWeapon(unit, id, false); id++; }
            for (let k = R.int(1, 2); k > 0; k--) {
                S[id] = { id, name: R.pick(['reactor', 'engine', 'hangar']), targetProfile: R.pick<Any>([undefined, undefined, null, 8, 0]), calledShotBonus: R.pick<Any>([undefined, null, 2, -1]),
                    fireControlIndexOverride: R.pick<Any>([undefined, undefined, null, 0, 2]) };
                id++;
            }
        }
        units.push(unit);
    }
    const weaponsOf = (u: Any): Any[] => (u.flight ? u.systems.flatMap((f: Any) => (f ? f.systems.filter((s: Any) => s && s.weapon !== undefined && s.fireOrders) : [])) : u.systems.filter((s: Any) => s && s.fireOrders));
    for (const u of units) u.fxWeapons = weaponsOf(u).map((w: Any) => w.id);

    // Shots in flight, mostly at units the players own, from units with weapons.
    const balls: Any[] = [];
    const shooters = units.filter((u) => weaponsOf(u).length);
    const victims = [R.pick(shooters), R.pick(shooters), R.pick(units)];
    // Flights flying with a victim of their own side, for Defensive Intercept.
    for (const f of units) {
        const host = victims.find((v) => !v.flight && v.team === f.team && v.fxPos);
        if (f.flight && host && R.chance(0.6)) f.fxPos = new Pos(host.fxPos.q, host.fxPos.r);
    }
    for (let k = 0; k < R.int(6, 12); k++) {
        const sh = R.pick(shooters);
        const w = R.chance(0.04) ? null : R.pick(weaponsOf(sh));
        const tg = R.chance(0.85) ? R.pick(victims) : R.pick(units);
        const homing = R.chance(0.3);
        const fireOrder: Any = {
            id: R.pick<Any>([100 + k, 100 + k, 100 + k, 100 + k, -1, 0, '0', `${sh.id}_${w ? w.id : 0}_9`, String(100 + k)]),
            type: w && w.ballistic ? 'ballistic' : R.pick(['normal', 'ballistic']), shooterid: sh.id, targetid: R.chance(0.05) ? 999 : tg.id,
            weaponid: w ? w.id : 0, firingMode: w ? R.pick([...Object.keys(w.firingModes).map(Number), 9]) : 1, turn: R.pick([T, T, T - 1]),
            damageclass: homing ? 'HomingMissile' : 'normal',
            x: homing ? R.pick<Any>([3, '2', -1, 4, 0, -3, null, 'null', undefined]) : undefined, y: homing ? R.pick<Any>([1, '-2', 0, 2, -4, null, 'null']) : undefined,
            chance: R.pick<Any>([undefined, 0, 45, null]), needed: R.pick<Any>([0, 30, undefined])
        };
        balls.push({ fireOrder, weapon: w, shooter: R.chance(0.7) ? sh : undefined, position: R.chance(0.5) ? { q: R.int(-5, 5), r: R.int(-5, 5) } : undefined });
    }
    const ballIds = balls.map((b) => b.fireOrder.id);

    for (const u of units) {
        for (const w of weaponsOf(u)) {
            for (let k = R.int(0, 3); k > 0; k--) {
                const type = R.pick(['normal', 'normal', 'ballistic', 'intercept', 'intercept', 'selfIntercept', 'meteorDefence', 'prefiring']);
                w.fireOrders.push({
                    id: R.chance(0.5) ? `${u.id}_${w.id}_${w.fireOrders.length + 1}` : 500 + w.fireOrders.length,
                    type, shooterid: u.id, targetid: type === 'intercept' ? R.pick<Any>([...ballIds, 77]) : R.pick(units).id,
                    weaponid: R.chance(0.95) ? w.id : 9999, calledid: -1, turn: R.pick<Any>([T, T, T, T - 1, String(T)]),
                    firingMode: R.pick(Object.keys(w.firingModes).map(Number)), damageclass: type === 'ballistic' && R.chance(0.4) ? 'HomingMissile' : 'x'
                });
            }
        }
    }

    const loose = { id: 0, name: 'Loose' };
    const customNoHook = makeWeapon(loose, 98, false);
    Object.assign(customNoHook, { weapon: true, usesCustomInterceptAllocation: true, intercept: 2 });
    delete customNoHook.canDeclareManualIntercept;
    const noInterceptor = makeWeapon(loose, 99, false);
    Object.assign(noInterceptor, { weapon: true, intercept: 0, canModesIntercept: false, usesCustomInterceptAllocation: false });
    allWeapons.splice(allWeapons.indexOf(customNoHook), 1);
    allWeapons.splice(allWeapons.indexOf(noInterceptor), 1);

    const edfHexes: Any = {};
    for (let k = 0; k < 40; k++) {
        const key = `${R.int(-5, 5)},${R.int(-5, 5)}`;
        edfHexes[key] = R.pick<Any>([{ teams: { 1: true } }, { teams: { 2: true } }, { teams: { 1: true, 2: true } }, {}, null, { teams: { '1': 1 } }]);
    }
    return {
        units, balls, T, allWeapons, weaponsOf, edfHexes, customNoHook, noInterceptor,
        game: {
            turn: T, gamephase: 3, thisplayer: R.pick([1, 2]), selectedSystems: [] as Any[],
            blockedHexes: R.pick<Any>([undefined, [], [{ q: 0, r: 0 }], [{ q: 1, r: 1 }, { q: 2, r: -2 }]]),
            edfHexes: null as Any, cpdAdaptation: false, meteor: R.chance(0.7)
        }
    };
}

type Fixture = ReturnType<typeof makeFixture>;

interface Spec { seed: number; officers: boolean; nebula: 'absent' | 'off' | 'on'; missions: boolean; emStorm: 'absent' | 'off' | 'on' }

function makeCollaborators(fx: Fixture, spec: Spec) {
    const seed = spec.seed;
    const units = fx.units;
    const findWeapon = (ship: Any, id: Any) => fx.weaponsOf(ship).find((w: Any) => w.id == id);
    const gamedata: Any = {
        ...fx.game, ships: units,
        getShip: logged('gamedata.getShip', (id: Any) => units.find((s: Any) => s.id == id)),
        isMyShip: logged('gamedata.isMyShip', (ship: Any) => ship.userid == gamedata.thisplayer),
        shipStatusChanged: logged('gamedata.shipStatusChanged', () => undefined),
        hasMeteorSwarm: logged('gamedata.hasMeteorSwarm', () => fx.game.meteor)
    };
    const crit = (sys: Any, name: string) => sys.fxCrits[name] || 0;
    const shipManager: Any = {
        getShipPosition: logged('shipManager.getShipPosition', (s: Any) => s.fxPos),
        getShipHeadingAngle: logged('shipManager.getShipHeadingAngle', (s: Any) => s.fxHeading),
        hasSpecialAbility: logged('shipManager.hasSpecialAbility', (s: Any, n: string) => s.fxSpecials.includes(n)),
        isDestroyed: logged('shipManager.isDestroyed', (s: Any) => !!s.fxDestroyed),
        isDisabled: logged('shipManager.isDisabled', (s: Any) => !!s.fxDisabled),
        isAdrift: logged('shipManager.isAdrift', (s: Any) => !!s.fxAdrift),
        isDockingRider: logged('shipManager.isDockingRider', (s: Any) => !!s.fxRider),
        systems: {
            getSystem: logged('systems.getSystem', (ship: Any, id: Any) => {
                if (!ship.flight) return ship.systems[id] ?? null;
                for (const f of ship.systems) if (f) { if (f.id == id) return f; if (f.systems[id]) return f.systems[id]; }
                return null;
            }),
            getSystemByName: logged('systems.getSystemByName', (ship: Any, n: string) => ship.systems.find((s: Any) => s && s.name === n) ?? null),
            getFighterBySystem: logged('systems.getFighterBySystem', (ship: Any, id: Any) => ship.systems.find((f: Any) => f && f.systems && f.systems[id]) ?? null),
            isDestroyed: logged('systems.isDestroyed', (_s: Any, sys: Any) => !!sys.fxDestroyed),
            getOutput: logged('systems.getOutput', (_s: Any, sys: Any) => (sys.fxDestroyed || sys.fxOffline ? 0 : sys.output))
        },
        criticals: { hasCritical: logged('criticals.hasCritical', crit) },
        power: {
            isOverloading: logged('power.isOverloading', (_s: Any, w: Any) => !!w.fxOverloading),
            isOffline: logged('power.isOffline', (_s: Any, w: Any) => !!w.fxOffline)
        },
        movement: {
            getJinking: logged('movement.getJinking', (s: Any) => s.fxJink),
            getPositionAtStartOfTurn: logged('movement.getPositionAtStartOfTurn', (s: Any) => s.fxStart),
            isHalfPhased: logged('movement.isHalfPhased', (s: Any) => s.fxHalf),
            getSpeed: logged('movement.getSpeed', (s: Any) => s.fxSpeed),
            isRolling: logged('movement.isRolling', (s: Any) => s.fxRolling),
            hasRolled: logged('movement.hasRolled', (s: Any) => s.fxRolled),
            hasPivotedForShooting: logged('movement.hasPivotedForShooting', (s: Any) => s.fxPivotShoot),
            hasGravRotated: logged('movement.hasGravRotated', (s: Any) => s.fxGrav),
            hasTurned: logged('movement.hasTurned', (s: Any) => s.fxTurned),
            combatPivotPenalty: logged('movement.combatPivotPenalty', (s: Any) => s.fxPivotPen),
            isJumpFireForbidden: logged('movement.isJumpFireForbidden', (s: Any) => s.fxJump)
        }
    };
    const ew = {
        getDefensiveEW: logged('ew.getDefensiveEW', (t: Any) => t.fxDEW),
        isFlightEwPool: logged('ew.isFlightEwPool', (t: Any) => t.fxPool),
        getFlightDEW: logged('ew.getFlightDEW', (t: Any) => t.fxFlightDEW),
        getSupportedDEW: logged('ew.getSupportedDEW', (t: Any) => t.fxSDEW),
        getSupportedBDEW: logged('ew.getSupportedBDEW', (t: Any, b: boolean) => t.fxBDEW + (b && t.fxBDEW ? 1 : 0)),
        getTargetingEW: logged('ew.getTargetingEW', (s: Any, t: Any) => hpick([0, 0, 1, 2, 3, 4, 6], seed, 'oew', s.id, t.id)),
        getSupportedOEW: logged('ew.getSupportedOEW', (s: Any, t: Any) => hpick([0, 0, 1, 2], seed, 'soew', s.id, t.id)),
        getDistruptionEW: logged('ew.getDistruptionEW', (s: Any) => s.fxDist),
        getJammerValueFromTo: logged('ew.getJammerValueFromTo', (s: Any, t: Any) => hpick([0, 0, 0, 1, 2], seed, 'jam', s.id, t.id)),
        getDetectMEW: logged('ew.getDetectMEW', (s: Any) => s.fxMEW)
    };
    const mathlib = {
        addToDirection: logged('mathlib.addToDirection', tsMathlib.addToDirection),
        isInArc: logged('mathlib.isInArc', tsMathlib.isInArc),
        arrayIsEmpty: logged('mathlib.arrayIsEmpty', tsMathlib.arrayIsEmpty),
        hexLine: logged('mathlib.hexLine', tsMathlib.hexLine),
        getCompassHeadingOfPoint: logged('mathlib.getCompassHeadingOfPoint', (a: Any, b: Any) => tsMathlib.getCompassHeadingOfPoint(pixel(a), pixel(b))),
        getCompassHeadingOfShip: logged('mathlib.getCompassHeadingOfShip', (o: Any, t: Any) => {
            const a = o.fxPos, b = t.fxPos;
            if (a.q === b.q && a.r === b.r) return o.fxSame;
            return tsMathlib.getCompassHeadingOfPoint(pixel(a), pixel(b));
        }),
        getDistanceBetweenShipsInHex: logged('mathlib.getDistanceBetweenShipsInHex', (a: Any, b: Any) => hexDistance(a.fxPos, b.fxPos)),
        isLoSBlocked: logged('mathlib.isLoSBlocked', (p1: Any, p2: Any, hexes: Any) => hpick([false, false, true], seed, 'los', p1 && p1.q, p1 && p1.r, p2 && p2.q, p2 && p2.r, hexes && hexes.length))
    };
    const officers = {
        TAILGUNNER_BONUS: 1, GRAV_ROTATION_PENALTY: 2,
        pendingEvadeOb: logged('officers.pendingEvadeOb', (s: Any) => hpick([0, 0, 1], seed, 'evade', s.id)),
        shuntOb: logged('officers.shuntOb', (s: Any) => hpick([0, 0, 2], seed, 'shunt', s.id)),
        missileObBonus: logged('officers.missileObBonus', (s: Any) => hpick([0, 1], seed, 'missile', s.id)),
        pendingMoveFireControl: logged('officers.pendingMoveFireControl', (s: Any, w: Any) => hpick([0, 0, 0, 1], seed, 'move', s.id, w.id)),
        hasTailgunner: logged('officers.hasTailgunner', (s: Any) => hpick([false, false, true], seed, 'tail', s.id)),
        distanceRangeBonus: logged('officers.distanceRangeBonus', (s: Any, w: Any) => hpick([0, 0, 5], seed, 'dr', s.id, w.id)),
        precisionStrike: logged('officers.precisionStrike', (s: Any, w: Any, t: Any, c: Any) => (c ? hpick([0, 4], seed, 'prec', s.id, w.id, t.id) : 0)),
        chargeHitBonus: logged('officers.chargeHitBonus', (s: Any, w: Any, t: Any) => hpick([0, 0, 0, 2], seed, 'charge', s.id, w.id, t.id)),
        warLeaderShotBonus: logged('officers.warLeaderShotBonus', (s: Any, w: Any, t: Any) => hpick([0, 0, 0, 1, -1], seed, 'war', s.id, w.id, t.id)),
        gunnerShotBonus: logged('officers.gunnerShotBonus', (s: Any, w: Any, c: Any) => hpick([0, 0, 3, 4], seed, 'gun', s.id, w.id, c)),
        targeterShotBonus: logged('officers.targeterShotBonus', (s: Any, w: Any, c: Any) => (c ? hpick([0, 4], seed, 'targ', s.id, w.id) : 0))
    };
    const nebula = {
        isActive: logged('nebula.isActive', () => spec.nebula === 'on'),
        offensiveBonus: logged('nebula.offensiveBonus', (ob: number) => Math.ceil(ob / 2)),
        fireControl: logged('nebula.fireControl', (fc: Any) => (fc > 0 ? Math.ceil(fc / 2) : fc * 2)),
        owningUnit: logged('nebula.owningUnit', (w: Any) => units.find((u: Any) => u.fxWeapons.includes(w.id)) ?? null),
        isEmDisabled: logged('nebula.isEmDisabled', (_u: Any, w: Any, mode: Any) => !!w.fxEm && mode == 1),
        interceptRating: logged('nebula.interceptRating', (r: number) => r - 1)
    };
    const fighterMissions = {
        adjustOffensiveBonus: logged('fighterMissions.adjustOffensiveBonus', (s: Any, t: Any, w: Any, ob: number) => ob + hpick([0, 0, 1, -1], seed, 'mission', s.id, t.id, w.id)),
        profileModifier: logged('fighterMissions.profileModifier', (t: Any) => (t.fxMission ? -1 : 0)),
        isDefensiveIntercept: logged('fighterMissions.isDefensiveIntercept', (s: Any) => !!s.fxDefInt)
    };
    const emStorm = {
        isActive: logged('emStorm.isActive', () => spec.emStorm === 'on'),
        offensivePenalty: logged('emStorm.offensivePenalty', (s: Any) => hpick([1, 2, 3], seed, 'storm', s.id))
    };
    const confirm = {
        confirmWithOptions: logged('confirm.confirmWithOptions', (msg: string, _y: string, _n: string, cb: Any) => cb(hpick([true, true, true, false], seed, msg.length, gamedata.selectedSystems.length, active.log.length % 7)))
    };
    const webglScene = { customEvent: logged('webglScene.customEvent', () => undefined) };
    const hexagon = { Offset: Pos };
    const consoleStub = { warn: logged('console.warn', () => undefined), log: logged('console.log', () => undefined) };

    /** Members outside this part, put on the object under test in place of the real ones. */
    const stubs: Record<string, (...a: Any[]) => unknown> = {
        calculateRangePenalty: logged('wm.calculateRangePenalty', (d: Any, w: Any) => Number(d) * w.fxRp),
        isLoaded: logged('wm.isLoaded', (w: Any) => !!w.fxLoaded),
        isOnWeaponArc: logged('wm.isOnWeaponArc', (s: Any, t: Any, w: Any) => hpick([true, true, false], seed, 'arc', s.id, t.id, w.id)),
        isPosOnWeaponArc: logged('wm.isPosOnWeaponArc', (_s: Any, _p: Any, w: Any) => !!w.fxArc),
        removeFiringOrder: logged('wm.removeFiringOrder', (_s: Any, w: Any) => { w.fireOrders = w.fireOrders.filter((f: Any) => f.turn != gamedata.turn || f.type === 'selfIntercept'); }),
        hasFiringOrder: logged('wm.hasFiringOrder', (_s: Any, w: Any) => w.fireOrders.some((f: Any) => f.turn == gamedata.turn && f.type !== 'meteorDefence')),
        unSelectWeapon: logged('wm.unSelectWeapon', (_s: Any, w: Any) => { const i = gamedata.selectedSystems.indexOf(w); if (i >= 0) gamedata.selectedSystems.splice(i, 1); }),
        isSelectedWeapon: logged('wm.isSelectedWeapon', (w: Any) => gamedata.selectedSystems.includes(w)),
        getAllFireOrders: logged('wm.getAllFireOrders', (ship: Any) => fx.weaponsOf(ship).flatMap((w: Any) => w.fireOrders)),
        calculataBallisticHitChange: logged('wm.calculataBallisticHitChange', (o: Any) => {
            const shooter = units.find((u: Any) => u.id == o.shooterid);
            const w = shooter && findWeapon(shooter, o.weaponid);
            if (w && w.fxThrowCalc) throw new Error('calc failed');
            return hpick([20, 45, 60, 85, 100, 5, 0, -5, 5], seed, 'bhc', o.weaponid, o.targetid) + (w ? w.firingMode * 5 : 0);
        }),
        calculateRamChance: logged('wm.calculateRamChance', (_s: Any, t: Any) => ({ ram: t.id })),
        calculateBoardingAction: logged('wm.calculateBoardingAction', (_s: Any, t: Any) => ({ boarding: t.id }))
    };
    /* Aegis Sensor Pods and Grome Targeting Arrays (DouglasChanges sync 2026-12-08): some ships' weapons become one (hashed
       from the seed, so the fixture's random stream is unchanged), most with an order already on them - 'normal' this turn
       at a unit (a flight, for a pod) or an older / other order the bonus must skip. Each class's inGame gate is per seed. */
    class AegisSensorPod { static inGame = false; }
    class GromeTargetingArray { static inGame = false; }
    AegisSensorPod.inGame = hpick([true, true, false], seed, 'podGate');
    GromeTargetingArray.inGame = hpick([true, true, false], seed, 'arrayGate');
    const flights = units.filter((t: Any) => t.flight);
    for (const u of units) {
        if (u.flight) continue;
        for (const w of fx.weaponsOf(u)) {
            if (w instanceof AmmoMissileRackS) continue;
            const kind = hpick([null, null, 'pod', 'array', 'array', 'array'], seed, 'special', u.id, w.id);
            if (!kind) continue;
            Object.setPrototypeOf(w, kind === 'pod' ? AegisSensorPod.prototype : GromeTargetingArray.prototype);
            w.output = hpick<Any>([0, 1, 2, 3, 4, '2', undefined], seed, 'out', u.id, w.id);
            if (kind === 'array') w.escortArray = hpick<Any>([true, true, false, undefined], seed, 'esc', u.id, w.id);
            //arrays mostly share one of two targets, so several count together (the best in full, each next 1 less)
            const target = hpick<Any>(kind === 'pod' && flights.length ? flights : kind === 'array' ? units.slice(0, 2) : units, seed, 'tgt', u.id, kind === 'array' ? '' : w.id);
            const n = hpick([0, 1, 1, 1, 2], seed, 'orders', u.id, w.id);
            for (let k = 0; k < n; k++) {
                w.fireOrders.push({ id: `pre_${u.id}_${w.id}_${k}`, type: hpick(['normal', 'normal', 'normal', 'normal', 'normal', 'intercept'], seed, 'otype', u.id, w.id, k),
                    turn: hpick([fx.T, fx.T, fx.T, fx.T, fx.T, fx.T - 1], seed, 'oturn', u.id, w.id, k), targetid: k ? hpick<Any>(units, seed, 'o2', u.id, w.id).id : target.id,
                    weaponid: w.id, firingMode: 1 });
            }
        }
    }
    /* A craft whose only other order this turn is its ramming attack: a missile's OB counts it as firing
       (craftFiresOtherWeapon's countRamming), the tail gun does not. Hashed, as above. */
    for (const f of flights) {
        for (const craft of f.systems) {
            const guns = craft ? Object.values(craft.systems).filter((x: Any) => x && x.fireOrders) as Any[] : [];
            if (guns.length < 2 || !hpick([true, false, false], seed, 'ram', f.id, craft.id)) continue;
            const ram = guns[0], missile = guns[1];
            Object.assign(ram, { isRammingAttack: true, ballistic: false, weapon: true });
            ram.fireOrders.push({ id: `ram_${f.id}_${ram.id}`, type: 'normal', turn: fx.T, targetid: hpick<Any>(units, seed, 'ramt', f.id).id, weaponid: ram.id, firingMode: 1 });
            Object.assign(missile, { ballistic: true, weapon: true });
        }
    }
    const globals: Record<string, unknown> = { shipManager, gamedata, ew, mathlib, confirm, webglScene, hexagon, AmmoMissileRackS, AegisSensorPod, GromeTargetingArray };
    if (spec.officers) globals.officers = officers;
    if (spec.nebula !== 'absent') globals.nebula = nebula;
    if (spec.missions) globals.fighterMissions = fighterMissions;
    if (spec.emStorm !== 'absent') globals.emStorm = emStorm;
    return { globals, stubs, consoleStub };
}

const GLOBAL_KEYS = ['shipManager', 'gamedata', 'ew', 'mathlib', 'officers', 'nebula', 'fighterMissions', 'emStorm', 'confirm', 'webglScene', 'hexagon', 'AmmoMissileRackS', 'AegisSensorPod', 'GromeTargetingArray', 'weaponManager'];

/** The members of this part, in legacy order. */
const AREA = ['getFiringHex', 'computeBaseDefenceBreakdown', 'computeOEW', 'computeJammerNoLock', 'computeFireControl', 'getEdfPenaltyHexes', 'getEdfPenalty',
    'getTailGunMod', 'getRamProwMod', 'craftFiresOtherWeapon', 'computeShotModifiers', 'calculateHitChange', 'getFireControl', 'getFireControlIndex',
    'getShipDefenceFacingFromHeading', 'getShipDefenceFacing', 'getShipDefenceFacingPos', 'getShipDefenceValuePos', 'getProfileCoatingReduction', 'getShipHittingSide',
    'getShipDefenceValue', 'getModeFlag', 'setModeForFireOrder', 'restoreFiringMode', 'getIncomingSourcePos', 'getHomingLaunchHex', 'getInterceptModeFor',
    'getInterceptRatingInMode', 'countCurrentTurnOrders', 'getShotInterceptRefusal', 'ammoAvailableForIntercept', 'sharesHexNow', 'sharesHexNowAndAtStartOfTurn',
    'isBetweenShooterAndTarget', 'canInterceptBallistic', 'getSelectedInterceptorsFor', 'getInterceptDisabledReason', 'getDeclaredInterception',
    'getIncomingShotHitChance', 'getRemainingHitChance', 'declareInterceptWith', 'targetBallistic', 'isWeaponSpentForIntercept', 'allocateIntercept',
    'isInterceptOnly', 'canManuallyInterceptWith', 'canSelfIntercept', 'checkSelfIntercept', 'confirmSelfIntercept', 'canSelfInterceptSingle',
    'onDeclareSelfInterceptSingle', 'onDeclareSelfInterceptSingleAll', 'canRemInterceptSingle', 'removeSelfInterceptSingle', 'setSelfIntercept',
    'canWeaponInterceptAtAll', 'isMeteorDefenceOrder', 'getMeteorDefenceOrder', 'hasMeteorDefence', 'canDeclareMeteorDefence', 'onDeclareMeteorDefence',
    'onDeclareMeteorDefenceAll', 'canRemoveMeteorDefence', 'removeMeteorDefence', 'removeMeteorDefenceAll', 'getSimilarWeapons'];
const MUTATING = ['declareInterceptWith', 'targetBallistic', 'allocateIntercept', 'checkSelfIntercept', 'confirmSelfIntercept', 'onDeclareSelfInterceptSingle',
    'onDeclareSelfInterceptSingleAll', 'removeSelfInterceptSingle', 'setSelfIntercept', 'onDeclareMeteorDefence', 'onDeclareMeteorDefenceAll',
    'removeMeteorDefence', 'removeMeteorDefenceAll'];

function runSteps(P: Any, fx: Fixture, spec: Spec, env: Env, gd: Any) {
    const R = createRandom(spec.seed * 31 + 5);
    const units = fx.units;
    const balls = fx.balls;
    const T = fx.T;
    const step = (name: string, args: unknown[], edge = false) => {
        const out = outcome(() => digest(P[name](...args)));
        env.log.push(['step', name, summarise(args), out, edge]);
        return out;
    };
    const weaponState = (w: Any) => (w && typeof w === 'object' ? { id: w.id, mode: w.firingMode, fc: toPlain(w.fireControl), orders: toPlain(w.fireOrders) } : w);
    const record = (ship: Any) => {
        env.log.push(['state', ship && ship.id, ship && ship.systems ? fx.weaponsOf(ship).map(weaponState) : null, gd.selectedSystems.map((w: Any) => w && w.id)]);
    };
    const anyPos = () => (R.chance(0.08) ? null : new Pos(R.int(-6, 6), R.int(-6, 6)));
    const anyFireOrder = (w: Any) => R.pick<Any>([undefined, undefined, null,
        { damageclass: 'HomingMissile', x: R.pick<Any>([2, '3', null, 'null', undefined]), y: R.pick<Any>([-1, '0', null]) },
        { damageclass: 'x', x: 1, y: 1 }, ...(w && w.fireOrders.length ? [R.pick<Any>(w.fireOrders)] : [])]);
    const calledFor = (t: Any) => {
        const ids = t.flight ? [] : t.systems.filter((s: Any) => s && !s.fireOrders).map((s: Any) => s.id);
        return R.pick<Any>([undefined, undefined, -1, 0, 99, ...ids, ...ids]);
    };

    // Junk arguments: most members throw or bail out.
    for (const m of AREA) {
        for (const args of [[], [null], [null, null], [{}], [{}, {}], [{}, {}, {}], [{ fireOrders: [], systems: [] }, { fireOrders: [], weapon: true }]]) step(m, args, true);
    }

    // The hit chance and its parts, over every shooter, target and weapon, in two board set-ups.
    for (const cfg of [0, 1]) {
        gd.edfHexes = cfg ? fx.edfHexes : null;
        gd.cpdAdaptation = cfg === 1;
        gd.gamephase = R.pick([2, 3]);
        for (const s of units) {
            const weapons = fx.weaponsOf(s);
            if (R.chance(0.3)) weapons.push(R.pick(fx.allWeapons));
            for (const t of units) {
                for (const w of weapons) {
                    if (cfg === 1 && R.chance(0.5)) continue;
                    const called = calledFor(t);
                    const fo = anyFireOrder(w);
                    step('calculateHitChange', [s, t, w, called, fo]);
                    env.log.push(['fc', weaponState(w)]);
                    const base = R.pick([10, 14, 0]);
                    const bd = step('computeBaseDefenceBreakdown', [s, t, w, base]);
                    const before = 'ok' in bd ? (bd.ok as Any).defensiveEwBeforeWaiver : R.pick([0, 3]);
                    const tPos = R.chance(0.8) ? t.fxPos : anyPos();
                    step('computeOEW', [s, t, w, tPos, R.pick([before, before, undefined, 2])]);
                    const dist = R.pick<Any>([0, 3, '5.00', 12, 7.5]);
                    step('computeJammerNoLock', [s, t, w, R.pick([0, 0.3, 0.5, 0.7, 1, 3]), dist, R.pick([0, 1, 2.5, 4]), called, fo]);
                    step('computeFireControl', [s, t, w, tPos, called]);
                    step('computeShotModifiers', [s, t, w, called, dist, R.chance(0.5) ? anyPos() : null, fo]);
                    step('getFiringHex', [s, w, fo]);
                    step('getEdfPenalty', [s, t, w, R.chance(0.9) ? s.fxPos : anyPos(), t.fxPos]);
                    if (t === units[0]) {
                        step('getTailGunMod', [s, w]);
                        step('getRamProwMod', [w]);
                        step('craftFiresOtherWeapon', [s, w]);
                        step('getFireControl', [R.pick(units), w]);
                    }
                }
                if (cfg === 0) {
                    step('getShipDefenceFacing', [s, t]);
                    step('getShipDefenceValue', [s, t]);
                    step('getShipHittingSide', [s, t]);
                    step('getProfileCoatingReduction', [s, t, R.chance(0.5) ? anyPos() : null]);
                    step('getShipDefenceFacingPos', [anyPos(), t]);
                    step('getShipDefenceValuePos', [s.fxPos, t]);
                    step('getShipDefenceFacingFromHeading', [R.pick([0, 29.6, 30, 30.4, 90, 150, 180, 210, 211, 330, 359.6, R.angle()]), t]);
                }
                step('getEdfPenaltyHexes', [s.fxPos, R.chance(0.9) ? t.fxPos : null, R.pick<Any>([s.team, s.team, null, undefined, '1', 2])]);
            }
            step('getFireControlIndex', [s]);
        }
    }
    gd.edfHexes = null; gd.cpdAdaptation = false;

    // Per-mode flags and the display-only mode switch.
    for (const w of fx.allWeapons) {
        for (const flag of ['doNotIntercept', 'hextarget', 'uninterceptable', 'intercept', 'nothing']) step('getModeFlag', [w, flag, R.pick([1, 2, 3, 4, '2'])]);
        for (let k = 0; k < 3; k++) {
            const fo = R.pick<Any>([null, { firingMode: R.int(1, 5) }, { firingMode: String(R.int(1, 4)) }, ...w.fireOrders]);
            const prev = step('setModeForFireOrder', [w, fo]);
            env.log.push(['mode', w.firingMode]);
            step('restoreFiringMode', [w, 'ok' in prev ? prev.ok : R.pick([1, 2, null])]);
            env.log.push(['mode', w.firingMode]);
        }
        step('restoreFiringMode', [w, R.pick<Any>([1, 2, 3, undefined, '1'])]);
        env.log.push(['mode', w.firingMode]);
    }

    // Interception, read side: every ship against every shot, every weapon against every shot.
    const readIntercept = () => {
        for (const ship of units) {
            gd.thisplayer = R.chance(0.9) ? ship.userid : 3 - ship.userid;
            gd.gamephase = R.pick([3, 3, 3, 3, 3, 3, 1, 2]);
            const weapons = fx.weaponsOf(ship);
            gd.selectedSystems = weapons.filter(() => R.chance(0.7));
            if (R.chance(0.15)) gd.selectedSystems.push(R.pick(fx.allWeapons));
            step('canSelfIntercept', [ship]);
            for (const ball of balls) {
                step('sharesHexNow', [ship, ball.shooter || R.pick(units)]);
                step('sharesHexNowAndAtStartOfTurn', [ship, R.pick(units)]);
                const tg = gd.getShip(ball.fireOrder.targetid);
                if (tg) step('isBetweenShooterAndTarget', [ship, tg, ball]);
                step('getSelectedInterceptorsFor', [ship, ball]);
                step('getInterceptDisabledReason', [ship, ball]);
                if (R.chance(0.3)) {
                    const selected = gd.selectedSystems;
                    gd.selectedSystems = R.pick<Any>([[], [fx.noInterceptor], [fx.customNoHook], [fx.noInterceptor, fx.customNoHook]]);
                    step('getInterceptDisabledReason', [ship, ball]);
                    gd.selectedSystems = selected;
                }
                for (const w of weapons) step('canInterceptBallistic', [ship, w, ball]);
                if (R.chance(0.2)) step('canInterceptBallistic', [ship, R.pick(fx.allWeapons), ball]);
            }
            for (const w of weapons) {
                step('getInterceptModeFor', [w]);
                for (const mode of [1, 2, 3, w.firingMode]) step('getInterceptRatingInMode', [w, mode]);
                step('countCurrentTurnOrders', [w]);
                step('ammoAvailableForIntercept', [ship, w, R.pick([1, 2, 3, w.firingMode])]);
                step('isWeaponSpentForIntercept', [ship, w]);
                step('isInterceptOnly', [ship, w]);
                step('canManuallyInterceptWith', [ship, w]);
                step('canSelfInterceptSingle', [ship, w]);
                step('canWeaponInterceptAtAll', [w]);
                step('canRemInterceptSingle', [ship, w]);
                step('getMeteorDefenceOrder', [w]);
                step('hasMeteorDefence', [ship, w]);
                step('getSimilarWeapons', [ship, w]);
                for (const ph of [1, 1, 3]) {
                    gd.gamephase = ph;
                    step('canDeclareMeteorDefence', [ship, w]);
                    step('canRemoveMeteorDefence', [ship, w]);
                }
                for (const f of w.fireOrders) step('isMeteorDefenceOrder', [f]);
            }
        }
        // Each shot from its own target's side: the interceptor is the ship being shot at.
        for (const ball of balls) {
            const ship = gd.getShip(ball.fireOrder.targetid);
            if (!ship) continue;
            gd.thisplayer = ship.userid;
            gd.gamephase = 3;
            gd.selectedSystems = fx.weaponsOf(ship).filter(() => R.chance(0.8));
            for (const w of fx.weaponsOf(ship)) step('canInterceptBallistic', [ship, w, ball]);
            step('getSelectedInterceptorsFor', [ship, ball]);
            step('getInterceptDisabledReason', [ship, ball]);
        }
        for (const ball of balls) {
            step('getIncomingSourcePos', [ball]);
            step('getShotInterceptRefusal', [ball]);
            step('getHomingLaunchHex', [ball.fireOrder]);
            step('getDeclaredInterception', [ball.fireOrder.id, ball.weapon]);
            step('getDeclaredInterception', [ball.fireOrder.id, R.pick<Any>([null, { ballistic: true }, { noInterceptDegradation: true }, { ballistic: true, doInterceptDegradation: true }])]);
            step('getIncomingShotHitChance', [ball]);
            env.log.push(['mode', ball.weapon && ball.weapon.firingMode]);
            step('getRemainingHitChance', [ball]);
        }
    };
    readIntercept();

    // Interception and self-intercept / Meteor Defence, write side: a seeded sequence.
    for (let k = 0; k < 400; k++) {
        const shot = R.pick(balls);
        const ship = R.chance(0.6) && gd.getShip(shot.fireOrder.targetid) || R.pick(units);
        const weapons = fx.weaponsOf(ship);
        gd.thisplayer = R.chance(0.9) ? ship.userid : 3 - ship.userid;
        gd.gamephase = R.chance(0.75) ? 3 : R.pick([1, 1, 2]);
        gd.turn = R.chance(0.95) ? T : T + 1;
        gd.selectedSystems = weapons.filter(() => R.chance(0.7));
        if (R.chance(0.1)) gd.selectedSystems.push(R.pick(fx.allWeapons));
        const w = weapons.length && R.chance(0.95) ? R.pick(weapons) : R.pick(fx.allWeapons);
        const mine = balls.filter((b) => b.fireOrder.targetid == ship.id || (gd.getShip(b.fireOrder.targetid) || {}).team === ship.team);
        const ball = mine.length && R.chance(0.85) ? R.pick(mine) : R.pick(balls);
        const m = R.chance(0.15) ? 'allocateIntercept' : R.pick(MUTATING);
        if (m.includes('Meteor')) gd.gamephase = R.chance(0.85) ? 1 : 3;
        if (m === 'declareInterceptWith') step(m, [ship, w, ball]);
        else if (m === 'targetBallistic') step(m, [ship, R.chance(0.05) ? null : ball]);
        else if (m === 'allocateIntercept') {
            const members = (mine.length && R.chance(0.8) ? mine : balls).filter(() => R.chance(0.6));
            step(m, [ship, R.chance(0.05) ? [] : members.length ? members : [ball]]);
        } else if (m === 'setSelfIntercept') {
            const valid = weapons.filter(() => R.chance(0.6));
            step(m, [ship, R.chance(0.2) ? Object.fromEntries(valid.map((v, i) => [`k${i}`, v])) : valid]);
        } else if (m === 'confirmSelfIntercept') step(m, [ship, weapons.filter(() => R.chance(0.5)), weapons.filter(() => R.chance(0.3)), 'Intercept?']);
        else if (m === 'checkSelfIntercept') step(m, [ship]);
        else step(m, [ship, w]);
        record(ship);
        if (R.chance(0.3)) { step('countCurrentTurnOrders', [w]); step('isInterceptOnly', [ship, w]); step('getRemainingHitChance', [ball]); }
    }
    gd.turn = T;
    readIntercept();
}

interface Result { log: unknown[]; state: unknown; shape: unknown; own: unknown }

const ownState = (P: Any) => Object.fromEntries(Object.keys(P).filter((k) => typeof P[k] !== 'function').map((k) => [k, toPlain(P[k])]));


function runTs(spec: Spec): Result {
    const env: Env = { log: [] };
    active = env;
    const fx = makeFixture(spec.seed);
    const { globals, stubs, consoleStub } = makeCollaborators(fx, spec);
    const w = window as Any;
    const g = globalThis as Any;
    const saved = new Map<string, PropertyDescriptor | undefined>();
    for (const k of GLOBAL_KEYS) { saved.set('w:' + k, Object.getOwnPropertyDescriptor(w, k)); saved.set('g:' + k, Object.getOwnPropertyDescriptor(g, k)); }
    const savedWarn = console.warn, savedLog = console.log;
    try {
        for (const k of GLOBAL_KEYS) {
            for (const obj of [w, g]) {
                if (k in globals) Object.defineProperty(obj, k, { value: globals[k], configurable: true, writable: true, enumerable: true });
                else delete obj[k];
            }
        }
        loadPortedFiles(['client/weaponManager.js'], window);
        const P = w.weaponManager;
        const shape = { keys: forInKeys(P), plain: toPlain(P), hitChanceArity: P.calculateHitChange.length };
        Object.assign(P, stubs);
        console.warn = consoleStub.warn; console.log = consoleStub.log;
        runSteps(P, fx, spec, env, w.gamedata);
        return { log: env.log, state: toPlain(fx.units), shape, own: ownState(P) };
    } finally {
        console.warn = savedWarn; console.log = savedLog;
        for (const k of GLOBAL_KEYS) {
            for (const [obj, tag] of [[w, 'w:'], [g, 'g:']] as const) {
                const d = saved.get(tag + k);
                if (d) Object.defineProperty(obj, k, d); else delete obj[k];
            }
        }
    }
}

const NEBULA: Spec['nebula'][] = ['off', 'absent', 'on', 'absent', 'off', 'on'];
const STORM: Spec['emStorm'][] = ['absent', 'on', 'off', 'on'];
const SPECS: Spec[] = Array.from({ length: Number(process.env.WMB_N || 24) }, (_, i) => ({
    seed: 9101 + i * 37, officers: i % 3 !== 2, nebula: NEBULA[i % 6]!, missions: i % 4 !== 3, emStorm: STORM[i % 4]!
}));

const allSteps: Any[] = [];
const allLog: Any[] = [];

describe('client/weaponManager.js (window.weaponManager), hit chance and interception', () => {
    it('publishes the same members, in the same order, with the same names; the live calculateHitChange is the 5-argument one', async () => {
        const ts = runTs(SPECS[0]!);
        await expectRecorded(ts.shape, 'weaponManager.hitchance.shape');
        expect((ts.shape as Any).hitChanceArity).toBe(5);
        for (const m of AREA) expect(typeof (ts.shape as Any).plain[m], m).toBe('string');
    });

    it('every seed: results, call logs, object state and final fixture state', async () => {
        // A seed's result is too big to write out: each seed is recorded as its log length and a digest.
        const lines: unknown[] = [];
        let first: Any = null;
        for (const spec of SPECS) {
            const ts = runTs(spec);
            if (spec === SPECS[0]) first = ts;
            for (const e of ts.log as Any[]) { allLog.push(e); if (e[0] === 'step') allSteps.push(e); }
            lines.push({ seed: spec.seed, log: ts.log.length, sha256: sha256Of({ log: ts.log, own: ts.own, state: ts.state }) });
        }
        await expectRecorded(lines, 'weaponManager.hitchance.seeds');
        // Seed 1 written out (its log as far as ~100 KB, the rest as a digest), so a change shows as a readable diff.
        await expectRecordedForAll('weaponManager.hitchance.firstSeed', first.log, (e) => e, 300);
        await expectRecorded({ own: first.own, state: first.state }, 'weaponManager.hitchance.firstSeedState');
    }, 600000);

    it('guards: every member is called often, reaches several answers and key branches, and mostly does not throw', () => {
        const steps = allSteps.filter((e) => !e[4]);
        const stats = new Map<string, { n: number; t: number; f: number; threw: number; values: Set<string> }>();
        for (const e of steps) {
            const st = stats.get(e[1]) ?? { n: 0, t: 0, f: 0, threw: 0, values: new Set<string>() };
            st.n++;
            if ('threw' in e[3]) st.threw++;
            else {
                if (e[3].ok === true) st.t++;
                if (e[3].ok === false) st.f++;
                st.values.add(JSON.stringify(e[3].ok ?? null).slice(0, 400));
            }
            stats.set(e[1], st);
        }
        if (process.env.WMB_STATS) {
            console.info(`steps ${steps.length}, log ${allLog.length}`);
            console.info([...stats].map(([m, s]) => `${m} n=${s.n} t=${s.t} f=${s.f} threw=${s.threw} vals=${s.values.size}`).join('\n'));
            const msgs = new Map<string, number>();
            for (const e of steps) if ('threw' in e[3]) { const k = `${e[1]}: ${e[3].threw}`; msgs.set(k, (msgs.get(k) ?? 0) + 1); }
            console.info([...msgs].sort((x, y) => y[1] - x[1]).slice(0, 40).map(([k, n]) => `THROW ${n} ${k}`).join('\n'));
            if (process.env.WMB_LAST) {
                const hist = new Map<string, number>();
                let last = 'none';
                for (const e of allLog) {
                    if (e[0] === 'step') { if (e[1] === process.env.WMB_LAST && !e[4]) { const k = `${JSON.stringify(e[3])} after ${last}`; hist.set(k, (hist.get(k) ?? 0) + 1); } last = 'none'; }
                    else last = String(e[0]);
                }
                console.info([...hist].sort((x, y) => y[1] - x[1]).map(([k, n]) => `LAST ${n} ${k}`).join('\n'));
            }
            if (process.env.WMB_DEBUG) for (const e of steps.filter((x) => x[1] === process.env.WMB_DEBUG).slice(0, 12)) console.info('DBG', JSON.stringify(e).slice(0, 400));
        }
        expect.soft(steps.length).toBeGreaterThan(150000);
        for (const m of AREA) expect.soft(stats.get(m)?.n ?? 0, m).toBeGreaterThanOrEqual(MUTATING.includes(m) ? 200 : 300);
        const BOOLEAN = ['craftFiresOtherWeapon', 'ammoAvailableForIntercept', 'sharesHexNow', 'sharesHexNowAndAtStartOfTurn', 'isBetweenShooterAndTarget',
            'canInterceptBallistic', 'isWeaponSpentForIntercept', 'isInterceptOnly', 'canManuallyInterceptWith', 'canSelfIntercept', 'canSelfInterceptSingle',
            'canRemInterceptSingle', 'canWeaponInterceptAtAll', 'isMeteorDefenceOrder', 'hasMeteorDefence', 'canDeclareMeteorDefence', 'canRemoveMeteorDefence'];
        for (const m of BOOLEAN) {
            expect.soft(stats.get(m)!.t, `${m} true`).toBeGreaterThanOrEqual(30);
            expect.soft(stats.get(m)!.f, `${m} false`).toBeGreaterThanOrEqual(30);
        }
        const VOID = ['restoreFiringMode', 'checkSelfIntercept', 'confirmSelfIntercept', 'onDeclareSelfInterceptSingle', 'onDeclareSelfInterceptSingleAll',
            'removeSelfInterceptSingle', 'setSelfIntercept', 'onDeclareMeteorDefence', 'onDeclareMeteorDefenceAll', 'removeMeteorDefence', 'removeMeteorDefenceAll'];
        for (const m of AREA.filter((x) => !BOOLEAN.includes(x) && !VOID.includes(x) && x !== 'getRamProwMod')) {
            expect.soft(stats.get(m)!.values.size, `${m} distinct answers`).toBeGreaterThanOrEqual(3);
        }
        expect.soft(stats.get('getRamProwMod')!.values.size, 'getRamProwMod answers').toBe(2);
        const THROWY: Record<string, number> = { getShipHittingSide: 0.25, onDeclareSelfInterceptSingle: 0.2, onDeclareSelfInterceptSingleAll: 0.25, setSelfIntercept: 0.2, checkSelfIntercept: 0.2, confirmSelfIntercept: 0.2 };
        for (const m of AREA) {
            const st = stats.get(m)!;
            expect.soft(st.threw / st.n, `${m} throw rate`).toBeLessThan(THROWY[m] ?? 0.15);
        }
        const okOf = (m: string) => steps.filter((e) => e[1] === m && 'ok' in e[3]).map((e) => e[3].ok);
        // calculateHitChange: every early return, every modifier row, every 'Other' row.
        const hc = okOf('calculateHitChange');
        const reasons = new Set(hc.map((r) => r && r.breakdownReason));
        for (const r of ['Auto-hit', 'Sustained: wrong firing mode', 'Sustained: wrong target', 'Sustained: auto-hit', 'Target not immobile', 'Out of range', null]) expect.soft(reasons.has(r), `reason ${r}`).toBe(true);
        expect.soft(hc.filter((r) => r && r.ram !== undefined).length, 'ramming').toBeGreaterThanOrEqual(10);
        expect.soft(hc.filter((r) => r && r.boarding !== undefined).length, 'boarding').toBeGreaterThanOrEqual(10);
        const full = hc.filter((r) => r && r.breakdownReason === null && r.modifiers);
        expect.soft(full.length, 'full hit chances').toBeGreaterThanOrEqual(5000);
        expect.soft(new Set(full.map((r) => r.hitChance)).size, 'distinct hit chances').toBeGreaterThanOrEqual(40);
        const keys = new Map<string, number>();
        for (const r of full) for (const m of r.modifiers) keys.set(m.key, (keys.get(m.key) ?? 0) + 1);
        for (const k of ['base', 'profileCoating', 'fighterMission', 'fireControl', 'oew', 'soew', 'dew', 'sdew', 'bdew', 'targetJinking', 'halfPhase', 'range',
            'jammerNoLock', 'defensiveSystems', 'shieldAdaptation', 'calledShot', 'edfPenalty', 'other']) expect.soft(keys.get(k) ?? 0, `modifier ${k}`).toBeGreaterThanOrEqual(20);
        const labels = new Map<string, number>();
        for (const r of full) for (const d of r._otherDetail) labels.set(d.label, (labels.get(d.label) ?? 0) + 1);
        for (const l of ['Mine Detection', 'Weapon Special', 'Shooter Jinking', 'Combat Pivot', 'Combat Pivot (Redline)', 'Expert Tailgunner', 'Tail Gun', 'Ramming Prow',
            'Rolling', 'Pivot for Shooting', 'Gravitic Rotation', 'OSAT Turn', 'Crew Quality', 'C&C: Penalty to Hit', 'C&C: Temp Hit Reduction', 'Shadow Pilot Pain',
            'Precision Strike', 'Charge', 'War Leader', 'Expert Gunner', 'Expert Targeter', 'Ammo']) expect.soft(labels.get(l) ?? 0, `other ${l}`).toBeGreaterThanOrEqual(5);
        // Facings, coating, EDF.
        const facings = okOf('getShipDefenceFacing').concat(okOf('getShipDefenceFacingPos'), okOf('getShipDefenceFacingFromHeading'));
        for (const f of ['front', 'aft', 'side']) expect.soft(facings.filter((x) => x === f).length, f).toBeGreaterThanOrEqual(100);
        expect.soft(okOf('getProfileCoatingReduction').filter((v) => v > 0).length, 'coating').toBeGreaterThanOrEqual(30);
        expect.soft(okOf('getEdfPenalty').filter((v) => v > 0).length, 'edf penalty').toBeGreaterThanOrEqual(100);
        expect.soft(okOf('getShipHittingSide').filter((v) => v.length > 1).length, 'two sections').toBeGreaterThanOrEqual(20);
        // Interception: reasons and declarations.
        const refusals = new Set(okOf('getShotInterceptRefusal'));
        for (const r of ['Cannot be intercepted', 'Hex-targeted', 'No target', 'Missile not yet trackable this turn', null]) expect.soft(refusals.has(r), `refusal ${r}`).toBe(true);
        const disabled = new Set(okOf('getInterceptDisabledReason'));
        for (const r of ['Use this weapon\'s own intercept declaration', 'No interceptor selected', 'Uninterceptable', 'No selected weapon can reach this shot', null]) expect.soft(disabled.has(r), `disabled ${r}`).toBe(true);
        expect.soft(okOf('getSelectedInterceptorsFor').filter((v) => v.length > 1).length, 'two interceptors').toBeGreaterThanOrEqual(15);
        expect.soft(okOf('getDeclaredInterception').filter((v) => v > 0).length, 'declared interception').toBeGreaterThanOrEqual(50);
        expect.soft(okOf('getRemainingHitChance').filter((v) => v < 0).length, 'over-intercepted').toBeGreaterThanOrEqual(5);
        for (const m of ['declareInterceptWith', 'targetBallistic', 'allocateIntercept']) expect.soft(okOf(m).filter((v) => v > 0).length, `${m} > 0`).toBeGreaterThanOrEqual(25);
        expect.soft(okOf('allocateIntercept').filter((v) => v > 1).length, 'allocate several').toBeGreaterThanOrEqual(5);
        expect.soft(okOf('getHomingLaunchHex').filter((v) => v && v.__class === 'Pos').length, 'homing hex').toBeGreaterThanOrEqual(20);
        expect.soft(okOf('getIncomingSourcePos').filter((v) => v && v.__class === 'Pos').length, 'source pos').toBeGreaterThanOrEqual(100);
        // setSelfIntercept wrote orders, both directly and through the confirm dialog; Meteor Defence was declared and removed.
        const calls = (name: string) => allLog.filter((e) => e[0] === name).length;
        const states = allLog.filter((e) => e[0] === 'state');
        const self = states.filter((e) => JSON.stringify(e[2]).includes('"addToDB":true')).length;
        expect.soft(self, 'selfIntercept orders').toBeGreaterThanOrEqual(100);
        const setOk = steps.filter((e) => e[1] === 'setSelfIntercept' && 'ok' in e[3]).length;
        expect.soft(setOk, 'setSelfIntercept ran').toBeGreaterThanOrEqual(100);
        expect.soft(states.filter((e) => JSON.stringify(e[2]).includes('MeteorDefence')).length, 'meteor orders').toBeGreaterThanOrEqual(50);
        for (const ev of ['confirm.confirmWithOptions', 'webglScene.customEvent', 'gamedata.shipStatusChanged', 'wm.unSelectWeapon', 'wm.removeFiringOrder', 'changeFiringMode',
            'setFiringMode', 'initializationUpdate', 'recalculateForIntercept', 'doMultipleSelfIntercept', 'declareManualIntercept', 'mathlib.hexLine', 'nebula.interceptRating',
            'officers.missileObBonus', 'fighterMissions.isDefensiveIntercept', 'emStorm.offensivePenalty', 'hyachComputer.getFCAllocated', 'mathlib.isLoSBlocked',
            'wm.calculataBallisticHitChange', 'ship.getHitChangeMod']) {
            expect.soft(calls(ev), ev).toBeGreaterThanOrEqual(20);
        }
    });
});
