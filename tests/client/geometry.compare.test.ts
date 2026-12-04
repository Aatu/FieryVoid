/**
 * Legacy vs TS: hexagon.Offset, hexagon.Cube, HexagonMath and coordinateConverter.
 * The legacy files are the reference (.claude/skills/ts-port/SKILL.md section 4).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { coordinateConverter } from '../../source/public/client-ts/lib/coordinateConverter';
import { HexagonMath } from '../../source/public/client-ts/lib/HexagonMath';
import { Cube } from '../../source/public/client-ts/model/hexagon/Cube';
import { Offset } from '../../source/public/client-ts/model/hexagon/Offset';
import { expectSameForAll, generate } from './support/compare';
import { createLegacyWorld, type LegacyWorld } from './support/legacyWorld';
import { forInKeys } from './support/plain';
import { createRandom } from './support/random';

const FILES = [
    'client/lib/HexagonMath.js',
    'client/lib/coordinateConverter.js',
    'client/mathlib.js',
    'client/model/hexagon/Offset.js',
    'client/model/hexagon/Cube.js'
];
const HEX_SIZE = 50; // game.php's inline Config

let legacy: LegacyWorld;
const ts = { hexagon: { Offset, Cube }, HexagonMath, coordinateConverter };

/** Same converter state in both worlds. */
function setUpConverters(width: number, height: number, camera: { x: number; y: number }, zoom: number): void {
    for (const world of [legacy, ts]) {
        world.coordinateConverter.init(width, height);
        world.coordinateConverter.onCameraMoved({ ...camera });
        world.coordinateConverter.onZoom(zoom);
    }
}

/** The TS converter's additions for the 3D view (step 1a); null camera = the legacy arithmetic. */
const CAMERA_KEYS = ['camera', 'setCamera', 'getGameUnitsPerPixel'];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function withoutCamera(state: Record<string, any>) {
    expect(state.camera ?? null).toBeNull();
    delete state.camera;
    return state;
}

beforeAll(() => {
    legacy = createLegacyWorld(FILES, { Config: { HEX_SIZE } });
    window.Config = { HEX_SIZE };
    setUpConverters(1600, 900, { x: 120.5, y: -340 }, 1.25);
});

describe('object shape seen by legacy code', () => {
    it('instances and prototypes enumerate the same keys in the same order', () => {
        expect(forInKeys(new ts.hexagon.Offset(3, -2))).toEqual(forInKeys(new legacy.hexagon.Offset(3, -2)));
        expect(forInKeys(new ts.hexagon.Cube(1, -3, 2))).toEqual(forInKeys(new legacy.hexagon.Cube(1, -3, 2)));
        expect(forInKeys(ts.HexagonMath)).toEqual(forInKeys(legacy.HexagonMath));
        // TS-only (3D view step 1a, tests/client/coordinateConverterCamera.test.ts): the camera field and two methods.
        const tsKeys = forInKeys(ts.coordinateConverter);
        expect(tsKeys.filter((k: string) => !CAMERA_KEYS.includes(k))).toEqual(forInKeys(legacy.coordinateConverter));
        expect(tsKeys.filter((k: string) => CAMERA_KEYS.includes(k)).sort()).toEqual([...CAMERA_KEYS].sort());
        expect(Object.keys(new ts.hexagon.Offset(1, 2))).toEqual(['q', 'r']);
        expect(JSON.stringify(new ts.hexagon.Cube(1.23456, -1.23456, 0))).toEqual(JSON.stringify(new legacy.hexagon.Cube(1.23456, -1.23456, 0)));
    });

    it('constructors and statics match', () => {
        expect(typeof ts.hexagon.Offset).toBe(typeof legacy.hexagon.Offset);
        expect(ts.hexagon.Cube.PRECISION).toBe(legacy.hexagon.Cube.PRECISION);
        expect(Object.keys(ts.hexagon.Cube)).toEqual(Object.keys(legacy.hexagon.Cube));
    });
});

describe('hexagon.Offset', () => {
    const rnd = createRandom(1001);
    const hexes = generate(1500, () => rnd.hex(40));

    it('neighbours, add, equals, toCube, distanceTo', () => {
        const run = (world: LegacyWorld) => (h: { q: number; r: number }) => {
            const a = new world.hexagon.Offset(h.q, h.r);
            const b = new world.hexagon.Offset({ q: h.r, r: h.q });
            return {
                neighbours: a.getNeighbours(),
                dirs: [0, 1, 2, 3, 4, 5, 6, -1].map((d) => a.getNeighbourAtDirection(d)),
                add: a.add(b),
                equals: [a.equals(b), a.equals({ q: h.q, r: h.r })],
                cube: a.toCube(),
                distance: a.distanceTo(b)
            };
        };
        expectSameForAll('Offset', hexes, run(legacy), run(ts));
    });

    it('non-integer and odd inputs behave the same', () => {
        const odd = [{ q: 0.5, r: 1 }, { q: 2, r: 1.5 }, { q: -0, r: 0 }, { q: NaN, r: 2 }, { q: 3, r: -1 }];
        const run = (world: LegacyWorld) => (h: { q: number; r: number }) => {
            const a = new world.hexagon.Offset(h.q, h.r);
            return { a, neighbours: a.getNeighbours(), cube: a.toCube() };
        };
        expectSameForAll('Offset odd', odd, run(legacy), run(ts));
    });
});

