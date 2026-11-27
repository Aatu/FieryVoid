// Port of client/renderer/animationStrategy/animation/effects/TorpedoEffect.js (published as
// window.TorpedoEffect). A glowing torpedo with a launch and explosion sound.
import { inheritLegacyConstructor, legacyPrototype } from '../../../../legacyCompat';
import { mathlib } from '../../../../mathlib';
import type { ThreeObject } from '../../../../types/three';
import type { ParticleAnimationConstructor } from '../ParticleAnimation';
import type { ProjectileArgs } from './BoltEffect';

export function createTorpedoEffect(ParticleAnimation: ParticleAnimationConstructor) {

    class TorpedoEffect extends ParticleAnimation {
        declare static cachedLaunchAudio: HTMLAudioElement | undefined;
        declare static cachedExplosionAudio: HTMLAudioElement | undefined;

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
        declare soundVolume: number;
        declare playedLaunchSound: boolean;
        declare playedImpactSound: boolean;

        constructor(emitterContainer: ThreeObject, args?: ProjectileArgs) {
            super(emitterContainer);

            if (!args) {
                args = {};
            }

            this.time = args.time || 0;
            this.hit = args.hit || false;
            this.speed = args.speed || 1.6;
            this.color = args.color || new window.THREE.Color(0, 0, 0);
            this.origin = args.origin;
            this.target = {
                x: args.target.x,
                y: args.target.y
            };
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

            // --- 🔊 Audio setup ---
            this.soundVolume = args.soundVolume ?? 0.1;
            this.playedLaunchSound = false;
            this.playedImpactSound = false;

            // Cache reusable Audio objects globally
            if (!TorpedoEffect.cachedLaunchAudio) {
                TorpedoEffect.cachedLaunchAudio = new Audio("client/renderer/animationStrategy/animation/sound/TorpedoAudio.mp3");
            }
            if (!TorpedoEffect.cachedExplosionAudio) {
                TorpedoEffect.cachedExplosionAudio = new Audio("client/renderer/animationStrategy/animation/sound/ExplosionAudio.mp3");
            }

            if (this.hit) {
                this.duration -= 25;

                new window.Explosion(this.emitterContainer, {
                    size: this.size / 3,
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

            createTorpedoParticles.call(this, this.size, this.color, this.origin);

            if (args.systemDestroyedEffect) {
                args.systemDestroyedEffect.add(this.target, args.damagedNames, this.time + this.duration);
                args.systemDestroyedEffect.add(this.target, args.critNames, this.time + this.duration, 'crit');
            }
        }

        getDuration(): number {
            return this.duration + this.fadeOutSpeed;
        }

        // --- 🔊 Add render() just for sound timing ---
        override render(now?: number, total?: number, last?: number, delta?: number, zoom?: unknown, back?: unknown, paused?: unknown): void {
            if (this.emitterContainer && this.emitterContainer.render) {
                this.emitterContainer.render(now, total, last, delta, zoom);
            }

            // --- Only play sounds once the animation has actually started running ---
            // Prevent sounds from triggering during replay preload or setup.
            if ((total as number) < this.time) {
                return;
            }

            // 🛑 Do not play sounds if we are paused or scrubbing backwards
            if (paused || back) return;

            // --- Play launch sound (only once) ---
            if (window.gamedata.playAudio && !this.playedLaunchSound) {
                try {
                    const launchSound = TorpedoEffect.cachedLaunchAudio!.cloneNode(true) as HTMLAudioElement;
                    launchSound.volume = this.soundVolume;
                    launchSound.currentTime = 0;
                    window.applyReplayPlaybackRate(launchSound);
                    launchSound.play().catch(() => { });
                    this.playedLaunchSound = true;
                } catch (e) {
                    console.warn("Torpedo launch sound failed:", e);
                }
            }

            // --- Play explosion sound ---
            const explosionTime = this.time + this.duration - 50; // slightly before impact
            if (window.gamedata.playAudio && this.hit && !this.playedImpactSound && (total as number) >= explosionTime) {
                try {
                    const explosionSound = TorpedoEffect.cachedExplosionAudio!.cloneNode(true) as HTMLAudioElement;
                    explosionSound.volume = this.soundVolume;
                    explosionSound.currentTime = 0;
                    window.applyReplayPlaybackRate(explosionSound);
                    explosionSound.play().catch(() => { });
                    this.playedImpactSound = true;
                } catch (e) {
                    console.warn("Torpedo explosion sound failed:", e);
                }
            }
        }
    }

    inheritLegacyConstructor(TorpedoEffect);
    legacyPrototype(TorpedoEffect, ['getDuration', 'render']);

    function createTorpedoParticles(this: TorpedoEffect, size: number, color: unknown, position: { x: number; y: number }): void {
        const texture = window.BaseParticle.prototype.texture;
        let particle;
        let amount = Math.ceil(Math.random() * 3) + 4;
        while (amount--) {
            const angle = Math.random() * 360;
            particle = this.emitterContainer.getParticle(this);
            particle.setSize(size * 0.5).setFadeIn(this.time, this.fadeInSpeed).setFadeOut(this.time + this.duration, this.fadeOutSpeed).setOpacity(0.3).setActivationTime(this.time).setVelocity(this.speedVector).setPosition(position).setTexture(texture.bolt).setColor(color).setAngle(angle).setAngleChange(0.4);

            particle = this.emitterContainer.getParticle(this);
            particle.setSize(size * 1.2).setFadeIn(this.time, this.fadeInSpeed).setFadeOut(this.time + this.duration, this.fadeOutSpeed).setOpacity(0.2).setActivationTime(this.time).setVelocity(this.speedVector).setPosition(position).setTexture(texture.bolt).setColor(color).setAngle(angle).setAngleChange(0.4);
        }

        particle = this.emitterContainer.getParticle(this);
        particle.setSize(size).setFadeIn(this.time, this.fadeInSpeed).setFadeOut(this.time + this.duration, this.fadeOutSpeed).setOpacity(0.5).setActivationTime(this.time).setVelocity(this.speedVector).setPosition(position).setTexture(texture.glow).setColor(color);

        particle = this.emitterContainer.getParticle(this);
        particle.setSize(size / 4).setFadeIn(this.time, this.fadeInSpeed).setFadeOut(this.time + this.duration, this.fadeOutSpeed).setOpacity(1.0).setActivationTime(this.time).setVelocity(this.speedVector).setPosition(position).setTexture(texture.glow).setColor(color);
    }

    return TorpedoEffect;
}
