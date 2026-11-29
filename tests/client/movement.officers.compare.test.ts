/**
 * Legacy vs TS: client/movement.js (window.shipManager.movement), the officers' part: the methods from
 * ANTICIPATED_TURN through canChangeSpeed - anticipated turns, Evade, the gravitic rotate (moveLock.ask and its
 * reply), the Charge (chargePicking, targets, the snap turn and its cost), the Redline afterburners (rows,
 * cooling), combat pivots, doPivot / doForcedPivot / isPivoting, half-phase, contraction (amendContractValue,
 * the Mindrider ThoughtShield branch), turns into pivot, the hasPivoted / combat-pivot penalty family and
 * canChangeSpeed. Other agents' tests cover the rest of the file; the methods outside this range still run
 * for real here (shipManager.movement.* self-calls go to the real namespace in each world).
 *
 * Everything else is still legacy: the other shipManager parts (systems, criticals, power, getShipPosition,
 * isDestroyed...), gamedata, officers, weaponManager, webglScene, moveLock, mineSweep, savedOrders, mathlib
 * (addToHexFacing) and damageManager (getDamage) - for the last two a logging copy of the real (pure) logic.
 * Each world gets the SAME small stubs that answer from fx* fields on the seeded fixture and log every call,
 * so the call logs compare entry by entry. ThoughtShield is a constructor defined per world; the fixture
 * builds real instances so the instanceof branch runs both ways.
 *
 * weaponManager and webglScene are present or absent per scenario: legacy reads them as bare names and throws
 * a ReferenceError when they are missing; the port must throw the same. officers, moveLock, mineSweep and
 * savedOrders (with or without showNotice) are present or absent too (read through window.X).
 *
 * Each world builds its own copy of the fixture from the same seed; results (including thrown errors), call
 * logs (with the ship's movement rows and chargePicking after every mutating step) and the fixture and
 * namespace state afterwards must all match.
 */
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, type LegacyWorld } from './support/legacyWorld';
import { outcome, toPlain } from './support/plain';
import { summarise } from './support/recorder';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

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
    for (const k of Object.keys(v)) out[k] = digest(v[k], depth + 1);
    return out;
}

function makeCtors() {
    function ThoughtShield(this: Any) { /* class */ }
    return { ThoughtShield: ThoughtShield as Any };
}
type Ctors = ReturnType<typeof makeCtors>;

const KINDS = ['normal', 'normal', 'agile', 'flight', 'flight', 'mindrider', 'gravitic', 'shadow', 'base', 'terrain'];
const ROW_TYPES = ['move', 'move', 'move', 'slipleft', 'slipright', 'turnleft', 'turnleft', 'turnright', 'turnright', 'pivotleft', 'pivotright', 'pivotright',
    'isPivotingLeft', 'isPivotingRight', 'speedchange', 'evade', 'gravRotate', 'charge', 'redline', 'contract', 'halfPhase', 'roll', 'isRolling', 'isRolled',
    'deploy', 'attached', 'detach', 'sync', 'start'];

