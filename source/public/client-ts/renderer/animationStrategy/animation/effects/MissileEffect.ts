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
import { addHitExplosions, createBoltProjectile, renderBoltSounds, missileSpeed, setUpFlight } from './projectile';
import type { ProjectileArgs } from './BoltEffect';
import { newReservations, reservationsOf, type ParticleSlot } from './bolt3DFlight';
import { cleanUpMissile3D, renderMissile3D, watchMissile3D } from './missile3DFlight';

/** The 2D trail's puffs' opacity. */
const TRAIL_OPACITY = 0.6;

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
            setUpFlight(this, { ...args, speed: missileSpeed(args.speed) });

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

            // 3D (missile3DFlight.ts): which particles are the hit's explosion, and which the missile and its trail
            const before = reservationsOf(this.emitterContainer);
            addHitExplosions(this, args, 4);
            const explosions = newReservations(this.emitterContainer, before);

            // Missile head — same pattern as BoltEffect.
            const head = createBoltProjectile(this);

            const trail = spawnTrail.call(this);
            watchMissile3D(this, args, [...head.map(slot => ({ slot, opacity: 1 })), ...trail.map(slot => ({ slot, opacity: TRAIL_OPACITY }))], explosions);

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
            renderMissile3D(this, total);
        }

        override cleanUp(): void {
            cleanUpMissile3D(this);
        }
    }

    inheritLegacyConstructor(MissileEffect);
    legacyPrototype(MissileEffect, ['getDuration', 'render', 'cleanUp']);

    /** The trail's particles: their slots (3D hides them, missile3DFlight.ts). */
    function spawnTrail(this: MissileEffect): ParticleSlot[] {
        const slots: ParticleSlot[] = [];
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
                .setOpacity(TRAIL_OPACITY)
                .setActivationTime(t)
                .setVelocity({ x: 0, y: 0 })
                .setPosition(pos)
                .setTexture(window.BaseParticle.prototype.texture.gas)
                .setColor(trailColor)
                .setAngle(Math.random() * 360);
            slots.push({ particle, index: particle.index as number });
            t += trailInterval;
        }
        return slots;
    }

    return MissileEffect;
}
