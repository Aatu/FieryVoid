
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

import { legacyBareGlobal } from '../legacyCompat';
import type { Point } from '../types/geometry';
import type { Ship } from '../model/ship';
import type { MovementEntry } from '../types/entries';
import { getLastMove } from '../model/accessors';
import type { ShipMovementCallbacks } from '../ShipMovementCallbacks';
import type { ChargeState, GravRotateState, RedlineState } from '../movement';
import type { MinesweepModeState } from '../mineSweep';
import type { WarLeaderState } from '../officers';
import { movementIconUrl, type MovementIconColours } from './movementIcons';

type El = JQuery<HTMLElement>;

/** drawUIElement's `after`: draws over the finished art (the Charge / War Leader crosshair). */
export type ArtOverlay = (canvas: CanvasRenderingContext2D, box: number) => void;

/** window.UI.shipMovement: the movement-order icons around the selected ship (thrust, turn, slip, pivot,
    roll, jink, ...). The element handles are found by initMoveUI and callbackHandler is set by
    drawShipMovementUI; until then they are null or absent (TYPE-ODDITY: typed as always there, read
    unguarded once the UI has been drawn). */
/** What createUI's literal holds: the same members, any of them still missing or null. */
type ShipMovementUIInit = { [K in keyof ShipMovementUI]?: ShipMovementUI[K] | null };

export interface ShipMovementUI extends MovementIconColours {
    extendedTurnColour: string;
    extendedTurnArrowColour: string;
    extendedTurnOpacity: number;
    minesweepIcon: string;
    minesweepOffOpacity: number;
    minesweepGlowColour: string;
    minesweepUnavailableOpacity: number;
    minesweepGap: number;
    chargeIcon: string;
    chargeColour: string;
    chargeOffOpacity: number;
    chargeGlowColour: string;
    chargeReticleColour: string;
    chargeTargetOpacity: number;
    chargeLockedOpacity: number;
    warLeaderIcon: string;
    warLeaderDistance: number;
    warLeaderColour: string;
    warLeaderWrathColour: string;
    warLeaderGloryColour: string;
    warLeaderOffOpacity: number;
    warLeaderGlowColour: string;
    warLeaderTargetOpacity: number;
    gravRotateIcon: string;
    gravRotateReadyOpacity: number;
    gravRotateGlowColour: string;
    redlineIcon: string;
    redlineFlightDistance: number;
    redlineReadyOpacity: number;
    redlineGlowColour: string;
    redlineCoolingOpacity: number;
    redlineCoolingFilter: string;
    redlinePivotColour: string;

    iniated: boolean;
    lastUITime: number | null;
    currentPosition: Point | null;
    currentHeading: number | null;
    callbackHandler: ShipMovementCallbacks; // set by drawShipMovementUI

    // initMoveUI's element handles (#shipMovementUI and its icons)
    uiElement: El;
    moveElement: El;
    speedElement: El;
    turnleftElement: El;
    turnrightElement: El;
    extendTurnLeftElement: El;
    extendTurnRightElement: El;
    completeExtendTurnLeftElement: El;
    completeExtendTurnRightElement: El;
    graviticTurnLeftElement: El;
    graviticTurnRightElement: El;
    turnIntoPivotLeftElement: El;
    turnIntoPivotRightElement: El;
    slipleftElement: El;
    sliprightElement: El;
    pivotleftElement: El;
    pivotLeftActiveElement: El;
    pivotrightElement: El;
    pivotRightActiveElement: El;
    rotateleftElement: El;
    rotaterightElement: El;
    rollElement: El;
    emergencyrollElement: El;
    rollActiveElement: El;
    jinkElement: El;
    jinkvalueElement: El;
    evadeElement: El;
    accElement: El;
    deaccElement: El;
    morejinkElement: El;
    lessjinkElement: El;
    cancelElement: El;
    detachElement: El;
    minesweepElement: El;
    halfphaseElement: El;
    chargeElement: El;
    warLeaderElement: El;
    gravRotateElement: El;
    redlineElement: El;
    contractionElement: El;
    morecontractionElement: El;
    lesscontractionElement: El;
    contractionvalueElement: El;

    initMoveUI(): void;
    checkUITimeout(): boolean;
    eventmask(e: JQuery.TriggeredEvent & { handled?: boolean }): void;
    // The icons' click handlers (a few return false to drop a tap's second event)
    cancelCallback(e: JQuery.TriggeredEvent): void;
    detachCallback(e: JQuery.TriggeredEvent): void;
    minesweepCallback(e: JQuery.TriggeredEvent): false | void;
    morejinkCallback(e: JQuery.TriggeredEvent): void;
    lessjinkCallback(e: JQuery.TriggeredEvent): void;
    evadeCallback(e: JQuery.TriggeredEvent): void;
    halfphaseCallback(e: JQuery.TriggeredEvent): void;
    chargeCallback(e: JQuery.TriggeredEvent): false | void;
    warLeaderCallback(e: JQuery.TriggeredEvent): false | void;
    gravRotateCallback(e: JQuery.TriggeredEvent): false | void;
    redlineCallback(e: JQuery.TriggeredEvent): false | void;
    morecontractionCallback(e: JQuery.TriggeredEvent): void;
    lesscontractionCallback(e: JQuery.TriggeredEvent): void;
    accelCallback(e: JQuery.TriggeredEvent): void;
    deaccCallback(e: JQuery.TriggeredEvent): void;
    rollCallback(e: JQuery.TriggeredEvent): void;
    emergencyrollCallback(e: JQuery.TriggeredEvent): void;
    pivotrightCallback(e: JQuery.TriggeredEvent): void;
    pivotleftCallback(e: JQuery.TriggeredEvent): void;
    pivotCallback(e: JQuery.TriggeredEvent, right: boolean): void;
    rotateleftCallback(e: JQuery.TriggeredEvent): void;
    rotaterightCallback(e: JQuery.TriggeredEvent): void;
    rotateCallback(e: JQuery.TriggeredEvent, right: boolean): void;
    sliprightCallback(e: JQuery.TriggeredEvent): void;
    slipleftCallback(e: JQuery.TriggeredEvent): void;
    slipCallback(e: JQuery.TriggeredEvent, right: boolean): void;
    turnrightCallback(e: JQuery.TriggeredEvent): void;
    turnleftCallback(e: JQuery.TriggeredEvent): void;
    turnCallback(e: JQuery.TriggeredEvent, right: boolean): void;
    extendTurnRightCallback(e: JQuery.TriggeredEvent): void;
    extendTurnLeftCallback(e: JQuery.TriggeredEvent): void;
    completeExtendTurnCallback(e: JQuery.TriggeredEvent): void;
    moveCallback(e: JQuery.TriggeredEvent): void;
    turnIntoPivotLeftCallback(e: JQuery.TriggeredEvent): void;
    turnIntoPivotRightCallback(e: JQuery.TriggeredEvent): void;
    graviticTurnRightCallback(e: JQuery.TriggeredEvent): void;
    graviticTurnLeftCallback(e: JQuery.TriggeredEvent): void;
    graviticTurnCallback(e: JQuery.TriggeredEvent, right: boolean): void;

    /** Draws the icons for `ship`; false when a confirm dialog is open in the Movement phase (or the Firing phase, for a flight). */
    drawShipMovementUI(ship: Ship, callbackHandler: ShipMovementCallbacks): boolean;
    drawExtendedTurnIcons(ship: Ship, right: boolean, completeSide: boolean | null, pos: Point, s: number, dis: number, angle: number, shipHeading: number): void;
    // The draw...Icon helpers return whether the icon was drawn
    drawMinesweepIcon(ship: Ship, pos: Point, dis: number, angle: number): boolean;
    drawChargeIcon(ship: Ship, pos: Point, angle: number): boolean;
    drawWarLeaderIcon(ship: Ship, pos: Point, angle: number): boolean;
    drawGravRotateIcon(ship: Ship, pos: Point, angle: number): boolean;
    drawRedlineIcon(ship: Ship, pos: Point, dis: number, angle: number): boolean;
    pivotArrowTint(element: El, redline: boolean, plain: string): string | undefined;
    turnArrowTint(element: El, snap: boolean, plain: string): string | undefined;
    drawChargeReticle: ArtOverlay;
    /** transform (3D view): a CSS transform laying the UI flat on the board (flatOverlay.ts) in place of rotate(heading); heading then turns only the figures. */
    reposition(position: Point, heading: number, transform?: string): void;
    drawUIimage(canvas: CanvasRenderingContext2D, path: string, s: number, angle: number, box: number, tint?: string | null, after?: ArtOverlay | null): void;
    drawUIElement(e: El, x: number, y: number, s: number, dis: number, angle: number, path: string, canvasid: string, shipHeading: number, hit?: number, tint?: string | null, after?: ArtOverlay | null): void;
    hide(): void;
    show(): void;
}

/** The flat transform reposition last set on the movement UI (3D view), so a change of it alone redraws. */
const flatTransform = new WeakMap<HTMLElement, string | undefined>();

