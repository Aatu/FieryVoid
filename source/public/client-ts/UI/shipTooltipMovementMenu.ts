
// --- The legacy file's header ---
/* JUMP_POINTS_PLAN.md Stage 4 - the Movement phase's ship-tooltip menu.
 *
 * Movement had no menu of its own: MovementPhaseStrategy handed the plain ShipTooltipMenu
 * (one button, "Open ship details") to every tooltip it opened. This is the phase-specific
 * sibling of ShipTooltipInitialOrdersMenu and ShipTooltipFireMenu, and it carries exactly one
 * button today - JUMP OUT, offered only when the selected unit is standing in an open jump
 * vortex and entered its hex through the side the vortex faces (plan sections 2.2 and 2.5).
 *
 * The rule itself lives in shipManager.movement.canJumpOut; this file only draws the button.
 */
import type { ShipTooltipMenu, ShipTooltipMenuConstructor } from './shipTooltipMenu';
import type { Ship } from '../model/ship';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export interface ShipTooltipMovementMenu extends ShipTooltipMenu {
    getAllButtons(...args: Any[]): Any;
}

export interface ShipTooltipMovementMenuConstructor {
    new (...args: Any[]): ShipTooltipMovementMenu;
    prototype: ShipTooltipMovementMenu;
    buttons: Any;
}

export function createShipTooltipMovementMenu(ShipTooltipMenu: ShipTooltipMenuConstructor): ShipTooltipMovementMenuConstructor {

    const ShipTooltipMovementMenu = function ShipTooltipMovementMenu(this: ShipTooltipMovementMenu, selectedShip: Ship, targetedShip: Ship, turn: number) {
        ShipTooltipMenu.call(this, selectedShip, targetedShip, turn);
    } as unknown as ShipTooltipMovementMenuConstructor;

    ShipTooltipMovementMenu.prototype = Object.create(ShipTooltipMenu.prototype);

    ShipTooltipMovementMenu.buttons = [
        {
            className: "jumpOut",
            label: "Jump out", //the ship card's tile caption (SHIP_TOOLTIP_REDESIGN_PLAN.md §5.2)
            condition: [isSelf, canJumpOut],
            action: jumpOut,
            info: "Jump to Hyperspace"
        }
    ];

    //Phase buttons render BEFORE the base menu's openSCS, the same order the Initial Orders and
    //Fire menus use.
    ShipTooltipMovementMenu.prototype.getAllButtons = function (this: ShipTooltipMovementMenu) {
        return ShipTooltipMovementMenu.buttons.concat(ShipTooltipMenu.prototype.getAllButtons.call(this));
    };

    //Only ever offered for the unit that is actually plotting - clicking someone else's ship
    //while yours is selected opens a tooltip for THAT ship, and the button must not follow it.
    //MovementPhaseStrategy.canSelectShip already restricts selection to the active ini grouping,
    //so "the selected ship" is by definition a unit this player may move right now.
    function isSelf(this: ShipTooltipMovementMenu) {
        return this.selectedShip === this.targetedShip;
    }

    function canJumpOut(this: ShipTooltipMovementMenu) {
        return window.shipManager.movement.canJumpOut(this.targetedShip);
    }

    function jumpOut(this: ShipTooltipMovementMenu) {
        let ship = this.targetedShip;
        if (!window.shipManager.movement.doJumpOut(ship)) return;

        //Same refresh seam every movement button uses (webglScene dispatches to
        //PhaseStrategy.on<Name>): redraws the ship's plotted path, re-evaluates the Commit
        //button, and closes this tooltip via the onClickCallbacks sweep.
        window.webglScene.customEvent("ShipMovementChanged", { ship: ship });
    }

    return ShipTooltipMovementMenu;
}
