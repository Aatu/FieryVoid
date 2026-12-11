// Port of client/renderer/phaseStrategy/FirePhaseStrategy.js (published as window.FirePhaseStrategy). Firing orders: targeting, hex targets, War Leader picks, thrust UI for forced moves.
//
// A constructor function, as in the legacy file. createFirePhaseStrategy(BasePhaseStrategy) is the legacy IIFE: it builds
// its prototype from PhaseStrategy's while loading, so the loader passes that in; everywhere else the
// legacy code named PhaseStrategy at call time, so those uses read window.PhaseStrategy. Ported by the
// checked mechanical conversion (TYPESCRIPT_CLIENT_LOG.md, batch 13).
import type { PhaseStrategy, PhaseStrategyConstructor } from './PhaseStrategy';
import type { ShipSystem, Weapon } from '../../model/shipSystem';
import type { MovementPhaseStrategy } from './MovementPhaseStrategy';
import type { ThreeObject } from '../../types/three';
import type { GameData } from '../../types/gamedata';
import type { Ship } from '../../model/ship';
import type { ShipTooltipMenu } from '../../UI/shipTooltipMenu';
import type { BoardPayload, SystemPayload } from '../../types/events';

/** WeaponSelected (weaponManager.selectWeapon). */
export interface WeaponSelectedPayload {
    ship: Ship;
    weapon: Weapon;
}

/** Show/RemoveTargetedHexagonInArc (gravitic, customEscalation, particle): a system's move-range hexagon around its target. */
export interface TargetedHexagonPayload {
    shooter: Ship; // Show only
    target: Ship;
    system: ShipSystem & { moveDistance: number }; // moveDistance: read when no size is given (no emitter gives one)
    size?: number;
    color?: ThreeObject;
    opacity?: number | null;
}

export interface FirePhaseStrategy extends PhaseStrategy {
    deploymentSprites: unknown[]; // set empty by the constructor; nothing in this phase reads it
    shipThrustUIState: MovementPhaseStrategy['shipThrustUIState']; // the Movement phase's thrust panel, shared (onAssignThrust)
    lastClickedShipId: number; // -1: none
    onAssignThrust(payload: Parameters<MovementPhaseStrategy['onAssignThrust']>[0]): void;
    repositionThrustUi(): boolean;
    takeWarLeaderPick(ship: Ship): boolean;
    onWeaponSelected(payload: WeaponSelectedPayload): void;
    onSystemTargeted(payload: SystemPayload): void;
    onShowTargetedHexagonInArc(payload: TargetedHexagonPayload): void;
    onRemoveTargetedHexagonInArc(payload: Omit<TargetedHexagonPayload, 'shooter'>): void;
}

export interface FirePhaseStrategyConstructor {
    new (coordinateConverter: Window['coordinateConverter']): FirePhaseStrategy;
    prototype: FirePhaseStrategy;
}

