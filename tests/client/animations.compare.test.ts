/**
 * Legacy vs TS: the replay animations ShipMovementAnimation, LogAnimation, CameraPositionAnimation,
 * ShipDestroyedAnimation, ShipJumpAnimation, FireAnimationHelper and HexTargetedWeaponFireAnimation.
 *
 * Curves need real maths, so the fake THREE borrows the REAL curve and vector classes from the
 * `three` package (they don't draw UUIDs from Math.random, which would desynchronise the seeded
 * stream between the worlds); everything else stays recorded. gamedata, shipManager,
 * weaponManager, combatLog, ShipIcon and ThoughtWave are still legacy: identical stubs in both.
 */
import { CubicBezierCurve, QuadraticBezierCurve, Vector2, Vector3 } from 'three';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import ported from '../../source/public/client-ts/ported.json';
import { DROPPED_FILES, loadPortedFiles } from '../../source/public/client-ts/publish';
import { dropParticlePixelRatio } from './support/particlePixelRatio';
import { createFakeRenderer } from './support/fakeThree';
import { expectRecorded } from './support/recorded';
import { createLegacyWorld, loadSeedRandom, runInWorld, type LegacyWorld } from './support/legacyWorld';
import { toPlain } from './support/plain';

const NEEDED = /mathlib|hexagon\/|HexagonMath|coordinateConverter|animationStrategy\/animation\//;
const FILES = Object.keys(ported.game).filter((file) => NEEDED.test(file) && !DROPPED_FILES.includes(file));
const SHADERS = ['effectVertexShader', 'effectFragmentShader', 'starVertexShader', 'starFragmentShader']
    .map((id) => `<script type="x-shader" id="${id}">/* ${id} */</script>`).join('');

function threeWithRealCurves() {
    const fake = createFakeRenderer();
    Object.assign(fake.THREE, { CubicBezierCurve, QuadraticBezierCurve, Vector2, Vector3 });
    return fake;
}

class FakeShipIcon { constructor(public x = 0, public y = 0) {} getPosition() { return { x: this.x, y: this.y }; } }
class ThoughtWave { constructor(public props: Record<string, unknown>) { Object.assign(this, props); } }

function createAudioClass(log: unknown[]) {
    return class FakeAudio {
        src: string; volume = 1; currentTime = 0;
        constructor(src: string) { this.src = src; log.push(['Audio', src]); }
        cloneNode() { log.push(['Audio.clone', this.src]); const c = new FakeAudio(this.src); c.volume = this.volume; return c; }
        play() { log.push(['Audio.play', this.src, this.volume]); return Promise.resolve(); }
        pause() { log.push(['Audio.pause', this.src]); }
    };
}

/** Stubs for the still-legacy collaborators, recording into `log`. */
function legacyStubs(log: unknown[]) {
    return {
        gamedata: { playAudio: true, turn: 3 },
        webglScene: { camera: { position: { x: 5, y: -5 } }, moveCameraTo: (p: { x: number; y: number }) => log.push(['camera', p.x, p.y]) },
        combatLog: {
            critsShown: { old: 1 }, critAnimations: { old: 1 },
            logFireOrders: (fire: { id: number }) => { log.push(['log.fire', fire.id]); return `shown-${fire.id}`; },
            logDestroyedShip: (ship: { id: number }, jumped: unknown) => { log.push(['log.destroyed', ship.id, jumped]); return `ship-${ship.id}`; },
            removeFireOrders: (displayed: unknown) => log.push(['log.remove', displayed])
        },
        shipManager: { shouldBeHidden: (ship: { hidden?: boolean }) => !!ship.hidden },
        weaponManager: { getAllHexTargetedBallistics: () => { log.push(['getAllHexTargetedBallistics']); return []; } },
        ShipIcon: FakeShipIcon,
        ThoughtWave,
        applyReplayPlaybackRate: (a: { src: string }) => log.push(['playbackRate', a.src]),
        Audio: createAudioClass(log)
    };
}

