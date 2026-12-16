/**
 * Recorded results (data/recorded/movement.orders.*.json, recorded while still compared with the frozen legacy client,
 * so they hold what legacy answered) for client/movement.js (window.shipManager.movement), first part - from getTurnCost to
 * isFiringPhaseMove: turn/speed costs and crew/quartermaster turn delay, attachment blocks, deployment,
 * readiness, deleting moves, jinking, rolls, moves, jump vortices and jump-out, detach, slips, base
 * rotation and pivots. (Two sibling files cover the rest of the namespace.)
 *
 * movement.js is loaded for real, and its self-calls (shipManager.movement.X) go to the real namespace
 * under test, the methods outside this file's range included. hexagon.Offset/Cube and
 * mathlib are the real implementations (the TS port). Everything else movement.js talks to is still legacy and is a small hand-written stub, answering from fields on the seeded fixture and logging every call: the other
 * shipManager parts (systems, criticals, power, isDestroyed, isAdrift, getTurnDeployed, getShipPosition,
 * getIniativeOrder, isArrivingReinforcement), gamedata, officers, fighterMissions, nebula, moveLock,
 * mineSweep, weaponManager, webglScene, confirm, savedOrders and console.
 *
 * hexagon and weaponManager are present or absent per scenario: legacy reads them as bare names and
 * throws a ReferenceError when they are missing; the port must throw the same. webglScene and the
 * optional collaborators (officers, fighterMissions, nebula, moveLock, mineSweep, gamedata.isJumpGate)
 * vary too.
 *
 * Each run builds its own copy of the fixture from the seed; results (including thrown errors),
 * call logs (with the touched ship's movement rows after every mutating step) and the fixture state
 * afterwards are recorded (per seed, a log length and a digest).
 */
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { Offset as TsOffset } from '../../source/public/client-ts/model/hexagon/Offset';
import { Cube as TsCube } from '../../source/public/client-ts/model/hexagon/Cube';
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

/** Results: game objects (anything with id and name) by id, everything else in full. */
function digest(value: unknown, depth = 0): unknown {
    if (depth > 8) return '…';
    if (value === null || typeof value !== 'object') return typeof value === 'function' ? `fn:${(value as Any).name}` : value;
    if (Array.isArray(value)) return value.map((v) => digest(v, depth + 1));
    const v = value as Any;
    if (v.id !== undefined && v.name !== undefined) return `#${typeof v.id}:${v.id}`;
    const out: Record<string, unknown> = {};
    const proto = Object.getPrototypeOf(v);
    if (proto && proto.constructor && proto.constructor.name && proto.constructor.name !== 'Object') out.__class = proto.constructor.name;
    for (const k of Object.keys(v)) out[k] = digest(v[k], depth + 1);
    return out;
}

// Odd-r offset neighbours, the same table as hexagon.Offset (used only to lay out the fixture's paths).
const NB = [[[1, 0], [1, -1], [0, -1], [-1, 0], [0, 1], [1, 1]], [[1, 0], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1]]];
const neighbour = (p: { q: number; r: number }, d: number) => { const n = NB[p.r & 1]![((d % 6) + 6) % 6]!; return { q: p.q + n[0]!, r: p.r + n[1]! }; };
const hexAdd = (f: number, a: number) => (((f + a) % 6) + 6) % 6;

const TURN_TYPES = ['move', 'move', 'move', 'move', 'slipleft', 'slipright', 'speedchange', 'speedchange', 'turnleft', 'turnright', 'pivotleft', 'pivotright',
    'isPivotingLeft', 'isPivotingRight', 'roll', 'isRolling', 'isRolled', 'jink', 'jink', 'evade', 'detach', 'attached', 'jumpout', 'contract', 'redline',
    'extendTurnLeft', 'deploy', 'rotateLeft'];

interface Spec {
    seed: number; hexagon: boolean; weaponManager: boolean; webgl: boolean; officers: boolean; extras: boolean; jumpGate: boolean; nebulaActive: boolean;
}

