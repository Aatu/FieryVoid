/**
 * 3D view, touch and on-screen controls (3d-renderer):
 * - renderer/touchGesture.ts: one two-finger gesture carries pinch (zoom), twist (yaw) and a joint
 *   vertical slide (tilt);
 * - webglScene.touchmove: in the 3D view the twist turns the board with the fingers and the slide tilts
 *   it; the 2D view keeps legacy's pinch only (renderercore.compare.test.ts);
 * - EwButtons: a 2D/3D button in the right-side row, shown only when the board has a 3D view, kept in
 *   step with the V key through View3DToggled.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { fingerAngle, twoFingerMove, type FingerPair } from '../../source/public/client-ts/renderer/touchGesture';
import { CameraRig3D, DEFAULT_TILT } from '../../source/public/client-ts/renderer/cameraRig3D';
import { webglScene } from '../../source/public/client-ts/renderer/webglScene';
import { CoordinateConverter } from '../../source/public/client-ts/lib/coordinateConverter';
import EwButtons from '../../source/public/client-ts/UI/reactJs/ewButtons/EwButtons';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const w = window as Any;
(globalThis as Any).IS_REACT_ACT_ENVIRONMENT = true;
w.Config = { ...(w.Config ?? {}), HEX_SIZE: 50 };

const pair = (ax: number, ay: number, bx: number, by: number): FingerPair => [{ x: ax, y: ay }, { x: bx, y: by }];

describe('twoFingerMove', () => {
    it('pinch: the change in finger distance, no twist, no slide', () => {
        expect(twoFingerMove(pair(100, 100, 200, 100), pair(80, 100, 220, 100))).toEqual({ pinch: 40, twist: 0, slide: 0 });
    });

    it('twist: clockwise on screen (y down) is positive, and wraps across ±180', () => {
        expect(fingerAngle(pair(0, 0, 0, 10))).toBe(90); // straight down the screen
        expect(twoFingerMove(pair(0, 0, 10, 0), pair(0, 0, 0, 10)).twist).toBeCloseTo(90, 9);
        expect(twoFingerMove(pair(0, 0, 10, 0), pair(0, 0, 0, -10)).twist).toBeCloseTo(-90, 9);
        // from 170° to -170° is a 20° clockwise turn, not -340°
        const a = (deg: number) => pair(0, 0, Math.cos(deg * Math.PI / 180) * 10, Math.sin(deg * Math.PI / 180) * 10);
        expect(twoFingerMove(a(170), a(-170)).twist).toBeCloseTo(20, 9);
        expect(twoFingerMove(a(-170), a(170)).twist).toBeCloseTo(-20, 9);
    });

    it('slide: only the vertical move both fingers share', () => {
        expect(twoFingerMove(pair(0, 100, 50, 100), pair(0, 70, 50, 80)).slide).toBe(-20);
        expect(twoFingerMove(pair(0, 100, 50, 100), pair(0, 130, 50, 110)).slide).toBe(10);
        expect(twoFingerMove(pair(0, 100, 50, 100), pair(0, 90, 50, 110)).slide).toBe(0); // opposite: a pinch or twist
        expect(twoFingerMove(pair(0, 100, 50, 100), pair(0, 100, 50, 60)).slide).toBe(0); // one finger still
    });
});

/** webglScene with only what touchstart / touchmove / touchend reach. */
function scene(view3D: boolean) {
    const s = Object.create(webglScene.prototype) as Any;
    Object.assign(s, {
        zoom: 1, zoomTarget: 1, lastPinchDistance: null, lastTouchMove: null, longPressTimer: null,
        requestRender: vi.fn(), zoomCamera: vi.fn(function (this: Any, z: number) { this.zoom = z; this.rig3D?.setZoom(z); }),
        drag: vi.fn(), mouseDown: vi.fn(), mouseUp: vi.fn(), camera: { position: { x: 0, y: 0, z: 0 } },
        phaseDirector: { relayEvent: vi.fn() }
    });
    if (view3D) { s.view3D = true; s.rig3D = new CameraRig3D(1280, 720); }
    return s;
}
const touches = (...points: [number, number][]) => ({
    originalEvent: { touches: points.map(([x, y]) => ({ pageX: x, pageY: y })) },
    stopPropagation: () => undefined, preventDefault: () => undefined
});

