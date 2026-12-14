/**
 * TS-only (the user, 2026-12-13): the animation options the grouped replay pass needs
 * (plans/GROUPED_REPLAY_EFFECTS_PLAN.md). The pass plays a whole kind (EM Storm, Dust, Defensive Plasma Web) at once
 * with ONE log entry and no camera move, so the per-ship and per-hex animations it builds must be able to leave out
 * their own log entry and camera pan, and LogAnimation must carry a grouped entry. No legacy twin.
 *
 * The real Animation, LogAnimation, AllWeaponFireAgainstShipAnimation and HexTargetedWeaponFireAnimation run on the
 * jsdom window; the effects, camera, managers and combat log are recording stubs.
 */
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { loadJQuery, loadSeedRandom } from './support/pageGlobals';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const FILES = [
    'client/renderer/animationStrategy/animation/Animation.js',
    'client/renderer/animationStrategy/animation/LogAnimation.js',
    'client/renderer/animationStrategy/animation/AllWeaponFireAgainstShipAnimation.js',
    'client/renderer/animationStrategy/animation/HexTargetedWeaponFireAnimation.js'
];

let calls: unknown[][];
const w = window as Any;

class RammingAttack { animation = 'bolt'; animationArray = []; animationColorArray = []; animationColor = [1, 2, 3]; animationExplosionScale = 1; animationExplosionScaleArray = []; noProjectileArray = []; fireOrders = []; priority = 1; firingMode = 1; }
class PakmaraPlasmaWeb { name = 'PakmaraPlasmaWeb'; animation = 'ball'; animationColor = [75, 250, 90]; animationExplosionScale = 0.5; noProjectile = true; firingMode = 1; changeFiringMode() {} }

const ship: Any = { id: 1 };
const icon: Any = { shipId: 1, preFireMovements: [] };
const container: Any = { getByShip: () => icon };
// An EM-Storm-shaped order: a 0-shot report on the unit's own Ramming Attack.
const stormFire = (): Any => ({ id: 701, shots: 0, hits: 0, firingMode: 1, shooter: ship, weapon: new RammingAttack(), damagesCaused: [], intercepts: [],
    fireOrder: { id: 701, shooterid: 1, targetid: 1, damageclass: 'EMStorm', resolutionOrder: 1 } });

const recorder = (kind: string, duration: number) => function (this: Any, ...args: unknown[]) {
    calls.push([kind, ...args.filter((a) => typeof a === 'number' || typeof a === 'string')]);
    this.getDuration = () => duration;
    this.render = () => undefined;
    this.cleanUp = () => undefined;
};

beforeAll(() => {
    loadJQuery();
    loadSeedRandom();
    loadPortedFiles(FILES, window);
});

beforeEach(() => {
    calls = [];
    w.THREE = { Color: function Color() { /* colour */ } };
    w.CameraPositionAnimation = recorder('camera', 1300);
    w.SystemDestroyedEffect = function (this: Any) { this.render = () => undefined; this.cleanUp = () => undefined; this.getSectionLosses = () => []; this.add = () => undefined; };
    w.TorpedoEffect = recorder('torpedo', 500);
    w.BlinkEffect = recorder('blink', 500);
    w.Explosion = recorder('explosion', 0);
    w.FireAnimationHelper = {
        getShipPositionAtTime: () => ({ x: 10, y: 20 }),
        getShipPositionForFiring: () => ({ x: 10, y: 20 })
    };
    w.Config = { HEX_SIZE: 50 };
    w.gamedata = { turn: 3, playAudio: false };
    w.shipManager = { shouldBeHidden: () => false, isHiddenUnit: () => false, systems: { getDisplayName: () => 'x' }, criticals: { sufferedCritThisTurn: () => false, hasCriticalOnTurn: () => false } };
    w.weaponManager = {
        getAllFireOrdersForDisplayingAgainst: () => [stormFire()],
        getAllPreFireOrdersForDisplayingAgainst: () => [stormFire()]
    };
    w.combatLog = {
        critAnimations: {},
        logKindKey: (fo: Any) => '-' + fo.id,
        logFireOrders: (fire: Any) => { calls.push(['logFireOrders', [].concat(fire).map((f: Any) => f.id)]); return { el: 'fire' }; },
        logGroupedEntry: (kind: Any, rows: Any[][]) => { calls.push(['logGroupedEntry', kind.key, rows.map((r) => r.map((f) => f.id))]); return { el: 'grouped' }; },
        removeFireOrders: (el: Any) => { calls.push(['removeFireOrders', el && el.el]); }
    };
});