function makeFixture(spec: Spec) {
    const R = createRandom(spec.seed);
    const turn = R.chance(0.15) ? 1 : R.int(2, 6);
    let rid = 1000;

    const row = (type: string, t: Any, pos: Any, facing: Any, heading: Any, speed: Any, extra: Any = {}): Any => ({
        // An unsaved row's id is -1, sometimes 0 (hasCommittedJumpOut's `> 0`).
        id: R.chance(0.6) ? rid++ : rid % 7 === 0 ? 0 : -1, type, position: { q: pos.q, r: pos.r }, xOffset: R.pick([0, 0, 0, 3]), yOffset: R.pick([0, 0, 0, -2]),
        facing, heading, speed, animating: false, animated: true, animationtics: 0,
        requiredThrust: [null, null, null, null, null], assignedThrust: [], commit: true, preturn: false, at_initiative: R.int(1, 5),
        turn: t, forced: false, value: 0, ...extra
    });

    const makeSystems = (ship: Any) => {
        const S: Any[] = [];
        if (ship.flight) {
            const n = R.int(1, 4);
            for (let f = 1; f <= n; f++) {
                const subs: Any[] = [];
                if (R.chance(0.25)) subs.push(jumpEngine(200 + f * 10));
                if (R.chance(0.3)) subs.push({ id: 200 + f * 10 + 1, name: 'weapon' });
                S.push({
                    id: f, name: 'fighter', systems: subs,
                    criticals: f === 1 && R.chance(0.6) ? [{ phpclass: R.pick(['Uncontrolled', 'Uncontrolled', 'Other']), turn: R.pick([turn - 1, turn - 1, turn, String(turn - 1)]) }] : R.pick([[], undefined])
                });
            }
            return S;
        }
        let tid = 1;
        for (const dir of [1, 2, 3, 4]) {
            for (let k = R.pick([1, 1, 1, 2, 0]); k > 0; k--) {
                S.push({
                    id: tid++, name: 'thruster', displayName: 'Thruster', direction: R.chance(0.05) ? String(dir) : dir, output: R.pick([1, 2, 3, 3, 4, 5]),
                    destroyed: R.chance(0.08), thrustwasted: R.pick([0, 0, 0, 1]), criticals: R.chance(0.1) ? [{ phpclass: R.pick(['HalfEfficiency', 'FirstThrustIgnored', 'swtargetheld']) }] : []
                });
            }
        }
        for (let k = R.pick([1, 1, 1, 2, 0]); k > 0; k--) {
            S.push({ id: 20 + k, name: 'engine', output: R.pick([0, 2, 4, 6, 8, 10, 12]), destroyed: R.chance(0.06), criticals: R.chance(0.08) ? [{ phpclass: 'swtargetheld' }] : [] });
        }
        if (R.chance(0.25)) S.push({ id: 30, name: 'weapon', thrustPerBoost: R.pick([1, 2]), fxBoost: R.pick([0, 1, 2]), fxOffline: R.chance(0.2), destroyed: R.chance(0.1), criticals: [] });
        if (R.chance(0.35)) S.push(jumpEngine(31));
        if (R.chance(0.1)) S.push(jumpEngine(32));
        if (R.chance(0.12)) S.push({ id: 33, name: 'engine', contraction: R.int(0, 5), data: {}, criticals: [], output: 2 });
        return S;
    };
    function jumpEngine(id: number): Any {
        const je: Any = { id, name: 'jumpEngine', criticals: [], destroyed: R.chance(0.1), fxBoost: R.pick([0, 0, 1, 2]) };
        // A gate's or modern engine passes all three; a legacy one has one of them missing or zero.
        const kind = R.pick(['modern', 'modern', 'noBallistic', 'noHex', 'range0', 'rangeUndef', 'rangeStr']);
        if (kind !== 'noBallistic') je.ballistic = R.pick([true, 1]);
        if (kind !== 'noHex') je.hextarget = true;
        je.range = kind === 'range0' ? 0 : kind === 'rangeUndef' ? undefined : kind === 'rangeStr' ? '10' : R.pick([5, 15]);
        if (R.chance(0.4)) { const b = R.chance(0.5); je.isJumpBoost = function isJumpBoost() { note('je.isJumpBoost', []); return b; }; }
        if (R.chance(0.4)) je.ancientJump = true;
        if (R.chance(0.3)) je.walkerJump = true;
        return je;
    }

    const nShips = R.int(6, 10);
    const ships: Any[] = [];
    for (let i = 1; i <= nShips; i++) {
        const flight = R.chance(0.25);
        const base = !flight && R.chance(0.15);
        const ship: Any = {
            id: R.chance(0.1) ? String(i) : i, name: `Ship ${i}`, userid: R.pick([1, 1, 2, 3]), flight: flight ? R.pick<Any>([true, true, 1]) : R.pick<Any>([false, undefined]),
            base, osat: !flight && !base && R.chance(0.06), mine: R.chance(0.04), agile: flight || R.chance(0.3), gravitic: R.chance(0.15),
            nonRotating: base && R.chance(0.3), submarine: R.chance(0.04),
            shipSizeClass: flight ? -1 : base ? 3 : R.pick([0, 1, 2, 3, 3]),
            turncost: R.pick<Any>([0.33, 0.5, 0.66, 1, 1, 1.5, 0]), turndelaycost: R.pick<Any>([0.33, 0.5, 1, 1, 1.5, 0]),
            accelcost: R.pick<Any>([1, 2, 3, 0.75, 1.5, 2.25, '2', undefined, 'x']), pivotcost: R.pick([1, 2, 3, 4]), rollcost: R.pick([1, 2, 3, 6]),
            jinkinglimit: R.pick([0, 0, 1, 2, 4, 6]), freethrust: R.pick([0, 1, 4, 8, 12]),
            attached: {}, detached: false,
            fxDestroyed: R.chance(0.06), fxAdrift: R.chance(0.05), fxEngineDead: R.chance(0.05), fxDeploy: R.pick([turn - 1, turn, turn, turn + 1, 1]),
            fxIni: R.int(1, 9), fxArriving: R.chance(0.2), fxFreeJinks: R.pick([0, 0, 1, 2]), fxRedline: R.pick([0, 0, 2]), fxShunt: R.pick([0, 0, 1]),
            fxCPAdj: R.pick([0, 0, -1, 2]), fxMayRedline: R.chance(0.3), fxScout: R.chance(0.2), fxJinkMult: R.pick([1, 2, 2, 3]), fxLocked: R.chance(0.06),
            fxProtect: R.chance(0.15), fxSwept: R.chance(0.05), fxSweptStep: R.chance(0.06), fxCanCombatTurn: R.chance(0.6)
        };
        if (R.chance(0.15)) ship.dockedLCVs = R.pick<Any>([1, 2, '3', 'x', 0]);
        if (R.chance(0.2)) ship.crewTurnDelayMod = R.pick<Any>([1, 2, -1, -2, '-1', 'x']);
        if (R.chance(0.2)) ship.turnDelayPenalty = R.pick<Any>([10, 10, 20, '10', 'x', 0]);
        if (flight && R.chance(0.4)) ship.remoteControl = true;
        if (R.chance(0.3)) ship.arrivalVia = R.pick<Any>([null, undefined, 'self', 'other', 'other', 'opener', 'opener']);
        ship.systems = makeSystems(ship);

        // A path: the start row (last turn), a few earlier moves, then this turn's rows.
        const moves: Any[] = [];
        let pos = { q: R.int(-6, 6), r: R.int(-6, 6) };
        let heading = R.int(0, 5), facing = R.chance(0.7) ? heading : R.int(0, 5);
        let speed = base ? 0 : R.pick([0, 1, 2, 3, 4, 5, 6, 8]);
        const strFace = R.chance(0.05);
        const face = (f: number): Any => (strFace ? String(f) : f);
        moves.push(row(R.chance(0.85) ? 'start' : 'deploy', turn - 1, pos, face(facing), face(heading), speed, { id: rid++ }));
        moves.push(row(base ? 'speedchange' : 'move', turn - 1, pos, face(facing), face(heading), speed, base ? { value: R.pick<Any>([-1, 1, 1, -1, 0, '1']) } : {}));
        for (let k = R.int(0, 2); k > 0; k--) { pos = neighbour(pos, heading); moves.push(row('move', turn - 1, pos, face(facing), face(heading), speed)); }
        if (R.chance(0.3)) moves.push(row('start', turn, pos, face(facing), face(heading), speed, { preturn: true }));
        const nNow = R.pick([0, 0, 1, 2, 3, 4, 5, 6, 8]);
        for (let k = 0; k < nNow; k++) {
            const type = flight && R.chance(0.2) ? R.pick(['pivotleft', 'pivotright']) : R.pick(TURN_TYPES);
            const extra: Any = {};
            if (type === 'move') pos = neighbour(pos, heading);
            else if (type === 'slipleft' || type === 'slipright') pos = neighbour(pos, hexAdd(heading, type === 'slipright' ? 1 : -1));
            else if (type === 'speedchange') { const acc = R.chance(0.6) ? 1 : 0; speed = Math.max(0, speed + (acc ? 1 : -1)); extra.value = acc; if (R.chance(0.15)) { extra.preturn = true; extra.value = R.int(1, 3); } }
            else if (type === 'turnleft' || type === 'turnright') { heading = hexAdd(heading, type === 'turnright' ? 1 : -1); facing = hexAdd(facing, type === 'turnright' ? 1 : -1); if (R.chance(0.15)) extra.value = 'anticipate'; }
            else if (type === 'pivotleft' || type === 'pivotright') { facing = hexAdd(facing, type === 'pivotright' ? 1 : -1); extra.value = flight && R.chance(0.6) ? 'combatpivot' : R.pick<Any>([0, 0, 'combatpivot', 'turnIntoPivot']); }
            else if (type === 'isPivotingLeft' || type === 'isPivotingRight' || type === 'isRolling' || type === 'isRolled') extra.preturn = true;
            else if (type === 'roll') extra.value = R.pick<Any>([0, 'thisTurn', 'emergencyRoll', 0]);
            else if (type === 'jink') { extra.value = R.pick([1, 1, 2]); extra.forced = R.chance(0.25); extra.assignedThrust = flight ? [R.pick([0, 1, 1, 2])] : []; }
            else if (type === 'contract') extra.value = R.int(1, 3);
            if (R.chance(0.12)) extra.forced = true;
            if (R.chance(0.15) && type !== 'move') {
                extra.commit = false;
                const req = [null, null, null, null, null] as Any[];
                req[R.int(0, 4)] = R.int(1, 3);
                extra.requiredThrust = req;
                const as: Any[] = [];
                if (!flight && R.chance(0.6)) { const thr = ship.systems.filter((s: Any) => s.name === 'thruster'); if (thr.length) as[R.pick<Any>(thr).id] = R.int(1, 2); }
                if (!flight && R.chance(0.2)) as[19] = 1; // a thruster that does not exist
                extra.assignedThrust = as;
            }
            moves.push(row(type, R.chance(0.08) ? String(turn) : turn, pos, face(facing), face(heading), speed, extra));
        }
        if (R.chance(0.04)) moves.length = 0;
        ship.movement = moves;
        if (base && R.chance(0.8)) ship.deploymove = R.chance(0.5) ? moves[0] : row('deploy', turn, pos, facing, heading, 0);
        else if (R.chance(0.3)) ship.deploymove = row('deploy', turn, pos, facing, heading, speed);
        ships.push(ship);
    }

    // Attachments: hosts carry hasAttached (some unknown ids, flights and bigger ships), units attached to a host.
    for (const ship of ships) {
        if (R.chance(0.3)) {
            const ha: Any = {};
            for (let k = R.int(1, 3); k > 0; k--) ha[R.chance(0.15) ? 999 : R.pick(ships).id] = true;
            ship.hasAttached = R.chance(0.1) ? {} : ha;
        }
        if (R.chance(0.18)) {
            const host = R.pick(ships);
            if (host !== ship) {
                ship.attached = { [host.id]: true };
                ship.detached = R.chance(0.3);
                if (R.chance(0.5)) ship.movement.push(row('attached', turn, ship.movement.length ? ship.movement[ship.movement.length - 1].position : { q: 0, r: 0 }, 0, 0, 0));
            }
        }
        if (ship.arrivalVia === 'self') ship.arrivalVia = ship.id;
        else if (ship.arrivalVia === 'other') ship.arrivalVia = R.pick(ships).id;
        else if (ship.arrivalVia === 'opener') {
            const openers = ships.filter((s: Any) => s !== ship && subSystems(s).some((x: Any) => x && x.name === 'jumpEngine'));
            ship.arrivalVia = openers.length ? R.pick(openers).id : null;
        }
    }

    // Vortices: entrances placed on ships' hexes, facing so the last step enters them (mostly), and exits for arrivals.
    const units: Any[] = [];
    let vid = 900;
    const lastPos = (s: Any) => (s.movement.length ? s.movement[s.movement.length - 1].position : null);
    const entryDir = (s: Any) => {
        const m = s.movement;
        for (let i = m.length - 1; i > 0; i--) {
            const a = m[i - 1].position, b = m[m.length - 1].position;
            if (a.q === b.q && a.r === b.r) continue;
            for (let d = 0; d < 6; d++) { const n = neighbour(a, d); if (n.q === b.q && n.r === b.r) return d; }
            return null;
        }
        return null;
    };
    for (const ship of ships) {
        if (!R.chance(0.6) || !lastPos(ship)) continue;
        const d = entryDir(ship);
        const f = d !== null && R.chance(0.85) ? hexAdd(d, 3) : R.int(0, 5);
        const v: Any = {
            id: vid++, name: 'Jump Point', phpclass: 'SpawnJumpPoint', userid: -5, shipSizeClass: 5, attached: {},
            spawned: R.pick<Any>([undefined, -1, turn - 1, turn, turn + 1]), removed: R.chance(0.15), removedTurn: R.pick<Any>([null, turn, turn + 1]),
            vortexHolderId: R.pick(ships).id,
            movement: R.chance(0.08) ? [] : [row('deploy', turn - 1, lastPos(ship), R.chance(0.1) ? String(f) : f, f, 0, { id: rid++ })]
        };
        units.push(v);
    }
    for (let k = R.int(0, 4); k > 0; k--) {
        const holder = R.pick(ships);
        units.push({
            id: vid++, name: 'Exit', phpclass: R.pick(['SpawnJumpPointExit', 'SpawnJumpPointExit', 'SpawnJumpPointPhaseIn']), userid: -5, shipSizeClass: 5, attached: {},
            spawned: R.pick<Any>([undefined, -1, turn - 1, turn, turn + 1]), removed: R.chance(0.15), removedTurn: R.pick<Any>([null, turn, turn + 1]),
            vortexHolderId: R.chance(0.1) ? null : R.chance(0.15) ? String(holder.id) : holder.id,
            movement: R.chance(0.08) ? [] : [row('deploy', turn - 1, { q: R.int(-6, 6), r: R.int(-6, 6) }, R.pick<Any>([0, 2, 5, '4', 7, -1, 'x']), 0, 0, { id: rid++ })]
        });
    }
    return {
        // Every third seed lists the vortices first (a loop that skips the board's first unit must show).
        ships, units, all: spec.seed % 3 === 0 ? [...units, ...ships] : [...ships, ...units],
        game: { turn, thisplayer: R.pick([1, 2]), gamephase: 2, rules: {} }
    };
}

