// 3D view: the sky round the board, drawn by StarField on its canvas (behind the board) in place of
// its flat star layers. The flat layers and the map picture (#background, a CSS picture fixed to the
// screen) do not turn and tilt with the 3D camera as anything infinitely far would, so they read as
// marks on the lens; the sky turns exactly with the camera and never moves with panning.
//
// One full-screen triangle; the fragment shader works out each pixel's direction (board frame: z up,
// the board below) and draws:
// - the map picture, as a dome under the board: centred straight down, its middle under the camera
//   (azimuthal equal-area: r grows with sin(angle from straight down / 2)). Its shorter side's edges
//   are PICTURE_EDGE_ANGLE from straight down, so the camera sees a good part of it, not enlarged
//   too far; towards its edges it fades into a blurred glow of its edge colours (a small mipmap
//   level), dimming towards the horizon, and it is never drawn above the horizon
//   (PICTURE_FADE: the pinch straight up is never seen). Its painted stars are taken out on load
//   (removeStars.ts): enlarged they were soft blobs. Dimmed as tactical.css dims #background;
// - in a nebula (gamedata.rules.nebula), its gas all round, over the picture: nebulaPainting's tile in its two
//   layers, as the 2D board's (opacities and turns the same, sizes in radians: NEBULA_SKY_TILES), wrapped round the
//   sphere by three projections blended by the direction (triplanar). At full brightness, as on the 2D board;
// - in an electromagnetic storm, lightning far off in its clouds (skyLightning.ts): bolts as segments between
//   directions (a glow and a white core, pixel widths), and flashes lighting the gas round them;
// - stars, generated from the direction (a hash per cell of a grid on the sphere, three layers),
//   sharp at any resolution, twinkling.
import { BufferGeometry, CanvasTexture, ClampToEdgeWrapping, RepeatWrapping, Vector3, Vector4, Float32BufferAttribute, Matrix4, Mesh, OrthographicCamera, Scene, ShaderMaterial, SRGBColorSpace, Texture, Vector2 } from 'three';
import { removeStars, starRadiusFor } from './removeStars';
import { NEBULA_LAYERS } from './nebulaPainting';
import { MAX_SKY_FLASHES, MAX_SKY_SEGMENTS, SKY_FLASH_RADIUS, SkyLightning, type SkyLightningUniforms } from './skyLightning';
import type { PerspectiveCamera, WebGLRenderer } from 'three';

/** The picture's brightness as the eye sees it (sRGB): 20%, so the sky stays subtle (user, 2026-12-05). */
export const PICTURE_BRIGHTNESS = 0.2;
/** Share of the small stars drawn at half brightness (the big glowing ones never are). */
export const DIM_STARS = 0.9;
/** All the generated stars' brightness (1 = as designed; lower to dim every star alike). */
export const STAR_BRIGHTNESS = 0.3;
/** Degrees from straight down at which the picture's shorter side ends (its longer side reaches further). */
export const PICTURE_EDGE_ANGLE = 60;
/** Share of the picture, from each edge inwards, over which it fades out. */
export const PICTURE_EDGE_FADE = 0.3;
/** Past its edges: a blurred glow of the picture's edge colours, this bright against the picture. */
export const PICTURE_GLOW = 1;
/** The nebula's two layers' tile sizes on the sky (radians a tile; the same ratio as the board's NEBULA_LAYERS). */
export const NEBULA_SKY_TILES: readonly [number, number] = [0.9, 0.9 * 41.3 / 26];
/** Angles from straight down (degrees) over which the picture fades to black. */
export const PICTURE_FADE: readonly [number, number] = [95, 130];

const VERTEX = /* glsl */ `
varying vec2 vNdc;
void main() {
    vNdc = position.xy;
    gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const FRAGMENT = /* glsl */ `
uniform mat4 inverseViewProjection; // camera rotation only: the sky is infinitely far
uniform sampler2D picture;
uniform float hasPicture;
uniform vec2 pictureAspect;  // the picture's half sides in halves of its shorter side
uniform float edgeAngle;     // radians from straight down
uniform float edgeFade;
uniform float glowLevel;
uniform float glowStrength;
uniform float glowFalloff;
uniform vec2 pictureFade;    // radians from straight down
uniform float brightness;
uniform float dimStars;     // share of the small stars at half brightness
uniform float starBrightness;
uniform sampler2D nebula;
uniform float hasNebula;
uniform vec2 nebulaTile;     // radians a tile, per layer
uniform vec2 nebulaTurn;     // each layer's turn
uniform vec2 nebulaOpacity;
uniform float nebulaBrightness; // linear
uniform vec3 boltFrom[MAX_SEGMENTS];
uniform vec3 boltTo[MAX_SEGMENTS];
uniform float boltLevel[MAX_SEGMENTS];
uniform int boltCount;
uniform vec4 flashes[MAX_FLASHES];  // direction, strength
uniform float flashRadius;
uniform float pixelAngle;    // radians per pixel at the screen centre
uniform float time;
uniform float seed;
varying vec2 vNdc;

