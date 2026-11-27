// Port of client/renderer/animationStrategy/animation/effects/MissileEffect.js (published as
// window.MissileEffect).
//
// Missile-with-trail effect. Previously a byte-equivalent copy of BoltEffect;
// now adds a smoke/gas trail dropped along the projectile's path. All trail
// particles are pre-spawned with explicit activation times so timeline
// scrubbing in the replay shows them at the correct positions.
import { inheritLegacyConstructor, legacyPrototype } from '../../../../legacyCompat';
import { mathlib } from '../../../../mathlib';
import type { ThreeObject } from '../../../../types/three';
import type { ParticleAnimationConstructor } from '../ParticleAnimation';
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
            this.time = args.time || 0;
            this.hit = args.hit || false;
            this.speed = args.speed || 1.6;
            this.color = args.color || new window.THREE.Color(0, 0, 0);
            this.origin = args.origin;
            this.target = { x: args.target.x, y: args.target.y };
            this.damage = args.damage || 0;
            this.size = args.size || 100;
            this.angle = -mathlib.getCompassHeadingOfPoint(this.origin, this.target);

            let distance = mathlib.distance(this.origin, this.target);
            if (!this.hit) {
                distance += Math.random() * 100 + 50;
            }
            this.speedVector = mathlib.getPointInDirection(this.speed, -this.angle, 0, 0, true);
            this.duration = distance / this.speed;

            this.fadeInSpeed = 25;
            this.fadeOutSpeed = this.hit ? 0 : 1000;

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

            if (this.hit) {
                this.duration -= 25;

                new window.Explosion(this.emitterContainer, {
                    size: this.size / 4,
                    position: this.target,
                    type: "glow",
                    color: args.color,
                    time: this.time + this.duration
                });

                if (this.damage) {
                    new window.Explosion(this.emitterContainer, {
                        size: 12 * this.damage + 12,
                        position: this.target,
                        type: ["gas", "pillar"][Math.round(Math.random() * 2)],
                        time: this.time + this.duration
                    });
                }
            }

            // Missile head — same pattern as BoltEffect.
            createMissileHead.call(this, this.size, this.color, this.origin);
            if (this.hasParticle) {
                createMissileHead.call(
                    this,
                    this.size / 2,
                    { r: 1, g: 1, b: 1 },
                    mathlib.getPointInDirection(this.size / 4.5, -this.angle, this.origin.x, this.origin.y, true)
                );
            }

            spawnTrail.call(this);

            if (args.systemDestroyedEffect) {
                args.systemDestroyedEffect.add(this.target, args.damagedNames, this.time + this.duration);
                args.systemDestroyedEffect.add(this.target, args.critNames, this.time + this.duration, 'crit');
            }
        }

        getDuration(): number {
            return this.duration + this.fadeOutSpeed;
        }

        override render(now?: number, total?: number, last?: number, delta?: number, zoom?: unknown, back?: unknown, paused?: unknown): void {
            if (this.emitterContainer && this.emitterContainer.render) {
                this.emitterContainer.render(now, total, last, delta, zoom, back, paused);
            }

            if (window.gamedata.playAudio && !this.playedLaunchSound && (total as number) >= this.time && !paused && !back) {
                try {
                    const launchSound = MissileEffect.cachedLaunchAudio!.cloneNode(true) as HTMLAudioElement;
                    launchSound.volume = this.soundVolume;
                    launchSound.currentTime = 0;
                    window.applyReplayPlaybackRate(launchSound);
                    launchSound.play().catch(() => { });
                    this.playedLaunchSound = true;
                } catch (e) {
                    console.warn("Missile launch sound failed:", e);
                }
            }

            if (window.gamedata.playAudio && this.hit && !this.playedImpactSound && (total as number) >= this.time + this.duration - 50 && !paused && !back) {
                try {
                    const impactSound = MissileEffect.cachedImpactAudio!.cloneNode(true) as HTMLAudioElement;
                    impactSound.volume = this.soundVolume;
                    impactSound.currentTime = 0;
                    window.applyReplayPlaybackRate(impactSound);
                    impactSound.play().catch(() => { });
                    this.playedImpactSound = true;
                } catch (e) {
                    console.warn("Missile impact sound failed:", e);
                }
            }
        }
    }

    inheritLegacyConstructor(MissileEffect);
    legacyPrototype(MissileEffect, ['getDuration', 'render']);

    function createMissileHead(this: MissileEffect, size: number, color: unknown, position: { x: number; y: number }): void {
        const particle = this.emitterContainer.getParticle(this);
        particle
            .setSize(size)
            .setFadeIn(this.time, this.fadeInSpeed)
            .setFadeOut(this.time + this.duration, this.fadeOutSpeed)
            .setOpacity(1.0)
            .setActivationTime(this.time)
            .setVelocity(this.speedVector)
            .setPosition(position)
            .setTexture(window.BaseParticle.prototype.texture.bolt)
            .setColor(color)
            .setAngle(this.angle);
    }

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
