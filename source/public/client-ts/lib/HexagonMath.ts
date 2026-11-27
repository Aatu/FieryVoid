// Port of client/lib/HexagonMath.js (published as window.HexagonMath, a singleton).
import { legacyPrototype } from '../legacyCompat';

// The class expression is NAMED HexagonMath, like the legacy constructor function, so
// `HexagonMath.constructor.name` matches; the binding is HexagonMathClass.
export const HexagonMathClass = class HexagonMath {
    getHexHeight(hexSize?: number): number {
        if (!hexSize) {
            hexSize = window.Config.HEX_SIZE;
        }

        return hexSize + 2 * this.getHexA(hexSize);
    }

    getHexWidth(hexSize?: number): number {
        if (!hexSize) {
            hexSize = window.Config.HEX_SIZE;
        }

        return this.getHexB(hexSize) * 2;
    }

    getHexRowHeight(hexSize?: number): number {
        if (!hexSize) {
            hexSize = window.Config.HEX_SIZE;
        }

        return hexSize + this.getHexA(hexSize);
    }

    getTextureHeight(hexSize?: number): number {
        if (!hexSize) {
            hexSize = window.Config.HEX_SIZE;
        }

        return Math.floor(hexSize + this.getHexHeight(hexSize));
    }

    getTextureWidth(hexSize?: number): number {
        if (!hexSize) {
            hexSize = window.Config.HEX_SIZE;
        }

        return this.getHexWidth(hexSize) * 2;
    }

    getHexA(hexSize?: number): number {
        if (!hexSize) {
            hexSize = window.Config.HEX_SIZE;
        }

        return hexSize * Math.sin(30 / 180 * Math.PI);
    }

    getHexB(hexSize?: number): number {
        if (!hexSize) {
            hexSize = window.Config.HEX_SIZE;
        }

        return hexSize * Math.cos(30 / 180 * Math.PI);
    }

    getGridWidth(hexCountWidth: number): number {
        return this.getHexWidth() * (hexCountWidth + 0.5);
    }

    getGridHeight(hexCountHeight: number): number {
        const amount = Math.floor(hexCountHeight / 2);
        let height = amount * (this.getHexHeight() + window.Config.HEX_SIZE);

        if (hexCountHeight % 2 !== 0) {
            height += this.getHexHeight();
        }

        return height;
    }
};

legacyPrototype(HexagonMathClass, [
    'getHexHeight', 'getHexWidth', 'getHexRowHeight', 'getTextureHeight', 'getTextureWidth',
    'getHexA', 'getHexB', 'getGridWidth', 'getGridHeight'
]);

export const HexagonMath = new HexagonMathClass();
