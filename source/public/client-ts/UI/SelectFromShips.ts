
// --- The legacy file's header ---
/*
 * window.SelectFromShips — the Hex Stack Picker.
 *
 * See SELECT_FROM_SHIPS_PLAN.md. This popup has exactly two jobs:
 *   (A) disambiguate  — "several units are stacked here; which one did you mean?"
 *   (B) offer hex actions — during Deployment, "place the selected unit here" /
 *       "dock it into one of the carriers here".
 *
 * It used to be a clickable copy of the hover ShipTooltip: it shared that surface's
 * .shipNameContainer class, and therefore its opacity:0.65, over a moving starfield, with
 * ~19px bare-text rows and no viewport clamping. It is now what it always was — a context
 * menu for a hex — and lives in its own .fv-hexpicker namespace with its own stylesheet
 * (styles/hexPicker.css), so no tooltip rule is touched and the two surfaces are no longer
 * coupled by accident.
 *
 * The DEPLOY / DOCK eligibility blocks below are carried across VERBATIM from the old
 * implementation; they encode several hard-won rulings and only the DOM they emit changed.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
import type { Ship } from '../model/ship';
import type { FireOrder } from '../types/entries';
import type { Point } from '../types/geometry';
import type { BoardPayload } from '../types/events';
import type { Offset } from '../model/hexagon/Offset';
import type { PhaseStrategy } from '../renderer/phaseStrategy/PhaseStrategy';
import type { ShipCardDock, ShipTooltip } from './ShipTooltip';
type Any = any;

/** A row's or summary row's category bucket, in list order (CATEGORY_ORDER). */
export type HexPickerCategory = 'ship' | 'flight' | 'mine' | 'terrain';

/** A state chip on a row (stateBadges): the selected unit's OEW on it, or where its guns point. */
export interface HexPickerBadge {
    kind: 'oew' | 'target';
    text: string;
}

/** Everything one row renders (describe); `key` is that content as one string, the run-collapsing key. */
export interface HexPickerRow {
    ship: Ship;
    category: HexPickerCategory;
    label: string;
    masked: boolean;
    count: number | null; // a flight's active fighters; null for anything else
    shipClass: string;
    chips: string[];
    art: string | null; // null for a masked mine (the generic glyph)
    allyClass: string;
    teamVars: string;
    ini: number | null; // SimultaneousMovementRule.getMovementGroup
    selected: boolean;
    badges: HexPickerBadge[];
    key: string;
}

/** One list entry: a row, or a collapsed run of identical rows (collapseRuns). */
export type HexPickerItem =
    | { type: 'row'; descriptor: HexPickerRow }
    | { type: 'run'; id: string; members: HexPickerRow[] };

export interface HexPickerGroup {
    category: HexPickerCategory;
    label: string;
    count: number;
    items: HexPickerItem[];
}

/** What the list renders (buildModel); refresh compares two by modelSignature. */
export interface HexPickerModel {
    groups: HexPickerGroup[];
    showHeaders: boolean;
}

/** A Deployment button above the list (buildActions). */
export interface HexPickerAction {
    kind: 'deploy' | 'dock';
    label: string;
    note: string;
    onActivate(): void;
}

/** A carrier the DOCK button offers a flight, with the hangars that would take it (buildActions). */
interface EligibleCarrier {
    ship: Ship;
    hangars: ReturnType<NonNullable<Window['DeploymentDock']>['eligibleHangarsForFlight']>;
}

export interface HexPicker {
    element: JQuery<HTMLElement>; // the root built from HTML, always there (its [0] reads are cast)
    ships: Ship[];
    position: Offset | Point; // the payload's hex; reposition may pass a game-space point (positionSelf checks)
    payload: BoardPayload;
    selectedShip: Ship;
    phaseStrategy: PhaseStrategy;
    sheet: boolean;
    destroyed: boolean;
    foldedGroups: Record<string, boolean>; // by category
    expandedRuns: Record<string, boolean>; // by run id
    longPressTimer: ReturnType<typeof setTimeout> | null;
    longPressFired: boolean;
    previousFocus: HTMLElement | null;
    hoveredShipId: Ship['id'] | null;
    placement: 'left' | 'right' | null;
    anchorPoint: Point | null;
    dragged: boolean;
    actions: HexPickerAction[];
    model: HexPickerModel;
    keyHandler: ((event: JQuery.KeyDownEvent) => void) | null;
    dockedCard?: ShipTooltip | null; // a ship card drilled down into the sheet
    listElement: JQuery<HTMLElement>; // built by render() in the constructor (its [0] reads are cast)
    cardSlot?: JQuery<HTMLElement>; // sheet only
    caretElement: JQuery<HTMLElement>;
    clearedTooltip?: ShipTooltip; // the tooltip clearSide last chose a side for
    clearedSide?: 'left' | 'right';
    longPressOrigin?: Point | null;
    lastPointerType?: string; // the last row press's pointerType ('' when the event had none)
    show(): void;
    reposition(position?: Offset | Point): boolean;
    destroy(): void;
    close(): void;
    rowPayload(ship: Ship, activating?: boolean): BoardPayload;
    onCardDocked(card: ShipTooltip): void;
    onCardGone(card: ShipTooltip | null | undefined): void;
    showList(): void;
    addEntryElement(value: unknown, condition?: unknown): void;
    update(ship: Ship, selectedShip: Ship): void;
    refresh(): void;
    captureBox(): { top: number } | null;
    reflow(before?: { top: number } | null): void;
    positionSelf(): void;
    activateShip(ship: Ship): void;
    placeTooltipClear(): void;
    endTouchPreview(ship: Ship): void;
    cancelLongPress(): void;
    navigables(): HTMLElement[];
    focusables(): HTMLElement[];
}

export interface HexPickerConstructor {
    new (selectedShip: Ship, ships: Ship | Ship[], payload: BoardPayload, phaseStrategy: PhaseStrategy): HexPicker;
    prototype: HexPicker;
}

/*
 * window.SelectFromShips — the Hex Stack Picker.
 *
 * See SELECT_FROM_SHIPS_PLAN.md. This popup has exactly two jobs:
 *   (A) disambiguate  — "several units are stacked here; which one did you mean?"
 *   (B) offer hex actions — during Deployment, "place the selected unit here" /
 *       "dock it into one of the carriers here".
 *
 * It used to be a clickable copy of the hover ShipTooltip: it shared that surface's
 * .shipNameContainer class, and therefore its opacity:0.65, over a moving starfield, with
 * ~19px bare-text rows and no viewport clamping. It is now what it always was — a context
 * menu for a hex — and lives in its own .fv-hexpicker namespace with its own stylesheet
 * (styles/hexPicker.css), so no tooltip rule is touched and the two surfaces are no longer
 * coupled by accident.
 *
 * The DEPLOY / DOCK eligibility blocks below are carried across VERBATIM from the old
 * implementation; they encode several hard-won rulings and only the DOM they emit changed.
 */
