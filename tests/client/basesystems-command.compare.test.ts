/**
 * Legacy vs TS: the command, detection and carrier logic of baseSystems.js, driven through realistic states.
 * The generic class-file harness (classfiles.compare.test.ts) calls every method with random arguments and never
 * reaches these functions' real logic, so here each family gets a fleet built the way the server sends it (systems
 * an array indexed from 0, the fields stripForJson publishes) and a seeded sequence of the calls the page makes:
 *
 *   - ElintScanner: the Jealous ELINT statics (fleet, quota, designated count, designate / stand down) and the
 *     instance's ability / transfer answers;
 *   - CnC: initializationUpdate's marine count (structure, size class, claws, base sections, Assault hulls, MAR_CONT),
 *     and the Triad Command Node statics (nominate / withdraw / swap, tooltip line, initiative projection and order),
 *     with and without officers / fighter missions;
 *   - Hangar: refreshHangarTooltip over stored craft, occupancy across sibling bays, queued launches / docks /
 *     deploy-starts, Docking Bay ships, Shadow bombs, damage, pools; then the dialog bookkeeping and the transfer;
 *   - JumpEngine: abduction orders (targeting, power level, remove, continue, the static continueAbductions);
 *   - Stealth / MineStealth: detection and reveal answers across phases and viewers.
 *
 * Both worlds come from support/classFiles.ts (model + class files); the collaborators are replaced by logging stubs
 * answering from a seeded hash of the call, so results, thrown errors, call logs and state compare step by step.
 */
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { digest, legacyClassWorld, tsClassWorld } from './support/classFiles';
import { outcome as plainOutcome, toPlain } from './support/plain';
import { createRandom } from './support/random';
import { summarise } from './support/recorder';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Rand = ReturnType<typeof createRandom>;

const FILE = 'client/model/system/baseSystems.js';
const EXTRA = ['client/model/system/defensive.js'];
const SEEDS = 80;
const FAMILIES = ['elint', 'cncMarines', 'cncTriad', 'hangar', 'jump', 'stealth'] as const;

type Stats = Record<string, number>;
interface Ctx { W: Any; log: unknown[]; seed: number; gd: Any; trace: unknown[]; stats?: Stats }

function hash(seed: number, text: string): number {
    let h = seed | 0;
    for (let i = 0; i < text.length; i++) h = (Math.imul(h, 31) + text.charCodeAt(i)) | 0;
    return Math.abs(h);
}

/** outcome() minus the cross-realm key suffix V8 drops for objects from another realm (see classFiles.ts). */
function outcome(fn: () => unknown): Record<string, unknown> {
    const r = plainOutcome(fn) as Record<string, unknown>;
    if (typeof r.threw === 'string') r.threw = r.threw.replace(/ \((setting|reading) '#<\w+>'\)$/, '');
    return r;
}

/** One step: the result (digested) or the error, the calls made meanwhile, and the state after. Returns the raw result. */
function step(c: Ctx, label: string, fn: () => unknown, state?: () => unknown): Any {
    const before = c.log.length;
    let raw: unknown;
    const r = outcome(() => { raw = fn(); return digest(raw); });
    c.trace.push([label, r, c.log.slice(before), state ? digest(state()) : null]);
    return raw;
}

function count(c: Ctx, key: string, cond: unknown = true): void {
    if (c.stats && cond) c.stats[key] = (c.stats[key] ?? 0) + 1;
}

interface Game { turn: number; gamephase: number; waiting?: boolean; thisplayer: number; slots: Any[]; rules?: Any; abductions?: Any; officers?: boolean; fighterMissions?: boolean; dockingRider?: boolean; pct?: Record<string, number> }

/**
 * gamedata and the collaborators, as logging stubs in world W. gamedata answers as the real one does (getShip,
 * isMyShip, getPlayerTeam from slots); the managers answer from a seeded hash of the call, so both worlds agree.
 */
