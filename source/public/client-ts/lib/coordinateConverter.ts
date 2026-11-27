// Port of client/lib/coordinateConverter.js (published as window.coordinateConverter, a singleton
// whose state - hex size, viewport size, camera, zoom - the legacy renderer sets through init(),
// onResize(), onCameraMoved() and onZoom()).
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

    constructor() {
        this.hexlenght = 0;
        this.width = 0;
        this.height = 0;

        this.cameraPosition = { x: 0, y: 0 };
        this.zoom = 1;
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

    getHexHeightViewport(): number {
        return HexagonMath.getHexHeight() / this.zoom;
    }

    //The other half of the pair above. A pointy-top hex is not square — height is
    //2*HEX_SIZE and width sqrt(3)*HEX_SIZE — so anything clearing a hex SIDEWAYS
    //(the hex stack picker anchors beside its hex) needs this, not the height.
    getHexWidthViewport(): number {
        return HexagonMath.getHexWidth() / this.zoom;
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
        const cameraPos = this.cameraPosition;
        const zoom = this.zoom;
        const windowDimensions = { width: this.width, height: this.height };

        const positionFromCenterOfScreen = { x: pos.x - windowDimensions.width / 2, y: windowDimensions.height / 2 - pos.y };
        const withZoom = { x: positionFromCenterOfScreen.x * zoom, y: positionFromCenterOfScreen.y * zoom };

        const positionFromCamera = { x: withZoom.x + cameraPos.x, y: withZoom.y + cameraPos.y };
        return positionFromCamera;
    }

    fromGameToViewPort(pos: Point): Point {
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
    'init', 'onResize', 'onCameraMoved', 'onZoom', 'fromHexToViewport', 'getHexHeightViewport',
    'getHexWidthViewport', 'getHexDistance', 'fromGameToHex', 'fromHexToGame', 'fromViewPortToGame',
    'fromGameToViewPort'
]);

export const coordinateConverter = new CoordinateConverter();
