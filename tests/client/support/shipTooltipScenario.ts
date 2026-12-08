/**
 * Shared scenario for the ship card comparison tests (shipTooltip.compare.test.ts, shipTooltipMenu.compare.test.ts):
 * client/UI/ShipTooltip.js, shipTooltipMenu.js, shipTooltipInitialOrdersMenu.js, shipTooltipFireMenu.js and
 * shipTooltipMovementMenu.js against their TS ports (the two phase menus since batch 43; before, the TS world ran
 * their legacy files on top of the TS base menu).
 *
 * The legacy world runs all five files in page order in a vm sandbox. The TS world loads the five ported files
 * with loadPortedFiles (into the test's own global, as the page does).
 *
 * Collaborators are recorders built per world from the same seeded fixture (support/recorder), answering from the
 * ships' own fields: gamedata, shipManager (systems, criticals, movement and the rest), ew (a small per-world EW
 * ledger, so the menus' max-click loops end), weaponManager (getShipHittingSide, calculateBaseHitChange, fire
 * orders, and targetingShipTooltip, which writes seeded TARGETING rows into the card), mathlib, coordinateConverter,
 * webglScene, HangarShared, officers, confirm; optional per spec: AssetManager, gameOptions, EW_LABEL_COLORS,
 * JumpEngine, CnC, fighterMissions. hexagon.Offset and Weapon are one real class each, shared by both worlds, so
 * `instanceof` works. jsdom has no layout: a stub sizes the card from its content (folded sections and a folded
 * ORDERS panel take no room), places rectangles from the inline left/top, and gives Range a text rectangle so the
 * EW indent is measured.
 */
import { vi } from 'vitest';
import { loadPortedFiles } from '../../../source/public/client-ts/publish';
import { createLegacyWorld, loadJQuery } from './legacyWorld';
import { createRecorder, summarise } from './recorder';
import { createRandom } from './random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Any = any;
export type Rand = ReturnType<typeof createRandom>;

loadJQuery();
export const jq: Any = (window as Any).jQuery;
jq.fx.off = true;

const PAGE_ORDER = ['client/UI/ShipTooltip.js', 'client/UI/shipTooltipMenu.js', 'client/UI/shipTooltipInitialOrdersMenu.js', 'client/UI/shipTooltipFireMenu.js', 'client/UI/shipTooltipMovementMenu.js'];
export const TS_FILES = PAGE_ORDER;

export interface Env { log: unknown[]; stats: Record<string, number> }
let active: Env = { log: [], stats: {} };
export const bump = (k: string, n = 1) => { active.stats[k] = (active.stats[k] ?? 0) + n; };
export const logFn = (name: string, impl: (...a: Any[]) => unknown = () => undefined) =>
    ({ [name]: function (this: Any, ...args: Any[]) { active.log.push([name, summarise(args.map(eventTag))]); return impl.apply(this, args); } })[name]!;
/** A jQuery event carries jQuery's global guid counter; log it by its type and target instead. */
const eventTag = (a: Any) => (a && typeof a === 'object' && typeof a.isDefaultPrevented === 'function'
    ? `event:${a.type}:${a.currentTarget ? a.currentTarget.className : ''}` : a);

/** One hexagon.Offset class for both worlds. */
export class Offset {
    q: number; r: number;
    constructor(q: Any, r?: Any) {
        if (q && typeof q === 'object') { this.q = q.q; this.r = q.r; } else { this.q = q; this.r = r; }
    }
}
/** One Weapon class for both worlds (the menus test `instanceof Weapon`). */
export class Weapon {
    constructor(o: Record<string, unknown>) { Object.assign(this, o); }
}

// ---- Layout stub ----
export const layout = { cardW: 260, sideW: 96 };
function visibleCount(root: Element): number {
    const hidden = root.querySelectorAll('.fv-shipcard__sec--folded > :not(.fv-shipcard__mh), .fv-shipcard__sec--folded > :not(.fv-shipcard__mh) *').length;
    const side = root.classList.contains('fv-shipcard--side-folded') ? root.querySelectorAll('.fv-shipcard__side .buttons *').length : 0;
    return root.querySelectorAll('*').length - hidden - side;
}
function boxOf(el: HTMLElement): { w: number; h: number } {
    if (el.dataset && el.dataset.w !== undefined) return { w: Number(el.dataset.w), h: Number(el.dataset.h) };
    if (!el.isConnected) return { w: 0, h: 0 };
    const cl = el.classList;
    if (cl.contains('fv-shipcard')) {
        if (el.style.display === 'none') return { w: 0, h: 0 };
        const side = cl.contains('fv-shipcard--has-side') ? (cl.contains('fv-shipcard--side-folded') ? 22 : layout.sideW) : 0;
        return { w: layout.cardW + side, h: 30 + 6 * visibleCount(el) };
    }
    if (cl.contains('fv-shipcard__card')) return { w: layout.cardW, h: el.parentElement ? boxOf(el.parentElement).h : 0 };
    if (cl.contains('fv-shipcard__ewr')) return el.closest('.fv-shipcard__sec--folded') ? { w: 0, h: 0 } : { w: layout.cardW - 20, h: 20 };
    return { w: 0, h: 0 };
}
function rectOf(el: HTMLElement): Any {
    const { w, h } = boxOf(el);
    let left = parseFloat(el.style.left);
    let top = parseFloat(el.style.top);
    if (isNaN(left) || isNaN(top)) {
        const root = el.closest('.fv-shipcard') as HTMLElement | null;
        const r = root && root !== el ? rectOf(root) : { left: 0, top: 0 };
        // A From-section row starts further right than the label above it: the indent clamps to 0.
        const extra = el.closest('.fv-shipcard__relew') ? 60 : 10;
        if (isNaN(left)) left = root && root !== el ? r.left + extra : 0;
        if (isNaN(top)) top = root && root !== el ? r.top + 40 : 0;
    }
    return { left, top, width: w, height: h, right: left + w, bottom: top + h, x: left, y: top };
}
const saved: [object, string, PropertyDescriptor | undefined][] = [];
export function installLayout(): void {
    const proto = HTMLElement.prototype as Any;
    for (const k of ['offsetWidth', 'offsetHeight', 'getBoundingClientRect']) saved.push([proto, k, Object.getOwnPropertyDescriptor(proto, k)]);
    saved.push([Range.prototype, 'getBoundingClientRect', Object.getOwnPropertyDescriptor(Range.prototype, 'getBoundingClientRect')]);
    Object.defineProperty(proto, 'offsetWidth', { configurable: true, get(this: HTMLElement) { return boxOf(this).w; } });
    Object.defineProperty(proto, 'offsetHeight', { configurable: true, get(this: HTMLElement) { return boxOf(this).h; } });
    Object.defineProperty(proto, 'getBoundingClientRect', { configurable: true, writable: true, value: function (this: HTMLElement) { return rectOf(this); } });
    Object.defineProperty(Range.prototype, 'getBoundingClientRect', {
        configurable: true, writable: true,
        value: function (this: Range) {
            const node = this.startContainer as Any;
            const text = String(node.textContent || '');
            const el = node.nodeType === 1 ? node : node.parentElement;
            const r = el ? rectOf(el) : { left: 0, top: 0 };
            return { left: r.left + 3 + text.length * 2.5, top: r.top, width: text.length * 6, height: 12 };
        }
    });
}
export function uninstallLayout(): void {
    for (const [obj, k, d] of saved.splice(0)) {
        if (d) Object.defineProperty(obj, k, d); else delete (obj as Any)[k];
    }
}