function install(c: Ctx, game: Game): void {
    const { W, log, seed } = c;
    const key = (args: unknown[]) => JSON.stringify(args.map((a: Any) => (a && typeof a === 'object' && a.ship && a.id !== undefined ? `${a.ship.id}/${a.id}` : summarise(a))));
    const fn = (name: string, answer: (...a: Any[]) => unknown) => (...args: Any[]) => { log.push([name, summarise(args)]); return answer(...args); };
    const h = (name: string, args: unknown[]) => hash(seed, name + key(args));
    const flag = (name: string, pct: number) => fn(name, (...a) => h(name, a) % 100 < (game.pct?.[name] ?? pct));
    const num = (name: string, mod: number, off = 0) => fn(name, (...a) => (h(name, a) % mod) + off);
    const terrain = (size: Any, userid: Any) => size === 5 || userid === -5;
    const gd: Any = JSON.parse(JSON.stringify({ ...game, officers: undefined, fighterMissions: undefined, dockingRider: undefined, pct: undefined }));
    gd.ships = [];
    Object.assign(gd, {
        getShip: fn('gamedata.getShip', (id) => gd.ships.find((s: Any) => s.id == id) ?? null),
        isTerrain: fn('gamedata.isTerrain', terrain),
        isMyShip: fn('gamedata.isMyShip', (ship) => (terrain(ship.shipSizeClass, ship.userid) && gd.gamephase !== -1 ? false : ship.userid === gd.thisplayer)),
        isMyorMyTeamShip: fn('gamedata.isMyorMyTeamShip', (ship) => {
            if (terrain(ship.shipSizeClass, ship.userid) && gd.gamephase !== -1) return false;
            if (ship.userid === gd.thisplayer) return true;
            return ship.team === gd.slots.find((s: Any) => s.playerid == gd.thisplayer)?.team;
        }),
        getPlayerTeam: fn('gamedata.getPlayerTeam', () => gd.slots.find((s: Any) => s.playerid == gd.thisplayer)?.team)
    });
    c.gd = gd;
    W.gamedata = gd;
    W.shipManager = {
        isDestroyed: flag('shipManager.isDestroyed', 12),
        getTurnDeployed: num('shipManager.getTurnDeployed', 5),
        isTargetable: flag('shipManager.isTargetable', 85),
        ...(game.dockingRider ? { isDockingRider: flag('shipManager.isDockingRider', 15) } : {}),
        systems: {
            isDestroyed: flag('shipManager.systems.isDestroyed', 12),
            getRemainingHealth: num('shipManager.systems.getRemainingHealth', 12),
            displayNameForAllowedClasses: fn('shipManager.systems.displayNameForAllowedClasses', (list) => (Array.isArray(list) && list.length > 1 ? 'Hunter-Killer' : list?.[0] === 'x' ? '' : `${list?.[0]} only`)),
            getTotalDamage: num('shipManager.systems.getTotalDamage', 4, -2)
        },
        power: {
            isOffline: flag('shipManager.power.isOffline', 12),
            isOfflineOnTurn: flag('shipManager.power.isOfflineOnTurn', 12),
            isBoosted: flag('shipManager.power.isBoosted', 30),
            getBoost: fn('shipManager.power.getBoost', (...a) => (h('boost', a) % 100 < (game.pct?.boost ?? 15) ? 1 : 0))
        },
        criticals: { isDisengagedFighter: flag('shipManager.criticals.isDisengagedFighter', 15) },
        movement: { isAnyJumpVortex: flag('shipManager.movement.isAnyJumpVortex', 10), isLegacyJumpEngine: flag('shipManager.movement.isLegacyJumpEngine', 50) }
    };
    W.weaponManager = { isLoaded: flag('weaponManager.isLoaded', 75), shipHasFiringOrder: flag('weaponManager.shipHasFiringOrder', 20) };
    W.ew = { getAllEWExceptDEW: fn('ew.getAllEWExceptDEW', (...a) => (h('ew', a) % 5 === 0 ? 2 : 0)) };
    W.confirm = { error: fn('confirm.error', () => undefined) };
    W.webglScene = { customEvent: fn('webglScene.customEvent', () => undefined) };
    const cncOf = (ship: Any) => (Array.isArray(ship?.systems) ? ship.systems.find((s: Any) => s && s.name === 'cnC') ?? null : null);
    if (game.officers) {
        W.officers = {
            luckyCnc: fn('officers.luckyCnc', (ship) => (h('lucky', [ship]) % 3 === 0 ? cncOf(ship) : null)),
            luckyChoice: fn('officers.luckyChoice', (ship) => ['reroll', null, 'dodge'][h('luckyChoice', [ship]) % 3]),
            warLeaderCnc: fn('officers.warLeaderCnc', (ship) => (h('leader', [ship]) % 3 === 0 ? cncOf(ship) : null)),
            warLeaderOrder: fn('officers.warLeaderOrder', (ship) => ['taunt', 'anticipate', null][h('order', [ship]) % 3]),
            warLeaderPick: fn('officers.warLeaderPick', (ship) => (h('pick', [ship]) % 2 ? { ability: 'wrath', unit: 3 } : null)),
            isWarriorPost: flag('officers.isWarriorPost', 50)
        };
    }
    if (game.fighterMissions) W.fighterMissions = { iniativeModifier: fn('fighterMissions.iniativeModifier', (ship) => [0, 0, 0, -60, 5][h('fm', [ship]) % 5]) };
}

function withWorlds(seed: number, run: (c: Ctx) => void, stats?: Stats): { legacy: unknown[]; ts: unknown[] } {
    const L = legacyClassWorld(seed, [FILE], EXTRA);
    const lc: Ctx = { W: L.W, log: L.log, seed, gd: null, trace: [] };
    run(lc);
    const T = tsClassWorld(seed, [FILE], EXTRA);
    const tc: Ctx = { W: T.W, log: T.log, seed, gd: null, trace: [], stats };
    try { run(tc); } finally { delete T.W.officers; delete T.W.fighterMissions; T.restore(); }
    return { legacy: toPlain(lc.trace) as unknown[], ts: toPlain(tc.trace) as unknown[] };
}

const clone = <T>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

/** A ship from plain data: systems built in order with the world's classes (the array grows as SystemFactory fills it). */
function buildShip(W: Any, spec: Any): Any {
    const { systems, ...rest } = clone(spec);
    const ship: Any = { ...rest, systems: [] };
    for (const [cls, json] of systems as [string, Any][]) ship.systems.push(new W[cls](json, ship));
    return ship;
}

function slots2(): Any[] { return [{ playerid: 1, team: 1 }, { playerid: 2, team: 2 }]; }

// ------------------------------------------------------------------------------------------ ElintScanner

function elintScenario(seed: number) {
    const R = createRandom(seed * 7919 + 1);
    const turn = R.int(2, 6);
    const game: Game = { turn, gamephase: R.pick([1, 1, 1, 1, 2, -1]), waiting: R.chance(0.15), thisplayer: 1, slots: slots2() };
    const ewTypes = ['OEW', 'DEW', 'SOEW', 'SDEW', 'BDEW', 'DIST', 'JAM', 'Detect Stealth', 'CCEW'];
    const specs = Array.from({ length: R.int(4, 14) }, (_, k) => {
        const kind = R.pick(['jealous', 'jealous', 'jealous', 'elint', 'none']);
        const systems: Any[] = [];
        if (R.chance(0.5)) systems.push(['CnC', { id: 0, name: 'cnC' }]);
        const id = systems.length;
        if (kind === 'none') systems.push(['Scanner', { id, name: 'scanner', output: 5 }]);
        else systems.push(['ElintScanner', { id, name: 'elintScanner', output: 6, specialAbilities: kind === 'jealous' ? ['ELINT', 'JealousELINT'] : ['ELINT'],
            ...(kind === 'jealous' ? { jealousElintTurn: R.pick([undefined, null, null, null, null, turn, turn - 1, String(turn)]) } : {}) }]);
        const userid = R.pick([1, 1, 1, 2]);
        return { id: k + 1, name: `Ship ${k + 1}`, userid, team: userid, slot: R.pick([1, 1, 2]), flight: R.chance(0.08), shipSizeClass: 3,
            EW: Array.from({ length: R.int(0, 5) }, () => ({ type: R.pick(ewTypes), turn: R.pick([turn, turn, turn - 1]), amount: R.int(1, 3) })), systems };
    });
    const ops = Array.from({ length: 20 }, () => ({ op: R.pick(['designate', 'designate', 'designate', 'standDown', 'phase']), ship: R.int(0, specs.length - 1), phase: R.pick([1, 1, 2]), waiting: R.chance(0.15) }));
    return (c: Ctx) => {
        install(c, game);
        const { W, gd } = c;
        const ships = specs.map((s) => buildShip(W, s));
        gd.ships = ships;
        const E = W.ElintScanner;
        const arrays = () => ships.map((s) => s.systems.map((x: Any) => x.jealousElintTurn));
        for (const s of ships) {
            step(c, 'query', () => {
                const arr = E.getJealousArray(s);
                const r = { arr: arr ? arr.id : null, fleet: E.getFleetShips(s).map((x: Any) => x.id), quota: E.getJealousQuota(s), designated: E.countJealousDesignated(s),
                    can: E.canDesignateJealous(s), is: E.isDesignatedJealous(s) };
                count(c, 'elint.can', r.can); count(c, 'elint.cannot', !r.can); count(c, 'elint.quota>1', r.quota > 1); count(c, 'elint.designated>0', r.designated > 0);
                return r;
            });
            for (const sys of s.systems) {
                if (!(sys instanceof E)) continue;
                step(c, 'instance', () => [sys.isJealousElint(), sys.isJealousElintActive(), sys.isSpecialAbilityActive('ELINT'), sys.isSpecialAbilityActive('SOEW'),
                    sys.doIndividualNotesTransfer(), sys.individualNotesTransfer]);
            }
        }
        for (const o of ops) {
            const s = ships[o.ship];
            if (o.op === 'phase') { gd.gamephase = o.phase; gd.waiting = o.waiting; continue; }
            const before = JSON.stringify([arrays(), s.EW]);
            step(c, o.op, () => (o.op === 'designate' ? E.designateJealous(s) : E.standDownJealous(s)), () => [arrays(), s.EW, gd.elintShips]);
            count(c, `elint.${o.op}.changed`, JSON.stringify([arrays(), s.EW]) !== before);
            count(c, `elint.${o.op}.unchanged`, JSON.stringify([arrays(), s.EW]) === before);
        }
        step(c, 'final', () => ships.map((s) => [E.countJealousDesignated(s), E.getJealousQuota(s)]));
    };
}