/** A recording ship icon whose movement data uses the world's own hexagon.Offset. */
function makeIcon(C: LegacyWorld, log: unknown[], id: number, moves: Array<{ q: number; r: number; facing: number; heading: number; oldFacings?: number[]; oldHeadings?: number[] }>, extra: Record<string, unknown> = {}) {
    const O = C.hexagon.Offset;
    const built = moves.map((m) => ({ position: new O(m.q, m.r), facing: m.facing, heading: m.heading, oldFacings: m.oldFacings ?? [], oldHeadings: m.oldHeadings ?? [] }));
    return {
        shipId: id,
        ...extra,
        getMovementsReplay: () => built.slice(),
        getLastMovement: () => built[built.length - 1],
        getFirstMovementOnTurn: () => built[0],
        getEndMovementOnTurn: () => built[built.length - 1],
        setPosition: (p: { x: number; y: number }) => log.push(['icon.pos', id, Number(p.x.toFixed(9)), Number(p.y.toFixed(9))]),
        setFacing: (f: number) => log.push(['icon.facing', id, Number(f.toFixed(9))]),
        setHeading: (h: number) => log.push(['icon.heading', id, Number(h.toFixed(9))]),
        setOpacity: (o: number) => log.push(['icon.opacity', id, o])
    };
}