// ---- The fixture ----
const CRITS = ['CommunicationsDisrupted', 'CommunicationsDisruptedOneTurn', 'ReducedIniativeOneTurn', 'swtargetheld', 'tmpinidown', 'ShadowPilotPain', 'HangarOperations',
    'LCVLaunchedThisTurn', 'EdfIniDrain', 'EMStormInitiative', 'LaunchedThisTurn', 'Uncontrolled', 'EdfFighterGrounded', 'EdfThrustDrain', 'OutputHalved', 'OutputReducedTwo',
    'ForcedOfflineOneTurn', 'ForcedOfflineForTurns', 'EdfEwDrain', 'EMStormSensors', 'ProfileIncreased', 'RestrictedEW', 'tmpsensordown', 'SensorLoss', 'ArmorReduced', 'OutputHalvedXOutput'];
const EW_TYPES = ['OEW', 'DIST', 'JAM', 'SOEW', 'SDEW', 'CCEW', 'BDEW', 'Detect Stealth', 'Detect Mines', 'DEW'];

export function makeFixture(seed: number) {
    const R = createRandom(seed);
    const turn = 4;
    const ships: Any[] = [];
    let nextId = 200;
    const names = ['Avenger', 'Hyperion Heavy Cruiser', 'Omega', 'Sentri', 'Thunderbolt', 'Mine', 'Asteroid', 'Nial', "Ka'Tal"];
    const crits = (list = CRITS): Any[] => Array.from({ length: R.pick([0, 0, 0, 1, 2, 3]) }, () => ({ phpclass: R.pick(list), turn: R.pick<Any>([turn - 1, turn - 1, turn, turn - 2, String(turn - 1)]) }));
    const FLIGHT_CRITS = ['tmpsensordown', 'tmpinidown', 'Uncontrolled', 'EdfFighterGrounded', 'LaunchedThisTurn', 'EdfThrustDrain', 'ReducedIniative', 'ArmorReduced'];
    const stealthSys = (s: Any, name: string): Any => ({
        name, detected: R.pick<Any>([[], [2, 3], true, false, undefined, ['2', 'x', 0, 3, 3]]), detectedNew: R.pick<Any>([[], [3, 2, '4'], true, undefined, null]),
        isMineRevealed: logFn('isMineRevealed', () => !!s.revealed)
    });
    const make = (kind: string): Any => {
        const id = nextId++;
        const s: Any = {
            id: R.chance(0.1) ? String(id) : id, name: `${R.pick(names)} ${R.int(1, 3)}`, kind,
            shipClass: R.pick<Any>(['Heavy Cruiser', 'Hyperion', 'G\'Quan', '', undefined]),
            imagePath: R.pick<Any>(['img/ships/a.png', '', undefined]),
            flight: kind === 'flight', mine: kind === 'mine', base: kind === 'base', osat: kind === 'osat',
            shipSizeClass: kind === 'flight' ? -1 : kind === 'mine' ? 0 : kind === 'terrain' ? 5 : kind === 'base' ? 4 : 3,
            userid: kind === 'terrain' ? -5 : R.pick([1, 1, 2, 3]), team: R.pick([1, 1, 2, 3]),
            iniative: R.pick([10, 20, 20, 35, -15]), iniativebonus: R.pick<Any>([0, 5, -10, '10']), iniativeadded: R.pick<Any>([0, -5, 10, '3']),
            forwardDefense: R.pick([10, 12, 13]), sideDefense: R.pick([12, 14, 15]), signature: R.pick([1, 3]),
            pivotcost: R.pick([1, 2, undefined]), rollcost: R.pick([1, 3, null]), accelcost: R.pick([1, 2, 4]),
            agile: R.chance(0.3), ignoreManoeuvreMods: R.chance(0.2), submarine: R.chance(0.15), remoteControl: kind === 'flight' && R.chance(0.4),
            movement: kind === 'base' ? [null, { value: R.pick([-1, 1, 0]) }] : [],
            trueStealth: R.chance(0.4), faction: R.pick(['Torvalus Speculators', 'Narn Regime', 'Centauri']), stealthKind: R.pick([null, 'Cloaking', 'Stealth']),
            skinDancing: R.pick<Any>([undefined, { a: true }, { a: 'Aborted' }, { a: 'Failed' }, {}]),
            detached: R.chance(0.2), hasNavigator: R.pick<Any>([true, false, 'true']), revealed: R.chance(0.4),
            elint: R.chance(0.45), abilities: R.pick([[], ['ConstrainedEW'], ['AdvancedSensors'], ['alliedEW']]), late: R.chance(0.4),
            hitMod: R.pick([0, 0, 0.25, -1.5, 1 / 3]), heading: R.int(0, 5), sides: R.pick<Any>([[1], [3], [1, 3], [31, 41], [2, 4], [0], [9], [], null, 'throw', [1, 1], [1, 3, 1]]), // repeats: an MCV/HCV lists a section once per arc (master sync 2026-11-30)
            active: R.int(0, 6), armour: R.pick<Any>(['3 / 2 / 2', '4', '', null, 'throw']), throwy: R.chance(0.12),
            forecast: R.pick<Any>([null, null, true, false]), detected: R.chance(0.4), jumping: R.chance(0.15), deployTurn: R.pick([1, turn]), placedTurn: R.pick([1, turn]),
            hangarMan: R.pick<Any>([null, null, { text: 'Docking', riding: true }, { text: 'Launching', riding: false }]), rider: R.chance(0.3),
            arrivalIni: R.pick([0, 0, -10, 5]), order: R.pick([0, 1, 3]), canJump: R.chance(0.5), jumpOk: R.chance(0.6), gate: kind === 'terrain' && R.chance(0.5),
            untargetable: R.chance(0.1), allyTarget: R.chance(0.3), ewSuspended: R.chance(0.1), ewPool: R.pick([2, 10, 20]) /* was [0, 2, 5]: the − / + now fade with nothing to move (2026-12-08), so an empty pool left most + unclicked; 2 is under a Disruption's cost of 3 */, dew: R.pick([0, 2, 3.5, 7]),
            mission: R.pick<Any>([null, { text: 'Patrol', color: '#abc' }]), cncLine: R.pick(['', '', 'Command node +10']),
            mv: {
                jink: R.pick([0, 0, 1, 2]), pivot: R.pick(['no', 'no', 'left']), hasRolled: R.chance(0.3), rolling: R.chance(0.3), rolled: R.chance(0.3), half: R.chance(0.2),
                ext: R.pick<Any>([null, null, { text: 'Extended turn 1/2', cancelled: false }, { text: 'x', cancelled: true }]), delay: R.pick([0, 0, 1, 2]),
                speed: R.pick([0, 3, 5, 7]), turnCost: R.pick([0.33, 0.5, 1, null]), back: R.chance(0.3), lcv: R.pick([0, 0, 1]), crew: R.pick([0, -1, 1]), qm: R.pick([0, 1]),
                delayCost: R.pick([0.5, 1, 0.33]), thrustLeft: R.pick([-2, 0, 3, 8]), thrustFull: R.pick([4, 8, 12]), combatPivot: R.pick([1, 2]), cpPenalty: R.pick([0, 0, 3]),
                turned: R.chance(0.3), pivotedForShooting: R.chance(0.3)
            },
            fires: [] as Any[], EW: [] as Any[], ewv: {} as Record<string, number>
        };
        if (kind === 'flight') {
            const n = R.int(1, 6);
            s.systems = Array.from({ length: n }, (_, k) => (R.chance(0.2) ? null : { id: k + 1, name: 'fighter', fighter: true, criticals: crits(FLIGHT_CRITS) }));
        } else if (kind !== 'mine' && kind !== 'terrain') {
            s.systems = [
                { id: 1, name: 'cnC', criticals: crits() }, { id: 2, name: 'engine', criticals: crits() }, { id: 3, name: 'thruster', outputType: 'thrust', criticals: crits() },
                { id: 4, name: 'scanner', outputType: 'EW', criticals: crits() }, null
            ];
            if (R.chance(0.3)) s.systems.push({ id: 6, name: 'BSGHybrid', criticals: crits() });
            if (R.chance(0.3)) s.systems.push({ id: 7, name: Number(s.id) % 2 === 1 ? 'catapult' : 'hangar', hangarUsage: [{ flightSize: 2 }], output: 2, launchedThisTurn: Number(s.id) % 3, criticals: [] }); // batch 43: used at, below and above output
        } else {
            s.systems = R.chance(0.5) ? [] : undefined;
        }
        s.stealthSys = { mineStealth: R.chance(0.7) ? stealthSys(s, 'mineStealth') : null, ShadingField: stealthSys(s, 'ShadingField'), CloakingDevice: stealthSys(s, 'CloakingDevice'), stealth: stealthSys(s, 'stealth') };
        return s;
    };
    const kinds = ['ship', 'ship', 'ship', 'base', 'flight', 'flight', 'mine', 'terrain', 'osat'];
    const n = R.int(12, 16);
    for (let i = 0; i < n; i++) ships.push(make(i < kinds.length ? kinds[i]! : R.pick(kinds)));
    // One flight whose sample craft carries the flight-wide crits in force this turn (OB / Ini down, Uncontrolled, EDF).
    const sample = ships.find((s) => s.kind === 'flight');
    if (sample) {
        sample.systems[0] = { id: 1, name: 'fighter', fighter: true, criticals: FLIGHT_CRITS.filter(() => R.chance(0.6)).map((phpclass) => ({ phpclass, turn: turn - 1 })) };
        sample.remoteControl = R.chance(0.7);
    }
    // One own stealth ship that several teams have detected (the "(Teams: …)" list of a 3+-team game).
    const stealthy = ships[0];
    Object.assign(stealthy, { trueStealth: true, team: 1, forecast: null, stealthKind: 'Stealth', faction: 'Narn Regime' });
    stealthy.stealthSys.stealth.detectedNew = R.pick([[3, 2, '4', 2, 0], [2]]);
    for (const s of ships) {
        const other = () => R.pick(ships);
        s.attached = R.pick<Any>([undefined, {}, { [other().id]: R.pick([1, 2, 3, 31, 42, 4, 7]) }, { 999: 1 }]);
        s.hasAttached = R.pick<Any>([undefined, {}, { [other().id]: 1 }, { [other().id]: 1, [other().id]: 2 }]);
        for (let f = R.pick([0, 0, 1, 2, 4]); f > 0; f--) {
            s.fires.push({ turn: R.pick<Any>([turn, turn, String(turn), turn - 1]), type: R.pick<Any>(['normal', 'Intercept', 'ballistic', undefined, 'selfIntercept']), targetid: R.pick<Any>([other().id, other().id, -1, null, undefined, 999]) });
        }
        if (R.chance(0.15)) s.fires.push(null);
        for (let e = R.pick([0, 1, 2, 3]); e > 0; e--) s.EW.push({ type: R.pick(EW_TYPES), amount: R.pick<Any>([0, 1, 2, '3']), turn: R.pick<Any>([turn, turn - 1, String(turn)]) });
        for (const t of EW_TYPES) if (R.chance(0.35)) s.ewv[t] = R.pick([0, 1, 2, 3, 4.5]);
    }
    return { ships, turn };
}
export type Fixture = ReturnType<typeof makeFixture>;

