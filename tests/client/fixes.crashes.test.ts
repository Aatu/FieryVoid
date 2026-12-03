/**
 * ts-client-fixes, the live crashes (TYPESCRIPT_CLIENT_REFACTOR.md, "Fix first"): code that always threw, or showed a
 * debug alert, in the TS client. As fixes.hangs.test.ts: the TS answers as the UNPATCHED legacy wherever it worked, does
 * the intended thing where it threw, and the patched legacy (support/legacyFixes.ts) answers as the TS everywhere.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { CLASS_FILE_ORDER, legacyClassWorld, tsClassWorld, type ClassWorld } from './support/classFiles';
import { createLegacyWorld } from './support/legacyWorld';
import { outcome, toPlain } from './support/plain';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const open: ClassWorld[] = [];
afterEach(() => { while (open.length) open.pop()!.restore(); });

/** Raw legacy, patched legacy and TS, with `file` and every class file the page loads before it. */
function worlds(file: string, seed = 2) {
    const before = CLASS_FILE_ORDER.slice(0, CLASS_FILE_ORDER.indexOf(file));
    const raw = legacyClassWorld(seed, [file], before, true);
    const patched = legacyClassWorld(seed, [file], before);
    const ts = tsClassWorld(seed, [file], before);
    open.push(ts);
    return { raw, patched, ts };
}

/** Collaborators that log by id, so the three worlds' calls compare. */
function install(W: Any, log: unknown[], opts: { callable?: (w: Any) => boolean; hit?: number } = {}) {
    const id = (x: Any) => (x && typeof x === 'object' ? x.id : x);
    delete W.weapon; delete W.ship; // no stray page globals: the bare reads must throw as on the page
    W.alert = (m: unknown) => log.push(['alert', m]);
    W.gamedata = { turn: 4, gamephase: 3 };
    W.webglScene = { customEvent: (name: string, p: Any) => log.push(['customEvent', name, id(p?.ship ?? p?.shooter), id(p?.system ?? p?.target)]) };
    W.weaponManager = {
        canWeaponCall: (w: Any) => { log.push(['canWeaponCall', id(w)]); return (opts.callable ?? (() => true))(w); },
        calculateHitChange: (s: Any, t: Any, w: Any, called: unknown) => { log.push(['calculateHitChange', id(s), id(t), id(w), called]); return { hitChance: opts.hit ?? 60 }; },
        unSelectWeapon: (s: Any, w: Any) => log.push(['unSelectWeapon', id(s), id(w)])
    };
    W.shipManager = {
        systems: {
            getSystem: (ship: Any, sid: number) => { log.push(['getSystem', id(ship), sid]); return (ship.systems as Any[]).find((x) => x.id == sid) ?? null; },
            getRemainingHealth: (sys: Any) => { log.push(['getRemainingHealth', id(sys)]); return 7; }
        }
    };
}

// ------------------------------------------------------------------------------------------ HyperplasmaMatrix

describe('HyperplasmaMatrix.doMultipleFireOrders', () => {
    it('no debug alert; otherwise the same orders and calls as raw legacy', () => {
        const { raw, patched, ts } = worlds('client/model/weapon/plasma.js');
        const run = (W: Any) => {
            const log: unknown[] = [];
            install(W, log);
            const flight: Any = { id: 7, flight: true, systems: [] };
            const crafts = [1, 2].map((c) => ({ id: c, systems: [] as Any[] }));
            flight.systems = crafts;
            const mine = crafts.map((c, i) => new W.HyperplasmaMatrix({ id: 30 + i, name: 'hyperplasmaMatrix', data: {}, fireOrders: [], firingMode: 1 }, flight));
            crafts.forEach((c, i) => c.systems.push(mine[i]));
            const r = outcome(() => mine[0].doMultipleFireOrders(flight, { id: 9 }, null));
            return toPlain({ r, log, stowed: mine.map((m: Any) => m.stowed ?? null), orders: mine[0].fireOrders });
        };
        const want = run(raw.W) as Any;
        expect(want.log[0]).toEqual(['alert', 'HPM fired']);
        const got = run(ts.W) as Any;
        expect(got).toEqual({ ...want, log: want.log.slice(1) });
        expect(run(patched.W)).toEqual(got);
        expect(got.stowed).toEqual([null, true]);
    });
});

// ------------------------------------------------------------------------------------------ called shots

