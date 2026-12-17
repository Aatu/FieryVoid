/**
 * Recorded results (data/recorded/weaponManager.select.*.json, recorded while still compared with the frozen legacy client,
 * so they hold what legacy answered) for client/weaponManager.js (window.weaponManager), part A - the members defined from the top of the
 * literal through calculateBoardingAction (legacy lines 3-1938).
 *
 * Covered: the firing-mode clicks (one weapon, set mode, set mode on all similar), cancelFire, unSelectWeapon,
 * isHomingReattack, conflicting / flight-exclusive / linked fire orders and their bearings and labels, fireable modes
 * and magazine ammo, checkOutOfAmmo(Ship), selectWeapon / isSelectedWeapon / hasShipWeaponsSelected /
 * stripPairingSuffix / selectAllWeapons (all four toggle overrides), the hit-chance tooltip text and its delegated
 * handlers, targetingShipTooltip (the whole DOM it writes, the row grouping, and the hover tooltip the delegation
 * opens), called shots and targetable thrusters, the weapon-arc functions (point, ship, split arcs, the grappling-claw
 * blind spot), goalToPercent, range penalty, ballistic hit chance, getInterception, calculateBaseHitChange,
 * calculateRamChance (the live one; the "old" one sits inside a comment in both files), and the whole attach / boarding
 * family (sections, candidates, pod caps, footprints, occupancy, blocked reasons, attach info, calculateBoardingAction).
 *
 * weaponManager talks to itself as the bare global `weaponManager` (window.weaponManager in TS), so each run gets
 * its own object. Its members OUTSIDE this part that these call (hasFiringOrder, removeFiringOrder, isLoaded,
 * hasMeteorDefence, checkIsInRange, getFiringHex, calculateHitChange, getShipHittingSide, getFireControl,
 * getDeclaredInterception) are replaced on that object by logged stubs, so this part is tested on its own.
 * mathlib's pure functions and hexagon.Offset are the real ported ones (wrapped so every call is logged);
 * getCompassHeadingOfShip answers from the fixture's hex positions. Everything else (gamedata, shipManager and its
 * systems / power / movement namespaces, ew, confirm, webglScene, nebula, savedOrders, UI.vortexFacing, JumpEngine,
 * ballistics, the weapons' own methods) is a small stub answering from fx* fields on the seeded fixture and logging
 * every call. The real weapon classes are not used: their constructors and changeFiringMode pull in the model core and
 * collaborators of their own; the weapons here are seeded data with logged methods (some instances of the page's
 * `Weapon` stand-in, some plain objects, for hasShipWeaponsSelected's instanceof).
 *
 * Each run builds its own copy of the fixture from the seed. Results (including thrown errors), call logs, the
 * DOM each tooltip writes, the selection and every weapon's mode and orders after every mutating step, and the final
 * fixture are recorded (per seed, a log length and a digest).
 */
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { mathlib as realMathlib } from '../../source/public/client-ts/mathlib';
import { coordinateConverter } from '../../source/public/client-ts/lib/coordinateConverter';
import { Offset } from '../../source/public/client-ts/model/hexagon/Offset';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { loadJQuery } from './support/pageGlobals';
import { expectRecorded, expectRecordedForAll, stableNumbers } from './support/recorded';
import { forInKeys, outcome as plainOutcome, toPlain } from './support/plain';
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
// The real hex <-> game conversion, shared by both worlds (initialised as the game does).
if (!(window as Any).Config) (window as Any).Config = { HEX_SIZE: 50 };
coordinateConverter.init(1600, 900);

interface Env { log: unknown[] }
let active: Env = { log: [] };
const note = (name: string, args: unknown[]) => { active.log.push([name, summarise(args)]); };
const logged = (name: string, impl: (...a: Any[]) => unknown) => function (this: Any, ...args: Any[]) { note(name, args); return impl.apply(this, args); };

/** outcome(), minus V8's cross-realm "(reading '#<Object>')" suffix (see classFiles.ts). */
function outcome(fn: () => unknown): Any {
    const r = plainOutcome(fn) as Any;
    // The port reads collaborators as window.X: V8 quotes that expression in "x is not a function".
    if (typeof r.threw === 'string') r.threw = r.threw.replace(/ \((setting|reading) '#<\w+>'\)$/, '').replace(/\bwindow\./g, '');
    return r;
}

function hash(...parts: Any[]): number {
    let h = 2166136261;
    for (const p of parts) {
        const s = String(p);
        for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
        h = Math.imul(h ^ 44, 16777619);
    }
    return h >>> 0;
}

/** Results: game objects by id, everything else in full (Offsets keep their class). */
function digest(value: unknown, depth = 0): unknown {
    if (depth > 8) return '…';
    if (value === null || typeof value !== 'object') return typeof value === 'function' ? `fn:${(value as Any).name}` : value;
    const v = value as Any;
    if (typeof v.nodeType === 'number') return `<${String(v.nodeName).toLowerCase()}>`;
    if (v.jquery) return `$(${v.length})`;
    if (Array.isArray(v)) return v.map((x) => digest(x, depth + 1));
    if (v.id !== undefined && v.name !== undefined) return `#${typeof v.id}:${v.id}`;
    const out: Record<string, unknown> = {};
    if (v instanceof Offset) out.__class = 'Offset';
    for (const k of Object.keys(v)) out[k] = digest(v[k], depth + 1);
    return out;
}

/** The page's Weapon class, for hasShipWeaponsSelected's instanceof; the methods are the weapons' own logged ones. */
class Weapon {
    [k: string]: Any;
}
function weaponMethods(w: Any) {
    w.changeFiringMode = logged('w.changeFiringMode', function (this: Any) {
        const keys = Object.keys(this.firingModes);
        const at = keys.indexOf(String(this.firingMode));
        this.firingMode = parseInt(keys[(at + 1) % keys.length]!, 10);
    });
    w.setFiringMode = logged('w.setFiringMode', function (this: Any, mode: Any) { this.firingMode = mode; });
    if (w.specialArcs) w.isPosOnSpecialArc = logged('w.isPosOnSpecialArc', function (this: Any, _s: Any, pos: Any) { return ((pos.q + pos.r + this.id) & 1) === 0; });
    if (w.specialRangeCalculation) {
        w.calculateSpecialRangePenalty = logged('w.calculateSpecialRangePenalty', function (this: Any, d: Any, t: Any, c: Any, fo: Any) {
            return d * 0.5 + (t ? t.id % 3 : 7) + (c ? 1 : 0) + (fo ? 2 : 0);
        });
    }
    if (w.fxHasAbduct) w.canSelectForAbduction = logged('w.canSelectForAbduction', function (this: Any) { return !!this.fxAbduct; });
    if (w.fxHasSpent) w.isSpentLocked = logged('w.isSpentLocked', function (this: Any) { return !!this.fxSpent; });
}