export interface Spec {
    seed: number; rounds: number; inGame: boolean; teams: number; midTeam: boolean; assets: boolean; gameOptions: 'none' | 'on' | 'off' | 'throw';
    colors: boolean; jump: boolean; cnc: boolean; missions: boolean; officers: boolean; slots3: boolean
}

/** Per-world collaborators and the mutable state a driver steers them by. */
export function makeCollaborators(fx: Fixture, spec: Spec, env: Env) {
    const byId = (id: Any) => fx.ships.find((s) => String(s.id) === String(id)) ?? null;
    const state: Any = {
        weapons: true, hexH: 60, translucent: true, targeting: 1, projection: null as Any,
        ew: new Map<string, number>() // `${src}|${tgt}|${type}` -> assigned this turn
    };
    for (const s of fx.ships) for (const [t, v] of Object.entries(s.ewv)) state.ew.set(`${s.id}||${t}`, v as number);
    const key = (src: Any, tgt: Any, type: Any) => `${src && src.id}|${tgt ? tgt.id : ''}|${type}`;
    const ewOf = (src: Any, tgt: Any, type: Any) => {
        if (!src) throw new TypeError("Cannot read properties of null (reading 'EW')");
        if (tgt) return state.ew.get(key(src, tgt, type)) ?? (((Number(src.id) + Number(tgt.id)) % 4) * (type === 'OEW' ? 1 : 0.5));
        return state.ew.get(key(src, null, type)) ?? 0;
    };
    const used = (src: Any) => { let n = 0; for (const [k, v] of state.ew) if (k.startsWith(`${src && src.id}|`) && !k.endsWith('|DEW')) n += v; return n; };
    const sysByName = (ship: Any, name: string) => {
        if (ship.throwy && name === 'cnC') throw new Error('no systems for a waiting player');
        return (Array.isArray(ship.systems) && ship.systems.find((x: Any) => x && x.name === name)) || ship.stealthSys[name] || null;
    };
    const mv = (s: Any, k: string) => { if (s.throwy && k === 'speed') throw new Error('no movement'); return s.mv[k]; };
    const answers: Record<string, unknown> = {
        'gamedata.gamephase': 3, 'gamedata.turn': fx.turn, 'gamedata.rules': undefined, 'gamedata.isStealthPresent': true, 'gamedata.areMinesPresent': false,
        'gamedata.slots': spec.slots3 ? { a: { team: '1' }, b: { team: 2 }, c: { team: '3' }, d: { team: 0 }, e: { team: '2' } } : { a: { team: 1 }, b: { team: '2' } },
        'gamedata.selectedSystems': [],
        // The real page always has the ship array here; unanswered, the recorder's stub was walked by for...in as an
        // empty object, and for...of (types session 9) can't iterate it at all.
        'gamedata.ships': fx.ships,
        'gamedata.isTerrain()': (size: Any, userid: Any) => size === 5 || userid === -5,
        'gamedata.isMyShip()': (s: Any) => { const v = !!s && s.userid === 1; bump(`isMyShip:${v}`); return v; },
        'gamedata.isMyorMyTeamShip()': (s: Any) => !!s && (s.userid === 1 || s.team === 1),
        'gamedata.isMyOrTeamOneShip()': (s: Any) => !!s && (s.userid === 1 || s.team === 1),
        'gamedata.isPlayerInGame()': () => spec.inGame,
        'gamedata.getDistinctTeamCount()': () => spec.teams,
        'gamedata.getTeamColorRGB()': (t: Any) => [Number(t) * 40.4, 200 - Number(t) * 10.6, 99.5],
        'gamedata.getShip()': (id: Any) => byId(id),
        'gamedata.isEnemy()': (a: Any, b: Any) => a.team !== b.team,
        'gamedata.canTargetAlly()': (s: Any) => !!s.allyTarget,
        'gamedata.getPlayerTeam()': () => 1,
        'gamedata.isJumpGate()': (s: Any) => !!(s && s.gate),
        // batch 43: the Initial Orders menu's gate buttons, so noGateSignalYet / hasGateSignal are reached
        'gamedata.canSignalJumpGate()': (s: Any) => !!(s && s.gate && Number(s.id) % 2 === 0),
        'gamedata.canSignalJumpGateForArrival()': (s: Any) => !!(s && s.gate && Number(s.id) % 3 !== 1),
        'weaponManager.getGateSignalOrder()': (s: Any) => (s && s.gate && Number(s.id) % 4 < 2 ? { gate: s.id } : null),
        'shipManager.hasBetterInitive()': (a: Any, b: Any) => (b.iniative - a.iniative) || (Number(a.id) - Number(b.id)),
        'shipManager.systems.selectedShipHasSelectedWeapons()': () => state.weapons,
        'shipManager.systems.getSystemByName()': sysByName,
        'shipManager.systems.getActiveFighterCount()': (s: Any) => s.active,
        'shipManager.systems.getSystem()': (s: Any, id: Any) => (Array.isArray(s.systems) ? s.systems[id - 1] ?? null : null),
        'shipManager.systems.getFlightArmour()': (s: Any) => { if (s.armour === 'throw') throw new Error('armour'); return s.armour; },
        'shipManager.systems.isDestroyed()': () => false,
        // RestrictedEW is not in CRITS (adding it would shift the fixture's draws): a C&C with an odd number of criticals has it.
        'shipManager.criticals.hasCritical()': (sys: Any, name: Any) => (sys.criticals || []).filter((c: Any) => c.phpclass === name).length
            || (name === 'RestrictedEW' && sys.name === 'cnC' && (sys.criticals || []).length % 2 === 1 ? 1 : 0),
        'shipManager.criticals.getAllCriticals()': (sys: Any) => sys.criticals || [],
        'shipManager.criticals.getSampleCraft()': (s: Any) => (s.systems || []).find(Boolean) ?? null,
        'shipManager.criticals.hasCriticalInAnySystem()': (s: Any, name: Any) => (s.systems || []).some((x: Any) => x && (x.criticals || []).some((c: Any) => c.phpclass === name)),
        'shipManager.movement.getJinking()': (s: Any) => s.mv.jink,
        'shipManager.movement.isPivoting()': (s: Any) => s.mv.pivot,
        'shipManager.movement.hasRolled()': (s: Any) => s.mv.hasRolled,
        'shipManager.movement.isRolling()': (s: Any) => s.mv.rolling,
        'shipManager.movement.isRolled()': (s: Any) => s.mv.rolled,
        'shipManager.movement.isHalfPhased()': (s: Any) => s.mv.half,
        'shipManager.movement.getExtendedTurnStatus()': (s: Any) => s.mv.ext,
        'shipManager.movement.calculateCurrentTurndelay()': (s: Any) => s.mv.delay,
        'shipManager.movement.getSpeed()': (s: Any) => mv(s, 'speed'),
        'shipManager.movement.getTurnCost()': (s: Any) => s.mv.turnCost,
        'shipManager.movement.isGoingBackwards()': (s: Any) => s.mv.back,
        'shipManager.movement.getDockedLcvTurnSurcharge()': (s: Any) => s.mv.lcv,
        'shipManager.movement.applyCrewTurnDelay()': (s: Any, v: Any) => Math.max(1, v + s.mv.crew),
        'shipManager.movement.getQuartermasterTurnDelay()': (s: Any, v: Any) => v + s.mv.qm,
        'shipManager.movement.getTurnDelayCost()': (s: Any) => s.mv.delayCost,
        'shipManager.movement.getRemainingEngineThrust()': (s: Any) => s.mv.thrustLeft,
        'shipManager.movement.getFullEngineThrust()': (s: Any) => s.mv.thrustFull,
        'shipManager.movement.getCombatPivotCost()': (s: Any) => s.mv.combatPivot,
        'shipManager.movement.combatPivotPenalty()': (s: Any) => s.mv.cpPenalty,
        'shipManager.movement.hasTurned()': (s: Any) => s.mv.turned,
        'shipManager.movement.hasPivotedForShooting()': (s: Any) => s.mv.pivotedForShooting,
        'shipManager.movement.canJumpOut()': (s: Any) => !!(s && s.canJump),
        'shipManager.movement.doJumpOut()': (s: Any) => !!(s && s.jumpOk),
        'shipManager.movement.getLastCommitedMove()': (s: Any) => ({ position: { q: Number(s.id) % 5 - 2, r: s.heading - 2 }, heading: s.heading }),
        'shipManager.getTurnPlaced()': (s: Any) => s.placedTurn,
        'shipManager.getTurnDeployed()': (s: Any) => s.deployTurn,
        'shipManager.getStealthToggleForecast()': (s: Any) => s.forecast,
        'shipManager.isDetected()': (s: Any) => s.detected,
        'shipManager.getSpecialAbilityStealth()': (s: Any, name: Any) => s.stealthKind === name,
        'shipManager.isJumpingToHyperspace()': (s: Any) => s.jumping,
        'shipManager.getHangarManoeuvre()': (s: Any) => s.hangarMan,
        'shipManager.isDockingRider()': (s: Any) => !!s.rider,
        'shipManager.getArrivalIniPenalty()': (s: Any) => s.arrivalIni,
        'shipManager.getIniativeOrder()': (s: Any) => s.order,
        'shipManager.hasSpecialAbility()': (s: Any, name: Any) => s.abilities.includes(name),
        'shipManager.isElint()': (s: Any) => !!s.elint,
        'shipManager.getPrimaryCnC()': (s: Any) => (s.systems || [])[0] ?? null,
        'shipManager.getShipHeadingAngle()': (s: Any) => { if (s.throwy) throw new Error('heading'); return s.heading * 60; },
        'shipManager.isTargetable()': (s: Any) => !!s && !s.untargetable,
        'shipManager.isDestroyed()': () => false,
        'ew.getCCEW()': (s: Any) => ewOf(s, null, 'CCEW'),
        'ew.getEWByType()': (type: Any, s: Any, t: Any) => ewOf(s, t, type),
        'ew.getDetectMEW()': (s: Any) => ewOf(s, null, 'Detect Mines'),
        'ew.getSupportedDEW()': (s: Any) => ewOf(s, null, 'Support DEW') + (Number(s.id) % 3) / 3,
        'ew.getOffensiveEW()': (s: Any, t: Any, type: Any) => ewOf(s, t, type),
        'ew.getDefensiveEW()': (s: Any) => { if (s.throwy) throw new Error('dew'); return s.dew; },
        'ew.isEwSuspended()': (s: Any) => !!(s && s.ewSuspended),
        'ew.isFlightEwPool()': (s: Any) => !!(s && s.ewPool > 3),
        'ew.isLateEwWindowOpen()': (s: Any) => !!(s && s.late),
        'ew.elintRange()': (s: Any, d: Any) => d,
        'ew.checkInELINTDistance()': (a: Any, b: Any) => (Number(a.id) + Number(b.id)) % 3 !== 0,
        'ew.getEntryByTargetAndType()': (s: Any, t: Any, type: Any) => (ewOf(s, t, type) > 0 ? { key: key(s, t, type), type } : null),
        'ew.getEwLeftFor()': (s: Any) => Math.max(0, s.ewPool - used(s)),
        // The stepper's "can this click act now" checks (DouglasChanges sync 2026-12-08): the late EW window refuses some.
        'ew.canAllocateEwNow()': (s: Any, cost: Any) => !(s && s.late) || (Number(s.id) + Number(cost)) % 3 !== 0,
        'ew.canDeallocateEwNow()': (s: Any) => !(s && s.late) || Number(s.id) % 2 === 0,
        'ew.getScannerOutput()': (s: Any) => s.ewPool + (Number(s.id) % 4),
        'ew.assignEW()': (s: Any, e: Any) => { if (s.ewPool - used(s) <= 0) return; const k = typeof e === 'string' ? key(s, null, e) : e.key; state.ew.set(k, (state.ew.get(k) ?? 0) + 1); },
        'ew.AssignOEW()': (s: Any, t: Any, type: Any) => { if (s.ewPool - used(s) <= 0) return; const k = key(s, t, type); state.ew.set(k, (state.ew.get(k) ?? ewOf(s, t, type)) + 1); },
        // From the amount the card shows (ewOf's default for a target never written yet), not from 1: the max-click loops then
        // take off more than one point (the audit's pilot found the old `?? 1` made every removal a full one).
        'ew.deassignEW()': (s: Any, e: Any) => { const [, tgt, type] = String(e.key).split('|'); state.ew.set(e.key, Math.max(0, (state.ew.get(e.key) ?? ewOf(s, tgt ? byId(tgt) : null, type)) - 1)); },
        'ew.removeEW()': (s: Any) => { for (const k of [...state.ew.keys()]) if (k.startsWith(`${s.id}|`)) state.ew.set(k, 0); },
        'weaponManager.calculateBaseHitChange()': (s: Any, n: Any) => n + s.hitMod,
        'weaponManager.getShipHittingSide()': (src: Any, s: Any) => { if (s.sides === 'throw') throw new Error('sides'); return s.sides; },
        'weaponManager.getAllFireOrders()': (s: Any) => s.fires,
        'weaponManager.hasTargetedThisShip()': (t: Any, sys: Any) => !!sys.split,
        'weaponManager.targetingShipTooltip()': (sel: Any, ship: Any, element: Any) => {
            const n = (Number(sel.id) + Number(ship.id) + state.targeting) % 5;
            const rows = Array.from({ length: n }, (_, i) => {
                const cls = ['posHitchange', 'negHitchange tt-ballistic', 'negHitchange', 'tt-abduction', 'other'][(i + state.targeting) % 5];
                return `<div class="tt-row"${i % 2 ? ` data-count="${i}"` : ''}><span class="${cls}">${i}</span></div>`;
            }).join('');
            jq(element).find('.fire.targeting').html(rows);
        },
        'mathlib.getCompassHeadingOfShip()': (s: Any, src: Any) => [0, 30, 150, 210, 330, 45, 200, 359.5][(Number(s.id) + Number(src.id)) % 8],
        'mathlib.addToDirection()': (a: Any, b: Any) => (((a + b) % 360) + 360) % 360,
        'mathlib.isInArc()': (b: Any, s: Any, e: Any) => (s <= e ? b >= s && b <= e : b >= s || b <= e),
        'mathlib.getDistanceBetweenShipsInHex()': (a: Any, b: Any) => { if (a.throwy && b.throwy) throw new Error('distance'); return Math.abs(Number(a.id) - Number(b.id)) % 13; },
        'coordinateConverter.getHexHeightViewport()': () => state.hexH,
        'coordinateConverter.fromHexToViewport()': (h: Any) => ({ x: h.q * 60 + 500, y: h.r * 52 + 300 }),
        'coordinateConverter.fromGameToViewPort()': (p: Any) => ({ x: p.x, y: p.y }),
        'AssetManager.getSmartImagePath()': (p: Any) => `smart/${p}`,
        'gameOptions.get()': () => { if (spec.gameOptions === 'throw') throw new Error('options'); return state.translucent; },
        'JumpEngine.getAbductionChain()': (id: Any) => (Number(id) % 3 ? null : { total: 3, cost: 4 }),
        'JumpEngine.formatAbductionHalves()': (n: Any) => `${n / 2}`,
        'CnC.getTooltipLine()': (s: Any) => s.cncLine,
        'CnC.getIniativeProjection()': () => state.projection,
        'CnC.getProjectedIniativeOrder()': (s: Any) => Number(s.id) % 4,
        'fighterMissions.tooltipLine()': (s: Any) => s.mission,
        'fighterMissions.iniativeModifier()': (s: Any) => (s.mission ? -60 : 0),
        'fighterMissions.profileModifier()': (s: Any) => (s.mission ? -1 : 0),
        'officers.canLucky()': (s: Any) => !!s && s.order === 1,
        'officers.luckyPick()': (s: Any) => s.order === 1 && s.late,
        'officers.luckyButtonInfo()': () => 'Lucky!',
        'officers.declarationCnc()': (s: Any, d: Any) => !!s && (d === 'speech' ? s.elint : s.late),
        'officers.declared()': (s: Any) => !!s.agile,
        'officers.declarationInfo()': (s: Any, d: Any) => `Declare ${d}`,
        'officers.toggleDeclaration()': () => true,
        'HangarShared.bayClaimedByShips()': () => false
    };
    if (!spec.midTeam) answers['gamedata.getMidTeamColorRGB'] = undefined;
    else answers['gamedata.getMidTeamColorRGB()'] = (t: Any) => [Number(t) * 20.5, 100, 50.5];
    const make = createRecorder(env.log, answers);
    const globals: Record<string, unknown> = {
        gamedata: make('gamedata'), shipManager: make('shipManager'), ew: make('ew'), weaponManager: make('weaponManager'), mathlib: make('mathlib'),
        coordinateConverter: make('coordinateConverter'), webglScene: make('webglScene'), HangarShared: make('HangarShared'), confirm: make('confirm'),
        hexagon: { Offset }, Weapon,
        AssetManager: spec.assets ? make('AssetManager') : undefined,
        gameOptions: spec.gameOptions === 'none' ? undefined : make('gameOptions'),
        EW_LABEL_COLORS: spec.colors ? { OEW: '#f00', CCEW: '#0f0', 'Detect Stealth': '#00f', SDEW: '#ff0', DIST: '' } : undefined,
        JumpEngine: spec.jump ? make('JumpEngine') : undefined,
        CnC: spec.cnc ? make('CnC') : undefined,
        fighterMissions: spec.missions ? make('fighterMissions') : undefined,
        officers: spec.officers ? make('officers') : undefined
    };
    return { globals, answers, state, byId };
}
export type Collaborators = ReturnType<typeof makeCollaborators>;

