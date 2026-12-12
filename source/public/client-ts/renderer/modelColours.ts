// 3D view: a model's material colours. They are part of the ship class's entry in img/3d/ships.json
// (shipModelCatalog.ts), set in the ship editor:
//
//     "Gquan": { "model": "img/3d/narn/gquan.glb", ..., "materials": { "Material.003": "#941100" } }
//
// Each material named there takes that colour as its base colour (glTF's baseColorFactor; under a
// texture with see-through parts it is what shows there, TEXTURE_OVER_BASE in modelCavity.ts). A
// material the entry does not name takes its faction's palette colour (ships.json "_factions", set in the
// showcase: editor/factionPalette.ts), else keeps the model's own. So a ship's colour is, in order: its
// class's, its faction's, the model's. The editor saves a class only the colours that differ from that
// default (the faction's, else the model's), so a re-exported model's new colours still come through
// where nothing was changed, and a faction's change reaches every class that does not set its own.
//
// Colours are sRGB hex, as a colour picker gives them; three turns them into its linear working colours.
// Classes sharing a model may colour it differently, so each class's ships draw a copy of the model
// with materials of its own (ownMaterials; ShipModels3D keeps one copy per model and colours).
import type { Color, Material, Mesh, Object3D } from 'three';

export interface ModelColours { materials: Record<string, string> }

/** A material with a base colour (the .glb's materials all have one). */
export type ColouredMaterial = Material & { color: Color };

const HEX = /^#[0-9a-f]{6}$/i;

/** The well-formed colours of an entry's materials (anything else: none). */
export function parseColours(given: unknown): Record<string, string> {
    const materials: Record<string, string> = {};
    if (given && typeof given === 'object' && !Array.isArray(given)) {
        for (const [name, colour] of Object.entries(given)) {
            if (typeof colour === 'string' && HEX.test(colour)) materials[name] = colour.toLowerCase();
        }
    }
    return materials;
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

/**
 * A copy of a model (sharing its geometry) whose materials are copies too, so they can be coloured
 * without touching the original's; meshes that shared a material still share its copy.
 */
export function ownMaterials(model: Object3D): Object3D {
    const copy = model.clone(true);
    const copies = new Map<Material, Material>();
    const own = (m: Material) => {
        let mine = copies.get(m);
        if (!mine) copies.set(m, mine = m.clone());
        return mine;
    };
    copy.traverse((object) => {
        const mesh = object as Mesh;
        if (!mesh.isMesh) return;
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map(own) : own(mesh.material);
    });
    return copy;
}

/** A material's base colour as sRGB hex ('#rrggbb'). */
export function colourOf(material: ColouredMaterial): string {
    return '#' + material.color.getHexString();
}

/** A material's colour without its class's own: its faction's, else the model's (recorded by applyColours). */
export function defaultColourOf(material: ColouredMaterial): string {
    return (material.userData.defaultColour as string | undefined) ?? colourOf(material);
}

/** The model file's own colour of a material (recorded by applyColours before any change). */
export function modelColourOf(material: ColouredMaterial): string {
    return (material.userData.modelColour as string | undefined) ?? colourOf(material);
}

/**
 * Gives the model's materials their colours: the class's own (materials) where it names one, else the faction's
 * (palette), else the model's. Records the model's colour first (modelColour), the default under the class's own
 * (defaultColour: the faction's, else the model's) and the class's own (ownColour; repaint keeps it).
 */
export function applyColours(model: Object3D, materials: Record<string, string> | null | undefined, palette?: Record<string, string> | null): void {
    for (const material of modelMaterials(model)) {
        material.userData.modelColour ??= colourOf(material);
        const own = materials?.[material.name];
        const base = palette?.[material.name] ?? material.userData.modelColour as string;
        material.userData.defaultColour = base;
        if (own) material.userData.ownColour = own;
        else delete material.userData.ownColour;
        material.color.set(own ?? base);
    }
}

/**
 * A faction's palette changed (the showcase): every model material under root that applyColours coloured takes the
 * new default, unless its class sets its own colour.
 */
export function repaint(root: Object3D, palette: Record<string, string>): void {
    for (const material of modelMaterials(root)) {
        if (material.userData.modelColour === undefined) continue;
        const base = palette[material.name] ?? material.userData.modelColour as string;
        material.userData.defaultColour = base;
        material.color.set((material.userData.ownColour as string | undefined) ?? base);
    }
}

/** What the editor saves for a class: the colours that differ from the default (the faction's, else the model's), by material name. */
export function changedColours(model: Object3D): Record<string, string> {
    const materials: Record<string, string> = {};
    for (const material of modelMaterials(model)) {
        const colour = colourOf(material);
        if (material.name && colour !== defaultColourOf(material)) materials[material.name] = colour;
    }
    return materials;
}
