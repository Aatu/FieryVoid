// A black hole / dimension gate: space bent round a dark centre, its rim on fire - ragged tongues of
// light licking outward from it. A look-tuning prototype for the jump
// point: every game shows one at the board's 0,0 (GATE_TEST).
//
// How it draws (webglScene.render, after the board): the part of the board's frame under the gate is
// copied to a texture, and one camera-facing quad is drawn over it. Each of the quad's pixels shows the board and the starfield
// (its own canvas, under the board's; kept between its draws: preserveDrawingBuffer) as seen through a
// point lens - sampled at  centre + d * (1 - rE^2 / r^2),  so the space round the hole bends into an
// Einstein ring - then the event horizon, the photon ring and the disk on top. The lens fades out to the
// quad's edge, where the quad turns see-through: no seam with the board round it. The map picture under
// the starfield is not in the lens; the quad's middle covers it.
//
// Cost: only the gate's square of the screen is copied, and the starfield's square (read from another
// canvas: slow) only when it moved or every STAR_REFRESH_MS; webglScene redraws for the swirl only while
// the gate is on the screen, every GATE_FRAME_MS.
import {
    CanvasTexture, FramebufferTexture, LinearFilter, Mesh, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial,
    Vector2, Vector3, type WebGLRenderer
} from 'three';

/** The swirl's frame rate: webglScene redraws this often (ms) while the gate is on the screen. */
export const GATE_FRAME_MS = 50;
/** The starfield's square is read again at most this often (ms) while the camera stays (its twinkle; a move reads it at once). */
export const STAR_REFRESH_MS = 250;

/** The starfield as the gate reads it: its canvas, when it last drew, and its camera key (changes when the board camera moved). */
export interface StarSource { canvas: HTMLCanvasElement | null | undefined; lastDraw: number; lastKey: unknown }

/** A square of the screen (drawing-buffer pixels, from the bottom left). */
interface Rect { x: number; y: number; w: number; h: number }

/** The test gate: shown in every game, at the board's 0,0 (false: none). */
export const GATE_TEST = true;
/** Its size: the lens's radius (game units). */
export const GATE_RADIUS = 260;
/** The event horizon and the Einstein ring's radius, as shares of the lens's. */
export const GATE_HORIZON = 0.13;
export const GATE_EINSTEIN = 0.24;
/** The disk: its inner and outer edge (shares of the lens's radius), its colours (inner hot, outer cool) and brightness. */
export const DISK_INNER = 0.17;
export const DISK_OUTER = 0.5;
export const DISK_HOT: [number, number, number] = [0.75, 0.9, 1.0];
export const DISK_COOL: [number, number, number] = [0.15, 0.45, 1.0];
export const DISK_BRIGHTNESS = 1.1;
/** The rim's fire: how ragged it is round the rim (more: more, thinner tongues), and how fast it rushes outward. */
export const FLAME_RAGGEDNESS = 3.5;
export const FLAME_SPEED = 0.9;
/** How quickly the fire dies away outward, between the tongues and along them (bigger: shorter). */
export const FLAME_SHORT = 6.0;
export const FLAME_LONG = 1.1;
/** How fast the disk turns (its inner edge; the outer turns slower, as an orbit does). */
export const DISK_SPIN = 0.35;

const VERTEX = /* glsl */ `
uniform float radius;
varying vec2 vLocal;
varying vec2 vCentre;
varying float vSquash;
varying vec2 vUp;
void main() {
    vec4 centre = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    gl_Position = projectionMatrix * (centre + vec4(position.xy * radius, 0.0, 0.0));
    vec4 c = projectionMatrix * centre;
    vCentre = c.xy / c.w * 0.5 + 0.5;
    vLocal = position.xy;
    // the disk lies on the board: how flat it looks (1: from straight above), and which way is up on the screen
    vec3 up = normalize(mat3(viewMatrix) * vec3(0.0, 0.0, 1.0));
    vec3 toCamera = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(-centre.xyz);
    vSquash = abs(dot(up, toCamera));
    vUp = length(up.xy) > 1e-3 ? normalize(up.xy) : vec2(0.0, 1.0);
}`;

