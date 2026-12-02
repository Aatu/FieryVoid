// Port of client/hangarShared.js (published as window.HangarShared).
//
// A singleton module, as in the legacy file: createHangarShared() is the legacy IIFE and returns the same object of
// functions. It is pure (no globals), and is loaded on the game and lobby pages.
// Ported by the checked mechanical conversion (TYPESCRIPT_CLIENT_LOG.md, batch 14).

// --- The legacy file's header ---
// ============================================================================
// Shared client-side hangar helpers — the SINGLE mirror of the server-side
// HangarOps eligibility / box-accounting gates (each function names its PHP
// counterpart). Extracted 2026-07-12 from three drifting per-file copies in
// DeploymentDock.js / shipTooltipFireMenu.js / confirm.js — see
// HANGAR_OPERATIONS_PLAN.md §10 ("Flagged for a future refactor" → Tier-2
// shared-helpers extraction).
//
// LOAD ORDER: game.php AND gamelobby.php load this file BEFORE every consumer
// (DeploymentDock.js aliases these at script-evaluation time; confirm.js /
// shipTooltipFireMenu.js resolve them at call time). Everything here is PURE —
// no gamedata / shipManager / jQuery access — so nothing else must load first.
//
// baseSystems.js (Hangar.refreshHangarTooltip's nested boxesPerCraftOf) keeps
// its own tiny copy ON PURPOSE: the model files stay self-contained so a page
// that loads only the model layer never depends on this file.
// ============================================================================

// eslint-disable-next-line @typescript-eslint/no-explicit-any
import type { ShipSystem } from './model/shipSystem';
import type { DamageEntry } from './types/entries';
import type { Ship, ShipBlueprint } from './model/ship';
import type { BayShipOrder, HangarUsageEntry } from './types/system';
import { getSystemArray, items } from './model/accessors';
type Any = any;