const NAMES = ['Heavy Laser', 'Antigravity Beam A', 'Antigravity Beam B', 'Antigravity Beam', 'Light Particle Beam', 'Class-S "Rack"', 'Lightning Gun C', 'Twin Array'];
const ARCS: [number, number][] = [[0, 360], [300, 60], [270, 90], [180, 0], [90, 270], [330, 30], [0, 180], [120, 240], [240, 120]];
const MODE_SETS: Record<string, string>[] = [{ 1: 'Basic' }, { 1: 'Basic', 2: 'Heavy' }, { 1: 'Basic', 2: 'Heavy', 3: 'Dummy' }, { 1: 'Standard', 2: 'Piercing' }];

function makeFixture(seed: number) {
    const R = createRandom(seed);
    const T = R.int(2, 6);
    let sid = 100;
    const nShips = R.int(7, 10);
    const ids = Array.from({ length: nShips }, (_, i) => i + 1);

    const order = (weaponid: number): Any => {
        const fo: Any = {
            id: sid++, weaponid: R.chance(0.9) ? weaponid : weaponid + 1, turn: R.pick([T, T, T, T - 1]), rolled: R.chance(0.15),
            type: R.pick(['normal', 'normal', 'normal', 'intercept', 'selfIntercept']),
            damageclass: R.pick(['Standard', 'Standard', 'HomingMissile']),
            targetid: R.pick<Any>([...ids, ...ids, -1, -1, 99])
        };
        if (fo.targetid === -1 && R.chance(0.7)) { fo.x = R.int(-5, 5); fo.y = R.int(-5, 5); }
        if (R.chance(0.05)) { fo.x = null; fo.y = R.int(-5, 5); }
        return fo;
    };

    const makeWeapon = (flight: boolean, groupPool: string[]): Any => {
        const w: Any = R.chance(0.7) ? new Weapon() : {};
        const modes = R.pick(MODE_SETS);
        const arc = R.pick(ARCS);
        const isBoarding = R.chance(0.12);
        const isRam = !isBoarding && R.chance(0.06);
        Object.assign(w, {
            id: sid++, name: isBoarding ? 'Marines' : isRam ? 'RammingAttack' : R.pick(['HeavyLaser', 'AntigravityBeam', 'LightParticle', 'MissileRack']),
            displayName: R.pick(NAMES), weapon: R.chance(0.97) ? true : undefined,
            location: R.pick([0, 1, 2, 3, 4]), firingMode: R.pick([1, 1, 2]), firingModes: { ...modes },
            fireOrders: [], ballistic: R.chance(0.25), preFires: false, startArc: arc[0], endArc: arc[1],
            rangePenalty: R.pick([0, 0.33, 0.5, 1, 2]), damageType: R.pick(['Standard', 'Pulse', 'Raking', 'Flash']),
            turnsloaded: R.int(0, 3), isTargetable: R.pick<Any>([true, true, false, 1]), isPrimaryTargetable: R.chance(0.3)
        });
        if (!w.ballistic && R.chance(0.15)) w.preFires = true;
        if (R.chance(0.15)) w.structureHomeLocation = R.pick<Any>([0, 1, 2, null]);
        if (R.chance(0.3)) w.fireControlArray = { 1: [1, 2, 3], 2: R.pick<Any>([[null, 2, null], [null, null, null], [null, null, 3], [1, null, null]]), 3: [null, null, null] };
        if (R.chance(0.2)) w.multiModeSplit = true;
        if (R.chance(0.1)) w.hideFiringModeSelector = true;
        if (R.chance(0.2)) w.exclusive = true;
        if (flight && R.chance(0.3)) w.flightExclusiveGroup = 'mapmaker';
        if (R.chance(0.35)) { w.linkedFiringGroup = R.pick(groupPool); w.linkedFiringSpread = R.pick<Any>([null, undefined, 60, 60, 90, 30]); }
        if (R.chance(0.2)) w.checkAmmoMagazine = true;
        if (R.chance(0.15)) w.ammunition = R.pick([0, 0, 1, 3]);
        if (R.chance(0.15)) w.missileArray = { 1: { amount: R.pick([0, 0, 2]) }, 2: { amount: R.pick([0, 1]) } };
        if (R.chance(0.08)) w.destroyed = true;
        if (R.chance(0.08)) { w.stowed = true; w.stowedArcStart = R.pick<Any>([null, undefined, 0, 90]); }
        if (R.chance(0.06)) w.autoFireOnly = true;
        if (R.chance(0.06)) w.ramProw = true;
        if (isRam || R.chance(0.03)) w.isRammingAttack = true;
        if (isBoarding) w.isBoardingAction = true;
        if (R.chance(0.1)) w.hextarget = true;
        if (R.chance(0.1)) w.ignoresLoS = true;
        if (R.chance(0.1)) w.overrideCallingRestrictions = true;
        if (R.chance(0.1)) w.specialArcs = true;
        if (R.chance(0.15)) { w.splitArcs = true; w.fxArcs = R.pick<Any>([[], [{ start: 300, end: 60 }, { start: 120, end: 240 }], [{ start: 0, end: 90 }]]); }
        if (R.chance(0.15)) w.specialRangeCalculation = true;
        if (R.chance(0.1)) w.ignoreJinking = true;
        if (R.chance(0.1)) w.ignoreAllEW = true;
        if (R.chance(0.15)) w.canSplitShots = true;
        if (R.chance(0.1)) w.hasSpecialTargeting = true;
        if (R.chance(0.08)) w.canTargetAllExtSections = true;
        if (R.chance(0.15)) { w.fxHasAbduct = true; w.fxAbduct = R.chance(0.6); }
        if (R.chance(0.1)) { w.fxHasSpent = true; w.fxSpent = R.chance(0.5); }
        w.fxUnloaded = R.chance(0.1); w.fxOffline = R.chance(0.07); w.fxDestroyed = R.chance(0.07);
        w.fxMeteor = R.chance(0.05); w.fxEm = R.chance(0.2); w.fxFC = R.pick([0, 0, 1, 2, -1]);
        for (let k = R.int(0, 2); k > 0; k--) w.fireOrders.push(order(w.id));
        weaponMethods(w);
        return w;
    };

    const ships: Any[] = [];
    for (const id of ids) {
        const kind = R.pick(['ship', 'ship', 'capital', 'capital', 'base', 'osat', 'lcv', 'mcv', 'flight', 'flight', 'pods', 'claw', 'terrain', 'mine', 'enormous']);
        const flight = kind === 'flight' || kind === 'pods';
        const ship: Any = {
            id: R.chance(0.08) ? String(id) : id, name: `Unit ${id}`, userid: R.pick([1, 1, 2, 2]), team: R.pick([1, 2]),
            phpclass: R.pick(['Hyperion', 'HkShiningStar', 'Breaching', 'hkBlazingStarGC']), flight: flight ? true : R.pick<Any>([false, undefined]),
            shipSizeClass: flight ? -1 : kind === 'capital' || kind === 'base' || kind === 'enormous' ? 3 : kind === 'terrain' ? 5 : kind === 'lcv' || kind === 'osat' ? 0 : R.pick([1, 2, 2]),
            factionAge: R.pick([1, 2, 3]), jinkinglimit: flight ? 10 : R.pick([0, 0, 2]), freethrust: R.pick([0, 2, 4, 8]), iniative: R.int(1, 60),
            systems: [], hasAttached: R.chance(0.9) ? {} : undefined
        };
        if (kind === 'base') ship.base = true;
        if (kind === 'osat') ship.osat = true;
        if (kind === 'lcv') ship.hangarRequired = 'LCVs';
        if (kind === 'enormous') ship.Enormous = true;
        if (kind === 'terrain') ship.Huge = R.pick([0, 1, 2]);
        if (kind === 'mine') ship.mine = true;
        const groups = ['A', 'A', 'B'];
        if (flight) {
            for (let f = R.int(1, 4); f > 0; f--) {
                const fighter: Any = { id: sid++, name: 'fighter', systems: [], fxDestroyed: R.chance(0.15) };
                for (let k = R.int(1, 2); k > 0; k--) fighter.systems.push(makeWeapon(true, groups));
                if (R.chance(0.2)) fighter.systems.push({ id: sid++, name: 'ammoMagazine', ammoCountArray: { Basic: R.pick([0, 2]), Heavy: R.pick([0, 1]), Dummy: 3 } });
                ship.systems.push(fighter);
            }
        } else {
            const S = ship.systems;
            const sections = kind === 'base'
                ? [[1, 330, 30], [2, 150, 210], [31, 270, 330], [32, 210, 270], [41, 30, 90], [42, 90, 150]]
                : kind === 'mcv' || kind === 'lcv' || kind === 'osat' ? (R.chance(0.5) ? [] : [[1, 270, 90], [2, 90, 270]])
                    : [[1, 300, 60], [2, 120, 240], [3, 180, 360], [4, 0, 180]];
            ship.outerSections = sections.map(([loc, min, max]) => ({ loc, min, max, call: R.chance(0.75) }));
            // A section listed twice (the same loc on two arc entries) must not count as a tie with itself.
            if (ship.outerSections.length && R.chance(0.25)) ship.outerSections.push({ ...R.pick<Any>(ship.outerSections) });
            if (kind === 'terrain' && R.chance(0.5)) delete ship.outerSections;
            ship.structures = {};
            const primary: Any = { id: sid++, name: 'structure', location: 0, fxDestroyed: false };
            S.push(primary); ship.structures[0] = primary.id;
            for (const [loc] of sections) {
                if ((kind === 'mcv' || kind === 'lcv') && R.chance(0.7)) continue; // no Structure of its own: falls back to Primary
                const st: Any = { id: sid++, name: 'structure', location: loc, fxDestroyed: R.chance(0.25) };
                S.push(st);
                if (R.chance(0.9)) ship.structures[loc as number] = st.id;
            }
            for (let k = R.int(2, 6); k > 0; k--) S.push(makeWeapon(false, groups));
            if (R.chance(0.3)) S.push({ id: sid++, name: 'ammoMagazine', ammoCountArray: R.chance(0.1) ? undefined : { Basic: R.pick([0, 0, 4]), Heavy: R.pick([0, 2, '2']), Standard: R.pick([0, 3]), Dummy: 5 } });
            if (kind === 'claw' || R.chance(0.15)) {
                const arc = R.pick(ARCS);
                S.push({ id: sid++, name: 'GrapplingClaw', weapon: true, displayName: 'Grappling Claw', firingModes: { 1: 'Grapple' }, firingMode: 1, fireOrders: [],
                    hostShipId: R.pick([0, 0, 1, 2, 3]), startArc: arc[0], endArc: arc[1], fxDestroyed: R.chance(0.2), isBoardingAction: R.chance(0.5) });
            }
            for (let k = R.int(1, 3); k > 0; k--) {
                const arc = R.pick(ARCS);
                S.push({ id: sid++, name: 'engine', location: R.pick([0, 1, 2, 3, 4]), isTargetable: R.pick<Any>([true, true, false]),
                    isPrimaryTargetable: R.chance(0.5), startArc: arc[0], endArc: arc[1], structureHomeLocation: R.chance(0.15) ? R.pick([1, 2]) : undefined });
            }
            if (R.chance(0.01)) S.push(null);
        }
        Object.assign(ship, {
            fxPos: new Offset(R.int(-3, 3), R.int(-3, 3)), fxHeading: R.pick([0, 60, 120, 180, 240, 300, 30, 90]),
            fxDestroyed: R.chance(0.07), fxAdrift: R.chance(0.05), fxUntargetable: R.chance(0.05), fxRider: R.chance(0.05),
            fxSpecials: R.chance(0.2) ? ['AdvancedSensors'] : [], fxJink: R.pick([0, 0, 0, 1, 2]), fxHalf: R.chance(0.1),
            fxSpeed: R.pick([0, 1, 2, 3, 4, 5, 6, 8, 11, 15, -3]), fxRolled: R.chance(0.2), fxUncontrolled: R.chance(0.2),
            fxJumpForbidden: R.chance(0.05), fxDEW: R.int(0, 4), fxSDEW: R.pick([0, 0, 1]), fxBDEW: R.pick([0, 0, 3]),
            fxAbductable: R.chance(0.5), fxHits: R.pick([[1], [1, 3], [2, 4], [0], [], [1, 2, 3, 4], [31, 41]])
        });
        if (R.chance(0.15)) ship.skinDancing = { [R.pick(ids)]: R.chance(0.8) };
        ships.push(ship);
    }
    // Shared hexes (attached units, same-hex shots) and attachments.
    for (const ship of ships) {
        if (R.chance(0.3)) ship.fxPos = new Offset(R.pick(ships).fxPos);
    }
    for (const ship of ships) {
        const kindAttach = ship.flight ? 0.65 : ship.systems.some((s: Any) => s && s.name === 'GrapplingClaw') ? 0.6 : 0.2;
        if (!R.chance(kindAttach)) continue;
        const host = R.pick(ships);
        if (host === ship || host.flight) continue;
        const loc = R.pick<Any>([1, 2, 3, 4, 0, '2', 31, 'x']);
        ship.attached = { [host.id]: loc };
        if (host.hasAttached) host.hasAttached[ship.id] = loc;
        ship.fxPos = new Offset(host.fxPos);
    }
    for (const ship of ships) if (R.chance(0.08)) ship.attached = {};
    return {
        ships, T,
        game: { turn: T, gamephase: R.pick([1, 2, 3, 5]), waiting: false, thisplayer: R.pick([1, 2]),
            blockedHexes: R.pick<Any>([[], [], [{ q: 0, r: 0 }], [{ q: 1, r: 0 }, { q: -1, r: 1 }, { q: 0, r: 2 }]]) }
    };
}

