
// --- The legacy file's header ---
/*
 * window.ShipTooltip — the SHIP CARD (SHIP_TOOLTIP_REDESIGN_PLAN.md).
 *
 * One jQuery surface in three forms:
 *   - the hover PEEK (no menu): read-only, `pointer-events: none`, so it never swallows a click (D8);
 *   - the PINNED card (a menu): actions, a ✕, and a head band that drags it (D10);
 *   - the stack grid, for a hover over several units (createForMultipleShips).
 *
 * The card is built in two steps. buildModel() reads the game - every number is today's helper,
 * moved here VERBATIM from the old createForSingleShip - and returns plain data; the renderer turns
 * that into DOM. Exposed as ShipTooltip.buildModel so a node harness can check the model alone.
 *
 * ⚠️ THE PUBLIC SURFACE IS UNCHANGED, because PhaseStrategy, SelectFromShips, the menus and
 * weaponManager all reach into it: the constructor signature (one optional trailing `options`),
 * show / reposition / destroy / close / onClose / update / refreshTargeting / refreshButtons /
 * isForAnyOf, and the fields element / ships / menu / ballisticsMenu / selectedShip. The HOOK
 * CLASSES too: root `shipNameContainer`, `namecontainer` (+`--stack`), `fire`/`targeting`,
 * `ballistics`/`incoming`, `buttons`, `menu`/`action-buttons`/`info`, `tt-close`.
 *
 * ⚠️ trap 1 of the plan: ONE THROWING CALL DELETES THE WHOLE CARD (it runs inside the constructor,
 * before show()), and `selectedShip` really is null - Initial Orders with nothing selected, a gate
 * signal, a fleet in hyperspace. Everything new in here is null-safe; see readSafely for the reads
 * that touch a unit's systems, which a WAITING player does not have.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
import { renderWeaponStrip, STRIP_ROWS } from './shipTooltipWeapons';
import type { Ship } from '../model/ship';
import type { CriticalEntry, FireOrder } from '../types/entries';
import { firstElement, valueAt, valuesOf } from '../model/accessors';
import type { Fighter, ShipSystem } from '../model/shipSystem';
import type { Offset } from '../model/hexagon/Offset';
import type { Point } from '../types/geometry';
import type { MenuButton, ShipTooltipMenu } from './shipTooltipMenu';
import type { ShipTooltipBallisticsMenu } from './ShipTooltipBallisticsMenu';
import type { HexPicker } from './SelectFromShips';
type Any = any;

// ── The card's plain-data model (buildModel), read only by the renderers ──
export interface CardIdentity { name: string; masked: boolean; art: string | null; sub: string; subTitle: string; subKind: string; allyClass: string; nameStyle: string; rail: string }
export interface CardChip { text: string; family: string; title?: string; color?: string }
export interface CardChipExtra { title?: string; color?: string }
export interface CardMovement {
    currDelay: number; speed: number; turnCost: number; turnRate: number; turnDelay: number; turnDelayRate: number;
    thrustLeft: number; thrustFull: number; pivot: Ship['pivotcost']; roll: Ship['rollcost']; accel: Ship['accelcost']; combatPivot: number | null;
}
export interface CardIni { order: number; total: number; base: Ship['iniativebonus']; mod: number }
export interface CardDefence { fwd: number; side: number; baseFwd: number; baseSide: number; jink: number }
export interface CardFacing { label: string; fwd: boolean; side: boolean }
export interface CritStats { ini: boolean; thrust: boolean; defence: boolean; dew: boolean }
export interface CardEwRow { type: string; value: number; crit?: boolean }
export interface CardCell {
    key: string; label: string; value?: string; dim?: string; crit?: boolean; title?: string;
    fwd?: number; side?: number; baseFwd?: number; baseSide?: number; hot?: CardFacing | null; jink?: boolean; // the defence cell
}
export interface CardSpecItem { label: string; value: unknown; title?: string; crit?: boolean; base?: number | null; color?: string }
export interface CardSection { key: string; title: string; fold: string; spec: CardSpecItem[] }
export interface CardRel { source: Ship; sourceName: string; sourceColor: string; range: number | null; facing: CardFacing | null; rows: CardEwRow[] }
export interface CardFireTarget { key: string; name: string; color: string | null; count: number }
export interface CardHullBar { label: string; left: number; max: number }
export interface CardModel {
    ship: Ship; kind: string; own: boolean; team: boolean; phase: number; identity: CardIdentity; chips: CardChip[];
    movement: CardMovement | null; defence: CardDefence | null; ini: CardIni | null; cells: CardCell[]; rel: CardRel | null;
    ew: { own: boolean; rows: CardEwRow[] } | null; fire: { targets: CardFireTarget[] } | null; fireAfterMovement: boolean; sections: CardSection[];
}
interface EwTypeInfo { label: string; full?: string; icon: string; color: string; scope?: 'self' | 'target' }
type FoldState = { key: string; side: boolean; move: boolean; ew: boolean; fire: boolean; [fold: string]: string | boolean };
type StepperHalves = Record<string, MenuButton | undefined>; // by role: 'add' / 'remove'

/** Where a card opened from a hex picker ROW goes (SelectFromShips.rowPayload): beside that picker, or with
 *  `container` inside its sheet in the list's place. */
export interface ShipCardDock {
    picker: HexPicker;
    shipId: Ship['id'];
    container?: JQuery<HTMLElement>; // the sheet's card slot (touch)
}

export interface ShipTooltipOptions {
    dock?: ShipCardDock | null;
}

export interface ShipTooltip {
    element: JQuery<HTMLElement>;
    ships: Ship[];
    position: Offset | Point; // the hex, or the single ship's icon position (PhaseStrategy.showShipTooltip)
    selectedShip: Ship; // TYPE-ODDITY: the phase strategy's selectedShip, null while nothing is selected (read null-safe)
    showTargeting: boolean;
    hexagon: Offset | undefined;
    menu: ShipTooltipMenu | null | undefined; // the pinned card's menu; a peek has none
    ballisticsMenu: ShipTooltipBallisticsMenu; // TYPE-ODDITY: optional in the constructor, but createForSingleShip calls renderTo unguarded (PhaseStrategy always passes one)
    options: ShipTooltipOptions;
    dock: ShipCardDock | null;
    inSheet: boolean;
    dragged: boolean;
    verticalSide: 'below' | 'above' | null;
    /** keepInView's push: where the card was (`from`) and where it was put (`at`) - see keepInView */
    kept?: { fromLeft: number; fromTop: number; atLeft: number; atTop: number } | null;
    dockSide: 'left' | 'right' | null;
    caretElement: JQuery<HTMLElement> | null;
    cardElement: JQuery<HTMLElement>;
    sideElement: JQuery<HTMLElement> | null; // removed on a peek and on the in-sheet card
    model: CardModel;
    onClose?: () => void; // set by PhaseStrategy.showShipTooltip to its hideShipTooltip
    show(): void;
    reposition(position?: Offset | Point): boolean;
    place(): void;
    keepInView(): void;
    undock(quiet?: boolean): void;
    destroy(): void;
    close(): void;
    addEntryElement(value: string, condition?: unknown): void;
    update(ship?: Ship, selectedShip?: Ship): void; // ship is unused; the menus call update() bare
    refreshTargeting(): void;
    refreshButtons(): void;
    refreshWeapons(): void;
    isForAnyOf(ships: Ship | Ship[]): boolean;
}

export interface ShipTooltipConstructor {
    new (selectedShip: Ship, ships: Ship | Ship[], position: Offset | Point, showTargeting: boolean, menu?: ShipTooltipMenu | null, hexagon?: Offset, ballisticsMenu?: ShipTooltipBallisticsMenu, options?: ShipTooltipOptions): ShipTooltip;
    prototype: ShipTooltip;
    lastReadError: unknown; // what a card's readSafely last fell back on (for a console session)
    buildModel(ship: Ship, selectedShip: Ship): CardModel; // exposed for a node harness
    EDF_PURPLE: string;
    applyTranslucency(on?: boolean): void;
    applyScale(mapZoom?: number): void;
}