// ------------------------------------------------------------------------------------------ CnC marines

function cncMarinesScenario(seed: number) {
    const R = createRandom(seed * 104729 + 3);
    const specs = Array.from({ length: 6 }, (_, k) => {
        const systems: Any[] = [];
        for (let n = R.int(0, 4); n > 0; n--) systems.push(['Structure', { id: systems.length, name: 'structure', maxhealth: R.int(18, 140), location: R.pick([0, 1, 2, 3, 4, 1]) }]);
        if (R.chance(0.35)) systems.push(['ShipSystem', { id: systems.length, name: 'GrapplingClaw', data: { Ammunition: R.pick([undefined, 0, 2, 5]) } }]);
        systems.splice(R.int(0, systems.length), 0, ['CnC', { id: -1, name: 'cnC', marines: R.pick([undefined, 0, 4, 7]), ...(R.chance(0.5) ? { data: { Health: 4 } } : {}) }]);
        systems.forEach((s: Any, i: number) => { s[1].id = i; });
        return { id: k + 1, name: `Ship ${k + 1}`, userid: R.pick([1, 2, 2, -5]), factionAge: R.pick([1, 2, 2, 3, undefined]), shipSizeClass: R.pick([-1, 0, 1, 1, 2, 3, 3, 5]),
            base: R.chance(0.2), shipClass: R.pick([undefined, 'Assault Frigate', 'Omega Destroyer', 'Heavy Assault Cruiser', 'Assault']),
            enhancementOptions: R.pick([undefined, [], [['MAR_CONT', 'Marines', 2, 10]], [['MAR_CONT', 'x', 0, 10], ['ELT_MAR', 'y', 1, 5]], [null, ['MAR_CONT', 'm', '3', 10]], [['MAR_CONT', 'm', -2, 10]]]),
            systems };
    });
    const phases = specs.map(() => R.pick([-2, -2, -2, 1, 3]));
    return (c: Ctx) => {
        install(c, { turn: 1, gamephase: -2, thisplayer: 1, slots: slots2() });
        specs.forEach((spec, k) => {
            const ship = buildShip(c.W, spec);
            c.gd.ships.push(ship);
            c.gd.gamephase = phases[k];
            const cnc = ship.systems.find((s: Any) => s.name === 'cnC');
            const res = step(c, 'initializationUpdate', () => cnc.initializationUpdate() === cnc, () => cnc.data);
            const m = cnc.data?.['Marine Units'];
            count(c, 'marines.NA', m === 'N/A'); count(c, 'marines.counted>0', phases[k] === -2 && typeof m === 'number' && m > 0);
            count(c, 'marines.fromServer', phases[k] !== -2 && m !== 'N/A');
            count(c, 'marines.size1', phases[k] === -2 && m !== 'N/A' && spec.shipSizeClass === 1);
            count(c, 'marines.assault', phases[k] === -2 && m !== 'N/A' && spec.shipClass?.includes('Assault') && spec.shipSizeClass >= 1);
            count(c, 'marines.base', phases[k] === -2 && m !== 'N/A' && spec.base);
            count(c, 'marines.marcont', phases[k] === -2 && m !== 'N/A' && JSON.stringify(spec.enhancementOptions ?? []).includes('MAR_CONT'));
            count(c, 'marines.claw', phases[k] === -2 && m !== 'N/A' && spec.systems.some((s: Any) => s[1].name === 'GrapplingClaw') && spec.shipSizeClass !== -1);
            void res;
        });
    };
}

// ------------------------------------------------------------------------------------------ CnC Triad command node