function makeFixture(seed: number, C: Ctors) {
    const R = createRandom(seed);
    const T = R.int(2, 6);
    const facingVal = (): Any => (R.chance(0.05) ? String(R.int(0, 5)) : R.int(0, 5));
    const nShips = R.int(6, 10);
    const ships: Any[] = [];
    const ids: Any[] = [];
    for (let i = 1; i <= nShips; i++) ids.push(R.chance(0.1) ? String(i * 10) : i * 10);

    for (let n = 0; n < nShips; n++) {
        const kind = n < 6 ? ['flight', 'mindrider', 'gravitic', 'normal', 'shadow', 'flight'][n]! : R.pick(KINDS);
        const flight = kind === 'flight';
        const ship: Any = {
            id: ids[n], name: `Ship ${n}`, kind, team: R.pick([1, 2, '2']), userid: R.pick([1, 1, 2, 2, 3]),
            flight: flight ? R.pick<Any>([true, true, 1]) : R.pick<Any>([false, undefined]),
            agile: flight || kind === 'agile' || (kind === 'shadow' && R.chance(0.5)),
            gravitic: kind === 'gravitic' || (kind === 'shadow' && R.chance(0.4)) || R.chance(0.08),
            pivotcost: R.pick<Any>([1, 1, 2, 2, 3, 4, '2']),
            turncost: R.pick([0.33, 0.5, 0.66, 1, 1, 1.33]),
            turndelaycost: R.pick([0, 0.33, 0.5, 1, 1, 1.5]),
            accelcost: R.pick([1, 2, 3, 1.5]),
            freethrust: R.pick<Any>([0, 1, 2, 3, 5, 8, '4']),
            iniative: R.int(1, 60), shipSizeClass: flight ? -1 : R.pick([0, 1, 2, 3]),
            forwardDefense: R.int(10, 18), sideDefense: R.int(10, 18),
            attached: R.chance(0.03) ? undefined : {},
            halfPhaseThrust: kind === 'shadow' ? R.pick([2, 4, 6]) : R.pick<Any>([0, 0, undefined]),
            fxDestroyed: R.chance(0.08), fxAdrift: R.chance(0.05), fxDeploy: R.pick([T - 1, T, T, T + 1]), fxHidden: R.chance(0.08),
            fxIni: R.int(0, 40), fxIniOrder: R.int(1, 9), fxEngineDead: R.chance(0.06), fxPos: { q: R.int(-6, 6), r: R.int(-6, 6) },
            fxCombatTurn: R.chance(0.75), fxAskReply: R.chance(0.7), fxDie: R.int(1, 6), fxAskRet: R.pick<Any>([true, false, undefined]),
            fxProtect: R.chance(0.2), fxLastLocked: R.chance(0.1), fxSwept: R.chance(0.08), fxSweptLast: R.chance(0.06),
            fxOff: {
                ant: R.chance(0.6), eva: R.chance(0.6), grav: R.chance(0.6), charge: R.chance(0.6), redline: R.chance(0.6), mayRP: R.chance(0.5),
                waive: R.chance(0.4), rlBonus: R.pick([0, 0, 2, 3]), shunt: R.pick([0, 0, 1]), coord: R.chance(0.4),
                warrior: R.pick<Any>([null, { charged: null }, { charged: undefined }, { charged: R.pick(ids) }, { charged: R.pick(ids) }, { charged: 9999 }])
            },
            systems: []
        };
        if (kind === 'base') ship.base = true;
        if (R.chance(0.06)) ship.osat = true;
        if (kind === 'terrain') { ship.shipSizeClass = 5; ship.userid = R.pick([-5, 1]); }
        if (R.chance(0.08)) ship.submarine = true;
        if (R.chance(0.1)) ship.dockedLCVs = R.pick<Any>([1, 2, '3']);
        if (R.chance(0.08)) ship.turnDelayPenalty = R.pick([10, 25]);
        if (R.chance(0.08)) ship.crewTurnDelayMod = R.pick([-1, 1, 2]);
        if (R.chance(0.1)) ship.ignoreManoeuvreMods = true;
        if (R.chance(0.1)) ship.deploymove = { position: { q: 0, r: 0 } };
        if (kind === 'mindrider') ship.mindrider = R.chance(0.7);

        // Systems: a dense array, index = id (the thrust arrays are keyed by thruster id).
        const S = ship.systems;
        const add = (sys: Any) => { sys.id = S.length; S.push(sys); return sys; };
        const crits = () => Array.from({ length: R.pick([0, 0, 0, 1]) }, () => R.pick(['HalfEfficiency', 'FirstThrustIgnored', 'swtargetheld']));
        if (flight) {
            for (let k = R.int(1, 6); k > 0; k--) add({ name: 'fighter', armour: R.int(1, 4), crits: [], damage: [] });
        } else {
            add({ name: 'structure', armour: R.int(2, 6), crits: [], damage: [] });
            const engine = add({ name: 'engine', output: R.pick([0, 2, 6, 8, 10, 14]), crits: crits(), damage: [], destroyed: R.chance(0.05) });
            if (kind === 'mindrider' || R.chance(0.04)) {
                engine.contraction = R.pick([0, 0, 1, 2, 3, 5]);
                if (R.chance(0.95)) engine.data = { 'Contraction Level': engine.contraction };
            }
            if (R.chance(0.15)) add({ name: 'engine', output: R.pick([2, 4]), crits: [], damage: [] });
            for (const dir of [1, 2, 2, 3, 4]) {
                add({ name: 'thruster', displayName: 'Thruster', direction: dir, output: R.pick([1, 2, 3, 4, 5]), thrustwasted: R.pick([0, 0, 1]),
                    channeled: 0, crits: crits(), damage: [], destroyed: R.chance(0.05), armour: R.int(1, 4) });
            }
            for (let k = R.int(0, 3); k > 0; k--) add({ name: 'weapon', armour: R.pick<Any>([1, 2, 3, undefined]), crits: [], damage: [] });
            if (R.chance(0.2)) add({ name: 'thrustWeapon', thrustPerBoost: R.pick([1, 2]), fxBoost: R.pick([0, 1, 2]), fxOffline: R.chance(0.2), crits: [], damage: [] });
            if (kind === 'shadow' || R.chance(0.05)) {
                if (R.chance(0.9)) add({ name: 'jumpEngine', fxOffline: R.chance(0.15), crits: [], damage: R.chance(0.15) ? [{ damage: 3, armour: R.pick([1, 3]) }] : [] });
                for (let k = R.pick([1, 2, 2, 3, 3]); k > 0; k--) add({ name: 'BioThruster', crits: [], damage: R.chance(0.2) ? [{ damage: 2, armour: R.pick([0, 2]) }] : [] });
            }
            if (kind === 'mindrider') {
                for (let k = R.int(1, 3); k > 0; k--) {
                    const ts = new C.ThoughtShield();
                    Object.assign(ts, { name: 'ThoughtShield', currentHealth: R.int(0, 12), crits: [], damage: [] });
                    if (R.chance(0.5)) ts.armour = R.int(0, 3);
                    add(ts);
                }
                for (const s of S) if (s.armour !== undefined && R.chance(0.3)) s._armourBoost = R.pick([0, 1]);
            }
        }

        // Movement rows: last turn's and this turn's, with every type the methods look at.
        const rows: Any[] = [];
        const thrusters = S.filter((s: Any) => s.name === 'thruster').map((s: Any) => s.id);
        let pos = { q: ship.fxPos.q, r: ship.fxPos.r };
        let facing = facingVal();
        let heading: Any = R.chance(0.7) ? facing : facingVal();
        let speed: Any = R.chance(0.04) ? String(R.int(1, 6)) : R.pick([0, 2, 3, 4, 5, 6, 8]);
        const row = (type: string, turn: Any, extra: Any = {}) => {
            const r: Any = {
                id: R.chance(0.5) ? -1 : R.int(1, 999), type, position: { ...pos }, xOffset: 0, yOffset: 0, facing, heading, speed,
                animating: false, animated: true, animationtics: 0,
                requiredThrust: R.pick<Any>([[0], [null, null, null, null, null], [R.int(0, 2), R.int(0, 2), 0, R.int(0, 2), 0], [1, 0, 0, 0, 0]]),
                assignedThrust: [] as Any[], commit: true, preturn: false, at_initiative: 1, turn, forced: false, value: 0, ...extra
            };
            if (!flight && thrusters.length && R.chance(0.35)) for (let k = R.int(1, 2); k > 0; k--) r.assignedThrust[R.pick(thrusters) as number] = R.int(1, 2);
            if (flight && R.chance(0.4)) r.assignedThrust = [R.int(0, 2)];
            return r;
        };
        rows.push(row('start', T - 1, { preturn: R.chance(0.3) }));
        const valueFor = (type: string): Any => {
            if (type === 'turnleft' || type === 'turnright') return R.pick<Any>([0, 0, 0, 'anticipate', 'chargesnap', 'turnIntoPivot', 'extendedTurn']);
            if (type === 'pivotleft' || type === 'pivotright') return R.pick<Any>([0, 0, 'combatpivot', 'combatpivot', 'turnIntoPivot']);
            if (type === 'isPivotingLeft' || type === 'isPivotingRight') return R.pick<Any>([0, 0, 'combatpivot']);
            if (type === 'charge') return R.pick(ids);
            if (type === 'contract') return R.pick<Any>([1, 1, 1, -1, 2]);
            if (type === 'gravRotate') return R.int(1, 6);
            return R.chance(0.05) ? 'turnIntoPivot' : 0;
        };
        const pushRows = (turn: number, count: number, steps: boolean, ordered: boolean) => {
            let speedchanges = 0;
            for (let k = 0; k < count; k++) {
                let type = ordered ? R.pick(ROW_TYPES) : R.pick(['deploy', 'attached', 'start', 'move', 'turnleft']);
                if (!steps && (type === 'move' || type === 'slipleft' || type === 'slipright')) type = R.pick(['turnleft', 'pivotright', 'speedchange', 'evade', 'redline']);
                if (type === 'speedchange' && ++speedchanges > 2) type = 'move';
                if (type === 'move') pos = { q: pos.q + 1, r: pos.r };
                if (type === 'turnleft' || type === 'turnright') { heading = facingVal(); facing = R.chance(0.6) ? heading : facingVal(); }
                if (type === 'pivotleft' || type === 'pivotright') facing = facingVal();
                if (type === 'speedchange') speed = R.pick([0, 2, 4, 6]);
                const r = row(type, R.chance(0.04) ? String(turn) : turn, { value: valueFor(type) });
                if (!ordered) { r.preturn = R.chance(0.5); r.forced = !r.preturn; }
                else { if (R.chance(0.1)) r.preturn = true; if (R.chance(0.08)) r.forced = true; }
                if ((type === 'pivotleft' || type === 'pivotright') && r.value === 'combatpivot') {
                    r.requiredThrust = [R.int(1, 4)];
                    r.assignedThrust = [R.chance(0.4) ? R.int(0, r.requiredThrust[0] - 1) : r.requiredThrust[0]];
                }
                rows.push(r);
            }
        };
        pushRows(T - 1, R.int(0, 5), true, true);
        if (R.chance(0.15)) rows.push(row(R.pick(['extendTurnLeft', 'extendTurnRight']), T - 1));
        if (flight && R.chance(0.3)) rows.push(row('redline', T - 1));
        rows.push(row('start', T, { preturn: R.chance(0.5) }));
        // A third of the units have not stepped into a hex this turn (Charge), a third of the flights have ordered nothing (Redline).
        const mode = R.pick(['full', 'full', 'nosteps', 'unordered']);
        pushRows(T, R.int(0, 7), mode === 'full', mode !== 'unordered');
        // A ship left pivoted one side off its heading (a turn into pivot is offered from there).
        if (!flight && R.chance(0.35)) {
            const h = typeof heading === 'number' ? heading : 0;
            const side = R.pick([1, -1, 2]);
            facing = (h + side + 6) % 6;
            speed = R.pick([0, 1, 2, 3, 4]);
            rows.push(row(side > 0 ? 'pivotleft' : 'pivotright', T, { requiredThrust: [1, 0, 0, 0, 0] }));
        }
        if (R.chance(0.04)) rows.push(row('jumpout', T));
        if (R.chance(0.04)) rows.push(row('extendTurnCancel', T, { forced: true }));
        if (R.chance(0.12)) rows[rows.length - 1].commit = false;
        if (R.chance(0.02)) rows.push(null);
        ship.movement = rows;
        ships.push(ship);
    }
    // Attachments: riding a host (detached or not), and hosts carrying a bigger ship.
    for (const ship of ships) {
        if (ship.attached && R.chance(0.12)) {
            const host = R.pick(ships);
            if (host !== ship) { ship.attached = { [host.id]: true }; ship.detached = R.chance(0.3); }
        }
        if (R.chance(0.1)) ship.hasAttached = { [R.pick(ships).id]: true };
    }
    return {
        ships, T,
        game: { turn: T, thisplayer: R.pick([1, 2]), gamephase: 2, rules: R.pick<Any>([{}, {}, { initiativeCategories: true }, undefined]) },
        redlinePivotFactor: R.pick([3, 4])
    };
}

