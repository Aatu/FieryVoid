// Port of client/renderer/phaseStrategy/DeploymentDock.js (published as window.DeploymentDock).
//
// A singleton module, as in the legacy file: createDeploymentDock() is the legacy IIFE, which aliases
// window.HangarShared's functions while loading (so the loader runs it after HangarShared's). The four globals the
// legacy file defined after its IIFE come from publishDeploymentDockGlobals(target).
// Ported by the checked mechanical conversion (TYPESCRIPT_CLIENT_LOG.md, batch 14).

// --- The legacy file's header ---
// Stage 7: deployment-phase hangar docking helpers.
//
// During Deployment Phase, a player can "park" a pending fighter flight inside
// a friendly carrier's hangar instead of placing it on the map. This file
// holds the shared lookups used by both DeploymentPhaseStrategy.js (tooltip
// button condition) and confirm.js (dock dialog).
//
// State model:
//   carrierHangar.pendingDeployStartOrders  : [{flightId}, ...]   client-side queue
//   flight.pendingDeployDock                : {carrierId, hangarId} | undefined
//
// The two are kept in sync — toggling a flight in the dialog mutates both,
// so the tooltip eligibility and validateAllDeployment skip-flight logic stay
// consistent. On commit, Hangar.doIndividualNotesTransfer ships the queue as
// {deployStarts: [...]} in the system note transfer payload.

import type { Ship } from '../../model/ship';
import type { ShipSystem } from '../../model/shipSystem';
import type { PendingFlightOrder } from '../../types/system';
import type { HexCoord } from '../../types/geometry';
import type { Offset } from '../../model/hexagon/Offset';
import { getSystemArray, getSystemAt } from '../../model/accessors';

/** Boxes already promised by a plan not yet queued, hangar id => boxes. */
type BoxReservations = Record<string, number>;
/** A dock-capable hangar and its free boxes. */
interface UsableHangar { hangar: ShipSystem; free: number }
/** One bay's share of a flight: how many craft it takes. */
interface HangarSlot { hangar: ShipSystem; count: number }

