/**
 * Ship editor: a system's position on its 3D model (editor/systemPositions.ts, selectSystems in
 * editor/shipEditor.ts). Clicking a system in the ship window selects it; x, y, z (the model's own
 * frame, Blender's) move a white sphere that is a child of the model, with a faint copy drawn over
 * the hull for systems inside the ship.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { Box3, BoxGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, Vector3 } from 'three';
import {
    MARKER_HIDDEN_OPACITY, MARKER_SIZE, SystemMarker, SystemPositions, catalogStore, modelCentre, systemKey, systemLabel
} from '../../source/public/client-ts/editor/systemPositions';
import { selectSystems } from '../../source/public/client-ts/editor/shipEditor';
import { ShipModels3D, type ModelledIcon } from '../../source/public/client-ts/renderer/shipModels3D';
import { Scene } from 'three';
import { ShipModelCatalog, shipModelCatalog } from '../../source/public/client-ts/renderer/shipModelCatalog';

const box = new Box3(new Vector3(-18, 31, -8), new Vector3(18, 112, 8)); // the Primus .glb's extent

describe('systemPositions', () => {
    it('names a system with its section, and keys it by ship class and id', () => {
        expect(systemLabel({ id: 5, displayName: 'Twin Array', name: 'twinArray', location: 1 })).toBe('Twin Array (Front)');
        expect(systemLabel({ id: 9, name: 'reactor', location: 0 })).toBe('reactor (Primary)');
        expect(systemLabel({ id: 3 })).toBe('System 3');
        expect(systemKey('Primus', { id: 5 })).toBe('Primus#5');
    });

    it('starts a system at the model\'s centre without keeping it, then keeps what is set, by class and id', () => {
        const positions = new SystemPositions();
        expect(modelCentre(box)).toEqual({ x: 0, y: 71.5, z: 0 });
        expect(positions.getOrCentre('Primus', 5, box)).toEqual({ x: 0, y: 71.5, z: 0 });
        expect(positions.get('Primus', 5)).toBeUndefined();
        positions.set('Primus', 5, { x: 8, y: 100, z: 3 });
        expect(positions.getOrCentre('Primus', 5, box)).toEqual({ x: 8, y: 100, z: 3 });
        expect(positions.get('Primus', '5')).toEqual({ x: 8, y: 100, z: 3 });
        expect(positions.get('Altarian', 5)).toBeUndefined();
        expect(positions.getOrCentre('Primus', 6, null)).toEqual({ x: 0, y: 0, z: 0 });
    });

    it('hands out copies, so an edit goes through set; keeps a thousandth', () => {
        const positions = new SystemPositions();
        positions.set('A', 1, { x: 1.23456, y: -0.0004, z: 2 });
        positions.get('A', 1)!.x = 98;
        expect(positions.get('A', 1)).toEqual({ x: 1.235, y: -0, z: 2 });
    });

    it('in the catalog: the class\'s entry\'s systems, by id; a class without a model keeps none', () => {
        const catalog = new ShipModelCatalog();
        catalog.setAll({ Primus: { model: 'p.glb', systems: { 12: [1, 2, 3] } } });
        let changes = 0;
        const positions = new SystemPositions(catalogStore(catalog, () => { changes++; }));
        expect(positions.get('Primus', 12)).toEqual({ x: 1, y: 2, z: 3 });
        positions.set('Primus', 5, { x: 8, y: 100, z: 3 });
        expect(catalog.entry('Primus')).toEqual({ model: 'p.glb', systems: { 12: [1, 2, 3], 5: [8, 100, 3] } });
        expect(changes).toBe(1);
        positions.set('Altarian', 5, { x: 1, y: 1, z: 1 });
        expect(catalog.entry('Altarian')).toBeNull();
        expect(positions.get('Altarian', 5)).toBeUndefined();
        expect(changes).toBe(1);
    });
});

describe('SystemMarker', () => {
    it('is a child of the model at the position, sized to the model, drawn after it', () => {
        const marker = new SystemMarker();
        const model = new Object3D();
        marker.place({ model, box }, { x: 8, y: 100, z: 3 });
        expect(marker.root.parent).toBe(model);
        expect(marker.root.position.toArray()).toEqual([8, 100, 3]);
        expect(marker.root.scale.x).toBeCloseTo(81 * MARKER_SIZE);
        expect(marker.root.visible).toBe(true);
        marker.root.traverse((o) => {
            expect(o.userData.renderLayer).toBe(2);
            expect(o.userData.solid3D).toBe(true);
        });
    });

    it('shows through the hull: a faint copy without depth test', () => {
        const marker = new SystemMarker();
        const hidden = marker.hidden.material as MeshBasicMaterial;
        const solid = marker.solid.material as MeshBasicMaterial;
        expect([hidden.depthTest, hidden.opacity, hidden.color.getHex()]).toEqual([false, MARKER_HIDDEN_OPACITY, 0xffffff]);
        expect([solid.depthTest, solid.opacity, solid.color.getHex()]).toEqual([true, 1, 0xffffff]);
    });

    it('hides without a model or a position, and follows a new model', () => {
        const marker = new SystemMarker();
        const first = new Object3D(), second = new Object3D();
        marker.place({ model: first, box }, { x: 0, y: 0, z: 0 });
        marker.place(null, { x: 0, y: 0, z: 0 });
        expect(marker.root.visible).toBe(false);
        marker.place({ model: second, box }, null);
        expect(marker.root.visible).toBe(false);
        marker.place({ model: second, box }, { x: 1, y: 2, z: 3 });
        expect(marker.root.parent).toBe(second);
        expect(first.children).not.toContain(marker.root);
    });
});

describe('ShipModels3D.modelOf', () => {
    it('gives the loaded model and its extent in its own frame', async () => {
        const glb = new Group();
        const mesh = new Mesh(new BoxGeometry(36, 81, 16), new MeshStandardMaterial());
        mesh.position.set(0, 71.5, 0);
        glb.add(mesh);
        const models = new ShipModels3D(() => { }, null, async () => glb, async () => null);
        const mesh3 = new Object3D(), sprite = new Object3D();
        mesh3.add(sprite);
        shipModelCatalog.setAll({ P: { model: 'p.glb' } });
        const icon: ModelledIcon = { ship: { phpclass: 'P' }, mesh: mesh3, size: 200, shipSprite: { mesh: sprite } };
        expect(models.modelOf(icon)).toBeNull();
        models.sync([icon], true, new Scene(), 1e-3);
        await new Promise((r) => setTimeout(r, 0));
        models.sync([icon], true, new Scene(), 1e-3);
        const found = models.modelOf(icon)!;
        expect(found.box.min.toArray()).toEqual([-18, 31, -8]);
        expect(found.box.max.toArray()).toEqual([18, 112, 8]);
        // a point added to the model sits where the .glb puts it: its mesh's centre is the model's
        const point = new Object3D();
        point.position.set(0, 71.5, 0);
        found.model.add(point);
        mesh3.updateMatrixWorld(true);
        const world = point.getWorldPosition(new Vector3());
        expect(world.x).toBeCloseTo(0);
        expect(world.y).toBeCloseTo(0);
    });
});

describe('selectSystems', () => {
    afterEach(() => { document.body.innerHTML = ''; });

    function page() {
        document.body.innerHTML = `
            <div id="shipWindowsReact"><div id="icon5"><span id="inner5"></span></div><div id="icon6"></div></div>
            <aside id="seSystem" hidden><button id="seSystemClose"></button><strong id="seSystemName"></strong>
            <div id="seSystemFields"><input id="seSystemX"><input id="seSystemY"><input id="seSystemZ"><button id="seSystemCentre"></button></div></aside>`;
        const markers: unknown[] = [];
        const lobbyEvents: string[] = [];
        let updates = 0;
        let closed = 0;
        const view = { setMarker: (p: unknown) => markers.push(p), modelBox: () => box };
        const host = {
            uiEvents: { handler: ((name: string) => { lobbyEvents.push(name); }) as ((name: string, payload?: unknown) => void) | null, setHandler(h: (name: string, payload?: unknown) => void) { this.handler = h; } },
            weaponManager: { isSelectedWeapon: (_s: unknown) => false },
            shipWindowManagerReact: { update: () => { updates++; }, closeAll: () => { closed++; } }
        };
        const systems = selectSystems(view as never, host);
        const twin = { id: 5, displayName: 'Twin Array', location: 1 };
        const other = { id: 6, displayName: 'Twin Array', location: 1 };
        const $ = (id: string) => document.getElementById(id)!;
        const hover = (system: object, element: Element) => host.uiEvents.handler!('SystemMouseOver', { system, element });
        const click = (id: string) => $(id).dispatchEvent(new MouseEvent('click', { bubbles: true }));
        return { systems, host, markers, lobbyEvents, updates: () => updates, closed: () => closed, twin, other, $, hover, click };
    }

    it('selects the system clicked in the window: its name, x y z from the model centre, the marker', () => {
        const p = page();
        p.systems.setShip({ phpclass: 'Primus', shipClass: 'Primus Battlecruiser' });
        expect(p.$('seSystem').hidden).toBe(true);
        p.systems.open();
        expect(p.$('seSystem').hidden).toBe(false);
        expect(p.$('seSystemFields').hidden).toBe(true);
        expect(p.$('seSystemName').textContent).toBe('Click a system in the ship window');
        p.hover(p.twin, p.$('icon5'));
        p.click('inner5');
        expect(p.$('seSystemFields').hidden).toBe(false);
        expect(p.$('seSystemName').textContent).toBe('Twin Array (Front)');
        expect(['X', 'Y', 'Z'].map((a) => (p.$('seSystem' + a) as HTMLInputElement).value)).toEqual(['0', '71.5', '0']);
        expect(p.markers.at(-1)).toEqual({ x: 0, y: 71.5, z: 0 });
        // the window shows it selected, and still gets its hover info from the lobby
        expect(p.host.weaponManager.isSelectedWeapon(p.twin)).toBe(true);
        expect(p.host.weaponManager.isSelectedWeapon(p.other)).toBe(false);
        expect(p.updates()).toBeGreaterThan(0);
        expect(p.lobbyEvents).toEqual(['SystemMouseOver']);
    });

    it('selects only a click on the hovered icon, and nothing after the pointer leaves it', () => {
        const p = page();
        p.systems.setShip({ phpclass: 'Primus', shipClass: 'P' });
        p.systems.open();
        p.hover(p.twin, p.$('icon5'));
        p.click('icon6');
        expect(p.systems.selected()).toBeNull();
        p.host.uiEvents.handler!('SystemMouseOut');
        p.click('inner5');
        expect(p.systems.selected()).toBeNull();
    });

    it('moves the marker as x y z are typed, keeps the position per system, and a new ship clears the selection', () => {
        const p = page();
        p.systems.setShip({ phpclass: 'Primus', shipClass: 'P' });
        p.systems.open();
        p.hover(p.twin, p.$('icon5'));
        p.click('icon5');
        const type = (axis: string, value: string) => {
            const input = p.$('seSystem' + axis) as HTMLInputElement;
            input.value = value;
            input.dispatchEvent(new Event('input'));
        };
        type('X', '8'); type('Y', '100'); type('Z', '3');
        expect(p.markers.at(-1)).toEqual({ x: 8, y: 100, z: 3 });
        type('Z', ''); // half typed: nothing moves
        expect(p.markers.at(-1)).toEqual({ x: 8, y: 100, z: 3 });
        expect(p.systems.positions.get('Primus', 5)).toEqual({ x: 8, y: 100, z: 3 });

        p.hover(p.other, p.$('icon6'));
        p.click('icon6');
        p.hover(p.twin, p.$('icon5'));
        p.click('icon5');
        expect((p.$('seSystemY') as HTMLInputElement).value).toBe('100');

        p.$('seSystemCentre').click();
        expect(p.markers.at(-1)).toEqual({ x: 0, y: 71.5, z: 0 });

        p.systems.setShip({ phpclass: 'Altarian', shipClass: 'A' });
        expect(p.systems.selected()).toBeNull();
        expect(p.systems.isOpen()).toBe(false);
        expect(p.closed()).toBe(1);
        expect(p.$('seSystem').hidden).toBe(true);
        expect(p.markers.at(-1)).toBeNull();
        expect(p.host.weaponManager.isSelectedWeapon(p.twin)).toBe(false);
    });

    it('selects nothing until opened, and its X closes the panel and the ship window, keeping the positions', () => {
        const p = page();
        p.systems.open(); // no ship yet: stays shut
        expect(p.systems.isOpen()).toBe(false);
        p.systems.setShip({ phpclass: 'Primus', shipClass: 'P' });
        expect(p.closed()).toBe(0); // nothing was open
        p.hover(p.twin, p.$('icon5'));
        p.click('icon5');
        expect(p.systems.selected()).toBeNull();
        expect(p.markers.at(-1)).toBeNull();

        p.systems.open();
        p.click('icon5');
        expect(p.systems.selected()?.key).toBe('Primus#5');
        p.$('seSystemClose').click();
        expect(p.systems.isOpen()).toBe(false);
        expect(p.systems.selected()).toBeNull();
        expect(p.$('seSystem').hidden).toBe(true);
        expect(p.markers.at(-1)).toBeNull();
        expect(p.closed()).toBe(1);
        expect(p.host.weaponManager.isSelectedWeapon(p.twin)).toBe(false);
        p.click('icon5');
        expect(p.systems.selected()).toBeNull();

        // opened again: the position typed before is still there
        p.systems.open();
        p.click('icon5');
        expect(p.markers.at(-1)).toEqual({ x: 0, y: 71.5, z: 0 });
    });
});
