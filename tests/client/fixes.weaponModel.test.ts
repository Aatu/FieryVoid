/**
 * ts-client-fixes "weaponModel": EdfNetLinks.resolve kept the previous call's refusals on its early return (no Nets,
 * fewer than two), and customNexus.js's dead copy of LaserArray (customDevelopment.js's identical one, loaded after it
 * on both pages, is the published class). As the other fixes.* tests: the TS answers as the UNPATCHED legacy where it
 * worked, as intended where it was wrong, and as the patched legacy (support/legacyFixes.ts) everywhere.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { mathlib } from '../../source/public/client-ts/mathlib';
import { createEdfNetLinks } from '../../source/public/client-ts/model/EdfNetLinks';
import { CLASS_FILE_ORDER, legacyClassWorld, protoShape, tsClassWorld, type ClassWorld } from './support/classFiles';
import { createLegacyWorld } from './support/legacyWorld';
import { outcome, toPlain } from './support/plain';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const w = window as Any;
const savedMathlib = w.mathlib;
const open: ClassWorld[] = [];
afterEach(() => {
    while (open.length) open.pop()!.restore();
    if (savedMathlib === undefined) delete w.mathlib; else w.mathlib = savedMathlib;
});

describe('EdfNetLinks.resolve.refusals', () => {
    const FILES = ['client/lib/HexagonMath.js', 'client/lib/coordinateConverter.js', 'client/mathlib.js', 'client/model/EdfNetLinks.js'];
    const net = (shipId: number, q: number, r: number) => ({ shipId, systemId: 1, team: 1, pos: { q, r } });
    const CALLS: Array<[string, unknown[]]> = [
        ['no nets', [null, {}, {}]],
        ['empty list', [[], {}, {}]],
        ['one net', [[net(1, 0, 0)], {}, {}]],
        ['two linked nets', [[net(1, 0, 0), net(2, 3, 0)], { '0,0': { 1: 1 }, '3,0': { 1: 1 } }, {}]]
    ];

    it('an early return leaves no refusals (raw legacy kept the stale ones); the rest as raw legacy', () => {
        const raw = createLegacyWorld(FILES, { Config: { HEX_SIZE: 50 } }, true).EdfNetLinks;
        const patched = createLegacyWorld(FILES, { Config: { HEX_SIZE: 50 } }).EdfNetLinks;
        w.mathlib = mathlib;
        const ts = createEdfNetLinks() as Any;
        const run = (lib: Any, args: unknown[]) => {
            lib.resolve.refusals = ['stale: from an earlier call'];
            const result = outcome(() => lib.resolve(...JSON.parse(JSON.stringify(args))));
            return { result, refusals: toPlain(lib.resolve.refusals) };
        };
        for (const [label, args] of CALLS) {
            const got = run(ts, args);
            expect(run(patched, args), label).toEqual(got);
            const legacy = run(raw, args);
            if (label === 'two linked nets') {
                expect(legacy, label).toEqual(got);
                expect(got.refusals, label).toEqual([]);
            } else {
                expect(got, label).toEqual({ result: outcome(() => []), refusals: [] });
                expect(legacy.result, label).toEqual(got.result);
                expect(legacy.refusals, label).toEqual(['stale: from an earlier call']); // raw legacy kept them
            }
        }
    });
});

describe('LaserArray (customNexus.js and customDevelopment.js)', () => {
    const NEXUS = 'client/model/weapon/customNexus.js';
    const DEV = 'client/model/weapon/customDevelopment.js';
    const before = CLASS_FILE_ORDER.slice(0, CLASS_FILE_ORDER.indexOf(NEXUS));

    it('the published class on the page (both files) is the same as raw legacy\'s', () => {
        const tsW = tsClassWorld(1, [NEXUS, DEV], before);
        open.push(tsW);
        const raw = legacyClassWorld(1, [NEXUS, DEV], before, true).W as Any;
        const patched = legacyClassWorld(1, [NEXUS, DEV], before).W as Any;
        const got = protoShape(tsW.W.LaserArray);
        expect(got).toEqual(protoShape(raw.LaserArray));
        expect(protoShape(patched.LaserArray)).toEqual(got);
        expect(got).toMatchObject({ name: 'LaserArray', parent: 'Weapon', names: ['constructor'] });
        const json = { id: 7, name: 'laserArray', data: {}, fireOrders: [], firingModes: { 1: 'Standard' }, firingMode: 1 };
        const make = (W: Any) => outcome(() => Object.keys(new W.LaserArray(json, { id: 1, systems: [] })));
        expect(make(tsW.W)).toEqual(make(raw));
    });

    it('customNexus.js alone no longer defines it (raw legacy\'s copy was the dead one)', () => {
        const tsW = tsClassWorld(1, [NEXUS], before);
        open.push(tsW);
        expect(tsW.W.LaserArray).toBeUndefined();
        expect(legacyClassWorld(1, [NEXUS], before).W.LaserArray).toBeUndefined();
        expect(typeof legacyClassWorld(1, [NEXUS], before, true).W.LaserArray).toBe('function');
        expect(typeof tsW.W.NexusHeavyMaser).toBe('function'); // the rest of the file is still published
    });
});

describe('ElintScanner.getJealousQuota (a ship with several Jealous arrays)', () => {
    const FILE = 'client/model/system/baseSystems.js';
    const EXTRA = ['client/model/system/defensive.js'];
    type Spec = { kind: string; dead?: boolean; deployed?: number };
    // a ship's ELINT arrays in order: I an intact Jealous one, D a destroyed Jealous one, E a regular ELINT one
    const KINDS = ['', 'I', 'D', 'II', 'ID', 'DI', 'DD', 'E', 'EI', 'ED'];

    /** The server's rule, ElintScanner::getJealousElintQuota (baseSystems.php): ceil(N/4), N = the fleet's live,
     *  deployed ships with at least one Jealous array that is not destroyed (isDestroyed() on the current turn). */
    function serverQuota(fleet: Spec[], turn: number): number {
        const n = fleet.filter((s) => !s.dead && (s.deployed ?? 1) <= turn && s.kind.includes('I')).length;
        return Math.ceil(n / 4);
    }
    /** Raw legacy's: only the ship's FIRST Jealous array was looked at. */
    function rawLegacyQuota(fleet: Spec[], turn: number): number {
        const n = fleet.filter((s) => !s.dead && (s.deployed ?? 1) <= turn && s.kind.replace(/E/g, '')[0] === 'I').length;
        return Math.ceil(n / 4);
    }

    function quota(W: Any, fleet: Spec[], turn: number): number {
        W.gamedata = { turn, gamephase: 1, ships: [] };
        W.shipManager = {
            isDestroyed: (ship: Any) => !!ship.dead,
            getTurnDeployed: (ship: Any) => ship.deployed ?? 1,
            systems: { isDestroyed: (_ship: Any, sys: Any) => !!sys.destroyed }
        };
        const ships = fleet.map((spec, k) => {
            const ship: Any = { id: k + 1, userid: 1, slot: 1, flight: false, dead: spec.dead, deployed: spec.deployed, systems: [] };
            for (const c of spec.kind) {
                ship.systems.push(new W.ElintScanner({ id: ship.systems.length, name: 'elintScanner', output: 6,
                    specialAbilities: c === 'E' ? ['ELINT'] : ['ELINT', 'JealousELINT'], destroyed: c === 'D' }, ship));
            }
            return ship;
        });
        W.gamedata.ships = ships;
        return W.ElintScanner.getJealousQuota(ships[0] ?? { userid: 1, slot: 1 });
    }

    const FLEETS: Array<[string, Spec[]]> = [
        ...KINDS.map((kind): [string, Spec[]] => [`one ship '${kind}'`, [{ kind }]]),
        ['every kind', KINDS.map((kind) => ({ kind }))],
        ['every kind twice', [...KINDS, ...KINDS].map((kind) => ({ kind }))],
        ['DI ships, one dead, one not deployed', [{ kind: 'DI' }, { kind: 'DI', dead: true }, { kind: 'DI', deployed: 3 }, { kind: 'DI' }, { kind: 'DI' }, { kind: 'DI' }, { kind: 'II' }]]
    ];

    it('counts a ship with any intact Jealous array, as the server does; raw legacy looked at the first one only', () => {
        const tsW = tsClassWorld(1, [FILE], EXTRA);
        open.push(tsW);
        const raw = legacyClassWorld(1, [FILE], EXTRA, true).W as Any;
        const patched = legacyClassWorld(1, [FILE], EXTRA).W as Any;
        const differ: string[] = [];
        for (const [label, fleet] of FLEETS) {
            const want = serverQuota(fleet, 2);
            expect(quota(tsW.W, fleet, 2), label).toBe(want);
            expect(quota(patched, fleet, 2), label).toBe(want);
            expect(quota(raw, fleet, 2), label).toBe(rawLegacyQuota(fleet, 2));
            if (want !== rawLegacyQuota(fleet, 2)) differ.push(label);
        }
        expect(FLEETS.map(([, f]) => serverQuota(f, 2))).toEqual([0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 2, 3, 2]);
        expect(differ).toEqual(["one ship 'DI'", 'every kind', 'every kind twice', 'DI ships, one dead, one not deployed']);
    });
});
