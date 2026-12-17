// Ship editor: the shown model's materials and their base colours (renderer/modelColours.ts), one row each: the colour
// (a swatch), the name, and whether players may change any of it. The swatch or the name opens the material's window
// (materialWindow.ts), where the colour is set (its first field) with the pattern, the symbol and the player marks, field
// by field. A change shows at once and goes into the class's entry in the page's catalog, which the model panel's Save
// (shipModelPanel.ts) writes to img/3d/ships.json.
import { isPlayerEditable, playerMark, withPlayerMark, PLAYER_DECAL_FIELDS, type PlayerDecalField, type PlayerEditable } from '../renderer/playerEditable';
import type { Object3D } from 'three';
import { changedColours, colourOf, defaultColourOf, modelMaterials, type ColouredMaterial } from '../renderer/modelColours';

/** A material's base colour as a level edits it (the material window's first field). */
export interface MaterialColour {
    /** The colour shown now. */
    value(): string;
    /** Is it this level's own (else the level under it's)? */
    own(): boolean;
    /** Sets this level's own colour; null: the level under it's. */
    set(colour: string | null): void;
}

/** A row's colour swatch: a button that opens the material's window. */
export function colourSwatch(open: () => void): HTMLButtonElement & { show(colour: string): void } {
    const swatch = Object.assign(document.createElement('button'), { type: 'button', className: 'se-swatch', title: 'Open this material: its colour, pattern and symbol' });
    swatch.addEventListener('click', open);
    return Object.assign(swatch, { show(colour: string) { swatch.style.backgroundColor = colour; swatch.dataset.colour = colour; } });
}

/** Every player mark a material can have: its colour (none) and its symbol's fields. */
const ALL_FIELDS: (PlayerDecalField | undefined)[] = [undefined, ...PLAYER_DECAL_FIELDS];

/**
 * A row's player button: lit when players may change anything of the material (its colour or a symbol field; the
 * window allows them field by field). A click disallows all of it; with nothing allowed it does nothing.
 */
export function playerSummaryButton(name: string, toggle: PlayerToggle, changed: () => void = () => { }): HTMLButtonElement & { refresh(): void } {
    const button = Object.assign(document.createElement('button'), { type: 'button', className: 'se-player-toggle', textContent: '👤' });
    const allowed = () => ALL_FIELDS.filter((field) => toggle.state(name, field).editable);
    const refresh = () => {
        const fields = allowed();
        button.classList.toggle('is-on', fields.length > 0);
        button.disabled = fields.length === 0;
        button.title = fields.length
            ? `Players may change: ${fields.map((field) => field ? FIELD_WORDS[field] : 'the colour').join(', ')} (Appearance)\nClick: disallow all`
            : 'Players may not change this material; allow it field by field in its window';
    };
    button.addEventListener('click', () => {
        for (const field of allowed()) toggle.toggle(name, field);
        refresh();
        changed();
    });
    refresh();
    return Object.assign(button, { refresh });
}

/** A player-editable toggle (playerEditable.ts): a material's colour (field none) or one of its symbol's fields. */
export interface PlayerToggle {
    /** editable: a player may set it; own: the mark is this level's (else the faction's, or none). */
    state(name: string, field?: PlayerDecalField): { editable: boolean; own: boolean };
    toggle(name: string, field?: PlayerDecalField): void;
    /** Whose mark a toggle that is not this level's shows: "the faction's". */
    underName?: string;
}

/**
 * The toggle of a level's marks: the faction's (get/set its marks, nothing under it) or a class's (under: its faction's
 * marks; a click sets the class's own, or leaves it out when it would be the faction's anyway).
 */
export function playerToggleOf(get: () => PlayerEditable | undefined, set: (marks: PlayerEditable) => void,
    under: () => PlayerEditable | undefined = () => undefined, underName?: string): PlayerToggle {
    return {
        state: (name, field) => ({ editable: isPlayerEditable(name, field, under(), get()), own: playerMark(get(), name, field) !== undefined }),
        toggle: (name, field) => {
            const editable = !isPlayerEditable(name, field, under(), get());
            set(withPlayerMark(get(), name, field, editable === (playerMark(under(), name, field) ?? false) ? null : editable));
        },
        underName
    };
}

