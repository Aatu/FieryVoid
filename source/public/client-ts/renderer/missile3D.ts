// 3D view: a missile (MissileEffect, the "trail" animation: ballistic torpedoes and the like) flying
// through space, weaving a little to the sides and up and down as it goes, a glow on its engine and a
// trail of smoke behind it.
//
// Everything is worked out from the replay's clock, so scrubbing and rewinding draw the same picture:
// - the route (missilePath) is a straight line from launch to the hit, with a weave on top that is
//   nothing at both ends, so the missile leaves its launcher and lands on its spot of the hull exactly;
// - the missile is a glow placed on the route at the share of its flight the clock gives, flickering by
//   the clock;
// - the smoke is one ribbon along the whole route, built once. Each of its points knows when the missile
//   passes it; a shader hides the part still ahead of the missile, and fades and widens the part behind
//   by its age. The ribbon turns to face the camera (in the shader), and a noise texture makes it smoke.
//
// Coordinates: the scene presses the board's z by boardZScale. The missile's group undoes that (its z
// scale is 1 / boardZScale), so inside it x, y are the board's game units and z is height in game units.
import {
    AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, DataTexture, Group, LinearFilter, Mesh,
    NormalBlending, RepeatWrapping, RGBAFormat, ShaderMaterial, Sprite, SpriteMaterial, SRGBColorSpace, Vector3,
    type Texture
} from 'three';
import { RAISED_EFFECT_LAYER } from './drawOrder';

/** How many points the smoke ribbon has along its route. */
export const SMOKE_POINTS = 200;
/** How long smoke lasts (ms) after the missile has passed. */
export const SMOKE_LIFE = 500;
/** The smoke's width (game units) where the missile has just passed, and how many times that it grows to by the end of its life. */
export const SMOKE_WIDTH = 3;
export const SMOKE_GROWTH = 3;
/** The smoke's opacity where it is fresh. */
export const SMOKE_OPACITY = 0.55;
/** The smoke's colour. */
export const SMOKE_COLOR = new Color(0.62, 0.62, 0.66);
/** How far the noise is stretched along the route (game units for one repeat of the texture). */
export const SMOKE_NOISE_LENGTH = 60;

/** The weave: how far the missile strays from its line, as a share of the route's length, within these bounds (game units). */
export const WEAVE_SHARE = 0.03;
export const WEAVE_MIN = 2;
export const WEAVE_MAX = 14;
/** About this many game units of route for each sway of the weave (at least one, at most four sways). */
export const WEAVE_WAVELENGTH = 250;

/** The engine glow's size (game units) and how much it flickers (share of its size). */
export const PLUME_SIZE = 14;
export const PLUME_FLICKER = 0.5;

/** The engine's hot core: its size against the glow's, and how far its colour goes from the weapon's toward white (0..1). */
export const CORE_SIZE = 0.25;
export const CORE_WHITENESS = 0.4;

/** A point in the missile's own space: x, y game units on the board, z height in game units. */
export interface Point3 { x: number; y: number; z: number }

/** One missile's weave, drawn once (seeded): its sway counts, phases and size. */
export interface Weave { side: [number, number]; up: [number, number]; phases: [number, number, number, number]; amplitude: number }

/** A weave for a route of this length, from a random source (0..1). */
export function weaveFor(length: number, random: () => number): Weave {
    const sways = Math.max(1, Math.min(4, Math.round(length / WEAVE_WAVELENGTH)));
    const amplitude = Math.max(WEAVE_MIN, Math.min(WEAVE_MAX, length * WEAVE_SHARE));
    const phase = () => random() * Math.PI * 2;
    return { side: [sways, sways * 2 + 1], up: [sways + 0.5, sways * 2 + 0.5], phases: [phase(), phase(), phase(), phase()], amplitude };
}

const UP = new Vector3(0, 0, 1);