type Fixture = ReturnType<typeof makeFixture>;

interface Spec { seed: number; officers: boolean; weaponManager: boolean; webgl: boolean; moveLock: boolean; mineSweep: boolean; savedOrders: 0 | 1 | 2 }

/** The still-legacy collaborators: answers from the fixture fields, every call logged. */
function makeCollaborators(fx: Fixture, spec: Spec, C: Ctors) {
    const logged = (name: string, impl: (...a: Any[]) => unknown) => function (...args: Any[]) { note(name, args); return impl(...args); };
    const off = (ship: Any) => (ship && ship.fxOff) || {};
    const position = (ship: Any) => {
        const p = ship.fxPos;
        return {
            q: p.q, r: p.r,
            distanceTo: logged('pos.distanceTo', (o: Any) => {
                const dq = o.q - p.q, dr = o.r - p.r;
                return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2;
            })
        };
    };
    const shipManager: Any = {
        systems: {
            getSystemByName: logged('systems.getSystemByName', (ship: Any, name: string) => {
                for (const s of ship.systems) if (s && s.name === name) return s;
                return null;
            }),
            getOutput: logged('systems.getOutput', (_ship: Any, s: Any) => s.output),
            isDestroyed: logged('systems.isDestroyed', (_ship: Any, s: Any) => !!(s && s.destroyed)),
            isEngineDestroyed: logged('systems.isEngineDestroyed', (ship: Any) => !!ship.fxEngineDead),
            getSystemListThrustBoosted: logged('systems.getSystemListThrustBoosted', (ship: Any) => (ship.systems || []).filter((s: Any) => s && s.thrustPerBoost))
        },
        criticals: {
            hasCritical: logged('criticals.hasCritical', (s: Any, name: string) => ((s && s.crits) || []).filter((c: string) => c === name).length)
        },
        power: {
            isOffline: logged('power.isOffline', (_ship: Any, s: Any) => !!s.fxOffline),
            getBoost: logged('power.getBoost', (s: Any) => s.fxBoost || 0)
        },
        isDestroyed: logged('shipManager.isDestroyed', (ship: Any) => !!ship.fxDestroyed),
        isAdrift: logged('shipManager.isAdrift', (ship: Any) => !!ship.fxAdrift),
        getTurnDeployed: logged('shipManager.getTurnDeployed', (ship: Any) => ship.fxDeploy),
        getIniativeOrder: logged('shipManager.getIniativeOrder', (ship: Any) => ship.fxIniOrder),
        getShipPosition: logged('shipManager.getShipPosition', (ship: Any) => position(ship)),
        hasBetterInitive: logged('shipManager.hasBetterInitive', (a: Any, b: Any) => a.fxIni > b.fxIni || (a.fxIni === b.fxIni && String(a.id) > String(b.id))),
        shouldBeHidden: logged('shipManager.shouldBeHidden', (ship: Any) => !!ship.fxHidden)
    };
    const gamedata: Any = {
        ...fx.game, ships: fx.ships,
        getMyActiveShips: logged('gamedata.getMyActiveShips', () => fx.ships.filter((s: Any) => s.userid == gamedata.thisplayer && !s.fxDestroyed)),
        getShip: logged('gamedata.getShip', (id: Any) => fx.ships.find((s: Any) => s.id == id)),
        isMyShip: logged('gamedata.isMyShip', (ship: Any) => ship.userid == gamedata.thisplayer),
        isTerrain: logged('gamedata.isTerrain', (size: Any, userid: Any) => size >= 5 || userid === -5),
        drawIniGUI: logged('gamedata.drawIniGUI', () => undefined)
    };
    const officers = {
        CHARGE_MIN_HEXES: 4,
        REDLINE_PIVOT_FACTOR: fx.redlinePivotFactor,
        canAnticipate: logged('officers.canAnticipate', (ship: Any) => off(ship).ant),
        canEvade: logged('officers.canEvade', (ship: Any) => off(ship).eva),
        canGravRotate: logged('officers.canGravRotate', (ship: Any) => off(ship).grav),
        canCharge: logged('officers.canCharge', (ship: Any) => off(ship).charge),
        canRedline: logged('officers.canRedline', (ship: Any) => off(ship).redline),
        mayRedlinePivot: logged('officers.mayRedlinePivot', (ship: Any) => off(ship).mayRP),
        waivesCombatPivotPenalty: logged('officers.waivesCombatPivotPenalty', (ship: Any) => off(ship).waive),
        combatPivotCost: logged('officers.combatPivotCost', (ship: Any, cost: Any) => (off(ship).coord ? Math.ceil(cost / 2) : cost)),
        redlineThrustBonus: logged('officers.redlineThrustBonus', (ship: Any) => off(ship).rlBonus),
        shuntThrust: logged('officers.shuntThrust', (ship: Any) => off(ship).shunt),
        warriorEntry: logged('officers.warriorEntry', (ship: Any) => off(ship).warrior),
        redlineBurnFeedback: logged('officers.redlineBurnFeedback', () => undefined),
        pendingEvadeOb: logged('officers.pendingEvadeOb', () => 0),
        freeJinks: logged('officers.freeJinks', () => 0)
    };
    const weaponManager = {
        canCombatTurn: logged('weaponManager.canCombatTurn', (ship: Any) => !!ship.fxCombatTurn),
        computeShotModifiers: logged('weaponManager.computeShotModifiers', () => undefined)
    };
    const webglScene = { customEvent: logged('webglScene.customEvent', () => undefined) };
    const moveLock: Any = {
        inFlight: false,
        ask: logged('moveLock.ask', (_url: Any, ship: Any, _msg: Any, cb: Any) => {
            if (ship.fxAskReply) cb({ die: ship.fxDie });
            return ship.fxAskRet;
        }),
        protects: logged('moveLock.protects', (ship: Any) => !!ship.fxProtect),
        isLastRowLocked: logged('moveLock.isLastRowLocked', (ship: Any) => !!ship.fxLastLocked)
    };
    const mineSweep = {
        hasLockedRows: logged('mineSweep.hasLockedRows', (ship: Any) => !!ship.fxSwept),
        isLastRowLocked: logged('mineSweep.isLastRowLocked', (ship: Any) => !!ship.fxSweptLast),
        isLastRowSweptStep: logged('mineSweep.isLastRowSweptStep', () => false)
    };
    const savedOrders = spec.savedOrders === 1 ? { showNotice: logged('savedOrders.showNotice', () => undefined) } : { showNotice: 'not a function' };
    // The real mathlib.addToHexFacing and damageManager.getDamage (pure), logged.
    const addToHexFacing: (f: Any, a: Any) => Any = logged('mathlib.addToHexFacing', (facing: Any, add: Any) => {
        if (facing + add > 5) return addToHexFacing(0, facing + add - 6);
        if (facing + add < 0) return addToHexFacing(6, facing + add);
        return facing + add;
    }) as Any;
    const mathlib = { addToHexFacing };
    const damageManager = {
        getDamage: logged('damageManager.getDamage', (_ship: Any, system: Any) => {
            let damage = 0;
            if (system == null) throw new Error('system null');
            for (const i in system.damage) damage += system.damage[i].damage - system.damage[i].armour;
            return damage;
        })
    };
    const consoleStub = { log: logged('console.log', () => undefined), trace: logged('console.trace', () => undefined) };
    const globals: Record<string, unknown> = { shipManager, gamedata, mathlib, damageManager, ThoughtShield: C.ThoughtShield };
    if (spec.officers) globals.officers = officers;
    if (spec.weaponManager) globals.weaponManager = weaponManager;
    if (spec.webgl) globals.webglScene = webglScene;
    if (spec.moveLock) globals.moveLock = moveLock;
    if (spec.mineSweep) globals.mineSweep = mineSweep;
    if (spec.savedOrders) globals.savedOrders = savedOrders;
    return { globals, consoleStub, gamedata, moveLock };
}
type Collab = ReturnType<typeof makeCollaborators>;