/** One world's constructors and a setter for its globals. */
export interface World { ST: Any; Menu: Any; Move: Any; Init: Any; Fire: Any; set: (k: string, v: unknown) => void }
export type Driver = (world: World, fx: Fixture, spec: Spec, C: Collaborators, env: Env) => void;
export interface Result { log: unknown[]; stats: Record<string, number>; shape: unknown }

const GLOBAL_KEYS = ['ShipTooltip', 'ShipTooltipMenu', 'ShipTooltipMovementMenu', 'ShipTooltipInitialOrdersMenu', 'ShipTooltipFireMenu', 'gamedata', 'shipManager', 'ew', 'weaponManager',
    'mathlib', 'coordinateConverter', 'webglScene', 'HangarShared', 'confirm', 'hexagon', 'Weapon', 'AssetManager', 'gameOptions', 'EW_LABEL_COLORS', 'JumpEngine', 'CnC',
    'fighterMissions', 'officers', 'innerWidth', 'innerHeight', 'CSS'];

/** Constructor shapes: names, arity, prototype keys in for...in order, statics, buttons (functions by name). */
export function shapeOf(W: World): unknown {
    const one = (C: Any) => {
        const keys: string[] = [];
        for (const k in C.prototype) keys.push(k);
        const statics: Record<string, unknown> = {};
        for (const k of Object.keys(C)) statics[k] = deepPlain(C[k]);
        return { name: C.name, length: C.length, keys, own: Object.getOwnPropertyNames(C.prototype), protoFns: keys.map((k) => (typeof C.prototype[k] === 'function' ? `${k}:${C.prototype[k].name}:${C.prototype[k].length}` : k)), statics };
    };
    return {
        ST: one(W.ST), Menu: one(W.Menu), Move: one(W.Move), Init: one(W.Init), Fire: one(W.Fire),
        chain: [Object.getPrototypeOf(W.Move.prototype) === W.Menu.prototype, Object.getPrototypeOf(W.Init.prototype) === W.Menu.prototype, Object.getPrototypeOf(W.Fire.prototype) === W.Menu.prototype]
    };
}

