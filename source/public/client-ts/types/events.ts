/*
 * Event payloads the phase strategies receive through PhaseDirector.relayEvent (Types holes 10).
 * Built from the dispatchers: webglScene's mouse/keyboard/zoom/scroll handlers and the
 * customEvent / uiEvents.relay calls in the UI and model code.
 */
type Any = any;

import type { Point } from './geometry';
import type { Offset } from '../model/hexagon/Offset';
import type { Ship } from '../model/ship';
import type { Fighter, ShipSystem, Weapon } from '../model/shipSystem';
import type { ShipCardDock } from '../UI/ShipTooltip';

/** webglScene's getPositionObject: a mouse position in view and game space, and the hex under it. */
export interface BoardPayload {
    view: Point;
    game: Point;
    hex: Offset; // always set for MouseDown/MouseMove/Click (getPositionObject's third argument)
    button?: number; // MouseDown and Click only
    ctrlKey?: boolean; // Click only
    altKey?: boolean;
    shiftKey?: boolean;
    metaKey?: boolean;
    dock?: ShipCardDock; // SelectFromShips.rowPayload adds where the opened card docks
    pickedShipId?: number; // 3D view: the ship whose model is under the mouse (webglScene pickModel); game and hex are its
}

/** SystemDataChanged: offlineAll / onlineAll send no system (onSystemDataChanged checks). */
export interface SystemDataChangedPayload {
    ship: Ship;
    system?: ShipSystem;
}

/** Keyboard actions (webglScene keyDown/keyUp): `up` true on key release. */
export interface KeyPayload {
    up?: boolean;
}

/** ZoomEvent from webglScene. */
export interface ZoomPayload {
    zoom: number;
    animationReady: boolean;
}

/** A ship and one of its systems (SystemClicked, SystemMouseOver, SystemDataChanged). */
export interface SystemPayload {
    ship: Ship;
    system: ShipSystem; // TYPE-ODDITY: FighterIcon and the ship window header pass the Ship itself as the system
    element?: HTMLElement; // event.target / currentTarget of the React icon
    showMenu?: boolean;
    showInfo?: boolean; // SystemMouseOver: false hides the info card
    craft?: Fighter; // FighterIcon: the craft hovered within its flight
}

/** StructureMouseOver from a ship window section header. */
export interface StructurePayload {
    ship: Ship;
    structure: ShipSystem | null; // getStructure(systems) may find none
    element: HTMLElement;
}

/** ShipEwChanged, ShipMovementChanged, CloseShipWindow. */
export interface ShipPayload {
    ship: Ship;
}

/** OpenShipWindowFor (fleet list, ship tooltip menu). */
export interface OpenShipWindowPayload {
    ship: Ship;
    select?: boolean; // also make it the selected ship
    toggle?: boolean; // close it when already open
}

/** ScrollToShip (fleet list, ship window EW, gamedata). */
export interface ScrollToShipPayload {
    shipId: number;
    select?: boolean;
}

/** EwRangeHover from the ship window EW panel. */
export interface EwRangeHoverPayload {
    shipId: number;
    type: string; // EW type, e.g. 'MDEW'
    active: boolean;
}

/** HexTargeted (weaponManager, ReinforcementEntry, base systems). */
export interface HexTargetedPayload {
    shooter?: Ship; // ReinforcementEntry sends none on purpose
    hexagon: Offset | null;
}

/** ShipTargeted (weaponManager and the split-shot weapons). */
export interface ShipTargetedPayload {
    shooter: Ship;
    target: Ship;
    weapons: Weapon[];
}

/** SplitOrderRemoved (weaponManager and the split-shot weapons). */
export interface SplitOrderRemovedPayload {
    shooter: Ship;
    target: Ship;
}
