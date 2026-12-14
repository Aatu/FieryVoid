
// eslint-disable-next-line @typescript-eslint/no-explicit-any
import type { Ship } from '../model/ship';
import type { Slot } from '../types/gamedata';
import type { PhpMap } from '../types/ship';
import { firstElement } from '../model/accessors';

//Stage 9: look up the per-flight pointCost of a stored craft's phpclass from
//window.staticShips so the carrier's fleet-list line can include the value
//of anonymous stash records (orphaned partial-launch records and the like).
//Returns 0 when the class isn't preloaded (e.g. a ship file forgot to add it
//to $spawnableClasses) so we degrade silently instead of crashing the row.
export function pointCostForPhpclass(phpclass: string) {
    if (!phpclass || !window.staticShips) return 0;
    for (let faction in window.staticShips) {
        let bp = window.staticShips[faction] && window.staticShips[faction][phpclass];
        if (bp) return parseInt(bp.pointCost || 0, 10);
    }
    return 0;
}

//Stage 9: sum the pointCost of every anonymous hangarUsage entry on $ship.
//dockedFlightId entries are skipped — those craft are represented by their
//own (removed=true) flight ship row in the fleet list, so counting them
//here would double-credit. Shuttles auto-fill carriers and have pointCost=0,
//so they contribute nothing.
//
//Stage 21.5 (no-split): under the no-split model EVERY value-bearing docked
//flight is its own ship row (full dock links dockedFlightId to the source
//flight; partial dock/launch link to a "- Split" K-flight). The only anonymous
//(no-dockedFlightId) entries left are auto-fill shuttles (pointCost 0), so this
//helper now contributes 0 in practice. It is KEPT as a deliberate legacy/orphan
//safety net: a legacy DB (pre-no-split fragment docks) or a future orphan entry
//carrying real value is still credited to the carrier rather than silently
//dropped. Don't remove without auditing legacy-shape games (Stage 21.6).
//
//Stage 18: a destroyed-non-jumped carrier loses its stash to the wreck —
//don't credit the carrier for contents it no longer has. (Server-side,
//processCarrierDestructionEscapes clears hangarUsage post-roll AND now persists
//that clear — Stage 21.4 fix — so this is 0 by next load, but the guard still
//covers the in-request window between destruction and the next setCriticals
//sweep.) Jumped carriers keep their stash since the jumped-flight preservation
//path treats the whole carrier+contents as off-board-but-intact.
export function dockedCraftStashValue(ship: Ship) {
    if (!Array.isArray(ship.systems)) return 0;
    if (window.shipManager.isDestroyed(ship) && !window.shipManager.hasJumpedNotDestroyed(ship)) return 0;
    let total = 0;
    for (let s = 0; s < ship.systems.length; s++) {
        let sys = ship.systems[s];
        if (!sys || !Array.isArray(sys.hangarUsage)) continue;
        //Stage S: held integrated fighters (ShadowHangar bays) are NOT credited here —
        //the carrier's enhValue already pays for the whole integrated complement, and
        //the launched ones are netted off separately (see integratedFighterCarrierAdjust).
        //Counting the held ones here too would double-credit the carrier.
        if (sys.isShadowHangar) continue;
        for (let u = 0; u < sys.hangarUsage.length; u++) {
            let entry = sys.hangarUsage[u];
            if (!entry || entry.dockedFlightId) continue;
            let per = pointCostForPhpclass(entry.phpclass);
            if (per <= 0) continue;
            let size = parseInt(entry.flightSize || 1, 10);
            total += per * size / 6;
        }
    }
    return Math.round(total);
}

//Stage S (fleet-value attribution): integrated Shadow fighters are PAID FOR by the
//carrier (the SHAD_FTRL enhValue covers the whole complement), but once LAUNCHED each
//is valued on its own flight row in the fleet list. To keep the fleet total honest and
//make the carrier's value move with its fighters (drop on launch, rise on dock), we net
//the LAUNCHED-OUT integrated fighters off the carrier's value here.
//
//  launchedOut = purchased (integratedFighterCount) - heldNow (anonymous ShadowHangar
//                hangarUsage entries still in the bay)
//  adjust      = launchedOut * perCraft   (subtracted from the carrier's value)
//
//No carrier<->flight linkage exists client-side, so we derive launchedOut from the gap
//between what was bought and what's still docked — exact because every integrated fighter
//is either held in a ShadowHangar bay or out as a flight row. Returns 0 for non-integrated
//ships. The carrier's own value (base + enhValue) keeps the HELD fighters' share; the
//launched flight rows (pointCost * craft/6 via activeFlightValue) carry the rest, so the
//fleet total is conserved and reabsorbed fighters silently fold back into the carrier.
export function integratedFighterCarrierAdjust(ship: Ship) {
    let purchased = parseInt(ship.integratedFighterCount || 0, 10);
    if (purchased <= 0 || !Array.isArray(ship.systems)) return 0;
    let perCraft = parseInt(ship.integratedFighterPerCraft || 0, 10);
    if (perCraft <= 0) return 0;

    //Count the integrated fighters STILL HELD in the carrier's ShadowHangar bays.
    //We count regardless of destroyed/jumped state: integrated fighters that were
    //still aboard when the carrier died (or jumped) went down/away WITH THE SHIP —
    //they were paid for via the carrier's enhValue and their CP belongs on the
    //carrier's row, NOT netted off as "launched". The server preserves these held
    //entries through destruction (processCarrierDestructionEscapes exempts
    //ShadowHangars from the wreck wipe), so heldNow stays accurate and a destroyed
    //base with 3 fighters aboard reads 10,450 not 10,000.
    let heldNow = 0;
    for (let s = 0; s < ship.systems.length; s++) {
        let sys = ship.systems[s];
        if (!sys || !sys.isShadowHangar || !Array.isArray(sys.hangarUsage)) continue;
        for (let u = 0; u < sys.hangarUsage.length; u++) {
            let entry = sys.hangarUsage[u];
            if (!entry || entry.phpclass !== 'ShadowMediumFighterFlight') continue;
            if (entry.cannotLaunch) continue;   //wreck — no value
            heldNow += parseInt(entry.flightSize || 1, 10);
        }
    }

    let launchedOut = Math.max(0, purchased - heldNow);
    return launchedOut * perCraft;
}

//Stage S: true when an integrated Shadow flight (ShadowMediumFighterFlight) has fully
//reabsorbed into its carrier — i.e. it has NO craft still in space. A craft is "in space"
//if it's neither destroyed nor docked/disengaged/split-launched. (A CUT OFF craft IS still
//in space and flying, so a flight holding any cut-off fighter is NOT fully reabsorbed and
//keeps its row.) When every craft has docked, the flight's value has folded back into the
//carrier (integratedFighterCarrierAdjust credits the bay), so the row would only duplicate
//— and, since docked craft read as destroyed, it would mislabel as "Destroyed".
export function isFullyReabsorbedIntegratedFlight(flight: Ship) {
    if (!flight || flight.flight !== true || !Array.isArray(flight.systems)) return false;
    //Integrated fighters only (ordinary flights keep their normal docked/destroyed rows).
    if (flight.phpclass !== 'ShadowMediumFighterFlight') return false;
    let anyInSpace = false;
    for (let i = 0; i < flight.systems.length; i++) {
        let ftr = flight.systems[i];
        if (!ftr || !ftr.fighter) continue;
        if (ftr.destroyed) continue;
        if (window.shipManager.criticals.hasCritical(ftr, "DockedFighter")) continue;
        if (window.shipManager.criticals.hasCritical(ftr, "DisengagedFighter")) continue;
        if (window.shipManager.criticals.hasCritical(ftr, "SplitLaunchedFighter")) continue;
        //Still flying (includes CUT OFF craft) — the flight stays on the board.
        anyInSpace = true;
        break;
    }
    return !anyInSpace;
}