/** Plain, comparable copy: ships and systems by id, jQuery and nodes by tag, functions by name, NaN spelled out. */
export function deepPlain(v: unknown, d = 0): unknown {
    if (typeof v === 'number' && isNaN(v)) return 'NaN';
    if (v === null || (typeof v !== 'object' && typeof v !== 'function')) return v;
    if (typeof v === 'function') return `fn:${(v as Any).name}`;
    const o = v as Any;
    if (o.jquery) return `$${o.length}:${o[0] ? o[0].className : ''}`;
    if (typeof o.nodeType === 'number') return `<${String(o.nodeName).toLowerCase()}.${o.className ?? ''}>`;
    if (o instanceof Error || (o.message !== undefined && o.stack !== undefined)) return `${o.name}: ${o.message}`;
    if (d > 7) return '…';
    if (Array.isArray(o)) return o.map((x) => deepPlain(x, d + 1));
    if (d > 0 && o.id !== undefined && typeof o.name === 'string' && (o.kind || o.criticals || o.fighter !== undefined)) return `#${o.id}`;
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(o)) out[k] = deepPlain(o[k], d + 1);
    return out;
}

function prepare() {
    document.body.innerHTML = '<div id="pagecontainer"></div>';
    (document.activeElement as HTMLElement | null)?.blur?.();
}