export function createHangarShared() {

    // A system the fighter dock/launch pipeline treats as a hangar bay:
    // ordinary hangar, Catapult (Stage 16) or Fighter Rail. NOT DockingCollar
    // (LCV rails bypass the fighter stash pipeline) — LCV checks gate on
    // isLCVRail / name 'dockingCollar' separately. NOTE a ShadowHangar keeps
    // name === 'hangar', so it passes this check — callers that must exclude
    // integrated-fighter bays gate on sys.isShadowHangar themselves.
    function isDockHangar(sys?: ShipSystem | null) {
        return !!(sys && (sys.name === 'hangar' || sys.name === 'catapult' || sys.name === 'fighterRail'));
    }

    function isCatapultSys(sys: ShipSystem | null | undefined) {
        return !!(sys && (sys.isCatapult || sys.name === 'catapult'));
    }

    // Effective capacity in BOXES FOR FIGHTERS: a catapult is a single-fighter rail
    // (flat 1, its extra boxes are structural HP and it operates regardless of damage);
    // an ordinary hangar/rail is maxhealth minus damage that got past armour; a Docking
    // Bay also nets out the ships it holds and reads 0 on a turn its ships have claimed
    // it (one craft type per turn). Mirrors HangarOps::effectiveCapacity (PHP).
    function effectiveHangarBoxes(hangar: ShipSystem) {
        if (!hangar) return 0;
        if (isCatapultSys(hangar)) return 1;
        let netDamage = 0;
        if (Array.isArray(hangar.damage)) {
            hangar.damage.forEach(function (d: DamageEntry) {
                netDamage += Math.max(0, parseInt(d.damage || 0, 10) - parseInt(d.armour || 0, 10));
            });
        }
        let boxes = Math.max(0, parseInt(hangar.maxhealth, 10) - netDamage);
        if (isDockingBaySys(hangar)) {
            if (bayClaimedByShips(hangar)) return 0;
            boxes = Math.max(0, boxes - bayShipBoxesHeld(hangar));
        }
        return boxes;
    }

    // ---- WALKERS_OF_SIGMA_PLAN.md 3.14 (Stage 16): the Docking Bay ----
    // A Hangar (name 'hangar', so every fighter helper here still sees it) that also docks
    // whole SHIPS. Committed ships are bay.shipsDocked [{shipId, phpclass, boxes, dockTurn}]
    // with a server-stamped box cost; a QUEUED ship order carries its own `boxes` (stamped
    // by the client when it queues, ignored by the server, which prices the ship itself) so
    // these stay pure.
    function isDockingBaySys(sys: ShipSystem) {
        return !!(sys && sys.isDockingBay);
    }

    // Box cost of one ship - its unitSize read exactly as a superheavy fighter's (D18).
    function shipBoxesForUnitSize(unitSize: number | string | null | undefined) {
        return Math.ceil(boxesPerCraftFromUnitSize(unitSize));
    }

    function sumOrderBoxes(orders: BayShipOrder[] | undefined) {
        let n = 0;
        if (Array.isArray(orders)) orders.forEach(function (o) { n += parseInt((o && o.boxes) || 0, 10); });
        return n;
    }

    // Boxes the bay's ships hold or have claimed: committed + queued deploy-docks + queued docks.
    function bayShipBoxesHeld(bay: ShipSystem) {
        if (!isDockingBaySys(bay)) return 0;
        let n = 0;
        if (Array.isArray(bay.shipsDocked)) {
            bay.shipsDocked.forEach(function (e) { n += parseInt((e && e.boxes) || 0, 10); });
        }
        // Stage 19 (3.14a): a ship RIDING the hull mid-manoeuvre has already claimed its boxes and
        // keeps them for the whole ride - the arrival next turn must have somewhere to go. Mirrors
        // HangarOps::dockedShipBoxes, which counts shipsAttaching for the same reason.
        if (Array.isArray(bay.shipsAttaching)) {
            bay.shipsAttaching.forEach(function (e) { n += parseInt((e && e.boxes) || 0, 10); });
        }
        return n + sumOrderBoxes(bay.pendingBayShipDeployStartOrders) + sumOrderBoxes(bay.pendingBayShipDockOrders);
    }

    // May $bay take $ship at all? Mirrors HangarOps::bayDocksShipClass - the class is simply listed
    // or it is not. (Until Stage 19 the Waymarker was additionally refused here, because its
    // two-turn procedure was deferred; it now docks like anything else, just slowly.)
    function bayDocksShipClass(bay: ShipSystem, ship?: ShipBlueprint) {
        if (!isDockingBaySys(bay) || !ship || ship.flight) return false;
        let cls = String(ship.phpclass || '');
        return Array.isArray(bay.dockableShipClasses) && bay.dockableShipClasses.indexOf(cls) !== -1;
    }

    // Does this class use the two-turn ride (WALKERS_OF_SIGMA_PLAN.md 3.14a)? Mirrors
    // HangarOps::bayShipIsTwoTurn. Read to LABEL a row and word a confirmation, never to refuse one.
    function bayShipIsTwoTurn(bay?: ShipSystem | null, phpclass?: string | null) {
        return !!(bay && Array.isArray(bay.twoTurnShipClasses)
            && bay.twoTurnShipClasses.indexOf(String(phpclass || '')) !== -1);
    }

    // One craft TYPE per turn (D17): queued ship dock/launch orders claim the bay for ships...
    function bayClaimedByShips(bay: ShipSystem) {
        if (!isDockingBaySys(bay)) return false;
        // Stage 19: a rider holds the bay for the WHOLE manoeuvre, not just the turn it was ordered
        // - the bay is physically occupied by it. Mirrors DockingBay::hasShipOrdersThisTurn.
        if (Array.isArray(bay.shipsAttaching) && bay.shipsAttaching.length > 0) return true;
        return (Array.isArray(bay.pendingBayShipDockOrders) && bay.pendingBayShipDockOrders.length > 0)
            || (Array.isArray(bay.pendingBayShipLaunchOrders) && bay.pendingBayShipLaunchOrders.length > 0);
    }

    // ...and queued fighter dock/launch orders claim it for fighters.
    function bayClaimedByFighters(bay: ShipSystem) {
        if (!isDockingBaySys(bay)) return false;
        let docking = Array.isArray(bay.pendingDockOrders)
            && bay.pendingDockOrders.some(function (o) { return parseInt((o && o.count) || 0, 10) > 0; });
        let launching = Array.isArray(bay.pendingLaunchOrders)
            && bay.pendingLaunchOrders.some(function (o) { return parseInt((o && o.size) || 0, 10) > 0; });
        return docking || launching;
    }

    // Hangar boxes a single craft occupies. A unitSize<1 craft (Vorlon Assault
    // Fighter et al.) needs more than one box each; a unitSize>1 ultralight
    // (Zorth) packs several per box and costs a FRACTIONAL 1/unitSize boxes
    // (0.5). Mirrors HangarOps::boxesPerCraftForClass (PHP).
    function boxesPerCraftFromUnitSize(unitSize?: number | string | null) {
        let u = (unitSize != null) ? parseFloat(unitSize) : 1;
        if (u > 0 && u < 1) return Math.ceil(1 / u);   // superheavy: >1 box/craft
        if (u > 1) return 1 / u;                        // ultralight: fractional box/craft
        return 1;
    }

    // Per-craft box cost of a stored hangarUsage entry: the server stamps
    // boxesPerCraft on such entries (float: fractional 0.5 round-trips);
    // fall back to deriving from unitSize. Mirrors HangarOps::boxesPerCraftForEntry.
    function boxesPerCraftForEntry(entry: HangarUsageEntry) {
        if (entry && entry.boxesPerCraft) {
            let b = parseFloat(entry.boxesPerCraft);
            return b > 0 ? b : 1;
        }
        return boxesPerCraftFromUnitSize(entry ? entry.unitSize : 1);
    }

    // Boxes occupied by an entry/flight in $hangar — a catapult counts craft
    // 1:1; ordinary hangars charge the per-craft box cost. NOTE: does NOT read
    // multi-bay occupancy lists — callers that need occupancy-aware accounting
    // (the firing-phase dock dialog, window.hangarUsedBoxesOnBay) layer that on
    // top themselves.
    function entryBoxesInHangar(hangar: ShipSystem, entry: HangarUsageEntry) {
        let n = parseInt(entry.flightSize || 1, 10);
        return isCatapultSys(hangar) ? n : n * boxesPerCraftForEntry(entry);
    }

    function craftBoxesInHangar(hangar: ShipSystem | null, count?: number | string | null, unitSize?: number | string | null) { // hangar null: DeploymentDock's per-craft cost with no bay
        let n = parseInt(count || 0, 10);
        return isCatapultSys(hangar) ? n : n * boxesPerCraftFromUnitSize(unitSize);
    }

    // Mirrors HangarOps::trueSizeOf (PHP): an explicit hangarRequired wins;
    // generic 'fighters'/'normal' falls back to jinkinglimit-based
    // classification (the same buckets checkChoices() in gamelobby.js uses).
    function categoryForFlight(flight: Ship) {
        let req = String(flight.hangarRequired || '').trim();
        let lower = req.toLowerCase();
        if (lower === '' || lower === 'fighters' || lower === 'normal') {
            let jink = parseInt(flight.jinkinglimit || 0, 10);
            if (jink >= 99) return 'ultralight';
            if (jink >= 10) return 'light';
            if (jink >= 8)  return 'medium';
            if (jink >= 6)  return 'heavy';
            return 'medium';
        }
        return req;
    }

    // Mirrors HangarOps::hangarAcceptsFighterClass (PHP). A hangar that declares
    // a non-empty allowedFighterClasses list accepts ONLY flights whose phpclass
    // is in it (e.g. the GaimSuom's Reska-only bays); empty/absent = unrestricted.
    function hangarAcceptsFighterClass(sys: ShipSystem, flight?: ShipBlueprint | null) {
        if (!sys) return false;
        let allowed = sys.allowedFighterClasses;
        if (!Array.isArray(allowed) || allowed.length === 0) return true;   //unrestricted bay
        let cls = flight ? String(flight.phpclass) : '';
        return allowed.indexOf(cls) !== -1;
    }

    // Mirrors HangarOps::bayReservesFighterClass (PHP). True only when the bay
    // SPECIFICALLY reserves this flight's class (non-empty allow-list containing
    // it) — used to sort fill order so a Reska fills the Suom's Reska-only bay
    // before spilling into the universal primary that the medium Koist needs.
    function bayReservesFighterClass(sys: ShipSystem, flight?: ShipBlueprint) {
        if (!sys) return false;
        let allowed = sys.allowedFighterClasses;
        if (!Array.isArray(allowed) || allowed.length === 0) return false;   //unrestricted — not a reservation
        let cls = flight ? String(flight.phpclass) : '';
        return allowed.indexOf(cls) !== -1;
    }

    // Mirrors HangarOps::bayReservesFlight (PHP). The auto-fill PRIORITY predicate:
    // a bay is reserved for this flight by its phpclass allow-list OR by an EXACT
    // hangarType category match (a bay typed 'ultralight' is reserved for ultralight
    // flights). Reserved bays fill ahead of universal bays that merely accept the
    // flight via the size hierarchy. "Exact" is deliberate — a 'light' bay accepts
    // ultralights but does NOT reserve them; universal 'fighters'/'normal' reserve
    // nothing. Ordering only, never eligibility.
    function bayReservesFlight(sys: ShipSystem, flight: Ship) {
        if (!sys) return false;
        if (bayReservesFighterClass(sys, flight)) return true;
        let hType = String(sys.hangarType || '').toLowerCase().trim();
        if (hType === '' || hType === 'fighters' || hType === 'normal') return false;
        return hType === String(categoryForFlight(flight)).toLowerCase().trim();
    }

    // Auto-fill order for a FIGHTER flight - mirror of HangarOps::bayFillRank. Bays reserved for it
    // first (bayReservesFlight), ordinary bays next, a Docking Bay LAST: its boxes are the only ones a
    // ship can use, so fighters leave them free while any other bay has room (user, 2026-09-11).
    // Ordering only, never eligibility.
    function bayFillRank(sys: ShipSystem, flight: Ship) {
        if (bayReservesFlight(sys, flight)) return 0;
        return isDockingBaySys(sys) ? 2 : 1;
    }

    function lowerKeys(obj: Record<string, unknown>) {
        let out: Record<string, unknown> = {};
        for (let k in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, k)) {
                out[String(k).toLowerCase()] = obj[k];
            }
        }
        return out;
    }

    // Mirrors HangarOps::hangarAcceptsCategory (PHP) — combat-fighter size
    // hierarchy plus shuttle/BP compatibility. Universal 'fighters'/'normal'
    // slots derive their permissions from the ship's $fighters declaration when
    // ship is provided (handles multi-category carriers like Decurion/Falenna).
    // Keep in sync with the server helper so the eligibility gates match
    // end-of-turn validation.
    function hangarAcceptsCategory(hangarType?: string | null, category?: string, ship?: ShipBlueprint | null) {
        let hType = String(hangarType || '').toLowerCase().trim();
        let cat   = String(category   || '').toLowerCase().trim();
        if (hType === '' || cat === '') return false;
        let rank: Any = { ultralight: 1, light: 2, medium: 3, heavy: 4 }; // Any: looked up by any category (undefined off the size scale) and compared unguarded

        if (hType === cat) return true;
        if (rank[hType] && rank[cat]) return rank[cat] <= rank[hType];
        if ((cat === 'shuttles' || cat === 'minesweeping shuttles') && rank[hType]) return true;

        //Breaching Pods: dedicated BP slot (exact-match above), Assault Shuttle
        //slot, or ANY combat fighter slot (heavy/medium/light/ultralight).
        if (cat === 'breaching pods') {
            if (hType === 'assault shuttles') return true;
            if (rank[hType]) return true;
        }

        if (hType === 'fighters' || hType === 'normal') {
            if (cat === 'shuttles' || cat === 'minesweeping shuttles') return true;
            if (!ship || !ship.fighters) {
                if (rank[cat]) return true;
                return false;
            }
            let declared = lowerKeys(ship.fighters);
            if (rank[cat]) {
                if (declared['normal']) return true;
                let sizes = ['heavy', 'medium', 'light', 'ultralight'];
                for (let i = 0; i < sizes.length; i++) {
                    if (!declared[sizes[i]!]) continue;
                    if (rank[cat] <= rank[sizes[i]!]) return true;
                }
                return false;
            }
            if (cat === 'assault shuttles') return !!declared['assault shuttles'];
            if (cat === 'breaching pods') {
                if (declared['breaching pods']) return true;
                if (declared['assault shuttles']) return true;
                if (declared['normal']) return true;
                if (declared['heavy']) return true;
                if (declared['medium']) return true;
                if (declared['light']) return true;
                if (declared['ultralight']) return true;
                return false;
            }
            //Categories bound to DEDICATED systems never ride a universal fighter
            //bay: 'superheavy' lives in the catapult, 'lcvs' on DockingCollar rails
            //(mirrors the PHP guard — Stormfalcon's superheavy declaration must not
            //open its 14-box hangar to the Sky Serpent).
            if (cat === 'superheavy' || cat === 'lcvs') return false;
            //Custom combat category (e.g. 'Hunter-Killers'): universal bay accepts it
            //when the ship declares that exact category. allowedFighterClasses still
            //gates the actual phpclass.
            if (declared[cat]) return true;
            return false;
        }
        return false;
    }

    // Mirrors HangarOps::isCustomCombatCategory (PHP). A category the fleet-
    // builder routes through its isolated per-name pool (currently only
    // 'Hunter-Killers'), NOT the shared size hierarchy or shuttle/BP families.
    function isCustomCombatCategory(category?: string) {
        let cat = String(category || '').toLowerCase().trim();
        if (cat === '') return false;
        let shared: Record<string, number> = { 'heavy':1,'medium':1,'light':1,'ultralight':1,'normal':1,
            'shuttles':1,'minesweeping shuttles':1,'cargo shuttles':1,'medical shuttles':1,
            'lifeboats':1,'assault shuttles':1,'breaching pods':1,'superheavy':1,'lcvs':1 };
        return !shared[cat];
    }

    // Hangar display label for the dock dialogs: catapults and rails are
    // numbered across the carrier ("Catapult N" / "Fighter Rail N"); ordinary
    // hangars get a ship-location prefix (Main/Front/Aft/Port/Stbd) with
    // per-prefix disambiguation, grouping SixSidedShip sub-locations (31/32,
    // 41/42) under one prefix. (The LAUNCH dialog keeps its own sequential
    // labeller — different, stateful shape.)
    function hangarLabelFor(carrier: ShipBlueprint, hangar?: ShipSystem | null) {
        if (hangar && (hangar.isCatapult || hangar.name === 'catapult')) {
            let cats = getSystemArray(carrier).filter(function (s: ShipSystem) { return s && (s.isCatapult || s.name === 'catapult'); });
            if (cats.length <= 1) return 'Catapult';
            return 'Catapult ' + (cats.indexOf(hangar) + 1);
        }
        if (hangar && (hangar.isRail || hangar.name === 'fighterRail')) {
            let rails = getSystemArray(carrier).filter(function (s: ShipSystem) { return s && (s.isRail || s.name === 'fighterRail'); });
            if (rails.length <= 1) return 'Fighter Rail';
            return 'Fighter Rail ' + (rails.indexOf(hangar) + 1);
        }
        let groupOf = function (l: number) {
            if (l === 31 || l === 32) return 3;
            if (l === 41 || l === 42) return 4;
            return l;
        };
        let prefix = (function (loc) {
            let l = parseInt(loc, 10);
            if (l === 0) return 'Main';
            if (l === 1) return 'Front';
            if (l === 2) return 'Aft';
            if (l === 3 || l === 31 || l === 32) return 'Port';
            if (l === 4 || l === 41 || l === 42) return 'Stbd';
            return 'Hangar';
        })((hangar as ShipSystem).location); // TYPE-ODDITY: read unguarded, though the checks above allow a missing hangar
        let siblings = getSystemArray(carrier).filter(function (s: ShipSystem) {
            if (!s || s.name !== 'hangar') return false;     //hangars only — catapults/rails labelled separately
            return groupOf(parseInt(s.location, 10)) === groupOf(parseInt((hangar as ShipSystem).location, 10)); // as above
        });
        if (siblings.length <= 1) return prefix + ' Hangar';
        let idx = siblings.indexOf(hangar as ShipSystem); // as above
        return prefix + ' Hangar ' + (idx + 1);
    }

    function hangarLabelByIdFor(carrier: ShipBlueprint, hangarId: number | string) {
        for (const sys of items(carrier.systems)) {
            if (isDockHangar(sys) && sys.id === hangarId) return hangarLabelFor(carrier, sys);
        }
        return 'Hangar';
    }

    // ---- ELITE / POOR CREW (Enhancements ELITE_CREW / POOR_CREW) ----
    // Signed crew level for a ship: >0 Elite, <0 Poor, 0 ordinary. Read off the
    // enhancementOptions tuple (ID, name, count, ...) because that is the ONE
    // representation both pages have - the lobby builds its ships from the static
    // blueprint and never sees a server-side crew field, and the derived value the
    // game screen IS sent (ship.crewTurnDelayMod) is a turn-delay modifier, not a level.
    // Mirrors BaseShip::getCrewQuality (PHP).
    function crewQualityOf(ship: ShipBlueprint) {
        if (!ship || !Array.isArray(ship.enhancementOptions)) return 0;
        let level = 0;
        for (let i = 0; i < ship.enhancementOptions.length; i++) {
            let row = ship.enhancementOptions[i];
            if (!row) continue;
            let count = parseInt(row[2], 10) || 0;
            if (count <= 0) continue;
            if (row[0] === 'ELITE_CREW') level += count;
            else if (row[0] === 'POOR_CREW') level -= count;
        }
        return level;
    }

    // "Poor Crew cannot purchase Armed Shuttles, or accommodate them in Fleet Checker."
    // Such a hull's default-shuttle pool contributes NO armed-shuttle berths to the fleet,
    // though it still receives its own (unarmed) default shuttles. Server twin:
    // HangarOps::crewBlocksArmedShuttles, which makes the same exclusion on the two
    // server-side paths that apportion bought armed shuttles across carriers.
    function crewBlocksArmedShuttles(ship: ShipBlueprint) {
        return crewQualityOf(ship) < 0;
    }

    return {
        crewQualityOf:             crewQualityOf,
        crewBlocksArmedShuttles:   crewBlocksArmedShuttles,
        isDockHangar:              isDockHangar,
        isCatapultSys:             isCatapultSys,
        effectiveHangarBoxes:      effectiveHangarBoxes,
        isDockingBaySys:           isDockingBaySys,
        shipBoxesForUnitSize:      shipBoxesForUnitSize,
        bayShipBoxesHeld:          bayShipBoxesHeld,
        bayDocksShipClass:         bayDocksShipClass,
        bayShipIsTwoTurn:          bayShipIsTwoTurn,
        bayClaimedByShips:         bayClaimedByShips,
        bayClaimedByFighters:      bayClaimedByFighters,
        boxesPerCraftFromUnitSize: boxesPerCraftFromUnitSize,
        boxesPerCraftForEntry:     boxesPerCraftForEntry,
        entryBoxesInHangar:        entryBoxesInHangar,
        craftBoxesInHangar:        craftBoxesInHangar,
        categoryForFlight:         categoryForFlight,
        hangarAcceptsFighterClass: hangarAcceptsFighterClass,
        bayReservesFighterClass:   bayReservesFighterClass,
        bayReservesFlight:         bayReservesFlight,
        bayFillRank:               bayFillRank,
        hangarAcceptsCategory:     hangarAcceptsCategory,
        isCustomCombatCategory:    isCustomCombatCategory,
        hangarLabelFor:            hangarLabelFor,
        hangarLabelByIdFor:        hangarLabelByIdFor
    };
}
