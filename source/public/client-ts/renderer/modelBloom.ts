// 3D view: the ship models' glowing parts (a .glb material's emissive colour / emissive texture, such
// as engine exhausts) bloom: a soft glow spreads round them over the frame.
//
// After each 3D frame (ModelBloom.render):
// 1. Glow pass: only the models (CAVITY_LAYER, as the cavity pre-pass) are drawn into a half-size
//    off-screen picture, each material swapped for its glow (glowMaterialFor): an emissive one shows
//    its emissive colour and texture, any other is black, so a hull still hides the engines behind it.
// 2. three's UnrealBloomPass blurs that picture at several sizes; its blurred result (without the
//    sharp picture, which the frame already has) is
// 3. added over the frame (the canvas is see-through over the stars: the glow's brightness is its alpha).
// Nothing is drawn while no emissive model is in view.
//
// renderGlow: the same bloom for something else's glow, drawn by its caller into the glow picture (the
// test cone gate's outer cone, gateCone3D.ts, with its own settings).

import {
    Color, CustomBlending, HalfFloatType, Mesh, MeshBasicMaterial, OneFactor, ShaderMaterial, Vector2,
    WebGLRenderTarget, type Material, type MeshStandardMaterial, type Object3D, type PerspectiveCamera,
    type Scene, type Texture, type WebGLRenderer
} from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { CAVITY_LAYER } from './modelCavity';
import { EMBER_BLOOM, EMBER_COLOUR, WEAR_DECLARATIONS, WEAR_VERTEX, WEAR_VERTEX_DECLARATIONS, type WearUniforms } from './modelDamage';

/** The glow's look, tweakable: strength (brightness), radius (0 tight .. 1 wide), threshold (dimmer glow is left out). */
export interface BloomSettings {
    strength: number; radius: number; threshold: number;
    /**
     * How much each of the blur's five sizes adds, smallest first (three's own: 1, 0.8, 0.6, 0.4, 0.2). radius
     * only shifts weight between them a little; for a really tight glow, give the big ones little or none.
     */
    levels?: readonly number[];
}
export const bloomSettings: BloomSettings = { strength: 0.1, radius: 0.1, threshold: 0 };
/** The glow is worked out at this share of the frame's size. */
export const BLOOM_RESOLUTION = 0.5;

/** A material's glow colour and texture: its emissive times emissiveIntensity, or null if it does not glow. */
export function emissiveOf(material: Material): { color: Color; map: Texture | null } | null {
    const m = material as Partial<MeshStandardMaterial>;
    if (!m.emissive) return null;
    const color = m.emissive.clone().multiplyScalar(m.emissiveIntensity ?? 1);
    if (color.r <= 0 && color.g <= 0 && color.b <= 0) return null;
    return { color, map: m.emissiveMap ?? null };
}

const BLACK = new MeshBasicMaterial({ color: 0x000000 });
const BLACK_DOUBLE = new MeshBasicMaterial({ color: 0x000000, side: 2 });
const glows = new WeakMap<Material, MeshBasicMaterial>();

const emberGlows = new WeakMap<Material, MeshBasicMaterial>();

/**
 * A damaged ship's material in the glow pass (modelDamage.ts): its own glow as glowMaterialFor's, and its soot's
 * embers worked out as on the hull, brighter by EMBER_BLOOM. wear: the ship's soot uniforms (its meshes carry them).
 */
