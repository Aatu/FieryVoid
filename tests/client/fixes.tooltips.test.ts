/**
 * ts-client-fixes, shipTooltipFireMenu.js: the per-carrier custom combat category cap (Hunter-Killers) counted a queued
 * dock order with count 0 as a whole flight (o.count || f.flightSize || 1) - in both the per-flight Dock helper
 * (findEligibleCarriersForDock) and the carrier's Recover helper (findEligibleFlightsForDocking). The server refuses a
 * count-0 order (HangarOps::canShipReceive, "invalid count"), so it lands nothing and now costs nothing, as the
 * custom-fighter cap already counted it. As the other fixes.* tests: the TS answers as the UNPATCHED legacy where it
 * worked, as intended where it was wrong, and as the patched legacy (support/legacyFixes.ts) everywhere.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createShipTooltipMenu } from '../../source/public/client-ts/UI/shipTooltipMenu';
import { createShipTooltipFireMenu, publishShipTooltipFireMenuGlobals } from '../../source/public/client-ts/UI/shipTooltipFireMenu';
import { createHangarShared } from '../../source/public/client-ts/hangarShared';
import { createLegacyWorld } from './support/legacyWorld';
import { outcome } from './support/plain';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const w = window as Any;
const KEYS = ['gamedata', 'shipManager', 'HangarShared', 'officers', 'ShipTooltipMenu', 'ShipTooltipFireMenu',
    'findEligibleCarriersForDock', 'findEligibleFlightsForDocking', 'hangarBoxesPerCraftFromUnitSize', 'hangarBoxesPerCraftForEntry',
    'flightRegeneratesWhileDocked', 'flightFullRosterCount', 'hangarBoxesForQueuedCraft', 'hangarUsedBoxesOnBay'];
const saved = new Map(KEYS.map((k) => [k, Object.getOwnPropertyDescriptor(w, k)]));
afterEach(() => {
    for (const k of KEYS) { const d = saved.get(k); if (d) Object.defineProperty(w, k, d); else delete w[k]; }
});

const at = { position: { q: 0, r: 0 }, heading: 0, facing: 0, speed: 4 };
const hkFlight = (id: number) => ({
    id, name: 'HK ' + id, flight: true, phpclass: 'HunterKiller', hangarRequired: 'Hunter-Killers', unitSize: 1, flightSize: 6,
    freethrust: 4, team: 1, systems: Array.from({ length: 6 }, (_, i) => ({ id: id * 100 + i, name: 'fighter', fighter: true }))
});

/** A carrier declaring 9 Hunter-Killers, one roomy HK bay, and flight 11's queued dock of `count` craft. */
interface Redline { flightSpeed: number; bonus: number; mayLand: boolean }
function fixture(count: Any, redline?: Redline) {
    const carrier = {
        id: 1, name: 'Carrier', team: 1, fighters: { 'Hunter-Killers': 9 },
        systems: [{ id: 50, name: 'hangar', hangarType: 'Hunter-Killers', maxhealth: 30, output: 30, launchedThisTurn: 0, landedThisTurn: 0,
            hangarUsage: [], pendingDockOrders: [{ flightId: 11, count }] }]
    };
    const ships = [carrier, hkFlight(10), hkFlight(11)];
    const globals: Record<string, unknown> = {
        gamedata: { ships, turn: 3, getShip: (id: Any) => ships.find((s) => s.id == id) ?? null, isMyorMyTeamShip: (s: Any) => s.team === 1 },
        shipManager: {
            isDestroyed: () => false,
            movement: { getLastCommitedMove: (s: Any) => (redline && s.id === 10 ? { ...at, speed: redline.flightSpeed } : at), isRolling: () => false, isPivoting: () => 'no', isHalfPhased: () => false },
            systems: { isDestroyed: () => false },
            criticals: { isCutOffFighter: () => false }
        },
        HangarShared: createHangarShared()
    };
    if (redline) globals.officers = { redlineThrustBonus: () => redline.bonus, mayRedlineLand: () => redline.mayLand };
    return { ships, globals };
}

