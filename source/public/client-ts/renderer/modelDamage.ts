// 3D view: battle damage on a ship's model, worked out in its shader (no UVs needed, so every model has it as it is).
//
// - Soot: a noise pattern over the hull, in the ship's own space (so it sticks to the hull as the ship moves),
//   turning the base colour near black and dulling the shine where it lies; only over the sections the ship has lost
//   (their structure at 0).
// - Sparks: small glowing spots on the hull over each lost section, in clusters of a few, an ember's glow with a bright flash now and then.
//   While a ship with sparks is in view the board keeps drawing (ShipModels3D.spinningInView).
//
// A section is placed by its structure block's arc (the game's, after any roll: ShipIcon), so any layout works: a
// Drazi's port and starboard, an HCV's fore and aft, a ship of more than five sections. Its middle bearing is the
// direction from the ship's centre, its spread the arc's, within SECTION_HALF_ARC.
//
// A damaged ship's materials are its own (ShipModels3D.coloured), each with uniforms of its own (wearUniformsOf);
// every copy of them (camo, symbols, texts, the fade) runs the same patch and so shares them. Fighters get none.
import {
    AddEquation, BufferAttribute, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, BufferGeometry, Matrix4, Points, ShaderMaterial, Triangle, Vector2, Vector3, Vector4,
    Group, type Box3, type Material, type Mesh, type Object3D, type Quaternion
} from 'three';
import { overlayAlpha } from './modelOverlay';
import { patchCavity } from './modelCavity';
import type { LostArc, ModelDamage } from './modelDamageState';

export type { LostArc, ModelDamage } from './modelDamageState';

/** The shared clock the sparks flicker and the embers drift by, seconds (ShipModels3D.sync). */
export const sparkTime = { value: 0 };

/** The most lost sections drawn (the shader's array). */
export const MAX_LOST_SECTIONS = 8;
/** How far either side of its middle bearing a section reaches, degrees: [narrowest, widest]. */
export const SECTION_HALF_ARC = [30, 60] as const;
/** The soot's cover over a lost section (roughly the share of it, 0..1). */
export const WEAR_SECTION_COVER = 0.6;
/** The soot's colour (linear): near black. */
export const SOOT_COLOUR = [0.012, 0.01, 0.008] as const;
/**
 * Embers in the soot's middle: an emissive glow (linear colour, times its strength) where the noise lies deeper than
 * EMBER_FROM under the soot's cut (the soot itself is full from 0.1 under it), fading in over EMBER_FADE.
 */
export const EMBER_COLOUR = [1.0, 0.32, 0.04] as const;
/**
 * The embers' heat, drifting: two noises move over the hull (EMBER_DRIFT: each one's size as blots along the ship,
 * and its speed, blots a second), their mix the heat - cold a dim red (EMBER_COLD), hot white (EMBER_HOT) and brighter
 * (EMBER_HEAT_BRIGHTNESS: brightness cold, hot, times the strength), EMBER_COLOUR between.
 */
export const EMBER_DRIFT = [[210, 2.5], [420, 4]] as const;
export const EMBER_COLD = [0.55, 0.04, 0.0] as const;
export const EMBER_HOT = [1.0, 0.95, 0.85] as const;
export const EMBER_HEAT_BRIGHTNESS = [0.3, 1.6] as const;
export const EMBER_STRENGTH = 1.0;
export const EMBER_FROM = 0.19;
export const EMBER_FADE = 0.08;
/** The embers' brightness in the bloom (modelBloom.ts: their glow spreading round them), times their colour. */
export const EMBER_BLOOM = 2;
/** Blots of soot along the ship's length. */
export const WEAR_FREQUENCY = 30;
/**
 * Fires on each lost section (SPARK_CLUSTERS_PER_SECTION: fewest, most; random per section): clusters of a few sparks each (SPARKS_PER_CLUSTER: fewest, most), a cluster's sparks
 * SPARK_SPREAD apart (share of the ship's length: from half that to all of it from the cluster's middle, so never
 * on top of each other), and a spark's size (share of the ship's length).
 */
