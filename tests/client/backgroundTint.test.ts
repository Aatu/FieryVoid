/**
 * 3d-renderer: the ship models' rim light takes its colour from the map picture
 * (renderer/backgroundTint.ts): the bright nebula decides, the black sky hardly counts, and a picture
 * too dark to say gives null (the rim keeps RIM_COLOR). ShipModels3D applies it, and falls back to
 * RIM_COLOR when the background is switched off.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { DirectionalLight, Group, Mesh, BoxGeometry, MeshStandardMaterial, Object3D, Scene } from 'three';
import { MIN_TINT_BRIGHTNESS, TINT_SATURATION, mapBackgroundUrl, tintFromPixels } from '../../source/public/client-ts/renderer/backgroundTint';
import { RIM_COLOR, ShipModels3D, type ModelledIcon } from '../../source/public/client-ts/renderer/shipModels3D';
import { shipModelCatalog } from '../../source/public/client-ts/renderer/shipModelCatalog';

/** count pixels of one RGB colour, as RGBA bytes */
function pixels(...parts: [number, [number, number, number]][]): number[] {
    const out: number[] = [];
    for (const [count, [r, g, b]] of parts) for (let i = 0; i < count; i++) out.push(r, g, b, 255);
    return out;
}
const hex = (n: number | null) => n === null ? null : '#' + n.toString(16).padStart(6, '0');

describe('tintFromPixels', () => {
    it('takes the nebula\'s colour from a mostly black sky, at full brightness, saturation boosted', () => {
        // 90% black sky, 10% pinkish-red cloud
        const boosted = (c: number) => Math.round(Math.max(0, 1 - (1 - c / 200) * TINT_SATURATION) * 255);
        expect(hex(tintFromPixels(pixels([900, [0, 0, 0]], [100, [200, 140, 150]]))))
            .toBe(hex((255 << 16) | (boosted(140) << 8) | boosted(150)));
    });

    it('does not let white stars wash out the nebula\'s hue', () => {
        const withStars = tintFromPixels(pixels([800, [0, 0, 0]], [100, [60, 80, 200]], [100, [255, 255, 255]]));
        const without = tintFromPixels(pixels([900, [0, 0, 0]], [100, [60, 80, 200]]));
        expect(withStars).toBe(without);
    });

    it('gives null for a colourless picture (grey moon, white stars only)', () => {
        expect(tintFromPixels(pixels([900, [0, 0, 0]], [100, [180, 180, 175]]))).toBeNull();
    });

    it('lets the bright cloud outweigh a dim blue haze', () => {
        const tint = tintFromPixels(pixels([700, [10, 15, 40]], [50, [230, 120, 40]]))!;
        const [r, g, b] = [tint >> 16, (tint >> 8) & 255, tint & 255];
        expect(r).toBe(255);
        expect(r).toBeGreaterThan(g);
        expect(g).toBeGreaterThan(b);
    });

    it('gives null for a picture too dark to colour anything, or an empty one', () => {
        const dim = Math.floor(MIN_TINT_BRIGHTNESS * 255) - 2;
        expect(tintFromPixels(pixels([1000, [dim, 0, 0]]))).toBeNull();
        expect(tintFromPixels(pixels([1000, [0, 0, 0]]))).toBeNull();
        expect(tintFromPixels([])).toBeNull();
    });

    it('ignores transparent pixels', () => {
        const data = pixels([10, [0, 200, 0]], [10, [255, 0, 0]]);
        for (let i = 40 + 3; i < data.length; i += 4) data[i] = 0; // the red half transparent
        expect(hex(tintFromPixels(data))).toBe('#00ff00');
    });
});

describe('mapBackgroundUrl', () => {
    afterEach(() => document.getElementById('background')?.remove());

    it('reads the picture from #background, and null without one', () => {
        expect(mapBackgroundUrl()).toBeNull();
        const background = document.createElement('div');
        background.id = 'background';
        background.style.backgroundImage = 'url(img/maps/15.CloudRedspace.jpg)';
        document.body.appendChild(background);
        expect(mapBackgroundUrl()).toBe('img/maps/15.CloudRedspace.jpg');
        background.style.backgroundImage = 'none';
        expect(mapBackgroundUrl()).toBeNull();
    });
});

describe('ShipModels3D rim colour', () => {
    afterEach(() => document.getElementById('background')?.remove());

    async function rimAfter(tint: number | null, backgroundOff: boolean): Promise<number> {
        document.getElementById('background')?.remove();
        const background = document.createElement('div');
        background.id = 'background';
        background.style.backgroundImage = backgroundOff ? 'none' : 'url(img/maps/x.jpg)';
        document.body.appendChild(background);
        const model = () => { const g = new Group(); g.add(new Mesh(new BoxGeometry(10, 80, 8), new MeshStandardMaterial())); return g; };
        const models = new ShipModels3D(() => { }, null, async () => model(), async () => tint);
        const scene = new Scene();
        const mesh = new Object3D();
        const sprite = new Object3D();
        mesh.add(sprite);
        shipModelCatalog.setAll({ A: { model: 'a.glb' } });
        const icon: ModelledIcon = { ship: { phpclass: 'A' }, mesh, size: 200, shipSprite: { mesh: sprite } };
        models.sync([icon], true, scene, 1e-3);
        await new Promise((resolve) => setTimeout(resolve, 0));
        models.sync([icon], true, scene, 1e-3);
        await new Promise((resolve) => setTimeout(resolve, 0));
        models.sync([icon], true, scene, 1e-3);
        return (scene.getObjectByName('rim') as DirectionalLight).color.getHex();
    }

    it('rims the ships in the picture\'s colour', async () => {
        expect(hex(await rimAfter(0xff3326, false))).toBe('#ff3326');
    });

    it('keeps RIM_COLOR when the picture is too dark, or the background is switched off', async () => {
        expect(await rimAfter(null, false)).toBe(RIM_COLOR);
        expect(await rimAfter(0xff3326, true)).toBe(RIM_COLOR);
    });
});
