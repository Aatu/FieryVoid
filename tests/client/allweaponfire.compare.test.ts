/**
 * Legacy vs TS: AllWeaponFireAgainstShipAnimation - every shot at one ship in a replay.
 * Identical stubs for weaponManager/shipManager/combatLog/Structure, fresh weapon objects per
 * world (the animation mutates them), shared seedrandom (the animation re-seeds it per fire and
 * per shot target, so the ORDER of random draws is part of what is compared).
 */
import { SIMULTANEOUS_FIRE_SPREAD } from '../../source/public/client-ts/renderer/animationStrategy/animation/AllWeaponFireAgainstShipAnimation';
import { CubicBezierCurve, QuadraticBezierCurve, Vector2, Vector3 } from 'three';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import ported from '../../source/public/client-ts/ported.json';
import { DROPPED_FILES, loadPortedFiles } from '../../source/public/client-ts/publish';
import { dropParticlePixelRatio } from './support/particlePixelRatio';
import { boltScale } from '../../source/public/client-ts/renderer/animationStrategy/animation/effects/projectile';
import { createFakeRenderer } from './support/fakeThree';
import { expectRecorded } from './support/recorded';
import { createLegacyWorld, loadJQuery, loadSeedRandom, runInWorld, type LegacyWorld } from './support/legacyWorld';
import { toPlain } from './support/plain';
import { installCanvasRecorder } from './support/recordingContext';

const NEEDED = /mathlib|hexagon\/|HexagonMath|AbstractCanvas|coordinateConverter|sprite\/(LineSprite|TextSprite)|animationStrategy\/animation\//;
const FILES = Object.keys(ported.game).filter((file) => NEEDED.test(file) && !DROPPED_FILES.includes(file));
const SHADERS = ['effectVertexShader', 'effectFragmentShader', 'starVertexShader', 'starFragmentShader']
    .map((id) => `<script type="x-shader" id="${id}">/* ${id} */</script>`).join('');

// Named classes: shots are grouped by weapon.constructor.name.
class Structure { constructor(public id: number, public location: number, public ship?: { id: number }) {} }
class GenericSystem { constructor(public id: number, public ship?: { id: number }, public name = 'sys') {} }
class StdParticleBeam {}
class LaserCannon {}
class ProximityMine {}
class ClassSMissile {}
class GraviticMine {}
class FighterGun {}
class FakeShipIcon { constructor(public shipId: number, public x = 0, public y = 0) {} getPosition() { return { x: this.x, y: this.y }; } }

const clock = { frame: -1 };

function createAudioClass(log: unknown[]) {
    return class FakeAudio {
        src: string; volume = 1; currentTime = 0;
        constructor(src: string) { this.src = src; log.push(['Audio', src]); }
        cloneNode() { log.push(['Audio.clone', this.src]); const c = new FakeAudio(this.src); c.volume = this.volume; return c; }
        play() { log.push(['Audio.play', this.src, this.volume, 'at frame', clock.frame]); return Promise.resolve(); }
        pause() { log.push(['Audio.pause', this.src]); }
    };
}

