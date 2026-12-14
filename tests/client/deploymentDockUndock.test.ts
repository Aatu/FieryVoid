/**
 * TS-only (user 2026-12-12; TYPESCRIPT_CLIENT_LOG.md): three Deployment-phase hangar rules the legacy client
 * does not have, so there is no legacy side to compare with. hangar.compare.test.ts and
 * deployment.compare.test.ts normalise these differences away; this file is where they are tested.
 *
 * - unqueueDeployStartDock re-places an undocked flight on the nearest free hex BESIDE its carrier (the six
 *   neighbours first, then outward through its deployment zone), never on the carrier's own hex.
 * - carrierAcceptsFlightDeployDock: would the hex picker offer this carrier a DOCK for this flight?
 *   DeploymentPhaseStrategy opens the picker for a flight clicked onto a ship only when it says yes.
 * - shipHasUndockableDeployDocks: the carrier tooltip's "Hangar" button shows only while the carrier holds
 *   something the dialog can release.
 *
 * DeploymentDock runs for real (with the real HangarShared and hexagon.Offset); gamedata, shipManager and the
 * deployment-zone check are small stubs over one fleet, positions included, so a re-placement is seen by the
 * next occupancy probe exactly as in the game.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { loadPortedFiles } from '../../source/public/client-ts/publish';
import { Offset } from '../../source/public/client-ts/model/hexagon/Offset';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const HANGAR_FILE = 'client/hangarShared.js';
const DOCK_FILE = 'client/renderer/phaseStrategy/DeploymentDock.js';
const TURN = 3;

interface World {
    D: Any;
    ships: Any[];
    deploys: [Any, { q: number; r: number }][];
    probes: { hex: { q: number; r: number }; quiet: unknown }[];
}

/** Zone: a box of hexes, q and r both within [lo, hi] (the stand-in for the slot's deployment box). */
function boxZone(lo: number, hi: number) {
    return (hex: { q: number; r: number }) => hex.q >= lo && hex.q <= hi && hex.r >= lo && hex.r <= hi;
}

function setUp(ships: Any[], opts: { zone?: ((hex: { q: number; r: number }) => boolean) | null } = {}): World {
    const deploys: World['deploys'] = [];
    const probes: World['probes'] = [];
    const getShip = (id: unknown) => ships.find((s) => s && s.id == id) || null;
    const posOf = (s: Any) => (s.deploymove ? s.deploymove.position : s.position);
    const zone = opts.zone === undefined ? boxZone(0, 10) : opts.zone;
    const w = window as Any;
    w.gamedata = {
        turn: TURN,
        ships,
        isMyShip: (s: Any) => !!s && s.userid === 1,
        isTerrain: (size: number, uid: number) => size === 5 || uid === -5,
        getShip
    };
    w.shipManager = {
        getTurnPlaced: (s: Any) => s.placed ?? TURN,
        getTurnDeployed: (s: Any) => s.deployed ?? 1,
        isDestroyed: () => false,
        isArrivingReinforcement: (s: Any) => !!(s && s.arriving),
        getShipPosition: (s: Any) => { const p = posOf(s); return p ? new Offset(p) : p; },
        // The real one's skip rules for a unit inside a carrier, and its terrain-is-a-unit-in-the-hex listing.
        getShipsInSameHex: (_ship: Any, hex: Any, quiet: unknown) => {
            probes.push({ hex: { q: hex.q, r: hex.r }, quiet });
            return ships.filter((s) => s && !s.pendingDeployDock && !s.pendingLcvDeployDock && posOf(s) && posOf(s).q === hex.q && posOf(s).r === hex.r);
        },
        systems: { isDestroyed: () => false },
        movement: { deploy: (s: Any, p: Any) => { deploys.push([s.id, { q: p.q, r: p.r }]); s.deploymove = { position: { q: p.q, r: p.r } }; } }
    };
    w.hexagon = { Offset };
    if (zone) w.validateDeploymentPositionForShip = (_s: Any, hex: Any) => zone(hex);
    loadPortedFiles([HANGAR_FILE, DOCK_FILE], window);
    return { D: w.DeploymentDock, ships, deploys, probes };
}

const carrier = (extra: object = {}) => ({
    id: 1, name: 'Carrier', slot: 1, userid: 1, shipSizeClass: 3, position: { q: 5, r: 5 },
    systems: [{ id: 101, name: 'hangar', maxhealth: 12, hangarType: 'normal' }], ...extra
});
const flight = (id: number, extra: object = {}) => ({
    id, name: `Flight${id}`, flight: true, slot: 1, userid: 1, flightSize: 6, unitSize: 1, jinkinglimit: 8, position: { q: 20, r: 20 }, ...extra
});
const ship = (id: number, q: number, r: number, extra: object = {}) => ({ id, name: `Unit${id}`, slot: 1, userid: 1, shipSizeClass: 3, position: { q, r }, ...extra });

