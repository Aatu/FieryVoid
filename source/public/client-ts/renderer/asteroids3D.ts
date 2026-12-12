// Procedural 3D asteroids for the terrain classes (no model files): each rock a subdivided ball pushed in and out
// by seeded noise, with bowl-and-rim craters, its shade in vertex colours. Built per unit, seeded by its id, so
// every player sees the same rocks on every load.
//
// - Kinds (ASTEROID_CLASSES): a meteor swarm (many tiny rocks), small / medium / large fields (a few rocks in the
//   hex) and the multi-hex asteroids: one long body lying over the unit's hexes (given in its own frame).
// - The look (AsteroidSettings) is one shared set, tuned in the ship editor (editor/asteroidPanel.ts) and kept in
//   img/3d/ships.json's "_default" entry ("asteroids"); a change bumps asteroidLook.version, and the models rebuild.
// - Frame: game units, x along the unit's facing, z up; ShipModels3D places it as it does a fitted model (its fit 1).
import { BufferAttribute, BufferGeometry, Color, Group, IcosahedronGeometry, Mesh, MeshStandardMaterial, Vector3 } from 'three';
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
    /** How finely the rocks are built: a rock's ball is split into about 4 + radius / 2 * detail parts an edge. */
    detail: number;
}

export const DEFAULT_ASTEROIDS: AsteroidSettings = {
    bumps: 0.32, lumpiness: 2.4, craters: 7, craterSize: 0.32, craterDepth: 0.3, rocks: 1, size: 1, elongation: 0.35,
    colour: '#6b6560', detail: 1
};

/** Each setting's range (and step) - the editor's sliders, and the server's check (ShipEditorSaving ASTEROID_LIMITS). */
export const ASTEROID_LIMITS: Record<Exclude<keyof AsteroidSettings, 'colour'>, [number, number, number]> = {
    bumps: [0, 0.6, 0.01], lumpiness: [0.3, 5, 0.05], craters: [0, 20, 1], craterSize: [0.05, 0.8, 0.01], craterDepth: [0, 0.6, 0.01],
    rocks: [0.2, 3, 0.05], size: [0.3, 3, 0.05], elongation: [0, 0.8, 0.01], detail: [0.3, 2, 0.05]
};

/** The look in use: the defaults until ships.json's are in (shipModelCatalog), or the editor changes them. */
export const asteroidLook = { settings: { ...DEFAULT_ASTEROIDS } as AsteroidSettings, version: 0 };

