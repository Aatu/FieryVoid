/**
 * mathlib: every method, with seeded inputs and edge cases, against recorded results (data/recorded/mathlib.*.json,
 * recorded while still compared with the legacy client, so they hold what legacy answered). Drawing methods are
 * recorded through a fake THREE/canvas: the objects built and the calls made, in order.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { coordinateConverter } from '../../source/public/client-ts/lib/coordinateConverter';
import { HexagonMath } from '../../source/public/client-ts/lib/HexagonMath';
import { mathlib } from '../../source/public/client-ts/mathlib';
import { Cube } from '../../source/public/client-ts/model/hexagon/Cube';
import { Offset } from '../../source/public/client-ts/model/hexagon/Offset';
import { generate } from './support/compare';
import { createFakeRenderer } from './support/fakeThree';
import type { PageGlobals } from './support/pageGlobals';
import { toPlain } from './support/plain';
import { expectRecorded, expectRecordedForAll } from './support/recorded';
import { createRandom } from './support/random';

const HEX_SIZE = 50;

const ts = { mathlib, coordinateConverter, HexagonMath, hexagon: { Offset, Cube } } as PageGlobals;

beforeAll(() => {
    window.Config = { HEX_SIZE };
    for (const world of [ts]) {
        world.coordinateConverter.init(1600, 900);
        world.coordinateConverter.onCameraMoved({ x: 0, y: 0 });
        world.coordinateConverter.onZoom(1);
    }
});

afterEach(() => {
    vi.restoreAllMocks();
});

const used = new Map<string, number>();
/** A recording's name, unique in the file: a second sweep of the same method is <name>.2. */
function recordingName(label: string): string {
    const n = (used.get(label) ?? 0) + 1;
    used.set(label, n);
    return 'mathlib.' + label + (n > 1 ? '.' + n : '');
}

/** One mathlib method over generated argument lists, against its recording. */
async function compareMethod(name: string, argLists: readonly unknown[][]): Promise<void> {
    await expectRecordedForAll(recordingName(name), argLists, (args) => ts.mathlib[name](...args));
   
}

it('exposes the same methods in the same order', async () => {
    await expectRecorded(Object.keys(ts.mathlib), 'mathlib.keys');
});

describe('pure arithmetic', () => {
    const rnd = createRandom(2001);
    const N = 3000;

    it('distance', async () => {
        await compareMethod('distance', generate(N, () => {
            const a = rnd.point(), b = rnd.point();
            return rnd.chance(0.5) ? [a.x, a.y, b.x, b.y] : [a, b];
        }));
    });

    it('angles and arcs', async () => {
        await compareMethod('addToDirection', generate(N, () => [rnd.angle(), rnd.angle()]));
        await compareMethod('getAngleBetween', generate(N, () => [rnd.angle(), rnd.angle(), rnd.pick([true, false, undefined, 1, 0])]));
        await compareMethod('getArcLength', generate(N, () => [rnd.angle(), rnd.angle()]));
        await compareMethod('getArcCentre', generate(N, () => [rnd.angle(), rnd.angle()]));
        await compareMethod('getAngleDistance', generate(N, () => [rnd.angle(), rnd.angle()]));
        await compareMethod('isInArc', generate(N, () => [rnd.angle(), rnd.pick([0, 60, 300, 360, rnd.angle()]), rnd.pick([0, 120, 240, 360, rnd.angle()])]));
        await compareMethod('radianToDegree', generate(N, () => [rnd.float(-10, 10)]));
        await compareMethod('degreeToRadian', generate(N, () => [rnd.angle()]));
        await compareMethod('hexFacingToAngle', generate(200, () => [rnd.pick([0, 1, 2, 3, 4, 5, 6, -1, 2.5, '1', null, undefined])]));
        await compareMethod('addToHexFacing', generate(N, () => [rnd.int(0, 5), rnd.facing()]));
    });

    it('points', async () => {
        await compareMethod('getPointBetween', generate(N, () => [rnd.point(), rnd.point(), rnd.float(-0.5, 1.5), rnd.pick([true, false, undefined])]));
        await compareMethod('getPointInDirection', generate(N, () => [rnd.float(0, 500), rnd.angle(), rnd.float(-1000, 1000), rnd.float(-1000, 1000), rnd.pick([true, false])]));
        await compareMethod('doLinesIntersect', generate(N, () => {
            // Mix random segments with collinear and touching ones.
            const p1 = rnd.point(200), p2 = rnd.point(200);
            if (rnd.chance(0.2)) return [p1, p2, { ...p1 }, { x: p1.x + (p2.x - p1.x) * 2, y: p1.y + (p2.y - p1.y) * 2 }];
            if (rnd.chance(0.1)) return [p1, p2, { ...p2 }, rnd.point(200)];
            return [p1, p2, rnd.point(200), rnd.point(200)];
        }));
    });

    it('arrayIsEmpty', async () => {
        await compareMethod('arrayIsEmpty', [[[]], [[1]], [{}], [{ a: 1 }], [''], ['abc'], [null], [undefined], [new Array(3)]]);
    });

    it('getSeededRandomGenerator', async () => {
        const seeds = [1, 2, 42, 123456789, 2147483646, 0.5, -7];
        const run = (world: PageGlobals) => (seed: number | undefined) => {
            const next = world.mathlib.getSeededRandomGenerator(seed);
            return Array.from({ length: 20 }, () => next());
        };
        await expectRecordedForAll(recordingName('seeded generator'), seeds, run(ts));

        // No seed: falls back to Math.random(), stubbed.
        vi.spyOn(Math, 'random').mockReturnValue(0.123);
        await expectRecordedForAll(recordingName('unseeded generator'), [undefined, 0], run(ts));
       
    });
});

