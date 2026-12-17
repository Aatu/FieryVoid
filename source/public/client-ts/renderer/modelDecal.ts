// 3D view: a material whose texture is a sheet of symbols (img/3d/narn/narn-symbols.png: a grid of them) shows one of
// them. The model's UVs for the material cover the sheet's first cell (top left); the texture is moved by whole cells
// to the symbol asked for. The texture's colour can be replaced by one colour (where it is not see-through), and its
// see-through parts can show the material's base colour (the usual: a coloured plate behind the symbol) or nothing.
//
// The settings, by material name, in img/3d/ships.json - a faction's ("_factions": { faction: { "decal": ... } }, the
// showcase) and a class's ("decal" in its entry, the ship editor), field by field: a field the class leaves out is the
// faction's, one the faction leaves out the default (DEFAULT_DECAL, not shown):
//
//     "decal": { "Narn symbols": { "show": true, "grid": 10, "symbol": 45, "colour": "#d4c3a1", "clear": false, "opacity": 1 } }
//
// - show: a symbol at all (a faction's setting from before this field: shown);
// - grid: the sheet's symbols across (and down): 10 for a 10x10 sheet;
// - symbol: which, counted from 0 at the top left along the rows (45: row 4, column 5, from 0);
// - colour: the symbol's colour (null: the texture's own);
// - clear: its background see-through (else the material's base colour, set in the colour list);
// - opacity: how solid the symbol (and its background) is over the hull, 0..1 (1: solid).
import { Color, type Material } from 'three';

export interface DecalSettings { grid: number; symbol: number; colour: string | null; clear: boolean; opacity: number }
export const DEFAULT_DECAL: Readonly<DecalSettings> = { grid: 10, symbol: 0, colour: null, clear: false, opacity: 1 };
/** The grid's range (the server checks the same: ShipEditorSaving::decal). */
export const DECAL_GRID_LIMITS = [1, 32] as const;
/** The opacity's range (the server checks the same). */
export const DECAL_OPACITY_LIMITS = [0, 1] as const;

const HEX = /^#[0-9a-f]{6}$/i;

/** A level's own symbol fields (a faction's or a class's): each left out takes the level under it. show: a symbol at all. */
export interface DecalOverrides { show?: boolean; grid?: number; symbol?: number; colour?: string | null; clear?: boolean; opacity?: number }

/**
 * The well-formed fields of a level's symbol setting, or null if it is no setting. A null setting: no symbol (an older
 * class's way to say so). A faction's setting without show is shown (legacyShow: from before the field was there).
 */
export function parseDecalOverrides(given: unknown, legacyShow = false): DecalOverrides | null {
    if (given === null) return { show: false };
    if (!given || typeof given !== 'object' || Array.isArray(given)) return null;
    const { show, grid, symbol, colour, clear, opacity } = given as Record<string, unknown>;
    const out: DecalOverrides = {};
    if (typeof show === 'boolean') out.show = show;
    else if (legacyShow) out.show = true;
    if (Number.isInteger(grid) && (grid as number) >= DECAL_GRID_LIMITS[0] && (grid as number) <= DECAL_GRID_LIMITS[1]) out.grid = grid as number;
    if (Number.isInteger(symbol) && (symbol as number) >= 0 && (symbol as number) < DECAL_GRID_LIMITS[1] ** 2) out.symbol = symbol as number;
    if (colour === null || (typeof colour === 'string' && HEX.test(colour))) out.colour = colour === null ? null : (colour as string).toLowerCase();
    if (typeof clear === 'boolean') out.clear = clear;
    if (typeof opacity === 'number' && opacity >= DECAL_OPACITY_LIMITS[0] && opacity <= DECAL_OPACITY_LIMITS[1]) out.opacity = opacity;
    return out;
}

