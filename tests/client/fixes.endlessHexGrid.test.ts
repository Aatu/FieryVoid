/**
 * 3d-renderer: the hex grid is endless (renderer/webglHexGridRenderer.ts). The TS grid plane is 4599
 * hexes across instead of legacy's 199 and follows the camera in whole tiles. Its shader draws the
 * hex lines from the board position, so they must fall on the edges of the hexes as
 * coordinateConverter.fromHexToGame lays them out, wherever the plane is.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { Scene } from 'three';
import '../../source/public/client-ts/threeGlobal';
import { HexagonMath } from '../../source/public/client-ts/lib/HexagonMath';
import { gridTile, hexEdgeDistance, webglHexGridRenderer } from '../../source/public/client-ts/renderer/webglHexGridRenderer';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const w = window as Any;


beforeAll(() => {
    w.Config = { ...(w.Config ?? {}), HEX_SIZE: 50 };
    w.HexagonMath = HexagonMath;
    w.gamedata = { ...(w.gamedata ?? {}), gamespace: undefined };
});

function tsGrid(target: { x: number; y: number } | null) {
    const renderer = new webglHexGridRenderer({});
    renderer.renderHexGrid(new Scene(), 0.1, 7);
    if (target) renderer.followCamera(target);
    const mesh = renderer.mesh as Any;
    return { renderer, plane: { x: mesh.position.x, y: mesh.position.y, width: mesh.geometry.parameters.width, height: mesh.geometry.parameters.height } };
}

describe('endless hex grid', () => {
    it('is far larger than the legacy grid (about 400,000 units)', () => {
        const { plane } = tsGrid(null);
        expect(plane.width).toBeGreaterThan(390000);
        expect(plane.height).toBeGreaterThan(340000);
    });

    it('draws its lines on the edges of the hexes coordinateConverter lays out, wherever the camera is', () => {
        const size = 50;
        const h = Math.sqrt(3) / 2;
        const centre = (q: number, r: number) => ({ x: size * Math.sqrt(3) * (q - 0.5 * (r & 1)), y: size * 1.5 * r });
        for (const [q, r] of [[0, 0], [3, 1], [-7, -4], [1200, -999], [-1, 3]] as const) {
            const c = centre(q, r);
            expect(hexEdgeDistance(c.x, c.y, size), `centre ${q},${r}`).toBeCloseTo(size * h, 6);
            for (let k = 0; k < 6; k++) {
                const a = Math.PI / 6 + k * Math.PI / 3; // corners
                expect(hexEdgeDistance(c.x + size * Math.cos(a), c.y + size * Math.sin(a), size)).toBeCloseTo(0, 6);
                const m = k * Math.PI / 3; // edge middles
                expect(hexEdgeDistance(c.x + size * h * Math.cos(m), c.y + size * h * Math.sin(m), size)).toBeCloseTo(0, 6);
                // halfway from the centre to an edge: half the apothem
                expect(hexEdgeDistance(c.x + size * h / 2 * Math.cos(m), c.y + size * h / 2 * Math.sin(m), size)).toBeCloseTo(size * h / 2, 6);
            }
        }
        // the same from either side of an edge
        expect(hexEdgeDistance(size * h + 3, 0, size)).toBeCloseTo(3, 6);
        expect(hexEdgeDistance(size * h - 3, 0, size)).toBeCloseTo(3, 6);
    });

    it('the shader is drawn at the configured hex size, with the zoom\'s opacity', () => {
        const { renderer } = tsGrid(null);
        const material = renderer.material as Any;
        expect(material.uniforms.hexSize.value).toBe(50);
        renderer.onZoom(0.5);
        material.onBeforeRender();
        expect(material.uniforms.opacity.value).toBeCloseTo(0.1, 9);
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
