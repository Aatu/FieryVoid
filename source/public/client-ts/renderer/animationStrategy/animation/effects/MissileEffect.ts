// Port of client/renderer/animationStrategy/animation/effects/MissileEffect.js (published as
// window.MissileEffect).
//
// Missile-with-trail effect. Previously a byte-equivalent copy of BoltEffect;
// now adds a smoke/gas trail dropped along the projectile's path. All trail
// particles are pre-spawned with explicit activation times so timeline
// scrubbing in the replay shows them at the correct positions.
import { inheritLegacyConstructor, legacyPrototype } from '../../../../legacyCompat';
import type { ThreeObject } from '../../../../types/three';
import type { ParticleAnimationConstructor } from '../ParticleAnimation';
import { addHitExplosions, createBoltProjectile, renderBoltSounds, setUpFlight } from './projectile';
import type { ProjectileArgs } from './BoltEffect';

export function createMissileEffect(ParticleAnimation: ParticleAnimationConstructor) {

    class MissileEffect extends ParticleAnimation {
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
            setUpFlight(this, args);

            this.hasParticle = args.hasParticle;

            // ---------------- AUDIO ----------------
            this.soundVolume = args.soundVolume ?? 0.1;
            this.playedLaunchSound = false;
            this.playedImpactSound = false;

            if (!MissileEffect.cachedLaunchAudio) {
                MissileEffect.cachedLaunchAudio = new Audio("client/renderer/animationStrategy/animation/sound/TorpedoAudio.mp3");
            }
            if (!MissileEffect.cachedImpactAudio) {
                MissileEffect.cachedImpactAudio = new Audio("client/renderer/animationStrategy/animation/sound/ExplosionAudio.mp3");
            }

            addHitExplosions(this, args, 4);

            // Missile head — same pattern as BoltEffect.
            createBoltProjectile(this);

            spawnTrail.call(this);

            if (args.systemDestroyedEffect) {
                args.systemDestroyedEffect.add(this.target, args.damagedNames, this.time + this.duration);
                args.systemDestroyedEffect.add(this.target, args.critNames, this.time + this.duration, 'crit');
            }
        }

        getDuration(): number {
            return this.duration + this.fadeOutSpeed;
        }

        override render(now: number, total: number, last: number, delta: number, zoom: unknown, back?: unknown, paused?: unknown): void {
            renderBoltSounds(this, MissileEffect.cachedLaunchAudio, MissileEffect.cachedImpactAudio, "Missile", now, total, last, delta, zoom, back, paused);
        }
    }

    inheritLegacyConstructor(MissileEffect);
    legacyPrototype(MissileEffect, ['getDuration', 'render']);

    function spawnTrail(this: MissileEffect): void {
        const scale = 0.5; //Maybe change
        const trailColor = new window.THREE.Color(
            Math.min(1, this.color.r * scale),
            Math.min(1, this.color.g * scale),
            Math.min(1, this.color.b * scale)
        );

        const trailInterval = 30;                  // ms between drops
        const trailFadeIn = 25;
        const trailFadeOut = 500;
        const trailSize = Math.max(6, this.size / 4);

        let t = this.time;
        const endTime = this.time + this.duration;
        while (t <= endTime) {
            const elapsed = t - this.time;
            const pos = {
                x: this.origin.x + this.speedVector.x * elapsed,
                y: this.origin.y + this.speedVector.y * elapsed
            };
            const particle = this.emitterContainer.getParticle(this);
            particle
                .setSize(trailSize)
                .setFadeIn(t, trailFadeIn)
                .setFadeOut(t + trailFadeIn, trailFadeOut)
                .setOpacity(0.6)
                .setActivationTime(t)
                .setVelocity({ x: 0, y: 0 })
                .setPosition(pos)
                .setTexture(window.BaseParticle.prototype.texture.gas)
                .setColor(trailColor)
                .setAngle(Math.random() * 360);
            t += trailInterval;
        }
    }

    return MissileEffect;
}