function cncTriadScenario(seed: number) {
    const R = createRandom(seed * 15485863 + 11);
    const turn = R.int(1, 6);
    const n = R.int(4, 9);
    const rules = R.pick([undefined, {}, { initiativeCategories: R.pick([4, 6, 12]) }, { initiativeCategories: '6' }]);
    const game: Game = { turn, gamephase: R.pick([1, 1, 1, 3, 2]), waiting: R.chance(0.1), thisplayer: 1, slots: slots2(), rules, officers: R.chance(0.5), fighterMissions: R.chance(0.4) };
    const iniPool = [10, 20, 20, 30, 45, 45, 60, 100, 101];
    const specs = Array.from({ length: n }, (_, k) => {
        const userid = R.pick([1, 1, 2]);
        const systems: Any[] = [];
        if (R.chance(0.3)) systems.push(['Structure', { id: 0, name: 'structure', maxhealth: 50, location: 0 }]);
        if (R.chance(0.92)) systems.push(['CnC', { id: systems.length, name: 'cnC', specialAbilities: R.chance(0.75) ? ['CommandNode'] : [],
            commandNodeTurn: R.pick([undefined, null, null, turn, turn - 1]), commandNodeSwap: R.pick([undefined, null, R.int(1, n), R.int(1, n), 99]), active: R.chance(0.3) }]);
        return { id: k + 1, name: `Ship ${k + 1}`, userid, team: userid, slot: R.pick([1, 1, 2]), flight: R.chance(0.05), shipSizeClass: R.pick([3, 3, 2, 5]), mine: R.chance(0.08),
            iniative: R.pick(iniPool), unmodifiedIniative: R.int(-25, 225), systems };
    });
    const raws = Array.from({ length: 6 }, () => R.pick([-30, -20, -19, 0, 19, 20, 21, 100, 219, 220, 221, R.int(-30, 240)]));
    // a swap partner from the same fleet most of the time (the only kind setSwap accepts)
    const partner = (a: number) => {
        const mates = specs.map((s, i) => i).filter((i) => i !== a && specs[i]!.userid === specs[a]!.userid && specs[i]!.slot === specs[a]!.slot);
        return mates.length && R.chance(0.8) ? R.pick(mates) : R.int(0, n - 1);
    };
    const ops = Array.from({ length: 18 }, () => {
        const a = R.int(0, n - 1);
        return { op: R.pick(['nominate', 'nominate', 'withdraw', 'setSwap', 'setSwap', 'setSwap', 'clearSwap', 'phase', 'transfer']), a, b: partner(a), phase: R.pick([1, 1, 1, 3, 2]), waiting: R.chance(0.1) };
    });
    return (c: Ctx) => {
        install(c, game);
        const { W, gd } = c;
        const C = W.CnC;
        const ships = specs.map((s) => buildShip(W, s));
        gd.ships = ships;
        const nodes = () => ships.map((s) => s.systems.filter((x: Any) => x.name === 'cnC').map((x: Any) => [x.commandNodeTurn, x.commandNodeSwap]));
        const simultaneous = !!(rules && (rules as Any).initiativeCategories);
        step(c, 'categories', () => raws.map((r) => (simultaneous ? C.getIniativeCategory(r) : C.isSimultaneousMovement())));
        const query = (label: string) => {
            for (const s of ships) {
                const other = ships[(s.id * 3 + ships.length) % ships.length];
                step(c, label, () => {
                    const r = { canNominate: C.canNominate(s), isNode: C.isCommandNode(s), fleetNode: C.getFleetCommandNode(s)?.id ?? null, line: C.getTooltipLine(s),
                        canSwap: C.canSwapWith(s, other), swapping: C.isSwappingWith(s, other), same: C.isSameFleet(s, other), edit: C.canEditCommandNode() };
                    count(c, 'triad.canNominate', r.canNominate); count(c, 'triad.cannotNominate', !r.canNominate); count(c, 'triad.canSwap', r.canSwap);
                    count(c, 'triad.line.node', String(r.line).startsWith('Command Node')); count(c, 'triad.line.swapped', String(r.line).startsWith('Swapped'));
                    count(c, 'triad.line.rolled', String(r.line).includes('rolled')); count(c, 'triad.line.partner', String(r.line).includes('swapped with'));
                    return r;
                });
            }
        };
        query('query');
        for (const o of ops) {
            const s = ships[o.a], t = ships[o.b];
            if (o.op === 'phase') { gd.gamephase = o.phase; gd.waiting = o.waiting; continue; }
            const before = JSON.stringify(nodes());
            if (o.op === 'transfer') {
                for (const sys of s.systems.filter((x: Any) => x.name === 'cnC')) {
                    step(c, 'transfer', () => [sys.doIndividualNotesTransfer(), sys.individualNotesTransfer, sys.getLuckyTransfer(), sys.getWarLeaderTransfer(), sys.isWarriorPost()]);
                    count(c, 'triad.transfer.sent', Array.isArray(sys.individualNotesTransfer) && sys.individualNotesTransfer.length);
                }
                continue;
            }
            step(c, o.op, () => ({ nominate: () => C.nominate(s), withdraw: () => C.withdraw(s), setSwap: () => C.setSwap(s, t), clearSwap: () => C.clearSwap(s) } as Any)[o.op](), nodes);
            count(c, `triad.${o.op}.changed`, JSON.stringify(nodes()) !== before);
        }
        query('query2');
        // the projection is read in Initial Orders: open the phase for it
        for (const phase of [gd.gamephase, 1]) {
            gd.gamephase = phase;
            const projection = step(c, 'projection', () => C.getIniativeProjection());
            count(c, 'triad.projection', projection); count(c, 'triad.noProjection', !projection);
            if (projection) {
                count(c, 'triad.projection.moved', ships.some((s) => projection[s.id] && projection[s.id].iniative !== s.iniative));
                step(c, 'order', () => ships.map((s) => C.getProjectedIniativeOrder(s, projection)));
                step(c, 'lines', () => ships.map((s) => C.getTooltipLine(s)));
            }
        }
    };
}

// ------------------------------------------------------------------------------------------ Hangar

