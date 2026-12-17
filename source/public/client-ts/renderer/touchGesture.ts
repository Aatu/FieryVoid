// 3D view: the two-finger touch gesture. One gesture carries three camera moves at once:
//
// - pinch: the fingers move apart or together (zoom, as in the 2D view);
// - twist: the line between the fingers turns (the board turns with it, yaw);
// - tilt: both fingers slide up or down together (tilt; up tilts further, like right-drag up).
//
// Points are page pixels (y down). Pure maths, so it is tested without touch events.
import type { Point } from '../types/geometry';

export type FingerPair = readonly [Point, Point];

export interface TwoFingerMove {
    /** Change in the distance between the fingers, pixels (positive = apart). */
    pinch: number;
    /** How far the line between the fingers turned, degrees, -180..180. Clockwise on screen is positive. */
    twist: number;
    /** Vertical slide of both fingers together, pixels (negative = up). 0 unless both moved the same way. */
    slide: number;
}

export function fingerDistance(pair: FingerPair): number {
    return Math.hypot(pair[0].x - pair[1].x, pair[0].y - pair[1].y);
}

/** Angle of the line from the first finger to the second, degrees, clockwise on screen. */
export function fingerAngle(pair: FingerPair): number {
    return Math.atan2(pair[1].y - pair[0].y, pair[1].x - pair[0].x) * 180 / Math.PI;
}

export function twoFingerMove(previous: FingerPair, current: FingerPair): TwoFingerMove {
    const turn = fingerAngle(current) - fingerAngle(previous);
    const dy0 = current[0].y - previous[0].y;
    const dy1 = current[1].y - previous[1].y;
    // A pinch or a twist moves the fingers in opposite directions; only the part both share is a slide.
    const slide = Math.sign(dy0) === Math.sign(dy1) ? Math.sign(dy0) * Math.min(Math.abs(dy0), Math.abs(dy1)) : 0;
    return {
        pinch: fingerDistance(current) - fingerDistance(previous),
        twist: ((turn + 540) % 360) - 180,
        slide
    };
}
