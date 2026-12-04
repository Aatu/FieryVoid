// 3D view, PROTOTYPE: the cavity shading baked into the model once, at load, instead of the
// screen-space pass of modelCavity.ts. Each vertex gets how sharply the surface bends there (a
// "cavity" attribute), the way Blender's Dirty Vertex Colors does it:
//
// - vertices at one position are welded first: a hard edge splits its vertices (one per face
//   normal), and the bend is exactly across that split;
// - each welded vertex gets the area-weighted normal of the faces round it;
// - its value is the average, over its edges, of how far the edge rises above its tangent plane:
//   dot(normal, direction to the neighbour). Neighbours below the plane (< 0): an outward corner, a
//   ridge. Above it (> 0): an inward corner, a groove. A flat surface gives 0.
//
// The shader (patchCavity, cavityMode 1) reads it as the curvature, with the sign turned so ridges
// are > 0 as in the screen-space pass.
import { BufferAttribute } from 'three';
import type { BufferGeometry } from 'three';

/** Positions closer than this (times the model's size) are welded into one vertex. */
const WELD = 1e-5;

/** Gives the geometry its "cavity" attribute (once; clones of a model share their geometry). */
export function bakeCurvature(geometry: BufferGeometry): void {
    if (geometry.hasAttribute('cavity')) return;
    const position = geometry.getAttribute('position');
    const count = position.count;
    const index = geometry.index;
    const corner = (i: number) => (index ? index.getX(i) : i);
    const corners = index ? index.count : count;

    // weld: each vertex's welded id
    geometry.computeBoundingBox();
    const box = geometry.boundingBox!;
    const cell = Math.max(box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z, 1e-9) * WELD;
    const ids = new Map<string, number>();
    const welded = new Int32Array(count);
    const px: number[] = [], py: number[] = [], pz: number[] = [];
    for (let v = 0; v < count; v++) {
        const x = position.getX(v), y = position.getY(v), z = position.getZ(v);
        const key = `${Math.round(x / cell)},${Math.round(y / cell)},${Math.round(z / cell)}`;
        let id = ids.get(key);
        if (id === undefined) {
            id = px.length;
            ids.set(key, id);
            px.push(x); py.push(y); pz.push(z);
        }
        welded[v] = id;
    }
    const n = px.length;

    // area-weighted normals of the welded vertices (the cross product's length is twice the area)
    const nx = new Float64Array(n), ny = new Float64Array(n), nz = new Float64Array(n);
    for (let t = 0; t + 2 < corners; t += 3) {
        const a = welded[corner(t)]!, b = welded[corner(t + 1)]!, c = welded[corner(t + 2)]!;
        const ux = px[b]! - px[a]!, uy = py[b]! - py[a]!, uz = pz[b]! - pz[a]!;
        const wx = px[c]! - px[a]!, wy = py[c]! - py[a]!, wz = pz[c]! - pz[a]!;
        const cx = uy * wz - uz * wy, cy = uz * wx - ux * wz, cz = ux * wy - uy * wx;
        for (const v of [a, b, c]) { nx[v] = nx[v]! + cx; ny[v] = ny[v]! + cy; nz[v] = nz[v]! + cz; }
    }
    for (let v = 0; v < n; v++) {
        const length = Math.hypot(nx[v]!, ny[v]!, nz[v]!) || 1;
        nx[v] = nx[v]! / length; ny[v] = ny[v]! / length; nz[v] = nz[v]! / length;
    }

    // each triangle edge, from both ends: how far it rises above the end's tangent plane
    const sum = new Float64Array(n), edges = new Float64Array(n);
    const rise = (from: number, to: number) => {
        const dx = px[to]! - px[from]!, dy = py[to]! - py[from]!, dz = pz[to]! - pz[from]!;
        const length = Math.hypot(dx, dy, dz);
        if (length === 0) return;
        sum[from] = sum[from]! + (nx[from]! * dx + ny[from]! * dy + nz[from]! * dz) / length;
        edges[from] = edges[from]! + 1;
    };
    for (let t = 0; t + 2 < corners; t += 3) {
        const a = welded[corner(t)]!, b = welded[corner(t + 1)]!, c = welded[corner(t + 2)]!;
        rise(a, b); rise(b, a); rise(b, c); rise(c, b); rise(c, a); rise(a, c);
    }

    const cavity = new Float32Array(count);
    for (let v = 0; v < count; v++) {
        const id = welded[v]!;
        cavity[v] = edges[id] ? sum[id]! / edges[id]! : 0;
    }
    geometry.setAttribute('cavity', new BufferAttribute(cavity, 1));
}