export function createShipTooltip(): ShipTooltipConstructor {

    // `.fire` and `.ballistics` are each carried by TWO divs - the heading and the content beneath
    // it - which is why the headings also carry `tt-head`, and why update() clears `.fire.targeting`
    // and never a bare `.fire` (a bare wipe takes the heading's <span> with it, for good).
    /* Round 12 (user, 2026-11-16): the root is now a bare flex ROW - the card box (`__card`: the
       border, the rail, the scroll) and, beside it, the ORDERS panel (`__side`). The panel has to be
       outside the card's scroll box or the card would clip it, and it has to be INSIDE the root so
       that everything which measures or moves `element` - place, placeDocked, keepInView, the head
       drag, the picker's placeTooltipClear - takes the panel along without knowing it is there.
       The constructor moves `.buttons` into the panel (not on the in-sheet card, which keeps it). */
    let HTML = '<div class="shipNameContainer fv-shipcard">'
        + '<div class="fv-shipcard__card">'
        + '<button type="button" class="tt-close" aria-label="Close" title="Close">✕</button>'
        + '<div class="namecontainer fv-shipcard__head"></div>'
        + '<div class="fv-shipcard__body"></div>'
        + '<div class="fire tt-head"><span>TARGETING</span></div>'
        + '<div class="fire targeting"></div>'
        + '<div class="fv-shipcard__primary"></div>'
        //The INCOMING heading folds its list away like Movement does (user 2026-12-08) - folds().incoming.
        + '<div class="ballistics tt-head" data-fold="incoming"><button type="button" class="fv-shipcard__fold">'
        + '<span class="fv-shipcard__chev"></span><span class="fv-shipcard__foldt">Incoming</span></button></div>'
        + '<div class="ballistics incoming"></div>'
        + '<div class="buttons"></div>'
        + '<div class="fv-shipcard__foot"></div>'
        + '</div>'
        + '<div class="fv-shipcard__side">'
        + '<div class="fv-shipcard__sidehead"><span class="fv-shipcard__sidetitle">Orders</span>'
        + '<button type="button" class="fv-shipcard__sidetoggle"><span class="fv-shipcard__chev"></span></button></div>'
        + '</div>'
        + '</div>';

    /* The Walkers' Energy Draining Field. The one purple already in the game's UI is
       EWIconContainer's COLOR_JAM (210, 80, 255), used for the other "your unit is suppressed
       this turn" state, so the EDF's messages borrow it rather than inventing a second purple.
       Kept in step with the shipWindow status banner in ShipWindow.js, which uses the same value.
       (The chip itself takes it from shipTooltip.css .fv-shipcard__chip--suppressed.) */
    let EDF_PURPLE = '#d250ff';

    let EDGE = 8;          // viewport clamp inset, the picker's EDGE_MARGIN
    let DRAG_SLOP = 3;     // px of movement before a press on the head becomes a drag
    let MINUS = '−';  // a real minus sign: "−15", not "-15", in every chip and cell

    function clamp(value: number, low: number, high: number) {
        if (high < low) return low;
        return Math.min(Math.max(value, low), high);
    }

    /* 90% opacity on the whole card (user, 2026-11-16), with the player's own switch: the OPTIONS
       tab's "See-through ship tooltips" (gameOptions.js, on by default). The class goes on the card
       and on its dock caret, which lives in <body> apart from it; shipTooltip.css holds the number
       and leaves the in-sheet card solid (there is no map under it). Without gameOptions (a page
       that does not load it, a harness) the default stands. */
    let TRANSLUCENT = 'fv-shipcard--translucent';

    function isTranslucent() {
        try {
            return !window.gameOptions || window.gameOptions.get('translucentShipTooltips') !== false;
        } catch (e) {
            return true;
        }
    }

    /* THE CARD'S SIZE (user, 2026-12-02: "a bit too large when I zoom out"). shipTooltip.css draws
       the card at --tt-zoom = its screen-size step (1 / 0.85 / 0.75) x --tt-scale, and --tt-scale
       is written here, ONCE, on <html> - so every card, the hex picker's sheet (which narrows to
       the card) and a card not built yet all read the same number. It is two things multiplied:
         - the map zoom: full size at the opening zoom (1) and anything closer in, then shrinking
           on a log curve - every wheel notch out is x1.5 - down to MAP_SHRINK_FLOOR at the
           farthest zoom-out (webglScene ZOOM_MAX, 7). Notches: 1.5 -> 96%, 2.25 -> 92%,
           3.4 -> 87.5%, 5 -> 83%, 7 -> 80%;
         - the player's own size, the OPTIONS tab's "Ship tooltip size" slider (gameOptions.ts).
       Rounded to 1%, and written only when it changes: a zoom animates over many frames and a
       custom property on <html> restyles the page. */
    const MAP_SHRINK_FLOOR = 0.8;
    const MAP_ZOOM_MAX = 7;
    let appliedScale: number | null = null;

    function mapZoomFactor(zoom: number): number {
        if (!(zoom > 1)) return 1;
        const t = Math.min(1, Math.log(zoom) / Math.log(MAP_ZOOM_MAX));
        return 1 - (1 - MAP_SHRINK_FLOOR) * t;
    }

    function playerScale(): number {
        try {
            const percent = window.gameOptions ? Number(window.gameOptions.get('shipTooltipSize')) : 100;
            return percent > 0 ? percent / 100 : 1;
        } catch (e) {
            return 1;
        }
    }

    function applyScale(mapZoom?: unknown): void {
        let zoom: number;
        if (typeof mapZoom !== 'number') {
            zoom = window.webglScene && typeof window.webglScene.zoom === 'number' ? window.webglScene.zoom : 1;
        } else {
            zoom = mapZoom;
        }
        const scale = Math.round(playerScale() * mapZoomFactor(zoom) * 100) / 100;
        if (scale === appliedScale) return;
        appliedScale = scale;
        document.documentElement.style.setProperty('--tt-scale', String(scale));
        //The open cards' ORDERS tabs hang from a head rule that moved (alignSide). Not on the very
        //first call, from the first card's constructor: there is no card on the page yet.
        window.jQuery('.shipNameContainer.fv-shipcard').each(function () { alignSide(this); });
    }

    /* Where the ORDERS panel hangs (user 2026-12-07: "does not move with the resized tooltips").
       Its top border sits ON the rule under the card's head band - the card's top border + the head
       band, less that rule. 33px at full size (2 + 32 - 1), and plain CSS kept it 33px x the zoom -
       but the browser SNAPS a zoomed border to whole device pixels (2px x 0.9 = 1.8 draws as 1px),
       so at 90% the tab dropped a pixel below the rule and showed as a step. MEASURED here instead,
       into --tt-side-drop (shipTooltip.css; 33px stands until this runs). The computed border widths
       come back already snapped, in the zoomed element's own px; the rects are screen px. From the
       head's HEIGHT, not its position, so a card scrolled down measures the same. Runs from show(),
       afterResize() and applyScale() - every time the zoom or the card's size can change. */
    function alignSide(node: HTMLElement | undefined) {
        let side = window.jQuery(node as HTMLElement).children('.fv-shipcard__side')[0];
        let card = window.jQuery(node as HTMLElement).children('.fv-shipcard__card')[0];
        let head = card ? window.jQuery(card).children('.fv-shipcard__head')[0] : null;
        if (!side || !head || !window.getComputedStyle) return;
        let height = head.getBoundingClientRect().height;
        if (!height) return; //not laid out (yet)
        let zoom = parseFloat(window.getComputedStyle(card as HTMLElement).zoom);
        if (!(zoom > 0)) zoom = 1;
        let drop = (parseFloat(window.getComputedStyle(card as HTMLElement).borderTopWidth) || 0) + height / zoom
            - (parseFloat(window.getComputedStyle(head).borderBottomWidth) || 0);
        side.style.setProperty('--tt-side-drop', drop.toFixed(3) + 'px');
    }

    /* Round 12 (user, 2026-11-16): what is folded away - the ORDERS panel beside the card (`side`),
       the Movement section (`move`), your own unit's EW section (`ew`) and - round 13 - its Fire
       orders (`fire`), and the INCOMING list (`incoming`, user 2026-12-08). Every phase STARTS from its defaults: the panel IN (round 13, user 2026-11-16:
       folded to its tab in every phase; it was out), Movement, EW and Fire orders open (user
       2026-12-07: Movement no longer starts folded in the Firing phase - players resize the card
       themselves now). What the player then opens or closes
       stays that way on every card for the rest of the phase - a card is rebuilt on every EW click
       and retarget, and the next unit clicked should not undo the choice - and a new phase (or
       turn) starts from its defaults again. Never stored past the page. */
    let foldState: FoldState | null = null; // indexed by a section's fold key

    function folds() {
        let phase = window.gamedata ? window.gamedata.gamephase : null;
        let key = (window.gamedata ? window.gamedata.turn : '') + ':' + phase;
        if (!foldState || foldState.key !== key) {
            foldState = { key: key, side: true, move: false, ew: false, fire: false, incoming: false };
        }
        return foldState;
    }

    const ShipTooltip = function ShipTooltip(this: ShipTooltip, selectedShip: Ship, ships: Ship | Ship[], position: Offset | Point, showTargeting: boolean, menu?: ShipTooltipMenu | null, hexagon?: Offset, ballisticsMenu?: ShipTooltipBallisticsMenu, options?: ShipTooltipOptions) {
        applyScale(); //the first card of the page, before any map zoom has fired
        this.element = window.jQuery(HTML);
        this.ships = ([] as Ship[]).concat(ships);
        this.ships.sort(window.shipManager.hasBetterInitive as unknown as (a: Ship, b: Ship) => number); //so they're displayed in Ini order // TYPE-ODDITY: a boolean comparator (true/false -> 1/0, never negative); see TYPESCRIPT_CLIENT_REFACTOR.md
        this.position = position;
        //TODO: selected ship might be destroyed
        this.selectedShip = selectedShip;
        this.showTargeting = showTargeting;
        this.hexagon = hexagon;
        this.menu = menu;
        this.ballisticsMenu = ballisticsMenu as ShipTooltipBallisticsMenu; // see the field's TYPE-ODDITY
        this.options = options || {};
        /* {picker, shipId[, container]} when a hex picker ROW opened this card (Stages 6-7): beside
           the picker, level with the row (D5), or - with `container` - inside the picker's sheet in
           the list's place (D9). PhaseStrategy.showShipTooltip only passes the open picker's. */
        this.dock = this.options.dock || null;
        this.inSheet = !!(this.dock && this.dock.container);
        //Per instance and never remembered: a dragged card stops re-anchoring until it closes.
        this.dragged = false;
        //Below or above its unit, decided once and then kept while it fits (see place()).
        this.verticalSide = null;
        //Which side of the picker a docked card took - sticky too (see placeDocked).
        this.dockSide = null;
        this.caretElement = null;

        this.element.on('mousedown mouseup mouseover mousemove mouseout', function (e: JQuery.TriggeredEvent) {
            e.preventDefault(); e.stopPropagation();
        });

        this.element.toggleClass(TRANSLUCENT, isTranslucent());

        /* The ORDERS panel (round 12): the PINNED card's tiles go beside it, in a column that folds
           in and out. Not on the card inside the picker's sheet - there is no room beside it, and
           the sheet scrolls the card itself - which keeps its tiles inline as before. The panel is
           only drawn while there are tiles (renderActions sets fv-shipcard--has-side). */
        this.cardElement = this.element.children('.fv-shipcard__card');
        this.sideElement = this.element.children('.fv-shipcard__side');
        if (menu && !this.inSheet) {
            this.element.find('.buttons').appendTo(this.sideElement);
            bindSideToggle.call(this);
        } else {
            this.sideElement.remove();
            this.sideElement = null;
        }
        bindFoldToggle.call(this);

        if (menu) {
            /* The ✕ is for the PINNED card only - the one a click on a unit leaves standing, which
               sits over the hex you are trying to target or over the movement UI (user report
               2026-08-30). The peek is click-through, so an ✕ there could never be pressed. */
            this.element.addClass('fv-shipcard--pinned shipNameContainer--closable');
            this.element.find('.tt-close').on('click', function (this: ShipTooltip, e: JQuery.TriggeredEvent) {
                e.preventDefault();
                e.stopPropagation();
                this.close();
            }.bind(this));
            //The ORDERS panel's head band drags the card the same way as the card's own.
            bindHeadDrag.call(this, this.element.find('.namecontainer, .fv-shipcard__sidehead'));
        } else {
            /* D8: the peek is click-through. It used to destroy itself on any mouse event inside
               it, because a box under the cursor that swallowed the events was in the way of the
               map; `pointer-events: none` (shipTooltip.css) lets the map have them instead. */
            this.element.addClass('fv-shipcard--peek');
            this.element.find('.tt-close').remove();
        }

        if ((ships as Ship[]).length > 1) { // the raw argument: a lone Ship (no length) takes the single-unit card
            this.element.addClass('fv-shipcard--stack');
            createForMultipleShips.call(this, this.ships);
        } else {
            createForSingleShip.call(this, this.ships[0] as Ship); // one unit here (a stack takes the other branch)
        }

        this.show();
    } as unknown as ShipTooltipConstructor;

    ShipTooltip.prototype.show = function (this: ShipTooltip) {
        if (this.inSheet) {
            //D9: the card IS the sheet's content now - no position of its own, no drag, no ✕ (the
            //sheet's own ✕ and "‹ N units in hex" do those jobs). The picker hides its list.
            this.element.addClass('fv-shipcard--insheet').appendTo((this.dock as ShipCardDock).container as JQuery<HTMLElement>); // inSheet: a dock with a container
            reveal.call(this);
            if (typeof (this.dock as ShipCardDock).picker.onCardDocked === 'function') (this.dock as ShipCardDock).picker.onCardDocked(this);
            //AFTER onCardDocked: until the picker swaps its list for the card, the card is not laid out
            alignEwRows.call(this);
            return;
        }
        this.element.appendTo('body');
        reveal.call(this);
        alignEwRows.call(this);
        alignSide(this.element[0]);
        this.place();
    };

    /* NOT jQuery's show(): that writes the TAG's default display (`block` for a div), and the root is
       a flex row now (the card and its ORDERS panel side by side, round 12). */
    function reveal(this: ShipTooltip) {
        this.element.css('display', 'flex');
    }

    /* Round 8 (user, 2026-11-12): every EW row's icon starts where "DEFENCE" does in the cell above.
       That label is CENTRED in its cell, so where it starts depends on the font the platform drew it
       in - it is MEASURED here rather than guessed in CSS, and handed to the rows as --tt-ew-indent
       (shipTooltip.css puts it on the icon's left margin). Needs the card in the DOM, so it runs
       from show() and after every re-render (update, refreshButtons). Only beside the two-cell grid:
       a lone centred Defence cell (an enemy mine) sits mid-card, and its rows stay flush left. */
    function alignEwRows(this: ShipTooltip) {
        let node = this.element[0] as HTMLElement; // the root built from HTML, always there
        let label = this.element.find('.fv-shipcard__cells--n2 .fv-shipcard__cell[data-cell="defence"] .fv-shipcard__cl')[0];
        //The first row that is laid out: a folded EW section's rows have no box (round 12) - the
        //fold toggle runs this again when it opens.
        let row: Any = null, rowRect: Any = null; // assigned only inside the each() callback (narrowing can't follow)
        this.element.find('.fv-shipcard__ewr').each(function (this: HTMLElement) {
            if (row) return;
            let rect = this.getBoundingClientRect();
            if (rect.width) { row = this; rowRect = rect; }
        });
        if (!label || !row || !label.firstChild || !document.createRange) {
            if (!label || !this.element.find('.fv-shipcard__ewr').length) node.style.removeProperty('--tt-ew-indent');
            return;
        }
        let range = document.createRange();
        range.selectNodeContents(label);
        let textRect = range.getBoundingClientRect();
        if (!textRect.width) return; //not laid out (yet)
        //Where the label starts in the EQUAL-HALVES grid, not where it is: a decimal profile widens the
        //Defence column to fit (--widedef, its width changing with 0/1/2 decimals), which would slide
        //the label and the rows with it every update (user 2026-12-12). Centre of the left half,
        //less half the text - the same spot the label takes in the plain grid (within 0.5px: its border).
        let grid = label.closest('.fv-shipcard__cells');
        if (!grid) return;
        let gridRect = grid.getBoundingClientRect();
        let textLeft = gridRect.left + gridRect.width / 4 - textRect.width / 2;
        //The rects are SCREEN px; the indent is used inside the zoomed card (2026-11-24, --tt-zoom), in its own px.
        node.style.setProperty('--tt-ew-indent', (Math.max(0, textLeft - rowRect.left) / cardZoom(row)).toFixed(2) + 'px');
    }

    /* The CSS zoom the card is drawn at (shipTooltip.css "Smaller screens": 1, 0.85 or 0.75 by screen size).
       `el` is any element inside the card box. */
    function cardZoom(el?: Element | null) {
        let card = el && el.closest ? el.closest('.fv-shipcard__card') : null;
        let zoom = card && window.getComputedStyle ? parseFloat(window.getComputedStyle(card).zoom) : 1;
        return zoom > 0 ? zoom : 1;
    }

    ShipTooltip.prototype.reposition = function (this: ShipTooltip, position?: Offset | Point) {
        if (position) {
            this.position = position;
        }

        this.place();

        //Truthy, or the onZoom/onScroll callback filter unregisters it.
        return true;
    };

    /* Where the card goes (plan §4.6): centred below its unit as it always was - but MEASURED, and
       never off-screen. When there is no room below and there is room above, it goes above; the
       side is then STICKY, the picker's rule (SelectFromShips.positionSelf), so a zoom or a scroll
       that brings the unit back near the edge cannot flip it across the unit mid-gesture. It only
       moves when its side no longer fits and the other one does. A dragged card is the player's to
       place, and stays where it was put. */
    ShipTooltip.prototype.place = function (this: ShipTooltip) {
        if (this.dragged || this.inSheet) return;

        if (this.dock) {
            if (this.dock.picker && !this.dock.picker.destroyed) {
                placeDocked.call(this);
                return;
            }
            this.undock(true);
        }

        let point = viewportPoint(this.position);
        if (!point) return;

        let yOffset = clamp(window.coordinateConverter.getHexHeightViewport() / 2, 20, 100);

        let node = this.element[0] as HTMLElement; // the root built from HTML, always there
        let width = node.offsetWidth;
        let height = node.offsetHeight;
        let viewW = window.innerWidth;
        let viewH = window.innerHeight;

        let below = point.y + yOffset;
        let above = point.y - yOffset - height;
        let fitsBelow = below + height <= viewH - EDGE;
        let fitsAbove = above >= EDGE;

        let side = this.verticalSide;
        if (!side) {
            side = (fitsBelow || !fitsAbove) ? 'below' : 'above';
        } else if (side === 'below' && !fitsBelow && fitsAbove) {
            side = 'above';
        } else if (side === 'above' && !fitsAbove && fitsBelow) {
            side = 'below';
        }
        this.verticalSide = side;

        //The CARD is centred on its unit; the ORDERS panel (round 12) hangs off its right edge, and
        //`width` - the whole row - is what the clamp keeps on screen, so near the right edge the
        //card moves left to make room for the panel.
        //The card's RECT: it is zoomed on smaller screens, and its offsetWidth is then in its own px.
        let cardWidth = (this.cardElement && this.cardElement[0] && this.cardElement[0].getBoundingClientRect().width) || width;
        let left = point.x - cardWidth / 2;
        let top = side === 'below' ? below : above;

        this.element.css({
            left: clamp(left, EDGE, viewW - width - EDGE) + 'px',
            top: clamp(top, EDGE, viewH - height - EDGE) + 'px'
        });
        holdWeapons.call(this);
    };

    let DOCK_GAP = 8;     // px between the picker and a docked card - the caret fills it
    let CARET_HALF = 8;   // half the caret triangle's height (the picker's own caret size)

    /* Docked beside the hex picker (D5, plan §6.3), like a submenu: on the side of the picker AWAY
       from its hex - picker.placement says which side of the hex the picker took - top level with
       the row (−8px), clamped, and a caret on the card's edge pointing at the row.
       Everything is DERIVED from the picker's rectangle and the row's, every time: the picker never
       writes a position onto the card (trap 7); it only asks the card to look again (its
       placeTooltipClear). The side is sticky per card (trap 8): it changes only when it no longer
       fits and the other side does. */
    function placeDocked(this: ShipTooltip) {
        let picker = (this.dock as ShipCardDock).picker; // place() calls this only while docked
        let node = this.element[0] as HTMLElement; // the root built from HTML, always there
        let width = node.offsetWidth;
        let height = node.offsetHeight;
        let viewW = window.innerWidth;
        let viewH = window.innerHeight;

        let pickerRect = (picker.element[0] as HTMLElement).getBoundingClientRect(); // the picker's root, always there
        let shipId = String((this.dock as ShipCardDock).shipId);
        let row = picker.element.find('.fv-hexpicker__row').filter(function (this: HTMLElement) {
            return this.getAttribute('data-ship-id') === shipId;
        })[0];
        let rowRect = row ? row.getBoundingClientRect() : null;
        //A row scrolled out of the list, or folded away, has nothing for the caret to point at.
        if (rowRect && picker.listElement && picker.listElement[0]) {
            let listRect = picker.listElement[0].getBoundingClientRect();
            if (rowRect.bottom <= listRect.top || rowRect.top >= listRect.bottom) rowRect = null;
        }

        let spots: Record<'left' | 'right', number> = { right: pickerRect.right + DOCK_GAP, left: pickerRect.left - DOCK_GAP - width };
        let fits = function (x: number) { return x >= EDGE && x + width <= viewW - EDGE; };
        let away: 'left' | 'right' = picker.placement === 'left' ? 'left' : 'right';
        let other = function (side: 'left' | 'right'): 'left' | 'right' { return side === 'left' ? 'right' : 'left'; };

        let side = this.dockSide;
        if (!side) {
            side = fits(spots[away]) ? away : (fits(spots[other(away)]) ? other(away) : away);
        } else if (!fits(spots[side]) && fits(spots[other(side)])) {
            side = other(side);
        }
        this.dockSide = side;

        let left = clamp(spots[side], EDGE, viewW - width - EDGE);
        let anchorTop = rowRect ? rowRect.top : pickerRect.top;
        let top = clamp(anchorTop - 8, EDGE, viewH - height - EDGE);

        /* Docked on the picker's LEFT, the ORDERS panel (round 12) goes on the card's far side - it
           would otherwise sit between the card and the picker, and the caret would come out of the
           panel. `width` is the whole row either way, so the spots above already make room for it.
           (Set before the caret is placed: it reads the same left / width.) */
        this.element.toggleClass('fv-shipcard--side-left', side === 'left');
        this.element.addClass('fv-shipcard--docked').css({ left: left + 'px', top: top + 'px' });

        /* The caret. A separate element in <body>, because the card is its own scroll container and
           would clip anything drawn outside its border. It sits in the gap, on the edge facing the
           picker, outside the 3px rail (§11.1 R2.2), in the rail's colour. */
        let caretY = rowRect ? rowRect.top + rowRect.height / 2 : null;
        if (caretY === null || caretY < top + CARET_HALF || caretY > top + height - CARET_HALF) {
            if (this.caretElement) this.caretElement.hide();
            return;
        }
        if (!this.caretElement) {
            this.caretElement = window.jQuery('<div class="fv-shipcard-caret"></div>').appendTo('body');
        }
        this.caretElement
            .toggleClass('fv-shipcard-caret--left', side === 'right')    //card right of the picker: points left
            .toggleClass('fv-shipcard-caret--right', side === 'left')
            .toggleClass(TRANSLUCENT, this.element.hasClass(TRANSLUCENT))   //the card's own opacity
            .css({
                left: (side === 'right' ? left - CARET_HALF : left + width) + 'px',
                top: (caretY - CARET_HALF) + 'px'
            })
            .show();
        (this.caretElement[0] as HTMLElement).style.setProperty('--tt-rail', (this.element[0] as HTMLElement).style.getPropertyValue('--tt-rail') || 'var(--fv-line-scs)');
    }

    /* Pull the card back inside the viewport WITHOUT re-anchoring it - for a card that has just
       changed size under the player (update()). Re-anchoring there would undo the hex picker's
       avoidance nudge and make the card jump; this only moves it when it now hangs off an edge. */
    ShipTooltip.prototype.keepInView = function (this: ShipTooltip) {
        let node = this.element[0] as HTMLElement; // the root built from HTML, always there
        if (!node.offsetWidth || !node.offsetHeight || !node.getBoundingClientRect) return;
        let rect = node.getBoundingClientRect();
        /* A push is undone when the card shrinks back (user 2026-12-17): declaring fire from the weapon strip grows
           the card for a moment (the targeting rows), which pushed it up off the bottom edge - and it stayed up, so
           the next icon was no longer under the pointer. So the place it was pushed FROM is remembered, and while
           the card still sits where the push put it (nothing else - a drag, place(), the picker - moved it since),
           the clamp starts from there again. */
        let base = { left: rect.left, top: rect.top };
        let kept = this.kept;
        if (kept && Math.abs(rect.left - kept.atLeft) < 1 && Math.abs(rect.top - kept.atTop) < 1) {
            base = { left: kept.fromLeft, top: kept.fromTop };
        }
        let left = clamp(base.left, EDGE, window.innerWidth - node.offsetWidth - EDGE);
        let top = clamp(base.top, EDGE, window.innerHeight - node.offsetHeight - EDGE);
        if (left !== rect.left || top !== rect.top) {
            this.element.css({ left: left + 'px', top: top + 'px' });
        }
        this.kept = (left !== base.left || top !== base.top)
            ? { fromLeft: base.left, fromTop: base.top, atLeft: left, atTop: top }
            : null;
        holdWeapons.call(this);
    };

    /* While a push holds the card up (keepInView), the weapon strip stays where it was on the screen: the icon just
       clicked must still be the one under the pointer (user 2026-12-23). Only as far as the screen's edge. */
    function holdWeapons(this: ShipTooltip) {
        let node = this.element[0] as HTMLElement;
        let strip = this.element.children('.fv-shipcard__weapons')[0] as HTMLElement | undefined;
        if (!strip || !node.getBoundingClientRect) return;
        let kept = this.kept;
        let shift = 0;
        if (kept) {
            let rect = node.getBoundingClientRect();
            if (Math.abs(rect.left - kept.atLeft) < 1 && Math.abs(rect.top - kept.atTop) < 1) {
                shift = clamp(kept.fromTop - kept.atTop, 0, Math.max(0, window.innerHeight - EDGE - rect.top - strip.getBoundingClientRect().height));
            }
        }
        strip.style.top = shift ? 'calc(' + shift + 'px / var(--tt-zoom))' : ''; //the strip is zoomed, the shift is in screen px
    }

    /* The picker this card was docked beside is closing (SelectFromShips.destroy): drop the dock and
       go back to the card's own place under its unit. `quiet` skips the re-place, for a call from
       inside place() itself. */
    ShipTooltip.prototype.undock = function (this: ShipTooltip, quiet?: boolean) {
        this.dock = null;
        this.dockSide = null;
        this.element.removeClass('fv-shipcard--docked fv-shipcard--side-left');
        if (this.caretElement) {
            this.caretElement.remove();
            this.caretElement = null;
        }
        if (!quiet) this.place();
    };

    ShipTooltip.prototype.destroy = function (this: ShipTooltip) {
        this.element.remove();
        if (this.caretElement) {
            this.caretElement.remove();
            this.caretElement = null;
        }
        //The sheet shows its list again once its card has gone, however it went.
        if (this.dock && this.dock.picker && typeof this.dock.picker.onCardGone === 'function') {
            this.dock.picker.onCardGone(this);
        }
    };

    /* Dismiss THE WAY THE OWNER WOULD. destroy() only takes the element out of the DOM -
       PhaseStrategy.shipTooltip would go on pointing at the corpse, and onMouseOverShip's
       `if (!this.shipTooltip || !this.shipTooltip.menu)` guard would then refuse to build any
       further tooltip for the rest of the phase. onClose is set by PhaseStrategy.showShipTooltip
       to its own hideShipTooltip, which clears that handle (and restores the coarse-pointer
       highlights). The bare destroy() is the fallback for any other owner. */
    ShipTooltip.prototype.close = function (this: ShipTooltip) {
        if (typeof this.onClose === 'function') {
            this.onClose();
        } else {
            this.destroy();
        }
    };

    //Unreferenced since the card replaced the line list; kept so the public surface is unchanged.
    ShipTooltip.prototype.addEntryElement = function (this: ShipTooltip, value: string, condition?: unknown) {
        if (condition === false || condition === 0 || condition === null) return;
        this.element.find('.fv-shipcard__body').append(window.jQuery('<div class="entry"><span>' + value + '</span></div>'));
    };

    ShipTooltip.prototype.update = function (this: ShipTooltip, ship?: Ship, selectedShip?: Ship) {
        if (selectedShip) {
            this.selectedShip = selectedShip;
        }

        if (selectedShip && this.menu) {
            this.menu.selectedShip = selectedShip;
            this.menu.currentInfo = "";
        }

        //The INCOMING list's interceptor is the selected unit as well, so it has to follow the selection too. Without
        //this, selecting a flight's guns while a ship's tooltip stayed open left that SHIP as the interceptor, and the
        //flight's guns were offered against shots at the ship as the ship's own - no Defensive Intercept check at all
        //(game 4507: the orders were written as the ship's systems of the same ids, and the server dropped them).
        if (selectedShip && this.ballisticsMenu) {
            this.ballisticsMenu.selectedShip = selectedShip;
        }

        window.jQuery(".buttons", this.element).html("");
        window.jQuery(".namecontainer", this.element).html("").removeClass('namecontainer--stack');
        //⚠️ `.fire.targeting`, NOT `.fire`. The TARGETING heading and the rows beneath it are two
        //sibling divs that SHARE the `fire` class (see HTML above), so a bare `.fire` wipe deletes
        //the heading's <span> as well - and nothing ever puts it back, because
        //weaponManager.targetingShipTooltip fills only `.targeting`. The INCOMING pair below was
        //always cleared by its content class alone; this is the same rule applied to its twin.
        window.jQuery(".fire.targeting", this.element).html("");
        window.jQuery(".fv-shipcard__body, .fv-shipcard__foot, .fv-shipcard__primary", this.element).html("");
        window.jQuery(".incoming", this.element).html("");

        if (this.ships.length > 1) {
            createForMultipleShips.call(this, this.ships);
        } else {
            createForSingleShip.call(this, this.ships[0] as Ship); // one unit here (a stack takes the other branch)
        }

        //A docked card re-derives its place (its caret follows the new height); any other keeps it.
        alignEwRows.call(this);
        if (this.dock) this.place(); else this.keepInView();
    };

    /* Re-render ONLY the TARGETING half — the heading and the rows under it — against the
       CURRENT weapon selection. Split out of createForSingleShip so a weapon going on or off
       can refresh this in place: a full update() would rebuild the name, the button row and the
       INCOMING list as well, and PhaseStrategy.onSystemDataChanged deliberately will not do that
       under whatever the player is clicking.

       ⚠️ `showTargeting` is a SNAPSHOT — PhaseStrategy builds the tooltip with
       selectedShipHasSelectedWeapons and it goes stale the moment the selection changes, which it
       does constantly: targeting a ship CONSUMES the selection, and the player can click a weapon
       off at any time. So re-ask rather than trust it. Without this a stale `true` leaves the
       TARGETING heading standing over an empty section, because weaponManager.targetingShipTooltip
       returns immediately once nothing is selected — it only ever LOOKED right because the old
       bare `.fire` wipe in update() took the heading's own <span> with it as collateral damage.
       (selectedShip may be null here; selectedShipHasSelectedWeapons reads gamedata.selectedSystems
       and ignores the ship it is handed.) */
    ShipTooltip.prototype.refreshTargeting = function (this: ShipTooltip) {
        //The stack tooltip has no targeting half: createForMultipleShips never shows `.fire`, and
        //there is no single ship to work out a bearing and a hit chance against.
        if (this.ships.length !== 1) return;

        let ship = this.ships[0] as Ship; // a single-unit card (refreshTargeting returns on a stack; the rest are pinned-card renderers)
        this.showTargeting = window.shipManager.systems.selectedShipHasSelectedWeapons(this.selectedShip);

        if (window.gamedata.rules && window.gamedata.rules.friendlyFire === 1) {
            if (this.selectedShip && this.showTargeting && this.selectedShip.id != ship.id) {
                window.weaponManager.targetingShipTooltip(this.selectedShip, ship, this.element, null);
                this.element.find(".fire").css({ "display": "block", "visibility": "visible" });
            } else {
                this.element.find(".fire").css("display", "none");
            }
        } else {
            if (this.selectedShip && window.gamedata.isEnemy(ship, this.selectedShip) && this.showTargeting) { //Old version before allied targeting
                window.weaponManager.targetingShipTooltip(this.selectedShip, ship, this.element, null);
                this.element.find(".fire").css({ "display": "block", "visibility": "visible" });
            } else if (this.selectedShip && window.gamedata.canTargetAlly(ship) && this.showTargeting) {//30 June 2024 - DK - Added for Ally targeting.
                window.weaponManager.targetingShipTooltip(this.selectedShip, ship, this.element, null);
                this.element.find(".fire").css({ "display": "block", "visibility": "visible" });
            } else {
                this.element.find(".fire").css("display", "none");
            }
        }
    };

    /* Re-run the menu's condition lists and re-place its buttons. Every button that can act on a
       weapon asks gamedata.selectedSystems whether it has one - hasWeaponsSelected,
       hasHexWeaponsSelected, FFWeaponSelected, hasSplitWeaponFiringOrder - so "Target Weapons" and
       "Remove a Firing Order" would otherwise sit there inert after the player emptied the
       selection, and stay missing after they refilled it (user report 2026-08-24). The conditions
       were always right; nothing was asking them again.

       The buttons now live in SEVERAL places (plan §5.3): the EW steppers in their rows, the Target
       button under TARGETING, Ship details in the footer, everything else as captioned tiles. So
       this rebuilds the card's body and footer from a fresh model and then hands every visible
       button to its slot - the rows the steppers sit in are part of the body. Safe to run from
       inside a button's own click handler: onClick calls the action and returns without touching
       the element (shipTooltipMenu.js), and update() has always destroyed these buttons the same
       way on every retarget. */
    ShipTooltip.prototype.refreshButtons = function (this: ShipTooltip) {
        //Same two guards the render site had: no menu on a plain hover tooltip, and
        //createForMultipleShips never draws a button row for a stack.
        if (!this.menu || this.ships.length !== 1) return;

        this.model = buildModel(this.ships[0] as Ship, this.selectedShip); // returned above unless one unit
        renderBody.call(this, this.model);
        renderFoot.call(this, this.model);
        renderActions.call(this);
        alignEwRows.call(this);
        //The ORDERS panel can come or go here (round 12), which changes the row's width.
        if (this.dock) this.place(); else this.keepInView();
    };

    /* Rebuild the weapon strip alone (a firing mode changed: its hit chances and numbers follow, user 2026-12-20). */
    ShipTooltip.prototype.refreshWeapons = function (this: ShipTooltip) {
        if (!this.menu || this.ships.length !== 1) return;
        renderWeapons.call(this, this.ships[0] as Ship);
    };

    ShipTooltip.prototype.isForAnyOf = function (this: ShipTooltip, ships: Ship | Ship[]) {
        ships = ([] as Ship[]).concat(ships)

        if (this.ships.length > 1) {
            return false;
        }

        return this.ships.some(function (ship: Ship) {
            return ships.includes(ship)
        })

    }

    // =========================================================================
    //  Single unit
    // =========================================================================

    function createForSingleShip(this: ShipTooltip, ship: Ship) {
        this.model = buildModel(ship, this.selectedShip);

        renderHead.call(this, this.model);
        renderBody.call(this, this.model);
        renderFoot.call(this, this.model);

        this.refreshTargeting();

        this.ballisticsMenu.renderTo(ship, this.element);
        //The INCOMING heading is in the static HTML, not re-rendered, so it re-reads the phase's fold here.
        applyFold(this.element.find('.ballistics.tt-head'), !!folds().incoming);

        if (this.menu) {
            renderActions.call(this);
        }
        renderWeapons.call(this, ship);
    }

    /* The weapon strip (shipTooltipWeapons.ts): the selected ship's weapons that can fire at this unit, beside
       the pinned card - after the ORDERS panel, so that panel stays flush with the card. Rebuilt with the card. */
    function renderWeapons(this: ShipTooltip, ship: Ship) {
        this.element.children('.fv-shipcard__weapons').remove();
        if (!this.menu || this.inSheet || !this.selectedShip) return;
        let strip = renderWeaponStrip(this.selectedShip, ship, () => {
            if (document.body.contains(this.element[0] as HTMLElement)) this.update(ship, this.selectedShip);
        });
        if (!strip) return;
        this.element.append(strip);
        layoutWeapons.call(this);
    }

    /* Six to a column (user 2026-12-16), then another column; fewer than six, one column of that many. */
    function layoutWeapons(this: ShipTooltip) {
        let strip = this.element.children('.fv-shipcard__weapons')[0] as HTMLElement | undefined;
        if (!strip) return;
        strip.style.setProperty('--tt-weapon-rows', String(Math.min(strip.querySelectorAll('.fv-shipcard__weapon').length, STRIP_ROWS)));
        holdWeapons.call(this);
    }

    // =========================================================================
    //  The model — plain data, every number one of today's helpers
    // =========================================================================

    /* A read that walks a unit's SYSTEMS. A WAITING player gets no ship data (plan trap 15), and a
       throw here would take the whole card down (trap 1) - so the read falls back instead. */
    function readSafely<T, F>(read: () => T, fallback: F): T | F {
        try {
            return read();
        } catch (e) {
            ShipTooltip.lastReadError = e; //for a console session: what a card quietly fell back on
            return fallback;
        }
    }

    function fmt(value: unknown) {
        let n = Number(value);
        if (!isFinite(n)) return '—';
        return String(Math.round(n * 100) / 100).replace('-', MINUS);
    }

    function signed(value: unknown) {
        let n = Number(value) || 0;
        return n < 0 ? MINUS + Math.abs(n) : String(n);
    }

    function isMaskedMine(ship: Ship) {
        if (!ship.mine) return false;
        let stealthSystem = window.shipManager.systems.getSystemByName(ship, "mineStealth");
        return !!(stealthSystem && !stealthSystem.isMineRevealed(ship));
    }

    function countFighters(ship: Ship) {
        let total = 0;
        if (ship.systems && typeof ship.systems.forEach === 'function') {
            ship.systems.forEach(function (fighter) { if (fighter) total++; });
        }
        return total;
    }

    /* SHIP_TOOLTIP_REDESIGN_PLAN.md §4.1 + §11.1 R2.6. The header carries no type or faction: the
       CLASS only when the name does not already contain it ("Ka'Tal" → "G'Quan Heavy Cruiser";
       "Mishakur Dreadnought #3" → nothing), and a flight's strength. ⚠️ An unrevealed mine's
       class and art both identify the type the name masking exists to hide (trap 12). */
    //Round 3 (user, 2026-11-10): the header is ONE row, so the sub line rides on the name's line -
    //a flight's strength as a short "4/6" (it must never be the part that is cut), the class as text
    //that gives way to the name.
    function buildIdentity(ship: Ship): CardIdentity {
        let masked = isMaskedMine(ship);
        let name = masked ? "Mine" : ship.name;
        let sub = '';
        let subTitle = '';
        let subKind = '';

        if (!masked) {
            if (ship.flight) {
                let total = countFighters(ship);
                if (total > 0) {
                    let active = window.shipManager.systems.getActiveFighterCount(ship);
                    sub = active + '/' + total;
                    subTitle = active + ' of ' + total + ' fighters';
                    subKind = 'count';
                }
            } else {
                let shipClass = String(ship.shipClass || '');
                if (shipClass && String(name).toLowerCase().indexOf(shipClass.toLowerCase()) === -1) {
                    sub = shipClass;
                    subTitle = shipClass;
                    subKind = 'class';
                }
            }
        }

        return {
            name: name,
            masked: masked,
            art: masked ? null : (ship.imagePath || null),
            sub: sub,
            subTitle: subTitle,
            subKind: subKind,
            allyClass: getAllyClass(ship),
            nameStyle: getNameStyle(ship),
            rail: getRailColor(ship)
        };
    }

    function chip(chips: CardChip[], text: string, family: string, extra?: CardChipExtra) {
        let entry: CardChip = { text: text, family: family };
        if (extra) {
            if (extra.title) entry.title = extra.title;
            if (extra.color) entry.color = extra.color;
        }
        chips.push(entry);
    }

    /* Every status line the tooltip used to run together into one bold-italic sentence, as a chip
       each (plan §4.3). The predicates are today's, in today's order; only what they emit changed.
       Families map to classes in shipTooltip.css that keep today's hues. */
    function buildChips(ship: Ship, movement?: CardMovement | null) {
        let chips: CardChip[] = [];
        let jinking = window.shipManager.movement.getJinking(ship) * 5;

        //add info of flight-wide criticals!
        if (ship.flight === true) {
            //get first fighter in flight
            let firstFighter = window.shipManager.systems.getSystem(ship, 1) as Fighter | null; // a flight's first craft
            let sensorDown = firstFighter ? window.shipManager.criticals.hasCritical(firstFighter, "tmpsensordown") : 0;
            if (sensorDown > 0) {
                sensorDown = sensorDown * 5;
                chip(chips, 'OB ' + MINUS + sensorDown, 'caution', { title: 'OB temporarily lowered by ' + sensorDown });
            }
            let iniDown = firstFighter ? window.shipManager.criticals.hasCritical(firstFighter, "tmpinidown") : 0;
            if (iniDown > 0) {
                iniDown = iniDown * 5;
                chip(chips, 'Ini ' + MINUS + iniDown, 'caution', { title: 'Initiative temporarily lowered by ' + iniDown });
            }
            //HK Jamming: UNCONTROLLED on the turn the crit is in effect. Uncontrolled is a oneturn
            //crit rolled on turn T (turnend = T+1); it is in effect on T+1, so show it when
            //crit.turn + 1 === current turn. Gated on remoteControl (very rare) so ordinary flights
            //skip the crit scan entirely.
            if (ship.remoteControl && firstFighter && uncontrolledInEffect(firstFighter)) {
                chip(chips, 'Uncontrolled', 'danger');
            }
            /* WALKERS_OF_SIGMA_PLAN.md 2.2 - "even if the fighter/shuttle does not drop out, it
               will not be able to shoot the next turn". Firing::withdrawGroundedFighterFireOrders
               enforces it on the advance path, so without this the player declares a full turn's
               shooting and only finds out when the orders vanish (user request 2026-09-04).
               PURPLE (EDF_PURPLE), matching EWIconContainer's COLOR_JAM. */
            if (firstFighter && edfGroundedInEffect(firstFighter)) {
                chip(chips, 'Energy drained', 'suppressed', { title: 'Energy Drained — cannot fire' });
            }
        }

        if (ship.base && ship.movement && ship.movement[1]) {
            let direction;

            if (ship.movement[1].value === -1) {
                direction = "port";
            } else if (ship.movement[1].value === 1) {
                direction = "starboard";
            }

            if (direction) {
                chip(chips, 'Rotating ' + direction, 'neutral', { title: 'Rotation towards ' + direction });
            }
        }

        let rollPivotModifier = 0;
        if (jinking > 0) chip(chips, 'Jinking ' + MINUS + jinking, 'accent', { title: 'Jinking: ' + MINUS + jinking + ' to hit' }); //Ships can jink too now - DK Oct 2025
        if (window.shipManager.movement.isPivoting(ship) !== 'no') chip(chips, 'Pivoting', 'caution');
        if (ship.agile && (!ship.flight)) {
            if (window.shipManager.movement.hasRolled(ship)) {
                chip(chips, 'Has rolled', 'caution');
                if (!ship.ignoreManoeuvreMods) rollPivotModifier -= 15;
            }
        } else if ((!ship.flight)) {
            if (window.shipManager.movement.isRolling(ship)) {
                chip(chips, 'Rolling', 'caution');
                if (!ship.ignoreManoeuvreMods) rollPivotModifier -= 15;
            }
        }
        if ((!ship.flight) && window.shipManager.movement.isRolled(ship)) chip(chips, 'Rolled', 'caution'); //fighters don't roll, no point looking for it
        if ((!ship.flight) && window.shipManager.movement.isHalfPhased(ship)) { //fighters don't half phase, no point looking for it
            chip(chips, 'Half-phased', 'caution');
            rollPivotModifier -= 50;
        }
        /* EXTENDED_TURNS_PLAN.md Stage 5 (D8) - public, from the begin until the completion.
           getExtendedTurnStatus is the reader shared with the ship window's banners, which also
           carry a cancellation; the card shows only the turn in progress. */
        let extendedTurn = (!ship.flight) ? window.shipManager.movement.getExtendedTurnStatus(ship) : null; //fighters cannot make one (R1)
        if (extendedTurn && !extendedTurn.cancelled) {
            chip(chips, extendedTurn.text, 'caution');
        }
        /* §11.1 R2.5: the current turn delay had its only home in the SPEED cell's sub line, which
           is gone - so it is a chip, shown on the same condition the "(delay n)" was. */
        if (movement && movement.currDelay > 0) {
            chip(chips, 'Turn delay ' + movement.currDelay, 'caution');
        }
        if (ship.trueStealth) {
            //Two turns can qualify now that placement and arrival are separate: the turn the unit
            //picks its entry hex, and the turn it actually arrives (when a late slot gets its own
            //Pre-Turn phase). Neither has a meaningful detection result to report.
            if (window.gamedata.gamephase == -1 && (window.shipManager.getTurnPlaced(ship) == window.gamedata.turn
                || window.shipManager.getTurnDeployed(ship) == window.gamedata.turn)) {
                chip(chips, 'Deploying', 'good'); //Always say undetected on Deployment phase.
            } else {
                //A Shading Field / Cloaking Device still toggleable this phase is answered by
                //shipManager.getStealthToggleForecast - which is what isDetected would return
                //anyway, so take it directly rather than sweeping the enemy fleet twice. It has to
                //win outright: the stored detected/detectedNew arrays the own-ship fallback below
                //reads still hold the LAST committed check, and would otherwise pin the card to
                //"Detected" for the whole Pre-Turn phase no matter how the player toggles.
                let forecast = window.shipManager.getStealthToggleForecast(ship);
                let isShipDetected = (forecast !== null) ? forecast : window.shipManager.isDetected(ship);
                let stealthSys: ShipSystem | null = null;

                if (ship.mine) {
                    stealthSys = window.shipManager.systems.getSystemByName(ship, "mineStealth");
                } else if (ship.faction == "Torvalus Speculators") {
                    stealthSys = window.shipManager.systems.getSystemByName(ship, "ShadingField");
                } else if (window.shipManager.getSpecialAbilityStealth(ship, "Cloaking")) {
                    stealthSys = window.shipManager.systems.getSystemByName(ship, "CloakingDevice");
                } else if (window.shipManager.getSpecialAbilityStealth(ship, "Stealth")) {
                    stealthSys = window.shipManager.systems.getSystemByName(ship, "stealth");
                }

                if (!isShipDetected && forecast === null && ship.team == window.gamedata.getPlayerTeam()) {
                    if (stealthSys) {
                        if (Array.isArray(stealthSys.detected) && stealthSys.detected.length > 0) {
                            isShipDetected = true;
                        } else if (stealthSys.detected === true) {
                            isShipDetected = true;
                        } else if (Array.isArray(stealthSys.detectedNew) && stealthSys.detectedNew.length > 0) {
                            isShipDetected = true;
                        } else if (stealthSys.detectedNew === true) {
                            isShipDetected = true;
                        }
                    }
                }

                if (isShipDetected) {
                    let detectedTeamsStr = "";
                    //forecast !== null means the verdict came from the pending toggle, not from a
                    //committed check - detectedNew still lists the teams from LAST time, so naming
                    //them here would be wrong. The plain "Detected" is the honest answer.
                    if (forecast === null && ship.team == window.gamedata.getPlayerTeam()) { //Only own player needs to see full team list that's detected their ship.
                        // Check if we have more than 2 teams in the game
                        let uniqueTeams: number[] = [];
                        for (const slot of Object.values(window.gamedata.slots || {})) {
                            let team = parseInt(slot.team, 10);
                            if (team > 0 && !uniqueTeams.includes(team)) {
                                uniqueTeams.push(team);
                            }
                        }

                        if (uniqueTeams.length > 2) {
                            let detectedArray: (number | undefined)[] = [];
                            if (stealthSys && Array.isArray(stealthSys.detectedNew)) {
                                detectedArray = stealthSys.detectedNew;
                            } else if (stealthSys && Array.isArray(stealthSys.detected)) {
                                detectedArray = stealthSys.detected;
                            }

                            if (detectedArray.length > 0) {
                                // Ensure unique team numbers
                                let uniqueDetectedTeams: number[] = [];
                                for (let j = 0; j < detectedArray.length; j++) {
                                    let detectedTeam = parseInt(detectedArray[j], 10);
                                    if (detectedTeam > 0 && !uniqueDetectedTeams.includes(detectedTeam)) {
                                        uniqueDetectedTeams.push(detectedTeam);
                                    }
                                }

                                // Sort team numbers for readability
                                uniqueDetectedTeams.sort(function (a, b) { return a - b; });

                                if (uniqueDetectedTeams.length > 0) {
                                    detectedTeamsStr = " (Teams: " + uniqueDetectedTeams.join(", ") + ")";
                                }
                            }
                        }
                    }

                    chip(chips, 'Detected' + detectedTeamsStr, 'danger'); //Notify player that their Stealth ship is detected.
                } else {
                    chip(chips, 'Undetected', 'good');
                }
            }
        }

        if (window.gamedata.gamephase == 3 && ship.skinDancing) {
            if (Object.values(ship.skinDancing).includes(true)) {
                chip(chips, 'Skin dancing', 'good'); //the unit is skin dancing this turn
            } else if (Object.values(ship.skinDancing).includes("Aborted")) {
                chip(chips, 'Skin dance aborted', 'caution');
            } else if (Object.values(ship.skinDancing).includes("Failed")) {
                chip(chips, 'Skin dance failed', 'danger');
            }
        }

        /* JUMP_POINTS_PLAN.md Stage 6 - this unit has declared a jump point, or has plotted a
           jump-out it has not committed yet. Yellow, the jump-point colour used everywhere else in
           the feature. See shipManager.isJumpingToHyperspace for what counts and why. */
        if (window.shipManager.isJumpingToHyperspace(ship)) {
            chip(chips, 'Jumping', 'jump', { title: 'Jumping to Hyperspace' });
        }

        /* WALKERS_OF_SIGMA_PLAN.md 3.18 (Stage 20) - an Extra-Dimensional Jump Drive abduction standing
           against this unit, as of the last resolved turn. Purple, the colour its map marker uses.
           Public (EdjdAbduction::publish): the power-turns delivered are the resolution's own record. */
        if (typeof window.JumpEngine !== 'undefined' && typeof window.JumpEngine.getAbductionChain === 'function') {
            let abduction = window.JumpEngine.getAbductionChain(ship.id);
            if (abduction) {
                let abductionText = window.JumpEngine.formatAbductionHalves(abduction.total) + '/' + abduction.cost;
                chip(chips, 'Abducted ' + abductionText, 'abduct', { title: 'Being abducted: ' + abductionText + ' power-turns' });
            }
        }

        /* WALKERS_OF_SIGMA_PLAN.md 3.14c (Stage 19, user request 2026-09-12) - a unit ordered into
           or out of a hangar this Firing phase, and a Waymarker riding a Traveler's aft through its
           two-turn procedure. Benign cyan, like Hangar Operations, Just Launched and Arrival
           Scatter: something the unit is DOING, not damage. shipManager.getHangarManoeuvre is the
           single reader shared with the ship window's banner. */
        let hangarManoeuvre = window.shipManager.getHangarManoeuvre(ship);
        if (hangarManoeuvre) {
            chip(chips, hangarManoeuvre.text, 'benign');
        }

        /* ⚠️ SUPPRESSED FOR A DOCKING RIDE. A Waymarker mid-dock IS `attached`, so without this it
           would read "Attached to Traveler [Aft]" in boarding green - which describes a docking
           manoeuvre as an enemy pod on the hull. The chip above replaces it for the whole ride. */
        if (ship.attached && Object.keys(ship.attached).length > 0 && !ship.detached
            && !(hangarManoeuvre && hangarManoeuvre.riding)) {
            let targetId = Object.keys(ship.attached)[0];
            let location = Object.values(ship.attached)[0];
            let locationTip = '';

            if (location == 1) {
                locationTip = 'Front';
            } else if (location == 2) {
                locationTip = 'Aft';
            } else if (location == 3 || location == 31 || location == 32) {
                locationTip = 'Port';
            } else if (location == 4 || location == 41 || location == 42) {
                locationTip = 'Starboard';
            }

            let targetShip = window.gamedata.getShip(targetId);
            if (targetShip) {
                chip(chips, 'Attached to ' + targetShip.name + ' [' + locationTip + ']', 'good');
            }
        }

        /* ⚠️ And the same suppression from the CARRIER's side: every id in hasAttached that is one of
           our own docking riders has to drop out before "Being boarded" is justified. A Traveler
           with a Waymarker on its aft and a real pod on its bow must still say it. */
        if (ship.hasAttached && Object.keys(ship.hasAttached).length > 0) {
            let boarders = Object.keys(ship.hasAttached).filter(function (attachedId) {
                let rider = window.gamedata.getShip(attachedId);
                return !(rider && window.shipManager.isDockingRider(rider));
            });
            if (boarders.length > 0) {
                chip(chips, 'Being boarded', 'caution', { title: 'Ship is being Boarded!' });
            }
        }
        if (ship.flight === true) {
            let launchFighter = window.shipManager.systems.getSystem(ship, 1);
            if (launchFighter && window.shipManager.criticals.hasCritical(launchFighter, "LaunchedThisTurn")) {
                chip(chips, 'Just launched', 'benign');
            }
        } else if (window.shipManager.criticals.hasCriticalInAnySystem(ship, "LCVLaunchedThisTurn")) {
            //LCV Rails: an LCV launched from a rail carries LCVLaunchedThisTurn on
            //its CnC (the -50 init that turn). Show the same "Just launched".
            chip(chips, 'Just launched', 'benign');
        }
        if (window.shipManager.criticals.hasCriticalInAnySystem(ship, "HangarOperations")) {
            chip(chips, 'Hangar operations', 'benign');
        }
        /* REINFORCEMENTS_PLAN.md STAGE 9 - this unit came out of hyperspace off course and is
           disordered for the turn it arrives on (user request 2026-08-29). The same benign family
           as Hangar Operations and Just Launched: all three are initiative penalties from something
           the unit just DID, not damage. The figure is the server's own (getArrivalIniPenalty). */
        let arrivalIni = window.shipManager.getArrivalIniPenalty(ship);
        if (arrivalIni !== 0) {
            chip(chips, 'Scatter (' + signed(arrivalIni) + ' Ini)', 'benign');
        }
        /* Triad Command Node (TRIAD_ADVANCED_FEATURES_PLAN.md §4, §9) - the +10 and the swap, for the node and
           its partner. A notice like the others (user request 2026-10-09); the total it produces is in the INI
           cell. Yellow, the card's --fv-warn. */
        if (!ship.flight && typeof window.CnC !== 'undefined' && typeof window.CnC.getTooltipLine === 'function') {
            let commandNodeLine = window.CnC.getTooltipLine(ship);
            if (commandNodeLine !== '') chip(chips, commandNodeLine, 'warn');
        }
        if (ship.flight === true) {
            rollPivotModifier -= 5 * window.shipManager.movement.combatPivotPenalty(ship); //-15 after a Redline Pilot's pivot without the thrust (OFFICERS_PLAN.md Stage 32)
        } else if (ship.osat) {
            if (window.shipManager.movement.hasTurned(ship)) rollPivotModifier -= 5;
        } else {
            if (window.shipManager.movement.hasPivotedForShooting(ship) && (!ship.ignoreManoeuvreMods)) rollPivotModifier -= 15;
        }
        if (rollPivotModifier != 0) chip(chips, 'Firing ' + signed(rollPivotModifier), 'caution', { title: 'Firing modifier: ' + rollPivotModifier }); //from roll/pivot/combat pivot

        if (ship.hasNavigator === true) chip(chips, 'Navigator', 'neutral', { title: 'Ballistic navigator aboard' });
        /* ESCORTING RETIRED 2026-10-22 (FIGHTER_MISSIONS_PLAN.md): the Defensive Intercept mission replaced the
           escort rule, so a flight's ballistic cover now reads in the mission chip below. */
        //a flight's fighter mission, for every viewer (missions are always known; the CSP key ship is own team only)
        let missionLine = (ship.flight && window.fighterMissions) ? window.fighterMissions.tooltipLine(ship) : null;
        if (missionLine) chip(chips, missionLine.text, 'mission', { color: missionLine.color });
        if (ship.agile) chip(chips, 'Agile', 'good');

        return chips;
    }

    /* The movement figures, verbatim from the old Speed / Turn / Thrust lines. Null for a mine,
       which never had them. */
    function buildMovement(ship: Ship): CardMovement | null {
        if (ship.mine) return null;

        let currDelay = window.shipManager.movement.calculateCurrentTurndelay(ship);
        let speed = window.shipManager.movement.getSpeed(ship);
        let baseTurnCost = window.shipManager.movement.getTurnCost(ship);
        if (ship.submarine && window.shipManager.movement.isGoingBackwards(ship)) baseTurnCost = baseTurnCost * 1.33;
        //LCV Rails: each docked LCV adds +1 thrust to this turn's turn cost AND
        //turn delay (a flat surcharge on the per-turn value, NOT the rate shown
        //in the title). Matches the movement engine's getDockedLcvTurnSurcharge.
        let lcvTurnSurcharge = window.shipManager.movement.getDockedLcvTurnSurcharge(ship);
        //Turn cost is never less than 1 (matches the movement engine's
        //Math.max(1, ...) / speed-0 = 1-thrust rule); turn DELAY is genuinely 0 at
        //speed 0 (a stationary ship has no delay), so it is not clamped.
        let turncost = Math.max(1, Math.ceil(speed * baseTurnCost)) + lcvTurnSurcharge;
        //ELITE / POOR CREW: the same flat modifier the movement engine applies (-1 per Elite
        //level, floored at 1; +1 per Poor level), on the DELAY only - a crew's training does
        //not change what a turn costs in thrust. Applied before the LCV surcharge, matching
        //movement.js calculateTurndelayAtMove.
        //OFFICERS_PLAN.md Stage 30: an Expert Quartermaster's +10% on the raw delay first, as the movement engine
        let turnDelayCost = window.shipManager.movement.applyCrewTurnDelay(ship, window.shipManager.movement.getQuartermasterTurnDelay(ship,
            Math.ceil(speed * window.shipManager.movement.getTurnDelayCost(ship)))) + lcvTurnSurcharge;

        return {
            currDelay: currDelay,
            speed: speed,
            turnCost: turncost,
            turnRate: window.shipManager.movement.getTurnCost(ship),
            turnDelay: turnDelayCost,
            turnDelayRate: window.shipManager.movement.getTurnDelayCost(ship),
            thrustLeft: Math.max(window.shipManager.movement.getRemainingEngineThrust(ship), 0), //EngineShorted can make this go negative.
            thrustFull: window.shipManager.movement.getFullEngineThrust(ship),
            pivot: ship.pivotcost,
            roll: ship.rollcost,
            accel: ship.accelcost,
            combatPivot: ship.flight ? window.shipManager.movement.getCombatPivotCost(ship) : null
        };
    }

    /* Ini order and total (§11.1 R2.5: `−20 (1st)`), and the base/mod pair the footer prints on
       every card. Triad Command Node (TRIAD_ADVANCED_FEATURES_PLAN.md §4): during Initial Orders a
       nominated node is shown AS IT WILL BE once applied - the order and total, for every ship it
       re-ranks. A fighter mission's -60 / CSP +5 is applied when Initial Orders close, on top of
       the loaded modifiers (FIGHTER_MISSIONS_PLAN.md §3.6). */
    function buildIni(ship: Ship): CardIni {
        let iniProjection = (typeof window.CnC !== 'undefined' && typeof window.CnC.getIniativeProjection === 'function') ? window.CnC.getIniativeProjection() : null;
        if (iniProjection && !iniProjection[ship.id]) iniProjection = null;
        let order = iniProjection ? window.CnC.getProjectedIniativeOrder(ship, iniProjection) : window.shipManager.getIniativeOrder(ship);
        let total = iniProjection ? valueAt(iniProjection, ship.id).iniative : ship.iniative;
        let mod = Number(ship.iniativeadded) + ((ship.flight && window.fighterMissions) ? window.fighterMissions.iniativeModifier(ship) : 0);
        return { order: order, total: total, base: ship.iniativebonus, mod: mod };
    }

    //Scout Penetration: both profiles -1 against every shot (FIGHTER_MISSIONS_PLAN.md §3.5); the printed profile stays in the title
    function buildDefence(ship: Ship): CardDefence {
        let missionProfile = (ship.flight && window.fighterMissions) ? window.fighterMissions.profileModifier(ship) : 0;
        /* Jinking lowers the profile as DEW does (user, 2026-12-14), drawn in the Jinking chip's colour.
           calculateBaseHitChange only counts it for a given shooter (with no shooter it answers 0), so
           it is taken off here - ⚠️ the same gate as its own (a flight, or a unit with a jinking limit).
           The shot-specific exceptions (same-hex direct fire from a non-jinking flight, ignoreJinking
           weapons) are left to the targeting tooltip. */
        let jink = (ship.flight || ship.jinkinglimit > 0) ? window.shipManager.movement.getJinking(ship) : 0;
        //Amended because Mindrider Constrained EW can create over 2 decimal places! DK - 20.7.24
        let fDef = window.weaponManager.calculateBaseHitChange(ship, Number(ship.forwardDefense) + missionProfile - jink) * 5;
        fDef = parseFloat(fDef.toFixed(2));
        let sDef = window.weaponManager.calculateBaseHitChange(ship, Number(ship.sideDefense) + missionProfile - jink) * 5;
        sDef = parseFloat(sDef.toFixed(2));
        return { fwd: fDef, side: sDef, baseFwd: ship.forwardDefense * 5, baseSide: ship.sideDefense * 5, jink: jink * 5 };
    }

    /* The facing (Stage 3): which of the target's sections faces the selected unit, from the same
       helper the TARGETING list's old "-PORT-" line used - and which Defence number the shot meets,
       the one the card lights up. */
    let SECTION_LABEL: Record<number, string> = { 1: 'FWD', 2: 'AFT', 3: 'PORT', 4: 'STBD', 31: 'P.FWD', 32: 'P.AFT', 41: 'S.FWD', 42: 'S.AFT', 0: 'PRI' };

    /* The four PROFILE arcs: forward profile from 330-30 and 150-210, side profile everywhere else -
       ⚠️ MIRROR of weaponManager.getShipDefenceFacingFromHeading, the bearing the hit chance reads
       the profile from. They pick the lit Defence number on EVERY non-base unit (user, 2026-11-19):
       an MCV's / HCV's FWD section spans 270-90, so a section-based light (the old rule) lit the
       forward number for a shot from 60° that meets the side profile. A bearing exactly on a
       boundary lights both, as before.
       They are also a fighter flight's four armour arcs - ⚠️ MIRROR of FighterFlight::getLocations
       (PHP), which puts every arc on location 0, so fillLocationsGUI sends a flight NO outerSections
       and getShipHittingSide always answered "nothing" (the card showed no Facing on a flight). The
       arc still picks the ARMOUR a hit meets (fighter.php getArmourBase), so the card names it as
       it names a ship's section (user, 2026-11-16). Listed in a ship's section order (FWD, AFT,
       PORT, STBD - getShipHittingSide sorts by location id) so a boundary reads the same way on
       both. ⚠️ OSAT::getLocations (PHP) is the SAME four arcs and profiles, all on location 0 too,
       so an OSAT also arrives with no outerSections and is named from this table (user, 2026-11-19). */
    let PROFILE_ARCS = [
        { label: 'FWD', min: 330, max: 30, fwd: true },
        { label: 'AFT', min: 150, max: 210, fwd: true },
        { label: 'PORT', min: 210, max: 330, fwd: false },
        { label: 'STBD', min: 30, max: 150, fwd: false }
    ];

    //The PROFILE_ARCS the selected unit sits in (two on a boundary); null when the bearing can't be read.
    function profileArcsAt(source: Ship, ship: Ship) {
        let bearing = readSafely(function () { return window.mathlib.getCompassHeadingOfShip(ship, source); }, null);
        let heading = readSafely(function () { return window.shipManager.getShipHeadingAngle(ship); }, null);
        if (bearing === null || heading === null) return null;
        return PROFILE_ARCS.filter(function (arc) {
            return window.mathlib.isInArc(bearing, window.mathlib.addToDirection(arc.min, heading), window.mathlib.addToDirection(arc.max, heading));
        });
    }

    function buildFlightFacing(source: Ship, ship: Ship) {
        let arcs = profileArcsAt(source, ship);
        if (!arcs || !arcs.length) return null;
        return {
            label: arcs.map(function (arc) { return arc.label; }).join(' / '),
            fwd: arcs.some(function (arc) { return arc.fwd; }),
            side: arcs.some(function (arc) { return !arc.fwd; })
        };
    }

    function buildFacing(source: Ship, ship: Ship) {
        if (ship.flight) return buildFlightFacing(source, ship);
        //An OSAT has only a Primary (see PROFILE_ARCS) - its armour arcs still pick the profile a shot meets.
        if (ship.osat && !(ship.outerSections && ship.outerSections.length)) return buildFlightFacing(source, ship);
        let sections = readSafely(function () { return window.weaponManager.getShipHittingSide(source, ship); }, null);
        if (!sections || !sections.length) return null;
        //An MCV / HCV lists one section once per arc it owns (FWD at 330-30 AND 30-90), so a shot on
        //that line read "FWD / FWD" - name each section once.
        let seen: number[] = [];
        let labels: string[] = [];
        sections.forEach(function (location: number) {
            if (seen.indexOf(location) >= 0) return;
            seen.push(location);
            labels.push(SECTION_LABEL[location] || 'OTHER');
        });
        //The lit number: a base meets its forward profile from every side (weaponManager.getShipDefenceValue);
        //anything else the profile of the arc the shot comes from.
        if (ship.base) return { label: labels.join(' / '), fwd: true, side: false };
        let arcs = profileArcsAt(source, ship) || [];
        return {
            label: labels.join(' / '),
            fwd: arcs.some(function (arc) { return arc.fwd; }),
            side: arcs.some(function (arc) { return !arc.fwd; })
        };
    }

    /* Enemy DEW in Initial Orders (D6, §11.1 R2.5): another player's EW for THIS turn is hidden until
       they commit, so getEWLeft answers with their whole pool as if it were all DEW. Unknown is
       "no row of theirs for this turn yet" - a committed unit always has at least its DEW row. */
    function isEwUnknown(ship: Ship) {
        if (window.gamedata.gamephase != 1 || window.gamedata.isMyShip(ship)) return false;
        let entries = ship.EW || [];
        for (let i in entries) {
            if (entries[i] && entries[i].turn == window.gamedata.turn) return false;
        }
        return true;
    }

    // ── EW rows ──────────────────────────────────────────────────────────────────
    // Icons are the user's EW art (§11.1 R2.0, 40x40 shown at 20px). Label colours are the ship
    // window's own map (window.EW_LABEL_COLORS, published by ShipWindowEw.js - one map, two readers).
    let EW_TYPE: Record<string, EwTypeInfo> = {
        /*'DEW': { label: 'DEW', icon: 'DEW', color: 'DEW' },*/
        'CCEW': { label: 'CCEW', icon: 'CCEW', color: 'CCEW', scope: 'self' },
        'BDEW': { label: 'BDEW', icon: 'BDEW', color: 'BDEW', scope: 'self' },
        //Round 8 (user, 2026-11-12): the icons moved in under "DEFENCE", and these three no longer fit -
        //a SHORT label on the row, the `full` name on hover and wherever else a name is spoken.
        'Detect Stealth': { label: 'Det. stealth', full: 'Detect stealth', icon: 'DetectSEW', color: 'Detect Stealth', scope: 'self' },
        'Detect Mines': { label: 'Det. mines', full: 'Detect mines', icon: 'MDEW', color: 'Detect Mines', scope: 'self' },
        'Support DEW': { label: 'Supp. DEW', full: 'Support DEW', icon: 'SDEW', color: 'SDEW' },
        'OEW': { label: 'OEW', icon: 'OEW', color: 'OEW', scope: 'target' },
        'DIST': { label: 'DIST', icon: 'DIST', color: 'DIST', scope: 'target' },
        'JAM': { label: 'Jamming', icon: 'JAM', color: 'JAM', scope: 'target' },
        'SOEW': { label: 'SOEW', icon: 'SOEW', color: 'SOEW', scope: 'target' },
        'SDEW': { label: 'SDEW', icon: 'SDEW', color: 'SDEW', scope: 'target' }
    };
    //DEW always first (§11 item 11), then the rest.
    let SELF_EW_ORDER = ['DEW', 'CCEW', 'BDEW', 'Detect Stealth', 'Detect Mines', 'Support DEW'];
    let TARGET_EW_ORDER = ['OEW', 'DIST', 'JAM', 'SOEW', 'SDEW'];

    /* One EW value, as the card prints it. Today's tooltip figures where it had one (OEW raw, DIST
       per third/quarter, BDEW x0.25); the ship window's getAmount for the rows the tooltip never
       printed (SDEW). `source` is the unit spending, `target` the unit it is spent on. */
    function ewValue(type: string, source: Ship, target?: Ship): number {
        switch (type) {
            /*case 'DEW': return ew.getDefensiveEW(source);*/
            case 'CCEW': return window.ew.getCCEW(source);
            case 'BDEW': return parseFloat((window.ew.getEWByType('BDEW', source) * 0.25).toFixed(2));
            case 'Detect Stealth': return window.ew.getEWByType('Detect Stealth', source);
            case 'Detect Mines': return window.ew.getDetectMEW(source);
            case 'Support DEW': return parseFloat(window.ew.getSupportedDEW(source).toFixed(2));
            case 'DIST':
                //Mindrider ships have less efficient ELINT abilities - DK 19.07.24.
                return window.ew.getOffensiveEW(source, target as Ship, "DIST") / (window.shipManager.hasSpecialAbility(source, "ConstrainedEW") ? 4 : 3);
            case 'SDEW':
                let sdew = window.ew.getOffensiveEW(source, target as Ship, 'SDEW');
                return window.shipManager.hasSpecialAbility(source, "ConstrainedEW") ? Math.round(sdew * 0.333 * 3) / 3 : sdew * 0.5;
            default:
                return window.ew.getOffensiveEW(source, target as Ship, type); // the targeted types always pass a target
        }
    }

    function ewRow(type: string, value: number): CardEwRow {
        return { type: type, value: value };
    }

    /* ── Stats a critical has changed (user request 2026-11-16) ─────────────────────────────────────
       Drawn in the critical orange (--fv-crit), as the system card does (SystemInfo critStats). The
       numbers already carry the effects - this only says WHICH ones a critical in force touched. Each
       list mirrors where its number comes from:
         Ini Mod  - BaseShip::getCommonIniModifiers: the C&C's crits (none on an OSAT), a flight's on its
                    first craft. Exact class names: the server's hasCritical matches no subclass (so the
                    one-turn comms crit is listed by name - the server counts it since 2026-11-16).
         Thrust   - movement.js getFullEngineThrust: the engines' output (their output crits and drains),
                    a tractor hold (swtargetheld) on any system; a Shadow's pilot pain (BioDrive output);
                    a flight's freethrust, less the EDF drain on its first craft (getEffectiveFreeThrust).
         Defence  - ProfileIncreased on the C&C, which BaseShip::stripForJson adds to the profiles sent.
         DEW      - ew.getScannerOutput: the scanners' output crits and drains, RestrictedEW /
                    tmpsensordown on the primary C&C, and a BSG hybrid's SensorLoss.
       Ships and bases; a flight has Ini and Thrust only. */
    let INI_CRITS = ['CommunicationsDisrupted', 'CommunicationsDisruptedOneTurn', 'ReducedIniativeOneTurn', 'ReducedIniative', 'swtargetheld', 'tmpinidown',
        'ShadowPilotPain', 'HangarOperations', 'LCVLaunchedThisTurn', 'EdfIniDrain', 'EMStormInitiative'];
    let FLIGHT_INI_CRITS = ['tmpinidown', 'LaunchedThisTurn', 'ReducedIniativeOneTurn', 'ReducedIniative', 'Uncontrolled',
        'EdfIniDrain', 'EMStormInitiative'];
    let ENGINE_CRIT = /^(Output(Halved|Reduced)\w*|EdfThrustDrain|ForcedOffline(OneTurn|ForTurns))$/;
    let SCANNER_CRIT = /^(Output(Halved|Reduced)\w*|EdfEwDrain|EMStormSensors|ForcedOffline(OneTurn|ForTurns))$/;

    function critStats(ship: Ship): CritStats {
        let criticals = window.shipManager.criticals;
        let inForce = function (system: ShipSystem | null | undefined) { return system ? criticals.getAllCriticals(system) : []; };
        let hasAny = function (system: ShipSystem | null | undefined, classes: string[]) { // no sample craft / no C&C: inForce gives []
            return inForce(system).some(function (crit: CriticalEntry) { return classes.indexOf(crit.phpclass) !== -1; });
        };
        let matches = function (system: ShipSystem, pattern: RegExp) {
            return inForce(system).some(function (crit: CriticalEntry) { return pattern.test(crit.phpclass); });
        };
        let stats: CritStats = { ini: false, thrust: false, defence: false, dew: false };

        if (ship.flight) {
            let sample = criticals.getSampleCraft(ship);
            stats.ini = hasAny(sample, FLIGHT_INI_CRITS);
            stats.thrust = hasAny(sample, ['EdfThrustDrain']);
            return stats;
        }

        let cnc = window.shipManager.systems.getSystemByName(ship, 'cnC');
        stats.ini = !ship.osat && hasAny(cnc, INI_CRITS);
        stats.defence = hasAny(cnc, ['ProfileIncreased']);
        stats.thrust = hasAny(cnc, ['ShadowPilotPain']);
        stats.dew = hasAny(window.shipManager.getPrimaryCnC(ship), ['RestrictedEW', 'tmpsensordown'])
            || hasAny(window.shipManager.systems.getSystemByName(ship, 'BSGHybrid'), ['SensorLoss']);
        for (const system of valuesOf(ship.systems)) {
            if (!system) continue;
            if ((system.name == 'engine' || system.outputType === 'thrust') && matches(system, ENGINE_CRIT)) stats.thrust = true;
            if (hasAny(system, ['swtargetheld'])) stats.thrust = true;
            if (system.outputType === 'EW' && matches(system, SCANNER_CRIT)) stats.dew = true;
        }
        return stats;
    }

    /* §4.1-§4.2 with §11 / §11.1. Plain data, no DOM. `selectedShip` may be null. */
    function buildModel(ship: Ship, selectedShip: Ship): CardModel {
        let terrain = window.gamedata.isTerrain(ship.shipSizeClass, ship.userid);
        let kind = terrain ? 'terrain' : (ship.mine ? 'mine' : (ship.flight ? 'flight' : (ship.base ? 'base' : 'ship')));
        let own = window.gamedata.isMyShip(ship);
        let team = window.gamedata.isMyorMyTeamShip(ship);
        //The unit the "From" section measures from. Not the card's own unit.
        let source = (selectedShip && selectedShip !== ship) ? selectedShip : null;

        let movement = readSafely(function () { return buildMovement(ship); }, null);
        let defence = readSafely(function () { return buildDefence(ship); }, null);
        let ini = (kind === 'mine') ? null : readSafely(function () { return buildIni(ship); }, null);
        //the stats a critical in force has changed, drawn in the crit orange (critStats)
        let critHit: Partial<CritStats> = (kind === 'mine' || kind === 'terrain') ? {} : readSafely(function () { return critStats(ship); }, {});

        let model: CardModel = {
            ship: ship,
            kind: kind,
            own: own,
            team: team,
            phase: window.gamedata.gamephase,
            identity: buildIdentity(ship),
            //hull: buildHull(ship),   //D4 RULED NO (plan §11 item 9) - see buildHull; restore with renderHull
            chips: readSafely(function () { return buildChips(ship, movement); }, []),
            movement: movement,
            defence: defence,
            ini: ini,
            cells: [],
            rel: null,
            ew: null,
            fire: null,
            fireAfterMovement: false,
            sections: []
            //footer: Ini base / mod moved to the Movement section's heading (round 5) - see sections[].ini
        };

        // ── From ‹selected› ──
        if (source) {
            let rel: CardRel = {
                source: source,
                sourceName: source.name,
                sourceColor: getNameColor(source),
                range: readSafely(function () { return window.mathlib.getDistanceBetweenShipsInHex(source, ship); }, null),
                facing: (kind === 'mine' || terrain) ? null : buildFacing(source, ship),
                rows: []
            };
            //OEW: the old line's condition, mine and ship branches alike
            if (!own && ship.flight !== true && source.flight !== true) {
                let oew = readSafely(function () { return ewValue('OEW', source, ship); }, 0);
                //User 2026-11-18: no 0 rows (Initial Orders' steppers bring OEW / DIST back to allocate)
                if (oew > 0) rel.rows.push(ewRow('OEW', oew));
            }
            if (kind !== 'mine' && ship.flight !== true && window.shipManager.isElint(source)) {
                let dist = readSafely(function () { return ewValue('DIST', source, ship); }, 0);
                if (dist > 0) rel.rows.push(ewRow('DIST', dist));
            }
            model.rel = rel;
        }

        // ── Cells ──
        let defenceCell = defence ? {
            key: 'defence', label: 'Defence (F-S)',
            fwd: defence.fwd, side: defence.side,
            baseFwd: defence.baseFwd, baseSide: defence.baseSide,
            hot: (model.rel && model.rel.facing) ? model.rel.facing : null,
            crit: !!critHit.defence,
            jink: defence.jink > 0,
            title: 'Defence fwd ' + defence.fwd + '% (base ' + defence.baseFwd + '), side ' + defence.side + '% (base ' + defence.baseSide + ')'
                + (defence.jink > 0 ? ' - lowered ' + defence.jink + ' by jinking' : '')
                + (critHit.defence ? ' - profile raised by a critical' : '')
        } : { key: 'defence', label: 'Defence', value: '—' };

        let unknownEw = (kind === 'ship' || kind === 'base') && isEwUnknown(ship);
        let dewValue = (kind === 'ship' || kind === 'base') ? readSafely(function () { return window.ew.getDefensiveEW(ship); }, null) : null;
        let dewCell: CardCell = {
            key: 'dew', label: 'DEW',
            value: dewValue === null ? '—' : (unknownEw ? '≤ ' + fmt(dewValue) : fmt(dewValue)),
            crit: !!critHit.dew,
            title: (unknownEw ? 'Not committed yet: at most ' + fmt(dewValue) : 'Defensive EW')
                + (critHit.dew ? ' - sensors reduced by a critical' : '')
        };
        /* Round 3 (user, 2026-11-10, after Stages 2-7): Ini and Speed moved into the Movement section
           on every card, own and enemy alike, so the cells are the two COMBAT numbers - and the card
           could narrow. Terrain has no Movement section (no initiative), so its speed stays a cell. */
        if (kind === 'mine') {
            model.cells.push(defenceCell);
            if (team) model.cells.push({ key: 'sig', label: 'Signature', value: String(ship.signature) });
        } else if (kind === 'terrain') {
            model.cells.push(defenceCell, { key: 'speed', label: 'Speed', value: movement ? String(movement.speed) : '—' });
        } else if (kind === 'flight') {
            let armour = readSafely(function () { return window.shipManager.systems.getFlightArmour(ship); }, null);
            model.cells.push(defenceCell, {
                key: 'armor', label: 'Armor',
                value: armour ? String(armour).split(' / ').join('·') : '—',
                title: armour ? 'Armour (fwd / side / aft): ' + armour : ''
            });
        } else {
            model.cells.push(defenceCell, dewCell);
        }

        // ── EW ── Every phase, your own unit's too. (It used to be left off while your own ship was
        // plotting; user 2026-11-18: the Movement card should show the same EW section as Firing does.
        // Read-only there - EW is set in Initial Orders, so the menu carries no steppers.)
        if (kind === 'ship' || kind === 'base') {
            let rows: CardEwRow[] = [];
            if (own) {
                //the old DEW/CCEW line, Support DEW, Detect Mines, and ELINT's Detect Stealth / Blanket DEW
                /*var dewRow = ewRow('DEW', dewValue);
                dewRow.crit = !!critHit.dew; //the same number as the DEW cell, so the same colour
                rows.push(dewRow);*/
                rows.push(ewRow('CCEW', readSafely(function () { return ewValue('CCEW', ship); }, 0)));
                if (window.shipManager.isElint(ship)) {
                    rows.push(ewRow('BDEW', readSafely(function () { return ewValue('BDEW', ship); }, 0)));
                    if (window.gamedata.isStealthPresent) rows.push(ewRow('Detect Stealth', readSafely(function () { return ewValue('Detect Stealth', ship); }, 0)));
                }
                let mdew = readSafely(function () { return ewValue('Detect Mines', ship); }, 0);
                if (mdew > 0) rows.push(ewRow('Detect Mines', mdew));
                let support = readSafely(function () { return ewValue('Support DEW', ship); }, 0);
                if (support > 0) rows.push(ewRow('Support DEW', support));
            } else {
                //Anyone else's: only what is actually allocated - the DEW is in its cell already
                ['CCEW', 'BDEW', 'Detect Stealth', 'Detect Mines', 'Support DEW'].forEach(function (type) {
                    let value = readSafely(function () { return ewValue(type, ship); }, 0);
                    if (value > 0) rows.push(ewRow(type, value));
                });
            }
            //User 2026-11-18: a 0 row is not shown, own unit's too. In Initial Orders a type you can
            //still allocate comes back with its steppers (findOrMakeEwRow).
            rows = rows.filter(function (row) { return row.value > 0; });
            //Round 12 (user, 2026-11-16): your own unit's EW section folds. User 2026-11-18: anyone
            //else's too, and it holds only the unit's OWN EW (OEW / DIST spent on it are in From).
            if (rows.length) model.ew = { own: own, rows: rows };
        }

        // ── Own unit: fire orders ──
        if (own && kind !== 'mine' && kind !== 'terrain' && (window.gamedata.gamephase == 3 || window.gamedata.gamephase == 5)) {
            model.fire = readSafely(function () { return buildFireOrders(ship); }, null);
        }

        /* ── Movement, on EVERY ship, base and flight - own or not (round 3, user 2026-11-10: "it's
           important info"). Four rows of two: Speed + Ini, Thrust + Accel, Turn cost + Turn delay,
           Pivot + Roll (a flight: Pivot + Combat pivot). The rates are in the titles. It sits below
           Electronic warfare in every phase (user 2026-11-18; while your own ship was plotting it used
           to come straight after the cells).
           Round 4 (user, 2026-11-10): Speed before Ini, and the order in the brackets is the bare
           movement-order number - `−20 (1)`, not `(1st)` - as the Order of Battle and the picker print it. */
        if (movement && (kind === 'ship' || kind === 'base' || kind === 'flight')) {
            let iniValue = (ini && ini.order) ? '(' + ini.order + ') ' + signed(ini.total) : '—';
            //Round 5 (user, 2026-11-10): Thrust and Speed swapped - Thrust + Ini, then Speed + Accel.
            //Round 6 (user, 2026-11-12): the Ini base / mod pair is the FIRST row (it was the footer's,
            //then chips in a MOVEMENT heading - the heading is gone), Ini mod above the Initiative it adds to.
            //Upstream 2026-12-02: Speed + Accel first, then Thrust + Initiative; the Ini base / mod pair
            //moved to the END of the section.
            let spec: CardSpecItem[] = [];
            spec.push(
                { label: 'Speed', value: movement.speed },
                { label: 'Accel', value: movement.accel, title: 'Acceleration cost' },
                { label: 'Thrust', value: movement.thrustLeft + '/' + movement.thrustFull, crit: !!critHit.thrust,
                    title: 'Thrust remaining / full' + (critHit.thrust ? ' - reduced by a critical' : '') },
                { label: 'Initiative', value: iniValue, title: (ini && ini.order) ? 'Initiative ' + ini.total + ', order ' + ini.order : 'No initiative order' },
                //User 2026-11-19: each led by its base rate in dim brackets - `(0.66) 4`.
                { label: 'Turn Cost', value: movement.turnCost, base: movement.turnRate, title: 'Turn cost ' + movement.turnCost + ' (rate ' + movement.turnRate + ')' },
                { label: 'Turn Delay', value: movement.turnDelay, base: movement.turnDelayRate, title: 'Turn delay ' + movement.turnDelay + ' (rate ' + movement.turnDelayRate + ')' },
                { label: 'Pivot', value: movement.pivot, title: 'Pivot cost' }
            );
            spec.push(ship.flight
                ? { label: 'Combat Pivot', value: movement.combatPivot, title: 'Combat pivot cost' }
                : { label: 'Roll', value: movement.roll, title: 'Roll cost' });

            if (ini) {
                spec.push({ label: 'Ini Base', value: signed(ini.base), title: 'Initiative base ' + ini.base },
                    { label: 'Ini Mod', value: signed(ini.mod), crit: !!critHit.ini,
                        title: 'Initiative modifier ' + ini.mod + (critHit.ini ? ' - includes critical effects' : '') });
            }
            //No heading (round 6, user 2026-11-12) - the rows say what they are. Round 12 (user,
            //2026-11-16): the section FOLDS (open by default in every phase since 2026-12-07), and a folded
            //section needs something to say what it is and to open it again - so the heading is
            //back, as the fold button, as on Electronic warfare and Fire orders.
            model.sections.push({ key: 'move', title: 'Movement', fold: 'move', spec: spec });
        }
        //Round 12 (user, 2026-11-16): in the Firing phase your unit's Fire orders sit under Movement;
        //round 13 (user, 2026-11-16): in Pre-Firing too - so wherever Fire orders show at all.
        model.fireAfterMovement = window.gamedata.gamephase == 3 || window.gamedata.gamephase == 5;

        return model;
    }

    /* Own unit, Pre-Firing / Firing (§4.2): where its guns are pointed this turn, one row per target.
       Your own orders only. Interception is not a target. */
    function buildFireOrders(ship: Ship) {
        let byTarget: CardFireTarget[] = [];
        window.weaponManager.getAllFireOrders(ship).forEach(function (fire: FireOrder) {
            if (!fire || fire.turn != window.gamedata.turn) return;
            if (String(fire.type || '').toLowerCase().indexOf('intercept') !== -1) return;
            let key = (fire.targetid != null && fire.targetid != -1) ? 'ship' + fire.targetid : 'hex';
            let entry: CardFireTarget | null = null;
            for (let i = 0; i < byTarget.length; i++) {
                if ((byTarget[i] as CardFireTarget).key === key) { entry = byTarget[i] as CardFireTarget; break; } // i < length
            }
            if (!entry) {
                let target = key === 'hex' ? null : window.gamedata.getShip(fire.targetid);
                entry = { key: key, name: target ? target.name : 'Hex', color: target ? getNameColor(target) : null, count: 0 };
                byTarget.push(entry);
            }
            entry.count++;
        });
        return { targets: byTarget };
    }

    /* The hull strip (§4.1). D4 RULED NO (plan §11 item 9, user 2026-11-09): BUILT, and left out of
       the model and the renderer in case that ruling is revisited. Restore = uncomment the `hull:`
       line in buildModel and the renderHull call in renderBody. Fighter pips went with it (they are
       a health bar too); a flight's "4 of 6" stays in the header. */
    let HULL_ORDER = [1, 31, 41, 3, 4, 32, 42, 2, 0];
    function buildHull(ship: Ship) {
        if (ship.flight || ship.mine || window.gamedata.isTerrain(ship.shipSizeClass, ship.userid)) return null;
        let bars: CardHullBar[] = [];
        HULL_ORDER.forEach(function (location) {
            let structure = readSafely(function () { return window.shipManager.systems.getStructureSystem(ship, location); }, null);
            if (!structure || !structure.maxhealth) return;
            let left = structure.maxhealth - readSafely(function () { return window.damageManager.getDamage(ship, structure); }, 0);
            bars.push({ label: SECTION_LABEL[location] as string, left: Math.max(0, left), max: structure.maxhealth });
        });
        return bars.length ? bars : null;
    }

    // =========================================================================
    //  Rendering
    // =========================================================================

    function ewColor(colorKey: string) {
        let map = (window as Any).EW_LABEL_COLORS;
        return (map && map[colorKey]) || 'var(--fv-text-accent)';
    }

    function iconUrl(name: string) {
        let path = 'img/' + name + '.png';
        return (window.AssetManager && typeof window.AssetManager.getSmartImagePath === 'function')
            ? window.AssetManager.getSmartImagePath(path) : path;
    }

    //An <img> that falls back to the plain PNG when the WebP twin is not on the server yet.
    function iconImg(this: unknown, name: string, className: string) {
        let fallback = 'img/' + name + '.png';
        return window.jQuery('<img alt="">').addClass(className).attr('src', iconUrl(name))
            .on('error', function (this: HTMLElement) {
                if (this.getAttribute('src') !== fallback) this.setAttribute('src', fallback);
            });
    }

    function renderHead(this: ShipTooltip, model: CardModel) {
        let head = this.element.find('.namecontainer');
        let identity = model.identity;

        //Art, one row high (round 3). ⚠️ Never a masked mine's: its silhouette names the type (trap 12).
        let art;
        if (identity.art && window.AssetManager) {
            art = window.jQuery('<img class="fv-shipcard__art" alt="">')
                .attr('src', window.AssetManager.getSmartImagePath(identity.art))
                .on('error', function (this: HTMLElement) {
                    window.jQuery(this).replaceWith('<span class="fv-shipcard__art fv-shipcard__art--generic"></span>');
                });
        } else {
            art = window.jQuery('<span class="fv-shipcard__art fv-shipcard__art--generic"></span>');
        }
        /* Round 5 (user, 2026-11-10): no art on the PINNED card (the one a click opens - it has a
           menu); the hover peek keeps it, to the RIGHT of the name (appended after `who` below).
           The pinned card's art, as it was, left of the name: */
        //if (this.menu) head.append(art);

        let who = window.jQuery('<div class="fv-shipcard__who"></div>');
        //`name value <allegiance>`: tactical.css paints .mine/.ally/.enemy/.terrain .name for a
        //2-team participant; getNameStyle's inline colour paints observers and 3+ teams (trap 11).
        who.append(window.jQuery('<span class="name value ' + identity.allyClass + '"' + identity.nameStyle + '></span>')
            .text(identity.name).attr('title', identity.name));
        if (identity.sub) {
            who.append(window.jQuery('<span class="fv-shipcard__sub"></span>').addClass('fv-shipcard__sub--' + identity.subKind)
                .text(identity.sub).attr('title', identity.subTitle));
        }
        head.append(who);
        if (!this.menu) head.append(art);

        //The rail and the border, from the same two-arm gate as the name (§11 item 3).
        (this.element[0] as HTMLElement).style.setProperty('--tt-rail', identity.rail); // the root, always there
    }

    function cellElement(cell: CardCell) {
        let element = window.jQuery('<div class="fv-shipcard__cell"></div>').attr('data-cell', cell.key);
        if (cell.title) element.attr('title', cell.title);
        element.append(window.jQuery('<div class="fv-shipcard__cl"></div>').text(cell.label));
        //a critical changed it: the value in the crit orange (critStats; shipTooltip.css .fv-shipcard__cv--crit)
        let value = window.jQuery('<div class="fv-shipcard__cv"></div>').toggleClass('fv-shipcard__cv--crit', !!cell.crit);
        //jinking lowered it: the Jinking chip's colour (shipTooltip.css .fv-shipcard__cv--jink)
        if (cell.jink) value.addClass('fv-shipcard__cv--jink');
        if (cell.key === 'defence' && cell.fwd !== undefined) {
            //F · S, the number on the facing side bright (Stage 3) - both on a boundary
            let hot = cell.hot;
            //User 2026-11-18: each followed by its base profile (before EW) in brackets - `25 (50)`.
            //Decimal profiles (Mindrider Constrained EW, BDEW's x0.25: `63.75`) do not fit the half
            //cell that way (measured 141px in 114px): the grid then widens this column into the DEW
            //one (renderBody's fv-shipcard__cells--widedef, user 2026-12-12; was a second line).
            let hasBase = cell.baseFwd !== undefined && cell.baseSide !== undefined;
            let base = function (n: number | undefined) { return window.jQuery('<span class="fv-shipcard__defb"></span>').text('(' + fmt(n) + ')'); };
            value.append(window.jQuery('<span class="fv-shipcard__def"></span>').toggleClass('fv-shipcard__def--hot', !!(hot && hot.fwd)).text(fmt(cell.fwd)));
            if (hasBase) value.append(base(cell.baseFwd));
            value.append(window.jQuery('<span class="fv-shipcard__sep"></span>').text('·'));
            value.append(window.jQuery('<span class="fv-shipcard__def"></span>').toggleClass('fv-shipcard__def--hot', !!(hot && hot.side)).text(fmt(cell.side)));
            if (hasBase) value.append(base(cell.baseSide));
            if (hot) value.addClass('fv-shipcard__cv--facing');
        } else {
            value.text(cell.value as string); // every other cell carries a value
            if (cell.dim) value.append(window.jQuery('<i></i>').text(' ' + cell.dim));
        }
        element.append(value);
        return element;
    }

    /* `foldKey` (round 12): the heading becomes a button that folds the section away to its heading
       line - the state is folds()[foldKey], shared by every card for the rest of the phase. The click
       is delegated from the card (bindFoldToggle), so it survives every re-render. */
    function sectionElement(key: string, title?: string | null, foldKey?: string) {
        let section = window.jQuery('<div class="fv-shipcard__sec"></div>').addClass('fv-shipcard__sec--' + key);
        if (title && foldKey) {
            let button = window.jQuery('<button type="button" class="fv-shipcard__fold"></button>')
                .append('<span class="fv-shipcard__chev"></span>')
                .append(window.jQuery('<span class="fv-shipcard__foldt"></span>').text(title));
            section.attr('data-fold', foldKey).append(window.jQuery('<div class="fv-shipcard__mh"></div>').append(button));
            applyFold(section, !!folds()[foldKey]);
        } else if (title) {
            section.append(window.jQuery('<div class="fv-shipcard__mh"></div>').append(window.jQuery('<span></span>').text(title)));
        }
        return section;
    }

    /* `section` is a body section (its button inside `.fv-shipcard__mh`) or the INCOMING heading
       (`.tt-head`, its button a direct child). The heading takes its own class, tt-head--folded:
       `fv-shipcard__sec--folded` hides every child but `.fv-shipcard__mh`, which would hide the
       button itself; shipTooltip.css hides the `.incoming` list beside a folded heading instead. */
    function applyFold(section: JQuery<HTMLElement>, folded?: boolean) {
        let isHead = section.hasClass('tt-head');
        let button = isHead
            ? section.children('.fv-shipcard__fold')
            : section.children('.fv-shipcard__mh').children('.fv-shipcard__fold');
        let title = button.children('.fv-shipcard__foldt').text();
        section.toggleClass(isHead ? 'tt-head--folded' : 'fv-shipcard__sec--folded', folded);
        button.attr('aria-expanded', folded ? 'false' : 'true')
            .attr('title', (folded ? 'Show ' : 'Hide ') + title.toLowerCase());
    }

    function bindFoldToggle(this: ShipTooltip) {
        let self = this;
        this.cardElement.on('click', '.fv-shipcard__fold', function (this: HTMLElement, e: JQuery.TriggeredEvent) {
            e.preventDefault();
            e.stopPropagation();
            let section = window.jQuery(this).closest('.fv-shipcard__sec, .tt-head');
            let key = section.attr('data-fold');
            if (!key) return;
            let state = folds();
            state[key] = !state[key];
            applyFold(section, state[key]);
            afterResize.call(self);
        });
    }

    /* The card changed size under the player (a fold, the panel in or out): re-measure the EW indent
       (an opened EW section has rows to measure again) and stay on screen the way update() does - a
       docked card re-derives its place, any other only moves if it now hangs off an edge. */
    function afterResize(this: ShipTooltip) {
        alignEwRows.call(this);
        alignSide(this.element[0]);
        if (this.dock) this.place(); else this.keepInView();
    }

    function specElement(items: CardSpecItem[]) {
        let spec = window.jQuery('<div class="fv-shipcard__spec"></div>');
        items.forEach(function (item) {
            let line = window.jQuery('<div></div>');
            if (item.title) line.attr('title', item.title);
            let label = window.jQuery('<span></span>').text(item.label);
            if (item.color) label.css('color', item.color);
            let value = window.jQuery('<b></b>').toggleClass('fv-shipcard__crit', !!item.crit) //critStats
                .text(item.value === undefined || item.value === null ? '—' : String(item.value));
            //a base rate in dim brackets to the LEFT of the value (Turn Cost / Turn Delay); --based
            //lets the brackets give way first in a tight cell, never the value itself
            if (item.base !== undefined && item.base !== null) {
                value.addClass('fv-shipcard__based')
                    .prepend(window.jQuery('<span class="fv-shipcard__specb"></span>').text('(' + fmt(item.base) + ')'));
            }
            line.append(label, value);
            spec.append(line);
        });
        return spec;
    }

    /* One EW row: icon, label, then the [24px][32px value][24px] block every row ends in, so the
       values form one column whether or not a row has steppers (§11 item 11). The −/+ slots are
       filled by renderActions when the menu offers them. */
    function ewRowElement(row: CardEwRow) {
        let type = EW_TYPE[row.type] || { label: row.type, icon: 'DEW', color: row.type };
        let element = window.jQuery('<div class="fv-shipcard__ewr"></div>').attr('data-ew', row.type);
        //One colour per row (round 3, user 2026-11-10): the label AND its −/+ buttons wear it.
        firstElement(element).style.setProperty('--ew-color', ewColor(type.color));
        element.append(iconImg(type.icon, 'fv-shipcard__ewi'));
        element.append(window.jQuery('<span class="fv-shipcard__ewl"></span>').text(type.label).attr('title', type.full || type.label));
        element.append(window.jQuery('<span class="fv-shipcard__vb"></span>')
            .append('<span class="fv-shipcard__sp fv-shipcard__sp--remove"></span>')
            .append(window.jQuery('<span class="fv-shipcard__sv"></span>').toggleClass('fv-shipcard__sv--crit', !!row.crit).text(fmt(row.value)))
            .append('<span class="fv-shipcard__sp fv-shipcard__sp--add"></span>'));
        return element;
    }

    function renderBody(this: ShipTooltip, model: CardModel) {
        let body = this.element.find('.fv-shipcard__body').empty();

        //renderHull.call(this, body, model.hull);   //D4 RULED NO - see buildHull

        if (model.chips.length) {
            let chips = window.jQuery('<div class="fv-shipcard__chips"></div>');
            model.chips.forEach(function (entry) {
                let element = window.jQuery('<span class="fv-shipcard__chip"></span>')
                    .addClass('fv-shipcard__chip--' + entry.family).text(entry.text);
                if (entry.title) element.attr('title', entry.title);
                if (entry.color) element.css('color', entry.color);
                chips.append(element);
            });
            body.append(chips);
        }

        /* Round 6 (user, 2026-11-12): "From ‹selected›" and Range / Facing sit ABOVE the cells - the
           facing is what lights one of the Defence numbers. User 2026-11-18: the EW the selected unit
           spends on this one (OEW, DIST) is the From section's last rows (`.fv-shipcard__relew`), so
           Electronic warfare below holds only this unit's own EW. */
        if (model.rel) {
            let rel = sectionElement('rel', null);
            let heading = window.jQuery('<div class="fv-shipcard__mh"></div>');
            heading.append(window.jQuery('<span></span>').text('From ')
                .append(window.jQuery('<span class="fv-shipcard__from"></span>').text(model.rel.sourceName).css('color', model.rel.sourceColor)));
            rel.append(heading);
            let spec: CardSpecItem[] = [{ label: 'Range', value: model.rel.range === null ? '—' : model.rel.range }];
            //Facing starts where Movement's second column does (round 5), so a boundary reads
            //"FWD/PORT" - without the spaces - to fit the half-width column.
            if (model.rel.facing) spec.push({ label: 'Facing', value: model.rel.facing.label.split(' / ').join('/'), title: 'The section that faces ' + model.rel.sourceName });
            rel.append(specElement(spec));
            if (model.rel.rows.length) {
                let relEw = window.jQuery('<div class="fv-shipcard__relew"></div>');
                model.rel.rows.forEach(function (row) { relEw.append(ewRowElement(row)); });
                rel.append(relEw);
            }
            body.append(rel);
        }

        if (model.cells.length) {
            //A decimal profile (`63.75 (65) · 63.75 (65)`) widens the Defence column into its neighbour
            //(shipTooltip.css .fv-shipcard__cells--widedef) instead of wrapping its brackets.
            let wideDefence = model.cells.some(function (cell) {
                return cell.key === 'defence' && cell.fwd !== undefined
                    && (Math.round(cell.fwd) !== cell.fwd || Math.round(cell.side as number) !== cell.side);
            });
            let cells = window.jQuery('<div class="fv-shipcard__cells"></div>')
                .addClass('fv-shipcard__cells--n' + model.cells.length)
                .toggleClass('fv-shipcard__cells--widedef', wideDefence);
            model.cells.forEach(function (cell) { cells.append(cellElement(cell)); });
            body.append(cells);
        }

        let renderSections = function () {
            model.sections.forEach(function (section) {
                body.append(sectionElement(section.key, section.title, section.fold).append(specElement(section.spec)));
            });
        };

        if (model.ew) {
            //Folds on every card (user 2026-11-18), open by default.
            let ewSection = sectionElement('ew', 'Electronic warfare', 'ew');
            model.ew.rows.forEach(function (row) { ewSection.append(ewRowElement(row)); });
            body.append(ewSection);
        }

        //Fire orders: after Movement in Pre-Firing and Firing (rounds 12-13), otherwise after EW.
        if (!model.fireAfterMovement) renderFire(body, model);
        renderSections();
        if (model.fireAfterMovement) renderFire(body, model);
    }

    function renderFire(body: JQuery<HTMLElement>, model: CardModel) {
        //Folds (round 13, user 2026-11-16), open by default - folds().fire. User 2026-12-07: no
        //section at all while there are no orders (like an empty EW section), never a 'None yet' line.
        if (model.fire && model.fire.targets.length) {
            let fire = sectionElement('fire', 'Fire orders', 'fire');
            model.fire.targets.forEach(function (target) {
                let line = window.jQuery('<div class="fv-shipcard__order"></div>');
                line.append(window.jQuery('<span class="fv-shipcard__ordername"></span>').text(target.name).css('color', target.color || ''));
                line.append(window.jQuery('<b></b>').text('×' + target.count));
                fire.append(line);
            });
            body.append(fire);
        }
    }

    /* The footer holds the Ship details button alone now (renderActions puts it there), full width.
       The peek has no button, so its footer is empty and takes no room (`:empty` in the CSS). */
    function renderFoot(this: ShipTooltip, model: CardModel) {
        this.element.find('.fv-shipcard__foot').empty();
    }

    /* Kept for the day D4 is revisited (see buildHull). The ship window's fill colours; length
       carries the information. */
    function renderHull(body: JQuery<HTMLElement>, hull?: CardHullBar[] | null) {
        if (!hull) return;
        let strip = window.jQuery('<div class="fv-shipcard__hull"></div>');
        hull.forEach(function (bar) {
            let pct = bar.max ? Math.round(bar.left / bar.max * 100) : 0;
            strip.append(window.jQuery('<div class="fv-shipcard__hullbar"></div>').attr('title', bar.label + ' ' + bar.left + ' / ' + bar.max)
                .append(window.jQuery('<span class="fv-shipcard__hulll"></span>').text(bar.label))
                .append(window.jQuery('<span class="fv-shipcard__hullt"></span>').append(window.jQuery('<span class="fv-shipcard__hullf"></span>').css('width', pct + '%'))));
        });
        body.append(strip);
    }
    void renderHull; void buildHull; //deliberately unreferenced - see buildHull

    // =========================================================================
    //  Actions (plan §5)
    // =========================================================================

    /* The menu's visible buttons, each to its slot:
         - `group` + `role` (the nine EW pairs): a −/+ stepper in that type's EW row, in the "From"
           section for an EW type spent ON this unit, in the EW section for one it spends on itself.
           A row the model did not carry is made here. If only one half passed its conditions, the
           other is drawn DISABLED so the row keeps its shape.
         - `kind: 'primary'` (Target weapons): the full-width button under TARGETING - only while
           a row there says a selected weapon can be aimed at this unit (targetableCount).
         - `kind: 'hex'` (Target hex): the same full-width button, under the Target button(s),
           whenever its own conditions pass.
         - `kind: 'clear'` (Remove All EW): "Clear all EW", at the foot of the EW section.
         - `kind: 'footer'` (Ship details): the footer button.
         - everything else: a captioned tile in the ORDERS panel beside the card (round 12) - or,
           on the card inside the picker's sheet, under an Orders heading in the card as before.
       Every button is bound by the menu's own bindAction, so click, right-click max and the 500ms
       long press behave exactly as they did. ⚠️ The menu's conditions are not touched: which
       buttons exist is getVisibleButtons - renderTo's own filter. */
    function renderActions(this: ShipTooltip) {
        let self = this;
        let menu = this.menu as ShipTooltipMenu; // the action renderers run on a pinned card only
        menu.shipTooltip = this;

        let visible = menu.getVisibleButtons();

        let buttonsSlot = this.element.find('.buttons').empty();
        let primarySlot = this.element.find('.fv-shipcard__primary').empty();
        let foot = this.element.find('.fv-shipcard__foot');
        foot.find('.fv-shipcard__btn').remove();

        let menuElement = window.jQuery(window.ShipTooltipMenu.template);
        let tiles = menuElement.find('.action-buttons');
        let steppers: Record<string, StepperHalves> = {};
        let tileCount = 0;
        let hexButtons: MenuButton[] = [];

        visible.forEach(function (buttonData: MenuButton) {
            if (buttonData.group && buttonData.role) {
                steppers[buttonData.group] = steppers[buttonData.group] || {};
                (steppers[buttonData.group] as StepperHalves)[buttonData.role] = buttonData; // set on the line above
            } else if (buttonData.kind === 'hex') {
                hexButtons.push(buttonData); //placed after the loop, under every Target button
            } else if (buttonData.kind === 'primary') {
                //User, 2026-11-16: no Target button while none of the selected weapons can be aimed at
                //this unit - every TARGETING row says why not (Not in arc, Not in range, …) instead.
                let targetable = targetableCount.call(self);
                if (targetable > 0) primarySlot.append(primaryButton.call(self, buttonData, targetable));
            } else if (buttonData.kind === 'clear') {
                clearButtonSlot.call(self).append(clearButton.call(self, buttonData));
            } else if (buttonData.kind === 'footer') {
                foot.prepend(footerButton.call(self, buttonData));
            } else {
                tiles.append(tileButton.call(self, buttonData, menuElement));
                tileCount++;
            }
        });

        //User, 2026-12-08: Target Hex sits full-width under the Target button(s), not in the ORDERS
        //panel - hex targeting was two clicks more than it had been. Shown whenever its own conditions
        //pass (a hex-targeted weapon is selected); targetableCount does not apply, a hex is never out
        //of arc the way a unit is.
        hexButtons.forEach(function (buttonData) {
            primarySlot.append(primaryButton.call(self, buttonData, 0).addClass('fv-shipcard__fire--hex'));
        });

        Object.keys(steppers).forEach(function (group) {
            let row = findOrMakeEwRow.call(self, group);
            if (row) attachStepper.call(self, row, group, steppers[group] as StepperHalves); // a key of steppers
        });

        greyUnavailableEwRows.call(this, steppers);

        window.jQuery(".info", menuElement).html(menu.currentInfo);
        if (this.sideElement) {
            //Round 12: the tiles live in the ORDERS panel beside the card (its head band says
            //"Orders"), and with no tile there is no panel at all - not even its toggle.
            if (tileCount > 0) buttonsSlot.append(menuElement);
            setSide.call(this, tileCount);
        } else if (tileCount > 0) {
            menuElement.prepend(window.jQuery('<div class="fv-shipcard__mh"></div>').append(window.jQuery('<span></span>').text('Orders')));
            buttonsSlot.append(menuElement);
        } else if (menu.currentInfo) {
            buttonsSlot.append(menuElement);
        }
    }

    /* The ORDERS panel (round 12, user 2026-11-16): beside the card, a column of the tiles, with a
       small in / out toggle in its head band - IN (folded to its tab) by default since round 13, and
       the choice kept for the rest of the phase (folds().side). Folded, only the toggle shows, a tab on the card's edge. Drawn
       only while the menu offers a tile. Round 13: it hangs from the rule under the card's head
       band (shipTooltip.css), not beside the head band. */
    function setSide(this: ShipTooltip, tileCount: number) {
        let has = tileCount > 0;
        let folded = has && !!folds().side;
        this.element.toggleClass('fv-shipcard--has-side', has).toggleClass('fv-shipcard--side-folded', folded);
        let label = (folded ? 'Show orders' : 'Hide orders') + (has ? ' (' + tileCount + ')' : '');
        (this.sideElement as JQuery<HTMLElement>).find('.fv-shipcard__sidetoggle') // called only when the panel exists
            .attr({ 'aria-expanded': folded ? 'false' : 'true', 'aria-label': label, title: label });
    }

    function bindSideToggle(this: ShipTooltip) {
        let self = this;
        (this.sideElement as JQuery<HTMLElement>).find('.fv-shipcard__sidetoggle').on('click', function (e: JQuery.TriggeredEvent) {
            e.preventDefault();
            e.stopPropagation();
            let state = folds();
            state.side = !state.side;
            setSide.call(self, self.element.find('.buttons .fv-shipcard__tile').length);
            afterResize.call(self);
        });
    }

    /* Round 4 (user, 2026-11-10): an EW row whose allocation is NOT open right now is greyed out -
       e.g. DIST from an ELINT already running Blanket DEW, Detect Stealth beside BDEW, an ELINT
       function out of range.

       "Not open right now" is read off the menu itself, so no rule is restated here: the menu
       CARRIES that EW type's steppers (whatever their conditions say) and NEITHER half of them
       passed. A menu that never carries them - Movement, Waiting, the Firing menu outside the late
       EW window - greys nothing, so a committed OEW in the Firing phase stays a plain value.
       The scope rule keeps it to the one unit doing the allocating: a self type (CCEW, BDEW, …) only
       on the selected unit's own card, a targeted type (OEW, DIST, …) only on another unit's card
       with a unit selected. Your other ships' EW sections are information, not options. */
    function greyUnavailableEwRows(this: ShipTooltip, steppers: Record<string, StepperHalves>) {
        let menu = this.menu as ShipTooltipMenu; // the action renderers run on a pinned card only
        let ship = this.ships[0] as Ship; // a single-unit card (refreshTargeting returns on a stack; the rest are pinned-card renderers)
        let source = menu.selectedShip;
        let carried: Record<string, boolean> = {};
        menu.getAllButtons().forEach(function (buttonData: MenuButton) {
            if (buttonData.group) carried[buttonData.group] = true;
        });

        this.element.find('.fv-shipcard__ewr').each(function (this: HTMLElement) {
            let group = this.getAttribute('data-ew') as string; // every EW row carries data-ew
            let type = EW_TYPE[group];
            if (!type || !type.scope || !carried[group] || steppers[group]) return;
            let mine = type.scope === 'self' ? (source && source === ship) : (source && source !== ship);
            if (!mine) return;
            window.jQuery(this).addClass('fv-shipcard__ewr--off').attr('title', (type.full || type.label) + ': not available now');
        });
    }

    //The caption a tile or button shows: its label (a string or a function of the menu), else a
    //static info string, else nothing.
    function captionOf(buttonData: MenuButton, menu: ShipTooltipMenu) {
        let label = buttonData.label;
        if (typeof label === 'function') label = label.call(menu);
        if (label) return String(label);
        return (typeof buttonData.info === 'string') ? buttonData.info : '';
    }

    function infoOf(buttonData: MenuButton, menu: ShipTooltipMenu) {
        return (typeof buttonData.info === 'function') ? buttonData.info.call(menu) : buttonData.info;
    }

    function tileButton(this: ShipTooltip, buttonData: MenuButton, menuElement: JQuery<HTMLElement>) {
        let menu = this.menu as ShipTooltipMenu; // the action renderers run on a pinned card only
        let caption = captionOf(buttonData, menu);
        let info = infoOf(buttonData, menu);
        let element = window.jQuery('<button type="button" class="fv-shipcard__tile"></button>').attr('data-action', buttonData.className);
        //The icon keeps its own class, so every icon rule in shipTooltip.css (and the officers'
        //masked art) still paints it. The caption is what touch was missing (§1).
        element.append(window.jQuery('<span class="fv-shipcard__icon"></span>').addClass(buttonData.className));
        element.append(window.jQuery('<span class="fv-shipcard__cap"></span>').text(caption));
        if (typeof buttonData.info === 'string') element.attr('title', buttonData.info);
        menu.bindAction(element, buttonData, this);
        //A dynamic info reports STATE (fighterMissionInfo, luckyInfo, jealousElintInfo, …), so it
        //keeps the line under the tiles.
        if (typeof buttonData.info === 'function') menu.bindInfo(element, menuElement, info);
        return element;
    }

    /* How many selected weapons can be aimed at this unit (§5.2): the TARGETING rows above that carry
       a hit chance - the weapons weaponManager itself judged able to shoot at it (in arc, in range,
       line of sight, not hex-targeted, not linked away) - plus a Walker drive's Abduction, which
       targets the unit without one. Counted off that list rather than re-asked, so the button can
       never promise a weapon the list says cannot fire. A ≤0% row counts only for a BALLISTIC
       weapon (user, 2026-11-16) - weaponManager.targetShip launches a ballistic at 0% or less and
       declares nothing else below 1%; weaponManager marks the row's number `tt-ballistic`. A
       grouped row counts every weapon in it (data-count).
       A HIDDEN list counts nothing: refreshTargeting hides it (inline display) without emptying it,
       so its rows may belong to an older selection. */
    function targetableCount(this: ShipTooltip) {
        let list = this.element.find('.fire.targeting');
        if (!list.length || (list[0] as HTMLElement).style.display === 'none') return 0;
        let count = 0;
        list.find('.tt-row').each(function (this: HTMLElement) {
            let row = window.jQuery(this);
            if (row.find('.posHitchange, .negHitchange.tt-ballistic, .tt-abduction').length) count += Number(row.attr('data-count')) || 1;
        });
        return count;
    }

    function primaryLabel(count: number) {
        if (count === 1) return 'Target selected weapon';
        //return count > 1 ? 'Target ' + count + ' weapons' : 'Target weapons';
        return 'Target selected weapons';
    }

    function primaryButton(this: ShipTooltip, buttonData: MenuButton, count: number) {
        let menu = this.menu as ShipTooltipMenu; // the action renderers run on a pinned card only
        let label = buttonData.label ? captionOf(buttonData, menu) : primaryLabel(count);
        let element = window.jQuery('<button type="button" class="fv-shipcard__fire"></button>').attr('data-action', buttonData.className);
        element.append(window.jQuery('<span class="fv-shipcard__well"></span>').append(window.jQuery('<span class="fv-shipcard__icon"></span>').addClass(buttonData.className)));
        element.append(window.jQuery('<span class="fv-shipcard__lab"></span>').text(label));
        let info = infoOf(buttonData, menu);
        if (info) element.attr('title', info);
        menu.bindAction(element, buttonData, this);
        return element;
    }

    //Same well + label build as the Target button (user, 2026-11-13: same size and layout), in
    //the footer's own colours.
    function footerButton(this: ShipTooltip, buttonData: MenuButton) {
        let menu = this.menu as ShipTooltipMenu; // the action renderers run on a pinned card only
        let element = window.jQuery('<button type="button" class="fv-shipcard__btn"></button>').attr('data-action', buttonData.className);
        element.append(window.jQuery('<span class="fv-shipcard__well"></span>').append(window.jQuery('<span class="fv-shipcard__icon"></span>').addClass(buttonData.className)));
        element.append(window.jQuery('<span class="fv-shipcard__lab"></span>').text(captionOf(buttonData, menu)));
        let info = infoOf(buttonData, menu);
        if (info) element.attr('title', info);
        menu.bindAction(element, buttonData, this);
        return element;
    }

    //Clear all EW sits small in the EW section's own heading row, pinned right (round 3, user
    //2026-11-10) - it used to take a row of its own under the steppers.
    function clearButtonSlot(this: ShipTooltip) {
        let heading = ensureSection.call(this, 'ew').children('.fv-shipcard__mh').first();
        let slot = heading.find('.fv-shipcard__clr');
        if (!slot.length) {
            slot = window.jQuery('<span class="fv-shipcard__clr"></span>');
            heading.append(slot);
        }
        return slot;
    }

    function clearButton(this: ShipTooltip, buttonData: MenuButton) {
        let element = window.jQuery('<button type="button" class="fv-shipcard__clear"></button>')
            .attr('data-action', buttonData.className).text(captionOf(buttonData, this.menu as ShipTooltipMenu) || 'Clear EW');
        let info = infoOf(buttonData, this.menu as ShipTooltipMenu);
        if (info) element.attr('title', info);
        (this.menu as ShipTooltipMenu).bindAction(element, buttonData, this); // pinned card only
        return element;
    }

    //The box an EW type's rows belong in, made if the model did not draw one.
    function ensureSection(this: ShipTooltip, key: string) {
        let body = this.element.find('.fv-shipcard__body');
        if (key === 'relew') {
            //EW spent ON this unit: the From section's last rows (user 2026-11-18). With no From
            //section (no unit selected) one is made, headed plain "From", where renderBody puts it.
            let box = body.find('.fv-shipcard__relew');
            if (box.length) return box.first();
            let rel = body.find('.fv-shipcard__sec--rel');
            if (!rel.length) {
                rel = sectionElement('rel', 'From');
                let cells = body.find('.fv-shipcard__cells');
                if (cells.length) rel.insertBefore(cells.first()); else body.append(rel);
            }
            box = window.jQuery('<div class="fv-shipcard__relew"></div>');
            rel.first().append(box);
            return box;
        }

        let section = body.find('.fv-shipcard__sec--' + key);
        if (section.length) return section;
        section = sectionElement('ew', 'Electronic warfare', 'ew');
        let anchor = body.find('.fv-shipcard__cells');
        if (!anchor.length) anchor = body.find('.fv-shipcard__sec--rel');
        if (anchor.length) section.insertAfter(anchor.last()); else body.prepend(section);
        return section;
    }

    function findOrMakeEwRow(this: ShipTooltip, group: string) {
        let type = EW_TYPE[group];
        if (!type) return null;
        let row = this.element.find('.fv-shipcard__ewr[data-ew="' + group + '"]');
        if (row.length) return row.first();

        let targetScope = type.scope === 'target';
        let section = ensureSection.call(this, targetScope ? 'relew' : 'ew');
        let ship = this.ships[0] as Ship; // a single-unit card (refreshTargeting returns on a stack; the rest are pinned-card renderers)
        let source = (this.menu as ShipTooltipMenu).selectedShip; // pinned card only
        //The stepper's own subject: the selected unit spending, on this card's unit or on itself.
        let value = readSafely(function () {
            return targetScope ? ewValue(group, source, ship) : ewValue(group, source || ship);
        }, 0);
        row = ewRowElement(ewRow(group, value));

        //Keep the DEW-first order: insert before the first row that sorts after this one.
        let order = targetScope ? TARGET_EW_ORDER : SELF_EW_ORDER;
        let rank = order.indexOf(group);
        let before: Any = null; // a row, assigned only inside the each() callback (narrowing can't follow)
        section.find('.fv-shipcard__ewr').each(function (this: HTMLElement) {
            if (before) return;
            if (order.indexOf(this.getAttribute('data-ew') as string) > rank) before = window.jQuery(this);
        });
        if (before) row.insertBefore(before); else section.append(row);
        return row;
    }

    /* Can this click do anything RIGHT NOW? (user, 2026-12-07: fade a − with nothing allocated, a +
       with no EW left.) The menu's conditions say whether a type is open to this unit at all; these
       say whether a point can move this instant, so the half stays drawn, off, until it can. Every
       test mirrors a refusal the click itself would hit - ew.AssignOEW / assignEW / deassignEW - so
       a faded half is never one that would have worked:
         −  this type's allocation (from the selected unit, on this card's unit for a targeted type)
            is above 0, and ew.canDeallocateEwNow (the late EW window may not undo Initial Orders)
         +  getEwLeftFor covers the click's cost (Disruption: 3, 4 on a ConstrainedEW hull),
            ew.canAllocateEwNow (the late window's allowance), SOEW not already given (one point,
            assignEW refuses a second), and a RestrictedEW critical leaving DEW at half or more.
       Null-safe through readSafely, and it answers TRUE on a failed read: a guess never fades a
       button the menu offered (arch_tooltip_menu_null_selection). */
    function stepperCanAct(role: string, group: string, source: Ship | null, target: Ship | undefined) {
        return readSafely(function () {
            if (!source) return true;
            let targetScope = (EW_TYPE[group] || {} as Partial<EwTypeInfo>).scope === 'target';
            let on = targetScope ? target : null;
            let cost = 1;
            if (group === 'DIST') cost = 3 + (window.shipManager.hasSpecialAbility(source, 'ConstrainedEW') ? 1 : 0);

            if (role === 'remove') {
                return window.ew.getEWByType(group, source, on || undefined) > 0 && window.ew.canDeallocateEwNow(source, cost);
            }

            if (window.ew.getEwLeftFor(source, group, on) < cost) return false;
            if (!window.ew.canAllocateEwNow(source, cost)) return false;
            if (group === 'SOEW' && window.ew.getEWByType('SOEW', source, on) > 0) return false;
            if (!source.osat && !source.flight) {
                let cnc = source.base ? window.shipManager.getPrimaryCnC(source) : window.shipManager.systems.getSystemByName(source, 'cnC');
                if (cnc && window.shipManager.criticals.hasCritical(cnc, 'RestrictedEW')
                    && window.ew.getDefensiveEW(source) - 1 < window.ew.getScannerOutput(source) * 0.5) return false;
            }
            return true;
        }, true);
    }

    function attachStepper(this: ShipTooltip, row: JQuery<HTMLElement>, group: string, halves: StepperHalves) {
        let self = this;
        let type: { label: string; full?: string } = EW_TYPE[group] || { label: group };
        let source = (this.menu as ShipTooltipMenu).selectedShip;
        let target = this.ships[0];
        row.addClass('fv-shipcard__ewr--live');
        ([['remove', MINUS, '.fv-shipcard__sp--remove'], ['add', '+', '.fv-shipcard__sp--add']] as [string, string, string][]).forEach(function (half) {
            let role = half[0];
            let buttonData = halves[role];
            let element = window.jQuery('<button type="button" class="fv-shipcard__sb"></button>').text(half[1])
                .attr('aria-label', (role === 'add' ? 'Add ' : 'Remove ') + (type.full || type.label));
            if (buttonData && !stepperCanAct(role, group, source, target)) {
                //Offered, but nothing to move this instant: drawn off, and NOT bound (right-click max
                //and the long press included). The card rebuilds on every EW change, so it comes back.
                element.prop('disabled', true)
                    .attr('title', role === 'add' ? 'No EW left to spend' : 'No ' + (type.full || type.label) + ' to remove');
            } else if (buttonData) {
                element.attr('data-action', buttonData.className);
                let info = infoOf(buttonData, self.menu as ShipTooltipMenu);
                if (info) element.attr('title', info);
                (self.menu as ShipTooltipMenu).bindAction(element, buttonData, self); // pinned card only
            } else {
                //The standard stepper: a − at nothing to remove is there, and off (§5.3)
                element.prop('disabled', true);
            }
            row.find(half[2]).replaceWith(element);
        });
    }

    // =========================================================================
    //  Head drag (D10)
    // =========================================================================

    /* Drag the pinned card by its head band. Per instance and never remembered - the picker's rule:
       the next card opens on its own unit, so it can never appear somewhere unrelated to the click.
       Once dragged it stops re-anchoring on zoom and scroll (place() returns early), and the hex
       picker stops nudging it (SelectFromShips.placeTooltipClear). */
    function bindHeadDrag(this: ShipTooltip, handle: JQuery<HTMLElement>) {
        let self = this;
        let origin: { x: number; y: number; left: number; top: number; moved: boolean } | null = null;

        handle.on('pointerdown', function (this: HTMLElement, e: Any) {
            if (self.inSheet) return; //the sheet is the thing that moves
            if (window.jQuery(e.target).closest('.tt-close, .fv-shipcard__sidetoggle').length) return;
            let event = e.originalEvent || e;
            if (event.button !== undefined && event.button !== 0) return;
            let rect = (self.element[0] as HTMLElement).getBoundingClientRect(); // the root, always there
            origin = { x: event.clientX, y: event.clientY, left: rect.left, top: rect.top, moved: false };
            //Capture on the element that received the press, so a fast drag that outruns the head
            //keeps feeding us moves.
            try { this.setPointerCapture(event.pointerId); } catch (err) { /* optional */ }
        });

        handle.on('pointermove', function (e: Any) {
            if (!origin) return;
            let event = e.originalEvent || e;
            let dx = event.clientX - origin.x;
            let dy = event.clientY - origin.y;

            if (!origin.moved) {
                if (Math.abs(dx) < DRAG_SLOP && Math.abs(dy) < DRAG_SLOP) return; //click jitter
                origin.moved = true;
                self.dragged = true;
                self.element.addClass('fv-shipcard--dragged');
                //Pulled away from the picker: no longer docked, and its caret would point at nothing.
                //The ORDERS panel stays on the side it was on - flipping it now would jump the card
                //out from under the pointer.
                if (self.dock) {
                    let sideLeft = self.element.hasClass('fv-shipcard--side-left');
                    self.undock(true);
                    self.element.toggleClass('fv-shipcard--side-left', sideLeft);
                }
            }

            let node = self.element[0] as HTMLElement; // the root, always there
            self.element.css({
                left: clamp(origin.left + dx, EDGE, window.innerWidth - node.offsetWidth - EDGE) + 'px',
                top: clamp(origin.top + dy, EDGE, window.innerHeight - node.offsetHeight - EDGE) + 'px'
            });
            holdWeapons.call(self); //moved: the strip back level with the card
        });

        handle.on('pointerup pointercancel', function (this: HTMLElement, e: Any) {
            let event = e.originalEvent || e;
            try { this.releasePointerCapture(event.pointerId); } catch (err) { /* optional */ }
            origin = null;
        });
    }

    // =========================================================================
    //  Stack (several units under one cursor)
    // =========================================================================

    // The hover tooltip for a STACKED hex — several units under one cursor, none of them
    // committed to yet. A grid of the silhouettes the map draws, each on the hex picker's 3px
    // allegiance rail, with a flight's active fighter count printed over its art. That answers
    // "what is in this hex" at a glance and — deliberately — nothing more: this surface is a
    // PREVIEW. Identifying a particular unit is the picker's job, one click away
    // (SELECT_FROM_SHIPS_PLAN.md §2.8). Touch has no hover, so this only ever appears for a mouse.
    function createForMultipleShips(this: ShipTooltip, ships: Ship[]) {
        let grid = window.jQuery('<div class="tt-stack"></div>');

        ships.forEach(function (ship: Ship) {
            let shipNameDisplay = ship.name;
            let masked = false;
            if (ship.mine) {
                let stealthSystem = window.shipManager.systems.getSystemByName(ship, "mineStealth");
                if (stealthSystem && !stealthSystem.isMineRevealed(ship)) {
                    shipNameDisplay = "Mine";
                    masked = true;
                }
            }

            let cell = window.jQuery('<div class="tt-stack__cell"></div>').addClass(getAllyClass(ship));
            //Observers and 3+-team games override the rail and count colours per team,
            //exactly as the picker's rows do. Inline beats the allegiance class.
            let teamVars = getTeamColorVars(ship);
            if (teamVars) cell.attr('style', teamVars);

            cell.append(window.jQuery('<span class="tt-stack__bar"></span>'));

            //⚠️ A masked mine's imagePath still identifies the mine type that masking the
            //NAME exists to hide — the same trap the picker's thumbnails have to dodge.
            //It gets the generic glyph, never its own art.
            if (!masked && ship.imagePath && window.AssetManager) {
                //Same URL the map texture already fetched, so this is an HTTP cache hit
                //rather than a new download.
                cell.append(window.jQuery('<img class="tt-stack__art">')
                    .attr('alt', shipNameDisplay)
                    .attr('src', window.AssetManager.getSmartImagePath(ship.imagePath))
                    //Fall back to the glyph rather than hiding: in a grid with no names
                    //beside it, an empty cell says nothing at all.
                    .on('error', function (this: HTMLElement) {
                        window.jQuery(this).replaceWith('<span class="tt-stack__art tt-stack__art--generic"></span>');
                    }));
            } else {
                cell.append(window.jQuery('<span class="tt-stack__art tt-stack__art--generic"></span>'));
            }

            if (ship.flight === true) {
                cell.append(window.jQuery('<span class="tt-stack__count"></span>')
                    .text(window.shipManager.systems.getActiveFighterCount(ship)));
            }

            grid.append(cell);
        });

        this.element.find('.namecontainer').addClass('namecontainer--stack').append(grid);

        window.jQuery(".ballistics", this.element).hide();
    }

    // =========================================================================
    //  Allegiance
    // =========================================================================

    function viewportPoint(position?: Offset | Point) {
        if (!position || !window.coordinateConverter) return null;
        if (position instanceof window.hexagon.Offset) {
            return window.coordinateConverter.fromHexToViewport(position);
        }
        return window.coordinateConverter.fromGameToViewPort(position);
    }

    function getAllyClass(ship: Ship) {
        //Let's make allied team ships blue text, and terrain white - DK May 2025
        return window.gamedata.isTerrain(ship.shipSizeClass, ship.userid) ? 'terrain' : (window.gamedata.isMyShip(ship) ? 'mine' : (window.gamedata.isMyorMyTeamShip(ship) ? 'ally' : 'enemy'));
    }

    // What the CSS allegiance classes in tactical.css paint, as values rather than as
    // classes. The BRIGHT tier (2026-08-20) — these must track .mine.name / .ally.name /
    // .enemy.name exactly. Terrain has no bright twin and stays neutral.
    let ALLEGIANCE_NAME: Record<string, string> = {
        mine: 'var(--fv-own-bright)',
        ally: 'var(--fv-ally-bright)',
        enemy: 'var(--fv-enemy-bright)',
        terrain: 'var(--fv-neutral)'
    };

    // The card's border and rail (§11 item 3): the SIGNAL tier, the hex picker's rail colours.
    let ALLEGIANCE_RAIL: Record<string, string> = {
        mine: 'var(--fv-own-signal)',
        ally: 'var(--fv-ally-signal)',
        enemy: 'var(--fv-enemy-signal)',
        terrain: 'var(--fv-neutral-signal)'
    };

    // THE gate, in one place: does this ship take the absolute per-team palette, or the
    // relative mine/ally/enemy CSS classes? Mirrors the fleetList / combat-log scheme
    // (see gamedata.getFleetHeaderColorRGB):
    //   - Terrain: neutral — always the CSS 'terrain' class, never a team colour.
    //   - 2-team participant: relative mine/ally/enemy from getAllyClass, so your own
    //     fleet reads green whichever team number you happen to be.
    //   - Observer, OR 3+-team participant: absolute per-team palette, so each team is
    //     identifiable rather than everyone collapsing to two colours.
    function usesTeamColor(ship: Ship) {
        if (window.gamedata.isTerrain(ship.shipSizeClass, ship.userid)) return false;
        return !(window.gamedata.isPlayerInGame() && window.gamedata.getDistinctTeamCount() === 2);
    }

    function teamRgb(ship: Ship) {
        let rgb = window.gamedata.getTeamColorRGB(ship.team);
        return 'rgb(' + Math.round(rgb[0]) + ',' + Math.round(rgb[1]) + ',' + Math.round(rgb[2]) + ')';
    }

    // TONED (user, 2026-11-21: the card's colours read "a bit rich", and should blend with the
    // page): every allegiance colour the card paints - its rail and border (and so the head
    // wash, the tinted labels and button lines, which shipTooltip.css derives from the rail),
    // the name, and other units' names in From / Fire orders - is mixed a step toward grey, on
    // BOTH arms of the gate alike. The knobs, --tt-chroma and --tt-grey, are in shipTooltip.css
    // on the card and its caret. Card-only: the map, fleet list, combat log, hex picker rows
    // and the stack grid keep the team palette as it is. Without color-mix() nothing changes.
    let CAN_TONE = !!(window.CSS && CSS.supports && CSS.supports('color', 'color-mix(in srgb, red 50%, blue)'));

    function toned(color: string) {
        return CAN_TONE ? 'color-mix(in srgb, ' + color + ' var(--tt-chroma), var(--tt-grey))' : color;
    }

    // Inline colour for the ship name. Empty string on the class path — the CSS class
    // from getAllyClass is already carrying it, and returning nothing is what lets it -
    // unless the colour is toned (above): a class cannot be toned for one surface, so then
    // both arms take the inline colour.
    // The two arms agree on BRIGHTNESS as well as on scheme (2026-08-20): keep them level.
    function getNameStyle(ship: Ship) {
        if (!usesTeamColor(ship) && !CAN_TONE) {
            return '';
        }
        return ' style="color:' + getNameColor(ship) + ';"';
    }

    // The colour the name will ACTUALLY render in — the same decision as getNameStyle,
    // but resolved to a value on both arms. The "From" heading paints a selected unit's
    // name with it.
    function getNameColor(ship: Ship) {
        if (!usesTeamColor(ship)) {
            return toned(ALLEGIANCE_NAME[getAllyClass(ship)] || 'var(--fv-text)');
        }
        return toned(teamRgb(ship));
    }

    // The rail and border colour - the same gate again. The raw team colour on the team arm, as
    // the picker's rows put it on their rail (getTeamColorVars): a full-chroma value reads as a
    // signal precisely because there is so little of it. Toned since 2026-11-21 (above).
    function getRailColor(ship: Ship) {
        if (!usesTeamColor(ship)) {
            return toned(ALLEGIANCE_RAIL[getAllyClass(ship)] || 'var(--fv-line-scs)');
        }
        return toned(teamRgb(ship));
    }

    // The stack grid's two per-cell channels, for the observer / 3+-team case only.
    // Byte-for-byte the same idea as SelectFromShips.getTeamColorVars: the RAW team
    // colour on the 3px rail, and a tone-mapped twin on the count badge, so an
    // arbitrary team colour lands in the same brightness band as the four fixed tints.
    function getTeamColorVars(ship: Ship) {
        if (!usesTeamColor(ship)) return '';

        let raw = window.gamedata.getTeamColorRGB(ship.team);
        let toned = (typeof window.gamedata.getMidTeamColorRGB === 'function')
            ? window.gamedata.getMidTeamColorRGB(ship.team)
            : raw;

        return '--row-bar:rgb(' + Math.round(raw[0]) + ',' + Math.round(raw[1]) + ',' + Math.round(raw[2]) + ');'
            + '--row-name:rgb(' + Math.round(toned[0]) + ',' + Math.round(toned[1]) + ',' + Math.round(toned[2]) + ');';
    }

    // HK Jamming: true when the flight's sample fighter carries an Uncontrolled crit
    // that is in effect THIS turn. Uncontrolled is a oneturn crit rolled on turn T
    // (turnend = T+1) and active on T+1, so match crit.turn + 1 === current turn.
    function uncontrolledInEffect(firstFighter: Fighter) {
        if (!firstFighter || !firstFighter.criticals) return false;
        for (const crit of valuesOf(firstFighter.criticals)) {
            if (crit.phpclass === "Uncontrolled" && (crit.turn + 1) === window.gamedata.turn) {
                return true;
            }
        }
        return false;
    }

    /* Energy Draining Field: the flight cannot fire this turn. EdfFighterGrounded is a `oneturn`
       crit rolled in turn T's Critical Hit step (turnend = T+1) and in effect on T+1, so the test
       is the same crit.turn + 1 === current turn as Uncontrolled above. Read off the flight's
       sample fighter, which is where EdfExposure hangs every flight-wide record. */
    function edfGroundedInEffect(firstFighter: Fighter) {
        if (!firstFighter || !firstFighter.criticals) return false;
        for (const crit of valuesOf(firstFighter.criticals)) {
            if (crit.phpclass === "EdfFighterGrounded" && (crit.turn + 1) === window.gamedata.turn) {
                return true;
            }
        }
        return false;
    }

    // For node harnesses (plan §7): the model alone, no DOM.
    ShipTooltip.buildModel = buildModel;
    ShipTooltip.EDF_PURPLE = EDF_PURPLE;

    //The card's size (see applyScale): PhaseStrategy.onZoomEvent passes the new map zoom, the
    //OPTIONS tab's slider calls it bare (the current zoom is read from webglScene).
    ShipTooltip.applyScale = applyScale;

    //The OPTIONS tab's switch, for the cards already open (gameOptions.js applyShipTooltipOpacity).
    ShipTooltip.applyTranslucency = function (on?: boolean) {
        window.jQuery('.shipNameContainer.fv-shipcard, .fv-shipcard-caret').toggleClass(TRANSLUCENT, !!on);
    };

    return ShipTooltip;
}
