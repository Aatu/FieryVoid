// 3D view: the colour of the map picture, for the ship models' rim light (shipModels3D.ts). The rim
// light stands in for light from the nebula behind the ships, so a red cloud rims them red.
//
// The picture is mostly black space with a coloured cloud in it; a plain average would be near black.
// Each pixel counts by how colourful it is (chroma squared) times how bright, so the coloured gas
// decides and neither the black sky nor white stars and cores (which would wash the hue out) count
// for much. The result is brought to full brightness and its saturation boosted a little (only the
// hue matters; how strong the rim is stays RIM_INTENSITY). A picture too dark or too colourless gives
// null, and the rim keeps its default colour.
//
// In a nebula or an electromagnetic storm the sky is their gas (SkyDome.setNebula), so the rim takes the gas's
// colour (sampleSkyTint): the nebula's violets, the storm's blues.
import { getNebulaCanvas, getStormCanvas } from './terrain/nebulaPainting';

/** Below this (0..1, the brightest channel of the weighted average) the picture is too dark to colour the rim. */
export const MIN_TINT_BRIGHTNESS = 0.12;
/** Below this (the pixels' average colour weight, chroma² × brightness) the picture is too grey to colour the rim. */
export const MIN_TINT_COLOUR = 0.0005;
/** Saturation boost of the picked colour: 1 = as found, higher = further from white. */
export const TINT_SATURATION = 1.06;
/** The picture is shrunk to this many pixels a side before sampling: the colour, not the detail, matters. */
const SAMPLE_SIZE = 32;

/** The rim colour (0xRRGGBB, full brightness) of RGBA pixels, or null if they are too dark. */
export function tintFromPixels(data: ArrayLike<number>): number | null {
    let r = 0, g = 0, b = 0, total = 0, count = 0;
    for (let i = 0; i + 3 < data.length; i += 4) {
        const pr = data[i]! / 255, pg = data[i + 1]! / 255, pb = data[i + 2]! / 255;
        const bright = Math.max(pr, pg, pb);
        const chroma = bright - Math.min(pr, pg, pb);
        const weight = chroma * chroma * bright * (data[i + 3]! / 255);
        r += pr * weight; g += pg * weight; b += pb * weight; total += weight; count++;
    }
    if (count === 0 || total / count < MIN_TINT_COLOUR) return null;
    r /= total; g /= total; b /= total;
    const max = Math.max(r, g, b);
    if (max < MIN_TINT_BRIGHTNESS) return null;
    // full brightness, then away from white by TINT_SATURATION
    const channel = (c: number) => Math.round(Math.max(0, 1 - (1 - c / max) * TINT_SATURATION) * 255);
    return (channel(r) << 16) | (channel(g) << 8) | channel(b);
}

/** The picture behind the board (#background's CSS background-image), or null if there is none. */
export function mapBackgroundUrl(): string | null {
    const background = document.getElementById('background');
    const match = background?.style.backgroundImage.match(/url\(["']?(.+?)["']?\)/);
    return match ? match[1]! : null;
}

/** Loads the picture and gives its rim colour; null if there is no picture, it fails, or it is too dark. */
export async function sampleBackgroundTint(url: string | null = mapBackgroundUrl()): Promise<number | null> {
    if (!url) return null;
    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = SAMPLE_SIZE;
        const context = canvas.getContext('2d');
        if (!context) return null;
        context.drawImage(image, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
        return tintFromPixels(context.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data);
    } catch {
        return null;
    }
}

/** A canvas's rim colour (shrunk to SAMPLE_SIZE first, as a picture is); null if too dark or grey. */
export function tintFromCanvas(source: HTMLCanvasElement): number | null {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SAMPLE_SIZE;
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.drawImage(source, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
    return tintFromPixels(context.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data);
}

/**
 * The sky's colour for the rim light: in a nebula (gamedata.rules.nebula) its gas's, in an electromagnetic storm
 * (rules.emStorm) the storm's - as StarField picks the sky's gas - else the map picture's.
 */
export async function sampleSkyTint(): Promise<number | null> {
    const rules = gameRules();
    try {
        if (rules?.nebula) return tintFromCanvas(getNebulaCanvas());
        if (rules?.emStorm) return tintFromCanvas(getStormCanvas());
    } catch {
        // no canvas to paint on: the picture's colour
    }
    return sampleBackgroundTint();
}

const gameRules = () => (window as unknown as { gamedata?: { rules?: { nebula?: unknown; emStorm?: unknown } } }).gamedata?.rules;

/** Whether the sky is a nebula's or a storm's gas (so sampleSkyTint's colour is the gas's). */
export function skyIsGas(): boolean {
    const rules = gameRules();
    return Boolean(rules?.nebula || rules?.emStorm);
}
