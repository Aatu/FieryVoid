/**
 * A commit the server refuses (game 8165: "Orders refused: ... reactor deficit") saved nothing, yet the page stayed on
 * "WAITING FOR TURN..." and the player had to reload. Now submitGamedata calls gamedata.returnToOrders after showing the
 * error: the phase's screen comes back on the ships as the player left them (movement reloads the page, its screen applies
 * forced moves). Re-opening Initial Orders on the same ships must not copy last turn's power a second time: the copy runs
 * once per set of ships from the server (gamedata.lastTurnPowerCopied, cleared by setShipsFromJson).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGamedata } from '../../source/public/client-ts/gamedata';
import { createInitialPhaseStrategy } from '../../source/public/client-ts/renderer/phaseStrategy/InitialPhaseStrategy';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const w = window as Any;
const KEYS = ['gamedata', 'webglScene', 'shipManager', 'PhaseStrategy', 'JumpEngine', 'IdleAnimationStrategy', 'infowindow', 'combatLog', 'fleetListManager', 'Ship'];
const saved = Object.fromEntries(KEYS.map((k) => [k, w[k]]));
afterEach(() => { for (const k of KEYS) { if (saved[k] === undefined) delete w[k]; else w[k] = saved[k]; } vi.restoreAllMocks(); });

describe('gamedata.returnToOrders', () => {
    function world(over: Any) {
        const gd = createGamedata() as Any;
        Object.assign(gd, { waiting: true, replay: false, gamephase: 1 }, over);
        const received: Any[] = [];
        w.gamedata = gd;
        w.webglScene = { receiveGamedata: (g: Any) => received.push({ waiting: g.waiting }) };
        return { gd, received };
    }

    it('Initial Orders (and the other phases but movement): waiting ends and the phase screen is asked for again', () => {
        for (const phase of [1, -1, 5, 3]) {
            const { gd, received } = world({ gamephase: phase });
            gd.returnToOrders();
            expect(gd.waiting, 'phase ' + phase).toBe(false);
            expect(received, 'phase ' + phase).toEqual([{ waiting: false }]);
        }
    });

    it('not waiting, or a replay: nothing happens', () => {
        for (const over of [{ waiting: false }, { replay: true }]) {
            const { gd, received } = world(over);
            gd.returnToOrders();
            expect(received).toEqual([]);
            expect(gd.waiting).toBe(over.waiting ?? true);
        }
    });

    it('movement reloads the page instead', () => {
        const reload = vi.fn();
        vi.spyOn(window, 'location', 'get').mockReturnValue({ reload } as Any);
        const { gd, received } = world({ gamephase: 2 });
        gd.returnToOrders();
        expect(reload).toHaveBeenCalledTimes(1);
        expect(received).toEqual([]);
    });
});

describe('InitialPhaseStrategy.activate: last turn\'s power is copied once per set of ships', () => {
    function strategy() {
        const Base = function () { } as Any;
        Base.prototype.activate = function () { };
        w.PhaseStrategy = Base;
        w.IdleAnimationStrategy = function () { };
        w.infowindow = { informPhase: () => { } };
        w.combatLog = { showCurrent: () => { } };
        w.fleetListManager = { updateFleetList: () => { } };
        delete w.JumpEngine;
        const copies = { n: 0 };
        w.shipManager = { power: { repeatLastTurnPower: () => { copies.n++; } } };
        const S = createInitialPhaseStrategy(Base) as Any;
        const self = Object.assign(Object.create(S.prototype), {
            changeAnimationStrategy: () => { }, selectFirstOwnShipOrActiveShip: () => { }, setPhaseHeader: () => { }
        });
        return { activate: (gd: Any) => S.prototype.activate.call(self, {}, {}, {}, gd, {}, {}), copies };
    }

    it('activated again on the same ships (a refused commit): no second copy; fresh ships: copied again', () => {
        const { activate, copies } = strategy();
        w.Ship = function (json: Any) { Object.assign(this, json); };
        const gd = createGamedata() as Any;
        gd.showCommitButton = () => { };
        w.gamedata = gd;
        gd.setShipsFromJson([{ id: 1 }]);
        activate(gd);
        expect(copies.n).toBe(1);
        activate(gd); // back from a refused commit
        expect(copies.n).toBe(1);
        gd.setShipsFromJson([{ id: 1 }]); // the server's next data
        activate(gd);
        expect(copies.n).toBe(2);
    });
});