const FILES = ['client/UI/shipTooltipMenu.js', 'client/UI/shipTooltipFireMenu.js'];
/** Flight 10's dock offer (total craft) and the carrier's recover offer for flight 10 (single bay / combined fit). */
function ask(W: Any, ships: Any[]) {
    return {
        dock: outcome(() => W.findEligibleCarriersForDock(ships[1]).map((c: Any) => [c.ship.id, c.totalCapacity])),
        recover: outcome(() => W.findEligibleFlightsForDocking(ships[0]).filter((e: Any) => e.flight.id === 10)
            .map((e: Any) => [e.hangars.length, e.combinedFit]))
    };
}
function answers(count: Any, redline?: Redline, q: (W: Any, ships: Any[]) => unknown = ask) {
    const raw = (() => { const { ships, globals } = fixture(count, redline); return q(createLegacyWorld(FILES, globals, true), ships); })();
    const patched = (() => { const { ships, globals } = fixture(count, redline); return q(createLegacyWorld(FILES, globals), ships); })();
    const { ships, globals } = fixture(count, redline);
    for (const k of KEYS) delete w[k];
    Object.assign(w, globals);
    w.ShipTooltipMenu = createShipTooltipMenu();
    w.ShipTooltipFireMenu = createShipTooltipFireMenu(w.ShipTooltipMenu, window);
    publishShipTooltipFireMenuGlobals(window);
    return { raw, patched, ts: q(w, ships) };
}

/** Flight 10 as the Dock dialog sees the carrier and the Recover dialog sees the flight: redline excess, bays. */
function askRedline(W: Any, ships: Any[]) {
    return {
        dock: outcome(() => W.findEligibleCarriersForDock(ships[1]).map((c: Any) => [c.ship.id, c.redlineExcess])),
        recover: outcome(() => W.findEligibleFlightsForDocking(ships[0]).filter((e: Any) => e.flight.id === 10)
            .map((e: Any) => [e.hangars.length, e.redlineExcess]))
    };
}

describe('shipTooltipFireMenu custom combat category cap', () => {
    it('a queued count-0 dock costs nothing (raw legacy charged a whole flight of 6 against the cap of 9)', () => {
        for (const count of [0, undefined]) {
            const { raw, patched, ts } = answers(count);
            expect(ts, String(count)).toEqual({ dock: outcome(() => [[1, 9]]), recover: outcome(() => [[1, true]]) });
            expect(patched).toEqual(ts);
            expect(raw).toEqual({ dock: outcome(() => [[1, 3]]), recover: outcome(() => []) });
        }
    });

    it('a queued order with craft counts them, as raw legacy', () => {
        for (const count of [2, '2', 6]) {
            const { raw, patched, ts } = answers(count);
            expect(patched, String(count)).toEqual(ts);
            expect(raw, String(count)).toEqual(ts);
        }
        expect(answers(2).ts).toEqual({ dock: outcome(() => [[1, 7]]), recover: outcome(() => [[1, true]]) });
        expect(answers(6).ts).toEqual({ dock: outcome(() => [[1, 3]]), recover: outcome(() => []) });
    });
});

describe('findEligibleFlightsForDocking: a Redline Pilot\'s landing (Recover), as findEligibleCarriersForDock and the server', () => {
    it('beyond the thrust: offered with its excess when he may land (raw legacy never offered it), refused otherwise', () => {
        //Carrier speed 4, flight speed 10, thrust 4 (+1 afterburners): 1 or 2 beyond.
        for (const bonus of [0, 1]) {
            const may = answers(2, { flightSpeed: 10, bonus, mayLand: true }, askRedline);
            const excess = 2 - bonus;
            expect(may.ts).toEqual({ dock: outcome(() => [[1, excess]]), recover: outcome(() => [[1, excess]]) });
            expect(may.patched).toEqual(may.ts);
            expect(may.raw).toEqual({ dock: outcome(() => [[1, excess]]), recover: outcome(() => []) });
            const mayNot = answers(2, { flightSpeed: 10, bonus, mayLand: false }, askRedline);
            expect(mayNot.ts).toEqual({ dock: outcome(() => []), recover: outcome(() => []) });
            expect(mayNot.patched).toEqual(mayNot.ts);
            expect(mayNot.raw).toEqual(mayNot.ts);
        }
    });

    it('within the thrust: the same flights as raw legacy, with no excess', () => {
        for (const flightSpeed of [0, 4, 8]) {
            for (const mayLand of [true, false]) {
                const r = answers(2, { flightSpeed, bonus: 0, mayLand }, askRedline);
                expect(r.ts).toEqual({ dock: outcome(() => [[1, 0]]), recover: outcome(() => [[1, 0]]) });
                expect(r.patched).toEqual(r.ts);
                expect(r.raw).toEqual({ dock: outcome(() => [[1, 0]]), recover: outcome(() => [[1, undefined]]) });
            }
        }
    });
});
