// Ship editor: the shown ship class's model, scale, height and spin (its entry in img/3d/ships.json,
// renderer/shipModelCatalog.ts), and Save for the entry, its material colours (materialColours.ts)
// included. A change shows at once: the page's catalog is what the editor's 3D view draws from.
//
// Saving needs the server's shipEditorSave flag (docker/php/varconfig.php: a local server only, as it
// writes into the public folder); without it the page has no Save button.
import type { Object3D } from 'three';
import { DEFAULT_MODEL_HEIGHT, DEFAULT_MODEL_SCALE, MAX_SPIN_RPM, type ShipModelCatalog, type ShipModelEntry, type SpinAxis } from '../renderer/shipModelCatalog';

/** A new spin's axis and speed: Y is a Blender model's length (its nose is +Y), and a slow turn. */
export const DEFAULT_SPIN_AXIS: SpinAxis = 'y';
export const DEFAULT_SPIN_RPM = 2;

/** The model's named parts a spin can turn (the .glb's objects, the file's root left out), each once. */
export function spinParts(model: Object3D | null): string[] {
    const names: string[] = [];
    model?.traverse((object) => {
        if (object !== model && object.name && object.name !== 'systemMarker' && !names.includes(object.name)) names.push(object.name);
    });
    return names;
}

export interface SaveResult { ok: boolean; message: string }
export type SaveShip = (phpclass: string, entry: ShipModelEntry | null) => Promise<SaveResult>;

/** Sends a class's entry to shipEditorSave.php, which writes it into img/3d/ships.json. */
export const postShip: SaveShip = async (phpclass, entry) => {
    try {
        const response = await fetch('shipEditorSave.php', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phpclass, model: entry?.model ?? null, scale: entry?.scale, height: entry?.height, materials: entry?.materials ?? {}, spin: entry?.spin ?? null, systems: entry?.systems ?? {}, camo: entry?.camo ?? null, decal: entry?.decal ?? null, text: entry?.text ?? null, pearl: entry?.pearl ?? null, player: entry?.player ?? null, launch: entry?.launch ?? null, dock: entry?.dock ?? null })
        });
        const body = await response.json().catch(() => ({})) as { error?: string; file?: string };
        if (!response.ok) return { ok: false, message: body.error ?? `Not saved (${response.status})` };
        return { ok: true, message: `Saved to ${body.file ?? 'img/3d/ships.json'}` };
    } catch (error) {
        return { ok: false, message: 'Not saved: ' + String(error) };
    }
};

/** The model panel's options: the .gltf files under img/3d (shipEditor.php), and the class's own if it is not among them. */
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
    const spinNode = $('seSpinNode') as HTMLSelectElement;
    const spinAxis = $('seSpinAxis') as HTMLSelectElement;
    const spinRpm = $('seSpinRpm') as HTMLInputElement;
    /** The shown model's parts (setModel; none until it is loaded). */
    let parts: string[] = [];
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
        fillSpin(entry);
    };

    const fillSpin = (entry: ShipModelEntry | null) => {
        const spin = entry?.spin;
        spinNode.textContent = '';
        spinNode.append(new Option('None', ''));
        // the entry's part even before the model is in (or if the model has no such part)
        for (const part of spin && !parts.includes(spin.node) ? [spin.node, ...parts] : parts) spinNode.append(new Option(part, part));
        spinNode.value = spin?.node ?? '';
        spinAxis.value = spin?.axis ?? DEFAULT_SPIN_AXIS;
        spinRpm.value = String(spin?.rpm ?? DEFAULT_SPIN_RPM);
        spinNode.disabled = !entry;
        spinAxis.disabled = spinRpm.disabled = !entry || !spin;
    };

    /** The shown model (null: none yet): its parts fill the spin list. */
    const setModel = (model: Object3D | null) => {
        parts = spinParts(model);
        fillSpin(phpclass ? catalog.entry(phpclass) : null);
    };

    const setShip = (shown: string | null) => {
        phpclass = shown;
        parts = []; // the new ship's model reports its own (setModel)
        panel.hidden = !shown;
        saved = JSON.stringify(shown ? catalog.entry(shown) : null);
        setStatus('');
        fill();
    };

    /** The inputs into the catalog; a scale, height or rpm half typed (not a number, scale not above 0) waits. */
    const change = () => {
        if (!phpclass) return;
        const scale = Number(scaleInput.value), height = Number(heightInput.value);
        // (an empty scale reads as 0, an empty height as 0 too, hence its own check)
        if (select.value && (!Number.isFinite(scale) || scale <= 0 || heightInput.value.trim() === '' || !Number.isFinite(height))) return;
        const rpm = Number(spinRpm.value);
        if (spinNode.value && (spinRpm.value.trim() === '' || !Number.isFinite(rpm) || Math.abs(rpm) > MAX_SPIN_RPM)) return;
        const old = catalog.entry(phpclass);
        // another model has other materials and parts: its colours start from the .glb's, and it spins nothing
        const otherModel = Boolean(old && old.model !== select.value);
        if (old && otherModel) { delete old.materials; delete old.spin; }
        const entry: ShipModelEntry | null = select.value ? { ...old, model: select.value, scale, height } : null;
        if (entry && spinNode.value && !otherModel) entry.spin = { node: spinNode.value, axis: spinAxis.value as SpinAxis, rpm };
        else if (entry) delete entry.spin;
        catalog.set(phpclass, entry);
        scaleInput.disabled = heightInput.disabled = !select.value;
        if (otherModel) fillSpin(entry);
        spinNode.disabled = !select.value;
        spinAxis.disabled = spinRpm.disabled = !entry?.spin;
        setStatus('Not saved');
        options.onChange?.();
        view.requestRender();
    };
    select.addEventListener('change', change);
    scaleInput.addEventListener('input', change);
    heightInput.addEventListener('input', change);
    spinNode.addEventListener('change', change);
    spinAxis.addEventListener('change', change);
    spinRpm.addEventListener('input', change);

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

    /** The entry changed elsewhere (system positions): Save has something to write. */
    const changed = () => { if (phpclass) setStatus('Not saved'); };

    return { setShip, save, setColours, setModel, changed };
}