//Hangar Ops Stage 21.7 (value follow-up): re-base the value of a flight that has
//craft which LEFT to their own fleet-list row — a partial DOCK (DockedFighter) or
//a partial LAUNCH from a docked remnant (SplitLaunchedFighter) — onto just the
//craft this row still holds. The flight keeps its full flightSize (replay/reload-
//safe — the departed craft's state lives on the "- Split" row and returns on
//relaunch), so the raw base (pointCost*flightSize/6 + enh) counts the departed
//craft, while the server combatValue (round(100*present/total)) discounts them in
//the denominator. The two compound and don't cancel (the CV multiply also scales
//the enh term, which shouldn't be discounted):
//  - in-space partial-DOCK remnant rendered 360*0.5 = 180 vs the 228 a clean
//    flight of 3 shows (game 4148);
//  - docked partial-LAUNCH remnant rendered 612*0.5 = 306 vs the 402 the launched
//    "- Split" flight correctly shows (game 4151).
//Recomputing base + CV over the retained roster makes each remnant read the same
//as an equivalent fresh flight of that size, and the two rows sum to the original.
//
//IMPORTANT — only DockedFighter / SplitLaunchedFighter re-base the row (those craft
//moved to ANOTHER row, so counting them here double-counts). DESTROYED and
//DisengagedFighter (the B5W combat-DROPOUT mechanic — a fighter that took too much
//damage and left the game) are "lost points": they STAY in this flight's paid
//roster (full base) and contribute 0 to combat value, exactly as a flight valued
//before Hangar Operations. So a flight of 6 that lost 2 in combat still shows
//300/450 (full base, reduced current), not 300/300.
//
//Returns null only for a non-flight / a flight with no Fighter subsystems, so those
//fall through to the default pointCost*flightSize/6 + server combatValue path. For
//any real flight it returns the precise {activeCraft, combatValue} the caller uses
//for BOTH base and current value:
//
//  - activeCraft = retained roster (full fighters minus departed) → the base count.
//  - combatValue = 100 * cvAccum / roster, computed as a FRACTION and NOT pre-rounded
//    to a whole percent. The caller rounds ONCE at the very end (base * cv/100). This
//    also removes a long-standing display artifact: the server's calculateCombatValue
//    rounds the percentage to an integer (e.g. 5/6 active -> round(83.333) = 83), and
//    multiplying that back gave round(348 * 83/100) = 289 instead of the true
//    348 * 5/6 = 290 (game 4150). Computing the fraction here and rounding once fixes
//    the off-by-one. The fraction matches FighterFlight::calculateCombatValue exactly
//    (active craft worth 1, >50%-damaged worth 0.75, destroyed/dropped-out worth 0) —
//    just without the intermediate integer rounding. (FighterFlight CV has none of the
//    structure/engine/sensor modifiers the ship CV does, so this is faithful.)
export function activeFlightValue(ship: Ship) {
    if (!ship || ship.flight !== true || !Array.isArray(ship.systems)) return null;

    let totalCraft = 0;  //all fighters in this ship (full roster)
    let departed = 0;    //craft that LEFT to their own row (Docked / SplitLaunched)
    let roster = 0;      //craft still belonging to THIS row's value (totalCraft - departed)
    let cvAccum = 0;     //combat-value weight summed over the retained roster
    for (let i = 0; i < ship.systems.length; i++) {
        let fighter = ship.systems[i];
        if (!fighter || !fighter.fighter) continue;   //skip non-Fighter entries
        totalCraft++;

        //Departed to its own row — excluded from this row's base AND its CV.
        if (window.shipManager.criticals.hasCritical(fighter, "DockedFighter") ||
            window.shipManager.criticals.hasCritical(fighter, "SplitLaunchedFighter")) {
            departed++;
            continue;
        }

        //Stays in this flight's paid roster. Destroyed / combat-dropped-out craft
        //count toward base (full as-paid value) but add 0 combat value — lost points.
        roster++;
        if (fighter.destroyed ||
            window.shipManager.criticals.hasCritical(fighter, "DisengagedFighter")) {
            continue;   //0 CV weight
        }
        //Mirror FighterFlight::calculateCombatValue: >50% damage -> 3/4 value.
        let dmg = window.damageManager.getDamage(ship, fighter);
        if ((fighter.maxhealth - dmg) * 2 < fighter.maxhealth) {
            cvAccum += 0.75;
        } else {
            cvAccum += 1;
        }
    }

    //No Fighter subsystems (shouldn't happen for a real flight) — let the default
    //path handle it rather than divide by zero.
    if (roster <= 0) return null;

    //A flight that LEFT through hyperspace under its own power (Mapmaker probes) keeps the
    //value it had when it went - FighterFlight::calculateCombatValue's first branch. The jump
    //takes it off the board by destroying EVERY craft, so the count above reads 0; the server
    //snapshotted the value before that ('jumped' note) and sends it as combatValue.
    if (window.shipManager.hasJumpedNotDestroyed(ship) && ship.combatValue !== undefined) {
        return { activeCraft: roster, combatValue: Number(ship.combatValue) };
    }

    //Unrounded fraction; caller rounds once after multiplying by base.
    let effectiveCV = 100 * (cvAccum / roster);
    return { activeCraft: roster, combatValue: effectiveCV };
}


