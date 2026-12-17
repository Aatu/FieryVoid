/**
 * 3d-renderer: ship models (renderer/shipModels3D.ts). A ship whose class has a model (img/3d/ships.json,
 * shipModelCatalog.ts) shows its
 * model instead of its image in the 3D view; in 2D the image is back. The model is fitted to the
 * image (length, centre, nose along +x) and keeps its depth test in the flattened 3D board.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Box3, BoxGeometry, DirectionalLight, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, Quaternion, Scene, Vector3 } from 'three';
import { AMBIENT_COLOR, AMBIENT_INTENSITY, DEFAULT_MODEL_HEIGHT, RIM_COLOR, RIM_ELEVATION, SUN_COLOR, FIT_TO_IMAGE, SHADOW_MAP_SIZE, SPIN_PHASE_STEP, SUN_DIRECTION, SUN_INTENSITY, shadowRadius, ShipModels3D, fetchModel, fitModel, spinAngle, type ModelledIcon } from '../../source/public/client-ts/renderer/shipModels3D';
import { assignDrawOrder } from '../../source/public/client-ts/renderer/drawOrder';
import { shipModelCatalog } from '../../source/public/client-ts/renderer/shipModelCatalog';

beforeEach(() => shipModelCatalog.setAll({}));

/** A stand-in model shaped like the Primus file: Z-up, long along y (nose at +y), off-centre. */
function testModel(): Group {
    const model = new Group();
    const hull = new Mesh(new BoxGeometry(20, 80, 8), new MeshStandardMaterial());
    hull.position.set(10, 5, 4); // x 0..20, y -35..45, z 0..8
    const nose = new Object3D();
    nose.name = 'nose';
    nose.position.set(10, 45, 4);
    model.add(hull, nose);
    return model;
}

