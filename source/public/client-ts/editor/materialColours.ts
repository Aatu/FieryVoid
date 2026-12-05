// Ship editor: the shown model's materials and their base colours (renderer/modelColours.ts). Each
// material gets a colour picker; a change shows at once, and Save writes the colours that differ
// from the .glb's to the model's colour file (shipEditorSave.php), which the game reads when it
// loads the model.
//
// Saving needs the server's shipEditorSave flag (varconfig.php: on for a local server only, as it
// writes into the public folder); without it the page has no Save button.
import type { Object3D } from 'three';
import {
    changedColours, colourOf, coloursPath, defaultColourOf, modelMaterials, type ColouredMaterial, type ModelColours
} from '../renderer/modelColours';

export interface SaveResult { ok: boolean; message: string }
export type SaveColours = (modelPath: string, colours: ModelColours) => Promise<SaveResult>;

/** Sends the colours to shipEditorSave.php, which writes them next to the model. */
export const postColours: SaveColours = async (modelPath, colours) => {
    try {
        const response = await fetch('shipEditorSave.php', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ modelPath, materials: colours.materials })
        });
        const body = await response.json().catch(() => ({})) as { error?: string; file?: string };
        if (!response.ok) return { ok: false, message: body.error ?? `Not saved (${response.status})` };
        return { ok: true, message: `Saved to ${body.file ?? coloursPath(modelPath)}` };
    } catch (error) {
        return { ok: false, message: 'Not saved: ' + String(error) };
    }
};

/**
 * The colours panel (#seMaterials). setModel is called with the shown ship's model once it is in
 * (null while none): the list is rebuilt, and colours changed but not saved are put back on it (a new
 * background rebuilds the scene and loads the model afresh). Another model drops them.
 */
export function editColours(view: { requestRender(): void }, canSave: boolean, save: SaveColours = postColours) {
    const $ = (id: string) => document.getElementById(id)!;
    const list = $('seMaterialList');
    const saveButton = $('seSave') as HTMLButtonElement;
    const status = $('seSaveStatus');
    let modelPath: string | null = null;
    let model: Object3D | null = null;
    /** Colours picked for the current model, by material name: survive a reload of the same model. */
    let edits = new Map<string, string>();

    saveButton.hidden = !canSave;
    const setStatus = (text: string, error = false) => {
        status.textContent = text;
        status.classList.toggle('is-error', error);
    };

    const pick = (material: ColouredMaterial, colour: string) => {
        material.color.set(colour);
        if (material.name) edits.set(material.name, colourOf(material));
        setStatus('Not saved');
        view.requestRender();
    };

    const rowFor = (material: ColouredMaterial) => {
        const row = document.createElement('div');
        row.className = 'se-material';
        const name = document.createElement('span');
        name.className = 'se-material-name';
        name.textContent = material.name || '(no name)';
        const input = document.createElement('input');
        input.type = 'color';
        input.value = colourOf(material);
        const reset = document.createElement('button');
        reset.type = 'button';
        reset.className = 'se-small';
        reset.textContent = 'Default';
        reset.title = `The model's own colour, ${defaultColourOf(material)}`;
        const refresh = () => { reset.disabled = colourOf(material) === defaultColourOf(material); };
        if (!material.name) {
            // the file keys colours by material name: name the material in Blender to colour it
            input.disabled = true;
            input.title = 'This material has no name in the .glb, so its colour cannot be saved.';
        }
        input.addEventListener('input', () => { pick(material, input.value); refresh(); });
        reset.addEventListener('click', () => {
            pick(material, defaultColourOf(material));
            input.value = colourOf(material);
            refresh();
        });
        refresh();
        row.append(input, name, reset);
        return row;
    };

    const setModel = (path: string | null, loaded: Object3D | null) => {
        if (path !== modelPath) {
            edits = new Map();
            setStatus('');
        }
        modelPath = path;
        model = loaded;
        $('seMaterials').hidden = !loaded;
        list.textContent = '';
        if (!loaded) return;
        for (const material of modelMaterials(loaded)) {
            const colour = material.name ? edits.get(material.name) : undefined;
            if (colour) material.color.set(colour);
            list.append(rowFor(material));
        }
        view.requestRender();
    };

    saveButton.addEventListener('click', async () => {
        if (!model || !modelPath) return;
        saveButton.disabled = true;
        setStatus('Saving…');
        const result = await save(modelPath, changedColours(model));
        saveButton.disabled = false;
        setStatus(result.message, !result.ok);
    });

    return { setModel, edits: () => new Map(edits) };
}
