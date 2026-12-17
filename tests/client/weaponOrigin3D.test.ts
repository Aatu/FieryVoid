/**
 * 3D view: a shot leaves from its weapon's point on the ship's model, where the ship editor set one
 * (img/3d/ships.json "systems"): ShipModelCatalog.systemPosition, ShipModels3D.systemPoint,
 * systemOrigin3D (renderer/weaponOrigin3D.ts), LineSprite between ends at different heights, and
 * LaserEffect starting there.
 */
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Object3D, Scene, Vector3 } from 'three';
import { FIT_TO_IMAGE, HIT_STANDOFF, HULL_AIM_SHARE, ShipModels3D, type ModelledIcon } from '../../source/public/client-ts/renderer/shipModels3D';
import { ShipModelCatalog } from '../../source/public/client-ts/renderer/shipModelCatalog';
import { ModelImpact, emitterMeshes, fighterWith, raiseMeshes, systemOrigin3D, type OriginScene } from '../../source/public/client-ts/renderer/weaponOrigin3D';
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

/** A flight of two fighters, at (100, 50) and (130, 50) on the board, each with its own model. */
async function flightInScene() {
    const catalog = new ShipModelCatalog();
    catalog.setAll({ Frazi: { model: 'f.glb', scale: 1, height: 10 } });
    const models = new ShipModels3D(() => { }, null, async () => glb(), async () => null, catalog);
    const scene = new Scene();
    scene.scale.z = Z;
    const mesh = new Object3D();
    scene.add(mesh);
    const sprites = [100, 130].map((x) => {
        const sprite = new Object3D();
        sprite.position.set(x, 50, 0);
        mesh.add(sprite);
        return { mesh: sprite };
    });
    const icon: ModelledIcon = { ship: { phpclass: 'Frazi', canvasSize: 100 }, mesh, size: 50, shipSprite: null, fighterSprites: sprites };
    models.sync([icon], true, scene, Z);
    await flush();
    models.sync([icon], true, scene, Z);
    return { models, scene, icon, sprites };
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
    it('asks the 3D view\'s models, only in 3D, with a shooter: the system\'s point, else the model\'s middle', () => {
        const asked: unknown[] = [];
        const scene = new Object3D();
        const shipModels = {
            systemPoint: (icon: ModelledIcon, id: number | string, space: Object3D) => { asked.push([icon, id, space]); return id === 6 ? new Vector3(1, 2, 3) : null; },
            centrePoint: (icon: ModelledIcon, space: Object3D) => { asked.push(['centre', icon, space]); return new Vector3(7, 8, 9); }
        };
        const shooter = {};
        const at = (view3D: unknown, models: unknown = shipModels) => ({ view3D, shipModels: models, scene }) as unknown as OriginScene;
        expect(systemOrigin3D(shooter, 6, at(true))).toEqual({ x: 1, y: 2, z: 3 });
        expect(asked).toEqual([[shooter, 6, scene]]);
        expect(systemOrigin3D(shooter, 9, at(true))).toEqual({ x: 7, y: 8, z: 9 });
        expect(systemOrigin3D(shooter, undefined, at(true))).toEqual({ x: 7, y: 8, z: 9 });
        expect(asked).toHaveLength(4);
        expect(systemOrigin3D(shooter, 6, at(false))).toBeNull();
        // the comparison tests' stand-in answers view3D with something truthy, not true
        expect(systemOrigin3D(shooter, 6, at(1))).toBeNull();
        expect(systemOrigin3D(null, 6, at(true))).toBeNull();
        expect(systemOrigin3D(shooter, 6, undefined)).toBeNull();
        expect(asked).toHaveLength(4);
        expect(systemOrigin3D(shooter, 6, at(true, { systemPoint: () => null, centrePoint: () => null }))).toBeNull();
    });
});

