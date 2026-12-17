// Port of client/ew.js (published as window.ew on game.php).
//
// One object literal, as in the legacy file, same keys and order; createEw() builds a fresh one per load.
// Collaborators (gamedata, shipManager, mathlib, officers, nebula, savedOrders, confirm, webglScene...) are
// read from window at call time, as the legacy bare names were. Deliberate, commented changes: the
// `var foew`/`var fdew` declared in both branches of an if became one `let` before it, and the two calls to
// the long-gone `drawEntities()` go through legacyBareGlobal, so they still throw a ReferenceError.
import { legacyBareGlobal } from './legacyCompat';
import type { Ship } from './model/ship';
import type { EWEntry, FireOrder } from './types/entries';
import { itemAt, valuesOf } from './model/accessors';
import type { ShipSystem, Weapon } from './model/shipSystem';
import type { Offset } from './model/hexagon/Offset';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** One working EW Detector, as collectEwDetectors lists it: its team, where it projects from, its range. */
export interface EwDetector {
    team: number;
    pos: Offset;
    range: number;
}

export function createEw() {
return {
    getScannerOutput: function getScannerOutput(ship: Ship) {
        let ret = 0;

        if (window.shipManager.isAdrift(ship)) return 0;

        if (ship.flight){
			if(ship.minesweeper){
                return Math.floor(ship.offensivebonus);                 
            }else{
                return Math.floor(ship.offensivebonus / 2); //Normal Fighters can assign OB to mine detection and get half (round down) the equivalent in mine detection EW
            }    
        }
        for (const system of valuesOf(ship.systems)) {

            if (system.outputType === "EW") {
                let output = window.shipManager.systems.getOutput(ship, system);

                if (output > 0) {
                    ret += output;
                }
            }
        }

        /*if (ship.base)*/{
            let primary = window.shipManager.getPrimaryCnC(ship);
            if (primary && window.shipManager.criticals.hasCritical(primary, "RestrictedEW")) {
                ret -= 2 * window.shipManager.criticals.hasCritical(primary, "RestrictedEW"); //-2 does stack!
            }
            //GTS - a BSG hybrid's Sensor Loss rides its BSGHybrid system, where EW::getScannerOutput reads it. This used
            //to pass the class name where a system belongs, so it never subtracted anything (fixed 2026-11-16, user).
            let bsgHybrid = window.shipManager.systems.getSystemByName(ship, "BSGHybrid");
            if (bsgHybrid) {
                ret -= 3 * window.shipManager.criticals.hasCritical(bsgHybrid, "SensorLoss"); //-3 does stack!
            }

            if (primary) {
                ret -= window.shipManager.criticals.hasCritical(primary, "tmpsensordown"); //Sensors reduced
            }
        } /* always go for primary C&C...	
          else if (! ship.flight){
             var cnc = shipManager.systems.getSystemByName(ship, "cnC");
             if (cnc && shipManager.criticals.hasCritical(cnc, "RestrictedEW")){
                 ret -= 2;
             }
          }*/

        return ret > 0 ? ret : 0;
    },

    /* ==========================================================================================
       WALKERS OF SIGMA-957 - MAPMAKER ELECTRONIC WARFARE (WALKERS_OF_SIGMA_PLAN.md 3.11, Stage 12)
       Server mirror: EW::getFlightEwCapacity / EW::getFlightEwLeft in server/handlers/EW.php.
       ⚠️ MIRROR SET - a change to any one of these is a change to its twin.

       ⭐⭐ TWO POOLS, AND THE NAME COLLISION THAT WOULD OTHERWISE BITE. getScannerOutput() ALREADY
       has a flight branch, immediately above, and it answers a DIFFERENT QUESTION: floor(OB / 2)
       (full OB for a minesweeper) as the MINE-DETECTION allowance, which assignEW then spends on
       "Detect Mines" entries - and getEWLeft() is measured against it by every assign path.
       Adding 3 to that one number would let an ordinary fighter spend its mine-detection allowance
       on OEW AND let a Mapmaker spend its OEW pool on mine detection, in both directions and
       silently. So getScannerOutput() is left exactly as it was and the OEW/DEW paths consult
       these instead.
       ========================================================================================== */

    /* THE POOL. 0 for every flight in the game but the Mapmaker Sensor Probes, and 0 for every
       ship (a ship's pool is its scanner output). ship.ewCapacity rides the STATIC BLUEPRINT - see
       FighterFlight::$ewCapacity - so on a blueprint that predates Stage 12 it is undefined, and
       undefined fails the > 0 test, which is the wanted answer. */
    getFlightEwCapacity: function getFlightEwCapacity(ship: Ship) {
        if (!ship || !ship.flight) return 0;

        let capacity = parseInt(ship.ewCapacity, 10);
        return capacity > 0 ? capacity : 0;
    },

    /* THE GATE, spelled as a predicate because it reads better at the sites that ask it. */
    isFlightEwPool: function isFlightEwPool(ship: Ship) {
        return window.ew.getFlightEwCapacity(ship) > 0;
    },

    /* Which EW types come out of the flight pool rather than out of the Offensive Bonus. Exactly
       two: OEW is what a Mapmaker allocates, DEW is what the remainder becomes at commit.
       "Detect Mines" is deliberately absent - it is the OTHER pool. */
    isFlightEwType: function isFlightEwType(type: string) {
        return type === 'OEW' || type === 'DEW';
    },

    /* WHAT IS LEFT OF THE POOL. Counts OEW rows only, mirroring the ship-side rule that DEW is the
       REMAINDER rather than an allocation - which is what lets convertUnusedToDEW rewrite the DEW
       row on every commit without the number drifting.
       ⚠️ MIRROR PAIR with EW::getFlightEwLeft (PHP). */
    getFlightEwLeft: function getFlightEwLeft(ship: Ship) {
        let capacity = window.ew.getFlightEwCapacity(ship);
        if (capacity <= 0) return 0;

        let used = 0;
        for (const entry of ship.EW || []) {
            if (entry.turn != window.gamedata.turn) continue;
            if (entry.type !== 'OEW') continue;
            used += entry.amount;
        }

        return capacity - used;
    },

    /* THE ONE QUESTION EVERY ALLOCATION PATH ASKS: how much may this unit still spend on an entry
       of this type? For a ship, and for a flight's mine detection, that is the long-standing
       getEWLeft(). For a Mapmaker's OEW/DEW it is the flight pool, which is a different budget
       entirely - see the block comment above. `type` is a string; the callers hold either a type
       literal or an EW entry object, so they resolve it before calling.

       ⚠️⚠️ THE FLIGHT TEST IS `ship.flight`, NOT `isFlightEwPool`, AND THAT IS THE WHOLE POINT.
       On ANY flight, OEW and DEW come out of the flight pool - and an ordinary flight's pool is
       0, so it can never allocate either. Asking isFlightEwPool here instead would fall through
       to getEWLeft() for an ordinary flight, which answers with its MINE-DETECTION allowance, and
       a Kotha would happily buy 2 points of OEW with the Offensive Bonus it was supposed to be
       spending on mine detection. No button offers that today (sourceCanAllocateOEW refuses a
       flight without a pool) and EW::clampFlightEw drops it server-side either way - but the
       two-pool rule has to hold HERE, where the arithmetic is, not only at the two places that
       currently happen to guard it. */
    getEwLeftFor: function getEwLeftFor(ship: Ship, type: string, target?: Ship | null) {
        if (ship && ship.flight && window.ew.isFlightEwType(type)) return window.ew.getFlightEwLeft(ship);
        //Kirishiac ELINT Sensor Modules: two pools, and OEW's depends on its target - see below
        if (window.ew.hasElintModules(ship)) return window.ew.getElintModuleEwLeftFor(ship, type, target);

        return window.ew.getEWLeft(ship);
    },

    /* ==================== KIRISHIAC ELINT SENSOR MODULES (KIRISHIAC_ORBITAL_REFITS_PLAN.md §8) ====
       A Mastership refitted with ELINT Sensor Modules spends EW out of TWO pools (rulings R7, R8):

         N  the scanner    (getScannerOutput, already -2 per module)  OEW, DEW, CCEW, Detect Mines
         M  the modules    (live modules' output)                     OEW and the six ELINT functions,
                                                                      only toward units in arc

       N can never pay for an ELINT function; M never becomes DEW. Allocation is NOT blocked by the
       arcs (R16) - the after-movement check (ElintModules.php) cuts whatever is then out of arc, and
       those points are simply lost (R9). This block only decides WHICH pool pays (plan D15):
         ELINT functions                       from M
         OEW on a unit inside a live arc NOW   from N first, then from what M has left
         every other OEW                       from N only - module points spent there would only be lost
       OEW is a normal function, so the scanner pays it first: scanner-paid OEW survives the target
       leaving the arc, module-paid OEW does not (and losing it can cost the lock - user, 2026-10-08).
       The split is worked out from this turn's totals every time, so click order never matters.
       BDEW reaches each friendly with only its covering modules' share (getElintAreaPointsReaching).
       ⚠️ MIRROR SET with ElintModules.php (the type lists, the coverage rule, the routing and the area share).
       ⚠️ Every caller sits behind hasElintModules(), an empty list on every other unit in the game. */
    ELINT_MODULE_ONLY: { 'SOEW': true, 'SDEW': true, 'BDEW': true, 'DIST': true, 'Detect Stealth': true, 'JAM': true } as Record<string, boolean>,

    //the ship's ELINT modules, alive or not. Cached against the systems array, which never changes in game.
    getElintModules: function getElintModules(ship: Ship): ShipSystem[] {
        if (!ship || ship.flight || !ship.systems) return [];
        if (ship._elintModulesOf === ship.systems) return ship._elintModules;
        let modules: ShipSystem[] = [];
        for (const system of valuesOf(ship.systems)) {
            if (system && system.name === 'KirishiacElintModule') modules.push(system);
        }
        ship._elintModules = modules;
        ship._elintModulesOf = ship.systems;
        return modules;
    },

    hasElintModules: function hasElintModules(ship: Ship) {
        return window.ew.getElintModules(ship).length > 0;
    },

    getLiveElintModules: function getLiveElintModules(ship: Ship): ShipSystem[] {
        return window.ew.getElintModules(ship).filter(function (module) {
            return !window.shipManager.systems.isDestroyed(ship, module) && !window.shipManager.power.isOffline(ship, module);
        });
    },

    //M - what the live modules can pay
    getElintModulePool: function getElintModulePool(ship: Ship) {
        let pool = 0;
        window.ew.getLiveElintModules(ship).forEach(function (module) {
            pool += window.shipManager.systems.getOutput(ship, module);
        });
        return pool;
    },

    /* Is `unit` inside a live module's arc at the ship's CURRENT position and facing? The ship itself
       always is. ⚠️ MIRROR of ElintModules::coversUnit. */
    isCoveredByElintModule: function isCoveredByElintModule(ship: Ship, unit?: Ship): boolean {
        if (!unit) return false;
        if (unit.id === ship.id) return true;
        return window.ew.getLiveElintModules(ship).some(function (module) {
            return window.ew.elintModuleCovers(ship, module, unit);
        });
    },

    /* Is `unit` inside THIS module's arc? The module's arc is tested as a weapon's is - turned with the
       ship's facing and mirrored when it is rolled (the server's getBearingOnUnit mirrors the bearing
       instead, which is the same test). Whether the module is live is the caller's question.
       ⚠️ MIRROR of KirishiacElintModule::coversUnit. */
    elintModuleCovers: function elintModuleCovers(ship: Ship, module: ShipSystem, unit?: Ship) {
        if (!unit) return false;
        if (unit.id === ship.id) return true;
        return window.weaponManager.isOnWeaponArc(ship, unit, module as Weapon); // TYPE-ODDITY: an ELINT module through the weapon arc test (its splitArcs / ballistic read undefined)
    },

    //R10 - no single subject: any live module may pay, and each unit gets only its covering modules' share
    ELINT_AREA_TYPES: { 'BDEW': true, 'Detect Stealth': true } as Record<string, boolean>,

    /* Which pool carries each point of this turn's OEW and module-only rows, at the positions held NOW:
       { rows, modules (live), flow[row][sink] } - sink 0 is the scanner, sink k + 1 the k-th live module.
       Before the commit there is no DEW row, so the scanner offers whatever the scanner-only types
       leave; afterwards the committed row comes off it, exactly as on the server.
       ⚠️ MIRROR of ElintModules::route / maxFlow / findPath: the same rows in the same order (the
       server loads them by id, i.e. in the order they were committed), the same search order, and
       Disruption carried in whole steps. Used to split an area function between the modules. */
    routeElintModuleRows: function routeElintModuleRows(ship: Ship) {
        let modules = window.ew.getLiveElintModules(ship);
        let rows = [], scannerOnly = 0, dew = 0;
        for (const entry of ship.EW || []) {
            if (entry.turn != window.gamedata.turn || !(entry.amount > 0)) continue;
            if (entry.type === 'DEW') { dew += entry.amount; continue; }
            if (entry.type === 'OEW' || window.ew.ELINT_MODULE_ONLY[entry.type]) { rows.push(entry); continue; }
            scannerOnly += entry.amount;
        }
        if (!rows.length) return { rows: rows, modules: modules, flow: [] };

        let capacity = [Math.max(0, window.ew.getScannerOutput(ship) - scannerOnly - dew)];
        modules.forEach(function (module) { capacity.push(Math.max(0, window.shipManager.systems.getOutput(ship, module))); });

        let distStep = window.shipManager.hasSpecialAbility(ship, "ConstrainedEW") ? 4 : 3;
        let reach: number[][] = [], steps: number[] = []; // per row: the sinks it may use, its step size
        rows.forEach(function (entry, i) {
            let sinks: number[] = [];
            if (entry.type === 'OEW') sinks.push(0);
            if (window.ew.ELINT_AREA_TYPES[entry.type]) {
                modules.forEach(function (module, k) { sinks.push(k + 1); });
            } else {
                let subject = window.gamedata.getShip(entry.targetid);
                modules.forEach(function (module, k) {
                    if (subject && window.ew.elintModuleCovers(ship, module, subject)) sinks.push(k + 1);
                });
            }
            reach[i] = sinks;
            steps[i] = (entry.type === 'DIST') ? distStep : 1;
        });

        return { rows: rows, modules: modules, flow: window.ew.elintMaxFlow(rows, reach, capacity, steps) };
    },

    //augmenting paths, one point at a time; a step that cannot be carried in full is rolled back
    elintMaxFlow: function elintMaxFlow(rows: EWEntry[], reach: Any, capacity: Any, steps: Any) { // Any: dense number tables (reach number[][], capacity number[], steps number[]) read by in-range index throughout, as in ElintModules::maxFlow; typed, every read would need a `!`
        let flow = rows.map(function () { return capacity.map(function () { return 0; }); });
        let used = capacity.map(function () { return 0; });
        for (let i = 0; i < rows.length; i++) {
            let wholeSteps = Math.floor(Math.max(0, itemAt(rows, i).amount) / steps[i]);
            for (let s = 0; s < wholeSteps; s++) {
                let flowBefore = flow.map(function (bySink: number[]) { return bySink.slice(); });
                let usedBefore = used.slice();
                let carried = true;
                for (let unit = 0; unit < steps[i]; unit++) {
                    let path = window.ew.elintFindPath(i, reach, flow, capacity, used);
                    if (!path) { carried = false; break; }
                    for (const move of path.moves) flow[move[0]][move[1]] += move[2];
                    used[path.free] += 1;
                }
                if (!carried) { flow = flowBefore; used = usedBefore; break; }
            }
        }
        return flow;
    },

    //breadth-first from row `start` over the sinks; a full sink hands the search on to the rows drawing on it
    elintFindPath: function elintFindPath(start: number, reach: Any, flow: Any, capacity: Any, used: Any) { // Any: the same dense tables as elintMaxFlow (flow number[][], used number[]), read by in-range index
        let parent: Any = {}; //sink -> [previous sink or -1, the row that moves a point onto this sink]
        let queue: number[] = []; //sinks to visit
        let k;
        for (k = 0; k < reach[start].length; k++) {
            if (parent[reach[start][k]] !== undefined) continue;
            parent[reach[start][k]] = [-1, start];
            queue.push(reach[start][k]);
        }
        while (queue.length) {
            let sink = queue.shift() as number; //the loop runs only while the queue is non-empty
            if (used[sink] < capacity[sink]) {
                let moves: Array<[number, number, number]> = []; //[row, sink, +1 or -1]
                let at = sink;
                while (at !== -1) {
                    let prev = parent[at][0], row = parent[at][1];
                    moves.push([row, at, 1]);
                    if (prev !== -1) moves.push([row, prev, -1]);
                    at = prev;
                }
                return { moves: moves, free: sink };
            }
            for (let r = 0; r < flow.length; r++) {
                if (flow[r][sink] <= 0) continue;
                for (k = 0; k < reach[r].length; k++) {
                    if (parent[reach[r][k]] !== undefined) continue;
                    parent[reach[r][k]] = [sink, r];
                    queue.push(reach[r][k]);
                }
            }
        }
        return null;
    },

    /* R10, refined by the user 2026-10-08: an area function (BDEW, Detect Stealth) reaches `unit` with
       only the points of the modules whose arc holds it - modules add up only where arcs overlap. The
       ship itself sits on every module. ⚠️ MIRROR of ElintModules::areaPointsReaching. */
    getElintAreaPointsReaching: function getElintAreaPointsReaching(elint: Ship, unit?: Ship, type?: string) {
        if (!unit) return 0;
        if (!window.ew.getEWByType(type, elint)) return 0; //nothing of this type: no routing to run (every hit-chance preview asks)
        let routing = window.ew.routeElintModuleRows(elint);
        let isSelf = unit.id === elint.id;
        let points = 0;
        routing.rows.forEach(function (entry, i) {
            if (entry.type !== type) return;
            routing.modules.forEach(function (module, k) {
                if (isSelf || window.ew.elintModuleCovers(elint, module, unit)) points += routing.flow[i][k + 1];
            });
        });
        return points;
    },

    /* Who pays for this turn's rows so far (D15):
         E      ELINT-function points           - module points only
         S      CCEW, Detect Mines, ...         - scanner points only (DEW is the remainder, not a use)
         Oc/Ou  OEW on units in / out of a live arc right now
         inN    in-arc OEW the scanner carries - all of it that fits after S and Ou
         spill  in-arc OEW the scanner has no room for, so the modules carry it
         nUsed  scanner points used = S + Ou + inN
         freeM  module points nobody has used
       ⚠️ N ignores EW-boosted systems (getEWLeft subtracts them afterwards); no Kirishiac hull has one. */
    getElintModuleSplit: function getElintModuleSplit(ship: Ship) {
        let N = window.ew.getScannerOutput(ship);
        let M = window.ew.getElintModulePool(ship);
        let E = 0, S = 0, Oc = 0, Ou = 0;
        for (const entry of ship.EW || []) {
            if (entry.turn != window.gamedata.turn) continue;
            if (entry.type === 'DEW') continue;
            if (window.ew.ELINT_MODULE_ONLY[entry.type]) {
                E += entry.amount;
            } else if (entry.type === 'OEW') {
                let subject = window.gamedata.getShip(entry.targetid);
                if (subject && window.ew.isCoveredByElintModule(ship, subject)) Oc += entry.amount;
                else Ou += entry.amount;
            } else {
                S += entry.amount;
            }
        }
        let inN = Math.min(Oc, Math.max(0, N - S - Ou));
        let spill = Oc - inN;
        return { M: M, E: E, S: S, Oc: Oc, Ou: Ou, inN: inN, spill: spill, nUsed: S + Ou + inN, freeM: Math.max(0, M - E - spill) };
    },

    /* getEwLeftFor for a module ship. `target` matters only to OEW: module points can pay for OEW
       on a unit in arc, never on one out of it. An ELINT function is never paid late (EW Detector
       window): late points come out of DEW, i.e. the scanner, which may not pay for one (R8) - and
       nothing moves onto the modules late either. */
    getElintModuleEwLeftFor: function getElintModuleEwLeftFor(ship: Ship, type: string, target?: Ship | null) {
        let scannerLeft = window.ew.getEWLeft(ship);
        if (window.gamedata.gamephase != 1) return window.ew.ELINT_MODULE_ONLY[type] ? 0 : scannerLeft;
        let split = window.ew.getElintModuleSplit(ship);
        //an ELINT point needs a free module point: in-arc OEW on the modules is there only because the scanner is full
        if (window.ew.ELINT_MODULE_ONLY[type]) return split.freeM;
        if (type === 'OEW' && target && window.ew.isCoveredByElintModule(ship, target)) return scannerLeft + split.freeM;
        //a scanner-only point may push in-arc OEW off the scanner onto free module points
        return scannerLeft + Math.min(split.inN, split.freeM);
    },

    /* R16 - allocation is never blocked by the arcs, but the player is told, passively, when a click
       puts points where the after-movement check would cut them AT THE CURRENT POSITIONS: on a unit
       outside every live module arc, or more on a unit than the modules covering it can pay (user
       request 2026-10-08 - the arc rule is per module, so DIST 6 on a unit only one 4-point module
       covers loses 3 even if nothing moves). The pools above are module-wide and cannot see that.

       Asked of the same routing the server's check runs, BEFORE and AFTER the click: the notice fires
       only when the click made the shortfall grow, so a shortfall the player already knows about does
       not come back on every later click - and a click that starves ANOTHER row is caught too (a CCEW
       point can push in-arc OEW onto the module an SOEW was using). Initial Orders only: afterwards the
       committed DEW row sits on the scanner and the routing no longer describes an allocation.

       getElintShortfalls(ship) is the BEFORE: null when there is nothing to watch, else a Map of each
       row the routing cannot carry in full -> the points it is short. */
    getElintShortfalls: function getElintShortfalls(ship: Ship) {
        if (window.gamedata.gamephase != 1 || !window.ew.hasElintModules(ship)) return null;
        let routing = window.ew.routeElintModuleRows(ship);
        let short = new Map();
        routing.rows.forEach(function (entry, i) {
            let carried = routing.flow[i].reduce(function (a: number, b: number) { return a + b; }, 0);
            if (carried < entry.amount) short.set(entry, entry.amount - carried);
        });
        return short;
    },

    //the AFTER: `clicked` is the row the click added to (null for a self-EW type), told about first if it grew
    noteElintShortfall: function noteElintShortfall(ship: Ship, before?: Map<EWEntry, number> | null, clicked?: EWEntry | null) {
        if (!before || !window.savedOrders || typeof window.savedOrders.showNotice !== 'function') return;
        let after = window.ew.getElintShortfalls(ship);
        if (!after) return;
        let grew: EWEntry[] = [];
        after.forEach(function (points: number, entry: EWEntry) {
            if (points > (before.get(entry) || 0)) grew.push(entry);
        });
        if (!grew.length) return;
        let entry = (grew.indexOf(clicked as EWEntry) !== -1 ? clicked : grew[0]) as EWEntry; // grew is non-empty, and holds clicked when chosen
        let lost = after.get(entry);
        let subject = entry.targetid > 0 ? window.gamedata.getShip(entry.targetid) : null;
        let name = subject ? (subject.name || 'that unit') : null;
        let rest = (lost === 1) ? 'the other point is lost' : 'the other ' + lost + ' are lost';

        if (subject && window.ew.ELINT_MODULE_ONLY[entry.type] && !window.ew.isCoveredByElintModule(ship, subject)) {
            window.savedOrders.showNotice(name + ' is outside every ELINT module arc - these ' + entry.type
                + ' points are lost unless it is in arc after Movement.');
            return;
        }
        if (!subject) { //an area function (BDEW, Detect Stealth): every live module may pay, so only the pool is short
            window.savedOrders.showNotice('Only ' + (entry.amount - lost) + ' of the ' + entry.amount + ' ' + entry.type
                + ' points can be paid by the ELINT modules - ' + rest + ' after Movement.');
            return;
        }
        let payers = (entry.type === 'OEW') ? 'the scanner and the ELINT modules covering it' : 'the ELINT modules covering it';
        window.savedOrders.showNotice('Only ' + (entry.amount - lost) + ' of the ' + entry.amount + ' ' + entry.type + ' points on '
            + name + ' can be paid by ' + payers + ' - ' + rest + ' after Movement unless more modules cover it then.');
    },

    /* A FLIGHT'S DEFENSIVE EW, and the mirror of the server's FighterFlight::getDEW().

       ⚠️ THE COMMITTED ROW WINS AND THE LIVE REMAINDER IS THE FALLBACK - the same two-step
       ew.getSavedEwPool() uses, and for the same reason: convertUnusedToDEW writes the row inside
       doCommit, so during Initial Orders there is nothing listed and the remainder IS the answer,
       which is what makes the flight window's DEW figure track the player's clicking.
       ⚠️ NOT getDefensiveEW(), which is an alias for getEWLeft() and would answer with the
       flight's MINE-DETECTION allowance. */
    getFlightDEW: function getFlightDEW(ship: Ship) {
        if (!window.ew.isFlightEwPool(ship)) return 0;

        let listed = window.ew.getListedDEW(ship);
        if (listed === null || listed === undefined) return Math.max(0, window.ew.getFlightEwLeft(ship));

        return Math.max(0, listed);
    },

    isTargetDistByOtherElint: function isTargetDistByOtherElint(elint: Ship, target: Ship) {
        for (const ship of window.gamedata.ships || []) {

            //if(ship.faction == elint.faction && ship.id != elint.id){
            if (ship.userid == elint.userid && ship.id != elint.id) {
                for (const entry of ship.EW || []) {

                    if (entry.turn != window.gamedata.turn) continue;

                    if (entry.type == "DIST") {
                        return true;
                    }
                }
            }
        }

        return false;
    },

    getUsedEW: function getUsedEW(ship: Ship) {
        let used = 0;

        for (const EWentry of ship.EW || []) {
            if (EWentry.turn != window.gamedata.turn) continue;

            used += EWentry.amount;
        }

        return used;
    },

    getDefensiveEW: function getDefensiveEW(ship: Ship) {
        /* Kirishiac ELINT modules (refits plan §8.2): once the orders are committed the DEW ROW is the
           truth. The after-movement check cuts OEW and ELINT rows but never DEW (R9), and the live
           recompute below re-splits the pools against positions that have since moved. */
        if (window.gamedata.gamephase != 1 && window.ew.hasElintModules(ship)) {
            let listed = window.ew.getListedDEW(ship);
            if (listed !== null && listed !== undefined) return listed;
        }
        return window.ew.getEWLeft(ship);//turns out to be an alias now, effectively
        /* defensive == everything not allocated for other functions!
        var listed = ew.getListedDEW(ship);

        if (listed === null) {
        	
            return ew.getScannerOutput(ship) - ew.getUsedEW(ship);
        	
        }

        return listed;*/
    },

    getTargetingEW: function getTargetingEW(ship: Ship, target: Ship) {
        let amountOEW = 0;
        if (target.flight) {
            //check range - CCEW works up to 10 hexes!
            let distance = window.mathlib.getDistanceBetweenShipsInHex(ship, target);
            if (distance <= 10) {
                amountOEW += window.ew.getCCEW(ship);
            }
            //return ew.getCCEW(ship);
        } /*else {
            return ew.getOffensiveEW(ship, target);
        }*/
        amountOEW += window.ew.getOffensiveEW(ship, target);
        return amountOEW;
    },

    getOffensiveEW: function getOffensiveEW(ship: Ship, target: Ship, type?: string) {
        type = type || "OEW";
        for (const entry of ship.EW || []) {
            if (entry.turn !== window.gamedata.turn) continue;
            if (entry.type === type && entry.targetid === target.id) return entry.amount;
        }
        return 0;
    },

    getAllOffensiveEW: function getAllOffensiveEW(ship: Ship) {
        let amount = 0;
        for (const entry of ship.EW || []) {
            if (entry.turn != window.gamedata.turn) continue;
            if (entry.type == "OEW") amount += entry.amount;
        }
        return amount;
    },

    getAllOEWandCCEW: function getAllOffensiveEW(ship: Ship) { //Required for HARM missile hit calculations
        let amount = 0;
        for (const entry of ship.EW || []) {
            if (entry.turn != window.gamedata.turn) continue;
            if (entry.type == "OEW") amount += entry.amount;
            if (entry.type == "CCEW") amount += entry.amount;
        }
        return amount;
    },

    getAllEWExceptDEW: function getAllEWExceptDEW(ship: Ship) { //Required for HARM missile hit calculations
        let amount = 0;
        for (const entry of ship.EW || []) {
            if (entry.turn != window.gamedata.turn) continue;
            if (entry.type == "DEW") continue;
            amount += entry.amount;
        }
        return amount;
    },

    getNumOfOffensiveTargets: function getNumOfOffensiveTargets(ship: Ship) {
        let amount = 0;
        for (const entry of ship.EW || []) {
            if (entry.turn != window.gamedata.turn) continue;
            //JAM counts as an offensive target for DIST too, as the server's getOEWTargetNum (ShipClasses.php)
            if ((entry.type == "OEW") || (entry.type == "JAM") || (entry.type == "CCEW" && entry.amount > 0)) amount++;
        }
        return amount;
    },

    getEWByType: function getEWByType(type: string | undefined, ship: Ship, target?: Ship | null): number {
        for (const entry of ship.EW || []) {
            if (entry.turn != window.gamedata.turn) continue;
            if (target && entry.targetid != target.id) continue;
            if (entry.type == type) {
                return entry.amount;
            }
        }
        return 0;
    },

    convertUnusedToDEW: function convertUnusedToDEW(ship: Ship) {
        /* Stage 12 (3.11): a Mapmaker's unspent points become DEW the way a ship's do - which is
           the whole of "3 OEW or DEW per turn, like a ship", since nothing allocates flight DEW
           explicitly. Every OTHER flight is still refused outright, and that refusal is
           load-bearing beyond this function: EW::hasCommittedDewRow() - the EW Detector's
           saved-point gate - asks whether a unit has a DEW row at all. See the explicit flight
           guard Stage 12 had to add to EW::getDetectorAllowance once one flight class started
           getting one. */
        if (ship.flight && !window.ew.isFlightEwPool(ship)) return false;
        //A nebula writes no DEW at all (NEBULA_PLAN.md #4) - and that is not an error, so true. The server strips any EW posted.
        if (window.nebula && window.nebula.isActive()) return true;

        //var dew = ew.getScannerOutput(ship) - ew.getUsedEW(ship);
        let dew = ship.flight ? window.ew.getFlightEwLeft(ship) : window.ew.getEWLeft(ship);
        if (dew < 0) {
            //return flag that something is wrong with EW
            return false;
            /*//DEW should NOT be negative - reset EW in this case! (most probably Sensors disabled after setting EW)
                this.removeEW(ship);
                dew = ew.getScannerOutput(ship) - ew.getUsedEW(ship);
                */
        }
        /*game does not react well to more than one DEW entry, hence condition*/
        for (const EWentry of ship.EW || []) {
            if (EWentry.turn !== window.gamedata.turn) continue;
            if (EWentry.type === 'DEW') {
                EWentry.amount = dew;
                return true; //found, changed, nothing more to do
            }
        }
        //else: not found: create DEW entry!
        ship.EW.push({ shipid: ship.id, type: "DEW", amount: dew, targetid: -1, turn: window.gamedata.turn });
        return true;
    },

    /*Ship with LCVSensors trait must have all but 2 EW points set to OEW
        returns false if this is not met
    */
    checkLCVSensors: function checkLCVSensors(ship: Ship) {
        let toReturn = true;
        if (window.shipManager.hasSpecialAbility(ship, "LCVSensors")) { //otherwise no check
            let totalEW = window.ew.getScannerOutput(ship);
            if (totalEW > 2) {
                let offensiveEW = window.ew.getAllOffensiveEW(ship);
                if (totalEW > (offensiveEW + 2)) {
                    toReturn = false;
                }
            }
        }
        return toReturn;
    },

    /*checks whether RestrictedEW crit is conformed to (can get around setting lock by clever boosting and deboosting)
    obviously LCV Sensors cannot ever get this critical! relying oc C&C being unhittable in this case
    */
    checkRestrictedEW: function checkRestrictedEW(ship: Ship) {
        let toReturn = true;
        if ((!ship.flight) && (!ship.osat)) {
            if (window.shipManager.criticals.hasCritical(window.shipManager.systems.getSystemByName(ship, "cnC") as ShipSystem, "RestrictedEW")) { // TYPE-ODDITY: legacy assumes every ship has one (a null would throw)
                let def = window.ew.getDefensiveEW(ship);
                let all = window.ew.getScannerOutput(ship);

                if (def < all * 0.5) toReturn = false;
            }
        }
        return toReturn;
    },

    getListedDEW: function getListedDEW(ship: Ship) {
        for (const entry of ship.EW || []) {
            if (entry.turn != window.gamedata.turn) continue;

            if (entry.type == "DEW") return entry.amount;
        }
        return null;
    },


    /*returns real amount of EW points free to allocate - by free to allocate DEW or unallocated are understood*/
    getEWLeft: function getEWLeft(ship: Ship) {
        /* Stage 12 (3.11): on a Mapmaker this function still answers about the MINE-DETECTION
           pool, so its OEW rows - spent out of the separate flight EW pool - must not count as
           having used any of it. Without this, allocating OEW would silently shrink the flight's
           mine-detection allowance, which is exactly the cross-contamination the two-pool split
           exists to prevent. One property read on every other unit in the game. */
        //A nebula: no EW of any kind, so none is free - no DEW, and nothing to allocate (NEBULA_PLAN.md #4).
        if (window.nebula && window.nebula.isActive()) return 0;
        let isFlightEwUnit = window.ew.isFlightEwPool(ship);

        let usedEW = 0;
        if (window.ew.hasElintModules(ship)) {
            //Kirishiac ELINT modules: only what the SCANNER pays counts against it (refits plan §8.2, D15)
            usedEW = window.ew.getElintModuleSplit(ship).nUsed;
        } else {
            for (const entry of ship.EW || []) {
                if (entry.turn != window.gamedata.turn) continue;
                if (isFlightEwUnit && window.ew.isFlightEwType(entry.type)) continue;
                if (entry.type != "DEW") {
                    usedEW += entry.amount;
                }
            }
        }
        /*		
        //22.10.2022: count Particle Impeder boost as used EW!
                var impederList = shipManager.systems.getSystemListByName(ship, "Particleimpeder");
                for (var i in impederList) {
                    var currImpeder = impederList[i];
                    //is it alive and powered up?
                    if (shipManager.systems.isDestroyed(ship, currImpeder)) continue;
                    if (shipManager.power.isOffline(ship, currImpeder)) continue;			
                    //current boost
                    var currBoost = shipManager.power.getBoost(currImpeder);
                    if (currBoost > 0) usedEW += currBoost;
                }
        //end of Impeder impact	
        */
        //Consolidated entries for EW boosted systems e.g. Particle Impeders and Psionic Lances.
        let ewBoostedSystemList = window.shipManager.systems.getSystemListEWBoosted(ship);
        for (let i in ewBoostedSystemList) {
            let currSystem = ewBoostedSystemList[i];
            //is it alive and powered up?
            if (window.shipManager.systems.isDestroyed(ship, currSystem)) continue;
            if (window.shipManager.power.isOffline(ship, currSystem)) continue;
            //current boost
            let currBoost = window.shipManager.power.getBoost(currSystem);
            if (currBoost > 0) usedEW += currBoost;
        }


        let totalAvailable = window.ew.getScannerOutput(ship);
        let leftEW = totalAvailable - usedEW;
        return leftEW;
    },

    getBDEW: function getBDEW(ship: Ship) {
        for (const EWentry of ship.EW || []) {
            if (EWentry.turn != window.gamedata.turn) continue;

            if (EWentry.type == "BDEW") {
                return EWentry.amount;
            }
        }

        return 0;
    },

    getBDEWentry: function getBDEWentry(ship: Ship) {

        for (const EWentry of ship.EW || []) {
            if (EWentry.turn != window.gamedata.turn) continue;

            if (EWentry.type == "BDEW") {
                return EWentry;
            }
        }

        return null;
    },

    getCCEW: function getCCEW(ship: Ship) {

        for (const EWentry of ship.EW || []) {
            if (EWentry.turn != window.gamedata.turn) continue;

            if (EWentry.type == "CCEW") {
                return EWentry.amount;
            }
        }

        return 0;
    },

    getCCEWentry: function getCCEWentry(ship: Ship) {

        for (const EWentry of ship.EW || []) {
            if (EWentry.turn != window.gamedata.turn) continue;

            if (EWentry.type == "CCEW") {
                return EWentry;
            }
        }

        return null;
    },

    getDetectSEW: function getDetectSEW(ship: Ship) {

        for (const EWentry of ship.EW || []) {
            if (EWentry.turn != window.gamedata.turn) continue;

            if (EWentry.type == "Detect Stealth") {
                return EWentry.amount;
            }
        }

        return 0;
    },

    getDetectSEWentry: function geDetectSEWentry(ship: Ship) {

        for (const EWentry of ship.EW || []) {
            if (EWentry.turn != window.gamedata.turn) continue;

            if (EWentry.type == "Detect Stealth") {
                return EWentry;
            }
        }

        return null;
    },


    getDetectMEW: function getDetectMEW(ship: Ship) {

        for (const EWentry of ship.EW || []) {
            if (EWentry.turn != window.gamedata.turn) continue;

            if (EWentry.type == "Detect Mines") {
                return EWentry.amount + ship.minesweeperbonus;
            }
        }

        return ship.minesweeperbonus;
    },

    getDetectMEWentry: function getDetectMEWentry(ship: Ship) {

        for (const EWentry of ship.EW || []) {
            if (EWentry.turn != window.gamedata.turn) continue;

            if (EWentry.type == "Detect Mines") {
                return EWentry;
            }
        }

        return null;
    },

    getEntryByTargetAndType: function getEntryByTargetAndType(ship: Ship, target: Ship | null, type?: string, turn?: number) {
        return ship.EW.filter(function (entry: EWEntry) {
            return entry.shipid === ship.id && (target === null || entry.targetid === target.id) && entry.type === type && entry.turn === turn;
        }).pop();
    },


    /* ⭐ WALKERS_OF_SIGMA_PLAN.md 3.14f (Stage 19, user ruling 2026-09-12) - A SHIP RIDING A
       DOCKING BAY IS OUT OF THE ACTIVE EW GAME, BOTH WAYS.

       "Waymarkers should also not use EW on transition Docking/Launching turns, nor should ships
       have the opportunity to use any targeted EW on it." Its sensors are slaved to the manoeuvre
       for the turn it spends clamped to the carrier's aft.

       ⚠️ IT KEEPS ITS DEW (user ruling, same day). Only ACTIVE allocations stop - OEW, CCEW, DIST,
       JAM, SOEW, SDEW, BDEW and the two Detect types. Unspent points still fall into DEW through
       convertUnusedToDEW exactly as they do for every other ship, so the rider is no easier to hit
       than usual; what it loses is the ability to spend, and what its enemies lose is the lock.
       An attacker with no lock then takes the ordinary doubled range penalty, which is the engine's
       standing rule and is left alone.

       ⚠️ shipManager.isDockingRider, NOT `ship.attached` - a breaching pod's host wears that too,
       and a boarded ship's EW is emphatically its own business.

       A NEBULA suspends every unit's (NEBULA_PLAN.md #4: "No ships can use EW of any kind") - and unlike
       a rider, nobody keeps DEW there: getEWLeft answers 0, so there is nothing left to fall into it. */
    isEwSuspended: function isEwSuspended(ship: Ship) {
        if (window.nebula && window.nebula.isActive()) return true;
        return !!(ship && window.shipManager && window.shipManager.isDockingRider(ship));
    },

    AssignOEW: function AssignOEW(selected: Ship, ship: Ship, type?: string) {
        if (!type) type = "OEW";

        //Stage 19: the rider spends nothing, and nothing may be spent AT it. The menu hides these
        //buttons too (shipTooltipInitialOrdersMenu) - this is the backstop behind that, and the
        //server strips anything that still gets through (EW::stripDockingRiderEw).
        if (window.ew.isEwSuspended(selected) || window.ew.isEwSuspended(ship)) return;

        for (const EWentry of selected.EW || []) {

            if (EWentry.turn !== window.gamedata.turn) continue;

            if (EWentry.type === type && EWentry.targetid === ship.id) return;
        }
        //var left = ew.getDefensiveEW(selected);
        //Stage 12 (3.11): a Mapmaker's OEW is budgeted against its 3-point flight pool, not
        //against the mine-detection allowance getEWLeft() answers with for a flight. Every other
        //unit in the game gets getEWLeft(), unchanged. The target matters to a Kirishiac ELINT
        //module ship only (module points pay OEW in arc - refits plan D15).
        let left = window.ew.getEwLeftFor(selected, type, ship);

        let mod = 0;
        if (window.shipManager.hasSpecialAbility(selected, "ConstrainedEW")) mod += 1;//Mindrider ships have less efficient ELINT abilities - DK 19.07.24.

        /* WALKERS OF SIGMA-957 (WALKERS_OF_SIGMA_PLAN.md 3.8, Stage 10B). Outside Initial Orders this
           returns FALSE unless an EW Detector has left this unit a saved point and there is still
           budget for THIS click - see ew.canAllocateEwNow. Inside Initial Orders it is an
           unconditional true, so the phase behaves exactly as it always has. */
        if (!window.ew.canAllocateEwNow(selected, (type === "DIST") ? (3 + mod) : 1)) return;

        if (left < 1 || type === "DIST" && left < (3 + mod)) {
            return;
        }

        /* ⚠️ Stage 12 ADDED THE FLIGHT GUARD, and it is not caution. This path had never been
           reachable for a flight (the OEW buttons all carried sourceNotFlight), and the else-if
           below does hasCritical(getSystemByName(selected, "cnC"), ...) - which returns null on a
           flight and then reads null.criticals, a TypeError. assignEW() has carried the same
           !ship.flight guard for years for exactly this reason: the RestrictedEW critical lives on
           a C&C, and no flight has one. */
        if (!selected.osat && !selected.flight) {
            if (selected.base) {
                let primary = window.shipManager.getPrimaryCnC(selected);
                if (window.shipManager.criticals.hasCritical(primary as ShipSystem, "RestrictedEW")) { // TYPE-ODDITY: undefined for a base without a C&C (hasCritical would throw)
                    let def = window.ew.getDefensiveEW(selected);
                    let all = window.ew.getScannerOutput(selected);

                    if (def - 1 < all * 0.5) {
                        return false;
                    }
                }
            } else if (window.shipManager.criticals.hasCritical(window.shipManager.systems.getSystemByName(selected, "cnC") as ShipSystem, "RestrictedEW")) { // TYPE-ODDITY: legacy assumes every ship has one (a null would throw)
                let def = window.ew.getDefensiveEW(selected);
                let all = window.ew.getScannerOutput(selected);

                if (def - 1 < all * 0.5) {
                    return false;
                }
            }
        }

        let amount = 1;
        if (type == "DIST") amount = (3 + mod);

        let elintBefore = window.ew.getElintShortfalls(selected); //Kirishiac ELINT modules: null on every other unit
        let created = { shipid: selected.id, type: type, amount: amount, targetid: ship.id, turn: window.gamedata.turn };
        selected.EW.push(created);
        window.ew.noteElintShortfall(selected, elintBefore, created); //R16: allowed, but said
        window.webglScene.customEvent("ShipEwChanged", { ship: selected });
    },

    buttonAssignEW: function buttonAssignEW(this: HTMLElement, e: Any) { // Any: the click event, then reused for the jQuery parent
        e = window.$(this).parent(); //legacy re-declared the parameter with var: same variable
        let ship = e.data("ship");
        let entry = e.data("EW");
        window.ew.assignEW(ship, entry);
    },

    assignEW: function assignEW(ship: Ship, entry: Any) { // Any: a type string for the self-EW types, an EWEntry for the rest (loose == string tests and `.type` reads on the string do not narrow)
        /* `entry` is a TYPE STRING for the self-EW types and an EW ENTRY OBJECT for the rest (the
           increment paths), so the type has to be resolved defensively before it can be budgeted.
           Stage 12 (3.11): on a Mapmaker an OEW/DEW increment is measured against the 3-point
           flight pool and a "Detect Mines" increment against the Offensive Bonus, which is what
           getEwLeftFor separates. Every other unit gets getEWLeft(), unchanged. */
        let entryType = (typeof entry === 'string') ? entry : (entry && entry.type);

        /* Stage 19 (3.14f): the INCREMENT path, and it needs the same two tests as AssignOEW - this
           is where a second point is added to an OEW row that already exists, and where every
           self-EW type is added at all. DEW is deliberately exempt: the rider keeps it. */
        if (entryType !== 'DEW') {
            if (window.ew.isEwSuspended(ship)) return;
            let incTargetId = (typeof entry === 'object' && entry) ? entry.targetid : null;
            if (incTargetId !== null && incTargetId !== undefined
                && window.ew.isEwSuspended(window.gamedata.getShip(incTargetId))) return;
        }
        //var left = ew.getDefensiveEW(ship);
        let entryTarget = (typeof entry === 'object' && entry && entry.targetid !== undefined && entry.targetid !== -1)
            ? window.gamedata.getShip(entry.targetid) : null; //OEW on a Kirishiac ELINT module ship: in arc or not (D15)
        let left = window.ew.getEwLeftFor(ship, entryType, entryTarget);


        if (left < 1) return;

        if (!ship.osat && !ship.flight) {
            if (window.shipManager.criticals.hasCritical(window.shipManager.systems.getSystemByName(ship, "cnC") as ShipSystem, "RestrictedEW")) { // TYPE-ODDITY: legacy assumes every ship has one (a null would throw)
                let def = window.ew.getDefensiveEW(ship);
                let all = window.ew.getScannerOutput(ship);

                if (def - 1 < all * 0.5) return false;
            }
        }

        let mod = 0;
        if (window.shipManager.hasSpecialAbility(ship, "ConstrainedEW")) mod += 1;//Mindrider ships have less efficient ELINT abilities - DK 19.07.24.

        //Stage 10B - see the note in AssignOEW. `entry` is a STRING for the self-EW types and an
        //EW entry object for the rest, so the Disruption cost is read defensively.
        if (!window.ew.canAllocateEwNow(ship, (entry && entry.type == "DIST") ? (3 + mod) : 1)) return;

        let elintBefore = window.ew.getElintShortfalls(ship); //Kirishiac ELINT modules (R16 notice below): null on every other unit

        if (entry == "CCEW") {
            ship.EW.push({ shipid: ship.id, type: "CCEW", amount: 1, targetid: -1, turn: window.gamedata.turn });
        } else if (entry == "Detect Stealth") {
            ship.EW.push({ shipid: ship.id, type: "Detect Stealth", amount: 1, targetid: -1, turn: window.gamedata.turn });
        } else if (entry == "Detect Mines") {
            ship.EW.push({ shipid: ship.id, type: "Detect Mines", amount: 1, targetid: -1, turn: window.gamedata.turn });
        } else if (entry == "BDEW") {
            if (window.ew.getEWByType("DIST", ship) > 0 || window.ew.getEWByType("SOEW", ship) > 0 || window.ew.getEWByType("SDEW", ship) > 0) {
                window.confirm.error("You cannot use blanket protection together with other ELINT functions.", function () { });
                return;
            } else {
                ship.EW.push({ shipid: ship.id, type: "BDEW", amount: 1, targetid: -1, turn: window.gamedata.turn });
            }
        } else if (entry.type == "DIST") {
            if (left < (3 + mod)) return;
            entry.amount += (3 + mod);
        } else if (entry.type == "SOEW") {
            return;
        } else if (!entry || typeof entry !== 'object') {
            return; // ts-client-fixes: another type string (or "" from an emptied row) has no entry to add to; legacy threw on `.amount++`
        } else {
            entry.amount++;
        }

        window.ew.noteElintShortfall(ship, elintBefore, (typeof entry === 'object') ? entry : null);
        window.webglScene.customEvent("ShipEwChanged", { ship: ship });
    },

    buttonDeassignEW: function buttonDeassignEW(this: HTMLElement, e: Any) { // Any: the click event, then reused for the jQuery parent
        /* Stage 10B RELAXED THIS GATE, and only this far: Initial Orders is unchanged, and the
           Pre-Firing/Firing window opens only for a unit that has actually spent a saved point,
           which is what ew.canDeallocateEwNow answers. It still refuses once the player has
           committed (gamedata.waiting), which isLateEwWindowOpen carries. */
        e = window.$(this).parent(); //legacy re-declared the parameter with var: same variable
        let ship = e.data("ship");
        let entry = e.data("EW");

        if (window.gamedata.waiting == true) return;
        if (window.gamedata.gamephase != 1 && !window.ew.isLateEwWindowOpen(ship)) return;

        if (entry == "CCEW" || entry == "BDEW") {
            return;
        }
        if (!entry || typeof entry !== 'object') return; // ts-client-fixes: a type string or "" (an emptied row) has nothing to take back; legacy threw on `.amount -=`

        let mod = 0;
        if (window.shipManager.hasSpecialAbility(ship, "ConstrainedEW")) mod += 1;//Mindrider ships have less efficient ELINT abilities - DK 19.07.24.

        let amount = 1;
        if (entry.type == "DIST") amount = 3 + mod;

        //Stage 10B: outside Initial Orders a de-assign may only give back what the LATE window
        //itself spent. Taking an Initial Orders allocation back is refused here because the server
        //ignores it anyway (EW::diffLateEw writes positive deltas only) - so allowing the click
        //would show the player a number the next payload silently undoes.
        if (!window.ew.canDeallocateEwNow(ship, amount)) return;

        entry.amount -= amount;
        if (entry.amount < 1) {
            let i = window.$.inArray(entry, ship.EW);
            if (i >= 0) ship.EW.splice(i, 1); // ts-client-fixes: an entry no longer in ship.EW gave -1, and splice(-1, 1) removed the LAST row
            e.data("EW", "");
        }
        window.webglScene.customEvent("ShipEwChanged", { ship: ship });
    },

    deassignEW: function deassignEW(ship: Ship, entry: EWEntry) {
        let amount = 1;
        let mod = 0;
        if (window.shipManager.hasSpecialAbility(ship, "ConstrainedEW")) mod += 1;//Mindrider ships have less efficient ELINT abilities - DK 19.07.24.     

        if (entry.type === "DIST") amount = 3 + mod;

        //Stage 10B - see buttonDeassignEW. This is the tooltip-menu path to the same act.
        if (!window.ew.canDeallocateEwNow(ship, amount)) return;

        entry.amount -= amount;

        ship.EW = ship.EW.filter(function (shipEwEntry) {
            return shipEwEntry.amount > 0;
        });

        window.webglScene.customEvent("ShipEwChanged", { ship: ship });
    },

    removeEW: function removeEW(ship: Ship) {
        /* ⚠️ STAGE 10B - INITIAL ORDERS ONLY, AND THAT IS A REAL RESTRICTION RATHER THAN CAUTION.
           "Remove All EW" clears every entry for the turn, Initial Orders allocations included. In
           the late window those are committed rows the server will not un-write (EW::diffLateEw
           takes positive deltas only), so the button would blank the panel and the next payload
           would put it all back. The per-entry remove buttons are the late window's way to undo,
           and they are bounded by ew.canDeallocateEwNow. */
        if (window.gamedata.gamephase != 1) return;

        for (let i = ship.EW.length - 1; i >= 0; i--) {
            let ew = ship.EW[i]!;
            if (ew.turn == window.gamedata.turn) ship.EW.splice(i, 1);
        }
        window.webglScene.customEvent("ShipEwChanged", { ship: ship });
    },
    /* The range of an ELINT function from `elint`: `base` hexes, or an Expert ELINT Officer's 25% more (OFFICERS_PLAN.md Stage 20 -
       officers.elintRange, off the numbers the server publishes to every viewer). Every ELINT range test below asks it. */
    elintRange: function elintRange(elint: Ship, base: number) {
        return window.officers ? window.officers.elintRange(elint, base) : base;
    },

    checkInELINTDistance: function checkInELINTDistance(ship: Ship, target: Ship, distance?: number) {
        if (!distance) distance = 30;

        return window.mathlib.getDistanceBetweenShipsInHex(ship, target) <= distance;
    },

    getJammerValueFromTo: function getJammerValueFromTo(shooter: Ship, target: Ship) {
        let jammerSystem: ShipSystem | null = null;
        let jammerValue = 0;

        if (target.faction == "Torvalus Speculators") {
            if (target.flight) return 0; //Torvalus fighters do not get Jammer effect.
            let shadingField = window.shipManager.systems.getSystemByName(target, "ShadingField");
            if (shadingField){
                if(!window.shipManager.systems.isDestroyed(target, shadingField) && !window.shipManager.power.isOffline(target, shadingField)) {
                    return 1; //Not destroyed or offline
                } else {
                    return 0; //Destroyed or offline
                }
            }else{
                let alphaShadingField = window.shipManager.systems.getSystemByName(target, "AlphaShadingField");
                if (alphaShadingField){
                    if(shooter.factionAge <= 2 && !window.shipManager.systems.isDestroyed(target, alphaShadingField) && !window.shipManager.power.isOffline(target, alphaShadingField)) {
                        return 1; //Not destroyed or offline
                    } else {
                        return 0; //Destroyed or offline
                    }                    
                }else{
                    return 0;
                }                
            }    
        }

        //A Jammer SYSTEM does not function in a nebula (NEBULA_PLAN.md #13, ruling D2 - stealth below is untouched). ⚠️ MIRROR PAIR with Jammer::getSpecialAbilityValue.
        if (shooter.faction != target.faction && !(window.nebula && window.nebula.isActive())) { //in-faction units ignore jammer (but not stealth!)
            jammerSystem = window.shipManager.systems.getSystemByName(target, "jammer");
            if (jammerSystem != null) {
                jammerValue = window.shipManager.systems.getOutput(target, jammerSystem);
            }
        }
        let stealthSystem = window.shipManager.systems.getSystemByName(target, "stealth");
        let stealthValue = 0;
        let distance = window.mathlib.getDistanceBetweenShipsInHex(shooter, target);
        //Amended this section to accommodate Hyach Stealth ships - DK 18.3.24				
        if ((stealthSystem != null) && (distance > 5) && target.flight) { //stealth-protected fighter at range >5 hexes may gain Stealth properties
            stealthValue = window.shipManager.systems.getOutput(target, stealthSystem);
        }
        let stealthDistance = 12; //Default for ships
        if (shooter.flight) stealthDistance = 4; //Fighters
        if (shooter.base) stealthDistance = 24; //Bases
        if ((stealthSystem != null) && (distance > stealthDistance) && target.shipSizeClass >= 0) { //stealth-protected ship at range >10 hexes may gain Stealth properties
            stealthValue = window.shipManager.systems.getOutput(target, stealthSystem);
        }

        if (stealthValue > jammerValue) jammerValue = stealthValue;//larger value is used

        if (jammerValue > 0) { //else no point
            //Advanced Sensors negate Jammer, Improved Sensors halve Jammer
            if (window.shipManager.hasSpecialAbility(shooter, "AdvancedSensors")) {
                jammerValue = 0; //negated
            } else if (window.shipManager.hasSpecialAbility(shooter, "ImprovedSensors")) {
                jammerValue = jammerValue * 0.5; //halved
            }
        } else {
            jammerValue = 0; //never negative
        }

        return jammerValue;
    },

    getSupportedOEW: function getSupportedOEW(ship: Ship, target: Ship) {
        let jammerValue = window.ew.getJammerValueFromTo(ship, target);
        if (jammerValue > 0) {
            return 0; //no lock-on on supported ship negates SOEW, if any
        }
        /*replaced by code above
        if(!shipManager.hasSpecialAbility(ship, "AdvancedSensors")){ //Advanced Sensors negate Jammer
            var jammer = shipManager.systems.getSystemByName(target, "jammer");

            if (jammer != null && shipManager.systems.getOutput(target, jammer) > 0 && !shipManager.systems.isDestroyed(target, jammer) && !shipManager.power.isOffline(target, jammer)) {
                // Ships with active jammers are immune to SOEW
                return 0;
            }
        }
        */

        let amount = 0;

        for (const elint of window.gamedata.ships || []) {
            if (elint == ship || !window.shipManager.isElint(elint)) continue;

            let range = window.ew.elintRange(elint, 30); //an Expert ELINT Officer's 38 (Stage 20)
            if (!window.ew.checkInELINTDistance(target, elint, range)) continue; //Check distance between target ship and ELINT
            if (!window.ew.checkInELINTDistance(ship, elint, range)) continue; //Check distance between firing ship and ELINT

            if (!window.ew.getEWByType("SOEW", elint, ship)) continue;

            jammerValue = window.ew.getJammerValueFromTo(elint, target);
            if (jammerValue > 0) continue; //no lock-on negates SOEW, if any

            //Check for Line of sight - DK Nov 2025
            //var blockedLosHex = weaponManager.getBlockedHexes();
            let blockedLosHex = window.gamedata.blockedHexes;
            let loSBlockedshooter = false;
            let loSBlockedtarget = false;

            if (blockedLosHex && blockedLosHex.length > 0) {
                let sPosELINT = window.shipManager.getShipPosition(elint);
                let sPosShooter = window.shipManager.getShipPosition(ship);
                let sPosTarget = window.shipManager.getShipPosition(target);

                loSBlockedtarget = window.mathlib.isLoSBlocked(sPosELINT, sPosTarget, blockedLosHex);
                if (loSBlockedtarget) continue; //Line of sight blocked to one of the relevant units, skip.  

                loSBlockedshooter = window.mathlib.isLoSBlocked(sPosELINT, sPosShooter, blockedLosHex);
                if (loSBlockedshooter) continue; //Line of sight blocked to one of the relevant units, skip.                                       
            }



            let foew: number; //legacy declared it with var in both branches: one variable
            if (window.shipManager.hasSpecialAbility(elint, "ConstrainedEW")) {//Mindrider ships have less efficient ELINT abilities - DK 19.07.24.
                foew = window.ew.getEWByType("OEW", elint, target) * 0.33;
                foew = Math.round(foew * 3) / 3;
            } else {
                foew = window.ew.getEWByType("OEW", elint, target) * 0.5;
            }

            let dist = window.ew.getDistruptionEW(elint); //account for ElInt being disrupted
            foew = foew - dist;

            if (foew > amount) amount = foew;
        }

        if (ship.flight) {
            // fighters only receive half the amount of SOEW
            amount = amount * 0.5;
        }

        return amount;
    },

    getSupportedDEW: function getSupportedDEW(ship: Ship) {
        let amount = 0;
        let elints = window.gamedata.getElintShips();
        for (let i in elints) {
            let elint = elints[i];
            if (elint.id === ship.id) continue;
            if (!window.ew.checkInELINTDistance(ship, elint, window.ew.elintRange(elint, 50))) continue; //SDEW only works within 50 hexes (an Expert ELINT Officer's 63) - mirrors EW::getSupportedDEW

            let fdew: number; //legacy declared it with var in both branches: one variable
            if (window.shipManager.hasSpecialAbility(elint, "ConstrainedEW")) {//Mindrider ships have less efficient ELINT abilities - DK 19.07.24.
                fdew = window.ew.getEWByType("SDEW", elint, ship) * 0.33;
                fdew = Math.round(fdew * 3) / 3;
            } else {
                fdew = window.ew.getEWByType("SDEW", elint, ship) * 0.5;
            }

            if (fdew > amount) amount = fdew;
        }

        return amount;
    },

    /* `ballistic`: the blanket against a ballistic weapon, which an Expert ELINT Officer's ELINT divides by 3, not 4 (OFFICERS_PLAN.md
       Stage 20 - officers.ballisticBlanket). ⚠️ MIRROR PAIR with EW::getBlanketDEW (PHP). */
    getSupportedBDEW: function getSupportedBDEW(ship: Ship, ballistic?: boolean) { // a boolean: is the shot ballistic
        let amount = 0;
        let elints = window.gamedata.getElintShips();
        for (let i in elints) {
            let elint = elints[i];

            //if(ship.faction != elint.faction)
            //if (ship.userid != elint.userid) continue;
            if (ship.team != elint.team) continue;

            if (!window.ew.checkInELINTDistance(ship, elint, window.ew.elintRange(elint, 20))) continue; //an Expert ELINT Officer's 25 (Stage 20)

            //Kirishiac ELINT modules: only what the modules whose arc holds this friendly pay (refits plan R10;
            //mirror of EW::getBlanketDEW)
            let blanket = window.ew.hasElintModules(elint) ? window.ew.getElintAreaPointsReaching(elint, ship, 'BDEW') : window.ew.getEWByType("BDEW", elint);
            if (ballistic && window.officers) blanket = window.officers.ballisticBlanket(elint, blanket); //Stage 20: counted in the quarters below

            let fdew: number; //legacy declared it with var in both branches: one variable
            if (window.shipManager.hasSpecialAbility(elint, "ConstrainedEW")) {//Mindrider ships have less efficient ELINT abilities - DK 19.07.24.
                fdew = blanket * 0.2;
            } else {
                fdew = blanket * 0.25;
            }

            if (fdew > amount) amount = fdew;
        }

        return amount;
    },

    getDistruptionEW: function getDistruptionEW(ship: Ship) {

        let amount = 0;
        //var blockedLosHex = weaponManager.getBlockedHexes();        
        let blockedLosHex = window.gamedata.blockedHexes; //Are there any blocked hexes, no point checking if no.	  

        for (const elint of window.gamedata.ships || []) {
            if (elint == ship || !window.shipManager.isElint(elint)) continue;

            if (!window.ew.checkInELINTDistance(ship, elint, window.ew.elintRange(elint, 30))) continue; //DIST only works within 30 hexes (an Expert ELINT Officer's 38) - mirrors EW::getDistruptionEW

            if (blockedLosHex && blockedLosHex.length > 0) {
                let loSBlocked = window.mathlib.isLoSBlocked(window.shipManager.getShipPosition(elint), window.shipManager.getShipPosition(ship), blockedLosHex);
                if (loSBlocked) continue; //Line of sight blocked to one of the relevant units, skip.
            }

            let fdew: number; //legacy declared it with var in both branches: one variable
            if (window.shipManager.hasSpecialAbility(elint, "ConstrainedEW")) {//Mindrider ships have less efficient ELINT abilities - DK 19.07.24.
                fdew = window.ew.getEWByType("DIST", elint, ship) / 4;
            } else {
                fdew = window.ew.getEWByType("DIST", elint, ship) / 3;
            }

            //if (fdew > amount)
            amount += fdew;
        }

        let num = window.ew.getNumOfOffensiveTargets(ship);
        if (num > 0) return amount / num;

        return 0; //no offensive target to disrupt: 0, as the server's EW::getDistruptionEW
    },

    /* ============================================================================================
       WALKERS OF SIGMA-957 - EW DETECTOR (WALKERS_OF_SIGMA_PLAN.md 3.8, Stage 10A)
       Server mirror: EW::collectEwDetectors / EW::savedEwAllowanceFromDetectors /
       EW::countEwDetectorsCovering / EW::getSavedEwAllowance in server/handlers/EW.php.
       ⚠️ MIRROR SET - a change to any one of these is a change to its twin.

       ⭐ WHY THIS IS MIRRORED AT ALL, when every other EW sweep is server-only. The rule is "in
       range BOTH BEFORE AND AFTER movement", and the after-movement position is a PLOTTED,
       UNCOMMITTED one - the server has not been told about it and by definition cannot be, because
       the whole point of the allowance is that the player spends it at the end of the Movement
       segment on the strength of where they ended up. shipManager.getShipPosition() already
       returns the plotted position during Movement, so this sweep tracks the drag for free.
       ============================================================================================ */

    /* Every EW DETECTOR on the board that is currently doing its job, as flat tuples
       (team, position, range). Collected ONCE and handed to the per-ship question below, so a
       fleet-wide loop costs one sweep rather than one per ship.

       ⚠️ THE SYSTEM SWEEP COMES FIRST AND EVERY OTHER QUESTION IS DEFERRED BEHIND IT, exactly as
       the server's twin does: in all but a handful of games nothing is an EW Detector, and a name
       comparison is the cheapest question available here.

       ⚠️ `effectiveRange` is the SERVER's answer after destruction and power-down; the two local
       tests after it exist because a player may power a detector down during Initial Orders and
       the server will not know until the phase is committed - which is exactly the window in which
       the allowance is being read. `range` is the fallback for the lobby, which has no
       effectiveRange (stripForJson is the in-game payload). */
    collectEwDetectors: function collectEwDetectors() {
        let detectors: EwDetector[] = [];

        for (const ship of window.gamedata.ships || []) {
            if (!ship || !ship.systems) continue;

            let systems: ShipSystem[] = [];
            for (const system of valuesOf(ship.systems)) {
                if (system && system.name === 'EWDetector') systems.push(system);
            }
            if (systems.length === 0) continue;

            if (ship.team === undefined || ship.team === null) continue;

            /* ⭐ "DOCKED SHIPS WITH EW DETECTORS STILL CONTRIBUTE THEIR SAVED EW TO SHIPS WITHIN 20
               HEXES" (user ruling 2026-09-12, WALKERS_OF_SIGMA_PLAN.md 3.14d). The three tests that
               used to stand here - destroyed, not deployed yet, no position - are all inside
               shipManager.getProjectionOrigin now, together with the one this rule adds: a unit
               STOWED in a carrier keeps detecting, from its CARRIER'S hex. Mirror of
               HangarOps::projectionOriginFor, and it keeps tracking the drag during Movement for
               the same reason it always did - getShipPosition returns the plotted position.
               ⚠️ An enemy's docked list is masked, so this answers null for their stowed detectors
               and they are silently dropped. That is harmless HERE and only here: the allowance is
               filtered to the viewer's own team (countEwDetectorsCovering), whose bays are
               disclosed to them. */
            let position = window.shipManager.getProjectionOrigin(ship);
            if (!position) continue;

            for (let d = 0; d < systems.length; d++) {
                let system = systems[d] as ShipSystem; // d < length

                if (window.shipManager.systems.isDestroyed(ship, system)) continue;
                if (window.shipManager.power.isOffline(ship, system)) continue;

                let published = parseInt(system.effectiveRange, 10);
                let range = isNaN(published) ? (parseInt(system.range, 10) || 0) : published;
                if (range <= 0) continue;

                detectors.push({ team: parseInt(ship.team, 10), pos: position, range: range });
            }
        }

        return detectors;
    },

    /* The rules' degrading ladder, and the ONLY place it is written on the client.
       "The first four EW Detectors allow the fleet to save 1 point of EW each. EW Detectors number
       5-8 allow the fleet to save 1/2 of a point each. All additional EW detectors allow only 1/4
       of a point each. Round down fractions of 1/4 and 1/2 and round up fractions of 3/4."

       ⭐ COUNTED IN QUARTERS, AS INTEGERS, START TO FINISH - see the server twin for why (every
       term is a multiple of 1/4, and integer arithmetic is the only kind that can be PROMISED
       identical in PHP and JavaScript). "Down at 1/4 and 1/2, up at 3/4" is floor(x + 1/4), i.e.
       floor((quarters + 1) / 4):
         1 -> 4q -> 1      4 -> 16q -> 4      5 -> 18q -> 4      8 -> 24q -> 6
         9 -> 25q -> 6    10 -> 26q -> 6     11 -> 27q -> 7     12 -> 28q -> 7   */
    savedEwAllowanceFromDetectors: function savedEwAllowanceFromDetectors(count: number) {
        count = parseInt(count, 10) || 0;
        if (count <= 0) return 0;

        let full = Math.min(count, 4);                          //detectors 1-4: a whole point each
        let halves = Math.min(Math.max(count - 4, 0), 4);       //detectors 5-8: half a point each
        let quarters = Math.max(count - 8, 0);                  //detectors 9+ : a quarter each

        let totalQuarters = (4 * full) + (2 * halves) + quarters;

        return Math.floor((totalQuarters + 1) / 4);
    },

    /* How many of `detectors` cover `position` for `team`. Split out from the ship question below
       because the rule asks it TWICE of the same unit - once at Initial Orders and once at the end
       of Movement - and the second position is one only the client holds. */
    countEwDetectorsCovering: function countEwDetectorsCovering(detectors?: EwDetector[] | null, team?: number, position?: Offset | null) {
        if (!detectors || detectors.length === 0 || !position) return 0;

        team = parseInt(team, 10);
        let count = 0;

        for (let i = 0; i < detectors.length; i++) {
            const detector = detectors[i] as EwDetector; // i < length
            if (parseInt(detector.team, 10) !== team) continue;
            if (detector.pos.distanceTo(position) > detector.range) continue;
            count++;
        }

        return count;
    },

    /* THE LADDER AT THIS SHIP'S POSITION, before the pool clamp below. Pass `detectors` when
       looping over a fleet; it is collected for you otherwise.
       ⚠️ MIRROR PAIR with EW::getDetectorAllowance (PHP).

       ⚠️ A unit that ends its movement out of range LOSES the point ("If a vessel declares that it
       is saving an EW point but ends its movement step out of range of the EW Detector, the point
       is lost"). Nothing declares: this is the same function asked at two different moments, and
       because getShipPosition() follows the plot it answers about where the ship WILL be while the
       player is still dragging, then about where it ended up once the Pre-Firing window opens. */
    getDetectorAllowance: function getDetectorAllowance(ship: Ship, detectors?: EwDetector[] | null): number {
        if (!ship) return 0;
        if (detectors === undefined || detectors === null) detectors = window.ew.collectEwDetectors();
        /* OFFICERS_PLAN.md Stage 3 - an EXPERT SCANNER aboard adds one point ON TOP of the ladder (user
           ruling 2026-10-10), wherever the ship is, so the empty-board exit must not skip his ship. Only
           the owner's team is sent the officer list, so an enemy ship answers 0 here. */
        let officer = window.officers ? window.officers.savedEwBonus(ship) : 0;
        if (detectors.length === 0 && officer === 0) return 0;

        /* ⭐ FLIGHTS ARE IN (user ruling 2026-09-10: "the effect applies to all Walker units").
           No test for one is needed and none is wanted: the ladder is a question about POSITION,
           and getSavedEwAllowance() then clamps it by what the unit actually has left to hold
           back. An ordinary flight has no EW pool at all, so that clamp answers 0 for it without
           this function ever having to know what a flight is - which is why the Mapmaker is the
           only flight in the game this reaches. */
        if (window.shipManager.isDestroyed(ship)) return 0;
        if (window.shipManager.getTurnDeployed(ship) > window.gamedata.turn) return 0;
        if (ship.team === undefined || ship.team === null) return 0;

        let position = window.shipManager.getShipPosition(ship);
        if (!position) return 0;

        let count = window.ew.countEwDetectorsCovering(detectors, ship.team, position);

        return window.ew.savedEwAllowanceFromDetectors(count) + officer;
    },

    /* ============================== STAGE 10B - THE POOL AND THE WINDOW =========================
       User ruling 2026-09-09: "If a ship spends all their EW on non-DEW EW types, then they are
       unable to save a point of EW (and the EW panel should reflect this during EW orders, so it
       doesn't misleadingly show a player saving some EW points for later when in fact they've spent
       them all on non-DEW uses). Essentially DEW is the only pool of unspent EW that saved EW can
       be drawn from in Pre-Firing/Firing."
       ============================================================================================ */

    /* THE POOL A SAVED POINT COMES OUT OF, and the ANCHOR every late-allocation sum is measured
       against.

       ⭐⭐ IT HAS TO BE THE COMMITTED DEW ROW, NOT getEWLeft(), and that is the whole trick of the
       late window. getEWLeft() is the LIVE remainder: it falls by one with every point spent. Using
       it as the budget would shrink the budget as the budget was spent - each point costing two -
       so the anchor must be a number that does not move while the player is clicking. The committed
       DEW row is exactly that: the server wrote it at the Initial Orders commit and the late window
       never touches it (only the server's own debit does, after the phase).

       ⚠️ THERE IS NO ROW DURING INITIAL ORDERS. convertUnusedToDEW writes it inside doCommit
       (gamedata.js), so while the player is still allocating there is nothing listed and the live
       remainder IS the answer - which is what makes the panel's figure track their clicking in the
       phase where the user asked it to.
       ⚠️ MIRROR PAIR with EW::getUnspentEw (PHP), including that fallback. */
    /* ⚠️ THE LIVE REMAINDER, FROM WHICHEVER POOL THIS UNIT ACTUALLY SPENDS (Stage 12).
       For a ship that is getEWLeft() - scanner output minus everything not DEW. For a FLIGHT it
       must be getFlightEwLeft(), because getEWLeft() answers about the flight's MINE-DETECTION
       allowance, which has nothing to do with the EW a saved point is held back from. Every late
       window sum below runs through here so the two can never drift apart. */
    getUnspentEwLive: function getUnspentEwLive(ship: Ship) {
        if (!ship) return 0;
        if (ship.flight) return Math.max(0, window.ew.getFlightEwLeft(ship));

        return Math.max(0, window.ew.getEWLeft(ship));
    },

    getSavedEwPool: function getSavedEwPool(ship: Ship) {
        if (!ship) return 0;

        let listed = window.ew.getListedDEW(ship);
        if (listed === null || listed === undefined) return window.ew.getUnspentEwLive(ship);

        return Math.max(0, listed);
    },

    /* HOW MANY EW POINTS THIS SHIP MAY ACTUALLY HOLD BACK - the ladder, clamped by the pool. This
       is the number the ship window shows and the number the late window budgets to.
       ⚠️ MIRROR PAIR with EW::getSavedEwAllowance (PHP). */
    getSavedEwAllowance: function getSavedEwAllowance(ship: Ship, detectors?: EwDetector[] | null) {
        let allowance = window.ew.getDetectorAllowance(ship, detectors);
        if (allowance <= 0) return 0;

        return Math.min(allowance, window.ew.getSavedEwPool(ship));
    },

    /* WHEN A SAVED POINT MAY BE SPENT (user ruling 2026-09-09): "'End of movement' in FV is
       essentially the start of Pre-Firing phase (if there is one) or start of Firing phase."
       5 is Pre-Firing and 3 is Firing. BOTH, sharing ONE budget - a turn whose Initial Orders had
       nothing to activate skips phase 5 entirely, and gating on 5 alone would silently deny the
       allowance in exactly the games where a player has fewest units left.
       ⚠️ MIRROR PAIR with EW::isLateEwPhase (PHP). */
    isLateEwPhase: function isLateEwPhase() {
        return (window.gamedata.gamephase === 5 || window.gamedata.gamephase === 3);
    },

    /* Is this unit's late-allocation window open right now? */
    isLateEwWindowOpen: function isLateEwWindowOpen(ship: Ship) {
        if (!ship) return false;
        if (!window.ew.isLateEwPhase()) return false;
        if (window.gamedata.waiting) return false;              //already committed this phase
        if (!window.gamedata.isMyShip(ship)) return false;      //EW is submitted per userid, not per team
        if (window.shipManager.isDestroyed(ship)) return false;

        return window.ew.getSavedEwAllowance(ship) > 0;
    },

    /* HOW MUCH OF THE ALLOWANCE HAS ALREADY GONE, derived rather than tracked.

       ⭐ ONE DERIVED NUMBER AND TWO BOUNDS IS THE WHOLE OF THE LATE-WINDOW BOOKKEEPING. Every point
       spent moves a point OUT of the unspent pool, so `pool - getEWLeft()` is what has been spent
       since the commit - no snapshot of the committed EW array, no per-entry marking, and nothing
       that a poll rebuilding gamedata.ships could get out of step with. The upper bound (may not
       exceed the allowance) is the budget; the lower bound (may not go below zero, i.e. getEWLeft
       may not rise above the pool) is what stops the player UNDOING an Initial Orders allocation in
       a phase where the server would ignore the removal anyway. */
    getLateEwSpent: function getLateEwSpent(ship: Ship) {
        if (!ship) return 0;

        //getUnspentEwLive, not getEWLeft: on a flight the latter is the mine-detection pool and
        //this subtraction would read a spend that never happened. See getUnspentEwLive.
        return Math.max(0, window.ew.getSavedEwPool(ship) - window.ew.getUnspentEwLive(ship));
    },

    /* What is left of the allowance. */
    getLateEwRemaining: function getLateEwRemaining(ship: Ship) {
        if (!ship) return 0;

        return Math.max(0, window.ew.getSavedEwAllowance(ship) - window.ew.getLateEwSpent(ship));
    },

    /* THE TWO GATES every allocation path funnels through.

       ⚠️ INITIAL ORDERS IS RETURNED UNCHANGED, deliberately and by an early `return true` rather
       than by a condition that happens to pass: phase 1 has its own long-standing rules (and its own
       `gamedata.waiting` handling, which differs between the assign and de-assign paths), and Stage
       10B must not quietly move any of them.

       `cost` is the EW the click actually consumes - 1 for everything except Disruption, which is 3
       (4 on a ConstrainedEW hull) and means nothing as a fragment. */
    canAllocateEwNow: function canAllocateEwNow(ship: Ship, cost?: number) {
        if (window.gamedata.gamephase === 1) return true;
        if (!window.ew.isLateEwWindowOpen(ship)) return false;

        return window.ew.getLateEwRemaining(ship) >= (cost || 1);
    },

    canDeallocateEwNow: function canDeallocateEwNow(ship: Ship, cost?: number) {
        if (window.gamedata.gamephase === 1) return true;
        if (!window.ew.isLateEwWindowOpen(ship)) return false;

        return window.ew.getLateEwSpent(ship) >= (cost || 1);
    },


    showAllEnemyEW: function showAllEnemyEW() {
        const ew: Any = window.ew; //legacy's bare name, so the TypeError message matches
        if (window.gamedata.gamephase > 1) {

            for (const ship of window.gamedata.ships || []) {

                if (window.gamedata.isMyShip(ship)) continue;

                ew.adEWindicators(ship);
            }
            legacyBareGlobal('drawEntities')(); //no such global any more: legacy throws a ReferenceError here
        }
    },

    showAllFriendlyEW: function showAllFriendlyEW() {
        const ew: Any = window.ew; //legacy's bare name, so the TypeError message matches
        for (const ship of window.gamedata.ships || []) {

            if (!window.gamedata.isMyShip(ship)) continue;

            ew.adEWindicators(ship);
        }
        legacyBareGlobal('drawEntities')(); //no such global any more: legacy throws a ReferenceError here
    },


};
}
