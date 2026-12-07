// 3D view: a missile (MissileEffect, the "trail" animation: ballistic torpedoes and the like) flying
// through space, weaving a little to the sides and up and down as it goes, with a
// trail of smoke behind it. Its head is a bolt (bolt3D.ts), turned along its route each frame. A miss
// loses its lock short of its target and breaks away in a tight turn, fading out quickly as it turns.
//
// Everything is worked out from the replay's clock, so scrubbing and rewinding draw the same picture:
// - the route (missilePath) is a straight line from launch to the hit, with a weave on top that is
//   nothing at both ends, so the missile leaves its launcher and lands on its spot of the hull exactly;
// - the missile's head is a bolt placed on the route at the share of its flight the clock gives, turned
//   along it;
// - the smoke is one ribbon along the whole route, built once. Each of its points knows when the missile
//   passes it; a shader hides the part still ahead of the missile, and fades and widens the part behind
//   by its age. The ribbon turns to face the camera (in the shader), and a noise texture makes it smoke.
//
// Coordinates: the scene presses the board's z by boardZScale. The missile's group undoes that (its z
// scale is 1 / boardZScale), so inside it x, y are the board's game units and z is height in game units.
import {
    BufferAttribute, BufferGeometry, Color, DataTexture, Group, LinearFilter, Mesh, NormalBlending, RepeatWrapping, RGBAFormat,
    ShaderMaterial, Vector3, type Object3D, type Texture
} from 'three';
import { RAISED_EFFECT_LAYER } from './drawOrder';
import { Bolt3D, type BoltPart } from './bolt3D';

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
export const WEAVE_MAX = 6;
/** About this many game units of route for each sway of the weave (at least one, at most four sways). */
export const WEAVE_WAVELENGTH = 250;

/** A miss's arc: where it breaks away (a share of the way to its aim), how far it turns in all (radians), how
    soon the turn is at its tightest (share of the arc), and by when (share of the arc) it has faded away from the break on:
    the rest of the arc is never flown, only its shape set by it. */
export const ARC_BREAK = 0.7;
export const ARC_TURN = Math.PI * 2.2;
export const ARC_TIGHTEN = 0.2;
export const ARC_GONE = 0.25;
/** How many steps the arc is worked out in (once). */
export const ARC_STEPS = 96;

/**
 * A miss's arc: where it starts (a share u of the route), how long it lasts after the route's end (ms;
 * the missile keeps its speed), and the target's centre, to turn away from (missile space).
 */
export interface MissArc { from: number; after: number; toward: Point3 | null }

/** How far ahead along the route (share of it) the head looks to turn along it. */
export const HEADING_STEP = 0.005;

/** A point in the missile's own space: x, y game units on the board, z height in game units. */
export interface Point3 { x: number; y: number; z: number }

/** One missile's weave, drawn once (seeded): its sway counts, phases and size. */
export interface Weave {
    side: [number, number]; up: [number, number]; phases: [number, number, number, number]; amplitude: number;
    /** How much of the up-and-down weave there is (1 by default; 0: sideways only, the 2D view). */
    vertical?: number;
}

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
    return into.addScaledVector(side, a * sideways).addScaledVector(up, a * upways * 0.7 * (weave.vertical ?? 1));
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
    // an orthographic camera (the 2D view) looks along its own z everywhere, wherever it sits
    vec3 toCamera = isOrthographic ? normalize(vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2])) : normalize(cameraPosition - centre.xyz);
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

/** A missile in the 3D view: its head (a bolt, turned along its route each frame), and its smoke along the route. */
export class Missile3D {
    /** In the scene at its origin, its z scale undoing the board's (see the top). */
    readonly root = new Group();
    /** The head: a bolt (bolt3D.ts), in the scene itself (the board's frame), placed and turned each frame. */
    readonly head: Bolt3D;
    readonly smoke: Mesh<BufferGeometry, ShaderMaterial>;
    private readonly at = new Vector3();
    private readonly ahead = new Vector3();
    /** A miss's arc, worked out once: its points (missile space) from the route's end, evenly in time. */
    private readonly arcPoints: Vector3[] = [];
    /** Where the arc starts (u), and the route's end with it (u runs on past 1 to this). */
    private readonly arcFrom: number;
    private readonly uEnd: number;
    /** Where the missile has faded away (a miss, ARC_GONE into its arc; else the route's end): nothing is drawn past it. */
    private readonly uGone: number;

