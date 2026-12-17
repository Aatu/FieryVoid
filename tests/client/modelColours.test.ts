/**
 * Model colours (renderer/modelColours.ts, editor/materialColours.ts): a ship class's material base
 * colours, set in the ship editor and kept in its entry in img/3d/ships.json, override the .glb's;
 * materials the entry does not name keep the .glb's colour. Classes sharing a model colour it apart.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BoxGeometry, Color, Group, Mesh, MeshStandardMaterial, Object3D, Scene, type Material } from 'three';
import {
    applyColours, changedColours, colourOf, defaultColourOf, modelColourOf, modelMaterials, ownMaterials, parseColours, type ColouredMaterial
} from '../../source/public/client-ts/renderer/modelColours';
import { editColours, type MaterialColour } from '../../source/public/client-ts/editor/materialColours';
import { ShipModels3D, type ModelledIcon } from '../../source/public/client-ts/renderer/shipModels3D';
import { shipModelCatalog } from '../../source/public/client-ts/renderer/shipModelCatalog';
import { fighterOverlayAlpha, overlayAlpha, overlayColourUniform } from '../../source/public/client-ts/renderer/modelOverlay';
import { FIGHTER_OVERLAY_ZOOM_SHARE, overlayAlphaAt } from '../../source/public/client-ts/renderer/icon/ShipIconContainer';

/** A model as the G'Quan's: a dark hull, a textured part (white base colour), a grey part; one shared. */
function model() {
    const hull = new MeshStandardMaterial({ name: 'Material.001', color: 0x28323a });
    const decals = new MeshStandardMaterial({ name: 'Material.003' });
    const grey = new MeshStandardMaterial({ name: 'Material.004', color: 0x666677 });
    const root = new Group();
    for (const m of [hull, decals, grey, hull]) root.add(new Mesh(new BoxGeometry(1, 1, 1), m));
    return { root, hull, decals, grey };
}

const named = (root: Object3D, name: string) => modelMaterials(root).find((m) => m.name === name)!;

describe('modelColours', () => {
    it('reads only well-formed colours', () => {
        expect(parseColours({ a: '#8A1A1A', b: 'red', c: 5, d: '#fff' })).toEqual({ a: '#8a1a1a' });
        expect(parseColours(null)).toEqual({});
        expect(parseColours(['#000000'])).toEqual({});
    });

    it('lists each material with a base colour once, in the model\'s order', () => {
        const { root, hull, decals, grey } = model();
        expect(modelMaterials(root)).toEqual([hull, decals, grey]);
    });

    it('colours the materials named; the rest keep the .glb\'s, and the .glb\'s are remembered', () => {
        const { root, hull, decals, grey } = model();
        applyColours(root, { 'Material.003': '#8a1a1a', Other: '#00ff00' });
        expect([colourOf(hull), colourOf(decals), colourOf(grey)]).toEqual(['#28323a', '#8a1a1a', '#666677']);
        expect(defaultColourOf(decals)).toBe('#ffffff');
        // applied again (ba675d494: every material gets its colour): the .glb's is remembered, not the colour put on
        applyColours(root, null);
        expect([defaultColourOf(decals), modelColourOf(decals), colourOf(decals)]).toEqual(['#ffffff', '#ffffff', '#ffffff']);
        // a faction's palette under the class's own: the default where the class names none
        applyColours(root, { 'Material.001': '#000000' }, { 'Material.001': '#111111', 'Material.003': '#222222' });
        expect([colourOf(hull), colourOf(decals), colourOf(grey)]).toEqual(['#000000', '#222222', '#666677']);
        expect([defaultColourOf(hull), modelColourOf(hull), defaultColourOf(decals), modelColourOf(decals)]).toEqual(['#111111', '#28323a', '#222222', '#ffffff']);
    });

    it('a picked colour comes back as picked (three keeps them linear inside)', () => {
        const material = new MeshStandardMaterial();
        for (const hex of ['#8a1a1a', '#010203', '#fefdfc', '#7f7f7f']) {
            material.color.set(hex);
            expect(colourOf(material)).toBe(hex);
        }
    });

    it('copies a model with materials of its own, still shared where the model shared them', () => {
        const { root, hull, decals } = model();
        const copy = ownMaterials(root);
        const materials = modelMaterials(copy);
        expect(materials).toHaveLength(3);
        expect(materials).not.toContain(hull);
        expect((copy.children[0] as Mesh).material).toBe((copy.children[3] as Mesh).material);
        expect((copy.children[0] as Mesh).geometry).toBe((root.children[0] as Mesh).geometry);
        named(copy, 'Material.003').color.set('#123456');
        expect(colourOf(decals)).toBe('#ffffff');
        // a mesh with several materials gets copies of each
        const multi = new Group();
        multi.add(new Mesh(new BoxGeometry(1, 1, 1), [hull, decals] as Material[]));
        const multiCopy = (ownMaterials(multi).children[0] as Mesh).material as Material[];
        expect(multiCopy.map((m) => m.name)).toEqual(['Material.001', 'Material.003']);
        expect(multiCopy).not.toContain(hull);
    });

    it('saves only colours that differ from the .glb\'s, of named materials', () => {
        const { root, hull, decals } = model();
        applyColours(root, null);
        const unnamed = new MeshStandardMaterial({ color: 0x123456 });
        root.add(new Mesh(new BoxGeometry(1, 1, 1), unnamed));
        applyColours(root, null);
        decals.color.set('#8a1a1a');
        unnamed.color.set('#000000');
        expect(changedColours(root)).toEqual({ 'Material.003': '#8a1a1a' });
        hull.color.set('#28323a'); // set to its own colour: nothing to save
        expect(changedColours(root)).toEqual({ 'Material.003': '#8a1a1a' });
    });
});

