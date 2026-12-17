// 3D view: an HTML overlay laid flat on the board, a little above a ship (the movement UI; user request 2026-12-15).
// The overlay keeps its own layout in pixels round its origin (the ship): local x along the ship's heading, local y
// 90 degrees clockwise of it (the 2D view's rotate(heading) frame). Here that layout is put on a horizontal plane at
// height z over the ship, at a scale that keeps it its usual size at the ship (one local pixel = one screen pixel
// along the camera's horizontal), and projected through the camera - a CSS matrix3d with transform-origin 0 0, the
// element at left/top 0. The browser hit-tests transformed elements, so the buttons still take clicks where they show;
// an HTML overlay is always drawn over the scene, so the UI stays in front of the ship.
//
// The matrix needs no solving: a local point (u, v) is the board point c + u*a + v*b at height z, and the camera's
// clip coordinates of that are linear in (u, v, 1); the perspective divide is the homography's own.
import { Vector3, Vector4, type Camera } from 'three';
import type { Point } from '../types/geometry';

/** Projects a world point to viewport pixels (as coordinateConverter.fromGameToViewPort, at any height). */
export function projectToViewport(camera: Camera, width: number, height: number, x: number, y: number, z: number): Point {
    const ndc = new Vector3(x, y, z).project(camera);
    return { x: (ndc.x + 1) / 2 * width, y: (1 - ndc.y) / 2 * height };
}

/**
 * The CSS matrix3d (column-major, 16 numbers) laying an overlay flat at height `z` over the game point `centre`, turned
 * to `headingDeg` (the game heading: degrees clockwise, game y up), sized so one local pixel is one screen pixel along
 * the camera's horizontal at the centre. Null when the centre is not in front of the camera.
 */
export function flatOverlayMatrix(camera: Camera, width: number, height: number, centre: Point, z: number, headingDeg: number): number[] | null {
    camera.updateMatrixWorld();
    const viewProjection = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse);
    const clip = (x: number, y: number, zz: number, w: number) => new Vector4(x, y, zz, w).applyMatrix4(viewProjection);

    const origin = clip(centre.x, centre.y, z, 1);
    if (!(origin.w > 0)) return null;

    // game units per screen pixel at the centre, along the camera's horizontal (its x axis on the board: no roll)
    const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const length = Math.hypot(right.x, right.y) || 1;
    const step = 10;
    const p0 = projectToViewport(camera, width, height, centre.x, centre.y, z);
    const p1 = projectToViewport(camera, width, height, centre.x + right.x / length * step, centre.y + right.y / length * step, z);
    const pixels = Math.hypot(p1.x - p0.x, p1.y - p0.y);
    if (!(pixels > 0)) return null;
    const k = step / pixels;

    // local x: the heading on the board; local y: 90 degrees clockwise of it (game y is up)
    const h = headingDeg * Math.PI / 180;
    const a = { x: k * Math.cos(h), y: -k * Math.sin(h) };
    const b = { x: -k * Math.sin(h), y: -k * Math.cos(h) };
    const du = clip(a.x, a.y, 0, 0);
    const dv = clip(b.x, b.y, 0, 0);

    // clip (X, Y, W) -> pixels: x = (X/W + 1)/2 * width, y = (1 - Y/W)/2 * height
    const row = (c: Vector4) => [(c.x + c.w) * width / 2, (c.w - c.y) * height / 2, c.w];
    const [h11, h21, h31] = row(du), [h12, h22, h32] = row(dv), [h13, h23, h33] = row(origin);
    // the 3x3 homography [[h11 h12 h13] [h21 h22 h23] [h31 h32 h33]] as a 4x4, listed column by column; its z is left alone
    return [h11!, h21!, 0, h31!, h12!, h22!, 0, h32!, 0, 0, 1, 0, h13!, h23!, 0, h33!];
}

/** Applies a matrix3d (column-major) to a local point, as the browser would: its viewport pixel. */
export function applyOverlayMatrix(m: readonly number[], u: number, v: number): Point {
    const x = m[0]! * u + m[4]! * v + m[12]!;
    const y = m[1]! * u + m[5]! * v + m[13]!;
    const w = m[3]! * u + m[7]! * v + m[15]!;
    return { x: x / w, y: y / w };
}

export function matrix3dCss(m: readonly number[]): string {
    return 'matrix3d(' + m.map((n) => +n.toPrecision(10)).join(',') + ')';
}
