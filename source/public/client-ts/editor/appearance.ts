// The player's Appearance window (shipEditor.php?appearance=<phpclass>&faction=<faction>, opened by the lobby in an
// iframe over the fleet list: gamelobby.ts openAppearance). Shows one ship and only what ships.json lets a player set
// (playerEditable.ts): for now the player-editable material colours. No ship list, nothing saved here: Done hands the
// customization to the lobby (postMessage), which keeps it on the ship until the fleet is readied (or saved).
//
//     to the lobby: { type: 'fv-appearance', customization: ShipCustomization | null } (Done), { type: 'fv-appearance' } (Cancel)
import type { Object3D } from 'three';
import { ShipEditorView, shipsFromReply } from './shipEditor';
import { shipModelCatalog } from '../renderer/shipModelCatalog';
import { colourOf, modelMaterials, type ColouredMaterial } from '../renderer/modelColours';
import { materialPlayerEditable, type ShipCustomization } from '../renderer/playerEditable';

export const APPEARANCE_MESSAGE = 'fv-appearance';

/** The customization a page was opened with (?customization=<json>): only well-formed colours. */
export function parseCustomization(given: string | null): ShipCustomization {
    if (!given) return {};
    try {
        const parsed = JSON.parse(given) as { materials?: unknown };
        const materials: Record<string, string> = {};
        if (parsed?.materials && typeof parsed.materials === 'object') {
            for (const [name, colour] of Object.entries(parsed.materials as Record<string, unknown>)) {
                if (typeof colour === 'string' && /^#[0-9a-f]{6}$/i.test(colour)) materials[name] = colour.toLowerCase();
            }
        }
        return Object.keys(materials).length ? { materials } : {};
    } catch {
        return {};
    }
}

export async function startAppearance(phpclass: string, faction: string): Promise<void> {
    const $ = (id: string) => document.getElementById(id)!;
    const params = new URLSearchParams(location.search);
    let customization = parseCustomization(params.get('customization'));
    const panel = document.querySelector('.se-panel');
    const view = new ShipEditorView($('seView'), panel ? panel.getBoundingClientRect().right : 0);
    view.show(null);
    const list = $('seAppearanceList');
    const status = $('seAppearanceStatus');
    status.textContent = 'Loading…';

    const send = (message: { customization?: ShipCustomization | null }) => {
        window.parent.postMessage({ type: APPEARANCE_MESSAGE, ...message }, location.origin);
    };
    $('seAppearanceDone').addEventListener('click', () => send({ customization: customization.materials ? customization : null }));
    $('seAppearanceCancel').addEventListener('click', () => send({}));
    window.addEventListener('keydown', (event) => { if (event.key === 'Escape') send({}); });

    const [reply] = await Promise.all([
        fetch('gamelobbyloader.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ faction }) }).then((r) => r.json()),
        shipModelCatalog.load()
    ]);
    const ship = shipsFromReply(reply, faction).find((s) => s.phpclass === phpclass);
    if (!ship) {
        status.textContent = 'This ship could not be found.';
        return;
    }
    $('seAppearanceShip').textContent = ship.shipClass;
    const entry = shipModelCatalog.entry(phpclass);
    const factionMarks = shipModelCatalog.factionPlayer(faction);
    const editable = (name: string) => materialPlayerEditable(name, factionMarks, entry?.player);

    const setColour = (name: string, colour: string | null) => {
        const materials = { ...customization.materials };
        if (colour === null) delete materials[name];
        else materials[name] = colour;
        customization = Object.keys(materials).length ? { materials } : {};
    };

    const rowFor = (name: string, materials: ColouredMaterial[], classColour: string) => {
        const row = document.createElement('div');
        row.className = 'se-material';
        const input = Object.assign(document.createElement('input'), { type: 'color', value: customization.materials?.[name] ?? classColour });
        const label = Object.assign(document.createElement('span'), { className: 'se-material-name', textContent: name });
        const reset = Object.assign(document.createElement('button'), { type: 'button', className: 'se-small', textContent: 'Default', title: `The ship's own colour: ${classColour}` });
        const paint = (colour: string) => {
            for (const material of materials) material.color.set(colour);
            view.requestRender();
        };
        const refresh = () => { reset.disabled = !customization.materials?.[name]; };
        input.addEventListener('input', () => {
            const colour = input.value.toLowerCase();
            setColour(name, colour === classColour ? null : colour);
            paint(colour);
            refresh();
        });
        reset.addEventListener('click', () => {
            setColour(name, null);
            input.value = classColour;
            paint(classColour);
            refresh();
        });
        refresh();
        row.append(input, label, reset);
        return row;
    };

    // the ship as its class looks; the player's colours laid on the shown model's materials
    view.onModel = (model: Object3D | null) => {
        list.textContent = '';
        if (!model) return;
        const byName = new Map<string, ColouredMaterial[]>();
        for (const material of modelMaterials(model)) {
            if (!material.name || !editable(material.name)) continue;
            byName.set(material.name, [...byName.get(material.name) ?? [], material]);
        }
        for (const [name, materials] of [...byName].sort(([a], [b]) => a.localeCompare(b))) {
            const classColour = colourOf(materials[0]!);
            const own = customization.materials?.[name];
            if (own) for (const material of materials) material.color.set(own);
            list.append(rowFor(name, materials, classColour));
        }
        status.textContent = byName.size ? '' : 'Nothing on this ship can be changed yet.';
        view.requestRender();
    };
    if (!shipModelCatalog.settingsFor(phpclass, faction)) status.textContent = 'This ship has no 3D model yet.';
    else status.textContent = 'Loading the model…';
    view.show({ ...ship, faction });
}
