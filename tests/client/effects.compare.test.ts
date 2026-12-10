/**
 * Legacy vs TS: the ten weapon/ship effects in renderer/animationStrategy/animation/effects/.
 * Both worlds load the same ported-file order (TS publishes straight onto window, as the page
 * does), share the real seedrandom so every random roll matches, and record THREE objects, canvas
 * calls, particle buffers (digests), sounds and timers.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import ported from '../../source/public/client-ts/ported.json';
import { DROPPED_FILES, loadPortedFiles } from '../../source/public/client-ts/publish';
import { dropParticlePixelRatio } from './support/particlePixelRatio';
import { boltScale } from '../../source/public/client-ts/renderer/animationStrategy/animation/effects/projectile';
import { createFakeRenderer } from './support/fakeThree';
import { createLegacyWorld, loadJQuery, loadSeedRandom, runInWorld, type LegacyWorld } from './support/legacyWorld';
import { toPlain } from './support/plain';
import { installCanvasRecorder } from './support/recordingContext';

const NEEDED = /mathlib|hexagon\/|HexagonMath|AbstractCanvas|coordinateConverter|sprite\/(LineSprite|TextSprite)|animationStrategy\/animation\//;
const FILES = Object.keys(ported.game).filter((file) => NEEDED.test(file) && !DROPPED_FILES.includes(file));
const SHADERS = ['effectVertexShader', 'effectFragmentShader', 'starVertexShader', 'starFragmentShader']
    .map((id) => `<script type="x-shader" id="${id}">/* ${id} */</script>`).join('');

/** Stands in for ShipIcon (still legacy): only `instanceof` and getPosition() are used. */
class FakeShipIcon {
    constructor(public x: number, public y: number) {}
    getPosition() { return { x: this.x, y: this.y }; }
}

/** The timeline frame being rendered, so each recorded sound says WHEN it played. */
const clock = { frame: -1 };

function createAudioClass(log: unknown[]) {
    return class FakeAudio {
        src: string; volume = 1; currentTime = 0; preload = '';
        constructor(src: string) { this.src = src; log.push(['Audio', src]); }
        cloneNode() { log.push(['Audio.clone', this.src]); const copy = new FakeAudio(this.src); copy.volume = this.volume; return copy; }
        play() { log.push(['Audio.play', this.src, this.volume, this.currentTime, 'at frame', clock.frame]); return Promise.resolve(); }
        pause() { log.push(['Audio.pause', this.src, this.volume]); }
    };
}

/** An effect's own state, with its particle pool summarised (pools reference the effect back). */
function effectState(effect: Record<string, unknown>) {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(effect)) {
        const value = effect[key];
        if (key === 'emitterContainer' || key === 'particleEmitter') {
            const container = value as { emitters?: Array<{ emitter: Record<string, unknown>; reservations: Array<{ indexes: number[] }> }> };
            out[key] = (container.emitters ?? []).map((e) => ({
                free: (e.emitter.free as number[]).length,
                buffers: toPlain((e.emitter.particleGeometry as { attributes: unknown }).attributes),
                reservations: e.reservations.map((r) => r.indexes)
            }));
        } else if (key === 'scene' || key === 'shooter') {
            out[key] = typeof value;
        } else {
            out[key] = toPlain(value);
        }
    }
    return out;
}

/** The scenario, run identically in each world. */
async function scenario(C: LegacyWorld, seed: (s: string) => void, log: unknown[]) {
    seed('fv-effects');
    C.coordinateConverter.init(1600, 900); // the game always does; hex lookups need the hex size
    const out: Record<string, unknown> = {};
    const scene = { add: (o: { id?: number }) => log.push(['scene.add', o?.id]), remove: (o: { id?: number }) => log.push(['scene.remove', o?.id]) };
    const destroyed = { add: (...a: unknown[]) => log.push(['systemDestroyed.add', toPlain(a)]) };
    const pool = new C.ParticleEmitterContainer(scene, 2000);

    const explosions = [
        new C.Explosion(pool, { type: 'gas', size: 30, position: { x: 10, y: 20 }, time: 100 }),
        new C.Explosion(pool, { type: 'glow', size: 12, time: 5, duration: 300, color: { r: 0.5, g: 0.5, b: 1 } }),
        new C.Explosion(pool, { type: 'emp', size: 40, movement: { x: 1, y: -1 }, speed: 2 }),
        new C.Explosion(pool, { type: 'pillar', size: 25, seed: 0.75 }),
        new C.Explosion(pool, { type: 'mystery' }),
        new C.Explosion(pool)
    ];

    const projectileArgs = (extra: Record<string, unknown>) => ({ origin: { x: 0, y: 0 }, target: { x: 300, y: 120 }, time: 50, size: 60, color: { r: 0.9, g: 0.2, b: 0.1 }, ...extra });
    const projectiles = [
        new C.BoltEffect(pool, projectileArgs({ hit: true, damage: 3, hasParticle: true, systemDestroyedEffect: destroyed, damagedNames: ['Engine'], critNames: ['Sensors'] })),
        new C.BoltEffect(pool, projectileArgs({ hit: false })),
        new C.MissileEffect(pool, projectileArgs({ hit: true, damage: 1, soundVolume: 0.3 })),
        new C.MissileEffect(pool, projectileArgs({ hit: false, hasParticle: true })),
        new C.TorpedoEffect(pool, projectileArgs({ hit: true, damage: 2, systemDestroyedEffect: destroyed })),
        new C.TorpedoEffect(pool, projectileArgs({ hit: false })),
        new C.BlinkEffect(pool, projectileArgs({ hit: true, damage: 0 })),
        new C.BlinkEffect(pool, projectileArgs({ hit: false }))
    ];

    const shipExplosion = new C.ShipExplosion(pool, { position: { x: -40, y: 70 }, time: 10 });
    const jumpQuiet = new C.ShipJumpPoint(pool, { position: { x: 5, y: 5 }, time: 0 });
    const jumpLoud = new C.ShipJumpPoint(pool, { position: { x: 9, y: 9 }, time: 100, playSound: 1, soundVolume: 0.2 });
    const sparks = new C.ImpactSparksEffect(scene, { position: { x: 1, y: 2 }, time: 30, color: { r: 2, g: 0.5, b: 0.25 } });

    // Lasers: hitting a ship icon, missing a point, and one launched from a special hex.
    const shooter = new FakeShipIcon(0, 0);
    const lasers = [
        new C.LaserEffect({ hasSpecialLaunchHexCalculation: false }, { x: 1, y: 1 }, shooter, new FakeShipIcon(200, 50), scene, { hit: true, damage: 2, time: 100, duration: 1000, color: { r: 1, g: 0, b: 0 }, systemDestroyedEffect: destroyed, damagedNames: ['Laser'] }),
        new C.LaserEffect({ hasSpecialLaunchHexCalculation: true }, { x: 3, y: 4 }, shooter, { x: 100, y: 0 }, scene, { hit: false, size: 30, soundVolume: 0.05 }),
        new C.LaserEffect({}, { x: 0, y: 0 }, shooter, new FakeShipIcon(-50, -50), scene, { hit: false })
    ];

    // System-destroyed texts: nudging apart in one hex, sections, crits, empty names.
    const sde = new C.SystemDestroyedEffect(scene);
    sde.add({ x: 10, y: 10 }, [{ name: 'Engine' }, { name: 'Primary Structure', structure: true }], 500);
    sde.add({ x: 12, y: 11 }, { name: 'Port Section', section: { shipId: 7, location: 3 } }, 520);
    sde.add({ x: 400, y: 400 }, [null, { name: 'Sensors' }], 500, 'crit');
    sde.add({ x: 10, y: 10 }, null, 900);

    // Timeline: sounds, laser pulses and fades, floating texts.
    window.gamedata.playAudio = true;
    // Every 10 ms through the action (sound and fade thresholds sit between samples otherwise),
    // with a step backwards and a paused frame, then a few late frames.
    const timeline: Array<readonly [number, boolean, boolean]> = [];
    for (let t = 0; t <= 1200; t += 10) timeline.push([t, t === 120, t === 140]);
    for (const t of [1500, 2400, 3300, 5000]) timeline.push([t, false, false]);
    for (const [total, back, paused] of timeline) {
        clock.frame = total;
        for (const effect of [...projectiles, jumpQuiet, jumpLoud, sparks]) effect.render(total, total, total - 16, 16, 1.5, back, paused);
        for (const laser of lasers) laser.render(total, total, total - 16, 16, 2);
        sde.render(total, total, total - 16, 16, 1.25);
    }
    window.gamedata.playAudio = false;
    projectiles[2].render(6000, 6000, 0, 16, 1, false, false);
    await vi.runAllTimersAsync(); // the laser sound fade-outs (setInterval)

    out.durations = [...projectiles, shipExplosion, jumpQuiet, sde, ...lasers].map((e) => e.getDuration());
    out.sectionLosses = toPlain(sde.getSectionLosses());
    out.explosions = explosions.map(effectState);
    out.projectiles = projectiles.map(effectState);
    out.others = [shipExplosion, jumpQuiet, jumpLoud, sparks].map(effectState);
    out.lasers = lasers.map(effectState);
    out.sde = effectState(sde);
    lasers.forEach((l) => l.cleanUp());
    sde.cleanUp();
    sparks.cleanUp();
    out.afterCleanUp = { sdeTexts: toPlain(sde.destroyedTexts), sdeAddAfterCleanUp: (() => { try { sde.add({ x: 1, y: 1 }, { name: 'X' }, 1); return 'ok'; } catch (e) { return (e as Error).constructor.name; } })() };
    out.pool = effectState({ emitterContainer: pool });
    out.statics = ['BoltEffect', 'MissileEffect', 'TorpedoEffect', 'BlinkEffect', 'LaserEffect', 'ShipJumpPoint'].map((n) => Object.keys(C[n]).sort());
    out.log = toPlain(log);
    return out;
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

describe('effects', () => {
    it('produce the same particles, meshes, sounds, texts and timers as the legacy effects', async () => {
        vi.useFakeTimers();
        Object.defineProperty(document, 'hidden', { value: false, configurable: true });
        const legacyLog: unknown[] = [];
        document.body.innerHTML = SHADERS;
        installCanvasRecorder(legacyLog);
        const legacyFake = createFakeRenderer();
        const legacy = createLegacyWorld(['client/lib/seedRandom.js', ...FILES], {
            THREE: legacyFake.THREE, document, $: window.$, Config: { HEX_SIZE: 50 },
            ShipIcon: FakeShipIcon, gamedata: { playAudio: true }, Audio: createAudioClass(legacyLog),
            applyReplayPlaybackRate: (a: { src: string }) => legacyLog.push(['playbackRate', a.src]),
            setInterval: (fn: () => void, ms: number) => setInterval(fn, ms), clearInterval: (id: number) => clearInterval(id),
            console: { warn: (...a: unknown[]) => legacyLog.push(['warn', String(a[0])]), log: () => undefined }
        });
        // The sandbox's window IS its global object, so `window.gamedata` inside the scenario must be it.
        const savedGamedata = window.gamedata;
        window.gamedata = legacy.gamedata;
        const legacyResult = await scenario(legacy, (s) => runInWorld(legacy, `Math.seedrandom(${JSON.stringify(s)})`), legacyLog);
        legacyResult.three = toPlain(legacyFake.log);
        vi.restoreAllMocks();

        const tsLog: unknown[] = [];
        document.body.innerHTML = SHADERS;
        installCanvasRecorder(tsLog);
        const tsFake = createFakeRenderer();
        window.THREE = tsFake.THREE as unknown as typeof window.THREE;
        window.Config = { HEX_SIZE: 50 };
        window.ShipIcon = FakeShipIcon as unknown as Window['ShipIcon']; // only instanceof matters here
        window.gamedata = { playAudio: true } as unknown as Window['gamedata'];
        window.applyReplayPlaybackRate = ((a: { src: string }) => { tsLog.push(['playbackRate', a.src]); }) as unknown as Window['applyReplayPlaybackRate'];
        vi.stubGlobal('Audio', createAudioClass(tsLog));
        vi.spyOn(console, 'warn').mockImplementation((...a: unknown[]) => { tsLog.push(['warn', String(a[0])]); });
        window.jQuery = window.jQuery ?? (() => undefined);
        loadPortedFiles(FILES, window); // publish onto window, as the page does
        const tsResult = await scenario(window as unknown as LegacyWorld, (s) => (Math as unknown as { seedrandom(s: string): void }).seedrandom(s), tsLog);
        tsResult.three = toPlain(tsFake.log);
        window.gamedata = savedGamedata;

        // Guards: the scenario really ran sounds, the laser fade-out timer and particle work.
        const kinds = new Set((legacyLog as unknown[][]).map((e) => e[0]));
        for (const kind of ['Audio.play', 'Audio.pause', 'playbackRate', 'systemDestroyed.add', 'scene.add', 'scene.remove']) expect(kinds, kind).toContain(kind);
        expect((legacyResult.three as unknown[]).length).toBeGreaterThan(500);

        // TS-only uniform (effect particles scaled by the pixel ratio): see support/particlePixelRatio.ts.

        dropParticlePixelRatio(tsResult);
        // TS-only field (a destroyed fighter's fade after the killing shot, 50d52b5d2): SystemDestroyedEffect.craftLosses
        const sde = tsResult.sde as Record<string, unknown>;
        expect(sde.craftLosses).toEqual([]);
        delete sde.craftLosses;

        for (const key of Object.keys(legacyResult)) {
            expect(tsResult[key], `scenario part "${key}"`).toEqual(legacyResult[key]);
        }
    });
});
