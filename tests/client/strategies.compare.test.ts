/**
 * Legacy vs TS: AnimationStrategy, IdleAnimationStrategy and ReplayAnimationStrategy
 * (renderer/animationStrategy/). The strategies and the game's Animation are the real files of
 * each world. The animation classes the replay drives (compared on their own elsewhere) are
 * identical RECORDING stubs here, so what is compared is the strategy's own logic: which animations
 * it builds, with which arguments, at which times, in which order - and its three real helper
 * animations and section-loss renderer, played through a mocked clock.
 *
 * The browser's built-in Web Animations `Animation` (not in jsdom) is a stand-in with a method of
 * its own, so the prototype the replay's helpers inherit from it is observable.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import ported from '../../source/public/client-ts/ported.json';
import { DROPPED_FILES, loadPortedFiles } from '../../source/public/client-ts/publish';
import { expectRecorded } from './support/recorded';
import { createLegacyWorld, type LegacyWorld } from './support/legacyWorld';
import { forInKeys, outcome, toPlain } from './support/plain';

const NEEDED = /mathlib|hexagon\/|animationStrategy\/(AnimationStrategy|IdleAnimationStrategy|ReplayAnimationStrategy)\.js$|animation\/Animation\.js$/;
const FILES = Object.keys(ported.game).filter((file) => NEEDED.test(file) && !DROPPED_FILES.includes(file));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** The browser's built-in Animation, as far as anything here can tell. */
function BrowserAnimation() { /* built-in */ }
BrowserAnimation.prototype.builtinPlay = function () { return 'built-in'; };

const TURN = 5;