describe('ShipModels3D colours each class from its entry', () => {
    beforeEach(() => shipModelCatalog.setAll({}));
    const icon = (phpclass: string): ModelledIcon => {
        const mesh = new Object3D(), sprite = new Object3D();
        mesh.add(sprite);
        return { ship: { phpclass }, mesh, size: 200, shipSprite: { mesh: sprite } };
    };
    const settle = () => new Promise((r) => setTimeout(r, 0));
    const shown = (models: ShipModels3D, ship: ModelledIcon) => models.modelOf(ship)!.model;

    it('two classes on one model in their own colours; the loaded .glb is left as the file has it', async () => {
        const { root, decals } = model();
        let loads = 0;
        const models = new ShipModels3D(() => { }, null, async () => { loads++; return root; }, async () => null);
        shipModelCatalog.setAll({
            Gquan: { model: 'g.glb', materials: { 'Material.003': '#8a1a1a' } },
            Gtal: { model: 'g.glb', materials: { 'Material.003': '#1a1a8a' } },
            Plain: { model: 'g.glb' }
        });
        const ships = [icon('Gquan'), icon('Gtal'), icon('Plain'), icon('Gquan')];
        models.sync(ships, true, new Scene(), 1e-3);
        await settle();
        models.sync(ships, true, new Scene(), 1e-3);
        expect(loads).toBe(1);
        const [gquan, gtal, plain, gquan2] = ships.map((s) => shown(models, s));
        expect(colourOf(named(gquan!, 'Material.003'))).toBe('#8a1a1a');
        expect(colourOf(named(gtal!, 'Material.003'))).toBe('#1a1a8a');
        expect(colourOf(named(plain!, 'Material.003'))).toBe('#ffffff');
        expect(defaultColourOf(named(gquan!, 'Material.003'))).toBe('#ffffff');
        // ships of one class share their class's materials
        expect(named(gquan2!, 'Material.003')).toBe(named(gquan!, 'Material.003'));
        // the .glb: untouched (not coloured, not patched for the 3D view)
        expect(colourOf(decals)).toBe('#ffffff');
        expect(decals.transparent).toBe(false);
        expect(decals.userData.cavity).toBeUndefined();
    });

    it('a class\'s copy is solid where the .glb is opaque, though its first ship made the copy transparent', async () => {
        const { root } = model();
        const models = new ShipModels3D(() => { }, null, async () => root, async () => null);
        shipModelCatalog.setAll({ A: { model: 'g.glb' }, B: { model: 'g.glb', materials: { 'Material.003': '#8a1a1a' } } });
        const ships = [icon('A'), icon('B')];
        models.sync(ships, true, new Scene(), 1e-3);
        await settle();
        models.sync(ships, true, new Scene(), 1e-3);
        for (const ship of ships) {
            const decals = named(shown(models, ship), 'Material.003');
            expect([decals.userData.textureOverBase, decals.transparent, decals.userData.cavity]).toEqual([true, true, true]);
        }
    });
});

