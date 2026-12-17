// Ship editor: a material's window (#seMaterialWindow), opened by clicking a material's name in the model panel's colour
// list (materialColours.ts: the shown ship class's settings) or the showcase's faction colours (factionPalette.ts: the
// faction's). Its texture's settings: the pattern (renderer/modelCamo.ts, "camo" in ships.json: laid differently on
// each ship) and the symbol (renderer/modelDecal.ts: one symbol of a sheet, its colour, its background).
//
// Each window edits only its own level: the ship editor's the class's fields, the showcase's the faction's. A field this
// level leaves out shows the level under it (the class's: the faction's; the faction's: the default); changing it sets
// it here, and its use-default button (always there, greyed out on a
// field not set here) leaves it out again. A change shows at once; the
// panel it came from saves it (the model panel's Save, the faction colours' Save).
import { CAMO_SCALE_LIMITS, resolveCamo, type CamoOverrides } from '../renderer/modelCamo';
import { DECAL_GRID_LIMITS, DECAL_OPACITY_LIMITS, resolveDecalFields, type DecalOverrides } from '../renderer/modelDecal';
import { playerButton, type MaterialColour, type PlayerToggle } from './materialColours';
import { PLAYER_DECAL_FIELDS } from '../renderer/playerEditable';
import { TEXT_FONTS, TEXT_LIMITS, cleanText, resolveTextFields, type TextOverrides } from '../renderer/modelText';
import type { PearlOverrides } from '../renderer/modelPearl';
import { pearlFields } from './pearlFields';

/** A level's own fields of a material's settings: each left out takes the level under it. */
export interface MaterialSettings { camo: CamoOverrides; decal: DecalOverrides; text: TextOverrides; pearl: PearlOverrides }

export interface MaterialWindowOptions {
    name: string;
    /** Has the material a texture (the settings move only that)? */
    hasTexture: boolean;
    /** This level's own fields. */
    own: MaterialSettings;
    /** The levels under it, as one: a class's its faction's fields; a faction's none (the defaults). */
    under: MaterialSettings;
    /** What a field left out takes, for the use-default button's title: "the faction's", "the default". */
    underName: string;
    /** The fields changed: this level's own fields as they now are. */
    change(settings: MaterialSettings): void;
    /** Its base colour, as this level edits it (the window's first field). */
    colour: MaterialColour;
    /** The level's player-editable marks: the colour and the symbol's fields a player may set (the lobby's Appearance). */
    player?: PlayerToggle;
    /** A player mark was changed here (the colour list's player buttons follow). */
    playerChanged?: () => void;
    /** Shows the pattern as another ship would wear it (the editor's one ship). */
    reroll?: () => void;
    help: string;
}

type CamoField = keyof CamoOverrides;
type DecalField = keyof DecalOverrides;
type TextField = keyof TextOverrides;

