// 3D view: a pearlescent hull (the Minbari's): a material made pearl by its ship class's settings (img/3d/ships.json
// "pearl", by material name; the ship editor's material window, editor/pearlFields.ts).
//
// Two layers, each with its own strength:
// - iridescence: three's thin-film layer (MeshPhysicalMaterial), the hull's highlights and reflections shifting
//   colour with the angle, as on a soap bubble; the film's thickness varied over the hull by a slow 3D noise in
//   the model's own space (no UVs, no texture), so the shift breaks into mother-of-pearl swirls;
// - blotches: organic spots, as the soot (modelDamage.ts) is made: a 3D noise in the model's own space, cut off at a
//   threshold so only its peaks show, soft-edged; a colour of their own and a little matter than the hull;
//   Each ship's blotches lie differently: the noise moved by its seed (seedPearls: as the camo's, its name, else its
//   id, else its class's name), the same in every game it has that name in;
// - nose: a darker colour from the nose (the model's +Y end) fading out toward the tail, its edge bent by the swirls;
// - tint: a stylised sheen over the diffuse colour, its hue running round a blue - teal - violet palette with the
//   angle to the camera and the same swirls. Seen at any light: the scene's environment is too dim (shipModels3D
//   ENVIRONMENT_INTENSITY) for the thin film alone to read at game zoom.
import { hashUnit } from './modelCamo';
import { patchCavity } from './modelCavity';
import { Box3, Color, MeshPhysicalMaterial, MeshStandardMaterial, Vector3, Vector4, type Material, type Mesh, type Object3D } from 'three';


/** One layer of organic spots: their colour, size (spots along the ship's longest side), cover (0..1: how much of
 *  the hull), edge softness (0..0.3) and strength (0..1). Each layer has its own noise: where they overlap, darker. */
export interface Blotches { colour: string; size: number; cover: number; softness: number; strength: number }

export interface PearlSettings {
    /** Thin-film strength, 0..1. */
    iridescence: number;
    /** The film's thickness range (nm): the colours it runs through. */
    thickness: readonly [number, number];
    /** The stylised sheen's strength, 0..1. */
    tint: number;
    /** Swirls along the model's longest side. */
    swirls: number;
    /** The hull's roughness under the film (lower: sharper, brighter highlights). */
    roughness: number;
    /** How much brighter than the scene's own (dim) environment its reflections are: what the film colours. */
    reflections: number;
    /** A darker colour from the nose (+Y), fading out over `length` of the ship (0..1) toward the tail; strength 0..1. */
    nose: { colour: string; length: number; strength: number } | null;
    /** Organic spots: their colour, size (spots along the ship's longest side), cover (0..1: how much of the hull),
     *  edge softness (0..0.3) and strength (0..1). */
    blotches: readonly Blotches[];
}

/**
 * A level's own pearl fields (img/3d/ships.json "pearl" by material name: a class's entry, a faction's in
 * "_factions"), each left out taking the level under it (a class: its faction's; a faction: PEARL_DEFAULTS). The
 * blotch layers' fields by layer index ("0".."3"), each field on its own.
 */
export interface PearlOverrides {
    on?: boolean; iridescence?: number; filmMin?: number; filmMax?: number; tint?: number; swirls?: number; roughness?: number;
    reflections?: number; nose?: boolean; noseColour?: string; noseLength?: number; noseStrength?: number; layers?: number;
    blotches?: Record<string, Partial<Blotches>>;
}
/** Every field, as they apply. */
export type PearlFields = Required<Omit<PearlOverrides, 'blotches'>> & { blotches: Blotches[] };
export type PearlField = Exclude<keyof PearlOverrides, 'blotches'>;
export type BlotchField = keyof Blotches;

/** The material default: what a field no level sets is. Off: a material is pearl only where a level turns it on. */
export const PEARL_DEFAULTS: Required<Omit<PearlOverrides, 'blotches'>> = {
    on: false, iridescence: 1, filmMin: 250, filmMax: 900, tint: 0.55, swirls: 3, roughness: 0.25, reflections: 6,
    nose: true, noseColour: '#0a1450', noseLength: 0.45, noseStrength: 0.9, layers: 1
};
/** Each blotch layer's default. */
export const BLOTCH_DEFAULTS: Blotches = { colour: '#1a1d5e', size: 14, cover: 0.5, softness: 0.06, strength: 0.45 };

/** Most blotch layers a material may have. */
export const MAX_BLOTCH_LAYERS = 4;

