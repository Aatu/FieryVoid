/**
 * 3D view: a bolt (BoltEffect) as two crossed, double-sided planes along its flight (renderer/bolt3D.ts),
 * flown from the weapon to the hit by effects/bolt3DFlight.ts; and effect particles drawn with the
 * models in 3D (drawOrder.ts raiseIn3D).
 */
import { describe, expect, it } from 'vitest';
import { AdditiveBlending, BoxGeometry, DoubleSide, Mesh, MeshBasicMaterial, Object3D, Scene, Texture, Vector3 } from 'three';
import {
    ATLAS_CELLS, BOARD_EFFECT_Z, BOLT_CELL, Bolt3D, alongDirection, boltOpacity, boltTexture, flightPoint, missFlight, worldDirection
} from '../../source/public/client-ts/renderer/bolt3D';
import {
    bolt3DOf, cleanUpBolt3D, newReservations, renderBolt3D, reservationsOf, watchBolt3D
} from '../../source/public/client-ts/renderer/animationStrategy/animation/effects/bolt3DFlight';
import { setSimultaneous } from '../../source/public/client-ts/renderer/replaySettings';
import { boltScale, createBoltProjectile } from '../../source/public/client-ts/renderer/animationStrategy/animation/effects/projectile';
import { createBoltEffect } from '../../source/public/client-ts/renderer/animationStrategy/animation/effects/BoltEffect';
import { RAISED_EFFECT_LAYER, assignDrawOrder } from '../../source/public/client-ts/renderer/drawOrder';
import type { OriginScene } from '../../source/public/client-ts/renderer/weaponOrigin3D';

const Z = 1e-3; // the 3D view's pressed board
const texture = boltTexture(() => new Texture()); // the module's one picture, without loading an image

describe('boltTexture', () => {
    it('is the bolt\'s cell of the effect atlas, loaded once', () => {
        expect(texture.repeat.toArray()).toEqual([1 / ATLAS_CELLS, 1 / ATLAS_CELLS]);
        expect(texture.offset.toArray()).toEqual([BOLT_CELL / ATLAS_CELLS, 1 - 1 / ATLAS_CELLS]);
        expect(boltTexture(() => { throw new Error('loaded again'); })).toBe(texture);
    });
});

