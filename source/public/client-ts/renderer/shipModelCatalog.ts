// 3D view: which ship class is drawn with which model, at what size and height. The server has no
// use for any of it, so it lives with the models, in one file keyed by ship class (PHP phpclass):
//
//     img/3d/ships.json
//     { "Gquan": { "model": "img/3d/narn/gquan.glb", "scale": 1, "height": 25,
//                  "materials": { "Material.003": "#941100" } } }
//
// - model: the .glb, relative to the page like imagePath; a class without an entry is drawn as its image.
// - scale: model size against the image (1 = as long as the image's ship); default DEFAULT_MODEL_SCALE.
// - height: how high the model's middle hovers over the board, game units; default DEFAULT_MODEL_HEIGHT.
// - materials: base colours by material name, over the .glb's (modelColours.ts); default none.
// - spin: a part of the model that turns on its own (a rotating section): { "node": its object's name
//   in the .glb, "axis": "x" | "y" | "z", the object's own axis as in Blender, "rpm": turns a minute,
//   negative the other way }. The object turns round its origin, so that goes on the axis in Blender.
//   Default none.
// - systems: where the ship's systems sit on the model, by system id: { "12": [x, y, z] }, in the
//   model's own frame (Blender's, Z up). Set in the ship editor (editor/systemPositions.ts). Default none.
// - launch: how fighters fly out of the class's hangars in the replay (hangarLaunch3D.ts), only the values
//   that differ from the defaults: { "run": 43, "approach": 26, "curve": 0.6, "lift": 0, "flightMs": 1400, "gapMs": 140,
//   "startSize": 0.5, "settle": 0.2, "ease": 3 } (LaunchSettings). Set in the ship editor (editor/launchPanel.ts).
//   The defaults themselves: the code's (DEFAULT_LAUNCH), over which the file's "_default" entry's launch.
// - dock: how fighters fly back into the class's hangars in the replay (hangarLaunch3D.ts HangarDock, the launch
//   played backwards): the same settings as launch, kept apart (DEFAULT_DOCK, "_default"'s dock). Set in the ship
//   editor's docking panel (editor/launchPanel.ts).
// - asteroids (on "_default" only): the procedural asteroids' look (asteroids3D.ts AsteroidSettings), set in the ship
//   editor's asteroid panel (editor/asteroidPanel.ts). The asteroid classes (asteroids3D.ts ASTEROID_CLASSES) need no
//   entry: without one they are built in (model "procedural:asteroid-<kind>", ASTEROID_HEIGHT).
// - "_factions" (no class): each faction's palette, by faction name as the game has it (ship.faction):
//   { "Narn Regime": { "materials": { "Narn striped hull": "#7f3021" } } }. A class's material without a colour of
//   its own takes its faction's (modelColours.ts). Set in the showcase (editor/factionPalette.ts). A faction's "camo":
//   its materials' camo settings (modelCamo.ts), the default for its classes.
// - camo: the class's own camo settings by material name (modelCamo.ts), each replacing the faction's for that
//   material. Set in the ship editor's material window (editor/materialWindow.ts).
// - decal: the class's own symbol settings by material name (modelDecal.ts: which symbol of a sheet, its colour, its
//   background), each replacing the faction's ("_factions"' decal) for that material. The same window.
// What this file does not know an entry keeps. One entry per class: a variant sharing a model has an entry of its own.
//
// The page loads the file once (shipModelCatalog); the ship editor changes it there and saves it
// (shipEditorSave.php).

/** Defaults for an entry without scale / height. */
export const DEFAULT_MODEL_SCALE = 1;
export const DEFAULT_MODEL_HEIGHT = 25;
export const CATALOG_PATH = 'img/3d/ships.json';

