// Port of client/renderer/phaseStrategy/InitialPhaseStrategy.js (published as window.InitialPhaseStrategy). Initial orders: EW, power, called shots, ELINT and hex-targeted weapons, double-click selection.
//
// A constructor function, as in the legacy file. createInitialPhaseStrategy(BasePhaseStrategy) is the legacy IIFE: it builds
// its prototype from PhaseStrategy's while loading, so the loader passes that in; everywhere else the
// legacy code named PhaseStrategy at call time, so those uses read window.PhaseStrategy. Ported by the
// checked mechanical conversion (TYPESCRIPT_CLIENT_LOG.md, batch 13).
import type { PhaseStrategy, PhaseStrategyConstructor } from './PhaseStrategy';
import type { ShipSystem } from '../../model/shipSystem';
import type { GameData } from '../../types/gamedata';
import type { Ship } from '../../model/ship';
import type { BoardPayload, SystemPayload } from '../../types/events';
import type { WeaponSelectedPayload } from './FirePhaseStrategy';
import type { ShipTooltipMenu } from '../../UI/shipTooltipMenu';

export interface InitialPhaseStrategy extends PhaseStrategy {
    lastClickedShipId: number; // -1: none
    onWeaponSelected(payload: WeaponSelectedPayload): void;
    onSystemTargeted(payload: SystemPayload): void;
}

export interface InitialPhaseStrategyConstructor {
    new (coordinateConverter: Window['coordinateConverter']): InitialPhaseStrategy;
    prototype: InitialPhaseStrategy;
}