/** Each number's range, as ships.json may hold it (and ShipEditorSaving.php checks). */
export const PEARL_LIMITS = {
    iridescence: [0, 1], filmMin: [0, 2000], filmMax: [0, 2000], tint: [0, 1], swirls: [0.1, 50], roughness: [0, 1], reflections: [0, 50],
    noseLength: [0, 1], noseStrength: [0, 1], layers: [0, MAX_BLOTCH_LAYERS], size: [0.1, 200], cover: [0, 1], softness: [0, 0.5], strength: [0, 1]
} as const satisfies Record<string, readonly [number, number]>;

const HEX = /^#[0-9a-f]{6}$/i;
const inRange = (value: unknown, [min, max]: readonly [number, number]): value is number =>
    typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const NUMBER_FIELDS = ['iridescence', 'filmMin', 'filmMax', 'tint', 'swirls', 'roughness', 'reflections', 'noseLength', 'noseStrength'] as const;

/** A level's well-formed fields (a copy; colours lower case); a bad field is left out. */
export function parsePearlOverrides(given: unknown): PearlOverrides {
    const out: PearlOverrides = {};
    if (!given || typeof given !== 'object' || Array.isArray(given)) return out;
    const g = given as Record<string, unknown>;
    if (typeof g.on === 'boolean') out.on = g.on;
    if (typeof g.nose === 'boolean') out.nose = g.nose;
    if (typeof g.noseColour === 'string' && HEX.test(g.noseColour)) out.noseColour = g.noseColour.toLowerCase();
    for (const field of NUMBER_FIELDS) if (inRange(g[field], PEARL_LIMITS[field])) out[field] = g[field];
    if (Number.isInteger(g.layers) && inRange(g.layers, PEARL_LIMITS.layers)) out.layers = g.layers;
    if (g.blotches && typeof g.blotches === 'object' && !Array.isArray(g.blotches)) {
        const blotches: Record<string, Partial<Blotches>> = {};
        for (const [index, fields] of Object.entries(g.blotches as Record<string, unknown>)) {
            if (!/^[0-3]$/.test(index) || !fields || typeof fields !== 'object') continue;
            const f = fields as Record<string, unknown>, layer: Partial<Blotches> = {};
            if (typeof f.colour === 'string' && HEX.test(f.colour)) layer.colour = f.colour.toLowerCase();
            for (const field of ['size', 'cover', 'softness', 'strength'] as const) if (inRange(f[field], PEARL_LIMITS[field])) layer[field] = f[field];
            if (Object.keys(layer).length) blotches[index] = layer;
        }
        if (Object.keys(blotches).length) out.blotches = blotches;
    }
    return out;
}

/** A level's materials' fields, by material name (none left empty). */
export function parsePearls(given: unknown): Record<string, PearlOverrides> {
    const out: Record<string, PearlOverrides> = {};
    if (!given || typeof given !== 'object' || Array.isArray(given)) return out;
    for (const [name, fields] of Object.entries(given as Record<string, unknown>)) {
        const pearl = parsePearlOverrides(fields);
        if (name && Object.keys(pearl).length) out[name] = pearl;
    }
    return out;
}

/** The fields as they apply: own over under over the defaults (each blotch layer's fields too). */
export function resolvePearlFields(under: PearlOverrides | undefined, own: PearlOverrides | undefined): PearlFields {
    const { blotches: _u, ...underFields } = under ?? {};
    const { blotches: _o, ...ownFields } = own ?? {};
    const fields = { ...PEARL_DEFAULTS, ...underFields, ...ownFields };
    const blotches = Array.from({ length: fields.layers }, (_, i) =>
        ({ ...BLOTCH_DEFAULTS, ...under?.blotches?.[String(i)], ...own?.blotches?.[String(i)] }));
    return { ...fields, blotches };
}

/** The settings the material is drawn with; null: not pearl. */
export function resolvePearl(under: PearlOverrides | undefined, own: PearlOverrides | undefined): PearlSettings | null {
    const f = resolvePearlFields(under, own);
    if (!f.on) return null;
    return {
        iridescence: f.iridescence, thickness: [f.filmMin, f.filmMax], tint: f.tint, swirls: f.swirls, roughness: f.roughness,
        reflections: f.reflections, nose: f.nose ? { colour: f.noseColour, length: f.noseLength, strength: f.noseStrength } : null,
        blotches: f.blotches
    };
}

