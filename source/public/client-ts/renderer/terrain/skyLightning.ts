// 3D view, the electromagnetic storm's sky (SkyDome.ts): lightning far off in the storm's clouds. Now and then a bolt strikes somewhere round where the camera looks: a
// forking random walk over the sky (directions), drawn by the sky's shader as a glow and a white core, lighting the
// gas round it for a moment; between bolts, now and then a sheet flash - the clouds lit from inside, no bolt seen.
//
// This holds the strikes and writes them each frame into the shader's arrays (segments, levels, flashes). The sky
// is redrawn steadily anyway (StarField's twinkle, 30 a second), so nothing has to ask for frames.
import { Vector3 } from 'three';

/** The most bolt segments drawn at once (the shader's arrays). */
export const MAX_SKY_SEGMENTS = 96;
/** The most cloud flashes at once. */
export const MAX_SKY_FLASHES = 3;

/** Time between bolts and between sheet flashes (ms). */
const BOLT_GAP_MS: [number, number] = [1200, 3600];
const SHEET_GAP_MS: [number, number] = [1800, 5500];
const LIFE_MS: [number, number] = [300, 600];
const SHEET_LIFE_MS: [number, number] = [200, 450];
const RESTRIKES: [number, number] = [1, 3];
/** A bolt's length and step over the sky (radians), and how far from where the camera looks it may strike. */
const LENGTH: [number, number] = [0.15, 0.45];
const STEP: [number, number] = [0.012, 0.022];
const SPREAD = 0.7;
/** A cloud flash's reach (radians), round the bolt or the sheet flash. */
export const SKY_FLASH_RADIUS = 0.32;
/** How strongly the bolts themselves show (1: full white core and glow); their cloud flashes are not affected. */
const BOLT_OPACITY = 0.2;

const between = ([a, b]: [number, number]) => a + Math.random() * (b - a);

interface Strike {
    born: number;
    life: number;
    strikes: number[];
    /** The bolt's segments (none: a sheet flash), each [from, to, width factor]. */
    segments: [Vector3, Vector3, number][];
    /** Where the clouds light up, and how strongly at full. */
    flash: Vector3;
    flashStrength: number;
}

/** Shader uniform values the sky reads (SkyDome's uniforms of the same names). */
export interface SkyLightningUniforms {
    boltFrom: { value: Vector3[] };
    boltTo: { value: Vector3[] };
    boltLevel: { value: number[] };
    boltCount: { value: number };
    flashes: { value: { x: number; y: number; z: number; w: number }[] };
}

/** A random direction within `spread` radians of `around`. */
function near(around: Vector3, spread: number): Vector3 {
    const offset = new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(Math.random() * spread);
    return around.clone().add(offset).normalize();
}

/** A tangent of the sphere at p (unit), towards `towards`'s direction there. */
const tangent = (p: Vector3, towards: Vector3) => towards.clone().addScaledVector(p, -towards.dot(p)).normalize();

/** A jagged path over the sky from `start` along heading `h` (a tangent), and its forks: segments [from, to, width]. */
function walk(start: Vector3, h: Vector3, length: number, width: number, depth: number, out: [Vector3, Vector3, number][]): void {
    let p = start.clone(), heading = h.clone();
    const aim = h.clone();
    const step = between(STEP) * (depth ? 0.8 : 1);
    const steps = Math.max(3, Math.round(length / step));
    for (let i = 0; i < steps && out.length < MAX_SKY_SEGMENTS; i++) {
        const side = new Vector3().crossVectors(p, heading);
        heading.addScaledVector(side, (Math.random() - 0.5) * 1.1).addScaledVector(aim.clone().sub(heading), 0.35).normalize();
        const next = p.clone().addScaledVector(heading, step * (0.6 + Math.random() * 0.8)).normalize();
        out.push([p, next, width * (1 - 0.6 * i / steps)]);
        p = next;
        heading = tangent(p, heading);
        aim.copy(tangent(p, aim));
        if (depth < 2 && i > 1 && Math.random() < 0.16) {
            const turn = new Vector3().crossVectors(p, heading).multiplyScalar((Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.6));
            walk(p, heading.clone().add(turn).normalize(), length * (0.25 + Math.random() * 0.3), width * 0.6, depth + 1, out);
        }
    }
}

export class SkyLightning {
    private strikes: Strike[] = [];
    private nextBolt = 0;
    private nextSheet = 0;

    /** The strikes at `now` (ms) round `forward` (the camera's direction), written into the sky's uniforms. */
    update(now: number, forward: Vector3, uniforms: SkyLightningUniforms): void {
        if (!this.nextBolt) {
            this.nextBolt = now + between(BOLT_GAP_MS);
            this.nextSheet = now + between(SHEET_GAP_MS);
        }
        if (now >= this.nextBolt) {
            this.strikes.push(this.bolt(now, forward));
            this.nextBolt = now + (Math.random() < 0.2 ? 80 + Math.random() * 200 : between(BOLT_GAP_MS));
        }
        if (now >= this.nextSheet) {
            this.strikes.push({ born: now, life: between(SHEET_LIFE_MS), strikes: [0], segments: [], flash: near(forward, SPREAD), flashStrength: 0.35 + Math.random() * 0.35 });
            this.nextSheet = now + between(SHEET_GAP_MS);
        }
        this.strikes = this.strikes.filter((s) => now - s.born < s.life);

        let count = 0, flashes = 0;
        for (const strike of this.strikes) {
            const age = now - strike.born;
            const since = Math.min(...strike.strikes.map((s) => (age >= s ? age - s : Infinity)));
            const fade = 1 - Math.max(0, (age - strike.life * 0.6) / (strike.life * 0.4));
            const level = Math.max(Math.exp(-since / 60), (0.15 + 0.3 * Math.random()) * 0.6) * fade;
            for (const [from, to, width] of strike.segments) {
                if (count >= MAX_SKY_SEGMENTS) break;
                uniforms.boltFrom.value[count]!.copy(from);
                uniforms.boltTo.value[count]!.copy(to);
                uniforms.boltLevel.value[count] = level * width * BOLT_OPACITY;
                count++;
            }
            if (flashes < MAX_SKY_FLASHES) {
                const f = uniforms.flashes.value[flashes]!;
                f.x = strike.flash.x; f.y = strike.flash.y; f.z = strike.flash.z; f.w = level * strike.flashStrength;
                flashes++;
            }
        }
        uniforms.boltCount.value = count;
        for (let i = flashes; i < MAX_SKY_FLASHES; i++) uniforms.flashes.value[i]!.w = 0;
    }

    private bolt(now: number, forward: Vector3): Strike {
        const start = near(forward, SPREAD);
        const random = new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5);
        const segments: [Vector3, Vector3, number][] = [];
        walk(start, tangent(start, random), between(LENGTH), 1, 0, segments);
        const life = between(LIFE_MS);
        const strikes = [0];
        const count = Math.round(between(RESTRIKES));
        for (let i = 0; i < count; i++) strikes.push(life * (0.15 + Math.random() * 0.4));
        const mid = segments[Math.floor(segments.length / 3)]?.[0] ?? start;
        return { born: now, life, strikes, segments, flash: mid.clone(), flashStrength: 0.25 };
    }
}