describe('Bolt3D', () => {
    /** A bolt placed in a pressed scene; its planes' axes in the world. */
    function placed(direction: Vector3, parts = [{ size: 300, color: { r: 1, g: 0, b: 0 } }]) {
        const scene = new Scene();
        scene.scale.z = Z;
        const bolt = new Bolt3D(parts, texture);
        bolt.addTo(scene);
        bolt.place({ x: 100, y: 50, z: 25 / Z }, direction, Z, 0.8);
        scene.updateMatrixWorld(true);
        const axes = bolt.meshes.map((mesh) => {
            const e = mesh.matrixWorld.elements;
            return {
                x: new Vector3(e[0], e[1], e[2]), y: new Vector3(e[4], e[5], e[6]),
                normal: new Vector3(e[8], e[9], e[10]).normalize(), at: mesh.getWorldPosition(new Vector3())
            };
        });
        return { scene, bolt, axes };
    }

    it('is two double-sided planes, both along the flight, crossed: a + seen from ahead', () => {
        const direction = new Vector3(3, 4, 0).normalize();
        const { bolt, axes } = placed(direction);
        expect(bolt.meshes).toHaveLength(2);
        for (const { x, y } of axes) {
            expect(x.clone().normalize().dot(direction)).toBeCloseTo(1); // the streak (+x, its head) forward
            expect(x.length()).toBeCloseTo(300); // as long and wide as the 2D particle
            expect(y.length()).toBeCloseTo(300);
        }
        // one lies level, one stands up: their normals cross at right angles, both across the flight
        expect(Math.abs(axes[0]!.normal.z)).toBeCloseTo(1);
        expect(axes[1]!.normal.z).toBeCloseTo(0);
        expect(axes[0]!.normal.dot(axes[1]!.normal)).toBeCloseTo(0);
        expect(axes[1]!.normal.dot(direction)).toBeCloseTo(0);
        // at the bolt's point, at its height
        expect(axes[0]!.at.toArray()).toEqual([expect.closeTo(100), expect.closeTo(50), expect.closeTo(25)]);
        for (const mesh of bolt.meshes) {
            const material = mesh.material as MeshBasicMaterial;
            expect([material.side, material.blending, material.depthWrite, material.transparent, material.map]).toEqual([DoubleSide, AdditiveBlending, false, true, texture]);
            expect(material.opacity).toBeCloseTo(0.8);
            expect([mesh.userData.solid3D, mesh.userData.renderLayer]).toEqual([true, RAISED_EFFECT_LAYER]);
        }
    });

    it('follows a climbing or diving flight, the first plane\'s width kept level', () => {
        const direction = new Vector3(1, 0, -0.5).normalize();
        const { axes } = placed(direction);
        expect(axes[0]!.x.clone().normalize().dot(direction)).toBeCloseTo(1);
        expect(axes[0]!.y.z).toBeCloseTo(0);
        expect(axes[1]!.x.clone().normalize().dot(direction)).toBeCloseTo(1);
    });

    it('has a smaller white core ahead of the head (hasParticle), and hides at opacity 0', () => {
        const direction = new Vector3(1, 0, 0);
        const { bolt, axes } = placed(direction, [{ size: 300, color: { r: 1, g: 0, b: 0 } }, { size: 150, color: { r: 1, g: 1, b: 1 }, ahead: 300 / 4.5 } as never]);
        expect(bolt.meshes).toHaveLength(4);
        expect(axes[2]!.x.length()).toBeCloseTo(150);
        expect(axes[2]!.at.x - axes[0]!.at.x).toBeCloseTo(300 / 4.5);
        bolt.place({ x: 0, y: 0, z: 0 }, direction, Z, 0);
        expect(bolt.root.visible).toBe(false);
    });

    it('leaves the scene when disposed', () => {
        const { scene, bolt } = placed(new Vector3(1, 0, 0));
        bolt.dispose();
        expect(scene.children).not.toContain(bolt.root);
    });
});

describe('the flight', () => {
    it('turns +x along any direction; straight up keeps a side', () => {
        for (const d of [new Vector3(0, 1, 0), new Vector3(-1, 0.2, 0.3).normalize(), new Vector3(0, 0, 1)]) {
            const m = alongDirection(d).elements;
            expect(new Vector3(m[0], m[1], m[2]).dot(d)).toBeCloseTo(1);
            expect(new Vector3(m[4], m[5], m[6]).length()).toBeCloseTo(1);
        }
    });

    it('goes along the world direction: the board\'s z unpressed', () => {
        const d = worldDirection({ x: 0, y: 0, z: 25 / Z }, { x: 100, y: 0, z: 0 }, Z);
        expect(d.toArray()).toEqual([expect.closeTo(100 / Math.hypot(100, 25)), 0, expect.closeTo(-25 / Math.hypot(100, 25))]);
        expect(worldDirection({ x: 1, y: 1, z: 1 }, { x: 1, y: 1, z: 1 }, Z).toArray()).toEqual([1, 0, 0]);
    });

    it('fades as the 2D bolt: in from its time, out after its duration, gone after', () => {
        expect(boltOpacity(99, 100, 500, 25, 0)).toBe(0);
        expect(boltOpacity(110, 100, 500, 25, 0)).toBeCloseTo(0.4);
        expect(boltOpacity(400, 100, 500, 25, 0)).toBe(1);
        expect(boltOpacity(601, 100, 500, 25, 0)).toBe(0); // a hit: gone when it lands
        expect(boltOpacity(1100, 100, 500, 25, 1000)).toBeCloseTo(0.5); // a miss fades on
        expect(boltOpacity(1601, 100, 500, 25, 1000)).toBe(0);
    });

    it('is a straight line in time; a miss flies past its aim as far as the 2D one, at the target\'s height', () => {
        const flight = { start: { x: 0, y: 0, z: 10 }, end: { x: 100, y: 0, z: 30 } };
        expect(flightPoint(flight, 0.5)).toEqual({ x: 50, y: 0, z: 20 });
        expect(flightPoint(flight, 1.5)).toEqual({ x: 150, y: 0, z: 40 });
        const miss = missFlight({ x: 0, y: 0, z: 10 }, { x: 30, y: 40 }, 20, 100);
        expect(miss.end).toEqual({ x: 60, y: 80, z: 30 });
    });
});