/** ShipTooltip's CAN_TONE reads CSS.supports('color', 'color-mix(...)') while loading (master sync 2026-11-30): the same
 *  answer in both worlds, toned on even seeds and plain (no CSS) on odd ones. */
const cssFor = (spec: Spec) => (spec.seed % 2 === 0 ? { supports: () => true } : undefined);

const timerGlobals = () => ({
    setTimeout: (...a: Any[]) => (globalThis.setTimeout as Any)(...a), clearTimeout: (t: Any) => globalThis.clearTimeout(t)
});

export function runLegacy(spec: Spec, driver: Driver, makeFx: (seed: number) => Fixture = makeFixture): Result {
    const env: Env = { log: [], stats: {} };
    active = env;
    const fx = makeFx(spec.seed);
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: 1_700_000_000_000 });
    try {
        prepare();
        const C = makeCollaborators(fx, spec, env);
        const W = createLegacyWorld(PAGE_ORDER, { ...C.globals, ...timerGlobals(), $: jq, jQuery: jq, document, navigator, innerWidth: 1600, innerHeight: 900, CSS: cssFor(spec) });
        const world: World = { ST: W.ShipTooltip, Menu: W.ShipTooltipMenu, Move: W.ShipTooltipMovementMenu, Init: W.ShipTooltipInitialOrdersMenu, Fire: W.ShipTooltipFireMenu, set: (k, v) => { W[k] = v; } };
        const shape = shapeOf(world);
        driver(world, fx, spec, C, env);
        return { log: env.log, stats: env.stats, shape };
    } finally { vi.useRealTimers(); }
}

