/**
 * Recorded results (data/recorded/movement.thrust.*.json, recorded while still compared with the frozen legacy client,
 * so they hold what legacy answered) for client/movement.js (window.shipManager.movement), the thrust half: from adjustTurnDelay
 * to the end of the file (speed changes, engine thrust, the assign-thrust panel flow, turns, gravitic
 * turns, the whole extended-turn family, auto-assignment, the calculate* helpers, thruster directions and
 * alignment). The rest of the namespace is loaded too and runs for real when these methods call it.
 *
 * Loaded for real in each world: movement.js, mathlib.js and (in most scenarios) the hexagon Cube/Offset
 * classes. Everything else movement.js talks to is still legacy: the other shipManager namespaces
 * (systems, criticals, power) and functions (isDestroyed, isAdrift, getIniativeOrder, getTurnDeployed,
 * getShipPosition, isArrivingReinforcement), gamedata (getShip, isTerrain), officers, weaponManager,
 * webglScene, mineSweep, moveLock and console. Each run gets the same small hand-written stubs that
 * answer from fields on the seeded fixture and log every call, so the call logs are logged entry by entry.
 * ThoughtShield is a constructor defined per world (amendContractValue's instanceof).
 *
 * Globals only the game page defines are present or absent per scenario: legacy reads `hexagon` and
 * `webglScene` as bare names in places (ReferenceError when missing) and `window.webglScene` in others
 * (TypeError); the port must fail the same way. The undeclared `last` in adjustTurnDelay throws a
 * ReferenceError for agile ships whose previous-turn move was a turn; compared too.
 *
 * Each run builds its own copy of the fixture from the seed. Results (including thrown errors),
 * call logs, each touched ship's movement rows and thruster bookkeeping after every mutating step, and
 * the fixture afterwards are recorded (per seed, a log length and a digest). Arrays are compared with their holes, length and extra keys,
 * objects with their key order (the rows are payloads the server receives).
 */
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { expectRecorded, expectRecordedForAll, stableNumbers } from './support/recorded';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';


// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** A SHA-256 of a seed's whole result (plain data; undefined kept as "~undefined"), for results too big to write out. */
function sha256Of(result: unknown): string {
    return createHash('sha256').update(JSON.stringify(result, (k, v) => (v === undefined ? '~undefined' : stableNumbers(k, v)))).digest('hex');
}

interface Env { log: unknown[]; Offset: Any }
let active: Env = { log: [], Offset: null };
const note = (name: string, args: unknown[]) => { active.log.push([name, summarise(args)]); };

/** Plain data, strict: array holes / length / extra keys, object key order, class names, -0. */
function plain(v: unknown, refs: boolean, depth = 0): unknown {
    if (depth > 14) return '…';
    if (v === undefined) return '<undefined>';
    if (v === null) return null;
    if (typeof v === 'function') return `fn:${(v as Any).name}`;
    if (typeof v === 'number') return Object.is(v, -0) ? '-0' : Number.isNaN(v) ? 'NaN' : v;
    if (typeof v !== 'object') return v;
    const o = v as Any;
    if (refs && o.id !== undefined && o.name !== undefined) return `#${typeof o.id}:${o.id}`;
    if (Array.isArray(o)) {
        const out: unknown[] = [];
        for (let i = 0; i < o.length; i++) out.push(i in o ? plain(o[i], refs, depth + 1) : '<hole>');
        const extra = Object.keys(o).filter((k) => !/^\d+$/.test(k));
        if (extra.length) out.push({ __extra: Object.fromEntries(extra.map((k) => [k, plain((o as Any)[k], refs, depth + 1)])) });
        return out;
    }
    const out: Record<string, unknown> = {};
    const proto = Object.getPrototypeOf(o);
    const cls = proto && proto.constructor && proto.constructor.name;
    if (cls && cls !== 'Object') out.__class = cls;
    out.__k = Object.keys(o).join(',');
    for (const k of Object.keys(o)) out[k] = plain(o[k], refs, depth + 1);
    return out;
}

type Out = { ok: unknown } | { threw: string };
function capture(f: () => unknown): Out {
    try {
        return { ok: plain(f(), true) };
    } catch (error) {
        const e = error as { name?: string; message?: string };
        return { threw: `${e.name}: ${String(e.message).replace(/__vite_ssr_import_\d+__\./g, '')}` };
    }
}

function makeCtors() {
    function ThoughtShield(this: Any) { /* class */ }
    return { ThoughtShield: ThoughtShield as Any };
}
type Ctors = ReturnType<typeof makeCtors>;

const ROW_TYPES = ['move', 'move', 'move', 'move', 'move', 'turnleft', 'turnright', 'turnleft', 'turnright', 'slipleft', 'slipright', 'speedchange', 'speedchange',
    'pivotleft', 'pivotright', 'roll', 'isRolling', 'isRolled', 'isPivotingLeft', 'isPivotingRight', 'prefire', 'gravity', 'jumpout', 'charge', 'redline',
    'contract', 'evade', 'extendTurnLeft', 'extendTurnRight', 'extendTurnCancel', 'sync'];
const FORBID_TYPES = ['turnleft', 'turnright', 'pivotleft', 'pivotright', 'roll', 'extendTurnLeft', 'extendTurnRight', 'move', 'slipleft', 'speedchange', 'jink', undefined];
const DIRS: Any[] = ['main', 'retro', 'port', 'stbd', 0, 1, 2, 3, 4, 5, '2', 'x', null];

