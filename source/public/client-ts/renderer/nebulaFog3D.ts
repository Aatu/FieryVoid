// 3D view, EXPERIMENT (a temporary button, EwButtons' Fog): two ways to put nebula gas among the ships, to compare.
// - 'drift': three flat sheets of noise at different heights, each drifting its own way: cheap (a few noise
//   lookups a pixel), but flat: seen edge-on they fade out.
// - 'volume': true volumetric fog: a box over the board, each pixel marching through it (VOLUME_STEPS samples of
//   3D noise that drifts and churns), its light gathered front to back. Heavier, but it has depth from any angle.
// Drawn after the board (as the jump cones), in its own scene in world units (z up, the board at 0, a ship's middle
// at about 25), round where the camera looks. Depth-tested against the ships: gas in front of one covers it; the
// volume stops at the box's far side, so behind a ship it is cut off (no depth texture: a quick example).
import { BackSide, BoxGeometry, Color, DoubleSide, Mesh, PlaneGeometry, Scene, ShaderMaterial, Vector3, type PerspectiveCamera, type WebGLRenderer } from 'three';
import { NEBULA_HUES } from './terrain/nebulaPainting';

export type FogMode = 'off' | 'drift' | 'volume';
export const FOG_MODES: readonly FogMode[] = ['off', 'drift', 'volume'];
/** How often the board redraws while the fog shows (ms): it drifts slowly, 30 a second is plenty. */
export const FOG_FRAME_MS = 33;
/** The fog's reach round where the camera looks (world units; a hex is about 87 across). */
const FOG_RADIUS = 2600;
/** The volume's height over the board (world units). */
const VOLUME_HEIGHT = 90;
const VOLUME_STEPS = 48;

const hue = (index: number) => new Color(...(NEBULA_HUES[index] as number[]).map((c) => c / 255) as [number, number, number]);

const NOISE = /* glsl */ `
float fogHash(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
}
float fogNoise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
        mix(mix(fogHash(i), fogHash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(fogHash(i + vec3(0.0, 1.0, 0.0)), fogHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
        mix(mix(fogHash(i + vec3(0.0, 0.0, 1.0)), fogHash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(fogHash(i + vec3(0.0, 1.0, 1.0)), fogHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
        f.z);
}
float fogFbm(vec3 p, int octaves) {
    float sum = 0.0, amplitude = 0.5, total = 0.0;
    for (int i = 0; i < 5; i++) {
        if (i >= octaves) break;
        sum += fogNoise(p) * amplitude;
        total += amplitude;
        p = p * 2.03 + vec3(11.7, 3.1, 7.3);
        amplitude *= 0.5;
    }
    return sum / total;
}
`;

const WORLD_VERTEX = /* glsl */ `
varying vec3 vWorld;
void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
}`;

const DRIFT_FRAGMENT = /* glsl */ NOISE + `
uniform float time;
uniform vec2 drift;      // world units a second
uniform float scale;     // noise cells per world unit
uniform float opacity;
uniform vec3 colourA;
uniform vec3 colourB;
uniform vec3 centre;
uniform float radius;
varying vec3 vWorld;
void main() {
    vec2 p = (vWorld.xy - drift * time) * scale;
    // slow churn: the noise's third axis moves with time, so the gas changes shape as it drifts
    float n = fogFbm(vec3(p, time * 0.02 + vWorld.z * 0.01), 5);
    float density = smoothstep(0.42, 0.78, n);
    float tint = fogFbm(vec3(p * 0.35, 5.0), 3);
    vec3 colour = mix(colourA, colourB, smoothstep(0.35, 0.65, tint));
    // fade out towards the edge of the reach, and when seen edge-on (a flat sheet shows as streaks)
    float edge = 1.0 - smoothstep(radius * 0.55, radius, length(vWorld.xy - centre.xy));
    vec3 view = normalize(vWorld - cameraPosition);
    float face = smoothstep(0.08, 0.35, abs(view.z));
    gl_FragColor = vec4(colour, density * opacity * edge * face);
    #include <colorspace_fragment>
}`;

const VOLUME_FRAGMENT = /* glsl */ NOISE + `
uniform float time;
uniform vec3 boxMin;
uniform vec3 boxMax;
uniform vec3 centre;
uniform float radius;
uniform vec3 colourA;
uniform vec3 colourB;
uniform float density;
varying vec3 vWorld;

// how thick the gas is at p: drifting 3D noise, thinning towards the box's top and bottom and the reach's edge
float gas(vec3 p) {
    vec3 q = p * vec3(0.0022, 0.0022, 0.012) + vec3(time * 0.012, time * 0.006, time * 0.01);
    float n = fogFbm(q, 4);
    float height = (p.z - boxMin.z) / (boxMax.z - boxMin.z);
    float layer = smoothstep(0.0, 0.25, height) * (1.0 - smoothstep(0.55, 1.0, height));
    float edge = 1.0 - smoothstep(radius * 0.5, radius, length(p.xy - centre.xy));
    return max(n - 0.52, 0.0) * 3.0 * layer * edge;
}

void main() {
    vec3 origin = cameraPosition;
    vec3 dir = normalize(vWorld - origin);
    // where the ray enters and leaves the box (it leaves at this back face)
    vec3 inv = 1.0 / dir;
    vec3 t0 = (boxMin - origin) * inv;
    vec3 t1 = (boxMax - origin) * inv;
    vec3 tNear = min(t0, t1);
    float enter = max(max(max(tNear.x, tNear.y), tNear.z), 0.0);
    float leave = length(vWorld - origin);
    if (leave <= enter) discard;
    float step = (leave - enter) / float(STEPS);
    // a little jitter per pixel hides the steps' banding
    float jitter = fogHash(vec3(gl_FragCoord.xy, time));
    vec3 light = vec3(0.0);
    float transmittance = 1.0;
    for (int i = 0; i < STEPS; i++) {
        vec3 p = origin + dir * (enter + (float(i) + jitter) * step);
        float d = gas(p);
        if (d <= 0.0) continue;
        // lit from above: thinner gas over it, brighter
        float above = gas(p + vec3(0.0, 0.0, 12.0));
        float lit = 0.55 + 0.45 * exp(-above * 3.0);
        float tint = fogNoise(p * 0.0012 + 3.0);
        vec3 colour = mix(colourA, colourB, tint) * lit;
        float absorb = 1.0 - exp(-d * density * step);
        light += transmittance * absorb * colour;
        transmittance *= 1.0 - absorb;
        if (transmittance < 0.03) break;
    }
    gl_FragColor = vec4(light / max(1.0 - transmittance, 1e-4), 1.0 - transmittance);
    #include <colorspace_fragment>
}`;

