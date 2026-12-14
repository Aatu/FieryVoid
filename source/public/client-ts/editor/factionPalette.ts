// Ship editor's showcase: the faction's palette (img/3d/ships.json "_factions", renderer/shipModelCatalog.ts). Every
// named material of the faction's models, once, with a colour: the faction's default for it. A ship's material takes,
// in order, its class's own colour (the editor's material list), the faction's, the model's (modelColours.ts). A change
// shows at once on every showcased ship that has no colour of its own for that material; Save writes the palette.
import { resolveText, type TextOverrides } from '../renderer/modelText';
import type { Object3D } from 'three';
import { modelColourOf, modelMaterials, repaint } from '../renderer/modelColours';
import type { ShipModelCatalog } from '../renderer/shipModelCatalog';
import type { SaveResult } from './shipModelPanel';
import { materialWindow } from './materialWindow';
import { colourSwatch, playerSummaryButton, playerToggleOf, type MaterialColour } from './materialColours';
import type { PlayerEditable } from '../renderer/playerEditable';
import { camoActive, resolveCamo, type CamoOverrides } from '../renderer/modelCamo';
import { resolveDecal, type DecalOverrides } from '../renderer/modelDecal';
import { resolvePearl, type PearlOverrides } from '../renderer/modelPearl';

/** A material of the faction's models: its name, the model's own colour (the first model's), the classes giving their own. */
export interface PaletteMaterial { name: string; modelColour: string; ownBy: string[]; hasTexture: boolean }

/**
 * The named materials of the models under root, each once in name order: the model file's own colour (of the
 * first found), and the showcased classes (shipClasses: phpclass to name) whose entries set their own colour for it.
 */
export function paletteMaterials(root: Object3D, catalog: ShipModelCatalog, shipClasses: ReadonlyMap<string, string>): PaletteMaterial[] {
    const found = new Map<string, PaletteMaterial>();
    for (const material of modelMaterials(root)) {
        if (!material.name || material.userData.modelColour === undefined || found.has(material.name)) continue;
        found.set(material.name, { name: material.name, modelColour: modelColourOf(material), ownBy: [], hasTexture: Boolean((material as { map?: unknown }).map) });
    }
    for (const [phpclass, name] of shipClasses) {
        for (const material of Object.keys(catalog.entry(phpclass)?.materials ?? {})) found.get(material)?.ownBy.push(name);
    }
    return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** A palette as text, for comparing (the colours' order not counting). */
const asText = (palette: Record<string, string>, camo: Record<string, CamoOverrides> = {}) =>
    JSON.stringify([Object.entries(palette).sort(), Object.entries(camo).sort(([a], [b]) => a.localeCompare(b))]);

/** Sends a faction's palette and camo defaults to shipEditorSave.php, which writes them into img/3d/ships.json. */
export async function postPalette(faction: string, palette: Record<string, string>, camo: Record<string, CamoOverrides> = {},
    decal: Record<string, DecalOverrides> = {}, player: PlayerEditable = {}, text: Record<string, TextOverrides> = {},
    pearl: Record<string, PearlOverrides> = {}): Promise<SaveResult> {
    try {
        const response = await fetch('shipEditorSave.php', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ faction, palette, camo, decal, player, text, pearl })
        });
        const body = await response.json().catch(() => ({})) as { error?: string; file?: string };
        if (!response.ok) return { ok: false, message: body.error ?? `Not saved (${response.status})` };
        return { ok: true, message: `Saved to ${body.file ?? 'img/3d/ships.json'}` };
    } catch (error) {
        return { ok: false, message: 'Not saved: ' + String(error) };
    }
}

/**
 * The palette panel (#sePalette). setModels: the showcase's models are all in (root: what they hang under), the
 * list is built from their materials; again after the scene is rebuilt.
 */
