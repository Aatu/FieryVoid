/**
 * 3d-renderer: cavity shading of the ship models (renderer/modelCavity.ts). A pre-pass draws only the
 * models (CAVITY_LAYER) into a texture of view normals and distances; the models' own materials are
 * patched to read it and brighten ridges, darken grooves. The pre-pass must leave the renderer, scene
 * and camera as it found them, or the real frame would draw wrong.
 */
import { describe, expect, it } from 'vitest';
import { BoxGeometry, Color, Group, HalfFloatType, Layers, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, ShaderLib, Texture } from 'three';
import type { WebGLRenderer } from 'three';
import { CAVITY_LAYER, CAVITY_RADIUS, ModelCavity, TEXTURE_OVER_BASE, TEXTURE_TIMES_BASE, cavityUniforms, patchCavity } from '../../source/public/client-ts/renderer/modelCavity';
import { overlayAlpha } from '../../source/public/client-ts/renderer/modelOverlay';
import { fitModel } from '../../source/public/client-ts/renderer/shipModels3D';

const FRAGMENT = 'uniform float x;\nvoid main() {\n\tvec3 outgoingLight = vec3(1.0);\n\t#include <opaque_fragment>\n}';

function compile(material: MeshStandardMaterial) {
    const shader = { uniforms: {} as Record<string, unknown>, fragmentShader: FRAGMENT, vertexShader: '' };
    material.onBeforeCompile(shader as never, null as never);
    return shader;
}

describe('patchCavity', () => {
    it('adds the shared uniforms, the declarations before main and the shading before the output', () => {
        const material = new MeshStandardMaterial();
        patchCavity(material);
        const shader = compile(material);
        for (const [name, uniform] of Object.entries(cavityUniforms)) expect(shader.uniforms[name]).toBe(uniform);
        const source = shader.fragmentShader;
        expect(source.indexOf('float cavityCurvature()')).toBeGreaterThan(-1);
        expect(source.indexOf('float cavityCurvature()')).toBeLessThan(source.indexOf('void main() {'));
        expect(source.indexOf('cavityCurvature();')).toBeGreaterThan(source.indexOf('vec3 outgoingLight'));
        expect(source.indexOf('cavityCurvature();')).toBeLessThan(source.indexOf('#include <opaque_fragment>'));
        expect(material.customProgramCacheKey()).toBe('fieryvoid-cavity');
    });

    it('fades the shading out only as the model turns into its side\'s colour (not with distance)', () => {
        const material = new MeshStandardMaterial();
        patchCavity(material);
        const shader = compile(material);
        expect(shader.uniforms.cavityFadeStart).toBeUndefined();
        expect(shader.uniforms.modelOverlayAlpha).toBe(overlayAlpha);
        const source = shader.fragmentShader;
        const curvature = source.slice(source.indexOf('float cavityCurvature()'));
        expect(curvature).toContain('float fade = 1.0 - modelOverlayAlpha;');
        expect(curvature).toContain('return fade * ');
        // the overlay's uniforms are declared before the cavity code that reads them
        expect(source.indexOf('uniform float modelOverlayAlpha;')).toBeLessThan(source.indexOf('float cavityCurvature()'));
    });

    it('patches a material once (clones of a model share their materials)', () => {
        const material = new MeshStandardMaterial();
        patchCavity(material);
        const first = material.onBeforeCompile;
        patchCavity(material);
        expect(material.onBeforeCompile).toBe(first);
        expect(compile(material).fragmentShader.split('float cavityCurvature()').length).toBe(2);
    });

    it('is given to every model mesh by fitModel, which puts it on CAVITY_LAYER too', () => {
        const model = new Group();
        model.add(new Mesh(new BoxGeometry(10, 80, 8), new MeshStandardMaterial()));
        const meshes = fitModel(model, 100).getObjectsByProperty('isMesh', true) as Mesh[];
        const cavity = new Layers();
        cavity.set(CAVITY_LAYER);
        for (const mesh of meshes) {
            expect((mesh.material as MeshStandardMaterial).userData.cavity).toBe(true);
            expect(mesh.layers.test(cavity)).toBe(true);
            expect(mesh.layers.isEnabled(0)).toBe(true);
        }
    });
});