describe('a bolt in the 3D view (bolt3DFlight)', () => {
    /** The emitter's one shared particle object (ParticleEmitter.getParticle), each index's opacity kept. */
    function flyweight() {
        const opacity = [1, 1, 1, 1];
        const p = { index: 0, opacity, create(i: number) { p.index = i; return p; }, setOpacity(o: number) { opacity[p.index] = o; return p; } };
        return p;
    }
    function particle() {
        return { particle: flyweight(), index: 0 };
    }
    function explosionEmitter() {
        const array = new Float32Array([10, 20, 0, 400, 50, 0]);
        return { particleGeometry: { attributes: { position: { array, needsUpdate: false } } } };
    }
    function setUp(hit: boolean) {
        const scene = new Scene();
        scene.scale.z = Z;
        const asked: unknown[] = [];
        const page = {
            view3D: true, scene, shipModels: {
                systemPoint: (_i: unknown, id: number) => (id === 6 ? new Vector3(0, 0, 25 / Z) : null),
                centrePoint: (icon: unknown) => (icon === target ? new Vector3(400, 50, 30 / Z) : null),
                hitPoint: (...args: unknown[]) => { asked.push(args); return new Vector3(); },
                modelPoint: () => new Vector3(390, 48, 28 / Z)
            }
        } as unknown as OriginScene;
        const target = {};
        const effect = {
            time: 100, duration: 400, speed: 1, fadeInSpeed: 25, fadeOutSpeed: hit ? 0 : 1000, hit,
            origin: { x: 0, y: 0 }, target: { x: 400, y: 50 }, size: 300, color: { r: 1, g: 0, b: 0 }, hasParticle: false
        };
        const shared = flyweight();
        // the bolt's head and core at 1 and 2; the shared object since pointed at 3 (another effect's)
        const particles = [{ particle: shared, index: 1 }, { particle: shared, index: 2 }];
        shared.create(3);
        const emitter = explosionEmitter();
        watchBolt3D(effect, { shooterIcon: {}, weaponId: 6, targetIcon: target, hitSystems: [5] }, particles, [{ emitter, indexes: [1] }]);
        return { scene, page, effect, particles, opacity: shared.opacity, emitter, asked, target };
    }

    it('hides the 2D particles and flies the crossed planes from the weapon to the hit, the explosion moved there', () => {
        const { scene, page, effect, opacity, emitter, asked, target } = setUp(true);
        renderBolt3D(effect as never, 50, page); // not yet fired
        expect(opacity).toEqual([1, 0, 0, 1]); // its own head and core, not what the shared object points at now
        expect(bolt3DOf(effect)).toBeNull();
        renderBolt3D(effect as never, 300, page); // half way
        const bolt = bolt3DOf(effect)!;
        expect(scene.children).toContain(bolt.root);
        expect(bolt.root.position.toArray()).toEqual([expect.closeTo(195), expect.closeTo(24), expect.closeTo((25 / Z + 28 / Z) / 2)]);
        expect(asked).toEqual([[target, [5], new Vector3(0, 0, 25 / Z), scene, Math.random]]);
        // the hit's explosion particles: from the board's aim to the hit (z against the emitter's own)
        expect(Array.from(emitter.particleGeometry.attributes.position.array)).toEqual([10, 20, 0, 390, 48, expect.closeTo(28 / Z - BOARD_EFFECT_Z, 3)]);
        expect(emitter.particleGeometry.attributes.position.needsUpdate).toBe(true);
        renderBolt3D(effect as never, 501, page); // landed: gone
        expect(bolt.root.visible).toBe(false);

        // 2D: the particles back, the explosion back on the board
        renderBolt3D(effect as never, 300, { view3D: false } as OriginScene);
        expect(opacity).toEqual([1, 1, 1, 1]);
        expect(Array.from(emitter.particleGeometry.attributes.position.array)).toEqual([10, 20, 0, 400, 50, expect.closeTo(0, 3)]);
        cleanUpBolt3D(effect);
        expect(scene.children).not.toContain(bolt.root);
        expect(bolt3DOf(effect)).toBeNull();
    });

    it('a miss flies on past the target, at its height, and fades out; nothing is placed on the model', () => {
        const { page, effect, asked, emitter } = setUp(false);
        renderBolt3D(effect as never, 500, page); // its whole 2D length flown
        const bolt = bolt3DOf(effect)!;
        const level = Math.hypot(400, 50);
        expect(bolt.root.position.x).toBeCloseTo(400 * 400 / level);
        expect(bolt.root.position.z * Z).toBeCloseTo(25 + (30 - 25) * 400 / level);
        expect(asked).toEqual([]);
        expect(emitter.particleGeometry.attributes.position.needsUpdate).toBe(false);
        renderBolt3D(effect as never, 1000, page);
        expect(bolt.root.visible).toBe(true); // fading
    });

    it('follows nothing given nothing to aim from or at (the 2D effect\'s own tests, legacy callers)', () => {
        const effect = { time: 0 };
        watchBolt3D(effect, {}, [particle()], []);
        renderBolt3D(effect as never, 10, { view3D: true, scene: new Scene() } as unknown as OriginScene);
        expect(bolt3DOf(effect)).toBeNull();
    });

    it('keeps each particle of the 2D bolt by its own index (the emitter shares one particle object)', () => {
        (window as unknown as { BaseParticle: unknown }).BaseParticle = { prototype: { texture: { bolt: 1 } } };
        let next = 5;
        const shared = new Proxy({ index: 0 } as Record<string, unknown>, {
            get: (target, key) => (key in target ? target[key as string] : () => shared)
        });
        const container = { getParticle: () => { shared.index = next++; return shared; } };
        const effect = {
            emitterContainer: container, time: 0, duration: 1, fadeInSpeed: 0, fadeOutSpeed: 0, speedVector: { x: 1, y: 0 },
            origin: { x: 0, y: 0 }, size: 9, color: {}, angle: 0, hasParticle: true
        };
        const slots = createBoltProjectile(effect as never);
        expect(slots.map((slot) => slot.index)).toEqual([5, 6]);
        expect(slots.every((slot) => slot.particle === shared)).toBe(true);
    });

    it('a bolt flies at boltScale.speed and is drawn at boltScale.size, in 2D and 3D; its explosion\'s size kept', () => {
        (window as unknown as { BaseParticle: unknown }).BaseParticle = { prototype: { texture: { bolt: 1 } } };
        const sizes: number[] = [];
        const particle = new Proxy({ index: 0 } as Record<string, unknown>, {
            get: (target, key) => (key === 'setSize' ? (size: number) => { sizes.push(size); return particle; } : key in target ? target[key as string] : () => particle)
        });
        const container = { getParticle: () => particle };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const BoltEffect = createBoltEffect(function ParticleAnimation(this: any, c: unknown) { this.emitterContainer = c; } as never) as any;
        const args = { origin: { x: 0, y: 0 }, target: { x: 160, y: 0 }, hit: false, size: 300, color: { r: 1, g: 0, b: 0 }, hasParticle: true, shooterIcon: {} };
        const tuned = { ...boltScale };
        try {
            boltScale.speed = 0.5;
            boltScale.size = 0.5;
            const bolt = new BoltEffect(container, args);
            expect(bolt.speed).toBeCloseTo(0.8); // half the default 1.6
            expect(bolt.size).toBe(300); // the weapon's: its explosion's
            expect(sizes).toEqual([150, 75]); // head and core
            renderBolt3D(bolt, bolt.time + 1, { view3D: true, scene: new Scene() } as unknown as OriginScene);
            expect(bolt3DOf(bolt)!.meshes.map((m) => m.scale.x)).toEqual([150, 150, 75, 75]);
            boltScale.speed = 1;
            expect(new BoltEffect(container, args).speed).toBeCloseTo(1.6);
            expect(new BoltEffect(container, { ...args, speed: 2 }).speed).toBeCloseTo(2);
            // the simultaneous replay: slower again, by boltScale.simultaneousSpeed
            boltScale.speed = 0.5;
            boltScale.simultaneousSpeed = 0.25;
            setSimultaneous(true);
            const slow = new BoltEffect(container, args);
            expect(slow.speed).toBeCloseTo(1.6 * 0.5 * 0.25);
            setSimultaneous(false);
            const normal = new BoltEffect(container, args);
            expect(normal.speed).toBeCloseTo(0.8);
            expect(slow.getDuration()).toBeGreaterThan(normal.getDuration()); // in flight longer
        } finally {
            setSimultaneous(false);
            Object.assign(boltScale, tuned);
        }
    });

    it('tells which particles a step reserved in the pool', () => {
        const old = { indexes: [0] };
        const emitter = {};
        const pool = { emitters: [{ emitter, reservations: [old] }] };
        const before = reservationsOf(pool);
        const added = { indexes: [3, 4] };
        pool.emitters[0]!.reservations.push(added);
        expect(newReservations(pool, before)).toEqual([{ emitter, indexes: [3, 4] }]);
        expect(reservationsOf(null).size).toBe(0);
    });
});

