// Port of client/renderer/animationStrategy/animation/ParticleAnimation.js (published as
// window.ParticleAnimation). Base of the particle weapon effects.
//
// ⚠️ A CONSTRUCTOR FUNCTION, NOT A CLASS: five legacy effects call `ParticleAnimation.call(this, ...)`
// (see Animation.ts). Note it never runs Animation's constructor itself, exactly as the legacy one.
// Math.seedrandom comes from client-ts/lib/seedRandom.ts (installed by publish.ts as client/lib/seedRandom.js).
import type { ThreeObject } from '../../../types/three';
import type { Animation, AnimationConstructor } from './Animation';

export interface ParticleAnimation extends Animation {
    seed: unknown;
    emitterContainer: ThreeObject;
    color?: ThreeObject;
    create(): void;
    getRandomColor(): ThreeObject;
    getWeaponColor(): ThreeObject;
    getSmokeColor(): ThreeObject;
}

export interface ParticleAnimationConstructor {
    new (emitterContainer?: ThreeObject, seed?: unknown): ParticleAnimation;
    (this: ParticleAnimation, emitterContainer?: ThreeObject, seed?: unknown): void;
    prototype: ParticleAnimation;
}

type SeededMath = Math & { seedrandom(seed?: unknown): unknown };

/** The legacy IIFE: reads its base class while loading (`Object.create(Animation.prototype)`). */
export function createParticleAnimation(Animation: AnimationConstructor): ParticleAnimationConstructor {

    const ParticleAnimation = function ParticleAnimation(this: ParticleAnimation, emitterContainer: ThreeObject, seed?: unknown) {
        this.seed = seed || Math.random();
        this.emitterContainer = emitterContainer;
        this.create();
    } as unknown as ParticleAnimationConstructor;

    ParticleAnimation.prototype = Object.create(Animation.prototype);

    ParticleAnimation.prototype.create = function (this: ParticleAnimation): void {
        (Math as SeededMath).seedrandom(this.seed);
    };

    ParticleAnimation.prototype.getRandomColor = function (this: ParticleAnimation): ThreeObject {
        if (this.color) {
            return this.color;
        }

        return new window.THREE.Color().setRGB(1, (255 - Math.floor(Math.random() * 255)) / 255, Math.floor(Math.random() * 155) / 255);
    };

    ParticleAnimation.prototype.getWeaponColor = function (this: ParticleAnimation): ThreeObject { //Added so that if a weapon colour is passed in arg variables, it will be used.
        if (this.color) {
            return this.color;
        }
        return new window.THREE.Color().setRGB(122 / 255, 221 / 255, 255 / 255);
    };

    ParticleAnimation.prototype.getSmokeColor = function (): ThreeObject {
        const c = (Math.random() * 50 + 20) / 255;
        return new window.THREE.Color().setRGB(c, c, c + 0.05);
    };

    return ParticleAnimation;
}
