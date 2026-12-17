/**
 * 3D view's sky (renderer/terrain/SkyDome.ts): drawn by StarField in the 3D view instead of its flat
 * layers; the map picture wrapped under the board, stars from the direction.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PerspectiveCamera } from 'three';
import { PICTURE_BRIGHTNESS, PICTURE_EDGE_ANGLE, PICTURE_FADE, STAR_BRIGHTNESS, SkyDome, pictureAspect } from '../../source/public/client-ts/renderer/terrain/SkyDome';
import { StarField } from '../../source/public/client-ts/renderer/terrain/StarField';

describe('SkyDome', () => {
    it('the picture\'s half sides in halves of its shorter side', () => {
        expect(pictureAspect(1280, 720).toArray()).toEqual([1280 / 720, 1]);
        expect(pictureAspect(720, 1280).toArray()).toEqual([1, 1280 / 720]);
        expect(pictureAspect(0, 0).toArray()).toEqual([0, 0]);
    });

    it('dimmed as #background is, fading out above the horizon (the pinch straight up never shows)', () => {
        const sky = new SkyDome(4553);
        const u = sky.material.uniforms;
        expect(PICTURE_BRIGHTNESS).toBe(0.2);
        expect(u.brightness!.value).toBeCloseTo(Math.pow(0.2, 2.2), 12); // 20% as seen, in linear light
        expect(u.dimStars!.value).toBe(0.9);
        expect(u.starBrightness!.value).toBe(STAR_BRIGHTNESS);
        expect(PICTURE_FADE[0]).toBeGreaterThan(90);
        expect(PICTURE_FADE[1]).toBeLessThan(180);
        expect(u.pictureFade!.value.toArray().map((r: number) => Math.round(r * 180 / Math.PI))).toEqual([...PICTURE_FADE]);
        // the picture's shorter side ends well below the horizon: not enlarged too far
        expect(u.edgeAngle!.value).toBeCloseTo(PICTURE_EDGE_ANGLE * Math.PI / 180, 12);
        expect(PICTURE_EDGE_ANGLE).toBeLessThan(90);
        expect(u.hasPicture!.value).toBe(0);
        sky.setPicture(null);
        expect(u.hasPicture!.value).toBe(0);
    });

    it('turns with the camera but does not move with it, and knows a pixel\'s angle', () => {
        const sky = new SkyDome(1);
        const render = vi.fn();
        const camera = new PerspectiveCamera(45, 2, 1, 1000);
        camera.rotation.set(0.5, 0, 0.3);
        sky.render({ render } as never, camera, 600, 2);
        const a = sky.material.uniforms.inverseViewProjection!.value.clone();
        camera.position.set(5000, -300, 900);
        sky.render({ render } as never, camera, 600, 2);
        expect(sky.material.uniforms.inverseViewProjection!.value.equals(a)).toBe(true);
        camera.rotation.set(0.6, 0, 0.3);
        sky.render({ render } as never, camera, 600, 2);
        expect(sky.material.uniforms.inverseViewProjection!.value.equals(a)).toBe(false);
        expect(sky.material.uniforms.pixelAngle!.value).toBeCloseTo(2 * Math.tan(22.5 * Math.PI / 180) / 600, 12);
        expect(sky.material.uniforms.time!.value).toBe(2);
        expect(render).toHaveBeenCalledTimes(3);
    });
});

describe('StarField in the 3D view draws the sky', () => {
    afterEach(() => { document.getElementById('background')?.remove(); });

    it('the sky with the 3D camera and the map picture; the flat layers in 2D', () => {
        const bg = document.createElement('div');
        bg.id = 'background';
        bg.style.backgroundImage = 'url("./img/maps/a.jpg")';
        document.body.appendChild(bg);
        const camera = new PerspectiveCamera();
        const board = { camera: { position: { x: 0, y: 0 } }, zoom: 1, width: 800, height: 600, view3D: true, rig3D: { yaw: 0, tilt: 45, camera } };
        const f = new StarField(board as never);
        const render = vi.fn();
        f.renderer = { domElement: document.createElement('canvas'), getSize: (v: { set: (x: number, y: number) => unknown }) => v.set(800, 600), setSize: () => undefined, render } as never;
        f.scene = { flat: true } as never;
        const setPicture = vi.spyOn(SkyDome.prototype, 'setPicture').mockImplementation(() => undefined);
        const skyRender = vi.spyOn(SkyDome.prototype, 'render').mockImplementation(() => undefined);
        f.draw();
        expect(setPicture).toHaveBeenCalledWith('./img/maps/a.jpg');
        expect(skyRender.mock.calls[0]![1]).toBe(camera);
        expect(skyRender.mock.calls[0]![2]).toBe(600);
        expect(render).not.toHaveBeenCalled();
        board.view3D = false;
        f.draw();
        expect(render).toHaveBeenCalledWith(f.scene, f.camera);
        expect(skyRender).toHaveBeenCalledTimes(1);
        vi.restoreAllMocks();
    });
});