/** Weapons and fire entries, built fresh for each world (the animation writes into weapons). */
function buildFire(C: LegacyWorld) {
    const O = C.hexagon.Offset;
    const weapon = <T extends object>(Cls: new () => T, props: Record<string, unknown>) =>
        Object.assign(new Cls(), { animation: 'bolt', animationArray: [], animationColorArray: [], animationColor: [200, 100, 50], animationExplosionScale: 0.5, fireOrders: [], priority: 5, ...props });
    const enemy = { id: 1 }, ally = { id: 2, flight: true }, hidden = { id: 3 }, launcher = { id: 4 };
    const target = { id: 10 };
    const sys = (id: number, destroyed: boolean, extra: Record<string, unknown> = {}) => ({ system: new GenericSystem(id, target, `System ${id}`), destroyed, ...extra });
    const struct = (id: number, location: number, destroyed: boolean) => ({ system: new Structure(id, location, target), destroyed });
    const fo = (id: number, props: Record<string, unknown>) => ({ id, resolutionOrder: id, damageclass: 'Standard', targetid: 10, shooterid: 1, turn: 3, calledid: -1, ...props });

    const beam = weapon(StdParticleBeam, { animationArray: [null, 'bolt', 'trail'], animationExplosionScaleArray: { 1: 0.7, 2: 0.9 }, noProjectileArray: { 1: false, 2: false } });
    const laser = weapon(LaserCannon, { animation: 'laser', animationColor: [255, 0, 0] });
    const mine = weapon(ProximityMine, { animation: 'ball', name: 'ProximityMine', hasSpecialLaunchHexCalculation: true, fireOrders: [{ x: 4, y: 4 }] });
    const ball = weapon(ProximityMine, { animation: 'ball', name: 'NotAMine', specialPosNoLauncher: true, fireOrders: [{ x: 2, y: 3 }] });
    const missile = weapon(ClassSMissile, { animation: 'trail', ballistic: true, priority: 2 });
    const torpedo = weapon(ClassSMissile, { animation: 'torpedo' });
    const pull = weapon(GraviticMine, { animation: 'ball' });
    const fighter = weapon(FighterGun, { animation: 'mystery', noProjectile: true });

    const entries = [
        { id: 101, shooter: enemy, weapon: beam, firingMode: 1, fireOrder: fo(5, {}), shots: 4, hits: 3, damagesCaused: [sys(11, true), struct(12, 2, true), sys(13, false)] },
        { id: 102, shooter: enemy, weapon: beam, firingMode: 1, fireOrder: fo(5, {}), shots: 2, hits: 1, damagesCaused: [struct(14, 0, true)] },
        { id: 103, shooter: enemy, weapon: beam, firingMode: 2, fireOrder: fo(6, { calledid: 7 }), shots: 3, hits: 0, damagesCaused: [] },
        { id: 104, shooter: enemy, weapon: laser, firingMode: 0, fireOrder: fo(2, {}), shots: 2, hits: 2, damagesCaused: [sys(15, false, { damageclass: 'Standard' })] },
        { id: 105, shooter: launcher, weapon: mine, firingMode: 0, fireOrder: fo(3, { shooterid: 4 }), shots: 1, hits: 1, damagesCaused: [sys(16, true)] },
        { id: 106, shooter: launcher, weapon: ball, firingMode: 0, fireOrder: fo(3, { shooterid: 4 }), shots: 2, hits: 1, damagesCaused: [] },
        { id: 107, shooter: launcher, weapon: missile, firingMode: 0, fireOrder: fo(4, { shooterid: 4 }), shots: 3, hits: 2, damagesCaused: [sys(17, true), sys(18, true), struct(19, 3, true)] },
        { id: 108, shooter: hidden, weapon: torpedo, firingMode: 0, fireOrder: fo(4, { shooterid: 3, damageclass: 'HyperspaceJump' }), shots: 1, hits: 1, damagesCaused: [sys(20, true)] },
        { id: 109, shooter: enemy, weapon: pull, firingMode: 0, fireOrder: fo(1, { damageclass: 'graviticPull' }), shots: 2, hits: 2, damagesCaused: [sys(21, false)] },
        { id: 110, shooter: ally, weapon: fighter, firingMode: 0, fireOrder: fo(1, {}), shots: 3, hits: 1, damagesCaused: [{ system: new GenericSystem(22, undefined, 'Fighter 2'), destroyed: false }] },
        { id: 111, shooter: enemy, weapon: weapon(FighterGun, { priority: 1 }), firingMode: 0, fireOrder: fo(1, { damageclass: 'graviticShear' }), shots: 1, hits: 1, damagesCaused: [] },
        // Same shooter, weapon and mode as 101/102 - only the called shot differs, so only calledid splits it off
        // (the order's calledid: an incoming-fire record has none of its own - ts-client-fixes typesHoles).
        { id: 112, shooter: enemy, weapon: beam, firingMode: 1, fireOrder: fo(5, { calledid: 7 }), shots: 1, hits: 1, damagesCaused: [] },
        // A ballistic laser at a moving target: its aim point depends on the launch-hex time rule.
        { id: 113, shooter: enemy, weapon: weapon(LaserCannon, { animation: 'laser', ballistic: true }), firingMode: 0, fireOrder: fo(7, {}), shots: 1, hits: 1, damagesCaused: [] }
    ];
    const icons: Record<number, FakeShipIcon & Record<string, unknown>> = {};
    for (const [id, x, y] of [[1, -300, 0], [2, 200, 200], [3, 9999, 9999], [4, -100, -250], [10, 0, 0], [11, 50, 50]] as const) {
        const icon = new FakeShipIcon(id, x, y) as FakeShipIcon & Record<string, unknown>;
        icon.getLastMovement = () => ({ position: new O(Math.round(x / 87), Math.round(y / 75)) });
        icons[id] = icon;
    }
    icons[11]!.preFireMovements = [{ position: new O(7, 7) }];
    return { entries, icons };
}

