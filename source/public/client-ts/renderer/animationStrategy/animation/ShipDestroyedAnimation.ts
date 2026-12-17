// Port of client/renderer/animationStrategy/animation/ShipDestroyedAnimation.js (published as
// window.ShipDestroyedAnimation). Camera pan, ship explosion, sound and fade-out for a destroyed
// ship. CameraPositionAnimation, FireAnimationHelper, ShipExplosion, gamedata and
// applyReplayPlaybackRate are read from window at call time.
import { inheritLegacyConstructor, legacyPrototype } from '../../../legacyCompat';
import type { ThreeObject } from '../../../types/three';
import type { AnimationConstructor, MovementAnimations, ReplayPiece } from './Animation';
import type { ShipIcon } from '../../icon/ShipIcon';
import { getShipPositionAfterFiring } from './FireAnimationHelper';
import { updateShipFadeOut } from './shipFadeOut';
import { ShipExplosion3D, TOGETHER_SPREAD } from '../../shipExplosion3D';
import type { ModelOwner } from '../../shipModels3D';

/** The cinematic replay's destruction: the ship starts fading this long (ms) after its final blast, and the animation lasts this long. */
const CINEMATIC_FADE_DELAY = 100;
/** The cinematic replay: how long (ms) the ship takes to fade out. */
const CINEMATIC_FADE_DURATION = 150;
const CINEMATIC_DURATION = 2000;

export function createShipDestroyedAnimation(Animation: AnimationConstructor) {

    class ShipDestroyedAnimation extends Animation {
        declare static cachedAudio: HTMLAudioElement | undefined;
        declare static playExplosionSound: () => void;

        declare time: number;
        declare shipIcon: ShipIcon;
        declare fadeoutTime: number;
        declare fadeoutDuration: number;
        declare currentOpacity: number;
        declare animations: ReplayPiece[];
        declare explosionTriggered: boolean;
        declare soundTriggered: boolean;
        declare emitterContainer: ThreeObject;
        declare movementAnimations: MovementAnimations;
        declare duration: number;
        declare explosion: InstanceType<Window['ShipExplosion']>;
        /** 3D: the explosion on top of the ship's model (shipExplosion3D.ts), instead of the 2D one. */
        declare explosion3D: ShipExplosion3D | null;

        /** The cinematic replay: the final blast at `time` and the small ones with it (not before it), the ship fading with them. */
        declare finalOnly: boolean;

        constructor(time: number, shipIcon: ShipIcon, emitterContainer: ThreeObject, movementAnimations: MovementAnimations, finalOnly = false) {
            super();
            this.time = time;
            this.shipIcon = shipIcon;
            if (finalOnly) this.finalOnly = true;
            this.fadeoutTime = time + (finalOnly ? CINEMATIC_FADE_DELAY : 2100);
            this.fadeoutDuration = finalOnly ? CINEMATIC_FADE_DURATION : 500;
            this.currentOpacity = 1.0;

            this.animations = [];
            this.explosionTriggered = false;
            this.soundTriggered = false;
            this.emitterContainer = emitterContainer;
            this.movementAnimations = movementAnimations;

            const cameraAnimation = new window.CameraPositionAnimation(getShipPositionAfterFiring(this.shipIcon, this.time, this.movementAnimations), this.time);

            this.animations.push(cameraAnimation);
            this.duration = finalOnly ? CINEMATIC_DURATION : 4000; // match explosion duration
        }

        override render(now: number, total: number, last: number, delta: number, zoom: unknown, back?: unknown, paused?: unknown): void {
            const t = total as number;
            this.animations.forEach(animation => animation.render(now, total, last, delta, zoom, back, paused));

            if (!this.explosionTriggered && t >= this.time) {
                this.explosionTriggered = true;

                const position = getShipPositionAfterFiring(this.shipIcon, this.time, this.movementAnimations);

                // --- Trigger explosion visuals ---
                this.explosion3D = ShipExplosion3D.create(this.emitterContainer.scene, this.shipIcon as unknown as ModelOwner, this.time, undefined, undefined, this.finalOnly === true);
                if (!this.explosion3D && this.finalOnly) {
                    // 2D, the cinematic replay: ShipExplosion's blasts, all now (the small ones within TOGETHER_SPREAD)
                    new window.Explosion(this.emitterContainer, { size: 80, position, type: "gas", time: this.time });
                    new window.Explosion(this.emitterContainer, { size: 200, position, type: "glow", time: this.time });
                    let amount = Math.round(Math.random() * 5) + 2;
                    while (amount--) {
                        new window.Explosion(this.emitterContainer, {
                            size: (Math.random() * 2 + 1) * 12,
                            position: { x: position.x + Math.random() * 30 - 15, y: position.y + Math.random() * 30 - 15 },
                            type: ["gas", "pillar"][Math.round(Math.random() * 2)],
                            time: this.time + Math.random() * TOGETHER_SPREAD
                        });
                    }
                } else if (!this.explosion3D) {
                    this.explosion = new window.ShipExplosion(this.emitterContainer, {
                        time: this.time,
                        position: position
                    });
                }
            }
            this.explosion3D?.render(now, total, last, delta, zoom);

            // --- Trigger explosion sound (only if not paused or reversing) ---
            if (!this.soundTriggered && t >= this.time && window.gamedata.playAudio && !paused && !back) {
                this.soundTriggered = true;
                ShipDestroyedAnimation.playExplosionSound();
            }

            updateShipFadeOut(this, t);
        }

        getDuration(): number {
            return this.duration;
        }

        override cleanUp(): void {
            this.explosion3D?.cleanUp();
            this.shipIcon.setOpacity(1);
        }
    }

    // Assigned, not `static`, so it is an enumerable own property like the legacy one.
    ShipDestroyedAnimation.playExplosionSound = function (): void {
        if (!ShipDestroyedAnimation.cachedAudio) {
            ShipDestroyedAnimation.cachedAudio = new Audio("client/renderer/animationStrategy/animation/sound/ShipExplosionAudio.mp3");
            ShipDestroyedAnimation.cachedAudio.volume = 0.1;
        }

        try {
            const explosionSound = ShipDestroyedAnimation.cachedAudio.cloneNode(true) as HTMLAudioElement;
            explosionSound.currentTime = 0;
            window.applyReplayPlaybackRate(explosionSound);
            explosionSound.play().catch(() => { });
        } catch (e) {
            console.warn("Explosion sound playback failed:", e);
        }
    };

    inheritLegacyConstructor(ShipDestroyedAnimation);
    legacyPrototype(ShipDestroyedAnimation, ['render', 'getDuration', 'cleanUp']);

    return ShipDestroyedAnimation;
}
