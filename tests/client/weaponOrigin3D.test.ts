/**
 * 3D view: a shot leaves from its weapon's point on the ship's model, where the ship editor set one
 * (img/3d/ships.json "systems"): ShipModelCatalog.systemPosition, ShipModels3D.systemPoint,
 * systemOrigin3D (renderer/weaponOrigin3D.ts), LineSprite between ends at different heights, and
 * LaserEffect starting there.
 */
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Object3D, Scene, Vector3 } from 'three';
import { FIT_TO_IMAGE, ShipModels3D, type ModelledIcon } from '../../source/public/client-ts/renderer/shipModels3D';
import { ShipModelCatalog } from '../../source/public/client-ts/renderer/shipModelCatalog';
import { systemOrigin3D, type OriginScene } from '../../source/public/client-ts/renderer/weaponOrigin3D';
import { createLineSprite } from '../../source/public/client-ts/renderer/sprite/LineSprite';
import { createLaserEffect } from '../../source/public/client-ts/renderer/animationStrategy/animation/effects/LaserEffect';
import { RAISED_EFFECT_LAYER } from '../../source/public/client-ts/renderer/drawOrder';
import { Animation, type AnimationConstructor } from '../../source/public/client-ts/renderer/animationStrategy/animation/Animation';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const Z = 1e-3; // the 3D view's pressed board (webglScene BOARD_Z_SCALE_3D)
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A G'Quan-like model: 80 long along +y (Blender's nose), its box centred at (0, 40, 0). */
function glb(): Object3D {
    const model = new Group();
    const hull = new Mesh(new BoxGeometry(20, 80, 10), new MeshStandardMaterial());
    hull.position.set(0, 40, 0);
    model.add(hull);
    return model;
}

/** A pressed scene with one ship at (100, 50), facing turned by facing, its model in. */
async function shipInScene(facing: number, systems: Record<string, [number, number, number]> | undefined, height = 25) {
    const catalog = new ShipModelCatalog();
    catalog.setAll({ Gquan: { model: 'g.glb', scale: 1, height, ...(systems ? { systems } : {}) } });
    const models = new ShipModels3D(() => { }, null, async () => glb(), async () => null, catalog);
    const scene = new Scene();
    scene.scale.z = Z;
    const mesh = new Object3D();
    mesh.position.set(100, 50, 0);
    scene.add(mesh);
    const sprite = new Object3D();
    sprite.rotation.z = facing;
    mesh.add(sprite);
    const icon: ModelledIcon = { ship: { phpclass: 'Gquan', canvasSize: 400 }, mesh, size: 200, shipSprite: { mesh: sprite } };
    models.sync([icon], true, scene, Z);
    await flush();
    models.sync([icon], true, scene, Z);
    const fit = 200 * FIT_TO_IMAGE / 80; // image width 400 / 2, fitted along the 80 long hull
    return { models, scene, icon, fit, catalog };
}

describe('ShipModelCatalog.systemPosition', () => {
    it('gives a set position by class and id (a copy), else null', () => {
        const catalog = new ShipModelCatalog();
        expect(catalog.systemPosition('Gquan', 6)).toBeNull(); // not loaded
        catalog.setAll({ Gquan: { model: 'g.glb', systems: { 6: [-2, 30, 0.33] } } });
        expect(catalog.systemPosition('Gquan', 6)).toEqual([-2, 30, 0.33]);
        expect(catalog.systemPosition('Gquan', '6')).toEqual([-2, 30, 0.33]);
        catalog.systemPosition('Gquan', 6)![0] = 99;
        expect(catalog.systemPosition('Gquan', 6)![0]).toBe(-2);
        expect(catalog.systemPosition('Gquan', 9)).toBeNull();
        expect(catalog.systemPosition('Primus', 6)).toBeNull();
        expect(catalog.systemPosition(undefined, 6)).toBeNull();
    });
});

