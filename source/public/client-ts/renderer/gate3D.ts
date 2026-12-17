// A black hole / dimension gate: a dark centre with its rim on fire - a thin bright ring, and ragged
// tongues of light licking outward from it. A look-tuning prototype for the jump point: every game shows
// one at the board's 0,0 (GATE_TEST).
//
// How it draws (webglScene.render, after the board): the gas is drawn into a square picture of its own, at
// most GATE_PICTURE_MAX pixels across however close the view is (the gas is soft, so a stretched picture
// looks the same, and a full-screen gate costs no more than a small one), and only when GATE_FRAME_MS has
// passed or its size changed. A camera-facing quad over the board shows the picture. Its middle is black;
// the ring and the fire are light. Nothing behind it is bent (a lens was tried: too disruptive for a game),
// so it needs nothing from the board's frame. webglScene redraws for the fire only while the gate is on the
// screen, every GATE_FRAME_MS.
import { LinearFilter, Mesh, NoBlending, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderTarget, type WebGLRenderer } from 'three';

/** The test gate: shown in every game, at the board's 0,0 (false: none). */
export const GATE_TEST = false;
/** The fire's frame rate: webglScene redraws this often (ms) while the gate is on the screen. */
export const GATE_FRAME_MS = 50;
/** The gas picture's size: at most this many pixels across, in steps of GATE_PICTURE_STEP. */
export const GATE_PICTURE_MAX = 512;
export const GATE_PICTURE_STEP = 64;
/** The quad's radius (game units): room for the fire round the hole. */
export const GATE_RADIUS = 120;
/** The black centre's radius, as a share of the quad's. */
export const GATE_HORIZON = 0.2;
/** The fire's own scale (the ring's width, the tongues' length), as a share of the quad's: apart from the centre's size. */
export const FIRE_SCALE = 0.28;
/** The ring's and the fire's colours (near the rim, and out where the fire dies), and the fire's brightness. */
export const FIRE_HOT: [number, number, number] = [0.75, 0.9, 1.0];
export const FIRE_COOL: [number, number, number] = [0.15, 0.45, 1.0];
export const FIRE_BRIGHTNESS = 1.5;
/** The thin ring's brightness. */
export const RING_GLOW = 0.1;
/** The rim's fire: how ragged it is round the rim (more: more, thinner tongues), and how fast it rushes outward. */
export const FLAME_RAGGEDNESS = 3.5;
export const FLAME_SPEED = 0.9;
/** How quickly the fire dies away outward, between the tongues and along them (bigger: shorter). */
export const FLAME_SHORT = 4.0;
export const FLAME_LONG = 0.8;
/** How fast the fire turns round the rim. */
export const FLAME_TURN = 0.35;
/** Each of the fire's three layers of gas is this share as bright as one alone would be. */
export const FIRE_LAYER_SHARE = 0.6;

/** A square of the screen (drawing-buffer pixels, from the bottom left). */
interface Rect { x: number; y: number; w: number; h: number }

/** The gas picture: the quad fills it. */
const PICTURE_VERTEX = /* glsl */ `
varying vec2 vLocal;
void main() {
    gl_Position = vec4(position.xy, 0.0, 1.0);
    vLocal = position.xy;
}`;

/** The quad on the board, facing the camera, showing the picture. */
const VERTEX = /* glsl */ `
uniform float radius;
varying vec2 vUv;
void main() {
    vec4 centre = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    gl_Position = projectionMatrix * (centre + vec4(position.xy * radius, 0.0, 0.0));
    vUv = uv;
}`;
/** The quad turned with its mesh (an oriented gate: Gate3D's facingEast). */
const ORIENTED_VERTEX = /* glsl */ `
uniform float radius;
varying vec2 vUv;
void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy * radius, 0.0, 1.0);
    vUv = uv;
}`;
const SHOW = /* glsl */ `
uniform sampler2D picture;
varying vec2 vUv;
void main() { gl_FragColor = texture2D(picture, vUv); }`;