/** What a change of the settings needs a new model for: which materials are pearl, their blotch layers (compiled in). */
export function pearlShapeKey(pearl: Readonly<Record<string, PearlSettings>> | undefined): string {
    return Object.entries(pearl ?? {}).sort(([a], [b]) => (a < b ? -1 : 1)).map(([name, p]) => name + ':' + p.blotches.length).join('|');
}

const PEARL_VERTEX_DECLARATIONS = /* glsl */ `
varying vec3 vPearlPosition;
`;
const PEARL_VERTEX = /* glsl */ `
vPearlPosition = position;
`;
const PEARL_NOISE = /* glsl */ `
float pearlHash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float pearlValue(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(pearlHash(i), pearlHash(i + vec3(1, 0, 0)), f.x), mix(pearlHash(i + vec3(0, 1, 0)), pearlHash(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(pearlHash(i + vec3(0, 0, 1)), pearlHash(i + vec3(1, 0, 1)), f.x), mix(pearlHash(i + vec3(0, 1, 1)), pearlHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// soft swirls: fBm of value noise, its lookup bent by another (domain warp)
float pearlSwirl(vec3 p) {
    vec3 q = p + 1.7 * vec3(pearlValue(p + 3.1), pearlValue(p + 7.4), pearlValue(p + 1.3));
    return 0.55 * pearlValue(q) + 0.3 * pearlValue(q * 2.1) + 0.15 * pearlValue(q * 4.3);
}
// the blotches' noise: fBm, bent a little so the spots are lumpy, not round; peaks about 0.7, mean about 0.5
float pearlBlotchNoise(vec3 p) {
    p += 41.7; // away from the swirls' noise
    vec3 q = p + 0.6 * vec3(pearlValue(p * 0.5 + 9.2), pearlValue(p * 0.5 + 2.8), pearlValue(p * 0.5 + 5.5));
    return 0.6 * pearlValue(q) + 0.28 * pearlValue(q * 2.3) + 0.12 * pearlValue(q * 5.1);
}
// one blotch layer's spot (0..its strength); b: frequency (per model unit), threshold, softness, strength; offset:
// the ship's own place in the noise (its seed)
float pearlBlotchSpot(vec3 position, vec4 b, int layer, vec3 offset) {
    return b.w * smoothstep(b.y - b.z, b.y + b.z, pearlBlotchNoise(position * b.x + offset + float(layer) * 37.3));
}
`;
const PEARL_DECLARATIONS = /* glsl */ `
varying vec3 vPearlPosition;
uniform float pearlFrequency;
uniform float pearlTint;
uniform vec2 pearlThickness;
uniform vec3 pearlNoseColour;
uniform vec3 pearlNose; // the nose's y, the fade's length (model units), the strength
uniform vec3 pearlOffset; // the ship's blotches' place in the noise (seedPearls)
#if PEARL_BLOTCH_LAYERS > 0
uniform vec3 pearlBlotchColour[PEARL_BLOTCH_LAYERS];
uniform vec4 pearlBlotch[PEARL_BLOTCH_LAYERS];
#endif
` + PEARL_NOISE + /* glsl */ `
// blue - teal - violet round the circle (a cosine palette)
vec3 pearlPalette(float t) {
    return vec3(0.55, 0.62, 0.82) + vec3(0.25, 0.22, 0.18) * cos(6.28318 * (t + vec3(0.62, 0.42, 0.22)));
}
`;
// after three's own (lights_physical_fragment): the material struct is filled, the lights not yet added
const PEARL_APPLY = /* glsl */ `
{
    float swirl = pearlSwirl(vPearlPosition * pearlFrequency);
    // the nose's darker colour, fading toward the tail: 1 at the nose, 0 at the fade's end (its edge bent by the swirls)
    float along = (pearlNose.x - vPearlPosition.y) / max(pearlNose.y, 1e-6) + (swirl - 0.5) * 0.25;
    float nose = pearlNose.z * (1.0 - smoothstep(0.0, 1.0, along));
    #ifdef USE_IRIDESCENCE
        material.iridescenceThickness = mix(pearlThickness.x, pearlThickness.y, swirl);
        material.iridescence *= 1.0 - 0.6 * nose; // the dark nose shimmers less: its film would wash it out
    #endif
    float facing = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
    vec3 sheen = pearlPalette(swirl * 0.8 + (1.0 - facing) * 0.9);
    float light = dot(material.diffuseColor, vec3(0.2126, 0.7152, 0.0722));
    material.diffuseColor = mix(material.diffuseColor, sheen * max(light, 0.08) * 2.2, pearlTint);
    // the blotches, layer over layer (each its own noise, moved away from the others): the noise's peaks over the
    // threshold, soft-edged; a little matte. Where layers overlap the colour goes on twice: darker
    #if PEARL_BLOTCH_LAYERS > 0
    for (int i = 0; i < PEARL_BLOTCH_LAYERS; i++) {
        float spot = pearlBlotchSpot(vPearlPosition, pearlBlotch[i], i, pearlOffset);
        material.diffuseColor = mix(material.diffuseColor, pearlBlotchColour[i], spot);
        material.roughness = mix(material.roughness, min(material.roughness + 0.3, 1.0), spot);
    }
    #endif
    // last, so the sheen does not lift it back toward grey-blue
    material.diffuseColor = mix(material.diffuseColor, pearlNoseColour, nose);
    // what three (r187) lights the diffuse with: set from the colour before this patch, so set again
    material.diffuseContribution = material.diffuseColor * (1.0 - metalnessFactor);
}
`;