function makeFixture(seed: number, C: Ctors) {
    const R = createRandom(seed);
    const T = R.int(2, 6);
    const nShips = R.int(5, 8);
    const ships: Any[] = [];

    const makeShip = (i: number): Any => {
        const kind = R.pick(['ship', 'ship', 'ship', 'ship', 'agile', 'agile', 'gravitic', 'gravitic', 'base', 'flight', 'flight', 'gravflight', 'gravflight', 'osat', 'mine', 'sub', 'mindrider', 'mindrider', 'mindrider', 'terrain']);
        const flight = kind === 'flight' || kind === 'gravflight';
        const ship: Any = {
            id: R.chance(0.1) ? String(i) : i, name: `Ship ${i}`, userid: R.pick([1, 1, 2, 3]), team: R.pick([1, 2]),
            shipSizeClass: kind === 'terrain' ? 5 : flight ? -1 : R.pick([1, 2, 3, 3, 4]),
            flight: flight ? R.pick<Any>([true, true, 1]) : R.pick<Any>([false, undefined]),
            agile: kind === 'agile' || (flight && R.chance(0.5)) || R.chance(0.08),
            gravitic: kind === 'gravitic' || kind === 'gravflight' || R.chance(0.05),
            base: kind === 'base', osat: kind === 'osat' || (flight && R.chance(0.05)), mine: kind === 'mine', submarine: kind === 'sub', mindrider: kind === 'mindrider',
            unavailable: R.chance(0.05), freethrust: R.int(3, 12),
            turncost: R.pick<Any>([0.33, 0.5, 0.66, 1, 1, 1, 1.5, '1']), turndelaycost: R.pick<Any>([0, 0.33, 0.5, 0.66, 1, 1, 1, 1.5]),
            accelcost: R.pick<Any>([1, 1, 1, 2, 3, 1.5, 0.75, '2']),
            attached: R.chance(0.06) ? { [R.int(1, 8)]: true } : {}, detached: R.chance(0.5),
            currentturndelay: R.pick([0, 0, 0, 1, 2]), forwardDefense: 14, sideDefense: 16,
            fxDestroyed: R.chance(0.04), fxAdrift: R.chance(0.04), fxEngineDead: R.chance(0.04), fxPowerless: R.chance(0.04),
            fxDeploy: R.pick([1, T, T, T, T + 1]), fxIni: R.int(1, 9), fxReinf: R.chance(0.05),
            fxRedline: R.pick([0, 0, 2]), fxShunt: R.pick([0, 0, 1]), fxAnticipate: R.chance(0.5), fxCombatTurn: R.chance(0.6),
            fxLocked: R.chance(0.08), fxLastLocked: R.chance(0.05), fxMoveLock: R.chance(0.05),
            systems: [], movement: []
        };
        if (R.chance(0.1)) ship.dockedLCVs = R.pick<Any>([1, 2, '3']);
        if (R.chance(0.15)) ship.crewTurnDelayMod = R.pick([1, -1, -2]);
        if (R.chance(0.1)) ship.turnDelayPenalty = 10;
        if (R.chance(0.06)) ship.hasAttached = { [R.int(1, 8)]: true };
        if (R.chance(0.25)) ship.deploymove = { facing: R.int(0, 5), heading: R.int(0, 5), speed: R.int(0, 10) };

        const S = ship.systems;
        const crit = (name: string) => ({ phpclass: name, turn: R.pick([T - 2, T - 1, T, T]) });
        if (flight) {
            const n = R.int(1, 6);
            for (let f = 0; f < n; f++) S.push({ id: f, name: 'fighter', displayName: 'Fighter', criticals: [], output: 0 });
        } else {
            S.push({ id: 0, name: 'reactor', displayName: 'Reactor', output: 10, criticals: R.chance(0.1) ? [crit('swtargetheld')] : [] });
            for (let k = R.pick([1, 1, 1, 2, 0]); k > 0; k--) {
                const eng: Any = {
                    id: S.length, name: 'engine', displayName: 'Engine', output: R.pick([0, 2, 3, 4, 6, 8, 10, 12, 15]), outputMod: R.pick([0, 0, -1]),
                    destroyed: R.chance(0.06), fxOffline: R.chance(0.08), criticals: R.chance(0.2) ? [crit('EngineShorted')] : R.chance(0.1) ? [crit('swtargetheld')] : []
                };
                if (kind === 'mindrider' && R.chance(0.7)) { eng.contraction = R.int(0, 4); eng.data = {}; }
                S.push(eng);
            }
            const strongCrits = ['HalfEfficiency', 'FirstThrustIgnored', 'HalfEfficiency', 'OSatThrusterCrit', 'swtargetheld', 'Other'];
            for (let dir = 1; dir <= 4; dir++) {
                for (let k = R.pick([0, 1, 1, 1, 2, 2, 3]); k > 0; k--) {
                    const thr: Any = {
                        id: S.length, name: 'thruster', displayName: R.chance(0.03) ? 'thruster' : 'Thruster', direction: R.chance(0.03) ? String(dir) : dir,
                        output: R.pick([1, 2, 2, 3, 3, 4, 5]), outputMod: R.pick([0, 0, 0, -1]), destroyed: R.chance(0.08), fxDead: R.chance(0.03),
                        fxOffline: R.chance(0.03), thrustwasted: R.pick([0, 0, 0, 0, 1]), criticals: R.chance(0.3) ? [crit(R.pick(strongCrits))] : []
                    };
                    if (R.chance(0.1)) thr.criticals.push(crit(R.pick(strongCrits)));
                    if (R.chance(0.8)) thr.channeled = R.pick([0, 0, 1, 2]);
                    if (ship.osat && R.chance(0.3)) thr.criticals.unshift(crit('OSatThrusterCrit'));
                    if (R.chance(0.03)) thr.id = String(thr.id); // revertAutoThrust compares ids with ===
                    S.push(thr);
                }
            }
            for (let k = R.int(0, 3); k > 0; k--) {
                const sys: Any = { id: S.length, name: R.pick(['weapon', 'scanner', 'cnC']), displayName: 'Other', output: R.int(0, 4), criticals: R.chance(0.1) ? [crit('swtargetheld')] : [] };
                if (R.chance(0.4)) { sys.thrustBoosted = true; sys.thrustPerBoost = R.pick([1, 2]); sys.fxBoost = R.pick([0, 1, 2]); sys.fxOffline = R.chance(0.2); }
                if (R.chance(0.3)) { sys.armour = R.int(1, 5); }
                S.push(sys);
            }
            if (kind === 'mindrider') { const ts = new C.ThoughtShield(); Object.assign(ts, { id: S.length, name: 'thoughtShield', displayName: 'TS', currentHealth: 10, criticals: [] }); S.push(ts); }
            if (R.chance(0.02)) delete S[0]; // a hole: Array#find visits it
        }
        return ship;
    };

    for (let i = 1; i <= nShips; i++) ships.push(makeShip(i));
    for (const ship of ships) makeHistory(R, ship, T);
    return { ships, game: { turn: T, thisplayer: R.pick([1, 2]), gamephase: 2 } };
}

function thrustersOf(ship: Any, dir?: number): Any[] {
    return ship.systems.filter((s: Any) => s && s.name === 'thruster' && (dir === undefined || s.direction == dir));
}

/** Pays a requirement out of the ship's thrusters: none, partly, in full or over. */
function pay(R: ReturnType<typeof createRandom>, ship: Any, req: Any[], how: string): Any[] {
    const assigned: Any[] = [];
    if (how === 'none' || ship.flight) {
        if (ship.flight && how !== 'none') assigned[0] = req[0];
        return assigned;
    }
    for (let slot = 0; slot <= 4; slot++) {
        let need = Number(req[slot]) || 0;
        if (need <= 0) continue;
        if (how === 'partial') need = R.int(0, need);
        if (how === 'over') need += R.int(1, 2);
        const pool = thrustersOf(ship, slot === 0 ? R.pick([1, 2]) : slot);
        if (!pool.length) continue;
        while (need > 0) {
            const t = R.pick(pool);
            const n = Math.min(need, R.int(1, 2));
            assigned[t.id] = (assigned[t.id] || 0) + n;
            need -= n;
        }
    }
    return assigned;
}

function turnReq(R: ReturnType<typeof createRandom>, right: boolean): Any[] {
    const c = R.int(1, 7);
    const req: Any[] = [c % 2, null, null, null, null];
    req[R.chance(0.85) ? 2 : 1] = Math.floor(c / 2);
    req[right ? (R.chance(0.85) ? 3 : 4) : (R.chance(0.85) ? 4 : 3)] = Math.floor(c / 2);
    return req;
}

