/**
 * Seeded input generators for comparison tests. Same seed, same inputs, every run, so a failure
 * always reproduces. Each generator mixes hand-picked edge cases with random values.
 */
export function createRandom(seed: number) {
    // mulberry32
    let state = seed >>> 0;
    const next = (): number => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const int = (min: number, max: number): number => min + Math.floor(next() * (max - min + 1));
    const float = (min: number, max: number): number => min + next() * (max - min);
    const pick = <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)] as T;
    const chance = (p: number): boolean => next() < p;

    const EDGE_ANGLES = [0, 0.5, 1, 30, 59.5, 60, 90, 120, 179.5, 180, 180.5, 240, 300, 330, 359, 359.5, 360, 360.5, 361, 420, 720, -0.5, -1, -60, -180, -359, -360, -361, -720];

    return {
        next, int, float, pick, chance,
        /** A bearing in degrees: edge values, whole degrees, and fractions, inside and outside 0-360. */
        angle(): number {
            if (chance(0.3)) return pick(EDGE_ANGLES);
            if (chance(0.5)) return int(-720, 1080);
            return float(-720, 1080);
        },
        /** A hex facing step, -12..12 (callers add these to 0-5 facings). */
        facing(): number {
            return int(-12, 12);
        },
        /** An integer hex coordinate pair. */
        hex(range = 30): { q: number; r: number } {
            return { q: int(-range, range), r: int(-range, range) };
        },
        /** A game-space point, sometimes landing exactly on hex centres or corners. */
        point(range = 2500): { x: number; y: number } {
            if (chance(0.1)) return { x: 0, y: 0 };
            if (chance(0.2)) return { x: int(-range, range), y: int(-range, range) };
            return { x: float(-range, range), y: float(-range, range) };
        }
    };
}
