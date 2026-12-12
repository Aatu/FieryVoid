/**
 * ts-client-fixes, renderer (second batch): HexTargetedWeaponFireAnimation built `new hexagon.Offset(x, y)` before its
 * "null x/y" guard, and Offset treats null as an object (null.q), so a hex-targeted fire order with a real null x/y threw
 * and stopped the replay. Now a null x/y reaches the guard (the shot lands on the shooter's own position), as a missing
 * x/y always did. As the other fixes.* tests: the TS answers as intended where legacy was wrong, and as recorded elsewhere
 * (data/recorded/fixes.renderer2.*.json, recorded while they still matched the UNPATCHED legacy where it was right and
 * the patched legacy (support/legacyFixes.ts) everywhere).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { coordinateConverter as tsConverter } from '../../source/public/client-ts/lib/coordinateConverter';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { loadSeedRandom } from './support/legacyWorld';
import { outcome, toPlain } from './support/plain';
import { expectRecorded } from './support/recorded';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const w = window as Any;
const KEYS = ['THREE', 'Animation', 'hexagon', 'HexTargetedWeaponFireAnimation', 'CameraPositionAnimation', 'TorpedoEffect', 'BlinkEffect', 'Explosion',
    'FireAnimationHelper', 'shipManager', 'weaponManager', 'coordinateConverter', 'ThoughtWave'];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; } });

const FILES = ['client/model/hexagon/Offset.js', 'client/renderer/animationStrategy/animation/Animation.js', 'client/renderer/animationStrategy/animation/HexTargetedWeaponFireAnimation.js'];

/** Recording fakes for everything the animation builds; positions are plain {x, y}. */
function globals(log: unknown[]) {
    // Logs where each piece aims: the camera's position, an effect's target or position.
    const record = (name: string, duration = 0) => class { constructor(a: Any, b: Any) { log.push([name, name === 'camera' ? a : (b.target ?? b.position)]); } getDuration() { return duration; } render() { /* */ } cleanUp() { /* */ } };
    return {
        THREE: { Color: class { constructor(...c: number[]) { Object.assign(this, { c }); } } },
        CameraPositionAnimation: record('camera'),
        TorpedoEffect: record('torpedo', 500),
        BlinkEffect: record('blink', 700),
        Explosion: record('explosion'),
        ThoughtWave: class { },
        FireAnimationHelper: { getShipPositionForFiring: () => ({ x: 10, y: 20 }) },
        shipManager: { shouldBeHidden: () => false },
        weaponManager: { getAllHexTargetedBallistics: () => [] },
        coordinateConverter: { fromHexToGame: (o: { q: number; r: number }) => ({ x: o.q * 100, y: o.r * 100 }) }
    };
}

function build(W: Any, x: unknown, y: unknown) {
    const log: unknown[] = [];
    Object.assign(W, globals(log));
    const logAnimation = { addLogEntryFire: () => undefined };
    const container = { getByShip: () => ({}) };
    const weapon = { firingMode: 1, firingModes: { 1: 'a' }, animationColor: [255, 0, 0], animationExplosionScale: 1, changeFiringMode() { /* */ } };
    const fire = { shooter: { id: 1 }, weapon, fireOrder: { id: 7, x, y, firingMode: 1, shotshit: 1 } };
    const result = outcome(() => new W.HexTargetedWeaponFireAnimation(100, {}, container, 3, {}, logAnimation, [fire]).getDuration());
    return { result, log };
}

describe('HexTargetedWeaponFireAnimation with a null target hex', () => {
    it('fires at the shooter\'s own position (raw legacy threw a TypeError); other hexes as raw legacy', () => {
        loadPortedFiles(FILES, window);
        const ts = w;
        const own = { x: 10, y: 20 };
        for (const [x, y] of [[null, null], [null, 3]]) {
            const got = build(ts, x, y);
            expect(got.result).toEqual(outcome(() => 1500)); // torpedo 500 + hit explosion 1000
            expect(got.log).toEqual([['camera', own], ['torpedo', own], ['explosion', own]]);
        }
        // A missing x/y always reached the guard, in every client.
        const missing = build(ts, undefined, undefined);
        expect(missing.result).toEqual(outcome(() => 1500));
        expect(missing.log).toEqual([['camera', own], ['torpedo', own], ['explosion', own]]);
    });

    it('a real hex, or a null y beside a number x, is aimed at as before (no fallback)', async () => {
        loadPortedFiles(FILES, window);
        // the TS imports the coordinateConverter singleton: it answers as the stub does
        vi.spyOn(tsConverter, 'fromHexToGame').mockImplementation(globals([]).coordinateConverter.fromHexToGame as unknown as typeof tsConverter.fromHexToGame);
        const cases = [[2, 3], [2, null]];
        await expectRecorded(cases.map(([x, y]) => build(w, x, y)), 'fixes.renderer2.realHex');
        for (const [x, y] of cases) {
            const got = build(w, x, y);
            expect(got.log[0]).toEqual(['camera', { x: 200, y: (y ?? 0) * 100 }]);
        }
    });
});