/** Identical recording stubs: the animation classes and the still-legacy managers. */
function stubs(log: unknown[]) {
    const gamedata: Any = {
        turn: TURN, ships: [] as Any[],
        getShip: (sid: unknown) => gamedata.ships.find((s: Any) => s.id == sid),
        isMyorMyTeamShip: (s: Any) => s.team === 1
    };
    const id = (x: Any) => (x && typeof x === 'object' ? (x.id ?? x.shipId ?? '?') : x);
    // A game position (the camera's target) is recorded as its coordinates, not as '?'.
    const point = (x: Any) => (typeof x.x === 'number' && typeof x.y === 'number' && x.id === undefined ? { x: +x.x.toFixed(4), y: +x.y.toFixed(4) } : id(x));
    const rec = (kind: string) => function (this: Any, ...args: unknown[]) {
        this.kind = kind;
        this.rec = args.map((a) => (a && typeof a === 'object' && !Array.isArray(a) ? (a as Any).__summary ?? point(a) : a));
        log.push(['new', kind, ...this.rec]);
    };
    const base = (kind: string, duration: (self: Any, args: unknown[]) => number, extra: (self: Any, args: unknown[]) => void = () => {}) => {
        const C: Any = function (this: Any, ...args: unknown[]) {
            rec(kind).apply(this, args);
            this.duration = duration(this, args);
            extra(this, args);
        };
        C.prototype.getDuration = function () { return this.duration; };
        C.prototype.render = function (_now: number, total: number) { if (total % 1000 === 0) log.push(['render', this.kind, total]); };
        C.prototype.update = function () { log.push(['update', this.kind]); };
        C.prototype.cleanUp = function (scene: Any) { log.push(['cleanUp', this.kind, id(scene)]); };
        C.prototype.start = function () { log.push(['start', this.kind]); };
        return C;
    };
    const ShipMovementAnimation = base('ShipMovementAnimation', () => 0, (self, [icon, turn, , detach]) => {
        const ship = (icon as Any).ship;
        self.len = ship.moveLen ?? 0;
        self.hexAnimations = (ship.hexAnims ?? []).map((h: Any) => ({ length: h.length, move: { position: { equals: (p: Any) => p.q === h.q && p.r === h.r } } }));
        self.totalCurveLength = ship.curve ?? 0;
        self.cameraFollow = true;
        log.push(['move', ship.id, turn, (detach as Any)?.id ?? null, (icon as Any).hasPriorSyncedAnimation ?? null]);
    });
    ShipMovementAnimation.prototype.getLength = function () { return this.len; };
    ShipMovementAnimation.prototype.setDuration = function (d: number) { log.push(['setDuration', this.rec[0], d]); this.duration = d; };
    ShipMovementAnimation.prototype.getStartPosition = function () { return { x: this.rec[0] * 10, y: -this.rec[0] }; };
    ShipMovementAnimation.prototype.setTime = function (t: number) { log.push(['setTime', this.rec[0], t]); this.time = t; };
    ShipMovementAnimation.prototype.getPositionAndFacingAtTime = function (t: number) { return { position: { x: t + this.rec[0], y: -t }, facing: t % 360 }; };

    const AllWeaponFireAgainstShipAnimation = base('AllWeaponFire', (_s, [ship, , , , , , , , prefire]) => ((ship as Any).fireDur ?? 0) + (prefire ? 50 : 0), (self, args) => {
        const [ship, container, , , time, , , , prefire, options] = args as Any[];
        self.shipIcon = container.getByShip(ship);
        self.incomingFire = ship.incoming ?? [];
        self.time = time;
        // What the filters let through, out of the fires the test knows about.
        const sample = [{ id: 1, fireOrder: { damageclass: 'GravityWellPull' } }, { id: 2, fireOrder: { damageclass: 'Standard' } }, { id: 301 }, { id: 302 }, { id: 401 }, { id: 402 }, { id: 404 }, { id: 405 }, { id: 409 }];
        log.push(['awf', ship.id, time, prefire, options ? {
            filter: options.fireOrderFilter ? sample.filter(options.fireOrderFilter).map((f) => f.id) : null,
            shiftedTo: options.shiftedTo ? toPlain(options.shiftedTo) : null, skipCamera: options.skipCamera ?? null, damageIndex: options.damageIndex ?? null
        } : null]);
        if (options?.simultaneous) self.simultaneous = true; // TS-only (the simultaneous replay): absent otherwise, as legacy
        self.losses = (ship.shotOff ?? []).map((l: Any) => ({ shipId: ship.id, location: l.location, time: time + l.after }));
    });
    AllWeaponFireAgainstShipAnimation.prototype.getSectionLosses = function () { return this.losses; };

    return {
        Animation: BrowserAnimation,
        ParticleEmitterContainer: base('ParticleEmitterContainer', () => 0),
        LogAnimation: (() => {
            const C = base('LogAnimation', () => 0);
            C.prototype.addLogEntryDestroyed = (ship: Any, time: number, jumped: boolean) => log.push(['logDestroyed', ship.id, time, jumped]);
            return C;
        })(),
        ShipMovementAnimation,
        CameraPositionAnimation: base('Camera', (_s, [, , end]) => (end === 0 ? 0 : 300)),
        AllWeaponFireAgainstShipAnimation,
        HexTargetedWeaponFireAnimation: base('HexFire', (_s, args) => (args[6] as Any[]).length * 100),
        ShipJumpPoint: base('ShipJumpPoint', () => 700),
        ShipJumpAnimation: base('ShipJump', () => 900),
        ShipDestroyedAnimation: base('ShipDestroyed', () => 1100),
        FireAnimationHelper: { getShipPositionAtTime: (icon: Any, time: number) => { log.push(['shipPositionAtTime', icon.id, time]); return { x: time, y: icon.id }; } },
        ShipIcon: { getLostSections: (ship: Any, beforeTurn?: number) => (ship.lost ?? {})[beforeTurn ?? 'now'] ?? [] },
        FlightIcon: class FlightIcon { },
        coordinateConverter: { fromHexToGame: (h: Any) => (h ? { x: h.q * 86.6 + (h.r & 1) * 43.3, y: h.r * 75 } : null) },
        gamedata,
        weaponManager: {
            getAllHexTargetedBallistics: () => gamedata.ships.flatMap((s: Any) => (s.hexFires ?? []).map((f: Any) => ({ ...f, shooter: f.byId ? s.id : s }))),
            getAllFireOrders: (s: Any) => s.fireOrders ?? [],
            buildDamageIndex: (list: Any[]) => ({ __summary: 'damageIndex', ships: list.length }),
            shipHasFiringOrder: (s: Any) => !!s.firing,
            isResolvedFireOrder: (fo: Any) => fo.resolved !== false,
            isTerrainReturnDamage: (fo: Any) => !!fo.terrainReturn
        },
        shipManager: {
            isDetected: (s: Any) => !!s.detected,
            movement: {
                isAnyJumpVortex: (s: Any) => !!s.vortex,
                isJumpVortexExit: (s: Any) => !!s.vortexExit,
                getLastCommitedMove: (s: Any) => (s.movement ?? []).filter((m: Any) => m.commit !== false).pop() ?? null
            },
            systems: {
                getSystem: (s: Any, wid: unknown) => (s.systems ?? []).find((x: Any) => x.id == wid) ?? null,
                getSystemByName: (s: Any, name: string) => (s.systems ?? []).find((x: Any) => x.name === name) ?? null
            },
            getTurnDestroyed: (s: Any) => s.turnDestroyed ?? null,
            isDestroyed: (s: Any) => !!s.destroyed,
            shouldBeHidden: (s: Any) => !!s.hidden,
            hasJumpedNotDestroyed: (s: Any) => !!s.jumped
        },
        damageManager: { getTurnDestroyed: (_s: Any, f: Any) => f.turnDestroyed ?? null }
    };
}