function makeHistory(R: ReturnType<typeof createRandom>, ship: Any, T: number) {
    const rows = ship.movement;
    let pos = R.hex(10);
    let facing: Any = R.int(0, 5);
    let heading: Any = R.chance(ship.gravitic && ship.flight ? 0.3 : 0.75) ? facing : (facing + R.int(1, 5)) % 6;
    let speed: Any = R.pick([0, 1, 2, 3, 4, 5, 6, 8]);
    const row = (type: string, turn: number, extra: Any = {}) => {
        const r: Any = {
            id: R.int(1, 9999), type, position: { q: pos.q, r: pos.r }, xOffset: 0, yOffset: 0, facing, heading, speed,
            animating: false, animated: true, animationtics: 0, requiredThrust: [null, null, null, null, null], assignedThrust: [],
            commit: true, preturn: false, at_initiative: ship.fxIni, turn, forced: false, value: 0, ...extra
        };
        if (R.chance(0.03)) r.facing = String(r.facing);
        if (R.chance(0.03)) r.heading = String(r.heading);
        if (R.chance(0.02)) r.speed = String(r.speed);
        rows.push(r);
        return r;
    };
    if (R.chance(0.7)) row('start', 1, { position: { q: R.pick([-30, 30]), r: R.int(-5, 5) } });
    if (R.chance(0.9)) row('deploy', 1);
    // A ship flying straight, fast, on little engine thrust: the extended turn's natural customer.
    const straight = !ship.flight && R.chance(0.22);
    if (straight) {
        heading = facing; speed = R.int(5, 8); ship.turncost = 1; ship.agile = false;
        for (const s of ship.systems) if (s && s.name === 'engine') { s.output = R.pick([2, 3, 4]); s.fxOffline = false; s.destroyed = false; s.criticals = []; }
    }
    const owedArchetype = !ship.flight && !straight && R.chance(0.4);
    for (let t = Math.max(1, T - 2); t <= T; t++) {
        if (R.chance(0.12)) { speed += 1; row('speedchange', t, { preturn: true, forced: R.chance(0.5), value: R.pick([1, 2]), requiredThrust: [null, null, 2, null, null], assignedThrust: [] }); }
        const n = t === T ? R.int(0, 6) : R.int(1, 8);
        for (let k = 0; k < n; k++) {
            const type = straight ? R.pick(['move', 'move', 'move', 'slipleft']) : R.pick(ROW_TYPES);
            const right = type.endsWith('right') || type.endsWith('Right');
            const extra: Any = {};
            if (type === 'move' || type === 'slipleft' || type === 'slipright') { pos = { q: pos.q + R.pick([-1, 0, 1]), r: pos.r + R.pick([-1, 0, 1]) }; }
            else if (type === 'turnleft' || type === 'turnright') {
                const st = right ? 1 : -1;
                facing = (Number(facing) + st + 6) % 6; heading = (Number(heading) + st + 6) % 6;
                extra.requiredThrust = turnReq(R, right);
                extra.assignedThrust = pay(R, ship, extra.requiredThrust, R.pick(['full', 'full', 'over', 'partial', 'none']));
                extra.value = R.pick<Any>([0, 0, 0, 0, 'extendedTurn', 'anticipate', 'chargesnap', 'turnIntoPivot']);
            } else if (type === 'speedchange') {
                const acc = R.chance(0.6);
                speed = Math.max(0, Number(speed) + (acc ? 1 : -1));
                extra.value = acc ? 1 : 0;
                extra.requiredThrust = [null, acc ? null : R.int(1, 3), acc ? R.int(1, 3) : null, null, null];
                extra.assignedThrust = pay(R, ship, extra.requiredThrust, R.pick(['full', 'full', 'over', 'partial']));
            } else if (type === 'pivotleft' || type === 'pivotright') {
                facing = (Number(facing) + (right ? 1 : -1) + 6) % 6;
                extra.requiredThrust = [null, R.pick([null, 1]), R.pick([null, 1]), R.pick([null, 1]), R.pick([null, 1])];
                extra.assignedThrust = pay(R, ship, extra.requiredThrust, R.pick(['full', 'partial']));
            } else if (type === 'extendTurnLeft' || type === 'extendTurnRight') {
                extra.requiredThrust = turnReq(R, right);
                extra.assignedThrust = pay(R, ship, extra.requiredThrust, 'partial');
                extra.value = R.pick<Any>([JSON.stringify({ any: R.int(0, 1), rear: R.int(0, 3), side: R.int(0, 3) }), 0, 'garbage', '{"any":1}', { any: '2', rear: 1, side: 0 }, '{"any":-1,"rear":"x","side":2}']);
            } else if (type === 'extendTurnCancel') {
                extra.forced = true; extra.value = R.pick(['thrusters', 'thrust', 'engineShorted', 'other']);
            } else if (type === 'prefire' || type === 'gravity') {
                pos = { q: pos.q + R.pick([-2, -1, 1, 2]), r: pos.r + R.pick([-1, 0, 1]) };
            } else if (type === 'contract') {
                extra.value = R.pick([1, -1, 2]); extra.requiredThrust = [R.int(1, 3), null, null, null, null]; extra.assignedThrust = pay(R, ship, extra.requiredThrust, 'full');
            }
            row(type, t, extra);
        }
        if (owedArchetype && t === T - 1) {
            const right = R.chance(0.5);
            const req = turnReq(R, right);
            row(right ? 'extendTurnRight' : 'extendTurnLeft', t, {
                requiredThrust: req, assignedThrust: pay(R, ship, req, 'partial'),
                value: R.chance(0.8) ? JSON.stringify({ any: req[0] ? R.int(0, 1) : 0, rear: R.int(0, 2), side: R.int(1, 3) }) : R.pick<Any>([0, 'garbage'])
            });
        }
        if (owedArchetype && t === T) {
            const ending = R.pick(['none', 'none', 'none', 'cancel', 'completion', 'completionOpen']);
            if (ending === 'cancel') row('extendTurnCancel', t, { forced: true, value: R.pick(['thrusters', 'thrust', 'engineShorted', 'x']) });
            if (ending.startsWith('completion')) {
                const right = R.chance(0.5);
                const req = turnReq(R, right);
                row(right ? 'turnright' : 'turnleft', t, { requiredThrust: req, assignedThrust: pay(R, ship, req, 'full'), value: 'extendedTurn', commit: ending === 'completion' });
            }
        }
    }
    // The panel is open on an uncommitted last row.
    if (R.chance(straight ? 0.05 : 0.35) && rows.length && rows[rows.length - 1].commit) {
        const type = ship.mindrider && R.chance(0.6) ? 'contract' : R.pick(['turnleft', 'turnright', 'speedchange', 'extendTurnLeft', 'extendTurnRight', 'pivotleft', 'contract', 'roll']);
        const right = type.endsWith('right') || type.endsWith('Right');
        const req = type === 'speedchange' ? [null, null, R.int(1, 3), null, null] : type === 'contract' ? [2, null, null, null, null] : turnReq(R, right);
        row(type, T, { commit: false, requiredThrust: req, assignedThrust: pay(R, ship, req, R.pick(['none', 'partial', 'full'])), value: type === 'contract' ? 1 : 0 });
    }
    if (R.chance(0.02)) rows.length = 0;
    ship.fxPos = R.chance(0.1) ? R.hex(10) : rows.length ? rows[rows.length - 1].position : pos;
}

type Fixture = ReturnType<typeof makeFixture>;
interface Spec { seed: number; officers: boolean; webgl: boolean; hexagon: boolean; extras: boolean }