describe('hex grid', () => {
    const rnd = createRandom(2002);
    const N = 2000;

    it('neighbours, rings and rotation', async () => {
        await compareMethod('offsetNeighbors', generate(N, () => [rnd.hex(50)]));
        await compareMethod('getNeighbouringHexes', generate(300, () => [rnd.hex(30), rnd.int(-1, 5)]));
        await compareMethod('getPerimeterHexes', generate(300, () => [rnd.hex(30), rnd.int(-1, 5)]));
        await compareMethod('rotateHex', generate(N, () => [rnd.int(-30, 30), rnd.int(-30, 30), rnd.int(0, 7)]));
        await compareMethod('getRotatedHex', generate(N, () => [rnd.hex(30), rnd.hex(4), rnd.int(-2, 7)]));
        await compareMethod('getPerimeterHexes', generate(300, () => [rnd.hex(30), 0, generate(rnd.int(1, 6), () => rnd.hex(3)), rnd.int(0, 5)]));
        await compareMethod('getHexCorners', generate(N, () => [rnd.hex(40)]));
    });

    it('hexLine (server mirror)', async () => {
        await compareMethod('hexLine', generate(4000, () => [rnd.hex(40), rnd.hex(40)]));
        await compareMethod('hexLine', generate(200, () => [rnd.hex(60), rnd.hex(60)])); // past the 50-step cap
    });

    it('moveInDirection, getHexDirection, getHexTurnCost (server mirrors)', async () => {
        const bearing = () => rnd.pick([0, 60, 120, 180, 240, 300, 360, -60, 30, 59, 61, 719, '120', '60.9', rnd.int(-720, 720)]);
        await compareMethod('moveInDirection', generate(N, () => [rnd.chance(0.2) ? { q: String(rnd.int(-20, 20)), r: String(rnd.int(-20, 20)) } : rnd.hex(20), bearing(), rnd.int(0, 8)]));
        await compareMethod('getHexDirection', generate(N, () => {
            const from = rnd.hex(15);
            // Half the time, a hex straight along an axis from `from`.
            if (rnd.chance(0.5)) {
                const to = ts.mathlib.moveInDirection(from, rnd.pick([0, 60, 120, 180, 240, 300]), rnd.int(0, 6));
                return [from, { q: to.q, r: to.r }];
            }
            return [from, rnd.hex(15)];
        }));
        await compareMethod('getHexTurnCost', generate(N, () => [bearing(), bearing()]));
    });

    it('line of sight', async () => {
        await compareMethod('isLoSBlocked', generate(1500, () => {
            const start = rnd.hex(12), end = rnd.hex(12);
            const blocked = generate(rnd.int(0, 12), () => rnd.hex(12));
            if (rnd.chance(0.2)) blocked.push({ ...start }, { q: 'x', r: 2 } as never);
            return [start, end, blocked];
        }));
    });

    it('compass headings of points and hexes', async () => {
        const cases = generate(N, () => ({ a: rnd.point(), b: rnd.point(), ha: rnd.hex(30), hb: rnd.hex(30), mode: rnd.int(0, 2) }));
        const run = (world: PageGlobals) => (c: (typeof cases)[number]) => {
            const O = world.hexagon.Offset;
            if (c.mode === 0) return world.mathlib.getCompassHeadingOfPoint(c.a, c.b);
            if (c.mode === 1) return world.mathlib.getCompassHeadingOfPoint(new O(c.ha.q, c.ha.r), new O(c.hb.q, c.hb.r));
            return world.mathlib.getCompassHeadingOfPoint(c.a, new O(c.hb.q, c.hb.r));
        };
        await expectRecordedForAll(recordingName('getCompassHeadingOfPoint'), cases, run(ts));
    });
});