const mv = (id: number, type: string, q: number, r: number, extra: object = {}) => ({ id, type, turn: TURN, facing: 1, heading: 1, position: { q, r }, value: null, ...extra });

/** The fleet for one replay turn: every path through buildAnimations. */
function fleet() {
    return [
        { id: 1, team: 1, pointCost: 100, moveLen: 3, movement: [mv(10, 'move', 1, 1)], fireDur: 400, incoming: [[{ id: 301 }], [{ id: 302 }]],
            fireOrders: [
                { id: 401, turn: TURN, type: 'normal', weaponid: 9, targetid: 2 }, { id: 402, turn: TURN, type: 'normal', weaponid: 9, targetid: 3 },
                { id: 403, turn: TURN, type: 'ballistic', weaponid: 9, targetid: -1, x: '4', y: '5' }, { id: 404, turn: TURN, type: 'normal', weaponid: 9, targetid: 2, resolved: false },
                { id: 405, turn: TURN, type: 'normal', weaponid: 9, targetid: 2, terrainReturn: true }, { id: 406, turn: TURN - 1, type: 'normal', weaponid: 9, targetid: 2 },
                { id: 407, turn: TURN, type: 'prefiring', weaponid: 9, targetid: 2 }, { id: 408, turn: TURN, type: 'normal', weaponid: 8, targetid: 4 },
                { id: 409, turn: TURN, type: 'normal', weaponid: 7, targetid: 4 }, { id: 410, turn: TURN, type: 'normal', weaponid: 7, targetid: 5 },
                // A volley on two units moved by pre-fire effects: the camera points at the first victim's LAST pre-fire position.
                { id: 411, turn: TURN, type: 'normal', weaponid: 6, targetid: 8 }, { id: 412, turn: TURN, type: 'normal', weaponid: 6, targetid: 9 }],
            systems: [{ id: 9, volleyAnimation: true }, { id: 8, volleyAnimation: true }, { id: 7, volleyAnimation: true }, { id: 6, volleyAnimation: true }],
            preFire: [mv(11, 'prefire', 2, 2, { value: 301, facing: 5, heading: 0 }), mv(12, 'prefire', 2, 3, { value: 999 })], shotOff: [{ location: 1, after: 150 }],
            lost: { [TURN]: [], [TURN + 1]: [1, 2] } },
        // A host with three pods: one listed BEFORE it (handled with the host), one that detaches, one held all turn.
        { id: 20, team: 1, pointCost: 50, attached: {}, movement: [mv(21, 'attached', 0, 0, { value: 2 }), mv(22, 'move', 0, 1)], moveLen: 1 },
        { id: 2, team: 1, pointCost: 300, moveLen: 4, curve: 10, hexAnims: [{ length: 4, q: 3, r: 3 }, { length: 6, q: 4, r: 3 }], movement: [mv(23, 'move', 3, 3), mv(24, 'move', 4, 3)], fireDur: 200, incoming: [[{ id: 301 }]], lost: { [TURN]: [3], [TURN + 1]: [3, 4] } },
        { id: 21, team: 1, pointCost: 40, attached: { 2: 1 }, movement: [mv(25, 'attached', 3, 3, { value: 2 }), mv(26, 'detach', 3, 3, { value: 2 })], moveLen: 2 },
        { id: 22, team: 1, pointCost: 40, attached: { 2: 1 }, movement: [mv(27, 'attached', 3, 3, { value: 2 })] },
        { id: 23, team: 1, pointCost: 40, attached: { 2: 1 }, movement: [mv(28, 'attached', 3, 3, { value: 2 }), mv(29, 'detach', 9, 9, { value: 2 })], moveLen: 1 }, // detaches after its host: own animation from the detach
        { id: 24, team: 1, pointCost: 40, attached: {}, movement: [mv(30, 'detach', 3, 3, { value: 2 })] }, // not attached at the start: ordinary
        // Terrain drifting (one moved, one only re-rolled), stealth, hangar launch.
        { id: 3, team: 0, pointCost: 0, movement: [mv(31, 'move', 6, 6, { turn: TURN - 1 }), mv(32, 'drift', 6, 6, { heading: 2 })] }, // turned only
        { id: 4, team: 0, pointCost: 0, movement: [mv(33, 'move', 8, 8, { turn: TURN - 1 }), mv(34, 'drift', 8, 8)] },
        { id: 5, team: 2, pointCost: 10, trueStealth: true, detected: false, movement: [mv(35, 'move', 1, 9)], moveLen: 2 },
        { id: 6, team: 2, pointCost: 10, trueStealth: true, detected: false, firing: true, movement: [mv(36, 'move', 2, 9)], moveLen: 2 },
        { id: 7, team: 1, pointCost: 10, hangarLaunchTurn: TURN, movement: [mv(37, 'move', 3, 9)] },
        // A gravity pull, a hex pre-firer, a flight.
        { id: 8, team: 2, pointCost: 80, movement: [mv(38, 'move', 5, 5)], preFire: [mv(39, 'gravity', 5, 6), mv(40, 'gravity', 5, 7)], fireDur: 100 },
        { id: 9, team: 2, pointCost: 70, movement: [mv(41, 'move', 6, 1)], preFire: [mv(42, 'prefire', 6, 2, { value: 501 }), mv(43, 'prefire', 7, 2, { value: 'x', facing: 4 }), mv(44, 'prefire', 9, 9, { value: 'y' }), mv(53, 'prefire', 6, 9, { value: 'z' })],
            hexFires: [{ fireOrder: { id: 501, type: 'prefiring', x: 6, y: 2 } }, { fireOrder: { id: 502, type: 'ballistic', x: 7, y: 2 }, weapon: { preFires: true } }, { fireOrder: { id: 503, type: 'normal', x: 1, y: 1 }, byId: true }],
            fireOrders: [{ id: 501, turn: TURN, type: 'prefiring', weaponid: 1, targetid: -1 }] },
        { id: 10, team: 2, pointCost: 5, flight: true, movement: [mv(45, 'move', 9, 1)], moveLen: 1,
            systems: [{ id: 1, turnDestroyed: TURN - 1 }, { id: 2, turnDestroyed: TURN }, { id: 3 }] },
        // Vortices: forming, closing, both (skipped), neither; destruction of every kind.
        { id: 11, team: 0, pointCost: 0, vortex: true, spawned: TURN + 1, movement: [mv(46, 'move', 2, 7)] },
        { id: 12, team: 0, pointCost: 0, vortex: true, removed: true, removedTurn: TURN + 1, movement: [mv(47, 'move', 3, 7)] },
        { id: 13, team: 0, pointCost: 0, vortex: true, spawned: TURN + 1, removed: true, removedTurn: TURN + 1, movement: [mv(48, 'move', 4, 7)] },
        { id: 14, team: 2, pointCost: 90, turnDestroyed: TURN, destroyed: true, movement: [mv(49, 'move', 5, 8)] },
        { id: 15, team: 2, pointCost: 95, turnDestroyed: TURN, destroyed: true, jumped: true, systems: [{ id: 1, name: 'jumpEngine', noJumpPointAnimation: true }], movement: [mv(50, 'move', 6, 8)] },
        { id: 16, team: 2, pointCost: 95, turnDestroyed: TURN, destroyed: true, jumped: true, movement: [mv(51, 'move', 7, 8)] },
        { id: 17, team: 2, pointCost: 20, turnDestroyed: TURN - 2, destroyed: true, movement: [] },
        { id: 18, team: 2, pointCost: 20, destroyed: true, removed: true, removedTurn: TURN, movement: [] },                 // removed later: still shown
        { id: 19, team: 2, pointCost: 20, destroyed: true, removed: true, removedTurn: 2, spawned: 3, movement: [] },        // born and removed: hidden
        { id: 25, team: 2, pointCost: 20, hidden: true, movement: [mv(52, 'move', 9, 9)] },
        { id: 26, team: 2, pointCost: 20, turnDestroyed: TURN, mine: true, movement: [] },
        { id: 27, team: 2, pointCost: 20, turnDestroyed: TURN, phpclass: 'spawnHyperspaceWaveform', movement: [] }
    ];
}