type Fixture = ReturnType<typeof makeFixture>;

interface Spec { seed: number; nebula: 'absent' | 'off' | 'on'; savedOrders: boolean; ui: 'absent' | 'bare' | 'vortex'; jump: boolean; ballistics: boolean }

const allWeapons = (ship: Any): Any[] => ship.flight
    ? ship.systems.flatMap((f: Any) => (f.systems || []).filter((s: Any) => s && s.firingModes))
    : ship.systems.filter((s: Any) => s && s.firingModes);

function makeCollaborators(fx: Fixture, spec: Spec) {
    const findSys = (ship: Any, id: Any) => { for (const s of (ship && ship.systems) || []) if (s && s.id == id) return s; return null; };
    const gamedata: Any = {
        ...fx.game, ships: fx.ships, selectedSystems: [],
        getShip: logged('gamedata.getShip', (id: Any) => fx.ships.find((s: Any) => s.id == id)),
        isMyShip: logged('gamedata.isMyShip', (ship: Any) => ship.userid == gamedata.thisplayer),
        isMyorMyTeamShip: logged('gamedata.isMyorMyTeamShip', (ship: Any) => ship.team == 1),
        shipStatusChanged: logged('gamedata.shipStatusChanged', () => undefined)
    };
    const shipManager: Any = {
        getShipPosition: logged('sm.getShipPosition', (ship: Any) => ship.fxPos),
        getShipHeadingAngle: logged('sm.getShipHeadingAngle', (ship: Any) => ship.fxHeading),
        isDestroyed: logged('sm.isDestroyed', (ship: Any) => !!ship.fxDestroyed),
        isAdrift: logged('sm.isAdrift', (ship: Any) => !!ship.fxAdrift),
        isTargetable: logged('sm.isTargetable', (ship: Any) => !ship.fxUntargetable),
        isDockingRider: logged('sm.isDockingRider', (ship: Any) => !!ship.fxRider),
        hasSpecialAbility: logged('sm.hasSpecialAbility', (ship: Any, name: string) => ship.fxSpecials.includes(name)),
        systems: {
            getFighterBySystem: logged('sm.systems.getFighterBySystem', (ship: Any, id: Any) => {
                for (const f of ship.systems) for (const s of f.systems || []) if (s.id == id) return f;
                return undefined;
            }),
            isDestroyed: logged('sm.systems.isDestroyed', (_ship: Any, s: Any) => !!s.fxDestroyed),
            getArcs: logged('sm.systems.getArcs', (_ship: Any, w: Any) => ({ start: w.startArc, end: w.endArc })),
            getMultipleArcs: logged('sm.systems.getMultipleArcs', (_ship: Any, w: Any) => (w.fxArcs || []).map((a: Any) => ({ ...a }))),
            getSystem: logged('sm.systems.getSystem', (ship: Any, id: Any) => findSys(ship, id)),
            getStructureSystem: logged('sm.systems.getStructureSystem', (ship: Any, loc: Any) => {
                if (ship.flight) return null;
                if (ship.structures && ship.structures[loc]) return findSys(ship, ship.structures[loc]);
                for (const s of ship.systems) if (s && s.name === 'structure' && s.location == loc) return s;
                return null;
            })
        },
        power: { isOffline: logged('sm.power.isOffline', (_ship: Any, w: Any) => !!w.fxOffline) },
        movement: {
            getJinking: logged('sm.movement.getJinking', (ship: Any) => ship.fxJink),
            isHalfPhased: logged('sm.movement.isHalfPhased', (ship: Any) => ship.fxHalf),
            getSpeed: logged('sm.movement.getSpeed', (ship: Any) => ship.fxSpeed),
            isRolled: logged('sm.movement.isRolled', (ship: Any) => ship.fxRolled),
            isUncontrolled: logged('sm.movement.isUncontrolled', (ship: Any) => ship.fxUncontrolled),
            isJumpFireForbidden: logged('sm.movement.isJumpFireForbidden', (ship: Any) => !!ship.fxJumpForbidden)
        }
    };
    const real = realMathlib as Any;
    const mathlib: Any = {};
    for (const m of ['addToDirection', 'isInArc', 'getArcCentre', 'getAngleDistance', 'getAngleBetween', 'getCompassHeadingOfPoint', 'isLoSBlocked']) {
        mathlib[m] = logged(`mathlib.${m}`, (...a: Any[]) => real[m](...a));
    }
    mathlib.getCompassHeadingOfShip = logged('mathlib.getCompassHeadingOfShip', (o: Any, t: Any) => {
        if (o.fxPos.equals(t.fxPos)) return ((hash(o.id, t.id) % 12) * 30);
        return real.getCompassHeadingOfPoint(o.fxPos, t.fxPos);
    });
    const ew = {
        getDefensiveEW: logged('ew.getDefensiveEW', (t: Any) => t.fxDEW),
        getSupportedDEW: logged('ew.getSupportedDEW', (t: Any) => t.fxSDEW),
        getSupportedBDEW: logged('ew.getSupportedBDEW', (t: Any, bal: boolean) => (bal ? t.fxBDEW / 3 : t.fxBDEW))
    };
    const confirm = { error: logged('confirm.error', () => undefined), warning: logged('confirm.warning', () => undefined) };
    const webglScene = { customEvent: logged('webglScene.customEvent', () => undefined) };
    const globals: Record<string, unknown> = {
        gamedata, shipManager, mathlib, hexagon: { Offset }, ew, confirm, webglScene, Weapon, $, jQuery: $,
        alert: function alert() { /* the page's window.alert: only ever passed as a truthy flag */ }
    };
    if (spec.nebula !== 'absent') {
        globals.nebula = {
            isActive: logged('nebula.isActive', () => spec.nebula === 'on'),
            isEmDisabled: logged('nebula.isEmDisabled', (_s: Any, w: Any, mode: Any) => !!w.fxEm && mode != 2)
        };
    }
    if (spec.savedOrders) globals.savedOrders = { showNotice: logged('savedOrders.showNotice', () => undefined) };
    if (spec.ui === 'bare') globals.UI = {};
    if (spec.ui === 'vortex') globals.UI = { vortexFacing: { closeForWeapon: logged('UI.vortexFacing.closeForWeapon', () => undefined) } };
    if (spec.jump) globals.JumpEngine = { isAbductableTarget: logged('JumpEngine.isAbductableTarget', (s: Any) => !!s.fxAbductable) };
    if (spec.ballistics) globals.ballistics = { updateList: logged('ballistics.updateList', () => undefined) };
    return globals;
}

