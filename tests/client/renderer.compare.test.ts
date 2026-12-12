/**
 * HexRegion (grid-exact overlay geometry) and HexagonTexture against recordings (data/recorded/renderer.*.json,
 * recorded while still compared with the legacy client, so they hold what legacy did). (StarField is new in the
 * TS client: tests/client/starField.test.ts.)
 * Geometry is recorded as exact point lists; meshes as recorded THREE objects and calls.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { graphics } from '../../source/public/client-ts/lib/graphics';
import { HexRegion } from '../../source/public/client-ts/renderer/HexRegion';
import { createHexagonTexture } from '../../source/public/client-ts/renderer/texture/HexagonTexture';
import { generate } from './support/compare';
import { createFakeRenderer } from './support/fakeThree';
import { loadJQuery, type LegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';
import { createRandom } from './support/random';
import { installCanvasRecorder } from './support/recordingContext';
import { expectRecorded, expectRecordedForAll } from './support/recorded';

/** How many of `items`, written out whole, fit in `budget` bytes of JSON (at least `min`). */
function fitting(items: readonly unknown[], budget: number, min = 0): number {
    let used = 0, n = 0;
    for (const item of items) {
        used += (JSON.stringify(item) ?? '').length + 2;
        if (used > budget && n >= min) break;
        n++;
    }
    return n;
}

const HEX_DISTANCE = 86.60254037844386; // HEX_SIZE 50: sqrt(3) * 50, centre to centre

beforeAll(() => {
    loadJQuery();
});

afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
});

describe('HexRegion', () => {
    const ts = { HexRegion } as LegacyWorld;

    it('exposes the same functions in the same order', async () => {
        await expectRecorded(Object.keys(HexRegion), 'renderer.HexRegion.keys');
    });

    /** Membership tests. */
    function acceptFor(kind: number, seed: number) {
        const rnd = createRandom(seed);
        const density = rnd.float(0.2, 0.9);
        const startAngle = rnd.int(0, 359), width = rnd.pick([60, 90, 120, 180, 240, 300, 359]);
        const hashed = (a: number, b: number) => (((a * 73856093) ^ (b * 19349663) ^ seed) >>> 0) % 1000 < density * 1000;
        switch (kind) {
            case 0: return () => true;                                   // full disc
            case 1: return () => false;                                  // empty
            case 2: return (_x: number, _y: number, a: number, b: number) => hashed(a, b); // speckled: holes, pinches
            case 3: return (x: number, y: number) => {                    // a wedge (weapon arc)
                if (x === 0 && y === 0) return true;
                const angle = ((Math.atan2(-y, x) * 180 / Math.PI) + 360) % 360;
                return ((angle - startAngle + 360) % 360) <= width;
            };
            default: return (_x: number, _y: number, a: number, b: number) => Math.max(Math.abs(a), Math.abs(b), Math.abs(a + b)) >= 2; // ring with a hole
        }
    }

    it('buildRegion traces the same loops for discs, arcs, rings and speckled patches', async () => {
        const rnd = createRandom(4001);
        const cases = generate(600, (i) => ({
            range: rnd.int(0, 7), hexDistance: rnd.pick([HEX_DISTANCE, 100, 1, 86.6]), kind: i % 5, seed: rnd.int(1, 1e6), sectors: rnd.chance(0.5)
        }));
        const run = (world: LegacyWorld) => (c: (typeof cases)[number]) =>
            world.HexRegion.buildRegion(c.range, c.hexDistance, acceptFor(c.kind, c.seed), c.sectors);
        await expectRecordedForAll('renderer.buildRegion', cases, run(ts), 12);

        // Guard against easy inputs: the cases must include holes, multi-loop regions and big loops.
        const results = cases.map((c) => run(ts)(c) as Array<Array<{ x: number; y: number }>>);
        const holes = results.flat().filter((loop) => HexRegion.getSignedArea(loop) < 0).length;
        expect(holes).toBeGreaterThan(20);
        expect(results.filter((loops) => loops.length > 1).length).toBeGreaterThan(50);
        expect(Math.max(...results.flat().map((loop) => loop.length))).toBeGreaterThan(60);
    });

    it('buildRegionFromHexes, offsetToCube, getSignedArea and isPointInLoop', async () => {
        const rnd = createRandom(4002);
        const lists = generate(400, () => {
            const centre = rnd.hex(20);
            const hexes = rnd.chance(0.05) ? (rnd.chance(0.5) ? [] : null) : generate(rnd.int(1, 25), () => ({ q: centre.q + rnd.int(-4, 4), r: centre.r + rnd.int(-4, 4) }));
            return { centre, hexes };
        });
        await expectRecordedForAll('renderer.buildRegionFromHexes', lists, (c) => HexRegion.buildRegionFromHexes(c.centre, c.hexes, HEX_DISTANCE), 10);

        const hexes = generate(2000, () => rnd.hex(60));
        await expectRecordedForAll('renderer.offsetToCube', hexes, (h) => HexRegion.offsetToCube(h), 200);

        const loops = generate(300, () => generate(rnd.int(3, 12), () => rnd.point(300)));
        await expectRecordedForAll('renderer.getSignedArea', loops, (l) => HexRegion.getSignedArea(l), 100);
        const probes = generate(2000, () => ({ point: rnd.point(320), loop: rnd.pick(loops) }));
        await expectRecordedForAll('renderer.isPointInLoop', probes, (p) => HexRegion.isPointInLoop(p.point, p.loop), 300);
    });

    it('builds the same meshes: fill with holes, line outline, ribbon outline, overlay, dispose', async () => {
        const rnd = createRandom(4003);
        const cases = generate(120, (i) => ({
            loops: HexRegion.buildRegion(rnd.int(1, 4), HEX_DISTANCE, acceptFor(i % 5, rnd.int(1, 1e6)), rnd.chance(0.5)),
            colour: rnd.pick([0x112233, undefined, 0]), opacity: rnd.pick([0.3, undefined, 0]),
            borderColour: rnd.pick([0xff0000, undefined]), borderOpacity: rnd.pick([0.8, undefined]), width: rnd.pick([undefined, 0, 3.4, -1])
        }));
        const run = (world: LegacyWorld, isTs: boolean) => (c: (typeof cases)[number]) => {
            const fake = createFakeRenderer();
            if (isTs) window.THREE = fake.THREE as unknown as typeof window.THREE; else world.THREE = fake.THREE;
            const loops = JSON.parse(JSON.stringify(c.loops)); // plain copies
            const fill = world.HexRegion.buildFill(loops, c.colour, c.opacity);
            const outline = world.HexRegion.buildOutline(loops, c.borderColour, c.borderOpacity, c.width);
            const ribbon = world.HexRegion.buildRibbon(loops, c.borderColour, c.borderOpacity, c.width ?? 2);
            const overlay = world.HexRegion.buildOverlay(loops, c.colour, c.opacity, c.borderColour, c.borderOpacity, c.width);
            world.HexRegion.dispose(overlay);
            world.HexRegion.dispose(null);
            return toPlain({ fill, outline, ribbon, overlay, log: fake.log });
        };
        // a case's meshes are ~100 KB: all cases as a digest, and the first case's THREE calls written out as far as
        // ~30 KB goes (the rest of them as a digest)
        await expectRecordedForAll('renderer.meshes', cases, run(ts, true), 0);
        const first = (run(ts, true)(cases[0]!) as { log: unknown[] }).log;
        await expectRecordedForAll('renderer.meshes.firstCase', first, (e) => e, fitting(first, 30_000, 1));
    });

    it('buildRibbon on arbitrary loops: sharp spikes hit the miter clamp, doubled-back paths the fallback', async () => {
        const rnd = createRandom(4004);
        const cases = generate(200, (i) => {
            const width = rnd.pick([1, 4, 12]);
            if (i % 4 === 0) return { width, loop: [{ x: 0, y: 0 }, { x: 100, y: rnd.float(0.1, 8) }, { x: 0, y: rnd.float(1, 6) }] }; // a needle: very sharp corners
            if (i % 4 === 1) return { width, loop: [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 30 }] };            // doubles back on itself
            if (i % 4 === 2) return { width, loop: [{ x: 1, y: 1 }, { x: 1, y: 1 }, { x: 40, y: 2 }] };                              // a zero-length edge
            return { width, loop: generate(rnd.int(3, 9), () => rnd.point(200)) };
        });
        const run = (world: LegacyWorld, isTs: boolean) => (c: (typeof cases)[number]) => {
            const fake = createFakeRenderer();
            if (isTs) window.THREE = fake.THREE as unknown as typeof window.THREE; else world.THREE = fake.THREE;
            world.HexRegion.buildRibbon([c.loop], 0xabcdef, 0.5, c.width);
            return toPlain(fake.log);
        };
        await expectRecordedForAll('renderer.buildRibbon', cases, run(ts, true), 4);
    });
});