const float PI = 3.14159265;

vec4 hash4(vec3 p) {
    vec4 q = vec4(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)),
                  dot(p, vec3(113.5, 271.9, 124.6)), dot(p, vec3(201.7, 97.3, 157.9)));
    return fract(sin(q + seed) * 43758.5453);
}

// one layer of stars: cells per radian, share of cells with a star, size in pixels, brightness
vec3 stars(vec3 d, float cells, float share, vec2 size, float glow, float bright) {
    vec3 p = d * cells;
    vec3 cell = floor(p);
    vec4 h = hash4(cell);
    if (h.x > share) return vec3(0.0);
    vec4 k = hash4(cell + 17.0);
    vec3 star = normalize(cell + 0.3 + 0.4 * h.yzw) * cells;
    float px = length(p - star) / cells / pixelAngle;
    float radius = mix(size.x, size.y, k.x);
    float wave = 0.5 + 0.5 * sin(time * (0.6 + 2.5 * k.y) + k.z * 6.2832);
    float depth = k.w < 0.15 ? 0.6 : 0.2;
    float light = (0.45 + 0.55 * h.y) * (1.0 - depth * (1.0 - wave * wave * wave));
    float shape = smoothstep(radius, radius * 0.35, px);
    if (glow > 0.0) shape += exp(-px / radius * 1.2) * 0.35 * glow;
    vec3 tint = k.z < 0.25 ? vec3(0.8, 0.92, 1.0) : k.z > 0.85 ? vec3(1.0, 0.93, 0.75) : vec3(0.93, 0.94, 0.96);
    // most small stars at half brightness, a few left bright; the glowing ones all bright
    if (glow == 0.0 && hash4(cell + 31.0).x < dimStars) light *= 0.5;
    return tint * light * shape * bright * starBrightness;
}

// a layer of the nebula's tile wrapped round the sky: three flat projections, blended by the direction
vec4 nebulaLayer(vec3 d, float tile, float turn) {
    vec3 w = pow(abs(d), vec3(4.0));
    w /= w.x + w.y + w.z;
    mat2 r = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
    return texture(nebula, r * d.yz / tile) * w.x + texture(nebula, r * d.xz / tile) * w.y + texture(nebula, r * d.xy / tile) * w.z;
}