/** A carrier with flight 2 (and any others) queued in its hangar. */
function docked(flightIds: number[], carrierExtra: object = {}, flightExtra: object = {}) {
    const c: Any = carrier(carrierExtra);
    c.systems[0].pendingDeployStartOrders = flightIds.map((id) => ({ flightId: id }));
    const flights = flightIds.map((id) => flight(id, { pendingDeployDock: { carrierId: 1, hangarId: 101 }, ...flightExtra }));
    return [c, ...flights];
}

afterEach(() => {
    for (const name of ['HangarShared', 'DeploymentDock', 'gamedata', 'shipManager', 'hexagon', 'validateDeploymentPositionForShip',
        'refreshAllHangarTooltips', 'selectShipInDeploymentPhase', 'refreshDeploymentUIForDeployStart', 'refreshFiringHangarTooltips']) {
        delete (window as unknown as Record<string, unknown>)[name];
    }
});

// The six neighbours of the carrier's hex (5,5), in Offset's direction order (odd row).
const RING1 = new Offset(5, 5).getNeighbours().map((h) => ({ q: h.q, r: h.r }));

describe('unqueueDeployStartDock: an undocked flight lands beside its carrier', () => {
    it('takes the first free neighbour, never the carrier hex, and releases the queue', () => {
        const w = setUp(docked([2]));
        w.D.unqueueDeployStartDock(w.ships[1]);
        expect(RING1[0]).toEqual({ q: 6, r: 5 });
        expect(w.deploys).toEqual([[2, RING1[0]]]);
        expect(w.ships[1].pendingDeployDock).toBeUndefined();
        expect(w.ships[0].systems[0].pendingDeployStartOrders).toEqual([]);
        // every hex was a quiet probe: no "You cannot deploy on terrain." for a hex merely tested
        expect(w.probes.length).toBeGreaterThan(0);
        expect(w.probes.every((p) => p.quiet === true)).toBe(true);
        expect(w.probes.some((p) => p.hex.q === 5 && p.hex.r === 5)).toBe(false);
    });

    it('skips a neighbour holding a ship or terrain, but not one holding only a mine', () => {
        const ships = [...docked([2]), ship(10, RING1[0]!.q, RING1[0]!.r), ship(11, RING1[1]!.q, RING1[1]!.r, { shipSizeClass: 5, userid: -5 }),
            ship(12, RING1[2]!.q, RING1[2]!.r, { mine: true })];
        const w = setUp(ships);
        w.D.unqueueDeployStartDock(w.ships[1]);
        expect(w.deploys).toEqual([[2, RING1[2]]]);
    });

    it('does not count the flight itself, standing where it was placed before docking', () => {
        // a docked flight is skipped as "inside a carrier" until the queue is released; then it is just itself
        const w = setUp(docked([2], {}, { deploymove: { position: { ...RING1[0]! } } }));
        w.D.unqueueDeployStartDock(w.ships[1]);
        expect(w.deploys).toEqual([[2, RING1[0]]]);
    });

    it('goes outward ring by ring when all six neighbours are taken', () => {
        const ships = [...docked([2]), ...RING1.map((h, i) => ship(20 + i, h.q, h.r))];
        const w = setUp(ships);
        w.D.unqueueDeployStartDock(w.ships[1]);
        expect(w.deploys.length).toBe(1);
        const landed = new Offset(w.deploys[0]![1]);
        expect(landed.distanceTo(new Offset(5, 5))).toBe(2);
    });

    it('stays inside the deployment zone', () => {
        // Carrier in the zone's corner (0,0): of its neighbours only (1,0), (0,1) and (1,1) are in the zone.
        const ships = [...docked([2], { position: { q: 0, r: 0 } }), ship(10, 1, 0)];
        const w = setUp(ships);
        w.D.unqueueDeployStartDock(w.ships[1]);
        expect(w.deploys).toEqual([[2, { q: 0, r: 1 }]]);
        // and it never even probed a hex outside the zone
        expect(w.probes.every((p) => p.hex.q >= 0 && p.hex.r >= 0)).toBe(true);
    });

    it('leaves the flight where it was when the zone has no free hex', () => {
        // The zone is the carrier's hex and its neighbours, and all of them are taken.
        const inZone = (hex: { q: number; r: number }) => (hex.q === 5 && hex.r === 5) || RING1.some((h) => h.q === hex.q && h.r === hex.r);
        const ships = [...docked([2]), ...RING1.map((h, i) => ship(20 + i, h.q, h.r))];
        const w = setUp(ships, { zone: inZone });
        expect(() => w.D.unqueueDeployStartDock(w.ships[1])).not.toThrow();
        expect(w.deploys).toEqual([]);
        expect(w.ships[1].pendingDeployDock).toBeUndefined(); // released all the same
    });

    it('gives two flights undocked one after the other two different hexes', () => {
        const w = setUp(docked([2, 3]));
        w.D.unqueueDeployStartDock(w.ships[1]);
        w.D.unqueueDeployStartDock(w.ships[2]);
        expect(w.deploys).toEqual([[2, RING1[0]], [3, RING1[1]]]);
    });

    it('puts an arriving reinforcement back on the carrier hex (its jump point exit, where a wave stacks)', () => {
        const w = setUp(docked([2], {}, { arriving: true }));
        w.D.unqueueDeployStartDock(w.ships[1]);
        expect(w.deploys).toEqual([[2, { q: 5, r: 5 }]]);
    });

    it('leaves a flight docked by rule (forcedDeployDock) alone', () => {
        const w = setUp(docked([2], {}, { forcedDeployDock: true }));
        w.D.unqueueDeployStartDock(w.ships[1]);
        expect(w.deploys).toEqual([]);
        expect(w.ships[1].pendingDeployDock).toEqual({ carrierId: 1, hangarId: 101 });
    });

    it('fails soft: no zone check, a carrier with no position, a missing carrier, a flight never queued', () => {
        let w = setUp(docked([2]), { zone: null });
        expect(() => w.D.unqueueDeployStartDock(w.ships[1])).not.toThrow();
        expect(w.deploys).toEqual([]);
        expect(w.ships[1].pendingDeployDock).toBeUndefined();

        for (const position of [null, undefined]) {
            w = setUp(docked([2], { position }));
            expect(() => w.D.unqueueDeployStartDock(w.ships[1])).not.toThrow();
            expect(w.deploys).toEqual([]);
        }

        w = setUp(docked([2], {}, { pendingDeployDock: { carrierId: 99, hangarId: 101 } }));
        w.D.unqueueDeployStartDock(w.ships[1]);
        expect(w.deploys).toEqual([]);

        w = setUp([carrier(), flight(2)]);
        w.D.unqueueDeployStartDock(w.ships[1]);
        expect(w.deploys).toEqual([]);
        expect(() => w.D.unqueueDeployStartDock(null)).not.toThrow();
    });
});