/** A level's symbol fields by material name (a material with none left out). */
export function parseDecals(given: unknown, legacyShow = false): Record<string, DecalOverrides> {
    const out: Record<string, DecalOverrides> = {};
    if (!given || typeof given !== 'object' || Array.isArray(given)) return out;
    for (const [name, settings] of Object.entries(given as Record<string, unknown>)) {
        const parsed = parseDecalOverrides(settings, legacyShow);
        if (parsed && name && Object.keys(parsed).length) out[name] = parsed;
    }
    return out;
}

/** Every symbol field as it applies: each the highest level's that sets it (the last given), else the default. */
export function resolveDecalFields(...levels: (DecalOverrides | undefined)[]): Required<DecalOverrides> {
    return Object.assign({ show: false, ...DEFAULT_DECAL }, ...levels.filter(Boolean));
}

/** The symbol as it applies (null: none): shown, and its number on the sheet (else the first). */
export function resolveDecal(...levels: (DecalOverrides | undefined)[]): DecalSettings | null {
    const { show, grid, symbol, colour, clear, opacity } = resolveDecalFields(...levels);
    if (!show) return null;
    return { grid, symbol: symbol < grid * grid ? symbol : 0, colour, clear, opacity };
}

/** The texture's offset that shows the symbol: whole cells across and down (glTF's v runs down the picture). */
export function decalOffset(settings: DecalSettings): { x: number; y: number } {
    const column = settings.symbol % settings.grid;
    const row = Math.floor(settings.symbol / settings.grid);
    return { x: column / settings.grid, y: row / settings.grid };
}

/** A material's shader uniforms for its texture's colour and background (modelCavity.ts reads them). */
export interface DecalUniforms {
    modelTextureTint: { value: Color };
    modelTextureTintOn: { value: number };
    modelClearBackground: { value: number };
    /** 1: no cavity shading (modelCavity.ts) on the material: a symbol is a flat print, its strip's edges no ridges. */
    modelNoCavity: { value: number };
    /**
     * 1: the texture was uploaded premultiplied (its copy's premultiplyAlpha: modelCamo.ts), the shader divides the
     * colour back out. A sheet's see-through pixels hold black: filtered (an edge, a smaller mipmap far away) straight,
     * they would darken the symbol's edge into a dark rim; premultiplied, the filtered colour stays true.
     */
    modelTexturePremultiplied: { value: number };
}

/** Uniforms that change nothing: the texture as it is, its background the base colour. */
export const NO_DECAL_UNIFORMS: Readonly<DecalUniforms> = {
    modelTextureTint: { value: new Color(1, 1, 1) },
    modelTextureTintOn: { value: 0 },
    modelClearBackground: { value: 0 },
    modelNoCavity: { value: 0 },
    modelTexturePremultiplied: { value: 0 }
};

/** Uniforms for the settings: the symbol's colour (linear, as three works) if set, the background cleared if asked. */
export function decalUniforms(settings: DecalSettings): DecalUniforms {
    return {
        modelTextureTint: { value: new Color(settings.colour ?? '#ffffff') },
        modelTextureTintOn: { value: settings.colour ? 1 : 0 },
        modelClearBackground: { value: settings.clear ? 1 : 0 },
        modelNoCavity: { value: 1 },
        modelTexturePremultiplied: { value: 1 }
    };
}

/**
 * A print's material (a symbol, a text: a strip laid just over the hull) drawn a little nearer the camera than its
 * depth, so the hull under it does not show through in flickering patches (z-fighting) when the camera is far and
 * the depth buffer coarse. polygonOffset counts in the depth buffer's own steps, so it holds at any distance.
 */
export function liftOffHull(material: Material): void {
    material.polygonOffset = true;
    material.polygonOffsetFactor = PRINT_OFFSET[0];
    material.polygonOffsetUnits = PRINT_OFFSET[1];
}
/** liftOffHull's offset: by the face's slope to the camera, and in the depth buffer's steps. */
const PRINT_OFFSET = [-2, -4] as const;
