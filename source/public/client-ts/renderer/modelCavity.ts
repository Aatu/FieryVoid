// 3D view: screen-space cavity shading for the ship models, as Blender's viewport "Cavity" does:
// ridges (outward corners) are brightened and grooves (inward corners) darkened, which brings out the
// hulls' panel lines and edges under harsh light.
//
// 1. Pre-pass, before each 3D frame (ModelCavity.render): only the models (they are on CAVITY_LAYER)
//    are drawn into an off-screen half-float texture (8 bytes a pixel; plenty for normals, and for
//    distances out to where the shading has faded), each pixel holding the surface's view-space normal
//    (rgb) and its distance from the camera (a; 0 = no model there).
// 2. The models' own material (patchCavity) reads that texture round its pixel: where the normals
//    spread apart across the pixel (their divergence) the surface bends outward, a ridge; where they
//    close in, a groove. A neighbour much further or nearer than the pixel is another part of the
//    ship in front of or behind it, not the same surface, and is left out, so overlaps draw no line.
//
// The board is untouched: its objects are not on CAVITY_LAYER and its materials are not patched.
import { OVERLAY_APPLY, OVERLAY_DECLARATIONS, overlayUniformsOf } from './modelOverlay';
import { Color, DoubleSide, HalfFloatType, NearestFilter, ShaderMaterial, Vector2, WebGLRenderTarget } from 'three';
import type { Material, PerspectiveCamera, Scene, WebGLRenderer } from 'three';

/** The layer the models are on (as well as layer 0), so the pre-pass draws them alone. */
export const CAVITY_LAYER = 1;
/** How far apart (screen pixels) the normals are compared: wider = broader, softer lines. */
export const CAVITY_RADIUS = 1.5;
/** Ridges: how much they are brightened (times the light already there), plus a little light of their own. */
export const CAVITY_RIDGE = 2;
export const CAVITY_RIDGE_LIGHT = 0.05;
/** Grooves: how much they are darkened (0 = not at all, 1 = to black at a sharp groove). */
export const CAVITY_VALLEY = 1.0;
/**
 * Overlap check: a neighbour counts as the same surface if its distance differs by less than this
 * many times what a surface at 45° would differ by. Higher = steep slopes still count, but more
 * false lines where parts overlap.
 */
export const CAVITY_SLOPE = 4;
/**
 * Fade with distance: the shading is full while a screen pixel covers at most CAVITY_FADE_START game
 * units (the 3D zoom's measure) and gone at CAVITY_FADE_END. Further away the panel lines are finer
 * than a pixel and would only flicker as the camera moves. Measured per pixel, so a far ship fades
 * while a near one keeps its lines; in device pixels, so a sharper screen keeps them further out.
 */
export const CAVITY_FADE_START = 0.3;
export const CAVITY_FADE_END = 0.6;

/** Shared by every patched material, so one update reaches them all. */
export const cavityUniforms = {
    cavityMap: { value: null as unknown },
    cavityTexel: { value: new Vector2(1, 1) },
    cavityRadius: { value: CAVITY_RADIUS },
    cavityPixelAngle: { value: 0.001 },
    cavitySlope: { value: CAVITY_SLOPE },
    cavityFadeStart: { value: CAVITY_FADE_START },
    cavityFadeEnd: { value: CAVITY_FADE_END },
    cavityRidge: { value: CAVITY_RIDGE },
    cavityRidgeLight: { value: CAVITY_RIDGE_LIGHT },
    cavityValley: { value: CAVITY_VALLEY },
    /** 0 until a pre-pass has filled cavityMap: the shading is off. */
    cavityOn: { value: 0 },
};

const CAVITY_DECLARATIONS = /* glsl */ `
uniform sampler2D cavityMap;
uniform vec2 cavityTexel;
uniform float cavityRadius;
uniform float cavityPixelAngle;
uniform float cavitySlope;
uniform float cavityFadeStart;
uniform float cavityFadeEnd;
uniform float cavityRidge;
uniform float cavityRidgeLight;
uniform float cavityValley;
uniform float cavityOn;

// a neighbour's normal if it is the same surface, otherwise the pixel's own
vec3 cavityNeighbour(vec2 uv, vec4 centre, float tolerance) {
    vec4 s = texture2D(cavityMap, uv);
    return (s.a > 0.0 && abs(s.a - centre.a) < tolerance) ? s.xyz : centre.xyz;
}

// > 0 on a ridge, < 0 in a groove (the divergence of the view-space normals)
float cavityCurvature() {
    vec2 uv = gl_FragCoord.xy * cavityTexel;
    vec4 centre = texture2D(cavityMap, uv);
    if (centre.a <= 0.0) return 0.0;
    // game units one pixel covers here: too many and the lines would flicker
    float fade = 1.0 - smoothstep(cavityFadeStart, cavityFadeEnd, centre.a * cavityPixelAngle);
    if (fade <= 0.0) return 0.0;
    vec2 step = cavityTexel * cavityRadius;
    // what the distance may change by across cavityRadius pixels on one surface
    float tolerance = centre.a * cavityPixelAngle * cavityRadius * cavitySlope;
    vec3 left = cavityNeighbour(uv - vec2(step.x, 0.0), centre, tolerance);
    vec3 right = cavityNeighbour(uv + vec2(step.x, 0.0), centre, tolerance);
    vec3 down = cavityNeighbour(uv - vec2(0.0, step.y), centre, tolerance);
    vec3 up = cavityNeighbour(uv + vec2(0.0, step.y), centre, tolerance);
    return fade * 0.5 * ((right.x - left.x) + (up.y - down.y));
}
`;

