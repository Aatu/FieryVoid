import type { MenuButton, ShipTooltipMenu, ShipTooltipMenuConstructor } from './shipTooltipMenu';
import type { Offset } from '../model/hexagon/Offset';
import type { Ship } from '../model/ship';
import type { Fighter, ShipSystem, Weapon } from '../model/shipSystem';
import type { DamageEntry, MovementEntry } from '../types/entries';
import type { BayShipOrder } from '../types/system';
import { getFighters, getSystemArray, getSystemAt, items, valuesOf } from '../model/accessors';

export interface ShipTooltipFireMenu extends ShipTooltipMenu {
    hexagon: Offset; // the targeted ship's last committed hex (targetHexagon's target)
    getAllButtons(): MenuButton<ShipTooltipFireMenu>[];
}

/** One bay a docking flight could use, with the craft it can take there (collectReceivingHangars*). */
export interface HangarCapacity {
    hangar: ShipSystem;
    capacity: number;
}

export interface ShipTooltipFireMenuConstructor {
    new (selectedShip: Ship | null, targetedShip: Ship, turn: number): ShipTooltipFireMenu; // null: no ship selected, or not deployed yet (FirePhaseStrategy's orderSource)
    prototype: ShipTooltipFireMenu;
    buttons: MenuButton<ShipTooltipFireMenu>[];
}