export function createFirePhaseStrategy(BasePhaseStrategy: PhaseStrategyConstructor): FirePhaseStrategyConstructor {

    const FirePhaseStrategy = function FirePhaseStrategy(this: FirePhaseStrategy, coordinateConverter: Window['coordinateConverter']) {
        window.PhaseStrategy.call(this, coordinateConverter);
        this.animationStrategy = new window.IdleAnimationStrategy();

        this.deploymentSprites = [];

        //An Expert Anticipator's turn (OFFICERS_PLAN.md Stage 23) pays its thrust on the Movement phase's panel - see onAssignThrust
        this.onZoomCallbacks.push(this.repositionThrustUi.bind(this));
        this.onScrollCallbacks.push(this.repositionThrustUi.bind(this));
        this.shipThrustUIState = null;
    } as unknown as FirePhaseStrategyConstructor;

    FirePhaseStrategy.prototype = Object.create(BasePhaseStrategy.prototype);

    //The hex picker stays open while the player selects stacked units and targets units elsewhere
    //(SHIP_TOOLTIP_REDESIGN_PLAN.md Stage 1; see PhaseStrategy.keepsSelectFromShipsOpen).
    FirePhaseStrategy.prototype.keepsSelectFromShipsOpen = function (this: FirePhaseStrategy) {
        return true;
    };

    FirePhaseStrategy.prototype.activate = function (this: FirePhaseStrategy, shipIcons, ewIconContainer, ballisticIconContainer, gamedata, webglScene, shipWindowManager) { // params typed by PhaseStrategy.activate

        this.changeAnimationStrategy(new window.IdleAnimationStrategy(shipIcons, gamedata.turn));

        window.PhaseStrategy.prototype.activate.call(this, shipIcons, ewIconContainer, ballisticIconContainer, gamedata, webglScene, shipWindowManager);

        window.infowindow.informPhase(5000, null);
        this.selectFirstOwnShipOrActiveShip();

        gamedata.showCommitButton();

        this.setPhaseHeader("FIRE ORDERS");
        this.showAppropriateHighlight();
        this.showAppropriateEW();
        return this;
    };

    FirePhaseStrategy.prototype.deactivate = function (this: FirePhaseStrategy) {
        window.PhaseStrategy.prototype.deactivate.call(this);
        this.uiManager.hideShipThrustUI();
        this.shipThrustUIState = null;
        this.shipIconContainer.getArray().forEach(function (icon) {
            icon.removeHexagonArcs();
        });
    };

    /* EXPERT ANTICIPATOR (OFFICERS_PLAN.md Stage 23): his ship's Firing-phase turn is an ordinary turn row (movement.js doNormalTurn),
       whose thrust the player assigns on the same panel as in the Movement phase - so the panel's two handlers are that phase's own. */
    FirePhaseStrategy.prototype.onAssignThrust = function (this: FirePhaseStrategy, payload) {
        return window.MovementPhaseStrategy.prototype.onAssignThrust.call(this, payload);
    };

    FirePhaseStrategy.prototype.repositionThrustUi = function (this: FirePhaseStrategy) {
        return window.MovementPhaseStrategy.prototype.repositionThrustUi.call(this);
    };

    FirePhaseStrategy.prototype.onHexClicked = function (this: FirePhaseStrategy, payload: BoardPayload) {
        this.lastClickedShipId = -1;
        window.PhaseStrategy.prototype.onHexClicked.call(this, payload);
        let hex = payload.hex;

        if (!this.selectedShip) {
            return;
        }

        let hexTarget = window.gamedata.selectedSystems.some(function (system: ShipSystem) {
            return system instanceof window.Weapon && system.hextarget === true;
        });

        if (hexTarget) {
            window.weaponManager.targetHex(this.selectedShip, payload.hex);
        }
    };

    /* //Old version before allied targeting
    FirePhaseStrategy.prototype.selectShip = function (ship, payload) {
        this.setSelectedShip(ship);
        var menu = new ShipTooltipFireMenu(this.selectedShip, ship, this.gamedata.turn);
        var ballisticsMenu = new ShipTooltipBallisticsMenu(this.shipIconContainer, this.gamedata.turn, true, this.selectedShip);
        if (!gamedata.showLoS) this.showShipTooltip(ship, payload, menu, false, ballisticsMenu);
    };
    */

    /* An Expert War Leader's icon waiting for its unit (OFFICERS_PLAN.md Stage 34): the unit clicked - an enemy, which arrives through targetShip,
       or one of his own fleet, through selectShip - is his wrath or his center of glory, when he may name it (officers.pickWarLeaderUnit). true
       when it was taken; anything else leaves the icon waiting and the click does what it always does. */
    FirePhaseStrategy.prototype.takeWarLeaderPick = function (this: FirePhaseStrategy, ship: Ship) {
        if (!window.officers || !this.selectedShip || !window.officers.warLeaderPickingFor(this.selectedShip)) return false;
        if (!window.officers.pickWarLeaderUnit(this.selectedShip, ship)) return false;
        this.onShipMovementChanged({ ship: this.selectedShip }); //redraws the movement UI - the icon in its new colour - and the crosshairs
        return true;
    };

    //New version that allows targeting of allies when Friendly Fire Active - DK
    FirePhaseStrategy.prototype.selectShip = function (this: FirePhaseStrategy, ship: Ship, payload: BoardPayload) {
        if (this.takeWarLeaderPick(ship)) return; //Stage 34

        if (this.lastClickedShipId === ship.id && window.gamedata.isMyShip(ship) && this.selectedShip !== ship) {
            this.setSelectedShip(ship);
            let menu = new window.ShipTooltipFireMenu(this.selectedShip, ship, this.gamedata.turn);
            let ballisticsMenu = new window.ShipTooltipBallisticsMenu(this.shipIconContainer, this.gamedata.turn, true, this.selectedShip);
            if (!window.gamedata.showLoS) this.showShipTooltip(ship, payload, menu, false, ballisticsMenu);
        }

        this.lastClickedShipId = ship.id;

        let hexWeaponSelected = window.gamedata.selectedSystems.some(function (system: ShipSystem) {
            return system instanceof window.Weapon && system.hextarget === true;
        });

        /* WALKERS OF SIGMA-957 (WALKERS_OF_SIGMA_PLAN.md 3.8, Stage 10B follow-up - user report
           2026-09-10, game 4344): AN ELINT KEEPS THE SELECTION WHILE ITS LATE EW WINDOW IS OPEN,
           which is the only thing that lets it spend a saved point on SOEW/SDEW.

           THE MISSING BUTTONS WERE NEVER THE MENU'S FAULT. ShipTooltipFireMenu already borrows the
           WHOLE Initial Orders EW button set (see its getAllButtons), so SOEW, SDEW, DIST, BDEW and
           Detect Stealth were all present and all correctly conditioned. What they could not get
           was a MENU IN WHICH THEY APPLY: SOEW/SDEW ask for isFriendly AND notSelf, and in these
           two phases clicking one of my own ships RE-SELECTED it, so the source and the target were
           forever the same unit. The player was left with exactly the two that shape allows - CCEW
           (isSelf) and OEW/DIST on an enemy, which route through targetShip instead - and every
           friendly-target ELINT function was unreachable. isElint was fine all along.

           InitialPhaseStrategy.selectShip has carried the same branch for years (its
           isElintOrAlliedEW test); this is that rule, narrowed to the window Stage 10B opened.

           NARROWED DELIBERATELY. Gating on ew.isLateEwWindowOpen rather than on isElint alone means
           an ordinary Firing phase - no EW Detector, or the allowance already spent - clicks exactly
           as it always has, so a fleet with an ELINT in it does not silently acquire a
           double-click-to-select in the phase where players are targeting weapons. The "Select ship"
           button is the escape hatch, identically to Initial Orders. */
        let canSourceLateEw = this.selectedShip && ship !== this.selectedShip
            && window.ew && window.ew.isLateEwWindowOpen(this.selectedShip)
            && (window.shipManager.isElint(this.selectedShip) || window.shipManager.hasSpecialAbility(this.selectedShip, "alliedEW"));

        /* MANUAL INTERCEPTION (MANUAL_INTERCEPTION_PLAN.md §19, user report 2026-10-06): A FLIGHT
           KEEPS THE SELECTION WHILE ITS SELECTED WEAPONS CAN COVER THE SHIP IT IS ESCORTING.

           The INCOMING list takes its interceptor from this.selectedShip, and clicking one of my own
           ships re-selected it - so an escorted ship's list only ever offered the ship's own weapons,
           and the flight the escort rule exists for (canInterceptBallistic's ship.flight branch,
           isLegalIntercept on the server) could never be hand-assigned. The re-select also threw
           the flight's weapon selection away. §17.3 recorded it and left escorts to the automation.

           NARROWED DELIBERATELY, like the ELINT branch above: only while a SELECTED weapon on the
           flight could take at least one shot aimed at this ship - the same predicate the row's
           click declares on. With nothing selected, or nothing in reach, the click selects the ship
           exactly as it always has, and "Select ship" is the escape hatch. */
        let canEscortIntercept = this.selectedShip && ship !== this.selectedShip
            && this.selectedShip.flight
            && window.weaponManager.getAllBallisticsAgainst(ship).some(function (this: FirePhaseStrategy, ball) {
                return window.weaponManager.getSelectedInterceptorsFor(this.selectedShip, ball).length > 0;
            }, this);

        if (canSourceLateEw || canEscortIntercept) {
            let menu = new window.ShipTooltipFireMenu(this.selectedShip, ship, this.gamedata.turn);
            let ballisticsMenu = new window.ShipTooltipBallisticsMenu(this.shipIconContainer, this.gamedata.turn, true, this.selectedShip);
            menu.addButton("selectShip",
                function (this: ShipTooltipMenu) { // called with the menu as this
                    return this.selectedShip !== ship;
                },
                function (this: FirePhaseStrategy) {
                    window.PhaseStrategy.prototype.setSelectedShip.call(this, ship);
                    this.showShipEW(this.selectedShip);
                }.bind(this), "Select ship");
            if (!window.gamedata.showLoS) this.showShipTooltip(ship, payload, menu, false, ballisticsMenu);
        } else if (window.gamedata.rules && window.gamedata.rules.friendlyFire === 1 || hexWeaponSelected) {

            //if(gamedata.isMyorMyTeamShip(this.selectedShip) && weaponManager.hasShipWeaponsSelected()){            
            if (window.gamedata.isMyorMyTeamShip(this.selectedShip)) {
                let menu = new window.ShipTooltipFireMenu(this.selectedShip, ship, this.gamedata.turn);
                let ballisticsMenu = new window.ShipTooltipBallisticsMenu(this.shipIconContainer, this.gamedata.turn, true, this.selectedShip);
                menu.addButton("selectShip",
                    function (this: ShipTooltipMenu) { // called with the menu as this
                        return this.selectedShip !== ship;
                    },
                    function (this: FirePhaseStrategy) {
                        window.PhaseStrategy.prototype.setSelectedShip.call(this, ship);
                        this.showShipEW(this.selectedShip);
                    }.bind(this), "Select ship");
                if (!window.gamedata.showLoS) this.showShipTooltip(ship, payload, menu, false, ballisticsMenu);
            } else { //Remove this else block if we don't want to stadnardise double-click to select in Firing Phases
                this.setSelectedShip(ship);
                let menu = new window.ShipTooltipFireMenu(this.selectedShip, ship, this.gamedata.turn);
                let ballisticsMenu = new window.ShipTooltipBallisticsMenu(this.shipIconContainer, this.gamedata.turn, true, this.selectedShip);
                if (!window.gamedata.showLoS) this.showShipTooltip(ship, payload, menu, false, ballisticsMenu);
            }
        } else {
            this.setSelectedShip(ship);
            let menu = new window.ShipTooltipFireMenu(this.selectedShip, ship, this.gamedata.turn);
            let ballisticsMenu = new window.ShipTooltipBallisticsMenu(this.shipIconContainer, this.gamedata.turn, true, this.selectedShip);
            if (!window.gamedata.showLoS) this.showShipTooltip(ship, payload, menu, false, ballisticsMenu);
        }

    };


    FirePhaseStrategy.prototype.deselectShip = function (this: FirePhaseStrategy, ship: Ship, keepWeapons?: boolean) {
        window.PhaseStrategy.prototype.deselectShip.call(this, ship, keepWeapons);
        this.hideMovementUI();
    };

    FirePhaseStrategy.prototype.targetShip = function (this: FirePhaseStrategy, ship: Ship, payload: BoardPayload) {
        if (this.takeWarLeaderPick(ship)) return; //Stage 34: an Expert War Leader's wrath
        /* Same shape as InitialPhaseStrategy.targetShip, and for the same two reasons (user report
           2026-08-29): getTurnDeployed throws outright on null, and a selection that is not on the
           board yet must cost the menu its SOURCE, not cost the player the menu - the undefined
           `menu` this used to pass meant no button row at all, so Open Ship Details went with it. */
        let orderSource = (this.selectedShip && window.shipManager.getTurnDeployed(this.selectedShip) > window.gamedata.turn)
            ? null                      //selected, but not on the board yet - DK May 2025
            : this.selectedShip;

        let menu = new window.ShipTooltipFireMenu(orderSource, ship, this.gamedata.turn);
        if (!window.gamedata.showLoS) this.showShipTooltip(ship, payload, menu, false);
    };

    FirePhaseStrategy.prototype.onWeaponSelected = function (this: FirePhaseStrategy, payload) {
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

    FirePhaseStrategy.prototype.setSelectedShip = function (this: FirePhaseStrategy, ship: Ship) {
        window.PhaseStrategy.prototype.setSelectedShip.call(this, ship);
        //added extra check for combat pivots to allow cancelling these when flight has 0 thrust - DK 10.24
        //...and an Expert Evader's Evade, to give or to cancel (OFFICERS_PLAN.md), and a ship's Expert Anticipator turn (Stage 23)
        if (window.shipManager.movement.canPivot(ship) || (window.shipManager.movement.countCombatPivot(ship) > 0)
            || window.shipManager.movement.canEvade(ship) || window.shipManager.movement.hasEvaded(ship)
            || window.shipManager.movement.canAnticipate(ship) || window.shipManager.movement.hasAnticipated(ship)
            || (window.officers && window.officers.warLeaderState(ship))) { //...and an Expert War Leader's icon (Stage 34)
            this.drawMovementUI(this.selectedShip);
        }
    };

    FirePhaseStrategy.prototype.onMouseOutShips = function (this: FirePhaseStrategy, ships, payload) { // params typed by PhaseStrategy.onMouseOutShips
        window.PhaseStrategy.prototype.onMouseOutShips.call(this, ships, payload);
    };

    FirePhaseStrategy.prototype.onSystemTargeted = function (this: FirePhaseStrategy, payload) {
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

    FirePhaseStrategy.prototype.onShowTargetedHexagonInArc = function (this: FirePhaseStrategy, payload) { //When a gravity designates a target add a hexagon equal to move range around target ship.              
        let shooterIcon = this.shipIconContainer.getByShip(payload.shooter);
        let targetIcon = this.shipIconContainer.getByShip(payload.target);
        let size = payload.size !== undefined ? payload.size : payload.system.moveDistance;
        targetIcon.showTargetedHexagonInArc(payload.shooter, shooterIcon, payload.system, size, payload.color, payload.opacity);
    };

    FirePhaseStrategy.prototype.onRemoveTargetedHexagonInArc = function (this: FirePhaseStrategy, payload) { //When a gravity designates a move target location for its target, remove the hexgon(equal to move range)
        let targetIcon = this.shipIconContainer.getByShip(payload.target);
        targetIcon.removeTargetedHexagonInArc(payload.system);
    };


    return FirePhaseStrategy;
}