/** A ship icon; with a model path, its class (named after the settings) has that model in the catalog. */
function icon(modelPath: string | null, facing = 0, settings: { scale?: number; height?: number } = {}): ModelledIcon {
    const mesh = new Object3D();
    const sprite = new Object3D();
    sprite.rotation.z = facing;
    mesh.add(sprite);
    const phpclass = modelPath ? `${modelPath}@${settings.scale ?? ''}/${settings.height ?? ''}` : 'NoModel';
    if (modelPath) shipModelCatalog.set(phpclass, { model: modelPath, ...settings });
    return { ship: { phpclass }, mesh, size: 200, shipSprite: { mesh: sprite } };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('fitModel', () => {
    it('makes the model as long as the image, centred, nose along +x', () => {
        const holder = fitModel(testModel(), 100);
        const fit = holder.userData.fit as number;
        expect(fit).toBeCloseTo(100 * FIT_TO_IMAGE / 80);
        holder.scale.setScalar(fit);
        holder.updateMatrixWorld(true);
        const box = new Box3().setFromObject(holder);
        expect(box.max.x - box.min.x).toBeCloseTo(100 * FIT_TO_IMAGE);
        expect(box.max.y - box.min.y).toBeCloseTo(20 * fit);
        expect((box.min.x + box.max.x) / 2).toBeCloseTo(0);
        expect((box.min.y + box.max.y) / 2).toBeCloseTo(0);
        expect((box.min.z + box.max.z) / 2).toBeCloseTo(0);
        const nose = holder.getObjectByName('nose')!.getWorldPosition(new Vector3());
        expect(nose.x).toBeCloseTo(box.max.x);
    });

    it('scales by modelScale', () => {
        const holder = fitModel(testModel(), 100, 1.5);
        expect(holder.userData.fit).toBeCloseTo(1.5 * 100 * FIT_TO_IMAGE / 80);
    });

    it('makes every mesh cast and receive shadows', () => {
        const meshes = fitModel(testModel(), 100).getObjectsByProperty('isMesh', true);
        expect(meshes.length).toBeGreaterThan(0);
        for (const mesh of meshes) expect([mesh.castShadow, mesh.receiveShadow]).toEqual([true, true]);
    });

    it('marks every part to draw after the board, with its depth test', () => {
        const holder = fitModel(testModel(), 100);
        holder.traverse((object) => {
            expect(object.userData.solid3D).toBe(true);
            expect(object.userData.renderLayer).toBe(1);
            // in the transparent pass, so the transparent board cannot be drawn over it
            const material = (object as Mesh).material as MeshStandardMaterial | undefined;
            if (material) expect([material.transparent, material.opacity]).toEqual([true, 1]);
        });
    });
});

describe('ShipModels3D.sync', () => {
    it('swaps the sprite for the model in 3D and back in 2D; ships without a model are left alone', async () => {
        const load = vi.fn(async () => testModel());
        const onLoaded = vi.fn();
        const models = new ShipModels3D(onLoaded, null, load);
        const scene = new Scene();
        const primus = icon('img/3d/primus.glb', 1.2);
        const other = icon(null);

        models.sync([primus, other], true, scene, 1e-3);
        // still loading: the image stays
        expect(primus.shipSprite!.mesh.visible).toBe(true);
        await flush();
        expect(load).toHaveBeenCalledTimes(1);
        expect(onLoaded).toHaveBeenCalled();

        models.sync([primus, other], true, scene, 1e-3);
        const holder = primus.mesh.children.find((c) => c.userData.fit)!;
        expect(holder).toBeDefined();
        expect(holder.visible).toBe(true);
        expect(primus.shipSprite!.mesh.visible).toBe(false);
        expect(holder.rotation.z).toBeCloseTo(1.2);
        const fit = holder.userData.fit as number;
        expect(holder.scale.toArray()).toEqual([fit, fit, fit / 1e-3]);
        // hovers DEFAULT_MODEL_HEIGHT game units over the pressed-flat board
        scene.add(primus.mesh);
        scene.scale.z = 1e-3;
        scene.updateMatrixWorld(true);
        expect(holder.getWorldPosition(new Vector3()).z).toBeCloseTo(DEFAULT_MODEL_HEIGHT);
        expect(other.mesh.children).toHaveLength(1);
        expect(other.shipSprite!.mesh.visible).toBe(true);
        expect(scene.children.some((c) => (c as { isLight?: boolean }).isLight)).toBe(true);

        // the facing follows the sprite, which setFacing still turns
        primus.shipSprite!.mesh.rotation.z = -0.5;
        models.sync([primus], true, scene, 1e-3);
        expect(holder.rotation.z).toBeCloseTo(-0.5);

        models.sync([primus, other], false, scene, 1);
        expect(holder.visible).toBe(false);
        expect(primus.shipSprite!.mesh.visible).toBe(true);

        // one load per file, however many ships use it
        models.sync([primus, icon('img/3d/primus.glb')], true, scene, 1e-3);
        expect(load).toHaveBeenCalledTimes(1);
    });

    it('gives each fighter of a flight a model of its own, where its sprite is, following destroyed fighters', async () => {
        const models = new ShipModels3D(() => { }, null, async () => testModel());
        const scene = new Scene();
        shipModelCatalog.set('Frazi', { model: 'frazi.glb', scale: 0.1 });
        // as FlightIcon: no shipSprite; the fighters' sprites in a turning group, laid out in formation
        const mesh = new Object3D();
        const formation = new Object3D();
        formation.rotation.z = 0.7;
        mesh.add(formation);
        const sprites = [[19, 0], [6, -11], [6, 11]].map(([x, y]) => {
            const sprite = new Object3D();
            sprite.position.set(x!, y!, 1);
            formation.add(sprite);
            return { mesh: sprite };
        });
        const flight: ModelledIcon = { ship: { phpclass: 'Frazi', canvasSize: 200 }, mesh, size: 34, shipSprite: null, fighterSprites: sprites };
        // FlightIcon hides a destroyed fighter's sprite
        sprites[2]!.mesh.visible = false;

        models.sync([flight], true, scene, 1e-3);
        await flush();
        models.sync([flight], true, scene, 1e-3);
        const holders = sprites.map((sprite) => sprite.mesh.children.find((c) => c.userData.fit)!);
        expect(holders.every(Boolean)).toBe(true);
        for (const [i, sprite] of sprites.entries()) {
            // the sprite is left out of the drawing; its visibility stays the flight's
            expect(sprite.mesh.layers.isEnabled(0)).toBe(false);
            expect(sprite.mesh.visible).toBe(i !== 2);
            expect(holders[i]!.visible).toBe(true);
            // the flight turns the sprites, so the model does not turn on its own
            expect(holders[i]!.rotation.z).toBe(0);
        }
        // sized against the art (canvasSize), as the ship editor shows it, not the flight's small icon
        const fit = holders[0]!.userData.fit as number;
        expect(fit).toBeCloseTo(100 * FIT_TO_IMAGE / 80);
        expect(holders[0]!.scale.x).toBeCloseTo(fit * 0.1);
        // at its fighter's place, the formation's turn included
        scene.add(mesh);
        scene.updateMatrixWorld(true);
        const at = holders[1]!.getWorldPosition(new Vector3());
        const expected = new Vector3(6, -11, 0).applyAxisAngle(new Vector3(0, 0, 1), 0.7);
        expect(at.x).toBeCloseTo(expected.x);
        expect(at.y).toBeCloseTo(expected.y);

        models.sync([flight], false, scene, 1);
        for (const [i, sprite] of sprites.entries()) {
            expect(sprite.mesh.layers.isEnabled(0)).toBe(true);
            expect(sprite.mesh.visible).toBe(i !== 2);
            expect(holders[i]!.visible).toBe(false);
        }
    });

    it('uses the class\'s scale and height', async () => {
        const models = new ShipModels3D(() => { }, null, async () => testModel());
        const scene = new Scene();
        const ship = icon('a.glb', 0, { scale: 2, height: 40 });
        const plain = icon('a.glb');
        models.sync([ship, plain], true, scene, 1e-3);
        await flush();
        models.sync([ship, plain], true, scene, 1e-3);
        const holder = ship.mesh.children.find((c) => c.userData.fit)!;
        const plainHolder = plain.mesh.children.find((c) => c.userData.fit)!;
        expect(holder.scale.x).toBeCloseTo(2 * plainHolder.scale.x);
        expect(holder.scale.z).toBeCloseTo(2 * plainHolder.scale.z);
        scene.add(ship.mesh);
        scene.scale.z = 1e-3;
        scene.updateMatrixWorld(true);
        expect(holder.getWorldPosition(new Vector3()).z).toBeCloseTo(40);
    });

    it('lights the models with the sun and a fill, the sun\'s height kept on the pressed board', async () => {
        const models = new ShipModels3D(() => { }, null, async () => testModel());
        const scene = new Scene();
        const ship = icon('a.glb');
        models.sync([ship], true, scene, 1e-3);
        await flush();
        models.sync([ship], true, scene, 1e-3);
        const sun = scene.getObjectByName('sun') as Object3D & { intensity: number };
        const ambient = scene.getObjectByName('ambient') as Object3D & { intensity: number };
        expect(sun.intensity).toBe(SUN_INTENSITY);
        expect(ambient.intensity).toBe(AMBIENT_INTENSITY);
        // the colours come from the constants (a warm sun, a cool fill and rim as tuned)
        const color = (name: string) => (scene.getObjectByName(name) as DirectionalLight).color.getHex();
        expect([color('sun'), color('ambient'), color('rim')]).toEqual([SUN_COLOR, AMBIENT_COLOR, RIM_COLOR]);
        scene.scale.z = 1e-3;
        scene.updateMatrixWorld(true);
        const direction = sun.getWorldPosition(new Vector3()).normalize();
        expect(direction.toArray().map((v) => +v.toFixed(6))).toEqual(new Vector3(...SUN_DIRECTION).normalize().toArray().map((v) => +v.toFixed(6)));
    });

    it('aims the sun\'s shadow map at the view, sized to it', async () => {
        const models = new ShipModels3D(() => { }, null, async () => testModel());
        const scene = new Scene();
        const ship = icon('a.glb');
        const focus = { x: 500, y: -200, radius: shadowRadius(0.5, 1024, 768) };
        models.sync([ship], true, scene, 1e-3, focus);
        await flush();
        models.sync([ship], true, scene, 1e-3, focus);
        const sun = scene.getObjectByName('sun') as DirectionalLight;
        expect(sun.castShadow).toBe(true);
        expect(sun.shadow.mapSize.toArray()).toEqual([SHADOW_MAP_SIZE, SHADOW_MAP_SIZE]);
        expect(focus.radius).toBeCloseTo(0.5 * 1280 * 0.75);
        const camera = sun.shadow.camera;
        expect([camera.left, camera.right, camera.top, camera.bottom]).toEqual([-focus.radius, focus.radius, focus.radius, -focus.radius]);
        scene.scale.z = 1e-3;
        scene.updateMatrixWorld(true);
        const target = sun.target.getWorldPosition(new Vector3());
        expect(target.toArray()).toEqual([500, -200, 0]);
        // from the target, the sun lies along SUN_DIRECTION in true (unpressed) board space
        const toSun = sun.getWorldPosition(new Vector3()).sub(target);
        const expected = new Vector3(...SUN_DIRECTION).normalize();
        expect(toSun.clone().normalize().distanceTo(expected)).toBeLessThan(1e-9);
        expect(toSun.length()).toBeLessThan(camera.far);
    });

    it('keeps the rim light behind the ships as the camera sees them, whichever way it turns', async () => {
        const models = new ShipModels3D(() => { }, null, async () => testModel());
        const scene = new Scene();
        const ship = icon('a.glb');
        for (const yaw of [0, 90, 210]) {
            const focus = { x: 100, y: 50, radius: 500, yaw };
            models.sync([ship], true, scene, 1e-3, focus);
            await flush();
            models.sync([ship], true, scene, 1e-3, focus);
            const rim = scene.getObjectByName('rim') as DirectionalLight;
            scene.scale.z = 1e-3;
            scene.updateMatrixWorld(true);
            const toRim = rim.getWorldPosition(new Vector3()).sub(rim.target.getWorldPosition(new Vector3())).normalize();
            // the camera sits at Rz(yaw) (0, -1) from the target (CameraRig3D): the rim light is on the other side
            const rad = yaw * Math.PI / 180;
            const towardCamera = new Vector3(Math.sin(rad), -Math.cos(rad), 0);
            expect(toRim.dot(towardCamera)).toBeCloseTo(-Math.cos(RIM_ELEVATION * Math.PI / 180));
            expect(Math.asin(toRim.z) * 180 / Math.PI).toBeCloseTo(RIM_ELEVATION);
            expect(rim.target.getWorldPosition(new Vector3()).toArray()).toEqual([100, 50, 0]);
        }
    });

    it('keeps the image when the model fails to load', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => { });
        const models = new ShipModels3D(() => { }, null, async () => { throw new Error('404'); });
        const ship = icon('missing.glb');
        models.sync([ship], true, new Scene(), 1e-3);
        await flush();
        models.sync([ship], true, new Scene(), 1e-3);
        expect(ship.shipSprite!.mesh.visible).toBe(true);
        expect(ship.mesh.children).toHaveLength(1);
        expect(warn).toHaveBeenCalled();
        warn.mockRestore();
    });
});

