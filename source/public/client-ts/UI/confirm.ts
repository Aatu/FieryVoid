// Port of client/UI/(window.confirm as unknown as ConfirmSelf).js (published as window.confirm on game.php and gamelobby.php).
//
// One object literal, as in the legacy file, same keys and order; createConfirm() builds a fresh one per load.
// It REPLACES the browser's window.confirm on both pages (legacy did the same). TypeScript's DOM types keep
// window.confirm as the browser function, so the self-references read it through `(window.confirm as unknown as ConfirmSelf)` and
// the loader assigns it through a cast; type-only. Collaborators are read from window at call time.


import { legacyBareGlobal } from '../legacyCompat';
import type { Ship, ShipBlueprint } from '../model/ship';
import type { Fighter, ShipSystem, Weapon } from '../model/shipSystem';
import { firstElement, firstOf, getFighters, getSystemArray, itemAt, valuesOf } from '../model/accessors';
import type { ShipLevelRow } from '../types/officers';
import type { EnhancementOption } from '../types/enhancements';
import type { LoadFleetOptions } from '../ajaxInterface';
import type { DockedShipRecord, HangarLaunchOrder, HangarUsageEntry } from '../types/system';
import type { HangarCapacity } from './shipTooltipFireMenu';
import type { HBlasterLockInfo, HBlasterPreselect, HBlasterTransferHop, HBlasterTransferResult } from '../model/weapon/gravitic';
import { blueprintKey } from '../model/shipVariants';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
/* A server reply refusing a player's orders (OrderGuard and EW.php: "Orders refused: <unit> - <reason>.", BuyingGamePhase:
   "Fleet refused: ...", DeploymentGamePhase: "Deployment validation failed: ...", InitialOrdersGamePhase: "Failed to validate
   ..."), as the text to show under its own heading; null for any other error. The refusal prefixes are dropped, the heading
   says it; "Failed to validate ..." has nothing else to say, so it stays whole. */
export function orderRefusal(error: unknown): string | null {
    if (typeof error !== 'string') return null;
    const m = /^(?:Orders refused|Fleet refused|Deployment validation failed):\s*(.*)$/s.exec(error);
    if (m) return m[1]!;
    return /^Failed to validate\b/.test(error) ? error : null;
}

// The dialog object itself, for its self-references through window.confirm (createConfirm() is what publish.ts assigns there).
type ConfirmSelf = ReturnType<typeof createConfirm>;
/** A dialog button's click handler (bound with jQuery .on("click")). */
type ClickHandler = (this: HTMLElement, e: JQuery.TriggeredEvent) => void;
/** One link of the Hypergraviton Blaster transfer chain (hBlasterTransferList): the pinned initial target, then each locked-in hop. */
interface HBlasterChainRow { ship: Ship; isInitial?: boolean; transferOnStructure: boolean }
/** One intercept-shot row of the hyperplasma intercept dialog (hyperplasmaIntercept). */
type HpcShotRow = Record<'row' | 'input' | 'label' | 'pct' | 'remove', JQuery<HTMLElement>>;
/** One ship row of a Docking Bay launch / recover section (bayShipBayProblem's `checks`): recover rows add `ship`, launch rows `shipId`. */
interface BayShipCheck {
    bay: ShipSystem;
    boxes: number;
    cls: string;
    $chk: JQuery<HTMLElement>;
    $row: JQuery<HTMLElement>;
    $why: JQuery<HTMLElement>;
}
/** A bay-ship section's room and rate already spent on a bay (baseFor), and the class the other queue claimed it for (otherClass). */
type BayBaseFor = (bay: ShipSystem) => { free: number; used: number };
type BayOtherClass = (bay: ShipSystem) => string | null;
// One bay's share of a flight-docking row's plan (hangarRecover / hangarDeployDock: planForRow, distributeFlightAcrossBays).
type DockSlot = { hangar: ShipSystem; count: number };
/** What the LCV sections and appendBayShipDeployDockSection return: rows added (0 and a no-op commit when none), the deferred commit, and (LCV recover only) whether more LCVs are ticked than rails are free. */
interface DialogSection {
    count: number;
    commit: () => void;
    hasOverflow?: () => boolean;
}
/** What appendBayShipRecoverSection / appendBayShipLaunchSection return: also the first room / rate problem as a message, the bays a ticked ship holds, and a re-grey of the rows. */
interface BayShipSection {
    count: number;
    commit: () => void;
    hasOverflow: () => string | null;
    selectedBayIds: () => Record<number, boolean>;
    refit: () => void;
}
/** A host dialog's hooks into a bay-ship section: whether fighters use a bay (greys its ship rows), and a call after a row is ticked or unticked. */
/** One launch row of hangarLaunchNoSplit (`rd`): a docked flight (dockedFlightId > 0, occBays), an anonymous stash class (isAnon, optional Split sub-inputs) or a catapult (isCat). */
interface HangarLaunchRow {
    $input: JQuery<HTMLElement>;
    dockedFlightId: number;
    phpclass: string;
    entryHangar: ShipSystem;
    max: number;
    occBays?: HangarLaunchOccBay[]; // docked-flight rows: the bays it occupies, smallest first
    isAnon?: boolean;
    isCat?: boolean;
    splitActive?: boolean; // anonymous rows
    splitInputs?: JQuery<HTMLElement>[] | null; // the Split sub-inputs while Split is ticked
    $splitChk?: JQuery<HTMLElement> | null; // anonymous rows that may split
    lastVal?: number; // last value the budget accepted (updateBudgets)
    $why?: JQuery<HTMLElement>; // bay-conflict note, added by refitBayConflicts
}
/** One free LCV rail the LCV dock dialogs offer (lcvDock, lcvDeployDockCarrierPicker). */
interface LcvRailChoice {
    carrier: Ship;
    rail: ShipSystem;
}
/** hangarLaunchNoSplit's anonymous-stash rows before they are built: one per phpclass in a bay. */
interface HangarAnonStash {
    name: string;
    count: number;
    isDefaultShuttle: boolean;
}
/** A docked flight's share of one bay: craft it can launch from there. */
interface HangarLaunchOccBay {
    hangarId: number;
    craft: number;
}
interface BayShipSectionOptions {
    fighterClaim?: (bay: ShipSystem) => boolean;
    onChange?: () => void;
}

export function createConfirm() {
return {

    whtml: '<div class="confirm"><div class="ui"><div class="confirmok"></div><div class="confirmcancel"></div></div></div>',

    showConfirmOkCancel: function showConfirmOkCancel(message: unknown, okcb: unknown, cancelcb: unknown) { }, // an empty stub nothing calls

    getMissileOptions: function getMissileOptions(ship: ShipBlueprint) {
        let returnArray = new Array();
        let numberOfLaunchers = 1;

        if (!ship.flight) {
            // it's a normal ship
            // Yeah, we have a bombrack with missiles, but that comes fully
            // stocked. So don't pay attention to it atm.
        } else {
            // it's a fighter flight
            // all the systems are fighters of the same type.
            // also, if you buy missiles for one of them,
            // you buy the same amount for all of them.

            for (const fighter of valuesOf(ship.systems)) {

                for (const weapon of valuesOf(fighter.systems)) {

                    if (weapon.missileArray != null) {
                        for (let k in weapon.firingModes) {
                            for (let l in weapon.missileArray) {
                                let missile = weapon.missileArray[l];

                                if (returnArray[weapon.firingModes[k]]) {
                                    let maxAmount = returnArray[weapon.firingModes[k]][1];
                                    returnArray[weapon.firingModes[k]] = ['Type ' + missile.missileClass + ' - ' + missile.displayName, maxAmount + weapon.maxAmount, missile.cost, numberOfLaunchers, missile.amount];
                                    numberOfLaunchers++;
                                } else {
                                    returnArray[weapon.firingModes[k]] = ['Type ' + missile.missileClass + ' - ' + missile.displayName, weapon.maxAmount, missile.cost, numberOfLaunchers, missile.amount];
                                    numberOfLaunchers++;
                                }
                            }
                        }
                    }
                }
            }
        }
        return returnArray;
    },

    getLaunchersPerFighter: function getLaunchersPerFighter(ship: ShipBlueprint) {
        let launchers = 0;
        for (const fighter of valuesOf(ship.systems)) {

            for (const weapon of valuesOf(fighter.systems)) {
                if (weapon.missileArray != null) {
                    launchers++;
                }
            }

            return launchers;
        }
    },

    getMaxAmmoFit: function (ship: Ship, currentID: string) {
        let baseShip = window.gamedata.getShipByType(window.$(".confirmok").data("shipclass") || blueprintKey(ship));
        if (!baseShip) baseShip = ship;

        let ammoMag: Any = null; // an ammo magazine: capacity arithmetic on a provisional field
        if (baseShip && baseShip.flight) {
            let firstFighterKey = Object.keys(baseShip.systems)[0];
            if (firstFighterKey && baseShip.systems[firstFighterKey].systems) {
                for (let i in baseShip.systems[firstFighterKey].systems) {
                    if (baseShip.systems[firstFighterKey].systems[i].name == "ammoMagazine") { ammoMag = baseShip.systems[firstFighterKey].systems[i]; break; }
                }
            }
        } else if (baseShip) {
            for (const system of valuesOf(baseShip.systems)) {
                if (system.name == "ammoMagazine") { ammoMag = system; break; }
            }
        }

        if (!ammoMag || typeof ammoMag.capacity === 'undefined') return 9999;

        let capacity = ammoMag.capacity;

        let totalExtraRequested = 0;

        // Sum up other enhancements
        let _enhNo = 0;
        let _target = window.$(".selectAmount.shpenh" + _enhNo);
        while (typeof _target.data("enhPrice") != 'undefined') {
            let _noTaken = _target.data("count");
            let _enhID = _target.data("enhID");

            //OFFICERS_PLAN.md Stage 29: an Expert Ballistic Officer bought in this dialog - his slots (one a rack and mine launcher)
            if (_enhID === 'OFF_BALL' && _noTaken > 0) capacity += parseInt(baseShip.ballisticSlots, 10) || 0;
            if (_enhID !== currentID && _noTaken > 0 && _enhID && (_enhID.startsWith("AMMO_") || _enhID.startsWith("MINE_") || _enhID.startsWith("SHELL_"))) {
                let slots = 1;
                if (_enhID == 'AMMO_K' || _enhID == 'AMMO_M') slots = 2;
                totalExtraRequested += _noTaken * slots;
            }
            _enhNo++;
            _target = window.$(".selectAmount.shpenh" + _enhNo);
        }

        let addedSlots = 1;
        if (currentID == 'AMMO_K' || currentID == 'AMMO_M') addedSlots = 2;

        return Math.floor((capacity - totalExtraRequested) / addedSlots);
    },

    //    arrayIsEmpty: function(array){
    //        for(var i in array){
    //            return false;
    //        }
    //        
    //        return true;
    //    },

    doOnPlusMissile: function doOnPlusMissile(this: HTMLElement, e: JQuery.TriggeredEvent) {
        e.stopPropagation();

        let button = window.$(this);
        let missileType = button.data("firingMode");
        let target = window.$(".selectAmount." + missileType);

        let value = target.data("value");
        let maxVal = target.data("max");
        let inc = 1;

        if (value + inc <= maxVal) {
            let ship = window.$(".confirmok").data("ship") || window.$(".confirmok").data("originalShipData");
            if (!ship) ship = window.gamedata.getShipByType(window.$(".confirmok").data("shipclass"));
            let maxFit = (window.confirm as unknown as ConfirmSelf).getMaxAmmoFit(ship, missileType);
            if (maxFit < inc) return;

            let newValue = value + inc;

            target.data("value", newValue);
            target.html(newValue);
            (window.confirm as unknown as ConfirmSelf).getTotalCost();
        }
    },

    doOnMinusMissile: function doOnMinusMissile(this: HTMLElement, e: JQuery.TriggeredEvent) {
        e.stopPropagation();

        let button = window.$(this);
        let missileType = button.data("firingMode");
        let target = window.$(".selectAmount." + missileType);

        let value = target.data("value");
        let minVal = target.data("min");
        let inc = 1;

        if (value - inc >= minVal) {
            let newValue = value - inc;

            target.data("value", newValue);
            target.html(newValue);
            (window.confirm as unknown as ConfirmSelf).getTotalCost();
        }
    },

    getTotalCost: function getTotalCost() {
        if (window.$(".confirm #bulkQuantity").length > 0) {
            return (window.confirm as unknown as ConfirmSelf).getTotalCostBulk();
        }

        let totalCostSpan = window.$(".confirm .totalUnitCostAmount").first();
        let flightSize = parseInt(window.$(".fighterAmount").html()) || 1;
        (window.confirm as unknown as ConfirmSelf).clampEnhRowsToSize(); //a smaller flight keeps no more Expert Pilots than craft
        (window.confirm as unknown as ConfirmSelf).applyRamProwOrdnance(); //a flight with a Ramming Prow carries no ballistic ordnance - before the sums, so it is refunded
        (window.confirm as unknown as ConfirmSelf).clampGrantedRows(); //OFFICERS_PLAN.md Stage 38: an officer another one grants goes when that one is unticked
        (window.confirm as unknown as ConfirmSelf).refreshOfficerRows(); //...and an officer row nobody may take now is not shown
        //Per craft for a flight with a size selector; otherwise the whole unit's bare hull, which
        //(window.confirm as unknown as ConfirmSelf).setBuyBase parks on the dialog's own total. (This used to read an UNSCOPED
        //.totalUnitCostAmount and so, by document order, a hidden page template holding the base -
        //the dialog's own span holds the running total, and reading that would compound.)
        let fighterCost = window.$(".fighterAmount").data("pV");
        if (!fighterCost) {
            fighterCost = totalCostSpan.data("baseCost") || 0;
        }

        let totalMissileCost = 0;
        // Sometime when editing this will already have an amount build into fighter cost.
        // But since we start calculation from pristine base cost (naked), we only add cost of ALL selected missiles.
        // If a missile is "built-in" and free, its cost is 0 anyway.
        // If it's built-in and NOT free, but included in base cost, it should have been in pristineBaseCost.

        // Iterate over all missile/ammo options
        window.$(".confirm .selectAmount").each(function () {
            let $amt = window.$(this);
            let firingMode = $amt.data("firingMode");

            // Check if it's a missile option (has firingMode and NOT an enhancement)
            if (typeof firingMode !== 'undefined' && !$amt.hasClass("shpenh0") && !/shpenh\d+/.test($amt.attr('class') as string)) { // TYPE-ODDITY: attr('class') is undefined on an element without one: test() then sees "undefined"
                let amount = $amt.data("value") || 0;
                let cost = $amt.data("cost") || 0;
                let launchers = $amt.data("launchers") || 0;

                totalMissileCost += (amount * cost * (window.confirm as unknown as ConfirmSelf).ordnanceSize(flightSize) * launchers); //never for a craft with a Ramming Prow
            }
        });

        let totalCost = (flightSize * fighterCost) + totalMissileCost;

        // Add enhancement cost - per craft for a flight, except a fighter officer scaled by its size (enhRowCost)
        let enhNo = 0;
        let target = window.$(".selectAmount.shpenh" + enhNo);
        while (typeof target.data("enhPrice") != 'undefined') { //as long as there are enhancements defined...
            totalCost += (window.confirm as unknown as ConfirmSelf).enhRowCost(target, flightSize);
            (window.confirm as unknown as ConfirmSelf).paintOrdnanceNote(target);
            //go to next enhancement
            enhNo++;
            target = window.$(".selectAmount.shpenh" + enhNo);
        }
        totalCost = Math.ceil(totalCost);

        totalCostSpan.data("value", totalCost);
        totalCostSpan.html(totalCost);

        (window.confirm as unknown as ConfirmSelf).paintBuySummary(flightSize * fighterCost, flightSize);
    },

    /* What one enhancement row's spinner costs the unit: its enhCost, times the flight size for a flight
       (1 for anything else) - unless it is a fighter officer, whose price is scaled by the flight's size
       plus his per-craft part (officers.flightCost, the one rule; perCraftExtra and standardFlight were
       worked out when the row was built). gamelobby.js's doBuyShip / doCopyShip / doEditShip read rows
       back through this too, so the dialog and the fleet can never charge differently. */
    enhRowCost: function enhRowCost(target: JQuery<HTMLElement>, flightSize: number | string) {
        if ((window.confirm as unknown as ConfirmSelf).isCraftCountedRow(target)) return target.data("enhCost") || 0; //bought craft by craft (the Ramming Prow)
        if (window.lobbyEnhancements && window.lobbyEnhancements.isOrdnance(target.data("enhID"))) flightSize = (window.confirm as unknown as ConfirmSelf).ordnanceSize(flightSize); //never for a prowed craft
        if (!window.officers) return (target.data("enhCost") || 0) * (flightSize as number); // TYPE-ODDITY: gamelobby passes the size cell's text (JS coerces it)
        if ((window.confirm as unknown as ConfirmSelf).isFreeExpert(target)) return 0; //OFFICERS_PLAN.md Stage 25: the expert an Expert Political Officer brings
        if ((window.confirm as unknown as ConfirmSelf).isFreeQuartermasterRow(target)) return 0; //Stage 30: an Expert Quartermaster's free Improved Reactor or Jump Accelerator
        return window.officers.flightCost(target.data("enhID"), target.data("count"), target.data("enhCost"),
            flightSize, target.data("perCraftExtra"), target.data("standardFlight"))
            - (window.confirm as unknown as ConfirmSelf).ballisticSaved(target) //OFFICERS_PLAN.md Stage 29: the rounds an Expert Ballistic Officer makes free
            - (window.confirm as unknown as ConfirmSelf).quartermasterSaved(target); //Stage 30: and those an Expert Quartermaster makes free, past his
    },

    //a row a flight buys craft by craft (lobbyEnhancements.isCraftCounted - the Ramming Prow)
    isCraftCountedRow: function isCraftCountedRow(target: JQuery<HTMLElement>) {
        return Boolean(window.lobbyEnhancements) && window.lobbyEnhancements.isCraftCounted(target.data("enhID"));
    },

    //the team of the slot the dialog's unit is (or is being) bought for, or null
    dialogTeam: function dialogTeam(ship: ShipBlueprint) {
        if (!window.playerManager) return null;
        let slot = window.playerManager.getSlotById((ship && ship.slot) || window.gamedata.selectedSlot);
        return slot ? slot.team : null;
    },

    //the enhancement spinners of the dialog holding `target`, as officers.freeExpertId and officers.ballisticFreeRounds read rows
    dialogRows: function dialogRows(target: JQuery<HTMLElement>) {
        let dialog = target.closest(".confirm");
        if (!dialog.length) dialog = window.$(".confirm");
        let rows: ShipLevelRow[] = [];
        window.$(".selectAmount", dialog).each(function () {
            let amount = window.$(this);
            if (typeof amount.data("enhPrice") === 'undefined') return;
            rows.push({ id: amount.data("enhID"), count: amount.data("count") || 0, price: amount.data("enhPrice") || 0,
                step: amount.data("enhPriceStep") || 0 });
        });
        return rows;
    },

    /* OFFICERS_PLAN.md Stage 25: is this spinner the expert an Expert Political Officer brings at no cost - with him bought in the same
       dialog, the dearest of the Navigator, Helmsman, Engineer and Scanner bought there (officers.freeExpertId)? */
    isFreeExpert: function isFreeExpert(target: JQuery<HTMLElement>) {
        if (!window.officers || window.officers.POLITICAL_EXPERTS.indexOf(target.data("enhID")) === -1) return false;
        return window.officers.freeExpertId((window.confirm as unknown as ConfirmSelf).dialogRows(target)) === target.data("enhID");
    },

    /* OFFICERS_PLAN.md Stage 29: the points this ammunition spinner is spared - its share of the rounds an Expert Ballistic Officer bought
       in the same dialog makes free, the dearest as many as the hull's blueprint gives him picks (officers.ballisticFreeRounds). */
    ballisticSaved: function ballisticSaved(target: JQuery<HTMLElement>) {
        let id = target.data("enhID");
        if (!window.officers || !window.officers.isBallisticPick(id, target.data("enhPrice"))) return 0;
        let ship = (window.confirm as unknown as ConfirmSelf).dialogBlueprint();
        if (!ship || !ship.ballisticPicks) return 0;
        return window.officers.ballisticFreeRounds((window.confirm as unknown as ConfirmSelf).dialogRows(target), ship.ballisticPicks).saved[id] || 0;
    },

    /* OFFICERS_PLAN.md Stage 30: is this spinner the Improved Reactor or Jump Accelerator an Expert Quartermaster bought in the same dialog
       makes free - his refit's dearest option, the refits the edited ship already carries counted too (officers.quartermasterRefit)? */
    isFreeQuartermasterRow: function isFreeQuartermasterRow(target: JQuery<HTMLElement>) {
        if (!window.officers || window.officers.QM_SHIP_REFITS.indexOf(target.data("enhID")) === -1) return false;
        let refit = window.officers.quartermasterRefit((window.confirm as unknown as ConfirmSelf).dialogShip(), (window.confirm as unknown as ConfirmSelf).dialogRows(target));
        return Boolean(refit) && (refit as NonNullable<typeof refit>).option === target.data("enhID"); // Boolean() does not narrow
    },

    //Stage 30: the points this ammunition spinner is spared by an Expert Quartermaster bought in the same dialog (officers.quartermasterFreeRounds)
    quartermasterSaved: function quartermasterSaved(target: JQuery<HTMLElement>) {
        let id = target.data("enhID");
        if (!window.officers || !window.officers.isQuartermasterPick(id, target.data("enhPrice"))) return 0;
        let ship = (window.confirm as unknown as ConfirmSelf).dialogBlueprint();
        if (!ship || !ship.quartermasterPicks) return 0;
        return window.officers.quartermasterFreeRounds((window.confirm as unknown as ConfirmSelf).dialogRows(target), ship.quartermasterPicks, ship.ballisticPicks).saved[id] || 0;
    },

    //Stage 30: the unit this dialog edits (its refits count toward an Expert Quartermaster's free one), else the blueprint it buys
    dialogShip: function dialogShip() {
        return window.$(".confirmok").data("ship") || (window.confirm as unknown as ConfirmSelf).dialogBlueprint();
    },

    /* OFFICERS_PLAN.md Stage 29: an ordnance row's "up to N, Xpts each" follows its limit (enhRowMax) - an Expert Ballistic Officer ticked in
       this dialog enlarges it (a Solyrn's Heavy: up to 290), unticking him puts the hull's own back. Repainted with every total (getTotalCost).
       So does a row bought craft by craft (the Ramming Prow): "up to 6 levels" for a flight of 6, whatever the blueprint's limit. */
    paintOrdnanceNote: function paintOrdnanceNote(target: JQuery<HTMLElement>) {
        let args = target.data("noteArgs");
        if (!args || (!/^(AMMO_|MINE_)/.test(String(target.data("enhID"))) && !(window.confirm as unknown as ConfirmSelf).isCraftCountedRow(target))) return;
        let row = target.closest(".buyRow");
        if (!row || !row.length) return;
        window.$(".buyRowNote", row).html((window.confirm as unknown as ConfirmSelf).enhancementPriceNote((window.confirm as unknown as ConfirmSelf).enhRowMax(target), args[0], args[1], args[2], args[3]));
    },

    //the static blueprint of the unit this dialog buys or edits - an edited unit is a copy of it, so it carries the same fields
    dialogBlueprint: function dialogBlueprint() {
        let ship = window.$(".confirmok").data("shipclass") ? window.gamedata.getShipByType(window.$(".confirmok").data("shipclass")) : null;
        return ship || window.$(".confirmok").data("ship") || null;
    },

    /* The most one enhancement row's spinner may take: its limit - and for Expert Pilots, an officer bought as a count
       (OFFICERS_PLAN.md Stage 18), never more than the flight size this dialog shows (officers.rowMax). The + button, the
       typed box and the wheel all ask here; clampEnhRowsToSize takes the extra off when the size goes down. */
    enhRowMax: function enhRowMax(target: JQuery<HTMLElement>, taken?: number) {
        let max = target.data("max");
        //OFFICERS_PLAN.md Stage 29: an Expert Ballistic Officer bought in this dialog - an ordnance row's limit is his enlarged magazine's
        if (window.officers && /^(AMMO_|MINE_)/.test(String(target.data("enhID")))
            && (window.confirm as unknown as ConfirmSelf).dialogRows(target).some(function (row) { return row.id === 'OFF_BALL' && row.count > 0; })) {
            max = window.officers.ballisticRowLimit((window.confirm as unknown as ConfirmSelf).dialogBlueprint(), target.data("enhID"), max);
        }
        //bought craft by craft (the Ramming Prow): never more than the flight's craft
        if ((window.confirm as unknown as ConfirmSelf).isCraftCountedRow(target)) return Math.min(max, parseInt(window.$(".fighterAmount").html(), 10) || 1);
        let officer = window.officers ? window.officers.get(target.data("enhID")) : null;
        if (!officer || !officer.multi) return max;
        if (taken === undefined) taken = (window.confirm as unknown as ConfirmSelf).mixedTaken(target);
        return window.officers.rowMax(target.data("enhID"), max, parseInt(window.$(".fighterAmount").html(), 10) || 1, taken);
    },

    /* OFFICERS_PLAN.md Stage 27: the craft the officers this row's officer shares a flight with (`mixesWith` - Breaching Experts and
       Expert Troop Leaders, one to a pod) already hold - his row may take only the rest. */
    mixedTaken: function mixedTaken(target: JQuery<HTMLElement>) {
        let officer = window.officers.get(target.data("enhID"));
        if (!officer || !officer.mixesWith) return 0;
        let taken = 0;
        window.$(".selectAmount", target.closest(".confirm")).each(function () {
            if (this !== target[0] && window.officers.mixes(target.data("enhID"), window.$(this).data("enhID"))) taken += window.$(this).data("count") || 0;
        });
        return taken;
    },

    /* OFFICERS_PLAN.md Stage 38: an officer another one GRANTS this unit (`grants` - the Torvalus' Expert Gambler brings one of four experts,
       free, and only he does) is untaken once his grantor's row is. Run with every total, as the flight-size clamp below is. */
    clampGrantedRows: function clampGrantedRows() {
        if (!window.officers) return;
        let ship: Any = null; // a Ship, assigned inside the jQuery callback below (narrowing can't follow it)
        window.$(".confirm .selectAmount").each(function () { if (!ship) ship = window.$(this).data("dialogRules") || null; });
        if (!ship || !ship.officerGrants) return;
        let rows = (window.confirm as unknown as ConfirmSelf).dialogRows(window.$(".confirm"));
        window.$(".confirm .selectAmount").each(function () {
            let target = window.$(this);
            let grant = window.officers.grantOf(ship, target.data("enhID"));
            if (!grant || !((target.data("count") || 0) > 0)) return;
            if (rows.some(function (row) { return row.id === grant.grantor && row.count > 0; })) return;
            target.data("count", 0);
            target.data("value", 0);
            target.data("enhCost", 0);
            (window.confirm as unknown as ConfirmSelf).enhShowLevel(target, 0);
        });
    },

    /* OFFICERS_PLAN.md Stage 38 (user request 2026-10-31: options that aren't available "simply didn't appear" - players don't read the
       notes): an untaken officer row the rest of the fleet has no room for, or the rows ticked beside it rule out - a `notWith` officer
       ticked, a granted expert before his grantor or past what he frees - is hidden (officers.offerUnavailable). A taken row always
       shows, so it can be untaken. Hidden by class, as the filter's rows are, so every spinner stays in the dialog. Run once the rows are
       built (before openBuySections counts them) and with every total. */
    refreshOfficerRows: function refreshOfficerRows(e?: JQuery<HTMLElement>) {
        if (!window.officers) return;
        let ruled: JQuery<HTMLElement>[] = [];
        (e ? window.$(".selectAmount", e) : window.$(".confirm .selectAmount")).each(function () { if (window.$(this).data("dialogRules")) ruled.push(window.$(this)); });
        if (!ruled.length) return; //nothing here answers to a fleet rule or a grant
        let rows = (window.confirm as unknown as ConfirmSelf).dialogRows(e || window.$(".confirm"));
        ruled.forEach(function (target) {
            let hide = !((target.data("count") || 0) > 0) && window.officers.offerUnavailable(target.data("dialogRules"), target.data("enhID"), rows);
            target.closest(".buyRow").toggleClass("is-unavailable", Boolean(hide));
        });
    },

    //the open dialog's Ramming Prow row (empty for a unit that is offered none), and the prows bought on it
    dialogProwRow: function dialogProwRow() {
        return window.$(".confirm .selectAmount").filter(function () { return window.$(this).data("enhID") === 'RAM_PROW'; });
    },
    dialogProws: function dialogProws() {
        let prow = (window.confirm as unknown as ConfirmSelf).dialogProwRow();
        return prow.length ? (parseInt(prow.data("count"), 10) || 0) : 0;
    },

    //how many of `size` craft take the flight's ballistic ordnance - all but those with a Ramming Prow (lobbyEnhancements.ordnanceCraft)
    ordnanceSize: function ordnanceSize<T extends number | string>(size: T): T | number {
        let prows = (window.confirm as unknown as ConfirmSelf).dialogProws();
        if (!prows || !window.lobbyEnhancements) return size;
        return window.lobbyEnhancements.ordnanceCraft(size, prows);
    },

    /* Ramming Prows bought in this dialog (user, 2026-11-01): a prowed craft's ballistic weapons cannot be used, so the flight's
       ammunition rows and missile rows buy for the craft WITHOUT one - each row's count is per craft, priced x ordnanceSize, and the
       server loads only those craft (Enhancements::ordnanceCraft, BuyingGamePhase for racks). A line says how many. With a prow on
       every craft the rows are emptied, which refunds them (every total is summed from the rows, and gamelobby.js reads them back),
       and hidden; fewer prows or a bigger flight give them back, empty. Run with every total, before the sums. The gun rounds
       (EXT_AMMO) are direct fire and stay. */
    RAM_PROW_ORDNANCE_NOTE: 'Every craft has a Ramming Prow: this flight carries no missiles or other ballistic ordnance.',
    ramProwOrdnanceNote: function ramProwOrdnanceNote(carriers: number) {
        return 'Ramming Prows fitted: missiles and ordnance are bought for the ' + carriers + ' craft without one.';
    },
    applyRamProwOrdnance: function applyRamProwOrdnance() {
        if (!(window.confirm as unknown as ConfirmSelf).dialogProwRow().length) return; //a unit offered no prow
        let dialog = window.$(".confirm.buyDialog");
        let prows = (window.confirm as unknown as ConfirmSelf).dialogProws();
        let carriers = (window.confirm as unknown as ConfirmSelf).ordnanceSize(parseInt(window.$(".fighterAmount", dialog).html(), 10) || 1);
        let fitted = prows > 0 && carriers === 0; //nothing left to carry ordnance
        let rows = window.$(".selectAmount", dialog).filter(function () {
            return /^(AMMO_|MINE_)/.test(String(window.$(this).data("enhID"))) || window.$(this).closest(".buyMissileRow").length > 0;
        });
        if (!rows.length) return;
        rows.each(function () {
            let amount = window.$(this);
            let row = amount.closest(".buyRow");
            if (fitted) {
                if (typeof amount.data("enhPrice") !== 'undefined') { //an ammunition enhancement row
                    if ((amount.data("count") || 0) > 0) {
                        amount.data("count", 0);
                        amount.data("value", 0);
                        amount.data("enhCost", 0);
                        (window.confirm as unknown as ConfirmSelf).enhShowLevel(amount, 0);
                    }
                } else if ((amount.data("value") || 0) > 0) { //a missile row (addBuyMissileRows)
                    amount.data("value", 0);
                    amount.text(0);
                }
                if (!row.hasClass("is-unavailable")) row.addClass("is-unavailable").data("prowHidden", true);
            } else if (row.data("prowHidden")) {
                row.removeClass("is-unavailable").removeData("prowHidden");
            }
        });
        let body = (window.confirm as unknown as ConfirmSelf).buySectionBody(dialog, 'ammo');
        window.$(".buyMissileNote", body).prop("hidden", fitted);
        let note = window.$(".buyProwNote", body);
        if (!note.length) note = window.$('<p class="buySectionNote buyProwNote"></p>').prependTo(body);
        note.text(fitted ? (window.confirm as unknown as ConfirmSelf).RAM_PROW_ORDNANCE_NOTE : (window.confirm as unknown as ConfirmSelf).ramProwOrdnanceNote(carriers)).prop("hidden", !prows);
    },

    clampEnhRowsToSize: function clampEnhRowsToSize() {
        let enhNo = 0;
        let target = window.$(".selectAmount.shpenh" + enhNo);
        let mixed = 0; //Stage 27: craft held by the rows above that share the flight one to a craft - the first rows keep theirs
        while (typeof target.data("enhPrice") != 'undefined') {
            let officer = window.officers ? window.officers.get(target.data("enhID")) : null;
            let count = target.data("count") || 0;
            let max = (window.confirm as unknown as ConfirmSelf).enhRowMax(target, (officer && officer.mixesWith) ? mixed : 0);
            if (officer && officer.mixesWith) mixed += Math.min(count, max);
            if (count > max && ((officer && officer.multi) || (window.confirm as unknown as ConfirmSelf).isCraftCountedRow(target))) {
                //an officer row or a Ramming Prow: no price step and never an option, so its cost is price x count
                target.data("count", max);
                target.data("value", max);
                target.data("enhCost", target.data("enhPrice") * max);
                (window.confirm as unknown as ConfirmSelf).enhShowLevel(target, max);
            }
            enhNo++;
            target = window.$(".selectAmount.shpenh" + enhNo);
        }
    },

    getTotalCostBulk: function getTotalCostBulk() {
        // Fallback to generic .totalUnitCostAmount for safety if the class isn't strictly defined
        let baseCostTarget = window.$(".confirm .totalBulkCostAmount").length ? window.$(".confirm .totalBulkCostAmount") : window.$(".confirm .totalUnitCostAmount");
        let baseCost = parseFloat(baseCostTarget.data("baseCost")) || parseFloat(baseCostTarget.first().data("value"));

        //add enhancement cost	   
        let enhCost = 0;
        let enhNo = 0;
        let target = window.$(".confirm .selectAmount.shpenh" + enhNo);
        while (typeof target.data("enhPrice") != 'undefined') { //as long as there are enhancements defined...
            enhCost += target.data("enhCost");
            //go to next enhancement
            enhNo++;
            target = window.$(".confirm .selectAmount.shpenh" + enhNo);
        }

        let costPerUnit = baseCost + enhCost;
        let totalCost = costPerUnit;

        // If buying units in bulk, multiply final total by designated quantity
        let bulkQuantity = parseInt(window.$(".confirm #bulkQuantity").val());
        if (!isNaN(bulkQuantity) && bulkQuantity > 0) {
            totalCost *= bulkQuantity;
        }

        //costPerUnit = Math.ceil(costPerUnit);
        totalCost = Math.ceil(totalCost);

        // Update specifically the "Cost Per Unit" and "Total Unit Cost"
        let costPerUnitSpan = window.$(".confirm .costPerUnitSpan");
        if (costPerUnitSpan.length) {
            costPerUnitSpan.data("value", costPerUnit);
            //shown to the cent: MINE_DMG is priced in halves, and a float sum can trail digits
            costPerUnitSpan.html(Math.round(costPerUnit * 100) / 100);
        }

        let totalCostSpan = window.$(".confirm .totalBulkCostAmount");
        if (totalCostSpan.length) {
            totalCostSpan.data("value", totalCost); // This updates the DOM data
            totalCostSpan.html(totalCost);
        } else {
            // Fallback
            window.$(".confirm .totalUnitCostAmount").first().html(totalCost);
        }

        //per unit, like the figure it adds up to
        (window.confirm as unknown as ConfirmSelf).paintBuySummary(baseCost, 1);
    },

    increaseFlightSize: function increaseFlightSize(e: JQuery.TriggeredEvent) {
        e.stopPropagation();

        let flightSize = window.$(".fighterAmount");
        let current = flightSize.html() as Any; // TYPE-ODDITY: the size cell's text, compared with numbers and floored (JS coerces it)
        let max = flightSize.data("maxSize"); //(window.confirm as unknown as ConfirmSelf).addBuyFlightSizeRow

        if (current < max) {
            if (current < 6) { //allow 1-6 in flight, then by 3s!				
                flightSize.html(Math.floor(current) + 1);
            } else {
                flightSize.html(Math.floor(current) + 3);
            }
        } else return;

        (window.confirm as unknown as ConfirmSelf).getTotalCost();
    },

    decreaseFlightSize: function decreaseFlightSize(e: JQuery.TriggeredEvent) {
        e.stopPropagation();

        let flightSize = window.$(".fighterAmount");
        let current = flightSize.html() as Any; // TYPE-ODDITY: the size cell's text, compared with numbers and floored (JS coerces it)

        if (current > 6) { //allow 1-6 in flight, then by 3s!	
            flightSize.html(Math.floor(current) - 3);
        } else if (current > 1) {
            flightSize.html(Math.floor(current) - 1);
        } else return;

        (window.confirm as unknown as ConfirmSelf).getTotalCost();
    },



    doOnPlusEnhancement: function (e: JQuery.TriggeredEvent) {
        e.stopPropagation();

        let button = window.$(this);
        let enhNo = button.data("enhNo");
        let target = window.$(".selectAmount.shpenh" + enhNo);

        let noTaken = target.data("count");
        let enhLimit = target.data("max");
        let enhPrice = target.data("enhPrice");
        let enhPriceStep = target.data("enhPriceStep");
        let enhID = target.data("enhID");

        if (enhID && (enhID.startsWith("AMMO_") || enhID.startsWith("MINE_") || enhID.startsWith("SHELL_"))) {
            let ship = window.$(".confirmok").data("ship") || window.$(".confirmok").data("originalShipData");
            if (!ship) ship = window.gamedata.getShipByType(window.$(".confirmok").data("shipclass"));
            let maxFit = (window.confirm as unknown as ConfirmSelf).getMaxAmmoFit(ship, enhID);
            if (maxFit <= noTaken) {
                return;
            }
        }
        if (noTaken < 1 && (window.confirm as unknown as ConfirmSelf).officerBlocked(target)) return; //D9: one officer per flight
        enhLimit = (window.confirm as unknown as ConfirmSelf).enhRowMax(target); //Expert Pilots: never more than the flight's craft

        if (noTaken < enhLimit) { //increase possible
            let newCount = noTaken + 1;
            target.data("count", newCount);
            (window.confirm as unknown as ConfirmSelf).enhShowLevel(target, newCount); //a stepped enhancement shows the quantity, not the level
            let cost = enhPrice + (noTaken * enhPriceStep); //base value, plus additional price charged for further levels
            let newCost = target.data("enhCost") + cost;
            target.data("enhCost", newCost);

            //options cost - remembering they're included in enhancements cost as well!
            if (target.data("enhIsOption")) {
                cost = enhPrice + (noTaken * enhPriceStep); //base value, plus additional price charged for further levels
                newCost = target.data("enhOptionCost") + cost;
                target.data("enhOptionCost", newCost);
            }

            (window.confirm as unknown as ConfirmSelf).getTotalCost();
        }
    },

    doOnMinusEnhancement: function (e: JQuery.TriggeredEvent) {
        e.stopPropagation();

        let button = window.$(this);
        let enhNo = button.data("enhNo");
        let target = window.$(".selectAmount.shpenh" + enhNo);

        let noTaken = target.data("count");
        let enhLimit = target.data("max");
        let enhPrice = target.data("enhPrice");
        let enhPriceStep = target.data("enhPriceStep");

        if (noTaken > 0) { //decrease possible
            let newCount = noTaken - 1;
            target.data("count", newCount);
            (window.confirm as unknown as ConfirmSelf).enhShowLevel(target, newCount); //a stepped enhancement shows the quantity, not the level
            let cost = enhPrice + (newCount * enhPriceStep); //base value, plus additional price charged for further levels
            let newCost = target.data("enhCost") - cost;
            target.data("enhCost", newCost);

            //options cost - remembering they're included in enhancements cost as well!
            if (target.data("enhIsOption")) {
                cost = enhPrice + (newCount * enhPriceStep); //base value, plus additional price charged for further levels
                newCost = target.data("enhOptionCost") - cost;
                target.data("enhOptionCost", newCost);
            }

            (window.confirm as unknown as ConfirmSelf).getTotalCost();
        }
    },


    /*Choice-valued enhancement widget - the Chameleon disguise and the Stealth Coating.
      An enhancementOption whose index 7 is a list of [key, label] pairs is a PICK, not a count:
      numberTaken is an index into that list and index 0 is always "None" (= not taken = no DB row).

      PRICED CHOICES (SHIP_ENHANCEMENTS_PLAN.md §2.2.2): an optional index 8 is the price of each
      choice, by the same index. Each option is labelled with its price and data('enhCost') is the
      picked one's - on build AND on every change. Absent means free, which is the Chameleon disguise.
      ⚠️ The build MUST overwrite enhCost: addBuyEnhancementRows seeds it from the arithmetic series
      for "count" levels, and for a choice the count is an index, so an edited coated ship would be
      charged price x index on top.

      It deliberately reuses the very same .selectAmount.shpenh<N> element the +/- spinner uses, and
      keeps the same data('count') / data('enhCost') / data('enhPrice') contract, so every read-back
      loop ((window.confirm as unknown as ConfirmSelf).getTotalCost, gamedata.doBuy/doBuyBulk/doShipEdit) keeps working untouched - only
      the widget changes. The client submits the INDEX only; the server turns it back into a phpclass
      from its own copy of the list, so a doctored payload cannot name an arbitrary class.

      Returns true if it took over the item, false if this is an ordinary counted enhancement.*/
    applyEnhancementChoiceWidget: function applyEnhancementChoiceWidget(item: JQuery<HTMLElement>, enhancement: EnhancementOption) {
        let choices = enhancement[7];
        if (!Array.isArray(choices) || choices.length < 2) return false;

        let target = window.$(".selectAmount", item);

        let selected = parseInt(enhancement[2], 10);
        if (!(selected > 0) || selected >= choices.length) selected = 0;

        let prices = Array.isArray(enhancement[8]) ? enhancement[8] : null;
        let isOption = Boolean(enhancement[6]);
        let priceOf = function (idx: number) {
            return prices ? (Number(prices[idx]) || 0) : 0;
        };
        let setCost = function (idx: number) {
            target.data('enhCost', priceOf(idx));
            target.data('enhOptionCost', isOption ? priceOf(idx) : 0);
        };

        let select = window.$('<select class="enhChoiceSelect"></select>');
        for (let j = 0; j < choices.length; j++) {
            let label = (choices[j] as [string, string])[1]; // TYPE-ODDITY: a plain-number choice has no label (undefined)
            if (prices && j > 0) label += ' (' + (window.confirm as unknown as ConfirmSelf).formatBuyPts(prices[j]) + ')'; //"Front & Sides (47 pts)"
            window.$('<option></option>').attr("value", j).text(label).appendTo(select);
        }
        select.val(String(selected)); //option values are strings

        //a spinner is meaningless for a pick - drop the typing/wheel handlers the loop just attached.
        //.enhChoiceItem ((window.confirm as unknown as ConfirmSelf).css) hides the - / + buttons and widens the value box over the
        //row, so the dropdown still ends at the edge the counted rows' spinners end at.
        window.$(item).addClass("enhChoiceItem");
        target.off();
        target.attr("contenteditable", "false");
        target.empty().append(select);
        target.data('count', selected);
        setCost(selected); //0 for a free choice; overwrites the series seed either way

        select.on("change", function () {
            let idx = parseInt(window.$(this).val(), 10) || 0;
            target.data('count', idx);
            setCost(idx);
            (window.confirm as unknown as ConfirmSelf).getTotalCost();
        });

        //the counted row's price note ("up to N levels, 0pts") is nonsense for a pick - the row is
        //just its name. No "(OPTION)" prefix: it sits in the Options section, which says so.
        window.$(".buyRowName", item).html((window.confirm as unknown as ConfirmSelf).buyRowTitle(enhancement[1]));
        window.$(".buyRowNote", item).empty();

        return true;
    },


    /*STEPPED enhancements - ones whose numberTaken is a quantity in fixed increments rather than a
      count of things, so the spinner must SHOW the quantity while everything behind it keeps
      working in levels. Extra Tendrils (SHAD_TEND) is the only one: level 1/2/3 buys 5/10/15
      absorption capacity, and the player thinks in capacity.

      These three helpers convert between the two and do NOTHING else. In particular they never
      touch data('count') or data('value') - each handler keeps writing exactly the data keys it
      always wrote, so the cost maths, the min/max clamps and every read-back loop
      ((window.confirm as unknown as ConfirmSelf).getTotalCost, gamedata.doBuyShip / doBuyBulk / doEditShip, and the server, which
      stores numbertaken) are untouched. With a step of 1 - every enhancement but Extra Tendrils -
      they reduce to exactly the expressions they replaced.*/
    enhDisplaySteps: { 'SHAD_TEND': 5 } as Record<string, number>,

    enhStepOf: function enhStepOf($el: JQuery<HTMLElement>) {
        return parseInt($el.data('displayStep'), 10) || 1;
    },

    /*The box read back as a LEVEL.*/
    enhLevelShown: function enhLevelShown($el: JQuery<HTMLElement>) {
        let shown = parseInt($el.text(), 10) || 0;
        let step = (window.confirm as unknown as ConfirmSelf).enhStepOf($el);
        return (step > 1) ? Math.round(shown / step) : shown;
    },

    /*Show a LEVEL in the box, as the quantity that level buys.*/
    enhShowLevel: function enhShowLevel($el: JQuery<HTMLElement>, level: number) {
        $el.text(level * (window.confirm as unknown as ConfirmSelf).enhStepOf($el));
    },

    /*Mark one spinner's step, from the enhancement's ID. Returns the step so the row label can
      describe itself in the same units. Typing is switched off on a stepped field: the input
      handler rewrites the box on every keystroke, so with a step of 5 a half-typed "1" of "10"
      would snap to "0" and the second digit could never be entered. The +/- buttons and the wheel
      remain, and a stepped enhancement has only a handful of levels.*/
    applyEnhancementStep: function applyEnhancementStep($el: JQuery<HTMLElement>, enhID: string) {
        let step = (window.confirm as unknown as ConfirmSelf).enhDisplaySteps[enhID] || 1;
        if (step > 1) {
            $el.data('displayStep', step);
            $el.attr("contenteditable", "false");
        }
        return step;
    },

    /*The price note under an enhancement row's name - "up to 3 levels, 10pts plus 5pts per level".
      Shared by the buy, bulk-buy and edit dialogs ((window.confirm as unknown as ConfirmSelf).addBuyEnhancementRows) so they cannot
      drift. It is the old "(...)" name suffix, moved under the name: a stepped enhancement is
      described in the quantity its spinner shows, and an ammunition row in rounds rather than
      "levels" (isAmmo - its limit is how many fit the magazine). Otherwise the wording is as it was.*/
    enhancementPriceNote: function enhancementPriceNote(enhLimit: number, enhPrice: number, enhPriceStep: number, enhStep: number, isAmmo?: boolean) {
        let out = '';
        if (enhStep > 1) {
            if (enhLimit > 1) out += 'up to ' + (enhLimit * enhStep) + ' capacity, ';
            out += enhPrice + 'pts per ' + enhStep;
        } else if (isAmmo && enhPriceStep == 0) {
            if (enhLimit > 1) out += 'up to ' + enhLimit + ', ';
            out += enhPrice + 'pts each';
        } else {
            if (enhLimit > 1) out += 'up to ' + enhLimit + ' levels, ';
            out += enhPrice + 'pts';
            if ((enhPriceStep != 0) && (enhLimit > 1)) out += ' plus ' + enhPriceStep + 'pts per level';
        }
        return out;
    },

    // Helper function to select all text on focus
    selectAllTextOnFocus: function (this: HTMLElement) {
        let range = document.createRange();
        range.selectNodeContents(this);
        let sel = window.getSelection();
        sel!.removeAllRanges();
        sel!.addRange(range);
    },


    // Helper function to handle input changes
    handleInputChange: function handleInputChange(this: HTMLElement, e: JQuery.TriggeredEvent) {
        let value = (window.confirm as unknown as ConfirmSelf).enhLevelShown(window.$(this)); //in LEVELS; identical to parseInt(text) unless stepped

        // Get the min and max limits
        let min = window.$(this).data('min');
        let max = (window.confirm as unknown as ConfirmSelf).enhRowMax(window.$(this)); //its limit - Expert Pilots also the flight's size

        // Enforce min/max
        if (value < min) value = min;
        if (value > max) value = max;

        let enhID = window.$(this).data("enhID");
        if (enhID && (enhID.startsWith("AMMO_") || enhID.startsWith("MINE_") || enhID.startsWith("SHELL_"))) {
            let ship = window.$(".confirmok").data("ship") || window.$(".confirmok").data("originalShipData");
            if (!ship) ship = window.gamedata.getShipByType(window.$(".confirmok").data("shipclass"));
            let maxFit = (window.confirm as unknown as ConfirmSelf).getMaxAmmoFit(ship, enhID);
            if (value > maxFit) value = Math.max(0, maxFit);
        }
        if (value > 0 && (window.confirm as unknown as ConfirmSelf).officerBlocked(window.$(this))) value = 0; //D9: one officer per flight

        // Update the displayed and stored value
        (window.confirm as unknown as ConfirmSelf).enhShowLevel(window.$(this), value);
        window.$(this).data('value', value);
        window.$(this).data('count', value);

        // Move the cursor to the end
        let range = document.createRange();
        let sel = window.getSelection();
        range.selectNodeContents(this);
        range.collapse(false); // Move to end
        sel!.removeAllRanges();
        sel!.addRange(range);

        // Calculate the enhancement cost
        let enhPrice = window.$(this).data('enhPrice');
        let enhPriceStep = window.$(this).data('enhPriceStep');
        // Cost grows as an arithmetic series: each level i (0-based) costs
        // enhPrice + i*enhPriceStep. The old closed form charged only ONE step
        // total beyond the base, capping the per-level increment after level 2.
        let enhCost = 0;
        for (let i = 0; i < value; i++) {
            enhCost += enhPrice + (i * enhPriceStep);
        }
        window.$(this).data('enhCost', enhCost);

        // Trigger any necessary cost update function
        (window.confirm as unknown as ConfirmSelf).getTotalCost();
    },


    // Helper function to prevent non-numeric input
    preventNonNumericInput: function preventNonNumericInput(e: JQuery.KeyDownEvent) {
        // Allow only numbers, backspace, delete, arrows, and enter - and Tab / Escape, or the
        // keyboard could neither leave the box nor close the dialog from it.
        if (
            (e.key >= "0" && e.key <= "9") ||
            ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Enter", "Tab", "Escape"].includes(e.key)
        ) {
            return;
        }
        e.preventDefault();
    },

    // Helper function to handle mouse wheel changes
    handleMouseWheel: function handleMouseWheel(this: HTMLElement, e: JQuery.TriggeredEvent) {
        e.preventDefault();
        let increment = ((e.originalEvent as WheelEvent).deltaY < 0) ? 1 : -1;
        let value = (window.confirm as unknown as ConfirmSelf).enhLevelShown(window.$(this)); //in LEVELS - min/max and the cost maths both are

        // Get the min and max limits
        let min = window.$(this).data('min');
        let max = (window.confirm as unknown as ConfirmSelf).enhRowMax(window.$(this)); //its limit - Expert Pilots also the flight's size

        // Adjust value based on scroll direction
        value += increment;

        // Enforce min/max
        if (value < min) value = min;
        if (value > max) value = max;

        let enhID = window.$(this).data("enhID");
        if (enhID && (enhID.startsWith("AMMO_") || enhID.startsWith("MINE_") || enhID.startsWith("SHELL_"))) {
            let ship = window.$(".confirmok").data("ship") || window.$(".confirmok").data("originalShipData");
            if (!ship) ship = window.gamedata.getShipByType(window.$(".confirmok").data("shipclass"));
            let maxFit = (window.confirm as unknown as ConfirmSelf).getMaxAmmoFit(ship, enhID);
            if (value > maxFit) value = Math.max(0, maxFit);
        }

        // Update the value and trigger the input change handler
        (window.confirm as unknown as ConfirmSelf).enhShowLevel(window.$(this), value);
        window.$(this).data('value', value);
        window.$(this).trigger('input'); // Simulate an input change
    },

    handleMouseWheelFighter: function handleMouseWheelFighter(this: HTMLElement, e: JQuery.TriggeredEvent) {
        e.preventDefault();
        e.stopPropagation();

        let $elem = window.$(this);
        let current = parseInt($elem.text()) || 0;
        let max = $elem.data("maxSize"); //(window.confirm as unknown as ConfirmSelf).addBuyFlightSizeRow
        let direction = ((e.originalEvent as WheelEvent).deltaY < 0) ? 'up' : 'down';

        if (direction === 'up') {
            if (current < max) {
                if (current < 6) {
                    current += 1;
                } else {
                    current += 3;
                }
                if (current > max) current = max;
            }
        } else {
            if (current > 6) {
                current -= 3;
            } else if (current > 1) {
                current -= 1;
            }
            if (current < 1) current = 1;
        }

        $elem.text(current);
        (window.confirm as unknown as ConfirmSelf).getTotalCost();
    },

    handleMouseWheelMissile: function (e: JQuery.TriggeredEvent) {
        e.preventDefault();
        e.stopPropagation();

        let $amt = window.$(this);
        let current = $amt.data('value');
        let min = $amt.data('min');
        let max = $amt.data('max');
        let dir = ((e.originalEvent as WheelEvent).deltaY < 0) ? +1 : -1;

        // adjust by 1 missile per wheel‑click
        current = current + dir;

        // clamp
        if (current < min) current = min;
        if (current > max) current = max;

        let missileType = $amt.data("firingMode");
        let ship = window.$(".confirmok").data("ship") || window.$(".confirmok").data("originalShipData");
        if (!ship) ship = window.gamedata.getShipByType(window.$(".confirmok").data("shipclass"));
        let maxFit = (window.confirm as unknown as ConfirmSelf).getMaxAmmoFit(ship, missileType);
        if (current > maxFit) current = Math.max(0, maxFit);

        // write both text & data
        $amt
            .text(current)
            .data('value', current);

        // recalc total cost / ammo
        (window.confirm as unknown as ConfirmSelf).getTotalCost();
    },

    // Helper function to handle input changes (edit mode)
    handleInputChangeEdit: function handleInputChangeEdit(this: HTMLElement, e: JQuery.TriggeredEvent) {
        let value = (window.confirm as unknown as ConfirmSelf).enhLevelShown(window.$(this)); //in LEVELS; identical to parseInt(text) unless stepped
        let oldCount = window.$(this).data('count');

        // Get the min and max limits
        let min = window.$(this).data('min');
        let max = (window.confirm as unknown as ConfirmSelf).enhRowMax(window.$(this)); //its limit - Expert Pilots also the flight's size

        // Enforce min/max
        if (value < min) value = min;
        if (value > max) value = max;

        let enhID = window.$(this).data("enhID");
        if (enhID && (enhID.startsWith("AMMO_") || enhID.startsWith("MINE_") || enhID.startsWith("SHELL_"))) {
            let ship = window.$(".confirmok").data("ship") || window.$(".confirmok").data("originalShipData");
            if (!ship) ship = window.gamedata.getShipByType(window.$(".confirmok").data("shipclass"));
            let maxFit = (window.confirm as unknown as ConfirmSelf).getMaxAmmoFit(ship, enhID);
            if (value > maxFit) value = Math.max(0, maxFit);
        }
        if (value > 0 && (window.confirm as unknown as ConfirmSelf).officerBlocked(window.$(this))) value = 0; //D9: one officer per flight

        // Update displayed value
        (window.confirm as unknown as ConfirmSelf).enhShowLevel(window.$(this), value);
        window.$(this).data('value', value);
        window.$(this).data('count', value);

        // Move cursor to end
        let range = document.createRange();
        let sel = window.getSelection();
        range.selectNodeContents(this);
        range.collapse(false);
        sel!.removeAllRanges();
        sel!.addRange(range);

        let enhPrice = window.$(this).data('enhPrice');
        let enhPriceStep = window.$(this).data('enhPriceStep');

        // Compute old cost
        let oldCost = 0;
        for (let i = 0; i < oldCount; i++) {
            oldCost += enhPrice + (i * enhPriceStep);
        }

        // Compute new cost
        let newCost = 0;
        for (let i = 0; i < value; i++) {
            newCost += enhPrice + (i * enhPriceStep);
        }

        // Update cost data
        let totalEnhCost = (window.$(this).data('enhCost') || 0) - oldCost + newCost;
        window.$(this).data('enhCost', totalEnhCost);

        // Same logic for enhancement options, if applicable
        if (window.$(this).data("enhIsOption")) {
            let oldOptionCost = 0;
            let newOptionCost = 0;
            for (let i = 0; i < oldCount; i++) {
                oldOptionCost += enhPrice + (i * enhPriceStep);
            }
            for (let i = 0; i < value; i++) {
                newOptionCost += enhPrice + (i * enhPriceStep);
            }

            let totalOptionCost = (window.$(this).data('enhOptionCost') || 0) - oldOptionCost + newOptionCost;
            window.$(this).data('enhOptionCost', totalOptionCost);
        }

        (window.confirm as unknown as ConfirmSelf).getTotalCost();
    },


    /* The pre-edit state an edit dialog hands to its callback, for two jobs: restoring the
       row when the edits turn out to be unaffordable, and telling battleDamage what size
       the payload's ordinals were keyed by BEFORE the edit.

       ⭐ mine/flight/bulkBuy are carried for that second job. battleDamage.ordinalCount is
       asked the question, and it reads those three - a snapshot without them answers null
       for every unit, so a flight resized to 3 or a mine bulk cut from 10 to 5 would keep a
       payload addressing ordinals that no longer exist. */
    snapshotShip: function snapshotShip(ship: ShipBlueprint) {
        return {
            name: ship.name,
            pointCost: ship.pointCost,
            flightSize: ship.flightSize,
            /* ⚠️ Each ROW is copied too, not just the outer array. An enhancementOption is
               itself an array and the dialog writes the chosen count into its index 2 in
               place - so a shallow [...] snapshot shares those rows with the live ship and
               "restore what it was" would hand back the counts it was just changed to. */
            enhancementOptions: ship.enhancementOptions
                ? ship.enhancementOptions.map(function (option) {
                    return Array.isArray(option) ? option.slice() : option;
                })
                : [],
            pointCostEnh: ship.pointCostEnh,
            pointCostEnh2: ship.pointCostEnh2,
            /* The THIRD cost bucket and its rows (WEAPON_ENHANCEMENTS_PLAN.md D5). Snapshotted
               for the same reason as the two above - a cancelled or unaffordable edit has to put
               the row back exactly as it was, and per-system refits are points like any other.
               DEEP-copied row by row for exactly the reason spelled out for enhancementOptions:
               every write replaces a row in place. */
            pointCostSysEnh: ship.pointCostSysEnh,
            systemEnhancements: window.systemEnhancements
                ? window.systemEnhancements.clone(ship.systemEnhancements)
                : [],
            mine: ship.mine,
            flight: ship.flight,
            bulkBuy: ship.bulkBuy
        };
    },

    /* ── Buy / Edit / Bulk-Buy ship dialogs ───────────────────────────────────────────
       CREATE_GAME_GAMELOBBY_REDESIGN_PLAN.md §10 (Stage 9). showShipBuy (a new ship or flight),
       showShipEdit (a bought one, re-opened to edit OR to copy) and showBuyBulk (mines and OSATs:
       buy, edit and copy) are all built from ONE shell and ONE set of row builders below, so the
       sections, the totals and the cost plumbing are written once - this file has already carried
       a stale copy of a dialog that drifted from its twin.

       The window is a head, a scrolling body - the unit's name / flight size / quantity, a Base
       Hull line, then one accordion section per kind of purchase (Ammo & Ordnance, Enhancements,
       Options) - and a foot that never scrolls, holding the total over the buttons. That foot is
       the fix for the old dialog's buried total: every row used to be .prependTo()'d above it, so
       on a well-equipped ship the running cost scrolled out of sight while it was being changed.

       Accordion, not tabs (plan §10.2): each section's head carries a count + subtotal badge, so a
       closed section still says what is bought in it, and Base Hull + the section subtotals add up
       to the total shown.

       A dialog with BUY_FILTER_AT rows or more also gets a filter box, just above the sections
       (Stage 10, filterBuyRows) - it only ever HIDES rows, so what a hidden row holds is still
       bought and still counted.

       ⭐ The DOM gamelobby.js reads back is unchanged, and has to stay so:
         .selectAmount.shpenh<N>          one per enhancementOptions[N]; data count / enhCost / enhPrice
         .confirm .selectAmount           fighter missiles as well; data firingMode / value
         .fighterAmount                   the flight size, as its text
         .confirm .totalUnitCostAmount    ONE per dialog; data("value") is the ship dialog's total
         #bulkQuantity                    the bulk dialog's quantity, as .val()
         input[name=shipname]             the unit's name
         .confirmok                       data shipclass / ship / originalShipData; `this` in the callback
       getTotalCost / getTotalCostBulk work every figure out; paintBuySummary only shows them. */

    //Top to bottom. A section no row is filed into is never shown, so Officers appears only on a hull
    //that is offered one (OFFICERS_PLAN.md D10 - buySectionOf files every OFF_ row there).
    //Every section starts OPEN, however long (user, 2026-09-26 - plan §10.4's fold-past-8-rows default
    //was dropped): the player folds one away by hand if they want it out of the road.
    //`word` is what the filter box's placeholder calls the section: "Filter ammo, enhancements, options…".
    //`icon`: the head shows an icon after its title. WHICH image is (window.confirm as unknown as ConfirmSelf).css's business - each
    //section's .buySectionIcon is masked with img/Ordnance.png, Enhancements.png or Options.png and
    //tinted to the section's colour (SHIP_ENHANCEMENTS_PLAN.md §5). Officers has none yet: it waits for
    //the art (img/Officers.png, OFFICERS_PLAN.md §4.7) and keeps the default blue meanwhile.
    //`chip` is the section's filter-chip label (OFFICERS_PLAN.md D13) - shorter than its title for Ammo.
    BUY_SECTIONS: [
        { key: 'ammo', title: 'Ammo &amp; Ordnance', word: 'ammo', chip: 'Ordnance', icon: true },
        { key: 'enhancements', title: 'Enhancements', word: 'enhancements', chip: 'Enhancements', icon: true },
        { key: 'options', title: 'Options', word: 'options', chip: 'Options', icon: true },
        { key: 'officers', title: 'Officers', word: 'officers', chip: 'Officers', icon: false }
    ],

    //The filter box shows from this many rows (in all sections together). A mine's three to seven
    //rows or a flight's four read at a glance; nearly every ship has eight or more (median ten).
    BUY_FILTER_AT: 8,

    //An ammunition row names its magazine in a tag - "(AMMO) Basic Missile", "(HEAVY AMMO) Flash
    //Shell" (each ammo class's enhancementDescription). The server files these as ENHANCEMENTS
    //(enhIsOption false), so the tag is what sorts them.
    BUY_AMMO_TAG: /\(((?:HEAVY |MEDIUM |LIGHT )?AMMO)\)/i,

    //Extra shots for a fighter's gun: options by the server's flag, ammunition by what they are.
    BUY_AMMO_IDS: ['EXT_AMMO', 'EXT_HAMMO'],

    buySectionOf: function buySectionOf(enhancement: EnhancementOption) {
        //OFFICERS_PLAN.md D10 - the reserved section; an OFF_ id is an officer whatever else it says
        if (window.officers && window.officers.isOfficerId(enhancement[0])) return 'officers';
        if ((window.confirm as unknown as ConfirmSelf).BUY_AMMO_TAG.test(enhancement[1]) || (window.confirm as unknown as ConfirmSelf).BUY_AMMO_IDS.indexOf(enhancement[0]) !== -1) {
            return 'ammo';
        }
        return enhancement[6] ? 'options' : 'enhancements';
    },

    /* A row's title. The section already says what kind of row it is, so the old coloured "(OPTION)"
       and "(AMMO)" prefixes are gone (plan §10.5: one colour for every row). Only a magazine SIZE is
       still worth saying, since one ship can carry shells of several:
       "(HEAVY AMMO) Basic Shell" -> "Heavy Ammo — Basic Shell", "(AMMO) Basic Missile" -> "Basic Missile". */
    buyRowTitle: function buyRowTitle(enhName: string) {
        let name = String(enhName);
        let tag = (window.confirm as unknown as ConfirmSelf).BUY_AMMO_TAG.exec(name);
        if (!tag) return name;

        let rest = (name.slice(0, tag.index) + name.slice(tag.index + tag[0].length)).trim();
        if ((tag[1] as string).toUpperCase() === 'AMMO') return rest; // the pattern's one group always matches

        let size = (tag[1] as string).toLowerCase().replace(/\b[a-z]/g, function (c: string) { return c.toUpperCase(); });
        return size + ' &mdash; ' + rest;
    },

    /* The order rows are listed in, within each section: alphabetical (user, 2026-10-04), except that
       sized ammunition goes by magazine size first - every Light shell, then every Medium, then every
       Heavy, each alphabetical (the Grome railgun shells). Unsized ordnance comes before them.
       Returns the enhancementOptions INDICES in that order. Only the DOM order changes: each row keeps
       its .shpenh<index> class, which is all (window.confirm as unknown as ConfirmSelf).getTotalCost and gamelobby.js read back by. */
    BUY_SIZE_RANK: { 'LIGHT AMMO': 1, 'MEDIUM AMMO': 2, 'HEAVY AMMO': 3 } as Record<string, number>,

    buyRowSortKey: function buyRowSortKey(enhName: string) {
        let name = String(enhName);
        let tag = (window.confirm as unknown as ConfirmSelf).BUY_AMMO_TAG.exec(name);
        if (!tag) return { rank: 0, name: name };
        let rest = (name.slice(0, tag.index) + name.slice(tag.index + tag[0].length)).trim();
        return { rank: (window.confirm as unknown as ConfirmSelf).BUY_SIZE_RANK[(tag[1] as string).toUpperCase()] || 0, name: rest };
    },

    compareBuyRowNames: function compareBuyRowNames(nameA: string, nameB: string) {
        let a = (window.confirm as unknown as ConfirmSelf).buyRowSortKey(nameA), b = (window.confirm as unknown as ConfirmSelf).buyRowSortKey(nameB);
        if (a.rank !== b.rank) return a.rank - b.rank;
        return a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true });
    },

    buyRowOrder: function buyRowOrder(enhancementOptions: EnhancementOption[]) {
        let indices: string[] = [];
        for (let i in enhancementOptions) indices.push(i);
        return indices.sort(function (a, b) {
            return (window.confirm as unknown as ConfirmSelf).compareBuyRowNames(itemAt(enhancementOptions, a)[1], itemAt(enhancementOptions, b)[1])
                || (Number(a) - Number(b));
        });
    },

    escapeBuyText: function escapeBuyText(value?: unknown) {
        return String(value === undefined || value === null ? '' : value)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    },

    //"25 pts"; "0.5 pts" (MINE_DMG is priced in halves); a real minus sign on a saving ("−15 pts").
    formatBuyPts: function formatBuyPts(value: number | string | undefined) {
        let n = Math.round((Number(value) || 0) * 100) / 100;
        return (n < 0 ? '−' + Math.abs(n) : String(n)) + ' pts';
    },

    /* The window, empty: head, body (unit block, Base Hull line, the sections) and foot (totals
       over the buttons). opts: title, okLabel, bulk - the bulk dialog shows a Per Unit figure
       beside its total. Cancel, the close box and Escape all just remove it, as Cancel always did. */
    buyDialogShell: function buyDialogShell(ship: ShipBlueprint, opts: { title: string; okLabel: string; bulk?: boolean }) {
        let esc = (window.confirm as unknown as ConfirmSelf).escapeBuyText;

        let sub = [esc(ship.shipClass)];
        if (ship.faction) sub.push(esc(ship.faction));
        if (parseInt(ship.isd, 10) > 0) sub.push('ISD&nbsp;' + parseInt(ship.isd, 10)); //never wrapped apart

        let sections = (window.confirm as unknown as ConfirmSelf).BUY_SECTIONS.map(function (section) {
            return '<section class="buySection" data-section="' + section.key + '" hidden>'
                + '<button type="button" class="buySectionHead" aria-expanded="true" aria-controls="buySection-' + section.key + '">'
                + '<span class="buyDisclosure" aria-hidden="true"></span>'
                + '<span class="buySectionTitle">' + section.title + '</span>'
                + (section.icon ? '<span class="buySectionIcon" aria-hidden="true"></span>' : '')
                + '<span class="buySectionBadge"></span>'
                + '</button>'
                + '<div class="buySectionBody" id="buySection-' + section.key + '"></div>'
                + '</section>';
        }).join('');

        //Filter chips (D13): All, then one per section in BUY_SECTIONS order. Each starts hidden;
        //addBuyChips shows the ones whose section got rows. data-section is what colours a chip.
        let chips = '<div class="buyChips" role="toolbar" aria-label="Show sections" hidden>'
            + '<button type="button" class="buyChip" data-chip="all" aria-pressed="true">All</button>'
            + (window.confirm as unknown as ConfirmSelf).BUY_SECTIONS.map(function (section) {
                return '<button type="button" class="buyChip" data-section="' + section.key + '" aria-pressed="false" hidden>'
                    + section.chip + '</button>';
            }).join('')
            + '</div>';

        let total = function (label: string, modifier: string, amountClass: string) {
            return '<span class="buyDialogTotal' + modifier + '">'
                + '<span class="buyDialogTotalLabel">' + label + '</span>'
                + '<span class="buyDialogTotalValue"><span class="' + amountClass + '">0</span> pts</span>'
                + '</span>';
        };

        //ONE .totalUnitCostAmount per dialog - the figure the fleet is charged. The bulk dialog's
        //per-unit figure deliberately does not carry that class.
        let totals = opts.bulk
            ? total('Per unit', ' buyDialogTotal--unit', 'costPerUnitSpan')
                + total('Total cost', '', 'totalUnitCostAmount totalBulkCostAmount')
            : total('Total cost', '', 'totalUnitCostAmount');

        let e = window.$('<div class="confirm buyDialog">'
            + '<div class="buyDialogFrame" role="dialog" aria-labelledby="buyDialogTitle">'
            + '<div class="buyDialogHead">'
            + '<div class="buyDialogHeading">'
            + '<div class="buyDialogTitle" id="buyDialogTitle">' + opts.title + '</div>'
            //+ '<div class="buyDialogSub">' + sub.join(' &middot; ') + '</div>'
            + '</div>'
            + '<button type="button" class="buyDialogClose" aria-label="Close">&times;</button>'
            + '</div>'
            + '<div class="buyDialogBody">'
            + '<div class="buyDialogUnit"></div>'
            //+ '<div class="buyDialogBase"><span class="buyDialogBaseLabel"></span><span class="buyDialogBaseCost"></span></div>'
            //+ '<div class="buyDialogFilter" hidden>'
            //+ '<input type="search" class="buyFilterInput" aria-label="Filter the rows below" autocomplete="off" spellcheck="false" enterkeyhint="next">'
            //+ '</div>'
            + chips
            + '<div class="buyDialogSections">' + sections + '</div>'
            + '<p class="buyFilterEmpty" hidden>Nothing here matches <q></q>.</p>'
            + '</div>'
            + '<div class="buyDialogFoot">'
            + '<div class="buyDialogTotals">' + totals + '</div>'
            + '<div class="ui">'
            //Bottom left (user, 2026-10-27 - it was a lobby link). docViewer.js opens the DATA ARCHIVE from
            //data-fvdoc, OVER this dialog: nothing here closes, so the purchase carries on once it is shut.
            + '<button type="button" class="buyDialogDocs" data-fvdoc="ammo" title="Ship Options: ammo, enhancements and officers">Ship Options</button>'
            + '<button type="button" class="confirmok">' + opts.okLabel + '</button>'
            + '<button type="button" class="confirmcancel">Cancel</button>'
            + '</div>'
            + '</div>'
            + '</div>'
            + '</div>');

        let cancel = function () {
            e.remove(); // ts-client-fixes: this dialog only (legacy removed every .confirm, e.g. the error its own callback had just put up)
        };
        window.$(".confirmcancel", e).on("click", cancel);
        window.$(".buyDialogClose", e).on("click", cancel);
        e.on("keydown", function (ev) {
            if (ev.key !== "Escape") return;
            //an open "?" window closes first - the dialog only from the next Escape
            let help = window.$('.buyHelp[aria-expanded="true"]', e)[0];
            if (help) {
                (window.confirm as unknown as ConfirmSelf).closeBuyHelp(e);
                help.focus();
            } else {
                cancel();
            }
        });

        //The "?" after a row's name (addBuyHelp): one help window open at a time; a click anywhere
        //else in the dialog closes it, as on the Create Game page's Scenario cards.
        e.on("click", ".buyHelp", function (this: HTMLElement) {
            let wasOpen = this.getAttribute("aria-expanded") === "true";
            (window.confirm as unknown as ConfirmSelf).closeBuyHelp(e);
            if (!wasOpen) (window.confirm as unknown as ConfirmSelf).openBuyHelp(this);
        });
        e.on("click", function (ev) {
            if (!window.$(ev.target).closest(".buyHelp, .buyHelpBubble").length) (window.confirm as unknown as ConfirmSelf).closeBuyHelp(e);
        });
        //Namespaced and replaced on every open, so dialogs opened one after another bind it once.
        window.$(window).off("resize.buyHelp").on("resize.buyHelp", function () {
            let help = window.$('.confirm.buyDialog .buyHelp[aria-expanded="true"]')[0];
            if (help) (window.confirm as unknown as ConfirmSelf).positionBuyHelp(help);
        });

        //Any number open at once - this is not a tab switch, just a way to fold away what is not
        //being changed.
        e.on("click", ".buySectionHead", function (this: HTMLElement) {
            let section = window.$(this).closest(".buySection");
            (window.confirm as unknown as ConfirmSelf).setBuySectionOpen(section, window.$(this).attr("aria-expanded") !== "true");
        });

        return e;
    },

    buySectionBody: function buySectionBody(e: JQuery<HTMLElement>, key: string) {
        return window.$('.buySection[data-section="' + key + '"] .buySectionBody', e);
    },

    setBuySectionOpen: function setBuySectionOpen(section: JQuery<HTMLElement>, open?: boolean) {
        window.$(".buySectionHead", section).attr("aria-expanded", open ? "true" : "false");
        window.$(".buySectionBody", section).prop("hidden", !open);
    },

    /* One row: name over a price note | the row's cost | − value +. The cost sits LEFT of the
       spinner (user, 2026-09-26), so the spinners and dropdowns keep one right edge down the whole
       window. The value box keeps the .selectAmount class every spinner handler and gamelobby.js
       reader looks for. */
    buyRow: function buyRow(nameHtml: string, noteHtml?: string) {
        return window.$('<div class="buyRow">'
            + '<span class="selectText">'
            + '<span class="buyRowName">' + nameHtml + '</span>'
            + '<span class="buyRowNote">' + (noteHtml || '') + '</span>'
            + '</span>'
            + '<span class="buyRowCost"></span>'
            + '<span class="buyRowQty">'
            + '<button type="button" class="minusButton" aria-label="Decrease">&minus;</button>'
            + '<span class="selectAmount"></span>'
            + '<button type="button" class="plusButton" aria-label="Increase">+</button>'
            + '</span>'
            + '</div>');
    },

    /* A "?" straight after the row's name, opening a short line on what it does (buyHelp.textOf -
       an officer's is his registry summary); no text, no "?". Added once the row's name is final:
       applyEnhancementChoiceWidget rewrites it. The button's only text is the "?" glyph, which
       buySearchText reads as a space, so the filter box still matches the name alone. The window
       goes beside the sections, not in the row: a section clips whatever overflows it ((window.confirm as unknown as ConfirmSelf).css
       .buySection), and a one-row section would hide it whole. Its data-section gives it the
       section's colours there. `item` is in the dialog already. */
    buyHelpCount: 0,

    addBuyHelp: function addBuyHelp(item: JQuery<HTMLElement>, enhID: string) {
        let text = window.buyHelp ? window.buyHelp.textOf(enhID) : '';
        if (!text) return;

        let id = 'buyHelp' + (++(window.confirm as unknown as ConfirmSelf).buyHelpCount);
        let name = window.$(".buyRowName", item);
        window.$('<button type="button" class="buyHelp" aria-expanded="false"><span aria-hidden="true">?</span></button>')
            .attr({ 'aria-controls': id, 'aria-label': 'About ' + name.text() })
            .appendTo(name);
        window.$('<div class="buyHelpBubble" hidden></div>')
            .attr({ id: id, 'data-section': item.closest(".buySection").attr("data-section") })
            .text(text)
            .appendTo(item.closest(".buyDialogSections"));
    },

    openBuyHelp: function openBuyHelp(button: HTMLElement) {
        button.setAttribute("aria-expanded", "true");
        document.getElementById((button.getAttribute("aria-controls")) as string)!.hidden = false; // the button's own bubble (addBuyHelp)
        (window.confirm as unknown as ConfirmSelf).positionBuyHelp(button);
    },

    closeBuyHelp: function closeBuyHelp(e: JQuery<HTMLElement>) {
        window.$('.buyHelp[aria-expanded="true"]', e).each(function () {
            this.setAttribute("aria-expanded", "false");
            document.getElementById((this.getAttribute("aria-controls")) as string)!.hidden = true;
        });
    },

    /* Under the "?", arrow pointing at it, slid left as far as it must to stay within the row
       (createGame.positionHelp's placing). It goes ABOVE instead when the scrolling body has more
       room there - the last rows' windows would otherwise open below everything shown, and the
       Officers section, whose lines are the longest, is the last one. Either way the body then
       scrolls just enough to show it all, if it can. Offsets are from .buyDialogSections, the
       window's parent, which scrolls with the rows. */
    positionBuyHelp: function positionBuyHelp(button: HTMLElement) {
        let bubble = document.getElementById(button.getAttribute("aria-controls") as string) as HTMLElement; // the button's own bubble (addBuyHelp)
        let box = (bubble.parentNode as HTMLElement).getBoundingClientRect();
        let row = (button.closest(".buyRow") as HTMLElement).getBoundingClientRect();
        let glyph = (button.querySelector("[aria-hidden]") as HTMLElement).getBoundingClientRect();
        let centre = glyph.left + glyph.width / 2 - box.left;
        let minLeft = row.left - box.left;
        let maxLeft = Math.max(minLeft, row.right - box.left - bubble.offsetWidth);
        let left = Math.min(Math.max(minLeft, centre - 16), maxLeft);

        let body = (button.closest(".buyDialogBody") as HTMLElement).getBoundingClientRect();
        let roomBelow = body.bottom - glyph.bottom - 9;
        let roomAbove = glyph.top - body.top - 9;
        let above = bubble.offsetHeight > roomBelow && roomAbove > roomBelow;

        bubble.classList.toggle("is-above", above);
        bubble.style.left = left + "px";
        bubble.style.top = (above ? glyph.top - box.top - 9 - bubble.offsetHeight : glyph.bottom - box.top + 9) + "px";
        bubble.style.setProperty("--buy-help-arrow", (centre - left) + "px");
        bubble.scrollIntoView({ block: "nearest" });
    },

    /* "G'Quan Heavy Cruiser #3": the class and the next number no unit on the page already carries
       - a name cannot be repeated. */
    defaultShipName: function defaultShipName(ship: Ship) {
        let nameNumber = window.gamedata.lastShipNumber + 1;
        let isTaken = function (name: string) {
            for (const ship of Object.values(window.gamedata.ships || [])) {
                if (ship.name == name) return true;
            }
            return false;
        };
        while (isTaken(ship.shipClass + ' #' + nameNumber)) {
            nameNumber++;
        }
        window.gamedata.lastShipNumber = nameNumber;
        return ship.shipClass + ' #' + nameNumber;
    },

    //Set with .val(), never concatenated in: a player-typed name is not markup.
    addBuyNameRow: function addBuyNameRow(e: JQuery<HTMLElement>, name: string) {
        window.$('<div class="buyNameRow">'
            + '<label class="buyFieldLabel" for="buyShipName">Enter Name</label>'
            + '<input type="text" id="buyShipName" name="shipname" autocomplete="off" spellcheck="false">'
            + '</div>')
            .appendTo(window.$(".buyDialogUnit", e))
            .find("input").val(name);
    },

    //A flight's largest size: its design's own, else 9 - or 12 for a nimble fighter.
    maxFlightSizeOf: function maxFlightSizeOf(ship: ShipBlueprint) {
        if (ship.maxFlightSize != 0) return ship.maxFlightSize;
        return (ship.jinkinglimit > 9) ? 12 : 9;
    },

    /* The flight-size spinner (1-6, then in threes). perCraft is what getTotalCost prices the flight
       from; the maximum rides on the value box itself, where the three size handlers read it. */
    addBuyFlightSizeRow: function addBuyFlightSizeRow(e: JQuery<HTMLElement>, ship: ShipBlueprint, size: number, perCraft: number) {
        let item = (window.confirm as unknown as ConfirmSelf).buyRow('Flight size', 'All fighters in the flight are outfitted alike.');
        item.addClass("fighterSelectItem");

        let amount = window.$(".selectAmount", item).removeClass("selectAmount").addClass("fighterAmount");
        amount.text(size);
        amount.data("pV", perCraft);
        amount.data("maxSize", (window.confirm as unknown as ConfirmSelf).maxFlightSizeOf(ship));
        amount.on("wheel", (window.confirm as unknown as ConfirmSelf).handleMouseWheelFighter);

        window.$(".plusButton", item).on("click", (window.confirm as unknown as ConfirmSelf).increaseFlightSize);
        window.$(".minusButton", item).on("click", (window.confirm as unknown as ConfirmSelf).decreaseFlightSize);

        item.appendTo(window.$(".buyDialogUnit", e));
    },

    /* The bulk quantity: typed, wheeled or stepped, never below 1. A text box rather than
       type=number - the browser's own spinner is drawn in its own colours, white on this window. */
    addBuyQuantityRow: function addBuyQuantityRow(e: JQuery<HTMLElement>, quantity: number) {
        let item = (window.confirm as unknown as ConfirmSelf).buyRow('<label for="bulkQuantity">Quantity</label>',
            'Enhancements apply to every unit in this purchase.');
        item.addClass("buyQtyRow");

        let input = window.$('<input type="text" id="bulkQuantity" inputmode="numeric" pattern="[0-9]*" autocomplete="off">');
        input.val(quantity);
        window.$(".selectAmount", item).replaceWith(input);

        let current = function () {
            return parseInt(input.val(), 10) || 1;
        };
        let set = function (value: number) {
            input.val(Math.max(1, value));
            (window.confirm as unknown as ConfirmSelf).getTotalCost();
        };

        window.$(".plusButton", item).on("click", function (ev) {
            ev.stopPropagation();
            set(current() + 1);
        });
        window.$(".minusButton", item).on("click", function (ev) {
            ev.stopPropagation();
            set(current() - 1);
        });
        input.on("wheel", function (ev) {
            ev.preventDefault();
            set(current() + (((ev.originalEvent as WheelEvent).deltaY < 0) ? 1 : -1));
        });
        //Digits only while typing; an emptied box is left alone until the player moves on.
        input.on("input", function () {
            let digits = (input.val() as string).replace(/[^0-9]/g, ''); // TYPE-ODDITY: a text input's .val() is a string (typed string | number | string[] | undefined)
            if (digits !== input.val()) input.val(digits);
            (window.confirm as unknown as ConfirmSelf).getTotalCost();
        });
        input.on("change", function () {
            set(current());
        });

        item.appendTo(window.$(".buyDialogUnit", e));
    },

    /* The bare hull the totals are priced from. It rides on the dialog's own total as
       data("baseCost") - getTotalCost used to fish it off a hidden page template instead. */
    setBuyBase: function setBuyBase(e: JQuery<HTMLElement>, ship: ShipBlueprint, baseCost: number, perUnit?: boolean) {
        window.$(".buyDialogBase", e).data("shipClass", ship.shipClass).data("perUnit", Boolean(perUnit));

        let total = window.$(".totalUnitCostAmount", e);
        total.data("baseCost", baseCost);
        total.data("value", baseCost);
        total.text(baseCost);

        window.$(".costPerUnitSpan", e).data("value", baseCost).text(baseCost);
    },

    /* One row per ship.enhancementOptions entry, filed into its section. `seed` starts each row from
       the count the unit already carries (an edit or a copy) rather than from zero; `onInput` is the
       typing handler - the edit one adjusts by the DELTA from that seeded count, the buy one
       recomputes from zero. */
    addBuyEnhancementRows: function addBuyEnhancementRows(e: JQuery<HTMLElement>, ship: ShipBlueprint, seed: boolean, onInput: (this: HTMLElement, e: JQuery.TriggeredEvent) => void) {
        //OFFICERS_PLAN.md Stage 33: a blueprint's Expert Evangelist priced off the fleet it is about to join (his static price is 0)
        if (window.officers && typeof window.officers.priceBlueprint === 'function') window.officers.priceBlueprint(ship);
        //Listed alphabetically within each section (buyRowOrder); i is still the option's own index.
        let order = (window.confirm as unknown as ConfirmSelf).buyRowOrder(ship.enhancementOptions);
        for (const i of order) { //was a counted loop over order (an array, no holes; n not used otherwise)
            //enhancementOption: ID, readableName, numberTaken, limit, price, priceStep, isOption[, choices]
            let enhancement = itemAt(ship.enhancementOptions, i);
            let enhID = enhancement[0];
            let enhLimit = enhancement[3];
            let enhPrice = enhancement[4];
            let enhPriceStep = enhancement[5];
            let enhIsOption = enhancement[6];
            let section = (window.confirm as unknown as ConfirmSelf).buySectionOf(enhancement);

            //numberTaken is in LEVELS, which is what every spinner, limit and cost sum here works in.
            let enhCount = seed ? (parseInt(enhancement[2], 10) || 0) : 0;
            /* OFFICERS_PLAN.md Stage 38: a COPY - a unit not yet in the fleet - brings no officer its fleet has no room for (perFleet / notWith):
               the row starts at 0 (and is not shown). An EDITED unit is in the fleet: its officer stays as bought, shown, for the player to keep
               or take off (a saved fleet past a limit - the Fleet Check says so). */
            if (enhCount > 0 && window.officers && window.officers.isOfficerId(enhID) && window.officers.lobbyFleet().indexOf(ship) === -1
                && window.officers.fleetBlock(ship, enhID)) enhCount = 0;

            //The arithmetic series doOnPlusEnhancement / handleInputChange* maintain: level i
            //(0-based) costs enhPrice + i*enhPriceStep. Seeded so their running delta starts right.
            let initialEnhCost = 0;
            for (let level = 0; level < enhCount; level++) {
                initialEnhCost += enhPrice + (level * enhPriceStep);
            }

            let item = (window.confirm as unknown as ConfirmSelf).buyRow((window.confirm as unknown as ConfirmSelf).buyRowTitle(enhancement[1]), '');
            let selectAmountItem = window.$(".selectAmount", item);

            selectAmountItem.attr("contenteditable", "true");
            selectAmountItem.addClass("shpenh" + i);
            selectAmountItem.data('enhID', enhID);
            selectAmountItem.data('count', enhCount);
            selectAmountItem.data('enhCost', initialEnhCost);
            if (enhIsOption) {
                selectAmountItem.data('enhOptionCost', initialEnhCost);
                selectAmountItem.data('enhIsOption', true);
            }
            selectAmountItem.data('min', 0);
            selectAmountItem.data('max', enhLimit);
            selectAmountItem.data('enhPrice', enhPrice);
            selectAmountItem.data('enhPriceStep', enhPriceStep);
            //a fighter officer's per-craft part (the Missileer's missiles) and the flight size his price is
            //for, for enhRowCost - 0 and 6 otherwise
            selectAmountItem.data('perCraftExtra', window.officers ? window.officers.perCraftExtra(ship, enhID) : 0);
            selectAmountItem.data('standardFlight', window.officers ? window.officers.standardFlight(ship) : 6);
            //a ship officer already placed in a weapon (the Matter Weapons Expert, OFFICERS_PLAN.md Stage 8): why he
            //may not be bought here too, or null - read by officerBlocked, shown by addOfficerLimitNote
            selectAmountItem.data('officerBlock', (window.officers && !enhCount) ? window.officers.shipLevelBlock(ship, enhID) : null);
            //OFFICERS_PLAN.md Stage 38: the unit whose fleet rules and grants the row answers to, while it has any (officerBlocked, clampGrantedRows)
            selectAmountItem.data('dialogRules', (window.officers && window.officers.isOfficerId(enhID) && (ship.officerFleet || ship.officerGrants)) ? ship : null);
            //Marked before the box is first written: a stepped enhancement shows the quantity its
            //level buys (and cannot be typed into); step 1 - every one but Extra Tendrils - leaves
            //the row as it was.
            let enhStep = (window.confirm as unknown as ConfirmSelf).applyEnhancementStep(selectAmountItem, enhID);
            (window.confirm as unknown as ConfirmSelf).enhShowLevel(selectAmountItem, enhCount);

            //Free typing and the mouse wheel in the value box - DK 12.5.25
            selectAmountItem.on("focus", (window.confirm as unknown as ConfirmSelf).selectAllTextOnFocus);
            selectAmountItem.on("input", onInput);
            selectAmountItem.on("keydown", (window.confirm as unknown as ConfirmSelf).preventNonNumericInput);
            selectAmountItem.on("wheel", (window.confirm as unknown as ConfirmSelf).handleMouseWheel);

            let officerNote = window.officers ? window.officers.priceNote(ship, enhancement) : null;
            window.$(".buyRowNote", item).html(officerNote !== null ? officerNote
                : (window.confirm as unknown as ConfirmSelf).enhancementPriceNote(enhLimit, enhPrice, enhPriceStep, enhStep, section === 'ammo'));
            //OFFICERS_PLAN.md Stage 29: what the note was written from, so paintOrdnanceNote can write it again with another limit
            if (officerNote === null) selectAmountItem.data('noteArgs', [enhPrice, enhPriceStep, enhStep, section === 'ammo']);

            window.$(".plusButton", item).data("enhNo", i).on("click", (window.confirm as unknown as ConfirmSelf).doOnPlusEnhancement);
            window.$(".minusButton", item).data("enhNo", i).on("click", (window.confirm as unknown as ConfirmSelf).doOnMinusEnhancement);

            item.appendTo((window.confirm as unknown as ConfirmSelf).buySectionBody(e, section));
            //the Ramming Prow, where ramming is not allowed: not shown - unless the unit already carries one, to be taken off
            if (enhID === 'RAM_PROW' && !enhCount && window.lobbyEnhancements && !window.lobbyEnhancements.ramProwAllowed((window.confirm as unknown as ConfirmSelf).dialogTeam(ship))) item.addClass("is-unavailable");

            //a choice-valued option (Chameleon disguise) swaps the spinner for a dropdown; no-op otherwise
            (window.confirm as unknown as ConfirmSelf).applyEnhancementChoiceWidget(item, enhancement);
            (window.confirm as unknown as ConfirmSelf).addBuyHelp(item, enhID);
        }
        if (ship.officerFleet || ship.officerGrants) (window.confirm as unknown as ConfirmSelf).refreshOfficerRows(e); //Stage 38: rows nobody may take now, hidden before the sections are counted
        (window.confirm as unknown as ConfirmSelf).addOfficerLimitNote(e, ship);
    },

    /* D9: a flight carries ONE officer in total. Its Officers section says so up front, and a second one
       is refused (officerBlocked) with that line flashing - a passive notice, never a dialog
       (feedback_passive_notices). A ship may carry one of each, so it gets no line. The server does not
       trust the dialog: Officers::pickPosts serves only the first officer row on a flight.
       Stage 27: a breaching pod flight may carry Breaching Experts and Expert Troop Leaders together, one to a pod - its line says so. */
    OFFICER_LIMIT_NOTE: 'A flight may carry only one officer type.',
    OFFICER_MIX_NOTE: 'A flight may carry only one officer type - except Breaching Experts and Troop Leaders, one to a pod.',

    addOfficerLimitNote: function addOfficerLimitNote(e: JQuery<HTMLElement>, ship?: ShipBlueprint) {
        if (!ship) return;
        let body = (window.confirm as unknown as ConfirmSelf).buySectionBody(e, 'officers');
        if (!window.$(".buyRow", body).length) return;
        if (ship.flight) {
            let mixable = window.officers && window.$(".selectAmount", body).filter(function () {
                let officer = window.officers.get(window.$(this).data("enhID"));
                return Boolean(officer && officer.mixesWith);
            }).length > 1;
            window.$('<p class="buySectionNote buyOfficerNote"></p>').text(mixable ? (window.confirm as unknown as ConfirmSelf).OFFICER_MIX_NOTE : (window.confirm as unknown as ConfirmSelf).OFFICER_LIMIT_NOTE).prependTo(body);
            return;
        }
        //a ship: one line per officer row refused because he is placed in a weapon already (officerBlock)
        window.$(".selectAmount", body).each(function () {
            let reason = window.$(this).data("officerBlock");
            if (reason) window.$('<p class="buySectionNote buyOfficerNote"></p>').text(reason).prependTo(body);
        });
    },

    /* Would raising this row's count put a SECOND officer on a flight? True for a fighter officer's row
       while another officer row of the same dialog is already bought - unless (Stage 27) the two share a
       flight one to a craft (`mixesWith`), whose limit is enhRowMax's. And on a ship, for an officer row
       carrying an officerBlock: he is placed in a weapon already (Stage 8, the Matter Weapons Expert). */
    officerBlocked: function officerBlocked(target: JQuery<HTMLElement>) {
        if (!window.officers) return false;
        let dialog = target.closest(".confirm");
        /* Stage 38: a ship officer the rows ticked beside him refuse - his faction's `notWith` on this unit, or one another officer grants
           while that one is unticked or has given what he frees (officers.dialogBlock). Said in a note of its own, flashed. */
        let ruled = target.data("dialogRules");
        let live = ruled ? window.officers.dialogBlock(ruled, target.data("enhID"), (window.confirm as unknown as ConfirmSelf).dialogRows(target)) : null;
        if (live) {
            let liveNote = window.$(".buyOfficerLive", dialog);
            if (!liveNote.length) liveNote = window.$('<p class="buySectionNote buyOfficerNote buyOfficerLive"></p>').prependTo((window.confirm as unknown as ConfirmSelf).buySectionBody(dialog, 'officers'));
            liveNote.text(live);
            liveNote.removeClass("is-flash");
            void firstElement(liveNote).offsetWidth;
            liveNote.addClass("is-flash");
            return true;
        }
        if (!target.data("officerBlock")) {
            if (!window.officers.isFighterOfficer(target.data("enhID"))) return false;
            let taken = window.$(".selectAmount", dialog).filter(function () {
                let other = window.$(this);
                return this !== target[0] && window.officers.isOfficerId(other.data("enhID")) && (other.data("count") || 0) > 0
                    && !window.officers.mixes(target.data("enhID"), other.data("enhID"));
            });
            if (!taken.length) return false;
        }
        let note = window.$(".buyOfficerNote", dialog);
        //restart the flash: drop the class, force a reflow, add it back
        note.removeClass("is-flash");
        if (note.length) void firstElement(note).offsetWidth;
        note.addClass("is-flash");
        return true;
    },

    /* A fighter flight's missiles, into Ammo & Ordnance - bought PER LAUNCHER, and every craft in the
       flight is loaded alike. `seed` starts from what the flight already carries (an edit). */
    addBuyMissileRows: function addBuyMissileRows(e: JQuery<HTMLElement>, ship: ShipBlueprint, seed?: boolean) {
        let missileOptions = (window.confirm as unknown as ConfirmSelf).getMissileOptions(ship);
        if (window.mathlib.arrayIsEmpty(missileOptions)) return;

        let body = (window.confirm as unknown as ConfirmSelf).buySectionBody(e, 'ammo');
        window.$('<p class="buySectionNote buyMissileNote">Missiles are bought <b>per missile launcher</b>.</p>').appendTo(body); //hidden under a Ramming Prow (applyRamProwOrdnance)

        //Alphabetical, like every other row (buyRowOrder); i is still the firing mode it buys for.
        let missileOrder = Object.keys(missileOptions).sort(function (a, b) {
            return (window.confirm as unknown as ConfirmSelf).compareBuyRowNames(itemAt(missileOptions, a)[0], itemAt(missileOptions, b)[0]);
        });
        for (const i of missileOrder) { //was a counted loop over the keys (an array, no holes; n not used otherwise)
            //[name, maximum over the flight, cost each, launcher count, amount carried]
            let missileOption = itemAt(missileOptions, i);
            let max = Math.round(missileOption[1] / 6 / (missileOption[3] / 6));
            let initial = seed ? (missileOption[4] || 0) : 0;

            let item = (window.confirm as unknown as ConfirmSelf).buyRow(missileOption[0], 'up to ' + max + ', ' + missileOption[2] + 'pts each');
            item.addClass("buyMissileRow"); //the section note above speaks for these rows (filterBuyRows)
            let selectAmountItem = window.$(".selectAmount", item);

            selectAmountItem.text(initial);
            selectAmountItem.addClass(i);
            selectAmountItem.data('value', initial);
            selectAmountItem.data('initialValue', initial); // store initial value for diff calculation
            selectAmountItem.data('min', 0);
            selectAmountItem.data('max', max);
            selectAmountItem.data('cost', missileOption[2]);
            selectAmountItem.data('launchers', (window.confirm as unknown as ConfirmSelf).getLaunchersPerFighter(ship) as number); // TYPE-ODDITY: undefined for a flight without craft (then .data() reads instead of writing)
            selectAmountItem.data("firingMode", i);
            selectAmountItem.on("wheel", (window.confirm as unknown as ConfirmSelf).handleMouseWheelMissile);

            //Bound per row. The old dialog bound these once, after its loop, so only the LAST
            //missile type's buttons and wheel did anything.
            window.$(".plusButton", item).data("firingMode", i).on("click", (window.confirm as unknown as ConfirmSelf).doOnPlusMissile);
            window.$(".minusButton", item).data("firingMode", i).on("click", (window.confirm as unknown as ConfirmSelf).doOnMinusMissile);

            item.appendTo(body);
            (window.confirm as unknown as ConfirmSelf).addBuyHelp(item, 'AMMO_' + i); //the firing mode is the missile class: FB, FY, LBT...
        }
    },

    /* Show the sections that were given rows - open, as buyDialogShell builds them; a section never
       starts folded (BUY_SECTIONS) - and the filter box, if there are enough rows to want one. */
    openBuySections: function openBuySections(e: JQuery<HTMLElement>) {
        let used = window.$(".buySection", e).filter(function () {
            return window.$(".buyRow", this).not(".is-unavailable").length > 0; //OFFICERS_PLAN.md Stage 38: a section of hidden rows only is not shown
        });

        used.prop("hidden", false);
        window.$(".buyDialogSections", e).prop("hidden", used.length === 0);

        (window.confirm as unknown as ConfirmSelf).addBuyFilter(e, used);
        (window.confirm as unknown as ConfirmSelf).addBuyChips(e, used);
    },

    /* The filter chips (OFFICERS_PLAN.md D13). One chip per section that got rows, plus All; no chip
       row at all with fewer than two sections, since a chip that filters down to the only section
       there is would do nothing.
       ⭐ A chip HIDES sections, it never empties one - the promise the text filter makes too: every
       row stays in the dialog, so the .shpenh<N> spinners, the totals and gamelobby.js's read-back
       all still see it, and a purchase made under one chip survives picking another. The choice
       lasts for this dialog only. If the text filter box ever returns, the two combine:
       filterBuyRows only walks the sections that are shown. */
    addBuyChips: function addBuyChips(e: JQuery<HTMLElement>, used: JQuery<HTMLElement>) {
        let chips = window.$(".buyChips", e);
        if (used.length < 2 || chips.data("ready")) return;
        chips.data("ready", true);

        used.each(function () {
            window.$('.buyChip[data-section="' + this.getAttribute("data-section") + '"]', chips).prop("hidden", false);
        });
        chips.prop("hidden", false);

        chips.on("click", ".buyChip", function (this: HTMLElement) {
            (window.confirm as unknown as ConfirmSelf).pickBuyChip(e, used, this.getAttribute("data-section")); //null for All
        });
    },

    //Show only the section `key` (null = all of them); a picked section is shown open.
    pickBuyChip: function pickBuyChip(e: JQuery<HTMLElement>, used: JQuery<HTMLElement>, key?: string | null) {
        window.$(".buyChip", e).each(function () {
            let picked = key ? this.getAttribute("data-section") === key : this.getAttribute("data-chip") === "all";
            this.setAttribute("aria-pressed", picked ? "true" : "false");
        });
        used.each(function () {
            let show = !key || this.getAttribute("data-section") === key;
            this.hidden = !show;
            if (show && key) (window.confirm as unknown as ConfirmSelf).setBuySectionOpen(window.$(this), true);
        });
    },

    /* The filter box (plan §10.2, Stage 10), for "I know the name of the one I want" - which a B5W
       player very often does. It sits just above the first section's head, under the Base Hull line
       (user, 2026-09-26 - built first above the body, at the top of the window). Its
       placeholder names the sections this unit actually has. */
    addBuyFilter: function addBuyFilter(e: JQuery<HTMLElement>, used: JQuery<HTMLElement>) {
        if (window.$(".buyRow", used).length < (window.confirm as unknown as ConfirmSelf).BUY_FILTER_AT) return;

        let words = used.map(function () {
            let key = this.getAttribute("data-section");
            return (window.confirm as unknown as ConfirmSelf).BUY_SECTIONS.filter(function (s) { return s.key === key; })[0]!.word; // every chip's data-section is a BUY_SECTIONS key
        }).get();

        let input = window.$(".buyFilterInput", e);
        input.attr("placeholder", "Filter " + words.join(", ") + "…");

        input.on("input", function () {
            (window.confirm as unknown as ConfirmSelf).filterBuyRows(e);
        });
        input.on("keydown", function (ev) {
            //Escape empties a filled box - it only closes the window from an empty one.
            if (ev.key === "Escape" && input.val() !== "") {
                ev.preventDefault();
                ev.stopPropagation();
                input.val("");
                (window.confirm as unknown as ConfirmSelf).filterBuyRows(e);
            } else if (ev.key === "Enter") {
                //On to the first row it leaves (as Enter in the Faction Picker's search picks the
                //first faction): its value box, its dropdown, or its + for a missile.
                ev.preventDefault();
                window.$(".buySection:not([hidden]) .buyRow:not(.is-filtered)", e).first()
                    .find('[contenteditable="true"], select, .plusButton').first().trigger("focus");
            }
        });

        window.$(".buyDialogFilter", e).prop("hidden", false);
    },

    //Lower case, accents off, and every run of punctuation one space: "K'Lan" and "Long-Range" are
    //found by "k lan" and "long range", and "Heavy Ammo — Basic Shell" by "heavy shell".
    buySearchText: function buySearchText(value?: string) {
        let text = String(value || '').toLowerCase();
        if (text.normalize) text = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        return text.replace(/[^a-z0-9]+/g, ' ').trim();
    },

    /* Every word typed must be in a row's name, in any order. A row that does not match is only
       hidden (.is-filtered): it stays in the dialog, so whatever it holds is still bought, counted
       and read back by gamelobby.js.

       While a filter is typed, every section with a match is shown OPEN - a match is never folded
       away, as in the Faction Picker's search - and a section with none collapses itself: folded,
       dimmed, its head disabled, its badge still saying what is bought in it. Emptying the box puts
       every section back as the player had it before typing. */
    filterBuyRows: function filterBuyRows(e: JQuery<HTMLElement>) {
        let query = String(window.$(".buyFilterInput", e).val() || '');
        let words = (window.confirm as unknown as ConfirmSelf).buySearchText(query).split(' ').filter(function (w) { return w !== ''; });
        let filtering = words.length > 0;
        let wasFiltering = e.hasClass("is-filtering");
        let anyShown = false;

        e.toggleClass("is-filtering", filtering);

        window.$(".buySection", e).filter(function () { return !this.hidden; }).each(function () {
            let section = window.$(this);
            let rows = window.$(".buyRow", this);

            rows.each(function () {
                let name = (window.confirm as unknown as ConfirmSelf).buySearchText(window.$(".buyRowName", this).text());
                window.$(this).toggleClass("is-filtered", !words.every(function (w) { return name.indexOf(w) !== -1; }));
            });
            let shown = rows.not(".is-filtered").not(".is-unavailable");
            anyShown = anyShown || shown.length > 0;

            //:last-child cannot skip a hidden row, so the last one SHOWN drops its rule by class.
            rows.removeClass("is-lastShown");
            shown.last().addClass("is-lastShown");
            //"Missiles are bought per missile launcher" goes with the missile rows (the officer limit
            //line goes with its section, so it is left alone).
            window.$(".buySectionNote", this).not(".buyOfficerNote").prop("hidden", shown.filter(".buyMissileRow").length === 0);

            if (filtering) {
                if (!wasFiltering) section.data("openBeforeFilter", window.$(".buySectionHead", this).attr("aria-expanded") === "true");
                (window.confirm as unknown as ConfirmSelf).setBuySectionOpen(section, shown.length > 0);
            } else if (wasFiltering) {
                (window.confirm as unknown as ConfirmSelf).setBuySectionOpen(section, section.data("openBeforeFilter") !== false);
            }
            window.$(".buySectionHead", this).prop("disabled", filtering && shown.length === 0);
            (window.confirm as unknown as ConfirmSelf).paintBuyBadge(section);
        });

        window.$(".buyFilterEmpty", e).prop("hidden", !filtering || anyShown).find("q").text(query.trim());
    },

    /* Paint what getTotalCost / getTotalCostBulk worked out: the Base Hull line, each row's cost and
       each section's count + subtotal. `base` is the hull figure they priced from, and `each` what an
       enhancement's per-craft cost is multiplied by (the flight size; 1 otherwise - enhRowCost, so a
       fighter officer is scaled by it instead), so Base Hull plus every subtotal is the total. The bulk
       dialog works per unit: there that sum is the Per Unit figure, and the total is it times the
       quantity. */
    paintBuySummary: function paintBuySummary(base: number, each: number) {
        let dialog = window.$(".confirm.buyDialog");
        if (!dialog.length) return;

        let baseLine = window.$(".buyDialogBase", dialog);
        let label = (window.confirm as unknown as ConfirmSelf).escapeBuyText(baseLine.data("shipClass"));
        let flightSize = window.$(".fighterAmount", dialog);
        if (flightSize.length) label = (parseInt(flightSize.text(), 10) || 1) + ' &times; ' + label;
        if (baseLine.data("perUnit")) label += ', each';
        window.$(".buyDialogBaseLabel", dialog).html('' + label);
        window.$(".buyDialogBaseCost", dialog).text((window.confirm as unknown as ConfirmSelf).formatBuyPts(base));

        window.$(".buySection", dialog).each(function () {
            let rows = window.$(".buyRow", this);
            let taken = 0;
            let subtotal = 0;

            rows.each(function () {
                let amount = window.$(".selectAmount", this);
                let isTaken = false;
                let cost = 0;

                if (typeof amount.data("enhPrice") !== 'undefined') {
                    isTaken = amount.data("count") > 0;
                    cost = (window.confirm as unknown as ConfirmSelf).enhRowCost(amount, each);
                } else if (typeof amount.data("firingMode") !== 'undefined') {
                    let value = amount.data("value") || 0;
                    isTaken = value > 0;
                    cost = value * (amount.data("cost") || 0) * (amount.data("launchers") || 0) * (window.confirm as unknown as ConfirmSelf).ordnanceSize(each);
                }

                if (isTaken) {
                    taken++;
                    subtotal += cost;
                }
                window.$(this).toggleClass("is-taken", isTaken);
                //the expert an Expert Political Officer brings reads "free" (OFFICERS_PLAN.md Stage 25), and so does an ammunition row whose
                //rounds an Expert Ballistic Officer makes free (Stage 29), and an Expert Quartermaster's free reactor, accelerator or rounds (Stage 30)
                let free = isTaken && cost === 0 && typeof amount.data("enhPrice") !== 'undefined' && ((window.confirm as unknown as ConfirmSelf).isFreeExpert(amount)
                    || (window.confirm as unknown as ConfirmSelf).ballisticSaved(amount) > 0 || (window.confirm as unknown as ConfirmSelf).isFreeQuartermasterRow(amount) || (window.confirm as unknown as ConfirmSelf).quartermasterSaved(amount) > 0);
                window.$(".buyRowCost", this)
                    .text(isTaken ? (free ? 'free' : (window.confirm as unknown as ConfirmSelf).formatBuyPts(cost)) : '')
                    .toggleClass("is-saving", isTaken && cost < 0);
            });

            window.$(this).data("taken", taken).data("subtotal", subtotal);
            (window.confirm as unknown as ConfirmSelf).paintBuyBadge(window.$(this));
        });
    },

    /* A section's badge: what is bought in it - "2 selected · 45 pts" - whenever anything is, filter
       or no filter; otherwise its row count, or while a filter is typed how many of its rows match. */
    paintBuyBadge: function paintBuyBadge(section: JQuery<HTMLElement>) {
        let rows = window.$(".buyRow", section).not(".is-unavailable"); //OFFICERS_PLAN.md Stage 38: a hidden officer row is not "available"
        let taken = section.data("taken") || 0;
        let text = rows.length + ' available';

        if (taken) {
            text = taken + ' selected · ' + (window.confirm as unknown as ConfirmSelf).formatBuyPts(section.data("subtotal"));
        } else if (section.closest(".buyDialog").hasClass("is-filtering")) {
            let shown = rows.not(".is-filtered").length;
            text = shown ? shown + ' of ' + rows.length + (shown === 1 ? ' matches' : ' match') : 'no match';
        }

        window.$(".buySectionBadge", section).text(text).toggleClass("is-taken", taken > 0);
    },

    /* Onto the page: priced, pinned, faded in. Shared by all three dialogs. */
    openBuyDialog: function openBuyDialog(e: JQuery<HTMLElement>) {
        e.appendTo("body");
        (window.confirm as unknown as ConfirmSelf).getTotalCost();
        (window.confirm as unknown as ConfirmSelf).anchorBuyDialog(e);
        e.fadeIn(250);
    },

    /* The window opens CENTRED, as every .confirm does - then its top is pinned where centring put it
       (.is-anchored + --buy-top), so folding a section or filtering only moves the BOTTOM edge up
       (user, 2026-09-26: centred, the whole window slid down to re-centre on every fold). It opens at
       its tallest - every section open, nothing filtered - so it never needs to grow below that.

       Measured in the containing block's own terms - the used `top` (50% of it) less half the border
       box - so page scroll and a phone's zoomed-out visual viewport do not enter into it. It has to be
       displayed for a moment to be measured, and is hidden again in the same task, before anything
       paints; fadeIn then shows it. */
    anchorBuyDialog: function anchorBuyDialog(e: JQuery<HTMLElement>) {
        let el = e[0] as HTMLElement; // the dialog just built
        el.style.display = "block";
        let top = parseFloat(window.getComputedStyle(el).top) - el.offsetHeight / 2;
        el.style.display = "";
        el.style.setProperty("--buy-top", Math.max(0, Math.round(top)) + "px");
        e.addClass("is-anchored");
    },

    getVariableSize: function getVariableSize(ship: ShipBlueprint) {
        //if (ship.flight && !ship.superheavy) { //superheavy is no longer a good marker
        if (ship.flight && ship.maxFlightSize != 1) { //max flight size = 1 indicates single superheavy fighter
            return true;
        } else return false;
    },

    /* A new ship or flight, off the Store. */
    showShipBuy: function showShipBuy(ship: Ship, callback: ClickHandler) {
        let unit = ship.flight ? 'Flight' : 'Ship';
        //"Buy G'Quan Heavy Cruiser" (user, 2026-09-26) - the head names the class, the button the act.
        let e = (window.confirm as unknown as ConfirmSelf).buyDialogShell(ship, {
            title: 'Buy ' + (window.confirm as unknown as ConfirmSelf).escapeBuyText(ship.shipClass),
            okLabel: 'Buy ' + unit
        });

        let fixedSmallFlight = ship.maxFlightSize >= 2 && ship.maxFlightSize < 6;
        let pointCost = ship.pointCost;
        if (fixedSmallFlight) {
            //design pointCost is set for a 6-strong flight (cost-per-craft * 6).
            //For any fixed sub-six flight (e.g. 3-strong Breaching Pods, 2-strong BPs), scale down to actual flight size.
            //maxFlightSize 1 is single superheavy with its own pointCost; 6+ already matches the stored cost.
            pointCost = pointCost * ship.maxFlightSize / 6;
        }

        (window.confirm as unknown as ConfirmSelf).addBuyNameRow(e, (window.confirm as unknown as ConfirmSelf).defaultShipName(ship));
        if ((window.confirm as unknown as ConfirmSelf).getVariableSize(ship)) {
            //for any fixed sub-six flight size, start at that size; otherwise default to 6
            (window.confirm as unknown as ConfirmSelf).addBuyFlightSizeRow(e, ship, fixedSmallFlight ? ship.maxFlightSize : 6, Math.floor(ship.pointCost / 6));
        }
        (window.confirm as unknown as ConfirmSelf).setBuyBase(e, ship, pointCost);
        (window.confirm as unknown as ConfirmSelf).addBuyMissileRows(e, ship, false);
        (window.confirm as unknown as ConfirmSelf).addBuyEnhancementRows(e, ship, false, (window.confirm as unknown as ConfirmSelf).handleInputChange);
        (window.confirm as unknown as ConfirmSelf).openBuySections(e);

        window.$(".confirmok", e).on("click", callback);
        window.$(".confirmok", e).data("shipclass", blueprintKey(ship)); //the store type (model/shipVariants.ts)

        (window.confirm as unknown as ConfirmSelf).openBuyDialog(e);
    },

    /* A bought ship or flight re-opened: to EDIT it (gamedata.doEditShip), or with mode 'copy' to
       buy a COPY of it starting from its fit (gamedata.doCopyShip). */
    showShipEdit: function showShipEdit(ship: ShipBlueprint, callback: ClickHandler, mode?: string) { // mode: undefined from editShip
        let unit = ship.flight ? 'Flight' : 'Ship';
        let copy = (mode === 'copy');
        let e = (window.confirm as unknown as ConfirmSelf).buyDialogShell(ship, {
            title: (copy ? 'Copy ' : 'Edit ') + unit,
            okLabel: copy ? 'Buy Copy' : 'Save Changes'
        });

        // Store the original ship state before any edits
        let originalShipData = (window.confirm as unknown as ConfirmSelf).snapshotShip(ship);

        //MUST be the bare hull: this dialog totals as base + enhancements. Falling back to
        //ship.pointCost counted them twice, because doLoadFleet/doBuyShip have already folded them
        //into it - see gamedata.getPristinePointCost. Unchanged when a blueprint is available.
        let pointCost = window.gamedata.getPristinePointCost(ship);

        (window.confirm as unknown as ConfirmSelf).addBuyNameRow(e, ship.name);
        if ((window.confirm as unknown as ConfirmSelf).getVariableSize(ship)) {
            //per-craft cost of the BARE hull, for the same reason as the total above
            (window.confirm as unknown as ConfirmSelf).addBuyFlightSizeRow(e, ship, ship.flightSize, Math.floor(pointCost / 6));
        }
        (window.confirm as unknown as ConfirmSelf).setBuyBase(e, ship, pointCost);
        (window.confirm as unknown as ConfirmSelf).addBuyMissileRows(e, ship, true);
        (window.confirm as unknown as ConfirmSelf).addBuyEnhancementRows(e, ship, true, (window.confirm as unknown as ConfirmSelf).handleInputChangeEdit);
        (window.confirm as unknown as ConfirmSelf).openBuySections(e);

        window.$(".confirmok", e).on("click", callback);
        window.$(".confirmok", e).data("ship", ship);
        window.$(".confirmok", e).data("originalShipData", originalShipData);

        (window.confirm as unknown as ConfirmSelf).openBuyDialog(e);
    },

    /* The bulk purchase dialog - quantity, enhancements applied to every unit in the row, and no
       name box (a bulk purchase is interchangeable units, named from the ship class and numbered
       by BuyingGamePhase).

       ONE function serves BUYING a new bulk row, EDITING one already in the fleet and COPYING one.
       `existing` switches the first two: falsy for a fresh purchase off a store blueprint, truthy
       when `ship` is a bought row being re-opened; mode 'copy' only renames the window, since a
       copy is re-opened exactly as an edit is. Deliberately not a second showBulkEdit copy - the
       two would have to be kept in step over the quantity field, every enhancement widget and the
       cost plumbing. */
    showBuyBulk: function showBuyBulk<Snapshot>(ship: ShipBlueprint, callback: (results: { quantity: number }, shipclass: string, ship: ShipBlueprint | undefined, originalShipData: Snapshot) => void, existing?: boolean, mode?: string) { // Snapshot: snapshotShip's result, as the caller types it (naming it here would make createConfirm's type circular)
        let copy = (mode === 'copy');
        let e = (window.confirm as unknown as ConfirmSelf).buyDialogShell(ship, {
            bulk: true,
            title: copy ? 'Copy Purchase' : (existing ? 'Edit Purchase' : 'Bulk Buy'),
            okLabel: copy ? 'Buy Copy' : (existing ? 'Save Changes' : 'Buy Units')
        });

        /* ⚠️ MUST be the bare hull when re-opening a bought row: this dialog totals as base
           + enhancements, and a bought row's pointCost ALREADY has its per-unit enhancements
           folded in (the one pricing convention behind gamedata.rowPointCost). Feeding it
           ship.pointCost would charge for them twice, and again on every subsequent edit.
           Unchanged for a fresh purchase - a store blueprint's cost is pristine by
           definition, and getPristinePointCost simply reads it back. */
        let baseCost = existing ? window.gamedata.getPristinePointCost(ship) : ship.pointCost;

        /* No name box, deliberately - for OSATs as well as mines (user request 2026-08-10).
           A bulk purchase is interchangeable units, so they are named from the ship class
           and numbered by BuyingGamePhase: "Gravitic Mine #1", "Sentry #2", ... */
        (window.confirm as unknown as ConfirmSelf).addBuyQuantityRow(e, existing ? (parseInt(ship.bulkBuy, 10) || 1) : 1);
        (window.confirm as unknown as ConfirmSelf).setBuyBase(e, ship, baseCost, true);
        //The edit handler adjusts by the DELTA from the count already in the box, which is what a
        //pre-populated row needs; the buy handler recomputes from zero.
        (window.confirm as unknown as ConfirmSelf).addBuyEnhancementRows(e, ship, Boolean(existing), existing ? (window.confirm as unknown as ConfirmSelf).handleInputChangeEdit : (window.confirm as unknown as ConfirmSelf).handleInputChange);
        (window.confirm as unknown as ConfirmSelf).openBuySections(e);

        window.$(".confirmok", e).on("click", function () {
            let q = parseInt(window.$('#bulkQuantity', e).val());

            if (isNaN(q) || q < 1) q = 1;

            let results: Any = {
                quantity: q
            };

            let shipclass = window.$(this).data("shipclass");
            //Read BEFORE the dialog is torn down - the edit callbacks rebuild the row from
            //these, and doEditShip's habit of reading them off `this` would find nothing.
            let editShip = window.$(this).data("ship");
            let editOriginal = window.$(this).data("originalShipData");

            /* ⚠️ The CALLBACK removes this dialog, not the handler. It cannot be removed
               first - readBulkPurchase reads the enhancement spinners straight out of the
               DOM - and it must not be removed afterwards either: (window.confirm as unknown as ConfirmSelf).error and
               (window.confirm as unknown as ConfirmSelf).warning both build `<div class="confirm ...">`, so a trailing
               $(".confirm").remove() here deleted the message the callback had just put up.
               That is why an unaffordable bulk purchase used to fail silently. */
            callback(results, shipclass, editShip, editOriginal);
        });

        /* shipclass is what a fresh purchase resolves its blueprint from; `ship` is what an
           edit rebuilds. BOTH are set on an edit because (window.confirm as unknown as ConfirmSelf).getMaxAmmoFit reads either
           to work out how much (AMMO) fits in the magazine, and a row loaded from a saved
           fleet may have no blueprint registered for its class at all. */
        window.$(".confirmok", e).data("shipclass", blueprintKey(ship)); //the store type (model/shipVariants.ts)
        if (existing) {
            window.$(".confirmok", e).data("ship", ship);
            window.$(".confirmok", e).data("originalShipData", (window.confirm as unknown as ConfirmSelf).snapshotShip(ship));
        }

        (window.confirm as unknown as ConfirmSelf).openBuyDialog(e);
    },

    /* ── Saved-fleet dialogs ──────────────────────────────────────────────────────────
       The three fleet windows (save, load, result notice) share the .fleetDialog skin in
       (window.confirm as unknown as ConfirmSelf).css: the games.php window language - dark well, one hairline rule under a
       spaced uppercase title, left-aligned body, labelled buttons on the bottom right -
       rather than the 2011 centred-text-plus-icon-buttons look of the other confirms.
       Deliberately scoped to this family rather than applied to .confirm as a whole:
       every other dialog on both pages still uses the old skin.

       The buttons keep their .confirmok / .confirmcancel classes (that is what every
       caller binds to) and take their visible text from data-label, so nothing about the
       click plumbing changes. */
    fleetDialogShell: function fleetDialogShell(title: string, subtitle?: string, bodyHtml?: string, okLabel?: string) {
        let e = window.$((window.confirm as unknown as ConfirmSelf).whtml);
        e.addClass("fleetDialog");

        window.$('<div class="fleetDialogTitle">' + title + '</div>'
            + (subtitle ? '<div class="fleetDialogSub">' + subtitle + '</div>' : '')
            + '<div class="fleetDialogBody">' + (bodyHtml || '') + '</div>').prependTo(e);

        window.$(".confirmok", e).attr("data-label", okLabel || "OK");
        window.$(".confirmcancel", e).attr("data-label", "Cancel");

        return e;
    },

    /* Result/status message for the saved-fleet flows ("Fleet saved", "Fleet deleted",
       "…could not be loaded"). Same shell, one button, no cancel. Kept separate from the
       generic (window.confirm as unknown as ConfirmSelf).warning so restyling the fleet family cannot reskin every warning
       in the game. */
    fleetNotice: function fleetNotice(msg: string, title?: string) {
        (window.confirm as unknown as ConfirmSelf).fleetNoticeHtml('<p>' + msg + '</p>', title);
    },

    /* fleetNotice with a body of the caller's own markup - several paragraphs, a list - rather
       than one message in a <p>, which cannot hold a list. The saved-fleet load's "Units Not
       Loaded" report is the first (gamedata.showLeftOutNotice; .fleetNotice* in (window.confirm as unknown as ConfirmSelf).css). */
    fleetNoticeHtml: function fleetNoticeHtml(bodyHtml: string, title?: string) {
        let e = (window.confirm as unknown as ConfirmSelf).fleetDialogShell(title || "Saved Fleets", "", bodyHtml, "Close");
        window.$(".confirmcancel", e).remove();

        window.$(".confirmok", e).on("click", function () {
            e.remove();
        });

        e.appendTo("body").fadeIn(250);
    },

    /* Load-a-saved-fleet confirm with the two INDEPENDENT pre-battle-damage toggles
       (PREBATTLE_DAMAGE_PLAN.md D3). Each box is shown only when the fleet actually
       carries that kind; `undefined`/`null` means "not known yet" (the load-by-ID path,
       where the fleet is not in the cached list) and shows it.

       Deliberately NOT built on (window.confirm as unknown as ConfirmSelf).confirm: that binds `$(".confirm").remove()`
       BEFORE the callback, so a callback reading the checkboxes out of the document would
       find nothing. This follows showSaveFleet's pattern instead - the callback reads its
       inputs and removes the dialog itself. The callback receives
       {includeDamage, includeCriticals}. */
    showLoadFleet: function showLoadFleet(fleetName: string, opts: { hasDamage?: number | boolean | null; hasCrits?: number | boolean | null }, callback: (choices: LoadFleetOptions) => void) {
        opts = opts || {};
        let showDamage = (opts.hasDamage === undefined || opts.hasDamage === null) ? true : Boolean(opts.hasDamage);
        let showCrits = (opts.hasCrits === undefined || opts.hasCrits === null) ? true : Boolean(opts.hasCrits);

        let body = '<p>Load your \'<b>' + fleetName + '</b>\' fleet into the selected slot?</p>';
        if (showDamage) {
            body += '<label class="fleetDialogCheck">'
                + '<input type="checkbox" class="loadFleetDamage" checked>'
                + '<span>Include saved battle damage</span></label>';
        }
        if (showCrits) {
            body += '<label class="fleetDialogCheck">'
                + '<input type="checkbox" class="loadFleetCrits" checked>'
                + '<span>Include saved critical effects</span></label>';
        }

        let e = (window.confirm as unknown as ConfirmSelf).fleetDialogShell(
            "Load Fleet",
            (showDamage || showCrits)
                ? "This fleet carries state from a previous battle. Choose what to bring across."
                : "",
            body, "Load");

        window.$(".confirmok", e).on("click", function () {
            //Read BEFORE the dialog is torn down.
            let choices: LoadFleetOptions = {
                includeDamage: showDamage ? window.$(".loadFleetDamage", e).is(":checked") : true,
                includeCriticals: showCrits ? window.$(".loadFleetCrits", e).is(":checked") : true
            };
            e.remove(); // ts-client-fixes: this dialog only (legacy removed every .confirm, e.g. the error its own callback had just put up)
            callback(choices);
        });
        window.$(".confirmcancel", e).on("click", function () {
            e.remove(); // ts-client-fixes: this dialog only (legacy removed every .confirm, e.g. the error its own callback had just put up)
        });

        let a = e.appendTo("body");
        a.fadeIn(250);
    },

    /* opts.offerTransient — show the "temporary critical effects" choice. Only game.php
       passes it: the lobby has no battle to have produced a one-turn critical, so the box
       would be an unanswerable question there. */
    showSaveFleet: function showSaveFleet(callback: ClickHandler, opts: { offerTransient?: boolean }) {
        opts = opts || {};

        /* Saving out of a LIVE game names the fleet after the battle and the turn it was
           taken from - "Second Contact T7" - which is the only thing that tells two saves
           of the same fleet apart in the dropdown, and is what a campaign wants (user
           request 2026-08-08). The field is focused and SELECTED below, so typing over it
           still costs one keystroke. gamedata.name is set by parseServerData; the lobby
           has no game name of its own, so it keeps the old placeholder. */
        let defaultName = 'Unnamed Fleet';
        if (window.gamedata && window.gamedata.name && window.gamedata.gamephase !== -2) {
            defaultName = window.gamedata.name + ' T' + (window.gamedata.turn || 0);
        }

        //The default now comes from user-supplied text (the game name), and this string is
        //parsed as HTML - so it is escaped into the attribute rather than concatenated raw.
        let safeName = String(defaultName)
            .replace(/&/g, '&amp;').replace(/"/g, '&quot;')
            .replace(/</g, '&lt;').replace(/>/g, '&gt;');

        let body = '<label class="fleetDialogLabel" for="fleetNameInput">Fleet name</label>'
            + '<input type="text" id="fleetNameInput" name="fleetname" autocomplete="off"'
            + ' value="' + safeName + '">'
            + '<label class="fleetDialogCheck">'
            + '<input type="checkbox" id="fleetPublicCheckbox">'
            + '<span>Let other players load this fleet using its ID</span></label>';

        /* Unticked by DEFAULT and deliberately so: a wound is worth carrying into the next
           battle, a one-turn effect usually is not. Ticked, the kept effects are stamped at
           turn 1 by the server so they actually bite during the first turn rather than
           expiring as it begins. Marine/boarding markers are never saved either way - they
           describe a boarding action in the battle just fought. */
        if (opts.offerTransient) {
            body += '<label class="fleetDialogCheck">'
                + '<input type="checkbox" id="fleetTransientCritsCheckbox">'
                + '<span>Also save <b>temporary</b> critical effects (one-turn effects).'
                + '<br>They will be in effect from turn 1 of the next battle.</span></label>';
        }

        let e = (window.confirm as unknown as ConfirmSelf).fleetDialogShell(
            "Save Fleet",
            "Stores these units, their enhancements, ammo and any battle damage as a reusable fleet list.",
            body,
            "Save");

        window.$(".confirmok", e).on("click", callback);
        window.$(".confirmcancel", e).on("click", function () {
            e.remove(); // ts-client-fixes: this dialog only (legacy removed every .confirm, e.g. the error its own callback had just put up)
        });

        let a = e.appendTo("body");
        a.fadeIn(250);

        //select the default name so typing over it needs no clearing first
        window.$("#fleetNameInput", e).trigger("focus").trigger("select");
    },



    /* error / confirm / confirmOrSurrender carry .promptDialog: labelled buttons (green OK /
       Confirm, red Cancel) in place of the ok.png / cancel.png icons, painted in (window.confirm as unknown as ConfirmSelf).css.
       The hangar and allocation dialogs are .confirm.error too, which is why the buttons key
       off their own class rather than off .error. */
    error: function error(msg: string, callback?: ClickHandler) {
        let e = window.$('<div class="confirm error promptDialog"><div class="ui"><button type="button" class="confirmok">OK</button></div></div>');
        window.$('<span>' + msg + '</span>').prependTo(e);
        //$('<span>ERROR</span></br>').prependTo(e);
        //$('<div class="message"><span>Name your new '+ship.shipClass+'</span></div>').prependTo(e);


        // ts-client-fixes: the dialog closes BEFORE the callback runs, as confirm's OK does (legacy ran the callback first, so a
        // callback that threw left the error up, its OK re-running the throwing callback)
        window.$(".confirmok", e).on("click", function () {
            e.remove(); // ts-client-fixes: this dialog only (legacy removed every .confirm, e.g. the error its own callback had just put up)
        });
        window.$(".confirmok", e).on("click", callback as ClickHandler); // TYPE-ODDITY: undefined when the caller passes none (jQuery then binds nothing)
        window.$(".confirmcancel", e).remove();
        let a = e.appendTo("body");
        a.fadeIn(250);
    },

    confirm: function confirm(msg: string, callback: ClickHandler, cancelCallback?: () => void) {
        let e = window.$('<div class="confirm error promptDialog"><div class="ui"><button type="button" class="confirmok">Confirm</button><button type="button" class="confirmcancel">Cancel</button></div></div>');
        //var e = $('<div class="confirm error"><div class="ui"><div class="confirmok" style="margin:auto;"></div></div></div>');
        window.$('<span>' + msg + '</span>').prependTo(e);
        //$('<span>ERROR</span></br>').prependTo(e);
        //$('<div class="message"><span>Name your new '+ship.shipClass+'</span></div>').prependTo(e);


        window.$(".ok", e).on("click", callback);
        window.$(".confirmok", e).on("click", function () {
            e.remove(); // ts-client-fixes: this dialog only (legacy removed every .confirm, e.g. the error its own callback had just put up)
        });
        window.$(".confirmok", e).on("click", callback);
        window.$(".confirmcancel", e).on("click", function () {
            e.remove(); // ts-client-fixes: this dialog only (legacy removed every .confirm, e.g. the error its own callback had just put up)
            if (cancelCallback) cancelCallback();
        });
        window.$(".ok", e).css("left", "45%");
        let a = e.appendTo("body");
        a.fadeIn(250);
    },

    //New window type, simplies provide a wanring to players about a specific action they are taking, does not prevent any.
    warning: function warning(msg: string) {
        let e = window.$('<div class="confirm warning"><div class="ui"><div class="confirmok" style="margin:auto;"></div></div></div>');
        window.$('<span>' + msg + '</span>').prependTo(e);

        window.$(".confirmok", e).on("click", function () {
            e.remove(); // Remove the warning dialog
        });

        e.appendTo("body").fadeIn(250);
    },


    confirmWithOptions: function confirmWithOptions(msg: string, trueOptionString: string, falseOptionString: string, callback: (choice: boolean) => void) {
        let e = window.$('<div class="confirm error"><div class="ui"><div class="confirmokoption">' + trueOptionString + '</div><div class="confirmcanceloption">' + falseOptionString + '</div></div></div>');
        window.$('<span>' + msg + '</span>').prependTo(e);
        // As the callback needs a parameter, you can't just bind the callback.
        // The method would then be executed as you bind the result of the callback,
        // and not the callback itself. Hence the function(){callback(true);} thingy.
        window.$(".ok", e).on("click", function () {
            callback(true);
        });

        window.$(".confirmokoption", e).on("click", function () {
            e.remove(); // ts-client-fixes: this dialog only (legacy removed every .confirm, e.g. the error its own callback had just put up)
        });
        window.$(".confirmokoption", e).on("click", function () {
            callback(true);
        });
        window.$(".confirmcanceloption", e).on("click", function () {
            e.remove(); // ts-client-fixes: this dialog only (legacy removed every .confirm, e.g. the error its own callback had just put up)
        });
        window.$(".confirmcanceloption", e).on("click", function () {
            callback(false);
        });
        window.$(".ok", e).css("left", "45%");
        let a = e.appendTo("body");
        a.fadeIn(250);
    },

    confirmOrSurrender: function confirmOrSurrender(msg: string, callbackCommit: ClickHandler, callbackSurrender: ClickHandler) {
        let e = window.$('<div class="confirm error promptDialog"><div class="ui"><button type="button" class="confirmok">Confirm</button><div class="surrender"></div><button type="button" class="confirmcancel">Cancel</button></div></div>');
        window.$('<span>' + msg + '</span>').prependTo(e);

        window.$(".ok", e).on("click", callbackCommit);
        window.$(".confirmok", e).on("click", function () {
            e.remove(); // ts-client-fixes: this dialog only (legacy removed every .confirm, e.g. the error its own callback had just put up)
        });
        window.$(".confirmok", e).on("click", callbackCommit);
        window.$(".confirmcancel", e).on("click", function () {
            e.remove(); // ts-client-fixes: this dialog only (legacy removed every .confirm, e.g. the error its own callback had just put up)
        });
        window.$(".surrender", e).on("click", function () {
            e.remove(); // ts-client-fixes: this dialog only (legacy removed every .confirm, e.g. the error its own callback had just put up)
        });
        window.$(".surrender", e).on("click", callbackSurrender);
        window.$(".ok", e).css("left", "45%");
        let a = e.appendTo("body");
        a.fadeIn(250);
    },

    //    askSurrender: function(msg, callbackCommit, callbackSurrender){
    //        var e = $('<div class="confirm error"><div class="ui"><div class="surrender2"></div><div class="confirmcancel"></div></div></div>'); //<div class="confirmok"></div>
    //		$('<span>'+msg+'</span>').prependTo(e);
    //		
    //		$(".ok", e).on("click", callbackCommit);
    //		$(".confirmcancel", e).on("click", function(){$(".confirm").remove();});
    //		$(".confirmcancel", e).on("click", callbackCommit);
    //        $(".surrender2",e).on("click", function(){$(".confirm").remove();});
    //		$(".surrender2", e).on("click", callbackSurrender);
    //		$(".ok",e).css("left", "45%");
    //		var a = e.appendTo("body");
    //		a.fadeIn(250);
    //	},

    exception: function exception(data: { error?: string; code?: number; logid?: number }) {
        let e = window.$('<div style="z-index:999999" class="confirm error promptDialog"></div>'); //promptDialog: the labelled OK button, not the checkmark image under its text
        console.dir(data);
        const refused = orderRefusal(data.error);
        window.$('<h2>' + (refused === null ? 'SERVER ERROR' : 'Server validation of orders failed') + '</h2>').appendTo(e);
        if (data.code) window.$('<div><span>Error code: ' + data.code + '</span></div>').appendTo(e);

        if (data.logid) window.$('<div><span>Log id: ' + data.logid + '</span></div>').appendTo(e);

        window.$('<div style="margin-top:20px;"><span>' + (refused === null ? data.error : refused) + '</span></div>').appendTo(e);

        //$('<span>ERROR</span></br>').prependTo(e);
        //$('<div class="message"><span>Name your new '+ship.shipClass+'</span></div>').prependTo(e);

        let w = window.innerWidth - 1;
        let h = window.innerHeight - 1;
        let backdrop = window.$('<div style="width:' + w + 'px;height:' + h + 'px;background-color:black;z-index:999998;position:absolute;top:0px;left:0px;opacity:0;"></div>');

        /* OK closes the box and its backdrop. Before, nothing did: the page was stuck in "waiting" behind it anyway and only a
           reload helped. Now a refused commit brings the orders back (gamedata.returnToOrders), so the player must be able
           to reach them; after any other error, closing it leaves the page as it was and a reload still helps. */
        let ok = window.$('<div class="ui" style="margin-top:20px;"><button type="button" class="confirmok">OK</button></div>').appendTo(e);
        window.$(".confirmok", ok).on("click", function () {
            e.remove();
            backdrop.remove();
        });

        let b = backdrop.appendTo("body");
        b.fadeTo(1000, 0.5);
        let a = e.appendTo("body");
        a.fadeIn(250);
    },



    /* Themed replacement for the browser's number-input spinner. The native arrows are
       drawn by the UA in its own colours - white on the dark multi-value dialogs - and cannot
       be recoloured: Firefox exposes no hook at all, and resetting the appearance of
       Blink's ::-webkit-inner-spin-button also kills its click behaviour. So the native
       pair is hidden (see .stepper-input in (window.confirm as unknown as ConfirmSelf).css) and replaced with these, which
       are ordinary elements and therefore themeable.

       They read min/max/step straight off the input - including a max the caller rewrites
       as the rest of the dialog changes (askForMultipleValues' clampRow, the Hyperplasma
       Cutter's shot rows) - and fire `change`, so a click runs exactly the same clamp/readout
       path a native click would. Used by askForMultipleValues and hyperplasmaIntercept. */
    attachStepper: function attachStepper(field: JQuery<HTMLElement>) {
        field.addClass('stepper-input');

        let stepper = window.$('<span class="multi-value-stepper"></span>');
        let up = window.$('<span class="multi-value-step up"></span>').appendTo(stepper);
        let down = window.$('<span class="multi-value-step down"></span>').appendTo(stepper);

        let nudge = function (direction: number) {
            let step = parseInt(field.attr('step'));
            let min = parseInt(field.attr('min'));
            let max = parseInt(field.attr('max'));
            if (isNaN(step) || step < 1) step = 1;

            let current = parseInt(field.val());
            if (isNaN(current)) current = isNaN(min) ? 0 : min;

            let next = current + (direction * step);
            if (!isNaN(min) && next < min) next = min;
            if (!isNaN(max) && next > max) next = max;
            if (next === current) return;

            field.val(next).trigger('change');
        };

        // mousedown rather than click so holding the pointer down doesn't steal focus
        // from the field mid-edit, and so the arrow responds on press like a real spinner.
        up.on('mousedown', function (ev) { ev.preventDefault(); nudge(1); });
        down.on('mousedown', function (ev) { ev.preventDefault(); nudge(-1); });

        stepper.insertAfter(field);
    },

    /* Numeric allocation dialog - one row per item, each row a main numeric input plus
       two OPTIONAL companions:
         item.multiplier   -> a "shots" count input; the main value is spent PER shot, so
                              main * count must stay within item.max.
         item.extra        -> a SECOND, independent pool for the same row, given as
                              {max, value, min, label, step}. Used by the Molecular Slicer,
                              which allocates damage dice and flat "set damage" from two
                              separate pools in one go. An optional `step` makes the box move
                              in whole units of that size (the Slicer's self-interception
                              dialog spends set damage 6 points at a time), snapping typed
                              values DOWN to a legal multiple when the field is left.
       Rows carrying either companion return an object {value, count, extra}; plain rows
       still return a bare number, which is what the older callers (Shadow Fighter Bomb,
       simple dice pickers) expect.
       item.min lets a caller allow 0 in the main box - a Slicer shot may be made entirely
       of set damage with no dice committed at all.
       item.unit overrides the label printed after the main input ('dice' by default when a
       companion input is present, so the two boxes can't be confused for each other).

       Constraint direction, when a row has all three boxes (the fighter-target Slicer
       dialog): SHOTS is the driver. Shots are capped by the main pool (you cannot declare
       more shots than you have dice to pay for), and the per-shot extra is then capped by
       the shot count. So raising set damage never yanks the player's shot count down under
       them - it just limits how much set damage each of those shots may carry.

       Rows with an extra pool also print a live "left:" readout that drains as the player
       types, so both pools can be watched without doing the arithmetic.

       options.cssClass adds a class to the dialog - a weapon's own skin over the default purple
       one (the Hyperplasma Cutter's green, .hpcConfirm in (window.confirm as unknown as ConfirmSelf).css). */
    askForMultipleValues: function (msg: string, inputs: Any[], callback: (results: Any) => void, options?: { cssClass?: string }) { // inputs: rows as the comment above lists them (their `extra` is read under hasExtra, which narrowing cannot follow); callback: each caller reads the result shape its rows produce
        let e = window.$('<div class="confirm error multi-value-confirm"><div class="ui"><div class="confirmok"></div><div class="confirmcancel"></div></div></div>');
        if (options && options.cssClass) e.addClass(options.cssClass);
        window.$('<div class="multi-value-header">' + msg + '</div>').prependTo(e);

        let container = window.$('<div class="multi-value-container"></div>').insertAfter(e.find('.multi-value-header'));

        let attachStepper = (window.confirm as unknown as ConfirmSelf).attachStepper;

        inputs.forEach(function (item: Any) {
            let row = window.$('<div class="multi-value-row"></div>');
            let mainMin = (item.min !== undefined) ? item.min : 1;
            let hasExtra = !!item.extra;
            let extraMin = hasExtra ? ((item.extra.min !== undefined) ? item.extra.min : 0) : 0;
            let extraMax = hasExtra ? item.extra.max : 0;
            let extraStep = (hasExtra && item.extra.step > 0) ? item.extra.step : 1;
            let unitLabel = item.unit || ((item.multiplier || hasExtra) ? 'dice' : null);
            let extraLabel = hasExtra ? (item.extra.label || '') : '';

            // Label reads "(Max: dice / extra)" when the row draws on two pools, so the
            // player can see both ceilings without hovering the inputs.
            let maxDisplay = item.max;
            if (hasExtra) maxDisplay += ' / ' + extraMax;
            window.$('<span class="multi-value-label"><span class="multi-value-name">' + item.label + '</span> <span class="multi-value-max">(Max: ' + maxDisplay + ')</span></span>').appendTo(row);

            let initialValue = (item.value !== undefined) ? item.value : (item.multiplier ? 1 : (item.max || mainMin));
            let maxAttr = (item.max !== undefined) ? 'max="' + item.max + '"' : '';

            let inputWrapper = window.$('<div style="display:flex; align-items:center;"></div>').appendTo(row);

            // Shots first when present: it is the driver the other two boxes hang off, and
            // reading "3 shots of 4 dice + 6 set dmg" left-to-right matches how it is declared.
            let countInput: JQuery<HTMLElement> | null = null;
            if (item.multiplier) {
                countInput = window.$('<input type="number" class="multiConfirmInput multi-value-input mult-input" data-id="' + item.id + '_mult" value="1" min="1" style="width:50px;">').appendTo(inputWrapper);
                attachStepper(countInput);
                window.$('<span class="multi-value-max" style="margin-left:5px; margin-right:10px; color:#DEFBFF;">shots</span>').appendTo(inputWrapper);
            }

            let input = window.$('<input type="number" class="multiConfirmInput multi-value-input main-input" data-id="' + item.id + '" value="' + initialValue + '" min="' + mainMin + '" ' + maxAttr + '>').appendTo(inputWrapper);
            attachStepper(input);
            if (unitLabel) window.$('<span class="multi-value-max" style="margin-left:5px; color:#DEFBFF;">' + unitLabel + '</span>').appendTo(inputWrapper);

            let extraInput: JQuery<HTMLElement> | null = null;
            let remainingSpan: JQuery<HTMLElement> | null = null;
            if (hasExtra) {
                let extraValue = (item.extra.value !== undefined) ? item.extra.value : extraMin;
                extraInput = window.$('<input type="number" class="multiConfirmInput multi-value-input extra-input" data-id="' + item.id + '_extra" value="' + extraValue + '" min="' + extraMin + '" max="' + extraMax + '" step="' + extraStep + '" style="width:55px; margin-left:10px;">').appendTo(inputWrapper);
                attachStepper(extraInput);
                if (extraLabel) window.$('<span class="multi-value-max" style="margin-left:5px; color:#DEFBFF;">' + extraLabel + '</span>').appendTo(inputWrapper);

                row.addClass('multi-value-row-pools');
                remainingSpan = window.$('<span class="multi-value-remaining"></span>').appendTo(row);
            }

            /* Single clamp routine for the whole row - the boxes constrain each other, so
               fixing them up in one place avoids the handlers fighting over each other.
               A box the player has just emptied is left alone until they finish typing.

               `commit` is false while the player is still typing and true once they leave the
               field (or click a spinner). Step snapping only happens on commit, so typing the
               "1" of "12" into a step-6 box isn't instantly rewritten to 0 - but the pool
               readout always reflects the snapped value, since that is what will be spent. */
            let clampRow = function (commit: boolean) {
                let val = parseInt(input.val());
                if (isNaN(val)) {
                    if (input.val() !== "") input.val(mainMin);
                    val = mainMin;
                } else {
                    if (val < mainMin) val = mainMin;
                    if (item.max !== undefined && val > item.max) val = item.max;
                    input.val(val);
                }

                // Shots are capped by the MAIN pool only.
                let count = 1;
                if (countInput) {
                    count = parseInt(countInput.val());
                    if (isNaN(count) || count < 1) count = 1;

                    let maxCount = (val > 0 && item.max !== undefined) ? Math.floor(item.max / val) : count;
                    if (maxCount < 1) maxCount = 1;
                    if (count > maxCount) count = maxCount;
                    if (countInput.val() !== "") countInput.val(count);
                }

                let extraVal = 0;
                if (extraInput) {
                    // ...and the per-shot extra is then capped by the shot count, so the whole
                    // volley still fits the pool without the shot count having to give way.
                    // The ceiling is kept on a step boundary so the spinner can actually reach it.
                    let perShotExtraMax = (count > 0) ? Math.floor(extraMax / count) : extraMax;
                    perShotExtraMax = Math.floor(perShotExtraMax / extraStep) * extraStep;
                    extraInput.attr('max', perShotExtraMax);

                    extraVal = parseInt(extraInput.val());
                    if (isNaN(extraVal)) {
                        if (extraInput.val() !== "") extraInput.val(extraMin);
                        extraVal = extraMin;
                    } else {
                        if (extraVal < extraMin) extraVal = extraMin;
                        if (extraVal > perShotExtraMax) extraVal = perShotExtraMax;
                        // A part-step buys nothing, so round down to the last whole step.
                        extraVal = Math.floor(extraVal / extraStep) * extraStep;
                        if (commit || parseInt(extraInput.val()) > perShotExtraMax) extraInput.val(extraVal);
                    }
                }

                if (remainingSpan) {
                    let mainLeft = Math.max(0, item.max - (val * count));
                    let extraLeft = Math.max(0, extraMax - (extraVal * count));
                    remainingSpan.text('left: ' + mainLeft + (unitLabel ? ' ' + unitLabel : '')
                        + '  /  ' + extraLeft + (extraLabel ? ' ' + extraLabel : ''));
                    remainingSpan.toggleClass('depleted', mainLeft === 0 && extraLeft === 0);
                }
            };

            let clampTyping = function () { clampRow(false); };
            let clampCommit = function () { clampRow(true); };

            input.on("input keyup", clampTyping).on("change blur", clampCommit);
            if (countInput) countInput.on("input keyup", clampTyping).on("change blur", clampCommit);
            if (extraInput) extraInput.on("input keyup", clampTyping).on("change blur", clampCommit);
            clampRow(true); //prime the readout with the pre-filled values

            input.data("hasMultiplier", !!item.multiplier);
            input.data("hasExtra", hasExtra);

            row.appendTo(container);
        });

        window.$(".confirmok", e).on("click", function () {
            let results: Record<string, number | { value: number; count: number; extra: number }> = {}; // a bare number for a plain row (legacy shape)
            window.$(".multiConfirmInput.main-input", e).each(function () {
                let id = window.$(this).data("id");
                let val = parseInt(window.$(this).val());
                let max = parseInt(window.$(this).attr("max"));
                let min = parseInt(window.$(this).attr("min"));
                let hasMult = window.$(this).data("hasMultiplier");
                let hasExtra = window.$(this).data("hasExtra");

                if (isNaN(min)) min = 1;
                if (isNaN(val) || val < min) val = min;
                if (!isNaN(max) && val > max) val = max;

                if (!hasMult && !hasExtra) {
                    results[id] = val; // Legacy shape - a bare number.
                    return;
                }

                let count = 1;
                if (hasMult) {
                    let multInput = window.$(this).siblings(".mult-input"); // Use traversal for safety
                    count = parseInt(multInput.val());
                    if (isNaN(count) || count < 1) count = 1;
                    // Shots are bounded by the MAIN pool only (see the constraint note above).
                    if (val > 0 && !isNaN(max) && val * count > max) count = Math.floor(max / val);
                    if (count < 1) count = 1;
                }

                let extraVal = 0;
                if (hasExtra) {
                    // The extra input's max attribute is kept at the PER-SHOT ceiling by
                    // clampRow (total pool / shot count), so clamping to it here also keeps
                    // extraVal * count inside the pool.
                    let extraField = window.$(this).siblings(".extra-input");
                    let extraMax = parseInt(extraField.attr("max"));
                    let extraMin = parseInt(extraField.attr("min"));
                    let extraStep = parseInt(extraField.attr("step"));
                    if (isNaN(extraMin)) extraMin = 0;
                    if (isNaN(extraStep) || extraStep < 1) extraStep = 1;
                    extraVal = parseInt(extraField.val());
                    if (isNaN(extraVal) || extraVal < extraMin) extraVal = extraMin;
                    if (!isNaN(extraMax) && extraVal > extraMax) extraVal = extraMax;
                    // Snap here too: OK can be reached without the field ever blurring.
                    extraVal = Math.floor(extraVal / extraStep) * extraStep;
                }

                results[id] = { value: val, count: count, extra: extraVal };
            });

            callback(results);
            e.remove(); // ts-client-fixes: this dialog only (legacy removed every .confirm, e.g. the error its own callback had just put up)
        });

        window.$(".confirmcancel", e).on("click", function () {
            e.remove(); // ts-client-fixes: this dialog only (legacy removed every .confirm, e.g. the error its own callback had just put up)
        });

        let a = e.appendTo("body");
        a.fadeIn(250);
        window.$(".multiConfirmInput", e).first().focus();
    },

    /* Hyperplasma Cutter - Commit to interception (TRIAD_ADVANCED_FEATURES_PLAN.md §2, §9). ONE ROW PER
       INTERCEPT SHOT, each with dice of its own - "one 9-dice intercept shot, a 5-dice intercept shot and a
       3-dice intercept shot (or any combination using available dice)" (user, 2026-10-09). It replaced a
       "shots x dice" row, which could only make shots of one size. Each shot is -5% per die against ONE
       incoming shot, which the automation picks at resolution.

       The rows share the ship's pool: a row may take whatever the others leave (its max is rewritten as they
       change, so its stepper stops there too), "+ Add another intercept shot" is live while a die is unspent,
       and a new row starts on one die. Each row prices itself ("-45%"); the footer counts what is left.
       callback receives the dice of each row with any, in order - [9, 5, 3]. Green, as .hpcConfirm. */
    hyperplasmaIntercept: function hyperplasmaIntercept(shipName: string, pool: number, callback: (dice: number[]) => void) {
        pool = Math.max(0, parseInt(pool, 10) || 0);
        if (pool <= 0) return;

        let e = window.$('<div class="confirm error multi-value-confirm hpcConfirm hpcIntercept"><div class="ui"><div class="confirmok"></div><div class="confirmcancel"></div></div></div>');
        window.$('<div class="multi-value-header">Commit to interception</div>').prependTo(e);
        let sub = window.$('<div class="hpcSubheader"></div>')
            .text((shipName ? shipName + ': ' : '') + pool + ' dice available. Each intercept shot is -5% per die against one incoming shot.')
            .insertAfter(e.find('.multi-value-header'));
        let container = window.$('<div class="multi-value-container"></div>').insertAfter(sub);
        let rowsHolder = window.$('<div class="hpcShotRows"></div>').appendTo(container);
        let footer = window.$('<div class="multi-value-row hpcFooterRow"></div>').appendTo(container);
        let addLink = window.$('<span class="hpcAddShot">+ Add another intercept shot</span>').appendTo(footer);
        let leftReadout = window.$('<span class="hpcLeft"></span>').appendTo(footer);

        let rows: HpcShotRow[] = [];

        let readDice = function (input: JQuery<HTMLElement>) {
            let v = parseInt(input.val(), 10);
            return (isNaN(v) || v < 0) ? 0 : v;
        };
        let total = function () {
            return rows.reduce(function (sum, r) { return sum + readDice(r.input); }, 0);
        };

        /* Only the row being edited is ever clamped - against what the OTHERS hold - so typing into one row can
           never pull another down under the player. A box just emptied is left alone until the player leaves it. */
        let clampRow = function (r: HpcShotRow, commit: boolean) {
            let room = Math.max(0, pool - (total() - readDice(r.input)));
            let raw = r.input.val();
            if (raw === '') {
                if (commit) r.input.val(Math.min(1, room));
                return;
            }
            let v = parseInt(raw, 10);
            if (isNaN(v) || v < 1) v = Math.min(1, room);
            if (v > room) v = room;
            if (String(v) !== raw) r.input.val(v);
        };

        let refresh = function () {
            let used = total();
            rows.forEach(function (r, i) {
                let dice = readDice(r.input);
                r.input.attr('max', Math.max(0, pool - (used - dice)));
                r.label.text('Intercept shot ' + (i + 1));
                r.pct.text(dice > 0 ? '(-' + (dice * 5) + '%)' : '');
                //always keep one row; hidden rather than removed, so the inputs keep their column
                r.remove.css('visibility', rows.length > 1 ? 'visible' : 'hidden');
            });
            let left = Math.max(0, pool - used);
            leftReadout.text('left: ' + left + ' / ' + pool + ' dice').toggleClass('depleted', left === 0);
            addLink.toggleClass('disabled', left === 0);
        };

        let addRow = function (dice: number) {
            let row = window.$('<div class="multi-value-row hpcShotRow"></div>').appendTo(rowsHolder);
            let labelBox = window.$('<span class="multi-value-label"></span>').appendTo(row);
            let label = window.$('<span class="multi-value-name"></span>').appendTo(labelBox);
            labelBox.append(' ');
            let pct = window.$('<span class="multi-value-max hpcShotPct"></span>').appendTo(labelBox);

            let inputWrapper = window.$('<div class="hpcShotInputs"></div>').appendTo(row);
            let input = window.$('<input type="number" class="multiConfirmInput multi-value-input hpcShotInput" min="1" value="' + dice + '">').appendTo(inputWrapper);
            (window.confirm as unknown as ConfirmSelf).attachStepper(input);
            window.$('<span class="multi-value-max hpcUnit">dice</span>').appendTo(inputWrapper);
            let remove = window.$('<span class="hpcRemoveShot" title="Remove this intercept shot">&#10005;</span>').appendTo(inputWrapper);

            let entry: HpcShotRow = { row: row, input: input, label: label, pct: pct, remove: remove };
            rows.push(entry);

            input.on("input keyup", function () { clampRow(entry, false); refresh(); })
                .on("change blur", function () { clampRow(entry, true); refresh(); });
            remove.on("click", function () {
                if (rows.length <= 1) return;
                rows.splice(rows.indexOf(entry), 1);
                row.remove();
                refresh();
            });
            return entry;
        };

        addLink.on("click", function () {
            let left = pool - total();
            if (left <= 0) return;
            let entry = addRow(1);
            refresh();
            entry.input.trigger("focus").trigger("select");
        });

        addRow(1);
        refresh();

        window.$(".confirmok", e).on("click", function () {
            //Re-held in order, so whatever state the boxes were left in, the shots never add up past the pool.
            let dice: number[] = [];
            let left = pool;
            rows.forEach(function (r) {
                let d = Math.min(readDice(r.input), left);
                if (d > 0) {
                    dice.push(d);
                    left -= d;
                }
            });
            e.remove(); // ts-client-fixes: this dialog only (legacy removed every .confirm, e.g. the error its own callback had just put up)
            if (dice.length > 0) callback(dice);
        });
        window.$(".confirmcancel", e).on("click", function () { e.remove(); });

        e.appendTo("body").fadeIn(250);
        (rows[0] as HpcShotRow).input.trigger("focus").trigger("select"); // the first row is added above (addRow)
    },

    // === LCV Rails (DockingCollar) — whole-ship dock/launch dialogs ===
    //
    // An LCV is a full ship, not a flight, so these dialogs are deliberately
    // minimal: one LCV, one rail, one click. They set the chosen rail's
    // pendingLcvDockOrders / pendingLcvLaunchOrders + dirty flag; the client
    // DockingCollar.doIndividualNotesTransfer (baseSystems.js) serialises them
    // under lcvDocks/lcvLaunches at POST, and the server resolves them
    // end-of-turn via HangarOps::processLCVDockOrders / processLCVLaunchOrders.

    // Dock dialog opened from the LCV's "Enter Hangar" button. ONE row per
    // eligible carrier, each with its own checkbox and spare-capacity readout
    // (how many free LCV rails it has). Mutually exclusive — checking one carrier
    // unchecks the others (an LCV docks to one carrier). Leaving all unchecked
    // (or unchecking the queued one) un-declares the dock. Pre-checks the carrier
    // this LCV is already queued to.
    lcvDock: function lcvDock(lcv?: Ship) {
        if (!lcv || typeof window.findEligibleLCVRailsForDock !== 'function') return;
        let carriers = window.findEligibleLCVRailsForDock(lcv);
        // The LCV's already-queued rail (if any) is excluded from "free" rails by
        // lcvRailFree, so include its carrier here so the dialog can re-open /
        // un-declare even when that was the carrier's only rail.
        let queued = window.lcvQueuedDockRail(lcv);
        if (carriers.length === 0 && !queued) return;

        let thrustLeft = window.lcvRemainingThrust(lcv);
        let lcvId = parseInt(lcv.id, 10);

        let e = window.$('<div class="confirm error multi-value-confirm hangar-confirm lcvDock"><div class="ui"><div class="confirmok"></div><div class="confirmcancel"></div></div></div>');
        window.$('<div class="multi-value-header">Dock ' + lcv.name + ' to an LCV rail</div>').prependTo(e);
        let container = window.$('<div class="multi-value-container"></div>').insertAfter(e.find('.multi-value-header'));

        // ONE choice per FREE rail (flattened across eligible carriers), so the
        // player picks the exact rail rather than letting the dialog auto-pick the
        // carrier's first free one.
        let choices: LcvRailChoice[] = [];
        carriers.forEach(function (c) {
            c.rails.forEach(function (rail) { choices.push({ carrier: c.ship, rail: rail }); });
        });
        // Ensure the already-queued rail appears (and reads checked) even though
        // lcvRailFree excludes it from the "free" list — it's the one we'd reuse.
        if (queued && !choices.some(function (c) { return c.rail.id === queued.rail.id; })) {
            choices.unshift({ carrier: queued.carrier, rail: queued.rail });
        }
        if (choices.length === 0) { e.remove(); return; }

        let rowChecks: { $chk: JQuery<HTMLElement>; choice: LcvRailChoice }[] = [];
        choices.forEach(function (choice) {
            let isQueued = !!(queued && choice.rail.id === queued.rail.id);
            // "Carrier — LCV Rail <Location> N" so each row identifies both ship and
            // the rail's location (window.lcvRailLabel — shared with every dialog).
            let railName = window.lcvRailLabel(choice.carrier, choice.rail);
            let labelText = choice.carrier.name + ' — ' + railName;
            let row = window.$('<div class="multi-value-row" style="justify-content:center; gap:8px;"></div>');
            let $chk = window.$('<input type="checkbox" class="lcvDockCheck">');
            if (isQueued) $chk.prop('checked', true);
            let $labelSpan = window.$('<span class="multi-value-label" style="flex:0 0 auto; text-align:left; margin:0;"><span class="hangar-craft-name"></span></span>');
            $labelSpan.find('.hangar-craft-name').text(labelText);
            $chk.appendTo(row);
            $labelSpan.appendTo(row);
            container.append(row);
            rowChecks.push({ $chk: $chk, choice: choice });
            // Mutually exclusive: checking one rail unchecks the rest (one LCV → one rail).
            $chk.on('change', function () {
                if ($chk.is(':checked')) {
                    rowChecks.forEach(function (rc) { if (rc.$chk !== $chk) rc.$chk.prop('checked', false); });
                }
            });
        });

        window.$(".confirmok", e).on("click", function () {
            // Clear any prior queued dock for this LCV across ALL rails first, so
            // unchecking (or switching rails) removes the stale order.
            window.clearQueuedLcvDock(lcv);
            let picked = rowChecks.filter(function (rc) { return rc.$chk.is(':checked'); })[0];
            if (picked && picked.choice.rail) {
                let rail = picked.choice.rail;
                if (!Array.isArray(rail.pendingLcvDockOrders)) rail.pendingLcvDockOrders = [];
                rail.pendingLcvDockOrders = [{ shipId: lcvId, thrustLeft: thrustLeft }];
                rail.pendingLcvDockOrdersDirty = true;
                if (typeof rail.refreshHangarTooltip === 'function') rail.refreshHangarTooltip();
            }
            if (typeof window.refreshFiringHangarTooltips === 'function') window.refreshFiringHangarTooltips();
            e.remove();
        });
        window.$(".confirmcancel", e).on("click", function () { e.remove(); });
        e.appendTo("body").fadeIn(250);
    },

    // Appends an LCV-recover section (one checkbox row per eligible in-hex LCV)
    // into an existing dialog $container, for $carrier, plus a live LCV-rail
    // capacity pill strip (0/1 → 1/1, ticking as boxes are checked).
    //
    // DEFERRED COMMIT: checkboxes do NOT write orders on change — they only
    // update the live pill projection. The returned object's commit() writes the
    // checked LCVs onto free rails (and clears unchecked ones); the host dialog's
    // OK handler calls it. Returns { count, commit } where count is the number of
    // LCV rows added (0 if none eligible — host shows its own "nothing" message).
    appendLcvRecoverSection: function appendLcvRecoverSection(container: JQuery<HTMLElement>, carrier: Ship): DialogSection {
        let noop: DialogSection = { count: 0, commit: function () {} };
        if (!carrier || typeof window.findEligibleLCVsForRecover !== 'function') return noop;

        let lcvs = window.findEligibleLCVsForRecover(carrier);
        // Also include LCVs already queued to THIS carrier this turn (so they can
        // be un-declared on re-open) even though their rail is no longer "free".
        let queuedLcvIds: Record<number, boolean> = {};
        if (Array.isArray(carrier.systems)) {
            carrier.systems.forEach(function (s: ShipSystem) {
                if (!window.isLCVRailSystem(s) || !Array.isArray(s.pendingLcvDockOrders)) return;
                s.pendingLcvDockOrders.forEach(function (o) {
                    let qid = parseInt(o.shipId, 10);
                    if (queuedLcvIds[qid]) return;
                    queuedLcvIds[qid] = true;
                    if (!lcvs.some(function (l) { return parseInt(l.id, 10) === qid; })) {
                        let qs = window.gamedata.getShip(qid);
                        if (qs) lcvs.push(qs);
                    }
                });
            });
        }
        if (lcvs.length === 0) return noop;

        // All LCV rails on the carrier, in encounter order. Each holds 0 or 1 LCV.
        let rails = getSystemArray(carrier).filter(function (s) { return window.isLCVRailSystem(s); });

        // A destroyed rail can hold nothing — shown as "destroyed", never 0/1 or 1/1.
        function railDestroyed(rail: ShipSystem) {
            if (rail.isDestroyed && rail.isDestroyed()) return true;   //defensive
            return window.shipManager.systems.isDestroyed(carrier, rail);
        }

        // Which rail (id) a given dialog-row LCV is ALREADY queued to dock onto
        // (e.g. the player chose Starboard via the LCV's own dock menu). Such an
        // LCV is PINNED to that rail — the recover dialog must not re-assign it to
        // a different rail greedily (that's the "shows on Forward 1" bug).
        let pinnedRailByLcv: Record<number, number> = {};   // lcvId → railId
        rails.forEach(function (rail: ShipSystem) {
            if (!Array.isArray(rail.pendingLcvDockOrders)) return;
            rail.pendingLcvDockOrders.forEach(function (o) {
                pinnedRailByLcv[parseInt(o.shipId, 10)] = rail.id;
            });
        });

        // rowLcvIds: the LCVs this dialog has a row for. A pending dock order for an
        // LCV NOT in this set is a cross-LCV order on some other rail we leave alone.
        let rowLcvIds: Record<number, boolean> = {};
        lcvs.forEach(function (l) { rowLcvIds[parseInt(l.id, 10)] = true; });

        // Rails available for the dialog to greedily assign newly-checked, NOT-yet-
        // pinned LCVs onto: not destroyed, not committed-occupied (lcvDocked), and
        // not already holding a pending dock order (which pins it to its own LCV).
        let baseFreeRailIds = rails.filter(function (r: ShipSystem) {
            if (railDestroyed(r)) return false;
            if (r.lcvDocked && r.lcvDocked.shipId) return false;
            if (Array.isArray(r.pendingLcvDockOrders) && r.pendingLcvDockOrders.length > 0) return false;
            return true;
        }).map(function (r) { return r.id; });

        // Centred section header, then the live capacity pill strip.
        window.$('<div class="multi-value-row" style="justify-content:center;"><span class="hangar-section-name">LCV Rails</span></div>').appendTo(container);
        let $capRow = window.$('<div class="multi-value-row hangarCapacityHeader" style="font-style:normal;"></div>');
        container.append($capRow);

        let checks: { lcv: Ship; lcvId: number; $chk: JQuery<HTMLElement> }[] = [];
        function railLabel(rail: ShipSystem, idx: number) {
            //Location-keyed ("LCV Rail Forward 1" …), shared across all LCV dialogs.
            return window.lcvRailLabel(carrier, rail);
        }

        // Recompute the pill strip from the current checkbox state:
        //  - destroyed rails read "destroyed" (grey, never 1/1).
        //  - a rail PINNED to a checked LCV reads 1/1 (its own LCV fills it).
        //  - base-occupied (committed lcvDocked, or pinned to a foreign LCV) read 1/1.
        //  - remaining checked LCVs that are NOT pinned fill base-free rails greedily.
        //  - overflow (more un-pinned checked LCVs than base-free rails) flagged red.
        function recompute() {
            //Pinned rails whose LCV is currently checked are "used by their own LCV";
            //un-pinned checked LCVs are the ones that still need a base-free rail.
            let unpinnedChecked = checks.filter(function (c) {
                return c.$chk.is(':checked') && pinnedRailByLcv[c.lcvId] == null;
            }).length;

            let freeIds = baseFreeRailIds.slice();
            let fillIds: Record<number, boolean> = {};
            for (let i = 0; i < unpinnedChecked && i < freeIds.length; i++) fillIds[itemAt(freeIds, i)] = true;
            let overflow = unpinnedChecked > freeIds.length;

            //Pinned rails are "filled" only while their own LCV stays checked.
            let pinnedFill: Record<number, boolean> = {};
            checks.forEach(function (c) {
                let pid = pinnedRailByLcv[c.lcvId];
                if (pid != null && c.$chk.is(':checked')) pinnedFill[pid] = true;
            });

            let $pills = window.$('<span class="hangar-capacity-pills"></span>');
            rails.forEach(function (rail: ShipSystem, idx) {
                if (railDestroyed(rail)) {
                    window.$('<span class="hangar-capacity-pill" style="color:#ff7070;"></span>')
                        .text(railLabel(rail, idx) + ': Destroyed')
                        .appendTo($pills);
                    return;
                }
                let occupied = (rail.lcvDocked && rail.lcvDocked.shipId)
                    || !!pinnedFill[rail.id]
                    || !!fillIds[rail.id];
                //A rail pinned to a FOREIGN (non-row) LCV is occupied too — that's a
                //cross-LCV dock order this dialog leaves alone. (A rail pinned to one
                //of THIS dialog's LCVs is covered by pinnedFill above, gated on its
                //checkbox.)
                if (!occupied && Array.isArray(rail.pendingLcvDockOrders)) {
                    occupied = rail.pendingLcvDockOrders.some(function (o) { return !rowLcvIds[parseInt(o.shipId, 10)]; });
                }
                let used = occupied ? 1 : 0;
                let color = used > 0 ? '#ffff80' : '#bdbdbd';
                window.$('<span class="hangar-capacity-pill" style="color:' + color + ';"></span>')
                    .text(railLabel(rail, idx) + ': ' + used + '/1')
                    .appendTo($pills);
            });
            if ($pills.children().length === 0) $pills.append('<span style="color:#bdbdbd;">none</span>');
            $capRow.empty().append('<span class="hangar-capacity-label">LCV rail capacity:</span>').append($pills);
            return overflow;
        }

        lcvs.forEach(function (lcv) {
            let lcvId = parseInt(lcv.id, 10);
            let preChecked = !!queuedLcvIds[lcvId];
            // Checkbox + name kept together, centred (center + gap; the row
            // default space-between would otherwise split them to the edges).
            let row = window.$('<div class="multi-value-row" style="justify-content:center; gap:8px;"></div>');
            let $chk = window.$('<input type="checkbox" class="lcvRecoverCheck">');
            if (preChecked) $chk.prop('checked', true);
            let $labelSpan = window.$('<span class="multi-value-label" style="flex:0 0 auto; text-align:left; margin:0;"><span class="hangar-craft-name"></span></span>');
            $labelSpan.find('.hangar-craft-name').text(lcv.name);
            $chk.appendTo(row);
            $labelSpan.appendTo(row);
            container.append(row);
            checks.push({ lcv: lcv, lcvId: lcvId, $chk: $chk });
            $chk.on('change', recompute);   //live pill update only — no commit yet
        });
        recompute();   //seed pills from pre-checked state

        function commit() {
            // Unchecked → clear any prior order (un-declare). A checked LCV that's
            // PINNED to a rail (docked via its own menu, e.g. Starboard) KEEPS that
            // rail — we don't clear+reassign it, so the dialog can't silently move it
            // onto Forward 1. Only checked, NOT-pinned LCVs are assigned greedily
            // onto the base-free rails.
            checks.forEach(function (c) {
                let checked = c.$chk.is(':checked');
                let pinned = pinnedRailByLcv[c.lcvId] != null;
                if (!checked || !pinned) window.clearQueuedLcvDock(c.lcv);   //pinned+checked: leave its order intact
            });

            let freeIds = baseFreeRailIds.slice();
            let slot = 0;
            checks.forEach(function (c) {
                if (!c.$chk.is(':checked')) return;
                if (pinnedRailByLcv[c.lcvId] != null) return;   //already on its chosen rail — leave it
                if (slot >= freeIds.length) return;   //overflow — silently skipped (recompute warned)
                let rail = getSystemArray(carrier).filter(function (s) { return s.id === freeIds[slot]; })[0];
                slot++;
                if (!rail) return;
                if (!Array.isArray(rail.pendingLcvDockOrders)) rail.pendingLcvDockOrders = [];
                rail.pendingLcvDockOrders = [{ shipId: c.lcvId, thrustLeft: window.lcvRemainingThrust(c.lcv) }];
                rail.pendingLcvDockOrdersDirty = true;
                if (typeof rail.refreshHangarTooltip === 'function') rail.refreshHangarTooltip();
            });
            if (typeof window.refreshFiringHangarTooltips === 'function') window.refreshFiringHangarTooltips();
        }

        return { count: lcvs.length, commit: commit, hasOverflow: function () { return recompute(); } };
    },

    // Standalone LCV-recover dialog (used by the LCV-rail icon click and as a
    // fallback). Wraps appendLcvRecoverSection; OK commits, cancel discards.
    lcvRecover: function lcvRecover(carrier: Ship) {
        if (!carrier) return;
        //Carry the hangarRecover class so the LCV rows inherit the same dialog-
        //specific CSS as the fighter recover dialog ((window.confirm as unknown as ConfirmSelf).css).
        let e = window.$('<div class="confirm error multi-value-confirm hangar-confirm hangarRecover lcvRecover"><div class="ui"><div class="confirmok"></div><div class="confirmcancel"></div></div></div>');
        window.$('<div class="multi-value-header">Recover LCVs onto ' + carrier.name + '</div>').prependTo(e);
        let container = window.$('<div class="multi-value-container"></div>').insertAfter(e.find('.multi-value-header'));
        let section = (window.confirm as unknown as ConfirmSelf).appendLcvRecoverSection(container, carrier);
        if (section.count === 0) {
            window.$('<div class="multi-value-row"><span class="multi-value-label" style="font-style:normal;">No eligible LCVs in this hex.</span></div>').appendTo(container);
        }
        window.$(".confirmok", e).on("click", function () {
            if (section.hasOverflow && section.hasOverflow()) {
                alert('More LCVs selected than free rails. Uncheck some and try again.');
                return;
            }
            section.commit();
            e.remove();
        });
        window.$(".confirmcancel", e).on("click", function () { e.remove(); });
        e.appendTo("body").fadeIn(250);
    },

    // Appends an LCV-launch section into an existing dialog $container: a centred
    // "LCV Rails" header, then one CHECKBOX row per occupied launchable rail
    // (each rail holds exactly one LCV, so a checkbox — not a 0/1 number input —
    // is the natural control; no redundant capacity note). DEFERS commit — the
    // returned commit() writes pendingLcvLaunchOrders on OK. Returns
    // { count, commit } (count 0 if no launchable LCV rail).
    appendLcvLaunchSection: function appendLcvLaunchSection(container: JQuery<HTMLElement>, carrier: Ship): DialogSection {
        let noop: DialogSection = { count: 0, commit: function () {} };
        if (!carrier || !Array.isArray(carrier.systems)) return noop;
        let rails = carrier.systems.filter(function (s) { return window.lcvRailLaunchable(carrier, s); });
        if (rails.length === 0) return noop;

        // Centred section header.
        window.$('<div class="multi-value-row" style="justify-content:center;"><span class="hangar-section-name">LCV Rails</span></div>').appendTo(container);

        let rowData: { $chk: JQuery<HTMLElement>; rail: ShipSystem; lcvId: number | null }[] = [];
        rails.forEach(function (rail: ShipSystem, i) {
            let lcvId = rail.lcvDocked && rail.lcvDocked.shipId ? parseInt(rail.lcvDocked.shipId, 10) : null;
            let lcv = lcvId ? window.gamedata.getShip(lcvId) : null;
            let name = lcv ? lcv.name : 'LCV';
            //Location-keyed label (shared); keys off the FULL rail list so it stays
            //correct even though `rails` here is only the launchable subset.
            let railName = window.lcvRailLabel(carrier, rail) + ': ';
            let preChecked = Array.isArray(rail.pendingLcvLaunchOrders) && rail.pendingLcvLaunchOrders.length > 0;

            // center + gap keeps the checkbox and name together, centred (the
            // row's default space-between would split them to the edges).
            let row = window.$('<div class="multi-value-row" style="justify-content:center; gap:8px;"></div>');
            let $chk = window.$('<input type="checkbox" class="lcvLaunchCheck">');
            if (preChecked) $chk.prop('checked', true);
            let $labelSpan = window.$('<span class="multi-value-label" style="flex:0 0 auto; text-align:left; margin:0;"><span class="hangar-craft-name"></span></span>');
            $labelSpan.find('.hangar-craft-name').text(railName + name);
            $chk.appendTo(row);
            $labelSpan.appendTo(row);
            container.append(row);
            rowData.push({ $chk: $chk, rail: rail, lcvId: lcvId });
        });

        function commit() {
            rowData.forEach(function (rd) {
                let launch = rd.$chk.is(':checked');
                if (!Array.isArray(rd.rail.pendingLcvLaunchOrders)) rd.rail.pendingLcvLaunchOrders = [];
                rd.rail.pendingLcvLaunchOrders = (launch && rd.lcvId) ? [{ shipId: rd.lcvId }] : [];
                rd.rail.pendingLcvLaunchOrdersDirty = true;
                if (typeof rd.rail.refreshHangarTooltip === 'function') rd.rail.refreshHangarTooltip();
            });
            if (typeof window.refreshFiringHangarTooltips === 'function') window.refreshFiringHangarTooltips();
        }

        return { count: rails.length, commit: commit };
    },

    // Appends a DEPLOYMENT-phase LCV un-dock section into an existing dialog
    // $container: a centred "LCV Rails" header, then one CHECKBOX row per rail
    // that currently holds a pending deploy-dock LCV (pendingLcvDeployStartOrders),
    // pre-checked. Unchecking + OK calls DeploymentDock.unqueueLcvDeployDock so the
    // LCV is released back onto the map (no board position yet — the player places
    // it). DEFERS commit — the returned commit() applies the un-checks on OK.
    // Returns { count, commit } (count 0 if no deploy-docked LCV rail). Mirrors
    // appendLcvLaunchSection's shape so hangarDeployDock can fold it in.
    appendLcvDeployDockSection: function appendLcvDeployDockSection(container: JQuery<HTMLElement>, carrier: Ship): DialogSection {
        let noop: DialogSection = { count: 0, commit: function () {} };
        if (!carrier || !Array.isArray(carrier.systems)) return noop;
        if (!window.isLCVRailSystem) return noop;

        // Rails holding a pending deploy-dock LCV this session.
        let rails = carrier.systems.filter(function (s: ShipSystem) {
            return window.isLCVRailSystem(s)
                && Array.isArray(s.pendingLcvDeployStartOrders)
                && s.pendingLcvDeployStartOrders.length > 0;
        });
        if (rails.length === 0) return noop;

        window.$('<div class="multi-value-row" style="justify-content:center;"><span class="hangar-section-name">LCV Rails</span></div>').appendTo(container);

        let rowData: { $chk: JQuery<HTMLElement>; rail: ShipSystem; lcv: Ship | null }[] = [];
        rails.forEach(function (rail: ShipSystem) {
            let lcvId = parseInt(firstOf(rail.pendingLcvDeployStartOrders).shipId, 10);
            let lcv = lcvId ? window.gamedata.getShip(lcvId) : null;
            let name = (lcv && lcv.name) ? lcv.name : 'LCV';
            //Location-keyed label ("LCV Rail Forward 1" …) shared with all dialogs.
            let railName = window.lcvRailLabel(carrier, rail) + ': ';

            let row = window.$('<div class="multi-value-row" style="justify-content:center; gap:8px;"></div>');
            let $chk = window.$('<input type="checkbox" class="lcvDeployDockCheck">');
            $chk.prop('checked', true);   //docked here now → checked; uncheck to release
            let $labelSpan = window.$('<span class="multi-value-label" style="flex:0 0 auto; text-align:left; margin:0;"><span class="hangar-craft-name"></span></span>');
            $labelSpan.find('.hangar-craft-name').text(railName + name);
            $chk.appendTo(row);
            $labelSpan.appendTo(row);
            container.append(row);
            rowData.push({ $chk: $chk, rail: rail, lcv: lcv });
        });

        function commit() {
            rowData.forEach(function (rd) {
                //Still checked → leave the deploy-dock queued. Unchecked → release the
                //LCV back to the map via DeploymentDock (clears the rail's pending
                //order AND the LCV's pendingLcvDeployDock marker).
                if (rd.$chk.is(':checked')) return;
                if (rd.lcv && window.DeploymentDock
                    && typeof window.DeploymentDock.unqueueLcvDeployDock === 'function') {
                    window.DeploymentDock.unqueueLcvDeployDock(rd.lcv);
                }
            });
        }

        return { count: rails.length, commit: commit };
    },

    // Standalone LCV-launch dialog (LCV-rail icon click / fallback). Wraps
    // appendLcvLaunchSection; OK commits, cancel discards.
    lcvLaunch: function lcvLaunch(carrier: Ship) {
        if (!carrier) return;
        //Carry the hangarLaunch class so the LCV rows inherit the same launch-
        //dialog CSS (section-header indent etc.) as the fighter launch dialog.
        let e = window.$('<div class="confirm error multi-value-confirm hangar-confirm hangarLaunch lcvLaunch"><div class="ui"><div class="confirmok"></div><div class="confirmcancel"></div></div></div>');
        window.$('<div class="multi-value-header">Launch LCVs from ' + carrier.name + '</div>').prependTo(e);
        let container = window.$('<div class="multi-value-container"></div>').insertAfter(e.find('.multi-value-header'));
        let section = (window.confirm as unknown as ConfirmSelf).appendLcvLaunchSection(container, carrier);
        if (section.count === 0) {
            window.$('<div class="multi-value-row"><span class="multi-value-label" style="font-style:normal;">No launchable LCVs on this carrier.</span></div>').appendTo(container);
        }
        window.$(".confirmok", e).on("click", function () { section.commit(); e.remove(); });
        window.$(".confirmcancel", e).on("click", function () { e.remove(); });
        e.appendTo("body").fadeIn(250);
    },

    // === Docking Bay (WALKERS_OF_SIGMA_PLAN.md 3.14, Stage 16) — whole-ship dialogs ===
    //
    // The LCV-rail dialogs above with a LIST instead of one slot. A Docking Bay is a plain
    // Hangar on this side, so its ship orders ride their own queues on the bay -
    // pendingBayShipDockOrders / pendingBayShipLaunchOrders / pendingBayShipDeployStartOrders,
    // each [{shipId, boxes, phpclass(, thrustLeft)}] - serialised by Hangar.doIndividualNotesTransfer
    // and resolved end-of-turn by HangarOps::processBayShipDockOrders / processBayShipLaunchOrders.
    // Every check here is the client half of one there: one pool of boxes shared with the
    // fighters, a launch rate a ship pays in BOXES, and one craft type per turn.

    // "Carrier — Docking Bay" (numbered only if a hull ever carries more than one).
    bayShipLabel: function bayShipLabel(carrier: Ship | null, bay: ShipSystem) {
        let bays = (carrier && Array.isArray(carrier.systems))
            ? carrier.systems.filter(function (s) { return window.HangarShared.isDockingBaySys(s); }) : [];
        let name = bays.length > 1 ? 'Docking Bay ' + (bays.indexOf(bay) + 1) : 'Docking Bay';
        return carrier ? carrier.name + ' — ' + name : name;
    },

    // THE one verdict behind both the greyed rows and the OK-time guard: why $bay cannot take the
    // ship rows ticked in $checks ({bay, boxes, cls, $chk}) plus $extra (a row not ticked yet, or
    // null), as {msg, short}, or null. $baseFor(bay) -> {free, used}: the room with the dialog's own
    // queued rows handed back, and how many ship moves the OTHER queue has already spent from the
    // per-class rate this turn; $otherClass(bay) -> the ship class that other queue (launches for a
    // recover dialog, docks for a launch dialog) has claimed the bay for, or null; $fighterClaim(bay)
    // -> true while fighters use the bay this turn (default: their queued orders - a dialog that
    // edits fighter orders of its own passes its LIVE rows instead).
    bayShipBayProblem: function bayShipBayProblem(checks: BayShipCheck[], bay: ShipSystem, extra: BayShipCheck | null, baseFor: BayBaseFor, otherClass: BayOtherClass, fighterClaim?: (bay: ShipSystem) => boolean) {
        let t: { boxes: number; count: number; classes: string[] } = { boxes: 0, count: 0, classes: [] };
        checks.forEach(function (c) {
            if (c.bay !== bay || !(c === extra || c.$chk.is(':checked'))) return;
            t.boxes += c.boxes;
            t.count++;
            if (t.classes.indexOf(c.cls) === -1) t.classes.push(c.cls);
        });
        if (t.count === 0) return null;

        if (fighterClaim ? fighterClaim(bay) : window.HangarShared.bayClaimedByFighters(bay)) {
            return { msg: 'Fighters are launching or being recovered through the Docking Bay this turn - only one type of craft may use it per turn.',
                     short: 'fighters are using the bay this turn' };
        }
        let other = otherClass(bay);
        if (t.classes.length > 1 || (other && t.classes[0] !== other)) {
            //The class the bay is already taken by: the other queue's, else a ticked row's.
            let held = other || t.classes.filter(function (cls) { return !extra || cls !== extra.cls; })[0];
            return { msg: 'Only one type of craft may launch or be recovered through the Docking Bay per turn.',
                     short: (held || 'another type') + ' only this turn' };
        }
        let base = baseFor(bay);
        if (t.boxes > base.free) {
            let left = base.free - (t.boxes - (extra ? extra.boxes : 0));
            return { msg: 'Not enough room in the Docking Bay (' + t.boxes + ' boxes needed, ' + base.free + ' free).',
                     short: 'not enough room (' + Math.max(0, left) + ' boxes left)' };
        }
        let cls = t.classes[0] as string; // t.count > 0 above, so one class at least
        let rate = parseInt((bay.shipLaunchRates || {})[cls], 10) || 0;
        if (t.count + base.used > rate) {
            let per = rate + ' ' + cls + (rate === 1 ? '' : 's') + ' per turn';
            return { msg: 'The Docking Bay can launch or recover only ' + per + ', launches and recoveries together.',
                     short: 'limit of ' + per + ' reached' };
        }
        return null;
    },

    // The OK-time guard: the first problem with what is ticked, as a message, or null. With the
    // rows greyed (refitBayShipRows) it is only reachable from a state the dialog OPENED in.
    bayShipSelectionProblem: function bayShipSelectionProblem(checks: BayShipCheck[], baseFor: BayBaseFor, otherClass: BayOtherClass, fighterClaim?: (bay: ShipSystem) => boolean) {
        let bays: ShipSystem[] = [];
        checks.forEach(function (c) { if (c.$chk.is(':checked') && bays.indexOf(c.bay) === -1) bays.push(c.bay); });
        for (let i = 0; i < bays.length; i++) {
            let p = (window.confirm as unknown as ConfirmSelf).bayShipBayProblem(checks, bays[i] as ShipSystem, null, baseFor, otherClass, fighterClaim);
            if (p) return p.msg;
        }
        return null;
    },

    // Grey out (or restore) one dialog row and say why - the Reinforcement Manifest's convention
    // (user request 2026-09-11: grey what is no longer valid instead of refusing at OK). The
    // controls are disabled, the row dimmed, and the reason is both its tooltip and a note after
    // its label (a tooltip alone is invisible on a touch screen).
    setDialogRowBlocked: function setDialogRowBlocked($row: JQuery<HTMLElement>, $controls: JQuery<HTMLElement>, $why?: JQuery<HTMLElement> | null, reason?: string | null) {
        $controls.prop('disabled', !!reason);
        $row.css('opacity', reason ? 0.5 : '')
            .attr('title', reason ? reason.charAt(0).toUpperCase() + reason.slice(1) : null);
        if ($why) $why.text(reason ? ' - ' + reason : '');
    },

    // Re-grey a Docking Bay section's ship rows: every UNticked row that could not be added to
    // what is ticked (bayShipBayProblem with it as $extra). A ticked row is never greyed, so a
    // selection can always be undone.
    refitBayShipRows: function refitBayShipRows(checks: BayShipCheck[], baseFor: BayBaseFor, otherClass: BayOtherClass, fighterClaim?: (bay: ShipSystem) => boolean) {
        checks.forEach(function (c) {
            let p = c.$chk.is(':checked') ? null
                : (window.confirm as unknown as ConfirmSelf).bayShipBayProblem(checks, c.bay, c, baseFor, otherClass, fighterClaim);
            (window.confirm as unknown as ConfirmSelf).setDialogRowBlocked(c.$row, c.$chk, c.$why, p ? p.short : null);
        });
    },

    // Dock dialog from a ship's own "Enter Hangar" button: one row per eligible bay, mutually
    // exclusive. Unchecking the queued one un-declares the dock.
    bayShipDock: function bayShipDock(ship: Ship) {
        if (!ship || typeof window.findEligibleBaysForShipDock !== 'function') return;
        let choices: { carrier: Ship; bay: ShipSystem }[] = [];
        window.findEligibleBaysForShipDock(ship).forEach(function (c) {
            c.bays.forEach(function (bay) { choices.push({ carrier: c.ship, bay: bay }); });
        });
        //The queued bay stays offered even if it no longer qualifies, so it can be undone.
        let queued = window.bayQueuedDock(ship);
        if (queued && !choices.some(function (c) { return c.bay === queued.bay; })) {
            choices.unshift({ carrier: queued.carrier, bay: queued.bay });
        }
        if (choices.length === 0) return;

        let e = window.$('<div class="confirm error multi-value-confirm hangar-confirm lcvDock bayShipDock"><div class="ui"><div class="confirmok"></div><div class="confirmcancel"></div></div></div>');
        /* Stage 19 (3.14a): a two-turn class is offered like anything else, but the player has to be
           told what they are committing to BEFORE they tick it - the ship takes hold of the
           carrier's aft this turn and is not aboard until the end of the next, and spends that turn
           unable to steer or fire with the carrier's aft hits landing on it. */
        let twoTurn = choices.some(function (c) { return window.HangarShared.bayShipIsTwoTurn(c.bay, ship.phpclass); });
        window.$('<div class="multi-value-header"></div>')
            .text('Dock ' + ship.name + ' (' + window.bayShipBoxes(ship) + ' boxes)' + (twoTurn ? ' — 2-turn procedure' : ''))
            .prependTo(e);
        if (twoTurn) { //I don't really think this note is necessary.
            //$('<div class="multi-value-row" style="justify-content:center;"><span class="multi-value-label" style="font-style:normal;">Rides the carrier\'s aft for one turn: it cannot steer or fire, and hits on the carrier\'s aft section are rolled on it instead.</span></div>')
            //    .insertAfter(e.find('.multi-value-header'));
        }
        let container = window.$('<div class="multi-value-container"></div>').insertAfter(e.find('.multi-value-header'));

        let rowChecks: { $chk: JQuery<HTMLElement>; choice: { carrier: Ship; bay: ShipSystem } }[] = [];
        choices.forEach(function (choice) {
            let free = window.bayFreeBoxesForShips(choice.carrier, choice.bay, ship.id);
            let row = window.$('<div class="multi-value-row" style="justify-content:center; gap:8px;"></div>');
            let $chk = window.$('<input type="checkbox" class="lcvDockCheck">');
            if (queued && choice.bay === queued.bay) $chk.prop('checked', true);
            let $labelSpan = window.$('<span class="multi-value-label" style="flex:0 0 auto; text-align:left; margin:0;"><span class="hangar-craft-name"></span></span>');
            $labelSpan.find('.hangar-craft-name').text((window.confirm as unknown as ConfirmSelf).bayShipLabel(choice.carrier, choice.bay) + ': ' + free + ' boxes free');
            $chk.appendTo(row);
            $labelSpan.appendTo(row);
            container.append(row);
            rowChecks.push({ $chk: $chk, choice: choice });
            $chk.on('change', function () {
                if ($chk.is(':checked')) rowChecks.forEach(function (rc) { if (rc.$chk !== $chk) rc.$chk.prop('checked', false); });
            });
        });

        window.$(".confirmok", e).on("click", function () {
            window.clearQueuedBayShipDock(ship);
            let picked = rowChecks.filter(function (rc) { return rc.$chk.is(':checked'); })[0];
            if (picked) {
                let bay = picked.choice.bay;
                if (!Array.isArray(bay.pendingBayShipDockOrders)) bay.pendingBayShipDockOrders = [];
                bay.pendingBayShipDockOrders.push(window.bayShipOrderFor(ship, true));
                bay.pendingBayShipDockOrdersDirty = true;
                if (typeof bay.refreshHangarTooltip === 'function') bay.refreshHangarTooltip();
            }
            if (typeof window.refreshFiringHangarTooltips === 'function') window.refreshFiringHangarTooltips();
            e.remove();
        });
        window.$(".confirmcancel", e).on("click", function () { e.remove(); });
        e.appendTo("body").fadeIn(250);
    },

    // Carrier-side recover section: one checkbox row per ship in the hex that meets the dock
    // conditions (plus any already queued here, so it can be un-declared), with a live room /
    // rate readout per bay. DEFERRED commit, like appendLcvRecoverSection. hasOverflow() returns
    // the first problem as a MESSAGE (or null); selectedBayIds() lets the host refuse fighters
    // and ships through one bay in the same dialog.
    // $opts (optional): fighterClaim(bay) - see bayShipBayProblem - and onChange(), called after a
    // row is ticked or unticked, so a host dialog can re-grey its own fighter rows.
    appendBayShipRecoverSection: function appendBayShipRecoverSection(container: JQuery<HTMLElement>, carrier: Ship, opts?: BayShipSectionOptions): BayShipSection {
        opts = opts || {};
        let noop: BayShipSection = { count: 0, commit: function () {}, hasOverflow: function () { return null; }, selectedBayIds: function () { return {}; }, refit: function () {} };
        if (!carrier || !Array.isArray(carrier.systems) || typeof window.findEligibleBayShipsForRecover !== 'function') return noop;

        let rows = window.findEligibleBayShipsForRecover(carrier);   //[{ship, bay}]
        let queuedHere: Record<number, boolean> = {};
        carrier.systems.forEach(function (bay: ShipSystem) {
            if (!window.HangarShared.isDockingBaySys(bay) || !Array.isArray(bay.pendingBayShipDockOrders)) return;
            bay.pendingBayShipDockOrders.forEach(function (o) {
                let qid = parseInt(o.shipId, 10);
                queuedHere[qid] = true;
                if (rows.some(function (r) { return parseInt(r.ship.id, 10) === qid; })) return;
                let qs = window.gamedata.getShip(qid);
                if (qs) rows.push({ ship: qs, bay: bay });
            });
        });
        if (rows.length === 0) return noop;

        let rowIds: Record<number, boolean> = {};
        rows.forEach(function (r) { rowIds[parseInt(r.ship.id, 10)] = true; });

        //Room with THIS dialog's queued rows handed back - they are what it edits - and the ship
        //moves this turn's queued LAUNCHES have already spent from the per-class rate.
        function baseFor(bay: ShipSystem) {
            let free = window.bayFreeBoxesForShips(carrier, bay, null);
            (bay.pendingBayShipDockOrders || []).forEach(function (o) {
                if (rowIds[parseInt(o.shipId, 10)]) free += window.bayOrderBoxes(o);
            });
            return { free: free, used: (bay.pendingBayShipLaunchOrders || []).length };
        }
        function otherClass(bay: ShipSystem) {
            let l = bay.pendingBayShipLaunchOrders;
            return (Array.isArray(l) && l.length > 0) ? window.bayOrderClass(l[0]) : null;
        }

        window.$('<div class="multi-value-row" style="justify-content:center;"><span class="hangar-section-name">Docking Bay</span></div>').appendTo(container);
        let $capRow = window.$('<div class="multi-value-row hangarCapacityHeader" style="font-style:normal;"></div>');
        container.append($capRow);

        let checks: (BayShipCheck & { ship: Ship })[] = [];
        function recompute() {
            let bays: ShipSystem[] = [];
            checks.forEach(function (c) { if (bays.indexOf(c.bay) === -1) bays.push(c.bay); });
            let $pills = window.$('<span class="hangar-capacity-pills"></span>');
            bays.forEach(function (bay) {
                let used = 0;
                checks.forEach(function (c) { if (c.bay === bay && c.$chk.is(':checked')) used += c.boxes; });
                let base = baseFor(bay);
                window.$('<span class="hangar-capacity-pill"></span>')
                    .css('color', used > base.free ? '#ff7070' : (used > 0 ? '#ffff80' : '#bdbdbd'))
                    .text((window.confirm as unknown as ConfirmSelf).bayShipLabel(null, bay) + ': ' + Math.max(0, base.free - used) + ' boxes free')
                    .appendTo($pills);
            });
            $capRow.empty().append('<span class="hangar-capacity-label">Docking Bay:</span>').append($pills);
            (window.confirm as unknown as ConfirmSelf).refitBayShipRows(checks, baseFor, otherClass, (opts as BayShipSectionOptions).fighterClaim); // opts = opts || {} above; a hoisted function declaration does not keep that narrowing
        }
        function changed() {
            recompute();
            if ((opts as BayShipSectionOptions).onChange) (opts as BayShipSectionOptions).onChange!(); // (see above); onChange! as the line checks it first
        }

        rows.forEach(function (r) {
            let shipId = parseInt(r.ship.id, 10);
            let boxes = window.bayShipBoxes(r.ship);
            let row = window.$('<div class="multi-value-row" style="justify-content:center; gap:8px;"></div>');
            let $chk = window.$('<input type="checkbox" class="lcvRecoverCheck">');
            if (queuedHere[shipId]) $chk.prop('checked', true);
            let $labelSpan = window.$('<span class="multi-value-label" style="flex:0 0 auto; text-align:left; margin:0;"><span class="hangar-craft-name"></span></span>');
            let perTurn = parseInt((r.bay.shipLaunchRates || {})[String(r.ship.phpclass)], 10) || 0;
            $labelSpan.find('.hangar-craft-name').text(r.ship.name + ' (' + boxes + ' boxes, ' + perTurn + ' per turn)');
            let $why = window.$('<span class="multi-value-max bay-row-why"></span>').appendTo($labelSpan);
            $chk.appendTo(row);
            $labelSpan.appendTo(row);
            container.append(row);
            checks.push({ ship: r.ship, bay: r.bay, boxes: boxes, cls: String(r.ship.phpclass), $chk: $chk, $row: row, $why: $why });
            $chk.on('change', changed);
        });
        recompute();

        function commit() {
            //A checked row is rewritten here; an unchecked one is cleared only if it was queued
            //HERE - a dock the player queued into another carrier is left alone.
            checks.forEach(function (c) {
                if (c.$chk.is(':checked') || queuedHere[parseInt(c.ship.id, 10)]) window.clearQueuedBayShipDock(c.ship);
            });
            checks.forEach(function (c) {
                if (!c.$chk.is(':checked')) return;
                if (!Array.isArray(c.bay.pendingBayShipDockOrders)) c.bay.pendingBayShipDockOrders = [];
                c.bay.pendingBayShipDockOrders.push(window.bayShipOrderFor(c.ship, true));
                c.bay.pendingBayShipDockOrdersDirty = true;
                if (typeof c.bay.refreshHangarTooltip === 'function') c.bay.refreshHangarTooltip();
            });
            if (typeof window.refreshFiringHangarTooltips === 'function') window.refreshFiringHangarTooltips();
        }
        function selectedBayIds() {
            let ids: Record<number, boolean> = {};
            checks.forEach(function (c) { if (c.$chk.is(':checked')) ids[c.bay.id] = true; });
            return ids;
        }
        return {
            count: checks.length,
            commit: commit,
            hasOverflow: function () { return (window.confirm as unknown as ConfirmSelf).bayShipSelectionProblem(checks, baseFor, otherClass, opts.fighterClaim); },
            selectedBayIds: selectedBayIds,
            refit: recompute
        };
    },

    // Launch section: one checkbox row per ship that may leave a bay this turn. Same shape and
    // return value as appendBayShipRecoverSection. Room is no question for a ship on its way out,
    // only the launch rate, which launches and docks share.
    appendBayShipLaunchSection: function appendBayShipLaunchSection(container: JQuery<HTMLElement>, carrier: Ship, opts?: BayShipSectionOptions): BayShipSection {
        opts = opts || {};
        let noop: BayShipSection = { count: 0, commit: function () {}, hasOverflow: function () { return null; }, selectedBayIds: function () { return {}; }, refit: function () {} };
        if (!carrier || !Array.isArray(carrier.systems) || typeof window.bayLaunchableShips !== 'function') return noop;
        let rows: { bay: ShipSystem; entry: DockedShipRecord }[] = [];
        carrier.systems.forEach(function (bay) {
            if (!window.HangarShared.isDockingBaySys(bay)) return;
            window.bayLaunchableShips(carrier, bay).forEach(function (entry) { rows.push({ bay: bay, entry: entry }); });
        });
        if (rows.length === 0) return noop;

        //Room is no question for a ship on its way out; the rate is shared with this turn's docks.
        function baseFor(bay: ShipSystem) {
            return { free: Infinity, used: (bay.pendingBayShipDockOrders || []).length };
        }
        function otherClass(bay: ShipSystem) {
            let d = bay.pendingBayShipDockOrders;
            return (Array.isArray(d) && d.length > 0) ? window.bayOrderClass(d[0]) : null;
        }

        window.$('<div class="multi-value-row" style="justify-content:center;"><span class="hangar-section-name">Docking Bay</span></div>').appendTo(container);
        let $capRow = window.$('<div class="multi-value-row hangarCapacityHeader" style="font-style:normal;"></div>');
        container.append($capRow);

        let checks: (BayShipCheck & { shipId: number })[] = [];
        function recompute() {
            let bays: ShipSystem[] = [];
            checks.forEach(function (c) { if (bays.indexOf(c.bay) === -1) bays.push(c.bay); });
            let $pills = window.$('<span class="hangar-capacity-pills"></span>');
            bays.forEach(function (bay) {
                let picked = checks.filter(function (c) { return c.bay === bay && c.$chk.is(':checked'); });
                let cls = picked.length ? (picked[0] as BayShipCheck).cls : null;
                let rate = cls ? (parseInt((bay.shipLaunchRates || {})[cls], 10) || 0) : 0;
                let over = cls && picked.length + baseFor(bay).used > rate;
                window.$('<span class="hangar-capacity-pill"></span>')
                    .css('color', over ? '#ff7070' : (picked.length > 0 ? '#ffff80' : '#bdbdbd'))
                    .text((window.confirm as unknown as ConfirmSelf).bayShipLabel(null, bay) + ': '
                        + (cls ? picked.length + ' of ' + rate + ' ' + cls + ' per turn' : 'none selected'))
                    .appendTo($pills);
            });
            $capRow.empty().append('<span class="hangar-capacity-label">Docking Bay:</span>').append($pills);
            (window.confirm as unknown as ConfirmSelf).refitBayShipRows(checks, baseFor, otherClass, (opts as BayShipSectionOptions).fighterClaim); // opts = opts || {} above; a hoisted function declaration does not keep that narrowing
        }
        function changed() {
            recompute();
            if ((opts as BayShipSectionOptions).onChange) (opts as BayShipSectionOptions).onChange!(); // (see above); onChange! as the line checks it first
        }

        rows.forEach(function (r) {
            let shipId = parseInt(r.entry.shipId, 10);
            let s = window.gamedata.getShip(shipId);
            let boxes = parseInt(r.entry.boxes || 0, 10);
            let pre = Array.isArray(r.bay.pendingBayShipLaunchOrders)
                && r.bay.pendingBayShipLaunchOrders.some(function (o) { return parseInt(o.shipId, 10) === shipId; });
            let row = window.$('<div class="multi-value-row" style="justify-content:center; gap:8px;"></div>');
            let $chk = window.$('<input type="checkbox" class="lcvLaunchCheck">');
            if (pre) $chk.prop('checked', true);
            let $labelSpan = window.$('<span class="multi-value-label" style="flex:0 0 auto; text-align:left; margin:0;"><span class="hangar-craft-name"></span></span>');
            //Stage 19: the same warning on the way out - it leaves the bay this turn but does not
            //separate until the end of the next, and rides the aft in between.
            let twoTurnOut = window.HangarShared.bayShipIsTwoTurn(r.bay, r.entry.phpclass);
            $labelSpan.find('.hangar-craft-name').text((s && s.name ? s.name : 'Ship ' + shipId)
                + ' (' + boxes + ' boxes' + (twoTurnOut ? ', 2-turn procedure' : '') + ')');
            let $why = window.$('<span class="multi-value-max bay-row-why"></span>').appendTo($labelSpan);
            $chk.appendTo(row);
            $labelSpan.appendTo(row);
            container.append(row);
            checks.push({ shipId: shipId, bay: r.bay, boxes: boxes, cls: String(r.entry.phpclass), $chk: $chk, $row: row, $why: $why });
            $chk.on('change', changed);
        });
        recompute();

        function commit() {
            let bays: ShipSystem[] = [];
            checks.forEach(function (c) { if (bays.indexOf(c.bay) === -1) bays.push(c.bay); });
            bays.forEach(function (bay) {
                bay.pendingBayShipLaunchOrders = checks
                    .filter(function (c) { return c.bay === bay && c.$chk.is(':checked'); })
                    .map(function (c) { return { shipId: c.shipId, boxes: c.boxes, phpclass: c.cls }; });
                bay.pendingBayShipLaunchOrdersDirty = true;
                if (typeof bay.refreshHangarTooltip === 'function') bay.refreshHangarTooltip();
            });
            if (typeof window.refreshFiringHangarTooltips === 'function') window.refreshFiringHangarTooltips();
        }
        function selectedBayIds() {
            let ids: Record<number, boolean> = {};
            checks.forEach(function (c) { if (c.$chk.is(':checked')) ids[c.bay.id] = true; });
            return ids;
        }
        return {
            count: checks.length,
            commit: commit,
            hasOverflow: function () { return (window.confirm as unknown as ConfirmSelf).bayShipSelectionProblem(checks, baseFor, otherClass, opts.fighterClaim); },
            selectedBayIds: selectedBayIds,
            refit: recompute
        };
    },

    // Standalone ship-launch dialog - a carrier whose only launchable craft are docked ships.
    bayShipLaunch: function bayShipLaunch(carrier: Ship) {
        if (!carrier) return;
        let e = window.$('<div class="confirm error multi-value-confirm hangar-confirm hangarLaunch lcvLaunch"><div class="ui"><div class="confirmok"></div><div class="confirmcancel"></div></div></div>');
        window.$('<div class="multi-value-header"></div>').text('Launch ships from ' + carrier.name).prependTo(e);
        let container = window.$('<div class="multi-value-container"></div>').insertAfter(e.find('.multi-value-header'));
        let section = (window.confirm as unknown as ConfirmSelf).appendBayShipLaunchSection(container, carrier);
        if (section.count === 0) {
            window.$('<div class="multi-value-row"><span class="multi-value-label" style="font-style:normal;">No docked ship can launch this turn.</span></div>').appendTo(container);
        }
        window.$(".confirmok", e).on("click", function () {
            let msg = section.hasOverflow();
            if (msg) { alert(msg); return; }
            section.commit();
            e.remove();
        });
        window.$(".confirmcancel", e).on("click", function () { e.remove(); });
        e.appendTo("body").fadeIn(250);
    },

    // DEPLOYMENT un-dock section: one pre-checked row per ship queued to start the battle in one
    // of $carrier's bays. Unchecking + OK releases it (DeploymentDock.unqueueBayShipDeployDock),
    // back to wherever it was placed, or unplaced. Same shape as appendLcvDeployDockSection.
    appendBayShipDeployDockSection: function appendBayShipDeployDockSection(container: JQuery<HTMLElement>, carrier: Ship): DialogSection {
        let noop: DialogSection = { count: 0, commit: function () {} };
        if (!carrier || !Array.isArray(carrier.systems)) return noop;
        let rows: { ship: Ship; boxes: number; $chk: JQuery<HTMLElement> }[] = [];
        carrier.systems.forEach(function (bay: ShipSystem) {
            if (!window.HangarShared.isDockingBaySys(bay) || !Array.isArray(bay.pendingBayShipDeployStartOrders)) return;
            bay.pendingBayShipDeployStartOrders.forEach(function (o) {
                let s = window.gamedata.getShip(o.shipId);
                if (s) rows.push({ ship: s, boxes: parseInt(o.boxes || 0, 10) } as { ship: Ship; boxes: number; $chk: JQuery<HTMLElement> }); // TYPE-ODDITY: pushed without $chk, which the row loop below sets before anything reads it
            });
        });
        if (rows.length === 0) return noop;

        window.$('<div class="multi-value-row" style="justify-content:center;"><span class="hangar-section-name">Docking Bay</span></div>').appendTo(container);
        rows.forEach(function (r) {
            let row = window.$('<div class="multi-value-row" style="justify-content:center; gap:8px;"></div>');
            r.$chk = window.$('<input type="checkbox" class="lcvDeployDockCheck">').prop('checked', true);
            //Arrived aboard a legacy-drive reinforcement: docked by rule, so not releasable.
            if (r.ship.forcedDeployDock) r.$chk.prop('disabled', true);
            let $labelSpan = window.$('<span class="multi-value-label" style="flex:0 0 auto; text-align:left; margin:0;"><span class="hangar-craft-name"></span></span>');
            $labelSpan.find('.hangar-craft-name').text(r.ship.name + ' (' + r.boxes + ' boxes)' + (r.ship.forcedDeployDock ? ' - arrives aboard' : ''));
            r.$chk.appendTo(row);
            $labelSpan.appendTo(row);
            container.append(row);
        });
        function commit() {
            rows.forEach(function (r) {
                if (r.$chk.is(':checked')) return;
                if (window.DeploymentDock && typeof window.DeploymentDock.unqueueBayShipDeployDock === 'function') {
                    window.DeploymentDock.unqueueBayShipDeployDock(r.ship);
                }
            });
        }
        return { count: rows.length, commit: commit };
    },

    // Deployment: more than one carrier in the hex can take $ship - pick one. $carriers is a list
    // of ships (each already known to accept it).
    bayShipDeployDockCarrierPicker: function bayShipDeployDockCarrierPicker(ship: Ship, carriers: Ship[]) {
        if (!ship || !Array.isArray(carriers) || carriers.length === 0) return;
        if (!window.DeploymentDock || typeof window.DeploymentDock.queueBayShipDeployDock !== 'function') return;
        let e = window.$('<div class="confirm error multi-value-confirm hangar-confirm hangarDeployCarrierPicker"><div class="ui"><div class="confirmok"></div><div class="confirmcancel"></div></div></div>');
        window.$('<div class="multi-value-header"></div>').text('Dock ' + ship.name + ' — choose carrier').prependTo(e);
        let container = window.$('<div class="multi-value-container"></div>').insertAfter(e.find('.multi-value-header'));
        let rowChecks: { $chk: JQuery<HTMLElement>; carrier: Ship }[] = [];
        carriers.forEach(function (carrier, idx) {
            let row = window.$('<div class="multi-value-row" style="justify-content:center; gap:8px;"></div>');
            let $chk = window.$('<input type="checkbox" class="lcvDeployDockCheck">');
            if (idx === 0) $chk.prop('checked', true);
            let $labelSpan = window.$('<span class="multi-value-label" style="flex:0 0 auto; text-align:left; margin:0;"><span class="hangar-craft-name"></span></span>');
            $labelSpan.find('.hangar-craft-name').text(carrier.name + ' — Docking Bay');
            $chk.appendTo(row);
            $labelSpan.appendTo(row);
            container.append(row);
            rowChecks.push({ $chk: $chk, carrier: carrier });
            $chk.on('change', function () {
                if ($chk.is(':checked')) rowChecks.forEach(function (rc) { if (rc.$chk !== $chk) rc.$chk.prop('checked', false); });
            });
        });
        window.$(".confirmok", e).on("click", function () {
            let picked = rowChecks.filter(function (rc) { return rc.$chk.is(':checked'); })[0];
            e.remove();
            if (picked && window.DeploymentDock.queueBayShipDeployDock(picked.carrier, ship)) {
                if (typeof window.refreshDeploymentUIForDeployStart === 'function') window.refreshDeploymentUIForDeployStart();
                if (typeof window.selectShipInDeploymentPhase === 'function') window.selectShipInDeploymentPhase(picked.carrier);
            }
        });
        window.$(".confirmcancel", e).on("click", function () { e.remove(); });
        e.appendTo("body").fadeIn(250);
    },

    // === Hangar Operations Stage 4: launch fighters/shuttles dialog ===
    //
    // Builds a per-hangar list of stored craft with size selectors and on
    // confirm pushes the picks into each hangar's pendingLaunchOrders array.
    // The Hangar's client-side doIndividualNotesTransfer (in baseSystems.js)
    // serialises pendingLaunchOrders into individualNotesTransfer right
    // before the gamedata POST — server's Hangar::doIndividualNotesTransfer
    // then persists them as hangarLaunchOrder notes for end-of-turn resolution.
    // Setting individualNotesTransfer DIRECTLY here would be wiped by the base
    // ShipSystem.doIndividualNotesTransfer at submit time.
    // === Hangar Operations Stage 21: no-split launch dialog ===
    //
    // A docked flight is ONE entry (with a dockedFlightId) on its primary bay,
    // its occupancy spanning bays. The dialog shows ONE row per docked flight
    // (not per phpclass-per-bay): the flight name, its docked size, and a 0–N
    // stepper. On OK each row emits {phpclass, size, dockedFlightId, direction}
    // onto the bay where its entry lives; the server's carrier-level launch
    // coalescer (processWholeFlightLaunches) resolves each by dockedFlightId —
    // full launch resurrects the ship, partial spawns a "- Split" K-flight and
    // shrinks the original in place.
    //
    // Catapults (single fighter, no dockedFlightId/occupancy) keep the simple
    // per-phpclass rows since they launch via the legacy per-bay path.
    hangarLaunch: function hangarLaunch(ship: Ship) {
        // Collect every hangar-family system. A bay is shown if it holds its own
        // craft OR is referenced by another bay's multi-bay occupancy (so a rail
        // holding 6 boxes of a flight hosted on a sibling rail still appears with
        // an accurate 6/6 header). Stage 21: a flight spanning two rails must show
        // BOTH rails, not just the host.
        let all: ShipSystem[] = [];
        for (const sys of valuesOf(ship.systems)) {
            if (!sys || (sys.name !== 'hangar' && sys.name !== 'catapult' && sys.name !== 'fighterRail')) continue;
            //Stage S (S-f): a ShadowHangar keeps name 'hangar' but never appears as a
            //launch source — its fighters leave only via the Fighter Bomb weapon.
            if (sys.isShadowHangar) continue;
            //A Docking Bay whose ships are being RECOVERED this turn launches no fighters (3.14).
            //Ships LAUNCHING from it are this dialog's own rows: it lists both and greys whichever
            //type the player has not picked (hangarLaunchNoSplit's refitBayConflicts).
            if (Array.isArray(sys.pendingBayShipDockOrders) && sys.pendingBayShipDockOrders.length > 0) continue;
            all.push(sys);
        }
        // Set of system ids referenced by any occupancy list on the ship.
        let occupiedIds: Record<number, boolean> = {};
        all.forEach(function (h) {
            if (!Array.isArray(h.hangarUsage)) return;
            h.hangarUsage.forEach(function (e) {
                if (Array.isArray(e.occupancy)) e.occupancy.forEach(function (o) { occupiedIds[parseInt(o.systemId, 10)] = true; });
            });
        });
        let hangars = all.filter(function (h) {
            let hasOwn = Array.isArray(h.hangarUsage) && h.hangarUsage.length > 0;
            return hasOwn || occupiedIds[parseInt(h.id, 10)];
        });
        if (hangars.length === 0) {
            //No fighter to launch - but a Docking Bay may still hold ships that can (3.14).
            if (typeof window.hasLaunchableBayShip === 'function' && window.hasLaunchableBayShip(ship)) {
                (window.confirm as unknown as ConfirmSelf).bayShipLaunch(ship);
            }
            return;
        }

        return (window.confirm as unknown as ConfirmSelf).hangarLaunchNoSplit(ship, hangars);
    },

    // Renders the Stage-21 per-docked-flight launch dialog.
    hangarLaunchNoSplit: function hangarLaunchNoSplit(ship: Ship, hangars: ShipSystem[]) {
        let bayLaunchSection: BayShipSection | undefined; //legacy `var`, hoisted: updateBudgets -> refitBayConflicts reads it (undefined) while the rows are built, before it is assigned below
        let e = window.$('<div class="confirm error multi-value-confirm hangar-confirm hangarLaunch"><div class="ui"><div class="confirmok"></div><div class="confirmcancel"></div></div></div>');
        window.$('<div class="multi-value-header">Launch from ' + ship.name + '</div>').prependTo(e);
        let container = window.$('<div class="multi-value-container"></div>').insertAfter(e.find('.multi-value-header'));

        function launchSizeMaxFor(phpclass?: string) {
            let lower = (phpclass || '').toLowerCase();
            if (lower.indexOf('shuttle') !== -1) return 6;
            if (lower.indexOf('breachingpod') !== -1 || lower.indexOf('breaching') !== -1) return 2;
            if (lower.indexOf('superheavy') !== -1 || lower.indexOf('shf') !== -1) return 3;
            return 12;   //no-split: a docked flight relaunches up to its full size
        }
        function locationPrefixFor(loc: number) {
            let l = parseInt(loc, 10);
            if (l === 0) return 'Main';
            if (l === 1) return 'Front';
            if (l === 2) return 'Aft';
            if (l === 3 || l === 31 || l === 32) return 'Port';
            if (l === 4 || l === 41 || l === 42) return 'Stbd';
            return 'Hangar';
        }

        // Boxes used in a hangar by its own entries (a multi-bay entry's boxes
        // are counted on the bays its occupancy names; an entry without
        // occupancy counts its full size on its own bay).
        function boxesUsedInHangar(hangar: ShipSystem) {
            let used = 0;
            (hangar.hangarUsage || []).forEach(function (e) {
                //Fractional-safe per-craft box cost (ultralight 0.5). Occupancy boxes
                //are whole ints; non-occupancy entries cost flightSize*bpc.
                let bpc = e.boxesPerCraft ? (parseFloat(e.boxesPerCraft) || 1) : 1;
                if (Array.isArray(e.occupancy)) {
                    e.occupancy.forEach(function (o) {
                        if (parseInt(o.systemId, 10) === parseInt(hangar.id, 10)) used += parseInt(o.boxes || 0, 10);
                    });
                } else {
                    used += parseInt(e.flightSize || 1, 10) * bpc;
                }
            });
            // Plus boxes other bays' occupancy places on this one.
            hangars.forEach(function (oh: ShipSystem) {
                if (oh === hangar) return;
                (oh.hangarUsage || []).forEach(function (e) {
                    if (!Array.isArray(e.occupancy)) return;
                    e.occupancy.forEach(function (o) {
                        if (parseInt(o.systemId, 10) === parseInt(hangar.id, 10)) used += parseInt(o.boxes || 0, 10);
                    });
                });
            });
            return used;
        }

        // Hangar display labels (Main/Front/.../Rail N).
        let prefixCounts: Record<string, number> = {}, catTotal = 0, railTotal = 0;
        hangars.forEach(function (h: ShipSystem) {
            if (h.isCatapult || h.name === 'catapult') { catTotal++; return; }
            if (h.isRail || h.name === 'fighterRail') { railTotal++; return; }
            let p = locationPrefixFor(h.location);
            prefixCounts[p] = (prefixCounts[p] || 0) + 1;
        });
        let prefixSeen: Record<string, number> = {}, railSeen = 0;
        function hangarLabelFor(hangar: ShipSystem) {
            if (hangar.isRail || hangar.name === 'fighterRail') { railSeen++; return (railTotal > 1) ? ('Fighter Rail ' + railSeen) : 'Fighter Rail'; }
            let prefix = locationPrefixFor(hangar.location);
            prefixSeen[prefix] = (prefixSeen[prefix] || 0) + 1;
            return (prefixCounts[prefix] as number) > 1 ? (prefix + ' Hangar ' + prefixSeen[prefix]) : (prefix + ' Hangar'); // TYPE-ODDITY: undefined (compares false) for a prefix only catapults have
        }

        // ----- Per-hangar sections: capacity header + docked-flight rows +
        //       anonymous-stash (shuttle/orphan) rows -----
        // Each non-catapult bay has its own launch budget (output - this-turn
        // launches/lands - queued docks). A launch CHARGES the bays it draws
        // from: an anonymous-stash row charges its own bay; a docked-flight row
        // charges its occupancy bays smallest-first (matching the server drain).
        let rowData: HangarLaunchRow[] = [];
        let dirChoice = new Map<ShipSystem, number>();    // hangar -> chosen direction (multi-dir bays)
        let bayBudget = new Map<ShipSystem, number>();    // hangar -> base launch budget (number)
        let budgetSpans = new Map<ShipSystem, JQuery<HTMLElement>>();  // hangar -> jQuery .launch-budget-remaining span
        let bayLabels = new Map<ShipSystem, string>();    // hangar -> display label (captured once)
        function hangarLabelForId(hangar: ShipSystem) { return bayLabels.get(hangar) || 'Bay'; }

        function baseBudget(hangar: ShipSystem) {
            let out = parseInt(hangar.output || 0, 10);
            let used = parseInt(hangar.launchedThisTurn || 0, 10) + parseInt(hangar.landedThisTurn || 0, 10);
            if (Array.isArray(hangar.pendingDockOrders)) {
                hangar.pendingDockOrders.forEach(function (o) { used += parseInt(o.count || 0, 10); });
            }
            return Math.max(0, out - used);
        }
        // Distribute K craft of a docked row across its occupancy bays
        // smallest-bay-first → {hangarId: charge}. perCraftBoxes converts boxes
        // to craft; bays drain by craft.
        function distributeDockedCharge(rd: HangarLaunchRow, k: number) {
            let out: Record<string, number> = {};
            let remaining = k;
            (rd.occBays || []).forEach(function (b) {
                if (remaining <= 0) return;
                let take = Math.min(remaining, b.craft);
                if (take <= 0) return;
                out[b.hangarId] = (out[b.hangarId] || 0) + take;
                remaining -= take;
            });
            return out;
        }
        // Craft this row charges to each bay it draws from, for a given value k.
        function chargesForRow(rd: HangarLaunchRow, k: number): Record<string, number> {
            if (k <= 0) return {};
            if (rd.dockedFlightId > 0 && rd.occBays && rd.occBays.length) {
                return distributeDockedCharge(rd, k);
            }
            let out: Record<string, number> = {};
            out[parseInt(rd.entryHangar.id, 10)] = k;
            return out;
        }
        // A row's effective craft count. When Split is active the main $input is
        // kept in sync with the sum of the split sub-inputs (see wireSplit), so
        // reading $input remains correct — but sum the sub-inputs directly here so
        // the tally is right even mid-edit before syncMainFromSplit runs.
        function rowTotal(rd: HangarLaunchRow) {
            if (rd.splitActive && rd.splitInputs) {
                let t = 0;
                rd.splitInputs.forEach(function ($i) { let v = parseInt($i.val() || 0, 10); if (v > 0) t += v; });
                return t;
            }
            return parseInt(rd.$input.val() || 0, 10);
        }
        // Sum the craft every row charges to each bay → {hangarId: craft}.
        function tallyCharges() {
            let charged: Record<string, number> = {};
            rowData.forEach(function (rd) {
                if (rd.isCat) return;   // catapults have no budget
                let c = chargesForRow(rd, rowTotal(rd));
                Object.keys(c).forEach(function (hid) { charged[hid] = (charged[hid] || 0) + (c[hid] as number); }); // hid is one of c's own keys
            });
            return charged;
        }
        // True if the current allocation pushes any bay past its launch budget.
        function anyBayOverBudget(charged: Record<string, number>) {
            let over = false;
            bayBudget.forEach(function (base, hangar) {
                if ((charged[parseInt(hangar.id, 10)] || 0) > base) over = true;
            });
            return over;
        }
        // Recompute every bay's "remaining" readout, and stop a row from being
        // raised once its bay's budget is spent: if the latest edit tips any bay
        // over, revert ONLY that row to its last accepted value (other rows are
        // never altered to make room).
        function updateBudgets() {
            rowData.forEach(function (rd) {
                if (rd.isCat) return;   // catapults have no budget
                // Split rows guard their own budget in the sub-input handler (which
                // reverts the offending sub-input, then syncs the main input); the
                // main input is read-only there, so skip the single-input revert.
                if (rd.splitActive) { rd.lastVal = rowTotal(rd); return; }
                let cur = parseInt(rd.$input.val() || 0, 10);
                if (cur < 0) cur = 0;
                // Only an INCREASE can newly break a budget; if this row went up
                // and the result is over budget, roll just this row back.
                if (cur > (rd.lastVal || 0) && anyBayOverBudget(tallyCharges())) {
                    rd.$input.val(rd.lastVal || 0);
                } else {
                    rd.lastVal = cur;
                }
            });

            let charged = tallyCharges();
            budgetSpans.forEach(function ($span, hangar) {
                let base = bayBudget.get(hangar) || 0;
                let rem = base - (charged[parseInt(hangar.id, 10)] || 0);
                $span.text(rem);
                $span.css('color', rem <= 0 ? '#ff6666' : '');
            });

            refitBayConflicts();   //a fighter charging a Docking Bay greys its ship rows
        }

        // Pre-fill helper: sum prior pendingLaunchOrders on a bay matching a key.
        function presetFor(hangar: ShipSystem, matchFn: (o: HangarLaunchOrder) => boolean) {
            let n = 0;
            if (Array.isArray(hangar.pendingLaunchOrders)) {
                hangar.pendingLaunchOrders.forEach(function (o) { if (o && matchFn(o)) n += parseInt(o.size || 0, 10); });
            }
            return n;
        }

        hangars.forEach(function (hangar: ShipSystem) {
            let isCat = !!(hangar.isCatapult || hangar.name === 'catapult');
            if (isCat) return;   // catapults handled below
            if (!Array.isArray(hangar.hangarUsage)) hangar.hangarUsage = [];

            let cap = parseInt(hangar.maxhealth || 0, 10);   // box capacity
            let used = boxesUsedInHangar(hangar);            // incl. foreign occupancy
            let budget = baseBudget(hangar);
            bayBudget.set(hangar, budget);

            // Multi-direction picker (rails/Hyperion).
            let dirOptions = Array.isArray(hangar.directions) ? hangar.directions.slice() : [];
            let prevDir: number | null = null;
            if (Array.isArray(hangar.pendingLaunchOrders)) {
                for (let pi = 0; pi < hangar.pendingLaunchOrders.length; pi++) {
                    let po = hangar.pendingLaunchOrders[pi];
                    if (po && typeof po.direction !== 'undefined') { prevDir = parseInt(po.direction, 10); break; }
                }
            }
            let dirSelectHtml = '';
            if (dirOptions.length > 1) {
                let picked = (prevDir !== null && dirOptions.indexOf(prevDir) !== -1) ? prevDir : parseInt(dirOptions[0], 10);
                dirChoice.set(hangar, picked);
                let opts = '';
                for (let di = 0; di < dirOptions.length; di++) {
                    let d = parseInt(dirOptions[di], 10);
                    opts += '<option value="' + d + '"' + (d === picked ? ' selected' : '') + '>' + window.mathlib.hexFacingToAngle(d) + '°</option>';
                }
                dirSelectHtml = ' <span class="multi-value-max">Launch at: <select class="multiConfirmInput hangarDirSelect" data-hid="' + hangar.id + '">' + opts + '</select></span>';
            } else if (dirOptions.length === 1) {
                dirChoice.set(hangar, parseInt(dirOptions[0], 10));
                let ed = parseInt(dirOptions[0], 10);
                if (ed !== 0) dirSelectHtml = ' <span class="multi-value-max">(launches at: ' + window.mathlib.hexFacingToAngle(ed) + '°)</span>';
            }

            // Hangar header row: capacity used/total + LIVE launch budget.
            // (Pass 1 — all bay headers are grouped first, launch rows follow in
            // Pass 2 below, so a multi-bay flight's input isn't wedged between two
            // bay labels.)
            let label = hangarLabelFor(hangar);
            bayLabels.set(hangar, label);
            let headerRow = window.$('<div class="multi-value-row"></div>');
            window.$('<span class="multi-value-label"><span class="hangar-section-name">' + label + '</span> <span class="multi-value-max">(Capacity: ' + Math.ceil(used) + '/' + cap + ' boxes · Launch Budget: <span class="launch-budget-remaining">' + budget + '</span>/' + budget + ')</span>' + dirSelectHtml + '</span>').appendTo(headerRow);
            container.append(headerRow);
            budgetSpans.set(hangar, headerRow.find('.launch-budget-remaining'));
        });

        // Separator between the bay-capacity overview and the launch rows.
        //$('<div class="multi-value-row" style="border-top:1px solid rgba(120,160,200,0.35); margin-top:4px; padding-top:4px;"><span class="multi-value-label"><span class="hangar-section-name">Launch</span></span></div>').appendTo(container);

        // ----- Pass 2: launch rows (one per docked flight, then anonymous) -----
        hangars.forEach(function (hangar: ShipSystem) {
            let isCat = !!(hangar.isCatapult || hangar.name === 'catapult');
            if (isCat) return;
            if (!Array.isArray(hangar.hangarUsage)) return;
            let budget = bayBudget.get(hangar) || 0;

            // Docked-flight rows (one per dockedFlightId entry).
            hangar.hangarUsage.forEach(function (entry) {
                if (!entry || entry.cannotLaunch) return;
                let dfid = parseInt(entry.dockedFlightId || 0, 10);
                if (dfid <= 0) return;   // anonymous handled below
                let cls = entry.phpclass || 'unknown';
                let size = parseInt(entry.flightSize || 1, 10);
                //Fractional-safe (ultralight 0.5): occupancy box→craft is floor(boxes/bpc).
                let bpc = entry.boxesPerCraft ? (parseFloat(entry.boxesPerCraft) || 1) : 1;
                let max = Math.min(size, launchSizeMaxFor(cls));
                let nm = entry.name || cls;

                // Occupancy bays for live budget charging (smallest-first).
                let occBays: HangarLaunchOccBay[] = [];
                if (Array.isArray(entry.occupancy)) {
                    entry.occupancy.forEach(function (o) {
                        occBays.push({ hangarId: parseInt(o.systemId, 10), craft: Math.floor(parseInt(o.boxes || 0, 10) / bpc) });
                    });
                } else {
                    occBays.push({ hangarId: parseInt(hangar.id, 10), craft: size });
                }
                occBays.sort(function (a, b) { return a.craft - b.craft; });

                let preset = Math.min(presetFor(hangar, function (o) { return parseInt(o.dockedFlightId || 0, 10) === dfid; }), max);

                let row = window.$('<div class="multi-value-row"></div>');
                //Standardised "Nx Name" count prefix (matches the anonymous-stash
                //rows). The old "(N docked, max M)" suffix is gone: the static max
                //ignored the bay's launch budget ("max 12" on a 6-budget bay), and
                //the bay header's live budget readout is the real constraint
                //(updateBudgets reverts over-budget edits). Keep the multi-bay note
                //so a flight spanning several rails still reads as such.
                let bayNoteHtml = (occBays.length > 1) ? ' <span class="multi-value-max">(across ' + occBays.length + ' bays)</span>' : '';
                window.$('<span class="multi-value-label"><span class="hangar-craft-name">' + size + 'x ' + nm + '</span>' + bayNoteHtml + '</span>').appendTo(row);
                let iw = window.$('<div style="display:flex; align-items:center;"></div>').appendTo(row);
                let $in = window.$('<input type="number" class="multiConfirmInput multi-value-input main-input launchSize" value="' + preset + '" min="0" max="' + max + '">').appendTo(iw);
                container.append(row);
                $in.on('input change', updateBudgets);
                rowData.push({ $input: $in, dockedFlightId: dfid, phpclass: cls, entryHangar: hangar, max: max, occBays: occBays });
            });

            // Anonymous stash rows (auto-filled shuttles / orphans), grouped by
            // phpclass — these fresh-spawn on launch (no dockedFlightId).
            let anon: Record<string, HangarAnonStash> = {};
            hangar.hangarUsage.forEach(function (entry) {
                if (!entry || entry.cannotLaunch) return;
                if (parseInt(entry.dockedFlightId || 0, 10) > 0) return;   // docked, handled above
                let cls = entry.phpclass || 'unknown';
                if (!anon[cls]) anon[cls] = { name: entry.name || cls, count: 0, isDefaultShuttle: window.gamedata.isDefaultShuttleEntry(entry) };
                anon[cls].count += parseInt(entry.flightSize || 1, 10);
            });
            let bayCap = parseInt(hangar.maxhealth || 0, 10);   // box capacity of this bay
            Object.keys(anon).forEach(function (cls) {
                let info = anon[cls] as HangarAnonStash; // cls is one of anon's own keys
                let max = Math.min(info.count, launchSizeMaxFor(cls), budget);
                let preset = Math.min(presetFor(hangar, function (o) { return (o.phpclass === cls) && !(parseInt(o.dockedFlightId || 0, 10) > 0); }), max);
                let fromBay = bayLabels.get(hangar) || '';
                let row = window.$('<div class="multi-value-row"></div>');
                //Bay name kept (rows aren't nested under their bay header on
                //multi-bay carriers); "max N" dropped — see the docked-row note.
                let fromBayHtml = fromBay ? ' <span class="multi-value-max">(' + fromBay + ')</span>' : '';
                window.$('<span class="multi-value-label"><span class="hangar-craft-name">' + info.count + 'x ' + info.name + '</span>' + fromBayHtml + '</span>').appendTo(row);
                let iw = window.$('<div style="display:flex; align-items:center;"></div>').appendTo(row);

                // Split option (default shuttles only): launch the selected shuttles
                // as several separate 1+ flights instead of one combined flight. The
                // player gets full per-flight control (like the Fighter Bomb dialog).
                // Suppressed when the bay can't hold >1 box or there aren't ≥2
                // shuttles to split. Split flights still share the bay launch budget.
                let canSplit = !!info.isDefaultShuttle && bayCap > 1 && info.count >= 2 && max >= 2;
                let $splitChk: JQuery<HTMLElement> | null = null;
                if (canSplit) {
                    let splitId = 'splitChk_' + parseInt(hangar.id, 10) + '_' + cls.replace(/[^A-Za-z0-9]/g, '');
                    $splitChk = window.$('<input type="checkbox" class="multiConfirmInput launchSplitChk" id="' + splitId + '">').appendTo(iw);
                    window.$('<label class="launchSplitLabel" for="' + splitId + '">Split</label>').appendTo(iw);
                }

                let $in = window.$('<input type="number" class="multiConfirmInput multi-value-input main-input launchSize" value="' + preset + '" min="0" max="' + max + '">').appendTo(iw);
                container.append(row);

                let rd: HangarLaunchRow = { $input: $in, dockedFlightId: 0, phpclass: cls, entryHangar: hangar, max: max, isAnon: true, splitActive: false, splitInputs: null, $splitChk: $splitChk };
                rowData.push(rd);
                $in.on('input change', updateBudgets);

                if (canSplit) {
                    // Sub-panel (hidden until Split is checked): one input per flight
                    // with an "Add another flight" link, seeded from the main input.
                    let splitPanel = window.$('<div class="launchSplitPanel" style="display:none;"></div>');
                    splitPanel.insertAfter(row);
                    let splitRows = window.$('<div class="launchSplitRows"></div>').appendTo(splitPanel);

                    function splitSum() {
                        let t = 0;
                        if (!rd.splitInputs) return t;
                        rd.splitInputs.forEach(function ($i) { let v = parseInt($i.val() || 0, 10); if (v > 0) t += v; });
                        return t;
                    }
                    // Craft this row would charge to its bay if the split sub-inputs
                    // held total T (an anonymous row charges only its own bay).
                    function budgetHeadroom() {
                        // Available budget on this bay = base minus every OTHER row's charge.
                        let others = 0;
                        rowData.forEach(function (o) {
                            if (o === rd || o.isCat) return;
                            let c = chargesForRow(o, rowTotal(o));
                            others += (c[parseInt(hangar.id, 10)] || 0);
                        });
                        return Math.max(0, (bayBudget.get(hangar) || 0) - others);
                    }
                    function syncMain() {
                        rd.$input.val(splitSum());
                        updateBudgets();
                    }
                    function renumberSplit() {
                        splitRows.find('.launchSplitFlightLabel').each(function (idx) { window.$(this).text('Flight ' + (idx + 1)); });
                    }
                    function addSplitRow(val: number) {
                        let srow = window.$('<div class="multi-value-row launchSplitFlightRow"></div>').appendTo(splitRows);
                        window.$('<span class="multi-value-label"><span class="multi-value-name launchSplitFlightLabel">Flight</span></span>').appendTo(srow);
                        let siw = window.$('<div style="display:flex; align-items:center;"></div>').appendTo(srow);
                        let $sin = window.$('<input type="number" class="multiConfirmInput multi-value-input launchSplitInput" value="' + Math.max(0, parseInt(val, 10) || 0) + '" min="0" max="' + max + '">').appendTo(siw);
                        let $rm = window.$('<span class="launchSplitRemove" title="Remove this flight">✕</span>').appendTo(siw);
                        $rm.on('click', function () {
                            // Removing the LAST remaining flight collapses the split
                            // entirely — uncheck the box so we fold back to a single
                            // (editable) flight holding whatever total is left.
                            if ((rd.splitInputs as JQuery<HTMLElement>[]).length <= 1) { // split sub-rows exist only while Split is ticked, when splitInputs is an array (here and below)
                                ($splitChk as JQuery<HTMLElement>).prop('checked', false).trigger('change'); // set above when canSplit (a closure keeps no narrowing of the let)
                                return;
                            }
                            let i = (rd.splitInputs as JQuery<HTMLElement>[]).indexOf($sin);
                            if (i !== -1) (rd.splitInputs as JQuery<HTMLElement>[]).splice(i, 1);
                            srow.remove();
                            renumberSplit();
                            syncMain();
                        });
                        (rd.splitInputs as JQuery<HTMLElement>[]).push($sin);
                        renumberSplit();
                        return $sin;
                    }

                    let addRow = window.$('<div class="multi-value-row launchSplitAddRow"></div>').appendTo(splitPanel);
                    let $addBtn = window.$('<span class="launchSplitAddFlight">+ Add another flight</span>').appendTo(addRow);
                    $addBtn.on('click', function () {
                        // Only add while there are unallocated shuttles within budget.
                        let cap = Math.min(rd.max, budgetHeadroom());
                        if (splitSum() >= cap) return;
                        addSplitRow(Math.min(rd.max, cap - splitSum()));
                        syncMain();
                    });

                    // Per-sub-input edit: clamp to the row's cap AND the bay budget,
                    // reverting the offending sub-input if the sum would break either.
                    splitPanel.on('input change', '.launchSplitInput', function (this: HTMLElement) {
                        let $this = window.$(this);
                        let v = parseInt($this.val() || 0, 10);
                        if (v < 0) { v = 0; $this.val(0); }
                        if (v > rd.max) { v = rd.max; $this.val(rd.max); }
                        let cap = Math.min(rd.max, budgetHeadroom());
                        if (splitSum() > cap) {
                            // This edit tipped the row past the budget/cap — pull just
                            // this sub-input back so the total lands exactly on the cap.
                            let overBy = splitSum() - cap;
                            $this.val(Math.max(0, v - overBy));
                        }
                        syncMain();
                    });

                    ($splitChk as JQuery<HTMLElement>).on('change', function (this: HTMLElement) { // set above when canSplit
                        rd.splitActive = window.$(this).is(':checked');
                        if (rd.splitActive) {
                            // Seed the sub-rows from the current main input: keep it as
                            // one flight (the player then splits it however they like).
                            rd.splitInputs = [];
                            splitRows.empty();
                            let seed = Math.min(parseInt(rd.$input.val() || 0, 10), rd.max);
                            addSplitRow(seed > 0 ? seed : Math.min(1, rd.max));
                            splitPanel.show();
                            rd.$input.prop('readonly', true).addClass('launchSplitLocked');
                            syncMain();
                        } else {
                            // Fold back to a single flight: keep the current total in
                            // the (now editable) main input, then drop the sub-inputs.
                            splitPanel.hide();
                            rd.$input.val(splitSum());
                            rd.splitInputs = null;
                            rd.$input.prop('readonly', false).removeClass('launchSplitLocked');
                            updateBudgets();
                        }
                    });
                }
            });
        });

        // ----- Catapults: single-fighter, launched via the legacy per-bay path -----
        let catSeen = 0; catTotal = 0; //legacy re-declared the same var catTotal in this function: one variable
        hangars.forEach(function (h: ShipSystem) { if (h.isCatapult || h.name === 'catapult') catTotal++; });
        hangars.forEach(function (hangar: ShipSystem) {
            if (!(hangar.isCatapult || hangar.name === 'catapult')) return;
            if (!Array.isArray(hangar.hangarUsage)) return;
            hangar.hangarUsage.forEach(function (entry) {
                if (!entry) return;
                let cls = entry.phpclass || 'unknown';
                catSeen++;
                let label = (catTotal > 1 ? ('Catapult ' + catSeen) : 'Catapult');
                if (entry.cannotLaunch) {
                    window.$('<div class="multi-value-row"><span class="multi-value-label" style="opacity:0.5;"><span class="hangar-craft-name">1x ' + (entry.name || cls) + '</span> <span class="multi-value-max">(' + label + ' — wrecked, cannot relaunch)</span></span></div>').appendTo(container);
                    return;
                }
                let row = window.$('<div class="multi-value-row"></div>');
                //Same "Nx Name (bay)" shape as the hangar rows above; a catapult
                //always holds exactly one craft, so no max note needed.
                window.$('<span class="multi-value-label"><span class="hangar-craft-name">1x ' + (entry.name || cls) + '</span> <span class="multi-value-max">(' + label + ')</span></span>').appendTo(row);
                let inputWrapper = window.$('<div style="display:flex; align-items:center;"></div>').appendTo(row);
                let $input = window.$('<input type="number" class="multiConfirmInput multi-value-input main-input launchSize" value="0" min="0" max="1">').appendTo(inputWrapper);
                container.append(row);
                // Catapults route through the legacy per-bay processLaunchOrders, so
                // they use {phpclass,size} (no dockedFlightId needed). entryHangar is
                // the catapult itself; mark isCat so OK puts it on that bay.
                rowData.push({ $input: $input, dockedFlightId: 0, phpclass: cls, entryHangar: hangar, max: 1, isCat: true });
            });
        });

        // Wire direction selects.
        container.find('.hangarDirSelect').on('change', function () {
            let hid = parseInt(window.$(this).attr('data-hid'), 10);
            let val = parseInt(window.$(this).val(), 10);
            hangars.forEach(function (h) { if (parseInt(h.id, 10) === hid) dirChoice.set(h, val); });
        });

        if (rowData.length === 0) {
            window.$('<div class="multi-value-row"><span class="multi-value-label">No docked flights to launch.</span></div>').appendTo(container);
        }

        // Seed the live budget readouts from any pre-filled (re-edit) values.
        updateBudgets();

        //Combined view: append any launchable LCV rails below the fighter rows so
        //a carrier with both shows them together. Deferred commit — called from
        //the OK handler below after the fighter launch orders are built.
        let lcvLaunchSection = (window.confirm as unknown as ConfirmSelf).appendLcvLaunchSection(container, ship);
        //And the ships in a Docking Bay (3.14), committed the same deferred way. ONE craft type per
        //bay per turn is kept by greying, both ways (user request 2026-09-11, in place of the OK-time
        //refusal): fighters charging a bay grey its ship rows (fighterClaim), and a ticked ship holds
        //its bay against the fighter rows (refitBayConflicts).
        bayLaunchSection = (window.confirm as unknown as ConfirmSelf).appendBayShipLaunchSection(container, ship, {
            //Fighters using a bay as THIS dialog has them: its launch rows' live charges (the queued
            //launch orders are what OK rewrites), plus any fighter recovery queued elsewhere.
            fighterClaim: function (bay: ShipSystem) {
                if ((tallyCharges()[parseInt(bay.id, 10)] || 0) > 0) return true;
                return Array.isArray(bay.pendingDockOrders)
                    && bay.pendingDockOrders.some(function (o) { return parseInt((o && o.count) || 0, 10) > 0; });
            },
            onChange: refitBayConflicts
        });
        refitBayConflicts();

        // The fighter half of the lock. A bay with a ship ticked takes no fighter charge: a row that
        // draws only on it is greyed, and a docked flight spread over several bays is capped at the
        // craft that come out of its OTHER bays first - the drain order chargesForRow mirrors from
        // the server. Then the ship rows are re-greyed against the fighters' charges.
        function refitBayConflicts() {
            if (!bayLaunchSection) return;   //updateBudgets runs while the rows are still being built
            let held = bayLaunchSection.selectedBayIds();
            let clamped = false;
            rowData.forEach(function (rd) {
                if (rd.isCat) return;
                let limit;
                if (rd.dockedFlightId > 0 && rd.occBays && rd.occBays.length) {
                    limit = 0;
                    for (let i = 0; i < rd.occBays.length && !held[(rd.occBays[i] as HangarLaunchOccBay).hangarId]; i++) limit += (rd.occBays[i] as HangarLaunchOccBay).craft; // i < length
                    limit = Math.min(rd.max, limit);
                } else {
                    limit = held[parseInt(rd.entryHangar.id, 10)] ? 0 : rd.max;
                }
                if (limit === 0 && rd.splitActive && rd.$splitChk) rd.$splitChk.prop('checked', false).trigger('change');
                if (rowTotal(rd) > limit) {
                    // ts-client-fixes: a Split row's total is its sub-inputs' sum (rowTotal), so trim them too, the last flight
                    // first; clamping only the main input left the row over its limit and updateBudgets / refitBayConflicts
                    // called each other until the stack ran out
                    if (rd.splitActive && rd.splitInputs) {
                        let over = rowTotal(rd) - limit;
                        for (let j = rd.splitInputs.length - 1; j >= 0 && over > 0; j--) {
                            const $sub = rd.splitInputs[j] as JQuery<HTMLElement>;
                            const sv = parseInt(String($sub.val() || 0), 10);
                            if (sv > 0) { const cut = Math.min(sv, over); $sub.val(sv - cut); over -= cut; }
                        }
                    }
                    rd.$input.val(limit);
                    rd.lastVal = limit;
                    clamped = true;
                }
                rd.$input.attr('max', limit);

                let $row = rd.$input.closest('.multi-value-row');
                if (!rd.$why) rd.$why = window.$('<span class="multi-value-max bay-row-why"></span>').appendTo($row.find('.multi-value-label').first());
                let why = 'ships are launching from the Docking Bay this turn';
                (window.confirm as unknown as ConfirmSelf).setDialogRowBlocked($row, rd.$splitChk ? rd.$input.add(rd.$splitChk) : rd.$input, rd.$why,
                    limit === 0 ? why : null);
                //Capped rather than closed: still editable, but say why the ceiling dropped.
                if (limit > 0 && limit < rd.max) rd.$why.text(' - up to ' + limit + ': ' + why);
            });
            if (clamped) updateBudgets();   //re-reads the charges, and calls back here clamping nothing
            bayLaunchSection.refit();
        }

        window.$(".confirmok", e).on("click", function () {
            // Build per-bay order lists keyed by the entry's hangar. Seed EVERY
            // bay we showed (incl. catapults) so a cleared row ships an explicit
            // empty list and cancels any prior queued order.
            let byHangar = new Map<ShipSystem, HangarLaunchOrder[]>();
            hangars.forEach(function (h) { byHangar.set(h, []); });

            // Validate per-bay budget (each bay's output is its own launch rate;
            // a multi-bay docked launch charges its occupancy bays smallest-first).
            let charged: Record<string, number> = {};   // hangarId -> craft charged
            rowData.forEach(function (rd) {
                // Split-active anonymous rows emit ONE order per sub-flight so the
                // server (launchAnonymousStash, once per order) spawns that many
                // separate flights. The per-flight sizes come from the sub-inputs;
                // the bay charge is their sum (each order increments launchedThisTurn).
                let sizes: number[];
                if (rd.splitActive && rd.splitInputs) {
                    sizes = [];
                    rd.splitInputs.forEach(function ($i) {
                        let v = parseInt($i.val() || 0, 10);
                        if (v > rd.max) v = rd.max;
                        if (v > 0) sizes.push(v);
                    });
                } else {
                    let single = parseInt(rd.$input.val() || 0, 10);
                    if (single > rd.max) single = rd.max;
                    sizes = single > 0 ? [single] : [];
                }
                if (sizes.length === 0) return;

                let rowSize = sizes.reduce(function (a, b) { return a + b; }, 0);
                if (!rd.isCat) {
                    if (rd.dockedFlightId > 0 && rd.occBays && rd.occBays.length) {
                        let dist = distributeDockedCharge(rd, rowSize);
                        Object.keys(dist).forEach(function (hid) { charged[hid] = (charged[hid] || 0) + (dist[hid] as number); }); // hid is one of dist's own keys
                    } else {
                        let hid = parseInt(rd.entryHangar.id, 10);
                        charged[hid] = (charged[hid] || 0) + rowSize;
                    }
                }
                if (!byHangar.has(rd.entryHangar)) byHangar.set(rd.entryHangar, []);
                sizes.forEach(function (size) {
                    let order: HangarLaunchOrder = { phpclass: rd.phpclass, size: size };
                    if (rd.dockedFlightId > 0) order.dockedFlightId = rd.dockedFlightId;
                    if (dirChoice.has(rd.entryHangar)) order.direction = dirChoice.get(rd.entryHangar);
                    (byHangar.get(rd.entryHangar) as HangarLaunchOrder[]).push(order); // set just above
                });
            });

            let over = null as { label: string; c: number; base: number } | null; // assigned in the callback below (narrowing can't follow it)
            bayBudget.forEach(function (base, hangar) {
                let c = charged[parseInt(hangar.id, 10)] || 0;
                if (c > base) over = { label: hangarLabelForId(hangar), c: c, base: base };
            });
            if (over) {
                alert("Launch from " + over.label + " (" + over.c + ") exceeds that bay's launch rate (" + over.base + "). Reduce and retry.");
                return;
            }

            //Docking Bay (3.14): the ship rows' own verdict, then one craft type per turn -
            //fighters charged to a bay (directly or through occupancy) and ships out of it
            //cannot both launch this turn.
            let bayMsg = bayLaunchSection.hasOverflow();
            if (!bayMsg) {
                let baySelected = bayLaunchSection.selectedBayIds();
                for (let selBayId in baySelected) {
                    if ((charged[selBayId] || 0) > 0) {
                        bayMsg = 'Only one type of craft may launch through the Docking Bay per turn - launch its ships or its fighters, not both.';
                        break;
                    }
                }
            }
            if (bayMsg) { alert(bayMsg); return; }

            byHangar.forEach(function (orders, hangar) {
                hangar.pendingLaunchOrders = orders;
                hangar.pendingLaunchOrdersDirty = true;
            });

            //Commit the LCV launch selections alongside the fighter launches.
            if (lcvLaunchSection.commit) lcvLaunchSection.commit();
            bayLaunchSection.commit();

            if (typeof window.refreshFiringHangarTooltips === 'function') window.refreshFiringHangarTooltips();
            e.remove(); // ts-client-fixes: this dialog only (legacy removed every .confirm, e.g. the error its own callback had just put up)
        });
        window.$(".confirmcancel", e).on("click", function () { e.remove(); });
        e.appendTo("body").fadeIn(250);
    },

    // === Hangar Operations Stage 5: dock fighters dialog ===
    //
    // Flow:
    //   1. Enumerate eligible carriers via findEligibleCarriersForDock(flight).
    //   2. Open a unified splitter showing every hangar across every eligible
    //      carrier as its own row ("Ship – Hangar N" label). No carrier picker.
    //   3. Player allocates counts freely; any unallocated craft remain in space.
    //      Each input is capped at that hangar's available space so a flight
    //      larger than a single hangar cannot overflow it.
    //   4. Pre-fills from queued orders on re-edit; OK with all zeros cancels.
    //   5. replaceDockOrdersForFlight rewrites every hangar in the map so an
    //      explicit zero clears a prior queued entry; Hangar.doIndividualNotesTransfer
    //      flushes updated pendingDockOrders into the {launches, docks} payload.
    // Stage S (S-f): Fighter Bomb launch dialog. The player picks how many integrated
    // fighters to bomb out at the target hex (1..pool). Because a launch can exceed the
    // flight-size cap (9 for Shadow Mediums), it must become multiple flights:
    //   - "Split Flights Automatically" CHECKED (default): one total; the server splits
    //     it into <=cap flights (24 -> 9+9+6). Emits ONE fire order (shots = total).
    //   - UNCHECKED: the player sets each flight's size (<=cap) via per-flight rows.
    //     Emits ONE fire order PER non-zero flight (shots = that flight's size). The
    //     combat log groups the same-hex orders into one "Fighter Bomb" line.
    // callback receives { sizes: [n, ...] } — one entry per flight to spawn. In auto
    // mode that's a single [total] (server does the split); in manual mode it's the
    // player's per-flight list. weaponManager builds the fire order(s) from it.
    shadowFighterBomb: function shadowFighterBomb(carrier: Ship, pool: number, cap: number, chunk: number | null, callback: (result: { sizes: number[] }) => void) {
        // Back-compat: older callers pass (carrier, pool, cap, callback) with no chunk.
        if (typeof chunk === 'function') { callback = chunk; chunk = null; } // TYPE-ODDITY: no caller passes a function here any more (weaponManager passes all five)
        pool  = Math.max(0, parseInt(pool, 10) || 0);
        cap   = Math.max(1, parseInt(cap, 10) || 9);
        // Auto-split chunk (preferred flight size). Defaults to the cap (old behaviour)
        // when not supplied; clamped so it never exceeds the cap.
        chunk = Math.min(cap, Math.max(1, parseInt(chunk, 10) || cap));
        if (pool <= 0) { (window.confirm as unknown as ConfirmSelf).warning("No integrated fighters left in the hangar to launch."); return; }

        let e = window.$('<div class="confirm error multi-value-confirm hangar-confirm shadowFighterBomb"><div class="ui"><div class="confirmok"></div><div class="confirmcancel"></div></div></div>');
        window.$('<div class="multi-value-header">Fighter Bomb &mdash; launch from ' + carrier.name + '</div>').prependTo(e);
        let container = window.$('<div class="multi-value-container"></div>').insertAfter(e.find('.multi-value-header'));

        // Splitting only matters when the pool can form MORE than one flight — i.e.
        // when the auto-split would break it up (pool > chunk, chunk = 6). Otherwise the
        // whole launch is a single flight, so hide the toggle + manual section entirely
        // and show just the total count input. (The MANUAL per-flight max stays the cap
        // of 9; the auto-split default groups into 6s.)
        let splittable = pool > chunk;

        window.$('<div class="multi-value-row"><span class="multi-value-label" style="font-style:normal;">' +
            pool + ' integrated fighters available.' + (splittable ? ' Max ' + cap + ' per flight.' : '') +
            '</span></div>').appendTo(container);

        // Auto-split toggle (checked by default). Hidden when not splittable.
        // bombAutoSplitRow packs the checkbox + label together and pushes the pair
        // to the RIGHT edge (checkbox on the LEFT of the text, snug) rather than the
        // default space-between spread.
        let autoRow = window.$('<div class="multi-value-row bombAutoSplitRow"></div>').appendTo(container);
        let autoChk = window.$('<input type="checkbox" class="multiConfirmInput" checked>').appendTo(autoRow);
        window.$('<span class="multi-value-label" style="font-style:normal;">Split Flights Automatically</span>').appendTo(autoRow);
        if (!splittable) autoRow.hide();

        // --- AUTO section: single total input (also the sole input when not splittable) ---
        let autoSection = window.$('<div class="bombAutoSection"></div>').appendTo(container);
        let autoRowIn = window.$('<div class="multi-value-row"></div>').appendTo(autoSection);
        let autoLabel = splittable ? 'Total fighters' : 'Fighters to launch';
        window.$('<span class="multi-value-label"><span class="multi-value-name">' + autoLabel + '</span> <span class="multi-value-max">(Max: ' + pool + ')</span></span>').appendTo(autoRowIn);
        let autoInput = window.$('<input type="number" class="multi-value-input" value="' + pool + '" min="1" max="' + pool + '">').appendTo(autoRowIn);
        autoInput.on("input change keyup", function () {
            let v = parseInt(window.$(this).val(), 10);
            if (v > pool) window.$(this).val(pool);
            if (v < 1 && window.$(this).val() !== "") window.$(this).val(1);
        });

        // --- MANUAL section: one input per flight, pre-filled with the auto-split
        // (chunks of 6, remainder trailing): 15 → 6+6+3, 24 → 6+6+6+6. Each input still
        // ACCEPTS up to the cap (9), so the player can override into bigger flights.
        let manualSection = window.$('<div class="bombManualSection" style="display:none;"></div>').appendTo(container);
        let manualRemaining = window.$('<div class="multi-value-row"><span class="multi-value-label" style="font-style:normal;"></span></div>').appendTo(manualSection);
        let flightRowsHolder = window.$('<div class="bombFlightRows"></div>').appendTo(manualSection);
        let manualInputs: JQuery<HTMLElement>[] = [];

        function manualTotal() {
            let t = 0;
            manualInputs.forEach(function (i) { let v = parseInt(i.val(), 10); if (!isNaN(v) && v > 0) t += v; });
            return t;
        }
        // Max flights = pool (each flight needs at least 1 fighter). An "extra" flight
        // is only addable while some fighters remain unallocated (so it has something
        // to launch) AND we're below that ceiling.
        function canAddFlight() {
            return manualInputs.length < pool && manualTotal() < pool;
        }
        function renumberRows() {
            flightRowsHolder.find('.bombFlightLabel').each(function (idx) {
                window.$(this).text('Flight ' + (idx + 1));
            });
        }
        function addFlightRow(preset: number) {
            let row = window.$('<div class="multi-value-row bombFlightRow"></div>').appendTo(flightRowsHolder);
            window.$('<span class="multi-value-label"><span class="multi-value-name bombFlightLabel">Flight</span> <span class="multi-value-max">(Max: ' + cap + ')</span></span>').appendTo(row);
            let inp = window.$('<input type="number" class="multi-value-input bombFlightInput" value="' + Math.max(0, parseInt(preset, 10) || 0) + '" min="0" max="' + cap + '">').appendTo(row);
            // Per-row remove (kept for ≥2 rows so the player can undo an extra flight).
            let rm = window.$('<span class="bombRemoveFlight" title="Remove this flight">✕</span>').appendTo(row);
            rm.on("click", function () {
                if (manualInputs.length <= 1) return;   //always keep at least one flight
                let i = manualInputs.indexOf(inp);
                if (i !== -1) manualInputs.splice(i, 1);
                row.remove();
                renumberRows();
                refreshManual();
            });
            manualInputs.push(inp);
            renumberRows();
            return inp;
        }

        // Initial rows = the auto-split (chunks of 6, remainder trailing: 6+6+3 for 15).
        let left = pool;
        let nFlights = Math.max(1, Math.ceil(pool / chunk));
        for (let f = 0; f < nFlights; f++) {
            let preset = Math.min(chunk, left);
            left -= preset;
            addFlightRow(preset);
        }

        // "Add another flight" — appends a flight seeded with the remaining unallocated
        // fighters (capped). Disabled (greyed) when nothing's left to give it.
        let addRow = window.$('<div class="multi-value-row"></div>').appendTo(manualSection);
        let addBtn = window.$('<span class="bombAddFlight">+ Add another flight</span>').appendTo(addRow);
        function refreshAddState() {
            if (canAddFlight()) addBtn.css({ opacity: 1, 'pointer-events': 'auto' });
            else addBtn.css({ opacity: 0.4, 'pointer-events': 'none' });
        }
        addBtn.on("click", function () {
            if (!canAddFlight()) return;
            let remaining = Math.max(0, pool - manualTotal());
            addFlightRow(Math.min(cap, remaining));
            refreshManual();
        });

        function refreshManual() {
            let t = manualTotal();
            let over = t > pool;
            manualRemaining.find('.multi-value-label')
                .text('Total selected: ' + t + ' / ' + pool + (over ? '  — too many!' : ''))
                .css('color', over ? '#FF8080' : '');
            refreshAddState();
        }
        manualSection.on("input change keyup", ".bombFlightInput", function (this: HTMLElement) {
            let v = parseInt(window.$(this).val(), 10);
            if (v > cap) window.$(this).val(cap);
            if (v < 0 && window.$(this).val() !== "") window.$(this).val(0);
            refreshManual();
        });
        refreshManual();

        autoChk.on("change", function () {
            if (window.$(this).is(":checked")) { autoSection.show(); manualSection.hide(); }
            else { autoSection.hide(); manualSection.show(); refreshManual(); }
        });

        window.$(".confirmok", e).on("click", function () {
            let sizes: number[] = [];
            if (autoChk.is(":checked")) {
                let total = parseInt(autoInput.val(), 10);
                if (isNaN(total) || total < 1) total = 1;
                if (total > pool) total = pool;
                sizes = [total];   // server auto-splits this single total into <=cap flights
            } else {
                let t = manualTotal();
                if (t > pool) { (window.confirm as unknown as ConfirmSelf).warning("That's more fighters than are available (" + pool + ")."); return; }
                manualInputs.forEach(function (i) {
                    let v = parseInt(i.val(), 10);
                    if (!isNaN(v) && v > 0) sizes.push(Math.min(v, cap));
                });
                if (sizes.length === 0) { (window.confirm as unknown as ConfirmSelf).warning("Choose at least one fighter to launch."); return; }
            }
            e.remove(); // ts-client-fixes: this dialog only (legacy removed every .confirm, e.g. the error its own callback had just put up)
            callback({ sizes: sizes });
        });
        window.$(".confirmcancel", e).on("click", function () { e.remove(); });

        e.appendTo("body").fadeIn(250);
    },

    hangarDock: function hangarDock(flight?: Ship) {
        if (!flight || !flight.flight) return;
        if (typeof window.findEligibleCarriersForDock !== 'function') return;

        let carriers = window.findEligibleCarriersForDock(flight);
        if (carriers.length === 0) return;

        let flightCount = countActiveCraftInFlight(flight);
        if (flightCount <= 0) return;

        // Build a flat list of all hangars across all eligible carriers.
        // hardCap = physical per-hangar limit (free boxes + reclaimable preset),
        // independent of what other rows contain.
        //
        // Stage 8: hangar labels mirror the launch dialog — use the hangar's
        // ship location (Main/Front/Aft/Port/Stbd) instead of a bare index.
        // Disambiguation counter is per-carrier so a ship with two port
        // hangars reads "Port Hangar 1 / Port Hangar 2".
        let locationPrefixFor = function (loc: number) {
            let l = parseInt(loc, 10);
            if (l === 0) return 'Main';
            if (l === 1) return 'Front';
            if (l === 2) return 'Aft';
            if (l === 3 || l === 31 || l === 32) return 'Port';
            if (l === 4 || l === 41 || l === 42) return 'Stbd';
            return 'Hangar';
        };
        let allRows: Array<{ hangar: ShipSystem; capacity: number; preset: number; hardCap: number; label: string }> = [];
        carriers.forEach(function (c) {
            let multiHangar = c.hangars.length > 1;
            //Stage 16: catapults labelled "Catapult"/"Catapult N", counted apart
            //from the hangar prefix tallies.
            let prefixCounts: Record<string, number> = {};
            let catapultTotal = 0;
            let railTotal = 0;
            c.hangars.forEach(function (h) {
                if (h.hangar.isCatapult || h.hangar.name === 'catapult') { catapultTotal++; return; }
                if (h.hangar.isRail || h.hangar.name === 'fighterRail') { railTotal++; return; }
                let p = locationPrefixFor(h.hangar.location);
                prefixCounts[p] = (prefixCounts[p] || 0) + 1;
            });
            let prefixSeen: Record<string, number> = {};
            let catapultSeen = 0;
            let railSeen = 0;
            c.hangars.forEach(function (h, idx) {
                let preset = 0;
                if (Array.isArray(h.hangar.pendingDockOrders)) {
                    h.hangar.pendingDockOrders.forEach(function (o) {
                        if (parseInt(o.flightId, 10) === parseInt(flight.id, 10)) {
                            preset += parseInt(o.count || 0, 10);
                        }
                    });
                }
                let hangarName;
                if (h.hangar.isCatapult || h.hangar.name === 'catapult') {
                    catapultSeen++;
                    hangarName = (catapultTotal > 1) ? ('Catapult ' + catapultSeen) : 'Catapult';
                } else if (h.hangar.isRail || h.hangar.name === 'fighterRail') {
                    railSeen++;
                    hangarName = (railTotal > 1) ? ('Fighter Rail ' + railSeen) : 'Fighter Rail';
                } else {
                    let prefix = locationPrefixFor(h.hangar.location);
                    prefixSeen[prefix] = (prefixSeen[prefix] || 0) + 1;
                    hangarName = (prefixCounts[prefix] || 0) > 1 // counted above for every hangar that is no catapult or rail
                        ? (prefix + ' Hangar ' + prefixSeen[prefix])
                        : (prefix + ' Hangar');
                }
                let label = multiHangar
                    ? c.ship.name + ' – ' + hangarName
                    : c.ship.name;
                allRows.push({
                    hangar:   h.hangar,
                    capacity: h.capacity,       // free boxes (reclaimable for re-edit)
                    preset:   preset,
                    hardCap:  h.capacity + preset, // absolute physical limit for this hangar
                    label:    label
                });
            });
        });

        // Kirishiac Warrior regeneration: a regenerating flight docks WHOLE only —
        // the player must allocate every craft (they may still spread them across
        // bays, but can't leave any flying). The server forces whole-flight anyway;
        // this makes the rule visible and stops a confusing "typed 3, got 5".
        let mustDockWhole = !!(window.flightRegeneratesWhileDocked && window.flightRegeneratesWhileDocked(flight));
        // Reserved capacity = the FULL roster (alive + destroyed) for a regen flight,
        // so the player sees that a 4-of-6 Warrior takes 6 hangar slots at dock time.
        let rosterSlots = mustDockWhole && window.flightFullRosterCount
            ? window.flightFullRosterCount(flight)
            : flightCount;

        let headerText = carriers.length === 1
            ? 'Dock ' + flight.name + ' (' + flightCount + ' craft) into ' + carriers[0]!.ship.name // ! : length checked just above
            : 'Dock ' + flight.name + ' (' + flightCount + ' craft) — allocate across carriers';
        //if (mustDockWhole) headerText += ' — must dock as a whole flight';

        let e = window.$('<div class="confirm error multi-value-confirm hangar-confirm hangarDock"><div class="ui"><div class="confirmok"></div><div class="confirmcancel"></div></div></div>');
        window.$('<div class="multi-value-header">' + headerText + '</div>').prependTo(e);
        let container = window.$('<div class="multi-value-container"></div>').insertAfter(e.find('.multi-value-header'));

        //$('<div class="multi-value-row"><span class="multi-value-label" style="font-style:normal;">Allocate craft to dock per hangar.</span></div>').appendTo(container);

        // Live cross-row total: updates each input's max so the sum can never exceed flightCount.
        // Built as a single span so the flex row treats it as one child (avoiding space-between split).
        let initialTotal = allRows.reduce(function (s, r) { return s + r.preset; }, 0);
        let $allocRow = window.$('<div class="multi-value-row" style="font-weight:bold;padding-bottom:4px;"><span>Allocating: <span class="dock-alloc-count">' + initialTotal + '</span> / ' + flightCount + ' craft</span></div>');
        let $allocLabel = $allocRow.find('.dock-alloc-count');
        container.append($allocRow);

        /* OFFICERS_PLAN.md Stage 32: a carrier beyond the flight's thrust is offered only for a Redline Pilot's landing (findEligibleCarriersForDock) -
           the risk spelt out, as the server rolls it once firing resolves. */
        carriers.forEach(function (c) {
            let excess = parseInt(c.redlineExcess, 10) || 0;
            if (excess <= 0) return;
            window.$('<div class="multi-value-row" style="font-style:italic;padding-bottom:4px;color:#ffb070;"><span>Redline landing on ' + c.ship.name + ': ' + excess
                + ' beyond the flight\'s thrust - a d20 of 1-' + Math.min(excess, 20) + ' crashes the Redline Pilot\'s fighter into it, and the rest break off.</span></div>')
                .appendTo(container);
        });

        // Warrior regen: spell out that the whole flight reserves its full roster of
        // hangar slots (so 4 living craft still take 6 boxes — space held for the 2
        // that regrow after the dwell). Only shown when roster > living craft.
        if (mustDockWhole && rosterSlots > flightCount) {
            window.$('<div class="multi-value-row" style="font-style:italic;padding-bottom:4px;opacity:0.9;">' +
              '<span>Reserves ' + rosterSlots + ' hangar slots — regenerates after ' + (parseInt(flight.dockRegeneration || 0, 10) || 5) +
              ' turns docked.</span></div>').appendTo(container);
        }

        allRows.forEach(function (r) {
            // Initial max: physical cap clamped to flight size (other rows may tighten it live).
            let maxThis = Math.min(r.hardCap, flightCount);
            let row = window.$('<div class="multi-value-row"></div>');
            //Show the hangar's CURRENT capacity for this flight (in craft, own queued
            //docks reclaimable). The old "max:" value was min(cap, flight size) — for
            //any roomy hangar that's just the flight size, which the header already
            //states — so it read as noise (user feedback 2026-07-12).
            window.$('<span class="multi-value-label"><span class="hangar-section-name">' + r.label + '</span> <span class="multi-value-max">(capacity: ' + r.capacity + ')</span></span>').appendTo(row);
            let inputWrapper = window.$('<div style="display:flex; align-items:center;"></div>').appendTo(row);
            window.$('<input type="number" class="multiConfirmInput multi-value-input main-input dockCount" value="' + r.preset + '" min="0" max="' + maxThis + '">').appendTo(inputWrapper);
            row.data('rowData', r);
            container.append(row);
        });

        // Recomputes the running total and tightens/relaxes each input's max so
        // the aggregate across all rows can never exceed flightCount.
        function updateDockCaps() {
            let total = 0;
            container.find('.multi-value-row').each(function () {
                let r = window.$(this).data('rowData');
                if (!r) return;
                total += Math.max(0, parseInt(window.$('.dockCount', this).val() || 0, 10));
            });
            $allocLabel.text(total);
            $allocLabel.css('color', total > flightCount ? '#ff6666' : '');
            container.find('.multi-value-row').each(function () {
                let $row = window.$(this);
                let r = $row.data('rowData');
                if (!r) return;
                let myVal = Math.max(0, parseInt(window.$('.dockCount', $row).val() || 0, 10));
                let remaining = flightCount - (total - myVal);   // budget available to this row
                window.$('.dockCount', $row).attr('max', Math.max(0, Math.min(r.hardCap, remaining)));
            });
        }
        container.on('input change', '.dockCount', updateDockCaps);
        updateDockCaps();   // seed label and caps from pre-filled presets

        window.$(".confirmok", e).on("click", function () {
            let allocated = 0;
            // Initialise every hangar to 0 so an explicit empty input clears
            // any prior queued entry for this flight (cancel path).
            let newOrdersByHangar = new Map();
            allRows.forEach(function (r) { newOrdersByHangar.set(r.hangar, 0); });
            container.find('.multi-value-row').each(function () {
                let $row = window.$(this);
                let r = $row.data('rowData');
                if (!r) return;                     // instructions / total rows
                let count = parseInt(window.$('.dockCount', this).val() || 0, 10);
                if (count > parseInt(window.$('.dockCount', this).attr('max') || 0, 10))
                    count = parseInt(window.$('.dockCount', this).attr('max') || 0, 10);
                if (allocated + count > flightCount) count = flightCount - allocated;
                if (count < 0) count = 0;
                allocated += count;
                newOrdersByHangar.set(r.hangar, count);
            });
            if (allocated > flightCount) {
                alert('Total allocated (' + allocated + ') exceeds flight size (' + flightCount + '). Reduce the count and try again.');
                return;
            }
            // Regenerating flight (Warrior): must dock the WHOLE flight — reject an
            // under-allocation (0 allocated is still allowed, to cancel a queued dock).
            if (mustDockWhole && allocated > 0 && allocated < flightCount) {
                //alert(flight.name + ' regenerates while docked and must dock as a whole flight (' + flightCount + ' craft). Allocate every craft, or clear all to cancel.');
                (window.confirm as unknown as ConfirmSelf).warning(flight.name + ' must dock as a whole flight (' + flightCount + ' craft)');                
                return;
            }
            replaceDockOrdersForFlight(flight, newOrdersByHangar);
            //Stage 10.2: project the new dock allocation into every hangar
            //tooltip so the player sees a "(Recovering)" line for the
            //incoming craft and the projected "Carrying" total updates
            //immediately rather than waiting for the next gamedata reload.
            if (typeof window.refreshFiringHangarTooltips === 'function') {
                window.refreshFiringHangarTooltips();
            }
            e.remove();
        });
        window.$(".confirmcancel", e).on("click", function () { e.remove(); });
        e.appendTo("body").fadeIn(250);

        // Atomically rewrite this flight's dock allocation across all hangars in
        // the map. Touches EVERY hangar (even those receiving 0) so "set to 0"
        // clears the prior queue entry rather than leaving a stale order.
        function replaceDockOrdersForFlight(flight: ShipBlueprint, newOrdersByHangar: Map<ShipSystem, number>) {
            let flightId = parseInt(flight.id, 10);
            newOrdersByHangar.forEach(function (count: number, hangar: ShipSystem) {
                if (!Array.isArray(hangar.pendingDockOrders)) hangar.pendingDockOrders = [];
                hangar.pendingDockOrders = hangar.pendingDockOrders.filter(function (o) {
                    return parseInt(o.flightId, 10) !== flightId;
                });
                if (count > 0) hangar.pendingDockOrders.push({ flightId: flightId, count: parseInt(count, 10) });
                hangar.pendingDockOrdersDirty = true;
            });
        }

        function countActiveCraftInFlight(flight: ShipBlueprint) {
            if (!Array.isArray(flight.systems)) return 0;
            let n = 0;
            getFighters(flight).forEach(function (ftr: Fighter) {
                if (window.shipManager.systems.isDestroyed(flight, ftr)) return;
                // Stage S (S-d): a CUT OFF integrated fighter lost its structure tether and
                // can never land/reabsorb, so it isn't dockable — exclude it from the max
                // dock count (the server also refuses to dock cut-off craft).
                if (window.shipManager.criticals.isCutOffFighter(ftr)) return;
                n++;
            });
            return n;
        }
    },

    // === Firing-phase carrier-side bulk recover dialog ===
    //
    // Mirror of hangarDeployDock but for Firing Phase: open from the CARRIER's
    // tooltip via the recoverFlights button. Lists every same-hex eligible
    // friendly flight with a checkbox + hangar dropdown so the player can
    // fill the carrier's hangars without clicking each flight individually.
    //
    // State model uses the existing firing-phase pendingDockOrders pipeline
    // (same as the per-flight Dock dialog), so the per-flight and bulk paths
    // coexist transparently — the server's processDockOrders walks every
    // pendingDockOrder regardless of which UI added it.
    //
    // Differences vs hangarDeployDock:
    //   - same-hex/heading/speed checks via findEligibleFlightsForDocking
    //   - full-flight only (active-craft count); per-craft split stays on the
    //     per-flight Dock dialog
    //   - capacity readout subtracts queued docks from OTHER flights AND
    //     queued launches on the same hangar (shared output budget)
    //   - re-edit: a checked flight whose prior orders were split across
    //     hangars (e.g. the per-flight Dock dialog set a 3+3 split) gets
    //     consolidated to one full-flight order on the chosen hangar;
    //     unchecking only clears THIS carrier's queue (cross-carrier orders
    //     are left alone — the player can manage those from the other
    //     carrier's tooltip).
    hangarRecover: function hangarRecover(carrier: Ship) {
        let baySection: BayShipSection | undefined; //legacy `var`, hoisted: recomputeCapacity -> refitRecoverConflicts reads it (undefined) while the rows are built, before it is assigned below
        let shipHeldBays: Any; //legacy `var`, hoisted: distributeFlightAcrossBays / recomputeCapacity read it (undefined) while the rows are built, before it is assigned below
        if (!carrier) return;
        if (typeof window.findEligibleFlightsForDocking !== 'function') return;

        let eligibleEntries: (Omit<ReturnType<Window['findEligibleFlightsForDocking']>[number], 'combinedFit' | 'redlineExcess'> & { combinedFit?: boolean; redlineExcess?: number; stale?: boolean })[] = window.findEligibleFlightsForDocking(carrier); // stale: a queued flight no longer in the hex, added below without combinedFit

        // Shared pure helpers (canonical bodies in hangarShared.js). Stage 16:
        // isDockHangar treats a Catapult as a dock-capable hangar that holds
        // exactly ONE fighter regardless of box count / damage and has no
        // launch+land output budget.
        let isDockHangar = window.HangarShared.isDockHangar;
        let effectiveHangarBoxes = window.HangarShared.effectiveHangarBoxes;
        let isCatapultSys = window.HangarShared.isCatapultSys;
        let boxesPerCraftFromUnitSize = window.HangarShared.boxesPerCraftFromUnitSize;
        let boxesPerCraftForEntry = window.HangarShared.boxesPerCraftForEntry;
        // A committed docked entry with an occupancy list (regen flight) reserves the
        // boxes named in its occupancy for THIS bay — its full roster, even though its
        // live flightSize is smaller. Mirrors the server usageCountFor. Non-occupancy
        // entries count flightSize × per-craft. Catapults count craft 1:1.
        let entryBoxesIn = function (sys: ShipSystem, e: HangarUsageEntry) {
            if (!isCatapultSys(sys) && Array.isArray(e.occupancy)) {
                let b = 0, bayId = parseInt(sys.id, 10);
                e.occupancy.forEach(function (occ) { if (parseInt(occ.systemId, 10) === bayId) b += parseInt(occ.boxes || 0, 10); });
                return b;
            }
            let n = parseInt(e.flightSize || 1, 10);
            return isCatapultSys(sys) ? n : n * boxesPerCraftForEntry(e);
        };
        // Boxes a QUEUED dock order of $count craft reserves. A regenerating flight
        // (Warrior) reserves its FULL roster (alive + destroyed), not the docking
        // count — so a 4-of-6 Warrior queued dock holds 6 boxes. When the flight is
        // split across bays we scale THIS bay's slice by roster/active so the boxes
        // summed over all its bays equal the roster (no per-bay double-count).
        let craftBoxesIn = function (sys: ShipSystem, count: number | string | null | undefined, unitSize: number | string | null | undefined, orderFlightId?: number) {
            let n = parseInt(count || 0, 10);
            if (orderFlightId != null) {
                let of = window.gamedata.getShip(orderFlightId);
                if (of && window.flightRegeneratesWhileDocked && window.flightRegeneratesWhileDocked(of)) {
                    let roster = window.flightFullRosterCount(of);
                    let activeOf = countActiveCraftInFlightLocal(of);
                    if (roster > activeOf && activeOf > 0) n = Math.ceil(n * roster / activeOf);
                }
            }
            return isCatapultSys(sys) ? n : n * boxesPerCraftFromUnitSize(unitSize);
        };

        // Exclude flights queued to a DIFFERENT carrier this turn — the player
        // can re-route via the per-flight "Enter Hangar" dialog (which shows
        // every eligible carrier in one place). Letting the carrier-side bulk
        // dialog silently override a cross-carrier order would surprise users:
        // the server would dock the flight wherever resolves first and drop
        // the other with a "flight already removed" fail note.
        let queuedOnOtherCarrier = new Set();
        for (const s of Object.values(window.gamedata.ships || [])) {
            if (!s || s.id === carrier.id) continue;
            if (!Array.isArray(s.systems)) continue;
            s.systems.forEach(function (sys: ShipSystem) {
                if (!sys || (sys.name !== 'hangar' && sys.name !== 'catapult' && sys.name !== 'fighterRail')) return;
                if (!Array.isArray(sys.pendingDockOrders)) return;
                sys.pendingDockOrders.forEach(function (o) {
                    if (parseInt(o.count || 0, 10) > 0) queuedOnOtherCarrier.add(parseInt(o.flightId, 10));
                });
            });
        }
        eligibleEntries = eligibleEntries.filter(function (e) {
            return !queuedOnOtherCarrier.has(parseInt(e.flight.id, 10));
        });

        // Pre-check anything currently queued on THIS carrier (re-edit case).
        // Build a map: flightId → existing {hangar, count} that the dialog
        // can use to default the checkbox + dropdown selection.
        let queuedByFlight = new Map<number, { hangar: ShipSystem; count: number; bayCount: number }>();
        if (Array.isArray(carrier.systems)) {
            carrier.systems.forEach(function (sys: ShipSystem) {
                if (!sys || (sys.name !== 'hangar' && sys.name !== 'catapult' && sys.name !== 'fighterRail')) return;
                if (!Array.isArray(sys.pendingDockOrders)) return;
                sys.pendingDockOrders.forEach(function (o) {
                    let fid = parseInt(o.flightId, 10);
                    let c   = parseInt(o.count || 0, 10);
                    if (c <= 0) return;
                    let prior = queuedByFlight.get(fid);
                    // Prefer the hangar with the largest allocation so the
                    // dropdown defaults to the player's clear primary choice
                    // when an existing split exists. bayCount tracks how many
                    // distinct bays hold the flight — >1 means it was auto-
                    // distributed and must re-edit as an auto-distribute row.
                    if (!prior) {
                        queuedByFlight.set(fid, { hangar: sys, count: c, bayCount: 1 });
                    } else {
                        prior.bayCount += 1;
                        if (c > prior.count) { prior.hangar = sys; prior.count = c; }
                    }
                });
            });
        }

        // Include any pre-queued flight that no longer meets the same-hex
        // eligibility (carrier or flight moved this turn after queuing) so
        // the player can still uncheck/cancel from this dialog. Walking
        // pendingDockOrders on THIS carrier covers that.
        let eligibleIds = new Set(eligibleEntries.map(function (e) { return parseInt(e.flight.id, 10); }));
        queuedByFlight.forEach(function (_v, fid) {
            if (eligibleIds.has(fid)) return;
            if (queuedOnOtherCarrier.has(fid)) return;        //don't reintroduce the cross-carrier case
            let f = window.gamedata.getShip(fid);
            if (!f) return;
            //Stale-eligibility flight gets a row but only its queued hangar
            //is offered — re-checking it without a valid same-hex match
            //would just be dropped server-side.
            eligibleEntries.push({ flight: f, hangars: [{ hangar: _v.hangar, capacity: parseInt(f.flightSize || 1, 10) }], stale: true });
        });

        let e = window.$('<div class="confirm error multi-value-confirm hangar-confirm hangarRecover"><div class="ui"><div class="confirmok"></div><div class="confirmcancel"></div></div></div>');
        window.$('<div class="multi-value-header">Recover flights into ' + carrier.name + '</div>').prependTo(e);
        let container = window.$('<div class="multi-value-container"></div>').insertAfter(e.find('.multi-value-header'));

        if (eligibleEntries.length === 0) {
            // No fighter flights — but the carrier may still have eligible LCVs.
            let lcvSectionOnly = (window.confirm as unknown as ConfirmSelf).appendLcvRecoverSection(container, carrier);
            //...or ships its Docking Bay can take (3.14).
            let baySectionOnly = (window.confirm as unknown as ConfirmSelf).appendBayShipRecoverSection(container, carrier);
            if (lcvSectionOnly.count === 0 && baySectionOnly.count === 0) {
                window.$('<div class="multi-value-row"><span class="multi-value-label" style="font-style:normal;">No friendly flights in this hex are eligible for recovery.</span></div>').appendTo(container);
            }
            //OK commits the LCV and ship selections (no fighter allocation in this branch).
            window.$(".confirmok", e).on("click", function () {
                if (lcvSectionOnly.hasOverflow && lcvSectionOnly.hasOverflow()) {
                    alert('More LCVs selected than free rails. Uncheck some and try again.');
                    return;
                }
                let bayMsgOnly = baySectionOnly.hasOverflow();
                if (bayMsgOnly) { alert(bayMsgOnly); return; }
                lcvSectionOnly.commit();
                baySectionOnly.commit();
                e.remove();
            });
            window.$(".confirmcancel", e).on("click", function () { e.remove(); });
            e.appendTo("body").fadeIn(250);
            return;
        }

        //$('<div class="multi-value-row"><span class="multi-value-label" style="font-style:normal;">Check flights to dock into a hangar bay at end of turn.</span></div>').appendTo(container);

        // Live per-hangar capacity readout. Mirrors hangarDeployDock's pill
        // strip; baseFree counts OTHER flights' queued orders as committed and
        // treats THIS dialog's rows as the editable allocation. Launch orders
        // queued elsewhere on the same hangar consume the shared budget.
        let $capacityHeader = window.$('<div class="multi-value-row hangarCapacityHeader" style="font-style:normal;"></div>');
        container.append($capacityHeader);

        let rowFlightIds = new Set(eligibleEntries.map(function (e) { return parseInt(e.flight.id, 10); }));
        // baseFreeByHangar tracks the *physical box* free count usable by THIS
        // dialog. baseBudgetByHangar tracks the shared launch+land budget.
        // Both treat rows IN the dialog as reclaimable, rows NOT in the
        // dialog as committed.
        let baseFreeByHangar = new Map();
        let baseBudgetByHangar = new Map();
        getSystemArray(carrier).forEach(function (sys: ShipSystem) {
            if (!sys || !isDockHangar(sys)) return;
            let isCat = isCatapultSys(sys);
            if (!isCat && window.shipManager.systems.isDestroyed(carrier, sys)) return;

            let effective = effectiveHangarBoxes(sys);   //catapult → 1, regardless of damage
            //committed is in BOXES (fractional for ultralights); round the TOTAL up
            //to whole boxes so free space is whole boxes (mirrors occupiedBoxes).
            //MUST be occupancy-aware ACROSS bays (hangarUsedBoxesOnBay): a multi-bay
            //docked flight is ONE entry on its host bay whose occupancy list places
            //boxes on SIBLING bays — summing only this bay's own entries read a full
            //rail as empty and let the dialog allocate recovering flights onto it
            //(2026-07-12 fix; the eligibility path already used this helper).
            let committed = 0;
            if (typeof window.hangarUsedBoxesOnBay === 'function') {
                committed = window.hangarUsedBoxesOnBay(carrier, sys, isCat);
            } else if (Array.isArray(sys.hangarUsage)) {
                sys.hangarUsage.forEach(function (entry) { committed += entryBoxesIn(sys, entry); });
            }
            if (Array.isArray(sys.pendingDockOrders)) {
                sys.pendingDockOrders.forEach(function (o) {
                    let fid = parseInt(o.flightId, 10);
                    if (rowFlightIds.has(fid)) return;        //in dialog → reclaimable
                    let of = window.gamedata.getShip(fid);
                    committed += craftBoxesIn(sys, o.count, of ? of.unitSize : 1, fid);
                });
            }
            let freeBoxes = Math.max(0, effective - Math.ceil(committed));
            baseFreeByHangar.set(sys.id, freeBoxes);

            //Catapults have no launch+land output budget — set the budget to the
            //free-box count so capacity = min(free, budget) = free.
            if (isCat) {
                baseBudgetByHangar.set(sys.id, freeBoxes);
                return;
            }
            let output = parseInt(sys.output || 0, 10);
            let spent  = parseInt(sys.launchedThisTurn || 0, 10) + parseInt(sys.landedThisTurn || 0, 10);
            let budgetUsed = spent;
            if (Array.isArray(sys.pendingDockOrders)) {
                sys.pendingDockOrders.forEach(function (o) {
                    let fid = parseInt(o.flightId, 10);
                    if (rowFlightIds.has(fid)) return;        //reclaimable
                    budgetUsed += parseInt(o.count || 0, 10);
                });
            }
            if (Array.isArray(sys.pendingLaunchOrders)) {
                sys.pendingLaunchOrders.forEach(function (o) {
                    budgetUsed += parseInt(o.size || 0, 10);
                });
            }
            baseBudgetByHangar.set(sys.id, Math.max(0, output - budgetUsed));
        });

        let rowData: JQuery<HTMLElement>[] = [];
        eligibleEntries.forEach(function (entry) {
            let flight = entry.flight;
            let hangars = entry.hangars;
            let preExisting = queuedByFlight.get(parseInt(flight.id, 10));

            let active = countActiveCraftInFlightLocal(flight);
            if (active <= 0) return;

            // A flight already queued across >1 bay was auto-distributed (it's
            // bigger than any single rail) and must re-edit as an auto-distribute
            // row — never collapse back onto one recorded bay (which would assign
            // the whole flight to a 6-box rail and trip the overflow guard).
            let wasAutoDistributed = !!(preExisting && preExisting.bayCount > 1);

            // No SINGLE bay holds the whole flight, but the carrier's rails/bays
            // together do (entry.combinedFit) — offer an auto-distribute row that
            // greedily spreads the flight across bays on OK (matches the
            // Deployment-Phase "auto-distribute only" behaviour for rails).
            let autoDistribute = false;
            if (wasAutoDistributed || hangars.length === 0) {
                if (!wasAutoDistributed && !entry.combinedFit) return;
                let plan0 = distributeFlightAcrossBays(flight, active);
                if (plan0.length === 0) return;       //combined capacity gone since open — skip
                autoDistribute = true;
            } else if (preExisting && preExisting.hangar) {
                // Single-bay re-edit: ensure the previously-queued hangar appears
                // as an option even if eligibility recomputed without it (e.g.
                // stale-eligibility flight injected above).
                let alreadyListed = hangars.some(function (h) { return h.hangar === preExisting.hangar; });
                if (!alreadyListed) {
                    hangars = hangars.slice();
                    hangars.unshift({ hangar: preExisting.hangar, capacity: parseInt(flight.flightSize || 1, 10) });
                }
            }

            let label = flight.name + ' (' + active + ' x ' + flight.shipClass + ')';
            // Warrior regen: show that the whole flight reserves its FULL roster of
            // hangar slots (4 living craft still hold 6 boxes — space kept for the
            // destroyed craft that regrow after the dwell).
            if (window.flightRegeneratesWhileDocked && window.flightRegeneratesWhileDocked(flight)) {
                let rosterSlots = window.flightFullRosterCount(flight);
                if (rosterSlots > active) label += ' — reserves ' + rosterSlots + ' slots';
            }
            if (entry.stale) label += ' — queued (no longer in hex)';

            let row = window.$('<div class="multi-value-row"></div>');
            let $check = window.$('<input type="checkbox" class="deployDockCheck">');
            if (preExisting) $check.prop('checked', true);
            let $labelSpan = window.$('<span class="multi-value-label"><span class="hangar-craft-name"></span></span>');
            $labelSpan.find('.hangar-craft-name').text(label);
            $check.appendTo(row);
            $labelSpan.appendTo(row);

            let $hangarPick: Any; // a <select>, or null for a fixed-bay row; filled inside the forEach below, which narrowing cannot follow
            if (autoDistribute) {
                row.append(window.$('<span class="multi-value-max"> → across rails/bays</span>'));
                $hangarPick = null;
                row.data('autoDistribute', true);
            } else if (hangars.length === 1) {
                let only = hangars[0] as (typeof hangars)[number]; // length === 1
                let hangarName = hangarLabelFor(carrier, only.hangar);
                row.append(window.$('<span class="multi-value-max"> → ' + hangarName + '</span>'));
                $hangarPick = null;
                row.data('chosenHangar', only.hangar);
            } else {
                $hangarPick = window.$('<select class="multi-value-input deployDockHangar"></select>');
                hangars.forEach(function (h, i) {
                    let opt = window.$('<option></option>').attr('value', i).text(hangarLabelFor(carrier, h.hangar));
                    if (preExisting && preExisting.hangar === h.hangar) opt.prop('selected', true);
                    $hangarPick.append(opt);
                });
                row.append(window.$('<span class="multi-value-max"> → </span>'));
                row.append($hangarPick);
            }

            row.data('flight', flight);
            row.data('eligibleHangars', hangars);
            row.data('flightSize', active);
            $check.on('change', recomputeCapacity);
            if ($hangarPick) $hangarPick.on('change', recomputeCapacity);
            container.append(row);
            rowData.push(row);
            /* OFFICERS_PLAN.md Stage 32: a flight beyond its thrust is offered only for a Redline Pilot's landing (findEligibleFlightsForDocking) -
               the risk spelt out as in the per-flight Dock dialog, as the server rolls it once firing resolves. A stale row has no excess. */
            let excess = parseInt(entry.redlineExcess, 10) || 0;
            if (excess > 0) {
                window.$('<div class="multi-value-row" style="font-style:italic;padding-bottom:4px;color:#ffb070;"><span>Redline landing of ' + flight.name + ' on ' + carrier.name + ': ' + excess
                    + ' beyond the flight\'s thrust - a d20 of 1-' + Math.min(excess, 20) + ' crashes the Redline Pilot\'s fighter into it, and the rest break off.</span></div>')
                    .appendTo(container);
            }
        });

        if (rowData.length === 0) {
            e.remove();
            return;
        }

        recomputeCapacity();

        //Combined view: append any eligible LCVs below the fighter rows so a
        //carrier with both shows them in one dialog. Deferred commit — the OK
        //handler below calls lcvSection.commit() after the fighter allocation.
        let lcvSection = (window.confirm as unknown as ConfirmSelf).appendLcvRecoverSection(container, carrier);
        //And the ships its Docking Bay can take (3.14), committed the same deferred way. ONE craft
        //type per bay per turn is kept by greying, both ways (user request 2026-09-11, in place of the
        //OK-time refusal): a flight planned into a bay greys its ship rows (fighterClaim), and a
        //ticked ship holds its bay against the flight rows (refitRecoverConflicts).
        shipHeldBays = {};   //bay id -> true while a ship is ticked to dock there (refitRecoverConflicts)
        baySection = (window.confirm as unknown as ConfirmSelf).appendBayShipRecoverSection(container, carrier, {
            //Fighters using a bay as THIS dialog has them: its rows' live plans (their queued docks
            //are what OK rewrites), plus fighter launches and other flights' docks queued elsewhere.
            fighterClaim: function (bay: ShipSystem) {
                if ((computePerHangarUsage().get(bay.id) || 0) > 0) return true;
                let launching = Array.isArray(bay.pendingLaunchOrders)
                    && bay.pendingLaunchOrders.some(function (o) { return parseInt((o && o.size) || 0, 10) > 0; });
                return launching || (Array.isArray(bay.pendingDockOrders) && bay.pendingDockOrders.some(function (o) {
                    return !rowFlightIds.has(parseInt(o.flightId, 10)) && parseInt((o && o.count) || 0, 10) > 0;
                }));
            },
            onChange: refitRecoverConflicts
        });
        refitRecoverConflicts();

        // The flight half of the lock: a bay with a ship ticked takes no flight. An unticked row that
        // could only go there is greyed, a pick-list loses that bay (moving off it if it was the pick),
        // and an auto-distributed flight is routed round it (distributeFlightAcrossBays reads
        // shipHeldBays). A ticked row is left alone, so it can always be unticked. Then the ship rows
        // are re-greyed against the flights' plans.
        function refitRecoverConflicts() {
            if (!baySection) return;   //recomputeCapacity runs while the rows are still being built
            shipHeldBays = baySection.selectedBayIds();
            let why = 'ships are docking in the Docking Bay this turn';
            rowData.forEach(function ($row) {
                let $check = $row.find('.deployDockCheck');
                let checked = $check.is(':checked');
                let $pick = $row.find('.deployDockHangar');
                let reason: string | null = null;
                if ($pick.length) {
                    let eligible = $row.data('eligibleHangars') || [];
                    let heldAt = function (i: number) { let h = eligible[i]; return !!(h && shipHeldBays[h.hangar.id]); };
                    if (!checked && heldAt(parseInt($pick.val() || 0, 10))) {
                        let clear = -1;
                        eligible.forEach(function (_h: HangarCapacity, i: number) { if (clear === -1 && !heldAt(i)) clear = i; });
                        if (clear !== -1) $pick.val(clear);
                        else reason = why;
                    }
                    let picked = parseInt($pick.val() || 0, 10);
                    $pick.find('option').each(function (this: HTMLElement) {
                        let i = parseInt((this as HTMLOptionElement).value, 10);
                        (this as HTMLOptionElement).disabled = heldAt(i) && i !== picked;
                    });
                } else if (!checked) {
                    let chosen = $row.data('chosenHangar');
                    if (chosen ? shipHeldBays[chosen.id] : planForRow($row).length === 0) reason = why;
                }
                let $why = $row.data('bayWhy');
                if (!$why) {
                    $why = window.$('<span class="multi-value-max bay-row-why"></span>').appendTo($row.find('.multi-value-label').first());
                    $row.data('bayWhy', $why);
                }
                (window.confirm as unknown as ConfirmSelf).setDialogRowBlocked($row, $pick.length ? $check.add($pick) : $check, $why, reason);
            });
            baySection.refit();
        }

        window.$(".confirmok", e).on("click", function () {
            // Reject if any hangar would overflow free boxes OR the shared
            // launch+land budget. Physical capacity is measured in BOXES
            // (unitSize<1 craft cost >1 box each); the launch+land budget is in
            // CRAFT. Mirrors hangarDeployDock's guard. Each checked row resolves
            // to a per-bay plan: a single chosen hangar for ordinary flights, a
            // greedy multi-bay split for auto-distribute rows (rails).
            let perBoxes = new Map();
            let perCraft = new Map();
            rowData.forEach(function ($row) {
                if (!$row.find('.deployDockCheck').is(':checked')) return;
                let f = $row.data('flight');
                let slots = planForRow($row);
                slots.forEach(function (slot) {
                    perCraft.set(slot.hangar.id, (perCraft.get(slot.hangar.id) || 0) + slot.count);
                    perBoxes.set(slot.hangar.id, (perBoxes.get(slot.hangar.id) || 0) + craftBoxesIn(slot.hangar, slot.count, f ? f.unitSize : 1));
                });
                // Warrior regen: the whole flight reserves its FULL roster of boxes,
                // not just the live craft it distributes. Add the EXTRA reserved boxes
                // (roster − allocated) ONCE — on the plan's first bay — so a flight
                // split across bays isn't double-counted (which per-slot inflation would).
                if (f && slots.length > 0 && window.flightRegeneratesWhileDocked && window.flightRegeneratesWhileDocked(f)) {
                    let allocated = slots.reduce(function (s, sl) { return s + parseInt(sl.count || 0, 10); }, 0);
                    let extra = window.flightFullRosterCount(f) - allocated;
                    if (extra > 0) {
                        let bpc = boxesPerCraftFromUnitSize(f.unitSize);
                        let hid = (slots[0] as DockSlot).hangar.id; // slots.length > 0 checked above
                        perBoxes.set(hid, (perBoxes.get(hid) || 0) + extra * bpc);
                    }
                }
            });
            let overflow: string[] = [];
            perBoxes.forEach(function (boxesUsed, hangarId) {
                let avail = baseFreeByHangar.get(hangarId) || 0;
                let budget = baseBudgetByHangar.get(hangarId) || 0;
                let craftUsed = perCraft.get(hangarId) || 0;
                if (boxesUsed > avail || craftUsed > budget) {
                    overflow.push(hangarLabelByIdFor(carrier, hangarId) + ' (' + boxesUsed + '/' + avail + ' boxes)');
                }
            });
            if (overflow.length > 0) {
                alert('Cannot recover: capacity or launch+land budget exceeded in ' + overflow.join(', ') + '. Uncheck flights or pick a different hangar.');
                return;
            }

            //Stage 10.6.2: aggregate customFighter cap across checked flights.
            //Per-row eligibility already requires each flight's full count to
            //fit individually, but multiple same-named flights can still
            //collectively exceed the carrier's cap.
            let customOverflow = checkCustomFighterAggregate(carrier, rowData);
            if (customOverflow.length > 0) {
                alert('Cannot recover: customFighter cap exceeded — ' + customOverflow.join(', ') + '. Uncheck flights.');
                return;
            }

            //LCV section: bail before any write if more LCVs are checked than free rails.
            if (lcvSection.hasOverflow && lcvSection.hasOverflow()) {
                alert('More LCVs selected than free LCV rails. Uncheck some and try again.');
                return;
            }

            //Docking Bay (3.14): the ship rows' own verdict, then one craft type per turn - a
            //flight planned into a bay and ships docking into it cannot share the turn.
            let bayMsg = baySection.hasOverflow();
            if (!bayMsg) {
                let baySel = baySection.selectedBayIds();
                perBoxes.forEach(function (_boxes, hangarId) {
                    if (baySel[hangarId]) bayMsg = 'Only one type of craft may be recovered through the Docking Bay per turn - recover its ships or its fighters, not both.';
                });
            }
            if (bayMsg) { alert(bayMsg); return; }

            rowData.forEach(function ($row) {
                let flight = $row.data('flight');
                if (!flight) return;
                if (!$row.find('.deployDockCheck').is(':checked')) {
                    //Unchecked: strip THIS carrier's queued orders for this flight.
                    //Cross-carrier orders (player queued elsewhere) survive — they
                    //get amended from that carrier's tooltip or the per-flight Dock.
                    stripFlightFromCarrier(carrier, flight);
                    return;
                }
                let plan = planForRow($row);
                if (plan.length === 0) return;
                //Atomic rewrite on THIS carrier — strip any pre-existing split for
                //the flight, then write the new per-bay order(s). A single-bay
                //dock writes one order; an auto-distribute row writes one per bay.
                stripFlightFromCarrier(carrier, flight);
                plan.forEach(function (slot) {
                    if (slot.count <= 0) return;
                    if (!Array.isArray(slot.hangar.pendingDockOrders)) slot.hangar.pendingDockOrders = [];
                    slot.hangar.pendingDockOrders.push({ flightId: parseInt(flight.id, 10), count: slot.count });
                    slot.hangar.pendingDockOrdersDirty = true;
                });
            });

            //Commit the LCV section's selections (deferred until OK, same as the
            //fighter rows). Done after the fighter allocation so both apply together.
            if (lcvSection.commit) lcvSection.commit();
            baySection.commit();

            //Stage 10.2: project bulk-recover orders into every hangar tooltip
            //so the carrier's hangar systemInfo shows "(Recovering)" lines and
            //the projected "Carrying" total immediately on dialog close.
            if (typeof window.refreshFiringHangarTooltips === 'function') {
                window.refreshFiringHangarTooltips();
            }

            e.remove();
        });
        window.$(".confirmcancel", e).on("click", function () { e.remove(); });

        e.appendTo("body").fadeIn(250);

        function computePerHangarUsage() {
            let per = new Map();
            rowData.forEach(function ($row) {
                if (!$row.find('.deployDockCheck').is(':checked')) return;
                let f = $row.data('flight');
                let slots = planForRow($row);
                slots.forEach(function (slot) {
                    per.set(slot.hangar.id, (per.get(slot.hangar.id) || 0) + slot.count);
                });
                // Warrior regen: the whole flight reserves its FULL roster of slots,
                // not just the live craft it distributes — so the pill reads 6/6, not
                // 4/6, once a 4-of-6 Warrior is checked. Add the extra reserved slots
                // (roster − allocated) ONCE on the plan's first bay (matching the
                // commit-path overflow guard; avoids per-bay double-count on a split).
                if (f && slots.length > 0 && window.flightRegeneratesWhileDocked && window.flightRegeneratesWhileDocked(f)) {
                    let allocated = slots.reduce(function (s, sl) { return s + parseInt(sl.count || 0, 10); }, 0);
                    let extra = window.flightFullRosterCount(f) - allocated;
                    if (extra > 0) {
                        let hid = (slots[0] as DockSlot).hangar.id; // slots.length > 0 checked above
                        per.set(hid, (per.get(hid) || 0) + extra);
                    }
                }
            });
            return per;
        }

        // Resolve a checked row to its per-bay [{hangar, count}] plan. Ordinary
        // rows put the whole flight in the chosen/dropdown hangar; an auto-
        // distribute row (flight bigger than any single bay) greedily spreads it
        // across the carrier's bays. Returns [] if nothing is allocable.
        function planForRow($row: JQuery<HTMLElement>): DockSlot[] {
            let count = parseInt($row.data('flightSize') || 0, 10);
            if (count <= 0) return [];
            if ($row.data('autoDistribute')) {
                return distributeFlightAcrossBays($row.data('flight'), count);
            }
            let hangar = $row.data('chosenHangar');
            if (!hangar) {
                let idx = parseInt($row.find('.deployDockHangar').val() || 0, 10);
                let eligible = $row.data('eligibleHangars');
                if (!eligible || !eligible[idx]) return [];
                hangar = eligible[idx].hangar;
            }
            return [{ hangar: hangar, count: count }];
        }

        // Greedily spread $count craft of $flight across the carrier's bays
        // (biggest free first), using the dialog's already-computed free-box and
        // launch+land budget maps. Capacity is in BOXES (unitSize<1 craft cost
        // >1 box each); the launch+land budget is in CRAFT. Returns
        // [{hangar, count}] or [] if combined capacity can't hold the flight.
        function distributeFlightAcrossBays(flight: Ship, count: number) {
            let u = flight ? parseFloat(flight.unitSize) : 1;
            //per-craft boxes: >1 superheavy, fractional 0.5 ultralight, else 1.
            let perCraftBoxes = (u > 0 && u < 1) ? Math.ceil(1 / u) : (u > 1 ? 1 / u : 1);
            let bays: { hangar: ShipSystem; fit: number; free: number }[] = [];
            getSystemArray(carrier).forEach(function (sys) {
                if (!sys || !isDockHangar(sys)) return;
                if (!baseFreeByHangar.has(sys.id)) return;
                //A Docking Bay a ship is ticked to dock in takes no flight this turn (3.14).
                //Guarded: this runs from recomputeCapacity before the ship section exists.
                if (shipHeldBays && shipHeldBays[sys.id]) return;
                let freeBoxes = baseFreeByHangar.get(sys.id);
                let budget    = baseBudgetByHangar.get(sys.id);
                let isCat = isCatapultSys(sys);
                //Craft this bay can take: catapult counts 1:1, else floor(boxes /
                //per-craft) capped by the launch+land budget.
                let craftFit = isCat ? Math.min(freeBoxes, budget)
                                     : Math.min(Math.floor(freeBoxes / perCraftBoxes), budget);
                if (craftFit > 0) bays.push({ hangar: sys, fit: craftFit, free: freeBoxes });
            });
            //Fill rank first - a Docking Bay LAST, its boxes being the only ones a ship can use
            //(HangarShared.bayFillRank, user 2026-09-11) - then biggest free first.
            bays.sort(function (a, b) {
                return (window.HangarShared.bayFillRank(a.hangar, flight) - window.HangarShared.bayFillRank(b.hangar, flight))
                    || (b.free - a.free);
            });

            let remaining = count;
            let plan: DockSlot[] = [];
            for (let i = 0; i < bays.length && remaining > 0; i++) {
                let take = Math.min(remaining, (bays[i] as (typeof bays)[number]).fit); // i < bays.length
                if (take <= 0) continue;
                plan.push({ hangar: (bays[i] as (typeof bays)[number]).hangar, count: take }); // i < bays.length
                remaining -= take;
            }
            return (remaining > 0) ? [] : plan;
        }

        //Stage 10.6.2: aggregate customFighter demand across the checked rows.
        //Pending dock orders that the dialog is about to REWRITE (rows about
        //to be re-queued) are treated as reclaimable — they get stripped via
        //stripFlightFromCarrier before the new push. Other pending orders on
        //THIS carrier (not in the dialog) stay committed.
        function checkCustomFighterAggregate(carrier: Ship, rows: JQuery<HTMLElement>[]) {
            let demand = new Map();
            let inDialog = new Set();
            rows.forEach(function ($row) {
                let f = $row.data('flight');
                if (f) inDialog.add(parseInt(f.id, 10));
                if (!$row.find('.deployDockCheck').is(':checked')) return;
                if (!f) return;
                let name = String(f.customFtrName || '');
                if (!name) return;
                let count = parseInt($row.data('flightSize') || 0, 10);
                demand.set(name, (demand.get(name) || 0) + count);
            });
            if (demand.size === 0) return [];

            let overflows: string[] = [];
            demand.forEach(function (count, name) {
                let declared = (carrier.customFighter && carrier.customFighter[name])
                    ? parseInt(carrier.customFighter[name], 10) : 0;
                let committed = 0;
                getSystemArray(carrier).forEach(function (sys: ShipSystem) {
                    if (!sys || (sys.name !== 'hangar' && sys.name !== 'catapult' && sys.name !== 'fighterRail')) return;
                    if (Array.isArray(sys.hangarUsage)) {
                        sys.hangarUsage.forEach(function (entry) {
                            if (entry.customFtrName !== name) return;
                            committed += parseInt(entry.flightSize || 1, 10);
                        });
                    }
                    if (Array.isArray(sys.pendingDockOrders)) {
                        sys.pendingDockOrders.forEach(function (o) {
                            if (inDialog.has(parseInt(o.flightId, 10))) return;     //reclaimable
                            let f2 = window.gamedata.getShip(o.flightId);
                            if (!f2 || String(f2.customFtrName || '') !== name) return;
                            committed += parseInt(o.count || 0, 10);
                        });
                    }
                });
                if (committed + count > declared) {
                    overflows.push(name + ' ' + (committed + count) + '/' + declared);
                }
            });
            return overflows;
        }

        function recomputeCapacity() {
            let per = computePerHangarUsage();
            let anyOverflow = false;
            let $pillContainer = window.$('<span class="hangar-capacity-pills"></span>');
            getSystemArray(carrier).forEach(function (sys) {
                if (!sys || (sys.name !== 'hangar' && sys.name !== 'catapult' && sys.name !== 'fighterRail')) return;
                if (!baseFreeByHangar.has(sys.id)) return;
                let avail = baseFreeByHangar.get(sys.id);
                let budget = baseBudgetByHangar.get(sys.id);
                let cap   = Math.min(avail, budget);
                let used  = per.get(sys.id) || 0;
                //Hide bays with no room this recover (a full rail whose fighters are
                //already committed): they can't receive anything, so listing them as
                //"6/6" only clutters the readout and misled players into thinking a
                //full rail was a valid target (user request 2026-07-12). A bay the
                //dialog is actively filling (used > 0) always stays visible so it
                //doesn't vanish mid-interaction (and an overfilled one must show to
                //flag the error).
                if (cap <= 0 && used <= 0) return;
                let color = (used > cap) ? '#ff5050' : (used > 0 ? '#ffff80' : '#bdbdbd');
                if (used > cap) anyOverflow = true;
                window.$('<span class="hangar-capacity-pill" style="color:' + color + ';"></span>')
                    .text(hangarLabelFor(carrier, sys) + ': ' + used + '/' + cap)
                    .appendTo($pillContainer);
            });
            if ($pillContainer.children().length === 0) {
                $pillContainer.append('<span style="color:#bdbdbd;">All bays full</span>');
            }
            $capacityHeader.empty()
                .append('<span class="hangar-capacity-label">Available Hangar Capacity:</span>')
                .append($pillContainer);
            window.$('.confirmok', e).css('opacity', anyOverflow ? 0.6 : 1);

            refitRecoverConflicts();   //a flight planned into a Docking Bay greys its ship rows
        }

        // Remove all queued dock-order entries for $flight from every hangar
        // on $carrier. Mirrors the per-flight Dock dialog's
        // replaceDockOrdersForFlight but scoped to a single carrier so we
        // don't disturb queues a player may have set up on OTHER carriers.
        function stripFlightFromCarrier(carrier: ShipBlueprint, flight: Ship) {
            let fid = parseInt(flight.id, 10);
            if (!Array.isArray(carrier.systems)) return;
            carrier.systems.forEach(function (sys: ShipSystem) {
                if (!sys || (sys.name !== 'hangar' && sys.name !== 'catapult' && sys.name !== 'fighterRail')) return;
                if (!Array.isArray(sys.pendingDockOrders)) return;
                let before = sys.pendingDockOrders.length;
                sys.pendingDockOrders = sys.pendingDockOrders.filter(function (o) {
                    return parseInt(o.flightId, 10) !== fid;
                });
                if (sys.pendingDockOrders.length !== before) {
                    sys.pendingDockOrdersDirty = true;
                }
            });
        }

        function countActiveCraftInFlightLocal(flight: Ship) {
            if (!Array.isArray(flight.systems)) return 0;
            let n = 0;
            (flight.systems as Fighter[]).forEach(function (ftr) { // a flight's systems are its craft
                if (window.shipManager.systems.isDestroyed(flight, ftr)) return;
                // Stage S (S-d): cut-off integrated fighters can't dock — exclude them so
                // the bulk-recover dialog's capacity math matches what the server accepts.
                if (window.shipManager.criticals.isCutOffFighter(ftr)) return;
                n++;
            });
            return n;
        }

        // Canonical bodies in hangarShared.js (Catapult N / Fighter Rail N /
        // location-prefixed hangar labels).
        function hangarLabelFor(carrier: Ship, hangar: ShipSystem) { return window.HangarShared.hangarLabelFor(carrier, hangar); }

        function hangarLabelByIdFor(carrier: Ship, hangarId: number | string) { return window.HangarShared.hangarLabelByIdFor(carrier, hangarId); }
    },

    // === Hangar Operations Stage 7: deployment-phase dock dialog ===
    //
    // Flow (called from DeploymentPhaseStrategy when player clicks a friendly
    // hangar ship while flights are pending deployment):
    //   1. Enumerate same-slot fighter flights that are deploying THIS turn
    //      and haven't been placed/docked yet.
    //   2. Show one row per flight with a checkbox + the hangar it would land in.
    //   3. OK: for each checked flight, queue a pendingDeployStartOrders entry
    //      on the chosen hangar AND set flight.pendingDeployDock so the client
    //      validator skips its missing position. Unchecked flights with a
    //      pre-existing pendingDeployDock get UN-docked atomically.
    //
    // On the next dialog open, currently-queued flights show pre-checked so
    // the player can amend or cancel without re-opening.
    // Issue 6: when the player clicks "DOCK flight" in the SelectFromShips
    // picker and there's more than one eligible carrier in the hex, this
    // sub-picker dialog lets them choose which carrier to dock with. Mirrors
    // the Firing-Phase carrier picker (SelectFromShips uses for that) but does
    // not allow splitting the flight — the player picks ONE carrier and the
    // whole flight goes into that carrier's first compatible hangar.
    //
    // $carriers is an array of {ship, hangars:[{hangar, capacity}, ...]} as
    // produced by SelectFromShips' eligible-carrier collector.
    hangarDeployDockCarrierPicker: function hangarDeployDockCarrierPicker(flight: Ship, carriers: { ship: Ship; hangars: ReturnType<NonNullable<Window['DeploymentDock']>['eligibleHangarsForFlight']> }[]) { // SelectFromShips' EligibleCarrier rows
        if (!flight || !Array.isArray(carriers) || carriers.length === 0) return;
        if (!window.DeploymentDock || typeof window.DeploymentDock.autoQueueDockOnCarrier !== 'function') return;

        let e = window.$('<div class="confirm error multi-value-confirm hangar-confirm hangarDeployCarrierPicker"><div class="ui"><div class="confirmcancel"></div></div></div>');
        window.$('<div class="multi-value-header">Dock ' + flight.name + ' — choose carrier</div>').prependTo(e);
        let container = window.$('<div class="multi-value-container"></div>').insertAfter(e.find('.multi-value-header'));
        window.$('<div class="multi-value-row"><span class="multi-value-label" style="font-style:normal;">Pick which carrier the flight should dock into.</span></div>').appendTo(container);

        carriers.forEach(function (entry) {
            let carrier = entry.ship;
            //Sum free boxes across the carrier's eligible hangars for the readout.
            let totalCapacity = 0;
            entry.hangars.forEach(function (h) { totalCapacity += parseInt(h.capacity || 0, 10); });
            //Boxes this flight needs: unitSize<1 craft cost >1 box each, unitSize>1
            //ultralights a fractional box each; round the total need UP to whole boxes.
            let size = parseInt(flight.flightSize || 1, 10);
            let fu = parseFloat(flight.unitSize);
            let bpc = (fu > 0 && fu < 1) ? Math.ceil(1 / fu) : (fu > 1 ? 1 / fu : 1);
            let boxesNeeded = Math.ceil(size * bpc);

            let row = window.$('<div class="multi-value-row"></div>');
            let btn = window.$('<div class="name-value-button-ally" style="flex:1;">DOCK IN ' + carrier.name.toUpperCase() + ' (' + boxesNeeded + '/' + totalCapacity + ' boxes)</div>');
            btn.on('click', function () {
                if (window.DeploymentDock.autoQueueDockOnCarrier(carrier, flight)) {
                    e.remove();
                    if (typeof window.refreshDeploymentUIForDeployStart === 'function') {
                        window.refreshDeploymentUIForDeployStart();
                    }
                    if (typeof window.selectShipInDeploymentPhase === 'function') {
                        window.selectShipInDeploymentPhase(carrier);
                    }
                }
            });
            row.append(btn);
            container.append(row);
        });

        window.$(".confirmcancel", e).on("click", function () { e.remove(); });
        e.appendTo("body").fadeIn(250);
    },

    // LCV Rails: per-rail picker for deploy-docking an LCV. Lists every FREE rail
    // across the eligible carrier(s) sharing the clicked hex as a radio row
    // ("Carrier — LCV Rail N"), so the player picks the EXACT rail (not just the
    // carrier's first free one). One LCV → one rail (mutually exclusive). Mirrors
    // the Firing-Phase per-rail lcvDock dialog. $carriers is [{ship, free}, ...].
    lcvDeployDockCarrierPicker: function lcvDeployDockCarrierPicker(lcv?: Ship, carriers?: { ship: Ship; free: number }[]) {
        if (!lcv || !Array.isArray(carriers) || carriers.length === 0) return;
        if (!window.DeploymentDock || typeof window.DeploymentDock.queueLcvDeployDock !== 'function') return;
        if (typeof window.DeploymentDock.freeLcvDeployRails !== 'function') return;
        if (typeof window.isLCVRailSystem !== 'function') return;

        // Flatten to one choice per free rail across all eligible carriers.
        let choices: LcvRailChoice[] = [];
        carriers.forEach(function (entry) {
            let carrier = entry.ship;
            window.DeploymentDock.freeLcvDeployRails(carrier, lcv.id).forEach(function (rail) {
                choices.push({ carrier: carrier, rail: rail });
            });
        });
        if (choices.length === 0) return;

        let e = window.$('<div class="confirm error multi-value-confirm hangar-confirm hangarDeployCarrierPicker"><div class="ui"><div class="confirmok"></div><div class="confirmcancel"></div></div></div>');
        window.$('<div class="multi-value-header">Dock ' + lcv.name + ' — choose LCV rail</div>').prependTo(e);
        let container = window.$('<div class="multi-value-container"></div>').insertAfter(e.find('.multi-value-header'));
        //$('<div class="multi-value-row"><span class="multi-value-label" style="font-style:normal;">Pick which LCV rail to dock onto.</span></div>').appendTo(container);

        let rowChecks: { $chk: JQuery<HTMLElement>; choice: LcvRailChoice }[] = [];
        choices.forEach(function (choice, idx) {
            //"Carrier — LCV Rail <Location> N" (window.lcvRailLabel — shared label).
            let railName = window.lcvRailLabel(choice.carrier, choice.rail);
            let labelText = choice.carrier.name + ' — ' + railName;
            let row = window.$('<div class="multi-value-row" style="justify-content:center; gap:8px;"></div>');
            let $chk = window.$('<input type="checkbox" class="lcvDeployDockCheck">');
            if (idx === 0) $chk.prop('checked', true);   //default to the first rail
            let $labelSpan = window.$('<span class="multi-value-label" style="flex:0 0 auto; text-align:left; margin:0;"><span class="hangar-craft-name"></span></span>');
            $labelSpan.find('.hangar-craft-name').text(labelText);
            $chk.appendTo(row);
            $labelSpan.appendTo(row);
            container.append(row);
            rowChecks.push({ $chk: $chk, choice: choice });
            // Mutually exclusive: checking one rail unchecks the rest.
            $chk.on('change', function () {
                if ($chk.is(':checked')) {
                    rowChecks.forEach(function (rc) { if (rc.$chk !== $chk) rc.$chk.prop('checked', false); });
                }
            });
        });

        window.$(".confirmok", e).on("click", function () {
            let picked = rowChecks.filter(function (rc) { return rc.$chk.is(':checked'); })[0];
            if (picked && window.DeploymentDock.queueLcvDeployDock(picked.choice.carrier, lcv, picked.choice.rail)) {
                e.remove();
                if (typeof window.refreshDeploymentUIForDeployStart === 'function') {
                    window.refreshDeploymentUIForDeployStart();
                }
                if (typeof window.selectShipInDeploymentPhase === 'function') {
                    window.selectShipInDeploymentPhase(picked.choice.carrier);
                }
            } else {
                e.remove();
            }
        });
        window.$(".confirmcancel", e).on("click", function () { e.remove(); });
        e.appendTo("body").fadeIn(250);
    },

    hangarDeployDock: function hangarDeployDock(carrier: Ship) {
        if (!carrier) return;
        if (!window.DeploymentDock || typeof window.DeploymentDock.findPendingFlightsForCarrier !== 'function') return;
        if (typeof window.DeploymentDock.eligibleHangarsForFlight !== 'function') return;

        // Shared pure helpers (canonical bodies in hangarShared.js). Stage 16:
        // isDockHangar treats a Catapult as a dock-capable hangar that holds
        // exactly ONE fighter regardless of box count / damage.
        let isDockHangar = window.HangarShared.isDockHangar;
        let effectiveHangarBoxes = window.HangarShared.effectiveHangarBoxes;
        let entryBoxesIn = window.HangarShared.entryBoxesInHangar;
        let craftBoxesIn = window.HangarShared.craftBoxesInHangar;

        let pending = window.DeploymentDock.findPendingFlightsForCarrier(carrier);

        // Pre-check flights already queued to THIS carrier (re-edit case).
        // Build a map: flightId → existing {hangar, bayCount} so OK can detect
        // "uncheck = cancel". bayCount tracks how many distinct bays the flight
        // is queued across — a flight spread over >1 bay was auto-distributed
        // (a flight bigger than any single rail) and must re-edit as an
        // auto-distribute row, NOT collapse back onto its first recorded bay.
        let preCheckedByFlight = new Map<number, { hangar: ShipSystem; bayCount: number }>();
        if (Array.isArray(carrier.systems)) {
            carrier.systems.forEach(function (sys: ShipSystem) {
                if (!sys || !isDockHangar(sys)) return;
                if (!Array.isArray(sys.pendingDeployStartOrders)) return;
                sys.pendingDeployStartOrders.forEach(function (o) {
                    let fid = parseInt(o.flightId, 10);
                    let prior = preCheckedByFlight.get(fid);
                    if (prior) { prior.bayCount += 1; }
                    else { preCheckedByFlight.set(fid, { hangar: sys, bayCount: 1 }); }
                });
            });
        }

        // Anything queued here counts as eligible (it WAS eligible at queue time;
        // ensure it appears in the re-edit list even if no fresh hangar capacity
        // remains, since the existing reservation IS its capacity).
        let pendingIds = new Set(pending.map(function (f) { return parseInt(f.id, 10); }));
        preCheckedByFlight.forEach(function (_v, flightId) {
            if (pendingIds.has(flightId)) return;
            let f = window.gamedata.getShip(flightId);
            if (f) pending.push(f);
        });

        // Stage 7 / Issue 7: open the dialog even when there's nothing actionable,
        // so the player sees "No Hangar Operations available" rather than the
        // tooltip silently dropping the click. The empty-state branch below
        // renders that message and only the Cancel button.
        let e = window.$('<div class="confirm error multi-value-confirm hangar-confirm hangarDeployDock"><div class="ui"><div class="confirmok"></div><div class="confirmcancel"></div></div></div>');
        window.$('<div class="multi-value-header">Dock flights into ' + carrier.name + '</div>').prependTo(e);
        let container = window.$('<div class="multi-value-container"></div>').insertAfter(e.find('.multi-value-header'));

        //LCV Rails: a deploy-docked LCV (pendingLcvDeployStartOrders) is a full
        //ship, not a flight, so it never appears in the fighter `pending` list.
        //Count its rails up-front so the empty-state guard below stays open when
        //the ONLY thing to manage is an LCV un-dock. The actual rows + commit are
        //appended after the fighter rows further down.
        let lcvDeployRailCount = 0;
        if (Array.isArray(carrier.systems) && window.isLCVRailSystem) {
            carrier.systems.forEach(function (s: ShipSystem) {
                if (window.isLCVRailSystem(s)
                    && Array.isArray(s.pendingLcvDeployStartOrders)
                    && s.pendingLcvDeployStartOrders.length > 0) {
                    lcvDeployRailCount++;
                }
            });
        }

        //Docking Bay (3.14): a ship deploy-docked into a bay keeps the dialog open the same way.
        let bayDeployShipCount = 0;
        if (Array.isArray(carrier.systems)) {
            carrier.systems.forEach(function (s: ShipSystem) {
                if (window.HangarShared.isDockingBaySys(s) && Array.isArray(s.pendingBayShipDeployStartOrders)) {
                    bayDeployShipCount += s.pendingBayShipDeployStartOrders.length;
                }
            });
        }

        if (pending.length === 0 && lcvDeployRailCount === 0 && bayDeployShipCount === 0) {
            window.$('<div class="multi-value-row"><span class="multi-value-label" style="font-style:normal;">No Hangar Operations available.</span></div>').appendTo(container);
            //Hide OK — there's nothing to commit. Cancel just closes.
            window.$('.confirmok', e).hide();
            window.$(".confirmcancel", e).on("click", function () { e.remove(); });
            e.appendTo("body").fadeIn(250);
            return;
        }

        //Only the fighter-dock instruction when there ARE fighter flights to dock
        //(an LCV-only dialog skips it — its own "LCV Rails" section header suffices).
        //if (pending.length > 0) {
        //    $('<div class="multi-value-row"><span class="multi-value-label" style="font-style:normal;">Check flights to dock into a hangar bay instead of placing on the map.</span></div>').appendTo(container);
        //}

        //Live per-hangar capacity readout. Recomputed on every checkbox/dropdown
        //change so the player sees overflow before pressing OK. Without this the
        //independent per-row eligibility checks at dialog open let the player
        //queue multiple flights that each individually fit but together exceed
        //the hangar — the server then silently dropped the overflow with a fail
        //note, leaving the player confused about why fewer fighters docked.
        let $capacityHeader = window.$('<div class="multi-value-row hangarCapacityHeader" style="font-style:normal;"></div>');
        if (pending.length > 0) container.append($capacityHeader);

        //Base free per hangar (treats reservations from flights NOT in the
        //dialog as committed; reservations from flights IN the dialog are
        //reclaimable since the dialog will replace them on OK).
        let rowFlightIds = new Set(pending.map(function (f) { return parseInt(f.id, 10); }));
        let baseFreeByHangar = new Map();
        getSystemArray(carrier).forEach(function (sys: ShipSystem) {
            if (!sys || !isDockHangar(sys)) return;
            if (window.shipManager.systems.isDestroyed(carrier, sys)) return;
            let effective = effectiveHangarBoxes(sys);
            //committed is in BOXES (fractional for ultralights); round the TOTAL up
            //to whole boxes so free space is whole boxes (mirrors occupiedBoxes).
            let committed = 0;
            if (Array.isArray(sys.hangarUsage)) {
                sys.hangarUsage.forEach(function (entry) { committed += entryBoxesIn(sys, entry); });
            }
            if (Array.isArray(sys.pendingDeployStartOrders)) {
                sys.pendingDeployStartOrders.forEach(function (o) {
                    let fid = parseInt(o.flightId, 10);
                    if (rowFlightIds.has(fid)) return;     //in dialog → reclaimable, don't double-count
                    let f = window.gamedata.getShip(fid);
                    if (!f) return;
                    //Multi-bay orders carry a per-bay count slice; single-bay orders
                    //reserve the whole flight (mirrors hangarFreeBoxes).
                    let slice = (o.count != null && parseInt(o.count, 10) > 0)
                        ? parseInt(o.count, 10)
                        : parseInt(f.flightSize || 1, 10);
                    committed += craftBoxesIn(sys, slice, f.unitSize);
                });
            }
            baseFreeByHangar.set(sys.id, Math.max(0, effective - Math.ceil(committed)));
        });

        // Build rows. Track per-flight {row, flight, hangarSelect (or fixed hangar)}.
        let rowData: JQuery<HTMLElement>[] = [];
        pending.forEach(function (flight) {
            let preExisting = preCheckedByFlight.get(parseInt(flight.id, 10));
            let eligibleHangars = window.DeploymentDock.eligibleHangarsForFlight(carrier, flight);

            // A flight already queued across >1 bay was auto-distributed (it's
            // bigger than any single rail) — it must re-edit as an auto-distribute
            // row, never collapse back onto one recorded bay (that would assign
            // the whole flight to a 6-box rail and trip the overflow guard, e.g.
            // "Fighter Rail 4 (12/6)").
            let wasAutoDistributed = !!(preExisting && preExisting.bayCount > 1);

            // No SINGLE bay holds the whole flight. If the carrier's COMBINED free
            // capacity fits it (e.g. a 9-flight across a StrikeCarrier's 6+3 rails),
            // offer an auto-distribute row — the flight greedily spreads across bays
            // on OK (no per-bay UI, per the "auto-distribute only" design call).
            let autoDistribute = false;
            if (wasAutoDistributed || eligibleHangars.length === 0) {
                //Reclaim THIS flight's own reservations so a re-edit re-plans
                //against true free capacity (not its already-queued boxes).
                let plan = window.DeploymentDock.distributeFlightAcrossHangars(carrier, flight, flight.id);
                if (plan.length === 0) return;            //even combined capacity can't hold it — skip the row
                autoDistribute = true;
            } else if (preExisting && preExisting.hangar) {
                // Single-bay re-edit: keep the queued hangar selectable even if
                // other pre-checked rows re-counted capacity below it.
                let alreadyListed = eligibleHangars.some(function (h) { return h.hangar === preExisting.hangar; });
                if (!alreadyListed) {
                    eligibleHangars.unshift({ hangar: preExisting.hangar, capacity: parseInt(flight.flightSize || 1, 10) });
                }
            }

            let size = parseInt(flight.flightSize || 1, 10);
            let label = flight.name + ' (' + size + ' x ' + flight.shipClass + ')';
            let row = window.$('<div class="multi-value-row"></div>');
            //margin/vertical-align handled by .deployDockCheck CSS in (window.confirm as unknown as ConfirmSelf).css
            let $check = window.$('<input type="checkbox" class="deployDockCheck">');
            if (preExisting) $check.prop('checked', true);
            let $labelSpan = window.$('<span class="multi-value-label"><span class="hangar-craft-name"></span></span>');
            $labelSpan.find('.hangar-craft-name').text(label);
            $check.appendTo(row);
            $labelSpan.appendTo(row);

            // Hangar dropdown (or single static label when only one option). An
            // auto-distribute flight shows a fixed "across bays" label and no picker.
            let $hangarPick: Any; // a <select>, or null for a fixed-bay row; filled inside the forEach below, which narrowing cannot follow
            if (autoDistribute) {
                row.append(window.$('<span class="multi-value-max"> → across rails/bays</span>'));
                $hangarPick = null;
                row.data('autoDistribute', true);
            } else if (eligibleHangars.length === 1) {
                let only = eligibleHangars[0] as (typeof eligibleHangars)[number]; // length === 1
                let hangarName = hangarLabelFor(carrier, only.hangar);
                row.append(window.$('<span class="multi-value-max"> → ' + hangarName + '</span>'));
                $hangarPick = null;
                row.data('chosenHangar', only.hangar);
            } else {
                $hangarPick = window.$('<select class="multi-value-input deployDockHangar"></select>');
                eligibleHangars.forEach(function (h, i) {
                    let opt = window.$('<option></option>').attr('value', i).text(hangarLabelFor(carrier, h.hangar));
                    if (preExisting && preExisting.hangar === h.hangar) opt.prop('selected', true);
                    $hangarPick.append(opt);
                });
                row.append(window.$('<span class="multi-value-max"> → </span>'));
                row.append($hangarPick);
            }

            row.data('flight', flight);
            row.data('eligibleHangars', eligibleHangars);
            //Recompute aggregate usage whenever this row's check or destination changes.
            $check.on('change', recomputeCapacity);
            if ($hangarPick) $hangarPick.on('change', recomputeCapacity);
            container.append(row);
            rowData.push(row);
        });

        //LCV Rails: fold in an un-dock section for any LCV deploy-docked onto a
        //rail this session (Issue 1 — previously the only way to release a
        //deploy-docked LCV was a page refresh). Unchecking + OK releases it.
        let lcvDeploySection = (window.confirm as unknown as ConfirmSelf).appendLcvDeployDockSection(container, carrier);
        //And the ships deploy-docked into its Docking Bay (3.14).
        let bayDeploySection = (window.confirm as unknown as ConfirmSelf).appendBayShipDeployDockSection(container, carrier);

        /* ⭐ NOTHING DOCKABLE IS AN ANSWER, NOT A REASON TO VANISH (user report 2026-08-28, game
           4318). This used to `e.remove(); return;` — the dialog was built and then thrown away
           without ever being shown, so the "Deploy Flights in Hangar" button looked broken: click,
           nothing, no message, no way to tell whether the bay was full or the feature was dead.

           It is reachable whenever flights are PENDING (so the "No Hangar Operations available."
           branch further up did not fire) but every row was skipped for want of space — each row
           is dropped when no single bay fits the flight AND distributeFlightAcrossHangars cannot
           spread it across bays either. Game 4318's Centurion is the case in point: a 2-box bay
           already holding its two default shuttles, and a 6-fighter Sentri flight that needs six.

           So say that, and say it with numbers. The flights are named because a carrier can have
           several pending and the player needs to know which ones are stuck, and the per-bay free
           count is shown because "0 free" is the whole explanation and is otherwise invisible
           (hangarUsage is a tooltip away). No OK button - there is nothing to commit. */
        if (rowData.length === 0 && lcvDeploySection.count === 0 && bayDeploySection.count === 0) {
            container.empty();

            let $why = window.$('<div class="multi-value-row"></div>');
            window.$('<span class="multi-value-label" style="font-style:normal;"></span>')
                .text('No hangar bay on ' + carrier.name + ' can hold:')
                .appendTo($why);
            container.append($why);

            pending.forEach(function (flight) {
                let size = parseInt(flight.flightSize || 1, 10);
                let $row = window.$('<div class="multi-value-row"></div>');
                let $label = window.$('<span class="multi-value-label"><span class="hangar-craft-name"></span></span>');
                $label.find('.hangar-craft-name')
                    .text(flight.name + ' (' + size + ' x ' + flight.shipClass + ')');
                $row.append($label);
                container.append($row);
            });

            /*var $freeRow = $('<div class="multi-value-row hangarCapacityHeader" style="font-style:normal;"></div>');
            $freeRow.append('<span class="hangar-capacity-label">Free hangar capacity:</span>');
            var $freePills = $('<span class="hangar-capacity-pills"></span>').appendTo($freeRow);
            carrier.systems.forEach(function (sys) {
                if (!sys || !isDockHangar(sys)) return;
                if (!baseFreeByHangar.has(sys.id)) return;
                $('<span class="hangar-capacity-pill"></span>')
                    .text(hangarLabelFor(carrier, sys) + ': ' + baseFreeByHangar.get(sys.id) + ' free')
                    .appendTo($freePills);
            });
            if ($freePills.children().length === 0) $freePills.append('<span>none</span>');
            container.append($freeRow);
            */

            window.$('.confirmok', e).hide();
            window.$(".confirmcancel", e).on("click", function () { e.remove(); });
            e.appendTo("body").fadeIn(250);
            return;
        }

        if (pending.length > 0) recomputeCapacity();      //seed the header with the pre-checked state on open (fighters only)

        window.$(".confirmok", e).on("click", function () {
            //Issue 1: aggregate the user's selections per hangar and reject if
            //any hangar would be overfilled. Without this guard each row's
            //independent eligibility check at open time lets the player check
            //more flights than will fit (e.g. three 6-fighter flights into a
            //single 12-box hangar); the server silently drops the overflow.
            let perHangar = computePerHangarUsage();
            let overflow: string[] = [];
            perHangar.forEach(function (used, hangarId) {
                let avail = baseFreeByHangar.get(hangarId) || 0;
                if (used > avail) overflow.push(hangarLabelByIdFor(carrier, hangarId) + ' (' + used + '/' + avail + ')');
            });
            if (overflow.length > 0) {
                alert('Cannot dock: capacity exceeded in ' + overflow.join(', ') + '. Uncheck flights or pick a different hangar.');
                return;
            }

            //Stage 10.6.2: aggregate customFighter cap across all checked rows.
            //Per-row eligibilityHangars already clamps against the cap at open
            //time, but a player checking multiple same-named flights can still
            //collectively exceed it. Server would silently drop the overflow
            //with a fail note; warn the player explicitly instead.
            let customOverflow = checkCustomFighterAggregate(carrier, rowData);
            if (customOverflow.length > 0) {
                alert('Cannot dock: customFighter cap exceeded — ' + customOverflow.join(', ') + '. Uncheck flights.');
                return;
            }

            // For each row: if checked, queue (or re-route) the dock; if unchecked,
            // un-queue via DeploymentDock.unqueueDeployStartDock so the flight
            // is re-placed on the nearest free hex beside the carrier's current
            // hex (Issue 8; beside, not on it, since 2026-12-12). Routing through
            // DeploymentDock keeps queue mutation and re-deploy logic in one place.
            rowData.forEach(function ($row) {
                let flight = $row.data('flight');
                if (!$row.find('.deployDockCheck').is(':checked')) {
                    if (flight.pendingDeployDock) {
                        window.DeploymentDock.unqueueDeployStartDock(flight);
                    }
                    return;
                }
                //Clear any prior queue (different hangar or different carrier)
                //before re-queueing.
                if (flight.pendingDeployDock) {
                    window.DeploymentDock.unqueueDeployStartDock(flight);
                }
                //Auto-distribute rows (flight too big for any single bay) spread
                //across the carrier's rails/bays via DeploymentDock.queueDeployStartDock,
                //which pushes a per-bay {flightId, count} order set.
                if ($row.data('autoDistribute')) {
                    window.DeploymentDock.queueDeployStartDock(carrier, flight);
                    return;
                }
                let hangar = $row.data('chosenHangar');
                if (!hangar) {
                    let idx = parseInt($row.find('.deployDockHangar').val() || 0, 10);
                    let eligible = $row.data('eligibleHangars');
                    hangar = eligible[idx].hangar;
                }
                queueDeployStartOrder(hangar, flight, carrier);
            });

            //LCV Rails: apply any LCV un-dock selections (unchecked rails release
            //their deploy-docked LCV back onto the map). No overflow guard — each
            //rail holds at most one LCV and we only ever remove here.
            lcvDeploySection.commit();
            bayDeploySection.commit();

            e.remove();
            if (typeof window.refreshDeploymentUIForDeployStart === 'function') {
                window.refreshDeploymentUIForDeployStart();
            }
            //Issue 2: after the dock commits, the selected flight may now be
            //invisible/inside the hangar — switch focus to the carrier so the
            //player can immediately move it or dock more flights.
            if (typeof window.selectShipInDeploymentPhase === 'function') {
                window.selectShipInDeploymentPhase(carrier);
            }
        });

        // $forDisplay: when true, INCLUDE auto-distribute rows by projecting their
        // greedy per-bay plan into the map so the capacity pills show where the
        // flight actually lands. When false (the overflow REJECTION guard), skip
        // auto-distribute rows — their plan never overflows by construction and
        // the server re-validates per-bay capacity at commit time, so counting
        // them in the single-hangar rejection would false-positive.
        function computePerHangarUsage(forDisplay?: boolean) {
            let perHangar = new Map();
            rowData.forEach(function ($row) {
                if (!$row.find('.deployDockCheck').is(':checked')) return;
                let flight = $row.data('flight');
                if ($row.data('autoDistribute')) {
                    if (!forDisplay) return;
                    //Project the same greedy plan OK will commit (reclaiming this
                    //flight's own queued boxes) so the pills reflect the split.
                    let plan = window.DeploymentDock.distributeFlightAcrossHangars(carrier, flight, flight.id);
                    plan.forEach(function (slot) {
                        perHangar.set(slot.hangar.id,
                            (perHangar.get(slot.hangar.id) || 0) + craftBoxesIn(slot.hangar, slot.count, flight.unitSize));
                    });
                    return;
                }
                let hangar = $row.data('chosenHangar');
                if (!hangar) {
                    let idx = parseInt($row.find('.deployDockHangar').val() || 0, 10);
                    let eligible = $row.data('eligibleHangars');
                    if (!eligible || !eligible[idx]) return;
                    hangar = eligible[idx].hangar;
                }
                //Whole flight docks; usage is in BOXES (unitSize<1 → >1 box/craft).
                let size = parseInt(flight.flightSize || 1, 10);
                perHangar.set(hangar.id, (perHangar.get(hangar.id) || 0) + craftBoxesIn(hangar, size, flight.unitSize));
            });
            return perHangar;
        }

        //Stage 10.6.2: aggregate customFighter demand across checked rows by
        //customFtrName and compare against the carrier's per-name cap. Returns
        //a list of overflow descriptions like ["Thunderbolt 18/12"] or [].
        //Pending deploy-start orders for OTHER carriers don't affect this
        //carrier's cap; orders queued elsewhere on THIS carrier (from prior
        //unchecked rows) are treated as reclaimable (will be un-queued).
        function checkCustomFighterAggregate(carrier: Ship, rows: JQuery<HTMLElement>[]) {
            let demand = new Map();      //customFtrName → fighters being docked here
            rows.forEach(function ($row) {
                if (!$row.find('.deployDockCheck').is(':checked')) return;
                let flight = $row.data('flight');
                let name = String(flight.customFtrName || '');
                if (!name) return;
                let size = parseInt(flight.flightSize || 1, 10);
                demand.set(name, (demand.get(name) || 0) + size);
            });
            if (demand.size === 0) return [];

            let overflows: string[] = [];
            demand.forEach(function (count, name) {
                let declared = (carrier.customFighter && carrier.customFighter[name])
                    ? parseInt(carrier.customFighter[name], 10) : 0;
                //Existing usage from committed dock entries (other turns).
                let committed = 0;
                getSystemArray(carrier).forEach(function (sys: ShipSystem) {
                    if (!sys || !isDockHangar(sys)) return;
                    if (!Array.isArray(sys.hangarUsage)) return;
                    sys.hangarUsage.forEach(function (e) {
                        if (e.customFtrName !== name) return;
                        committed += parseInt(e.flightSize || 1, 10);
                    });
                });
                if (committed + count > declared) {
                    overflows.push(name + ' ' + (committed + count) + '/' + declared);
                }
            });
            return overflows;
        }

        function recomputeCapacity() {
            let perHangar = computePerHangarUsage(true);   //include auto-distribute split in the pills
            let anyOverflow = false;
            //Walk hangars in declared order so the readout matches the dropdown labels.
            //Build each pill as its own element so the row can flex-wrap onto
            //multiple lines when many hangars are listed — the previous single-
            //line "A: x/y &middot; B: x/y &middot; C: x/y" string couldn't break
            //and got squashed on multi-hangar carriers.
            let $pillContainer = window.$('<span class="hangar-capacity-pills"></span>');
            getSystemArray(carrier).forEach(function (sys) {
                if (!sys || !isDockHangar(sys)) return;
                if (!baseFreeByHangar.has(sys.id)) return;
                let avail = baseFreeByHangar.get(sys.id);
                let used = perHangar.get(sys.id) || 0;
                let color = (used > avail) ? '#ff5050' : (used > 0 ? '#ffff80' : '#bdbdbd');
                if (used > avail) anyOverflow = true;
                window.$('<span class="hangar-capacity-pill" style="color:' + color + ';"></span>')
                    .text(hangarLabelFor(carrier, sys) + ': ' + used + '/' + avail)
                    .appendTo($pillContainer);
            });
            if ($pillContainer.children().length === 0) {
                $pillContainer.append('<span style="color:#bdbdbd;">none</span>');
            }
            $capacityHeader.empty()
                .append('<span class="hangar-capacity-label">Available Hangar Capacity:</span>')
                .append($pillContainer);
            //Visual cue on OK button when overflowing — leave it clickable so the
            //alert above can explain WHICH hangar is over (clearer than greying it out).
            window.$('.confirmok', e).css('opacity', anyOverflow ? 0.6 : 1);
        }
        window.$(".confirmcancel", e).on("click", function () { e.remove(); });
        e.appendTo("body").fadeIn(250);

        // Canonical bodies in hangarShared.js (Catapult N / Fighter Rail N /
        // location-prefixed hangar labels).
        function hangarLabelFor(carrier: Ship, hangar: ShipSystem) { return window.HangarShared.hangarLabelFor(carrier, hangar); }

        function hangarLabelByIdFor(carrier: Ship, hangarId: number | string) { return window.HangarShared.hangarLabelByIdFor(carrier, hangarId); }

        function queueDeployStartOrder(hangar: ShipSystem, flight: Ship, carrier: ShipBlueprint) {
            if (!Array.isArray(hangar.pendingDeployStartOrders)) hangar.pendingDeployStartOrders = [];
            hangar.pendingDeployStartOrders.push({ flightId: parseInt(flight.id, 10) });
            hangar.pendingDeployStartOrdersDirty = true;
            // Mark the flight so the client validator skips its missing position
            // and the deployment list reflects "this is going to a hangar."
            flight.pendingDeployDock = { carrierId: parseInt(carrier.id, 10), hangarId: parseInt(hangar.id, 10) };
        }
    },

    // === Hypergraviton Blaster Stage 4: transfer-CHAIN building window ===
    //
    // The transfer list is a CHAIN, not a flat pool: each hop must be within 1 hex
    // of the PREVIOUS recipient (and in the weapon's arc), exactly as the server
    // resolves it (isLegalTransferTarget walks the queue checking each entry
    // against $fromVictim — the last victim, NOT the initial target). So the player
    // builds the list one hop at a time:
    //   - The top "chain" section lists the locked-in targets in order. Row #1 is
    //     the pinned initial target (the beam always starts there). The LAST locked
    //     hop has a "✕ Remove" control so the player can back up and re-route; the
    //     initial target can never be removed.
    //   - The bottom "available next targets" section lists the enemy ships within
    //     1 hex of the CURRENT ANCHOR (the last row in the chain) and in arc.
    //     Clicking one locks it in as the next hop and re-computes the section from
    //     the new anchor. A ship may appear again even if already in the chain
    //     (intended: A->B->A->B ping-pong is legal). When nothing is reachable the
    //     "No available targets within 1 hex" placeholder shows instead.
    // Every locked row (incl. the initial target) keeps its own "transfer on
    // structure loss" checkbox for HCV+ (shipSizeClass >= 2) targets; sub-HCV rows
    // show it greyed (destruction-only). Then confirm-with-list / fire-normal /
    // cancel-shot.
    //
    // The initial target's structure flag is carried to the server alongside the
    // queue (see gravitic.js declareTransferShot and the server getNextTransferTarget
    // which skips the initial target as a hop).
    //
    // The window is a UX front-end: the SERVER is authoritative for the per-hop
    // range/arc geometry (isLegalTransferTarget, Stage 5b). The client mirrors that
    // geometry (mathlib.getDistanceBetweenShipsInHex + weaponManager.isOnWeaponArc,
    // same primitives the server uses) so the list it offers is the legal set; a
    // candidate the server later rejects per-hop (e.g. a unit that moved) is simply
    // skipped server-side.
    //
    // preselect (optional, for re-opening an existing order):
    //   { queue: [{shipid, transferOnStructure}], initialOnStructure: bool }
    // is REPLAYED as a chain: each saved hop is re-locked in order as long as it is
    // still a legal step from its predecessor. A saved hop that is no longer legal
    // (target moved/died) ends the replay there; the player rebuilds from the last
    // valid anchor. The initial target's saved flag restores too.
    //
    // callback signature:
    //   callback({ queue: [{shipid, transferOnStructure}],
    //              initialOnStructure: bool, cancelled: bool })
    // cancelled === true means "Cancel Shot" (the caller removes any fire order).
    //
    // lockInfo (optional): { locked: true, holderName: <string> } when another Blaster on
    // the ship already holds the one-per-turn transfer slot. The window then opens in a
    // read-only "transfer locked" mode: a banner names the holder, the rows/checkboxes are
    // disabled, and only "Fire Normally" / "Cancel Shot" are available (Confirm List off).
    //
    // opts (optional): { showWeaponId: true } appends "(ID: <weapon.id>)" to the header so
    // the player can tell which Blaster this window is for (Scenario A: multiple Blasters
    // selected at once).
    hBlasterTransferList: function hBlasterTransferList(shooter: Ship, weapon: Weapon, initialTarget: Ship, callback: (result: HBlasterTransferResult) => void, preselect: HBlasterPreselect | null, lockInfo: HBlasterLockInfo | null, opts?: { showWeaponId: boolean } | null) {
        let transferLocked = !!(lockInfo && lockInfo.locked);
        let showWeaponId = !!(opts && opts.showWeaponId);
        function isHcvPlus(ship: Ship) {
            return (parseInt(ship.shipSizeClass, 10) || 0) >= 2;
        }
        // Rounded hit chance for this Blaster vs a target (raking → no called shot,
        // calledid -1). Same calc the fire order uses. NOT capped at 100 — intercept
        // and other factors can push the raw chance above 100%, and the player wants
        // the true unmodified value. Only floored at 0 (a negative % reads oddly).
        function hitChancePct(ship: Ship) {
            let r = legacyBareGlobal('weaponManager').calculateHitChange(shooter, ship, weapon, -1);
            let pct = (r && typeof r === 'object') ? r.hitChance : r;
            pct = Math.round(parseFloat(pct) || 0);
            return Math.max(0, pct);
        }

        // getReachable(anchor): enemy ships (not destroyed) within 1 hex of the
        // given anchor unit AND in the weapon's arc, sorted by size class desc.
        // This is the set of legal NEXT hops from `anchor`. The anchor ITSELF is
        // excluded (a hop can't target the ship it's transferring FROM), but a ship
        // earlier in the chain is NOT excluded — re-targeting it is legal
        // (A->B->A->B). Other filters: alive, enemy, in-range-of-anchor, in-arc.
        function getReachable(anchor: Ship) {
            let out: Ship[] = [];
            for (const c of Object.values(window.gamedata.ships || [])) {
                if (!c) continue;
                if (c.id === anchor.id) continue;                            // not the anchor itself
                if (c.destroyed || (typeof window.shipManager !== 'undefined' && window.shipManager.isDestroyed && window.shipManager.isDestroyed(c))) continue;
                if (!window.gamedata.isEnemy(shooter, c)) continue;
                let dist = parseFloat(window.mathlib.getDistanceBetweenShipsInHex(anchor, c) as Any);
                if (isNaN(dist) || dist > 1) continue;                       // within 1 hex of the anchor
                if (!legacyBareGlobal('weaponManager').isOnWeaponArc(shooter, c, weapon)) continue; // in the Blaster's arc
                out.push(c);
            }
            out.sort(function (a, b) {
                return (parseInt(b.shipSizeClass, 10) || 0) - (parseInt(a.shipSizeClass, 10) || 0);
            });
            return out;
        }

        // Working model = the locked-in CHAIN. rows[0] is the pinned initial target
        // (isInitial); each subsequent row is a locked-in hop, in order. The current
        // ANCHOR for the "available next" list is always the LAST row's ship.
        let initialRow: HBlasterChainRow = {
            ship: initialTarget,
            isInitial: true,
            transferOnStructure: !!(preselect && preselect.initialOnStructure)
        };
        let rows = [initialRow];
        //the chain's last ship: rows is never empty (the initial row can't be removed, and the drag never moves it)
        function anchorShip() {
            return (rows[rows.length - 1] as HBlasterChainRow).ship;
        }

        // Replay a saved queue (re-opening an order) as a chain: re-lock each saved
        // hop in order, but only while it remains a legal step from its predecessor.
        // A saved hop that is no longer reachable ends the replay (the player rebuilds
        // from there). Repeats are allowed, so we match by id against the live ships.
        let savedQueue = (preselect && Array.isArray(preselect.queue)) ? preselect.queue : [];
        for (const hop of savedQueue) {
            let legal = getReachable(anchorShip());
            let match: Ship | null = null;
            for (const candidate of legal) {
                if (parseInt(candidate.id, 10) === parseInt(hop.shipid, 10)) { match = candidate; break; }
            }
            if (!match) break;   // chain breaks here — stop replaying further saved hops.
            rows.push({ ship: match, transferOnStructure: !!hop.transferOnStructure });
        }

        // Three equal-width text buttons in an in-flow bar (CSS gives the bar a
        // real height so it reserves space rather than overlapping the list):
        //   Confirm List (green) | Fire Normally (blue) | Cancel Shot (red)
        let e = window.$('<div class="confirm multi-value-confirm hBlasterTransfer' + (transferLocked ? ' hBlasterLocked' : '') + '"></div>');
        let headerIdSuffix = (showWeaponId && weapon && weapon.id != null) ? ' (ID: ' + weapon.id + ')' : '';
        window.$('<div class="multi-value-header">Hypergraviton Blaster' + headerIdSuffix + ' &mdash; Transfer Target List</div>').prependTo(e);
        // When locked, a warning banner replaces the instruction.
        if (transferLocked) {
            let holderName = (lockInfo && lockInfo.holderName) ? lockInfo.holderName : 'Another Blaster';
            window.$('<div class="hBlasterLockBanner">⚠ ' + holderName + ' already holds this ship’s transfer slot this turn. Only one Hypergraviton Blaster per ship can transfer — this one can only fire normally.</div>').insertAfter(e.find('.multi-value-header'));
        } else {
            window.$('<div class="hBlasterSubheader">(Lock in each target in turn — every hop must be within 1 hex of the previous one)</div>').insertAfter(e.find('.multi-value-header'));
        }
        let container = window.$('<div class="multi-value-container"></div>').insertAfter(e.find(transferLocked ? '.hBlasterLockBanner' : '.hBlasterSubheader'));
        // Confirm List is hidden when locked (transfer not allowed for this Blaster).
        let confirmBtnHtml = transferLocked
            ? ''
            : '<div class="hBlasterBtn hBlasterConfirm" title="Confirm with this transfer list">Confirm List</div>';
        let buttonBar = window.$('<div class="ui hBlasterButtons">' +
            confirmBtnHtml +
            '<div class="hBlasterBtn hBlasterFireNormal" title="Fire normally (no transfer)">Fire Normally</div>' +
            '<div class="hBlasterBtn hBlasterCancel" title="Cancel the shot and remove the fire order">Cancel Shot</div>' +
            '</div>').appendTo(e);

        // The window has two stacked sections inside the container:
        //   1. the locked-in CHAIN (initial target + committed hops, in order)
        //   2. the AVAILABLE next targets reachable from the chain's current anchor
        // Section 2 is hidden when the slot is locked (no transfer permitted).
        window.$('<div class="hBlasterSectionLabel hBlasterChainLabel">Transfer chain</div>').appendTo(container);
        let listHolder = window.$('<div class="hBlasterList"></div>').appendTo(container);
        let availLabel = transferLocked ? window.$() : window.$('<div class="hBlasterSectionLabel hBlasterAvailLabel">Available next targets</div>').appendTo(container);
        let availHolder = transferLocked ? window.$() : window.$('<div class="hBlasterList hBlasterAvailList"></div>').appendTo(container);

        function makeRow(rd: HBlasterChainRow, idx: number) {
            let row = window.$('<div class="multi-value-row hBlasterRow' + (rd.isInitial ? ' hBlasterInitial' : '') + '"></div>');
            row.data('hbRow', rd);

            // Fixed-width column structure so order#, name, hit% and checkbox line
            // up vertically across every row:
            //   [order#] [name (flex, left-justified)] [hit %] [structure checkbox]
            window.$('<span class="hBlasterOrderNo">' + (idx + 1) + '.</span>').appendTo(row);
            window.$('<span class="hBlasterName hangar-craft-name">' + rd.ship.name + '</span>').appendTo(row);

            // Hit chance vs this target (same calc the fire order uses). Fixed-width
            // so it doesn't disturb the name/checkbox alignment. Shown in brackets;
            // not capped, so values can exceed 100%.
            window.$('<span class="hBlasterHitChance" title="Chance to hit this target">' + hitChancePct(rd.ship) + '%</span>').appendTo(row);

            // Every row shows the "transfer on structure loss" checkbox so they all
            // sit in the same column. HCV+ (shipSizeClass >= 2) targets — incl. the
            // pinned initial target — can tick it; smaller targets only transfer on
            // outright destruction (server gates structure transfer on
            // shipSizeClass >= 2), so theirs is greyed out + disabled.
            //When the transfer slot is locked (another Blaster holds it), the whole
            //row is read-only: no checkbox is usable.
            let canStruct = isHcvPlus(rd.ship) && !transferLocked;
            let lbl = window.$('<label class="hBlasterStructLabel' + (canStruct ? '' : ' disabled') + '" title="' +
                (canStruct
                    ? 'Transfer remaining damage when a structure block is destroyed, instead of only when the ship is destroyed.'
                    : 'Only available against units of size class 2 or larger; smaller targets transfer only when destroyed outright.') +
                '"></label>');
            let chk = window.$('<input type="checkbox" class="multiConfirmInput hBlasterStructChk">');
            chk.prop('checked', canStruct && !!rd.transferOnStructure);
            chk.prop('disabled', !canStruct);
            if (canStruct) {
                chk.on('change', function () { rd.transferOnStructure = window.$(this).is(':checked'); });
            }
            // Label depends on whether the box is usable: HCV+ rows can opt into
            // structure-loss transfer ("Transfer on structure loss"); sub-HCV rows
            // are stuck at destruction-only (greyed box → "On ship destruction only").
            // The checkbox and the text are wrapped in separate fixed-width spans so
            // the checkbox always sits at the same x and the text always starts at
            // the same x across every row — otherwise the differing label widths
            // ("On structure loss" vs "Ship destruction only") would shift the
            // checkbox column and break the vertical alignment.
            let labelText = canStruct ? 'Transfer on structure loss' : 'Ship destruction only';
            lbl.append(window.$('<span class="hBlasterStructBox"></span>').append(chk));
            lbl.append('<span class="hBlasterStructText">' + labelText + '</span>');
            row.append(lbl);

            // Only the LAST locked hop (not the initial target, not when locked) gets
            // a Remove control, so the player can back up one hop and re-route. The
            // initial target can never be removed (the beam always starts there).
            if (!rd.isInitial && !transferLocked && idx === rows.length - 1) {
                window.$('<span class="hBlasterRemove" title="Remove this hop and re-route from the previous target">✕ Remove</span>')
                    .appendTo(row)
                    .on('click', function (ev) {
                        ev.stopPropagation();
                        rows.pop();
                        renderRows();
                    });
            } else {
                // Spacer so the Remove column reserves space on every row and the
                // checkbox column stays vertically aligned across the chain.
                window.$('<span class="hBlasterRemove hBlasterRemoveSpacer"></span>').appendTo(row);
            }

            return row;
        }

        // Builds a clickable "available next target" row. Clicking it locks the ship
        // in as the next hop (default structure flag off) and re-renders from the new
        // anchor. The structure flag is set afterwards via the chain row's checkbox.
        function makeAvailRow(ship: Ship) {
            let row = window.$('<div class="multi-value-row hBlasterRow hBlasterAvailRow" title="Lock in as the next transfer target"></div>');
            window.$('<span class="hBlasterOrderNo">+</span>').appendTo(row);
            window.$('<span class="hBlasterName hangar-craft-name">' + ship.name + '</span>').appendTo(row);
            window.$('<span class="hBlasterHitChance" title="Chance to hit this target">' + hitChancePct(ship) + '%</span>').appendTo(row);
            window.$('<span class="hBlasterLockInHint">Lock in &raquo;</span>').appendTo(row);
            // Reserve the Remove-column width so name/hit% stay aligned with the
            // chain rows above (which carry an "✕ Remove" / spacer in that column).
            window.$('<span class="hBlasterRemove hBlasterRemoveSpacer"></span>').appendTo(row);
            row.on('click', function () {
                rows.push({ ship: ship, transferOnStructure: false });
                renderRows();
            });
            return row;
        }

        function renderRows() {
            // --- Section 1: the locked-in chain ---
            listHolder.empty();
            rows.forEach(function (rd, idx) {
                listHolder.append(makeRow(rd, idx));
            });

            if (transferLocked) return;  // no available-targets section when locked

            // --- Section 2: available next hops from the current anchor (last row) ---
            availHolder.empty();
            let anchor = anchorShip();
            let reachable = getReachable(anchor);
            if (reachable.length === 0) {
                window.$('<div class="multi-value-row hBlasterEmptyNote"><span class="multi-value-label" style="font-style:normal;">No available targets within 1 hex!</span></div>').appendTo(availHolder);
            } else {
                reachable.forEach(function (ship) {
                    availHolder.append(makeAvailRow(ship));
                });
            }
        }
        renderRows();

        // ---- Pointer-based drag-to-reorder (mouse + touch + pen) --------------
        // NOTE: the Hypergraviton Blaster no longer reorders by dragging — the
        // transfer list is a CHAIN built one hop at a time (click to lock in,
        // "✕ Remove" to back up), because each hop's legal next targets depend on
        // the previous recipient and can't be expressed as a free reorder. The
        // self-contained Pointer-Events drag engine below is left INTACT (and
        // DORMANT — its pointerdown listener is intentionally not attached) so it
        // can be reused by a future weapon that does want free drag-reordering of a
        // flat list. To re-enable it for such a window, attach the pointerdown
        // listener shown (commented) below to that window's stable list container.
        //
        // How it works (when enabled): the SAME DOM element is dragged throughout —
        // it follows the pointer via translateY, and when its centre crosses a
        // neighbour we physically move it in the DOM (insertBefore/After) and
        // re-baseline its transform so it stays under the pointer. The pinned
        // initial row (index 0) is a fixed top boundary. pointerdown is DELEGATED on
        // the stable container (one live listener, regardless of rows being
        // re-parented mid-drag) — a per-row listener combined with a re-parent left
        // a stale gesture state that swallowed the next pointerdown (the "have to
        // click twice to drag again" bug). The move/up listeners live on WINDOW for
        // the drag's duration and we do NOT use setPointerCapture (capturing a
        // re-parented element is the same trap). touch-action:none on the row stops
        // touch-scroll; preventDefault on pointerdown stops the synthetic
        // mouse/click chain that can poison the next gesture.
        let drag: Any = null;   // active-drag state, or null
        // DORMANT — to re-enable drag-reorder, uncomment this listener attachment:
        // listHolder[0].addEventListener('pointerdown', onListPointerDown);
        function onListPointerDown(ev: PointerEvent) {
            if (transferLocked) return;
            if (ev.button != null && ev.button !== 0) return;             //primary button / touch only
            if (!ev.target || !(ev.target as Element).closest) return;
            //Don't start a drag from the checkbox / its label (let it toggle).
            if ((ev.target as Element).closest('.hBlasterStructLabel')) return;
            let rowEl = (ev.target as Element).closest('.hBlasterRow');
            if (!rowEl || rowEl.parentNode !== listHolder[0]) return;
            let startRd = window.$(rowEl).data('hbRow');
            if (!startRd || startRd.isInitial) return;
            beginDrag(ev, rowEl);
        }

        function beginDrag(ev: PointerEvent, rowEl: Element) {
            //Defensive: clear any drag that somehow didn't end (stale listeners).
            if (drag) endDrag();

            drag = {
                rowEl: rowEl,
                pointerId: ev.pointerId,
                pointerStartY: ev.clientY,   //pointer Y when the element last took its baseline
                started: false               //true once past the move threshold
            };
            ev.preventDefault();             //suppress text-selection + synthetic click chain
            window.addEventListener('pointermove', onDragMove);
            window.addEventListener('pointerup', endDrag);
            window.addEventListener('pointercancel', endDrag);
        }

        function onDragMove(ev: PointerEvent) {
            if (!drag || ev.pointerId !== drag.pointerId) return;
            let dy = ev.clientY - drag.pointerStartY;

            //Small threshold so a tap/click isn't treated as a drag.
            if (!drag.started) {
                if (Math.abs(dy) < 4) return;
                drag.started = true;
                window.$(drag.rowEl).addClass('hBlasterDragging');
            }
            ev.preventDefault();

            drag.rowEl.style.transform = 'translateY(' + dy + 'px)';

            //Has the dragged row's visual centre crossed a neighbour's centre?
            let draggedRd = window.$(drag.rowEl).data('hbRow');
            let curIdx = rows.indexOf(draggedRd);
            if (curIdx < 0) return;
            let dragMid = drag.rowEl.getBoundingClientRect();
            dragMid = dragMid.top + dragMid.height / 2;

            //Move UP — swap with the previous transfer row (never above index 1).
            if (curIdx > 1) {
                let prevEl = listHolder.children('.hBlasterRow').eq(curIdx - 1)[0];
                if (prevEl) {
                    let pr = prevEl.getBoundingClientRect();
                    if (dragMid < pr.top + pr.height / 2) {
                        rows.splice(curIdx, 1);
                        rows.splice(curIdx - 1, 0, draggedRd);
                        drag.rowEl.parentNode.insertBefore(drag.rowEl, prevEl);
                        rebaselineDrag(ev);
                        return;
                    }
                }
            }
            //Move DOWN — swap with the next transfer row.
            if (curIdx < rows.length - 1) {
                let nextEl = listHolder.children('.hBlasterRow').eq(curIdx + 1)[0];
                if (nextEl) {
                    let nr = nextEl.getBoundingClientRect();
                    if (dragMid > nr.top + nr.height / 2) {
                        rows.splice(curIdx, 1);
                        rows.splice(curIdx + 1, 0, draggedRd);
                        drag.rowEl.parentNode.insertBefore(drag.rowEl, nextEl.nextSibling);
                        rebaselineDrag(ev);
                        return;
                    }
                }
            }
        }

        //After the dragged element is moved to a new DOM slot, reset its transform
        //baseline so it stays exactly under the pointer (its natural layout position
        //jumped by one row height). Order numbers are refreshed in place.
        function rebaselineDrag(ev: PointerEvent) {
            drag.rowEl.style.transform = '';                 //natural position in new slot
            let rect = drag.rowEl.getBoundingClientRect();
            let naturalMid = rect.top + rect.height / 2;
            let dy = ev.clientY - naturalMid;
            drag.pointerStartY = ev.clientY - dy;            //so subsequent dy stays consistent
            drag.rowEl.style.transform = 'translateY(' + dy + 'px)';
            listHolder.children('.hBlasterRow').each(function (i) {
                window.$(this).find('.hBlasterOrderNo').text((i + 1) + '.');
            });
        }

        function endDrag(ev?: PointerEvent) {
            if (!drag) return;
            if (ev && ev.pointerId != null && ev.pointerId !== drag.pointerId) return;  //ignore other pointers
            window.removeEventListener('pointermove', onDragMove);
            window.removeEventListener('pointerup', endDrag);
            window.removeEventListener('pointercancel', endDrag);
            drag.rowEl.style.transform = '';
            window.$(drag.rowEl).removeClass('hBlasterDragging');
            drag = null;
        }

        // Split rows[] into the pinned initial target's flag + the transfer queue
        // (rows[1..]) for the callback.
        function buildResult(cancelled?: boolean) {
            let queue: HBlasterTransferHop[] = [];
            let initialOnStructure = false;
            rows.forEach(function (rd) {
                if (rd.isInitial) { initialOnStructure = !!rd.transferOnStructure; return; }
                queue.push({ shipid: parseInt(rd.ship.id, 10), transferOnStructure: !!rd.transferOnStructure });
            });
            return { queue: queue, initialOnStructure: initialOnStructure, cancelled: !!cancelled };
        }

        // Confirm List exists only when NOT locked.
        window.$('.hBlasterConfirm', buttonBar).on('click', function () {
            let result = buildResult(false);
            window.$('.confirm').remove();
            callback(result);
        });
        window.$('.hBlasterFireNormal', buttonBar).on('click', function () {
            // Truly normal shot: no transfer queue AND no initial structure flag —
            // an ordinary Blaster fire order against the initial target only.
            window.$('.confirm').remove();
            callback({ queue: [], initialOnStructure: false, cancelled: false });
        });
        window.$('.hBlasterCancel', buttonBar).on('click', function () {
            window.$('.confirm').remove();
            callback({ queue: [], initialOnStructure: false, cancelled: true });
        });

        // The window is centred via CSS transform; jQuery-UI .draggable() fights
        // that transform and makes dragging jump, so the window is intentionally
        // NOT draggable. The transfer list is built by click-to-lock-in (the row
        // drag engine above is dormant — see its note).
        e.appendTo('body').fadeIn(250);
    }

};
}
