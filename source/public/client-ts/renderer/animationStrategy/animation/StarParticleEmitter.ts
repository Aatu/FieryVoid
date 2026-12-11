// Port of client/renderer/animationStrategy/animation/StarParticleEmitter.js (published as
// window.StarParticleEmitter). ParticleEmitter's twin for the (switched-off) starfield, with the
// star shader and a camera projection rebuilt at zoom 1.
//
// createStarParticleEmitter() is the legacy IIFE, run by the game loader: it starts the effect
// texture load and reads the base class, as the legacy file did while loading.
import { legacyPrototype } from '../../../legacyCompat';
import type { Blending, ThreeObject } from '../../../types/three';
import type { AnimationConstructor } from './Animation';
import type { StarParticle } from './StarParticle';

export function createStarParticleEmitter(Animation: AnimationConstructor, StarParticleClass: typeof StarParticle) {

    const THREE = window.THREE;
    const texture = new THREE.TextureLoader().load("img/effect/effectTextures1024.png");
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.colorSpace = THREE.SRGBColorSpace;

    class StarParticleEmitter extends Animation {
        declare scene: ThreeObject;
        declare free: number[];
        declare effects: number;
        declare particleGeometry: ThreeObject;
        declare particleMaterial: ThreeObject;
        declare flyParticle: StarParticle;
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

            const customMatrix = new THREE.Matrix4();
            customMatrix.set(0.00078125, 0, 0, 0, 0, 0.0024813895781637717, 0, 0, 0, 0, -0.001, 0, -0, -0, -0, 1);

            const uniforms = {
                cameraPosition: { type: 'v3', value: new THREE.Vector3(0, 0, 0) },
                gameTime: { type: 'f', value: 0 },
                spriteTexture: { type: 't', value: texture },
                customMatrix: { type: 'm4', value: new THREE.Matrix4() }
            };

            this.particleGeometry = new THREE.BufferGeometry();

            this.particleGeometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(particleCount * 3), 3).setUsage(THREE.DynamicDrawUsage));
            this.particleGeometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(particleCount * 3), 3).setUsage(THREE.DynamicDrawUsage));

            this.particleGeometry.setAttribute('sizeAngleData', new THREE.Float32BufferAttribute(new Float32Array(particleCount * 4), 4).setUsage(THREE.DynamicDrawUsage));
            this.particleGeometry.setAttribute('timeTextureData', new THREE.Float32BufferAttribute(new Float32Array(particleCount * 3), 3).setUsage(THREE.DynamicDrawUsage));
            this.particleGeometry.setAttribute('starData', new THREE.Float32BufferAttribute(new Float32Array(particleCount * 3), 3).setUsage(THREE.DynamicDrawUsage));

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

            this.flyParticle = new StarParticleClass(this.particleMaterial, this.particleGeometry);

            while (particleCount--) {
                this.flyParticle.create(particleCount).setInitialValues();
            }

            this.mesh = new THREE.Points(this.particleGeometry, this.particleMaterial);
            this.mesh.frustumCulled = false;
            this.mesh.position.set(0, 0, args.z || -10);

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
            const THREE = window.THREE;
            this.particleMaterial.uniforms.gameTime.value = total;


            if (zoom === 1) {
                const width = window.webglScene.width;
                const height = window.webglScene.height;

                const camera = new THREE.OrthographicCamera(width / -2, width / 2, height / 2, height / -2, -1000, 1000);
                camera.left = width / -2;
                camera.right = width / 2;
                camera.top = height / 2;
                camera.bottom = height / -2;

                (camera as ThreeObject).setPosition = new THREE.Vector3(0, 0, 500); // TYPE-ODDITY: setPosition is no Camera member (an expando nothing reads); the position stays (0, 0, 0)

                camera.updateProjectionMatrix();

                this.particleMaterial.uniforms.customMatrix.value = camera.projectionMatrix;
            }

            this.mesh.material.needsUpdate = true;
        }

        done(): void {
            if (this.onDoneCallback) {
                this.onDoneCallback();
            }
        }

        getParticle(): StarParticle | false {
            if (this.free.length === 0) {
                return false;
            }

            const i = this.free.pop()!;

            return this.flyParticle.create(i);
        }

        freeParticles(particleIndices: number[]): void {
            particleIndices.forEach(function (this: StarParticleEmitter, i: number) {
                this.flyParticle.create(i).setInitialValues();
            }, this);
            this.free = this.free.concat(particleIndices);
        }
    }

    // The legacy subclass prototype came from Object.create(Animation.prototype): no own constructor.
    delete (StarParticleEmitter.prototype as { constructor?: unknown }).constructor;
    legacyPrototype(StarParticleEmitter, ['start', 'stop', 'reset', 'cleanUp', 'update', 'render', 'done', 'getParticle', 'freeParticles']);

    // Same never-working cache as ParticleEmitter's: reads the DOM on every call.
    function getShaders(): { vertex: string; fragment: string } {
        return {
            vertex: document.getElementById('starVertexShader')!.innerHTML,
            fragment: document.getElementById('starFragmentShader')!.innerHTML
        };
    }

    return StarParticleEmitter;
}
