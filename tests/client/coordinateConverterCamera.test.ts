/**
 * 3D view step 1a: coordinateConverter converts through the scene camera once webglScene hands it
 * one. With the 2D orthographic camera, built and zoomed exactly as webglScene builds it, every
 * conversion must equal the old camera-less arithmetic (up to floating-point noise). The camera-less
 * path is the one the comparison tests check against legacy, so it is the reference here.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { OrthographicCamera, PerspectiveCamera } from 'three';
import { CoordinateConverter } from '../../source/public/client-ts/lib/coordinateConverter';

const EPS = 1e-6;

/** webglScene.init + zoomCamera + moveCameraTo, with a real three camera. */
function scene2D(width: number, height: number, zoom: number, cam: { x: number; y: number }) {
    const camera = new OrthographicCamera(zoom * width / -2, zoom * width / 2, zoom * height / 2, zoom * height / -2, -1000, 1000);
    camera.position.x = cam.x;
    camera.position.y = cam.y;

    const withCamera = new CoordinateConverter();
    withCamera.init(width, height);
    withCamera.setCamera(camera);
    withCamera.onZoom(zoom);
    withCamera.onCameraMoved(camera.position);

    const reference = new CoordinateConverter();
    reference.init(width, height);
    reference.onZoom(zoom);
    reference.onCameraMoved({ x: cam.x, y: cam.y });
    return { camera, withCamera, reference };
}

const SIZES: Array<[number, number]> = [[1280, 720], [1920, 1080], [801, 599], [375, 812]];
const ZOOMS = [0.1, 0.5, 1, 1.37, 3, 8];
const CAMERAS = [{ x: 0, y: 0 }, { x: 1234.5, y: -987.25 }, { x: -20000, y: 15000 }];
const POINTS = [{ x: 0, y: 0 }, { x: 13.7, y: -42.1 }, { x: -5000, y: 3000 }, { x: 99999, y: -77777 }];
const PIXELS = [{ x: 0, y: 0 }, { x: 640, y: 360 }, { x: 17, y: 703 }, { x: 1279.5, y: 0.5 }];

function close(actual: { x: number; y: number }, expected: { x: number; y: number }, scale = 1) {
    expect(Math.abs(actual.x - expected.x)).toBeLessThan(EPS * Math.max(1, Math.abs(expected.x), scale));
    expect(Math.abs(actual.y - expected.y)).toBeLessThan(EPS * Math.max(1, Math.abs(expected.y), scale));
}

beforeAll(() => {
    window.Config = { ...(window.Config ?? {}), HEX_SIZE: 50 };
});