/*
 * ts-client-fixes, renderer (third batch), four rulings:
 *  1. HexTargetedWeaponFireAnimation switched the LIVE weapon into the fired mode (to read that mode's animation, colour and
 *     explosion size) and left it there; it now goes back to the mode it was in once the shot is built.
 *  2. EWIconContainer.onZoomEvent rescaled the EW lines only when zooming out past 0.5; zooming back in left them thin.
 *  3. AllWeaponFireAgainstShipAnimation's "mine leaves from its landing hex" test read targetid off the weapon's fireOrders
 *     ARRAY (undefined != -1: always true); it reads the animated order's targetid, as the server's getFiringHex does.
 *  4. getShotTargetVariance re-seeded the random stream with the fire's id on every shot, so a volley's shots all got the
 *     same scatter (only stretched by the shot number); the fire is seeded once, so shots spread and a replay of the same
 *     fire still scatters the same way.
 */
const KEYS3 = ['THREE', 'Animation', 'hexagon', 'HexTargetedWeaponFireAnimation', 'CameraPositionAnimation', 'TorpedoEffect', 'BlinkEffect',
    'BoltEffect', 'Explosion', 'SystemDestroyedEffect', 'FireAnimationHelper', 'shipManager', 'weaponManager', 'coordinateConverter', 'ThoughtWave',
    'EWIconContainer', 'AllWeaponFireAgainstShipAnimation', 'combatLog', 'Structure', 'gamedata', 'mathlib'];
const saved3 = Object.fromEntries(KEYS3.map((k) => [k, w[k]]));
let savedRandom: (() => number) | undefined;
afterEach(() => {
    for (const k of KEYS3) { if (saved3[k] === undefined) delete w[k]; else w[k] = saved3[k]; }
    if (savedRandom) Math.random = savedRandom;
    vi.restoreAllMocks();
});

describe('HexTargetedWeaponFireAnimation leaves the weapon in its own mode', () => {
    // Mode 2's data differs from mode 1's in every value the animation reads.
    const MODES: Record<number, { animation: string; animationColor: number[]; animationExplosionScale: number }> = {
        1: { animation: 'ball', animationColor: [10, 10, 10], animationExplosionScale: 1 },
        2: { animation: 'blink', animationColor: [255, 0, 0], animationExplosionScale: 3 },
        3: { animation: 'ball', animationColor: [0, 0, 255], animationExplosionScale: 5 }
    };
    function hexGlobals(log: unknown[]) {
        const record = (name: string, duration = 0) => class { constructor(_c: Any, o: Any) { log.push([name, o.size, [...o.color.c]]); } getDuration() { return duration; } render() { /* */ } cleanUp() { /* */ } };
        return {
            ...globals([]),
            TorpedoEffect: record('torpedo', 500),
            BlinkEffect: record('blink', 700),
            Explosion: record('explosion')
        };
    }
    function fireIn(W: Any, mode: number) {
        const log: unknown[] = [];
        Object.assign(W, hexGlobals(log));
        const weapon = {
            firingMode: 1, firingModes: { 1: 'a', 2: 'b', 3: 'c' }, ...MODES[1],
            changeFiringMode() { this.firingMode = this.firingMode % 3 + 1; Object.assign(this, MODES[this.firingMode]); }
        };
        const fire = { shooter: { id: 1 }, weapon, fireOrder: { id: 7, x: 2, y: 3, firingMode: mode, shotshit: 1 } };
        new W.HexTargetedWeaponFireAnimation(100, {}, { getByShip: () => ({}) }, 3, {}, { addLogEntryFire: () => undefined }, [fire]);
        return { log, modeAfter: weapon.firingMode, scaleAfter: weapon.animationExplosionScale };
    }

    it('draws the fired mode\'s shot, then puts the weapon back (raw legacy left it in the fired mode)', async () => {
        loadPortedFiles(FILES, window);
        for (const mode of [2, 3]) {
            const got = fireIn(w, mode);
            const m = MODES[mode]!;
            const kind = m.animation === 'blink' ? 'blink' : 'torpedo';
            expect(got.log).toEqual([[kind, 20 * m.animationExplosionScale, m.animationColor.map((c) => c / 255)],
                ['explosion', 60 * m.animationExplosionScale, m.animationColor.map((c) => c / 255)]]);
            expect(got.modeAfter).toBe(1);
            expect(got.scaleAfter).toBe(MODES[1]!.animationExplosionScale);
        }
        // Already in the fired mode: nothing cycles, in any client.
        expect(fireIn(w, 1).modeAfter).toBe(1);
        await expectRecorded(fireIn(w, 1), 'fixes.renderer2.sameMode');
    });
});

