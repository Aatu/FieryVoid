// Port of client/renderer/animationStrategy/animation/ParticleEmitterContainer.js (published as
// window.ParticleEmitterContainer). Hands out particles from a growing pool of emitters.
//
// A constructor function, not a class: the legacy constructor sets its fields BEFORE calling
// Animation's, which a class can't do before super(), and a function keeps the order exact.
import type { ThreeObject } from '../../../types/three';
import type { Animation, AnimationConstructor } from './Animation';

interface Reservation { animation: unknown; indexes: number[] }
interface EmitterEntry { emitter: ThreeObject; reservations: Reservation[] }

export interface ParticleEmitterContainer extends Animation {
    emitters: EmitterEntry[];
    scene: ThreeObject;
    defaultParticleAmount: number | undefined;
    emitterClass: new (scene: ThreeObject, amount?: number, args?: object) => ThreeObject;
    emitterArgs: object;
    getParticle(animation?: unknown): ThreeObject;
    /** z: 3D, up off the board (a hit on a ship's model); without it, the emitters' own z (back from a raised one). */
    setPosition(pos: { x: number; y: number; z?: number }): void;
}

export interface ParticleEmitterContainerConstructor {
    new (scene: ThreeObject, defaultParticleAmount?: number, emitterClass?: ParticleEmitterContainer['emitterClass'], emitterArgs?: object): ParticleEmitterContainer;
    prototype: ParticleEmitterContainer;
}

/** The legacy IIFE: reads its base class while loading. */
export function createParticleEmitterContainer(Animation: AnimationConstructor): ParticleEmitterContainerConstructor {

    const ParticleEmitterContainer = function ParticleEmitterContainer(this: ParticleEmitterContainer, scene: ThreeObject, defaultParticleAmount: number, emitterClass?: ParticleEmitterContainer['emitterClass'], emitterArgs?: object) {
        this.emitters = [];
        this.scene = scene;
        this.defaultParticleAmount = defaultParticleAmount;
        // Read from window when constructed, like the legacy bare `ParticleEmitter`.
        this.emitterClass = emitterClass || (window as unknown as { ParticleEmitter: ParticleEmitterContainer['emitterClass'] }).ParticleEmitter;
        this.emitterArgs = emitterArgs || {};
        Animation.call(this);
    } as unknown as ParticleEmitterContainerConstructor;

    ParticleEmitterContainer.prototype = Object.create(Animation.prototype);

    ParticleEmitterContainer.prototype.getParticle = function (this: ParticleEmitterContainer, animation: unknown): ThreeObject {

        let particle: ThreeObject;
        let emitter: EmitterEntry | null = null;

        for (const i in this.emitters) {
            particle = this.emitters[i]!.emitter.getParticle();
            if (particle) {
                emitter = this.emitters[i]!;
            }
        }

        if (!particle) {
            this.emitters.push({ emitter: new this.emitterClass(this.scene, this.defaultParticleAmount, this.emitterArgs), reservations: [] });
            return this.getParticle(animation);
        }

        const reservation = getReservation(emitter!.reservations, animation, true)!;
        reservation.indexes.push(particle.index);
        return particle;
    };

    ParticleEmitterContainer.prototype.cleanUp = function (this: ParticleEmitterContainer): void {
        this.emitters.forEach(function (emitter) {
            emitter.emitter.cleanUp();
        });
        this.emitters = [];
    };

    ParticleEmitterContainer.prototype.setPosition = function (this: ParticleEmitterContainer, pos: { x: number; y: number; z?: number }): void {
        this.emitters.forEach(function (emitter) {
            const mesh = emitter.emitter.mesh;
            mesh.position.x = pos.x;
            mesh.position.y = pos.y;
            if (pos.z !== undefined) {
                if (mesh.userData.flatZ === undefined) mesh.userData.flatZ = mesh.position.z;
                mesh.position.z = pos.z;
            } else if (mesh.userData?.flatZ !== undefined) {
                mesh.position.z = mesh.userData.flatZ;
                delete mesh.userData.flatZ;
            }
        });
    };

    ParticleEmitterContainer.prototype.render = function (this: ParticleEmitterContainer, now: number, total: number, last: number, delta: number, zoom: unknown): void {
        this.emitters.forEach(function (emitter) {
            emitter.emitter.render(now, total, last, delta, zoom);
        });
    };

    function getReservation(reservations: Reservation[], animation: unknown, create: boolean): Reservation | undefined {
        let reservation = reservations.find(function (reservation) {
            return reservation.animation === animation;
        });

        if (!reservation && create) {
            reservation = { animation: animation, indexes: [] };
            reservations.push(reservation);
        }

        return reservation;
    }

    return ParticleEmitterContainer;
}
