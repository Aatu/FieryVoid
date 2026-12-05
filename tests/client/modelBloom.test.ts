/**
 * 3D view: the models' emissive parts bloom (renderer/modelBloom.ts): a glow pass of the models alone
 * (emissive colour and texture, everything else black), blurred by UnrealBloomPass, added over the frame.
 */
import { describe, expect, it } from 'vitest';
import {
    BoxGeometry, Color, DoubleSide, FrontSide, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D,
    PerspectiveCamera, Scene, Texture, Vector2, WebGLRenderTarget, type Material, type WebGLRenderer
} from 'three';
import { BLOOM_RESOLUTION, ModelBloom, emissiveOf, glowMaterialFor, swapToGlow } from '../../source/public/client-ts/renderer/modelBloom';
import { CAVITY_LAYER } from '../../source/public/client-ts/renderer/modelCavity';

function model(material: Material | Material[]): Mesh {
    const mesh = new Mesh(new BoxGeometry(), material);
    mesh.layers.enable(CAVITY_LAYER);
    return mesh;
}

describe('emissiveOf / glowMaterialFor', () => {
    it('a glowing material shows its emissive colour (times intensity) and texture; others are black, by side', () => {
        const map = new Texture();
        const engine = new MeshStandardMaterial({ emissive: new Color(0.5, 0.25, 1), emissiveIntensity: 2, emissiveMap: map, side: DoubleSide });
        expect(emissiveOf(engine)!.color.toArray()).toEqual([1, 0.5, 2]);
        const glow = glowMaterialFor(engine);
        expect([glow.color.toArray(), glow.map, glow.side, glow.userData.glows]).toEqual([[1, 0.5, 2], map, DoubleSide, true]);
        expect(glowMaterialFor(engine)).toBe(glow); // made once

        const hull = new MeshStandardMaterial({ color: 0xffffff });
        expect(emissiveOf(hull)).toBeNull();
        expect(emissiveOf(new MeshStandardMaterial({ emissive: 0xffffff, emissiveIntensity: 0 }))).toBeNull();
        expect(emissiveOf(new MeshBasicMaterial())).toBeNull();
        const black = glowMaterialFor(hull);
        expect([black.color.getHex(), black.side, black.userData.glows]).toEqual([0, FrontSide, undefined]);
        expect(glowMaterialFor(new MeshStandardMaterial({ side: DoubleSide })).side).toBe(DoubleSide);
    });
});

describe('swapToGlow', () => {
    it('swaps the shown models\' materials only, says whether any glows, and puts them back', () => {
        const scene = new Scene();
        const engine = new MeshStandardMaterial({ emissive: 0xffffff });
        const hull = new MeshStandardMaterial();
        const ship = model([hull, engine]);
        const plain = model(hull);
        const board = new Mesh(new BoxGeometry(), hull); // not a model: not on CAVITY_LAYER
        const hidden = model(engine);
        hidden.visible = false;
        scene.add(ship, plain, board, hidden);

        const { restore, glowing } = swapToGlow(scene);
        expect(glowing).toBe(true);
        expect(ship.material).toEqual([glowMaterialFor(hull), glowMaterialFor(engine)]);
        expect(plain.material).toBe(glowMaterialFor(hull));
        expect([board.material, hidden.material]).toEqual([hull, engine]);
        restore();
        expect([ship.material, plain.material]).toEqual([[hull, engine], hull]);

        scene.remove(ship);
        const none = swapToGlow(scene);
        expect(none.glowing).toBe(false); // hidden glow does not count
        none.restore();
    });
});

/** A renderer stand-in: records what each render drew, answers what the passes read. */
function fakeRenderer() {
    const draws: { target: unknown; autoClear: boolean; materials?: unknown; mask?: number }[] = [];
    let target: unknown = null;
    const clear = new Color(0x123456);
    let clearAlpha = 0.5;
    const state = {
        autoClear: true,
        shadowMap: { autoUpdate: true },
        getDrawingBufferSize: (v: Vector2) => v.set(200, 100),
        getRenderTarget: () => target,
        setRenderTarget: (t: unknown) => { target = t; },
        getClearColor: (c: Color) => c.copy(clear),
        getClearAlpha: () => clearAlpha,
        setClearColor: (c: Color | number, a = 1) => { clear.set(c); clearAlpha = a; },
        clear: () => { },
        render: (scene: Object3D, camera: PerspectiveCamera) => {
            const first = scene.children[0] as Mesh | undefined;
            draws.push({ target, autoClear: state.autoClear, materials: first?.material, mask: camera.layers.mask });
        },
        state: { buffers: { stencil: { setTest: () => { } } } },
    };
    return { renderer: state as unknown as WebGLRenderer, draws, clear, alpha: () => clearAlpha, target: () => target };
}

describe('ModelBloom', () => {
    it('draws nothing while nothing glows', () => {
        const scene = new Scene();
        scene.add(model(new MeshStandardMaterial()));
        const { renderer, draws } = fakeRenderer();
        new ModelBloom().render(renderer, scene, new PerspectiveCamera());
        expect(draws).toEqual([]);
    });

    it('draws the models\' glow off screen, blurs it, adds it over the frame, and leaves everything as it was', () => {
        const scene = new Scene();
        const engine = new MeshStandardMaterial({ emissive: 0xffffff });
        const ship = model(engine);
        scene.add(ship);
        scene.environment = new Texture();
        const camera = new PerspectiveCamera();
        camera.layers.enableAll();
        const mask = camera.layers.mask;
        const { renderer, draws, clear, alpha, target } = fakeRenderer();
        const bloom = new ModelBloom();
        bloom.render(renderer, scene, camera);

        // 1. the models alone, in their glow, into a half-size picture
        const glowTarget = draws[0]!.target as WebGLRenderTarget;
        expect(glowTarget).toBeInstanceOf(WebGLRenderTarget);
        expect([glowTarget.width, glowTarget.height]).toEqual([200 * BLOOM_RESOLUTION, 100 * BLOOM_RESOLUTION]);
        expect(draws[0]!.materials).toBe(glowMaterialFor(engine));
        expect(draws[0]!.mask).toBe(1 << CAVITY_LAYER);
        // 2. the blur's own pictures; 3. last, over the frame (the target before), not clearing it
        const last = draws.at(-1)!;
        expect(draws.length).toBeGreaterThan(3);
        expect([last.target, last.autoClear]).toEqual([null, false]);

        // as it was
        expect(ship.material).toBe(engine);
        expect(camera.layers.mask).toBe(mask);
        expect(scene.environment).not.toBeNull();
        expect([renderer.autoClear, renderer.shadowMap.autoUpdate, target(), clear.getHex(), alpha()]).toEqual([true, true, null, 0x123456, 0.5]);

        // a resized frame: the picture follows
        (renderer as unknown as { getDrawingBufferSize: (v: Vector2) => Vector2 }).getDrawingBufferSize = (v) => v.set(400, 300);
        draws.length = 0;
        bloom.render(renderer, scene, camera);
        expect(draws[0]!.target).toBe(glowTarget);
        expect([glowTarget.width, glowTarget.height]).toEqual([200, 150]);
        bloom.dispose();
    });
});
