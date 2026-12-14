import type { Ship } from './model/ship';
import type { ShipPayload } from './types/events';

// TYPE-ODDITY: the r-click checks read the deprecated global `event` (window.event, the event being handled), not the
// handler's `e`; cast to MouseEvent for `which`. Undefined outside a handler.

export interface ShipMovementCallbacks {
    ship: Ship;
    updateCallback: (payload: ShipPayload) => void; // the phase strategy's onShipMovementChanged
    cancelCallback(e: JQuery.TriggeredEvent): void;
    detachCallback(e: JQuery.TriggeredEvent): void;
    minesweepCallback(e: JQuery.TriggeredEvent): void;
    morejinkCallback(e: JQuery.TriggeredEvent): void;
    lessjinkCallback(e: JQuery.TriggeredEvent): void;
    evadeCallback(e: JQuery.TriggeredEvent): false | void;
    halfphaseCallback(e: JQuery.TriggeredEvent): void;
    warLeaderCallback(e: JQuery.TriggeredEvent): void;
    chargeCallback(e: JQuery.TriggeredEvent): void;
    gravRotateCallback(e: JQuery.TriggeredEvent): void;
    redlineCallback(e: JQuery.TriggeredEvent): void;
    morecontractionCallback(e: JQuery.TriggeredEvent): void;
    lesscontractionCallback(e: JQuery.TriggeredEvent): void;
    accelCallback(e: JQuery.TriggeredEvent): void;
    deaccCallback(e: JQuery.TriggeredEvent): void;
    rollCallback(e: JQuery.TriggeredEvent): void;
    emergencyrollCallback(e: JQuery.TriggeredEvent): void;
    pivotrightCallback(e: JQuery.TriggeredEvent): void;
    pivotleftCallback(e: JQuery.TriggeredEvent): void;
    pivotCallback(e: JQuery.TriggeredEvent, right: boolean): false | void;
    rotateleftCallback(e: JQuery.TriggeredEvent): void;
    rotaterightCallback(e: JQuery.TriggeredEvent): void;
    rotateCallback(e: JQuery.TriggeredEvent, right: boolean): void;
    sliprightCallback(e: JQuery.TriggeredEvent): void;
    slipleftCallback(e: JQuery.TriggeredEvent): void;
    slipCallback(e: JQuery.TriggeredEvent, right: boolean): void;
    turnrightCallback(e: JQuery.TriggeredEvent): void;
    turnleftCallback(e: JQuery.TriggeredEvent): void;
    turnCallback(e: JQuery.TriggeredEvent, right: boolean): void;
    extendTurnCallback(e: JQuery.TriggeredEvent, right: boolean): void;
    completeExtendTurnCallback(e: JQuery.TriggeredEvent): void;
    graviticTurnRightCallback(e: JQuery.TriggeredEvent): void;
    graviticTurnLeftCallback(e: JQuery.TriggeredEvent): void;
    graviticTurnCallback(e: JQuery.TriggeredEvent, right: boolean): void;
    moveCallback(e: JQuery.TriggeredEvent): false | void;
    turnIntoPivotCallback(e: JQuery.TriggeredEvent, right: boolean): void;
}

export interface ShipMovementCallbacksConstructor {
    new (ship: Ship, updateCallback: (payload: ShipPayload) => void): ShipMovementCallbacks;
    prototype: ShipMovementCallbacks;
    gravRotateAsking?: boolean; //set while the rotate confirm is open, so a second click does not open another
    minesweepAsking?: boolean;  //the same for the Start Minesweeping confirm
}