/** weaponManager's own members outside part A, replaced by logged stubs answering from the fixture. */
function stubOtherParts(P: Any, G: Any) {
    const gd = G.gamedata;
    P.hasFiringOrder = logged('wm.hasFiringOrder', (_ship: Any, sys: Any) => ((sys && sys.fireOrders) || []).some((fo: Any) => fo.turn == gd.turn && !fo.rolled));
    P.removeFiringOrder = logged('wm.removeFiringOrder', (_ship: Any, sys: Any) => { sys.fireOrders = sys.fireOrders.filter((fo: Any) => fo.turn != gd.turn); });
    P.isLoaded = logged('wm.isLoaded', (w: Any) => !w.fxUnloaded);
    P.hasMeteorDefence = logged('wm.hasMeteorDefence', (_s: Any, w: Any) => !!w.fxMeteor);
    P.checkIsInRange = logged('wm.checkIsInRange', (s: Any, t: Any, w: Any) => hash(s.id, t.id, w.id) % 5 !== 0);
    P.getFiringHex = logged('wm.getFiringHex', (s: Any) => s.fxPos);
    P.getShipHittingSide = logged('wm.getShipHittingSide', (_s: Any, t: Any) => (t ? t.fxHits.slice() : []));
    P.getFireControl = logged('wm.getFireControl', (_t: Any, w: Any) => (w ? w.fxFC : 0));
    P.getDeclaredInterception = logged('wm.getDeclaredInterception', (id: Any, w: Any) => (w ? hash(id, w.id) % 4 : 0));
    P.calculateHitChange = logged('wm.calculateHitChange', (s: Any, t: Any, w: Any, calledid: Any, fo: Any) => {
        const h = hash(s && s.id, t && t.id, w && w.id, calledid, fo ? fo.id : 'none');
        const kind = h % 6;
        if (kind === 0) return { hitChance: 0, breakdownReason: 'Out of range', modifiers: [] };
        if (kind === 1) return { hitChance: 45, modifiers: [] };
        const mods: Any[] = [{ key: 'base', label: 'Base', value: 9 + (h % 7) / 10 }, { key: 'range', label: 'Range', value: -((h >> 4) % 9) / 3 }];
        if (kind >= 4) mods.push({ key: 'split', label: 'Split', value: -1, valueHigh: -1, valueLow: -((h >> 8) % 4) - 1 });
        if (kind === 5) mods.push({ key: 'dew', label: 'DEW', value: 0 });
        return { hitChance: (h >> 3) % 120 - 20, modifiers: mods, note: kind === 3 ? 'Will attach to: Aft' : undefined };
    });
}

