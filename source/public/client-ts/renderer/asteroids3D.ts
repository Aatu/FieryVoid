// Procedural 3D asteroids for the terrain classes (no model files): each rock a subdivided ball pushed in and out
// by seeded noise, with bowl-and-rim craters, its shade in vertex colours. Built per unit, seeded by its id, so
// every player sees the same rocks on every load.
//
// - Kinds (ASTEROID_CLASSES): a meteor swarm (many tiny rocks), small / medium / large fields (a few rocks in the
//   hex) and the multi-hex asteroids: one long body lying over the unit's hexes (given in its own frame).
// - The look (AsteroidSettings): a default (img/3d/ships.json's "_default" entry, "asteroids") and each class's own
//   over it (its entry's "asteroids": what differs), tuned in the ship editor (editor/asteroidPanel.ts); a change
//   bumps asteroidLook.version, and the models rebuild.
// - Frame: game units, x along the unit's facing, z up; ShipModels3D places it as it does a fitted model (its fit 1).
import { BufferAttribute, BufferGeometry, Color, Group, IcosahedronGeometry, Mesh, MeshStandardMaterial, type Object3D, Quaternion, Vector3 } from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface AsteroidSettings {
    /** How far the noise pushes the surface in and out (share of the rock's radius). */
    bumps: number;
    /** The noise's scale on the rock: higher, smaller lumps. */
    lumpiness: number;
    /** Craters on a rock of radius 10 (more on bigger ones, fewer on small). */
    craters: number;
    /** A crater's size (share of the rock's radius, largest). */
    craterSize: number;
    /** A crater's depth (share of its size). */
    craterDepth: number;
    /** How many rocks a field holds, against its kind's own number. */
    rocks: number;
    /** The rocks' size, against their kind's own. */
    size: number;
    /** How much the rocks differ from round (stretched and squashed). */
    elongation: number;
    /** The rock's colour (#rrggbb), shaded darker in the craters and by the noise. */
    colour: string;
    /** How finely the rocks' meshes are built (their shape; the fine grain is the shader's). */
    detail: number;
    /** A multi-hex asteroid's height against its width. */
    bodyHeight: number;
    /** The fine grain's height (game units), bump-mapped in the shader. */
    grain: number;
    /** The fine grain's scale: its bumps per game unit. */
    grainScale: number;
}

export const DEFAULT_ASTEROIDS: AsteroidSettings = {
    bumps: 0.32, lumpiness: 2.4, craters: 7, craterSize: 0.32, craterDepth: 0.3, rocks: 1, size: 1, elongation: 0.35,
    colour: '#6b6560', detail: 1, bodyHeight: 0.65, grain: 0.8, grainScale: 0.3
};

/** Each setting's range (and step) - the editor's sliders, and the server's check (ShipEditorSaving ASTEROID_LIMITS). */
export const ASTEROID_LIMITS: Record<Exclude<keyof AsteroidSettings, 'colour'>, [number, number, number]> = {
    bumps: [0, 0.6, 0.01], lumpiness: [0.3, 5, 0.05], craters: [0, 20, 1], craterSize: [0.05, 0.8, 0.01], craterDepth: [0, 0.6, 0.01],
    rocks: [0.2, 3, 0.05], size: [0.1, 6, 0.05], elongation: [0, 0.8, 0.01], detail: [0.3, 2, 0.05], bodyHeight: [0.1, 2, 0.01],
    grain: [0, 4, 0.05], grainScale: [0.05, 1.5, 0.01]
};

/**
 * The looks in use: the default (settings: the code's until ships.json's "_default" is in, shipModelCatalog) and each
 * asteroid class's own (classes: only what differs, its entry's "asteroids"), as the editor changes them.
 */
export const asteroidLook = {
    settings: { ...DEFAULT_ASTEROIDS } as AsteroidSettings,
    classes: {} as Record<string, Partial<AsteroidSettings>>,
    version: 0
};

/** Takes a default look (well-formed values only; the rest kept) and has every asteroid rebuilt. */
export function setAsteroidLook(given: Partial<AsteroidSettings> | null | undefined): void {
    asteroidLook.settings = { ...asteroidLook.settings, ...parseAsteroids(given) };
    asteroidLook.version++;
}