function emberGlowFor(material: Material, wear: WearUniforms): MeshBasicMaterial {
    let glow = emberGlows.get(material);
    if (!glow) {
        const emissive = emissiveOf(material);
        glow = new MeshBasicMaterial({ color: emissive?.color ?? 0x000000, map: emissive?.map ?? null, side: material.side });
        glow.userData.glows = true;
        glow.onBeforeCompile = (shader) => {
            Object.assign(shader.uniforms, wear);
            shader.vertexShader = shader.vertexShader
                .replace('void main() {', WEAR_VERTEX_DECLARATIONS + '\nvoid main() {')
                .replace('#include <project_vertex>', '#include <project_vertex>\n' + WEAR_VERTEX);
            shader.fragmentShader = shader.fragmentShader
                .replace('void main() {', WEAR_DECLARATIONS + '\nvoid main() {')
                .replace('#include <opaque_fragment>', `if (modelWearSections[0].w > 0.0) { wearSoot(); outgoingLight += vec3(${EMBER_COLOUR.join(', ')}) * ${EMBER_BLOOM.toFixed(3)} * wearEmber; }\n#include <opaque_fragment>`);
        };
        glow.customProgramCacheKey = () => 'fieryvoid-ember-glow';
        emberGlows.set(material, glow);
    }
    return glow;
}

/**
 * What a material is drawn as in the glow pass: its emissive colour and texture, or black (it hides what is behind).
 * wear: a damaged ship's soot uniforms (its embers glow too: emberGlowFor).
 */
export function glowMaterialFor(material: Material, wear?: WearUniforms): MeshBasicMaterial {
    if (wear) return emberGlowFor(material, wear);
    let glow = glows.get(material);
    if (!glow) {
        const emissive = emissiveOf(material);
        if (!emissive) return material.side === 0 ? BLACK : BLACK_DOUBLE;
        glow = new MeshBasicMaterial({ color: emissive.color, map: emissive.map, side: material.side });
        glow.userData.glows = true;
        glows.set(material, glow);
    }
    return glow;
}