void main() {
    vec4 far = inverseViewProjection * vec4(vNdc, 1.0, 1.0);
    vec3 d = normalize(far.xyz / far.w);
    vec3 colour = vec3(0.0);

    if (hasPicture > 0.5) {
        float fromDown = acos(clamp(-d.z, -1.0, 1.0));
        float r = sin(fromDown / 2.0) / sin(edgeAngle / 2.0);
        vec2 around = length(d.xy) > 1e-6 ? normalize(d.xy) : vec2(0.0);
        // the picture as seen from above, its top to the board's +y; -1..1 edge to edge
        vec2 q = r * around / pictureAspect;
        float above = 1.0 - smoothstep(pictureFade.x, pictureFade.y, fromDown);
        // the picture, sharp, fading out towards its edges
        vec2 edge = smoothstep(vec2(1.0), vec2(1.0 - edgeFade), abs(q));
        float sharp = edge.x * edge.y;
        vec3 picked = sharp > 0.0 ? texture(picture, 0.5 + 0.5 * q).rgb : vec3(0.0);
        // past them, a glow of its edge colours (a small mipmap level: blurred), dimming outwards
        float beyond = max(max(abs(q.x), abs(q.y)) - 1.0, 0.0);
        vec3 glow = textureLod(picture, clamp(0.5 + 0.5 * q, 0.0, 1.0), glowLevel).rgb * exp(-beyond * glowFalloff);
        colour += mix(glow * glowStrength, picked, sharp) * brightness * above;
    }

    // the storm's flashes: the gas round them lit from inside
    float lit = 0.0;
    for (int i = 0; i < MAX_FLASHES; i++) {
        if (flashes[i].w <= 0.0) continue;
        vec3 off = d - flashes[i].xyz;
        lit += flashes[i].w * exp(-dot(off, off) / (flashRadius * flashRadius));
    }

    if (hasNebula > 0.5) {
        float gasLight = nebulaBrightness * (1.0 + lit * 4.0);
        vec4 a = nebulaLayer(d, nebulaTile.x, nebulaTurn.x);
        colour = mix(colour, a.rgb * gasLight, a.a * nebulaOpacity.x);
        vec4 b = nebulaLayer(d, nebulaTile.y, nebulaTurn.y);
        colour = mix(colour, b.rgb * gasLight, b.a * nebulaOpacity.y);
    }
    colour += vec3(0.25, 0.45, 1.0) * lit * 0.05;

    // the storm's bolts: each segment's distance in pixels, a white core and a blue glow
    for (int i = 0; i < MAX_SEGMENTS; i++) {
        if (i >= boltCount) break;
        vec3 a = boltFrom[i];
        vec3 ab = boltTo[i] - a;
        float t = clamp(dot(d - a, ab) / max(dot(ab, ab), 1e-9), 0.0, 1.0);
        float px = length(d - a - ab * t) / pixelAngle;
        float level = boltLevel[i];
        float core = smoothstep(1.6, 0.5, px);
        float glow = exp(-px / 5.0) * 0.45;
        colour += (vec3(0.93, 0.97, 1.0) * core + vec3(0.3, 0.55, 1.0) * glow) * level;
    }

    // a pixel's colour costs the same however many stars there are: dense faint layers are free.
    // A layer's cells stay several pixels across (pixelAngle ~0.001 rad), wider than its stars.
    colour += stars(d, 150.0, 0.16, vec2(0.8, 1.2), 0.0, 0.55);
    colour += stars(d, 90.0, 0.12, vec2(1.0, 1.5), 0.0, 0.8);
    colour += stars(d, 45.0, 0.10, vec2(1.3, 2.0), 0.0, 1.0);
    colour += stars(d, 18.0, 0.08, vec2(1.6, 2.6), 0.4, 1.0);

    gl_FragColor = vec4(colour, 1.0);
    #include <colorspace_fragment>
}`;

/** The picture's half sides in halves of its shorter side (1280 x 720: 1.78, 1). */
export function pictureAspect(width: number, height: number): Vector2 {
    const shorter = Math.min(width, height) || 1;
    return new Vector2(width / shorter, height / shorter);
}

/** The picture on a canvas, its painted stars taken out (removeStars.ts; in a worker where there are workers). */
export async function starlessCanvas(image: HTMLImageElement): Promise<HTMLCanvasElement> {
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return canvas;
    context.drawImage(image, 0, 0);
    const data = context.getImageData(0, 0, canvas.width, canvas.height);
    const radius = starRadiusFor(canvas.width, canvas.height);
    data.data.set(await starless(data.data, canvas.width, canvas.height, radius));
    context.putImageData(data, 0, 0);
    return canvas;
}

function starless(pixels: Uint8ClampedArray, width: number, height: number, radius: number): Promise<Uint8ClampedArray> {
    if (typeof Worker === 'undefined') return Promise.resolve(removeStars(pixels, width, height, radius));
    return new Promise((resolve) => {
        const worker = new Worker(new URL('./removeStars.worker.ts', import.meta.url), { type: 'module' });
        const done = (result: Uint8ClampedArray) => { worker.terminate(); resolve(result); };
        worker.onmessage = (event: MessageEvent<Uint8ClampedArray>) => done(event.data);
        worker.onerror = () => done(removeStars(pixels, width, height, radius));
        worker.postMessage({ pixels, width, height, radius });
    });
}

export class SkyDome {
    readonly scene = new Scene();
    readonly material: ShaderMaterial;
    private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    private readonly rotation = new Matrix4();
    private texture: Texture | null = null;
    private pictureUrl: string | null = null;
    private nebulaCanvas: HTMLCanvasElement | null = null;
    private nebulaTexture: Texture | null = null;
    private lightning: SkyLightning | null = null;
    private readonly forward = new Vector3();

    constructor(seed: number, private readonly onPicture: () => void = () => undefined) {
        this.material = new ShaderMaterial({
            defines: { MAX_SEGMENTS: MAX_SKY_SEGMENTS, MAX_FLASHES: MAX_SKY_FLASHES },
            vertexShader: VERTEX,
            fragmentShader: FRAGMENT,
            uniforms: {
                inverseViewProjection: { value: new Matrix4() },
                picture: { value: null },
                hasPicture: { value: 0 },
                pictureAspect: { value: new Vector2(1, 1) },
                edgeAngle: { value: PICTURE_EDGE_ANGLE * Math.PI / 180 },
                edgeFade: { value: PICTURE_EDGE_FADE },
                glowLevel: { value: 8 },
                glowStrength: { value: PICTURE_GLOW },
                glowFalloff: { value: 0.8 },
                pictureFade: { value: new Vector2(PICTURE_FADE[0] * Math.PI / 180, PICTURE_FADE[1] * Math.PI / 180) },
                // the shader's colours are linear: 20% as seen is about 0.2^2.2 of the light
                brightness: { value: Math.pow(PICTURE_BRIGHTNESS, 2.2) },
                dimStars: { value: DIM_STARS },
                starBrightness: { value: STAR_BRIGHTNESS },
                nebula: { value: null },
                hasNebula: { value: 0 },
                nebulaBrightness: { value: 1 },
                boltFrom: { value: Array.from({ length: MAX_SKY_SEGMENTS }, () => new Vector3()) },
                boltTo: { value: Array.from({ length: MAX_SKY_SEGMENTS }, () => new Vector3()) },
                boltLevel: { value: new Array<number>(MAX_SKY_SEGMENTS).fill(0) },
                boltCount: { value: 0 },
                flashes: { value: Array.from({ length: MAX_SKY_FLASHES }, () => new Vector4()) },
                flashRadius: { value: SKY_FLASH_RADIUS },
                nebulaTile: { value: new Vector2(NEBULA_SKY_TILES[0], NEBULA_SKY_TILES[1]) },
                nebulaTurn: { value: new Vector2(NEBULA_LAYERS[0]!.rotation, NEBULA_LAYERS[1]!.rotation) },
                nebulaOpacity: { value: new Vector2(NEBULA_LAYERS[0]!.opacity, NEBULA_LAYERS[1]!.opacity) },
                pixelAngle: { value: 0.001 },
                time: { value: 0 },
                seed: { value: (seed % 1000) * 0.731 }
            },
            depthTest: false,
            depthWrite: false
        });
        const geometry = new BufferGeometry();
        // one triangle over the whole screen
        geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
        const mesh = new Mesh(geometry, this.material);
        mesh.frustumCulled = false;
        this.scene.add(mesh);
    }

    /** The map picture to wrap round the board (null: stars only). Loads it once per url. */
    setPicture(url: string | null): void {
        if (url === this.pictureUrl) return;
        this.pictureUrl = url;
        const uniforms = this.material.uniforms;
        uniforms.hasPicture!.value = 0;
        this.texture?.dispose();
        this.texture = null;
        if (!url) return;
        const image = new Image();
        image.onload = async () => {
            const canvas = await starlessCanvas(image);
            if (this.pictureUrl !== url) return;
            const texture = new CanvasTexture(canvas);
            texture.colorSpace = SRGBColorSpace;
            texture.wrapS = texture.wrapT = ClampToEdgeWrapping;
            this.texture = texture;
            uniforms.picture!.value = texture;
            uniforms.pictureAspect!.value = pictureAspect(image.width, image.height);
            uniforms.hasPicture!.value = 1;
            this.onPicture();
        };
        image.src = url;
    }

    /**
     * The nebula's tile (nebulaPainting.getNebulaCanvas) to wrap round the sky (null: none), at `brightness` as the
     * eye sees it (1: as painted).
     */
    setNebula(canvas: HTMLCanvasElement | null, brightness = 1): void {
        this.material.uniforms.nebulaBrightness!.value = Math.pow(brightness, 2.2); // the shader's colours are linear
        if (canvas === this.nebulaCanvas) return;
        this.nebulaCanvas = canvas;
        this.nebulaTexture?.dispose();
        this.nebulaTexture = null;
        const uniforms = this.material.uniforms;
        uniforms.hasNebula!.value = canvas ? 1 : 0;
        if (!canvas) return;
        const texture = new CanvasTexture(canvas);
        texture.colorSpace = SRGBColorSpace;
        texture.wrapS = texture.wrapT = RepeatWrapping;
        this.nebulaTexture = texture;
        uniforms.nebula!.value = texture;
    }

    /** The electromagnetic storm's lightning in the sky (skyLightning.ts): on or off. */
    setLightning(on: boolean): void {
        if (on === Boolean(this.lightning)) return;
        this.lightning = on ? new SkyLightning() : null;
        if (!on) {
            this.material.uniforms.boltCount!.value = 0;
            for (const flash of this.material.uniforms.flashes!.value as Vector4[]) flash.w = 0;
        }
    }

    /** Draws the sky as the board's 3D camera sees it. */
    render(renderer: WebGLRenderer, view: PerspectiveCamera, height: number, time: number): void {
        view.updateMatrixWorld();
        const uniforms = this.material.uniforms;
        // the camera's turn alone: the sky does not move with panning
        this.rotation.extractRotation(view.matrixWorld);
        const viewRotation = this.rotation.clone().invert();
        (uniforms.inverseViewProjection!.value as Matrix4).multiplyMatrices(view.projectionMatrix, viewRotation).invert();
        uniforms.pixelAngle!.value = 2 * Math.tan((view.fov * Math.PI) / 360) / Math.max(1, height);
        uniforms.time!.value = time;
        if (this.lightning) {
            view.getWorldDirection(this.forward);
            this.lightning.update(performance.now(), this.forward, uniforms as unknown as SkyLightningUniforms);
        }
        renderer.render(this.scene, this.camera);
    }

    dispose(): void {
        this.texture?.dispose();
        this.nebulaTexture?.dispose();
        this.material.dispose();
        (this.scene.children[0] as Mesh).geometry.dispose();
    }
}