const GLOBAL_KEYS = ['shipManager', 'gamedata', 'mathlib', 'damageManager', 'ThoughtShield', 'officers', 'weaponManager', 'webglScene', 'moveLock', 'mineSweep',
    'savedOrders', 'hexagon'];

/** The methods in this test's range (ANTICIPATED_TURN .. canChangeSpeed), by the arguments they take. */
const SHIP_METHODS = ['hasAnticipated', 'canAnticipate', 'hasEvaded', 'canEvade', 'getGravRotateRow', 'hasGravRotated', 'canGravRotate', 'getGravRotateState',
    'getChargeRow', 'hasSteppedThisTurn', 'canCharge', 'getChargeState', 'chargePickingFor', 'getChargeMarked', 'hasChargeTarget', 'isChargeSnap',
    'getRedlineRow', 'isRedlineCooling', 'hasOrderedThisTurn', 'canRedline', 'getRedlineState', 'getCombatPivotCost', 'getCombatPivotRotation', 'isPivoting',
    'isHalfPhased', 'canHalfPhase', 'getContraction', 'hasPivoted', 'hasCombatPivoted', 'hasCombatPivotPenalty', 'isRedlinePivotNext', 'combatPivotPenalty',
    'hasPivotedForShooting'];
const MUTATORS = ['doEvade', 'doGravRotate', 'toggleCharge', 'doCharge', 'toggleRedline', 'doRedline', 'doPivot', 'doForcedPivot', 'doHalfPhase', 'doContraction',
    'amendContractValue', 'doIntoPivotTurn'];
