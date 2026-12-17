/**
 * client/UI/mapPreview.js (window.mapPreview, the lobby's / Create Game's map preview canvas), against recorded
 * results (data/recorded/mapPreview.*.json: every seed as a digest, the first seed's log written out as far as fits,
 * a draw call per line), recorded while still compared with the legacy client.
 *
 * The TS file is published onto the real jsdom window by loadPortedFiles (it reads its own constants and methods
 * through window.mapPreview). Every jsdom <canvas> hands out a recording 2D context (installCanvasRecorder), so
 * each draw call, property write and measureText is logged; the canvas'
 * on-screen width (getBoundingClientRect) is seeded per step. Direct sub-method calls draw onto a recording
 * context named 'direct', with a hexToCanvas from the test.
 *
 * Seeded maps: sizes (0 / 1 / small / 42 x 30 / 84 x 60 / tall / wide, some as strings), deployment zones for 2-4
 * teams (left / right / top / bottom bands, slots sharing a zone, corners that meet) and random zones (string
 * or junk coordinates, zero size), labels (shared, distinct, numeric-sorted, fixed widths via "@w=") that clash;
 * terrain units of every TERRAIN_TYPES key, unknown types, 'toString', dust units, odd facings; dust zones
 * (100 / 50 / 25 / 0, with and without spans, junk coverage); nebula and EM storm; missing canvas, a canvas
 * without a context, a missing map. Between steps the published constants change through the global (COLORS,
 * TERRAIN_TYPES entries, ROW / WIDTH / PIXEL_RATIO, the palettes, the banks and arcs, a method replaced, the
 * whole mapPreview replaced by a copy). After each step: the result or error, the draw-call log, the canvas
 * element's HTML and the input map as plain data.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { forInKeys, outcome, toPlain } from './support/plain';
import { createRandom } from './support/random';
import { expectRecorded, expectRecordedForAll } from './support/recorded';
import { createRecordingContext, installCanvasRecorder } from './support/recordingContext';
import { ABSENT, tsPageWorld, type PageWorld } from './support/pageWorlds';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

type Rand = ReturnType<typeof createRandom>;

let log: unknown[] = [];

const TYPES = ['asteroidS', 'asteroidM', 'asteroidL', 'asteroid2', 'asteroid3', 'moonS', 'moonM', 'moonL', 'dust', 'meteors'];
const COLOURS = [[50, 205, 50], [255, 80, 80], [51, 173, 255], [255, 150, 40], [40, 230, 230], [170, 90, 230]];

/** A test-side hexToCanvas for the direct calls. */
const hexFn = (q: number, r: number) => ({ x: 100 + (q - 0.5 * (r & 1)) * 13, y: 80 - r * 11.26 });

function makeLabel(R: Rand, team: number, slot: number): Any {
    return R.pick<Any>([`TEAM ${team}`, `TEAM ${team}`, `TEAM ${team}`, `Player ${slot}`, `TEAM ${team * 5}`, '@w=40 X', '@w=200 WIDE', undefined, '']);
}

