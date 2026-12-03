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
function fixture(count: Any) {
    const carrier = {
        id: 1, name: 'Carrier', team: 1, fighters: { 'Hunter-Killers': 9 },
        systems: [{ id: 50, name: 'hangar', hangarType: 'Hunter-Killers', maxhealth: 30, output: 30, launchedThisTurn: 0, landedThisTurn: 0,
            hangarUsage: [], pendingDockOrders: [{ flightId: 11, count }] }]
    };
    const ships = [carrier, hkFlight(10), hkFlight(11)];
    const globals = {
        gamedata: { ships, turn: 3, getShip: (id: Any) => ships.find((s) => s.id == id) ?? null, isMyorMyTeamShip: (s: Any) => s.team === 1 },
        shipManager: {
            isDestroyed: () => false,
            movement: { getLastCommitedMove: () => at, isRolling: () => false, isPivoting: () => 'no', isHalfPhased: () => false },
            systems: { isDestroyed: () => false },
            criticals: { isCutOffFighter: () => false }
        },
        HangarShared: createHangarShared()
    };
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
function answers(count: Any) {
    const raw = (() => { const { ships, globals } = fixture(count); return ask(createLegacyWorld(FILES, globals, true), ships); })();
    const patched = (() => { const { ships, globals } = fixture(count); return ask(createLegacyWorld(FILES, globals), ships); })();
    const { ships, globals } = fixture(count);
    for (const k of KEYS) delete w[k];
    Object.assign(w, globals);
    w.ShipTooltipMenu = createShipTooltipMenu();
    w.ShipTooltipFireMenu = createShipTooltipFireMenu(w.ShipTooltipMenu, window);
    publishShipTooltipFireMenuGlobals(window);
    return { raw, patched, ts: ask(w, ships) };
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
