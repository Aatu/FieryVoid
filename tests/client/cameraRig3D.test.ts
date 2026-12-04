/**
 * 3D view step 2a: the 3D camera rig (renderer/cameraRig3D.ts) seen through the coordinate converter,
 * with real three r187 cameras. Board points are z = 0.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { Mesh, MeshBasicMaterial, OrthographicCamera, PlaneGeometry, Scene } from 'three';
import { CoordinateConverter } from '../../source/public/client-ts/lib/coordinateConverter';
import { CameraRig3D, DEFAULT_TILT, TILT_MAX, TILT_MIN } from '../../source/public/client-ts/renderer/cameraRig3D';
import { assignDrawOrder } from '../../source/public/client-ts/renderer/drawOrder';

const W = 1280;
const H = 720;

function through(rig: CameraRig3D) {
    const converter = new CoordinateConverter();
    converter.init(W, H);
    converter.setCamera(rig.camera);
    return converter;
}

/** The 2D view at the same zoom and camera position. */
function view2D(zoom: number, target: { x: number; y: number }) {
    const camera = new OrthographicCamera(zoom * W / -2, zoom * W / 2, zoom * H / 2, zoom * H / -2, -1000, 1000);
    camera.position.set(target.x, target.y, 0);
    const converter = new CoordinateConverter();
    converter.init(W, H);
    converter.setCamera(camera);
    return converter;
}

const close = (a: { x: number; y: number }, b: { x: number; y: number }, eps = 1e-6) => {
    expect(Math.abs(a.x - b.x)).toBeLessThan(eps);
    expect(Math.abs(a.y - b.y)).toBeLessThan(eps);
};

beforeAll(() => {
    window.Config = { ...(window.Config ?? {}), HEX_SIZE: 50 };
});

describe('CameraRig3D', () => {
    it('starts tilted, north up', () => {
        const rig = new CameraRig3D(W, H);
        expect(rig.tilt).toBe(DEFAULT_TILT);
        expect(rig.yaw).toBe(0);
    });

    it('looking straight down shows the board exactly as the 2D view at the same zoom', () => {
        for (const zoom of [0.1, 1, 3.5, 7]) for (const target of [{ x: 0, y: 0 }, { x: -1234.5, y: 987 }]) {
            const rig = new CameraRig3D(W, H);
            rig.tilt = 0;
            rig.setTarget(target);
            rig.setZoom(zoom);
            const c3 = through(rig);
            const c2 = view2D(zoom, target);
            for (const p of [{ x: 0, y: 0 }, { x: target.x + 300, y: target.y - 200 }, { x: target.x - 900 * zoom, y: target.y + 500 * zoom }]) {
                close(c3.fromGameToViewPort(p), c2.fromGameToViewPort(p), 1e-6 * Math.max(1, zoom * 100));
            }
            for (const px of [{ x: 0, y: 0 }, { x: 640, y: 360 }, { x: 1279, y: 719 }]) {
                close(c3.fromViewPortToGame(px), c2.fromViewPortToGame(px), 1e-6 * Math.max(1, Math.abs(target.x)));
            }
            expect(c3.getGameUnitsPerPixel()).toBeCloseTo(zoom, 9);
        }
    });

    it('keeps the target in the screen centre at any yaw and tilt', () => {
        const rig = new CameraRig3D(W, H);
        rig.setTarget({ x: 400, y: -250 });
        for (const yaw of [0, 33, 90, 200]) for (const tilt of [0, 20, 45, TILT_MAX]) {
            rig.yaw = yaw;
            rig.tilt = tilt;
            rig.update();
            close(through(rig).fromGameToViewPort({ x: 400, y: -250 }), { x: W / 2, y: H / 2 }, 1e-6);
        }
    });

    it('tilted: the board north of the target is up the screen and farther away (smaller)', () => {
        const rig = new CameraRig3D(W, H);
        const c = through(rig);
        const north = c.fromGameToViewPort({ x: 0, y: 200 });
        const south = c.fromGameToViewPort({ x: 0, y: -200 });
        expect(north.y).toBeLessThan(H / 2);
        expect(south.y).toBeGreaterThan(H / 2);
        expect(H / 2 - north.y).toBeLessThan(south.y - H / 2);
    });

    it('yaw turns the view: at yaw 90 the board west of the target is up the screen', () => {
        const rig = new CameraRig3D(W, H);
        rig.tilt = 0;
        rig.rotate(90);
        const p = through(rig).fromGameToViewPort({ x: -100, y: 0 });
        expect(p.x).toBeCloseTo(W / 2, 6);
        expect(p.y).toBeLessThan(H / 2);
    });

    it('wraps yaw and clamps tilt', () => {
        const rig = new CameraRig3D(W, H);
        rig.rotate(-30);
        expect(rig.yaw).toBe(330);
        rig.rotate(400);
        expect(rig.yaw).toBe(10);
        rig.tiltBy(1000);
        expect(rig.tilt).toBe(TILT_MAX);
        rig.tiltBy(-1000);
        expect(rig.tilt).toBe(TILT_MIN);
    });

    it('zoom sets the camera distance (twice the zoom, twice as far)', () => {
        const rig = new CameraRig3D(W, H);
        const d1 = rig.camera.position.distanceTo({ x: 0, y: 0, z: 0 } as never);
        rig.setZoom(2);
        expect(rig.camera.position.distanceTo({ x: 0, y: 0, z: 0 } as never)).toBeCloseTo(2 * d1, 6);
    });

    it('grab-pan: moving the target by (grabbed - under cursor) puts the grabbed point back under the cursor', () => {
        const rig = new CameraRig3D(W, H);
        rig.rotate(37);
        const c = through(rig);
        const grabbed = c.fromViewPortToGame({ x: 300, y: 500 });
        const under = c.fromViewPortToGame({ x: 700, y: 250 }); // the cursor moved here
        rig.moveTarget({ x: grabbed.x - under.x, y: grabbed.y - under.y });
        close(c.fromViewPortToGame({ x: 700, y: 250 }), grabbed, 1e-6);
    });

    it('resize keeps the centre and the zoom', () => {
        const rig = new CameraRig3D(W, H);
        rig.tilt = 0;
        rig.setZoom(2);
        rig.resize(800, 600);
        const c = new CoordinateConverter();
        c.init(800, 600);
        c.setCamera(rig.camera);
        close(c.fromGameToViewPort({ x: 0, y: 0 }), { x: 400, y: 300 });
        expect(c.getGameUnitsPerPixel()).toBeCloseTo(2, 9);
    });
});

describe('the flattened board draws without depth testing, and gets its own setting back in 2D', () => {
    it('saves, turns off and restores each material\'s depthTest', () => {
        const scene = new Scene();
        const normal = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ transparent: true }));
        const noDepth = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ transparent: true, depthTest: false }));
        const multi = new Mesh(new PlaneGeometry(1, 1), [new MeshBasicMaterial(), new MeshBasicMaterial({ depthTest: false })]);
        scene.add(normal, noDepth, multi);
        scene.updateMatrixWorld();

        assignDrawOrder(scene, 1e-3, true);
        const all = [normal.material, noDepth.material, ...multi.material];
        expect(all.map((m) => m.depthTest)).toEqual([false, false, false, false]);
        assignDrawOrder(scene, 1e-3, true); // a second 3D frame keeps the saved 2D value
        assignDrawOrder(scene);
        expect(all.map((m) => m.depthTest)).toEqual([true, false, true, false]);
        expect(all.map((m) => m.userData.depthTest2D)).toEqual([undefined, undefined, undefined, undefined]);
    });
});
