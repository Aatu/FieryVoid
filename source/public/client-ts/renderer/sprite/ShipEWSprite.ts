// Port of client/renderer/sprite/ShipEWSprite.js (published as window.ShipEWSprite).
// The defensive EW (DEW) and close-combat EW (CCEW) rings around a ship.
//
// ⚠️ Own-property ORDER differs from the legacy instance: the legacy constructor set DEW and CCEW
// before calling webglSprite, which an ES class can't do before super(). Same keys and values;
// nothing iterates a sprite's keys.
import { abstractCanvas } from '../../lib/AbstractCanvas';
import { graphics } from '../../lib/graphics';
import { inheritLegacyConstructor, legacyPrototype } from '../../legacyCompat';
import type { SpriteSize } from '../../types/three';
import type { WebglSpriteClass } from './webglSprite';

export function createShipEWSprite(webglSprite: WebglSpriteClass) {

    const TEXTURE_SIZE = 256;

    class ShipEWSprite extends webglSprite {
        declare DEW: number;
        declare CCEW: number;

        constructor(size: SpriteSize, z?: number) {
            super(null, size, z);
            this.DEW = 0;
            this.CCEW = 0;
        }

        update(DEW: number, CCEW: number): void {

            if (this.DEW === DEW && this.CCEW === CCEW) {
                return;
            }

            this.DEW = DEW;
            this.CCEW = CCEW;

            const THREE = window.THREE;
            const canvas = abstractCanvas.create(TEXTURE_SIZE, TEXTURE_SIZE);
            const context = canvas.getContext("2d")!;
            drawDEW(context, DEW);
            drawCCEW(context, DEW, CCEW);

            const texture = new THREE.CanvasTexture(canvas);
            texture.colorSpace = THREE.SRGBColorSpace;
            texture.needsUpdate = true;
            this.uniforms.spriteTexture!.value = texture;
        }
    }

    inheritLegacyConstructor(ShipEWSprite);
    legacyPrototype(ShipEWSprite, ['update']);

    function drawDEW(context: CanvasRenderingContext2D, DEW: number): void {
        if (!DEW) {
            return;
        }

        let a = 0.4;

        if (DEW < 3) {
            a = 0.5;
        }

        context.strokeStyle = "rgba(20,80,128,0)";
        context.fillStyle = "rgba(20,80,128," + a + ")";

        const r1 = getDEWStart();
        const r2 = getDEWStart() + DEW * 2.5;

        graphics.drawFilledCircle(context, TEXTURE_SIZE / 2, TEXTURE_SIZE / 2, r1, r2);
    }

    function getDEWStart(): number {
        return Math.ceil(TEXTURE_SIZE * 0.31);
    }

    function getCCEWStart(DEW: number): number {

        return Math.ceil(TEXTURE_SIZE * 0.32) + DEW * 3;
    }

    function drawCCEW(context: CanvasRenderingContext2D, DEW: number, CCEW: number): void {
        if (!CCEW) {
            return;
        }

        let a = 0.50;

        if (CCEW < 3) {
            a = 0.60;
        }
        context.strokeStyle = "rgba(144,185,208,0)";
        context.fillStyle = "rgba(144,185,208," + a + ")";

        const r1 = getCCEWStart(DEW);
        const r2 = getCCEWStart(DEW) + CCEW * 3;

        graphics.drawFilledCircle(context, TEXTURE_SIZE / 2, TEXTURE_SIZE / 2, r1, r2);
    }

    return ShipEWSprite;
}
