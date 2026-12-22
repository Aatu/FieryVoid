/** UI/iniGuiSpace.ts: the height the Order of Battle leaves to the log panel or the weapon bar in the bottom left corner. */
import { describe, expect, it } from 'vitest';
import { takenAtBottom } from '../../source/public/client-ts/UI/iniGuiSpace';

const box = (left: number, top: number, width: number, height: number) => ({ left, top, width, height });

describe('takenAtBottom', () => {
    it('wide window: the log panel counts, the weapon bar right of it does not', () => {
        expect(takenAtBottom([box(0, 685.4, 800, 264.6), box(805, 600, 890, 350)], 950, 238)).toBe(265);
    });
    it('narrow window: the taller of the closed log strip and the wrapped weapon bar', () => {
        expect(takenAtBottom([box(0, 743, 1024, 25), box(0, 696, 974, 72)], 768, 238)).toBe(72);
        expect(takenAtBottom([box(0, 743, 1024, 25)], 768, 238)).toBe(25);
    });
    it('hidden boxes and none at all take nothing', () => {
        expect(takenAtBottom([box(0, 0, 0, 0)], 768, 238)).toBe(0);
        expect(takenAtBottom([], 768, 238)).toBe(0);
    });
});
