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
            this.mesh.material.dispose();
            this.scene.remove(this.mesh);
        }

        override update(): void { }

        override render(now: number, total: number, last: number, delta: number, zoom: unknown): void {
            this.particleMaterial.uniforms.gameTime.value = total;
            this.particleMaterial.uniforms.zoomLevel.value = 1 / (zoom as number);
            this.mesh.material.needsUpdate = true;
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
            vertex: document.getElementById('effectVertexShader')!.innerHTML,
            fragment: document.getElementById('effectFragmentShader')!.innerHTML
        };
    }

    return ParticleEmitter;
}