/** Replaces a class's own look (null or empty: none, the default) and has every asteroid rebuilt. */
export function setClassLook(phpclass: string, own: Partial<AsteroidSettings> | null | undefined): void {
    const parsed = parseAsteroids(own);
    if (Object.keys(parsed).length) asteroidLook.classes[phpclass] = parsed;
    else delete asteroidLook.classes[phpclass];
    asteroidLook.version++;
}

/** A class's look: its own over the default. */
export function lookFor(phpclass: string | undefined): AsteroidSettings {
    return { ...asteroidLook.settings, ...(phpclass ? asteroidLook.classes[phpclass] : undefined) };
}

/** The settings of `look` that differ from `base` (a class's own, to keep). */
export function lookDiff(look: AsteroidSettings, base: AsteroidSettings): Partial<AsteroidSettings> {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(look) as (keyof AsteroidSettings)[]) if (look[key] !== base[key]) out[key] = look[key];
    return out as Partial<AsteroidSettings>;
}

/** The well-formed settings of a stored look. */
export function parseAsteroids(given: unknown): Partial<AsteroidSettings> {
    const out: Partial<AsteroidSettings> = {};
    if (!given || typeof given !== 'object') return out;
    const record = given as Record<string, unknown>;
    for (const [key, [min, max]] of Object.entries(ASTEROID_LIMITS) as [keyof typeof ASTEROID_LIMITS, [number, number, number]][]) {
        const value = record[key];
        if (typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max) out[key] = value;
    }
    if (typeof record.colour === 'string' && /^#[0-9a-f]{6}$/i.test(record.colour)) out.colour = record.colour;
    return out;
}

export type AsteroidKind = 'swarm' | 'small' | 'medium' | 'large' | 'body' | 'moon';

/** The terrain classes drawn as procedural asteroids, by kind (shipModelCatalog gives each a built-in entry). */
export const ASTEROID_CLASSES: Record<string, AsteroidKind> = {
    MeteorSwarm: 'swarm',
    asteroidSNew: 'small', asteroidS: 'small',
    asteroidMNew: 'medium', asteroidM: 'medium',
    asteroidLNew: 'large', asteroidL: 'large',
    asteroidTwoHex: 'body', asteroidThreeHex: 'body',
    // the small moon is an asteroid over its seven hexes (Huge 1); the others are round moons
    moonSmallNew: 'body',
    moonNew: 'moon', moonLarge: 'moon'
};

/** The model path of a kind (ShipModelEntry.model): not a file, ShipModels3D builds it here. */
export const PROCEDURAL_PREFIX = 'procedural:';
export const asteroidPath = (kind: AsteroidKind): string => PROCEDURAL_PREFIX + 'asteroid-' + kind;
export function asteroidKindOf(path: string | undefined): AsteroidKind | null {
    const match = path?.match(/^procedural:asteroid-(swarm|small|medium|large|body|moon)$/);
    return match ? match[1] as AsteroidKind : null;
}

/** A field's rocks: how many, and their radius range (game units; a hex is 50 from centre to corner). */
const FIELDS: Record<Exclude<AsteroidKind, 'body' | 'moon'>, { count: [number, number]; radius: [number, number]; spread: number }> = {
    swarm: { count: [26, 36], radius: [1.6, 4], spread: 40 },
    small: { count: [7, 10], radius: [3.5, 8], spread: 36 },
    medium: { count: [4, 6], radius: [6, 13], spread: 32 },
    large: { count: [2, 4], radius: [10, 20], spread: 26 }
};

/** The multi-hex body: each hex's lump (game units), and how smoothly they merge. */
const BODY_RADIUS = 46;
const BODY_BLEND = 90;
/** A crater count's unit: a rock of radius 10's surface (bigger surfaces get more, by its square root). */
const CRATER_AREA = 4 * Math.PI * 10 * 10;

/**
 * The asteroid model for a unit: seed (its id), kind, and for a body its hexes' centres in its own frame (x along
 * its facing; the first its own hex at 0, 0). A Group of meshes, centred on the unit, in game units.
 */
export function buildAsteroids(kind: AsteroidKind, seed: number, hexes: readonly { x: number; y: number }[] = [{ x: 0, y: 0 }],
    look: AsteroidSettings = asteroidLook.settings): Group {
    const random = seeded(seed);
    const group = new Group();
    const material = rockMaterial(look);
    if (kind === 'body' || kind === 'moon') {
        const mesh = new Mesh(kind === 'moon' ? moonGeometry(hexes, random, look) : bodyGeometry(hexes, random, look), material);
        if (kind === 'moon') {
            // a moon turns slowly round its own middle, about upright (a little tilted)
            const geometry = mesh.geometry;
            geometry.computeBoundingSphere();
            const middle = geometry.boundingSphere!.center.clone();
            geometry.translate(-middle.x, -middle.y, -middle.z);
            geometry.computeBoundingSphere();
            mesh.position.copy(middle);
            const axis = new Vector3((random() - 0.5) * 0.4, (random() - 0.5) * 0.4, 1).normalize();
            const rpm = lerp(MOON_RPM[0], MOON_RPM[1], random()) * (random() < 0.5 ? -1 : 1);
            mesh.userData.tumble = { axis, rpm, phase: random() * Math.PI * 2, base: mesh.quaternion.clone() };
        }
        group.add(mesh);
        group.name = 'asteroid';
        return group;
    }
    const field = FIELDS[kind];
    const count = Math.max(1, Math.round(lerp(field.count[0], field.count[1], random()) * look.rocks));
    const placed: { x: number; y: number; r: number }[] = [];
    for (let i = 0; i < count; i++) {
        const radius = lerp(field.radius[0], field.radius[1], Math.pow(random(), 1.6)) * look.size;
        // somewhere in the hex, not on top of another rock (a few tries, then wherever)
        let at = { x: 0, y: 0 };
        for (let attempt = 0; attempt < 12; attempt++) {
            const angle = random() * Math.PI * 2, distance = Math.sqrt(random()) * field.spread;
            at = { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance };
            if (placed.every((p) => Math.hypot(p.x - at.x, p.y - at.y) > (p.r + radius) * 0.9)) break;
        }
        placed.push({ ...at, r: radius });
        const mesh = new Mesh(rockGeometry(radius, random, look), material);
        mesh.position.set(at.x, at.y, (random() - 0.5) * radius * 1.2);
        mesh.rotation.set(random() * Math.PI * 2, random() * Math.PI * 2, random() * Math.PI * 2);
        // a gentle tumble round an axis of its own; the smaller, the quicker
        const rpm = lerp(TUMBLE_RPM[0], TUMBLE_RPM[1], random()) * (field.radius[1] / Math.max(radius, 1)) ** 0.5 * (random() < 0.5 ? -1 : 1);
        mesh.userData.tumble = { axis: randomAxis(random), rpm, phase: random() * Math.PI * 2, base: mesh.quaternion.clone() };
        group.add(mesh);
    }
    group.name = 'asteroid';
    return group;
}

/** A field rock's tumble, turns a minute (before its size's speed-up). */
const TUMBLE_RPM: [number, number] = [0.25, 0.7];
/** A moon's turn, turns a minute: slow, a few minutes a turn. */
const MOON_RPM: [number, number] = [0.08, 0.16];

function randomAxis(random: () => number): Vector3 {
    const z = random() * 2 - 1, angle = random() * Math.PI * 2, r = Math.sqrt(1 - z * z);
    return new Vector3(Math.cos(angle) * r, Math.sin(angle) * r, z);
}

/** Turns a field's rocks to their tumble at `time` (ms); false if the model has none (a multi-hex body). */
export function tumbleAsteroids(model: Object3D, time: number): boolean {
    let any = false;
    model.traverse((object) => {
        const tumble = object.userData.tumble as { axis: Vector3; rpm: number; phase: number; base: Quaternion } | undefined;
        if (!tumble) return;
        any = true;
        const angle = tumble.phase + tumble.rpm * time / 60000 * Math.PI * 2;
        object.quaternion.copy(tumble.base).premultiply(turn.setFromAxisAngle(tumble.axis, angle));
    });
    return any;
}
const turn = new Quaternion();

/** One rock: an ellipsoid of about the radius, lumpy and cratered. */
function rockGeometry(radius: number, random: () => number, look: AsteroidSettings): BufferGeometry {
    const axes = new Vector3(1, 1, 1).multiplyScalar(radius)
        .multiply(new Vector3(1 + look.elongation * (random() * 2 - 1), 1 + look.elongation * (random() * 2 - 1), 1 + look.elongation * (random() * 2 - 1)));
    // an ellipsoid's points are the ball's stretched: their spacing stays near even
    return shape(segmentsFor(Math.max(axes.x, axes.y, axes.z), look), (unit) => unit.clone().multiply(axes), radius, random, look);
}

/**
 * The multi-hex body: a smooth union of a flattened lump per hex. Its points are the body's own ellipsoid's (round
 * the hexes, along their spread) pushed in or out to the union along their direction from the middle - so they lie
 * near evenly over its surface, the ends and sides as the top.
 */
function bodyGeometry(hexes: readonly { x: number; y: number }[], random: () => number, look: AsteroidSettings): BufferGeometry {
    const centre = hexes.reduce((sum, h) => ({ x: sum.x + h.x / hexes.length, y: sum.y + h.y / hexes.length }), { x: 0, y: 0 });
    const lumps = hexes.map((h) => ({ x: h.x - centre.x, y: h.y - centre.y, r: BODY_RADIUS * look.size * (0.85 + random() * 0.3) }));
    const height = look.bodyHeight * (1 + look.elongation * (random() - 0.5));
    const radius = Math.max(...lumps.map((l) => l.r));
    // signed distance to the lumps' smooth union (each lump's height pressed by `height`)
    const distance = (p: Vector3) => {
        let d = Infinity;
        for (const lump of lumps) d = smoothMin(d, Math.hypot(p.x - lump.x, p.y - lump.y, p.z / height) - lump.r, BODY_BLEND);
        return d;
    };
    // the hexes' spread: its main direction (u) and across it (v), and the ellipsoid's half-axes along them
    let xx = 0, yy = 0, xy = 0;
    for (const l of lumps) { xx += l.x * l.x; yy += l.y * l.y; xy += l.x * l.y; }
    const angle = 0.5 * Math.atan2(2 * xy, xx - yy);
    const u = new Vector3(Math.cos(angle), Math.sin(angle), 0), v = new Vector3(-Math.sin(angle), Math.cos(angle), 0);
    const along = (axis: Vector3) => Math.max(...lumps.map((l) => Math.abs(l.x * axis.x + l.y * axis.y))) + radius;
    const a = along(u), b = along(v), c = radius * height;
    const far = Math.max(a, b) * 1.5;
    const geometry = shape(segmentsFor(Math.max(a, b), look), (unit) => {
        const direction = u.clone().multiplyScalar(unit.x * a).addScaledVector(v, unit.y * b).add(new Vector3(0, 0, unit.z * c)).normalize();
        // out from the middle to where the union ends (it is star-shaped from there)
        let inside = 0, outside = far;
        for (let i = 0; i < 22; i++) {
            const mid = (inside + outside) / 2;
            if (distance(direction.clone().multiplyScalar(mid)) < 0) inside = mid; else outside = mid;
        }
        return direction.multiplyScalar((inside + outside) / 2);
    }, radius * 0.55, random, look);
    geometry.translate(centre.x, centre.y, 0);
    return geometry;
}

/**
 * A moon: a ball over its hexes (as wide as they reach, times the look's size), round - the look's elongation and
 * big height do not apply - with the lumps and craters of a rock MOON_FEATURE of its radius.
 */
function moonGeometry(hexes: readonly { x: number; y: number }[], random: () => number, look: AsteroidSettings): BufferGeometry {
    const centre = hexes.reduce((sum, h) => ({ x: sum.x + h.x / hexes.length, y: sum.y + h.y / hexes.length }), { x: 0, y: 0 });
    const reach = Math.max(...hexes.map((h) => Math.hypot(h.x - centre.x, h.y - centre.y)));
    const radius = (reach + MOON_EDGE) * look.size;
    const geometry = shape(segmentsFor(radius, look), (unit) => unit.clone().multiplyScalar(radius), radius * MOON_FEATURE, random, look);
    geometry.translate(centre.x, centre.y, 0);
    return geometry;
}
/** A moon reaches this far past its outer hexes' centres (game units: about half a hex), and its features' scale. */
const MOON_EDGE = 40;
const MOON_FEATURE = 0.3;

/** How many parts an edge of the ball is split into (IcosahedronGeometry's detail), by the shape's longest half-axis. */
function segmentsFor(radius: number, look: AsteroidSettings): number {
    return Math.round(Math.min(40, Math.max(2, 3 + radius * 0.3 * look.detail)));
}

/**
 * A shape: the ball's points placed by `place` (its base surface), then each pushed along the surface's normal by
 * the lumps (noise) and craters there - both in game units over the surface, so they spread evenly whatever the
 * shape. `scale` sets their size (game units: a rock's radius). Shaded in vertex colours: darker in the craters
 * and hollows, lighter on the lumps; the finer grain is the material's (rockMaterial).
 */
function shape(segments: number, place: (unit: Vector3) => Vector3, scale: number, random: () => number, look: AsteroidSettings): BufferGeometry {
    let geometry: BufferGeometry = new IcosahedronGeometry(1, segments);
    geometry.deleteAttribute('normal');
    geometry.deleteAttribute('uv');
    geometry = mergeVertices(geometry);
    const position = geometry.getAttribute('position') as BufferAttribute;
    const point = new Vector3();
    for (let i = 0; i < position.count; i++) {
        point.fromBufferAttribute(position, i).normalize();
        const placed = place(point);
        position.setXYZ(i, placed.x, placed.y, placed.z);
    }
    geometry.computeVertexNormals();
    const normal = geometry.getAttribute('normal') as BufferAttribute;
    const base = Array.from({ length: position.count }, (_, i) => new Vector3().fromBufferAttribute(position, i));

    // craters: centred on the surface, as many as its size warrants
    let area = 0;
    const index = geometry.getIndex()!;
    for (let i = 0; i < index.count; i += 3) {
        const p0 = base[index.getX(i)]!, p1 = base[index.getX(i + 1)]!, p2 = base[index.getX(i + 2)]!;
        area += p1.clone().sub(p0).cross(p2.clone().sub(p0)).length() / 2;
    }
    const count = Math.round(look.craters * MathClamp(Math.sqrt(area / CRATER_AREA), 0.3, 6));
    const craters = Array.from({ length: count }, () => {
        const size = look.craterSize * scale * (0.3 + 0.7 * Math.pow(random(), 2));
        return { centre: base[Math.floor(random() * base.length)]!, size, depth: look.craterDepth * size };
    });
    const offset = new Vector3(random() * 100, random() * 100, random() * 100);
    const frequency = look.lumpiness / scale;

    const colours = new Float32Array(position.count * 3);
    const n = new Vector3();
    for (let i = 0; i < position.count; i++) {
        const p = base[i]!;
        let push = look.bumps * scale * (fbm(p.clone().multiplyScalar(frequency).add(offset)) - 0.5) * 2;
        let crater = 0;
        for (const c of craters) {
            const t = p.distanceTo(c.centre) / c.size;
            if (t > 2) continue;
            // the bowl, and a raised rim round it
            push += (t < 1 ? c.depth * (t * t - 1) : 0) + 0.3 * c.depth * Math.exp(-(((t - 1) / 0.28) ** 2));
            if (t < 1) crater = Math.max(crater, 1 - t * t);
        }
        n.fromBufferAttribute(normal, i);
        position.setXYZ(i, p.x + n.x * push, p.y + n.y * push, p.z + n.z * push);
        const shade = MathClamp(0.78 + (push / scale) * 1.1 - crater * 0.28, 0.4, 1.1);
        colours[i * 3] = colours[i * 3 + 1] = colours[i * 3 + 2] = shade;
    }
    geometry.setAttribute('color', new BufferAttribute(colours, 3));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
}

// ---- the rock grain: the fine detail, in the shader -------------------------------------------------------

/**
 * The rocks' material: the look's colour over the vertex shading, and a fine grain the mesh does not carry - ridged
 * noise over the model's own position (game units), bump-mapped per pixel (its slopes from the screen-space
 * derivatives, as three's bump map) and darkening the hollows. Its octaves fade as they get finer than a pixel.
 * Joined to the cavity patch through userData.patchShader (modelCavity.ts patchCavity).
 */
function rockMaterial(look: AsteroidSettings): MeshStandardMaterial {
    const material = new MeshStandardMaterial({ color: new Color(look.colour), vertexColors: true, roughness: 0.95, metalness: 0 });
    const uniforms = { rockGrain: { value: look.grain }, rockGrainScale: { value: look.grainScale } };
    material.userData.patchKey = 'rock';
    material.userData.patchShader = (shader: { uniforms: Record<string, unknown>; vertexShader: string; fragmentShader: string }) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vRockPos;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRockPos = transformed;');
        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\n' + ROCK_DECLARATIONS)
            .replace('#include <color_fragment>', '#include <color_fragment>\n' + ROCK_COLOUR)
            .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + ROCK_NORMAL);
    };
    return material;
}