/** The members of part A (legacy lines 3-1938), in literal order. */
const PART_A = ['getWeaponCurrentLoading', 'onModeClicked', 'onSetModeClicked', 'onSetModeAllClicked', 'cancelFire', 'unSelectWeapon', 'isHomingReattack',
    'checkConflictingFireOrder', 'getFlightExclusivityBlock', 'getBearingSeparation', 'getHeadingSeparation', 'getFireOrderBearing', 'getFireOrderAimLabel',
    'getLinkedFiringBlock', 'getFirstLiveOrderBearing', 'getLinkedGroupDeclaredBearing', 'isFireableMode', 'getMagazineFireableAmmo', 'checkOutOfAmmo',
    'checkOutOfAmmoShip', 'selectWeapon', 'isSelectedWeapon', 'hasShipWeaponsSelected', 'stripPairingSuffix', 'selectAllWeapons', 'buildHitChanceTooltipText',
    'targetingShipTooltip', 'canWeaponCall', 'canCalledshot', 'getTargetableThruster', 'isPosOnWeaponArc', 'isOnWeaponArc',
    'isOnWeaponArcMultiple', 'isTargetInGrapplingClawBlindSpot', 'goalToPercent', 'calculateRangePenalty', 'calculataBallisticHitChange', 'getInterception',
    'calculateBaseHitChange', 'calculateRamChance', 'resolveAttachSection', 'resolveAttachCandidate', 'getPrimaryPodCap', 'getAttachFootprint',
    'isSingleAttachHull', 'getHullPodCap', 'isOppositeSection', 'getSectionLabel', 'getAttachRelativeBearing', 'getAttachLocation', 'getAttachSection',
    'getSectionOccupancy', 'getAttachBlockedReason', 'getBoardingAttachInfo', 'isBoardingFullyBlocked', 'calculateBoardingAction'];

const GLOBAL_KEYS = ['gamedata', 'shipManager', 'mathlib', 'hexagon', 'ew', 'confirm', 'webglScene', 'Weapon', '$', 'jQuery', 'alert', 'nebula', 'savedOrders',
    'UI', 'JumpEngine', 'ballistics', 'weaponManager', '_showHitChanceTooltip', '_hideHitChanceTooltip'];

/** Every weapon's mode and orders, and the selection. */
function stateDigest(fx: Fixture, gd: Any) {
    const out: unknown[] = [];
    for (const ship of fx.ships) for (const w of allWeapons(ship)) out.push([w.id, w.firingMode, w.fireOrders.length]);
    return { weapons: out, selected: gd.selectedSystems.map((s: Any) => (s && s.id !== undefined ? s.id : summarise(s))) };
}

