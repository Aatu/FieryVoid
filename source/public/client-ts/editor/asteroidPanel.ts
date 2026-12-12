// Ship editor: the shown asteroid class's procedural look (#seAsteroids; renderer/asteroids3D.ts), shown with an
// asteroid class. The sliders show the class's look: its own settings (highlighted) over the default. A slider
// rebuilds the shown asteroid at once and makes that setting the class's own (until it matches the default again).
// - Save: the class's own settings into its img/3d/ships.json entry ("asteroids"; none: the entry's dropped).
// - Save default: the values shown become the default ("_default"'s "asteroids") and the class's own go.
// - Use default: drops the class's own (unsaved until Save). New rocks: the shown asteroid drawn anew (another
//   seed: in the game each asteroid's seed is its unit id).
import { ASTEROID_CLASSES, ASTEROID_LIMITS, asteroidLook, lookDiff, lookFor, setAsteroidLook, setClassLook, type AsteroidSettings } from '../renderer/asteroids3D';
import { DEFAULT_ENTRY } from '../renderer/shipModelCatalog';
import type { EditorShip, ShipEditorView } from './shipEditor';

const LABELS: Record<keyof typeof ASTEROID_LIMITS, string> = {
    bumps: 'Bumps', lumpiness: 'Lump scale', craters: 'Craters', craterSize: 'Crater size', craterDepth: 'Crater depth',
    rocks: 'Rock count', size: 'Rock size', elongation: 'Elongation', detail: 'Mesh detail', bodyHeight: 'Big height',
    grain: 'Grain', grainScale: 'Grain scale'
};

export const isAsteroidClass = (phpclass: string | undefined): boolean => !!phpclass && phpclass in ASTEROID_CLASSES;

/** Sends a class's (or the default's) look to shipEditorSave.php. */
async function postLook(phpclass: string, asteroids: Partial<AsteroidSettings> | null): Promise<{ ok: boolean; message: string }> {
    try {
        const response = await fetch('shipEditorSave.php', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phpclass, asteroids })
        });
        const body = await response.json().catch(() => ({})) as { error?: string; file?: string };
        return response.ok ? { ok: true, message: `Saved to ${body.file ?? 'img/3d/ships.json'}` } : { ok: false, message: body.error ?? `Not saved (${response.status})` };
    } catch (error) {
        return { ok: false, message: 'Not saved: ' + String(error) };
    }
}

export function editAsteroids(options: { view: Pick<ShipEditorView, 'requestRender' | 'shipIcon'>; canSave: boolean }) {
    const { view, canSave } = options;
    const $ = (id: string) => document.getElementById(id)!;
    const panel = $('seAsteroids');
    const fields = $('seAsteroidFields');
    const status = $('seAsteroidStatus');
    const save = $('seAsteroidSave') as HTMLButtonElement;
    const saveDefault = $('seAsteroidSaveDefault') as HTMLButtonElement;
    save.hidden = saveDefault.hidden = !canSave;
    let phpclass: string | null = null;

    const inputs = new Map<keyof AsteroidSettings, { label: HTMLLabelElement; input: HTMLInputElement; output?: HTMLOutputElement }>();

    const markOwn = () => {
        const own = phpclass ? asteroidLook.classes[phpclass] ?? {} : {};
        for (const [key, { label }] of inputs) label.classList.toggle('is-own', key in own);
    };
    const fill = () => {
        const look = lookFor(phpclass ?? undefined);
        for (const [key, { input, output }] of inputs) {
            input.value = String(look[key]);
            if (output) output.textContent = input.value;
        }
        markOwn();
    };

    /** The class's look with one setting changed: what differs from the default becomes its own. */
    const changed = (key: keyof AsteroidSettings, value: number | string) => {
        if (!phpclass) return;
        setClassLook(phpclass, lookDiff({ ...lookFor(phpclass), [key]: value }, asteroidLook.settings));
        status.textContent = '';
        markOwn();
        view.requestRender();
    };

    for (const [key, [min, max, step]] of Object.entries(ASTEROID_LIMITS) as [keyof typeof ASTEROID_LIMITS, [number, number, number]][]) {
        const label = document.createElement('label');
        const input = Object.assign(document.createElement('input'), { type: 'range', min: String(min), max: String(max), step: String(step) });
        const output = document.createElement('output');
        label.append(LABELS[key], input, output);
        input.addEventListener('input', () => {
            output.textContent = input.value;
            changed(key, Number(input.value));
        });
        fields.append(label);
        inputs.set(key, { label, input, output });
    }
    const colourLabel = document.createElement('label');
    const colour = Object.assign(document.createElement('input'), { type: 'color' });
    colourLabel.append('Colour', colour);
    colour.addEventListener('input', () => changed('colour', colour.value));
    fields.append(colourLabel);
    inputs.set('colour', { label: colourLabel, input: colour });

    $('seAsteroidReseed').addEventListener('click', () => {
        const ship = view.shipIcon?.ship as { id?: number } | undefined;
        if (ship) ship.id = 1 + Math.floor(Math.random() * 1e6);
        setAsteroidLook({}); // nothing changed: only rebuilds
        view.requestRender();
    });
    $('seAsteroidReset').addEventListener('click', () => {
        if (!phpclass) return;
        setClassLook(phpclass, null);
        status.textContent = '';
        fill();
        view.requestRender();
    });
    save.addEventListener('click', async () => {
        if (!phpclass) return;
        status.textContent = 'Saving...';
        const own = asteroidLook.classes[phpclass];
        status.textContent = (await postLook(phpclass, own && Object.keys(own).length ? own : null)).message;
    });
    saveDefault.addEventListener('click', async () => {
        if (!phpclass) return;
        const shown = phpclass;
        status.textContent = 'Saving...';
        const look = lookFor(shown);
        const saved = await postLook(DEFAULT_ENTRY, look);
        if (!saved.ok) {
            status.textContent = saved.message;
            return;
        }
        setAsteroidLook(look);
        setClassLook(shown, null);
        status.textContent = (await postLook(shown, null)).message;
        fill();
        view.requestRender();
    });

    return {
        /** Shows the panel with an asteroid class (its look), hides it otherwise. */
        setShip(ship: EditorShip | null) {
            phpclass = ship && isAsteroidClass(ship.phpclass) ? ship.phpclass : null;
            panel.hidden = !phpclass;
            status.textContent = '';
            if (phpclass) fill();
        }
    };
}
