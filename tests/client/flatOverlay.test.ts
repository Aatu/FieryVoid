/**
 * 3d-renderer: the movement UI lies flat on the board, a little above the ship (renderer/flatOverlay.ts): the CSS
 * matrix3d must put every local pixel where the camera shows the board point it stands for.
 */
import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { applyOverlayMatrix, flatOverlayMatrix, matrix3dCss, projectToViewport } from '../../source/public/client-ts/renderer/flatOverlay';

const W = 1600, H = 900;

/** A camera ~45 degrees down, looking along `yaw` (degrees) across the board at (0, 0). */
function tilted(yaw: number, tilt = 45): PerspectiveCamera {
    const camera = new PerspectiveCamera(40, W / H, 1, 100000);
    const y = yaw * Math.PI / 180, t = tilt * Math.PI / 180, d = 3000;
    camera.up.set(0, 0, 1);
    camera.position.set(-Math.sin(y) * Math.cos(t) * d, -Math.cos(y) * Math.cos(t) * d, Math.sin(t) * d);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    return camera;
}

/** The board point (at height z) a local pixel (u, v) stands for, with k game units per pixel. */
function boardPoint(centre: { x: number; y: number }, headingDeg: number, k: number, u: number, v: number) {
    const h = headingDeg * Math.PI / 180;
    return { x: centre.x + k * (u * Math.cos(h) - v * Math.sin(h)), y: centre.y + k * (-u * Math.sin(h) - v * Math.cos(h)) };
}

describe('flatOverlayMatrix', () => {
    for (const [yaw, heading] of [[0, 0], [30, 120], [200, 300], [90, 45]] as const) {
        it(`puts each local pixel on its board point (camera yaw ${yaw}, heading ${heading})`, () => {
            const camera = tilted(yaw);
            const centre = { x: 120, y: -80 }, z = 40;
            const m = flatOverlayMatrix(camera, W, H, centre, z, heading)!;
            expect(m).not.toBeNull();
            // the origin is the centre's own pixel
            const at = projectToViewport(camera, W, H, centre.x, centre.y, z);
            const o = applyOverlayMatrix(m, 0, 0);
            expect(o.x).toBeCloseTo(at.x, 6);
            expect(o.y).toBeCloseTo(at.y, 6);
            // the scale the matrix used: recovered from one local pixel's board point, then checked everywhere
            const k = scaleOf(camera, centre, z, heading, m);
            for (const [u, v] of [[100, 0], [0, 100], [-80, 60], [143, -40]] as const) {
                const p = boardPoint(centre, heading, k, u, v);
                const want = projectToViewport(camera, W, H, p.x, p.y, z);
                const got = applyOverlayMatrix(m, u, v);
                expect(got.x).toBeCloseTo(want.x, 4);
                expect(got.y).toBeCloseTo(want.y, 4);
            }
        });
    }

    it('keeps its size at the ship: one local pixel is one screen pixel along the camera horizontal', () => {
        const camera = tilted(30);
        const m = flatOverlayMatrix(camera, W, H, { x: 0, y: 0 }, 20, 0)!;
        // the camera's horizontal on the board at yaw 30: local direction = that minus the heading
        const yaw = 30 * Math.PI / 180;
        // camera right on the board is (cos yaw, -sin yaw) in game axes here; heading 0 is +x, so local (cos, sin)
        const u = Math.cos(yaw), v = Math.sin(yaw);
        const a = applyOverlayMatrix(m, 0, 0), b = applyOverlayMatrix(m, u * 0.5, v * 0.5), c = applyOverlayMatrix(m, -u * 0.5, -v * 0.5);
        expect(Math.hypot(b.x - c.x, b.y - c.y)).toBeCloseTo(1, 3);
        expect(a).toBeTruthy();
    });

    it('looking straight down it is the 2D view: a rotation by the heading at scale 1', () => {
        const camera = new PerspectiveCamera(40, W / H, 1, 100000);
        camera.up.set(0, 1, 0);
        camera.position.set(0, 0, 3000);
        camera.lookAt(0, 0, 0);
        const m = flatOverlayMatrix(camera, W, H, { x: 0, y: 0 }, 0, 60)!;
        const o = applyOverlayMatrix(m, 0, 0);
        const p = applyOverlayMatrix(m, 100, 0);
        // heading 60 clockwise: on screen (y down) the local x axis points at 60 degrees
        expect(Math.atan2(p.y - o.y, p.x - o.x) * 180 / Math.PI).toBeCloseTo(60, 6);
        expect(Math.hypot(p.x - o.x, p.y - o.y)).toBeCloseTo(100, 6);
    });

    it('is null behind the camera, and writes a CSS matrix3d', () => {
        const camera = tilted(0);
        expect(flatOverlayMatrix(camera, W, H, { x: 0, y: -999999 }, 0, 0)).toBeNull();
        const css = matrix3dCss(flatOverlayMatrix(camera, W, H, { x: 0, y: 0 }, 0, 0)!);
        expect(css).toMatch(/^matrix3d\((-?[\d.e+-]+,){15}-?[\d.e+-]+\)$/);
    });
});

function scaleOf(camera: PerspectiveCamera, centre: { x: number; y: number }, z: number, heading: number, m: number[]): number {
    void heading; void m;
    // the scale as defined: game units per screen pixel along the camera's horizontal (its x axis) at the centre
    const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const length = Math.hypot(right.x, right.y);
    const o = projectToViewport(camera, W, H, centre.x, centre.y, z);
    const p = projectToViewport(camera, W, H, centre.x + right.x / length * 10, centre.y + right.y / length * 10, z);
    return 10 / Math.hypot(p.x - o.x, p.y - o.y);
}