export function materialWindow() {
    const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
    const panel = $('seMaterialWindow');
    const random = $<HTMLInputElement>('seCamoRandom');
    const turn = $<HTMLInputElement>('seCamoTurn');
    const mirror = $<HTMLInputElement>('seCamoMirror');
    const scale = $<HTMLInputElement>('seCamoScale');
    const reroll = $<HTMLButtonElement>('seCamoReroll');
    const show = $<HTMLInputElement>('seDecalOn');
    const grid = $<HTMLInputElement>('seDecalGrid');
    const symbol = $<HTMLInputElement>('seDecalSymbol');
    const colourOn = $<HTMLInputElement>('seDecalColourOn');
    const colour = $<HTMLInputElement>('seDecalColour');
    const clear = $<HTMLInputElement>('seDecalClear');
    const decalOpacity = $<HTMLInputElement>('seDecalOpacity');
    const baseColour = $<HTMLInputElement>('seMaterialColour');
    // the text (modelText.ts)
    const textSource = $<HTMLSelectElement>('seTextSource');
    const textText = $<HTMLInputElement>('seTextText');
    const textFont = $<HTMLSelectElement>('seTextFont');
    const textBold = $<HTMLInputElement>('seTextBold');
    const textItalic = $<HTMLInputElement>('seTextItalic');
    const textColour = $<HTMLInputElement>('seTextColour');
    const textStrokeOn = $<HTMLInputElement>('seTextStrokeOn');
    const textStroke = $<HTMLInputElement>('seTextStroke');
    const textStrokeWidth = $<HTMLInputElement>('seTextStrokeWidth');
    const textSpacing = $<HTMLInputElement>('seTextSpacing');
    const textMargin = $<HTMLInputElement>('seTextMargin');
    const textOpacity = $<HTMLInputElement>('seTextOpacity');
    const textAlign = $<HTMLSelectElement>('seTextAlign');
    const textMirror = $<HTMLInputElement>('seTextMirror');
    const textFlip = $<HTMLInputElement>('seTextFlip');
    textFont.replaceChildren(...TEXT_FONTS.map((font) => Object.assign(document.createElement('option'), { value: font.name, textContent: font.name })));
    textText.maxLength = 5;
    const pearl = pearlFields($('sePearlBody'));
    let options: MaterialWindowOptions | null = null;
    let own: MaterialSettings = { camo: {}, decal: {}, text: {}, pearl: {} };

    /** A field's use-default button, in its input's label. */
    const defaultButton = (input: HTMLElement, reset: () => void) => {
        const button = Object.assign(document.createElement('button'), { type: 'button', className: 'se-mw-default', textContent: '↺' });
        button.addEventListener('click', (event) => {
            event.preventDefault();
            reset();
        });
        input.closest('label')!.append(button);
        return button;
    };
    const camoFields: [CamoField, HTMLInputElement][] = [['random', random], ['turn', turn], ['mirror', mirror], ['scale', scale]];
    const decalFields: [DecalField, HTMLInputElement][] = [['show', show], ['grid', grid], ['symbol', symbol], ['colour', colourOn], ['clear', clear], ['opacity', decalOpacity]];
    const resetCamo = (field: CamoField) => () => {
        const { [field]: _, ...rest } = own.camo;
        own = { ...own, camo: rest };
        send();
    };
    const textFields: [TextField, HTMLElement][] = [['source', textSource], ['text', textText], ['font', textFont], ['bold', textBold],
        ['italic', textItalic], ['colour', textColour], ['stroke', textStrokeOn], ['strokeWidth', textStrokeWidth], ['spacing', textSpacing],
        ['margin', textMargin], ['opacity', textOpacity], ['align', textAlign], ['mirror', textMirror], ['flip', textFlip]];
    const resetText = (field: TextField) => () => {
        const { [field]: _, ...rest } = own.text;
        own = { ...own, text: rest };
        send();
    };
    const resetDecal = (field: DecalField) => () => {
        const { [field]: _, ...rest } = own.decal;
        own = { ...own, decal: rest };
        send();
    };
    // the base colour: its use-default button
    const colourButton = defaultButton(baseColour, () => {
        options?.colour.set(null);
        fill();
    });
    baseColour.addEventListener('input', () => {
        options?.colour.set(baseColour.value);
        fill();
    });
    // each player-settable field's player-editable button (playerEditable.ts), in its label (the base colour's: no
    // field); for the open material
    const playerFieldInputs = { symbol, colour: colourOn, clear, text: textText };
    // (the pearl skin's: its own section's, pearlFields.ts)
    const playerButtons = [undefined, ...PLAYER_DECAL_FIELDS.filter((field) => field !== 'pearlNose' && field !== 'pearlBlotches')].map((field) => {
        const button = playerButton('', {
            state: (_, f) => options?.player?.state(options.name, f) ?? { editable: false, own: false },
            toggle: (_, f) => {
                options?.player?.toggle(options.name, f);
                options?.playerChanged?.();
            },
            get underName() { return options?.player?.underName; }
        }, field);
        (field ? playerFieldInputs[field] : baseColour).closest('label')!.append(button);
        return button;
    });
    const camoButtons = camoFields.map(([field, input]) => [field, input, defaultButton(input, resetCamo(field))] as const);
    const decalButtons = decalFields.map(([field, input]) => [field, input, defaultButton(input, resetDecal(field))] as const);
    const textButtons = textFields.map(([field, input]) => [field, input, defaultButton(input, resetText(field))] as const);

    const fill = () => {
        if (!options) return;
        const c = resolveCamo(options.under.camo, own.camo);
        random.checked = c.random;
        turn.checked = c.turn;
        mirror.checked = c.mirror;
        scale.value = String(c.scale);
        const d = resolveDecalFields(options.under.decal, own.decal);
        show.checked = d.show;
        grid.value = String(d.grid);
        symbol.value = String(d.symbol);
        symbol.max = String(d.grid * d.grid - 1);
        colourOn.checked = d.colour !== null;
        colour.value = d.colour ?? '#ffffff';
        clear.checked = d.clear;
        decalOpacity.value = String(d.opacity);
        const editable = options.hasTexture;
        show.disabled = !editable;
        for (const [, input] of camoFields) input.disabled = !editable;
        for (const [field, input] of decalFields) if (field !== 'show') input.disabled = !editable || !d.show;
        colour.disabled = !editable || !d.show || d.colour === null;
        const t = resolveTextFields(options.under.text, own.text);
        textSource.value = t.source;
        if (document.activeElement !== textText) textText.value = t.text;
        textFont.value = t.font;
        textBold.checked = t.bold;
        textItalic.checked = t.italic;
        textColour.value = t.colour;
        textStrokeOn.checked = t.stroke !== null;
        textStroke.value = t.stroke ?? '#000000';
        textStrokeWidth.value = String(t.strokeWidth);
        textSpacing.value = String(t.spacing);
        textMargin.value = String(t.margin);
        textOpacity.value = String(t.opacity);
        textAlign.value = t.align;
        textMirror.checked = t.mirror;
        textFlip.checked = t.flip;
        for (const [field, input] of textFields) if (field !== 'source') (input as HTMLInputElement).disabled = t.source === 'none' || (field === 'text' && t.source !== 'free');
        textStroke.disabled = t.source === 'none' || t.stroke === null;
        textStrokeWidth.disabled ||= t.stroke === null;
        // a field set at this level: marked, with its use-default button
        const title = `Use ${options.underName}`;
        baseColour.value = options.colour.value();
        mark(baseColour, colourButton, options.colour.own(), title);
        for (const [field, input, button] of camoButtons) mark(input, button, field in own.camo, title);
        for (const [field, input, button] of decalButtons) mark(input, button, field in own.decal, title);
        for (const [field, input, button] of textButtons) mark(input, button, field in own.text, title);
        for (const button of playerButtons) {
            button.hidden = !options.player;
            button.refresh();
        }
    };
    const mark = (input: HTMLElement, button: HTMLButtonElement, set: boolean, title: string) => {
        // always there (nothing moves): greyed out while the field already takes the default
        button.disabled = !set;
        button.title = set ? title : `Already ${title.replace(/^Use /, '')}`;
        input.closest('label')!.classList.toggle('se-mw-set', set);
    };

    const send = () => {
        options?.change(structuredClone(own));
        fill();
    };
    const setCamo = (field: CamoField, value: CamoOverrides[CamoField]) => {
        own = { ...own, camo: { ...own.camo, [field]: value } };
        send();
    };
    const setDecal = (field: DecalField, value: DecalOverrides[DecalField]) => {
        own = { ...own, decal: { ...own.decal, [field]: value } };
        send();
    };
    const setText = (field: TextField, value: TextOverrides[TextField]) => {
        own = { ...own, text: { ...own.text, [field]: value } };
        send();
    };
    const numberField = (input: HTMLInputElement, field: 'strokeWidth' | 'spacing' | 'margin' | 'opacity') => input.addEventListener('input', () => {
        const value = Number(input.value), [min, max] = TEXT_LIMITS[field];
        if (input.value.trim() !== '' && Number.isFinite(value) && value >= min && value <= max) setText(field, value);
    });
    textSource.addEventListener('change', () => setText('source', textSource.value as TextOverrides['source']));
    textText.addEventListener('input', () => setText('text', cleanText(textText.value)));
    textFont.addEventListener('change', () => setText('font', textFont.value));
    textBold.addEventListener('change', () => setText('bold', textBold.checked));
    textItalic.addEventListener('change', () => setText('italic', textItalic.checked));
    textColour.addEventListener('input', () => setText('colour', textColour.value));
    textStrokeOn.addEventListener('change', () => setText('stroke', textStrokeOn.checked ? textStroke.value : null));
    textStroke.addEventListener('input', () => setText('stroke', textStroke.value));
    numberField(textStrokeWidth, 'strokeWidth');
    numberField(textSpacing, 'spacing');
    numberField(textMargin, 'margin');
    numberField(textOpacity, 'opacity');
    textAlign.addEventListener('change', () => setText('align', textAlign.value as TextOverrides['align']));
    textMirror.addEventListener('change', () => setText('mirror', textMirror.checked));
    textFlip.addEventListener('change', () => setText('flip', textFlip.checked));
    random.addEventListener('change', () => setCamo('random', random.checked));
    turn.addEventListener('change', () => setCamo('turn', turn.checked));
    mirror.addEventListener('change', () => setCamo('mirror', mirror.checked));
    scale.addEventListener('input', () => {
        const value = Number(scale.value);
        // a number half typed waits
        if (scale.value.trim() !== '' && Number.isFinite(value) && value >= CAMO_SCALE_LIMITS[0] && value <= CAMO_SCALE_LIMITS[1]) setCamo('scale', value);
    });
    show.addEventListener('change', () => setDecal('show', show.checked));
    grid.addEventListener('input', () => {
        const value = Number(grid.value);
        if (Number.isInteger(value) && value >= DECAL_GRID_LIMITS[0] && value <= DECAL_GRID_LIMITS[1]) setDecal('grid', value);
    });
    symbol.addEventListener('input', () => {
        const value = Number(symbol.value);
        if (symbol.value.trim() !== '' && Number.isInteger(value) && value >= 0 && value < Number(grid.value) ** 2) setDecal('symbol', value);
    });
    colourOn.addEventListener('change', () => setDecal('colour', colourOn.checked ? colour.value : null));
    colour.addEventListener('input', () => setDecal('colour', colour.value));
    clear.addEventListener('change', () => setDecal('clear', clear.checked));
    decalOpacity.addEventListener('input', () => {
        const value = Number(decalOpacity.value), [min, max] = DECAL_OPACITY_LIMITS;
        // a number half typed waits
        if (decalOpacity.value.trim() !== '' && Number.isFinite(value) && value >= min && value <= max) setDecal('opacity', value);
    });
    reroll.addEventListener('click', () => options?.reroll?.());

    // the sections (pattern, symbol, text) fold: one open at a time; the last opened again next time, if shown
    const sections = [...panel.querySelectorAll<HTMLDetailsElement>('details.se-mw-section')];
    let openSection = 'text';
    for (const section of sections) {
        section.addEventListener('toggle', () => {
            if (!section.open) return;
            openSection = section.dataset.section ?? openSection;
            for (const other of sections) if (other !== section) other.open = false;
        });
    }
    const openSections = () => {
        const shown = sections.filter((section) => !section.closest('[hidden]'));
        const chosen = shown.find((section) => section.dataset.section === openSection) ?? shown[0];
        for (const section of sections) section.open = section === chosen;
    };
    $('seMaterialWindowClose').addEventListener('click', () => close());

    const open = (given: MaterialWindowOptions) => {
        options = given;
        own = structuredClone(given.own);
        $('seMaterialWindowName').textContent = given.name;
        $('seMaterialWindowNoTexture').hidden = given.hasTexture;
        // no texture: no pattern or symbol fields (the window short enough for the text's)
        $('seMaterialWindowFields').hidden = !given.hasTexture;
        $('seMaterialWindowHelp').textContent = given.help;
        reroll.hidden = !given.reroll;
        // the pearl skin (pearlFields.ts): its own fields, sent with the rest
        pearl.show(own.pearl, given.under.pearl, given.underName, (fields) => {
            own = { ...own, pearl: fields };
            options?.change(structuredClone(own));
        }, given.player ? {
            name: given.name, toggle: { ...given.player, toggle: (name, field) => { given.player!.toggle(name, field); given.playerChanged?.(); } }
        } : undefined);
        panel.hidden = false;
        openSections();
        fill();
    };
    const close = () => {
        options = null;
        panel.hidden = true;
    };

    /** Shows the open material's fields again (its marks changed elsewhere: the colour list's player button). */
    const refresh = () => {
        fill();
        pearl.refreshPlayer();
    };

    return { open, close, refresh, get openFor() { return options?.name ?? null; } };
}