function makeZones(R: Rand, W: number, H: number): Any {
    const shape = R.pick(['teams', 'teams', 'teams', 'teams', 'random', 'none', 'empty']);
    if (shape === 'none') return undefined;
    if (shape === 'empty') return [];
    const zones: Any[] = [];
    if (shape === 'teams') {
        const teams = R.pick([2, 2, 3, 4, 4]);
        const halfW = Math.floor(W / 2), halfH = Math.floor(H / 2);
        for (let t = 1; t <= teams; t++) {
            const depth = R.pick([4, 5, 8, 10]);
            const rgb = R.pick(COLOURS);
            const slots = R.pick([1, 1, 2, 3]);
            for (let s = 1; s <= slots; s++) {
                let z: Any;
                if (t === 1) z = { x: -halfW + depth / 2, y: 0, w: depth, h: H };
                else if (t === 2) z = { x: halfW - depth / 2, y: 0, w: depth, h: H };
                else if (t === 3) z = { x: 0, y: halfH - depth / 2, w: W, h: depth };
                else z = { x: 0, y: -halfH + depth / 2, w: W, h: depth };
                if (R.chance(0.15)) z = { x: z.x + R.int(-3, 3), y: z.y + R.int(-3, 3), w: Math.max(1, z.w - 2), h: Math.max(1, z.h - 2) };
                if (R.chance(0.15)) z = { x: String(z.x), y: String(z.y), w: String(z.w), h: String(z.h) };
                z.rgb = rgb;
                const label = makeLabel(R, t, s);
                if (label !== undefined) z.label = label;
                zones.push(z);
            }
        }
    } else {
        const n = R.int(1, 6);
        for (let i = 0; i < n; i++) {
            const z: Any = {
                x: R.pick<Any>([R.int(-W, W), R.int(-W, W), 'abc', undefined, '3.7']),
                y: R.pick<Any>([R.int(-H, H), R.int(-H, H), -1, 0, 1]),
                w: R.pick<Any>([R.int(1, W + 2), R.int(1, 8), 0, -2, '6']),
                h: R.pick<Any>([R.int(1, H + 2), R.int(1, 8), 0, '4']),
                rgb: R.chance(0.03) ? undefined : R.pick(COLOURS)
            };
            const label = makeLabel(R, i + 1, 1);
            if (label !== undefined) z.label = label;
            zones.push(z);
        }
    }
    return zones;
}

function makeTerrain(R: Rand, W: number, H: number): Any {
    const shape = R.pick(['units', 'units', 'units', 'units', 'none', 'null', 'noUnits', 'emptyUnits']);
    if (shape === 'none') return undefined;
    if (shape === 'null') return null;
    if (shape === 'noUnits') return {};
    if (shape === 'emptyUnits') return { units: [] };
    const units: Any[] = [];
    const n = R.int(1, 12);
    const hw = Math.max(1, Math.floor(W / 2)), hh = Math.max(1, Math.floor(H / 2));
    for (let i = 0; i < n; i++) {
        const unit: Any = { type: R.chance(0.85) ? R.pick(TYPES) : R.pick<Any>(['unknown', 'rock', 'toString', undefined]), q: R.int(-hw, hw), r: R.int(-hh, hh) };
        const h = R.pick<Any>([0, 1, 2, 3, 4, 5, undefined, undefined, 6, -1, '2']);
        if (h !== undefined) unit.h = h;
        units.push(unit);
    }
    return { units };
}

function makeDust(R: Rand): Any {
    return R.pick<Any>([undefined, undefined, null, { coverage: 100 }, { coverage: '100' }, { coverage: '50' }, { coverage: 25 },
        { coverage: 50, spans: [[0, -3, 3], [1, -2, 2], [-1, -1, 4]] }, { coverage: 0, spans: [[2, 1, 4]] }, { coverage: 'x' },
        { spans: [[2, 1, 4], [3, 0, 0]] }, { coverage: 25, spans: [] }, { coverage: 100, spans: [[0, 0, 1]] }]);
}

function makeMap(R: Rand): Any {
    const [W, H] = R.pick<Any>([[42, 30], [42, 30], [84, 60], [30, 24], [20, 40], [60, 10], [1, 1], [10, 10], [0, 0], [undefined, 30], ['42', '30'], [16, 12]]);
    const nW = Number(W) || 1, nH = Number(H) || 1;
    const map: Any = { width: W, height: H, zones: makeZones(R, nW, nH), terrain: makeTerrain(R, nW, nH), dust: makeDust(R) };
    if (R.chance(0.25)) map.nebula = true;
    if (R.chance(0.25)) map.emStorm = R.pick([true, 1]);
    return map;
}

function makeBox(R: Rand): Any {
    return R.pick<Any>([{ x: 272, y: 190, w: 540, h: 378 }, { x: 100, y: 50, w: 200, h: 90 }, { x: 0, y: 0, w: 0, h: 0 }, { x: 50, y: 60, w: 80, h: 300 }]);
}

