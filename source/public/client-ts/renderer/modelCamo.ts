// 3D view: a camo texture laid differently on each ship. A material's texture (its base colour map) can be moved by
// each ship by its own random amount, so ships of a class do not wear the same pattern; only that texture moves (a
// normal map or the glow under it stays put).
//
// The settings, by material name, in img/3d/ships.json: a faction's ("_factions": { faction: { "camo": {...} } }, set in
// the showcase) and a class's ("camo" in its entry, set in the ship editor), field by field: a field the class leaves
// out is the faction's, one the faction leaves out the default (DEFAULT_CAMO). Shown in the editor as "pattern":
//
//     "camo": { "Narn striped hull": { "random": true, "turn": true, "mirror": false, "scale": 1 } }
//
// - random: the texture moved by a random 0..1 across and up (it wraps round: the texture should tile seamlessly);
// - turn: a random quarter turn (0, 90, 180 or 270 degrees);
// - mirror: mirrored at random (half the ships);
// - scale: the texture's repeats over the UVs (2: the pattern half the size), for every ship alike.
// Random by the ship's name, else its id, else its class's name (ShipModels3D camoSeed), and a fighter's place in its
// flight and the material: a ship wears the same camo every turn and for every player, and a named ship in every game.
import { RepeatWrapping, type Material, type Mesh, type Object3D, type Texture, type Vector2 } from 'three';
import { decalOffset, decalUniforms, liftOffHull, type DecalSettings } from './modelDecal';
import { CAVITY_LAYER } from './modelCavity';
import { hullNormalUnder, textCopy, textFor, type HullNormal, type TextSettings } from './modelText';

/** A ship's texts (modelText.ts): the settings by material, its name, its player's own free texts, a frame asked for. */
export interface ShipTexts {
    settings: Readonly<Record<string, TextSettings | null>>;
    shipName?: string;
    own?: Readonly<Record<string, string>>;
    requestRender: () => void;
}

export interface CamoSettings { random: boolean; turn: boolean; mirror: boolean; scale: number }
export const DEFAULT_CAMO: Readonly<CamoSettings> = { random: false, turn: false, mirror: false, scale: 1 };
/** The scale's range (the server checks the same: ShipEditorSaving::camo). */
export const CAMO_SCALE_LIMITS = [0.05, 20] as const;

/** A level's own pattern fields (a faction's or a class's): each left out takes the level under it. */
export type CamoOverrides = Partial<CamoSettings>;

/** The well-formed fields of a level's pattern setting, or null if it is no setting. */
export function parseCamoOverrides(given: unknown): CamoOverrides | null {
    if (!given || typeof given !== 'object' || Array.isArray(given)) return null;
    const { random, turn, mirror, scale } = given as Record<string, unknown>;
    const out: CamoOverrides = {};
    if (typeof random === 'boolean') out.random = random;
    if (typeof turn === 'boolean') out.turn = turn;
    if (typeof mirror === 'boolean') out.mirror = mirror;
    if (typeof scale === 'number' && Number.isFinite(scale) && scale >= CAMO_SCALE_LIMITS[0] && scale <= CAMO_SCALE_LIMITS[1]) out.scale = scale;
    return out;
}

/** A level's pattern fields by material name (a material with none left out). */
export function parseCamo(given: unknown): Record<string, CamoOverrides> {
    const out: Record<string, CamoOverrides> = {};
    if (!given || typeof given !== 'object' || Array.isArray(given)) return out;
    for (const [name, settings] of Object.entries(given as Record<string, unknown>)) {
        const parsed = parseCamoOverrides(settings);
        if (parsed && name && Object.keys(parsed).length) out[name] = parsed;
    }
    return out;
}

/** The pattern as it applies: each field the highest level's that sets it (the last given), else the default. */
export function resolveCamo(...levels: (CamoOverrides | undefined)[]): CamoSettings {
    return Object.assign({ ...DEFAULT_CAMO }, ...levels.filter(Boolean));
}

/** Does the setting change the texture at all? */
export function camoActive(settings: CamoSettings | undefined): settings is CamoSettings {
    return Boolean(settings && (settings.random || settings.turn || settings.mirror || settings.scale !== 1));
}

/** A number 0..1 from text, always the same for the same text (FNV-1a, then mixed). */
export function hashUnit(text: string): number {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
}

/** Where a ship's texture sits: offset, quarter turns, mirrored. Random by seed (the ship) and the material. */
export function camoPlacement(settings: CamoSettings, seed: string, material: string): { x: number; y: number; turns: number; mirrored: boolean } {
    const pick = (what: string) => hashUnit(`${seed}|${material}|${what}`);
    return {
        x: settings.random ? pick('x') : 0,
        y: settings.random ? pick('y') : 0,
        turns: settings.turn ? Math.floor(pick('turn') * 4) : 0,
        mirrored: settings.mirror ? pick('mirror') < 0.5 : false
    };
}

/** Each camo copy's shared material, so it can be put back (not userData: a material's clone copies that as JSON). */
const camoBase = new WeakMap<Material, Material>();

/**
 * A copy of a model material for one ship, drawing as it does (the shader patches kept), sharing its colour: its texture
 * on a symbol of its sheet (decal: modelDecal.ts, which then wins), else laid as the camo asks.
 */
