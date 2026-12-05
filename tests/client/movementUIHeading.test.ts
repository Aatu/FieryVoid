/**
 * 3d-renderer: the movement UI turns with the 3D view (PhaseStrategy.positionMovementUI). The whole
 * UI is drawn with the ship pointing right and turned by CSS; screenHeading gives that turn from the
 * ship's heading as the screen shows it, so the accelerate arrow points where the ship does.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { OrthographicCamera } from 'three';
import { CoordinateConverter } from '../../source/public/client-ts/lib/coordinateConverter';
import { CameraRig3D } from '../../source/public/client-ts/renderer/cameraRig3D';
import { createPhaseStrategy, screenHeading } from '../../source/public/client-ts/renderer/phaseStrategy/PhaseStrategy';

const W = 1280;
const H = 720;
const HEADINGS = [0, 60, 120, 180, 240, 300];
const SHIP = { x: 120, y: -80 };

function converterFor(camera: CameraRig3D['camera'] | OrthographicCamera): CoordinateConverter {
    const converter = new CoordinateConverter();
    converter.init(W, H);
    converter.setCamera(camera);
    return converter;
}

function rig(yaw: number, tilt: number): CameraRig3D {
    const r = new CameraRig3D(W, H);
    r.target = { ...SHIP };
    r.yaw = yaw;
    r.tilt = tilt;
    r.update();
    return r;
}

const angleBetween = (a: number, b: number) => Math.abs(((a - b) % 360 + 540) % 360 - 180);

beforeAll(() => {
    window.Config = { ...(window.Config ?? {}), HEX_SIZE: 50 };
});

describe('screenHeading', () => {
    it('is the heading itself in the 2D view', () => {
        const camera = new OrthographicCamera(W / -2, W / 2, H / 2, H / -2, -1000, 1000);
        camera.position.set(40, 30, 0);
        const converter = converterFor(camera);
        for (const heading of HEADINGS) expect(angleBetween(screenHeading(converter, SHIP, heading), heading)).toBeLessThan(1e-6);
    });

    it('looking straight down, turns with the camera\'s yaw', () => {
        for (const yaw of [0, 30, 90, 200, 315]) {
            const converter = converterFor(rig(yaw, 0).camera);
            for (const heading of HEADINGS) {
                expect(angleBetween(screenHeading(converter, SHIP, heading), heading + yaw), `yaw ${yaw} heading ${heading}`).toBeLessThan(1e-3);
            }
        }
    });

    it('tilted, follows the foreshortened board: across the view stays across, toward the camera stays down', () => {
        const converter = converterFor(rig(0, 45).camera);
        expect(angleBetween(screenHeading(converter, SHIP, 0), 0)).toBeLessThan(1e-3);
        expect(angleBetween(screenHeading(converter, SHIP, 180), 180)).toBeLessThan(1e-3);
        // heading 60 (down-right in 2D): the board's depth is squeezed, so it lies flatter on screen
        const sixty = screenHeading(converter, SHIP, 60);
        expect(sixty).toBeGreaterThan(30);
        expect(sixty).toBeLessThan(59);
    });

    it('is 0..360', () => {
        const converter = converterFor(rig(200, 30).camera);
        for (const heading of HEADINGS) {
            const angle = screenHeading(converter, SHIP, heading);
            expect(angle).toBeGreaterThanOrEqual(0);
            expect(angle).toBeLessThan(360);
        }
    });
});

describe('positionMovementUI', () => {
    function place(view3D: unknown, converter: CoordinateConverter): number {
        const calls: number[] = [];
        const w = window as unknown as Record<string, unknown>;
        const before = { UI: w.UI, webglScene: w.webglScene };
        w.UI = { shipMovement: { reposition: (_pos: unknown, heading: number) => calls.push(heading) } };
        w.webglScene = { view3D };
        try {
            const strategy = { coordinateConverter: converter, movementUI: { icon: { getPosition: () => SHIP, getLastMovement: () => ({ heading: 1 }) } } };
            createPhaseStrategy().prototype.positionMovementUI.call(strategy as never);
        } finally {
            Object.assign(w, before);
        }
        return calls[0]!;
    }

    it('in 3D, turns the UI to the ship\'s heading on screen; in 2D, the heading as legacy', () => {
        const converter = converterFor(rig(90, 0).camera);
        // facing 1 is 60 degrees; the camera's 90 degree yaw turns it to 150 on screen
        expect(angleBetween(place(true, converter), 150)).toBeLessThan(1e-3);
        expect(place(false, converter)).toBe(60);
        expect(place(undefined, converter)).toBe(60);
    });
});
