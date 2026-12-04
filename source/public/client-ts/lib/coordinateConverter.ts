// Port of client/lib/coordinateConverter.js (published as window.coordinateConverter, a singleton
// whose state - hex size, viewport size, camera, zoom - the legacy renderer sets through init(),
// onResize(), onCameraMoved() and onZoom()).
//
// 3D view, step 1a: once webglScene hands it the camera (setCamera), game <-> viewport goes through
// that camera - project a point of the board plane (z = 0), or cast a ray from a screen pixel onto it -
// so the same converter works for the 2D orthographic camera and a tilted perspective one. With the
// 2D camera this is the old arithmetic (tests/client/coordinateConverterCamera.test.ts). Without a
// camera (before init, and in the comparison tests) the old arithmetic runs as before.
import { Vector3 } from 'three';
import type { Camera, OrthographicCamera } from 'three';
import { legacyPrototype } from '../legacyCompat';
import { mathlib } from '../mathlib';
import { Cube } from '../model/hexagon/Cube';
import { Offset } from '../model/hexagon/Offset';
import type { HexCoord, Point } from '../types/geometry';
import { HexagonMath } from './HexagonMath';

// The class expression is NAMED coordinateConverter, like the legacy constructor function, so
// `coordinateConverter.constructor.name` matches; the binding is CoordinateConverter.
export const CoordinateConverter = class coordinateConverter {
    declare hexlenght: number;
    declare width: number;
    declare height: number;
    declare cameraPosition: Point;
    declare zoom: number;
    /** The scene camera, from webglScene.init; null until then. */
    declare camera: Camera | null;

    constructor() {
        this.hexlenght = 0;
        this.width = 0;
        this.height = 0;

        this.cameraPosition = { x: 0, y: 0 };
        this.zoom = 1;
        this.camera = null;
    }

    setCamera(camera: Camera | null): void {
        this.camera = camera;
    }

    init(width: number, height: number): void {
        this.hexlenght = window.Config.HEX_SIZE;
        this.width = width;
        this.height = height;
    }

    onResize(width: number, height: number): void {
        this.width = width;
        this.height = height;
    }

    onCameraMoved(cameraPosition: Point): void {
        this.cameraPosition = cameraPosition;
    }

    onZoom(zoom: number): void {
        this.zoom = zoom;
    }

    fromHexToViewport(hex: HexCoord | Cube): Point {
        return this.fromGameToViewPort(this.fromHexToGame(hex));
    }

    /**
     * Game units per screen pixel at the centre of the view: the 2D zoom. With a perspective camera
     * it varies over the screen; the centre is what the hex-size helpers below use.
     */
    getGameUnitsPerPixel(): number {
        if (!this.camera) return this.zoom;
        const ortho = this.camera as OrthographicCamera;
        // The 2D camera: straight from the frustum, so hex sizes stay what they were to the last bit.
        if (ortho.isOrthographicCamera) return (ortho.right - ortho.left) / ortho.zoom / this.width;
        const centre = this.fromViewPortToGame({ x: this.width / 2, y: this.height / 2 });
        const below = this.fromViewPortToGame({ x: this.width / 2, y: this.height / 2 + 1 });
        return Math.hypot(below.x - centre.x, below.y - centre.y);
    }

    getHexHeightViewport(): number {
        return HexagonMath.getHexHeight() / this.getGameUnitsPerPixel();
    }

    //The other half of the pair above. A pointy-top hex is not square — height is
    //2*HEX_SIZE and width sqrt(3)*HEX_SIZE — so anything clearing a hex SIDEWAYS
    //(the hex stack picker anchors beside its hex) needs this, not the height.
    getHexWidthViewport(): number {
        return HexagonMath.getHexWidth() / this.getGameUnitsPerPixel();
    }

    getHexDistance(): number {
        const hex1 = new Offset(0, 0);
        const hex2 = hex1.getNeighbourAtDirection(0);

        return mathlib.distance(this.fromHexToGame(hex1), this.fromHexToGame(hex2));
    }

    fromGameToHex(gameCoordinates: Point): Offset {
        const q = (1 / 3 * Math.sqrt(3) * gameCoordinates.x - 1 / 3 * gameCoordinates.y) / this.hexlenght;
        const r = 2 / 3 * gameCoordinates.y / this.hexlenght;

        const x = q;
        const z = r;
        const y = -x - z;

        return new Cube(x, y, z).round().toOffset(); //.toFVHex();
    }

    fromHexToGame(offsetHex: HexCoord | Cube): Point {
        let hex: HexCoord;
        if (offsetHex instanceof Cube) {
            hex = offsetHex.toOffset();
        } else if (!(offsetHex instanceof Offset) && typeof offsetHex == 'object') {
            hex = new Offset(offsetHex.q, offsetHex.r);
        } else {
            hex = offsetHex;
        }

        const x = this.hexlenght * Math.sqrt(3) * (hex.q - 0.5 * (hex.r & 1));
        const y = this.hexlenght * 3 / 2 * hex.r;

        return { x: x, y: y };
    }

    fromViewPortToGame(pos: Point): Point {
        const camera = this.camera;
        if (camera) {
            camera.updateMatrixWorld(); // the camera may have moved since the last render
            const ndcX = pos.x / this.width * 2 - 1;
            const ndcY = 1 - pos.y / this.height * 2;
            const near = new Vector3(ndcX, ndcY, -1).unproject(camera);
            const far = new Vector3(ndcX, ndcY, 1).unproject(camera);
            const dz = far.z - near.z;
            // A ray along the board plane never meets it; keep the near point (cannot happen with the 2D camera).
            const t = dz === 0 ? 0 : -near.z / dz;
            return { x: near.x + (far.x - near.x) * t, y: near.y + (far.y - near.y) * t };
        }

        const cameraPos = this.cameraPosition;
        const zoom = this.zoom;
        const windowDimensions = { width: this.width, height: this.height };

        const positionFromCenterOfScreen = { x: pos.x - windowDimensions.width / 2, y: windowDimensions.height / 2 - pos.y };
        const withZoom = { x: positionFromCenterOfScreen.x * zoom, y: positionFromCenterOfScreen.y * zoom };

        const positionFromCamera = { x: withZoom.x + cameraPos.x, y: withZoom.y + cameraPos.y };
        return positionFromCamera;
    }

    fromGameToViewPort(pos: Point): Point {
        const camera = this.camera;
        if (camera) {
            camera.updateMatrixWorld(); // the camera may have moved since the last render
            const ndc = new Vector3(pos.x, pos.y, 0).project(camera);
            return { x: (ndc.x + 1) / 2 * this.width, y: (1 - ndc.y) / 2 * this.height };
        }

        const cameraPos = this.cameraPosition;
        const zoom = this.zoom;
        const windowDimensions = { width: this.width, height: this.height };

        const positionFromCamera = { x: pos.x - cameraPos.x, y: pos.y - cameraPos.y };
        const withZoom = { x: positionFromCamera.x / zoom, y: positionFromCamera.y / zoom };
        const positionFromCenterOfScreen = { x: withZoom.x + windowDimensions.width / 2, y: windowDimensions.height / 2 - withZoom.y };

        return positionFromCenterOfScreen;
    }
};
export type CoordinateConverter = InstanceType<typeof CoordinateConverter>;

legacyPrototype(CoordinateConverter, [
    'init', 'setCamera', 'onResize', 'onCameraMoved', 'onZoom', 'fromHexToViewport', 'getGameUnitsPerPixel', 'getHexHeightViewport',
    'getHexWidthViewport', 'getHexDistance', 'fromGameToHex', 'fromHexToGame', 'fromViewPortToGame',
    'fromGameToViewPort'
]);

export const coordinateConverter = new CoordinateConverter();