export const SPARK_CLUSTERS_PER_SECTION = [6, 10] as const;
export const SPARKS_PER_CLUSTER = [4, 8] as const;
/** The fires (sparks) drawn at all: off for now (user, 2026-12-12); the soot and its embers stay. */
export const SPARKS_ON = false;
export const SPARK_SPREAD = 0.0045;
export const SPARK_SIZE = 0.035;

/** Uniforms one ship's patched materials share. */
export interface WearUniforms {
    modelWearSeed: { value: number };
    modelWearTime: { value: number };
    modelWearSections: { value: Vector4[] };
    modelWearToShip: { value: Matrix4 };
    /** The hull's half length (x) and half width (y), in lengths of the ship: sections are found in it stretched to a square. */
    modelWearHalf: { value: Vector2 };
}

const newWearUniforms = (): WearUniforms => ({
    modelWearSeed: { value: 0 },
    modelWearTime: sparkTime,
    // w 0: no section (a Vector4 starts at w 1)
    modelWearSections: { value: Array.from({ length: MAX_LOST_SECTIONS }, () => new Vector4(0, 0, 0, 0)) },
    modelWearToShip: { value: new Matrix4() },
    modelWearHalf: { value: new Vector2(0.5, 0.5) },
});
/** For every undamaged material: no wear. */
const NO_WEAR = newWearUniforms();
const wearOf = new WeakMap<Material, WearUniforms>();

/** The wear uniforms a patched material's shader gets (modelCavity.ts patchCavity). */
export function wearUniformsOf(material: Material): WearUniforms {
    return wearOf.get(material) ?? NO_WEAR;
}

/** Whether the damage shows at all (else the ship keeps its class's shared materials). */
export function damageShows(damage: ModelDamage | null | undefined): damage is ModelDamage {
    return Boolean(damage?.lost.length);
}

/** A key that changes when what the model shows of its damage does ('' for none). */
export function damageKey(damage: ModelDamage | null | undefined): string {
    if (!damageShows(damage)) return '';
    return '!' + damage.lost.map((arc) => Math.round(arc.start) + '-' + Math.round(arc.end)).join(',');
}

/** A section's middle (unit vector in the ship's frame: x the prow, y to port) and the cosine of its half spread. */
export function sectionDirection(arc: LostArc): { x: number; y: number; cosHalf: number } {
    const start = ((arc.start % 360) + 360) % 360;
    let end = ((arc.end % 360) + 360) % 360;
    if (end <= start) end += 360;
    const middle = ((start + end) / 2) * Math.PI / 180;
    const half = Math.min(Math.max((end - start) / 2, SECTION_HALF_ARC[0]), SECTION_HALF_ARC[1]) * Math.PI / 180;
    // a game bearing turns clockwise on the board, whose y is up: towards -y
    return { x: Math.cos(middle), y: -Math.sin(middle), cosHalf: Math.cos(half) };
}

/** A number 0..1 from text, always the same for the same text. */
function hashUnit(text: string): number {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
    return (h >>> 0) / 4294967296;
}

