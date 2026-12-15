/**
 * 3d-renderer: the cinematic replay moves a shot's start to a moment when no terrain lies between the shooter and the
 * target (renderer/animationStrategy/animation/clearShot.ts): the line test against terrain circles, and the choice of
 * the moment.
 */
import { describe, expect, it } from 'vitest';
import { clearStartTime, lineBlocked, segmentHitsCircle } from '../../source/public/client-ts/renderer/animationStrategy/animation/clearShot';

const moon = { x: 50, y: 0, r: 10 };

describe('segmentHitsCircle', () => {
    it('hits a circle the line passes through, not one beside it or beyond its end', () => {
        expect(segmentHitsCircle({ x: 0, y: 0 }, { x: 100, y: 0 }, moon)).toBe(true);
        expect(segmentHitsCircle({ x: 0, y: 9.9 }, { x: 100, y: 9.9 }, moon)).toBe(true);
        expect(segmentHitsCircle({ x: 0, y: 10 }, { x: 100, y: 10 }, moon)).toBe(false); // grazing: clear
        expect(segmentHitsCircle({ x: 0, y: 0 }, { x: 35, y: 0 }, moon)).toBe(false); // stops short of it
        expect(segmentHitsCircle({ x: 50, y: 0 }, { x: 50, y: 0 }, moon)).toBe(true); // no length, in it
    });
});

describe('lineBlocked', () => {
    it('is blocked by terrain between the two, not by terrain round the shooter or the target', () => {
        expect(lineBlocked({ x: 0, y: 0 }, { x: 100, y: 0 }, [moon])).toBe(true);
        expect(lineBlocked({ x: 45, y: 0 }, { x: 100, y: 0 }, [moon])).toBe(false); // the shooter is at the moon
        expect(lineBlocked({ x: 0, y: 0 }, { x: 55, y: 3 }, [moon])).toBe(false); // the target is
        expect(lineBlocked({ x: 0, y: 0 }, { x: 100, y: 0 }, [])).toBe(false);
        expect(lineBlocked({ x: 0, y: 30 }, { x: 100, y: 30 }, [moon, { x: 50, y: 25, r: 6 }])).toBe(true); // any one
    });
});

describe('clearStartTime', () => {
    it('keeps its own moment when that is clear', () => {
        expect(clearStartTime(333, 1000, () => true)).toBe(333);
    });

    it('takes the clear moment nearest its own', () => {
        // blocked from 200 to 700 (moments every 1000/24 ms): 333 -> 166.7 (|-166|) beats 708.3 (|+375|)
        expect(clearStartTime(333, 1000, (t) => t < 200 || t > 700)).toBeCloseTo(1000 * 4 / 24);
        expect(clearStartTime(650, 1000, (t) => t < 200 || t > 700)).toBeCloseTo(1000 * 17 / 24);
    });

    it('takes the end of the movement when none is clear, else keeps its own moment', () => {
        expect(clearStartTime(333, 1000, () => false, 1333)).toBe(1333);
        expect(clearStartTime(333, 1000, () => false)).toBe(333);
        expect(clearStartTime(333, 1000, (t) => t === 0, 1333)).toBe(0); // a clear moment in the spread comes first
    });

    it('tries the whole spread, ends included', () => {
        const tried: number[] = [];
        clearStartTime(500, 1200, (t) => { tried.push(t); return false; }, undefined, 4);
        expect(tried[0]).toBe(500);
        expect([...tried.slice(1)].sort((a, b) => a - b)).toEqual([0, 300, 600, 900, 1200]);
    });
});
