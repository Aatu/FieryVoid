// 3D view: a material that shows text - a ship's name or a short free text (its hull number) - drawn per ship into a
// texture of its own and fitted into the material's part of the UV square (the stencil's UVs: one quad, usually). The
// text is drawn in a font (bundled ones: TEXT_FONTS, loaded on first use), a colour, with or without a stroke; what is
// not text is see-through (the stencil vanishes there).
//
// The settings, by material name, in img/3d/ships.json - a faction's ("_factions": { faction: { "text": ... } }, the
// showcase) and a class's ("text" in its entry, the ship editor), field by field: a field the class leaves out is the
// faction's, one the faction leaves out the default (DEFAULT_TEXT, no text):
//
//     "text": { "ship name": { "source": "name", "font": "Black Ops One", "colour": "#ffffff", "stroke": "#000000" },
//               "Ship number": { "source": "free", "text": "01" } }
//
// - source: none (no text), name (the ship's name, as it is) or free (text: the class's, else a player's own: the
//   lobby's Appearance, playerEditable.ts);
// - text: the free text (at most TEXT_MAX characters); font, bold, italic; colour; stroke (null: none) and strokeWidth
//   (of the letters' height); align; spacing (between letters, of their height); margin (round the text, of the
//   stencil's height); mirror, flip (upside down): for a stencil whose UVs run the other way; opacity (1: solid).
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace, type BufferGeometry, type Material, type Mesh } from 'three';

/** The most characters of a free text (the server checks the same: ShipEditorSaving::text, ShipCustomization). */
export const TEXT_MAX = 5;

export type TextSource = 'none' | 'name' | 'free';
export type TextAlign = 'left' | 'center' | 'right';

export interface TextSettings {
    source: TextSource; text: string; font: string; bold: boolean; italic: boolean; colour: string;
    stroke: string | null; strokeWidth: number; align: TextAlign; spacing: number; margin: number; mirror: boolean; flip: boolean;
    /** 1: solid; less: the hull shows through the letters. */
    opacity: number;
}

export const DEFAULT_TEXT: Readonly<TextSettings> = {
    source: 'none', text: '', font: 'Arial', bold: true, italic: false, colour: '#ffffff',
    stroke: null, strokeWidth: 0.08, align: 'center', spacing: 0, margin: 0.1, mirror: false, flip: false, opacity: 1
};

/** Ranges of the number fields (the server checks the same). */
export const TEXT_LIMITS = { strokeWidth: [0, 0.5], spacing: [-0.2, 1], margin: [0, 0.45], opacity: [0, 1] } as const;

/**
 * The fonts offered: a bundled one has its file in img/3d/fonts/ (loaded on first use), a system one none (it may look
 * a little different on each computer).
 */
export const TEXT_FONTS: readonly { name: string; file?: string; weight?: string }[] = [
    // bundled (img/3d/fonts/, each under the SIL Open Font License: its *-OFL.txt there)
    { name: 'Black Ops One', file: 'BlackOpsOne-Regular.ttf' },
    { name: 'Saira Stencil One', file: 'SairaStencilOne-Regular.ttf' },
    { name: 'Allerta Stencil', file: 'AllertaStencil-Regular.ttf' },
    { name: 'Orbitron', file: 'Orbitron-Variable.ttf', weight: '400 900' }, // a variable font: bold is its own
    // the computer's own
    { name: 'Arial' }, { name: 'Verdana' }, { name: 'Georgia' }, { name: 'Times New Roman' }, { name: 'Courier New' }, { name: 'Impact' }
];

/** A level's own text fields: each left out takes the level under it. */
export type TextOverrides = Partial<TextSettings>;

const HEX = /^#[0-9a-f]{6}$/i;
const inRange = (value: unknown, [min, max]: readonly [number, number]) => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;

/** A free text as it may be: at most TEXT_MAX characters, no control characters. */
export function cleanText(given: string): string {
    return [...given.replace(/[\u0000-\u001f\u007f]/g, '')].slice(0, TEXT_MAX).join('');
}

/** The well-formed fields of a level's text setting. */
export function parseTextOverrides(given: unknown): TextOverrides {
    const out: TextOverrides = {};
    if (!given || typeof given !== 'object' || Array.isArray(given)) return out;
    const g = given as Record<string, unknown>;
    if (g.source === 'none' || g.source === 'name' || g.source === 'free') out.source = g.source;
    if (typeof g.text === 'string') out.text = cleanText(g.text);
    if (typeof g.font === 'string' && TEXT_FONTS.some((font) => font.name === g.font)) out.font = g.font;
    for (const key of ['bold', 'italic', 'mirror', 'flip'] as const) if (typeof g[key] === 'boolean') out[key] = g[key] as boolean;
    if (typeof g.colour === 'string' && HEX.test(g.colour)) out.colour = g.colour.toLowerCase();
    if (g.stroke === null || (typeof g.stroke === 'string' && HEX.test(g.stroke))) out.stroke = g.stroke === null ? null : (g.stroke as string).toLowerCase();
    for (const key of ['strokeWidth', 'spacing', 'margin', 'opacity'] as const) if (inRange(g[key], TEXT_LIMITS[key])) out[key] = g[key] as number;
    if (g.align === 'left' || g.align === 'center' || g.align === 'right') out.align = g.align;
    return out;
}

