// The cinematic replay (simultaneous fire during the movement): a shot's start time with no terrain between the shooter
// and its target. The fire happens while everything moves, so a shot started at a random moment may pass through a moon
// or an asteroid that lies between them at that moment. Each terrain unit is drawn as circles over its hexes (a moon:
// one circle over its Huge radius; a multi-hex asteroid: one per hex); the shot takes, of the moments within its
// spread, the one nearest its own random moment with a clear line - or, when none is clear, the end of the movement:
// the fire was declared from the end positions, so its line of sight is clear then (else its own moment, when the end
// is not known). Board plane only (game units): heights are not considered.
import type { Point } from '../../../types/geometry';

export interface BlockingCircle { x: number; y: number; r: number }

/** How many moments across a shot's spread are tried when its own moment is blocked. */
export const CLEAR_SHOT_CANDIDATES = 24;

/** Does the segment a-b pass through the circle (closer to its centre than its radius)? */
export function segmentHitsCircle(a: Point, b: Point, c: BlockingCircle): boolean {
    const dx = b.x - a.x, dy = b.y - a.y;
    const length2 = dx * dx + dy * dy;
    const t = length2 > 0 ? Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.y - a.y) * dy) / length2)) : 0;
    const px = a.x + t * dx - c.x, py = a.y + t * dy - c.y;
    return px * px + py * py < c.r * c.r;
}

function inside(p: Point, c: BlockingCircle): boolean {
    const dx = p.x - c.x, dy = p.y - c.y;
    return dx * dx + dy * dy < c.r * c.r;
}

/** Is the line from a to b blocked? A circle the shooter or the target is in does not count (a ship at the terrain,
 *  or shooting at it, sees past it - as isLoSBlocked leaves out the shooter's and the target's hexes). */
export function lineBlocked(a: Point, b: Point, circles: readonly BlockingCircle[]): boolean {
    return circles.some((c) => !inside(a, c) && !inside(b, c) && segmentHitsCircle(a, b, c));
}

/** The start time (ms into the spread) to use: `first` when its line is clear, else of CLEAR_SHOT_CANDIDATES + 1 moments
 *  evenly over [0, spread] the clear one nearest `first`, else `atEnd` (the movement's end: always clear in the game; not
 *  checked here, the circles being rounder than the hexes), else `first` (as it was). At most candidates + 2 checks. */
export function clearStartTime(first: number, spread: number, isClear: (time: number) => boolean, atEnd?: number, candidates = CLEAR_SHOT_CANDIDATES): number {
    if (isClear(first)) return first;
    const times = Array.from({ length: candidates + 1 }, (_, i) => (spread * i) / candidates)
        .sort((p, q) => Math.abs(p - first) - Math.abs(q - first));
    return times.find(isClear) ?? atEnd ?? first;
}
