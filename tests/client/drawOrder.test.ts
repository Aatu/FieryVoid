/**
 * 3D view step 1b (renderer/drawOrder.ts): renderOrder derived from board z must give the draw order
 * three already produced from z. Real three r187 objects go through three's own WebGLRenderList
 * (push + sort), with z taken as WebGLRenderer.projectObject takes it, once with renderOrder as the
 * renderer leaves it and once after assignDrawOrder.
 *
 * - transparent list (nearly everything on the board): exactly the same order;
 * - opaque list: three draws it front to back (for early depth rejection); after the pass it is back
 *   to front. With depth testing the picture is the same; what must not change is the order of
 *   objects at the same depth (where depth testing cannot decide), and anything drawn without depth
 *   testing must keep its place.
 */
import { describe, expect, it } from 'vitest';
import {
    AdditiveBlending, BufferGeometry, Float32BufferAttribute, Group, Line, LineBasicMaterial, Matrix4, Mesh,
    MeshBasicMaterial, Object3D, OrthographicCamera, PlaneGeometry, Points, Scene, ShaderMaterial, Sprite,
    SpriteMaterial, Vector4
} from 'three';
import { WebGLRenderList } from 'three/src/renderers/webgl/WebGLRenderLists.js';
import { assignDrawOrder, LAYER_STEP, MODEL_LAYER, RAISED_EFFECT_LAYER, sortZ } from '../../source/public/client-ts/renderer/drawOrder';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Item = { object: Object3D & Any; z: number; material: Any };

/** WebGLRenderer.render's list building (projectObject, sortObjects on, no frustum culling). */
function renderLists(scene: Scene, camera: OrthographicCamera) {
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    const projScreen = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const list = new (WebGLRenderList as Any)();
    list.init();
    const v = new Vector4();
    const project = (object: Any, groupOrder: number) => {
        if (object.visible === false) return;
        if (object.isGroup) groupOrder = object.renderOrder;
        else if (object.isSprite) {
            v.setFromMatrixPosition(object.matrixWorld).applyMatrix4(projScreen);
            list.push(object, object.geometry, object.material, groupOrder, v.z, null, camera);
        } else if (object.isMesh || object.isLine || object.isPoints) {
            const g = object.geometry;
            if (g.boundingSphere === null) g.computeBoundingSphere();
            v.set(g.boundingSphere.center.x, g.boundingSphere.center.y, g.boundingSphere.center.z, 1);
            v.applyMatrix4(object.matrixWorld).applyMatrix4(projScreen);
            list.push(object, g, object.material, groupOrder, v.z, null, camera);
        }
        for (const child of object.children) project(child, groupOrder);
    };
    project(scene, 0);
    list.sort();
    return { opaque: list.opaque.slice() as Item[], transparent: list.transparent.slice() as Item[] };
}

/** webglScene's camera. */
function camera2D(zoom = 1) {
    return new OrthographicCamera(zoom * 1280 / -2, zoom * 1280 / 2, zoom * 720 / 2, zoom * 720 / -2, -1000, 1000);
}

const names = (items: Item[]) => items.map((i) => i.object.name);

function checkSameOrder(build: () => Scene, zoom = 1) {
    const before = renderLists(build(), camera2D(zoom));
    const scene = build();
    scene.updateMatrixWorld();
    assignDrawOrder(scene);
    const after = renderLists(scene, camera2D(zoom));

    expect(names(after.transparent)).toEqual(names(before.transparent));
    expect(names(after.opaque).slice().sort()).toEqual(names(before.opaque).slice().sort());
    // opaque: objects at the same depth, and objects drawn without depth testing, keep their order
    const pos = (list: Item[], name: string) => list.findIndex((i) => i.object.name === name);
    for (const a of before.opaque) for (const b of before.opaque) {
        if (a === b) continue;
        const pinned = a.z === b.z || !a.material.depthTest || !b.material.depthTest || !a.material.depthWrite || !b.material.depthWrite;
        if (pinned && pos(before.opaque, a.object.name) < pos(before.opaque, b.object.name)) {
            expect(pos(after.opaque, a.object.name), `${a.object.name} before ${b.object.name}`).toBeLessThan(pos(after.opaque, b.object.name));
        }
    }
    return { before, after };
}

