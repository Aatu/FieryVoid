/** UI/iniGuiSpace.ts: the height the Order of Battle leaves to the log panel or the weapon bar in the bottom left corner. */
import { describe, expect, it } from 'vitest';
import { rowsAbove, rowsBelow, rowsInView, takenAtBottom } from '../../source/public/client-ts/UI/iniGuiSpace';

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

describe('rowsBelow', () => {
    const rows = [25, 75, 125, 175, 225]; // five rows of 50px: a 250px list
    it('counts the rows whose middle is below the part in view, less what the hint covers', () => {
        expect(rowsBelow(rows, 0, 130, 250, 0)).toBe(2);
        expect(rowsBelow(rows, 0, 130, 250, 24)).toBe(3);
        expect(rowsBelow(rows, 50, 130, 250, 24)).toBe(2);
    });
    it('is 0 at the end and when all fits, though the hint would cover the last row', () => {
        expect(rowsBelow(rows, 120, 130, 250, 60)).toBe(0);
        expect(rowsBelow(rows, 117, 130, 250, 60)).toBe(0);
        expect(rowsBelow(rows, 0, 250, 250, 60)).toBe(0);
    });
    it('is at least 1 while there is more to scroll', () => {
        expect(rowsBelow(rows, 110, 130, 250, 0)).toBe(1);
    });
});

describe('rowsAbove', () => {
    const rows = [25, 75, 125, 175, 225];
    it('counts the rows whose middle is above the part in view; none at the top', () => {
        expect(rowsAbove(rows, 0)).toBe(0);
        expect(rowsAbove(rows, 4)).toBe(0);
        expect(rowsAbove(rows, 10)).toBe(1);
        expect(rowsAbove(rows, 80)).toBe(2);
        expect(rowsAbove(rows, 120)).toBe(2);
    });
});

describe('rowsInView', () => {
    it('is every row when all fit without the footer', () => {
        expect(rowsInView(5, 52, 260, 26)).toBe(5);
        expect(rowsInView(5, 52, 900, 26)).toBe(5);
    });
    it('is only the whole rows that fit above the footer when they do not', () => {
        expect(rowsInView(6, 52, 260, 26)).toBe(4);
        expect(rowsInView(5, 52, 259, 26)).toBe(4);
        expect(rowsInView(14, 52, 390, 26)).toBe(7);
        expect(rowsInView(14, 52, 389, 26)).toBe(6);
    });
    it('is at least one row, and none for an empty list', () => {
        expect(rowsInView(5, 52, 40, 26)).toBe(1);
        expect(rowsInView(0, 52, 260, 26)).toBe(0);
    });
});