interface PearlState {
    uniforms: {
        pearlFrequency: { value: number }; pearlTint: { value: number }; pearlThickness: { value: number[] };
        pearlNoseColour: { value: Color }; pearlNose: { value: number[] };
        pearlBlotchColour: { value: Color[] }; pearlBlotch: { value: Vector4[] };
    };
    /** The blotch layers it was made with (compiled in). */
    layers: number;
    /** The mesh's own extent (its nose: +Y) and the whole model's longest side (the noise's scale). */
    bounds: Box3;
    size: number;
}
/** Each pearl material's uniforms, by its userData.pearlId (a number: userData goes through JSON when copied). */
const pearlStates = new Map<number, PearlState>();
let nextPearlId = 1;

/** Sets a pearl material's fields and its uniforms from the settings (the same blotch layer count as it was made with). */
function setPearl(material: MeshPhysicalMaterial, state: PearlState, settings: PearlSettings): void {
    const { uniforms, bounds, size } = state;
    const nose = settings.nose;
    material.iridescence = settings.iridescence;
    material.iridescenceThicknessMinimum = settings.thickness[0];
    material.iridescenceThicknessMaximum = settings.thickness[1];
    material.roughness = settings.roughness;
    material.envMapIntensity = settings.reflections;
    uniforms.pearlFrequency.value = settings.swirls / Math.max(size, 1e-6);
    uniforms.pearlTint.value = settings.tint;
    uniforms.pearlThickness.value = [settings.thickness[0], settings.thickness[1]];
    // the colour as the shader works in it (linear), as the material's own
    uniforms.pearlNoseColour.value.set(nose?.colour ?? '#000000');
    uniforms.pearlNose.value = [bounds.max.y, (nose?.length ?? 1) * (bounds.max.y - bounds.min.y), nose?.strength ?? 0];
    settings.blotches.forEach((b, i) => {
        (uniforms.pearlBlotchColour.value[i] ??= new Color()).set(b.colour);
        // cover 0..1 -> the threshold: over the noise's peaks (0.75: none) down to well under its mean (0.25: nearly all)
        (uniforms.pearlBlotch.value[i] ??= new Vector4()).set(b.size / Math.max(size, 1e-6), 0.75 - 0.5 * b.cover, b.softness, b.strength);
    });
}

/**
 * The model's material as a pearl one (before patchCavity, which runs its userData.patchShader first): a
 * MeshPhysicalMaterial copy of it (three's thin film needs one) with the swirl patch. bounds: the mesh's own extent:
 * where its nose (+Y) is. size: the whole model's longest side (its vertices' units): the swirls' and blotches'
 * scale, alike on every part of the ship.
 */
function pearlMaterial(base: Material, settings: PearlSettings, bounds: Box3, size: number): Material {
    if (!(base instanceof MeshStandardMaterial)) return base;
    const layers = settings.blotches.length;
    const pearl = new MeshPhysicalMaterial();
    MeshStandardMaterial.prototype.copy.call(pearl, base); // its own fields keep their defaults
    pearl.defines = { STANDARD: '', PHYSICAL: '' }; // the copy set a standard material's
    pearl.name = base.name;
    pearl.iridescenceIOR = 1.3;
    const state: PearlState = {
        uniforms: {
            pearlFrequency: { value: 0 }, pearlTint: { value: 0 }, pearlThickness: { value: [0, 0] },
            pearlNoseColour: { value: new Color() }, pearlNose: { value: [0, 1, 0] },
            pearlBlotchColour: { value: [] }, pearlBlotch: { value: [] }
        },
        layers, bounds: bounds.clone(), size
    };
    setPearl(pearl, state, settings);
    const id = nextPearlId++;
    pearlStates.set(id, state);
    pearl.userData.pearlId = id;
    pearl.userData.patchShader = pearlPatch(layers, { ...state.uniforms, pearlOffset: { value: new Vector3() } });
    pearl.userData.patchKey = `pearl-${layers}`; // the layer count is compiled in
    return pearl;
}