import { parseColours } from './modelColours';
import { parseCamo, resolveCamo, type CamoOverrides, type CamoSettings } from './modelCamo';
import { parsePlayerEditable, type PlayerEditable } from './playerEditable';
import { parseTexts, resolveText, type TextOverrides, type TextSettings } from './modelText';
import { parsePearls, resolvePearl, type PearlOverrides, type PearlSettings } from './modelPearl';
import { parseDecals, resolveDecal, type DecalOverrides, type DecalSettings } from './modelDecal';
import { ASTEROID_CLASSES, asteroidPath, setAsteroidLook, setClassLook } from './asteroids3D';

/** How high a built-in asteroid's middle sits over the board (game units): under the ships' DEFAULT_MODEL_HEIGHT. */
export const ASTEROID_HEIGHT = 27;

/** An asteroid class's built-in entry (procedural, asteroids3D.ts), when the file has none. */
function builtInEntry(phpclass: string | undefined): ShipModelEntry | undefined {
    const kind = phpclass ? ASTEROID_CLASSES[phpclass] : undefined;
    return kind ? { model: asteroidPath(kind), scale: 1, height: ASTEROID_HEIGHT } : undefined;
}

export type SpinAxis = 'x' | 'y' | 'z';
export interface SpinSettings { node: string; axis: SpinAxis; rpm: number }
export type SystemPositionsEntry = Record<string, [number, number, number]>;

/**
 * How a carrier's fighters fly out of its hangar (hangarLaunch3D.ts launchMatrix):
 * - run: game units straight out of the hangar along the launch direction (a hex is 86.6 across);
 * - approach: game units before its place the fighter is lined up with it (the curve's last stretch);
 * - curve: how wide the curve after the run swings out (0 tight .. 1 wide: share of the way to its place);
 * - lift: game units the middle of the curve is raised (negative: lowered);
 * - flightMs: one fighter's flight; gapMs: between one fighter and the next;
 * - startSize: a fighter's size at the hangar (0.5: half its size), full size halfway through its flight;
 * - settle: from this share of the flight on, a fighter turns, eased in and out, to its place's facing;
 * - ease: how sharply it slows into its place (1: an even speed; 3: fast out, slow in).
 */
export interface LaunchSettings { run: number; approach: number; curve: number; lift: number; flightMs: number; gapMs: number; startSize: number; settle: number; ease: number }
export const DEFAULT_LAUNCH: Readonly<LaunchSettings> = { run: 43, approach: 26, curve: 0.6, lift: 0, flightMs: 1400, gapMs: 140, startSize: 0.5, settle: 0.2, ease: 3 };
/** Each setting's allowed range (the server checks the same: ShipEditorSaving::launch). */
export const LAUNCH_LIMITS: Readonly<Record<keyof LaunchSettings, readonly [number, number]>> = {
    run: [0, 500], approach: [0, 500], curve: [0, 2], lift: [-500, 500], flightMs: [100, 10000], gapMs: [0, 5000], startSize: [0.01, 1], settle: [0, 1], ease: [1, 8]
};
export const LAUNCH_KEYS = Object.keys(DEFAULT_LAUNCH) as (keyof LaunchSettings)[];
/** The docking's defaults in the code: as the launch's (the dock is the launch played backwards). */
export const DEFAULT_DOCK: Readonly<LaunchSettings> = { ...DEFAULT_LAUNCH };
/** A fighter's path to or from a hangar: flying out (launch) or back in (dock); its entry key in the file. */
export type HangarPath = 'launch' | 'dock';
/** The code's defaults for each. */
export const DEFAULT_PATH: Readonly<Record<HangarPath, Readonly<LaunchSettings>>> = { launch: DEFAULT_LAUNCH, dock: DEFAULT_DOCK };
/** The file's entry for the defaults (not a ship class). */
export const DEFAULT_ENTRY = '_default';
/** The file's entry for the factions' palettes (not a ship class). */
export const FACTIONS_ENTRY = '_factions';

/** The well-formed pattern fields of the file's "_factions": by material name, by faction. */
export function parseFactionCamo(given: unknown): Record<string, Record<string, CamoOverrides>> {
    const out: Record<string, Record<string, CamoOverrides>> = {};
    if (!given || typeof given !== 'object' || Array.isArray(given)) return out;
    for (const [faction, entry] of Object.entries(given as Record<string, unknown>)) {
        const camo = parseCamo((entry as { camo?: unknown } | null)?.camo);
        if (Object.keys(camo).length) out[faction] = camo;
    }
    return out;
}