async function scenario(C: LegacyWorld, seed: (s: string) => void, log: unknown[]) {
    seed('fv-all-weapon-fire');
    C.coordinateConverter.init(1600, 900);
    const { entries, icons } = buildFire(C);
    const container = { getByShip: (ship: { id: number }) => icons[ship.id] ?? icons[10] };
    const sceneObjects: Array<Record<string, unknown>> = [];
    const scene = { add: (o: Record<string, unknown>) => { sceneObjects.push(o); log.push(['scene.add', o?.id]); }, remove: (o: { id?: number }) => log.push(['scene.remove', o?.id]) };
    const pool = new C.ParticleEmitterContainer(scene, 6000);
    const logAnim = { addLogEntryFire: (orders: Array<{ id: number }>, time: number) => log.push(['logEntry', orders.map((o) => o.id), Number(time.toFixed(6))]) };
    const movementAnimations = {
        1: { getPositionAndFacingAtTime: (t: number) => ({ position: { x: -300 + t / 100, y: 0 } }) },
        10: { getPositionAndFacingAtTime: (t: number) => ({ position: { x: t / 50, y: -t / 80 } }) }
    };
    C.weaponManager = {
        getAllFireOrdersForDisplayingAgainst: (ship: { id: number }, damageIndex: unknown) => { log.push(['getAll', ship.id, toPlain(damageIndex)]); return ship.id === 10 ? entries : []; },
        getAllPreFireOrdersForDisplayingAgainst: (ship: { id: number }) => { log.push(['getAllPre', ship.id]); return entries.slice(0, 3); }
    };

    const out: Record<string, unknown> = {};
    const target = { id: 10 };
    const main = new C.AllWeaponFireAgainstShipAnimation(target, container, pool, C.gamedata, 500, scene, movementAnimations, logAnim, false, { damageIndex: { idx: 1 } });
    const filtered = new C.AllWeaponFireAgainstShipAnimation(target, container, pool, C.gamedata, 9000, scene, movementAnimations, logAnim, false, { skipCamera: true, fireOrderFilter: (e: { id: number }) => e.id % 2 === 1 });
    const prefire = new C.AllWeaponFireAgainstShipAnimation({ id: 11 }, container, pool, C.gamedata, 0, scene, movementAnimations, logAnim, true, { shiftedTo: { 11: { position: new C.hexagon.Offset(3, 3) } } });
    const empty = new C.AllWeaponFireAgainstShipAnimation({ id: 99 }, container, pool, C.gamedata, 0, scene, movementAnimations, logAnim);
    const all = [main, filtered, prefire, empty];

    out.summary = all.map((a) => ({
        duration: Number(a.getDuration().toFixed(6)),
        groups: a.incomingFire.map((g: Array<{ id: number }>) => g.map((e) => e.id)),
        // constructor.name is inherited ("Animation") on the legacy subclasses, so identify by instanceof.
        kinds: a.animations.map((x: { constructor: { name: string } }) => x.constructor.name),
        // Each animation's own fields (damage, hit, size, timing...), pools and scenes left out.
        state: a.animations.map((x: Record<string, unknown>) => toPlain(Object.fromEntries(Object.entries(x).filter(([k, v]) => typeof v !== 'object' || v === null || ['origin', 'target', 'position', 'speedVector', 'weaponOrigin'].includes(k))))),
        types: a.animations.map((x: object) => ['SystemDestroyedEffect', 'CameraPositionAnimation', 'TorpedoEffect', 'BoltEffect', 'MissileEffect'].find((n) => x instanceof C[n]) ?? 'wrapper'),
        keys: Object.keys(a)
    }));
    for (let t = 0; t <= 12000; t += 100) {
        clock.frame = t;
        all.forEach((a) => a.render(t, t, t - 16, 16, 1.2, t === 3000, t === 3100));
    }
    await vi.runAllTimersAsync();
    out.losses = all.map((a) => toPlain(a.getSectionLosses()));
    // Where everything in the scene ended up (laser beams and caps carry their aim point here).
    out.sceneObjects = sceneObjects.map((o) => toPlain({ id: o.id, kind: o.kind, position: o.position, scale: o.scale, rotation: o.rotation }));
    out.critAnimations = toPlain(C.combatLog.critAnimations);
    out.weapons = entries.map((e) => ({ scale: e.weapon.animationExplosionScale, noProjectile: (e.weapon as { noProjectile?: unknown }).noProjectile }));
    all.forEach((a) => a.cleanUp());
    out.pool = pool.emitters.map((e: { emitter: { free: number[]; particleGeometry: { attributes: unknown } } }) => ({ free: e.emitter.free.length, buffers: toPlain(e.emitter.particleGeometry.attributes) }));
    out.calls = toPlain(log);
    return out;
}

