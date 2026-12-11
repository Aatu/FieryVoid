// Port of client/renderer/animationStrategy/animation/ShipJumpAnimation.js (published as
// window.ShipJumpAnimation). Camera pan, jump-point swirl, sound and fade-out for a ship leaving
// through a jump point. CameraPositionAnimation, FireAnimationHelper, ShipJumpPoint, gamedata and
// applyReplayPlaybackRate are read from window at call time.
import { coordinateConverter } from '../../../lib/coordinateConverter';
import { inheritLegacyConstructor, legacyPrototype } from '../../../legacyCompat';
import type { Point } from '../../../types/geometry';
import type { ThreeObject } from '../../../types/three';
import type { AnimationConstructor, MovementAnimations, ReplayPiece } from './Animation';
import type { ShipIcon } from '../../icon/ShipIcon';
import { lastOf } from '../../../model/accessors';

export function createShipJumpAnimation(Animation: AnimationConstructor) {

    /* noJumpPoint - draw the fade WITHOUT the cyan vortex swirl. Shadow Association hulls do not
       tear a B5 jump point open, they simply fade out (user ruling 2026-08-25), and the flag rides
       their Phasing Drive's blueprint as noJumpPointAnimation - see PhasingDrive in
       baseSystems.php, and the caller in ReplayAnimationStrategy.animateShipDestruction.
       The camera pan, the fade and the log entry are kept; the particle effect AND the jump
       sound both go, because ShipJumpAudio is the sound of a vortex tearing open and a ship
       that never opens one should not make it (user ruling 2026-08-25). */
    class ShipJumpAnimation extends Animation {
        declare time: number;
        declare shipIcon: ShipIcon;
        declare fadeoutTime: number;
        declare fadeoutDuration: number;
        declare currentOpacity: number;
        declare animations: ReplayPiece[];
        declare explosion: InstanceType<Window['ShipJumpPoint']> | null;
        declare duration: number;
        declare explosionTriggered: boolean;
        declare sound: HTMLAudioElement | null;

        constructor(time: number, shipIcon: ShipIcon, emitterContainer: ThreeObject, movementAnimations: MovementAnimations, noJumpPoint?: unknown) {
            super();
            this.time = time;
            this.shipIcon = shipIcon;
            this.fadeoutTime = time + 2100;
            this.fadeoutDuration = 500;
            this.currentOpacity = 1.0;

            this.animations = [];

            const position = getJumpPosition(this.shipIcon, this.time, movementAnimations);
            const cameraAnimation = new window.CameraPositionAnimation(position, this.time);
            this.animations.push(cameraAnimation);

            if (noJumpPoint) {
                this.explosion = null;
                /* The fade is the whole animation now, so it has to state its own length - without the
                   jump point there is nothing left to ask. It ends when the fade does, which is 400ms
                   shorter than ShipJumpPoint's 4000 and keeps the replay from sitting on an empty hex. */
                this.duration = (this.fadeoutTime - this.time) + this.fadeoutDuration;
            } else {
                this.explosion = new window.ShipJumpPoint(emitterContainer, {
                    time: this.time,
                    position: position
                });

                this.duration = this.explosion.getDuration();
            }

            // --- 🔊 Add sound support ---
            // A silent fade has no Audio object at all, so nothing is fetched for it either. render()
            // and cleanUp() both test this.sound rather than the flag, which is the same null check
            // cleanUp already made.
            this.explosionTriggered = false;
            this.sound = null;
            if (!noJumpPoint) {
                this.sound = new Audio("client/renderer/animationStrategy/animation/sound/ShipJumpAudio.mp3");
                this.sound.volume = 0.7;
            }
        }

        override render(now: number, total: number, last: number, delta: number, zoom: unknown, back?: unknown, paused?: unknown): void {
            const t = total as number;

            // --- 🔊 Play sound once when jump starts ---
            if (this.sound && !this.explosionTriggered && t >= this.time && window.gamedata.playAudio && !paused && !back) {
                this.sound.currentTime = 0;
                window.applyReplayPlaybackRate(this.sound);
                this.sound.play().catch(() => {});
                this.explosionTriggered = true;
            }

            this.animations.forEach(function (animation) {
                animation.render(now, total, last, delta, zoom, back, paused);
            });

            // --- existing opacity fading code ---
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
            if (this.sound) {
                this.sound.pause();
                this.sound.currentTime = 0;
            }
        }
    }

    inheritLegacyConstructor(ShipJumpAnimation);
    legacyPrototype(ShipJumpAnimation, ['render', 'getDuration', 'cleanUp']);

    /* A boosted drive leaves at the END of Firing, and the replay plays the jump after all firing - so a ship a forced
       move shifted this turn (a Pre-Firing shift, a Gravity Well's pull) jumps from where that left it. The movement
       animation alone stops where its own movement ended (a dragged Jupiter opened its vortex 3 hexes short, game
       4550). Same rule as ShipDestroyedAnimation. */
    function getJumpPosition(shipIcon: ShipIcon, time: number, movementAnimations: MovementAnimations): Point {
        if (shipIcon.preFireMovements && shipIcon.preFireMovements.length > 0) {
            const lastMove = lastOf(shipIcon.preFireMovements);
            return coordinateConverter.fromHexToGame(lastMove.position);
        }
        return window.FireAnimationHelper.getShipPositionAtTime(shipIcon, time, movementAnimations);
    }

    return ShipJumpAnimation;
}