type Fixture = ReturnType<typeof makeFixture>;

/** The still-legacy collaborators: answers from the fixture fields, every call logged. */
function makeCollaborators(fx: Fixture, spec: Spec) {
    const A = createRandom(spec.seed * 7 + 1);
    const logged = (name: string, impl: (...a: Any[]) => unknown) => function (...args: Any[]) { note(name, args); return impl(...args); };
    const crits = (s: Any) => (s && Array.isArray(s.criticals) ? s.criticals : []);
    const shipManager: Any = {
        systems: {
            isDestroyed: logged('systems.isDestroyed', (_ship: Any, s: Any) => !!(s && s.destroyed)),
            isEngineDestroyed: logged('systems.isEngineDestroyed', (ship: Any) => !!ship.fxEngineDead),
            getOutput: logged('systems.getOutput', (_ship: Any, s: Any) => s.output),
            getSystem: logged('systems.getSystem', (ship: Any, id: Any) => (ship.systems || []).find((s: Any) => s && s.id == id) || null),
            getSystemListThrustBoosted: logged('systems.getSystemListThrustBoosted', (ship: Any) => (ship.systems || []).filter((s: Any) => s && s.thrustPerBoost)),
            getSystemListByName: logged('systems.getSystemListByName', (ship: Any, n: Any) => (ship.systems || []).filter((s: Any) => s && s.name === n)),
            getSystemByName: logged('systems.getSystemByName', (ship: Any, n: Any) => (ship.systems || []).find((s: Any) => s && s.name === n) || null)
        },
        criticals: { hasCritical: logged('criticals.hasCritical', (s: Any, n: string) => crits(s).filter((c: Any) => c.phpclass === n).length) },
        power: {
            getBoost: logged('power.getBoost', (s: Any) => s.fxBoost || 0),
            isOffline: logged('power.isOffline', (_ship: Any, s: Any) => !!s.fxOffline),
            isPowerless: logged('power.isPowerless', () => false)
        },
        isDestroyed: logged('shipManager.isDestroyed', (ship: Any) => !!ship.fxDestroyed),
        isAdrift: logged('shipManager.isAdrift', (ship: Any) => !!ship.fxAdrift),
        getTurnDeployed: logged('shipManager.getTurnDeployed', (ship: Any) => ship.fxDeploy),
        getIniativeOrder: logged('shipManager.getIniativeOrder', (ship: Any) => ship.fxIni),
        isArrivingReinforcement: logged('shipManager.isArrivingReinforcement', (ship: Any) => !!ship.fxArriving),
        getShipPosition: logged('shipManager.getShipPosition', (ship: Any) => {
            const m = ship.movement[ship.movement.length - 1];
            return m ? { q: m.position.q, r: m.position.r } : { q: 0, r: 0 };
        }),
        shouldBeHidden: logged('shipManager.shouldBeHidden', () => false),
        hasBetterInitive: logged('shipManager.hasBetterInitive', (a: Any, b: Any) => a.fxIni > b.fxIni)
    };
    const gamedata: Any = {
        ...fx.game, ships: fx.all,
        getShip: logged('gamedata.getShip', (id: Any) => fx.all.find((s: Any) => s.id == id)),
        isTerrain: logged('gamedata.isTerrain', (size: Any, userid: Any) => size >= 5 || userid === -5),
        isMyShip: logged('gamedata.isMyShip', (ship: Any) => ship.userid == gamedata.thisplayer),
        getMyActiveShips: logged('gamedata.getMyActiveShips', () => fx.ships.filter((s: Any) => s.userid == gamedata.thisplayer))
    };
    if (spec.jumpGate) gamedata.isJumpGate = logged('gamedata.isJumpGate', (u: Any) => !!u && u.shipSizeClass === 3 && !!u.base);
    const officers: Any = {
        freeJinks: logged('officers.freeJinks', (ship: Any) => ship.fxFreeJinks),
        redlineThrustBonus: logged('officers.redlineThrustBonus', (ship: Any) => ship.fxRedline),
        shuntThrust: logged('officers.shuntThrust', (ship: Any) => ship.fxShunt),
        combatPivotCost: logged('officers.combatPivotCost', (ship: Any, cost: number) => Math.max(0, cost + ship.fxCPAdj)),
        mayRedlinePivot: logged('officers.mayRedlinePivot', (ship: Any) => ship.fxMayRedline),
        canRedline: logged('officers.canRedline', () => false),
        canGravRotate: logged('officers.canGravRotate', () => false),
        canEvade: logged('officers.canEvade', () => false),
        canCharge: logged('officers.canCharge', () => false),
        canAnticipate: logged('officers.canAnticipate', () => false),
        waivesCombatPivotPenalty: logged('officers.waivesCombatPivotPenalty', () => false),
        warriorEntry: logged('officers.warriorEntry', () => undefined),
        redlineBurnFeedback: logged('officers.redlineBurnFeedback', () => undefined),
        REDLINE_PIVOT_FACTOR: 3, CHARGE_MIN_HEXES: 4
    };
    const fighterMissions = { extraJinkLevels: logged('fighterMissions.extraJinkLevels', (ship: Any) => (ship.fxScout ? 1 : 0)) };
    const nebula = {
        isActive: logged('nebula.isActive', () => spec.nebulaActive),
        jinkCostMultiplier: logged('nebula.jinkCostMultiplier', (ship: Any) => ship.fxJinkMult)
    };
    const moveLock = {
        isLastRowLocked: logged('moveLock.isLastRowLocked', (ship: Any) => ship.fxLocked),
        protects: logged('moveLock.protects', (ship: Any) => ship.fxProtect),
        inFlight: logged('moveLock.inFlight', () => false),
        ask: logged('moveLock.ask', () => undefined)
    };
    const mineSweep = {
        isLastRowLocked: logged('mineSweep.isLastRowLocked', (ship: Any) => ship.fxSwept),
        isLastRowSweptStep: logged('mineSweep.isLastRowSweptStep', (ship: Any) => ship.fxSweptStep),
        hasLockedRows: logged('mineSweep.hasLockedRows', () => false)
    };
    const weaponManager = { canCombatTurn: logged('weaponManager.canCombatTurn', (ship: Any) => ship.fxCanCombatTurn) };
    const webglScene = { customEvent: logged('webglScene.customEvent', () => undefined) };
    const confirm = {
        confirm: logged('confirm.confirm', (_msg: string, cb: Any) => { const yes = A.chance(0.6); note('confirm.answer', [yes]); cb(yes); }),
        error: logged('confirm.error', () => undefined),
        warning: logged('confirm.warning', () => undefined)
    };
    const savedOrders = { showNotice: logged('savedOrders.showNotice', () => undefined) };
    const consoleStub = { log: logged('console.log', () => undefined), trace: logged('console.trace', () => undefined) };
    function ThoughtShield() { /* class */ }
    const globals: Record<string, unknown> = { shipManager, gamedata, confirm, savedOrders, ThoughtShield };
    if (spec.officers) globals.officers = officers;
    if (spec.extras) Object.assign(globals, { fighterMissions, nebula, moveLock, mineSweep });
    if (spec.weaponManager) globals.weaponManager = weaponManager;
    if (spec.webgl) globals.webglScene = webglScene;
    return { globals, consoleStub };
}

