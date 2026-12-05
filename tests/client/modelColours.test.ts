/**
 * Model colours (renderer/modelColours.ts, editor/materialColours.ts): a model's material base
 * colours, set in the ship editor and saved in a JSON file next to the model, override the .glb's
 * when the game loads it; materials the file does not name keep the .glb's colour.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Object3D, Scene } from 'three';
import {
    applyColours, changedColours, colourOf, coloursPath, defaultColourOf, fetchModelColours, modelMaterials, parseColours, type ModelColours
} from '../../source/public/client-ts/renderer/modelColours';
import { editColours, type SaveColours } from '../../source/public/client-ts/editor/materialColours';
import { ShipModels3D, type ModelledIcon } from '../../source/public/client-ts/renderer/shipModels3D';

/** A model as the G'Quan's: a dark hull, a textured part (white base colour), a grey part; one shared. */
function model() {
    const hull = new MeshStandardMaterial({ name: 'Material.001', color: 0x28323a });
    const decals = new MeshStandardMaterial({ name: 'Material.003' });
    const grey = new MeshStandardMaterial({ name: 'Material.004', color: 0x666677 });
    const root = new Group();
    for (const m of [hull, decals, grey, hull]) root.add(new Mesh(new BoxGeometry(1, 1, 1), m));
    return { root, hull, decals, grey };
}

describe('modelColours', () => {
    it('keeps the colours next to the model', () => {
        expect(coloursPath('img/3d/narn/gquan.glb')).toBe('img/3d/narn/gquan.json');
        expect(coloursPath('img/3d/narn/gquan.GLB')).toBe('img/3d/narn/gquan.json');
    });

    it('reads only well-formed colours from the file', () => {
        expect(parseColours({ materials: { a: '#8A1A1A', b: 'red', c: 5, d: '#fff' } })).toEqual({ materials: { a: '#8a1a1a' } });
        expect(parseColours(null)).toEqual({ materials: {} });
        expect(parseColours({ materials: ['#000000'] })).toEqual({ materials: {} });
    });

    it('fetches the file afresh each time; no file (or a broken one) is no colours', async () => {
        const asked: [string, RequestInit | undefined][] = [];
        const reply = (status: number, body: unknown) => (async (url: string, init?: RequestInit) => {
            asked.push([url, init]);
            return { ok: status === 200, json: async () => body } as Response;
        }) as typeof fetch;
        expect(await fetchModelColours('img/3d/narn/gquan.glb', reply(200, { materials: { a: '#102030' } }))).toEqual({ materials: { a: '#102030' } });
        expect(asked[0]).toEqual(['img/3d/narn/gquan.json', { cache: 'no-cache' }]);
        expect(await fetchModelColours('x.glb', reply(404, null))).toBeNull();
        expect(await fetchModelColours('x.glb', (async () => { throw new Error('offline'); }) as typeof fetch)).toBeNull();
        expect(await fetchModelColours('x.glb', (async () => ({ ok: true, json: async () => { throw new SyntaxError('bad'); } })) as unknown as typeof fetch)).toBeNull();
    });

    it('lists each material with a base colour once, in the model\'s order', () => {
        const { root, hull, decals, grey } = model();
        expect(modelMaterials(root)).toEqual([hull, decals, grey]);
    });

    it('colours the materials the file names; the rest keep the .glb\'s, and the .glb\'s are remembered', () => {
        const { root, hull, decals, grey } = model();
        applyColours(root, { materials: { 'Material.003': '#8a1a1a', Other: '#00ff00' } });
        expect([colourOf(hull), colourOf(decals), colourOf(grey)]).toEqual(['#28323a', '#8a1a1a', '#666677']);
        expect(defaultColourOf(decals)).toBe('#ffffff');
        // a second clone's load (shared materials) keeps the first remembered colour
        applyColours(root, null);
        expect(defaultColourOf(decals)).toBe('#ffffff');
        expect(colourOf(decals)).toBe('#8a1a1a');
    });

    it('a picked colour comes back as picked (three keeps them linear inside)', () => {
        const material = new MeshStandardMaterial();
        for (const hex of ['#8a1a1a', '#010203', '#fefdfc', '#7f7f7f']) {
            material.color.set(hex);
            expect(colourOf(material)).toBe(hex);
        }
    });

    it('saves only colours that differ from the .glb\'s, of named materials', () => {
        const { root, hull, decals } = model();
        applyColours(root, null);
        const unnamed = new MeshStandardMaterial({ color: 0x123456 });
        root.add(new Mesh(new BoxGeometry(1, 1, 1), unnamed));
        applyColours(root, null);
        decals.color.set('#8a1a1a');
        unnamed.color.set('#000000');
        expect(changedColours(root)).toEqual({ materials: { 'Material.003': '#8a1a1a' } });
        hull.color.set('#28323a'); // set to its own colour: nothing to save
        expect(changedColours(root)).toEqual({ materials: { 'Material.003': '#8a1a1a' } });
    });
});

