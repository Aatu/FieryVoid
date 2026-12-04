/**
 * ts-client-fixes dup effects: the four projectile effects (Bolt, Missile, Torpedo, Blink) now share their flight set-up,
 * hit explosions, particles and sound playing (effects/projectile.ts). effects.compare.test.ts covers the working paths;
 * this pins the one it can't reach: a sound that fails to play warns with the effect's own message, and stays unplayed
 * (so the next frame tries again). TS vs raw legacy.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import ported from '../../source/public/client-ts/ported.json';
import { DROPPED_FILES, loadPortedFiles } from '../../source/public/client-ts/publish';
import { createLegacyWorld, loadSeedRandom } from './support/legacyWorld';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const w = window as Any;
const EFFECTS = ['BoltEffect', 'MissileEffect', 'TorpedoEffect', 'BlinkEffect'];
const KEYS = ['THREE', 'Animation', 'ParticleAnimation', 'Explosion', 'BaseParticle', 'gamedata', 'applyReplayPlaybackRate', 'mathlib', 'hexagon', ...EFFECTS];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; } vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const NEEDED = /mathlib|hexagon\/|HexagonMath|animation\/(Animation|ParticleAnimation|effects\/(Bolt|Missile|Torpedo|Blink)Effect)\.js$/;
const FILES = Object.keys(ported.game).filter((file) => NEEDED.test(file) && !DROPPED_FILES.includes(file));

function globals() {
    return {
        THREE: { Color: class { constructor(public r = 0, public g = 0, public b = 0) { } } },
        Explosion: class { },
        BaseParticle: { prototype: { texture: { bolt: 'bolt', glow: 'glow', gas: 'gas' } } },
        gamedata: { playAudio: true },
        applyReplayPlaybackRate: () => undefined,
        Audio: class { cloneNode() { return this; } play() { return Promise.resolve(); } }
    };
}

/** Every chained particle setter answers the particle; the pool renders nothing. */
function pool() {
    const particle: Any = new Proxy({}, { get: () => () => particle });
    return { getParticle: () => particle, render: () => undefined };
}

/** Builds each effect, loses its cached sounds, renders two frames past impact; returns the warnings and flags. */
function scenario(W: Any, warns: unknown[][]) {
    return EFFECTS.map((name) => {
        const effect = new W[name](pool(), { origin: { x: 0, y: 0 }, target: { x: 30, y: 40 }, hit: true, time: 0, color: { r: 1, g: 1, b: 1 } });
        for (const key of Object.keys(W[name])) W[name][key] = undefined;
        effect.render(5000, 5000, 4984, 16, 1, false, false);
        effect.render(5016, 5016, 5000, 16, 1, false, false);
        return { name, launch: effect.playedLaunchSound, impact: effect.playedImpactSound, warns: warns.splice(0) };
    });
}

beforeAll(() => { loadSeedRandom(); });

describe('projectile effects whose sound fails', () => {
    it('warn with their own message and keep the sound unplayed, as the legacy effects', () => {
        const legacyWarns: unknown[][] = [];
        const legacy = createLegacyWorld(['client/lib/seedRandom.js', ...FILES], {
            ...globals(), console: { warn: (...a: unknown[]) => legacyWarns.push([a[0], (a[1] as Error).constructor.name]), log: () => undefined }
        }, true);
        const legacyResult = scenario(legacy, legacyWarns);

        const tsWarns: unknown[][] = [];
        const g = globals();
        vi.stubGlobal('Audio', g.Audio);
        Object.assign(w, { THREE: g.THREE, Explosion: g.Explosion, BaseParticle: g.BaseParticle, gamedata: g.gamedata, applyReplayPlaybackRate: g.applyReplayPlaybackRate });
        vi.spyOn(console, 'warn').mockImplementation((...a: unknown[]) => { tsWarns.push([a[0], (a[1] as Error).constructor.name]); });
        loadPortedFiles(FILES, window);
        const tsResult = scenario(w, tsWarns);

        expect(legacyResult.flatMap((r) => r.warns).length).toBe(14); // guard: every sound path failed, on both frames
        expect(tsResult).toEqual(legacyResult);
    });
});
