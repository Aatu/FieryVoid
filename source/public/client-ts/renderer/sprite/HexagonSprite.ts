// Port of client/renderer/sprite/HexagonSprite.js (published as window.HexagonSprite).
// A blank hex-sized sprite; BallisticSprite and HexNumberSprite build on it.
import { inheritLegacyConstructor, legacyPrototype } from '../../legacyCompat';
import { HexagonMath } from '../../lib/HexagonMath';
import type { WebglSpriteClass } from './webglSprite';

export function createHexagonSprite(webglSprite: WebglSpriteClass) {

    class HexagonSprite extends webglSprite {
        constructor(z?: number, scale?: number) {

            if (!scale) {
                scale = 1;
            }

            if (!z) {
                z = 0;
            }

            super(null, {
                width: HexagonMath.getTextureWidth() * scale,
                height: HexagonMath.getTextureHeight() * scale
            }, z);
        }
    }

    inheritLegacyConstructor(HexagonSprite);
    legacyPrototype(HexagonSprite, []);

    return HexagonSprite;
}

export type HexagonSpriteClass = ReturnType<typeof createHexagonSprite>;
