// Ship editor: a material's window (#seMaterialWindow), opened by clicking a material's name in the model panel's colour
// list (materialColours.ts: the shown ship's class) or the showcase's faction colours (factionPalette.ts: the faction's
// default). Its camo (renderer/modelCamo.ts): the material's texture laid differently on each ship. A change shows at
// once; the panel it came from saves it (the model panel's Save, the faction colours' Save).
import { CAMO_SCALE_LIMITS, DEFAULT_CAMO, type CamoSettings } from '../renderer/modelCamo';

export interface MaterialWindowOptions {
    name: string;
    /** Has the material a texture (only that moves)? */
    hasTexture: boolean;
    /** The settings it starts with: own (the class's or, for a faction, its own; null: none) and fallback (what applies without own). */
    own: CamoSettings | null;
    /** A class's window: the faction's settings, which apply while the class has none of its own. Absent: the faction's window. */
    fallback?: CamoSettings | null;
    /** The settings changed (null: none of its own: the faction's, or for a faction none). */
    change(settings: CamoSettings | null): void;
    /** Shows the camo as another ship would wear it (the editor's one ship). */
    reroll?: () => void;
    help: string;
}

const same = (a: CamoSettings, b: CamoSettings) => a.random === b.random && a.turn === b.turn && a.mirror === b.mirror && a.scale === b.scale;

export function materialWindow() {
    const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
    const panel = $('seMaterialWindow');
    const own = $<HTMLInputElement>('seCamoOwn');
    const random = $<HTMLInputElement>('seCamoRandom');
    const turn = $<HTMLInputElement>('seCamoTurn');
    const mirror = $<HTMLInputElement>('seCamoMirror');
    const scale = $<HTMLInputElement>('seCamoScale');
    const reroll = $<HTMLButtonElement>('seCamoReroll');
    let options: MaterialWindowOptions | null = null;
    let ownSettings: CamoSettings | null = null;

    const shown = (): CamoSettings => ownSettings ?? options?.fallback ?? DEFAULT_CAMO;
    const fill = () => {
        const settings = shown();
        random.checked = settings.random;
        turn.checked = settings.turn;
        mirror.checked = settings.mirror;
        scale.value = String(settings.scale);
        // a class's settings are editable once they are its own; a faction's always
        const editable = !options || options.fallback === undefined || ownSettings !== null;
        own.checked = ownSettings !== null;
        for (const input of [random, turn, mirror, scale]) input.disabled = !editable || !options?.hasTexture;
    };

    const fromInputs = (): CamoSettings | null => {
        const value = Number(scale.value);
        if (scale.value.trim() === '' || !Number.isFinite(value) || value < CAMO_SCALE_LIMITS[0] || value > CAMO_SCALE_LIMITS[1]) return null;
        return { random: random.checked, turn: turn.checked, mirror: mirror.checked, scale: value };
    };

    const changed = () => {
        if (!options) return;
        const settings = fromInputs();
        if (!settings) return; // a scale half typed waits
        // a faction's setting that changes nothing is none
        ownSettings = options.fallback === undefined && same(settings, DEFAULT_CAMO) ? null : settings;
        options.change(ownSettings);
    };
    for (const input of [random, turn, mirror]) input.addEventListener('change', changed);
    scale.addEventListener('input', changed);
    own.addEventListener('change', () => {
        if (!options) return;
        ownSettings = own.checked ? { ...(options.fallback ?? DEFAULT_CAMO) } : null;
        options.change(ownSettings);
        fill();
    });
    reroll.addEventListener('click', () => options?.reroll?.());
    $('seMaterialWindowClose').addEventListener('click', () => close());

    const open = (given: MaterialWindowOptions) => {
        options = given;
        ownSettings = given.own ? { ...given.own } : null;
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
