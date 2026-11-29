/**
 * Legacy vs TS: client/model/EdfNetLinks.js (window.EdfNetLinks), the client mirror of the
 * server's Energy Draining Net linking.
 *
 * Pure hex geometry, but corridorCandidates walks the grid with the global
 * mathlib.getNeighbouringHexes, so each world gets its own real mathlib (legacy mathlib.js in the
 * sandbox, the TS mathlib on window for the port).
 *
 * resolve() is fed seeded random boards shaped like PhaseStrategy's call: several teams, Nets in
 * clusters so links, corridors and closed areas form, coverage built from discs plus the Nets' own
 * hexes, occupancy that steers the corridor choice, negative coordinates, and a few huge rings that
 * trip the sweep refusal. Each world gets its own copy of every board; the result (or thrown
 * error), resolve.refusals, and every input afterwards (coverage is mutated) must match. The calls
 * run in the same sequence in both worlds, so refusals left over from an earlier call compare too.
 * The other exports (distance, containsUnit, corridorCandidates, closedCore) are compared directly.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { mathlib } from '../../source/public/client-ts/mathlib';
import { createEdfNetLinks } from '../../source/public/client-ts/model/EdfNetLinks';
import { expectSameForAll, generate } from './support/compare';
import { createLegacyWorld, type LegacyWorld } from './support/legacyWorld';
import { outcome, toPlain } from './support/plain';
import { createRandom } from './support/random';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
type Hex = { q: number; r: number };

const FILES = [
    'client/lib/HexagonMath.js',
    'client/lib/coordinateConverter.js',
    'client/mathlib.js',
    'client/model/EdfNetLinks.js'
];

let legacy: LegacyWorld;
let ts: Any;

beforeAll(() => {
    legacy = createLegacyWorld(FILES, { Config: { HEX_SIZE: 50 } });
    (window as Any).mathlib = mathlib;
    ts = createEdfNetLinks();
});

const clone = <T>(value: T): T => (value === undefined ? value : JSON.parse(JSON.stringify(value)));
const key = (h: Hex) => h.q + ',' + h.r;
const cube = (h: Hex) => { const x = h.q - ((h.r + (h.r & 1)) / 2); return { x, y: -x - h.r, z: h.r }; };
const hexDistance = (a: Hex, b: Hex) => {
    const ca = cube(a), cb = cube(b);
    return Math.max(Math.abs(ca.x - cb.x), Math.abs(ca.y - cb.y), Math.abs(ca.z - cb.z));
};

it('exposes the same members in the same order', () => {
    expect(toPlain(ts)).toEqual(toPlain(legacy.EdfNetLinks));
    expect(Object.keys(ts)).toEqual(Object.keys(legacy.EdfNetLinks));
});

describe('helpers', () => {
    const rnd = createRandom(9571);
    const near = (h: Hex, d: number): Hex => ({ q: h.q + rnd.int(-d, d), r: h.r + rnd.int(-d, d) });

    it('distance', () => {
        const inputs: Any[][] = generate(3000, () => {
            const a = rnd.hex(40);
            return [a, rnd.chance(0.5) ? near(a, 4) : rnd.hex(40)];
        });
        inputs.push([{ q: 0, r: 0 }, { q: 0, r: 0 }], [{ q: -1, r: -1 }, { q: 1, r: 1 }], [undefined, { q: 0, r: 0 }],
            [{ q: 0.5, r: 1.5 }, { q: -2, r: 3 }], [{ q: '2', r: '3' }, { q: 0, r: 0 }], [null, null]);
        expectSameForAll('distance', inputs, (args) => legacy.EdfNetLinks.distance(...clone(args)), (args) => ts.distance(...clone(args)));
    });

    it('containsUnit', () => {
        let inside = 0, outside = 0, pairs = 0, collinear = 0, fractional = 0;
        const inputs: Any[][] = generate(6000, () => {
            const base = rnd.hex(20);
            const n = rnd.pick([0, 1, 2, 2, 3, 3, 3, 4, 5, 6, 8]);
            let positions: Hex[];
            if (rnd.chance(0.15) && n >= 3) {
                // All on one hex line (same r, or a cube diagonal) - the degenerate hull.
                const step = rnd.pick([{ q: 1, r: 0 }, { q: 0, r: 2 }, { q: 1, r: 2 }]);
                positions = generate(n, (i) => ({ q: base.q + step.q * i * rnd.int(1, 2), r: base.r + step.r * i }));
                collinear++;
            } else {
                positions = generate(n, () => (rnd.chance(0.1) ? { ...base } : near(base, 3)));
            }
            const unit = rnd.chance(0.3) && n ? { ...rnd.pick(positions) } : near(base, 5);
            // A fractional unit position: with whole hexes every centre lies either within sqrt(3)/2
            // of a lattice line or at least sqrt(3) from it, so the direction-dependent part of
            // touchTolerance (sqrt(3)/2 .. 1) only shows off the lattice.
            if (rnd.chance(0.2)) { unit.q += rnd.float(-1, 1); fractional++; }
            return [unit, positions];
        });
        // Every position on one hex (a zero-length segment, or a hull that collapses to a point),
        // with the unit a fraction of a hex away.
        generate(300, () => {
            const at = rnd.hex(20);
            const positions = generate(rnd.int(2, 4), () => ({ ...at }));
            return [{ q: at.q + rnd.float(-1.2, 1.2), r: at.r + rnd.pick([0, 0, 1, -1]) }, positions];
        }).forEach((input) => inputs.push(input));
        inputs.push([{ q: 0, r: 0 }, []], [{ q: 0, r: 0 }, null], [undefined, [{ q: 0, r: 0 }, { q: 1, r: 1 }]]);
        expectSameForAll('containsUnit', inputs, (args) => legacy.EdfNetLinks.containsUnit(...clone(args)), (args) => {
            const result = ts.containsUnit(...clone(args));
            if (result === true) inside++; else outside++;
            if ((args[1] as Hex[] | null)?.length === 2) pairs++;
            return result;
        });
        expect(inside).toBeGreaterThan(1000);
        expect(outside).toBeGreaterThan(1000);
        expect(pairs).toBeGreaterThan(500);
        expect(collinear).toBeGreaterThan(300);
        expect(fractional).toBeGreaterThan(800);
    });

    it('corridorCandidates', () => {
        let empty = 0, single = 0, many = 0;
        const inputs: unknown[][] = generate(600, () => {
            const a = rnd.hex(30);
            return [a, near(a, rnd.int(0, 3))];
        });
        inputs.push([{ q: 0, r: 0 }, { q: 0, r: 0 }], [null, { q: 0, r: 0 }], [{ q: 0, r: 0 }, undefined]);
        expectSameForAll('corridorCandidates', inputs, (args) => legacy.EdfNetLinks.corridorCandidates(...clone(args)), (args) => {
            const result = ts.corridorCandidates(...clone(args));
            if (result.length === 0) empty++; else if (result.length === 1) single++; else many++;
            return result;
        });
        expect(empty).toBeGreaterThan(50);
        expect(single).toBeGreaterThan(20);
        expect(many).toBeGreaterThan(100);
    });

    it('closedCore', () => {
        let empty = 0, nonEmpty = 0;
        const inputs: Any[][] = generate(1500, () => {
            const n = rnd.int(0, 9);
            const group = generate(n, (i) => i).filter(() => rnd.chance(0.9));
            const links: Record<number, Record<number, boolean>> = {};
            const density = rnd.float(0.1, 0.6);
            for (let i = 0; i < n; i++) {
                for (let j = i + 1; j < n; j++) {
                    if (!rnd.chance(density)) continue;
                    (links[i] ??= {})[j] = true;
                    (links[j] ??= {})[i] = true;
                }
            }
            return [group, links];
        });
        inputs.push([[], {}], [[0, 1, 2], { 0: { 1: true }, 1: { 0: true, 2: true }, 2: { 1: true } }], [[0], null]);
        expectSameForAll('closedCore', inputs, (args) => legacy.EdfNetLinks.closedCore(...clone(args)), (args) => {
            const result = ts.closedCore(...clone(args));
            if (result.length) nonEmpty++; else empty++;
            return result;
        });
        expect(empty).toBeGreaterThan(200);
        expect(nonEmpty).toBeGreaterThan(200);
    });
});

describe('resolve', () => {
    interface Board { nets: Any[]; coverage: Record<string, Record<string, number>>; occupancy: Record<string, Record<string, number>> }

    /** A board shaped like PhaseStrategy's: discs and Net hexes in coverage, units in occupancy. */
    function makeBoard(rnd: ReturnType<typeof createRandom>): Board {
        const nets: Any[] = [];
        const coverage: Board['coverage'] = {};
        const occupancy: Board['occupancy'] = {};
        const mark = (map: Record<string, Record<string, number>>, h: Hex, team: number, n: number) => {
            const k = key(h);
            map[k] ??= {};
            map[k][team] = (map[k][team] ?? 0) + n;
        };
        const teams = generate(rnd.int(1, 3), (i) => i + 1);
        let shipId = rnd.int(1, 5);

        if (rnd.chance(0.04)) {
            // A huge ring: every Net linked to its neighbours, bounding box over the sweep cap.
            const team = rnd.pick(teams);
            const radius = rnd.int(30, 40);
            const centre = rnd.hex(10);
            let last: Hex | null = null;
            for (let i = 0; i < 360; i += 1) {
                const angle = (i * Math.PI) / 180;
                const h = { q: centre.q + Math.round(radius * Math.cos(angle)), r: centre.r + Math.round(radius * Math.sin(angle)) };
                if (last && hexDistance(last, h) < 2) continue;
                nets.push({ shipId: shipId++, systemId: 1, team, pos: h });
                mark(coverage, h, team, 1);
                last = h;
            }
            return { nets, coverage, occupancy };
        }

        const clusters = rnd.int(1, 4);
        for (let c = 0; c < clusters; c++) {
            const team = rnd.pick(teams);
            const centre = rnd.hex(25);
            const size = rnd.pick([1, 2, 3, 3, 3, 4, 4, 5, 6, 8]);
            const spread = rnd.pick([1, 1, 2, 2, 3]);
            // Half the clusters stand in a rough ring, so they enclose an area (small or over the cap).
            const ring = rnd.chance(0.5) ? rnd.float(1.5, 5) : 0;
            const phase = rnd.float(0, 2 * Math.PI);
            for (let n = 0; n < size; n++) {
                const angle = phase + (2 * Math.PI * n) / size;
                const pos = ring
                    ? { q: centre.q + Math.round(ring * Math.cos(angle)), r: centre.r + Math.round(ring * Math.sin(angle)) }
                    : { q: centre.q + rnd.int(-spread, spread), r: centre.r + rnd.int(-spread, spread) };
                // Sometimes two Nets on one ship (same shipId, different systemId), sometimes a repeat.
                const id = rnd.chance(0.2) && nets.length ? nets[nets.length - 1].shipId : shipId++;
                nets.push({ shipId: id, systemId: rnd.int(1, 20), team, pos });
                mark(coverage, pos, team, 1);
                if (rnd.chance(0.3)) mark(occupancy, pos, team, 1);
            }
            // Discs of other sources, of this team or another.
            for (let d = rnd.int(0, 2); d > 0; d--) {
                const discTeam = rnd.chance(0.7) ? team : rnd.pick([1, 2, 3, 4]);
                const at = { q: centre.q + rnd.int(-3, 3), r: centre.r + rnd.int(-3, 3) };
                mark(coverage, at, discTeam, 1);
                mathlib.getNeighbouringHexes(at, rnd.int(0, 2)).forEach((h: Hex) => mark(coverage, h, discTeam, 1));
            }
            // Units around the cluster, enemies and friends, to steer tie-break rule 1.
            for (let u = rnd.int(0, 5); u > 0; u--) {
                mark(occupancy, { q: centre.q + rnd.int(-3, 3), r: centre.r + rnd.int(-3, 3) }, rnd.pick([1, 2, 3, 4]), rnd.int(1, 2));
            }
        }
        // Shuffle, so the stable sort inside resolve has real work.
        for (let i = nets.length - 1; i > 0; i--) {
            const j = rnd.int(0, i);
            [nets[i], nets[j]] = [nets[j], nets[i]];
        }
        return { nets, coverage, occupancy };
    }

    /** Upper bound on what the corridors alone can add: a fill happened if more was added. */
    function corridorBound(nets: Any[]): number {
        let bound = 0;
        for (let i = 0; i < nets.length; i++) {
            for (let j = i + 1; j < nets.length; j++) {
                if (nets[i].team !== nets[j].team) continue;
                const d = hexDistance(nets[i].pos, nets[j].pos);
                if (d <= 3) bound += Math.max(0, d - 1);
            }
        }
        return bound;
    }

    it('matches on seeded boards', () => {
        const rnd = createRandom(4338);
        let adding = 0, filled = 0, capRefused = 0, sweepRefused = 0, noRefusals = 0, threw = 0, early = 0;

        const boards: unknown[][] = generate(2500, () => {
            const board = makeBoard(rnd);
            return [board.nets, board.coverage, board.occupancy];
        });
        // Odd inputs: nothing, one Net, a Net without a position, string teams.
        boards.splice(10, 0, [], [null, {}, {}], [[{ shipId: 1, systemId: 1, team: 1, pos: { q: 0, r: 0 } }], {}, {}]);
        boards.splice(400, 0, [[{ shipId: 1, systemId: 1, team: 1, pos: { q: 0, r: 0 } }, { shipId: 2, systemId: 1, team: 1 }], {}, {}]);
        boards.splice(800, 0, [[{ shipId: 1, systemId: 1, team: '2', pos: { q: 0, r: 0 } }, { shipId: 2, systemId: 1, team: '2', pos: { q: 3, r: 0 } },
            { shipId: 3, systemId: 1, team: '2', pos: { q: 1, r: 2 } }], { '1,0': { 2: 1 } }, { '2,0': { 1: 1 } }]);

        const run = (lib: Any, args: unknown[]) => {
            const copy = clone(args) as unknown[];
            const result = outcome(() => lib.resolve(...copy));
            return { result, refusals: toPlain(lib.resolve.refusals), inputsAfter: toPlain(copy) };
        };

        boards.forEach((args, index) => {
            const expected = run(legacy.EdfNetLinks, args);
            const actual = run(ts, args);
            expect(actual, `resolve: board ${index}, input ${JSON.stringify(args)}`).toEqual(expected);

            if ('threw' in actual.result) { threw++; return; }
            const added = actual.result.ok as unknown[];
            const nets = (args[0] ?? []) as Any[];
            if (nets.length < 2) early++;
            if (added.length) adding++;
            if (added.length > corridorBound(nets)) filled++;
            const refusals = (actual.refusals ?? []) as string[];
            if (refusals.some((r) => r.includes('over the cap'))) capRefused++;
            if (refusals.some((r) => r.includes('closed-area sweep'))) sweepRefused++;
            if (!refusals.length) noRefusals++;
        });

        expect(adding).toBeGreaterThan(1500);
        expect(filled).toBeGreaterThan(150);
        expect(capRefused).toBeGreaterThan(40);
        expect(sweepRefused).toBeGreaterThan(40);
        expect(noRefusals).toBeGreaterThan(1500);
        expect(early).toBeGreaterThan(30);
        expect(threw).toBeGreaterThanOrEqual(1);
        expect(threw).toBeLessThan(10);
    });
});