function hangarScenario(seed: number) {
    const R = createRandom(seed * 2750159 + 17);
    const turn = R.int(2, 6);
    const flights = Array.from({ length: 4 }, (_, k) => ({ id: 50 + k, name: `Flight ${k}`, phpclass: R.pick(['starfuryEA', 'auroraEA', 'zorthUltra', 'vorlonAssault']), flightSize: R.pick([1, 3, 6, '4', undefined]),
        unitSize: R.pick([undefined, 1, 0.5, 2, 3]), flight: true,
        systems: R.chance(0.85) ? Array.from({ length: R.int(1, 4) }, (_, f) => ({ id: f + 1, name: 'fighter' })) : { 1: { id: 1, name: 'fighter' } } }));
    const docked = Array.from({ length: 3 }, (_, k) => ({ id: 80 + k, name: R.pick([`Lcv ${k}`, '', undefined]), unitSize: R.pick([undefined, 1, 0.5, 0.25]), shipSizeClass: 1 }));
    const nSys = R.int(3, 7);
    const hangarNames = ['hangar', 'hangar', 'fighterRail', 'catapult'];
    const entry = (ids: number[]) => ({
        phpclass: R.pick(['starfuryEA', 'auroraEA', 'ShadowMediumFighterFlight', '', undefined]), name: R.pick(['Aurora-1', 'Sentri #2', 'Sentri #3', '', undefined]),
        ...(R.chance(0.1) ? { displayName: 'Shown' } : {}), flightSize: R.pick([1, 2, 3, 6, '4', undefined]), hangarType: R.pick(['fighters', 'shuttles', undefined]),
        ...(R.chance(0.4) ? { boxesPerCraft: R.pick([0.5, 2, '0.5', 0, 3]) } : {}), ...(R.chance(0.3) ? { unitSize: R.pick([0.5, 2, 1]) } : {}),
        ...(R.chance(0.35) ? { occupancy: Array.from({ length: R.int(1, 3) }, () => ({ systemId: R.pick(ids), boxes: R.pick([0, 1, 2, 3, 6, '2', undefined]) })) } : {}),
        ...(R.chance(0.3) ? { regenTurn: R.pick([turn, turn + 1, String(turn)]), regenerated: R.chance(0.3), dockedFlightId: R.pick([undefined, 50, 51, 52, 53, 99]) } : {}),
        ...(R.chance(0.1) ? { cannotLaunch: true } : {})
    });
    const ids = Array.from({ length: nSys }, (_, i) => i);
    const systems: Any[] = ids.map((i) => {
        const kind = R.pick(['hangar', 'hangar', 'hangar', 'bomb', 'structure']);
        if (kind === 'structure') return ['Structure', { id: i, name: 'structure', maxhealth: 40, location: 0 }];
        if (kind === 'bomb') return ['ShipSystem', { id: i, name: 'ShadowFighterBomb', ...(R.chance(0.5) ? { bombHangarIndex: R.pick([0, 1, '1', null]) } : {}),
            fireOrders: Array.from({ length: R.int(0, 2) }, () => ({ turn: R.pick([turn, turn, turn - 1, undefined]), shots: R.pick([0, 1, 2, '3', -1]) })) }];
        const bay = R.chance(0.3);
        const j: Any = {
            id: i, name: R.pick(hangarNames), maxhealth: R.int(1, 24), hangarType: R.pick(['fighters', 'shuttles', 'LCVs']),
            hangarUsage: R.chance(0.85) ? Array.from({ length: R.int(0, 4) }, () => entry(ids)) : undefined,
            ...(R.chance(0.5) ? { pendingLaunchOrder: Array.from({ length: R.int(0, 2) }, () => ({ phpclass: R.pick(['starfuryEA', 'auroraEA', 'nothing', undefined]), size: R.pick([0, 1, 2, '3', undefined]) })) } : {}),
            ...(R.chance(0.4) ? { pendingDockOrder: Array.from({ length: R.int(0, 2) }, () => ({ flightId: R.pick([50, 51, 52, 53, 99, undefined]), count: R.pick([0, 1, 2, '3', undefined]) })) } : {}),
            ...(bay ? { isDockingBay: true, shipsDocked: R.chance(0.7) ? [{ shipId: R.pick([80, 81, 82, 98]), boxes: R.pick([2, 4, '3', undefined]) }] : undefined,
                ...(R.chance(0.6) ? { pendingBayShipDockOrder: [{ shipId: R.pick([80, 81, 82, 98]), ...(R.chance(0.5) ? { boxes: R.pick([1, '2', 'x']) } : {}) }] } : {}),
                ...(R.chance(0.5) ? { pendingBayShipLaunchOrder: [{ shipId: R.pick([80, 81, '82']) }] } : {}) } : {}),
            ...(R.chance(0.4) ? { damage: Array.from({ length: R.int(1, 2) }, () => ({ damage: R.int(0, 8), armour: R.pick([0, 1, 3, undefined]) })) } : {}),
            ...(R.chance(0.15) ? { isCatapult: true } : {}), ...(R.chance(0.1) ? { isLCVRail: true } : {}),
            ...(R.chance(0.25) ? { allowedFighterClasses: R.pick([['starfuryEA'], ['a', 'b'], ['x'], []]) } : {}),
            ...(R.chance(0.08) ? { hangarUsageHidden: true } : {}),
            ...(R.chance(0.3) ? { reloadPoolCapacity: R.pick([0, 10, '10']), reloadPoolSpent: R.pick([0, 4, 15, undefined]) } : {}),
            ...(R.chance(0.3) ? { marinePoolCapacity: R.pick([0, 4]), marinePoolSpent: R.pick([0, 1, 6, undefined]) } : {}),
            ...(R.chance(0.25) ? { isShadowHangar: true, ...(R.chance(0.5) ? { bombGroupIndex: R.pick([0, 1, null]) } : {}) } : {}),
            ...(R.chance(0.6) ? { data: { Type: 'Fighters', Capacity: 'old' } } : {})
        };
        return ['Hangar', j];
    });
    const shipSpec = { id: 1, name: 'Carrier', userid: 1, team: 1, shipSizeClass: 3, systems };
    const ops = Array.from({ length: 10 }, () => ({ op: R.pick(['launch', 'dock', 'deploy', 'clear', 'bayDock', 'bayLaunch', 'bayDeploy', 'transfer', 'restore']), sys: R.int(0, nSys - 1),
        phpclass: R.pick(['starfuryEA', 'auroraEA', 'ShadowMediumFighterFlight', 'zzz']), size: R.pick([1, 2, 3, 0]), flightId: R.pick([50, 51, 52, 53, 99]), count: R.pick([undefined, 0, 1, 2, '3']),
        shipId: R.pick([80, 81, 82]), boxes: R.pick([undefined, 2]) }));
    return (c: Ctx) => {
        install(c, { turn, gamephase: 3, thisplayer: 1, slots: slots2() });
        const { W, gd } = c;
        gd.ships = [...clone(flights), ...clone(docked)];
        const ship = buildShip(W, shipSpec);
        gd.ships.unshift(ship);
        const hangars: Any[] = ship.systems.filter((s: Any) => s instanceof W.Hangar);
        const state = (hg: Any) => () => ({ data: hg.data, tr: hg.individualNotesTransfer, l: hg.pendingLaunchOrders, d: hg.pendingDockOrders, ds: hg.pendingDeployStartOrders,
            dirty: [hg.pendingLaunchOrdersDirty, hg.pendingDockOrdersDirty, hg.pendingDeployStartOrdersDirty], bay: [hg.pendingBayShipDockOrders, hg.pendingBayShipLaunchOrders, hg.pendingBayShipDeployStartOrders,
                hg.pendingBayShipDockOrdersDirty, hg.pendingBayShipLaunchOrdersDirty, hg.pendingBayShipDeployStartOrdersDirty] });
        const tally = (hg: Any) => {
            const sc = String(hg.data?.['Stored Craft'] ?? ''), cap = String(hg.data?.Capacity ?? '');
            for (const k of ['(Launching)', '(Recovering)', '(Deploying)', '(Regenerating', '(Regenerated)', '(wrecked', ' boxes)', '???']) count(c, `hangar.${k}`, sc.includes(k));
            count(c, 'hangar.stored', sc.length > 0); count(c, 'hangar.empty', !('Stored Craft' in (hg.data ?? {})));
            count(c, 'hangar.destroyed', cap.includes('destroyed')); count(c, 'hangar.fraction', /\d+ \/ \d+ slots/.test(cap) && Number(cap.split(' ')[0]) > 0);
            count(c, 'hangar.reserve', hg.data && 'Ordnance Reserve' in hg.data); count(c, 'hangar.marinePool', hg.data && 'Marine Contingents' in hg.data);
            count(c, 'hangar.type', hg.data?.Type && hg.data.Type !== 'Fighters');
        };
        step(c, 'built', () => hangars.map((hg) => state(hg)()));
        for (const hg of hangars) { step(c, 'refresh', () => hg.refreshHangarTooltip(), state(hg)); tally(hg); }
        for (const o of ops) {
            const hg = ship.systems[o.sys];
            if (!(hg instanceof W.Hangar)) continue;
            step(c, o.op, () => {
                switch (o.op) {
                    case 'launch': hg.pendingLaunchOrders.push({ phpclass: o.phpclass, size: o.size }); hg.pendingLaunchOrdersDirty = true; break;
                    case 'dock': hg.pendingDockOrders.push({ flightId: o.flightId, count: o.count }); hg.pendingDockOrdersDirty = true; break;
                    case 'deploy': hg.pendingDeployStartOrders.push({ flightId: o.flightId, ...(o.count !== undefined ? { count: o.count } : {}) }); hg.pendingDeployStartOrdersDirty = true; break;
                    case 'clear': hg.pendingLaunchOrders = []; hg.pendingLaunchOrdersDirty = true; break;
                    case 'bayDock': if (hg.pendingBayShipDockOrders) { hg.pendingBayShipDockOrders.push({ shipId: o.shipId, ...(o.boxes !== undefined ? { boxes: o.boxes } : {}) }); hg.pendingBayShipDockOrdersDirty = true; } break;
                    case 'bayLaunch': if (hg.pendingBayShipLaunchOrders) { hg.pendingBayShipLaunchOrders.push({ shipId: o.shipId }); hg.pendingBayShipLaunchOrdersDirty = true; } break;
                    case 'bayDeploy': if (hg.pendingBayShipDeployStartOrders) { hg.pendingBayShipDeployStartOrders.push({ shipId: o.shipId }); hg.pendingBayShipDeployStartOrdersDirty = true; } break;
                    case 'transfer': { const r = hg.doIndividualNotesTransfer(); count(c, 'hangar.transfer.sent', hg.individualNotesTransfer !== ''); count(c, 'hangar.transfer.empty', hg.individualNotesTransfer === ''); return r; }
                    case 'restore': return hg.afterDraftRestore();
                }
                return hg.refreshHangarTooltip();
            }, state(hg));
            tally(hg);
        }
        for (const hg of hangars) {
            step(c, 'transfer', () => hg.doIndividualNotesTransfer(), state(hg));
            count(c, 'hangar.transfer.sent', hg.individualNotesTransfer !== ''); count(c, 'hangar.transfer.empty', hg.individualNotesTransfer === '');
            count(c, 'hangar.transfer.bay', String(hg.individualNotesTransfer).includes('bayShip'));
            step(c, 'refresh', () => hg.refreshHangarTooltip(), state(hg));
        }
    };
}