describe('ShipModels3D with a colour file', () => {
    const icon = (): ModelledIcon => {
        const mesh = new Object3D(), sprite = new Object3D();
        mesh.add(sprite);
        return { ship: { modelPath: 'img/3d/narn/gquan.glb' }, mesh, size: 200, shipSprite: { mesh: sprite } };
    };
    const settle = () => new Promise((r) => setTimeout(r, 0));

    it('loads the model\'s colours with it, before the model is shown', async () => {
        const { root, decals } = model();
        const asked: string[] = [];
        const models = new ShipModels3D(() => { }, null, async () => root, async () => null,
            async (path) => { asked.push(path); return { materials: { 'Material.003': '#8a1a1a' } }; });
        const shown = icon();
        models.sync([shown], true, new Scene(), 1e-3);
        await settle();
        models.sync([shown], true, new Scene(), 1e-3);
        expect(asked).toEqual(['img/3d/narn/gquan.glb']);
        expect(models.modelOf(shown)).not.toBeNull();
        expect(colourOf(decals)).toBe('#8a1a1a');
        expect(defaultColourOf(decals)).toBe('#ffffff');
    });

    it('shows the model with its own colours if the colours fail', async () => {
        const { root, decals } = model();
        const models = new ShipModels3D(() => { }, null, async () => root, async () => null, async () => { throw new Error('no'); });
        const shown = icon();
        models.sync([shown], true, new Scene(), 1e-3);
        await settle();
        models.sync([shown], true, new Scene(), 1e-3);
        expect(models.modelOf(shown)).not.toBeNull();
        expect(colourOf(decals)).toBe('#ffffff');
    });
});

