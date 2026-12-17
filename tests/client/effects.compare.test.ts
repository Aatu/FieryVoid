/**
 * The ten weapon/ship effects in renderer/animationStrategy/animation/effects/, against recordings
 * (data/recorded/effects.*.json): the ported files published onto window (as the page does), the real
 * seedrandom, and a record of THREE objects, canvas calls, particle buffers (digests), sounds and timers.
 * Recorded from the TS as it is (tuned bolts, boltScale; missiles 50% slower, 3b13c27d6 MISSILE_SPEED_SCALE),
 * and verified against legacy in the same run with those two features set back to the legacy speed and size
 * (and the TS-only particle pixelRatio and SystemDestroyedEffect.craftLosses dropped): the rest matched.
 */
import { createHash } from 'node:crypto';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import ported from '../../source/public/client-ts/ported.json';
import { DROPPED_FILES, loadPortedFiles } from '../../source/public/client-ts/publish';
import { createFakeRenderer } from './support/fakeThree';
import { loadJQuery, loadSeedRandom, type PageGlobals } from './support/pageGlobals';
import { toPlain } from './support/plain';
import { expectRecorded, expectRecordedForAll, stableNumbers } from './support/recorded';
import { installCanvasRecorder } from './support/recordingContext';

const NEEDED = /mathlib|hexagon\/|HexagonMath|AbstractCanvas|coordinateConverter|sprite\/(LineSprite|TextSprite)|animationStrategy\/animation\//;
const FILES = Object.keys(ported.game).filter((file) => NEEDED.test(file) && !DROPPED_FILES.includes(file));
const LOG_SHOWN = 200;
const THREE_SHOWN = 300;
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
async function scenario(C: PageGlobals, seed: (s: string) => void, log: unknown[]) {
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


beforeAll(() => {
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

/** For the recording: the shared particle pool once, its buffers and reservations as size and SHA-256 (an effect
 *  holding that same pool says so), so the scenario's parts stay readable in a small file. */
function forRecording(parts: Record<string, unknown>): Record<string, unknown> {
    const digest = (v: unknown) => { const json = JSON.stringify(v, stableNumbers); return { length: json.length, sha256: createHash('sha256').update(json).digest('hex') }; };
    const pool = JSON.stringify((parts.pool as Record<string, unknown>).emitterContainer);
    const effect = (e: Record<string, unknown>) => (JSON.stringify(e.emitterContainer) === pool ? { ...e, emitterContainer: '~the pool' } : e);
    const out: Record<string, unknown> = { ...parts };
    for (const key of ['explosions', 'projectiles', 'others']) out[key] = (parts[key] as Array<Record<string, unknown>>).map(effect);
    out.pool = { emitterContainer: (JSON.parse(pool) as Array<Record<string, unknown>>).map((e) => ({ ...e, buffers: digest(e.buffers), reservations: digest(e.reservations) })) };
    return out;
}

/** The scenario in the TS world (the ported files published onto window, as the page does). */
async function runTs() {
    const tsLog: unknown[] = [];
    document.body.innerHTML = SHADERS;
    installCanvasRecorder(tsLog);
    const tsFake = createFakeRenderer();
    const savedGamedata = window.gamedata;
    window.THREE = tsFake.THREE as unknown as typeof window.THREE;
    window.Config = { HEX_SIZE: 50 };
    window.ShipIcon = FakeShipIcon as unknown as Window['ShipIcon']; // only instanceof matters here
    window.gamedata = { playAudio: true } as unknown as Window['gamedata'];
    window.applyReplayPlaybackRate = ((a: { src: string }) => { tsLog.push(['playbackRate', a.src]); }) as unknown as Window['applyReplayPlaybackRate'];
    vi.stubGlobal('Audio', createAudioClass(tsLog));
    vi.spyOn(console, 'warn').mockImplementation((...a: unknown[]) => { tsLog.push(['warn', String(a[0])]); });
    window.jQuery = window.jQuery ?? (() => undefined);
    loadPortedFiles(FILES, window); // publish onto window, as the page does
    const tsResult = await scenario(window as unknown as PageGlobals, (s) => (Math as unknown as { seedrandom(s: string): void }).seedrandom(s), tsLog);
    tsResult.three = toPlain(tsFake.log);
    window.gamedata = savedGamedata;
    vi.restoreAllMocks();
    return { tsResult, tsLog };
}

describe('effects', () => {
    it('produce the particles, meshes, sounds, texts and timers as recorded', async () => {
        vi.useFakeTimers();
        Object.defineProperty(document, 'hidden', { value: false, configurable: true });
        const { tsResult, tsLog } = await runTs();

        // Guards: the scenario really ran sounds, the laser fade-out timer and particle work.
        const kinds = new Set((tsLog as unknown[][]).map((e) => e[0]));
        for (const kind of ['Audio.play', 'Audio.pause', 'playbackRate', 'systemDestroyed.add', 'scene.add', 'scene.remove']) expect(kinds, kind).toContain(kind);
        expect((tsResult.three as unknown[]).length).toBeGreaterThan(500);

        const { log, three, ...parts } = tsResult;
        await expectRecorded(forRecording(parts), 'effects.parts');
        await expectRecordedForAll('effects.log', log as unknown[], (e) => e, LOG_SHOWN);
        await expectRecordedForAll('effects.three', three as unknown[], (e) => e, THREE_SHOWN);

    });
});
