// Port of client/renderer/sprite/HexNumberSprite.js (published as window.HexNumberSprite).
//
// Nothing constructs it today. Its text path calls createTextureWithText(), which is commented
// out in the legacy file, so passing `text` throws a ReferenceError there - and here, through
// legacyBareGlobal(). The commented-out version is kept in the legacy file, not copied here.
import { inheritLegacyConstructor, legacyBareGlobal, legacyPrototype } from '../../legacyCompat';
import type { Point } from '../../types/geometry';
import type { HexagonSpriteClass } from './HexagonSprite';

export function createHexNumberSprite(HexagonSprite: HexagonSpriteClass) {
    const opacity = 0.85;

    class HexNumberSprite extends HexagonSprite {
        constructor(position: Point, type?: unknown, text = "", textColour = "#ffffff", textSize = 30) {
            super(-100);

            if (text) {
                // If there is custom text (like Thoughtwave, Ion Field, etc.), create a custom texture
                this.uniforms.spriteTexture!.value = (legacyBareGlobal('createTextureWithText') as (...a: unknown[]) => unknown)(type, text, textColour, textSize, opacity);
            }

            this.setPosition(position);
        }
    }

    inheritLegacyConstructor(HexNumberSprite);
    legacyPrototype(HexNumberSprite, []);

    return HexNumberSprite;
}
