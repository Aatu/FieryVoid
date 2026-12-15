// The player's Appearance window (shipEditor.php?appearance=<phpclass>&faction=<faction>, opened by the lobby in an
// iframe over the fleet list: lobbyAppearance.ts). Shows one ship and only what ships.json lets a player set
// (playerEditable.ts): material colours, a symbol's number, colour and transparent background, a free text (its hull number), and a pearl
// skin's nose and blotch colours (modelPearl.ts). No ship list, nothing
// saved here: Done hands the customization to the lobby (postMessage), which keeps it on the ship until the fleet is
// readied (or saved). Each change is drawn as the game draws it: the shown ship carries the customization
// (shipModels3D.ts withCustomization).
//
//     to the lobby: { type: 'fv-appearance', customization: ShipCustomization | null } (Done), { type: 'fv-appearance' } (Cancel)
import { TEXT_MAX, cleanText, type TextSettings } from '../renderer/modelText';
import type { Object3D } from 'three';
import { ShipEditorView, shipsFromReply } from './shipEditor';
import { shipModelCatalog } from '../renderer/shipModelCatalog';
import { modelColourOf, modelMaterials } from '../renderer/modelColours';
import { customizationEmpty, isPlayerEditable, parseCustomization, PLAYER_DECAL_FIELDS, type DecalCustomization, type PlayerDecalField, type ShipCustomization } from '../renderer/playerEditable';
import type { DecalSettings } from '../renderer/modelDecal';
import type { PearlSettings } from '../renderer/modelPearl';

export const APPEARANCE_MESSAGE = 'fv-appearance';

const element = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}): HTMLElementTagNameMap[K] =>
    Object.assign(document.createElement(tag), props);