function makeCollaborators(fx: Fixture, spec: Spec, C: Ctors) {
    const logged = (name: string, impl: (...a: Any[]) => unknown) => function (...args: Any[]) { note(name, args); return impl(...args); };
    const crits = (s: Any) => (s && Array.isArray(s.criticals) ? s.criticals : []);
    const shipManager: Any = {
        systems: {
            isDestroyed: logged('systems.isDestroyed', (_ship: Any, s: Any) => !!(s && (s.destroyed || s.fxDead))),
            isEngineDestroyed: logged('systems.isEngineDestroyed', (ship: Any) => !!ship.fxEngineDead),
            getOutput: logged('systems.getOutput', (_ship: Any, s: Any) => (s.fxOffline ? 0 : s.output + (s.outputMod || 0))),
            getSystemListThrustBoosted: logged('systems.getSystemListThrustBoosted', (ship: Any) => (ship.systems || []).filter((s: Any) => s && s.thrustBoosted)),
            getSystemListByName: logged('systems.getSystemListByName', (ship: Any, name: string) => (ship.systems || []).filter((s: Any) => s && s.name === name)),
            getSystem: logged('systems.getSystem', (ship: Any, id: Any) => (ship.systems || []).find((s: Any) => s && s.id == id) || null)
        },
        criticals: {
            hasCritical: logged('criticals.hasCritical', (s: Any, name: string) => crits(s).filter((c: Any) => c.phpclass === name).length)
        },
        power: {
            isOffline: logged('power.isOffline', (_ship: Any, s: Any) => !!s.fxOffline),
            getBoost: logged('power.getBoost', (s: Any) => s.fxBoost || 0),
            isPowerless: logged('power.isPowerless', (ship: Any) => !!ship.fxPowerless)
        },
        isDestroyed: logged('shipManager.isDestroyed', (ship: Any) => !!ship.fxDestroyed),
        isAdrift: logged('shipManager.isAdrift', (ship: Any) => !!ship.fxAdrift),
        getIniativeOrder: logged('shipManager.getIniativeOrder', (ship: Any) => ship.fxIni),
        getTurnDeployed: logged('shipManager.getTurnDeployed', (ship: Any) => ship.fxDeploy),
        isArrivingReinforcement: logged('shipManager.isArrivingReinforcement', (ship: Any) => !!ship.fxReinf),
        getShipPosition: logged('shipManager.getShipPosition', (ship: Any) => (active.Offset ? new active.Offset(ship.fxPos) : { q: ship.fxPos.q, r: ship.fxPos.r }))
    };
    const gamedata: Any = {
        ...fx.game, ships: fx.ships,
        isTerrain: logged('gamedata.isTerrain', (size: Any, userid: Any) => size >= 5 || userid === -5),
        getShip: logged('gamedata.getShip', (id: Any) => fx.ships.find((s: Any) => s.id == id))
    };
    const officers = {
        redlineThrustBonus: logged('officers.redlineThrustBonus', (ship: Any) => ship.fxRedline),
        shuntThrust: logged('officers.shuntThrust', (ship: Any) => ship.fxShunt),
        canAnticipate: logged('officers.canAnticipate', (ship: Any) => ship.fxAnticipate)
    };
    const weaponManager = { canCombatTurn: logged('weaponManager.canCombatTurn', (ship: Any) => ship.fxCombatTurn) };
    const webglScene = { customEvent: logged('webglScene.customEvent', () => undefined) };
    const mineSweep = {
        hasLockedRows: logged('mineSweep.hasLockedRows', (ship: Any) => ship.fxLocked),
        isLastRowLocked: logged('mineSweep.isLastRowLocked', (ship: Any) => ship.fxLastLocked),
        isLastRowSweptStep: logged('mineSweep.isLastRowSweptStep', () => false)
    };
    const moveLock = { isLastRowLocked: logged('moveLock.isLastRowLocked', (ship: Any) => ship.fxMoveLock) };
    const consoleStub = { log: logged('console.log', () => undefined), trace: logged('console.trace', () => undefined) };
    const globals: Record<string, unknown> = { shipManager, gamedata, weaponManager, ThoughtShield: C.ThoughtShield };
    if (spec.officers) globals.officers = officers;
    if (spec.webgl) globals.webglScene = webglScene;
    if (spec.extras) { globals.mineSweep = mineSweep; globals.moveLock = moveLock; }
    return { globals, consoleStub };
}

const GLOBAL_KEYS = ['shipManager', 'gamedata', 'weaponManager', 'officers', 'webglScene', 'mineSweep', 'moveLock', 'ThoughtShield', 'hexagon', 'mathlib',
    'nebula', 'savedOrders', 'confirm', 'damageManager', 'fighterMissions'];

/** canThrustersPay / hasThrustersFor's requirements, in turn: each direction alone, a turn's any + rear + side, the lot, and nothing. */
const THRUSTER_REQS: number[][] = [[0, 2, 0, 0, 0], [0, 0, 2, 0, 0], [0, 0, 0, 2, 0], [0, 0, 0, 0, 2], [1, 0, 2, 2, 0], [1, 0, 2, 0, 2], [0, 1, 1, 1, 1],
    [0, 0, 6, 0, 0], [3, 0, 0, 0, 0], [0, 0, 0, 0, 0]];
let thrusterReqTurn = 0;

const MUTATING = new Set(['adjustTurnDelay', 'changeSpeed', 'updateAssignThrust', 'doneAssignThrust', 'cancelAssignThrustEvent', 'cancelAssignThrust', 'assignThrust',
    'wouldAcceptThrust', 'unAssignThrust', 'doTurn', 'doNormalTurn', 'doGraviticTurn', 'doBeginExtendedTurn', 'withoutLastMove', 'setExtendedTurn', 'canPayRequirement', 'canThrustersPay',
    'doCompleteExtendedTurn', 'doForcedExtendedTurnCancel', 'autoAssignThrust', 'revertAutoThrust']);

/** The methods under test: adjustTurnDelay to the end of the file, in legacy order. */
function myMethods(M: Any): string[] {
    const keys = Object.keys(M);
    return keys.slice(keys.indexOf('adjustTurnDelay')).filter((k) => typeof M[k] === 'function');
}

