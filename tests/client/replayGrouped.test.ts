/**
 * TS-only (the user, 2026-12-13): the replay's grouped pass (plans/GROUPED_REPLAY_EFFECTS_PLAN.md). EM Storm, Dust and
 * Defensive Plasma Web each play ONCE - every unit together, no camera move - with ONE log entry per kind, and the normal
 * passes leave their orders alone. The EM Storm plays at the start of the turn, before movement (user, same day); Dust and
 * the Defensive web open the firing section. No legacy twin.
 *
 * The real ReplayAnimationStrategy (and its base, Animation, mathlib, hexagon) run on the jsdom window; the animation
 * classes it drives are RECORDING stubs, so what is checked is what the strategy builds, when, and with which options.
 */
import { describe, expect, it } from 'vitest';
import ported from '../../source/public/client-ts/ported.json';
import { loadPortedFiles } from '../../source/public/client-ts/publish';

const NEEDED = /mathlib|hexagon\/|animationStrategy\/(AnimationStrategy|ReplayAnimationStrategy)\.js$|animation\/Animation\.js$/;
const FILES = Object.keys(ported.game).filter((file) => NEEDED.test(file));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const TURN = 5;
const w = window as Any;

function stubs(log: Any[]) {
    const base = (kind: string, duration: (args: Any[]) => number, extra: (self: Any, args: Any[]) => void = () => {}) => {
        const C: Any = function (this: Any, ...args: Any[]) {
            this.kind = kind;
            this.duration = duration(args);
            extra(this, args);
        };
        C.prototype.getDuration = function () { return this.duration; };
        C.prototype.render = () => undefined;
        C.prototype.cleanUp = () => undefined;
        C.prototype.start = () => undefined;
        return C;
    };
    const gamedata: Any = { turn: TURN, ships: [] as Any[], getShip: (sid: unknown) => gamedata.ships.find((s: Any) => s.id == sid), isMyorMyTeamShip: () => true };
    // The fires each AllWeaponFire filter lets through, out of every order id in the fixture.
    const ALL_IDS = [701, 702, 703, 704, 705, 706, 707];
    return {
        gamedata,
        ParticleEmitterContainer: base('Emitter', () => 0),
        LogAnimation: (() => {
            const C = base('LogAnimation', () => 0);
            C.prototype.addLogEntryGrouped = (kind: Any, rows: Any[][], time: number) => log.push(['logGrouped', kind.key, rows.map((r) => r.map((f: Any) => f.id)), time]);
            C.prototype.addLogEntryDestroyed = () => undefined;
            return C;
        })(),
        // Every unit moves (a camera pan each, so movement takes time); setTime records when its move starts. Before its
        // start a real movement animation answers where the unit stood at the turn's start: here x = id * 1000.
        ShipMovementAnimation: (() => {
            const C = base('Move', () => 0, (self, [icon]) => { self.ship = icon.ship; });
            C.prototype.getLength = () => 1;
            C.prototype.setDuration = () => undefined;
            C.prototype.getStartPosition = () => ({ x: 0, y: 0 });
            C.prototype.setTime = function (this: Any, t: number) { log.push(['moveStart', this.ship.id, t]); };
            C.prototype.getPositionAndFacingAtTime = function (this: Any) { return { position: { x: this.ship.id * 1000, y: 0 }, facing: 0 }; };
            return C;
        })(),
        CameraPositionAnimation: base('Camera', () => 300, (_self, args) => log.push(['camera', args[1]])),
        AllWeaponFireAgainstShipAnimation: (() => {
            const C = base('AllWeaponFire', () => 400, (self, [ship, container, , , time, , , , prefire, opts]) => {
                self.shipIcon = container.getByShip(ship);
                self.incomingFire = [];
                const through = opts && opts.fireOrderFilter ? ALL_IDS.filter((id) => opts.fireOrderFilter({ id, fireOrder: { id, damageclass: '' } })) : ALL_IDS;
                log.push(['awf', ship.id, time, !!prefire, !!(opts && opts.skipCamera), !!(opts && opts.skipLog), through]);
            });
            C.prototype.getSectionLosses = () => [];
            return C;
        })(),
        HexTargetedWeaponFireAnimation: base('HexFire', () => 600, (_self, args) => log.push(['hex', args[0], args[6].map((f: Any) => f.fireOrder.id), args[7] ?? null])),
        Explosion: base('Explosion', () => 0, (_self, [, opts]) => log.push(['explosion', opts.type, opts.time, opts.position])),
        THREE: { Color: function Color(this: Any, r: number, g: number, b: number) { this.rgb = [r, g, b]; } },
        ShipJumpPoint: base('ShipJumpPoint', () => 0),
        ShipJumpAnimation: base('ShipJump', () => 0),
        ShipDestroyedAnimation: base('ShipDestroyed', () => 0),
        FireAnimationHelper: { getShipPositionAtTime: (icon: Any, time: number) => ({ x: icon.id * 100, y: time }) },
        ShipIcon: { getLostSections: () => [] },
        FlightIcon: class FlightIcon { },
        coordinateConverter: { fromHexToGame: (h: Any) => ({ x: h.q, y: h.r }) },
        combatLog: { groupByShipAndWeapon: (orders: Any[]) => orders.map((o) => [o]) },
        weaponManager: {
            getAllHexTargetedBallistics: () => gamedata.ships.flatMap((s: Any) => (s.fireOrders ?? []).filter((f: Any) => f.targetid === -1)
                .map((f: Any) => ({ id: f.id, fireOrder: f, shooter: s, weapon: s.systems.find((x: Any) => x.id === f.weaponid) }))),
            getAllFireOrders: (s: Any) => s.fireOrders ?? [],
            buildDamageIndex: () => ({}),
            shipHasFiringOrder: () => false,
            isResolvedFireOrder: (fo: Any) => fo.rolled > 0,
            isTerrainReturnDamage: () => false
        },
        shipManager: {
            isDetected: () => true,
            movement: { isAnyJumpVortex: () => false, getLastCommitedMove: () => null },
            systems: {
                getSystem: (s: Any, wid: unknown) => (s.systems ?? []).find((x: Any) => x.id == wid) ?? null,
                getSystemByName: () => null
            },
            getTurnDestroyed: () => null,
            isDestroyed: () => false,
            shouldBeHidden: (s: Any) => !!s.hidden,
            hasJumpedNotDestroyed: () => false
        },
        damageManager: { getTurnDestroyed: () => null }
    };
}