const RANGE_METHODS = ['isAnticipatedTurn', ...SHIP_METHODS, 'doEvade', 'doGravRotate', 'toggleCharge', 'isChargeTarget', 'chargeBeaten', 'doCharge', 'chargeSnapCost',
    'toggleRedline', 'doRedline', 'doPivot', 'doForcedPivot', 'doHalfPhase', 'canContract', 'doContraction', 'amendContractValue', 'canTurnIntoPivot',
    'doIntoPivotTurn', 'isRedlinePivot', 'canChangeSpeed'];

function runSteps(P: Any, fx: Fixture, spec: Spec, env: Env, col: Collab) {
    const R = createRandom(spec.seed * 13 + 5);
    const gd = col.gamedata;
    const T = fx.T;
    const ships = fx.ships;
    const step = (name: string, args: unknown[], edge = false) => {
        const out = outcome(() => digest(P[name](...args)));
        env.log.push(['step', name, summarise(args), out, edge, P.chargePicking]);
        return out;
    };
    const snap = (ship: Any) => env.log.push(['rows', ship && ship.id, toPlain(ship && ship.movement), P.chargePicking]);

    // Edge values: null / empty arguments, where most methods throw - in the Movement and the Firing phase.
    for (const phase of [2, 3]) {
        gd.gamephase = phase;
        for (const m of RANGE_METHODS) {
            for (const args of [[], [null], [null, null], [{}], [{ movement: [] }, {}], [{ movement: [], attached: {}, systems: [] }, true],
                [{ movement: [null], attached: {}, systems: [] }], [{ flight: true, movement: [], attached: {}, systems: [], pivotcost: 2, freethrust: 3 }, false],
                [{ movement: [{ turn: T, type: 'pivotright', value: 'combatpivot', assignedThrust: [1], requiredThrust: [3], commit: true, preturn: false, facing: 1, heading: 1, speed: 3 }],
                    attached: {}, systems: [], flight: true, pivotcost: 2, freethrust: 1 }, 1]]) {
                step(m, args, true);
            }
        }
    }
    gd.gamephase = 2;

    const readShip = (ship: Any) => {
        for (const m of SHIP_METHODS) step(m, [ship]);
        step('getRedlineRow', [ship, T - 1]);
        step('getRedlineRow', [ship, String(T)]);
        for (const v of [1, -1, 0]) step('canContract', [ship, v]);
        for (const right of [true, false]) { step('canTurnIntoPivot', [ship, right]); step('canChangeSpeed', [ship, right]); }
        for (const cost of [0, 1, 2, 3, 5, '4']) step('chargeSnapCost', [ship, cost]);
        if (Array.isArray(ship.movement)) for (const move of ship.movement) { step('isAnticipatedTurn', [move]); step('isRedlinePivot', [move]); }
    };
    const readPass = () => {
        for (const phase of [2, 3, 2, 3, 1, -1]) {
            gd.gamephase = phase;
            for (const ship of ships) {
                gd.thisplayer = R.chance(0.7) ? ship.userid : R.pick([1, 2, 3]);
                readShip(ship);
            }
        }
        gd.gamephase = 2;
        for (const ship of ships) for (const target of ships) { step('isChargeTarget', [ship, target]); step('chargeBeaten', [ship, target]); }
    };

    readPass();
    // Officers' answers switched over, the other rules, and the next turn (last turn's rows: Redline cooling, the owed extended turn).
    for (const ship of ships) for (const k of ['ant', 'eva', 'grav', 'charge', 'redline', 'mayRP', 'waive', 'coord']) ship.fxOff[k] = !ship.fxOff[k];
    const savedRules = gd.rules;
    gd.rules = savedRules && savedRules.initiativeCategories ? {} : { initiativeCategories: 1 };
    col.moveLock.inFlight = true;
    readPass();
    gd.rules = savedRules;
    col.moveLock.inFlight = false;
    gd.turn = T + 1;
    readPass();
    gd.turn = T;
    // Every gate leaning towards yes: officers serving, combat turns allowed, ships alive and deployed.
    const savedFx = ships.map((s: Any) => ({ off: { ...s.fxOff }, ct: s.fxCombatTurn, d: s.fxDestroyed, dep: s.fxDeploy }));
    for (const ship of ships) {
        for (const k of ['ant', 'eva', 'grav', 'charge', 'redline', 'mayRP']) ship.fxOff[k] = true;
        ship.fxCombatTurn = true; ship.fxDestroyed = false; ship.fxDeploy = Math.min(ship.fxDeploy, T);
    }
    readPass();
    ships.forEach((s: Any, i: number) => { s.fxOff = savedFx[i]!.off; s.fxCombatTurn = savedFx[i]!.ct; s.fxDestroyed = savedFx[i]!.d; s.fxDeploy = savedFx[i]!.dep; });

    // A random sequence of orders, mostly by the owner in the method's own phase, each followed by a few reads.
    const PHASE: Record<string, number> = { doEvade: 3, doGravRotate: 2, toggleCharge: 2, doCharge: 2, toggleRedline: 2, doRedline: 2, doPivot: 2, doForcedPivot: 2,
        doHalfPhase: 2, doContraction: 2, amendContractValue: 2, doIntoPivotTurn: 2 };
    const contracts = (s: Any) => Array.isArray(s.systems) && s.systems.some((x: Any) => x && Object.prototype.hasOwnProperty.call(x, 'contraction'));
    const ELIGIBLE: Record<string, (s: Any) => boolean> = {
        doEvade: (s) => !!s.flight, doRedline: (s) => !!s.flight, toggleRedline: (s) => !!s.flight, doGravRotate: (s) => !!s.gravitic && !s.flight,
        toggleCharge: (s) => !s.flight, doCharge: (s) => !s.flight, doHalfPhase: (s) => s.halfPhaseThrust > 0, doContraction: contracts, amendContractValue: contracts,
        doIntoPivotTurn: (s) => !s.flight, doForcedPivot: (s) => !s.flight && !s.agile, doPivot: () => true
    };
    const OFFICER: Record<string, string> = { doEvade: 'eva', doRedline: 'redline', toggleRedline: 'redline', doGravRotate: 'grav', toggleCharge: 'charge', doCharge: 'charge', doPivot: 'mayRP' };
    const sequence = (turn: number, nSteps: number) => {
        for (let k = 0; k < nSteps; k++) {
            const m = R.pick(MUTATORS);
            const eligible = ships.filter(ELIGIBLE[m]!);
            const ship = eligible.length && R.chance(0.85) ? R.pick(eligible) : R.pick(ships);
            gd.turn = R.chance(0.92) ? turn : R.pick([turn + 1, turn - 1]);
            gd.thisplayer = R.chance(0.8) ? ship.userid : R.pick([1, 2, 3]);
            col.moveLock.inFlight = R.chance(0.1);
            if (R.chance(0.5)) {
                // The test leans the officers' answers towards yes (the same in both worlds).
                if (OFFICER[m]) ship.fxOff[OFFICER[m]] = true;
                ship.fxCombatTurn = true;
                env.log.push(['lean', ship.id, m]);
            }
            if (R.chance(0.25)) {
                // The player confirms: every row is committed (the same in both worlds).
                for (const r of ship.movement) if (r) r.commit = true;
                env.log.push(['commitAll', ship.id]);
            }
            gd.gamephase = R.chance(0.8) ? PHASE[m] : R.pick([2, 3, 1, '2']);
            if (m === 'doPivot' && ship.flight && R.chance(0.6)) gd.gamephase = 3;
            if (m === 'doCharge') {
                const enemies = ships.filter((t: Any) => t.team != ship.team);
                const target = R.chance(0.7) && enemies.length ? R.pick(enemies) : R.chance(0.9) ? R.pick(ships) : R.pick<Any>([null, ship]);
                if (R.chance(0.5)) step('toggleCharge', [ship]);
                step(m, [ship, target]);
            } else if (m === 'doPivot' || m === 'doIntoPivotTurn') step(m, [ship, R.pick<Any>([true, false, 1, 0])]);
            else if (m === 'doForcedPivot') step(m, [ship, R.chance(0.5)]);
            else if (m === 'doContraction') step(m, [ship, R.pick<Any>([1, 1, -1, -1, 0])]);
            else if (m === 'amendContractValue') step(m, [ship, R.pick<Any>([1, -1, 2, -3])]);
            else if (m === 'toggleCharge' && R.chance(0.3)) { step(m, [ship]); step(m, [ship]); }
            else step(m, [ship]);
            snap(ship);
            if (m === 'doContraction' || m === 'amendContractValue') env.log.push(['contract', ship.id, toPlain(ship.systems), ship.forwardDefense, ship.sideDefense]);
            if (R.chance(0.5)) {
                for (const r of ['getChargeState', 'chargePickingFor', 'getRedlineState', 'getGravRotateState', 'isPivoting', 'getContraction', 'hasPivoted', 'isChargeSnap', 'combatPivotPenalty']) step(r, [ship]);
                step('canChangeSpeed', [ship, R.chance(0.5)]);
                step('canTurnIntoPivot', [ship, R.chance(0.5)]);
            }
        }
    };
    sequence(T, 600);
    sequence(T + 1, 300);
    gd.turn = T; gd.gamephase = 2; col.moveLock.inFlight = false;
    readPass();
}

