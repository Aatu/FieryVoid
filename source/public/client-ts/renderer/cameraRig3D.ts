// 3D view, step 2a: the perspective camera of the 3D view, looking at a point on the board.
//
// - target: the board point at the centre of the screen (game units, the board plane is z = 0);
// - zoom: the same number as the 2D zoom (game units per screen pixel). With no tilt the 3D view
//   shows exactly what the 2D view shows at that zoom; the camera distance follows from it;
// - yaw: rotation around the board's vertical axis, degrees. 0 = game north (+y) up the screen;
// - tilt: angle away from straight down, degrees, TILT_MIN..TILT_MAX. The camera sits behind the
//   target (opposite the screen's "up") and above it.
//
// Rules stay 2D: the board is drawn flat (webglScene presses its z together), so only the view moves.
import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import type { Point } from '../types/geometry';

export const FOV = 45;
export const TILT_MIN = 0;
export const TILT_MAX = 70;
export const DEFAULT_TILT = 45;

export class CameraRig3D {
    readonly camera: PerspectiveCamera;
    target: Point = { x: 0, y: 0 };
    zoom = 1;
    yaw = 0;
    tilt = DEFAULT_TILT;
    /** How far tiltBy goes: the game's TILT_MIN..TILT_MAX; the ship editor's reaches under the board (past 90). */
    tiltLimits: readonly [number, number] = [TILT_MIN, TILT_MAX];
    height: number;

    constructor(width: number, height: number) {
        this.height = height;
        this.camera = new PerspectiveCamera(FOV, width / height, 1, 200000);
        this.camera.rotation.order = 'ZXY';
        this.update();
    }

    /** Camera distance from the target that gives `zoom` game units per pixel at the screen centre (no tilt). */
    getDistance(): number {
        return this.zoom * this.height / (2 * Math.tan(MathUtils.degToRad(FOV) / 2));
    }

    resize(width: number, height: number): void {
        this.height = height;
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.update();
    }

    setZoom(zoom: number): void { this.zoom = zoom; this.update(); }
    setTarget(target: Point): void { this.target = { x: target.x, y: target.y }; this.update(); }
    moveTarget(delta: Point): void { this.setTarget({ x: this.target.x + delta.x, y: this.target.y + delta.y }); }

    rotate(degrees: number): void {
        this.yaw = ((this.yaw + degrees) % 360 + 360) % 360;
        this.update();
    }

    tiltBy(degrees: number): void {
        this.tilt = MathUtils.clamp(this.tilt + degrees, this.tiltLimits[0], this.tiltLimits[1]);
        this.update();
    }

    /** Places and turns the camera: rotation Rz(yaw) * Rx(tilt), position target + Rz(yaw) (0, -d sin tilt, d cos tilt). */
    update(): void {
        const yaw = MathUtils.degToRad(this.yaw);
        const tilt = MathUtils.degToRad(this.tilt);
        const d = this.getDistance();
        const offset = new Vector3(0, -d * Math.sin(tilt), d * Math.cos(tilt)).applyAxisAngle(new Vector3(0, 0, 1), yaw);
        this.camera.position.set(this.target.x + offset.x, this.target.y + offset.y, offset.z);
        this.camera.rotation.set(tilt, 0, yaw);
        this.camera.updateMatrixWorld();
    }
}