describe('effect particles in the 3D view (raiseIn3D)', () => {
    it('are drawn with the models, writing no depth, in 3D; as before in 2D', () => {
        const scene = new Scene();
        const points = new Mesh(new BoxGeometry(), new MeshBasicMaterial());
        points.userData.raiseIn3D = true;
        scene.add(points);
        scene.updateMatrixWorld();
        assignDrawOrder(scene, Z, true);
        expect([points.userData.renderLayer, points.material.depthWrite, points.material.depthTest]).toEqual([RAISED_EFFECT_LAYER, false, true]);
        assignDrawOrder(scene);
        expect([points.userData.renderLayer, points.material.depthWrite, points.material.depthTest]).toEqual([undefined, true, true]);
        expect(points.renderOrder).toBeCloseTo(0);
    });

    it('a ParticleEmitter\'s mesh is marked for it', async () => {
        const THREE = await import('three');
        (window as unknown as { THREE: unknown }).THREE = THREE;
        document.body.insertAdjacentHTML('beforeend', '<script type="x-shader" id="effectVertexShader">gl_PointSize = 1.0 * zoomLevel;</script><script type="x-shader" id="effectFragmentShader">void main(){}</script>');
        const { createParticleEmitter } = await import('../../source/public/client-ts/renderer/animationStrategy/animation/ParticleEmitter');
        const { Animation } = await import('../../source/public/client-ts/renderer/animationStrategy/animation/Animation');
        const { BaseParticle } = await import('../../source/public/client-ts/renderer/animationStrategy/animation/BaseParticle');
        const Emitter = createParticleEmitter(Animation as never, BaseParticle);
        const emitter = new Emitter(new Object3D(), 4);
        expect((emitter.mesh as Object3D).userData.raiseIn3D).toBe(true);
    });
});