const GLOBAL_KEYS = ['shipManager', 'gamedata', 'confirm', 'savedOrders', 'officers', 'fighterMissions', 'nebula', 'moveLock', 'mineSweep', 'weaponManager',
    'webglScene', 'hexagon', 'mathlib', 'last', 'ThoughtShield'];

const RANGE = ['getTurnCost', 'getTurnDelayCost', 'getSpeedChangeCost', 'getDockedLcvTurnSurcharge', 'getCrewTurnDelayModifier', 'getQuartermasterTurnDelay',
    'applyCrewTurnDelay', 'isManeuverBlockedByAttachment', 'deploy', 'doDeploymentTurn', 'doDeploymentAccel', 'isMovementReady', 'isUncontrolled',
    'checkHasUncommitted', 'hasDeletableMovements', 'isLastMoveFinal', 'canCancelMove', 'deleteMove', 'deleteSpeedChange', 'findUndoableSpeedChange', 'canJink', 'getFreeJinkRows',
    'jinkThrust', 'nextJinkIsFree', 'jinkLevelCost', 'getJinking', 'getForcedJinking', 'doJink', 'canRoll', 'canEmergencyRoll', 'doRoll', 'doEmergencyRoll',
    'isRolling', 'isRollingForIcon', 'isRolled', 'hasRolled', 'canMove', 'doMove', 'doMoveFully', 'isJumpVortex', 'isJumpVortexExit', 'isPhaseInVortex',
    'isLegacyJumpEngine', 'isLegacyOpener', 'getLegacyRideHost', 'getJumpingOutEngine', 'isJumpFireForbidden', 'isAnyJumpVortex', 'getVortexInHex',
    'getVortexHeldBy', 'getArrivalVortex', 'getExitHeldBy', 'getMaintainableExitHeldBy', 'getArrivalFacing', 'getVortexEntryDirection', 'getEntryDirection',
    'getUsableVortex', 'hasJumpedOut', 'hasCommittedJumpOut', 'canJumpOut', 'doJumpOut', 'canDetach', 'doDetach', 'canSlip', 'getSlipRequirement', 'doSlip', 'canRotate',
    'pickRotation', 'setRotation', 'doRotate', 'isEndingPivot', 'canPivot', 'hasTurnedIntoPivot', 'countCombatPivot', 'isFiringPhaseMove'];

