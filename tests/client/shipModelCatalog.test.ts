/**
 * Which ship class is drawn with which model (renderer/shipModelCatalog.ts, img/3d/ships.json): the
 * client's own data, keyed by class; the 3D view follows a changed entry (the ship editor), and the
 * editor's model panel (editor/shipModelPanel.ts) changes and saves it with the model's colours.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Object3D, Scene } from 'three';
import {
    CATALOG_PATH, DEFAULT_MODEL_HEIGHT, DEFAULT_MODEL_SCALE, ShipModelCatalog, parseCatalog, shipModelCatalog, type ShipModelEntry
} from '../../source/public/client-ts/renderer/shipModelCatalog';
import { ShipModels3D, type ModelledIcon } from '../../source/public/client-ts/renderer/shipModels3D';
import { editShipModel, modelOptions } from '../../source/public/client-ts/editor/shipModelPanel';
import type { ModelColours } from '../../source/public/client-ts/renderer/modelColours';

const settle = () => new Promise((r) => setTimeout(r, 0));

describe('ShipModelCatalog', () => {
    it('reads entries with a model; a bad scale or height falls back to the default; the rest is kept', () => {
        expect(parseCatalog({
            Gquan: { model: 'img/3d/narn/gquan.glb', scale: 1.2, height: 30, systems: { a: 1 } },
            Bad: { model: 'b.glb', scale: -1, height: 'x' },
            Zero: { model: 'z.glb', scale: 0 },
            NoModel: { scale: 2 },
            Empty: { model: '' },
            Junk: 5
        })).toEqual({
            Gquan: { model: 'img/3d/narn/gquan.glb', scale: 1.2, height: 30, systems: { a: 1 } },
            Bad: { model: 'b.glb' },
            Zero: { model: 'z.glb' }
        });
        expect(parseCatalog(null)).toEqual({});
        expect(parseCatalog([{ model: 'a.glb' }])).toEqual({});
    });

    it('loads the file once, afresh; knows nothing until then; no file is no models', async () => {
        const asked: [string, RequestInit | undefined][] = [];
        const catalog = new ShipModelCatalog(() => (async (url: string, init?: RequestInit) => {
            asked.push([url, init]);
            return { ok: true, json: async () => ({ Gquan: { model: 'g.glb', height: 30 } }) } as Response;
        }) as typeof fetch);
        expect(catalog.loaded).toBe(false);
        expect(catalog.settingsFor('Gquan')).toBeUndefined();
        await Promise.all([catalog.load(), catalog.load()]);
        expect(asked).toEqual([[CATALOG_PATH, { cache: 'no-cache' }]]);
        expect(catalog.settingsFor('Gquan')).toEqual({ path: 'g.glb', scale: DEFAULT_MODEL_SCALE, height: 30 });
        expect(catalog.settingsFor('Other')).toBeNull();
        expect(catalog.settingsFor(undefined)).toBeNull();

        // a 404 (whatever its body says) is no file
        const missing = new ShipModelCatalog(() => (async () => ({ ok: false, json: async () => ({ Gquan: { model: 'x.glb' } }) }) as Response) as typeof fetch);
        await missing.load();
        expect([missing.loaded, missing.settingsFor('Gquan')]).toEqual([true, null]);
        const offline = new ShipModelCatalog(() => (async () => { throw new Error('offline'); }) as typeof fetch);
        await offline.load();
        expect(offline.settingsFor('Gquan')).toBeNull();
    });

    it('the editor sets and takes away entries; entries are handed out as copies', () => {
        const catalog = new ShipModelCatalog();
        catalog.set('A', { model: 'a.glb', scale: 2 });
        expect(catalog.loaded).toBe(true);
        expect(catalog.settingsFor('A')).toEqual({ path: 'a.glb', scale: 2, height: DEFAULT_MODEL_HEIGHT });
        catalog.entry('A')!.model = 'changed.glb';
        expect(catalog.entry('A')!.model).toBe('a.glb');
        catalog.set('A', null);
        expect(catalog.settingsFor('A')).toBeNull();
        expect(catalog.entry('A')).toBeNull();
    });
});

describe('ShipModels3D follows the catalog', () => {
    beforeEach(() => shipModelCatalog.setAll({}));

    function setup() {
        const loads: string[] = [];
        const models = new ShipModels3D(() => { }, null, async (path) => {
            loads.push(path);
            const model = new Group();
            model.name = path;
            model.add(new Mesh(new BoxGeometry(10, 80, 8), new MeshStandardMaterial()));
            return model;
        }, async () => null, async () => null);
        const mesh = new Object3D(), sprite = new Object3D();
        mesh.add(sprite);
        const icon: ModelledIcon = { ship: { phpclass: 'Gquan' }, mesh, size: 200, shipSprite: { mesh: sprite } };
        const holder = () => mesh.children.find((c) => c.userData.fit);
        const sync = async () => {
            models.sync([icon], true, new Scene(), 1e-3);
            await settle();
            models.sync([icon], true, new Scene(), 1e-3);
        };
        return { models, icon, sprite, holder, sync, loads };
    }

    it('reads the model of the ship\'s class; without an entry the image stays', async () => {
        const s = setup();
        await s.sync();
        expect(s.holder()).toBeUndefined();
        expect(s.loads).toEqual([]);
        shipModelCatalog.set('Gquan', { model: 'g.glb' });
        await s.sync();
        expect(s.holder()).toBeDefined();
        expect(s.sprite.visible).toBe(false);
    });

    it('applies a new scale and height at once, without reloading', async () => {
        const s = setup();
        shipModelCatalog.set('Gquan', { model: 'g.glb' });
        await s.sync();
        const holder = s.holder()!;
        const plain = holder.scale.x;
        shipModelCatalog.set('Gquan', { model: 'g.glb', scale: 1.5, height: 40 });
        await s.sync();
        expect(s.holder()).toBe(holder);
        expect(holder.scale.x).toBeCloseTo(1.5 * plain);
        expect(holder.position.z).toBeCloseTo(40 / 1e-3);
        expect(s.loads).toEqual(['g.glb']);
    });

    it('swaps in another model, and shows the image again when the model is taken away', async () => {
        const s = setup();
        shipModelCatalog.set('Gquan', { model: 'g.glb' });
        await s.sync();
        const first = s.holder()!;
        shipModelCatalog.set('Gquan', { model: 'h.glb' });
        await s.sync();
        expect(s.icon.mesh.children).not.toContain(first);
        expect(s.holder()!.getObjectByName('h.glb')).toBeDefined();
        expect(s.loads).toEqual(['g.glb', 'h.glb']);
        shipModelCatalog.set('Gquan', null);
        await s.sync();
        expect(s.holder()).toBeUndefined();
        expect(s.sprite.visible).toBe(true);
    });

    it('loads the catalog on the first sync, once, and repaints when it is in', async () => {
        let fetches = 0, repaints = 0;
        const catalog = new ShipModelCatalog(() => (async () => {
            fetches++;
            return { ok: true, json: async () => ({}) } as Response;
        }) as typeof fetch);
        const models = new ShipModels3D(() => { repaints++; }, null, async () => new Group(), async () => null, async () => null, catalog);
        models.sync([], true, new Scene(), 1e-3);
        models.sync([], true, new Scene(), 1e-3);
        await settle();
        expect([fetches, repaints, catalog.loaded]).toEqual([1, 1, true]);
        models.sync([], true, new Scene(), 1e-3);
        expect(fetches).toBe(1);
    });
});

describe('the editor\'s model panel', () => {
    afterEach(() => { document.body.innerHTML = ''; });

    function page(options: { canSave?: boolean; colours?: { modelPath: string; colours: ModelColours } | null } = {}) {
        document.body.innerHTML = `
            <aside id="seModel" hidden><select id="seModelPath"></select>
            <input id="seModelScale"><input id="seModelHeight">
            <button id="seSave"></button><div id="seSaveStatus"></div></aside>`;
        const catalog = new ShipModelCatalog();
        catalog.setAll({ Gquan: { model: 'img/3d/narn/gquan.glb', scale: 1, height: 25, systems: { a: 1 } } });
        const calls: unknown[] = [];
        let renders = 0, changes = 0;
        let shipAnswer = { ok: true, message: 'Saved to img/3d/ships.json' };
        const panel = editShipModel({
            view: { requestRender: () => { renders++; } }, catalog,
            colours: { changes: () => options.colours ?? null },
            canSave: options.canSave ?? true,
            models: ['img/3d/narn/gquan.glb', 'img/3d/centauri/primus.glb'],
            onChange: () => { changes++; },
            saveShip: async (phpclass, entry) => { calls.push(['ship', phpclass, entry]); return shipAnswer; },
            saveColours: async (path, colours) => { calls.push(['colours', path, colours]); return { ok: true, message: 'Saved to img/3d/narn/gquan.json' }; }
        });
        const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
        const type = (id: string, value: string) => {
            const input = $<HTMLInputElement | HTMLSelectElement>(id);
            input.value = value;
            input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input'));
        };
        return { panel, catalog, calls, $, type, renders: () => renders, changes: () => changes, failShip: () => { shipAnswer = { ok: false, message: 'Not saved (403)' }; } };
    }

    it('lists the models under img/3d (and the class\'s own, if missing), sorted, after "none"', () => {
        expect(modelOptions(['b.glb', 'a.glb', 'a.glb'], null)).toEqual(['a.glb', 'b.glb']);
        expect(modelOptions(['b.glb'], 'gone.glb')).toEqual(['gone.glb', 'b.glb']);
        const p = page();
        p.panel.setShip('Gquan');
        expect(p.$('seModel').hidden).toBe(false);
        expect([...p.$<HTMLSelectElement>('seModelPath').options].map((o) => o.value)).toEqual(['', 'img/3d/centauri/primus.glb', 'img/3d/narn/gquan.glb']);
        p.panel.setShip(null);
        expect(p.$('seModel').hidden).toBe(true);
    });

    it('shows the class\'s entry, or none with the defaults', () => {
        const p = page();
        p.panel.setShip('Gquan');
        expect([p.$<HTMLSelectElement>('seModelPath').value, p.$<HTMLInputElement>('seModelScale').value, p.$<HTMLInputElement>('seModelHeight').value]).toEqual(['img/3d/narn/gquan.glb', '1', '25']);
        expect(p.$<HTMLInputElement>('seModelScale').disabled).toBe(false);
        p.panel.setShip('Altarian');
        expect([p.$<HTMLSelectElement>('seModelPath').value, p.$<HTMLInputElement>('seModelScale').value, p.$<HTMLInputElement>('seModelHeight').value]).toEqual(['', String(DEFAULT_MODEL_SCALE), String(DEFAULT_MODEL_HEIGHT)]);
        expect(p.$<HTMLInputElement>('seModelScale').disabled).toBe(true);
        expect(p.$<HTMLInputElement>('seModelHeight').disabled).toBe(true);
    });

    it('a change goes into the catalog at once (keeping the rest of the entry); half typed waits', () => {
        const p = page();
        p.panel.setShip('Gquan');
        p.type('seModelScale', '1.5');
        expect(p.catalog.entry('Gquan')).toEqual({ model: 'img/3d/narn/gquan.glb', scale: 1.5, height: 25, systems: { a: 1 } });
        expect([p.renders(), p.changes(), p.$('seSaveStatus').textContent]).toEqual([1, 1, 'Not saved']);
        for (const half of ['', '-', '0', '-2']) p.type('seModelScale', half);
        p.type('seModelScale', '1.5'); // a valid scale again: only the height is half typed
        p.type('seModelHeight', '');
        expect(p.catalog.entry('Gquan')).toMatchObject({ scale: 1.5, height: 25 });
        p.type('seModelScale', '2');
        p.type('seModelHeight', '-10');
        expect(p.catalog.entry('Gquan')).toMatchObject({ scale: 2, height: -10 });
        p.type('seModelPath', 'img/3d/centauri/primus.glb');
        expect(p.catalog.entry('Gquan')!.model).toBe('img/3d/centauri/primus.glb');
        p.type('seModelPath', '');
        expect(p.catalog.entry('Gquan')).toBeNull();
        expect(p.$<HTMLInputElement>('seModelScale').disabled).toBe(true);
        // giving a class without one a model: the inputs' values with it
        p.panel.setShip('Altarian');
        p.type('seModelPath', 'img/3d/narn/gquan.glb');
        expect(p.catalog.entry('Altarian')).toEqual({ model: 'img/3d/narn/gquan.glb', scale: DEFAULT_MODEL_SCALE, height: DEFAULT_MODEL_HEIGHT });
        expect(p.$<HTMLInputElement>('seModelScale').disabled).toBe(false);
    });

    it('Save sends a changed entry, and the picked colours; an unchanged entry is not sent', async () => {
        const colours = { modelPath: 'img/3d/narn/gquan.glb', colours: { materials: { 'Material.003': '#8a1a1a' } } };
        const p = page({ colours });
        p.panel.setShip('Gquan');
        await p.panel.save();
        expect(p.calls).toEqual([['colours', 'img/3d/narn/gquan.glb', colours.colours]]);
        p.type('seModelHeight', '30');
        await p.panel.save();
        const entry: ShipModelEntry = { model: 'img/3d/narn/gquan.glb', scale: 1, height: 30, systems: { a: 1 } };
        expect(p.calls.slice(1)).toEqual([['ship', 'Gquan', entry], ['colours', 'img/3d/narn/gquan.glb', colours.colours]]);
        expect(p.$('seSaveStatus').textContent).toBe('Saved to img/3d/ships.json · Saved to img/3d/narn/gquan.json');
        // saved: the next Save does not send it again
        await p.panel.save();
        expect(p.calls.filter((c) => (c as string[])[0] === 'ship')).toHaveLength(1);
    });

    it('Save takes a model away; a failure shows, and the entry is still unsaved', async () => {
        const p = page();
        p.panel.setShip('Gquan');
        p.type('seModelPath', '');
        p.failShip();
        await p.panel.save();
        expect(p.calls).toEqual([['ship', 'Gquan', null]]);
        expect(p.$('seSaveStatus').classList.contains('is-error')).toBe(true);
        await p.panel.save();
        expect(p.calls).toHaveLength(2);
        expect(p.$<HTMLButtonElement>('seSave').disabled).toBe(false);
    });

    it('nothing changed: says so; no Save without the server\'s flag', async () => {
        const p = page();
        p.panel.setShip('Gquan');
        await p.panel.save();
        expect([p.calls, p.$('seSaveStatus').textContent]).toEqual([[], 'Nothing to save']);
        const q = page({ canSave: false });
        expect(q.$<HTMLButtonElement>('seSave').hidden).toBe(true);
    });
});
