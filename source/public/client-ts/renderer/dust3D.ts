// 3D view: the dust zone (gamedata.rules.dustZone, BallisticIconContainer's generateDustZone) as a cloud with
// thickness. The flat dust and its rim stay on the board (players must always see where the dust is); over them:
// - DUST_LAYERS see-through sheets from near the board to over the ships, each its own noise drifting its own way,
//   so a tilted camera sees them slide past each other - a volume, ships inside it. Their edges are soft: the
//   zone's hexes drawn into a blurred mask, eaten into by the noise, so wisps reach out past the hexes and in;
// - motes: grains drifting and turning in it, glinting now and then as they catch the light.
// Drawn with the raised effects (drawOrder.ts): after the models, depth-tested, writing no depth - a sheet over a
// ship's lower half veils it. Hidden in 2D. While it is in view it asks the board for frames (webglScene).
import {
    AdditiveBlending, Box3, BufferAttribute, BufferGeometry, CanvasTexture, Color, Frustum, Group, Matrix4, Mesh, NormalBlending,
    PlaneGeometry, Points, ShaderMaterial, Vector3, type Camera
} from 'three';
import { RAISED_EFFECT_LAYER } from './drawOrder';

/** The sheets' heights over the board (game units) and opacities, lowest first. */
const DUST_LAYERS: { height: number; opacity: number }[] = [
    { height: 4, opacity: 0.2 },
    { height: 18, opacity: 0.17 },
    { height: 34, opacity: 0.14 },
    { height: 52, opacity: 0.11 },
    { height: 72, opacity: 0.08 }
];
/** The dust's colour (sand, as the flat dust), and the noise's scale: game units per feature. */
const DUST_COLOUR = new Color(0xc9a77a);
const NOISE_SCALE = 260;
/** How fast the sheets drift (game units a second). */
const DRIFT: [number, number] = [4, 10];
/** How far the edge softens (game units): the mask's blur. */
const EDGE_BLUR = 45;
/** Motes: how many a hex (at most MAX_MOTES), their heights, and how far they sway (game units). */
const MOTES_PER_HEX = 10;
const MAX_MOTES = 6000;
const MOTE_HEIGHT: [number, number] = [3, 80];
const MOTE_SWAY = 10;
/** The motes' strength (additive light: 1 = full). */
const MOTE_OPACITY = 0.35;
/** Full-board dust: motes kept in a box this wide round where the camera looks. */
const FULL_MOTE_BOX = 2600;
/** A mask texture's longest side (pixels). */
const MASK_SIZE = 1024;

const NOISE_GLSL = /* glsl */ `
float dustHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float dustNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(dustHash(i), dustHash(i + vec2(1.0, 0.0)), u.x), mix(dustHash(i + vec2(0.0, 1.0)), dustHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float dustFbm(vec2 p) {
    float sum = 0.0, amplitude = 0.5;
    for (int i = 0; i < 5; i++) { sum += amplitude * dustNoise(p); p = p * 2.03 + vec2(17.1, 9.2); amplitude *= 0.5; }
    return sum;
}`;

const SHEET_VERTEX = /* glsl */ `
varying vec2 vBoard;
void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vBoard = world.xy;
    gl_Position = projectionMatrix * viewMatrix * world;
}`;

const SHEET_FRAGMENT = /* glsl */ `
uniform sampler2D mask;
uniform float hasMask;
uniform vec4 bounds;    // min x, min y, width, height (game units)
uniform vec2 drift;     // game units moved so far
uniform float seed;
uniform float opacity;
uniform vec3 colour;
varying vec2 vBoard;
${NOISE_GLSL}
void main() {
    vec2 p = (vBoard - drift) / ${NOISE_SCALE.toFixed(1)} + seed;
    float n = dustFbm(p);
    // banks and lanes: thick where the noise is high
    float density = smoothstep(0.3, 0.75, n);
    float inside = 1.0;
    if (hasMask > 0.5) {
        float m = texture2D(mask, (vBoard - bounds.xy) / bounds.zw).r;
        // the edge eaten into by the noise: wisps out past the hexes, bays in
        inside = smoothstep(0.25, 0.75, m + (dustFbm(p * 1.7 + 3.0) - 0.5) * 0.6);
    }
    float alpha = density * inside * opacity;
    if (alpha < 0.002) discard;
    gl_FragColor = vec4(colour * (0.75 + 0.5 * n), alpha);
}`;

