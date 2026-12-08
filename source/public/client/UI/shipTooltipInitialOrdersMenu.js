"use strict";

window.ShipTooltipInitialOrdersMenu = function () {

    function ShipTooltipInitialOrdersMenu(selectedShip, targetedShip, turn, hexagon) {
        ShipTooltipMenu.call(this, selectedShip, targetedShip, turn);
        this.hexagon = hexagon;
    }

    ShipTooltipInitialOrdersMenu.prototype = Object.create(ShipTooltipMenu.prototype);

    /* ⭐⭐ THE EW ALLOCATION BUTTONS ARE A NAMED SUBSET, because Stage 10B reuses them VERBATIM in
       the Pre-Firing and Firing menus (WALKERS_OF_SIGMA_PLAN.md 3.8). An EW Detector lets a fleet
       hold a point back from Initial Orders and spend it at the end of Movement, and "spend it"
       means exactly these buttons - so the alternative was a second copy of twenty entries and
       their fifteen condition helpers in shipTooltipFireMenu.js, which would rot the first time
       one of them changed.

       ⚠️ THE SUBSET STOPS BEFORE removeAllEW, and that omission is deliberate rather than tidy:
       "Remove All EW" clears the whole turn, Initial Orders allocations included, and those are
       committed rows the late window cannot un-write (EW::diffLateEw takes positive deltas only).
       ew.removeEW refuses outside phase 1 for the same reason; leaving the button out of the late
       menu is what stops the player finding a control that silently does nothing.

       ⚠️ Every entry below reads this.selectedShip / this.targetedShip and nothing else off the
       menu, which is what makes them portable - ShipTooltipFireMenu has both. None touches
       this.hexagon, which only this class carries.

       ⚠️ NO EXTRA PHASE CONDITION IS ADDED TO THESE ENTRIES. The gate is one test at the MENU
       level (ShipTooltipFireMenu.getAllButtons), because these objects are SHARED between the two
       menus - pushing a condition into them here would push it into Initial Orders too. */
    ShipTooltipInitialOrdersMenu.ewButtons = [
        { className: "addCCEW", group: "CCEW", role: "add", condition: [isSelf, notFlight, notMine, sourceEwNotSuspended], action: addCCEW, info: "Add CCEW (right-click: max)", supportsMaxClick: true },
        { className: "removeCCEW", group: "CCEW", role: "remove", condition: [isSelf, notFlight, notMine, sourceEwNotSuspended], action: removeCCEW, info: "Remove CCEW (right-click: clear)", supportsMaxClick: true },
        /* ⭐ WALKERS OF SIGMA-957 (WALKERS_OF_SIGMA_PLAN.md 3.11, Stage 12): sourceCanAllocateOEW
           is sourceNotFlight PLUS the one flight class that has an EW pool. These are the only
           two entries in the array that relax for a flight; DIST/SOEW/SDEW/BDEW/Detect Stealth
           are ELINT functions and stay ship-only. */
        { className: "addOEW", group: "OEW", role: "add", condition: [isTargetable, notSelf, isEnemyEW, sourceCanAllocateOEW, sourceEwNotSuspended, targetEwNotSuspended], action: getAddOEW('OEW'), info: "Add OEW (right-click: max)", supportsMaxClick: true },
        { className: "removeOEW", group: "OEW", role: "remove", condition: [isTargetable,notSelf, isEnemyEW, sourceCanAllocateOEW, sourceEwNotSuspended, targetEwNotSuspended], action: getRemoveOEW('OEW'), info: "Remove OEW (right-click: clear)", supportsMaxClick: true },
        { className: "addMDEW", group: "Detect Mines", role: "add", condition: [isSelf, enemyMines, sourceEwNotSuspended], action: addMDEW, info: "Add Mine Detection (right-click: max)", supportsMaxClick: true },
        { className: "removeMDEW", group: "Detect Mines", role: "remove", condition: [isSelf, enemyMines, sourceEwNotSuspended], action: removeMDEW, info: "Remove Mine Detection (right-click: clear)", supportsMaxClick: true },
        { className: "addDIST", group: "DIST", role: "add", condition: [isTargetable,notSelf, isEnemyEW, isElint, notFlight, notMine, isInElintDistance(30), doesNotHaveBDEW, advSensorsCheck, sourceEwNotSuspended, targetEwNotSuspended], action: getAddOEW('DIST'), info: "Add DIST (right-click: max)", supportsMaxClick: true },
        { className: "removeDIST", group: "DIST", role: "remove", condition: [isTargetable,notSelf, isEnemyEW, isElint, notFlight, isInElintDistance(30), doesNotHaveBDEW, advSensorsCheck, hasDIST, sourceEwNotSuspended, targetEwNotSuspended], action: getRemoveOEW('DIST'), info: "Remove DIST (right-click: clear)", supportsMaxClick: true },
        //Jamming: ELINT disrupts a remote-controlled fighter flight's command link (Orieni Hunter-Killers). Target IS a flight, so no notFlight gate.
        { className: "addJAM", group: "JAM", role: "add", condition: [isTargetable,notSelf, isEnemyEW, isElint, sourceNotFlight, targetIsRemoteControl, isInElintDistance(30), doesNotHaveBDEW, advSensorsCheck, sourceEwNotSuspended, targetEwNotSuspended], action: getAddOEW('JAM'), info: "Add Jamming (right-click: max)", supportsMaxClick: true },
        { className: "removeJAM", group: "JAM", role: "remove", condition: [isTargetable,notSelf, isElint, sourceNotFlight, targetIsRemoteControl, isInElintDistance(30), doesNotHaveBDEW, advSensorsCheck, hasJAM, sourceEwNotSuspended, targetEwNotSuspended], action: getRemoveOEW('JAM'), info: "Remove Jamming (right-click: clear)", supportsMaxClick: true },
        { className: "addSOEW", group: "SOEW", role: "add", condition: [isTargetable,isFriendly, isElint, notFlight, notMine, notSelf, isInElintDistance(30), doesNotHaveBDEW, sourceEwNotSuspended, targetEwNotSuspended], action: getAddOEW('SOEW'), info: "Add SOEW", supportsMaxClick: true },
        { className: "removeSOEW", group: "SOEW", role: "remove", condition: [isTargetable,isFriendly, isElint, notFlight, notSelf, isInElintDistance(30), doesNotHaveBDEW, hasSOEW, sourceEwNotSuspended, targetEwNotSuspended], action: getRemoveOEW('SOEW'), info: "Remove SOEW (right-click: clear)", supportsMaxClick: true },
        { className: "addSDEW", group: "SDEW", role: "add", condition: [isTargetable,isFriendly, isElint, notFlight, notSelf, isInElintDistance(50), /* SDEW reaches 50 (EW::getSupportedDEW) */ doesNotHaveBDEW, sourceEwNotSuspended, targetEwNotSuspended], action: getAddOEW('SDEW'), info: "Add SDEW (right-click: max)", supportsMaxClick: true },
        { className: "removeSDEW", group: "SDEW", role: "remove", condition: [isTargetable,isFriendly, isElint, notFlight, notSelf, isInElintDistance(50), doesNotHaveBDEW, hasSDEW, sourceEwNotSuspended, targetEwNotSuspended], action: getRemoveOEW('SDEW'), info: "Remove SDEW (right-click: clear)", supportsMaxClick: true },
        { className: "addBDEW", group: "BDEW", role: "add", condition: [isSelf, isElint, notFlight, doesNotHaveOtherElintEWThanBDEW, sourceEwNotSuspended], action: addBDEW, info: "Add BDEW (right-click: max)", supportsMaxClick: true },
        { className: "removeBDEW", group: "BDEW", role: "remove", condition: [isSelf, isElint, notFlight, doesNotHaveOtherElintEWThanBDEW, sourceEwNotSuspended], action: removeBDEW, info: "Remove BDEW (right-click: clear)", supportsMaxClick: true },
        { className: "addDetectSEW", group: "Detect Stealth", role: "add", condition: [isSelf, isElint, notFlight, doesNotHaveBDEW, enemyStealth, sourceEwNotSuspended], action: addDetectSEW, info: "Add Detect Stealth (right-click: max)", supportsMaxClick: true },
        { className: "removeDetectSEW", group: "Detect Stealth", role: "remove", condition: [isSelf, isElint, notFlight, doesNotHaveBDEW, enemyStealth, sourceEwNotSuspended], action: removeDetectSEW, info: "Remove Detect Stealth (right-click: clear)", supportsMaxClick: true },
    ];

    ShipTooltipInitialOrdersMenu.buttons = ShipTooltipInitialOrdersMenu.ewButtons.concat([
        { className: "removeAllEW", kind: "clear", label: "Clear EW", condition: [isSelf, notFlight, notMine, sourceEwNotSuspended, hasEwToClear], action: removeAllEW, info: "Remove All EW" },
        /* ⭐ TRIAD (TRIAD_ADVANCED_FEATURES_PLAN.md §3, §4) - two per-turn choices made from the ship's own
           tooltip. Deliberately NOT in ewButtons: that subset is reused verbatim in the late-EW window,
           and both of these belong to Initial Orders alone. Every predicate below fails closed on a null
           selection, so a tooltip opened with nothing selected never offers them. */
        { className: "designateJealousElint", label: "ELINT", condition: [isSelf, canDesignateJealousElint], action: designateJealousElint, info: jealousElintInfo },
        { className: "standDownJealousElint", label: "Stand down", condition: [isSelf, isDesignatedJealousElint], action: standDownJealousElint, info: "Remove ELINT (clears ELINT EW)" },
        { className: "setCommandNode", label: "Command node", condition: [isSelf, canNominateCommandNode], action: setCommandNode, info: "Select Command Node" },
        { className: "cancelCommandNode", label: "Cancel node", condition: [isSelf, isCommandNode], action: cancelCommandNode, info: "Remove Command Node" },
        { className: "swapInitiative", label: "Swap ini", condition: [notSelf, canSwapInitiativeWithTarget], action: swapInitiative, info: "Swap Initiative" },
        { className: "cancelSwapInitiative", label: "Cancel swap", condition: [notSelf, isSwappingInitiativeWithTarget], action: cancelSwapInitiative, info: "Cancel Initiative swap" },
        /* FIGHTER MISSIONS (FIGHTER_MISSIONS_PLAN.md §3.10) - an Initial Orders choice, like the Triad's, so not in
           ewButtons either. The predicate fails closed on a null selection. */
        { className: "fighterMission", label: "Mission", condition: [isSelf, canChooseFighterMission], action: openFighterMissionPicker, info: fighterMissionInfo },
        /* OFFICERS_PLAN.md Stage 35 - an Expert Analyst's scan: on a unit of another team his selected ship holds OEW on, within 30 hexes, a
           dropdown of his scans (AnalystPicker). An Initial Orders choice, so not in ewButtons. Fails closed on a null selection. */
        { className: "analystScan", label: "Scan", condition: [notSelf, canAnalyse], action: openAnalystPicker, info: analystInfo },
        /* OFFICERS_PLAN.md Stage 36 - an Expert Electrician's split of the power his flight's switched-off weapons give this turn: on his own flight, a
           yellow menu of - / + for its offensive bonus and its thrust (ElectricianPicker). An Initial Orders choice, so not in ewButtons. Fails closed
           on a null selection. */
        { className: "electricianShunt", label: "Shunt", condition: [isSelf, canElectrify], action: openElectricianPicker, info: electricianInfo },
        /* OFFICERS_PLAN.md Stage 37 - a Lucky Captain's Initial Orders feat (EW Last, Disengage, Best Initiative): on his own ship, his menu
           (LuckyPicker; the Firing-phase menu offers the same button for his Firing-phase feats). A pair, as the War Leader's below: grey while no
           feat is picked, his green with a glow once one is. Not in ewButtons. Fails closed on a null selection. */
        { className: "luckyCaptain", label: "Lucky feat", condition: [isSelf, canLucky, noLuckyPick], action: openLuckyPicker, info: luckyInfo },
        { className: "luckyCaptainOn", label: "Lucky feat", condition: [isSelf, canLucky, hasLuckyPick], action: openLuckyPicker, info: luckyInfo },
        /* OFFICERS_PLAN.md Stage 34 - an Expert War Leader's Taunt or Anticipate (user request 2026-11-01 - it was his C&C's React menu): on his own
           ship, his menu (WarLeaderPicker). Two entries for one button, as the Triad's pairs above: grey while no order is given, his yellow with a
           glow once one is, its line naming it. Not in ewButtons. Fails closed on a null selection. */
        { className: "warLeaderOrder", label: "War Leader", condition: [isSelf, canWarLeaderOrder, noWarLeaderOrder], action: openWarLeaderPicker, info: warLeaderInfo },
        { className: "warLeaderOrderOn", label: "War Leader", condition: [isSelf, canWarLeaderOrder, hasWarLeaderOrder], action: openWarLeaderPicker, info: warLeaderInfo },
        { className: "targetWeapons", kind: "primary", condition: [isEnemy, hasShipWeaponsSelected], action: targetWeapons, info: "Target selected weapons on ship" },
        { className: "targetWeaponsHex", kind: "hex", label: "Target hex", condition: [hasOrderSource, hasHexWeaponsSelected], action: targetHexagon, info: "Target selected weapons on hexagon" },
        { className: "targetSuppWeapons", kind: "primary", label: "Target support weapons", condition: [isFriendly, hasShipWeaponsSelected, FFWeaponSelected, notSelf], action: targetWeapons, info: "Target support weapons" },//30 June 2024 - DK - Added for Ally targeting.
        { className: "removeMultiOrder", label: "Remove order", condition: [hasOrderSource, hasShipWeaponsSelected, hasSplitWeaponFiringOrder], action: removeFiringOrderMulti, info: "Remove a Firing Order" },
        /* ⭐ JUMP_GATES_PLAN.md Stage 3 - SIGNALLING A FIXED JUMP GATE, and these two are the ONLY
           entries in this array whose subject is a unit the player does not own.

           A gate is contested terrain: ANY player may signal ANY gate, including one the enemy
           bought (plan section 2.4 - there is no owner priority). Clicking a terrain gate in Initial
           Orders already lands on InitialPhaseStrategy.targetShip and builds this menu, so the
           button is an entry in an existing array and gamedata.isMyShip needs no exception at all -
           the real structural work was the SUBMIT PATH, on both sides (plan section 3.1).

           NO SHIP NEEDS TO BE SELECTED. Which of my units is within range is never chosen and never
           matters, so every condition below reads the TARGETED ship (the gate) and none of them
           touches this.selectedShip - which is routinely null here. */
        { className: "signalJumpGate", label: "Signal gate", condition: [isJumpGate, canSignalGate, noGateSignalYet], action: signalJumpGate, info: "Signal Jump Gate for Departure" },
        /* ⭐⭐ REINFORCEMENTS_PLAN.md STAGE 8 - THE OTHER DIRECTION, AND IT IS A SECOND BUTTON
           RATHER THAN A TOGGLE INSIDE THE PANEL. A gate holds ONE jump point and it is one-way
           (plan section 2.6), so signalling for departure and signalling for arrival are two
           different orders for the same charge - and the arrival one is meaningless unless the
           player has something in hyperspace, which is a condition a button can simply not meet.
           A toggle would have to sit there greyed out on every gate in every game without the
           reinforcements rule; this way the feature is invisible until it applies, which is the
           same shape the two mutually-exclusive buttons above already have. */
        { className: "signalJumpGateArrival", label: "Arrival", condition: [isJumpGate, canSignalGateForArrival, noGateSignalYet], action: signalJumpGateForArrival, info: "Signal Gate for Arrival" },
        { className: "cancelJumpGateSignal", label: "Cancel signal", condition: [isJumpGate, hasGateSignal], action: cancelJumpGateSignal, info: "Cancel Gate Signal" }
    ]);


    ShipTooltipInitialOrdersMenu.prototype.getAllButtons = function () {
        return ShipTooltipInitialOrdersMenu.buttons.concat(ShipTooltipMenu.prototype.getAllButtons.call(this));
    };

    /* ⭐ IS THERE A UNIT TO ISSUE THIS ORDER *FROM*? (user report 2026-08-29.)

       this.selectedShip is ROUTINELY null in this phase - the two jump gate buttons below are
       built on exactly that, and a player whose whole fleet is still in hyperspace has nothing
       the auto-select could pick - and InitialPhaseStrategy.targetShip now deliberately passes
       null for a selected unit that is not on the board yet. Every EW entry above already fails
       closed on a null source through isSelf/isEnemyEW/isElint/isFriendly, but the two hex/split
       entries asked only about the WEAPON SELECTION, so they would have offered a button whose
       action calls weaponManager with a null shooter. */
    function hasOrderSource() {
        return !!this.selectedShip;
    }

    function hasShipWeaponsSelected() {
        return gamedata.selectedSystems.some(function (system) {
            //return system instanceof Weapon && system.targetsShips === true;
            return system instanceof Weapon && system.hextarget !== true;
        });
    }

    function hasSplitWeaponFiringOrder() {
        return gamedata.selectedSystems.some(function (system) {
            return system instanceof Weapon && system.canSplitShots && weaponManager.hasTargetedThisShip(this.targetedShip, system);
        }.bind(this)); // Bind `this` to the callback
    }

    function hasHexWeaponsSelected() {
        return gamedata.selectedSystems.some(function (system) {
            //return system instanceof Weapon && system.targetsShips === false;
            return system instanceof Weapon && system.hextarget === true;
        });
    }

    function targetWeapons() {
        weaponManager.targetShip(this.selectedShip, this.targetedShip);
    }

    function targetHexagon() {
        weaponManager.targetHex(this.selectedShip, this.hexagon);
    }

    function removeFiringOrderMulti() {
        // Loop through selected systems and check for systems that have canSplitShots set to true
        gamedata.selectedSystems.forEach(function (system) {
            if (system.canSplitShots) {
                // Call weaponManager.removeFiringOrderMulti for each system that meets the condition
                weaponManager.removeFiringOrderMulti(this.selectedShip, system, this.targetedShip, true);
            }
        }, this); // Make sure to bind `this` so that `this.selectedShip` is correct
    }

    function FFWeaponSelected() {
        if (gamedata.rules && gamedata.rules.friendlyFire === 1) return true; //To let ballistics target

        return gamedata.selectedSystems.some(system => {
            return system.canTargetAllies === true || system.canTargetAll === true;
        });
    }

    /* Stage 12 (3.11): the max-click loops below spend until the POOL THIS TYPE COMES OUT OF is
       empty, which on a Mapmaker is not the same pool for OEW as it is for mine detection.
       ew.getEwLeftFor answers with getEWLeft() for every other unit in the game, so the two
       loops are unchanged everywhere else. */
    function addSelfEW(ewType, isMaxClick) {
        do {
            var entry = ew.getEntryByTargetAndType(this.selectedShip, null, ewType, this.turn);
            var before = ew.getEwLeftFor(this.selectedShip, ewType);
            if (!entry) {
                ew.assignEW(this.selectedShip, ewType);
            } else {
                ew.assignEW(this.selectedShip, entry);
            }
            if (!isMaxClick) return;
            if (ew.getEwLeftFor(this.selectedShip, ewType) >= before) return;
        } while (ew.getEwLeftFor(this.selectedShip, ewType) > 0);
    }

    function removeSelfEW(ewType, isMaxClick) {
        do {
            var entry = ew.getEntryByTargetAndType(this.selectedShip, null, ewType, this.turn);
            if (!entry) return;
            ew.deassignEW(this.selectedShip, entry);
        } while (isMaxClick);
    }

    function addCCEW(isMaxClick) { addSelfEW.call(this, "CCEW", isMaxClick); }
    function removeCCEW(isMaxClick) { removeSelfEW.call(this, "CCEW", isMaxClick); }
    function addMDEW(isMaxClick) { addSelfEW.call(this, "Detect Mines", isMaxClick); }
    function removeMDEW(isMaxClick) { removeSelfEW.call(this, "Detect Mines", isMaxClick); }
    function addBDEW(isMaxClick) { addSelfEW.call(this, "BDEW", isMaxClick); }
    function removeBDEW(isMaxClick) { removeSelfEW.call(this, "BDEW", isMaxClick); }
    function addDetectSEW(isMaxClick) { addSelfEW.call(this, "Detect Stealth", isMaxClick); }
    function removeDetectSEW(isMaxClick) { removeSelfEW.call(this, "Detect Stealth", isMaxClick); }

    function removeAllEW() {
        ew.removeEW(this.selectedShip);
    }

    function getAddOEW(type) {
        return function (isMaxClick) {
            addOEW.call(this, type, isMaxClick);
        };
    }

    function addOEW(type, isMaxClick) {
        if (!type) {
            type = "OEW";
        }

        //the target rides along for a Kirishiac ELINT module ship, whose module points pay for OEW only in arc
        do {
            var entry = ew.getEntryByTargetAndType(this.selectedShip, this.targetedShip, type, this.turn);
            var before = ew.getEwLeftFor(this.selectedShip, type, this.targetedShip);
            if (!entry) {
                ew.AssignOEW(this.selectedShip, this.targetedShip, type);
            } else {
                ew.assignEW(this.selectedShip, entry);
            }
            if (!isMaxClick) return;
            if (ew.getEwLeftFor(this.selectedShip, type, this.targetedShip) >= before) return;
        } while (ew.getEwLeftFor(this.selectedShip, type, this.targetedShip) > 0);
    }

    function getRemoveOEW(type) {
        return function (isMaxClick) {
            removeOEW.call(this, type, isMaxClick);
        };
    }

    function removeOEW(type, isMaxClick) {
        if (!type) {
            type = "OEW";
        }

        do {
            var entry = ew.getEntryByTargetAndType(this.selectedShip, this.targetedShip, type, this.turn);
            if (!entry) return;
            ew.deassignEW(this.selectedShip, entry);
        } while (isMaxClick);
    }

    /* ---- JUMP_GATES_PLAN.md Stage 3: the fixed jump gate signal. See the button entries above.
       All four read this.targetedShip - the gate - and never this.selectedShip. */
    function isJumpGate() {
        return gamedata.isJumpGate(this.targetedShip);
    }

    //Phase, charge, open vortex, engine health AND "I have a unit within the gate's signal range"
    //- the client mirror of Firing::getGateSignalBlock. No line-of-sight test, deliberately.
    function canSignalGate() {
        return gamedata.canSignalJumpGate(this.targetedShip);
    }

    function hasGateSignal() {
        return !!weaponManager.getGateSignalOrder(this.targetedShip);
    }

    //A standing claim does not stop the gate being signallable, so the two buttons need this to be
    //mutually exclusive - otherwise both show and the player can declare twice.
    function noGateSignalYet() {
        return !weaponManager.getGateSignalOrder(this.targetedShip);
    }

    function signalJumpGate() {
        weaponManager.queueGateSignalOrder(this.targetedShip);
    }

    /* REINFORCEMENTS_PLAN.md STAGE 8 - everything canSignalGate needs, plus the reinforcements rule
       being on in this game. The client mirror of the one extra rule Firing::getGateSignalBlock
       applies to a 'gateexit' claim; gamedata owns the predicate so the two buttons cannot drift.

       ⭐ IT NO LONGER ASKS WHAT IS IN HYPERSPACE (user ruling 2026-09-02): a gate exit stands for
       its whole programmed hold and anybody may ride it, so this button is offered to a player with
       nothing of their own waiting. See gamedata.canSignalJumpGateForArrival for the reasoning. */
    function canSignalGateForArrival() {
        return gamedata.canSignalJumpGateForArrival(this.targetedShip);
    }

    //Same panel, blue livery, and the manifest dialog opens on Signal - see
    //weaponManager.createGateSignalOrder.
    function signalJumpGateForArrival() {
        weaponManager.queueGateSignalOrder(this.targetedShip, true);
    }

    /* Withdraw the claim - and TOGGLE THE BUTTON BACK, which is the point of the redraw.

       The two gate buttons are mutually exclusive on hasGateSignal/noGateSignalYet, so the moment
       the order is gone the OTHER one is the correct button - but nothing re-evaluates a menu's
       conditions on its own. The tooltip SURVIVES this click (it swallows mousedown/mouseup, which
       is why the click-away discard never fires on its own buttons), so without this the player is
       left looking at a Cancel button for an order that no longer exists until they click the gate
       again. ShipTooltip.update() with no arguments re-runs every condition and rebuilds the row;
       passing no selectedShip is deliberate, since a gate signal routinely has none (section 2.1).

       currentInfo is set by hand because the pointer does not MOVE across the swap, so no mouseover
       fires on the replacement button and the info line would otherwise still read "Cancel Gate
       Signal" underneath a Signal button. It is only claimed when the signal button is actually
       going to be there - canSignalGate can have gone false in the meantime. */
    function cancelJumpGateSignal() {
        weaponManager.removeGateSignalOrder(this.targetedShip);

        if (this.shipTooltip) {
            this.currentInfo = canSignalGate.call(this) ? "Signal Jump Gate" : "";
            this.shipTooltip.update();
        }
    }

    /* ---- TRIAD (TRIAD_ADVANCED_FEATURES_PLAN.md §3, §4). The rules live on ElintScanner and CnC
       (baseSystems.js); these only ask and act. Every action redraws the tooltip, for the reason
       cancelJumpGateSignal gives: a button that has just done its job must turn into its opposite (and
       designating ELINT brings the ELINT EW buttons in), and nothing re-runs a menu's conditions on its
       own. currentInfo is cleared because the pointer does not move across the swap. */
    function redrawAfterTriadChoice() {
        if (this.shipTooltip) {
            this.currentInfo = "";
            this.shipTooltip.update();
        }
    }

    function canDesignateJealousElint() {
        return typeof ElintScanner !== 'undefined' && ElintScanner.canDesignateJealous(this.selectedShip);
    }

    function isDesignatedJealousElint() {
        return gamedata.gamephase == 1 && !gamedata.waiting
            && typeof ElintScanner !== 'undefined' && ElintScanner.isDesignatedJealous(this.selectedShip);
    }

    //The hover line says how much of the fleet's quota is already spoken for.
    function jealousElintInfo() {
        var used = ElintScanner.countJealousDesignated(this.selectedShip);
        var quota = ElintScanner.getJealousQuota(this.selectedShip);
        return "Act as ELINT this turn (" + used + "/" + quota + " designated)";
    }

    function designateJealousElint() {
        ElintScanner.designateJealous(this.selectedShip);
        redrawAfterTriadChoice.call(this);
    }

    function standDownJealousElint() {
        ElintScanner.standDownJealous(this.selectedShip);
        redrawAfterTriadChoice.call(this);
    }

    function canNominateCommandNode() {
        return typeof CnC !== 'undefined' && CnC.canNominate(this.selectedShip) && !CnC.isCommandNode(this.selectedShip);
    }

    //⚠️ the null test first: gamedata.isMyShip(null) throws, and one throwing condition takes the whole
    //tooltip down with it (see isEnemyEW).
    function isCommandNode() {
        return !!this.selectedShip && typeof CnC !== 'undefined' && CnC.canEditCommandNode()
            && gamedata.isMyShip(this.selectedShip) && CnC.isCommandNode(this.selectedShip);
    }

    function canSwapInitiativeWithTarget() {
        return typeof CnC !== 'undefined' && CnC.canSwapWith(this.selectedShip, this.targetedShip)
            && !CnC.isSwappingWith(this.selectedShip, this.targetedShip);
    }

    function isSwappingInitiativeWithTarget() {
        return !!this.selectedShip && typeof CnC !== 'undefined' && CnC.canEditCommandNode()
            && gamedata.isMyShip(this.selectedShip) && CnC.isSwappingWith(this.selectedShip, this.targetedShip);
    }

    function setCommandNode() {
        CnC.nominate(this.selectedShip);
        redrawAfterTriadChoice.call(this);
    }

    function cancelCommandNode() {
        CnC.withdraw(this.selectedShip);
        redrawAfterTriadChoice.call(this);
    }

    function swapInitiative() {
        CnC.setSwap(this.selectedShip, this.targetedShip);
        redrawAfterTriadChoice.call(this);
    }

    function cancelSwapInitiative() {
        CnC.clearSwap(this.selectedShip);
        redrawAfterTriadChoice.call(this);
    }

    /* ---- FIGHTER MISSIONS (FIGHTER_MISSIONS_PLAN.md §3.10). The rules live in fighterMissions.js; the dropdown in
       UI/fighterMissionPicker.js. ⚠️ The null test first - one throwing condition takes the whole tooltip down. */
    function canChooseFighterMission() {
        return !!this.selectedShip && !!window.fighterMissions && fighterMissions.canChoose(this.selectedShip);
    }

    function fighterMissionInfo() {
        return fighterMissions.buttonInfo(this.selectedShip);
    }

    //Anchored to the clicked button (shipTooltipMenu passes the click event); the tooltip redraws after a choice so
    //its status line shows the pending pick.
    function openFighterMissionPicker(isMaxClick, event) {
        var menu = this;
        var anchor = (event && event.currentTarget) ? event.currentTarget : null;
        if (!window.FighterMissionPicker) return;
        FighterMissionPicker.open(this.selectedShip, anchor, function () {
            redrawAfterTriadChoice.call(menu);
        });
    }

    function canAnalyse() {
        return !!this.selectedShip && !!window.officers && officers.canAnalyse(this.selectedShip, this.targetedShip);
    }

    function analystInfo() {
        return officers.analystButtonInfo(this.selectedShip, this.targetedShip);
    }

    //Anchored to the clicked button, as the fighter mission picker; the tooltip redraws after a choice so its line shows the scan waiting
    function openAnalystPicker(isMaxClick, event) {
        var menu = this;
        var anchor = (event && event.currentTarget) ? event.currentTarget : null;
        if (!window.AnalystPicker) return;
        AnalystPicker.open(this.selectedShip, this.targetedShip, anchor, function () {
            redrawAfterTriadChoice.call(menu);
        });
    }

    function canElectrify() {
        return !!this.selectedShip && !!window.officers && officers.canElectrify(this.selectedShip);
    }

    function electricianInfo() {
        return officers.electricianButtonInfo(this.selectedShip);
    }

    //Anchored to the clicked button, as the Analyst's; the tooltip redraws once it closes after a change, so its line shows the split
    function openElectricianPicker(isMaxClick, event) {
        var menu = this;
        var anchor = (event && event.currentTarget) ? event.currentTarget : null;
        if (!window.ElectricianPicker) return;
        ElectricianPicker.open(this.selectedShip, anchor, function () {
            redrawAfterTriadChoice.call(menu);
        });
    }

    function canLucky() {
        return !!this.selectedShip && !!window.officers && officers.canLucky(this.selectedShip);
    }

    function hasLuckyPick() {
        return !!officers.luckyPick(this.selectedShip);
    }

    function noLuckyPick() {
        return !officers.luckyPick(this.selectedShip);
    }

    function luckyInfo() {
        return officers.luckyButtonInfo(this.selectedShip);
    }

    //Anchored to the clicked button, as the Analyst's; the tooltip redraws after a pick, so the button lights up (or greys) and its line shows it
    function openLuckyPicker(isMaxClick, event) {
        var menu = this;
        var anchor = (event && event.currentTarget) ? event.currentTarget : null;
        if (!window.LuckyPicker) return;
        LuckyPicker.open(this.selectedShip, anchor, function () {
            redrawAfterTriadChoice.call(menu);
        });
    }

    function canWarLeaderOrder() {
        return !!this.selectedShip && !!window.officers && officers.canWarLeaderOrder(this.selectedShip);
    }

    function hasWarLeaderOrder() {
        return !!officers.warLeaderOrder(this.selectedShip);
    }

    function noWarLeaderOrder() {
        return !officers.warLeaderOrder(this.selectedShip);
    }

    function warLeaderInfo() {
        return officers.warLeaderButtonInfo(this.selectedShip);
    }

    //Anchored to the clicked button, as the Lucky Captain's; the tooltip redraws after a pick, so the button lights up (or greys) and its line names it
    function openWarLeaderPicker(isMaxClick, event) {
        var menu = this;
        var anchor = (event && event.currentTarget) ? event.currentTarget : null;
        if (!window.WarLeaderPicker) return;
        WarLeaderPicker.open(this.selectedShip, anchor, function () {
            redrawAfterTriadChoice.call(menu);
        });
    }

    function isSelf() {
        return this.selectedShip === this.targetedShip;
    }

    function notSelf() {
        return this.selectedShip !== this.targetedShip;
    }

    function isTargetable() {
        return shipManager.isTargetable(this.targetedShip);
    }    

    function isEnemy() {
        return this.selectedShip && !gamedata.isMyorMyTeamShip(this.targetedShip);
    }

    function isEnemyEW() {
        /* ⚠️ THE NULL GUARD IS THE WHOLE OF USER REPORT 2026-08-29, AND IT COST THE PLAYER THE
           ENTIRE TOOLTIP. With nothing selected, hasSpecialAbility(null) walks null.systems and
           throws - and this runs inside ShipTooltipMenu.renderTo's condition filter, which runs
           inside the ShipTooltip constructor BEFORE show(). So one TypeError in a condition that
           was never going to add a button took down the whole panel: no Signal Gate buttons, no
           Signal Gate for Arrival, and no Open Ship Details either, on every click on every unit.
           It only ever stayed hidden because Initial Orders auto-selects a ship on activate - a
           fleet held entirely in hyperspace has none to select, which is what reinforcements made
           reachable. An EW order with no source is meaningless, so the answer is a plain false,
           BEFORE the friendly-fire shortcut (which would otherwise say yes with no shooter). */
        if (!this.selectedShip) return false;
        if (gamedata.rules && gamedata.rules.friendlyFire === 1) return true;
        if (shipManager.hasSpecialAbility(this.selectedShip, "alliedEW")) return true;

        var hexWeaponSelected = gamedata.selectedSystems.some(function (system) {
            return system instanceof Weapon && system.hextarget === true;
        });

        if (hexWeaponSelected) return true;

        return this.selectedShip && !gamedata.isMyorMyTeamShip(this.targetedShip);
    }

    function isFriendly() {
        return gamedata.isMyorMyTeamShip(this.targetedShip);
    }

    function isElint() {
        return this.selectedShip && shipManager.isElint(this.selectedShip);
    }

    function notFlight() {
        return (!this.selectedShip || !this.selectedShip.flight) && (!this.targetedShip || !this.targetedShip.flight);
    }

    function notMine() {
        return (!this.selectedShip || !this.selectedShip.mine) && (!this.targetedShip || !this.targetedShip.mine);
    }

    function sourceNotFlight() {
        return (!this.selectedShip || !this.selectedShip.flight);
    }

    /* ⭐⭐ WALKERS OF SIGMA-957 (WALKERS_OF_SIGMA_PLAN.md 3.11, Stage 12) - THE ONE RELAXATION.
       "Can use up to 3 OEW or DEW per turn, like a ship", for the Mapmaker Sensor Probes and
       for nothing else in the game. ew.isFlightEwPool is one property read on the static
       blueprint (ship.ewCapacity), so every other flight fails it as cheaply as sourceNotFlight
       already did.

       ⚠️ DO NOT REACH FOR notFlight() HERE, and do not relax that one. It refuses when the
       TARGET is a flight as well, which is a separate and still-correct rule (you cannot point
       an ELINT function at a fighter flight); this predicate is about the SOURCE only.

       ⚠️ THERE IS NO DEW BUTTON, deliberately - there is none for a ship either. Unspent points
       become DEW at the commit, in ew.convertUnusedToDEW, which Stage 12 opened to this one
       flight class. */
    function sourceCanAllocateOEW() {
        return sourceNotFlight.call(this) || ew.isFlightEwPool(this.selectedShip);
    }

    /* ⭐ WALKERS_OF_SIGMA_PLAN.md 3.14f (Stage 19, user ruling 2026-09-12). A ship riding a Docking
       Bay's aft through its two-turn procedure spends no EW of its own, and nobody may spend any AT
       it. Two helpers rather than one because the two halves land on different buttons: the self-EW
       rows only need the SOURCE test, the targeted rows need both.
       ⚠️ ON EVERY ROW, `remove` INCLUDED (user, 2026-09-12). The first pass gated only the `add`
       rows, reasoning that a remove with nothing to remove is a harmless no-op; the whole EW menu
       is now withdrawn from a rider instead, which is the simpler thing to explain and leaves no
       half-live panel on a unit that is out of the EW game altogether. Nothing can be stranded by
       it: a rider starts its ride with no active rows (the ride begins at the end of the PREVIOUS
       turn's Firing phase, before the transitional turn's Initial Orders), the handlers refuse
       regardless (ew.AssignOEW / ew.assignEW), and the server strips whatever survives
       (EW::stripDockingRiderEw).
       ⚠️ DEW is NOT suspended - the rider keeps it, and nothing here touches convertUnusedToDEW. */
    function sourceEwNotSuspended() {
        return !ew.isEwSuspended(this.selectedShip);
    }

    /* Clear EW only when there is something to clear (user, 2026-11-12): a row of this turn's EW other
       than DEW, with points in it. DEW is the remainder, not an allocation, so a ship with everything
       still in DEW has nothing for ew.removeEW to give back. Live: every EW change rebuilds the card
       (PhaseStrategy.onShipEwChanged -> ShipTooltip.update), so the button returns with the first point
       spent. Null-safe on its own - see arch_tooltip_menu_null_selection. */
    function hasEwToClear() {
        var ship = this.selectedShip;
        if (!ship || !ship.EW) return false;
        for (var i in ship.EW) {
            var entry = ship.EW[i];
            if (entry && entry.turn == gamedata.turn && entry.type !== 'DEW' && Number(entry.amount) > 0) return true;
        }
        return false;
    }

    function targetEwNotSuspended() {
        return !ew.isEwSuspended(this.targetedShip);
    }

    function targetNotFlight() {
        return (!this.targetedShip || !this.targetedShip.flight);
    }

    function targetIsRemoteControl() {
        return !!(this.targetedShip && this.targetedShip.remoteControl);
    }

    //the selected ship is the ELINT: an Expert ELINT Officer's ranges are 25% longer (ew.elintRange, OFFICERS_PLAN.md Stage 20)
    function isInElintDistance(distance) {
        return function () {
            return ew.checkInELINTDistance(this.selectedShip, this.targetedShip, ew.elintRange(this.selectedShip, distance));
        };
    }

    function doesNotHaveBDEW() {
        return ew.getEWByType("BDEW", this.selectedShip) === 0;
    }

    function enemyStealth() {
        return gamedata.isStealthPresent;
    } 
    
    function enemyMines() {
        return gamedata.areMinesPresent;
    }     

    function doesNotHaveOtherElintEWThanBDEW() {
        return ew.getEWByType("SDEW", this.selectedShip) === 0 && ew.getEWByType("DIST", this.selectedShip) === 0 && ew.getEWByType("SOEW", this.selectedShip) === 0 && ew.getEWByType("Detect Stealth", this.selectedShip) === 0;
    }

    function hasOEW() { return ew.getEWByType("OEW", this.selectedShip, this.targetedShip) > 0; }
    function hasCCEW() { return ew.getEWByType("CCEW", this.selectedShip) > 0; }
    function hasSDEW() { return ew.getEWByType("SDEW", this.selectedShip, this.targetedShip) > 0; }
    function hasSOEW() { return ew.getEWByType("SOEW", this.selectedShip, this.targetedShip) > 0; }
    function hasBDEW() { return ew.getEWByType("BDEW", this.selectedShip) > 0; }
    function hasDIST() { return ew.getEWByType("DIST", this.selectedShip, this.targetedShip) > 0; }
    function hasJAM() { return ew.getEWByType("JAM", this.selectedShip, this.targetedShip) > 0; }
    function hasDSEW() { return ew.getEWByType("Detect Stealth", this.selectedShip) > 0; }

    function advSensorsCheck() { /*check whether source ship has Advanced Sensors OR target ship does NOT have Advanced Sensors*/
        return (shipManager.hasSpecialAbility(this.selectedShip, "AdvancedSensors") || (!(shipManager.hasSpecialAbility(this.targetedShip, "AdvancedSensors"))))
    }

    return ShipTooltipInitialOrdersMenu;
}();
