// Port of client/renderer/phaseStrategy/WaitingPhaseStrategy.js (published as window.WaitingPhaseStrategy). The strategy while waiting for the other players: idle animation, no orders.
//
// A constructor function, as in the legacy file. createWaitingPhaseStrategy(BasePhaseStrategy) is the legacy IIFE: it builds
// its prototype from PhaseStrategy's while loading, so the loader passes that in; everywhere else the
// legacy code named PhaseStrategy at call time, so those uses read window.PhaseStrategy. Ported by the
// checked mechanical conversion (TYPESCRIPT_CLIENT_LOG.md, batch 13).
import type { PhaseStrategy, PhaseStrategyConstructor } from './PhaseStrategy';
import type { GameData } from '../../types/gamedata';
import type { Ship } from '../../model/ship';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export interface WaitingPhaseStrategy extends PhaseStrategy {
    activate(...args: Any[]): Any;
    deactivate(...args: Any[]): Any;
    onHexClicked(...args: Any[]): Any;
    selectShip(...args: Any[]): Any;
    targetShip(...args: Any[]): Any;
    showAppropriateEW(...args: Any[]): Any;
    showAppropriateHighlight(...args: Any[]): Any;
}

export interface WaitingPhaseStrategyConstructor {
    new (...args: Any[]): WaitingPhaseStrategy;
    prototype: WaitingPhaseStrategy;
}

export function createWaitingPhaseStrategy(BasePhaseStrategy: PhaseStrategyConstructor): WaitingPhaseStrategyConstructor {

    const WaitingPhaseStrategy = function WaitingPhaseStrategy(this: WaitingPhaseStrategy, coordinateConverter: Any) {
        window.PhaseStrategy.call(this, coordinateConverter);
    } as unknown as WaitingPhaseStrategyConstructor;

    WaitingPhaseStrategy.prototype = Object.create(BasePhaseStrategy.prototype);

    WaitingPhaseStrategy.prototype.activate = function (this: WaitingPhaseStrategy, shipIcons: Any, ewIconContainer: Any, ballisticIconContainer: Any, gamedata: GameData, webglScene: Any, shipWindowManager: Any) {

        this.changeAnimationStrategy(new window.IdleAnimationStrategy(shipIcons, gamedata.turn));

        window.PhaseStrategy.prototype.activate.call(this, shipIcons, ewIconContainer, ballisticIconContainer, gamedata, webglScene, shipWindowManager);
        console.log("enabled waiting phase strategy");
        gamedata.hideCommitButton();

        window.fleetListManager.updateFleetReadiness(gamedata.thisplayer); //Mark player as 'Has committed orders' in Info Tab

        window.ajaxInterface.startPollingGamedata();

        this.setPhaseHeader("WAITING FOR TURN...");
        this.showAppropriateHighlight();
        this.showAppropriateEW();
        return this;
    };

    WaitingPhaseStrategy.prototype.deactivate = function (this: WaitingPhaseStrategy) {
        window.PhaseStrategy.prototype.deactivate.call(this);
        window.ajaxInterface.stopPolling();
        return this;
    };

    WaitingPhaseStrategy.prototype.onHexClicked = function (this: WaitingPhaseStrategy, payload: Any) {
        window.PhaseStrategy.prototype.onHexClicked.call(this, payload);           
    };

    WaitingPhaseStrategy.prototype.selectShip = function (this: WaitingPhaseStrategy, ship: Ship, payload: Any) {
        let menu = new window.ShipTooltipMenu(this.selectedShip, ship, this.gamedata.turn);
        if (!window.gamedata.showLoS) this.showShipTooltip(ship, payload, menu, false);
    };

    WaitingPhaseStrategy.prototype.targetShip = function (this: WaitingPhaseStrategy, ship: Ship, payload: Any) {
        let menu = new window.ShipTooltipMenu(this.selectedShip, ship, this.gamedata.turn);
        this.showShipTooltip(ship, payload, menu, false);
    };

    WaitingPhaseStrategy.prototype.showAppropriateEW = function() {
        this.shipIconContainer.getArray().forEach((icon: Any) => {
            icon.hideEW();
            icon.hideBDEW();
            icon.hideMDEW();
        });
        
        this.ewIconContainer.hide();
    }

    WaitingPhaseStrategy.prototype.showAppropriateHighlight = function (this: WaitingPhaseStrategy) { 
        this.shipIconContainer.getArray().forEach((icon: Any) => {
            icon.showSideSprite(false);
            icon.setHighlighted(false);
        })
    }

    return WaitingPhaseStrategy;
}