const COMPOSITE_VERTEX = /* glsl */`
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
// premultiplied: the colour is never more than the alpha, so the glow shows over the see-through canvas
const COMPOSITE_FRAGMENT = /* glsl */`
uniform sampler2D tBloom;
varying vec2 vUv;
void main() {
    vec4 glow = linearToOutputTexel(vec4(texture2D(tBloom, vUv).rgb, 1.0));
    vec3 c = clamp(glow.rgb, 0.0, 1.0);
    gl_FragColor = vec4(c, max(c.r, max(c.g, c.b)));
}`;

const size = new Vector2();

/** Swaps every drawn model mesh's material for its glow (see glowMaterialFor); returns the undo and whether anything glows. */
export function swapToGlow(scene: Object3D): { restore: () => void; glowing: boolean } {
    const swapped: [Mesh, Material | Material[]][] = [];
    let glowing = false;
    scene.traverseVisible((object) => {
        if (!(object as Mesh).isMesh || !object.layers.isEnabled(CAVITY_LAYER)) return;
        const mesh = object as Mesh;
        swapped.push([mesh, mesh.material]);
        const wear = mesh.userData.wear as WearUniforms | undefined; // a damaged ship's (modelDamage.ts)
        const glow = Array.isArray(mesh.material) ? mesh.material.map((m) => glowMaterialFor(m, wear)) : glowMaterialFor(mesh.material, wear);
        for (const g of Array.isArray(glow) ? glow : [glow]) if (g.userData.glows) glowing = true;
        mesh.material = glow;
    });
    return { restore: () => { for (const [mesh, material] of swapped) mesh.material = material; }, glowing };
}

/** The bloom: owns its off-screen pictures; draws the glow over each 3D frame just rendered. */
export class ModelBloom {
    private target: WebGLRenderTarget | null = null;
    private pass: UnrealBloomPass | null = null;
    private readonly clearColor = new Color();
    private readonly composite = new FullScreenQuad(new ShaderMaterial({
        uniforms: { tBloom: { value: null } },
        vertexShader: COMPOSITE_VERTEX,
        fragmentShader: COMPOSITE_FRAGMENT,
        blending: CustomBlending,
        blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneFactor,
        depthTest: false,
        depthWrite: false,
        transparent: true,
    }));

    /** settings: the glow's look (read every frame). */
    constructor(private readonly settings: BloomSettings = bloomSettings) {}

    dispose(): void {
        this.target?.dispose();
        this.target = null;
        this.pass?.dispose();
        this.pass = null;
        this.composite.dispose();
    }

    /** Call just after the 3D frame is rendered to the screen. */
    render(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera): void {
        const { restore, glowing } = swapToGlow(scene);
        if (!glowing) {
            restore();
            return;
        }
        this.prepare(renderer);

        // what the pass changes, put back afterwards
        const mask = camera.layers.mask;
        const environment = scene.environment;
        const shadows = renderer.shadowMap.autoUpdate;
        const autoClear = renderer.autoClear;
        const clearAlpha = renderer.getClearAlpha();
        const clearColor = renderer.getClearColor(this.clearColor);
        const previousTarget = renderer.getRenderTarget();
        try {
            camera.layers.set(CAVITY_LAYER);
            scene.environment = null;
            renderer.shadowMap.autoUpdate = false; // the shadow map is the frame's
            renderer.setClearColor(0x000000, 1);
            renderer.setRenderTarget(this.target);
            renderer.clear();
            renderer.render(scene, camera);
        } finally {
            restore();
            camera.layers.mask = mask;
            scene.environment = environment;
            renderer.shadowMap.autoUpdate = shadows;
        }
        this.finish(renderer, previousTarget, autoClear, clearColor, clearAlpha);
    }

    /** The bloom of what draw() draws into the glow picture (cleared to black, the render target already set), over the frame. */
    renderGlow(renderer: WebGLRenderer, draw: () => void): void {
        this.prepare(renderer);
        const autoClear = renderer.autoClear;
        const clearAlpha = renderer.getClearAlpha();
        const clearColor = renderer.getClearColor(this.clearColor);
        const previousTarget = renderer.getRenderTarget();
        renderer.setClearColor(0x000000, 1);
        renderer.setRenderTarget(this.target);
        renderer.clear();
        renderer.autoClear = false;
        draw();
        this.finish(renderer, previousTarget, autoClear, clearColor, clearAlpha);
    }

    /** The glow picture and the blur, sized to the frame, the settings applied. */
    private prepare(renderer: WebGLRenderer): void {
        renderer.getDrawingBufferSize(size);
        const width = Math.max(1, Math.round(size.x * BLOOM_RESOLUTION));
        const height = Math.max(1, Math.round(size.y * BLOOM_RESOLUTION));
        if (!this.target) {
            this.target = new WebGLRenderTarget(width, height, { type: HalfFloatType });
            this.pass = new UnrealBloomPass(new Vector2(width, height), this.settings.strength, this.settings.radius, this.settings.threshold);
        } else if (this.target.width !== width || this.target.height !== height) {
            this.target.setSize(width, height);
            this.pass!.setSize(width, height);
        }
        const pass = this.pass!;
        pass.strength = this.settings.strength;
        pass.radius = this.settings.radius;
        pass.threshold = this.settings.threshold;
        if (this.settings.levels) pass.compositeMaterial.uniforms.bloomFactors!.value = [...this.settings.levels];
    }

    /** Blurs the glow picture and adds it over the frame; puts the renderer back. */
    private finish(renderer: WebGLRenderer, previousTarget: WebGLRenderTarget | null, autoClear: boolean, clearColor: Color, clearAlpha: number): void {
        const pass = this.pass!;
        // blurred into its own pictures; its last blend (back onto ours) is not used
        pass.render(renderer, this.target!, this.target!, 0, false);
        (this.composite.material as ShaderMaterial).uniforms.tBloom!.value = pass.renderTargetsHorizontal[0]!.texture;
        renderer.setRenderTarget(previousTarget);
        renderer.autoClear = false;
        this.composite.render(renderer);
        renderer.autoClear = autoClear;
        renderer.setClearColor(clearColor, clearAlpha);
    }
}
