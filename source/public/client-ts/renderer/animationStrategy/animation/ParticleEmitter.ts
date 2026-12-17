// Port of client/renderer/animationStrategy/animation/ParticleEmitter.js (published as
// window.ParticleEmitter). One THREE.Points cloud of `particleCount` particles, all driven by the
// effect shader; animations borrow particles from it and write their data with BaseParticle.
//
// ⚠️ game.php lists ParticleEmitter.js TWICE. Legacy therefore runs the file twice (a second
// texture load, and a second identical class replacing the first on window). Nothing captures the
// first one in between, so the TS client loads it once: one fewer texture request, same behaviour.
//
// createParticleEmitter() is the legacy IIFE, run by the game loader: it starts the effect texture
// load and reads the base class, as the legacy file did while loading.
import { legacyPrototype } from '../../../legacyCompat';
import type { Blending, ThreeObject } from '../../../types/three';
import type { AnimationConstructor } from './Animation';
import type { BaseParticle } from './BaseParticle';
import { disposeStreaks3D, renderStreaks3D, withHiddenTexture, type StreakEmitter } from '../../particleStreaks3D';

/**
 * gl_PointSize counts device pixels, everything else on the board CSS pixels. The shared effect
 * shader (shaders.php) leaves that out, so on a Retina screen (pixel ratio 2) every effect particle
 * was drawn at half size while the distances between particles stayed full size: a bolt's white core,
 * placed size/4.5 ahead of the glow's centre, sat past the glow's tip. The TS client multiplies the
 * point size by the renderer's pixel ratio (uniform pixelRatio). zoomLevel itself stays 1/zoom: the
 * shader also turns particles white below zoomLevel 0.2. Legacy keeps the shader as it was.
 * Exported for tests/client/fixes.particlePixelRatio.test.ts.
 */
export function withPixelRatio(vertexShader: string): string {
    const pointSize = /(gl_PointSize\s*=[^;]*\*\s*zoomLevel)\s*;/;
    // Not found (only the tests' stub shaders): left as it is. fixes.particlePixelRatio.test.ts checks the real one.
    if (!pointSize.test(vertexShader)) return vertexShader;
    return 'uniform float pixelRatio;\n' + vertexShader.replace(pointSize, '$1 * pixelRatio;');
}

/** The board renderer's pixel ratio (1 before it exists). */
function boardPixelRatio(): number {
    return window.webglScene?.renderer?.getPixelRatio?.() ?? 1;
}