export async function startAppearance(phpclass: string, faction: string): Promise<void> {
    const $ = (id: string) => document.getElementById(id)!;
    let customization: ShipCustomization = (() => {
        try { return parseCustomization(JSON.parse(new URLSearchParams(location.search).get('customization') ?? 'null')); } catch { return {}; }
    })();
    const panel = document.querySelector('.se-panel');
    const view = new ShipEditorView($('seView'), panel ? panel.getBoundingClientRect().right : 0);
    view.show(null);
    const list = $('seAppearanceList');
    const status = $('seAppearanceStatus');
    status.textContent = 'Loading…';

    const send = (message: { customization?: ShipCustomization | null }) => {
        window.parent.postMessage({ type: APPEARANCE_MESSAGE, ...message }, location.origin);
    };
    $('seAppearanceDone').addEventListener('click', () => send({ customization: customizationEmpty(customization) ? null : customization }));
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
    // the lobby ship's own name (its texts show it, its camo is laid as in the game), its class under it
    const name = new URLSearchParams(location.search).get('name') ?? undefined;
    $('seAppearanceShip').textContent = name && name !== ship.shipClass ? `${name} - ${ship.shipClass}` : ship.shipClass;
    const settings = shipModelCatalog.settingsFor(phpclass, faction);
    if (!settings) {
        status.textContent = 'This ship has no 3D model yet.';
        view.show({ ...ship, faction });
        return;
    }
    const entry = shipModelCatalog.entry(phpclass);
    const factionMarks = shipModelCatalog.factionPlayer(faction);
    const editable = (name: string, field?: PlayerDecalField) => isPlayerEditable(name, field, factionMarks, entry?.player);

    /** The shown ship takes the customization as it now is (its model is built again with it). */
    const redraw = () => {
        const icon = view.shipIcon;
        if (icon) icon.ship = { ...icon.ship, customization: customizationEmpty(customization) ? null : structuredClone(customization) };
        view.requestRender();
    };
    const setColour = (name: string, colour: string | null) => {
        const materials = { ...customization.materials };
        if (colour === null) delete materials[name];
        else materials[name] = colour;
        customization = { ...customization, materials };
        if (!Object.keys(materials).length) delete customization.materials;
        redraw();
    };
    const setDecal = <F extends PlayerDecalField>(name: string, field: F, value: DecalCustomization[F] | null) => {
        const fields: DecalCustomization = { ...customization.decal?.[name] };
        if (value === null) delete fields[field];
        else fields[field] = value as DecalCustomization[F];
        const decal = { ...customization.decal, [name]: fields };
        if (!Object.keys(fields).length) delete decal[name];
        customization = { ...customization, decal };
        if (!Object.keys(decal).length) delete customization.decal;
        redraw();
    };

    /** A row: its label, its input(s), and a Default button that is greyed out while the ship's own is used. */
    const row = (label: string, inputs: HTMLElement[], isSet: () => boolean, reset: () => void, title: string) => {
        const div = element('div', { className: 'se-material' });
        const button = element('button', { type: 'button', className: 'se-small', textContent: 'Default', title });
        const refresh = () => { button.disabled = !isSet(); };
        button.addEventListener('click', () => { reset(); refresh(); });
        div.append(...inputs, element('span', { className: 'se-material-name', textContent: label }), button);
        list.append(div);
        return refresh;
    };

    const colourRow = (name: string, classColour: string) => {
        const input = element('input', { type: 'color', value: customization.materials?.[name] ?? classColour });
        const refresh = row(name, [input], () => Boolean(customization.materials?.[name]), () => {
            setColour(name, null);
            input.value = classColour;
        }, `The ship's own colour: ${classColour}`);
        input.addEventListener('input', () => {
            const colour = input.value.toLowerCase();
            setColour(name, colour === classColour ? null : colour);
            refresh();
        });
        refresh();
    };

    const symbolRows = (name: string, own: DecalSettings) => {
        list.append(element('div', { className: 'se-appearance-heading', textContent: name }));
        const fields = customization.decal?.[name] ?? {};
        if (editable(name, 'symbol')) {
            const count = own.grid * own.grid;
            const input = element('input', { type: 'number', min: '0', max: String(count - 1), step: '1', value: String(fields.symbol ?? own.symbol), className: 'se-appearance-number' });
            const refresh = row('Symbol', [input], () => customization.decal?.[name]?.symbol !== undefined, () => {
                setDecal(name, 'symbol', null);
                input.value = String(own.symbol);
            }, `The ship's own symbol: ${own.symbol}`);
            input.addEventListener('input', () => {
                const value = Number(input.value);
                if (input.value.trim() === '' || !Number.isInteger(value) || value < 0 || value >= count) return; // half typed: waits
                setDecal(name, 'symbol', value === own.symbol ? null : value);
                refresh();
            });
            refresh();
        }
        if (editable(name, 'colour')) {
            const base = own.colour ?? '#ffffff';
            const input = element('input', { type: 'color', value: fields.colour ?? base });
            const refresh = row('Symbol colour', [input], () => customization.decal?.[name]?.colour !== undefined, () => {
                setDecal(name, 'colour', null);
                input.value = base;
            }, own.colour ? `The ship's own symbol colour: ${own.colour}` : 'The symbol as drawn');
            input.addEventListener('input', () => {
                const colour = input.value.toLowerCase();
                setDecal(name, 'colour', colour === own.colour ? null : colour);
                refresh();
            });
            refresh();
        }
        if (editable(name, 'clear')) {
            const input = element('input', { type: 'checkbox', checked: fields.clear ?? own.clear });
            const label = element('label', { className: 'se-check' });
            label.append(input);
            const refresh = row('Transparent background', [label], () => customization.decal?.[name]?.clear !== undefined, () => {
                setDecal(name, 'clear', null);
                input.checked = own.clear;
            }, `The ship's own: ${own.clear ? 'transparent' : 'the material\'s colour'}`);
            input.addEventListener('change', () => {
                setDecal(name, 'clear', input.checked === own.clear ? null : input.checked);
                refresh();
            });
            refresh();
        }
    };

    /** A text material's free text (modelText.ts): at most TEXT_MAX characters; empty: no text. */
    const textRow = (name: string, own: TextSettings) => {
        list.append(element('div', { className: 'se-appearance-heading', textContent: name }));
        const input = element('input', { type: 'text', maxLength: TEXT_MAX, size: TEXT_MAX + 1, value: customization.decal?.[name]?.text ?? own.text, className: 'se-appearance-text' });
        const refresh = row('Text', [input], () => customization.decal?.[name]?.text !== undefined, () => {
            setDecal(name, 'text', null);
            input.value = own.text;
        }, own.text ? `The ship's own text: ${own.text}` : 'No text');
        input.addEventListener('input', () => {
            const text = cleanText(input.value);
            setDecal(name, 'text', text === own.text ? null : text);
            refresh();
        });
        refresh();
    };

    /** A pearl skin's colours (modelPearl.ts): its nose's, each blotch layer's; the class's own each row's default. */
    const pearlRows = (name: string, own: PearlSettings) => {
        list.append(element('div', { className: 'se-appearance-heading', textContent: name }));
        const setBlotch = (index: string, colour: string | null) => {
            const blotches = { ...customization.decal?.[name]?.pearlBlotches };
            if (colour === null) delete blotches[index];
            else blotches[index] = colour;
            setDecal(name, 'pearlBlotches', Object.keys(blotches).length ? blotches : null);
        };
        const colourField = (label: string, base: string, value: () => string | undefined, set: (colour: string | null) => void) => {
            const input = element('input', { type: 'color', value: value() ?? base });
            const refresh = row(label, [input], () => value() !== undefined, () => {
                set(null);
                input.value = base;
            }, `The ship's own: ${base}`);
            input.addEventListener('input', () => {
                const colour = input.value.toLowerCase();
                set(colour === base ? null : colour);
                refresh();
            });
            refresh();
        };
        if (own.nose && editable(name, 'pearlNose')) {
            colourField('Nose colour', own.nose.colour, () => customization.decal?.[name]?.pearlNose, (colour) => setDecal(name, 'pearlNose', colour));
        }
        if (editable(name, 'pearlBlotches')) {
            own.blotches.forEach((b, i) => colourField(own.blotches.length > 1 ? `Blotches ${i + 1}` : 'Blotches', b.colour,
                () => customization.decal?.[name]?.pearlBlotches?.[String(i)], (colour) => setBlotch(String(i), colour)));
        }
    };

    // the list, once, from the first model in (a change builds the model again: onModel comes again)
    let listed = false;
    view.onModel = (model: Object3D | null) => {
        if (!model || listed) return;
        listed = true;
        const colours = new Map<string, string>();
        // symbols, texts and pearls only for the model's own materials: a faction's settings name materials not every
        // model has (the Earth Alliance's "Ship number": not on the Apollo)
        const inModel = new Set(modelMaterials(model).map((material) => material.name));
        for (const material of modelMaterials(model)) {
            if (!material.name || colours.has(material.name) || !editable(material.name)) continue;
            colours.set(material.name, settings.materials[material.name] ?? settings.palette[material.name] ?? modelColourOf(material));
        }
        for (const [name, colour] of [...colours].sort(([a], [b]) => a.localeCompare(b))) colourRow(name, colour);
        const symbols = Object.entries(settings.decal)
            .filter((pair): pair is [string, DecalSettings] => pair[1] !== null && inModel.has(pair[0]) && PLAYER_DECAL_FIELDS.some((field) => (field === 'symbol' || field === 'colour' || field === 'clear') && editable(pair[0], field)))
            .sort(([a], [b]) => a.localeCompare(b));
        for (const [name, own] of symbols) symbolRows(name, own);
        const texts = Object.entries(settings.text ?? {})
            .filter((pair): pair is [string, TextSettings] => pair[1]?.source === 'free' && inModel.has(pair[0]) && editable(pair[0], 'text'))
            .sort(([a], [b]) => a.localeCompare(b));
        for (const [name, own] of texts) textRow(name, own);
        const pearls = Object.entries(settings.pearl)
            .filter(([name, own]) => inModel.has(name) && ((own.nose && editable(name, 'pearlNose')) || (own.blotches.length > 0 && editable(name, 'pearlBlotches'))))
            .sort(([a], [b]) => a.localeCompare(b));
        for (const [name, own] of pearls) pearlRows(name, own);
        status.textContent = colours.size || symbols.length || texts.length || pearls.length ? '' : 'Nothing on this ship can be changed yet.';
    };
    status.textContent = 'Loading the model…';
    view.show({ ...ship, faction, ...(name ? { name } : {}) });
    redraw();
}