function runSteps(P: Any, fx: Fixture, spec: Spec, env: Env, G: Any) {
    const R = createRandom(spec.seed * 13 + 5);
    const gd = G.gamedata;
    const ships = fx.ships;
    const T = fx.T;
    const step = (name: string, args: unknown[], edge = false) => {
        const out = outcome(() => digest(P[name](...args)));
        env.log.push(['step', name, summarise(args), out, edge]);
        return out;
    };
    const record = () => env.log.push(['state', stateDigest(fx, gd)]);
    const saved = { phase: gd.gamephase, player: gd.thisplayer };
    const restore = () => { gd.gamephase = saved.phase; gd.thisplayer = saved.player; gd.waiting = false; gd.turn = T; };

    // Edge values: missing / empty arguments.
    for (const m of PART_A) {
        for (const args of [[], [null], [null, null], [{}], [{}, {}], [{ systems: [], hasAttached: {} }, { systems: [], id: 1, hasAttached: {} }, { firingModes: {} }]]) step(m, args, true);
    }
    gd.selectedSystems.length = 0;
    $('.targeting').remove();

    const sysOf = (ship: Any) => (ship.flight ? ship.systems : ship.systems.filter((s: Any) => s));
    const anyPos = () => new Offset(R.int(-4, 4), R.int(-4, 4));

    // Per weapon, per target.
    for (const phase of [1, 3]) {
        gd.gamephase = phase;
        for (const ship of ships) {
            for (const w of allWeapons(ship)) {
                step('getWeaponCurrentLoading', [w]);
                for (const mode of [1, 2, 3, 4, '3']) step('isFireableMode', [w, mode]);
                step('getMagazineFireableAmmo', [ship, w]);
                if (ship.flight) step('getMagazineFireableAmmo', [ship.systems.find((f: Any) => f.systems.includes(w)), w]);
                step('checkOutOfAmmo', [ship, w, R.chance(0.5)]);
                step('checkOutOfAmmoShip', [ship, w, R.pick<Any>([true, false, undefined])]);
                step('checkConflictingFireOrder', [ship, w, R.pick<Any>([true, false, undefined])]);
                step('getFlightExclusivityBlock', [ship, w]);
                step('canWeaponCall', [w]);
                step('getFirstLiveOrderBearing', [ship, w]);
                step('getLinkedGroupDeclaredBearing', [ship, w]);
                step('stripPairingSuffix', [w.displayName]);
                step('isSelectedWeapon', [w]);
                for (const fo of w.fireOrders) {
                    step('isHomingReattack', [fo]);
                    step('getFireOrderBearing', [ship, fo]);
                    step('getFireOrderAimLabel', [fo]);
                }
                for (let k = 0; k < 3; k++) step('isPosOnWeaponArc', [ship, anyPos(), w]);
                if (phase !== 1) continue;
                for (const t of ships) {
                    step('isOnWeaponArc', [ship, t, w]);
                    if (w.splitArcs || R.chance(0.2)) step('isOnWeaponArcMultiple', [ship, t, w]);
                    step('getLinkedFiringBlock', [ship, w, t]);
                    if (R.chance(0.4)) step('getLinkedFiringBlock', [ship, w, R.chance(0.5) ? null : t, anyPos()]);
                    step('calculateRangePenalty', [R.int(0, 12), w, R.chance(0.8) ? t : undefined, R.pick<Any>([undefined, null, 5]), R.chance(0.3) ? w.fireOrders[0] : undefined]);
                    step('calculateBaseHitChange', [t, R.int(5, 15), R.chance(0.9) ? ship : undefined, R.chance(0.95) ? w : undefined]);
                    if (w.isRammingAttack || R.chance(0.25)) step('calculateRamChance', [ship, t, w, R.pick<Any>([undefined, null, 0, 5])]);
                    if (w.isBoardingAction || R.chance(0.25)) step('calculateBoardingAction', [ship, t, w]);
                    const tSys = sysOf(t);
                    if (tSys.length) {
                        const target = R.pick<Any>(tSys);
                        const sys = target.systems ? (R.chance(0.5) ? target : R.pick<Any>(target.systems.length ? target.systems : [target])) : target;
                        step('canCalledshot', [t, sys, R.chance(0.97) ? ship : null]);
                    }
                }
            }
        }
    }
    restore();

    // Per pair: bearings, thrusters, claws, attachments.
    for (const ship of ships) {
        for (const t of ships) {
            step('getBearingSeparation', [ship, t, R.pick(ships)]);
            step('getTargetableThruster', [ship, t]);
            step('isTargetInGrapplingClawBlindSpot', [ship, t]);
            step('getAttachRelativeBearing', [t, ship]);
            step('getAttachLocation', [ship, t]);
            step('getAttachSection', [ship, t]);
            step('getBoardingAttachInfo', [ship, t]);
            step('isBoardingFullyBlocked', [ship, t]);
            step('getSectionOccupancy', [t, R.pick<Any>([ship.id, undefined, String(ship.id)])]);
            if (t.hasAttached) {
                const occ = P.getSectionOccupancy(t, ship.id);
                for (const section of [0, 1, 2, 3, 4, 31]) step('getAttachBlockedReason', [t, ship, section, occ]);
                // Crowded hulls: claws and pods already there.
                const crowd = { sections: { 1: { pods: R.int(0, 2), claws: R.int(0, 1), units: 1 }, 0: { pods: R.int(0, 3), claws: 0, units: 1 } },
                    podTotal: R.int(0, 9), clawTotal: R.int(0, 2), unitTotal: R.int(0, 2), clawSections: [R.pick([1, 2, 3, 4, 0])] };
                for (const section of [0, 1, 2, 3, 4]) step('getAttachBlockedReason', [t, ship, section, crowd]);
            }
        }
        for (const loc of [0, 1, 2, 3, 4, '2', 'x', 31, 42, null, 7]) {
            step('resolveAttachSection', [ship, loc]);
            step('resolveAttachCandidate', [ship, loc]);
            step('getSectionLabel', [loc]);
        }
        for (const m of ['getPrimaryPodCap', 'getAttachFootprint', 'isSingleAttachHull', 'getHullPodCap']) step(m, [ship]);
    }
    for (const a of [0, 1, 2, 3, 4, '1', null, 5, '4']) for (const b of [0, 1, 2, 3, 4, '2', null]) step('isOppositeSection', [a, b]);
    for (let k = 0; k < 60; k++) step('getHeadingSeparation', [R.angle(), R.angle()]);
    for (let k = 0; k < 60; k++) step('goalToPercent', [R.pick([R.int(-40, 40) / 10, R.int(-40, 40) / 20, 0.1, -0.1, 0.3, -0.3, 1 / 3 + 1 / 6, -2.5 / 5])]);
    for (let k = 0; k < 40; k++) {
        const kind = R.int(0, 5);
        const result: Any = kind === 0 ? R.pick<Any>([null, undefined, {}]) : kind === 1 ? { hitChance: 0, breakdownReason: 'Ramming: no', modifiers: [] } : {
            hitChance: R.int(-20, 100),
            modifiers: Array.from({ length: R.int(0, 4) }, () => {
                const m: Any = { key: R.pick(['base', 'range', 'dew', 'split']), label: R.pick(['Base', 'Range', 'DEW']), value: R.pick([0, 0.33, -0.1, 0.01, 2.5, -1.25, 12, 0.03]) };
                if (R.chance(0.3)) { m.valueHigh = R.pick([-1, 0.5, -2]); m.valueLow = R.pick([-1, -3, '1']); }
                return m;
            })
        };
        if (kind > 2 && R.chance(0.5)) result.note = 'Will attach to: Port';
        step('buildHitChanceTooltipText', [result]);
    }
    for (const ship of ships) {
        for (const w of allWeapons(ship)) {
            const t = R.pick(ships);
            const ball: Any = { shooterid: R.chance(0.95) ? ship.id : 99, weaponid: w.id, targetid: t.id, fireOrderId: R.int(1, 9), weapon: w };
            if (R.chance(0.4)) ball.fireOrder = w.fireOrders[0] || { id: 5 };
            if (!ship.flight) step('calculataBallisticHitChange', [ball, R.pick<Any>([undefined, 3])]);
            step('getInterception', [R.chance(0.9) ? ball : null]);
        }
    }

    // Selection and firing-mode clicks, in random order, the selection and weapons recorded after each.
    const pickWeapon = (ship: Any) => { const ws = allWeapons(ship); return ws.length && R.chance(0.97) ? R.pick<Any>(ws) : R.pick<Any>([null, undefined, allWeapons(R.pick(ships))[0]]); };
    const tooltip = (selectedShip: Any, t: Any, calledid: Any) => {
        const box = $('<div class="ttbox"><div class="targeting"><span>old</span></div></div>').appendTo(document.body);
        const out = outcome(() => digest(P.targetingShipTooltip(selectedShip, t, box[0], calledid)));
        const f = box.find('.targeting');
        const events = f.length && ($ as Any)._data(f[0], 'events');
        const bound = events ? Object.keys(events).map((k) => [k, events[k].map((h: Any) => [h.handler.name, h.selector, h.namespace])]) : null;
        let hover: unknown = null;
        const tipped = box.find('.hit-chance-tooltip').first();
        if (tipped.length) {
            tipped.trigger('touchstart');
            const tip = $('#custom-hit-chance-tooltip');
            hover = tip.length ? tip[0].outerHTML : 'none';
            tip.remove();
        }
        env.log.push(['step', 'targetingShipTooltip', summarise([selectedShip, t, calledid]), out, false]);
        env.log.push(['dom', box[0].outerHTML, bound, hover]);
        box.remove();
    };
    const OPS = ['onModeClicked', 'onSetModeClicked', 'onSetModeAllClicked', 'cancelFire', 'unSelectWeapon', 'selectWeapon', 'selectWeapon', 'selectWeapon',
        'selectAllWeapons', 'selectAllWeapons', 'selectAllWeapons', 'targetingShipTooltip', 'hasShipWeaponsSelected'];
    for (let k = 0; k < 260; k++) {
        const ship = R.pick(ships);
        gd.gamephase = R.pick([1, 1, 3, 3, 3, 5, 2]);
        gd.thisplayer = R.chance(0.8) ? ship.userid : R.pick([1, 2]);
        gd.waiting = R.chance(0.05);
        gd.turn = R.chance(0.95) ? T : T + 1;
        const op = R.pick(OPS);
        const w = pickWeapon(ship);
        if (op === 'onSetModeClicked' || op === 'onSetModeAllClicked') step(op, [ship, w, R.pick<Any>([1, 2, 3, '2', 4])]);
        else if (op === 'selectAllWeapons') step(op, [ship, w || allWeapons(ship)[0] || {}, R.pick<Any>([undefined, true, true, 'forceSelect', 'forceDeselect', false])]);
        else if (op === 'targetingShipTooltip') tooltip(ship, R.pick(ships), R.pick<Any>([undefined, null, 4]));
        else if (op === 'hasShipWeaponsSelected') step(op, []);
        else step(op, [ship, w]);
        record();
        if (R.chance(0.2)) { for (const x of gd.selectedSystems.slice(0, 3)) step('isSelectedWeapon', [x]); step('hasShipWeaponsSelected', []); }
    }
    restore();

    // Tooltips over chosen selections: every target, phase 3 (skin dancing) and Initial Orders, with called shots.
    for (const selectedShip of ships) {
        const ws = allWeapons(selectedShip);
        if (!ws.length) continue;
        for (let round = 0; round < 2; round++) {
            gd.selectedSystems.length = 0;
            for (const w of ws) if (R.chance(0.6)) gd.selectedSystems.push(w);
            if (R.chance(0.3) && ws.length) for (let d = R.int(1, 3); d > 0; d--) gd.selectedSystems.push(ws[0]); // duplicates group into one row
            gd.gamephase = round === 0 ? 3 : R.pick([1, 3]);
            for (const t of ships) tooltip(selectedShip, t, R.pick<Any>([undefined, undefined, null, 4]));
            step('hasShipWeaponsSelected', []);
        }
    }
    gd.selectedSystems.length = 0;
    restore();
}