/** The route's point a share u (0 launch, 1 hit) of the way: on the line, plus the weave (nothing at either end). */
export function missilePath(start: Point3, end: Point3, weave: Weave, u: number, into: Vector3 = new Vector3()): Vector3 {
    const direction = new Vector3(end.x - start.x, end.y - start.y, end.z - start.z);
    const length = direction.length();
    into.set(start.x + (end.x - start.x) * u, start.y + (end.y - start.y) * u, start.z + (end.z - start.z) * u);
    if (length === 0) return into;
    direction.divideScalar(length);
    const side = new Vector3().crossVectors(direction, UP);
    if (side.lengthSq() < 1e-9) side.set(1, 0, 0);
    side.normalize();
    const up = new Vector3().crossVectors(side, direction).normalize();
    const envelope = Math.sin(Math.PI * Math.min(1, Math.max(0, u)));
    const a = weave.amplitude * envelope;
    const [p0, p1, p2, p3] = weave.phases;
    const sideways = 0.75 * Math.sin(Math.PI * 2 * weave.side[0] * u + p0) + 0.25 * Math.sin(Math.PI * 2 * weave.side[1] * u + p1);
    const upways = 0.75 * Math.sin(Math.PI * 2 * weave.up[0] * u + p2) + 0.25 * Math.sin(Math.PI * 2 * weave.up[1] * u + p3);
    return into.addScaledVector(side, a * sideways).addScaledVector(up, a * upways * 0.7);
}

/** The engine glow's size at a time (ms): a flicker from the clock, the same played forward or back. */
export function plumeScale(time: number, seed: number): number {
    const flicker = 0.6 * Math.sin(time * 0.047 + seed) + 0.4 * Math.sin(time * 0.113 + seed * 2.3);
    return PLUME_SIZE * (1 + PLUME_FLICKER * flicker);
}

let glowPicture: Texture | null = null;
/** A soft round glow (canvas; made once). */
function glowTexture(): Texture {
    if (!glowPicture) {
        const px = 64;
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = px;
        const ctx = canvas.getContext('2d')!;
        const gradient = ctx.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2);
        gradient.addColorStop(0, 'rgba(255,255,255,1)');
        gradient.addColorStop(0.25, 'rgba(255,255,255,0.7)');
        gradient.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, px, px);
        glowPicture = new CanvasTexture(canvas);
        glowPicture.colorSpace = SRGBColorSpace;
    }
    return glowPicture;
}

let noisePicture: Texture | null = null;
/** Soft value noise that repeats seamlessly (made once): the smoke's billows. */
export function smokeNoiseTexture(): Texture {
    if (!noisePicture) {
        const size = 128;
        const data = new Uint8Array(size * size * 4);
        // a few octaves of smoothed random lattices, each wrapping round the texture's edges
        const octaves = [{ cells: 4, weight: 0.5 }, { cells: 8, weight: 0.3 }, { cells: 16, weight: 0.2 }];
        let seed = 12345;
        const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        const lattices = octaves.map(({ cells }) => Array.from({ length: cells * cells }, random));
        const smooth = (t: number) => t * t * (3 - 2 * t);
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                let value = 0;
                octaves.forEach(({ cells, weight }, o) => {
                    const lattice = lattices[o]!;
                    const fx = (x / size) * cells, fy = (y / size) * cells;
                    const x0 = Math.floor(fx), y0 = Math.floor(fy);
                    const tx = smooth(fx - x0), ty = smooth(fy - y0);
                    const at = (i: number, j: number) => lattice[((j % cells) * cells) + (i % cells)]!;
                    const top = at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx;
                    const bottom = at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx;
                    value += (top * (1 - ty) + bottom * ty) * weight;
                });
                const v = Math.round(Math.min(1, Math.max(0, value)) * 255);
                const i = (y * size + x) * 4;
                data[i] = data[i + 1] = data[i + 2] = v;
                data[i + 3] = 255;
            }
        }
        const texture = new DataTexture(data, size, size, RGBAFormat);
        texture.wrapS = texture.wrapT = RepeatWrapping;
        texture.magFilter = texture.minFilter = LinearFilter;
        texture.needsUpdate = true;
        noisePicture = texture;
    }
    return noisePicture;
}