function camoCopy(base: Material & { map?: Texture | null; color?: unknown }, settings: CamoSettings | undefined, seed: string, decal?: DecalSettings,
    hullNormal: (() => HullNormal | null) | null = null): Material {
    const copy = base.clone() as Material & { map?: Texture | null; color?: unknown };
    const patch = base.onBeforeCompile;
    if (decal) {
        // the symbol's colour and background are this copy's own
        const uniforms = decalUniforms(decal);
        copy.onBeforeCompile = (shader, renderer) => {
            patch.call(copy, shader, renderer);
            Object.assign(shader.uniforms, uniforms);
        };
    } else {
        copy.onBeforeCompile = patch;
    }
    copy.customProgramCacheKey = base.customProgramCacheKey;
    // the class's colour, as the editor and the showcase change it, on every ship's copy too
    if (base.color) copy.color = base.color;
    const map = base.map!.clone(); // the same picture (Source): one GPU copy
    copy.map = map;
    camoBase.set(copy, base);
    if (decal) {
        const at = decalOffset(decal);
        map.offset.set(at.x, at.y);
        // filtered premultiplied, so the see-through pixels' black does not rim the symbol (modelDecal.ts
        // modelTexturePremultiplied); three uploads it once for every copy so set
        map.premultiplyAlpha = true;
        map.needsUpdate = true;
        liftOffHull(copy);
        // see-through as asked (a text's way: modelText.ts textCopy), drawn after the hull (userData.afterModel)
        copy.opacity = decal.opacity;
        copy.transparent = true;
        copy.depthWrite = true;
        // the hull's bumps under a print of its own (its own normal map, if it has one, kept: one baked in Blender)
        const lit = copy as Material & { normalMap?: Texture | null; normalScale?: Vector2 };
        const under = !lit.normalMap && hullNormal ? hullNormal() : null;
        if (under) {
            lit.normalMap = under.map;
            lit.normalScale = under.scale.clone();
        }
        copy.needsUpdate = true;
        return copy;
    }
    settings = settings!;
    const at = camoPlacement(settings, seed, base.name);
    map.wrapS = map.wrapT = RepeatWrapping;
    map.center.set(0.5, 0.5);
    map.rotation = at.turns * Math.PI / 2;
    map.repeat.set(settings.scale * (at.mirrored ? -1 : 1), settings.scale);
    map.offset.set(at.x, at.y);
    map.needsUpdate = true;
    return copy;
}

const materialsOf = (m: Material | Material[]): Material[] => (Array.isArray(m) ? m : [m]);

/**
 * Lays the camo (and shows the symbols: decals, modelDecal.ts) on one ship's model (holder: its own clone of the class's model, sharing the class's materials): each
 * material with a texture and an active setting gets a copy of its own with the texture moved; the rest (and any
 * whose setting went off) the class's shared material. Again after a change: copies are made afresh.
 */
export function applyCamo(holder: Object3D, camo: Readonly<Record<string, CamoSettings>>, seed: string,
    decals: Readonly<Record<string, DecalSettings | null>> = {}, texts?: ShipTexts): void {
    // a material that prints on the hull: a text, or a symbol of a sheet (a texture to move)
    const prints = (m: Material) => {
        const base = camoBase.get(m) ?? m;
        return Boolean(texts?.settings[base.name]) || Boolean(decals[base.name] && (base as Material & { map?: Texture | null }).map);
    };
    // a mesh that is a print itself, not hull: its materials (the class's) all prints
    const isPrint = (other: Mesh) => materialsOf(other.material).every(prints);
    holder.traverse((object) => {
        const mesh = object as Mesh;
        if (!mesh.isMesh) return;
        let symbols = 0, others = 0, printed = false;
        // the hull's normal map under this mesh, for a symbol on a print of its own (found once, when first asked)
        const ownPrint = isPrint(mesh);
        const hullNormal = ownPrint ? () => hullNormalUnder(holder, mesh, isPrint) : null;
        const swap = (current: Material) => {
            const base = camoBase.get(current) ?? current;
            if (current !== base) {
                (current as Material & { map?: Texture | null }).map?.dispose();
                current.dispose();
            }
            // a text material (modelText.ts): the ship's own text on a copy; a flat print, as a symbol
            const text = texts?.settings[base.name];
            if (text) {
                const copy = textCopy(base, mesh, text, textFor(text, texts!.shipName, texts!.own?.[base.name]), texts!.requestRender,
                    decalUniforms({ grid: 1, symbol: 0, colour: null, clear: true, opacity: 1 }) as unknown as Record<string, unknown>,
                    hullNormalUnder(holder, mesh, isPrint));
                if (copy) {
                    liftOffHull(copy);
                    camoBase.set(copy, base);
                    symbols++;
                    printed = true;
                    return copy;
                }
            }
            const settings = camo[base.name];
            const decal = decals[base.name] ?? undefined;
            if (decal && (base as Material & { map?: Texture | null }).map) symbols++;
            else others++;
            if (!(base as Material & { map?: Texture | null }).map) return base;
            if (decal && ownPrint) printed = true;
            return decal || camoActive(settings) ? camoCopy(base, settings, seed, decal, hullNormal) : base;
        };
        mesh.material = Array.isArray(mesh.material) ? materialsOf(mesh.material).map(swap) : swap(mesh.material);
        // a text's mesh is drawn after the hull's parts (drawOrder.ts afterModel): see-through, it blends over them
        if (printed) mesh.userData.afterModel = true;
        else delete mesh.userData.afterModel;
        // a symbol's own mesh (its materials all symbols) stays out of the cavity pre-pass (modelCavity.ts): the hull
        // under it keeps its own shading, no ridge round the strip's edges
        if (symbols && !others) mesh.layers.disable(CAVITY_LAYER);
        else mesh.layers.enable(CAVITY_LAYER);
    });
}

/** The model's material that a camo copy stands for (itself if none). */
export function camoBaseOf(material: Material): Material {
    return camoBase.get(material) ?? material;
}