export function createShipMovementCallbacks(): ShipMovementCallbacksConstructor {

    const ShipMovementCallbacks = function ShipMovementCallbacks(this: ShipMovementCallbacks, ship: Ship, updateCallback: (payload: ShipPayload) => void) {
        this.ship = ship;
        this.updateCallback = updateCallback;
    } as unknown as ShipMovementCallbacksConstructor;

    ShipMovementCallbacks.prototype.cancelCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        window.shipManager.movement.deleteMove(this.ship);
		/* r-click: undo all. Stops at the first step the mine sweep has made final (canCancelMove), and
		   whenever deleteMove removes nothing - a loop on "anything deletable?" alone spins forever when
		   that row is not the one deleteMove would take (MINE_DETECTION_PLAN.md T13). */
		if ((event as MouseEvent).which == 3) while (window.shipManager.movement.canCancelMove(this.ship)){
			let rowsBefore = this.ship.movement.length;
			window.shipManager.movement.deleteMove(this.ship);
			if (this.ship.movement.length === rowsBefore) break;
		}
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.detachCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        window.shipManager.movement.doDetach(this.ship);
        this.updateCallback({ ship: this.ship });
    };

    /* Minesweeping Mode on / off (MINE_DETECTION_PLAN.md Q7). The update redraws the icon in its new state. Turning it ON asks first, once
       per phase (mineSweep.needsModeWarning, user request 2026-12-12 - as the gravitic rotate does): Confirm turns it on, Cancel changes
       nothing. The state is read again on Confirm, as the phase may have moved on meanwhile. */
    ShipMovementCallbacks.prototype.minesweepCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        if (!window.mineSweep) return;
        if (!window.mineSweep.needsModeWarning(this.ship)) {
            window.mineSweep.toggleMode(this.ship);
            this.updateCallback({ ship: this.ship });
            return;
        }
        if (ShipMovementCallbacks.minesweepAsking) return;
        ShipMovementCallbacks.minesweepAsking = true;
        const self = this;
        const name = window.mineSweep.escape(this.ship.name || '');
        window.confirm.confirm('<span class="confirm-lead">Start Minesweeping' + (name ? ' with ' + name : '') 
            + '?</span><br>Each move actively checks for mines in range, however moves cannot then be cancelled.', function () {
            ShipMovementCallbacks.minesweepAsking = false;
            window.mineSweep.markModeWarned();
            if (window.mineSweep.getModeState(self.ship) === 'off') window.mineSweep.toggleMode(self.ship);
            self.updateCallback({ ship: self.ship });
        }, function () {
            ShipMovementCallbacks.minesweepAsking = false;
        });
    };

    ShipMovementCallbacks.prototype.morejinkCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        window.shipManager.movement.doJink(this.ship, 1);
        if ((event as MouseEvent).which == 3) while (window.shipManager.movement.canJink(this.ship, 1)) { //r-click: jink to max available (thrust / jinking limit)
            window.shipManager.movement.doJink(this.ship, 1);
        }
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.lessjinkCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        window.shipManager.movement.doJink(this.ship, -1);
        if ((event as MouseEvent).which == 3) while (window.shipManager.movement.canJink(this.ship, -1)) { //r-click: set jinking to 0, refunding all thrust
            window.shipManager.movement.doJink(this.ship, -1);
        }
        this.updateCallback({ ship: this.ship });
    };

    //An Expert Evader's Evade (Firing phase). The update redraws the movement UI without its icon.
    ShipMovementCallbacks.prototype.evadeCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        if (window.UI.shipMovement.checkUITimeout()) return false;
        window.shipManager.movement.doEvade(this.ship);
        window.jQuery("#movetooltip").remove(); //the icon hides under the pointer, which may never see a mouseleave
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.halfphaseCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        window.shipManager.movement.doHalfPhase(this.ship);
        this.updateCallback({ ship: this.ship });
    };

    //An Expert War Leader's icon in the Firing phase (OFFICERS_PLAN.md Stage 34): wait for a unit, stop waiting, or take a pick back. The update redraws it.
    ShipMovementCallbacks.prototype.warLeaderCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        if (window.officers) window.officers.toggleWarLeaderPick(this.ship);
        this.updateCallback({ ship: this.ship });
    };

    //An Expert Warrior's Charge (OFFICERS_PLAN.md Stage 28): wait for a target, stop waiting, or take a declared charge back. The update redraws the icon.
    ShipMovementCallbacks.prototype.chargeCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        window.shipManager.movement.toggleCharge(this.ship);
        this.updateCallback({ ship: this.ship });
    };

    /* An Expert Graviton Controller's rotation (OFFICERS_PLAN.md Stage 31): the server rolls the die (shipManager.movement.doGravRotate), and the
       rows it answers redraw the unit when they land. The roll can never be taken back, so a click asks first (user request 2026-12-07; it
       used to roll at once) - Confirm rolls, Cancel changes nothing. doGravRotate checks again, as the phase may have moved on meanwhile. */
    ShipMovementCallbacks.prototype.gravRotateCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        if (ShipMovementCallbacks.gravRotateAsking || !window.shipManager.movement.canGravRotate(this.ship)) return;
        ShipMovementCallbacks.gravRotateAsking = true;
        const self = this;
        const name = window.moveLock ? window.moveLock.escape(this.ship.name || '') : '';
        window.confirm.confirm('Rotate the gravitic drive' + (name ? ' of ' + name : '') + '?<br>A d6 decides the new facing, and this turn\'s fire is at -15%.'
            + '<br><span class="commit-confirm-q">This cannot be undone.</span>', function () {
            ShipMovementCallbacks.gravRotateAsking = false;
            window.shipManager.movement.doGravRotate(self.ship);
            self.updateCallback({ ship: self.ship });
        }, function () {
            ShipMovementCallbacks.gravRotateAsking = false;
        });
    };

    //A Redline Pilot's afterburners (OFFICERS_PLAN.md Stage 32): burn, or take the burn back while it is the last order. The update redraws the icon.
    ShipMovementCallbacks.prototype.redlineCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        window.shipManager.movement.toggleRedline(this.ship);
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.morecontractionCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        window.shipManager.movement.doContraction(this.ship, 1);
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.lesscontractionCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        window.shipManager.movement.doContraction(this.ship, -1);
        this.updateCallback({ ship: this.ship });
    };
	
    ShipMovementCallbacks.prototype.accelCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        if ((event as MouseEvent).which == 3 && window.gamedata.gamephase == -1 && this.ship.deploymove) { // r-click during deployment: set to max speed
            this.ship.deploymove.speed = 10;
        } else {
            window.shipManager.movement.changeSpeed(this.ship, true);
        }
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.deaccCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        if ((event as MouseEvent).which == 3 && window.gamedata.gamephase == -1 && this.ship.deploymove) { // r-click during deployment: set to min speed
            this.ship.deploymove.speed = 0;
        } else {
            window.shipManager.movement.changeSpeed(this.ship, false);
        }
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.rollCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();

        window.shipManager.movement.doRoll(this.ship);
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.emergencyrollCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();

        window.shipManager.movement.doEmergencyRoll(this.ship);
        this.updateCallback({ ship: this.ship });
    };
    
    ShipMovementCallbacks.prototype.pivotrightCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        this.pivotCallback(e, true);
    };

    ShipMovementCallbacks.prototype.pivotleftCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        this.pivotCallback(e, false);
    };

    ShipMovementCallbacks.prototype.pivotCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent, right: boolean) {
        if (window.UI.shipMovement.checkUITimeout()) return false;

        window.shipManager.movement.doPivot(this.ship, right);
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.rotateleftCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        this.rotateCallback(e, true);
    };

    ShipMovementCallbacks.prototype.rotaterightCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        this.rotateCallback(e, false);
    };

    ShipMovementCallbacks.prototype.rotateCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent, right: boolean) {
        e.stopPropagation();
        if (this.ship.base) {
            window.shipManager.movement.pickRotation(this.ship, right);
            this.updateCallback({ ship: this.ship });
        }
    };

    ShipMovementCallbacks.prototype.sliprightCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        this.slipCallback(e, true);
    };

    ShipMovementCallbacks.prototype.slipleftCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        this.slipCallback(e, false);
    };

    ShipMovementCallbacks.prototype.slipCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent, right: boolean) {
        window.shipManager.movement.doSlip(this.ship, right);
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.turnrightCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        this.turnCallback(e, true);
    };

    ShipMovementCallbacks.prototype.turnleftCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        this.turnCallback(e, false);
    };

    ShipMovementCallbacks.prototype.turnCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent, right: boolean) {
        window.shipManager.movement.doTurn(this.ship, right);
        this.updateCallback({ ship: this.ship });
    };

    //EXTENDED_TURNS_PLAN.md §5.3 - both open the thrust panel on the new row.
    ShipMovementCallbacks.prototype.extendTurnCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent, right: boolean) {
        window.shipManager.movement.doBeginExtendedTurn(this.ship, right);
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.completeExtendTurnCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        window.shipManager.movement.doCompleteExtendedTurn(this.ship);
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.graviticTurnRightCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        this.graviticTurnCallback(e, true);
    };

    ShipMovementCallbacks.prototype.graviticTurnLeftCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();
        this.graviticTurnCallback(e, false);
    };    

    ShipMovementCallbacks.prototype.graviticTurnCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent, right: boolean) {
        window.shipManager.movement.doGraviticTurn(this.ship, right);
        this.updateCallback({ ship: this.ship });
    };    

    ShipMovementCallbacks.prototype.moveCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent) {
        e.stopPropagation();

        if (window.UI.shipMovement.checkUITimeout()) return false;
		if ((event as MouseEvent).which == 3){ //r-click - move for all remaining movement
			window.shipManager.movement.doMoveFully(this.ship);
		}else{
			window.shipManager.movement.doMove(this.ship);
		}
        this.updateCallback({ ship: this.ship });
    };
	
    ShipMovementCallbacks.prototype.turnIntoPivotCallback = function (this: ShipMovementCallbacks, e: JQuery.TriggeredEvent, right: boolean) {
        e.stopPropagation();

        window.shipManager.movement.doIntoPivotTurn(this.ship, right);
        this.updateCallback({ ship: this.ship });
    };

    return ShipMovementCallbacks;
}
