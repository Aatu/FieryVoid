import type { Ship } from './model/ship';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export interface ShipMovementCallbacks {
    ship: Any;
    updateCallback: Any;
    cancelCallback(...args: Any[]): Any;
    detachCallback(...args: Any[]): Any;
    minesweepCallback(...args: Any[]): Any;
    morejinkCallback(...args: Any[]): Any;
    lessjinkCallback(...args: Any[]): Any;
    evadeCallback(...args: Any[]): Any;
    halfphaseCallback(...args: Any[]): Any;
    warLeaderCallback(...args: Any[]): Any;
    chargeCallback(...args: Any[]): Any;
    gravRotateCallback(...args: Any[]): Any;
    redlineCallback(...args: Any[]): Any;
    morecontractionCallback(...args: Any[]): Any;
    lesscontractionCallback(...args: Any[]): Any;
    accelCallback(...args: Any[]): Any;
    deaccCallback(...args: Any[]): Any;
    rollCallback(...args: Any[]): Any;
    emergencyrollCallback(...args: Any[]): Any;
    pivotrightCallback(...args: Any[]): Any;
    pivotleftCallback(...args: Any[]): Any;
    pivotCallback(...args: Any[]): Any;
    rotateleftCallback(...args: Any[]): Any;
    rotaterightCallback(...args: Any[]): Any;
    rotateCallback(...args: Any[]): Any;
    sliprightCallback(...args: Any[]): Any;
    slipleftCallback(...args: Any[]): Any;
    slipCallback(...args: Any[]): Any;
    turnrightCallback(...args: Any[]): Any;
    turnleftCallback(...args: Any[]): Any;
    turnCallback(...args: Any[]): Any;
    extendTurnCallback(...args: Any[]): Any;
    completeExtendTurnCallback(...args: Any[]): Any;
    graviticTurnRightCallback(...args: Any[]): Any;
    graviticTurnLeftCallback(...args: Any[]): Any;
    graviticTurnCallback(...args: Any[]): Any;
    moveCallback(...args: Any[]): Any;
    turnIntoPivotCallback(...args: Any[]): Any;
    [member: string]: Any;
}

export interface ShipMovementCallbacksConstructor {
    new (...args: Any[]): ShipMovementCallbacks;
    prototype: ShipMovementCallbacks;
}

