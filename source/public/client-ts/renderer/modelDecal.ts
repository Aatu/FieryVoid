// 3D view: a material whose texture is a sheet of symbols (img/3d/narn/narn-symbols.png: a grid of them) shows one of
// them. The model's UVs for the material cover the sheet's first cell (top left); the texture is moved by whole cells
// to the symbol asked for. The texture's colour can be replaced by one colour (where it is not see-through), and its
// see-through parts can show the material's base colour (the usual: a coloured plate behind the symbol) or nothing.
//
// The settings, by material name, in img/3d/ships.json - a faction's default ("_factions": { faction: { "decal": ... } },
// the showcase) and a class's own ("decal" in its entry, the ship editor), which replaces the faction's whole:
//
//     "decal": { "Narn symbols": { "grid": 10, "symbol": 45, "colour": "#d4c3a1", "clear": false } }
//
// - grid: the sheet's symbols across (and down): 10 for a 10x10 sheet;
// - symbol: which, counted from 0 at the top left along the rows (45: row 4, column 5, from 0);
// - colour: the symbol's colour (null: the texture's own);
// - clear: its background see-through (else the material's base colour, set in the colour list).
// A class's null for a material: no symbol there, whatever its faction's.
import { Color } from 'three';

export interface DecalSettings { grid: number; symbol: number; colour: string | null; clear: boolean }
export const DEFAULT_DECAL: Readonly<DecalSettings> = { grid: 10, symbol: 0, colour: null, clear: false };
/** The grid's range (the server checks the same: ShipEditorSaving::decal). */
export const DECAL_GRID_LIMITS = [1, 32] as const;

const HEX = /^#[0-9a-f]{6}$/i;

/** A well-formed symbol setting (a copy, missing values the defaults), or null. */
export function parseDecalSettings(given: unknown): DecalSettings | null {
    if (!given || typeof given !== 'object' || Array.isArray(given)) return null;
    const { grid, symbol, colour, clear } = given as Record<string, unknown>;
    const out: DecalSettings = { ...DEFAULT_DECAL };
    if (Number.isInteger(grid) && (grid as number) >= DECAL_GRID_LIMITS[0] && (grid as number) <= DECAL_GRID_LIMITS[1]) out.grid = grid as number;
    if (Number.isInteger(symbol) && (symbol as number) >= 0 && (symbol as number) < out.grid * out.grid) out.symbol = symbol as number;
    if (typeof colour === 'string' && HEX.test(colour)) out.colour = colour.toLowerCase();
    if (typeof clear === 'boolean') out.clear = clear;
    return out;
}

/**
 * The well-formed symbol settings by material name. A class's null for a material is kept (keepNone): no symbol there,
 * whatever its faction's.
 */
export function parseDecals(given: unknown, keepNone = false): Record<string, DecalSettings | null> {
    const out: Record<string, DecalSettings | null> = {};
    if (!given || typeof given !== 'object' || Array.isArray(given)) return out;
    for (const [name, settings] of Object.entries(given as Record<string, unknown>)) {
        if (!name) continue;
        if (settings === null && keepNone) out[name] = null;
        const parsed = parseDecalSettings(settings);
        if (parsed) out[name] = parsed;
    }
    return out;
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
}

/** Uniforms that change nothing: the texture as it is, its background the base colour. */
export const NO_DECAL_UNIFORMS: Readonly<DecalUniforms> = {
    modelTextureTint: { value: new Color(1, 1, 1) },
    modelTextureTintOn: { value: 0 },
    modelClearBackground: { value: 0 },
    modelNoCavity: { value: 0 }
};

/** Uniforms for the settings: the symbol's colour (linear, as three works) if set, the background cleared if asked. */
export function decalUniforms(settings: DecalSettings): DecalUniforms {
    return {
        modelTextureTint: { value: new Color(settings.colour ?? '#ffffff') },
        modelTextureTintOn: { value: settings.colour ? 1 : 0 },
        modelClearBackground: { value: settings.clear ? 1 : 0 },
        modelNoCavity: { value: 1 }
    };
}
