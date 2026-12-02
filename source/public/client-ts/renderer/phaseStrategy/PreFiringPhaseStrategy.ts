// Port of client/renderer/phaseStrategy/PreFiringPhaseStrategy.js (published as window.PreFiringPhaseStrategy). Pre-firing orders.
//
// A constructor function, as in the legacy file. createPreFiringPhaseStrategy(BasePhaseStrategy) is the legacy IIFE: it builds
// its prototype from PhaseStrategy's while loading, so the loader passes that in; everywhere else the
// legacy code named PhaseStrategy at call time, so those uses read window.PhaseStrategy. Ported by the
// checked mechanical conversion (TYPESCRIPT_CLIENT_LOG.md, batch 13).
import type { PhaseStrategy, PhaseStrategyConstructor } from './PhaseStrategy';
import type { ShipSystem } from '../../model/shipSystem';
import type { Ship } from '../../model/ship';
import type { ShipTooltipMenu } from '../../UI/shipTooltipMenu';
import type { BoardPayload, SystemPayload } from '../../types/events';
import type { WeaponSelectedPayload, TargetedHexagonPayload } from './FirePhaseStrategy';

export interface PreFiringPhaseStrategy extends PhaseStrategy {
    deploymentSprites: unknown[]; // set empty by the constructor; nothing in this phase reads it
    lastClickedShipId: number; // -1: none
    onWeaponSelected(payload: WeaponSelectedPayload): void;
    onSystemTargeted(payload: SystemPayload): void;
    onShowTargetedHexagonInArc(payload: TargetedHexagonPayload): void;
    onRemoveTargetedHexagonInArc(payload: Omit<TargetedHexagonPayload, 'shooter'>): void;
}

export interface PreFiringPhaseStrategyConstructor {
    new (coordinateConverter: Window['coordinateConverter']): PreFiringPhaseStrategy;
    prototype: PreFiringPhaseStrategy;
}

