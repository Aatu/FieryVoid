// 3D view: a model's material colours, set in the ship editor and kept in a JSON file next to the
// model (img/3d/narn/gquan.glb → img/3d/narn/gquan.json):
//
//     { "materials": { "Material.003": "#8a1a1a" } }
//
// When a model loads, each material named in the file takes that colour as its base colour (glTF's
// baseColorFactor; under a texture with see-through parts it is what shows there, TEXTURE_OVER_BASE
// in modelCavity.ts). A material the file does not name, or a model without a file, keeps the .glb's
// own colour. The editor saves only colours that differ from the .glb's, so a re-exported model's new
// colours still come through where nothing was changed.
//
// Colours are sRGB hex, as a colour picker gives them; three turns them into its linear working colours.
// The clones of a model share its materials, so this colours every ship with that model alike (a
// per-player colour would give each ship materials of its own).
import type { Color, Material, Mesh, Object3D } from 'three';

export interface ModelColours { materials: Record<string, string> }

/** A material with a base colour (the .glb's materials all have one). */
export type ColouredMaterial = Material & { color: Color };

const HEX = /^#[0-9a-f]{6}$/i;

/** The colour file of a model: its path with .json for .glb. */
export function coloursPath(modelPath: string): string {
    return modelPath.replace(/\.glb$/i, '') + '.json';
}

/** The file's colours, keeping only well-formed entries (anything else: none). */
export function parseColours(json: unknown): ModelColours {
    const materials: Record<string, string> = {};
    const given = (json as { materials?: unknown } | null)?.materials;
    if (given && typeof given === 'object' && !Array.isArray(given)) {
        for (const [name, colour] of Object.entries(given)) {
            if (typeof colour === 'string' && HEX.test(colour)) materials[name] = colour.toLowerCase();
        }
    }
    return { materials };
}

/** Fetches a model's colour file; null if there is none (or it cannot be read). */
export async function fetchModelColours(modelPath: string, fetcher: typeof fetch = fetch): Promise<ModelColours | null> {
    try {
        // revalidated every time, so a colour saved in the editor shows on the next load
        const response = await fetcher(coloursPath(modelPath), { cache: 'no-cache' });
        if (!response.ok) return null;
        return parseColours(await response.json());
    } catch {
        return null;
    }
}

/** The model's materials that have a base colour, each once, in the order the model has them. */
export function modelMaterials(model: Object3D): ColouredMaterial[] {
    const found: ColouredMaterial[] = [];
    model.traverse((object) => {
        const material = (object as Mesh).material as Material | Material[] | undefined;
        for (const m of Array.isArray(material) ? material : material ? [material] : []) {
            if ((m as Partial<ColouredMaterial>).color?.isColor && !found.includes(m as ColouredMaterial)) found.push(m as ColouredMaterial);
        }
    });
    return found;
}

/** A material's base colour as sRGB hex ('#rrggbb'). */
export function colourOf(material: ColouredMaterial): string {
    return '#' + material.color.getHexString();
}

/** The .glb's own colour of a material (recorded by applyColours before any change). */
export function defaultColourOf(material: ColouredMaterial): string {
    return (material.userData.defaultColour as string | undefined) ?? colourOf(material);
}

/** Gives the model's materials the file's colours; the rest keep the .glb's. Records the .glb's first. */
export function applyColours(model: Object3D, colours: ModelColours | null): void {
    for (const material of modelMaterials(model)) {
        material.userData.defaultColour ??= colourOf(material);
        const colour = colours?.materials[material.name];
        if (colour) material.color.set(colour);
    }
}

/** What the editor saves: the colours that differ from the .glb's, by material name. */
export function changedColours(model: Object3D): ModelColours {
    const materials: Record<string, string> = {};
    for (const material of modelMaterials(model)) {
        const colour = colourOf(material);
        if (material.name && colour !== defaultColourOf(material)) materials[material.name] = colour;
    }
    return { materials };
}
