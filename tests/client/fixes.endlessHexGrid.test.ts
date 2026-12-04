/**
 * 3d-renderer: the hex grid is endless (renderer/webglHexGridRenderer.ts). The TS grid plane is 4599
 * hexes across instead of legacy's 199 and follows the camera in whole texture tiles. Whatever the
 * size and wherever the camera is, every hex line must stay exactly where the 199-hex grid drew it:
 * the texture coordinate at each board point is the same modulo one tile.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { Scene } from 'three';
import '../../source/public/client-ts/threeGlobal';
import { HexagonMath } from '../../source/public/client-ts/lib/HexagonMath';
import { HexagonTexture } from '../../source/public/client-ts/renderer/texture/HexagonTexture';
import { gridTile, webglHexGridRenderer } from '../../source/public/client-ts/renderer/webglHexGridRenderer';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const w = window as Any;

/** Texture coordinate of board point p on a textured plane (PlaneGeometry UVs: 0..1 corner to corner). */
function uvAt(p: { x: number; y: number }, plane: { x: number; y: number; width: number; height: number }, texture: Any) {
    const u = (p.x - (plane.x - plane.width / 2)) / plane.width;
    const v = (p.y - (plane.y - plane.height / 2)) / plane.height;
    return { u: texture.offset.x + texture.repeat.x * u, v: texture.offset.y + texture.repeat.y * v };
}
const frac = (n: number) => n - Math.floor(n);
/** Distance between two texture coordinates on the repeating texture (0 = same texel). */
const wrapDiff = (a: number, b: number) => { const d = Math.abs(frac(a) - frac(b)); return Math.min(d, 1 - d); };

let textures: HexagonTexture;

beforeAll(() => {
    w.Config = { ...(w.Config ?? {}), HEX_SIZE: 50 };
    w.HexagonMath = HexagonMath;
    w.gamedata = { ...(w.gamedata ?? {}), gamespace: undefined };
    textures = new HexagonTexture({} as never);
    // The canvas drawing needs a 2D context jsdom lacks; the texture's repeat and offset are what matter.
    w.HexagonTexture = { getHexGridTexture: (_size: number, gw: number, gh: number) => textures.getTexture({ width: 1024, height: 1024 } as never, gw, gh) };
});

function legacyGrid() {
    const texture = textures.getTexture({ width: 1024, height: 1024 } as never, 199, 199);
    return { texture, plane: { x: HexagonMath.getHexB() / 2, y: 0, width: HexagonMath.getGridWidth(199), height: HexagonMath.getGridHeight(199) } };
}

function tsGrid(target: { x: number; y: number } | null) {
    const renderer = new webglHexGridRenderer({});
    renderer.renderHexGrid(new Scene(), 0.1, 7);
    if (target) renderer.followCamera(target);
    const mesh = renderer.mesh as Any;
    return { renderer, texture: mesh.material.map, plane: { x: mesh.position.x, y: mesh.position.y, width: mesh.geometry.parameters.width, height: mesh.geometry.parameters.height } };
}

const POINTS = [{ x: 0, y: 0 }, { x: 13.3, y: -71.9 }, { x: 4321, y: 2345.6 }, { x: -7000, y: 5000 }, { x: 86.6, y: 75 }];

describe('endless hex grid', () => {
    it('is far larger than the legacy grid (about 400,000 units)', () => {
        const { plane } = tsGrid(null);
        expect(plane.width).toBeGreaterThan(390000);
        expect(plane.height).toBeGreaterThan(340000);
    });

    it('draws every hex line where the 199-hex grid did, before and after following the camera', () => {
        const legacy = legacyGrid();
        for (const target of [null, { x: 0, y: 0 }, { x: 123.4, y: -567.8 }, { x: 150000, y: -120000 }, { x: -9999.9, y: 31.4 }]) {
            const ts = tsGrid(target);
            for (const p of POINTS) {
                const a = uvAt(p, legacy.plane, legacy.texture);
                const b = uvAt(p, ts.plane, ts.texture);
                expect(wrapDiff(a.u, b.u), `u at ${p.x},${p.y} camera ${JSON.stringify(target)}`).toBeLessThan(1e-6);
                expect(wrapDiff(a.v, b.v), `v at ${p.x},${p.y} camera ${JSON.stringify(target)}`).toBeLessThan(1e-6);
            }
        }
    });

    it('stays centred on the camera within one tile', () => {
        const tile = gridTile();
        for (const target of [{ x: 0, y: 0 }, { x: 150000, y: -120000 }, { x: -1e6, y: 2e6 }]) {
            const { plane } = tsGrid(target);
            expect(Math.abs(plane.x - target.x)).toBeLessThanOrEqual(tile.width / 2 + HexagonMath.getHexB());
            expect(Math.abs(plane.y - target.y)).toBeLessThanOrEqual(tile.height / 2);
        }
    });

    it('a tile is 2 hex widths by 2 hex rows', () => {
        expect(gridTile()).toEqual({ width: 2 * HexagonMath.getHexWidth(), height: 2 * HexagonMath.getHexRowHeight() });
    });
});