describe('ShipModels3D: zoomed out, a model takes its side\'s colour as its sprite does', () => {
    beforeEach(() => shipModelCatalog.setAll({ Gquan: { model: 'g.glb' } }));
    const settle = () => new Promise((r) => setTimeout(r, 0));
    const icon = (side: string, alpha: number): ModelledIcon => {
        const mesh = new Object3D(), sprite = new Object3D();
        mesh.add(sprite);
        return {
            ship: { phpclass: 'Gquan' }, mesh, size: 200,
            shipSprite: { mesh: sprite, uniforms: { overlayColor: { value: new Color(side) }, overlayAlpha: { value: alpha } } }
        };
    };

    it('each side its own colour on materials of its own; the alpha shared, as the sprites have it', async () => {
        const { root } = model();
        const models = new ShipModels3D(() => { }, null, async () => root, async () => null);
        const ships = [icon('#a0fa64', 0.4), icon('#ff0000', 0.4), icon('#a0fa64', 0.4)];
        models.sync(ships, true, new Scene(), 1e-3);
        await settle();
        models.sync(ships, true, new Scene(), 1e-3);
        const [mine, enemy, mine2] = ships.map((s) => named(models.modelOf(s)!.model, 'Material.003'));
        expect(overlayColourUniform(mine!).value.getHexString()).toBe('a0fa64');
        expect(overlayColourUniform(enemy!).value.getHexString()).toBe('ff0000');
        expect(mine2).toBe(mine);
        expect(enemy).not.toBe(mine);
        expect(overlayAlpha.value).toBe(0.4);
        ships.forEach((s) => { s.shipSprite!.uniforms!.overlayAlpha!.value = 1; });
        models.sync(ships, true, new Scene(), 1e-3);
        expect(overlayAlpha.value).toBe(1);
        // the shader gets the material's own colour and the shared alpha
        const shader = { uniforms: {} as Record<string, unknown>, fragmentShader: 'void main() {\n#include <opaque_fragment>\n}', vertexShader: '' };
        enemy!.onBeforeCompile(shader as never, null as never);
        expect(shader.uniforms.modelOverlayColor).toBe(overlayColourUniform(enemy!));
        expect(shader.uniforms.modelOverlayAlpha).toBe(overlayAlpha);
        expect(shader.fragmentShader).toContain('mix(outgoingLight, modelOverlayColor, modelOverlayAlpha)');
    });

    it('fighters have an alpha of their own, which their sprites drive; ships\' is left alone', async () => {
        const { root } = model();
        shipModelCatalog.set('Frazi', { model: 'g.glb' });
        const models = new ShipModels3D(() => { }, null, async () => root, async () => null);
        const ship = icon('#ff0000', 0);
        const mesh = new Object3D(), fighter = new Object3D();
        mesh.add(fighter);
        const flight: ModelledIcon = {
            ship: { phpclass: 'Frazi' }, mesh, size: 34, shipSprite: null,
            fighterSprites: [{ mesh: fighter, uniforms: { overlayColor: { value: new Color('#ff0000') }, overlayAlpha: { value: 0.8 } } }]
        };
        models.sync([ship, flight], true, new Scene(), 1e-3);
        await settle();
        models.sync([ship, flight], true, new Scene(), 1e-3);
        expect(overlayAlpha.value).toBe(0);
        expect(fighterOverlayAlpha.value).toBe(0.8);
        // the same .glb, side and colours, but materials of their own for the fighters
        const fighterMaterial = named(fighter.children[0]!, 'Material.003');
        const shipMaterial = named(models.modelOf(ship)!.model, 'Material.003');
        expect(fighterMaterial).not.toBe(shipMaterial);
        const compiled = (material: typeof shipMaterial) => {
            const shader = { uniforms: {} as Record<string, unknown>, fragmentShader: 'void main() {\n#include <opaque_fragment>\n}', vertexShader: '' };
            material.onBeforeCompile(shader as never, null as never);
            return shader.uniforms.modelOverlayAlpha;
        };
        expect(compiled(fighterMaterial)).toBe(fighterOverlayAlpha);
        expect(compiled(shipMaterial)).toBe(overlayAlpha);
    });
});