describe('carrierAcceptsFlightDeployDock: the picker DOCK test', () => {
    it('says yes when one bay takes the whole flight, or the bays together do', () => {
        let w = setUp([carrier(), flight(2)]);
        expect(w.D.eligibleHangarsForFlight(w.ships[0], w.ships[1]).length).toBe(1); // positive control: the fixture really fits
        expect(w.D.carrierAcceptsFlightDeployDock(w.ships[0], w.ships[1])).toBe(true);

        const split = carrier({ systems: [{ id: 101, name: 'hangar', maxhealth: 4, hangarType: 'normal' }, { id: 102, name: 'hangar', maxhealth: 4, hangarType: 'normal' }] });
        w = setUp([split, flight(2)]);
        expect(w.D.eligibleHangarsForFlight(w.ships[0], w.ships[1])).toEqual([]);
        expect(w.D.carrierAcceptsFlightDeployDock(w.ships[0], w.ships[1])).toBe(true);
    });

    it('says no when there is no room', () => {
        for (const systems of [
            [{ id: 101, name: 'hangar', maxhealth: 4, hangarType: 'normal' }],                                              // too small
            [{ id: 101, name: 'hangar', maxhealth: 12, hangarType: 'normal', hangarUsage: [{ flightSize: 8, unitSize: 1 }] }], // 4 left
            [{ id: 101, name: 'hangar', maxhealth: 12, hangarType: 'shuttles' }],                                           // wrong kind of bay
            [{ id: 101, name: 'structure', maxhealth: 12 }],                                                                // no hangar at all
            []
        ]) {
            const w = setUp([carrier({ systems }), flight(2)]);
            expect(w.D.carrierAcceptsFlightDeployDock(w.ships[0], w.ships[1]), JSON.stringify(systems)).toBe(false);
        }
        // another flight already queued into the same 12 boxes: 8 of them taken leaves 4, and 6 are wanted
        let w = setUp([...docked([3], {}, { flightSize: 8 }), flight(2)]);
        expect(w.D.carrierAcceptsFlightDeployDock(w.ships[0], w.ships[2])).toBe(false);
        w = setUp([...docked([3], {}, { flightSize: 6 }), flight(2)]); // ...and 6 taken leaves exactly enough
        expect(w.D.carrierAcceptsFlightDeployDock(w.ships[0], w.ships[2])).toBe(true);
    });

    it('says no for the wrong pair, whatever the room', () => {
        const cases: [string, object, object][] = [
            ['other slot', {}, { slot: 2 }], ['other player', {}, { userid: 2 }], ['other arrival turn', {}, { deployed: 2 }],
            ['carrier placed another turn', { placed: 2 }, {}], ['enemy carrier', { userid: 2 }, { userid: 2 }],
            ['carrier is a flight', { flight: true }, {}], ['the unit is not a flight', {}, { flight: false }], ['terrain', { shipSizeClass: 5 }, {}]
        ];
        for (const [label, c, f] of cases) {
            const w = setUp([carrier(c), flight(2, f)]);
            expect(w.D.carrierAcceptsFlightDeployDock(w.ships[0], w.ships[1]), label).toBe(false);
        }
        const w = setUp([carrier(), flight(2)]);
        for (const [a, b] of [[null, w.ships[1]], [w.ships[0], null], [undefined, undefined]]) {
            expect(w.D.carrierAcceptsFlightDeployDock(a, b)).toBe(false);
        }
    });
});