export function createDeploymentDock() {

    // True if $ship is one of MY carriers (has at least one hangar) during
    // Deployment Phase AND the carrier itself is being PLACED THIS turn —
    // fighters arriving on turn N can only dock into ships also arriving on
    // turn N, and both pick their entry this turn. (Stage 7 originally surfaced
    // the dock button on every friendly carrier to support cancelling
    // previously-queued flights, but under the same-turn-only rule no legitimate
    // queue can exist on an already-placed carrier — those are excluded entirely.)
    //
    // ⚠️ PLACEMENT turn, not arrival turn. A late slot picks its entry hexes the
    // turn BEFORE it arrives, and that is the only phase in which it can queue a
    // deploy-start dock — reading getTurnDeployed here silently withheld the
    // "Deploy Flights in Hangar" button from every reinforcement carrier.
    function shipHasOpenableDockDialog(ship: Ship) {
        if (!ship || !Array.isArray(ship.systems)) return false;
        if (!window.gamedata.isMyShip(ship)) return false;
        if (ship.flight) return false;                                   //flights can't carry flights
        if (window.gamedata.isTerrain && window.gamedata.isTerrain(ship.shipSizeClass, ship.userid)) return false;
        if (window.shipManager.getTurnPlaced(ship) !== window.gamedata.turn) return false;

        let hangars = collectAllHangars(ship);
        if (hangars.length > 0) return true;

        //LCV Rails: a carrier with ONLY LCV rails (no fighter hangar) still needs
        //the dialog when it holds a deploy-docked LCV, so the player can release it
        //without a page refresh (Issue 1). Surface the button on that case too.
        return shipHasDeployDockedLcv(ship);
    }

    // The carrier tooltip's "Hangar" button (user, 2026-12-12). It replaced "Deploy Flights in Hangar":
    // flights no longer share a carrier's hex in Deployment (2026-11-20), so the dialog's only remaining
    // job is to take back out what was docked this phase. True when $ship holds something the dialog
    // can release - a flight queued into a hangar, an LCV on a rail, a ship in a Docking Bay. A unit
    // aboard a legacy-drive opener by rule (forcedDeployDock) cannot be released, so it does not count.
    function shipHasUndockableDeployDocks(ship: Ship) {
        if (!shipHasOpenableDockDialog(ship)) return false;
        let releasable = function (unitId: number | string) {
            let unit = window.gamedata.getShip(unitId);
            return !!(unit && !unit.forcedDeployDock);
        };
        return getSystemArray(ship).some(function (sys) {
            if (!sys) return false;
            if (isDockHangar(sys) && Array.isArray(sys.pendingDeployStartOrders)
                && sys.pendingDeployStartOrders.some(function (o) { return releasable(o.flightId); })) return true;
            if (isLCVRailSys(sys) && Array.isArray(sys.pendingLcvDeployStartOrders)
                && sys.pendingLcvDeployStartOrders.some(function (o) { return releasable(o.shipId); })) return true;
            if (HS.isDockingBaySys(sys) && Array.isArray(sys.pendingBayShipDeployStartOrders)
                && sys.pendingBayShipDeployStartOrders.some(function (o) { return releasable(o.shipId); })) return true;
            return false;
        });
    }

    // Would the hex picker offer $carrier a DOCK for $flight? The same tests SelectFromShips.buildActions
    // runs per carrier before it adds the DOCK button - keep the two in step. DeploymentPhaseStrategy.
    // onShipClicked asks it before opening the picker for a flight clicked onto a ship: a carrier with
    // no room for the flight is simply selected instead (user, 2026-12-12).
    function carrierAcceptsFlightDeployDock(carrier: Ship, flight: Ship) {
        if (!carrier || !flight || carrier.flight || !flight.flight) return false;
        if (!window.gamedata.isMyShip(carrier)) return false;
        if (!shipHasOpenableDockDialog(carrier)) return false;
        if (!arrivesOnSameTurn(carrier, flight)) return false;
        if (parseInt(carrier.slot, 10) !== parseInt(flight.slot, 10)) return false;
        if (parseInt(carrier.userid, 10) !== parseInt(flight.userid, 10)) return false;
        //One bay that takes the whole flight, or the bays' combined free space (auto-distribute).
        if (eligibleHangarsForFlight(carrier, flight).length > 0) return true;
        return distributeFlightAcrossHangars(carrier, flight).length > 0;
    }

    // True if any LCV rail on $ship currently holds a pending deploy-dock LCV.
    function shipHasDeployDockedLcv(ship: Ship) {
        if (!ship || !Array.isArray(ship.systems)) return false;
        return ship.systems.some(function (sys: ShipSystem) {
            return isLCVRailSys(sys)
                && Array.isArray(sys.pendingLcvDeployStartOrders)
                && sys.pendingLcvDeployStartOrders.length > 0;
        });
    }

    // Shared pure helpers — the single client mirror of the HangarOps PHP gates.
    // Bodies live in hangarShared.js (loaded before this file in game.php);
    // aliased at script-evaluation time so the rest of this file reads unchanged.
    // (Stage 16: isDockHangar treats a Catapult as a dock-capable hangar with a
    // flat capacity of 1; Fighter Rails use ordinary box-count capacity.)
    let HS = window.HangarShared;
    let isDockHangar              = HS.isDockHangar;
    let effectiveHangarBoxes      = HS.effectiveHangarBoxes;
    let entryBoxesInHangar        = HS.entryBoxesInHangar;
    let craftBoxesInHangar        = HS.craftBoxesInHangar;
    let categoryForFlight         = HS.categoryForFlight;
    let hangarAcceptsFighterClass = HS.hangarAcceptsFighterClass;
    let bayReservesFighterClass   = HS.bayReservesFighterClass;
    let bayReservesFlight         = HS.bayReservesFlight;
    let bayFillRank               = HS.bayFillRank;
    let hangarAcceptsCategory     = HS.hangarAcceptsCategory;
    let isCustomCombatCategory    = HS.isCustomCombatCategory;

    // All non-destroyed Hangar systems on $ship, regardless of free capacity.
    // Used by shipHasOpenableDockDialog (Issue 7) so the button surfaces even
    // for fully-loaded hangars (the dialog still needs to expose docked-flight
    // un-checking on those).
    function collectAllHangars(ship: Ship) {
        let out: ShipSystem[] = [];
        getSystemArray(ship).forEach(function (sys) {
            if (!sys || !isDockHangar(sys)) return;
            if (window.shipManager.systems.isDestroyed(ship, sys)) return;
            out.push(sys);
        });
        return out;
    }

    // Friendly hangars on $ship that aren't destroyed and still have free
    // boxes (accounting for current usage AND already-queued deploy starts).
    // $reclaimFlightId (optional): that flight's own reservations are treated as
    // reclaimable (for re-planning an already-queued flight).
    // $extraReserved (optional): {hangarId: boxes} already promised to other flights by a PLAN that has
    // not been queued - see planFlightsIntoCarrier.
    function collectUsableHangars(ship: Ship, reclaimFlightId: Ship['id'] | null | undefined, extraReserved?: BoxReservations) {
        let out: UsableHangar[] = [];
        getSystemArray(ship).forEach(function (sys) {
            if (!sys || !isDockHangar(sys)) return;
            if (window.shipManager.systems.isDestroyed(ship, sys)) return;
            let free = hangarFreeBoxes(sys, reclaimFlightId) - ((extraReserved && extraReserved[sys.id]) || 0);
            if (free > 0) out.push({ hangar: sys, free: free });
        });
        return out;
    }

    // Effective free boxes = effective max (maxhealth - net damage)
    //                      - already-stored usage
    //                      - flights queued for deploy-start dock here this session.
    // $reclaimFlightId (optional): treat that flight's OWN existing reservations
    // as reclaimable (not committed) so a re-edit/re-plan of an already-queued
    // flight sees the capacity it had before queuing — mirrors
    // eligibleHangarsForFlight's own-order reclaim.
    function hangarFreeBoxes(hangar: ShipSystem, reclaimFlightId?: Ship['id'] | null) {
        let effective = effectiveHangarBoxes(hangar);
        let reclaim = (reclaimFlightId != null) ? parseInt(reclaimFlightId, 10) : null;

        // Box-aware: unitSize<1 craft consume >1 box each; unitSize>1 ultralights
        // consume a fractional box each (catapults excepted). Sum committed + queued
        // box cost fractionally and round the TOTAL up so the free count is whole
        // boxes (mirrors HangarOps::occupiedBoxes).
        let used = 0;
        if (Array.isArray(hangar.hangarUsage)) {
            hangar.hangarUsage.forEach(function (e) { used += entryBoxesInHangar(hangar, e); });
        }

        if (Array.isArray(hangar.pendingDeployStartOrders)) {
            hangar.pendingDeployStartOrders.forEach(function (o) {
                if (reclaim != null && parseInt(o.flightId, 10) === reclaim) return;   //own queue is reclaimable
                let f = window.gamedata.getShip(o.flightId);
                if (!f) return;
                //Auto-distribute orders carry a per-bay `count` slice; legacy
                //single-bay orders reserve the whole flight. Use the slice so a
                //flight spread across bays doesn't over-reserve each one.
                let slice = (o.count != null && parseInt(o.count, 10) > 0)
                    ? parseInt(o.count, 10)
                    : parseInt(f.flightSize || 1, 10);
                used += craftBoxesInHangar(hangar, slice, f.unitSize);
            });
        }

        return Math.max(0, effective - Math.ceil(used));
    }

    // True when two units join the board on the SAME turn. A deploy-start dock puts the flight
    // inside the carrier's hangar from the moment the carrier appears, so the two have to arrive
    // together — a flight that shows up a turn later cannot already be aboard, and one that
    // arrived a turn earlier is on the board and must use the Firing-Phase dock instead.
    //
    // ⚠️ This used to be implied and is now explicit. Both sides were once tested against
    // `getTurnDeployed === gamedata.turn`, which forced them to share an arrival turn as a side
    // effect. The placement-turn rewrite tests `getTurnPlaced` instead, and turn-1 and turn-2
    // units are BOTH placed on turn 1 — so the pairing constraint silently vanished and a turn-1
    // fighter could dock into a turn-2 carrier (user report, game 4302). Slot identity is not a
    // substitute: a base or OSAT always arrives on turn 1 (BaseShip::getTurnDeployed) even in a
    // late slot, so one slot can legitimately hold two different arrival turns.
    function arrivesOnSameTurn(a: Ship, b: Ship) {
        return window.shipManager.getTurnDeployed(a) === window.shipManager.getTurnDeployed(b);
    }

    // Pending flights belonging to the same slot/player as $carrier that:
    //   - are FighterFlights
    //   - are being PLACED this turn AND arrive on the same turn as the carrier
    //   - aren't already destroyed/removed
    //   - aren't already queued in a DIFFERENT hangar
    //   - are positioned in the same hex as the carrier (visual co-location is
    //     the player's signal that "these belong together"; pulling every same-
    //     slot flight regardless of position is too much noise on big fleets).
    //     Flights already queued for THIS carrier remain visible regardless of
    //     their old position so the player can amend/cancel the queue.
    // (Named for the dialog's API contract — confirm.js calls this to build the
    // deploy-dock row list.)
    function findPendingFlightsForCarrier(carrier: Ship) {
        let out: Ship[] = [];
        let carrierPos = safeShipPosition(carrier);
        for (const s of window.gamedata.ships || []) {
            if (!s || !s.flight) continue;
            if (s.id === carrier.id) continue;
            if (parseInt(s.slot, 10) !== parseInt(carrier.slot, 10)) continue;
            if (parseInt(s.userid, 10) !== parseInt(carrier.userid, 10)) continue;
            if (window.shipManager.isDestroyed(s)) continue;
            if (s.removed) continue;
            //Only flights being PLACED this turn — for a late slot that is the turn before it
            //arrives, which is when the deploy-start docks are queued. Later reinforcements
            //(> turn) aren't yet available; already-placed flights (< turn) are locked in on
            //the board and can't be docked from here — they go through the Firing-Phase dock
            //path instead. And they must arrive WITH this carrier, not merely alongside it.
            if (window.shipManager.getTurnPlaced(s) !== window.gamedata.turn) continue;
            if (!arrivesOnSameTurn(s, carrier)) continue;

            //If queued on a DIFFERENT carrier, don't show — player can re-edit there.
            if (s.pendingDeployDock && s.pendingDeployDock.carrierId !== carrier.id) continue;
            //Docked in its legacy opener by rule, not by choice: nothing to amend, so not offered.
            if (s.forcedDeployDock) continue;

            //Same-hex check: flight must visually share the carrier's hex (or be
            //already queued on this carrier — in which case its icon is hidden
            //but the queue entry should still be amendable).
            let alreadyQueuedHere = !!(s.pendingDeployDock && s.pendingDeployDock.carrierId === carrier.id);
            if (!alreadyQueuedHere) {
                let flightPos = safeShipPosition(s);
                if (!carrierPos || !flightPos) continue;
                if (carrierPos.q !== flightPos.q || carrierPos.r !== flightPos.r) continue;
            }

            out.push(s);
        }
        return out;
    }

    // shipManager.getShipPosition can throw if the ship has no movement entries.
    // BuyingGamePhase seeds every unit with one, but be defensive — a malformed
    // ship row shouldn't take out the whole dock-eligibility check.
    function safeShipPosition(ship: Ship) {
        try { return window.shipManager.getShipPosition(ship); }
        catch (e) { return null; }
    }

    // Greedy auto-distribution of $flight across $carrier's usable hangars/rails,
    // biggest free first. A flight larger than any single bay (e.g. a 9-fighter
    // flight onto a StrikeCarrier whose rails are 6+3+3+3+3+2) spreads across
    // several bays — each gets a {flightId, count} order so the server splits the
    // flight into fragments (mirrors the Firing-Phase dock splitter). Returns the
    // list of hangars used (with their allocated counts), or [] if the carrier's
    // COMBINED free capacity can't hold the whole flight.
    //
    // Box-aware: free is in boxes; a unitSize<1 craft costs >1 box each and a
    // unitSize>1 ultralight costs a FRACTIONAL box each (0.5), so the per-bay craft
    // capacity is floor(free / perCraftBoxes) — which is 2 craft per box for Zorth.
    // $reclaimFlightId (optional): re-planning an already-queued flight — its own
    // existing reservations are reclaimed so the plan sees true free capacity.
    function distributeFlightAcrossHangars(carrier: Ship, flight: Ship, reclaimFlightId?: Ship['id'] | null, extraReserved?: BoxReservations) {
        let cat = categoryForFlight(flight);
        let perCraft = craftBoxesInHangar(null, 1, flight.unitSize); //boxes per single craft (catapult-agnostic here; rails/hangars are non-catapult)
        if (perCraft <= 0) perCraft = 1;   //don't clamp to >=1: ultralights are 0.5 box/craft
        let remaining = parseInt(flight.flightSize, 10) || 1;

        //Per-carrier custom combat category cap (e.g. Hunter-Killers). The bay pools
        //HK with light fighters by boxes, but ship.fighters caps HK count — so a
        //deploy-dock can't place more HKs than the carrier's declared HK capacity
        //minus what's already docked/queued. Whole-flight docks: if the cap can't
        //hold the whole flight, it isn't dockable at all (returns [] below).
        let catCap = categoryCapRemainingFor(carrier, cat, parseInt(flight.id, 10));
        if (catCap < remaining) return [];   //carrier can't hold this whole flight within its category cap

        //Stage 10.6.2: per-carrier customFighter cap (Thunderbolt, Rutarian, Ok-chn).
        //eligibleHangarsForFlight already gates this, but THIS packer is the actual
        //queue path for every deploy-dock button (same lesson as the HK cap above:
        //a dock constraint must live in the shared packer, not just the dialog
        //dropdown) — without it a Rutarian could deploy-dock into any Primus whose
        //bay fits it by size, and the server would then reject the commit.
        let customName = String(flight.customFtrName || '');
        if (customName !== '') {
            let ftrCap = customFighterRemainingFor(carrier, customName, parseInt(flight.id, 10));
            if (ftrCap < remaining) return [];   //carrier isn't outfitted for this custom fighter
        }

        let hangars = collectUsableHangars(carrier, reclaimFlightId, extraReserved).filter(function (h) {
            //Stage S: integrated-fighter bays accept only their own integrated
            //fighters (see eligibleHangarsForFlight — same gate).
            if (h.hangar.isShadowHangar && String(flight.phpclass) !== 'ShadowMediumFighterFlight') return false;
            return hangarAcceptsCategory(h.hangar.hangarType, cat, carrier) &&
                   hangarAcceptsFighterClass(h.hangar, flight);   //per-bay class allow-list
        });
        //Fill order: bays SPECIFICALLY reserved for this flight first — by phpclass
        //allow-list OR exact hangarType match (bayReservesFlight) — so a Reska fills
        //the Suom's Reska-only bay and an ultralight fills the Qoricc's dedicated
        //'ultralight' bay before spilling into the universal primary; a Docking Bay
        //LAST (bayFillRank - its boxes are the only ones a ship can use, so Mapmakers
        //take the Traveler's side hangars first); THEN biggest free first (fewest
        //bays — prefer the 6-box rail before the 3-box ones). Ties keep encounter order.
        hangars.sort(function (a, b) {
            let ra = bayFillRank(a.hangar, flight), rb = bayFillRank(b.hangar, flight);
            if (ra !== rb) return ra - rb;        //reserved first, Docking Bay last
            return b.free - a.free;
        });

        let plan: HangarSlot[] = [];
        for (let i = 0; i < hangars.length && remaining > 0; i++) {
            let h = hangars[i] as UsableHangar; // i < hangars.length
            //Catapults count craft 1:1; rails/hangars charge per-craft boxes.
            let isCat = !!(h.hangar.isCatapult || h.hangar.name === 'catapult');
            let craftFit = isCat ? h.free : Math.floor(h.free / perCraft);
            if (craftFit <= 0) continue;
            let take = Math.min(remaining, craftFit);
            plan.push({ hangar: h.hangar, count: take });
            remaining -= take;
        }
        if (remaining > 0) return [];   //combined capacity insufficient
        return plan;
    }

    // ⭐ WHICH OF $flights FIT IN $carrier TOGETHER, in list order - their ids (user ruling 2026-09-11:
    // a legacy-drive opener's manifest may hold only fighters its hangars can take, and they arrive
    // docked). The same packer queueDeployStartDock uses, run once per flight against a SCRATCH map of
    // the boxes the earlier flights would take - so nothing is queued and no hangar is touched. A
    // flight that does not fit is skipped and the next one is still tried.
    //
    // ⭐ SHIPS TOO (WALKERS_OF_SIGMA_PLAN.md 3.14b, user 2026-09-11): a ship a Docking Bay docks takes
    // the first such bay with room beside everything already planned, into the SAME scratch map - so a
    // Pathfinder planned first leaves the fighters 12 fewer boxes in the bay, and fighters planned
    // first (side hangars before the bay, bayFillRank) leave the bay to the ships. Mirror of the server's
    // InitialOrdersGamePhase::legacyBerthFits.
    function planFlightsIntoCarrier(carrier?: Ship, flights?: Ship[]) {
        let reserved: BoxReservations = {};
        let fits: number[] = [];
        if (!carrier || !Array.isArray(carrier.systems)) return fits;

        (flights || []).forEach(function (flight: Ship) {
            if (!flight) return;
            if (!flight.flight) {
                let bay = bayForShipPlan(carrier, flight, reserved);
                if (!bay) return;
                reserved[bay.id] = (reserved[bay.id] || 0) + HS.shipBoxesForUnitSize(flight.unitSize);
                fits.push(parseInt(flight.id, 10));
                return;
            }
            let plan = distributeFlightAcrossHangars(carrier, flight, null, reserved);
            if (plan.length === 0) return;

            plan.forEach(function (slot) {
                let isCat = !!(slot.hangar.isCatapult || slot.hangar.name === 'catapult');
                let boxes = isCat ? slot.count : craftBoxesInHangar(slot.hangar, slot.count, flight.unitSize);
                reserved[slot.hangar.id] = (reserved[slot.hangar.id] || 0) + boxes;
            });
            fits.push(parseInt(flight.id, 10));
        });
        return fits;
    }

    // The first Docking Bay on $carrier that docks $ship's class and has its boxes free beside $reserved
    // (a scratch map of boxes already promised, hangar id => boxes). No turn or fleet gates - the
    // manifest plans a carrier that is still in hyperspace.
    function bayForShipPlan(carrier: Ship, ship: Ship, reserved?: BoxReservations) {
        let boxes = HS.shipBoxesForUnitSize(ship.unitSize);
        for (let i = 0; i < (carrier.systems as ShipSystem[]).length; i++) { // the one caller (planFlightsIntoCarrier) checked Array.isArray
            let bay = (carrier.systems as ShipSystem[])[i] as ShipSystem;
            if (!HS.bayDocksShipClass(bay, ship)) continue;
            if (window.shipManager.systems.isDestroyed(carrier, bay)) continue;
            if (hangarFreeBoxes(bay) - ((reserved && reserved[bay.id]) || 0) >= boxes) return bay;
        }
        return null;
    }

    // Queue $flight for deployment-dock onto $carrier, auto-distributing across
    // its hangars/rails. Stamps $flight.pendingDeployDock so validateAllDeployment
    // skips it. Returns true on success, false if the carrier can't hold the
    // whole flight across all its bays.
    function queueDeployStartDock(carrier?: Ship, flight?: Ship) {
        if (!flight || !carrier) return false;
        if (flight.pendingDeployDock) return false;          //already queued somewhere
        let plan = distributeFlightAcrossHangars(carrier, flight);
        if (plan.length === 0) return false;

        let fid = parseInt(flight.id, 10);
        let single = (plan.length === 1);
        plan.forEach(function (slot) {
            if (!Array.isArray(slot.hangar.pendingDeployStartOrders)) slot.hangar.pendingDeployStartOrders = [];
            //Single-bay dock omits count (server treats as the whole flight) so the
            //common one-hangar case behaves exactly as before — no fragmenting.
            let order: PendingFlightOrder = { flightId: fid };
            if (!single) order.count = slot.count;
            slot.hangar.pendingDeployStartOrders.push(order);
            slot.hangar.pendingDeployStartOrdersDirty = true;
        });

        flight.pendingDeployDock = {
            carrierId: parseInt(carrier.id, 10),
            hangarId:  parseInt((plan[0] as HangarSlot).hangar.id, 10)   //informational only (first bay used); plan is non-empty (checked above)
        };
        return true;
    }

    // Remove $flight from any hangar's pendingDeployStartOrders and clear its
    // pendingDeployDock marker. Idempotent — safe to call on flights that
    // aren't currently queued.
    //
    // Issue 8: when un-queueing, re-place the flight beside the host carrier's
    // CURRENT hex (the carrier may have moved during deployment), so the
    // un-docked flight reappears next to the carrier instead of at its stale
    // pre-dock hex. NEXT TO it, not on it (user, 2026-12-12): fighters may no
    // longer share a ship's hex in Deployment (2026-11-20, onHexClicked), so the
    // old snap onto the carrier's own hex left the flight standing illegally.
    function unqueueDeployStartDock(flight: Ship) {
        if (!flight) return;
        //A fighter riding a legacy drive has no hex to be put back on - it arrives in the hangar or not at
        //all (DeploymentPhaseStrategy.autoPlaceArrivingReinforcements, user ruling 2026-09-11).
        if (flight.forcedDeployDock) return;
        let flightId = parseInt(flight.id, 10);

        //Capture the host carrier BEFORE deleting pendingDeployDock — the
        //marker tells us where to re-deploy the flight.
        let carrier: Ship | null = null;
        if (flight.pendingDeployDock && flight.pendingDeployDock.carrierId != null) {
            carrier = window.gamedata.getShip(flight.pendingDeployDock.carrierId);
        }

        //Walk every ship's hangars; only one should match, but be defensive.
        for (const s of window.gamedata.ships || []) {
            if (!s || !Array.isArray(s.systems)) continue;
            s.systems.forEach(function (sys: ShipSystem) {
                if (!sys || !isDockHangar(sys)) return;
                if (!Array.isArray(sys.pendingDeployStartOrders)) return;
                let before = sys.pendingDeployStartOrders.length;
                sys.pendingDeployStartOrders = sys.pendingDeployStartOrders.filter(function (o) {
                    return parseInt(o.flightId, 10) !== flightId;
                });
                if (sys.pendingDeployStartOrders.length !== before) {
                    sys.pendingDeployStartOrdersDirty = true;
                }
            });
        }
        delete flight.pendingDeployDock;

        //Re-deploy the flight beside the carrier's current hex so it reappears on
        //the map where the carrier is now. shipManager.movement.deploy is
        //idempotent: it either updates ship.deploymove.position or creates a
        //new deploy entry.
        if (carrier && typeof window.shipManager.movement !== 'undefined'
            && typeof window.shipManager.movement.deploy === 'function') {
            try {
                let carrierPos = window.shipManager.getShipPosition(carrier);
                //An arriving reinforcement (a game caught mid-way through the pre-H6 arrival phase) may
                //stand on its jump point exit and nowhere else, and a wave stacks there by rule - so it
                //still goes back onto the carrier's hex, which is that exit.
                let hex = !carrierPos ? null
                    : window.shipManager.isArrivingReinforcement(flight) ? carrierPos
                    : nearestFreeDeployHex(flight, carrierPos);
                //No free hex left in the whole zone: the flight stays where it was placed before it
                //docked (or unplaced, for the player to put down).
                if (hex) window.shipManager.movement.deploy(flight, hex);
            } catch (e) {
                //fail-soft: a missing position shouldn't break the un-queue
            }
        }
    }

    // The hex nearest $centre where $flight may be deployed: inside its slot's deployment zone, with
    // nothing in it but mines. The six neighbours first, then outward ring by ring through the zone;
    // null when the zone has no such hex. $centre itself is never offered (the carrier stands on it).
    // ⚠️ The occupancy rule is DeploymentPhaseStrategy.onHexClicked's for a flight - keep in step. For a
    // unit that is neither a mine nor an arrival its terrain block and its one-unit-per-hex block reduce
    // to "anything but a mine, the unit itself aside", because getShipsInSameHex lists terrain (and a
    // Huge unit's footprint) like any other unit. Mines do not block: a hidden enemy mine must not be
    // found out by the hex a flight skips.
    function nearestFreeDeployHex(flight: Ship, centre: HexCoord) {
        if (typeof window.validateDeploymentPositionForShip !== 'function') return null;
        let flightId = flight.id;
        let isFree = function (hex: Offset) {
            //quiet: a probe that lands on terrain is a hex skipped, not a "You cannot deploy on terrain." popup
            return !window.shipManager.getShipsInSameHex(flight, hex, true).some(function (s: Ship) {
                return s.id !== flightId && !s.mine;
            });
        };

        let start = new window.hexagon.Offset(centre);
        let seen: Record<string, boolean> = {};
        seen[start.q + ',' + start.r] = true;
        let ring = [start];
        while (ring.length > 0) {
            let next: Offset[] = [];
            for (const hex of ring) {
                for (const neighbour of hex.getNeighbours()) {
                    let key = neighbour.q + ',' + neighbour.r;
                    if (seen[key]) continue;
                    seen[key] = true;
                    //Outside the zone: neither a place to land nor a way through to one.
                    if (!window.validateDeploymentPositionForShip(flight, neighbour)) continue;
                    if (isFree(neighbour)) return neighbour;
                    next.push(neighbour);
                }
            }
            ring = next;
        }
        return null;
    }

    // Issue 6: auto-dock $flight into $carrier's first compatible hangar without
    // opening the multi-flight dialog. Used by the SelectFromShips DOCK button
    // when the player has explicitly indicated which carrier to send the flight
    // to. Returns the chosen hangar on success, or null if no hangar can hold
    // the flight (caller should keep the deploy option visible in that case).
    function autoQueueDockOnCarrier(carrier?: Ship, flight?: Ship) {
        if (!carrier || !flight) return null;
        if (flight.forcedDeployDock) return null;   //aboard its legacy opener by rule - not re-routable
        if (flight.pendingDeployDock) {
            //Already queued somewhere — re-route by un-queueing first so the old
            //hangar releases its reservation, then re-queue here.
            unqueueDeployStartDock(flight);
        }

        //Auto-distribute across the carrier's bays (handles a flight larger than
        //any single rail by spreading it; queueDeployStartDock does the work and
        //sets pendingDeployDock). Returns the first bay used so callers that just
        //need a truthy "it docked" signal keep working.
        if (!queueDeployStartDock(carrier, flight)) return null;
        let hid = flight.pendingDeployDock ? flight.pendingDeployDock.hangarId : null;
        return (hid != null) ? getSystemArray(window.gamedata.getShip(carrier.id)).find(function (s) { return s && s.id === hid; }) || null : null;
    }

    // Returns {hangar, capacity} entries for every hangar on $carrier that
    // accepts $flight's size category AND has enough free boxes to hold the
    // full flight. Used by the dock dialog to render the per-flight hangar
    // dropdown.
    //
    // Free-box accounting treats $flight's own pendingDeployStartOrders entry
    // (if any) as reclaimable — so re-opening the dialog shows the queued
    // hangar without complaining about "no space."
    function eligibleHangarsForFlight(carrier?: Ship, flight?: Ship) {
        if (!carrier || !flight || !Array.isArray(carrier.systems)) return [];
        let category = categoryForFlight(flight);
        let size = parseInt(flight.flightSize, 10) || 1;
        let flightId = parseInt(flight.id, 10);

        // Stage 10.6.2: per-ship customFighter cap. Deploy-dock is always a
        // whole-flight commit, so cap < size → flight isn't dockable here.
        let customName = String(flight.customFtrName || '');
        if (customName !== '') {
            let cap = customFighterRemainingFor(carrier, customName, flightId);
            if (cap < size) return [];
        }

        // Per-carrier custom combat category cap (e.g. Hunter-Killers). The 37-box
        // bay pools HK with light fighters, but ship.fighters caps HK count — once
        // the declared HK slots are filled, further HK flights aren't dockable here.
        let catCap = categoryCapRemainingFor(carrier, category, flightId);
        if (catCap < size) return [];

        let out: { hangar: ShipSystem; capacity: number }[] = [];
        carrier.systems.forEach(function (sys: ShipSystem) {
            if (!sys || !isDockHangar(sys)) return;
            if (window.shipManager.systems.isDestroyed(carrier, sys)) return;
            //Stage S: an integrated-fighter bay (ShadowHangar keeps name 'hangar')
            //accepts ONLY its own integrated fighters — a foreign flight deploy-
            //docked there could never launch (integrated bays launch only via the
            //Fighter Bomb). Mirrors the firing-phase dock gate.
            if (sys.isShadowHangar && String(flight.phpclass) !== 'ShadowMediumFighterFlight') return;
            if (!hangarAcceptsCategory(sys.hangarType, category, carrier)) return;
            if (!hangarAcceptsFighterClass(sys, flight)) return;   //per-bay class allow-list

            //Free boxes with THIS flight's own queued reservations reclaimed so
            //re-edit doesn't think the hangar is full. (Catapult → 1 slot.)
            //hangarFreeBoxes charges other flights' multi-bay orders at their
            //per-bay `count` slice — the old inline copy charged full flightSize
            //per bay, over-reserving sibling bays after an auto-distribute.
            let free = hangarFreeBoxes(sys, flightId);
            if (free >= craftBoxesInHangar(sys, size, flight.unitSize)) out.push({ hangar: sys, capacity: free });
        });
        //The dialog pre-selects the first entry: same order as the packer (a Docking Bay last).
        out.sort(function (a, b) { return bayFillRank(a.hangar, flight) - bayFillRank(b.hangar, flight); });
        return out;
    }

    // Mirrors HangarOps::customFighterRemaining (PHP). Per-CARRIER count of
    // remaining custom-named slots. Same shape as the shipTooltipFireMenu
    // helpers — duplicated so DeploymentDock has no load-order dependency on
    // shipTooltipFireMenu (game.php-only).
    //
    // Deployment-phase uses pendingDeployStartOrders instead of pendingDockOrders.
    function customFighterRemainingFor(carrier: Ship, name?: string, ownFlightId?: number) {
        if (!name) return Infinity;
        if (!carrier.customFighter || !carrier.customFighter[name]) return 0;
        let declared = parseInt(carrier.customFighter[name], 10);
        let used = 0;
        getSystemArray(carrier).forEach(function (sys: ShipSystem) {
            if (!sys || !isDockHangar(sys)) return;
            if (Array.isArray(sys.hangarUsage)) {
                sys.hangarUsage.forEach(function (e) {
                    if (e.customFtrName !== name) return;
                    used += parseInt(e.flightSize || 1, 10);
                });
            }
            if (Array.isArray(sys.pendingDeployStartOrders)) {
                sys.pendingDeployStartOrders.forEach(function (o) {
                    if (parseInt(o.flightId, 10) === ownFlightId) return;
                    let f = window.gamedata.getShip(o.flightId);
                    if (!f || String(f.customFtrName || '') !== name) return;
                    //Multi-bay orders carry a per-bay count; single-bay orders omit it
                    //(the whole flight rides one bay). Use count when present so a flight
                    //spread across sibling bays isn't counted once per bay — same fix
                    //categoryCapRemainingFor already carries.
                    used += parseInt(o.count || f.flightSize || 1, 10);
                });
            }
        });
        return Math.max(0, declared - used);
    }

    // Mirrors HangarOps::categoryCapRemaining (PHP). Per-CARRIER cap for a custom
    // combat category (Hunter-Killers): ship.fighters[category] minus what's docked
    // (stored entries stamped hangarType=category) and pending across all bays.
    // Infinity for shared (size/shuttle) categories — no per-category gate there.
    function categoryCapRemainingFor(carrier: Ship, category: string, ownFlightId: number) {
        if (!isCustomCombatCategory(category)) return Infinity;
        let cat = String(category).toLowerCase().trim();
        let declared = 0;
        if (carrier.fighters) {
            for (let k in carrier.fighters) {
                if (String(k).toLowerCase().trim() === cat) { declared = parseInt(carrier.fighters[k], 10) || 0; break; }
            }
        }
        if (declared <= 0) return 0;
        let used = 0;
        getSystemArray(carrier).forEach(function (sys: ShipSystem) {
            if (!sys || !isDockHangar(sys)) return;
            if (Array.isArray(sys.hangarUsage)) {
                sys.hangarUsage.forEach(function (e) {
                    if (String(e.hangarType || '').toLowerCase().trim() !== cat) return;
                    used += parseInt(e.flightSize || 1, 10);
                });
            }
            if (Array.isArray(sys.pendingDeployStartOrders)) {
                sys.pendingDeployStartOrders.forEach(function (o) {
                    if (parseInt(o.flightId, 10) === ownFlightId) return;
                    let f = window.gamedata.getShip(o.flightId);
                    if (!f || categoryForFlight(f).toLowerCase().trim() !== cat) return;
                    //Multi-bay orders carry a per-bay count; single-bay orders omit it
                    //(the whole flight rides one bay). Use count when present so a flight
                    //spread across sibling bays isn't counted once per bay.
                    used += parseInt(o.count || f.flightSize || 1, 10);
                });
            }
        });
        return Math.max(0, declared - used);
    }

    // === LCV Rails (DockingCollar) — deployment-phase dock ===
    //
    // LCVs can't share a deploy hex with other ships, so they can't be placed on
    // the board next to a carrier and then dock. Instead they deploy-dock directly
    // onto a free LCV rail. State model parallels the fighter deploy-dock:
    //   rail.pendingLcvDeployStartOrders : [{shipId}]   client-side queue
    //   lcv.pendingLcvDeployDock         : {carrierId, railId} | undefined
    // On commit, DockingCollar.doIndividualNotesTransfer ships the queue as
    // {lcvDeployStarts:[{shipId}]}; the server marks the LCV removed + writes the
    // rail's lcvDocked note (HangarOps::processLcvDeployStartTransfer).

    function isLCVRailSys(sys: ShipSystem) {
        return !!(sys && (sys.isLCVRail || sys.name === 'dockingCollar'));
    }

    // A rail is free for a DEPLOY dock if it isn't destroyed, holds no docked LCV,
    // and has no pending deploy-start order already (one LCV per rail). The Firing-
    // phase pendingLcvDockOrders aren't relevant in Deployment (different turn).
    function lcvRailFreeForDeploy(carrier: Ship, rail: ShipSystem) {
        if (!isLCVRailSys(rail)) return false;
        if (window.shipManager.systems.isDestroyed(carrier, rail)) return false;
        if (rail.lcvDocked && rail.lcvDocked.shipId) return false;
        if (Array.isArray(rail.pendingLcvDeployStartOrders) && rail.pendingLcvDeployStartOrders.length > 0) return false;
        return true;
    }

    // Free LCV rails on $carrier available for a deploy dock (excluding $reclaimLcvId's
    // own queued rail so a re-open/re-route sees its own reservation as free).
    function freeLcvDeployRails(carrier?: Ship, reclaimLcvId?: Ship['id']) {
        if (!carrier || !Array.isArray(carrier.systems)) return [];
        return carrier.systems.filter(function (s: ShipSystem) {
            if (!isLCVRailSys(s)) return false;
            if (window.shipManager.systems.isDestroyed(carrier, s)) return false;
            if (s.lcvDocked && s.lcvDocked.shipId) return false;
            if (Array.isArray(s.pendingLcvDeployStartOrders)) {
                let blocked = s.pendingLcvDeployStartOrders.some(function (o) {
                    return parseInt(o.shipId, 10) !== parseInt(reclaimLcvId, 10);
                });
                if (blocked) return false;
            }
            return true;
        });
    }

    // True if $carrier can accept $lcv as a deploy-start dock: $carrier is one of
    // my ships being PLACED THIS turn (LCVs deploy-dock onto same-turn carriers,
    // like fighters) and has a free LCV rail. $lcv must be an LCV unit.
    // Placement turn, not arrival turn — see shipHasOpenableDockDialog.
    function carrierAcceptsLcvDeployDock(carrier: Ship, lcv: Ship) {
        if (!carrier || !lcv) return false;
        if (!window.gamedata.isMyShip(carrier)) return false;
        if (carrier.flight) return false;
        if (String(lcv.hangarRequired || '').toLowerCase() !== 'lcvs') return false;
        if (window.gamedata.isTerrain && window.gamedata.isTerrain(carrier.shipSizeClass, carrier.userid)) return false;
        if (window.shipManager.getTurnPlaced(carrier) !== window.gamedata.turn) return false;
        if (!arrivesOnSameTurn(carrier, lcv)) return false;  //must join the board together
        //Same slot/owner, as the fighter path has always required (findPendingFlightsForCarrier,
        //HangarOps::validateDeployBayOrders). A player's slots are separate fleets with separate
        //deployment boxes, so an LCV starting inside another fleet's carrier is nonsense - and the
        //server's LCV route has no slot check of its own, so this gate is the only one.
        if (parseInt(carrier.slot, 10) !== parseInt(lcv.slot, 10)) return false;
        if (parseInt(carrier.userid, 10) !== parseInt(lcv.userid, 10)) return false;
        return freeLcvDeployRails(carrier, lcv.id).length > 0;
    }

    // Spare LCV-rail capacity on $carrier for the deploy DOCK-TO button label.
    function freeLcvDeployRailCount(carrier: Ship, reclaimLcvId: Ship['id']) {
        return freeLcvDeployRails(carrier, reclaimLcvId).length;
    }

    // Queue $lcv to deploy-dock onto a free LCV rail of $carrier. $targetRail
    // (optional) docks onto that SPECIFIC rail when it's free (the per-rail
    // picker); omitted/occupied falls back to the first free rail. Sets the rail's
    // pendingLcvDeployStartOrders + the LCV's pendingLcvDeployDock marker.
    // Returns the chosen rail, or null.
    function queueLcvDeployDock(carrier?: Ship, lcv?: Ship, targetRail?: ShipSystem | null) {
        if (!carrier || !lcv) return null;
        if (lcv.pendingLcvDeployDock) unqueueLcvDeployDock(lcv);   //re-route: release old reservation
        let rails = freeLcvDeployRails(carrier, lcv.id);
        if (rails.length === 0) return null;
        let rail: ShipSystem | null = null;
        if (targetRail) {
            //Honour the explicit rail choice only if it's actually among this
            //carrier's free rails (defends against a stale picker selection).
            rail = rails.filter(function (r: ShipSystem) { return r.id === targetRail.id; })[0] || null;
        }
        if (!rail) rail = rails[0] as ShipSystem; // rails is non-empty (checked above)
        if (!Array.isArray(rail.pendingLcvDeployStartOrders)) rail.pendingLcvDeployStartOrders = [];
        rail.pendingLcvDeployStartOrders = [{ shipId: parseInt(lcv.id, 10) }];
        rail.pendingLcvDeployStartOrdersDirty = true;
        lcv.pendingLcvDeployDock = { carrierId: parseInt(carrier.id, 10), railId: parseInt(rail.id, 10) };
        if (typeof rail.refreshHangarTooltip === 'function') rail.refreshHangarTooltip();
        return rail;
    }

    // Remove $lcv from any rail's pendingLcvDeployStartOrders and clear its marker.
    // Idempotent. ⚠️ NO SNAP (revised 2026-09-11 to the Docking Bay's rule, user
    // request): an LCV may no longer share a hex with another ship during Deployment,
    // so the released LCV goes back to wherever it was placed, or stays unplaced for
    // the player to put down - it is never dropped onto the carrier's hex.
    function unqueueLcvDeployDock(lcv: Ship) {
        if (!lcv) return;
        //A Docking Bay ship shares this marker (see below) but not this release path.
        if (lcv.pendingLcvDeployDock && lcv.pendingLcvDeployDock.bay) { unqueueBayShipDeployDock(lcv); return; }
        let lcvId = parseInt(lcv.id, 10);

        for (const s of window.gamedata.ships || []) {
            if (!s || !Array.isArray(s.systems)) continue;
            s.systems.forEach(function (sys: ShipSystem) {
                if (!isLCVRailSys(sys) || !Array.isArray(sys.pendingLcvDeployStartOrders)) return;
                let before = sys.pendingLcvDeployStartOrders.length;
                sys.pendingLcvDeployStartOrders = sys.pendingLcvDeployStartOrders.filter(function (o) {
                    return parseInt(o.shipId, 10) !== lcvId;
                });
                if (sys.pendingLcvDeployStartOrders.length !== before) {
                    sys.pendingLcvDeployStartOrdersDirty = true;
                    if (typeof sys.refreshHangarTooltip === 'function') sys.refreshHangarTooltip();
                }
            });
        }
        delete lcv.pendingLcvDeployDock;
    }

    // === Docking Bay (WALKERS_OF_SIGMA_PLAN.md 3.14, Stage 16) — deployment-phase SHIP dock ===
    //
    // A Scribe / Pathfinder / Guideship may START the battle inside a friendly carrier's Docking
    // Bay, the carrier being placed this turn and arriving on the same turn (the fighter and LCV
    // deploy-docks' own rules). Queue: bay.pendingBayShipDeployStartOrders [{shipId, boxes,
    // phpclass}]; the server resolves it at commit (HangarOps::processBayShipDeployStartTransfer).
    //
    // ⭐ THE SHIP CARRIES THE LCV DEPLOY-DOCK MARKER, `pendingLcvDeployDock`, with `bay: true`
    // (D30). Every "this unit is inside a carrier, not on the board" test in the client already
    // reads it - getShipsInSameHex, validateAllDeployment, first-unit selection, the ballistic
    // layer - so the queued ship stops blocking its hex without a single one of them changing, and
    // two ordinary hulls still refuse to share one. What differs is only the release: an LCV is
    // snapped back onto the carrier's hex, which a HULL may not share, so a bay ship is simply
    // un-docked and left for the player to place.

    // May $carrier's bays hold $ship from the start of the battle? Returns the bay, or null.
    function freeBayForShipDeploy(carrier: Ship, ship: Ship) {
        if (!carrier || !ship || ship.flight || ship.mine || carrier.flight) return null;
        if (!window.gamedata.isMyShip(carrier) || !Array.isArray(carrier.systems)) return null;
        if (window.gamedata.isTerrain && window.gamedata.isTerrain(carrier.shipSizeClass, carrier.userid)) return null;
        if (window.shipManager.getTurnPlaced(carrier) !== window.gamedata.turn) return null;
        if (!arrivesOnSameTurn(carrier, ship)) return null;
        if (parseInt(carrier.slot, 10) !== parseInt(ship.slot, 10)) return null;
        if (parseInt(carrier.userid, 10) !== parseInt(ship.userid, 10)) return null;
        let boxes = HS.shipBoxesForUnitSize(ship.unitSize);
        for (let i = 0; i < carrier.systems.length; i++) {
            let bay = getSystemAt(carrier, i);
            if (!HS.bayDocksShipClass(bay, ship)) continue;
            if (window.shipManager.systems.isDestroyed(carrier, bay)) continue;
            if (bayFreeDeployBoxes(bay, ship.id) >= boxes) return bay;
        }
        return null;
    }

    // Boxes free in $bay for a deploy-docking ship. hangarFreeBoxes is already the answer for
    // anything - effectiveHangarBoxes nets out the ships held or queued - so only $reclaimShipId's
    // OWN queued boxes are handed back, for a re-open or a re-route.
    function bayFreeDeployBoxes(bay: ShipSystem, reclaimShipId?: number) {
        let free = hangarFreeBoxes(bay);
        if (reclaimShipId != null && Array.isArray(bay.pendingBayShipDeployStartOrders)) {
            bay.pendingBayShipDeployStartOrders.forEach(function (o) {
                if (parseInt(o.shipId, 10) === parseInt(reclaimShipId, 10)) free += parseInt(o.boxes || 0, 10);
            });
        }
        return free;
    }

    function carrierAcceptsBayShipDeployDock(carrier: Ship, ship: Ship) {
        return !!freeBayForShipDeploy(carrier, ship);
    }

    // Queue $ship into $carrier's bay. Returns the bay, or null.
    function queueBayShipDeployDock(carrier?: Ship, ship?: Ship) {
        if (!carrier || !ship) return null;
        if (ship.forcedDeployDock && ship.pendingLcvDeployDock) return null;   //aboard its legacy opener by rule
        if (ship.pendingLcvDeployDock) unqueueLcvDeployDock(ship);   //re-route: release the old reservation
        let bay = freeBayForShipDeploy(carrier, ship);
        if (!bay) return null;
        if (!Array.isArray(bay.pendingBayShipDeployStartOrders)) bay.pendingBayShipDeployStartOrders = [];
        bay.pendingBayShipDeployStartOrders.push({
            shipId: parseInt(ship.id, 10),
            boxes: HS.shipBoxesForUnitSize(ship.unitSize),
            phpclass: String(ship.phpclass)
        });
        bay.pendingBayShipDeployStartOrdersDirty = true;
        ship.pendingLcvDeployDock = { carrierId: parseInt(carrier.id, 10), railId: parseInt(bay.id, 10), bay: true };
        if (typeof bay.refreshHangarTooltip === 'function') bay.refreshHangarTooltip();
        return bay;
    }

    // Release $ship from every bay's deploy queue and clear its marker. Idempotent. No snap -
    // a hull may not share its carrier's hex, so it goes back to wherever it was (or unplaced).
    function unqueueBayShipDeployDock(ship: Ship) {
        if (!ship) return;
        //Arrived aboard a legacy-drive opener (a reinforcement): docked by rule, not by choice, and
        //has nowhere else to be - same as unqueueDeployStartDock's guard for a fighter.
        if (ship.forcedDeployDock) return;
        let shipId = parseInt(ship.id, 10);
        for (const s of window.gamedata.ships || []) {
            if (!s || !Array.isArray(s.systems)) continue;
            s.systems.forEach(function (sys: ShipSystem) {
                if (!HS.isDockingBaySys(sys) || !Array.isArray(sys.pendingBayShipDeployStartOrders)) return;
                let before = sys.pendingBayShipDeployStartOrders.length;
                sys.pendingBayShipDeployStartOrders = sys.pendingBayShipDeployStartOrders.filter(function (o) {
                    return parseInt(o.shipId, 10) !== shipId;
                });
                if (sys.pendingBayShipDeployStartOrders.length !== before) {
                    sys.pendingBayShipDeployStartOrdersDirty = true;
                    if (typeof sys.refreshHangarTooltip === 'function') sys.refreshHangarTooltip();
                }
            });
        }
        delete ship.pendingLcvDeployDock;
    }

    return {
        carrierAcceptsBayShipDeployDock: carrierAcceptsBayShipDeployDock,
        queueBayShipDeployDock:       queueBayShipDeployDock,
        unqueueBayShipDeployDock:     unqueueBayShipDeployDock,
        shipHasOpenableDockDialog:    shipHasOpenableDockDialog,
        shipHasUndockableDeployDocks: shipHasUndockableDeployDocks,
        carrierAcceptsFlightDeployDock: carrierAcceptsFlightDeployDock,
        arrivesOnSameTurn:            arrivesOnSameTurn,
        carrierAcceptsLcvDeployDock:  carrierAcceptsLcvDeployDock,
        freeLcvDeployRailCount:       freeLcvDeployRailCount,
        freeLcvDeployRails:           freeLcvDeployRails,
        queueLcvDeployDock:           queueLcvDeployDock,
        unqueueLcvDeployDock:         unqueueLcvDeployDock,
        findPendingFlightsForCarrier: findPendingFlightsForCarrier,
        eligibleHangarsForFlight:     eligibleHangarsForFlight,
        queueDeployStartDock:         queueDeployStartDock,
        autoQueueDockOnCarrier:       autoQueueDockOnCarrier,
        unqueueDeployStartDock:       unqueueDeployStartDock,
        hangarFreeBoxes:              hangarFreeBoxes,
        distributeFlightAcrossHangars: distributeFlightAcrossHangars,
        planFlightsIntoCarrier:       planFlightsIntoCarrier
    };
}

