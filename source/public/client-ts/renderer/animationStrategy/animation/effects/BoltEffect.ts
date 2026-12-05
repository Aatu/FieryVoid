// Port of client/renderer/animationStrategy/animation/effects/BoltEffect.js (published as
// window.BoltEffect). A bolt flying from origin to target, with an impact explosion and sound.
// Explosion, BaseParticle, gamedata and applyReplayPlaybackRate are read from window at call time.
import { inheritLegacyConstructor, legacyPrototype } from '../../../../legacyCompat';
import type { ThreeObject } from '../../../../types/three';
import type { ParticleAnimationConstructor } from '../ParticleAnimation';
import { DEFAULT_PROJECTILE_SPEED, boltScale, addHitExplosions, boltSize, createBoltProjectile, renderBoltSounds, setUpFlight } from './projectile';
import { cleanUpBolt3D, newReservations, renderBolt3D, reservationsOf, watchBolt3D } from './bolt3DFlight';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ProjectileArgs = Record<string, any>;

export function createBoltEffect(ParticleAnimation: ParticleAnimationConstructor) {

    class BoltEffect extends ParticleAnimation {
        declare static cachedLaunchAudio: HTMLAudioElement | undefined;
        declare static cachedImpactAudio: HTMLAudioElement | undefined;

        declare scene: ThreeObject;
        declare time: number;
        declare hit: boolean;
        declare speed: number;
        declare origin: { x: number; y: number };
        declare target: { x: number; y: number };
        declare damage: number;
        declare size: number;
        declare angle: number;
        declare speedVector: { x: number; y: number };
        declare duration: number;
        declare fadeInSpeed: number;
        declare fadeOutSpeed: number;
        declare hasParticle: unknown;
        declare soundVolume: number;
        declare playedLaunchSound: boolean;
        declare playedImpactSound: boolean;

        constructor(emitterContainer: ThreeObject, args?: ProjectileArgs) {
            super(emitterContainer);
            args = args || {};

            this.scene = args.scene;
            // a bolt flies at boltScale.speed of the speed (projectile.ts)
            setUpFlight(this, { ...args, speed: (args.speed || DEFAULT_PROJECTILE_SPEED) * boltScale.speed });

            this.hasParticle = args.hasParticle;

            // ---------------- AUDIO ----------------
            this.soundVolume = args.soundVolume ?? 0.05;
            this.playedLaunchSound = false;
            this.playedImpactSound = false;

            if (!BoltEffect.cachedLaunchAudio) {
                BoltEffect.cachedLaunchAudio = new Audio("client/renderer/animationStrategy/animation/sound/BoltAudio.mp3");
            }
            if (!BoltEffect.cachedImpactAudio) {
                BoltEffect.cachedImpactAudio = new Audio("client/renderer/animationStrategy/animation/sound/ExplosionAudio.mp3");
            }

            // 3D (bolt3DFlight.ts): which particles are the hit's explosion and which the bolt
            const before = reservationsOf(this.emitterContainer);
            addHitExplosions(this, args, 4);
            const explosions = newReservations(this.emitterContainer, before);

            const particles = createBoltProjectile(this, boltSize(this));
            watchBolt3D(this, args, particles, explosions);

            if (args.systemDestroyedEffect) {
                args.systemDestroyedEffect.add(this.target, args.damagedNames, this.time + this.duration);
                args.systemDestroyedEffect.add(this.target, args.critNames, this.time + this.duration, 'crit');
            }
        }

        getDuration(): number {
            return this.duration + this.fadeOutSpeed;
        }

        override render(now: number, total: number, last: number, delta: number, zoom: unknown, back?: unknown, paused?: unknown): void {
            renderBoltSounds(this, BoltEffect.cachedLaunchAudio, BoltEffect.cachedImpactAudio, "Bolt", now, total, last, delta, zoom, back, paused);
            renderBolt3D(this, total);
        }

        override cleanUp(): void {
            cleanUpBolt3D(this);
        }
    }

    inheritLegacyConstructor(BoltEffect);
    legacyPrototype(BoltEffect, ['getDuration', 'render', 'cleanUp']);

    return BoltEffect;
}