const FIELD_WORDS: Record<PlayerDecalField, string> = { symbol: 'which symbol', colour: 'the symbol\'s colour', clear: 'the symbol\'s transparent background', text: 'the free text',
    pearlNose: 'the pearl skin\'s nose colour', pearlBlotches: 'the pearl skin\'s blotch colours' };

/** A player-editable button: lit when a player may set it (refresh: after the marks change elsewhere). */
export function playerButton(name: string, toggle: PlayerToggle, field?: PlayerDecalField): HTMLButtonElement & { refresh(): void } {
    const button = Object.assign(document.createElement('button'), { type: 'button', className: 'se-player-toggle', textContent: '👤' });
    const what = field ? FIELD_WORDS[field] : 'this colour';
    const refresh = () => {
        const { editable, own } = toggle.state(name, field);
        button.classList.toggle('is-on', editable);
        button.classList.toggle('is-own', own);
        button.title = (editable ? `Players may set ${what} (Appearance)` : `Players may not set ${what}`)
            + (own || !toggle.underName ? '' : ` - ${toggle.underName}`) + '\nClick to change';
    };
    button.addEventListener('click', (event) => { event.preventDefault(); toggle.toggle(name, field); refresh(); });
    refresh();
    return Object.assign(button, { refresh });
}

/**
 * The material list (#seMaterialList, with #seMaterials round it). setModel is called with the shown ship's model once
 * it is in (null while none): the list is rebuilt from the model's materials, which already wear the class's colours.
 * onChange: a colour was set; it gets the colours that now differ from the default (what goes into the class's entry).
 * onOpen: a row was clicked: the material's window, given its colour to edit and the row's refresh.
 */
export function editColours(view: { requestRender(): void }, onChange: (materials: Record<string, string>) => void = () => { },
    onOpen?: (material: ColouredMaterial, colour: MaterialColour, refresh: () => void) => void, player?: PlayerToggle) {
    const $ = (id: string) => document.getElementById(id)!;
    const list = $('seMaterialList');
    let model: Object3D | null = null;
    const refreshers: (() => void)[] = [];

    // a material's name may be on several materials (modelPearl.ts: each part its own copy): listed once, set on all
    const sameNamed = (material: ColouredMaterial): ColouredMaterial[] =>
        model && material.name ? modelMaterials(model).filter((m) => m.name === material.name) : [material];
    const rowFor = (given: ColouredMaterial) => {
        // the shown model's (the model may be built again: a pearl skin's change)
        const current = () => sameNamed(given)[0] ?? given;
        const material = given;
        const row = document.createElement('div');
        row.className = 'se-material';
        const name = document.createElement('span');
        name.className = 'se-material-name';
        name.textContent = material.name || '(no name)';
        const summary = player && material.name ? playerSummaryButton(material.name, player, () => refreshAll()) : null;
        const refresh = () => {
            swatch.show(colourOf(material));
            row.classList.toggle('is-set', colourOf(material) !== defaultColourOf(material));
            summary?.refresh();
        };
        const colour: MaterialColour = {
            value: () => colourOf(current()),
            own: () => colourOf(current()) !== defaultColourOf(current()),
            set: (value) => {
                for (const m of sameNamed(given)) m.color.set(value ?? defaultColourOf(m));
                if (model) onChange(changedColours(model));
                view.requestRender();
                refresh();
            }
        };
        const open = () => onOpen?.(material, colour, refreshAll);
        const swatch = colourSwatch(open);
        if (!material.name) {
            // colours are kept by material name: name the material in Blender to colour it
            swatch.disabled = true;
            swatch.title = 'This material has no name in the .glb, so its colour cannot be saved.';
        } else if (onOpen) {
            name.classList.add('is-link');
            name.title = 'Open this material: its colour, pattern and symbol';
            name.addEventListener('click', open);
        }
        refresh();
        refreshers.push(refresh);
        row.append(swatch, name);
        if (summary) row.append(summary);
        return row;
    };
    const refreshAll = () => { for (const refresh of refreshers) refresh(); };

    const setModel = (loaded: Object3D | null) => {
        model = loaded;
        $('seMaterials').hidden = !loaded;
        list.textContent = '';
        refreshers.length = 0;
        if (!loaded) return;
        const names = new Set<string>();
        for (const material of modelMaterials(loaded)) {
            if (material.name && names.has(material.name)) continue;
            names.add(material.name);
            list.append(rowFor(material));
        }
    };

    return { setModel, refresh: refreshAll };
}