    /**
     * start, end: the route (missile space); launched at `time`, arriving `duration` ms later.
     * head: the bolt's parts, as a bolt from the weapon would have them.
     * arc: a miss's turn after the route's end (null: none, a hit).
     */
    constructor(readonly start: Point3, readonly end: Point3, readonly weave: Weave, readonly time: number, readonly duration: number,
        head: readonly BoltPart[], arc: MissArc | null = null) {
        this.head = new Bolt3D(head);
        const arcs = arc !== null && duration > 0;
        this.arcFrom = arcs ? Math.min(1, Math.max(0, arc.from)) : 1;
        this.uEnd = arcs ? 1 + Math.max(0, arc.after) / duration : 1;
        if (arcs && this.uEnd > this.arcFrom) this.arcPoints = missArc(start, end, weave, duration, this.arcFrom, this.uEnd, arc.toward);
        this.uGone = this.arcPoints.length > 1 ? this.arcFrom + ARC_GONE * (this.uEnd - this.arcFrom) : 1;
        const smokePoints = Math.min(SMOKE_POINTS * 3, Math.ceil(SMOKE_POINTS * this.uGone));
        const path = (u: number, into: Vector3) => this.pointAt(u, null, into);
        this.smoke = new Mesh(smokeGeometry(path, this.uGone, smokePoints, time, duration), new ShaderMaterial({
            vertexShader: SMOKE_VERTEX,
            fragmentShader: SMOKE_FRAGMENT,
            uniforms: {
                now: { value: 0 }, life: { value: SMOKE_LIFE }, width: { value: SMOKE_WIDTH }, growth: { value: SMOKE_GROWTH },
                opacity: { value: SMOKE_OPACITY }, color: { value: SMOKE_COLOR.clone() }, noise: { value: smokeNoiseTexture() }
            },
            transparent: true, depthWrite: false, blending: NormalBlending, side: 2
        }));
        this.smoke.frustumCulled = false; // its vertices move in the shader
        this.smoke.userData.solid3D = true; // drawn with the models, depth-tested (drawOrder.ts)
        this.smoke.userData.renderLayer = RAISED_EFFECT_LAYER;
        this.root.add(this.smoke);
    }

    addTo(scene: Object3D): void {
        scene.add(this.root);
        this.head.addTo(scene);
    }

    /**
     * Depth-tested against the models (the 3D view), or not (the 2D view: the board's invisible squares
     * over the ships write depth above it, and the layer already draws it over the board).
     */
    setDepthTest(on: boolean): void {
        this.smoke.material.depthTest = on;
        for (const mesh of this.head.meshes) (mesh.material as { depthTest: boolean }).depthTest = on;
    }

    /** Hides it all (the 2D view). */
    hide(): void {
        this.root.visible = false;
        this.head.root.visible = false;
    }

    /** The missile's point a share u of its flight, nudged near its end (place). */
    private pointAt(u: number, nudge: Point3 | null, into: Vector3): Vector3 {
        if (u > this.arcFrom && this.arcPoints.length > 1) {
            const q = Math.min(1, (u - this.arcFrom) / (this.uEnd - this.arcFrom)) * (this.arcPoints.length - 1);
            const i = Math.min(this.arcPoints.length - 2, Math.floor(q));
            return into.lerpVectors(this.arcPoints[i]!, this.arcPoints[i + 1]!, q - i);
        }
        missilePath(this.start, this.end, this.weave, Math.min(1, Math.max(0, u)), into);
        if (nudge) {
            const k = smoothstepUp(0.8, 1, u);
            into.x += nudge.x * k; into.y += nudge.y * k; into.z += nudge.z * k;
        }
        return into;
    }

    /**
     * Draws the missile at a time (ms): its head on its route, turned along it, from launch to arrival
     * (then a miss's arc, fading out at its end; without an arc fading over `fadeOut` in place), the smoke as old as the clock says. nudge: added to the
     * missile near its end (the hit's live spot against the route's: the target moved other than foreseen).
     */
    place(now: number, boardZScale: number, fadeOut = 0, nudge: Point3 | null = null): void {
        this.root.scale.set(1, 1, 1 / boardZScale);
        this.smoke.material.uniforms.now!.value = now;
        const arcs = this.arcPoints.length > 1;
        const gone = arcs ? this.time + this.uGone * this.duration : this.time + this.duration + fadeOut;
        this.root.visible = now >= this.time && now <= gone + SMOKE_LIFE;
        const u = this.duration > 0 ? (now - this.time) / this.duration : 1;
        const flying = now >= this.time && now <= gone;
        if (!flying) {
            this.head.root.visible = false;
            return;
        }
        const fade = arcs ? 1 - smoothstepUp(this.arcFrom, this.uGone, u)
            : u <= 1 ? 1 : 1 - (now - this.time - this.duration) / Math.max(1, fadeOut);
        // heading: toward a point a little further on (or back from a little before, at the very end)
        const step = HEADING_STEP;
        const back = u + step > this.uGone;
        this.pointAt(u, nudge, this.at);
        this.pointAt(back ? u - step : u + step, nudge, this.ahead);
        const direction = back ? this.at.clone().sub(this.ahead) : this.ahead.clone().sub(this.at);
        if (direction.lengthSq() === 0) direction.set(this.end.x - this.start.x, this.end.y - this.start.y, this.end.z - this.start.z);
        if (direction.lengthSq() === 0) direction.set(1, 0, 0);
        direction.normalize();
        // the bolt is placed in the board's frame (its z pressed), turned in the world's
        this.head.place({ x: this.at.x, y: this.at.y, z: this.at.z / boardZScale }, direction, boardZScale, fade);
    }

