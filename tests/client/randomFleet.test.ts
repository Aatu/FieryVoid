/**
 * TS-only (Pick Random Fleet, plans/RANDOM_FLEET_DESIGN.md - the user, 2026-12-12): the lobby's button that tops up the selected
 * slot's fleet with the units FleetComposer picks (randomFleet.php). There is no legacy twin, so nothing to compare with.
 *
 * - randomFleetRequest: what the page asks the server for - the points LEFT (the buy panel's cap less fleetCost, so the mines'
 *   fleet premium counts; -1 for no limit, the server then composes 3,500) and the selected slot's units, each as one unit's cost
 *   and a bulk row's count.
 * - buyComposedUnit: one composed unit bought from the Store's own blueprint as doBuyShip would buy it - name, flight size, the
 *   half load of missiles (a magazine's enhancement row, or every rack's rounds) - refused when the blueprint is missing or the
 *   points no longer allow it.
 * - randomFleetOffered: the button shows only with a loaded faction in the Store and a slot the viewer may still buy for.
 *
 * gamelobby.ts runs for real on the jsdom window; playerManager, confirm.defaultShipName and the fleet-row builder (updateFleet,
 * replaced by a recorder) are stubs.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { loadJQuery } from './support/pageGlobals';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const ME = 5;
const FACTION = 'Earth Alliance';

function hyperion(): Any {
    return { phpclass: 'Hyperion', shipClass: 'Hyperion Heavy Cruiser', faction: FACTION, pointCost: 705, flight: false, shipSizeClass: 3,
        enhancementOptions: [['ELITE_CREW', 'Elite Crew', 0, 1, 70, 0]], pointCostEnh: 0, pointCostEnh2: 0, systems: { 1: { id: 1, name: 'reactor' } } };
}
function launcher(id: number): Any {
    return { id, name: 'FighterMissileRack', firingModes: { 1: 'FB', 2: 'FY' }, missileArray: { 1: { amount: 0, cost: 8 }, 2: { amount: 0, cost: 4 } } };
}
function rackFlight(): Any {
    const systems: Any = {};
    for (let c = 1; c <= 6; c++) systems[c] = { id: c, name: 'fighter', systems: { 1: launcher(100 + c), 2: { id: 200 + c, name: 'gun' } } };
    return { phpclass: 'AtlasStarfury', shipClass: 'Atlas Starfury', faction: FACTION, pointCost: 300, flight: true, flightSize: 1, shipSizeClass: -1,
        enhancementOptions: [], pointCostEnh: 0, pointCostEnh2: 0, systems };
}
function magazineFlight(): Any {
    const systems: Any = {};
    for (let c = 1; c <= 6; c++) systems[c] = { id: c, name: 'fighter', systems: { 1: { id: 200 + c, name: 'gun' } } };
    return { phpclass: 'HighTemplarAM', shipClass: 'High Templar', faction: FACTION, pointCost: 240, flight: true, flightSize: 1, shipSizeClass: -1,
        enhancementOptions: [['AMMO_FY', 'Dogfight missile', 0, 4, 4, 0, true], ['AMMO_FB', 'Basic missile', 0, 2, 6, 0, true]],
        pointCostEnh: 0, pointCostEnh2: 0, systems };
}

interface World { gd: Any; bought: Any[]; slots: Record<number, Any> }

function setUp(opts: { points?: number; builderMax?: number | null; lastphase?: number; playerid?: number; storeState?: string | null } = {}): World {
    loadJQuery();
    const w = window as Any;
    w.$ = w.jQuery;
    document.body.innerHTML = '<input type="text" id="isdFilter" value="">'
        + '<input type="checkbox" id="reinforcementModeToggle" hidden>'
        + '<div id="store">' + (opts.storeState === null ? '' : `<div class="lb-store-faction" data-faction="${FACTION}" data-state="${opts.storeState ?? 'loaded'}"></div>`) + '</div>'
        + '<button type="button" id="lbRandomFleet" hidden>Pick Random Fleet</button>';
    const slots: Record<number, Any> = {
        1: { slot: 1, playerid: opts.playerid ?? ME, points: opts.points ?? 3500, lastphase: opts.lastphase ?? -3 },
        2: { slot: 2, playerid: 9, points: 3500, lastphase: -3 }
    };
    w.playerManager = { getSlotById: (id: Any) => slots[id] ?? null };
    let n = 0;
    w.confirm = { defaultShipName: (ship: Any) => ship.shipClass + ' #' + (++n) };
    loadPortedFiles(['client/gamelobby.js'], window);
    const gd = w.gamedata;
    gd.thisplayer = ME;
    gd.selectedSlot = 1;
    gd.rules = {};
    gd.slots = slots;
    gd.builderMaxPoints = opts.builderMax ?? null;
    gd.storeFaction = FACTION;
    gd.allShips = { [FACTION]: [hyperion(), rackFlight(), magazineFlight()] };
    gd.ships = [];
    const bought: Any[] = [];
    gd.updateFleet = (ship: Any) => { ship.slot = gd.selectedSlot; bought.push(ship); gd.ships.push(ship); };
    return { gd, bought, slots };
}

describe('Pick Random Fleet (TS-only)', () => {
    beforeEach(() => { document.body.innerHTML = ''; });

    describe('buyComposedUnit', () => {
        it('buys a ship from the Store blueprint', () => {
            const { gd, bought } = setUp();
            expect(gd.buyComposedUnit({ phpclass: 'Hyperion', name: 'Hyperion Heavy Cruiser 1', flightSize: null, pointCost: 705, ordnance: null })).toBe(true);
            expect(bought).toHaveLength(1);
            expect(bought[0].name).toBe('Hyperion Heavy Cruiser #1');
            expect(bought[0].pointCost).toBe(705);
            expect(bought[0].userid).toBe(ME);
            expect(bought[0].reinforcement).toBe(false);
            expect(bought[0].enhancementOptions[0][2]).toBe(0);
        });

        it('loads a magazine flight', () => {
            const { gd, bought } = setUp();
            const ok = gd.buyComposedUnit({ phpclass: 'HighTemplarAM', name: 'x', flightSize: 6, pointCost: 240,
                ordnance: { kind: 'magazine', enh: 'AMMO_FB', count: 1, price: 36 } });
            expect(ok).toBe(true);
            const ship = bought[0];
            expect(ship.flightSize).toBe(6);
            expect(ship.enhancementOptions.find((r: Any) => r[0] === 'AMMO_FB')[2]).toBe(1);
            expect(ship.enhancementOptions.find((r: Any) => r[0] === 'AMMO_FY')[2]).toBe(0);
            expect(ship.pointCostEnh).toBe(36);
            expect(ship.pointCost).toBe(240 + 36);
        });

        it('loads every rack of the flight', () => {
            const { gd, bought } = setUp();
            const ok = gd.buyComposedUnit({ phpclass: 'AtlasStarfury', name: 'x', flightSize: 6, pointCost: 300,
                ordnance: { kind: 'rack', name: 'FB', mode: 1, amount: 2, launchers: 1, price: 96 } });
            expect(ok).toBe(true);
            const ship = bought[0];
            for (let c = 1; c <= 6; c++) {
                expect(ship.systems[c].systems[1].missileArray[1].amount).toBe(2);
                expect(ship.systems[c].systems[1].missileArray[2].amount).toBe(0);
            }
            expect(ship.pointCost).toBe(300 + 96);
            expect(ship.pointCostEnh2).toBe(0);
            // the blueprint itself is untouched (getShipByType's deep copies)
            expect(gd.allShips[FACTION][1].systems[1].systems[1].missileArray[1].amount).toBe(0);
        });

        it('refuses a unit with no blueprint, or one the points no longer allow', () => {
            const { gd, bought } = setUp({ points: 600 });
            expect(gd.buyComposedUnit({ phpclass: 'NoSuchClass', name: 'x', flightSize: null, pointCost: 100, ordnance: null })).toBe(false);
            expect(gd.buyComposedUnit({ phpclass: 'Hyperion', name: 'x', flightSize: null, pointCost: 705, ordnance: null })).toBe(false);
            expect(bought).toHaveLength(0);
        });
    });

    describe('randomFleetRequest', () => {
        it('limited: the points left and the selected slot only', () => {
            const { gd } = setUp();
            gd.ships = [
                { id: 1, slot: 1, phpclass: 'Hyperion', flight: false, pointCost: 800 },
                { id: 2, slot: 1, phpclass: 'AtlasStarfury', flight: true, flightSize: 4, pointCost: 400 },
                { id: 3, slot: 2, phpclass: 'Hyperion', flight: false, pointCost: 705 }
            ];
            const req = gd.randomFleetRequest();
            expect(req.left).toBe(3500 - 1200);
            expect(req.faction).toBe(FACTION);
            expect(req.slotid).toBe(1);
            expect(req.bought).toEqual([
                { phpclass: 'Hyperion', flightSize: null, count: 1, cost: 800 },
                { phpclass: 'AtlasStarfury', flightSize: 4, count: 1, cost: 400 }
            ]);
            expect(req.isd).toBe(null);
        });

        it('unlimited: left is -1', () => {
            const { gd } = setUp({ points: -1 });
            gd.ships = [{ id: 1, slot: 1, phpclass: 'Hyperion', flight: false, pointCost: 800 }];
            expect(gd.randomFleetRequest().left).toBe(-1);
        });

        it('Fleet Builder cap: the typed cap less what is spent', () => {
            const { gd } = setUp({ points: -1, builderMax: 2000 });
            gd.ships = [{ id: 1, slot: 1, phpclass: 'Hyperion', flight: false, pointCost: 500 }];
            expect(gd.randomFleetRequest().left).toBe(1500);
        });

        it('mine premium: counted in the points left', () => {
            const { gd } = setUp();
            gd.ships = [{ id: 1, slot: 1, phpclass: 'proxMineP1', mine: true, mineType: 'P', bulkBuy: 5, flight: false, pointCost: 10 }];
            const req = gd.randomFleetRequest();
            expect(req.left).toBe(3500 - 150);
            expect(req.bought).toEqual([{ phpclass: 'proxMineP1', flightSize: null, count: 5, cost: 10 }]);
        });

        it('reads the Store ISD box', () => {
            const { gd } = setUp();
            (document.getElementById('isdFilter') as HTMLInputElement).value = '2245';
            expect(gd.randomFleetRequest().isd).toBe(2245);
        });
    });

    describe('randomFleetOffered', () => {
        it('with a loaded faction and an own, unreadied slot', () => {
            const { gd } = setUp();
            expect(gd.randomFleetOffered()).toBe(true);
            gd.refreshRandomFleetButton();
            expect((document.getElementById('lbRandomFleet') as HTMLButtonElement).hidden).toBe(false);
        });
        it('not without a faction', () => {
            const { gd } = setUp();
            gd.storeFaction = null;
            expect(gd.randomFleetOffered()).toBe(false);
            gd.refreshRandomFleetButton();
            expect((document.getElementById('lbRandomFleet') as HTMLButtonElement).hidden).toBe(true);
        });
        it('not while the faction is still loading', () => {
            expect(setUp({ storeState: 'loading' }).gd.randomFleetOffered()).toBe(false);
        });
        it('not on a readied slot', () => {
            expect(setUp({ lastphase: -2 }).gd.randomFleetOffered()).toBe(false);
        });
        it("not on someone else's slot", () => {
            expect(setUp({ playerid: 9 }).gd.randomFleetOffered()).toBe(false);
        });
        it('not with no slot selected', () => {
            const { gd } = setUp();
            gd.selectedSlot = null;
            expect(gd.randomFleetOffered()).toBe(false);
        });
        //plan 10.17: FleetComposer never composes Civilians (AIConfig::NEVER_COMPOSED_FACTIONS)
        it('not for a faction FleetComposer never composes (Civilians)', () => {
            const { gd } = setUp();
            expect(gd.NEVER_COMPOSED_FACTIONS).toEqual(['Civilians', 'Nexus Support Units']); //(Nexus Support Units: ruling R5, 2026-12-20)
            document.querySelector('.lb-store-faction')!.setAttribute('data-faction', 'Civilians');
            gd.storeFaction = 'Civilians';
            expect(gd.randomFleetOffered()).toBe(false);
        });
        it('not for the players\' own ship variants: FleetComposer knows no such faction', () => {
            const { gd } = setUp();
            document.querySelector('.lb-store-faction')!.setAttribute('data-faction', 'Ship Variants');
            gd.storeFaction = 'Ship Variants';
            expect(gd.randomFleetOffered()).toBe(true); //only the pool's name decides
            window.variantBlueprints = { pool: 'Ship Variants', buyable: {}, inGame: {} };
            try { expect(gd.randomFleetOffered()).toBe(false); } finally { delete window.variantBlueprints; }
        });
        it('not for Nexus Support Units either (ruling R5: as the Civilians)', () => {
            const { gd } = setUp();
            document.querySelector('.lb-store-faction')!.setAttribute('data-faction', 'Nexus Support Units');
            gd.storeFaction = 'Nexus Support Units';
            expect(gd.randomFleetOffered()).toBe(false);
        });
    });

    //plan 10.17: the Ready on an empty CPU slot whose Store faction is Civilians is refused with the server's text, never composed
    describe('offerAutoCompose (never composed)', () => {
        function offer(faction: string): { errors: string[]; confirms: number; composed: number } {
            const { gd, slots } = setUp();
            const w = window as Any;
            const seen = { errors: [] as string[], confirms: 0, composed: 0 };
            w.confirm.error = (text: string) => { seen.errors.push(text); };
            w.confirm.confirm = () => { seen.confirms++; };
            gd.cpuFactions = ['Earth Alliance', 'Civilians'];
            gd.storeFaction = faction;
            gd.autoComposeCpuSlots = () => { seen.composed++; };
            gd.offerAutoCompose(slots[2]);
            return seen;
        }
        it('Civilians: refused with the exact text, no compose offered', () => {
            const seen = offer('Civilians');
            expect(seen.errors).toEqual(['This CPU player has no fleet yet. Civilians fleets are never auto-composed - buy this fleet by hand.']);
            expect(seen.confirms).toBe(0);
            expect(seen.composed).toBe(0);
        });
        it('another CPU faction: offered as before', () => {
            const seen = offer('Earth Alliance');
            expect(seen.errors).toEqual([]);
            expect(seen.confirms).toBe(1);
        });
    });
});
