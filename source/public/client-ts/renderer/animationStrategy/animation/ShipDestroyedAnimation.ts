// Port of client/renderer/animationStrategy/animation/ShipDestroyedAnimation.js (published as
// window.ShipDestroyedAnimation). Camera pan, ship explosion, sound and fade-out for a destroyed
// ship. CameraPositionAnimation, FireAnimationHelper, ShipExplosion, gamedata and
// applyReplayPlaybackRate are read from window at call time.
import { coordinateConverter } from '../../../lib/coordinateConverter';
import { inheritLegacyConstructor, legacyPrototype } from '../../../legacyCompat';
import type { Point } from '../../../types/geometry';
import type { ThreeObject } from '../../../types/three';
import type { AnimationConstructor, MovementAnimations, ReplayPiece } from './Animation';
import type { ShipIcon } from '../../icon/ShipIcon';
import { lastOf } from '../../../model/accessors';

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

        constructor(time: number, shipIcon: ShipIcon, emitterContainer: ThreeObject, movementAnimations: MovementAnimations) {
            super();
            this.time = time;
            this.shipIcon = shipIcon;
            this.fadeoutTime = time + 2100;
            this.fadeoutDuration = 500;
            this.currentOpacity = 1.0;

            this.animations = [];
            this.explosionTriggered = false;
            this.soundTriggered = false;
            this.emitterContainer = emitterContainer;
            this.movementAnimations = movementAnimations;

            const cameraAnimation = new window.CameraPositionAnimation(getDestroyedPosition(this.shipIcon, this.time, this.movementAnimations), this.time);

            this.animations.push(cameraAnimation);
            this.duration = 4000; // match explosion duration
        }

        override render(now: number, total: number, last: number, delta: number, zoom: unknown, back?: unknown, paused?: unknown): void {
            const t = total as number;
            this.animations.forEach(animation => animation.render(now, total, last, delta, zoom, back, paused));

            if (!this.explosionTriggered && t >= this.time) {
                this.explosionTriggered = true;

                const position = getDestroyedPosition(this.shipIcon, this.time, this.movementAnimations);

                // --- Trigger explosion visuals ---
                this.explosion = new window.ShipExplosion(this.emitterContainer, {
                    time: this.time,
                    position: position
                });
            }

            // --- Trigger explosion sound (only if not paused or reversing) ---
            if (!this.soundTriggered && t >= this.time && window.gamedata.playAudio && !paused && !back) {
                this.soundTriggered = true;
                ShipDestroyedAnimation.playExplosionSound();
            }

            // --- Fadeout ---
            let opacity: number;
            if (t > this.fadeoutTime && t < this.fadeoutTime + this.fadeoutDuration) {
                opacity = 1 - (t - this.fadeoutTime) / this.fadeoutDuration;
            } else if (t < this.fadeoutTime) {
                opacity = 1;
            } else {
                opacity = 0;
            }

            if (this.currentOpacity !== opacity) {
                this.currentOpacity = opacity;
                this.shipIcon.setOpacity(opacity);
            }
        }

        getDuration(): number {
            return this.duration;
        }

        override cleanUp(): void {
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

    /* The replay plays every destruction AFTER the firing, so a ship a forced move shifted this turn (a Pre-Firing
       shift, a Gravity Well's pull) blows up where that left it. The movement animation alone stops where its own
       movement ended - which put a unit dragged into a well exploding one hex short of it. Same rule as
       AllWeaponFireAgainstShipAnimation's Firing-phase position. */
    function getDestroyedPosition(shipIcon: ShipIcon, time: number, movementAnimations: MovementAnimations): Point {
        if (shipIcon.preFireMovements && shipIcon.preFireMovements.length > 0) {
            const lastMove = lastOf(shipIcon.preFireMovements);
            return coordinateConverter.fromHexToGame(lastMove.position);
        }
        return window.FireAnimationHelper.getShipPositionAtTime(shipIcon, time, movementAnimations);
    }

    return ShipDestroyedAnimation;
}