describe('coordinateConverter through the 2D camera', () => {
    for (const [width, height] of SIZES) for (const zoom of ZOOMS) for (const cam of CAMERAS) {
        it(`${width}x${height} zoom ${zoom} camera ${cam.x},${cam.y}`, () => {
            const { withCamera, reference } = scene2D(width, height, zoom, cam);
            for (const p of POINTS) {
                close(withCamera.fromGameToViewPort(p), reference.fromGameToViewPort(p), Math.abs(cam.x) + Math.abs(cam.y));
                // and back to where it started
                close(withCamera.fromViewPortToGame(withCamera.fromGameToViewPort(p)), p, Math.abs(cam.x) + Math.abs(cam.y));
            }
            for (const px of PIXELS) {
                const game = withCamera.fromViewPortToGame(px);
                close(game, reference.fromViewPortToGame(px), Math.abs(cam.x) + Math.abs(cam.y));
                expect(withCamera.fromGameToHex(game)).toEqual(reference.fromGameToHex(reference.fromViewPortToGame(px)));
            }
            for (const hex of [{ q: 0, r: 0 }, { q: 7, r: -3 }, { q: -12, r: 5 }]) {
                close(withCamera.fromHexToViewport(hex), reference.fromHexToViewport(hex), Math.abs(cam.x) + Math.abs(cam.y));
            }
            expect(withCamera.getGameUnitsPerPixel()).toBeCloseTo(zoom, 9);
            // Exact: ShipIconContainer.getIconsInProximity compares the hex height with a threshold.
            expect(withCamera.getHexHeightViewport()).toBe(reference.getHexHeightViewport());
            expect(withCamera.getHexWidthViewport()).toBe(reference.getHexWidthViewport());
        });
    }

    it('follows the camera when it moves and zooms after setCamera, without onZoom/onCameraMoved', () => {
        const { camera, withCamera } = scene2D(1280, 720, 1, { x: 0, y: 0 });
        camera.position.x = 500;
        camera.position.y = -200;
        camera.left = 2 * 1280 / -2; camera.right = 2 * 1280 / 2; camera.top = 2 * 720 / 2; camera.bottom = 2 * 720 / -2;
        camera.updateProjectionMatrix();

        const reference = new CoordinateConverter();
        reference.init(1280, 720);
        reference.onZoom(2);
        reference.onCameraMoved({ x: 500, y: -200 });
        close(withCamera.fromGameToViewPort({ x: 100, y: 100 }), reference.fromGameToViewPort({ x: 100, y: 100 }));
        close(withCamera.fromViewPortToGame({ x: 10, y: 20 }), reference.fromViewPortToGame({ x: 10, y: 20 }));
        expect(withCamera.getGameUnitsPerPixel()).toBeCloseTo(2, 9);
    });

    it('setCamera(null) goes back to the old arithmetic', () => {
        const { withCamera, reference } = scene2D(1280, 720, 3, { x: 10, y: 20 });
        withCamera.setCamera(null);
        expect(withCamera.fromGameToViewPort({ x: 1, y: 2 })).toEqual(reference.fromGameToViewPort({ x: 1, y: 2 }));
        expect(withCamera.fromViewPortToGame({ x: 1, y: 2 })).toEqual(reference.fromViewPortToGame({ x: 1, y: 2 }));
        expect(withCamera.getHexHeightViewport()).toBe(reference.getHexHeightViewport());
    });
});

describe('coordinateConverter through a tilted perspective camera', () => {
    // Not used yet: shows the same converter works for the planned ~45° 3D view.
    function tilted() {
        const camera = new PerspectiveCamera(45, 1280 / 720, 1, 100000);
        camera.position.set(300, -1500, 1500); // behind (−y) and above the board, looking at (300, 0, 0)
        camera.up.set(0, 0, 1);
        camera.lookAt(300, 0, 0);
        camera.updateProjectionMatrix();
        const converter = new CoordinateConverter();
        converter.init(1280, 720);
        converter.setCamera(camera);
        return converter;
    }

    it('round-trips board points through the screen', () => {
        const converter = tilted();
        for (const p of [{ x: 300, y: 0 }, { x: 0, y: 0 }, { x: 800, y: 400 }, { x: -200, y: -300 }]) {
            close(converter.fromViewPortToGame(converter.fromGameToViewPort(p)), p, 1000);
        }
    });

    it('measures the scale at the screen centre', () => {
        const converter = tilted();
        const centre = converter.fromViewPortToGame({ x: 640, y: 360 });
        const below = converter.fromViewPortToGame({ x: 640, y: 361 });
        expect(converter.getGameUnitsPerPixel()).toBeCloseTo(Math.hypot(below.x - centre.x, below.y - centre.y), 9);
        expect(converter.getGameUnitsPerPixel()).toBeGreaterThan(0);
    });

    it('puts the look-at point in the centre, and farther points higher up and closer together', () => {
        const converter = tilted();
        close(converter.fromGameToViewPort({ x: 300, y: 0 }), { x: 640, y: 360 }, 1000);
        const near = converter.fromGameToViewPort({ x: 300, y: -500 });
        const far = converter.fromGameToViewPort({ x: 300, y: 500 });
        expect(far.y).toBeLessThan(360);
        expect(near.y).toBeGreaterThan(360);
        const span = (y: number) => converter.fromGameToViewPort({ x: 400, y }).x - converter.fromGameToViewPort({ x: 200, y }).x;
        expect(span(500)).toBeLessThan(span(-500));
    });
});
