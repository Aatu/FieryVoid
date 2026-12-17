/**
 * 3D view: texts over the game (SystemDestroyedEffect's "FORWARD STRUCTURE"...) face the player and
 * float on top (renderer/text3D.ts, drawOrder.ts OVERLAY_LAYER); in 2D they lie on the board as before.
 */
import { describe, expect, it } from 'vitest';
import { Mesh, MeshBasicMaterial, Object3D, PerspectiveCamera, PlaneGeometry, Quaternion, Scene, Vector3 } from 'three';
import { TEXT_HEIGHT_3D, placeText3D, releaseText3D, type TextScene } from '../../source/public/client-ts/renderer/text3D';
import { LAYER_STEP, MODEL_LAYER, OVERLAY_LAYER, RAISED_EFFECT_LAYER, assignDrawOrder } from '../../source/public/client-ts/renderer/drawOrder';
import { createSystemDestroyedEffect } from '../../source/public/client-ts/renderer/animationStrategy/animation/effects/SystemDestroyedEffect';
import { Animation, type AnimationConstructor } from '../../source/public/client-ts/renderer/animationStrategy/animation/Animation';

const Z = 1e-3; // the 3D view's pressed board

/** A pressed scene, a text mesh flat in it, and a camera turned and tilted (a 3D view's). */
function setUp() {
    const scene = new Scene();
    scene.scale.z = Z;
    const mesh = new Mesh(new PlaneGeometry(100, 100), new MeshBasicMaterial());
    scene.add(mesh);
    const camera = new PerspectiveCamera();
    camera.position.set(0, -500, 500);
    camera.up.set(0, 0, 1);
    camera.lookAt(0, 0, 0);
    camera.rotateZ(0.3);
    camera.updateMatrixWorld();
    const page: TextScene = { view3D: true, scene, rig3D: { camera } };
    return { scene, mesh, camera, page };
}

