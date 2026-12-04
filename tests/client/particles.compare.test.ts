/**
 * Legacy vs TS: Animation and the particle system (ParticleEmitterContainer, BaseParticle,
 * StarParticle, ParticleEmitter, StarParticleEmitter, ParticleAnimation). Each world gets its own
 * recording fake THREE; particle buffers are compared by digest; randomness goes through the real
 * vendored seedrandom in both worlds, so seeded colours must match exactly.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { dropParticlePixelRatio } from './support/particlePixelRatio';
import { createFakeRenderer } from './support/fakeThree';
import { createLegacyWorld, loadSeedRandom, runInWorld, type LegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';

const A = 'client/renderer/animationStrategy/animation/';
const FILES = ['Animation', 'ParticleEmitterContainer', 'BaseParticle', 'StarParticle', 'ParticleEmitter', 'StarParticleEmitter', 'ParticleAnimation'].map((n) => `${A}${n}.js`);
const SHADERS = ['effectVertexShader', 'effectFragmentShader', 'starVertexShader', 'starFragmentShader']
    .map((id) => `<script type="x-shader" id="${id}">/* ${id} */</script>`).join('');

let realRandom: () => number;

beforeAll(() => {
    loadSeedRandom();
    realRandom = Math.random;
});

afterEach(() => {
    Math.random = realRandom;
    document.body.innerHTML = '';
});

/** The scenario, run identically in each world. */
function scenario(C: LegacyWorld, seed: (s: unknown) => void, log: unknown[]) {
    const out: Record<string, unknown> = {};
    const scene = { added: [] as unknown[], removed: [] as unknown[], add(o: { id: number }) { this.added.push(o.id); }, remove(o: { id: number }) { this.removed.push(o.id); } };

    // Animation, including the legacy way of subclassing it, which must keep working.
    const anim = new C.Animation();
    anim.start(); const started = anim.active; anim.stop();
    const legacyStyle: Record<string, unknown> = {};
    C.Animation.call(legacyStyle);
    out.animation = { anim: toPlain(anim), started, legacyStyle, keys: forInKeys(anim), calls: [anim.reset(), anim.cleanUp(), anim.update({}), anim.render(1, 2, 3, 4, true)] };

    // Emitters: construction fills every particle's initial values into the packed buffers.
    const emitter = new C.ParticleEmitter(scene, 40, { blending: 'NormalBlending', z: 7 });
    const defaultEmitter = new C.ParticleEmitter(scene);
    const particle = emitter.getParticle();
    particle.setPosition({ x: 12.5, y: -3 }).setColor({ r: 0.1, g: 0.2, b: 0.3 }).setOpacity(0.7).setFadeIn(100, 5).setFadeOut(900)
        .setSize(14).setSizeChange(-2).setAngle(45).setAngleChange(-30).setVelocity({ x: 1, y: 2 }).setAcceleration({ x: -0.5, y: 0.25 })
        .setActivationTime(1234).setTexture(particle.texture.bolt);
    const particle2 = emitter.getParticle();
    particle2.setPosition({ x: 1, y: 1 }).deactivate();
    // Free OTHER particles: freeing 39 would reset the one written above and hide its values.
    const spare = [emitter.getParticle().index, emitter.getParticle().index];
    emitter.freeParticles(spare);
    emitter.render(10, 20, 30, 40, 2);
    let doneCalls = 0;
    emitter.done(); emitter.onDoneCallback = () => { doneCalls++; }; emitter.done();
    emitter.start(); emitter.stop(); emitter.reset(); emitter.update({});
    out.emitter = { emitter: toPlain(emitter), defaultFree: defaultEmitter.free.length, defaultPosition: toPlain(defaultEmitter.mesh.position), doneCalls, particleIndex: particle.index, free: emitter.free.slice(-5) };
    emitter.cleanUp();

    const stars = new C.StarParticleEmitter(scene, 12);
    const star = stars.getParticle();
    star.setPosition({ x: 3, y: 4, z: 5 }).setParallaxFactor(0.25).setSineFrequency(120).setSineAmplitude(0.4).setColor({ r: 1, g: 1, b: 1 });
    stars.render(1, 3, 3, 4, 2);  // zoom 2: leaves the projection alone
    const matrixAtZoom2 = toPlain(stars.particleMaterial.uniforms.customMatrix.value);
    stars.render(1, 2, 3, 4, 1);  // zoom 1: rebuilds the camera projection
    out.stars = { stars: toPlain(stars), matrixAtZoom2 };
    stars.cleanUp();

    // Container: a pool that grows when its emitters run out.
    const container = new C.ParticleEmitterContainer(scene, 3);
    const owner1 = { name: 'a1' }, owner2 = { name: 'a2' };
    const handedOut = [1, 2, 3, 4, 5].map(() => container.getParticle(owner1).index).concat([container.getParticle(owner2).index]);
    container.setPosition({ x: 9, y: 8 });
    container.render(1, 2, 3, 4, 3);
    out.container = { handedOut, emitters: container.emitters.length, reservations: container.emitters.map((e: { reservations: Array<{ animation: { name: string }; indexes: number[] }> }) => e.reservations.map((r) => [r.animation.name, r.indexes])), keys: Object.keys(container) };
    container.cleanUp();
    out.containerAfterCleanUp = container.emitters.length;

    // ParticleAnimation: seeding and the colours drawn from the seeded stream.
    const pa = new C.ParticleAnimation(container, 0.5);
    const colours = [pa.getRandomColor(), pa.getRandomColor(), pa.getSmokeColor(), pa.getWeaponColor()];
    pa.color = { fixed: true };
    const fixed = [pa.getRandomColor(), pa.getWeaponColor()];
    seed('reseed');
    const unseeded = new C.ParticleAnimation(container); // seed = Math.random(), from the reseeded stream
    const zeroSeed = new C.ParticleAnimation(container, 0);
    out.particleAnimation = { pa: toPlain(pa), colours: toPlain(colours), fixed: toPlain(fixed), unseeded: unseeded.seed, zeroSeed: zeroSeed.seed, keys: forInKeys(pa) };

    out.shapes = Object.fromEntries(['Animation', 'ParticleEmitterContainer', 'BaseParticle', 'StarParticle', 'ParticleEmitter', 'StarParticleEmitter', 'ParticleAnimation']
        .map((name) => [name, { name: C[name].name, protoKeys: Object.keys(C[name].prototype), ownConstructor: Object.prototype.hasOwnProperty.call(C[name].prototype, 'constructor') }]));
    out.scene = { added: scene.added, removed: scene.removed };
    out.log = toPlain(log);
    return out;
}

describe('Animation and the particle system', () => {
    it('build the same buffers, objects and seeded colours as the legacy files', () => {
        document.body.innerHTML = SHADERS;

        const legacyFake = createFakeRenderer();
        const legacy = createLegacyWorld(['client/lib/seedRandom.js', 'client/mathlib.js', ...FILES], {
            THREE: legacyFake.THREE, document, webglScene: { width: 1280, height: 806 }
        });
        const legacyResult = scenario(legacy, (s) => runInWorld(legacy, `Math.seedrandom(${JSON.stringify(s)})`), legacyFake.log);

        const tsFake = createFakeRenderer();
        window.THREE = tsFake.THREE as unknown as typeof window.THREE;
        window.webglScene = { width: 1280, height: 806 } as unknown as Window['webglScene'];
        const target = {} as LegacyWorld;
        loadPortedFiles(FILES, target as unknown as Window);
        (window as unknown as LegacyWorld).ParticleEmitter = target.ParticleEmitter; // the container's default, read from window
        const tsResult = scenario(target, (s) => (Math as unknown as { seedrandom(s: unknown): void }).seedrandom(s), tsFake.log);

        expect((legacyResult.log as unknown[]).length).toBeGreaterThan(50); // guard: it really built things
        // TS-only uniform (effect particles scaled by the pixel ratio): see support/particlePixelRatio.ts.
        expect(dropParticlePixelRatio(tsResult), 'the TS emitter has its pixelRatio uniform').toBeGreaterThan(0);
        for (const key of Object.keys(legacyResult)) {
            expect(tsResult[key], `scenario part "${key}"`).toEqual(legacyResult[key]);
        }
    });

    it('Animation stays callable the legacy way (Base.call(this)) - an ES class would throw', () => {
        const target = {} as LegacyWorld;
        window.THREE = createFakeRenderer().THREE as unknown as typeof window.THREE;
        loadPortedFiles([FILES[0]!], target as unknown as Window);
        const self: Record<string, unknown> = {};
        expect(outcome(() => target.Animation.call(self))).toEqual({ ok: undefined });
        expect(self).toEqual({ active: false });
    });
});