/** A level's text fields by material name (a material with none left out). */
export function parseTexts(given: unknown): Record<string, TextOverrides> {
    const out: Record<string, TextOverrides> = {};
    if (!given || typeof given !== 'object' || Array.isArray(given)) return out;
    for (const [name, settings] of Object.entries(given as Record<string, unknown>)) {
        const parsed = parseTextOverrides(settings);
        if (name && Object.keys(parsed).length) out[name] = parsed;
    }
    return out;
}

/** Every text field as it applies: each the highest level's that sets it (the last given), else the default. */
export function resolveTextFields(...levels: (TextOverrides | undefined)[]): TextSettings {
    return Object.assign({ ...DEFAULT_TEXT }, ...levels.filter(Boolean));
}

/** The text as it applies (null: none). */
export function resolveText(...levels: (TextOverrides | undefined)[]): TextSettings | null {
    const settings = resolveTextFields(...levels);
    return settings.source === 'none' ? null : settings;
}

/** What a ship's text material shows: its name, or the free text (the player's own, else the class's). */
export function textFor(settings: TextSettings, shipName: string | undefined, own: string | undefined): string {
    if (settings.source === 'name') return shipName ?? '';
    return own !== undefined ? cleanText(own) : settings.text;
}

// ---- fonts -------------------------------------------------------------------------------------------------------

const fontLoads = new Map<string, Promise<void>>();
/** The bundled fonts in (document.fonts.check is no help: it says yes to a font it has never heard of). */
const fontsIn = new Set<string>();
const fontListeners = new Set<() => void>();

/** Called when a bundled font comes in (a text drawn before it is drawn again): the views ask for a frame. */
export function onTextFontLoaded(listener: () => void): () => void {
    fontListeners.add(listener);
    return () => fontListeners.delete(listener);
}

/** Is the font ready to draw with (a system font always is); else its loading starts, and then redraw. */
function fontReady(name: string, redraw: () => void): boolean {
    const font = TEXT_FONTS.find((f) => f.name === name);
    if (!font?.file || typeof FontFace === 'undefined') return true;
    if (fontsIn.has(name)) return true;
    let load = fontLoads.get(name);
    if (!load) {
        load = new FontFace(name, `url(img/3d/fonts/${font.file})`, font.weight ? { weight: font.weight } : {}).load().then((face) => {
            document.fonts.add(face);
            fontsIn.add(name);
            for (const listener of fontListeners) listener();
        }).catch(() => { /* not there: the fallback font stays */ });
        fontLoads.set(name, load);
    }
    void load.then(redraw);
    return false;
}

// ---- drawing -----------------------------------------------------------------------------------------------------

/** The part of the UV square a mesh's UVs cover (u right, v down the picture, as glTF). */
export interface UvBox { u0: number; v0: number; u1: number; v1: number }
const uvBoxes = new WeakMap<BufferGeometry, UvBox | null>();

export function uvBoxOf(geometry: BufferGeometry): UvBox | null {
    if (uvBoxes.has(geometry)) return uvBoxes.get(geometry)!;
    const uv = geometry.getAttribute('uv');
    let box: UvBox | null = null;
    if (uv && uv.count) {
        box = { u0: Infinity, v0: Infinity, u1: -Infinity, v1: -Infinity };
        for (let i = 0; i < uv.count; i++) {
            const u = uv.getX(i), v = uv.getY(i);
            box = { u0: Math.min(box.u0, u), v0: Math.min(box.v0, v), u1: Math.max(box.u1, u), v1: Math.max(box.v1, v) };
        }
        if (!(box.u1 > box.u0 && box.v1 > box.v0)) box = null;
    }
    uvBoxes.set(geometry, box);
    return box;
}

/** A text's picture, its pixels: the long side at most this, its area at most TEXT_AREA. */
const TEXT_LONG_SIDE = 1024;
const TEXT_AREA = 512 * 512;