interface Result { log: unknown[]; state: unknown; shape: unknown }


function runTs(spec: Spec): Result {
    const env: Env = { log: [] };
    active = env;
    const fx = makeFixture(spec.seed);
    const globals = makeCollaborators(fx, spec);
    const w = window as Any;
    const saved = new Map<string, PropertyDescriptor | undefined>();
    for (const k of GLOBAL_KEYS) saved.set(k, Object.getOwnPropertyDescriptor(w, k));
    try {
        for (const k of GLOBAL_KEYS) {
            if (k in globals) Object.defineProperty(w, k, { value: globals[k], configurable: true, writable: true, enumerable: true });
            else delete w[k];
        }
        loadPortedFiles(['client/weaponManager.js'], window);
        const P = w.weaponManager;
        const shape = { keys: forInKeys(P), plain: toPlain(P), helpers: [typeof w._showHitChanceTooltip, typeof w._hideHitChanceTooltip] };
        stubOtherParts(P, w);
        runSteps(P, fx, spec, env, w);
        return { log: env.log, state: toPlain(fx.ships), shape };
    } finally {
        for (const k of GLOBAL_KEYS) {
            const d = saved.get(k);
            if (d) Object.defineProperty(w, k, d); else delete w[k];
        }
    }
}

const NEBULA: Spec['nebula'][] = ['on', 'absent', 'off', 'on', 'off'];
const UIS: Spec['ui'][] = ['vortex', 'absent', 'bare', 'vortex'];
const SPECS: Spec[] = Array.from({ length: Number(process.env.WMA_N || 30) }, (_, i) => ({
    seed: 9101 + i * 37, nebula: NEBULA[i % 5]!, savedOrders: i % 3 !== 1, ui: UIS[i % 4]!, jump: i % 2 === 0, ballistics: i % 6 === 5
}));

const allSteps: Any[] = [];
const allLog: Any[] = [];

