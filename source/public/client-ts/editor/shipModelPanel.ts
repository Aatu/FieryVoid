// Ship editor: the shown ship class's model, scale and height (its entry in img/3d/ships.json,
// renderer/shipModelCatalog.ts), and Save for the entry, its material colours (materialColours.ts)
// included. A change shows at once: the page's catalog is what the editor's 3D view draws from.
//
// Saving needs the server's shipEditorSave flag (docker/php/varconfig.php: a local server only, as it
// writes into the public folder); without it the page has no Save button.
import { DEFAULT_MODEL_HEIGHT, DEFAULT_MODEL_SCALE, type ShipModelCatalog, type ShipModelEntry } from '../renderer/shipModelCatalog';

export interface SaveResult { ok: boolean; message: string }
export type SaveShip = (phpclass: string, entry: ShipModelEntry | null) => Promise<SaveResult>;

/** Sends a class's entry to shipEditorSave.php, which writes it into img/3d/ships.json. */
export const postShip: SaveShip = async (phpclass, entry) => {
    try {
        const response = await fetch('shipEditorSave.php', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phpclass, model: entry?.model ?? null, scale: entry?.scale, height: entry?.height, materials: entry?.materials ?? {} })
        });
        const body = await response.json().catch(() => ({})) as { error?: string; file?: string };
        if (!response.ok) return { ok: false, message: body.error ?? `Not saved (${response.status})` };
        return { ok: true, message: `Saved to ${body.file ?? 'img/3d/ships.json'}` };
    } catch (error) {
        return { ok: false, message: 'Not saved: ' + String(error) };
    }
};

/** The model panel's options: the .glb files under img/3d, and the class's own if it is not among them. */
export function modelOptions(models: readonly string[], current: string | null): string[] {
    const list = [...new Set(models)].sort();
    if (current && !list.includes(current)) list.unshift(current);
    return list;
}

/**
 * The panel (#seModel). setShip shows a class's entry (null: no ship, the panel hides). onChange: the
 * entry changed (the ship list's 3D tags follow it). setColours: the material list's picked colours.
 */
export function editShipModel(options: {
    view: { requestRender(): void };
    catalog: ShipModelCatalog;
    canSave: boolean;
    models: readonly string[];
    onChange?: () => void;
    saveShip?: SaveShip;
}) {
    const { view, catalog, canSave, models } = options;
    const saveShip = options.saveShip ?? postShip;
    const $ = (id: string) => document.getElementById(id)!;
    const panel = $('seModel');
    const select = $('seModelPath') as HTMLSelectElement;
    const scaleInput = $('seModelScale') as HTMLInputElement;
    const heightInput = $('seModelHeight') as HTMLInputElement;
    const saveButton = $('seSave') as HTMLButtonElement;
    const status = $('seSaveStatus');
    let phpclass: string | null = null;
    /** The class's entry as the file has it: what Save compares with. */
    let saved = 'null';

    saveButton.hidden = !canSave;
    const setStatus = (text: string, error = false) => {
        status.textContent = text;
        status.classList.toggle('is-error', error);
    };

    const fill = () => {
        const entry = phpclass ? catalog.entry(phpclass) : null;
        select.textContent = '';
        select.append(new Option('None: the ship\'s image', ''));
        for (const model of modelOptions(models, entry?.model ?? null)) select.append(new Option(model, model));
        select.value = entry?.model ?? '';
        scaleInput.value = String(entry?.scale ?? DEFAULT_MODEL_SCALE);
        heightInput.value = String(entry?.height ?? DEFAULT_MODEL_HEIGHT);
        scaleInput.disabled = heightInput.disabled = !entry;
    };

    const setShip = (shown: string | null) => {
        phpclass = shown;
        panel.hidden = !shown;
        saved = JSON.stringify(shown ? catalog.entry(shown) : null);
        setStatus('');
        fill();
    };

    /** The inputs into the catalog; a scale or height half typed (not a number, scale not above 0) waits. */
    const change = () => {
        if (!phpclass) return;
        const scale = Number(scaleInput.value), height = Number(heightInput.value);
        // (an empty scale reads as 0, an empty height as 0 too, hence its own check)
        if (select.value && (!Number.isFinite(scale) || scale <= 0 || heightInput.value.trim() === '' || !Number.isFinite(height))) return;
        const old = catalog.entry(phpclass);
        // another model has other materials: its colours start from the .glb's
        if (old && old.model !== select.value) delete old.materials;
        catalog.set(phpclass, select.value ? { ...old, model: select.value, scale, height } : null);
        scaleInput.disabled = heightInput.disabled = !select.value;
        setStatus('Not saved');
        options.onChange?.();
        view.requestRender();
    };
    select.addEventListener('change', change);
    scaleInput.addEventListener('input', change);
    heightInput.addEventListener('input', change);

    /** The material list's colours (those differing from the .glb's) into the class's entry. */
    const setColours = (materials: Record<string, string>) => {
        const entry = phpclass ? catalog.entry(phpclass) : null;
        if (!phpclass || !entry) return;
        if (Object.keys(materials).length) entry.materials = { ...materials };
        else delete entry.materials;
        catalog.set(phpclass, entry);
        setStatus('Not saved');
    };

    const save = async () => {
        if (!phpclass) return;
        const shown = phpclass;
        const entry = catalog.entry(shown);
        if (JSON.stringify(entry) === saved) {
            setStatus('Nothing to save');
            return;
        }
        saveButton.disabled = true;
        setStatus('Saving…');
        const result = await saveShip(shown, entry);
        if (result.ok) saved = JSON.stringify(entry);
        saveButton.disabled = false;
        setStatus(result.message, !result.ok);
    };
    saveButton.addEventListener('click', () => { void save(); });

    return { setShip, save, setColours };
}