/** Takes a look (well-formed values only; the rest kept) and has every asteroid rebuilt. */
export function setAsteroidLook(given: Partial<AsteroidSettings> | null | undefined): void {
    asteroidLook.settings = { ...asteroidLook.settings, ...parseAsteroids(given) };
    asteroidLook.version++;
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

export type AsteroidKind = 'swarm' | 'small' | 'medium' | 'large' | 'body';

/** The terrain classes drawn as procedural asteroids, by kind (shipModelCatalog gives each a built-in entry). */
export const ASTEROID_CLASSES: Record<string, AsteroidKind> = {
    MeteorSwarm: 'swarm',
    asteroidSNew: 'small', asteroidS: 'small',
    asteroidMNew: 'medium', asteroidM: 'medium',
    asteroidLNew: 'large', asteroidL: 'large',
    asteroidTwoHex: 'body', asteroidThreeHex: 'body'
};

/** The model path of a kind (ShipModelEntry.model): not a file, ShipModels3D builds it here. */
export const PROCEDURAL_PREFIX = 'procedural:';
export const asteroidPath = (kind: AsteroidKind): string => PROCEDURAL_PREFIX + 'asteroid-' + kind;
export function asteroidKindOf(path: string | undefined): AsteroidKind | null {
    const match = path?.match(/^procedural:asteroid-(swarm|small|medium|large|body)$/);
    return match ? match[1] as AsteroidKind : null;
}

/** A field's rocks: how many, and their radius range (game units; a hex is 50 from centre to corner). */
const FIELDS: Record<Exclude<AsteroidKind, 'body'>, { count: [number, number]; radius: [number, number]; spread: number }> = {
    swarm: { count: [26, 36], radius: [1.6, 4], spread: 40 },
    small: { count: [7, 10], radius: [3.5, 8], spread: 36 },
    medium: { count: [4, 6], radius: [6, 13], spread: 32 },
    large: { count: [2, 4], radius: [10, 20], spread: 26 }
};

/** The multi-hex body: each hex's lump (game units), and how smoothly they merge. */
const BODY_RADIUS = 46;
const BODY_BLEND = 90;
/** The body is flatter than it is long (its height against its width). */
const BODY_HEIGHT = 0.42;

/**
 * The asteroid model for a unit: seed (its id), kind, and for a body its hexes' centres in its own frame (x along
 * its facing; the first its own hex at 0, 0). A Group of meshes, centred on the unit, in game units.
 */
export function buildAsteroids(kind: AsteroidKind, seed: number, hexes: readonly { x: number; y: number }[] = [{ x: 0, y: 0 }],
    look: AsteroidSettings = asteroidLook.settings): Group {
    const random = seeded(seed);
    const group = new Group();
    const material = new MeshStandardMaterial({ color: new Color(look.colour), vertexColors: true, roughness: 0.95, metalness: 0 });
    if (kind === 'body') {
        group.add(new Mesh(bodyGeometry(hexes, random, look), material));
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
        const mesh = new Mesh(rockGeometry(radius, segmentsFor(radius, look), random, look), material);
        mesh.position.set(at.x, at.y, (random() - 0.5) * radius * 1.2);
        mesh.rotation.set(random() * Math.PI * 2, random() * Math.PI * 2, random() * Math.PI * 2);
        group.add(mesh);
    }
    group.name = 'asteroid';
    return group;
}

/** One rock: a ball of the radius, stretched, lumpy and cratered. */
function rockGeometry(radius: number, detail: number, random: () => number, look: AsteroidSettings): BufferGeometry {
    const stretch = new Vector3(1 + look.elongation * (random() * 2 - 1), 1 + look.elongation * (random() * 2 - 1), 1 + look.elongation * (random() * 2 - 1));
    const surface = surfaceOf(random, look, radius);
    return shape(detail, (direction) => {
        const ellipsoid = 1 / Math.sqrt((direction.x / stretch.x) ** 2 + (direction.y / stretch.y) ** 2 + (direction.z / stretch.z) ** 2);
        return ellipsoid * radius;
    }, surface, radius);
}

/** The multi-hex body: a smooth union of a lump per hex, flattened, then lumpy and cratered like a rock. */
function bodyGeometry(hexes: readonly { x: number; y: number }[], random: () => number, look: AsteroidSettings): BufferGeometry {
    const centre = hexes.reduce((sum, h) => ({ x: sum.x + h.x / hexes.length, y: sum.y + h.y / hexes.length }), { x: 0, y: 0 });
    const lumps = hexes.map((h) => ({ x: h.x - centre.x, y: h.y - centre.y, r: BODY_RADIUS * look.size * (0.85 + random() * 0.3) }));
    const height = BODY_HEIGHT * (1 + look.elongation * (random() - 0.5));
    // signed distance to the lumps' smooth union (the body's height pressed by `height`)
    const distance = (p: Vector3) => {
        let d = Infinity;
        for (const lump of lumps) {
            const own = Math.hypot(p.x - lump.x, p.y - lump.y, p.z / height) - lump.r;
            d = smoothMin(d, own, BODY_BLEND);
        }
        return d;
    };
    const size = Math.max(...lumps.map((l) => Math.hypot(l.x, l.y) + l.r));
    const surface = surfaceOf(random, look, size * 0.5, 2.2);
    const geometry = shape(segmentsFor(size * 0.6, look), (direction) => {
        // out from the middle to where the union ends (it is star-shaped from there)
        let inside = 0, outside = size * 1.5;
        for (let i = 0; i < 22; i++) {
            const mid = (inside + outside) / 2;
            if (distance(direction.clone().multiplyScalar(mid)) < 0) inside = mid; else outside = mid;
        }
        return (inside + outside) / 2;
    }, surface, size * 0.5);
    geometry.translate(centre.x, centre.y, 0);
    return geometry;
}

/** How many parts an edge of a rock's ball is split into (IcosahedronGeometry's detail: splits, not rounds). */
function segmentsFor(radius: number, look: AsteroidSettings): number {
    return Math.round(Math.min(48, Math.max(3, 4 + radius * 0.5 * look.detail)));
}

/** A surface's lumps and craters: the push (share of the base radius) at a direction, and how deep in a crater. */
interface Surface { push(direction: Vector3): { push: number; crater: number } }

function surfaceOf(random: () => number, look: AsteroidSettings, radius: number, craterScale = 1): Surface {
    const offset = new Vector3(random() * 100, random() * 100, random() * 100);
    const count = Math.round(look.craters * craterScale * Math.min(2.5, Math.max(0.3, radius / 10)));
    const craters = Array.from({ length: count }, () => ({
        centre: randomDirection(random),
        size: look.craterSize * (0.3 + 0.7 * Math.pow(random(), 2))
    }));
    return {
        push(direction) {
            const p = direction.clone().multiplyScalar(look.lumpiness).add(offset);
            let push = look.bumps * (fbm(p) - 0.5) * 2;
            let crater = 0;
            for (const c of craters) {
                const t = direction.distanceTo(c.centre) / c.size;
                if (t > 2) continue;
                const depth = look.craterDepth * c.size;
                // the bowl, and a raised rim round it
                const bowl = t < 1 ? depth * (t * t - 1) : 0;
                const rim = 0.3 * depth * Math.exp(-(((t - 1) / 0.28) ** 2));
                push += bowl + rim;
                if (t < 1) crater = Math.max(crater, 1 - t * t);
            }
            return { push, crater };
        }
    };
}

/**
 * A ball shaped by `radiusAt` (its distance out along each direction), the surface's push on top, shaded in vertex
 * colours: darker in the craters and the hollows, lighter on the lumps.
 */
function shape(detail: number, radiusAt: (direction: Vector3) => number, surface: Surface, baseRadius: number): BufferGeometry {
    let geometry: BufferGeometry = new IcosahedronGeometry(1, detail);
    geometry.deleteAttribute('normal');
    geometry.deleteAttribute('uv');
    geometry = mergeVertices(geometry);
    const position = geometry.getAttribute('position') as BufferAttribute;
    const colours = new Float32Array(position.count * 3);
    const direction = new Vector3();
    for (let i = 0; i < position.count; i++) {
        direction.fromBufferAttribute(position, i).normalize();
        const { push, crater } = surface.push(direction);
        const r = radiusAt(direction) + push * baseRadius;
        position.setXYZ(i, direction.x * r, direction.y * r, direction.z * r);
        // fine speckle: a grain finer than the lumps, so a big rock does not read as smooth clay
        const grain = noise(direction.clone().multiplyScalar(18 + baseRadius * 0.4)) - 0.5;
        const shade = MathClamp(0.74 + push * 1.1 - crater * 0.28 + grain * 0.22, 0.38, 1.1);
        colours[i * 3] = colours[i * 3 + 1] = colours[i * 3 + 2] = shade;
    }
    geometry.setAttribute('color', new BufferAttribute(colours, 3));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
}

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

function randomDirection(random: () => number): Vector3 {
    const z = random() * 2 - 1, angle = random() * Math.PI * 2, r = Math.sqrt(1 - z * z);
    return new Vector3(Math.cos(angle) * r, Math.sin(angle) * r, z);
}

function smoothMin(a: number, b: number, k: number): number {
    if (!Number.isFinite(a)) return b;
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const MathClamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));