const plane = () => new PlaneGeometry(10, 10);
const see = (opts: Any = {}) => new MeshBasicMaterial({ transparent: true, ...opts });
function mesh(name: string, z: number, material: Any = see(), geometry: Any = plane()) {
    const m = new Mesh(geometry, material);
    m.name = name;
    m.position.z = z;
    return m;
}

/** A board like the 2D one: grid, hex regions, ship icons with relative-z children, effects. */
function board() {
    const scene = new Scene();
    const shared = see(); // shared material: ties fall to material id and object id
    scene.add(mesh('hexGrid', -500));
    scene.add(mesh('deployFill', -2, shared));
    scene.add(mesh('regionFill', -1, shared));
    const region = mesh('regionRoot', 0, see());
    region.add(mesh('regionRibbon', 0.01), mesh('regionOutline', 0.01, shared));
    scene.add(region);

    for (const [i, baseZ, selected] of [[1, 0, false], [2, 0, true], [3, -5, false]] as const) {
        const icon = new Object3D();
        icon.name = `ship${i}`;
        icon.position.set(i * 30, -i * 20, baseZ + (selected ? 499 : 0));
        icon.add(mesh(`ship${i}.arc`, -1), mesh(`ship${i}.arcEdge`, -0.9), mesh(`ship${i}.sprite`, 0),
            mesh(`ship${i}.label`, 0.02), mesh(`ship${i}.weapon`, 1));
        const sprite = new Sprite(new SpriteMaterial({ transparent: true }));
        sprite.name = `ship${i}.marker`;
        sprite.position.z = 0.5;
        icon.add(sprite);
        scene.add(icon);
    }

    // effects: additive particles with their own z in the geometry, a laser, an opaque line
    const pts = new BufferGeometry();
    pts.setAttribute('position', new Float32BufferAttribute([0, 0, 3, 10, 10, 5, -10, 4, 7], 3));
    const particles = new Points(pts, new ShaderMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false }));
    particles.name = 'particles';
    particles.position.z = 201;
    scene.add(particles);
    scene.add(mesh('laser', 201, see({ depthWrite: false })));
    const lineGeom = new BufferGeometry();
    lineGeom.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 50, 50, 0], 3));
    const line = new Line(lineGeom, new LineBasicMaterial());
    line.name = 'opaqueLine';
    line.position.z = 3;
    scene.add(line);
    const opaque2 = mesh('opaqueBox', 3, new MeshBasicMaterial());
    const opaque3 = mesh('opaqueFar', -10, new MeshBasicMaterial());
    const opaque4 = mesh('opaqueNoDepth', 50, new MeshBasicMaterial({ depthTest: false }));
    scene.add(opaque2, opaque3, opaque4);

    const ruler = new Sprite(new SpriteMaterial({ transparent: true }));
    ruler.name = 'losLabel';
    ruler.position.z = 501;
    scene.add(ruler);

    const hidden = mesh('hidden', 900);
    hidden.visible = false;
    scene.add(hidden);
    return scene;
}

/** DeploymentIcon: stencil hole masks (layer -1, in a Group) must draw before the zone they cut. */
function deployment() {
    const scene = new Scene();
    const zone = new Object3D();
    zone.name = 'zone';
    const stencilGroup = new Group();
    stencilGroup.name = 'stencilGroup';
    for (const i of [1, 2]) {
        const hole = mesh(`hole${i}`, 0, see({ depthWrite: false }));
        hole.userData.renderLayer = -1;
        hole.renderOrder = -1; // what DeploymentIcon did before step 1b, for the "before" lists
        stencilGroup.add(hole);
    }
    zone.add(stencilGroup, mesh('plain', -2), mesh('border', -2));
    scene.add(mesh('hexGrid', -500), zone, mesh('ship', 0), mesh('aboveAll', 600));
    return scene;
}