/** The well-formed symbol fields of the file's "_factions": by material name, by faction (one without show: shown). */
export function parseFactionDecals(given: unknown): Record<string, Record<string, DecalOverrides>> {
    const out: Record<string, Record<string, DecalOverrides>> = {};
    if (!given || typeof given !== 'object' || Array.isArray(given)) return out;
    for (const [faction, entry] of Object.entries(given as Record<string, unknown>)) {
        const decals = parseDecals((entry as { decal?: unknown } | null)?.decal, true);
        if (Object.keys(decals).length) out[faction] = decals;
    }
    return out;
}

/** The well-formed palettes of the file's "_factions": colours by material name, by faction. */
export function parsePalettes(given: unknown): Record<string, Record<string, string>> {
    const palettes: Record<string, Record<string, string>> = {};
    if (!given || typeof given !== 'object' || Array.isArray(given)) return palettes;
    for (const [faction, entry] of Object.entries(given as Record<string, unknown>)) {
        const materials = parseColours((entry as { materials?: unknown } | null)?.materials);
        if (Object.keys(materials).length) palettes[faction] = materials;
    }
    return palettes;
}

/** The well-formed launch settings (known keys, numbers in range), or null if none. */
export function parseLaunch(given: unknown): Partial<LaunchSettings> | null {
    if (!given || typeof given !== 'object') return null;
    const out: Partial<LaunchSettings> = {};
    for (const key of LAUNCH_KEYS) {
        const value = (given as Record<string, unknown>)[key];
        const [min, max] = LAUNCH_LIMITS[key];
        if (finite(value) && value >= min && value <= max) out[key] = value;
    }
    return Object.keys(out).length ? out : null;
}

export interface ShipModelEntry {
    model: string; scale?: number; height?: number; materials?: Record<string, string>; spin?: SpinSettings;
    systems?: SystemPositionsEntry; camo?: Record<string, CamoOverrides>; decal?: Record<string, DecalOverrides>; text?: Record<string, TextOverrides>; pearl?: Record<string, PearlOverrides>; player?: PlayerEditable; launch?: Partial<LaunchSettings>; dock?: Partial<LaunchSettings>; [more: string]: unknown
}
/** materials: the class's own colours; palette: its faction's (under the class's own). */
/** camo, decal: the pattern and symbol by material as they apply (the class's fields over the faction's over the defaults). */
export interface ModelSettings {
    path: string; scale: number; height: number; materials: Record<string, string>; palette: Record<string, string>;
    camo: Record<string, CamoSettings>; decal: Record<string, DecalSettings | null>; text: Record<string, TextSettings | null>; spin: SpinSettings | null;
    /** The pearl materials' settings (modelPearl.ts), by name: the class's fields over the faction's over the defaults; only those on. */
    pearl: Record<string, PearlSettings>;
}

/** Most turns a minute a spin may have (either way). */
export const MAX_SPIN_RPM = 60;

/** A well-formed spin (a copy), or null. */
export function parseSpin(given: unknown): SpinSettings | null {
    if (!given || typeof given !== 'object') return null;
    const { node, axis, rpm } = given as Record<string, unknown>;
    if (typeof node !== 'string' || !node) return null;
    if (axis !== 'x' && axis !== 'y' && axis !== 'z') return null;
    if (!finite(rpm) || Math.abs(rpm) > MAX_SPIN_RPM) return null;
    return { node, axis, rpm };
}

/** The well-formed positions ([x, y, z] of finite numbers), by id. */
export function parseSystems(given: unknown): SystemPositionsEntry {
    const systems: SystemPositionsEntry = {};
    if (!given || typeof given !== 'object') return systems;
    for (const [id, at] of Object.entries(given as Record<string, unknown>)) {
        if (Array.isArray(at) && at.length === 3 && at.every(finite)) systems[id] = [at[0]!, at[1]!, at[2]!];
    }
    return systems;
}

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

