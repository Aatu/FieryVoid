// Ship editor: the procedural asteroids' look (#seAsteroids; renderer/asteroids3D.ts), shown with an asteroid class.
// One look for every asteroid class: a slider rebuilds the shown asteroid at once; Save look writes it into
// img/3d/ships.json's "_default" entry ("asteroids"), which the game reads; New rocks draws the shown one anew
// (another seed: in the game each asteroid's seed is its unit id).
import { ASTEROID_CLASSES, ASTEROID_LIMITS, asteroidLook, DEFAULT_ASTEROIDS, setAsteroidLook, type AsteroidSettings } from '../renderer/asteroids3D';
import { DEFAULT_ENTRY } from '../renderer/shipModelCatalog';
import type { EditorShip, ShipEditorView } from './shipEditor';

const LABELS: Record<keyof typeof ASTEROID_LIMITS, string> = {
    bumps: 'Bumps', lumpiness: 'Lump scale', craters: 'Craters', craterSize: 'Crater size', craterDepth: 'Crater depth',
    rocks: 'Rock count', size: 'Rock size', elongation: 'Elongation', detail: 'Mesh detail', bodyHeight: 'Big height', grain: 'Grain', grainScale: 'Grain scale'
};

export const isAsteroidClass = (phpclass: string | undefined): boolean => !!phpclass && phpclass in ASTEROID_CLASSES;

export function editAsteroids(options: { view: Pick<ShipEditorView, 'requestRender' | 'shipIcon'>; canSave: boolean }) {
    const { view, canSave } = options;
    const $ = (id: string) => document.getElementById(id)!;
    const panel = $('seAsteroids');
    const fields = $('seAsteroidFields');
    const status = $('seAsteroidStatus');
    const save = $('seAsteroidSave') as HTMLButtonElement;
    save.hidden = !canSave;

    const changed = (look: Partial<AsteroidSettings>) => {
        setAsteroidLook(look);
        status.textContent = '';
        view.requestRender();
    };

    const inputs = new Map<string, { input: HTMLInputElement; output?: HTMLOutputElement }>();
    for (const [key, [min, max, step]] of Object.entries(ASTEROID_LIMITS) as [keyof typeof ASTEROID_LIMITS, [number, number, number]][]) {
        const label = document.createElement('label');
        const input = Object.assign(document.createElement('input'), { type: 'range', min: String(min), max: String(max), step: String(step) });
        const output = document.createElement('output');
        label.append(LABELS[key], input, output);
        input.addEventListener('input', () => {
            output.textContent = input.value;
            changed({ [key]: Number(input.value) });
        });
        fields.append(label);
        inputs.set(key, { input, output });
    }
    const colourLabel = document.createElement('label');
    const colour = Object.assign(document.createElement('input'), { type: 'color' });
    colourLabel.append('Colour', colour);
    colour.addEventListener('input', () => changed({ colour: colour.value }));
    fields.append(colourLabel);
    inputs.set('colour', { input: colour });

    const fill = () => {
        const look = asteroidLook.settings;
        for (const [key, { input, output }] of inputs) {
            input.value = String(look[key as keyof AsteroidSettings]);
            if (output) output.textContent = input.value;
        }
    };

    $('seAsteroidReseed').addEventListener('click', () => {
        const ship = view.shipIcon?.ship as { id?: number } | undefined;
        if (ship) ship.id = 1 + Math.floor(Math.random() * 1e6);
        changed({});
    });
    $('seAsteroidReset').addEventListener('click', () => {
        changed({ ...DEFAULT_ASTEROIDS });
        fill();
    });
    save.addEventListener('click', async () => {
        status.textContent = 'Saving...';
        try {
            const response = await fetch('shipEditorSave.php', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phpclass: DEFAULT_ENTRY, asteroids: asteroidLook.settings })
            });
            const body = await response.json().catch(() => ({})) as { error?: string; file?: string };
            status.textContent = response.ok ? `Saved to ${body.file ?? 'img/3d/ships.json'}` : body.error ?? `Not saved (${response.status})`;
        } catch (error) {
            status.textContent = 'Not saved: ' + String(error);
        }
    });

    return {
        /** Shows the panel with an asteroid class, hides it otherwise. */
        setShip(ship: EditorShip | null) {
            panel.hidden = !isAsteroidClass(ship?.phpclass);
            if (!panel.hidden) fill();
        }
    };
}