interface Result { log: unknown[]; state: unknown }

function snapshot(fx: Fixture, P: Any) {
    return toPlain({ ships: fx.ships, chargePicking: P.chargePicking });
}

function runLegacy(spec: Spec): Result {
    const env: Env = { log: [] };
    active = env;
    const C = makeCtors();
    const fx = makeFixture(spec.seed, C);
    const col = makeCollaborators(fx, spec, C);
    const W: LegacyWorld = createLegacyWorld(['client/movement.js'], { ...col.globals, console: col.consoleStub });
    const P = W.shipManager.movement;
    runSteps(P, fx, spec, env, col);
    return { log: env.log, state: snapshot(fx, P) };
}

function runTs(spec: Spec): Result {
    const env: Env = { log: [] };
    active = env;
    const C = makeCtors();
    const fx = makeFixture(spec.seed, C);
    const col = makeCollaborators(fx, spec, C);
    const { globals, consoleStub } = col;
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
        loadPortedFiles(['client/movement.js'], window);
        const P = w.shipManager.movement;
        runSteps(P, fx, spec, env, col);
        return { log: env.log, state: snapshot(fx, P) };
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

const SPECS: Spec[] = Array.from({ length: Number(process.env.MOVB_N || 40) }, (_, i) => ({
    seed: 7001 + i * 41, officers: i % 5 !== 4, weaponManager: i % 6 !== 5, webgl: i % 4 !== 3, moveLock: i % 7 !== 6, mineSweep: i % 3 === 1,
    savedOrders: (i % 3) as 0 | 1 | 2
}));

const allLegacySteps: Any[] = [];
const allLegacyLog: Any[] = [];

const label = (s: Spec) => `seed ${s.seed}${s.officers ? '' : ' (no officers)'}${s.weaponManager ? '' : ' (no weaponManager)'}${s.webgl ? '' : ' (no webglScene)'}`
    + `${s.moveLock ? '' : ' (no moveLock)'}${s.mineSweep ? ' (mineSweep)' : ''}`;

describe('client/movement.js (shipManager.movement): officers, charge, redline, pivots, contraction, canChangeSpeed', () => {
    describe.each(SPECS.map((s) => [label(s), s] as const))('%s', (_label, spec) => {
        it('gives the same results, call logs and final fixture state', () => {
            const legacy = runLegacy(spec);
            const ts = runTs(spec);
            const n = Math.max(ts.log.length, legacy.log.length);
            for (let i = 0; i < n; i++) {
                if (JSON.stringify(ts.log[i]) !== JSON.stringify(legacy.log[i])) {
                    if (process.env.MOVB_CTX) {
                        let j = i; while (j > 0 && (legacy.log[j] as Any)[0] !== 'step') j--;
                        let k = j - 1; while (k > 0 && (legacy.log[k] as Any)[0] !== 'step') k--;
                        console.info(legacy.log.slice(k, i + 1).map((e) => JSON.stringify(e).slice(0, 400)).join('\n'));
                    }
                    expect([i, ts.log[i]]).toEqual([i, legacy.log[i]]);
                }
            }
            expect(ts.log.length).toBe(legacy.log.length);
            expect(ts.state).toEqual(legacy.state);
            for (const e of legacy.log as Any[]) { allLegacyLog.push(e); if (e[0] === 'step') allLegacySteps.push(e); }
        }, 60000);
    });

    it('guards: every method is called often, reaches several answers, and mostly does not throw', () => {
        const steps = allLegacySteps.filter((e) => !e[4]);
        // Missing page globals, on purpose: webglScene / weaponManager / officers read bare (ReferenceError), window.webglScene in updateAssignThrust (TypeError).
        const KNOWN = ['ReferenceError: webglScene is not defined', 'ReferenceError: weaponManager is not defined', 'ReferenceError: officers is not defined',
            "TypeError: Cannot read properties of undefined (reading 'customEvent')"];
        const stats = new Map<string, { n: number; t: number; f: number; threw: number; values: Set<string> }>();
        for (const e of steps) {
            const st = stats.get(e[1]) ?? { n: 0, t: 0, f: 0, threw: 0, values: new Set<string>() };
            st.n++;
            if ('threw' in e[3]) { if (!KNOWN.includes(e[3].threw)) st.threw++; }
            else {
                if (e[3].ok === true) st.t++;
                if (e[3].ok === false) st.f++;
                st.values.add(JSON.stringify(e[3].ok ?? null).slice(0, 300));
            }
            stats.set(e[1], st);
        }
        if (process.env.MOVB_STATS) {
            // MOVB_STATS=<file>: the per-method counts and the commonest throws, for tuning the guards.
            const lines = [...stats].map(([m, s]) => `${m} n=${s.n} t=${s.t} f=${s.f} threw=${s.threw} vals=${s.values.size}`);
            const msgs = new Map<string, number>();
            for (const e of steps) if ('threw' in e[3]) { const k = `${e[1]}: ${e[3].threw}`; msgs.set(k, (msgs.get(k) ?? 0) + 1); }
            lines.push(...[...msgs].sort((x, y) => y[1] - x[1]).slice(0, 40).map(([k, n]) => `THROW ${n} ${k}`), `steps ${steps.length}`);
            fs.writeFileSync(process.env.MOVB_STATS, lines.join('\n'));
        }
        expect.soft(steps.length).toBeGreaterThan(150000);
        for (const m of RANGE_METHODS) expect.soft(stats.get(m)?.n ?? 0, m).toBeGreaterThanOrEqual(['doEvade', 'doGravRotate', 'doCharge', 'doRedline', 'doHalfPhase',
            'doForcedPivot', 'amendContractValue', 'toggleRedline', 'doContraction', 'doIntoPivotTurn', 'doPivot'].includes(m) ? 300 : 1000);
        const BOOLEAN = ['isAnticipatedTurn', 'hasAnticipated', 'canAnticipate', 'hasEvaded', 'canEvade', 'doEvade', 'hasGravRotated', 'canGravRotate',
            'hasSteppedThisTurn', 'canCharge', 'chargePickingFor', 'hasChargeTarget', 'isChargeSnap', 'isRedlineCooling', 'hasOrderedThisTurn', 'canRedline',
            'toggleRedline', 'doRedline', 'toggleCharge', 'doCharge', 'isChargeTarget', 'chargeBeaten', 'isHalfPhased', 'canHalfPhase', 'canContract',
            'canTurnIntoPivot', 'hasCombatPivoted', 'hasCombatPivotPenalty', 'isRedlinePivotNext', 'isRedlinePivot', 'hasPivotedForShooting', 'canChangeSpeed'];
        for (const m of BOOLEAN) {
            expect.soft(stats.get(m)!.t, `${m} true`).toBeGreaterThanOrEqual(m.startsWith('do') || m.startsWith('toggle') ? 15 : 40);
            expect.soft(stats.get(m)!.f, `${m} false`).toBeGreaterThanOrEqual(40);
        }
        const VOID = ['doPivot', 'doForcedPivot', 'doHalfPhase', 'doContraction', 'amendContractValue', 'doIntoPivotTurn'];
        for (const m of RANGE_METHODS.filter((x) => !BOOLEAN.includes(x) && !VOID.includes(x))) {
            expect.soft(stats.get(m)!.values.size, `${m} distinct answers`).toBeGreaterThanOrEqual(3);
        }
        const THROWY: Record<string, number> = {};
        for (const m of RANGE_METHODS) {
            const st = stats.get(m)!;
            expect.soft(st.threw / st.n, `${m} throw rate`).toBeLessThan(THROWY[m] ?? 0.1);
        }
        // Every answer of the state methods.
        const okOf = (m: string) => steps.filter((e) => e[1] === m && 'ok' in e[3]).map((e) => e[3].ok);
        const countOf = (m: string, v: unknown) => okOf(m).filter((x) => x === v).length;
        for (const [m, answers] of [['getGravRotateState', [null, 'ready', 'done']], ['getChargeState', [null, 'off', 'picking', 'on', 'locked']],
            ['getRedlineState', [null, 'ready', 'on', 'locked', 'cooling']], ['isPivoting', ['no', 'left', 'right']], ['combatPivotPenalty', [0, 1, 3, 4]],
            ['doGravRotate', [false, true, undefined]]] as const) {
            for (const a of answers) expect.soft(countOf(m, a), `${m} -> ${a}`).toBeGreaterThanOrEqual(10);
        }
        // Rows pushed and spliced by the orders (rows snapshots after each one).
        const rowsAfter = allLegacyLog.filter((e) => e[0] === 'rows');
        const lastTypes = new Map<string, number>();
        for (const e of rowsAfter) { const rows = e[2] as Any[]; const t = rows && rows.length && rows[rows.length - 1] ? `${rows[rows.length - 1].type}:${rows[rows.length - 1].value}` : 'none'; lastTypes.set(t, (lastTypes.get(t) ?? 0) + 1); }
        for (const t of ['evade:0', 'redline:0', 'pivotright:combatpivot', 'pivotleft:combatpivot', 'pivotright:0', 'pivotleft:0', 'halfPhase:0', 'contract:1',
            'turnright:turnIntoPivot', 'turnleft:turnIntoPivot']) {
            expect.soft(lastTypes.get(t) ?? 0, `last row ${t}`).toBeGreaterThanOrEqual(5);
        }
        expect.soft([...lastTypes.keys()].filter((k) => k.startsWith('charge:')).length, 'charge rows').toBeGreaterThanOrEqual(3);
        const forced = rowsAfter.filter((e) => { const rows = e[2] as Any[]; const l = rows && rows[rows.length - 1]; return l && l.forced === true && /^pivot/.test(l.type); });
        expect.soft(forced.length, 'forced pivots').toBeGreaterThanOrEqual(5);
        for (const ev of ['moveLock.ask', 'savedOrders.showNotice', 'officers.redlineBurnFeedback', 'webglScene.customEvent', 'moveLock.protects', 'pos.distanceTo',
            'damageManager.getDamage', 'officers.warriorEntry', 'officers.combatPivotCost', 'officers.mayRedlinePivot', 'officers.waivesCombatPivotPenalty',
            'weaponManager.canCombatTurn', 'mineSweep.hasLockedRows', 'gamedata.getMyActiveShips', 'shipManager.hasBetterInitive', 'mathlib.addToHexFacing']) {
            expect.soft(allLegacyLog.filter((e) => e[0] === ev).length, ev).toBeGreaterThanOrEqual(5);
        }
        const contractLogs = allLegacyLog.filter((e) => e[0] === 'webglScene.customEvent' && JSON.stringify(e[1]).includes('SystemDataChanged'));
        expect.soft(contractLogs.length, 'SystemDataChanged').toBeGreaterThanOrEqual(10);
        for (const k of KNOWN) expect.soft(steps.filter((e) => 'threw' in e[3] && e[3].threw === k).length, k).toBeGreaterThanOrEqual(10);
        expect.soft(steps.filter((e) => 'threw' in e[3]).length / steps.length, 'overall throw rate').toBeLessThan(0.06);
        expect.soft(okOf('getChargeMarked').filter((v) => v !== null).length, 'charge marked').toBeGreaterThanOrEqual(10);
        expect.soft(okOf('getCombatPivotRotation').filter((v) => v >= 2).length, 'rotation 2+').toBeGreaterThanOrEqual(5);
    });
});
