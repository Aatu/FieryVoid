// A black hole / dimension gate: space bent round a dark centre, an accretion disk swirling round it
// (its far side lensed up over the top as a halo, Interstellar-like). A look-tuning prototype for the jump
// point: every game shows one at the board's 0,0 (GATE_TEST).
//
// How it draws (webglScene.render, after the board): the board's frame is copied to a texture, and one
// camera-facing quad is drawn over it. Each of the quad's pixels shows the board and the starfield
// (its own canvas, under the board's; kept between its draws: preserveDrawingBuffer) as seen through a
// point lens - sampled at  centre + d * (1 - rE^2 / r^2),  so the space round the hole bends into an
// Einstein ring - then the event horizon, the photon ring and the disk on top. The lens fades out to the
// quad's edge, where the quad turns see-through: no seam with the board round it. The map picture under
// the starfield is not in the lens; the quad's middle covers it.
import {
    CanvasTexture, FramebufferTexture, LinearFilter, Mesh, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial,
    Vector2, type WebGLRenderer
} from 'three';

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
export const DISK_HOT: [number, number, number] = [1.0, 0.92, 0.78];
export const DISK_COOL: [number, number, number] = [1.0, 0.45, 0.12];
export const DISK_BRIGHTNESS = 1.1;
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
    vec2 here = gl_FragCoord.xy / resolution;
    vec2 from = vCentre + (here - vCentre) * k;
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

    // the halo: the disk's far side, lensed up over the hole and under it - a ring just outside the horizon
    float squash = max(vSquash, 0.06);
    float haloR = r / (horizon * 1.25);
    // strongest seen edge-on; over the top (the far side lensed up) more than under it
    float halo = exp(-pow((haloR - 1.0) / 0.22, 2.0)) * (1.25 - squash * 0.75) * (q.y > 0.0 ? 1.0 : 0.55);
    float haloA = atan(q.y, q.x);
    vec4 back = disk(diskInner + (r - horizon * 1.1) * 0.9, haloA, -q.x / max(r, 1e-3));
    colour += back.rgb * halo * 1.3;

    // the near side of the disk: the board's plane, seen at the camera's tilt
    vec2 dq = vec2(q.x, q.y / squash);
    float rd = length(dq);
    vec4 front = disk(rd, atan(dq.y, dq.x), -q.x / max(rd, 1e-3));
    // in front of the hole where it is below its middle on the screen; behind (hidden by it) above
    float inFront = q.y < 0.0 ? 1.0 : outside;
    colour = colour * (1.0 - front.a * 0.6 * inFront) + front.rgb * inFront;

    // see-through to the edge: there the lens is straight, so the board round it matches
    float alpha = 1.0 - smoothstep(0.7, 1.0, r);
    gl_FragColor = vec4(colour * alpha, alpha);
}`;

/** The gate, drawn over the board's frame (see the top). */
export class Gate3D {
    private readonly scene = new Scene();
    private readonly material: ShaderMaterial;
    private copy: FramebufferTexture | null = null;
    private starTexture: CanvasTexture | null = null;
    private readonly size = new Vector2();
    private readonly start = performance.now();

    constructor(x = 0, y = 0) {
        this.material = new ShaderMaterial({
            vertexShader: VERTEX,
            fragmentShader: FRAGMENT,
            uniforms: {
                board: { value: null }, stars: { value: null }, starOpacity: { value: 0 }, resolution: { value: new Vector2(1, 1) },
                time: { value: 0 }, radius: { value: GATE_RADIUS }, horizon: { value: GATE_HORIZON }, einstein: { value: GATE_EINSTEIN },
                diskInner: { value: DISK_INNER }, diskOuter: { value: DISK_OUTER },
                diskHot: { value: DISK_HOT }, diskCool: { value: DISK_COOL }, diskBrightness: { value: DISK_BRIGHTNESS }, diskSpin: { value: DISK_SPIN }
            },
            transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true
        });
        const mesh = new Mesh(new PlaneGeometry(2, 2), this.material);
        mesh.position.set(x, y, 0);
        mesh.frustumCulled = false;
        this.scene.add(mesh);
    }

    /** After the board is drawn: copies its frame, then draws the gate over it with the same camera. */
    render(renderer: WebGLRenderer, camera: OrthographicCamera | PerspectiveCamera, starCanvas: HTMLCanvasElement | null | undefined): void {
        renderer.getDrawingBufferSize(this.size);
        if (!this.copy || this.copy.image.width !== this.size.x || this.copy.image.height !== this.size.y) {
            this.copy?.dispose();
            this.copy = new FramebufferTexture(this.size.x, this.size.y);
            this.copy.minFilter = this.copy.magFilter = LinearFilter;
        }
        renderer.setRenderTarget(null);
        renderer.copyFramebufferToTexture(this.copy);
        const uniforms = this.material.uniforms;
        uniforms.board!.value = this.copy;
        uniforms.resolution!.value.copy(this.size);
        uniforms.time!.value = (performance.now() - this.start) / 1000;
        if (starCanvas) {
            if (!this.starTexture || this.starTexture.image !== starCanvas) {
                this.starTexture?.dispose();
                // as the canvas holds it: premultiplied, and in the screen's colours (the shader passes them on as they are)
                this.starTexture = new CanvasTexture(starCanvas);
                this.starTexture.premultiplyAlpha = true;
                this.starTexture.minFilter = LinearFilter;
            }
            this.starTexture.needsUpdate = true;
            uniforms.stars!.value = this.starTexture;
            const shown = starCanvas.style.display !== 'none' && starCanvas.style.visibility !== 'hidden';
            uniforms.starOpacity!.value = shown ? Number(starCanvas.style.opacity || 1) : 0;
        } else {
            uniforms.starOpacity!.value = 0;
        }
        const autoClear = renderer.autoClear;
        renderer.autoClear = false;
        renderer.render(this.scene, camera);
        renderer.autoClear = autoClear;
    }

    dispose(): void {
        this.copy?.dispose();
        this.starTexture?.dispose();
        this.material.dispose();
    }
}