const CALLED: Array<[string, string, boolean]> = [
    // file, class, does it ask weaponManager.canWeaponCall first
    ['client/model/weapon/plasma.js', 'FuserArray', true],
    ...['TwinArray', 'QuadArray', 'HeavyArray', 'QuadParticleBeam', 'ParticleRepeater', 'AdvParticleBlastGun'].map((c) => ['client/model/weapon/particle.js', c, true] as [string, string, boolean]),
    ['client/model/weapon/pulse.js', 'PointPulsar', false],
    ['client/model/weapon/molecular.js', 'MultiphasedCutter', false],
    ['client/model/weapon/special.js', 'PsionicConcentrator', false]
];

describe('called shots in doMultipleFireOrders', () => {
    for (const [file, cls, asks] of CALLED) {
        it(`${cls}: the same orders as raw legacy without a called system; a called subsystem resolves to its parent on the target`, () => {
            const { raw, patched, ts } = worlds(file);
            const run = (W: Any, called: 'none' | 'sub' | 'refused') => {
                const log: unknown[] = [];
                install(W, log, { callable: () => called !== 'refused' });
                const shooter: Any = { id: 1, name: 'Shooter', systems: [] };
                // the shooter has systems with the same ids, at other places: a lookup on the wrong ship shows
                shooter.systems.push({ id: 50, name: 'shooterSide', parentId: 0 }, { id: 51, name: 'shooterSide', parentId: 0 });
                const target: Any = { id: 2, name: 'Target', systems: [{ id: 50, name: 'parent', parentId: 0 }, { id: 51, name: 'sub', parentId: 50 }] };
                const w = new W[cls]({ id: 12, name: cls, data: { 'Weapon type': 'Standard' }, fireOrders: [], firingMode: 1, guns: 2, damageType: 'Standard', firingModes: { 1: 'Standard' } }, shooter);
                shooter.systems.push(w);
                const r = outcome(() => w.doMultipleFireOrders(shooter, target, called === 'none' ? null : target.systems[1]));
                return toPlain({ r, log });
            };
            const plain = run(ts.W, 'none');
            expect(plain).toEqual(run(raw.W, 'none'));
            expect(run(patched.W, 'none')).toEqual(plain);

            // raw legacy: a ReferenceError on the undeclared `weapon` (or `ship`)
            expect(String((run(raw.W, 'sub') as Any).r.threw)).toMatch(asks ? /ReferenceError: weapon is not defined/ : /ReferenceError: ship is not defined/);
            const sub = run(ts.W, 'sub') as Any;
            expect(run(patched.W, 'sub')).toEqual(sub);
            expect(sub.r.threw).toBeUndefined();
            expect(sub.log).toContainEqual(['getSystem', 2, 50]);
            if (asks) expect(sub.log).toContainEqual(['canWeaponCall', 12]);
            const orders = ([] as Any[]).concat(sub.r.ok ?? []);
            expect(orders.length).toBeGreaterThan(0);
            for (const o of orders) expect(o.calledid).toBe(50);
            if (asks) {
                const refused = run(ts.W, 'refused') as Any;
                expect(run(patched.W, 'refused')).toEqual(refused);
                expect(refused.log).not.toContainEqual(['getSystem', 2, 50]);
                expect(([] as Any[]).concat(refused.r.ok ?? [])).toEqual([]);
            }
        });
    }
});

// ------------------------------------------------------------------------------------------ StructureSelfRepair

describe('StructureSelfRepair.getCurrentMaxRepairPoints', () => {
    it('remaining health x 10, from shipManager.systems (raw legacy threw: systems have no getRemainingHealth)', () => {
        const { raw, patched, ts } = worlds('client/model/system/baseSystems.js');
        const run = (W: Any) => {
            const log: unknown[] = [];
            install(W, log);
            const sys = new W.StructureSelfRepair({ id: 4, name: 'structureSelfRepair', data: {}, maxhealth: 9 }, { id: 1, systems: [] });
            return toPlain({ r: outcome(() => sys.getCurrentMaxRepairPoints()), log });
        };
        expect(String((run(raw.W) as Any).r.threw)).toMatch(/TypeError.*getRemainingHealth is not a function/);
        const got = run(ts.W);
        expect(got).toEqual({ r: { ok: 70 }, log: [['getRemainingHealth', 4]] });
        expect(run(patched.W)).toEqual(got);
    });
});

// ------------------------------------------------------------------------------------------ EWGraviticTractingRod