function runSteps(world: PageWorld, seed: number) {
    const R = createRandom(seed * 13 + 1);
    const g = world.g;
    const direct = createRecordingContext(log, 'direct');
    let canvas: Any = null;
    const newCanvas = () => {
        document.body.innerHTML = '';
        canvas = document.createElement('canvas');
        canvas.width = R.pick([300, 1090, 1090]);
        canvas.height = R.pick([150, 760, 594]);
        document.body.appendChild(canvas);
    };
    newCanvas();
    const step = (label: unknown[], fn: () => unknown, input?: unknown) => {
        const start = log.length;
        const result = outcome(fn);
        const draws = toPlain(log.splice(start));
        log.push(['step', label, result, draws, document.body.innerHTML, toPlain(input)]);
    };

    const n = R.int(25, 40);
    for (let i = 0; i < n; i++) {
        const kind = R.pick(['paint', 'paint', 'paint', 'paint', 'paint', 'paint', 'direct', 'direct', 'direct', 'direct', 'change', 'change', 'canvas']);
        if (kind === 'paint') {
            const target = R.pick(['canvas', 'canvas', 'canvas', 'canvas', 'canvas', 'canvas', 'canvas', 'canvas', 'null', 'noCtx', 'noMap']);
            const shown = R.pick([0, 0, 545, 302, 200, 1000, 400, 360, -5, 272]);
            canvas.getBoundingClientRect = () => ({ width: shown, height: 0, left: 0, top: 0, right: shown, bottom: 0 });
            const map = makeMap(R);
            if (target === 'canvas') step(['paint', shown, canvas.width, canvas.height], () => g.mapPreview.paint(canvas, map), map);
            else if (target === 'null') step(['paint null'], () => g.mapPreview.paint(R.pick([null, undefined, 0]), map), map);
            else if (target === 'noCtx') step(['paint noCtx'], () => g.mapPreview.paint({ getContext: (k: Any) => { log.push(['fake.getContext', k]); return null; } }, map), map);
            else step(['paint noMap'], () => g.mapPreview.paint(canvas, undefined));
        } else if (kind === 'canvas') {
            newCanvas();
            step(['new canvas'], () => 'ok');
        } else if (kind === 'direct') {
            const which = R.pick(['teamColor', 'teamColor', 'terrainKinds', 'terrainKinds', 'dustCoverage', 'rotatedHex', 'rotatedHex', 'paintHexGrid', 'paintDust', 'paintDust', 'paintNebula', 'paintEMStorm', 'paintTerrain', 'paintTerrain', 'paintTerrain']);
            const scale = R.pick([5, 6.5, 12, 12.5, 13, 14.9, 15, 15.1, 27, 30, 0.5]);
            if (which === 'teamColor') {
                const team = R.pick<Any>([1, 2, 3, 4, '1', 0, -1, 8, 9, 16, undefined]);
                const count = R.pick<Any>([1, 2, 3, 4, 8, '2', '3', undefined]);
                step([which, team, count], () => g.mapPreview.teamColor(team, count));
            } else if (which === 'terrainKinds') {
                const t = makeTerrain(R, 20, 20);
                step([which], () => g.mapPreview.terrainKinds(t), t);
            } else if (which === 'dustCoverage') {
                const d = R.pick<Any>([makeDust(R), { coverage: '50%' }, { coverage: 12.7 }, 0, '']);
                step([which], () => g.mapPreview.dustCoverage(d), d);
            } else if (which === 'rotatedHex') {
                // Fractional centres (never sent by the game) land exactly on cube-rounding ties: both sides of `ds <= dr`.
                const center = R.chance(0.35) ? R.pick<Any>([{ q: 0.25, r: 0.5 }, { q: -0.25, r: 0.5 }, { q: 0.75, r: -0.5 }, { q: 1.25, r: 1.5 }]) : R.hex(12);
                const offset = R.pick<Any>([{ q: 1, r: 0 }, { q: 0, r: 1 }, { q: -1, r: 0 }, { q: 1, r: 1 }, { q: -2, r: 3 }, { q: 0, r: 0 }]);
                const facing = R.pick<Any>([0, 1, 2, 3, 4, 5, 6, -1, 2.5, '3', undefined]);
                step([which, center, offset, facing], () => g.mapPreview.rotatedHex(center, offset, facing));
            } else if (which === 'paintHexGrid') {
                const cols = R.int(0, 3), rows = R.int(0, 2);
                step([which, scale, cols, rows], () => g.mapPreview.paintHexGrid(direct, scale, cols, rows, hexFn));
            } else if (which === 'paintDust') {
                const d = makeDust(R), t = makeTerrain(R, 10, 10), box = makeBox(R);
                step([which, scale, toPlain(box)], () => g.mapPreview.paintDust(direct, scale, d, t, box, hexFn), [d, t]);
            } else if (which === 'paintNebula') {
                const box = makeBox(R);
                step([which, toPlain(box)], () => g.mapPreview.paintNebula(direct, box));
            } else if (which === 'paintEMStorm') {
                const box = makeBox(R);
                step([which, toPlain(box)], () => g.mapPreview.paintEMStorm(direct, box));
            } else {
                const t = makeTerrain(R, 10, 10);
                step([which, scale], () => g.mapPreview.paintTerrain(direct, scale, t, hexFn), t);
            }
        } else {
            const mp = g.mapPreview;
            const what = R.pick(['color', 'color', 'colors', 'type', 'type', 'typeField', 'dropType', 'types', 'row', 'width', 'ratio', 'alphas',
                'relative', 'multi', 'banks', 'arcs', 'method', 'replace']);
            if (what === 'color') mp.COLORS[R.pick(['hex', 'well', 'rim', 'terrain', 'dust', 'nebula', 'emStorm'])] = R.pick(['#ff0000', '1, 2, 3', '']);
            else if (what === 'colors') mp.COLORS = { well: '#111', hex: '#222', rim: '#333', terrain: '4, 5, 6', dust: '7, 8, 9', nebula: '1, 1, 1', emStorm: '2, 2, 2' };
            else if (what === 'type') mp.TERRAIN_TYPES.rock = R.pick<Any>([{ huge: 2, moon: true }, { offsets: [{ q: 1, r: 1 }, { q: -1, r: 1 }], field: true }, { huge: 0 }, { offsets: [{ q: 2, r: 0 }] }]);
            else if (what === 'typeField') { const k = R.pick(TYPES); if (mp.TERRAIN_TYPES[k]) mp.TERRAIN_TYPES[k].field = !mp.TERRAIN_TYPES[k].field; }
            else if (what === 'dropType') delete mp.TERRAIN_TYPES[R.pick(TYPES)];
            else if (what === 'types') mp.TERRAIN_TYPES = { asteroidS: { huge: 0 }, moonL: { huge: 4, moon: true }, meteors: { huge: 0 }, unknown: { offsets: [{ q: 0, r: -1 }], field: true } };
            else if (what === 'row') mp.ROW = R.pick([0.8, 1, Math.sqrt(3) / 2]);
            else if (what === 'width') mp.WIDTH = R.pick([300, 545, 1000]);
            else if (what === 'ratio') mp.PIXEL_RATIO = R.pick([1, 2, 3]);
            else if (what === 'alphas') { mp.DUST_ALPHA = 0.5; mp.NEBULA_ALPHA = 0.4; mp.EM_STORM_ALPHA = 0.3; mp.TERRAIN_ALPHA = 0.9; mp.FIELD_TERRAIN_ALPHA = 0.2; }
            else if (what === 'relative') mp.RELATIVE.own = [1, 2, 3];
            else if (what === 'multi') mp.TEAM_COLORS_MULTI.pop();
            else if (what === 'banks') mp.NEBULA_BANKS.push({ x: 0, y: 0, r: 0.1, rgb: '9, 9, 9', a: 0.5 });
            else if (what === 'arcs') mp.EM_STORM_ARCS.shift();
            else if (what === 'method') mp.paintNebula = function paintNebula(_ctx: Any, box: Any) { log.push(['replaced.paintNebula', toPlain(box)]); };
            else world.set('mapPreview', Object.assign({}, mp, { COLORS: Object.assign({}, mp.COLORS, { hex: '#abcdef' }), WIDTH: 400 }));
            step(['change', what], () => 'ok');
        }
    }
}