const MOTE_VERTEX = /* glsl */ `
attribute vec4 mote;    // phase, sway speed, glint speed, size
uniform float time;
uniform float pixelRatio;
uniform vec3 wrapCentre;
uniform float wrapSize;
uniform float zScale;   // the board's z press: heights are given unpressed
varying float vGlint;
void main() {
    vec3 p = position;
    if (wrapSize > 0.0) p.xy = wrapCentre.xy + mod(p.xy - wrapCentre.xy + 0.5 * wrapSize, wrapSize) - 0.5 * wrapSize;
    float t = time * mote.y + mote.x;
    p += vec3(sin(t), cos(t * 0.8), sin(t * 1.3) * 0.4) * ${MOTE_SWAY.toFixed(1)};
    p.z /= zScale;
    // a grain turns: now and then a face catches the light
    vGlint = pow(max(0.0, sin(time * mote.z + mote.x * 3.0)), 12.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = mote.w * pixelRatio * (1.0 + vGlint);
}`;

const MOTE_FRAGMENT = /* glsl */ `
uniform vec3 colour;
varying float vGlint;
void main() {
    vec2 c = gl_PointCoord - 0.5;
    float round = smoothstep(0.5, 0.2, length(c));
    gl_FragColor = vec4(mix(colour, vec3(1.0, 0.95, 0.85), vGlint) * (0.35 + 1.2 * vGlint) * round * ${MOTE_OPACITY.toFixed(3)}, 1.0);
}`;

/** The zone's hexes: game-unit centres. */
type HexCentre = { x: number; y: number };

export class DustCloud3D {
    readonly group = new Group();
    private readonly sheets: Mesh[] = [];
    private readonly drifts: Vector3[] = [];
    private readonly motes: Points;
    private readonly box = new Box3();
    private readonly start = performance.now();
    private readonly full: boolean;

    /**
     * hexes: the zone's hexes' centres (game units), none for dust over the whole board (full). hexRadius: a hex's
     * centre-to-corner size. zScale: the board's z press in 3D (heights are divided by it, the scene multiplies).
     */
    constructor(hexes: readonly HexCentre[], full: boolean, hexRadius: number, private readonly zScale: number) {
        this.full = full;
        this.group.name = 'dust3D';
        const pad = hexRadius * 2;
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const h of hexes) {
            minX = Math.min(minX, h.x); minY = Math.min(minY, h.y); maxX = Math.max(maxX, h.x); maxY = Math.max(maxY, h.y);
        }
        if (full || !hexes.length) { minX = minY = -20000; maxX = maxY = 20000; }
        minX -= pad; minY -= pad; maxX += pad; maxY += pad;
        const width = maxX - minX, height = maxY - minY;
        const mask = full ? null : maskTexture(hexes, hexRadius, minX, maxY, width, height);