describe('EWGraviticTractingRod.validateTargetMoveHex', () => {
    it('checks line of sight with mathlib.isLoSBlocked (raw legacy threw within range: mathlib.checkLineOfSight does not exist)', () => {
        const { raw, patched, ts } = worlds('client/model/weapon/customEscalation.js');
        const run = (W: Any, dist: number, blockedLine: boolean, blockedHexes: Array<{ q: number; r: number }>) => {
            const log: unknown[] = [];
            install(W, log);
            const from = { q: 0, r: 0, distanceTo: () => dist };
            W.gamedata = { turn: 4, blockedHexes, getShip: (sid: number) => { log.push(['getShip', sid]); return { id: sid }; } };
            W.shipManager.getShipPosition = (ship: Any) => { log.push(['getShipPosition', ship.id]); return from; };
            W.mathlib = { isLoSBlocked: (a: Any, b: Any, hexes: unknown[]) => { log.push(['isLoSBlocked', a.q, b.q, hexes.length]); return blockedLine; } };
            const rod = new W.EWGraviticTractingRod({ id: 6, name: 'ewGraviticTractingRod', data: {}, fireOrders: [{ targetid: 3 }] }, { id: 1, systems: [] });
            return toPlain({ r: outcome(() => rod.validateTargetMoveHex({ q: 2, r: 1 }, 3)), log });
        };
        // out of range: no check, the same as raw legacy
        expect(run(ts.W, 5, false, [])).toEqual(run(raw.W, 5, false, []));
        expect(String((run(raw.W, 2, false, []) as Any).r.threw)).toMatch(/TypeError: mathlib.checkLineOfSight is not a function/);
        const cases: Array<[boolean, Array<{ q: number; r: number }>, boolean]> = [[false, [], true], [true, [{ q: 1, r: 1 }], false], [false, [{ q: 2, r: 1 }], false], [false, [{ q: 5, r: 5 }], true]];
        for (const [line, hexes, valid] of cases) {
            const got = run(ts.W, 2, line, hexes) as Any;
            expect(got.r.ok, JSON.stringify([line, hexes])).toBe(valid);
            expect(got.log).toContainEqual(['isLoSBlocked', 0, 2, hexes.length]);
            expect(run(patched.W, 2, line, hexes)).toEqual(got);
        }
    });
});

// ------------------------------------------------------------------------------------------ gamedata.getSelectedShip

describe('gamedata.getSelectedShip / onCancelClicked', () => {
    const saved = (window as Any).gamedata;
    afterEach(() => { (window as Any).gamedata = saved; delete (window as Any).webglScene; delete (window as Any).shipManager; });

    const tsGamedata = () => { loadPortedFiles(['client/gamedata.js'], window); return (window as Any).gamedata; };
    const scenes: Array<[string, Any, unknown]> = [
        ['no scene', undefined, false],
        ['no director', { phaseDirector: null }, false],
        ['no strategy', { phaseDirector: { phaseStrategy: null } }, false],
        ['nothing selected', { phaseDirector: { phaseStrategy: { selectedShip: null } } }, false],
        ['a ship selected', { phaseDirector: { phaseStrategy: { selectedShip: { id: 5 } } } }, { id: 5 }]
    ];

    it('raw legacy always threw; the selection now comes from the current phase strategy', () => {
        const raw = createLegacyWorld(['client/gamedata.js'], {}, true);
        expect(String((outcome(() => raw.gamedata.getSelectedShip()) as Any).threw)).toMatch(/This won't work anymore/);
        for (const [label, scene, want] of scenes) {
            const patched = createLegacyWorld(['client/gamedata.js'], scene ? { webglScene: scene } : {});
            const G = tsGamedata();
            if (scene) (window as Any).webglScene = scene; else delete (window as Any).webglScene;
            expect(toPlain(G.getSelectedShip()), label).toEqual(want);
            expect(toPlain(patched.gamedata.getSelectedShip()), label).toEqual(want);
        }
    });

    it('Cancel in the fire phase deletes the selected ship\'s move, and does nothing with nothing selected', () => {
        for (const [label, scene, want] of scenes) {
            const log: unknown[] = [];
            const shipManager = { movement: { deleteMove: (s: Any) => log.push(['deleteMove', s.id]) } };
            const patched = createLegacyWorld(['client/gamedata.js'], { shipManager, ...(scene ? { webglScene: scene } : {}) });
            patched.gamedata.gamephase = 3;
            patched.gamedata.onCancelClicked({});
            const G = tsGamedata();
            (window as Any).shipManager = shipManager;
            if (scene) (window as Any).webglScene = scene; else delete (window as Any).webglScene;
            G.gamephase = 3;
            G.onCancelClicked({});
            const expected = want ? [['deleteMove', 5], ['deleteMove', 5]] : [];
            expect(log, label).toEqual(expected);
        }
    });
});