const CAVITY_APPLY = /* glsl */ `
if (cavityOn > 0.5) {
    float curvature = cavityCurvature();
    float ridge = clamp(curvature, 0.0, 1.0);
    float groove = clamp(-curvature, 0.0, 1.0);
    outgoingLight = outgoingLight * (1.0 + ridge * cavityRidge) + vec3(ridge * cavityRidgeLight);
    outgoingLight *= 1.0 - groove * cavityValley;
}
`;

/**
 * A texture drawn over the material's base colour (Blender's decal set-up, which glTF cannot hold):
 * where the texture is see-through the base colour (baseColorFactor) shows, and the surface stays
 * solid. Replaces three's map_fragment (diffuseColor *= texture) for a material marked
 * userData.textureOverBase. A fully opaque texture over a white base colour (the usual export)
 * draws exactly as before.
 */
export const TEXTURE_OVER_BASE = /* glsl */ `
#ifdef USE_MAP
    vec4 sampledDiffuseColor = texture2D( map, vMapUv );
    diffuseColor.rgb = mix( diffuseColor.rgb, sampledDiffuseColor.rgb, sampledDiffuseColor.a );
#endif
`;

/**
 * Gives a model material the cavity shading and the zoomed-out side colour (modelOverlay.ts) (once; the clones of a model share their materials),
 * and, if userData.textureOverBase is set, its texture over its base colour (TEXTURE_OVER_BASE).
 */
export function patchCavity(material: Material): void {
    if (material.userData.cavity) return;
    material.userData.cavity = true;
    const overBase = material.userData.textureOverBase === true;
    material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, cavityUniforms, overlayUniformsOf(material));
        shader.fragmentShader = shader.fragmentShader
            .replace('void main() {', CAVITY_DECLARATIONS + OVERLAY_DECLARATIONS + '\nvoid main() {')
            .replace('#include <opaque_fragment>', CAVITY_APPLY + OVERLAY_APPLY + '\n#include <opaque_fragment>');
        if (overBase) shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', TEXTURE_OVER_BASE);
    };
    material.customProgramCacheKey = () => (overBase ? 'fieryvoid-cavity-over-base' : 'fieryvoid-cavity');
    material.needsUpdate = true;
}

/** Draws each model's view-space normal and distance from the camera. */
const NORMAL_DEPTH_VERTEX = /* glsl */ `
varying vec3 vViewNormal;
varying float vDistance;
void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vViewNormal = normalize(normalMatrix * normal);
    vDistance = -viewPosition.z;
    gl_Position = projectionMatrix * viewPosition;
}
`;
const NORMAL_DEPTH_FRAGMENT = /* glsl */ `
varying vec3 vViewNormal;
varying float vDistance;
void main() {
    vec3 n = normalize(vViewNormal);
    gl_FragColor = vec4(gl_FrontFacing ? n : -n, vDistance);
}
`;

const size = new Vector2();

/** The pre-pass: owns the off-screen texture and fills it before each 3D frame. */
export class ModelCavity {
    private target: WebGLRenderTarget | null = null;
    private readonly clearColor = new Color();
    private readonly material = new ShaderMaterial({
        vertexShader: NORMAL_DEPTH_VERTEX,
        fragmentShader: NORMAL_DEPTH_FRAGMENT,
        side: DoubleSide,
    });

    /** Frees the off-screen texture (a page that drops its scene, as the ship editor does). */
    dispose(): void {
        this.target?.dispose();
        this.target = null;
        this.material.dispose();
    }

    /** Draws the models (CAVITY_LAYER) into the texture the patched materials read; call just before the frame. */
    render(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera): void {
        renderer.getDrawingBufferSize(size);
        if (!this.target) {
            this.target = new WebGLRenderTarget(size.x, size.y, { type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter });
        } else if (this.target.width !== size.x || this.target.height !== size.y) {
            this.target.setSize(size.x, size.y);
        }

        // what the pre-pass changes, put back afterwards
        const mask = camera.layers.mask;
        const override = scene.overrideMaterial;
        const environment = scene.environment;
        const shadows = renderer.shadowMap.autoUpdate;
        const clearAlpha = renderer.getClearAlpha();
        const clearColor = renderer.getClearColor(this.clearColor);
        const previousTarget = renderer.getRenderTarget();

        camera.layers.set(CAVITY_LAYER);
        scene.overrideMaterial = this.material;
        scene.environment = null;
        renderer.shadowMap.autoUpdate = false; // the shadow map is for the real frame
        renderer.setClearColor(0x000000, 0);
        renderer.setRenderTarget(this.target);
        renderer.clear();
        renderer.render(scene, camera);

        renderer.setRenderTarget(previousTarget);
        renderer.setClearColor(clearColor, clearAlpha);
        renderer.shadowMap.autoUpdate = shadows;
        scene.environment = environment;
        scene.overrideMaterial = override;
        camera.layers.mask = mask;

        const pixelRatio = renderer.getPixelRatio();
        cavityUniforms.cavityMap.value = this.target.texture;
        cavityUniforms.cavityTexel.value.set(1 / size.x, 1 / size.y);
        cavityUniforms.cavityRadius.value = CAVITY_RADIUS * pixelRatio;
        // how much the view widens per pixel at distance 1 (perspective camera, vertical fov)
        cavityUniforms.cavityPixelAngle.value = 2 * Math.tan((camera.fov * Math.PI) / 360) / size.y;
        cavityUniforms.cavityOn.value = 1;
    }

}
