/**
 * 3D view: effect particles drawn with the bolt picture become streaks along their flight
 * (renderer/particleStreaks3D.ts): a twin of each emitter's particles, crossed planes per particle,
 * made on the first 3D frame; the points leave that picture to it (hideTexture) while in 3D.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { AdditiveBlending, BufferGeometry, DoubleSide, Float32BufferAttribute, InstancedBufferGeometry, Object3D, ShaderMaterial, Texture } from 'three';
import {
    crossedQuads, disposeStreaks3D, renderStreaks3D, streaksOf, withHiddenTexture, type StreakEmitter
} from '../../source/public/client-ts/renderer/particleStreaks3D';
import { RAISED_EFFECT_LAYER } from '../../source/public/client-ts/renderer/drawOrder';
import { Animation, type AnimationConstructor } from '../../source/public/client-ts/renderer/animationStrategy/animation/Animation';
import { BaseParticle } from '../../source/public/client-ts/renderer/animationStrategy/animation/BaseParticle';
import { createParticleEmitter } from '../../source/public/client-ts/renderer/animationStrategy/animation/ParticleEmitter';

const Z = 1e-3; // the 3D view's pressed board
const BOLT = 1; // BaseParticle.prototype.texture.bolt

/** The effect vertex shader exactly as game.php serves it. */
function effectVertexShader(): string {
    const php = readFileSync(path.resolve(import.meta.dirname, '../../source/public/shaders.php'), 'utf8');
    return php.match(/<script id="effectVertexShader"[^>]*>([\s\S]*?)<\/script>/)![1]!;
}

/** A ParticleEmitter's parts: 3 particles' data, its points' uniforms and mesh. */
function emitter(): StreakEmitter & { sprite: Texture } {
    const geometry = new BufferGeometry();
    for (const [name, size] of [['position', 3], ['color', 3], ['velocity', 3], ['acceleration', 3], ['sizeAngleData', 4], ['fadeData', 4], ['timeTextureData', 3]] as const) {
        geometry.setAttribute(name, new Float32BufferAttribute(new Float32Array(3 * size), size));
    }
    const sprite = new Texture();
    return {
        particleGeometry: geometry as unknown as StreakEmitter['particleGeometry'],
        particleMaterial: { blending: AdditiveBlending, uniforms: { gameTime: { value: 1234 }, spriteTexture: { value: sprite } } },
        mesh: new Object3D(),
        sprite
    };
}

describe('withHiddenTexture', () => {
    it('lets the real effect shader skip one picture (uniform hideTexture: texture + 1), and changes nothing else', () => {
        const original = effectVertexShader();
        const patched = withHiddenTexture(original);
        expect(patched.startsWith('uniform float hideTexture;\n')).toBe(true);
        const skip = '\n        if (hideTexture > 0.5 && abs(textureNumber - (hideTexture - 1.0)) < 0.5) opacity = 0.0;';
        // right after the opacity is read, before anything uses it
        expect(patched).toContain('float opacity = timeTextureData.z;' + skip);
        expect(patched.indexOf('float textureNumber')).toBeLessThan(patched.indexOf(skip));
        expect(patched.replace('uniform float hideTexture;\n', '').replace(skip, '')).toBe(original);
    });

    it('leaves a shader it does not recognise alone', () => {
        const other = 'void main() { gl_PointSize = 4.0; }';
        expect(withHiddenTexture(other)).toBe(other);
    });
});