const logStub = (): Any => ({ addLogEntryFire: (orders: Any, time: number) => calls.push(['addLogEntryFire', time]) });
const cameras = () => calls.filter((c) => c[0] === 'camera').length;
const logged = () => calls.filter((c) => c[0] === 'addLogEntryFire').length;

describe('AllWeaponFireAgainstShipAnimation options', () => {
    it('adds its own log entry and camera pan by default', () => {
        new w.AllWeaponFireAgainstShipAnimation(ship, container, {}, w.gamedata, 0, {}, {}, logStub(), false, {});
        expect(logged()).toBe(1);
        expect(cameras()).toBe(1);
    });

    it('skipLog leaves the log entry to the caller', () => {
        new w.AllWeaponFireAgainstShipAnimation(ship, container, {}, w.gamedata, 0, {}, {}, logStub(), false, { skipLog: true });
        expect(logged()).toBe(0);
        expect(cameras()).toBe(1);
    });

    it('skipCamera and skipLog together add neither', () => {
        const a = new w.AllWeaponFireAgainstShipAnimation(ship, container, {}, w.gamedata, 0, {}, {}, logStub(), true, { skipLog: true, skipCamera: true });
        expect(logged()).toBe(0);
        expect(cameras()).toBe(0);
        expect(a.getDuration()).toBeGreaterThan(0);
    });
});

describe('HexTargetedWeaponFireAnimation options', () => {
    const hexFire = (): Any => ({ id: 705, shooter: ship, weapon: new PakmaraPlasmaWeb(), fireOrder: { id: 705, x: 2, y: 3, firingMode: 1, shotshit: 1, targetid: -1 } });

    it('adds a log entry and a camera pan per shot by default', () => {
        new w.HexTargetedWeaponFireAnimation(0, {}, container, 3, {}, logStub(), [hexFire()]);
        expect(logged()).toBe(1);
        expect(cameras()).toBe(1);
    });

    it('skipCamera and skipLog leave out both, and the shot still plays', () => {
        const a = new w.HexTargetedWeaponFireAnimation(0, {}, container, 3, {}, logStub(), [hexFire()], { skipCamera: true, skipLog: true });
        expect(logged()).toBe(0);
        expect(cameras()).toBe(0);
        expect(calls.filter((c) => c[0] === 'torpedo').length).toBe(1);
        expect(a.getDuration()).toBeGreaterThan(0);
    });
});

describe('LogAnimation grouped entry', () => {
    const KIND: Any = { key: 'EMStorm', label: 'EM STORM' };
    const rows: Any = [[{ id: 701 }], [{ id: 702 }]];

    it('shows the grouped entry once the clock passes it, and takes it away going back', () => {
        const log = new w.LogAnimation();
        log.addLogEntryGrouped(KIND, rows, 100);
        log.render(0, 50);
        expect(calls).toEqual([]);
        log.render(0, 150);
        expect(calls).toEqual([['logGroupedEntry', 'EMStorm', [[701], [702]]]]);
        log.render(0, 50);
        expect(calls[1]).toEqual(['removeFireOrders', 'grouped']);
    });

    it('removes a shown grouped entry on cleanUp', () => {
        const log = new w.LogAnimation();
        log.addLogEntryGrouped(KIND, rows, 100);
        log.render(0, 150);
        log.cleanUp();
        expect(calls[calls.length - 1]).toEqual(['removeFireOrders', 'grouped']);
    });
});