const FRAGMENT = /* glsl */ `
uniform sampler2D board;
uniform sampler2D stars;
uniform float starOpacity;
uniform vec2 resolution;
uniform vec2 rectOrigin;
uniform vec2 rectSize;
uniform float time;
uniform float horizon;
uniform float einstein;
uniform float diskInner;
uniform float diskOuter;
uniform vec3 diskHot;
uniform vec3 diskCool;
uniform float diskBrightness;
uniform float diskSpin;
varying vec2 vLocal;
varying vec2 vCentre;
varying float vSquash;
varying vec2 vUp;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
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
// streaky gas round the hole at angle a (radians) and radius rd, turning with time
float gas(float a, float rd) {
    float turn = time * diskSpin * pow(diskInner / max(rd, diskInner), 1.5); // faster inside
    float u = (a / 6.2831853 + turn) * 24.0;
    float v = rd * 18.0;
    float n = noise(vec2(u, v)) * 0.55 + noise(vec2(u * 2.3 + 7.0, v * 3.1)) * 0.3 + noise(vec2(u * 5.1, v * 7.0)) * 0.15;
    return n;
}
// the disk's light at a point of its plane (rd radius, a angle), Doppler-brighter on the side coming at us (x < 0)
vec4 disk(float rd, float a, float side) {
    float band = smoothstep(diskInner, diskInner + 0.03, rd) * (1.0 - smoothstep(diskOuter * 0.6, diskOuter, rd));
    if (band <= 0.0) return vec4(0.0);
    float heat = 1.0 - smoothstep(diskInner, diskOuter, rd);
    float g = gas(a, rd);
    float doppler = 1.0 + 0.65 * side;
    float light = band * (0.35 + 0.9 * g) * doppler * diskBrightness * (0.4 + heat);
    return vec4(mix(diskCool, diskHot, heat) * light, clamp(band * (0.5 + g), 0.0, 1.0));
}

void main() {
    vec2 p = vLocal;
    float r = length(p);
    if (r > 1.0) discard;
    // q: x across the screen, y the board's up as the screen shows it
    vec2 q = vec2(dot(p, vec2(vUp.y, -vUp.x)), dot(p, vUp));

    // the lens: what lies behind, bent round the hole; fading out to the quad's edge
    float fade = 1.0 - smoothstep(0.45, 1.0, r);
    float k = 1.0 - (einstein * einstein) / max(r * r, 1e-4) * fade;
    vec2 centre = vCentre * resolution;
    vec2 from = (centre + (gl_FragCoord.xy - centre) * k - rectOrigin) / rectSize; // in the copied square
    vec4 b = texture2D(board, from);
    vec3 s = texture2D(stars, from).rgb * starOpacity;
    vec3 colour = b.rgb + s * (1.0 - b.a);
    // light grazing the hole is dimmed and reddened a little
    colour *= mix(vec3(1.0), vec3(0.75, 0.6, 0.55), (1.0 - smoothstep(einstein, einstein * 1.8, r)));

    // the event horizon, and the thin photon ring just outside it
    float outside = smoothstep(horizon * 0.96, horizon * 1.04, r);
    colour *= outside;
    float ring = exp(-pow((r - horizon * 1.08) / (horizon * 0.045), 2.0));
    colour += diskHot * ring * 1.4;

    // the rim's fire: ragged tongues of light licking outward from the horizon, flickering out as they go.
    // The noise is read round a circle (cos, sin of the angle), so it has no seam where the angle wraps.
    float outward = (r - horizon * 1.08) / horizon;                // outward from the rim, in horizons
    float angle = atan(q.y, q.x) + time * diskSpin * 0.25;     // a slow turn
    vec2 around = vec2(cos(angle), sin(angle));
    float flame = fbm(vec3(around * FLAME_RAGGEDNESS, outward * 2.2 - time * FLAME_SPEED));
    float tongue = exp(-max(outward, 0.0) * mix(FLAME_SHORT, FLAME_LONG, smoothstep(0.35, 0.8, flame)));  // long where the noise is high
    float fire = tongue * smoothstep(-0.12, 0.02, outward) * (0.45 + 0.9 * flame);
    colour += mix(diskHot, diskCool, clamp(outward * 1.4, 0.0, 1.0)) * fire * diskBrightness;

    // see-through to the edge: there the lens is straight, so the board round it matches
    float alpha = 1.0 - smoothstep(0.7, 1.0, r);
    gl_FragColor = vec4(colour * alpha, alpha);
}`;

/** The gate, drawn over the board's frame (see the top). */
export class Gate3D {
    private readonly scene = new Scene();
    private readonly material: ShaderMaterial;
    private readonly mesh: Mesh;
    private copy: FramebufferTexture | null = null;
    private starTexture: CanvasTexture | null = null;
    private starSquare: HTMLCanvasElement | null = null;
    private starRect = '';
    private starKey: unknown = null;
    private starDraw = -1;
    private starRead = 0;
    private readonly size = new Vector2();
    private readonly origin = new Vector2();
    private readonly centre = new Vector3();
    private readonly edge = new Vector3();
    private readonly start = performance.now();