// ------------------------------------------------------------------------------------------ JumpEngine abductions

function jumpScenario(seed: number) {
    const R = createRandom(seed * 49979687 + 23);
    const turn = R.int(2, 6);
    const n = R.int(4, 7);
    const shipIds = Array.from({ length: n }, (_, k) => k + 1);
    const abductions = R.chance(0.75)
        ? { chains: Object.fromEntries(shipIds.filter(() => R.chance(0.65)).map((id) => [id, { total: R.int(0, 9), cost: R.int(2, 12), since: turn - 1 }])),
            ...(R.chance(0.7) ? { costs: Object.fromEntries(shipIds.filter(() => R.chance(0.5)).map((id) => [id, R.pick([0, 4, 7])])) } : {}) }
        : R.pick([undefined, {}, null]);
    // fewer wrecks and powered-down drives than elsewhere: most drives should be able to declare
    const game: Game = { turn, gamephase: R.pick([1, 1, 1, 1, 3]), thisplayer: 1, slots: slots2(), abductions, dockingRider: R.chance(0.5),
        pct: { 'shipManager.isDestroyed': 5, 'shipManager.systems.isDestroyed': 5, 'shipManager.power.isOffline': 5, boost: 6 } };
    const users = shipIds.map(() => R.pick([1, 1, 2]));
    const enemies = shipIds.filter((id) => users[id - 1] === 2);
    // last turn's hold is mostly on an enemy with a published chain (what a running abduction looks like)
    const holdTarget = () => (enemies.length && R.chance(0.7) ? R.pick(enemies) : R.pick(shipIds));
    const specs = shipIds.map((id) => {
        const userid = users[id - 1]!;
        const systems: Any[] = [];
        if (R.chance(0.4)) systems.push(['Structure', { id: 0, name: 'structure', maxhealth: 50, location: 0 }]);
        for (let e = R.int(0, 2); e > 0; e--) {
            const edjd = R.chance(0.5);
            systems.push(['JumpEngine', { id: systems.length, name: 'jumpEngine', walkerJump: R.chance(0.85), ...(edjd ? { extraDimensional: true, abductionMaxPower: R.pick([1, 2, 3, 3]) } : R.chance(0.4) ? { abductionMaxPower: 2 } : {}),
                powerReq: R.pick([0, 2, 5]), loadingtime: 3, turnsloaded: R.pick([0, 3, 3]), ...(R.chance(0.2) ? { advancedCharging: true, chargeBoostMax: R.pick([0, 1, 2]) } : {}),
                fireOrders: R.chance(0.35) ? [{ id: `${id}_${systems.length}_1`, turn: R.pick([turn, turn, turn - 1]), damageclass: R.pick(['abduction', 'abduction', 'normal']), targetid: R.pick(shipIds), firingMode: R.pick([1, 2, 3, '2', 'x']) }] : [],
                ...(R.chance(0.6) ? { abductionLastHold: { turn: R.pick([turn - 1, turn - 1, turn - 1, turn - 2, String(turn - 1)]), targetid: holdTarget(), level: R.pick([1, 2, 3, '2', undefined, 9]) } } : {}) }]);
        }
        return { id, name: `Ship ${id}`, userid, team: userid, slot: 1, flight: R.chance(0.1), shipSizeClass: R.pick([3, 3, 2, 5]), systems };
    });
    const ops = Array.from({ length: 18 }, () => ({ op: R.pick(['target', 'target', 'target', 'level', 'level', 'remove', 'continue', 'continueAll', 'phase']),
        ship: R.int(0, n - 1), engine: R.int(0, 1), target: enemies.length && R.chance(0.7) ? R.pick(enemies) : R.pick([...shipIds, 0]), level: R.pick([0, 1, 2, 3, 4, '2', 'x', -1]), phase: R.pick([1, 1, 3]) }));
    return (c: Ctx) => {
        install(c, game);
        const { W, gd } = c;
        const J = W.JumpEngine;
        const ships = specs.map((s) => buildShip(W, s));
        gd.ships = ships;
        const engines = (s: Any) => s.systems.filter((x: Any) => x instanceof J);
        const orders = () => ships.map((s) => engines(s).map((e: Any) => e.fireOrders));
        step(c, 'statics', () => [ships.map((s) => [J.isAbductableTarget(s), J.getAbductionChain(s.id), J.getAbductionCostPreview(s.id)]), J.isAbductableTarget(undefined),
            [0, 1, 2, 5, '7', 'x', -3].map((x) => J.formatAbductionHalves(x))]);
        const query = (label: string) => {
            for (const s of ships) for (const e of engines(s)) {
                step(c, label, () => {
                    const r = { order: e.getAbductionOrder()?.id ?? null, level: e.getAbductionPowerLevel(), halves: e.getAbductionHalves(), powered: e.isAbductionPowered(), draw: e.getAbductionPowerDraw(),
                        canSelect: e.canSelectForAbduction(s), cont: e.getContinuableAbductionTargetId(), locked: e.isSpentLocked(), join: e.canJoinAbduction() };
                    count(c, 'jump.canSelect', r.canSelect); count(c, 'jump.cannotSelect', !r.canSelect); count(c, 'jump.draw>0', r.draw > 0); count(c, 'jump.cont', r.cont !== null);
                    count(c, 'jump.halves>0', r.halves > 0); count(c, 'jump.locked', r.locked);
                    return r;
                });
            }
        };
        // what InitialPhaseStrategy.activate does first: carry last turn's abductions forward
        count(c, 'jump.startContinued>0', step(c, 'startOfTurn', () => J.continueAbductions(), orders) > 0);
        query('query');
        for (const o of ops) {
            if (o.op === 'phase') { gd.gamephase = o.phase; continue; }
            if (o.op === 'continueAll') {
                const r = step(c, 'continueAbductions', () => J.continueAbductions(), orders);
                count(c, 'jump.continueAll>0', r > 0);
                continue;
            }
            const s = ships[o.ship];
            const e = engines(s)[o.engine] ?? engines(s)[0];
            if (!e) continue;
            const before = JSON.stringify(orders());
            const target = gd.ships.find((x: Any) => x.id === o.target);
            const r = step(c, o.op, () => {
                switch (o.op) {
                    case 'target': return e.doSpecialTargeting(s, target, null);
                    case 'level': return e.setAbductionPowerLevel(o.level);
                    case 'remove': return e.removeAbductionOrder();
                    default: return e.continueAbduction();
                }
            }, orders);
            const changed = JSON.stringify(orders()) !== before;
            count(c, `jump.${o.op}.${r === true ? 'true' : r === false ? 'false' : 'void'}`); count(c, `jump.${o.op}.changed`, changed);
        }
        query('query2');
    };
}