describe('assignDrawOrder', () => {
    it('keeps the 2D draw order of a board', () => {
        for (const zoom of [0.25, 1, 4]) checkSameOrder(board, zoom);
    });

    it('keeps stencil masks first, before everything they cut and the hex grid', () => {
        const { after } = checkSameOrder(deployment);
        expect(names(after.transparent).slice(0, 2)).toEqual(['hole1', 'hole2']);
    });

    it('writes layer * LAYER_STEP + board z, and leaves Groups and plain Object3Ds alone', () => {
        const scene = deployment();
        scene.updateMatrixWorld();
        assignDrawOrder(scene);
        const byName = (n: string) => scene.getObjectByName(n) as Any;
        expect(byName('hole1').renderOrder).toBe(-LAYER_STEP);
        expect(byName('plain').renderOrder).toBe(-2);
        expect(byName('stencilGroup').renderOrder).toBe(0);
        expect(byName('zone').renderOrder).toBe(0);
    });

    it('takes z from the geometry centre for meshes and from the object for sprites', () => {
        const scene = new Scene();
        const geom = new BufferGeometry();
        geom.setAttribute('position', new Float32BufferAttribute([0, 0, 4, 1, 0, 8, 0, 1, 6], 3));
        const offset = mesh('offset', 10, see(), geom);
        const sprite = new Sprite(new SpriteMaterial());
        sprite.position.z = 7;
        scene.add(offset, sprite);
        scene.updateMatrixWorld();
        expect(sortZ(offset)).toBe(16);
        expect(sortZ(sprite)).toBe(7);
        expect(sortZ(scene)).toBeNull();
    });

    it('reads board z through a flattened board', () => {
        const scene = new Scene();
        const root = new Object3D();
        root.scale.z = 1e-3;
        const m = mesh('m', 250);
        root.add(m);
        scene.add(root);
        scene.updateMatrixWorld();
        assignDrawOrder(scene, 1e-3);
        expect(m.renderOrder).toBeCloseTo(250, 9);
    });

    it('3D: a layer still beats a model\'s height on the pressed board', () => {
        const scene = new Scene();
        const root = new Object3D();
        root.scale.z = 1e-3;
        const model = mesh('model', 1000 / 1e-3); // ships.json's highest: 1000 units over the board
        model.userData.renderLayer = MODEL_LAYER;
        const beam = mesh('beam', 0.2 / 1e-3); // a raised effect, low down
        beam.userData.renderLayer = RAISED_EFFECT_LAYER;
        root.add(model, beam);
        scene.add(root);
        scene.updateMatrixWorld();
        assignDrawOrder(scene, 1e-3, true);
        expect(beam.renderOrder).toBeGreaterThan(model.renderOrder);
    });

    it('3D: the board loses its depth test; solid things keep it, or get it back once raised', () => {
        const scene = new Scene();
        const board = mesh('board', 1);
        const model = mesh('model', 1);
        model.userData.solid3D = true;
        scene.add(board, model);
        scene.updateMatrixWorld();
        assignDrawOrder(scene, 1e-3, true);
        expect([board.material.depthTest, model.material.depthTest]).toEqual([false, true]);
        board.userData.solid3D = true; // e.g. a laser now rising off the board
        assignDrawOrder(scene, 1e-3, true);
        expect(board.material.depthTest).toBe(true);
        expect(board.material.userData.depthTest2D).toBeUndefined();
        delete board.userData.solid3D; // flat again
        assignDrawOrder(scene, 1e-3, true);
        expect(board.material.depthTest).toBe(false);
        assignDrawOrder(scene); // 2D
        expect([board.material.depthTest, model.material.depthTest]).toEqual([true, true]);
    });

    it('skips hidden subtrees', () => {
        const scene = board();
        scene.updateMatrixWorld();
        assignDrawOrder(scene);
        expect((scene.getObjectByName('hidden') as Any).renderOrder).toBe(0);
    });
});