const ROCK_DECLARATIONS = /* glsl */ `
varying vec3 vRockPos;
uniform float rockGrain;
uniform float rockGrainScale;
float rockHash(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
}
float rockNoise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
        mix(mix(rockHash(i), rockHash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(rockHash(i + vec3(0.0, 1.0, 0.0)), rockHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
        mix(mix(rockHash(i + vec3(0.0, 0.0, 1.0)), rockHash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(rockHash(i + vec3(0.0, 1.0, 1.0)), rockHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
        f.z);
}
// ridged octaves (sharp crests, as broken rock), each faded out once finer than a pixel
float rockHeight(vec3 p, float footprint) {
    float h = 0.0;
    float a = 0.5;
    float s = 1.0;
    for (int i = 0; i < 5; i++) {
        float fade = 1.0 - smoothstep(0.25, 0.6, footprint * s);
        float n = rockNoise(p * s + float(i) * 17.3);
        h += a * fade * (1.0 - abs(n * 2.0 - 1.0));
        s *= 2.07;
        a *= 0.5;
    }
    return h;
}
`;

const ROCK_COLOUR = /* glsl */ `
vec3 rockP = vRockPos * rockGrainScale;
float rockH = rockHeight(rockP, length(fwidth(rockP)));
diffuseColor.rgb *= 0.78 + 0.45 * rockH;
`;

