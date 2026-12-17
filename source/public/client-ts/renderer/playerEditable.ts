// What a player may change on a ship's look (the lobby's Appearance: their own customization, stored per ship by the
// server, ShipCustomization.php). Marked in img/3d/ships.json, on a faction ("_factions": { faction: { "player": ... } },
// the showcase) and on a class ("player" in its entry, the ship editor); a class's mark wins over its faction's:
//
//     "player": { "materials": { "Narn striped hull": true },
//                 "decal": { "Narn symbols": { "symbol": true, "colour": true, "clear": true } } }
//
// - materials: the material colours a player may set;
// - decal: the symbol fields (renderer/modelDecal.ts) a player may set, by material: which symbol, its colour, and
//   whether its background is transparent; and text: a text material's free text (renderer/modelText.ts); and a pearl
//   material's (renderer/modelPearl.ts) nose colour (pearlNose) and its blotch layers' colours (pearlBlotches).
// The server checks a customization against the same marks (ShipCustomization::allowed*).
import { cleanText } from './modelText';

/** The symbol fields a player can be let set. */
export const PLAYER_DECAL_FIELDS = ['symbol', 'colour', 'clear', 'text', 'pearlNose', 'pearlBlotches'] as const;
export type PlayerDecalField = typeof PLAYER_DECAL_FIELDS[number];

/** A level's player-editable marks: true (a player may set it) or false (may not); left out: the level under it's. */
export interface PlayerEditable {
    materials?: Record<string, boolean>;
    decal?: Record<string, Partial<Record<PlayerDecalField, boolean>>>;
}

const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

/** The well-formed marks of a level, or null if it holds none. */
export function parsePlayerEditable(given: unknown): PlayerEditable | null {
    if (!isRecord(given)) return null;
    const out: PlayerEditable = {};
    if (isRecord(given.materials)) {
        const materials: Record<string, boolean> = {};
        for (const [name, value] of Object.entries(given.materials)) if (name && typeof value === 'boolean') materials[name] = value;
        if (Object.keys(materials).length) out.materials = materials;
    }
    if (isRecord(given.decal)) {
        const decal: NonNullable<PlayerEditable['decal']> = {};
        for (const [name, fields] of Object.entries(given.decal)) {
            if (!name || !isRecord(fields)) continue;
            const own: Partial<Record<PlayerDecalField, boolean>> = {};
            for (const field of PLAYER_DECAL_FIELDS) if (typeof fields[field] === 'boolean') own[field] = fields[field] as boolean;
            if (Object.keys(own).length) decal[name] = own;
        }
        if (Object.keys(decal).length) out.decal = decal;
    }
    return out.materials || out.decal ? out : null;
}

/** A level's own mark for a material's colour (field none) or one of its symbol's fields; undefined: not set here. */
export function playerMark(marks: PlayerEditable | undefined, name: string, field?: PlayerDecalField): boolean | undefined {
    return field ? marks?.decal?.[name]?.[field] : marks?.materials?.[name];
}

/** The level's marks with one mark set (null: left out, the level under it's); a copy. */
export function withPlayerMark(marks: PlayerEditable | undefined, name: string, field: PlayerDecalField | undefined, value: boolean | null): PlayerEditable {
    const out: PlayerEditable = structuredClone(marks ?? {});
    if (field) {
        const fields = { ...out.decal?.[name] };
        if (value === null) delete fields[field];
        else fields[field] = value;
        const decal = { ...out.decal, [name]: fields };
        if (!Object.keys(fields).length) delete decal[name];
        if (Object.keys(decal).length) out.decal = decal;
        else delete out.decal;
    } else {
        const materials = { ...out.materials };
        if (value === null) delete materials[name];
        else materials[name] = value;
        if (Object.keys(materials).length) out.materials = materials;
        else delete out.materials;
    }
    return out;
}

/** May a player set it: the class's mark, else the faction's, else not. */
export function isPlayerEditable(name: string, field: PlayerDecalField | undefined, faction: PlayerEditable | undefined, own: PlayerEditable | undefined): boolean {
    return playerMark(own, name, field) ?? playerMark(faction, name, field) ?? false;
}

/** Is a material's colour player-editable: the class's mark, else the faction's, else not. */
export function materialPlayerEditable(name: string, faction: PlayerEditable | undefined, own: PlayerEditable | undefined): boolean {
    return isPlayerEditable(name, undefined, faction, own);
}

/**
 * A player's settings of one material's symbol (which, its colour, its background cleared), its free text (modelText.ts)
 * or its pearl skin's colours (modelPearl.ts: the nose's, the blotch layers' by index "0".."3").
 */
export interface DecalCustomization { symbol?: number; colour?: string; clear?: boolean; text?: string; pearlNose?: string; pearlBlotches?: Record<string, string> }

/** A player's customization of one ship (sent with the ship, ShipCustomization.php): material colours, symbols. */
export interface ShipCustomization { materials?: Record<string, string>; decal?: Record<string, DecalCustomization> }

/** The well-formed part of a customization (the shape only; what is allowed is the server's check). */
export function parseCustomization(given: unknown): ShipCustomization {
    if (!isRecord(given)) return {};
    const out: ShipCustomization = {};
    if (isRecord(given.materials)) {
        const materials: Record<string, string> = {};
        for (const [name, colour] of Object.entries(given.materials)) {
            if (typeof colour === 'string' && /^#[0-9a-f]{6}$/i.test(colour)) materials[name] = colour.toLowerCase();
        }
        if (Object.keys(materials).length) out.materials = materials;
    }
    if (isRecord(given.decal)) {
        const decal: Record<string, DecalCustomization> = {};
        for (const [name, fields] of Object.entries(given.decal)) {
            if (!isRecord(fields)) continue;
            const own: DecalCustomization = {};
            if (Number.isInteger(fields.symbol) && (fields.symbol as number) >= 0) own.symbol = fields.symbol as number;
            if (typeof fields.colour === 'string' && /^#[0-9a-f]{6}$/i.test(fields.colour)) own.colour = fields.colour.toLowerCase();
            if (typeof fields.clear === 'boolean') own.clear = fields.clear;
            if (typeof fields.text === 'string') own.text = cleanText(fields.text);
            if (typeof fields.pearlNose === 'string' && /^#[0-9a-f]{6}$/i.test(fields.pearlNose)) own.pearlNose = fields.pearlNose.toLowerCase();
            // by layer index (the server may store layer "0" alone as a list)
            if (fields.pearlBlotches && typeof fields.pearlBlotches === 'object') {
                const blotches: Record<string, string> = {};
                for (const [index, colour] of Object.entries(fields.pearlBlotches as Record<string, unknown>)) {
                    if (/^[0-3]$/.test(index) && typeof colour === 'string' && /^#[0-9a-f]{6}$/i.test(colour)) blotches[index] = colour.toLowerCase();
                }
                if (Object.keys(blotches).length) own.pearlBlotches = blotches;
            }
            if (Object.keys(own).length) decal[name] = own;
        }
        if (Object.keys(decal).length) out.decal = decal;
    }
    return out;
}

/** Is a customization empty (nothing set)? */
export const customizationEmpty = (c: ShipCustomization | null | undefined): boolean => !c || (!c.materials && !c.decal);
