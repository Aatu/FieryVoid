// 3D view: the sky round the board, drawn by StarField on its canvas (behind the board) in place of
// its flat star layers. The flat layers and the map picture (#background, a CSS picture fixed to the
// screen) do not turn and tilt with the 3D camera as anything infinitely far would, so they read as
// marks on the lens; the sky turns exactly with the camera and never moves with panning.
//
// One full-screen triangle; the fragment shader works out each pixel's direction (board frame: z up,
// the board below) and draws:
// - the map picture, as a dome under the board: centred straight down, its middle under the camera,
//   wrapping up to a pinch point straight up (azimuthal equal-area: r grows with sin(angle from
//   straight down / 2)). Past the picture's edges it mirrors (no seam). Above the horizon it fades to
//   black, so the pinch is never seen (the camera sees at most a little past the horizon anyway:
//   cameraRig3D TILT_MAX + half its FOV). Dimmed as tactical.css dims #background;
// - stars, generated from the direction (a hash per cell of a grid on the sphere, three layers),
//   sharp at any resolution, twinkling.
import { Mesh, OrthographicCamera, BufferGeometry, Float32BufferAttribute, Matrix4, MirroredRepeatWrapping, Scene, ShaderMaterial, SRGBColorSpace, Texture, TextureLoader, Vector2 } from 'three';
import type { PerspectiveCamera, WebGLRenderer } from 'three';

/** tactical.css: #background { filter: brightness(0.2) }. */
export const PICTURE_BRIGHTNESS = 0.2;
/** The picture's radius at the horizon, in halves of its shorter side (1: the shorter side's edge). */
export const PICTURE_HORIZON_RADIUS = 1.0;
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
uniform float horizonRadius;
uniform vec2 pictureFade;    // radians from straight down
uniform float brightness;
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
    return tint * light * shape * bright;
}

void main() {
    vec4 far = inverseViewProjection * vec4(vNdc, 1.0, 1.0);
    vec3 d = normalize(far.xyz / far.w);
    vec3 colour = vec3(0.0);

    if (hasPicture > 0.5) {
        float fromDown = acos(clamp(-d.z, -1.0, 1.0));
        float r = sin(fromDown / 2.0) / sin(PI / 4.0) * horizonRadius;
        vec2 around = length(d.xy) > 1e-6 ? normalize(d.xy) : vec2(0.0);
        // the picture as seen from above, its top to the board's +y
        vec2 uv = 0.5 + 0.5 * r * around / pictureAspect;
        float fade = 1.0 - smoothstep(pictureFade.x, pictureFade.y, fromDown);
        colour += texture2D(picture, uv).rgb * brightness * fade;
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

export class SkyDome {
    readonly scene = new Scene();
    readonly material: ShaderMaterial;
    private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    private readonly rotation = new Matrix4();
    private texture: Texture | null = null;
    private pictureUrl: string | null = null;

    constructor(seed: number, private readonly onPicture: () => void = () => undefined) {
        this.material = new ShaderMaterial({
            vertexShader: VERTEX,
            fragmentShader: FRAGMENT,
            uniforms: {
                inverseViewProjection: { value: new Matrix4() },
                picture: { value: null },
                hasPicture: { value: 0 },
                pictureAspect: { value: new Vector2(1, 1) },
                horizonRadius: { value: PICTURE_HORIZON_RADIUS },
                pictureFade: { value: new Vector2(PICTURE_FADE[0] * Math.PI / 180, PICTURE_FADE[1] * Math.PI / 180) },
                // as the browser's CSS brightness(), which scales the linear colours (checked by eye against 2D)
                brightness: { value: PICTURE_BRIGHTNESS },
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
        new TextureLoader().load(url, (texture) => {
            if (this.pictureUrl !== url) { texture.dispose(); return; }
            texture.colorSpace = SRGBColorSpace;
            texture.wrapS = texture.wrapT = MirroredRepeatWrapping;
            texture.needsUpdate = true;
            const image = texture.image as { width: number; height: number };
            this.texture = texture;
            uniforms.picture!.value = texture;
            uniforms.pictureAspect!.value = pictureAspect(image.width, image.height);
            uniforms.hasPicture!.value = 1;
            this.onPicture();
        });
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
        renderer.render(this.scene, this.camera);
    }

    dispose(): void {
        this.texture?.dispose();
        this.material.dispose();
        (this.scene.children[0] as Mesh).geometry.dispose();
    }
}