describe('a flight\'s fighters (each its own model)', () => {
    it('ShipModels3D finds each fighter\'s model by its sprite; the flight as a whole has none', async () => {
        const { models, scene, icon, sprites } = await flightInScene();
        const second = models.centrePoint({ ship: icon.ship, fighterSprite: sprites[1]! }, scene)!;
        expect([second.x, second.y, second.z * Z]).toEqual([expect.closeTo(130), expect.closeTo(50), expect.closeTo(10)]);
        expect(models.centrePoint({ ship: icon.ship, fighterSprite: sprites[0]! }, scene)!.x).toBeCloseTo(100);
        expect(models.centrePoint(icon, scene)).toBeNull();
        const local = models.hitPoint({ ship: icon.ship, fighterSprite: sprites[1]! }, [], new Vector3(1000, 50, 10 / Z), scene, () => 0.5)!;
        expect(models.modelPoint({ ship: icon.ship, fighterSprite: sprites[1]! }, local, scene)!.x).toBeGreaterThan(130);
    });

    // a FlightIcon: its ship's systems are the fighters' craft (each carrying its weapons); its fighters
    // sparse by craft id, each drawn by the sprite at its location
    const spriteA = { name: 'A' }, spriteB = { name: 'B' }, spriteC = { name: 'C' };
    const sparse = (...fighters: { id: number }[]) => { const list: never[] = []; for (const f of fighters) list[f.id] = f as never; return list; };
    const flight = () => ({
        ship: { phpclass: 'Frazi', systems: { 1: { id: 1, systems: { 2: { id: 2 } } }, 4: { id: 4, systems: { 5: { id: 5 } } }, 7: { id: 7, systems: [{ id: 8 }] } } },
        fighters: sparse({ id: 1, location: 0, destroyed: true } as never, { id: 4, location: 1 } as never, { id: 7, location: 2 } as never),
        fighterSprites: [spriteA, spriteB, spriteC]
    });
    const owners = (asked: unknown[]) => asked.map((a) => ((a as unknown[])[0] as { fighterSprite?: object }).fighterSprite);

    it('fighterWith: the fighter whose craft is, or carries, one of the systems', () => {
        const f = flight();
        expect(fighterWith(f, [5])).toBe(f.fighters[4]);
        expect(fighterWith(f, ['8'])).toBe(f.fighters[7]);
        expect(fighterWith(f, [9, 4])).toBe(f.fighters[4]);
        expect(fighterWith(f, [9])).toBeUndefined();
        expect(fighterWith({ ship: { systems: { 3: { id: 3 } } }, fighters: [] } as never, [3])).toBeUndefined();
    });

    it('a shot leaves from the fighter carrying the weapon; without one, from the first still flying', () => {
        const asked: unknown[] = [];
        const scene = new Object3D();
        const shipModels = {
            systemPoint: () => null,
            centrePoint: (owner: unknown) => { asked.push([owner]); return new Vector3(1, 2, 3); }
        };
        const page = { view3D: true, shipModels, scene } as unknown as OriginScene;
        const f = flight();
        expect(systemOrigin3D(f, 2, page)).toEqual({ x: 1, y: 2, z: 3 }); // destroyed or not, it fired
        systemOrigin3D(f, 8, page);
        systemOrigin3D(f, undefined, page);
        systemOrigin3D(f, 99, page);
        expect(owners(asked)).toEqual([spriteA, spriteC, spriteB, spriteB]);
        expect((asked[0] as { ship: unknown }[])[0]!.ship).toBe(f.ship);
        // all down: any of them; no sprite: nothing to leave from
        expect(systemOrigin3D({ ship: {}, fighters: [{ id: 1, location: 0, destroyed: true }], fighterSprites: [spriteA] }, undefined, page)).toEqual({ x: 1, y: 2, z: 3 });
        expect(owners(asked.slice(-1))).toEqual([spriteA]);
        expect(systemOrigin3D({ ship: {}, fighters: [{ id: 1 }], fighterSprites: [spriteA] }, 2, page)).toBeNull(); // no location
        // not drawn (no sprite at its location): not the first flying
        systemOrigin3D({ ship: {}, fighters: [{ id: 1, location: 5 }, { id: 4, location: 1 }], fighterSprites: [spriteA, spriteB] }, undefined, page);
        expect(owners(asked.slice(-1))).toEqual([spriteB]);
        expect(systemOrigin3D({ ship: {}, fighters: [{ id: 1, location: 1 }], fighterSprites: [spriteA] }, 2, page)).toBeNull(); // no sprite there
    });

    it('a hit lands on the fighter it damaged, else on one still flying picked at random, anywhere on its hull', () => {
        const asked: unknown[] = [];
        const scene = new Object3D();
        const shipModels = {
            hitPoint: (owner: unknown, ids: unknown) => { asked.push([owner, ids]); return new Vector3(); },
            modelPoint: () => new Vector3()
        };
        const page = { view3D: true, shipModels, scene } as unknown as OriginScene;
        const from = { x: 0, y: 0, z: 0 };
        new ModelImpact(flight(), [7]).point(from, page);
        new ModelImpact(flight(), [], () => 0).point(from, page);
        new ModelImpact(flight(), [], () => 0.99).point(from, page);
        const rolls = [0, 0.99];
        const once = new ModelImpact(flight(), [], () => rolls.shift()!);
        once.point(from, page);
        once.point(from, page);
        expect(owners(asked)).toEqual([spriteC, spriteB, spriteC, spriteB]);
        expect(asked.map((a) => (a as unknown[])[1])).toEqual([[], [], [], []]);
        // the same fighter each frame: the spot is in its model's frame
        const drawnOn: unknown[] = [];
        const tracking = { ...page, shipModels: { ...shipModels, modelPoint: (owner: unknown) => { drawnOn.push(owner); return new Vector3(); } } } as unknown as OriginScene;
        const again = new ModelImpact(flight(), [], (() => { const r = [0, 0.99, 0.99]; return () => r.shift()!; })());
        again.point(from, tracking);
        again.point(from, tracking);
        expect(owners(drawnOn.map((o) => [o]))).toEqual([spriteB, spriteB]);
        expect(new ModelImpact({ ship: {}, fighters: [] }, [1]).point(from, page)).toBeNull();
    });
});