export function editPalette(options: {
    faction: string;
    catalog: ShipModelCatalog;
    view: { requestRender(): void };
    canSave: boolean;
    shipClasses: ReadonlyMap<string, string>;
    save?: typeof postPalette;
}) {
    const { faction, catalog, view, canSave, shipClasses } = options;
    const save = options.save ?? postPalette;
    const $ = (id: string) => document.getElementById(id)!;
    const panel = $('sePalette');
    const list = $('sePaletteList');
    const status = $('sePaletteStatus');
    const saveButton = $('sePaletteSave') as HTMLButtonElement;
    saveButton.hidden = !canSave;
    let root: Object3D | null = null;
    const state = () => asText(catalog.palette(faction), catalog.factionCamo(faction)) + JSON.stringify(Object.entries(catalog.factionDecals(faction)).sort(([a], [b]) => a.localeCompare(b)))
        + JSON.stringify(catalog.factionPlayer(faction)) + JSON.stringify(catalog.factionTexts(faction)) + JSON.stringify(catalog.factionPearls(faction));
    /** A material's tag in the list: what the faction sets on it. */
    const tagText = (name: string) => [camoActive(resolveCamo(catalog.factionCamo(faction)[name])) ? 'pattern' : '', resolveDecal(catalog.factionDecals(faction)[name]) ? 'symbol' : '', resolveText(catalog.factionTexts(faction)[name]) ? 'text' : '',
        resolvePearl(undefined, catalog.factionPearls(faction)[name]) ? 'pearl' : ''].filter(Boolean).join(' ');
    let saved = state();
    const materialEditor = materialWindow();

    const setStatus = (text: string, error = false) => {
        status.textContent = text;
        status.classList.toggle('is-error', error);
    };

    const change = (name: string, colour: string | null) => {
        const palette = catalog.palette(faction);
        if (colour) palette[name] = colour;
        else delete palette[name];
        catalog.setPalette(faction, palette);
        if (root) repaint(root, palette);
        setStatus(state() === saved ? '' : 'Not saved');
        view.requestRender();
    };

    // the faction's player-editable marks (playerEditable.ts): a material's colour, its symbol's fields
    const playerToggle = playerToggleOf(() => catalog.factionPlayer(faction), (marks) => {
        catalog.setFactionPlayer(faction, marks);
        setStatus(state() === saved ? '' : 'Not saved');
    });

    /** A material's window: the faction's camo for it. */
    const openMaterial = (material: PaletteMaterial, tag: HTMLElement, colour: MaterialColour, refreshRow: () => void) => {
        materialEditor.open({
            colour,
            playerChanged: refreshRow,
            name: material.name,
            hasTexture: material.hasTexture,
            own: {
                camo: catalog.factionCamo(faction)[material.name] ?? {},
                decal: catalog.factionDecals(faction)[material.name] ?? {},
                text: catalog.factionTexts(faction)[material.name] ?? {},
                pearl: catalog.factionPearls(faction)[material.name] ?? {}
            },
            under: { camo: {}, decal: {}, text: {}, pearl: {} },
            underName: 'the default',
            player: playerToggle,
            change: (settings) => {
                catalog.setFactionCamo(faction, material.name, settings.camo);
                catalog.setFactionDecal(faction, material.name, settings.decal);
                catalog.setFactionText(faction, material.name, settings.text);
                catalog.setFactionPearl(faction, material.name, settings.pearl);
                tag.textContent = tagText(material.name);
                setStatus(state() === saved ? '' : 'Not saved');
                view.requestRender();
            },
            help: 'The faction\'s settings: every ship of it takes each field it does not set itself (the ship editor\'s material window). Saved with the faction colours\' Save.'
        });
    };

    const rowFor = (material: PaletteMaterial) => {
        const row = document.createElement('div');
        row.className = 'se-material';
        const name = document.createElement('span');
        name.className = 'se-material-name';
        name.textContent = material.name;
        name.title = material.ownBy.length
            ? `${material.name}\nOwn colour (the faction's not used): ${material.ownBy.join(', ')}`
            : material.name;
        if (material.ownBy.length) name.textContent += ` (${material.ownBy.length} own)`;
        const tag = Object.assign(document.createElement('span'), { className: 'se-camo-tag', textContent: tagText(material.name) });
        name.append(tag);
        name.classList.add('is-link');
        name.title += '\nClick: its colour, pattern and symbol';
        // the faction's colour (none: each model's own), edited in the material's window
        const colour: MaterialColour = {
            value: () => catalog.palette(faction)[material.name] ?? material.modelColour,
            own: () => Boolean(catalog.palette(faction)[material.name]),
            set: (value) => { change(material.name, value); refresh(); }
        };
        const summary = playerSummaryButton(material.name, {
            ...playerToggle,
            // disallowing here: an open window shows it
            toggle: (name, field) => { playerToggle.toggle(name, field); materialEditor.refresh(); }
        });
        const open = () => openMaterial(material, tag, colour, refresh);
        const swatch = colourSwatch(open);
        name.addEventListener('click', open);
        const refresh = () => {
            swatch.show(colour.value());
            row.classList.toggle('is-set', colour.own());
            summary.refresh();
        };
        refresh();
        row.append(swatch, name, summary);
        return row;
    };

    const setModels = (models: Object3D | null) => {
        root = models;
        list.textContent = '';
        const materials = models ? paletteMaterials(models, catalog, shipClasses) : [];
        panel.hidden = !materials.length;
        for (const material of materials) list.append(rowFor(material));
    };

    saveButton.addEventListener('click', () => {
        void (async () => {
            const palette = catalog.palette(faction);
            const camo = catalog.factionCamo(faction);
            const decal = catalog.factionDecals(faction);
            if (state() === saved) return setStatus('Nothing to save');
            saveButton.disabled = true;
            setStatus('Saving…');
            const result = await save(faction, palette, camo, decal, catalog.factionPlayer(faction), catalog.factionTexts(faction), catalog.factionPearls(faction));
            if (result.ok) saved = state();
            saveButton.disabled = false;
            setStatus(result.message, !result.ok);
        })();
    });

    return { setModels };
}