        DUST_LAYERS.forEach((layer, index) => {
            const material = new ShaderMaterial({
                vertexShader: SHEET_VERTEX, fragmentShader: SHEET_FRAGMENT,
                uniforms: {
                    mask: { value: mask }, hasMask: { value: mask ? 1 : 0 }, bounds: { value: [minX, minY, width, height] },
                    drift: { value: [0, 0] }, seed: { value: index * 7.31 }, opacity: { value: layer.opacity },
                    colour: { value: DUST_COLOUR }
                },
                transparent: true, depthWrite: false, depthTest: true, blending: NormalBlending
            });
            const sheet = new Mesh(new PlaneGeometry(width, height), material);
            sheet.position.set(minX + width / 2, minY + height / 2, layer.height / zScale);
            raise(sheet);
            this.sheets.push(sheet);
            const angle = index * 2.4 + 0.7, speed = DRIFT[0] + (DRIFT[1] - DRIFT[0]) * ((index * 0.37) % 1);
            this.drifts.push(new Vector3(Math.cos(angle) * speed, Math.sin(angle) * speed, 0));
            this.group.add(sheet);
        });

        this.motes = new Points(moteGeometry(hexes, full, hexRadius), new ShaderMaterial({
            vertexShader: MOTE_VERTEX, fragmentShader: MOTE_FRAGMENT,
            uniforms: {
                time: { value: 0 }, pixelRatio: { value: window.devicePixelRatio || 1 }, colour: { value: DUST_COLOUR },
                wrapCentre: { value: new Vector3() }, wrapSize: { value: full ? FULL_MOTE_BOX : 0 }, zScale: { value: zScale }
            },
            transparent: true, depthWrite: false, depthTest: true, blending: AdditiveBlending
        }));
        this.motes.frustumCulled = false; // they sway and wrap in the shader
        raise(this.motes);
        this.group.add(this.motes);

        this.box.set(new Vector3(minX, minY, 0), new Vector3(maxX, maxY, (MOTE_HEIGHT[1] + MOTE_SWAY) / zScale));
    }

    /** Whether any of it is on the screen (camera: the 3D one; the group in the pressed scene). */
    inView(camera: Camera): boolean {
        if (this.full) return true;
        this.group.updateWorldMatrix(true, false);
        const box = this.box.clone().applyMatrix4(this.group.matrixWorld);
        camera.updateMatrixWorld();
        const frustum = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
        return frustum.intersectsBox(box);
    }

    /** Moves it on to now; shown only in 3D. target: where the camera looks (full-board motes stay round it). */
    update(view3D: boolean, target?: { x: number; y: number }): void {
        this.group.visible = view3D;
        if (!view3D) return;
        const seconds = (performance.now() - this.start) / 1000;
        this.sheets.forEach((sheet, i) => {
            const drift = this.drifts[i]!;
            (sheet.material as ShaderMaterial).uniforms.drift!.value = [drift.x * seconds, drift.y * seconds];
        });
        const uniforms = (this.motes.material as ShaderMaterial).uniforms;
        uniforms.time!.value = seconds;
        if (target) (uniforms.wrapCentre!.value as Vector3).set(target.x, target.y, 0);
    }

    dispose(): void {
        this.group.traverse((object) => {
            const mesh = object as Mesh;
            mesh.geometry?.dispose();
            const material = mesh.material as ShaderMaterial | undefined;
            (material?.uniforms?.mask?.value as CanvasTexture | null | undefined)?.dispose();
            material?.dispose();
        });
    }
}

/** Drawn with the raised effects: after the models, depth-tested (drawOrder.ts). */
function raise(object: Mesh | Points): void {
    object.userData.renderLayer = RAISED_EFFECT_LAYER;
    object.userData.solid3D = true;
}