export function createPreFiringPhaseStrategy(BasePhaseStrategy: PhaseStrategyConstructor): PreFiringPhaseStrategyConstructor {

    const PreFiringPhaseStrategy = function PreFiringPhaseStrategy(this: PreFiringPhaseStrategy, coordinateConverter: Window['coordinateConverter']) {
        window.PhaseStrategy.call(this, coordinateConverter);
        this.animationStrategy = new window.IdleAnimationStrategy();

        this.deploymentSprites = [];
    } as unknown as PreFiringPhaseStrategyConstructor;

    PreFiringPhaseStrategy.prototype = Object.create(BasePhaseStrategy.prototype);

    //The hex picker stays open while the player selects stacked units and targets units elsewhere
    //(SHIP_TOOLTIP_REDESIGN_PLAN.md Stage 1; see PhaseStrategy.keepsSelectFromShipsOpen).
    PreFiringPhaseStrategy.prototype.keepsSelectFromShipsOpen = function (this: PreFiringPhaseStrategy) {
        return true;
    };

    PreFiringPhaseStrategy.prototype.activate = function (this: PreFiringPhaseStrategy, shipIcons, ewIconContainer, ballisticIconContainer, gamedata, webglScene, shipWindowManager) { // params typed by PhaseStrategy.activate

        this.changeAnimationStrategy(new window.IdleAnimationStrategy(shipIcons, gamedata.turn));

        window.PhaseStrategy.prototype.activate.call(this, shipIcons, ewIconContainer, ballisticIconContainer, gamedata, webglScene, shipWindowManager);

        window.infowindow.informPhase(5000, null);
        this.selectFirstOwnShipOrActiveShip();

        gamedata.showCommitButton();

        this.setPhaseHeader("PRE-FIRING");
        this.showAppropriateHighlight();
        this.showAppropriateEW();
        return this;
    };

    PreFiringPhaseStrategy.prototype.deactivate = function (this: PreFiringPhaseStrategy) {
        window.PhaseStrategy.prototype.deactivate.call(this);
        this.shipIconContainer.getArray().forEach(function (icon) {
            icon.removeHexagonArcs();
        });
    };

    PreFiringPhaseStrategy.prototype.onHexClicked = function (this: PreFiringPhaseStrategy, payload: BoardPayload) {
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

    //New version that allows targeting of allies when Friendly Fire Active - DK
    PreFiringPhaseStrategy.prototype.selectShip = function (this: PreFiringPhaseStrategy, ship: Ship, payload: BoardPayload) {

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

        if (canSourceLateEw) {
            let menu = new window.ShipTooltipFireMenu(this.selectedShip, ship, this.gamedata.turn);
            let ballisticsMenu = new window.ShipTooltipBallisticsMenu(this.shipIconContainer, this.gamedata.turn, true, this.selectedShip);
            menu.addButton("selectShip",
                function (this: ShipTooltipMenu) { // called with the menu as this
                    return this.selectedShip !== ship;
                },
                function (this: PreFiringPhaseStrategy) {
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
                    function (this: PreFiringPhaseStrategy) {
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

    PreFiringPhaseStrategy.prototype.deselectShip = function (this: PreFiringPhaseStrategy, ship: Ship, keepWeapons?: boolean) {
        window.PhaseStrategy.prototype.deselectShip.call(this, ship, keepWeapons);
        this.hideMovementUI();
    };

    PreFiringPhaseStrategy.prototype.targetShip = function (this: PreFiringPhaseStrategy, ship: Ship, payload: BoardPayload) {

        /* Same shape as InitialPhaseStrategy.targetShip, and for the same two reasons (user report
           2026-08-29): getTurnDeployed throws outright on null, and a selection that is not on the
           board yet must cost the menu its SOURCE, not cost the player the menu - the undefined
           `menu` this used to pass meant no button row at all, so Open Ship Details went with it. */
        let orderSource = (this.selectedShip && window.shipManager.getTurnDeployed(this.selectedShip) > window.gamedata.turn)
            ? null                      //selected, but not on the board yet - DK May 2025
            : this.selectedShip;

        let menu = new window.ShipTooltipFireMenu(orderSource, ship, this.gamedata.turn);
        this.showShipTooltip(ship, payload, menu, false);
    };

    PreFiringPhaseStrategy.prototype.onWeaponSelected = function (this: PreFiringPhaseStrategy, payload: WeaponSelectedPayload) {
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

    PreFiringPhaseStrategy.prototype.setSelectedShip = function (this: PreFiringPhaseStrategy, ship: Ship) {
        window.PhaseStrategy.prototype.setSelectedShip.call(this, ship);
        //added extra check for combat pivots to allow cancelling these when flight has 0 thrust - DK 10.24
        if (window.shipManager.movement.canPivot(ship) || (window.shipManager.movement.countCombatPivot(ship) > 0)) {
            this.drawMovementUI(this.selectedShip);
        }
    };

    PreFiringPhaseStrategy.prototype.onMouseOutShips = function (this: PreFiringPhaseStrategy, ships, payload) { // params typed by PhaseStrategy.onMouseOutShips
        window.PhaseStrategy.prototype.onMouseOutShips.call(this, ships, payload);
    };

    PreFiringPhaseStrategy.prototype.onSystemTargeted = function (this: PreFiringPhaseStrategy, payload: SystemPayload) {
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

    PreFiringPhaseStrategy.prototype.onShowTargetedHexagonInArc = function (this: PreFiringPhaseStrategy, payload: TargetedHexagonPayload) { //When a gravity designates a target add a hexagon equal to move range around target ship.              
        let shooterIcon = this.shipIconContainer.getByShip(payload.shooter);
        let targetIcon = this.shipIconContainer.getByShip(payload.target);
        let size = payload.size !== undefined ? payload.size : payload.system.moveDistance;
        targetIcon.showTargetedHexagonInArc(payload.shooter, shooterIcon, payload.system, size, payload.color, payload.opacity);
    };

    PreFiringPhaseStrategy.prototype.onRemoveTargetedHexagonInArc = function (this: PreFiringPhaseStrategy, payload: Omit<TargetedHexagonPayload, 'shooter'>) { //When a gravity designates a move target location for its target, remove the hexgon(equal to move range)
        let targetIcon = this.shipIconContainer.getByShip(payload.target);
        targetIcon.removeTargetedHexagonInArc(payload.system);
    };

    return PreFiringPhaseStrategy;
}
