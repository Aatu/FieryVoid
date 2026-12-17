// Ship editor: the material window's Pearl skin section (#sePearlBody; materialWindow.ts): a pearlescent hull
// (renderer/modelPearl.ts) - the thin film, the sheen, the dark nose and the blotch layers. Like the window's other
// fields it edits one level's own fields (the ship editor: the class's, over its faction's; the showcase: the
// faction's, over the material default): a field this level leaves out shows the level under it, and its
// use-default button (↺) leaves it out again. A change shows at once; the panel the window came from saves it.
import { playerButton, type PlayerToggle } from './materialColours';
import type { PlayerDecalField } from '../renderer/playerEditable';
import { MAX_BLOTCH_LAYERS, PEARL_LIMITS, resolvePearlFields, type BlotchField, type Blotches, type PearlField, type PearlOverrides } from '../renderer/modelPearl';

type Change = (own: PearlOverrides) => void;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
    const element = Object.assign(document.createElement(tag), props);
    element.append(...children);
    return element;
}

/** A field's place: a pearl field, or a blotch layer's (its index). */
type Where = { field: PearlField } | { layer: number; field: BlotchField };

export function pearlFields(body: HTMLElement) {
    let own: PearlOverrides = {};
    let under: PearlOverrides = {};
    let underName = 'the default';
    let change: Change = () => { };
    /** The level's player marks (playerEditable.ts): the nose colour and the blotch colours a player may set (Appearance). */
    let player: { name: string; toggle: PlayerToggle } | undefined;
    const playerButtons: (HTMLButtonElement & { refresh(): void })[] = [];
    const withPlayer = (label: HTMLLabelElement, field: PlayerDecalField) => {
        if (!player) return label;
        const button = playerButton(player.name, player.toggle, field);
        playerButtons.push(button);
        label.append(button);
        return label;
    };
    const send = () => change(structuredClone(own));

    const isSet = (where: Where) => 'layer' in where
        ? own.blotches?.[String(where.layer)]?.[where.field] !== undefined
        : own[where.field] !== undefined;
    const set = (where: Where, value: unknown) => {
        if ('layer' in where) {
            const key = String(where.layer);
            own = { ...own, blotches: { ...own.blotches, [key]: { ...own.blotches?.[key], [where.field]: value } } };
        } else {
            own = { ...own, [where.field]: value };
        }
    };
    const reset = (where: Where) => {
        if ('layer' in where) {
            const key = String(where.layer);
            const { [where.field]: _, ...layer } = own.blotches?.[key] ?? {};
            const blotches = { ...own.blotches, [key]: layer as Partial<Blotches> };
            if (!Object.keys(layer).length) delete blotches[key];
            own = { ...own, blotches };
            if (!Object.keys(blotches).length) delete own.blotches;
        } else {
            const { [where.field]: _, ...rest } = own;
            own = rest;
        }
    };

    /** A field's label with its use-default button, marked when set at this level. */
    const field = (where: Where, label: HTMLLabelElement) => {
        const button = el('button', { type: 'button', className: 'se-mw-default', textContent: '↺' });
        button.addEventListener('click', (event) => {
            event.preventDefault();
            reset(where);
            send();
            render();
        });
        const mark = () => {
            const on = isSet(where);
            button.disabled = !on;
            button.title = on ? `Use ${underName}` : `Already ${underName}`;
            label.classList.toggle('se-mw-set', on);
        };
        label.append(button);
        mark();
        return { label, mark };
    };
    /** A number field: a value half typed or out of range waits. structural: the fields shown change with it. */
    const number = (text: string, where: Where, value: number, [min, max]: readonly [number, number], step: number, structural = false) => {
        const input = el('input', { type: 'number', min: String(min), max: String(max), step: String(step), value: String(value) });
        const { label, mark } = field(where, el('label', {}, text + ' ', input));
        input.addEventListener('input', () => {
            const v = Number(input.value);
            if (input.value.trim() === '' || !Number.isFinite(v) || v < min || v > max || (structural && !Number.isInteger(v))) return;
            set(where, v);
            send();
            if (structural) render();
            else mark();
        });
        return label;
    };
    const colour = (text: string, where: Where, value: string) => {
        const input = el('input', { type: 'color', value });
        const { label, mark } = field(where, el('label', { className: 'se-check' }, text + ' ', input));
        input.addEventListener('input', () => {
            set(where, input.value);
            send();
            mark();
        });
        return label;
    };
    const check = (text: string, where: Where, value: boolean) => {
        const input = el('input', { type: 'checkbox', checked: value });
        const { label } = field(where, el('label', { className: 'se-check' }, input, ' ' + text));
        input.addEventListener('change', () => {
            set(where, input.checked);
            send();
            render(); // fields shown or hidden
        });
        return label;
    };
    const help = (text: string) => el('p', { className: 'se-help' }, text);

    const render = () => {
        const f = resolvePearlFields(under, own);
        const L = PEARL_LIMITS;
        playerButtons.length = 0;
        body.replaceChildren(check('Pearl skin', { field: 'on' }, f.on));
        if (!f.on) {
            body.append(help('A pearlescent, shimmering hull with a darker nose and organic blotches, worked out from the model\'s shape (no texture needed).'));
            return;
        }
        body.append(
            el('div', { className: 'se-xyz' },
                number('Iridescence', { field: 'iridescence' }, f.iridescence, L.iridescence, 0.05),
                number('Film min', { field: 'filmMin' }, f.filmMin, L.filmMin, 10),
                number('Film max', { field: 'filmMax' }, f.filmMax, L.filmMax, 10),
                number('Tint', { field: 'tint' }, f.tint, L.tint, 0.05),
                number('Swirls', { field: 'swirls' }, f.swirls, L.swirls, 0.5),
                number('Roughness', { field: 'roughness' }, f.roughness, L.roughness, 0.05),
                number('Reflections', { field: 'reflections' }, f.reflections, L.reflections, 0.5)),
            check('Dark nose', { field: 'nose' }, f.nose));
        if (f.nose) {
            body.append(withPlayer(colour('Nose colour', { field: 'noseColour' }, f.noseColour), 'pearlNose'),
                el('div', { className: 'se-xyz' },
                    number('Length', { field: 'noseLength' }, f.noseLength, L.noseLength, 0.05),
                    number('Strength', { field: 'noseStrength' }, f.noseStrength, L.noseStrength, 0.05)));
        }
        body.append(el('div', { className: 'se-xyz' }, withPlayer(number('Blotch layers', { field: 'layers' }, f.layers, [0, MAX_BLOTCH_LAYERS], 1, true), 'pearlBlotches')));
        f.blotches.forEach((b, layer) => {
            body.append(
                el('div', { className: 'se-mw-pearl-layer' }, el('strong', {}, `Blotches ${layer + 1}`)),
                colour('Colour', { layer, field: 'colour' }, b.colour),
                el('div', { className: 'se-xyz' },
                    number('Size', { layer, field: 'size' }, b.size, L.size, 1),
                    number('Cover', { layer, field: 'cover' }, b.cover, L.cover, 0.05),
                    number('Softness', { layer, field: 'softness' }, b.softness, L.softness, 0.01),
                    number('Strength', { layer, field: 'strength' }, b.strength, L.strength, 0.05)));
        });
        body.append(help('Iridescence: the soap-bubble film (film min/max: its thickness in nm, the colours it runs through). '
            + 'Tint: the blue-teal-violet sheen. Swirls and blotch size: how many along the ship. Nose length: the share of the part '
            + 'the gradient covers, from its +Y end. Cover: how much of the hull a layer spots; overlapping layers go darker. '
            + '👤 by the nose colour or the blotch layers: players may set the nose colour or each layer\'s colour (Appearance).'));
    };

    return {
        /** Shows a level's own fields over the level under it (underName: "the faction's", "the default"); onChange gets each change. */
        show(givenOwn: PearlOverrides, givenUnder: PearlOverrides, givenUnderName: string, onChange: Change,
            givenPlayer?: { name: string; toggle: PlayerToggle }) {
            player = givenPlayer;
            own = structuredClone(givenOwn);
            under = givenUnder;
            underName = givenUnderName;
            change = onChange;
            render();
        },
        /** The player buttons again (the marks changed elsewhere: the colour list). */
        refreshPlayer() {
            for (const button of playerButtons) button.refresh();
        }
    };
}