// ------------------------------------------------------------------------------------------ Stealth

function stealthScenario(seed: number) {
    const R = createRandom(seed * 32452843 + 29);
    const slots = R.chance(0.3) ? [...slots2(), { playerid: 3, team: 3 }] : slots2();
    const specs: Any[] = Array.from({ length: 5 }, (_, k) => {
        const mine = k >= 3;
        const team = R.pick([1, 2, 2, 3]);
        const sys = mine
            ? ['MineStealth', { id: 0, name: 'mineStealth', detected: R.pick([undefined, [1], [2], [1, 2], [2, 3], true, []]), revealInfo: R.pick([undefined, true, false, [1], [2], [1, 2], [3], []]),
                ...(R.chance(0.9) ? { data: {} } : {}) }]
            : ['Stealth', { id: 0, name: 'stealth', detected: R.pick([undefined, undefined, true, false]), detectedNew: R.pick([undefined, [], [1], [2], [1, 2], [2, 3], [1, 2, 3]]) }];
        return { id: k + 1, name: `Ship ${k + 1}`, userid: team, team, mine, signature: R.int(3, 8), detectedSignature: R.pick([undefined, 5, 8]), mineType: R.pick(['DEW', 'OEW', undefined]), shipSizeClass: 2, systems: [sys] };
    });
    const rounds = Array.from({ length: 4 }, () => ({ gamephase: R.pick([-1, -1, 1, 2, 3]), turn: R.pick([1, 1, 2, 4]), thisplayer: R.pick([1, 2, 99]) }));
    // Drawn last, so the specs and rounds above keep their values: a shading field on team 2 (its spectator loop over the
    // slots) and team 2's chameleon sensors (isFullyRevealed's loop over the enemy teams).
    specs.push(
        { id: 6, name: 'Ship 6', userid: 2, team: 2, mine: false, signature: 5, detectedSignature: undefined, mineType: undefined, shipSizeClass: 2,
            systems: [['ShadingField', { id: 0, name: 'shadingField', detected: R.pick([undefined, false]), detectedNew: R.pick([[1], [1, 3], [1, 2, 3], [3], []]), active: R.chance(0.5) }]] },
        { id: 7, name: 'Ship 7', userid: 2, team: 2, mine: false, signature: 5, detectedSignature: undefined, mineType: undefined, shipSizeClass: 2,
            systems: [['ChameleonSensors', { id: 0, name: 'chameleonSensors', revealedTeams: R.pick([[1], [1, 3], [3], [2], []]) }]] }
    );
    return (c: Ctx) => {
        install(c, { turn: 1, gamephase: 1, thisplayer: 1, slots });
        const { W, gd } = c;
        const ships = specs.map((s) => buildShip(W, s));
        gd.ships = ships;
        for (const r of rounds) {
            Object.assign(gd, r);
            for (const s of ships) {
                const sys = s.systems[0];
                if (sys instanceof W.ShadingField) {
                    const out = step(c, 'torvalus', () => sys.isDetectedTorvalus(s), () => sys.detectedNew);
                    count(c, 'torvalus.observer', r.thisplayer === 99 && out === true && !(r.gamephase == -1 && r.turn == 1));
                } else if (sys instanceof W.ChameleonSensors) {
                    const out = step(c, 'chameleon', () => sys.isFullyRevealed(), () => sys.revealedTeams);
                    count(c, 'chameleon.revealed', out === true);
                } else if (sys instanceof W.MineStealth) {
                    const out = step(c, 'mine', () => [sys.isDetectedMine(s), sys.isMineRevealed(s), sys.isMineRevealedToOpponent(s), sys.initializationUpdate() === sys], () => sys.data);
                    if (Array.isArray(out)) { count(c, 'mine.detected', out[0]); count(c, 'mine.hidden', !out[0]); count(c, 'mine.revealed', out[1]); count(c, 'mine.opp', out[2]); count(c, 'mine.oppNot', !out[2]); }
                } else {
                    const out = step(c, 'stealth', () => sys.isDetectedStealth(s), () => sys.detected);
                    count(c, 'stealth.detected', out === true); count(c, 'stealth.hidden', out === false);
                    count(c, 'stealth.observer', r.thisplayer === 99 && out === true && !(r.gamephase == -1 && r.turn == 1));
                }
            }
        }
    };
}