const mv = (q: number, r: number) => ({ id: q * 10 + r, type: 'move', turn: TURN, facing: 0, heading: 0, position: { q, r }, value: null });
const fo = (props: Record<string, unknown>) => ({ turn: TURN, type: 'normal', firingMode: 1, rolled: 1, shots: 0, shotshit: 0, damageclass: '', ...props });
const ram = (id: number) => ({ id, name: 'RammingAttack' });

/** Two units struck by the storm (one of them hidden), dust on both, one Defensive and one Anti-Fighter web, a laser. */
function fleet(opts: { grouped: boolean; hideUnit2?: boolean }) {
    const g = opts.grouped;
    return [
        { id: 1, pointCost: 100, movement: [mv(1, 1)], systems: [ram(10), { id: 11, name: 'Laser' }],
            fireOrders: [
                ...(g ? [fo({ id: 701, targetid: 1, weaponid: 10, damageclass: 'EMStorm' })] : []),
                fo({ id: 706, targetid: 2, weaponid: 11, shots: 1, shotshit: 1 })
            ] },
        { id: 2, pointCost: 200, hidden: !!opts.hideUnit2, movement: [mv(2, 2)], systems: [ram(20)],
            fireOrders: g ? [fo({ id: 702, targetid: 2, weaponid: 20, damageclass: 'EMStorm' })] : [] },
        { id: 3, pointCost: 0, movement: [mv(0, 0)], systems: [ram(30)],
            fireOrders: g ? [fo({ id: 703, type: 'prefiring', targetid: 1, weaponid: 30, damageclass: 'DustCollision', shots: 1, shotshit: 1 }),
                fo({ id: 704, type: 'prefiring', targetid: 2, weaponid: 30, damageclass: 'DustCollision', shots: 1, shotshit: 1 })] : [] },
        { id: 4, pointCost: 300, movement: [mv(4, 4)], systems: [{ id: 40, name: 'PakmaraPlasmaWeb' }],
            fireOrders: [
                ...(g ? [fo({ id: 705, targetid: -1, weaponid: 40, firingMode: 1, x: 2, y: 2, shotshit: 1 })] : []),
                fo({ id: 707, targetid: -1, weaponid: 40, firingMode: 2, x: 3, y: 3, shotshit: 1 })
            ] }
    ];
}

function icons(ships: Any[]) {
    const map = new Map<number, Any>();
    for (const ship of ships) {
        const last = ship.movement[ship.movement.length - 1];
        map.set(ship.id, { id: ship.id, shipId: ship.id, ship, preFireMovements: [], getEndMovementOnTurn: () => last, getLastMovementOnTurn: () => last,
            setPosition: () => undefined, setFacing: () => undefined, setHeading: () => undefined, hide: () => undefined, show: () => undefined,
            hideFighters: () => undefined, setLostSections: () => undefined });
    }
    return { getByShip: (ship: Any) => map.get(ship.id) };
}

let loaded = false;
function build(opts: { grouped: boolean; hideUnit2?: boolean }) {
    const log: Any[] = [];
    Object.assign(w, stubs(log));
    if (!loaded) {
        w.Animation = function BrowserAnimation() { /* the browser's built-in, replaced by the game's on load */ };
        loadPortedFiles(FILES, window);
        loaded = true;
    }
    w.gamedata.ships = fleet(opts);
    const replay = new w.ReplayAnimationStrategy(w.gamedata, icons(w.gamedata.ships), { id: 'scene' }, w.ReplayAnimationStrategy.type.INFORMATIVE);
    replay.activate();
    return { log, replay };
}