interface Run { log: unknown[]; shape: unknown; final: unknown }

function run(seed: number): Run {
    log = [];
    installCanvasRecorder(log);
    let world: PageWorld | undefined;
    try {
        world = tsPageWorld();
        world.set('mapPreview', ABSENT);
        loadPortedFiles(['client/UI/mapPreview.js'], window);
        const shape = { keys: forInKeys(world.g.mapPreview), plain: toPlain(world.g.mapPreview) };
        runSteps(world, seed);
        return { log, shape, final: { keys: forInKeys(world.g.mapPreview), plain: toPlain(world.g.mapPreview) } };
    } finally {
        world?.restore();
        vi.restoreAllMocks();
        document.body.innerHTML = '';
    }
}

const SEEDS = Array.from({ length: 40 }, (_, i) => 401 + i * 37);
const FIRST_SHOWN = 1900;

/** A log with each step's draw calls one entry each (after the step's own entry): a paint is far too big for one line. */
function flatSteps(log: unknown[]): unknown[] {
    return log.flatMap((e: Any) => (Array.isArray(e) && e[0] === 'step' ? [['step', e[1], e[2], e[4], e[5], `${(e[3] as unknown[]).length} draws:`], ...(e[3] as unknown[])] : [e]));
}

afterEach(() => { vi.restoreAllMocks(); });