describe('ship-based helpers (shipManager stubbed identically in both worlds)', () => {
    const rnd = createRandom(2003);

    type FakeShip = { id: number; pos: { q: number; r: number }; prev: { q: number; r: number }; heading: number; ini: number; speed: number; attached?: Record<number, number> };

    function stubShipManager(world: PageGlobals) {
        const O = world.hexagon.Offset;
        return {
            getShipPosition: (s: FakeShip) => new O(s.pos.q, s.pos.r),
            getShipHeadingAngle: (s: FakeShip) => s.heading,
            hasBetterInitive: (a: FakeShip, b: FakeShip) => a.ini > b.ini,
            movement: {
                getSpeed: (s: FakeShip) => s.speed,
                getPreviousLocation: (s: FakeShip) => new O(s.prev.q, s.prev.r)
            }
        };
    }

    const cases = generate(2000, (i) => {
        const shared = rnd.chance(0.5);
        const a: FakeShip = { id: 1, pos: rnd.hex(10), prev: rnd.hex(10), heading: rnd.pick([0, 60, 120, 180, 240, 300]), ini: rnd.int(0, 3), speed: rnd.int(0, 2) };
        const b: FakeShip = { id: 2, pos: shared ? { ...a.pos } : rnd.hex(10), prev: rnd.hex(10), heading: rnd.pick([0, 60, 120, 180, 240, 300]), ini: rnd.int(0, 3), speed: rnd.int(0, 2) };
        if (i % 7 === 0) a.attached = { 2: 1 };
        if (i % 11 === 0) b.attached = { 1: 0 };
        return [a, b];
    });

    it('getCompassHeadingOfShip and getDistanceBetweenShipsInHex', async () => {
        window.shipManager = stubShipManager(ts) as unknown as Window['shipManager'];
        await compareMethod('getCompassHeadingOfShip', cases);
        await compareMethod('getDistanceBetweenShipsInHex', cases);
    });
});

describe('line-of-sight drawing (compared as recorded THREE/canvas data)', () => {
    const rnd = createRandom(2004);

    /** Give a world a fresh fake renderer and an empty scene; returns what to compare afterwards. */
    function fakeRendererFor(world: PageGlobals, isTs: boolean) {
        const fake = createFakeRenderer();
        const scene = { added: [] as unknown[], add(o: unknown) { this.added.push(o); } };
        const webglScene = { scene, zoom: 1.6 };
        if (isTs) {
            window.THREE = fake.THREE as unknown as typeof window.THREE;
            window.webglScene = webglScene as unknown as Window['webglScene'];
            window.LosSprite = undefined;
            window.gamedata = { blockedHexes: [] } as unknown as Window['gamedata'];
            vi.spyOn(document, 'createElement').mockImplementation(fake.document.createElement as never);
        } else {
            world.THREE = fake.THREE;
            world.webglScene = webglScene;
            world.LosSprite = undefined;
            world.gamedata = { blockedHexes: [] };
            world.document = fake.document;
        }
        return {
            fake,
            setBlocked(hexes: unknown[]) { (isTs ? window : world).gamedata.blockedHexes = hexes; },
            snapshot: () => toPlain({ log: fake.log, los: (isTs ? window : world).LosSprite, scene: scene.added.length })
        };
    }

    it('showLoS draws the same ruler, hexes and labels, call for call', async () => {
        const cases = generate(150, () => ({
            start: rnd.chance(0.05) ? null : rnd.hex(10),
            target: rnd.hex(10),
            blocked: generate(rnd.int(0, 10), () => rnd.hex(10)),
            again: rnd.hex(10)
        }));
        const run = (world: PageGlobals, isTs: boolean) => (c: (typeof cases)[number]) => {
            const r = fakeRendererFor(world, isTs);
            r.setBlocked(c.blocked);
            const first = world.mathlib.showLoS(c.start, c.target);
            // Second call in the same scene exercises clearLosSprite on a populated group.
            const second = world.mathlib.showLoS(c.start, c.again);
            vi.restoreAllMocks();
            return { first, second, data: r.snapshot() };
        };
        await expectRecordedForAll(recordingName('showLoS'), cases, run(ts, true), 5);
    });

    it('drawHex without fill, and with too few corners', async () => {
        const cases = [{ n: 6, fill: null }, { n: 6, fill: 0x112233 }, { n: 5, fill: null }, { n: 0, fill: null }];
        const run = (world: PageGlobals, isTs: boolean) => (c: (typeof cases)[number]) => {
            const r = fakeRendererFor(world, isTs);
            world.mathlib.drawRuler({ x: 0, y: 0 }, { x: 100, y: 0 }); // creates LosSprite
            const corners = world.mathlib.getHexCorners({ q: 1, r: 1 }).slice(0, c.n);
            const out = c.fill === null ? world.mathlib.drawHex(corners) : world.mathlib.drawHex(corners, 0xabcdef, c.fill);
            vi.restoreAllMocks();
            return { out, data: r.snapshot() };
        };
        await expectRecordedForAll(recordingName('drawHex'), cases, run(ts, true));
    });

    it('clearLosSprite with nothing to clear', async () => {
        for (const value of [undefined, null, {}, { children: 'x' }]) {
            window.LosSprite = value;
            expect(() => ts.mathlib.clearLosSprite()).not.toThrow();
        }
    });
});