function icons(log: unknown[], ships: Any[]) {
    const map = new Map<number, Any>();
    for (const ship of ships) {
        const last = (ship.movement as Any[]).filter((m) => m.turn === TURN && m.type !== 'drift').pop();
        map.set(ship.id, {
            id: ship.id, shipId: ship.id, ship, preFireMovements: ship.preFire ?? [],
            getEndMovementOnTurn: (turn: number) => (ship.id === 9 ? null : last ? { ...last, turn } : null),
            getLastMovementOnTurn: () => last ?? null,
            setPosition: (p: Any) => log.push(['icon.setPosition', ship.id, +p.x.toFixed(4), +p.y.toFixed(4)]),
            setFacing: (f: number) => log.push(['icon.setFacing', ship.id, +f.toFixed(4)]),
            setHeading: (h: number) => log.push(['icon.setHeading', ship.id, +h.toFixed(4)]),
            hide: () => log.push(['icon.hide', ship.id]),
            show: () => log.push(['icon.show', ship.id]),
            hideFighters: (f: Any[]) => log.push(['icon.hideFighters', ship.id, f.map((x) => x.id)]),
            setLostSections: (l: number[]) => log.push(['icon.setLostSections', ship.id, [...l]])
        });
    }
    return { getByShip: (ship: Any) => map.get(ship.id), map };
}