/** The scenario, run identically in each world. */
async function scenario(C: LegacyWorld, seed: (s: string) => void, log: unknown[]) {
    seed('fv-animations');
    C.coordinateConverter.init(1600, 900);
    const out: Record<string, unknown> = {};
    const container = { getHexOffset: (icon: { shipId: number }) => (icon.shipId === 2 ? { x: 3, y: -2 } : null), getByShip: (ship: { id: number }) => icons[ship.id] };

    // --- ShipMovementAnimation: straight runs, pivots, a turn-1 pivot in place, a detach, a stationary ship.
    const icons: Record<number, ReturnType<typeof makeIcon>> = {
        1: makeIcon(C, log, 1, [{ q: 0, r: 0, facing: 0, heading: 0 }, { q: 1, r: 0, facing: 0, heading: 0 }, { q: 2, r: 1, facing: 1, heading: 1, oldFacings: [0] }, { q: 2, r: 2, facing: 3, heading: 2, oldFacings: [1, 2], oldHeadings: [1] },
            // Heading pivots the short way round (via 5) while the facing goes the other way (via 1, 2):
            // the two must stay separate.
            { q: 3, r: 2, facing: 0, heading: 5, oldFacings: [4], oldHeadings: [3] }, { q: 4, r: 2, facing: 3, heading: 2, oldFacings: [1, 2], oldHeadings: [4] }]),
        2: makeIcon(C, log, 2, [{ q: 5, r: 5, facing: 2, heading: 2 }, { q: 5, r: 5, facing: 4, heading: 2, oldFacings: [3] }]),
        3: makeIcon(C, log, 3, [{ q: -3, r: 4, facing: 5, heading: 5 }]),
        4: makeIcon(C, log, 4, [{ q: 0, r: 0, facing: 0, heading: 0 }, { q: 1, r: 0, facing: 0, heading: 0 }, { q: 2, r: 0, facing: 0, heading: 0 }, { q: 3, r: 0, facing: 5, heading: 0, oldFacings: [0] }], { hasPriorSyncedAnimation: true, preFireMovements: [{ position: new C.hexagon.Offset(9, 9), type: 'gravity' }] })
    };
    const moving = [
        new C.ShipMovementAnimation(icons[1], 3, container),
        new C.ShipMovementAnimation(icons[2], 3, container),
        new C.ShipMovementAnimation(icons[3], 3, container),
        new C.ShipMovementAnimation(icons[4], 3, container, { position: { q: 2, r: 0 } })
    ];
    moving[1].setDuration(3000); moving[3].setTime(400); moving[0].endPause = 200;
    const samples = [-100, 0, 1, 250, 777, 1250, 2500, 3333, 4999, 5000, 5300, 9000];
    out.positions = moving.map((m) => samples.map((t) => toPlain(m.getPositionAndFacingAtTime(t))));
    out.movement = moving.map((m) => ({ length: m.getLength(), start: toPlain(m.getStartPosition()), duration: m.getDuration(), total: m.totalCurveLength, hexAnimations: toPlain(m.hexAnimations.map((h: { curve: unknown; turnAngle: number; startAngle: number; headingTurnAngle: number; length: number }) => ({ curve: h.curve, turn: h.turnAngle, start: h.startAngle, heading: h.headingTurnAngle, length: h.length }))) }));
    for (const t of [0, 500, 2600, 5100, 5300]) moving.forEach((m, i) => m.render(t, t, t - 16, 16, 1, false, i === 2));
    moving[0].stop(); moving[0].update({}); moving[0].cleanUp();
    // Turn 1: a speed-0 pivot in place is still animated; with no pivots it isn't.
    C.gamedata.turn = 1;
    const pivot = new C.ShipMovementAnimation(makeIcon(C, log, 5, [{ q: 1, r: 1, facing: 2, heading: 2, oldFacings: [0, 1] }]), 1, container);
    const still = new C.ShipMovementAnimation(makeIcon(C, log, 6, [{ q: 1, r: 1, facing: 2, heading: 2 }]), 1, container);
    out.turn1 = [pivot, still].map((m) => ({ length: m.getLength(), at: toPlain(m.getPositionAndFacingAtTime(2500)) }));
    C.gamedata.turn = 3;

    // --- CameraPositionAnimation (the passed endTime is ignored; paused is never forwarded).
    const cams = [new C.CameraPositionAnimation({ x: 100, y: 50 }, 100), new C.CameraPositionAnimation({ x: -20, y: 0 }, 0, 777)];
    for (const [t, back, paused] of [[50, false, false], [150, false, false], [600, false, true], [900, true, false], [1050, false, false], [1200, false, false]] as const) cams.forEach((c) => c.render(t, t, t, 16, 1, back, paused));
    out.cams = cams.map((c) => ({ duration: c.getDuration(), endTime: c.endTime, startPosition: toPlain(c.startPosition) }));

    // --- FireAnimationHelper.
    const animationsById = { 1: moving[0], 4: moving[3] };
    const fh = C.FireAnimationHelper;
    out.fireHelper = [
        fh.getShipPositionForFiring(icons[1], 1000, animationsById, { ballistic: true }, 3),
        fh.getShipPositionForFiring(icons[4], 1000, animationsById, { preFires: true }, 3),
        fh.getShipPositionForFiring(icons[1], 1000, animationsById, {}, 3, { type: 'prefiring' }),
        fh.getShipPositionForFiring(icons[4], 1000, animationsById, {}, 3),
        fh.getShipPositionForFiring(icons[1], 2500, animationsById, {}, 3),
        fh.getShipPositionAtTime(icons[3], 100, animationsById)
    ].map((p) => toPlain(p));

    // --- LogAnimation: forwards, backwards, forwards again, then clean up.
    const logAnim = new C.LogAnimation();
    logAnim.addLogEntryFire({ id: 11 }, 100); logAnim.addLogEntryDestroyed({ id: 12 }, 300, true); logAnim.addLogEntryMove({ id: 13 }, 200); logAnim.addLogEntryFire({ id: 14 }, 600);
    // Including frames exactly ON entry times, forwards and backwards (the `<` comparisons).
    for (const t of [0, 100, 150, 200, 250, 350, 700, 650, 600, 300, 250, 200, 100, 50, 800]) logAnim.render(t, t);
    logAnim.cleanUp();
    out.log = { entries: toPlain(logAnim.entries), crits: toPlain(C.combatLog.critsShown) };

    // --- Destroyed and jumping ships (real particle pool, recorded sounds).
    const pool = new C.ParticleEmitterContainer({ add: () => undefined, remove: () => undefined }, 4000);
    const destroyed = new C.ShipDestroyedAnimation(500, icons[1], pool, animationsById);
    const jump = new C.ShipJumpAnimation(800, icons[4], pool, animationsById);
    const fade = new C.ShipJumpAnimation(800, icons[3], pool, animationsById, true);
    for (const [t, back, paused] of [[400, false, false], [520, false, true], [530, false, false], [900, false, false], [2700, false, false], [2900, false, false], [3500, false, false]] as const) {
        [destroyed, jump, fade].forEach((a) => a.render(t, t, t - 16, 16, 1, back, paused));
    }
    out.ships = [destroyed, jump, fade].map((a) => ({ duration: a.getDuration(), opacity: a.currentOpacity, triggered: [a.explosionTriggered, a.soundTriggered], explosion: a.explosion ? a.explosion.constructor.name : null }));
    [destroyed, jump, fade].forEach((a) => a.cleanUp());

    // --- Hex-targeted fire: modes cycled, blink and ball, misses, ThoughtWave, hidden shooter, null hex.
    let mode = 1;
    const weapon = (props: Record<string, unknown>) => ({ firingMode: 1, firingModes: { 1: 'a', 2: 'b', 3: 'c' }, animationColor: [255, 128, 0], animationExplosionScale: 1, changeFiringMode() { mode = mode % 3 + 1; this.firingMode = mode; log.push(['changeFiringMode', mode]); }, ...props });
    const fires = [
        { shooter: { id: 1 }, weapon: weapon({ animation: 'blink' }), fireOrder: { id: 21, x: 4, y: 2, firingMode: 3, shotshit: 1 } },
        { shooter: { id: 1 }, weapon: weapon({ animation: 'ball', noProjectile: true }), fireOrder: { id: 22, x: -1, y: 0, firingMode: 1, shotshit: 0 } },
        { shooter: { id: 4 }, weapon: new ThoughtWave(weapon({})), fireOrder: { id: 23, x: 2, y: 2, firingMode: 1, shotshit: 0, type: 'prefiring' } },
        { shooter: { id: 1, hidden: true }, weapon: weapon({}), fireOrder: { id: 24, x: 0, y: 0, firingMode: 1, shotshit: 1 } },
        // Missing x/y reaches the "null x/y" guard; so does a REAL null since ts-client-fixes (raw legacy threw: fixes.renderer2.test.ts).
        { shooter: { id: 3 }, weapon: weapon({ specialPosNoLauncher: true, ballistic: true }), fireOrder: { id: 25, x: undefined, y: undefined, firingMode: 1, shotshit: 0 } },
        // ts-client-fixes: a weapon whose mode cycle never reaches the fired mode (legacy looped forever); the cycle stops after its 2 declared modes.
        { shooter: { id: 1 }, weapon: weapon({ firingModes: { 1: 'a', 2: 'b' }, changeFiringMode() { log.push(['stuckChangeFiringMode']); } }), fireOrder: { id: 27, x: 1, y: 1, firingMode: 5, shotshit: 0 } }
    ];
    out.nullHexThrows = (() => {
        try { new C.HexTargetedWeaponFireAnimation(0, animationsById, container, 3, pool, logAnim, [{ shooter: { id: 3 }, weapon: weapon({}), fireOrder: { id: 26, x: null, y: null, firingMode: 1, shotshit: 1 } }]); return 'no error'; } catch (e) { return (e as Error).constructor.name; }
    })();
    const hexFire = new C.HexTargetedWeaponFireAnimation(1000, animationsById, container, 3, pool, logAnim, fires);
    const hexFireGlobal = new C.HexTargetedWeaponFireAnimation(0, animationsById, container, 3, pool, logAnim);
    for (const t of [1000, 1400, 2500, 4000]) hexFire.render(t, t, t - 16, 16, 1, false, false);
    out.hexFire = { duration: hexFire.getDuration(), kinds: hexFire.animations.map((a: { constructor: { name: string } }) => a.constructor.name), globalDuration: hexFireGlobal.getDuration(), keys: Object.keys(hexFire) };
    hexFire.cleanUp();

    out.shapes = ['ShipMovementAnimation', 'LogAnimation', 'CameraPositionAnimation', 'ShipDestroyedAnimation', 'ShipJumpAnimation', 'HexTargetedWeaponFireAnimation']
        .map((n) => ({ n, keys: Object.keys(C[n].prototype), statics: Object.keys(C[n]).sort(), own: Object.prototype.hasOwnProperty.call(C[n].prototype, 'constructor') }));
    out.calls = toPlain(log);
    return out;
}