export function createSelectFromShips(): HexPickerConstructor {

    let HTML = '<div class="fv-hexpicker"></div>';

    // ── Thresholds ──────────────────────────────────────────────────────────────
    // Grouping keys on CATEGORY COUNT; density keys on UNIT COUNT; run-collapsing keys
    // on RUN LENGTH. Three independent knobs on purpose, so any one can be retuned
    // without disturbing the others. The geometry they select between lives in the
    // tuning-knob block at the top of hexPicker.css.
    let GROUP_MIN_CATEGORIES = 2;   // headers appear at ANY stack size once 2+ buckets fill
    let DENSE_AT_UNITS = 8;   // >8 UNITS in the hex -> the dense tier. Keep in
    //                                 step with --hp-dense-at in hexPicker.css.
    let COLLAPSE_RUN_MIN = 3;   // consecutive identical rows collapse from 3 up
    let LONG_PRESS_MS = 500;   // matches webglScene's canvas long-press exactly
    let SHEET_MAX_WIDTH = 765;   // px; see useSheet()
    let EDGE_MARGIN = 8;   // viewport clamp inset
    let CARET_HALF = 8;   // half the caret triangle. It runs down a VERTICAL edge, so
    //                                 this is half its height, not half its width.
    let TOUCH_SLOP = 10;  // px of movement that cancels a long press
    let TOOLTIP_GAP = 10;  // gap left when the hover tooltip has to be slid clear
    let FLIP_SLACK = 24;  // px of SPARE room the far side must offer before a flip

    let CATEGORY_ORDER: HexPickerCategory[] = ['ship', 'flight', 'mine', 'terrain'];
    let CATEGORY_LABEL: Record<HexPickerCategory, string> = { ship: 'Ships', flight: 'Flights', mine: 'Mines', terrain: 'Terrain' };

    let INI_TITLE = 'Initiative order';

    // Which of the two shapes this instance takes. An anchored popover is the wrong form
    // on a phone: the anchor is under the finger that opened it, and there is no room
    // above a hex near the screen edge. The width test catches small windows; the pointer
    // test catches tablets that are wide but still finger-driven. Either alone is enough.
    function useSheet() {
        let coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
        return coarse || window.innerWidth <= SHEET_MAX_WIDTH;
    }

    function clamp(value: number, low: number, high: number) {
        if (high < low) return low;
        return Math.min(Math.max(value, low), high);
    }

    // Was the interaction being handled driven by a finger rather than a mouse?
    //
    // `contextmenu` carries no pointerType of its own, so this reads the type recorded by
    // the most recent pointerdown on a row. The media query is only the fallback for a
    // contextmenu that somehow arrives without one: (pointer: coarse) describes the
    // PRIMARY input, so it is true on a phone or tablet and false on a touchscreen laptop
    // being driven with its mouse — which is the distinction wanted here.
    function isTouchInteraction(this: HexPicker) {
        if (this.lastPointerType) return this.lastPointerType !== 'mouse';
        return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    }

    // =========================================================================
    //  Construction
    // =========================================================================

    const HexPicker = function HexPicker(this: HexPicker, selectedShip: Ship, ships: Ship | Ship[], payload: BoardPayload, phaseStrategy: PhaseStrategy) {
        this.element = window.jQuery(HTML);
        this.ships = ([] as Ship[]).concat(ships);
        this.ships.sort(byInitiativeOrder); //ascending Initiative order, matching the INI column
        this.position = payload.hex;
        this.payload = payload;
        this.selectedShip = selectedShip;
        this.phaseStrategy = phaseStrategy;

        this.sheet = useSheet();
        this.destroyed = false;
        // Both are PER-INSTANCE and deliberately not remembered between openings: a
        // player who folded "Mines" once must never later open a picker with units
        // silently hidden.
        this.foldedGroups = {};
        this.expandedRuns = {};
        this.longPressTimer = null;
        this.longPressFired = false;
        this.previousFocus = null;
        this.hoveredShipId = null;
        //Which side of the hex the card sits on, once positionSelf() has decided. Null
        //until the first placement; see positionSelf for why it is then STICKY.
        this.placement = null;
        //The hex's viewport point as of the last placement. reflow() re-places the caret
        //from it after a fold, without re-running the side decision.
        this.anchorPoint = null;
        //Set once the header has been dragged. Per-instance: the next opening re-anchors
        //on its own hex, so a dragged position is never remembered.
        this.dragged = false;

        // Kept verbatim from the classic picker. These are what stop a drag that starts
        // on the popup from panning the map, and stop the hover tooltip flickering
        // underneath it. They do NOT cover touchmove, so the list still scrolls on touch.
        this.element.on('mousedown', function (e: JQuery.TriggeredEvent) {
            e.preventDefault();
        });
        this.element.on('mouseup', function (e: JQuery.TriggeredEvent) {
            e.preventDefault();
        });
        this.element.on('mouseover', function (e: JQuery.TriggeredEvent) {
            e.preventDefault(); e.stopPropagation();
        });
        //preventDefault only, deliberately NOT stopPropagation. webglScene binds its mouse
        //handlers to #pagecontainer, which is a SIBLING of this card (both are appended to
        //body), so map hover never sees these events in the first place — while a
        //document-level listener that does care, such as a jQuery-UI drag already in
        //progress, would stall as the cursor crossed the card.
        this.element.on('mousemove', function (e: JQuery.TriggeredEvent) {
            e.preventDefault();
        });
        this.element.on('mouseout', function (e: JQuery.TriggeredEvent) {
            e.preventDefault(); e.stopPropagation();
        });

        this.element
            .attr('role', 'menu')
            .attr('tabindex', '-1')
            .attr('aria-label', 'Units in hex');

        if (this.sheet) {
            this.element.addClass('fv-hexpicker--sheet');
        }
        // Density keys on how crowded the HEX is, not on how many rows survived
        // collapsing — a 20-unit stack that folds down to 8 rows is still a dense hex.
        if (this.ships.length > DENSE_AT_UNITS) {
            this.element.addClass('fv-hexpicker--dense');
        }

        this.actions = buildActions.call(this);
        this.model = buildModel.call(this);

        render.call(this);

        this.show();
    } as unknown as HexPickerConstructor;

    HexPicker.prototype.show = function (this: HexPicker) {
        this.previousFocus = document.activeElement as HTMLElement | null; // focus() is read on it in destroy()

        this.element.appendTo('body');
        // positionSelf() reads offsetWidth/offsetHeight, which forces layout with the
        // card still at opacity:0 — so adding the class immediately after is a real
        // transition start, not a same-frame no-op. No rAF needed (and none wanted: a
        // backgrounded tab would leave the card permanently invisible).
        this.positionSelf();
        this.element.addClass('fv-hexpicker--in');

        let self = this;
        this.keyHandler = function (event: JQuery.KeyDownEvent) { onKeyDown.call(self, event); };
        // Bound on DOCUMENT rather than window so that stopPropagation() here beats
        // webglScene's window-level keydown — otherwise Space would activate a row AND
        // toggle replay play/pause.
        window.jQuery(document).on('keydown', this.keyHandler);

        try {
            (this.element[0] as HTMLElement).focus({ preventScroll: true });
        } catch (e) {
            (this.element[0] as HTMLElement).focus();
        }
    };

    HexPicker.prototype.reposition = function (this: HexPicker, position?: Offset | Point) {
        if (position) {
            this.position = position;
        }

        //Returning truthy matters: the onZoomCallbacks/onScrollCallbacks filter keeps
        //only callbacks that return truthy, so returning undefined silently unregisters.
        if (this.destroyed) {
            return true;
        }

        this.positionSelf();
        //⚠️ This is what stops the hover tooltip jumping mid-zoom. PhaseStrategy's
        //onZoom/onScroll callback list is [repositionTooltip, positionMovementUI,
        //repositionSelectFromShips], so the tooltip has ALREADY been re-anchored on its
        //own hex by the time we get here — any avoidance nudge applied when the row was
        //first hovered is gone. Re-deriving it now makes the answer the same on every
        //step of the gesture instead of only on the first.
        this.placeTooltipClear();

        return true;
    };

    HexPicker.prototype.destroy = function (this: HexPicker) {
        if (!this.destroyed) {
            this.destroyed = true;
            this.cancelLongPress();
            if (this.keyHandler) {
                window.jQuery(document).off('keydown', this.keyHandler);
                this.keyHandler = null;
            }

            /* A card docked to this picker (SHIP_TOOLTIP_REDESIGN_PLAN.md Stages 6-7). One inside the
               sheet lives in the sheet and goes with it. One beside the card drops its dock and returns
               to its own unit - it is the card's own move (undock), the picker only says it is going. */
            let tooltip = this.phaseStrategy && this.phaseStrategy.shipTooltip;
            if (tooltip && tooltip.dock && tooltip.dock.picker === this) {
                if (tooltip.dock.container && typeof this.phaseStrategy.hideShipTooltip === 'function') {
                    this.phaseStrategy.hideShipTooltip(tooltip);
                } else if (typeof tooltip.undock === 'function') {
                    tooltip.undock();
                }
            }
        }

        this.element.remove();

        let previous = this.previousFocus;
        this.previousFocus = null;
        if (previous && previous !== document.body && document.contains(previous)) {
            try { previous.focus({ preventScroll: true }); } catch (e) { /* best effort */ }
        }
    };

    // Close initiated from inside the card (✕ / Esc). Hands the phaseStrategy a chance to
    // drop its reference first, so a later reposition() can't reach a dead instance.
    HexPicker.prototype.close = function (this: HexPicker) {
        if (this.phaseStrategy && typeof this.phaseStrategy.hideSelectFromShips === 'function') {
            this.phaseStrategy.hideSelectFromShips(this);
        }
        this.destroy();
    };

    /* The payload a ROW hands the phase strategy (Stages 6-7): the picker's own, plus where the ship
       card that click or hover opens should go.
         - desktop: DOCKED beside this card, level with the row (D5) - for a hover always, and for a
           click only where the picker stays open (keepsSelectFromShipsOpen). In the other phases a
           selection closes the picker, and a card docked to it would have nothing to stand beside.
         - the sheet (touch): a TAP in a sticky phase drills down - the card replaces the list inside
           the sheet (D9). A press is only the preview, which stays where it was.
       showShipTooltip only honours a dock from the picker that is open right now. */
    HexPicker.prototype.rowPayload = function (this: HexPicker, ship: Ship, activating?: boolean) {
        let keepOpen = !!(this.phaseStrategy && typeof this.phaseStrategy.keepsSelectFromShipsOpen === 'function'
            && this.phaseStrategy.keepsSelectFromShipsOpen());
        let dock: ShipCardDock = { picker: this, shipId: ship.id };

        if (this.sheet) {
            if (!activating || !keepOpen || !this.cardSlot) return this.payload;
            dock.container = this.cardSlot;
        } else if (activating && !keepOpen) {
            return this.payload;
        }

        return window.jQuery.extend({}, this.payload, { dock: dock });
    };

    //The ship card's half of the sheet drill-down. The card says when it moves in and out; the
    //picker only shows its list or hides it.
    HexPicker.prototype.onCardDocked = function (this: HexPicker, card: ShipTooltip) {
        if (this.destroyed || !card.dock || !card.dock.container) return;
        this.dockedCard = card;
        this.element.addClass('fv-hexpicker--detail');
    };

    HexPicker.prototype.onCardGone = function (this: HexPicker, card: ShipTooltip | null | undefined) {
        if (this.dockedCard !== card) return;
        this.dockedCard = null;
        this.element.removeClass('fv-hexpicker--detail');
    };

    //"‹ N units in hex": back from a drilled-down card to the list.
    HexPicker.prototype.showList = function (this: HexPicker) {
        let card = this.dockedCard;
        if (card && this.phaseStrategy && this.phaseStrategy.shipTooltip === card
            && typeof this.phaseStrategy.hideShipTooltip === 'function') {
            this.phaseStrategy.hideShipTooltip(card);
        } else if (card) {
            card.destroy();
        }
        this.onCardGone(card);
    };

    //Unreferenced today, kept as a harmless stub so the public surface is unchanged.
    HexPicker.prototype.addEntryElement = function (this: HexPicker, value: unknown, condition?: unknown) {
        if (condition === false || condition === 0 || condition === null) return;
    };

    HexPicker.prototype.update = function (this: HexPicker, ship: Ship, selectedShip: Ship) {

    };

    /* Re-render the rows from a fresh model (SHIP_TOOLTIP_REDESIGN_PLAN.md Stage 1). What changes
       today is the SELECTED row; PhaseStrategy.setSelectedShip and deselectShip call this through
       refreshSelectFromShips.

       Everything the player has set on this instance survives: folded groups and expanded runs
       live on `this` and renderList reads them; the list's scroll position and the card's top are
       carried across by hand (reflow holds the top, as a fold does); and keyboard focus goes back
       to the same unit's row when it was in the list - Enter on a focused row is how the keyboard
       selects, and that selection is exactly what calls this. */
    HexPicker.prototype.refresh = function (this: HexPicker) {
        if (this.destroyed || !this.listElement) return;

        /* Stage 5 also calls this from onShipEwChanged and onSystemDataChanged - the second fires on
           every weapon click - so nothing is rebuilt unless a row would actually render differently.
           Every row's whole rendered content is its descriptor key (the run-collapsing rule), so
           equal keys mean an identical list: same DOM, same hover, nothing to do. */
        let model = buildModel.call(this);
        if (modelSignature(model) === modelSignature(this.model)) return;

        let focusedId: string | null = null;
        let active = document.activeElement;
        if (active && window.jQuery.contains((this.listElement[0] as HTMLElement), active)) {
            focusedId = window.jQuery(active).closest('.fv-hexpicker__row').attr('data-ship-id') || null;
        }
        let scrollTop = (this.listElement[0] as HTMLElement).scrollTop;
        let before = this.captureBox();

        this.model = model;
        renderList.call(this);

        (this.listElement[0] as HTMLElement).scrollTop = scrollTop;
        //reflow() below re-places a card docked beside the rows; a still-docked sheet has no box to
        //hold (captureBox is null) and skips it, so the sheet is handled here.
        if (!before) this.placeTooltipClear();
        if (focusedId !== null) {
            let row = this.listElement.find('.fv-hexpicker__row').filter(function (this: HTMLElement) {
                return this.getAttribute('data-ship-id') === focusedId;
            })[0];
            if (row) {
                try { row.focus({ preventScroll: true }); } catch (e) { row.focus(); }
            }
        }

        this.reflow(before);
    };

    // =========================================================================
    //  Positioning
    // =========================================================================

    // Measure the card BEFORE a re-render, so reflow() below can hold its top steady
    // across the size change. Null for a still-docked sheet, where the bottom edge is
    // pinned by CSS and the sheet grows upward on its own — but a sheet that has been
    // DRAGGED runs on left/top like a card and needs the same treatment.
    HexPicker.prototype.captureBox = function (this: HexPicker) {
        if (this.sheet && !this.dragged) return null;
        return { top: (this.element[0] as HTMLElement).getBoundingClientRect().top };
    };

    // Re-place the card after folding a group or expanding a run — WITHOUT re-anchoring.
    //
    // Calling positionSelf() here is what made the card jump: it re-runs the side
    // decision from scratch, so a card that had flipped to the hex's LEFT because it was
    // too wide to fit on the right would flip back the moment a fold changed anything.
    // The player folds one group and the whole menu leaps across the hex.
    //
    // Instead hold the TOP, which is how every collapsible panel behaves — and, because
    // the caret is re-placed from the anchor afterwards, ALSO what keeps the caret on the
    // hex: the hex is at a fixed screen position, so a card whose top has not moved still
    // meets it at the same absolute height. The caret only disappears if a fold shrinks
    // the card past the hex entirely, which takes folding away more than half of it.
    HexPicker.prototype.reflow = function (this: HexPicker, before?: { top: number } | null) {
        if (!before) return;

        let node = (this.element[0] as HTMLElement);
        let width = node.offsetWidth;
        let height = node.offsetHeight;

        let left = clamp(node.getBoundingClientRect().left,
            EDGE_MARGIN, window.innerWidth - width - EDGE_MARGIN);
        let top = clamp(before.top,
            EDGE_MARGIN, window.innerHeight - height - EDGE_MARGIN);

        this.element.css({ left: left + 'px', top: top + 'px' });

        if (!this.dragged) {
            placeCaret.call(this, top, height);
        }

        //A fold, an expanded run or a refresh moved the rows: a card docked beside one follows it.
        this.placeTooltipClear();
    };

    // Keep the caret level with the hex AFTER the clamp; hide it when the anchor ended up
    // outside the card, where a caret would be pointing at nothing. The card is anchored
    // beside its hex, so this runs down the card's vertical edge — `top` and `height` are
    // the card's, and the anchor is the hex's viewport point recorded by positionSelf.
    function placeCaret(this: HexPicker, top: number, height: number) {
        if (!this.caretElement || !this.anchorPoint) return;

        let caretY = this.anchorPoint.y - top;
        if (caretY < CARET_HALF * 2 || caretY > height - CARET_HALF * 2) {
            this.caretElement.hide();
        } else {
            this.caretElement.show().css('top', (caretY - CARET_HALF) + 'px');
        }
    }

    HexPicker.prototype.positionSelf = function (this: HexPicker) {
        // A sheet that re-anchored on pinch-zoom would jump around under the finger, and
        // repositionSelectFromShips fires on every zoom AND every scroll. The same call
        // is what would yank a dragged card back onto its hex, so a drag opts out too.
        if (this.sheet || this.dragged) {
            return;
        }

        let position = this.position;
        let point;
        if (position instanceof window.hexagon.Offset) {
            point = window.coordinateConverter.fromHexToViewport(position);
        } else {
            point = window.coordinateConverter.fromGameToViewPort(position);
        }

        // THE CARD SITS BESIDE ITS HEX, NOT ABOVE OR BELOW IT.
        //
        // Above/below is the obvious placement for a popover and it was the wrong one
        // here, because the hover ShipTooltip is anchored BELOW the hex too — so the two
        // surfaces were competing for one strip of screen. The picker won by shoving the
        // tooltip out of the way (placeTooltipClear used to move it unconditionally), and
        // that shove lasted exactly until the next zoom or scroll step: PhaseStrategy's
        // onZoomCallbacks re-anchor the tooltip on its own hex, so it snapped back under
        // the card and stayed there. Vacating the vertical strip entirely is what lets
        // the tooltip simply open where it always opens.
        //
        // Half the hex's WIDTH, since the gap being cleared is now a horizontal one.
        // Clamped exactly as the old yOffset was: at extreme zoom a raw half-hex is
        // either a hairline or half the screen.
        let xOffset = clamp(window.coordinateConverter.getHexWidthViewport() / 2, 20, 100);

        let node = (this.element[0] as HTMLElement);
        let width = node.offsetWidth;
        let height = node.offsetHeight;

        // How much width each side of the hex can actually hold.
        let roomRight = (window.innerWidth - EDGE_MARGIN) - (point.x + xOffset);
        let roomLeft = (point.x - xOffset) - EDGE_MARGIN;

        // The left/right choice is STICKY, and that is the whole point of this block.
        //
        // positionSelf() runs on EVERY zoom step and every scroll, and re-deciding from
        // scratch each time is what made the card hop across its own hex mid-pinch: zoom
        // changes the hex's viewport position AND xOffset (half the hex width, clamped
        // 20..100), so a card that had flipped left because it did not fit right would
        // find it fitted again a step later, jump across, then jump back on the next
        // step. The player was doing one continuous gesture and the menu answered with
        // two different layouts.
        //
        // So: decide once, on the first placement — prefer the RIGHT. After that keep
        // that side for as long as it still holds the card, and require FLIP_SLACK px of
        // SPARE room on the far side before moving, so a hex parked on the boundary
        // cannot oscillate between two answers that are both marginal. Neither side
        // fitting keeps the current one and lets the clamp below deal with it, which is
        // the least surprising of the bad options.
        let fitsRight = width <= roomRight;
        let fitsLeft = width <= roomLeft;
        let onLeft;

        if (!this.placement) {
            onLeft = !fitsRight;
        } else if (this.placement === 'right') {
            onLeft = !fitsRight && (width + FLIP_SLACK <= roomLeft);
        } else {
            onLeft = !(!fitsLeft && (width + FLIP_SLACK <= roomRight));
        }
        this.placement = onLeft ? 'left' : 'right';

        let left = onLeft ? point.x - xOffset - width : point.x + xOffset;
        //Level with the hex rather than hanging off it: the caret then lands in the
        //middle of the card's edge, and a fold has to eat more than half the card before
        //the anchor drops off it (see reflow).
        let top = point.y - height / 2;

        left = clamp(left, EDGE_MARGIN, window.innerWidth - width - EDGE_MARGIN);
        top = clamp(top, EDGE_MARGIN, window.innerHeight - height - EDGE_MARGIN);

        this.element.css({ left: left + 'px', top: top + 'px' });
        this.element
            .toggleClass('fv-hexpicker--left', onLeft)
            .toggleClass('fv-hexpicker--right', !onLeft);

        this.anchorPoint = point;
        placeCaret.call(this, top, height);
    };

    // =========================================================================
    //  Model
    // =========================================================================

    function categoryOf(ship: Ship): HexPickerCategory {
        if (window.gamedata.isTerrain(ship.shipSizeClass, ship.userid)) return 'terrain';
        if (ship.mine) return 'mine';
        if (ship.flight) return 'flight';
        return 'ship';
    }

    // The movement GROUP number the Order of Battle prints down its left edge, not the
    // raw initiative total — ships that move together share one, which is the thing
    // actually worth knowing in a stacked hex. null (rendered as an em dash) for anything
    // with no group of its own; see SimultaneousMovementRule.getMovementGroup, which is
    // also what the movement-phase map badge numbers itself from.
    function iniOrderOf(ship: Ship) {
        return window.SimultaneousMovementRule.getMovementGroup(ship);
    }

    // List order matches the INI column: group 1 (the first to move) at the top, counting
    // up. getIniativeOrder numbers the groups from the LOWEST raw initiative total, so
    // ascending INI order means ascending raw initiative — the exact reverse of
    // shipManager.hasWorseInitiveSort, which this list used to use. Units with no INI of
    // their own (mines, terrain, not-yet-deployed) sort on their raw total like everything
    // else; mines and terrain are in their own categories anyway.
    function byInitiativeOrder(a: Ship, b: Ship) {
        if (a.iniative < b.iniative) return -1;
        if (a.iniative > b.iniative) return 1;
        if (a.iniativebonus < b.iniativebonus) return -1;
        if (a.iniativebonus > b.iniativebonus) return 1;
        //Ids can arrive as strings (spawned units), so compare them numerically. Keeping
        //a stable tail also keeps a bulk buy's "#1, #2, #3" in number order.
        return parseInt(a.id, 10) - parseInt(b.id, 10);
    }

    //Ids can arrive as strings (spawned units), so compare them as strings when the objects differ.
    function isSameUnit(a?: Ship | null, b?: Ship | null) {
        return !!(a && b && (a === b || String(a.id) === String(b.id)));
    }

    function describe(ship: Ship, selectedShip: Ship | null) {
        let category = categoryOf(ship);
        let label = ship.name;
        let masked = false;

        if (ship.mine) {
            let stealthSystem = window.shipManager.systems.getSystemByName(ship, "mineStealth");
            if (stealthSystem && !stealthSystem.isMineRevealed(ship)) {
                label = "Mine";
                masked = true;
            }
        }

        let chips: string[] = [];
        let deployTurn = window.shipManager.getTurnDeployed(ship);
        if (deployTurn > window.gamedata.turn) chips.push('Deploys T' + deployTurn);
        if (masked) chips.push('Unrevealed');
        if (category === 'terrain') chips.push('Terrain');

        // A masked mine's shipClass and imagePath BOTH still identify the mine type that
        // the name masking exists to hide. Suppress the class line and swap the
        // silhouette for a generic glyph — the text masking is the only reason adding art
        // here is safe at all. The same rule applies to a collapsed run's summary row.
        let shipClass = masked ? '' : String(ship.shipClass || '');
        //Don't repeat the name as its own class line (terrain and bulk stems do this).
        if (shipClass === label) shipClass = '';

        let descriptor = {
            ship: ship,
            category: category,
            label: label,
            masked: masked,
            //Replay-aware active-fighter count; shared with the hover ShipTooltip's
            //stack grid, which prints the same number over the flight's silhouette.
            count: ship.flight ? window.shipManager.systems.getActiveFighterCount(ship) : null,
            shipClass: shipClass,
            chips: chips,
            art: masked ? null : ship.imagePath,
            allyClass: getAllyClass(ship),
            teamVars: getTeamColorVars(ship),
            ini: iniOrderOf(ship),
            //The phase strategy's selected unit (SHIP_TOOLTIP_REDESIGN_PLAN.md Stage 1). The picker
            //now stays open after a row selects one of your units, so the list says which one.
            selected: isSameUnit(ship, selectedShip),
            //What the player has DONE with this unit this turn (Stage 5): their OEW on it, or
            //where it is firing. Rendered as state chips, each in its own colour.
            badges: stateBadges(ship, selectedShip, category, masked)
        } as HexPickerRow; // key is filled in below

        // The comparison key is the RENDERED CONTENT, not the ship type or phpclass: two
        // mines are "the same" only when the player would see the same row twice. Art is
        // part of the key only when it is actually drawn — two masked mines of different
        // types both render the generic glyph and so must still be able to merge.
        descriptor.key = [
            category, label, shipClass, chips.join('|'), descriptor.allyClass,
            descriptor.teamVars,
            descriptor.ini === null ? '-' : descriptor.ini,
            descriptor.count === null ? '-' : descriptor.count,
            masked ? 'MASKED' : (descriptor.art || ''),
            descriptor.selected ? 'SELECTED' : '',
            descriptor.badges.map(function (badge: HexPickerBadge) { return badge.kind + ':' + badge.text; }).join('|')
        ].join('');

        return descriptor;
    }

    /* The state badges (SHIP_TOOLTIP_REDESIGN_PLAN.md §6.2, Stage 5), Initial Orders, Pre-Firing and
       Firing only - the phases the picker stays open in, where the player works the stack:
         - `OEW n` on an enemy row: the SELECTED unit's OEW on it - your own allocation only;
         - `⌖ ‹target›` / `⌖ N targets` on one of YOUR rows: where its guns point this turn - your
           own orders only. Interception is not a target.
       Part of the run key, so two rows only collapse when they would render the same.
       ⚠️ Null-safe and fail-closed (trap 1): a throw here would take the whole picker down, so any
       read that fails simply draws no badge. */
    function stateBadges(ship: Ship, selectedShip: Ship | null, category: string, masked?: boolean) {
        let badges: HexPickerBadge[] = [];
        let phase = Number(window.gamedata.gamephase);
        if (category === 'terrain' || (phase !== 1 && phase !== 3 && phase !== 5)) return badges;

        try {
            if (selectedShip && !isSameUnit(ship, selectedShip) && !window.gamedata.isMyorMyTeamShip(ship) && window.ew) {
                let oew = window.ew.getOffensiveEW(selectedShip, ship);
                if (oew > 0) badges.push({ kind: 'oew', text: 'OEW ' + oew });
            }
        } catch (e) { /* no badge */ }

        try {
            if (!masked && window.gamedata.isMyShip(ship) && window.weaponManager) {
                let targets: string[] = [];
                window.weaponManager.getAllFireOrders(ship).forEach(function (fire: FireOrder) {
                    if (!fire || fire.turn != window.gamedata.turn) return;
                    if (String(fire.type || '').toLowerCase().indexOf('intercept') !== -1) return;
                    let key = (fire.targetid != null && fire.targetid != -1) ? String(fire.targetid) : 'hex';
                    if (targets.indexOf(key) === -1) targets.push(key);
                });
                if (targets.length === 1) {
                    badges.push({ kind: 'target', text: '\u2316 ' + targetName(targets[0] as string) });
                } else if (targets.length > 1) {
                    badges.push({ kind: 'target', text: '\u2316 ' + targets.length + ' targets' });
                }
            }
        } catch (e) { /* no badge */ }

        return badges;
    }

    //A fire order's target as this player may name it: a hex, a masked mine as "Mine", a unit they
    //cannot see as nothing more than "target".
    function targetName(key: string) {
        if (key === 'hex') return 'hex';
        let target = window.gamedata.getShip(key);
        if (!target || window.shipManager.shouldBeHidden(target)) return 'target';
        if (target.mine) {
            let stealthSystem = window.shipManager.systems.getSystemByName(target, "mineStealth");
            if (stealthSystem && !stealthSystem.isMineRevealed(target)) return 'Mine';
        }
        return target.name;
    }

    // Consecutive rows that would render IDENTICALLY are not a choice, they are a
    // repetition. In practice this can essentially only fire on an unscanned enemy
    // minefield: individually-bought ships take a player-supplied name, bulk purchases are
    // server-numbered "#1, #2, …" by numberBulkCopy, and the INI value is part of the key.
    function collapseRuns(list: HexPickerRow[]) {
        let items: HexPickerItem[] = [];
        let i = 0;
        while (i < list.length) {
            let j = i + 1;
            while (j < list.length && (list[j] as HexPickerRow).key === (list[i] as HexPickerRow).key) j++; // i and j are bounded by list.length

            if (j - i >= COLLAPSE_RUN_MIN) {
                //Index-qualified so two runs that happen to share a key stay independent.
                items.push({ type: 'run', id: i + '' + (list[i] as HexPickerRow).key, members: list.slice(i, j) });
            } else {
                for (let k = i; k < j; k++) items.push({ type: 'row', descriptor: list[k] as HexPickerRow }); // k < j <= list.length
            }
            i = j;
        }
        return items;
    }

    //Everything the list renders from a model, as one string (see refresh).
    function modelSignature(model?: HexPickerModel) {
        if (!model || !model.groups) return '';
        return (model.showHeaders ? 'H' : '') + model.groups.map(function (group: HexPickerGroup) {
            return group.category + '#' + group.items.map(function (item: HexPickerItem) {
                return item.type === 'row' ? item.descriptor.key : item.id + '*' + item.members.length;
            }).join('\x02');
        }).join('\x03');
    }

    function buildModel(this: HexPicker) {
        let selectedShip = this.phaseStrategy ? this.phaseStrategy.selectedShip : null;
        let descriptors = this.ships.map(function (ship: Ship) {
            return describe(ship, selectedShip);
        });

        let buckets = {} as Record<HexPickerCategory, HexPickerRow[]>; // filled for every category on the next line
        CATEGORY_ORDER.forEach(function (category) { buckets[category] = []; });
        descriptors.forEach(function (descriptor: HexPickerRow) { buckets[descriptor.category].push(descriptor); });

        let groups: HexPickerGroup[] = [];
        CATEGORY_ORDER.forEach(function (category) {
            if (!buckets[category].length) return;
            groups.push({
                category: category,
                label: CATEGORY_LABEL[category],
                count: buckets[category].length,
                items: collapseRuns(buckets[category])
            });
        });

        return {
            groups: groups,
            showHeaders: groups.length >= GROUP_MIN_CATEGORIES
        };
    }

    // =========================================================================
    //  Deployment actions — eligibility carried across VERBATIM
    // =========================================================================

    function buildActions(this: HexPicker) {
        let actions: HexPickerAction[] = [];

        // --- "DEPLOY HERE" DURING DEPLOYMENT PHASE ---
        if (window.gamedata.gamephase == -1 && this.phaseStrategy.selectedShip) {
            // Guarantee we don't present the deployment option if the unit is ALREADY right here
            let rawPos = window.shipManager.getShipPosition(this.phaseStrategy.selectedShip);
            let parsedSelectedPos = new window.hexagon.Offset(rawPos);

            // Replicate the exact isBlocked occupancy check from DeploymentPhaseStrategy to explicitly deny the button appearing when dropping onto illegal stacked hexes
            let isBlocked = false;
            let shipsInHex = window.shipManager.getShipsInSameHex(this.phaseStrategy.selectedShip, this.payload.hex);

            let hasTerrain = shipsInHex.some(function (s: Ship) {
                return window.gamedata.isTerrain(s.shipSizeClass, s.userid) || (s.Huge > 0 && s.Huge <= 3);
            });

            //⚠️ LCVs are no longer exempt from the same-hex block (revised 2026-09-11, the Docking
            //Bay's rule - mirrors DeploymentPhaseStrategy.onHexClicked): over a carrier's hex an LCV
            //gets the DOCK button below, never DEPLOY.

            /* REINFORCEMENTS_PLAN.md STAGE 7 - an arrival bypasses BOTH blocks, exactly as it does
               in DeploymentPhaseStrategy.onHexClicked (which this whole check is a copy of - keep
               the two in step). The vortex it must stand in is terrain, so `hasTerrain` alone would
               hide this button on the only hex the unit is allowed to occupy; and a wave stacks in
               that one hex by rule (§2.4), so the one-ship-per-hex block has to go too. */
            /* FIGHTERS NO LONGER STACK IN DEPLOYMENT - NOT WITH SHIPS, NOT WITH EACH OTHER (user, 2026-11-20):
               a ship or a flight needs a hex holding nothing but mines. The escort rule that needed fighters on
               a ship's hex is gone (Defensive Intercept replaced it); the full rationale is in
               DeploymentPhaseStrategy.onHexClicked. The old rule is kept, commented out, for a rollback. A flight
               over a carrier still gets the DOCK button below - only DEPLOY is withheld. */
            if (window.shipManager.isArrivingReinforcement(this.phaseStrategy.selectedShip)) {
                isBlocked = false;
            } else if (hasTerrain) {
                isBlocked = true;
            //} else if (!(this.phaseStrategy.selectedShip.mine || this.phaseStrategy.selectedShip.flight)) {   //old rule: flights and mines stacked with anything
            //    isBlocked = shipsInHex.some(function (s) { return !(s.mine || s.flight); });
            } else if (!this.phaseStrategy.selectedShip.mine) {
                //nothing in the hex but mines - the unit itself aside, which getShipsInSameHex lists too
                let selectedId = this.phaseStrategy.selectedShip.id;
                isBlocked = shipsInHex.some(function (s: Ship) { return s.id !== selectedId && !s.mine; });
            }

            //The LCV dock shortcut surfaces this popup WITHOUT pre-validating the
            //deploy position (docking needs none), so the DEPLOY button must check
            //the selected ship's deploy zone itself — otherwise it would offer to
            //place an LCV on a hex outside its deployment area. Non-LCV callers
            //already validated upstream; the check is a cheap belt-and-braces there.
            let posLegal = (typeof window.validateDeploymentPositionForShip !== 'function')
                ? true
                : window.validateDeploymentPositionForShip(this.phaseStrategy.selectedShip, this.payload.hex);

            if (!isBlocked && posLegal && (!parsedSelectedPos || parsedSelectedPos.q !== this.payload.hex.q || parsedSelectedPos.r !== this.payload.hex.r)) {
                let selectedName = this.phaseStrategy.selectedShip.name;
                actions.push({
                    kind: 'deploy',
                    label: 'DEPLOY ' + selectedName.toUpperCase(),
                    note: '',
                    onActivate: function (this: HexPicker) {
                        this.phaseStrategy.onHexClicked(this.payload);
                        this.destroy();
                    }.bind(this)
                });
            }

            // Stage 7 (Hangar Ops): if the player has a flight selected and the
            // clicked ship(s) include friendly carriers with hangars that fit
            // the flight, expose a single DOCK button. If exactly one carrier
            // is eligible, clicking it auto-docks into that carrier's first
            // compatible hangar. If multiple carriers are eligible (Issue 6),
            // clicking opens a sub-picker dialog so the player picks which
            // carrier — mirrors the Firing-Phase Dock flow, minus splitting.
            if (this.phaseStrategy.selectedShip.flight && window.DeploymentDock) {
                let flight = this.phaseStrategy.selectedShip;
                let eligibleCarriers: EligibleCarrier[] = [];
                this.ships.forEach(function (s: Ship) {
                    if (!s || s.flight) return;
                    if (!window.gamedata.isMyShip(s)) return;
                    if (!window.DeploymentDock.shipHasOpenableDockDialog(s)) return;
                    //shipHasOpenableDockDialog only asks about the CARRIER. A deploy-docked flight
                    //starts inside the hangar, so the two must join the board on the SAME turn —
                    //and "both being placed this phase" does not imply that, since turn-1 and
                    //turn-2 units are both placed on turn 1. See DeploymentDock.arrivesOnSameTurn.
                    if (typeof window.DeploymentDock.arrivesOnSameTurn === 'function'
                        && !window.DeploymentDock.arrivesOnSameTurn(s, flight)) return;
                    //Same slot/owner, matching findPendingFlightsForCarrier (the tooltip route) and
                    //HangarOps::validateDeployBayOrders, which rejects a cross-slot dock outright.
                    //Without this the button offers a dock the server refuses at commit time.
                    if (parseInt(s.slot, 10) !== parseInt(flight.slot, 10)) return;
                    if (parseInt(s.userid, 10) !== parseInt(flight.userid, 10)) return;
                    //A bay-by-bay eligible list (whole flight fits one bay) is the
                    //common case. But the carrier's rails/bays are a COMBINED pool:
                    //a flight bigger than any single bay (e.g. 9 fighters vs 6-box
                    //rails) is still dockable if the carrier's TOTAL free space
                    //holds it — auto-distribute spreads it across bays on click.
                    //Surface the DOCK button on combined capacity, not just
                    //single-bay fit, so it doesn't disappear when space remains.
                    let eligible = window.DeploymentDock.eligibleHangarsForFlight(s, flight);
                    if (eligible.length === 0) {
                        let plan = window.DeploymentDock.distributeFlightAcrossHangars(s, flight);
                        if (plan.length === 0) return;        //even combined capacity can't hold it
                        //Report each used bay's REAL free box count (not just the
                        //allocated slice) so the carrier-picker readout shows true
                        //headroom rather than a misleading exact-fit total.
                        eligible = plan.map(function (p) {
                            let freeBoxes = (typeof window.DeploymentDock.hangarFreeBoxes === 'function')
                                ? window.DeploymentDock.hangarFreeBoxes(p.hangar)
                                : p.count;
                            return { hangar: p.hangar, capacity: freeBoxes };
                        });
                    }
                    eligibleCarriers.push({ ship: s, hangars: eligible });
                });

                if (eligibleCarriers.length > 0) {
                    actions.push({
                        kind: 'dock',
                        label: 'DOCK ' + flight.name.toUpperCase(),
                        note: eligibleCarriers.length > 1 ? eligibleCarriers.length + ' carriers' : '',
                        onActivate: function (this: HexPicker) {
                            if (eligibleCarriers.length === 1) {
                                let carrier = (eligibleCarriers[0] as EligibleCarrier).ship; // length checked above
                                if (window.DeploymentDock.autoQueueDockOnCarrier(carrier, flight)) {
                                    if (typeof window.refreshDeploymentUIForDeployStart === 'function') {
                                        window.refreshDeploymentUIForDeployStart();
                                    }
                                    //Issue 2: hand selection over to the carrier
                                    //so the now-invisible flight isn't lingering
                                    //as the selectedShip.
                                    if (typeof window.selectShipInDeploymentPhase === 'function') {
                                        window.selectShipInDeploymentPhase(carrier);
                                    }
                                }
                            } else if (window.confirm
                                && typeof (window.confirm as Any).hangarDeployDockCarrierPicker === 'function') { // confirm's deploy-dock pickers are not on its type yet (confirm is typed when touched)
                                (window.confirm as Any).hangarDeployDockCarrierPicker(flight, eligibleCarriers);
                            }
                            this.destroy();
                        }.bind(this)
                    });
                }
            }

            // LCV Rails: an LCV deploy-docks onto a free LCV rail rather than sharing
            // the carrier's hex, which it may not (2026-09-11). When an LCV is the selected ship
            // and the clicked ship(s) include LCV-capable carriers with a free rail,
            // expose a DOCK button. Exactly ONE free rail total → auto-queue; more
            // than one → the per-rail picker dialog so the player chooses the exact
            // rail (Issue 3).
            let selLcv = this.phaseStrategy.selectedShip;
            if (selLcv && !selLcv.flight
                && String(selLcv.hangarRequired || '').toLowerCase() === 'lcvs'
                && window.DeploymentDock
                && typeof window.DeploymentDock.carrierAcceptsLcvDeployDock === 'function') {
                let lcvCarriers: { ship: Ship; free: number }[] = [];
                let totalFreeRails = 0;
                this.ships.forEach(function (s: Ship) {
                    if (window.DeploymentDock.carrierAcceptsLcvDeployDock(s, selLcv)) {
                        let free = window.DeploymentDock.freeLcvDeployRailCount(s, selLcv.id);
                        lcvCarriers.push({ ship: s, free: free });
                        totalFreeRails += free;
                    }
                });
                if (lcvCarriers.length > 0) {
                    actions.push({
                        kind: 'dock',
                        label: 'DOCK ' + selLcv.name.toUpperCase(),
                        note: lcvCarriers.length > 1 ? lcvCarriers.length + ' carriers' : '',
                        onActivate: function (this: HexPicker) {
                            //One free rail in the whole hex → no choice to make, queue it.
                            //Otherwise let the player pick the exact rail.
                            if (totalFreeRails === 1 && lcvCarriers.length === 1) {
                                let carrier = (lcvCarriers[0] as { ship: Ship; free: number }).ship; // length checked above
                                if (window.DeploymentDock.queueLcvDeployDock(carrier, selLcv)) {
                                    if (typeof window.refreshDeploymentUIForDeployStart === 'function') {
                                        window.refreshDeploymentUIForDeployStart();
                                    }
                                    if (typeof window.selectShipInDeploymentPhase === 'function') {
                                        window.selectShipInDeploymentPhase(carrier);
                                    }
                                }
                            } else if (window.confirm
                                && typeof (window.confirm as Any).lcvDeployDockCarrierPicker === 'function') { // confirm's deploy-dock pickers are not on its type yet (confirm is typed when touched)
                                (window.confirm as Any).lcvDeployDockCarrierPicker(selLcv, lcvCarriers);
                            }
                            this.destroy();
                        }.bind(this)
                    });
                }
            }

            // WALKERS_OF_SIGMA_PLAN.md 3.14 (D30): a Scribe / Pathfinder / Guideship may START the
            // battle inside a friendly carrier's Docking Bay. DOCK only - the DEPLOY button above
            // stays refused over an occupied hex, because two hulls still may not share one.
            let selBayShip = this.phaseStrategy.selectedShip;
            if (selBayShip && !selBayShip.flight && !selBayShip.mine
                && window.DeploymentDock
                && typeof window.DeploymentDock.carrierAcceptsBayShipDeployDock === 'function') {
                let bayCarriers = this.ships.filter(function (s: Ship) {
                    return window.DeploymentDock.carrierAcceptsBayShipDeployDock(s, selBayShip);
                });
                if (bayCarriers.length > 0) {
                    actions.push({
                        kind: 'dock',
                        label: 'DOCK ' + selBayShip.name.toUpperCase(),
                        note: bayCarriers.length > 1 ? bayCarriers.length + ' carriers' : '',
                        onActivate: function (this: HexPicker) {
                            if (bayCarriers.length === 1) {
                                if (window.DeploymentDock.queueBayShipDeployDock(bayCarriers[0], selBayShip)) {
                                    if (typeof window.refreshDeploymentUIForDeployStart === 'function') {
                                        window.refreshDeploymentUIForDeployStart();
                                    }
                                    if (typeof window.selectShipInDeploymentPhase === 'function') {
                                        window.selectShipInDeploymentPhase(bayCarriers[0]);
                                    }
                                }
                            } else if (window.confirm
                                && typeof (window.confirm as Any).bayShipDeployDockCarrierPicker === 'function') { // confirm's deploy-dock pickers are not on its type yet (confirm is typed when touched)
                                (window.confirm as Any).bayShipDeployDockCarrierPicker(selBayShip, bayCarriers);
                            }
                            this.destroy();
                        }.bind(this)
                    });
                }
            }
        }

        return actions;
    }

    // =========================================================================
    //  Render
    // =========================================================================

    function render(this: HexPicker) {
        let self = this;

        this.element.empty();

        // Grab bar — sheet only, hidden by CSS on the card.
        let grab = window.jQuery('<div class="fv-hexpicker__grab"></div>');
        this.element.append(grab);

        // ── Header ──
        let header = window.jQuery('<div class="fv-hexpicker__header"></div>');
        let unitWord = this.ships.length === 1 ? 'unit' : 'units';
        let title = window.jQuery('<span class="fv-hexpicker__title"></span>')
            .text(this.ships.length + ' ' + unitWord + ' in hex - Click to Select');          
        //var hex = this.position;
        //if (hex && hex.q !== undefined && hex.r !== undefined) {
            //title.append(jQuery('<span class="fv-hexpicker__coords"></span>')
            //    .text(hex.q + '·' + hex.r));
        //}
        header.append(title);

        /* The sheet's way back from a drilled-down ship card (D9, Stage 7) - shown only while one is
           up (.fv-hexpicker--detail), in the title's place. */
        if (this.sheet) {
            header.prepend(window.jQuery('<button type="button" class="fv-hexpicker__back"></button>')
                .append(window.jQuery('<span class="fv-hexpicker__backcaret" aria-hidden="true"></span>').text('‹'))
                .append(window.jQuery('<span></span>').text(this.ships.length + ' ' + unitWord + ' in hex'))
                .on('click', function (e) {
                    e.stopPropagation();
                    self.showList();
                }));
        }

        let close = window.jQuery('<button type="button" class="fv-hexpicker__close" aria-label="Close">✕</button>')
            .on('click', function (e) {
                e.stopPropagation();
                self.close();
            });
        header.append(close);
        //The grab bar joins the drag handle in sheet mode — it is the affordance that
        //says "this moves", so it had better be one of the things you can move it by.
        bindHeaderDrag.call(this, this.sheet ? header.add(grab) : header);
        this.element.append(header);

        // ── Actions (Deployment only) ──
        if (this.actions.length) {
            let actionBlock = window.jQuery('<div class="fv-hexpicker__actions"></div>');
            this.actions.forEach(function (action: HexPickerAction) {
                let button = window.jQuery('<div class="fv-hexpicker__action"></div>')
                    .addClass('fv-hexpicker__action--' + action.kind)
                    .attr('role', 'menuitem')
                    .attr('tabindex', '-1')
                    .append(window.jQuery('<span class="fv-hexpicker__actionlabel"></span>').text(action.label))
                    .on('click', function (e) {
                        e.stopPropagation();
                        action.onActivate();
                    });
                if (action.note) {
                    button.append(window.jQuery('<span class="fv-hexpicker__actionnote"></span>').text(action.note));
                }
                actionBlock.append(button);
            });
            this.element.append(actionBlock);
        }

        // ── List ──
        this.listElement = window.jQuery('<div class="fv-hexpicker__list"></div>');
        this.element.append(this.listElement);
        renderList.call(this);

        // ── The sheet's card slot (D9): a tapped unit's ship card, in the list's place ──
        if (this.sheet) {
            this.cardSlot = window.jQuery('<div class="fv-hexpicker__cardslot"></div>');
            this.element.append(this.cardSlot);
        }

        // ── Hint footer ──
        //this.element.append(jQuery('<div class="fv-hexpicker__hint"></div>')
        //    .text(this.sheet ? 'Tap to select · hold for details'
        //        : 'Click to select · icon for details'));

        // ── Caret ──
        this.caretElement = window.jQuery('<div class="fv-hexpicker__caret"></div>');
        this.element.append(this.caretElement);
    }

    function renderList(this: HexPicker) {
        let self = this;
        this.listElement.empty();

        this.model.groups.forEach(function (group: HexPickerGroup) {
            let container = window.jQuery('<div class="fv-hexpicker__group"></div>');
            let folded = !!self.foldedGroups[group.category];

            if (self.model.showHeaders) {
                if (folded) container.addClass('fv-hexpicker__group--folded');
                container.append(buildGroupHead.call(self, group, folded));
            }

            //A folded group emits no rows at all rather than hiding them with CSS. The
            //list is rebuilt from the model on every fold anyway, so there is nothing to
            //preserve — and it keeps "what can be focused" a question about the DOM
            //rather than about layout, which is what :visible would have made it.
            if (folded) {
                self.listElement.append(container);
                return;
            }

            group.items.forEach(function (item: HexPickerItem) {
                if (item.type === 'row') {
                    container.append(buildRow.call(self, item.descriptor));
                } else if (self.expandedRuns[item.id]) {
                    item.members.forEach(function (descriptor: HexPickerRow) {
                        container.append(buildRow.call(self, descriptor));
                    });
                } else {
                    container.append(buildRunRow.call(self, item));
                }
            });

            self.listElement.append(container);
        });
    }

    function buildGroupHead(this: HexPicker, group: HexPickerGroup, folded?: boolean) {
        let self = this;
        return window.jQuery('<button type="button" class="fv-hexpicker__grouphead"></button>')
            .attr('role', 'menuitem')
            .attr('tabindex', '-1')
            .attr('aria-expanded', folded ? 'false' : 'true')
            .append(window.jQuery('<span class="fv-hexpicker__fold"></span>').text(folded ? '▶' : '▼'))
            .append(window.jQuery('<span></span>').text(group.label))
            .append(window.jQuery('<span class="fv-hexpicker__groupcount"></span>').text(group.count))
            .on('click', function (e) {
                e.stopPropagation();
                let before = self.captureBox();
                self.foldedGroups[group.category] = !self.foldedGroups[group.category];
                renderList.call(self);
                self.reflow(before);
            });
    }

    // Shared skeleton for a real row and for a collapsed run's summary row.
    function buildRowShell(descriptor: HexPickerRow) {
        let row = window.jQuery('<div class="fv-hexpicker__row"></div>')
            .addClass(descriptor.allyClass)
            .attr('role', 'menuitem')
            .attr('tabindex', '-1');

        if (descriptor.teamVars) {
            row.attr('style', descriptor.teamVars);
        }

        if (descriptor.selected) {
            row.addClass('fv-hexpicker__row--selected');
        }

        row.append(window.jQuery('<span class="fv-hexpicker__bar"></span>'));

        //The art sits in a wrapper so the fighter-count badge has something to be
        //positioned against — an <img> cannot hold children. The wrapper is what carries
        //the reserved box; the art fills it.
        let thumb = window.jQuery('<span class="fv-hexpicker__thumb"></span>');

        if (descriptor.art && window.AssetManager) {
            //Same URL the map texture already fetched, so this is an HTTP cache hit
            //rather than a new download. The box is reserved in CSS: the card is
            //positioned from its MEASURED height right after append, so art that loaded
            //late and grew a row would drift the card off its anchor.
            thumb.append(window.jQuery('<img class="fv-hexpicker__art" alt="">')
                .attr('src', window.AssetManager.getSmartImagePath(descriptor.art))
                .on('error', function (this: HTMLElement) { window.jQuery(this).css('visibility', 'hidden'); }));
        } else {
            thumb.append(window.jQuery('<span class="fv-hexpicker__art fv-hexpicker__art--generic"></span>'));
        }

        //A flight's living fighters, printed over the bottom-right of its silhouette
        //rather than in front of its name — the same badge the hover tooltip's stack grid
        //uses, so the two surfaces say it the same way. It leaves the name line to the
        //name, which is what the player is reading the row for.
        //
        //`> 0` rather than `!== null` keeps the old truthiness gate: a flight with no
        //fighters left should not be on the map at all, and a bare "0" over the art would
        //read as an alarm rather than as information.
        if ((descriptor.count as number) > 0) { // TYPE-ODDITY: null for a non-flight, compared as is (null > 0 is false)
            thumb.append(window.jQuery('<span class="fv-hexpicker__count"></span>').text(descriptor.count as number));
        }

        row.append(thumb);

        return row;
    }

    //`count` here is a REPETITION count — the collapsed-run row's "13 x Mine" — and it
    //leads the name, sharing its font, because the count is the thing being counted and
    //the two read as one phrase. A flight's FIGHTER count is a different statement about
    //a single unit and is a badge over the art instead (see buildRowShell); real rows
    //therefore pass no count at all.
    function buildText(descriptor: HexPickerRow, label: string, count?: number | null) {
        let text = window.jQuery('<span class="fv-hexpicker__text"></span>');

        text.append(window.jQuery('<span class="fv-hexpicker__name"></span>')
            .text(count ? count + ' x ' + label : label));

        let meta = window.jQuery('<span class="fv-hexpicker__meta"></span>');
        //First in the line, so it sits in the same place on every row whatever the class text is.
        if (descriptor.selected) {
            meta.append(window.jQuery('<span class="fv-hexpicker__chip fv-hexpicker__chip--selected"></span>').text('Selected'));
        }
        //The state badges next (Stage 5), before the class text, so they too sit in one place.
        (descriptor.badges || []).forEach(function (badge: HexPickerBadge) {
            meta.append(window.jQuery('<span class="fv-hexpicker__chip"></span>')
                .addClass('fv-hexpicker__chip--' + badge.kind).text(badge.text).attr('title', badge.text));
        });
        if (descriptor.shipClass) {
            meta.append(window.jQuery('<span class="fv-hexpicker__class"></span>').text(descriptor.shipClass));
        }
        descriptor.chips.forEach(function (chip: string) {
            meta.append(window.jQuery('<span class="fv-hexpicker__chip"></span>').text(chip));
        });
        if (meta.children().length) {
            text.append(meta);
        }

        return text;
    }

    function buildIni(descriptor: HexPickerRow, sheet?: boolean) {
        let cell = window.jQuery('<span class="fv-hexpicker__ini"></span>')
            .text(descriptor.ini === null ? '—' : descriptor.ini);

        // Desktop only, and the touch path stays COMPLETELY INERT: no handler of any
        // kind here, so a press on this ~20px target next to the details button falls
        // straight through to the row and previews / long-presses like everywhere else.
        if (!sheet) {
            cell.attr('title', INI_TITLE);
        }
        return cell;
    }

    function buildRow(this: HexPicker, descriptor: HexPickerRow) {
        let self = this;
        let ship = descriptor.ship;

        let row = buildRowShell(descriptor);
        //refresh() rebuilds the rows; this is how it puts keyboard focus back on the same unit.
        row.attr('data-ship-id', ship.id);
        //No count in the name: a flight's fighter count is the badge over its art now.
        row.append(buildText(descriptor, descriptor.label, null));
        row.append(buildIni(descriptor, this.sheet));

        let details = window.jQuery('<button type="button" class="fv-hexpicker__details"></button>')
            .attr('tabindex', '-1')
            .attr('aria-label', 'Open ship details')
            .on('click', function (e) {
                e.stopPropagation();
                self.phaseStrategy.onShipRightClicked(ship, self.payload);
            });
        //NOTE: no pointerdown guard here. It used to stop propagation so the row's
        //long-press could not arm underneath the button and open the ship window twice on
        //a slow tap — but the long press no longer opens anything, and letting the press
        //through means the row records its pointer type (see isTouchInteraction) and shows
        //its preview even when the press starts on the button.
        row.append(details);

        row.on('click', function () {
            //A long press has already acted; the synthetic click that follows must not
            //also select.
            if (self.longPressFired) {
                self.longPressFired = false;
                return;
            }
            self.activateShip(ship);
        });

        //mouseenter/mouseleave rather than mouseover/mouseout: rows now have children,
        //and the bubbling pair would re-fire on every internal boundary, flickering the
        //map highlight as the cursor crossed from the thumbnail to the name.
        //
        //The hoveredShipId guard is the second half of the flicker fix: showShipTooltip
        //DESTROYS and REBUILDS the tooltip on every call, so any path that re-enters the
        //same row turns into a visible on/off cycle. Re-entering the row we are already
        //on is never work.
        //pointerenter fires BEFORE the compatibility mouse events below and carries the
        //pointerType they lack, so this is what lets mouseenter/mouseleave tell a real
        //mouse hover from a finger's echo. It also keeps lastPointerType fresh on a hybrid
        //device where the player switches between the trackpad and the screen.
        row.on('pointerenter', function (e: Any) { // jQuery has no pointer-event types: the event or its originalEvent, as in ShipTooltip
            let event = e.originalEvent || e;
            if (event.pointerType) self.lastPointerType = event.pointerType;
        });

        row.on('mouseenter', function () {
            //⚠️ After a tap or a long press, the browser replays the gesture as SIMULATED
            //mouse events — mouseover/mouseenter on the row it landed on. Those were
            //re-running this handler after the touch teardown had already finished, which
            //is why the tooltip came straight back up, and why a row the finger had left
            //could still be holding its heading/facing arrows while the next one lit up.
            //On touch, pointerdown is the only preview path.
            if (isTouchInteraction.call(self)) return;

            if (self.hoveredShipId === ship.id) return;
            self.hoveredShipId = ship.id;
            //rowPayload: the peek this opens docks beside the row (Stage 6)
            self.phaseStrategy.onMouseOverShip(ship, self.rowPayload(ship, false));
            self.placeTooltipClear();
        });
        row.on('mouseleave', function () {
            if (isTouchInteraction.call(self)) return;
            if (self.hoveredShipId === ship.id) self.hoveredShipId = null;
            self.phaseStrategy.onMouseOutShips(ship, self.payload);
        });

        row.on('contextmenu', function (e) {
            //Always swallow it, so the browser's own context menu never appears over the card.
            e.preventDefault();
            e.stopPropagation();

            //⚠️ A long press on a touchscreen fires `contextmenu` all by itself. That — not
            //the long-press timer, which stopped opening the ship window — is why the ship
            //window kept appearing on a held press. `contextmenu` is a MOUSE gesture here;
            //on touch the details button is the only route to the ship window.
            if (isTouchInteraction.call(self)) return;

            self.phaseStrategy.onShipRightClicked(ship, self.payload);
        });

        bindTouch.call(this, row, ship);

        return row;
    }

    function buildRunRow(this: HexPicker, item: Extract<HexPickerItem, { type: 'run' }>) {
        let self = this;
        let descriptor = item.members[0] as HexPickerRow; // a run has COLLAPSE_RUN_MIN (3+) members

        let row = buildRowShell(descriptor).addClass('fv-hexpicker__run');
        //The run length DOES lead the name — "13 x Mine" is how many units collapsed
        //here, a different statement from the badge the shell may have put over the art
        //(how many fighters are in EACH of them). Both can be true at once: three
        //identical 6-fighter flights read "3 x Nial Flight" with a "6" on the silhouette.
        row.append(buildText(descriptor, descriptor.label, item.members.length));
        row.append(buildIni(descriptor, this.sheet));
        row.append(window.jQuery('<span class="fv-hexpicker__expand"></span>').text('Show ' + item.members.length));

        row.on('click', function (e) {
            e.stopPropagation();
            let before = self.captureBox();
            self.expandedRuns[item.id] = true;
            renderList.call(self);
            self.reflow(before);
        });

        return row;
    }

    HexPicker.prototype.activateShip = function (this: HexPicker, ship: Ship) {
        if (window.gamedata.gamephase === -1) {
            if (this.phaseStrategy.selectedShip) {
                this.phaseStrategy.deselectShip(this.phaseStrategy.selectedShip);
            }
            this.phaseStrategy.selectShip(ship, this.payload);
            this.destroy();
        } else {
            //rowPayload: the card this opens docks beside the row, or drills down in the sheet (Stages 6-7)
            this.phaseStrategy.onShipClicked(ship, this.rowPayload(ship, true));
            //A targeting click has always left the picker open so the player can keep working
            //the stack; it closed only when the click CHANGED the selection. In Initial Orders,
            //Pre-Firing and Firing it now stays open for that too (SHIP_TOOLTIP_REDESIGN_PLAN.md
            //Stage 1), so the player can select each of their stacked units in turn without
            //reopening it. The SELECTED row is redrawn from PhaseStrategy.setSelectedShip, via
            //refresh() below. Every other phase closes on a selection exactly as before.
            let keepOpen = typeof this.phaseStrategy.keepsSelectFromShipsOpen === 'function'
                && this.phaseStrategy.keepsSelectFromShipsOpen();
            if (!keepOpen && this.phaseStrategy.selectedShip && this.phaseStrategy.selectedShip.id === ship.id) {
                this.destroy();
            }
        }

        //Selecting or targeting REBUILDS the tooltip — showShipTooltip destroys and
        //recreates it — and the replacement is a different size, since it carries a
        //targeting block and a button row. It lands in the tooltip's own usual place
        //below the hex, which is now free, so there is nothing to correct in the normal
        //case; this only re-derives the avoidance nudge for the one where the bigger box
        //reaches under the card. A no-op once the card has been destroyed.
        this.placeTooltipClear();
    };

    // =========================================================================
    //  Hover tooltip placement
    // =========================================================================

    // Keep the hover ShipTooltip clear of the card — but ONLY when it is actually in the
    // way. Doing nothing is the whole point of this function.
    //
    // It used to move the tooltip unconditionally, because the card was anchored above or
    // below its hex and the tooltip anchors below it, so the two always collided. The
    // trouble is that the tooltip re-anchors itself on its hex on every zoom and scroll
    // step (PhaseStrategy.repositionTooltip), so a placement written here survived
    // exactly one frame and then snapped back — the tooltip appeared to leap across the
    // screen the moment the player touched the zoom. Now that the card sits BESIDE the
    // hex, the tooltip's usual place below the hex is normally free, and the fix for the
    // jump is to stop moving it: the position is then identical before, during and after
    // the gesture because nothing is overriding it.
    //
    // The overlap case remains real at low zoom, where a wide tooltip can still reach
    // under a card only 20px clear of the hex. Then the smallest correction that works:
    // slide the tooltip horizontally clear of the card, keeping its vertical relationship
    // to its unit. reposition() re-derives this on every step, so it is stable through a
    // gesture rather than being undone by it.
    //
    // ⭐ It also runs the moment ANY tooltip is created while a picker is open
    // (PhaseStrategy.showShipTooltip; SHIP_TOOLTIP_REDESIGN_PLAN.md Stage 1 follow-up, user
    // report 2026-11-09). Since the picker stays open while the player clicks units on the
    // map, a tooltip for a unit NEXT TO the stack could open over the card, and it only
    // moved on the next mouse move over a row - a visible jump to the other side. Cleared
    // at creation, the place it first appears is the place it keeps.
    //
    // Which side: see clearSide below - no longer always the hex's side.
    //
    // Sheet mode has no side to sit beside — it owns the whole bottom edge — so a
    // collision there lifts the tooltip above the sheet instead.
    HexPicker.prototype.placeTooltipClear = function (this: HexPicker) {
        if (this.destroyed) return;

        let tooltip = this.phaseStrategy && this.phaseStrategy.shipTooltip;
        if (!tooltip || !tooltip.element || !tooltip.element.length) return;

        /* A card DOCKED to this picker places itself (Stage 6): it reads this card's rectangle and its
           row's, so it is simply asked to look again - the picker never writes a position onto it
           (plan trap 7). This is the one seam every picker move already passes through: hover,
           zoom and scroll (reposition), fold / expand / refresh (reflow) and the header drag. */
        if (tooltip.dock && tooltip.dock.picker === this) {
            if (typeof tooltip.place === 'function') tooltip.place();
            return;
        }
        //A card the player dragged is where they put it.
        if (tooltip.dragged) return;

        let node = tooltip.element[0] as HTMLElement; // checked non-empty above
        let width = node.offsetWidth;
        let height = node.offsetHeight;
        if (!width || !height) return;

        let tip = node.getBoundingClientRect();
        let card = (this.element[0] as HTMLElement).getBoundingClientRect();
        if (!card.width || !card.height) return;

        //Not in the way: leave it EXACTLY where ShipTooltip put it. This is the common
        //case now, and it is the one the player notices — an untouched tooltip cannot
        //jump, because there is nothing for the next reposition to undo.
        if (tip.right <= card.left || tip.left >= card.right
            || tip.bottom <= card.top || tip.top >= card.bottom) {
            return;
        }

        let left = tip.left;
        let top = tip.top;

        if (this.sheet) {
            top = card.top - TOOLTIP_GAP - height;
        } else {
            left = clearSide.call(this, tooltip, tip, card, width);
        }

        tooltip.element.css({
            left: clamp(left, EDGE_MARGIN, window.innerWidth - width - EDGE_MARGIN) + 'px',
            top: clamp(top, EDGE_MARGIN, window.innerHeight - height - EDGE_MARGIN) + 'px'
        });
    };

    // The x a tooltip in the card's way moves to: just left or just right of the card.
    //
    // The side that moves it LEAST from where ShipTooltip put it, i.e. the side its own
    // unit is on. For a row of this card that is the hex's side - the only answer the old
    // rule ever gave, because the tooltip of a stacked unit is anchored on the stack's hex.
    // But with the picker staying open, the tooltip can belong to a unit clicked elsewhere
    // on the map, and pushing it to the hex's side then threw it right across the card,
    // away from the unit it describes.
    //
    // The choice is STICKY for the tooltip it was made for (the picker's own rule - see
    // positionSelf): zoom and scroll re-derive the position on every step, and a fresh
    // least-move decision each time would flip a tooltip that sits near the middle back
    // and forth mid-gesture. It is only revisited when that side no longer fits on screen.
    // A side that fits beats one that does not; with neither, the least move and the clamp.
    function clearSide(this: HexPicker, tooltip: ShipTooltip, tip: DOMRect, card: DOMRect, width: number) {
        let spots: Record<'left' | 'right', number> = {
            left: card.left - TOOLTIP_GAP - width,
            right: card.right + TOOLTIP_GAP
        };
        let fits = function (x: number) {
            return x >= EDGE_MARGIN && x + width <= window.innerWidth - EDGE_MARGIN;
        };

        if (this.clearedTooltip === tooltip && this.clearedSide && fits(spots[this.clearedSide])) {
            return spots[this.clearedSide];
        }

        let nearest: 'left' | 'right' = Math.abs(spots.left - tip.left) <= Math.abs(spots.right - tip.left) ? 'left' : 'right';
        let other: 'left' | 'right' = nearest === 'left' ? 'right' : 'left';
        let side = fits(spots[nearest]) ? nearest : (fits(spots[other]) ? other : nearest);

        this.clearedTooltip = tooltip;
        this.clearedSide = side;
        return spots[side];
    }

    // =========================================================================
    //  Header drag
    // =========================================================================

    // Drag the card by its header. Position is per-instance and deliberately NOT
    // remembered: every opening re-anchors on the hex it belongs to, so the picker can
    // never appear somewhere unrelated to the click that summoned it.
    //
    // Once dragged the card stops auto-repositioning — otherwise the next zoom or scroll
    // would snap it straight back to the hex and undo the drag — and its caret is hidden,
    // because it is no longer pointing at anything.
    // `handle` is the header plus, in sheet mode, the grab bar above it.
    //
    // Works in BOTH shapes. The sheet used to be excluded because it is pinned by
    // left/right/bottom and a drag would fight the safe-area inset — the fix for that is
    // to UNPIN it on the first real movement (below) rather than to refuse the gesture,
    // since a bottom sheet you cannot move is exactly as obstructive as a card you cannot.
    function bindHeaderDrag(this: HexPicker, handle: JQuery<HTMLElement>) {
        let self = this;
        let origin: { x: number; y: number; left: number; top: number; moved: boolean } | null = null;

        handle.on('pointerdown', function (this: HTMLElement, e: Any) {
            if (window.jQuery(e.target).closest('.fv-hexpicker__close, .fv-hexpicker__back').length) return;
            let event = e.originalEvent || e;
            let rect = (self.element[0] as HTMLElement).getBoundingClientRect();
            origin = {
                x: event.clientX, y: event.clientY,
                left: rect.left, top: rect.top, moved: false
            };
            //Capture on the element that received the press, so a fast drag that outruns
            //the handle keeps feeding us moves.
            try { this.setPointerCapture(event.pointerId); } catch (err) { /* optional */ }
            e.preventDefault();
        });

        handle.on('pointermove', function (e: Any) {
            if (!origin) return;
            let event = e.originalEvent || e;
            let dx = event.clientX - origin.x;
            let dy = event.clientY - origin.y;

            if (!origin.moved) {
                if (Math.abs(dx) < 3 && Math.abs(dy) < 3) return;   //ignore click jitter
                origin.moved = true;
                self.dragged = true;
                self.element.addClass('fv-hexpicker--dragged');
                if (self.caretElement) self.caretElement.hide();

                //Unpin a sheet the moment it actually moves: freeze the width it had been
                //given by left/right + max-width, drop the edge anchors, and let it run on
                //left/top like a card from here on.
                if (self.sheet) {
                    self.element.css({
                        width: (self.element[0] as HTMLElement).offsetWidth + 'px',
                        right: 'auto',
                        bottom: 'auto',
                        marginLeft: 0,
                        marginRight: 0,
                        left: origin.left + 'px',
                        top: origin.top + 'px'
                    });
                }
            }

            let width = (self.element[0] as HTMLElement).offsetWidth;
            let height = (self.element[0] as HTMLElement).offsetHeight;
            self.element.css({
                left: clamp(origin.left + dx, EDGE_MARGIN, window.innerWidth - width - EDGE_MARGIN) + 'px',
                top: clamp(origin.top + dy, EDGE_MARGIN, window.innerHeight - height - EDGE_MARGIN) + 'px'
            });
            //A card docked beside a row comes along (Stage 6).
            self.placeTooltipClear();
        });

        handle.on('pointerup pointercancel', function (this: HTMLElement, e: Any) {
            let event = e.originalEvent || e;
            try { this.releasePointerCapture(event.pointerId); } catch (err) { /* optional */ }
            origin = null;
        });
    }

    // =========================================================================
    //  Touch parity — "press to preview, lift to select"
    // =========================================================================

    function bindTouch(this: HexPicker, row: JQuery<HTMLElement>, ship: Ship) {
        let self = this;

        row.on('pointerdown', function (e: Any) {
            let event = e.originalEvent || e;
            //Recorded BEFORE the mouse early-return: the contextmenu handler needs to know
            //the type of the last press whichever kind it was.
            self.lastPointerType = event.pointerType || '';
            if (event.pointerType === 'mouse') return;

            //The hover preview, recovered on touch for zero extra taps: the highlight is
            //bound to pointerdown and the action stays on click.
            self.hoveredShipId = ship.id;
            self.phaseStrategy.onMouseOverShip(ship, self.payload);
            self.placeTooltipClear();

            //Clear any previous press FIRST: cancelLongPress() drops the origin, so
            //recording this press's origin before it would leave nothing for the
            //movement test to compare against — and a list scroll could then never
            //cancel the press it started with.
            self.cancelLongPress();
            self.longPressFired = false;
            self.longPressOrigin = { x: event.clientX, y: event.clientY };
            self.longPressTimer = setTimeout(function () {
                self.longPressTimer = null;
                //Long press PINS the preview: the tooltip stays up after the finger
                //lifts, and the click that would otherwise follow is suppressed, so
                //inspecting a unit never commits a selection.
                //
                //It deliberately does NOT open the ship window. On a touchscreen that
                //is the details button's job — an explicit, visible target — because a
                //long press that jumped straight to a full window made a slow tap on a
                //crowded list an easy way to land somewhere you did not ask for.
                self.longPressFired = true;
                if (navigator.vibrate) navigator.vibrate(30);
            }, LONG_PRESS_MS);
        });

        row.on('pointermove', function (e: Any) {
            let event = e.originalEvent || e;
            if (!self.longPressTimer || !self.longPressOrigin) return;
            if (Math.abs(event.clientX - self.longPressOrigin.x) > TOUCH_SLOP
                || Math.abs(event.clientY - self.longPressOrigin.y) > TOUCH_SLOP) {
                //Scrolling the list, not pressing a row.
                self.cancelLongPress();
                self.endTouchPreview(ship);
            }
        });

        row.on('pointerup pointercancel pointerleave', function (e: Any) {
            let event = e.originalEvent || e;
            if (event.pointerType === 'mouse') return;
            self.cancelLongPress();
            //The preview clears on lift whether or not the press became a long one: the
            //gesture is "hold to look", so letting go ends the look. longPressFired stays
            //set — it is what suppresses the click that follows, so inspecting a unit
            //still never commits a selection.
            self.endTouchPreview(ship);
        });
    }

    // End a touch preview: drop the highlight AND take the tooltip down.
    //
    // onMouseOutShips resets highlights and EW but deliberately does NOT hide the
    // tooltip — on the map that is the canvas mouse-out path's job, and it fires when the
    // cursor leaves the board. A finger lifting off a DOM row produces no canvas event at
    // all, so nothing was tearing the tooltip down and it sat there until the next map tap.
    //
    // Touch path ONLY. On desktop the equivalent hide would also catch the PERSISTENT
    // targeting tooltip that a click puts up (showShipTooltip with hide=false), and kill
    // it the moment the cursor left the row. Touch is safe because pointerup runs BEFORE
    // the click that would create such a tooltip.
    HexPicker.prototype.endTouchPreview = function (this: HexPicker, ship: Ship) {
        //Ignore a STALE end. Dragging a finger from one row to the next can deliver row A's
        //pointerleave after row B's pointerdown has already started B's preview, and tearing
        //down then would cancel the preview that just began — or, with the highlight reset
        //landing between B's two calls, leave both rows lit at once.
        if (ship && this.hoveredShipId !== null && this.hoveredShipId !== ship.id) return;

        this.hoveredShipId = null;
        this.phaseStrategy.onMouseOutShips(ship, this.payload);

        if (this.phaseStrategy.shipTooltip
            && typeof this.phaseStrategy.hideShipTooltip === 'function') {
            this.phaseStrategy.hideShipTooltip(this.phaseStrategy.shipTooltip);
        }
    };

    HexPicker.prototype.cancelLongPress = function (this: HexPicker) {
        if (this.longPressTimer) {
            clearTimeout(this.longPressTimer);
            this.longPressTimer = null;
        }
        this.longPressOrigin = null;
    };

    // =========================================================================
    //  Keyboard
    // =========================================================================

    //Everything arrow-navigable, in DOM order. The per-row details buttons are
    //deliberately NOT here — stepping through them would double the length of the list
    //for no gain — but they stay Tab-reachable via focusables() below. No :visible
    //filter is needed or wanted: a folded group emits no rows in the first place.
    HexPicker.prototype.navigables = function (this: HexPicker) {
        return this.element
            .find('.fv-hexpicker__action, .fv-hexpicker__grouphead, .fv-hexpicker__row')
            .toArray();
    };

    HexPicker.prototype.focusables = function (this: HexPicker) {
        return this.element
            .find('.fv-hexpicker__action, .fv-hexpicker__grouphead, .fv-hexpicker__row, .fv-hexpicker__details, .fv-hexpicker__close')
            .toArray();
    };

    function moveFocus(list: HTMLElement[], delta: number) {
        if (!list.length) return;
        let index = list.indexOf(document.activeElement as HTMLElement); // null or a non-row element gives -1
        if (index === -1) {
            index = delta > 0 ? -1 : 0;
        }
        let next = list[(index + delta + list.length) % list.length];
        if (next) {
            try { next.focus({ preventScroll: false }); } catch (e) { next.focus(); }
        }
    }

    function onKeyDown(this: HexPicker, event: JQuery.KeyDownEvent) {
        if (this.destroyed) return;

        let key = event.key;

        //No stopPropagation: Esc carries on to webglScene's window keydown, where
        //Settings.CloseAllWindows closes the ship windows and tooltip along with the card.
        if (key === 'Escape' || key === 'Esc') {
            event.preventDefault();
            this.close();
            return;
        }

        //Only claim keys while focus is actually inside the card, so a player who has
        //clicked back onto the map keeps every normal shortcut.
        if (!window.jQuery.contains((this.element[0] as HTMLElement), document.activeElement as Element) // activeElement may be null: jQuery.contains then answers false
            && document.activeElement !== (this.element[0] as HTMLElement)) {
            return;
        }

        if (key === 'ArrowDown' || key === 'ArrowUp') {
            event.stopPropagation();
            event.preventDefault();
            moveFocus(this.navigables(), key === 'ArrowDown' ? 1 : -1);
            return;
        }

        if (key === 'Home' || key === 'End') {
            let navigables = this.navigables();
            if (!navigables.length) return;
            event.stopPropagation();
            event.preventDefault();
            let target = (key === 'Home' ? navigables[0] : navigables[navigables.length - 1]) as HTMLElement; // length checked above
            try { target.focus({ preventScroll: false }); } catch (e) { target.focus(); }
            return;
        }

        if (key === 'Tab') {
            //Focus is trapped while the card is open, and restored by destroy().
            event.stopPropagation();
            event.preventDefault();
            moveFocus(this.focusables(), event.shiftKey ? -1 : 1);
            return;
        }

        if (key === 'Enter' || key === ' ' || key === 'Spacebar') {
            if (document.activeElement === (this.element[0] as HTMLElement)) return;
            //Space is bound to TogglePlayPause on window; stopPropagation here is what
            //keeps activating a row from also toggling replay playback.
            event.stopPropagation();
            event.preventDefault();
            window.jQuery(document.activeElement).trigger('click');
        }
    }

    // =========================================================================
    //  Colour
    // =========================================================================

    function getAllyClass(ship: Ship) {
        return window.gamedata.isTerrain(ship.shipSizeClass, ship.userid) ? 'terrain' : (window.gamedata.isMyShip(ship) ? 'mine' : (window.gamedata.isMyorMyTeamShip(ship) ? 'ally' : 'enemy'))
    }

    // Inline allegiance colour, mirroring the unified team-colour rule (see
    // gamedata.getFleetHeaderColorRGB / ShipTooltip.getNameStyle):
    //   - Terrain: neutral — keep the CSS 'terrain' class, no override.
    //   - 2-team participant: relative mine/ally/enemy — keep the CSS class from
    //     getAllyClass, so your fleet reads green.
    //   - Observer OR 3+-team participant: absolute per-team palette inline, so
    //     each team is identifiable rather than collapsing to ally/enemy.
    //
    // The gate is unchanged; only the delivery and the tone-map are new. Instead of
    // writing `color:` on the name, this writes the row's TWO channels: the raw team
    // colour on the 3px bar, and a tone-mapped twin on the name, so an arbitrary team
    // colour lands in the same brightness band as the four fixed allegiance tints.
    // Inline custom properties beat the class, and both follow.
    function getTeamColorVars(ship: Ship) {
        if (window.gamedata.isTerrain(ship.shipSizeClass, ship.userid)) return '';
        if (window.gamedata.isPlayerInGame() && window.gamedata.getDistinctTeamCount() === 2) return '';

        let raw = window.gamedata.getTeamColorRGB(ship.team);
        let toned = (typeof window.gamedata.getMidTeamColorRGB === 'function')
            ? window.gamedata.getMidTeamColorRGB(ship.team)
            : raw;

        return '--row-bar:rgb(' + Math.round(raw[0]) + ',' + Math.round(raw[1]) + ',' + Math.round(raw[2]) + ');'
            + '--row-name:rgb(' + Math.round(toned[0]) + ',' + Math.round(toned[1]) + ',' + Math.round(toned[2]) + ');';
    }

    return HexPicker;
}