function describeAnimation(a: Any) {
    if (a.kind) return { kind: a.kind, rec: toPlain(a.rec), time: a.time ?? null, duration: a.duration, cameraFollow: a.cameraFollow ?? null, simultaneous: a.simultaneous ?? null };
    return {
        ctor: a.constructor && a.constructor.name, builtin: typeof a.builtinPlay === 'function',
        keys: forInKeys(a).filter((k) => !['builtinPlay'].includes(k)),
        own: toPlain(Object.fromEntries(Object.entries(a).filter(([k]) => !['shipIcon', 'hostAnimation', 'ballisticIconContainer'].includes(k))))
    };
}

function scenario(C: LegacyWorld, log: unknown[]) {
    const out: Record<string, unknown> = {};

    // ---- the base strategy: clock, controls, rate, the removeAnimation quirk ----
    const base = new C.AnimationStrategy({ positionAndFaceAllIcons: () => log.push(['positionAll']) }, 3);
    const anim = (name: string) => ({ update: (g: Any) => log.push(['a.update', name, g]), render: (...a: Any[]) => log.push(['a.render', name, ...a.slice(1)]), deactivate: () => log.push(['a.deactivate', name]) });
    base.animations.push(anim('a'), anim('b'));
    out.baseKeys = forInKeys(base);
    const clock: unknown[] = [];
    const frame = (ms: number) => { vi.setSystemTime(ms); base.render(null, null, 1.5); clock.push([base.totalAnimationTime, base.currentDeltaTime, base.lastAnimationTime, C.replayPlaybackRate]); };
    base.activate(); frame(1000); frame(1016); frame(1050);
    base.fastSeek(4, true); frame(1100); frame(1116);
    base.back(); frame(1200); frame(1230);
    base.fastSeek(2, false); frame(1300); frame(1310);
    Object.defineProperty(document, 'hidden', { value: true, configurable: true }); frame(1320); frame(1330);
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    frame(3000); // a 1.67s gap: zeroed
    base.pause(); frame(3010);
    out.clock = clock;
    out.controls = [base.isPaused(), base.isAnimating(), base.goToTime(77) === base, base.totalAnimationTime, base.deactivate() === base, base.update('gd') === base];
    base.positionAndFaceAllIcons();
    base.positionAndFaceIcon({ positionAndFaceIcon: (...a: Any[]) => log.push(['icon.positionAndFace', a.length]) });
    base.stop();
    out.stopped = [base.lastAnimationTime, base.totalAnimationTime, base.currentDeltaTime, base.paused];
    base.removeAnimation({ deactivate: () => log.push(['removed.deactivate']) });
    out.afterRemove = base.animations.length;
    base.play();
    out.emptyAnimating = base.isAnimating();
    base.shipMovementChanged({ id: 1 });
    const audio = (fail: boolean) => { const a: Any = {}; Object.defineProperty(a, 'playbackRate', { set: (v) => { if (fail) throw new Error('nope'); log.push(['playbackRate=', v]); }, configurable: true }); return a; };
    for (const rate of [0, 0.01, 2, 40]) { C.replayPlaybackRate = rate; C.applyReplayPlaybackRate(audio(false)); }
    C.applyReplayPlaybackRate(audio(true)); C.applyReplayPlaybackRate(null);
    C.replayPlaybackRate = 1;
    out.rateName = C.applyReplayPlaybackRate.name;

    // ---- idle ----
    const idleShips = [
        { id: 1, turnDestroyed: 1 }, { id: 2, turnDestroyed: 3 }, { id: 3, destroyed: true }, { id: 4, hidden: true }, { id: 5 }, { id: 6, flight: true }
    ];
    const idleIcons = idleShips.map((ship) => {
        const icon: Any = ship.flight ? new C.FlightIcon() : {};
        Object.assign(icon, { ship, hide: () => log.push(['idle.hide', ship.id]), show: () => log.push(['idle.show', ship.id]),
            hideDestroyedFighters: () => log.push(['idle.hideDestroyedFighters', ship.id]), setLostSections: (l: Any) => log.push(['idle.lost', ship.id, l]) });
        return icon;
    });
    (idleShips[4] as Any).lost = { now: [2, 3] };
    const idleContainer = { getArray: () => idleIcons, positionAndFaceAllIcons: () => log.push(['idle.positionAll']), positionAndFaceShip: (s: Any) => log.push(['idle.positionShip', s.id]) };
    const idle = new C.IdleAnimationStrategy(idleContainer, 3);
    idle.animations.push(anim('idle'));
    out.idle = [idle.update('gd') === idle, idle.constructor === C.AnimationStrategy, idle instanceof C.AnimationStrategy, forInKeys(idle)];
    idle.shipMovementChanged({ id: 9 });
    out.idleDeactivate = idle.deactivate() === idle;
    out.idleEmpty = outcome(() => new C.IdleAnimationStrategy().deactivate());

    // ---- replay, informative and phase ----
    const ships = fleet();
    C.gamedata.ships = ships;
    const container = icons(log, ships);
    const ballistic = { placeTerrainOverlay: (sid: number, p: Any) => log.push(['placeTerrain', sid, +p.x.toFixed(4), +p.y.toFixed(4)]) };
    const scene = { id: 'scene' };
    for (const [name, type] of [['informative', C.ReplayAnimationStrategy.type.INFORMATIVE], ['phase', C.ReplayAnimationStrategy.type.PHASE], ['default', undefined]] as const) {
        log.push(['--- replay', name]);
        const replay = new C.ReplayAnimationStrategy(C.gamedata, container, scene, type, name === 'default' ? undefined : ballistic);
        out[name + 'Keys'] = forInKeys(replay);
        out[name + 'Ctor'] = [replay.constructor === C.AnimationStrategy, replay instanceof C.AnimationStrategy, replay.type, replay.turn];
        out[name + 'Activate'] = replay.activate() === replay;
        out[name + 'Times'] = [replay.movementPhaseStartTime, replay.firingPhaseStartTime, replay.endTime];
        out[name + 'Animations'] = replay.animations.map(describeAnimation);
        out[name + 'Movement'] = Object.keys(replay.movementAnimations);
        out[name + 'Done'] = [replay.isDone(), (replay.goToTime(replay.endTime + 1), replay.isDone()), (replay.back(), replay.isDone()), (replay.goToTime(-1), replay.isDone())];
        replay.toFiringPhase(); out[name + 'Firing'] = replay.totalAnimationTime;
        replay.toMovementPhase(); out[name + 'MovementStart'] = replay.totalAnimationTime;
        // Play it through on a mocked clock: 250ms frames, a pause and a rewind in the middle.
        replay.play();
        let now = 100000;
        vi.setSystemTime(now); replay.render(null, scene, 1);
        for (let i = 0; i < 400 && !replay.isDone(); i++) {
            now += 250; vi.setSystemTime(now);
            if (i === 20) replay.pause();
            if (i === 22) replay.back();
            if (i === 26) replay.play();
            replay.render(null, scene, 1);
        }
        out[name + 'End'] = [replay.totalAnimationTime, replay.isDone(), replay.update() === replay];
        out[name + 'Deactivate'] = replay.deactivate(scene) === replay;
    }
    // A replay whose only movement is a terrain drift across hexes.
    C.gamedata.ships = [{ id: 30, team: 0, pointCost: 0, movement: [mv(54, 'move', 1, 1, { turn: TURN - 1 }), mv(55, 'drift', 2, 1)] }];
    const driftOnly = new C.ReplayAnimationStrategy(C.gamedata, icons(log, C.gamedata.ships), scene, C.ReplayAnimationStrategy.type.INFORMATIVE, ballistic);
    driftOnly.activate();
    out.driftOnly = [driftOnly.firingPhaseStartTime, driftOnly.endTime];
    return out;
}

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
});

