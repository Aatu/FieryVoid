/**
 * The starfield (renderer/terrain/StarField.ts), new in the TS client: legacy's is switched off.
 * The GPU part (twinkle, the wrap in the vertex shader) is checked in the browser; here the maths the
 * CPU feeds it: endless tiles that never show twice, parallax per layer, the same sky per game.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
    BOARD_ZOOM_MAX, BOARD_ZOOM_MIN, STAR_LAYERS, StarField, backgroundOpacity, createStars, isMapBackgroundOff, layerScale, panLayer, seededRandom, tileSize, wrap
} from '../../source/public/client-ts/renderer/terrain/StarField';
import { ZOOM_MAX, ZOOM_MIN } from '../../source/public/client-ts/renderer/webglScene';

describe('StarField maths', () => {
    it('knows the board zoom range', () => {
        expect([BOARD_ZOOM_MIN, BOARD_ZOOM_MAX]).toEqual([ZOOM_MIN, ZOOM_MAX]);
    });

    it('far layers zoom less than near ones, and every layer less than the board', () => {
        for (const zoom of [ZOOM_MIN, 0.5, 3, ZOOM_MAX]) {
            const scales = STAR_LAYERS.map((l) => layerScale(l, zoom));
            const board = 1 / zoom;
            for (let i = 1; i < scales.length; i++) {
                // a deeper zoom effect for nearer layers, in the board's direction
                expect(Math.abs(Math.log(scales[i]!))).toBeGreaterThanOrEqual(Math.abs(Math.log(scales[i - 1]!)));
            }
            for (const s of scales) expect(Math.abs(Math.log(s))).toBeLessThanOrEqual(Math.abs(Math.log(board)) + 1e-12);
        }
    });

    it('a tile is never smaller than a 4000 px screen, so no star shows twice', () => {
        for (const layer of STAR_LAYERS) {
            for (const zoom of [ZOOM_MIN, 1, ZOOM_MAX]) expect(tileSize(layer) * layerScale(layer, zoom)).toBeGreaterThanOrEqual(4000 - 1e-9);
        }
    });

    it('panning: a layer follows its depth share of the board, in the board\'s direction, and stays in its tile', () => {
        for (const layer of STAR_LAYERS) for (const zoom of [0.2, 1, 5]) {
            const tile = tileSize(layer);
            const start = { x: tile / 2, y: tile / 2 };
            const moved = { x: 37, y: -12 }; // the camera moved; the board slides -moved / zoom px
            const next = panLayer(start, layer, moved, zoom, tile);
            const scale = layerScale(layer, zoom);
            expect((next.x - start.x) * scale).toBeCloseTo((-moved.x / zoom) * layer.depth, 9);
            expect((next.y - start.y) * scale).toBeCloseTo((-moved.y / zoom) * layer.depth, 9);
        }
        const layer = STAR_LAYERS[3]!;
        const tile = tileSize(layer);
        let offset = { x: 0, y: 0 };
        for (let i = 0; i < 1000; i++) offset = panLayer(offset, layer, { x: 12345.6, y: -98765.4 }, 0.1, tile);
        expect(offset.x).toBeGreaterThanOrEqual(0);
        expect(offset.x).toBeLessThan(tile);
        expect(offset.y).toBeGreaterThanOrEqual(0);
        expect(offset.y).toBeLessThan(tile);
    });

    it('wrap', () => {
        expect(wrap(5, 4)).toBe(1);
        expect(wrap(-1, 4)).toBe(3);
        expect(wrap(-8, 4)).toBe(0);
    });

    it('the same game gets the same sky, another game another', () => {
        const a = createStars(STAR_LAYERS[1]!, seededRandom(4553));
        const b = createStars(STAR_LAYERS[1]!, seededRandom(4553));
        const c = createStars(STAR_LAYERS[1]!, seededRandom(4554));
        expect(a.position).toEqual(b.position);
        expect(a.position).not.toEqual(c.position);
    });

    it('stars: places in the tile, sizes, brightness, twinkle and glow in range; denser far, glowing near', () => {
        const counts: number[] = [];
        STAR_LAYERS.forEach((layer, index) => {
            const stars = createStars(layer, seededRandom(index + 1));
            counts.push(stars.count / (tileSize(layer) ** 2));
            let glowing = 0;
            for (let i = 0; i < stars.count; i++) {
                for (const k of [0, 1]) { expect(stars.position[i * 3 + k]).toBeGreaterThanOrEqual(0); expect(stars.position[i * 3 + k]).toBeLessThan(1); }
                const [size, brightness, glow] = [stars.look[i * 4]!, stars.look[i * 4 + 1]!, stars.look[i * 4 + 2]!];
                if (glow) glowing++;
                else { expect(size).toBeGreaterThanOrEqual(layer.size[0]); expect(size).toBeLessThanOrEqual(layer.size[1]); }
                expect(brightness).toBeGreaterThan(0.4);
                expect(brightness).toBeLessThanOrEqual(1);
                expect(stars.twinkle[i * 3]).toBeGreaterThan(0); // every star twinkles at some rate
                expect(stars.twinkle[i * 3 + 2]).toBeGreaterThan(0);
                expect(stars.twinkle[i * 3 + 2]).toBeLessThan(1); // never dims to nothing
            }
            if (layer.glowing === 0) expect(glowing).toBe(0);
            else expect(glowing / stars.count).toBeCloseTo(layer.glowing, 1);
        });
        for (let i = 1; i < counts.length; i++) expect(counts[i]!).toBeLessThan(counts[i - 1]!);
    });
});

describe('StarField without WebGL or a board canvas', () => {
    it('is simply off: render and cleanUp do nothing and do not throw', () => {
        const field = new StarField({ camera: { position: { x: 0, y: 0 } }, zoom: 1, width: 800, height: 600 } as never);
        expect(field.renderer).toBeNull();
        expect(() => { field.render(); field.cleanUp(); field.cleanUp(); }).not.toThrow();
        expect(document.querySelector('.starFieldCanvas')).toBeNull();
    });

    it('no WebGL context: no canvas left behind', () => {
        const container = document.createElement('div');
        const board = document.createElement('canvas');
        container.appendChild(board);
        document.body.appendChild(container);
        const field = new StarField({ camera: { position: { x: 0, y: 0 } }, zoom: 1, width: 800, height: 600, renderer: { domElement: board } } as never);
        expect(field.renderer).toBeNull(); // jsdom has no WebGL
        expect(document.querySelector('.starFieldCanvas')).toBeNull();
        container.remove();
    });
});

describe('StarField goes with the map picture', () => {
    afterEach(() => { document.getElementById('background')?.remove(); });

    function background(image: string | null) {
        document.getElementById('background')?.remove();
        if (image === null) return;
        const bg = document.createElement('div');
        bg.id = 'background';
        bg.style.backgroundImage = image;
        document.body.appendChild(bg);
    }

    /** A field with a stand-in renderer (jsdom has no WebGL): only its canvas is touched outside draw(). */
    function field() {
        const f = new StarField({ camera: { position: { x: 0, y: 0 } }, zoom: 1, width: 800, height: 600 } as never);
        const canvas = document.createElement('canvas');
        f.renderer = { domElement: canvas } as never;
        const draw = vi.spyOn(f, 'draw').mockImplementation(() => { f.lastKey = f.viewKey(); });
        return { f, canvas, draw };
    }

    it('off = #background\'s inline image is none (as EwButtons.setBackground sets it)', () => {
        background(null);
        expect(isMapBackgroundOff()).toBe(false);
        background('url("./img/maps/a.jpg")');
        expect(isMapBackgroundOff()).toBe(false);
        background(''); // a game without a map picture still gets stars
        expect(isMapBackgroundOff()).toBe(false);
        background('none');
        expect(isMapBackgroundOff()).toBe(true);
    });

    it('hidden and not drawn while off; shown and redrawn at once when back on', () => {
        const { f, canvas, draw } = field();
        background('url("./img/maps/a.jpg")');
        f.render();
        expect(draw).toHaveBeenCalledTimes(1);
        expect(canvas.style.display).toBe('');

        background('none');
        f.render();
        f.tick();
        expect(canvas.style.display).toBe('none');
        expect(draw).toHaveBeenCalledTimes(1);

        background('url("./img/maps/a.jpg")');
        f.render(); // the view did not change, but the stars were hidden: draw again
        expect(canvas.style.display).toBe('');
        expect(draw).toHaveBeenCalledTimes(2);
        f.cleanUp = () => undefined;
        if (f.frame !== null) cancelAnimationFrame(f.frame);
    });

    it('fades with the map picture as the board zooms far out, and is not drawn once gone', () => {
        expect([1, 6, 6.5, 7].map(backgroundOpacity)).toEqual([1, 1, 0.5, 0]);
        const { f, canvas, draw } = field();
        background('url("./img/maps/a.jpg")');
        f.webglScene.zoom = 6.5;
        f.render();
        expect([canvas.style.opacity, canvas.style.display, draw.mock.calls.length]).toEqual(['0.5', '', 1]);
        f.webglScene.zoom = 7;
        f.render();
        expect([canvas.style.opacity, canvas.style.display, draw.mock.calls.length]).toEqual(['0', 'none', 1]);
        f.webglScene.zoom = 2;
        f.render();
        expect([canvas.style.opacity, canvas.style.display, draw.mock.calls.length]).toEqual(['1', '', 2]);
        if (f.frame !== null) cancelAnimationFrame(f.frame);
    });
});
