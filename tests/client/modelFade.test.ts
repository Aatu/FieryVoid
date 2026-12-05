/**
 * 3D view: a ship's model fades as its sprite does (renderer/modelFade.ts, ShipModels3D.sync): the replay
 * fades a destroyed ship's sprite out after its explosion (shipFadeOut.ts); the model goes with it.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Object3D, Scene, type Material } from 'three';
import { fadeModel } from '../../source/public/client-ts/renderer/modelFade';
import { ShipModels3D, type ModelledIcon } from '../../source/public/client-ts/renderer/shipModels3D';
import { shipModelCatalog } from '../../source/public/client-ts/renderer/shipModelCatalog';

beforeEach(() => shipModelCatalog.setAll({}));

function patched(opacity = 1): MeshStandardMaterial {
    const m = new MeshStandardMaterial({ opacity, transparent: true });
    m.onBeforeCompile = () => { };
    m.customProgramCacheKey = () => 'patched';
    return m;
}

describe('fadeModel', () => {
    it('gives a fading model see-through copies of its own (shader patches kept), and the shared materials back at full', () => {
        const hull = patched();
        const glass = patched(0.5);
        const shared = new Mesh(new BoxGeometry(), hull);
        const holder = new Group();
        const a = new Mesh(new BoxGeometry(), [hull, glass]);
        holder.add(a);
        fadeModel(holder, 1);
        expect(a.material).toEqual([hull, glass]); // full: nothing done

        fadeModel(holder, 0.4);
        const [h, g] = a.material as MeshStandardMaterial[];
        expect(h).not.toBe(hull);
        expect([h!.opacity, g!.opacity]).toEqual([0.4, 0.2]);
        expect([h!.onBeforeCompile, h!.customProgramCacheKey, h!.transparent]).toEqual([hull.onBeforeCompile, hull.customProgramCacheKey, true]);
        expect([hull.opacity, glass.opacity, shared.material]).toEqual([1, 0.5, hull]); // other ships untouched

        fadeModel(holder, 0.1);
        expect(a.material).toEqual([h, g]); // the same copies
        expect(h!.opacity).toBeCloseTo(0.1);
        fadeModel(holder, -1);
        expect(h!.opacity).toBe(0);

        const freed: Material[] = [];
        h!.addEventListener('dispose', () => freed.push(h!));
        fadeModel(holder, 1);
        expect(a.material).toEqual([hull, glass]);
        expect(freed).toEqual([h]);
        expect(holder.userData.faded).toBeUndefined();
    });
});

describe('ShipModels3D.sync with a fading sprite', () => {
    it('the model takes its sprite\'s opacity: see-through on the way, hidden at 0, back when shown again', async () => {
        const model = new Group();
        model.add(new Mesh(new BoxGeometry(10, 40, 4), new MeshStandardMaterial()));
        const models = new ShipModels3D(() => { }, null, async () => model);
        shipModelCatalog.set('Bintak', { model: 'img/3d/bintak.glb' });
        const opacity = { value: 1 };
        const sprite = new Object3D();
        const mesh = new Object3D();
        mesh.add(sprite);
        const ship: ModelledIcon = { ship: { phpclass: 'Bintak' }, mesh, size: 200, shipSprite: { mesh: sprite, uniforms: { opacity } } };
        const scene = new Scene();
        models.sync([ship], true, scene, 1e-3);
        await new Promise((resolve) => setTimeout(resolve, 0));
        models.sync([ship], true, scene, 1e-3);
        const holder = mesh.children.find((c) => c.userData.fit)!;
        const part = () => holder.getObjectsByProperty('isMesh', true)[0] as Mesh;
        const original = part().material;
        expect(holder.visible).toBe(true);

        opacity.value = 0.25;
        models.sync([ship], true, scene, 1e-3);
        expect([holder.visible, (part().material as Material).opacity]).toEqual([true, 0.25]);
        opacity.value = 0;
        models.sync([ship], true, scene, 1e-3);
        expect(holder.visible).toBe(false);
        expect(sprite.visible).toBe(false); // the sprite stays the 2D view's

        opacity.value = 1; // the replay rewound (cleanUp)
        models.sync([ship], true, scene, 1e-3);
        expect([holder.visible, part().material]).toEqual([true, original]);
        opacity.value = 0;
        models.sync([ship], false, scene, 1);
        expect([holder.visible, sprite.visible]).toEqual([false, true]);
    });
});