/** The fire's uniforms, noise and flameLayer: shared with the cone gate (gateCone3D.ts). */
export const FIRE_GLSL = /* glsl */ `
uniform float time;
uniform float horizon;
uniform float fireScale;
uniform vec3 fireHot;
uniform vec3 fireCool;
uniform float fireBrightness;
varying vec2 vLocal;

float noise3(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);
    float n = i.x + i.y * 57.0 + i.z * 113.0;
    float h000 = fract(sin(n) * 43758.5453), h100 = fract(sin(n + 1.0) * 43758.5453);
    float h010 = fract(sin(n + 57.0) * 43758.5453), h110 = fract(sin(n + 58.0) * 43758.5453);
    float h001 = fract(sin(n + 113.0) * 43758.5453), h101 = fract(sin(n + 114.0) * 43758.5453);
    float h011 = fract(sin(n + 170.0) * 43758.5453), h111 = fract(sin(n + 171.0) * 43758.5453);
    return mix(mix(mix(h000, h100, u.x), mix(h010, h110, u.x), u.y), mix(mix(h001, h101, u.x), mix(h011, h111, u.x), u.y), u.z);
}
float fbm(vec3 p) { return noise3(p) * 0.55 + noise3(p * 2.1 + 3.7) * 0.3 + noise3(p * 4.3 + 9.1) * 0.15; }

// One layer of the rim's fire: ragged tongues of light licking outward, flickering out as they go. The noise
// is read round a circle (cos, sin of the angle), so it has no seam where the angle wraps. turn and ragged
// scale FLAME_TURN and FLAME_RAGGEDNESS; seed moves the layer to its own part of the noise.
float flameLayer(float base, float outward, float turn, float ragged, float seed) {
    float angle = base + time * FLAME_TURN * turn + seed;
    vec2 around = vec2(cos(angle), sin(angle));
    float flame = fbm(vec3(around * FLAME_RAGGEDNESS * ragged + seed, outward * 2.2 - time * FLAME_SPEED * turn));
    float tongue = exp(-max(outward, 0.0) * mix(FLAME_SHORT, FLAME_LONG, smoothstep(0.35, 0.8, flame)));
    return tongue * smoothstep(-0.12, 0.02, outward) * (0.45 + 0.9 * flame);
}
`;

/** The fire's defines, for a ShaderMaterial using FIRE_GLSL. */
export const FIRE_DEFINES = {
    FLAME_RAGGEDNESS: FLAME_RAGGEDNESS.toFixed(3), FLAME_SPEED: FLAME_SPEED.toFixed(3), FLAME_TURN: FLAME_TURN.toFixed(3), RING_GLOW: RING_GLOW.toFixed(3), FIRE_LAYER_SHARE: FIRE_LAYER_SHARE.toFixed(3),
    FLAME_SHORT: FLAME_SHORT.toFixed(3), FLAME_LONG: FLAME_LONG.toFixed(3)
};

/** The fire's uniforms' starting values (time 0), for a ShaderMaterial using FIRE_GLSL. */
export function fireUniforms(): Record<string, { value: unknown }> {
    return {
        time: { value: 0 }, horizon: { value: GATE_HORIZON }, fireScale: { value: FIRE_SCALE },
        fireHot: { value: FIRE_HOT }, fireCool: { value: FIRE_COOL }, fireBrightness: { value: FIRE_BRIGHTNESS }
    };
}

const FRAGMENT = FIRE_GLSL + /* glsl */ `
void main() {
    vec2 p = vLocal;
    float r = length(p);

    // the black centre
    float inside = 1.0 - smoothstep(horizon * 0.96, horizon * 1.04, r);
    // the thin bright ring just outside it
    vec3 colour = fireHot * exp(-pow((r - horizon * 1.08) / (fireScale * 0.045), 2.0)) * RING_GLOW;
    // the rim's fire: FIRE_LAYERS layers of gas on top of each other, each turning at its own speed and
    // ragged its own way (flameLayer)
    float outward = (r - horizon * 1.08) / fireScale;          // outward from the rim, in fire scales
    float base = atan(p.y, p.x);
    vec3 tint = mix(fireHot, fireCool, clamp(outward * 1.4, 0.0, 1.0));
    float fire = flameLayer(base, outward, 1.0, 1.0, 0.0)
               + flameLayer(base, outward, 0.65, 0.75, 17.3)
               + flameLayer(base, outward, 1.45, 1.3, 41.9);
    colour += tint * fire * FIRE_LAYER_SHARE * fireBrightness;
    colour *= 1.0 - smoothstep(0.8, 1.0, r); // nothing at the quad's edge (nor in the picture's corners)

    // premultiplied: the centre covers what is behind (alpha 1). The light needs alpha too: the board's
    // canvas is see-through off the grid (the stars are a canvas under it), and light with alpha 0 on a
    // see-through pixel is lost there - only the grid's lines showed it.
    float light = min(1.0, max(colour.r, max(colour.g, colour.b)));
    colour = min(colour, vec3(1.0));
    gl_FragColor = vec4(colour, max(inside, light));
}`;

