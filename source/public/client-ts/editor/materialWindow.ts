// Ship editor: a material's window (#seMaterialWindow), opened by clicking a material's name in the model panel's colour
// list (materialColours.ts: the shown ship's class) or the showcase's faction colours (factionPalette.ts: the faction's
// default). Its texture's settings: the camo (renderer/modelCamo.ts: laid differently on each ship) and the symbol
// (renderer/modelDecal.ts: one symbol of a sheet, its colour, its background). A class's window shows its faction's
// until it has its own: a change in it makes them the class's own ("This ship's own" ticks itself; unticked, the
// faction's again). A change shows at once; the panel it came from saves it (the model panel's Save,
// the faction colours' Save).
import { CAMO_SCALE_LIMITS, DEFAULT_CAMO, camoActive, type CamoSettings } from '../renderer/modelCamo';
import { DECAL_GRID_LIMITS, DEFAULT_DECAL, type DecalSettings } from '../renderer/modelDecal';

/** A material's texture settings: each null for none. */
export interface MaterialSettings { camo: CamoSettings | null; decal: DecalSettings | null }

export interface MaterialWindowOptions {
    name: string;
    /** Has the material a texture (the settings move only that)? */
    hasTexture: boolean;
    /** The settings it starts with (a class's own, or a faction's; null: none). */
    own: MaterialSettings | null;
    /** A class's window: the faction's settings, which apply while the class has none of its own. Absent: the faction's window. */
    fallback?: MaterialSettings | null;
    /** The settings changed (null: none of its own: the faction's, or for a faction none). */
    change(settings: MaterialSettings | null): void;
    /** Shows the camo as another ship would wear it (the editor's one ship). */
    reroll?: () => void;
    help: string;
}

const NONE: MaterialSettings = { camo: null, decal: null };
const copy = (settings: MaterialSettings): MaterialSettings => structuredClone(settings);

export function materialWindow() {
    const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
    const panel = $('seMaterialWindow');
    const own = $<HTMLInputElement>('seCamoOwn');
    const random = $<HTMLInputElement>('seCamoRandom');
    const turn = $<HTMLInputElement>('seCamoTurn');
    const mirror = $<HTMLInputElement>('seCamoMirror');
    const scale = $<HTMLInputElement>('seCamoScale');
    const reroll = $<HTMLButtonElement>('seCamoReroll');
    const decalOn = $<HTMLInputElement>('seDecalOn');
    const grid = $<HTMLInputElement>('seDecalGrid');
    const symbol = $<HTMLInputElement>('seDecalSymbol');
    const colourOn = $<HTMLInputElement>('seDecalColourOn');
    const colour = $<HTMLInputElement>('seDecalColour');
    const clear = $<HTMLInputElement>('seDecalClear');
    const camoInputs = [random, turn, mirror, scale];
    const decalInputs = [grid, symbol, colourOn, colour, clear];
    let options: MaterialWindowOptions | null = null;
    let ownSettings: MaterialSettings | null = null;

    const shown = (): MaterialSettings => ownSettings ?? options?.fallback ?? NONE;
    const fill = () => {
        const { camo, decal } = shown();
        const c = camo ?? DEFAULT_CAMO;
        random.checked = c.random;
        turn.checked = c.turn;
        mirror.checked = c.mirror;
        scale.value = String(c.scale);
        const d = decal ?? DEFAULT_DECAL;
        decalOn.checked = Boolean(decal);
        grid.value = String(d.grid);
        symbol.value = String(d.symbol);
        symbol.max = String(d.grid * d.grid - 1);
        colourOn.checked = Boolean(d.colour);
        colour.value = d.colour ?? '#ffffff';
        clear.checked = d.clear;
        // editable always: a class's change makes them its own (the faction's as they were, with the change)
        const editable = Boolean(options?.hasTexture);
        own.checked = ownSettings !== null;
        decalOn.disabled = !editable;
        for (const input of camoInputs) input.disabled = !editable;
        for (const input of decalInputs) input.disabled = !editable || !decalOn.checked;
        colour.disabled ||= !colourOn.checked;
    };

    /** The inputs' settings; null while a number is half typed (or out of range). */
    const fromInputs = (): MaterialSettings | null => {
        const scaleValue = Number(scale.value);
        if (scale.value.trim() === '' || !Number.isFinite(scaleValue) || scaleValue < CAMO_SCALE_LIMITS[0] || scaleValue > CAMO_SCALE_LIMITS[1]) return null;
        const camo: CamoSettings = { random: random.checked, turn: turn.checked, mirror: mirror.checked, scale: scaleValue };
        let decal: DecalSettings | null = null;
        if (decalOn.checked) {
            const gridValue = Number(grid.value), symbolValue = Number(symbol.value);
            if (!Number.isInteger(gridValue) || gridValue < DECAL_GRID_LIMITS[0] || gridValue > DECAL_GRID_LIMITS[1]) return null;
            if (!Number.isInteger(symbolValue) || symbolValue < 0 || symbolValue >= gridValue * gridValue) return null;
            decal = { grid: gridValue, symbol: symbolValue, colour: colourOn.checked ? colour.value : null, clear: clear.checked };
        }
        return { camo: camoActive(camo) ? camo : null, decal };
    };

    const changed = () => {
        if (!options) return;
        const settings = fromInputs();
        if (!settings) return; // a number half typed waits
        // a faction's settings that change nothing are none; a class's change makes them its own (own ticks itself)
        ownSettings = options.fallback === undefined && !settings.camo && !settings.decal ? null : settings;
        options.change(ownSettings ? copy(ownSettings) : null);
        fill();
    };
    for (const input of [random, turn, mirror, decalOn, colourOn, clear]) input.addEventListener('change', changed);
    for (const input of [scale, grid, symbol, colour]) input.addEventListener('input', changed);
    own.addEventListener('change', () => {
        if (!options) return;
        ownSettings = own.checked ? copy(options.fallback ?? NONE) : null;
        options.change(ownSettings ? copy(ownSettings) : null);
        fill();
    });
    reroll.addEventListener('click', () => options?.reroll?.());
    $('seMaterialWindowClose').addEventListener('click', () => close());

    const open = (given: MaterialWindowOptions) => {
        options = given;
        ownSettings = given.own ? copy(given.own) : null;
        $('seMaterialWindowName').textContent = given.name;
        $('seMaterialWindowNoTexture').hidden = given.hasTexture;
        $('seMaterialWindowHelp').textContent = given.help;
        own.closest('label')!.hidden = given.fallback === undefined;
        reroll.hidden = !given.reroll;
        panel.hidden = false;
        fill();
    };
    const close = () => {
        options = null;
        panel.hidden = true;
    };

    return { open, close, get openFor() { return options?.name ?? null; } };
}