describe('the editor\'s colours panel', () => {
    afterEach(() => { document.body.innerHTML = ''; });

    function page(canSave = true) {
        document.body.innerHTML = `
            <aside id="seMaterials" hidden><div id="seMaterialList"></div>
            <button id="seSave"></button><div id="seSaveStatus"></div></aside>`;
        let renders = 0;
        const saves: [string, ModelColours][] = [];
        let answer = { ok: true, message: 'Saved to img/3d/narn/gquan.json' };
        const save: SaveColours = async (path, colours) => { saves.push([path, colours]); return answer; };
        const panel = editColours({ requestRender: () => { renders++; } }, canSave, save);
        const $ = (id: string) => document.getElementById(id)!;
        const rows = () => [...document.querySelectorAll('.se-material')].map((row) => ({
            name: row.querySelector('.se-material-name')!.textContent,
            input: row.querySelector('input') as HTMLInputElement,
            reset: row.querySelector('button') as HTMLButtonElement
        }));
        const pick = (input: HTMLInputElement, value: string) => {
            input.value = value;
            input.dispatchEvent(new Event('input'));
        };
        return { panel, $, rows, pick, saves, renders: () => renders, answer: (a: typeof answer) => { answer = a; } };
    }

    it('lists the model\'s materials with their colours, once the model is in', () => {
        const p = page();
        const { root } = model();
        applyColours(root, null);
        p.panel.setModel('img/3d/narn/gquan.glb', null);
        expect(p.$('seMaterials').hidden).toBe(true);
        p.panel.setModel('img/3d/narn/gquan.glb', root);
        expect(p.$('seMaterials').hidden).toBe(false);
        expect(p.rows().map((r) => [r.name, r.input.value, r.reset.disabled])).toEqual([
            ['Material.001', '#28323a', true], ['Material.003', '#ffffff', true], ['Material.004', '#666677', true]
        ]);
    });

    it('a picked colour shows at once; Default puts the .glb\'s back', () => {
        const p = page();
        const { root, decals } = model();
        applyColours(root, null);
        p.panel.setModel('img/3d/narn/gquan.glb', root);
        const before = p.renders();
        const row = p.rows()[1]!;
        p.pick(row.input, '#8a1a1a');
        expect(colourOf(decals)).toBe('#8a1a1a');
        expect(p.renders()).toBeGreaterThan(before);
        expect(row.reset.disabled).toBe(false);
        expect(p.$('seSaveStatus').textContent).toBe('Not saved');
        row.reset.click();
        expect(colourOf(decals)).toBe('#ffffff');
        expect(row.input.value).toBe('#ffffff');
        expect(row.reset.disabled).toBe(true);
    });

    it('keeps unsaved colours over a reload of the same model, drops them for another', () => {
        const p = page();
        const first = model();
        applyColours(first.root, null);
        p.panel.setModel('img/3d/narn/gquan.glb', first.root);
        p.pick(p.rows()[1]!.input, '#8a1a1a');
        // a new background: the same model, loaded afresh with its own colours
        const again = model();
        applyColours(again.root, null);
        p.panel.setModel('img/3d/narn/gquan.glb', null);
        p.panel.setModel('img/3d/narn/gquan.glb', again.root);
        expect(colourOf(again.decals)).toBe('#8a1a1a');
        expect(p.rows()[1]!.input.value).toBe('#8a1a1a');
        // another ship
        const other = model();
        applyColours(other.root, null);
        p.panel.setModel('img/3d/centauri/primus.glb', other.root);
        expect(colourOf(other.decals)).toBe('#ffffff');
        expect(p.panel.edits().size).toBe(0);
    });

    it('saves the changed colours for the model, and says how it went', async () => {
        const p = page();
        const { root } = model();
        applyColours(root, null);
        p.panel.setModel('img/3d/narn/gquan.glb', root);
        p.pick(p.rows()[1]!.input, '#8a1a1a');
        (p.$('seSave') as HTMLButtonElement).click();
        await new Promise((r) => setTimeout(r, 0));
        expect(p.saves).toEqual([['img/3d/narn/gquan.glb', { materials: { 'Material.003': '#8a1a1a' } }]]);
        expect(p.$('seSaveStatus').textContent).toBe('Saved to img/3d/narn/gquan.json');
        expect(p.$('seSaveStatus').classList.contains('is-error')).toBe(false);
        p.answer({ ok: false, message: 'Saving works on a local server only.' });
        (p.$('seSave') as HTMLButtonElement).click();
        await new Promise((r) => setTimeout(r, 0));
        expect(p.$('seSaveStatus').classList.contains('is-error')).toBe(true);
    });

    it('has no Save without the server\'s flag; an unnamed material cannot be coloured', () => {
        const p = page(false);
        expect((p.$('seSave') as HTMLButtonElement).hidden).toBe(true);
        const root = new Group();
        root.add(new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial()));
        applyColours(root, null);
        p.panel.setModel('x.glb', root);
        expect(p.rows()[0]!.input.disabled).toBe(true);
        expect(p.rows()[0]!.name).toBe('(no name)');
    });
});