describe('ShipModels3D.hitPoint: where a shot meets the target\'s hull', () => {
    // the hit stands off the hull towards the shooter. The hull: 20 wide, 80 long (+y, the nose), 10 high, centred (0, 40, 0); the ship at (100, 50), nose along board +x
    const boardOf = (models: ShipModels3D, icon: ModelledIcon, scene: Scene, local: Vector3) => {
        const p = models.modelPoint(icon, local, scene)!;
        return [p.x, p.y, p.z * Z];
    };
    const ahead = (x = 1000) => new Vector3(x, 50, 25 / Z); // a shooter dead ahead, at the model's height

    it('aims at a damaged system with a position: inside the hull, where the shot goes in, a standoff out', async () => {
        const { models, scene, icon, fit } = await shipInScene(0, { 5: [0, 40, 0] });
        const local = models.hitPoint(icon, [5], ahead(), scene, () => 0.5)!;
        expect(boardOf(models, icon, scene, local)).toEqual([expect.closeTo(100 + 40 * fit + HIT_STANDOFF), expect.closeTo(50), expect.closeTo(25)]);
        // from the other side: the stern face
        const back = models.hitPoint(icon, [5], ahead(-1000), scene, () => 0.5)!;
        expect(boardOf(models, icon, scene, back)).toEqual([expect.closeTo(100 - 40 * fit - HIT_STANDOFF), expect.closeTo(50), expect.closeTo(25)]);
    });

    it('a set position the shot does not reach through the hull is hit as it is; one of several at random', async () => {
        const { models, scene, icon } = await shipInScene(0, { 5: [0, 40, 30], 6: [0, 40, 0] });
        expect(models.hitPoint(icon, [5], ahead(), scene, () => 0.5)!.toArray()).toEqual([0, 40, 30]); // high over the hull
        // one standing out in front of the hull: the shot stops there, not at the hull behind it
        const { models: m2, scene: s2, icon: i2 } = await shipInScene(0, { 8: [0, 100, 0] });
        expect(m2.hitPoint(i2, [8], ahead(), s2, () => 0.5)!.toArray()).toEqual([0, 100, 0]);
        expect(models.hitPoint(icon, [5, 6, 7], ahead(), scene, () => 0)!.toArray()).toEqual([0, 40, 30]);
        expect(models.hitPoint(icon, [5, 6, 7], ahead(), scene, () => 0.99)!.y).toBeCloseTo(80 + HIT_STANDOFF / (200 * FIT_TO_IMAGE / 80)); // 6, on the nose
    });

    it('no system with a position: a random aim inside the model, met on the hull', async () => {
        const { models, scene, icon, fit } = await shipInScene(0, { 5: [0, 40, 0] });
        const rolls = [0.5, 0.5, 0.5];
        const random = () => rolls.shift() ?? 0.5;
        const local = models.hitPoint(icon, [9], ahead(), scene, random)!; // 9 has no position
        expect(rolls).toHaveLength(0);
        expect(boardOf(models, icon, scene, local)[0]).toBeCloseTo(100 + 40 * fit + HIT_STANDOFF);
        // an aim off to one side (still inside the middle half) comes in on the same face, beside it
        const side = models.hitPoint(icon, [], ahead(), scene, () => 1)!;
        expect(side.x).toBeCloseTo(20 * HULL_AIM_SHARE / 2, 0);
        expect(side.y).toBeGreaterThan(79);
        expect(models.hitPoint(icon, [], ahead(), scene, () => 1)!.z).toBeCloseTo(10 * HULL_AIM_SHARE / 2, 0);
    });

    it('is null without a model shown', async () => {
        const { models, scene, icon } = await shipInScene(0, undefined);
        models.sync([icon], false, scene, Z);
        expect(models.hitPoint(icon, [], ahead(), scene)).toBeNull();
        expect(models.modelPoint(icon, new Vector3(), scene)).toBeNull();
        expect(models.centrePoint(icon, scene)).toBeNull();
    });

    it('the model\'s middle, for a shot from a ship without a position for its weapon', async () => {
        const { models, scene, icon } = await shipInScene(0, undefined);
        const p = models.centrePoint(icon, scene)!;
        expect([p.x, p.y, p.z * Z]).toEqual([expect.closeTo(100), expect.closeTo(50), expect.closeTo(25)]);
    });
});