function runSteps(M: Any, fx: Fixture, spec: Spec, env: Env, G: Any) {
    thrusterReqTurn = 0; //each run walks THRUSTER_REQS from the start, whatever ran before it
    const R = createRandom(spec.seed * 7 + 3);
    const gd = G.gamedata;
    const ships = fx.ships;
    let T = fx.game.turn;
    const shipState = (ship: Any) => ({
        movement: ship.movement, ctd: ship.currentturndelay, dm: ship.deploymove, fd: ship.forwardDefense,
        sys: (ship.systems || []).map((s: Any) => s && [s.id, s.channeled, s.thrustwasted, s.autoCapacity, s.contraction, s.data, s.currentHealth, s.armour, s._armourBoost])
    });
    const step = (name: string, args: unknown[], edge = false) => {
        const out = capture(() => M[name](...args));
        env.log.push(['step', name, summarise(args), out, edge]);
        if (MUTATING.has(name) && args[0] && typeof args[0] === 'object' && Array.isArray((args[0] as Any).movement)) {
            env.log.push(['state', plain(shipState(args[0]), false)]);
        }
        return out;
    };
    const methods = myMethods(M);

    // Edge values: null / empty arguments, where most methods throw.
    const bare = () => ({ movement: [], systems: [], attached: {} });
    const oneRow = () => ({
        movement: [{ type: 'turnleft', turn: T, commit: false, requiredThrust: [1, 0, '1', null, 2], assignedThrust: [], speed: '3', facing: '1', heading: '1', position: { q: 0, r: 0 } }],
        systems: [], attached: {}
    });
    for (const m of methods) {
        for (const args of [[], [null], [undefined, undefined], [{}], [bare()], [bare(), true], [oneRow(), { id: 1, name: 'x', direction: '2', criticals: [] }],
            [oneRow(), 'main', true, true], [[1, null, '2', -1]], ['port'], [3], [{ type: 'extendTurnLeft', value: '{"any":1,"rear":2,"side":3}' }]]) step(m, args, true);
    }
    // A FirstThrustIgnored thruster with 1-3 points assigned this turn: unassigning from 1 leaves exactly 0, from 2 exactly 1 (`already - step == 1`).
    for (const n of [1, 2, 3]) {
        const ship = {
            movement: [{ type: 'move', turn: T, commit: false, requiredThrust: [null, null, null, null, null], assignedThrust: [undefined, n], speed: 2, facing: 0, heading: 0, position: { q: 0, r: 0 } }],
            systems: [{ id: 1, name: 'thruster', direction: 1, output: 3, criticals: [{ phpclass: 'FirstThrustIgnored', turn: T }] }], attached: {}
        };
        step('unAssignThrust', [ship, ship.systems[0]], true);
    }

    const readShip = (ship: Any, rowP: number) => {
        for (const m of ['getRemainingEngineThrust', 'hasNegativeThrust', 'getFullEngineThrust', 'getRemainingMovement', 'getUsedMovement', 'getSpeed', 'getLastCommitedMove',
            'getFirstMoveOfTurn', 'getPositionAtStartOfTurn', 'getPreviousLocation', 'isGoingSideways', 'isGoingBackwards', 'hasTurned', 'getExtendedTurnStart',
            'getOwedExtendedTurn', 'getExtendedTurnCancel', 'isExtendedTurnOutstanding', 'getExtendedTurnCancelReason', 'canCompleteExtendedTurn', 'getExtendedTurnStatus',
            'calculateCurrentTurndelay', 'isOutOfAlignment', 'isPivotedPort', 'isPivotedStbd']) step(m, [ship]);
        for (const right of [true, false]) for (const m of ['canTurn', 'canGraviticTurn', 'qualifiesForExtendedTurn', 'canBeginExtendedTurn', 'calculateRequiredThrust']) step(m, [ship, right]);
        step('canTurn', [ship, R.chance(0.5), true]);
        ship.movement.forEach((mv: Any, idx: number) => {
            if (!R.chance(rowP)) return;
            for (const m of ['isExtendedTurnStart', 'isExtendedTurnCompletion', 'isTurn']) step(m, [mv]);
            step('calculateAssignedThrust', [ship, mv, R.chance(0.5)]);
            step('calculateThrustStillReq', [ship, mv, R.chance(0.5)]);
            step('calculateTurndelay', [ship, mv, R.pick([mv.speed, mv.speed, 0, 3, '2'])]);
            step('calculateExtraThrustSpent', [ship, mv]);
            step('calculateTurndelayAtMove', [ship, idx]);
            step('calculateTurnSequenceExtraThrust', [ship, idx]);
            step('getExtendedTurnToggle', [ship, mv]);
            if (M.isExtendedTurnStart(mv) || R.chance(0.15)) {
                step('getExtendedTurnRemainder', [ship, mv]);
                step('getExtendedTurnStartPayment', [ship, mv]);
                step('getExtendedTurnCompletionRequirement', [ship, mv]);
            }
            step('getExtendedTurnCost', [mv.requiredThrust]);
            step('getExtendedTurnOwedTotal', [mv.requiredThrust]);
            step('getExtendedTurnRoles', [mv.requiredThrust]);
            step('getExtendedTurnMinimum', [R.int(0, 9)]);
        });
        if (ship.movement.length) step('getExtendedTurnToggle', [ship, ship.movement[ship.movement.length - 1]]);
        step('calculateTurndelayAtMove', [ship, R.pick([-1, ship.movement.length - 1])]);
        for (const type of FORBID_TYPES) if (R.chance(0.5)) step('extendedTurnForbids', [ship, type]);
        for (const t of [T - 1, T, T + 1, String(T - 1)]) { step('hasEngineShortedSince', [ship, t]); if (R.chance(0.4)) step('getPositionAtStartOfTurn', [ship, t]); }
        for (const sys of ship.systems) {
            if (!sys || (sys.name !== 'thruster' && R.chance(0.7))) continue;
            step('getAmountChanneledReal', [ship, sys, R.chance(0.5)]);
            step('countAmountChanneled', [ship, sys]);
            step('getAmountChanneled', [ship, sys]);
            step('getAmountWastedByCrits', [ship, sys]);
            if (sys.name === 'thruster') step('wouldAcceptThrust', [ship, sys]);
        }
        for (let k = 0; k < 4; k++) step('thrusterDirectionRequired', [ship, R.pick(DIRS), R.chance(0.5), R.chance(0.5)]);
        step('directionNoFromName', [R.pick(DIRS)]);
        step('getAttachedFacingOffset', [R.pick<Any>([1, 2, 3, 4, 31, 32, 41, 42, 0, 5, '3', '41', null])]);
        if (ship.movement.length && !ship.flight) step('canPayRequirement', [ship, R.chance(0.6) ? turnReq(R, R.chance(0.5)) : [R.int(0, 3), R.int(0, 2), R.int(0, 4), R.int(0, 3), R.int(0, 3)]]);
        if (ship.movement.length) {
            //the manoeuvre icons' thruster tests (canTurn, canSlip, canChangeSpeed...) - flights and OSATs too, which pay through no thruster.
            //Requirements from a fixed cycle, not R: drawing here would reshuffle every later step of the seed.
            const req = THRUSTER_REQS[thrusterReqTurn++ % THRUSTER_REQS.length]!.slice();
            step('canThrustersPay', [ship, req]);
            step('hasThrustersFor', [ship, req]);
        }
        if (ship.movement.length) step('withoutLastMove', [ship, R.chance(0.45) ? () => M.canTurn(ship, R.chance(0.5)) : R.chance(0.9) ? () => M.getRemainingEngineThrust(ship) : () => { throw new Error('inside'); }]);
    };

    const savedPhase = gd.gamephase, savedPlayer = gd.thisplayer;
    const readPass = () => {
        for (const phase of [2, 2, 3, -1, 1]) {
            gd.gamephase = phase;
            for (const ship of ships) { gd.thisplayer = R.chance(0.7) ? ship.userid : R.pick([1, 2, 3]); readShip(ship, phase === 2 ? 0.8 : 0.15); }
        }
        for (const player of [1, 2, 3]) { gd.thisplayer = player; step('getShipsNegativeThrust', []); }
        gd.turn = T + 1; for (const ship of ships) for (const m of ['getRemainingEngineThrust', 'getOwedExtendedTurn', 'isExtendedTurnOutstanding', 'getExtendedTurnStatus', 'getUsedMovement', 'hasTurned']) step(m, [ship]);
        gd.turn = T; gd.gamephase = savedPhase; gd.thisplayer = savedPlayer;
    };
    readPass();

    const pushRow = (ship: Any, type: string) => {
        const lm = ship.movement[ship.movement.length - 1] || { position: { q: 0, r: 0 }, facing: 0, heading: 0, speed: 2 };
        ship.movement.push({
            id: -1, type, position: type === 'move' ? { q: lm.position.q + 1, r: lm.position.r } : lm.position, xOffset: 0, yOffset: 0, facing: lm.facing, heading: lm.heading,
            speed: lm.speed, animating: false, animated: false, animationtics: 0, requiredThrust: [null, null, null, null, null], assignedThrust: [], commit: true,
            preturn: false, at_initiative: ship.fxIni, turn: gd.turn, forced: false, value: 0
        });
    };

    const nextTurn = () => {
        T += 1; gd.turn = T;
        for (const ship of ships) {
            // Uncommitted rows never survive a turn.
            for (let i = ship.movement.length - 1; i >= 0; i--) if (!ship.movement[i].commit) ship.movement.splice(i, 1);
            const thr = thrustersOf(ship);
            if (thr.length && R.chance(0.3)) R.pick(thr).destroyed = true;
            if (thr.length && R.chance(0.15)) for (const t of thr) if (R.chance(0.5)) t.destroyed = true;
            const engines = ship.systems.filter((s: Any) => s && s.name === 'engine');
            if (engines.length && R.chance(0.15)) (R.pick(engines) as Any).criticals.push({ phpclass: 'EngineShorted', turn: T });
            if (engines.length && R.chance(0.2)) for (const e of engines) e.output = R.pick([0, 1, 2]);
            if (R.chance(0.08)) pushRow(ship, 'speedchange'), Object.assign(ship.movement[ship.movement.length - 1], { preturn: true, value: 2 });
            for (const t of thr) t.channeled = 0;
        }
        readPass();
    };

    const nSteps = 320;
    for (let k = 0; k < nSteps; k++) {
        if (k === Math.floor(nSteps / 3) || k === Math.floor((2 * nSteps) / 3)) nextTurn();
        let ship = R.pick(ships);
        // Now and then, steer to a ship that can begin or complete an extended turn, or turn gravitically.
        if (R.chance(0.25)) {
            gd.gamephase = 2;
            const want = R.pick(['begin', 'complete', 'grav', 'pay', 'toggle']);
            for (const cand of ships) {
                gd.thisplayer = cand.userid;
                if (want === 'pay') {
                    // A panel left open (a contraction among them): pay it off and confirm.
                    const open = cand.movement[cand.movement.length - 1];
                    if (!open || open.commit) continue;
                    for (let n = R.int(1, 6); n > 0; n--) { const t = thrustersOf(cand); if (t.length) step('assignThrust', [cand, R.pick(t)]); }
                    step('doneAssignThrust', [cand]);
                    break;
                }
                if (want === 'toggle') {
                    // An affordable turn by a ship that also qualifies for an extended one: tick the box, maybe untick it.
                    const right = R.chance(0.5);
                    if ((step('qualifiesForExtendedTurn', [cand, right]) as Any).ok !== true || (step('canTurn', [cand, right]) as Any).ok !== true) continue;
                    step('doTurn', [cand, right]);
                    step('setExtendedTurn', [cand, true]);
                    if (R.chance(0.4)) step('setExtendedTurn', [cand, false]);
                    step(R.chance(0.7) ? 'doneAssignThrust' : 'cancelAssignThrust', [cand]);
                    break;
                }
                const right = R.chance(0.5);
                const out: Any = step(want === 'begin' ? 'canBeginExtendedTurn' : want === 'complete' ? 'canCompleteExtendedTurn' : 'canGraviticTurn', want === 'complete' ? [cand] : [cand, right]);
                if (out.ok === true) {
                    step(want === 'begin' ? 'doBeginExtendedTurn' : want === 'complete' ? 'doCompleteExtendedTurn' : 'doGraviticTurn', want === 'complete' ? [cand] : [cand, right]);
                    if (R.chance(0.6)) for (let n = R.int(1, 5); n > 0; n--) step(R.chance(0.7) ? 'assignThrust' : 'unAssignThrust', [cand, R.pick(thrustersOf(cand).concat(cand.systems.filter((s: Any) => s)))]);
                    if (want === 'begin' && R.chance(0.5)) step('setExtendedTurn', [cand, false]);
                    step(R.chance(0.75) ? 'doneAssignThrust' : 'cancelAssignThrust', [cand]);
                    break;
                }
            }
        }
        gd.gamephase = R.chance(0.88) ? 2 : R.pick<Any>([3, -1, 1, '2']);
        gd.thisplayer = R.chance(0.8) ? ship.userid : R.pick([1, 2, 3]);
        const last = ship.movement[ship.movement.length - 1];
        const thr = thrustersOf(ship);
        if (last && !last.commit && R.chance(0.85)) {
            const a = R.pick(['assign', 'assign', 'assign', 'assign', 'unassign', 'unassign', 'would', 'done', 'done', 'done', 'cancel', 'cancelEvent', 'update', 'setOn', 'setOff', 'auto', 'revert']);
            if (a === 'assign' || a === 'unassign' || a === 'would') {
                const sys = thr.length && R.chance(0.95) ? R.pick(thr) : R.pick(ship.systems.filter((s: Any) => s) as Any[]);
                if (sys) for (let n = R.int(1, 4); n > 0; n--) step(a === 'assign' ? 'assignThrust' : a === 'unassign' ? 'unAssignThrust' : 'wouldAcceptThrust', [ship, sys]);
            } else if (a === 'done') step('doneAssignThrust', [ship]);
            else if (a === 'cancel') step('cancelAssignThrust', [ship]);
            else if (a === 'cancelEvent') step('cancelAssignThrustEvent', [ship]);
            else if (a === 'update') step('updateAssignThrust', [ship]);
            else if (a === 'setOn') step('setExtendedTurn', [ship, true]);
            else if (a === 'setOff') step('setExtendedTurn', [ship, false]);
            else if (a === 'auto') step('autoAssignThrust', R.chance(0.5) ? [ship] : [ship, R.pick([0, 1, 2, 5, -1])]);
            else step('revertAutoThrust', [ship]);
            if (R.chance(0.3)) step('getExtendedTurnToggle', [ship, ship.movement[ship.movement.length - 1]]);
        } else {
            const a = R.pick(['speed', 'speed', 'turn', 'turn', 'turn', 'grav', 'normal', 'begin', 'begin', 'complete', 'complete', 'forced', 'forced', 'move', 'move', 'move', 'adjust', 'adjust', 'auto', 'revert', 'update', 'done', 'cancel']);
            if (a === 'speed') step('changeSpeed', [ship, R.chance(0.55)]);
            else if (a === 'turn') {
                step('doTurn', [ship, R.chance(0.5)]);
                const now = ship.movement[ship.movement.length - 1];
                // A plain turn on the panel: tick the Make Extended Turn box, sometimes untick it again.
                if (now && !now.commit && M.isTurn(now) && R.chance(0.9)) { step('setExtendedTurn', [ship, true]); if (R.chance(0.4)) step('setExtendedTurn', [ship, false]); }
            } else if (a === 'grav') step('doGraviticTurn', [ship, R.chance(0.5)]);
            else if (a === 'normal') step('doNormalTurn', R.chance(0.5) ? [ship, R.chance(0.5)] : [ship, R.chance(0.5), true]);
            else if (a === 'begin') step('doBeginExtendedTurn', [ship, R.chance(0.5)]);
            else if (a === 'complete') step('doCompleteExtendedTurn', [ship]);
            else if (a === 'forced') step('doForcedExtendedTurnCancel', [ship]);
            else if (a === 'move') { for (let n = R.int(1, 3); n > 0; n--) pushRow(ship, R.pick(['move', 'move', 'slipleft'])); env.log.push(['pushed', ship.id]); }
            else if (a === 'adjust') {
                if (R.chance(0.5)) ship.currentturndelay = 0;
                const s = R.int(0, 6);
                step('adjustTurnDelay', [ship, s, R.chance(0.6) ? s + 1 : R.int(0, 8)]);
            } else if (a === 'auto') step('autoAssignThrust', [ship]);
            else if (a === 'revert') step('revertAutoThrust', [ship]);
            else if (a === 'update') step('updateAssignThrust', [ship]);
            else if (a === 'done') step('doneAssignThrust', [ship]);
            else step('cancelAssignThrust', [ship]);
        }
        if (R.chance(0.15)) readShip(ship, 0.3);
    }
    gd.gamephase = 2;
    for (const ship of ships) { gd.thisplayer = ship.userid; readShip(ship, 0.3); }
}