/** The canvas's size for a box (its proportions, as the stencil's UVs are drawn on it). */
export function textCanvasSize(box: UvBox): { width: number; height: number } {
    const aspect = (box.u1 - box.u0) / (box.v1 - box.v0);
    let width = Math.sqrt(TEXT_AREA * aspect), height = width / aspect;
    const scale = Math.min(1, TEXT_LONG_SIDE / Math.max(width, height));
    width *= scale;
    height *= scale;
    return { width: Math.max(8, Math.round(width)), height: Math.max(8, Math.round(height)) };
}

/** Draws the text on the canvas (cleared first): as large as the stencil's height allows, shrunk to fit its width. */
export function drawText(canvas: HTMLCanvasElement, settings: TextSettings, text: string, redraw: () => void): void {
    const ctx = canvas.getContext('2d')!;
    const { width, height } = canvas;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (!text) return;
    fontReady(settings.font, redraw);
    const margin = settings.margin * height;
    const room = { width: width - 2 * margin, height: height - 2 * margin };
    if (room.width <= 0 || room.height <= 0) return;
    const fontOf = (size: number) => `${settings.italic ? 'italic ' : ''}${settings.bold ? 'bold ' : ''}${size}px "${settings.font}", Arial, sans-serif`;
    // the letters' height: the room's, less the stroke round them; then smaller if the text is too wide
    const stroke = settings.stroke ? settings.strokeWidth : 0;
    let size = room.height / (1 + stroke);
    const measure = (at: number) => {
        ctx.font = fontOf(at);
        (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${settings.spacing * at}px`;
        return ctx.measureText(text).width + stroke * at;
    };
    const wide = measure(size);
    if (wide > room.width) size *= room.width / wide;
    measure(size);
    ctx.translate(width / 2, height / 2);
    ctx.scale(settings.mirror ? -1 : 1, settings.flip ? -1 : 1);
    ctx.translate(-width / 2, -height / 2);
    ctx.textBaseline = 'middle';
    ctx.textAlign = settings.align;
    const x = settings.align === 'left' ? margin + stroke * size / 2 : settings.align === 'right' ? width - margin - stroke * size / 2 : width / 2;
    const y = height / 2;
    if (settings.stroke && stroke > 0) {
        ctx.strokeStyle = settings.stroke;
        ctx.lineWidth = stroke * size;
        ctx.lineJoin = 'round';
        ctx.strokeText(text, x, y);
    }
    ctx.fillStyle = settings.colour;
    ctx.fillText(text, x, y);
}

/**
 * A ship's own copy of a text material: its texture the text, fitted to the mesh's UV box (moved and scaled there),
 * see-through round the letters. patch: the base material's shader patch (modelCavity.ts), uniforms: the copy's own
 * (modelDecal.ts decalUniforms: no tint, the background cleared, premultiplied, no cavity shading).
 */
export function textCopy(base: Material, mesh: Mesh, settings: TextSettings, text: string, requestRender: () => void,
    uniforms: Record<string, unknown>): Material | null {
    const box = uvBoxOf(mesh.geometry);
    if (!box) return null;
    const copy = base.clone() as Material & { map?: CanvasTexture | null; color?: unknown };
    const patch = base.onBeforeCompile;
    copy.onBeforeCompile = (shader, renderer) => {
        patch.call(copy, shader, renderer);
        Object.assign(shader.uniforms, uniforms);
    };
    copy.customProgramCacheKey = () => base.customProgramCacheKey() + '-text';
    if ((base as { color?: unknown }).color) copy.color = (base as { color?: unknown }).color;
    const canvas = document.createElement('canvas');
    Object.assign(canvas, textCanvasSize(box));
    const texture = new CanvasTexture(canvas);
    texture.flipY = false; // glTF's v runs down the picture, as the canvas's rows
    texture.colorSpace = SRGBColorSpace;
    texture.premultiplyAlpha = true;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.magFilter = LinearFilter;
    // the UV box onto the whole canvas
    texture.repeat.set(1 / (box.u1 - box.u0), 1 / (box.v1 - box.v0));
    texture.offset.set(-box.u0 / (box.u1 - box.u0), -box.v0 / (box.v1 - box.v0));
    const draw = () => {
        drawText(canvas, settings, text, () => { draw(); requestRender(); });
        texture.needsUpdate = true;
    };
    draw();
    copy.map = texture;
    // see-through letters: the material's own opacity (modelFade.ts fades from it). Every model material is drawn
    // in the transparent pass (shipModels3D.ts prepareParts), ordered by height: the text's mesh is drawn after the
    // hull's (drawOrder.ts userData.afterModel, set by modelCamo.ts) and writes depth as they do
    copy.opacity = settings.opacity;
    copy.transparent = true;
    copy.depthWrite = true;
    copy.needsUpdate = true;
    return copy;
}