let realRandom: () => number;

beforeAll(() => {
    loadSeedRandom();
    realRandom = Math.random;
});

afterEach(() => {
    Math.random = realRandom;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
});

describe('replay animations', () => {
    it('move, pan, log, fade and fire exactly as the legacy animations do', async () => {
        document.body.innerHTML = SHADERS;
        const legacyLog: unknown[] = [];
        const legacyFake = threeWithRealCurves();
        const legacy = createLegacyWorld(['client/lib/seedRandom.js', ...FILES], {
            THREE: legacyFake.THREE, document, Config: { HEX_SIZE: 50 }, ...legacyStubs(legacyLog),
            console: { warn: (...a: unknown[]) => legacyLog.push(['warn', String(a[0])]), log: () => undefined }
        });
        const legacyResult = await scenario(legacy, (s) => runInWorld(legacy, `Math.seedrandom(${JSON.stringify(s)})`), legacyLog);
        legacyResult.three = toPlain(legacyFake.log);

        const tsLog: unknown[] = [];
        const tsFake = threeWithRealCurves();
        window.THREE = tsFake.THREE as unknown as typeof window.THREE;
        window.Config = { HEX_SIZE: 50 };
        const stubs = legacyStubs(tsLog);
        vi.stubGlobal('Audio', stubs.Audio);
        const { Audio: _audio, ...windowStubs } = stubs;
        Object.assign(window, windowStubs);
        vi.spyOn(console, 'warn').mockImplementation((...a: unknown[]) => { tsLog.push(['warn', String(a[0])]); });
        loadPortedFiles(FILES, window);
        const tsResult = await scenario(window as unknown as LegacyWorld, (s) => (Math as unknown as { seedrandom(s: string): void }).seedrandom(s), tsLog);
        tsResult.three = toPlain(tsFake.log);

        // Guards: the scenario really animated, logged, faded, cycled modes and played sounds.
        const kinds = new Set((legacyLog as unknown[][]).map((e) => e[0]));
        for (const kind of ['icon.pos', 'icon.facing', 'icon.heading', 'icon.opacity', 'camera', 'log.fire', 'log.destroyed', 'log.remove', 'changeFiringMode', 'Audio.play', 'getAllHexTargetedBallistics']) expect(kinds, kind).toContain(kind);

        expect((tsLog as unknown[][]).filter((e) => e[0] === 'stuckChangeFiringMode')).toHaveLength(2);
        // TS-only uniform (effect particles scaled by the pixel ratio): see support/particlePixelRatio.ts.
        dropParticlePixelRatio(tsResult);
        // Parts the TS changed on purpose (eased moves and turns 0269065de/06c41eff4/769becee6, the camera pan's player override df4569c8f, the replay's jump and fire changes): recorded TS answers (support/recorded.ts); the rest still as legacy.
        const RECORDED = ['positions', 'turn1', 'fireHelper', 'log', 'hexFire', 'shapes', 'calls', 'three'];
        for (const key of Object.keys(legacyResult)) {
            if (RECORDED.includes(key)) { await expectRecorded(tsResult[key], `animations.${key}`); continue; }
            expect(tsResult[key], `scenario part "${key}"`).toEqual(legacyResult[key]);
        }
    });
});