describe('HexagonTexture', () => {
    it('renders the same hex-grid canvases and builds the same repeating textures', async () => {
        const scenario = (texture: LegacyWorld, fake: ReturnType<typeof createFakeRenderer>, log: unknown[]) => {
            const results = [
                outcome(() => texture.renderHexGrid(512, 'rgba(1,2,3,0.4)', 'rgba(4,5,6,0.1)', 10)),
                outcome(() => texture.renderHexGrid(256, '#fff', '#000', 3, true)),
                outcome(() => texture.getHexTexture(128, 'red', 'blue', 2)),
                outcome(() => texture.getHexGridTexture(1024, 199, 150, 'white', 'transparent', 20)),
                outcome(() => texture.getTexture(document.createElement('canvas'))),
                outcome(() => texture.getTexture(document.createElement('canvas'), 0, 7))
            ];
            return { results, shape: { keys: Object.keys(texture), forIn: forInKeys(texture), name: texture.constructor.name, graphics: toPlain(texture.graphics) }, log: toPlain([...fake.log, ...log]) };
        };

        const tsLog: unknown[] = [];
        const tsFake = createFakeRenderer();
        installCanvasRecorder(tsLog);
        window.THREE = tsFake.THREE as unknown as typeof window.THREE;
        window.Config = { HEX_SIZE: 50 };
        const tsResult = scenario(createHexagonTexture(graphics) as unknown as LegacyWorld, tsFake, tsLog);
        await expectRecorded({ results: tsResult.results, shape: tsResult.shape }, 'renderer.HexagonTexture');
        await expectRecordedForAll('renderer.HexagonTexture.log', tsResult.log as unknown[], (e) => e, 300);

        expect((tsResult.log as unknown[]).length).toBeGreaterThan(100); // guard: it really drew
    });
});