type ShaderLike = { uniforms: Record<string, unknown>; vertexShader: string; fragmentShader: string };

/** The pearl patch (userData.patchShader, run by patchCavity), with these uniforms. */
function pearlPatch(layers: number, uniforms: Record<string, unknown>): (shader: ShaderLike) => void {
    return (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
            .replace('void main() {', PEARL_VERTEX_DECLARATIONS + '\nvoid main() {')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + PEARL_VERTEX);
        shader.fragmentShader = shader.fragmentShader
            .replace('void main() {', `#define PEARL_BLOTCH_LAYERS ${layers}\n` + PEARL_DECLARATIONS + '\nvoid main() {')
            .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n' + PEARL_APPLY);
    };
}

/**
 * A ship's own pearl materials (call on its holder once built, before any other copy of its materials: the damage's,
 * the fade's), sharing the class's settings, and their blotches moved by the seed (camoSeed: the ship's name, else id,
 * else class). Again with another seed: moved there (the materials already its own).
 */
export function seedPearls(holder: Object3D, seed: string): void {
    let offset = holder.userData.pearlOffset as { value: Vector3 } | undefined;
    if (!offset) {
        const own = offset = { value: new Vector3() };
        holder.userData.pearlOffset = own;
        const copies = new Map<Material, Material>();
        const copyOf = (m: Material) => {
            const state = pearlStates.get(m.userData.pearlId as number);
            if (!state) return m;
            let copy = copies.get(m);
            if (!copy) {
                copy = m.clone();
                copy.userData.cavity = false; // a clone keeps the flag, not the patch
                // and its userData through JSON: the side colour's uniform (modelOverlay.ts) a plain object, not a Color
                if (m.userData.overlayColour) copy.userData.overlayColour = m.userData.overlayColour;
                copy.userData.patchShader = pearlPatch(state.layers, { ...state.uniforms, pearlOffset: own });
                patchCavity(copy);
                copies.set(m, copy);
            }
            return copy;
        };
        holder.traverse((object) => {
            const mesh = object as Mesh;
            if (mesh.isMesh) mesh.material = Array.isArray(mesh.material) ? mesh.material.map(copyOf) : copyOf(mesh.material);
        });
    }
    // far enough apart in the noise that two seeds share nothing
    offset.value.set(hashUnit(seed + '|x') * 1000, hashUnit(seed + '|y') * 1000, hashUnit(seed + '|z') * 1000);
}

const materialsOf = (mesh: Mesh): Material[] => (Array.isArray(mesh.material) ? mesh.material : [mesh.material]);

/**
 * Makes the model's materials named in pearl pearl ones: each mesh's its own (its nose is its own +Y end). Call on
 * the class's own copy of the model, before its colours and its patches.
 */
export function applyPearl(model: Object3D, pearl: Readonly<Record<string, PearlSettings>>): void {
    if (!Object.keys(pearl).length) return;
    const size = Math.max(...new Box3().setFromObject(model).getSize(new Vector3()).toArray());
    model.traverse((object) => {
        const mesh = object as Mesh;
        if (!mesh.isMesh) return;
        const swap = (m: Material) => {
            const settings = pearl[m.name];
            if (!settings) return m;
            if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
            return pearlMaterial(m, settings, mesh.geometry.boundingBox!, size);
        };
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
    });
}

/** Sets the model's pearl materials (and their copies: the fade's, the camo's) to the settings, in place. */
export function updatePearls(model: Object3D, pearl: Readonly<Record<string, PearlSettings>>): void {
    model.traverse((object) => {
        const mesh = object as Mesh;
        if (!mesh.isMesh) return;
        for (const m of materialsOf(mesh)) {
            const state = pearlStates.get(m.userData.pearlId as number);
            const settings = pearl[m.name];
            if (state && settings && m instanceof MeshPhysicalMaterial && settings.blotches.length === state.uniforms.pearlBlotch.value.length) {
                setPearl(m, state, settings);
            }
        }
    });
}