/** The file's entries, keeping only those with a model path; bad scale / height are left out (defaults). */
export function parseCatalog(json: unknown): Record<string, ShipModelEntry> {
    const entries: Record<string, ShipModelEntry> = {};
    if (!json || typeof json !== 'object' || Array.isArray(json)) return entries;
    for (const [phpclass, given] of Object.entries(json as Record<string, unknown>)) {
        if (!given || typeof given !== 'object') continue;
        const entry = { ...(given as Record<string, unknown>) };
        if (typeof entry.model !== 'string' || !entry.model) continue;
        if (!finite(entry.scale) || entry.scale <= 0) delete entry.scale;
        if (!finite(entry.height)) delete entry.height;
        if (entry.materials !== undefined) {
            const materials = parseColours(entry.materials);
            if (Object.keys(materials).length) entry.materials = materials;
            else delete entry.materials;
        }
        if (entry.camo !== undefined) {
            const camo = parseCamo(entry.camo);
            if (Object.keys(camo).length) entry.camo = camo;
            else delete entry.camo;
        }
        if (entry.decal !== undefined) {
            const decals = parseDecals(entry.decal);
            if (Object.keys(decals).length) entry.decal = decals;
            else delete entry.decal;
        }
        if (entry.text !== undefined) {
            const texts = parseTexts(entry.text);
            if (Object.keys(texts).length) entry.text = texts;
            else delete entry.text;
        }
        if (entry.pearl !== undefined) {
            const pearl = parsePearls(entry.pearl);
            if (Object.keys(pearl).length) entry.pearl = pearl;
            else delete entry.pearl;
        }
        if (entry.player !== undefined) {
            const player = parsePlayerEditable(entry.player);
            if (player) entry.player = player;
            else delete entry.player;
        }
        if (entry.spin !== undefined) {
            const spin = parseSpin(entry.spin);
            if (spin) entry.spin = spin;
            else delete entry.spin;
        }
        for (const key of ['launch', 'dock'] as const) {
            if (entry[key] === undefined) continue;
            const settings = parseLaunch(entry[key]);
            if (settings) entry[key] = settings;
            else delete entry[key];
        }
        if (entry.systems !== undefined) {
            const systems = parseSystems(entry.systems);
            if (Object.keys(systems).length) entry.systems = systems;
            else delete entry.systems;
        }
        entries[phpclass] = entry as ShipModelEntry;
    }
    return entries;
}

export class ShipModelCatalog {
    private entries: Record<string, ShipModelEntry> | null = null;
    /** The file's own launch defaults ("_default"), over DEFAULT_LAUNCH. */
    private launchDefaults: Partial<LaunchSettings> = {};
    /** ... and docking defaults ("_default"'s dock), over DEFAULT_DOCK. */
    private dockDefaults: Partial<LaunchSettings> = {};
    /** The factions' palettes ("_factions"). */
    private palettes: Record<string, Record<string, string>> = {};
    /** The factions' camo defaults ("_factions"' camo). */
    private factionCamos: Record<string, Record<string, CamoOverrides>> = {};
    /** The factions' symbol defaults ("_factions"' decal). */
    private factionDecalSets: Record<string, Record<string, DecalOverrides>> = {};
    /** The factions' text defaults ("_factions"' text: modelText.ts). */
    private factionTextSets: Record<string, Record<string, TextOverrides>> = {};
    /** The factions' pearl defaults ("_factions"' pearl: modelPearl.ts). */
    private factionPearlSets: Record<string, Record<string, PearlOverrides>> = {};
    /** The factions' player-editable marks ("_factions"' player: playerEditable.ts). */
    private factionPlayers: Record<string, PlayerEditable> = {};
    /** Counts every change (the 3D view lays the camo again on a change: ShipModels3D). */
    version = 0;
    private loading: Promise<void> | null = null;

