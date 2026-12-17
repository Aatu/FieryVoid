/**
 * Which ship class is drawn with which model (renderer/shipModelCatalog.ts, img/3d/ships.json): the
 * client's own data, keyed by class; the 3D view follows a changed entry (the ship editor), and the
 * editor's model panel (editor/shipModelPanel.ts) changes and saves it with the model's colours.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Object3D, Scene } from 'three';
import {
    CATALOG_PATH, DEFAULT_MODEL_HEIGHT, DEFAULT_MODEL_SCALE, MAX_SPIN_RPM, ShipModelCatalog, parseCatalog, parseSpin, parseSystems, shipModelCatalog, type ShipModelEntry
} from '../../source/public/client-ts/renderer/shipModelCatalog';
import { ShipModels3D, type ModelledIcon } from '../../source/public/client-ts/renderer/shipModels3D';
import { DEFAULT_SPIN_AXIS, DEFAULT_SPIN_RPM, editShipModel, modelOptions, postShip, spinParts } from '../../source/public/client-ts/editor/shipModelPanel';

const settle = () => new Promise((r) => setTimeout(r, 0));

describe('ShipModelCatalog', () => {
    it('reads entries with a model; a bad scale or height falls back to the default; the rest is kept', () => {
        expect(parseCatalog({
            Gquan: { model: 'img/3d/narn/gquan.glb', scale: 1.2, height: 30, notes: 'kept' },
            Bad: { model: 'b.glb', scale: -1, height: 'x' },
            Zero: { model: 'z.glb', scale: 0 },
            NoModel: { scale: 2 },
            Empty: { model: '' },
            Junk: 5
        })).toEqual({
            Gquan: { model: 'img/3d/narn/gquan.glb', scale: 1.2, height: 30, notes: 'kept' },
            Bad: { model: 'b.glb' },
            Zero: { model: 'z.glb' }
        });
        // colours: only well-formed ones; none left, none at all
        expect(parseCatalog({
            A: { model: 'a.glb', materials: { m: '#8A1A1A', bad: 'red' } },
            B: { model: 'b.glb', materials: { bad: 'red' } },
            C: { model: 'c.glb', materials: 'x' }
        })).toEqual({ A: { model: 'a.glb', materials: { m: '#8a1a1a' } }, B: { model: 'b.glb' }, C: { model: 'c.glb' } });
        // spin: only a well-formed one
        expect(parseCatalog({
            A: { model: 'a.glb', spin: { node: 'Ring', axis: 'y', rpm: -2.5 } },
            B: { model: 'b.glb', spin: { node: 'Ring', axis: 'w', rpm: 2 } },
            C: { model: 'c.glb', spin: { node: '', axis: 'x', rpm: 2 } },
            D: { model: 'd.glb', spin: { node: 'Ring', axis: 'x', rpm: 61 } },
            E: { model: 'e.glb', spin: { node: 'Ring', axis: 'x', rpm: '2' } },
            F: { model: 'f.glb', spin: 'x' }
        })).toEqual({
            A: { model: 'a.glb', spin: { node: 'Ring', axis: 'y', rpm: -2.5 } },
            B: { model: 'b.glb' }, C: { model: 'c.glb' }, D: { model: 'd.glb' }, E: { model: 'e.glb' }, F: { model: 'f.glb' }
        });
        expect(parseSpin({ node: 'Ring', axis: 'z', rpm: MAX_SPIN_RPM })).toEqual({ node: 'Ring', axis: 'z', rpm: MAX_SPIN_RPM });
        expect(parseSpin(null)).toBeNull();
        // system positions: [x, y, z] of numbers, by id; none left, no key
        expect(parseCatalog({
            A: { model: 'a.glb', systems: { 12: [1.5, -2, 30], 3: [1, 2], x: [1, '2', 3], y: 'z', z: [1, 2, Infinity] } },
            B: { model: 'b.glb', systems: { 3: [1, 2, 3, 4] } },
            C: { model: 'c.glb', systems: 'none' }
        })).toEqual({ A: { model: 'a.glb', systems: { 12: [1.5, -2, 30] } }, B: { model: 'b.glb' }, C: { model: 'c.glb' } });
        expect(parseSystems([[1, 2, 3]])).toEqual({ 0: [1, 2, 3] });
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
        expect(catalog.settingsFor('Gquan')).toEqual({ path: 'g.glb', scale: DEFAULT_MODEL_SCALE, height: 30, materials: {}, palette: {}, camo: {}, decal: {}, text: {}, spin: null, pearl: {} });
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
        expect(catalog.settingsFor('A')).toEqual({ path: 'a.glb', scale: 2, height: DEFAULT_MODEL_HEIGHT, materials: {}, palette: {}, camo: {}, decal: {}, text: {}, spin: null, pearl: {} });
        // entries and their colours are copies both ways
        const entry = { model: 'a.glb', materials: { m: '#000000' } };
        catalog.set('A', entry);
        entry.materials.m = '#ffffff';
        catalog.entry('A')!.materials!.m = '#ffffff';
        catalog.settingsFor('A')!.materials.m = '#ffffff';
        expect(catalog.settingsFor('A')!.materials).toEqual({ m: '#000000' });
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
        }, async () => null);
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
        const models = new ShipModels3D(() => { repaints++; }, null, async () => new Group(), async () => null, catalog);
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

    function page(options: { canSave?: boolean } = {}) {
        document.body.innerHTML = `
            <aside id="seModel" hidden><select id="seModelPath"></select>
            <input id="seModelScale"><input id="seModelHeight">
            <select id="seSpinNode"></select><select id="seSpinAxis"><option value="x"></option><option value="y"></option><option value="z"></option></select><input id="seSpinRpm">
            <button id="seSave"></button><div id="seSaveStatus"></div></aside>`;
        const catalog = new ShipModelCatalog();
        catalog.setAll({ Gquan: { model: 'img/3d/narn/gquan.glb', scale: 1, height: 25, materials: { 'Material.001': '#000000' }, notes: 'kept' } });
        const calls: unknown[] = [];
        let renders = 0, changes = 0;
        let shipAnswer = { ok: true, message: 'Saved to img/3d/ships.json' };
        const panel = editShipModel({
            view: { requestRender: () => { renders++; } }, catalog,
            canSave: options.canSave ?? true,
            models: ['img/3d/narn/gquan.glb', 'img/3d/centauri/primus.glb'],
            onChange: () => { changes++; },
            saveShip: async (phpclass, entry) => { calls.push(['ship', phpclass, entry]); return shipAnswer; }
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
        expect(p.catalog.entry('Gquan')).toEqual({ model: 'img/3d/narn/gquan.glb', scale: 1.5, height: 25, materials: { 'Material.001': '#000000' }, notes: 'kept' });
        expect([p.renders(), p.changes(), p.$('seSaveStatus').textContent]).toEqual([1, 1, 'Not saved']);
        for (const half of ['', '-', '0', '-2']) p.type('seModelScale', half);
        p.type('seModelScale', '1.5'); // a valid scale again: only the height is half typed
        p.type('seModelHeight', '');
        expect(p.catalog.entry('Gquan')).toMatchObject({ scale: 1.5, height: 25 });
        p.type('seModelScale', '2');
        p.type('seModelHeight', '-10');
        expect(p.catalog.entry('Gquan')).toMatchObject({ scale: 2, height: -10 });
        // another model: its colours start from the .glb's; the rest stays
        p.type('seModelPath', 'img/3d/centauri/primus.glb');
        expect(p.catalog.entry('Gquan')).toEqual({ model: 'img/3d/centauri/primus.glb', scale: 2, height: -10, notes: 'kept' });
        p.type('seModelPath', '');
        expect(p.catalog.entry('Gquan')).toBeNull();
        expect(p.$<HTMLInputElement>('seModelScale').disabled).toBe(true);
        // giving a class without one a model: the inputs' values with it
        p.panel.setShip('Altarian');
        p.type('seModelPath', 'img/3d/narn/gquan.glb');
        expect(p.catalog.entry('Altarian')).toEqual({ model: 'img/3d/narn/gquan.glb', scale: DEFAULT_MODEL_SCALE, height: DEFAULT_MODEL_HEIGHT });
        expect(p.$<HTMLInputElement>('seModelScale').disabled).toBe(false);
    });

    it('spin: the model\'s parts to pick from; a picked part spins, on its axis at its rpm; half typed waits', () => {
        const p = page();
        p.panel.setShip('Gquan');
        const node = p.$<HTMLSelectElement>('seSpinNode');
        const options = () => [...node.options].map((o) => o.value);
        // no model in yet: only "none"; the axis and rpm wait for a part
        expect(options()).toEqual(['']);
        expect([node.disabled, p.$<HTMLSelectElement>('seSpinAxis').disabled, p.$<HTMLInputElement>('seSpinRpm').disabled]).toEqual([false, true, true]);
        expect([p.$<HTMLSelectElement>('seSpinAxis').value, p.$<HTMLInputElement>('seSpinRpm').value]).toEqual([DEFAULT_SPIN_AXIS, String(DEFAULT_SPIN_RPM)]);
        const model = new Group();
        model.name = 'Scene';
        const hull = new Mesh(new BoxGeometry(1, 1, 1));
        hull.name = 'Hull';
        const ring = new Group();
        ring.name = 'Ring';
        const marker = new Group();
        marker.name = 'systemMarker';
        model.add(hull, ring, marker);
        p.panel.setModel(model);
        expect(options()).toEqual(['', 'Hull', 'Ring']);
        p.type('seSpinNode', 'Ring');
        expect(p.catalog.entry('Gquan')!.spin).toEqual({ node: 'Ring', axis: DEFAULT_SPIN_AXIS, rpm: DEFAULT_SPIN_RPM });
        expect(p.$<HTMLInputElement>('seSpinRpm').disabled).toBe(false);
        p.type('seSpinAxis', 'z');
        p.type('seSpinRpm', '-1.5');
        expect(p.catalog.entry('Gquan')!.spin).toEqual({ node: 'Ring', axis: 'z', rpm: -1.5 });
        for (const half of ['', '-', '61', '-100']) p.type('seSpinRpm', half);
        expect(p.catalog.entry('Gquan')!.spin).toEqual({ node: 'Ring', axis: 'z', rpm: -1.5 });
        p.type('seSpinRpm', '3');
        // shown again: the entry's spin
        p.panel.setShip('Gquan');
        expect([node.value, p.$<HTMLSelectElement>('seSpinAxis').value, p.$<HTMLInputElement>('seSpinRpm').value]).toEqual(['Ring', 'z', '3']);
        expect(options()).toEqual(['', 'Ring']); // the entry's part, before the model is in
        // none: no spin
        p.type('seSpinNode', '');
        expect(p.catalog.entry('Gquan')!.spin).toBeUndefined();
        expect(p.$<HTMLInputElement>('seSpinRpm').disabled).toBe(true);
        // another model spins nothing (its parts are others)
        p.type('seSpinRpm', '3');
        p.panel.setModel(model);
        p.type('seSpinNode', 'Ring');
        p.type('seModelPath', 'img/3d/centauri/primus.glb');
        expect(p.catalog.entry('Gquan')!.spin).toBeUndefined();
        expect(node.value).toBe('');
        expect(spinParts(null)).toEqual([]);
    });

    it('picked colours go into the entry; none left takes them out', () => {
        const p = page();
        p.panel.setColours({ 'Material.003': '#8a1a1a' }); // no ship yet: nothing
        p.panel.setShip('Gquan');
        p.panel.setColours({ 'Material.003': '#8a1a1a' });
        expect(p.catalog.entry('Gquan')!.materials).toEqual({ 'Material.003': '#8a1a1a' });
        expect(p.$('seSaveStatus').textContent).toBe('Not saved');
        p.panel.setColours({});
        expect(p.catalog.entry('Gquan')).toEqual({ model: 'img/3d/narn/gquan.glb', scale: 1, height: 25, notes: 'kept' });
        p.panel.setShip('Altarian'); // no model, no entry: nothing to colour
        p.panel.setColours({ a: '#000000' });
        expect(p.catalog.entry('Altarian')).toBeNull();
    });

    it('a change elsewhere in the entry (system positions) shows as not saved, for a shown ship only', () => {
        const p = page();
        p.panel.changed();
        expect(p.$('seSaveStatus').textContent).toBe('');
        p.panel.setShip('Gquan');
        p.panel.changed();
        expect(p.$('seSaveStatus').textContent).toBe('Not saved');
    });

    it('Save sends the changed entry, colours and all, once', async () => {
        const p = page();
        p.panel.setShip('Gquan');
        p.type('seModelHeight', '30');
        p.panel.setColours({ 'Material.003': '#8a1a1a' });
        await p.panel.save();
        const entry: ShipModelEntry = { model: 'img/3d/narn/gquan.glb', scale: 1, height: 30, materials: { 'Material.003': '#8a1a1a' }, notes: 'kept' };
        expect(p.calls).toEqual([['ship', 'Gquan', entry]]);
        expect(p.$('seSaveStatus').textContent).toBe('Saved to img/3d/ships.json');
        // saved: the next Save does not send it again
        await p.panel.save();
        expect(p.calls).toHaveLength(1);
        expect(p.$('seSaveStatus').textContent).toBe('Nothing to save');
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

describe('postShip', () => {
    afterEach(() => { vi.unstubAllGlobals(); });

    it('posts the class\'s whole entry to shipEditorSave.php, and reads the reply', async () => {
        const sent: [string, RequestInit][] = [];
        const reply = (status: number, body: unknown) => vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
            sent.push([url, init]);
            return { ok: status === 200, status, json: async () => body };
        });
        reply(200, { file: 'img/3d/ships.json' });
        const entry = { model: 'img/3d/narn/gquan.glb', scale: 1.5, height: 30, materials: { 'Material.003': '#941100' } };
        expect(await postShip('Gquan', entry)).toEqual({ ok: true, message: 'Saved to img/3d/ships.json' });
        expect(sent[0]![0]).toBe('shipEditorSave.php');
        expect(sent[0]![1].method).toBe('POST');
        expect(JSON.parse(sent[0]![1].body as string)).toEqual({ phpclass: 'Gquan', ...entry, spin: null, systems: {}, camo: null, decal: null, text: null, pearl: null, player: null, launch: null, dock: null });
        // a spin goes with it
        const spinning = { ...entry, spin: { node: 'Ring', axis: 'z' as const, rpm: -2 }, systems: { '12': [1, 2, 3] as [number, number, number] } };
        await postShip('Gquan', spinning);
        expect(JSON.parse(sent.pop()![1].body as string)).toEqual({ phpclass: 'Gquan', ...spinning, camo: null, decal: null, text: null, pearl: null, player: null, launch: null, dock: null });
        // no model: the model goes, with its colours
        await postShip('Gquan', null);
        expect(JSON.parse(sent[1]![1].body as string)).toEqual({ phpclass: 'Gquan', model: null, materials: {}, spin: null, systems: {}, camo: null, decal: null, text: null, pearl: null, player: null, launch: null, dock: null });
        reply(403, { error: 'Saving works on a local server only.' });
        expect(await postShip('Gquan', entry)).toEqual({ ok: false, message: 'Saving works on a local server only.' });
        vi.stubGlobal('fetch', async () => { throw new Error('offline'); });
        expect((await postShip('Gquan', entry)).ok).toBe(false);
    });
});