describe('ShipModels3D.systemPoint', () => {
    it('places the point on the shown model: on the board at the ship, turned with it, at the model\'s height', async () => {
        const { models, scene, icon, fit } = await shipInScene(Math.PI / 2, { 1: [0, 40, 0], 2: [0, 50, 0], 3: [3, 40, 4] });
        // the model's middle: over the ship, at its height (in the board's pressed z)
        const middle = models.systemPoint(icon, 1, scene)!;
        expect([middle.x, middle.y, middle.z * Z]).toEqual([expect.closeTo(100), expect.closeTo(50), expect.closeTo(25)]);
        // 10 towards the nose: along the ship's facing (turned a quarter: +y on the board)
        const nose = models.systemPoint(icon, 2, scene)!;
        expect([nose.x, nose.y, nose.z * Z]).toEqual([expect.closeTo(100), expect.closeTo(50 + 10 * fit), expect.closeTo(25)]);
        // to the model's right (+x, starboard) and up (+z)
        const side = models.systemPoint(icon, '3', scene)!;
        expect([side.x, side.y, side.z * Z]).toEqual([expect.closeTo(100 + 3 * fit), expect.closeTo(50), expect.closeTo(25 + 4 * fit)]);
    });

    it('is null without a position, without a model shown, or in 2D', async () => {
        const { models, scene, icon } = await shipInScene(0, { 1: [0, 40, 0] });
        expect(models.systemPoint(icon, 9, scene)).toBeNull();
        const other: ModelledIcon = { ...icon, mesh: new Object3D() };
        expect(models.systemPoint(other, 1, scene)).toBeNull();
        models.sync([icon], false, scene, Z);
        expect(models.systemPoint(icon, 1, scene)).toBeNull();
    });
});

describe('systemOrigin3D', () => {
    it('asks the 3D view\'s models, only in 3D, with a shooter and a system', () => {
        const asked: unknown[] = [];
        const scene = new Object3D();
        const shipModels = { systemPoint: (icon: ModelledIcon, id: number | string, space: Object3D) => { asked.push([icon, id, space]); return new Vector3(1, 2, 3); } };
        const shooter = {};
        expect(systemOrigin3D(shooter, 6, { view3D: true, shipModels, scene } as OriginScene)).toEqual({ x: 1, y: 2, z: 3 });
        expect(asked).toEqual([[shooter, 6, scene]]);
        expect(systemOrigin3D(shooter, 6, { view3D: false, shipModels, scene } as OriginScene)).toBeNull();
        // the comparison tests' stand-in answers view3D with something truthy, not true
        expect(systemOrigin3D(shooter, 6, { view3D: 1 as unknown as boolean, shipModels, scene } as OriginScene)).toBeNull();
        expect(systemOrigin3D(shooter, undefined, { view3D: true, shipModels, scene } as OriginScene)).toBeNull();
        expect(systemOrigin3D(null, 6, { view3D: true, shipModels, scene } as OriginScene)).toBeNull();
        expect(systemOrigin3D(shooter, 6, undefined)).toBeNull();
        expect(asked).toHaveLength(1);
        const none = { systemPoint: () => null };
        expect(systemOrigin3D(shooter, 6, { view3D: true, shipModels: none, scene } as OriginScene)).toBeNull();
    });
});

describe('LineSprite between heights', () => {
    (window as unknown as { THREE: typeof THREE }).THREE = THREE;
    const LineSprite = createLineSprite();

    /** The plane's ends and sides, in the pressed world. */
    function ends(sprite: InstanceType<typeof LineSprite>) {
        const board = new Group();
        board.scale.z = Z;
        board.add(sprite.mesh);
        board.updateMatrixWorld(true);
        const at = (x: number, y: number) => sprite.mesh.localToWorld(new Vector3(x, y, 0));
        return { a: at(-0.5, 0), b: at(0.5, 0), left: at(0, -0.5), right: at(0, 0.5), centre: at(0, 0) };
    }

    it('runs from a raised start to the board, its width level', () => {
        const sprite = new LineSprite({ x: 0, y: 0 }, { x: 1, y: 1 }, 4, 201);
        sprite.setStartAndEnd({ x: 100, y: 50, z: 25 / Z }, { x: 400, y: -350 });
        const { a, b, left, right } = ends(sprite);
        const [start, end] = a.z > b.z ? [a, b] : [b, a];
        expect(start.toArray()).toEqual([expect.closeTo(100), expect.closeTo(50), expect.closeTo(25)]);
        expect(end.toArray()).toEqual([expect.closeTo(400), expect.closeTo(-350), expect.closeTo(201 * Z)]);
        expect(left.z).toBeCloseTo(right.z);
        expect(left.distanceTo(right)).toBeCloseTo(4);
    });

    it('rises the other way too, and goes back flat for ends on the board', () => {
        const sprite = new LineSprite({ x: 0, y: 0 }, { x: 1, y: 1 }, 2, 201);
        sprite.setStartAndEnd({ x: 0, y: 0 }, { x: -30, y: 40, z: 10 / Z });
        let { a, b } = ends(sprite);
        const high = a.z > b.z ? a : b;
        expect(high.toArray()).toEqual([expect.closeTo(-30), expect.closeTo(40), expect.closeTo(10)]);
        sprite.setStartAndEnd({ x: 0, y: 0 }, { x: -30, y: 40 });
        ({ a, b } = ends(sprite));
        expect(a.z).toBeCloseTo(201 * Z);
        expect(b.z).toBeCloseTo(201 * Z);
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeCloseTo(50);
    });
});