describe('webglScene two-finger touch', () => {
    it('3D: twisting the fingers clockwise turns the board clockwise with them', () => {
        const s = scene(true);
        s.touchstart(touches([500, 400], [700, 400]));
        s.touchmove(touches([500, 400], [700, 400])); // the first move only measures
        s.touchmove(touches([500, 400], [700 - 200 + 200 * Math.cos(Math.PI / 6), 400 + 200 * Math.sin(Math.PI / 6)]));
        expect(s.rig3D.yaw).toBeCloseTo(30, 6);
        expect(s.rig3D.tilt).toBe(DEFAULT_TILT);
        // "clockwise on screen": a board point east of the centre moves down the screen
        const c = new CoordinateConverter();
        c.init(1280, 720);
        c.setCamera(s.rig3D.camera);
        expect(c.fromGameToViewPort({ x: 100, y: 0 }).y).toBeGreaterThan(360);
        expect(s.phaseDirector.relayEvent).toHaveBeenCalledWith('ScrollEvent', s.camera.position);
    });

    it('3D: both fingers sliding up tilts further, down tilts back; pinch still zooms', () => {
        const s = scene(true);
        s.touchstart(touches([500, 400], [700, 400]));
        s.touchmove(touches([500, 400], [700, 400]));
        s.touchmove(touches([500, 380], [700, 380]));
        expect(s.rig3D.tilt).toBeCloseTo(DEFAULT_TILT + 20 * 0.3, 9);
        s.touchmove(touches([500, 420], [700, 420]));
        expect(s.rig3D.tilt).toBeCloseTo(DEFAULT_TILT - 20 * 0.3, 9);
        s.touchmove(touches([450, 420], [750, 420]));
        expect(s.zoom).toBeLessThan(1);
        expect(s.rig3D.zoom).toBe(s.zoom);
        s.touchend(touches());
        expect(s.lastFingers).toBeNull();
    });

    it('3D: a second gesture starts from its own fingers, not where the last one ended', () => {
        const s = scene(true);
        s.touchstart(touches([500, 400], [700, 400]));
        s.touchmove(touches([500, 400], [700, 400]));
        s.touchend(touches([500, 400])); // one finger lifted, the pinch distance stays (legacy)
        s.touchstart(touches([500, 400], [500, 600])); // put down again, at 90°
        s.touchmove(touches([500, 400], [500, 600]));
        expect(s.rig3D.yaw).toBe(0);
    });

    it('2D: twist and slide do nothing, no 3D state appears', () => {
        const s = scene(false);
        s.touchstart(touches([500, 400], [700, 400]));
        s.touchmove(touches([500, 400], [700, 400]));
        s.touchmove(touches([500, 300], [600, 200]));
        expect('lastFingers' in s).toBe(false);
        expect('rig3D' in s).toBe(false);
        expect(s.phaseDirector.relayEvent).not.toHaveBeenCalled();
    });
});

describe('EwButtons 2D/3D button', () => {
    let root: Any;
    let container: HTMLElement;
    afterEach(() => { act(() => root?.unmount()); container?.remove(); delete w.webglScene; });

    function mount(sceneObject: Any) {
        w.gamedata = { playAudio: true, replay: false, isPlayerInGame: () => true };
        w.webglScene = sceneObject;
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
        act(() => root.render(React.createElement(EwButtons)));
        return () => [...container.querySelectorAll('[title]')].find((b) => /view/.test(b.getAttribute('title') ?? '')) as HTMLElement | undefined;
    }

    it('is there only when the board has a 3D view', () => {
        expect(mount({ customEvent: () => undefined })()).toBeUndefined();
    });

    it('switches the view, and follows a switch made elsewhere (the V key)', () => {
        const s = { view3D: undefined as boolean | undefined, setView3D: vi.fn((on: boolean) => { s.view3D = on; window.dispatchEvent(new CustomEvent('View3DToggled', { detail: { on } })); }) };
        const button = mount(s);
        expect(button()?.getAttribute('title')).toBe('Switch to 3D view (V)');
        act(() => button()!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })));
        expect(s.setView3D).toHaveBeenLastCalledWith(true);
        expect(button()?.getAttribute('title')).toBe('Switch to 2D view (V)');
        act(() => { s.view3D = false; window.dispatchEvent(new CustomEvent('View3DToggled', { detail: { on: false } })); });
        expect(button()?.getAttribute('title')).toBe('Switch to 3D view (V)');
        act(() => button()!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })));
        expect(s.setView3D).toHaveBeenLastCalledWith(true);
    });
});
