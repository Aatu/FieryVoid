// Port of client/renderer/texture/HexagonTexture.js (published as window.HexagonTexture, a
// singleton built with window.graphics when the file loads). Draws hex-grid canvases and turns
// them into repeating THREE textures. The legacy file's commented-out renderNumberGrid is not
// ported (it stays in git history).
import { abstractCanvas } from '../../lib/AbstractCanvas';
import type { graphics as GraphicsModule } from '../../lib/graphics';
import { HexagonMath } from '../../lib/HexagonMath';
import { legacyPrototype } from '../../legacyCompat';
import type { ThreeObject } from '../../types/three';

type Graphics = typeof GraphicsModule;

export class HexagonTexture {
    declare graphics: Graphics;

    constructor(graphics: Graphics) {
        this.graphics = graphics;
    }

    getHexGridTexture(canvasSize: number, gridWidth: number, gridHeight: number, lineColor: string, fillColor: string, lineWidth: number): ThreeObject {
        return this.getTexture(this.renderHexGrid(canvasSize, lineColor, fillColor, lineWidth, true), gridWidth, gridHeight);
    }

    getHexTexture(canvasSize: number, lineColor: string, fillColor: string, lineWidth: number): ThreeObject {
        return this.getTexture(this.renderHexGrid(canvasSize, lineColor, fillColor, lineWidth), 1, 1);
    }

    renderHexGrid(canvasSize: number, lineColor: string, fillColor: string, lineWidth: number, repeat?: boolean): HTMLCanvasElement {
        const scale = { x: 1, y: 1 };
        const width = canvasSize;
        const hl = width / 4 / Math.cos(30 / 180 * Math.PI);
        const a = HexagonMath.getHexA(hl);
        const b = HexagonMath.getHexB(hl);
        const x = b;

        const height = HexagonMath.getTextureHeight(hl);

        const canvas = createCanvas(width, height, false);
        const context = canvas.getContext("2d", { antialias: true } as CanvasRenderingContext2DSettings)!;
        context.fillStyle = lineColor;
        context.strokeStyle = lineColor;
        context.fillStyle = fillColor;
        context.lineWidth = lineWidth;

        context.scale(scale.x, scale.y);

        if (repeat) {
            this.graphics.drawCenteredHexagon(context, x, 0, hl, true, true, true);
            this.graphics.drawCenteredHexagon(context, x * 3, 0, hl, true, true, true);
        }

        this.graphics.drawCenteredHexagon(context, x * 2, hl + a, hl, true, true, true);

        if (repeat) {
            this.graphics.drawCenteredHexagon(context, x, hl * 3, hl, true, true, true);
            this.graphics.drawCenteredHexagon(context, x * 3, hl * 3, hl, true, true, true);
        }

        const canvas2 = createCanvas(width, width, false);

        canvas2.getContext('2d', { antialias: true } as CanvasRenderingContext2DSettings)!.drawImage(canvas, 0, 0, width, height, 0, 0, width, width);

        return canvas2;
    }

    getTexture(canvas: HTMLCanvasElement, gridWidth?: number, gridHeight?: number): ThreeObject {
        const THREE = window.THREE;

        if (gridWidth == undefined) {
            gridWidth = 1;
        }

        if (gridHeight == undefined) {
            gridHeight = 1;
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.needsUpdate = true;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(getHorizontalRepeat(gridWidth), getVerticalRepeat(gridHeight));

        texture.offset.set(0, 0.16666);

        return texture;
    }
}

legacyPrototype(HexagonTexture, ['getHexGridTexture', 'getHexTexture', 'renderHexGrid', 'getTexture']);

function createCanvas(width: number, height: number, debug: boolean): HTMLCanvasElement {
    return abstractCanvas.create(width, height, debug);
}

function getHorizontalRepeat(hexagons: number): number {
    return 3 / 4 + (hexagons - 1) * 2 / 4;
}

function getVerticalRepeat(hexagons: number): number {
    return 4 / 6 + (hexagons - 1) * 3 / 6;
}

/** What loading the legacy file did: `new HexagonTexture(window.graphics)`. */
export function createHexagonTexture(graphics: Graphics): HexagonTexture {
    return new HexagonTexture(graphics);
}