export function createFleetListManager() {
return {

    initialized: false,
    refreshed: true,

    /* ── View state (LOG_PANEL_REDESIGN_PLAN.md Stage 3) ─────────────────────────
       Presentation only. Nothing here changes what is READ out of gamedata - the rows
       are all built, and these decide which of them are on screen and in what order. */
    teamFilter: 0,          //0 = all teams
    onMapOnly: false,
    sortKey: null as string | null,          //null = build order (initiative order within the slot)
    sortDir: 1,

    PREF_KEY: 'fv.fleetList.view',

    prepare: function prepare() { },

    displayFleetLists: function displayFleetLists() {
        if (!window.fleetListManager.initialized) {
            window.$("#fleetListBody").empty();
            const template = window.$("#logtemplates .fleetlistentry");

            let uniqueTeams: number[] = [];
            for (const slot of Object.values(window.gamedata.slots || {})) {
                let team = parseInt(slot.team, 10);
                if (team > 0 && !uniqueTeams.includes(team)) {
                    uniqueTeams.push(team);
                }
            }
            uniqueTeams.sort(function (a, b) { return a - b; });

            for (let t = 0; t < uniqueTeams.length; t++) {
                let currentTeam = uniqueTeams[t];
                for (const slot of Object.values(window.gamedata.slots || {})) {
                    if (parseInt(slot.team, 10) === currentTeam) {
                        window.fleetListManager.createFleetList(slot, template);
                    }
                }
            }

            //The same sweep the loop above already needed, reused for the control bar's
            //team picker rather than derived a second time.
            window.fleetListManager.buildTeamFilter(uniqueTeams);

            window.fleetListManager.initialized = true;
        } else if (!window.fleetListManager.refreshed) { //Just refresh whether orders committed or not.
            // Only update turnTaken text if refreshing
            for (const slot of Object.values(window.gamedata.slots || {})) {
                window.fleetListManager.updateTurnTakenInFleetHeader(slot);
            }

            // Reset the flag
            window.fleetListManager.refreshed = true;
        }

        window.fleetListManager.updateFleetList();
    },

    /* ALWAYS DRAWN, at any team count (user, 2026-08-31). The plan hid it below three
       teams on the grounds that a 2-player game's picker has only two real options and is
       noise - but a control that comes and goes with the game is worse than one option too
       many, and filtering to one side of a duel is a perfectly ordinary thing to want.
       Only a game with NO teams at all (nothing to pick between) still hides it. */
    buildTeamFilter: function buildTeamFilter(uniqueTeams: number[]) {
        let sel = window.$("#fleetTeamFilter");
        if (!sel.length) return;

        if (!uniqueTeams.length) {
            window.$("#fleetTeamFilterWrap").hide();
            window.fleetListManager.teamFilter = 0;
            return;
        }

        //A remembered team from a DIFFERENT game may not exist in this one, which would
        //filter every fleet away with a picker that says "All teams".
        if (window.fleetListManager.teamFilter && uniqueTeams.indexOf(window.fleetListManager.teamFilter) === -1) {
            window.fleetListManager.teamFilter = 0;
        }

        let html = "<option value='0'>All teams</option>";
        for (let i = 0; i < uniqueTeams.length; i++) {
            html += "<option value='" + uniqueTeams[i] + "'>Team " + uniqueTeams[i] + "</option>";
        }
        sel.html(html).val(String(window.fleetListManager.teamFilter));
        window.$("#fleetTeamFilterWrap").show();
    },

    createFleetList: function createFleetList(slot: Slot, template: JQuery) {
        let shipArray = new Array();

        // Clone the template and append to the INFO tab's scrolling body. It used to go
        // straight into #gameinfo, which put the fleets in the same box as the panel's
        // chrome; a body of its own is what lets the head and control bars stay put.
        let fleetlistentry = template.clone(true).appendTo("#fleetListBody");

        // CHANGED: Use a unique class based on slot ID instead of just playerid (to avoid DOM selector collisions)
        fleetlistentry.addClass("slot_" + slot.slot);
        fleetlistentry.attr("data-team", parseInt(slot.team, 10) || 0);

        let teamName = "TEAM " + slot.team;

        // Colour ONLY the "TEAM X" label to match the combat-log scheme:
        // observers (and 3+-team participants) get the absolute per-team palette;
        // 2-team participants get relative mine=green / ally=blue / enemy=red.
        // Player name + points keep their default colour for now.
        let headerColor = window.gamedata.getFleetHeaderColorRGB(slot);
        let headerColorStyle = "color:" + headerColor + ";";

        /* The 3px rail is the SECOND arm of the same two-arm allegiance gate as the label:
           both take their colour from getFleetHeaderColorRGB, so a 4-team game and a 2-team
           game agree about it. Never give this rail a CSS-class colour - that arm only ever
           fires for 2-team participants (arch_team_colour_logic).

           ⭐ ONE WRITE PAINTS THE WHOLE SLOT (user, 2026-08-31). This used to set
           border-left-color directly on .fleetheader, so the rail stopped at the header and
           the rows below it looked unattached to the fleet they belong to. It now sets a
           custom property on the BLOCK; logPanel.css hangs the header's rail, the column
           head's and every row's off that one value, and inheritance carries it to all of
           them - so rows built later in this function need no inline style of their own,
           and a row rebuilt mid-turn cannot lose the colour.

           setProperty, not .attr("style", ...): .attr would REPLACE the style attribute,
           and this element is the one the row templates are cloned out of. */
        (fleetlistentry.get(0) as HTMLElement).style.setProperty("--fv-fleet-rail", headerColor); // a clone of the one template element
        fleetlistentry.find(".fleetheader")
            .html(
                "<span class='headername' style='" + headerColorStyle + "'>" + teamName + "</span><span class='playername'>" + slot.playername + "</span>"
            );

        let mineGroups: Record<string, Ship[]> = {};

        // Build list of ships for this player
        let ship: Ship; //legacy: `var ship` here is the one the shipArray loop below reassigns
        for (ship of Object.values(window.gamedata.ships || [])) {
            if (window.gamedata.isTerrain(ship.shipSizeClass, ship.userid)) continue;

            //Hangar Ops Stage 9: a docked flight whose fighters were all
            //disengaged (e.g. partial relaunch consumed its identity) carries
            //combatValue 0 and adds no information — skip it. Normal docked
            //flights (combatValue > 0) still render as "Docked" rows.
            if (ship.removed && ship.flight && (ship.combatValue === 0)) continue;

            //Stage S: an integrated Shadow flight that has fully REABSORBED (every craft
            //landed/docked, none still flying or cut off) is folded back into its carrier's
            //value — it must NOT render its own row (it would otherwise show as "Destroyed"
            //since all its fighters are docked-and-inactive but the source flight row may
            //not be flagged removed). Skip when no craft remain in space (alive or cut off).
            if (ship.flight && isFullyReabsorbedIntegratedFlight(ship)) continue;

            if (ship.userid == slot.playerid && ship.slot == slot.slot) {
                if (ship.mine) {
                    if (ship.spawned != -1) continue; // Exclude spawned mines

                    let stealthSystem = window.shipManager.systems.getSystemByName(ship, "mineStealth");
                    let shipClass = ship.shipClass;
                    if (stealthSystem && !stealthSystem.isMineRevealed(ship)) {
                        shipClass = "Mine";
                    }

                    if (!mineGroups[shipClass]) {
                        mineGroups[shipClass] = [];
                    }

                    (mineGroups[shipClass] as Ship[]).push(ship); // set just above
                } else {
                    shipArray.push(ship);
                }
            }
        }

        let fleetlisttable = fleetlistentry.find(".fleetlist");

        // CHANGED: Only search for the template inside this fleetlistentry, not globally
        template = fleetlistentry.find(".fleetlistline");

        let fleetlistline = template.clone(true);

        // Remove original template line (so it doesn’t get duplicated)
        fleetlistentry.find(".fleetlistline").remove();

        /* Column heads are SORT CONTROLS now (data-sort), so they carry a class of their
           own to keep them out of the row sweeps that follow. Labels are shortened to fit
           the fixed grid tracks - "Current Value" was wider than the column it headed. */
        fleetlistline.addClass("fleetlisthead");
        fleetlistline.html("<span>"
            + "<span class='shipname header' data-sort='name'>Ship Name</span>"
            + "<span class='shipclass header' data-sort='class'>Class</span>"
            + "<span class='shiptype header' data-sort='type'>Type</span>"
            + "<span class='initiative header' data-sort='ini'>Ini</span>"
            + "<span class='value header' data-sort='value'>Value</span>"
            + "</span>");
        fleetlistline.appendTo(fleetlisttable);

        let totalBaseValue = 0;
        let totalCurrValue = 0;

        // Add each ship to the list
        for (let index in shipArray) {
            ship = shipArray[index];
            fleetlistline = template.clone(true);

            let shiptype = "unknown";
            switch (ship.shipSizeClass) {
                case -1:
                    shiptype = "Squadron";
                    break;
                case 1:
                    shiptype = "MCV";
                    break;
                case 2:
                    shiptype = "HCV";
                    break;
                case 3:
                    shiptype = "Capital";
                    break;
                default:
                    break;
            }

            let baseValue = ship.pointCost || 0;
            //Hangar Ops Stage 21.7: value a flight from its actual craft via
            //activeFlightValue — base on the retained roster (excluding craft that
            //split off to their own Docked/Split row) and an UNROUNDED combat-value
            //fraction. This both re-bases partial-dock/launch remnants and removes
            //the server CV's integer-percent rounding (the round happens once below,
            //fixing e.g. 289 -> 290 for a 5/6-active flight). Falls back to the
            //flightSize + server-combatValue path only for a non-flight or a flight
            //with no Fighter subsystems (activeVal null).
            let activeVal = activeFlightValue(ship);
            let effectiveCV = (ship.combatValue !== undefined ? ship.combatValue : 100);
            if (ship.flight === true) {
                if (activeVal) {
                    baseValue = (ship.pointCost || 0) * (activeVal.activeCraft / 6);
                    effectiveCV = activeVal.combatValue;   //unrounded fraction; rounded once below
                } else {
                    // Flights have cost calculated per 6 fighters
                    baseValue = (ship.pointCost || 0) * (ship.flightSize / 6);
                }
            }
            baseValue = Math.round(baseValue + (ship.pointCostEnh || 0) + (ship.pointCostEnh2 || 0));

            //Stage S: net LAUNCHED integrated fighters off this carrier BEFORE applying its
            //combat value — their worth now lives on their own flight rows (valued at their
            //own CV), so the carrier's combat damage must NOT scale them. The carrier keeps
            //only its HELD integrated fighters' share of enhValue; its value drops as they
            //launch and rises as they reabsorb on dock. Subtract from the BASE so the CV
            //multiply below applies only to the hull + retained complement.
            let intAdjust = integratedFighterCarrierAdjust(ship);
            if (intAdjust > 0) baseValue = Math.max(0, baseValue - intAdjust);

            let currValue = Math.round(baseValue * effectiveCV / 100);

            //Stage 9: carriers carry the point cost of any anonymous docked
            //craft (auto-filled shuttles are 0-cost; orphaned fighter records
            //from partial relaunches contribute). dockedFlightId records are
            //shown as separate "Docked" rows, so we deliberately skip them.
            //We add the same value to both baseValue and currValue — stash
            //craft take no damage in storage; hangar damage that evicts them
            //is reflected by the entry no longer being in hangarUsage.
            let stashValue = dockedCraftStashValue(ship);
            if (stashValue > 0) {
                baseValue += stashValue;
                currValue += stashValue;
            }

            totalBaseValue += baseValue;
            totalCurrValue += currValue;

            /* `unitrow` means "there is something here worth opening" - it is what carries
               the hover highlight and the right-click / long-press route to the ship
               window. The mine group and the enemy's reinforcement SUMMARY below
               deliberately do not get it: neither is a single unit with a ship object
               behind it. setRowState takes it back off destroyed and jumped rows, which
               are gone from the battle - but NOT off docked or hyperspace ones, which are
               yours and still coming back (user decisions, 2026-08-31). */
            let iniOrder = window.shipManager.getIniativeOrder(ship);
            fleetlistline.addClass("unitrow").attr("data-shipid", ship.id);
            fleetlistline.attr("data-sort-name", String(ship.name).toLowerCase());
            fleetlistline.attr("data-sort-class", String(ship.shipClass).toLowerCase());
            fleetlistline.attr("data-sort-type", shiptype.toLowerCase());
            fleetlistline.attr("data-sort-ini", parseFloat(iniOrder) || 0);
            fleetlistline.attr("data-sort-value", currValue);

            fleetlistline.html(
                "<span id='" + ship.id + "'>" +
                "<span class='shipname clickable' data-shipid='" + ship.id + "'>" + ship.name + "</span>" +
                "<span class='shipclass'>" + ship.shipClass + "</span>" +
                "<span class='shiptype'>" + shiptype + "</span>" +
                "<span class='initiative'>" + iniOrder + "</span>" +
                "<span class='value'>" + currValue + '/' + baseValue + "CP</span>" +
                //Discoverability for the right-click / long-press gesture, and on touch a
                //tap target for it in its own right - the same reasoning as the hex
                //picker's details button (arch_hex_stack_picker).
                "<span class='rowinfo' title='Open ship window' role='button'>&#9432;</span>" +
                "<span class='shipstatus'></span></span>"
            );

            fleetlistline.appendTo(fleetlisttable);
        }

        // Add grouped mines to the list
        for (let mineClass in mineGroups) {
            let mines = mineGroups[mineClass] as Ship[]; // a for...in key
            let firstMine = mines[0] as Ship; // a group is made with its first mine
            let bulkBuy = 0;

            fleetlistline = template.clone(true);
            let shiptype = "Mine";

            let combinedBaseValue = 0;
            let combinedCurrValue = 0;

            for (let m in mines) {
                let mine = (mines as unknown as PhpMap<Ship>)[m] as Ship; // a for...in key over the array
                let mCount = mine.bulkBuy || 1;
                bulkBuy += mCount;
                let mBaseValue = Math.round(((mine.pointCost || 0) + (mine.pointCostEnh || 0) + (mine.pointCostEnh2 || 0)) * mCount);
                let mCurrValue = Math.round(mBaseValue * (mine.combatValue !== undefined ? mine.combatValue : 100) / 100);
                combinedBaseValue += mBaseValue;
                combinedCurrValue += mCurrValue;
            }

            let uniqueClassCount = Object.keys(mineGroups).length;
            let surchargeMultiplier = 1 + ((uniqueClassCount - 1) * 0.10);

            // Apply fleet-wide 100pt premium and class surcharges uniformly to the display values
            // To make it look right on a per-row basis, we take the raw mine group cost, 
            // add its proportional share of the 100pt premium, and multiply by surcharge.
            let rawTotalMineCost = 0;
            for (let mC in mineGroups) {
                for (let mm in mineGroups[mC]) {
                    let mmCount = ((mineGroups[mC] as unknown as PhpMap<Ship>)[mm] as Ship).bulkBuy || 1; // for...in keys
                    rawTotalMineCost += Math.round(((((mineGroups[mC] as unknown as PhpMap<Ship>)[mm] as Ship).pointCost || 0) + (((mineGroups[mC] as unknown as PhpMap<Ship>)[mm] as Ship).pointCostEnh || 0) + (((mineGroups[mC] as unknown as PhpMap<Ship>)[mm] as Ship).pointCostEnh2 || 0)) * mmCount); // for...in keys
                }
            }

            let GroupProportion = (rawTotalMineCost > 0) ? (combinedBaseValue / rawTotalMineCost) : 0;
            let finalGroupBaseValue = Math.round((combinedBaseValue + (100 * GroupProportion)) * surchargeMultiplier);
            //ts-client-fixes (user ruling): the row shows the premium-inclusive price the lobby charges
            //(gamedata.fleetCost), and its current value keeps the GROUP's own damaged/total ratio - not
            //the first mine's combatValue - so the rows sum to the header.
            let finalGroupCurrValue = (combinedBaseValue > 0) ? Math.round(finalGroupBaseValue * combinedCurrValue / combinedBaseValue) : 0;

            totalBaseValue += finalGroupBaseValue;
            totalCurrValue += finalGroupCurrValue;

            let displayName = mineClass + " (" + bulkBuy + ")";

            /* No `unitrow`: a mine group is a BULK row, not a single unit, so there is no
               ship object for the window to open. It is still ON THE MAP though, so the
               "On map only" filter must leave it alone - hence its own class. */
            fleetlistline.addClass("minerow");
            fleetlistline.attr("data-sort-name", displayName.toLowerCase());
            fleetlistline.attr("data-sort-class", String(mineClass).toLowerCase());
            fleetlistline.attr("data-sort-type", "mine");
            fleetlistline.attr("data-sort-ini", parseFloat(window.shipManager.getIniativeOrder(firstMine)) || 0);
            fleetlistline.attr("data-sort-value", finalGroupCurrValue);

            fleetlistline.html(
                "<span>" +
                "<span class='shipname' style='cursor:default;' title='Mines cannot be selected here'>" + displayName + "</span>" +
                "<span class='shipclass'>" + mineClass + "</span>" +
                "<span class='shiptype'>" + shiptype + "</span>" +
                "<span class='initiative'>" + window.shipManager.getIniativeOrder(firstMine) + "</span>" +
                "<span class='value'>" + finalGroupCurrValue + '/' + finalGroupBaseValue + "CP</span>" +
                "<span class='shipstatus'></span></span>"
            );

            fleetlistline.appendTo(fleetlisttable);
        }

        /* REINFORCEMENTS_PLAN.md §3.6 - THE ENEMY'S VIEW OF A FLEET STILL IN HYPERSPACE: one row
           carrying a count and a point total, and nothing else. Never classes, never names.

           These two numbers are non-zero ONLY in a masked payload: the sweep that fills them
           (TacGamedata::hideHyperspaceReinforcements) is the same one that deletes those units from
           $this->ships, so the owner and their team never reach this branch - they got the real
           rows, which the shipArray loop above has already listed and priced (it has no deploy-turn
           filter, by design).

           ⭐ THE POINTS GO INTO THE HEADER TOTAL, and that is the point of having them. The owner's
           own copy already counts these units, so leaving them out here would make the two players'
           headers disagree about the same fleet - which is itself a tell, and a louder one than the
           number. Added BEFORE the Chameleon adjustment below so the curr/base ratio it computes
           stays coherent.

           Current == base: a unit that has never been on the board has taken no damage. */
        let reinfCount = parseInt(slot.reinforcementCount, 10) || 0;
        let reinfPoints = parseInt(slot.reinforcementPoints, 10) || 0;
        if (reinfCount > 0) {
            fleetlistline = template.clone(true);
            //No .clickable, no id and no `unitrow`: there is no unit here to scroll to or to
            //open a window for - this is an AGGREGATE of the enemy's masked-out units. Same
            //reasoning as the mine group's un-clickable name above. It is off the board, so
            //the "On map only" filter DOES hide it (the .hyperspace class it already carries
            //is what that filter reads).
            fleetlistline.addClass("reinfrow");
            fleetlistline.attr("data-sort-name", "reinforcements");
            fleetlistline.attr("data-sort-class", "");
            fleetlistline.attr("data-sort-type", "unknown");
            fleetlistline.attr("data-sort-ini", 9999);
            fleetlistline.attr("data-sort-value", reinfPoints);
            fleetlistline.html(
                "<span>" +
                "<span class='shipname hyperspace' style='cursor:default;' title='Bought as reinforcements and still in hyperspace'>Reinforcements</span>" +
                "<span class='shipclass hyperspace'>" + reinfCount + (reinfCount === 1 ? " unit" : " units") + "</span>" +
                "<span class='shiptype hyperspace'>Unknown</span>" +
                "<span class='initiative hyperspace'>&mdash;</span>" +
                "<span class='value hyperspace'>" + reinfPoints + "CP</span>" +
                "<span class='shipstatus'></span></span>"
            );
            fleetlistline.appendTo(fleetlisttable);

            totalBaseValue += reinfPoints;
            totalCurrValue += reinfPoints;
        }

        /* A DELAYED DEPLOYMENT SLOT'S UNITS, SEEN FROM OUTSIDE ITS TEAM (user ruling 2026-12-14): the
           same one-row summary as the hyperspace row above, for the same reason and from the same
           server sweep (TacGamedata::hideHyperspaceReinforcements now also deletes a delayed slot's
           units from an opponent's payload until its Deploys Turn). Delayed slots used to list their
           whole fleet to everybody from turn 1 - they were the old way of doing reinforcements.
           Its own pair of fields rather than reinforcementCount because the two say different
           things: the arrival turn of a delayed slot is public (the header's "Deploys T" chip), a
           reinforcement's is not. Points go into the header total, as above. */
        let delayedCount = parseInt(slot.delayedCount, 10) || 0;
        let delayedPoints = parseInt(slot.delayedPoints, 10) || 0;
        if (delayedCount > 0) {
            fleetlistline = template.clone(true);
            //Not clickable and no `unitrow`, exactly as the hyperspace row: there is no unit behind it.
            //It is off the board, so it carries the .hyperspace cell class the "On map only" filter reads.
            fleetlistline.addClass("reinfrow");
            fleetlistline.attr("data-sort-name", "delayed deployment");
            fleetlistline.attr("data-sort-class", "");
            fleetlistline.attr("data-sort-type", "unknown");
            fleetlistline.attr("data-sort-ini", 9999);
            fleetlistline.attr("data-sort-value", delayedPoints);
            fleetlistline.html(
                "<span>" +
                "<span class='shipname hyperspace' style='cursor:default;' title='Delayed deployment: these units arrive on Turn " + slot.depavailable + "'>Delayed Deployment</span>" +
                "<span class='shipclass hyperspace'>" + delayedCount + (delayedCount === 1 ? " unit" : " units") + "</span>" +
                "<span class='shiptype hyperspace'>Unknown</span>" +
                "<span class='initiative hyperspace'>&mdash;</span>" +
                "<span class='value hyperspace'>" + delayedPoints + "CP</span>" +
                "<span class='shipstatus'></span></span>"
            );
            fleetlistline.appendTo(fleetlisttable);

            totalBaseValue += delayedPoints;
            totalCurrValue += delayedPoints;
        }

        //Chameleon Sensor Suite: a disguised ship is valued off the simulacrum blueprint this viewer
        //was served, so a simulacrum dearer than the real hull inflates the total above what the slot
        //could legally spend — a fleet costing more than its budget is impossible, not just odd, and
        //that is a free reveal. The server hands us the overstatement to take back off the header
        //(TacGamedata::setChameleonFleetValueAdjust); it is 0 on every slot of every ordinary game,
        //and 0 again for this fleet's owner, their allies, and everyone once the deception breaks.
        //
        //Rows are deliberately left showing the simulacrum's own cost — capping the ROW instead would
        //put "Octurion — 750CP" on screen against a catalogue cost every player can look up, which is
        //a plainer contradiction than a header that no longer sums.
        //
        //Current value is scaled rather than adjusted separately: at full health curr == base, so
        //discounting base alone would render 3600/3000. The fleet-wide ratio keeps the pair coherent
        //and needs no second field to stay pinned at 0.
        let fleetValueAdjust = parseFloat(slot.fleetValueAdjust) || 0;
        if (fleetValueAdjust > 0 && totalBaseValue > 0) {
            let valueRatio = totalCurrValue / totalBaseValue;
            totalBaseValue = Math.max(0, totalBaseValue - fleetValueAdjust);
            totalCurrValue = Math.round(totalBaseValue * valueRatio);
        }

        let deploys = "";
        if (slot.depavailable > window.gamedata.turn) {
            deploys = "<span class='fv-tag fv-tag--deploys'>Deploys T" + slot.depavailable + "</span>";
        }

        /* The header is a card head now (plan Stage 3): team label, player name, the CP
           total as a mono readout, and the state as .fv-tag chips rather than three
           different inline colours and a run of &nbsp;. Its 3px rail was set on the
           element itself above and survives this rebuild - only the innerHTML is replaced. */
        fleetlistentry.find(".fleetheader").html(
            "<span class='headername' style='" + headerColorStyle + "'>" + teamName + "</span>" +
            "<span class='playername'>" + slot.playername + "</span>" +
            "<span class='fleetcp'>" + totalCurrValue + " / " + totalBaseValue + " CP</span>" +
            "<span class='turnTaken'>" + window.fleetListManager.turnTakenHtml(slot) + "</span>" +
            deploys
        );

        /* Add ship click handler. `select: true` since 2026-09-17 (user): a row click now
           does what a map click does - it scrolls to the unit AND makes it the selected
           ship. The rule is not applied here: onScrollToShip runs it through canSelectShip,
           which is each phase's own answer to "could the player have selected this by
           clicking it on the board?", so a row can neither declare a fire order nor jump the
           movement sequence. Same flag the confirm-dialog ship links already pass. */
        window.$(".clickable", fleetlistentry).on("click", function (e) {
            window.fleetListManager.doScrollToShip(e, { select: true });
        });
    },

    /* ONE source for the three commit-state chips, shared by the initial build and by
       updateTurnTakenInFleetHeader - they used to be the same switch and the same three
       strings written out twice, which is how the two spellings of the "Orders committed"
       green (`rgb(50, 205, 50);` vs `rgb(50, 205, 50)`) survived side by side. */
    turnTakenHtml: function turnTakenHtml(slot: Slot) {
        let phaseLabel = "Initial"
        switch (window.gamedata.gamephase) {
            case -1:
                phaseLabel = "Pre-Turn";
                break;
            case 2:
                phaseLabel = "Movement";
                break;
            case 5:
                phaseLabel = "Pre-Firing";
                break;
            case 3:
                phaseLabel = "Firing";
                break;
        }

        if (slot.surrendered !== null && slot.surrendered <= window.gamedata.turn) {
            //Surrender is checked first: a surrendered slot's commit state is history.
            return "<span class='fv-tag fv-tag--surrendered'>Surrendered T" + slot.surrendered + "</span>";
        }
        if (slot.waiting) {
            return "<span class='fv-tag fv-tag--committed'>Orders committed</span>";
        }
        return "<span class='fv-tag fv-tag--waiting'>Waiting for " + phaseLabel + " orders</span>";
    },

    updateTurnTakenInFleetHeader: function updateTurnTakenInFleetHeader(slot: Slot) {
        const container = window.$(".slot_" + slot.slot); // Target the correct fleet list block
        const header = container.find(".fleetheader .turnTaken");

        if (!header.length) return; // Just in case something went wrong

        header.html(window.fleetListManager.turnTakenHtml(slot));
    },

    updateFleetReadiness: function updateFleetReadiness(playerId: number) {

        for (const slot of Object.values(window.gamedata.slots || {})) {
            if (slot.playerid === playerId) {
                slot.waiting = true; //Set this manually for front end to know, gamedata will not refect it yet with page refresh
                window.fleetListManager.refreshed = false;
                window.fleetListManager.displayFleetLists();
            }
        }

    },


    //`options.select` additionally makes the ship the selected ship once the camera arrives
    //(see PhaseStrategy.onScrollToShip). Both callers pass it: a fleet list row and a
    //confirm-dialog ship name both mean "take me to this one so I can do something about it".
    //⚠️ In the carrier branch below it selects the CARRIER, which is the unit actually
    //standing on the board - a stowed unit is not there to be selected.
    doScrollToShip: function doScrollToShip(e: JQuery.TriggeredEvent, options?: { select?: boolean }) {
        e.stopPropagation();

        //A long press has already opened the window; swallow the click the gesture leaves
        //behind so the row does not ALSO scroll to the ship (arch_hex_stack_picker).
        if (window.fleetListManager.longPressFired) {
            window.fleetListManager.longPressFired = false;
            return;
        }

        let shipNameEntry = e.currentTarget;

        if (!shipNameEntry.classList.contains("clickable")) {
            return;
        }

        let shipId = shipNameEntry.dataset["shipid"];
        let ship = window.gamedata.getShip(shipId);

        //getShip returns null for an id no longer in gamedata.ships. A fleet list row is
        //rebuilt from gamedata.ships so it can't go stale, but a confirm dialog holds its
        //rendered ship names across polls - so this can be clicked after the fact.
        if (!ship) {
            return;
        }

        /* CLICK BEHAVIOUR FOLLOWS BOARD PRESENCE (plan Stage 3). A unit that is off the
           board has nothing for a scroll to find, so the click opens its window instead:
           a REINFORCEMENT still in hyperspace, which is yours, which you paid for, and which
           the window is the only way to look at before it arrives.
           Ship-window redesign Stage 2d (SHIPWINDOW_REDESIGN_PLAN.md §4.5) routes it through
           the OpenShipWindowFor event PhaseStrategy already handles.

           This sits ABOVE the shouldBeHidden guard, and has to: shouldBeHidden is a
           BOARD-PRESENCE test - it treats every not-yet-deployed unit as hidden - so below
           the guard the branch could never be reached. openShipWindowFor applies the RIGHT
           test for a window, which is whether this viewer is entitled to the ship at all. */
        if (window.fleetListManager.isOffBoardButOurs(ship)) {
            window.fleetListManager.openShipWindowFor(ship);
            return;
        }

        /* ⭐ EVERY STOWED UNIT SCROLLS TO ITS CARRIER, which is where it actually is.
           WALKERS_OF_SIGMA_PLAN.md 3.15 (Stage 17) did this for whole SHIPS - a Scribe in a
           Traveler's Docking Bay, an LCV on a rail - and deliberately left docked FLIGHTS opening
           their window, on the grounds that a flight has no hex of its own. Stage 19 (user
           2026-09-12) withdrew that exception: "left-click is scroll only, right-click is open
           shipWindow on ALL docked units". A flight has no hex, but its CARRIER does, and that is
           the honest answer to "show me where this is" - the same answer a docked hull gets. One
           list, one meaning per gesture; RIGHT-CLICK and the ⓘ affordance are the window, and for
           a docked unit that is still the only route to its repair queue and its power.
           ⚠️ ABOVE the shouldBeHidden guard, and it has to be: that guard reads every removed unit
           as destroyed, so below it this branch could never run. */
        let carrier = window.fleetListManager.carrierHolding(ship);
        if (carrier) {
            if (window.shipManager.shouldBeHidden(carrier)) return;   //carrier gone or not on the board - nothing to scroll to
            window.webglScene.customEvent('ScrollToShip', {
                shipId: carrier.id,
                select: !!(options && options.select)
            });
            return;
        }

        if (window.shipManager.shouldBeHidden(ship)) { //Enemy, stealth equipped and undetected, or not deployed yet.
            return; //Do not scroll to Stealthed ships
        }

        window.webglScene.customEvent('ScrollToShip', {
            shipId: shipId,
            select: !!(options && options.select)
        });
    },

    /* The ship this one is stowed INSIDE, or null. Twin of ajaxInterface.isDepartedWithCarrier's
       walk and of the server's HangarOps::stowedInCarrier, and deliberately the same shape: a
       rail's one LCV lives in `lcvDocked`, a Docking Bay's ships in `shipsDocked`
       (WALKERS_OF_SIGMA_PLAN.md 3.14), and a docked FLIGHT in a hangar's `hangarUsage` under
       `dockedFlightId` - the same link TacGamedata::markJumpedDockedFlights follows.
       ⚠️ THE FLIGHT ARM IS STAGE 19 (user 2026-09-12). Until then this answered null for a flight
       and its fleet row opened a window instead; all three stowed kinds now behave alike.
       ⚠️ Ship ids are STRINGS on anything spawned mid-battle (LAST_INSERT_ID), so compare parsed
       numbers, never raw values.
       Costs nothing until something is actually stowed: the early-out rejects every unit that is
       not `removed`, which in a normal turn is all of them. */
    carrierHolding: function carrierHolding(ship: Ship) {
        return window.shipManager.carrierHolding(ship);
    },

    /* "Off the board, but yours and still coming back" - the two states whose row opens a
       window on EITHER click, because scroll-to-ship has nothing to do for them. NOT the
       same question as shouldBeHidden, which also covers units that are gone for good. */
    isOffBoardButOurs: function isOffBoardButOurs(ship: Ship) {
        /* ⚠️ A DOCKED FLIGHT USED TO BE THE FIRST CLAUSE HERE and is not any more (Stage 19, user
           2026-09-12): it now scrolls to its carrier like every other stowed unit, which means it
           has to fall THROUGH to the carrierHolding branch below. What is left is the one state
           that genuinely has nowhere to scroll to - a reinforcement still in hyperspace, which is
           inside no hull at all. A docked flight whose CARRIER has left through a vortex is caught
           by the carrier branch's own shouldBeHidden guard and simply does nothing, which is the
           right answer for a unit that is no longer in the battle. */
        if (ship.reinforcement && (ship.arrivalTurn === null || ship.arrivalTurn === undefined)
            && window.gamedata.isMyorMyTeamShip(ship)) {
            return true;                                 //still in hyperspace
        }
        return false;
    },

    /* ⭐ THE GUARD IS NOT A BARE shouldBeHidden, AND THAT IS THE WHOLE TRICK.

       shouldBeHidden (ships.js) answers "should this be drawn on the map?", not "may this
       viewer know about it?". It returns TRUE for a unit of your OWN that is merely not
       deployed yet, and (through its destroyed check) for every docked flight - i.e. for
       precisely the two cases a fleet-list row is being asked to open. A window reveals no
       board POSITION, which is the only thing that guard exists to protect.

       isMyorMyTeamShip is the exactly-right bypass rather than a judgement call: it is the
       byte-for-byte client twin of the server's own mask. TacGamedata::
       hideHyperspaceReinforcements keeps the real ship rows for
       `$ship->userid == $this->forPlayer || $ship->team == $playerTeam` and DELETES the
       ships from the payload for everyone else; gamedata.isMyorMyTeamShip tests the same
       two clauses. So if a hyperspace row exists at all, this viewer is already entitled
       to it, and the guard is left covering only the case masking does not - an ENEMY ship
       that is on the board but stealthed and undetected, where the row exists and the
       position must stay secret. That case still returns early, so nothing leaks.

       ⚠️ Slightly over-strict in one corner: in a FINISHED game the server discloses
       everything, so an enemy hyperspace row can exist post-mortem and this will still
       refuse it. Safe direction, and post-mortem disclosure is the server's business. */
    openShipWindowFor: function openShipWindowFor(ship: Ship) {
        if (!ship) return;
        if (!window.gamedata.isMyorMyTeamShip(ship) && window.shipManager.shouldBeHidden(ship)) return;
        /* OpenShipWindowFor rather than onShipRightClicked, still: the window must open for
           units a map right-click could never reach at all - a docked flight, a reinforcement
           in hyperspace - and onShipRightClicked turns every one of those away at its
           shouldBeHidden guard.

           `select: true` since 2026-09-17 (user): on top of the window, a right-click or the
           (i) affordance now selects the unit as a map right-click does. The flag is
           unconditional here and the RULE lives in onOpenShipWindowFor, which holds it to the
           same canSelectShip test as a left-click - so the units named above open their
           window and are simply not selected, because they are not on the board to select. */
        window.webglScene.customEvent('OpenShipWindowFor', { ship: ship, select: true });
    },

    //Hangar Ops: ids of docked flights whose carrier jumped to hyperspace. A
    //jumped carrier stays in gamedata.ships and keeps its hangarUsage (and the
    //dockedFlightId links) intact, so we map each jumped carrier's stored craft
    //back to the flight rows the fleet list renders. updateFleetList uses this
    //to show those flights as "Jumped" (orange) rather than "Docked" (blue) —
    //a docked flight has no jump engine of its own, so hasJumpedNotDestroyed
    //can't detect this on the flight directly.
    //
    //OWN TEAM ONLY, unavoidably: bay contents are masked out of an opponent's
    //payload (Hangar::stripForJson), so their hangarUsage arrives as an empty list
    //and this walk finds nothing. The server answers it for them instead, with the
    //flight's own jumpedWithCarrier flag (TacGamedata::markJumpedDockedFlights),
    //which updateFleetList ORs in below. Both are kept: the flag needs a round trip,
    //while this walk flips the owner's own rows the instant they commit the jump.
    getJumpedDockedFlightIds: function getJumpedDockedFlightIds() {
        let ids: Record<string, boolean> = {};
        for (const carrier of Object.values(window.gamedata.ships || [])) {
            if (window.shipManager.isDestroyed(carrier)) {
                //OUT OF PLAY: the damage entries are the record and the pending order is history.
                //hasJumpedNotDestroyed only distinguishes "jumped" from "damage-killed" among ships
                //already out of play — on a healthy, in-play carrier it returns true purely because
                //it has a jump engine and little non-jump damage — which is why it is gated on
                //isDestroyed, the same pairing updateFleetList uses for a ship's own row.
                //⚠️ ASKED BEFORE THE ORDER, not after (Vortex Disruptor, 2026-08-29): a carrier
                //killed by a collapsing jump point still carries the jumpout order it flew in on,
                //so taking the order as proof first painted a wreck's flights Jumped for good. The
                //server twin of this ordering is TacGamedata::hasLeftThroughVortex.
                if (!window.shipManager.hasJumpedNotDestroyed(carrier)) continue;
            } else {
                /* STILL IN PLAY: a carrier that has COMMITTED a jump-out is on its way out but the
                   server has not removed it yet (that happens at the end of the Movement phase).
                   Take the order as proof on its own, so the flights flip to "Jumped" at the same
                   instant as the carrier's own row and its map sprite. */
                if (!window.shipManager.movement.hasCommittedJumpOut(carrier)) continue;
            }
            if (!Array.isArray(carrier.systems)) continue;
            for (let s = 0; s < carrier.systems.length; s++) {
                let sys = carrier.systems[s];
                if (!sys || !Array.isArray(sys.hangarUsage)) continue;
                for (let u = 0; u < sys.hangarUsage.length; u++) {
                    let entry = sys.hangarUsage[u];
                    if (entry && entry.dockedFlightId) ids[entry.dockedFlightId] = true;
                }
            }
        }
        return ids;
    },

    /* THE fleet list's row for a ship - never $("#" + ship.id) on its own.

       gamedata.drawIniGUI gives every Order of Battle <tr> the ship's RAW id too, and #iniGui is
       written before #gameinfo in game.php - so getElementById (which is what jQuery's #id fast
       path uses) hands back the Order of Battle row for any unit still listed there, and the paint
       silently lands on the wrong element: addClass colours an OoB row nobody styles, and the
       .initiative lookup inside it matches nothing at all, because an OoB row holds .iniOrder and
       .iniInfo instead.

       It only bites a unit that is still IN the Order of Battle when its row changes state, which
       is why it went unnoticed: drawIniGUI filters out anything isDestroyed, so docked flights and
       destroyed hulls - the only two states this ever painted before - had already dropped out and
       their ids really were unique. A jumped-out ship has NOT: the server does not remove it until
       the end of the Movement phase, so for that whole phase its own row was the one row that could
       not be painted, while its docked flights' rows changed correctly around it.

       Scoped to the fleet list container rather than renaming the ids: the OoB's own click handler
       reads this.id, and an attribute selector sidesteps the "#123" invalid-CSS-identifier
       question entirely. */
    fleetRow: function fleetRow(ship: Ship) {
        return window.$("#gameinfo").find("[id='" + ship.id + "']");
    },

    /* Paint one row's out-of-play state. The four states are MUTUALLY EXCLUSIVE and the rows are
       only rebuilt at the start of a turn (displayFleetLists rebuilds when fleetListManager.reset()
       has cleared `initialized`, which only initPhase does, in phase 1) - so a row that changes
       state mid-turn keeps whatever class it was given earlier unless the others are taken off it.
       They are the same specificity, so the CASCADE decided which colour won, and .docked is
       written after .jumped in tactical.css: a docked flight whose carrier jumped read "Jumped"
       in blue and only turned orange at the next turn's rebuild. Set the class, clear the
       others. */
    setRowState: function setRowState(ship: Ship, state: string, label: string) {
        let STATES = ["jumped", "docked", "destroyed", "hyperspace"];
        let row = window.fleetListManager.fleetRow(ship);
        for (let s = 0; s < STATES.length; s++) {
            if (STATES[s] !== state) row.removeClass(STATES[s]);
        }
        row.addClass(state);
        row.find(".initiative").html(label);

        /* ⭐ THE SORT KEY FOLLOWS THE LABEL (user report, 2026-09-17). data-sort-ini was
           stamped once at build time with the unit's NUMERIC initiative and never touched
           again, so once this method replaced the number in the Ini column with "Docked" or
           "Hyperspace" the column sorted on a number that was no longer written anywhere in
           it - the worded rows scattered through the numeric ones at whatever initiative they
           happened to have had. Write what is DISPLAYED; applySort reads it and puts the
           worded states after the numbers. */
        row.closest(".fleetlistline").attr("data-sort-ini", label);

        /* ⭐ `unitrow` is taken away for DESTROYED and JUMPED only (user, 2026-08-31).
           The line is not on-the-board vs off it - it is GONE FROM THE BATTLE vs YOURS AND
           STILL COMING BACK:
             destroyed / jumped  -> inert. No highlight, no window; there is nothing to
                                    inspect in a wreck and nothing to plan around a unit
                                    that has left.
             docked              -> keeps it. Hangar Ops Stage 9.1 - the ship window is the
                                    ONLY route to a bay's contents.
             hyperspace          -> keeps it, for the owner and their team, who are the only
                                    viewers the server gives real rows to.
           This is the right home for it: setRowState already runs for exactly these four
           states and already strips the sibling state classes. It replaces the two
           scattered removeClass("clickable") calls that used to sit in updateFleetList. */
        let line = row.closest(".fleetlistline");
        if (state === "destroyed" || state === "jumped") {
            line.removeClass("unitrow");
            row.find(".shipname").removeClass("clickable");
        }
    },

    updateFleetList: function updateFleetList() {
        //Hangar Ops: collect the docked flights whose carrier jumped to
        //hyperspace once, before the row loop, so we can flag them below.
        let jumpedDockedFlightIds = window.fleetListManager.getJumpedDockedFlightIds();

        for (const ship of Object.values(window.gamedata.ships || [])) {
            let name = ship.name;
            /* A COMMITTED jump-out is a departure the server has not resolved yet - it removes the
               unit at the end of the Movement phase - but the order is on the board and the map
               already shows the hex empty. Read it as Jumped from that moment, so the ship, its
               docked flights and its sprite all change together instead of the list lagging
               behind the rest of the turn (JUMP_POINTS_PLAN.md Stage 4). */
            let jumpingOut = window.shipManager.movement.hasCommittedJumpOut(ship);
            if (window.shipManager.isDestroyed(ship) || jumpingOut) {
                if (ship.removed) {
                    //Docked flight: same isDestroyed=true filtering, but not
                    //actually destroyed. Keep .clickable so the row still responds:
                    //since Stage 19 left-click scrolls to the CARRIER holding it
                    //(doScrollToShip -> carrierHolding), and right-click / the (i)
                    //affordance open its window, exactly as for a docked hull.
                    //Two sources by design - see getJumpedDockedFlightIds: the local walk
                    //covers this flight's owner immediately, the server's jumpedWithCarrier
                    //covers every OTHER viewer, whose copy of the bay is masked empty.
                    if (jumpedDockedFlightIds[ship.id] || ship.jumpedWithCarrier) {
                        //Carrier jumped to hyperspace and took the flight with
                        //it: it kept its combat value but is no longer in play,
                        //so render it like a jumped ship (orange) not docked.
                        window.fleetListManager.setRowState(ship, "jumped", "Jumped");
                    } else {
                        window.fleetListManager.setRowState(ship, "docked", "Docked");
                    }
                    continue;
                }
                /* The removeClass("clickable") that used to sit here has moved into
                   setRowState, which is where the four out-of-play states are decided and
                   which now also strips `unitrow`. */
                /* ⚠️ ONCE THE UNIT IS OUT OF PLAY, THE DAMAGE DECIDES — NOT THE PENDING ORDER
                   (Vortex Disruptor, 2026-08-29). A ship killed by a collapsing jump point is
                   destroyed AND still carries the jumpout order it flew in on, so ORing the two
                   the way this used to would have labelled the wreck Jumped and, worse, kept its
                   combat value out of the enemy's score (fleetListManager's value walk at the top
                   of this file uses the same pairing). Before the removal resolves there is no
                   damage to read yet, so the committed order is the only signal and stands.
                   Same shape, same reason, as getJumpedDockedFlightIds above. */
                let jumpedOut = window.shipManager.isDestroyed(ship)
                    ? window.shipManager.hasJumpedNotDestroyed(ship)
                    : jumpingOut;
                if (jumpedOut) {
                    window.fleetListManager.setRowState(ship, "jumped", "Jumped");
                } else {
                    window.fleetListManager.setRowState(ship, "destroyed", "Destroyed");
                }
            } else if (ship.reinforcement && (ship.arrivalTurn === null || ship.arrivalTurn === undefined)) {
                /* REINFORCEMENTS_PLAN.md - a reinforcement still WAITING IN HYPERSPACE. Every other
                   list in the game drops it for free off getTurnDeployed's 999, but the fleet list
                   is deliberately the one that shows a fleet in FULL - that is how a late slot's
                   ships appear under a "Deploys T N" header from turn 1 (to their own team; since
                   2026-12-14 everybody else gets a summary row) - so it needs telling explicitly.
                   The row STAYS: this is the owner's own list, they paid for these units and need
                   to see what is still waiting (and its points are already in the fleet totals
                   above). It is an ENEMY's copy that must not show them at all, and that is done
                   a whole layer down by dropping the ship from the payload - so by the time a row
                   could be built there is nothing to build it from.

                   ⭐ IT KEEPS ITS CLICK, as of 2026-08-31 (user decision). The old
                   removeClass("clickable") here was argued from shouldBeHidden refusing to
                   SCROLL to a unit that is not on the board - true, but the row does not
                   have to scroll. These are units this player bought and is waiting on, and
                   the ship window is the only way to look at them before they arrive, so
                   doScrollToShip opens the window for them instead (isOffBoardButOurs). */
                window.fleetListManager.setRowState(ship, "hyperspace", "Hyperspace");
            }
        }

        //The state classes this loop paints are exactly what the "On map only" filter
        //reads, so the two can never disagree about what is on the board.
        window.fleetListManager.applyView();
    },

    /* ── VIEW: filters, sort and the head-bar readout (plan Stage 3) ──────────────
       Runs at the END of updateFleetList, which is the only place the four out-of-play
       state classes are painted - so the filter READS that state rather than re-deriving
       it, and the two cannot drift apart. */
    applyView: function applyView() {
        let body = window.$("#fleetListBody");
        if (!body.length) return;

        let team = window.fleetListManager.teamFilter;
        let onMap = window.fleetListManager.onMapOnly;
        let visibleUnits = 0;
        let visibleFleets = 0;

        body.children(".fleetlistentry").each(function () {
            let block = window.$(this);
            let blockTeam = parseInt(block.attr("data-team"), 10) || 0;

            if (team && blockTeam !== team) {
                block.hide();
                return;
            }

            let shown = 0;
            block.find(".fleetlistline").not(".fleetlisthead").each(function () {
                let line = window.$(this);
                let hide = false;
                if (onMap) {
                    /* OFF the board: destroyed, jumped, docked, and a reinforcement still
                       in hyperspace - whether it is a real row (the .hyperspace class) or
                       the enemy's aggregate summary row (.reinfrow).
                       ⚠️ MINES ARE ON THE MAP. The bulk mine row stays. */
                    let cells = line.children("span").first();
                    hide = line.hasClass("reinfrow")
                        || cells.hasClass("destroyed") || cells.hasClass("jumped")
                        || cells.hasClass("docked") || cells.hasClass("hyperspace");
                }
                line.toggle(!hide);
                if (!hide) shown++;
            });

            /* ⭐ THE FLEET BLOCK GOES TOO, not just its rows. A slot whose whole fleet is
               still in hyperspace would otherwise leave a header and a column head with
               nothing underneath them. */
            if (shown === 0 && onMap) {
                block.hide();
            } else {
                block.show();
                visibleFleets++;
                visibleUnits += shown;
            }
        });

        window.fleetListManager.applySort();

        /* An empty list is never left to explain itself. Two ways to get here: a filter
           that hid everything, or a payload with no ships at all - which is the ordinary
           state for a WAITING player, who is served no ship data at all
           (arch_gamedata_polling_cache). They read differently, so they say so. */
        let empty = body.find(".fleetListEmpty");
        if (visibleFleets === 0) {
            if (!empty.length) {
                empty = window.$("<div class='fleetListEmpty'></div>").appendTo(body);
            }
            empty.text(body.children(".fleetlistentry").length === 0
                ? "No fleet data yet."
                : (onMap || team)
                    ? "Nothing on the map matches the current filters."
                    : "No units in this game.").show();
        } else if (empty.length) {
            empty.hide();
        }

        //The readout recounts against the filter, so it always describes what is actually
        //on screen rather than what the payload happens to hold.
        if (window.botPanel && window.botPanel.setMeta) {
            window.botPanel.setMeta('info',
                visibleFleets + (visibleFleets === 1 ? ' FLEET' : ' FLEETS')
                + ' · ' + visibleUnits + (visibleUnits === 1 ? ' UNIT' : ' UNITS'));
        }
    },

    /* Column-head sorting. Reorders the existing rows rather than rebuilding them, so a
       row keeps its state classes, its handlers and its selection highlight. data-ord is
       stamped on first use and is what "no sort" restores - the build order, which is the
       slot's own initiative order. */
    applySort: function applySort() {
        let key = window.fleetListManager.sortKey;
        let dir = window.fleetListManager.sortDir;

        window.$("#fleetListBody .fleetlist").each(function () {
            let list = window.$(this);
            let rows = list.children(".fleetlistline").not(".fleetlisthead");
            if (rows.length < 2) return;

            let arr = rows.get();
            for (const [i, row] of arr.entries()) { //was a counted loop; String(i) is what setAttribute made of the number
                if (row.getAttribute("data-ord") === null) row.setAttribute("data-ord", String(i));
            }

            let ord = function (el: HTMLElement) { return parseInt(el.getAttribute("data-ord"), 10) || 0; };

            arr.sort(function (a, b) {
                if (!key) return ord(a) - ord(b);
                let r;
                if (key === "ini") {
                    /* MIXED COLUMN: most rows hold a movement-group NUMBER, but an out-of-play
                       one holds a WORD instead ("Docked", "Jumped", "Hyperspace", "Destroyed" -
                       setRowState writes whichever it painted). parseFloat answers NaN for those,
                       and the old "|| 0" turned every one of them into initiative ZERO, which is
                       why they would not sort. Numbers sort against each other, words sort against
                       each other, and the numbers come first: a unit that still has an initiative
                       is still in the battle. */
                    let an = parseFloat(a.getAttribute("data-sort-ini"));
                    let bn = parseFloat(b.getAttribute("data-sort-ini"));
                    let aIsNum = !isNaN(an);
                    let bIsNum = !isNaN(bn);

                    if (aIsNum && bIsNum) {
                        r = an - bn;
                    } else if (aIsNum !== bIsNum) {
                        r = aIsNum ? -1 : 1;
                    } else {
                        let aw = String(a.getAttribute("data-sort-ini") || "").toLowerCase();
                        let bw = String(b.getAttribute("data-sort-ini") || "").toLowerCase();
                        r = aw < bw ? -1 : (aw > bw ? 1 : 0);
                    }
                } else if (key === "value") {
                    r = (parseFloat(a.getAttribute("data-sort-value")) || 0)
                        - (parseFloat(b.getAttribute("data-sort-value")) || 0);
                } else {
                    let av = a.getAttribute("data-sort-" + key) || "";
                    let bv = b.getAttribute("data-sort-" + key) || "";
                    r = av < bv ? -1 : (av > bv ? 1 : 0);
                }
                if (r === 0) return ord(a) - ord(b);   //stable within equal keys
                return r * dir;
            });

            list.append(arr);
        });

        window.$("#fleetListBody .fleetlisthead .header").removeClass("sorted-asc sorted-desc");
        if (key) {
            window.$("#fleetListBody .fleetlisthead .header[data-sort='" + key + "']")
                .addClass(dir > 0 ? "sorted-asc" : "sorted-desc");
        }
    },

    /* Open the ship window for a row. The row carries the id; the entitlement question is
       openShipWindowFor's, not this one's. */
    openRowShipWindow: function openRowShipWindow(rowElement?: Element | null) {
        if (!rowElement) return;
        let id = rowElement.getAttribute("data-shipid");
        if (!id) return;
        window.fleetListManager.openShipWindowFor(window.gamedata.getShip(id));
    },

    /* Set by the long-press path so the click that follows it does not ALSO scroll to the
       ship. Cleared by whichever comes first - the click it suppresses, or the timeout,
       because Android fires contextmenu on its own and does not always follow with one. */
    longPressFired: false,

    markLongPressFired: function markLongPressFired() {
        window.fleetListManager.longPressFired = true;
        setTimeout(function () { window.fleetListManager.longPressFired = false; }, 700);
    },

    /* Right-click / long-press -> ship window, and the hover info affordance that makes the
       gesture discoverable (and gives touch an explicit tap target for it - the same
       reasoning as the hex picker's details button).

       ⚠️ TOUCH: an Android long press fires `contextmenu` BY ITSELF, so that path needs no
       timer - but iOS Safari does not, hence the pointerdown timer as a fallback, with
       longPressFired stopping the two routes from both firing (arch_hex_stack_picker). */
    initRowInteractions: function initRowInteractions() {
        let body = document.getElementById("fleetListBody");
        if (!body || body.getAttribute("data-fv-bound")) return;
        body.setAttribute("data-fv-bound", "1");

        let $body = window.$(body);

        $body.on("contextmenu", ".unitrow", function (this: HTMLElement, e) {
            e.preventDefault();
            window.fleetListManager.markLongPressFired();
            window.fleetListManager.openRowShipWindow(this);
        });

        $body.on("click", ".rowinfo", function (this: HTMLElement, e) {
            e.preventDefault();
            e.stopPropagation();
            window.fleetListManager.openRowShipWindow(window.$(this).closest(".unitrow").get(0));
        });

        let timer: ReturnType<typeof setTimeout> | null = null;
        let startX = 0;
        let startY = 0;

        let cancel = function () {
            if (timer) { clearTimeout(timer); timer = null; }
        };

        $body.on("pointerdown", ".unitrow", function (this: HTMLElement, e: JQuery.TriggeredEvent) {
            if (e.pointerType !== "touch") return;   //mouse has contextmenu
            let row = this;
            startX = e.clientX as number; // a pointer event carries it
            startY = e.clientY as number; // a pointer event carries it
            cancel();
            timer = setTimeout(function () {
                timer = null;
                window.fleetListManager.markLongPressFired();
                if (navigator.vibrate) { try { navigator.vibrate(30); } catch (ex) { } }
                window.fleetListManager.openRowShipWindow(row);
            }, 450);
        });

        $body.on("pointermove", ".unitrow", function (e: JQuery.TriggeredEvent) {
            if (!timer) return;
            if (Math.abs((e.clientX as number) - startX) > 8 || Math.abs((e.clientY as number) - startY) > 8) cancel(); // a pointer event carries them
        });

        $body.on("pointerup pointercancel pointerleave", ".unitrow", cancel);

        //Collapsible fleets. The header is the whole affordance - there is no separate
        //twisty to hit on a phone.
        $body.on("click", ".fleetheader", function (this: HTMLElement) {
            window.$(this).closest(".fleetlistentry").toggleClass("collapsed");
        });

        //Sortable column heads: same column again reverses, a different column starts
        //ascending, and a third click on the same column drops back to build order.
        $body.on("click", ".fleetlisthead .header[data-sort]", function (this: HTMLElement) {
            let key = String(window.$(this).data("sort"));
            if (window.fleetListManager.sortKey !== key) {
                window.fleetListManager.sortKey = key;
                window.fleetListManager.sortDir = 1;
            } else if (window.fleetListManager.sortDir === 1) {
                window.fleetListManager.sortDir = -1;
            } else {
                window.fleetListManager.sortKey = null;
                window.fleetListManager.sortDir = 1;
            }
            window.fleetListManager.savePrefs();
            window.fleetListManager.applySort();
        });
    },

    /* Called by PhaseStrategy.setSelectedShip. Marks the selected unit's row, flashes it
       once, and brings it into view - but only while the INFO tab is actually on screen,
       so selecting a ship on the map cannot scroll a panel nobody is looking at. */
    revealShipRow: function revealShipRow(ship: Ship) {
        if (!ship) return;
        let body = window.$("#fleetListBody");
        if (!body.length) return;

        body.find(".fleetlistline.is-selected").removeClass("is-selected");

        /* ⚠️ THE FLASH CLASS HAS TO COME OFF AGAIN (user report, 2026-09-17: the whole list
           flashed on every visit to the INFO tab, most visibly in the Firing phase). .rowflash
           used to be left on every row that had been selected since the turn's rebuild, and a
           CSS animation RESTARTS whenever its element goes from display:none back to rendered -
           which is exactly what botPanel does to #gameinfo when the tab is opened. So all of
           those rows fired their flash again, together, and the further into the turn the more
           of them there were.

           Both arms are needed. The sweep catches rows whose animation never ended (reduced
           motion sets animation:none, so animationend never fires for them); the one-shot below
           retires the class on the row being flashed now. */
        body.find(".fleetlistline.rowflash").removeClass("rowflash");

        let line = window.fleetListManager.fleetRow(ship).closest(".fleetlistline");
        if (!line.length) return;
        line.addClass("is-selected");

        //Reflow between the sweep above and the class below, so re-selecting a row that is
        //still mid-flash restarts the animation instead of doing nothing.
        void firstElement(line).offsetWidth;
        line.one("animationend", function () { line.removeClass("rowflash"); });
        line.addClass("rowflash");

        if (window.$("#gameinfo").is(":visible") && firstElement(line).scrollIntoView) {
            //"nearest" so an already-visible row does not jump, and so the scroll stays
            //inside #fleetListBody rather than moving the page.
            firstElement(line).scrollIntoView({ block: "nearest" });
        }
    },

    loadPrefs: function loadPrefs() {
        try {
            let raw = window.localStorage.getItem(window.fleetListManager.PREF_KEY);
            if (!raw) return;
            let p = JSON.parse(raw);
            window.fleetListManager.teamFilter = parseInt(p.teamFilter, 10) || 0;
            window.fleetListManager.onMapOnly = !!p.onMapOnly;
            window.fleetListManager.sortKey = p.sortKey || null;
            window.fleetListManager.sortDir = p.sortDir === -1 ? -1 : 1;
        } catch (e) { /* defaults stand */ }
    },

    savePrefs: function savePrefs() {
        try {
            window.localStorage.setItem(window.fleetListManager.PREF_KEY, JSON.stringify({
                teamFilter: window.fleetListManager.teamFilter,
                onMapOnly: window.fleetListManager.onMapOnly,
                sortKey: window.fleetListManager.sortKey,
                sortDir: window.fleetListManager.sortDir
            }));
        } catch (e) { /* the choice still applies for this session */ }
    },

    reset: function reset() {
        window.fleetListManager.initialized = false;
    },

};
}