describe('hexagon.Cube', () => {
    const rnd = createRandom(1002);
    const triples = generate(1500, () => {
        const x = rnd.chance(0.5) ? rnd.int(-30, 30) : rnd.float(-30, 30);
        const y = rnd.chance(0.5) ? rnd.int(-30, 30) : rnd.float(-30, 30);
        // Mostly valid (x + y + z = 0); sometimes invalid, to compare the thrown error.
        const z = rnd.chance(0.9) ? -x - y : rnd.float(-30, 30);
        return { x, y, z, scale: rnd.pick([0, 1, 2, -1, 0.5, 1.37]), dir: rnd.int(-1, 6) };
    });

    it('construction, rounding and arithmetic', () => {
        const run = (world: LegacyWorld) => (t: (typeof triples)[number]) => {
            const C = world.hexagon.Cube;
            const c = new C(t.x, t.y, t.z);
            const r = c.round();
            const other = new C({ x: 1, y: -2, z: 1 });
            return {
                c, r,
                str: c.toString(),
                neighbours: r.getNeighbours(),
                moved: r.moveToDirection(t.dir),
                add: r.add(other), sub: r.subtract(other), scale: c.scale(t.scale),
                dist: c.distanceTo(other), eq: [r.equals(r.round()), r.equals(other)],
                facing: [r.getFacing(r.moveToDirection(3)), r.getFacing(other)],
                offset: r.toOffset(),
                fmt: c._formatNumber(t.x * 1.000001)
            };
        };
        expectSameForAll('Cube', triples, run(legacy), run(ts));
    });
});

describe('HexagonMath', () => {
    const sizes = [undefined, 0, 1, 25, 50, 73.5, -10];
    const counts = [0, 1, 2, 3, 10, 31, 64];

    it('every method with default and explicit hex sizes', () => {
        const run = (world: LegacyWorld) => (size: number | undefined) => {
            const m = world.HexagonMath;
            return {
                h: m.getHexHeight(size), w: m.getHexWidth(size), row: m.getHexRowHeight(size),
                th: m.getTextureHeight(size), tw: m.getTextureWidth(size),
                a: m.getHexA(size), b: m.getHexB(size),
                gw: counts.map((n) => m.getGridWidth(n)), gh: counts.map((n) => m.getGridHeight(n))
            };
        };
        expectSameForAll('HexagonMath', sizes, run(legacy), run(ts));
    });
});

describe('coordinateConverter', () => {
    const rnd = createRandom(1003);
    const cases = generate(2000, () => ({ p: rnd.point(), h: rnd.hex(40), cube: rnd.chance(0.3) }));

    it('hex <-> game <-> viewport conversions', () => {
        const run = (world: LegacyWorld) => (c: (typeof cases)[number]) => {
            const cc = world.coordinateConverter;
            const offset = new world.hexagon.Offset(c.h.q, c.h.r);
            const hexInput = c.cube ? offset.toCube() : offset;
            return {
                toHex: cc.fromGameToHex(c.p),
                fromPlain: cc.fromHexToGame({ q: c.h.q, r: c.h.r }),
                fromHex: cc.fromHexToGame(hexInput),
                toView: cc.fromHexToViewport(hexInput),
                vp2g: cc.fromViewPortToGame(c.p),
                g2vp: cc.fromGameToViewPort(c.p)
            };
        };
        expectSameForAll('coordinateConverter', cases, run(legacy), run(ts));
    });

    it('state changes and derived sizes', () => {
        const steps = [
            { width: 800, height: 600, camera: { x: 0, y: 0 }, zoom: 1 },
            { width: 1920, height: 1080, camera: { x: -500.25, y: 220 }, zoom: 0.5 },
            { width: 375, height: 812, camera: { x: 12, y: 13 }, zoom: 3.75 }
        ];
        for (const step of steps) {
            setUpConverters(step.width, step.height, step.camera, step.zoom);
            for (const world of [legacy, ts]) world.coordinateConverter.onResize(step.width + 1, step.height - 1);
            const read = (world: LegacyWorld) => ({
                state: withoutCamera({ ...world.coordinateConverter }),
                h: world.coordinateConverter.getHexHeightViewport(),
                w: world.coordinateConverter.getHexWidthViewport(),
                d: world.coordinateConverter.getHexDistance()
            });
            expect(JSON.parse(JSON.stringify(read(ts)))).toEqual(JSON.parse(JSON.stringify(read(legacy))));
        }
        setUpConverters(1600, 900, { x: 120.5, y: -340 }, 1.25);
    });

    it('rejects bad input the same way', () => {
        const bad = [undefined, null, 5, 'x'];
        const run = (world: LegacyWorld) => (v: unknown) => world.coordinateConverter.fromHexToGame(v);
        expectSameForAll('fromHexToGame bad input', bad, run(legacy), run(ts));
    });
});
