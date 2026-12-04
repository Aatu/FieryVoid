/**
 * 3d-renderer, PROTOTYPE: the cavity shading baked per vertex at load (renderer/modelCurvature.ts).
 * Each vertex gets how far its edges rise above its tangent plane: < 0 on a ridge, > 0 in a groove,
 * 0 on a flat surface; vertices split at a hard edge are welded first and get one value.
 */
import { describe, expect, it } from 'vitest';
import { BoxGeometry, PlaneGeometry, SphereGeometry } from 'three';
import type { BufferGeometry } from 'three';
import { bakeCurvature } from '../../source/public/client-ts/renderer/modelCurvature';

const cavity = (geometry: BufferGeometry) => geometry.getAttribute('cavity').array as Float32Array;

/** A 3×2-vertex strip (facing +z) whose middle column is lifted (ridge) or sunk (groove) by `height`. */
function fold(height: number): BufferGeometry {
    const geometry = new PlaneGeometry(2, 2, 2, 1);
    const position = geometry.getAttribute('position');
    for (let v = 0; v < position.count; v++) if (Math.abs(position.getX(v)) < 1e-9) position.setZ(v, height);
    return geometry;
}
const middle = (geometry: BufferGeometry) => {
    const position = geometry.getAttribute('position');
    const values = cavity(geometry);
    return [...values].filter((_, v) => Math.abs(position.getX(v)) < 1e-9);
};

describe('bakeCurvature', () => {
    it('gives a flat surface 0', () => {
        const plane = new PlaneGeometry(4, 4, 4, 4);
        bakeCurvature(plane);
        for (const value of cavity(plane)) expect(value).toBeCloseTo(0);
    });

    it('gives a ridge < 0 and a groove > 0, more for a sharper fold', () => {
        const values = (height: number) => { const g = fold(height); bakeCurvature(g); return middle(g); };
        for (const value of values(0.5)) expect(value).toBeLessThan(-0.1);
        for (const value of values(-0.5)) expect(value).toBeGreaterThan(0.1);
        expect(values(1)[0]!).toBeLessThan(values(0.3)[0]!);
    });

    it('welds the split vertices of a hard edge: every corner of a box is one ridge value', () => {
        const box = new BoxGeometry(2, 2, 2); // 24 vertices, 3 at each corner
        const exact = box.getAttribute('position').clone();
        // a little float noise, as in an exported model: the split copies are not bit-identical
        for (let v = 0; v < 24; v++) box.getAttribute('position').setX(v, exact.getX(v) + v * 1e-8);
        bakeCurvature(box);
        box.setAttribute('position', exact);
        const values = cavity(box);
        expect(values.length).toBe(24);
        const position = box.getAttribute('position');
        const corners = new Map<string, number[]>();
        for (let v = 0; v < values.length; v++) {
            expect(values[v]).toBeLessThan(-0.5); // a right-angled corner: well below the tangent plane
            const key = [position.getX(v), position.getY(v), position.getZ(v)].join();
            corners.set(key, [...(corners.get(key) ?? []), values[v]!]);
        }
        expect(corners.size).toBe(8);
        for (const split of corners.values()) expect(split).toEqual([split[0], split[0], split[0]]);
    });

    it('bakes once (clones of a model share their geometry)', () => {
        const geometry = fold(0.5);
        bakeCurvature(geometry);
        const first = geometry.getAttribute('cavity');
        bakeCurvature(geometry);
        expect(geometry.getAttribute('cavity')).toBe(first);
    });

    it('bakes a Primus-sized mesh (17k vertices) quickly', () => {
        const sphere = new SphereGeometry(10, 160, 108); // ~17.6k vertices
        const start = performance.now();
        bakeCurvature(sphere);
        const ms = performance.now() - start;
        console.log(`bakeCurvature: ${sphere.getAttribute('position').count} vertices in ${ms.toFixed(1)} ms`);
        for (const value of cavity(sphere)) expect(value).toBeLessThanOrEqual(1e-6); // all convex
        expect(ms).toBeLessThan(500);
    });
});