/* What fleetList.js did around the literal while loading: an empty ready handler first, then the two below. */
export function registerFleetListBootstrap() {
window.jQuery(function () { });

/* The INFO tab's control bar (plan Stage 3). Bound once; the rows themselves are
   delegated off #fleetListBody so a rebuild never has to re-bind anything. */
window.$(function () {
    window.fleetListManager.loadPrefs();
    window.fleetListManager.initRowInteractions();

    window.$("#fleetOnMapOnly").attr("aria-pressed", window.fleetListManager.onMapOnly ? "true" : "false")
        .on("click", function () {
            window.fleetListManager.onMapOnly = !window.fleetListManager.onMapOnly;
            window.$(this).attr("aria-pressed", window.fleetListManager.onMapOnly ? "true" : "false");
            window.fleetListManager.savePrefs();
            window.fleetListManager.applyView();
        });

    window.$("#fleetTeamFilter").on("change", function (this: HTMLSelectElement) {
        window.fleetListManager.teamFilter = parseInt(this.value, 10) || 0;
        window.fleetListManager.savePrefs();
        window.fleetListManager.applyView();
    });

    //Recount when the tab is opened: updateFleetList may have run while it was hidden.
    window.$("#gameinfo").on("onshow", function () { window.fleetListManager.applyView(); });
});

//Clickable ship names inside confirm/error dialogs (gamedata.onCommitClicked and
//gamedata.doCommit list ships by name; gamedata.shipNameSpan marks each one with
//.clickable + data-shipid, exactly like a fleet list row).
//
//Delegated from `document` rather than bound per dialog: confirm.js builds a fresh
//<div class="confirm"> for every prompt and wipes it with $(".confirm").remove(), so a
//direct binding would have to be re-applied on each dialog and in each of the ~40 places
//that build one. One delegated handler covers every dialog, present and future, and costs
//nothing when no dialog is open. doScrollToShip is reused unmodified - it reads only
//e.currentTarget's .clickable class and data-shipid (jQuery points currentTarget at the
//delegated match), so the confirm dialogs inherit its shouldBeHidden guard and its
//docked-flight branch for free.
window.$(document).on("click", ".confirm .ship-name.clickable", function (e) {
    let dialog = window.$(e.currentTarget).closest(".confirm");

    //Close the dialog BEFORE scrolling, not after: PhaseStrategy.setSelectedShip bails out
    //while $(".confirm") is on screen (it stops map clicks leaking through a modal), so the
    //select half of the jump would silently do nothing in the other order. Closing first
    //satisfies that guard rather than working around it.
    //
    //moveCameraTo centres the ship in the viewport, which is exactly where the dialog sits
    //(position:fixed, left/top 50%), so it had to go anyway.
    //
    //Dismiss through the dialog's OWN cancel control rather than removing the node: the
    //movement and firing commit prompts pass a cancelCallback that re-shows the pivot UI
    //(UI.shipMovement.show()), and a bare .remove() would strand that UI hidden.
    //Order matters here too - .confirmok on a commit prompt IS the commit.
    let closer = dialog.find(".confirmcancel, .confirmcanceloption").first();
    if (!closer.length) {
        //error/warning dialogs are acknowledge-only: they carry no cancel, and their ok
        //button is the dismiss (every commit-error callback in gamedata.js is a no-op).
        closer = dialog.find(".confirmok, .confirmokoption").first();
    }

    if (closer.length) {
        closer.trigger("click");
    } else {
        dialog.remove();
    }

    //Safe to read e.currentTarget after the dialog is gone - the span is detached, but its
    //dataset and classList are what doScrollToShip reads, and those survive detachment.
    window.fleetListManager.doScrollToShip(e, { select: true });
});
}