function stubs(log: unknown[]) {
    return {
        gamedata: { playAudio: true, turn: 3 },
        webglScene: { camera: { position: { x: 0, y: 0 } }, moveCameraTo: (p: { x: number; y: number }) => log.push(['camera', Number(p.x.toFixed(6)), Number(p.y.toFixed(6))]) },
        combatLog: { critAnimations: { 10: [13] }, logKindKey: (fo: { damageclass: string }) => (fo.damageclass === 'Standard' ? '' : '|' + fo.damageclass) },
        shipManager: {
            isHiddenUnit: (ship: { id: number }) => ship.id === 3,
            systems: { getDisplayName: (s: { name?: string; id: number }) => s.name ?? `#${s.id}` },
            criticals: {
                sufferedCritThisTurn: (s: { id: number }) => s.id % 3 !== 0 || s.id === 15,
                hasCriticalOnTurn: (s: { id: number }, name: string) => name === 'DisengagedFighter' && s.id === 22
            }
        },
        Structure,
        ShipIcon: FakeShipIcon,
        applyReplayPlaybackRate: (a: { src: string }) => log.push(['playbackRate', a.src]),
        Audio: createAudioClass(log)
    };
}

let realRandom: () => number;

// TS-only: bolts slowed and shrunk (projectile.ts boltScale); compared as the legacy bolt, at 1
const tunedBolts = { ...boltScale };
afterAll(() => { Object.assign(boltScale, tunedBolts); });

beforeAll(() => {
    boltScale.speed = 1;
    boltScale.size = 1;
    loadJQuery();
    loadSeedRandom();
    realRandom = Math.random;
});

afterEach(() => {
    Math.random = realRandom;
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
});

function threeWithRealCurves() {
    const fake = createFakeRenderer();
    Object.assign(fake.THREE, { CubicBezierCurve, QuadraticBezierCurve, Vector2, Vector3 });
    return fake;
}