/** The two fogs; one (or neither) shows. */
export class NebulaFog {
    mode: FogMode = 'off';
    private readonly scene = new Scene();
    private readonly sheets: Mesh[] = [];
    private readonly volume: Mesh;
    private readonly start = performance.now();
    private readonly centre = new Vector3();

    constructor() {
        const layers = [
            { z: 6, drift: [9, 3], scale: 0.0016, opacity: 0.4, a: 0, b: 2 },
            { z: 32, drift: [-5, 7], scale: 0.0024, opacity: 0.3, a: 3, b: 1 },
            { z: 60, drift: [4, -6], scale: 0.0011, opacity: 0.25, a: 1, b: 0 }
        ];
        for (const layer of layers) {
            const sheet = new Mesh(new PlaneGeometry(FOG_RADIUS * 2, FOG_RADIUS * 2), new ShaderMaterial({
                vertexShader: WORLD_VERTEX, fragmentShader: DRIFT_FRAGMENT,
                uniforms: {
                    time: { value: 0 }, drift: { value: layer.drift }, scale: { value: layer.scale }, opacity: { value: layer.opacity },
                    colourA: { value: hue(layer.a) }, colourB: { value: hue(layer.b) }, centre: { value: this.centre }, radius: { value: FOG_RADIUS }
                },
                transparent: true, depthWrite: false, side: DoubleSide
            }));
            sheet.position.z = layer.z;
            sheet.frustumCulled = false;
            this.sheets.push(sheet);
            this.scene.add(sheet);
        }
        this.volume = new Mesh(new BoxGeometry(FOG_RADIUS * 2, FOG_RADIUS * 2, VOLUME_HEIGHT), new ShaderMaterial({
            vertexShader: WORLD_VERTEX, fragmentShader: VOLUME_FRAGMENT,
            defines: { STEPS: VOLUME_STEPS },
            uniforms: {
                time: { value: 0 }, boxMin: { value: new Vector3() }, boxMax: { value: new Vector3() }, centre: { value: this.centre },
                radius: { value: FOG_RADIUS }, colourA: { value: hue(0) }, colourB: { value: hue(1) }, density: { value: 0.012 }
            },
            transparent: true, depthWrite: false, side: BackSide
        }));
        this.volume.frustumCulled = false;
        this.scene.add(this.volume);
        this.setMode('off');
    }

    /** The next mode (the button): off, drift, volume, off... */
    cycle(): FogMode {
        this.setMode(FOG_MODES[(FOG_MODES.indexOf(this.mode) + 1) % FOG_MODES.length]!);
        return this.mode;
    }

    setMode(mode: FogMode): void {
        this.mode = mode;
        for (const sheet of this.sheets) sheet.visible = mode === 'drift';
        this.volume.visible = mode === 'volume';
    }

    /** After the board is drawn (its depth kept): the fog round `target` (where the camera looks, world units). */
    render(renderer: WebGLRenderer, camera: PerspectiveCamera, target: { x: number; y: number }): void {
        if (this.mode === 'off') return;
        const time = (performance.now() - this.start) / 1000;
        // the meshes follow the view (whole cells, so the noise does not slide: it is in world units anyway)
        this.centre.set(target.x, target.y, 0);
        for (const sheet of this.sheets) {
            sheet.position.x = target.x;
            sheet.position.y = target.y;
            (sheet.material as ShaderMaterial).uniforms.time!.value = time;
        }
        this.volume.position.set(target.x, target.y, VOLUME_HEIGHT / 2);
        const uniforms = (this.volume.material as ShaderMaterial).uniforms;
        uniforms.time!.value = time;
        (uniforms.boxMin!.value as Vector3).set(target.x - FOG_RADIUS, target.y - FOG_RADIUS, 0);
        (uniforms.boxMax!.value as Vector3).set(target.x + FOG_RADIUS, target.y + FOG_RADIUS, VOLUME_HEIGHT);
        const autoClear = renderer.autoClear;
        renderer.autoClear = false;
        renderer.render(this.scene, camera);
        renderer.autoClear = autoClear;
    }
}