interface Result { log: unknown[]; state: unknown }

function snapshot(fx: Fixture, M: Any) {
    return plain({ ships: fx.ships, blocked: M.extendedTurnBlockedTypes }, false);
}


function runTs(spec: Spec): Result {
    const env: Env = { log: [], Offset: null };
    active = env;
    const C = makeCtors();
    const fx = makeFixture(spec.seed, C);
    const { globals, consoleStub } = makeCollaborators(fx, spec, C);
    const w = window as Any;
    const g = globalThis as Any;
    const saved = new Map<string, PropertyDescriptor | undefined>();
    for (const k of GLOBAL_KEYS) { saved.set('w:' + k, Object.getOwnPropertyDescriptor(w, k)); saved.set('g:' + k, Object.getOwnPropertyDescriptor(g, k)); }
    const savedLog = console.log, savedTrace = console.trace;
    try {
        for (const k of GLOBAL_KEYS) {
            for (const obj of [w, g]) {
                if (k in globals) Object.defineProperty(obj, k, { value: globals[k], configurable: true, writable: true, enumerable: true });
                else delete obj[k];
            }
        }
        console.log = consoleStub.log as Any;
        console.trace = consoleStub.trace as Any;
        loadPortedFiles(['client/mathlib.js', ...(spec.hexagon ? ['client/model/hexagon/Cube.js', 'client/model/hexagon/Offset.js'] : []), 'client/movement.js'], window);
        env.Offset = spec.hexagon ? w.hexagon.Offset : null;
        const M = w.shipManager.movement;
        testedMethods = myMethods(M);
        runSteps(M, fx, spec, env, w);
        return { log: env.log, state: snapshot(fx, M) };
    } finally {
        console.log = savedLog;
        console.trace = savedTrace;
        for (const k of GLOBAL_KEYS) {
            for (const [obj, tag] of [[w, 'w:'], [g, 'g:']] as const) {
                const d = saved.get(tag + k);
                if (d) Object.defineProperty(obj, k, d); else delete obj[k];
            }
        }
    }
}

