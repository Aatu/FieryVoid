/**
 * 3D sky (renderer/terrain/removeStars.ts): the map pictures' painted stars are taken out before the
 * picture is enlarged on the sky dome; large shapes stay as they were.
 */
import { describe, expect, it } from 'vitest';
import { removeStars, starRadiusFor } from '../../source/public/client-ts/renderer/terrain/removeStars';

const W = 40, H = 30;
function picture(paint: (x: number, y: number) => [number, number, number]): Uint8ClampedArray {
    const px = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) px.set([...paint(x, y), 200], (y * W + x) * 4);
    return px;
}
const at = (px: Uint8ClampedArray, x: number, y: number) => [...px.slice((y * W + x) * 4, (y * W + x) * 4 + 4)];

describe('removeStars', () => {
    it('a star smaller than the square goes; the dark sky round it stays as it was, alpha too', () => {
        const sky: [number, number, number] = [10, 5, 20];
        const px = picture((x, y) => (Math.abs(x - 20) <= 1 && Math.abs(y - 15) <= 1 ? [255, 250, 240] : sky));
        const out = removeStars(px, W, H, 2);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) expect(at(out, x, y)).toEqual([...sky, 200]);
    });

    it('a shape larger than the square keeps its shape and brightness (a nebula, a planet)', () => {
        const inside = (x: number, y: number) => x >= 5 && x < 25 && y >= 5 && y < 20;
        const px = picture((x, y) => (inside(x, y) ? [120, 60, 90] : [0, 0, 0]));
        const out = removeStars(px, W, H, 2);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) expect(at(out, x, y)).toEqual(inside(x, y) ? [120, 60, 90, 200] : [0, 0, 0, 200]);
    });

    it('a star at the picture\'s edge and corner goes too; each channel on its own', () => {
        const px = picture((x, y) => ((x <= 1 && y <= 1) || (x === W - 1 && y === 10) ? [255, 255, 255] : [x % 7, 30, y % 5]));
        const out = removeStars(px, W, H, 2);
        expect(at(out, 0, 0)[1]).toBe(30);
        expect(at(out, W - 1, 10)[1]).toBe(30);
        expect(Math.max(...[0, 1].flatMap((x) => [at(out, x, 0)[0]!, at(out, x, 1)[0]!]))).toBeLessThan(7);
    });

    it('matches a plain min / max over the square (the fast run algorithm, every radius)', () => {
        let seed = 7;
        const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        const px = picture(() => [random() * 255, random() * 255, random() * 255]);
        for (const radius of [1, 2, 3, 5]) {
            const pick = (src: Uint8ClampedArray, x: number, y: number, c: number, max: boolean) => {
                let best = max ? 0 : 255;
                for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
                    const v = src[(Math.min(H - 1, Math.max(0, y + dy)) * W + Math.min(W - 1, Math.max(0, x + dx))) * 4 + c]!;
                    best = max ? Math.max(best, v) : Math.min(best, v);
                }
                return best;
            };
            const eroded = new Uint8ClampedArray(px), opened = new Uint8ClampedArray(px);
            for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) eroded[(y * W + x) * 4 + c] = pick(px, x, y, c, false);
            for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) opened[(y * W + x) * 4 + c] = pick(eroded, x, y, c, true);
            expect(removeStars(px, W, H, radius)).toEqual(opened);
        }
    });

    it('a bigger picture, bigger painted stars', () => {
        expect(starRadiusFor(1280, 720)).toBe(3);
        expect(starRadiusFor(1920, 1278)).toBe(5);
        expect(starRadiusFor(100, 100)).toBe(2);
    });
});