    constructor(private readonly fetcher: () => typeof fetch = () => fetch) { }

    /** Loads the file, once; no file (or a broken one) is no models. */
    load(): Promise<void> {
        this.loading ??= (async () => {
            try {
                // revalidated every time, so what the editor saved shows on the next page load
                const response = await this.fetcher()(CATALOG_PATH, { cache: 'no-cache' });
                const json = response.ok ? await response.json() as unknown : {};
                this.entries = parseCatalog(json);
                this.palettes = parsePalettes((json as Record<string, unknown> | null)?.[FACTIONS_ENTRY]);
                this.factionCamos = parseFactionCamo((json as Record<string, unknown> | null)?.[FACTIONS_ENTRY]);
                this.factionDecalSets = parseFactionDecals((json as Record<string, unknown> | null)?.[FACTIONS_ENTRY]);
                this.factionTextSets = {};
                this.factionPearlSets = {};
                this.factionPlayers = {};
                const factions = (json as Record<string, unknown> | null)?.[FACTIONS_ENTRY];
                if (factions && typeof factions === 'object') {
                    for (const [name, entry] of Object.entries(factions as Record<string, { player?: unknown } | null>)) {
                        const texts = parseTexts((entry as { text?: unknown } | null)?.text);
                        if (Object.keys(texts).length) this.factionTextSets[name] = texts;
                        const pearls = parsePearls((entry as { pearl?: unknown } | null)?.pearl);
                        if (Object.keys(pearls).length) this.factionPearlSets[name] = pearls;
                        const player = parsePlayerEditable(entry?.player);
                        if (player) this.factionPlayers[name] = player;
                    }
                }
                this.version++;
                const defaults = (json as Record<string, { launch?: unknown; dock?: unknown } | undefined> | null)?.[DEFAULT_ENTRY];
                this.launchDefaults = parseLaunch(defaults?.launch) ?? {};
                this.dockDefaults = parseLaunch(defaults?.dock) ?? {};
                setAsteroidLook((defaults as { asteroids?: unknown } | undefined)?.asteroids as never);
                // each asteroid class's own look (its entry may hold nothing else: parseCatalog keeps no such entry)
                for (const phpclass of Object.keys(ASTEROID_CLASSES)) {
                    const own = (json as Record<string, { asteroids?: unknown } | undefined> | null)?.[phpclass]?.asteroids;
                    if (own) setClassLook(phpclass, own as never);
                }
            } catch {
                this.entries = {};
            }
        })();
        return this.loading;
    }

    get loaded(): boolean { return this.entries !== null; }

    /** The class's model settings (faction: the ship's, for its palette); null without a model, undefined until the file is in. */
    settingsFor(phpclass: string | undefined, faction?: string): ModelSettings | null | undefined {
        if (!this.entries) return undefined;
        const entry = (phpclass ? this.entries[phpclass] : undefined) ?? builtInEntry(phpclass);
        if (!entry) return null;
        return {
            path: entry.model, scale: entry.scale ?? DEFAULT_MODEL_SCALE, height: entry.height ?? DEFAULT_MODEL_HEIGHT,
            materials: { ...entry.materials }, palette: this.palette(faction),
            ...this.textureSettings(entry, faction), spin: entry.spin ? { ...entry.spin } : null,
            pearl: this.pearlSettings(entry, faction)
        };
    }

    /** A faction's palette (a copy): colours by material name; none: {}. */
    palette(faction: string | undefined): Record<string, string> {
        return { ...(faction ? this.palettes[faction] : undefined) };
    }

    /** The showcase's change to a faction's palette (empty: none). */
    setPalette(faction: string, materials: Record<string, string>): void {
        if (Object.keys(materials).length) this.palettes[faction] = { ...materials };
        else delete this.palettes[faction];
        this.version++;
    }