const SPECS: Spec[] = Array.from({ length: Number(process.env.MOVC_N || 40) }, (_, i) => ({
    seed: 7001 + i * 41, officers: i % 3 !== 2, webgl: i % 4 !== 3, hexagon: i % 5 !== 4, extras: i % 2 === 0
}));

const allLog: Any[] = [];
let testedMethods: string[] = [];

const KNOWN_THROWS = ['ReferenceError: webglScene is not defined', 'ReferenceError: hexagon is not defined', 'ReferenceError: last is not defined',
    "TypeError: Cannot read properties of undefined (reading 'customEvent')"];

describe('client/movement.js (shipManager.movement), adjustTurnDelay to the end', () => {
    it('every seed: results, call logs, rows and final fixture state', async () => {
        // A seed's result is megabytes: each seed is recorded as its log length and a digest of the whole result.
        let first: Any = null;
        const lines = SPECS.map((spec) => {
            const ts = runTs(spec);
            if (spec === SPECS[0]) first = ts;
            for (const e of ts.log as Any[]) allLog.push(e);
            const line = { seed: spec.seed, log: ts.log.length, sha256: sha256Of(ts) };
            return line;
        });
        await expectRecorded(lines, 'movement.thrust.seeds');
        // Seed 1 written out (its log as far as ~100 KB, the rest as a digest), so a change shows as a readable diff.
        await expectRecordedForAll('movement.thrust.firstSeed', first.log, (e) => e, 200);
        await expectRecorded({ state: first.state }, 'movement.thrust.firstSeedState');
    });

    it('guards: every method is called often, reaches several answers, and mostly does not throw', () => {
        const steps = allLog.filter((e) => e[0] === 'step' && !e[4]);
        const stats = new Map<string, { n: number; t: number; f: number; threw: number; values: Set<string> }>();
        for (const e of steps) {
            const st = stats.get(e[1]) ?? { n: 0, t: 0, f: 0, threw: 0, values: new Set<string>() };
            st.n++;
            if ('threw' in e[3]) { if (!KNOWN_THROWS.includes(e[3].threw)) st.threw++; }
            else {
                if (e[3].ok === true) st.t++;
                if (e[3].ok === false) st.f++;
                st.values.add(JSON.stringify(e[3].ok ?? null).slice(0, 400));
            }
            stats.set(e[1], st);
        }
        if (process.env.MOVC_STATS) {
            console.info([...stats].map(([m, s]) => `${m} n=${s.n} t=${s.t} f=${s.f} threw=${s.threw} vals=${s.values.size}`).join('\n'));
            const msgs = new Map<string, number>();
            for (const e of steps) if ('threw' in e[3]) { const k = `${e[1]}: ${e[3].threw}`; msgs.set(k, (msgs.get(k) ?? 0) + 1); }
            console.info([...msgs].sort((x, y) => y[1] - x[1]).slice(0, 40).map(([k, n]) => `THROW ${n} ${k}`).join('\n'));
        }
        const mine = testedMethods;
        expect(mine.length).toBe(78);
        const RARE: Record<string, number> = { doGraviticTurn: 100, doNormalTurn: 150, adjustTurnDelay: 150, cancelAssignThrustEvent: 60, revertAutoThrust: 150, setExtendedTurn: 150,
            doBeginExtendedTurn: 200, doCompleteExtendedTurn: 200, doForcedExtendedTurnCancel: 200, changeSpeed: 200, doTurn: 300, updateAssignThrust: 150, cancelAssignThrust: 150,
            doneAssignThrust: 300, autoAssignThrust: 150, getShipsNegativeThrust: 300, unAssignThrust: 400 };
        for (const m of mine) expect.soft(stats.get(m)?.n ?? 0, `${m} calls`).toBeGreaterThanOrEqual(RARE[m] ?? 1000);
        const BOOLEAN = ['hasNegativeThrust', 'wouldAcceptThrust', 'isGoingBackwards', 'hasTurned', 'canTurn', 'canGraviticTurn', 'isExtendedTurnStart', 'isExtendedTurnCompletion',
            'isExtendedTurnOutstanding', 'extendedTurnForbids', 'qualifiesForExtendedTurn', 'canBeginExtendedTurn', 'hasEngineShortedSince', 'canPayRequirement', 'canThrustersPay', 'hasThrustersFor', 'canCompleteExtendedTurn',
            'isTurn', 'isOutOfAlignment', 'isPivotedPort', 'isPivotedStbd', 'assignThrust', 'unAssignThrust', 'doBeginExtendedTurn', 'setExtendedTurn', 'doCompleteExtendedTurn',
            'doForcedExtendedTurnCancel'];
        for (const m of BOOLEAN) {
            expect.soft(stats.get(m)!.t, `${m} true`).toBeGreaterThanOrEqual(m.startsWith('do') || m === 'setExtendedTurn' ? 10 : 30);
            expect.soft(stats.get(m)!.f, `${m} false`).toBeGreaterThanOrEqual(30);
        }
        // isGoingSideways answers true or undefined, never false.
        expect.soft(stats.get('isGoingSideways')!.t, 'isGoingSideways true').toBeGreaterThanOrEqual(30);
        const VOID = ['adjustTurnDelay', 'changeSpeed', 'updateAssignThrust', 'doneAssignThrust', 'cancelAssignThrustEvent', 'cancelAssignThrust', 'doTurn', 'doNormalTurn',
            'doGraviticTurn', 'autoAssignThrust', 'revertAutoThrust', 'isGoingSideways'];
        for (const m of mine.filter((x) => !BOOLEAN.includes(x) && !VOID.includes(x))) {
            expect.soft(stats.get(m)!.values.size, `${m} distinct answers`).toBeGreaterThanOrEqual(m === 'getAmountWastedByCrits' ? 2 : 3);
        }
        const THROWY: Record<string, number> = { revertAutoThrust: 0.3, cancelAssignThrust: 0.3, cancelAssignThrustEvent: 0.3, adjustTurnDelay: 0.3, getPositionAtStartOfTurn: 0.25, getPreviousLocation: 0.25 };
        for (const m of mine) {
            const st = stats.get(m)!;
            expect.soft(st.threw / st.n, `${m} throw rate`).toBeLessThan(THROWY[m] ?? 0.1);
        }
        // Named rare branches.
        const okOf = (m: string) => steps.filter((e) => e[1] === m && 'ok' in e[3]).map((e) => e[3].ok);
        const threwOf = (m: string, msg: string) => steps.filter((e) => e[1] === m && 'threw' in e[3] && e[3].threw.includes(msg)).length;
        for (const text of ['Making Extended Turn (Starboard)', 'Making Extended Turn (Port)', 'Thrusters Lost', 'Not Enough Thrust', 'Engine Shorted', 'Cannot Be Completed']) {
            expect.soft(okOf('getExtendedTurnStatus').filter((v) => v && String(v.text).includes(text)).length, text).toBeGreaterThanOrEqual(10);
        }
        for (const reason of ['engineShorted', 'thrust', 'thrusters', null]) {
            expect.soft(okOf('getExtendedTurnCancelReason').filter((v) => v === reason).length, `cancel reason ${reason}`).toBeGreaterThanOrEqual(20);
        }
        const states = allLog.filter((e) => e[0] === 'state').map((e) => JSON.stringify(e[1]));
        for (const reason of ['thrusters', 'thrust', 'engineShorted']) {
            expect.soft(states.filter((s) => s.includes(`"type":"extendTurnCancel"`) && s.includes(`"forced":true,"value":"${reason}"`)).length, `forced cancel ${reason}`).toBeGreaterThanOrEqual(3);
        }
        expect.soft(okOf('getExtendedTurnToggle').filter((v) => v && v.checked === true && v.enabled === true).length, 'toggle on, untickable').toBeGreaterThanOrEqual(5);
        expect.soft(okOf('getExtendedTurnToggle').filter((v) => v && v.checked === true && v.enabled === false).length, 'toggle on, locked').toBeGreaterThanOrEqual(10);
        expect.soft(okOf('getExtendedTurnToggle').filter((v) => v && v.checked === false).length, 'toggle off').toBeGreaterThanOrEqual(10);
        expect.soft(okOf('getExtendedTurnStartPayment').filter((v) => v.valid === true).length, 'payment valid').toBeGreaterThanOrEqual(20);
        expect.soft(okOf('getExtendedTurnStartPayment').filter((v) => v.valid === false).length, 'payment invalid').toBeGreaterThanOrEqual(20);
        expect.soft(okOf('getRemainingEngineThrust').filter((v) => typeof v === 'number' && v < 0).length, 'negative thrust').toBeGreaterThanOrEqual(30);
        expect.soft(okOf('getShipsNegativeThrust').filter((v) => v.length > 0).length, 'ships with negative thrust').toBeGreaterThanOrEqual(10);
        expect.soft(okOf('calculateCurrentTurndelay').filter((v) => v > 0).length, 'turn delay').toBeGreaterThanOrEqual(100);
        expect.soft(okOf('calculateTurndelay').filter((v) => v > 0).length, 'turn delay of a row').toBeGreaterThanOrEqual(100);
        expect.soft(okOf('calculateExtraThrustSpent').filter((v) => v > 0).length, 'overthrust').toBeGreaterThanOrEqual(50);
        for (const d of [1, 2, 3, 4]) expect.soft(okOf('thrusterDirectionRequired').filter((v) => v === d).length, `direction ${d}`).toBeGreaterThanOrEqual(30);
        expect.soft(threwOf('adjustTurnDelay', 'last is not defined'), 'adjustTurnDelay `last`').toBeGreaterThanOrEqual(5);
        expect.soft(steps.filter((e) => 'threw' in e[3] && e[3].threw === 'ReferenceError: hexagon is not defined').length, 'no hexagon').toBeGreaterThanOrEqual(20);
        expect.soft(steps.filter((e) => 'threw' in e[3] && e[3].threw === 'ReferenceError: webglScene is not defined').length, 'no webglScene (bare)').toBeGreaterThanOrEqual(5);
        expect.soft(steps.filter((e) => 'threw' in e[3] && e[3].threw.includes("reading 'customEvent'")).length, 'no webglScene (window.)').toBeGreaterThanOrEqual(10);
        expect.soft(threwOf('revertAutoThrust', 'Thruster not found') + threwOf('cancelAssignThrust', 'Thruster not found'), 'Thruster not found').toBeGreaterThanOrEqual(3);
        for (const ev of ['webglScene.customEvent', 'officers.redlineThrustBonus', 'officers.shuntThrust', 'officers.canAnticipate', 'weaponManager.canCombatTurn',
            'mineSweep.hasLockedRows', 'mineSweep.isLastRowLocked', 'power.getBoost', 'shipManager.getShipPosition', 'console.trace', 'systems.getSystem']) {
            expect.soft(allLog.filter((e) => e[0] === ev).length, ev).toBeGreaterThanOrEqual(5);
        }
        const events = allLog.filter((e) => e[0] === 'webglScene.customEvent').map((e) => JSON.stringify(e[1][0]));
        for (const name of ['AssignThrust', 'ShipMovementChanged', 'SystemDataChanged']) expect.soft(events.filter((x) => x === `"${name}"`).length, `event ${name}`).toBeGreaterThanOrEqual(name === 'SystemDataChanged' ? 2 : 20);
        const pushedTypes = (type: string) => states.filter((s) => s.includes(`"id":-1,"type":"${type}"`)).length;
        for (const type of ['speedchange', 'turnleft', 'turnright', 'extendTurnLeft', 'extendTurnRight', 'extendTurnCancel']) expect.soft(pushedTypes(type), `row ${type} added`).toBeGreaterThanOrEqual(10);
        expect.soft(states.filter((s) => s.includes('"value":"extendedTurn"') && s.includes('"id":-1')).length, 'completion added').toBeGreaterThanOrEqual(10);
    });
});