describe('client/UI/mapPreview.js (window.mapPreview)', () => {
    it('publishes the same members and constants', async () => {
        const ts = run(SEEDS[0]!);
        await expectRecorded(ts.shape, 'mapPreview.shape');
        expect((ts.shape as Any).keys.length).toBe(25);
    });

    it('every seed: results, draw calls, canvas and inputs', async () => {
        const runs: Run[] = [];
        await expectRecordedForAll('mapPreview.seeds', SEEDS, (seed) => { const r = run(seed); runs.push(r); return { log: r.log, final: r.final }; }, 0);
        await expectRecordedForAll('mapPreview.firstSeed', [...flatSteps(runs[0]!.log), ['final', runs[0]!.final]], (e) => e, FIRST_SHOWN);
    });

    it('guards: the scenarios draw everything and reach both sides of the key conditions', () => {
        const all: Any[] = [];
        for (const seed of SEEDS) all.push(...run(seed).log);
        const steps = all.filter((e) => e[0] === 'step');
        const paints = steps.filter((e) => e[1][0] === 'paint' && 'ok' in e[2]);
        const draws = (e: Any, method: string) => e[3].filter((d: Any) => d[1] === method);
        const c: Record<string, number> = {};
        c.steps = steps.length;
        c.throws = steps.filter((e) => 'threw' in e[2]).length;
        c.paints = paints.length;
        c.drawCalls = steps.reduce((s, e) => s + e[3].length, 0);
        const sizeOf = (e: Any) => { const m = /width="(\d+)" height="(\d+)"/.exec(e[4]); return m ? [Number(m[1]), Number(m[2])] : null; };
        const sized = paints.filter((e) => e[1].length === 4 && sizeOf(e));
        c.resized = sized.filter((e) => sizeOf(e)![0] !== e[1][2] || sizeOf(e)![1] !== e[1][3]).length;
        c.sameSize = sized.length - c.resized;
        c.labelsDrawn = paints.reduce((s, e) => s + draws(e, 'fillText').length, 0);
        // Labels pushed down / up a line: two labels drawn at the same x and alignment.
        c.stacked = paints.filter((e) => {
            const xs = draws(e, 'fillText').map((d: Any) => d[2][1]);
            return new Set(xs).size < xs.length;
        }).length;
        // A label skipped because one with the same text was already there.
        c.sameTextSkipped = paints.filter((e) => {
            const map = e[5];
            const labelled = (map.zones || []).filter((z: Any) => z.label && (parseInt(z.w, 10) || 0) > 0 && (parseInt(z.h, 10) || 0) > 0).length;
            return draws(e, 'fillText').length < labelled;
        }).length;
        // Zone edges: some zones with all four sides dashed, some with a side left to the rim.
        let fullZones = 0, partialZones = 0;
        for (const e of paints) {
            let inZone = false, strokes = 0;
            for (const d of e[3]) {
                if (d[1] === 'setLineDash' && d[2][0].length === 2 && d[2][0][0] === 6 && e[3].indexOf(d) > 0 && e[3][e[3].indexOf(d) - 1][1] === 'lineWidth=') { inZone = true; strokes = 0; }
                else if (inZone && d[1] === 'stroke') strokes++;
                else if (inZone && d[1] === 'restore') { if (strokes === 4) fullZones++; else partialZones++; inZone = false; }
            }
        }
        c.fullZones = fullZones;
        c.partialZones = partialZones;
        c.gridThin = steps.filter((e) => e[3].some((d: Any) => d[1] === 'lineWidth=' && d[2] < 1 && d[2] !== 0.5)).length;
        c.gridFull = steps.filter((e) => e[3].some((d: Any) => d[1] === 'lineWidth=' && d[2] === 1)).length;
        c.dustFull = steps.filter((e) => e[3].some((d: Any) => d[1] === 'fillStyle=' && /^rgba\(196, 160, 112, 0.3\)$/.test(d[2])) && !e[3].some((d: Any) => d[1] === 'fill')).length;
        c.dustEllipse = steps.filter((e) => draws(e, 'ellipse').length).length;
        c.dustHexes = steps.filter((e) => e[3].some((d: Any) => d[1] === 'fill' && d[2][0] === 'nonzero')).length;
        c.nebula = steps.filter((e) => draws(e, 'createRadialGradient').length).length;
        c.emStorm = steps.filter((e) => e[3].some((d: Any) => d[1] === 'lineCap=')).length;
        c.halo = steps.filter((e) => e[3].some((d: Any) => d[1] === 'fillStyle=' && /, 0\.3\)$/.test(d[2]) && !/196, 160/.test(d[2]))).length;
        c.fieldMarkers = steps.filter((e) => e[3].some((d: Any) => d[1] === 'fillStyle=' && /, 0\.55\)$/.test(d[2]))).length;
        c.labelSizes = new Set(paints.flatMap((e) => e[3].filter((d: Any) => d[1] === 'font=').map((d: Any) => d[2]))).size;
        for (const type of TYPES) {
            c[`type:${type}`] = paints.filter((e) => e[5].terrain && Array.isArray(e[5].terrain.units) && e[5].terrain.units.some((u: Any) => u.type === type) && draws(e, 'arc').length).length;
        }
        c.teamMulti = steps.filter((e) => e[1][0] === 'teamColor' && 'ok' in e[2] && Array.isArray(e[2].ok) && e[1][2] > 2).length;
        c.teamTwo = steps.filter((e) => e[1][0] === 'teamColor' && 'ok' in e[2] && e[1][2] <= 2).length;
        c.rotated = steps.filter((e) => e[1][0] === 'rotatedHex' && 'ok' in e[2]).length;
        // eslint-disable-next-line no-console
        if (process.env.MP_GUARDS) console.log(JSON.stringify(c));
        expect.soft(c.steps).toBeGreaterThan(1000);
        expect.soft(c.drawCalls).toBeGreaterThan(100000);
        expect.soft(c.throws / c.steps, 'throw rate').toBeLessThan(0.08);
        expect.soft(c.labelSizes, 'label sizes').toBeGreaterThanOrEqual(4);
        for (const [k, v] of Object.entries(c)) {
            if (['steps', 'drawCalls', 'labelSizes'].includes(k)) continue;
            expect.soft(v, k).toBeGreaterThanOrEqual(k === 'throws' ? 2 : 8);
        }
    });
});