const MUTATORS = ['deploy', 'doDeploymentTurn', 'doDeploymentAccel', 'deleteMove', 'deleteSpeedChange', 'doJink', 'doRoll', 'doEmergencyRoll', 'doMove',
    'doMoveFully', 'doJumpOut', 'doDetach', 'doSlip', 'pickRotation', 'setRotation', 'doRotate'];

const subSystems = (ship: Any): Any[] => {
    const out: Any[] = [];
    for (const s of ship.systems || []) { if (!s) continue; out.push(s); if (Array.isArray(s.systems)) out.push(...s.systems); }
    return out;
};

/** Ship fields the do* methods change, with its rows. */
const shipState = (ship: Any) => toPlain({
    movement: ship.movement, deploymove: ship.deploymove, detached: ship.detached, rolling: ship.rolling, ctd: ship.currentturndelay,
    channeled: (ship.systems || []).map((s: Any) => s && s.channeled), fd: ship.forwardDefense
});

function runSteps(M: Any, fx: Fixture, spec: Spec, env: Env, G: Any) {
    const R = createRandom(spec.seed * 13 + 5);
    const gd = G.gamedata;
    const T = fx.game.turn;
    const step = (name: string, args: unknown[], edge = false) => {
        const out = outcome(() => digest(M[name](...args)));
        env.log.push(['step', name, summarise(args), out, edge]);
        return out;
    };
    const ships = fx.ships;

    // Edge values: missing, null and bare arguments (fresh objects each call), where most methods throw.
    const bare = () => ({ id: 77, name: 'bare', movement: [], attached: {}, systems: [] });
    const oneRow = () => ({
        id: 78, name: 'one', attached: {}, systems: [],
        movement: [{ type: 'start', turn: T, commit: true, position: { q: 0, r: 0 }, facing: 0, heading: 0, speed: 2, assignedThrust: [], requiredThrust: [] }]
    });
    for (const m of RANGE) {
        for (const args of [[], [null], [{}], [bare()], [oneRow()], [oneRow(), true], [oneRow(), 1], [bare(), null]]) {
            if (m === 'doMoveFully' && args.length === 0) continue; // same throw as doMove, and no loop either way
            step(m, args, true);
        }
    }

    const readPass = (phases: Any[]) => {
        for (const phase of phases) {
            gd.gamephase = phase;
            for (const ship of ships) {
                for (const m of ['getTurnCost', 'getTurnDelayCost', 'getSpeedChangeCost', 'getDockedLcvTurnSurcharge', 'getCrewTurnDelayModifier',
                    'isManeuverBlockedByAttachment', 'isMovementReady', 'isUncontrolled', 'checkHasUncommitted', 'hasDeletableMovements', 'isLastMoveFinal',
                    'canCancelMove', 'getFreeJinkRows', 'nextJinkIsFree', 'jinkLevelCost', 'getJinking', 'getForcedJinking', 'canRoll', 'canEmergencyRoll',
                    'isRolling', 'isRollingForIcon', 'isRolled', 'hasRolled', 'canMove', 'isLegacyOpener', 'getLegacyRideHost', 'getJumpingOutEngine',
                    'isJumpFireForbidden', 'getVortexHeldBy', 'getArrivalVortex', 'getMaintainableExitHeldBy', 'getArrivalFacing', 'getEntryDirection',
                    'getUsableVortex', 'hasJumpedOut', 'hasCommittedJumpOut', 'canJumpOut', 'canDetach', 'canRotate', 'hasTurnedIntoPivot', 'countCombatPivot']) step(m, [ship]);
                for (const td of [0, 1, 4, 10, 11, 20, '3', -1]) { step('getQuartermasterTurnDelay', [ship, td]); step('applyCrewTurnDelay', [ship, td]); }
                for (const a of [1, -1, 0, 2]) step('canJink', [ship, a]);
                for (const right of [true, false]) { step('canSlip', [ship, right]); step('getSlipRequirement', [ship, right]); step('canPivot', [ship, right]); step('isEndingPivot', [ship, right]); }
                for (const accel of [true, false, 1, 0]) step('findUndoableSpeedChange', [ship, accel]);
                for (const mv of ship.movement) { step('jinkThrust', [mv]); step('isFiringPhaseMove', [mv]); }
                const lp = ship.movement.length ? ship.movement[ship.movement.length - 1].position : { q: 0, r: 0 };
                step('getVortexInHex', [lp]);
                step('getExitHeldBy', [ship.id]);
                for (const s of subSystems(ship)) step('isLegacyJumpEngine', [s]);
            }
            for (const u of fx.all) {
                for (const m of ['isJumpVortex', 'isJumpVortexExit', 'isPhaseInVortex', 'isAnyJumpVortex', 'getVortexEntryDirection']) step(m, [u]);
                step('getExitHeldBy', [u.vortexHolderId]);
            }
            for (const v of [null, undefined, '1', 2, 900]) step('getExitHeldBy', [v]);
            step('isFiringPhaseMove', [null]);
            for (const t of ['evade', 'turnleft', 'turnright', 'pivotleft', 'pivotright', 'move']) {
                for (const value of ['combatpivot', 'anticipate', 0]) step('isFiringPhaseMove', [{ type: t, value }]);
            }
        }
    };

    readPass([2, 3, -1]);
    // canRotate's and deploy's window: turn 1, deployment phase.
    gd.turn = 1; gd.gamephase = -1;
    for (const ship of ships) { step('canRotate', [ship]); step('isMovementReady', [ship]); step('isUncontrolled', [ship]); }
    gd.turn = T; gd.gamephase = 2;

    // A random sequence of orders, mostly in the movement phase, each followed by the ship's rows.
    const nSteps = 220;
    for (let k = 0; k < nSteps; k++) {
        const m = R.pick(MUTATORS);
        const deployers = ships.filter((s: Any) => s.deploymove);
        const ship = (m === 'doDeploymentTurn' || m === 'doDeploymentAccel') && deployers.length && R.chance(0.85) ? R.pick(deployers) : R.pick(ships);
        gd.gamephase = R.chance(0.75) ? 2 : R.pick([3, -1, 1, '2']);
        gd.turn = R.chance(0.92) ? T : R.pick([T + 1, 1]);
        let args: unknown[];
        if (m === 'deploy') args = [ship, R.chance(0.5) ? { q: R.int(-5, 5), r: R.int(-5, 5) } : R.pick<Any>([null, undefined, ship.movement[0] && ship.movement[0].position])];
        else if (m === 'doDeploymentTurn' || m === 'doSlip' || m === 'pickRotation' || m === 'setRotation') args = [ship, R.pick<Any>([true, false, 1, 0, undefined])];
        else if (m === 'doDeploymentAccel') args = [ship, R.pick<Any>([true, false, true, 1, 0])];
        else if (m === 'deleteSpeedChange') args = [ship, R.pick<Any>([1, 0, 1, 0, '1'])];
        else if (m === 'doJink') args = [ship, R.pick([1, 1, -1, -1, 2, 0])];
        else if (m === 'doRotate') args = [ship, R.pick([true, false])];
        else args = [ship];
        const before = ship.movement.length;
        const out = step(m, args);
        env.log.push(['state', m, ship.movement.length - before, shipState(ship), out]);
        if (R.chance(0.5)) {
            for (const r of ['checkHasUncommitted', 'hasDeletableMovements', 'canMove', 'canJumpOut', 'getJinking', 'isRolling', 'hasRolled', 'canDetach', 'canCancelMove']) step(r, [ship]);
            for (const right of [true, false]) { step('canSlip', [ship, right]); step('canPivot', [ship, right]); }
        }
    }
    // Every ship through the main orders, in the movement phase, then a cancel of each.
    gd.turn = T;
    for (const ship of ships) {
        gd.gamephase = 2;
        for (const [m, a] of [['doJumpOut', []], ['deleteMove', []], ['doMove', []], ['doSlip', [true]], ['doSlip', [false]], ['doJink', [1]], ['doRoll', []], ['doEmergencyRoll', []], ['doJumpOut', []],
            ['doMoveFully', []], ['doJumpOut', []], ['doJink', [-1]], ['deleteSpeedChange', [1]], ['deleteSpeedChange', [0]], ['deleteMove', []], ['deleteMove', []]] as const) {
            const before = ship.movement.length;
            const out = step(m, [ship, ...a]);
            env.log.push(['state', m, ship.movement.length - before, shipState(ship), out]);
        }
        if (Object.keys(ship.attached).length) { const out = step('doDetach', [ship]); env.log.push(['state', 'doDetach', 0, shipState(ship), out]); }
        if (ship.base) {
            gd.turn = 1; gd.gamephase = -1;
            for (const right of [true, false]) { step('pickRotation', [ship, right]); step('doRotate', [ship, false]); env.log.push(['state', 'rotate', 0, shipState(ship)]); }
            gd.turn = T;
        }
        gd.gamephase = 3;
        step('hasDeletableMovements', [ship]);
        step('deleteMove', [ship]);
        env.log.push(['state', 'deleteMove3', 0, shipState(ship)]);
    }
    readPass([2]);
    gd.turn = T; gd.gamephase = 2;
}