describe('EWIconContainer.onZoomEvent rescales the lines both ways', () => {
    const EW_FILES = ['client/renderer/icon/EWIconContainer.js'];
    const THREE_STUB = { Color: class { convertSRGBToLinear() { return this; } } };
    function zoomSteps(W: Any) {
        W.THREE = THREE_STUB;
        const container = new W.EWIconContainer({}, {}, {});
        const widths: number[][] = [[], []];
        container.ewIcons.push(...[2, 4].map((amount, i) => ({ amount, sprite: { setLineWidth: (lw: number) => widths[i]!.push(lw) } })));
        const after: number[][] = [];
        for (const zoom of [0.25, 1.5, 0.5, 2]) {
            container.onZoomEvent({ zoom });
            after.push(widths.map((list) => list[list.length - 1]!));
        }
        return after;
    }

    it('zooming back in restores the full width (raw legacy kept the zoomed-out one)', () => {
        w.THREE = THREE_STUB;
        loadPortedFiles(EW_FILES, window);
        const got = zoomSteps(w);
        expect(got).toEqual([[1, 2], [2, 4], [2, 4], [2, 4]]); // amount * 2 * zoom up to 0.5, amount above it
        // raw legacy: [[1, 2], [1, 2], [2, 4], [2, 4]], stuck thin after zooming in to 1.5
    });
});