describe('animation strategies', () => {
    it('build and play the same timelines as the legacy ones', async () => {
        vi.useFakeTimers();
        Object.defineProperty(document, 'hidden', { value: false, configurable: true });

        const legacyLog: unknown[] = [];
        const legacy = createLegacyWorld(FILES, { document, Date, ...stubs(legacyLog) });
        const legacyResult = scenario(legacy, legacyLog);
        legacyResult.log = toPlain(legacyLog);

        const tsLog: unknown[] = [];
        Object.assign(window, stubs(tsLog));
        loadPortedFiles(FILES, window);
        const tsResult = scenario(window as unknown as LegacyWorld, tsLog);
        tsResult.log = toPlain(tsLog);

        // Guards: the replay reached every kind of animation and the helpers really played.
        const kinds = new Set((legacyResult.informativeAnimations as Any[]).map((a) => a.kind ?? a.ctor));
        for (const kind of ['ParticleEmitterContainer', 'LogAnimation', 'ShipMovementAnimation', 'Camera', 'AllWeaponFire', 'HexFire', 'ShipJumpPoint', 'ShipJump', 'ShipDestroyed']) expect(kinds, kind).toContain(kind);
        // The real helpers (pre-fire moves, drifts, synced pods); the section-loss renderer is a plain object.
        const helpers = (legacyResult.informativeAnimations as Any[]).filter((a) => !a.kind && a.ctor !== 'Object');
        expect((legacyResult.informativeAnimations as Any[]).some((a) => a.ctor === 'Object')).toBe(true);
        expect(helpers.length).toBeGreaterThan(5);
        expect(helpers.every((a) => a.builtin)).toBe(true); // the built-in Animation's prototype, as on the page
        const calls = new Set((legacyLog as Any[]).map((e) => e[0]));
        for (const call of ['icon.setPosition', 'icon.setFacing', 'icon.setHeading', 'placeTerrain', 'icon.setLostSections', 'icon.hideFighters', 'logDestroyed', 'shipPositionAtTime', 'playbackRate=']) expect(calls, call).toContain(call);

        // TS-only: the PHASE replay is the simultaneous one (renderer/replaySettings.ts) - each step waits for the
        // last animation of the one before (phaseEnd), which legacy's PHASE never did. Compared apart from legacy, below.
        const isPhasePart = (key: string) => key.startsWith('phase');
        const withoutPhaseRun = (log: unknown) => {
            const out: unknown[] = [];
            let inPhase = false;
            for (const entry of log as Any[]) {
                if (Array.isArray(entry) && entry[0] === '--- replay') inPhase = entry[1] === 'phase';
                if (!inPhase) out.push(entry);
            }
            return out;
        };
        // Parts the TS changed on purpose (the replay's timeline: eased moves and turns, jumps and vortices in the
        // movement, hangar launches, fighter fades): recorded TS answers (support/recorded.ts); the rest still as legacy.
        const RECORDED = ['informativeTimes', 'informativeAnimations', 'informativeFiring', 'informativeEnd',
            'defaultTimes', 'defaultAnimations', 'defaultFiring', 'defaultEnd', 'log'];
        for (const key of Object.keys(legacyResult)) {
            if (isPhasePart(key)) continue;
            if (RECORDED.includes(key)) {
                await expectRecorded(key === 'log' ? withoutPhaseRun(tsResult.log) : tsResult[key], `strategies.${key}`);
                continue;
            }
            if (key === 'log') {
                expect(withoutPhaseRun(tsResult.log), 'scenario log, the phase replay left out').toEqual(withoutPhaseRun(legacyResult.log));
                continue;
            }
            expect(tsResult[key], `scenario part "${key}"`).toEqual(legacyResult[key]);
        }
        expect(Object.keys(tsResult).filter(isPhasePart).sort()).toEqual(Object.keys(legacyResult).filter(isPhasePart).sort());

        // The simultaneous (PHASE) replay: every move starts together; the firing phase starts when the last move ends,
        // but ships fire while they move (2f4e1d2f9): a shot starts from the movement's start to 75% of the way through it
        // (FIRE_DURING_MOVE_SHARE), or at the firing phase; the replay ends after the last animation.
        const [moveStart, fireStart, endTime] = tsResult.phaseTimes as [number, number, number];
        const timed = (tsResult.phaseAnimations as Any[]).filter((a) => a.kind && typeof a.time === 'number');
        const moves = timed.filter((a) => a.kind === 'ShipMovementAnimation');
        expect(moves.length).toBeGreaterThan(2);
        expect(new Set(moves.map((a) => a.time)).size).toBe(1);
        expect(moves.every((a) => a.cameraFollow === false)).toBe(true);
        const moveEnd = Math.max(...moves.map((a) => a.time + a.duration));
        expect(moveStart).toBe(0);
        expect(fireStart).toBeGreaterThanOrEqual(moveEnd);
        expect(fireStart).toBeGreaterThan((legacyResult.phaseTimes as number[])[1]!); // legacy's PHASE fired before the moves ended
        const fires = timed.filter((a) => a.kind === 'AllWeaponFire');
        expect(fires.length).toBeGreaterThan(0);
        expect(fires.every((a) => a.time >= moveStart && (a.time >= fireStart || a.time <= moveStart + 0.75 * (moveEnd - moveStart)))).toBe(true);
        expect(fires.some((a) => a.time < moveEnd)).toBe(true);
        // ... each target's shots all at about the same time (AllWeaponFireAgainstShipAnimation's simultaneous)
        expect(fires.filter((a) => a.simultaneous !== true).map((a) => [a.rec[0], a.rec[8], a.time])).toEqual([]);
        const informative = (tsResult.informativeAnimations as Any[] | undefined) ?? [];
        expect(informative.filter((a) => a.kind === 'AllWeaponFire').length).toBeGreaterThan(0);
        expect(informative.some((a) => a.simultaneous === true)).toBe(false);
        expect(endTime).toBeGreaterThanOrEqual(Math.max(...timed.map((a) => a.time + a.duration)));
    });
});