export function createShipTooltipFireMenu(ShipTooltipMenu: ShipTooltipMenuConstructor, target: Window): ShipTooltipFireMenuConstructor {

    const ShipTooltipFireMenu = function ShipTooltipFireMenu(this: ShipTooltipFireMenu, selectedShip: Ship | null, targetedShip: Ship, turn: number) {
        ShipTooltipMenu.call(this, selectedShip as Ship, targetedShip, turn); // TYPE-ODDITY: selectedShip may be null (ShipTooltipMenu.selectedShip)
		let movement = window.shipManager.movement.getLastCommitedMove(targetedShip);
        this.hexagon = new window.hexagon.Offset(movement.position);
    } as unknown as ShipTooltipFireMenuConstructor;

    ShipTooltipFireMenu.prototype = Object.create(ShipTooltipMenu.prototype);

    ShipTooltipFireMenu.buttons = [
		{ className: "targetWeapons", kind: "primary", condition: [isTargetable, isEnemy, hasWeaponsSelected], action: targetWeapons, info: "Target Weapons" },
        { className: "targetWeaponsHex", kind: "hex", label: hexButtonLabel, condition: [hasOrderSource, hasHexWeaponsSelected], action: targetHexagon, info: hexButtonLabel },
        { className: "targetSuppWeapons", kind: "primary", label: "Target support weapons", condition: [isTargetable, hasOrderSource, isFriendly, hasWeaponsSelected, FFWeaponSelected, notSelf], action: targetWeapons, info: "Target Support Weapons" },//30 June 2024 - DK - Added for Ally targeting.
        { className: "removeMultiOrder", label: "Remove order", condition: [isEnemy, hasWeaponsSelected, hasSplitWeaponFiringOrder], action: removeFiringOrderMulti, info: "Remove a Firing Order" },
        { className: "launchFighters", label: "Launch", condition: [isMine, isFiringPhase, hasLaunchableHangar, isLaunchEnabledGame, carrierNotPivotingOrRolling], action: openHangarLaunch, info: "Launch" },
        { className: "recoverFlights", label: "Hangars", condition: [isMine, isFiringPhase, hasReceivableFlights, isLaunchEnabledGame, carrierNotPivotingOrRolling], action: openHangarRecover, info: "Hangars" },
        //"Enter Hangar" is reused for LCVs: isDockableUnit accepts a flight OR an
        //LCV, and openHangarDock routes an LCV through the LCV-rail dock dialog.
        { className: "dockFlight", label: "Enter hangar", condition: [isMine, isFiringPhase, isDockableUnit, isLaunchEnabledGame, hasEligibleCarrierInHex], action: openHangarDock, info: "Enter Hangar" },
        /* OFFICERS_PLAN.md Stage 37 - a Lucky Captain's Firing-phase feat (Re-roll Volley, Sure Shot, Dodge, Lucky Escape), armed from his menu
           (LuckyPicker) on his own ship - the Initial Orders menu offers the same button for his Initial Orders feats. A pair, as the toggles below:
           grey while no feat is armed, his green with a glow once one is. Firing phase only. */
        { className: "luckyCaptain", label: "Lucky feat", condition: [isMine, isFiringPhase, canLucky, noLuckyPick], action: openLuckyPicker, info: luckyInfo },
        { className: "luckyCaptainOn", label: "Lucky feat", condition: [isMine, isFiringPhase, canLucky, hasLuckyPick], action: openLuckyPicker, info: luckyInfo },
        /* OFFICERS_PLAN.md Stages 25 / 28 - an Expert Political Officer's speech and an Expert Warrior's Supreme Anticipation (user request 2026-11-01 -
           they were his C&C's Activate box): plain on/off toggles on his own ship, offered while each is still his to give. Two entries per toggle,
           as the Initial Orders menu's Triad pairs: grey while not ordered, purple (speech) / red (anticipation) with a glow once it is. Firing
           phase only. */
        { className: "politicalSpeech", label: "Speech", condition: [isMine, isFiringPhase, canDeclare('speech'), notDeclared('speech')], action: getToggleDeclaration('speech'), info: getDeclarationInfo('speech') },
        { className: "politicalSpeechOn", label: "Speech", condition: [isMine, isFiringPhase, canDeclare('speech'), isDeclared('speech')], action: getToggleDeclaration('speech'), info: getDeclarationInfo('speech') },
        { className: "supremeAnticipation", label: "Anticipate", condition: [isMine, isFiringPhase, canDeclare('anticipation'), notDeclared('anticipation')], action: getToggleDeclaration('anticipation'), info: getDeclarationInfo('anticipation') },
        { className: "supremeAnticipationOn", label: "Anticipate", condition: [isMine, isFiringPhase, canDeclare('anticipation'), isDeclared('anticipation')], action: getToggleDeclaration('anticipation'), info: getDeclarationInfo('anticipation') }
	];

    ShipTooltipFireMenu.prototype.getAllButtons = function (this: ShipTooltipFireMenu) {
        let buttons = ShipTooltipFireMenu.buttons;

        /* ⭐⭐ WALKERS OF SIGMA-957 (WALKERS_OF_SIGMA_PLAN.md 3.8, Stage 10B) - THE LATE EW WINDOW.
           An EW Detector lets every friendly unit in range hold one or more EW points back from
           Initial Orders and allocate them "as late as the end of the movement segment", which in FV
           is the start of Pre-Firing (or of Firing, when there is no Pre-Firing). This menu serves
           both phases, so the whole EW button set is borrowed from the Initial Orders menu rather
           than copied - see the note on ShipTooltipInitialOrdersMenu.ewButtons.

           ⚠️ ONE GATE, AT THE MENU LEVEL, NOT TWENTY CONDITIONS. The button objects are SHARED with
           the Initial Orders menu, so a phase condition added to them there would also apply there.
           isLateEwWindowOpen answers the whole question: right phase, my ship, not yet committed,
           and an allowance that is actually worth something (ladder ∩ unspent DEW).

           ⚠️ this.selectedShip is ROUTINELY null here (see the ⭐ on FirePhaseStrategy.targetShip),
           and isLateEwWindowOpen answers false for it rather than throwing - which matters, because
           ONE throwing condition takes the entire tooltip down, Open Ship Details included.

           ⚠️ Guarded on the class existing at all: this file and shipTooltipInitialOrdersMenu.js are
           separate script tags and only document order puts them in sequence.

           The buttons go FIRST, matching where they sit in the Initial Orders menu, so a player who
           has used them all game finds them in the same place. */
        if (window.ShipTooltipInitialOrdersMenu
            && window.ShipTooltipInitialOrdersMenu.ewButtons
            && window.ew && window.ew.isLateEwWindowOpen(this.selectedShip)) {
            buttons = window.ShipTooltipInitialOrdersMenu.ewButtons.concat(buttons);
        }

        return buttons.concat(ShipTooltipMenu.prototype.getAllButtons.call(this));
    };

    // Per-craft box cost helpers — canonical bodies live in HangarShared
    // (hangarShared.js, loaded earlier); kept exposed under their historical
    // window names because the dock/recover helpers below
    // (window.findEligibleCarriersForDock / ...ForRecover and their nested
    // collectReceivingHangars*) live OUTSIDE this IIFE. The local vars keep
    // in-closure callers working unchanged.
    target.hangarBoxesPerCraftFromUnitSize = target.HangarShared.boxesPerCraftFromUnitSize;
    let hangarBoxesPerCraftFromUnitSize = target.hangarBoxesPerCraftFromUnitSize;
    target.hangarBoxesPerCraftForEntry = target.HangarShared.boxesPerCraftForEntry;
    let hangarBoxesPerCraftForEntry = target.hangarBoxesPerCraftForEntry;
    // Kirishiac Warrior regeneration (mirrors HangarOps::isDockRegenFlight /
    // fighterRosterCount). A flight whose class regenerates while docked
    // (dockRegeneration > 0, serialized on the static blueprint) docks WHOLE only
    // and reserves boxes for its FULL roster so destroyed craft can regrow. Exposed
    // on window because findEligibleCarriersForDock lives outside this IIFE.
    target.flightRegeneratesWhileDocked = function (flight: Ship) {
        return !!(flight && parseInt(flight.dockRegeneration || 0, 10) > 0);
    };
    // Full potential roster = every Fighter system in the flight object, alive or
    // destroyed (the flight's built size). This is what a regen flight reserves.
    target.flightFullRosterCount = function (flight: Ship) {
        if (!flight || !Array.isArray(flight.systems)) return 0;
        let n = 0;
        getFighters(flight).forEach(function (ftr: Fighter) { if (ftr && ftr.fighter) n++; });
        return n;
    };
    // Boxes consumed by a queued dock/deploy order of $count craft of the
    // flight referenced by the order, looked up for its unitSize.
    // Warrior regen: a queued dock of a regenerating flight reserves its FULL
    // roster (alive + destroyed) — not the docking count — so a 4-of-6 Warrior
    // dock order already holds 6 boxes against any OTHER flight docking the same
    // carrier that turn (mirrors the server buildDockBays full-roster reservation).
    target.hangarBoxesForQueuedCraft = function (flightId: number | string | null | undefined, count: number | string | undefined) {
        let n = parseInt(count || 0, 10);
        if (n <= 0) return 0;
        let f = (flightId != null) ? window.gamedata.getShip(flightId) : null;
        let bpc = f ? hangarBoxesPerCraftFromUnitSize(f.unitSize) : 1;
        if (f && window.flightRegeneratesWhileDocked(f)) {
            let roster = window.flightFullRosterCount(f);
            if (roster > n) n = roster;   //reserve the whole roster, not just the docking count
        }
        return n * bpc;
    };
    let hangarBoxesForQueuedCraft = target.hangarBoxesForQueuedCraft;
    // Boxes already occupied on bay $sys of $ship by COMMITTED hangarUsage entries —
    // this bay's own entries PLUS boxes that sibling bays' multi-bay (occupancy)
    // entries place here. Mirrors the server usageCountFor + foreignOccupancyBoxesOn.
    // KEY for Warrior regen: an entry with an occupancy list reserves its FULL roster
    // (occupancy boxes) even though only its live flightSize occupies a slot now, so a
    // mid-dwell docked Warrior still holds all 6 boxes against another docking flight.
    // A no-occupancy entry (ordinary flight / legacy) counts flightSize × per-craft.
    // Catapults count craft 1:1 and never participate in occupancy.
    target.hangarUsedBoxesOnBay = function (ship: Ship, sys: ShipSystem, isCat: boolean) {
        let used = 0;
        let bayId = parseInt(sys.id, 10);
        if (Array.isArray(sys.hangarUsage)) {
            sys.hangarUsage.forEach(function (e) {
                if (!isCat && Array.isArray(e.occupancy)) {
                    e.occupancy.forEach(function (occ) {
                        if (parseInt(occ.systemId, 10) === bayId) used += parseInt(occ.boxes || 0, 10);
                    });
                    return;
                }
                let perCraft = isCat ? 1 : window.hangarBoxesPerCraftForEntry(e);
                used += parseInt(e.flightSize || 1, 10) * perCraft;
            });
        }
        if (!isCat && ship && Array.isArray(ship.systems)) {
            ship.systems.forEach(function (other) {
                if (!other || other === sys || !Array.isArray(other.hangarUsage)) return;
                if (other.name !== 'hangar' && other.name !== 'fighterRail' && other.name !== 'catapult') return;
                other.hangarUsage.forEach(function (e) {
                    if (!Array.isArray(e.occupancy)) return;
                    e.occupancy.forEach(function (occ) {
                        if (parseInt(occ.systemId, 10) === bayId) used += parseInt(occ.boxes || 0, 10);
                    });
                });
            });
        }
        return used;
    };
    let hangarUsedBoxesOnBay = target.hangarUsedBoxesOnBay;

    function targetWeapons(this: ShipTooltipFireMenu) {
        window.weaponManager.targetShip(this.selectedShip, this.targetedShip);
    }	
	
    /* WALKERS_OF_SIGMA_PLAN.md 3.9 - THE UNIT IS PART OF THE GESTURE FOR ONE WEAPON.

       This button has always meant "put a hex order on the hex this unit is standing in", and for
       every other hex weapon that is still all it means. The Sensor Charge Transceiver is the one
       weapon whose declaration can also say WHICH of the units sharing that hex the charge should
       hit ("providing that it is sent against only one target per hex"), so the targeted unit's id
       is handed down with the hex; doMultipleHexFireOrders re-checks it and drops it unless it is
       a live enemy actually standing there.

       ⚠️ Deliberately NOT gated on isEnemy: the LAST waypoint of a course has to land on a
       FRIENDLY transceiver or the charge is lost, so right-clicking an ally and pressing this is a
       normal and necessary move. It simply names nobody. */
    function targetHexagon(this: ShipTooltipFireMenu) {
        window.weaponManager.targetHex(this.selectedShip, this.hexagon,
            this.targetedShip ? this.targetedShip.id : null);
    }

    /* "Target Ship" only when pressing the button would really name one - a Sensor Charge
       Transceiver among the selected systems AND an enemy under the cursor. Anything else is the
       plain hex order it has always been, and saying otherwise would promise a choice the order
       does not carry. */
    function hexButtonLabel(this: ShipTooltipFireMenu) {
        let sensorCharge = window.gamedata.selectedSystems.some(function (system: ShipSystem) {
            return system instanceof window.Weapon && system.name === 'SensorChargeTransceiver';
        });

        return (sensorCharge && isEnemy.call(this)) ? "Target Ship" : "Target Hex";
    }

	function hasSplitWeaponFiringOrder(this: ShipTooltipFireMenu) {
	    return window.gamedata.selectedSystems.some(function (this: ShipTooltipFireMenu, system: ShipSystem) {
	        return system instanceof window.Weapon && system.canSplitShots && window.weaponManager.hasTargetedThisShip(this.targetedShip, system);
	    }.bind(this)); // Bind `this` to the callback
	}
	
	function removeFiringOrderMulti(this: ShipTooltipFireMenu){
	    // Loop through selected systems and check for systems that have canSplitShots set to true
	    window.gamedata.selectedSystems.forEach(function(this: ShipTooltipFireMenu, system: Weapon) {
	        if (system.canSplitShots) {
	            // Call weaponManager.removeFiringOrderMulti for each system that meets the condition
	            window.weaponManager.removeFiringOrderMulti(this.selectedShip, system, this.targetedShip, true);
	        }
	    }, this); // Make sure to bind `this` so that `this.selectedShip` is correct
	}
	
    /* IS THERE A UNIT TO FIRE *FROM*? this.selectedShip is null whenever nothing is selected, and
       since 2026-08-29 also when the selected unit is not on the board yet (Fire/PreFiring
       PhaseStrategy.targetShip pass null rather than dropping the whole menu). isEnemy carries its
       own null test; these two asked only about the weapon SELECTION, so without this they would
       offer a button whose action calls weaponManager with a null shooter. The hangar buttons
       below need no such guard - every one of them is about the TARGETED unit. */
    function hasOrderSource(this: ShipTooltipFireMenu) {
        return !!this.selectedShip;
    }

    function isEnemy(this: ShipTooltipFireMenu) {
        //return this.selectedShip && !gamedata.isMyShip(this.targetedShip);
		//actually enemy is anyone not on players' TEAM, not every other player:
		return this.selectedShip && !window.gamedata.isMyOrTeamOneShip(this.targetedShip);
    }

    function isFriendly(this: ShipTooltipFireMenu) {//30 June 2024 - DK - Added for Ally targeting.
        return window.gamedata.isMyorMyTeamShip(this.targetedShip);
    }

    function notSelf(this: ShipTooltipFireMenu) {//30 June 2024 - DK - Added for Ally targeting.
        return this.selectedShip !== this.targetedShip;
    }

    function isTargetable(this: ShipTooltipFireMenu) {
        return window.shipManager.isTargetable(this.targetedShip);
    }        

    function hasWeaponsSelected() {
        return window.gamedata.selectedSystems.some(function (system: ShipSystem) {
            //return system instanceof Weapon && system.targetsShips === false;
            return system instanceof window.Weapon && system.hextarget !== true;
        });
    }
	
    function hasHexWeaponsSelected() {
        return window.gamedata.selectedSystems.some(function (system: ShipSystem) {
            //return system instanceof Weapon && system.targetsShips === false;
            return system instanceof window.Weapon && system.hextarget === true;
        });
    }

    function FFWeaponSelected() {
        return window.gamedata.selectedSystems.some((system: ShipSystem) => {
            return system.canTargetAllies === true || system.canTargetAll === true ||  (window.gamedata.rules && window.gamedata.rules.friendlyFire  === 1);
        });
    }

    // === Hangar Operations Stage 4: launch button conditions + action ===

    function isMine(this: ShipTooltipFireMenu) {
        return window.gamedata.isMyShip(this.targetedShip);
    }

    // Hangar Operations are a Firing-Phase action only. Pre-Firing (gamephase 5)
    // shares much of the fire-menu plumbing, so gate explicitly on gamephase 3.
    function isFiringPhase() {
        return window.gamedata.gamephase == 3;
    }

    function isLaunchEnabledGame() {
        // Mirrors HangarOps::isFlowEnabled. The safeGameID gate was removed
        // in Stage 9 — kept as a hook so a future per-game feature flag
        // (e.g. in gamedata) can re-gate without touching the call sites.
        return true;
    }

    function hasLaunchableHangar(this: ShipTooltipFireMenu) {
        let ship = this.targetedShip;
        if (!ship || !ship.systems) return false;
        for (const sys of valuesOf(ship.systems)) {
            //Stage 16: a catapult (name "catapult") is launchable too. Fighter
            //Rails (name "fighterRail") launch like an ordinary hangar — they
            //have an output budget and respect their own damage, so they fall
            //through the isCat branches into the normal budget gate below.
            let isCat = !!(sys && (sys.isCatapult || sys.name === 'catapult'));
            if (!sys || (sys.name !== 'hangar' && sys.name !== 'fighterRail' && !isCat)) continue;
            //Stage S (S-f): a ShadowHangar (integrated-fighter bay) never offers the
            //ordinary "Launch Fighters" button — its fighters leave ONLY via the
            //Fighter Bomb weapon (a normal fireable weapon). Landing is unaffected.
            if (sys.isShadowHangar) continue;
            //A Docking Bay whose SHIPS have claimed this turn launches no fighters.
            if (window.HangarShared.bayClaimedByShips(sys)) continue;
            if (!Array.isArray(sys.hangarUsage) || sys.hangarUsage.length === 0) continue;
            //Stage 16.5: a cannotLaunch wreck (fighter destroyed landing on a
            //damaged catapult) occupies the bay but can never relaunch — it
            //doesn't count as launchable craft.
            let hasLaunchableCraft = sys.hangarUsage.some(function (e) { return e && !e.cannotLaunch; });
            if (!hasLaunchableCraft) continue;
            //A catapult launches its loaded fighter regardless of output budget
            //or damage (no shared launch+land budget), so skip the budget gate.
            if (isCat) return true;
            let output = parseInt(sys.output || 0, 10);
            let used = parseInt(sys.launchedThisTurn || 0, 10) + parseInt(sys.landedThisTurn || 0, 10);
            if (used >= output) continue;
            return true;
        }
        //LCV rails: the "Launch Fighters" button also surfaces when a rail holds
        //an LCV and still has launch budget this turn - and so does a Docking Bay
        //holding a ship that may launch (WALKERS_OF_SIGMA_PLAN.md 3.14).
        return window.hasLaunchableLCVRail(ship) || window.hasLaunchableBayShip(ship);
    }

    function carrierNotPivotingOrRolling(this: ShipTooltipFireMenu) {
        let ship = this.targetedShip;
        if (!ship) return false;
        if (window.shipManager && window.shipManager.movement) {
            if (window.shipManager.movement.isRolling(ship)) return false;
            if (window.shipManager.movement.isPivoting && window.shipManager.movement.isPivoting(ship) !== "no") return false;
        }
        return true;
    }

    function canLucky(this: ShipTooltipFireMenu) {
        return !!window.officers && window.officers.canLucky(this.targetedShip);
    }

    function hasLuckyPick(this: ShipTooltipFireMenu) {
        return !!window.officers.luckyPick(this.targetedShip);
    }

    function noLuckyPick(this: ShipTooltipFireMenu) {
        return !window.officers.luckyPick(this.targetedShip);
    }

    function luckyInfo(this: ShipTooltipFireMenu) {
        return window.officers.luckyButtonInfo(this.targetedShip);
    }

    //Anchored to the clicked button; the tooltip redraws after a pick, so the button lights up (or greys) and its line shows it
    function openLuckyPicker(this: ShipTooltipFireMenu, isMaxClick: boolean, event?: unknown) {
        let menu = this;
        let anchor = (event && (event as JQuery.TriggeredEvent).currentTarget) ? (event as JQuery.TriggeredEvent).currentTarget : null; // the button's click event; a long press passes none
        if (!window.LuckyPicker) return;
        window.LuckyPicker.open(this.targetedShip, anchor, function () {
            if (menu.shipTooltip) {
                menu.currentInfo = "";
                menu.shipTooltip.update();
            }
        });
    }

    //the speech / anticipation toggles: `declaration` is officers.DECLARATION_OFFICERS' key
    function canDeclare(declaration: string) {
        return function (this: ShipTooltipFireMenu) {
            return !!window.officers && !!window.officers.declarationCnc(this.targetedShip, declaration);
        };
    }

    function isDeclared(declaration: string) {
        return function (this: ShipTooltipFireMenu) {
            return window.officers.declared(this.targetedShip, declaration);
        };
    }

    function notDeclared(declaration: string) {
        return function (this: ShipTooltipFireMenu) {
            return !window.officers.declared(this.targetedShip, declaration);
        };
    }

    function getDeclarationInfo(declaration: string) {
        return function (this: ShipTooltipFireMenu) {
            return window.officers.declarationInfo(this.targetedShip, declaration);
        };
    }

    /* Flip it and redraw, so the button turns into the other half of its pair. The pointer has not moved, so no mouseover fires on the
       replacement - its line is set by hand, as cancelJumpGateSignal's (shipTooltipInitialOrdersMenu.js). */
    function getToggleDeclaration(declaration: string) {
        return function (this: ShipTooltipFireMenu) {
            if (!window.officers.toggleDeclaration(this.targetedShip, declaration)) return;
            if (this.shipTooltip) {
                this.currentInfo = window.officers.declarationInfo(this.targetedShip, declaration);
                this.shipTooltip.update();
            }
        };
    }

    function openHangarLaunch(this: ShipTooltipFireMenu) {
        let carrier = this.targetedShip;
        //hangarLaunch now appends an LCV launch section (appendLcvLaunchSection),
        //so a carrier with both fighters and LCVs shows them together. Only when
        //there is NO launchable fighter hangar (hangarLaunch would early-return on
        //an empty hangar list) do we open the standalone LCV launch dialog.
        if (!window.hasLaunchableFighterHangar(carrier) && window.hasLaunchableLCVRail(carrier)) {
            if (window.confirm && typeof (window.confirm as typeof confirm).lcvLaunch === 'function') {
                (window.confirm as typeof confirm).lcvLaunch(carrier);
            }
            return;
        }
        if (window.confirm && typeof (window.confirm as typeof confirm).hangarLaunch === 'function') {
            (window.confirm as typeof confirm).hangarLaunch(carrier);
        }
    }

    // === Hangar Operations Stage 5: dock button conditions + action ===

    // An LCV is a full ship (not a flight) that docks onto an LCV rail. The
    // "Enter Hangar" (dockFlight) button is reused for it — see isDockableUnit.
    function isLCVUnit(ship: Ship) {
        return !!(ship && !ship.flight && String(ship.hangarRequired || '').toLowerCase() === 'lcvs');
    }

    // A ship some Docking Bay in this game docks whole (WALKERS_OF_SIGMA_PLAN.md 3.14).
    function isBayDockableShip(ship: Ship) {
        return !!(ship && !ship.flight && !isLCVUnit(ship) && window.isShipDockableInSomeBay(ship));
    }

    // The dock button surfaces for a fighter flight, an LCV or a bay-dockable ship. The
    // downstream gate (hasEligibleCarrierInHex) and action (openHangarDock) branch on which.
    function isDockableUnit(this: ShipTooltipFireMenu) {
        let ship = this.targetedShip;
        return !!(ship && (ship.flight || isLCVUnit(ship) || isBayDockableShip(ship)));
    }

    // Looks for at least one friendly carrier in the same hex with a hangar
    // (LCV rail for an LCV) that can receive this unit. Doesn't enumerate exact
    // splits; the dialog does the precise math.
    function hasEligibleCarrierInHex(this: ShipTooltipFireMenu) {
        let unit = this.targetedShip;
        if (!unit) return false;
        if (isLCVUnit(unit)) {
            //Keep the button available when a dock is already queued for this LCV,
            //so the player can re-open the dialog and un-declare it from the LCV
            //side even if every rail is now claimed (no "free" rail remains).
            if (window.findEligibleLCVRailsForDock(unit).length > 0) return true;
            return !!window.lcvQueuedDockRail(unit);
        }
        if (isBayDockableShip(unit)) {
            //Same re-open rule as the LCV above: a queued dock keeps the button so it can be undone.
            if (window.findEligibleBaysForShipDock(unit).length > 0) return true;
            return !!window.bayQueuedDock(unit);
        }
        if (!unit.flight) return false;
        let carriers = window.findEligibleCarriersForDock(unit);
        return carriers.length > 0;
    }

    function openHangarDock(this: ShipTooltipFireMenu) {
        let unit = this.targetedShip;
        if (isLCVUnit(unit)) {
            if (window.confirm && typeof (window.confirm as typeof confirm).lcvDock === 'function') {
                (window.confirm as typeof confirm).lcvDock(unit);
            }
            return;
        }
        if (isBayDockableShip(unit)) {
            if (window.confirm && typeof (window.confirm as typeof confirm).bayShipDock === 'function') {
                (window.confirm as typeof confirm).bayShipDock(unit);
            }
            return;
        }
        if (window.confirm && typeof (window.confirm as typeof confirm).hangarDock === 'function') {
            (window.confirm as typeof confirm).hangarDock(unit);
        }
    }

    // === Carrier-side bulk recover: mirror of the Deployment-Phase dock dialog. ===
    //
    // The condition surfaces when the tooltip target is a friendly non-flight
    // ship with at least one functional hangar AND at least one same-hex
    // eligible flight that fits in one of its hangars. Eligibility otherwise
    // matches the per-flight Dock path (same-hex/heading/speed-within-thrust).
    function hasReceivableFlights(this: ShipTooltipFireMenu) {
        let ship = this.targetedShip;
        if (!ship || ship.flight) return false;
        if (!Array.isArray(ship.systems)) return false;
        let flights = window.findEligibleFlightsForDocking(ship);
        if (flights.length > 0) return true;
        //LCV rails: the same "Recover Flights" button also surfaces when this
        //carrier has a free LCV rail and an eligible LCV sharing its hex - and a
        //Docking Bay when a ship it docks meets the conditions (3.14).
        return window.findEligibleLCVsForRecover(ship).length > 0
            || window.findEligibleBayShipsForRecover(ship).length > 0;
    }

    function openHangarRecover(this: ShipTooltipFireMenu) {
        let carrier = this.targetedShip;
        //hangarRecover now renders BOTH fighter flights AND eligible LCVs in one
        //container (the LCV section is appended by appendLcvRecoverSection), so a
        //carrier with both shows them together. When ONLY LCVs are receivable
        //(no fighter bays / no eligible flights), hangarRecover still opens and
        //its empty-flights branch shows just the LCV section.
        if (window.confirm && typeof (window.confirm as typeof confirm).hangarRecover === 'function') {
            (window.confirm as typeof confirm).hangarRecover(carrier);
        }
    }

    return ShipTooltipFireMenu;
}