describe('shipHasUndockableDeployDocks: when the "Hangar" button shows', () => {
    it('is false with nothing aboard and true with a flight queued', () => {
        let w = setUp([carrier(), flight(2)]);
        expect(w.D.shipHasOpenableDockDialog(w.ships[0])).toBe(true); // the old button would have shown here
        expect(w.D.shipHasUndockableDeployDocks(w.ships[0])).toBe(false);
        w = setUp(docked([2]));
        expect(w.D.shipHasUndockableDeployDocks(w.ships[0])).toBe(true);
    });

    it('does not count a flight docked by rule, or an order naming no unit', () => {
        let w = setUp(docked([2], {}, { forcedDeployDock: true }));
        expect(w.D.shipHasUndockableDeployDocks(w.ships[0])).toBe(false);
        const c: Any = carrier();
        c.systems[0].pendingDeployStartOrders = [{ flightId: 77 }];
        w = setUp([c]);
        expect(w.D.shipHasUndockableDeployDocks(w.ships[0])).toBe(false);
    });

    it('counts an LCV on a rail and a ship in a Docking Bay', () => {
        const rail = carrier({ systems: [{ id: 301, name: 'dockingCollar', isLCVRail: true, maxhealth: 6, pendingLcvDeployStartOrders: [{ shipId: 5 }] }] });
        let w = setUp([rail, ship(5, 30, 30, { hangarRequired: 'LCVs', pendingLcvDeployDock: { carrierId: 1, railId: 301 } })]);
        expect(w.D.shipHasUndockableDeployDocks(w.ships[0])).toBe(true);

        // A Docking Bay keeps the name 'hangar' (DockingBay extends Hangar; isDockingBay is the discriminator).
        const bay = carrier({ systems: [{ id: 201, name: 'hangar', isDockingBay: true, maxhealth: 12, pendingBayShipDeployStartOrders: [{ shipId: 6, boxes: 4 }] }] });
        w = setUp([bay, ship(6, 30, 30, { pendingLcvDeployDock: { carrierId: 1, railId: 201, bay: true } })]);
        expect(w.D.shipHasUndockableDeployDocks(w.ships[0])).toBe(true);
        w = setUp([bay, ship(6, 30, 30, { forcedDeployDock: true })]);
        expect(w.D.shipHasUndockableDeployDocks(w.ships[0])).toBe(false);
    });

    it('is false for a carrier the dialog does not open for, and for nothing', () => {
        let w = setUp(docked([2], { placed: 2 }));
        expect(w.D.shipHasUndockableDeployDocks(w.ships[0])).toBe(false);
        w = setUp(docked([2], { userid: 2 }));
        expect(w.D.shipHasUndockableDeployDocks(w.ships[0])).toBe(false);
        expect(w.D.shipHasUndockableDeployDocks(null)).toBe(false);
        expect(w.D.shipHasUndockableDeployDocks(undefined)).toBe(false);
    });
});