export function runTs(spec: Spec, driver: Driver, makeFx: (seed: number) => Fixture = makeFixture): Result {
    const env: Env = { log: [], stats: {} };
    active = env;
    const fx = makeFx(spec.seed);
    const w = window as Any;
    const before = new Set(Object.keys(w));
    const savedKeys = new Map<string, PropertyDescriptor | undefined>();
    for (const k of GLOBAL_KEYS) savedKeys.set(k, Object.getOwnPropertyDescriptor(w, k));
    const set = (k: string, v: unknown) => { Object.defineProperty(w, k, { value: v, configurable: true, writable: true, enumerable: true }); };
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: 1_700_000_000_000 });
    try {
        prepare();
        const C = makeCollaborators(fx, spec, env);
        for (const k of GLOBAL_KEYS) set(k, k in C.globals ? C.globals[k] : undefined);
        set('innerWidth', 1600); set('innerHeight', 900); set('CSS', cssFor(spec));
        loadPortedFiles(TS_FILES, window);
        const world: World = { ST: w.ShipTooltip, Menu: w.ShipTooltipMenu, Move: w.ShipTooltipMovementMenu, Init: w.ShipTooltipInitialOrdersMenu, Fire: w.ShipTooltipFireMenu, set };
        const shape = shapeOf(world);
        driver(world, fx, spec, C, env);
        return { log: env.log, stats: env.stats, shape };
    } finally {
        vi.useRealTimers();
        for (const k of Object.keys(w)) if (!before.has(k) && !GLOBAL_KEYS.includes(k)) delete w[k];
        for (const k of GLOBAL_KEYS) {
            const d = savedKeys.get(k);
            if (d) Object.defineProperty(w, k, d); else delete w[k];
        }
    }
}