    /** The pattern and symbol of each material as they apply: the class's fields over the faction's over the defaults. */
    private textureSettings(entry: ShipModelEntry, faction: string | undefined): Pick<ModelSettings, 'camo' | 'decal' | 'text'> {
        const factionCamo = this.factionCamo(faction), factionDecals = this.factionDecals(faction);
        const camo: Record<string, CamoSettings> = {}, decal: Record<string, DecalSettings | null> = {};
        for (const name of new Set([...Object.keys(factionCamo), ...Object.keys(entry.camo ?? {})])) {
            camo[name] = resolveCamo(factionCamo[name], entry.camo?.[name]);
        }
        for (const name of new Set([...Object.keys(factionDecals), ...Object.keys(entry.decal ?? {})])) {
            decal[name] = resolveDecal(factionDecals[name], entry.decal?.[name]);
        }
        const factionTexts = this.factionTexts(faction), text: Record<string, TextSettings | null> = {};
        for (const name of new Set([...Object.keys(factionTexts), ...Object.keys(entry.text ?? {})])) {
            text[name] = resolveText(factionTexts[name], entry.text?.[name]);
        }
        return { camo, decal, text };
    }

    /** The pearl materials as they apply (the class's fields over the faction's over the defaults), only those on. */
    private pearlSettings(entry: ShipModelEntry, faction: string | undefined): Record<string, PearlSettings> {
        const factionPearls = this.factionPearls(faction), pearl: Record<string, PearlSettings> = {};
        for (const name of new Set([...Object.keys(factionPearls), ...Object.keys(entry.pearl ?? {})])) {
            const settings = resolvePearl(factionPearls[name], entry.pearl?.[name]);
            if (settings) pearl[name] = settings;
        }
        return pearl;
    }

    /** A faction's pearl fields (a copy), by material name; none: {}. */
    factionPearls(faction: string | undefined): Record<string, PearlOverrides> {
        return structuredClone(faction ? this.factionPearlSets[faction] ?? {} : {});
    }

    /** The showcase's change to a faction's pearl fields for a material (null or empty: none). */
    setFactionPearl(faction: string, material: string, settings: PearlOverrides | null): void {
        const pearls = this.factionPearls(faction);
        if (settings && Object.keys(settings).length) pearls[material] = structuredClone(settings);
        else delete pearls[material];
        if (Object.keys(pearls).length) this.factionPearlSets[faction] = pearls;
        else delete this.factionPearlSets[faction];
        this.version++;
    }

    /** A faction's player-editable marks (a copy); none: {}. */
    factionPlayer(faction: string | undefined): PlayerEditable {
        return structuredClone(faction ? this.factionPlayers[faction] ?? {} : {});
    }

    /** The showcase's change to a faction's player-editable marks (playerEditable.ts withPlayerMark). */
    setFactionPlayer(faction: string, marks: PlayerEditable): void {
        if (marks.materials || marks.decal) this.factionPlayers[faction] = structuredClone(marks);
        else delete this.factionPlayers[faction];
        this.version++;
    }

    /** A faction's text fields (a copy), by material name; none: {}. */
    factionTexts(faction: string | undefined): Record<string, TextOverrides> {
        return structuredClone(faction ? this.factionTextSets[faction] ?? {} : {});
    }

    /** The showcase's change to a faction's text fields for a material (null or empty: none). */
    setFactionText(faction: string, material: string, settings: TextOverrides | null): void {
        const texts = this.factionTexts(faction);
        if (settings && Object.keys(settings).length) texts[material] = { ...settings };
        else delete texts[material];
        if (Object.keys(texts).length) this.factionTextSets[faction] = texts;
        else delete this.factionTextSets[faction];
        this.version++;
    }

    /** A faction's pattern fields (a copy), by material name; none: {}. */
    factionCamo(faction: string | undefined): Record<string, CamoOverrides> {
        return structuredClone(faction ? this.factionCamos[faction] ?? {} : {});
    }

    /** A faction's symbol fields (a copy), by material name; none: {}. */
    factionDecals(faction: string | undefined): Record<string, DecalOverrides> {
        return structuredClone(faction ? this.factionDecalSets[faction] ?? {} : {});
    }