describe('LaserEffect from a weapon\'s point', () => {
    const page = window as unknown as Record<string, unknown>;
    afterEach(() => { delete page.webglScene; });

    function laser(weaponId: number) {
        page.THREE = THREE;
        page.LineSprite = createLineSprite();
        page.ParticleEmitterContainer = class { render() { } setPosition() { } cleanUp() { } };
        page.Explosion = class { };
        page.ShipIcon = class { };
        page.gamedata = { playAudio: false };
        page.applyReplayPlaybackRate = () => { };
        const LaserEffect = createLaserEffect(Animation as unknown as AnimationConstructor);
        LaserEffect.cachedTexture = new THREE.Texture(); // no canvas or image loading here
        LaserEffect.cachedCapTexture = new THREE.Texture();
        const scene = { add: () => { }, remove: () => { } };
        const shooter = { getPosition: () => ({ x: 100, y: 50 }) };
        return new LaserEffect({ id: weaponId } as never, { x: 100, y: 50 }, shooter as never, { x: 400, y: 50 }, scene, { hit: true, time: 0, duration: 1000 });
    }

    it('starts at the set point in 3D, caps and all; elsewhere at the ship as before', () => {
        page.webglScene = { view3D: true, scene: new Object3D(), shipModels: { systemPoint: (_i: unknown, id: number) => (id === 6 ? new Vector3(90, 60, 25 / Z) : null) } };
        const from = laser(6);
        from.render(0, 500, 0, 16, 1, false, false);
        expect(from.startCaps.map((cap) => cap.position.toArray())).toEqual([[90, 60, 25 / Z], [90, 60, 25 / Z]]);
        const mesh = from.lasers[0]!.mesh as Object3D;
        expect([mesh.position.x, mesh.position.y]).toEqual([expect.closeTo((90 + 400) / 2, -1), expect.closeTo(55, -1)]);
        expect(mesh.position.z).toBeCloseTo((25 / Z + 201) / 2);

        // drawn with the models: after them, depth-tested (drawOrder), writing no depth; the board end's caps stay flat
        for (const raised of [...from.lasers.map((l) => l.mesh), ...from.startCaps] as Any[]) {
            expect([raised.userData.solid3D, raised.userData.renderLayer, raised.material.depthWrite]).toEqual([true, RAISED_EFFECT_LAYER, false]);
        }
        expect(from.endCaps[0].userData.solid3D).toBeUndefined();
        // back to 2D: flat again, as it was
        page.webglScene = { view3D: false };
        from.render(0, 600, 500, 16, 1, false, false);
        for (const flat of from.lasers.map((l) => l.mesh) as Any[]) {
            expect([flat.userData.solid3D, flat.userData.renderLayer, flat.material.depthWrite]).toEqual([undefined, undefined, true]);
        }
        expect([from.startCaps[0].userData.solid3D, from.startCaps[0].material.depthWrite]).toEqual([undefined, false]);
        expect(from.startCaps[0].position.z).toBe(201);

        const unset = laser(7); // no point set: the ship's centre, give or take the offset, on the board
        unset.render(0, 500, 0, 16, 1, false, false);
        const cap = unset.startCaps[0].position;
        expect(Math.abs(cap.x - 100)).toBeLessThanOrEqual(4);
        expect(Math.abs(cap.y - 50)).toBeLessThanOrEqual(4);
        expect(cap.z).toBe(201);
        expect((unset.lasers[0]!.mesh as Object3D).rotation.y).toBe(0);
    });
});