describe('AllWeaponFireAgainstShipAnimation', () => {
    it('groups, orders, seeds and draws every shot exactly as the legacy animation does', async () => {
        vi.useFakeTimers();
        Object.defineProperty(document, 'hidden', { value: false, configurable: true });
        document.body.innerHTML = SHADERS;

        const legacyLog: unknown[] = [];
        installCanvasRecorder(legacyLog);
        const legacyFake = threeWithRealCurves();
        const legacy = createLegacyWorld(['client/lib/seedRandom.js', ...FILES], {
            THREE: legacyFake.THREE, document, $: window.$, Config: { HEX_SIZE: 50 }, ...stubs(legacyLog),
            setInterval: (fn: () => void, ms: number) => setInterval(fn, ms), clearInterval: (id: number) => clearInterval(id),
            console: { warn: (...a: unknown[]) => legacyLog.push(['warn', String(a[0])]), log: () => undefined }
        });
        const savedGamedata = window.gamedata;
        window.gamedata = legacy.gamedata; // effects read window.gamedata; in the sandbox window IS the global
        const legacyResult = await scenario(legacy, (s) => runInWorld(legacy, `Math.seedrandom(${JSON.stringify(s)})`), legacyLog);
        legacyResult.three = toPlain(legacyFake.log);
        vi.restoreAllMocks();

        const tsLog: unknown[] = [];
        document.body.innerHTML = SHADERS;
        installCanvasRecorder(tsLog);
        const tsFake = threeWithRealCurves();
        window.THREE = tsFake.THREE as unknown as typeof window.THREE;
        window.Config = { HEX_SIZE: 50 };
        const s = stubs(tsLog);
        vi.stubGlobal('Audio', s.Audio);
        const { Audio: _audio, ...windowStubs } = s;
        Object.assign(window, windowStubs);
        vi.spyOn(console, 'warn').mockImplementation((...a: unknown[]) => { tsLog.push(['warn', String(a[0])]); });
        loadPortedFiles(FILES, window);
        const tsResult = await scenario(window as unknown as LegacyWorld, (x) => (Math as unknown as { seedrandom(s: string): void }).seedrandom(x), tsLog);
        tsResult.three = toPlain(tsFake.log);
        window.gamedata = savedGamedata;

        // Guards: the scenario really hit every animation path.
        const types = (legacyResult.summary as Array<{ types: string[] }>)[0]!.types;
        // 'wrapper' = the plain objects wrapping a laser, a proximity mine or a gravitic pull/shear.
        for (const type of ['TorpedoEffect', 'BoltEffect', 'MissileEffect', 'wrapper', 'CameraPositionAnimation', 'SystemDestroyedEffect']) expect(types, type).toContain(type);
        const calls = new Set((legacyLog as unknown[][]).map((e) => e[0]));
        for (const kind of ['logEntry', 'camera', 'Audio.play', 'getAll', 'getAllPre', 'scene.add']) expect(calls, kind).toContain(kind);
        expect((legacyResult.losses as unknown[][])[0]!.length).toBeGreaterThan(0);

        // TS-only uniform (effect particles scaled by the pixel ratio): see support/particlePixelRatio.ts.

        dropParticlePixelRatio(tsResult);

        // Parts the TS changed on purpose (the camera pan's player override df4569c8f, a destroyed fighter's fade 50d52b5d2, the replay's fire timing): recorded TS answers (support/recorded.ts); the rest still as legacy.
        const RECORDED = ['summary', 'losses', 'sceneObjects', 'pool', 'calls', 'three'];
        for (const key of Object.keys(legacyResult)) {
            if (RECORDED.includes(key)) { await expectRecorded(tsResult[key], `allweaponfire.${key}`); continue; }
            expect(tsResult[key], `scenario part "${key}"`).toEqual(legacyResult[key]);
        }

        // TS-only, the simultaneous replay (opts.simultaneous): the same fire, every shooter's weapons at about
        // the same time - each fire within SIMULTANEOUS_FIRE_SPREAD of the start (its shots 50 ms apart, as ever),
        // not one group after another.
        const W = window as unknown as LegacyWorld;
        const { entries, icons } = buildFire(W);
        const container = { getByShip: (ship: { id: number }) => icons[ship.id] ?? icons[10] };
        const scene = { add: () => { }, remove: () => { } };
        const logTimes: number[][] = [[], []];
        const movementAnimations = { 1: { getPositionAndFacingAtTime: () => ({ position: { x: -300, y: 0 } }) }, 10: { getPositionAndFacingAtTime: () => ({ position: { x: 0, y: 0 } }) } };
        W.weaponManager = { getAllFireOrdersForDisplayingAgainst: () => entries, getAllPreFireOrdersForDisplayingAgainst: () => [] };
        const build = (simultaneous: boolean, i: number) => {
            (Math as unknown as { seedrandom(s: string): void }).seedrandom('fv-simultaneous');
            const logAnim = { addLogEntryFire: (_o: unknown, time: number) => logTimes[i]!.push(time) };
            return new W.AllWeaponFireAgainstShipAnimation({ id: 10 }, container, new W.ParticleEmitterContainer(scene, 6000), W.gamedata, 500, scene, movementAnimations, logAnim, false, { skipCamera: true, simultaneous });
        };
        const inTurn = build(false, 0);
        const together = build(true, 1);
        const shotTimes = (a: { animations: Array<{ time?: unknown }> }) => a.animations.filter((x) => ['TorpedoEffect', 'BoltEffect', 'MissileEffect'].some((n) => x instanceof W[n])).map((x) => x.time as number);
        const times = shotTimes(together);
        const mostShots = Math.max(...entries.map((e) => e.shots as number));
        expect(times.length).toBeGreaterThan(3);
        expect(Math.min(...times)).toBeGreaterThanOrEqual(500);
        expect(Math.max(...times)).toBeLessThan(500 + SIMULTANEOUS_FIRE_SPREAD + 50 * mostShots);
        expect(Math.max(...shotTimes(inTurn))).toBeGreaterThan(500 + SIMULTANEOUS_FIRE_SPREAD + 50 * mostShots); // one group after another
        expect(new Set(logTimes[1]).size).toBe(1); // every group's log entry at the start
        expect(new Set(logTimes[0]).size).toBeGreaterThan(1);
        expect(together.getDuration()).toBeLessThan(inTurn.getDuration());
        // ... until its last shot is over
        const shots = (a: { animations: Array<{ time?: unknown; getDuration?: () => number }> }) => a.animations.filter((x) => ['TorpedoEffect', 'BoltEffect', 'MissileEffect'].some((n) => x instanceof W[n]));
        expect(together.getDuration()).toBeGreaterThanOrEqual(Math.max(...shots(together).map((x) => (x.time as number) + x.getDuration!())) - 500);
        // the fires of one shooter's weapon too: each within the spread of the start, not 300-400 ms after the one before
        expect(Math.max(...together.incomingFire.map((g: unknown[]) => g.length))).toBeGreaterThan(1);
        // a fire's shots are built one after another, 50 ms apart: each run's first shot is when that fire starts
        const starts = times.filter((t, i) => i === 0 || Math.abs(t - times[i - 1]! - 50) > 1e-6);
        expect(starts.length).toBeGreaterThan(3);
        for (const start of starts) expect(start - 500).toBeLessThan(SIMULTANEOUS_FIRE_SPREAD);
    });
});