describe('a texture over its base colour (the G\'Quan\'s decals)', () => {
    const WITH_MAP = 'void main() {\n\t#include <map_fragment>\n\tvec3 outgoingLight = vec3(1.0);\n\t#include <opaque_fragment>\n}';
    function compileWith(material: MeshStandardMaterial) {
        const shader = { uniforms: {} as Record<string, unknown>, fragmentShader: WITH_MAP, vertexShader: '' };
        material.onBeforeCompile(shader as never, null as never);
        return shader.fragmentShader;
    }

    it('fitModel marks the .glb\'s opaque materials, not its blended or cut-out ones, once for all clones', () => {
        const opaque = new MeshStandardMaterial();
        const blend = new MeshStandardMaterial({ transparent: true });
        const mask = new MeshStandardMaterial({ alphaTest: 0.5 });
        const model = new Group();
        for (const m of [opaque, blend, mask]) model.add(new Mesh(new BoxGeometry(1, 1, 1), m));
        fitModel(model, 100);
        expect([opaque, blend, mask].map((m) => m.userData.textureOverBase)).toEqual([true, false, false]);
        expect(opaque.transparent).toBe(true); // still drawn in the transparent pass, after the board
        fitModel(model.clone(true), 100); // a second ship: the shared materials keep their mark
        expect(opaque.userData.textureOverBase).toBe(true);
    });

    it('draws the texture over the base colour, and keeps the surface solid', () => {
        // the texture's colour (a symbol's colour in its place where asked: modelDecal.ts) over the base colour, by the texture's cover
        expect(TEXTURE_OVER_BASE).toContain('vec3 textureColour = mix( sampledDiffuseColor.rgb, modelTextureTint, modelTextureTintOn );');
        expect(TEXTURE_OVER_BASE).toContain('diffuseColor.rgb = mix( diffuseColor.rgb, textureColour, sampledDiffuseColor.a );');
        expect(TEXTURE_OVER_BASE).not.toMatch(/diffuseColor\.a|diffuseColor \*=/);
        const over = new MeshStandardMaterial();
        over.userData.textureOverBase = true;
        patchCavity(over);
        const plain = new MeshStandardMaterial();
        patchCavity(plain);
        expect(compileWith(over)).toContain(TEXTURE_OVER_BASE);
        expect(compileWith(over)).not.toContain('#include <map_fragment>');
        // an unmarked material keeps three's texture times base colour (its own copy, with the symbol's colour: modelDecal.ts)
        expect(TEXTURE_TIMES_BASE).toContain('diffuseColor *= sampledDiffuseColor;');
        expect(compileWith(plain)).toContain(TEXTURE_TIMES_BASE);
        expect(compileWith(plain)).not.toContain('#include <map_fragment>');
        expect(compileWith(plain)).not.toContain(TEXTURE_OVER_BASE);
        expect(compileWith(over)).not.toContain(TEXTURE_TIMES_BASE);
        expect(over.customProgramCacheKey()).not.toBe(plain.customProgramCacheKey());
        // three's own model shader has the chunk replaced (an upgrade that renames it must fail here)
        expect(ShaderLib.standard.fragmentShader).toContain('#include <map_fragment>');
    });
});