// The globals the legacy file defined after its IIFE, in its order.
export function publishShipTooltipFireMenuGlobals(target: Window): void {

    // Shared helper used by both the tooltip menu (for the eligibility gate) and
    // the confirm dialog (for the carrier picker). Returns an array of:
    //   { ship, hangars: [{hangar, capacity}, ...], totalCapacity }
    // for every friendly carrier in the same hex as $flight that can receive at
    // least one craft. Capacity is min(free boxes, output budget) per hangar.
    target.findEligibleCarriersForDock = function (flight: Ship) {
        let out: { ship: Ship; hangars: HangarCapacity[]; totalCapacity: number; redlineExcess: number }[] = [];
        if (!flight || !flight.flight) return out;
        if (window.shipManager.isDestroyed(flight)) return out;

        let flightMove = window.shipManager.movement.getLastCommitedMove(flight);
        if (!flightMove) return out;
        let fPos = flightMove.position;
        let fHeading = parseInt(flightMove.heading, 10);
        let fSpeed = parseInt(flightMove.speed, 10);

        // Per-fighter thrust budget — best available approximation of B5W "thrust"
        // for the speed-delta check. flight.freethrust is set in ship file
        // constructors and serialized via stripForJson on FighterFlight.
        let thrust = parseInt(flight.freethrust || 0, 10);
        /* OFFICERS_PLAN.md Stage 32: a Redline Pilot's afterburners count this turn, and beyond the thrust he may still try to land - the
           carrier carries its excess (redlineExcess), the d20 at or under which his fighter crashes (the server rolls it as firing resolves). */
        if (window.officers) thrust += window.officers.redlineThrustBonus(flight);
        let redlineLands = !!(window.officers && window.officers.mayRedlineLand(flight));

        let category = categoryForFlight(flight);

        for (const ship of window.gamedata.ships || []) {
            if (!ship || ship.id === flight.id) continue;
            if (window.shipManager.isDestroyed(ship)) continue;
            if (!window.gamedata.isMyorMyTeamShip(ship)) continue;
            if (ship.flight) continue;                       //flights can't carry flights
            if (!Array.isArray(ship.systems)) continue;

            let sMove = window.shipManager.movement.getLastCommitedMove(ship);
            if (!sMove) continue;
            if (!fPos || !sMove.position) continue;
            if (sMove.position.q !== fPos.q || sMove.position.r !== fPos.r) continue;
            let redlineExcess = Math.max(0, Math.abs(parseInt(sMove.speed, 10) - fSpeed) - thrust);
            if (redlineExcess > 0 && !redlineLands) continue;
            if (window.shipManager.movement.isRolling(ship)) continue;
            if (window.shipManager.movement.isPivoting && window.shipManager.movement.isPivoting(ship) !== "no") continue;

            // Heading is gated per-hangar inside collectReceivingHangars: ordinary
            // hangars require the flight heading to match the carrier heading;
            // catapults (Stage 16) require a rear approach (flight heading == carrier
            // facing), so the carrier-level heading filter is no longer applied here.
            let hangarsOnShip = collectReceivingHangars(ship, category, sMove);
            if (hangarsOnShip.length === 0) continue;

            let total = 0;
            hangarsOnShip.forEach(function (h: HangarCapacity) { total += h.capacity; });
            if (total <= 0) continue;
            // Kirishiac Warrior regeneration: a regenerating flight docks WHOLE only and
            // the hangar must reserve its FULL potential roster (alive + destroyed) so the
            // destroyed craft have room to regrow after the dwell. So the carrier is only
            // eligible if its combined free capacity covers the whole roster — mirrors the
            // server buildDockBays reservation, which rejects a dock that won't fit it.
            if (window.flightRegeneratesWhileDocked(flight)) {
                if (total < window.flightFullRosterCount(flight)) continue;
            }
            out.push({ ship: ship, hangars: hangarsOnShip, totalCapacity: total, redlineExcess: redlineExcess });
        }

        return out;

        // Mirrors HangarOps::trueSizeOf (PHP) — canonical body in HangarShared.
        function categoryForFlight(f: Ship) { return window.HangarShared.categoryForFlight(f); }

        function collectReceivingHangars(ship: Ship, category: string, carrierMove: MovementEntry) {
            let hangars: HangarCapacity[] = [];
            let flightId = parseInt(flight.id, 10);
            let bpcFlight = window.hangarBoxesPerCraftFromUnitSize(flight.unitSize);   //boxes per craft for THIS flight
            let carrierHeading = carrierMove ? parseInt(carrierMove.heading, 10) : null;
            let carrierFacing  = carrierMove ? parseInt(carrierMove.facing, 10)  : null;
            getSystemArray(ship).forEach(function (sys: ShipSystem) {
                // Stage 16: a catapult (name "catapult") recovers its fighter from the
                // REAR, holds exactly one craft, ignores its own damage and has no
                // launch+land budget.
                let isCat = !!(sys && (sys.isCatapult || sys.name === 'catapult'));
                if (!sys || (sys.name !== 'hangar' && sys.name !== 'fighterRail' && !isCat))return;
                if (!isCat && window.shipManager.systems.isDestroyed(ship, sys)) return;

                // Stage S: a ShadowHangar (integrated-fighter bay) only accepts its own
                // integrated fighters — never offer it as a dock target for a foreign /
                // non-integrated flight (mirrors the server buildDockBays guard).
                if (sys.isShadowHangar && flight.phpclass !== 'ShadowMediumFighterFlight') return;
                // Stage S: a carrier that half-phased this turn cannot reabsorb its
                // integrated fighters (mirrors the server canShipReceive/buildDockBays gate).
                if (sys.isShadowHangar && window.shipManager.movement.isHalfPhased(ship)) return;

                // Per-bay fighter-class allow-list (e.g. Reska-only Suom bay).
                if (!hangarAcceptsFighterClass(sys, flight)) return;

                if (!hangarAcceptsCategory(sys.hangarType, category, ship)) return;

                // Heading gate (per-hangar): ordinary hangar → flight heading must
                // match the carrier heading; catapult → rear approach (flight heading
                // == carrier facing).
                if (carrierMove !== null && carrierMove !== undefined) {
                    let requiredHeading = isCat ? carrierFacing : carrierHeading;
                    if (fHeading !== requiredHeading) return;
                }

                // Effective free boxes (HangarShared.effectiveHangarBoxes): a catapult is a
                // flat 1 regardless of box count / damage; an ordinary hangar is maxhealth -
                // net damage; a Docking Bay also nets out its ships, and takes no fighters on
                // a turn its ships have claimed it (WALKERS_OF_SIGMA_PLAN.md 3.14).
                let effective = window.HangarShared.effectiveHangarBoxes(sys);
                // Occupied boxes (this bay's own committed entries + sibling bays'
                // occupancy spilling here; a regen flight reserves its full roster).
                // unitSize<1 craft consume >1 box each, ultralights a FRACTIONAL box;
                // a catapult counts craft 1:1. Sum fractionally, round the TOTAL up below.
                let usedBoxes = window.hangarUsedBoxesOnBay(ship, sys, isCat);

                // Ordinary hangars share a launch+land output budget; catapults don't.
                let budget: number;
                if (isCat) {
                    budget = 0;   //set after free is known
                } else {
                    let output = parseInt(sys.output || 0, 10);
                    let spent = parseInt(sys.launchedThisTurn || 0, 10) + parseInt(sys.landedThisTurn || 0, 10);
                    budget = Math.max(0, output - spent);
                }

                // Add queued allocations from OTHER flights/launches on this hangar
                // (shared output budget + physical free boxes) to the box total. Skip
                // this flight's OWN dock orders so re-editing/cancelling sees the full
                // capacity it had before queuing — the dialog re-applies the queued
                // amount as a pre-fill on the splitter input instead. The output budget
                // is in CRAFT; physical free space is in BOXES, so a queued ultralight
                // dock consumes its (fractional) per-craft box cost.
                if (Array.isArray(sys.pendingDockOrders)) {
                    sys.pendingDockOrders.forEach(function (o) {
                        if (parseInt(o.flightId, 10) === flightId) return;   //own queue is reclaimable
                        let n = parseInt(o.count || 0, 10);
                        usedBoxes += (isCat ? n : window.hangarBoxesForQueuedCraft(o.flightId, n));
                        if (!isCat) budget = Math.max(0, budget - n);
                    });
                }
                // Free WHOLE boxes = capacity − total used rounded UP (catapult: free craft slots).
                let free = Math.max(0, effective - Math.ceil(usedBoxes));
                if (isCat) budget = free;
                if (!isCat && Array.isArray(sys.pendingLaunchOrders)) {
                    sys.pendingLaunchOrders.forEach(function (o) {
                        budget = Math.max(0, budget - parseInt(o.size || 0, 10));
                    });
                }

                // Capacity is returned in CRAFT (the splitter/totals are craft): a
                // catapult holds its free craft slots; an ordinary hangar fits
                // floor(free boxes / boxes-per-craft) of THIS flight, capped by budget.
                let capacity = isCat ? free : Math.min(Math.floor(free / bpcFlight), budget);
                if (capacity > 0) hangars.push({ hangar: sys, capacity: capacity });
            });

            // Fill order: reserved bays first, a Docking Bay last (HangarShared.bayFillRank) - so
            // the dialog's default pick and the cap truncation below both leave the bay to ships.
            hangars.sort(function (a: HangarCapacity, b: HangarCapacity) {
                return window.HangarShared.bayFillRank(a.hangar, flight) - window.HangarShared.bayFillRank(b.hangar, flight);
            });

            // Per-carrier custom combat category cap (e.g. Hunter-Killers): the bay
            // pools HK with light fighters, but ship.fighters caps HK count. Clamp
            // aggregate capacity the same way the customFighter cap does.
            hangars = clampHangarsToCap(hangars, categoryCapRemainingFor(ship, category, flightId));
            if (hangars.length === 0) return [];

            // Stage 10.6.2: clamp aggregate capacity to the carrier's remaining
            // customFighter cap for this flight's customFtrName. Cap is shared
            // across all hangars on the carrier — walk in order and truncate each
            // entry until the running total hits the cap.
            let customName = String(flight.customFtrName || '');
            if (customName !== '') {
                hangars = clampHangarsToCap(hangars, customFighterRemainingFor(ship, customName, flightId));
            }
            return hangars;
        }

        // Truncate a list of {hangar, capacity} entries so their COMBINED capacity
        // doesn't exceed $cap (shared across the carrier's bays). Infinity = no-op.
        function clampHangarsToCap(hangars: HangarCapacity[], cap: number) {
            if (cap === Infinity) return hangars;
            if (cap <= 0) return [];
            let running = 0;
            let clamped = [];
            for (const h of hangars) {
                if (running >= cap) break;
                let take = Math.min(h.capacity, cap - running);
                if (take <= 0) continue;
                clamped.push({ hangar: h.hangar, capacity: take });
                running += take;
            }
            return clamped;
        }

        // Mirrors HangarOps::isCustomCombatCategory (PHP) — canonical body in HangarShared.
        function isCustomCombatCategory(category: string) { return window.HangarShared.isCustomCombatCategory(category); }

        // Mirrors HangarOps::categoryCapRemaining (PHP). Per-CARRIER cap for a custom
        // combat category: ship.fighters[category] minus docked (entries stamped
        // hangarType=category) + queued (pendingDockOrders) across all bays. THIS
        // flight's own queue is reclaimable. Infinity for shared categories.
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
                //Count usage on the whole hangar family (hangar/catapult/fighterRail) —
                //a custom-named or custom-category flight stored on a rail counts against
                //the carrier cap too. Mirrors the server collectHangars (instanceof Hangar)
                //and the DeploymentDock copies; the old 'hangar'-only filter was blind to
                //catapults/rails and could offer a dock the server then rejects.
                if (!sys || !window.HangarShared.isDockHangar(sys)) return;
                if (Array.isArray(sys.hangarUsage)) {
                    sys.hangarUsage.forEach(function (e) {
                        if (String(e.hangarType || '').toLowerCase().trim() !== cat) return;
                        used += parseInt(e.flightSize || 1, 10);
                    });
                }
                if (Array.isArray(sys.pendingDockOrders)) {
                    sys.pendingDockOrders.forEach(function (o) {
                        if (parseInt(o.flightId, 10) === ownFlightId) return;   //own queue reclaimable
                        let f = window.gamedata.getShip(o.flightId);
                        if (!f || categoryForFlight(f).toLowerCase().trim() !== cat) return;
                        used += parseInt(o.count || 0, 10);   //a count-0 order lands nothing: the server refuses it (HangarOps::canShipReceive, "invalid count")
                    });
                }
            });
            return Math.max(0, declared - used);
        }

        // Mirrors HangarOps::customFighterRemaining (PHP). Per-CARRIER count of
        // remaining custom-named slots (e.g. Thunderbolt, Rutarian). Returns
        // Infinity when $name === '' (no gate); 0 when the carrier doesn't
        // declare $customFighter[name]; declared - used otherwise. Pending dock
        // orders from OTHER flights count against the cap; THIS flight's own
        // pending orders are reclaimable (mirrors physical-capacity reclaim).
        function customFighterRemainingFor(carrier: Ship, name: string, ownFlightId: number) {
            if (!name) return Infinity;
            if (!carrier.customFighter || !carrier.customFighter[name]) return 0;
            let declared = parseInt(carrier.customFighter[name], 10);
            let used = 0;
            getSystemArray(carrier).forEach(function (sys: ShipSystem) {
                //Count usage on the whole hangar family (hangar/catapult/fighterRail) —
                //a custom-named or custom-category flight stored on a rail counts against
                //the carrier cap too. Mirrors the server collectHangars (instanceof Hangar)
                //and the DeploymentDock copies; the old 'hangar'-only filter was blind to
                //catapults/rails and could offer a dock the server then rejects.
                if (!sys || !window.HangarShared.isDockHangar(sys)) return;
                if (Array.isArray(sys.hangarUsage)) {
                    sys.hangarUsage.forEach(function (e) {
                        if (e.customFtrName !== name) return;
                        used += parseInt(e.flightSize || 1, 10);
                    });
                }
                if (Array.isArray(sys.pendingDockOrders)) {
                    sys.pendingDockOrders.forEach(function (o) {
                        if (parseInt(o.flightId, 10) === ownFlightId) return;
                        let f = window.gamedata.getShip(o.flightId);
                        if (!f || String(f.customFtrName || '') !== name) return;
                        used += parseInt(o.count || 0, 10);
                    });
                }
            });
            return Math.max(0, declared - used);
        }

        // Mirrors HangarOps::hangarAcceptsFighterClass (PHP) — canonical body in HangarShared.
        function hangarAcceptsFighterClass(sys: ShipSystem, theFlight: Ship) { return window.HangarShared.hangarAcceptsFighterClass(sys, theFlight); }

        // Mirrors HangarOps::hangarAcceptsCategory (PHP) — canonical body in HangarShared.
        function hangarAcceptsCategory(hangarType: string | undefined, category: string, ship: Ship) { return window.HangarShared.hangarAcceptsCategory(hangarType, category, ship); }
    };

    // Carrier-perspective inverse of findEligibleCarriersForDock: given a carrier,
    // return every friendly fighter flight in the same hex that matches heading
    // and speed-within-thrust AND whose full active flight fits in at least one
    // of the carrier's hangars (size hierarchy + shared launch+land budget).
    //
    // Returns an array of:
    //   { flight, hangars: [{hangar, capacity}, ...] }
    // for each eligible flight. Capacity treats THIS flight's own queued docks on
    // this carrier as reclaimable — same as findEligibleCarriersForDock — so a
    // re-edit sees the full capacity it had before queuing.
    //
    // Used by:
    //   - shipTooltipFireMenu's hasReceivableFlights condition (boolean gate)
    //   - confirm.hangarRecover (full row data with hangar dropdown options)
    target.findEligibleFlightsForDocking = function (carrier: Ship) {
        let out: { flight: Ship; hangars: HangarCapacity[]; combinedFit: boolean; redlineExcess: number }[] = [];
        if (!carrier || !Array.isArray(carrier.systems)) return out;
        if (carrier.flight) return out;
        if (window.shipManager.isDestroyed(carrier)) return out;
        if (window.shipManager.movement.isRolling(carrier)) return out;
        if (window.shipManager.movement.isPivoting && window.shipManager.movement.isPivoting(carrier) !== "no") return out;

        let carrierMove = window.shipManager.movement.getLastCommitedMove(carrier);
        if (!carrierMove || !carrierMove.position) return out;
        let cPos = carrierMove.position;
        let cHeading = parseInt(carrierMove.heading, 10);
        let cSpeed = parseInt(carrierMove.speed, 10);

        for (const flight of window.gamedata.ships || []) {
            if (!flight || !flight.flight) continue;
            if (flight.id === carrier.id) continue;
            if (window.shipManager.isDestroyed(flight)) continue;
            if (!window.gamedata.isMyorMyTeamShip(flight)) continue;

            let fMove = window.shipManager.movement.getLastCommitedMove(flight);
            if (!fMove || !fMove.position) continue;
            if (fMove.position.q !== cPos.q || fMove.position.r !== cPos.r) continue;

            let thrust = parseInt(flight.freethrust || 0, 10);
            if (window.officers) thrust += window.officers.redlineThrustBonus(flight); //a Redline Pilot's afterburners count (OFFICERS_PLAN.md Stage 32)
            /* Beyond the thrust only a Redline Pilot's landing, as the per-flight Dock path (findEligibleCarriersForDock) and the server
               (HangarOps::canApproachCarrier, Officers::redlineLandingHolds); the dialog spells out the crash risk from redlineExcess. */
            let redlineExcess = Math.max(0, Math.abs(parseInt(fMove.speed, 10) - cSpeed) - thrust);
            if (redlineExcess > 0 && !(window.officers && window.officers.mayRedlineLand(flight))) continue;

            // Heading is gated per-hangar inside collectReceivingHangarsForRecover:
            // ordinary hangars require flight heading == carrier heading; catapults
            // (Stage 16) require a rear approach (flight heading == carrier facing).
            // hangars = bays that each hold the WHOLE flight (single-bay dock). Its
            // .combinedFit property is true when the carrier's combined free space
            // holds the flight even if no single bay does (rails are a pooled
            // resource — a 9-flight spreads across a 6-box + 3-box rail); the dialog
            // then auto-distributes across bays.
            let hangars = collectReceivingHangarsForRecover(carrier, flight);
            if (hangars.length === 0 && !hangars.combinedFit) continue;

            out.push({ flight: flight, hangars: hangars, combinedFit: hangars.combinedFit, redlineExcess: redlineExcess });
        }
        return out;

        // Same shape as collectReceivingHangars in findEligibleCarriersForDock,
        // but returns only hangars whose capacity holds the FULL active flight —
        // the bulk-recover dialog doesn't split a flight across hangars (splitter
        // remains on the per-flight Dock dialog).
        function collectReceivingHangarsForRecover(ship: Ship, flight: Ship) {
            let hangars = [] as unknown as HangarCapacity[] & { combinedFit: boolean };          //bays that each hold the WHOLE flight; combinedFit is set on the next line
            hangars.combinedFit = false;
            let combinedCraft = 0;     //running sum of every eligible bay's craft capacity
            let flightId = parseInt(flight.id, 10);
            let category = categoryForFlightRecover(flight);
            let size = countActiveInFlight(flight);
            if (size <= 0) return hangars;
            // Warrior regen: eligibility must require room for the FULL roster (6), not
            // just the living craft (4) — the whole flight docks and reserves its whole
            // potential size. reserveSize is what bay/combined capacity is measured against.
            let reserveSize = size;
            if (window.flightRegeneratesWhileDocked(flight)) {
                reserveSize = Math.max(size, window.flightFullRosterCount(flight));
            }
            let bpcFlight = window.hangarBoxesPerCraftFromUnitSize(flight.unitSize);   //boxes per craft for THIS flight

            // Stage 10.6.2: bulk recover only ever docks a FULL flight into a
            // single hangar — if the carrier's customFighter cap can't hold the
            // whole flight, the flight isn't eligible at all.
            let customName = String(flight.customFtrName || '');
            if (customName !== '') {
                let cap = customFighterRemainingForRecover(ship, customName, flightId);
                if (cap < size) return hangars;
            }

            // Per-carrier custom combat category cap (e.g. Hunter-Killers). Same
            // whole-flight rule: if the carrier can't hold the whole HK flight within
            // its declared HK capacity, it isn't eligible to recover it.
            let catCap = categoryCapRemainingForRecover(ship, category, flightId);
            if (catCap < size) return hangars;

            // Flight heading for the per-hangar rear-approach gate (catapults).
            let rMove = window.shipManager.movement.getLastCommitedMove(flight);
            let rFlightHeading = rMove ? parseInt(rMove.heading, 10) : null;
            let rCarrierHeading = carrierMove ? parseInt(carrierMove.heading, 10) : null;
            let rCarrierFacing  = carrierMove ? parseInt(carrierMove.facing, 10)  : null;

            getSystemArray(ship).forEach(function (sys: ShipSystem) {
                // Stage 16: a catapult recovers from the REAR, holds one craft,
                // ignores its own damage and has no launch+land budget.
                let isCat = !!(sys && (sys.isCatapult || sys.name === 'catapult'));
                if (!sys || (sys.name !== 'hangar' && sys.name !== 'fighterRail' && !isCat))return;
                if (!isCat && window.shipManager.systems.isDestroyed(ship, sys)) return;
                // Stage S: ShadowHangars only recover their own integrated fighters (mirrors
                // the server buildDockBays guard) — never a foreign / non-integrated flight.
                if (sys.isShadowHangar && flight.phpclass !== 'ShadowMediumFighterFlight') return;
                // Stage S: a carrier that half-phased this turn cannot reabsorb its
                // integrated fighters (mirrors the server canShipReceive/buildDockBays gate).
                if (sys.isShadowHangar && window.shipManager.movement.isHalfPhased(ship)) return;
                // Per-bay fighter-class allow-list (e.g. Reska-only Suom bay).
                if (!hangarAcceptsFighterClassRecover(sys, flight)) return;
                if (!hangarAcceptsCategoryRecover(sys.hangarType, category, ship)) return;

                // Per-hangar heading gate.
                if (rFlightHeading !== null) {
                    let requiredHeading = isCat ? rCarrierFacing : rCarrierHeading;
                    if (rFlightHeading !== requiredHeading) return;
                }

                // HangarShared.effectiveHangarBoxes - catapult 1, Docking Bay nets out its ships.
                let effective = window.HangarShared.effectiveHangarBoxes(sys);
                // Occupied boxes (this bay's own committed entries + sibling bays'
                // occupancy spilling here; a regen flight reserves its full roster).
                // unitSize<1 craft consume >1 box each, ultralights a FRACTIONAL box;
                // a catapult counts craft 1:1. Sum fractionally, round the TOTAL up below.
                let usedBoxes = window.hangarUsedBoxesOnBay(ship, sys, isCat);

                let budget: number;
                if (isCat) {
                    budget = 0;   //set after free is known
                } else {
                    let output = parseInt(sys.output || 0, 10);
                    let spent  = parseInt(sys.launchedThisTurn || 0, 10) + parseInt(sys.landedThisTurn || 0, 10);
                    budget = Math.max(0, output - spent);
                }

                // OTHER flights' queued docks consume both free boxes and the shared
                // launch+land budget. THIS flight's own queue is reclaimable so the
                // row's hangar dropdown can re-pick it. Budget is in CRAFT; free space
                // is in BOXES (queued ultralight docks cost a fractional box each).
                if (Array.isArray(sys.pendingDockOrders)) {
                    sys.pendingDockOrders.forEach(function (o) {
                        if (parseInt(o.flightId, 10) === flightId) return;
                        let n = parseInt(o.count || 0, 10);
                        usedBoxes += (isCat ? n : window.hangarBoxesForQueuedCraft(o.flightId, n));
                        if (!isCat) budget = Math.max(0, budget - n);
                    });
                }
                // Free WHOLE boxes = capacity − total used rounded UP (catapult: free craft slots).
                let free = Math.max(0, effective - Math.ceil(usedBoxes));
                if (isCat) budget = free;
                // Queued launch orders consume budget only (no physical boxes since
                // the craft are leaving).
                if (!isCat && Array.isArray(sys.pendingLaunchOrders)) {
                    sys.pendingLaunchOrders.forEach(function (o) {
                        budget = Math.max(0, budget - parseInt(o.size || 0, 10));
                    });
                }
                // Capacity is in CRAFT: a catapult's free craft slots, else floor(free
                // boxes / boxes-per-craft) capped by the craft output budget.
                let capacity = isCat ? free : Math.min(Math.floor(free / bpcFlight), budget);
                if (capacity <= 0) return;
                combinedCraft += capacity;                                  //counts toward combined-pool fit
                if (capacity >= reserveSize) hangars.push({ hangar: sys, capacity: capacity });   //single-bay dock (holds full reservation)
            });
            //Combined-pool fit: the carrier's rails/bays together hold the flight even
            //when no single bay does (the dialog then auto-distributes across bays). For a
            //regen flight this is the full-roster reservation, not just the living craft.
            //Same fill order as the dock dialog: reserved first, a Docking Bay last.
            hangars.sort(function (a: HangarCapacity, b: HangarCapacity) {
                return window.HangarShared.bayFillRank(a.hangar, flight) - window.HangarShared.bayFillRank(b.hangar, flight);
            });
            hangars.combinedFit = (combinedCraft >= reserveSize);
            return hangars;
        }

        // Same shape as the per-flight Dock helper of the same name — duplicated
        // here because the two closures don't share scope and we want each
        // file's helper to be self-contained for readability.
        function customFighterRemainingForRecover(carrier: Ship, name: string, ownFlightId: number) {
            if (!name) return Infinity;
            if (!carrier.customFighter || !carrier.customFighter[name]) return 0;
            let declared = parseInt(carrier.customFighter[name], 10);
            let used = 0;
            getSystemArray(carrier).forEach(function (sys: ShipSystem) {
                //Count usage on the whole hangar family (hangar/catapult/fighterRail) —
                //a custom-named or custom-category flight stored on a rail counts against
                //the carrier cap too. Mirrors the server collectHangars (instanceof Hangar)
                //and the DeploymentDock copies; the old 'hangar'-only filter was blind to
                //catapults/rails and could offer a dock the server then rejects.
                if (!sys || !window.HangarShared.isDockHangar(sys)) return;
                if (Array.isArray(sys.hangarUsage)) {
                    sys.hangarUsage.forEach(function (e) {
                        if (e.customFtrName !== name) return;
                        used += parseInt(e.flightSize || 1, 10);
                    });
                }
                if (Array.isArray(sys.pendingDockOrders)) {
                    sys.pendingDockOrders.forEach(function (o) {
                        if (parseInt(o.flightId, 10) === ownFlightId) return;
                        let f = window.gamedata.getShip(o.flightId);
                        if (!f || String(f.customFtrName || '') !== name) return;
                        used += parseInt(o.count || 0, 10);
                    });
                }
            });
            return Math.max(0, declared - used);
        }

        // Recover-closure copy of the custom combat category cap (Hunter-Killers).
        // Mirrors HangarOps::categoryCapRemaining (PHP). See the Dock-closure twin.
        function categoryCapRemainingForRecover(carrier: Ship, category: string, ownFlightId: number) {
            if (!window.HangarShared.isCustomCombatCategory(category)) return Infinity;   //shared categories: no per-category gate
            let cat = String(category || '').toLowerCase().trim();
            let declared = 0;
            if (carrier.fighters) {
                for (let k in carrier.fighters) {
                    if (String(k).toLowerCase().trim() === cat) { declared = parseInt(carrier.fighters[k], 10) || 0; break; }
                }
            }
            if (declared <= 0) return 0;
            let used = 0;
            getSystemArray(carrier).forEach(function (sys: ShipSystem) {
                //Count usage on the whole hangar family (hangar/catapult/fighterRail) —
                //a custom-named or custom-category flight stored on a rail counts against
                //the carrier cap too. Mirrors the server collectHangars (instanceof Hangar)
                //and the DeploymentDock copies; the old 'hangar'-only filter was blind to
                //catapults/rails and could offer a dock the server then rejects.
                if (!sys || !window.HangarShared.isDockHangar(sys)) return;
                if (Array.isArray(sys.hangarUsage)) {
                    sys.hangarUsage.forEach(function (e) {
                        if (String(e.hangarType || '').toLowerCase().trim() !== cat) return;
                        used += parseInt(e.flightSize || 1, 10);
                    });
                }
                if (Array.isArray(sys.pendingDockOrders)) {
                    sys.pendingDockOrders.forEach(function (o) {
                        if (parseInt(o.flightId, 10) === ownFlightId) return;
                        let f = window.gamedata.getShip(o.flightId);
                        if (!f || categoryForFlightRecover(f).toLowerCase().trim() !== cat) return;
                        used += parseInt(o.count || 0, 10);   //a count-0 order lands nothing: the server refuses it (HangarOps::canShipReceive, "invalid count")
                    });
                }
            });
            return Math.max(0, declared - used);
        }

        function countActiveInFlight(flight: Ship) {
            if (!Array.isArray(flight.systems)) return 0;
            let n = 0;
            getFighters(flight).forEach(function (ftr: Fighter) {
                if (window.shipManager.systems.isDestroyed(flight, ftr)) return;
                // Stage S (S-d): cut-off integrated fighters can never land/reabsorb, so they
                // are not dockable — exclude them so recover-eligibility + capacity match the
                // server (which docks only the tethered craft and leaves the cut-off remnant).
                if (window.shipManager.criticals.isCutOffFighter(ftr)) return;
                n++;
            });
            return n;
        }

        // Recover-closure twins of the Dock helpers above — the two closures don't
        // share scope, so each carries its own name; canonical bodies in HangarShared.
        function categoryForFlightRecover(f: Ship) { return window.HangarShared.categoryForFlight(f); }

        function hangarAcceptsCategoryRecover(hangarType: string | undefined, category: string, ship: Ship) { return window.HangarShared.hangarAcceptsCategory(hangarType, category, ship); }

        function hangarAcceptsFighterClassRecover(sys: ShipSystem, theFlight: Ship) { return window.HangarShared.hangarAcceptsFighterClass(sys, theFlight); }
    };

    // ===================================================================== //
    // LCV Rails (DockingCollar) — whole-ship dock/launch client helpers.     //
    // An LCV is a full ship (ship.hangarRequired === 'LCVs'), not a flight.  //
    // These mirror the server-side HangarOps::canLCVDock / collectLCVRails    //
    // gates so the fire-menu buttons + confirm dialogs surface only when a    //
    // dock/launch is actually legal.                                         //
    // ===================================================================== //

    // True if a system is an LCV rail (DockingCollar).
    target.isLCVRailSystem = function (sys: ShipSystem) {
        return !!(sys && (sys.isLCVRail || sys.name === 'dockingCollar'));
    };

    // Is this rail free (not destroyed, no LCV docked, launch+land budget left)?
    target.lcvRailFree = function (carrier: Ship, rail: ShipSystem) {
        if (!window.isLCVRailSystem(rail)) return false;
        if (window.shipManager.systems.isDestroyed(carrier, rail)) return false;
        if (rail.lcvDocked && rail.lcvDocked.shipId) return false;
        // Pending dock order this turn already claims the rail.
        if (Array.isArray(rail.pendingLcvDockOrders) && rail.pendingLcvDockOrders.length > 0) return false;
        let out  = parseInt(rail.output || 0, 10);
        let used = parseInt(rail.launchedThisTurn || 0, 10) + parseInt(rail.landedThisTurn || 0, 10);
        return used < out;
    };

    // Is this rail occupied by an LCV and still able to launch it this turn?
    // Only a COMMITTED occupant (server-sent lcvDocked link, set at end-of-turn dock
    // resolution / reload) is launchable — an LCV merely ORDERED to dock this turn is
    // not docked yet (you can't dock and launch in the same turn; mirrors the server
    // canLCVLaunch gate which reads lcvDocked, never the pending dock order).
    target.lcvRailLaunchable = function (carrier: Ship, rail: ShipSystem) {
        if (!window.isLCVRailSystem(rail)) return false;
        if (window.shipManager.systems.isDestroyed(carrier, rail)) return false;
        if (!(rail.lcvDocked && rail.lcvDocked.shipId)) return false;
        // A pending dock order this turn (re-dock of a just-launched rail, or a
        // mid-dialog order) is not yet a real occupant — don't offer to launch it.
        if (Array.isArray(rail.pendingLcvDockOrders) && rail.pendingLcvDockOrders.length > 0) return false;
        // A pending launch already empties it.
        if (Array.isArray(rail.pendingLcvLaunchOrders) && rail.pendingLcvLaunchOrders.length > 0) return false;
        let out  = parseInt(rail.output || 0, 10);
        let used = parseInt(rail.launchedThisTurn || 0, 10) + parseInt(rail.landedThisTurn || 0, 10);
        return used < out;
    };

    // Does $carrier have any LCV rail that could launch an LCV this turn?
    target.hasLaunchableLCVRail = function (carrier: Ship) {
        if (!carrier || !Array.isArray(carrier.systems)) return false;
        return carrier.systems.some(function (s) { return window.lcvRailLaunchable(carrier, s); });
    };

    // Does $carrier have any launchable FIGHTER hangar (ordinary/catapult/rail)?
    // Used by openHangarLaunch to decide between the fighter and LCV launch dialogs.
    target.hasLaunchableFighterHangar = function (carrier: Ship) {
        if (!carrier || !Array.isArray(carrier.systems)) return false;
        return carrier.systems.some(function (sys: ShipSystem) {
            let isCat = !!(sys && (sys.isCatapult || sys.name === 'catapult'));
            if (!sys || (sys.name !== 'hangar' && sys.name !== 'fighterRail' && !isCat)) return false;
            //Stage S (S-f): ShadowHangars launch only via the Fighter Bomb weapon, not
            //the ordinary launch dialog — exclude them here too (parallels hasLaunchableHangar).
            if (sys.isShadowHangar) return false;
            if (window.HangarShared.bayClaimedByShips(sys)) return false;   //ships own this bay's turn
            if (!Array.isArray(sys.hangarUsage) || sys.hangarUsage.length === 0) return false;
            if (!sys.hangarUsage.some(function (e) { return e && !e.cannotLaunch; })) return false;
            if (isCat) return true;
            let out  = parseInt(sys.output || 0, 10);
            let used = parseInt(sys.launchedThisTurn || 0, 10) + parseInt(sys.landedThisTurn || 0, 10);
            return used < out;
        });
    };

    // The LCV's remaining engine thrust this turn (the dock-gate "1 thrust unspent"
    // value sent to the server). Delegates to the authoritative movement helper.
    target.lcvRemainingThrust = function (lcv: Ship) {
        return Math.max(0, parseInt(window.shipManager.movement.getRemainingEngineThrust(lcv), 10) || 0);
    };

    // Carriers in $lcv's hex with a free LCV rail, satisfying the dock conditions
    // (carrier stationary, same hex, matching heading, LCV has >=1 thrust unspent).
    // Returns [{ ship, rails: [rail,...] }, ...]. Mirrors HangarOps::canLCVDock.
    target.findEligibleLCVRailsForDock = function (lcv: Ship) {
        let out: { ship: Ship; rails: ShipSystem[] }[] = [];
        if (!lcv || lcv.flight) return out;
        if (String(lcv.hangarRequired || '').toLowerCase() !== 'lcvs') return out;
        if (window.shipManager.isDestroyed(lcv)) return out;

        let lcvMove = window.shipManager.movement.getLastCommitedMove(lcv);
        if (!lcvMove || !lcvMove.position) return out;
        if (window.lcvRemainingThrust(lcv) < 1) return out;   //no thrust to dock

        let lPos = lcvMove.position;
        let lHeading = parseInt(lcvMove.heading, 10);

        for (const ship of window.gamedata.ships || []) {
            if (!ship || ship.id === lcv.id) continue;
            if (ship.flight) continue;
            if (window.shipManager.isDestroyed(ship)) continue;
            if (!window.gamedata.isMyorMyTeamShip(ship)) continue;
            if (!Array.isArray(ship.systems)) continue;

            let sMove = window.shipManager.movement.getLastCommitedMove(ship);
            if (!sMove || !sMove.position) continue;
            if (parseInt(sMove.speed, 10) !== 0) continue;                    //carrier stationary
            if (sMove.position.q !== lPos.q || sMove.position.r !== lPos.r) continue;  //same hex
            if (parseInt(sMove.heading, 10) !== lHeading) continue;          //matching heading

            let rails = ship.systems.filter(function (s) { return window.lcvRailFree(ship, s); });
            if (rails.length === 0) continue;
            out.push({ ship: ship, rails: rails });
        }
        return out;
    };

    // LCVs in $carrier's hex eligible to dock onto one of its free rails (the
    // carrier-side mirror of findEligibleLCVRailsForDock). Returns [lcv, ...].
    target.findEligibleLCVsForRecover = function (carrier: Ship) {
        let out: Ship[] = [];
        if (!carrier || carrier.flight) return out;
        if (!Array.isArray(carrier.systems)) return out;
        if (window.shipManager.isDestroyed(carrier)) return out;

        let freeRails = carrier.systems.filter(function (s) { return window.lcvRailFree(carrier, s); });
        if (freeRails.length === 0) return out;

        let cMove = window.shipManager.movement.getLastCommitedMove(carrier);
        if (!cMove || !cMove.position) return out;
        if (parseInt(cMove.speed, 10) !== 0) return out;     //carrier must be stationary
        let cPos = cMove.position;
        let cHeading = parseInt(cMove.heading, 10);

        for (const lcv of window.gamedata.ships || []) {
            if (!lcv || lcv.id === carrier.id) continue;
            if (lcv.flight) continue;
            if (String(lcv.hangarRequired || '').toLowerCase() !== 'lcvs') continue;
            if (window.shipManager.isDestroyed(lcv)) continue;
            if (!window.gamedata.isMyorMyTeamShip(lcv)) continue;

            let lMove = window.shipManager.movement.getLastCommitedMove(lcv);
            if (!lMove || !lMove.position) continue;
            if (lMove.position.q !== cPos.q || lMove.position.r !== cPos.r) continue;
            if (parseInt(lMove.heading, 10) !== cHeading) continue;
            if (window.lcvRemainingThrust(lcv) < 1) continue;
            out.push(lcv);
        }
        return out;
    };

    // The rail (and its carrier) that already has a queued dock order for $lcv this
    // turn, or null. Used so the dock/recover dialogs can pre-check the box and
    // un-declare an existing order. Walks every owned ship's LCV rails.
    target.lcvQueuedDockRail = function (lcv: Ship | null | undefined) {
        if (!lcv) return null;
        let lcvId = parseInt(lcv.id, 10);
        for (const ship of window.gamedata.ships || []) {
            if (!ship || !Array.isArray(ship.systems)) continue;
            for (const sys of items(ship.systems)) {
                if (!window.isLCVRailSystem(sys)) continue;
                if (!Array.isArray(sys.pendingLcvDockOrders)) continue;
                if (sys.pendingLcvDockOrders.some(function (o) { return parseInt(o.shipId, 10) === lcvId; })) {
                    return { carrier: ship, rail: sys };
                }
            }
        }
        return null;
    };

    // Remove any queued dock order for $lcv from every LCV rail (so unchecking the
    // dock box, or switching carriers, clears the stale order). Marks each touched
    // rail dirty so an emptied list is still submitted (cancel path).
    target.clearQueuedLcvDock = function (lcv: Ship | null | undefined) {
        if (!lcv) return;
        let lcvId = parseInt(lcv.id, 10);
        for (const ship of window.gamedata.ships || []) {
            if (!ship || !Array.isArray(ship.systems)) continue;
            ship.systems.forEach(function (sys: ShipSystem) {
                if (!window.isLCVRailSystem(sys)) return;
                if (!Array.isArray(sys.pendingLcvDockOrders)) return;
                let had = sys.pendingLcvDockOrders.some(function (o) { return parseInt(o.shipId, 10) === lcvId; });
                if (!had) return;
                sys.pendingLcvDockOrders = sys.pendingLcvDockOrders.filter(function (o) { return parseInt(o.shipId, 10) !== lcvId; });
                sys.pendingLcvDockOrdersDirty = true;
                if (typeof sys.refreshHangarTooltip === 'function') sys.refreshHangarTooltip();
            });
        }
    };

    // Human-readable label for an LCV rail, keyed by its ship LOCATION rather than a
    // flat index — e.g. "LCV Rail Forward 1", "LCV Rail Port". Mirrors the fighter
    // hangar location-labelling in confirm.js (Main/Front/Aft/Port/Stbd numbered
    // within a location group), but using the LCV terms the Deliverer et al. expect
    // (Forward/Aft/Port/Starboard) and the "LCV Rail <Location> N" shape. The trailing
    // N appears only when >1 rail shares the same location group. Used by every LCV
    // dock/launch/recover dialog so a rail reads the same everywhere.
    target.lcvRailLabel = function (carrier: Ship, rail: ShipSystem) {
        if (!carrier || !Array.isArray(carrier.systems) || !rail) return 'LCV Rail';

        //Collapse split-arc port/stbd codes (31/32 → 3, 41/42 → 4) so both halves of
        //a side count as one location group (matches the fighter helper).
        let groupOf = function (l: number | string) {
            l = parseInt(l, 10);
            if (l === 31 || l === 32) return 3;
            if (l === 41 || l === 42) return 4;
            return l;
        };
        let locName = function (l: number) {
            switch (groupOf(l)) {
                case 0:  return 'Main';
                case 1:  return 'Forward';
                case 2:  return 'Aft';
                case 3:  return 'Port';
                case 4:  return 'Starboard';
                default: return '';
            }
        };

        let loc = locName(rail.location);
        //Rails sharing this rail's location group, in encounter (construction) order.
        let siblings = carrier.systems.filter(function (s: ShipSystem) {
            return window.isLCVRailSystem(s) && groupOf(s.location) === groupOf(rail.location);
        });

        let base = loc ? ('LCV Rail ' + loc) : 'LCV Rail';
        if (siblings.length <= 1) return base;
        let idx = siblings.indexOf(rail);
        return base + ' ' + (idx + 1);
    };

    // ===================================================================== //
    // Docking Bay (WALKERS_OF_SIGMA_PLAN.md 3.14, Stage 16) — whole-SHIP     //
    // dock/launch helpers. The bay is a plain Hangar on this side (its       //
    // server $name is 'hangar', so the Mapmakers keep every fighter path)    //
    // that also docks Scribes / Pathfinders / Guideships by phpclass.        //
    // Mirrors HangarOps::canBayShipDock / canBayShipLaunch: the LCV-rail     //
    // conditions, one pool of boxes shared with the fighters, a launch rate  //
    // a ship pays in BOXES, and one craft type per turn.                     //
    // ===================================================================== //

    target.isDockingBaySystem = function (sys: ShipSystem) {
        return window.HangarShared.isDockingBaySys(sys);
    };

    // Boxes one ship costs - its unitSize, as a superheavy fighter's (D18).
    target.bayShipBoxes = function (ship: Ship) {
        return window.HangarShared.shipBoxesForUnitSize(ship ? ship.unitSize : 1);
    };

    // Box cost / class of a queued ship order. Orders queued here carry both; orders
    // hydrated from the server were sanitised down to {shipId}, so look those up.
    target.bayOrderBoxes = function (order: BayShipOrder | undefined) {
        if (!order) return 0;
        if (order.boxes != null) return parseInt(order.boxes, 10) || 0;
        let s = window.gamedata.getShip(order.shipId);
        return s ? window.bayShipBoxes(s) : 0;
    };
    target.bayOrderClass = function (order: BayShipOrder | undefined) {
        if (!order) return '';
        if (order.phpclass) return String(order.phpclass);
        let s = window.gamedata.getShip(order.shipId);
        return s ? String(s.phpclass) : '';
    };

    // A fresh queued order for $ship, carrying the client's own box projection.
    target.bayShipOrderFor = function (ship: Ship, withThrust?: boolean) {
        let o: BayShipOrder = { shipId: parseInt(ship.id, 10), boxes: window.bayShipBoxes(ship), phpclass: String(ship.phpclass) };
        if (withThrust) o.thrustLeft = window.lcvRemainingThrust(ship);
        return o;
    };

    // The ship class a queued order has claimed $bay for this turn, ignoring
    // $exceptShipId's own order (so re-editing it does not lock itself out).
    target.bayShipClassThisTurn = function (bay: ShipSystem, exceptShipId?: number | string | null) {
        let except = exceptShipId != null ? parseInt(exceptShipId, 10) : null;
        let lists = [bay.pendingBayShipDockOrders, bay.pendingBayShipLaunchOrders];
        for (const list of lists) {
            if (!Array.isArray(list)) continue;
            for (const order of list) {
                if (except !== null && parseInt(order.shipId, 10) === except) continue;
                return window.bayOrderClass(order);
            }
        }
        return null;
    };

    // Ships of $phpclass that may still launch or be recovered through $bay this turn, after every queued
    // ship order but $exceptShipId's - the per-class rate ("12 Mapmakers OR 2 Scribes OR 1 Pathfinder",
    // user 2026-09-11), launches and recoveries together. Mirrors HangarOps::bayShipRateLeft.
    target.bayShipRateLeft = function (bay: ShipSystem, phpclass: string, exceptShipId?: number | string | null) {
        let except = exceptShipId != null ? parseInt(exceptShipId, 10) : null;
        let rates = bay.shipLaunchRates || {};
        let used = 0;
        [bay.pendingBayShipDockOrders, bay.pendingBayShipLaunchOrders].forEach(function (list) {
            if (!Array.isArray(list)) return;
            list.forEach(function (o) {
                if (except === null || parseInt(o.shipId, 10) !== except) used++;
            });
        });
        return Math.max(0, (parseInt(rates[phpclass], 10) || 0) - used);
    };

    // Free boxes a SHIP could use: undamaged boxes, less the ships aboard or queued in
    // (bar $exceptShipId's own queued dock) and every fighter box. A queued LAUNCH frees
    // nothing - the server resolves docks first. Mirrors HangarOps::bayFreeBoxesForShips.
    target.bayFreeBoxesForShips = function (carrier: Ship, bay: ShipSystem, exceptShipId?: number | string | null) {
        let except = exceptShipId != null ? parseInt(exceptShipId, 10) : null;
        let netDamage = 0;
        if (Array.isArray(bay.damage)) {
            bay.damage.forEach(function (d: DamageEntry) { netDamage += Math.max(0, parseInt(d.damage || 0, 10) - parseInt(d.armour || 0, 10)); });
        }
        let free = Math.max(0, parseInt(bay.maxhealth, 10) - netDamage);
        if (Array.isArray(bay.shipsDocked)) bay.shipsDocked.forEach(function (e) { free -= parseInt(e.boxes || 0, 10); });
        [bay.pendingBayShipDockOrders, bay.pendingBayShipDeployStartOrders].forEach(function (list) {
            if (!Array.isArray(list)) return;
            list.forEach(function (o) {
                if (except !== null && parseInt(o.shipId, 10) === except) return;
                free -= window.bayOrderBoxes(o);
            });
        });
        free -= Math.ceil(window.hangarUsedBoxesOnBay(carrier, bay, false));
        return Math.max(0, free);
    };

    // Could $bay take $ship this turn, on its own? Class, damage, the type lock, rate and room.
    target.bayCanTakeShipNow = function (carrier: Ship, bay: ShipSystem, ship: Ship) {
        if (!window.HangarShared.bayDocksShipClass(bay, ship)) return false;
        if (window.shipManager.systems.isDestroyed(carrier, bay)) return false;
        if (window.HangarShared.bayClaimedByFighters(bay)) return false;   //one craft type per turn
        let claimed = window.bayShipClassThisTurn(bay, ship.id);
        if (claimed && claimed !== String(ship.phpclass)) return false;
        if (window.bayShipRateLeft(bay, String(ship.phpclass), ship.id) < 1) return false;
        return window.bayFreeBoxesForShips(carrier, bay, ship.id) >= window.bayShipBoxes(ship);
    };

    // Is $ship a class some Docking Bay in this game lists at all? The menu's cheap gate:
    // only a hull with unitSize < 1 can be one, so every other ship stops at the first test.
    target.isShipDockableInSomeBay = function (ship: Ship) {
        if (!ship || ship.flight || ship.mine) return false;
        if (!(parseFloat(ship.unitSize) < 1)) return false;
        for (const carrier of window.gamedata.ships || []) {
            if (!carrier || carrier.flight || !Array.isArray(carrier.systems)) continue;
            for (let i = 0; i < carrier.systems.length; i++) {
                if (window.HangarShared.bayDocksShipClass(getSystemAt(carrier, i), ship)) return true;
            }
        }
        return false;
    };

    // Friendly carriers $ship could dock into right now, on the LCV-rail conditions (carrier at
    // speed 0, same hex, same heading, the ship with thrust to spare). [{ ship: carrier, bays }].
    target.findEligibleBaysForShipDock = function (ship: Ship) {
        let out: { ship: Ship; bays: ShipSystem[] }[] = [];
        if (!ship || ship.flight || ship.mine) return out;
        if (window.shipManager.isDestroyed(ship)) return out;
        let move = window.shipManager.movement.getLastCommitedMove(ship);
        if (!move || !move.position) return out;
        if (window.lcvRemainingThrust(ship) < 1) return out;

        for (const carrier of window.gamedata.ships || []) {
            if (!carrier || carrier.id === ship.id || carrier.flight) continue;
            if (!Array.isArray(carrier.systems)) continue;
            if (window.shipManager.isDestroyed(carrier)) continue;
            if (!window.gamedata.isMyorMyTeamShip(carrier)) continue;
            let cMove = window.shipManager.movement.getLastCommitedMove(carrier);
            if (!cMove || !cMove.position) continue;
            if (parseInt(cMove.speed, 10) !== 0) continue;
            if (cMove.position.q !== move.position.q || cMove.position.r !== move.position.r) continue;
            if (parseInt(cMove.heading, 10) !== parseInt(move.heading, 10)) continue;
            let bays = carrier.systems.filter(function (bay) { return window.bayCanTakeShipNow(carrier, bay, ship); });
            if (bays.length > 0) out.push({ ship: carrier, bays: bays });
        }
        return out;
    };

    // The carrier-side mirror: ships in $carrier's hex that meet the conditions for one of its
    // bays. Room and rate are left to the dialog, which prices every checked row together.
    target.findEligibleBayShipsForRecover = function (carrier: Ship) {
        let out: { ship: Ship; bay: ShipSystem }[] = [];
        if (!carrier || carrier.flight || !Array.isArray(carrier.systems)) return out;
        if (window.shipManager.isDestroyed(carrier)) return out;
        let bays = carrier.systems.filter(function (s) {
            return window.isDockingBaySystem(s) && !window.shipManager.systems.isDestroyed(carrier, s);
        });
        if (bays.length === 0) return out;
        let cMove = window.shipManager.movement.getLastCommitedMove(carrier);
        if (!cMove || !cMove.position || parseInt(cMove.speed, 10) !== 0) return out;

        for (const s of window.gamedata.ships || []) {
            if (!s || s.id === carrier.id || s.flight || s.mine) continue;
            if (window.shipManager.isDestroyed(s)) continue;
            if (!window.gamedata.isMyorMyTeamShip(s)) continue;
            let move = window.shipManager.movement.getLastCommitedMove(s);
            if (!move || !move.position) continue;
            if (move.position.q !== cMove.position.q || move.position.r !== cMove.position.r) continue;
            if (parseInt(move.heading, 10) !== parseInt(cMove.heading, 10)) continue;
            if (window.lcvRemainingThrust(s) < 1) continue;
            let bay = bays.filter(function (b) { return window.HangarShared.bayDocksShipClass(b, s); })[0];
            if (bay) out.push({ ship: s, bay: bay });
        }
        return out;
    };

    // The bay (and carrier) holding a queued dock order for $ship this turn, or null.
    target.bayQueuedDock = function (ship: Ship) {
        if (!ship) return null;
        let shipId = parseInt(ship.id, 10);
        for (const carrier of window.gamedata.ships || []) {
            if (!carrier || !Array.isArray(carrier.systems)) continue;
            for (const bay of items(carrier.systems)) {
                if (!window.isDockingBaySystem(bay) || !Array.isArray(bay.pendingBayShipDockOrders)) continue;
                if (bay.pendingBayShipDockOrders.some(function (o) { return parseInt(o.shipId, 10) === shipId; })) {
                    return { carrier: carrier, bay: bay };
                }
            }
        }
        return null;
    };

    // Remove any queued dock order for $ship from every bay, dirtying each one touched so an
    // emptied list is still submitted (the cancel path).
    target.clearQueuedBayShipDock = function (ship: Ship) {
        if (!ship) return;
        let shipId = parseInt(ship.id, 10);
        for (const carrier of window.gamedata.ships || []) {
            if (!carrier || !Array.isArray(carrier.systems)) continue;
            carrier.systems.forEach(function (bay) {
                if (!window.isDockingBaySystem(bay) || !Array.isArray(bay.pendingBayShipDockOrders)) return;
                let before = bay.pendingBayShipDockOrders.length;
                bay.pendingBayShipDockOrders = bay.pendingBayShipDockOrders.filter(function (o) { return parseInt(o.shipId, 10) !== shipId; });
                if (bay.pendingBayShipDockOrders.length === before) return;
                bay.pendingBayShipDockOrdersDirty = true;
                if (typeof bay.refreshHangarTooltip === 'function') bay.refreshHangarTooltip();
            });
        }
    };

    // Committed ships in $bay that may launch this turn. Never out the turn they came in,
    // unless they STARTED the battle aboard (a Deployment dock, flagged `deploy`).
    // ⚠️ Only a queued fighter RECOVERY locks them out here. Fighters queued to LAUNCH from the bay are
    // the launch dialog's own rows, which it rewrites on OK - it lists both and greys whichever type the
    // player has not picked (confirm.hangarLaunchNoSplit), so dropping the ships here would leave no way
    // to switch back to them without cancelling the fighters from another dialog first.
    target.bayLaunchableShips = function (carrier: Ship, bay: ShipSystem) {
        if (!window.isDockingBaySystem(bay) || !Array.isArray(bay.shipsDocked)) return [];
        if (window.shipManager.systems.isDestroyed(carrier, bay)) return [];
        if (Array.isArray(bay.pendingDockOrders)
            && bay.pendingDockOrders.some(function (o) { return parseInt((o && o.count) || 0, 10) > 0; })) return [];
        // Stage 19: nothing is refused by class any more. A two-turn class launches through the ride
        // (it leaves the bay this turn and separates at the end of the next), which is a slower launch,
        // not an ineligible one.
        return bay.shipsDocked.filter(function (e) {
            if (!e) return false;
            return parseInt(e.dockTurn, 10) < window.gamedata.turn || !!e.deploy;
        });
    };

    target.hasLaunchableBayShip = function (carrier: Ship) {
        if (!carrier || !Array.isArray(carrier.systems)) return false;
        return carrier.systems.some(function (s) { return window.bayLaunchableShips(carrier, s).length > 0; });
    };
}