describe('client/weaponManager.js part A (selection, arcs, hit-chance helpers, boarding)', () => {
    it('publishes the same members, in the same order, with the same names', async () => {
        const ts = runTs(SPECS[0]!);
        await expectRecorded(ts.shape, 'weaponManager.select.shape');
        expect((ts.shape as Any).keys.length).toBeGreaterThan(170);
    });

    it('every seed: results, call logs, DOM, selection and final fixture state', async () => {
        // A seed's result is too big to write out: each seed is recorded as its log length and a digest.
        const lines: unknown[] = [];
        let first: Any = null;
        for (const spec of SPECS) {
            const ts = runTs(spec);
            if (spec === SPECS[0]) first = ts;
            for (const e of ts.log as Any[]) { allLog.push(e); if (e[0] === 'step') allSteps.push(e); }
            lines.push({ seed: spec.seed, log: ts.log.length, sha256: sha256Of({ log: ts.log, state: ts.state }) });
        }
        await expectRecorded(lines, 'weaponManager.select.seeds');
        // Seed 1 written out (its log as far as ~100 KB, the rest as a digest), so a change shows as a readable diff.
        await expectRecordedForAll('weaponManager.select.firstSeed', first.log, (e) => e, 750);
        await expectRecorded({ state: first.state }, 'weaponManager.select.firstSeedState');
    }, 600000);

    it('guards: every part-A method is called often, reaches several answers, and mostly does not throw', () => {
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
        if (process.env.WMA_STATS) {
            console.info(`steps ${steps.length}, log ${allLog.length}`);
            console.info([...stats].map(([m, s]) => `${m} n=${s.n} t=${s.t} f=${s.f} threw=${s.threw} vals=${s.values.size}`).join('\n'));
            const msgs = new Map<string, number>();
            for (const e of steps) if ('threw' in e[3]) { const k = `${e[1]}: ${e[3].threw}`; msgs.set(k, (msgs.get(k) ?? 0) + 1); }
            console.info([...msgs].sort((x, y) => y[1] - x[1]).slice(0, 40).map(([k, n]) => `THROW ${n} ${k}`).join('\n'));
        }
        expect.soft(steps.length).toBeGreaterThan(100000);
        const MIN: Record<string, number> = { cancelFire: 60, unSelectWeapon: 60, onModeClicked: 60, onSetModeClicked: 60, onSetModeAllClicked: 60, hasShipWeaponsSelected: 300, getPrimaryPodCap: 200, getAttachFootprint: 200, isSingleAttachHull: 200, getHullPodCap: 200,
            calculataBallisticHitChange: 300, isOppositeSection: 300, getHeadingSeparation: 300, goalToPercent: 300, buildHitChanceTooltipText: 300 };

        for (const m of PART_A) expect.soft(stats.get(m)?.n ?? 0, m).toBeGreaterThanOrEqual(MIN[m] ?? 400);
        const BOOLEAN = ['isHomingReattack', 'checkConflictingFireOrder', 'isFireableMode', 'checkOutOfAmmo', 'checkOutOfAmmoShip', 'isSelectedWeapon', 'hasShipWeaponsSelected',
            'canWeaponCall', 'canCalledshot', 'isPosOnWeaponArc', 'isOnWeaponArc', 'isOnWeaponArcMultiple', 'isTargetInGrapplingClawBlindSpot', 'isSingleAttachHull',
            'isOppositeSection', 'isBoardingFullyBlocked'];
        for (const m of BOOLEAN) {
            expect.soft(stats.get(m)!.t, `${m} true`).toBeGreaterThanOrEqual(20);
            expect.soft(stats.get(m)!.f, `${m} false`).toBeGreaterThanOrEqual(20);
        }
        const VOID = ['onModeClicked', 'onSetModeClicked', 'onSetModeAllClicked', 'cancelFire', 'unSelectWeapon', 'selectWeapon', 'selectAllWeapons', 'targetingShipTooltip'];
        for (const m of PART_A.filter((x) => !BOOLEAN.includes(x) && !VOID.includes(x))) {
            expect.soft(stats.get(m)!.values.size, `${m} distinct answers`).toBeGreaterThanOrEqual(3);
        }
        const THROWY: Record<string, number> = { cancelFire: 1.01, checkOutOfAmmo: 0.2, selectWeapon: 0.2, calculateBoardingAction: 0.2, calculataBallisticHitChange: 0.2 };
        for (const m of PART_A) {
            const st = stats.get(m)!;
            expect.soft(st.threw / st.n, `${m} throw rate`).toBeLessThan(THROWY[m] ?? 0.1);
        }
        const logText = allLog.map((e) => JSON.stringify(e));
        const count = (text: string) => logText.filter((t) => t.includes(text)).length;
        for (const msg of ['must fire at the same target as its paired weapon', 'must be within', "target hex must be within", 'cannot fire its', 'out of ammunition',
            'missile rack is out of ammo', 'together!', 'Not In Arc', 'Not In Range', 'Cannot Target', 'Line of Sight Blocked', 'is Skin Dancing', 'Hex Targeted', 'Linked Firing',
            'Cannot Called Shot', 'hit-chance-tooltip', 'tt-ballistic', 'data-count', 'tt-abduction', 'BOARDING ', 'BOARDING: attaching to', 'BOARDING: section rolled',
            'BOARDING: no free section', 'hctt-row', 'firingMode\\">Heavy', 'Electromagnetic weapons', 'Grappling Claw already holds', 'single attached craft',
            'Only one vessel may grapple', 'two vessels only', 'opposite ends', 'through a destroyed structure', 'No room for more Breaching Pods', 'cannot support any more',
            'Boarding: already attached', 'Boarding: cannot jink', 'insufficient thrust', 'target won initiative', 'Will attach to:', 'Attach section rolled',
            'Ramming: cannot called shot', 'ship cannot ram a fighter', 'half-phase mismatch', 'Fighter vs Ship', 'Sub-Capital Target', 'Target Capital', 'Speed Difference']) {
            expect.soft(count(msg), msg).toBeGreaterThanOrEqual(3);
        }
        for (const ev of ['webglScene.customEvent', 'w.changeFiringMode', 'w.setFiringMode', 'w.isPosOnSpecialArc', 'w.calculateSpecialRangePenalty', 'w.canSelectForAbduction',
            'w.isSpentLocked', 'confirm.error', 'nebula.isEmDisabled', 'savedOrders.showNotice', 'UI.vortexFacing.closeForWeapon', 'JumpEngine.isAbductableTarget',
            'gamedata.shipStatusChanged', // (no ballistics.updateList: ts-client-fixes dropped cancelFire's call to that gone global)
            'mathlib.isLoSBlocked', 'mathlib.getAngleBetween', 'mathlib.getArcCentre', 'sm.systems.getMultipleArcs',
            'sm.systems.getStructureSystem', 'sm.movement.isRolled', 'sm.movement.isUncontrolled', 'sm.movement.isJumpFireForbidden', 'sm.isDockingRider', 'ew.getSupportedBDEW',
            'wm.removeFiringOrder', 'wm.calculateHitChange', 'wm.getShipHittingSide', 'wm.getDeclaredInterception']) {
            expect.soft(allLog.filter((e) => e[0] === ev).length, ev).toBeGreaterThanOrEqual(20);
        }
        // The mutating steps changed something: selections grew and shrank, modes moved.
        const states = allLog.filter((e) => e[0] === 'state').map((e) => JSON.stringify(e[1]));
        let changes = 0;
        for (let i = 1; i < states.length; i++) if (states[i] !== states[i - 1]) changes++;
        expect.soft(changes, 'state changes').toBeGreaterThanOrEqual(500);
        const okOf = (m: string) => steps.filter((e) => e[1] === m && 'ok' in e[3]).map((e) => e[3].ok);
        expect.soft(okOf('getAttachLocation').filter((v) => v === null).length, 'attach ties').toBeGreaterThanOrEqual(20);
        expect.soft(okOf('getBoardingAttachInfo').filter((v) => v.certain === false && v.reason !== null).length, 'tie, all blocked').toBeGreaterThanOrEqual(5);
        expect.soft(okOf('calculateBoardingAction').filter((v) => v.hitChance > 0 && v.hitChance < 100).length, 'rolled boarding').toBeGreaterThanOrEqual(20);
        expect.soft(okOf('calculateRamChance').filter((v) => v.modifiers.length > 3).length, 'ram breakdowns').toBeGreaterThanOrEqual(20);
        for (const v of [1, 2, 3, 4]) expect.soft(okOf('getTargetableThruster').filter((x) => x === v).length, `thruster ${v}`).toBeGreaterThanOrEqual(20);
        const selects = steps.filter((e) => e[1] === 'selectWeapon');
        expect.soft(selects.length).toBeGreaterThan(100);
    });
});