/** The gate, drawn over the board (see the top). */
export class Gate3D {
    /** The quad on the board. */
    private readonly scene = new Scene();
    private readonly material: ShaderMaterial;
    private readonly mesh: Mesh;
    /** The gas picture and what draws it. */
    private readonly pictureScene = new Scene();
    private readonly gas: ShaderMaterial;
    private picture: WebGLRenderTarget | null = null;
    private drawn = -Infinity;
    private readonly size = new Vector2();
    private readonly centre = new Vector3();
    private readonly edge = new Vector3();
    private readonly start = performance.now();
    /** The gate's width on the screen (drawing-buffer pixels), as rect() last found it. */
    private across = 0;

    /**
     * At x, y (game units) and z (world units, above the board), radius game units across the middle.
     * facingEast: a disc facing east (+x), seen only from that side, in place of one facing the camera.
     */
    constructor(x = 0, y = 0, z = 0, private readonly radius = GATE_RADIUS, facingEast = false) {
        this.gas = new ShaderMaterial({
            vertexShader: PICTURE_VERTEX,
            fragmentShader: FRAGMENT,
            uniforms: fireUniforms(),
            defines: FIRE_DEFINES,
            blending: NoBlending, depthTest: false, depthWrite: false
        });
        const gasQuad = new Mesh(new PlaneGeometry(2, 2), this.gas);
        gasQuad.frustumCulled = false;
        this.pictureScene.add(gasQuad);

        this.material = new ShaderMaterial({
            vertexShader: facingEast ? ORIENTED_VERTEX : VERTEX,
            fragmentShader: SHOW,
            uniforms: { radius: { value: radius }, picture: { value: null } },
            transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true
        });
        const mesh = this.mesh = new Mesh(new PlaneGeometry(2, 2), this.material);
        mesh.position.set(x, y, z);
        if (facingEast) mesh.rotation.y = Math.PI / 2; // the plane's front (+z) turned to +x
        mesh.frustumCulled = false;
        this.scene.add(mesh);
    }

    /** Where the gate is on the screen (drawing-buffer pixels), or null when it is off it. */
    rect(renderer: WebGLRenderer, camera: OrthographicCamera | PerspectiveCamera): Rect | null {
        renderer.getDrawingBufferSize(this.size);
        const W = this.size.x, H = this.size.y;
        camera.updateMatrixWorld();
        const centre = this.centre.copy(this.mesh.position).project(camera);
        if (centre.z < -1 || centre.z > 1) return null;
        const right = this.edge.setFromMatrixColumn(camera.matrixWorld, 0).normalize().multiplyScalar(this.radius).add(this.mesh.position).project(camera);
        const r = Math.abs(right.x - centre.x) * 0.5 * W;
        this.across = 2 * r;
        const cx = (centre.x * 0.5 + 0.5) * W, cy = (centre.y * 0.5 + 0.5) * H;
        const x0 = Math.max(0, Math.floor(cx - r)), y0 = Math.max(0, Math.floor(cy - r));
        const x1 = Math.min(W, Math.ceil(cx + r)), y1 = Math.min(H, Math.ceil(cy + r));
        if (x1 <= x0 || y1 <= y0) return null;
        return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    }

    /** After the board is drawn: the gate over it, with the same camera (nothing while it is off the screen). */
    render(renderer: WebGLRenderer, camera: OrthographicCamera | PerspectiveCamera): void {
        if (!this.rect(renderer, camera)) return;
        const now = performance.now();
        const side = Math.min(GATE_PICTURE_MAX, Math.max(GATE_PICTURE_STEP, Math.ceil(this.across / GATE_PICTURE_STEP) * GATE_PICTURE_STEP));
        if (!this.picture || this.picture.width !== side) {
            this.picture?.dispose();
            this.picture = new WebGLRenderTarget(side, side, { minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
            this.material.uniforms.picture!.value = this.picture.texture;
            this.drawn = -Infinity;
        }
        const autoClear = renderer.autoClear;
        renderer.autoClear = false;
        if (now - this.drawn >= GATE_FRAME_MS) {
            this.drawn = now;
            this.gas.uniforms.time!.value = (now - this.start) / 1000;
            const target = renderer.getRenderTarget();
            renderer.setRenderTarget(this.picture);
            renderer.render(this.pictureScene, camera);
            renderer.setRenderTarget(target);
        }
        renderer.render(this.scene, camera);
        renderer.autoClear = autoClear;
    }

    dispose(): void {
        this.material.dispose();
        this.gas.dispose();
        this.picture?.dispose();
    }
}