export function createUI(): { shipMovement: ShipMovementUI } {
/* The image each canvas drew last: a load that fires after a later draw of the same canvas began paints nothing (legacy let a late
   image from an earlier draw paint over the later one). */
const latestImage = new WeakMap<CanvasRenderingContext2D, HTMLImageElement>();
/* PNG art still in the movement icons' old one-colour green (the movement buttons themselves are SVG - movementIcons.ts):
   drawUIimage paints it in iconColour unless the caller tints it itself. */
const greenArt = new Set(["img/chargeIcon.png"]);
return {

    shipMovement: {

        /* ⭐ THE MOVEMENT BUTTONS' COLOURS (the SVG art in movementIcons.ts). Every button has a dark outline (iconOutline): the light
           fills stand out on space, the green selection marker and dark hulls, the outline on light hulls. The numbers written over the
           move arrow, jink and contraction are black (tactical.css); so is the hover (a lighter shade). Any CSS colour string works. */
        iconColour: "#ffc94a",
        iconOutline: "#101418",
        //a pivot or roll under way (the Stop Pivoting / Stop Rolling buttons)
        iconActiveColour: "#b8f060",
        //the plus and minus (speed, jink, contraction): the filled circle, and the sign in it
        plusMinusColour: "#ffc94a",
        plusMinusSignColour: "#101418",
        graviticColour: "#d0a8ff",
        detachColour: "#5fc8e8",
        cancelColour: "#ff5a4a",
        emergencyMarkColour: "#ff4a3a",

        /* ⭐ THE EXTENDED-TURN COLOURS (EXTENDED_TURNS_PLAN.md §5.1). extendedTurnColour is the thrust panel's
           "owed next turn" figures (ShipThrust.tsx): text, so it stays bright. Any CSS colour string works
           ("#ff8c00", "orange", "rgb(255, 140, 0)"). */
        extendedTurnColour: "#ff8c00",
        /* The Begin and Complete Extended Turn icons: the turn arrows' own art painted in this colour. Darker than the
           panel's (user 2026-12-20), so they stand apart from the plain yellow turn arrows beside them. */
        extendedTurnArrowColour: "#a84400",

        /* ...and their opacity, 0 (invisible) to 1 (as drawn). 1 matches the other movement icons,
           whose art is itself slightly see-through. Applies to the icons only, not the panel text. */
        extendedTurnOpacity: 0.7,

        /* ⭐ THE MINESWEEPING MODE ICON (MINE_DETECTION_PLAN.md Q7, §6.8): the art, how faint it is while
           the mode is OFF (0-1), and the purple glow around it while it is ON. Change them here. */
        minesweepIcon: "img/mineIcon.png",
        minesweepOffOpacity: 0.8,
        minesweepGlowColour: "#b77df0",
        //...and fainter still once the unit has moved into a hex with the mode off, when it can no longer be turned on.
        minesweepUnavailableOpacity: 0.3,
        //...and the space in px between it and the roll icon / jink + astern of it.
        minesweepGap: 12,

        /* ⭐ THE CHARGE ICON (OFFICERS_PLAN.md Stage 28, an Expert Warrior's; user requests after play test 4509): the art - in the
           movement icons' green until a unit is locked -, the colour it is painted in once one is (red; the turn arrows offering the
           charge's snap turn and the crosshair on the unit charged wear it too - ShipIcon.setChargeMarked), how faint it is while a charge
           may be declared but is not, the glow while it waits for the enemy unit to be clicked (pulsing - tactical.css) or holds one
           (steady), the crosshair laid over the art once it holds one, and how see-through the crosshair on the unit charged is (0
           invisible - 1 solid). Change them here. */
        chargeIcon: "img/chargeIcon.png",
        chargeColour: "#e8432e",
        chargeOffOpacity: 0.85,
        chargeGlowColour: "#ffb347",
        chargeReticleColour: "#fff4dc",
        chargeTargetOpacity: 0.6,
        //...and fainter once the run has begun, when it can no longer be taken back
        chargeLockedOpacity: 0.75,

        /* ⭐ THE WAR LEADER ICON (OFFICERS_PLAN.md Stage 34, an Expert War Leader's Wrath and Center of Glory in the Firing phase; user request
           2026-10-29): the art (white, painted in one of these), its yellow while nothing is picked, the red once an enemy unit is his wrath and
           the green once a unit of his fleet is the center of glory - the crosshairs on those units wear the same two
           (ShipIcon.setWarLeaderMarked; the wrath's a deeper red than the Charge's, as a Drazi ship may carry both) -, how faint it is while
           nothing is picked, its glow while it waits for the unit to be clicked (pulsing - tactical.css), and how see-through the crosshairs
           are (0 invisible - 1 solid). Change them here. */
        warLeaderIcon: "img/warLeader.png",
        //...and how far astern of the ship's centre it stands, in px (was 42 - user, game 4523: too close to the ship icon)
        warLeaderDistance: 80,
        warLeaderColour: "#f2c230",
        warLeaderWrathColour: "#c8143c",
        warLeaderGloryColour: "#3cc84e",
        warLeaderOffOpacity: 0.85,
        warLeaderGlowColour: "#ffe08a",
        warLeaderTargetOpacity: 0.65,

        /* ⭐ THE GRAVITIC ROTATE ICON (OFFICERS_PLAN.md Stage 31, an Expert Graviton Controller's gravitic drive rotation): the art - in the gravitic
           turn arrows' yellow -, how faint it is while the rotation may be made (a click rolls the die), and the glow it wears once the drive
           has been rotated this turn (when it is no longer clickable). Change them here. */
        gravRotateIcon: "img/rotateIcon.png",
        gravRotateReadyOpacity: 0.85,
        gravRotateGlowColour: "#f2d27a",

        /* ⭐ THE REDLINE ICON (OFFICERS_PLAN.md Stage 32, a Redline Pilot's afterburners): the art (the user's), how far astern of the flight's
           centre it stands in px (before the jink stack - user, play test 4515), how faint it is while the flight may burn, the glow it wears while
           burning, how it looks on the turn after, while the engines cool (not clickable), and the red the pivot arrows wear in the Firing phase
           while a pivot would be his, made without the thrust (pivotArrowTint - the Charge's snap-turn red). Change them here. */
        redlineIcon: "img/redlineIcon.png",
        redlineFlightDistance: 61,
        redlineReadyOpacity: 0.85,
        redlineGlowColour: "#ff7a1a",
        redlineCoolingOpacity: 0.8,
        redlineCoolingFilter: "grayscale(1) brightness(1.5)",
        redlinePivotColour: "#e8432e",

        iniated: false,
        moveElement: null,
        turnleftElement: null,
        turnrightElement: null,
        slipleftElement: null,
        sliprightElement: null,
        uiElement: null,
        lastUITime: null,
        currentPosition: null,
        currentHeading: null,

        halfphaseElement: null,
        contractionElement: null,
        morecontractionElement: null,
        lesscontractionElement: null,
        emergencyrollElement: null,


        initMoveUI: function initMoveUI() {
            if (window.UI.shipMovement.iniated == true) return;

            console.log("INIT")

            window.UI.shipMovement.uiElement = window.$("#shipMovementUI");
            let ui = window.UI.shipMovement.uiElement;
            window.UI.shipMovement.moveElement = window.$("#move", ui);
            window.UI.shipMovement.speedElement = window.UI.shipMovement.moveElement.find(".speedvalue");
            window.UI.shipMovement.turnleftElement = window.$("#turnleft", ui);
            window.UI.shipMovement.turnrightElement = window.$("#turnright", ui);

            window.UI.shipMovement.extendTurnLeftElement = window.$("#extendTurnLeft", ui);
            window.UI.shipMovement.extendTurnRightElement = window.$("#extendTurnRight", ui);
            window.UI.shipMovement.completeExtendTurnLeftElement = window.$("#completeExtendTurnLeft", ui);
            window.UI.shipMovement.completeExtendTurnRightElement = window.$("#completeExtendTurnRight", ui);

            window.UI.shipMovement.graviticTurnLeftElement = window.$("#graviticTurnLeft", ui);
            window.UI.shipMovement.graviticTurnRightElement = window.$("#graviticTurnRight", ui);            

            window.UI.shipMovement.turnIntoPivotLeftElement = window.$("#turnIntoPivotLeft", ui);
            window.UI.shipMovement.turnIntoPivotRightElement = window.$("#turnIntoPivotRight", ui);

            window.UI.shipMovement.slipleftElement = window.$("#slipleft", ui);
            window.UI.shipMovement.sliprightElement = window.$("#slipright", ui);

            window.UI.shipMovement.pivotleftElement = window.$("#pivotleft", ui);
            window.UI.shipMovement.pivotLeftActiveElement = window.$("#pivotLeftActive", ui);
            window.UI.shipMovement.pivotrightElement = window.$("#pivotright", ui);
            window.UI.shipMovement.pivotRightActiveElement = window.$("#pivotRightActive", ui);

            window.UI.shipMovement.rotateleftElement = window.$("#rotateleft", ui);
            window.UI.shipMovement.rotaterightElement = window.$("#rotateright", ui);

            window.UI.shipMovement.rollElement = window.$("#roll", ui);
            window.UI.shipMovement.emergencyrollElement = window.$("#emergencyroll", ui);
            window.UI.shipMovement.rollActiveElement = window.$("#rollActive", ui);

            window.UI.shipMovement.jinkElement = window.$("#jink", ui);
            window.UI.shipMovement.jinkvalueElement = window.UI.shipMovement.jinkElement.find(".jinkvalue");
            window.UI.shipMovement.evadeElement = window.$("#evade", ui);

            window.UI.shipMovement.accElement = window.$("#accelerate", ui);
            window.UI.shipMovement.deaccElement = window.$("#deaccelerate", ui);

            window.UI.shipMovement.morejinkElement = window.$("#morejink", ui);
            window.UI.shipMovement.lessjinkElement = window.$("#lessjink", ui);
            window.UI.shipMovement.cancelElement = window.$("#cancel", ui);
            window.UI.shipMovement.detachElement = window.$("#detach", ui);
            window.UI.shipMovement.minesweepElement = window.$("#minesweep", ui);

            window.UI.shipMovement.halfphaseElement = window.$("#halfphase", ui);
            window.UI.shipMovement.chargeElement = window.$("#charge", ui);
            window.UI.shipMovement.warLeaderElement = window.$("#warLeader", ui);
            window.UI.shipMovement.gravRotateElement = window.$("#gravRotate", ui);
            window.UI.shipMovement.redlineElement = window.$("#redline", ui);

            window.UI.shipMovement.contractionElement = window.$("#contraction", ui);
            window.UI.shipMovement.morecontractionElement = window.$("#morecontraction", ui);
            window.UI.shipMovement.lesscontractionElement = window.$("#lesscontraction", ui);
            window.UI.shipMovement.contractionvalueElement = window.UI.shipMovement.contractionElement.find(".contractionvalue");

            window.UI.shipMovement.cancelElement.on("click touchstart contextmenu", window.UI.shipMovement.cancelCallback);
            window.UI.shipMovement.detachElement.on("click touchstart contextmenu", window.UI.shipMovement.detachCallback);
            window.UI.shipMovement.minesweepElement.on("click touchstart", window.UI.shipMovement.minesweepCallback);
            window.UI.shipMovement.moveElement.on("click touchstart contextmenu", window.UI.shipMovement.moveCallback);

            window.UI.shipMovement.turnrightElement.on("click touchstart", window.UI.shipMovement.turnrightCallback);
            window.UI.shipMovement.turnleftElement.on("click touchstart", window.UI.shipMovement.turnleftCallback);

            window.UI.shipMovement.extendTurnRightElement.on("click touchstart", window.UI.shipMovement.extendTurnRightCallback);
            window.UI.shipMovement.extendTurnLeftElement.on("click touchstart", window.UI.shipMovement.extendTurnLeftCallback);
            window.UI.shipMovement.completeExtendTurnRightElement.on("click touchstart", window.UI.shipMovement.completeExtendTurnCallback);
            window.UI.shipMovement.completeExtendTurnLeftElement.on("click touchstart", window.UI.shipMovement.completeExtendTurnCallback);
            window.UI.shipMovement.sliprightElement.on("click touchstart", window.UI.shipMovement.sliprightCallback);
            window.UI.shipMovement.slipleftElement.on("click touchstart", window.UI.shipMovement.slipleftCallback);

            window.UI.shipMovement.pivotleftElement.on("click touchstart", window.UI.shipMovement.pivotleftCallback);
            window.UI.shipMovement.pivotLeftActiveElement.on("click touchstart", window.UI.shipMovement.pivotleftCallback);
            window.UI.shipMovement.pivotrightElement.on("click touchstart", window.UI.shipMovement.pivotrightCallback);
            window.UI.shipMovement.pivotRightActiveElement.on("click touchstart", window.UI.shipMovement.pivotrightCallback);

            window.UI.shipMovement.rotateleftElement.on("click touchstart", window.UI.shipMovement.rotateleftCallback);
            window.UI.shipMovement.rotaterightElement.on("click touchstart", window.UI.shipMovement.rotaterightCallback);

            window.UI.shipMovement.rollElement.on("click touchstart", window.UI.shipMovement.rollCallback);
            window.UI.shipMovement.rollActiveElement.on("click touchstart", window.UI.shipMovement.rollCallback);
            window.UI.shipMovement.emergencyrollElement.on("click touchstart", window.UI.shipMovement.emergencyrollCallback);

            window.UI.shipMovement.accElement.on("click touchstart contextmenu", window.UI.shipMovement.accelCallback);
            window.UI.shipMovement.deaccElement.on("click touchstart contextmenu", window.UI.shipMovement.deaccCallback);

            window.UI.shipMovement.morejinkElement.on("click touchstart contextmenu", window.UI.shipMovement.morejinkCallback);
            window.UI.shipMovement.lessjinkElement.on("click touchstart contextmenu", window.UI.shipMovement.lessjinkCallback);
            window.UI.shipMovement.evadeElement.on("click touchstart", window.UI.shipMovement.evadeCallback);

            window.UI.shipMovement.halfphaseElement.on("click touchstart", window.UI.shipMovement.halfphaseCallback);
            window.UI.shipMovement.chargeElement.on("click touchstart", window.UI.shipMovement.chargeCallback);
            window.UI.shipMovement.warLeaderElement.on("click touchstart", window.UI.shipMovement.warLeaderCallback);
            window.UI.shipMovement.gravRotateElement.on("click touchstart", window.UI.shipMovement.gravRotateCallback);
            window.UI.shipMovement.redlineElement.on("click touchstart", window.UI.shipMovement.redlineCallback);

            window.UI.shipMovement.morecontractionElement.on("click touchstart", window.UI.shipMovement.morecontractionCallback);
            window.UI.shipMovement.lesscontractionElement.on("click touchstart", window.UI.shipMovement.lesscontractionCallback);

            window.UI.shipMovement.turnIntoPivotLeftElement.on("click touchstart", window.UI.shipMovement.turnIntoPivotLeftCallback);
            window.UI.shipMovement.turnIntoPivotRightElement.on("click touchstart", window.UI.shipMovement.turnIntoPivotRightCallback);

            window.UI.shipMovement.graviticTurnLeftElement.on("click touchstart", window.UI.shipMovement.graviticTurnLeftCallback);
            window.UI.shipMovement.graviticTurnRightElement.on("click touchstart", window.UI.shipMovement.graviticTurnRightCallback);            

            window.jQuery('#shipMovementUI div').on('mousedown touchend touchmove', cancelEvent);
            window.jQuery('#shipMovementUI div').on('mouseup touchend touchmove', cancelEvent);
            (window.UI.shipMovement.uiElement[0] as HTMLElement).addEventListener('contextmenu', function (e: MouseEvent) {
                e.preventDefault();
            }, true);

            function cancelEvent(e: JQuery.TriggeredEvent) {
                e.preventDefault();
                e.stopPropagation();
            }

            window.UI.shipMovement.iniated = true;
        },

        checkUITimeout: function checkUITimeout() {
            if (window.UI.shipMovement.lastUITime == null) {
                window.UI.shipMovement.lastUITime = new Date().getTime();
                return false;
            }

            let answer = new Date().getTime() - window.UI.shipMovement.lastUITime;

            window.UI.shipMovement.lastUITime = new Date().getTime();

            return answer < 100;
        },

        eventmask: function eventmask(e: JQuery.TriggeredEvent & { handled?: boolean }) {
            e.handled = true;
            //legacy: a bare `cancelEvent(e)`; the only cancelEvent is local to initialize(), so this throws a ReferenceError
            legacyBareGlobal('cancelEvent')(e);
        },

        cancelCallback: function cancelCallback(e: JQuery.TriggeredEvent) {
            window.UI.shipMovement.callbackHandler.cancelCallback(e);
        },

        detachCallback: function detachCallback(e: JQuery.TriggeredEvent) {
            window.UI.shipMovement.callbackHandler.detachCallback(e);
        },

        minesweepCallback: function minesweepCallback(e: JQuery.TriggeredEvent) {
            //A tap can arrive as touchstart AND click: one toggle, not two that cancel out.
            if (window.UI.shipMovement.checkUITimeout()) return false;
            window.UI.shipMovement.callbackHandler.minesweepCallback(e);
        },

        morejinkCallback: function morejinkCallback(e: JQuery.TriggeredEvent) {
            window.UI.shipMovement.callbackHandler.morejinkCallback(e);
        },

        lessjinkCallback: function lessjinkCallback(e: JQuery.TriggeredEvent) {
            window.UI.shipMovement.callbackHandler.lessjinkCallback(e);
        },

        evadeCallback: function evadeCallback(e: JQuery.TriggeredEvent) {
            e.stopPropagation();
            window.UI.shipMovement.callbackHandler.evadeCallback(e);
        },

        halfphaseCallback: function halfphaseCallback(e: JQuery.TriggeredEvent) {
            window.UI.shipMovement.callbackHandler.halfphaseCallback(e);
        },

        chargeCallback: function chargeCallback(e: JQuery.TriggeredEvent) {
            //A tap can arrive as touchstart AND click: one toggle, not two that cancel out.
            if (window.UI.shipMovement.checkUITimeout()) return false;
            window.UI.shipMovement.callbackHandler.chargeCallback(e);
        },

        warLeaderCallback: function warLeaderCallback(e: JQuery.TriggeredEvent) {
            //A tap can arrive as touchstart AND click: one toggle, not two that cancel out.
            if (window.UI.shipMovement.checkUITimeout()) return false;
            window.UI.shipMovement.callbackHandler.warLeaderCallback(e);
        },

        gravRotateCallback: function gravRotateCallback(e: JQuery.TriggeredEvent) {
            //A tap can arrive as touchstart AND click: one roll asked for, not two (the server would answer the second with the first anyway).
            if (window.UI.shipMovement.checkUITimeout()) return false;
            window.UI.shipMovement.callbackHandler.gravRotateCallback(e);
        },

        redlineCallback: function redlineCallback(e: JQuery.TriggeredEvent) {
            //A tap can arrive as touchstart AND click: one toggle, not two that cancel out.
            if (window.UI.shipMovement.checkUITimeout()) return false;
            window.UI.shipMovement.callbackHandler.redlineCallback(e);
        },

        morecontractionCallback: function morecontractionCallback(e: JQuery.TriggeredEvent) {
            window.UI.shipMovement.callbackHandler.morecontractionCallback(e);
        },

        lesscontractionCallback: function lesscontractionCallback(e: JQuery.TriggeredEvent) {
            window.UI.shipMovement.callbackHandler.lesscontractionCallback(e);
        },

        accelCallback: function accelCallback(e: JQuery.TriggeredEvent) {
            window.UI.shipMovement.callbackHandler.accelCallback(e);
        },

        deaccCallback: function deaccCallback(e: JQuery.TriggeredEvent) {
            window.UI.shipMovement.callbackHandler.deaccCallback(e);
        },

        rollCallback: function rollCallback(e: JQuery.TriggeredEvent) {
            window.UI.shipMovement.callbackHandler.rollCallback(e);
        },

        emergencyrollCallback: function emergencyrollCallback(e: JQuery.TriggeredEvent) {
            window.UI.shipMovement.callbackHandler.emergencyrollCallback(e);
        },

        pivotrightCallback: function pivotrightCallback(e: JQuery.TriggeredEvent) {
            e.stopPropagation();
            window.UI.shipMovement.pivotCallback(e, true);
        },

        pivotleftCallback: function pivotleftCallback(e: JQuery.TriggeredEvent) {
            e.stopPropagation();
            window.UI.shipMovement.pivotCallback(e, false);
        },

        pivotCallback: function pivotCallback(e: JQuery.TriggeredEvent, right: boolean) {
            window.UI.shipMovement.callbackHandler.pivotCallback(e, right);
        },

        rotateleftCallback: function rotateleftCallback(e: JQuery.TriggeredEvent) {
            e.stopPropagation();
            window.UI.shipMovement.rotateCallback(e, true);
        },

        rotaterightCallback: function rotaterightCallback(e: JQuery.TriggeredEvent) {
            e.stopPropagation();
            window.UI.shipMovement.rotateCallback(e, false);
        },

        rotateCallback: function rotateCallback(e: JQuery.TriggeredEvent, right: boolean) {
            window.UI.shipMovement.callbackHandler.rotateCallback(e, right);
        },

        sliprightCallback: function sliprightCallback(e: JQuery.TriggeredEvent) {
            e.stopPropagation();
            window.UI.shipMovement.slipCallback(e, true);
        },

        slipleftCallback: function slipleftCallback(e: JQuery.TriggeredEvent) {
            e.stopPropagation();
            window.UI.shipMovement.slipCallback(e, false);
        },

        slipCallback: function slipCallback(e: JQuery.TriggeredEvent, right: boolean) {
            window.UI.shipMovement.callbackHandler.slipCallback(e, right);
        },

        turnrightCallback: function turnrightCallback(e: JQuery.TriggeredEvent) {
            e.stopPropagation();
            window.UI.shipMovement.turnCallback(e, true);
        },

        turnleftCallback: function turnleftCallback(e: JQuery.TriggeredEvent) {
            e.stopPropagation();
            window.UI.shipMovement.turnCallback(e, false);
        },

        turnCallback: function turnCallback(e: JQuery.TriggeredEvent, right: boolean) {
            window.UI.shipMovement.callbackHandler.turnCallback(e, right);
        },

        extendTurnRightCallback: function extendTurnRightCallback(e: JQuery.TriggeredEvent) {
            e.stopPropagation();
            window.UI.shipMovement.callbackHandler.extendTurnCallback(e, true);
        },

        extendTurnLeftCallback: function extendTurnLeftCallback(e: JQuery.TriggeredEvent) {
            e.stopPropagation();
            window.UI.shipMovement.callbackHandler.extendTurnCallback(e, false);
        },

        //One handler for both sides: the side was named when the turn was begun.
        completeExtendTurnCallback: function completeExtendTurnCallback(e: JQuery.TriggeredEvent) {
            e.stopPropagation();
            window.UI.shipMovement.callbackHandler.completeExtendTurnCallback(e);
        },

        moveCallback: function moveCallback(e: JQuery.TriggeredEvent) {
            window.UI.shipMovement.callbackHandler.moveCallback(e);
        },

        turnIntoPivotLeftCallback: function turnIntoPivotLeftCallback(e: JQuery.TriggeredEvent) {
            window.UI.shipMovement.callbackHandler.turnIntoPivotCallback(e, false);
        },

        turnIntoPivotRightCallback: function turnIntoPivotRightCallback(e: JQuery.TriggeredEvent) {
            window.UI.shipMovement.callbackHandler.turnIntoPivotCallback(e, true);
        },

        graviticTurnRightCallback: function graviticTurnRightCallback(e: JQuery.TriggeredEvent) {
            e.stopPropagation();
            window.UI.shipMovement.graviticTurnCallback(e, true);
        },

        graviticTurnLeftCallback: function graviticTurnLeftCallback(e: JQuery.TriggeredEvent) {
            e.stopPropagation();
            window.UI.shipMovement.graviticTurnCallback(e, false);
        },

         graviticTurnCallback: function graviticTurnCallback(e: JQuery.TriggeredEvent, right: boolean) {
            window.UI.shipMovement.callbackHandler. graviticTurnCallback(e, right);
        },        

        drawShipMovementUI: function drawShipMovementUI(ship: Ship, callbackHandler: ShipMovementCallbacks) {

            window.UI.shipMovement.callbackHandler = callbackHandler;

            if (window.$(".confirm").length > 0) {
                if (window.gamedata.gamephase == 2) return false;
                if (window.gamedata.gamephase == 3 && ship.flight) return false;
            }

            window.UI.shipMovement.initMoveUI();
            let shipHeading = 0; //shipManager.getShipDoMAngle(ship);
            let angle = shipHeading;
            let dis = 80; //hexgrid.hexHeight();

            let ui = window.UI.shipMovement.uiElement;
            let shipX = (getLastMove(ship) as Any).x; // TYPE-ODDITY: moves have no x/y (refactor list)
            let shipY = (getLastMove(ship) as Any).y;

            let pos = { x: 400, y: 400 };

            let s = 40;

            // The speed stack (- / + / move) is laid out along the facing axis and
            // is unusable with a fingertip at mouse sizes: the +/- buttons are 16px
            // boxes 5px apart, and the 52px move arrow starts 1px past the +. A
            // touch covering all three resolves to whichever box its centre lands
            // in, which is nearly always the move arrow.
            //
            // On a coarse pointer the +/- glyphs are drawn only slightly larger (20px,
            // not the 30px that read as oversized) and get a transparent 32px hit box
            // centred on them. That box is what needs the room, so + and move are
            // pushed out until the boxes clear each other:
            //   -  centre 56px, hits [40..72]   (unchanged from the mouse layout)
            //   +  centre 92px, hits [76..108]
            //   move centre 143px, hits [117..169]
            // The minus deliberately keeps its mouse distance: any closer in and it
            // crowds the ship icon. The 4.4px dead zone between the +/- boxes is the
            // binding constraint on pulling them any closer together - below that a
            // near-miss on the minus starts registering as an accelerate. Mouse layout
            // is left exactly as it was.
            let touch = window.matchMedia("(pointer: coarse)").matches;
            let speedIconSize = touch ? 20 : 16;
            let speedHitSize = touch ? 32 : 16;

            let move = window.UI.shipMovement.moveElement;
            if (touch) dis = 102;

            if (window.shipManager.movement.canMove(ship)) {
                window.UI.shipMovement.drawUIElement(move, pos.x, pos.y, s * 1.3, dis * 1.4, angle, "img/move.png", "movecanvas", shipHeading);
                window.UI.shipMovement.speedElement.html(window.shipManager.movement.getRemainingMovement(ship));
            } else {
                move.hide();
            }

            if (window.gamedata.gamephase == -1 && window.shipManager.movement.canChangeSpeed(ship)) {
                window.UI.shipMovement.drawUIElement(move, pos.x, pos.y, s * 1.3, dis * 1.4, angle, "img/move.png", "movecanvas", shipHeading);
                window.UI.shipMovement.speedElement.html(window.shipManager.movement.getRemainingMovement(ship));
            }

            dis = touch ? 66 : 55;
            let acc = window.UI.shipMovement.accElement;
            if (window.shipManager.movement.canChangeSpeed(ship)) {
                window.UI.shipMovement.drawUIElement(acc, pos.x, pos.y, speedIconSize, dis * 1.4, angle, "img/plus.png", "acceleratecanvas", 0, speedHitSize);
            } else {
                acc.hide();
            }

            //CHANGE SPEED
            dis = 40;
            let deacc = window.UI.shipMovement.deaccElement;
            if (window.shipManager.movement.canChangeSpeed(ship)) {
                window.UI.shipMovement.drawUIElement(deacc, pos.x, pos.y, speedIconSize, dis * 1.4, angle, "img/minus.png", "deacceleratecanvas", 0, speedHitSize);
            } else {
                deacc.hide();
            }

            angle = window.mathlib.addToDirection(shipHeading, -60);
            dis = 60;

            /* EXTENDED TURNS (EXTENDED_TURNS_PLAN.md §5.2). Both icons stand in a turn arrow's spot:
               - begin, where the whole turn is unaffordable (D1-A: canBeginExtendedTurn asks !canTurn,
                 so the arrow and the begin icon never both apply);
               - complete, on the side named last turn. While a turn is owed every other gate is shut
                 (extendedTurnForbids), so this is the only icon on screen until it is completed or
                 cancelled. Asked once here: its payability test is a dry run of assignThrust. */
            let completeExtendSide: boolean | null = null;
            if (window.shipManager.movement.canCompleteExtendedTurn(ship)) {
                completeExtendSide = (window.shipManager.movement.getOwedExtendedTurn(ship) as MovementEntry).type === 'extendTurnRight'; // canCompleteExtendedTurn checked it
            }

            //TURN LEFT - in the Charge red while it is an Expert Warrior's charge snap turn (turnArrowTint)
            let chargeSnap = window.shipManager.movement.isChargeSnap(ship);
            let turnleft = window.UI.shipMovement.turnleftElement;
            if (window.shipManager.movement.canTurn(ship, false)) {
                window.UI.shipMovement.drawUIElement(turnleft, pos.x, pos.y, s, dis * 1.4, angle, "img/turnleft.png", "turnleftcanvas", shipHeading, undefined,
                    window.UI.shipMovement.turnArrowTint(turnleft, chargeSnap, "Turn Left"));
            } else {
                turnleft.hide();
            }
            window.UI.shipMovement.drawExtendedTurnIcons(ship, false, completeExtendSide, pos, s, dis * 1.4, angle, shipHeading);

            dis = 85;

            //SLIP LEFT
            let slipleft = window.UI.shipMovement.slipleftElement;
            if (window.shipManager.movement.canSlip(ship, false)) {
                window.UI.shipMovement.drawUIElement(slipleft, pos.x, pos.y, s * 0.7, dis * 1.4, angle, "img/move.png", "slipleftcanvas", window.mathlib.addToDirection(shipHeading, -60));
            } else {
                slipleft.hide();
            }

            // TURN INTO PIVOT LEFT
            dis = 70;
            angle = window.mathlib.addToDirection(shipHeading, -35);
            let turnPivotLeft = window.UI.shipMovement.turnIntoPivotLeftElement;
            if (window.shipManager.movement.canTurnIntoPivot(ship, false)) {
                window.UI.shipMovement.drawUIElement(turnPivotLeft, pos.x, pos.y, s, dis * 1.4, angle, "img/turnIntoPivotLeft.png", "turnIntoPivotLeftCanvas", shipHeading);
            } else {
                turnPivotLeft.hide();
            }       

            //GRAVITIC TURN LEFT
            let graviticTurnLeft = window.UI.shipMovement.graviticTurnLeftElement;
            if (window.shipManager.movement.canGraviticTurn(ship, false)) {
                window.UI.shipMovement.drawUIElement(graviticTurnLeft, pos.x, pos.y, s, dis * 1.4, angle, "img/graviticTurnLeft1.png", "graviticTurnLeftCanvas", shipHeading);
            } else {
                graviticTurnLeft.hide();
            }     

            dis = 60;
            angle = window.mathlib.addToDirection(shipHeading, 60);

            //TURN RIGHT
            let turnright = window.UI.shipMovement.turnrightElement;
            if (window.shipManager.movement.canTurn(ship, true)) {
                window.UI.shipMovement.drawUIElement(turnright, pos.x, pos.y, s, dis * 1.4, angle, "img/turnright.png", "turnrightcanvas", shipHeading, undefined,
                    window.UI.shipMovement.turnArrowTint(turnright, chargeSnap, "Turn Right"));
            } else {
                turnright.hide();
            }
            window.UI.shipMovement.drawExtendedTurnIcons(ship, true, completeExtendSide, pos, s, dis * 1.4, angle, shipHeading);



            dis = 85;
            let slipright = window.UI.shipMovement.sliprightElement;
            if (window.shipManager.movement.canSlip(ship, true)) {
                window.UI.shipMovement.drawUIElement(slipright, pos.x, pos.y, s * 0.7, dis * 1.4, angle, "img/move.png", "sliprightcanvas", window.mathlib.addToDirection(shipHeading, 60));
            } else {
                slipright.hide();
            }

            // TURN INTO PIVOT RIGHT
            dis = 70;
            angle = window.mathlib.addToDirection(shipHeading, 35);
            let turnPivotRight = window.UI.shipMovement.turnIntoPivotRightElement;
            if (window.shipManager.movement.canTurnIntoPivot(ship, true)) {
                window.UI.shipMovement.drawUIElement(turnPivotRight, pos.x, pos.y, s, dis * 1.4, angle, "img/turnIntoPivotRight.png", "turnIntoPivotRightCanvas", shipHeading);
            } else {
                turnPivotRight.hide();
            }

            //GRAVTIC TURN RIGHT
            let graviticTurnRight = window.UI.shipMovement.graviticTurnRightElement;
            if (window.shipManager.movement.canGraviticTurn(ship, true)) {
                window.UI.shipMovement.drawUIElement(graviticTurnRight, pos.x, pos.y, s, dis * 1.4, angle, "img/graviticTurnRight1.png", "graviticTurnRightCanvas", shipHeading);
            } else {
                graviticTurnRight.hide();
            }   

            dis = 60;

            //A Redline Pilot's combat pivot without the thrust (OFFICERS_PLAN.md Stage 32): both pivot arrows in the Redline red (pivotArrowTint)
            let redlinePivot = window.shipManager.movement.isRedlinePivotNext(ship);

            //PIVOT LEFT
            angle = window.mathlib.addToDirection(shipHeading, -90);
            let pivotleft = window.UI.shipMovement.pivotleftElement;
            let pivotLeftActive = window.UI.shipMovement.pivotLeftActiveElement;

            if (window.shipManager.movement.canPivot(ship, false)) {
                if (window.shipManager.movement.isEndingPivot(ship, false)) {
                    // Active pivot state (Stop Pivoting)
                    pivotleft.hide();

                    // Draw and show the active icon at the same position
                    window.UI.shipMovement.drawUIElement(
                        pivotLeftActive,
                        pos.x,
                        pos.y,
                        s,
                        dis * 1.4,
                        angle,
                        "img/pivotleft_active.png",
                        "pivotLeftActiveCanvas",
                        shipHeading
                    );
                    pivotLeftActive.show();
                } else {
                    // Normal pivot state
                    pivotLeftActive.hide();

                    window.UI.shipMovement.drawUIElement(
                        pivotleft,
                        pos.x,
                        pos.y,
                        s,
                        dis * 1.4,
                        angle,
                        "img/pivotleft.png",
                        "pivotleftcanvas",
                        shipHeading,
                        undefined,
                        window.UI.shipMovement.pivotArrowTint(pivotleft, redlinePivot, "Pivot Left")
                    );
                    pivotleft.show();
                }
            } else {
                pivotleft.hide();
                pivotLeftActive.hide();
            }

            //PIVOT RIGHT
            angle = window.mathlib.addToDirection(shipHeading, 90);
            let pivotright = window.UI.shipMovement.pivotrightElement;
            let pivotRightActive = window.UI.shipMovement.pivotRightActiveElement;

            if (window.shipManager.movement.canPivot(ship, true)) {
                if (window.shipManager.movement.isEndingPivot(ship, true)) {
                    // Active pivot state (Stop Pivoting)
                    pivotright.hide();

                    // Draw and show the active icon at the same position
                    window.UI.shipMovement.drawUIElement(
                        pivotRightActive,
                        pos.x,
                        pos.y,
                        s,
                        dis * 1.4,
                        angle,
                        "img/pivotright_active.png",
                        "pivotRightActiveCanvas",
                        shipHeading
                    );
                    pivotRightActive.show();
                } else {
                    // Normal pivot state
                    pivotRightActive.hide();

                    window.UI.shipMovement.drawUIElement(
                        pivotright,
                        pos.x,
                        pos.y,
                        s,
                        dis * 1.4,
                        angle,
                        "img/pivotright.png",
                        "pivotrightcanvas",
                        shipHeading,
                        undefined,
                        window.UI.shipMovement.pivotArrowTint(pivotright, redlinePivot, "Pivot Right")
                    );
                    pivotright.show();
                }
            } else {
                pivotright.hide();
                pivotRightActive.hide();
            }

            //BASE ROTATION
            let rotateleft = window.UI.shipMovement.rotateleftElement;
            let rotateright = window.UI.shipMovement.rotaterightElement;
            if (window.shipManager.movement.canRotate(ship)) {
                angle = window.mathlib.addToDirection(shipHeading, -100);
                dis = 60;
                let icon = "img/rotateleft.png";
                window.UI.shipMovement.drawUIElement(rotateleft, pos.x, pos.y, s, dis * 1.4, angle, icon, "rotateleftcanvas", shipHeading);

                dis = 60;
                angle = window.mathlib.addToDirection(shipHeading, 100);
                icon = "img/rotateright.png"; //legacy: a second `var icon` in the same block (one variable)
                window.UI.shipMovement.drawUIElement(rotateright, pos.x, pos.y, s, dis * 1.4, angle, icon, "rotaterightcanvas", shipHeading);
            } else {
                rotateleft.hide();
                rotateright.hide();
            }

            dis = 30;
            angle = window.mathlib.addToDirection(shipHeading, 180);

            //ROLLING 
            let roll = window.UI.shipMovement.rollElement;
            let emergencyroll = window.UI.shipMovement.emergencyrollElement;
            let icon = "";
            let checkHeading = window.shipManager.getShipDoMAngle(ship);
            dis += 30; // Increment distance only once.

            /* MINESWEEPING MODE (MINE_DETECTION_PLAN.md Q7) - first astern, in the slot the roll icon
               (ships) or the jink stack (flights) would start in; everything astern of it steps back.
               40 is its hit box: the roll icon's centre moves out by that, and a flight's jink + by
               just enough to clear it, since that stack already starts further out - each plus
               minesweepGap. (dis is in units of 1/1.4 px.) */
            /* AFTERBURNERS (OFFICERS_PLAN.md Stage 32) - a Redline Pilot's flight: astern, between the flight and its jink stack, redlineFlightDistance
               px out (user, play test 4515); a Minesweeping Mode icon steps back behind it, and the stack behind that one. */
            let redlineAt = window.UI.shipMovement.redlineFlightDistance;
            if (window.UI.shipMovement.drawRedlineIcon(ship, pos, redlineAt, angle) && window.mineSweep && window.mineSweep.getModeState(ship)) {
                dis = Math.max(dis, (redlineAt + 40 + window.UI.shipMovement.minesweepGap) / 1.4); //both hit boxes are 40
            }

            if (window.UI.shipMovement.drawMinesweepIcon(ship, pos, dis * 1.4, angle)) {
                let gap = window.UI.shipMovement.minesweepGap / 1.4;
                dis += ship.flight ? 10 + gap : 40 / 1.4 + gap;
            }

            if (window.shipManager.movement.canRoll(ship)) {
                icon = "img/rotate.png";
                emergencyroll.hide();
                window.UI.shipMovement.rollActiveElement.hide(); // Hide the regular roll icon

                if (window.shipManager.movement.isRollingForIcon(ship)) {
                    icon = "img/rotate_active.png";
                    window.UI.shipMovement.rollActiveElement.show(); // Show the active roll icon
                    roll.hide();
                    emergencyroll.hide();
                }
                window.UI.shipMovement.drawUIElement(roll, pos.x, pos.y, s, dis * 1.4, angle, icon, "rollcanvas", shipHeading);
            } else if (window.shipManager.movement.canEmergencyRoll(ship)) {
                icon = "img/emergencyRoll.png";
                if (checkHeading >= 90 && checkHeading <= 270) {
                    // Flip the emergency roll icon when facing left
                    icon = "img/emergencyRollFlipped.png";
                }
                window.UI.shipMovement.drawUIElement(emergencyroll, pos.x, pos.y, s, dis * 1.4, angle, icon, "emergencyrollcanvas", shipHeading);
                roll.hide();
                window.UI.shipMovement.rollActiveElement.hide(); // Hide the regular roll icon
            } else {
                // Hide all icons if no roll or emergency roll is possible
                roll.hide();
                emergencyroll.hide();
                window.UI.shipMovement.rollActiveElement.hide();
            }

            let detach = window.UI.shipMovement.detachElement;
            if (window.shipManager.movement.canDetach(ship)) {
                //var detachOrientation = shipManager.getShipHeadingAngle(ship) - shipManager.getShipDoMAngle(ship);                
                let relativeFacing = window.shipManager.getShipHeadingAngle(ship) - window.shipManager.getShipDoMAngle(ship);
                let detachAngle = window.mathlib.addToDirection(relativeFacing, 180);
                window.UI.shipMovement.drawUIElement(detach, pos.x, pos.y, s, dis * 1.4, detachAngle, "img/detach.png", "detachcanvas", relativeFacing);
            } else {
                detach.hide();
            }

            //JINKING
            let morejink = window.UI.shipMovement.morejinkElement;
            if (window.shipManager.movement.canJink(ship, 1)) {
                if (!ship.flight) {
                    dis += 20;
                } else {
                    dis += 10;
                }
                window.UI.shipMovement.drawUIElement(morejink, pos.x, pos.y, 16, dis * 1.4, angle, "img/plus.png", "morejinkcanvas", 0);
            } else {
                morejink.hide();
            }

            let jink = window.UI.shipMovement.jinkElement;
            if (window.shipManager.movement.canJink(ship, 0)) {
                let icon = "img/jinkValue.png";
                dis += 20;

                window.UI.shipMovement.jinkvalueElement.html(window.shipManager.movement.getJinking(ship));
                window.UI.shipMovement.drawUIElement(jink, pos.x, pos.y, s, dis * 1.4, angle, icon, "jinkcanvas", shipHeading);
            } else {
                jink.hide();
            }

            let lessjink = window.UI.shipMovement.lessjinkElement;
            if (window.shipManager.movement.canJink(ship, -1)) {
                dis += 22;
                window.UI.shipMovement.drawUIElement(lessjink, pos.x, pos.y, 16, dis * 1.4, angle, "img/minus.png", "lessjinkcanvas", 0);
            } else {
                lessjink.hide();
            }

            //EVADE - an Expert Evader's Firing-phase order: the jink art, no +/- or value; gone once given (Cancel takes it back)
            let evade = window.UI.shipMovement.evadeElement;
            if (window.shipManager.movement.canEvade(ship)) {
                dis += 30;
                window.UI.shipMovement.drawUIElement(evade, pos.x, pos.y, s, dis * 1.4, angle, "img/jink.png", "evadecanvas", shipHeading);
            } else {
                evade.hide();
            }

            //HALF PHASING
            let halfphase = window.UI.shipMovement.halfphaseElement;
            if (window.shipManager.movement.canHalfPhase(ship)) {
                window.UI.shipMovement.drawUIElement(halfphase, pos.x, pos.y, 50, 35 * 1.4, angle, "img/HalfPhase.png", "halfphasecanvas", 0);
            } else {
                halfphase.hide();
            }

            //CANCEL MOVEMENT - hidden once only steps swept for mines remain (MINE_DETECTION_PLAN.md §1.4.2)
            let cancel = window.UI.shipMovement.cancelElement;
            if (window.shipManager.movement.canCancelMove(ship) && window.weaponManager.canCombatTurn(ship)) {
                dis += 26;
                window.UI.shipMovement.drawUIElement(cancel, pos.x, pos.y, 30, dis * 1.4, angle, "img/cancel.png", "cancelcanvas", 0);
            } else {
                cancel.hide();
            }

            //CHARGE - an Expert Warrior's (OFFICERS_PLAN.md Stage 28), in the Contraction / Half-Phase spot, which no Drazi ship uses
            window.UI.shipMovement.drawChargeIcon(ship, pos, angle);
            //ROTATE - an Expert Graviton Controller's (OFFICERS_PLAN.md Stage 31), in the same spot: only Drazi carry a Warrior, and no Drazi hull a gravitic drive
            window.UI.shipMovement.drawGravRotateIcon(ship, pos, angle);
            //WAR LEADER - an Expert War Leader's Wrath / Center of Glory (OFFICERS_PLAN.md Stage 34), astern, warLeaderDistance px out: Firing phase only, where the other two never show
            window.UI.shipMovement.drawWarLeaderIcon(ship, pos, angle);

            //CONTRACTION
            let contraction = window.UI.shipMovement.contractionElement;
            if (window.shipManager.movement.canContract(ship, 0)) {
                let icon = "img/contraction.png";
                window.UI.shipMovement.contractionvalueElement.html(window.shipManager.movement.getContraction(ship));
                window.UI.shipMovement.drawUIElement(contraction, pos.x, pos.y, 40, 30 * 1.4, angle, icon, "contractioncanvas", shipHeading);
            } else {
                contraction.hide();
            }

            let moreContractionAngle = window.mathlib.addToDirection(shipHeading, 218);
            let lessContractionAngle = window.mathlib.addToDirection(shipHeading, 142);

            // Check if the ship is facing left (adjust condition as needed)
            if (checkHeading >= 90 && checkHeading <= 270) {
                // Swap angles for the morecontraction and lesscontraction buttons
                moreContractionAngle = window.mathlib.addToDirection(shipHeading, 142);
                lessContractionAngle = window.mathlib.addToDirection(shipHeading, 218);
            }

            let morecontraction = window.UI.shipMovement.morecontractionElement;
            if (window.shipManager.movement.canContract(ship, 1)) {
                window.UI.shipMovement.drawUIElement(morecontraction, pos.x, pos.y, 16, 38 * 1.4, moreContractionAngle, "img/plus.png", "morecontractioncanvas", 0);
            } else {
                morecontraction.hide();
            }

            let lesscontraction = window.UI.shipMovement.lesscontractionElement;
            if (window.shipManager.movement.canContract(ship, -1)) {
                window.UI.shipMovement.drawUIElement(lesscontraction, pos.x, pos.y, 16, 38 * 1.4, lessContractionAngle, "img/minus.png", "lesscontractioncanvas", 0);
            } else {
                lesscontraction.hide();
            }

            ui.show();

            return true;
        },

        /* The begin and completion icons for one side, in that side's turn-arrow spot. completeSide:
           true / false - the side an owed turn is completed on - or null when there is none to complete. */
        drawExtendedTurnIcons: function drawExtendedTurnIcons(ship: Ship, right: boolean, completeSide: boolean | null, pos: Point, s: number, dis: number, angle: number, shipHeading: number) {
            let begin = right ? window.UI.shipMovement.extendTurnRightElement : window.UI.shipMovement.extendTurnLeftElement;
            let complete = right ? window.UI.shipMovement.completeExtendTurnRightElement : window.UI.shipMovement.completeExtendTurnLeftElement;
            let art = right ? "img/turnright.png" : "img/turnleft.png";

            let colour = window.UI.shipMovement.extendedTurnArrowColour;
            //Element opacity is safe here: the icon holds no text and nothing translucent is layered on it.
            begin.css("opacity", window.UI.shipMovement.extendedTurnOpacity);
            complete.css("opacity", window.UI.shipMovement.extendedTurnOpacity);

            if (window.shipManager.movement.canBeginExtendedTurn(ship, right)) {
                window.UI.shipMovement.drawUIElement(begin, pos.x, pos.y, s, dis, angle, art, right ? "extendTurnRightCanvas" : "extendTurnLeftCanvas", shipHeading, undefined, colour);
            } else {
                begin.hide();
            }

            if (completeSide === right) {
                window.UI.shipMovement.drawUIElement(complete, pos.x, pos.y, s, dis, angle, art, right ? "completeExtendTurnRightCanvas" : "completeExtendTurnLeftCanvas", shipHeading, undefined, colour);
            } else {
                complete.hide();
            }
        },

        /* The purple Minesweeping Mode icon (MINE_DETECTION_PLAN.md Q7, §6.8), for a unit that can sweep
           for mines: faint while off, glowing while on, and clickable only until the unit's first step
           into a hex - then it glows on for good, or fades further and stays off (mineSweep.getModeState).
           The art has an up, so reposition counter-rotates its canvas as it does the speed figure.
           Returns whether it was drawn, so the icons astern of it can make room. */
        drawMinesweepIcon: function drawMinesweepIcon(ship: Ship, pos: Point, dis: number, angle: number) {
            let icon = window.UI.shipMovement.minesweepElement;
            let state = window.mineSweep ? window.mineSweep.getModeState(ship) : null;
            if (!state) {
                icon.hide();
                return false;
            }

            let labels: Record<MinesweepModeState, string> = {
                off: "Start Minesweeping",
                on: "Stop Minesweeping",
                locked: "Minesweeping - Each move is locked",
                unavailable: "Minesweeping - Activate before first move"
            };
            let lit = state === 'on' || state === 'locked';
            let opacities: Record<'off' | 'unavailable', number> = { off: window.UI.shipMovement.minesweepOffOpacity, unavailable: window.UI.shipMovement.minesweepUnavailableOpacity };
            //Both: moveTooltip reads the label with .data(), which caches the attribute on its first read.
            icon.attr("data-movement-type", labels[state]).data("movement-type", labels[state]);
            //A label already showing (the pointer is still on the icon after a click) says the new state too.
            if (icon.is(":hover")) window.$("#movetooltip .movementType").text(labels[state]);
            icon.css({
                opacity: lit ? 1 : opacities[state as 'off' | 'unavailable'], // not lit: off or unavailable
                cursor: state === 'off' || state === 'on' ? "pointer" : "default"
            });
            let glow = window.UI.shipMovement.minesweepGlowColour;
            window.$("#minesweepcanvas").css("filter", lit ? "drop-shadow(0 0 3px " + glow + ") drop-shadow(0 0 2px " + glow + ")" : "none");

            window.UI.shipMovement.drawUIElement(icon, pos.x, pos.y, 34, dis, angle, window.UI.shipMovement.minesweepIcon, "minesweepcanvas", 0, 40);
            return true;
        },

        /* The Charge icon (OFFICERS_PLAN.md Stage 28) for an Expert Warrior's ship, in shipManager.movement.getChargeState's state: green and
           faint while a charge may be declared, pulsing while it waits for an enemy to be clicked, red, crosshaired and glowing once declared
           (its label names the unit), a little fainter once the run has begun. The art points the way the ship moves, so it turns with the
           movement UI. */
        drawChargeIcon: function drawChargeIcon(ship: Ship, pos: Point, angle: number) {
            let icon = window.UI.shipMovement.chargeElement;
            let state: ChargeState | null = window.shipManager.movement.getChargeState(ship);
            if (!state) {
                icon.hide();
                return false;
            }
            let row = window.shipManager.movement.getChargeRow(ship);
            let target = row ? window.gamedata.getShip(row.value) : null;
            let name = target ? target.name : "the unit charged";
            let labels: Record<ChargeState, string> = {
                off: "Charge - click here, then the enemy unit to charge",
                picking: "Charge - click the enemy unit to charge (click here to stop)",
                on: "Charging " + name + " (click here to cancel)",
                locked: "Charging " + name
            };
            //Both: moveTooltip reads the label with .data(), which caches the attribute on its first read.
            icon.attr("data-movement-type", labels[state]).data("movement-type", labels[state]);
            if (icon.is(":hover")) window.$("#movetooltip .movementType").text(labels[state]);
            icon.css({
                opacity: state === 'off' ? window.UI.shipMovement.chargeOffOpacity : (state === 'locked' ? window.UI.shipMovement.chargeLockedOpacity : 1),
                cursor: state === 'locked' ? "default" : "pointer"
            });
            let held = state === 'on' || state === 'locked';
            let glow = window.UI.shipMovement.chargeGlowColour;
            let canvas = window.$("#chargecanvas");
            canvas.css("--charge-glow", glow).toggleClass("charge-picking", state === 'picking');
            canvas.css("filter", held ? "drop-shadow(0 0 3px " + glow + ") drop-shadow(0 0 2px " + glow + ")" : "none");
            window.UI.shipMovement.drawUIElement(icon, pos.x, pos.y, 34, 30 * 1.4, angle, window.UI.shipMovement.chargeIcon, "chargecanvas", 0, 40,
                held ? window.UI.shipMovement.chargeColour : null, held ? window.UI.shipMovement.drawChargeReticle : null);
            return true;
        },

        /* The War Leader icon (OFFICERS_PLAN.md Stage 34) for an Expert War Leader's ship in the Firing phase, in officers.warLeaderState's state:
           yellow and faint while Wrath or Center of Glory may be given - a click, then an enemy unit (his wrath) or a unit of his fleet (the
           center of glory) -, pulsing while it waits for that click, red (wrath) or green (glory) and crosshaired once a unit is picked (a
           click takes it back; its label names the unit), and the same, no longer clickable, once committed this turn. */
        drawWarLeaderIcon: function drawWarLeaderIcon(ship: Ship, pos: Point, angle: number) {
            let icon = window.UI.shipMovement.warLeaderElement;
            let state = window.officers ? window.officers.warLeaderState(ship) : null;
            if (!state) {
                icon.hide();
                return false;
            }
            let named = window.officers.warLeaderNamed(ship);
            let nameOf = function (id: number | undefined) {
                let unit = (id !== undefined) ? window.gamedata.getShip(id) : null;
                return unit ? unit.name : "the unit";
            };
            let labels: Record<WarLeaderState, string> = {
                off: "War Leader - click here, then an enemy unit (Wrath) or a unit of your fleet (Center of Glory)",
                picking: "War Leader - click an enemy unit (Wrath) or a unit of your fleet (Center of Glory); click here to stop",
                wrath: "Wrath on " + nameOf(named.wrath) + " (click here to cancel)",
                glory: nameOf(named.glory) + " is the Center of Glory (click here to cancel)",
                wrathDone: "Wrath on " + nameOf(named.wrath),
                gloryDone: nameOf(named.glory) + " is the Center of Glory"
            };
            //Both: moveTooltip reads the label with .data(), which caches the attribute on its first read.
            icon.attr("data-movement-type", labels[state]).data("movement-type", labels[state]);
            if (icon.is(":hover")) window.$("#movetooltip .movementType").text(labels[state]);
            let wrath = state === 'wrath' || state === 'wrathDone';
            let glory = state === 'glory' || state === 'gloryDone';
            let held = wrath || glory;
            let done = state === 'wrathDone' || state === 'gloryDone';
            icon.css({
                opacity: state === 'off' ? window.UI.shipMovement.warLeaderOffOpacity : 1,
                cursor: done ? "default" : "pointer"
            });
            let colour = wrath ? window.UI.shipMovement.warLeaderWrathColour : (glory ? window.UI.shipMovement.warLeaderGloryColour : window.UI.shipMovement.warLeaderColour);
            let glow = held ? colour : window.UI.shipMovement.warLeaderGlowColour;
            let canvas = window.$("#warLeadercanvas");
            canvas.css("--charge-glow", glow).toggleClass("charge-picking", state === 'picking');
            canvas.css("filter", held ? "drop-shadow(0 0 3px " + glow + ") drop-shadow(0 0 2px " + glow + ")" : "none");
            window.UI.shipMovement.drawUIElement(icon, pos.x, pos.y, 34, window.UI.shipMovement.warLeaderDistance, angle, window.UI.shipMovement.warLeaderIcon, "warLeadercanvas", 0, 40,
                colour, held ? window.UI.shipMovement.drawChargeReticle : null);
            return true;
        },

        /* The Gravitic Rotate icon (OFFICERS_PLAN.md Stage 31) for an Expert Graviton Controller's ship, in shipManager.movement.getGravRotateState's state:
           faint while the drive may be rotated - a click asks the server to roll the die -, glowing once it has been this turn (its label says
           the die; the rotation and every move before it are locked). */
        drawGravRotateIcon: function drawGravRotateIcon(ship: Ship, pos: Point, angle: number) {
            let icon = window.UI.shipMovement.gravRotateElement;
            let state: GravRotateState | null = window.shipManager.movement.getGravRotateState(ship);
            if (!state) {
                icon.hide();
                return false;
            }
            let row = window.shipManager.movement.getGravRotateRow(ship);
            let labels: Record<GravRotateState, string> = {
                ready: "Rotate Gravitic Drive - once per battle: a d6 picks the new facing, and this turn's fire is at -15%",
                done: "Gravitic drive rotated (the die rolled " + (row ? row.value : "?") + ") - fire at -15% this turn"
            };
            //Both: moveTooltip reads the label with .data(), which caches the attribute on its first read.
            icon.attr("data-movement-type", labels[state]).data("movement-type", labels[state]);
            if (icon.is(":hover")) window.$("#movetooltip .movementType").text(labels[state]);
            icon.css({
                opacity: state === 'ready' ? window.UI.shipMovement.gravRotateReadyOpacity : 1,
                cursor: state === 'ready' ? "pointer" : "default"
            });
            let glow = window.UI.shipMovement.gravRotateGlowColour;
            window.$("#gravRotatecanvas").css("filter", state === 'done' ? "drop-shadow(0 0 3px " + glow + ") drop-shadow(0 0 2px " + glow + ")" : "none");
            window.UI.shipMovement.drawUIElement(icon, pos.x, pos.y, 34, 30 * 1.4, angle, window.UI.shipMovement.gravRotateIcon, "gravRotatecanvas", 0, 40);
            return true;
        },

        /* The Redline icon (OFFICERS_PLAN.md Stage 32) for a Redline Pilot's flight, `dis` px astern, in shipManager.movement.getRedlineState's state:
           faint while it may burn (its first order of the turn), glowing while it burns (a click takes it back while it is still the last order), and
           grey on the turn after, while the engines cool - its label then says why the flight cannot manoeuvre. Returns whether it was drawn. */
        drawRedlineIcon: function drawRedlineIcon(ship: Ship, pos: Point, dis: number, angle: number) {
            let icon = window.UI.shipMovement.redlineElement;
            let state: RedlineState | null = window.shipManager.movement.getRedlineState(ship);
            if (!state) {
                icon.hide();
                return false;
            }
            let bonus = window.officers ? window.officers.redlineThrustBonus(ship) : 0;
            let labels: Record<RedlineState, string> = {
                ready: "Afterburners - +50% thrust, no manoeuvres next turn",
                on: "Afterburners: +" + bonus + " thrust this turn",
                locked: "Afterburners: +" + bonus + " thrust this turn",
                cooling: "Engines cooling after the afterburners"
            };
            //Both: moveTooltip reads the label with .data(), which caches the attribute on its first read.
            icon.attr("data-movement-type", labels[state]).data("movement-type", labels[state]);
            if (icon.is(":hover")) window.$("#movetooltip .movementType").text(labels[state]);
            let opacities: Partial<Record<RedlineState, number>> = { ready: window.UI.shipMovement.redlineReadyOpacity, cooling: window.UI.shipMovement.redlineCoolingOpacity };
            icon.css({
                opacity: opacities[state] || 1,
                cursor: state === 'ready' || state === 'on' ? "pointer" : "default"
            });
            let glow = window.UI.shipMovement.redlineGlowColour;
            let burning = state === 'on' || state === 'locked';
            window.$("#redlinecanvas").css("filter", burning ? "drop-shadow(0 0 3px " + glow + ") drop-shadow(0 0 2px " + glow + ")"
                : (state === 'cooling' ? window.UI.shipMovement.redlineCoolingFilter : "none"));
            window.UI.shipMovement.drawUIElement(icon, pos.x, pos.y, 34, dis, angle, window.UI.shipMovement.redlineIcon, "redlinecanvas", 0, 40);
            return true;
        },

        /* A pivot arrow's label, and its tint for drawUIElement: in the Firing phase, while a Redline Pilot's flight lacks the thrust for a combat pivot
           (OFFICERS_PLAN.md Stage 32, shipManager.movement.isRedlinePivotNext) it reads "... (Redline: ...)" with what that costs and is drawn in
           the Redline red - the Charge's snap-turn arrows' way (turnArrowTint; user, play test 4515); otherwise as ever. */
        pivotArrowTint: function pivotArrowTint(element: JQuery<HTMLElement>, redline: boolean, plain: string) {
            let label = redline ? plain + " (Redline: without the thrust - this turn's fire at -15%)" : plain;
            //Both: moveTooltip reads the label with .data(), which caches the attribute on its first read.
            element.attr("data-movement-type", label).data("movement-type", label);
            if (element.is(":hover")) window.$("#movetooltip .movementType").text(label);
            return redline ? window.UI.shipMovement.redlinePivotColour : undefined;
        },

        /* A turn arrow's label, and its tint for drawUIElement: while its turn would be an Expert Warrior's charge snap turn (OFFICERS_PLAN.md
           Stage 28, shipManager.movement.isChargeSnap) it reads "Snap Turn ... (Charge)" and is drawn in the Charge red; otherwise as ever. */
        turnArrowTint: function turnArrowTint(element: JQuery<HTMLElement>, snap: boolean, plain: string) {
            let label = snap ? "Snap " + plain + " (Charge)" : plain;
            //Both: moveTooltip reads the label with .data(), which caches the attribute on its first read.
            element.attr("data-movement-type", label).data("movement-type", label);
            if (element.is(":hover")) window.$("#movetooltip .movementType").text(label);
            return snap ? window.UI.shipMovement.chargeColour : undefined;
        },

        //The crosshair over the Charge icon's art once it holds a unit: a ring, four ticks across it and a centre dot, dark-edged so it reads over the red.
        drawChargeReticle: function drawChargeReticle(canvas: CanvasRenderingContext2D, box: number) {
            let c = box / 2;
            let r = box * 0.28;
            let tick = box * 0.11;
            canvas.save();
            canvas.lineCap = "round";
            ([["rgba(0, 0, 0, 0.8)", 4], [window.UI.shipMovement.chargeReticleColour, 2]] as [string, number][]).forEach(function (pass) {
                canvas.strokeStyle = pass[0];
                canvas.lineWidth = pass[1];
                canvas.beginPath();
                canvas.arc(c, c, r, 0, Math.PI * 2);
                ([[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]).forEach(function (d) {
                    canvas.moveTo(c + d[0] * (r - tick), c + d[1] * (r - tick));
                    canvas.lineTo(c + d[0] * (r + tick), c + d[1] * (r + tick));
                });
                canvas.stroke();
                canvas.fillStyle = pass[0];
                canvas.beginPath();
                canvas.arc(c, c, pass[1] === 4 ? 2.5 : 1.5, 0, Math.PI * 2);
                canvas.fill();
            });
            canvas.restore();
        },

        reposition: function reposition(position: Point, heading: number, transform?: string) {
            let element = window.UI.shipMovement.uiElement;

            let currentPosition = window.UI.shipMovement.currentPosition;

            if (currentPosition && currentPosition.x === position.x && currentPosition.y === position.y && window.UI.shipMovement.currentHeading === heading
                && flatTransform.get(element[0]!) === transform) {
                return;
            }
            flatTransform.set(element[0]!, transform);

            if (transform) {
                // 3D view (TS only): flat on the board - the transform places it, from the viewport's corner
                element.css("top", "0px").css("left", "0px").css("transform-origin", "0 0").css("transform", transform);
            } else {
                element.css("transform-origin", "").css("top", position.y + "px").css("left", position.x + "px").css("transform", "rotate(" + heading + "deg)");
            }
            window.jQuery(".speedvalue.value").css("transform", "rotate(" + -heading + "deg)").css("display", "block");

            //align jinking value with player:
            window.jQuery(".jinkvalue.value").css("transform", "rotate(" + -heading + "deg)").css("display", "block");

            //align contraction value with player:
            window.jQuery(".contractionvalue.value").css("transform", "rotate(" + -heading + "deg)").css("display", "block");

            //...and the Minesweeping Mode art, which has an up:
            window.jQuery("#minesweepcanvas").css("transform", "rotate(" + -heading + "deg)");

            window.UI.shipMovement.currentPosition = position;
            window.UI.shipMovement.currentHeading = heading;
        },

        // box is the size of the clickable div; s is the size the icon is drawn at.
        // They are the same unless a caller asks for hit slop, in which case the
        // icon is centred in the larger box rather than sitting in its corner.
        // tint (optional): a CSS colour the drawn art is painted in, keeping its shape and
        // its own transparency (the extended-turn arrows; see extendedTurnColour).
        // after (optional): function (canvas, box) drawing over the finished art (the Charge icon's crosshair).
        drawUIimage: function drawUIimage(canvas: CanvasRenderingContext2D, path: string, s: number, angle: number, box: number, tint?: string | null, after?: ArtOverlay | null) {
            let img = new Image();
            //the movement buttons are SVG in the knobs' colours; a tint becomes the SVG's main colour, so it keeps its outline
            let svg = movementIconUrl(path, window.UI.shipMovement, tint);
            if (svg) tint = null;
            else if (!tint && greenArt.has(path)) tint = window.UI.shipMovement.iconColour;
            img.src = svg || path;
            if (canvas) latestImage.set(canvas, img); //getCanvas is null for an unknown id (drawUIElement)

            window.$(img).on("load", function () {
                if (canvas && latestImage.get(canvas) !== img) return; //a later draw of this canvas is under way
                window.graphics.clearSmallCanvas(canvas);
                window.graphics.drawAndRotate(canvas, box, box, s * 2, s * 2, angle, img);
                if (tint) {
                    canvas.save();
                    canvas.globalCompositeOperation = "source-atop";
                    canvas.fillStyle = tint;
                    canvas.fillRect(0, 0, canvas.canvas.width, canvas.canvas.height);
                    canvas.restore();
                }
                if (after) after(canvas, box);
            });
        },

        drawUIElement: function drawUIElement(e: JQuery<HTMLElement>, x: number, y: number, s: number, dis: number, angle: number, path: string, canvasid: string, shipHeading: number, hit?: number, tint?: string | null, after?: ArtOverlay | null) {
            let box = hit || s;
            let UIpos = window.mathlib.getPointInDirection(dis, -angle, x, y);
            e.css("top", UIpos.y - y - box * 0.5 + "px").css("left", UIpos.x - x - box * 0.5 + "px");
            e.css("width", box + "px").css("height", box + "px");
            e.show();
            //$("#"+canvaid).css("top", "px").css("left", "px");

            let canvas = window.graphics.getCanvas(canvasid);
            window.UI.shipMovement.drawUIimage(canvas as CanvasRenderingContext2D, path, s, shipHeading, box, tint, after); // TYPE-ODDITY: getCanvas is null for an unknown id, passed on unguarded
        },

        hide: function hide() {
            window.$("#shipMovementUI").hide();
        },

        show: function show() {
            window.$("#shipMovementUI").show();
        }

    } satisfies ShipMovementUIInit as unknown as ShipMovementUI // the element handles and callbackHandler are added later (initMoveUI, drawShipMovementUI)
};
}