describe('placeText3D', () => {
    it('in 3D: faces the camera, upright with the screen, unsquashed, over its point, risen up the screen; on top of everything', () => {
        const { scene, mesh, camera, page } = setUp();
        mesh.position.set(100, 50, 500); // where TextSprite.setPosition puts it on the board (z 500)
        expect(placeText3D(mesh, { x: 100, y: 50 }, 20, page)).toBe(true);
        scene.updateMatrixWorld();
        const turn = camera.getWorldQuaternion(new Quaternion());
        // the plane's front (+z) points back at the camera, its +y the screen's up, at full size (the board's pressing undone)
        const world = (v: Vector3) => v.transformDirection(mesh.matrixWorld);
        expect(world(new Vector3(0, 0, 1)).toArray()).toEqual(new Vector3(0, 0, 1).applyQuaternion(turn).toArray().map((n) => expect.closeTo(n)));
        expect(world(new Vector3(0, 1, 0)).toArray()).toEqual(new Vector3(0, 1, 0).applyQuaternion(turn).toArray().map((n) => expect.closeTo(n)));
        const size = new Vector3().setFromMatrixScale(mesh.matrixWorld);
        expect(size.toArray()).toEqual([expect.closeTo(1), expect.closeTo(1), expect.closeTo(1)]);
        // at TEXT_HEIGHT_3D over (100, 50), plus 20 along the screen's up
        const up = new Vector3(0, 1, 0).applyQuaternion(turn).multiplyScalar(20);
        const at = mesh.getWorldPosition(new Vector3());
        expect(at.toArray()).toEqual([expect.closeTo(100 + up.x), expect.closeTo(50 + up.y), expect.closeTo(TEXT_HEIGHT_3D + up.z)]);
        expect(mesh.userData.renderLayer).toBe(OVERLAY_LAYER);

        // drawn after the models and raised effects, without depth testing
        const model = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial());
        model.userData = { solid3D: true, renderLayer: MODEL_LAYER };
        scene.add(model);
        scene.updateMatrixWorld();
        assignDrawOrder(scene, Z, true);
        expect(mesh.renderOrder).toBeGreaterThan(RAISED_EFFECT_LAYER * LAYER_STEP + 1e6);
        expect(mesh.renderOrder).toBeGreaterThan(model.renderOrder);
        expect((mesh.material as MeshBasicMaterial).depthTest).toBe(false);

        // moved on: the same holder
        const holder = mesh.parent;
        placeText3D(mesh, { x: 0, y: 0 }, 0, page);
        expect(mesh.parent).toBe(holder);
        expect(scene.children.filter((c) => c !== model)).toEqual([holder]);
    });

    it('in 2D (or without a 3D camera) lies back on the board where it was, unturned, in the board\'s order', () => {
        const { scene, mesh, page } = setUp();
        const flatParent = new Object3D();
        scene.add(flatParent);
        flatParent.add(mesh);
        placeText3D(mesh, { x: 1, y: 2 }, 0, page);
        expect(mesh.parent).not.toBe(flatParent);
        expect(placeText3D(mesh, { x: 1, y: 2 }, 0, { ...page, view3D: false })).toBe(false);
        expect(mesh.parent).toBe(flatParent);
        expect(flatParent.children).toEqual([mesh]);
        expect(mesh.quaternion.toArray()).toEqual([0, 0, 0, 1]);
        expect(mesh.userData.renderLayer).toBeUndefined();
        // the comparison tests' stand-in answers view3D with something truthy: not 3D
        expect(placeText3D(mesh, { x: 1, y: 2 }, 0, { ...page, view3D: 1 })).toBe(false);
        expect(placeText3D(mesh, { x: 1, y: 2 }, 0, { view3D: true, scene })).toBe(false);
        expect(placeText3D(mesh, { x: 1, y: 2 }, 0, undefined)).toBe(false);
        expect(flatParent.children).toEqual([mesh]);
    });

    it('releaseText3D takes the holder and the text away', () => {
        const { scene, mesh, page } = setUp();
        placeText3D(mesh, { x: 1, y: 2 }, 0, page);
        releaseText3D(mesh);
        expect(scene.children).toEqual([]);
        expect(mesh.parent).toBeNull();
        releaseText3D(mesh); // nothing left: no harm
    });
});

describe('SystemDestroyedEffect in the 3D view', () => {
    it('places its texts with placeText3D in 3D and takes them away at cleanUp', () => {
        const { scene, camera, mesh: fixture } = setUp();
        scene.remove(fixture);
        const page = window as unknown as { webglScene?: unknown; TextSprite?: unknown };
        class TextSprite {
            mesh = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial());
            positions: unknown[] = [];
            setPosition(p: unknown) { this.positions.push(p); }
            setOpacity() { }
            setScale() { }
            destroy() { }
        }
        page.TextSprite = TextSprite;
        const Effect = createSystemDestroyedEffect(Animation as unknown as AnimationConstructor);
        const effect = new Effect(scene);
        effect.add({ x: 0, y: 0 }, { name: 'Forward Structure' }, 100);
        const sprite = effect.destroyedTexts[0]!.sprite as unknown as TextSprite;
        try {
            page.webglScene = { view3D: true, scene, rig3D: { camera } };
            effect.render(0, 200, 0, 0, 1);
            expect(sprite.mesh.userData.renderLayer).toBe(OVERLAY_LAYER);
            expect(sprite.positions).toHaveLength(1); // only add()'s; the 3D placing is placeText3D's
            page.webglScene = { view3D: false };
            effect.render(0, 300, 0, 0, 1);
            expect(sprite.mesh.parent).toBe(scene);
            expect(sprite.positions).toHaveLength(2);
            page.webglScene = { view3D: true, scene, rig3D: { camera } };
            effect.render(0, 400, 0, 0, 1);
            effect.cleanUp();
            expect(scene.children).toEqual([]);
        } finally {
            delete page.webglScene;
        }
    });
});
