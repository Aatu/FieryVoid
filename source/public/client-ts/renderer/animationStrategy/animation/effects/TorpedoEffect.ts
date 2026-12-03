// Port of client/renderer/animationStrategy/animation/effects/TorpedoEffect.js (published as
// window.TorpedoEffect). A glowing torpedo with a launch and explosion sound.
import { inheritLegacyConstructor, legacyPrototype } from '../../../../legacyCompat';
import type { ThreeObject } from '../../../../types/three';
import type { ParticleAnimationConstructor } from '../ParticleAnimation';
import type { ProjectileArgs } from './BoltEffect';
import { addHitExplosions, createGlowParticles, playSoundCopy, setUpFlight } from './projectile';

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

            setUpFlight(this, args);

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

            addHitExplosions(this, args, 3);

            createGlowParticles(this, this.size, this.color, this.origin);

            if (args.systemDestroyedEffect) {
                args.systemDestroyedEffect.add(this.target, args.damagedNames, this.time + this.duration);
                args.systemDestroyedEffect.add(this.target, args.critNames, this.time + this.duration, 'crit');
            }
        }

        getDuration(): number {
            return this.duration + this.fadeOutSpeed;
        }

        // --- 🔊 Add render() just for sound timing ---
        override render(now: number, total: number, last: number, delta: number, zoom: unknown, back?: unknown, paused?: unknown): void {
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
                if (playSoundCopy(TorpedoEffect.cachedLaunchAudio, this.soundVolume, "Torpedo launch sound failed:")) {
                    this.playedLaunchSound = true;
                }
            }

            // --- Play explosion sound ---
            const explosionTime = this.time + this.duration - 50; // slightly before impact
            if (window.gamedata.playAudio && this.hit && !this.playedImpactSound && (total as number) >= explosionTime) {
                if (playSoundCopy(TorpedoEffect.cachedExplosionAudio, this.soundVolume, "Torpedo explosion sound failed:")) {
                    this.playedImpactSound = true;
                }
            }
        }
    }

    inheritLegacyConstructor(TorpedoEffect);
    legacyPrototype(TorpedoEffect, ['getDuration', 'render']);

    return TorpedoEffect;
}