const entries = (log: Any[], kind: string) => log.filter((e) => e[0] === kind);

// The first moment any unit moves: its camera pan, or its move.
const firstMoveTime = (log: Any[]) => Math.min(...log.filter((e) => e[0] === 'camera' || e[0] === 'moveStart').map((e) => (e[0] === 'camera' ? e[1] : e[2])));

describe('replay grouped pass', () => {
    it('logs each kind once, in order, at distinct times', () => {
        const { log } = build({ grouped: true });
        const grouped = entries(log, 'logGrouped');
        expect(grouped.map((e) => [e[1], e[2]])).toEqual([
            ['EMStorm', [[701], [702]]],
            ['Dust', [[703], [704]]],
            ['PlasmaWebDefensive', [[705]]]
        ]);
        const times = grouped.map((e) => e[3]);
        expect(times[1]).toBeGreaterThan(times[0]);
        expect(times[2]).toBeGreaterThan(times[1]);
    });

    it('plays the EM Storm at the start of the turn, before any unit moves (the storm strikes "at the start of each turn")', () => {
        const { log, replay } = build({ grouped: true });
        const storm = entries(log, 'logGrouped').find((e) => e[1] === 'EMStorm');
        expect(storm[3]).toBeGreaterThanOrEqual(replay.movementPhaseStartTime);
        expect(storm[3]).toBeLessThan(firstMoveTime(log));
    });

    it('opens the firing section with Dust and the Defensive web, after movement', () => {
        const { log, replay } = build({ grouped: true });
        for (const key of ['Dust', 'PlasmaWebDefensive']) {
            expect(entries(log, 'logGrouped').find((e) => e[1] === key)[3], key).toBeGreaterThan(replay.firingPhaseStartTime);
        }
        expect(replay.firingPhaseStartTime).toBeGreaterThan(firstMoveTime(log));
    });

    it('flashes every visible unit the storm struck, at once, before movement, where each stood at the turn start, with no camera move', () => {
        const { log, replay } = build({ grouped: true });
        const flashes = entries(log, 'explosion');
        expect(flashes.map((e) => [e[1], e[3].x])).toEqual([['emp', 1000], ['emp', 2000]]);
        expect(new Set(flashes.map((e) => e[2]))).toEqual(new Set([replay.movementPhaseStartTime]));
        expect(flashes[0][2]).toBeLessThan(firstMoveTime(log));
        expect(entries(log, 'camera').every((e) => e[1] >= firstMoveTime(log))).toBe(true);
    });

    it('gives a hidden unit no flash, but keeps its row in the log', () => {
        const { log } = build({ grouped: true, hideUnit2: true });
        expect(entries(log, 'explosion').map((e) => e[3].x)).toEqual([1000]);
        expect(entries(log, 'logGrouped')[0][2]).toEqual([[701], [702]]);
    });

    it('plays the dust hits on every unit at one time, without camera or log of their own', () => {
        const { log } = build({ grouped: true });
        const dust = entries(log, 'awf').filter((e) => e[6].length === 2 && e[6].includes(703));
        expect(dust.map((e) => e[1])).toEqual([1, 2]);
        expect(new Set(dust.map((e) => e[2])).size).toBe(1);
        expect(dust.every((e) => e[3] === true && e[4] === true && e[5] === true)).toBe(true);
    });

    it('plays each Defensive web shot once, without camera or log of its own; Anti-Fighter webs stay in the normal pass', () => {
        const { log } = build({ grouped: true });
        const hex = entries(log, 'hex');
        expect(hex.filter((e) => e[2].includes(705))).toEqual([['hex', expect.any(Number), [705], { skipCamera: true, skipLog: true }]]);
        expect(hex.filter((e) => e[2].includes(707)).map((e) => e[3])).toEqual([null]);
    });

    it('keeps the claimed orders out of the normal passes', () => {
        const { log } = build({ grouped: true });
        const normal = entries(log, 'awf').filter((e) => !(e[4] && e[5]));
        for (const e of normal) {
            for (const id of [701, 702, 703, 704, 705]) expect(e[6], `ship ${e[1]} prefire=${e[3]}`).not.toContain(id);
            expect(e[6]).toContain(706);
        }
        expect(normal.length).toBeGreaterThan(0);
    });

    it('adds nothing, and no time, to a turn without grouped orders', () => {
        const { log, replay } = build({ grouped: false });
        expect(entries(log, 'logGrouped')).toEqual([]);
        expect(entries(log, 'explosion')).toEqual([]);
        expect(firstMoveTime(log)).toBe(replay.movementPhaseStartTime);
        const firstFire = entries(log, 'awf')[0];
        expect(firstFire[2]).toBe(replay.firingPhaseStartTime);
    });
});