const SMOKE_VERTEX = /* glsl */`
attribute float side;
attribute float passed;
attribute vec3 heading;
attribute float along;
uniform float now;
uniform float life;
uniform float width;
uniform float growth;
varying float vAge;
varying vec2 vUv;
varying float vSide;
void main() {
    vec4 centre = modelMatrix * vec4(position, 1.0);
    vec3 direction = normalize(mat3(modelMatrix) * heading);
    vec3 toCamera = normalize(cameraPosition - centre.xyz);
    vec3 across = cross(direction, toCamera);
    across = length(across) < 1e-4 ? vec3(0.0, 0.0, 1.0) : normalize(across);
    float age = now - passed;
    vAge = age;
    float spread = 1.0 + (growth - 1.0) * clamp(age / life, 0.0, 1.0);
    vSide = side;
    vUv = vec2(along, side * 0.5 + 0.5 + age * 0.00015);
    gl_Position = projectionMatrix * viewMatrix * vec4(centre.xyz + across * side * width * 0.5 * spread, 1.0);
}`;

const SMOKE_FRAGMENT = /* glsl */`
uniform float life;
uniform float opacity;
uniform vec3 color;
uniform sampler2D noise;
varying float vAge;
varying vec2 vUv;
varying float vSide;
void main() {
    if (vAge < 0.0 || vAge > life) discard; // still ahead of the missile, or gone
    float fade = 1.0 - vAge / life;
    float edge = 1.0 - vSide * vSide;            // soft at its edges
    float billow = texture2D(noise, vUv).r;
    float alpha = opacity * fade * fade * edge * smoothstep(0.2, 0.75, billow + 0.25 * fade);
    gl_FragColor = vec4(color * (0.75 + 0.5 * billow), alpha);
}`;

/** A missile in the 3D view: its engine glow, and its smoke along the route. */
export class Missile3D {
    /** In the scene at its origin, its z scale undoing the board's (see the top). */
    readonly root = new Group();
    readonly plume: Sprite;
    readonly core: Sprite;
    readonly smoke: Mesh<BufferGeometry, ShaderMaterial>;
    private readonly at = new Vector3();

    /**
     * start, end: the route (missile space); launched at `time`, arriving `duration` ms later.
     * color: the weapon's; seed: this missile's own flicker.
     */
    constructor(readonly start: Point3, readonly end: Point3, readonly weave: Weave, readonly time: number, readonly duration: number,
        color: Color, private readonly seed: number) {
        const glow = glowTexture();
        // the weapon's colour is given in sRGB (0..255 / 255): to three's linear working space, so it shows as given
        const tint = color.clone().convertSRGBToLinear();
        this.plume = new Sprite(new SpriteMaterial({ map: glow, color: tint, transparent: true, blending: AdditiveBlending, depthWrite: false }));
        this.core = new Sprite(new SpriteMaterial({ map: glow, color: tint.clone().lerp(new Color(1, 1, 1), CORE_WHITENESS), transparent: true, blending: AdditiveBlending, depthWrite: false }));
        this.smoke = new Mesh(smokeGeometry(start, end, weave, time, duration), new ShaderMaterial({
            vertexShader: SMOKE_VERTEX,
            fragmentShader: SMOKE_FRAGMENT,
            uniforms: {
                now: { value: 0 }, life: { value: SMOKE_LIFE }, width: { value: SMOKE_WIDTH }, growth: { value: SMOKE_GROWTH },
                opacity: { value: SMOKE_OPACITY }, color: { value: SMOKE_COLOR.clone() }, noise: { value: smokeNoiseTexture() }
            },
            transparent: true, depthWrite: false, blending: NormalBlending, side: 2
        }));
        this.smoke.frustumCulled = false; // its vertices move in the shader
        for (const object of [this.plume, this.core, this.smoke]) {
            object.userData.solid3D = true; // drawn with the models, depth-tested (drawOrder.ts)
            object.userData.renderLayer = RAISED_EFFECT_LAYER;
        }
        this.root.add(this.smoke, this.plume, this.core);
    }