/** A seeded random 0..1 sequence (mulberry32). */
function randomFrom(seed: number): () => number {
    let a = Math.floor(seed * 4294967296) >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const materialsOf = (m: Material | Material[]): Material[] => (Array.isArray(m) ? m : [m]);

/**
 * How much a point (ship frame, lengths of the ship) lies over a lost section, 0..1 (as the shader works it out): its
 * direction from the middle with the hull stretched to a square (half: its half length and width), so on a long thin
 * hull a flank is its side's, not the bow's or the stern's.
 */
function overSection(x: number, y: number, half: Vector2, sections: readonly { x: number; y: number; cosHalf: number }[]): number {
    x /= half.x;
    y /= half.y;
    const r = Math.hypot(x, y);
    if (r < 1e-6) return 0;
    let most = 0;
    for (const s of sections) {
        const c = (x * s.x + y * s.y) / r;
        const inArc = Math.min(Math.max((c - (s.cosHalf - 0.15)) / 0.25, 0), 1);
        most = Math.max(most, inArc * Math.min(Math.max((r - 0.06) / 0.34, 0), 1));
    }
    return most;
}

/**
 * Gives a ship's model (its own materials: holder from fitModel) its damage: the soot's uniforms, kept in step with
 * where the ship is each frame, and its sparks. seed: the ship (its soot and sparks lie the same way every turn).
 */
export function applyDamage(holder: Object3D, damage: ModelDamage, seed: string, modelLength: number, spinNode?: string): void {
    const uniforms = newWearUniforms();
    uniforms.modelWearSeed.value = hashUnit(seed) * 97;
    const sections = damage.lost.slice(0, MAX_LOST_SECTIONS).map(sectionDirection);
    // the hull's half length and width (the .glb's frame: its nose along y), in lengths of the ship
    const size = (holder.userData.modelBox as Box3 | undefined)?.getSize(new Vector3());
    const half = uniforms.modelWearHalf.value;
    if (size) half.set(Math.max(size.y, 1e-6) / 2 / modelLength, Math.max(size.x, 1e-6) / 2 / modelLength);
    sections.forEach((s, i) => uniforms.modelWearSections.value[i]!.set(s.x, s.y, s.cosHalf, 1));
    const meshes: Mesh[] = [];
    holder.traverse((object) => {
        const mesh = object as Mesh;
        if (mesh.isMesh) meshes.push(mesh);
    });
    // the ship's frame: the prow along x, port along y, rolling with the hull (modelRoll.ts: the model's turn node,
    // fitModel's, rolls it), so soot and sparks stay on their side of it; in lengths of the ship
    const turn = holder.children[0] ?? holder;
    const frame = new Group();
    frame.name = 'damage frame';
    frame.rotation.z = Math.PI / 2; // undoes the turn's nose (+y) to +x
    turn.add(frame);
    const toShip = uniforms.modelWearToShip.value;
    const scale = new Matrix4().makeScale(1 / modelLength, 1 / modelLength, 1 / modelLength);
    const follow = () => { toShip.copy(frame.matrixWorld).invert().premultiply(scale); };
    // a spinning part (spinNode: the object shipModels3D's applySpin turns from its .glb rotation, spinBase) is measured
    // as if it did not turn, so its soot turns with it: materials and a ship-frame matrix of its own (three sends a
    // material's uniforms only when the material changes between draws)
    const node = spinNode ? turn.getObjectByName(spinNode) : undefined;
    const spinUniforms: WearUniforms = { ...uniforms, modelWearToShip: { value: new Matrix4() } };
    const unspun = new Matrix4();
    const spun = new Matrix4();
    const followSpin = () => {
        const base = (node!.userData.spinBase as Quaternion | undefined) ?? node!.quaternion;
        unspun.compose(node!.position, base, node!.scale);
        if (node!.parent) unspun.premultiply(node!.parent.matrixWorld);
        spinUniforms.modelWearToShip.value.copy(frame.matrixWorld).invert().premultiply(scale)
            .multiply(unspun).multiply(spun.copy(node!.matrixWorld).invert());
    };
    const spinCopies = new Map<Material, Material>();
    const spinCopy = (material: Material) => {
        let copy = spinCopies.get(material);
        if (!copy) {
            spinCopies.set(material, copy = material.clone());
            copy.userData.cavity = false; // a clone keeps the flag, not the patch
            copy.userData.patchShader = material.userData.patchShader; // its own patch (modelPearl.ts), a function JSON drops
            // and its userData through JSON: the side colour's uniform (modelOverlay.ts) a plain object, not a Color
            if (material.userData.overlayColour) copy.userData.overlayColour = material.userData.overlayColour;
            patchCavity(copy);
        }
        return copy;
    };
    for (const mesh of meshes) {
        const spins = node !== undefined && spinsWith(mesh, node);
        if (spins) mesh.material = Array.isArray(mesh.material) ? mesh.material.map(spinCopy) : spinCopy(mesh.material);
        const wear = spins ? spinUniforms : uniforms;
        for (const material of materialsOf(mesh.material)) wearOf.set(material, wear);
        // on the mesh too: whatever copy of the material it wears, the bloom finds its embers (modelBloom.ts)
        mesh.userData.wear = wear;
        mesh.onBeforeRender = spins ? followSpin : follow;
    }
    // the embers drift: the board keeps drawing while it is in view (ShipModels3D.sync)
    if (sections.length) holder.userData.damageAnimated = true;
    if (sections.length && SPARKS_ON) addSparks(holder, frame, meshes, sections, half, seed, modelLength);
}


/** Whether a mesh is the spinning node or under it. */
function spinsWith(mesh: Object3D, node: Object3D): boolean {
    for (let o: Object3D | null = mesh; o; o = o.parent) if (o === node) return true;
    return false;
}

const SPARK_VERTEX = /* glsl */ `
attribute float phase;
uniform float sparkSize;
uniform float sparkPixels;
uniform float sparkTime;
varying float vBright;
float sparkHash(float n) { return fract(sin(n) * 43758.5453); }
void main() {
    // an ember's slow glow, and now and then a flash that dies away
    float k = sparkTime * (1.5 + 2.5 * fract(phase * 7.13)) + phase * 10.0;
    float flash = step(0.6, sparkHash(floor(k) + phase * 31.0)) * pow(1.0 - fract(k), 3.0);
    vBright = 0.35 + 0.15 * sin(sparkTime * 3.0 + phase * 6.2831) + flash;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(sparkSize * sparkPixels * (0.7 + 0.8 * flash) / max(-mv.z, 1e-3), 1.5, 48.0);
    gl_Position = projectionMatrix * mv;
}
`;
const SPARK_FRAGMENT = /* glsl */ `
uniform float sparkFade;
varying float vBright;
void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float core = exp(-d * d * 14.0);
    float halo = exp(-d * d * 3.5) * 0.45;
    vec3 colour = vec3(1.0, 0.85, 0.55) * core + vec3(1.0, 0.42, 0.08) * halo;
    colour *= vBright * sparkFade;
    // the canvas is see-through over the stars (as modelBloom's glow): the light's brightness is its alpha, so the
    // dark rim of the square adds nothing and hides nothing
    gl_FragColor = vec4(colour, clamp(max(colour.r, max(colour.g, colour.b)), 0.0, 1.0));
}
`;

/** The sparks: points on the hull over each lost section, hung off the ship's frame (applyDamage), in it. */
function addSparks(holder: Object3D, frame: Object3D, meshes: readonly Mesh[], sections: readonly { x: number; y: number; cosHalf: number }[], half: Vector2, seed: string, modelLength: number): void {
    holder.updateMatrixWorld(true);
    const toHolder = frame.matrixWorld.clone().invert();
    // the hull's faces with how much each lies over a lost section, in the holder's frame
    const faces: { a: Vector3; b: Vector3; c: Vector3; weight: number }[] = [];
    let total = 0;
    const triangle = new Triangle();
    for (const mesh of meshes) {
        const position = mesh.geometry.getAttribute('position');
        if (!position) continue;
        const move = new Matrix4().multiplyMatrices(toHolder, mesh.matrixWorld);
        const index = mesh.geometry.index;
        const count = index ? index.count : position.count;
        const at = (k: number) => new Vector3().fromBufferAttribute(position, index ? index.getX(k) : k).applyMatrix4(move);
        for (let t = 0; t + 2 < count; t += 3) {
            const a = at(t), b = at(t + 1), c = at(t + 2);
            const middle = triangle.set(a, b, c).getMidpoint(new Vector3()).divideScalar(modelLength);
            const weight = triangle.getArea() * overSection(middle.x, middle.y, half, sections) ** 2;
            if (weight <= 0) continue;
            faces.push({ a, b, c, weight });
            total += weight;
        }
    }
    if (total <= 0) return;
    const random = randomFrom(hashUnit(seed + '/sparks'));
    const positions: number[] = [];
    const phases: number[] = [];
    const normal = new Vector3(), across = new Vector3(), along = new Vector3();
    /** A whole number from range[0] to range[1], both included. */
    const between = (range: readonly [number, number]) => range[0] + Math.floor(random() * (range[1] - range[0] + 1));
    let clusters = 0;
    for (let i = 0; i < sections.length; i++) clusters += between(SPARK_CLUSTERS_PER_SECTION);
    for (let i = 0; i < clusters; i++) {
        // a cluster: a face by its weight, a point on it, a little out from it
        let pick = random() * total;
        let face = faces[faces.length - 1]!;
        for (const f of faces) {
            pick -= f.weight;
            if (pick <= 0) { face = f; break; }
        }
        let u = random(), v = random();
        if (u + v > 1) { u = 1 - u; v = 1 - v; }
        const point = face.a.clone().addScaledVector(face.b.clone().sub(face.a), u).addScaledVector(face.c.clone().sub(face.a), v);
        triangle.set(face.a, face.b, face.c).getNormal(normal);
        point.addScaledVector(normal, modelLength * 0.004);
        // its sparks round that point along the face, each at its own angle and distance
        across.copy(face.b).sub(face.a).normalize();
        along.crossVectors(normal, across);
        const sparks = between(SPARKS_PER_CLUSTER);
        const turn = random() * Math.PI * 2;
        for (let k = 0; k < sparks; k++) {
            const angle = turn + (k / sparks) * Math.PI * 2 + (random() - 0.5) * 1.2;
            const distance = modelLength * SPARK_SPREAD * (0.5 + 0.5 * random());
            const spark = point.clone().addScaledVector(across, Math.cos(angle) * distance).addScaledVector(along, Math.sin(angle) * distance);
            positions.push(spark.x, spark.y, spark.z);
            phases.push(random());
        }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
    geometry.setAttribute('phase', new BufferAttribute(new Float32Array(phases), 1));
    const material = new ShaderMaterial({
        uniforms: { sparkSize: { value: 1 }, sparkPixels: { value: 1 }, sparkTime, sparkFade: { value: 1 } },
        vertexShader: SPARK_VERTEX,
        fragmentShader: SPARK_FRAGMENT,
        // added light: colour adds; alpha as over (the canvas's own alpha, see SPARK_FRAGMENT)
        blending: CustomBlending,
        blendEquation: AddEquation,
        blendSrc: OneFactor,
        blendDst: OneFactor,
        blendSrcAlpha: OneFactor,
        blendDstAlpha: OneMinusSrcAlphaFactor,
        transparent: true,
        depthWrite: false,
    });
    const sparks = new Points(geometry, material);
    sparks.name = 'damage sparks';
    sparks.raycast = () => { }; // not picked: the hull is
    // drawn with the models, after the hull, depth-tested against it (drawOrder.ts)
    sparks.userData.renderLayer = 1;
    sparks.userData.solid3D = true;
    sparks.userData.afterModel = true;
    const scale = new Vector3();
    sparks.onBeforeRender = (renderer, _scene, camera) => {
        // a spark's size, world units, and pixels per world unit at distance 1
        scale.setFromMatrixScale(holder.matrixWorld);
        material.uniforms.sparkSize!.value = SPARK_SIZE * modelLength * scale.x;
        const fov = (camera as { fov?: number }).fov ?? 45;
        material.uniforms.sparkPixels!.value = renderer.getDrawingBufferSize(drawing).y / (2 * Math.tan(fov * Math.PI / 360));
        // gone as the model turns into its side's colour (zoomed out), and with the model's fade
        material.uniforms.sparkFade!.value = (1 - overlayAlpha.value) * ((holder.userData.sparkOpacity as number | undefined) ?? 1);
    };
    frame.add(sparks);
    holder.userData.sparks = sparks;
}

const drawing = new Vector2();

/**
 * The soot, for modelCavity's patch. Vertex: the point in the ship's frame. Fragment: how sooted it is (wearSoot),
 * darkening the base colour (after the texture) and dulling the shine.
 */
export const WEAR_VERTEX_DECLARATIONS = /* glsl */ `
uniform mat4 modelWearToShip;
varying vec3 vWearPosition;
`;
export const WEAR_VERTEX = /* glsl */ `
vWearPosition = (modelWearToShip * modelMatrix * vec4(transformed, 1.0)).xyz;
`;
export const WEAR_DECLARATIONS = /* glsl */ `
uniform float modelWearSeed;
uniform float modelWearTime;
uniform vec4 modelWearSections[${MAX_LOST_SECTIONS}];
uniform vec2 modelWearHalf;
varying vec3 vWearPosition;
float wearHash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float wearNoise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(wearHash(i), wearHash(i + vec3(1, 0, 0)), f.x), mix(wearHash(i + vec3(0, 1, 0)), wearHash(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(wearHash(i + vec3(0, 0, 1)), wearHash(i + vec3(1, 0, 1)), f.x), mix(wearHash(i + vec3(0, 1, 1)), wearHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float wearFbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
        v += a * wearNoise(p);
        p = p * 2.03 + 17.1;
        a *= 0.5;
    }
    return v / 0.9375;
}
// 0 clean .. 1 black with soot
// how much of a blot's glowing middle this is (wearSoot sets it): 0 .. 1
float wearEmber = 0.0;
// where on the hull, for wearEmberColour
vec3 wearEmberAt = vec3(0.0);
float wearSoot() {
    float section = 0.0;
    // the hull stretched to a square: a long hull's flanks are its sides'
    vec2 d = vWearPosition.xy / modelWearHalf;
    float r = length(d);
    for (int i = 0; i < ${MAX_LOST_SECTIONS}; i++) {
        vec4 s = modelWearSections[i];
        if (s.w <= 0.0 || r < 1e-4) continue;
        float c = dot(d / r, s.xy);
        section = max(section, clamp((c - (s.z - 0.15)) / 0.25, 0.0, 1.0) * clamp((r - 0.06) / 0.34, 0.0, 1.0));
    }
    float cover = section * ${WEAR_SECTION_COVER.toFixed(3)};
    if (cover <= 0.0) return 0.0;
    vec3 p = vWearPosition * ${WEAR_FREQUENCY.toFixed(1)} + modelWearSeed;
    float n = wearFbm(p);
    // the noise lies round 0.5 (spread ~0.12): cover moves the cut across it; blots darkest in their middle
    float cut = 0.28 + 0.45 * cover;
    float soot = smoothstep(-0.01, 0.1, cut - n);
    // the deepest of it glows, flecked by a finer noise
    wearEmberAt = vWearPosition;
    wearEmber = smoothstep(${EMBER_FROM.toFixed(3)}, ${(EMBER_FROM + EMBER_FADE).toFixed(3)}, cut - n) * smoothstep(0.45, 0.7, wearNoise(p * 3.0 + 41.0));
    // a finer grain through it
    soot *= 0.8 + 0.2 * wearNoise(p * 5.0);
    return clamp(soot, 0.0, 1.0);
}
// an ember's light (times wearEmber): its heat from two noises drifting over the hull, dim red .. orange .. white
vec3 wearEmberColour() {
    float t = modelWearTime;
    vec3 p = wearEmberAt + modelWearSeed;
    float a = wearNoise(p * ${EMBER_DRIFT[0][0].toFixed(2)} + vec3(0.8, 0.5, 0.2) * t * ${EMBER_DRIFT[0][1].toFixed(2)});
    float b = wearNoise(p * ${EMBER_DRIFT[1][0].toFixed(2)} - vec3(0.3, 0.9, 0.4) * t * ${EMBER_DRIFT[1][1].toFixed(2)} + 17.0);
    float heat = clamp((a * 0.55 + b * 0.45 - 0.3) / 0.45, 0.0, 1.0);
    vec3 colour = mix(vec3(${EMBER_COLD.join(', ')}), vec3(${EMBER_COLOUR.join(', ')}), smoothstep(0.0, 0.5, heat));
    colour = mix(colour, vec3(${EMBER_HOT.join(', ')}), smoothstep(0.6, 1.0, heat));
    return colour * mix(${EMBER_HEAT_BRIGHTNESS[0].toFixed(3)}, ${EMBER_HEAT_BRIGHTNESS[1].toFixed(3)}, heat);
}
`;
/** After the base colour and its texture. */
export const WEAR_COLOUR = /* glsl */ `
float modelSoot = modelWearSections[0].w > 0.0 ? wearSoot() : 0.0;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${SOOT_COLOUR.join(', ')}), modelSoot);
`;
/** After the roughness and metalness (a lit material): soot is dull. */
export const WEAR_ROUGHNESS = /* glsl */ `
roughnessFactor = mix(roughnessFactor, 1.0, modelSoot);
`;
/** After the emissive (a lit material): the embers glow. */
export const WEAR_EMBERS = /* glsl */ `
if (wearEmber > 0.0) totalEmissiveRadiance += wearEmberColour() * ${EMBER_STRENGTH.toFixed(3)} * wearEmber;
`;
export const WEAR_METALNESS = /* glsl */ `
metalnessFactor = mix(metalnessFactor, 0.0, modelSoot * 0.8);
`;