// The four globals the legacy file defined AFTER its IIFE, assigned onto the loader target (as
// anonymous function expressions, so their names stay '' like the legacy ones). They call each
// other through window, as the legacy code did.
export function publishDeploymentDockGlobals(target: Window): void {

    // Walk every hangar-family system in the game and refresh its tooltip data.
    // Shared step of refreshDeploymentUIForDeployStart + refreshFiringHangarTooltips.
    // Sledgehammer-but-cheap: each refresh is just a couple of array walks over
    // already-in-memory state. Refreshing all ships keeps the callers phase-agnostic
    // and avoids the dialogs having to enumerate which carriers they touched.
    // (isDockHangar lives inside the IIFE scope above and is NOT visible here, so
    // the name check is inlined — Stage 16: a catapult is a dock hangar too; Fighter
    // Rails and LCV rails likewise have refreshable hangar tooltips.)
    target.refreshAllHangarTooltips = function () {
        try {
            for (const s of window.gamedata.ships || []) {
                if (!s || !Array.isArray(s.systems)) continue;
                s.systems.forEach(function (sys: ShipSystem) {
                    if (sys && (sys.name === 'hangar' || sys.name === 'catapult' || sys.name === 'fighterRail' || sys.name === 'dockingCollar') && typeof sys.refreshHangarTooltip === 'function') {
                        sys.refreshHangarTooltip();
                    }
                });
            }
        } catch (e) {
            //fail-soft: tooltip refresh is cosmetic
        }
    };

    // Refresh after the dock dialog commits:
    //   1. Re-check the deployment commit gate — a flight newly queued for dock no
    //      longer needs a position; one un-queued does.
    //   2. Force the icon container to re-evaluate visibility so docked flights
    //      hide and un-docked flights reappear immediately (without this, the
    //      IdleAnimationStrategy.update only fires on consumeGamedata events, so
    //      icons stay stale until the next gamedata refresh).
    //   3. Refresh each touched hangar's tooltip so the "Carrying" / "Stored Craft"
    //      lines show the queued flights right away.
    // Switch the currently-selected ship in the active phase strategy. Used after
    // a successful dock so the player isn't left holding a now-invisible flight as
    // the selectedShip — instead, focus moves to the carrier so the next action
    // (move it, dock more flights, end deployment) reads naturally.
    target.selectShipInDeploymentPhase = function (ship) {
        if (!ship) return;
        try {
            let ps = window.webglScene && window.webglScene.phaseDirector
                ? window.webglScene.phaseDirector.phaseStrategy
                : null;
            if (ps && typeof ps.setSelectedShip === 'function') {
                //setSelectedShip already calls deselectShip on the prior selectedShip
                //via the base PhaseStrategy implementation.
                ps.setSelectedShip(ship);
            }
        } catch (e) { /* fail-soft */ }
    };

    target.refreshDeploymentUIForDeployStart = function () {
        //Step 1: re-evaluate commit-button readiness via the existing global helper.
        if (typeof window.validateAllDeploymentGlobal === 'function'
            && typeof window.gamedata !== 'undefined'
            && typeof window.gamedata.showCommitButton === 'function') {
            try {
                //An empty array makes per-slot bounding-box checks fail-soft; that's
                //fine because flights newly queued for dock are SKIPPED in the
                //validator (see DeploymentPhaseStrategy.validateAllDeployment).
                if (window.validateAllDeploymentGlobal(window.gamedata, window._deploymentSprites || [])) {
                    window.gamedata.showCommitButton();
                }
            } catch (e) {
                //fail-soft: a stale gamedata reference shouldn't break the dialog flow
            }
        }

        //Step 2: nudge the phase strategy to re-run consumeGamedata so the
        //IdleAnimationStrategy hides newly-docked flight icons (shouldBeHidden now
        //returns true) and shows un-docked ones again. Without this the icons
        //stay visually stale until the next server reload.
        try {
            let ps = window.webglScene && window.webglScene.phaseDirector
                ? window.webglScene.phaseDirector.phaseStrategy
                : null;
            if (ps && typeof ps.consumeGamedata === 'function') {
                ps.consumeGamedata();
            }
            //A ship carrying an Energy Draining Net that went into (or came out of) a hangar changes
            //the Net field's preview - it projects nothing while aboard (WALKERS_OF_SIGMA_PLAN.md 3.14b).
            if (ps && typeof ps.syncEdfNetPreview === 'function') {
                ps.syncEdfNetPreview();
            }
            //...and a ship's field disc, which is not drawn while it is aboard or back on its off-map
            //marker (PhaseStrategy.isOffBoardForEdf).
            if (ps && typeof ps.syncAllEdfFields === 'function') {
                ps.syncAllEdfFields();
            }
            //Issue 3: any currently-open systemInfo (e.g. the hangar tooltip)
            //is mounted with stale props because React class components don't
            //re-render on data mutation. Unmount it here so the next hover
            //re-mounts with the live system.data. Cheaper than rebuilding the
            //tree manually.
            if (ps && typeof ps.hideSystemInfo === 'function') {
                ps.hideSystemInfo(true);
            }
        } catch (e) {
            //fail-soft: an inactive renderer shouldn't break the dialog flow
        }

        //Step 3: refresh hangar tooltips so the carrier's system info shows the
        //newly-queued/cancelled flights in the Carrying / Stored Craft lines.
        window.refreshAllHangarTooltips();
    };

    // Stage 10.2: sibling helper for the Firing-Phase dialogs (hangarLaunch,
    // hangarDock, hangarRecover). Same shape as refreshDeploymentUIForDeployStart
    // but skips the deployment-specific commit-gate re-check and the
    // consumeGamedata nudge (flight icons don't hide/unhide on queued firing
    // orders — orders only resolve at end of turn). Keeps the systemInfo
    // unmount so an open hangar tooltip re-mounts on next hover with the
    // projected pendingDockOrders / pendingLaunchOrders from refreshHangarTooltip.
    target.refreshFiringHangarTooltips = function () {
        //Step 1: unmount any currently-open systemInfo so the next hover
        //re-mounts with the live (now-projected) system.data. Mirrors the
        //hideSystemInfo step in refreshDeploymentUIForDeployStart.
        try {
            let ps = window.webglScene && window.webglScene.phaseDirector
                ? window.webglScene.phaseDirector.phaseStrategy
                : null;
            if (ps && typeof ps.hideSystemInfo === 'function') {
                ps.hideSystemInfo(true);
            }
        } catch (e) {
            //fail-soft: an inactive renderer shouldn't break the dialog flow
        }

        //Step 2: walk every hangar in the game and refresh its tooltip data.
        window.refreshAllHangarTooltips();
    };
}