export const SPEC_DEFAULTS = (i: number, seed: number, rounds: number): Spec => ({
    seed, rounds, inGame: i % 3 !== 0, teams: [2, 3, 2, 4][i % 4]!, midTeam: i % 2 === 0, assets: i % 4 !== 1,
    gameOptions: (['on', 'none', 'off', 'throw', 'on'] as const)[i % 5]!, colors: i % 3 !== 1, jump: i % 2 === 1, cnc: i % 3 !== 2, missions: i % 4 !== 3,
    officers: i % 5 !== 4, slots3: i % 2 === 0
});

/** Dispatch an event and collect the errors its handlers threw (jsdom reports them on window). */
export function dispatchCollect(el: Element | Document | null, ev: Event): [boolean, boolean, string[]] {
    const errors: string[] = [];
    const onError = (err: ErrorEvent) => { errors.push(String(err.error && err.error.message).replace(/window\./g, '').replace(/__vite_ssr_import_\d+__\./g, '')); err.preventDefault(); };
    window.addEventListener('error', onError);
    try { if (el) el.dispatchEvent(ev); } finally { window.removeEventListener('error', onError); }
    if (errors.length) bump('dispatch errors');
    return [!!el, ev.defaultPrevented, errors];
}

export function pointer(type: string, pointerType: string, x: number, y: number, button?: number): Event {
    const ev = new Event(type, { bubbles: !/enter|leave/.test(type), cancelable: true });
    Object.defineProperties(ev, { pointerType: { value: pointerType }, clientX: { value: x }, clientY: { value: y }, pointerId: { value: 1 } });
    if (button !== undefined) Object.defineProperty(ev, 'button', { value: button });
    return ev;
}

export { summarise };