describe('spin: a part of the model turning on its own', () => {
    /** The stand-in model with a part named Ring, turned a little in the file. */
    function spinningModel(): Group {
        const model = testModel();
        const ring = new Group();
        ring.name = 'Ring';
        ring.rotation.set(0.1, 0, 0);
        ring.add(new Mesh(new BoxGeometry(30, 4, 30), new MeshStandardMaterial()));
        model.add(ring);
        return model;
    }

    function ship(id: number, spin: { node: string; axis: 'x' | 'y' | 'z'; rpm: number } | undefined, x = 0): ModelledIcon {
        const mesh = new Object3D(), sprite = new Object3D();
        mesh.position.x = x;
        mesh.add(sprite);
        return { ship: { id, phpclass: 'Spinner' }, mesh, size: 200, shipSprite: { mesh: sprite } };
    }

    const ringOf = (models: ShipModels3D, icon: ModelledIcon) => models.modelOf(icon)!.model.getObjectByName('Ring')!;
    const file = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.1);
    const turned = (angle: number, axis = new Vector3(0, 1, 0)) => file.clone().multiply(new Quaternion().setFromAxisAngle(axis, angle));

    it('turns rpm times a minute, each ship from its own start', () => {
        const spin = { node: 'Ring', axis: 'y' as const, rpm: 2 };
        expect(spinAngle(spin, 0)).toBe(0);
        expect(spinAngle(spin, 7500)).toBeCloseTo(Math.PI / 2); // a quarter of a turn in 7.5 s at 2 rpm
        expect(spinAngle(spin, 30000)).toBeCloseTo(0); // a whole turn: back to the start (0..2 pi)
        expect(spinAngle({ ...spin, rpm: -2 }, 7500)).toBeCloseTo(3 * Math.PI / 2);
        expect(spinAngle(spin, 0, 1)).toBeCloseTo(SPIN_PHASE_STEP * Math.PI / 180);
        for (const t of [0, 1234, 99999]) {
            expect(spinAngle(spin, t, 7)).toBeGreaterThanOrEqual(0);
            expect(spinAngle(spin, t, 7)).toBeLessThan(2 * Math.PI);
        }
    });

    it('turns the named part on its own axis, from the file\'s rotation; other parts stay; taken away, it goes back', async () => {
        shipModelCatalog.set('Spinner', { model: 's.glb', spin: { node: 'Ring', axis: 'y', rpm: 2 } });
        const models = new ShipModels3D(() => { }, null, async () => spinningModel());
        const scene = new Scene();
        const a = ship(0, undefined), b = ship(1, undefined);
        models.sync([a, b], true, scene, 1e-3, undefined, 0);
        await flush();
        models.sync([a, b], true, scene, 1e-3, undefined, 7500);
        const ring = ringOf(models, a);
        expect(ring.quaternion.angleTo(turned(Math.PI / 2))).toBeLessThan(1e-6);
        // the other ship: its own clone, its own start
        expect(ringOf(models, b)).not.toBe(ring);
        expect(ringOf(models, b).quaternion.angleTo(turned(spinAngle({ node: 'Ring', axis: 'y', rpm: 2 }, 7500, 1)))).toBeLessThan(1e-6);
        // the rest of the model does not turn
        const hull = models.modelOf(a)!.model.children[0]!;
        expect(hull.quaternion.angleTo(new Quaternion())).toBeLessThan(1e-9);
        // another axis, at once
        shipModelCatalog.set('Spinner', { model: 's.glb', spin: { node: 'Ring', axis: 'z', rpm: 2 } });
        models.sync([a], true, scene, 1e-3, undefined, 7500);
        expect(ring.quaternion.angleTo(turned(Math.PI / 2, new Vector3(0, 0, 1)))).toBeLessThan(1e-6);
        // no spin (or a part the model does not have): back as the file has it
        shipModelCatalog.set('Spinner', { model: 's.glb' });
        models.sync([a], true, scene, 1e-3, undefined, 9000);
        expect(ring.quaternion.angleTo(file)).toBeLessThan(1e-6);
        shipModelCatalog.set('Spinner', { model: 's.glb', spin: { node: 'Ring', axis: 'z', rpm: 2 } });
        models.sync([a], true, scene, 1e-3, undefined, 7500);
        shipModelCatalog.set('Spinner', { model: 's.glb', spin: { node: 'Nothing', axis: 'z', rpm: 2 } });
        models.sync([a], true, scene, 1e-3, undefined, 9000);
        expect(ring.quaternion.angleTo(file)).toBeLessThan(1e-6);
    });

    it('asks for frames only while a turning part is in view, in 3D', async () => {
        shipModelCatalog.set('Spinner', { model: 's.glb', spin: { node: 'Ring', axis: 'y', rpm: 2 } });
        const models = new ShipModels3D(() => { }, null, async () => spinningModel());
        const scene = new Scene();
        const near = ship(0, undefined, 100), far = ship(1, undefined, 5000);
        const focus = { x: 0, y: 0, radius: 1000 };
        models.sync([near, far], true, scene, 1e-3, focus, 0);
        expect(models.spinningInView).toBe(false); // not loaded yet
        await flush();
        models.sync([near, far], true, scene, 1e-3, focus, 0);
        expect(models.spinningInView).toBe(true);
        models.sync([far], true, scene, 1e-3, focus, 0);
        expect(models.spinningInView).toBe(false);
        models.sync([near], false, scene, 1, focus, 0);
        expect(models.spinningInView).toBe(false);
        shipModelCatalog.set('Spinner', { model: 's.glb', spin: { node: 'Ring', axis: 'y', rpm: 0 } });
        models.sync([near], true, scene, 1e-3, focus, 0);
        expect(models.spinningInView).toBe(false);
        shipModelCatalog.set('Spinner', { model: 's.glb', spin: { node: 'Nothing', axis: 'y', rpm: 2 } });
        models.sync([near], true, scene, 1e-3, focus, 0);
        expect(models.spinningInView).toBe(false);
    });
});

describe('draw order in the flat 3D board', () => {
    it('turns the board\'s depth test off but leaves a model\'s on', () => {
        const scene = new Scene();
        const board = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial());
        const holder = fitModel(testModel(), 100);
        scene.add(board, holder);
        scene.updateMatrixWorld();
        assignDrawOrder(scene, 1e-3, true);
        expect(board.material.depthTest).toBe(false);
        holder.traverse((object) => {
            const material = (object as Mesh).material as MeshStandardMaterial | undefined;
            if (material) expect(material.depthTest).toBe(true);
        });
        const hull = holder.getObjectsByProperty('isMesh', true)[0]!;
        expect(hull.renderOrder).toBeGreaterThan(board.renderOrder);
    });
});

describe('loading a model', () => {
    it('asks the server again every time, so a new export shows on the next page load', async () => {
        const calls: unknown[][] = [];
        await fetchModel('img/3d/centauri/primus.glb', (async (...args: unknown[]) => { calls.push(args); return new Response('x'); }) as typeof fetch);
        expect(calls).toEqual([['img/3d/centauri/primus.glb', { cache: 'no-cache' }]]);
    });
});