export function createParticleEmitter(Animation: AnimationConstructor, BaseParticleClass: typeof BaseParticle) {

    const THREE = window.THREE;
    const texture = new THREE.TextureLoader().load("img/effect/effectTextures1024.png");
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.colorSpace = THREE.SRGBColorSpace;

    class ParticleEmitter extends Animation {
        declare scene: ThreeObject;
        declare free: number[];
        declare effects: number;
        declare particleGeometry: ThreeObject;
        declare particleMaterial: ThreeObject;
        declare flyParticle: BaseParticle;
        declare mesh: ThreeObject;
        declare needsUpdate: boolean;
        declare onDoneCallback?: () => void;

        constructor(scene: ThreeObject, particleCount?: number, args?: { blending?: Blending; z?: number }) {
            super();
            const THREE = window.THREE;

            if (!args) {
                args = {};
            }

            const blending = args.blending || THREE.AdditiveBlending;

            if (!particleCount) {
                particleCount = 1000;
            }

            this.scene = scene;

            this.free = [];
            for (let i = 0; i < particleCount; i++) {
                this.free.push(i);
            }

            this.effects = 0;

            const uniforms = {
                gameTime: { type: 'f', value: 0.0 },
                zoomLevel: { type: 'f', value: 1.0 },
                pixelRatio: { type: 'f', value: boardPixelRatio() },
                spriteTexture: { type: 't', value: texture }
            };

            this.particleGeometry = new THREE.BufferGeometry();

            this.particleGeometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(particleCount * 3), 3).setUsage(THREE.DynamicDrawUsage));
            this.particleGeometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(particleCount * 3), 3).setUsage(THREE.DynamicDrawUsage));
            this.particleGeometry.setAttribute('velocity', new THREE.Float32BufferAttribute(new Float32Array(particleCount * 3), 3).setUsage(THREE.DynamicDrawUsage));
            this.particleGeometry.setAttribute('acceleration', new THREE.Float32BufferAttribute(new Float32Array(particleCount * 3), 3).setUsage(THREE.DynamicDrawUsage));

            this.particleGeometry.setAttribute('sizeAngleData', new THREE.Float32BufferAttribute(new Float32Array(particleCount * 4), 4).setUsage(THREE.DynamicDrawUsage));
            this.particleGeometry.setAttribute('fadeData', new THREE.Float32BufferAttribute(new Float32Array(particleCount * 4), 4).setUsage(THREE.DynamicDrawUsage));
            this.particleGeometry.setAttribute('timeTextureData', new THREE.Float32BufferAttribute(new Float32Array(particleCount * 3), 3).setUsage(THREE.DynamicDrawUsage));


            this.particleGeometry.dynamic = true;

            this.particleGeometry.setDrawRange(0, particleCount);

            const shaders = getShaders();

            this.particleMaterial = new THREE.ShaderMaterial({
                uniforms: uniforms,
                vertexShader: shaders.vertex,
                fragmentShader: shaders.fragment,
                transparent: true,
                blending: blending
            });

            this.flyParticle = new BaseParticleClass(this.particleMaterial, this.particleGeometry);

            while (particleCount--) {
                this.flyParticle.create(particleCount).setInitialValues();
            }

            this.mesh = new THREE.Points(this.particleGeometry, this.particleMaterial);
            this.mesh.position.set(0, 0, args.z || 201);
            this.mesh.frustumCulled = false;
            // 3D: drawn with the ship models, depth-tested against them (drawOrder.ts)
            if (this.mesh.userData) this.mesh.userData.raiseIn3D = true;
            this.needsUpdate = false;

            this.scene.add(this.mesh);
        }

        override start(): void {
            this.active = true;
        }

        override stop(): void {
            this.active = false;
        }

        override reset(): void { }

        override cleanUp(): void {
            disposeStreaks3D(this);
            this.mesh.material.dispose();
            this.scene.remove(this.mesh);
        }

        override update(): void { }

        override render(now: number, total: number, last: number, delta: number, zoom: unknown): void {
            this.particleMaterial.uniforms.gameTime.value = total;
            this.particleMaterial.uniforms.zoomLevel.value = 1 / (zoom as number);
            this.particleMaterial.uniforms.pixelRatio.value = boardPixelRatio();
            this.mesh.material.needsUpdate = true;
            // 3D: bolt-picture particles as streaks along their flight (particleStreaks3D.ts)
            const page = window.webglScene as { view3D?: unknown; scene?: { scale: { z: number } } } | undefined;
            renderStreaks3D(this as unknown as StreakEmitter, page?.view3D === true, BaseParticleClass.prototype.texture.bolt, page?.scene?.scale.z ?? 1);
        }

        done(): void {
            if (this.onDoneCallback) {
                this.onDoneCallback();
            }
        }

        getParticle(): BaseParticle | false {
            if (this.free.length === 0) {
                return false;
            }

            const i = this.free.pop()!;

            return this.flyParticle.create(i);
        }

        freeParticles(particleIndices: number[]): void {
            particleIndices.forEach(function (this: ParticleEmitter, i: number) {
                this.flyParticle.create(i).setInitialValues();
            }, this);
            this.free = this.free.concat(particleIndices);
        }
    }

    // The legacy subclass prototype came from Object.create(Animation.prototype): no own constructor.
    delete (ParticleEmitter.prototype as { constructor?: unknown }).constructor;
    legacyPrototype(ParticleEmitter, ['start', 'stop', 'reset', 'cleanUp', 'update', 'render', 'done', 'getParticle', 'freeParticles']);

    // The legacy version meant to cache the shader source, but `var SHADER_VERTEX` inside the
    // function shadows the cache, so it reads the DOM on every call. Ported as it behaves.
    function getShaders(): { vertex: string; fragment: string } {
        return {
            vertex: withHiddenTexture(withPixelRatio(document.getElementById('effectVertexShader')!.innerHTML)),
            fragment: document.getElementById('effectFragmentShader')!.innerHTML
        };
    }

    return ParticleEmitter;
}