    /**
     * Draws the missile at a time (ms): on its route, the glow shown from launch to arrival (fading
     * over `fadeOut` after it, a miss), the smoke as old as the clock says. nudge: added to the missile
     * near its end (the hit's live spot against the route's: the target moved other than foreseen).
     */
    place(now: number, boardZScale: number, fadeOut = 0, nudge: Point3 | null = null): void {
        this.root.scale.set(1, 1, 1 / boardZScale);
        this.smoke.material.uniforms.now!.value = now;
        this.root.visible = now >= this.time && now <= this.time + this.duration + Math.max(fadeOut, SMOKE_LIFE);
        const u = this.duration > 0 ? (now - this.time) / this.duration : 1;
        const flying = now >= this.time && (u <= 1 || now <= this.time + this.duration + fadeOut);
        this.plume.visible = this.core.visible = flying;
        if (!flying) return;
        const fade = u <= 1 ? 1 : 1 - (now - this.time - this.duration) / Math.max(1, fadeOut);
        missilePath(this.start, this.end, this.weave, Math.min(1, u), this.at);
        if (nudge) {
            const k = smoothstepUp(0.8, 1, u);
            this.at.x += nudge.x * k; this.at.y += nudge.y * k; this.at.z += nudge.z * k;
        }
        const size = plumeScale(now, this.seed);
        this.plume.position.copy(this.at);
        this.core.position.copy(this.at);
        // a sprite's size is its own; the root's z scale does not reach it
        this.plume.scale.set(size, size, 1);
        this.core.scale.set(size * CORE_SIZE, size * CORE_SIZE, 1);
        this.plume.material.opacity = 0.9 * fade;
        this.core.material.opacity = fade;
    }

    dispose(): void {
        this.root.removeFromParent();
        this.smoke.geometry.dispose();
        this.smoke.material.dispose();
        this.plume.material.dispose();
        this.core.material.dispose();
    }
}

function smoothstepUp(edge0: number, edge1: number, x: number): number {
    const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
}

/** The ribbon: SMOKE_POINTS points along the route, two vertices each (its two edges, placed in the shader). */
export function smokeGeometry(start: Point3, end: Point3, weave: Weave, time: number, duration: number): BufferGeometry {
    const n = SMOKE_POINTS;
    const positions = new Float32Array(n * 2 * 3);
    const tangents = new Float32Array(n * 2 * 3);
    const sides = new Float32Array(n * 2);
    const passed = new Float32Array(n * 2);
    const along = new Float32Array(n * 2);
    const point = new Vector3(), next = new Vector3(), tangent = new Vector3();
    const length = Math.hypot(end.x - start.x, end.y - start.y, end.z - start.z);
    for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        missilePath(start, end, weave, u, point);
        const du = 1 / (n - 1);
        missilePath(start, end, weave, Math.min(1, u + du), next);
        if (u + du > 1) { missilePath(start, end, weave, u - du, tangent); tangent.subVectors(point, tangent); } else tangent.subVectors(next, point);
        if (tangent.lengthSq() === 0) tangent.set(1, 0, 0);
        tangent.normalize();
        for (let s = 0; s < 2; s++) {
            const v = i * 2 + s;
            positions.set([point.x, point.y, point.z], v * 3);
            tangents.set([tangent.x, tangent.y, tangent.z], v * 3);
            sides[v] = s === 0 ? -1 : 1;
            passed[v] = time + u * duration;
            along[v] = (u * length) / SMOKE_NOISE_LENGTH;
        }
    }
    const index: number[] = [];
    for (let i = 0; i < n - 1; i++) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        index.push(a, b, c, b, d, c);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    geometry.setAttribute('heading', new BufferAttribute(tangents, 3));
    geometry.setAttribute('side', new BufferAttribute(sides, 1));
    geometry.setAttribute('passed', new BufferAttribute(passed, 1));
    geometry.setAttribute('along', new BufferAttribute(along, 1));
    geometry.setIndex(index);
    return geometry;
}
