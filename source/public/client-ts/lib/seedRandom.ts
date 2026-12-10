/**
 * seedrandom.js version 2.2 (David Bau, 2013, http://davidbau.com/encode/seedrandom.js), ported from
 * the vendored client/lib/seedRandom.js when the legacy client was retired. Same algorithm, same output:
 * the replay effects re-seed the shared stream per shot, so every random number in an animation depends
 * on it (AllWeaponFireAgainstShipAnimation.ts, ParticleAnimation.ts).
 *
 * installSeedRandom(Math) defines Math.seedrandom(seed?, useEntropy?), which REPLACES Math.random with an
 * RC4-based generator seeded from `seed` (or from local entropy when no seed is given) and returns the
 * flattened seed string.
 */

const WIDTH = 256; // each RC4 output is 0 <= x < 256
const CHUNKS = 6; // at least six RC4 outputs for each double
const DIGITS = 52; // there are 52 significant digits in a double
const START_DENOM = Math.pow(WIDTH, CHUNKS);
const SIGNIFICANCE = Math.pow(2, DIGITS);
const OVERFLOW = SIGNIFICANCE * 2;
const MASK = WIDTH - 1;

export type SeedableMath = Math & { seedrandom(seed?: unknown, useEntropy?: boolean): string };

class ARC4 {
    i = 0;
    j = 0;
    S: number[] = [];

    constructor(key: number[]) {
        let keylen = key.length;
        const s = this.S;
        // The empty key [] is treated as [0].
        if (!keylen) key = [keylen++];
        // Set up S using the standard key scheduling algorithm.
        for (let i = 0; i < WIDTH; i++) s[i] = i;
        let j = 0;
        for (let i = 0; i < WIDTH; i++) {
            const t = s[i]!;
            j = MASK & (j + key[i % keylen]! + t);
            s[i] = s[j]!;
            s[j] = t;
        }
        // For robust unpredictability discard an initial batch of values (http://www.rsa.com/rsalabs/node.asp?id=2009).
        this.g(WIDTH);
    }

    /** The next `count` outputs as one number. */
    g(count: number): number {
        let r = 0;
        let i = this.i;
        let j = this.j;
        const s = this.S;
        while (count--) {
            const t = s[(i = MASK & (i + 1))]!;
            j = MASK & (j + t);
            s[i] = s[j]!;
            s[j] = t;
            r = r * WIDTH + s[MASK & (s[i]! + t)]!;
        }
        this.i = i;
        this.j = j;
        return r;
    }
}

type Nested = string | Nested[];

function flatten(obj: unknown, depth: number): Nested {
    const result: Nested[] = [];
    const typ = (typeof obj)[0];
    if (depth && typ == 'o') {
        for (const prop in obj as object) {
            try {
                result.push(flatten((obj as Record<string, unknown>)[prop], depth - 1));
            } catch {
                // as the original: a property that throws is left out
            }
        }
    }
    return result.length ? result : typ == 's' ? (obj as string) : obj + '\0';
}

function tostring(a: ArrayLike<number>): string {
    return String.fromCharCode.apply(0, Array.from(a));
}

function mixkey(seed: unknown, key: number[]): string {
    const stringseed = seed + '';
    let smear = 0;
    let j = 0;
    while (j < stringseed.length) {
        key[MASK & j] = MASK & ((smear ^= (key[MASK & j] ?? 0) * 19) + stringseed.charCodeAt(j++));
    }
    return tostring(key);
}

/** Define Math.seedrandom on `math` (the page's Math). `global` is only read for entropy when no seed is given. */
export function installSeedRandom(math: Math, global: typeof globalThis = globalThis): void {
    const pool: number[] = []; // entropy pool starts empty

    function autoseed(): unknown {
        try {
            const seed = new Uint8Array(WIDTH);
            global.crypto.getRandomValues(seed);
            return tostring(seed);
        } catch {
            return [+new Date(), global, global.navigator.plugins, global.screen, tostring(pool)];
        }
    }

    (math as SeedableMath).seedrandom = function (seed?: unknown, useEntropy?: boolean): string {
        const key: number[] = [];
        // Flatten the seed string or build one from local entropy if needed.
        const shortseed = mixkey(flatten(useEntropy ? [seed, tostring(pool)] : arguments.length > 0 ? seed : autoseed(), 3), key);
        // Use the seed to initialize an ARC4 generator.
        const arc4 = new ARC4(key);
        // Mix the randomness into accumulated entropy.
        mixkey(tostring(arc4.S), pool);
        // A random double in [0, 1) with randomness in every bit of the mantissa.
        math.random = function (): number {
            let n = arc4.g(CHUNKS); // numerator n < 2 ^ 48
            let d = START_DENOM; // denominator d = 2 ^ 48
            let x = 0; // no 'extra last byte'
            while (n < SIGNIFICANCE) {
                n = (n + x) * WIDTH;
                d *= WIDTH;
                x = arc4.g(1);
            }
            while (n >= OVERFLOW) {
                n /= 2;
                d /= 2;
                x >>>= 1;
            }
            return (n + x) / d;
        };
        return shortseed;
    };

    mixkey(math.random(), pool);
}