/** Records what the pre-pass draws with, and keeps the state it must put back. */
function fakeRenderer(width: number, height: number, pixelRatio: number) {
    const state = { clearColor: new Color(0x123456), clearAlpha: 0.7, target: 'screen' as unknown };
    const seen: Record<string, unknown> = {};
    const renderer = {
        shadowMap: { autoUpdate: true },
        getDrawingBufferSize: (v: { set(x: number, y: number): unknown }) => v.set(width, height),
        getPixelRatio: () => pixelRatio,
        getClearAlpha: () => state.clearAlpha,
        getClearColor: (c: Color) => c.copy(state.clearColor),
        setClearColor: (c: Color | number, a: number) => { state.clearColor = new Color(c); state.clearAlpha = a; },
        getRenderTarget: () => state.target,
        setRenderTarget: (t: unknown) => { state.target = t; },
        clear: () => { seen.clearAlpha = state.clearAlpha; },
        render: (scene: Scene, camera: PerspectiveCamera) => {
            seen.target = state.target;
            seen.override = scene.overrideMaterial;
            seen.environment = scene.environment;
            seen.mask = camera.layers.mask;
            seen.shadows = renderer.shadowMap.autoUpdate;
        },
    };
    return { renderer, state, seen };
}

describe('ModelCavity.render', () => {
    it('draws only CAVITY_LAYER, with its own material, no environment or shadow update, into its target', () => {
        const { renderer, seen } = fakeRenderer(800, 600, 1);
        const scene = new Scene();
        scene.environment = new Texture();
        const camera = new PerspectiveCamera(50, 800 / 600);
        new ModelCavity().render(renderer as unknown as WebGLRenderer, scene, camera);
        expect(seen.mask).toBe(1 << CAVITY_LAYER);
        expect(seen.override).not.toBeNull();
        expect(seen.environment).toBeNull();
        expect(seen.shadows).toBe(false);
        expect(seen.clearAlpha).toBe(0); // alpha 0 = no model there
        expect(seen.target).not.toBe('screen');
    });

    it('puts back the camera layers, the scene and the renderer state', () => {
        const { renderer, state } = fakeRenderer(800, 600, 1);
        const scene = new Scene();
        const environment = new Texture();
        scene.environment = environment;
        const camera = new PerspectiveCamera(50, 800 / 600);
        camera.layers.enable(3);
        const mask = camera.layers.mask;
        new ModelCavity().render(renderer as unknown as WebGLRenderer, scene, camera);
        expect(camera.layers.mask).toBe(mask);
        expect(scene.overrideMaterial).toBeNull();
        expect(scene.environment).toBe(environment);
        expect(renderer.shadowMap.autoUpdate).toBe(true);
        expect(state.target).toBe('screen');
        expect(state.clearColor.getHex()).toBe(0x123456);
        expect(state.clearAlpha).toBe(0.7);
    });

    it('turns the shading on, with the texture, its texel size and the radius in device pixels', () => {
        const { renderer } = fakeRenderer(1000, 500, 2);
        const camera = new PerspectiveCamera(60, 2);
        const cavity = new ModelCavity();
        cavity.render(renderer as unknown as WebGLRenderer, new Scene(), camera);
        expect(cavityUniforms.cavityOn.value).toBe(1);
        expect(cavityUniforms.cavityMap.value).toBeInstanceOf(Texture);
        expect((cavityUniforms.cavityMap.value as Texture).type).toBe(HalfFloatType); // half the memory of FloatType
        expect(cavityUniforms.cavityTexel.value.toArray()).toEqual([1 / 1000, 1 / 500]);
        expect(cavityUniforms.cavityRadius.value).toBe(CAVITY_RADIUS * 2);
        expect(cavityUniforms.cavityPixelAngle.value).toBeCloseTo(2 * Math.tan(Math.PI / 6) / 500);
    });

    it('follows a resized canvas', () => {
        const cavity = new ModelCavity();
        const camera = new PerspectiveCamera(60, 2);
        cavity.render(fakeRenderer(1000, 500, 1).renderer as unknown as WebGLRenderer, new Scene(), camera);
        const texture = cavityUniforms.cavityMap.value as Texture;
        cavity.render(fakeRenderer(640, 480, 1).renderer as unknown as WebGLRenderer, new Scene(), camera);
        expect(cavityUniforms.cavityMap.value).toBe(texture);
        const image = texture.image as { width: number; height: number };
        expect([image.width, image.height]).toEqual([640, 480]);
        expect(cavityUniforms.cavityTexel.value.toArray()).toEqual([1 / 640, 1 / 480]);
    });
});