describe('ModelImpact', () => {
    it('places the hit once, from the first shooter point, and keeps it on the same spot of the model', () => {
        const scene = new Object3D();
        const asked: unknown[] = [];
        let shift = 0;
        const shipModels = {
            hitPoint: (icon: unknown, ids: unknown, from: Vector3) => { asked.push([icon, ids, from.toArray()]); return new Vector3(1, 2, 3); },
            modelPoint: (_icon: unknown, local: Vector3) => local.clone().addScalar(shift)
        };
        const page = { view3D: true, shipModels, scene } as unknown as OriginScene;
        const target = {};
        const impact = new ModelImpact(target, [5, 6]);
        expect(impact.point({ x: 0, y: 0, z: 201 }, { view3D: false } as OriginScene)).toBeNull();
        expect(impact.point({ x: 9, y: 8, z: 7 }, page)).toEqual({ x: 1, y: 2, z: 3 });
        shift = 10; // the ship moved: the hit moves with it, not re-placed
        expect(impact.point({ x: 0, y: 0, z: 0 }, page)).toEqual({ x: 11, y: 12, z: 13 });
        expect(asked).toEqual([[target, [5, 6], [9, 8, 7]]]);
        expect(new ModelImpact(null, []).point({ x: 0, y: 0, z: 0 }, page)).toBeNull();
    });
});