describe('crossedQuads', () => {
    it('is two unit squares along +x, one flat and one standing, uv as the point sprite\'s (u along, v down)', () => {
        const geometry = crossedQuads();
        expect(Array.from(geometry.getAttribute('position').array)).toEqual([
            -0.5, 0.5, 0, 0.5, 0.5, 0, 0.5, -0.5, 0, -0.5, -0.5, 0, // flat: x, y
            -0.5, 0, 0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, -0.5 // standing: x, z
        ]);
        expect(Array.from(geometry.getAttribute('uv').array)).toEqual([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1]);
        expect(Array.from(geometry.getIndex()!.array)).toEqual([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
        expect(crossedQuads(new InstancedBufferGeometry())).toBeInstanceOf(InstancedBufferGeometry);
    });
});

describe('renderStreaks3D', () => {
    it('in 2D makes nothing and leaves the points as they are', () => {
        const e = emitter();
        renderStreaks3D(e, false, BOLT, 1);
        expect(streaksOf(e)).toBeNull();
        expect(e.mesh.children).toHaveLength(0);
        expect(e.particleMaterial.uniforms.hideTexture).toBeUndefined();
    });

    it('in 3D: a twin on the emitter reading its particles, the points without the picture; back in 2D, as before', () => {
        const e = emitter();
        renderStreaks3D(e, true, BOLT, Z);
        const twin = streaksOf(e)!;
        expect(e.mesh.children).toEqual([twin]);
        expect(twin.visible).toBe(true);
        expect(twin.frustumCulled).toBe(false);
        expect(twin.userData).toEqual({ solid3D: true, renderLayer: RAISED_EFFECT_LAYER });
        const geometry = twin.geometry as InstancedBufferGeometry;
        expect(geometry.instanceCount).toBe(3);
        // the emitter's own arrays, one instance per particle (position and color renamed)
        const names = { position: 'particlePosition', color: 'particleColor', velocity: 'velocity', acceleration: 'acceleration', sizeAngleData: 'sizeAngleData', fadeData: 'fadeData', timeTextureData: 'timeTextureData' };
        for (const [from, to] of Object.entries(names)) {
            const mirror = geometry.getAttribute(to) as unknown as { array: unknown; isInstancedBufferAttribute: boolean };
            expect(mirror.array).toBe(e.particleGeometry.attributes[from]!.array);
            expect(mirror.isInstancedBufferAttribute).toBe(true);
        }
        const material = twin.material as ShaderMaterial;
        expect(material.uniforms.gameTime!.value).toBe(1234);
        expect(material.uniforms.zUnscale!.value).toBeCloseTo(1 / Z);
        expect(material.uniforms.streakTexture!.value).toBe(BOLT);
        expect(material.uniforms.spriteTexture!.value).toBe(e.sprite);
        expect([material.blending, material.side, material.transparent, material.depthWrite]).toEqual([AdditiveBlending, DoubleSide, true, false]);
        expect(e.particleMaterial.uniforms.hideTexture!.value).toBe(BOLT + 1);

        // the emitter's particles change: sent again; the clock follows
        const velocity = e.particleGeometry.attributes.velocity!;
        velocity.needsUpdate = true;
        e.particleMaterial.uniforms.gameTime!.value = 2000;
        renderStreaks3D(e, true, BOLT, Z);
        expect((geometry.getAttribute('velocity') as unknown as { version: number }).version).toBe(velocity.version);
        expect(material.uniforms.gameTime!.value).toBe(2000);
        expect(streaksOf(e)).toBe(twin); // made once

        renderStreaks3D(e, false, BOLT, 1);
        expect(twin.visible).toBe(false);
        expect(e.particleMaterial.uniforms.hideTexture!.value).toBe(0);
        renderStreaks3D(e, true, BOLT, Z);
        expect(twin.visible).toBe(true);

        disposeStreaks3D(e);
        expect(e.mesh.children).toHaveLength(0);
        expect(streaksOf(e)).toBeNull();
        disposeStreaks3D(e); // nothing left: no harm
    });

    it('frees the twin\'s geometry and material', () => {
        const e = emitter();
        renderStreaks3D(e, true, BOLT, Z);
        const twin = streaksOf(e)!;
        const freed: string[] = [];
        twin.geometry.addEventListener('dispose', () => freed.push('geometry'));
        (twin.material as ShaderMaterial).addEventListener('dispose', () => freed.push('material'));
        disposeStreaks3D(e);
        expect(freed).toEqual(['geometry', 'material']);
    });
});

describe('ParticleEmitter in the 3D view', () => {
    const page = window as unknown as { THREE?: unknown; webglScene?: unknown };
    afterEach(() => { delete page.webglScene; document.body.innerHTML = ''; });

    it('draws its bolt-picture particles as streaks in 3D only, its shader able to skip them, the twin gone with it', () => {
        page.THREE = THREE;
        const php = readFileSync(path.resolve(import.meta.dirname, '../../source/public/shaders.php'), 'utf8');
        document.body.innerHTML = php.match(/<script id="effectVertexShader"[\s\S]*?<script id="effectFragmentShader"[\s\S]*?<\/script>/)![0];
        const ParticleEmitter = createParticleEmitter(Animation as unknown as AnimationConstructor, BaseParticle);
        const scene = new Object3D();
        const e = new ParticleEmitter(scene, 4);
        expect(e.particleMaterial.vertexShader).toContain('uniform float hideTexture;');
        page.webglScene = { view3D: 1, scene: { scale: { z: Z } } }; // the comparison tests' stand-in: not 3D
        e.render(0, 10, 0, 0, 1);
        expect(streaksOf(e)).toBeNull();
        page.webglScene = { view3D: true, scene: { scale: { z: Z } } };
        e.render(0, 20, 0, 0, 1);
        const twin = streaksOf(e)!;
        expect(e.mesh.children).toEqual([twin]);
        expect((twin.material as ShaderMaterial).uniforms.zUnscale!.value).toBeCloseTo(1 / Z);
        expect(e.particleMaterial.uniforms.hideTexture.value).toBe(BaseParticle.prototype.texture.bolt + 1);
        e.cleanUp();
        expect(streaksOf(e)).toBeNull();
    });
});