interface Result { log: unknown[]; state: unknown; shape: unknown }


function shapeOf(M: Any, sm: Any) {
    return { keys: forInKeys(M), plain: toPlain(M), names: Object.keys(M).map((k) => (typeof M[k] === 'function' ? M[k].name : typeof M[k])), namespaces: Object.keys(sm) };
}

function runTs(spec: Spec): Result {
    const env: Env = { log: [] };
    active = env;
    const fx = makeFixture(spec);
    const { globals, consoleStub } = makeCollaborators(fx, spec);
    const all: Record<string, unknown> = { ...globals, mathlib: tsMathlib };
    if (spec.hexagon) all.hexagon = { Offset: TsOffset, Cube: TsCube };
    const w = window as Any;
    const g = globalThis as Any;
    const saved = new Map<string, PropertyDescriptor | undefined>();
    for (const k of GLOBAL_KEYS) { saved.set('w:' + k, Object.getOwnPropertyDescriptor(w, k)); saved.set('g:' + k, Object.getOwnPropertyDescriptor(g, k)); }
    const savedLog = console.log, savedTrace = console.trace;
    try {
        for (const k of GLOBAL_KEYS) {
            for (const obj of [w, g]) {
                if (k in all) Object.defineProperty(obj, k, { value: all[k], configurable: true, writable: true, enumerable: true });
                else delete obj[k];
            }
        }
        console.log = consoleStub.log as Any;
        console.trace = consoleStub.trace as Any;
        loadPortedFiles(['client/movement.js'], window);
        const M = w.shipManager.movement;
        const shape = shapeOf(M, w.shipManager);
        runSteps(M, fx, spec, env, w);
        return { log: env.log, state: toPlain(fx.all), shape };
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

const SPECS: Spec[] = Array.from({ length: Number(process.env.MOVA_N || 60) }, (_, i) => ({
    seed: 7001 + i * 41, hexagon: i % 5 !== 4, weaponManager: i % 4 !== 1, webgl: i % 6 !== 5, officers: i % 3 !== 2, extras: i % 2 === 0,
    jumpGate: i % 3 !== 1, nebulaActive: i % 4 === 0
}));

const allSteps: Any[] = [];
const allLog: Any[] = [];

const label = (s: Spec) => `seed ${s.seed}${s.hexagon ? '' : ' (no hexagon)'}${s.weaponManager ? '' : ' (no weaponManager)'}${s.webgl ? '' : ' (no webglScene)'}`
    + `${s.officers ? '' : ' (no officers)'}${s.extras ? '' : ' (no optional collaborators)'}`;

describe('client/movement.js (window.shipManager.movement): orders, getTurnCost..isFiringPhaseMove', () => {
    it('publishes the same members, in the same order, with the same names and constants', async () => {
        const spec = SPECS[0]!;
        const ts = runTs(spec);
        await expectRecorded(ts.shape, 'movement.orders.shape');
        const plain = (ts.shape as Any).plain;
        expect((ts.shape as Any).keys.length).toBe(215);
        expect(plain.ANTICIPATED_TURN).toBe('anticipate');
        expect(plain.GRAV_ROTATE).toBe('gravRotate');
        expect(plain.CHARGE).toBe('charge');
        expect(plain.CHARGE_SNAP_TURN).toBe('chargesnap');
        expect(plain.chargePicking).toBe(null);
        expect(plain.REDLINE).toBe('redline');
        expect(plain.extendedTurnBlockedTypes).toEqual(['turnleft', 'turnright', 'pivotleft', 'pivotright', 'roll', 'extendTurnLeft', 'extendTurnRight']);
        const keys = (ts.shape as Any).keys as string[];
        expect(keys.slice(0, RANGE.length)).toEqual(RANGE);
        expect(keys[RANGE.length]).toBe('ANTICIPATED_TURN');
    });

    it('every seed: results, call logs and final fixture state', async () => {
        // A seed's result is too big to write out: each seed is recorded as its log length and a digest.
        let first: Any = null;
        const lines = SPECS.map((spec) => {
            const ts = runTs(spec);
            if (spec === SPECS[0]) first = ts;
            for (const e of ts.log as Any[]) { allLog.push(e); if (e[0] === 'step') allSteps.push(e); }
            const line = { seed: spec.seed, log: ts.log.length, sha256: sha256Of({ log: ts.log, state: ts.state }) };
            return line;
        });
        await expectRecorded(lines, 'movement.orders.seeds');
        // Seed 1 written out (its log as far as ~100 KB, the rest as a digest), so a change shows as a readable diff.
        await expectRecordedForAll('movement.orders.firstSeed', first.log, (e) => e, 800);
        await expectRecorded({ state: first.state }, 'movement.orders.firstSeedState');
    });

    it('guards: every method is called often, reaches several answers, and mostly does not throw', () => {
        const steps = allSteps.filter((e) => !e[4]);
        const KNOWN = /^ReferenceError: (hexagon|weaponManager) is not defined|webglScene/;
        const stats = new Map<string, { n: number; t: number; f: number; threw: number; values: Set<string> }>();
        for (const e of steps) {
            const st = stats.get(e[1]) ?? { n: 0, t: 0, f: 0, threw: 0, values: new Set<string>() };
            st.n++;
            if ('threw' in e[3]) { if (!KNOWN.test(e[3].threw)) st.threw++; }
            else {
                if (e[3].ok === true) st.t++;
                if (e[3].ok === false) st.f++;
                st.values.add(JSON.stringify(e[3].ok ?? null).slice(0, 300));
            }
            stats.set(e[1], st);
        }
        if (process.env.MOVA_STATS) {
            const lines = [...stats].map(([m, s]) => `${m} n=${s.n} t=${s.t} f=${s.f} threw=${s.threw} vals=${s.values.size}`);
            const msgs = new Map<string, number>();
            for (const e of steps) if ('threw' in e[3]) { const k = `${e[1]}: ${e[3].threw}`; msgs.set(k, (msgs.get(k) ?? 0) + 1); }
            lines.push(...[...msgs].sort((x, y) => y[1] - x[1]).slice(0, 60).map(([k, n]) => `THROW ${n} ${k}`));
            fs.writeFileSync(process.env.MOVA_STATS, lines.join('\n'));
        }
        expect.soft(steps.length).toBeGreaterThan(100000);
        const RARE: Record<string, number> = { deploy: 150, doDeploymentTurn: 150, doDeploymentAccel: 150, pickRotation: 150, setRotation: 150, doRotate: 150, doDetach: 150 };
        for (const m of RANGE) expect.soft(stats.get(m)?.n ?? 0, m).toBeGreaterThanOrEqual(RARE[m] ?? 400);
        const BOOLEAN = ['isManeuverBlockedByAttachment', 'isMovementReady', 'isUncontrolled', 'checkHasUncommitted', 'hasDeletableMovements', 'isLastMoveFinal',
            'canCancelMove', 'canJink', 'nextJinkIsFree', 'canRoll', 'canEmergencyRoll', 'isRolling', 'isRollingForIcon', 'isRolled', 'hasRolled', 'canMove',
            'isJumpVortex', 'isJumpVortexExit', 'isPhaseInVortex', 'isLegacyJumpEngine', 'isLegacyOpener', 'isJumpFireForbidden', 'isAnyJumpVortex', 'hasJumpedOut',
            'hasCommittedJumpOut', 'canJumpOut', 'canDetach', 'canSlip', 'isEndingPivot', 'canPivot', 'hasTurnedIntoPivot', 'isFiringPhaseMove', 'deleteSpeedChange', 'findUndoableSpeedChange', 'doJumpOut'];
        for (const m of BOOLEAN) {
            expect.soft(stats.get(m)!.t, `${m} true`).toBeGreaterThanOrEqual(10);
            expect.soft(stats.get(m)!.f, `${m} false`).toBeGreaterThanOrEqual(10);
        }
        expect.soft(stats.get('canRotate')!.t, 'canRotate true').toBeGreaterThanOrEqual(10);
        expect.soft(stats.get('canRotate')!.f, 'canRotate false').toBeGreaterThanOrEqual(10);
        // Mutators answer undefined/false: they are judged by their effect on the rows below instead.
        const VOID = [...MUTATORS, 'canRotate'];
        for (const m of RANGE.filter((x) => !BOOLEAN.includes(x) && !VOID.includes(x))) {
            expect.soft(stats.get(m)!.values.size, `${m} distinct answers`).toBeGreaterThanOrEqual(3);
        }
        const THROWY: Record<string, number> = {};
        for (const m of RANGE) {
            const st = stats.get(m)!;
            expect.soft(st.threw / st.n, `${m} throw rate`).toBeLessThan(THROWY[m] ?? 0.15);
        }
        // Each order changed the rows (or the deployment row) many times.
        const states = allLog.filter((e) => e[0] === 'state');
        const grew = (m: string, d: number) => states.filter((e) => e[1] === m && e[2] === d).length;
        for (const m of ['doMove', 'doSlip', 'doRoll', 'doEmergencyRoll', 'doJumpOut', 'doDetach']) expect.soft(grew(m, 1), `${m} adds a row`).toBeGreaterThanOrEqual(10);
        expect.soft(grew('doJink', 1), 'doJink adds').toBeGreaterThanOrEqual(10);
        expect.soft(grew('doJink', -1), 'doJink removes').toBeGreaterThanOrEqual(10);
        expect.soft(states.filter((e) => e[1] === 'doMoveFully' && e[2] > 1).length, 'doMoveFully several').toBeGreaterThanOrEqual(10);
        for (const m of ['deleteMove', 'deleteSpeedChange']) expect.soft(grew(m, -1), `${m} removes a row`).toBeGreaterThanOrEqual(10);
        expect.soft(grew('deploy', 1), 'deploy adds the deploy row').toBeGreaterThanOrEqual(10);
        expect.soft(grew('doRotate', 1) + states.filter((e) => e[1] === 'rotate').length, 'rotation').toBeGreaterThanOrEqual(10);
        // Named rare branches and collaborators.
        const logText = allLog.map((e) => JSON.stringify(e));
        const count = (text: string) => logText.filter((t) => t.includes(text)).length;
        for (const s of ['"rotateLeft"', '"rotateRight"', '"jumpout"', '"detach"', '"emergencyRoll"', '"thisTurn"', 'Thruster not found', 'towards port', 'towards starboard']) {
            expect.soft(count(s), s).toBeGreaterThanOrEqual(3);
        }
        for (const ev of ['confirm.confirm', 'webglScene.customEvent', 'moveLock.protects', 'moveLock.isLastRowLocked', 'mineSweep.isLastRowSweptStep',
            'officers.freeJinks', 'fighterMissions.extraJinkLevels', 'nebula.jinkCostMultiplier', 'weaponManager.canCombatTurn', 'officers.mayRedlinePivot',
            'officers.combatPivotCost', 'je.isJumpBoost', 'power.getBoost', 'gamedata.isJumpGate', 'shipManager.isArrivingReinforcement', 'shipManager.getShipPosition']) {
            expect.soft(allLog.filter((e) => e[0] === ev).length, ev).toBeGreaterThanOrEqual(5);
        }
        const okOf = (m: string) => steps.filter((e) => e[1] === m && 'ok' in e[3]).map((e) => e[3].ok);
        for (const m of ['getVortexInHex', 'getVortexHeldBy', 'getArrivalVortex', 'getExitHeldBy', 'getMaintainableExitHeldBy', 'getUsableVortex', 'getJumpingOutEngine', 'getLegacyRideHost']) {
            expect.soft(okOf(m).filter((v) => typeof v === 'string' && v.startsWith('#')).length, `${m} finds one`).toBeGreaterThanOrEqual(10);
        }
        expect.soft(okOf('getArrivalFacing').filter((v) => typeof v === 'number').length, 'arrival facing').toBeGreaterThanOrEqual(10);
        expect.soft(okOf('getEntryDirection').filter((v) => typeof v === 'number').length, 'entry direction').toBeGreaterThanOrEqual(50);
        for (const n of ['hexagon', 'weaponManager']) {
            expect.soft(steps.filter((e) => 'threw' in e[3] && e[3].threw === `ReferenceError: ${n} is not defined`).length, `${n} missing`).toBeGreaterThanOrEqual(10);
        }
    });
});