export function createInitialPhaseStrategy(BasePhaseStrategy: PhaseStrategyConstructor): InitialPhaseStrategyConstructor {

    const InitialPhaseStrategy = function InitialPhaseStrategy(this: InitialPhaseStrategy, coordinateConverter: Window['coordinateConverter']) {
        window.PhaseStrategy.call(this, coordinateConverter);
    } as unknown as InitialPhaseStrategyConstructor;

    InitialPhaseStrategy.prototype = Object.create(BasePhaseStrategy.prototype);

    //The hex picker stays open while the player selects stacked units and points their EW at units
    //elsewhere (SHIP_TOOLTIP_REDESIGN_PLAN.md Stage 1; see PhaseStrategy.keepsSelectFromShipsOpen).
    InitialPhaseStrategy.prototype.keepsSelectFromShipsOpen = function (this: InitialPhaseStrategy) {
        return true;
    };

    InitialPhaseStrategy.prototype.update = function (this: InitialPhaseStrategy, gamedata: GameData) {
        window.PhaseStrategy.prototype.update.call(this, gamedata);
        if (this.selectedShip) {
            this.ewIconContainer.showForShip(this.selectedShip);
        }
    };

    InitialPhaseStrategy.prototype.activate = function (this: InitialPhaseStrategy, shipIcons, ewIconContainer, ballisticIconContainer, gamedata, webglScene, shipWindowManager) { // params typed by PhaseStrategy.activate
        //Once per set of ships from the server (setShipsFromJson clears the flag): after a refused commit the page comes back to
        //Initial Orders on the SAME ships (gamedata.returnToOrders), and a second copy would add last turn's entries - boosts included - twice.
        if (!gamedata.lastTurnPowerCopied) {
            window.shipManager.power.repeatLastTurnPower();
            gamedata.lastTurnPowerCopied = true;
        }
        //WALKERS §3.18 (Stage 20): an abduction that took hold last turn is re-declared. After the power
        //copy on purpose - a drive left offline must read offline - and before the icons and windows draw.
        if (typeof window.JumpEngine !== 'undefined' && typeof window.JumpEngine.continueAbductions === 'function') window.JumpEngine.continueAbductions();
        //HYPERSPACE H3 follow-up: a jump point that was maintained last turn is re-declared, same reason, same place.
        if (typeof window.JumpEngine !== 'undefined' && typeof window.JumpEngine.continueVortexMaintains === 'function') window.JumpEngine.continueVortexMaintains();
        this.changeAnimationStrategy(new window.IdleAnimationStrategy(shipIcons, gamedata.turn));

        window.PhaseStrategy.prototype.activate.call(this, shipIcons, ewIconContainer, ballisticIconContainer, gamedata, webglScene, shipWindowManager);

        window.infowindow.informPhase(5000, function () { });
        this.selectFirstOwnShipOrActiveShip();
        gamedata.showCommitButton();

        window.combatLog.showCurrent(); //Reset Combat Log printouts.
        window.fleetListManager.updateFleetList(); //marked destroyed/jumped ships               
        this.setPhaseHeader("INITIAL ORDERS");
        return this;
    };

    InitialPhaseStrategy.prototype.deactivate = function (this: InitialPhaseStrategy) {
        //REINFORCEMENTS_PLAN.md Stage 4: an armed hex-pick mode belongs to THIS phase and nothing
        //else. Leaving it on would arm the map in Movement, where the first click would be
        //swallowed by a declaration the player can no longer make. Mirrors the way
        //DeploymentPhaseStrategy tears MineDeployment down.
        if (window.ReinforcementEntry) window.ReinforcementEntry.deactivate();

        window.PhaseStrategy.prototype.deactivate.call(this, true);

        return this;
    };

    /* REINFORCEMENTS_PLAN.md Stage 4 - THE EXIT HEX-PICK MODE GETS THE CLICK FIRST.

       ⚠️ INTERCEPTED HERE AND NOT IN onHexClicked. onHexClicked is only reached when the click
       landed on NO icon (see PhaseStrategy.onClickEvent's icons.length branch) - but a hex holding
       a ship is a perfectly legal place to open an exit, and a wave arriving on top of somebody
       is the ordinary case. Hooking the later method would silently refuse every occupied hex.

       Consuming the click also means the ordinary select/target dispatch never runs, so arming the
       mode cannot select a ship by accident on the way to picking a hex. */
    InitialPhaseStrategy.prototype.onClickEvent = function (this: InitialPhaseStrategy, payload: BoardPayload) {
        if (window.ReinforcementEntry && window.ReinforcementEntry.isActive()
            && window.ReinforcementEntry.onMapClick(payload)) {
            return;
        }

        window.PhaseStrategy.prototype.onClickEvent.call(this, payload);
    };

    InitialPhaseStrategy.prototype.onHexClicked = function (this: InitialPhaseStrategy, payload: BoardPayload) {
        this.lastClickedShipId = -1;
        window.PhaseStrategy.prototype.onHexClicked.call(this, payload);
        if (!this.selectedShip) {
            return;
        }

        let ballistics = window.gamedata.selectedSystems.filter(function (system: ShipSystem) {
            return system.ballistic;
        });

        if (ballistics.length > 0) {
            window.weaponManager.targetHex(this.selectedShip, payload.hex);
        }
    };

    /* //Old version before allied targeting
    InitialPhaseStrategy.prototype.selectShip = function (ship, payload) {
        
        var position = this.coordinateConverter.fromGameToHex(this.shipIconContainer.getByShip(ship).getPosition());



        if (this.selectedShip && shipManager.isElint(this.selectedShip) && ship !== this.selectedShip){
            var menu = new ShipTooltipInitialOrdersMenu(this.selectedShip, ship, this.gamedata.turn, position); 
            menu.addButton("selectShip",
                function() {
                    return this.selectedShip !== ship;
                },
                function () {
                    PhaseStrategy.prototype.setSelectedShip.call(this, ship);
                    this.showShipEW(this.selectedShip);
                }.bind(this), "Select ship");
        } else if (gamedata.isMyShip(ship)) {
            PhaseStrategy.prototype.setSelectedShip.call(this, ship);
            var menu = new ShipTooltipInitialOrdersMenu(this.selectedShip, ship, this.gamedata.turn, position); 
            this.showShipEW(this.selectedShip);
        }

        if (!gamedata.showLoS) this.showShipTooltip(ship, payload, menu, false);
    };
    */

    //New version that allows targeting of allies when friendly fire option active - DK
    InitialPhaseStrategy.prototype.selectShip = function (this: InitialPhaseStrategy, ship: Ship, payload: BoardPayload) {
        let position = this.coordinateConverter.fromGameToHex(this.shipIconContainer.getByShip(ship).getPosition());
        let menu: ShipTooltipMenu | undefined; // `var` in legacy: assigned below before its declarations in the if/else, used after them

        //Method to double click to instant own ships always, or single select and get EW/Firing Menus for ELINTs, Hex Weapons and alliedEW weapons 
        if (this.lastClickedShipId === ship.id && window.gamedata.isMyShip(ship) && this.selectedShip !== ship) {
            window.PhaseStrategy.prototype.setSelectedShip.call(this, ship);
            this.showShipEW(this.selectedShip);
            //Re-create menu now that this.selectedShip has changed, so it shows the Own-Ship menu instead of Target-Ship menu
            menu = new window.ShipTooltipInitialOrdersMenu(this.selectedShip, ship, this.gamedata.turn, position);
        }

        this.lastClickedShipId = ship.id;

        let hexWeaponSelected = window.gamedata.selectedSystems.some(function (system: ShipSystem) {
            return system instanceof window.Weapon && system.hextarget === true;
        });

        let isElintOrAlliedEW = this.selectedShip && (window.shipManager.isElint(this.selectedShip) || window.shipManager.hasSpecialAbility(this.selectedShip, "alliedEW"));
        let friendlyFireActive = window.gamedata.rules && window.gamedata.rules.friendlyFire === 1;
        let clickedFriendly = window.gamedata.isMyorMyTeamShip(ship);
        //Triad Command Node (TRIAD_ADVANCED_FEATURES_PLAN.md §4): the node keeps the selection when it clicks
        //another Triad capital ship of its fleet, as an ELINT does, so that tooltip can offer Swap Initiative.
        let isCommandNodeSwap = this.selectedShip && typeof window.CnC !== 'undefined' && window.CnC.canSwapWith(this.selectedShip, ship);

        // Add selectShip and don't instant target for:
        // - ELINT or alliedEW weapons
        // - a Triad Command Node clicking a ship it may swap initiative with
        // - Friendly ships when you have a hex weapon selected, or Friendly Fire rules are in effect
        if (this.selectedShip && ship !== this.selectedShip &&
            (isElintOrAlliedEW || isCommandNodeSwap || (clickedFriendly && (hexWeaponSelected || friendlyFireActive)))) {

            menu = new window.ShipTooltipInitialOrdersMenu(this.selectedShip, ship, this.gamedata.turn, position);
            menu.addButton("selectShip",
                function (this: ShipTooltipMenu) { // called with the menu as `this` (its selectedShip, the same ship)
                    return this.selectedShip !== ship;
                },
                function (this: InitialPhaseStrategy) {
                    window.PhaseStrategy.prototype.setSelectedShip.call(this, ship);
                    this.showShipEW(this.selectedShip);
                }.bind(this), "Select ship");

            this.showShipEW(this.selectedShip);

            // Default select ship if it's one of your own.        
        } else if (window.gamedata.isMyShip(ship)) {
            window.PhaseStrategy.prototype.setSelectedShip.call(this, ship);
            menu = new window.ShipTooltipInitialOrdersMenu(this.selectedShip, ship, this.gamedata.turn, position);
            this.showShipEW(this.selectedShip);
        }

        if (!window.gamedata.showLoS) this.showShipTooltip(ship, payload, menu as ShipTooltipMenu, false); // TYPE-ODDITY: undefined when no branch above built a menu (an enemy clicked with nothing special selected)
    };


    InitialPhaseStrategy.prototype.deselectShip = function (this: InitialPhaseStrategy, ship: Ship, keepWeapons?: boolean) {
        window.PhaseStrategy.prototype.deselectShip.call(this, ship, keepWeapons);
        this.hideShipEW(ship);
    };

    InitialPhaseStrategy.prototype.onMouseOutShips = function (this: InitialPhaseStrategy, ships) { // params typed by PhaseStrategy.onMouseOutShips
        window.PhaseStrategy.prototype.onMouseOutShips.call(this, ships);
        if (this.selectedShip) {
            this.showShipEW(this.selectedShip);
        }
    };

    InitialPhaseStrategy.prototype.targetShip = function (this: InitialPhaseStrategy, ship: Ship, payload: BoardPayload) {
        //TODO: Targeting ship with ballistic weapons
        //TODO: Targeting ship with support EW (defensive or offensive)

        /* ⚠️ THE NULL TEST ON this.selectedShip IS LOAD-BEARING (JUMP_GATES_PLAN.md trap 11).
           shipManager.getTurnDeployed opens with ship.osat and throws outright on null - and since
           Stage 3 "click the gate with NOTHING selected" is the PRIMARY gesture for signalling a
           fixed jump gate, not an edge case: no ship needs to be selected, because which of the
           player's units is within the gate's signal range is never chosen (plan section 2.1).

           ⭐ AN UNDEPLOYED SELECTION COSTS THE MENU ITS SOURCE, NOT THE PLAYER THE MENU (user
           report 2026-08-29). This used to hand showShipTooltip a `menu` that was still undefined
           - the var is hoisted, the assignment is below - which is not "a menu with no orders in
           it" but NO MENU AT ALL: ShipTooltip renders no button row without one and tears itself
           down on the first mouse event. So a unit that cannot issue an order took Open Ship
           Details and both jump gate signal buttons down with it, even though not one of those
           three reads the selected ship. Passing null instead says exactly what is true - there is
           no unit to issue orders FROM - and every EW/targeting condition in the menu already
           fails closed on that, while the target-only buttons stay. */
        let orderSource = (this.selectedShip && window.shipManager.getTurnDeployed(this.selectedShip) > window.gamedata.turn)
            ? null                      //selected, but not on the board yet - DK May 2025
            : this.selectedShip;

        let position = this.coordinateConverter.fromGameToHex(this.shipIconContainer.getByShip(ship).getPosition());
        let menu = new window.ShipTooltipInitialOrdersMenu(orderSource, ship, this.gamedata.turn, position);
        if (!window.gamedata.showLoS) this.showShipTooltip(ship, payload, menu, false);
    };

    InitialPhaseStrategy.prototype.createReplayUI = function (this: InitialPhaseStrategy, gamedata: GameData) {
        if (gamedata.turn === 1) {
            return;
        }

        this.replayUI = new window.ReplayUI().activate();
    };

    InitialPhaseStrategy.prototype.onWeaponSelected = function (this: InitialPhaseStrategy, payload: WeaponSelectedPayload) {
        let ship = payload.ship;
        let weapon = payload.weapon;

        if (this.selectedShip !== ship) {
            this.lastClickedShipId = -1;
            this.setSelectedShip(ship);
        }

        //Deliberately does NOT forward to onSystemDataChanged any more. This event is raised
        //BEFORE the weapon is pushed into gamedata.selectedSystems - weaponManager.selectWeapon
        //has to order it that way, see the note there - so anything rendered from here reads a
        //selection that is one weapon short. selectWeapon now fires SystemDataChanged itself
        //immediately after the push, and that arrives at this strategy's inherited handler with
        //the selection complete. Switching the selected ship above is all this handler still owns.
    };

    /* HYPERSPACE_IMPROVEMENTS_PLAN.md H5 follow-up - an open Manage Reinforcements dialog re-reads its
       rows. Maintain on/off, a drive powered down: every change that opens or greys a held exit's row
       raises SystemDataChanged, and the dialog stays open beside the ship window it was made in. A
       no-op when the dialog is closed. */
    InitialPhaseStrategy.prototype.onSystemDataChanged = function (this: InitialPhaseStrategy, payload: SystemPayload) {
        window.PhaseStrategy.prototype.onSystemDataChanged.call(this, payload);
        if (window.ReinforcementEntry && typeof window.ReinforcementEntry.refreshMenu === 'function') window.ReinforcementEntry.refreshMenu();
    };

    InitialPhaseStrategy.prototype.onSystemTargeted = function (this: InitialPhaseStrategy, payload: SystemPayload) { //25.11.23 - Added onSystemTargeted here to allow Called Shots in Initial Orders phase e.g. Limpet Bore.
        let ship = payload.ship;
        let system = payload.system;

        if (window.gamedata.rules && window.gamedata.rules.friendlyFire === 1) {
            if (window.gamedata.selectedSystems.length > 0 && window.weaponManager.canCalledshot(ship, system, this.selectedShip)) {
                window.weaponManager.targetShip(this.selectedShip, ship, system);
            }
        } else {
            if (window.gamedata.isEnemy(ship, this.selectedShip) && window.gamedata.selectedSystems.length > 0 && window.weaponManager.canCalledshot(ship, system, this.selectedShip)) {
                window.weaponManager.targetShip(this.selectedShip, ship, system);
            }
        }

        window.PhaseStrategy.prototype.onSystemDataChanged.call(this, { ship: ship });
    };

    return InitialPhaseStrategy;
}
