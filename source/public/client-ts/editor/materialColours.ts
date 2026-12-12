// Ship editor: the shown model's materials and their base colours (renderer/modelColours.ts). Each
// material gets a colour picker; a change shows at once and goes into the class's entry in the page's
// catalog, which the model panel's Save (shipModelPanel.ts) writes to img/3d/ships.json.
import type { Object3D } from 'three';
import { changedColours, colourOf, defaultColourOf, modelMaterials, type ColouredMaterial } from '../renderer/modelColours';

/**
 * The material list (#seMaterialList, with #seMaterials round it). setModel is called with the shown
 * ship's model once it is in (null while none): the list is rebuilt from the model's materials, which
 * already wear the class's colours. onChange: a colour was picked; it gets the colours that now differ
 * from the .glb's (what goes into the class's entry).
 */
export function editColours(view: { requestRender(): void }, onChange: (materials: Record<string, string>) => void = () => { },
    onOpen?: (material: ColouredMaterial) => void) {
    const $ = (id: string) => document.getElementById(id)!;
    const list = $('seMaterialList');
    let model: Object3D | null = null;

    const pick = (material: ColouredMaterial, colour: string) => {
        material.color.set(colour);
        if (model) onChange(changedColours(model));
        view.requestRender();
    };

    const rowFor = (material: ColouredMaterial) => {
        const row = document.createElement('div');
        row.className = 'se-material';
        const name = document.createElement('span');
        name.className = 'se-material-name';
        name.textContent = material.name || '(no name)';
        // its name opens the material's window (materialWindow.ts)
        if (onOpen && material.name) {
            name.classList.add('is-link');
            name.title = 'Open this material: its pattern and symbol';
            name.addEventListener('click', () => onOpen(material));
        }
        const input = document.createElement('input');
        input.type = 'color';
        input.value = colourOf(material);
        const reset = document.createElement('button');
        reset.type = 'button';
        reset.className = 'se-small';
        reset.textContent = 'Default';
        reset.title = `The faction's colour, else the model's own: ${defaultColourOf(material)}`;
        const refresh = () => { reset.disabled = colourOf(material) === defaultColourOf(material); };
        if (!material.name) {
            // colours are kept by material name: name the material in Blender to colour it
            input.disabled = true;
            input.title = 'This material has no name in the .glb, so its colour cannot be saved.';
        }
        input.addEventListener('input', () => { pick(material, input.value); refresh(); });
        reset.addEventListener('click', () => {
            pick(material, defaultColourOf(material));
            input.value = colourOf(material);
            refresh();
        });
        refresh();
        row.append(input, name, reset);
        return row;
    };

    const setModel = (loaded: Object3D | null) => {
        model = loaded;
        $('seMaterials').hidden = !loaded;
        list.textContent = '';
        if (!loaded) return;
        for (const material of modelMaterials(loaded)) list.append(rowFor(material));
    };

    return { setModel };
}
