// Port of client/renderer/sprite/BallisticSprite.js (published as window.BallisticSprite).
// A coloured hex marker (targeted hexes, ballistics), optionally with text or an icon.
// HexagonTexture is still legacy and read from window at call time.
import { inheritLegacyConstructor, legacyPrototype } from '../../legacyCompat';
import type { Point } from '../../types/geometry';
import type { ThreeObject } from '../../types/three';
import type { HexagonSpriteClass } from './HexagonSprite';

export function createBallisticSprite(HexagonSprite: HexagonSpriteClass) {
    const TEXTURE_SIZE = 512;
    let TEXTURE_HEX_ORANGE: ThreeObject = null;
    let TEXTURE_HEX_RED: ThreeObject = null;
    let TEXTURE_SHIP: ThreeObject = null;
    let TEXTURE_HEX_BLUE: ThreeObject = null;
    let TEXTURE_HEX_GREEN: ThreeObject = null;
    let TEXTURE_HEX_YELLOW: ThreeObject = null;
    let TEXTURE_HEX_PURPLE: ThreeObject = null;
    let TEXTURE_HEX_WHITE: ThreeObject = null;
    let TEXTURE_HEX_CLEAR: ThreeObject = null;

    /* Lettered and imaged hexes are cached the same way the plain coloured ones are.
       They used to be built per SPRITE, and a sprite is rebuilt every time BallisticIconContainer
       consumes gamedata - which is every poll, every hex targeted and every ship targeted. Each
       build was a fresh 512x512 canvas plus a CanvasTexture, and nothing ever freed them:
       Material.dispose() deliberately does not touch textures, so they accumulated for the life of
       the tab. The key covers everything that affects the pixels, so sharing is invisible, and the
       set of texts is small and fixed (the firing-mode names plus "Reinforcement"). */
    const TEXTURE_CACHE: Record<string, ThreeObject> = {};

    function getCachedTexture(key: string, build: () => ThreeObject): ThreeObject {
        return TEXTURE_CACHE[key] || (TEXTURE_CACHE[key] = build());
    }

    class BallisticSprite extends HexagonSprite {
        constructor(position: Point, type: unknown, text = "", textColour = "#ffffff", imageSrc: string | null = null) {
            super(-100);

            if (!TEXTURE_HEX_ORANGE) {
                createTextures();
            }

            // If an image source is provided, create a texture with the image
            if (imageSrc) {
                this.uniforms.spriteTexture!.value = getCachedTexture(
                    'image|' + type + '|' + text + '|' + textColour + '|' + imageSrc,
                    function () { return createTextureWithImage(type, text, textColour, imageSrc); }
                );
            } else if (text) {
                this.uniforms.spriteTexture!.value = getCachedTexture(
                    'text|' + type + '|' + text + '|' + textColour,
                    function () { return createTextureWithText(type, text, textColour || "#ffffff"); }
                );
            } else if (type instanceof window.THREE.Texture) {
                this.uniforms.spriteTexture!.value = type;
            } else {
                this.uniforms.spriteTexture!.value = chooseTexture(type);
            }

            this.setPosition(position);
        }
    }

    inheritLegacyConstructor(BallisticSprite);
    legacyPrototype(BallisticSprite, []);

    function chooseTexture(type: unknown): ThreeObject {
        if (type == "hexOrange") {
            return TEXTURE_HEX_ORANGE;
        } else if (type == "hexRed") {
            return TEXTURE_HEX_RED;
        } else if (type == "hexBlue") {
            return TEXTURE_HEX_BLUE;
        } else if (type == "hexGreen") {
            return TEXTURE_HEX_GREEN;
        } else if (type == "hexYellow") {
            return TEXTURE_HEX_YELLOW;
        } else if (type == "hexPurple") {
            return TEXTURE_HEX_PURPLE;
        } else if (type == "hexWhite") {
            return TEXTURE_HEX_WHITE;
        } else if (type == "hexClear") {  // ✅ New hexClear case
            return TEXTURE_HEX_CLEAR;
        } else {
            return TEXTURE_SHIP;
        }
    }

    function createTextures(): void {
        TEXTURE_HEX_ORANGE = createTexture('hexOrange');
        TEXTURE_HEX_RED = createTexture('hexRed');
        TEXTURE_SHIP = createTexture('ship');
        TEXTURE_HEX_BLUE = createTexture('hexBlue');
        TEXTURE_HEX_GREEN = createTexture('hexGreen');
        TEXTURE_HEX_YELLOW = createTexture('hexYellow');
        TEXTURE_HEX_PURPLE = createTexture('hexPurple');
        TEXTURE_HEX_WHITE = createTexture('hexWhite');
        TEXTURE_HEX_CLEAR = createTexture('hexClear'); // ✅ New hexClear texture
    }

    function createTexture(type: string): ThreeObject {
        const THREE = window.THREE;
        const canvas = window.HexagonTexture.renderHexGrid(TEXTURE_SIZE, getStrokeColorByType(type), getFillColorByType(type), 10);
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        return tex;
    }

    function createTextureWithImage(type: unknown, text: string, textColour: string, imageSrc: string): ThreeObject {
        const THREE = window.THREE;
        // Create the initial hex grid texture with the colored background
        const canvas = window.HexagonTexture.renderHexGrid(TEXTURE_SIZE, getStrokeColorByType(type), getFillColorByType(type), 10);
        const ctx = canvas.getContext('2d')!;

        // Create a temporary texture to return immediately
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;

        // Load the image asynchronously
        const image = new Image();
        image.src = imageSrc;

        image.onload = function () {
            // Redraw the hex grid background (without clearing the canvas)
            // ⚠️ LEGACY BUG, kept as-is: renderHexGrid's 5th parameter is `repeat` (a flag), not a
            // context to draw into. The ctx only counts as truthy, so this draws a repeated grid into a
            // NEW canvas that is thrown away, and nothing is redrawn here. Found by the type checker.
            window.HexagonTexture.renderHexGrid(TEXTURE_SIZE, getStrokeColorByType(type), getFillColorByType(type), 10, ctx as unknown as boolean);

            // Scale and position the image in the center of the hex
            const imageSize = TEXTURE_SIZE * 0.28; // Scale image to 28% of the hex size
            const xPos = (TEXTURE_SIZE - imageSize) / 2;
            const yPos = (TEXTURE_SIZE - imageSize) / 2;

            ctx.drawImage(image, xPos, yPos, imageSize, imageSize);

            // Optionally draw text after the image
            if (text) {
                const fontSize = 25;
                const initTextColour = textColour;
                const lightenedColour = lightenColor(initTextColour, 40); // Lighten by 40%
                ctx.font = `bold ${fontSize}px Arial`;
                ctx.fillStyle = lightenedColour || "#ffffff";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(text, TEXTURE_SIZE / 2, TEXTURE_SIZE / 1.55);
            }

            // Update the texture with the new canvas content
            tex.needsUpdate = true;
        };

        // Return the placeholder texture, which will update once the image is loaded
        return tex;
    }

    function createTextureWithText(type: unknown, text: string, textColour: string): ThreeObject {
        const THREE = window.THREE;
        const canvas = window.HexagonTexture.renderHexGrid(TEXTURE_SIZE, getStrokeColorByType(type), getFillColorByType(type), 10);
        const ctx = canvas.getContext('2d')!;

        let fontSize = 40;
        const initTextColour = textColour;
        const lightenedColour = lightenColor(initTextColour, 35);
        ctx.fillStyle = lightenedColour;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";


        const maxWidth = TEXTURE_SIZE * 0.45;

        let lines: string[];
        do {
            ctx.font = `bold ${fontSize}px Arial`;
            lines = wrapText(ctx, text, maxWidth);
            fontSize -= 5;
        } while (lines.some(line => ctx.measureText(line).width > maxWidth) && fontSize > 10);

        ctx.font = `bold ${fontSize}px Arial`; // Ensure correct font used after loop

        const lineHeight = fontSize * 1.2;
        const totalHeight = lines.length * lineHeight;
        const startY = (TEXTURE_SIZE / 2) - (totalHeight / 2) + (lineHeight / 2);

        lines.forEach((line, index) => {
            const y = startY + index * lineHeight;
            ctx.fillText(line, TEXTURE_SIZE / 2, y);
        });

        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        return tex;
    }

    function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
        const words = text.split(" ");
        const lines: string[] = [];
        let currentLine = words[0]!;

        for (let i = 1; i < words.length; i++) {
            const word = words[i]!;
            const width = ctx.measureText(currentLine + " " + word).width;
            if (width < maxWidth) {
                currentLine += " " + word;
            } else {
                lines.push(currentLine);
                currentLine = word;
            }
        }
        lines.push(currentLine);
        return lines;
    }

    function lightenColor(hex: string, percent: number): string { //Need to lighten text so it stands out from hex clouring a little!
        // Convert hex to RGB
        const num = parseInt(hex.slice(1), 16);
        let r = (num >> 16) + Math.round(255 * percent / 100),
            g = ((num >> 8) & 0x00FF) + Math.round(255 * percent / 100),
            b = (num & 0x0000FF) + Math.round(255 * percent / 100);

        // Ensure values stay within bounds
        r = r > 255 ? 255 : r;
        g = g > 255 ? 255 : g;
        b = b > 255 ? 255 : b;

        // Convert back to hex
        return `#${(r << 16 | g << 8 | b).toString(16).padStart(6, 0 as unknown as string)}`;
    }


    function getStrokeColorByType(type: unknown): string {
        if (type == "hexOrange") {
            return "rgba(250,110,5,0.40)";
        } else if (type == "hexRed") {
            return "rgba(230,20,10,0.40)";
        } else if (type == "hexBlue") {
            return "rgba(0,184,230,0.40)";
        } else if (type == "hexGreen") {
            return "rgba(0, 204, 0,0.40)";
        } else if (type == "hexYellow") {
            return "rgba(255, 255, 0,0.40)";
        } else if (type == "hexPurple") {
            return "rgba(127, 0, 255,0.40)";
        } else if (type == "hexWhite") {
            return "rgba(255, 255, 255,0.40)";
        } else if (type == "hexClear") { // ✅ No stroke color
            return "rgba(0,0,0,0)";
        } else {
            return "rgba(144,185,208,0.80)";
        }
    }

    function getFillColorByType(type: unknown): string {
        if (type == "hexOrange") {
            return "rgba(250,110,5,0.10)";
        } else if (type == "hexRed") {
            return "rgba(230,20,10,0.10)";
        } else if (type == "hexBlue") {
            return "rgba(0,184,230,0.10)";
        } else if (type == "hexGreen") {
            return "rgba(0, 204, 0,0.10)";
        } else if (type == "hexYellow") {
            return "rgba(255, 255, 0,0.10)";
        } else if (type == "hexPurple") {
            return "rgba(127, 0, 255,0.10)";
        } else if (type == "hexWhite") {
            return "rgba(255, 255, 255,0.10)";
        } else if (type == "hexClear") { // ✅ No fill color
            return "rgba(0,0,0,0)";
        } else {
            return "rgba(144,185,208,0.30)";
        }
    }

    return BallisticSprite;
}