describe('AllWeaponFireAgainstShipAnimation: mine start hex and per-shot scatter', () => {
    const AW_FILES = ['client/model/hexagon/Offset.js', 'client/renderer/animationStrategy/animation/Animation.js',
        'client/renderer/animationStrategy/animation/AllWeaponFireAgainstShipAnimation.js'];
    class Launcher { }
    type Bolt = { origin: unknown; target: { x: number; y: number } };
    function awGlobals(bolts: Bolt[], entries: () => unknown[]) {
        const quiet = class { getDuration() { return 100; } render() { /* */ } cleanUp() { /* */ } add() { /* */ } getSectionLosses() { return []; } };
        return {
            THREE: { Color: class { constructor(...c: number[]) { Object.assign(this, { c }); } } },
            SystemDestroyedEffect: quiet,
            CameraPositionAnimation: quiet,
            BoltEffect: class extends quiet { constructor(_c: Any, o: Any) { super(); bolts.push({ origin: { ...o.origin }, target: { ...o.target } }); } },
            FireAnimationHelper: { getShipPositionAtTime: (icon: { shipId: number }) => ({ x: icon.shipId * 1000, y: 0 }) },
            coordinateConverter: { fromHexToGame: (o: { q: number; r: number }) => ({ x: o.q * 100, y: o.r * 100 }) },
            mathlib: { arrayIsEmpty: (a: unknown) => !a || Object.keys(a as object).length === 0 },
            weaponManager: { getAllFireOrdersForDisplayingAgainst: entries },
            shipManager: { isHiddenUnit: () => false, systems: { getDisplayName: () => 'x' }, criticals: { sufferedCritThisTurn: () => false, hasCriticalOnTurn: () => false } },
            combatLog: { critAnimations: {}, logKindKey: () => '' },
            Structure: class { },
            gamedata: { playAudio: false, turn: 3 }
        };
    }
    /** One fire of `shots` shots (all hits) at ship 10 from launcher ship 4; returns the bolts it drew. */
    function volley(W: Any, targetid: number, opts: { fireId?: number; shots?: number; noise?: number } = {}): Bolt[] {
        const bolts: Bolt[] = [];
        const weapon = Object.assign(new Launcher(), { animation: 'bolt', animationArray: [], animationColorArray: [], animationColor: [1, 2, 3],
            animationExplosionScale: 1, specialPosNoLauncher: true, priority: 1, fireOrders: [{ x: 2, y: 3, targetid: -1 }, { x: 0, y: 0, targetid: 10 }] });
        const shots = opts.shots ?? 3;
        const entry = { id: opts.fireId ?? 501, shooter: { id: 4 }, weapon, firingMode: 1, calledid: -1, shots, hits: shots, damagesCaused: [],
            fireOrder: { id: 9, resolutionOrder: 1, damageclass: 'Standard', targetid, shooterid: 4, turn: 3 } };
        const g = awGlobals(bolts, () => [entry]);
        Object.assign(W, g);
        // Whatever the stream held before (other animations' draws) must not matter: stir it differently per run.
        const stir = `Math.seedrandom('noise-${opts.noise ?? 0}'); for (var i = 0; i < ${opts.noise ?? 0}; i++) Math.random();`;
        vi.spyOn(tsConverter, 'fromHexToGame').mockImplementation(g.coordinateConverter.fromHexToGame as unknown as typeof tsConverter.fromHexToGame); // the TS imports the singleton
        (0, eval)(stir);
        new W.AllWeaponFireAgainstShipAnimation({ id: 10 }, { getByShip: (s: { id: number }) => ({ shipId: s.id }) }, {}, W.gamedata, 0, {}, {}, { addLogEntryFire: () => undefined });
        return toPlain(bolts) as Bolt[];
    }
    const worlds = () => {
        loadSeedRandom();
        savedRandom = savedRandom ?? Math.random;
        loadPortedFiles(AW_FILES, window);
    };

    it('a mine\'s attack leaves from the landing hex; an order with no ship target from the launcher (raw legacy: always the hex)', async () => {
        worlds();
        const hex = { x: 200, y: 300 }, launcher = { x: 4000, y: 0 };
        await expectRecorded({ attack: volley(w, 10, { shots: 1 }), noShip: volley(w, -1, { shots: 1 }) }, 'fixes.renderer2.mineStart');
        const attack = volley(w, 10, { shots: 1 });
        expect(attack.map((b) => b.origin)).toEqual([hex]);

        const noShip = volley(w, -1, { shots: 1 });
        expect(noShip.map((b) => b.origin)).toEqual([launcher]);
    });

    it('a volley\'s shots scatter independently, and the same fire scatters the same way on every replay', async () => {
        worlds();
        // Shot k's aim point minus shot 0's: legacy re-seeded per shot, so it was exactly k times shot 1's step.
        const steps = (bolts: Bolt[]) => bolts.map((b) => [b.target.x - bolts[0]!.target.x, b.target.y - bolts[0]!.target.y]);
        const stretched = (s: number[][]) => s.every(([x, y], k) => Math.abs(x! - k * s[1]![0]!) < 1e-9 && Math.abs(y! - k * s[1]![1]!) < 1e-9);

        await expectRecorded(volley(w, 10, { shots: 4, noise: 1 }), 'fixes.renderer2.scatter');
        const first = volley(w, 10, { shots: 4, noise: 1 });
        expect(new Set(first.map((b) => `${b.target.x},${b.target.y}`)).size).toBe(4);
        expect(stretched(steps(first))).toBe(false);
        for (const b of first) { // still within the scatter box round ship 10's position (10000, 0): +-15, then +-5 per shot number
            expect(Math.abs(b.target.x - 10000)).toBeLessThanOrEqual(15 + 5 * 3);
            expect(Math.abs(b.target.y)).toBeLessThanOrEqual(15 + 5 * 3);
        }
        expect(volley(w, 10, { shots: 4, noise: 2 })).toEqual(first); // replayed: identical
        expect(volley(w, 10, { shots: 4, fireId: 502 })).not.toEqual(first); // another fire: its own scatter
    });
});
