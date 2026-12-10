/**
 * client-ts/lib/seedRandom.ts against the vendored seedrandom 2.2 it was ported from (the frozen
 * tests/client/legacy/client/lib/seedRandom.js): same seed strings, same Math.random streams.
 */
import { describe, expect, it } from 'vitest';
import { installSeedRandom, type SeedableMath } from '../../source/public/client-ts/lib/seedRandom';
import { createLegacyWorld, runInWorld } from './support/legacyWorld';

const SEEDS: unknown[] = [0, 1, 42, -7, 3.25, 123456789, 'yay.', '', 'fire-17', [1, 'a', [2, [3, [4]]]], { a: 1, b: 'x', c: { d: [5] } }, null, undefined, true, NaN, 'long seed '.repeat(70), { a: { b: { c: { d: 1 } } } }];

function draws(math: SeedableMath, seed: unknown): { seed: string; values: number[] } {
    const used = math.seedrandom(seed);
    return { seed: used, values: Array.from({ length: 40 }, () => math.random()) };
}

describe('seedRandom', () => {
    it('gives the legacy seed string and stream for each seed, also re-seeded in turn', () => {
        const legacyMath = runInWorld(createLegacyWorld(['client/lib/seedRandom.js']), 'Math') as SeedableMath;
        const tsMath = Object.create(Math) as SeedableMath;
        installSeedRandom(tsMath);
        for (const seed of SEEDS) expect(draws(tsMath, seed), String(seed)).toEqual(draws(legacyMath, seed));
    });

    it('seeds from entropy without a seed', () => {
        const tsMath = Object.create(Math) as SeedableMath;
        installSeedRandom(tsMath);
        expect(typeof tsMath.seedrandom()).toBe('string');
        const x = tsMath.random();
        expect(x >= 0 && x < 1).toBe(true);
        expect(typeof tsMath.seedrandom(5, true)).toBe('string');
    });
});