/** The zone's hexes, white on black and blurred: the sheets' soft outline. Row 0 is the top (maxY). */
function maskTexture(hexes: readonly HexCentre[], radius: number, minX: number, maxY: number, width: number, height: number, blur = EDGE_BLUR): CanvasTexture {
    const scale = MASK_SIZE / Math.max(width, height);
    const w = Math.max(8, Math.ceil(width * scale)), h = Math.max(8, Math.ceil(height * scale));
    const shapes = document.createElement('canvas');
    shapes.width = w; shapes.height = h;
    const context = shapes.getContext('2d')!;
    context.fillStyle = '#fff';
    for (const hex of hexes) {
        context.beginPath();
        for (let corner = 0; corner < 6; corner++) {
            // pointy-topped: corners at 30 + 60k degrees
            const angle = Math.PI / 6 + corner * Math.PI / 3;
            const x = (hex.x + Math.cos(angle) * radius * 1.02 - minX) * scale, y = (maxY - (hex.y + Math.sin(angle) * radius * 1.02)) * scale;
            if (corner) context.lineTo(x, y); else context.moveTo(x, y);
        }
        context.fill();
    }
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const blurred = canvas.getContext('2d')!;
    blurred.fillStyle = '#000';
    blurred.fillRect(0, 0, w, h);
    blurred.filter = `blur(${Math.max(1, blur * scale)}px)`;
    blurred.drawImage(shapes, 0, 0);
    return new CanvasTexture(canvas);
}

/** The motes: in the zone's hexes (or, full, anywhere in the wrap box), heights unpressed (the shader presses them). */
function moteGeometry(hexes: readonly HexCentre[], full: boolean, radius: number): BufferGeometry {
    let seed = 4241;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const count = full ? MAX_MOTES : Math.min(MAX_MOTES, hexes.length * MOTES_PER_HEX);
    const positions = new Float32Array(count * 3), motes = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
        let x: number, y: number;
        if (full || !hexes.length) {
            x = (random() - 0.5) * FULL_MOTE_BOX; y = (random() - 0.5) * FULL_MOTE_BOX;
        } else {
            const hex = hexes[Math.floor(random() * hexes.length)]!;
            const angle = random() * Math.PI * 2, distance = Math.sqrt(random()) * radius * 0.9;
            x = hex.x + Math.cos(angle) * distance; y = hex.y + Math.sin(angle) * distance;
        }
        positions.set([x, y, MOTE_HEIGHT[0] + Math.pow(random(), 1.4) * (MOTE_HEIGHT[1] - MOTE_HEIGHT[0])], i * 3);
        motes.set([random() * 100, 0.05 + random() * 0.15, 0.2 + random() * 0.8, 1.2 + random() * 1.6], i * 4);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    geometry.setAttribute('mote', new BufferAttribute(motes, 4));
    return geometry;
}

/**
 * The flat dust's fade (BallisticIconContainer's dust clump, as its layers' alphaMap): white well inside the
 * hexes, falling to black AT their outer edge over `fade` game units - so the dust thins out to nothing there,
 * with no hex edge left to see. Hexes in the mesh's own frame (game units); returns the texture with its
 * repeat and offset set so the mesh's UVs (ShapeGeometry's: its own x, y) land on it.
 */
export function edgeFadeTexture(hexes: readonly HexCentre[], radius: number, fade: number): CanvasTexture {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const h of hexes) {
        minX = Math.min(minX, h.x); minY = Math.min(minY, h.y); maxX = Math.max(maxX, h.x); maxY = Math.max(maxY, h.y);
    }
    const pad = radius * 1.5;
    minX -= pad; minY -= pad; maxX += pad; maxY += pad;
    const width = maxX - minX, height = maxY - minY;
    // blurred by the fade, the edge sits at half; from there in, stretched to 0 at the edge and 1 a fade in
    const texture = maskTexture(hexes, radius, minX, maxY, width, height, fade / 2);
    const canvas = texture.image as HTMLCanvasElement;
    const context = canvas.getContext('2d')!;
    const data = context.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < data.data.length; i += 4) {
        const v = Math.max(0, data.data[i]! / 255 - 0.5) * 2;
        const smooth = v * v * (3 - 2 * v);
        data.data[i] = data.data[i + 1] = data.data[i + 2] = Math.round(smooth * 255);
    }
    context.putImageData(data, 0, 0);
    texture.repeat.set(1 / width, 1 / height);
    texture.offset.set(-minX / width, -minY / height);
    texture.needsUpdate = true;
    return texture;
}