export function createShipMovementCallbacks(): ShipMovementCallbacksConstructor {

    const ShipMovementCallbacks = function ShipMovementCallbacks(this: ShipMovementCallbacks, ship: Ship, updateCallback?: Any) {
        this.ship = ship;
        this.updateCallback = updateCallback;
    } as unknown as ShipMovementCallbacksConstructor;

    ShipMovementCallbacks.prototype.cancelCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        window.shipManager.movement.deleteMove(this.ship);
		/* r-click: undo all. Stops at the first step the mine sweep has made final (canCancelMove), and
		   whenever deleteMove removes nothing - a loop on "anything deletable?" alone spins forever when
		   that row is not the one deleteMove would take (MINE_DETECTION_PLAN.md T13). */
		if ((event as Any).which == 3) while (window.shipManager.movement.canCancelMove(this.ship)){
			let rowsBefore = this.ship.movement.length;
			window.shipManager.movement.deleteMove(this.ship);
			if (this.ship.movement.length === rowsBefore) break;
		}
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.detachCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        window.shipManager.movement.doDetach(this.ship);
        this.updateCallback({ ship: this.ship });
    };

    //Minesweeping Mode on / off (MINE_DETECTION_PLAN.md Q7). The update redraws the icon in its new state.
    ShipMovementCallbacks.prototype.minesweepCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        if (window.mineSweep) window.mineSweep.toggleMode(this.ship);
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.morejinkCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        window.shipManager.movement.doJink(this.ship, 1);
        if ((event as Any).which == 3) while (window.shipManager.movement.canJink(this.ship, 1)) { //r-click: jink to max available (thrust / jinking limit)
            window.shipManager.movement.doJink(this.ship, 1);
        }
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.lessjinkCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        window.shipManager.movement.doJink(this.ship, -1);
        if ((event as Any).which == 3) while (window.shipManager.movement.canJink(this.ship, -1)) { //r-click: set jinking to 0, refunding all thrust
            window.shipManager.movement.doJink(this.ship, -1);
        }
        this.updateCallback({ ship: this.ship });
    };

    //An Expert Evader's Evade (Firing phase). The update redraws the movement UI without its icon.
    ShipMovementCallbacks.prototype.evadeCallback = function (this: ShipMovementCallbacks, e?: Any) {
        if (window.UI.shipMovement.checkUITimeout()) return false;
        window.shipManager.movement.doEvade(this.ship);
        window.jQuery("#movetooltip").remove(); //the icon hides under the pointer, which may never see a mouseleave
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.halfphaseCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        window.shipManager.movement.doHalfPhase(this.ship);
        this.updateCallback({ ship: this.ship });
    };

    //An Expert War Leader's icon in the Firing phase (OFFICERS_PLAN.md Stage 34): wait for a unit, stop waiting, or take a pick back. The update redraws it.
    ShipMovementCallbacks.prototype.warLeaderCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        if (window.officers) window.officers.toggleWarLeaderPick(this.ship);
        this.updateCallback({ ship: this.ship });
    };

    //An Expert Warrior's Charge (OFFICERS_PLAN.md Stage 28): wait for a target, stop waiting, or take a declared charge back. The update redraws the icon.
    ShipMovementCallbacks.prototype.chargeCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        window.shipManager.movement.toggleCharge(this.ship);
        this.updateCallback({ ship: this.ship });
    };

    /* An Expert Graviton Controller's rotation (OFFICERS_PLAN.md Stage 31): the server rolls the die (shipManager.movement.doGravRotate), and the
       rows it answers redraw the unit when they land. No confirm - a click rolls (the user's note). */
    ShipMovementCallbacks.prototype.gravRotateCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        window.shipManager.movement.doGravRotate(this.ship);
        this.updateCallback({ ship: this.ship });
    };

    //A Redline Pilot's afterburners (OFFICERS_PLAN.md Stage 32): burn, or take the burn back while it is the last order. The update redraws the icon.
    ShipMovementCallbacks.prototype.redlineCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        window.shipManager.movement.toggleRedline(this.ship);
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.morecontractionCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        window.shipManager.movement.doContraction(this.ship, 1);
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.lesscontractionCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        window.shipManager.movement.doContraction(this.ship, -1);
        this.updateCallback({ ship: this.ship });
    };
	
    ShipMovementCallbacks.prototype.accelCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        if ((event as Any).which == 3 && window.gamedata.gamephase == -1 && this.ship.deploymove) { // r-click during deployment: set to max speed
            this.ship.deploymove.speed = 10;
        } else {
            window.shipManager.movement.changeSpeed(this.ship, true);
        }
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.deaccCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        if ((event as Any).which == 3 && window.gamedata.gamephase == -1 && this.ship.deploymove) { // r-click during deployment: set to min speed
            this.ship.deploymove.speed = 0;
        } else {
            window.shipManager.movement.changeSpeed(this.ship, false);
        }
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.rollCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();

        window.shipManager.movement.doRoll(this.ship);
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.emergencyrollCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();

        window.shipManager.movement.doEmergencyRoll(this.ship);
        this.updateCallback({ ship: this.ship });
    };
    
    ShipMovementCallbacks.prototype.pivotrightCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        this.pivotCallback(e, true);
    };

    ShipMovementCallbacks.prototype.pivotleftCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        this.pivotCallback(e, false);
    };

    ShipMovementCallbacks.prototype.pivotCallback = function (this: ShipMovementCallbacks, e?: Any, right?: Any) {
        if (window.UI.shipMovement.checkUITimeout()) return false;

        window.shipManager.movement.doPivot(this.ship, right);
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.rotateleftCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        this.rotateCallback(e, true);
    };

    ShipMovementCallbacks.prototype.rotaterightCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        this.rotateCallback(e, false);
    };

    ShipMovementCallbacks.prototype.rotateCallback = function (this: ShipMovementCallbacks, e?: Any, right?: Any) {
        e.stopPropagation();
        if (this.ship.base) {
            window.shipManager.movement.pickRotation(this.ship, right);
            this.updateCallback({ ship: this.ship });
        }
    };

    ShipMovementCallbacks.prototype.sliprightCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        this.slipCallback(e, true);
    };

    ShipMovementCallbacks.prototype.slipleftCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        this.slipCallback(e, false);
    };

    ShipMovementCallbacks.prototype.slipCallback = function (this: ShipMovementCallbacks, e?: Any, right?: Any) {
        window.shipManager.movement.doSlip(this.ship, right);
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.turnrightCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        this.turnCallback(e, true);
    };

    ShipMovementCallbacks.prototype.turnleftCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        this.turnCallback(e, false);
    };

    ShipMovementCallbacks.prototype.turnCallback = function (this: ShipMovementCallbacks, e?: Any, right?: Any) {
        window.shipManager.movement.doTurn(this.ship, right);
        this.updateCallback({ ship: this.ship });
    };

    //EXTENDED_TURNS_PLAN.md §5.3 - both open the thrust panel on the new row.
    ShipMovementCallbacks.prototype.extendTurnCallback = function (this: ShipMovementCallbacks, e?: Any, right?: Any) {
        window.shipManager.movement.doBeginExtendedTurn(this.ship, right);
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.completeExtendTurnCallback = function (this: ShipMovementCallbacks, e?: Any) {
        window.shipManager.movement.doCompleteExtendedTurn(this.ship);
        this.updateCallback({ ship: this.ship });
    };

    ShipMovementCallbacks.prototype.graviticTurnRightCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        this.graviticTurnCallback(e, true);
    };

    ShipMovementCallbacks.prototype.graviticTurnLeftCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();
        this.graviticTurnCallback(e, false);
    };    

    ShipMovementCallbacks.prototype.graviticTurnCallback = function (this: ShipMovementCallbacks, e?: Any, right?: Any) {
        window.shipManager.movement.doGraviticTurn(this.ship, right);
        this.updateCallback({ ship: this.ship });
    };    

    ShipMovementCallbacks.prototype.moveCallback = function (this: ShipMovementCallbacks, e?: Any) {
        e.stopPropagation();

        if (window.UI.shipMovement.checkUITimeout()) return false;
		if ((event as Any).which == 3){ //r-click - move for all remaining movement
			window.shipManager.movement.doMoveFully(this.ship);
		}else{
			window.shipManager.movement.doMove(this.ship);
		}
        this.updateCallback({ ship: this.ship });
    };
	
    ShipMovementCallbacks.prototype.turnIntoPivotCallback = function (this: ShipMovementCallbacks, e?: Any, right?: Any) {
        e.stopPropagation();

        window.shipManager.movement.doIntoPivotTurn(this.ship, right);
        this.updateCallback({ ship: this.ship });
    };

    return ShipMovementCallbacks;
}