describe('raiseMeshes', () => {
    it('draws meshes with the models, writing no depth; back flat, as they were', () => {
        const beam = new Mesh(new BoxGeometry(), new MeshStandardMaterial());
        const glow = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ depthWrite: false }));
        raiseMeshes([beam, glow], true);
        expect([beam.userData.solid3D, beam.userData.renderLayer, beam.material.depthWrite, glow.material.depthWrite]).toEqual([true, RAISED_EFFECT_LAYER, false, false]);
        raiseMeshes([beam, glow], true); // again: no change, the flat depthWrite kept
        raiseMeshes([beam, glow], false);
        expect([beam.userData.solid3D, beam.userData.renderLayer, beam.material.depthWrite, glow.material.depthWrite]).toEqual([undefined, undefined, true, false]);
        expect(emitterMeshes({ emitters: [{ emitter: { mesh: beam } }] })).toEqual([beam]);
        expect(emitterMeshes(null)).toEqual([]);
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

    function laser(weaponId: number, args: Record<string, unknown> = {}) {
        page.THREE = THREE;
        page.LineSprite = createLineSprite();
        page.ParticleEmitterContainer = class {
            emitters = [{ emitter: { mesh: new Mesh(new BoxGeometry(), new MeshStandardMaterial({ depthWrite: false })) } }];
            at: unknown = null;
            render() { } setPosition(pos: unknown) { this.at = pos; } cleanUp() { }
        };
        page.Explosion = class { };
        page.ShipIcon = class { };
        page.gamedata = { playAudio: false };
        page.applyReplayPlaybackRate = () => { };
        const LaserEffect = createLaserEffect(Animation as unknown as AnimationConstructor);
        LaserEffect.cachedTexture = new THREE.Texture(); // no canvas or image loading here
        LaserEffect.cachedCapTexture = new THREE.Texture();
        const scene = { add: () => { }, remove: () => { } };
        const shooter = { getPosition: () => ({ x: 100, y: 50 }) };
        return new LaserEffect({ id: weaponId } as never, { x: 100, y: 50 }, shooter as never, { x: 400, y: 50 }, scene, { hit: true, time: 0, duration: 1000, ...args });
    }

    it('starts at the set point in 3D, caps and all; elsewhere at the ship as before', () => {
        page.webglScene = { view3D: true, scene: new Object3D(), shipModels: { systemPoint: (_i: unknown, id: number) => (id === 6 ? new Vector3(90, 60, 25 / Z) : null), centrePoint: () => null } };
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

    it('a hit lands on the target\'s model, once the shot is under way; there it stays, the explosion with it', () => {
        const target = {};
        const asked: unknown[] = [];
        page.webglScene = {
            view3D: true, scene: new Object3D(), shipModels: {
                systemPoint: () => new Vector3(90, 60, 25 / Z), centrePoint: () => null,
                hitPoint: (icon: unknown, ids: unknown, from: Vector3) => { asked.push([icon, ids, from.toArray()]); return new Vector3(1, 2, 3); },
                modelPoint: () => new Vector3(380, 52, 24 / Z)
            }
        };
        const shot = laser(6, { time: 100, targetIcon: target, hitSystems: [5] });
        shot.render(0, 50, 0, 16, 1, false, false); // not yet fired: not placed
        expect(asked).toEqual([]);
        expect(shot.impactAt).toBeNull();
        shot.render(0, 400, 50, 16, 1, false, false);
        shot.render(0, 900, 400, 16, 1, false, false);
        expect(asked).toEqual([[target, [5], [90, 60, 25 / Z]]]);
        expect(shot.impactAt).toEqual({ x: 380, y: 52, z: 24 / Z });
        expect(shot.endCaps.map((cap) => cap.position.toArray())).toEqual([[380, 52, 24 / Z], [380, 52, 24 / Z]]); // no drift
        expect((shot.particleEmitter as unknown as { at: unknown }).at).toEqual({ x: 380, y: 52, z: 24 / Z });
        const raisedEnd = [...shot.endCaps, (shot.particleEmitter as unknown as { emitters: { emitter: { mesh: Object3D } }[] }).emitters[0]!.emitter.mesh];
        for (const mesh of raisedEnd) expect(mesh.userData.renderLayer).toBe(RAISED_EFFECT_LAYER);

        // a miss, or no target given: no impact on the model
        expect(laser(6, { hit: false, targetIcon: target }).impact).toBeUndefined();
        expect(laser(6).impact).toBeUndefined();
        // 2D: flat again, the end and its explosion back on the board
        page.webglScene = { view3D: false };
        shot.render(0, 950, 900, 16, 1, false, false);
        expect(shot.impactAt).toBeNull();
        expect(shot.endCaps[0].position.z).toBe(201);
        for (const mesh of raisedEnd) expect(mesh.userData.renderLayer).toBeUndefined();
    });
});

describe('ParticleEmitterContainer.setPosition with a height', () => {
    it('raises its emitters, and puts them back at their own z without one', async () => {
        const { createParticleEmitterContainer } = await import('../../source/public/client-ts/renderer/animationStrategy/animation/ParticleEmitterContainer');
        const Container = createParticleEmitterContainer(Animation as unknown as AnimationConstructor);
        const pool = new Container({}, 10, class { mesh = new Object3D(); getParticle() { return { index: 0 }; } } as never);
        pool.getParticle(pool);
        const mesh = pool.emitters[0]!.emitter.mesh as Object3D;
        mesh.position.z = 201;
        pool.setPosition({ x: 5, y: 6 });
        expect(mesh.position.toArray()).toEqual([5, 6, 201]);
        pool.setPosition({ x: 5, y: 6, z: 25000 });
        pool.setPosition({ x: 7, y: 8, z: 24000 });
        expect(mesh.position.toArray()).toEqual([7, 8, 24000]);
        pool.setPosition({ x: 1, y: 2 });
        expect(mesh.position.toArray()).toEqual([1, 2, 201]);
        expect(mesh.userData.flatZ).toBeUndefined();
    });
});