    /** The showcase's change to a faction's symbol default for a material (null: none). */
    setFactionDecal(faction: string, material: string, settings: DecalOverrides | null): void {
        const decals = this.factionDecals(faction);
        if (settings && Object.keys(settings).length) decals[material] = { ...settings };
        else delete decals[material];
        if (Object.keys(decals).length) this.factionDecalSets[faction] = decals;
        else delete this.factionDecalSets[faction];
        this.version++;
    }

    /** The showcase's change to a faction's camo default for a material (null: none). */
    setFactionCamo(faction: string, material: string, settings: CamoOverrides | null): void {
        const camo = this.factionCamo(faction);
        if (settings && Object.keys(settings).length) camo[material] = { ...settings };
        else delete camo[material];
        if (Object.keys(camo).length) this.factionCamos[faction] = camo;
        else delete this.factionCamos[faction];
        this.version++;
    }

    /** Where a system sits on the class's model ([x, y, z], model frame), or null: not set, no model. */
    systemPosition(phpclass: string | undefined, systemId: number | string): [number, number, number] | null {
        const at = phpclass ? this.entries?.[phpclass]?.systems?.[String(systemId)] : undefined;
        return at ? [at[0], at[1], at[2]] : null;
    }

    /** How the class's fighters fly out of its hangars: its own settings over the defaults. */
    launchSettings(phpclass: string | undefined): LaunchSettings {
        return { ...this.defaultLaunch(), ...(phpclass ? this.entries?.[phpclass]?.launch : undefined) };
    }

    /** The launch defaults: the code's, over which the file's. */
    defaultLaunch(): LaunchSettings {
        return { ...DEFAULT_LAUNCH, ...this.launchDefaults };
    }

    /** The editor's change to the defaults (only what differs from the code's is kept). */
    setDefaultLaunch(launch: Partial<LaunchSettings>): void {
        this.launchDefaults = { ...launch };
    }

    /** How the class's fighters fly back into its hangars (docking): its own settings over the defaults. */
    dockSettings(phpclass: string | undefined): LaunchSettings {
        return { ...this.defaultDock(), ...(phpclass ? this.entries?.[phpclass]?.dock : undefined) };
    }

    /** The docking defaults: the code's, over which the file's. */
    defaultDock(): LaunchSettings {
        return { ...DEFAULT_DOCK, ...this.dockDefaults };
    }

    setDefaultDock(dock: Partial<LaunchSettings>): void {
        this.dockDefaults = { ...dock };
    }

    /** The launch's or the docking's (pathSettings / defaultPath / setDefaultPath: by HangarPath). */
    pathSettings(path: HangarPath, phpclass: string | undefined): LaunchSettings {
        return path === 'dock' ? this.dockSettings(phpclass) : this.launchSettings(phpclass);
    }

    defaultPath(path: HangarPath): LaunchSettings {
        return path === 'dock' ? this.defaultDock() : this.defaultLaunch();
    }

    setDefaultPath(path: HangarPath, settings: Partial<LaunchSettings>): void {
        if (path === 'dock') this.setDefaultDock(settings);
        else this.setDefaultLaunch(settings);
    }

    /** A copy of the class's entry, as the file has it (with what this file does not know). */
    entry(phpclass: string): ShipModelEntry | null {
        const entry = this.entries?.[phpclass];
        return entry ? structuredClone(entry) : null;
    }

    /** The editor's change: a class's entry (null: no model, the image is drawn). */
    set(phpclass: string, entry: ShipModelEntry | null): void {
        this.entries ??= {};
        if (entry) this.entries[phpclass] = structuredClone(entry);
        else delete this.entries[phpclass];
        this.version++;
    }

    /** Replaces every entry (tests; a page that has the file already). */
    setAll(entries: Record<string, ShipModelEntry>): void {
        this.entries = parseCatalog(entries);
        this.loading = Promise.resolve();
        this.version++;
    }
}

/** The page's catalog: the game's 3D view and the ship editor read (and the editor changes) this one. */
export const shipModelCatalog = new ShipModelCatalog();