const ROCK_NORMAL = /* glsl */ `
{
    // the grain's height (game units) as a bump: view units per game unit from the derivatives
    vec3 rockSx = dFdx(-vViewPosition);
    vec3 rockSy = dFdy(-vViewPosition);
    float rockUnits = (length(rockSx) + length(rockSy)) / max(length(dFdx(vRockPos)) + length(dFdy(vRockPos)), 1e-6);
    vec3 rockR1 = cross(rockSy, normal);
    vec3 rockR2 = cross(normal, rockSx);
    float rockDet = dot(rockSx, rockR1) * faceDirection;
    vec2 rockDh = vec2(dFdx(rockH), dFdy(rockH)) * rockGrain * rockUnits;
    vec3 rockGrad = sign(rockDet) * (rockDh.x * rockR1 + rockDh.y * rockR2);
    normal = normalize(abs(rockDet) * normal - rockGrad);
}
`;

// ---- noise -------------------------------------------------------------------------------------------------

/** A seeded random number source (mulberry32), 0..1. */
export function seeded(seed: number): () => number {
    let a = (Math.floor(seed) ^ 0x9e3779b9) >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const hash = (x: number, y: number, z: number): number => {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Smooth 3D value noise, 0..1. */
function noise(p: Vector3): number {
    const xi = Math.floor(p.x), yi = Math.floor(p.y), zi = Math.floor(p.z);
    const fx = p.x - xi, fy = p.y - yi, fz = p.z - zi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
    const corner = (dx: number, dy: number, dz: number) => hash(xi + dx, yi + dy, zi + dz);
    const x00 = lerp(corner(0, 0, 0), corner(1, 0, 0), u), x10 = lerp(corner(0, 1, 0), corner(1, 1, 0), u);
    const x01 = lerp(corner(0, 0, 1), corner(1, 0, 1), u), x11 = lerp(corner(0, 1, 1), corner(1, 1, 1), u);
    return lerp(lerp(x00, x10, v), lerp(x01, x11, v), w);
}

/** Five octaves of noise, 0..1. */
function fbm(p: Vector3): number {
    let sum = 0, amplitude = 0.5, total = 0;
    const q = p.clone();
    for (let i = 0; i < 5; i++) {
        sum += noise(q) * amplitude;
        total += amplitude;
        q.multiplyScalar(2.03);
        amplitude *= 0.5;
    }
    return sum / total;
}

function smoothMin(a: number, b: number, k: number): number {
    if (!Number.isFinite(a)) return b;
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const MathClamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));