const SCENARIOS: Record<(typeof FAMILIES)[number], (seed: number) => (c: Ctx) => void> = {
    elint: elintScenario, cncMarines: cncMarinesScenario, cncTriad: cncTriadScenario, hangar: hangarScenario, jump: jumpScenario, stealth: stealthScenario
};

// Guards: per family, counters that must have been reached over all seeds (on the TS run) - branches and both outcomes.
const GUARDS: Record<(typeof FAMILIES)[number], Record<string, number>> = {
    elint: { 'elint.can': 20, 'elint.cannot': 300, 'elint.quota>1': 15, 'elint.designated>0': 150, 'elint.designate.changed': 20, 'elint.designate.unchanged': 300, 'elint.standDown.changed': 15, 'elint.standDown.unchanged': 100 },
    cncMarines: { 'marines.NA': 100, 'marines.counted>0': 60, 'marines.fromServer': 40, 'marines.size1': 15, 'marines.assault': 40, 'marines.base': 15, 'marines.marcont': 40, 'marines.claw': 20 },
    cncTriad: { 'triad.canNominate': 50, 'triad.cannotNominate': 300, 'triad.canSwap': 5, 'triad.line.node': 60, 'triad.line.swapped': 6, 'triad.line.rolled': 30, 'triad.line.partner': 15,
        'triad.nominate.changed': 12, 'triad.withdraw.changed': 20, 'triad.setSwap.changed': 4, 'triad.clearSwap.changed': 10, 'triad.transfer.sent': 10, 'triad.projection': 40, 'triad.noProjection': 25, 'triad.projection.moved': 40 },
    hangar: { 'hangar.(Launching)': 80, 'hangar.(Recovering)': 80, 'hangar.(Deploying)': 40, 'hangar.(Regenerating': 50, 'hangar.(Regenerated)': 25, 'hangar.(wrecked': 20, 'hangar. boxes)': 50, 'hangar.???': 25,
        'hangar.stored': 300, 'hangar.empty': 25, 'hangar.destroyed': 100, 'hangar.fraction': 200, 'hangar.reserve': 35, 'hangar.marinePool': 35, 'hangar.type': 150, 'hangar.transfer.sent': 100, 'hangar.transfer.empty': 30, 'hangar.transfer.bay': 20 },
    jump: { 'jump.canSelect': 70, 'jump.cannotSelect': 300, 'jump.draw>0': 25, 'jump.cont': 100, 'jump.halves>0': 35, 'jump.locked': 15, 'jump.target.true': 10, 'jump.target.false': 150,
        'jump.level.true': 4, 'jump.level.false': 100, 'jump.remove.changed': 8, 'jump.continue.true': 1, 'jump.continueAll>0': 2, 'jump.startContinued>0': 5 },
    stealth: { 'stealth.detected': 300, 'stealth.hidden': 60, 'stealth.observer': 70, 'mine.detected': 150, 'mine.hidden': 90, 'mine.revealed': 120, 'mine.opp': 100, 'mine.oppNot': 150 }
};

for (const family of FAMILIES) {
    describe(`baseSystems.js ${family}`, () => {
        const stats: Stats = {};
        let steps = 0;
        for (let seed = 1; seed <= SEEDS; seed++) {
            it(`seed ${seed}: same results, errors, calls and state, step by step`, () => {
                const { legacy, ts } = withWorlds(seed, SCENARIOS[family](seed), stats);
                steps += legacy.length;
                expect(ts.length).toBe(legacy.length);
                for (let i = 0; i < legacy.length; i++) expect(ts[i], `step ${i}`).toEqual(legacy[i]);
            });
        }
        it('guards: the scenarios reached the branches, with both outcomes', () => {
            if (process.env.BASESYSTEMS_STATS) fs.appendFileSync(process.env.BASESYSTEMS_STATS, `${family} ${steps} ${JSON.stringify(stats)}\n`);
            expect(steps).toBeGreaterThan(SEEDS * 5);
            const missing = Object.entries(GUARDS[family]).filter(([k, min]) => (stats[k] ?? 0) < min).map(([k, min]) => `${k}: ${stats[k] ?? 0} < ${min}`);
            expect(missing).toEqual([]);
        });
    });
}
