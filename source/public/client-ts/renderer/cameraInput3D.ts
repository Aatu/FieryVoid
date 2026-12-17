// How mouse, wheel and keys move the 3D camera (CameraRig3D), shared by the game (webglScene) and
// the ship editor (editor/shipEditor.ts), so a model looks and handles the same in both.
//
// - left-drag: pans, keeping the board point grabbed under the cursor;
// - right-drag: sideways turns (DRAG_TURN_PER_PIXEL), up/down tilts (DRAG_TILT_PER_PIXEL);
// - wheel: one step per wheel event, the zoom target moving by half the zoom
//   (wheelZoomTarget: ×1.5 out, ×0.5 in); the zoom then glides there a tenth of the way each frame (zoomGlide);
// - arrows (no modifiers): turn 15° / tilt 5° (ROTATE_KEYS).

export const ZOOM_MAX = 7;
export const ZOOM_MIN = 0.1;
/** Degrees the view turns / tilts per pixel of a right-drag. */
export const DRAG_TURN_PER_PIXEL = 0.4;
export const DRAG_TILT_PER_PIXEL = 0.3;
/** 3D view: degrees of tilt per pixel both fingers slide together (as a right-drag). */
export const TOUCH_TILT_PER_PIXEL = 0.3;
/** keyCode → [turn, tilt] degrees: left/right turn, up/down tilt. */
export const ROTATE_KEYS: Record<number, [number, number]> = { 37: [-15, 0], 39: [15, 0], 38: [0, -5], 40: [0, 5] };

/** Turns a rig by a right-drag of (dx, dy) screen pixels. */
export function dragTurn(rig: { rotate(degrees: number): void; tiltBy(degrees: number): void }, dx: number, dy: number): void {
    rig.rotate(-dx * DRAG_TURN_PER_PIXEL);
    rig.tiltBy(-dy * DRAG_TILT_PER_PIXEL);
}

/**
 * The zoom target after one wheel step (step > 0 zooms out, < 0 in; legacy changeZoom): the step is
 * halved and not below -0.5, the zoom moves by that share of itself, within ZOOM_MIN..ZOOM_MAX.
 */
export function wheelZoomTarget(zoom: number, step: number): number {
    let change = step * 0.5;
    if (change < -0.5) change = -0.5;
    let next = zoom + zoom * change;
    if (next < ZOOM_MIN) next = ZOOM_MIN;
    if (next > ZOOM_MAX) next = ZOOM_MAX;
    return next;
}

/** One frame of the zoom's glide toward its target: a tenth of the way, or the target itself once close. */
export function zoomGlide(zoom: number, target: number): { zoom: number; arrived: boolean } {
    const change = (target - zoom) * 0.1;
    if (Math.abs(change) < 0.0001) return { zoom: target, arrived: true };
    return { zoom: zoom + change, arrived: false };
}