    dispose(): void {
        this.root.removeFromParent();
        this.smoke.geometry.dispose();
        this.smoke.material.dispose();
        this.head.dispose();
    }
}

/**
 * A miss's arc: from the route at u = from to u = to (past its end), on along its heading at the missile's
 * speed, turning away from the target's side, soon at its tightest, ARC_TURN in all.
 */
function missArc(start: Point3, end: Point3, weave: Weave, duration: number, fromU: number, toU: number, toward: Point3 | null): Vector3[] {
    const from = missilePath(start, end, weave, fromU);
    const heading = from.clone().sub(missilePath(start, end, weave, Math.max(0, fromU - 1e-3)));
    if (heading.lengthSq() === 0) heading.set(end.x - start.x, end.y - start.y, end.z - start.z);
    if (heading.lengthSq() === 0) heading.set(1, 0, 0);
    heading.normalize();
    // the turn's side: away from the target, across the heading (or to the left, with no target)
    let across = new Vector3();
    if (toward) {
        across.set(from.x - toward.x, from.y - toward.y, from.z - toward.z);
        across.addScaledVector(heading, -across.dot(heading));
    }
    if (across.lengthSq() < 1e-6) across = new Vector3().crossVectors(UP, heading);
    if (across.lengthSq() < 1e-6) across.set(0, 1, 0);
    across.normalize();
    const speed = Math.hypot(end.x - start.x, end.y - start.y, end.z - start.z) / duration;
    const ds = (speed * (toU - fromU) * duration) / ARC_STEPS;
    // the turn's angle so far: easing in over ARC_TIGHTEN of the arc, then turning at a steady rate
    const ramp = ARC_TIGHTEN / 2, rate = ARC_TURN / (1 - ramp);
    const angleAt = (q: number) => q < ARC_TIGHTEN ? rate * q * q / (2 * ARC_TIGHTEN) : rate * (q - ramp);
    const points = [from.clone()];
    const at = from.clone(), step = new Vector3();
    for (let i = 1; i <= ARC_STEPS; i++) {
        const q = (i - 0.5) / ARC_STEPS;
        const angle = angleAt(q);
        step.copy(heading).multiplyScalar(Math.cos(angle)).addScaledVector(across, Math.sin(angle)).multiplyScalar(ds);
        points.push(at.add(step).clone());
    }
    return points;
}

function smoothstepUp(edge0: number, edge1: number, x: number): number {
    const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
}

/** The ribbon: n points along the route (path, u from 0 to uEnd), two vertices each (its two edges, placed in the shader). */
export function smokeGeometry(path: (u: number, into: Vector3) => Vector3, uEnd: number, n: number, time: number, duration: number): BufferGeometry {
    const positions = new Float32Array(n * 2 * 3);
    const tangents = new Float32Array(n * 2 * 3);
    const sides = new Float32Array(n * 2);
    const passed = new Float32Array(n * 2);
    const along = new Float32Array(n * 2);
    const point = new Vector3(), next = new Vector3(), tangent = new Vector3(), previous = new Vector3();
    const du = uEnd / (n - 1);
    let distance = 0;
    for (let i = 0; i < n; i++) {
        const u = i * du;
        path(u, point);
        if (i > 0) distance += point.distanceTo(previous);
        previous.copy(point);
        if (i === n - 1) { path(u - du, tangent); tangent.subVectors(point, tangent); } else tangent.subVectors(path(u + du, next), point);
        if (tangent.lengthSq() === 0) tangent.set(1, 0, 0);
        tangent.normalize();
        for (let s = 0; s < 2; s++) {
            const v = i * 2 + s;
            positions.set([point.x, point.y, point.z], v * 3);
            tangents.set([tangent.x, tangent.y, tangent.z], v * 3);
            sides[v] = s === 0 ? -1 : 1;
            passed[v] = time + u * duration;
            along[v] = distance / SMOKE_NOISE_LENGTH;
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
