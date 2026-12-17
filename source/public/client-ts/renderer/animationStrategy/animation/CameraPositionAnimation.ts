// Port of client/renderer/animationStrategy/animation/CameraPositionAnimation.js (published as
// window.CameraPositionAnimation). Eases the camera to a position during a replay.
//
// Faithful oddities (see TYPESCRIPT_CLIENT_REFACTOR.md): a passed `endTime` is never stored (only
// "not passed" sets 300), and render() never hands `paused` on, so the paused check is always
// false. The legacy file's unused `instantMove` helper is not ported.
import { inheritLegacyConstructor, legacyPrototype } from '../../../legacyCompat';
import { mathlib } from '../../../mathlib';
import type { Point } from '../../../types/geometry';
import type { ThreeObject } from '../../../types/three';
import type { AnimationConstructor } from './Animation';
import { replaySettings } from '../../replaySettings';

export function createCameraPositionAnimation(Animation: AnimationConstructor) {

    class CameraPositionAnimation extends Animation {
        declare time: number;
        declare position: Point;
        declare lastTime: number | null;
        declare endTime: number;
        declare duration: number;
        declare startPosition: Point | null;
        declare curve: ThreeObject;
        /** Where this pan last put the camera, and the replay time it did so at. */
        declare placed: Point | null;
        declare placedAt: number | null;
        /** The player moved the camera during this pan: it leaves the camera alone (until the replay goes back before it). */
        declare overridden: boolean;

        constructor(position: Point, time: number, endTime?: number) {
            super();
            const THREE = window.THREE;
            this.time = time;
            this.position = position;
            this.lastTime = null;
            this.endTime = 0;

            this.duration = 1000;

            if (endTime === undefined) {
                this.endTime = 300;
            }

            // the simultaneous replay (replaySettings.ts) leaves the camera to the player: no pan, no time
            if (replaySettings.simultaneous) {
                this.duration = 0;
                this.endTime = 0;
            }

            this.startPosition = null;
            this.placed = null;
            this.placedAt = null;
            this.overridden = false;

            this.curve = new THREE.CubicBezierCurve(new THREE.Vector2(0, 0), new THREE.Vector2(0.5, 0.0), new THREE.Vector2(0.5, 1), new THREE.Vector2(1, 1));
        }

        override render(now: number, total: number, last: number, delta: number, zoom: unknown, back: unknown): void {
            // `paused` is deliberately NOT passed on, exactly as in the legacy code.
            smoothMove.call(this, now, total, last, delta, zoom, back);
        }

        getDuration(): number {
            return this.duration + this.endTime;
        }
    }

    inheritLegacyConstructor(CameraPositionAnimation);
    legacyPrototype(CameraPositionAnimation, ['render', 'getDuration']);

    function smoothMove(this: CameraPositionAnimation, now: number, total: number, last: number, delta: number, zoom: unknown, back?: unknown, paused?: unknown): void {
        if (back) {
            return;
        }

        const t = total as number;
        if (t <= this.time) this.overridden = false; // the replay back before the pan: it pans again
        const camera = window.webglScene.camera.position;
        // the player moved the camera since this pan last placed it: theirs from here on
        if (this.placed && (Math.abs(camera.x - this.placed.x) > 0.5 || Math.abs(camera.y - this.placed.y) > 0.5)) {
            this.overridden = true;
            this.placed = null;
        }
        // the replay paused (its time standing still): the camera is left alone, so the player can move it
        if (this.overridden || t === this.placedAt) return;
        if (t > this.time && t < this.time + this.duration && !paused) {
            if (this.startPosition === null) {
                this.startPosition = {
                    x: window.webglScene.camera.position.x,
                    y: window.webglScene.camera.position.y
                };
            }
            const done = 1 - (this.time + this.duration - t) / this.duration;
            const point = this.curve.getPoint(done).y;

            const position = mathlib.getPointBetween(this.startPosition, this.position, point, true);

            doMove(position);
            this.placed = { x: camera.x, y: camera.y };
            this.placedAt = t;
        } else {
            this.startPosition = null;
            this.placed = null;
            this.placedAt = null;
        }
    }

    function doMove(position: Point): void {
        window.webglScene.moveCameraTo(position);
    }

    return CameraPositionAnimation;
}