describe('a flight turns into its side\'s colour at half a ship\'s zooms', () => {
    it('ships from zoom 2 to 3, flights from 1 to 1.5', () => {
        const at = (zoom: number) => [overlayAlphaAt(zoom, false), overlayAlphaAt(zoom, true)];
        expect(at(0.5)).toEqual([0, 0]);
        expect(at(1)).toEqual([0, 0]);
        expect(at(1.25)[1]).toBeCloseTo(0.5);
        expect(at(1.5)).toEqual([0, 1]);
        expect(at(2.5)[0]).toBeCloseTo(0.5);
        expect(at(2.5)[1]).toBe(1);
        expect(at(3)).toEqual([1, 1]);
        expect(at(5)).toEqual([1, 1]);
        expect(FIGHTER_OVERLAY_ZOOM_SHARE).toBe(0.5);
    });
});

describe('the editor\'s colours list', () => {
    afterEach(() => { document.body.innerHTML = ''; });

    // a387cc9f6: a row is a swatch and the name; the colour is set in the material's window (onOpen's MaterialColour)
    function page() {
        document.body.innerHTML = `<div id="seMaterials" hidden><div id="seMaterialList"></div></div>`;
        let renders = 0;
        const changes: Record<string, string>[] = [];
        const opened: { material: ColouredMaterial; colour: MaterialColour }[] = [];
        const panel = editColours({ requestRender: () => { renders++; } }, (materials) => { changes.push(materials); },
            (material, colour) => { opened.push({ material, colour }); });
        const $ = (id: string) => document.getElementById(id)!;
        const rows = () => [...document.querySelectorAll<HTMLElement>('.se-material')].map((row) => ({
            name: row.querySelector('.se-material-name')!.textContent,
            swatch: row.querySelector('.se-swatch') as HTMLButtonElement,
            set: row.classList.contains('is-set')
        }));
        return { panel, $, rows, opened, changes, renders: () => renders };
    }

    it('lists the model\'s materials with their colours (the class\'s already on), once the model is in', () => {
        const p = page();
        const { root } = model();
        applyColours(root, { 'Material.003': '#941100' });
        p.panel.setModel(null);
        expect(p.$('seMaterials').hidden).toBe(true);
        p.panel.setModel(root);
        expect(p.$('seMaterials').hidden).toBe(false);
        expect(p.rows().map((r) => [r.name, r.swatch.dataset.colour, r.set])).toEqual([
            ['Material.001', '#28323a', false], ['Material.003', '#941100', true], ['Material.004', '#666677', false]
        ]);
        p.panel.setModel(null);
        expect([p.$('seMaterials').hidden, p.rows()]).toEqual([true, []]);
    });

    it('a picked colour shows at once and is handed on with the other changed colours; Default puts the .glb\'s back', () => {
        const p = page();
        const { root, decals } = model();
        applyColours(root, { 'Material.001': '#000000' });
        p.panel.setModel(root);
        p.rows()[1]!.swatch.click();
        expect(p.opened.map((o) => o.material)).toEqual([decals]);
        const { colour } = p.opened[0]!;
        expect([colour.value(), colour.own()]).toEqual(['#ffffff', false]);
        colour.set('#8a1a1a');
        expect(colourOf(decals)).toBe('#8a1a1a');
        expect(p.renders()).toBe(1);
        expect([colour.own(), p.rows()[1]!.swatch.dataset.colour, p.rows()[1]!.set]).toEqual([true, '#8a1a1a', true]);
        expect(p.changes).toEqual([{ 'Material.001': '#000000', 'Material.003': '#8a1a1a' }]);
        colour.set(null);
        expect(colourOf(decals)).toBe('#ffffff');
        expect([colour.own(), p.rows()[1]!.swatch.dataset.colour, p.rows()[1]!.set]).toEqual([false, '#ffffff', false]);
        expect(p.changes.at(-1)).toEqual({ 'Material.001': '#000000' });
    });

    it('an unnamed material cannot be coloured (colours are kept by name)', () => {
        const p = page();
        const root = new Group();
        root.add(new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial()));
        applyColours(root, null);
        p.panel.setModel(root);
        expect(p.rows()[0]!.swatch.disabled).toBe(true);
        expect(p.rows()[0]!.name).toBe('(no name)');
    });
});