    constructor(x = 0, y = 0) {
        this.material = new ShaderMaterial({
            vertexShader: VERTEX,
            fragmentShader: FRAGMENT,
            uniforms: {
                board: { value: null }, stars: { value: null }, starOpacity: { value: 0 }, resolution: { value: new Vector2(1, 1) },
                rectOrigin: { value: new Vector2() }, rectSize: { value: new Vector2(1, 1) },
                time: { value: 0 }, radius: { value: GATE_RADIUS }, horizon: { value: GATE_HORIZON }, einstein: { value: GATE_EINSTEIN },
                diskInner: { value: DISK_INNER }, diskOuter: { value: DISK_OUTER },
                diskHot: { value: DISK_HOT }, diskCool: { value: DISK_COOL }, diskBrightness: { value: DISK_BRIGHTNESS }, diskSpin: { value: DISK_SPIN }
            },
            defines: { FLAME_RAGGEDNESS: FLAME_RAGGEDNESS.toFixed(3), FLAME_SPEED: FLAME_SPEED.toFixed(3), FLAME_SHORT: FLAME_SHORT.toFixed(3), FLAME_LONG: FLAME_LONG.toFixed(3) },
            transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true
        });
        const mesh = this.mesh = new Mesh(new PlaneGeometry(2, 2), this.material);
        mesh.position.set(x, y, 0);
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
        const right = this.edge.setFromMatrixColumn(camera.matrixWorld, 0).normalize().multiplyScalar(GATE_RADIUS).add(this.mesh.position).project(camera);
        const r = Math.abs(right.x - centre.x) * 0.5 * W;
        const cx = (centre.x * 0.5 + 0.5) * W, cy = (centre.y * 0.5 + 0.5) * H;
        const x0 = Math.max(0, Math.floor(cx - r)), y0 = Math.max(0, Math.floor(cy - r));
        const x1 = Math.min(W, Math.ceil(cx + r)), y1 = Math.min(H, Math.ceil(cy + r));
        if (x1 <= x0 || y1 <= y0) return null;
        // sizes in steps of 32, so a little zooming does not make a new texture each frame
        const w = Math.min(W, Math.ceil((x1 - x0) / 32) * 32), h = Math.min(H, Math.ceil((y1 - y0) / 32) * 32);
        return { x: Math.min(x0, W - w), y: Math.min(y0, H - h), w, h };
    }

    /** After the board is drawn: copies the board under the gate, then draws the gate over it with the same camera. */
    render(renderer: WebGLRenderer, camera: OrthographicCamera | PerspectiveCamera, stars: StarSource | null): void {
        const rect = this.rect(renderer, camera);
        if (!rect) return;
        if (!this.copy || this.copy.image.width !== rect.w || this.copy.image.height !== rect.h) {
            this.copy?.dispose();
            this.copy = new FramebufferTexture(rect.w, rect.h);
            this.copy.minFilter = this.copy.magFilter = LinearFilter;
        }
        renderer.setRenderTarget(null);
        renderer.copyFramebufferToTexture(this.copy, this.origin.set(rect.x, rect.y));
        const uniforms = this.material.uniforms;
        uniforms.board!.value = this.copy;
        uniforms.resolution!.value.copy(this.size);
        uniforms.rectOrigin!.value.set(rect.x, rect.y);
        uniforms.rectSize!.value.set(rect.w, rect.h);
        uniforms.time!.value = (performance.now() - this.start) / 1000;
        uniforms.starOpacity!.value = this.readStars(stars, rect);
        if (this.starTexture) uniforms.stars!.value = this.starTexture;
        const autoClear = renderer.autoClear;
        renderer.autoClear = false;
        renderer.render(this.scene, camera);
        renderer.autoClear = autoClear;
    }

    /** The starfield's square under the gate into the star texture, when it is due; its opacity (0: none). */
    private readStars(stars: StarSource | null, rect: Rect): number {
        const canvas = stars?.canvas;
        if (!stars || !canvas || canvas.style.display === 'none' || canvas.style.visibility === 'hidden') return 0;
        // the star canvas is in CSS pixels (pixel ratio 1), from the top left
        const ratio = this.size.x / Math.max(1, canvas.width);
        const sx = rect.x / ratio, sw = rect.w / ratio, sh = rect.h / ratio, sy = canvas.height - (rect.y + rect.h) / ratio;
        const rectKey = `${Math.round(sx)},${Math.round(sy)},${Math.round(sw)},${Math.round(sh)}`;
        const now = performance.now();
        const due = rectKey !== this.starRect || stars.lastKey !== this.starKey
            || (stars.lastDraw !== this.starDraw && now - this.starRead >= STAR_REFRESH_MS);
        if (due) {
            this.starRect = rectKey;
            this.starKey = stars.lastKey;
            this.starDraw = stars.lastDraw;
            this.starRead = now;
            const square = this.starSquare ??= document.createElement('canvas');
            const width = Math.max(1, Math.round(sw)), height = Math.max(1, Math.round(sh));
            if (square.width !== width || square.height !== height) {
                square.width = width;
                square.height = height;
                this.starTexture?.dispose();
                this.starTexture = null;
            }
            const context = square.getContext('2d');
            if (!context) return 0;
            context.clearRect(0, 0, width, height);
            context.drawImage(canvas, sx, sy, sw, sh, 0, 0, width, height);
            if (!this.starTexture) {
                // as the canvas holds it, in the screen's colours (the shader passes them on as they are)
                this.starTexture = new CanvasTexture(square);
                this.starTexture.minFilter = LinearFilter;
            }
            this.starTexture.needsUpdate = true;
        }
        return Number(canvas.style.opacity || 1);
    }

    dispose(): void {
        this.copy?.dispose();
        this.starTexture?.dispose();
        this.material.dispose();
    }
}
